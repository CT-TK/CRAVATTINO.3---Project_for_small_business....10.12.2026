import sys, asyncio, hmac, hashlib, struct, time, base64, re
from playwright.async_api import async_playwright
BASE, OUT, PW = sys.argv[1], sys.argv[2], open('/tmp/pw.txt').read().strip()
A = BASE + '/manage-dev-console'
def totp(secret, step=None):
    key = base64.b32decode(secret + '=' * (-len(secret) % 8)); step = step or int(time.time() // 30)
    h = hmac.new(key, struct.pack('>Q', step), hashlib.sha1).digest(); o = h[-1] & 15
    return str((struct.unpack('>I', h[o:o+4])[0] & 0x7fffffff) % 1000000).zfill(6)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await (await b.new_context(viewport={'width': 1366, 'height': 900})).new_page()
        await pg.goto(A + '/login'); await pg.fill('[name=email]', 'owner@cravattino.test'); await pg.fill('[name=password]', PW); await pg.click('button')
        await pg.screenshot(path=f'{OUT}/a-mfa-setup.png')
        secret = re.sub(r'\s', '', await pg.locator('code.secret').inner_text())
        await pg.fill('[name=code]', totp(secret)); await pg.click('form.a-form button')
        await pg.click('a.a-btn')
        NEW = 'Tailored-Silk-Navy-2026'
        await pg.fill('[name=current]', PW); await pg.fill('[name=password]', NEW); await pg.fill('[name=password2]', NEW); await pg.click('form.a-form button')
        for path, name in [('/', 'dashboard'), ('/inquiries/1', 'inquiry'), ('/products/1', 'product'), ('/quotations', 'quotations')]:
            await pg.goto(A + path); await pg.screenshot(path=f'{OUT}/a-{name}.png', full_page=True)
        await b.close()
asyncio.run(main())
