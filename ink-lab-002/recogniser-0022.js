const Ink=(()=>{
const skills={E:'Błąd ogólny',A:'Atak',B:'Blok',D:'Obrona',R:'Przyjęcie',S:'Zagrywka'};
const alphabet='0123456789ABDRSVETK+-,=!';
const norm=s=>String(s).toUpperCase().replace(/\s/g,'').replace(/[−–]/g,'-');
function parse(raw){
 const s=norm(raw);
 let m=s.match(/^(\d{1,3})A?([+=-])(S(?:ET)?)?(K)?$/);
 const single=(n,skill,grade,poorSet=false)=>({number:String(Number(n)),members:[String(Number(n))],credit:String(Number(n)),skill,grade,poorSet});
 if(m){
  const attack=single(m[1],'A',m[2],!!m[3]);
  if(m[4])attack.subtype='tip';
  return attack;
 }
 if(s==='E')return {skill:'E',grade:'-',members:[],number:null,credit:null,poorSet:false};
 m=s.match(/^(\d{1,3})E$/);if(m)return single(m[1],'E','-');
 m=s.match(/^(\d{1,3})(?:R)?V$/);if(m)return single(m[1],'R','ov');
 m=s.match(/^(\d{1,3}(?:,\d{1,3}){1,2})B([+=-])$/);
 if(m){const members=m[1].split(',').map(n=>String(Number(n)));if(new Set(members).size!==members.length)return null;return {number:null,members,credit:null,skill:'B',grade:m[2],poorSet:false};}
 m=s.match(/^(\d{1,3})([ABDRS])?([+\-=!])$/);if(!m)return null;
 const skill=m[2]||'A',grade=m[3];if(['A','B'].includes(skill)&&grade==='!')return null;return single(m[1],skill,grade);
}
function parseBatch(raw){const codes=String(raw).split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);if(!codes.length||codes.length>20)return null;const out=codes.map(c=>({code:norm(c),parsed:parse(c)}));return out.every(x=>x.parsed)?out:null;}
function bounds(s){let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;for(const stroke of s)for(const p of stroke){x=Math.min(x,p[0]);y=Math.min(y,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1]);}return {x,y,r,b};}
function feature(strokes){let pts=strokes.flat();if(!pts.length)return null;let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;for(const p of pts){x=Math.min(x,p[0]);y=Math.min(y,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1]);}
 const w=Math.max(r-x,.002),h=Math.max(b-y,.002),scale=19/Math.max(w,h),ox=(23-w*scale)/2,oy=(23-h*scale)/2,grid=Array(576).fill(0);
 function dot(px,py){const a=Math.round((px-x)*scale+ox),c=Math.round((py-y)*scale+oy);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const i=a+dx,j=c+dy;if(i>=0&&i<24&&j>=0&&j<24)grid[j*24+i]=Math.max(grid[j*24+i],dx===0&&dy===0?1:.45);}}
 for(const s of strokes){if(!s.length)continue;dot(...s[0]);for(let i=1;i<s.length;i++){let p=s[i-1],q=s[i],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*scale*2));for(let j=1;j<=n;j++)dot(p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n);}}
 return {grid,aspect:Math.log(w/h),count:strokes.length};
}
function distance(a,b){let best=1;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let d=0,u=0;for(let y=0;y<24;y++)for(let x=0;x<24;x++){let v=a.grid[y*24+x],xx=x+dx,yy=y+dy,z=xx>=0&&xx<24&&yy>=0&&yy<24?b.grid[yy*24+xx]:0;d+=Math.abs(v-z);u+=Math.max(v,z);}best=Math.min(best,d/Math.max(1,u));}return best*.83+Math.min(1,Math.abs(a.aspect-b.aspect)/2)*.12+Math.min(1,Math.abs(a.count-b.count)/3)*.05;}

function groups(strokes){
 const items=strokes.filter(s=>s.length).map(s=>({s:[s],...bounds([s])})).sort((a,b)=>a.x-b.x);
 if(!items.length)return [];
 const full=bounds(strokes),tol=Math.max(.002,Math.min(.012,(full.b-full.y)*.035));
 const result=[];for(const g of items){const p=result.at(-1);if(p&&g.x<=p.r+tol){p.s.push(...g.s);p.r=Math.max(p.r,g.r);p.x=Math.min(p.x,g.x);p.y=Math.min(p.y,g.y);p.b=Math.max(p.b,g.b);}else result.push(g);}
 return result;
}
function train(templates,raw,strokes){const c=norm(raw);if(c.length!==1||!alphabet.includes(c)||!strokes?.length)return false;const f=feature(strokes);if(!f)return false;templates[c]=[...(templates[c]||[]),f].slice(-8);return true;}
function codePrefix(raw){
 // Use only prefixes that could still produce a valid volleyball event.
 return /^\d{0,3}$/.test(raw)||
  /^\d{1,3}(?:,\d{0,3}){1,2}$/.test(raw)||
  /^\d{1,3}(?:,\d{1,3}){1,2}B$/.test(raw)||
  /^\d{1,3}[ABDRS]?$/.test(raw)||
  /^\d{1,3}(?:A?[+=-]SE?)$/.test(raw)||!!parse(raw);
}
function recogniseGlyphs(strokes,templates,roster=[]){
 const gs=groups(strokes),keys=Object.keys(templates).filter(k=>k.length===1&&alphabet.includes(k)&&templates[k]?.length);
 if(!gs.length||gs.length>18||keys.length<2)return null;
 let beam=[{code:'',d:0,parts:[],weak:false}];
 for(const g of gs){const f=feature(g.s);const rank=keys.map(c=>({c,d:Math.min(...templates[c].map(t=>distance(f,t))),samples:templates[c].length})).sort((a,b)=>a.d-b.d);if(!rank.length)return null;
 const gap=rank[1]?rank[1].d-rank[0].d:0;
 beam=beam.flatMap(x=>rank.slice(0,5).map((v,i)=>({code:x.code+v.c,d:x.d+v.d,parts:[...x.parts,v],weak:x.weak||i!==0||gap<.085||v.d>.22||v.samples<2}))).filter(x=>codePrefix(x.code)).sort((a,b)=>a.d-b.d).slice(0,80);}
 const valid=beam.map(x=>({...x,parsed:parse(x.code)})).filter(x=>x.parsed&&(!roster.length||x.parsed.members.every(n=>roster.includes(n))));
 if(!valid.length)return null;const a=valid[0],margin=valid[1]?(valid[1].d-a.d)/gs.length:1;
 // Only auto if every glyph is strong, roster is explicitly set, and entire alphabet calibrated.
 const complete=[...'0123456789ABDRSVET+-,=!'].every(c=>(templates[c]?.length||0)>=2);
 return {code:a.code,d:a.d/gs.length,margin,auto:complete&&roster.length>0&&!a.weak&&margin>.04&&a.d/gs.length<.16,glyphs:gs.length};
}
function flatten(entries){const out=[],seen=new Set();for(const e of entries){if(e.state==='deleted'||!['auto','verified'].includes(e.state))continue;const batch=parseBatch(e.code.replace(/OV/gi,'V'));if(!batch)continue;for(let i=0;i<batch.length;i++){const id=e.id+':'+i;if(seen.has(id))continue;seen.add(id);const p=batch[i].parsed;const credit=e.credits?.[i];if(p.skill==='B'&&p.members.length>1&&p.members.includes(credit))p.credit=credit;out.push({...p,id,source:e.id,code:batch[i].code,side:e.side,zone:e.zone,set:e.set,score:e.score,time:e.time});}}return out;}
function blank(){return {tips:{attempts:0,successful:0,errors:0,continued:0,success:null,efficiency:null},n:0,'!':0,'+':0,'=':0,'-':0,ov:0,poor:0,points:0,errors:0,unassignedPoints:0,participation:0};}
function add(g,p,individual=false){
 if(p.subtype==='tip'){
  const tips=g.tips;
  tips.attempts++;
  tips[{'+':'successful','-':'errors','=':'continued'}[p.grade]]++;
  tips.success=100*tips.successful/tips.attempts;
  tips.efficiency=100*(tips.successful-tips.errors)/tips.attempts;
 }
 g.n++;g[p.grade]++;if(p.poorSet)g.poor++;if(p.skill==='B')g.participation++;const point=(['A','B'].includes(p.skill)&&p.grade==='+')||(p.skill==='S'&&p.grade==='!');
 if(point){if(!individual||p.skill!=='B'||p.credit===individual)g.points++;if(!individual&&p.skill==='B'&&!p.credit)g.unassignedPoints++;}
 if(p.grade==='-'&&['A','S','E'].includes(p.skill))g.errors++;
}
function summary(entries,{side=null,set=null}={}){const events=flatten(entries).filter(e=>(!side||e.side===side)&&(!set||e.set===set)),teams={},players={},distribution={};for(const p of events){const tk=p.side+'|'+p.skill;add(teams[tk]??=blank(),p);for(const n of p.members){const k=p.side+'|'+n+'|'+p.skill;add(players[k]??=blank(),p,n);}if(p.skill==='A'&&p.zone>=1&&p.zone<=6){const k=p.side+'|'+p.zone;add(distribution[k]??=blank(),p);}}return {events,teams,players,distribution};}

function sampleKey(label){const s=norm(label);if(s.length===1&&alphabet.includes(s))return s;return parse(s)?'code:'+s:null;}
function teach(templates,label,strokes,id){const k=sampleKey(label);if(!k||!strokes?.length||!strokes.some(s=>s.length>1))return false;const f=feature(strokes);if(!f)return false;const arr=(templates[k]||[]).filter(x=>!id||x.id!==id);arr.push({...f,id});templates[k]=arr.slice(-12);return true;}
function forget(templates,id){if(!id)return;for(const k of Object.keys(templates)){templates[k]=templates[k].filter(x=>x.id!==id);if(!templates[k].length)delete templates[k];}}

function codeSamples(templates){return Object.entries(templates).filter(([k,a])=>k.startsWith('code:')&&!k.includes('O')&&parse(k.slice(5))&&Array.isArray(a)&&a.length);}
function uniqueSamples(a){const seen=new Set();return a.filter(t=>{const key=JSON.stringify([t.grid,t.aspect,t.count]);if(seen.has(key))return false;seen.add(key);return true;});}
function profile(samples){const a=uniqueSamples(samples),n=a.length;if(n<3)return {n,limit:.13};const distances=a.map((t,i)=>Math.min(...a.filter((_,j)=>i!==j).map(v=>distance(t,v)))).sort((a,b)=>a-b);const q=distances[Math.floor((n-1)*.8)];return {n,limit:Math.min(.34,Math.max(.13,q+.045)),median:distances[Math.floor(n/2)],q};}
function matchCode(f,templates,roster=[]){
 const all=codeSamples(templates).map(([k,a])=>({code:k.slice(5),d:Math.min(...a.map(t=>distance(f,t))),samples:a.length,method:'code',allowed:!roster.length||parse(k.slice(5)).members.every(n=>roster.includes(n)),source:a})).sort((a,b)=>a.d-b.d);
 const ranked=all.filter(x=>x.allowed),top=ranked[0];if(!top)return {ranked,top:null};
 // Competing labels outside the current roster must not inflate confidence.
 const rival=all.find(x=>x.code!==top.code),margin=rival?rival.d-top.d:0,p=profile(top.source);
 const minMargin=Math.max(.075,top.d*.26);const allowedAuto=p.n>=3&&all.length>=3&&roster.length>0&&top.d<=p.limit&&margin>=minMargin;
 return {ranked,top:{code:top.code,d:top.d,samples:top.samples,method:'code',margin,limit:p.limit,unique:p.n,auto:allowedAuto,minMargin}};
}
function recognise(strokes,templates,roster=[]){
 const f=feature(strokes);if(!f)return null;const {ranked,top}=matchCode(f,templates,roster),glyph=recogniseGlyphs(strokes,templates,roster);
 const candidates=ranked.filter(x=>x.d<=.46).slice(0,3).map(x=>x.code);if(glyph&&glyph.d<=.46&&!candidates.includes(glyph.code))candidates.push(glyph.code);
 let best=top&&top.d<=.38&&(!glyph||top.d<=glyph.d+.06)?{...top}:glyph&&glyph.d<=.42?{...glyph,method:'glyph'}:null;
 if(best?.method==='code'&&glyph&&glyph.code!==best.code&&glyph.d<=best.d+.025)best.auto=false;
 if(best?.method==='glyph'&&top&&top.code!==best.code&&top.d<=best.d+.06)best.auto=false;
 if(!best&&!candidates.length)return null;
 return {...(best||{code:'',auto:false,method:'none'}),alternatives:candidates.slice(0,4)};
}
// Cross-validation of labelled whole-code features. No test sample is used in its own training set.
function audit(templates){
 const codes=codeSamples(templates),roster=[...new Set(codes.flatMap(([k])=>parse(k.slice(5)).members))];let total=0,correct=0,wrong=0,unread=0,auto=0,autoWrong=0;const byCode={};
 for(const [key,list] of codes){const distinct=uniqueSamples(list),label=key.slice(5),g=byCode[label]={n:distinct.length,tested:0,correct:0,wrong:0,unread:0,auto:0,autoWrong:0};if(distinct.length<2)continue;
 for(let i=0;i<distinct.length;i++){const f=distinct[i],remaining=distinct.filter((_,j)=>i!==j),copy={...templates,[key]:remaining};const {top}=matchCode(f,copy,roster);total++;g.tested++;
 if(!top||top.d>.38){unread++;g.unread++;continue;}const ok=top.code===label;if(ok){correct++;g.correct++;}else{wrong++;g.wrong++;}
 if(top.auto){auto++;g.auto++;if(!ok){autoWrong++;g.autoWrong++;}}}}
 return {total,correct,wrong,unread,auto,autoWrong,byCode};
}
return {skills,alphabet,norm,parse,codePrefix,parseBatch,feature,distance,groups,train,teach,forget,sampleKey,recognise,profile,matchCode,audit,flatten,summary};})();


// Starter shapes provide local suggestions before the first calibration.
const shapes={
 '0':'3,0 6,1 7,5 6,9 3,10 1,8 0,5 1,1 3,0',
 '1':'0,3 3,0 3,10',
 '2':'0,2 2,0 5,0 7,2 6,4 0,10 7,10',
 '3':'0,1 6,0 3,4 6,5 7,7 6,9 3,10 0,9',
 '4':'5,0 0,6 7,6|5,0 5,10',
 '5':'7,0 1,0 1,5 4,4 7,6 7,8 5,10 2,10 0,9',
 '6':'6,0 3,1 1,4 0,7 2,10 5,10 7,8 6,5 3,4 1,6',
 '7':'0,0 7,0 2,10',
 '8':'3,0 6,1 7,3 5,5 2,6 0,8 1,10 5,10 7,8 6,6 2,4 0,2 3,0',
 '9':'6,6 3,6 0,4 1,1 4,0 7,2 7,5 5,9 3,10',
 'A':'0,10 4,0 8,10|2,6 6,6',
 'B':'0,10 0,0 4,0 7,2 6,4 0,5|0,5 5,5 8,7 7,9 4,10 0,10',
 'D':'0,10 0,0 4,0 7,2 8,5 7,8 4,10 0,10',
 'R':'0,10 0,0 4,0 7,2 6,4 0,5|3,5 8,10',
 'S':'7,1 4,0 1,1 0,3 2,5 6,6 7,8 6,9 3,10 0,9',
 'V':'0,0 4,10 8,0',
 'K':'0,0 0,10|7,0 0,5 7,10',
 'E':'7,0 0,0 0,10 7,10|0,5 5,5',
 'T':'0,0 8,0|4,0 4,10',
 '+':'0,4 8,4|4,0 4,8',
 '-':'0,0 8,0',
 '=':'0,0 8,0|0,3 8,3',
 '!':'0,0 0,7|0,10',
 ',':'2,0 0,3'
};
const starters=Object.fromEntries(Object.entries(shapes).map(([label,form])=>{
 const strokes=form.split('|').map(stroke=>stroke.split(' ').map(point=>point.split(',').map(n=>Number(n)/10)));
 return [label,[Ink.feature(strokes)]];
}));

const variants={
 '1':['0,10 1,0 3,9','0,0 0,10','0,3 4,0 4,10|1,10 7,10'],
 '3':['0,3 1,1 3,0 4,2 2,4 1,4 3,3 5,4 5,7 3,10 1,9','0,1 3,0 6,1 7,3 6,4 3,5 6,5 7,7 6,9 3,10 0,9'],
 '+':['0,3 6,4|4,0 3,7','0,5 5,5|2,0 2,10','0,5 9,5|4,1 4,9'],
 '4':['0,0 0,6 7,6|5,1 5,10'],
 '7':['0,0 7,0 3,10|2,5 6,5']
};
for(const [label,examples] of Object.entries(variants)){
 for(const example of examples){
  const strokes=example.split('|').map(stroke=>stroke.split(' ').map(point=>point.split(',').map(Number)));
  starters[label].push(Ink.feature(strokes));
 }
}

function readOverlappingCode(strokes,templates,roster){
 const ink=strokes.filter(stroke=>stroke.length);
 if(ink.length<2||ink.length>18)return [];
 const all=Object.fromEntries(Object.entries(starters).map(([label,shapes])=>[label,[...(templates[label]||[]),...shapes]]));
 const beam=Array.from({length:ink.length+1},()=>[]);
 beam[0]=[{code:'',cost:0,n:0}];
 for(let offset=0;offset<ink.length;offset++){
  if(!beam[offset].length)continue;
  for(let size=1;size<=Math.min(4,ink.length-offset);size++){
   const group=ink.slice(offset,offset+size);
   const feature=Ink.feature(group);
   if(!feature)continue;
   const box=boundsFor(group);
   const matches=Object.entries(all).map(([label,shapes])=>({
    label,cost:Math.min(...shapes.map(shape=>Ink.distance(feature,shape)))
   }));
   const next=beam[offset+size];
   for(const candidate of beam[offset]){
    if(candidate.box&&box.center<candidate.box.center)continue;
    const previous=candidate.box;
    const overlap=previous?Math.max(0,previous.right-box.left):0;
    const crossing=previous&&box.left<previous.center&&previous.center<box.right&&box.top<previous.bottom&&previous.top<box.bottom;
    for(const match of matches){
     if(match.cost>.75)continue;
     const code=candidate.code+match.label;
     if(!Ink.codePrefix(code))continue;
     if(roster.length&&/^\d+$/.test(code)&&!roster.some(n=>n.startsWith(String(Number(code))))&&code!=='0')continue;
     const parsed=Ink.parse(code);
     if(offset+size===ink.length&&(!parsed||roster.length&&parsed.members.some(n=>!roster.includes(n))))continue;
     next.push({code,n:candidate.n+1,cost:candidate.cost+match.cost+.12+Math.min(.2,overlap)+(crossing?.30:0),box});
    }
   }
   next.sort((a,b)=>a.cost/a.n-b.cost/b.n);
   next.splice(32);
  }
 }
 return beam.at(-1).map(item=>({code:item.code,d:item.cost/item.n-.12,auto:false,method:'segmented'}))
  .filter(item=>item.d<=.60);
}

function boundsFor(strokes){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const stroke of strokes)for(const [x,y] of stroke){
  left=Math.min(left,x);right=Math.max(right,x);
  top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return {left,right,top,bottom,center:(left+right)/2};
}

// Two tall, independently drawn digits followed by a crossed plus
// must compete as two digits even when their horizontal ranges overlap.
function digitPair(strokes,roster){
 if(strokes.length!==4||strokes.some(s=>s.length<2))return [];
 const [first,second,a,b]=strokes.map(s=>boundsFor([s]));
 const height=box=>box.bottom-box.top;
 const width=box=>box.right-box.left;
 const [bar,stem]=width(a)>width(b)?[a,b]:[b,a];
 if(width(bar)<2*height(bar)||height(stem)<2*width(stem)||
    stem.center<bar.left||stem.center>bar.right||bar.top>stem.bottom||bar.bottom<stem.top||
    second.center<=first.center||stem.center<=second.center||
    Math.min(height(first),height(second))<.55*Math.max(height(first),height(second)))return [];
 const digits=strokes.slice(0,2).map(stroke=>{
  const feature=Ink.feature([stroke]);
  return Array.from({length:10},(_,n)=>Math.min(...starters[n].map(t=>Ink.distance(feature,t))));
 });
 const options=[];
 for(let n=10;n<100;n++){
  if(roster.length&&!roster.includes(String(n)))continue;
  const d=(digits[0][Math.floor(n/10)]+digits[1][n%10])/2;
  if(d<.58)options.push({code:n+'+',d,auto:false,method:'pair'});
 }
 return options.sort((a,b)=>a.d-b.d).slice(0,3);
}

function legacyRead(strokes,templates,roster,aspect){
  const trained=Ink.recognise(strokes,templates,roster);
  // Cell coordinates are fractions. Compare starter glyphs in physical proportions.
  // Keep the original fractions for the user's existing whole-code samples.
  const physical=strokes.map(line=>line.map(([x,y])=>[x*aspect,y]));
  const starter=Ink.recognise(physical,starters,roster);
  const segmented=!trained?.auto&&(!starter?.code||starter.d>.22)?readOverlappingCode(physical,{},roster):[];
  // A starter match never authorizes automatic acceptance.
  const untrained=[...(starter?.code?[{...starter,auto:false}]:[]),...segmented].sort((a,b)=>a.d-b.d);
  const pairs=digitPair(physical,roster);
  let preferred=trained?.auto||trained?.code&&(!untrained.length||trained.d<=untrained[0].d+.09)?trained:untrained[0];
  if(pairs.length&&(!preferred?.code||/^\d[+]$/.test(preferred.code)||(!trained?.code&&pairs[0].d<preferred.d))){
   preferred=pairs[0];
  }
  const alternatives=[...new Set([preferred?.code,...pairs.map(p=>p.code),...untrained.map(x=>x.code),...(trained?.alternatives||[]),...(starter?.alternatives||[])].filter(Boolean))].slice(0,4);
  return preferred||alternatives.length?{...preferred,alternatives}:null;
}

// The same worker also runs the local profile audit. Model loading is shared
// by all notes, including replays started before the first load completes.
const model=typeof WorkerGlobalScope==='undefined'?null:import('./read-code.js?v=90').catch(()=>null);
self.onmessage=async e=>{
 const {id,job,strokes,templates,roster,type,aspect=1}=e.data;
 try{
  if(type==='audit'){
   self.postMessage({type,job,result:Ink.audit(templates)});
   return;
  }
  let neural=null;
  if(model){
   const engine=await model;
   try{
    if(engine)neural=await engine.readCode(strokes,aspect,roster,Ink.parse);
    else self.postMessage({type:'fallback'});
   }catch{self.postMessage({type:'fallback'});}
  }
  let result;
  if(neural&&neural.score>.015){
   const local=Ink.recognise(strokes,templates,roster);
   const conflict=local?.code&&local.code!==neural.code;
   // A distant whole-code template is a suggestion, not a veto on a
   // consistent reading. Close personal matches still trigger review.
   const strongConflict=conflict&&(local.auto||local.d<.22);
   result={...neural,method:'millirec',auto:!strongConflict&&neural.auto};
   if(conflict){
    result.alternatives=[...new Set([local.code,...result.alternatives])];
    if(local.method==='code'&&local.d<.10)result.code=local.code;
   }
  }else result=legacyRead(strokes,templates,roster,aspect);
  if(result?.code?.includes(','))result.auto=false;
  self.postMessage({id,job,result});
 }catch{self.postMessage({id,job,error:true,result:null});}
};
