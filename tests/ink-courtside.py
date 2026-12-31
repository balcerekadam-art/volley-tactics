"""Offline regression for switching live panels, E, corrected scores and the deck."""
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
    p.check('#initialRotation .enabled')
    for zone,n in enumerate([1,2,3,4,5,10],1):
        p.select_option(f'#initialRotation [data-slot="{zone}"]',str(n))
    click('#matchForm .primary')
    p.wait_for_selector('#matchDialog',state='hidden')
    expect(p.locator('#statsPane')).to_be_visible()
    expect(p.locator('#notesPane')).not_to_be_visible()
    assert read("['10E+','10E-','10O','1+E'].every(v=>!Ink.parse(v))")
    assert read("Ink.parse('10e').skill==='E'")
    # Replay a stylus note through the actual zone and the offline worker.
    read('''() => {
      $('inputMode').value='pointer';
      const canvas=canvasFor('our-4'),r=canvas.getBoundingClientRect();
      const traces=[[[0,25],[15,10],[14,80]],
        [[47,10],[36,11],[29,24],[27,58],[34,73],[43,80],[55,76],[63,63],[65,24],[60,14],[46,10]],
        [[116,10],[76,10],[76,80],[116,80]],[[76,44],[107,44]]];
      for(const trace of traces){
        const send=(type,[x,y])=>canvas.dispatchEvent(new PointerEvent(type,{
          pointerId:23,pointerType:'pen',bubbles:true,cancelable:true,
          clientX:r.left+16+x*.78,clientY:r.top+20+y*.78
        }));
        send('pointerdown',trace[0]);
        for(const pt of trace.slice(1))send('pointermove',pt);
        send('pointerup',trace.at(-1));
      }
    }''')
    click('#flush')
    p.wait_for_function("db.entries[0]?.code==='10E'")
    expect(p.locator('#liveStats .metric-errors td').nth(1)).to_have_text('1')
    assert read('db.score')==[0,1]
    click('#recentNote')
    if not p.locator('#log article details').evaluate('el=>el.open'):click('#log article summary')
    fill('#log .edit input','10S-')
    click('#log [data-act=accept]')
    assert read("db.score")==[0,0]
    assert read("teamNumbers(Ink.summary(db.entries),'our').errors")==0
    assert read("teamNumbers(Ink.summary(db.entries),'our').mistakes")==1
    p.once('dialog',lambda d:d.accept())
    click('#log [data-act=remove]')
    click('[data-panel=stats]')
    click('#quickMode')
    for n,suffix in [(10,'E'),(10,'E'),(4,'E'),(10,'-'),(4,'S-'),(1,'+S')]:
        click(f'[data-number="{n}"]')
        click(f'[data-suffix="{suffix}"]')
        if suffix=='+S':
            p.drag_and_drop('[data-key="our-4"] canvas','[data-key="opp-5"] canvas')
        else:
            click('[data-key="our-4"] canvas')
    click('[data-suffix="E"]')
    click('[data-key="opp-2"] canvas')
    click('#penMode')
    assert read('db.score')==[1,3]
    for _ in range(4):click('#undoPoint')
    assert read("db.score")==[0,0]
    assert read("teamNumbers(Ink.summary(db.entries),'our').mistakes")==2
    assert read("teamNumbers(Ink.summary(db.entries),'our').errors")==3
    assert read("teamNumbers(Ink.summary(db.entries),'opp').errors")==1
    assert read("Ink.summary(db.entries).teams['our|A'].n")==2
    expect(p.locator('#liveStats .metric-errors td').nth(1)).to_have_text('3')
    click('[data-panel=players]')
    expect(p.locator('#personalStats .errorTable tbody tr').first).to_contain_text('#10')
    expect(p.locator('#personalStats .errorTable tbody tr').first.locator('td').last).to_have_text('2')
    click('[data-panel=maps]')
    expect(p.locator('#directionMaps')).to_contain_text('Z4 → Z5 (1)')
    p.reload()
    expect(p.locator('#mapsPane')).to_be_visible()
    click('[data-panel=notes]')
    expect(p.locator('#log article')).to_have_count(7)
    click('[data-panel=stats]')
    click('[data-point="1"]')
    click('#set')
    fill('#editSet','2')
    fill('#editHome','18')
    fill('#editAway','16')
    click('#liveRotation .rotate')
    p.screenshot(path=out/'controls.png')
    click('#rotationSave')
    assert read("db.rotation.zone===6 && db.entries.every(e=>e.set===2)&&db.points[0].set===2&&db.points.length===1")
    click('[data-point="0"]')
    click('#undoPoint')
    assert read("db.score")==[18,16]
    click('#undoPoint')
    assert read("db.set===1 && db.rotation.zone===1 && db.entries.every(e=>e.set===1) && db.score.join()==='0,1'")
    click('#set')
    fill('#editSet','3')
    fill('#editHome','25')
    fill('#editAway','23')
    click('#endSet')
    expect(p.locator('[data-point="0"]')).to_be_disabled()
    p.reload()
    assert read('db.setEnded')
    click('#reopenSet')
    click('#set')
    click('#advanceSet')
    expect(p.locator('#rotationTitle')).to_contain_text('4')
    click('#rotationSave')
    assert read("db.score.join()==='0,0'&&db.set===4&&!db.setEnded")
    click('#set')
    fill('#editSet','3')
    click('#rotationSave')
    expect(p.locator('#rotationError')).not_to_be_empty()
    click('#rotationCancel')
    click('[data-point="0"]')
    p.select_option('#setFilter','4')
    expect(p.locator('#liveStats .metric-errors td').nth(1)).to_have_text('0')
    p.select_option('#setFilter','')
    p.screenshot(path=out/'eight.png')
    with p.expect_download() as ev: click('#backup')
    saved=ev.value.path().read_bytes()
    assert json.loads(saved)['finalScores']=={'3':[25,23]}
    click('#matches')
    p.set_input_files('#importFile',{'name':'restore.json','mimeType':'application/json','buffer':saved})
    p.wait_for_selector('#matchDialog',state='hidden')
    assert read("matchScores()")==[[3,[25,23]],[4,[1,0]]]
    click('#openCoachReport')
    expect(p.locator('#coachReport .errorTable tbody tr')).to_have_count(3)
    expect(p.locator('#coachReport .coach-set tbody tr')).to_have_count(2)
    expect(p.locator('#coachReport')).to_contain_text('Akcje z rotacją 2/2')
    with p.expect_download(timeout=12000) as ev: click('#downloadReport')
    ev.value.save_as(out/'eight.pdf')
    text=subprocess.check_output(['pdftotext','-layout',out/'eight.pdf','-']).decode()
    for word in ('Błędy osobiste','WUM','25','23','APOŻ','#10','Z5'):
        assert word in text,word
    p.screenshot(path=out/'summary.png')
    click('#present')
    expect(p.locator('#slide')).to_contain_text('25')
    expect(p.locator('#backSlide')).to_be_disabled()
    p.keyboard.press('ArrowRight')
    expect(p.locator('#slide')).to_contain_text('Błędy ogólne')
    # Swipe back to the opener with a touch-only input.
    read('''() => {
      const touch=x=>new Touch({identifier:1,target:slide,clientX:x,clientY:270});
      slide.dispatchEvent(new TouchEvent('touchstart',{touches:[touch(130)]}));
      slide.dispatchEvent(new TouchEvent('touchend',{changedTouches:[touch(300)]}));
    }''')
    assert read('slideIndex')==0
    p.keyboard.press('Home')
    for i in range(read('slides.length')):
        assert read('slide.scrollWidth<=slide.clientWidth+1'),i
        print(i,read('slideTitle.textContent'),read('slide.scrollHeight-slide.clientHeight'))
        p.screenshot(path=out/f'slide{i}.png')
        if not read("nextSlide.disabled"):click('#nextSlide')
    expect(p.locator('#nextSlide')).to_be_disabled()
    click('#closeDeck')
    expect(p.locator('#coachDialog')).to_be_visible()
    click('#coachDialog form button:last-child')
    p.select_option('#sideFilter','opp')
    click('header [data-lang]')
    p.wait_for_selector('html[lang=en] #set')
    expect(p.locator('#liveStats .metric-errors td').nth(1)).to_have_text('1')
    click('#openCoachReport')
    expect(p.locator('#coachReport')).to_contain_text('Personal errors')
    expect(p.locator('#coachReport .errorTable tbody tr')).to_have_count(1)
    expect(p.locator('#coachReport .rotationTable')).to_have_count(0)
    click('#present')
    p.keyboard.press('Escape')
    click('#coachDialog form button:last-child')
    for w in [390,768,820,1024,1180,1366]:
        p.set_viewport_size({'width':w,'height':820})
        for tab in ['players','notes','maps','stats']:
            click('[data-panel='+tab+']')
            assert read('document.documentElement.scrollWidth <= innerWidth'),(w,tab)
    assert not errors,errors
    print('Offline errors, score correction, end/reopen, set history, dashboard, slides and backup passed')
