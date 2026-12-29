// Slots always contain the six regular players in Z1..Z6 order. The libero
// temporarily covers a back-row slot. Keep both identities in rally snapshots.
function validRotation(r, roster){
 if(r==null)return true;
 const allowed=n=>typeof n==='string'&&/^\d{1,3}$/.test(n)&&(!roster||roster.includes(n));
 if(!Array.isArray(r.slots)||r.slots.length!==6||new Set(r.slots).size!==6||
    !r.slots.every(allowed)||!Number.isInteger(r.zone)||r.zone<1||r.zone>6||
    typeof r.serving!=='boolean')return false;
 const l=r.libero;
 return l==null||(allowed(l.number)&&!r.slots.includes(l.number)&&
  Array.isArray(l.targets)&&l.targets.length>0&&l.targets.length<=2&&
  new Set(l.targets).size===l.targets.length&&l.targets.every(n=>r.slots.includes(n))&&
  (l.covered===null||l.targets.includes(l.covered)&&eligible(r,l.covered)));
}
function eligible(r,number){
 const zone=r.slots.indexOf(number)+1;
 return zone===5||zone===6||(zone===1&&!r.serving);
}
function withLibero(r,previous=null){
 if(!r?.libero)return r;
 const l=r.libero;
 // A libero leaving for the front row waits a rally before covering another slot.
 const candidates=previous?[previous]:l.targets;
 const covered=candidates.find(n=>l.targets.includes(n)&&eligible(r,n))||null;
 return {...r,libero:{...l,covered}};
}
function onCourt(r){
 if(!r)return [];
 return r.slots.map(n=>r.libero?.covered===n?r.libero.number:n);
}
function rotate(r,step=1){
 const shift=step===1?1:5;
 const slots=r.slots.slice(shift).concat(r.slots.slice(0,shift));
 return {...r,slots,zone:(r.zone+5-shift)%6+1};
}
function afterRally(r,side){
 if(!r)return null;
 const serving=side===0;
 const next=serving&&!r.serving?rotate(r):r;
 return withLibero({...next,serving},r.libero?.covered);
}
function setupRotation(el,roster,players=[],r){
 const names=new Map(players.map(p=>[p.number,p.name]));
 const options=roster.map(n=>'<option value="'+esc(n)+'">#'+esc(n)+' '+esc(names.get(n))+'</option>').join('');
 const byRole=role=>players.filter(p=>p.position===role&&roster.includes(p.number)).map(p=>p.number);
 const setters=byRole('Rozgrywający');
 const middles=byRole('Środkowy');
 const liberos=byRole('Libero');
 el.innerHTML=`
 <label class="track"><input type="checkbox" class="enabled"> ${tr('Śledź rotację','Track rotations')}</label>
 <div class="rotationFields" hidden>
  <p>${tr('Wybierz szóstkę bez libero. R to strefa rozgrywającego.','Choose six regular players. R is the setter’s zone.')}</p>
  <div class="six">${[4,3,2,5,6,1].map(z=>`<label>Z${z}<select data-slot="${z}" aria-label="Z${z}"><option value="">—</option>${options}</select></label>`).join('')}</div>
  <div class="toolbar">
   <label>${tr('Rozgrywający','Setter')} <select class="setter">${[1,2,3,4,5,6].map(z=>'<option value="'+z+'">Z'+z+'</option>').join('')}</select></label>
   <label>${tr('Zagrywa','Serving')} <select class="server"><option value="our">${esc(sideName('our'))}</option><option value="opp">${sideName('opp')}</option></select></label>
   <button type="button" class="reverse" aria-label="${tr('Obróć w lewo','Rotate counterclockwise')}">↺</button>
   <button type="button" class="rotate" aria-label="${tr('Obróć w prawo','Rotate clockwise')}">↻</button>
  </div>
  <div class="coverOptions">
   <label>Libero <select class="liberoNumber"><option value="">${tr('Wył.','Off')}</option>${options}</select></label>
   ${[1,2].map(i=>`<label class="targetLabel">${tr('Za','For')} · ${i}<select class="cover"><option value="">—</option>${options}</select></label>`).join('')}
  </div>
  <small class="liberoHint" aria-live="polite"></small>
 </div>`;
 const enable=el.querySelector('.enabled'),fields=el.querySelector('.rotationFields');
 const libero=el.querySelector('.liberoNumber'),covers=[...el.querySelectorAll('.cover')];
 const setter=el.querySelector('.setter'),server=el.querySelector('.server');
 const slots=[...el.querySelectorAll('[data-slot]')];
 const preview=()=>{
  for(const label of el.querySelectorAll('.targetLabel'))label.hidden=!libero.value;
  const value=readRotation(el);
  const hint=el.querySelector('.liberoHint');
  if(!libero.value){
   hint.textContent=tr('Wybierz libero, aby włączać go automatycznie w drugiej linii.','Choose a libero for automatic back-row replacements.');
  }else if(!validRotation(value,roster)){
   hint.textContent=rotationError(value);
  }else if(value?.libero?.covered){
   hint.textContent=liberoStatus(value);
  }else{
   hint.textContent=tr('Libero czeka. Zawodnik w Z1 wykonuje własną zagrywkę.','Libero waiting. The regular player serves in Z1.');
  }
 };
 function write(value){
  for(const s of slots)s.value=value.slots[Number(s.dataset.slot)-1]||'';
  setter.value=value.zone;
  server.value=value.serving?'our':'opp';
 }
 enable.checked=!!r;
 fields.hidden=!enable.checked;
 write(r||{slots:[],zone:1,serving:true});
 libero.value=r?r.libero?.number||'':liberos.length===1&&middles.length?liberos[0]:'';
 covers.forEach((s,i)=>s.value=r?.libero?.targets[i]||'');
 enable.onchange=()=>{fields.hidden=!enable.checked;preview();};
 for(const s of slots)s.onchange=()=>{
  if(setters.includes(s.value))setter.value=s.dataset.slot;
  if(libero.value){
   const selected=slots.map(slot=>slot.value);
   for(const cover of covers)if(!selected.includes(cover.value))cover.value='';
   if(middles.includes(s.value)&&!covers.some(c=>c.value===s.value)){
    const empty=covers.find(c=>!c.value);
    if(empty)empty.value=s.value;
   }
  }
  preview();
 };
 libero.onchange=()=>{
  if(libero.value&&!covers.some(c=>c.value)){
   const targets=middles.filter(n=>slots.some(slot=>slot.value===n));
   covers.forEach((s,i)=>s.value=targets[i]||'');
  }
  preview();
 };
 for(const s of [...covers,server])s.onchange=preview;
 for(const [css,step] of [['.rotate',1],['.reverse',-1]]){
  el.querySelector(css).onclick=()=>{write(rotate(readRotation(el),step));preview();};
 }
 preview();
}
function readRotation(el){
 if(!el.querySelector('.enabled')?.checked)return null;
 const number=el.querySelector('.liberoNumber').value;
 const targets=Array.from(el.querySelectorAll('.cover'),s=>s.value).filter(Boolean);
 return withLibero({
  slots:[1,2,3,4,5,6].map(z=>el.querySelector('[data-slot="'+z+'"]').value),
  zone:Number(el.querySelector('.setter').value),
  serving:el.querySelector('.server').value==='our',
  libero:number?{number,targets}:null
 });
}
function syncSetup(roster){
 const el=$('initialRotation');
 const current=readRotation(el);
 const numbers=[...new Set(roster.split(/[,;\s]+/).filter(n=>/^\d{1,3}$/.test(n)).map(n=>String(Number(n))))];
 const sameTeam=!team.name||team.name===$('teamName').value.trim();
 setupRotation(el,numbers,sameTeam?team.players:[],current);
}
function rotationError(r){
 if(r?.libero)return tr('Wybierz szóstkę bez libero oraz jednego lub dwóch zawodników z tej szóstki do zastąpienia.','Choose six regular players and one or two of them for the libero to replace.');
 return tr('Wybierz sześć różnych numerów z kadry lub wyłącz śledzenie rotacji.','Choose six different roster numbers or turn rotation tracking off.');
}
function liberoStatus(r){
 const l=r.libero;
 return 'L #'+l.number+(l.covered?tr(' za #',' for #')+l.covered+' · Z'+(r.slots.indexOf(l.covered)+1):tr(' · czeka',' · waiting'));
}
function drawRotation(){
 const r=db.rotation;
 const actual=onCourt(r);
 $('rotationButton').textContent=r?'R'+r.zone+' · '+(r.serving?tr('Zagrywa #','Serving #')+actual[0]:tr('Przyjęcie','Receiving'))+' ↻':tr('＋ Rotacja','＋ Rotation');
 document.querySelectorAll('.zone.our .zone-label').forEach(label=>{
  const z=Number(label.parentElement.dataset.key.slice(-1));
  const n=actual[z-1];
  label.textContent=sideName('our')+' · Z'+z+(r?'  ·  '+(n===r.libero?.number?'L ':'')+'#'+n:'');
 });
 const wheel=$('wheel');
 wheel.hidden=!r;
 if(r){
  wheel.innerHTML=[4,3,2,1,6,5].map(z=>{
   const n=actual[z-1];
   const isLibero=n===r.libero?.number;
   const server=z===1&&r.serving;
   return `<span class="wheelSlot ${isLibero?'libero':server?'serving':''}" data-zone="${z}"><small>Z${z}</small>${isLibero?'L':''}${n}</span>`;
  }).join('')+'<b>R'+r.zone+'</b>';
  wheel.setAttribute('aria-label',tr('Ustawienie','Lineup')+' R'+r.zone+' · '+actual.map((n,i)=>'Z'+(i+1)+' #'+n).join(', '));
 }
 $('liberoStatus').textContent=r?.libero?liberoStatus(r):'';
 drawActions();
}
// Final scores are independent of the tracked rally sample. Old exports only
// have rally logs, so reconstruct those sets until a saved score is available.
function matchScores(){
 const scores=new Map();
 for(const p of db.points){
  if(!scores.has(p.set))scores.set(p.set,[0,0]);
  scores.get(p.set)[p.side]++;
 }
 for(const item of [...db.entries,...db.actions]){
  if(!scores.has(item.set))scores.set(item.set,[0,0]);
 }
 for(const [set,score] of Object.entries(db.finalScores))scores.set(Number(set),score);
 scores.set(db.set,db.score);
 return [...scores].sort(([a],[b])=>a-b);
}
function lastClosedSet(){
 return Math.max(0,...matchScores().map(([n])=>n).filter(n=>n<db.set),...Object.keys(db.starts).map(Number));
}
function renumberSet(number){
 const old=db.set;
 if(old===number)return;
 for(const entry of db.entries){
  if(entry.set===old){entry.set=number;entry.rev++;}
 }
 for(const item of [...db.points,...db.actions])if(item.set===old)item.set=number;
 db.set=number;
 if($('setFilter').value===String(old))$('setFilter').replaceChildren(new Option(number,number));
}
function updateMatchControls(){
 const closed=db.setEnded;
 for(const el of document.querySelectorAll('[data-point],#undoPoint,#subButton,#timeoutButton,#quickMode,#penMode'))el.disabled=closed;
 $('court').classList.toggle('closed',closed);
 $('court').setAttribute('aria-disabled',String(closed));
 $('setBreak').hidden=!closed;
 $('entryMode').hidden=closed;
 $('nextSet').disabled=db.set>=1000;
 $('set').textContent=tr('Set ','Set ')+db.set+'  ·  '+tr('Korekta','Edit');
}
function editRotation(next){
 if(!flushAll())return;
 const initial=db.startRotation||db.rotation;
 const r=next&&initial?{...initial,serving:!initial.serving}:db.rotation;
 const dialog=$('rotationDialog');
 $('rotationTitle').textContent=next?tr('Nowy set','New set')+' · '+(db.set+1):tr('Kontrola meczu','Match controls');
 $('rotationHint').textContent=next?tr('Sprawdź szóstkę i pierwszą zagrywkę przed startem.','Check the starting six and first serve before starting.'):
  tr('Korekta wyniku nie zmienia zapisanych akcji. Zmianę zawodnika zapisz przez ZM.','Edits keep recorded rallies intact. Use SUB for substitutions.');
 $('scoreEditor').hidden=next;
 $('editHomeName').textContent=sideName('our');
 $('editAwayName').textContent=db.fixture?.opponent||sideName('opp');
 $('editHome').value=db.score[0];
 $('editAway').value=db.score[1];
 $('editSet').value=db.set;
 $('editSet').min=lastClosedSet()+1;
 $('endSet').hidden=next;
 $('endSet').textContent=db.setEnded?tr('Wznów set','Reopen set'):tr('Zakończ set','End set');
 $('advanceSet').hidden=next||db.set>=1000;
 $('advanceSet').textContent=db.setEnded?tr('Nowy set →','New set →'):tr('Zakończ i przejdź dalej →','End and set up next →');
 setupRotation($('liveRotation'),db.rosters.our,db.players||[],r);
 $('rotationError').textContent='';
 $('rotationSave').textContent=next?tr('Rozpocznij set','Start set'):tr('Zastosuj','Apply');
 function commit(closeSet){
  let value=readRotation($('liveRotation'));
  if(!validRotation(value,db.rosters.our)){$('rotationError').textContent=rotationError(value);return false;}
  if(next){
   if(db.startRotation)db.starts[db.set]=db.startRotation;
   db.finalScores[db.set]=[...db.score];
   db.set++;
   db.score=[0,0];
   db.setEnded=false;
   $('setFilter').value='';
   db.startRotation=value;
  }else{
   if(!$('editSet').checkValidity()){
    $('rotationError').textContent=tr('Wybierz numer seta po ostatnim zakończonym secie. Minimum ','Choose a set after the last completed set. Minimum ')+$('editSet').min;
    return false;
   }
   if(!$('editHome').checkValidity()||!$('editAway').checkValidity()){
    $('rotationError').textContent=tr('Wpisz wyniki od 0 do 999.','Enter scores from 0 to 999.');
    return false;
   }
   const number=$('editSet').valueAsNumber;
   const score=[$('editHome').valueAsNumber,$('editAway').valueAsNumber];
   const beforeSet=db.set,beforeScore=db.score;
   // Editing just the scoreboard must preserve temporary libero absences.
   const formation=rot=>rot&&[...rot.slots,rot.zone,rot.serving,rot.libero?.number,...(rot.libero?.targets||[])].join('|');
   const moved=formation(value)!==formation(db.rotation||null);
   if(!moved)value=db.rotation||null;
   const corrected=number!==db.set||score.some((n,i)=>n!==db.score[i]);
   if(corrected){
    renumberSet(number);
    db.score=score;
    recordAction('correction','our',{beforeScore,beforeSet,before:db.rotation||null,after:value});
   }else if(!db.score.some(Boolean)&&!db.actions.some(a=>a.set===db.set)&&!db.points.some(p=>p.set===db.set)){
    db.startRotation=value;
   }else if(moved){
    recordAction('adjust','our',{before:db.rotation||null,after:value});
   }
   db.setEnded=closeSet;
  }
  db.rotation=value;
  renderReport();
  if(!save()){
   $('rotationError').textContent=tr('Brak miejsca na zapis. Pobierz kopię meczu.','Storage full. Download a match backup.');
   dialog.close();
   return false;
  }
  dialog.close();
  return true;
 }
 $('rotationSave').onclick=()=>commit(db.setEnded);
 $('endSet').onclick=()=>commit(!db.setEnded);
 $('advanceSet').onclick=()=>{
  if($('editSet').valueAsNumber>=1000){$('rotationError').textContent=tr('Osiągnięto limit setów.','Set limit reached.');return;}
  if(commit(true))editRotation(true);
 };
 dialog.showModal();
 dialog.scrollTop=0;
}
$('set').onclick=$('rotationButton').onclick=()=>editRotation(false);
$('nextSet').onclick=$('startNext').onclick=()=>editRotation(true);
$('reopenSet').onclick=()=>{db.setEnded=false;save();renderReport();};
$('rotationCancel').onclick=()=>$('rotationDialog').close();

function rotationReport(filter){
 const rallies=db.points.filter(p=>!filter.set||p.set===filter.set);
 const tracked=rallies.filter(p=>p.rotation);
 const heading='<h3 class="rotationHead">'+tr('Rotacje drużyny','Team rotations')+'</h3>';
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
  highlights+'<div class="tablescroll"><table class="rotationTable"><thead><tr><th>R</th><th>N</th><th>+/−</th><th>Δ</th><th>'+tr('Wygrane','Won')+'</th><th>'+tr('Przyjęcie','Receiving')+'</th><th>'+tr('Zagrywka','Serving')+'</th></tr></thead><tbody>'+
  groups.map(g=>'<tr><th>'+g.r+'</th><td>'+g.points.length+'</td><td>'+g.win+' / '+g.loss+'</td><td>'+(g.win-g.loss)+'</td><td>'+(g.points.length?percentage(g.rate):'—')+'</td><td>'+rate(g.points.filter(p=>!p.rotation.serving))+'</td><td>'+rate(g.points.filter(p=>p.rotation.serving))+'</td></tr>').join('')+'</tbody></table></div>';
}
