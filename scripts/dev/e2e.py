import sys, asyncio, re
from playwright.async_api import async_playwright, expect
BASE, OUT = sys.argv[1], sys.argv[2]
LOGO = 'test/fixtures/logo-transparent.png'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for vp, w, h in [('d', 1366, 900), ('m', 390, 844)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.goto(BASE + '/customize')
            await pg.click('[data-type="shirt"]'); await pg.click('[data-goto="design"]')
            await pg.locator('[data-color-controls] .ctl').nth(0).locator('[data-hex="#123a5c"]').click()
            await pg.locator('[data-color-controls] .ctl').nth(1).locator('[data-hex="#ffffff"]').click()
            await pg.click('[data-goto="logo"]')
            await pg.set_input_files('[data-logo-input]', LOGO)
            await expect(pg.locator('[data-logo-loaded]')).to_be_visible(timeout=10000)
            assert await pg.locator('[data-preview] image').count() >= 1, 'logo not in preview'
            await pg.screenshot(path=f'{OUT}/{vp}-studio-logo.png', full_page=False)
            await pg.click('[data-placements] button:has-text("Sleeve")')
            await pg.click('[data-placements] button:has-text("Left chest")')
            await pg.fill('[data-logo-scale]', '70'); await pg.locator('[data-logo-scale]').dispatch_event('input')
            await pg.click('[data-views] button:has-text("Logo close-up")')
            await pg.screenshot(path=f'{OUT}/{vp}-studio-closeup.png')
            await pg.click('[data-goto="review"]'); await pg.fill('[data-qty]', '40'); await pg.fill('[data-item-notes]', 'Pantone 541 C')
            await pg.screenshot(path=f'{OUT}/{vp}-studio-review.png')
            await pg.click('[data-add-collection]')
            await pg.click('[data-new-design]'); await pg.click('[data-type="necktie"]'); await pg.click('[data-goto="design"]')
            await pg.click('button.pattern-btn[title="Regimental stripe"]')
            await pg.click('[data-goto="logo"]'); await pg.click('[data-placements] button:has-text("Repeated logo pattern")')
            await pg.click('[data-goto="review"]'); await pg.fill('[data-qty]', '40'); await pg.click('[data-add-collection]')
            await pg.click('[data-new-design]'); await pg.click('[data-type="belt"]'); await pg.click('[data-goto="design"]')
            await pg.click('[data-variant-controls] button:has-text("Plate buckle")'); await pg.click('[data-goto="logo"]'); await pg.click('[data-placements] button:has-text("Logo plate")')
            await pg.click('[data-goto="review"]'); await pg.fill('[data-qty]', '40'); await pg.click('[data-add-collection]')
            assert await pg.locator('.coll-item').count() == 3
            await pg.click('.studio-send [data-submit]')
            assert await pg.locator('.studio-send .field-error[data-for="phone"]').inner_text() != ''
            await pg.fill('#s-first', 'Rami'); await pg.fill('#s-last', 'Haddad'); await pg.fill('#s-phone', '+961 3 123 456'); await pg.fill('#s-email', f'rami.{vp}@example.com')
            await pg.fill('#s-company', 'Grand Hotel Beirut'); await pg.check('.studio-send [name=consent]')
            await pg.screenshot(path=f'{OUT}/{vp}-studio-collection.png', full_page=(vp=='d'))
            await pg.wait_for_timeout(2600)
            await pg.click('.studio-send [data-submit]')
            await pg.wait_for_timeout(4000)
            print('status:', await pg.locator('.studio-send .form-status').inner_text())
            await expect(pg.locator('[data-confirm]')).to_be_visible(timeout=20000)
            ref = await pg.locator('[data-ref]').inner_text(); print(vp, 'studio reference', ref)
            await pg.screenshot(path=f'{OUT}/{vp}-studio-confirm.png')
            await pg.goto(BASE + '/p/full-grain-leather-dress-belt'); await pg.fill('#pdp-qty', '25'); await pg.click('[data-add-form] button[type=submit]')
            await pg.goto(BASE + '/c/neckwear?colour=Navy'); await pg.locator('[data-quick-add]').first.click()
            await pg.goto(BASE + '/quote?type=corporate')
            assert await pg.locator('.basket-item').count() == 2, 'basket items'
            await pg.fill('#q-first', 'Lina'); await pg.fill('#q-last', 'Khoury'); await pg.fill('#q-phone', '0096170111222'); await pg.fill('#q-email', f'lina.{vp}@example.com'); await pg.check('.quote-form [name=consent]')
            await pg.set_input_files('[data-artwork-input]', LOGO); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'{OUT}/{vp}-quote.png', full_page=(vp=='d'))
            await pg.click('.quote-form [data-submit]')
            await expect(pg.locator('[data-confirm]')).to_be_visible(timeout=20000)
            print(vp, 'quote reference', await pg.locator('[data-ref]').inner_text())
            if vp == 'm':
                await pg.goto(BASE + '/'); await pg.click('.nav-toggle'); await pg.click('.has-mega > a:has-text("Neckwear")'); await pg.screenshot(path=f'{OUT}/m-nav.png')
            print(vp, 'errors:', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
