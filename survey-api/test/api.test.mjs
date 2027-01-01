import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createTestHarness } from 'wrangler';
import { toCsv } from '../export.mjs';

const file = p => fileURLToPath(new URL(p, import.meta.url));
const SITE = 'https://thesoftwarefactory.site';
const CLOSES = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
// Runs the real wrangler.jsonc, with only the closing date changed.
async function start(closes) {
  const server = createTestHarness({ root: file('..'), workers: [{ configPath: './wrangler.jsonc', vars: { SURVEY_CLOSES: closes } }] });
  await server.listen();
  const worker = server.getWorker();
  await worker.applyD1Migrations('DB');
  return { server, worker, db: (await worker.getEnv()).DB };
}

let main, db;
before(async () => { main = await start(CLOSES); db = main.db; });
after(() => main?.server.close());
beforeEach(async () => { for (const t of ['responses', 'answers', 'ips', 'emails', 'deletions']) await db.prepare(`DELETE FROM ${t}`).run(); });

const post = (path, body, { ip = '192.0.2.1', origin = SITE, on = main, method = 'POST' } = {}) =>
  on.worker.fetch('http://api' + path, {
    method, headers: { Origin: origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' },
    ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
const answer = (id, question, value, opts) => post('/answer', { id, version: 'v1', question, value }, opts);
const all = async (sql, on = db) => (await on.prepare(sql).all()).results;

test('every kind of answer is stored exactly as sent, at once', async () => {
  const id = randomUUID();
  const sent = { stage: 'agents-on-laptops', trust: 4, blockers: ['security', 'cost'], work: { 'bug-fixes': 'already', tests: 'next' } };
  for (const [q, v] of Object.entries(sent)) assert.equal((await answer(id, q, v)).status, 204);
  const rows = await all('SELECT question, value FROM answers');
  assert.deepEqual(Object.fromEntries(rows.map(r => [r.question, JSON.parse(r.value)])), sent);
  const [r] = await all('SELECT * FROM responses');
  assert.equal(r.finished_at, null, 'not finished, and still kept');
});

test('changing and clearing an answer', async () => {
  const id = randomUUID();
  await answer(id, 'stage', 'by-hand'); await answer(id, 'stage', 'lights-out');
  assert.deepEqual((await all('SELECT value FROM answers')).map(r => r.value), ['"lights-out"']);
  await answer(id, 'stage', null);
  assert.equal((await all('SELECT * FROM answers')).length, 0);
});

test('finish marks the row, and details can still be added', async () => {
  const id = randomUUID();
  await answer(id, 'stage', 'by-hand');
  assert.equal((await post('/finish', { id })).status, 204);
  assert.equal((await answer(id, 'region', 'israel')).status, 204);
  const [r] = await all('SELECT * FROM responses');
  assert.ok(r.finished_at);
  assert.equal((await all('SELECT * FROM answers')).length, 2);
});

test('bad input is refused and nothing is stored', async () => {
  const id = randomUUID();
  for (const value of ['Free text, with a name', '', 0, 6, 1.5, true, [], ['a', 'a'], {}, { a: { b: 'c' } }, { a: 'Some text' }, 'x'.repeat(49), Array.from({ length: 21 }, (_, i) => 'o' + i)])
    assert.equal((await answer(id, 'stage', value)).status, 400, JSON.stringify(value));
  assert.equal((await answer('1', 'stage', 'a')).status, 400);
  assert.equal((await answer(id, "x'; DROP TABLE answers", 'a')).status, 400);
  assert.equal((await post('/answer', { id, question: 'stage', value: 'a' })).status, 400);
  assert.equal((await post('/answer', 'nonsense')).status, 400);
  assert.equal((await post('/answer', 'null')).status, 400);
  assert.equal((await post('/answer', ' '.repeat(5000))).status, 413);
  assert.equal((await all('SELECT * FROM responses')).length, 0);
});

test('nothing can be read, and other websites are refused', async () => {
  const id = randomUUID();
  await answer(id, 'stage', 'by-hand');
  for (const path of ['/', '/answer', '/answers', '/export', '/' + id]) {
    const r = await post(path, null, { method: 'GET' });
    assert.equal(r.status, 405); assert.ok(!(await r.text()).includes('by-hand'));
  }
  assert.equal((await post('/export', { id })).status, 404);
  assert.equal((await answer(id, 'stage', 'a', { origin: 'https://example.com' })).status, 403);
  assert.equal((await post('/answer', null, { method: 'OPTIONS' })).status, 204);
});

test('a person can delete everything about them, and only that', async () => {
  const [a, b] = [randomUUID(), randomUUID()];
  await answer(a, 'stage', 'by-hand'); await answer(b, 'stage', 'by-hand');
  assert.equal((await post('/delete', { id: a })).status, 204);
  for (const [t, c] of [['responses', 'id'], ['answers', 'response_id'], ['ips', 'response_id']])
    assert.deepEqual((await all(`SELECT ${c} AS x FROM ${t}`)).map(r => r.x), [b]);
});

test('an email is stored alone, with nothing that links it to answers', async () => {
  assert.equal((await post('/email', { email: ' Dana@Example.com ' })).status, 204);
  assert.equal((await post('/email', { email: 'dana@example.com' })).status, 204);
  assert.equal((await post('/email', { email: 'not an email' })).status, 400);
  assert.deepEqual(await all('SELECT * FROM emails'), [{ email: 'dana@example.com' }]);
  assert.equal((await all('SELECT * FROM ips')).length, 0);
});

test('a flood from one address is stopped, and others are not affected', async () => {
  const codes = await Promise.all(Array.from({ length: 40 }, () => answer(randomUUID(), 'stage', 'a', { ip: '192.0.2.50' }).then(r => r.status)));
  assert.ok(codes.includes(204) && codes.includes(429), codes.join());
  assert.equal((await all('SELECT * FROM responses')).length, codes.filter(c => c === 204).length, 'refused people leave nothing behind');
  assert.equal((await answer(randomUUID(), 'stage', 'a', { ip: '192.0.2.51' })).status, 204);
});

test('after closing: no new answers; addresses go after 30 days and answers stay', async () => {
  const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
  await answer(a, 'stage', 'by-hand', { ip: '192.0.2.1' }); await answer(b, 'stage', 'by-hand', { ip: '192.0.2.1' });
  await answer(c, 'stage', 'by-hand', { ip: '2001:db8::1' });
  const { worker } = main;
  const closes = Date.parse(CLOSES), day = 24 * 60 * 60 * 1000;
  await worker.scheduled({ scheduledTime: new Date(closes + 29 * day), cron: '17 3 * * *' });
  assert.deepEqual((await all('SELECT DISTINCT ip FROM ips ORDER BY ip')).map(r => r.ip), ['192.0.2.1', '2001:db8::1'], 'kept on day 29');
  await worker.scheduled({ scheduledTime: new Date(closes + 30 * day), cron: '17 3 * * *' });
  assert.equal((await all('SELECT * FROM ips')).length, 0, 'deleted on day 30');
  assert.equal((await all('SELECT * FROM answers')).length, 3);
  const mark = async () => Object.fromEntries((await all('SELECT id, same_ip FROM responses')).map(r => [r.id, r.same_ip]));
  assert.deepEqual(await mark(), { [a]: 2, [b]: 2, [c]: 1 });
  await worker.scheduled({ scheduledTime: new Date(closes + 31 * day), cron: '17 3 * * *' });
  assert.deepEqual(await mark(), { [a]: 2, [b]: 2, [c]: 1 }, 'the mark survives the next run');

  const closed = await start('2026-01-01T00:00:00Z');
  try {
    assert.equal((await answer(randomUUID(), 'stage', 'a', { on: closed })).status, 410);
    assert.equal((await post('/delete', { id: a }, { on: closed })).status, 204);
  } finally { await closed.server.close(); }
});

test('the export holds exactly what was sent', () => {
  const sql = readFileSync(file('../migrations/0001_init.sql'), 'utf8') + `
    INSERT INTO responses VALUES ('p1','v1','t1','t2',NULL,NULL),('p2','v1','t3','t4','t4',NULL);
    INSERT INTO answers VALUES ('p1','work','{"bug-fixes":"already","tests":"next"}','t2');
    INSERT INTO ips VALUES ('p1','192.0.2.1'),('p2','192.0.2.1');
    INSERT INTO emails VALUES ('dana@example.com');`;
  const files = toCsv(sql);
  assert.equal(files['answers.csv'], 'response_id,question,value,answered_at\np1,work,"{""bug-fixes"":""already"",""tests"":""next""}",t2\n');
  assert.equal(files['responses.csv'], 'id,version,started_at,updated_at,finished_at,same_ip\np1,v1,t1,t2,,2\np2,v1,t3,t4,t4,2\n');
  assert.ok(!('ips.csv' in files), 'addresses only when asked');
  assert.ok(toCsv(sql, { ips: true })['ips.csv'].includes('p1,192.0.2.1'));
});

test('a deletion is counted once, and only when there was something to delete', async () => {
  const id = randomUUID(), other = randomUUID();
  await answer(id, 'stage', 'by-hand'); await answer(other, 'stage', 'by-hand');
  for (const x of [id, id, randomUUID(), other]) assert.equal((await post('/delete', { id: x })).status, 204);
  assert.deepEqual(await all('SELECT * FROM deletions'), [{ day: new Date().toISOString().slice(0, 10), n: 2 }]);
  assert.equal((await all('SELECT * FROM responses')).length, 0);
});
