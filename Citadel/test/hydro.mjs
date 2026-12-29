import assert from 'node:assert/strict';
import {freshHydro,perform,beats} from '../src/hydro.js';
import {newState,restore,serialise,board,landed,shipObjective} from '../src/rules.js';
for(const placement of ['untouched','shelf','table','held'])for(const closed of [false,true]){
 let s=newState();s.hydro=freshHydro();
 const use=id=>{
   assert.ok(perform(s.hydro,id),id+' failed at '+s.hydro.step);
   if(id==='shelter'){s.era=2280;s.branch='NONE';s.ship.done=true}
   const restored=restore(serialise(s));assert.deepEqual(restored.hydro,s.hydro);s=restored;
 };
 assert.equal(perform(s.hydro,'shelter'),undefined);
 for(const id of ['guide','scan','lift','fit','call'])use(id);
 if(placement!=='untouched'){use('table');if(placement!=='held')use(placement)}
 if(closed)use('gate');if(placement==='shelf')use('caseSeal');
 use('shelter');
 assert.equal(s.hydro.carrying,false);
 assert.equal(s.hydro.mug,placement==='shelf'?'shelf':'table');
 assert.equal(s.hydro.protected,closed);
 for(const id of ['kit','crystal','recover','wheel'])use(id);
 assert.equal(s.hydro.step,closed?'spare':'isolate');
 if(!closed){assert.equal(perform(s.hydro,'wheel'),undefined);for(const id of ['gate','drain','print'])use(id)}
 for(const id of ['wheel','gate','lamp'])use(id);
 assert.equal(s.hydro.step,'done');assert.equal(s.hydro.closed,false);
 assert.equal(perform(s.hydro,'cabinet'),undefined);
 for(const id of ['caseSeal','reader','cabinet'])use(id);
 assert.equal(s.hydro.memory,3);assert.equal(s.hydro.sealed,placement==='shelf');
 assert.equal(perform(s.hydro,'cabinet'),undefined);
 console.log('5 W',placement,closed?'dry':'exposed');
}
const orbit=newState();
orbit.era=2280;orbit.branch='NONE';
landed(orbit);
orbit.ship.done=false;
assert.equal(board(orbit).ok,true);
orbit.returnRoute={...freshHydro(),viaShip:true,step:'kit',sealed:true};
assert.equal(board(orbit).ok,false);
assert.equal(shipObjective(orbit).id,'scubes');
orbit.returnRoute.cubes=true;
const loaded=restore(serialise(orbit));
assert.deepEqual(loaded.returnRoute,orbit.returnRoute);
assert.equal(board(loaded).ok,true);
console.log('Orbit cargo and return save passed');

// DC-002: vary the three choices independently. Orbital handoff is simulated
// here. The browser playthrough covers the actual scene transition and Continue.
let count = 0;
for (const viaShip of [false, true])
for (const toggles of [0, 1, 2, 3])
for (const sealed of [false, true])
for (const shelf of [false, true]) {
  const dry = toggles % 2 === 1;
  const label = JSON.stringify({viaShip, toggles, sealed, shelf});
  let s = newState();
  s.hydro = {...freshHydro(), viaShip};
  function resume() {
    const saved = restore(serialise(s));
    assert.deepEqual(saved?.hydro, s.hydro, label);
    assert.deepEqual(saved?.returnRoute, s.returnRoute, label);
    s = saved;
  }
  function use(id) {
    const line = perform(s.hydro, id);
    assert.ok(line, label + ' at ' + id);
    resume();
    return line;
  }
  function blocked(id) {
    const before = serialise(s);
    assert.equal(perform(s.hydro, id), undefined, label + ' at ' + id);
    assert.equal(serialise(s), before, label);
  }
  for (const id of ['guide', 'scan', 'lift', 'fit', 'call']) use(id);
  for (let i = 0; i < toggles; i++) use('gate');
  if (shelf) { use('table'); use('shelf'); }
  if (sealed) { use('caseSeal'); blocked('caseSeal'); }
  use('shelter');
  s.era = 2280;
  s.branch = 'NONE';
  if (viaShip) {
    s.returnRoute = s.hydro;
    s.hydro = null;
    resume();
    s.returnRoute.cubes = true;
    resume();
    landed(s);
    s.hydro = s.returnRoute;
    s.returnRoute = null;
  } else s.ship.done = true;
  resume();
  assert.equal(s.hydro.closed, dry, label);
  assert.equal(s.hydro.protected, dry, label);
  for (const id of ['kit', 'crystal', 'recover', 'wheel']) use(id);
  assert.equal(s.hydro.step, dry ? 'spare' : 'isolate', label);
  blocked('lamp');
  blocked('print');
  if (!dry) {
    blocked('drain');
    use('gate');
    blocked('wheel');
    use('drain');
    use('print');
    blocked('print');
  }
  use('wheel');
  blocked('lamp');
  assert.match(use('gate'), /five watts/i, label);
  use('lamp');
  assert.equal(s.hydro.step, 'done', label);
  assert.equal(s.hydro.closed, false, label);
  assert.equal(s.hydro.protected, dry, label);
  assert.equal(s.hydro.mug, shelf ? 'shelf' : 'table', label);
  assert.equal(s.hydro.sealed, sealed, label);
  assert.match(use('caseSeal'), sealed ? /recording is dry/i : /input log survived/i, label);
  use('reader');
  assert.match(use('cabinet'), sealed ? /last frame/i : /from the log/i, label);
  blocked('cabinet');
  count++;
}
console.log(count, 'independent preservation and save cases passed');
