// Use the same filtered snapshot for the screen, print dialog and offline PDF.
let pdfReady;
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.onload=resolve;script.onerror=reject;script.src=src;
  document.head.append(script);
 });
}
function pdfTable(table,caption){
 const count=table.rows[0].cells.length;
 const body=Array.from(table.rows,(row,i)=>{
  const cells=Array.from(row.cells,cell=>({
   text:cell.textContent,colSpan:cell.colSpan,bold:!i,
   color:i?'#1a1a1a':'#ffffff',fillColor:!i?'#18181b':i%2?'#f4f4f5':'#ffffff'
  }));
  while(cells.length<count)cells.push({});
  return cells;
 });
 const widths=table.classList.contains('participation')?['*',...(count===6?[95]:[]),42,74,45,57]:
  count<8?Array(count).fill('*'):['*',...Array(6).fill(17),25,41,38,...(count===11?[64]:[])];
 if(caption){
  body.unshift([{...caption,colSpan:count,margin:[0,5,0,4],fontSize:13,bold:true,color:'#ba122b'},...Array(count-1).fill('')]);
 }
 return {table:{body,headerRows:caption?2:1,keepWithHeaderRows:1,dontBreakRows:true,widths},
  layout:'noBorders',fontSize:9,margin:[0,4,0,6]};
}
function pdfMap(card){
 const svg=card.querySelector('svg').cloneNode(true);
 svg.setAttribute('font-family','Roboto');
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
 return {width:'*',alignment:'center',stack:[
  {text:card.querySelector('strong').textContent.replace('→','>'),bold:true},
  {text:card.querySelector('small').textContent,fontSize:8,margin:[0,2,0,3]},
  {svg:svg.outerHTML,width:154},
  {text:card.querySelector('p')?.textContent.replaceAll('→','>')||'',fontSize:8,margin:[0,3,0,6]}
 ]};
}
function reportDocument(){
 const content=[];
 const title=$('coachTitle').textContent;
 for(const node of $('coachReport').children){
  if(node.classList.contains('map-grid')){
   const cards=Array.from(node.children,pdfMap);
   for(let i=0;i<cards.length;i+=2){
    content.push({unbreakable:true,columns:cards.slice(i,i+2),columnGap:12});
   }
  }else if(node.matches('table,.tablescroll')){
   // Keep each table heading with its first row and repeat it on later pages.
   const caption=node.previousElementSibling?.matches('h3')?content.pop():null;
   content.push(pdfTable(node.matches('table')?node:node.querySelector('table'),caption));
  }else if(node.classList.contains('coach-metrics')){
   content.push({columns:Array.from(node.children,p=>({text:p.innerText,bold:true})),columnGap:16,margin:[0,8,0,6]});
  }else{
   const h=node.tagName==='H3',small=node.tagName==='SMALL';
   content.push({text:node.textContent,pageBreak:node.classList.contains('map-start')?'before':undefined,
    color:h?'#ba122b':small?'#52525b':'#18181b',bold:h||node.tagName==='H2',
    fontSize:h?13:small?9:node.tagName==='H2'?21:10,margin:[0,h?9:1,0,4],headlineLevel:h?1:0});
  }
 }
 return {
  info:{title,author:'Ink Scout'},pageSize:'A4',pageMargins:[32,44,32,40],defaultStyle:{fontSize:10},
  header:{text:'INK SCOUT    /    VOLLEY:TACTICS',bold:true,color:'#ba122b',margin:[32,18]},
  footer:(n,total)=>({columns:[{text:'designed by Adam Balcerek'},{text:n+' / '+total,alignment:'right'}],fontSize:9,margin:[32,12],color:'#52525b'}),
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
