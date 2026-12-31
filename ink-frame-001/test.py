"""Run from this directory with Python Playwright and system Chromium."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json, uuid, shutil

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

with ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p=b.new_page(viewport={'width':390,'height':844})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(7000)
    click,js,wait=p.click,p.evaluate,p.wait_for_function
    p.goto('http://127.0.0.1:'+str(server.server_port)+'/')
    wait('navigator.serviceWorker.controller && !connect.disabled')
    assert js('document.documentElement.scrollWidth<=innerWidth && !document.querySelector("#audio").checked')
    click('#lang');assert js('document.documentElement.lang')=='pl'
    for w,h in [(320,640),(390,844),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size({'width':w,'height':h})
        assert js('document.documentElement.scrollWidth<=innerWidth'),w
    p.set_viewport_size({'width':390,'height':844})
    click('#lang');click('#connect');wait('!primary.disabled')
    assert js('document.documentElement.scrollWidth<=innerWidth')
    assert js('preview.srcObject.getAudioTracks().length===0')
    js('window.track=preview.srcObject.getVideoTracks()[0];primary.click();primary.click()')
    wait('primary.textContent==="BREAK"')
    p.wait_for_timeout(1100)
    js('primary.click();primary.click()')
    wait('notice.textContent.startsWith("LOCAL SAVED")')
    assert js('track===preview.srcObject.getVideoTracks()[0] && track.readyState==="live"')
    assert js('document.querySelectorAll(".row").length')==1
    click('.row');wait('player.readyState>=2')
    with p.expect_download() as dl:click('#download')
    assert dl.value.path().stat().st_size>100
    click('#watch .close')
    print('Camera, duplicate commands, save, playback and download passed')
    click('#audio');wait('!primary.disabled')
    assert js('preview.srcObject.getAudioTracks().length===1')
    p.wait_for_timeout(400);click('#primary');wait('primary.textContent==="BREAK"')
    p.wait_for_timeout(500);click('#primary');wait('notice.textContent.includes("002")')
    js('''() => {const old=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(...args){
       if(this.name==="clips")throw new DOMException("full","QuotaExceededError")
       return old.apply(this,args)}}''')
    p.wait_for_timeout(400);click('#primary');wait('primary.textContent==="BREAK"')
    p.wait_for_timeout(800);click('#primary');wait('notice.textContent.includes("NOT SAVED")')
    assert js('primary.disabled')
    click('.row:first-child');wait('player.readyState>=2');click('#watch .close')
    p.context.set_offline(True)
    p.reload();wait('notice.textContent.includes("recovered")')
    assert js('document.querySelectorAll(".row").length===3 && num.textContent==="004"')
    print('Quota failure, temporary playback, offline restore and numbering passed')
    click('#diag')
    with p.expect_download() as dl:click('#export')
    report=json.loads(dl.value.path().read_text())
    assert 'session recovered' in str(report) and 'deviceId' not in str(report)
    click('#panel .close')
    click('#connect');wait('!primary.disabled');click('#primary');wait('primary.textContent==="BREAK"')
    p.reload();wait('notice.textContent.includes("recovered")')
    assert js('num.textContent==="005"')
    p.set_viewport_size({'width':1024,'height':768})
    click('#connect');wait('!primary.disabled');click('#primary');wait('primary.textContent==="BREAK"')
    p.wait_for_timeout(700)
    p.once('dialog',lambda d:d.dismiss());click('#end')
    assert js('primary.textContent==="BREAK"')
    p.once('dialog',lambda d:d.accept());click('#end')
    wait('notice.textContent.includes("ended")')
    rows=js('''async()=>{const db=await new Promise(r=>indexedDB.open("InkFrame-LAB").onsuccess=e=>r(e.target.result))
    return new Promise(r=>db.transaction("rallies").objectStore("rallies").getAll().onsuccess=e=>r(e.target.result))}''')
    assert sorted(r['n'] for r in rows)==[1,2,3,4,5]
    assert sum(r['saved'] for r in rows)==3
    assert len({uuid.UUID(r[k]) for r in rows for k in ('id','clipId')})==10
    js('navigator.storage.estimate=async()=>({quota:500000000,usage:1})')
    click('#connect');wait('preview.srcObject && !camera.disabled')
    click('#primary');wait('space.textContent.includes("blocked")')
    assert js('primary.disabled')
    assert not errors,errors
    print('Diagnostics, interrupted session, protected END and UUID checks passed')
    b.close()
