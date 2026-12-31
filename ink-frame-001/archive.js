// Fixed, stored ZIP32 profile. Only accept archives written by InkFrame.
// Video data stays in Blob slices. The CRC pass reads at most 1 MiB per step.
const step=1024*1024
const encoder=new TextEncoder()
const id=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const valid=ok=>{if(!ok)throw new Error('Invalid InkFrame ZIP')}
const uint=n=>Number.isSafeInteger(n)&&n>=0
const table=Uint32Array.from({length:256},(_,i)=>{
 for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0)
 return i
})
async function bytes(blob,i,n){return new Uint8Array(await blob.slice(i,i+n).arrayBuffer())}
async function crc(blob){
 let value=-1
 for(let i=0;i<blob.size;i+=step){
  const block=await bytes(blob,i,step)
  for(const b of block)value=table[(value^b)&255]^(value>>>8)
 }
 return (~value)>>>0
}
export async function same(a,b){
 if(!a||!b||a.size!==b.size)return false
 for(let i=0;i<a.size;i+=step){
  const x=await bytes(a,i,step),y=await bytes(b,i,step)
  if(x.some((v,j)=>v!==y[j]))return false
 }
 return true
}
export function extension(mime){
 const type=mime.split(';')[0].trim().toLowerCase()
 if(type==='video/mp4')return 'mp4'
 if(type==='video/webm')return 'webm'
 if(type==='video/quicktime')return 'mov'
 throw new Error('Unsupported video')
}
function path(r){
 return 'SET_'+String(r.set).padStart(2,'0')+'/RALLY_'+String(r.n).padStart(3,'0')+'_'+r.clipId+'.'+extension(r.mime)
}
function fields(...items){
 const arr=new Uint8Array(items.reduce((n,[width])=>n+width,0))
 const view=new DataView(arr.buffer)
 let p=0
 for(const [width,value] of items){
  if(width===2)view.setUint16(p,value,true)
  else view.setUint32(p,value,true)
  p+=width
 }
 return arr
}
function headers(name,size,checksum,offset){
 const label=encoder.encode(name)
 const common=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,checksum],[4,size],[4,size],[2,label.length],[2,0]]
 return [
  new Blob([fields([4,0x04034b50],...common),label]),
  new Blob([fields([4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]),label])
 ]
}
function trailer(count,length,offset){
 return fields([4,0x06054b50],[2,0],[2,0],[2,count],[2,count],[4,length],[4,offset],[2,0])
}
const json=x=>new Blob([JSON.stringify(x,null,2)])
export async function pack(session,rows,fetchBlob,progress){
 valid(rows.length>0&&rows.length<=10000)
 const entries=[],rallies=[]
 for(const r of rows){
  progress(rallies.length+1,rows.length)
  const blob=await fetchBlob(r.clipId)
  valid(r.saved&&blob?.size>0&&blob.size===r.bytes&&r.sessionId===session.id)
  const {id,sessionId,clipId,n,started,ended,duration,bytes,mime}=r
  const item={id,sessionId,clipId,n,started,ended,duration,bytes,mime,set:r.set||1,interrupted:!!r.interrupted}
  item.path=path(item)
  item.crc32=await crc(blob)
  entries.push([item.path,blob,item.crc32])
  rallies.push(item)
 }
 const meta=json({format:'InkFrame/1',sessionId:session.id,rallies})
 const match=json({session})
 entries.unshift(['manifest.json',meta,await crc(meta)],['match.json',match,await crc(match)])
 const local=[],central=[]
 let pos=0
 for(const [name,blob,checksum] of entries){
  const [head,index]=headers(name,blob.size,checksum,pos)
  local.push(head,blob);central.push(index);pos+=head.size+blob.size
 }
 const directory=new Blob(central)
 if(pos+directory.size+22>=2**32)throw new RangeError('ZIP32')
 return new Blob([...local,directory,trailer(entries.length,directory.size,pos)],{type:'application/zip'})
}
export async function unpack(file,progress){
 valid(file.size<2**32)
 let pos=0
 const central=[]
 async function entry(name){
  const header=new DataView(await file.slice(pos,pos+30).arrayBuffer())
  const checksum=header.getUint32(14,true),size=header.getUint32(18,true)
  const [head,index]=headers(name,size,checksum,pos)
  valid(await same(head,file.slice(pos,pos+head.size)))
  central.push(index);pos+=head.size
  valid(size>0&&pos+size<=file.size)
  const data=file.slice(pos,pos+size);pos+=size
  return {data,checksum}
 }
 async function metadata(name){
  const {data,checksum}=await entry(name)
  valid(data.size<16*1024*1024&&await crc(data)===checksum)
  return JSON.parse(await data.text())
 }
 const manifest=await metadata('manifest.json')
 const {session}=await metadata('match.json')
 valid(manifest.format==='InkFrame/1'&&typeof session.id==='string'&&id.test(session.id)&&session.id===manifest.sessionId&&uint(session.started))
 valid(session.ended===undefined||uint(session.ended))
 valid(session.set===undefined||uint(session.set)&&session.set>0)
 const rows=manifest.rallies
 valid(Array.isArray(rows)&&rows.length>0&&rows.length<=10000)
 const ids=new Set(),numbers=new Set(),clips=[]
 for(const r of rows){
  progress(clips.length+1,rows.length)
  valid(typeof r.id==='string'&&typeof r.clipId==='string'&&id.test(r.id)&&id.test(r.clipId)&&r.sessionId===session.id)
  valid(!ids.has(r.id)&&!ids.has(r.clipId)&&r.id!==r.clipId&&!numbers.has(r.n))
  ids.add(r.id);ids.add(r.clipId);numbers.add(r.n)
  valid([r.n,r.set,r.started,r.ended,r.duration,r.bytes].every(uint)&&r.n>0&&r.set>0)
  valid(typeof r.mime==='string'&&/^video\/(mp4|webm|quicktime)(;[ -~]{0,250})?$/i.test(r.mime)&&r.path===path(r))
  const {data,checksum}=await entry(r.path)
  valid(data.size===r.bytes&&r.crc32===checksum&&await crc(data)===checksum)
  clips.push(data.slice(0,data.size,r.mime))
 }
 const directory=new Blob(central)
 valid(await same(file.slice(pos),new Blob([directory,trailer(central.length,directory.size,pos)])))
 return {session,rows,clips}
}

// Never truncate a nonempty destination. Reopen after close and compare every byte.
export async function writeVerified(handle,blob){
 if((await handle.getFile()).size)throw new DOMException('Occupied','InvalidModificationError')
 const writer=await handle.createWritable({mode:'exclusive'})
 try{
  if((await handle.getFile()).size)throw new DOMException('Occupied','InvalidModificationError')
  for(let i=0;i<blob.size;i+=step)await writer.write(blob.slice(i,i+step))
  await writer.close()
 }catch(e){try{await writer.abort()}catch{}throw e}
 if(!await same(blob,await handle.getFile()))throw new DOMException('Readback','DataError')
}
export async function freshFile(dir,name){
 for(let i=0;i<10;i++){
  const candidate=i?crypto.randomUUID()+'-'+name:name
  try{await dir.getFileHandle(candidate)}
  catch(e){
   if(e.name!=='NotFoundError')throw e
   return dir.getFileHandle(candidate,{create:true})
  }
 }
 throw new Error('Name collision')
}
