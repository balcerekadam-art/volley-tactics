// Use the same filtered snapshot for the screen, print dialog and offline PDF.
let pdfReady;
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.onload=resolve;script.onerror=reject;script.src=src;
  document.head.append(script);
 });
}
const red='#c61432',black='#16171d',gray='#565b68';
const pdfLine=(width=521,color='#d9dce2')=>({canvas:[{type:'line',x1:0,x2:width,y1:0,y2:0,lineWidth:1,lineColor:color}]});
function pdfTable(table,caption){
 const count=table.rows[0].cells.length;
 const body=Array.from(table.rows,(row,i)=>{
  const cells=Array.from(row.cells,(cell,j)=>({
   text:cell.textContent,colSpan:cell.colSpan,bold:!i||!j||cell.classList.contains('lead'),
   alignment:j?'center':'left',color:!i?'#fff':cell.classList.contains('lead')?red:black,
   fillColor:!i?black:i%2?'#f2f3f6':'#fff'
  }));
  while(cells.length<count)cells.push({});
  return cells;
 });
 let widths=Array(count).fill('*');
 if(table.matches('.participation'))widths=['*',...(count===6?[86]:[]),40,66,38,53];
 if(table.matches('.rotationTable'))widths=[36,35,55,35,62,'*','*'];
 if(table.matches('.coach-set'))widths=[85,'*','*'];
 if(table.matches('.errorTable'))widths=[126,'*',50];
 if(table.matches('.actionHistory'))widths=[35,60,'*',65,106];
 if(count>=10)widths=['*',...Array(6).fill(15),19,31,34,...(count===11?[55]:[])];
 if(caption)body.unshift([{...caption,colSpan:count,margin:[0,6,0,3]},...Array(count-1).fill('')]);
 const compact=table.matches('.participation,.actionHistory,.errorTable')||count===10;
 const pad=i=>i===0&&caption?0:compact?2:3;
 return {table:{body,headerRows:caption?2:1,keepWithHeaderRows:1,dontBreakRows:true,widths},
  layout:{vLineWidth:()=>0,hLineWidth:()=>0,paddingTop:pad,paddingBottom:pad},
  fontSize:count>=10?8.3:9,margin:[0,1,0,5]};
}
function pdfMap(card,width){
 const svg=card.querySelector('svg').cloneNode(true);
 svg.setAttribute('font-family','Roboto');
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
 return {width:'*',alignment:'center',stack:[
  {text:card.querySelector('strong').textContent.replaceAll('→','>'),bold:true,color:black,fontSize:10},
  {text:card.querySelector('small').textContent,fontSize:8,color:gray,margin:[0,2,0,4]},
  {svg:svg.outerHTML,width},
  {text:card.querySelector('p')?.textContent.replaceAll('→','>')||'',fontSize:8,margin:[0,2,0,3]}
 ]};
}
function pdfCards(node){
 const cards=Array.from(node.children,card=>{
  const metrics=Array.from(card.querySelectorAll('div'),metric=>({
   stack:[{text:metric.firstChild.textContent,bold:true,fontSize:16},
    {text:metric.lastChild.textContent,fontSize:7.5,color:gray}]
  }));
  return {width:'*',table:{widths:['*'],body:[[{fillColor:'#f2f3f6',margin:[6,5],stack:[
    {text:card.querySelector('h4').textContent,bold:true,color:red,fontSize:11,margin:[0,0,0,4]},
    {columns:metrics,columnGap:3},
    {text:card.querySelector('small').textContent,color:gray,fontSize:8,margin:[0,6,0,0]}
   ]}]]},layout:'noBorders'};
 });
 return {columns:cards,columnGap:9,margin:[0,6,0,8],unbreakable:true};
}
function reportDocument(){
 const content=[];
 const courts=$('coachReport').querySelectorAll('.map-card');
 const routeChars=Array.from(courts,c=>c.querySelector('p')?.textContent.length||0);
 const mapRows=Array.from($('coachReport').querySelectorAll('.map-grid')).reduce((n,g)=>n+Math.ceil(g.childElementCount/2),0);
 const courtWidth=mapRows===3?Math.max(98,145-Math.max(...routeChars)*.135):mapRows===2?188:215;
 const head=$('coachReport').querySelector('.reportHead');
 const title=head.querySelector('strong').textContent,scope=head.querySelector('span').textContent;
 const image=document.querySelector('.courtBrand img');
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=132;
 canvas.getContext('2d').drawImage(image,0,0,132,132);
 for(const node of $('coachReport').children){
  if(node===head){
   content.push({text:title,bold:true,fontSize:21,color:black,margin:[0,3,0,2]},
    {text:scope,color:gray,fontSize:10,margin:[0,0,0,5]});
  }else if(node.classList.contains('detailStart')){
   if(node.classList.contains('newPage'))content.push({text:'',pageBreak:'before'});
  }else if(node.classList.contains('map-grid')){
   const cards=Array.from(node.children,card=>pdfMap(card,courtWidth));
   for(let i=0;i<cards.length;i+=2){
    content.push({unbreakable:true,columns:cards.slice(i,i+2),columnGap:12,margin:[0,6,0,5]});
   }
  }else if(node.matches('table,.tablescroll')){
   const caption=node.previousElementSibling?.matches('h3')?content.pop():null;
   content.push(pdfTable(node.matches('table')?node:node.querySelector('table'),caption));
  }else if(node.classList.contains('coach-metrics')){
   content.push(pdfCards(node));
  }else{
   const h=node.matches('h3'),small=node.matches('small');
   content.push({text:node.textContent,pageBreak:node.classList.contains('map-start')?'before':undefined,
    color:h?red:small?gray:black,bold:h,
    fontSize:h?12:small?8.5:9.5,margin:[0,h?9:1,0,4],headlineLevel:h?1:0});
  }
 }
 return {
  info:{title,author:'Ink Scout'},pageSize:'A4',pageMargins:[37,67,37,48],defaultStyle:{fontSize:10,color:black},
  images:{mark:canvas.toDataURL()},
  header:()=>({margin:[37,20,37,0],stack:[{
   columns:[{image:'mark',width:30},{text:['INK',{text:'SCOUT',color:'#ff4158'}],color:black,fontSize:14,bold:true,margin:[6,6]},
   {text:$('coachTitle').textContent.toUpperCase(),bold:true,color:gray,alignment:'right',characterSpacing:1.6,fontSize:9,margin:[0,8,0,0]}]
  },{...pdfLine(521,red),margin:[0,6,0,0]}]}),
  footer:(n,total)=>({margin:[37,8,37,0],stack:[pdfLine(),{columns:[
   {text:'designed by Adam Balcerek',width:'auto'}, {text:scope,alignment:'center'},
   {text:n+'   /   '+total,width:55,bold:true,alignment:'right',color:red}
  ],fontSize:8,margin:[0,8,0,0],color:gray}]}),
  pageBreakBefore:(node,following)=>node.headlineLevel===1&&!following.length,
  content
 };
}
$('downloadReport').onclick=async()=>{
 const button=$('downloadReport'),label=button.textContent;
 button.disabled=true;button.textContent=tr('Tworzę PDF…','Creating PDF…');
 try{
  pdfReady??=loadScript('pdf/pdfmake.min.js').then(()=>loadScript('pdf/vfs_fonts.js'));
  await pdfReady;
  const report=pdfMake.createPdf(reportDocument());
  const file=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('PDF timeout')),30000);
   report.getBlob(blob=>{clearTimeout(timer);resolve(blob);});
  });
  const name=matchLabel(db.fixture).replace(/[^\p{L}\d]+/gu,'-');
  await deliver(new File([file],'Ink-Scout-'+name+'.pdf',{type:'application/pdf'}),false);
 }catch{
  pdfReady=null;
  alert(tr('Nie udało się utworzyć PDF. Wybierz Drukuj i zapisz jako PDF.','PDF creation failed. Choose Print and save as PDF.'));
 }finally{button.disabled=false;button.textContent=label;}
};

// Capture the same scope as the open report, so pending handwriting and
// changes to the live filters cannot change a presentation halfway through.
let slides=[],slideIndex=0;
function buildSlides({stats,filter,scores,title,scope,coverage,note,poorSummary}){
 slides=[];
 const report=$('coachReport');
 $('deckFixture').textContent=title+'  /  '+scope;
 function add(title,html,style=''){
  slides.push({title,html,style});
 }
 for(let i=0;i<scores.length;i+=5){
  const boxes=scores.slice(i,i+5).map(([n,[a,b]])=>
   '<div><small>SET '+n+(n===db.set&&!db.setEnded?' · LIVE':'')+'</small><b><span class="'+(a>b?'win':'')+'">'+a+'</span> : <span class="'+(b>a?'win':'')+'">'+b+'</span></b></div>').join('');
  add(esc(club('our'))+' <em> / </em> '+esc(club('opp')),
   '<div class="setBoxes">'+boxes+'</div><p>'+esc(coverage)+'</p>'+(note?'<p>'+esc(note)+'</p>':''),'opener');
 }
 const compare=keys=>{
  const table=document.createElement('div');
  table.innerHTML=comparison(stats,filter,keys);
  table.querySelector('.liveDot').remove();
  const values=Array.from(table.querySelectorAll('tbody td:not(:first-child)'),c=>Number(c.textContent));
  const max=keys.includes('attack')?100:Math.max(...values,1);
  for(const row of table.querySelectorAll('tbody tr')){
   const cells=Array.from(row.cells).slice(1);
   for(const cell of cells){
    const value=parseFloat(cell.textContent);
    if(!Number.isFinite(value)||value<0)continue;
    const bar=document.createElement('i');
    bar.style.width=100*value/max+'%';
    cell.append(bar);
   }
  }
  return table.innerHTML;
 };
 add(tr('Punkty i błędy','Points and errors'),compare(['kills','aces','blocks','mistakes','errors']));
 add(tr('Atak i przyjęcie','Attack and reception'),compare(['attack','efficiency','reception'])+
  '<div class="sampleCounts">'+Array.from(report.querySelectorAll('.coach-metrics section'),card=>'<p><b>'+esc(card.querySelector('h4').textContent)+'</b> · '+esc(card.querySelector('small').textContent)+'</p>').join('')+'</div>');
 if(poorSummary)add(report.querySelector('.poorHeading').textContent,'<div class="poorSlides">'+Array.from(report.querySelectorAll('.poorLine'),p=>p.outerHTML).join('')+'</div>');
 for(const side of scopedSides(filter)){
  const numbers=new Set(playerAppearances(stats.events,filter).filter(row=>row.side===side).map(row=>row.number));
  const rows=Array.from(numbers,n=>{
   const player=k=>stats.players[side+'|'+n+'|'+k]||Ink.blank();
   const a=player('A'),s=player('S'),b=player('B');
   const name=side==='our'&&db.players?.find(p=>p.number===n)?.name;
   return ['#'+n+(name?' · '+name:''),a.points+s.points+b.points,a.n?a.points+'/'+a.n:'—',s.points,b.points,player('E').n];
  }).sort((a,b)=>b[1]-a[1]);
  const batch=Math.ceil(rows.length/Math.max(1,Math.ceil(rows.length/6)));
  const labels=[tr('Zawodnik','Player'),tr('Pkt','Pts'),tr('Atak +/N','Kills / N'),tr('Asy','Aces'),tr('Blok pkt','Kill blocks'),tr('Błędy E','Errors E')];
  for(let i=0;i<rows.length;i+=batch){
   const label=rows.length>batch?' · '+(i+1)+'–'+Math.min(i+batch,rows.length):'';
   const html=detailTable('',labels,rows.slice(i,i+batch),'slideData');
   add(esc(club(side))+' · '+tr('Zawodnicy','Players')+label,html);
  }
 }
 const rotations=report.querySelector('.rotationTable');
 if(rotations)add(report.querySelector('.rotationHead').textContent,rotations.outerHTML);
 for(const table of report.querySelectorAll('.teamTips,.playerTips,.participation')){
  const rows=Array.from(table.tBodies[0].rows,row=>row.outerHTML);
  const batch=Math.ceil(rows.length/Math.max(1,Math.ceil(rows.length/6)));
  const title=table.closest('.tablescroll').previousElementSibling.textContent;
  for(let i=0;i<rows.length;i+=batch){
   const label=rows.length>batch?' · '+(i+1)+'–'+Math.min(i+batch,rows.length):'';
   add(title+label,'<table class="slideData">'+table.tHead.outerHTML+'<tbody>'+rows.slice(i,i+batch).join('')+'</tbody></table>');
  }
 }
 report.querySelectorAll('.map-grid').forEach(grid=>{
  const cards=Array.from(grid.children,card=>{
   const copy=card.cloneNode(true);
   // The slides show the court and sample size. Route lists remain in print.
   copy.querySelector('p')?.remove();
   return copy.outerHTML;
  });
  for(let i=0;i<cards.length;i+=2)add(grid.previousElementSibling.previousElementSibling.textContent,'<div class="slideMaps">'+cards.slice(i,i+2).join('')+'</div>','maps');
 });
}
function displaySlide(number){
 slideIndex=Math.max(0,Math.min(slides.length-1,number));
 const slide=slides[slideIndex];
 $('slide').className=slide.style;
 $('slide').innerHTML='<div class="slideContent"><h2 id="slideTitle">'+slide.title+'</h2>'+slide.html+'</div>';
 $('slide').scrollTop=0;
 $('backSlide').disabled=slideIndex===0;
 $('nextSlide').disabled=slideIndex===slides.length-1;
 $('slideCount').textContent=(slideIndex+1)+' / '+slides.length;
 $('slideTrack').firstChild.style.width=(100*(slideIndex+1)/slides.length)+'%';
}
$('present').onclick=()=>{
 displaySlide(0);
 $('deck').showModal();
 $('closeDeck').focus();
};
$('closeDeck').onclick=()=>$('deck').close();
$('backSlide').onclick=()=>displaySlide(slideIndex-1);
$('nextSlide').onclick=()=>displaySlide(slideIndex+1);
$('deck').addEventListener('keydown',e=>{
 const page={ArrowLeft:slideIndex-1,ArrowRight:slideIndex+1,Home:0,End:slides.length-1,PageUp:slideIndex-1,PageDown:slideIndex+1};
 if(!Object.hasOwn(page,e.key))return;
 e.preventDefault();
 displaySlide(page[e.key]);
});
let slideTouch=null;
$('slide').addEventListener('touchstart',e=>{slideTouch=e.touches.length===1?e.touches[0]:null;},{passive:true});
$('slide').addEventListener('touchend',e=>{
 if(!slideTouch)return;
 const t=e.changedTouches[0],x=t.clientX-slideTouch.clientX,y=t.clientY-slideTouch.clientY;
 slideTouch=null;
 if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)displaySlide(slideIndex+(x<0?1:-1));
},{passive:true});
