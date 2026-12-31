from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--no-proxy-server'])
 p=b.new_page()
 p.on('pageerror',lambda e: print(e))
 p.goto('http://localhost:3000/')
 p.wait_for_function('navigator.serviceWorker.controller!==null')
 p.context.set_offline(True)
 p.reload()
 results=p.evaluate("""async()=>{
 const input={
 '1':[[[0,25],[15,10],[14,80]]],
 '0':[[[20,10],[9,11],[2,24],[0,58],[7,73],[16,80],[28,76],[36,63],[38,24],[33,14],[19,10]]],
 'K':[[[0,10],[0,80]],[[39,10],[0,46],[40,80]]],
 'k':[[[1,8],[1,80]],[[32,34],[1,57],[33,80]]],
 'e':[[[1,56],[32,54],[30,42],[22,36],[10,37],[2,47],[1,61],[7,73],[19,78],[33,72]]],
 'E':[[[0,10],[0,80]],[[0,10],[40,10]],[[0,44],[31,44]],[[0,80],[40,80]]],
 'Ē':[[[40,10],[0,10],[0,80],[40,80]],[[0,44],[31,44]]],
 'È':[[[39,13],[2,11],[1,40],[33,43],[0,45],[3,81],[41,76]]],
 'S':[[[38,18],[29,11],[14,10],[3,18],[2,29],[12,39],[28,46],[37,55],[36,67],[25,77],[11,77],[1,69]]],
 '+':[[[0,43],[40,43]],[[20,23],[20,66]]],
 '=':[[[0,38],[40,38]],[[0,54],[40,54]]],
 '-':[[[0,43],[40,43]]]
 };
 const test=new Worker('recogniser-0022.js?v=90');
 const outputs=[];
 for(const code of ['1+S','10=S','10-S','10S+','1S=','1+','10=','10+S','10E','1E','10Ē','10È','10+K','10-K','10=K','10+SK','E','10+k','10-k','10=k','e','10e']){
  let x=8;
  const strokes=[...code].flatMap(c=>{
   const lines=input[c].map(line=>line.map(([a,b])=>[(a+x)/220,b/100]));
   x+=c==='1'?27:49;
   return lines;
  });
  const result=await new Promise(resolve=>{
   const timer=setTimeout(()=>resolve(null),5000);
   test.onmessage=e=>{if(e.data.id){clearTimeout(timer);resolve(e.data.result)}};
   test.postMessage({id:1,job:1,strokes,aspect:2.2,roster:['1','10','13','9','6'],templates:{}});
  });
  outputs.push([code.toUpperCase().replace(/[ĒÈ]/g,"E"),result?.method,result?.code,result?.auto]);
 }
 return outputs
}""")
 for expected,method,actual,auto in results:
  assert expected==actual and method=='millirec' and auto,(expected,method,actual,auto)
 print('Offline simulated strokes passed',len(results))
