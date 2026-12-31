// Actions happen between rallies. A score identifies the boundary within a set.
// Before/after snapshots let undo restore the formation without replaying a set.
function actionLabel(kind){
 if(kind==='correction')return tr('Korekta','Correction');
 if(kind==='timeout')return tr('T','TO');
 if(kind==='sub')return tr('ZM','SUB');
 return tr('Ustawienie','Lineup');
}
function latestAction(){
 const last=db.actions.at(-1);
 return last?.set===db.set&&(last.pointCount==null||last.pointCount===db.points.length)&&last.score.every((n,i)=>n===db.score[i])?last:null;
}
function recordAction(kind,side,fields={}){
 db.actions.push({kind,side,pointCount:db.points.length,set:db.set,score:[...db.score],time:new Date().toISOString(),...fields});
}
function undoLast(){
 if(!flushAll())return;
 const event=latestAction();
 if(event){
  db.actions.pop();
  if(event.kind==='correction'){
   renumberSet(event.beforeSet);
   db.score=event.beforeScore;
  }
  if(Object.hasOwn(event,'before'))db.rotation=event.before;
 }else{
  const i=db.points.findLastIndex(p=>p.set===db.set);
  if(i<0)return;
  const point=db.points.splice(i,1)[0];
  if(point.errorSource){
   const source=db.entries.find(e=>e.id===point.errorSource);
   if(source){source.scoreUndone=true;source.rev++;}
  }
  db.rotation=point.rotation||null;
  db.score[point.side]=Math.max(0,db.score[point.side]-1);
 }
 // A roster edit between rallies can remove a player who is restored by undo.
 if(db.rotation){
  const restored=[...db.rotation.slots];
  if(db.rotation.libero)restored.push(db.rotation.libero.number);
  db.rosters.our=[...new Set([...db.rosters.our,...restored])];
  $('rosterOur').value=db.rosters.our.join(',');
  updateQuick();
 }
 save();
 renderReport();
}
function actionText(a){
 if(a.kind==='correction')return actionLabel(a.kind)+' · '+a.beforeScore.join(':')+' → '+a.score.join(':');
 const team=sideName(a.side);
 const players=a.kind==='sub'?' · #'+a.out+' → #'+a.incoming:'';
 return actionLabel(a.kind)+' · '+team+players;
}
function drawActions(){
 const last=latestAction();
 $('undoPoint').textContent=last?tr('Cofnij ','Undo ')+actionLabel(last.kind):tr('Cofnij punkt','Undo point');
 const actions=db.actions.filter(a=>a.set===db.set);
 for(const kind of ['timeout','sub']){
  const button=$(kind+'Button');
  const counts=['our','opp'].map(side=>actions.filter(a=>a.kind===kind&&a.side===side).length);
  button.querySelector('small').textContent=counts.join(' · ');
 }
 const recent=actions.at(-1);
 $('lastAction').textContent=recent?recent.score.join(':')+' · '+actionText(recent):'';
}
function selectPlayer(id,numbers,side){
 const input=$(id);
 input.replaceChildren(new Option('—',''));
 for(const n of numbers)input.add(new Option(playerLabel(side,n),n));
}
function openAction(kind){
 if(!flushAll())return;
 const dialog=$('actionDialog');
 const isSub=kind==='sub';
 $('actionTitle').textContent=(isSub?tr('Zmiana','Substitution'):tr('Przerwa','Timeout'))+' · '+db.score.join(':');
 $('actionError').textContent='';
 $('subFields').hidden=!isSub;
 $('confirmSub').hidden=!isSub;
 let side='our';
 function pick(team){
  side=team;
  const tracked=side==='our'&&db.rotation;
  const roster=db.rosters[side];
  const departing=tracked?tracked.slots:roster;
  const incoming=tracked?roster.filter(n=>!tracked.slots.includes(n)&&n!==tracked.libero?.number):roster;
  for(const button of dialog.querySelectorAll('[data-team]')){
   button.setAttribute('aria-pressed',String(side===button.dataset.team));
  }
  $('subOut').hidden=$('subIn').hidden=!roster.length;
  $('manualOut').hidden=$('manualIn').hidden=!!roster.length;
  selectPlayer('subOut',departing,side);
  selectPlayer('subIn',incoming,side);
  $('manualOut').value=$('manualIn').value='';
  $('actionError').textContent='';
  $('subHint').textContent=tracked?.libero?.covered?
   tr('Aby przeprowadzić zmianę na pozycji libero, wybierz zawodnika, którego zastępuje.','To substitute in the libero’s slot, select the regular player.')+' '+liberoStatus(tracked):'';
  $('confirmSub').disabled=!!tracked&&!incoming.length;
  if($('confirmSub').disabled)$('actionError').textContent=tr('Brak rezerwowych. Dodaj numer w ustawieniach meczu.','No substitutes available. Add a number in match settings.');
 }
 function finish(){
  dialog.close();
  save();
  renderReport();
 }
 for(const button of dialog.querySelectorAll('[data-team]')){
  const team=button.dataset.team;
  button.textContent=sideName(team);
  button.removeAttribute('aria-pressed');
  button.onclick=()=>{
   if(isSub)return pick(team);
   recordAction(kind,team);
   finish();
  };
 }
 if(isSub)pick('our');
 $('confirmSub').onclick=()=>{
  const read=id=>{
   const field=$(id);
   if(!field.hidden)return field.value;
   const raw=$(id==='subOut'?'manualOut':'manualIn').value.trim();
   return /^\d{1,3}$/.test(raw)?String(Number(raw)):'';
  };
  const out=read('subOut'),incoming=read('subIn');
  if(!out||!incoming||out===incoming){
   $('actionError').textContent=tr('Wybierz dwa różne numery.','Choose two different numbers.');
   return;
  }
  const fields={out,incoming};
  if(side==='our'&&db.rotation){
   const before=db.rotation;
   const replace=n=>n===out?incoming:n;
   const after={...before,slots:before.slots.map(replace)};
   if(before.libero){
    // Coverage follows the regular player's place in the rotation.
    const l=before.libero;
    after.libero={...l,targets:l.targets.map(replace),covered:replace(l.covered)};
   }
   if(!before.slots.includes(out)||!validRotation(after,db.rosters.our)){
    $('actionError').textContent=rotationError(after);
    return;
   }
   fields.before=before;
   fields.after=after;
   db.rotation=after;
  }
  recordAction(kind,side,fields);
  finish();
 };
 dialog.showModal();
}
for(const kind of ['timeout','sub']){
 const button=$(kind+'Button');
 button.querySelector('b').textContent=actionLabel(kind);
 button.onclick=()=>openAction(kind);
}
$('actionCancel').onclick=()=>$('actionDialog').close();
$('undoPoint').onclick=undoLast;
$('wheel').onclick=()=>editRotation(false);


// Count rallies from actual on-court snapshots only. A recorded contact still
// identifies a participant if rotation tracking was off or on the other side.
function playerAppearances(events,filter){
 const rows=new Map();
 function add(set,side,number,score,reason){
  if(filter.side&&filter.side!==side||filter.set&&filter.set!==set)return;
  const id=[set,side,number].join('|');
  let row=rows.get(id);
  if(!row){
   row={set,side,number,contacts:0,rallies:0,won:0};
   rows.set(id,row);
  }
  const index=score?score[0]+score[1]:Infinity;
  if(row.index===undefined||index<row.index){
   Object.assign(row,{index,score,reason});
  }
  return row;
 }
 function includeLineup(set,r,score,reason){
  for(const number of onCourt(r))add(set,'our',number,score,number===r.libero?.number?'L':reason);
 }
 for(const [key,r] of Object.entries({...db.starts,[db.set]:db.startRotation})){
  if(!r)continue;
  const set=Number(key);
  for(const n of r.slots)add(set,'our',n,[0,0],'starter');
  includeLineup(set,r,[0,0],'starter');
 }
 for(const a of db.actions){
  if(a.kind==='sub'){
   add(a.set,a.side,a.out,a.score,tr('Zejście','Off'));
   add(a.set,a.side,a.incoming,a.score,actionLabel('sub'));
  }
  if(a.after)includeLineup(a.set,a.after,a.score,actionLabel(a.kind));
 }
 const scores=new Map();
 for(const point of db.points){
  const score=point.score||scores.get(point.set)||[0,0];
  for(const n of onCourt(point.rotation)){
   const row=add(point.set,'our',n,score,n===point.rotation.libero?.number?'L':tr('Na boisku','On court'));
   if(row){
    row.rallies++;
    if(point.side===0)row.won++;
   }
  }
  const next=[...score];
  next[point.side]++;
  scores.set(point.set,next);
 }
 // The upcoming lineup can already have a new libero before the next point.
 includeLineup(db.set,db.rotation,db.score,tr('Na boisku','On court'));
 for(const event of events){
  for(const n of event.members){
   const row=add(event.set,event.side,n,event.score,tr('Kontakt','Touch'));
   if(row)row.contacts++;
  }
 }
 return [...rows.values()].sort((a,b)=>a.set-b.set||Number(a.side==='opp')-Number(b.side==='opp')||Number(a.number)-Number(b.number));
}
function detailTable(title,labels,rows,cls){
 if(!rows.length)return '';
 const head=labels.map(label=>'<th>'+esc(label)+'</th>').join('');
 const body=rows.map(row=>'<tr>'+row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('');
 return '<h3>'+title+'</h3><div class="tablescroll"><table class="'+cls+'"><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
function participationReport(rows,filter){
 const actions=db.actions.filter(a=>['timeout','sub'].includes(a.kind)&&(!filter.set||filter.set===a.set)&&(!filter.side||filter.side===a.side));
 // Sum the rally counts before calculating the match percentage. Short
 // appearances must not carry the same weight as a full set.
 const totals=new Map();
 for(const row of rows){
  if(!row.rallies)continue;
  const key=row.side+'|'+row.number;
  const total=totals.get(key);
  if(total){
   total.rallies+=row.rallies;
   total.won+=row.won;
  }else totals.set(key,{...row});
 }
 const singleSet=!!filter.set||matchScores().length===1;
 const headers=[tr('Zawodnik','Player')];
 if(singleSet)headers.push(tr('Pierwszy zapis','First recorded'));
 headers.push(tr('Akcje','Rallies'),tr('Wygr. / przegr.','Won / lost'),tr('Bilans','Net'),tr('Wygrane %','Win %'));
 const entries=Array.from(totals.values(),row=>{
  const lost=row.rallies-row.won;
  const net=row.won-lost;
  const cells=[playerLabel(row.side,row.number)];
  if(singleSet){
   const starter=row.reason==='starter';
   cells.push(starter?tr('Wyjściowa szóstka','Starting six'):row.reason+' '+row.score.join(':'));
  }
  cells.push(row.rallies,row.won+' / '+lost,net>0?'+'+net:net,Math.round(100*row.won/row.rallies)+'%');
  return cells;
 });
 const participation=detailTable(tr('Wpływ zawodnika na wynik','On-court performance'),headers,entries,'participation');
 const log=actions.map(a=>[a.set,a.score.join(':'),sideName(a.side),actionLabel(a.kind),
  a.kind==='sub'?'#'+a.out+' / #'+a.incoming:'—']);
 return participation+(participation?'<small>'+tr('Wynik drużyny w akcjach, w których zawodnik był na boisku.','Team results in tracked rallies with the player on court.')+'</small>':'')+
  detailTable(tr('Przerwy i zmiany','Timeouts and substitutions'),
   ['Set',tr('Wynik','Score'),tr('Strona','Side'),tr('Typ','Type'),tr('Schodzi / wchodzi','Out / in')],log,'actionHistory');
}

// Keep the controls next to the scoreboard when the notes panel stacks below the court.
const compactLayout=matchMedia('(max-width:760px)');
function placeMatchTools(){
 const anchor=compactLayout.matches?$('entryMode'):$('quick');
 anchor.before($('matchTools'),$('lastAction'));
}
compactLayout.addEventListener('change',placeMatchTools);
placeMatchTools();

// An entry belongs to the rally open when it was written. Older exports
// lack rallyIndex and already used a separately maintained scoreboard.
function scoreRally(side,errorSource){
 db.points.push({set:db.set,side,score:[...db.score],rotation:db.rotation,
  time:new Date().toISOString(),errorSource});
 db.rotation=afterRally(db.rotation,side);
 db.score[side]++;
}
function syncErrorPoint(entry){
 if(entry.rallyIndex==null)return;
 const error=entry.state!=='deleted'&&Ink.parseBatch(entry.code)?.some(x=>x.parsed.skill==='E');
 const point=db.points[entry.rallyIndex];
 if(point?.errorSource===entry.id){
  if(error)return;
  if(point===db.points.at(-1)&&point.set===db.set&&!latestAction()&&!db.setEnded){
   db.points.pop();
   db.score=[...point.score];
   db.rotation=point.rotation||null;
  }else{
   delete point.errorSource;
   alert(tr('Poprawiono zapis. Sprawdź historyczny wynik w Korekcie.','Note corrected. Check the historical score in Edit.'));
  }
  return;
 }
 if(!error||entry.scoreUndone||db.setEnded||entry.set!==db.set||
    entry.rallyIndex!==db.points.length||!entry.score.every((n,i)=>db.score[i]===n))return;
 scoreRally(entry.side==='our'?1:0,entry.id);
}
