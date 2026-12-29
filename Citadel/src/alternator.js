import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {finish} from './machine-finish.js';

// Y up. Coupling axis along Z. Origin at the rotor shaft inside the vitrine.
export function alternatorParts(high=false){
 const iron=0x5e5950,black=0x2d302e,brass=0xb69b69,steel=0x9d9c90,satin=0xada99a;
 let pieces=[];
 function add(g,x,y,z,c,a=0){
   if(g.index)g=g.toNonIndexed();
   g.deleteAttribute('uv');
   g.rotateZ(a).translate(x,y,z);
   const colors=new Float32Array(g.attributes.position.count*3),color=new T.Color(c);
   for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g);
 }
 function join(){const geo=mergeVertices(mergeGeometries(pieces),1e-6);pieces=[];return geo}
 function box(x,y,z,w,h,d,c,a=0,r=0){
   add(r?new RoundedBoxGeometry(w,h,d,high?3:1,r):new T.BoxGeometry(w,h,d),x,y,z,c,a);
 }
 function shaft(z,r,len,c,n=high?72:32){
   add(new T.CylinderGeometry(r,r,len,n).rotateX(Math.PI/2),0,0,z,c);
 }
 function nut(x,y,z,r,c=brass){
   add(new T.CylinderGeometry(r,r,.017,6).rotateZ(Math.PI/2),x,y,z,c);
 }
 function band(z,r,t,d,c){
   const pts=[[r-t,-d],[r,-d],[r,d],[r-t,d],[r-t,-d]];
   for(let i=0;i<4;i++)add(new T.LatheGeometry(pts.slice(i,i+2).map(p=>new T.Vector2(...p)),high?112:48).rotateX(Math.PI/2),0,0,z,c);
 }
 // Spur gear, six web arms and keyed bronze hub.
 band(0,.274,.032,.031,iron);
 band(0,.279,.012,.026,brass);
 for(let i=0;i<48;i++){
   const a=i*Math.PI/24;
   box(.284*Math.cos(a),.284*Math.sin(a),0,.021,.017,.05,brass,a);
 }
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   box(.15*Math.cos(a),.15*Math.sin(a),0,.197,.038,.033,iron,a);
 }
 shaft(0,.088,.097,iron);shaft(0,.065,.114,brass);shaft(0,.046,.138,black);
 const gear=join();
 // 16 tooth follower on the auxiliary shaft. Same circular pitch as the bull gear.
 shaft(0,.089,.056,iron);
 shaft(0,.058,.078,brass);
 shaft(0,.038,.115,black);
 for(let i=0;i<16;i++){
   const a=(i+.5)*Math.PI/8;
   box(.094*Math.cos(a),.094*Math.sin(a),0,.017,.016,.047,brass,a);
 }
 const pinion=join();
 box(.378,-.16,.104,.09,.293,.059,iron);
 box(.378,-.295,.104,.162,.042,.125,black);
 add(new T.CylinderGeometry(.032,.032,.21,16).rotateX(Math.PI/2),.378,0,.065,steel);
 // Drive bearing, interrupted shaft, collars and mount.
 shaft(-.18,.032,.86,steel);
 for(const z of [.181,.105,-.121,-.201,-.654]){
   shaft(z,.071,.04,iron);shaft(z+.018,.073,.009,brass);
 }
 for(const z of [.135,-.177,-.663]){
   box(0,-.297,z,.281,.045,.112,iron,0,.009);
   box(0,-.147,z,.084,.269,.064,iron);
   for(const s of [-1,1]){
     box(s*.061,-.175,z,.046,.227,.072,iron,s*.32);
     nut(-.095,-.27,z+s*.027,.014);
   }
   shaft(z,.098,.064,black);shaft(z,.089,.078,steel);
 }
 // Brush housing, turned endcaps and ventilation fins.
 shaft(-.427,.161,.334,steel);
 for(const s of [-1,1]){
   const z=-.427+s*.166;
   shaft(z,.172,.028,iron);shaft(z+s*.017,.158,.021,brass);
   shaft(z+s*.034,.14,.026,black);shaft(z+s*.053,.114,.019,steel);
   box(0,-.296,z,.343,.05,.083,iron);
   box(0,-.209,z,.21,.152,.058,steel);
   for(const j of [-1,1])nut(j*.14,-.262,z,.016);
 }
 for(let i=0;i<14;i++){
   const a=i*.19-.52;
   box(.164*Math.cos(a),.164*Math.sin(a),-.43,.023,.009,.246,iron,a);
 }
 for(const z of [-.51,-.338]){
   shaft(z,.163,.009,satin);
   box(0,.182,z,.029,.065,.018,black);
 }
 box(0,.217,-.424,.033,.019,.19,iron);
 box(-.164,.013,-.421,.011,.078,.147,iron);
 for(let i=0;i<4;i++)box(-.171,.036-i*.014,-.425,.004,.004,.095,brass);
 // Cable gland, conduit pad and lugs on top of the case.
 box(.049,.179,-.433,.103,.057,.118,iron,0,.009);
 for(const z of [-.56,-.288])for(const x of [-.122,.122]){
   add(new T.CylinderGeometry(.013,.013,.028,6).rotateX(Math.PI/2),x,.087,z,brass);
 }
 // Isolated meter panel with three knurled selectors.
 box(-.362,.037,-.811,.097,.749,.242,iron,0,.014);
 box(-.416,.11,-.811,.019,.257,.207,black,0,.008);
 for(let i=0;i<3;i++){
   nut(-.428,-.12,-.885+i*.073,.027,black);nut(-.444,-.12,-.885+i*.073,.017);
 }
 for(const y of [-.303,.378])for(const z of [-.905,-.716])nut(-.421,y,z,.009);
 // Runners, glass clips, corner fasteners.
 for(const x of [-.159,.159])box(x,-.323,-.262,.048,.027,1.04,black);
 for(let i=0;i<7;i++)box(-.413,.31-i*.012,-.811,.013,.005,.135,black);
 for(const z of [.397,-.937]){
   for(const x of [-.409,.48])box(x,.067,z,.022,.823,.029,iron);
   for(const y of [-.297,.433]){
     box(.03,y,z,.932,.028,.034,brass);
     nut(-.441,y,z,.014);
   }
 }
 return {gear,pinion,body:join()};
}

export function mountAlternator(root,S,rotor){
 const parts=alternatorParts(), wear={value:0};
 function mount(name,g){
   const m=new T.MeshStandardMaterial({vertexColors:true});
   finish(m,S,wear);
   const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;
   o.position.set(32.29,1.24,-8.34);root.add(o);return o;
 }
 const gear=mount('Spur gear',parts.gear);
 const pinion=mount('Follower',parts.pinion);pinion.position.x+=.378;
 mount('Alternator',parts.body);
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=312;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=T.RepeatWrapping;map.repeat.x=-1;map.offset.x=1;
 const screen=new T.Mesh(new T.PlaneGeometry(.176,.216),new T.MeshBasicMaterial({map}));
 screen.rotation.y=-Math.PI/2;screen.position.set(31.86,1.35,-9.151);root.add(screen);
 screen.name='hydro-output';
 // Only the transition from a fitted, stopped wheel triggers the spin-up cue.
 // A resumed save at operating flow shows the settled output immediately.
 let state=-1,power=0,last,testing=false;
 return (h,future,dt)=>{
   gear.rotation.z=-rotor.rotation.x;pinion.rotation.z=3*rotor.rotation.x;
   wear.value=!future?0:h.protected?1:2;
   const active=!h.closed&&(!future||['lamp','done'].includes(h.step));
   if(last!==h){last=h;power=active?5:0;testing=false}
   if(!active){power=0;testing=future&&h.step==='flow'}
   else power=Math.min(5,power+(dt??1)*3.4);
   const verified=testing&&power===5;
   if(verified)testing=false;
   const watts=Math.floor(power*10)/10;
   screen.userData.watts=watts;
   const next=active?2+watts:future?0:1;
   if(next===state)return verified;
   state=next;c.fillStyle='#101917';c.fillRect(0,0,256,312);
   if(next){
     c.fillStyle='#bed2bd';c.font='bold 27px Segoe UI';c.fillText('OUTPUT',20,49);
     c.fillStyle='#f8f6df';c.font='bold 78px Segoe UI';c.fillText(watts+' W',20,160,222);
     for(let i=0;i<10;i++){c.fillStyle=i<watts*2?'#add87b':'#303934';c.fillRect(20+i*22,270-i*6,15,12+i*6)}
   }else{
     c.strokeStyle='#49514b';c.lineWidth=2;
     for(let i=0;i<8;i++){c.beginPath();c.moveTo(117,131);c.lineTo(99+45*Math.cos(i),121+44*Math.sin(i));c.lineTo(103+232*Math.cos(i),120+183*Math.sin(i));c.stroke()}
   }
   map.needsUpdate=true;return verified;
 };
}
