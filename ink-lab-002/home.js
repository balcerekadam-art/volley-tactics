const teamKey=BASE+':team';
const positions=['Rozgrywający','Przyjmujący','Środkowy','Atakujący','Libero','Uniwersalny'];
let team;

function playerLabel(side,number){
 const player=side==='our'&&db.players?.find(p=>p.number===number);
 return ['#'+number,player?.name,positionLabel(player?.position)].filter(Boolean).join(' · ');
}

function startHome(){
 team=JSON.parse(localStorage.getItem(teamKey))||{
  name:fullName(db.fixture),shortName:db.fixture?.shortName||'',
  players:db.players?.length?db.players:db.rosters.our.map(number=>({number,name:'',position:''}))
 };
 if(!['#live','#court'].includes(location.hash)||!hasMatch())showPage('home');
}

function showPage(page){
 const dialog=$('matchDialog');
 if(!dialog.open)dialog.showModal();
 history.replaceState(null,'',location.pathname+location.search);
 dialog.scrollTop=0;
 $('matchError').textContent='';
 for(const tab of document.querySelectorAll('.tabs button')){
  tab.setAttribute('aria-current',tab.dataset.page===page?'page':'false');
 }
 for(const name of ['home','team','archive','new']){
  $(name+'Page').hidden=page!==name&&!(page==='home'&&name==='archive');
 }
 $('closeMatches').hidden=page==='home'||!hasMatch();
 $('resume').hidden=!hasMatch();
 $('fileHint').hidden=page!=='archive';
 $('subtitle').textContent=hasMatch()?matchLabel(db.fixture):tr('Zapisuj zagrania na boisku i analizuj mecz.','Record plays on the court and analyse the match.');
 const label=teamLabel(team.name,team.shortName);
 for(const el of document.querySelectorAll('[data-club]'))el.textContent=label;
 const prefix=team.name&&team.name!==label?team.name+' · ':'';
 $('teamInfo').textContent=team.players.length?prefix+team.players.length+tr(' w kadrze',' on roster'):tr('Dodaj zawodników i pozycje','Add players and positions');
 if(page==='home'||page==='archive')listMatches(page==='home');
 if(page==='team'){
  showProfileSettings();
  $('clubName').value=team.name;
  $('clubShort').value=team.shortName||'';
  $('playerList').replaceChildren();
  team.players.forEach(addPlayer);
  if(!team.players.length)addPlayer();
 }
 if(page==='new'){
  const today=new Date();
  today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
  $('matchForm').reset();
  $('matchDate').value=today.toISOString().slice(0,10);
  $('teamName').value=team.name;
  $('matchShort').value=team.shortName||'';
  $('homeNumbers').value=(team.players.length?team.players.map(p=>p.number):db.rosters.our).join(', ');
  $('initialRotation').replaceChildren();
  renderLineup();
 }
}

function renderLineup(){
 syncSetup($('homeNumbers').value);
 updateServingLabel();
 const list=$('lineup');
 list.replaceChildren();
 if(team.name&&team.name!==$('teamName').value.trim())return;
 const selected=new Set($('homeNumbers').value.split(/[,;\s]+/).filter(Boolean).map(n=>String(Number(n))));
 for(const player of team.players){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=['#'+player.number,player.name,positionLabel(player.position)].filter(Boolean).join(' · ');
  button.setAttribute('aria-pressed',selected.has(player.number));
  button.onclick=()=>{
   if(selected.has(player.number))selected.delete(player.number);
   else selected.add(player.number);
   $('homeNumbers').value=[...selected].join(', ');
   renderLineup();
  };
  list.append(button);
 }
}
$('homeNumbers').oninput=renderLineup;
function updateServingLabel(){
 const option=$('initialRotation').querySelector('.server [value=our]');
 if(option)option.textContent=teamLabel($('teamName').value,$('matchShort').value);
}
$('matchShort').oninput=updateServingLabel;
$('teamName').oninput=()=>{
 if($('matchShort').value===team.shortName&&$('teamName').value.trim()!==team.name)$('matchShort').value='';
 renderLineup();
};

function resumeMatch(){
 if(!hasMatch())return;
 history.replaceState(null,'','#live');
 $('matchDialog').close();
 window.scrollTo(0,0);
}
$('matches').onclick=()=>showPage('home');
$('resume').onclick=$('closeMatches').onclick=resumeMatch;
$('matchDialog').oncancel=e=>{e.preventDefault();showPage('home');};
document.querySelectorAll('[data-page]').forEach(button=>button.onclick=()=>showPage(button.dataset.page));

function addPlayer(player={}){
 const row=document.createElement('div');
 row.className='playerRow';
 row.innerHTML=tr('<input aria-label="Numer" placeholder="13" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3">','<input aria-label="Number" placeholder="13" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3">')+
  tr('<input aria-label="Imię i nazwisko" maxlength="60" placeholder="Imię i nazwisko">','<input aria-label="Full name" maxlength="60" placeholder="Full name">')+
  tr('<select aria-label="Pozycja"><option value="">Wybierz pozycję</option></select>','<select aria-label="Position"><option value="">Choose position</option></select>')+
  tr('<button type="button" aria-label="Usuń z kadry">×</button>','<button type="button" aria-label="Remove player">×</button>');
 const [number,name,position,remove]=row.children;
 number.value=player.number||'';
 name.value=player.name||'';
 for(const role of positions)position.add(new Option(positionLabel(role),role));
 position.value=player.position||'';
 remove.onclick=()=>row.remove();
 $('playerList').append(row);
 return number;
}
$('addPlayer').onclick=()=>addPlayer().focus();
$('teamForm').onsubmit=event=>{
 event.preventDefault();
 const players=[];
 for(const row of $('playerList').children){
  const [number,name,position]=row.children;
  if(!number.value&&!name.value.trim()&&!position.value)continue;
  const id=String(Number(number.value));
  if(!number.value||players.some(p=>p.number===id)){
   $('matchError').textContent=tr('Każdy zawodnik potrzebuje unikalnego numeru.','Every player needs a unique number.');
   number.focus();
   return;
  }
  players.push({number:id,name:name.value.trim(),position:position.value});
 }
 const next={name:$('clubName').value.trim(),shortName:$('clubShort').value.trim(),players};
 try{localStorage.setItem(teamKey,JSON.stringify(next));}
 catch{$('matchError').textContent=tr('Brak miejsca na zapis drużyny.','No space to save team.');return;}
 team=next;
 applyProfileSettings();
 if(event.submitter?.id==='exportProfile'){exportProfile();return;}
 showPage('home');
};

function changeMatch(id,meta,action,recent){
 const label=matchLabel(meta.fixture);
 const permanent=action==='purge';
 if(action==='trash'&&!confirm(tr('Przenieść do kosza mecz „','Move to trash “')+label+'”?'))return;
 if(permanent&&!confirm(tr('Trwale usunąć mecz „','Permanently delete “')+label+tr('” i wszystkie jego notatki z tego urządzenia? Tej operacji nie można cofnąć.','” and all its notes from this device? This cannot be undone.')))return;
 try{
  if(action==='trash'){
   if(id===KEY&&(active||!save()))throw Error('save');
   localStorage.setItem(id+':trash','1');
   if(id===KEY){
    location.reload();
    return;
   }
  }else{
   if(!localStorage.getItem(id+':trash'))return;
   if(permanent){
    // The original match shares its prefix with the team and writing profile.
    for(const key of Object.keys(localStorage)){
     if(key.startsWith(id+':event:')||key===id+':drafts')localStorage.removeItem(key);
    }
    localStorage.removeItem(id+':meta');
    if(localStorage.getItem(currentKey)===id)localStorage.removeItem(currentKey);
   }
   localStorage.removeItem(id+':trash');
  }
  listMatches(recent);
 }catch{
  $('matchError').textContent=tr('Nie udało się zmienić zapisu meczu. Sprawdź pamięć urządzenia.','Could not update match. Check device storage.');
 }
}

function savedMatches(){
 const matches=[],removed=[];
 let unreadable=false;
 const keys=Object.keys(localStorage).filter(key=>key.endsWith(':meta')&&(key===BASE+':meta'||key.startsWith(BASE+':match:')));
 if(hasMatch()&&!keys.includes(KEY+':meta'))keys.push(KEY+':meta');
 for(const key of keys){
  const id=key.slice(0,-5);
  const trashed=!!localStorage.getItem(id+':trash');
  try{
   const meta=id===KEY?db:JSON.parse(localStorage.getItem(key));
   if(trashed)removed.push({id,meta});
   else if(id===KEY?hasMatch():meta.hasData!==false)matches.push({id,meta});
  }catch{if(!trashed)unreadable=true;}
 }
 matches.sort((a,b)=>(b.meta.fixture?.date||'').localeCompare(a.meta.fixture?.date||''));
 return {matches,removed,unreadable};
}
function listMatches(recent){
 const list=$('matchList');
 list.replaceChildren();
 $('trashList').replaceChildren();
 const {matches,removed,unreadable}=savedMatches();
 if(unreadable)$('matchError').textContent=tr('Nie można odczytać jednego z meczów.','Could not read one of the matches.');
 $('archiveBackup').hidden=recent;
 $('archiveLabel').textContent=tr('Prywatna kopia','Private backup')+' · '+tr('Mecze','Matches')+' ('+matches.length+') + '+tr('profil','profile');
 $('archiveInfo').textContent=tr('Obejmuje kadrę, ustawienia i wzorce pisma. Pomija kosz. Rozpakuj ZIP w Plikach, by wczytać wybrane pliki JSON.',
  'Includes roster, settings and handwriting. Excludes trash. Unzip in Files to import individual JSON files.');
 $('downloadArchive').textContent=tr('Pobierz ZIP ↓','Download ZIP ↓');
 $('historyTitle').textContent=recent?tr('Ostatnie mecze','Recent matches'):tr('Zapisane mecze','Saved matches');
 $('historyAction').textContent=recent?tr('Wszystkie →','All →'):tr('↑ Otwórz z pliku','↑ Open file');
 $('historyAction').onclick=()=>recent?showPage('archive'):$('importFile').click();
 if(!matches.length)list.innerHTML=tr('<p class="emptyList muted">Tutaj pojawią się mecze zapisane na tym urządzeniu.</p>','<p class="emptyList muted">Matches saved on this device will appear here.</p>');
 $('trash').hidden=!removed.length;
 $('trashTitle').textContent=tr('Kosz (','Trash (')+removed.length+')';
 const visible=recent?matches.slice(0,3):matches;
 for(const {id,meta} of [...visible,...removed]){
  const trashed=!!localStorage.getItem(id+':trash');
  const row=document.createElement('div');
  row.className='matchRow';
  const open=document.createElement(trashed?'div':'button');
  open.className='openMatch';
  open.textContent=matchLabel(meta.fixture);
  const score=document.createElement('small');
  score.textContent='Set '+meta.set+' · '+meta.score.join(' : ')+(id===KEY?tr(' · bieżący',' · current'):'')+(meta.imported?tr(' · kopia z pliku',' · imported copy'):'');
  open.append(score);
  if(!trashed)open.onclick=()=>id===KEY?resumeMatch():loadMatch(id);
  const download=document.createElement('button');
  download.className='saveFile';
  download.textContent=tr('Zapisz plik ↓','Save file ↓');
  download.onclick=()=>exportMatch(id,meta);
  if(trashed){
   download.textContent=tr('Przywróć','Restore');
   download.onclick=()=>changeMatch(id,meta,'restore',recent);
  }
  const remove=document.createElement('button');
  remove.className='removeMatch';
  remove.textContent=trashed?tr('Usuń trwale','Delete permanently'):tr('Usuń','Delete');
  remove.onclick=()=>changeMatch(id,meta,trashed?'purge':'trash',recent);
  row.append(open,download,remove);
  (trashed?$('trashList'):list).append(row);
 }
}

function archivedData(id,meta){
 const entries=[];
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(key.startsWith(id+':event:'))entries.push(JSON.parse(localStorage.getItem(key)));
 }
 entries.sort((a,b)=>a.time.localeCompare(b.time));
 return {...meta,entries,drafts:JSON.parse(localStorage.getItem(id+':drafts')||'{}'),templates:db.templates};
}
async function exportMatch(id,meta){
 try{
  const data=id===KEY?db:archivedData(id,meta);
  const name=matchLabel(data.fixture).replace(/[^\p{L}\d]+/gu,'-');
  const file=new File([JSON.stringify(data)],'Ink-Scout-'+name+'-'+id.slice(-6)+'.json',{type:'application/json'});
  await deliver(file);
 }catch{alert(tr('Nie udało się przygotować kopii meczu.','Could not prepare backup.'));}
}
$('backup').onclick=$('export').onclick=()=>exportMatch(KEY,db);
$('openFile').onclick=()=>$('importFile').click();

function validateMatch(data){
 const check=condition=>{if(!condition)throw Error(tr('Nieprawidłowy plik meczu Ink Scout.','Invalid Ink Scout match file.'));};
 const validScore=score=>Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0);
 const validStrokes=ink=>Array.isArray(ink)&&ink.every(line=>Array.isArray(line)&&line.every(point=>
  Array.isArray(point)&&point.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=1)));
 const validSet=n=>Number.isInteger(n)&&n>0&&n<=1000;
 const number=n=>typeof n==='string'&&/^\d{1,3}$/.test(n);
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
 check(data?.schema===2&&validSet(data.set)&&validScore(data.score)&&Array.isArray(data.entries));
 check(['our','opp'].every(side=>Array.isArray(data.rosters?.[side])&&data.rosters[side].every(number)));
 check(Array.isArray(data.points)&&data.points.every(p=>validSet(p.set)&&p.set<=data.set&&(p.score==null||validScore(p.score))&&[0,1].includes(p.side)));
 const sources=new Set();
 for(const point of data.points){
  if(point.errorSource==null)continue;
  check(validId(point.errorSource)&&!sources.has(point.errorSource)&&validScore(point.score));
  sources.add(point.errorSource);
 }
 if(data.fixture)check(validShortName(data.fixture.shortName)&&typeof data.fixture.home==='string'&&typeof data.fixture.opponent==='string'&&
  typeof data.fixture.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.fixture.date));
 if(data.players)check(Array.isArray(data.players)&&data.players.every(p=>number(p.number)&&
  typeof p.name==='string'&&typeof p.position==='string'));
 check(validRotation(data.rotation,data.rosters.our)&&validRotation(data.startRotation)&&data.points.every(p=>validRotation(p.rotation)));
 if(data.starts!==undefined){
  check(data.starts&&typeof data.starts==='object'&&!Array.isArray(data.starts));
  for(const [set,r] of Object.entries(data.starts))check(validSet(Number(set))&&Number(set)<data.set&&validRotation(r));
 }
 if(data.setEnded!==undefined)check(typeof data.setEnded==='boolean');
 if(data.finalScores!==undefined){
  check(data.finalScores&&typeof data.finalScores==='object'&&!Array.isArray(data.finalScores));
  for(const [n,score] of Object.entries(data.finalScores))check(validSet(Number(n))&&Number(n)<data.set&&validScore(score));
 }
 if(data.actions!==undefined){
  check(Array.isArray(data.actions));
  for(const a of data.actions){
   check(validSet(a.set)&&a.set<=data.set&&validScore(a.score)&&['our','opp'].includes(a.side));
   check(['sub','timeout','adjust','correction'].includes(a.kind)&&validRotation(a.before)&&validRotation(a.after));
   if(a.kind==='correction'){
    check(validScore(a.beforeScore)&&validSet(a.beforeSet));
    if(a.set===data.set)check(![...data.actions,...data.entries,...data.points].some(e=>e.set<data.set&&e.set>=a.beforeSet)&&
     !Object.keys({...data.finalScores,...data.starts}).some(n=>Number(n)>=a.beforeSet));
   }
   if(a.kind==='sub')check(number(a.out)&&number(a.incoming)&&a.out!==a.incoming);
  }
 }
 const ids=new Set();
 function validateInk(e){
  if(e.rallyIndex!=null)check(Number.isSafeInteger(e.rallyIndex)&&e.rallyIndex>=0);
  check(validId(e.id)&&!ids.has(e.id)&&validScore(e.score)&&validSet(e.set)&&e.set<=data.set&&
   typeof e.time==='string'&&validStrokes(e.strokes));
  ids.add(e.id);
 }
 for(const entry of data.entries){
  validateInk(entry);
  if(entry.rotation!=null)check(Number.isInteger(entry.rotation)&&entry.rotation>=1&&entry.rotation<=6);
  check(['our','opp'].includes(entry.side)&&Number.isInteger(entry.zone)&&entry.zone>=1&&entry.zone<=6);
  check(['verified','auto','pending','provisional','deleted','direction','training'].includes(entry.state));
  if(entry.state==='direction')check(Number.isInteger(entry.targetZone)&&entry.targetZone>=1&&entry.targetZone<=6);
  if(['verified','auto','provisional'].includes(entry.state))check(typeof entry.code==='string'&&Ink.parseBatch(entry.code.replace(/OV/gi,'V')));
  if(entry.code)check(typeof entry.code==='string');
  if(entry.suggested)check(typeof entry.suggested==='string');
  if(entry.alternatives)check(Array.isArray(entry.alternatives)&&entry.alternatives.every(code=>typeof code==='string'));
  if(!Number.isSafeInteger(entry.rev))entry.rev=1;
 }
 for(const [zone,draft] of Object.entries(data.drafts||{})){
  check(/^(our|opp)-[1-6]$/.test(zone));
  validateInk(draft);
 }
}

$('importFile').onchange=async event=>{
 const file=event.target.files[0];
 event.target.value='';
 if(!file)return;
 const id=BASE+':match:'+uid();
 try{
  const data=JSON.parse(await file.text());
  validateMatch(data);
  if(active||!save())throw Error(tr('Nie można zapisać bieżącego meczu.','Could not save current match.'));
  const {fixture,players,set,score,rosters,points,rotation,startRotation,actions=[],starts={},finalScores={},setEnded=false,policy}=data;
  // Write into a new match and publish its index only once every note is saved.
  for(const entry of data.entries)localStorage.setItem(id+':event:'+entry.id,JSON.stringify(entry));
  localStorage.setItem(id+':drafts',JSON.stringify(data.drafts||{}));
  localStorage.setItem(id+':meta',JSON.stringify({schema:2,fixture,players,set,score,rosters,points,rotation,startRotation,actions,starts,finalScores,setEnded,policy,imported:true,hasData:true}));
  localStorage.setItem(currentKey,id);
 }catch(error){
  for(const k of Object.keys(localStorage))if(k.startsWith(id+':'))localStorage.removeItem(k);
  $('matchError').textContent=error.name==='QuotaExceededError'?tr('Brak miejsca na urządzeniu.','Device storage full.'):tr('Wybierz poprawny plik JSON wyeksportowany z Ink Scout.','Choose a valid Ink Scout JSON export.');
  return;
 }
 location.hash='live';
 location.reload();
};
