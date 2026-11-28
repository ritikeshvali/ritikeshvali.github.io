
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

/* ---------- problem ---------- */
function sProblem(u) {
  const id = 'problem', t350 = at(id, '350gb', 8), t35 = at(id, '35tb', 13), tT = at(id, 'tiny', 19);
  A(seg(u, .1, .6), () => lbl('full fine-tuning: a full copy per task', 24, 128, C.loss, { s: 14, w: 600 }));
  ['task A', 'task B', 'task C'].forEach((s, i) => A(seg(u, t350 - .3 + i * .5, t350 + .2 + i * .5), () => { tile(24 + i * 154, 142, 140, 64, '', C.loss, .25); lbl('GPT-3 · ' + s, 34 + i * 154, 168, C.ink, { s: 13 }); lbl('350GB', 34 + i * 154, 194, C.loss, { s: 16, w: 600 }); }));
  A(seg(u, t35 - .3, t35 + .2), () => { lbl('100 tasks ≈ 35TB', 24, 252, C.loss, { s: 20, w: 600 }); });
  A(seg(u, tT - .6, tT - .1), () => lbl('LoRA: one frozen copy + tiny add-ons', 24, 316, C.target, { s: 14, w: 600 }));
  A(seg(u, tT - .3, tT + .2), () => { tile(24, 332, 468, 50, 'GPT-3 frozen · one copy', C.target, .3, 15); });
  A(seg(u, tT + .3, tT + 1.2), () => { ['task A', 'task B', 'task C'].forEach((s, i) => { tile(24 + i * 154, 398, 140, 34, 'A,B · ' + s.slice(-1), C.online, .35, 13); }); lbl('35MB each', 24, 460, C.online, { s: 16, w: 600 }); });
}

/* ---------- low-rank idea ---------- */
function sLow(u) {
  const id = 'lowrank', tC = at(id, 'column', 6), tR = at(id, 'row', 9), tN = at(id, '9', 14), t12 = at(id, '12288', 22), t151 = at(id, '151m', 26), t98 = at(id, '98304', 31);
  const cell = (x, y, s, col, a) => { ctx.fillStyle = ca(col, a || .3); ctx.fillRect(x, y, 50, 50); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, 50, 50); T(s, x + 25, y + 31, { a: 'center', f: F.m, s: 16, c: C.ink, w: 600 }); };
  A(seg(u, tC - .3, tC + .2), () => { [1, 2, 3].forEach((n, i) => cell(24, 150 + i * 54, String(n), C.online)); lbl('B', 38, 142, C.online, { s: 14, w: 600 }); lbl('3×1', 24, 324, C.muted, { s: 13 }); });
  A(seg(u, tR - .3, tR + .2), () => { T('×', 92, 214, { f: F.m, s: 20, c: C.ink }); [2, 0, 1].forEach((n, i) => cell(116 + i * 54, 150, String(n), C.online)); lbl('A', 130, 142, C.online, { s: 14, w: 600 }); lbl('1×3', 116, 324, C.muted, { s: 13 }); });
  A(seg(u, tR + .8, tR + 1.3), () => { T('=', 292, 214, { f: F.m, s: 20, c: C.ink }); const P = [[2, 0, 1], [4, 0, 2], [6, 0, 3]]; P.forEach((r, i) => r.forEach((n, j) => cell(320 + j * 54, 150 + i * 54, String(n), C.target, .35))); lbl('ΔW  3×3', 320, 142, C.target, { s: 14, w: 600 }); });
  A(seg(u, tR + 1.8, tR + 2.3), () => lbl('every row: a multiple of one row', 24, 348, C.ink, { s: 14 }));
  A(seg(u, tN - .3, tN + .2), () => lbl('9 numbers from 6', 24, 380, C.hl, { s: 17, w: 600 }));
  A(seg(u, t12 - .3, t12 + .2), () => lbl('real matrix: 12,288 × 12,288', 24, 420, C.muted, { s: 14 }));
  A(seg(u, t151 - .3, t151 + .2), () => lbl('full ΔW: 150,994,944 numbers', 24, 450, C.loss, { s: 16, w: 600 }));
  A(seg(u, t98 - .3, t98 + .2), () => lbl('rank 4:  B and A = 98,304', 24, 480, C.online, { s: 16, w: 600 }));
  A(seg(u, t98 + 1.2, t98 + 1.7), () => lbl('1,536× fewer', 24, 512, C.hl, { s: 18, w: 600 }));
}

/* ---------- forward pass ---------- */
function sFwd(u) {
  const id = 'forward', tF = at(id, 'frozen', 5), tP = at(id, 'parallel', 8.5), tA = at(id, 'added', 13), tNo = at(id, 'noise', 16), tZ = at(id, 'zero', 19), tTr = at(id, 'train', 25), tS = at(id, 'scaled', 28);
  A(seg(u, .1, .6), () => { tile(24, 266, 64, 40, 'x', C.offline, .3, 16); });
  A(seg(u, tF - .3, tF + .2), () => { tile(140, 160, 170, 50, 'W0 (frozen)', C.target, .35, 15); arrow(88, 280, 140, 200, C.offline, 2); });
  A(seg(u, tP - .3, tP + .2), () => { arrow(88, 296, 124, 346, C.offline, 2); tile(124, 330, 80, 40, 'A', C.online, .35, 15); arrow(204, 350, 232, 350, C.online, 2); tile(232, 330, 80, 40, 'B', C.online, .35, 15); });
  A(seg(u, tA - .3, tA + .2), () => { arrow(310, 190, 376, 270, C.ink, 2); arrow(312, 350, 380, 310, C.ink, 2); ctx.beginPath(); ctx.arc(396, 290, 18, 0, 7); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke(); T('+', 396, 297, { a: 'center', f: F.m, s: 20, c: C.ink }); arrow(414, 290, 440, 290, C.ink, 2); tile(442, 270, 50, 40, 'h', C.offline, .3, 16); });
  A(seg(u, tNo - .3, tNo + .2), () => lbl('random noise', 118, 396, C.online, { s: 13 }));
  A(seg(u, tZ - .3, tZ + .2), () => lbl('starts at 0', 232, 396, C.online, { s: 13, w: 600 }));
  A(seg(u, tZ + .8, tZ + 1.3), () => { box(24, 420, 468, 44, C.hl); lbl('step 0: h = W0 x, the original model', 40, 448, C.hl, { s: 15, w: 600 }); });
  A(seg(u, tTr - .3, tTr + .2), () => lbl('only A and B are trained', 24, 494, C.online, { s: 15, w: 600 }));
  A(seg(u, tS - .3, tS + .2), () => lbl('update scaled by α / r', 24, 520, C.muted, { s: 14 }));
}

/* ---------- merge ---------- */
function sMerge(u) {
  const id = 'merge', tE = at(id, 'equals', 3.5), tSub = at(id, 'subtract', 13), t1 = at(id, '20.7%', 21), t2 = at(id, '30.3%', 24);
  A(seg(u, tE - .3, tE + .2), () => { box(24, 136, 468, 52, C.hl); lbl('W = W0 + B A', 40, 170, C.hl, { s: 20, w: 600 }); });
  A(seg(u, tE + 1.2, tE + 1.7), () => lbl('same shape, same speed, no extra latency', 24, 220, C.ink, { s: 14 }));
  A(seg(u, tSub - .3, tSub + .2), () => { lbl('switch task: subtract B A, add B′ A′', 24, 270, C.online, { s: 14, w: 600 }); });
  A(seg(u, t1 - 1.5, t1 - .9), () => lbl('added latency, GPT-2 medium, batch 1', 24, 322, C.muted, { s: 13 }));
  const bar = (y, name, v, col, a) => A(a, () => { const k = ease(a); lbl(name, 24, y + 4, C.muted, { s: 13 }); rr(24, y + 10, v * 8 * k + 3, 24, 3); ctx.fillStyle = col; ctx.fill(); lbl('+' + v + '%', 32 + v * 8, y + 28, C.ink, { s: 14, w: 600 }); });
  bar(340, 'adapter (small)', 20.7, C.loss, seg(u, t1 - .2, t1 + .6));
  bar(396, 'adapter (large)', 30.3, C.loss, seg(u, t2 - .2, t2 + .6));
  A(seg(u, t2 + 1.4, t2 + 1.9), () => { lbl('LoRA merged', 24, 466, C.offline, { s: 13 }); lbl('+0%', 32, 498, C.offline, { s: 14, w: 600 }); rr(24, 472, 3, 24, 2); ctx.fillStyle = C.offline; ctx.fill(); });
}

/* ---------- results ---------- */
function sRes(u) {
  const id = 'results', t10 = at(id, '10000', 4), tMem = at(id, '1.2tb', 8), tCk = at(id, '35mb', 15), tQ = at(id, 'quality', 18), t1 = at(id, '73.4', 25), t64 = at(id, '73.5', 28);
  const bar = (y, name, lab, w, col, a) => A(a, () => { const k = ease(a); lbl(name, 24, y, C.muted, { s: 13 }); rr(24, y + 8, Math.max(3, w * k), 20, 3); ctx.fillStyle = col; ctx.fill(); lbl(lab, 32 + w, y + 24, C.ink, { s: 14, w: 600 }); });
  A(seg(u, t10 - .3, t10 + .2), () => { lbl('trainable parameters', 24, 134, C.muted, { s: 14 }); lbl('10,000× fewer', 24, 164, C.hl, { s: 22, w: 600 }); });
  A(seg(u, tMem - .6, tMem - .1), () => lbl('training memory (GPT-3 175B)', 24, 206, C.muted, { s: 14 }));
  bar(212, '', '1.2TB', 300, C.loss, seg(u, tMem - .2, tMem + .6));
  bar(244, '', '350GB', 87, C.online, seg(u, tMem + 1.2, tMem + 2));
  A(seg(u, tCk - .6, tCk - .1), () => lbl('checkpoint size', 24, 306, C.muted, { s: 14 }));
  bar(312, '', '350GB', 300, C.loss, seg(u, tCk - 2, tCk - 1.2));
  bar(344, '', '35MB', 3, C.online, seg(u, tCk - .2, tCk + .6));
  A(seg(u, tQ - .3, tQ + .2), () => { box(24, 392, 468, 36, C.hl); lbl('quality: on par or better than full fine-tuning', 36, 416, C.hl, { s: 14, w: 600 }); });
  A(seg(u, t1 - 1.8, t1 - 1.2), () => lbl('WikiSQL accuracy, W_q and W_v', 24, 452, C.muted, { s: 13 }));
  bar(466, 'r = 1', '73.4', 4 * 73.4, C.online, seg(u, t1 - .2, t1 + .6));
  bar(506, 'r = 64', '73.5', 4 * 73.5, C.online, seg(u, t64 - .2, t64 + .6));
}

/* ---------- scenes ---------- */
const SC = [
  { id: 'paper', name: 'Paper', dur: 7, src: 'Front page', h: 'One paper, built piece by piece', b: 'Microsoft, 2021: adapt a huge model by training a tiny add-on.' },
  { id: 'problem', name: 'The problem', dur: 24, src: 'Abstract · introduction', h: 'One copy per task', b: 'Full fine-tuning copies all 175B weights for every task.' },
  { id: 'lowrank', name: 'Low rank', dur: 36, src: 'Our method', h: 'The change is low rank', b: 'W0 + BA with rank r far below d.' },
  { id: 'forward', name: 'Forward pass', dur: 32, src: 'Figure 1', legend: true, h: 'Frozen W0 plus trainable B A', b: 'A starts random, B starts at zero.' },
  { id: 'merge', name: 'Merge', dur: 30, src: 'Table 1 · inference', h: 'Merge for free inference', b: 'W = W0 + BA: no added latency, unlike adapters.' },
  { id: 'results', name: 'Results', dur: 32, src: 'Tables 5 and 6', h: 'What it saves', b: '10,000x fewer parameters, 3x less memory, 35MB checkpoints.' },
  { id: 'recap', name: 'Recap', dur: 20, src: 'Front page', legend: true, h: 'Freeze, add B A, merge', b: 'Batching mixed tasks is awkward once merged.' }
];
let TOTAL = 0; SC.forEach(s => { s.t0 = TOTAL; TOTAL += s.dur; });
function body(i, u) {
  const id = SC[i].id;
  if (id === 'paper') { const k = ease(seg(u, 0, 1.6)), s = lerp(.93, 1, k); paper({ x: 270 - 200 * s, y: 356 - 260 * s, s }, null, .9, Math.max(.001, u - 1.6)); }
  else if (id === 'problem') sProblem(u);
  else if (id === 'lowrank') sLow(u);
  else if (id === 'forward') sFwd(u);
  else if (id === 'merge') sMerge(u);
  else if (id === 'results') sRes(u);
  else if (id === 'recap') {
    const d = SC[i].dur, k = seg(u, d - 3.4, d - 2.4), tR = at('recap', 'caveats', d - 6);
    A(1 - k, () => sFwd(60)); A(k, () => paper(viewFor(null, 0), null, .9, 9));
    A(seg(u, tR - .3, tR + .2), () => { rr(40, 484, 460, 92, 12); ctx.fillStyle = C.stage_2; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke(); lbl('freeze W0, train a small B · A beside it', 56, 510, C.ink, { s: 15 }); lbl('merge after training: no extra latency', 56, 536, C.offline, { s: 15 }); lbl('mixed-task batches are awkward once merged', 56, 560, C.loss, { s: 14 }); });
  }
}
function header(i) {
  const s = SC[i];
  T('LoRA', 24, 50, { f: F.d, w: 700, s: 28 }); T('Microsoft · 2021', 24, 72, { f: F.m, s: 13, c: C.muted });
  T('in the paper', 474, 42, { a: 'right', f: F.m, s: 13, c: C.muted }); T(s.src, 474, 62, { a: 'right', s: 15, w: 500 });
  rr(484, 22, 36, 47, 2); ctx.fillStyle = ca(C.paper, .92); ctx.fill();
  ctx.fillStyle = ca(C.paper_ink, .7); ctx.fillRect(487, 26, 22, 3);
  ctx.fillStyle = C.paper_bar; for (let y = 34; y < 64; y += 4) { ctx.fillRect(487, y, 14, 1.6); ctx.fillRect(504, y, 13, 1.6); }
  const r = REG[s.id]; if (r) { ctx.fillStyle = C.mark; ctx.fillRect(484 + r[0] * .09, 22 + r[1] * .09, r[2] * .09, Math.max(2.5, r[3] * .09)); }
}
