import assert from 'node:assert/strict';
import * as T from 'three';
import {alternatorParts,mountAlternator} from '../src/alternator.js';

let triangles=0;
for(const [name,g] of Object.entries(alternatorParts())){
  const {position,normal}=g.attributes;
  const [a,b,c]=[0,1,2].map(()=>new T.Vector3());
  for(let i=0;i<normal.count;i++)assert(Math.abs(a.fromBufferAttribute(normal,i).length()-1)<.01,name);
  for(let i=0;i<g.index.count;i+=3){
    for(const [j,v] of [a,b,c].entries())v.fromBufferAttribute(position,g.index.getX(i+j));
    assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18,name);
  }
  triangles+=g.index.count/3;
}
assert(triangles<8000);
const root=new T.Group(), rotor=new T.Group(), S={};
for(const id of ['oak','rust','metal'])S[id]={map:new T.Texture()};
const readings=[];
const ctx={fillText:t=>readings.push(t),fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const tick=mountAlternator(root,S,rotor);
for(const [step,closed,future,w] of [
  ['shelter',false,false,'5 W'],['shelter',true,false,'0 W'],
  ['inspect',false,true,null],['flow',true,true,null],['lamp',false,true,'5 W']
]){
  readings.length=0;rotor.rotation.x+=.7;
  tick(Object.freeze({closed,step,protected:false}),future);
  assert.equal(readings.at(-1)??null,w);
  assert.equal(root.getObjectByName('Spur gear').rotation.z,-rotor.rotation.x);
  assert.equal(root.getObjectByName('Follower').rotation.z,3*rotor.rotation.x);
}
console.log(triangles,'generator triangles. Gear ratio and meter states passed.');
