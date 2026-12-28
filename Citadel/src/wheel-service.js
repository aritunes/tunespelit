import * as T from 'three';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import packed from './assets/wheel.bin';

// DC-002. Position in 1/8192 m, signed normal, sRGB albedo, then uint16 indices.
function unpack() {
  const bytes = inflateSync(packed), end = bytes.indexOf(10);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let at = end+1;
  const parts = {};
  for (const [name,[v,n]] of Object.entries(header)) {
    const g = new T.BufferGeometry(), p = new Float32Array(v*3);
    const normals = new Int8Array(v*3), colors = new Uint8Array(v*3);
    const rgb = new T.Color(), index = new Uint16Array(n);
    for (let i=0;i<v;i++,at+=12) {
      rgb.setRGB(bytes[at+9]/255,bytes[at+10]/255,bytes[at+11]/255,T.SRGBColorSpace);
      for (let j=0;j<3;j++) {
        p[3*i+j] = view.getInt16(at+2*j,true)/8192;
        normals[3*i+j] = view.getInt8(at+6+j);
        colors[3*i+j] = Math.round((j===0?rgb.r:j===1?rgb.g:rgb.b)*255);
      }
    }
    for (let i=0;i<n;i++,at+=2) index[i] = view.getUint16(at,true);
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    g.setAttribute('color',new T.BufferAttribute(colors,3,true));
    g.setIndex(new T.BufferAttribute(index,1));
    parts[name] = g;
  }
  if (at!==bytes.length) throw Error('Wheel pack length mismatch');
  return parts;
}

// Call after gallery() finishes batching. The legacy blade must be excluded from batch().
export function wheelService(rotor, blade, surfaces) {
  const geo = unpack();
  function attach(id, geometry, parent, metalness) {
    const m = new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.43});
    const mesh = new T.Mesh(geometry,m);
    mesh.name = 'service-'+id;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  // Leave the original meshes in place for fallback builds.
  for (const child of rotor.children) child.visible = false;
  const wheel = attach('rotor',geo.rotor,rotor,.26);
  const fixed = new T.Group();
  fixed.position.copy(rotor.position);
  rotor.parent.add(fixed);
  const housing = attach('housing',geo.housing,fixed,.46);
  const silt = attach('silt',geo.silt,fixed,.03);
  const spare = attach('spare',geo.paddle,fixed,.17);
  spare.position.set(-.691,-.29,0);
  spare.rotation.y = Math.PI/2;
  spare.scale.set(1,.84,.84);
  const socket = attach('socket',geo.socket,rotor,.32);
  const paddle = attach('paddle',geo.paddle,rotor,.17);
  for (const mesh of [socket,paddle]) {
    mesh.position.copy(blade.position).multiplyScalar(.892);
    mesh.quaternion.copy(blade.quaternion);
  }
  paddle.position.x = -.062;
  const drive = attach('drive',geo.drive,fixed,.46);
  const intake = attach('intake',geo.intake,fixed,.42);
  intake.position.set(13,-.06,-4);
  const slide = attach('slide',geo.slide,intake,.32);
  const crank = attach('crank',geo.crank,intake,.45);
  crank.position.x = -.184;
  slide.position.x = -.084;
  // Reuse Citadel scans without adding texture downloads.
  if (surfaces) for (const mesh of [wheel,drive,housing,intake,paddle]) {
    const g = mesh.geometry, p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      uv[i*2] = p.getZ(i)+.62*p.getX(i);
      uv[i*2+1] = p.getY(i)+.37*p.getX(i);
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    mesh.material.bumpMap = mesh===wheel || mesh===paddle ? surfaces.oak.map : surfaces.metal.map;
    mesh.material.bumpScale = .002;
  }
  spare.material.bumpMap = paddle.material.bumpMap;
  spare.material.bumpScale = .002;
  // Each object uses local UVs so the patina rotates with the wood.
  const wear = {value:0};
  if (surfaces) for (const mesh of [wheel,drive,housing,intake,paddle,spare]) {
    const m = mesh.material;
    m.map = m.bumpMap;
    m.onBeforeCompile = shader => {
      shader.uniforms.uPatina = wear;
      shader.uniforms.uOxide = {value:surfaces.rust.map};
      shader.fragmentShader = 'uniform float uPatina; uniform sampler2D uOxide;\n'+
        shader.fragmentShader.replace('#include <map_fragment>', `
          vec3 grain = texture2D(map, vMapUv).rgb;
          vec3 oxide = texture2D(uOxide, vMapUv * .67).rgb;
          float grit = dot(grain,vec3(.3,.55,.15));
          float stain = smoothstep(.08,.38,oxide.r+.22*grit);
          diffuseColor.rgb *= clamp(.52+grit*2.35,.56,1.52);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.36,.31,.23),.19*uPatina*stain);
          diffuseColor.rgb = mix(diffuseColor.rgb,oxide*vec3(.9,.76,.58),
                                 max(0.,uPatina-1.)*smoothstep(.20,.82,stain)*.75);
        `);
    };
  }
  let previous;
  return (h,future) => {
    crank.rotation.x = h.closed ? Math.PI/2 : 0;
    slide.position.y = h.closed ? -.71 : -.21;
    const fitted = ['flow','lamp','done'].includes(h.step);
    const missing = future && !fitted;
    // Keep the opening above the railing, independent of the last session's rotation.
    if (missing) rotor.rotation.x = -Math.PI/6;
    paddle.visible = !missing;
    spare.visible = !future || (h.protected && !fitted);
    silt.visible = future && !h.protected;
    const finish = !future ? 0 : h.protected ? 1 : 2;
    if (finish===previous) return;
    previous = finish;
    if (surfaces) wear.value = finish;
    wheel.material.color.setHex([0xffffff,0xc0ad94,0xb48461][finish]);
    wheel.material.roughness = [.41,.82,.29][finish];
    housing.material.color.setHex([0xffffff,0xceb997,0xc96a39][finish]);
    housing.material.roughness = [.37,.73,.23][finish];
    for (const part of [drive,intake,slide,crank]) {
      part.material.color.setHex([0xffffff,0xcac0a6,0xc28055][finish]);
      part.material.roughness = [.34,.78,.49][finish];
    }
    socket.material.color.setHex([0xffffff,0xffe6bc,0xd78d5a][finish]);
    // Matched safety paint stays legible in the unpowered gallery.
    for (const mesh of [spare,paddle]) mesh.material.emissive.setHex(future?0x351900:0x000000);
  };
}
