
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

/* ---------- why ---------- */
function sWhy(u) {
  const id = 'why', tO = at(id, 'one', 6), tS = at(id, 'steps', 10), tE = at(id, 'every', 15), tT = at(id, 'transformer', 22);
  const Ws = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
  A(seg(u, .1, .6), () => { lbl('recurrent network', 24, 138, C.loss, { s: 14, w: 600 }); Ws.forEach((w, i) => tile(24 + i * 80, 148, 72, 32, w, C.online, .3, 14)); });
  A(seg(u, tO - .3, tO + .2), () => Ws.forEach((w, i) => { if (i < 5) arrow(98 + i * 80, 164, 102 + i * 80, 164, C.loss, 2); }));
  A(seg(u, tS - .3, tS + 1.5), () => Ws.forEach((w, i) => { const a = seg(u, tS - .3 + i * .22, tS + .1 + i * .22); A(a, () => lbl(String(i + 1), 54 + i * 80, 206, C.loss, { s: 14, w: 600 })); }));
  A(seg(u, tS + 1.6, tS + 2.1), () => lbl('n tokens = n steps, in order', 24, 238, C.loss, { s: 15, w: 600 }));
  A(seg(u, tE - .8, tE - .3), () => { lbl('self-attention', 24, 298, C.target, { s: 14, w: 600 }); Ws.forEach((w, i) => tile(24 + i * 80, 340, 72, 32, w, C.online, .3, 14)); });
  A(seg(u, tE - .3, tE + .8), () => { for (let i = 0; i < 5; i++) arc(60 + 5 * 80, 338, 60 + i * 80, 338, C.target, -60 + i * 6, 1.8); });
  A(seg(u, tE + 1.2, tE + 1.7), () => lbl('any two words: 1 step', 24, 404, C.target, { s: 15, w: 600 }));
  A(seg(u, tT - .3, tT + .2), () => { box(24, 436, 468, 64, C.hl); lbl('the Transformer: attention only', 40, 464, C.hl, { s: 16, w: 600 }); lbl('no recurrence, no convolution', 40, 488, C.ink, { s: 14 }); });
}

/* ---------- scaled dot-product attention ---------- */
function sAttn(u) {
  const id = 'attn', tQ = at(id, 'query', 4), tD = at(id, 'dot', 7), tS3 = [at(id, '4', 9), at(id, '16', 10), at(id, '8', 11)], tV = at(id, 'divide', 10), tD3 = [at(id, '0.5', 13), at(id, '2', 14), at(id, '1', 15)], tSm = at(id, 'softmax', 16), tW3 = [at(id, '0.14', 17), at(id, '0.63', 18), at(id, '0.23', 19)], tO = at(id, 'output', 21), tG = at(id, 'grow', 27);
  const X = [24, 190, 356], Wd = 136, ws = ['The', 'cat', 'sat'];
  A(seg(u, .1, .6), () => ws.forEach((w, i) => tile(X[i], 126, Wd, 30, w, C.online, .2, 14)));
  A(seg(u, tQ - .3, tQ + .5), () => { tile(X[2], 126, Wd, 30, 'sat', C.online, .9, 14); lbl('query', X[2] + 4, 118, C.online, { s: 13, w: 600 }); });
  A(seg(u, tQ + 1.2, tQ + 1.8), () => ws.forEach((w, i) => { tile(X[i], 164, 64, 24, 'key', C.offline, .8, 13); tile(X[i] + 70, 164, 64, 24, 'value', C.target, .8, 13); }));
  const sc = [4, 16, 8], sd = [.5, 2, 1], sm = [.14, .63, .23];
  A(seg(u, tD - .3, tD + .2), () => lbl('query · key', 24, 222, C.loss, { s: 13, w: 600 }));
  [0, 1, 2].forEach(i => A(seg(u, tS3[i] - .1, tS3[i] + .3), () => lbl(String(sc[i]), X[i] + 40, 246, C.loss, { s: 17, w: 600 })));
  A(seg(u, tV - .3, tV + .2), () => lbl('÷ √64 = 8', 24, 282, C.loss, { s: 13, w: 600 }));
  [0, 1, 2].forEach(i => A(seg(u, tD3[i] - .1, tD3[i] + .3), () => lbl(String(sd[i]), X[i] + 40, 306, C.loss, { s: 17, w: 600 })));
  A(seg(u, tSm - .3, tSm + .2), () => lbl('softmax → weights', 24, 344, C.hl, { s: 13, w: 600 }));
  [0, 1, 2].forEach(i => A(seg(u, tW3[i] - .1, tW3[i] + .3), () => { const k = ease(seg(u, tW3[i] - .1, tW3[i] + .6)); rr(X[i], 356, sm[i] * 136 * k + 2, 16, 3); ctx.fillStyle = C.hl; ctx.fill(); lbl(sm[i].toFixed(2), X[i] + 40, 394, C.hl, { s: 15, w: 600 }); }));
  A(seg(u, tO - .3, tO + .2), () => { box(24, 412, 468, 44, C.target); lbl('output = 0.14 v1 + 0.63 v2 + 0.23 v3', 40, 440, C.target, { s: 15, w: 600 }); });
  A(seg(u, tG - .3, tG + .2), () => { lbl('big dimension → big scores →', 24, 488, C.muted, { s: 14 }); lbl('flat softmax, tiny gradients', 24, 512, C.loss, { s: 14, w: 600 }); });
}

/* ---------- multi-head ---------- */
function sHeads(u) {
  const id = 'heads', t8 = at(id, 'eight', 9), t64 = at(id, '64', 13.4), tC = at(id, 'concatenated', 19), tS = at(id, 'single', 28);
  A(seg(u, .1, .6), () => { box(24, 236, 100, 64, C.online); lbl('input', 40, 262, C.online, { s: 14, w: 600 }); lbl('512', 40, 286, C.ink, { s: 14 }); });
  for (let i = 0; i < 8; i++) A(seg(u, t8 - .2 + i * .18, t8 + .2 + i * .18), () => {
    const y = 128 + i * 36; ctx.strokeStyle = ca(C.line, .9); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(124, 268); ctx.lineTo(180, y + 14); ctx.stroke(); ctx.beginPath(); ctx.moveTo(310, y + 14); ctx.lineTo(372, 268); ctx.stroke();
    tile(180, y, 130, 28, 'head ' + (i + 1) + (u >= t64 - .1 ? ' · 64' : ''), C.target, .35, 13);
  });
  A(seg(u, tC - .3, tC + .2), () => { box(372, 236, 120, 64, C.target); lbl('concat', 388, 262, C.target, { s: 14, w: 600 }); lbl('512', 388, 286, C.ink, { s: 14 }); });
  A(seg(u, tC + 1, tC + 1.5), () => lbl('8 × 64 = 512', 24, 440, C.hl, { s: 17, w: 600 }));
  A(seg(u, tS - .3, tS + .2), () => { box(24, 456, 468, 60, C.loss); lbl('one head only: 0.9 BLEU worse', 40, 482, C.loss, { s: 15, w: 600 }); lbl('(dev set, Table 3)', 40, 504, C.muted, { s: 13 }); });
}

/* ---------- positional encoding ---------- */
function sPos(u) {
  const id = 'pos', tB = at(id, 'bag', 6), tS = at(id, 'sines', 12), tU = at(id, 'unique', 20), tL = at(id, 'learned', 28);
  A(seg(u, .1, .6), () => { ['The', 'cat', 'sat'].forEach((w, i) => tile(24 + i * 90, 130, 82, 30, w, C.online, .3, 14)); });
  A(seg(u, tB - .3, tB + .2), () => { ['sat', 'The', 'cat'].forEach((w, i) => tile(24 + i * 90, 176, 82, 30, w, C.online, .3, 14)); lbl('same words, same attention: no order', 24, 240, C.loss, { s: 14, w: 600 }); });
  A(seg(u, tS - .3, tS + .2), () => { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(24, 278, 468, 120); [1, 2, 4, 8].forEach((f, k) => { ctx.strokeStyle = ca(k % 2 ? C.offline : C.target, .9); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const x = 24 + i * 468 / 200, y = 338 - 50 * Math.sin(i / 200 * f * 6.283) * (k % 2 ? 1 : .8) + (k - 1.5) * 0; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }); lbl('sines and cosines, different frequencies', 24, 270, C.ink, { s: 13 }); });
  A(seg(u, tU - .3, tU + .2), () => { ctx.setLineDash([5, 4]); ctx.strokeStyle = C.hl; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(24 + 468 * .33, 280); ctx.lineTo(24 + 468 * .33, 396); ctx.stroke(); ctx.setLineDash([]); lbl('position 3: a unique pattern', 24 + 468 * .33 + 8, 414, C.hl, { s: 13, w: 600 }); });
  A(seg(u, tU + 1.2, tU + 1.7), () => { lbl('added to the embedding (both 512)', 24, 446, C.ink, { s: 15, w: 600 }); });
  A(seg(u, tL - .3, tL + .2), () => lbl('learned positions: nearly identical', 24, 468, C.muted, { s: 14 }));
}

/* ---------- full stack ---------- */
function sStack(u) {
  const id = 'stack', tE = at(id, 'encoder', 3), tF = at(id, 'feed-forward', 8.4), tR = at(id, 'residual', 15), tD = at(id, 'decoder', 20), tM = at(id, 'masked', 22), tO = at(id, 'output', 29), tSm = at(id, 'softmax', 33);
  const bw = 216, bh = 36, EX = 24, DX = 276, y = k => 520 - k * 50;
  const nb = (x, k, s, col, a) => tile(x, y(k), bw, bh, s, col, .25, 13);
  A(seg(u, .1, .6), () => { lbl('encoder × 6', EX, 580, C.muted, { s: 14, w: 600 }); lbl('decoder × 6', DX, 580, C.muted, { s: 14, w: 600 }); });
  A(seg(u, tE - .3, tE + .2), () => { nb(EX, 0, 'Embedding + position', C.online); nb(EX, 1, 'Multi-head self-attention', C.target); });
  A(seg(u, tF - .3, tF + .2), () => nb(EX, 3, 'Feed-forward 512→2048', C.offline));
  A(seg(u, tR - .3, tR + .2), () => { nb(EX, 2, 'Add & Norm', C.muted); nb(EX, 4, 'Add & Norm', C.muted); });
  A(seg(u, tD - .3, tD + .2), () => { nb(DX, 0, 'Embedding + position', C.online); });
  A(seg(u, tM - .3, tM + .2), () => { nb(DX, 1, 'Masked self-attention', C.loss); nb(DX, 2, 'Add & Norm', C.muted); });
  A(seg(u, tO - .3, tO + .2), () => { ctx.strokeStyle = C.target; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(EX + bw, y(4) + 18); ctx.lineTo(258, y(4) + 18); ctx.lineTo(258, y(3) + 18); ctx.lineTo(DX, y(3) + 18); ctx.stroke(); nb(DX, 3, 'Encoder-decoder attention', C.target); nb(DX, 4, 'Add & Norm', C.muted); nb(DX, 5, 'Feed-forward 512→2048', C.offline); nb(DX, 6, 'Add & Norm', C.muted); });
  A(seg(u, tSm - .3, tSm + .2), () => nb(DX, 7, 'Linear + softmax', C.hl));
}

/* ---------- results ---------- */
function sRes(u) {
  const id = 'results', tD = at(id, '28.4', 5), tF = at(id, '41.8', 12), tT = at(id, 'days', 17);
  const row = (yy, name, v, col, a, s) => A(a, () => { const k = ease(a); lbl(name, 24, yy, C.muted, { s: 13 }); rr(24, yy + 6, v * s * k + 2, 20, 3); ctx.fillStyle = col; ctx.fill(); lbl(String(v), 32 + v * s, yy + 22, C.ink, { s: 14, w: 600 }); });
  A(seg(u, .1, .6), () => lbl('BLEU on WMT 2014 (higher is better)', 24, 128, C.muted, { s: 14 }));
  A(seg(u, tD - 1.2, tD - .6), () => lbl('English → German', 24, 166, C.ink, { s: 15, w: 600 }));
  row(190, 'best earlier (ensemble)', 26.36, C.offline, seg(u, tD - .8, tD), 10);
  row(240, 'Transformer (big)', 28.4, C.hl, seg(u, tD, tD + .8), 10);
  A(seg(u, tF - 1.2, tF - .6), () => lbl('English → French', 24, 306, C.ink, { s: 15, w: 600 }));
  row(330, 'best earlier (ensemble)', 41.29, C.offline, seg(u, tF - .8, tF), 6.8);
  row(380, 'Transformer (big)', 41.8, C.hl, seg(u, tF, tF + .8), 6.8);
  A(seg(u, tT - .3, tT + .2), () => { box(24, 446, 468, 56, C.hl); lbl('trained 3.5 days on 8 GPUs', 40, 470, C.hl, { s: 16, w: 600 }); lbl('a fraction of earlier training cost', 40, 492, C.ink, { s: 14 }); });
}

/* ---------- scenes ---------- */
const SC = [
  { id: 'paper', name: 'Paper', dur: 7, src: 'Front page', h: 'One paper, built piece by piece', b: 'Google, 2017: a translation model built only from attention.' },
  { id: 'why', name: 'The problem', dur: 24, src: 'Introduction', h: 'Why replace recurrence', b: 'Recurrent: n steps in order. Attention: any pair in 1 step.' },
  { id: 'attn', name: 'Attention', dur: 50, src: 'Scaled dot-product attention', legend: true, h: 'Scaled dot-product attention', b: 'Query times keys, scale, softmax, weight the values.' },
  { id: 'heads', name: 'Multi-head', dur: 30, src: 'Multi-head attention', h: 'Multi-head attention', b: 'Eight heads of 64 dimensions, concatenated to 512.' },
  { id: 'pos', name: 'Position', dur: 30, src: 'Positional encoding', h: 'Positional encoding', b: 'Sines and cosines added to embeddings.' },
  { id: 'stack', name: 'Full stack', dur: 38, src: 'Figure 1', h: 'Encoder and decoder', b: 'Six layers each, residual and layer norm.' },
  { id: 'results', name: 'Results', dur: 24, src: 'Results', h: 'Results', b: '28.4 BLEU English-German, 41.8 English-French.' },
  { id: 'recap', name: 'Recap', dur: 22, src: 'Front page', legend: true, h: 'Attention, many heads, six layers', b: 'Cost grows with n squared.' }
];
let TOTAL = 0; SC.forEach(s => { s.t0 = TOTAL; TOTAL += s.dur; });
function body(i, u) {
  const id = SC[i].id;
  if (id === 'paper') { const k = ease(seg(u, 0, 1.6)), s = lerp(.93, 1, k); paper({ x: 270 - 200 * s, y: 356 - 260 * s, s }, null, .9, Math.max(.001, u - 1.6)); }
  else if (id === 'why') sWhy(u);
  else if (id === 'attn') sAttn(u);
  else if (id === 'heads') sHeads(u);
  else if (id === 'pos') sPos(u);
  else if (id === 'stack') sStack(u);
  else if (id === 'results') sRes(u);
  else if (id === 'recap') {
    const d = SC[i].dur, k = seg(u, d - 3.4, d - 2.4), tR = at('recap', 'square', d - 5);
    A(1 - k, () => sAttn(60)); A(k, () => paper(viewFor(null, 0), null, .9, 9));
    A(seg(u, tR - .3, tR + .2), () => { rr(40, 484, 460, 92, 12); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke(); lbl('every word sees every word, in one step', 56, 510, C.ink, { s: 15 }); lbl('cost grows with n² for length n', 56, 536, C.loss, { s: 15 }); lbl('8 heads · sin/cos positions · 6 layers', 56, 560, C.muted, { s: 14 }); });
  }
}
function header(i) {
  const s = SC[i];
  T('Transformer', 24, 50, { f: F.d, w: 700, s: 26 }); T('Google · 2017', 24, 72, { f: F.m, s: 13, c: C.muted });
  T('in the paper', 474, 42, { a: 'right', f: F.m, s: 13, c: C.muted }); T(s.src, 474, 62, { a: 'right', s: 15, w: 500 });
  rr(484, 22, 36, 47, 2); ctx.fillStyle = ca(C.paper, .92); ctx.fill();
  ctx.fillStyle = ca(C.paper_ink, .7); ctx.fillRect(487, 26, 22, 3);
  ctx.fillStyle = C.paper_bar; for (let y = 34; y < 64; y += 4) { ctx.fillRect(487, y, 14, 1.6); ctx.fillRect(504, y, 13, 1.6); }
  const r = REG[s.id]; if (r) { ctx.fillStyle = C.mark; ctx.fillRect(484 + r[0] * .09, 22 + r[1] * .09, r[2] * .09, Math.max(2.5, r[3] * .09)); }
}
