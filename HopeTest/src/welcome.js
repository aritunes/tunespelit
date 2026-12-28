// AriTunes · Welcome Atrium. Plan metres, Z up. These details sit on existing
// surfaces. Nothing enters the fixed lightmap atlas, collision or quest data.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function furnishWelcome({ put, strip, emit, V, max }) {
  const metal = (color, roughness, metalness = 0.3) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const graphite = metal(0x282e31, .45, .6), bronze = metal(0xb79260, .34, .68);
  const old = metal(0x4c4940, .74), shell = metal(0xdcd5c1, .34), enamel = metal(0x365353, .24, .12);
  const cable = metal(0x1b2020, .65), leaf = metal(0x456334, .65, .02), dry = metal(0x67513a, .9, .02);
  const petal = metal(0xe4ac51, .65, .02);
  const led = strip('public', '#ffdfab', 1.75), task = strip('lamp', '#ffd39a', 2.8);
  for (const past of [true, false]) {
    const tag = past ? '2060' : '2280', buckets = new Map();
    function add(mesh, mat, p, euler) {
      if (euler) mesh.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...euler)));
      mesh.translate(p.x,p.y,p.z);
      if (!buckets.has(mat)) buckets.set(mat,[]);
      buckets.get(mat).push(mesh);
    }
    function rod(a,b,r,mat) {
      const along=b.clone().sub(a);
      const geo=new T.CylinderGeometry(r,r,along.length(),8);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),along.normalize()));
      add(geo,mat,a.clone().lerp(b,.5));
    }
    // Oak acoustic battens on the sign wall, with a dark channel along each edge.
    for(let i=0;i<70;i++){
      const x=14.71+i*.146;
      if(!past && (i%13===4 || i%11===5)) continue;
      const bottom=past ? .11 : .12 + .8*(1+Math.sin(i*31.7))**2;
      add(new T.BoxGeometry(.012,7.67-bottom,.039), past?graphite:old, V(x,13.865,(7.67+bottom)/2));
    }
    // Suspended opal fittings. The terminal on the right is torn off in 2280.
    for (const [i,x,y,h,r] of [[0,14.96,11.86,3.45,.34],[1,16.12,11.24,2.88,.39],[2,17.92,11.88,2.41,.24]]) {
      const drop = !past && i === 1 ? .34 : 0;
      const pos=V(x,y,h-drop);
      const tilt = !past && i === 1 ? .37 : 0;
      if(!past&&i===2){rod(V(x,y,7.97),V(x+.24,y-.12,5.25),.009,cable);continue}
      rod(V(x,y,8.15),pos,.009,cable);
      add(new T.CylinderGeometry(.062,.065,.16,16),past?bronze:old,pos.clone().add(new T.Vector3(0,.1,0)));
      const profile=[[.015,.08],[r*.24,.08],[r*.66,.049],[r,.005],[r,-.044],[r*.98,-.055],[r*.92,-.044],[r*.90,-.017],[.015,.05]];
      add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48),past?graphite:old,pos,[0,0,tilt]);
      add(new T.TorusGeometry(r*.96,.012,8,48),past?bronze:old,pos.clone().add(new T.Vector3(0,-.041,0)),[Math.PI/2,tilt,0]);
      add(new T.CylinderGeometry(r*.91,r*.88,.036,48),past?graphite:old,pos.clone().add(new T.Vector3(0,-.049,0)),[0,0,tilt]);
      add(new T.TorusGeometry(r*.73,.024,8,48),past?led:old,pos.clone().add(new T.Vector3(0,-.071,0)),[Math.PI/2,tilt,0]);
    }
    // A small research campus still life on the curved counter.
    const base=V(16.72,10.77,1.063);
    const vase=[[.005,.0],[.09,0],[.122,.05],[.117,.18],[.072,.26],[.056,.34],[.045,.34],[.044,.24]];
    add(new T.LatheGeometry(vase.map(p=>new T.Vector2(...p)),28),past?enamel:old,base);
    for(let i=0;i<(past?19:7);i++){
      const a=i*2.4, len=.15+.22*Math.sin(2.1*i)**2;
      const tip=base.clone().add(new T.Vector3(Math.cos(a)*len,.52+.34*Math.cos(4*i)**2,Math.sin(a)*len*.6));
      const root=base.clone().add(new T.Vector3(0,.325,0));
      rod(root,tip,.004,past?leaf:dry);
      if(past){
        for(let j=0;j<3;j++)add(new T.SphereGeometry(1,7,5).scale(.023,.007,.062), leaf,root.clone().lerp(tip,.27+j*.21),[a+j*.4,a+j*2,.36]);
        add(new T.SphereGeometry(.027,10,7),i%3?petal:shell,tip);
      }
    }
    // Powered by the same restored-light circuit as the real repair.
    if(!past){
      const p=V(17.68,10.98,1.07);
      add(new T.CylinderGeometry(.135,.15,.035,22),old,p);
      const q=p.clone().add(new T.Vector3(.08,.57,.02)), end=p.clone().add(new T.Vector3(-.25,.78,.08));
      rod(p,q,.016,old); rod(q,end,.014,old);
      add(new T.SphereGeometry(.041,12,8),bronze,q);
      add(new T.CylinderGeometry(.06,.17,.16,32),old,end,[0,0,-.37]);
      add(new T.CylinderGeometry(.152,.153,.015,32),task,end.clone().add(new T.Vector3(-.034,-.081,0)),[0,0,-.37]);
      emit([17.36,10.88,1.66],'#ffc17d',4.2,3.1,'lamp',tag);
    }
    if (past) {
      // A recessed inlay and slim satin rim follow the counter radius.
      for (const z of [.11,1.012]) {
        const trim = new T.TorusGeometry(2.701,.008,6,84,Math.PI*.755);
        trim.rotateZ(1.1225*Math.PI); trim.rotateX(-Math.PI/2);
        add(trim, bronze,V(16.6,13.1,z));
      }
    }
    if(max){
      // Narrow reveals, standoff brackets and steel glazing fasteners.
      for (const y of [1.02,2.98,6.65,10.3,13.95]){
        for(const z of [.58,2.6,5.5,7.6]){
          add(new T.BoxGeometry(.055,.175,.138),past?graphite:old,V(24.837,y,z));
          for(const d of [-.05,.05])add(new T.CylinderGeometry(.016,.016,.018,8),past?bronze:old,V(24.803,y,z+d),[0,0,Math.PI/2]);
        }
      }
      for(let x=3.125;x<25;x+=3.125){
        for(let y=1.75;y<14;y+=1.75){
          if(!past&&x===18.75) continue;
          add(new T.BoxGeometry(.41,.069,.17),past?graphite:old,V(x,y,7.52));
        }
      }
    }
    for (const [material,parts] of buckets) {
      const mesh=new T.Mesh(mergeGeometries(parts),material);
      mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial;
      put(tag,mesh);
      for(const p of parts)p.dispose();
    }
  }
}
