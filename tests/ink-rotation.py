"""Regression coverage for court appearances, libero coverage and action ordering."""
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw, TemporaryDirectory() as temp:
    out = Path(os.environ.get('INK_TEST_OUTPUT', temp))
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--no-proxy-server'])
    page = browser.new_page(viewport={'width':1024,'height':768})
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://localhost:3000/')
    page.wait_for_function('navigator.serviceWorker.controller!==null')
    page.context.set_offline(True)
    page.evaluate("""() => {
      const players=Array.from({length:10},(_,i)=>({
        number:String(i+1),name:'Player '+(i+1),
        position:({1:'Środkowy',4:'Środkowy',3:'Rozgrywający',7:'Libero'})[i+1]||''
      }));
      localStorage.setItem(teamKey,JSON.stringify({name:'APOŻ',players}));
    }""")
    page.reload()
    click = page.click
    choose = page.select_option
    read = page.evaluate
    click('[data-page=new]')
    page.fill('#opponent','Kraków')
    page.check('#initialRotation .enabled')
    for zone in range(1,7):
        choose(f'#initialRotation [data-slot="{zone}"]',str(zone))
    expect(page.locator('#initialRotation .liberoNumber')).to_have_value('7')
    expect(page.locator('#initialRotation .setter')).to_have_value('3')
    assert read("readRotation(initialRotation).libero.targets")==['1','4']
    click('#matchForm .primary')
    page.wait_for_selector('#matchDialog',state='hidden')
    assert read('onCourt(db.rotation)')==['1','2','3','4','5','6']
    expect(page.locator('#subButton b')).to_have_text('ZM')
    expect(page.locator('#timeoutButton b')).to_have_text('T')
    team='[data-point="0"]'
    opp='[data-point="1"]'
    click(team)
    assert read('onCourt(db.rotation)[0]')=='1'
    click(opp)
    expect(page.locator('#wheel .libero')).to_contain_text('L7')
    expect(page.locator('#summary')).to_contain_text('#7 · Player 7 · Libero · Bez kontaktu')
    assert read('onCourt(db.rotation)[0]')=='7'
    click(team)
    assert read('onCourt(db.rotation)')==['2','3','4','5','6','7']
    click('#timeoutButton')
    click('#actionDialog [data-team=opp]')
    click('#subButton')
    choose('#subOut','5')
    choose('#subIn','8')
    click('#confirmSub')
    assert read("db.actions.length===2 && db.rotation.slots.includes('8')")
    page.reload()
    page.screenshot(path=out/'live.png')
    click('#undoPoint')
    assert read("db.actions.length===1 && db.rotation.slots.includes('5')")
    click('#undoPoint')
    assert read("db.actions.length===0 && db.points.length===3")
    click('#timeoutButton')
    click('#actionDialog [data-team=our]')
    click('#subButton')
    choose('#subOut','5')
    choose('#subIn','8')
    click('#confirmSub')
    click('#quickMode')
    click('[data-number="9"]')
    click('[data-key="our-4"] canvas')
    click('#penMode')
    click(opp)
    click(team)
    assert read('onCourt(db.rotation)[4]')=='7'
    click(opp)
    click(team)
    assert read('onCourt(db.rotation)')==['4','8','6','1','2','3']
    click(opp)
    assert read('onCourt(db.rotation)[0]')=='7'
    click('#nextSet')
    click('#liveRotation .reverse')
    expect(page.locator('#liveRotation .setter')).to_have_value('4')
    click('#rotationSave')
    assert read('onCourt(db.rotation)')==['6','1','2','3','7','5']
    click('#subButton')
    click('#actionDialog [data-team=opp]')
    page.fill('#manualOut','14')
    page.fill('#manualIn','15')
    click('#confirmSub')
    click('#openCoachReport')
    rows=page.locator('#coachReport .participation tbody tr')
    expect(rows).to_have_count(8)
    expect(page.locator('#coachReport')).to_contain_text('Wpływ zawodnika na wynik')
    bench=rows.filter(has_text='#8 ·')
    assert bench.locator('td').all_text_contents()[1:]==['5','2 / 3','-1','40%']
    expect(rows.filter(has_text='#10 ·')).to_have_count(0)
    expect(rows.filter(has_text='#9 ·')).to_have_count(0)
    expect(page.locator('#coachReport')).to_contain_text('Player 9')
    expect(page.locator('#coachReport .actionHistory tbody tr')).to_have_count(3)
    with page.expect_download(timeout=12000) as download:
        click('#downloadReport')
    download.value.save_as(out/'rotation.pdf')
    text=subprocess.check_output(['pdftotext','-layout',out/'rotation.pdf','-']).decode()
    assert 'Wpływ zawodnika na wynik' in text and 'Player 8' in text and 'Player 10' not in text
    click('#coachDialog form button:last-child')
    with page.expect_download() as download:
        click('#backup')
    saved = download.value.path().read_bytes()
    click('#matches')
    page.set_input_files('#importFile',{'name':'restore.json','mimeType':'application/json','buffer':saved})
    page.wait_for_selector('#matchDialog',state='hidden')
    assert read("db.actions.length===3 && db.starts[1].zone===3 && db.rotation.libero.number==='7'")
    choose('#setFilter','1')
    choose('#sideFilter','our')
    click('header [data-lang]')
    page.wait_for_selector('html[lang=en] #wheel')
    click('#openCoachReport')
    expect(rows).to_have_count(8)
    expect(rows.first).to_contain_text('Starting six')
    expect(bench).to_contain_text('SUB 2:1')
    click('#coachDialog form button:last-child')
    for width in [390,768,1024,1180]:
        page.set_viewport_size({'width':width,'height':820})
        assert read('document.documentElement.scrollWidth <= innerWidth'),width
    assert not errors,errors
    print('Libero, rotation, bench actions, appearances, offline PDF and backup passed')
