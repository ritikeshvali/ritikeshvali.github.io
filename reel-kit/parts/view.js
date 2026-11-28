function viewFor(reg, k) {
  const s1 = reg ? Math.min(470 / reg[2], 400 / reg[3], 3.4) : 1;
  const s = Math.exp(Math.log(s1) * k), cx = lerp(200, reg ? reg[0] + reg[2] / 2 : 200, k), cy = lerp(260, reg ? reg[1] + reg[3] / 2 : 260, k);
  return { x: 270 - cx * s, y: 356 - cy * s, s };
}
