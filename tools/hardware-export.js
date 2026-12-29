// Appended at build time by export-hardware.cjs. Export the scanner and rig
// at rest, including the pivots, wear maps and the armoured cable path.
import {mergeGeometries as bakeGrip} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter as EquipmentExporter} from 'three/addons/exporters/GLTFExporter.js';
async function bakeEquipment(){
 const io=window.exportFilm;
 try {
   const root=new THREE.Group();
   root.name='Service';
   const rig=W.groups.L1.getObjectByName('Blackout').clone();
   rig.visible=true;
   rig.getObjectByName('Flare').removeFromParent();
   root.add(rig);
   const scanner=hand.g.clone();scanner.name='Scanner';scanner.visible=true;
   scanner.traverse(o=>{
     if(!o.isMesh)return;
     // Keep the glove occlusion baked into its vertex colours.
     if(o.material.map?.isCanvasTexture){
       o.name='Readout';o.material=new THREE.MeshBasicMaterial({color:0x151f26});
     }else if(o.material.isMeshStandardMaterial){
       const m=o.material;
       o.material=new THREE.MeshStandardMaterial({color:m.color,roughness:m.roughness,metalness:m.metalness,
        vertexColors:!!o.geometry.attributes.color});
       o.material.name='Grip'+o.name;
     }
   });
   // Godot's runtime GLB import does not expand EXT_mesh_gpu_instancing.
   // Bake the grip strips and screws into one mesh per material.
   const trim=[];
   scanner.traverse(o=>{if(o.isInstancedMesh)trim.push(o)});
   for(const o of trim){
     const parts=[],matrix=new THREE.Matrix4();
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,matrix);parts.push(o.geometry.clone().applyMatrix4(matrix));
     }
     o.parent.add(new THREE.Mesh(bakeGrip(parts),o.material));
     o.removeFromParent();
   }
   root.add(scanner);
   // The atlas travels with the model. Reuse the game's existing tiling maps in
   // Godot so normal maps and albedo don't get embedded in two separate packs.
   const surfaces=new Map();
   root.traverse(o=>{
     if(!o.isMesh)return;
     const m=o.material;
     if(m.name.startsWith('Storm_')||o.name.startsWith('Unit_')){
       if(!surfaces.has(m)){
         const light=new THREE.MeshStandardMaterial({color:m.color,roughness:m.roughness,metalness:m.metalness,
           side:m.side,vertexColors:true});
         light.name=o.name.startsWith('Unit_')?'Robot_'+o.name.split('_')[1]:m.name;
         surfaces.set(m,light);
       }
       o.material=surfaces.get(m);
     }
     if(o.material.bumpMap){o.material.bumpMap=null;o.material.metalnessMap=o.material.roughnessMap;}
   });
   const bytes=await new EquipmentExporter().parseAsync(root,{binary:true,onlyVisible:false});
   const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
   await io.save('hardware.bin',await new Response(stream).arrayBuffer());
   io.done(0);
 }catch(e){await io.save('error.txt',new TextEncoder().encode(e.stack));io.done(1)}
}
bakeEquipment();
