// Draws the report. Everything shown comes from the result code in the link, so the same link
// shows the same report to everyone, and no server has to know about it.
import { QUESTIONS, ROLES, TOPICS } from './questions.js';
import { AREAS, decode, encode } from './score.js';
import * as store from './store.js';

const SITE = 'https://thesoftwarefactory.site';
const STAGE = [
  ['By hand', 'People type. Autocomplete helps.'],
  ['Agents on laptops', 'A person approves every step.'],
  ['Parallel agents', 'Several sessions per engineer.'],
  ['Agents verify', 'Agents prove their own work.'],
  ['Merge on evidence', 'Most changes merge without a person reading them.'],
  ['Lights out', 'Specs in, software out.'],
];
const STATION = ['Spec', 'Code', 'CI', 'Verify', 'Review', 'Merge', 'Release'];
const AREA = {
  clear: { name: 'Clear work', good: 'Your tickets are clear enough for agents to start.', move: 'Keep the line fed', play: 'keep-the-line-fed', why: 'An agent builds exactly what the ticket says. If the ticket is not clear, speed only gives you the wrong thing sooner.', first: 'Count the tickets that are ready to start today, and divide by what your team ships per day. Less than a week of work means this is your next limit.' },
  fast: { name: 'Fast line', good: 'Changes move quickly from start to production.', move: 'Give every agent its own environment', play: 'environment-per-agent', why: 'Agents finish in minutes. If a change then waits days, or waits for a shared environment, the time you saved is gone.', first: 'Measure how long it takes to bring up your whole product from nothing on a clean machine. That number is the size of the job.' },
  proof: { name: 'Proof', good: 'Agents can show that their work really runs.', move: 'Let agents prove their own work', play: 'agents-prove-their-work', why: 'You can stop reading every change only when something better than reading tells you that it works.', first: 'Add one line to your agent instructions: do not report done until you have run the feature end to end and attached what you saw.' },
  guardrails: { name: 'Guardrails', good: 'Agents work inside clear limits.', move: 'Guardrails before autonomy', play: 'guardrails-before-autonomy', why: 'More freedom for agents is safe only when their access is small and the rules do not depend on good will.', first: 'Ask your security lead what they need to see before agents can work without approval. Write the list down. That list is the project.' },
  measure: { name: 'Measurement', good: 'You know what AI changed, because you measured it.', move: 'Set a baseline and keep measuring', play: 'set-a-baseline', why: 'Without numbers from before, nobody can say if the investment works, and the budget becomes a matter of opinion.', first: 'Choose three numbers the business already cares about. Write down today\'s values, with the date.' },
  people: { name: 'People', good: 'Your team has the skills, and someone leads the change.', move: 'One owner for the whole line', play: 'one-owner-for-the-whole-line', why: 'Speed up one team, and the next team gets the pile. Someone has to see the whole line and be allowed to change it.', first: 'Name the owner. Then go to the team that comes after the one you speed up, and tell them: you are next.' },
};
const BANDS = [[75, 'Almost lights out', 'Your line is ready for much more autonomy.'], [50, 'Ready to let go', 'The base is there. A few weak spots hold you back.'], [25, 'Warming up', 'You have started, but the line is not ready to run alone.'], [0, 'All hands on the line', 'People still hold most of the line together. That is where most of the gain is.']];
const word = v => v === null ? 'Not known' : v >= 75 ? 'Strong' : v >= 50 ? 'Good start' : v >= 25 ? 'Weak' : 'Not in place';
const known = r => AREAS.map((id, i) => ({ id, v: r.areas[i], ...AREA[id] })).filter(a => a.v !== null);

export function describe(r) {
  const areas = known(r);
  const moves = areas.filter(a => a.v < 100).sort((a, b) => a.v - b.v).slice(0, 3);
  const best = areas.filter(a => a.v >= 60 && !moves.includes(a)).sort((a, b) => b.v - a.v)[0] ?? null;
  const band = r.total === null ? null : BANDS.find(b => r.total >= b[0]);
  let gap = '';
  if (r.stage !== null && r.goal !== null) {
    const steps = r.goal - r.stage;
    const start = moves[0] ? ` Start with ${moves[0].name.toLowerCase()}.` : '';
    gap = steps <= 0 ? 'The plan for 2027 is to stay at this stage and make it work better.' + start
      : `The plan is to move ${steps === 1 ? 'one stage' : steps + ' stages'} by the end of 2027. ` + (r.total === null ? start.trim() : r.total >= 25 * (r.goal - 1) ? 'The line looks ready for it.' + start : 'The line is not ready for it yet.' + start);
  }
  return { areas, moves, best, band, gap, title: band ? band[1] : 'Your partial picture', line: band ? band[2] : 'There were not enough answers for a full score. This is what the answers do show.' };
}

const roadTheme = s => s === null ? 1 : s;

function html(r, d) {
  const stage = r.stage === null ? null : STAGE[r.stage];
  return `
<section class="hero s${roadTheme(r.stage)}">
  <div class="top"><p class="kick">Software factory readiness, 2027</p>
    ${r.stage === null ? '' : `<div class="lamps" role="img" aria-label="${5 - r.stage} of 5 lamps are still on">${[0, 1, 2, 3, 4].map(i => `<i class="${i < 5 - r.stage ? 'on' : ''}"></i>`).join('')}<span>${r.stage === 5 ? 'All lamps are out' : `${5 - r.stage} of 5 lamps still on`}</span></div>`}</div>
  <div class="head"><div><h1>${d.title}</h1><p class="lead">${d.line}</p>${d.gap ? `<p>${d.gap}</p>` : ''}</div>
    ${r.total === null ? '' : `<p class="num" aria-label="Score ${r.total} out of 100"><b>${r.total}</b><span>out of 100</span></p>`}</div>
  ${stage ? `<ol class="road">${STAGE.map((s, i) => `<li class="${i === r.stage ? 'now' : ''} ${i === r.goal ? 'goal' : ''} ${i < r.stage ? 'past' : ''}"><em>${i === r.stage && i === r.goal ? 'Today and 2027' : i === r.stage ? 'Today' : i === r.goal ? 'End of 2027' : ''}</em><i></i><span>${s[0]}</span></li>`).join('')}</ol>` : ''}
</section>
<section class="cols"><div><h2>Six areas</h2><ul class="areas">${AREAS.map((id, i) => { const v = r.areas[i]; return `<li class="${v === null ? 'no' : v < 50 ? 'low' : ''}"><span>${AREA[id].name}</span><i><b style="width:${v ?? 0}%"></b></i><strong>${v ?? ''}</strong><em>${word(v)}</em></li>`; }).join('')}</ul></div>
  <div><h2>${r.wait === null ? 'Your line' : 'Where work piles up'}</h2><div class="line">${STATION.map((s, i) => `<div>${i === r.wait ? '<i></i>' : ''}<span class="${i === r.wait ? 'hot' : ''}">${s}</span></div>`).join('')}</div>
  <p>${r.wait === null ? 'No single place was named. Follow one change from start to production, and note where it waits.' : `Work waits longest at ${STATION[r.wait]}. ${r.wait === 0 ? 'Faster coding will not help much until more work is ready to start.' : 'Speeding up the steps before it will only make the pile bigger.'}`}</p>
  ${d.best ? `<p class="works"><b>What already works:</b> ${d.best.good}</p>` : ''}</div></section>
${d.moves.length ? `<section><h2>${d.moves.length === 3 ? 'Three moves' : 'Next moves'} for 2027</h2><ol class="moves">${d.moves.map((m, i) => `<li><p class="tag">${m.name}, ${m.v} out of 100</p><h3>${m.move}</h3><p>${m.why}</p><p class="mon"><b>First step:</b> ${m.first}</p><a href="${SITE}/playbook/${m.play}/">Read the play</a></li>`).join('')}</ol></section>` : ''}`;
}

// The picture for a post or a slide. 1200 x 630, the size social networks use.
export async function card(r) {
  const d = describe(r), c = document.createElement('canvas');
  c.width = 1200; c.height = 630;
  await Promise.all(['900 90px "Big Shoulders Display"', '600 24px "IBM Plex Sans"'].map(f => document.fonts.load(f))).catch(() => {});
  const x = c.getContext('2d'), D = '"Big Shoulders Display", Impact, sans-serif', B = '"IBM Plex Sans", sans-serif';
  const t = (s, px, py, font, fill, align = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s, px, py); };
  x.fillStyle = '#171c1a'; x.fillRect(0, 0, 1200, 630);
  t('SOFTWARE FACTORY READINESS, 2027', 64, 84, `600 24px ${B}`, '#ffb02e');
  if (r.stage !== null) for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(980 + i * 38, 76, 13, 0, 7); x.fillStyle = i < 5 - r.stage ? '#ffb02e' : '#3a4540'; x.fill(); }
  t(d.title.toUpperCase(), 64, 186, `900 92px ${D}`, '#f1f2ec');
  t(r.stage === null ? 'How ready is the line for AI agents?' : `Stage today: ${STAGE[r.stage][0]}`, 64, 236, `600 28px ${B}`, '#c3c8bc');
  if (r.total !== null) { t(String(r.total), 64, 500, `900 270px ${D}`, '#ffb02e'); t('out of 100', 68, 552, `600 28px ${B}`, '#c3c8bc'); }
  const left = r.total === null ? 64 : 520, wide = 1136 - left - 260;
  AREAS.forEach((id, i) => {
    const y = 306 + i * 46, v = r.areas[i];
    t(AREA[id].name, left, y, `600 24px ${B}`, '#f1f2ec');
    x.fillStyle = '#3a4540'; x.fillRect(left + 180, y - 18, wide, 20);
    if (v !== null) { x.fillStyle = '#ffb02e'; x.fillRect(left + 180, y - 18, wide * v / 100, 20); }
    t(v === null ? '?' : String(v), 1136, y, `600 24px ${B}`, '#f1f2ec', 'right');
  });
  t('thesoftwarefactory.site/survey', 1136, 594, `600 22px ${B}`, '#8d968c', 'right');
  return c.toDataURL('image/png');
}

const shareBox = own => `<section class="share"><div><h2>${own ? 'Show it to your team' : 'Pass it on'}</h2><p>${own ? 'Anyone with the link sees this same report: the status, the weak areas and the moves. It shows your scores, not your answers. Send it only to people who should see it.' : 'The same link opens the same report for everyone.'}</p>
  <div class="btns"><button class="btn" id="phone" hidden>Share</button><button class="btn" id="copy">Copy the link</button><a class="btn2" id="li" target="_blank" rel="noopener">LinkedIn</a><a class="btn2" id="xx" target="_blank" rel="noopener">X</a><a class="btn2" id="wa" target="_blank" rel="noopener">WhatsApp</a></div><input id="link" readonly aria-label="Link to this report"></div>
  <div><img id="card" alt="Picture of the result" width="1200" height="630"><a class="btn2" id="dl" download="software-factory-readiness.png">Download the picture</a></div></section>`;

export function topicQuestions(topic, answers) {
  const role = ROLES[answers.work] ?? 'X';
  return topic.questions.map(id => QUESTIONS.find(q => q.id === id))
    .filter(q => (q.who === 'A' || q.who.includes(role)) && (!q.when || q.when[1].includes(answers[q.when[0]]))).slice(0, 5);
}

function ownParts(s, d) {
  const weak = new Set(d.moves.map(m => m.id));
  const open = TOPICS.map(t => ({ ...t, count: topicQuestions(t, s.answers).length })).filter(t => t.count >= 2)
    .sort((a, b) => weak.has(b.area) - weak.has(a.area));
  return `<section class="deeper"><h2>Go deeper on a topic</h2><p>Optional. Each topic has up to five quick questions and ends with one practical idea for your team. Your answers also make the industry report better.</p>
  <ul>${open.map(t => `<li><a href="${paths.topic(t.id)}" class="${s.topics[t.id] ? 'done' : ''}"><b>${t.title}</b><span>${s.topics[t.id] ? 'Done. Thank you.' : `${t.count} questions${weak.has(t.area) ? ', close to a weak area of yours' : ''}`}</span></a></li>`).join('')}</ul></section>
<section class="cols"><form id="mail"><h2>Get the industry report</h2><p>We will send it once, when it is ready. Your address is stored apart from your answers.</p><div class="row"><input id="email" type="email" required autocomplete="email" aria-label="Email" placeholder="you@company.com"><button class="btn">Send it to me</button></div><p id="mailmsg" role="status"></p></form>
<div><h2>Your answers</h2><p>They are saved without your name. You can delete them at any time from this browser.</p><button class="btn2" id="del">Delete my answers</button><p id="delmsg" role="status"></p></div></section>`;
}

const about = `<details class="about"><summary>How the score works</summary><p>Up to 18 questions count, depending on your role. They cover six areas: clear work, a fast line, proof, guardrails, measurement and people. Each answer gives 0 to 100 points, each area is the average of its answers, and the score is the average of the areas. "Hard to say" and skipped questions do not count, and with fewer than four known areas there is no total. Your stage, your plan for 2027 and where work waits are shown next to the score, but do not change it. This is a self-assessment. The points are our judgment, not a proven model, and <a href="https://github.com/marshal-org/the-software-factory/blob/main/src/survey/score.js">anyone can read and question them</a>.</p></details>`;

export const paths = { survey: '/survey/', topic: id => `/survey/#topic-${id}`, report: () => location.origin + '/survey/report/' };

export function mountReport(root, code) {
  const r = decode(code), s = store.load();
  if (!r) {
    root.innerHTML = `<section class="hero s1"><h1>No report here</h1><p class="lead">This link is not complete. Ask for it again, or get your own report.</p><a class="btn" href="${paths.survey}">Start the survey</a></section>`;
    return;
  }
  const d = describe(r);
  const own = Boolean(s?.finished && s.report === encode(r));
  root.innerHTML = html(r, d) + shareBox(own) + (own ? ownParts(s, d)
    : `<section class="cta"><h2>How ready is your team?</h2><p>Answer the same questions for about 10 minutes and get your own report. No name and no sign-in.</p><a class="btn" href="${paths.survey}?from=shared-report">Get my report</a></section>`) + about;
  document.title = `${d.title}${r.total === null ? '' : `, ${r.total} out of 100`} · The Software Factory`;

  const $ = id => root.querySelector('#' + id);
  const link = `${paths.report()}#${encode(r)}`, e = encodeURIComponent;
  const text = r.total === null ? 'How ready is our line for AI agents?' : `Our software factory readiness is ${r.total} out of 100: ${d.title}.`;
  $('link').value = link;
  $('li').href = `https://www.linkedin.com/sharing/share-offsite/?url=${e(link)}`;
  $('xx').href = `https://x.com/intent/post?url=${e(link)}&text=${e(text)}`;
  $('wa').href = `https://wa.me/?text=${e(text + ' ' + link)}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { // the phone's own share menu
    $('phone').hidden = false;
    $('phone').onclick = () => navigator.share({ title: document.title, text, url: link }).catch(() => {}); // closed without sharing
  }
  $('copy').onclick = async ev => {
    const b = ev.currentTarget;
    try { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } catch { $('link').focus(); $('link').select(); b.textContent = 'Copy it from the box'; }
    setTimeout(() => { b.textContent = 'Copy the link'; }, 2500);
  };
  const img = $('card'), dl = $('dl');
  card(r).then(src => { img.src = src; dl.href = src; });

  if (!own) return;
  store.flush();
  $('mail').onsubmit = async ev => {
    ev.preventDefault();
    try { await store.sendEmail($('email').value); $('mailmsg').textContent = 'Done. We will write once, when the report is ready.'; $('mail').querySelector('.row').hidden = true; } catch (err) { $('mailmsg').textContent = err.message === 'preview' ? 'This is a preview, so nothing was sent.' : err.message === 'bad email' ? 'Please check the address.' : 'It was not sent. Please try again in a minute.'; }
  };
  $('del').onclick = async ev => {
    const b = ev.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, delete everything'; $('delmsg').textContent = 'This cannot be undone. The link you shared will still work, because the result is inside the link.'; return; }
    try { await store.forget(); $('delmsg').textContent = 'Your answers are deleted.'; b.remove(); } catch { $('delmsg').textContent = 'They were not deleted. Please try again in a minute.'; }
  };
}
