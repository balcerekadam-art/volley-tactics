const prefKey=BASE+':preferences';
const preferences={penOnly:true,inputMode:'touch',inkDelay:'2500',policy:'match'};
function validPreferences(p){
 return p&&typeof p.penOnly==='boolean'&&['touch','pointer'].includes(p.inputMode)&&
  ['1500','2500','4000','0'].includes(p.inkDelay)&&['match','safe','manual'].includes(p.policy);
}
try{
 const saved=JSON.parse(localStorage.getItem(prefKey));
 if(validPreferences(saved))Object.assign(preferences,saved);
}catch{}
$('penOnly').checked=preferences.penOnly;
$('inputMode').value=preferences.inputMode;
$('inkDelay').value=preferences.inkDelay;
function savePreferences(){
 preferences.penOnly=$('penOnly').checked;
 preferences.inputMode=$('inputMode').value;
 preferences.inkDelay=$('inkDelay').value;
 try{localStorage.setItem(prefKey,JSON.stringify(preferences));}
 catch{alert(tr('Brak miejsca na ustawienia.','No space to save settings.'));}
}
for(const id of ['penOnly','inputMode','inkDelay'])$(id).addEventListener('change',savePreferences);

async function deliver(file,share=true){
 if(share&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return;}
  catch(error){if(error.name==='AbortError')return;}
 }
 const link=document.createElement('a');
 link.href=URL.createObjectURL(file);
 link.download=file.name;
 document.body.append(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function profileData(){
 const panel=document.querySelector('.liveTabs [aria-pressed=true]')?.dataset.panel;
 return {type:'InkScoutProfile',version:1,team,preferences,language,panel,templates:db.templates};
}
async function exportProfile(){
 const data=profileData();
 const name='Ink-Scout-'+(team.name||'team').replace(/[^\p{L}\d]+/gu,'-')+'-profile.json';
 try{await deliver(new File([JSON.stringify(data)],name,{type:'application/json'}));}
 catch{$('matchError').textContent=tr('Nie udało się zapisać profilu.','Could not save profile.');}
}
function validShortName(value){
 return value===undefined||typeof value==='string'&&value.length<=16;
}
function validProfile(data){
 const players=data?.team?.players;
 if(data?.type!=='InkScoutProfile'||data.version!==1||!validPreferences(data.preferences)||
  !['pl','en'].includes(data.language)||typeof data.team?.name!=='string'||!validShortName(data.team.shortName)||!Array.isArray(players)||
  !players.every(p=>typeof p?.number==='string'&&/^(0|[1-9]\d{0,2})$/.test(p.number)&&
   (p.name==null||typeof p.name==='string')&&(!p.position||positions.includes(p.position)))||
  new Set(players.map(p=>p.number)).size!==players.length)return false;
 return data.templates&&Object.getPrototypeOf(data.templates)===Object.prototype&&
  Object.entries(data.templates).every(([label,list])=>
   Ink.sampleKey(label.replace(/^code:/,''))===label&&Array.isArray(list)&&list.length<=12&&
   list.every(s=>Number.isFinite(s.aspect)&&Number.isInteger(s.count)&&Array.isArray(s.grid)&&
    s.grid.length===576&&s.grid.every(n=>Number.isFinite(n)&&n>=0&&n<=1)));
}
$('importProfile').onclick=()=>$('profileFile').click();
$('profileFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 try{
  const data=JSON.parse(await file.text());
  if(!validProfile(data))throw Error();
  if(!confirm(tr('Zastąpić kadrę, ustawienia, język i wzorce pisma profilem z pliku? Mecze pozostaną bez zmian.','Replace the roster, settings, language and handwriting samples with this profile? Saved matches will stay intact.')+'\n'+data.team.name+' · '+data.team.players.length))return;
  if(active||!save())throw Error();
  const updates=[[teamKey,JSON.stringify(data.team)],[prefKey,JSON.stringify(data.preferences)],
   [languageKey,data.language],[BASE+':glyphs',JSON.stringify(data.templates)]];
  if(panelButtons.some(b=>b.dataset.panel===data.panel))updates.push([panelKey,data.panel]);
  const before=updates.map(([k])=>[k,localStorage.getItem(k)]);
  try{for(const [k,v] of updates)localStorage.setItem(k,v);}
  catch(error){
   for(const [k,v] of before.reverse())v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
   throw error;
  }
  db.templates=data.templates;
  savedTemplates=JSON.stringify(db.templates);
  location.reload();
 }catch(error){
  $('matchError').textContent=error.name==='QuotaExceededError'?tr('Brak miejsca na profil.','No space for profile.'):
   tr('Nie udało się wczytać profilu. Wybierz plik profilu Ink Scout.','Could not load profile. Choose an Ink Scout profile file.');
 }
};

// Offer the same personal settings before the first match. Changing the
// default policy here leaves the current match's policy untouched.
function showProfileSettings(){
 const panel=$('profileSettings').querySelector('.toolbar');
 panel.replaceChildren();
 for(const key of ['penOnly','inputMode','inkDelay','policy']){
  const source=$(key);
  const control=source.cloneNode(true);
  control.id='default-'+key;
  control.hidden=false;
  const label=document.createElement('label');
  label.textContent=key==='policy'?tr('Tryb nowych meczów','New match mode'):source.closest('label').firstChild.textContent.trim();
  if(key==='penOnly'){
   label.textContent=tr('Tylko rysik','Stylus only');
   control.checked=source.checked;
  }else if(key==='policy'){
   control.querySelector('[value=train]').remove();
   control.value=preferences.policy;
  }else control.value=source.value;
  label.append(control);
  panel.append(label);
 }
}
function applyProfileSettings(){
 for(const key of ['penOnly','inputMode','inkDelay']){
  const control=$('default-'+key);
  if(key==='penOnly')$(key).checked=control.checked;
  else $(key).value=control.value;
 }
 preferences.policy=$('default-policy').value;
 savePreferences();
 Object.keys(db.drafts).forEach(schedule);
}

// Export only. iPad Files extracts the ZIP and the existing importers
// validate each JSON separately. Keep the shared templates in profile.json.
$('downloadArchive').onclick=async()=>{
 const button=$('downloadArchive');
 $('matchError').textContent='';
 button.disabled=true;
 try{
  if(active||blocked)throw Error('storage');
  const profile=profileData();
  if(!validProfile(profile))throw Error('profile');
  const {matches,unreadable}=savedMatches();
  if(unreadable)throw Error('match');
  const encode=data=>fflate.strToU8(JSON.stringify(data));
  const files={'profile.json':encode(profile)};
  matches.forEach(({id,meta},i)=>{
   const match=id===KEY?db:archivedData(id,meta);
   validateMatch(match);
   const name=matchLabel(match.fixture).normalize('NFC').replace(/[^\p{L}\d]+/gu,'-').slice(0,80);
   const key='matches/'+String(i+1).padStart(3,'0')+'-'+name+'.json';
   const {templates,...data}=match;
   files[key]=encode(data);
  });
  const guide=tr(
   'Prywatna kopia Ink Scout. Zachowaj ją w bezpiecznym miejscu.\n\nProfil, ustawienia i wzorce pisma — w menu zespołu wybierz „Wczytaj profil” i wskaż profile.json.\nMecze — wybierz „Otwórz z pliku” i wskaż wybrany plik JSON z folderu matches. Każdy import tworzy osobną kopię.\nMecze w koszu nie są częścią kopii. Liczba meczów w kopii — ',
   'Private Ink Scout backup. Store it somewhere safe.\n\nTeam, settings and handwriting samples — use Import profile in your team menu and select profile.json.\nMatches — use Open file and choose a JSON from the matches folder. Each import makes a separate copy.\nTrash is excluded. Matches backed up — ');
  files['README.txt']=fflate.strToU8(guide+matches.length+'\n');
  // Stay in the tap handler for Safari's share sheet. Inputs are bounded by
  // the existing local storage quota and file names are unique by index.
  const bytes=fflate.zipSync(files,{level:3});
  const stamp=new Date().toISOString().slice(0,16).replace(/:/g,'-');
  await deliver(new File([bytes],'InkScout-'+stamp+'Z.zip',{type:'application/zip'}));
 }catch{
  $('matchError').textContent=tr('Nie udało się utworzyć pełnej kopii ZIP. Zapisz osobno profil i poszczególne mecze.','Could not create a complete ZIP backup. Save your profile and matches separately.');
 }finally{button.disabled=false;}
};
