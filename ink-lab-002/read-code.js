import { MillirecCharCnnCore } from './millirec/core.js';

const [digits, mixed] = await Promise.all(['digits','all'].map(option => MillirecCharCnnCore.create(option)));

function bounds(line) {
 const xs=line.map(p=>p.x), ys=line.map(p=>p.y);
 const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys);
 return {left,right,top,bottom,w:right-left,h:bottom-top};
}

function slope(line){
 return (line.at(-1).y-line[0].y)/(line.at(-1).x-line[0].x);
}

// A connected pair of ones has two tall peaks and a deep valley.
// Only offer the split inside a multi-player number, for manual review.
function twinPeaks(group){
 if(group.ink.length!==1)return false;
 const line=group.ink[0];
 const high=group.top+.35*group.h,low=group.bottom-.35*group.h;
 const first=line.findIndex(p=>p.y<high);
 const valley=line.findIndex((p,i)=>i>first&&p.y>low);
 return first>0&&valley>first&&line.at(-1).y>low&&line.some((p,i)=>
  i>valley&&p.y<high&&p.x-line[first].x>.32*group.w);
}

// A two-stroke R has a stem and a loop that comes back to the
// stem before finishing out to the right. A B finishes at the stem.
function receptionShape(group){
 if(group.ink.length!==2)return false;
 const [stem,loop]=group.ink;
 const line=bounds(stem);
 if(line.h<.65*group.h||line.w>.35*line.h)return false;
 const end=loop.at(-1);
 const turn=loop.findIndex(p=>p.y>group.top+.55*group.h&&p.x<group.left+.5*group.w);
 return turn>0&&end.x>group.right-.2*group.w&&end.y>group.top+.48*group.h&&
  loop.slice(0,turn).some(p=>p.x>group.left+.55*group.w);
}

// Strip the rating before classifying numbers. A plus is two crossing lines
// in either order. The dot of an exclamation mark can be a single point.
function takeRating(lines) {
 if(lines.length<2)return '';
 const last=bounds(lines.at(-1)), prior=bounds(lines.at(-2));
 const horizontal=b=>b.w>1.45*b.h;
 const vertical=b=>b.h>1.45*b.w;
 const [bar,stem]=horizontal(last)?[last,prior]:[prior,last];
 const center=(stem.left+stem.right)/2;
 if(lines.length>=3){
  let grade='';
  if(horizontal(bar)&&vertical(stem)&&center>=bar.left&&center<=bar.right&&bar.top<=stem.bottom&&bar.bottom>=stem.top)grade='+';
  else if(last.w>last.h&&prior.w>prior.h&&last.left<prior.right&&prior.left<last.right&&
    Math.abs(slope(lines.at(-1))-slope(lines.at(-2)))<.7)grade='=';
  else if(vertical(prior)&&last.top>=prior.bottom&&Math.max(last.w,last.h)<.35*prior.h&&Math.abs(last.left-prior.left)<.55*prior.h)grade='!';
  if(grade){lines.splice(-2);return grade;}
 }
 if(horizontal(last)){lines.pop();return '-';}
 return '';
}

// Look for a distinct, full-height E before removing the rating. Its final
// bar alone otherwise looks like a minus and two bars look like an equals.
async function takeError(lines){
 for(let count=Math.min(4,lines.length-1);count>=1;count--){
  const tail=lines.slice(-count), box=bounds(tail.flat());
  const jersey=bounds(lines.slice(0,-count).flat());
  if(!box.h||!jersey.h||box.left<jersey.right-.06*box.h||
     box.h<.52*jersey.h||box.h>1.8*jersey.h||box.w<.18*box.h||box.w>1.25*box.h)continue;
  const bars=[];
  let stem=false;
  for(const line of tail){
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(Math.abs(b.x-a.x)>1.4*Math.abs(b.y-a.y))bars.push([a,b]);
    if(Math.max(a.x,b.x)<box.left+.36*box.w&&Math.abs(b.y-a.y)>Math.abs(b.x-a.x))stem=true;
   }
  }
  const arms=[0,.5,1].every(y=>bars.some(pair=>pair.some(p=>
   Math.abs((p.y-box.top)/box.h-y)<.2&&p.x>box.left+.48*box.w)));
  if(!arms||!stem)continue;
  const vote=await mixed.recognize(tail,{only:'EABDRS23568'});
  if(vote?.[0]?.char==='E'||(count>=2&&tail.some(line=>{
   const b=bounds(line);
   return b.h>.75*box.h&&b.w<.35*box.w&&b.left<box.left+.2*box.w;
  }))){
   lines.splice(-count);
   return true;
  }
 }
 return false;
}

export async function readCode(strokes,aspect,roster,parse) {
 if(strokes.length>20)return null;
 const lines=strokes.filter(line=>line.length).map(line=>line.map(([x,y])=>({x:x*aspect*100,y:y*100})));
 // The S *after* a rating describes set quality. An S before it
 // is still a serve. Require a rating between the jersey and the S.
 const personal=await takeError(lines);
 let suffix='';
 if(!personal&&lines.length>=3){
  const prefix=lines.slice(0,-1), tail=lines.at(-1), box=bounds(tail);
  const rating=takeRating(prefix);
  if(['+','=','-'].includes(rating)&&box.h>0&&box.w>.14*box.h&&
     box.left+box.w/2>bounds(lines.at(-2)).right){
   const vote=await mixed.recognize([tail],{only:'S5B238DR'});
   // A handwritten S can look like 5. Check both bends in that case.
   const l=box.left+box.w*.35,r=box.right-box.w*.35;
   const bends=tail.some(p=>p.x<l&&p.y<box.top+.5*box.h)&&
    tail.some(p=>p.x>r&&p.y>box.top+.5*box.h);
   if(vote?.[0]?.char==='S'||(bends&&tail[0].x>r&&tail.at(-1).x<l)){
    suffix='S';
    lines.pop();
   }
  }
 }
 const grade=personal?'E':takeRating(lines);
 if(!grade)return null;
 let agreement=true;
 const scale=Math.max(...lines.map(line=>bounds(line).h));
 const groups=[];
 for(const line of lines){
  const box=bounds(line), previous=groups.at(-1);
  if(Math.max(box.w,box.h)<.06*scale)continue;
  if(previous&&box.left<previous.right&&box.right>previous.left&&
     (Math.min(box.w,previous.w)===0||Math.min(box.right,previous.right)-Math.max(box.left,previous.left)>.35*Math.min(box.w,previous.w))){
   previous.ink.push(line);
   Object.assign(previous,bounds(previous.ink.flat()));
  }else groups.push({...box,ink:[line]});
 }
 const height=Math.max(...groups.map(g=>g.h));
 const separator=g=>g.h<height*.57&&g.w<height*.2;
 const grouped=groups.some((g,i)=>i>0&&i<groups.length-2&&separator(g));
 if(grouped)agreement=false;
 let paths=[{code:'',score:1}];
 for(const [index,group] of groups.entries()){
  let readings;
  if(index>0&&index<groups.length-2&&separator(group)){
   readings=[{char:',',prob:1}];
  }else if(!personal&&index===groups.length-1&&index>0){
   if(grouped){
    readings=[{char:'B',prob:1}];
   }else if(receptionShape(group)){
    readings=[{char:'R',prob:1}];
   }else readings=await mixed.recognize(group.ink,{only:'0123456789ABDRS'});
   if(readings?.length&&/^[0-9]$/.test(readings[0].char)){
    const numeric=await digits.recognize(group.ink);
    if(numeric?.length){
     const runnerUp=readings[1]?.prob||0;
     agreement=numeric[0].char===readings[0].char&&readings[0].prob>10*runnerUp;
     const extra=readings.filter(r=>!numeric.some(n=>n.char===r.char));
     readings=[...numeric,...extra.map(r=>({...r,prob:Math.min(r.prob,numeric[0].prob*0.5)}))];
    }
   }
  }else if(grouped&&twinPeaks(group)&&(!roster.length||roster.includes('11'))){
   readings=[{char:'11',prob:1}];
  }else readings=await digits.recognize(group.ink);
  if(!readings?.length)return null;
  // Check stability under width changes. A single high model score does
  // not establish that the jersey number is unambiguous.
  if(readings[0].char!==','){
   const number=/[0-9]/.test(readings[0].char);
   for(const width of [.75,1.35]){
    const variant=group.ink.map(line=>line.map(({x,y})=>({x:x*width,y})));
    const vote=number?await mixed.recognize(variant,{only:'0123456789'}):
     await mixed.recognize(variant,{only:'0123456789ABDRS'});
    if(vote?.[0]?.char!==readings[0].char)agreement=false;
   }
  }
  paths=paths.flatMap(path=>readings.map(r=>({code:path.code+r.char,score:path.score*r.prob})))
   .sort((a,b)=>b.score-a.score).slice(0,20);
 }
 const valid=paths.map(p=>({...p,code:p.code+grade+suffix})).filter(p=>{
  const event=parse(p.code);
  return event&&(!roster.length||event.members.every(n=>roster.includes(n)));
 });
 if(!valid.length)return null;
 const best=valid[0];
 const auto=agreement&&roster.length>0&&best.score>=.65&&best.code===paths[0].code+grade+suffix;
 return {...best,auto,alternatives:valid.slice(0,4).map(p=>p.code)};
}
