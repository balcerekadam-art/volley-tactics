const Ink=(()=>{
const skills={A:'Atak',B:'Blok',D:'Obrona',R:'Przyjęcie',S:'Zagrywka'};
const alphabet='0123456789ABDRSOVET+-,=!';
const norm=s=>String(s).toUpperCase().replace(/\s/g,'').replace(/[−–]/g,'-');
function parse(raw){
 const s=norm(raw);let m=s.match(/^(\d{1,3})(?:A)?-(?:SET|S)$/);
 const single=(n,skill,grade,poorSet=false)=>({number:String(Number(n)),members:[String(Number(n))],credit:String(Number(n)),skill,grade,poorSet});
 if(m)return single(m[1],'A','-',true);
 m=s.match(/^(\d{1,3})(?:R)?OV$/);if(m)return single(m[1],'R','ov');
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
function recogniseGlyphs(strokes,templates,roster=[]){
 const gs=groups(strokes),keys=Object.keys(templates).filter(k=>k.length===1&&alphabet.includes(k)&&templates[k]?.length);
 if(!gs.length||gs.length>18||keys.length<2)return null;
 let beam=[{code:'',d:0,parts:[],weak:false}];
 for(const g of gs){const f=feature(g.s);const rank=keys.map(c=>({c,d:Math.min(...templates[c].map(t=>distance(f,t))),samples:templates[c].length})).sort((a,b)=>a.d-b.d);if(!rank.length)return null;
 const gap=rank[1]?rank[1].d-rank[0].d:0;
 beam=beam.flatMap(x=>rank.slice(0,3).map((v,i)=>({code:x.code+v.c,d:x.d+v.d,parts:[...x.parts,v],weak:x.weak||i!==0||gap<.085||v.d>.22||v.samples<2}))).sort((a,b)=>a.d-b.d).slice(0,80);}
 const valid=beam.map(x=>({...x,parsed:parse(x.code)})).filter(x=>x.parsed&&(!roster.length||x.parsed.members.every(n=>roster.includes(n))));
 if(!valid.length)return null;const a=valid[0],margin=valid[1]?(valid[1].d-a.d)/gs.length:1;
 // Only auto if every glyph is strong, roster is explicitly set, and entire alphabet calibrated.
 const complete=[...'0123456789ABDRSOVET+-,=!'].every(c=>(templates[c]?.length||0)>=2);
 return {code:a.code,d:a.d/gs.length,margin,auto:complete&&roster.length>0&&!a.weak&&margin>.04&&a.d/gs.length<.16,glyphs:gs.length};
}
function flatten(entries){const out=[],seen=new Set();for(const e of entries){if(e.state==='deleted'||!['auto','verified'].includes(e.state))continue;const batch=parseBatch(e.code);if(!batch)continue;for(let i=0;i<batch.length;i++){const id=e.id+':'+i;if(seen.has(id))continue;seen.add(id);const p=batch[i].parsed;const credit=e.credits?.[i];if(p.skill==='B'&&p.members.length>1&&p.members.includes(credit))p.credit=credit;out.push({...p,id,source:e.id,code:batch[i].code,side:e.side,zone:e.zone,set:e.set,score:e.score,time:e.time});}}return out;}
function blank(){return {n:0,'!':0,'+':0,'=':0,'-':0,ov:0,poor:0,points:0,errors:0,unassignedPoints:0,participation:0};}
function add(g,p,individual=false){g.n++;g[p.grade]++;if(p.poorSet)g.poor++;if(p.skill==='B')g.participation++;const point=(['A','B'].includes(p.skill)&&p.grade==='+')||(p.skill==='S'&&p.grade==='!');
 if(point){if(!individual||p.skill!=='B'||p.credit===individual)g.points++;if(!individual&&p.skill==='B'&&!p.credit)g.unassignedPoints++;}
 if(p.grade==='-'&&['A','S'].includes(p.skill))g.errors++;
}
function summary(entries,{side=null,set=null}={}){const events=flatten(entries).filter(e=>(!side||e.side===side)&&(!set||e.set===set)),teams={},players={},distribution={};for(const p of events){const tk=p.side+'|'+p.skill;add(teams[tk]??=blank(),p);for(const n of p.members){const k=p.side+'|'+n+'|'+p.skill;add(players[k]??=blank(),p,n);}if(p.skill==='A'&&p.zone>=1&&p.zone<=6){const k=p.side+'|'+p.zone;add(distribution[k]??=blank(),p);}}return {events,teams,players,distribution};}

function sampleKey(label){const s=norm(label);if(s.length===1&&alphabet.includes(s))return s;return parse(s)?'code:'+s:null;}
function teach(templates,label,strokes,id){const k=sampleKey(label);if(!k||!strokes?.length||!strokes.some(s=>s.length>1))return false;const f=feature(strokes);if(!f)return false;const arr=(templates[k]||[]).filter(x=>!id||x.id!==id);arr.push({...f,id});templates[k]=arr.slice(-12);return true;}
function forget(templates,id){if(!id)return;for(const k of Object.keys(templates)){templates[k]=templates[k].filter(x=>x.id!==id);if(!templates[k].length)delete templates[k];}}

function codeSamples(templates){return Object.entries(templates).filter(([k,a])=>k.startsWith('code:')&&parse(k.slice(5))&&Array.isArray(a)&&a.length);}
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
return {skills,alphabet,norm,parse,parseBatch,feature,distance,groups,train,teach,forget,sampleKey,recognise,profile,matchCode,audit,flatten,summary};})();


self.onmessage=e=>{const {id,job,strokes,templates,roster,type}=e.data;try{if(type==='audit'){self.postMessage({type,job,result:Ink.audit(templates)});return;}self.postMessage({id,job,result:Ink.recognise(strokes,templates,roster)});}catch{self.postMessage({id,job,type,result:null});}};