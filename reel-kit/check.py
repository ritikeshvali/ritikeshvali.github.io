# usage: python3 check.py <reel.html> <grid.png> <scene.frac,...> [zones]
#   e.g. 0.5,1.7,2.6 = scene 0 at 50%, scene 1 at 70%... ; 'zones' paints Instagram UI zones red
import asyncio, os, sys
from playwright.async_api import async_playwright
SRC0=sys.argv[1]; OUT=sys.argv[2]; fracs=[float(x) for x in sys.argv[3].split(',')]; ZONES=len(sys.argv)>4
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'export.py')).read().split("async def work")[0].replace("SRC0, AUD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]","pass"))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':540,'height':960}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+os.path.abspath(SRC)); await pg.add_style_tag(content=CSS); assert await pg.evaluate(FONTS)
        m=await pg.evaluate("()=>__reel.scenes")
        ts=[]
        for f in fracs:
            k=int(f); fr=f-k; s=m[k]; ts.append(s['t0']+fr*s['dur'])
        for j,t in enumerate(ts):
            await pg.evaluate("t=>__reel.render(t)",t)
            if ZONES: await pg.evaluate("""()=>{const c=document.getElementById('stage'),x=c.getContext('2d');const k=c.width/540;x.setTransform(k,0,0,k,0,0);x.fillStyle='rgba(255,0,0,.28)';x.fillRect(0,0,40,960);x.fillRect(500,0,40,960);x.fillRect(0,0,540,112);x.fillRect(452,520,88,380);x.fillRect(0,830,540,130);}""")
            await pg.locator('#stage').screenshot(path=f'ck{j}.png')
        print(errs); await b.close()
        from PIL import Image
        ims=[Image.open(f'ck{j}.png').resize((270,480)) for j in range(len(ts))]
        cols=min(8,len(ims)); rows=(len(ims)+cols-1)//cols
        M=Image.new('RGB',(270*cols,480*rows),'#888')
        for i,im in enumerate(ims): M.paste(im,((i%cols)*270,(i//cols)*480))
        M.save(OUT)
asyncio.run(main())
