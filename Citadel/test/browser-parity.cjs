// Chrome + playwright-core. Run from Citadel with the current First Light page.
// node test/browser-parity.cjs low open direct [procedural]
const assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.PARITY_OUT||fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'hope-parity-'));
fs.mkdirSync(out,{recursive:true});
console.log('Screenshots',out);
const {chromium}=require('playwright-core'),path=require('path');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
 const p=await browser.newPage({viewport:{width:1100,height:620}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190))});
 await p.addInitScript(()=>{window.decoded=[];const original=AudioContext.prototype.decodeAudioData;
 AudioContext.prototype.decodeAudioData=async function(...a){const b=await original.apply(this,a);window.decoded.push(b.duration);return b}});
 await p.goto(require('url').pathToFileURL(path.resolve('first-light/index.html')).href+'?hold&q='+(process.argv[2]||'low')+'&wheel='+(process.argv[5]||'pack'));
 const closed=process.argv[3]==='closed', orbit=process.argv[4]==='orbit', shelf=closed!==orbit, prefix=(process.argv[5]||'pack')+(orbit?'orbit':'direct')+(closed?'Dry':'Wet');
 await p.locator(orbit?'#bOrbit':'#bNew').click({timeout:80000});
 await p.evaluate(()=>{__sky.hold(true);__sky.advance(40,.05);});
 const shot=async n=>{await p.evaluate(()=>__sky.paint(.03));await p.waitForTimeout(500);await p.screenshot({path:path.join(out,prefix+n+'.jpg'),quality:94,timeout:60000})};
 const controls=()=>p.evaluate(()=>{
 const b=__sky,P=b.player;
 const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
 window.walk=(u,v)=>{const x=14-v,y=30.5-u;
   key('KeyW',true);
   for(let i=0;i<800;i++){
    const d=Math.hypot(x-P.x,y-P.y); if(d<.35)break;
    P.yaw=Math.atan2(y-P.y,x-P.x);P.pitch=0;b.advance(1,.035);
    if(i>18&&Math.hypot(P.vx,P.vy)<.04)break;
   }
   key('KeyW',false);b.advance(12,.035);
   if(Math.hypot(x-P.x,y-P.y)>.68)throw Error('blocked '+[u,v]+' at '+[30.5-P.y,14-P.x,P.z]);
 };
 window.use=id=>{
  const item=b.hydro.items.find(i=>i.id==='hydro-'+id);
  const [x,y,z]=item.p;
  P.yaw=Math.atan2(y-P.y,x-P.x);P.pitch=Math.atan2(z-P.eye,Math.hypot(x-P.x,y-P.y));
  b.advance(2,.035);
  if(b.pick()!==item)throw Error('cannot reach '+id+' got '+b.pick()?.id+' from '+[P.x,P.y,P.z]+' stage '+b.G.state.hydro.step);
  key('KeyE',true);b.advance(item.hold()?23:1,.035);key('KeyE',false);b.advance(5,.035);
 };
 });
 // Use a fixed perspective for evidence, then restore the walk position.
 const photo=async (name,pose)=>{
   const style=await p.addStyleTag({content:'body>*:not(canvas):not(script){visibility:hidden!important}'});
   const previous=await p.evaluate(pose=>{
     const b=__sky,P=b.player,from=[P.x,P.y,P.z,P.yaw,P.pitch];
     b.look(...pose);b.advance(4,.035);return from;
   },pose);
   try {await shot(name)}
   finally {
     await p.evaluate(pose=>{__sky.look(...pose);__sky.advance(4,.035)},previous);
     await style.evaluate(e=>e.remove());
   }
 };
 const atriumPose=[3.31,3.28,0,-.771,-.031], hydroPose=[8.4,-21.13,0,-1.931,-.005];
 const wheelPhoto=async name=>{
   await photo(name,[7,-22,0,-Math.PI/2,-.08]);
   await photo(name+'Side',[5.3,-21.7,0,-1.03,-.12]);
 };
 const promptTest=async()=>{
   const inputs=await p.evaluate(()=>{
     const b=__sky,P=b.player;
     const [x,y,z]=b.hydro.items.find(i=>i.id==='hydro-wheel').p;
     P.yaw=Math.atan2(y-P.y,x-P.x);P.pitch=Math.atan2(z-P.eye,Math.hypot(x-P.x,y-P.y));
     const sample=()=>{
       b.advance(3,.035);
       if(!document.getElementById('prompt').classList.contains('on'))throw Error('Missing inspect prompt');
       return [document.getElementById('pkey').textContent,document.getElementById('plabel').textContent];
     };
     const keys=sample();
     dispatchEvent(new Event('touchstart'));
     const touch=sample();
     Object.defineProperty(navigator,'getGamepads',{configurable:true,
       value:()=>[{connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===4}))}]});
     const pad=sample();
     delete navigator.getGamepads;
     dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'}));
     dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft'}));
     return [keys,touch,pad];
   });
   assert.deepEqual(inputs.map(i=>i[0]),['E','TAP','A']);
   for(const [,label] of inputs)assert.match(label,/Inspect wheel/i);
   console.log('PROMPTS PASS',inputs);
 };
 await controls();
 const run=async f=>{await p.evaluate(f);console.log(await p.evaluate(()=>[__sky.G.state.hydro?.step,__sky.zone,__sky.player.x.toFixed(1),__sky.player.y.toFixed(1),window.decoded]))};
 await run(()=>{walk(5,1.3);walk(6,2.95);use('guide');walk(8.7,3);walk(8.7,6);use('scan');use('lift');walk(10,4.6);walk(13,4.6);use('fit');walk(11.5,5);walk(11.5,8);walk(5,9);walk(5,16);walk(28,16);walk(28,10);walk(31.3,10.85);use('call')});
 await photo('Atrium2060',atriumPose);await photo('Hydro2060',hydroPose);
 if(shelf){
 await run(()=>{walk(35,10.8);walk(36,7.3);use('table');walk(34.85,4);walk(36,2.5);use('shelf');walk(34.85,4);walk(34.85,11);walk(28,11);walk(28,16)});
 }else await run(()=>{walk(28,11);walk(28,16)});
 if(closed)await run(()=>{walk(47,16);walk(47,12);walk(57,12);walk(66.55,12);use('gate');walk(57,12);walk(47,12);walk(47,16)});
 if(orbit){ await run(()=>{walk(5,16);walk(5,9);walk(8.5,8);walk(8.5,3);walk(6,3);use('shelter')});
 await p.evaluate(()=>{
   const b=__sky,P=b.player;
   window.press=(n=1)=>{keyShip(true);b.advance(n,.05);keyShip(false);b.advance(4,.05)};
   function keyShip(d){dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:'KeyE'}))}
   window.go=(x,y)=>walk(30.5-600-y,14-600-x);
   window.touch=id=>{
     const i=b.story.items.find(m=>m.id==='s-'+id);
     let [x,y,z]=typeof i.p==='function'?i.p():i.p;
     P.yaw=Math.atan2(y-P.y,x-P.x);P.pitch=Math.atan2(z-P.eye,Math.hypot(x-P.x,y-P.y));
     b.advance(3,.035);
     if(b.pick()!==i)throw Error('missing '+id+' got '+b.pick()?.id+' from '+[P.x,P.y,P.eye]+' '+JSON.stringify(b.G.state.ship));
     press();
   };
   b.advance(65,.05);press(24);b.advance(122,.05);P.yaw=-.19;P.pitch=-.19;
 });
 await run(()=>{go(9.33,4.24);touch('battery');go(11.5,4.32);go(11.5,11.3);go(10,11.3);touch('battery');touch('printer');__sky.advance(220,.05);touch('printer');go(10.73,13.43);touch('hatch');go(13,12.4);touch('message');__sky.advance(34,.05)});
 await run(()=>{touch('cubes');go(13.6,10.84);touch('drone');touch('power');touch('solar');go(11.62,11.64);go(11.62,16.08);touch('seat');__sky.advance(300,.05)});
 if(!closed)await run(()=>press(24));
 await run(()=>{
   for(let i=0;i<1300&&!__sky.eveningStatus;i++)__sky.advance(1,.05);
   if(!__sky.eveningStatus)throw Error('no return');
 });
 }else  await run(()=>{walk(40,17);walk(40,23);walk(44,24);use('caseSeal');walk(40,23);walk(40,17);walk(5,16);walk(5,9);walk(8.5,8);walk(8.5,3);walk(6,3);use('shelter')});
 const touchdown=await p.evaluate(()=>__sky.eveningStatus);
 assert.ok(touchdown.sky>3.79&&touchdown.elapsed<2&&!touchdown.desk&&!touchdown.torch, JSON.stringify(touchdown));
 await p.evaluate(()=>{
   const b=__sky;
   window.keyTap=code=>{
     dispatchEvent(new KeyboardEvent('keydown',{code}));b.advance(1,.035);
     dispatchEvent(new KeyboardEvent('keyup',{code}));b.advance(20,.035);
   };
   keyTap('KeyF');
 });
 assert.ok((await p.evaluate(()=>__sky.eveningStatus)).beam>1);
 const paused=await p.evaluate(()=>{
    const b=__sky;keyTap('KeyF');b.ui.wrist(true);
    const prev=b.eveningStatus.elapsed;b.advance(100,.05);b.ui.wrist(false);
    return [prev,b.eveningStatus.elapsed,b.eveningStatus.torch];
 });
 assert.equal(paused[0],paused[1]);assert.equal(paused[2],false);
 if(orbit&&closed){
   // Fast-forward the test clock only. The game has no skip-night action.
   await p.evaluate(()=>{__sky.G.state.hydro.evening.elapsed=7200/6;__sky.advance(4,.05);keyTap('KeyF')});
   assert.ok((await p.evaluate(()=>__sky.eveningStatus)).sky<0);
 }
 if(!orbit&&!closed){
   await p.evaluate(()=>keyTap('KeyP'));
   const menuClock=await p.evaluate(()=>__sky.eveningStatus.elapsed);
   await p.evaluate(()=>__sky.advance(140,.05));
   assert.equal(await p.evaluate(()=>__sky.eveningStatus.elapsed),menuClock);
   await p.locator('#pRes').click();
   await p.evaluate(()=>document.getElementById('touchTorch').click());
   assert.equal(await p.evaluate(()=>__sky.eveningStatus.torch),true);
   await p.evaluate(()=>{
      Object.defineProperty(navigator,'getGamepads',{configurable:true,
       value:()=>[{connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===3}))}]});
      __sky.advance(3,.035);delete navigator.getGamepads;
      __sky.advance(18,.035);
   });
   assert.equal(await p.evaluate(()=>__sky.eveningStatus.torch),false);
 }
 console.log('ARRIVAL PASS',touchdown);
 await run(()=>{use('kit');walk(-36,62);walk(-27,64);walk(-16,48);walk(-40,42);walk(-42,15);walk(-35,-5);walk(-15,-10);walk(3,-9);walk(21,-4);walk(21,1);walk(25,2);walk(26,10.6);walk(31.3,10.85);use('crystal');use('recover')});
 if(shelf)await run(()=>{walk(35,10.8);walk(34.85,4);walk(36,2.5);use('shelf');walk(34.85,4);walk(34.85,11)});
 await run(()=>{walk(28,11);walk(28,16);walk(47,16);walk(47,7);walk(52.55,7)});
 if(orbit&&closed)await p.evaluate(()=>keyTap('KeyF'));
 await promptTest();await run(()=>{use('wheel')});
 const checkSave=async()=>{
 const before=await p.evaluate(()=>__sky.G.state.hydro);
 const sky=await p.evaluate(()=>__sky.eveningStatus.sky);
 await p.reload();await p.locator('#bCont').click({timeout:80000});
 assert.deepEqual(await p.evaluate(()=>__sky.G.state.hydro),before);
 assert.equal(await p.evaluate(()=>__sky.eveningStatus.sky),sky);
 await p.evaluate(()=>{__sky.hold(true);__sky.advance(44,.05)});
 await controls();
 console.log('CONTINUE PASS',before.step);
 };
 await checkSave();
 const sample=async()=>p.evaluate(()=>{
   const root=__sky.hydro.root;
   const obj=n=>root.getObjectByName(n);
   const visible=n=>{let m=obj(n);if(!m)return false;while(m){if(!m.visible)return false;m=m.parent}return true};
   return {printout:visible('fabricated-paddle'),pack:!!obj('service-rotor'),angle:obj('micro-hydro-rotor').rotation.x,w:obj('hydro-output').userData.watts,blade:visible('service-paddle')||visible('fallback-paddle'),spare:visible('service-spare')||visible('fallback-spare'),socket:visible('service-socket')||visible('fallback-socket')};
 });
 const initial=await sample();console.log('INSPECT',initial);assert.equal(initial.pack,process.argv[5]!=='procedural');assert.equal((await sample()).blade,false);assert.equal((await sample()).socket,true);assert.equal((await sample()).spare,closed);assert.equal((await sample()).w,0);
 assert.equal(initial.printout,false);
 assert.equal((await p.evaluate(()=>__sky.eveningStatus)).torch,false);
 await wheelPhoto('Before');
 await photo('Hydro2280',hydroPose);
 await photo('Atrium2280',atriumPose);
 if(!closed){
   await run(()=>{walk(52,12);walk(66.6,12);use('gate');walk(52,12);walk(52,5);use('drain');walk(52.6,3.5)});
   assert.equal((await sample()).printout,false);
   await run(()=>use('print'));
   assert.equal((await sample()).printout,true);
   await photo('Print',[10.5,-22.05,0,-Math.PI/2,-.1]);
   await run(()=>walk(52.55,7));
 }
 await run(()=>{use('wheel')});
 const fitted=await sample();
 // The asset's metal socket stays bolted to the rim under the paddle.
 // The procedural marker is a vacancy indicator and disappears after fitting.
 assert.equal(fitted.socket,fitted.pack);
 assert.ok(fitted.blade&&!fitted.printout&&!fitted.spare);
 await checkSave();assert.deepEqual(await sample(),fitted);
 await wheelPhoto('After');console.log('FIT',await sample());assert.equal((await sample()).angle,initial.angle);assert.equal((await sample()).blade,true);assert.equal((await sample()).spare,false);assert.equal((await sample()).w,0);
 await run(()=>{walk(52,12);walk(66.6,12);use('gate')}); const mid=await sample(); assert.ok(mid.w>0&&mid.w<5);await p.evaluate(()=>__sky.advance(44,.05));assert.equal((await sample()).w,5);
 await checkSave();
 assert.equal((await sample()).w,5);
 assert.equal(await p.evaluate(()=>__sky.G.state.atriumLit),false);
 await photo('HydroRestored',hydroPose);
 await photo('Generating',atriumPose);
 await run(()=>{walk(47,12);walk(47,16);walk(28,16);walk(28,9.5)});
 const skyBefore=await p.evaluate(()=>__sky.eveningStatus);
 await run(()=>{use('lamp');__sky.advance(160,.05)});
 const lit=await p.evaluate(()=>__sky.eveningStatus);
 assert.ok(lit.desk&&!lit.torch&&Math.abs(lit.sky-skyBefore.sky)<.2);
 console.log('DESK PASS',lit.elapsed,lit.sky);
 await checkSave();
 assert.equal(await p.evaluate(()=>__sky.G.state.atriumLit),true);
 await photo('AtriumLit',atriumPose);
 await run(()=>{walk(28,16);walk(40,17);walk(40,23);walk(44,24);use('caseSeal')});
 await run(()=>{walk(40,23);walk(40,17);walk(12,17);walk(12,25);use('reader')});
 await run(()=>{walk(12,17);walk(28,17);walk(28,26);use('cabinet');__sky.advance(40,.05)});
 const final=await p.evaluate(()=>({h:__sky.G.state.hydro,lit:__sky.G.state.atriumLit}));
 assert.equal(final.h.memory,3);assert.equal(final.lit,true);assert.equal(final.h.protected,closed);assert.equal(final.h.sealed,!orbit);assert.equal(final.h.viaShip,orbit);assert.equal(final.h.mug,shelf?'shelf':'table');
 if(orbit&&closed){
   await run(()=>{
     walk(28,17);walk(28,10);walk(25,2);walk(21,1);walk(21,-4);walk(3,-9);walk(-15,-10);
     walk(-35,-5);walk(-42,15);walk(-40,42);walk(-16,48);walk(-27,64);walk(-36,62);
   });
   const before=await p.evaluate(()=>__sky.eveningStatus);
   assert.ok(before.sky<0);
   await run(()=>{walk(-35,60);walk(-34,60);use('kit')});
   const after=await p.evaluate(()=>__sky.eveningStatus);
   assert.ok(after.fieldWh===150&&after.stationWh<before.stationWh&&after.stationWh>=50);
   assert.equal(after.desk,true);
   console.log('RETURN PASS',after.fieldWh,after.stationWh);
 }
 assert.deepEqual(errors,[]);
 console.log('COMPLETE',final);
}finally{await browser.close()}
})()
