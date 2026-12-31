"""Disposable Chromium profiles only. Mock folder for API plumbing, not physical Files."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from zipfile import ZipFile, ZIP_STORED
import json,shutil,uuid

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

with ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    url='http://127.0.0.1:'+str(server.server_port)+'/'
    errors=[]
    def page(mock):
        p=b.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(6000)
        p.add_init_script('''window.showDirectoryPicker=undefined;window.showSaveFilePicker=undefined;
            localStorage.setItem('InkScout-sentinel','keep')''')
        p.goto(url)
        p.wait_for_function('navigator.serviceWorker.controller && !backups.disabled')
        p.evaluate("""async()=>{
          await caches.open('volley-tactics-ink-0090')
          await new Promise(r=>indexedDB.open('InkScout-sentinel').onsuccess=r)
        }""")
        if mock:
            p.close()
            p=b.new_page()
            p.set_default_timeout(6000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.add_init_script('''window.showDirectoryPicker=async()=>window.mockFolder;
             window.showSaveFilePicker=async()=>window.mockFile;localStorage.setItem('InkScout-sentinel','keep')''')
            p.goto(url)
            p.wait_for_function('navigator.serviceWorker.controller && !backups.disabled')
            p.evaluate("""async()=>{
              window.mockFolder=await (await navigator.storage.getDirectory()).getDirectoryHandle('mock',{create:true})
              window.mockFile=await mockFolder.getFileHandle('test.zip',{create:true})
              await caches.open('volley-tactics-ink-0090')
              await new Promise(r=>indexedDB.open('InkScout-sentinel').onsuccess=r)
            }""")
        return p
    def guard(p):
        assert p.evaluate("""async()=>localStorage.getItem('InkScout-sentinel')==='keep'&&
            await caches.has('volley-tactics-ink-0090')&&(await indexedDB.databases()).some(x=>x.name==='InkScout-sentinel')""")
    def centre(p):
        p.click('#backups')
        p.wait_for_function('centre.open')
    def upload(p,data,mode):
        p.evaluate("mode=>{archiveInput.click=()=>{};document.getElementById(mode).click()}",mode)
        p.set_input_files('#archiveInput',{'name':'backup.zip','mimeType':'application/zip','buffer':data})
        p.wait_for_function('!operations.inert')
        return p.inner_text('#result')
    def export(p):
        p.click('#create')
        p.wait_for_selector('#zipLink')
        with p.expect_download() as dl:p.click('#zipLink')
        p.wait_for_function('!operations.inert')
        return dl.value.path()
    p=page(False)
    centre(p)
    assert p.is_hidden('#folder') and p.is_hidden('#saveAs')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.click('#centre .close')
    p.click('#connect')
    def rally(p):
        p.wait_for_timeout(420)
        p.click('#primary');p.wait_for_function('primary.textContent==="BREAK"')
        p.wait_for_timeout(850)
        p.click('#primary');p.wait_for_function('!primary.disabled')
    rally(p)
    # Represent a 001.0 row by removing the optional set key before reload.
    p.evaluate("""async()=>{
     const d=await new Promise(r=>indexedDB.open('InkFrame-LAB').onsuccess=e=>r(e.target.result))
     const tx=d.transaction('rallies','readwrite'),s=tx.objectStore('rallies')
     s.getAll().onsuccess=e=>{const row=e.target.result[0];delete row.set;s.put(row,row.id)}
     await new Promise(r=>tx.oncomplete=r)
    }""")
    p.reload();p.click('#connect')
    p.once('dialog',lambda d:d.accept());p.click('#nextSet')
    rally(p);centre(p)
    path=export(p)
    assert 'Export requested' in p.inner_text('#result')
    assert p.locator('#totals strong').nth(3).inner_text()=='0'
    with ZipFile(path) as z:
        assert z.testzip() is None and all(x.compress_type==ZIP_STORED for x in z.infolist())
        manifest=json.loads(z.read('manifest.json'))
        assert [x['set'] for x in manifest['rallies']]==[1,2]
        clip=z.read(manifest['rallies'][0]['path'])
    data=path.read_bytes()
    damaged=bytearray(data);damaged[data.index(clip)+10]^=1
    assert 'failed' in upload(p,bytes(damaged),'verify')
    assert 'verified' in upload(p,data,'verify')
    p.select_option('#range','2')
    with ZipFile(export(p)) as z:assert len(z.namelist())==3 and 'SET_02/' in z.namelist()[-1]
    p.select_option('#range','pick');p.locator('#choices input').first.check()
    with ZipFile(export(p)) as z:assert len(z.namelist())==3 and 'SET_01/' in z.namelist()[-1]
    guard(p)
    print('Picker fallback, legacy row, ZIP integrity, export status, recheck, sets and selections passed')
    q=page(False);centre(q)
    assert 'failed' in upload(q,data[:-2],'restore')
    assert 'failed' in upload(q,bytes(damaged),'restore')
    assert q.locator('#totals strong').first.inner_text()=='0'
    q.evaluate('navigator.storage.estimate=async()=>({quota:50,usage:0})')
    assert 'Insufficient' in upload(q,data,'restore')
    q.evaluate('delete navigator.storage.estimate')
    assert 'Restored 2' in upload(q,data,'restore')
    assert 'Restored 0' in upload(q,data,'restore')
    q.reload();centre(q)
    with ZipFile(export(q)) as z:assert json.loads(z.read('manifest.json'))==manifest
    guard(q)
    print('Truncation, corruption, quota guard, recovery, UUID round trip and InkScout sentinels passed')
    h=page(True);centre(h);h.click('#folder');h.wait_for_function('!operations.inert')
    h.click('#centre .close');h.click('#connect');rally(h)
    assert 'external backup verified' in h.inner_text('#notice')
    centre(h);h.click('#saveAs');h.wait_for_function('!operations.inert')
    assert 'verified' in h.inner_text('#result')
    h.click('#saveAs');h.wait_for_function('!operations.inert')
    assert 'exists' in h.inner_text('#result')
    assert h.evaluate("""async()=>{
     const {freshFile,writeVerified}=await import('./archive.js')
     const file=await freshFile(mockFolder,'test.zip')
     if(file.name==='test.zip')return false
     for(const kind of ['write','close','readback']){
       const fake={getFile:async()=>new Blob(),createWritable:async()=>({
         write:async()=>{if(kind==='write')throw Error('full')},
         close:async()=>{if(kind==='close')throw Error('interrupted')},abort:async()=>{}
       })}
       try{await writeVerified(fake,new Blob(['movie']));return false}catch{}
     }
     return true
    }""")
    h.click('#centre .close')
    h.evaluate("void (mockFolder.getFileHandle=async()=>{throw new DOMException('Denied','NotAllowedError')})")
    rally(h)
    assert 'unverified' in h.inner_text('#notice')
    centre(h)
    assert [a.inner_text() for a in h.locator('#totals strong').all()][2:5]==['2','1','1']
    guard(h)
    print('Mock handle readback, duplicate names, write/close failure, revoked access, local retention passed')
    assert not errors,errors
    b.close()
