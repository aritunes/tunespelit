import assert from 'node:assert/strict';
import {freshHydro,perform,beats} from '../src/hydro.js';
import {newState,restore,serialise} from '../src/rules.js';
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