"""Verify an offline ZIP against a second, empty Ink Scout profile."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
import json,os

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--no-proxy-server'])
    errors=[]
    def offline():
        page=browser.new_page(viewport={'width':1024,'height':768})
        page.set_default_timeout(6000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('http://localhost:3000/')
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        page.context.set_offline(True)
        page.reload()
        page.wait_for_selector('#matchDialog[open]')
        return page
    page=offline()
    click=page.click
    click('#matchDialog [data-help]')
    click('#credits>summary')
    for idx,marker in enumerate(['Arjun Barrett','Robert Wilcox','UJI Pen','bpampuch','Apache License']):
        notice=page.locator('#credits details').nth(idx)
        notice.locator('summary').click()
        expect(notice.locator('pre')).to_contain_text(marker)
        notice.locator('summary').click()
    click('#helpDialog button')
    expect(page.locator('#archiveBackup')).to_be_hidden()
    for i,opponent in enumerate(['Deleted','Łódź / WUM','Łódź / WUM']):
        click('[data-page=new]')
        page.fill('#teamName','APOŻ')
        page.fill('#opponent',opponent)
        page.fill('#homeNumbers','10 13')
        click('#matchForm .primary')
        page.wait_for_selector('#matchDialog',state='hidden')
        click('#quickMode')
        click('[data-number="10"]')
        click('[data-suffix="E"]')
        click('[data-key="our-4"] canvas')
        click('#penMode')
        for _ in range(i):click('[data-point="1"]')
        click('[data-panel=maps]')
        click('#matches')
    click('.tabs [data-page=archive]')
    page.once('dialog',lambda dialog:dialog.accept())
    page.locator('#matchList .matchRow').filter(has_text='Deleted').locator('.removeMatch').click()
    expect(page.locator('#archiveLabel')).to_contain_text('(2)')
    page.evaluate("Ink.teach(db.templates,'10E',[[[0,0],[1,1]]],'zip-test')")
    if os.getenv('INK_TEST_OUTPUT'):
        page.screenshot(path=Path(os.environ['INK_TEST_OUTPUT'])/'archive81.png')
    with page.expect_download() as downloaded: click('#downloadArchive')
    with ZipFile(downloaded.value.path()) as archive:
        assert archive.testzip() is None
        names=archive.namelist()
        assert len(names)==4 and 'README.txt' in names and 'profile.json' in names
        matches=[name for name in names if name.startswith('matches/')]
        assert len(set(matches))==2 and all('Łódź' in name and '..' not in name for name in matches)
        assert sorted(json.loads(archive.read(name))['score'] for name in matches)==[[0,1],[0,2]]
        assert all('templates' not in json.loads(archive.read(name)) for name in matches)
        def upload(name):
            return {'name':Path(name).name,'mimeType':'application/json','buffer':archive.read(name)}
        profile=upload('profile.json')
        match=upload(matches[0])
    page.evaluate("localStorage.setItem(BASE+':match:corrupt:meta','{')")
    click('#downloadArchive')
    expect(page.locator('#matchError')).to_contain_text('ZIP')
    page.evaluate("localStorage.removeItem(BASE+':match:corrupt:meta')")
    click('#matchDialog [data-lang]')
    page.wait_for_selector('html[lang=en] #downloadArchive')
    expect(page.locator('#downloadArchive')).to_contain_text('Download ZIP')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('matchDialog.scrollWidth<=innerWidth')
    copy=offline()
    copy.click('.tabs [data-page=team]')
    copy.once('dialog',lambda dialog:dialog.accept())
    copy.set_input_files('#profileFile',profile)
    copy.wait_for_function("team.name==='APOŻ'")
    assert copy.evaluate("team.players.length===2 && !!db.templates['code:10E']")
    copy.set_input_files('#importFile',match)
    copy.wait_for_selector('#matchDialog',state='hidden')
    expect(copy.locator('#mapsPane')).to_be_visible()
    assert copy.evaluate("db.entries[0].code==='10E' && db.fixture.opponent==='Łódź / WUM'")
    assert not errors,errors
    print('ZIP export, duplicate names, trash exclusion, offline restore and licenses passed')
