const $=id=>document.getElementById(id)
const version='001.0 LAB', devices=navigator.mediaDevices
let pl=navigator.language.startsWith('pl')
const t=(en,pol)=>pl?pol:en
const uuid=()=>crypto.randomUUID()
const number=n=>String(n).padStart(3,'0')
const time=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
const size=n=>(n/1e6).toFixed(2)+' MB'
const cap={secure:isSecureContext,camera:!!devices?.getUserMedia,recorder:!!window.MediaRecorder,
 indexedDB:!!window.indexedDB,uuid:!!crypto.randomUUID,storageEstimate:!!navigator.storage?.estimate,
 serviceWorker:'serviceWorker' in navigator,share:!!navigator.canShare,locks:!!navigator.locks}
function formats(audio){
 return ['video/mp4;codecs=avc1.42E01E'+(audio?',mp4a.40.2':''),'video/mp4',
 'video/webm;codecs=vp8'+(audio?',opus':''),'video/webm'].filter(m=>window.MediaRecorder?.isTypeSupported?.(m))
}
const events=[], metrics={offline:false}
let db,session,stream,rec,current,phase='off',message=['',''],available=null,low=false
let stats=[],sessions=[],lastTap=-Infinity,playingUrl,temporary,owner=true
const busy=()=>['connecting','starting','saving','ending'].includes(phase)
function log(type,detail=''){
 events.push({at:new Date().toISOString(),type,detail})
 if(events.length>500)events.shift()
}
function say(...pair){message=pair; $('notice').textContent=t(...pair)}
function failure(e){
 log('error',e.name||'Error')
 say('Operation failed. Check diagnostics and storage.','Błąd. Sprawdź diagnostykę i pamięć.')
}
function report(){
 const track=stream?.getVideoTracks()[0]
 return {version,capabilities:cap,formats:formats($('audio').checked),...metrics,
  recorder:rec?.state||'inactive',track:track?.readyState||'off',muted:track?.muted,
  phase,availableBytes:available,visibility:document.visibilityState,
  durationMs:current?elapsed():metrics.durationMs,events}
}
function displayInfo(){
 const {events,...info}=report()
 $('info').textContent=JSON.stringify(info,null,2)+'\n\n'+events.slice(-12).reverse().map(e=>e.at.slice(11,19)+' '+e.type+' '+e.detail).join('\n')
}
$('diag').onclick=()=>{displayInfo();$('panel').showModal()}
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}))
 link.download='InkFrame-diagnostics.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())

// Video bytes live separately. Reading the session list never loads any clips.
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('InkFrame-LAB',1)
  req.onupgradeneeded=()=>{
   for(const name of ['sessions','rallies','clips'])req.result.createObjectStore(name)
  }
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
function transaction(stores,mode,run){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,mode)
  let request
  tx.oncomplete=()=>resolve(request?.result)
  tx.onabort=()=>reject(tx.error||new Error('Aborted'))
  try{request=run(name=>tx.objectStore(name))}
  catch(e){tx.abort();reject(e)}
 })
}
const read=(store,key)=>transaction([store],'readonly',s=>key?s(store).get(key):s(store).getAll())
function saveRally(row,blob){
 return transaction(['rallies','clips'],'readwrite',s=>{
  if(blob)s('clips').add(blob,row.clipId)
  return s('rallies').put(row,row.id)
 })
}
const saveSession=row=>transaction(['sessions'],'readwrite',s=>s('sessions').put(row,row.id))
async function estimate(){
 try{
  const result=await navigator.storage?.estimate()
  if(Number.isFinite(result?.quota)&&Number.isFinite(result?.usage))available=result.quota-result.usage
 }catch(e){log('estimate',e.name)}
 low=available!==null&&available<512e6
 space()
}
function space(){
 $('space').className=available===null||available<1500e6?'warn':''
 $('space').textContent=available===null?t('Storage estimate unavailable. Check device space.','Brak szacunku pamięci. Sprawdź miejsce na urządzeniu.'):
 (low?t('Recording blocked. Free space. ','Zwolnij miejsce przed nagraniem. '):available<1500e6?t('Low space. ','Mało miejsca. '):'')+
 t('Estimated free (shared origin) ','Szacowane wolne miejsce (wspólne) ')+size(available)
}
function elapsed(){return current?Math.round((current.stopAt??performance.now())-current.startAt):0}
function tick(){
 $('clock').textContent=time(elapsed())
 if($('panel').open)displayInfo()
}
setInterval(tick,400)
function render(){
 const live=phase==='recording', ready=phase==='ready', locked=busy()||live
 const labels={off:['Camera off','Kamera wył.'],connecting:['Connecting','Łączenie'],ready:['Ready','Gotowe'],
 starting:['Starting','Start'],recording:['● REC','● REC'],saving:['Saving','Zapis'],ending:['Finishing','Koniec']}
 $('status').textContent=t(...labels[phase])
 $('status').className=live?'live':''
 $('standby').hidden=!!stream
 $('connect').disabled=!db||!owner||locked||!cap.camera||!cap.recorder||!cap.uuid
 $('camera').disabled=$('audio').disabled=locked||!owner
 $('primary').disabled=!live&&(!ready||low||!!temporary)
 $('primary').textContent=live?t('BREAK','PRZERWA'):session?t('RESUME','WZNÓW'):'REC'
 $('primary').className=live?'active':''
 $('end').disabled=busy()||!owner||(!stream&&!session)
 $('num').textContent=number(current?.row.n??next())
 $('actual').textContent=stream?cameraLabel():''
 $('sessions').disabled=locked||!sessions.length
 $('list').inert=locked
 $('list').style.opacity=locked?'.55':'1'
 tick();space()
}
function next(){return 1+stats.filter(r=>r.sessionId===session?.id).reduce((max,r)=>Math.max(max,r.n),0)}
function library(selected=$('sessions').value){
 $('sessions').replaceChildren()
 for(const s of sessions){
  const prefix=s.id===session?.id?t('Current','Bieżąca'):t('Session','Sesja')
  $('sessions').add(new Option(prefix+' · '+new Date(s.started).toLocaleString(pl?'pl-PL':'en-GB'),s.id))
 }
 if(sessions.some(s=>s.id===selected))$('sessions').value=selected
 if(!sessions.length)$('sessions').add(new Option(t('No sessions','Brak sesji'),''))
 const rows=stats.filter(r=>r.sessionId===$('sessions').value).sort((a,b)=>b.n-a.n)
 $('count').textContent=rows.filter(r=>r.saved).length
 $('list').replaceChildren()
 if(!rows.length)$('list').textContent=t('Your first rally will appear here.','Tu pojawi się pierwsza akcja.')
 for(const r of rows){
  const button=document.createElement('button'), detail=document.createElement('span')
  button.className='row'
  button.textContent=(r.saved?'▶  ':'!  ')+number(r.n)+' · '+time(r.duration||0)
  detail.textContent=temporary?.row.id===r.id?t('Unsaved · export','Brak zapisu · eksport'):
   r.saved?(r.interrupted?t('Check clip','Sprawdź film'):size(r.bytes)):t('Interrupted','Przerwano')
  button.append(detail)
  button.disabled=!r.saved&&temporary?.row.id!==r.id
  button.onclick=()=>play(r).catch(failure)
  $('list').append(button)
 }
 render()
}
$('sessions').onchange=()=>library()
async function play(r){
 const blob=temporary?.row.id===r.id?temporary.blob:await read('clips',r.clipId)
 if(!blob)throw new Error('Missing clip')
 if(busy()||current)return
 const name='InkFrame-'+number(r.n)+'-'+r.clipId+'.'+(blob.type.includes('mp4')?'mp4':'webm')
 $('title').textContent=t('Rally ','Akcja ')+number(r.n)
 playingUrl=URL.createObjectURL(blob)
 $('download').href=$('player').src=playingUrl
 $('download').download=name
 const data={files:[new File([blob],name,{type:blob.type.split(';')[0]})]}
 $('share').hidden=!navigator.canShare?.(data)
 $('share').onclick=()=>navigator.share(data).catch(e=>{if(e.name!=='AbortError')failure(e)})
 $('watch').showModal()
}
$('watch').onclose=()=>{
 $('player').pause();$('player').removeAttribute('src');$('player').load()
 URL.revokeObjectURL(playingUrl);$('share').onclick=null
}
function translate(){
 document.documentElement.lang=pl?'pl':'en'
 $('lang').textContent=pl?'EN':'PL'
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=t(...el.dataset.t.split('|'))
 $('diag').ariaLabel=t('Diagnostics','Diagnostyka')
 $('camera').ariaLabel=t('Camera','Kamera')
 $('sessions').ariaLabel=t('Session','Sesja')
 $('camera').options[0].text=t('Rear camera (preferred)','Tylna kamera (preferowana)')
 $('camera').options[1].text=t('Front camera','Przednia kamera')
 say(...message);library()
}
$('lang').onclick=()=>{pl=!pl;translate()}
$('camera').add(new Option('','environment'))
$('camera').add(new Option('','user'))
translate()

function cameraLabel(){
 const {width,height,frameRate,facingMode}=metrics.camera
 return [width&&height?width+'×'+height:'',frameRate?Math.round(frameRate)+' fps':'',
 facingMode==='environment'?t('Rear','Tył'):facingMode==='user'?t('Front','Przód'):''].filter(Boolean).join(' · ')
}
function release(){
 stream?.getTracks().forEach(track=>track.stop())
 stream=null;$('preview').srcObject=null
}
async function connect(){
 if(busy()||current)return
 phase='connecting';release();say('','');render()
 const choice=$('camera').value
 const lens=['environment','user'].includes(choice)?{facingMode:{ideal:choice}}:{deviceId:{exact:choice}}
 try{
  stream=await devices.getUserMedia({video:{...lens,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:$('audio').checked})
  const video=$('preview')
  video.srcObject=stream
  await video.play()
  const track=stream.getVideoTracks()[0]
  const {width,height,frameRate,facingMode}=track.getSettings()
  metrics.camera={width:width||video.videoWidth,height:height||video.videoHeight,frameRate,facingMode,audio:!!stream.getAudioTracks().length}
  for(const item of stream.getTracks()){
   item.onended=()=>interrupt(item.kind+' ended')
   item.onmute=()=>interrupt(item.kind+' muted')
  }
  try{
   const inputs=(await devices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId)
   $('camera').options.length=2
   inputs.forEach((d,i)=>$('camera').add(new Option(d.label||'Camera '+(i+1),d.deviceId)))
   $('camera').value=inputs.some(d=>d.deviceId===choice)?choice:'environment'
   if(choice==='user')$('camera').value='user'
  }catch(e){log('enumerate',e.name)}
  if(!stream||track.readyState!=='live'||track.muted)throw new Error('Unavailable')
  metrics.mime=formats($('audio').checked)[0]||'browser default'
  phase='ready'
  if(choice==='environment'&&facingMode==='user')say('Rear unavailable. Front active.','Brak tylnej kamery. Aktywna przednia.')
  log('camera ready')
 }catch(e){
  release();phase='off';failure(e)
  say('Check camera permissions and availability, then retry.','Sprawdź dostęp i uprawnienia kamery. Spróbuj ponownie.')
 }
 render()
}
$('connect').onclick=connect
$('camera').onchange=$('audio').onchange=()=>{if(stream)connect()}
function makeRecorder(){
 const audio=!!stream.getAudioTracks().length
 for(const mimeType of [...formats(audio),'']){
  try{return new MediaRecorder(stream,{videoBitsPerSecond:3000000,...(mimeType?{mimeType}:{})})}
  catch(e){log('format rejected',e.name)}
 }
 throw new DOMException('Recorder unavailable','NotSupportedError')
}
async function start(tap){
 phase='starting';say('','');render()
 try{
  await estimate()
  if(low||!stream||document.hidden){phase=stream?'ready':'off';render();return}
  if(!session){
   const fresh={id:uuid(),started:Date.now()}
   await saveSession(fresh)
   session=fresh;sessions.unshift(fresh)
  }
  const row={id:uuid(),sessionId:session.id,clipId:uuid(),n:next(),started:Date.now(),saved:false}
  await saveRally(row)
  stats.push(row)
  if(!stream||document.hidden)throw new Error('Camera interrupted')
  const recorder=makeRecorder()
  let done
  const job={row,chunks:[],startAt:performance.now(),finished:new Promise(resolve=>done=resolve),done}
  current=job;rec=recorder
  recorder.ondataavailable=e=>{if(e.data.size)job.chunks.push(e.data)}
  recorder.onstart=()=>{
   metrics.startEventLatencyMs=Math.round(performance.now()-tap)
   metrics.mime=recorder.mimeType
   log('recorder start event',metrics.startEventLatencyMs)
  }
  recorder.onerror=e=>{log('recorder error',e.error?.name||'Error');interrupt('recorder error')}
  recorder.onstop=()=>finish(job,recorder)
  recorder.start()
  metrics.mime=recorder.mimeType
  metrics.videoBitsPerSecond=recorder.videoBitsPerSecond
  phase='recording'
 }catch(e){
  failure(e);current=null;rec=null;phase=stream?'ready':'off'
 }
 library(session?.id)
}
function stop(){
 const job=current
 if(!job.stopAt){
  job.stopAt=performance.now();phase='saving';render()
  if(rec.state!=='inactive')rec.stop()
 }
 return job.finished
}
async function finish(job,recorder){
 if(current!==job||job.finishing)return
 job.finishing=true
 if(!job.stopAt)job.row.interrupted=true
 phase='saving';render()
 const row=job.row
 row.ended=Date.now();row.duration=metrics.durationMs=elapsed()
 const mime=job.chunks[0]?.type||recorder.mimeType
 const blob=new Blob(job.chunks,{type:mime})
 row.bytes=metrics.clipBytes=blob.size
 row.mime=metrics.mime=mime
 const before=performance.now()
 try{
  if(!blob.size)throw new DOMException('Empty clip','DataError')
  await saveRally({...row,saved:true},blob)
  row.saved=true
  metrics.writeMs=Math.round(performance.now()-before)
  log('saved',{n:row.n,durationMs:row.duration,bytes:row.bytes,writeMs:metrics.writeMs})
  say(...(row.interrupted?['Interrupted · check saved clip','Przerwano · sprawdź zapis']:['SAVED · '+number(row.n),'ZAPISANO · '+number(row.n)]))
 }catch(e){
  failure(e)
  if(blob.size){
   temporary={row,blob}
   say('NOT SAVED. Download this rally now, before reloading.','BRAK ZAPISU. Pobierz akcję przed odświeżeniem.')
  }else say('Empty recording. Check camera.','Puste nagranie. Sprawdź kamerę.')
 }finally{
  job.chunks=[];current=null;rec=null
  phase=stream?'ready':'off'
  library(row.sessionId);job.done();estimate().then(render)
 }
}
$('primary').onclick=()=>{
 const now=performance.now()
 if(now-lastTap<350||busy())return
 lastTap=now
 if(phase==='recording')stop()
 else if(phase==='ready'&&!temporary)start(now)
}
function interrupt(reason){
 log('interruption',reason)
 if(current&&!current.finishing){current.row.interrupted=true;stop()}
 release()
 if(!busy())phase='off'
 say('Camera interrupted. Reconnect to continue.','Przerwano dostęp do kamery. Włącz ponownie.')
 render()
}
document.addEventListener('visibilitychange',()=>{
 log('visibility',document.visibilityState)
 if(document.hidden&&stream)interrupt('hidden')
 if(!document.hidden)estimate().then(render)
})
window.addEventListener('pagehide',()=>{if(stream)interrupt('pagehide')})
$('end').onclick=async()=>{
 if(busy()||!confirm(t('End session and close camera?','Zakończyć sesję i wyłączyć kamerę?')))return
 if(current)await stop()
 phase='ending';release();render()
 try{
  if(session){
   const ended={...session,ended:Date.now()}
   await saveSession(ended)
   Object.assign(session,ended);session=null
  }
  if(!temporary)say('Session ended.','Sesja zakończona.')
 }catch(e){failure(e)}
 phase='off';library()
}
async function boot(){
 db=await openDB()
 sessions=(await read('sessions')).sort((a,b)=>b.started-a.started)
 stats=await read('rallies')
 session=sessions.find(s=>!s.ended)
 if(session){
  const count=stats.filter(r=>r.sessionId===session.id&&!r.saved).length
  log('session recovered',{incomplete:count})
  say('Session recovered. Incomplete rallies: '+count,'Odzyskano sesję. Niepełne akcje: '+count)
 }
 if(!cap.camera||!cap.recorder||!cap.uuid)say('Recording requires HTTPS and a supported browser.','Nagrywanie wymaga HTTPS i zgodnej przeglądarki.')
 await estimate();library(session?.id)
}
if(cap.serviceWorker)navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>metrics.offline=true).catch(e=>log('offline',e.name))
if(cap.locks){
 navigator.locks.request('InkFrame-LAB-camera',{ifAvailable:true},async lock=>{
  if(!lock){owner=false;say('Close the other InkFrame tab and reload.','Zamknij drugą kartę InkFrame i odśwież.');render();return}
  await boot()
  await new Promise(resolve=>window.addEventListener('pagehide',()=>resolve(),{once:true}))
 }).catch(failure)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}else boot().catch(failure)
