/* Broad Spectrum - game logic. Data lives in data.js. */
(() => {
const app = document.getElementById('app');
const INK = '#12263a';
const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const D = id => DRUGS.find(d => d.id === id);
let S = {};

/* ---------- sound (Web Audio, no files needed) ---------- */
let AC;
const ctx = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
function beep() {
  try { const c = ctx(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + .06);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .18); } catch (e) {}
}
function paper() {
  try { const c = ctx(), t = c.currentTime, n = Math.floor(c.sampleRate * .14), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.2) * (x < .06 ? x / .06 : 1) * (Math.random() < .08 ? 1.6 : 1); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .7; g.gain.value = .35;
    s.connect(f).connect(g).connect(c.destination); s.start(t); } catch (e) {}
}

/* ---------- cartoon art ---------- */
const doctorArt = `<svg viewBox="0 0 120 170" aria-label="Doctor">
<path d="M18 168V110q0-26 26-30h32q26 4 26 30v58z" fill="#fff" stroke="${INK}" stroke-width="4"/>
<path d="M46 80l14 30 14-30" fill="#3aa6a0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="M42 84q-10 30 8 42 14 8 22-6 6-14-2-36" fill="none" stroke="${INK}" stroke-width="4"/>
<circle cx="52" cy="130" r="7" fill="#c9d3da" stroke="${INK}" stroke-width="3"/>
<circle cx="60" cy="48" r="30" fill="#f1c27d" stroke="${INK}" stroke-width="4"/>
<path d="M30 46q-2-28 30-28t30 28q-12-14-30-14t-30 14z" fill="#5a3a22" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<circle cx="49" cy="50" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="71" cy="50" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/>
<path d="M57 50h6" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="51" r="2.5" fill="${INK}"/><circle cx="72" cy="51" r="2.5" fill="${INK}"/>
<path d="M50 64q10 9 20 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></svg>`;

const drugArt = d => d.art || (d.route === 'PO'
  ? `<svg viewBox="0 0 100 70"><g transform="rotate(-30 50 35)"><rect x="12" y="20" width="76" height="30" rx="15" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M50 20h23a15 15 0 0 1 0 30H50z" fill="${d.color}" stroke="${INK}" stroke-width="3"/></g></svg>`
  : `<svg viewBox="0 0 100 70"><rect x="44" y="3" width="12" height="9" rx="2" fill="${INK}"/><rect x="26" y="10" width="48" height="42" rx="12" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="29" y="30" width="42" height="19" rx="9" fill="${d.color}"/><path d="M50 52v14" stroke="${INK}" stroke-width="3"/></svg>`);

const bugArt = b => {
  if (b.art) return b.art;
  const s = `fill="${b.color}" stroke="${INK}" stroke-width="4"`, tough = b.flags.length > 0;
  const body = {
    coccus: `<circle cx="100" cy="105" r="62" ${s}/>`,
    rod: `<rect x="25" y="55" width="150" height="100" rx="50" ${s}/>`,
    cluster: [[68,85],[132,85],[74,142],[126,142],[100,108]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="40" ${s}/>`).join(''),
    chain: [50,100,150].map(x => `<circle cx="${x}" cy="105" r="38" ${s}/>`).join(''),
    diplo: `<circle cx="65" cy="105" r="48" ${s}/><circle cx="135" cy="105" r="48" ${s}/>`,
  }[b.shape] || `<circle cx="100" cy="105" r="62" ${s}/>`;
  const horns = tough ? `<path d="M70 62l-14-32 32 20zM130 62l14-32-32 20z" fill="${INK}"/>` : '';
  const brows = tough ? `<path d="M68 82l22 8M132 82l-22 8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '';
  const mouth = tough ? `<path d="M82 128q18-12 36 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : `<path d="M82 124q18 16 36 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const face = `<circle cx="84" cy="102" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="116" cy="102" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="86" cy="104" r="4.5" fill="${INK}"/><circle cx="114" cy="104" r="4.5" fill="${INK}"/>`;
  return `<svg viewBox="0 0 200 190" aria-label="${b.name}">${horns}${body}${face}${brows}${mouth}</svg>`;
};

/* ---------- helpers ---------- */
const card = (id, i, cls = '') => { const d = D(id); return `<button class="card ${cls}" data-act="card" data-i="${i}"><div class="art">${drugArt(d)}</div><b>${d.name}</b><span class="rt ${d.route}">${d.route === 'IV' ? 'IV' : 'Oral'}</span></button>`; };
const bar = () => `<div class="bar"><span>Round ${S.round}/${CONFIG.rounds}</span><span>Points: ${S.pts}</span><span>Hand: ${S.hand.length}</span></div>`;

/* ---------- screens ---------- */
function menu() {
  app.innerHTML = `<div class="center menu"><div class="hero"><div class="doc">${doctorArt}</div><div class="deco">${bugArt(BUGS.find(b => b.id === 'mrsa-bacteraemia') || BUGS[0])}</div></div>
  <h1>Broad Spectrum</h1><p class="sub">Right drug. Right bug. Right route.</p>
  <button class="btn" data-act="start">Start</button>
  <p class="disc">For educational purposes only. Designed using Claude AI.</p></div>`;
}

function draft() {
  const broad = DRUGS.filter(d => d.broad).length >= CONFIG.minBroadInOffer;
  let o; do { o = sh(DRUGS).slice(0, CONFIG.offered).map(d => d.id); } while (broad && o.filter(id => D(id).broad).length < CONFIG.minBroadInOffer);
  S = { offer: o, sel: new Set(), round: 0, hand: [], used: [], pts: 0 };
  drawDraft();
}
function drawDraft() {
  const n = S.sel.size, k = CONFIG.keep;
  app.innerHTML = `<div class="wrap"><h2>Choose your formulary</h2><p class="sub">Keep ${k} of ${CONFIG.offered} cards. Each card is single use.</p>
  <div class="cards">${S.offer.map((id, i) => card(id, i, S.sel.has(i) ? 'sel' : '')).join('')}</div>
  <div class="foot"><span>${n}/${k} selected</span><button class="btn" data-act="begin" ${n === k ? '' : 'disabled'}>Begin rounds</button></div></div>`;
}

function nextRound() {
  S.round++; S.sel = new Set();
  if (!S.hand.length) return end(true, 'You ran out of antibiotic cards.');
  const pool = BUGS.filter(b => b.tier === S.round && !S.used.includes(b.id));
  const any = BUGS.filter(b => !S.used.includes(b.id));
  S.bug = pick(pool.length ? pool : any.sort((a, b) => Math.abs(a.tier - S.round) - Math.abs(b.tier - S.round)).slice(0, 3));
  S.used.push(S.bug.id);
  drawRound();
}
function drawRound() {
  const b = S.bug, has = S.sel.size === 1;
  app.innerHTML = `<div class="wrap">${bar()}
  <div class="arena"><div class="doc">${doctorArt}</div><div class="dish">${bugArt(b)}</div></div>
  <div class="info"><h2><i>${b.name}</i></h2><p>${b.site}</p><div class="flags">${b.flags.map(f => `<span class="flag">${f}</span>`).join('')}</div></div>
  <div class="cards">${S.hand.map((id, i) => card(id, i, S.sel.has(i) ? 'sel' : '')).join('')}</div>
  <div class="foot"><span>Choose one antibiotic</span><button class="btn" data-act="rx" ${has ? '' : 'disabled'}>Prescribe</button></div></div>`;
}

function prescribe() {
  const i = [...S.sel][0], id = S.hand.splice(i, 1)[0], d = D(id), r = S.bug.works[id];
  let bonus = null, head, cls, txt;
  if (!r) { head = 'Treatment failure: 0 points'; cls = 'bad'; txt = `${d.name} (${d.route}) has no reliable activity against this isolate.`; }
  else if (r === 'ok') { head = 'Effective, route not ideal: 1 point'; cls = 'meh'; S.pts += 1; txt = `${d.name} (${d.route}) works, but a better route exists for this infection.`; }
  else { head = 'Ideal choice: 2 points'; cls = 'good'; S.pts += 2; bonus = pick(DRUGS).id; S.hand.push(bonus); txt = `${d.name} (${d.route}) is effective by the right route.`; }
  app.innerHTML = `<div class="wrap result ${cls}">${bar()}
  <div class="arena"><div class="doc">${doctorArt}</div><div class="dish">${bugArt(S.bug)}</div></div>
  <h2>${head}</h2><p>${txt}${S.bug.note ? ' ' + S.bug.note : ''}</p>
  ${bonus ? `<p>Bonus card earned:</p><div class="cards one">${card(bonus, 0)}</div>` : ''}
  <button class="btn" data-act="next">${S.round === CONFIG.rounds ? 'Finish' : 'Next round'}</button></div>`;
}

function end(early, why) {
  const rank = RANKS.filter(r => S.pts >= r.min).pop().title, max = CONFIG.rounds * 2;
  app.innerHTML = `<div class="center win"><div class="doc big">${doctorArt}</div>
  <h1>${early ? 'Game over' : 'Course complete'}</h1>
  <p class="sub">${early ? why : `All ${CONFIG.rounds} infections treated.`}</p>
  <p class="score">${S.pts} / ${max} points</p><p class="rank">${rank}</p>
  <button class="btn" data-act="start">Play again</button></div>`;
}

/* ---------- input ---------- */
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act, i = +el.dataset.i;
  a === 'card' ? paper() : beep();
  if (a === 'start') draft();
  else if (a === 'card') {
    if (S.round === 0) { S.sel.has(i) ? S.sel.delete(i) : (S.sel.size < CONFIG.keep && S.sel.add(i)); drawDraft(); }
    else { S.sel = new Set([i]); drawRound(); }
  }
  else if (a === 'begin') { S.hand = [...S.sel].sort((x, y) => x - y).map(k => S.offer[k]); nextRound(); }
  else if (a === 'rx') prescribe();
  else if (a === 'next') S.round === CONFIG.rounds ? end(false) : nextRound();
});
menu();
})();
