// Can be run from the v0.11 title screen in a fresh test profile with ?hold=1&q=max or ?hold=1&q=low.
async function testStorm(api) {
  function check(ok, label) { if (!ok) throw Error(label); }
  const key = 'aritunes.hopetest.v011.save.v1';
  const keep = localStorage.getItem(key);
  const input = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  const quality = api.opts.quality;
  const full = quality !== 'low';
  check(document.title.includes('v0.11'), 'Wrong build');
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
  check(api.renderer.getContext().getError() === 0,'WebGL error');
  return {quality, ripples, mist:api.mistActive, zone:api.zone, era:api.G.state.era, saved: false};
}
