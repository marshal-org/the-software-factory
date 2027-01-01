// Builds a private results page from the stored answers.
//
//   npm run results -- --out ~/survey-results.html
//
// The page holds counts and averages only: no ids, no addresses and no single response.
// The service itself still has no way to read answers back.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { QUESTIONS } from '../src/survey/questions.js';
import { AREAS, result, STAGES } from '../src/survey/score.js';

const here = dirname(fileURLToPath(import.meta.url));
const SPLITS = [['work', 'Role'], ['stage-now', 'Stage today'], ['company-size', 'Company size'], ['region', 'Region'], ['industry', 'Industry'], ['level', 'Level'], ['source', 'Channel']];
const AREA = { clear: 'Clear work', fast: 'Fast line', proof: 'Proof', guardrails: 'Guardrails', measure: 'Measurement', people: 'People' };
const byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null;
const median = a => a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
const label = (id, code) => byId[id]?.options?.find(o => o[0] === code)?.[1] ?? code;

// How many people chose each thing. Tables are counted as "row/column".
function count(people, id) {
  const c = {}; let n = 0;
  for (const { a } of people) {
    const v = a[id];
    if (v === undefined) continue;
    n++;
    const keys = Array.isArray(v) ? v : v && typeof v === 'object' ? Object.entries(v).map(([r, x]) => `${r}/${x}`) : [v];
    for (const k of keys) c[k] = (c[k] ?? 0) + 1;
  }
  return n ? { n, c } : null;
}

function group(people) {
  const scores = people.map(p => result(p.a));
  const totals = scores.map(s => s.total).filter(v => v !== null);
  return {
    n: people.length, score: avg(totals), scored: totals.length,
    areas: AREAS.map((_, i) => avg(scores.map(s => s.areas[i]).filter(v => v !== null))),
    q: Object.fromEntries(QUESTIONS.map(q => [q.id, count(people, q.id)]).filter(x => x[1])),
  };
}

function findings(all) {
  const out = [], q = all.q, pct = (x, n) => Math.round(x / n * 100);
  const top = id => q[id] && Object.entries(q[id].c).filter(([k]) => k !== 'hard-to-say').sort((a, b) => b[1] - a[1])[0];
  const say = (title, n, text) => out.push({ title, n, text });
  const add = (id, title, text) => { const t = top(id); if (t) say(title, q[id].n, text(label(id, t[0]), pct(t[1], q[id].n))); };
  if (all.score !== null) {
    const known = all.areas.map((v, i) => [v, AREA[AREAS[i]]]).filter(x => x[0] !== null).sort((a, b) => a[0] - b[0]);
    say('Readiness', all.scored, `The average score is ${all.score} out of 100. The weakest area is ${known[0][1].toLowerCase()} (${known[0][0]}), the strongest is ${known.at(-1)[1].toLowerCase()} (${known.at(-1)[0]}).`);
  }
  add('stage-now', 'Where teams are', (l, p) => `The most common stage today is "${l}" (${p}%).`);
  if (all.moves) say('Plans for 2027', all.moves.n, `${pct(all.moves.up, all.moves.n)}% expect to be at a later stage by the end of 2027, ${pct(all.moves.same, all.moves.n)}% at the same one.`);
  add('wait', 'Where work waits', (l, p) => `The most common answer is "${l}" (${p}%).`);
  add('blockers', 'What stops them', (l, p) => `The top blocker is "${l}", chosen by ${p}%.`);
  if (q['unread-changes']) { const u = q['unread-changes'], x = ['around-half', 'most-of-them', 'almost-all'].reduce((s, k) => s + (u.c[k] ?? 0), 0); say('Code nobody reads', u.n, `${pct(x, u.n)}% say that half or more of their changes reach production without a person reading the code.`); }
  return out;
}

// The questions where leaders and the people who build answer most differently.
function gaps(roles) {
  const L = roles.find(r => r.code === 'leading-teams-or-the-organization'), H = roles.find(r => r.code === 'building-software'), out = [];
  for (const q of QUESTIONS) {
    const l = L?.q[q.id], h = H?.q[q.id];
    if (q.id === 'work' || byId[q.id].section === byId.region.section || !['one', 'many', 'top3'].includes(q.type) || !l || !h || l.n < 30 || h.n < 30) continue;
    const best = q.options.map(([c, t]) => ({ t, l: Math.round((l.c[c] ?? 0) / l.n * 100), h: Math.round((h.c[c] ?? 0) / h.n * 100) })).sort((a, b) => Math.abs(b.l - b.h) - Math.abs(a.l - a.h))[0];
    out.push({ q: q.text, ...best });
  }
  return out.sort((a, b) => Math.abs(b.l - b.h) - Math.abs(a.l - a.h)).slice(0, 5);
}

export function summarize(responses, answers, now = new Date(), deleted = 0) {
  const people = new Map(responses.map(r => [r.id, { ...r, a: {}, last: null }]));
  for (const x of [...answers].sort((a, b) => a.answered_at < b.answered_at ? -1 : 1)) {
    const p = people.get(x.response_id);
    if (!p) continue;
    p.a[x.question] = JSON.parse(x.value);
    if (byId[x.question]) p.last = x.question;
  }
  const list = [...people.values()].filter(p => p.last);
  const all = group(list);
  const pairs = list.map(p => [STAGES.indexOf(p.a['stage-now']), STAGES.indexOf(p.a['stage-2027'])]).filter(([a, b]) => a >= 0 && b >= 0);
  if (pairs.length) all.moves = { n: pairs.length, up: pairs.filter(([a, b]) => b > a).length, same: pairs.filter(([a, b]) => b === a).length };
  const splits = SPLITS.map(([id, name]) => {
    const codes = [...new Set(list.map(p => p.a[id]).filter(v => v !== undefined))];
    const order = byId[id]?.options.map(o => o[0]) ?? codes.sort();
    return { id, name, groups: order.filter(c => codes.includes(c)).map(code => ({ code, name: label(id, code), ...group(list.filter(p => p.a[id] === code)) })) };
  });
  const left = {};
  for (const p of list) if (!p.finished_at && now - new Date(p.updated_at) > 3600e3) left[p.last] = (left[p.last] ?? 0) + 1;
  const done = list.filter(p => p.finished_at);
  return {
    updated: now.toISOString(), started: list.length, finished: done.length, deleted,
    minutes: median(done.map(p => Math.round((new Date(p.finished_at) - new Date(p.started_at)) / 60e3))),
    roles: byId.work.options.map(([code, name]) => ({ name, n: list.filter(p => p.a.work === code).length })),
    noChannel: list.filter(p => !p.a.source).length,
    left: Object.entries(left).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => ({ text: byId[id].text, n })),
    findings: findings(all), gaps: gaps(splits[0].groups), all, splits, areas: AREAS.map(a => AREA[a]),
    questions: QUESTIONS.filter(q => all.q[q.id]).map(({ id, section, type, text, options, rows, pair, ends, alone }) => ({ id, section, type, text, options, rows, pair, ends, alone })),
  };
}

export const page = data => readFileSync(resolve(here, 'results.html'), 'utf8').replace('"DATA"', () => JSON.stringify(data).replaceAll('<', '\\u003c'));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--out');
  if (at < 0 || !process.argv[at + 1]) { console.error('Say where to write: --out <file.html>'); process.exit(1); }
  const out = resolve(process.argv[at + 1].replace(/^~(?=\/|$)/, homedir()));
  // This repository is public. Results must never be written inside it.
  if (!relative(dirname(here), out).startsWith('..')) { console.error('Choose a place outside this repository.'); process.exit(1); }
  const read = sql => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'survey', process.argv.includes('--local') ? '--local' : '--remote', '--json', '--command', sql],
    { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }))[0].results;
  const data = summarize(read('SELECT id, started_at, updated_at, finished_at FROM responses'), read('SELECT * FROM answers'), new Date(), read('SELECT coalesce(sum(n), 0) AS n FROM deletions')[0].n);
  writeFileSync(out, page(data), { mode: 0o600 });
  console.log(`${out}: ${data.started} started, ${data.finished} finished`);
}
