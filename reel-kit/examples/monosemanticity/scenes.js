
function panel(x, y, w, h) { rr(x, y, w, h, 8); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.2; ctx.stroke(); }
function tile(x, y, w, h, s, col, fillA, fs) { rr(x, y, w, h, 6); ctx.fillStyle = ca(col, fillA); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke(); if (s) T(s, x + w / 2, y + h / 2 + 5, { a: 'center', f: F.m, s: fs || 14, c: fillA > .5 ? C.paper_ink : C.ink, w: 600 }); }
function arrow(x1, y1, x2, y2, col, lw) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(a - .4), y2 - 9 * Math.sin(a - .4)); ctx.lineTo(x2 - 9 * Math.cos(a + .4), y2 - 9 * Math.sin(a + .4)); ctx.closePath(); ctx.fill();
}
function box(x, y, w, h, col) { rr(x, y, w, h, 10); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke(); }
function cells(x, y, n, cw, ch, gap, col, lit, a) { for (let i = 0; i < n; i++) { const on = lit.indexOf(i) >= 0; ctx.fillStyle = ca(on ? C.hl : col, on ? .95 : (a || .35)); ctx.fillRect(x + i * (cw + gap), y, cw, ch); } }

/* ---------- neuron ---------- */
function sNeuron(u) {
  const id = 'neuron', tM = at(id, '512', 4), tF = at(id, 'fires', 9.6), tC = at(id, 'citations', 10.4), tD = at(id, 'dialogue', 12), tH = at(id, 'http', 13.4), tK = at(id, 'korean', 15), tP = at(id, 'polysemantic', 17.6), tS = at(id, 'superposition', 26);
  A(seg(u, .1, .6), () => { lbl('one-layer transformer · The Pile', 24, 128, C.muted, { s: 14 }); });
  A(seg(u, tM - .3, tM + .2), () => { cells(24, 150, 32, 11, 30, 4, C.online, [], .5); lbl('512 MLP neurons', 24, 200, C.online, { s: 15, w: 600 }); });
  A(seg(u, tF - .3, tF + .2), () => { ctx.beginPath(); ctx.arc(80, 300, 34, 0, 7); ctx.fillStyle = ca(C.online, .85); ctx.fill(); lbl('one neuron', 40, 366, C.online, { s: 14 }); });
  [['academic citations', tC, 250], ['English dialogue', tD, 288], ['HTTP requests', tH, 326], ['Korean text', tK, 364]].forEach(r => A(seg(u, r[1] - .3, r[1] + .2), () => { arrow(118, 300, 190, r[2] + 12, C.online, 1.6); tile(196, r[2], 250, 32, r[0], C.online, .25, 14); }));
  A(seg(u, tP - .3, tP + .2), () => { box(24, 410, 468, 40, C.loss); lbl('polysemantic: one neuron, four meanings', 40, 436, C.loss, { s: 15, w: 600 }); });
  A(seg(u, tS - .3, tS + .2), () => lbl('too many concepts, too few neurons', 24, 488, C.ink, { s: 14 }));
}

/* ---------- sparse autoencoder ---------- */
function sSae(u) {
  const id = 'sae', tE = at(id, 'encoder', 6), tW = at(id, '4096', 11), tD = at(id, 'decoder', 15.4), tG = at(id, 'goals', 24), tR = at(id, 'rebuild', 25.4), tL = at(id, 'penalty', 29.4), tZ = at(id, 'zero', 35);
  const lit = [3, 11, 19, 27];
  A(seg(u, .1, .6), () => { cells(24, 150, 8, 10, 40, 4, C.online, [], .6); lbl('512', 24, 214, C.online, { s: 14, w: 600 }); lbl('MLP activations', 24, 236, C.online, { s: 13 }); });
  A(seg(u, tE - .3, tE + .2), () => { arrow(130, 170, 170, 170, C.ink, 2); lbl('encoder + ReLU', 100, 138, C.ink, { s: 13 }); });
  A(seg(u, tW - .3, tW + .2), () => { cells(176, 150, 32, 5, 40, 2, C.offline, lit, .5); lbl('4,096 features (8x wider)', 176, 214, C.offline, { s: 14, w: 600 }); });
  A(seg(u, tD - .3, tD + .2), () => { arrow(350, 170, 390, 170, C.target, 2); lbl('decoder', 350, 138, C.target, { s: 13 }); cells(396, 150, 8, 10, 40, 4, C.target, [], .6); lbl('512', 396, 214, C.target, { s: 14, w: 600 }); lbl('rebuilt', 396, 236, C.target, { s: 13 }); });
  A(seg(u, tG - .3, tG + .2), () => lbl('two goals while training', 24, 290, C.ink, { s: 15, w: 600 }));
  A(seg(u, tR - .3, tR + .2), () => { box(24, 304, 468, 40, C.target); lbl('1. rebuild the input (MSE)', 40, 330, C.target, { s: 15, w: 600 }); });
  A(seg(u, tL - .3, tL + .2), () => { box(24, 356, 468, 40, C.loss); lbl('2. few features active (L1 penalty)', 40, 382, C.loss, { s: 15, w: 600 }); });
  A(seg(u, tZ - .3, tZ + .2), () => { lbl('most features sit at zero', 24, 432, C.offline, { s: 15 }); lbl('on any single token', 24, 458, C.muted, { s: 14 }); });
}

/* ---------- features ---------- */
function sFeat(u) {
  const id = 'feat', tD = at(id, 'dna', 3), tH = at(id, 'hebrew', 6), tB = at(id, 'sixty', 8.2), tA = at(id, 'arabic', 12), t1 = at(id, '0.13%', 17.6), t2 = at(id, '81%', 22);
  A(seg(u, tD - .3, tD + .2), () => tile(24, 130, 220, 42, 'GATTACAGG', C.offline, .8, 16));
  A(seg(u, tD - .3, tD + .2), () => lbl('DNA', 252, 158, C.offline, { s: 14, w: 600 }));
  A(seg(u, tH - .3, tH + .2), () => { tile(24, 182, 220, 42, 'Hebrew text', C.offline, .25, 15); lbl('Hebrew', 252, 210, C.offline, { s: 14, w: 600 }); });
  A(seg(u, tB - .3, tB + .2), () => { tile(24, 234, 220, 42, 'SGVsbG8gd29ybGQ=', C.offline, .8, 15); lbl('base64', 252, 262, C.offline, { s: 14, w: 600 }); });
  A(seg(u, tA - .3, tA + .2), () => lbl('Arabic script feature', 24, 316, C.hl, { s: 16, w: 600 }));
  A(seg(u, t1 - .3, t1 + .2), () => { lbl('share of all training tokens', 24, 352, C.muted, { s: 14 }); rr(24, 362, 468 * .0013 + 3, 22, 3); ctx.fillStyle = C.online; ctx.fill(); lbl('0.13%', 44, 378, C.ink, { s: 14, w: 600 }); });
  A(seg(u, t2 - .3, t2 + .2), () => { lbl('share of tokens where it fires', 24, 412, C.muted, { s: 14 }); rr(24, 422, 468 * .81 * ease(seg(u, t2 - .3, t2 + .8)), 22, 3); ctx.fillStyle = C.hl; ctx.fill(); lbl('81%', 44, 438, C.paper_ink, { s: 14, w: 600 }); });
  A(seg(u, t2 + 1.6, t2 + 2.1), () => lbl('a precise detector, not a blur', 24, 482, C.ink, { s: 14 }));
}

/* ---------- splitting ---------- */
function sSplit(u) {
  const id = 'split', tK = at(id, 'knob', 4.6), tO = at(id, 'one', 9.4, 1), tT = at(id, 'three', 14), tM = at(id, 'more', 19.4), tZ = at(id, 'zooming', 24);
  A(seg(u, .1, .6), () => lbl('base64 features by dictionary size', 24, 128, C.muted, { s: 14 }));
  A(seg(u, tK - .3, tK + .2), () => lbl('dictionary size = a zoom knob', 24, 158, C.ink, { s: 15, w: 600 }));
  A(seg(u, tO - .3, tO + .2), () => { lbl('512 features', 24, 218, C.muted, { s: 14 }); tile(180, 196, 300, 36, 'base64', C.offline, .8, 14); });
  A(seg(u, tT - .3, tT + .2), () => { lbl('4,096 features', 24, 286, C.muted, { s: 14 }); ['a', 'b', 'c'].forEach((s, i) => tile(180 + i * 102, 264, 96, 36, 'b64 ' + s, C.offline, .8, 14)); });
  A(seg(u, tM - .3, tM + .2), () => { lbl('16,384 features', 24, 354, C.muted, { s: 14 }); for (let i = 0; i < 8; i++) tile(180 + i * 38, 332, 34, 36, '', C.offline, .8); lbl('many more', 180, 394, C.hl, { s: 14, w: 600 }); });
  A(seg(u, tZ - .3, tZ + .2), () => { box(24, 428, 468, 44, C.hl); lbl('bigger dictionary = finer detail', 40, 456, C.hl, { s: 16, w: 600 }); });
}

/* ---------- eval ---------- */
function sEval(u) {
  const id = 'eval', tZ = at(id, 'zero', 5), tT = at(id, 'twelve', 8.4), t74 = at(id, '74%', 15), t58 = at(id, '58%', 17.4), tU = at(id, '0.72', 27), tN = at(id, '0.46', 30);
  const pair = (y, name, a, b, va, vb, sc, ta, tb) => {
    A(seg(u, ta - .5, ta), () => lbl(name, 24, y, C.muted, { s: 14, w: 600 }));
    A(seg(u, ta - .3, ta + .6), () => { rr(24, y + 8, va * sc * ease(seg(u, ta - .3, ta + .6)) + 3, 20, 3); ctx.fillStyle = C.online; ctx.fill(); lbl(a, 32 + va * sc, y + 24, C.ink, { s: 14, w: 600 }); });
    A(seg(u, tb - .3, tb + .6), () => { rr(24, y + 34, vb * sc * ease(seg(u, tb - .3, tb + .6)) + 3, 20, 3); ctx.fillStyle = C.offline; ctx.fill(); lbl(b, 32 + vb * sc, y + 50, C.ink, { s: 14, w: 600 }); });
  };
  A(seg(u, .1, .6), () => lbl('amber: neurons   cyan: features', 24, 126, C.muted, { s: 13 }));
  pair(160, 'human interpretability score', '0', '12', 0, 12, 24, tZ, tT);
  pair(262, 'predicting output tokens (chance 50%)', '58%', '74%', 58, 74, 3.6, t58, t74);
  pair(364, 'same feature in a second model', '0.46', '0.72', 46, 72, 4.6, tN, tU);
}

/* ---------- scenes ---------- */
const SC = [
  { id: 'paper', name: 'Paper', dur: 7, src: 'Front page', h: 'One paper, built piece by piece', b: 'Anthropic, 2023: pulling readable features out of a small transformer.' },
  { id: 'neuron', name: 'The problem', dur: 30, src: 'Introduction', h: 'One neuron, many meanings', b: 'A neuron fires for citations, dialogue, HTTP and Korean text.' },
  { id: 'sae', name: 'Autoencoder', dur: 40, src: 'Sparse autoencoder', h: 'Sparse autoencoder', b: '512 activations to 4096 features and back, with an L1 penalty.' },
  { id: 'feat', name: 'Features', dur: 30, src: 'Features found', h: 'What the features detect', b: 'DNA, Hebrew, base64, Arabic script.' },
  { id: 'split', name: 'Splitting', dur: 30, src: 'Feature splitting', h: 'Feature splitting', b: 'Bigger dictionaries split one feature into several.' },
  { id: 'eval', name: 'Do they beat neurons', dur: 36, src: 'Interpretability scores', legend: true, h: 'Features beat neurons', b: 'Human scores, logit prediction, universality.' },
  { id: 'recap', name: 'Recap', dur: 24, src: 'Front page', legend: true, h: 'Wider, sparser, readable', b: 'Not fully monosemantic.' }
];
let TOTAL = 0; SC.forEach(s => { s.t0 = TOTAL; TOTAL += s.dur; });
function body(i, u) {
  const id = SC[i].id;
  if (id === 'paper') { const k = ease(seg(u, 0, 1.6)), s = lerp(.93, 1, k); paper({ x: 270 - 200 * s, y: 356 - 260 * s, s }, null, .9, Math.max(.001, u - 1.6)); }
  else if (id === 'neuron') sNeuron(u);
  else if (id === 'sae') sSae(u);
  else if (id === 'feat') sFeat(u);
  else if (id === 'split') sSplit(u);
  else if (id === 'eval') sEval(u);
  else if (id === 'recap') {
    const d = SC[i].dur, k = seg(u, d - 3.4, d - 2.4), tR = at('recap', 'caveats', d - 8);
    A(1 - k, () => sSae(60)); A(k, () => paper(viewFor(null, 0), null, .9, 9));
    A(seg(u, tR - .3, tR + .2), () => { rr(40, 484, 460, 92, 12); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke(); lbl('recovers 79% of the loss reduction', 56, 510, C.ink, { s: 15 }); lbl('168 of 4,096 features are dead', 56, 536, C.loss, { s: 15 }); lbl('one small layer, not fully monosemantic', 56, 560, C.muted, { s: 14 }); });
  }
}
function header(i) {
  const s = SC[i];
  T('Monosemanticity', 24, 50, { f: F.d, w: 700, s: 26 }); T('Anthropic · 2023', 24, 72, { f: F.m, s: 13, c: C.muted });
  T('in the paper', 474, 42, { a: 'right', f: F.m, s: 13, c: C.muted }); T(s.src, 474, 62, { a: 'right', s: 15, w: 500 });
  rr(484, 22, 36, 47, 2); ctx.fillStyle = ca(C.paper, .92); ctx.fill();
  ctx.fillStyle = ca(C.paper_ink, .7); ctx.fillRect(487, 26, 22, 3);
  ctx.fillStyle = C.paper_bar; for (let y = 34; y < 64; y += 4) { ctx.fillRect(487, y, 14, 1.6); ctx.fillRect(504, y, 13, 1.6); }
  const r = REG[s.id]; if (r) { ctx.fillStyle = C.mark; ctx.fillRect(484 + r[0] * .09, 22 + r[1] * .09, r[2] * .09, Math.max(2.5, r[3] * .09)); }
}
