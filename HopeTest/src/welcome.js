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
  // Seed the aging pass independently so details stay put when the era changes.
  let seed=127;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gleam=metal(0x9ca5ab,.18,.58);
  const verdigris=metal(0x485039,.81,.21);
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
    {
      const fixture=past?bronze:old;
      const p=V(17.68,10.98,1.07);
      add(new T.CylinderGeometry(.135,.15,.035,28),fixture,p);
      const q=p.clone().add(new T.Vector3(.08,.57,.02)), end=p.clone().add(new T.Vector3(-.25,.78,.08));
      rod(p,q,.016,fixture); rod(q,end,.014,fixture);
      add(new T.SphereGeometry(.041,12,8),bronze,q);
      add(new T.CylinderGeometry(.06,.17,.16,32),fixture,end,[0,0,-.37]);
      add(new T.CylinderGeometry(.152,.153,.015,32),past?shell:task,end.clone().add(new T.Vector3(-.034,-.081,0)),[0,0,-.37]);
      // Ceramic insulators, the rim of the lamp and its fabric-wrapped lead.
      add(new T.TorusGeometry(.164,.006,6,36),bronze,end.clone().add(new T.Vector3(-.031,-.072,0)),[Math.PI/2,0,-.37]);
      add(new T.CylinderGeometry(.062,.074,.04,20),graphite,end.clone().add(new T.Vector3(.025,.081,0)));
      const wire=[p,V(17.68,11.19,1.076),V(17.26,11.17,1.073),V(17.15,10.82,1.104)];
      add(new T.TubeGeometry(new T.CatmullRomCurve3(wire),22,.007,6,false),cable,new T.Vector3());
      add(new T.BoxGeometry(.196,.081,.128),graphite,V(17.11,10.79,1.102));
      for(const x of [17.059,17.093,17.127])add(new T.BoxGeometry(.019,.009,.005),past?old:task,V(x,10.724,1.109));
      if(!past)emit([17.36,10.88,1.66],'#ffc17d',4.2,3.1,'lamp',tag);
    }
    if (past) {
      // A recessed inlay and slim satin rim follow the counter radius.
      for (const z of [.11,1.012]) {
        const trim = new T.TorusGeometry(2.701,.008,6,84,Math.PI*.755);
        trim.rotateZ(1.1225*Math.PI); trim.rotateX(-Math.PI/2);
        add(trim, bronze,V(16.6,13.1,z));
      }
    }
    // Brass plaque hardware and tide deposits on the vertical face.
    for(const k of [0,1]){
      const z=.491+k*.207;
      for(const x of [-.35,.35]) {
        const a=.1+x/2.7;
        add(new T.SphereGeometry(.013,8,5),past?bronze:old,V(16.6+Math.sin(a)*2.71,13.1-Math.cos(a)*2.71,z));
      }
    }
    for (const [x,y] of [[13.45,3.5],[21.45,6.5]]) {
      add(new T.BoxGeometry(.37,.005,.23),graphite,V(x,y,.004));
      for(let j=-5;j<=5;j++)add(new T.BoxGeometry(.018,.006,.22),past?gleam:old,V(x+j*.032,y,.009));
      for(const side of [-1,1]) add(new T.BoxGeometry(.373,.009,.013),past?bronze:old,V(x,y+side*.111,.008));
    }
    if(!past) {
      // Broken laminated panes. Dark fissure with a fine sky-facing exposed edge.
      for(const [Y,Z,sgn] of [[6.65,5.5,1],[10.3,5.5,-1],[2.98,2.6,1],[10.3,7.56,1],[6.65,2.6,-1]]) {
        let start=V(24.895,Y,Z);
        for(let j=0;j<10;j++){
          const point=start.clone().add(new T.Vector3(.002,.07-rand()*.276,sgn*(.055+rand()*.235)));
          rod(start,point,.009,graphite);
          const edge=new T.Vector3(-.001,.011,0);
          rod(start.clone().add(edge),point.clone().add(edge),.004,gleam);
          if(j===3||j===6){
            let base=point;
            for(let s=0;s<4;s++){
              const end=base.clone().add(new T.Vector3(0,.1-rand()*.21,sgn*.052));
              rod(base,end,.004,graphite);base=end;
            }
          }
          start=point;
        }
      }
      // Vines caught in the high steelwork with hanging individual leaf tips.
      for(let j=0;j<(max?27:13);j++){
        let origin=V(24.50-rand()*.38,3.3+rand()*9,5.55);
        const count=3+Math.floor(rand()*16);
        const direction=rand()-.5;
        for(let k=0;k<count;k++){
          const tip=origin.clone().add(new T.Vector3(rand()*.04-.02,-.105,(rand()-.5)*.032+direction*.019));
          rod(origin,tip,.005,dry);
          const blade=new T.SphereGeometry(1,5,4).scale(.031,.076,.010);
          add(blade,k%3?leaf:verdigris,tip.clone().add(new T.Vector3(0,-.032,k%2?.028:-.028)),[k%2?-.67:.65,1.22+rand(),.28]);
          origin=tip;
        }
      }
      for(let j=0;j<(max?195:74);j++){
        const a=Math.PI*(1.12+.76*rand()),r=2.71+rand()*.24;
        const x=16.6+Math.cos(a)*r,y=13.1+Math.sin(a)*r;
        const h=.032+rand()*.077;
        add(new T.SphereGeometry(h,5,4).scale(1.3,.46,1),j%3?verdigris:old,V(x,y,.008),[0,rand()*3,0]);
        if(j%4===0)rod(V(x,y,.024),V(x+.12*rand(),y+.07,.04+.18*rand()),.005,leaf);
        if(j%3===0) {
          const debris=new T.SphereGeometry(1,5,3).scale(.05,.007,.13);
          add(debris,rand()>.42?dry:old,V(x-rand()*3,y-rand()*3,.016),[0,rand()*6.2,0]);
        }
      }
    }
    // Service bridge and paired exhibit spots. The crushed cable tray hangs
    // above the walkway after the storm, out of the player's collision volume.
    const rib=past?graphite:old, trim=past?bronze:verdigris;
    const lens=strip('exhibits','#fff0c8',3.3);
    const rail=(y,h=0)=>V(20.24,y,5.86+h-(past?0:.46*Math.sin(y*.28)**2));
    for(let i=0;i<15;i++){
      const y=1+i*.78;
      for(const h of [0,.28])rod(rail(y,h),rail(y+.78,h),.028,rib);
      rod(rail(y,i%2?.28:0),rail(y+.78,i%2?0:.28),.018,trim);
      if(i%4===0){
        rod(rail(y,.28),V(20.24,y,7.99),.024,rib);
        add(new T.BoxGeometry(.23,.095,.26),rib,rail(y,.24));
      }
    }
    for(const y of [3.9,8.6]){
      const head=rail(y);
      rod(head,head.clone().add(new T.Vector3(0,-.22,0)),.047,rib);
      const tilt=past?-.12:.31;
      for(let j=0;j<7;j++){
        const d=.21+j*.05;
        const p=head.clone().add(new T.Vector3(-d*Math.sin(tilt),-d*Math.cos(tilt),0));
        const radius=[.11,.16,.14,.16,.15,.19,.16][j];
        add(new T.CylinderGeometry(radius,radius,.05,20),j===6&&past?lens:j===5?trim:rib,p,[0,0,-tilt]);
      }
    }
    for(let i=0;i<3;i++){
      const points=[rail(5+i*.13),rail(5.5+i*.1,past?-.21:-.9-i*.4),rail(7+i*.16,past?-.35:-1.55-i*.48),rail(8.35)];
      add(new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.012,6,false),cable,new T.Vector3());
    }
    // Turntable tracks, brass inlays, rivets and removable service panels.
    for(const [x,y,r] of [[20.6,8.6,1.3],[21.2,3.9,1.05]]){
      for(const d of [.03,.135])add(new T.TorusGeometry(r-d,.012,6,64),trim,V(x,y,.435),[Math.PI*.5,0,0]);
      for(let j=0;j<40;j++){
        const a=j*Math.PI/20, sn=Math.sin(a), cs=Math.cos(a);
        const point=(d,h)=>V(x+d*sn,y+d*cs,h);
        if(!past&&j%7===0)continue;
        add(new T.BoxGeometry(.038,.226,.018),rib,point(r,.255),[0,-a,0]);
        add(new T.CylinderGeometry(.017,.017,.007,6),rib,point(r-.08,.435));
        if(j%8===0){
          add(new T.BoxGeometry(.23,.119,.024),trim,point(r,.23),[0,-a,0]);
          for(let k=0;k<4;k++)add(new T.BoxGeometry(.15,.009,.036),rib,point(r,.202+k*.02),[0,-a,0]);
        }
      }
    }
    // A broken conduit and inspection hatch lie on the ruined exhibit.
    if(!past){
      for(let k=0;k<3;k++){
        const points=[V(20.6,8.6,.47),V(19.51,8.8+.06*k,.49),V(19.18,8.95+.08*k,.18),V(18.75,9.3+k*.13,.034),V(18.9,9.8+.15*k,.028)];
        add(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.018,6,false),k===2?trim:cable,new T.Vector3());
      }
      add(new T.BoxGeometry(.58,.04,.45),old,V(20.17,8.35,.61),[0,.13,.47]);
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
