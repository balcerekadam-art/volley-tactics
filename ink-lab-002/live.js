// The same filtered counts feed the sidebar, report and presentation.
const panelKey=BASE+':panel';
const panelButtons=[...document.querySelectorAll('.liveTabs button')];
function selectPanel(name,remember=true){
 if(!panelButtons.some(b=>b.dataset.panel===name))name='stats';
 for(const button of panelButtons){
  const show=button.dataset.panel===name;
  $(button.getAttribute('aria-controls')).hidden=!show;
  button.setAttribute('aria-pressed',String(show));
 }
 $('panelBody').scrollTop=0;
 if(remember&&name==='maps')renderDirectionQueue(reportFilter());
 if(remember)try{localStorage.setItem(panelKey,name);}catch{}
}
for(const button of panelButtons)button.onclick=()=>selectPanel(button.dataset.panel);
try{selectPanel(localStorage.getItem(panelKey),false);}catch{selectPanel('stats',false);}
$('recentNote').onclick=()=>{
 $('pendingOnly').checked=false;
 renderReport();
 selectPanel('notes',false);
 $('log').scrollTop=0;
};
function scopedSides(filter){
 return filter.side?[filter.side]:['our','opp'];
}
function club(side){
 return side==='opp'&&db.fixture?.opponent?db.fixture.opponent:sideName(side);
}
function teamNumbers(stats,side){
 const get=skill=>stats.teams[side+'|'+skill]||Ink.blank();
 const attack=get('A'),serve=get('S'),receive=get('R'),block=get('B');
 const percent=(n,total)=>total?Math.round(100*n/total)+'%':'—';
 return {
  attack:percent(attack.points,attack.n),efficiency:percent(attack.points-attack.errors,attack.n),
  reception:percent(receive['+']+receive['!'],receive.n),
  points:attack.points+serve.points+block.points, kills:attack.points,aces:serve.points,
  blocks:block.points,mistakes:attack.errors+serve.errors,errors:get('E').n,
  attempts:attack.n,received:receive.n,digs:get('D').n
 };
}
const comparisonLabels={
 attack:tr('Skuteczność ataku','Kill percentage'),
 efficiency:tr('Efektywność ataku','Attack efficiency'),
 reception:tr('Przyjęcie + / !','Reception + / !'),
 kills:tr('Punkty z ataku','Kills'),
 aces:tr('Asy serwisowe','Aces'),
 blocks:tr('Punktowe bloki','Kill blocks'),
 digs:tr('Obrony','Digs'),
 mistakes:tr('Błędy ataku i zagrywki','Attack & serve errors'),
 errors:tr('Błędy ogólne','General errors')
};
function comparison(stats,filter,keys=Object.keys(comparisonLabels)){
 const sides=scopedSides(filter);
 const values=sides.map(side=>teamNumbers(stats,side));
 return '<table class="comparison"><thead><tr><th><span class="liveDot">LIVE</span></th>'+
  sides.map(s=>'<th class="'+s+'">'+esc(club(s))+'</th>').join('')+'</tr></thead><tbody>'+
  keys.map(k=>'<tr class="metric-'+k+'"><td>'+comparisonLabels[k]+(k==='errors'?' <b class="eBadge">E</b>':'')+'</td>'+
   values.map(v=>'<td>'+v[k]+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function personalErrors(stats,filter){
 const rows=Object.entries(stats.players).filter(([id])=>id.endsWith('|E')).map(([id,g])=>{
  const [side,n]=id.split('|');
  return [club(side),playerLabel(side,n),g.n];
 }).sort((a,b)=>a[0].localeCompare(b[0])||b[2]-a[2]);
 const totals=scopedSides(filter).map(s=>esc(club(s))+' · '+teamNumbers(stats,s).errors);
 return '<h3 class="errorHeading">'+comparisonLabels.errors+' · E</h3><p class="errorTotal">'+totals.join(' &nbsp; / &nbsp; ')+'</p>'+
   detailTable(tr('Błędy osobiste','Personal errors'),[tr('Strona','Side'),tr('Zawodnik','Player'),'E'],rows,'errorTable');
}
function renderLive(stats,filter,all){
 $('liveStats').innerHTML=comparison(stats,filter)+tipTable(stats,filter);
 $('personalStats').innerHTML=personalErrors(stats,filter)+tipTable(stats,filter,true);
 const pending=all.filter(e=>e.state==='pending'&&!jobs.has(e.id)).length;
 const badge=$('noteBadge');
 badge.hidden=!pending;
 badge.textContent=pending||'';
 const entry=all.at(-1),button=$('recentNote');
 button.hidden=!entry;
 if(entry){
  const status=entry.state==='pending'?(jobs.has(entry.id)?tr('Odczytuję…','Reading…'):tr('Sprawdź','Review')):
    entry.state==='provisional'?tr('Wstępny','Provisional'):tr('Zapisano','Saved');
  button.innerHTML='<b>'+esc(entry.code||entry.suggested||'…')+'</b><span>'+esc(club(entry.side))+' · Z'+entry.zone+'</span><small>'+status+' ›</small>';
 }
}

function tipTable(stats,filter,players=false){
 const rows=[];
 const values=t=>[t.attempts,t.successful,t.errors,t.continued,Math.round(t.success)+'%',Math.round(t.efficiency)+'%'];
 for(const side of scopedSides(filter)){
  const total=stats.teams[side+'|A']?.tips;
  if(!total?.attempts)continue;
  if(!players)rows.push([club(side),...values(total)]);
  else for(const [key,g] of Object.entries(stats.players)){
   const [team,n]=key.split('|');
   if(team===side&&g.tips.attempts)rows.push([club(side)+' · #'+n,...values(g.tips)]);
  }
 }
 return detailTable(players?tr('Kiwki zawodników','Player tips'):tr('Kiwki','Tip attacks'),
  [players?tr('Zawodnik','Player'):tr('Zespół','Team'),'N','+','−','=',tr('Skut.','Success'),tr('Efekt.','Efficiency')],rows,players?'playerTips':'teamTips');
}
