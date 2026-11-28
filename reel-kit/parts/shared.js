/* ---------- shared pieces ---------- */
function lbl(s, x, y, c, o = {}) { T(s, x, y, Object.assign({ f: F.m, s: 14, c: c || C.muted, w: 500 }, o)); }
function box2(b, col, label, o = {}) {
  rr(b[0], b[1], b[2], b[3], 10); ctx.fillStyle = o.fill || C.stage_2; ctx.fill();
  ctx.lineWidth = o.lw || 1.6; ctx.strokeStyle = col; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(); ctx.setLineDash([]);
  if (label) T(label, b[0] + 2, b[1] - 9, { f: F.m, s: 14, c: col, w: 500 });
}
