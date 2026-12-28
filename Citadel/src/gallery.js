import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Use the campus scans without changing the UV layout of its baked atlas.
export function gallery({S,scene,root,rotor,box,put,ring,mat,led,dark,copper,oak,water,rim,glints,blades}){
  const structure=new T.Group();scene.add(structure);
  const fixed=new T.Group();root.add(fixed);
  const tex=(name,color,metalness,roughness)=>{
    const m=mat(color,metalness,roughness);
    m.map=S[name].map;m.bumpMap=S[name].map;m.bumpScale=.002;
    return m;
  };
  const slab=tex('concrete',0xada699,.05,.79),tile=tex('floor',0xc3bcb0,.21,.33);
  const steel=tex('metal',0x505150,.63,.36),stone=tex('rock',0x88857a,.06,.81);
  const gold=tex('metal',0xe8a368,.65,.29), lamp=led(0xffdfa5),groove=mat(0x191c1e);
  oak.map=S.oak.map;oak.bumpMap=S.oak.map;oak.bumpScale=.0018;
  rim.map=S.metal.map;rim.normalMap=S.metal.normal;
  water.normalMap=S.sea?.normal||S.floor.normal;water.roughness=.29;water.metalness=.13;water.normalScale.set(.27,.27);
  const wall=(...a)=>box(...a,structure),prop=(...a)=>box(...a,fixed);

  const tube=(a,b,r,m,parent=fixed,n=16)=>{
    const start=new T.Vector3(a[0],a[2],-a[1]),end=new T.Vector3(b[0],b[2],-b[1]);
    const d=end.clone().sub(start),c=start.lerp(end,.5);
    const mesh=put(new T.CylinderGeometry(r,r,d.length(),n),m,c.x,-c.z,c.y,parent);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh;
  };
  const glass=new T.MeshStandardMaterial({color:0xb1d1d6,metalness:.2,roughness:.22,transparent:true,opacity:.095,depthWrite:false});
  // A cut face against the upstream end. Irregular blocks avoid a repeating silhouette.
  let seed=812;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<42;i++){
    const m=put(new T.DodecahedronGeometry(.55+rand()*.32,0),stone,33.28+rand()*.4,8.45+rand()*2.2,rand()*3.8,structure);
    m.scale.set(.74,1.45,.94);m.rotation.set(rand(),rand(),rand());
  }
  wall(32.9,9.95,2.1,1.22,.19,4.2,slab);
  wall(32.7,9.43,2.05,.2,1.18,4.1,slab);
  for(const y of [4.1,9.96])wall(32.72,y,.19,2.12,.14,.38,slab);
  for(const x of [31.74,33.63])wall(x,7,.17,.2,5.85,.34,slab);
  wall(32.64,7,.15,1.72,5.68,.04,groove);
  for(const y of [4.25,5.6,7.05,8.5,9.85])wall(31.48,y,.54,.055,.055,1.08,steel);
  wall(31.48,7.05,1.11,.083,5.75,.065,oak);
  wall(31.48,7.05,.52,.025,5.75,.84,glass);
  wall(31.48,7.05,.13,.043,5.75,.04,steel);
  // Bearings, steel hoops, paddle fasteners and a mechanical drive.
  for(const x of [32.04,32.96]){
    prop(x,7,.64,.26,.4,1.19,slab);prop(x,7,1.31,.29,.45,.085,steel);
    tube([x-.165,7,1.4],[x+.165,7,1.4],.147,steel);
    for(const y of [6.82,7.18])tube([x,y,1.335],[x,y,1.404],.038,gold,fixed,6);
  }
  tube([31.8,7,1.4],[33.4,7,1.4],.075,gold);
  for(const x of [-.26,.26]){
    ring(x,0,0,.92,.049,oak,rotor);
    ring(x,0,0,1.065,.017,steel,rotor);
    ring(x,0,0,.2,.04,steel,rotor);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      tube([x,-.925*Math.sin(a),.925*Math.cos(a)],[x*1.26,-.925*Math.sin(a),.925*Math.cos(a)],.027,gold,rotor,6);
    }
  }
  prop(32.35,8.64,.42,1.03,1.54,.84,slab);
  prop(32.35,8.64,.86,1.06,1.55,.058,steel);
  tube([32.29,8.12,1.17],[32.29,9.12,1.17],.228,steel);
  for(let i=0;i<10;i++)tube([32.29,8.19+i*.09,1.17],[32.29,8.22+i*.09,1.17],.247,i%4?dark:gold);
  for(const x of [31.88,32.78])for(const y of [7.92,9.36])prop(x,y,1.32,.036,.036,.92,steel);
  prop(32.33,8.64,1.78,.96,1.5,.04,steel);prop(31.87,8.64,1.33,.012,1.42,.84,glass);
  tube([32.34,8.48,1.5],[32.34,8.48,2.79],.062,copper);
  tube([32.34,8.48,2.79],[32.34,6.55,2.79],.064,copper);
  for(const y of [6.74,7.63,8.42])tube([32.34,y,2.79],[32.34,y+.065,2.79],.08,gold);
  prop(32.47,6.56,2.71,.59,.45,.15,steel);
  for(const x of [32.21,32.73])prop(x,6.54,2.81,.06,.49,.11,gold);
  function sign(x,y,z,w,h,top,bottom,angle=-Math.PI/2){
    const c=document.createElement('canvas');c.width=768;c.height=288;
    const g=c.getContext('2d'); g.fillStyle='#242624';g.fillRect(0,0,768,288);
    g.strokeStyle='#b5956e';g.lineWidth=4;g.strokeRect(12,12,744,264);
    g.fillStyle='#dda960';g.font='600 40px Segoe UI';g.fillText(top,46,87,680);
    g.fillStyle='#f8eed8';g.font='600 76px Segoe UI';g.fillText(bottom,43,209,680);
    const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    put(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),x,y,z,structure).rotation.y=angle;
  }
  sign(32.59,9.42,2.64,1.17,.46,'HOPE    /    L1','MICRO HYDRO');
  sign(31.8,8.62,.6,.77,.31,'GENERATOR   01','5 W   /   DC');
  sign(32.58,9.4,3.28,1.5,.57,'L1    /    EAST','MICRO HYDRO   →');
  sign(45,11,1.83,.96,.35,'FLOW    /    01','DIVERSION');
  sign(31.46,3.53,1.63,.88,.34,'SERVICE    /    02','PRINTER');
  // A continuous sheet breaks into droplets at the lower channel.
  const sheet=new T.MeshStandardMaterial({color:0xbce7ed,transparent:true,opacity:.35,roughness:.11,metalness:.28,depthWrite:false});
  const spill=box(32.5,6.35,1.51,.44,.03,2.28,sheet,root);
  tube([45.5,11,2.9],[37.5,10,2.5],.121,copper);
  tube([37.5,10,2.5],[32.5,7,2.35],.121,copper);
  tube([45.5,11,.2],[45.5,11,2.9],.145,steel);
  tube([45.3,11,1.34],[45.5,11,1.34],.075,copper);
  tube([32.5,7,.65],[37.5,1,.15],.16,steel);
  tube([37.5,1,.15],[42.5,-4,-.8],.16,steel);
  const lightWell=new T.PointLight(0xffc688,0,5);
  lightWell.position.set(29.3,2.95,-3.65);
  root.add(lightWell);
  const basin=box(32.65,7,.28,1.58,5.65,.03,water,root);
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,4,3),sheet,85);
  spray.frustumCulled=false;root.add(spray);
  const drop=new T.Object3D();
  const vines=new T.Group();root.add(vines);
  const moss=tex('moss',0x658553,.1,.9);
  for(let j=0;j<20;j++){
    const x=32.4+rand()*1.34,y=4+rand()*6;
    for(let k=0;k<4+rand()*13;k++){
      const leaf=put(new T.OctahedronGeometry(.088),moss,x+Math.sin(k*1.8)*.07,y+Math.cos(k)*.06,3.95-k*.12,vines);
      leaf.scale.set(.35,1.5,.75);leaf.rotation.set(rand(),rand()*4,rand());
    }
  }
  // Batch immobile details by material.
  function batch(group){
    const bins=new Map();
    for(const child of [...group.children]){
      if(!child.isMesh||child.material.transparent)continue;
      child.updateMatrix();
      const mesh=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
      mesh.applyMatrix4(child.matrix);
      if(!bins.has(child.material))bins.set(child.material,[]);
      bins.get(child.material).push(mesh);group.remove(child);child.geometry.dispose();
    }
    for(const [m,list] of bins){
      put(mergeGeometries(list),m,0,0,0,group);
      list.forEach(g=>g.dispose());
    }
  }
  [structure,fixed,vines,rotor].forEach(batch);
  const light=new T.PointLight(0xffd69a,3.8,6);light.position.set(30.9,2.95,-7.65);root.add(light);
  return (h,future,t)=>{
    vines.visible=future;
    light.intensity=future?(h.step==='done'?2.8:.35):23;
    lightWell.intensity=future?0:15;
    tile.roughness=future&&!h.protected?.14:.43;
    tile.color.set(future?0x686b66:0xc3bcb0);
    oak.color.set(future?0x655441:0xb7895e);
    spill.visible=spray.visible=basin.visible=!h.closed;
    glints.forEach(m=>m.visible=false);
    if(!h.closed){
      spill.scale.x=1+.09*Math.sin(t*7);
      for(let i=0;i<85;i++){
        const f=(t*1.42+i*.7865)%1,down=i<54;
        drop.position.set(32.5+.23*Math.cos(i*21),down?2.66-2.37*f*f:.31+f*(1-f)*1.5,-6.32+(down?.055:.6)*f*Math.sin(i*31));
        drop.scale.set(.012,down?.028+.1*f:.023,.013);drop.updateMatrix();spray.setMatrixAt(i,drop.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
  };
}