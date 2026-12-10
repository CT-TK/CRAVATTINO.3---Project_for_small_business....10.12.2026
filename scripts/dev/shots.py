import sys, asyncio
from playwright.async_api import async_playwright
BASE = sys.argv[1]; OUT = sys.argv[2]; pages = sys.argv[3].split(',')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for vp, w, h in [('d', 1366, 900), ('m', 390, 844)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg = await ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for path in pages:
                await pg.goto(BASE + path, wait_until='networkidle')
                await pg.evaluate('async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}window.scrollTo(0,0)}')
                await pg.wait_for_timeout(400)
                name = path.strip('/').replace('/', '_').replace('?','_') or 'home'
                await pg.screenshot(path=f'{OUT}/{vp}-{name}.png', full_page=(vp=='d'))
            print(vp, 'console:', errs[:8])
            await ctx.close()
        await b.close()
asyncio.run(main())
