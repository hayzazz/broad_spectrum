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
  try { const c = ctx(), t = c.currentTime, n = Math.floor(c.sampleRate * .16), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 1.6) * Math.min(1, x / .15); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .5; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.value = .16;
    s.connect(f).connect(lp).connect(g).connect(c.destination); s.start(t); } catch (e) {}
}

function tone(f, t0, dur, type = 'square', vol = .1, f2) {
  const c = ctx(), t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
}
function hit(vol, fc) {
  const c = ctx(), n = Math.floor(c.sampleRate * .14), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = fc; g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start();
}
/* Result jingles: 'super', 'ok', 'bad' */
function sfx(kind) {
  try {
    if (kind === 'super') { hit(.4, 5000); tone(130, 0, .2, 'sine', .3, 60); [523, 659, 784, 1047].forEach((fr, i) => tone(fr, .14 + i * .08, .16)); tone(1047, .5, .4); }
    else if (kind === 'ok') { hit(.25, 2500); tone(120, 0, .18, 'sine', .25, 60); tone(392, .16, .12, 'square', .09); tone(494, .26, .22, 'square', .09); }
    else { hit(.1, 900); tone(330, .14, .22, 'triangle', .18, 230); tone(262, .34, .26, 'triangle', .18, 170); tone(196, .58, .45, 'triangle', .18, 110); }
  } catch (e) {}
}

/* ---------- cartoon art ---------- */
const doctorArt = (st = 'idle') => {
  const w = `fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"`;
  const pup = st === 'cry' ? 54 : 51;
  const eyes = `<circle cx="49" cy="50" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="71" cy="50" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M57 50h6" stroke="${INK}" stroke-width="3"/>` +
    (st === 'cheer' ? `<path d="M43 52q6-8 12 0M65 52q6-8 12 0" ${w}/>` : `<circle cx="50" cy="${pup}" r="2.5" fill="${INK}"/><circle cx="72" cy="${pup}" r="2.5" fill="${INK}"/>`) +
    (st === 'cry' ? `<path d="M40 37l16 6M80 37l-16 6" ${w}/>` : '');
  const mouth = { idle: `<path d="M50 64q10 9 20 0" ${w}/>`, smile: `<path d="M46 63q14 14 28 0" ${w}/>`, cheer: `<path d="M46 62h28q-2 17-14 17t-14-17z" fill="#7a1f2b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`, cry: `<path d="M50 74q10-10 20 0" ${w}/>` }[st];
  const cheeks = st === 'smile' || st === 'cheer' ? `<circle cx="39" cy="65" r="5" fill="#f28b9b" opacity=".6"/><circle cx="81" cy="65" r="5" fill="#f28b9b" opacity=".6"/>` : '';
  const tears = st === 'cry' ? `<path class="tear" d="M45 60q-5 9 0 11q5-2 0-11z" fill="#6ec6ff" stroke="${INK}" stroke-width="2"/><path class="tear t2" d="M75 60q-5 9 0 11q5-2 0-11z" fill="#6ec6ff" stroke="${INK}" stroke-width="2"/>` : '';
  const arm = (cls, x, hx) => `<g class="${cls}"><rect x="${x}" y="92" width="22" height="50" rx="11" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${hx}" cy="144" r="9" fill="#f1c27d" stroke="${INK}" stroke-width="3"/></g>`;
  return `<svg class="dr ${st}" viewBox="0 0 120 170" aria-label="Doctor"><g class="all"><g class="breathe">
  ${arm('armL', 6, 17)}${arm('armR', 92, 103)}
  <path d="M18 168V110q0-26 26-30h32q26 4 26 30v58z" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <path d="M46 80l14 30 14-30" fill="#3aa6a0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M42 84q-10 30 8 42 14 8 22-6 6-14-2-36" fill="none" stroke="${INK}" stroke-width="4"/>
  <circle cx="52" cy="130" r="7" fill="#c9d3da" stroke="${INK}" stroke-width="3"/>
  <g class="head"><circle cx="60" cy="48" r="30" fill="#f1c27d" stroke="${INK}" stroke-width="4"/>
  <path d="M30 46q-2-28 30-28t30 28q-12-14-30-14t-30 14z" fill="#5a3a22" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  ${cheeks}${eyes}${mouth}${tears}</g></g></g></svg>`;
};
const organArt = b => b.organArt || (typeof ORGANS !== 'undefined' && ORGANS[b.organ]) || '';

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
const card = (id, i, cls = '', act = 'card') => { const d = D(id); return `<button class="card ${cls}" data-act="${act}" data-i="${i}"><div class="art">${drugArt(d)}</div><b>${d.short || d.name}</b><span class="rt ${d.route}">${d.route === 'IV' ? 'IV' : 'Oral'}</span></button>`; };

/* ---------- patient factors: renal function and drug interactions ---------- */
function rate(b, id) {
  let r = b.works[id] || 0; if (r === 'ok' && S.cur.perk === 'pkpd') r = 'ideal'; const why = [], p = b.pt || {};
  const apply = x => { if (!r || r === 'risky' || !x) return; if (x.lvl === 'avoid') r = 'risky'; else if (r === 'ideal') r = 'ok'; why.push(x.why); };
  if (p.renal && S.cur.perk !== 'renal') apply(RENAL[id]);
  (p.meds || []).forEach(m => apply(MEDS[m].ix[id]));
  return { r, why };
}
const ptChips = b => { const p = b.pt || {}; return (p.renal ? `<span class="flag pt">eGFR ${p.renal}</span>` : '') + (p.meds || []).map(m => `<span class="flag pt">On ${MEDS[m].label}</span>`).join(''); };
function review() {
  if (!S.hand.length) return '';
  S.rv = S.hand.map(x => rate(S.bug, x)); const cl = { ideal: 'g', ok: 'y' }, none = !S.rv.some(x => x.r === 'ideal' || x.r === 'ok');
  return `<div class="legend">${none ? '<b>No suitable antibiotics were available.</b> Tap a card for why.' : 'Your hand:<span class="lg" style="background:#5bc47a"></span>ideal<span class="lg" style="background:#f4b942"></span>okay<span class="lg" style="background:#e4572e"></span>not suitable. Tap for why.'}</div><div class="cards">${S.hand.map((x, k) => card(x, k, cl[S.rv[k].r] || 'r', 'peek')).join('')}</div>`;
}
function peek(i) {
  const x = S.rv[i], d = D(S.hand[i]);
  const v = x.r === 'ideal' ? 'Ideal choice.' : x.r === 'ok' ? 'Would work, but not ideal.' : x.r === 'risky' ? 'Effective, but unsafe for this patient.' : 'Not suitable.';
  app.querySelectorAll('.card').forEach(c => c.classList.toggle('sel', +c.dataset.i === i));
  typeMsg(`${d.name} (${d.route === 'IV' ? 'IV' : 'oral'}): ${v}\n${x.why.length ? x.why.join(' ') : (S.bug.works[S.hand[i]] ? '' : 'No useful activity against this bug.')}`);
}

/* ---------- screens ---------- */
let tw;
function typeMsg(text) {
  const el = document.getElementById('msg'); clearInterval(tw); let i = 0;
  tw = setInterval(() => { if (!el.isConnected) return clearInterval(tw); el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(tw); }, 24);
  el.onclick = () => { clearInterval(tw); el.textContent = text; };
}

function menu() {
  homeBtn.hidden = true;
  app.innerHTML = `<div class="center menu"><div class="hero"><div class="doc">${doctorArt()}</div><div class="deco">${bugArt(BUGS.find(b => b.id === 'mrsa-bacteraemia') || BUGS[0])}</div></div>
  <h1>Broad Spectrum</h1><p class="sub">Picking the right drug for the right bug</p>
  <button class="btn" data-act="start">Start</button><button class="btn alt" data-act="how">How to play</button>
  <p class="disc">For educational purposes only. Designed using Claude AI.</p></div>`;
}

function how() {
  app.innerHTML = `<div class="wrap how"><h2>How to play</h2>
  <p>You are a doctor treating infections with the right antibiotic.</p>
  <ul><li>Keep ${CONFIG.keep} of ${CONFIG.offered} offered cards, mostly broad-spectrum. Each card is one drug and one route, single use.</li>
  <li>Each of ${CONFIG.rounds} rounds, a bacterium appears with its site, resistances and patient details (kidney function, interacting medicines). Play one card.</li>
  <li>Optimal: 2 points and a choice of 2 perks. Effective: 1 point and a perk. Effective but unsafe: 0.5 points and a perk. Not effective: 0 points. Every round also gives you a free random card.</li>
  <li>Perks give hints, extra cards, bonus points or a chosen case type for the next round.</li>
  <li>After a round without an optimal pick, your remaining cards turn green, yellow or red. Tap one to see why.</li>
  <li>Bacteria get tougher each round. Your points out of ${CONFIG.rounds * 2} set your rank.</li></ul>
  <button class="btn" data-act="menu">Back</button></div>`;
}

function draft() {
  const B = sh(DRUGS.filter(d => d.broad)), N = sh(DRUGS.filter(d => !d.broad)), nb = Math.min(CONFIG.minBroadInOffer, B.length);
  const o = sh([...B.slice(0, nb), ...N.slice(0, CONFIG.offered - nb)]).map(d => d.id);
  S = { offer: o, sel: new Set(), round: 0, hand: [], used: [], pts: 0, cur: {}, next: {} };
  drawDraft();
}
function drawDraft() {
  const n = S.sel.size, k = CONFIG.keep;
  app.innerHTML = `<div class="wrap"><h2>Choose your formulary</h2><p class="sub">Keep ${k} of ${CONFIG.offered} cards. Each card is single use.</p>
  <div class="cards">${S.offer.map((id, i) => card(id, i, S.sel.has(i) ? 'sel' : '')).join('')}</div>
  <div class="foot"><span>${n}/${k} selected</span><button class="btn" data-act="begin" ${n === k ? '' : 'disabled'}>Begin rounds</button></div></div>`;
}

function nextRound() {
  S.round++; S.sel = new Set(); S.cur = S.next; S.next = {};
  if (!S.hand.length) return end(true, 'You ran out of antibiotic cards.');
  const fresh = f => BUGS.filter(b => f(b) && !S.used.includes(b.id));
  let pool = S.cur.perk === 'animal' ? fresh(isZoo) : S.cur.perk === 'bread' ? fresh(b => b.tier === 1) : [];
  if (!pool.length) pool = fresh(b => b.tier === S.round);
  if (!pool.length) pool = fresh(() => true).sort((a, b) => Math.abs(a.tier - S.round) - Math.abs(b.tier - S.round)).slice(0, 3);
  S.bug = pick(pool); S.used.push(S.bug.id);
  drawRound();
}

/* Pokemon-style encounter scene */
function scene(st, hp) {
  const b = S.bug, pp = Math.round(S.pts / (CONFIG.rounds * 2) * 100);
  return `<div class="battle">
  <div class="ebox"><div class="nm"><i>${b.name}</i></div><div class="site">${b.site}</div></div>
  <div class="organ" title="${b.site}">${organArt(b)}</div>
  <div class="enemy"><div class="plat"></div>${bugArt(b)}</div>
  <div class="player"><div class="plat"></div>${doctorArt(st)}</div>
  <div class="pbox"><div class="nm"><span>Doctor</span><span>Round ${S.round}/${CONFIG.rounds}</span></div><div class="hp"><em>Points</em><div class="trk"><div class="fill good" style="width:${pp}%"></div></div></div><div class="site">${S.pts}/${CONFIG.rounds * 2} points, ${S.hand.length} cards left</div></div>
  </div>
  <div class="flags">${b.flags.map(f => `<span class="flag">${f}</span>`).join('')}${ptChips(b)}</div>`;
}

function drawRound() {
  const b = S.bug, pk = S.cur.perk;
  const cls = id => { const x = rate(b, id); return [pk === 'culture' && !x.r ? 'r' : '', pk === 'idc' ? (x.r === 'ideal' ? 'g' : x.r === 'ok' ? 'y' : '') : '', pk === 'pharm' && hasIx(b, id) ? 'ix' : ''].join(' '); };
  app.innerHTML = `<div class="wrap">${scene('idle')}<div class="msg${pk ? ' perk' : ''}" id="msg"></div>
  <div class="cards">${S.hand.map((id, i) => card(id, i, cls(id))).join('')}</div>
  <div class="foot"><span>Choose one antibiotic</span><button class="btn" data-act="rx" disabled>Prescribe</button></div></div>`;
  typeMsg(bugText(b));
}

/* ---------- rewards and perks ---------- */
const maxPts = () => CONFIG.rounds * 2;
const add = p => { S.pts = Math.min(maxPts(), S.pts + p); };
const rcd = id => `${D(id).name} (${D(id).route === 'IV' ? 'IV' : 'oral'})`;
const randDrug = () => pick(DRUGS).id;
const hasIx = (b, id) => ((b.pt && b.pt.meds) || []).some(m => MEDS[m].ix[id]);
const isZoo = b => b.flags.includes('zoonosis');
function bugText(b) {
  const p = b.pt || {}, pk = PERKS.find(x => x.id === S.cur.perk), L = [`A wild ${b.name} appeared!`, ...(pk ? [`PERK ACTIVE: ${pk.name} (${pk.hint || pk.desc})`] : []), `Site: ${b.site}${pk && pk.id === 'pkpd' ? ' (ignored by perk)' : ''}`], pt = [];
  if (b.flags.length) L.push('Resistance/features: ' + b.flags.join(', '));
  if (p.renal) pt.push(`eGFR ${p.renal} (renal impairment${pk && pk.id === 'renal' ? ', ignored' : ''})`);
  (p.meds || []).forEach(m => pt.push(`on ${MEDS[m].label}`));
  if (pt.length) L.push('Patient: ' + pt.join('; '));
  return L.join('\n');
}
const perkZone = (t, c, free) => `<div class="legend ${c}"><b>${t}</b> ${S.pk.length > 1 ? 'Choose one perk to keep.' : 'Claim your perk.'} Free card added: ${rcd(free)}.</div><div class="cards pk" style="--n:${S.pk.length + 1}">${S.pk.map((id, k) => { const p = PERKS.find(x => x.id === id); return `<button class="card perk" data-act="perk" data-i="${k}"><b>${p.name}</b><span class="pd">${p.desc}</span></button>`; }).join('')}${card(free, 9, 'sel', 'none')}</div>`;

function prescribe() {
  const i = [...S.sel][0], id = S.hand.splice(i, 1)[0], { r, why } = rate(S.bug, id), last = S.round === CONFIG.rounds;
  const st = !r || r === 'risky' ? 'cry' : r === 'ok' ? 'smile' : 'cheer', fx = r === 'ideal' ? 'explode' : !r ? 'shine' : 'fade';
  const lines = [`Doctor used ${rcd(id)}!`]; S.res = r; S.pk = null;
  if (!r) { lines.push("It's not very effective!"); if (S.cur.perk === 'icu') { add(1); lines.push('ICU review: +1 point anyway.'); } else lines.push('No points.'); }
  else if (r === 'risky') { add(.5); lines.push("It's effective, but unsafe for this patient!", ...why, '+0.5 points.'); }
  else if (r === 'ok') { add(1); lines.push('It was effective, but not the ideal choice.', ...why, '+1 point.'); }
  else { add(2); lines.push("It's super effective!", '+2 points.'); }
  const perks = r === 'ideal' && !last; let free;
  if (perks) { free = randDrug(); S.hand.push(free); S.pk = sh(PERKS).slice(0, 2).map(p => p.id); lines.push(`Free card: ${rcd(free)}.`, 'Choose a perk to keep.'); }
  app.innerHTML = `<div class="wrap">${scene(st)}<div class="msg" id="msg"></div>
  <div id="zone" class="zone">${perks ? perkZone('Optimal!', 'ok', free) : r === 'ideal' ? '' : review()}</div>
  <div class="foot"><span id="pts">${S.pts}/${maxPts()} points</span><button class="btn" data-act="${perks || last ? 'next' : r === 'ideal' ? 'next' : 'reward'}" ${perks ? 'disabled' : ''}>${last ? 'Finish' : r === 'ideal' ? 'Next round' : 'Continue'}</button></div></div>`;
  typeMsg(lines.join('\n'));
  setTimeout(() => sfx(!r ? 'bad' : r === 'ideal' ? 'super' : 'ok'), 300);
  setTimeout(() => { const e = app.querySelector('.enemy'); if (e) e.classList.add(fx); }, 700);
}
function reward() {
  const z = document.getElementById('zone'), btn = app.querySelector('[data-act=reward]'), n = randDrug();
  S.hand.push(n);
  if (!S.res) {
    z.innerHTML = `<div class="legend"><b>No effective antibiotic.</b> Pharmacy sends you a free card:</div><div class="cards pk" style="--n:1">${card(n, 9, 'sel', 'none')}</div>`;
    typeMsg(`No effective antibiotic this round.\nFree card from pharmacy: ${rcd(n)}.`);
    btn.disabled = false;
  } else {
    S.pk = [pick(PERKS).id];
    z.innerHTML = perkZone('Effective!', 'ok', n);
    typeMsg(`Effective! Claim your perk.\nFree card from pharmacy: ${rcd(n)}.`);
    btn.disabled = true;
  }
  btn.dataset.act = 'next'; btn.textContent = 'Next round';
}
function takePerk(i) {
  if (!S.pk) return;
  const p = PERKS.find(x => x.id === S.pk[i]); S.pk = null;
  app.querySelectorAll('.cards.pk .card.perk').forEach(c => { const on = +c.dataset.i === i; c.classList.toggle('sel', on); c.disabled = !on; });
  let m = `Perk: ${p.name}.`;
  if (p.id === 'overstock') { const n = [randDrug(), randDrug()]; S.hand.push(...n); m += `\nYou got ${rcd(n[0])} and ${rcd(n[1])}.`; }
  else if (p.id === 'vitm') { S.hand.push('meropenem-iv'); m += '\nYou got Meropenem (IV).'; }
  else if (p.id === 'award') { add(1); m += '\n+1 bonus point.'; }
  else { S.next = { perk: p.id }; m += '\nIt applies to the next round.'; }
  app.querySelector('[data-act=next]').disabled = false;
  document.getElementById('pts').textContent = `${S.pts}/${maxPts()} points`;
  typeMsg(m);
}

function end(early, why) {
  S.over = true; const rank = RANKS.filter(r => S.pts >= r.min).pop().title, max = CONFIG.rounds * 2;
  app.innerHTML = `<div class="center win"><div class="doc big">${doctorArt(S.pts >= max * .6 ? 'cheer' : S.pts >= max * .2 ? 'smile' : 'idle')}</div>
  <h1>${early ? 'Game over' : 'Course complete'}</h1>
  <p class="sub">${early ? why : `All ${CONFIG.rounds} infections treated.`}</p>
  <p class="score">${S.pts} / ${max} points</p><p class="rank">${rank}</p>
  <button class="btn" data-act="start">Play again</button></div>`;
}

/* ---------- input ---------- */
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act, i = +el.dataset.i; homeBtn.hidden = false;
  a === 'card' || a === 'peek' || a === 'perk' ? paper() : beep();
  if (a === 'start') draft();
  else if (a === 'card') {
    if (S.round === 0) { S.sel.has(i) ? S.sel.delete(i) : (S.sel.size < CONFIG.keep && S.sel.add(i)); drawDraft(); }
    else { S.sel = new Set([i]); app.querySelectorAll('.card').forEach(c => c.classList.toggle('sel', +c.dataset.i === i)); app.querySelector('[data-act=rx]').disabled = false; }
  }
  else if (a === 'begin') { S.hand = [...S.sel].sort((x, y) => x - y).map(k => S.offer[k]); nextRound(); }
  else if (a === 'rx') prescribe();
  else if (a === 'reward') reward();
  else if (a === 'perk') takePerk(i);
  else if (a === 'peek') peek(i);
  else if (a === 'how') how();
  else if (a === 'menu') menu();
  else if (a === 'next') S.round === CONFIG.rounds ? end(false) : nextRound();
});

/* ---------- background music: plays music.mp3 (see index.html), starts on first tap ---------- */
const bgm = document.getElementById('bgm'), musBtn = document.getElementById('mus');
let musicOn = true; bgm.volume = .3;
const startMusic = () => { if (musicOn) bgm.play().catch(() => {}); document.removeEventListener('pointerdown', startMusic); };
document.addEventListener('pointerdown', startMusic);
musBtn.addEventListener('click', () => { musicOn = !musicOn; musicOn ? bgm.play().catch(() => {}) : bgm.pause(); musBtn.textContent = 'Music: ' + (musicOn ? 'on' : 'off'); beep(); });
const homeBtn = document.getElementById('home'); let armed = 0;
homeBtn.addEventListener('click', () => {
  if (S.round > 0 && !S.over && !armed) { homeBtn.textContent = 'Tap again to quit'; armed = setTimeout(() => { armed = 0; homeBtn.textContent = 'Main menu'; }, 2500); return; }
  clearTimeout(armed); armed = 0; homeBtn.textContent = 'Main menu'; beep(); menu();
});
menu();
})();
