"""Mission 01 offline regression."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, subprocess
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw, TemporaryDirectory() as temp:
    out=Path(os.environ.get('INK_TEST_OUTPUT',temp))
    b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--no-proxy-server'])
    p=b.new_page(viewport={'width':1024,'height':768},has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto('http://localhost:3000/')
    p.wait_for_function('navigator.serviceWorker.controller!==null')
    p.context.set_offline(True)
    p.reload()
    click,read,fill=p.click,p.evaluate,p.fill
    click('[data-page=new]')
    fill('#teamName','Akademia Pożarnicza')
    fill('#matchShort','APOŻ')
    fill('#opponent','WUM')
    fill('#homeNumbers','1 2 3 4 5 10 11 13')
    click('#matchForm .primary')
    click('#quickMode')
    for s in ['+K','-K','=K','+SK']:
        click('[data-number="10"]')
        click(f'[data-suffix="{s}"]')
        click('[data-key="our-4"] canvas')
    assert read('db.score')==[0,0]
    assert read("Ink.summary(db.entries).teams['our|A'].n")==4
    tips=dict(attempts=4,successful=2,errors=1,continued=1,success=50,efficiency=25)
    assert read("Ink.summary(db.entries).players['our|10|A'].tips")==tips
    fill('#number','')
    click('[data-suffix="E"]')
    click('[data-key="our-4"] canvas')
    assert read('db.score')==[0,1]
    assert read("!Ink.summary(db.entries).players['our|10|E']")
    p.once('dialog',lambda d:d.dismiss())
    click('[data-point="1"]')
    assert read('db.score')==[0,1]
    click('#penMode')
    click('#recentNote')
    a=p.locator('#log article').first
    if not a.locator('details').evaluate('el=>el.open'):a.locator('summary').click()
    a.locator('.edit input').fill('10e')
    a.locator('[data-act=accept]').click()
    assert read('db.score')==[0,1]
    assert read("Ink.summary(db.entries).players['our|10|E'].errors")==1
    click('#openCoachReport')
    expect(p.locator('#coachReport .teamTips')).to_contain_text('50%')
    expect(p.locator('#coachReport .playerTips')).to_contain_text('25%')
    with p.expect_download(timeout=15000) as pdf:click('#downloadReport')
    content=subprocess.check_output(['pdftotext','-layout',pdf.value.path(),'-']).decode()
    assert 'Kiwki' in content and '25%' in content and '50%' in content
    click('#coachDialog form button:last-child')
    with p.expect_download() as download:click('#backup')
    path=download.value.path()
    data=json.loads(path.read_text())
    for entry in data['entries']:entry.pop('rallyIndex',None)
    for point in data['points']:point.pop('errorSource',None)
    read('d=>{validateMatch(d);syncErrorPoint(d.entries.at(-1))}',data)
    key=read('KEY')
    p.set_input_files('#importFile',path)
    p.wait_for_function('k=>KEY!==k',arg=key)
    assert read('db.score')==[0,1]
    assert read("Ink.summary(db.entries).teams['our|A'].tips")==tips
    assert read('''()=>{const late={...db.entries.at(-1),id:'late'};
        syncErrorPoint(late);return db.points.length}''')==1
    assert not errors,errors
    print('Mission 01 offline scoring, tip reports and JSON passed')
