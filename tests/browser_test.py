from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1180,'height':820},device_scale_factor=1,has_touch=True)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/')
    page.locator('[data-act=start]').click()
    page.locator('[data-act=point][data-side=our][data-delta="1"]').click()
    assert page.locator('.score-num').first.inner_text()=='1'
    page.locator('[data-act=stat][data-skill=attack][data-grade="#"]').click()
    assert '1 zapisów' in page.locator('.footer').inner_text()
    page.locator('[data-act=point][data-side=our][data-delta="-1"]').click()
    assert page.locator('.score-num').first.inner_text()=='0'
    page.reload()
    assert '1 zapisów' in page.locator('.footer').inner_text()
    page.locator('[data-act=mode][data-mode=opp]').click()
    page.locator('[data-act=oppstat][data-skill=serve][data-grade=Z6]').click()
    page.locator('[data-act=mode][data-mode=our]').click()
    page.screenshot(path='/mnt/data/volley-tactics-preview.png')
    assert page.evaluate('document.documentElement.scrollHeight <= innerHeight'),page.evaluate('document.documentElement.scrollHeight')
    page.locator('[data-act=report]').first.click()
    assert 'Punkty zapisane' in page.locator('.report').inner_text()
    page.locator('#report-player').select_option(index=1)
    assert 'Zawodnicy' not in page.locator('.report').inner_text()
    assert not errors,errors
    print('Browser smoke test: PASS; 1180 × 820, no live vertical scroll, persistence, stats, points, opponent and report.')
    browser.close()
