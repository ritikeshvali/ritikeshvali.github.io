# usage: python3 export.py <reel.html> <audio_dir> <out.mp4> [cover.jpg] [cover_time_s]   (audio_dir has <sceneId>.mp3)
import asyncio, sys, os, json, subprocess, shutil
from playwright.async_api import async_playwright
SRC0, AUD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
COVER = sys.argv[4] if len(sys.argv) > 4 else None; COVER_T = float(sys.argv[5]) if len(sys.argv) > 5 else 3.0
# the artifact source has no <head>: add a charset and local web fonts, or text renders as mojibake in fallback fonts
FD = os.path.expanduser('~/.cache/reelfonts/node_modules/@fontsource')
links = ''.join(f'<link rel="stylesheet" href="file://{FD}/{fam}/{w}.css">' for fam, ws in [('ibm-plex-sans', (400, 500, 600)), ('ibm-plex-mono', (400, 500)), ('source-serif-4', (400, 600, 700))] for w in ws)
SRC = 'export_src.html'
open(SRC, 'w', encoding='utf-8').write('<!doctype html><html><head><meta charset="utf-8">' + links + '</head><body>' + open(SRC0, encoding='utf-8').read() + '</body></html>')
FONTS = """async()=>{const tx='DQNaεγθ←′²−·×Q̂';for(const f of ['400 16px "IBM Plex Sans"','500 16px "IBM Plex Sans"','600 16px "IBM Plex Sans"','400 12px "IBM Plex Mono"','500 12px "IBM Plex Mono"','400 12px "Source Serif 4"','600 24px "Source Serif 4"','700 28px "Source Serif 4"'])await document.fonts.load(f,tx);await document.fonts.ready;return document.fonts.check('600 24px "Source Serif 4"')&&document.fonts.check('400 12px "IBM Plex Mono"')}"""
FPS, WORKERS, FR = 30, 4, 'frames'
CSS = "body{padding:0!important;margin:0!important;background:#101624!important}.wrap{max-width:none!important;gap:0!important}header,.transport,.scenes,details,.about{display:none!important}canvas{width:540px!important;border:0!important;border-radius:0!important}"
async def work(b, k, frames):
    pg = await b.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=2)
    await pg.goto('file://' + os.path.abspath(SRC)); await pg.add_style_tag(content=CSS); ok = await pg.evaluate(FONTS); assert ok, 'fonts missing'; await pg.wait_for_timeout(800)
    cv = pg.locator('#stage')
    for f in frames[k::WORKERS]:
        await pg.evaluate("t=>window.__reel.render(t)", f / FPS)
        await cv.screenshot(path=f'{FR}/{f:05d}.jpg', type='jpeg', quality=93)
    await pg.close()
async def main():
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(); await pg.goto('file://' + os.path.abspath(SRC))
        meta = await pg.evaluate("()=>({total:__reel.total,scenes:__reel.scenes})"); await pg.close()
        n = int(meta['total'] * FPS)
        await asyncio.gather(*[work(b, k, list(range(n))) for k in range(WORKERS)])
        if COVER:
            pg = await b.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=2)
            await pg.goto('file://' + os.path.abspath(SRC)); await pg.add_style_tag(content=CSS); assert await pg.evaluate(FONTS)
            await pg.evaluate('t=>window.__reel.render(t)', COVER_T)
            await pg.locator('#stage').screenshot(path=COVER, type='jpeg', quality=92); await pg.close()
        await b.close()
    ins, filt = [], []
    for i, s in enumerate(meta['scenes']):
        ins += ['-i', f"{AUD}/{s['id']}.mp3"]; filt.append(f"[{i+1}:a]adelay={int(s['t0']*1000)}:all=1[a{i}]")
    mix = ';'.join(filt) + ';' + ''.join(f'[a{i}]' for i in range(len(filt))) + f"amix=inputs={len(filt)}:normalize=0[a]"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{FR}/%05d.jpg', *ins, '-filter_complex', mix,
                    '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k',
                    '-t', f"{meta['total']:.2f}", '-movflags', '+faststart', OUT], check=True)
    print('wrote', OUT, n, 'frames')
asyncio.run(main())
