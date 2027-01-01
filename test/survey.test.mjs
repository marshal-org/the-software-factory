import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS, ROLES, TOPICS } from '../src/survey/questions.js';
import { describe, topicQuestions } from '../src/survey/report.js';
import { AREAS, decode, encode, LISTS, result, SCORED, TABLES } from '../src/survey/score.js';
import * as store from '../src/survey/store.js';
import { mainQuestions } from '../src/survey/survey.js';
import { validValue } from '../survey-api/src/index.js';

const byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const EXAMPLE = { 'stage-now': 'parallel', 'stage-2027': 'evidence', wait: 'code-review', 'ticket-clarity': 'about-half', 'lead-time': 'about-a-week', 'test-env': 'often-a-queue', 'self-check': 'parts-of-it', 'test-trust': 3, 'agent-rules': 'yes-but-on-trust', 'agent-permissions': 'the-developers-own-full-access', 'pace-evidence': 'feedback-from-the-team', skill: 'mixed-a-few-experts', 'ai-leader': 'engineering-leadership' };

test('every id and option is accepted by the service that stores answers', () => {
  assert.equal(Object.keys(byId).length, QUESTIONS.length, 'ids are unique');
  for (const q of QUESTIONS) {
    assert.ok(validValue(q.id), q.id);
    for (const [c] of [...(q.options ?? []), ...(q.rows ?? [])]) assert.ok(validValue(c), `${q.id}: ${c}`);
    if (q.type !== 'scale') assert.equal(new Set(q.options.map(o => o[0])).size, q.options.length, q.id);
    if (q.when) for (const c of q.when[1]) assert.ok(byId[q.when[0]].options.some(o => o[0] === c), q.id);
  }
});

test('every scored answer exists in the survey, and every option is scored or left out on purpose', () => {
  const out = new Set(['hard-to-say', 'no-agents']);
  for (const [id, s] of Object.entries(SCORED)) {
    const options = byId[id].type === 'scale' ? ['1', '2', '3', '4', '5'] : byId[id].options.map(o => o[0]);
    assert.deepEqual(options.filter(o => !out.has(o)).sort(), Object.keys(s.points).sort(), id);
  }
});

test('lists and tables in the score use real options and areas', () => {
  for (const [id, s] of Object.entries(LISTS)) { assert.ok(AREAS.includes(s.area)); for (const c of s.only ?? []) assert.ok(byId[id].options.some(o => o[0] === c), c); }
  for (const [id, s] of Object.entries(TABLES)) {
    const q = byId[id], rows = (q.rows ?? q.options).map(o => o[0]), values = q.rows ? q.options.map(o => o[0]) : ['already', 'next'];
    for (const [row, area] of Object.entries(s.rows)) assert.ok(rows.includes(row) && AREAS.includes(area), row);
    for (const v of Object.keys(s.points)) assert.ok(values.includes(v), v);
  }
  assert.ok([SCORED, LISTS, TABLES].every(x => Object.keys(x).every(id => byId[id].core)), 'only main questions count');
  assert.equal([SCORED, LISTS, TABLES].flatMap(Object.keys).length, 18, 'the report says 18');
});

test('points from lists and tables', () => {
  const at = (a, area) => result(a).areas[AREAS.indexOf(area)];
  assert.equal(at({ 'merge-evidence': { 'passing-tests': 'already', 'security-scan': 'already', 'easy-rollback': 'next' } }, 'proof'), 50);
  assert.equal(at({ 'merge-evidence': { 'nothing-would': 'nothing-would' } }, 'proof'), 0);
  assert.equal(at({ metrics: ['lead-time', 'story-points'] }, 'measure'), 33);
  assert.equal(at({ metrics: ['we-do-not-measure'] }, 'measure'), 0);
  const steps = { 'step-automation': { spec: 'people', testing: 'agents-alone', review: 'agents-a-person-approves', merge: 'hard-to-say', code: 'agents-alone' } };
  assert.deepEqual(result(steps).areas, [0, null, 84, null, null, null]);
  assert.equal(at({ unlock: { 'faster-ci': 'already', 'continuous-deployment': 'next' } }, 'fast'), 63);
});

test('product and security people can get a total', () => {
  for (const work of ['product', 'security', 'testing-and-quality', 'building-software']) {
    const asked = new Set(mainQuestions({ work }).map(q => q.id));
    const best = Object.fromEntries(Object.entries(SCORED).filter(([id]) => asked.has(id)).map(([id, s]) => [id, Object.keys(s.points).find(k => s.points[k] === 100)]));
    if (asked.has('merge-evidence')) best['merge-evidence'] = { 'passing-tests': 'already' };
    assert.ok(result(best).total > 0, work);
  }
});

test('the score, the link code and back', () => {
  const r = result(EXAMPLE);
  assert.deepEqual(r.areas, [50, 42, 59, 34, 33, 59]);
  assert.equal(r.total, 46);
  assert.equal(encode(r), 'r1-2-4-4-50-42-59-34-33-59');
  assert.deepEqual(decode(encode(r)), r);
  assert.deepEqual(describe(r).moves.map(m => m.id), ['measure', 'guardrails', 'fast']);
});

test('unknown answers never lower the score, and too few answers give no total', () => {
  const r = result({ ...EXAMPLE, 'ticket-clarity': 'hard-to-say' });
  assert.equal(r.areas[0], null); assert.equal(r.total, 45);
  const few = result({ skill: 'advanced' });
  assert.equal(few.total, null); assert.deepEqual(decode(encode(few)), few);
  assert.equal(result({}).total, null);
  assert.ok(describe(result({})).title);
});

test('an area is never both a strength and a move', () => {
  const d = describe(result({ 'agent-rules': 'yes-but-on-trust', 'pace-evidence': 'measured-now-only', skill: 'mostly-confident' }));
  assert.equal(d.moves.length, 3); assert.equal(d.best, null);
});

test('a broken or hostile link is refused', () => {
  for (const c of ['', 'r1', 'r2-1-1-1-1-1-1-1-1-1', 'r1-9-1-1-1-1-1-1-1-1', 'r1-1-1-1-1-1-1-1-1-101', 'r1-1-1-1-<b>-1-1-1-1-1', 'r1-1-1-1-1-1-1-1-1-1-1']) assert.equal(decode(c), null, c);
});

test('each role gets a survey of a fair length, and only questions for that role', () => {
  for (const [work, role] of Object.entries(ROLES)) {
    const list = mainQuestions({ work });
    assert.ok(list.length <= 40 && list.length >= 15, `${work}: ${list.length}`);
    assert.ok(list.every(q => q.who === 'A' || q.who.includes(role)));
    for (const t of TOPICS) assert.ok(topicQuestions(t, { work }).length <= 5);
  }
});

test('the channel in the link is sent once, with the first answer, and is not an answer', () => {
  assert.equal(store.channel('?from=LinkedIn'), 'linkedin');
  for (const bad of ['', '?from=', '?from=two words', '?from=a@b.co', `?from=${'x'.repeat(25)}`]) assert.equal(store.channel(bad), null, bad);
  const s = store.begin('linkedin');
  assert.deepEqual(s.pending, {}, 'nothing is sent before an answer');
  store.answer('work', 'product');
  assert.deepEqual(s.pending, { work: 'product', source: 'linkedin' });
  assert.deepEqual(s.answers, { work: 'product' });
  delete s.pending.source;
  store.answer('work', 'security');
  assert.deepEqual(s.pending, { work: 'security' });
});
