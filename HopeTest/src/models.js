// The sculpted things: art/figures.py made them, this unpacks and dresses them.
import * as THREE from 'three';
import bytes from './assets/models.bin';
import { shared, FOG, FN } from './materials.js';

const DV = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), HN = DV.getUint32(0, true), HEAD = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + HN)));
// Plain deflate, unpacked on the spot: the world is built in one go and nothing in it waits.
function inflate(s, size) {
  const out = new Uint8Array(size); let p = 0, o = 0, buf = 0, n = 0; const bits = k => { while (n < k) { buf |= (s[p++] || 0) << n; n += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; n -= k; return v; };
  const table = L => { const c = new Uint16Array(16), at = new Uint16Array(16), y = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) y[at[l]++] = i; }); return [c, y]; };
  const sym = ([c, y]) => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const k = c[l]; if (code - k < first) return y[idx + code - first]; idx += k; first = (first + k) << 1; code <<= 1; } return -1; };
  const LB = [], LX = [], DB = [], DX = []; for (let i = 0, b = 3; i < 28; i++) { LX[i] = i < 8 ? 0 : (i >> 2) - 1; LB[i] = b; b += 1 << LX[i]; } LB[28] = 258; LX[28] = 0; for (let i = 0, b = 1; i < 30; i++) { DX[i] = i < 4 ? 0 : (i >> 1) - 1; DB[i] = b; b += 1 << DX[i]; }
  for (let last = 0; !last;) { last = bits(1); const type = bits(2); if (type === 0) { n = buf = 0; const l = s[p] | s[p + 1] << 8; p += 4; out.set(s.subarray(p, p + l), o); p += l; o += l; continue; }
    let A, B; if (type === 1) { A = table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); B = table(Array(30).fill(5)); }
    else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, q = Array(19).fill(0); for (let i = 0; i < c; i++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const T = table(q), L = []; while (L.length < a + b) { const y = sym(T); if (y < 16) L.push(y); else { const v = y === 16 ? L[L.length - 1] : 0; for (let r = y === 16 ? 3 + bits(2) : y === 17 ? 3 + bits(3) : 11 + bits(7); r--;) L.push(v); } } A = table(L.slice(0, a)); B = table(L.slice(a)); }
    for (;;) { const y = sym(A); if (y < 256) { if (y < 0) throw new Error('models'); out[o++] = y; } else if (y === 256) break; else { let l = LB[y - 257] + bits(LX[y - 257]); const k = sym(B), d = DB[k] + bits(DX[k]); while (l--) { out[o] = out[o - d]; o++; } } } }
  return out; }
const RAW = inflate(bytes.subarray(8 + HN), DV.getUint32(4, true)), cache = {};
export function parts(name) {
  return cache[name] ||= Object.entries(HEAD[name]).map(([k, h]) => {
    const n = h.v, m = n * 3, T = h.t * 3, g = new THREE.BufferGeometry(), P = new Float32Array(m), N = new Float32Array(m), C = new Float32Array(m), I = new Uint16Array(T); let o = h.at;
    for (let a = 0; a < 3; a++) { let v = 0, w = 0; const d = (h.hi[a] - h.lo[a]) / 65535; for (let i = 0; i < n; i++) { const z = RAW[o + a * n + i] | RAW[o + m + a * n + i] << 8; v = (v + ((z >> 1) ^ -(z & 1))) & 65535; P[i * 3 + a] = h.lo[a] + v * d; w = (w + RAW[o + m * 2 + a * n + i]) << 24 >> 24; N[i * 3 + a] = w / 127; } }
    o += m * 3; let c = 0; for (let i = 0; i < n; i++) { c = (c + RAW[o + i]) & 255; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = c / 255; } o += n; let hi = -1; for (let i = 0; i < T; i++) { const v = hi + 1 - (RAW[o + i] | RAW[o + T + i] << 8); I[i] = v; if (v > hi) hi = v; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return [k, g]; });
}
// Paint for a sculpted thing: its own hollows are in the vertex colours; the grain comes from three sides, so it needs no unwrapping.
// years: 0 new, 1 two hundred and twenty years in the open.
export function paint(S, { color = 0xffffff, rough = 0.6, metal = 0, grain = null, size = 0.3, bump = 0.6, tex = 0.5, years = 0, wear = 0, env = 0.7, occ = 1, coat = 0, fill = null, deco = '' } = {}) {
  const m = coat ? new THREE.MeshPhysicalMaterial({ clearcoat: coat, clearcoatRoughness: 0.15 }) : new THREE.MeshStandardMaterial(); m.color.set(color); m.roughness = rough; m.metalness = metal; m.vertexColors = true; m.envMapIntensity = env;
  const G = grain || S.metal, u = m.userData.u = { uG: { value: G.map }, uGN: { value: G.normal }, uK: { value: new THREE.Vector4(1 / size, bump, tex, years) }, uK2: { value: new THREE.Vector2(wear, occ) }, uFill: { value: fill || new THREE.Color(0) } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u, shared);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP, vON, vWP, vWN;').replace('#include <color_vertex>', '#include <color_vertex>\n vColor = vec4(1.);').replace('#include <project_vertex>', '#include <project_vertex>\n vOP = position; vON = normal; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);').replace('varying vec3 vOP', 'varying float vHol; varying vec3 vOP').replace('vOP = position;', 'vOP = position; vHol = color.r;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${FN} uniform sampler2D uG, uGN; uniform vec4 uK; uniform vec2 uK2; uniform vec3 uFill; varying float vHol; varying vec3 vOP, vON; float vEdge = 0.;`)
      .replace('#include <map_fragment>', `vec3 on = normalize(vON), tw = pow(abs(on), vec3(6.)); tw /= tw.x + tw.y + tw.z; vec3 q3 = vOP * uK.x, gc = texture2D(uG, q3.zy).rgb * tw.x + texture2D(uG, q3.xz).rgb * tw.y + texture2D(uG, q3.xy).rgb * tw.z; vec4 ga = texture2D(uGN, q3.zy), gb = texture2D(uGN, q3.xz), gd = texture2D(uGN, q3.xy);
        vec3 dn = vec3(0., ga.yx * 2. - 1.) * tw.x + vec3(gb.x * 2. - 1., 0., gb.y * 2. - 1.) * tw.y + vec3(gd.xy * 2. - 1., 0.) * tw.z; float gr = ga.z * tw.x + gb.z * tw.y + gd.z * tw.z, gl = dot(gc, vec3(.33));
        vec3 WN = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); vec4 m1 = texture2D(uNoise, vOP.xy * .9 + vOP.z * .7), m2 = texture2D(uNoise, vOP.zy * 3.1 + vOP.x * 2.); float hol = vHol, yr = uK.w;
        diffuseColor.rgb *= mix(1., clamp(gl * 2.4, .4, 1.5), uK.z) * mix(.35, 1., smoothstep(.15, .95, max(hol, 1. - uK2.y))); gRough = clamp(roughness * mix(1., gr * 1.7, uK.z), .06, 1.);
        ${deco}
        // paint goes first where hands and corners are; what years do comes after
        float ch = uK2.x * smoothstep(.62, .66, m2.g * .72 + m1.r * .28); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .070, .064), ch);
        if (yr > 0.) { float dirt = clamp((1. - hol) * 1.9 + (m1.g - .46) * .9 + (m2.b - .5) * .45 + .10, 0., 1.) * yr; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.40, .36, .27) + vec3(.012, .012, .007), dirt); gRough = mix(gRough, .9, dirt); float ms = smoothstep(.70, .80, WN.y * .34 + m1.b * .5 + m2.r * .30 + (1. - hol) * .30) * yr; diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uMossC, vWP.xz * 1.1 + vWP.y).rgb * vec3(1., 1.02, .72), ms); gRough = mix(gRough, .95, ms); dn = mix(dn, (m2.rgb - .5) * 2.2, ms); }
        gMoss = 0.; vec3 ln = normalize(on + (dn - on * dot(dn, on)) * uK.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normalMatrixV * ln) * (gl_FrontFacing ? 1. : -1.); { vec3 ve = normalize(vViewPosition); float nv = dot(normal, ve); if (nv < .12) { normal = normalize(normal + ve * (.12 - nv) * 1.6); vEdge = clamp((.12 - nv) * 4., 0., 1.); } }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFill * vHol * (.30 + .70 * clamp(dot(normal, normalize(vec3(-.55, .75, .35))), 0., 1.)); if(uAtrium.w>.5) totalEmissiveRadiance+=vec3(.048,.14,.21)*min(1.,uFill.g)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float vh = max(vHol, 1. - uK2.y); float o = vh, sh = shade(vViewPosition.z); reflectedLight.indirectDiffuse *= o * bounce(sh, diffuseColor.rgb); reflectedLight.indirectSpecular *= o * vh * mix(1., sh, .8); vec3 ds = reflectedLight.directSpecular; reflectedLight.directSpecular = ds / (1. + max(ds.r, max(ds.g, ds.b)) * .30); /* polished edges glint, they do not flood the frame */ }')
      .replace('#include <fog_fragment>', FOG);
    sh.fragmentShader = 'uniform mat3 normalMatrix;\n#define normalMatrixV normalMatrix\n' + sh.fragmentShader; };
  m.customProgramCacheKey = () => 'sculpt' + coat + deco.length; return m;
}
export function build(name, mats, { cast = true } = {}) { const g = new THREE.Group(); for (const [k, ge] of parts(name)) { const o = new THREE.Mesh(ge, mats[k]); o.castShadow = cast; o.receiveShadow = true; o.name = k; g.add(o); } return g; }
// The machines are rigid at the joints, so a pose is a handful of turns. Left is +x, forward +z.
const J = { neck: [0, 1.47, -0.01], waist: [0, 1.06, -0.01], shoulder: [0.178, 1.392, -0.004], elbow: [0.257, 1.15, -0.004], hip: [0.100, 0.905, 0.004], knee: [0.108, 0.49, 0.008], ankle: [0.112, 0.108, -0.012] };
export function pose(name, P) {
  const E = (a = [0, 0, 0]) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...a, 'YXZ')), turn = (j, a, s) => { const p = new THREE.Vector3(...J[j]); if (s < 0) p.x *= -1; return new THREE.Matrix4().makeTranslation(p).multiply(E(a)).multiply(new THREE.Matrix4().makeTranslation(p.negate())); };
  const M = { body: new THREE.Matrix4(), chest: turn('waist', P.waist) }; M.head = M.chest.clone().multiply(turn('neck', P.neck));
  for (const [k, s] of [['L', 1], ['R', -1]]) { M['arm' + k] = M.chest.clone().multiply(turn('shoulder', P['shoulder' + k], s)); M['fore' + k] = M['arm' + k].clone().multiply(turn('elbow', P['elbow' + k], s)); M['leg' + k] = turn('hip', P['hip' + k], s); M['shin' + k] = M['leg' + k].clone().multiply(turn('knee', P['knee' + k], s)); M['foot' + k] = M['shin' + k].clone().multiply(turn('ankle', P['ankle' + k], s)); }
  const bone = (x, y) => { const s = x > 0 ? 'L' : 'R', a = Math.abs(x); if (y > 1.488 && a < 0.12) return 'head'; if (y < 1.46 && (a > 0.205 || (a > 0.186 && y > 1.2)) && y > 0.64) return (y > 1.15 ? 'arm' : 'fore') + s; if (y > 1.09) return 'chest'; if (y > 0.905 || (y > 0.87 && a < 0.05)) return 'body'; return (y > 0.49 ? 'leg' : y > 0.108 ? 'shin' : 'foot') + s; };
  const v = new THREE.Vector3(); return parts(name).map(([k, g0]) => { const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const m = M[bone(g0.attributes.position.getX(i), g0.attributes.position.getY(i))]; v.fromBufferAttribute(p, i).applyMatrix4(m); p.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(n, i).transformDirection(m); n.setXYZ(i, v.x, v.y, v.z); } return [k, g]; });
}
export const POSES = {
  stand: { neck: [0.05, 0.22, 0], shoulderL: [-0.12, 0, 0.10], shoulderR: [0.06, 0, -0.10], elbowL: [-0.32, 0, 0], elbowR: [-0.20, 0, 0], hipL: [-0.05, 0.05, 0.03], hipR: [0.03, -0.05, -0.03], kneeL: [0.07, 0, 0], kneeR: [0.02, 0, 0] },
  sit: { waist: [-0.13, 0.10, 0.05], neck: [0.62, 0.25, 0.12], shoulderL: [0.10, 0, 0.24], shoulderR: [-0.25, 0, -0.16], elbowL: [-0.30, 0.2, 0], elbowR: [-0.62, 0, 0.2], hipL: [-1.70, 0.22, 0], hipR: [-1.88, -0.20, 0], kneeL: [0.38, 0, 0], kneeR: [0.74, 0, 0], ankleL: [0.30, 0, 0.1], ankleR: [0.16, 0, 0] },
  fallen: { waist: [0.22, 0.2, 0], neck: [0.25, 0.5, 0], shoulderL: [-1.2, 0, 0.5], shoulderR: [-0.5, 0, -0.2], elbowL: [-0.8, 0, 0], elbowR: [-0.9, 0, 0], hipL: [-0.75, 0, 0.1], hipR: [-0.15, 0, -0.08], kneeL: [1.1, 0, 0], kneeR: [0.35, 0, 0], ankleL: [0.4, 0, 0], ankleR: [0.5, 0, 0] },
};
// The little scanner in a gloved hand, low and right. It hangs from the camera, drawn small and close so it never goes through a wall.
export function makeHand(S) {
  const fill = new THREE.Color(0), g = new THREE.Group(), K = 0.36, in_ = build('grip', { dev: paint(S, { color: 0x34383a, rough: 0.46, metal: 0.1, tex: 0.25, bump: 0.25, size: 0.12, wear: 0.35, env: 0.9, fill }), lens: new THREE.MeshBasicMaterial({ color: 0xffe2b4 }), glove: paint(S, { color: 0x75634f, rough: 0.82, grain: S.cloth, tex: 0.6, bump: 0.8, size: 0.06, wear: 0.12, env: 0.8, fill, deco:/* glsl */`
    if(uAtrium.w>.5){
      vec2 uv=vec2(vOP.x*1.3+vOP.z*.62,vOP.y+vOP.z*.83);
      float grain=texture2D(uNoise,uv*11.).r;
      float weave=sin(uv.x*2840.)*sin(uv.y*3070.);
      float stripe=sin((vOP.z+.14*vOP.x)*313.+.4*sin(vOP.y*197.));
      float rib=smoothstep(.72,.99,stripe);
      float seam=smoothstep(.54,.91,abs(on.y))*(.4+.6*grain);
      float pads=smoothstep(.54,.96,grain+.24*abs(on.z));
      diffuseColor.rgb*=mix(vec3(.26,.32,.39),vec3(.87,.86,.81),seam);
      diffuseColor.rgb*=.91+.13*weave+.18*grain-.31*rib;
      diffuseColor.rgb+=pads*vec3(.034,.024,.014);
      dn+=.13*vec3(rib,weave,grain-.5);
      gRough=mix(.81,.43,pads);
    }` }), sleeve: paint(S, { color: 0x8d8674, rough: 0.95, grain: S.cloth, tex: 0.7, bump: 0.9, size: 0.09, env: 0.8, fill }) }, { cast: false });
  const c = document.createElement('canvas'); c.width = 160; c.height = 192; const q = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.PlaneGeometry(0.0425, 0.0515), new THREE.MeshBasicMaterial({ map: t, color: 0xb8c4b8 })); face.rotation.x = -Math.PI / 2; face.position.set(0, 0.01165, -0.010); in_.add(face); in_.position.set(0.150, -0.128, -0.37); in_.rotation.set(0.62, 0.20, 0.05, 'YXZ'); in_.traverse(o => { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; }); const hold = new THREE.Group(); hold.add(in_); g.add(hold); g.scale.setScalar(K); g.visible = false;
  // Clipped alloy rails, rubber bumper ribs and two recessed latch studs.
  // Batch the trim so the close-up has a fixed draw cost.
  const trim=new THREE.Group();
  function batch(geometry,material,parts){
    const inst=new THREE.InstancedMesh(geometry,material,parts.length);
    parts.forEach(([x,y,z,w,h,d],i)=>inst.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
    trim.add(inst);
  }
  const rubber=[],alloy=[],insert=[],studs=[];
  for(const sign of [-1,1]){
    alloy.push([.022*sign,.0118,-.01,.0012,.0014,.054]);
    alloy.push([0,.0118,-.01+.0264*sign,.044,.0014,.0011]);
    for(const z of [-.039,.02])studs.push([.019*sign,.0121,z,.0018,.0014,.0018]);
    for(let i=0;i<5;i++)rubber.push([.027*sign,.002,-.049-.006*i,.005,.021,.0034]);
    insert.push([.010*sign,.0141,.029,.006,.0006,.001]);
  }
  for(let i=0;i<5;i++)rubber.push([0,.019,-.052-.006*i,.033,.004,.0028]);
  insert.push([0,.013,-.042,.026,.002,.0016],[0,.0141,.045,.02,.0009,.0015]);
  const unit=new THREE.BoxGeometry(1,1,1);
  batch(unit,new THREE.MeshStandardMaterial({color:0x191f21,roughness:.7}),rubber);
  const steel=new THREE.MeshStandardMaterial({color:0x91a4ab,roughness:.32,metalness:.59,emissive:0x11202b});
  batch(unit,steel,alloy);
  batch(new THREE.CylinderGeometry(1,1,1,8),steel,studs);
  batch(unit,new THREE.MeshBasicMaterial({color:0xe69641}),insert);
  in_.add(trim);
  c.width=320;c.height=384;t.anisotropy=4;
  let motion=0,previous=0,wrist=0, last = '', hist = [], ly = 0, lp = 0, sx = 0, sy = 0;
  const show=(d,phase,progress)=>{
    const s=d>20?'--.--':d.toFixed(2), scan=Math.round(progress*14);
    const key=s+'|'+phase+'|'+scan;
    if(key===last)return;
    last=key;
    trim.visible=phase!==0;
    face.material.color.setHex(phase?0xffffff:0xb8c4b8);
    hist.push(d>20?.05:Math.min(1,1.2/(.4+d)));
    if(hist.length>14)hist.shift();
    q.setTransform(2,0,0,2,0,0);
    const bg=q.createLinearGradient(0,0,150,192);
    bg.addColorStop(0,'#1c383e');bg.addColorStop(1,'#020a10');
    q.fillStyle=bg;q.fillRect(0,0,160,192);
    function label(str,x,y,px,ink){
      q.fillStyle=ink;q.font='bold '+px+'px "Segoe UI", Arial, sans-serif';q.fillText(str,x,y);
    }
    const ink=phase===3?'#ffc980':'#7ef6ef';
    label(['PROX','SCAN','LOCK','LAMP','LIT'][phase],10,34,25,ink);
    for(let i=0;i<3;i++)q.fillRect(117+i*10,31-i*5,6,6+i*5);
    label(s,9,92,42,'#e8ffff');label('m',124,92,24,ink);
    q.fillStyle='#538289';q.fillRect(10,109,140,1.5);
    const length=phase===2?14:phase===1&&scan?scan:Math.round(14*Math.max(0,1-d/16));
    if(phase){
      label(phase<=2?'DRIVER':phase===3?'WEST':'ONLINE',10,143,20,ink);
      for(let i=0;i<14;i++){
        q.fillStyle=i<length?ink:'#20404c';q.fillRect(10+i*10,155,7,21);
      }
    }else{
      q.fillStyle=ink;hist.forEach((v,i)=>q.fillRect(12+i*10,170-v*46,6,5+v*46));
    }
    t.needsUpdate=true;
  };
  return { g, fill, lens: new THREE.Vector3(0.13, -0.05, -0.45).multiplyScalar(K), tick(dt, up, { yaw, pitch, walked, k, aspect, dist, phase=0, progress=0 }) { g.visible = up > 0.02; if (!g.visible) return; const f = Math.min(1, dt * 9); sx += (Math.max(-0.05, Math.min(0.05, (yaw - ly) * 0.35)) - sx) * f; sy += (Math.max(-0.04, Math.min(0.04, (pitch - lp) * -0.35)) - sy) * f; ly = yaw; lp = pitch; const e = (1 - up) * (1 - up), nar = Math.min(1, aspect / 1.25);
    hold.position.set(sx + Math.sin(walked * 2.15) * k * 0.35 - 0.15 * (1 - nar) * 0.9, sy - Math.abs(Math.cos(walked * 2.15)) * k * 0.4 - e * 0.30, 0); hold.rotation.set(-e * 0.6, 0, sx * 0.8); // The scanner rocks at lock and dips out of the way while handling the part.
    if(phase!==previous){motion=0;previous=phase;}
    motion+=dt;
    const kick=phase>=2?Math.sin(Math.PI*Math.min(1,motion/(phase===2?.35:.78))):0;
    wrist=THREE.MathUtils.damp(wrist,kick*(phase===2?.23:1),18,dt);
    if(phase){
      hold.position.y-=wrist*.076;
      hold.position.x+=wrist*.029;
      hold.rotation.z-=.21*wrist;
      hold.rotation.x+=.145*wrist;
    }
    show(dist,phase,progress); } };
}

// What was painted on the capsule, and what the way down did to it. Plates, rivets, the orange band, soot climbing from the shield.
export const LANDER_SKIN = /* glsl */`{
  float az = atan(vOP.z, vOP.x), R = length(vOP.xz), y = vOP.y, th = 2.15 - (y - .95) * .4364; float outer = smoothstep(-.03, -.015, R - th) * step(.93, y) * step(y, 3.62) * step(R, th + .05); float hx = smoothstep(.80, .84, abs(vOP.z) + step(vOP.x, .4) * 2.);
  float band = y < 1.36 ? 0. : y < 2.24 ? 1. : y < 3.12 ? 2. : 3., nb = band < .5 ? 12. : band < 1.5 ? 10. : band < 2.5 ? 9. : 6., s = az / 6.2832 * nb + band * .37; float cell = floor(s); float dv = (abs(fract(s) - .5) - .5) * -6.2832 / nb * th, dh = min(abs(y - 2.24), 9.); float px = max(length(fwidth(vOP)), .0004);
  float sv = 1. - smoothstep(.0035, .0035 + px * 1.3, dv), sh1 = 1. - smoothstep(.0035, .0035 + px * 1.3, dh); float seam = max(sv, sh1) * outer * hx * min(1., .009 / px);
  // rivets, a hand's breadth apart, either side of a seam
  float rv = 0.; if (px < .012) { vec2 a = vec2(dv - .035, (fract(y / .085) - .5) * .085), b = vec2(dh - .035, (fract(az * th / .085) - .5) * .085); float d = min(length(a), length(b)); rv = (1. - smoothstep(.0055, .0055 + px, d)) * outer * hx; dn += on * 0. ; gRough = mix(gRough, .45, rv); }
  float hs = fract(sin(cell * 12.9 + band * 78.2) * 43758.5); diffuseColor.rgb *= mix(1., .90 + .16 * hs, outer);
  // the band rises toward the hatch
  float c0 = 2.52 + .10 * cos(az), od = abs(y - c0 + .55 * smoothstep(1.2, 2.6, abs(az))) - .10; float org = (1. - smoothstep(0., px * 1.3, od)) * outer * step(.8, abs(az)); org = max(org, (1. - smoothstep(0., px * 1.3, abs(y - 1.255) - .035)) * outer * step(.52, abs(az)) * step(abs(az), 1.35)); org *= 1. - .85 * smoothstep(.60, .66, m2.r * .6 + m1.g * .42);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .17, .035) * (.8 + .4 * gl), org);
  // heat
  float up = texture2D(uNoise, vec2(az * 1.9, y * .10)).r * .6 + texture2D(uNoise, vec2(az * 5.3, y * .23 + .4)).g * .4; float soot = smoothstep(1.50, .80, y - (up - .45) * 2.0) * .66 + smoothstep(.62, .80, up + .12 * m1.b) * .28 * smoothstep(3.6, 1.6, y); soot *= step(R, th + .10) * step(y, 3.72) * smoothstep(-.050, -.030, R - th); soot = max(soot, smoothstep(1.02, .93, y) * .90 * step(-.12, R - th));
  float tan1 = soot * (1. - soot) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.052, .044, .038), soot * .92) + vec3(.10, .045, .012) * tan1 * .55; gRough = mix(gRough, .88, soot);
  // rust weeps from under the rivets and the window frames
  float weep = smoothstep(.52, .74, texture2D(uNoise, vec2(az * 9., y * .16 + .7)).b) * smoothstep(.35, .75, m1.a); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .44, .30), weep * outer * .55);
  diffuseColor.rgb *= 1. - .80 * seam; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .19, .18), rv * .7);
  vec3 tv = vec3(-sin(az), 0., cos(az)); dn += tv * sin(clamp(dv / .012, -1., 1.) * 3.14) * sv * outer * hx * 1.2; }`;

// Moulded panels in orbit: seams, rivets, a fine weave, taped mends, and two centuries of hands. Metres of the ship's own plan.
export const SHIP_SKIN = /* glsl */`{
  vec3 a = abs(on); float px = max(length(fwidth(vOP)), .0003); bool roof = a.y > .62; vec2 q = roof ? vOP.xz : (a.x > a.z ? vOP.zy : vOP.xy); float cw = roof ? 1.30 : 1.08; vec2 g = vec2(q.x / cw + .23, 0.); float col = floor(g.x), dv = (.5 - abs(fract(g.x) - .5)) * cw, row = roof ? floor(q.y / 1.5) : (q.y < .98 ? 0. : q.y < 2.02 ? 1. : 2.), dh = roof ? (.5 - abs(fract(q.y / 1.5) - .5)) * 1.5 : min(abs(q.y - .98), abs(q.y - 2.02));
  float h = fract(sin(dot(vec3(col, row, floor(a.x * 1.9) + floor(a.z * 1.9) * 2.), vec3(12.99, 78.2, 37.7))) * 43758.5); float w = .0013, seam = max(1. - smoothstep(w, w + px * 1.2, dv), 1. - smoothstep(w, w + px * 1.2, dh)) * min(1., .0036 / px);
  float am = max(a.x, max(a.y, a.z)), flat_ = smoothstep(.965, .992, am), bent = smoothstep(.80, .90, am); seam *= bent; diffuseColor.rgb *= .95 + .09 * h; dn += (a.x > a.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.)) * 0.;
  if (px < .004) dn += vec3(0., 1., 0.) * sin(q.y * 6.2832 / .011) * .10 * (1. - smoothstep(.0012, .004, px)) * step(.35, h) * (roof ? 0. : 1.);
  float rv = 0.; if (px < .009) { vec2 b = vec2(dv - .030, (fract(q.y / .26) - .5) * .26), c = vec2(dh - .030, (fract(q.x / .26) - .5) * .26); float d = min(length(b), length(c)); rv = (1. - smoothstep(.0050, .0050 + px, d)) * bent; diffuseColor.rgb *= 1. - .35 * bent * (1. - smoothstep(.0050, .0085 + px, d)); gRough = mix(gRough, .3, rv); }
  // a vent here and there, and mends in old tape
  vec2 vc = vec2(fract(g.x) - .5, 0.) * cw; float vy = roof ? 9. : q.y - (row < .5 ? .52 : row < 1.5 ? 1.62 : 2.32); float vh = fract(h * 57.3); if (vh > .74 && row < 1.5 && flat_ > .5) { vec2 e = abs(vec2(vc.x, vy)) - vec2(.12, .055); float d = max(e.x, e.y); float in_ = 1. - smoothstep(0., px, d), sl = smoothstep(.30, .42, abs(fract(vy / .020) - .5)); diffuseColor.rgb *= 1. - in_ * (.30 + .60 * (1. - sl)); diffuseColor.rgb *= 1. - .5 * (1. - smoothstep(.0, .004 + px, abs(d))); }
  vec2 tp = q + (vec2(fract(h * 91.7), fract(h * 33.1)) - .5) * .5; vec2 tl = vec2(vc.x + (fract(h * 91.7) - .5) * .7, vy + (fract(h * 33.1) - .5) * .5); float te = max(abs(tl.x + tl.y * .06) - .10 - .12 * fract(h * 7.7), abs(tl.y - tl.x * .05) - .035 - .06 * fract(h * 17.)) + (m2.g - .5) * .016; float tape = (1. - smoothstep(0., px * 1.5, te)) * step(.62, fract(h * 23.9)) * (roof ? 0. : 1.) * flat_; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .29, .13) * (.75 + .5 * m2.r), tape * .75); gRough = mix(gRough, .7, tape);
  float low = exp(-max(vOP.y, 0.) * 2.6), big = texture2D(uNoise, q * .11 + h * .7).g, smear = smoothstep(.42, .78, big * .75 + m2.r * .25 + low * .12); diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .81, .73), smear * .8 + low * .5); float run = smoothstep(.60, .86, texture2D(uNoise, vec2(q.x * 1.7, q.y * .05)).b) * (roof ? 0. : 1.); diffuseColor.rgb *= 1. - .10 * run; diffuseColor.rgb *= 1. - (.16 * exp(-dv * 42.) * m2.r + .16 * exp(-dh * 42.) * m1.g) * bent;
  float scr = smoothstep(.80, .84, texture2D(uNoise, vec2(q.x * .35 + q.y * .06, q.y * 3.1)).r) * smoothstep(.55, .75, m2.g) * (1. - smoothstep(.004, .02, px)); diffuseColor.rgb *= 1. + .12 * scr;
  diffuseColor.rgb *= 1. - .70 * seam; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26, .24, .21), rv * .8); gRough = mix(gRough, gRough * .75, m1.r); }`;

// The outside of the same ship: quilted blankets and plates round a long can, bleached and pitted.
export const HULL_SKIN = /* glsl */`{
  float px = max(length(fwidth(vOP)), .0004), an = atan(vOP.y, vOP.x), rr = length(vOP.xy), s = -vOP.z; if (rr < 2.7) { vec2 g = vec2(an / .5235988, s / 3.05), c = floor(g), f = .5 - abs(fract(g) - .5); float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); float d = min(f.x * .5235988 * rr, f.y * 3.05), seam = (1. - smoothstep(.010, .010 + px, d)) * min(1., .02 / px);
  vec2 q = fract(g * vec2(3., 6.)) - .5; float qd = .5 - max(abs(q.x), abs(q.y)); diffuseColor.rgb *= mix(vec3(.80, .78, .74), vec3(1.06), h); if (h > .82) diffuseColor.rgb *= vec3(.55, .54, .53); else if (h > .70) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .27, .09), .75); gRough = .35; }
  diffuseColor.rgb *= 1. - .16 * (1. - smoothstep(.0, .05 + px * 3., qd)); diffuseColor.rgb *= 1. - .75 * seam; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .17, .04), step(abs(s - 14.3), .0) ); }
  diffuseColor.rgb *= .82 + .36 * m2.r; }`;

// The deck: steel plates, their joints and bolts, and the dark that gathers under the beds. Same plan metres.
export const DECK_SKIN = pods => /* glsl */`{ vec2 q = vec2(vOP.x, -vOP.z); float px = max(length(fwidth(q)), .0004); vec2 sz = vec2(1.24, .92), g = q / sz + vec2(.13, .27), c = floor(g), f = (.5 - abs(fract(g) - .5)) * sz; float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5), d = min(f.x, f.y); diffuseColor.rgb *= .84 + .30 * h; float seam = (1. - smoothstep(.003, .003 + px, d)) * min(1., .007 / px); diffuseColor.rgb *= 1. - .8 * seam;
  vec2 b = f - .045; float bd = length(b); diffuseColor.rgb *= 1. - .45 * (1. - smoothstep(.009, .009 + px, bd)) * step(px, .02); float worn = smoothstep(.45, .75, texture2D(uNoise, q * .17).r); diffuseColor.rgb *= mix(.82, 1.12, worn); gRough = mix(gRough * 1.25, gRough * .72, worn); float dst = smoothstep(.55, .8, texture2D(uNoise, q * .6).b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .115, .095), dst * .28);
  float ao = 1.; ${pods.map(p => `{ vec2 e = abs(q - vec2(${p.x.toFixed(3)}, ${p.y.toFixed(3)})) - vec2(.52, 1.10); ao = min(ao, smoothstep(-.10, .42, length(max(e, 0.)) + min(max(e.x, e.y), 0.))); }`).join(' ')} diffuseColor.rgb *= mix(.22, 1., ao); gRough = mix(1., gRough, ao); }`;
