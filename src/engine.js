/* Volley:Tactics | deterministic match and statistics engine */
(function(root){
'use strict';
const roles=['R','A','P','Ś','L','U'];
const skills={attack:{label:'Atak',grades:[['#','Punkt'],['+','W grze'],['/','Zablokowany'],['=','Błąd']]},serve:{label:'Zagrywka',grades:[['#','As'],['+','Trudna'],['−','Łatwa'],['=','Błąd']]},receive:{label:'Przyjęcie',grades:[['#','Perfekcyjne'],['+','Pozytywne'],['−','Negatywne'],['=','Błąd']]},block:{label:'Blok',grades:[['#','Punkt'],['+','Wyblok'],['−','Nieskuteczny'],['=','Błąd']]},dig:{label:'Obrona',grades:[['#','Doskonała'],['+','Pozytywna'],['−','Negatywna'],['=','Błąd']]},set:{label:'Rozegranie',grades:[['Z4','Z4'],['Z3','Z3'],['Z2','Z2'],['PIPE','Pipe'],['Z1','Z1'],['Z5','Z5'],['INNE','Inne']]}};
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const rotate=(a,steps=1)=>{const n=((steps%6)+6)%6;return a.slice(n).concat(a.slice(0,n))};
function newMatch({team,opponent,roster,lineup,serve='our',date=new Date().toISOString().slice(0,10)}){
 if(!Array.isArray(roster)||roster.length<6||!Array.isArray(lineup)||lineup.length!==6||new Set(lineup).size!==6||!lineup.every(x=>roster.some(p=>p.id===x)))throw Error('Wybierz sześciu różnych zawodników.');
 if(!['our','opp'].includes(serve))throw Error('Nieprawidłowa zagrywka.');
 return {version:1,id:id(),team,opponent,date,roster:roster.map(p=>({...p})),sets:[{lineup:[...lineup],serve,events:[],closed:false}],stats:[],created:new Date().toISOString()};
}
function project(set){let lineup=[...set.lineup],serve=set.serve,our=0,opp=0,rotation=0,libero=null;
 for(const e of set.events){if(e.type==='point'){if(e.side==='our'){our++;if(serve==='opp'){lineup=rotate(lineup);rotation=(rotation+1)%6;}}else opp++;serve=e.side;}
 else if(e.type==='rotate'){lineup=rotate(lineup,e.steps);rotation=((rotation+e.steps)%6+6)%6;}
 else if(e.type==='serve')serve=e.side;
 else if(e.type==='sub'){const i=lineup.indexOf(e.out);if(i>=0){lineup[i]=e.in;if(libero?.out===e.out)libero=null;}}
 else if(e.type==='libero')libero=e.in?{in:e.in,out:e.out}:null;
 // Libero may not remain on court in a front-row position after rotation.
 if(libero&&![0,4,5].includes(lineup.indexOf(libero.out)))libero=null;
 }
 const active=lineup.map(x=>libero?.out===x?libero.in:x);
 return {lineup,active,serve,our,opp,rotation,libero};}
const current=m=>m.sets[m.sets.length-1];
const state=m=>project(current(m));
function point(m,side,delta){const s=current(m);if(s.closed)return false;if(!['our','opp'].includes(side))return false;if(delta===1)s.events.push({type:'point',side});else if(delta===-1){const i=s.events.findLastIndex(e=>e.type==='point'&&e.side===side);if(i<0)return false;s.events.splice(i,1);}else return false;return true;}
function addEvent(m,e){if(current(m).closed)return false;current(m).events.push(e);return true;}
function substitute(m,out,inId){const p=state(m);if(!p.lineup.includes(out)||p.active.includes(inId)||p.lineup.includes(inId)||!m.roster.some(x=>x.id===inId&&x.role!=='L'))return false;return addEvent(m,{type:'sub',out,in:inId});}
function libero(m,out,inId){const p=state(m);if(!inId)return addEvent(m,{type:'libero',in:null});if(![0,4,5].includes(p.lineup.indexOf(out))||p.lineup.includes(inId)||!m.roster.some(x=>x.id===inId&&x.role==='L'))return false;return addEvent(m,{type:'libero',out,in:inId});}
const attackOrigins=['Z4','Z3','Z2','PIPE','Z1','Z5','INNE'];
const serveOrigins=['Z5','Z6','Z1'];
const targets=['Z1','Z2','Z3','Z4','Z5','Z6','OUT'];
function suggestAttackOrigin(m,p,player){const role=m.roster.find(x=>x.id===player)?.role,z=p.active.indexOf(player)+1,front=z>=2&&z<=4;if(role==='P')return front?'Z4':'PIPE';if(role==='A')return front?'Z2':'Z1';if(role==='Ś'&&front)return 'Z3';return null;}
function record(m,player,skill,grade,side='our',extra={}){if(current(m).closed)return false;const p=state(m);if(side==='our'){if(!p.active.includes(player)||!skills[skill]?.grades.some(g=>g[0]===grade))return false;}else if(side==='opp'){if(!['attack','serve'].includes(skill)||!/^Z[1-6]$|^OUT$/.test(grade))return false;}else return false;
 const e={id:id(),set:m.sets.length,score:[p.our,p.opp],rotation:p.rotation,side,player:side==='our'?player:null,skill,grade,time:new Date().toISOString(),...extra};
 if(side==='our'&&skill==='attack'){e.origin=suggestAttackOrigin(m,p,player);e.originInferred=!!e.origin;e.target=null;const setters=p.active.filter(x=>x!==player&&m.roster.find(r=>r.id===x)?.role==='R');e.suggestedSetter=m.roster.find(r=>r.id===player)?.role==='R'||setters.length!==1?null:setters[0];e.setBy=e.suggestedSetter;const last=m.stats[m.stats.length-1];e.manualSetId=last?.side==='our'&&last.skill==='set'&&last.player===e.setBy&&last.set===e.set&&last.score[0]===p.our&&last.score[1]===p.opp?last.id:null;}
 if(side==='our'&&skill==='serve'){e.origin=null;e.target=null;e.originInferred=false;}
 m.stats.push(e);return true;}
function direction(m,eventId,field,value){const e=m.stats.find(x=>x.id===eventId);if(!e||current(m).closed||e.set!==m.sets.length||e.side!=='our'||!['attack','serve'].includes(e.skill))return false;
 if(field==='origin'){if(value!==null&&!(e.skill==='attack'?attackOrigins:serveOrigins).includes(value))return false;e.origin=value;e.originInferred=false;}
 else if(field==='target'){if(value!==null&&!targets.includes(value))return false;e.target=value;}
 else if(field==='setter'&&e.skill==='attack'){e.setBy=value==='auto'?e.suggestedSetter||null:null;}
 else return false;return true;}
function derivedSets(m){return m.stats.filter(e=>e.side==='our'&&e.skill==='attack'&&e.setBy&&attackOrigins.includes(e.origin)&&!e.manualSetId).map(e=>({...e,id:e.id+':set',player:e.setBy,skill:'set',grade:e.origin,derived:true}));}
function directions(m,skill,player=null,set=null){const a=m.stats.filter(e=>e.side==='our'&&e.skill===skill&&(player===null||e.player===player)&&(set===null||e.set===set));const counts=Object.fromEntries(targets.map(z=>[z,a.filter(e=>e.target===z).length]));const routes={};for(const e of a)if(e.target){const k=(e.origin||'?')+' → '+e.target;routes[k]=(routes[k]||0)+1;}return {total:a.length,mapped:a.filter(e=>targets.includes(e.target)).length,inferred:a.filter(e=>e.originInferred&&e.target).length,counts,routes};}
function undoStat(m){const i=m.stats.findLastIndex(e=>e.set===m.sets.length);if(i<0)return false;m.stats.splice(i,1);return true;}
function nextSet(m,lineup,serve){if(!Array.isArray(lineup)||lineup.length!==6||new Set(lineup).size!==6||!lineup.every(x=>m.roster.some(p=>p.id===x&&p.role!=='L'))||!['our','opp'].includes(serve))return false;current(m).closed=true;m.sets.push({lineup:[...lineup],serve,events:[],closed:false});return true;}
function summary(m,player=null,set=null){const a=m.stats.concat(derivedSets(m)).filter(e=>e.side==='our'&&(player===null||e.player===player)&&(set===null||e.set===set));const out={};for(const [k,s] of Object.entries(skills)){const ev=a.filter(e=>e.skill===k),counts=Object.fromEntries(s.grades.map(([g])=>[g,ev.filter(e=>e.grade===g).length]));out[k]={total:ev.length,counts};}const at=out.attack,rec=out.receive;const pct=(n,d)=>d?100*n/d:null;return {skills:out,derivedSetCount:a.filter(e=>e.derived).length,inferredSetCount:a.filter(e=>e.derived&&e.originInferred).length,points:at.counts['#']+out.serve.counts['#']+out.block.counts['#'],attackSuccess:pct(at.counts['#'],at.total),attackEfficiency:pct(at.counts['#']-at.counts['/']-at.counts['='],at.total),receivePerfect:pct(rec.counts['#'],rec.total),receivePositive:pct(rec.counts['#']+rec.counts['+'],rec.total)};}
function validate(m){if(!m||m.version!==1||!Array.isArray(m.roster)||!Array.isArray(m.sets)||!m.sets.length||!Array.isArray(m.stats))return false;const ids=new Set(m.roster.map(p=>p.id));return ids.size===m.roster.length&&m.roster.every(p=>typeof p.id==='string'&&typeof p.name==='string'&&typeof p.number==='string'&&roles.includes(p.role))&&m.sets.every(s=>Array.isArray(s.lineup)&&s.lineup.length===6&&new Set(s.lineup).size===6&&s.lineup.every(x=>ids.has(x))&&['our','opp'].includes(s.serve)&&Array.isArray(s.events)&&s.events.every(e=>['point','rotate','serve','sub','libero'].includes(e.type)))&&m.stats.every(e=>Number.isInteger(e.set)&&e.set>=1&&e.set<=m.sets.length&&((e.side==='our'&&ids.has(e.player)&&skills[e.skill]?.grades.some(g=>g[0]===e.grade))||(e.side==='opp'&&['attack','serve'].includes(e.skill)&&/^Z[1-6]$|^OUT$/.test(e.grade))));}
const api={roles,skills,id,rotate,newMatch,current,state,project,point,addEvent,substitute,libero,record,undoStat,nextSet,summary,validate,direction,directions,derivedSets,attackOrigins,serveOrigins,targets};if(typeof module!=='undefined')module.exports=api;else root.VT=api;
})(globalThis);
