function bars(x, y, w, n, seed) {
  ctx.fillStyle = C.paper_bar;
  for (let j = 0; j < n; j++) ctx.fillRect(x, y + j * 5, j === n - 1 ? w * (.35 + .4 * rnd(seed + j)) : w * (.9 + .1 * rnd(seed + j * 3)), 2.2);
}
function chip(r, s) { ctx.fillStyle = ca(C.hl, .6); ctx.fillRect(r[0], r[1], r[2], r[3]); T(s, r[0] + 3, r[1] + r[3] - 4.2, { f: F.d, s: 6.2, w: 600, c: C.paper_ink }); }
function ring(r, a) { A(a, () => { ctx.strokeStyle = C.mark; ctx.lineWidth = 1.3; rr(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6, 2.5); ctx.stroke(); }); }
function mini(x, y, w, h, s, fill) { const ink = C.paper_ink; ctx.fillStyle = fill || C.paper; ctx.fillRect(x, y, w, h); ctx.strokeStyle = ink; ctx.lineWidth = .4; ctx.strokeRect(x, y, w, h); T(s, x + w / 2, y + h / 2 + 1.6, { a: 'center', f: F.d, s: 4.6, c: ink }); }
