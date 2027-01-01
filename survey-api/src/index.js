// Receives survey answers and stores them. There is no way to read answers back from here.

const DAY = 24 * 60 * 60 * 1000;
const KEEP_IPS_DAYS = 30;
const MAX_BODY = 4096;
const MAX_ANSWERS = 150;

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// Questions and options are sent as short codes. There is no free text in the survey,
// so anything else is refused.
const CODE = /^[a-z0-9][a-z0-9-]{0,47}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

const isCode = v => typeof v === 'string' && CODE.test(v);

export function validValue(v) {
  if (isCode(v)) return true;                                        // pick one
  if (Number.isInteger(v)) return v >= 1 && v <= 5;                  // scale
  if (Array.isArray(v)) return v.length > 0 && v.length <= 20 && v.every(isCode) && new Set(v).size === v.length; // pick several
  if (v && typeof v === 'object') {                                  // grid, or option: already/next
    const entries = Object.entries(v);
    return entries.length > 0 && entries.length <= 20 && entries.every(([k, x]) => isCode(k) && isCode(x));
  }
  return false;
}

class Refused extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refused(413, 'too large');
  let body;
  try { body = JSON.parse(text); } catch { throw new Refused(400, 'not JSON'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refused(400, 'not an object');
  return body;
}

function needId(body) {
  if (typeof body.id !== 'string' || !ID.test(body.id)) throw new Refused(400, 'bad id');
  return body.id;
}

async function saveAnswer(body, ip, env, now) {
  const id = needId(body);
  if (!isCode(body.version)) throw new Refused(400, 'bad version');
  if (!isCode(body.question)) throw new Refused(400, 'bad question');
  const remove = body.value === null;                                // the person cleared the answer
  if (!remove && !validValue(body.value)) throw new Refused(400, 'bad value');

  const known = await env.DB.prepare(
    `SELECT (SELECT count(*) FROM answers WHERE response_id = r.id AND question <> ?2) AS others
     FROM responses r WHERE id = ?1`).bind(id, body.question).first();
  if (!known && !(await env.NEW_PEOPLE.limit({ key: ip })).success) throw new Refused(429, 'too many');
  if (known && known.others >= MAX_ANSWERS) throw new Refused(400, 'too many answers');

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO responses (id, version, started_at, updated_at) VALUES (?1, ?2, ?3, ?3)
       ON CONFLICT (id) DO UPDATE SET updated_at = ?3`).bind(id, body.version, now),
    env.DB.prepare('INSERT OR IGNORE INTO ips (response_id, ip) VALUES (?1, ?2)').bind(id, ip),
    remove
      ? env.DB.prepare('DELETE FROM answers WHERE response_id = ?1 AND question = ?2').bind(id, body.question)
      : env.DB.prepare(
        `INSERT INTO answers (response_id, question, value, answered_at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (response_id, question) DO UPDATE SET value = ?3, answered_at = ?4`)
        .bind(id, body.question, JSON.stringify(body.value), now),
  ]);
}

async function finish(body, env, now) {
  await env.DB.prepare(
    'UPDATE responses SET finished_at = coalesce(finished_at, ?2), updated_at = ?2 WHERE id = ?1')
    .bind(needId(body), now).run();
}

async function forget(body, env, now) {
  const id = needId(body);
  await env.DB.batch([
    env.DB.prepare(                                                  // only the number of people, never which
      `INSERT INTO deletions (day, n) SELECT ?2, 1 WHERE EXISTS (SELECT 1 FROM responses WHERE id = ?1)
       ON CONFLICT (day) DO UPDATE SET n = n + 1`).bind(id, now.slice(0, 10)),
    env.DB.prepare('DELETE FROM answers WHERE response_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM ips WHERE response_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM responses WHERE id = ?1').bind(id),
  ]);
}

async function saveEmail(body, env) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) throw new Refused(400, 'bad email');
  await env.DB.prepare('INSERT OR IGNORE INTO emails (email) VALUES (?1)').bind(email).run();
}

// Keeps the "how many people shared this address" number, then deletes the addresses.
export async function deleteOldIps(env, nowMs) {
  const closes = Date.parse(env.SURVEY_CLOSES);
  if (Number.isNaN(closes)) throw new Error('SURVEY_CLOSES is not a date');
  if (nowMs < closes + KEEP_IPS_DAYS * DAY) return;
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE responses SET same_ip = (
         SELECT count(DISTINCT b.response_id) FROM ips a JOIN ips b ON a.ip = b.ip WHERE a.response_id = responses.id)
       WHERE id IN (SELECT response_id FROM ips)`),
    env.DB.prepare('DELETE FROM ips'),
  ]);
}

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    const reply = (status, error) => error
      ? Response.json({ error }, { status, headers: cors })
      : new Response(null, { status, headers: cors });
    try {
      // Stops other websites. It does not stop a script, which can send any Origin.
      if (request.headers.get('Origin') !== env.ALLOWED_ORIGIN) throw new Refused(403, 'wrong origin');
      if (request.method === 'OPTIONS') return reply(204);
      if (request.method !== 'POST') throw new Refused(405, 'POST only');

      const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      if (!(await env.WRITES.limit({ key: ip })).success) throw new Refused(429, 'too many');

      const path = new URL(request.url).pathname;
      const body = await readBody(request);
      const now = new Date().toISOString();

      // Deleting your own answers must work after the survey closes too.
      if (path === '/delete') { await forget(body, env, now); return reply(204); }
      if (!(Date.now() < Date.parse(env.SURVEY_CLOSES))) throw new Refused(410, 'survey is closed');
      if (path === '/answer') await saveAnswer(body, ip, env, now);
      else if (path === '/finish') await finish(body, env, now);
      else if (path === '/email') await saveEmail(body, env);
      else throw new Refused(404, 'not found');
      return reply(204);
    } catch (e) {
      if (e instanceof Refused) return reply(e.status, e.message);
      console.error(e.message);
      return reply(500, 'not saved');
    }
  },

  async scheduled(event, env) {
    await deleteOldIps(env, event.scheduledTime);
  },
};
