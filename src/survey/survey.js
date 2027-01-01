// The survey itself: one question on the screen at a time, no typing.
import { QUESTIONS, ROLES, TOPICS } from './questions.js';
import { describe, paths, topicQuestions } from './report.js';
import { decode, encode, result } from './score.js';
import * as store from './store.js';

const DETAILS = ['level', 'company-size', 'industry', 'region'];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const has = v => v !== undefined && v !== null;

const fits = (q, a) => (q.who === 'A' || q.who.includes(ROLES[a.work] ?? 'X')) && (!q.when || q.when[1].includes(a[q.when[0]]));
export const mainQuestions = a => QUESTIONS.filter(q => q.core && !DETAILS.includes(q.id) && fits(q, a));

// Long lists get a different order for each person, so the first options do not win by position.
function options(q, seed) {
  if (!q.shuffle) return q.options;
  const last = q.options.filter(o => q.alone?.includes(o[0]));
  const rest = q.options.filter(o => !q.alone?.includes(o[0]));
  let h = 7;
  for (const c of seed + q.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = rest.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [...rest, ...last];
}

// An invented team in the middle of the range, so nobody takes it for a target.
function example() {
  const r = decode('r1-2-4-4-50-54-59-34-33-59'), d = describe(r);
  return `<aside class="ex" aria-label="Example report"><p class="tg">Example report</p><p class="hd"><b>${d.title}</b><strong>${r.total}</strong></p>
    <ul>${d.areas.map(a => `<li><span>${a.name}</span><i><b style="width:${a.v}%"></b></i><span>${a.v}</span></li>`).join('')}</ul>
    <p class="mv"><b>First move for 2027:</b> ${d.moves[0].move}</p></aside>`;
}

export function mountSurvey(root, { openReport = code => { location.href = `${paths.report()}#${code}`; }, topic = null, preview = false } = {}) {
  if (!store.API && !preview) { // never let people answer when nothing can be saved
    root.innerHTML = '<section class="intro"><p class="kick">State of the Software Factory 2027</p><h1>The survey opens soon</h1><p class="lead">Come back in a few days.</p></section>';
    return;
  }
  let s = store.load();
  const deep = TOPICS.find(t => t.id === topic);
  if (deep && s?.finished) return run(topicQuestions(deep, s.answers), 0);
  intro();

  function intro() {
    const middle = s && !s.finished && Object.keys(s.answers).length;
    root.innerHTML = `<section class="intro"><div class="${s?.finished ? '' : 'two'}"><div><p class="kick">State of the Software Factory 2027</p>
      <h1>Everyone talks about autonomous software. How close are you, really?</h1>
      <p class="lead">Answer for about 10 minutes and get a readiness report for your team: where you stand, what holds you back and three moves for 2027.</p>
      <div class="btns"><button class="btn" id="go">${s?.finished ? 'See my report' : middle ? 'Continue where I stopped' : 'Start'}</button>${s?.finished ? '<button class="btn2" id="again">Go over my answers</button>' : ''}${s?.finished || middle ? '<button class="btn2" id="reset">Start over</button>' : ''}</div><p id="resetmsg" role="status"></p></div>${s?.finished ? '' : example()}</div>
      <ul class="terms"><li><b>Your best guess is fine.</b> No need to check anything. You can skip any question after the first.</li>
      <li><b>No name and no sign-in.</b> We do not ask who you are.</li>
      <li><b>Saved as you go.</b> Your answers are kept even if you stop in the middle. You can delete them later.</li>
      <li><b>Your IP address</b> is kept for a short time, only to stop spam, and then deleted. <a href="/privacy/#the-survey">Details</a></li></ul>
      <p class="small">The results will be published for everyone.</p></section>`;
    root.querySelector('#go').onclick = () => {
      if (s?.finished) return openReport(s.report);
      s = store.begin(store.channel(location.search));
      const list = mainQuestions(s.answers);
      const at = list.findIndex(q => q.id === s.at);
      if (s.at === 'details') details(); else run(null, Math.max(at, 0));
    };
    root.querySelector('#again')?.addEventListener('click', () => run(null, 0));
    root.querySelector('#reset')?.addEventListener('click', async ev => {
      const b = ev.currentTarget, msg = root.querySelector('#resetmsg');
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, start over'; msg.textContent = 'This deletes the answers you gave so far. It cannot be undone.'; return; }
      b.disabled = true;
      const from = s.from;
      try { await store.forget(); } catch { b.disabled = false; msg.textContent = 'We could not start over. Your answers are still here. Please try again in a minute.'; return; }
      s = store.begin(from);
      run(null, 0);
    });
  }

  // list is null for the main survey, because the questions depend on the answers
  function run(list, i) {
    const all = list ?? mainQuestions(s.answers);
    if (i >= all.length) return list ? topicEnd() : details();
    const q = all[i];
    if (!list) { s.at = q.id; store.save(); }
    const go = step => run(list, i + step);
    const now = s.answers[q.id];
    const pct = Math.round(i / all.length * 100);
    const opts = q.options && options(q, s.id);
    const btn = (code, label, on, cls = '') => `<button type="button" class="opt ${cls}" data-v="${code}" aria-pressed="${on}">${esc(label)}</button>`;
    let body = '';
    if (q.type === 'one') body = `<div class="opts">${opts.map(([c, l]) => btn(c, l, now === c)).join('')}</div>`;
    if (q.type === 'many' || q.type === 'top3') body = `<p class="hint">${q.type === 'top3' ? 'Choose up to three' : 'Choose all that fit'}</p><div class="opts">${opts.map(([c, l]) => btn(c, l, now?.includes(c) ?? false, 'multi')).join('')}</div>`;
    if (q.type === 'scale') body = `<div class="scale">${[1, 2, 3, 4, 5].map(n => btn(n, n, now === n)).join('')}</div><div class="ends"><span>${esc(q.ends[0])}</span><span>${esc(q.ends[1])}</span></div>`;
    if (q.type === 'grid') body = `<div class="grid">${q.rows.map(([r, l]) => `<div role="group" aria-label="${esc(l)}"><b>${esc(l)}</b><div>${q.options.map(([c, t]) => `<button type="button" class="opt" data-r="${r}" data-v="${c}" aria-pressed="${now?.[r] === c}">${esc(t)}</button>`).join('')}</div></div>`).join('')}</div>`;
    if (q.type === 'both') body = `<p class="hint">Mark the ones that fit, and leave the rest</p><div class="grid both">${opts.map(([r, l]) => q.alone?.includes(r)
      ? `<div><button type="button" class="opt" data-r="${r}" data-v="${r}" aria-pressed="${has(now?.[r])}">${esc(l)}</button></div>`
      : `<div role="group" aria-label="${esc(l)}"><b>${esc(l)}</b><div>${['already', 'next'].map((c, k) => `<button type="button" class="opt" data-r="${r}" data-v="${c}" aria-pressed="${now?.[r] === c}">${esc(q.pair[k])}</button>`).join('')}</div></div>`).join('')}</div>`;

    root.innerHTML = `<section class="ask"><div class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <p class="kick">${esc(list ? deep.title : q.section)}</p>
      ${q.context ? `<p class="ctx">${esc(q.context)}</p>` : ''}
      <h1 tabindex="-1">${esc(q.text)}</h1>
      ${body}
      ${q.why ? `<p class="why"><b>Why we ask:</b> ${esc(q.why)}</p>` : ''}
      <div class="nav2"><button class="btn2" id="back" type="button">Back</button><span id="state" role="status"></span><button class="btn" id="next" type="button"></button></div></section>`;
    const next = root.querySelector('#next'), back = root.querySelector('#back');
    const first = !list && i === 0;
    const label = () => { const a = has(s.answers[q.id]); next.textContent = a ? 'Next' : 'Skip'; next.classList.toggle('quiet', !a); next.disabled = first && !a; };
    label();
    root.querySelector('h1').focus({ preventScroll: true });
    scrollTo(0, 0);
    back.onclick = () => i > 0 ? go(-1) : list ? openReport(s.report) : intro();
    next.onclick = () => { if (!moving && !tooFast()) go(1); };

    // A fast second tap must not answer or skip the question that has just appeared.
    const shown = performance.now();
    const tooFast = () => performance.now() - shown < 250;
    let moving = false;
    root.querySelector('.ask').onclick = ev => {
      const b = ev.target.closest('.opt');
      if (!b || moving || tooFast()) return;
      const v = q.type === 'scale' ? +b.dataset.v : b.dataset.v;
      let a = s.answers[q.id];
      if (q.type === 'one' || q.type === 'scale') {
        store.answer(q.id, v);
        moving = true;
        setTimeout(() => go(1), 260);
      } else if (q.type === 'many' || q.type === 'top3') {
        a = a ?? [];
        if (a.includes(v)) a = a.filter(x => x !== v);
        else if (q.alone?.includes(v)) a = [v];
        else { a = a.filter(x => !q.alone?.includes(x)); if (q.type === 'top3' && a.length >= 3) { root.querySelector('.hint').classList.add('full'); return; } a = [...a, v]; }
        root.querySelector('.hint').classList.remove('full');
        store.answer(q.id, a.length ? a : null);
      } else {
        const r = b.dataset.r;
        a = { ...a };
        if (a[r] === v) delete a[r];
        else if (q.alone?.includes(r)) a = { [r]: v };
        else { for (const x of q.alone ?? []) delete a[x]; a[r] = v; }
        store.answer(q.id, Object.keys(a).length ? a : null);
      }
      const saved = s.answers[q.id];
      root.querySelectorAll('.opt').forEach(o => {
        const x = o.dataset.v;
        o.setAttribute('aria-pressed', String(q.type === 'one' ? saved === x : q.type === 'scale' ? saved === +x : Array.isArray(saved) ? saved.includes(x) : saved?.[o.dataset.r] === x));
      });
      label();
    };
  }

  // After the progress bar is full. One screen, everything optional.
  function details() {
    s.at = 'details'; store.save();
    root.innerHTML = `<section class="ask"><div class="prog done"><i style="width:100%"></i></div><p class="kick">Last step before your report</p>
      <h1 tabindex="-1">A few details, only for the statistics</h1><p>All optional. We never publish small groups.</p>
      <div class="fields">${DETAILS.map(id => { const q = QUESTIONS.find(x => x.id === id); return `<label for="d-${id}">${esc(q.text)}<select id="d-${id}" data-q="${id}"><option value="">Skip</option>${q.options.map(([c, l]) => `<option value="${c}" ${s.answers[id] === c ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`; }).join('')}</div>
      <div class="nav2"><button class="btn2" id="back" type="button">Back</button><span id="state" role="status"></span><button class="btn" id="next" type="button">See my report</button></div></section>`;
    root.querySelector('h1').focus({ preventScroll: true });
    scrollTo(0, 0);
    root.querySelectorAll('select').forEach(e => { e.onchange = () => store.answer(e.dataset.q, e.value || null); });
    root.querySelector('#back').onclick = () => run(null, mainQuestions(s.answers).length - 1);
    root.querySelector('#next').onclick = () => { s.report = encode(result(s.answers)); store.finish(); openReport(s.report); };
  }

  function topicEnd() {
    s.topics[deep.id] = true; store.save();
    root.innerHTML = `<section class="ask tip"><p class="kick">${esc(deep.title)}</p><h1 tabindex="-1">One idea to try this week</h1><p class="lead">${esc(deep.tip)}</p><button class="btn" id="next" type="button">Back to my report</button></section>`;
    root.querySelector('h1').focus({ preventScroll: true });
    root.querySelector('#next').onclick = () => openReport(s.report);
  }

  store.onStatus(x => {
    const e = root.querySelector('#state');
    if (e) e.textContent = x === 'waiting' ? 'Not sent yet. We will try again.' : x === 'closed' ? 'The survey is closed. You can still get your report.' : 'Saved';
  });
  store.flush();
}
