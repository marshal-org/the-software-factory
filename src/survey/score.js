// Turns answers into a result, and a result into a short code for the link.
// The points are a judgment, not a proven model. Argue with them in a pull request.

const P = {
  'ticket-clarity': { area: 'clear', points: { 'almost-never': 0, sometimes: 25, 'about-half': 50, usually: 75, 'almost-always': 100 } },
  'lead-time': { area: 'fast', points: { 'usually-within-a-day': 100, 'a-few-days': 75, 'about-a-week': 50, 'a-few-weeks': 25, 'a-month-or-more': 0 } },
  'test-env': { area: 'fast', points: { 'always-available': 100, 'short-wait': 67, 'often-a-queue': 33, 'we-share-one-and-it-breaks': 0, 'we-do-not-have-one': 0 } },
  'self-check': { area: 'proof', points: { 'yes-the-whole-product': 100, 'parts-of-it': 67, 'only-unit-tests': 33, no: 0 } },
  'test-trust': { area: 'proof', points: { 1: 0, 2: 25, 3: 50, 4: 75, 5: 100 } },
  'agent-rules': { area: 'guardrails', points: { 'yes-and-enforced-by-tools': 100, 'yes-but-on-trust': 67, 'being-written': 33, no: 0 } },
  'agent-permissions': { area: 'guardrails', points: { 'an-identity-for-each-agent': 100, 'the-developers-reduced': 50, 'a-shared-service-account': 50, 'the-developers-own-full-access': 0 } },
  'pace-evidence': { area: 'measure', points: { 'measured-before-and-after': 100, 'measured-now-only': 67, 'feedback-from-the-team': 33, 'my-own-feeling': 0 } },
  skill: { area: 'people', points: { 'no-experience': 0, beginners: 25, 'mixed-a-few-experts': 50, 'mostly-confident': 75, advanced: 100 } },
  'ai-leader': { area: 'people', points: { 'a-dedicated-ai-lead': 100, 'engineering-leadership': 67, it: 67, security: 67, 'data-or-ai-team': 67, 'ceo-or-ceo-office': 67, 'a-group-of-volunteers': 33, 'each-team-for-itself': 33, nobody: 0 } },
  'security-relationship': { area: 'guardrails', points: { 1: 0, 2: 25, 3: 50, 4: 75, 5: 100 } },
  interest: { area: 'people', points: { 'actively-against': 0, 'not-interested': 0, curious: 25, planning: 50, 'running-a-pilot': 75, 'already-working-this-way': 100 } },
};
// Lists: what is already in place counts, and `full` of them give 100 points.
const LISTS = {
  'merge-evidence': { area: 'proof', full: 4 },
  'security-yes': { area: 'guardrails', full: 4 },
  'automated-work': { area: 'people', full: 4 },
  metrics: { area: 'measure', full: 3, only: ['lead-time', 'release-frequency', 'incidents-and-rollbacks', 'business-results'] }, // results, not activity
};
// Tables: each row belongs to an area. Rows without an answer do not count.
const TABLES = {
  'step-automation': { points: { people: 0, 'people-with-ai-help': 33, 'agents-a-person-approves': 67, 'agents-alone': 100 },
    rows: { spec: 'clear', 'ci-fixes': 'fast', merge: 'fast', release: 'fast', testing: 'proof', review: 'proof' } },
  unlock: { points: { already: 100, next: 25 },
    rows: { 'clearer-specs': 'clear', 'faster-ci': 'fast', 'test-environments-per-change': 'fast', 'continuous-deployment': 'fast', 'better-tests': 'proof', 'automated-review': 'proof', 'approved-agent-permissions': 'guardrails', 'team-training': 'people' } },
};
export const SCORED = P;
export { LISTS, TABLES };
export const AREAS = ['clear', 'fast', 'proof', 'guardrails', 'measure', 'people'];
export const STAGES = ['by-hand', 'laptops', 'parallel', 'verify', 'evidence', 'lights-out'];
export const STATIONS = ['waiting-for-a-clear-spec', 'writing-the-code', 'ci-and-builds', 'testing-and-verification', 'code-review', 'merging', 'release-and-approvals'];
const ENOUGH_AREAS = 4; // with fewer known areas there is no total

const mean = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null;
const index = (list, v) => list.includes(v) ? list.indexOf(v) : null;

function withTotal(r) {
  const known = r.areas.filter(x => x !== null);
  return { ...r, total: known.length >= ENOUGH_AREAS ? mean(known) : null };
}

// The points one area gets, one number for each question. "Hard to say" and skipped do not count.
function points(answers, area) {
  const one = Object.entries(P).filter(([, s]) => s.area === area).map(([q, s]) => s.points[answers[q]]);
  const lists = Object.entries(LISTS).filter(([q, s]) => s.area === area && answers[q]).map(([q, s]) => {
    const have = Array.isArray(answers[q]) ? answers[q] : Object.keys(answers[q]).filter(k => answers[q][k] === 'already');
    return Math.min(100, have.filter(k => !s.only || s.only.includes(k)).length / s.full * 100);
  });
  const tables = Object.entries(TABLES).map(([q, s]) =>
    mean(Object.entries(answers[q] ?? {}).filter(([row]) => s.rows[row] === area).map(([, v]) => s.points[v]).filter(v => v !== undefined)));
  return [...one, ...lists, ...tables].filter(v => v !== undefined && v !== null);
}

export function result(answers) {
  const areas = AREAS.map(a => mean(points(answers, a)));
  return withTotal({
    stage: index(STAGES, answers['stage-now']),
    goal: index(STAGES, answers['stage-2027']),
    wait: index(STATIONS, answers.wait),
    areas,
  });
}

// r1-<stage>-<goal>-<station>-<six areas>, x means unknown. It holds the result only, never the answers.
export const encode = r => ['r1', r.stage, r.goal, r.wait, ...r.areas].map(v => v ?? 'x').join('-');

export function decode(code) {
  const parts = String(code).split('-');
  if (parts.length !== 10 || parts[0] !== 'r1') return null;
  const max = [5, 5, 6, 100, 100, 100, 100, 100, 100];
  const v = parts.slice(1).map((p, i) => p === 'x' ? null : /^\d{1,3}$/.test(p) && +p <= max[i] ? +p : undefined);
  if (v.includes(undefined)) return null;
  return withTotal({ stage: v[0], goal: v[1], wait: v[2], areas: v.slice(3) });
}
