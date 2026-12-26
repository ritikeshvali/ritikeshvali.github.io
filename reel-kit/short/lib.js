/* Shared drawing library for 30 s paper reels. Do not edit per paper.
   Globals from render.py: META (script.json), TIME (timing.json). The paper's scenes.js defines SCENES = {id(x, u, p) {...}}.
   x = seconds since the reel started, u = seconds since this scene started, p = page pop 0..1 (hook only). */
const cv = document.getElementById('c'), ctx = cv.getContext('2d'); cv.width = 1080; cv.height = 1920;
const C = { bg: '#101624', p: '#19213a', ln: '#2e3956', ink: '#e9edf5', mu: '#9aa6bf', hl: '#f6c744', am: '#f0a63a', cy: '#4cc4dc', vi: '#b59af2', co: '#f2766b', gr: '#7fcf9a', dk: '#1b2130', sl: '#46527a' };
const S = '"IBM Plex Sans"', M = '"IBM Plex Mono"', D = '"Source Serif 4"', CX = 270, MX = 245;
/* maths: clamp, mix, progress, ease out, ease in-out, pop, stable random, colour with alpha */
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lp = (a, b, k) => a + (b - a) * k, sg = (x, a, d) => cl((x - a) / d);
const eo = x => 1 - Math.pow(1 - cl(x), 3), io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }, bk = x => { x = cl(x); const c = 1.4; return Math.max(0, 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)) };
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) };
const ca = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})` };
/* drawing: A = with opacity, X = move/scale/rotate, R = rounded box, T = text */
let LOG = null, GROUP = 'scene';
function A(a, f) { if (a <= .004) return; ctx.save(); ctx.globalAlpha *= cl(a); f(); ctx.restore() }
function X(x, y, s, f, r = 0) { if (s <= .002) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (r) ctx.rotate(r); f(); ctx.restore() }
function R(x, y, w, h, r, fill, st, lw = 2) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill() } if (st) { ctx.strokeStyle = st; ctx.lineWidth = lw; ctx.stroke() } }
function T(s, x, y, o = {}) {
  s = String(s); const sz = o.s || 20; ctx.font = `${o.w || 600} ${sz}px ${o.f || S}`; ctx.fillStyle = o.c || C.ink; ctx.textAlign = o.a || 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
  if (LOG && ctx.globalAlpha > .45 && s.trim()) { const w = ctx.measureText(s).width, x0 = o.a === 'left' ? x : o.a === 'right' ? x - w : x - w / 2, m = ctx.getTransform(), P = [[x0, y - sz * .72], [x0 + w, y - sz * .72], [x0, y + sz * .06], [x0 + w, y + sz * .06]].map(([a, b]) => [(m.a * a + m.c * b + m.e) / 2, (m.b * a + m.d * b + m.f) / 2]); LOG.push({ s, g: GROUP, sz: sz * Math.hypot(m.a, m.b) / 2, x0: Math.min(...P.map(q => q[0])), x1: Math.max(...P.map(q => q[0])), y0: Math.min(...P.map(q => q[1])), y1: Math.max(...P.map(q => q[1])) }) }
}
function tw(s, sz, w = 600, f = S) { ctx.font = `${w} ${sz}px ${f}`; return ctx.measureText(s).width }
function fit(s, max, sz, w = 600, f = S) { while (sz > 12 && tw(s, sz, w, f) > max) sz -= .5; return sz }
/* word timing: at('scene', 'word', n) = when the n-th (0-based) time that shown word is spoken in that scene */
const key = s => s.toLowerCase().replace(/[^a-z0-9.%-]/g, '').replace(/\.+$/, '');
function at(id, word, n = 0) { const sc = TIME.scenes.find(q => q.id === id); if (!sc) throw Error('no scene ' + id); let k = 0; for (const q of sc.words) if (key(q[0]) === word && k++ === n) return q[1]; throw Error(`no word "${word}" #${n} in scene ${id}: ` + sc.words.map(q => key(q[0])).join(' ')) }
/* ready-made pieces */
function head(s, u, c, y = 160, sz = 36) { const k = eo((u + .1) / .28); A(k, () => T(s, CX, y + (1 - k) * 14, { s: fit(s, 452, sz), c: c || C.ink })) }          /* scene title */
function mark(s, x, y, sz = 40) { const m = tw(s, sz); R(x - m / 2 - 14, y - sz * 1.02, m + 28, sz * 1.36, 12, C.hl); T(s, x, y, { s: sz, c: C.dk }) }              /* gold highlighted text */
function note(s, x, t0, c, y = 566) { A(eo((x - t0) / .3), () => T(s, MX, y, { s: fit(s, 392, 29), c: c || C.hl })) }                                          /* one-line takeaway under the visual */
function tile(x, y, w, h, s, c, o = {}) { R(x - w / 2, y - h / 2, w, h, 14, o.solid ? c : ca(c, .22), c, 3); T(s, x, y + (o.s || 24) * .36, { s: o.s || 24, c: o.solid ? C.dk : C.ink, f: o.f, w: o.w }) }
function arrow(x1, y1, x2, y2, k = 1, c = C.ink, lw = 4) { if (k <= .02) return; const ex = lp(x1, x2, k), ey = lp(y1, y2, k), a = Math.atan2(y2 - y1, x2 - x1); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex - 8 * Math.cos(a), ey - 8 * Math.sin(a)); ctx.stroke(); X(ex, ey, 1, () => { ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-11, -8); ctx.lineTo(-11, 8); ctx.fill() }, a) }
/* rows: [label, value, colour, time it appears, shown text, small note] */
function bars(x, rows, o = {}) { const y0 = o.y || 300, st = o.step || 92, mx = o.max || Math.max(...rows.map(r => r[1])), W = o.w || 270; rows.forEach(([n, v, c, t0, s, sub], i) => { const y = y0 + i * st, k = eo((x - t0) / .6), a = eo((x - t0) / .25); A(a, () => { T(n, 48, y, { a: 'left', s: 25 }); if (sub) T(sub, 48 + tw(n, 25) + 12, y, { a: 'left', s: 18, w: 400, c: C.mu }); R(48, y + 12, Math.max(6, v / mx * W * k), 42, 6, c); T(s, 62 + v / mx * W * k, y + 45, { a: 'left', s: 36, f: D, w: 700, c }) }) }) }
/* n squares, ok of them good, the rest turn coral from time t1 */
function squares(x, n, ok, t0, t1, o = {}) { const cols = o.cols || 12, g = o.g || 30; for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols), good = i < ok, f = good ? 0 : eo((x - t1 + .05 - (i - ok) * .006) / .2); A(eo((x - t0 - .05 - (c + r) * .012) / .25), () => R(CX - cols * g / 2 + c * g, (o.y || 206) + r * g, g - 5, g - 5, 5, good ? C.vi : f > .5 ? C.co : C.p, good || f > .5 ? null : C.ln, 1.5)) } }
/* the paper's front page, drawn from script.json */
function wrap(s, sz, max, w, f) { const L = ['']; for (const q of s.split(' ')) { const c = (L.at(-1) + ' ' + q).trim(); if (tw(c, sz, w, f) > max && L.at(-1)) L.push(q); else L[L.length - 1] = c } return L }
function page() { GROUP = 'page'; let sz = 25, L; do { sz -= .5; L = wrap(META.title, sz, 306, 700, D) } while (L.length > (sz > 20 ? 2 : 3)); const yr = META.cite.match(/\d{4}$/)[0], who = META.cite.replace(/,?\s*\d{4}$/, '');
  R(-172, -106, 344, 214, 6, '#eef0f4'); T(META.arxiv, -152, -80, { a: 'left', s: 14, f: M, w: 400, c: C.dk }); T(yr, 152, -80, { a: 'right', s: 14, f: M, w: 500, c: C.dk }); ctx.fillStyle = '#c2c7d2'; ctx.fillRect(-152, -68, 304, 1.5);
  const y0 = -20 - (L.length - 1) * sz * .6; L.forEach((q, i) => T(q, 0, y0 + i * sz * 1.22, { s: sz, f: D, w: 700, c: C.dk })); const ws = fit(who, 280, 19), m = tw(who, ws); R(-m / 2 - 12, 26, m + 24, 30, 6, C.hl); T(who, 0, 47.5, { s: ws, c: C.dk });
  ctx.fillStyle = '#c2c7d2'; [0, 1, 2].forEach(i => { ctx.fillRect(-152, 70 + i * 12, 142, 5); ctx.fillRect(10, 70 + i * 12, i === 2 ? 80 : 142, 5) }); GROUP = 'scene' }
/* runner */
const TOTAL = TIME.total, IDS = TIME.scenes.map(s => s.id), T0 = TIME.scenes.map((s, i) => i ? s.t0 - .12 : 0), tPaper = at('hook', 'paper') - .3;
function draw(i, x) { const id = IDS[i], u = x - T0[i];
  if (!i) { const p = x > tPaper ? bk((x - tPaper) / .45) : 0; SCENES.hook(x, u, p); META.headline.forEach((s, j) => { const y = 166 + j * 58, sz = Math.min(...META.headline.map(h => fit(h, 440, 44))); j === (META.gold ?? 1) ? mark(s, CX, y, sz) : T(s, CX, y, { s: sz }) }); if (p) X(238, META.page_y || 405, p * .92, page, -.03); T('Research paper · ' + META.cite, MX, 644, { s: fit('Research paper · ' + META.cite, 396, 21, 500), w: 500, c: C.mu }) }
  else { SCENES[id](x, u); if (id === 'end') { GROUP = 'cite'; A(eo((u - .2) / .3), () => { const L = wrap(META.title, 15, 396, 500, S); L.slice(0, 2).forEach((q, j) => T(q, MX, 622 - (Math.min(2, L.length) - 1 - j) * 19, { s: 15, w: 500, c: C.mu })); T(META.cite, MX, 645, { s: 19 }) }); GROUP = 'scene' } } }
function scene(x) { let i = 0; T0.forEach((s, k) => { if (x >= s) i = k }); const u = x - T0[i], k = i ? eo(u / .22) : 1; if (i && k < 1) { const l = LOG; LOG = null; A(1 - k, () => draw(i - 1, T0[i] - .001)); LOG = l } A(k, () => X(270, 370, lp(1.05, 1, k), () => { ctx.translate(-270, -370); draw(i, x) })); if (i > 0 && i < IDS.length - 1) { const s = `Paper: ${META.short} · ${META.cite}`; A(eo((x - T0[1]) / .4), () => T(s, MX, 642, { s: fit(s, 396, 20, 500), w: 500, c: C.mu })) } }
/* captions: 2 to 4 words at a time, current word on a gold pill */
const CH = []; for (const sc of TIME.scenes) { let c = [], n = 0, st = CH.length; for (const q of sc.words) { c.push(q); n += q[0].length + 1; if (/[.,?!:]$/.test(q[0]) || c.length >= 4 || n > 17) { if (c.length === 1 && CH.length > st && !/[.,?!:]$/.test(CH.at(-1).at(-1)[0])) CH.at(-1).push(...c); else CH.push(c); c = []; n = 0 } } if (c.length) CH.push(c) }
function caps(x) { GROUP = 'cap'; let c = CH[0], ci = 0; CH.forEach((q, i) => { if (i && x >= q[0][1] - .05) { c = q; ci = i } }); ctx.font = `600 36px ${S}`; const gap = ctx.measureText(' ').width + 3, L = [[]]; let lw = 0, act = c[0]; for (const q of c) { const s = q[0].replace(/[.,:]$/, ''), m = ctx.measureText(s).width; if (lw + m > 370 && L.at(-1).length) { L.push([]); lw = 0 } L.at(-1).push([q, s, m]); lw += m + gap; if (q[1] <= x + .03) act = q }
  let y = 708; A(.3 + .7 * (ci ? eo((x - c[0][1] + .05) / .12) : 1), () => { for (const l of L) { let px = MX - (l.reduce((a, b) => a + b[2], 0) + gap * (l.length - 1)) / 2; for (const [q, s, m] of l) { if (q === act) R(px - 8, y - 36, m + 16, 49, 10, C.hl); T(s, px, y, { a: 'left', s: 36, c: q === act ? C.dk : C.ink }); px += m + gap } y += 52 } }); GROUP = 'scene' }
window.render = (x, z) => { ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.globalAlpha = 1; const g = ctx.createRadialGradient(270, 360, 40, 270, 360, 520); g.addColorStop(0, '#1a2340'); g.addColorStop(1, C.bg); ctx.fillStyle = g; ctx.fillRect(0, 0, 540, 960);
  const lo = sg(x, TOTAL - .3, .3); A(1 - lo, () => scene(x)); if (lo) A(lo, () => draw(0, 0)); caps(x);
  if (z) { ctx.fillStyle = 'rgba(255,0,0,.25)'; ctx.fillRect(0, 0, 40, 960); ctx.fillRect(500, 0, 40, 960); ctx.fillRect(0, 0, 540, 112); ctx.fillRect(452, 520, 88, 380); ctx.fillRect(0, 830, 540, 130) } };
/* text problems at time x: outside Instagram's safe area, overlapping, or too small */
window.lint = x => { LOG = []; render(x); const L = LOG, e = []; LOG = null; for (const q of L) { if (q.g === 'page') continue; if (q.x0 < 39 || q.x1 > 501 || q.y0 < 111 || q.y1 > 831 || (q.x1 > 453 && q.y1 > 520 && q.y0 < 900)) e.push(`"${q.s}" is outside the safe area (x ${q.x0 | 0}-${q.x1 | 0}, y ${q.y0 | 0}-${q.y1 | 0})`); if (q.sz < 13.9) e.push(`"${q.s}" is too small (${q.sz.toFixed(1)} px, minimum 14)`) }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.g === 'page' || b.g === 'page') continue; if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 3) e.push(`"${a.s}" overlaps "${b.s}"`) } return e };
