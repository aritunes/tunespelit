// node test/compare-parity.cjs <v0.14 baseline.html> [report.json]
// Warm up both views after transition and time a slow, repeatable camera pan.
if(!process.argv[2])throw Error('Provide the baseline HTML file');
const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const report={browser:browser.version(),cpu:require('os').cpus()[0].model,rows:[]};
 try {
 for(const quality of ['low','max'])for(const version of ['v014','current']){
  const file=path.resolve(version==='current'?'first-light/index.html':process.argv[2]);
  const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  await p.goto(require('url').pathToFileURL(file).href+'?q='+quality);
  await p.locator('#bNew').click({timeout:80000});
  const details=await p.evaluate(()=>{
   const b=__sky;b.hold(true);b.advance(200,.05);
   const gl=b.renderer.getContext();
   return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight,b.opts.quality];
  });
  report.gpu=details[0];
  if(details[3]!==quality)throw Error('Incorrect graphics preset: '+details[3]);
  for(const [name,x,y,a] of [['atrium',3.31,3.28,-.771],['hydro',8.4,-21.13,-1.931]]){
   const row=await p.evaluate(async([x,y,a])=>{
    const b=__sky,gl=b.renderer.getContext(),s=b.G.state;
    if(s.era!==2280){
     s.era=2280;s.branch='NONE';s.ship.done=s.arrived=s.isolated=true;s.hydro.step='inspect';
     b.begin(s,{x,y,z:0,yaw:a});b.setMood('day2280');
    }
    b.player.place(x,y,0,a,-.06);b.advance(75,.04);
    let last,ms=[],calls=[],tris=[];
    for(let i=0;i<300;i++){
      await new Promise(requestAnimationFrame);const now=performance.now();
      if(i>=120){ms.push(now-last);calls.push(b.renderer.info.render.calls);tris.push(b.renderer.info.render.triangles)}
      last=now;b.player.yaw=a+.06*Math.sin(i/18);b.frame(1/60);b.paint(1/60);
    }
    const q=(v,f)=>Number(v.sort((a,b)=>a-b)[Math.ceil(f*v.length)-1].toFixed(2));
    return {frames:ms.length,p50:q(ms,.5),p95:q(ms,.95),calls:q(calls,.5),triangles:q(tris,.5),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
   },[x,y,a]);
   const line={version,quality,name,...row,bytes:fs.statSync(file).size};console.log(JSON.stringify(line));report.rows.push(line);
   if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2));
  }
  await p.close();
 }
 }finally{await browser.close()}
})();
