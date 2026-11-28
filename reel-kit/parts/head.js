/* ---------- cue-synced timing: when a word is spoken, in scene-body time ---------- */
const CW = {};
Object.keys(window.REEL_CUES || {}).forEach(id => {
  CW[id] = [];
  window.REEL_CUES[id].forEach(c => c[2].forEach(w => CW[id].push([w[0].toLowerCase().replace(/[^a-z0-9.%+−-]/g, ''), w[1]])));
});
function at(id, word, def, n = 0) {
  const L = CW[id]; if (!L) return def;
  let k = 0;
  for (const [w, s] of L) if (w === word) { if (k === n) return s - (REG[id] ? OP : 0); k++; }
  return def;
}

