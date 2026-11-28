# Reel kit: narration per sentence -> exact sentence timing, pauses aligned to commas, words spread inside phrases -> reel-style captions
import subprocess, json, os, re, base64, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
import sys
# usage: python3 narrate.py <reel.html> <narration.json> <audio_dir>
# narration.json: {"scenes": {sceneId: "text with {shown|spoken} marks", ...}, "min": {sceneId: seconds, ...}}
HTML, NJ, OUTD = sys.argv[1], sys.argv[2], sys.argv[3]
NAR = json.load(open(NJ)); SAY = NAR['scenes']; MIN = NAR.get('min', {})
KD = os.path.expanduser('~/.cache/kokoro')
VOICE, SPEED, GAP, LEAD = 'am_michael', 1.12, 0.26, 0.15
k = Kokoro(KD + '/kokoro-v1.0.onnx', KD + '/voices-v1.0.bin'); os.makedirs(OUTD, exist_ok=True)
def toks(sent):  # -> [(shown, spoken)]
    out = []
    for m in re.finditer(r'\{([^|}]+)\|([^}]+)\}(\S*)|(\S+)', sent):
        if m.group(4): out.append((m.group(4), m.group(4)))
        else: out.append((m.group(1) + m.group(3), m.group(2) + m.group(3)))
    return out
def weight(sp):
    core = re.sub(r'[^\w ]', '', sp)
    return max(1.5, sum(4.5 if ch.isdigit() else (0.6 if ch == ' ' else 1) for ch in core))
def voiced(x, sr, win=0.01, thr=0.03):
    n = int(sr * win); e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)])
    return e > thr * e.max(), win
cues, durs, aud = {}, {}, {}
for sid, text in SAY.items():
    parts, words, off, sr = [], [], LEAD, 24000
    for sent in [x for x in re.split(r'(?<=[.?!])\s+(?![^{]*\})', text) if x.strip()]:
        tk = toks(sent.strip()); spoken = ' '.join(t[1] for t in tk)
        x, sr = k.create(spoken, voice=VOICE, speed=SPEED, lang='en-us')
        v, win = voiced(x, sr); idx = np.where(v)[0]; a, b = max(0, idx[0] * win - 0.03), min(len(x) / sr, (idx[-1] + 1) * win + 0.05)
        x = x[int(a * sr):int(b * sr)]; L = len(x) / sr
        # phrase boundaries: internal pauses matched to commas/colons
        v, win = voiced(x, sr); runs, st = [], None
        for i, on in enumerate(v):
            if not on and st is None: st = i
            if on and st is not None:
                if (i - st) * win >= 0.08 and st > 3: runs.append((st * win, i * win))
                st = None
        brk = [i for i, t in enumerate(tk[:-1]) if t[1][-1] in ',:;']
        wts = [weight(t[1]) for t in tk]; W = sum(wts)
        def split(use):
            segs, s0, w0 = [], 0.0, 0
            for bi, r in use: segs.append((w0, bi + 1, s0, r[0])); s0, w0 = r[1], bi + 1
            segs.append((w0, len(tk), s0, L)); return segs
        # each comma takes the pause closest to where it should fall; reject if any phrase ends up too fast or too slow
        use, last = [], 0.0
        for bi in brk:
            exp = L * sum(wts[:bi + 1]) / W
            cand = [r for r in runs if r[0] > last + 0.15 and abs((r[0] + r[1]) / 2 - exp) < 0.7]
            if cand: r = min(cand, key=lambda r: abs((r[0] + r[1]) / 2 - exp)); use.append((bi, r)); last = r[1]
        segs = split(use); avg = L / W
        if any(not (0.55 * avg < (tb - ta) / sum(wts[i0:i1]) < 1.8 * avg) for (i0, i1, ta, tb) in segs): segs = split([])
        for (i0, i1, ta, tb) in segs:
            ws = [weight(t[1]) for t in tk[i0:i1]]; tot = sum(ws); c = ta
            for t, w in zip(tk[i0:i1], ws):
                d = (tb - ta) * w / tot; words.append([t[0], round(off + c, 2), round(off + c + d, 2)]); c += d
        parts.append((off, x)); off += L + GAP
    total = off - GAP + 0.1; buf = np.zeros(int(total * sr) + 1, dtype=np.float32)
    for o, x in parts: buf[int(o * sr):int(o * sr) + len(x)] += x
    sf.write(f'{OUTD}/{sid}.wav', buf, sr)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{OUTD}/{sid}.wav', '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '44100', '-b:a', '64k', f'{OUTD}/{sid}.mp3'], check=True)
    # group words into short caption chunks
    ch, cur, n = [], [], 0
    for w in words:
        cur.append(w); n += len(w[0]) + 1
        if w[0][-1] in '.,:;?!' or n > 18 or len(cur) >= 4: ch.append(cur); cur, n = [], 0
    if cur: ch.append(cur)
    m = []
    for c in ch:  # no one-word orphans mid-sentence
        if m and len(c) == 1 and m[-1][-1][0][-1] not in '.,:;?!' and len(m[-1]) < 6: m[-1] += c
        else: m.append(c)
    ch = m
    cues[sid] = [[c[0][1], c[-1][2], [[re.sub(r'[.,:;]+$', '', w[0]), w[1], w[2]] for w in c]] for c in ch]
    durs[sid] = round(total, 2); aud[sid] = 'data:audio/mpeg;base64,' + base64.b64encode(open(f'{OUTD}/{sid}.mp3', 'rb').read()).decode()
json.dump({'durs': durs, 'cues': cues}, open(OUTD + '/meta.json', 'w')); print(durs)
p = HTML; h = open(p).read()
for sid in SAY:
    h, n = re.subn(r"(\{ id: '%s', name: '[^']+', dur: )[\d.]+" % sid, lambda m: m.group(1) + str(max(MIN.get(sid, 7), round(durs[sid] + 0.9, 1))), h); assert n == 1
h = re.sub(r'<script>window\.REEL_AUDIO = .*?</script>\n', '', h, flags=re.S)
i = h.index('<script>\n(() => {'); h = h[:i] + '<script>window.REEL_AUDIO = ' + json.dumps(aud) + '; window.REEL_CUES = ' + json.dumps(cues, ensure_ascii=False) + ';</script>\n' + h[i:]
open(p, 'w').write(h); print(re.findall(r"id: '(\w+)', name: '[^']+', dur: ([\d.]+)", h))
