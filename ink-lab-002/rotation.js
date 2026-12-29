// The six slots are indexed by zone minus one. R is the setter's current zone.
// Point snapshots are immutable so substitutions never rewrite older rallies.
function validRotation(r, roster){
 return r==null || (Array.isArray(r.slots)&&r.slots.length===6&&
  new Set(r.slots).size===6&&r.slots.every(n=>typeof n==='string'&&/^\d{1,3}$/.test(n)&&(!roster||roster.includes(n)))&&
  Number.isInteger(r.zone)&&r.zone>=1&&r.zone<=6&&typeof r.serving==='boolean');
}
function rotate(r){
 return {...r, slots:[...r.slots.slice(1),r.slots[0]],zone:r.zone===1?6:r.zone-1};
}
function afterRally(r,side){
 if(!r)return null;
 const serving=side===0;
 return {...(serving&&!r.serving?rotate(r):r),serving};
}
function setupRotation(el,roster,players,r){
 const names=new Map((players||[]).map(p=>[p.number,p.name]));
 const options=roster.map(n=>'<option value="'+esc(n)+'">#'+esc(n)+' '+esc(names.get(n))+'</option>').join('');
 const setter=players?.find(p=>p.position==='Rozgrywający'&&roster.includes(p.number));
 el.innerHTML=`
 <label class="track"><input type="checkbox" class="enabled"> ${tr('Śledź rotację','Track rotations')}</label>
 <div class="rotationFields" hidden>
  <p>${tr('Wybierz szóstkę. R to strefa rozgrywającego.','Choose six players. R is the setter’s zone.')}</p>
  <div class="six">${[4,3,2,5,6,1].map(z=>`<label>Z${z}<select data-slot="${z}" aria-label="Z${z}"><option value="">—</option>${options}</select></label>`).join('')}</div>
  <div class="toolbar">
   <label>${tr('Rozgrywający','Setter')} <select class="setter">${[1,2,3,4,5,6].map(z=>'<option value="'+z+'">Z'+z+'</option>').join('')}</select></label>
   <label>${tr('Zagrywa','Serving')} <select class="server"><option value="our">${sideName('our')}</option><option value="opp">${sideName('opp')}</option></select></label>
   <button type="button" class="rotate">${tr('Obróć ↻','Rotate ↻')}</button>
  </div>
  <small>${tr('Z2 → Z1 po odzyskaniu zagrywki. Wynik zmieniaj przyciskami +1.','Z2 → Z1 on winning back serve. Use +1 to score each rally.')}</small>
 </div>`;
 const enable=el.querySelector('.enabled'),fields=el.querySelector('.rotationFields');
 enable.checked=!!r;
 enable.onchange=()=>fields.hidden=!enable.checked;
 enable.onchange();
 const write=value=>{
  el.querySelectorAll('[data-slot]').forEach(s=>s.value=value.slots[Number(s.dataset.slot)-1]||'');
  el.querySelector('.setter').value=value.zone;
  el.querySelector('.server').value=value.serving?'our':'opp';
 };
 write(r||{slots:[],zone:1,serving:true});
 if(setter&&!r)el.querySelectorAll('[data-slot]').forEach(s=>s.onchange=()=>{
  if(s.value===setter.number)el.querySelector('.setter').value=s.dataset.slot;
 });
 el.querySelector('.rotate').onclick=()=>write(rotate(readRotation(el)));
}
function readRotation(el){
 if(!el.querySelector('.enabled')?.checked)return null;
 return {slots:[1,2,3,4,5,6].map(z=>el.querySelector('[data-slot="'+z+'"]').value),
  zone:Number(el.querySelector('.setter').value),serving:el.querySelector('.server').value==='our'};
}
function syncSetup(roster){
 const el=$('initialRotation');
 const current=readRotation(el);
 const numbers=[...new Set(roster.split(/[,;\s]+/).filter(n=>/^\d{1,3}$/.test(n)).map(n=>String(Number(n))))];
 setupRotation(el,numbers,team.players,current);
}
function rotationError(){
 return tr('Wybierz sześć różnych numerów z kadry lub wyłącz śledzenie rotacji.','Choose six different roster numbers or turn rotation tracking off.');
}
function drawRotation(){
 const r=db.rotation;
 $('rotationButton').textContent=r?'R'+r.zone+' · '+(r.serving?tr('Zagrywa #','Serving #')+r.slots[0]:tr('Przyjęcie','Receiving'))+' ↻':tr('＋ Rotacja','＋ Rotation');
 document.querySelectorAll('.zone.our .zone-label').forEach(label=>{
  const z=Number(label.parentElement.dataset.key.slice(-1));
  label.textContent=sideName('our')+' · Z'+z+(r?'  ·  #'+r.slots[z-1]:'');
 });
}
function editRotation(next){
 if(!flushAll())return;
 const initial=db.startRotation||db.rotation;
 const r=next&&initial?{...initial,serving:!initial.serving}:db.rotation;
 $('rotationTitle').textContent=next?tr('Nowy set','New set')+' · '+(db.set+1):tr('Rotacja i zmiany','Rotation and substitutions');
 $('rotationHint').textContent=next?tr('Sprawdź szóstkę i pierwszą zagrywkę przed startem.','Check the starting six and first serve before starting.'):tr('Zmiany dotyczą kolejnych akcji.','Changes apply to upcoming rallies.');
 setupRotation($('liveRotation'),db.rosters.our,db.players,r);
 $('rotationError').textContent='';
 $('rotationSave').textContent=next?tr('Rozpocznij set','Start set'):tr('Zastosuj','Apply');
 $('rotationSave').onclick=()=>{
  const value=readRotation($('liveRotation'));
  if(!validRotation(value,db.rosters.our)){$('rotationError').textContent=rotationError();return;}
  if(next){
   db.set++;db.score=[0,0];$('setFilter').value='';
  }
  if(!db.score.some(Boolean))db.startRotation=value;
  db.rotation=value;
  $('rotationDialog').close();
  save();renderReport();
 };
 $('rotationDialog').showModal();
}
$('rotationButton').onclick=()=>editRotation(false);
$('nextSet').onclick=()=>editRotation(true);
$('rotationCancel').onclick=()=>$('rotationDialog').close();

function rotationReport(filter){
 const rallies=db.points.filter(p=>!filter.set||p.set===filter.set);
 const tracked=rallies.filter(p=>p.rotation);
 const heading='<h3>'+tr('Rotacje drużyny','Team rotations')+'</h3>';
 if(!tracked.length)return heading+'<p>'+tr('Brak akcji z rotacją. Włącz ją obok wyniku.','No tracked rallies. Enable rotations next to the score.')+'</p>';
 const groups=Array.from({length:6},(_,i)=>{
  const points=tracked.filter(p=>p.rotation.zone===i+1);
  const win=points.filter(p=>!p.side).length,loss=points.length-win;
  return {r:'R'+(i+1),points,win,loss,rate:win/points.length};
 });
 const percentage=n=>Math.round(100*n)+'%';
 function rate(points){
  return points.length?percentage(points.filter(p=>!p.side).length/points.length)+' ('+points.length+')':'—';
 }
 const ordered=groups.filter(g=>g.points.length).sort((a,b)=>b.rate-a.rate);
 const best=ordered[0].rate,worst=ordered.at(-1).rate;
 const ranks=value=>ordered.filter(g=>g.rate===value).map(g=>g.r+' ('+g.win+'/'+g.points.length+')').join(', ')+' · '+percentage(value);
 const highlights=best>worst?'<p>'+tr('Najwyższy % wygranych','Highest win rate')+' '+ranks(best)+'  /  '+tr('najniższy','lowest')+' '+ranks(worst)+'</p>':'';
 return heading+'<small>'+tr('Akcje z rotacją','Tracked rallies')+' '+tracked.length+'/'+rallies.length+' · '+tr('R = strefa rozgrywającego na początku akcji. W nawiasach liczba akcji.','R = setter zone at rally start. Rally counts in brackets.')+'</small>'+
  highlights+'<div class="tablescroll"><table><thead><tr><th>R</th><th>N</th><th>+/−</th><th>Δ</th><th>'+tr('Wygrane','Won')+'</th><th>'+tr('Przyjęcie','Receiving')+'</th><th>'+tr('Zagrywka','Serving')+'</th></tr></thead><tbody>'+
  groups.map(g=>'<tr><th>'+g.r+'</th><td>'+g.points.length+'</td><td>'+g.win+' / '+g.loss+'</td><td>'+(g.win-g.loss)+'</td><td>'+(g.points.length?percentage(g.rate):'—')+'</td><td>'+rate(g.points.filter(p=>!p.rotation.serving))+'</td><td>'+rate(g.points.filter(p=>p.rotation.serving))+'</td></tr>').join('')+'</tbody></table></div>';
}
