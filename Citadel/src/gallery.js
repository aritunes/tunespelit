import {mountAlternator} from './alternator.js';
import {galleryEnvironment} from './gallery-environment.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Use the campus scans without changing the UV layout of its baked atlas.
export function gallery({S,scene,root,rotor,box,put,ring,mat,led,dark,copper,oak,water,rim,glints,blades,stream}){
  const structure=new T.Group();scene.add(structure);
  const fixed=new T.Group();root.add(fixed);
  const tex=(name,color,metalness,roughness)=>{
    const m=mat(color,metalness,roughness);
    m.map=S[name].map;m.bumpMap=S[name].map;m.bumpScale=.002;
    return m;
  };
  const slab=tex('concrete',0xada699,.05,.79),tile=tex('floor',0xc3bcb0,.21,.33);
  const steel=tex('metal',0x505150,.63,.36),printer=tex('metal',0x57534c,.22,.52);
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
  const pier=tex("rock",0xc6bda8,.09,.63);
  for(const x of [32.04,32.96]){
    const base=new T.BoxGeometry(.37,1.09,.55);
    const pp=base.attributes.position;
    for(let i=0;i<pp.count;i++)if(pp.getY(i)>0){pp.setX(i,pp.getX(i)*.78);pp.setZ(i,pp.getZ(i)*.81)}
    base.computeVertexNormals();
    put(base,pier,x,7,.69,fixed);
    prop(x,7,1.232,.299,.46,.033,steel);
    tube([x-.165,7,1.4],[x+.165,7,1.4],.147,steel);
    prop(x,7,1.269,.269,.438,.046,steel);
    for(const y of [6.82,7.18]){
      tube([x,y,1.288],[x,y,1.315],.037,steel,fixed,8);
      tube([x,y,1.312],[x,y,1.341],.025,gold,fixed,6);
    }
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

  const vitrine=glass.clone();
  vitrine.opacity=.087;
  vitrine.map=S.worn.map;
  vitrine.roughness=.24;
  vitrine.bumpMap=S.metal.map;vitrine.bumpScale=.0008;
  const dust={value:0};
  vitrine.onBeforeCompile=sh=>{
    sh.uniforms.uDust=dust;sh.uniforms.uDrop={value:S.noise};
    sh.fragmentShader='uniform float uDust; uniform sampler2D uDrop;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      vec3 grain=texture2D(uDrop,uv*vec2(4.,.23)).rgb;
      float film=texture2D(map,uv).r;
      float edge=1.-smoothstep(.0,.11,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      float fleck=smoothstep(.71,.83,texture2D(uDrop,uv*vec2(3.1,1.8)).b);
      diffuseColor.a*=.44+(.3+uDust)*(grain.g*grain.g+edge*1.17+film+fleck*1.7);
      diffuseColor.rgb*=mix(vec3(.84,.9,.95),vec3(.39,.46,.39),edge*uDust);
    `);
  };
  for(const x of [31.88,32.78])for(const y of [7.92,9.36])prop(x,y,1.32,.036,.036,.92,steel);
  prop(32.33,8.64,1.78,.96,1.5,.04,steel);
  prop(31.87,8.64,1.33,.012,1.42,.84,vitrine);
  prop(32.33,7.92,1.33,.907,.014,.84,vitrine);
  // Swept copper with a continuous elbow and compression rings.
  const path=new T.CurvePath();
  const a=new T.Vector3(32.34,1.62,-8.77),b=new T.Vector3(32.34,2.573,-8.77);
  const c=new T.Vector3(32.34,2.745,-8.598),d=new T.Vector3(32.34,2.745,-6.55);
  path.add(new T.LineCurve3(a,b));
  path.add(new T.QuadraticBezierCurve3(b,new T.Vector3(32.34,2.745,-8.77),c));
  path.add(new T.LineCurve3(c,d));
  const pipe=tex('metal',0xc99c6b,.54,.24);
  put(new T.TubeGeometry(path,48,.048,16,false),pipe,0,0,0,fixed);
  for(const y of [6.79,7.51,8.44]){
    tube([32.34,y,2.745],[32.34,y+.061,2.745],.068,steel);
    tube([32.34,y+.01,2.745],[32.34,y+.046,2.745],.071,gold);
  }
  for(const z of [1.83,2.44])tube([32.34,8.77,z],[32.34,8.77,z+.05],.073,gold);
  prop(32.47,6.56,2.71,.59,.45,.15,steel);
  prop(32.47,6.32,2.679,.54,.035,.038,gold);
  for(let i=0;i<9;i++)prop(32.232+i*.059,6.31,2.706,.012,.042,.054,steel);
  // Saddle clamps anchor the feed to the cross member.
  for(const y of [6.93,8.17]){
    prop(32.67,y,2.735,.671,.028,.026,steel);
    tube([32.34,y-.022,2.745],[32.34,y+.022,2.745],.057,gold);
  }
  for(const x of [32.21,32.73]){
    prop(x,6.54,2.81,.063,.49,.11,steel);
    prop(x,6.54,2.87,.072,.51,.015,gold);
    for(const y of [6.36,6.53,6.71])tube([x-.043,y,2.806],[x+.043,y,2.806],.018,gold,fixed,6);
  }
  const labels=[];let lastEra;
  function sign(x,y,z,w,h,top,bottom,angle=-Math.PI/2){
    const c=document.createElement('canvas');c.width=768;c.height=288;
    const g=c.getContext('2d'); g.fillStyle='#242624';g.fillRect(0,0,768,288);
    g.strokeStyle='#b5956e';g.lineWidth=4;g.strokeRect(12,12,744,264);
    g.fillStyle='#dda960';g.font='600 40px Segoe UI';g.fillText(top,46,87,680);
    g.fillStyle='#f8eed8';g.font='600 76px Segoe UI';g.fillText(bottom,43,209,680);
    const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const lit=new T.MeshBasicMaterial({map:t});
    labels.push({lit,passive:new T.MeshStandardMaterial({map:t,roughness:.74})});
    put(new T.PlaneGeometry(w,h),lit,x,y,z,structure).rotation.y=angle;
  }
  sign(31.55,9.94,2.49,.87,.342,'HOPE    /    L1','MICRO HYDRO');

  sign(45,11,1.83,.96,.35,'FLOW    /    01','DIVERSION');
  sign(32.142,3.53,2.069,.88,.34,'SERVICE    /    02','PRINTER');
  // Recessed printing head at the existing station.
  prop(31.9,3.5,1.405,.534,.566,.045,steel);
  prop(31.9,3.5,1.075,.537,.566,.04,steel);
  for(const a of [-1,1]){
    prop(31.9,3.5+.26*a,1.24,.526,.049,.32,printer);
    prop(31.63,3.5+.199*a,1.24,.05,.024,.31,gold);
  }
  for(let i=0;i<8;i++)prop(31.851+i*.026,3.208,1.24,.012,.02,.182,steel);
  // An inset platen and two guide rods surround the visible replacement.
  prop(31.91,3.5,1.426,.47,.662,.045,groove);
  for(const v of [3.28,3.72])tube([32.091,v,1.37],[32.091,v,1.826],.018,steel,fixed,8);
  prop(32.09,3.5,1.813,.052,.492,.043,steel);
  prop(31.951,3.5,1.797,.272,.091,.065,steel);
  prop(31.84,3.5,1.735,.041,.045,.089,gold);
  for(let i=0;i<7;i++)prop(31.65,3.335+i*.055,1.308,.017,.024,.059,groove);
  prop(31.64,3.5,1.21,.02,.3,.085,groove);
  // A continuous sheet breaks into droplets at the lower channel.
  const sheet=new T.MeshStandardMaterial({color:0xbce7ed,transparent:true,opacity:.35,roughness:.11,metalness:.28,depthWrite:false});
  const spill=box(32.5,6.35,1.51,.44,.03,2.28,sheet,root);
  tube([45.5,11,2.9],[37.5,10,2.5],.121,copper);
  tube([37.5,10,2.5],[33.05,9.35,2.71],.087,steel);
  tube([33.05,9.35,2.71],[33.05,6.53,2.71],.053,steel);
  tube([33.05,6.53,2.71],[32.58,6.53,2.71],.053,steel);
  tube([32.81,6.53,2.71],[32.85,6.53,2.71],.11,gold);
  tube([32.34,8.77,1.44],[32.34,8.77,1.64],.048,pipe);
  tube([32.34,8.77,1.47],[32.34,8.77,1.515],.063,steel);
  tube([32.34,8.77,1.43],[32.34,8.77,1.478],.055,pipe);
  for(const z of [1.73,2.50])tube([32.34,8.77,z],[32.34,8.77,z+.014],.06,steel);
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
  const environment=galleryEnvironment({S,root,structure,fixed,vines,put,tex,steel,gold,glass,basin,spill,slab,water});
  const machineTick=mountAlternator(root,S,rotor);
  // Batch immobile details by material.
  function batch(group){
    const bins=new Map();
    for(const child of [...group.children]){
      if(child===blades[2]||child.name==='fallback-socket'||!child.isMesh||child.material.transparent)continue;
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
  let last,level=0;
  return (h,future,t,dt)=>{
    const target=h.closed?0:1;
    if(last!==h){level=target;last=h}
    level+=Math.sign(target-level)*Math.min(Math.abs(target-level),dt*1.6);
    basin.position.y=.185+level*.096;stream.visible=false;
    if(lastEra!==future){
      const swap=new Map(labels.map(({lit,passive})=>future?[lit,passive]:[passive,lit]));
      structure.traverse(o=>{if(o.isMesh&&swap.has(o.material))o.material=swap.get(o.material)});
      lastEra=future;
    }
    environment(h,future,t);
    const verified=machineTick(h,future,dt);
    dust.value=future?(h.protected?.65:1):0;
    vitrine.opacity=future?.126:.072;
    pipe.color.setHex(future?0x695b46:0xa38866);
    copper.color.set(future?0x776144:0xb47744);
    light.intensity=future?0:19;
    lightWell.intensity=future?0:15;
    tile.roughness=future&&!h.protected?.14:.43;
    tile.color.set(future?0x686b66:0xc3bcb0);
    oak.color.set(future?0x655441:0xb7895e);
    spill.visible=spray.visible=!h.closed;basin.visible=level>.01;
    glints.forEach(m=>m.visible=false);
    if(!h.closed){
      spill.scale.x=1+.09*Math.sin(t*7);
      for(let i=0;i<85;i++){
        const f=(t*1.42+i*.7865)%1,down=i<54;
        drop.position.set(32.5+.23*Math.cos(i*21),down?2.66-2.37*f*f:.31+f*(1-f)*1.5,-6.32+(down?.055:.6)*f*Math.sin(i*31));
        if(!down){
          const p=i*.673;
          drop.position.x=32.49+.32*Math.sin(p*8.);
          drop.position.y=.30+f*(1.-f)*(.51+.48*Math.cos(p));
          drop.position.z=-6.46+(.28+f*.23)*Math.sin(i);
        }
        drop.scale.set(.009,down?.022+.082*f:.014,.011);drop.updateMatrix();spray.setMatrixAt(i,drop.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    return verified;
  };
}
