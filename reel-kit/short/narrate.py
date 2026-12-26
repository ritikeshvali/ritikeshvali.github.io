#!/usr/bin/env python3
"""usage: python3 narrate.py <paper_dir>
Reads <paper_dir>/script.json, checks the format, records the voice, writes voice.wav + timing.json."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
D = os.path.abspath(sys.argv[1]); J = json.load(open(f'{D}/script.json'))
VOICE, SPEED, TEMPO, PAUSE, GAP, LEAD, TAIL, SR = 'af_heart', 1.12, 1.1, .26, .2, .1, .75, 24000
SC = J['scenes']

def toks(text):
    """{shown|spoken} -> [(shown, spoken)]"""
    out = []
    for m in re.finditer(r'\{([^|}]+)\|([^}]+)\}(\S*)|(\S+)', text):
        out.append((m[4], m[4]) if m[4] else (m[1] + m[3], m[2] + m[3]))
    return out

# ---------- format rules (fail loudly) ----------
full = ' '.join(s['say'] for s in SC); low = full.lower(); shown = [t[0] for s in SC for t in toks(s['say'])]
err = []
for k in ('name', 'title', 'short', 'cite', 'arxiv', 'headline'):
    if not J.get(k): err.append(f'script.json needs "{k}"')
if not 5 <= len(SC) <= 7: err.append('use 5 to 7 scenes')
if SC[0]['id'] != 'hook' or SC[-1]['id'] != 'end': err.append("first scene id must be 'hook', last must be 'end'")
if 'paper' not in SC[0]['say'].lower(): err.append('the hook must say "paper" (e.g. "This paper from NVIDIA ...")')
if not 70 <= len(shown) <= 120: err.append(f"{len(shown)} words; keep it between 70 and 120")
if len(J.get('headline', [])) != 3 or any(len(h) > 21 for h in J.get('headline', [])): err.append('headline must be 3 lines, each 21 characters or less')
if not re.search(r'(19|20)\d\d$', J.get('cite', '')): err.append('cite must end with the year, e.g. "NVIDIA, 2026" or "Zhang et al., 2024"')
for bad in ('one paper, built', 'recap', 'next post', 'link in bio', 'follow', 'subscribe', 'swipe', 'carousel', 'game changer', 'game-changer', 'revolution', 'mind-blowing', 'insane', 'stay tuned', 'in this video', 'in this reel', '\u2014'):
    if bad in low: err.append(f'remove "{bad}"')
if err: sys.exit('FORMAT CHECK FAILED:\n- ' + '\n- '.join(err))

def level(x, win=.01):
    n = int(win * SR); return np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n), n)])

def tighten(x):
    q = level(x) < .012; n = int(.01 * SR); out = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        seg = x[i * n:j * n]
        if q[i] and (j - i) * .01 > PAUSE: h = int(PAUSE / 2 * SR); seg = np.concatenate([seg[:h], seg[-h:]])
        out.append(seg); i = j
    return np.concatenate(out)

def weight(sp):
    c = re.sub(r"[^\w ]", '', sp).lower()
    return max(1.6, sum(4.5 if ch.isdigit() else .6 if ch == ' ' else 1 for ch in c)) + .8

def align(x, tk):
    """Match punctuation to real pauses (dynamic programming), then spread words by length in between."""
    L = len(x) / SR; q = level(x) < .02; runs = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        if q[i] and (j - i) * .01 >= .05 and i > 5 and j < len(q) - 3: runs.append((i * .01, j * .01))
        i = j
    wt = [weight(t[1]) for t in tk]; cum = np.concatenate([[0], np.cumsum(wt)])
    B = [(i + 1, 1.2 if t[1][-1] in '.?!' else .12) for i, t in enumerate(tk[:-1]) if t[1][-1] in '.?!,:;']
    rate = (L - sum(b - a for a, b in runs if b - a > .12)) / cum[-1]
    def cost(w0, w1, t0, t1):
        e = (cum[w1] - cum[w0]) * rate; return ((t1 - t0 - e) / max(.35, e)) ** 2 * min(1.5, e) * 2
    best = {(0, 0.0): (0, [])}
    for wi, skip in B:
        nb = {}
        for (w0, t0), (c, path) in best.items():
            k = (w0, t0); v = (c + skip, path)
            if k not in nb or v[0] < nb[k][0]: nb[k] = v
            for a, b in runs:
                if a > t0 + .08:
                    v = (c + cost(w0, wi, t0, a), path + [(wi, a, b)]); k = (wi, b)
                    if k not in nb or v[0] < nb[k][0]: nb[k] = v
        best = nb
    c, path = min(((c + cost(w0, len(tk), t0, L - .05), p) for (w0, t0), (c, p) in best.items()), key=lambda z: z[0])
    out = []; w0 = 0; t0 = 0.0
    for wi, a, b in path + [(len(tk), L - .03, L)]:
        tot = cum[wi] - cum[w0]; c = t0
        for i in range(w0, wi): d = (a - t0) * wt[i] / tot; out.append([tk[i][0], c, c + d]); c += d
        w0, t0 = wi, b
    return out

from kokoro_onnx import Kokoro
KD = os.path.expanduser('~/.cache/kokoro'); K = Kokoro(KD + '/kokoro-v1.0.onnx', KD + '/voices-v1.0.bin')
buf = [np.zeros(int(LEAD * SR), np.float32)]; t = LEAD; scenes = []
for s in SC:
    tk = toks(s['say']); x, sr = K.create(' '.join(p for _, p in tk), voice=VOICE, speed=SPEED, lang='en-us'); assert sr == SR
    e = np.where(np.abs(x) > .02)[0]; x = tighten(x[max(0, e[0] - 480):e[-1] + 1900]); x = (x * (.09 / np.sqrt((x[np.abs(x) > .02] ** 2).mean()))).astype(np.float32)
    scenes.append({'id': s['id'], 't0': round(t / TEMPO, 3), 'words': [[w, round((t + a) / TEMPO, 3), round((t + b) / TEMPO, 3)] for w, a, b in align(x, tk)]})
    buf += [x, np.zeros(int(GAP * SR), np.float32)]; t += len(x) / SR + GAP
sf.write(f'{D}/raw.wav', np.concatenate(buf), SR)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{D}/raw.wav', '-af', f'atempo={TEMPO},loudnorm=I=-15:TP=-1.5', '-ar', '48000', f'{D}/voice.wav'], check=True); os.remove(f'{D}/raw.wav')
total = round((t - GAP) / TEMPO + TAIL, 2)
json.dump({'scenes': scenes, 'total': total}, open(f'{D}/timing.json', 'w'), indent=0)
for s in scenes: print(f"{s['id']:8s} {s['t0']:6.2f}  " + ' '.join(f'{w}@{a:.1f}' for w, a, _ in s['words']))
print('total', total, 's,', len(shown), 'words')
if total > 38: sys.exit('TOO LONG: over 38 s. Cut words and run again.')
