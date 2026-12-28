// Can be run from the v0.13.1 title screen in a fresh test profile with ?hold=1&q=max or ?hold=1&q=low.
async function testStorm(api) {
  function check(ok, label) { if (!ok) throw Error(label); }
  const key = 'aritunes.hopetest.v013.save.v1';
  const keep = localStorage.getItem(key);
  const input = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  const quality = api.opts.quality;
  const full = quality !== 'low';
  check(document.title.includes('v0.13.1'), 'Wrong build');
  check(!document.getElementById('title').hidden, 'Title hidden');
  document.getElementById('study').click();
  api.advance(8); api.draw();
  check(api.zone === 'atrium' && api.G.state.era === 2280 && api.G.state.atriumLit, 'Storm location or lighting');
  check(api.G.moodName === 'squall2280', 'Storm mood');
  check(api.mistActive === full, 'Initial mist quality');
  const start = api.player.x;
  input('KeyW',true); api.advance(32); input('KeyW',false); api.advance(2); api.paint(.016);
  check(api.player.x - start > .25, 'No movement');
  check(api.wakeCount > 0, 'No wet step');
  const ripples = api.wakeCount;
  for (const active of [false,full]) {
    input('KeyV',true); input('KeyV',false); api.paint(.016);
    check(api.mistActive === active, 'Mist toggle');
  }
  api.G.save();
  check(localStorage.getItem(key) === keep, 'Storm overwrote campaign save');
  api.advance(140); api.paint(.016);
  check(api.wakeCount === 0, 'Wet step did not decay');
  const tap=code=>{input(code,true);input(code,false)};
  tap('KeyJ');api.advance(62);api.paint(.016);
  check(api.visualState.door<.01,'Door did not close');
  tap('KeyJ');api.advance(2);
  check(api.visualState.door>.95,'Door did not reopen');
  tap('KeyK');check(!api.visualState.fan,'Fan did not stop');
  tap('KeyK');check(api.visualState.fan,'Fan did not start');
  check(api.G.stormCart && api.W.dyn.cart.visible,'Preview cart missing');
  api.look(13.45,3.35,0,0,-.31);
  api.advance(3);api.story.grab();
  input('KeyW',true);api.advance(29);input('KeyW',false);api.paint(.016);
  const wakes=api.visualState.wakes;
  check(wakes>=2,'Cart left no waves');
  api.story.release();
  tap('KeyT');api.advance(8);api.draw();
  check(api.G.state.era===2060 && !api.G.stormCart,'Sunset switch');
  tap('KeyT');api.advance(8);api.draw();
  check(api.G.state.era===2280 && api.G.stormCart,'Storm switch');
  api.G.save();check(localStorage.getItem(key)===keep,'Preview saved over campaign');
  check(api.renderer.getContext().getError() === 0,'WebGL error');
  // Aiming, collecting a part, and repair all go through actual inputs.
  document.getElementById('blackout').click();
  api.advance(18);api.paint(.016);
  check(api.blackout.on && api.blackout.beam<.02 && !api.G.state.atriumLit,'Blackout did not start dark');
  const look=(x,y,u,v,z)=>api.look(x,y,0,Math.atan2(v-y,u-x),Math.atan2(z-1.7,Math.hypot(u-x,v-y)));
  const aim=()=>look(15.05,8.35,16.62,10.26,.79);
  aim();api.advance(66);tap('KeyE');api.advance(3);
  check(!api.blackout.seen && !api.blackout.taken && api.G.state.electronics===0,'Pickup without beam');
  tap('KeyF');api.advance(19);
  look(15.05,8.35,4,7,1);api.advance(45);
  check(!api.blackout.seen && !api.blackout.progress,'Interrupted scan should fade');
  aim();api.advance(48);api.paint(.016);
  check(api.blackout.seen && !api.blackout.taken,'Scan failed');
  tap('KeyE');api.advance(4);
  check(api.blackout.taken && api.G.state.electronics===1,'Missing driver');
  look(4.2,6.9,2,7,1.53);api.advance(6);
  input('KeyE',true);api.advance(34);input('KeyE',false);api.advance(10);
  check(api.blackout.complete && api.G.state.battery.charge===20 && api.G.state.electronics===0,'Repair did not spend the right resources');
  api.G.save();check(localStorage.getItem(key)===keep,'Blackout overwrote campaign');
  tap('KeyT');api.advance(7);api.paint(.016);
  check(!api.blackout.on && api.G.state.era===2060,'Exit blackout');
  check(api.renderer.getContext().getError()===0,'Flashlight rendering error');
  return {quality, blackout:true, ripples, wakes, door:true, fan:true, switched:true, mist:api.mistActive, zone:api.zone, era:api.G.state.era, saved: false};
}
