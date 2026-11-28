
function panel(x, y, w, h) { rr(x, y, w, h, 8); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.2; ctx.stroke(); }
function tile(x, y, w, h, s, col, fillA, fs) { rr(x, y, w, h, 6); ctx.fillStyle = ca(col, fillA); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke(); if (s) T(s, x + w / 2, y + h / 2 + 5, { a: 'center', f: F.m, s: fs || 14, c: fillA > .5 ? C.paper_ink : C.ink, w: 600 }); }
function arrow(x1, y1, x2, y2, col, lw) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(a - .4), y2 - 9 * Math.sin(a - .4)); ctx.lineTo(x2 - 9 * Math.cos(a + .4), y2 - 9 * Math.sin(a + .4)); ctx.closePath(); ctx.fill();
}
function box(x, y, w, h, col) { rr(x, y, w, h, 10); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke(); }
function cells(x, y, n, cw, ch, gap, col, lit, a) { for (let i = 0; i < n; i++) { const on = lit.indexOf(i) >= 0; ctx.fillStyle = ca(on ? C.hl : col, on ? .95 : (a || .35)); ctx.fillRect(x + i * (cw + gap), y, cw, ch); } }
function arc(x1, y1, x2, y2, col, h, lw) {
  const mx = (x1 + x2) / 2, my = Math.min(y1, y2) + h;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - my, x2 - mx); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(a - .4), y2 - 9 * Math.sin(a - .4)); ctx.lineTo(x2 - 9 * Math.cos(a + .4), y2 - 9 * Math.sin(a + .4)); ctx.closePath(); ctx.fill();
}

/* ---------- pattern ---------- */
function sPattern(u) {
  const id = 'pattern', tN = at(id, 'next', 8), tS = at(id, 'sat', 9.6, 1), tG = at(id, 'general', 18), tR = at(id, 'random', 25), tT = at(id, 'table', 29.6);
  const W9 = ['The', 'cat', 'sat', 'on', 'the', 'mat', '.', 'The', 'cat'];
  const x0 = 28, st = 49;
  A(seg(u, .1, 1.5), () => W9.forEach((w, i) => { const a = seg(u, .1 + i * .12, .4 + i * .12); A(a, () => tile(x0 + i * st, 140, 45, 34, w, C.online, .3, 13)); }));
  A(seg(u, tN - .3, tN + .2), () => { tile(x0 + 9 * st, 140, 22, 34, '?', C.hl, .3, 14); lbl('what comes next?', 28, 204, C.ink, { s: 15, w: 600 }); });
  A(seg(u, tS - .3, tS + .2), () => { arc(x0 + 8 * st + 22, 138, x0 + 1 * st + 22, 138, C.target, -30, 2.2); tile(x0 + 9 * st - 4, 188, 56, 34, 'sat', C.hl, .9, 14); arrow(x0 + 9 * st + 10, 178, x0 + 9 * st + 10, 186, C.hl, 2); lbl('last time, cat was followed by sat', 28, 250, C.target, { s: 14 }); });
  A(seg(u, tG - .3, tG + .2), () => { box(24, 290, 468, 44, C.hl); lbl('[A][B] ... [A]  →  [B]', 40, 319, C.hl, { s: 18, w: 600 }); });
  A(seg(u, tR - .3, tR + .2), () => { ['k7', 'q2', '...', 'k7'].forEach((w, i) => tile(24 + i * 62, 360, 56, 32, w, C.online, .3, 13)); arrow(272, 376, 308, 376, C.ink, 2); tile(314, 360, 56, 32, 'q2', C.hl, .9, 13); lbl('works for any tokens', 24, 420, C.muted, { s: 14 }); });
  A(seg(u, tT - .3, tT + .2), () => { lbl('an algorithm on the context,', 24, 462, C.ink, { s: 15, w: 600 }); lbl('not a memorized table of word pairs', 24, 488, C.ink, { s: 15 }); });
}

/* ---------- circuit ---------- */
function sCircuit(u) {
  const id = 'circuit', tP = at(id, 'previous', 3), tN = at(id, 'note', 14), tI = at(id, 'induction', 17), tC = at(id, 'copies', 24, 1), tPx = at(id, 'prefix', 29), tCp = at(id, 'copying', 36);
  A(seg(u, .1, .6), () => { tile(24, 140, 80, 36, 'cat', C.online, .3, 14); tile(124, 140, 80, 36, 'sat', C.online, .3, 14); lbl('...', 230, 164, C.muted, { s: 16 }); tile(276, 140, 80, 36, 'cat', C.online, .3, 14); tile(376, 140, 56, 36, '?', C.hl, .3, 14); });
  A(seg(u, tP - .3, tP + .2), () => { arrow(104, 190, 124, 190, C.offline, 2.4); lbl('previous-token head (layer 1)', 24, 256, C.offline, { s: 14, w: 600 }); });
  A(seg(u, tN - .3, tN + .2), () => { tile(112, 196, 104, 26, 'after: cat', C.offline, .25, 13); });
  A(seg(u, tI - .3, tI + .2), () => { arc(316, 138, 168, 138, C.target, -40, 2.6); lbl('induction head (layer 2)', 24, 284, C.target, { s: 14, w: 600 }); });
  A(seg(u, tC - .3, tC + .2), () => { arc(168, 138, 404, 138, C.hl, -95, 2.2); tile(376, 140, 56, 36, 'sat', C.hl, .9, 14); });
  A(seg(u, tPx - .3, tPx + .2), () => { box(24, 320, 468, 56, C.target); lbl('prefix matching', 40, 344, C.target, { s: 15, w: 600 }); lbl('attend to the token after an earlier match', 40, 366, C.ink, { s: 14 }); });
  A(seg(u, tCp - .3, tCp + .2), () => { box(24, 392, 468, 56, C.loss); lbl('copying', 40, 416, C.loss, { s: 15, w: 600 }); lbl('raise that token’s logit', 40, 438, C.ink, { s: 14 }); });
}

/* ---------- in-context learning score & phase change ---------- */
function curve(x, y, w, h, f, p, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw || 2.4; ctx.beginPath(); for (let i = 0; i <= 100 * p; i++) { const t = i / 100; const px = x + t * w, py = y + h - f(t) * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
function sIcl(u) {
  const id = 'icl', t500 = at(id, '500', 5.6), t50 = at(id, '50', 9), tB = at(id, 'bump', 19.6), tJ = at(id, 'jumps', 22), tS = at(id, 'same', 26);
  const lossF = t => .78 * Math.exp(-3.2 * t) + .12 + .09 * Math.exp(-Math.pow((t - .3) / .05, 2));
  const iclF = t => .85 - .55 / (1 + Math.exp(-(t - .3) / .025)) - .1 * t;
  A(seg(u, .1, .6), () => { for (let i = 0; i < 40; i++) { ctx.fillStyle = ca(C.online, .35); ctx.fillRect(24 + i * 11.6, 134, 9, 22); } lbl('one context, 512 tokens', 24, 126, C.muted, { s: 13 }); });
  A(seg(u, t500 - .3, t500 + .2), () => { ctx.fillStyle = C.loss; ctx.fillRect(24 + 38 * 11.6, 134, 9, 22); lbl('500', 24 + 38 * 11.6 - 8, 176, C.loss, { s: 14, w: 600 }); });
  A(seg(u, t50 - .3, t50 + .2), () => { ctx.fillStyle = C.offline; ctx.fillRect(24 + 4 * 11.6, 134, 9, 22); lbl('50', 24 + 4 * 11.6 - 2, 176, C.offline, { s: 14, w: 600 }); lbl('score = loss at 500 − loss at 50', 24, 204, C.hl, { s: 15, w: 600 }); });
  const p1 = seg(u, 12, 19.4);
  A(seg(u, 11.6, 12.2), () => { lbl('training loss', 24, 240, C.loss, { s: 14, w: 600 }); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(24, 248, 468, 90); lbl('in-context learning score', 24, 366, C.target, { s: 14, w: 600 }); ctx.strokeRect(24, 374, 468, 90); lbl('training steps  →', 380, 488, C.muted, { s: 13 }); });
  A(seg(u, 12, 12.4), () => { curve(24, 252, 468, 82, lossF, p1, C.loss, 2.6); curve(24, 378, 468, 82, iclF, p1, C.target, 2.6); });
  A(seg(u, tB - .3, tB + .2), () => { ctx.setLineDash([5, 4]); ctx.strokeStyle = C.hl; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(24 + .3 * 468, 244); ctx.lineTo(24 + .3 * 468, 466); ctx.stroke(); ctx.setLineDash([]); lbl('bump', 24 + .3 * 468 + 8, 262, C.hl, { s: 14, w: 600 }); });
  A(seg(u, tJ - .3, tJ + .2), () => lbl('score drops', 24 + .3 * 468 + 8, 404, C.target, { s: 14, w: 600 }));
  A(seg(u, tS - .3, tS + .2), () => { box(24, 504, 468, 40, C.hl); lbl('induction heads form at the same moment', 40, 530, C.hl, { s: 15, w: 600 }); });
}

/* ---------- evidence ---------- */
function sEvid(u) {
  const id = 'evid', tS = at(id, 'same', 9), tM = at(id, 'moves', 16.4), tK = at(id, 'knock', 20.6), tT = at(id, 'thirty', 29);
  A(seg(u, .1, .6), () => lbl('six lines of evidence; three stand out', 24, 128, C.muted, { s: 14 }));
  A(seg(u, tS - .3, tS + .2), () => { box(24, 148, 468, 70, C.hl); lbl('1  Co-occurrence', 40, 174, C.hl, { s: 15, w: 600 }); lbl('heads form exactly at the bump', 40, 200, C.ink, { s: 14 }); });
  A(seg(u, tM - .3, tM + .2), () => { box(24, 232, 468, 70, C.target); lbl('2  Co-perturbation', 40, 258, C.target, { s: 15, w: 600 }); lbl('shift the bump: in-context learning follows', 40, 284, C.ink, { s: 14 }); });
  A(seg(u, tK - .3, tK + .2), () => { box(24, 316, 468, 70, C.loss); lbl('3  Ablation (small models)', 40, 342, C.loss, { s: 15, w: 600 }); lbl('knock out induction heads: it drops', 40, 368, C.ink, { s: 14 }); });
  A(seg(u, tT - .3, tT + .2), () => { lbl('34 transformers', 24, 424, C.ink, { s: 16, w: 600 }); lbl('50,000+ attention head ablations', 24, 454, C.ink, { s: 16, w: 600 }); });
}

/* ---------- fuzzy ---------- */
function sFuzzy(u) {
  const id = 'fuzzy', tC = at(id, 'chat', 8, 0), tN = at(id, 'noir', 10), tE = at(id, 'cat', 12.6), tB = at(id, 'black', 18), tF = at(id, 'forty', 22), tL = at(id, 'translates', 33);
  A(seg(u, .1, .6), () => lbl('[A*][B*] ... [A]  →  [B]   (similar, not equal)', 24, 126, C.hl, { s: 14, w: 600 }));
  A(seg(u, tC - .3, tC + .2), () => tile(24, 148, 90, 34, 'chat', C.offline, .3, 14));
  A(seg(u, tN - .3, tN + .2), () => { tile(124, 148, 90, 34, 'noir', C.offline, .3, 14); lbl('French', 230, 171, C.muted, { s: 13 }); });
  A(seg(u, tE - .3, tE + .2), () => { tile(24, 212, 90, 34, 'cat', C.online, .3, 14); lbl('English', 130, 235, C.muted, { s: 13 }); arrow(69, 210, 69, 186, C.target, 2); });
  A(seg(u, tB - .3, tB + .2), () => { arrow(114, 165, 124, 165, C.target, 2); tile(124, 212, 90, 34, 'black', C.hl, .9, 14); arrow(169, 186, 169, 210, C.target, 2); });
  A(seg(u, tF - .3, tF + .2), () => { lbl('heads in a 40-layer, 13B model', 24, 290, C.muted, { s: 14, w: 600 }); lbl('head', 24, 316, C.muted, { s: 13 }); lbl('copying', 250, 316, C.muted, { s: 13 }); lbl('prefix match', 370, 316, C.muted, { s: 13 }); });
  [['literal copy · layer 21', '0.89', '0.75', 0], ['translation · layer 7', '0.20', '0.85', 1], ['pattern match · layer 8', '0.69', '0.94', 2]].forEach(r => A(seg(u, tF + 2 + r[3] * 1.5, tF + 2.5 + r[3] * 1.5), () => { const y = 334 + r[3] * 36; rr(24, y, 468, 30, 6); ctx.fillStyle = ca(C.target, .15); ctx.fill(); lbl(r[0], 32, y + 21, C.ink, { s: 14 }); lbl(r[1], 270, y + 21, C.loss, { s: 14, w: 600 }); lbl(r[2], 400, y + 21, C.target, { s: 14, w: 600 }); }));
  A(seg(u, tL - .3, tL + .2), () => lbl('same heads, richer behavior', 24, 470, C.hl, { s: 15, w: 600 }));
}

/* ---------- scenes ---------- */
const SC = [
  { id: 'paper', name: 'Paper', dur: 7, src: 'Front page', h: 'One paper, built piece by piece', b: 'Anthropic, 2022: how transformers learn from their context.' },
  { id: 'pattern', name: 'The pattern', dur: 34, src: 'Induction heads', h: 'Complete the pattern', b: '[A][B] ... [A] then [B].' },
  { id: 'circuit', name: 'The circuit', dur: 40, src: 'Key concepts', h: 'Two heads, one circuit', b: 'A previous-token head and an induction head.' },
  { id: 'icl', name: 'Phase change', dur: 32, src: 'Phase change', h: 'In-context learning score', b: 'Loss at token 500 minus loss at token 50, and the bump.' },
  { id: 'evid', name: 'Evidence', dur: 34, src: 'Six lines of evidence', h: 'Three of six arguments', b: 'Co-occurrence, co-perturbation, ablation.' },
  { id: 'fuzzy', name: 'Fuzzy match', dur: 38, src: 'Argument 4', legend: true, h: 'Fuzzy pattern matching', b: 'Heads that translate and match abstract patterns.' },
  { id: 'recap', name: 'Recap', dur: 22, src: 'Front page', legend: true, h: 'A hypothesis, not a proof', b: 'Causal in small models, correlational in large.' }
];
let TOTAL = 0; SC.forEach(s => { s.t0 = TOTAL; TOTAL += s.dur; });
function body(i, u) {
  const id = SC[i].id;
  if (id === 'paper') { const k = ease(seg(u, 0, 1.6)), s = lerp(.93, 1, k); paper({ x: 270 - 200 * s, y: 356 - 260 * s, s }, null, .9, Math.max(.001, u - 1.6)); }
  else if (id === 'pattern') sPattern(u);
  else if (id === 'circuit') sCircuit(u);
  else if (id === 'icl') sIcl(u);
  else if (id === 'evid') sEvid(u);
  else if (id === 'fuzzy') sFuzzy(u);
  else if (id === 'recap') {
    const d = SC[i].dur, k = seg(u, d - 3.4, d - 2.4), tR = at('recap', 'correlational', d - 6);
    A(1 - k, () => sCircuit(60)); A(k, () => paper(viewFor(null, 0), null, .9, 9));
    A(seg(u, tR - .3, tR + .2), () => { rr(40, 484, 460, 92, 12); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke(); lbl('small attention-only models: causal', 56, 510, C.ink, { s: 15 }); lbl('large models: correlational only', 56, 536, C.loss, { s: 15 }); lbl('no induction heads in 1-layer models', 56, 560, C.muted, { s: 14 }); });
  }
}
function header(i) {
  const s = SC[i];
  T('Induction Heads', 24, 50, { f: F.d, w: 700, s: 26 }); T('Anthropic · 2022', 24, 72, { f: F.m, s: 13, c: C.muted });
  T('in the paper', 474, 42, { a: 'right', f: F.m, s: 13, c: C.muted }); T(s.src, 474, 62, { a: 'right', s: 15, w: 500 });
  rr(484, 22, 36, 47, 2); ctx.fillStyle = ca(C.paper, .92); ctx.fill();
  ctx.fillStyle = ca(C.paper_ink, .7); ctx.fillRect(487, 26, 22, 3);
  ctx.fillStyle = C.paper_bar; for (let y = 34; y < 64; y += 4) { ctx.fillRect(487, y, 14, 1.6); ctx.fillRect(504, y, 13, 1.6); }
  const r = REG[s.id]; if (r) { ctx.fillStyle = C.mark; ctx.fillRect(484 + r[0] * .09, 22 + r[1] * .09, r[2] * .09, Math.max(2.5, r[3] * .09)); }
}
