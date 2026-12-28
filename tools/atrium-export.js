import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
const nativeRoot=new THREE.Group(), meshAssets=new Map(),nativeMats=new Map(),tilesSeen=new Set();
function transferAtrium(future) {
  const phase=new THREE.Group(); phase.name=future?'After':'Before';nativeRoot.add(phase);
  const scope=new THREE.Box3(new THREE.Vector3(.025,-.18,-13.99),new THREE.Vector3(25.15,8.35,-.03));
  W.groups.L1.updateMatrixWorld(true);
  W.groups.L1.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.shaft)return;
    const g=o.geometry,mat=o.material;
    if(!mat||!mat.color||!g.attributes.position||!g.attributes.normal)return;
    if(mat.transparent && (!mat.map?.isCanvasTexture||o.material.opacity<.85))return;
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if(!scope.intersectsBox(box)||/^(archive|recep|ext)\//.test(mat.name)||mat.name==='prop/bark')return;
    let group=o;while(group.parent!==W.groups.L1)group=group.parent;
    if(group.userData.tag==='all'&&!o.material.isMeshBasicMaterial){
      if(tilesSeen.has(o.id))return;
      tilesSeen.add(o.id);
    }
    const label=mat.name.split('/').pop()||'fixture';
    const joint=group.userData.tag==='all'&&!mat.isMeshBasicMaterial;
    const name=label+'_'+o.id;
    if(!meshAssets.has(g.uuid)){
      const cg=new THREE.BufferGeometry();
      for(const key of ['position','normal','uv','color']){
        let a=g.attributes[key];
        if(!a)continue;
        if(a.itemSize===3&&!a.isInterleavedBufferAttribute && key==='position'){
          const arr=new Float32Array(a.array.length);
          for(let i=0;i<arr.length;i++)arr[i]=Math.round(a.array[i]*5000)/5000;
          a=new THREE.Float32BufferAttribute(arr,3);
        }
        cg.setAttribute(key,a);
      }
      if(g.index)cg.setIndex(g.index);
      meshAssets.set(g.uuid,cg);
    }
    let id=mat.uuid+(mat.isMeshBasicMaterial?future:'');
    if(!nativeMats.has(id)){
      const tint=mat.color.clone(),gain=Math.max(1,tint.r,tint.g,tint.b);
      tint.multiplyScalar(1/gain);
      const m=new THREE.MeshStandardMaterial({color:tint,roughness:mat.roughness??.69,metalness:mat.metalness??.06,side:mat.side,vertexColors:!!mat.vertexColors});
      m.name=label;
      if(mat.map?.isCanvasTexture){
        m.map=mat.map; m.alphaTest=.44;
      }
      if(mat.isMeshBasicMaterial){
        m.emissive.copy(tint);m.emissiveIntensity=gain;
        if(future && Math.hypot(box.min.x-17.35,box.min.z+10.9)<1.2)m.name='repair';
      }
      nativeMats.set(id,m);
    }
    const copy=new THREE.Mesh(meshAssets.get(g.uuid),nativeMats.get(id));
    copy.name=name;copy.applyMatrix4(o.matrixWorld);
    (joint?nativeRoot:phase).add(copy);
  });
}
async function bakeAtrium(io) {
  const pack=await new GLTFExporter().parseAsync(nativeRoot,{binary:true,onlyVisible:false,trs:true});
  const gz=await new Response(new Blob([pack]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  await io.save('atrium.bin',gz);
}
async function renderFilm(){
const io=window.exportFilm,mode=Q.get('mode'),save=async(name,value)=>io.save(name,new TextEncoder().encode(JSON.stringify(value,null,1)));
try{
const drawView=async(name,era,moodName,xyz,aim,fov=56,lights=false)=>{
 const future=era===2280;
 let state=R.newState();state.looked=true;
 if(future){R.togglePower(state,"exhibits");R.togglePower(state,"climate");R.togglePower(state,"lift");R.stageKit(state);R.takePanel(state);R.placePanel(state,'WP');R.commit(state);state.message=true;R.toFuture(state);R.landed(state);state.arrived=true;state.atriumLit=lights}
 G.state=state;W.person(null);W.setEra(era,state.branch,state);feel.settle();story.enter(state);story.scene=null;story.fly=null;cut=null;locked=null;setMood(moodName);lampWant=false;
 const [x,y,z]=xyz,[u,v,w]=aim;
 const yaw=Math.atan2(v-y,u-x),pitch=Math.atan2(w-z,Math.hypot(u-x,v-y));
 window.__sky.look(x,y,z-1.65,yaw,pitch);opts.fov=fov;time=10;W.wind.value=time;shared.uTime.value=time;
 window.__sky.draw();cull();ambience(1);draw(0);
 await io.save(name+'.jpg',await (await new Promise(r=>canvas.toBlob(r,'image/jpeg',.965))).arrayBuffer());
 transferAtrium(future);
};
await drawView('warm',2060,'arrive',[11.7,5.1,1.65],[19,9.3,1.85],52);
await drawView('after',2280,'squall2280',[11.7,5.1,1.65],[19,9.3,1.85],52,true);
await bakeAtrium(io);io.done(0);
}catch(e){await save('error.txt',e.stack);io.done(1)}
}
renderFilm();
