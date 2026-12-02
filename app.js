/* Känslor och kompisar — Kotten och kompisen Nalle.
   Barnet läser av ett ansikte: är kompisen glad, ledsen eller rädd? Sedan väljer
   barnet något snällt att göra (kram, hålla handen, skratta tillsammans).
   Två steg i samma runda: känna igen känslan, och svara på den — empatins två halvor.
   Ingen förlust, ingen tidspress, ingen poäng som kan dras av.
   Tränar: känsloläsning (ansikte + kropp), ordförråd för känslor, och att göra något
   snällt när en kompis behöver det. */
'use strict';

/* Skolappars kodsnutt: rapportera omgångar */
function skolStart() { try { window.skolappar?.event('round_start'); } catch (e) {} }
function skolKlar(pct) { try { window.skolappar?.event('round_done', Math.max(0, Math.min(100, Math.round(pct)))); } catch (e) {} }
function skolNiva(n) { try { window.skolappar?.event('level', Math.max(1, Math.min(50, Math.round(n)))); } catch (e) {} }

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------------- färger ---------------- */
const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fdf6ea',
  sky1: '#fdf4e6', sky2: '#f6e3c6',
  grass: '#c6d9a5', grassD: '#a4bd7f', grassL: '#dbe8be',
  tree: '#93b16d', treeD: '#6f8f4f', trunk: '#a9793f',
  fur: '#d8a06a', furD: '#b97f4c', furL: '#eec79a', belly: '#f6e3c8',
  cheek: '#f2a3a0', tear: '#68b6e0',
  star: '#f7c948', starD: '#dfa616',
  glad: '#f2c14e', gladD: '#cfa32f',
  ledsen: '#6aa8dd', ledsenD: '#3f7cb4',
  radd: '#a898d6', raddD: '#7b68b3',
  mint: '#7bcbb6', mintD: '#4fae94', heart: '#e2685f', heartD: '#c14b43'
};

const KANSLA = {
  glad: { namn: 'Glad', farg: COL.glad, mork: COL.gladD, utrop: 'Glad!' },
  ledsen: { namn: 'Ledsen', farg: COL.ledsen, mork: COL.ledsenD, utrop: 'Ledsen!' },
  radd: { namn: 'Rädd', farg: COL.radd, mork: COL.raddD, utrop: 'Rädd!' }
};

/* handlingar: rätt handling per känsla, och två val varje runda */
const HANDLING = {
  kram: { namn: 'Ge en kram', ord: 'kram' },
  skratta: { namn: 'Skratta tillsammans', ord: 'skratta' },
  hand: { namn: 'Håll handen', ord: 'håll handen' },
  ga: { namn: 'Gå därifrån', ord: 'gå därifrån' },
  retas: { namn: 'Retas', ord: 'retas' }
};

/* sex rundor: känsla + en kort mening som förklarar varför */
const RUNDOR = [
  { k: 'glad', saga: 'Kompisen fick en glass.', val: ['skratta', 'ga'] },
  { k: 'ledsen', saga: 'Bollen trillade i bäcken.', val: ['kram', 'retas'] },
  { k: 'radd', saga: 'Det mullrade i skogen.', val: ['hand', 'ga'] },
  { k: 'glad', saga: 'Kompisen fick en kram av mamma.', val: ['skratta', 'ga'] },
  { k: 'ledsen', saga: 'Ingen såg att kompisen var ensam.', val: ['kram', 'retas'] },
  { k: 'radd', saga: 'En stor hund kom fram.', val: ['hand', 'ga'] }
];
const RATT = { glad: 'skratta', ledsen: 'kram', radd: 'hand' };
const ANTAL = RUNDOR.length;

/* ---------------- canvas och layout ---------------- */
let W = 0, H = 0, DPR = 1;
const L = {};
const G = {
  screen: 'intro', phase: 'gissa', runda: 0, kansla: 'glad',
  stjarnor: 0, t: 0, until: 0, wrongT: 0, wrongId: null,
  happy: false, pop: -9, hits: [], free: null, bubble: null, skaka: 0
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.titleFs = clamp(Math.min(W * 0.058, 34), 19, 34);
  L.qFs = clamp(Math.min(W * 0.042, 25), 14, 25);
  L.titleY = Math.max(L.titleFs * 1.05, H * 0.048);
  L.qY = L.titleY + L.qFs * 1.9;
  L.floorY = H * (L.portrait ? 0.62 : 0.66);
  L.fw = Math.min(W * 0.32, H * 0.27);
  L.friendX = W * 0.60;
  L.kottenW = L.fw * 0.85;
  L.kottenX = L.friendX - (L.fw * 0.5 + L.kottenW * 0.5 + L.fw * 0.14);
  L.charTop = L.floorY - L.fw * 1.55;
  L.capY = Math.max(L.charTop - L.fw * 0.16, L.qY + L.qFs * 1.25);
  L.btnY = H * 0.795;
  L.chipR = Math.min((W * 0.9) / (3 * 2.6), H * 0.108, 92);
  L.actR = Math.min((W * 0.88) / (2 * 2.6), H * 0.13, 118);
  L.starR = clamp(Math.min(W, H) * 0.014, 7, 13);
  L.starY = H - L.starR * 2.1;
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs, bold) {
  ctx.font = (bold === false ? '' : 'bold ') + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
}
function mw(str, fs, bold) { setFont(fs, bold); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align, bold) {
  setFont(fs, bold);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
/* Centrerad text som pa smala skarmar inte far borja i Kottens 80x80-horn */
function cornerSafe(str, fs, bold) {
  let f = fs, tw = mw(str, f, bold);
  const maxW = Math.max(120, W - 92);
  while (tw > maxW && f > 11) { f -= 0.5; tw = mw(str, f, bold); }
  return { x: Math.max(W / 2, 84 + tw / 2), fs: f };
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function starP(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.16); ctx.stroke(); }
}
function heartPath(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.75);
  ctx.bezierCurveTo(x - s * 1.25, y - s * 0.05, x - s * 0.62, y - s * 0.95, x, y - s * 0.32);
  ctx.bezierCurveTo(x + s * 0.62, y - s * 0.95, x + s * 1.25, y - s * 0.05, x, y + s * 0.75);
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.08, 'sine', 0.035),
  ratt: () => { [784, 1047, 1319].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, i * 0.06)); },
  fel: () => { tone(420, 0.13, 'sine', 0.032, 0, 320); tone(320, 0.15, 'sine', 0.026, 0.12, 240); },
  hjarta: () => { tone(660, 0.16, 'triangle', 0.045); tone(880, 0.22, 'triangle', 0.045, 0.14); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.12)); }
};

/* ---------------- röst ---------------- */

let sayTimer = 0;
function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}
function say(str, sec) { G.bubble = { text: str, t: sec || 1.8 }; }

/* ---------------- scen ---------------- */
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  /* sol */
  const sr = Math.min(W, H) * 0.065;
  // solen halls under Skolappars Kotten-horn (80×80 uppe till vanster), kvar till vanster
  const sx = W * 0.12, sy = Math.max(H * 0.10, 84 + sr * 1.55);
  ctx.save(); ctx.globalAlpha = 0.5;
  el(sx, sy, sr * 1.55, sr * 1.55, '#fbe6b4');
  ctx.restore();
  el(sx, sy, sr, sr, '#f7d47a');
}

function drawTree(x, baseY, h, seed) {
  const w = h * 0.52;
  ctx.fillStyle = COL.trunk;
  rr(x - w * 0.09, baseY - h * 0.42, w * 0.18, h * 0.42, w * 0.07); ctx.fill();
  ctx.fillStyle = COL.treeD;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    const cw = w * (1 - t * 0.42), ch = h * 0.44, cy = baseY - h * (0.30 + t * 0.24);
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(seed + i) * w * 0.05, cy, cw * 0.55, ch * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COL.tree;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    const cw = w * (0.86 - t * 0.4), ch = h * 0.4, cy = baseY - h * (0.34 + t * 0.24) - h * 0.05;
    ctx.beginPath();
    ctx.ellipse(x - w * 0.05 + Math.sin(seed + i) * w * 0.06, cy, cw * 0.5, ch * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  const fy = L.floorY + L.fw * 0.02;
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, fy);
  ctx.quadraticCurveTo(W * 0.3, fy - H * 0.03, W * 0.55, fy);
  ctx.quadraticCurveTo(W * 0.8, fy + H * 0.028, W, fy - H * 0.012);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COL.grassL;
  ctx.beginPath();
  ctx.moveTo(0, fy + 4);
  ctx.quadraticCurveTo(W * 0.3, fy + 4 - H * 0.03, W * 0.55, fy + 4);
  ctx.quadraticCurveTo(W * 0.8, fy + 4 + H * 0.028, W, fy + 4 - H * 0.012);
  ctx.lineTo(W, fy + 12); ctx.lineTo(0, fy + 12); ctx.closePath();
  ctx.fill();
  /* grästuvor och småblommor */
  const n = Math.round(W / 90);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.35 + Math.sin(i * 2.3) * 0.22) * (W / n);
    const y = fy + H * 0.03 + ((i * 37) % 11) / 11 * (H - fy) * 0.36;
    ctx.strokeStyle = COL.grassD; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + k * 5, y - 7, x + k * 9, y - 13);
      ctx.stroke();
    }
    if (i % 3 === 1) {
      const fx = x + 12, fy2 = y - 4;
      el(fx, fy2, 3.2, 3.2, i % 2 ? '#f0b7c8' : '#f5d97a');
      el(fx, fy2, 1.3, 1.3, '#fdf6ea');
    }
  }
}

/* ---------------- ansikten ---------------- */
/* R = huvudets radie. Allt ritas kring (cx, cy). k = glad | ledsen | radd */
function drawFace(cx, cy, R, k, t) {
  const ink = COL.ink;
  const ex = R * 0.34, ey = -R * 0.10, er = R * 0.115;
  ctx.lineCap = 'round';

  if (k === 'glad') {
    /* öppna glada ögon */
    [-1, 1].forEach(s => {
      el(cx + s * ex, cy + ey, er * 1.1, er * 1.22, ink);
      el(cx + s * ex - er * 0.28, cy + ey - er * 0.34, er * 0.36, er * 0.36, '#fff');
    });
    /* glada ögonbryn */
    ctx.strokeStyle = ink; ctx.lineWidth = R * 0.075;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(cx + s * ex - er * 0.95, cy + ey - er * 1.75);
      ctx.quadraticCurveTo(cx + s * ex, cy + ey - er * 2.35, cx + s * ex + er * 0.95, cy + ey - er * 1.6);
      ctx.stroke();
    });
    /* stort leende, under nosen */
    ctx.strokeStyle = ink; ctx.lineWidth = R * 0.095;
    ctx.beginPath();
    ctx.arc(cx, cy + R * 0.28, R * 0.38, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    /* kinder */
    ctx.save(); ctx.globalAlpha = 0.5;
    el(cx - R * 0.58, cy + R * 0.30, R * 0.145, R * 0.10, COL.cheek);
    el(cx + R * 0.58, cy + R * 0.30, R * 0.145, R * 0.10, COL.cheek);
    ctx.restore();
  } else if (k === 'ledsen') {
    [-1, 1].forEach(s => {
      el(cx + s * ex, cy + ey + er * 0.2, er * 0.95, er * 1.05, ink);
      el(cx + s * ex - er * 0.25, cy + ey - er * 0.15, er * 0.3, er * 0.3, 'rgba(255,255,255,.9)');
    });
    /* ledsna ögonbryn: inre änden upp */
    ctx.strokeStyle = ink; ctx.lineWidth = R * 0.07;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(cx + s * ex * 1.35, cy + ey - er * 1.55);
      ctx.lineTo(cx + s * ex * 0.35, cy + ey - er * 2.15);
      ctx.stroke();
    });
    /* nedåtmung */
    ctx.lineWidth = R * 0.09;
    ctx.beginPath();
    ctx.arc(cx, cy + R * 0.56, R * 0.27, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    /* tår under ena ögat */
    const dropY = cy + ey + er * 2.1 + Math.sin(t * 2.4) * er * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + ex + er * 0.1, dropY - er * 1.25);
    ctx.quadraticCurveTo(cx + ex + er * 0.95, dropY, cx + ex + er * 0.1, dropY + er * 0.55);
    ctx.quadraticCurveTo(cx + ex - er * 0.75, dropY, cx + ex - er * 0.1, dropY - er * 1.2);
    ctx.closePath();
    ctx.fillStyle = COL.tear; ctx.fill();
  } else {
    /* rädd: stora ögon, höga bryn, liten öppen mun */
    [-1, 1].forEach(s => {
      el(cx + s * ex, cy + ey, er * 1.5, er * 1.6, '#fff');
      ctx.strokeStyle = 'rgba(63,58,52,.45)'; ctx.lineWidth = R * 0.03;
      ctx.beginPath(); ctx.ellipse(cx + s * ex, cy + ey, er * 1.5, er * 1.6, 0, 0, Math.PI * 2); ctx.stroke();
      el(cx + s * ex - s * er * 0.15, cy + ey + er * 0.15, er * 0.55, er * 0.62, ink);
      el(cx + s * ex - s * er * 0.15 - er * 0.18, cy + ey - er * 0.08, er * 0.2, er * 0.2, '#fff');
    });
    ctx.strokeStyle = ink; ctx.lineWidth = R * 0.065;
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.moveTo(cx + s * ex * 1.3, cy + ey - er * 2.5);
      ctx.quadraticCurveTo(cx + s * ex, cy + ey - er * 3.1, cx + s * ex * 0.4, cy + ey - er * 2.55);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.ellipse(cx, cy + R * 0.44, R * 0.17, R * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = ink; ctx.fill();
    /* svettdroppe */
    const sy = cy - R * 0.62 + Math.sin(t * 3) * R * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.62, sy - R * 0.16);
    ctx.quadraticCurveTo(cx + R * 0.78, sy + R * 0.06, cx + R * 0.62, sy + R * 0.11);
    ctx.quadraticCurveTo(cx + R * 0.46, sy + R * 0.06, cx + R * 0.62, sy - R * 0.16);
    ctx.closePath();
    ctx.fillStyle = COL.tear; ctx.fill();
  }
}

/* ---------------- kompisen (Nalle) ---------------- */
function drawFriend(cx, feetY, w, k, t, opt) {
  opt = opt || {};
  const u = w;
  const fy = feetY + Math.sin(t * 2.2) * u * 0.007 - (k === 'ledsen' ? u * 0.015 : 0)
    + (k === 'glad' ? Math.abs(Math.sin(t * 3.1)) * u * 0.03 : 0);
  const shake = k === 'radd' ? Math.sin(t * 24) * u * 0.004 : 0;
  const x = cx + shake;

  el(x, feetY + u * 0.02, u * 0.36, u * 0.075, 'rgba(80,70,55,.18)');

  const hy = fy - u * 1.02, R = u * 0.375;
  const bodyCY = fy - u * 0.44;

  /* armar först (bakom kroppen) */
  ctx.strokeStyle = COL.furD; ctx.lineWidth = u * 0.15; ctx.lineCap = 'round';
  const arm = (sx, sy, ex, ey) => {
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + ex) / 2 + (ex - sx) * 0.35, (sy + ey) / 2, ex, ey); ctx.stroke();
    el(ex, ey, u * 0.085, u * 0.085, COL.furD);
  };
  if (k === 'glad') {
    arm(x - u * 0.30, bodyCY - u * 0.08, x - u * 0.56, fy - u * 1.02);
    arm(x + u * 0.30, bodyCY - u * 0.08, x + u * 0.56, fy - u * 1.02);
  } else if (k === 'ledsen') {
    arm(x - u * 0.30, bodyCY - u * 0.06, x - u * 0.14, bodyCY + u * 0.22);
    arm(x + u * 0.30, bodyCY - u * 0.06, x + u * 0.14, bodyCY + u * 0.22);
  } else {
    const tr = Math.sin(t * 22) * u * 0.01;
    arm(x - u * 0.30, bodyCY - u * 0.10, x - u * 0.48 + tr, fy - u * 1.18);
    arm(x + u * 0.30, bodyCY - u * 0.10, x + u * 0.48 + tr, fy - u * 1.18);
  }

  /* fötter */
  el(x - u * 0.19, fy - u * 0.015, u * 0.115, u * 0.065, COL.furD);
  el(x + u * 0.19, fy - u * 0.015, u * 0.115, u * 0.065, COL.furD);

  /* kropp */
  el(x, bodyCY, u * 0.345, u * 0.40, COL.fur);
  el(x, bodyCY + u * 0.08, u * 0.235, u * 0.27, COL.belly);

  /* öron */
  el(x - R * 0.78, hy - R * 0.72, R * 0.30, R * 0.30, COL.furD);
  el(x + R * 0.78, hy - R * 0.72, R * 0.30, R * 0.30, COL.furD);
  el(x - R * 0.78, hy - R * 0.72, R * 0.17, R * 0.17, '#e7b98f');
  el(x + R * 0.78, hy - R * 0.72, R * 0.17, R * 0.17, '#e7b98f');

  /* huvud */
  el(x, hy, R, R * 0.95, COL.fur);
  el(x, hy + R * 0.30, R * 0.62, R * 0.5, COL.furL);
  el(x, hy + R * 0.34, R * 0.34, R * 0.26, COL.belly);

  drawFace(x, hy - R * 0.06, R, opt.happy ? 'glad' : k, t);

  /* nos ovanför munnen */
  el(x, hy + R * 0.10, R * 0.085, R * 0.065, '#8a5a3c');
}

/* ---------------- Kotten ---------------- */
function drawKotten(cx, feetY, w, k, t, opt) {
  opt = opt || {};
  const s = w / 120;
  const bob = Math.sin(t * 2.6) * w * 0.008 + (opt.happy ? Math.abs(Math.sin(t * 4)) * w * 0.05 : 0);
  const fy = feetY + bob;
  el(cx, feetY + w * 0.02, w * 0.30, w * 0.075, 'rgba(80,70,55,.18)');
  KOTTEN.drawAtFeet(ctx, cx, fy, w, { wave: k === 'glad' ? 0.6 + Math.sin(t * 5) * 0.25 : (k === 'radd' ? 0.35 : 0.05) });
}

/* ---------------- knappar ---------------- */
function chipFace(x, y, r, k) {
  el(x, y + r * 0.10, r * 0.94, r * 0.30, 'rgba(80,70,55,.12)');
  el(x, y, r * 0.94, r * 0.94, COL.cream);
  ctx.strokeStyle = KANSLA[k].farg; ctx.lineWidth = Math.max(3, r * 0.075);
  ctx.beginPath(); ctx.arc(x, y, r * 0.94, 0, Math.PI * 2); ctx.stroke();
  drawFace(x, y - r * 0.04, r * 0.52, k, G.t);
}

function drawFeelingChips() {
  const n = 3, keys = ['glad', 'ledsen', 'radd'];
  const gap = Math.min(W * 0.92 / n, L.chipR * 2.75);
  const x0 = W / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const k = keys[i], x = x0 + i * gap + (G.wrongId === k && G.wrongT > 0 ? Math.sin(G.t * 60) * L.chipR * 0.09 : 0);
    const r = L.chipR * (G.wrongId === k && G.wrongT > 0 ? 0.97 : 1);
    chipFace(x, L.btnY, r, k);
    text(KANSLA[k].namn.toUpperCase(), x, L.btnY + r + Math.max(15, r * 0.30), clamp(r * 0.27, 12, 19), COL.ink);
    G.hits.push({ id: k, kind: 'kansla', x: x, y: L.btnY, r: r * 1.04 });
  }
}

/* handlingens bilder, ritade i en ruta med mitt i (x,y) och storlek s */
function drawHandling(id, x, y, s) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'kram') {
    heartPath(x, y - s * 0.06, s * 0.62);
    ctx.fillStyle = COL.heart; ctx.fill();
    ctx.strokeStyle = COL.heartD; ctx.lineWidth = s * 0.06; ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.55;
    el(x - s * 0.20, y - s * 0.26, s * 0.10, s * 0.07, '#fff');
    ctx.restore();
    /* två armar som håller om hjärtat */
    ctx.strokeStyle = COL.fur; ctx.lineWidth = s * 0.15;
    ctx.beginPath(); ctx.arc(x, y + s * 0.42, s * 0.52, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (id === 'skratta') {
    ctx.strokeStyle = COL.ink; ctx.lineWidth = s * 0.075;
    ctx.beginPath(); ctx.arc(x, y + s * 0.02, s * 0.36, Math.PI * 0.10, Math.PI * 0.90); ctx.stroke();
    [[-1, -0.34], [1, -0.34]].forEach(([sx, sy]) => {
      el(x + sx * s * 0.38, y + sy * s, s * 0.07, s * 0.09, COL.ink);
    });
    /* skrattprickar/prälliga noter */
    [[0.52, -0.40, 0.9], [0.66, -0.12, 0.7], [-0.56, -0.44, 0.75]].forEach(([dx, dy, sc], i) => {
      const qx = x + dx * s, qy = y + dy * s;
      el(qx, qy, s * 0.075 * sc, s * 0.06 * sc, COL.gladD);
      ctx.strokeStyle = COL.gladD; ctx.lineWidth = s * 0.035 * sc;
      ctx.beginPath(); ctx.moveTo(qx + s * 0.07 * sc, qy); ctx.lineTo(qx + s * 0.07 * sc, qy - s * 0.20 * sc); ctx.stroke();
    });
  } else if (id === 'hand') {
    /* two arms from each side, and the hands holding each other in the middle */
    ctx.lineWidth = s * 0.17;
    ctx.strokeStyle = COL.fur;
    ctx.beginPath(); ctx.moveTo(x - s * 0.50, y + s * 0.30); ctx.quadraticCurveTo(x - s * 0.30, y + s * 0.08, x - s * 0.10, y + s * 0.04); ctx.stroke();
    ctx.strokeStyle = '#eabf92';
    ctx.beginPath(); ctx.moveTo(x + s * 0.50, y + s * 0.30); ctx.quadraticCurveTo(x + s * 0.30, y + s * 0.08, x + s * 0.10, y + s * 0.04); ctx.stroke();
    el(x - s * 0.06, y + s * 0.02, s * 0.15, s * 0.12, COL.fur);
    el(x + s * 0.06, y + s * 0.02, s * 0.15, s * 0.12, '#eabf92');
    ctx.strokeStyle = COL.furD; ctx.lineWidth = s * 0.03;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(x + s * 0.02, y - s * 0.06 + i * s * 0.065, s * 0.06, -0.6 * Math.PI, 0.1 * Math.PI); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x - s * 0.04, y - s * 0.07, s * 0.07, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    ctx.save(); ctx.translate(x, y - s * 0.34); ctx.scale(s * 0.0022, s * 0.0022);
    ctx.fillStyle = COL.heart; ctx.beginPath();
    ctx.moveTo(0, 18); ctx.bezierCurveTo(-30, -2, -18, -28, 0, -12); ctx.bezierCurveTo(18, -28, 30, -2, 0, 18); ctx.fill();
    ctx.restore();
  } else if (id === 'ga') {
    /* fotspår + pil bort */
    for (let i = 0; i < 3; i++) {
      const px = x - s * 0.30 + i * s * 0.30, py = y + s * 0.24 - i * s * 0.22;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.5);
      el(0, 0, s * 0.075, s * 0.11, COL.dim);
      ctx.restore();
    }
    ctx.strokeStyle = COL.dim; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(x - s * 0.45, y - s * 0.34); ctx.lineTo(x + s * 0.42, y - s * 0.34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.22, y - s * 0.50); ctx.lineTo(x + s * 0.44, y - s * 0.34); ctx.lineTo(x + s * 0.22, y - s * 0.18); ctx.stroke();
  } else {
    /* retas: pekande hand mot ett ledsamt ansikte */
    ctx.save(); ctx.translate(x - s * 0.22, y - s * 0.10);
    el(0, 0, s * 0.34, s * 0.33, '#f6e3c8');
    ctx.strokeStyle = COL.ink; ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.arc(0, s * 0.20, s * 0.16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    el(-s * 0.12, -s * 0.02, s * 0.045, s * 0.045, COL.ink);
    el(s * 0.12, -s * 0.02, s * 0.045, s * 0.045, COL.ink);
    ctx.restore();
    ctx.strokeStyle = COL.furD; ctx.lineWidth = s * 0.12;
    ctx.beginPath(); ctx.moveTo(x + s * 0.42, y + s * 0.28); ctx.lineTo(x + s * 0.06, y - s * 0.05); ctx.stroke();
    el(x + s * 0.02, y - s * 0.09, s * 0.09, s * 0.09, COL.furD);
  }
  ctx.restore();
}

function drawActionChips(ids) {
  const n = ids.length;
  const gap = Math.min(W * 0.9 / n, L.actR * 2.8);
  const x0 = W / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const id = ids[i], x = x0 + i * gap;
    const sh = (G.wrongId === id && G.wrongT > 0) ? Math.sin(G.t * 60) * L.actR * 0.08 : 0;
    const r = L.actR;
    el(x + sh, L.btnY + r * 0.10, r * 0.95, r * 0.30, 'rgba(80,70,55,.12)');
    el(x + sh, L.btnY, r, r, COL.cream);
    ctx.strokeStyle = COL.mintD; ctx.lineWidth = Math.max(3, r * 0.06);
    ctx.beginPath(); ctx.arc(x + sh, L.btnY, r, 0, Math.PI * 2); ctx.stroke();
    drawHandling(id, x + sh, L.btnY - r * 0.02, r * 0.92);
    text(HANDLING[id].namn, x + sh, L.btnY + r + Math.max(15, r * 0.30), clamp(r * 0.20, 12, 19), COL.ink);
    G.hits.push({ id: id, kind: 'handling', x: x + sh, y: L.btnY, r: r * 1.02 });
  }
}

function drawBigButton(x, y, r, icon, tint, tintD) {
  const pulse = 1 + 0.03 * Math.sin(G.t * 4);
  el(x, y + r * 0.12, r * 0.98, r * 0.32, 'rgba(80,70,55,.16)');
  el(x, y, r * 1.02 * pulse, r * 1.02 * pulse, tintD);
  el(x, y - r * 0.03, r * 0.94 * pulse, r * 0.94 * pulse, tint);
  ctx.fillStyle = '#fff';
  if (icon === 'play') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.22, y - r * 0.34);
    ctx.lineTo(x + r * 0.42, y);
    ctx.lineTo(x - r * 0.22, y + r * 0.34);
    ctx.closePath(); ctx.fill();
  } else {
    /* cirkelpil = spela igen */
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r * 0.40, Math.PI * 0.35, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r * 0.14, y - r * 0.56);
    ctx.lineTo(x + r * 0.50, y - r * 0.36);
    ctx.lineTo(x + r * 0.20, y - r * 0.08);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  }
}

function drawStars() {
  const n = ANTAL, r = L.starR;
  const gap = r * 2.7;
  const x0 = W / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    if (i < G.stjarnor) {
      const pop = (i === G.stjarnor - 1) ? 1 + Math.max(0, 0.5 - G.pop * 0.8) : 1;
      starP(x, L.starY, r * pop, COL.star, COL.starD);
    } else {
      starPath(x, L.starY, r * 0.9);
      ctx.strokeStyle = 'rgba(63,58,52,.22)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

/* ---------------- skärmar ---------------- */
function header() {
  const tTitel = cornerSafe('Känslor och kompisar', L.titleFs);
  text('Känslor och kompisar', tTitel.x, L.titleY + tTitel.fs * 0.55, tTitel.fs, COL.ink);
  let q = '';
  if (G.screen === 'spel') {
    if (G.phase === 'gissa') q = 'Hur känner kompisen?';
    else if (G.phase === 'gissat') q = 'Ja! Kompisen är ' + KANSLA[G.kansla].namn.toLowerCase() + '.';
    else if (G.phase === 'handla') q = 'Vad gör du?';
    else if (G.phase === 'handlat') q = G.happy ? 'Vad snäll du är!' : '';
  }
  if (!q) return;
  const fs = L.qFs;
  const tq = cornerSafe(q, fs, false);
  text(q, tq.x, L.qY, tq.fs, G.phase === 'gissat' ? KANSLA[G.kansla].mork : COL.dim, 'center', false);
}

function drawCaption() {
  const r = RUNDOR[Math.min(G.runda, ANTAL - 1)];
  if (G.screen !== 'spel') return;
  const fs = clamp(L.fw * 0.115, 12, 19);
  let str = r.saga;
  if (G.phase === 'handla') str = 'Kompisen behöver dig.';
  if (G.phase === 'handlat') str = 'Tack!';
  const tw = Math.min(W - 24, mw(str, fs, false) + fs * 2.2);
  const h = fs * 2.0;
  rr(W / 2 - tw / 2, L.capY - h / 2, tw, h, h / 2);
  ctx.fillStyle = 'rgba(255,250,243,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.12)'; ctx.lineWidth = 2; ctx.stroke();
  text(str, W / 2, L.capY, fs, COL.dim, 'center', false);
}

function drawBubble() {
  if (!G.bubble || G.bubble.t <= 0) return;
  const b = G.bubble;
  const fs = clamp(Math.min(W, H) * 0.028, 12, 18);
  const tw = Math.min(W - 24, mw(b.text, fs) + fs * 2.4);
  const h = fs * 2.0;
  const x = clamp(L.friendX - tw / 2, 8, W - tw - 8);
  const y = Math.max(L.capY + h * 0.9, L.charTop - h * 0.6);
  ctx.save(); ctx.globalAlpha = clamp(b.t / 0.3, 0, 1);
  rr(x, y, tw, h, h / 2);
  ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.15)'; ctx.lineWidth = 2; ctx.stroke();
  text(b.text, x + tw / 2, y + h / 2, fs, COL.ink);
  ctx.restore();
}

function drawHearts(t) {
  /* små hjärtan som flyger när barnet gjort något snällt */
  if (!G.heartT || G.heartT <= 0) return;
  for (let i = 0; i < 6; i++) {
    const p = 1 - G.heartT / 1.6;
    const x = L.friendX + Math.sin(i * 2.2 + t) * L.fw * 0.4;
    const y = L.charTop + L.fw * 0.5 - p * L.fw * 0.9 - i * 6;
    ctx.save(); ctx.globalAlpha = clamp(G.heartT / 1.6, 0, 1) * 0.85;
    heartPath(x, y, L.fw * (0.07 + (i % 3) * 0.015));
    ctx.fillStyle = COL.heart; ctx.fill();
    ctx.restore();
  }
}

function drawIntro() {
  const fy = L.floorY + H * 0.03;
  el(L.friendX, L.floorY + L.fw * 0.02, L.fw * 0.38, L.fw * 0.075, 'rgba(80,70,55,.18)');
  if (G.free) drawFriend(L.friendX, fy, L.fw, G.free, G.t, { happy: G.free === 'glad' });
  else drawFriend(L.friendX, fy, L.fw, 'glad', G.t, { happy: true });
  drawKotten(L.kottenX, fy, L.kottenW, G.free || 'glad', G.t, { happy: true });

  const tIntro = cornerSafe('Glad, ledsen eller rädd? Tryck och hjälp till.', L.qFs, false);
  text('Glad, ledsen eller rädd? Tryck och hjälp till.', tIntro.x, L.qY, tIntro.fs, COL.dim, 'center', false);

  const r = clamp(Math.min(W * 0.13, H * 0.10), 44, 96);
  const by = H * 0.80;
  drawBigButton(W / 2, by, r, 'play', COL.mint, COL.mintD);
  text('SPELA', W / 2, by + r + 26, clamp(r * 0.30, 14, 22), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: r * 1.1 });
  if (G.stjarnor > 0) {
    text('Du har ' + G.stjarnor + ' av ' + ANTAL + ' stjärnor', W / 2, by + r + 50, clamp(H * 0.022, 11, 16), COL.dim, 'center', false);
  }
}

function drawSpel() {
  const r = RUNDOR[Math.min(G.runda, ANTAL - 1)];
  const fy = L.floorY + L.fw * 0.02;
  const k = G.phase === 'handlat' && G.happy ? 'glad' : G.kansla;
  drawFriend(L.friendX, fy, L.fw, G.phase === 'handlat' && G.happy ? 'glad' : k, G.t, { happy: G.phase === 'handlat' && G.happy });
  drawKotten(L.kottenX, fy, L.kottenW, G.phase === 'handlat' && G.happy ? 'glad' : 'glad', G.t,
    { happy: G.phase === 'handlat' && G.happy });
  drawHearts(G.t);

  if (G.phase === 'gissa' || G.phase === 'gissat') drawFeelingChips();
  else if (G.phase === 'handla') drawActionChips(r.val);
  drawStars();
}

function drawKlar() {
  const fy = H * 0.58;
  const fk = G.free || 'glad';
  drawFriend(W * 0.62, fy, L.fw * 0.82, fk, G.t, { happy: fk === 'glad' });
  drawKotten(W * 0.62 - L.fw * 1.32, fy, L.kottenW * 0.82, 'glad', G.t, { happy: true });
  text('Bra jobbat!', W / 2, H * 0.10, clamp(Math.min(W, H) * 0.062, 22, 42), COL.ink);
  /* stjärnrad */
  const sr = clamp(Math.min(W, H) * 0.032, 12, 24), gap = sr * 2.6;
  const x0 = W / 2 - ((ANTAL - 1) * gap) / 2;
  for (let i = 0; i < ANTAL; i++) {
    starP(x0 + i * gap, H * 0.215 + Math.sin(G.t * 2.2 + i * 0.55) * sr * 0.18, sr, COL.star, COL.starD);
  }
  text('Tryck på ett ansikte', W / 2, H * 0.655, clamp(Math.min(W, H) * 0.03, 12, 18), COL.dim, 'center', false);
  /* fri lek med de tre känslorna */
  const keys = ['glad', 'ledsen', 'radd'];
  const cr = Math.min(W * 0.115, H * 0.070, 60), cg = cr * 2.6;
  const cx0 = W / 2 - cg;
  for (let i = 0; i < 3; i++) {
    const x = cx0 + i * cg;
    chipFace(x, H * 0.745, cr, keys[i]);
    G.hits.push({ id: 'fri:' + keys[i], kind: 'fri', x: x, y: H * 0.745, r: cr * 1.05 });
  }
  const br = clamp(Math.min(W * 0.10, H * 0.072), 34, 62), by = H * 0.875;
  drawBigButton(W / 2, by, br, 'again', COL.mint, COL.mintD);
  text('SPELA IGEN', W / 2, by + br + 18, clamp(br * 0.26, 11, 18), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: br * 1.15 });
}

/* ---------------- ritning ---------------- */
function draw() {
  try {
    G.hits = [];
    drawSky();
    /* träd i bakgrunden */
    const baseY = L.floorY + L.fw * 0.06;
    const th = Math.min(H * 0.34, W * 0.22);
    drawTree(W * 0.10, baseY, th, 1.2);
    drawTree(W * 0.30, baseY, th * 0.72, 2.4);
    drawTree(W * 0.86, baseY, th * 0.92, 3.1);
    drawTree(W * 0.98, baseY, th * 0.66, 4.2);
    drawGround();

    if (G.screen === 'intro') { header(); drawIntro(); }
    else if (G.screen === 'klar') drawKlar();
    else { header(); drawSpel(); drawCaption(); }
    drawBubble();
  } catch (e) {
    window.__errs = window.__errs || [];
    if (window.__errs.length < 40) window.__errs.push(String(e && e.stack || e));
  }
}

/* ---------------- spellogik ---------------- */
function startSpel() {
  audio(); SND.tryck();
  G.screen = 'spel'; G.runda = 0; G.stjarnor = 0; G.happy = false; G.free = null;
  startRunda();
}

function startRunda() {
  skolStart();
  const r = RUNDOR[G.runda];
  G.kansla = r.k; G.phase = 'gissa'; G.wrongId = null; G.wrongT = 0;
  G.happy = false; G.until = 0; G.bubble = null; G.heartT = 0;
  speak(r.saga + ' Hur känner kompisen?', true);
}

function valjKansla(k) {
  if (G.phase !== 'gissa') return;
  audio();
  if (k === G.kansla) {
    G.phase = 'gissat';
    G.until = G.t + 1.5;
    SND.ratt();
    speak(KANSLA[k].utrop, true);
  } else {
    G.wrongId = k; G.wrongT = 1.0;
    SND.fel(); say('Titta på munnen — prova igen!', 2.0);
    speak('Titta på munnen. Prova igen!', true);
  }
}

function valjHandling(id) {
  if (G.phase !== 'handla') return;
  audio();
  if (id === RATT[G.kansla]) {
    G.phase = 'handlat'; G.happy = true; G.until = G.t + 2.6;
    skolKlar(100);
    G.stjarnor = Math.min(ANTAL, G.stjarnor + 1); G.pop = 0; G.heartT = 1.6;
    SND.hjarta(); setTimeout(SND.ratt, 180);
    speak(['Åh, tack!', 'Vad snäll du är!', 'Nu blir kompisen glad!'][G.runda % 3], true);
  } else {
    G.wrongId = id; G.wrongT = 1.0;
    SND.fel(); say('Nja — prova det andra.', 2.0);
    speak('Nja. Prova det andra.', true);
  }
}

function nastaRunda() {
  G.runda++;
  if (G.runda >= ANTAL) {
    G.screen = 'klar'; G.phase = 'klar';
    SND.win();
    speak('Bra jobbat! Du är en bra kompis.', true);
  } else {
    startRunda();
  }
}

function update(dt) {
  G.t += dt;
  if (G.wrongT > 0) G.wrongT = Math.max(0, G.wrongT - dt);
  if (G.pop > -5) G.pop += dt;
  if (G.heartT > 0) G.heartT = Math.max(0, G.heartT - dt);
  if (G.bubble && G.bubble.t > 0) G.bubble.t -= dt;
  if (G.screen === 'spel' && G.until && G.t > G.until) {
    if (G.phase === 'gissat') { G.phase = 'handla'; G.until = 0; speak('Vad gör du?', true); }
    else if (G.phase === 'handlat') { G.until = 0; nastaRunda(); }
  }
  if (Math.abs(window.innerWidth - W) > 2 || Math.abs(window.innerHeight - H) > 2) resize();
}

/* ---------------- pek ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

function onDown(x, y) {
  audio(); SND.tryck();
  const h = hit(x, y);
  if (!h) {
    if (G.screen === 'spel' && G.phase === 'gissa') speak('Hur känner kompisen?', true);
    return;
  }
  if (h.id === 'start') { startSpel(); return; }
  if (h.kind === 'kansla') { valjKansla(h.id); return; }
  if (h.kind === 'handling') { valjHandling(h.id); return; }
  if (h.kind === 'fri') {
    const kk = String(h.id).split(':')[1];
    G.free = kk;
    speak(KANSLA[kk].utrop, true);
    SND.ratt();
  }
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  onDown(e.clientX, e.clientY);
}, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------------- loop ---------------- */
let last = 0;
function frame(ts) {
  const now = ts / 1000;
  let dt = last ? now - last : 0.016;
  last = now;
  dt = Math.min(dt, 0.05);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__k = {
  state: () => ({
    screen: G.screen, phase: G.phase, runda: G.runda, kansla: G.kansla,
    stjarnor: G.stjarnor, ratt: RATT[G.kansla], val: RUNDOR[Math.min(G.runda, ANTAL - 1)].val
  }),
  hits: () => G.hits.map(h => ({ id: h.id, kind: h.kind, x: Math.round(h.x), y: Math.round(h.y), r: Math.round(h.r) })),
  start: startSpel,
  tapK: (i) => valjKansla(['glad', 'ledsen', 'radd'][i]),
  tapA: (i) => valjHandling(RUNDOR[Math.min(G.runda, ANTAL - 1)].val[i]),
  next: nastaRunda,
  fri: (k) => { G.free = k; speak(KANSLA[k].utrop, true); },
  speak: speak,
  errs: () => window.__errs || []
};