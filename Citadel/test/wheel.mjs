import assert from 'node:assert/strict';
import { build } from 'esbuild';
import * as T from 'three';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Run the real packed loader in memory using Citadel's binary loader.
const result = await build({entryPoints:['src/wheel-service.js'], bundle:true,
  target:'es2022',write:false, format:'esm', loader:{'.bin':'binary'}, plugins:[{
    name:'host-three',setup(b){b.onResolve({filter:/^three$/},()=>({
      path:pathToFileURL(resolve('node_modules/three/build/three.module.js')).href,external:true
    }))}
  }]});
const {wheelService} = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const plant=new T.Group(), rotor=new T.Group(), blade=new T.Object3D();
plant.add(rotor);rotor.add(blade);
rotor.position.set(32.5,1.4,-7);rotor.scale.set(1,.84,.84);
blade.position.set(0,.5,Math.sqrt(.75));blade.rotation.x=Math.PI/3;
const tick=wheelService(rotor,blade);
const get=id=>plant.getObjectByName('service-'+id);
let total=0;
const seen=new Set(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
plant.traverse(o=>{
  if(!o.isMesh||seen.has(o.geometry))return;
  const g=o.geometry, {position:p,normal:n}=g.attributes;
  seen.add(g);total+=g.index.count/3;
  for(let i=0;i<p.count;i++){
    assert(Math.abs(a.fromBufferAttribute(n,i).length()-1)<.012,o.name+' normal');
    if(o.parent===rotor){
      a.fromBufferAttribute(p,i).applyQuaternion(o.quaternion).add(o.position);
      assert(Math.hypot(a.y,a.z)*.84<=.9001,o.name+' outside rim');
    }
  }
  for(let i=0;i<g.index.count;i+=3){
    for(const [j,v] of [a,b,c].entries())v.fromBufferAttribute(p,g.index.getX(i+j));
    assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18,o.name+' degenerate triangle or invalid index');
  }
});
assert.equal(seen.size,9);assert(total<16000);
assert.equal(get('spare').geometry,get('paddle').geometry);
assert.equal(get('paddle').parent,rotor);
assert.notEqual(get('spare').parent,rotor);
assert.equal(blade.visible,false);
for(const dry of [true,false]){
  for(const step of ['shelter','inspect',...(dry?['spare']:['isolate','drain','print','fitBlade']),'flow','lamp','done']){
    const future=step!=='shelter',fit=['flow','lamp','done'].includes(step);
    const closed=step==='flow'||(future&&!fit&&(dry||!['inspect','isolate'].includes(step)));
    tick(Object.freeze({protected:dry,step,closed}),future);
    assert.equal(get('spare').visible,!future||(dry&&!fit));
    assert.equal(get('paddle').visible,!future||fit);
    assert.equal(get('silt').visible,future&&!dry);
    assert.equal(get('crank').rotation.x,closed?Math.PI/2:0);
    if(future&&!fit)assert.equal(rotor.rotation.x,-Math.PI/6);
  }
}
console.log(total,'unique triangles. Mesh, radius, hierarchy and route checks passed.');
