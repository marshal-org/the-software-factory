// Keeps the survey in this browser and sends each answer as soon as it is given.
// If sending fails, the answer waits here and is sent again later.
import { VERSION } from './questions.js';

const KEY = 'software-factory-survey-2027';
export const API = (import.meta.env?.PUBLIC_SURVEY_API ?? '').replace(/\/$/, '');

const fresh = () => ({ id: crypto.randomUUID(), version: VERSION, answers: {}, pending: {}, at: null, finished: false, topics: {} });
let memory = null;

export function load() {
  if (memory) return memory;
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.id && s.version === VERSION) memory = s;
  } catch { /* no storage: keep it in memory only */ }
  return memory;
}
// The channel in a link such as /survey/?from=linkedin. It says which post people came from, not who they are.
export const channel = search => { const c = new URLSearchParams(search).get('from')?.toLowerCase(); return /^[a-z0-9][a-z0-9-]{0,23}$/.test(c ?? '') ? c : null; };
export function begin(from = null) { memory = load() ?? { ...fresh(), from }; save(); return memory; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* memory only */ } }

let listener = () => {};
export const onStatus = f => { listener = f; };

const post = (path, body) => fetch(API + path, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

let running = false, retry = null;
export async function flush() {
  if (!API || running || !memory) return;
  running = true;
  clearTimeout(retry);
  try {
    let q;
    while (memory && (q = Object.keys(memory.pending)[0])) {
      const s = memory, value = s.pending[q];
      const r = await post(q === '/finish' ? q : '/answer', q === '/finish' ? { id: s.id } : { id: s.id, version: s.version, question: q, value });
      if (r.status === 410) { listener('closed'); return; }
      if (!r.ok && r.status !== 400) throw new Error(String(r.status));
      // Keep it if the person changed the answer while it was on its way.
      if (JSON.stringify(s.pending[q]) === JSON.stringify(value)) delete s.pending[q];
      if (memory === s) save();
    }
    listener('saved');
  } catch {
    listener('waiting');
    retry = setTimeout(flush, 5000);
  } finally { running = false; }
}

export function answer(question, value) {
  if (value === null) delete memory.answers[question]; else memory.answers[question] = value;
  delete memory.pending[question]; // the newest change goes last, always before /finish
  const finish = memory.pending['/finish'];
  delete memory.pending['/finish'];
  memory.pending[question] = value;
  if (memory.from && !memory.fromSent) { memory.pending.source = memory.from; memory.fromSent = true; } // once, with the first answer
  if (finish) memory.pending['/finish'] = true;
  save(); flush();
}
export function finish() { memory.finished = true; memory.pending['/finish'] = true; save(); flush(); }

export async function forget() {
  const s = memory;
  // No answer may be on its way during the delete, or it would bring the response back.
  while (running) await new Promise(r => setTimeout(r, 50));
  running = true;
  try {
    if (API) { const r = await post('/delete', { id: s.id }); if (!r.ok) throw new Error('not deleted'); }
    memory = null;
  } finally { running = false; }
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
}
export async function sendEmail(email) {
  if (!API) throw new Error('preview');
  const r = await post('/email', { email });
  if (!r.ok) throw new Error(r.status === 400 ? 'bad email' : 'not sent');
}
if (typeof addEventListener === 'function') addEventListener('online', flush);
