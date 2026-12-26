#!/usr/bin/env python3
"""usage: python3 render.py <paper_dir> check   -> check.jpg (frame grid, unsafe zones in red) and a list of text problems
       python3 render.py <paper_dir> film    -> <name>.mp4 and <name>-cover.jpg (refuses if check finds problems)"""
import asyncio, base64, json, os, subprocess, sys
from playwright.async_api import async_playwright
KIT = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(sys.argv[1]); MODE = sys.argv[2]; os.chdir(D)
J = json.load(open('script.json')); TM = json.load(open('timing.json')); N = J['name']; FPS = 30
FD = os.path.expanduser('~/.cache/reelfonts/node_modules/@fontsource')
FONTS = [('ibm-plex-sans', (400, 500, 600)), ('ibm-plex-mono', (400, 500)), ('source-serif-4', (400, 700))]
links = ''.join(f'<link rel=stylesheet href="file://{FD}/{f}/{w}.css">' for f, ws in FONTS for w in ws)
open('reel.html', 'w').write(f'<!doctype html><meta charset=utf-8>{links}<body style="margin:0"><canvas id=c></canvas><script>const META={json.dumps(J)},TIME={json.dumps(TM)};\n{open(KIT + "/lib.js").read()}\n{open("scenes.js").read()}</script>')
GET = '([t,z])=>{render(t,z);return cv.toDataURL("image/jpeg",.94).slice(23)}'
async def page(b):
    p = await b.new_page(); bad = []; p.on('pageerror', lambda e: bad.append(str(e))); await p.goto('file://' + D + '/reel.html')
    ok = await p.evaluate('''async()=>{const l=['400 18px "IBM Plex Sans"','500 18px "IBM Plex Sans"','600 18px "IBM Plex Sans"','400 18px "IBM Plex Mono"','500 18px "IBM Plex Mono"','400 18px "Source Serif 4"','700 18px "Source Serif 4"'];for(const f of l)await document.fonts.load(f,'aA0');return l.filter(f=>!document.fonts.check(f,'aA0'))}''')
    if bad: sys.exit('SCRIPT ERROR in scenes.js: ' + bad[0])
    if ok: sys.exit(f'fonts missing: {ok}. Run bash ~/reel-kit/setup.sh')
    return p
async def main():
    async with async_playwright() as pw:
        kw = {'executable_path': '/usr/bin/google-chrome'} if os.path.exists('/usr/bin/google-chrome') else {}
        b = await pw.chromium.launch(args=['--no-sandbox'], **kw); p = await page(b); tot = TM['total']; probs = {}
        ids = await p.evaluate('IDS'); t0 = await p.evaluate('T0'); ends = t0[1:] + [tot - .35]
        for i in range(int(tot * 5)):
            x = i / 5
            if any(0 <= x - s < .5 for s in t0[1:]) or x > tot - .35: continue        # skip cross-fades
            for e in set(await p.evaluate('x=>lint(x)', x)): probs.setdefault(e, []).append(x)
        probs = {e: v[0] for e, v in probs.items() if len(v) >= 3}                      # on screen for 0.6 s or more, not mid-animation
        for e, x in list(probs.items())[:25]: print(f'PROBLEM at {x:.1f}s: {e}')
        if MODE == 'check':
            ts = [a + (c - a) * f for a, c in zip(t0, ends) for f in (.12, .4, .68, .96)]; os.makedirs('g', exist_ok=True)
            for f in os.listdir('g'): os.remove('g/' + f)
            for i, t in enumerate(ts): open(f'g/{i:02d}.jpg', 'wb').write(base64.b64decode(await p.evaluate(GET, [t, True])))
            subprocess.run(f'ffmpeg -y -loglevel error -i g/%02d.jpg -frames:v 1 -vf "scale=300:-1,tile=8x{-(-len(ts) // 8)}:padding=4" check.jpg', shell=True, check=True)
            print('wrote check.jpg: 4 frames per scene, in order', ids); print('CHECK FAILED' if probs else 'CHECK OK')
        else:
            if probs: sys.exit('Not filming: fix the problems above first.')
            n = int(tot * FPS); K = min(3, os.cpu_count() or 2); sz = n // K + 1
            open(f'{N}-cover.jpg', 'wb').write(base64.b64decode(await p.evaluate(GET, [J.get('cover_t', .8), False]))); await p.close()
            async def part(k):
                q = await page(b); f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-profile:v', 'main', '-level', '4.0', '-crf', '18', '-preset', 'veryfast', '-threads', '2', f'part{k}.mp4'], stdin=subprocess.PIPE)
                for i in range(k * sz, min(n, (k + 1) * sz)): f.stdin.write(base64.b64decode(await q.evaluate(GET, [i / FPS, False])))
                f.stdin.close()
                if f.wait(): sys.exit('ffmpeg failed')
            await asyncio.gather(*[part(k) for k in range(K)])
            open('parts.txt', 'w').write(''.join(f"file 'part{k}.mp4'\n" for k in range(K)))
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-i', 'parts.txt', '-i', 'voice.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-af', 'apad', '-t', f'{n / FPS:.3f}', '-movflags', '+faststart', f'{N}.mp4'], check=True)
            for k in range(K): os.remove(f'part{k}.mp4')
            os.remove('parts.txt')
            open('caption.txt', 'w').write(f'{J["short"]} paper explainer\nPaper: "{J["title"]}", {J["cite"]}\n')
            print(f'wrote {N}.mp4 ({n / FPS:.1f} s), {N}-cover.jpg, caption.txt')
        await b.close()
asyncio.run(main())
