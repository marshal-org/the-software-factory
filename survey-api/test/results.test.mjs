import assert from 'node:assert/strict';
import { test } from 'node:test';
import { page, summarize } from '../results.mjs';

const at = '2027-01-02T10:00:00.000Z', now = new Date('2027-01-03T10:00:00.000Z');
const responses = [{ id: 'id-one', started_at: at, updated_at: at, finished_at: '2027-01-02T10:08:00.000Z' }, { id: 'id-two', started_at: at, updated_at: at, finished_at: null }, { id: 'id-empty', started_at: at, updated_at: at, finished_at: null }];
const give = (response_id, o) => Object.entries(o).map(([question, v], i) => ({ response_id, question, value: JSON.stringify(v), answered_at: `2027-01-02T10:00:0${i}.000Z` }));
const answers = [...give('id-one', { work: 'product', source: 'linkedin', 'stage-now': 'laptops', 'stage-2027': 'verify', blockers: ['cost', 'weak-tests'], unlock: { 'faster-ci': 'already' } }), ...give('id-two', { work: 'building-software', 'stage-now': 'laptops' })];

test('counts, groups, channels and where people stop', () => {
  const d = summarize(responses, answers, now);
  assert.deepEqual([d.started, d.finished, d.minutes, d.noChannel], [2, 1, 8, 1]);
  assert.deepEqual(d.all.q['stage-now'], { n: 2, c: { laptops: 2 } });
  assert.deepEqual(d.all.q.unlock.c, { 'faster-ci/already': 1 });
  assert.deepEqual(d.all.moves, { n: 1, up: 1, same: 0 });
  assert.deepEqual(d.splits[0].groups.map(g => [g.name, g.n]), [['Building software', 1], ['Product', 1]]);
  assert.deepEqual(d.left.map(l => l.n), [1]);
  assert.deepEqual(summarize([], [], now).findings, []);
});

test('the page holds no ids', () => {
  const html = page(summarize(responses, answers, now));
  assert.ok(!html.includes('id-one') && !html.includes('"DATA"'));
});
