import {makeAtmosphere} from './atmosphere.js';
import {arrive,advanceEvening,darkening,torchHint} from './evening.js';
import { makeHydro } from './hydro-scene.js';
import { freshHydro, beats, sites } from './hydro.js';
import * as THREE from 'three';
import { makeShade } from './shade.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeSurfaces } from './textures.js';
import { quality } from './quality.js';
import { shared, SHEET } from './materials.js';
import { LM, IMG } from './assets.js';
import { makeSky, MOODS, cloneMood, lerpMood } from './sky.js';
import { makeWorld } from './world.js';
import { Player, Solids, EYE } from './player.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeUI } from './ui.js';
import { makeStory } from './story.js';
import * as R from './rules.js';
import { makeHand } from './models.js';
import { makeFeel } from './feel.js';
import { makeCoach } from './coach.js';
import { AT, zoneAt, ROOMS } from './layout.js';
import * as CO from './coast.js';
import * as SH from './ship.js';
import { TITLE, SAVE_KEY, OPT_KEY } from './names.js';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: play on without saves */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* same */ } } };
const calmOS = matchMedia('(prefers-reduced-motion: reduce)').matches;
const opts = { eveningBrightness:1, fov: 70, sens: 1, volume: 0.8, music: 0.55, quality: quality(), bob: !calmOS, calm: calmOS, invert: false, rumble: true, tips: true, learned: [], hud: false, text: 1, ...JSON.parse(store.get(OPT_KEY) || '{}') }; opts.quality = quality();
document.querySelector('#title h1').textContent = TITLE;

const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(opts.fov, 1, 0.06, 40000); camera.rotation.order = 'YXZ'; scene.add(camera); scene.fog = new THREE.FogExp2(0x888888, 0.002);
// The regular lightmaps only use RGB. Keep the ray-traced maps in
// spare alpha so the full material stays within 16 WebGL texture units.
for(const year of [2060,2280]){
  const img=IMG['trace'+year], w=img.width, h=img.height;
  const {w:stride,h:height,out}=LM[year];
  if(2*w>stride || h>height) throw Error('Light map atlas is too small');
  const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0);
  const bytes=g.getImageData(0,0,w,h).data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x),o=4*(y*stride+x)+3;
    out[0][o]=bytes[i]; out[0][o+4*w]=bytes[i+1]; out[1][o]=bytes[i+2];
  }
  img.close();
}
const S = makeSurfaces(); shared.uNoise.value = S.noise; shared.uMossC.value = S.moss.map; shared.uMossN.value = S.moss.normal; shared.uLitC.value = S.litter.map;
const sky = makeSky(S, opts.quality === 'low' ? { mapW: 1024, steps: 12 } : {}); scene.add(sky.far); shared.uSky.value = sky.rt.texture; const shoreMap = ground => { const N = 256, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[(j * N + i) * 4] = Math.max(0, Math.min(255, (ground(-40 + (i + 0.5) / N * 720, -470 + (j + 0.5) / N * 800) + 90) / 40 * 255)); const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; sky.u.uShore.value = t; };
const W = makeWorld(scene, S), solids = Object.assign(new Solids(W.solids), { land: CO }), player = new Player(solids), audio = makeAudio(opts), ui = makeUI(opts, audio), input = makeInput(canvas, opts); shoreMap(W.ground);

// ---------------------------------------------------------------- lights
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(opts.quality === 'low' ? 1024 : 4096); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = opts.quality === 'low' ? 1 : 2.6; scene.add(sun, sun.target); sun.target.position.copy(W.V(4, 9, 1));
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
const lamp = new THREE.SpotLight(0xfff0d8, 0, 32, 0.88, 1, 1.05); lamp.position.set(0.18, -0.16, 0.1); lamp.target.position.set(0, -0.05, -4); camera.add(lamp, lamp.target); if (opts.quality !== 'low') { lamp.castShadow = true; lamp.shadow.mapSize.setScalar(opts.quality === 'max' ? 2048 : 1024); lamp.shadow.camera.near = 0.12; lamp.shadow.camera.far = 24; lamp.shadow.bias = -0.0012; lamp.shadow.normalBias = 0.02; lamp.shadow.radius = 4; lamp.shadow.intensity = 0.93; } sun.shadow.autoUpdate = lamp.shadow.autoUpdate = false; sun.shadow.needsUpdate = lamp.shadow.needsUpdate = true; const hand = makeHand(S); camera.add(hand.g); let lampWant = null, lampK = 0, handK = 0, boltK = 0, lampN = 1;
const pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.userData = { e: null, k: 0 }; scene.add(l); return l; });
function lightPool(dt, zone) {
  const cp = camera.position, vis = g => W.groups[g].visible, L = [];
  for (const e of W.emitters) { if (!e.live || !vis(e.g) || e.circ.out < 0.02) continue; const d = e.p.distanceToSquared(cp); if (d > (e.r + 26) ** 2 || Math.abs(e.p.y - cp.y) > 12) continue; e.score = e.I * e.circ.out / (d + 9); L.push(e); }
  L.sort((a, b) => b.score - a.score); const want = new Set(L.slice(0, pool.length)); for (const l of pool) if (l.userData.e && want.has(l.userData.e)) want.delete(l.userData.e); else l.userData.drop = true;
  for (const l of pool) { const u = l.userData; if (u.e && !u.drop) u.k = Math.min(1, u.k + dt * 3); else { u.k -= dt * 5; if (u.k <= 0 || !u.e) { const n = want.values().next().value; if (n) want.delete(n); u.e = n || null; u.k = 0; if (n) { l.position.copy(n.p); l.color.copy(n.c); l.distance = n.r; } } } u.drop = false; if (u.e) l.position.copy(u.e.p); l.intensity = u.e ? u.e.I * u.e.circ.out * u.k : 0; }
}

// ---------------------------------------------------------------- baked light
// art/bake.py worked out how each kind of light spreads through each century's building; here it is only coloured and mixed.
const sheets = {}, fits = LM.key.faces === SHEET.faces.length && LM.key.used === SHEET.used; if (!fits) console.warn('light sheets are for another building', LM.key, SHEET.faces.length, SHEET.used);
for (const e of [2060, 2280]) sheets[e] = LM[e].out.map(d => { const t = new THREE.DataTexture(d, LM[e].w, LM[e].h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
const LAMPS = { 2060: [['public', 'exhibits', 'tech', 'emergency'], ['tech', 'printer', '', ''], ['core', 'fl0', 'fl2', 'fl3'], ['tech', '', '', 'emergency'], ['public', 'lander', 'pool', ''], ['shipE', 'shipW', 'shipP', 'podL']], 2280: [['fl3', 'lamp', 'office', ''], ['tech', 'printer', '', ''], ['fl0', 'fl1', 'fl2', 'fl3'], ['tech', '', '', ''], ['public', 'lander', 'pool', ''], ['shipE', 'shipW', 'shipP', 'podL']] };
const TINT = { public: [1, 0.66, 0.38], fl3: [1, 0.66, 0.38], exhibits: [1, 0.52, 0.20], lamp: [1, 0.51, 0.16], tech: [1.02, 0.86, 0.68], office: [1, 0.72, 0.47], emergency: [1, 0.045, 0.02], printer: [0.37, 1, 0.78], core: [0.80, 0.87, 1], fl0: [1, 0.68, 0.40], fl1: [1, 0.68, 0.40], fl2: [1, 0.70, 0.42], lander: [1, 0.55, 0.22], pool: [0.21, 0.39, 1], shipE: [1, 0.55, 0.25], shipW: [0.80, 0.87, 1], shipP: [0.45, 1, 0.85], podL: [1, 0.66, 0.35] };
const skyIn = new THREE.Color(), sunIn = new THREE.Color();
function lightSheets() {
  const era = G.state.era, t = sheets[era], L = shared.uLit.value; shared.uLMOn.value = fits ? 1 : 0; shared.uLMA.value = t[0]; shared.uLMB.value = t[1];
  skyIn.copy(mood.sky).multiplyScalar(mood.hemiI * (era === 2280 ? 3.9 + 2.2 * (1 - mood.rain) : 2.1) + sky.u.uFlash.value * 2.2); sunIn.copy(mood.key).multiplyScalar(mood.keyI * 1.0);
  for (let z = 0; z < 6; z++) { L[z * 6].copy(skyIn); L[z * 6 + 1].copy(sunIn); for (let k = 0; k < 4; k++) { const c = LAMPS[era][z][k], q = c && W.circuits[c], o = q ? q.out ?? q.level : 0; if (o) L[z * 6 + 2 + k].setRGB(...TINT[c]).multiplyScalar(o); else L[z * 6 + 2 + k].setRGB(0, 0, 0); } }
}

// ---------------------------------------------------------------- mood
const mood = cloneMood(MOODS.arrive); let moodA = null, moodB = MOODS.arrive, moodT = 1, moodD = 1, envT = 0, shadowDirty = true, picA = 'arrive', picB = 'arrive';
// Reconstruct from the surface save on landing or Continue. No interaction
// selects a different time of day. Limit shadow and environment rebuilds.
const night=cloneMood(MOODS.eve2280);
for(const [k,c] of Object.entries({zen:0x0d152f,mid:0x202c48,hor:0x455475,
  lit:0x465575,dark:0x131f35,sunC:0x16213b,sky:0x879fc1,gnd:0x383e55,key:0x7787bb,haze:0x2d3e53}))night[k].setHex(c);
Object.assign(night,{elev:-9,keyI:0,hemiI:.46,stars:1,exp:1.04});
let skySecond=-1,eveningSave=0;
function eveningSky(e,force=false){
  const sec=Math.floor(e.elapsed);
  if(!force&&skySecond===sec)return;
  skySecond=sec;
  const k=darkening({elapsed:sec});
  picA=picB='eve2280';moodT=1;G.moodName='eve2280';
  lerpMood(mood,MOODS.eve2280,night,k);
  mood.elev=3.8-12.8*k;
  mood.keyI=2.9*Math.max(0,1-k*2.9);
  applyMood();
  sky.u.uPG.value*=1-.965*k;
  sky.u.uRuin.value=1;sky.u.uFire.value=0;
  sky.u.uPow.value.fill(0);
  if(!force&&sec%30===0)G.envDirty=true;
}
function toggleTorch(){
  const e=G.state.hydro?.evening;
  if(e){
    if(!e.fieldWh){ui.toast('Field battery empty. Return to the capsule.');return}
    e.torch=!e.torch;lampWant=e.torch;G.save();
    ui.toast(e.torch?'Torch on':'Torch off');
  }else lampWant=!(lampK>.5);
  audio.play('tick');
}
$('touchTorch').onclick=()=>{if(playing&&G.state.hydro?.evening)toggleTorch()};
function setMood(to, secs = 0, from) { picA = from || (moodT > 0.5 ? picB : picA); picB = to; if (from) lerpMood(mood, MOODS[from], MOODS[from], 0); moodA = cloneMood(mood); moodB = MOODS[to]; moodT = 0; moodD = secs; G.moodName = to; if (!secs) { lerpMood(mood, moodB, moodB, 0); moodT = 1; moodA = null; } applyMood(); }
const keyDir = new THREE.Vector3(), shafts = []; W.groups.L1.traverse(q => { if (q.userData.shaft) shafts.push(q); });
function applyMood() { sky.apply(mood); sky.show(picA, picB, moodT * moodT * (3 - 2 * moodT)); if(G.state.hydro){ sky.u.uPG.value*=.63;sky.u.sunC.value.copy(mood.sunC).multiplyScalar(.62) } const e = Math.max(mood.elev, 6) + mood.aur * 34; const a = e * Math.PI / 180, az = Math.atan2(-sky.sunDir.z, sky.sunDir.x) + mood.aur * 0.5; keyDir.set(Math.cos(a) * Math.cos(az), Math.sin(a), -Math.cos(a) * Math.sin(az)); if (G.moodName === 'orbit') keyDir.set(SH.SUN[0], SH.SUN[2], -SH.SUN[1]); sun.position.copy(sun.target.position).addScaledVector(keyDir, 80); sun.color.copy(mood.key); hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.gnd); shadowDirty = true; for (const q of shafts) q.rotation.z = Math.PI / 2 - Math.max(0.35, a); W.shaftMat.color.copy(mood.key); W.shaftMat.opacity = 0.075 * Math.min(1, mood.elev / 8); }
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); { const d = sky.far.children[0]; const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), d.material); envScene.add(m); const f = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: 0x2a2724 })); f.rotation.x = -Math.PI / 2; f.position.y = -4; f.renderOrder = 5; envScene.add(f); }
let cabin = null; const shipEnv = () => { if (cabin) return cabin; cabin = new THREE.Scene(); const add = (c, k, x, y, z, w, h, d, side) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: side || THREE.FrontSide })); o.position.set(x, y, z); cabin.add(o); }; add('#6b5138', 0.42, 0, 0, 0, 12, 3.4, 6, THREE.BackSide); add('#2c2a28', 0.5, 0, -1.65, 0, 12, 0.05, 6);
  for (const [x, z] of [[-3.4, 2.9], [3.2, 2.9], [0.4, -2.9], [-5.9, 0.4]]) add('#ffa850', 16, x, 0.75, z, 0.22, 0.42, 0.22); for (const x of [-3, 1.5]) add('#fff1dc', 4.5, x, 1.66, 0.3, 1.5, 0.04, 0.16); for (let i = 0; i < 6; i++) add('#ffb060', 7, -4.4 + i * 1.7, -1.6, i % 2 ? 1.5 : -1.5, 0.16, 0.04, 0.05); add('#3a63a8', 1.1, 5.95, 0.1, 0, 0.05, 1.1, 2.2); return cabin; };
let env = null; function bakeEnv() { sky.update(renderer, time, true); const e = pmrem.fromScene(orbit() ? shipEnv() : envScene, 0.02, 0.1, 100); env?.dispose(); env = e; scene.environment = e.texture; }

// ---------------------------------------------------------------- planar mirror for the polished (and later flooded) floor
const mirrorRT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), mCam = new THREE.PerspectiveCamera(); const noMirror = new THREE.DataTexture(new Uint8Array(4), 1, 1); noMirror.needsUpdate = true; shared.uMirror.value = noMirror;
function renderMirror() {
  const on = opts.quality !== 'low' && W.groups.L1.visible && (G.state.hydro?player.z===0:player.y > -0.5) && !story.fly && camera.position.y > 0.2 && camera.position.y < 9; shared.uMirrorOn.value = 0; shared.uMirror.value = noMirror; if (!on) return;
  // reflect the camera in y = 0, then flip the image so the floor can read it by screen position
  mCam.position.set(camera.position.x, -camera.position.y, camera.position.z); mCam.rotation.order = 'YXZ'; mCam.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z); mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0).applyMatrix4(mCam.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = mCam.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - 0.003; e[14] = c.w;
  const fl = W.mats['atrium/floor'], vis = []; for (const g of ['B1', 'B2', 'stairA', 'stairB', 'lift']) { vis.push([W.groups[g], W.groups[g].visible]); W.groups[g].visible = false; } for (const o of [W.dust, hand.g, ...W.blades]) { vis.push([o, o.visible]); o.visible = false; } const ld = lamp.intensity; lamp.intensity = 0;
  shared.uAOOn.value = 0; renderer.setRenderTarget(mirrorRT); renderer.clear(); wallsFirst(mCam); const ac = renderer.autoClear; renderer.autoClear = false; shared.uCheap.value = 1; renderer.render(scene, mCam); shared.uCheap.value = 0; renderer.autoClear = ac; renderer.setRenderTarget(null); for (const [g, v] of vis) g.visible = v; lamp.intensity = ld; shared.uMirror.value = mirrorRT.texture; shared.uMirrorOn.value = 1;
}

// ---------------------------------------------------------------- picture
const shade = opts.quality === 'low' || Q.has('noshade') ? null : makeShade(renderer, scene);
// Walls first, as bare depth, so the costly shading is only ever done for the surface you end up seeing.
const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
function wallsFirst(cam) { const bg = scene.background, fog = scene.fog; scene.overrideMaterial = depthOnly; scene.background = null; scene.fog = null; cam.layers.set(1); const a = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = a; scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; cam.layers.set(0); }
const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthTexture: shade ? new THREE.DepthTexture(8,8,THREE.UnsignedIntType) : null, samples: opts.quality === "low" ? 0 : +(Q.get("aa") || 4) })); const view = new RenderPass(scene, camera); comp.addPass(view); const weather = shade ? makeAtmosphere(scene, shared, sun, camera, opts, W) : null; if(weather) comp.addPass(weather.shader); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.20, 0.55, 1.15); bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('65504.0', '8.0').replace('float alpha = smoothstep(', 'vec2 eg = min( vUv, 1.0 - vUv ); float alpha = smoothstep( 0.0, 0.12, min( eg.x, eg.y ) ) * smoothstep('); /* one hot pixel may not light the room, and a glow fades before its source leaves the picture */ if (opts.quality !== 'low') comp.addPass(bloom); comp.addPass(new OutputPass());
view.clear = false; { const was = view.render; view.render = function (r, w, rd, ...z) { r.setRenderTarget(rd); r.clear(); wallsFirst(camera); was.call(this, r, w, rd, ...z); }; }
const grade = new ShaderPass({ uniforms: { hall:{value:0}, tDiffuse: { value: null }, t: { value: 0 }, era: { value: 0 }, asp: { value: 1 }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D tDiffuse; uniform float t, era, asp, hall; uniform vec3 sun, sunC; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
  if (sun.z > .004) { vec2 st = (sun.xy - vUv) / 22. * .82, p = vUv + st * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); float g = 0., w = 1.; for (int i = 0; i < 22; i++) { vec2 e = smoothstep(vec2(-.02), vec2(.06), p) * smoothstep(vec2(1.02), vec2(.94), p); vec3 q = texture2D(tDiffuse, clamp(p, 0., 1.)).rgb; g += smoothstep(.62, .98, dot(q, vec3(.35, .45, .2))) * w * e.x * e.y; w *= .955; p += st; }
    c += (1. - c) * sunC * g / 14. * sun.z; } vec2 q = (vUv - .5) * vec2(min(asp, 1.7) / 1.7, 1.); float l = dot(c, vec3(.3, .59, .11));
  c = mix(vec3(l), c, mix(.94, .96, era));
  // Amber highlights in 2060, neutral blacks and cool skylight in 2280.
  c *= mix(vec3(1.018, 1.025, .983), vec3(.986, 1.028, 1.055), era);
  c += (1. - smoothstep(.05,.46,l)) * vec3(.005,.010,.015); c = mix(c, c * mix(vec3(1.02, .985, .985), vec3(1.035, 1., .93), era), 1. - l); c = c * c * (3. - 2. * c) * .2 + c * .8; c *= 1. - smoothstep(.28, .82, length(q)) * .42; float n = fract(sin(dot(gl_FragCoord.xy + fract(t) * 91., vec2(12.9898, 78.233))) * 43758.5453) - .5; c += n * .007;
  vec3 baseColour=c;
  vec3 shadows = mix(vec3(.013,.023,.032),vec3(.006,.008,.013),era);
  c = clamp((c - .34)*1.145+.34+shadows,0.,1.);
  c = mix(c,vec3(dot(c,vec3(.25,.65,.1))),mix(-.12,.132,era));
  c *= mix(vec3(1.05,.99,.93),vec3(1.,1.,.992),era);
  vec3 prior=clamp((baseColour-.34)*1.09+.34+mix(vec3(.013,.023,.032),vec3(.007,.017,.024),era),0.,1.);
  prior=mix(prior,vec3(dot(prior,vec3(.25,.65,.1))),.06)*mix(vec3(1.02,1.,.965),vec3(.92,1.01,1.04),era);
  c=mix(prior,c,hall); gl_FragColor = vec4(c, 1.); }` }); comp.addPass(grade);
let W0 = 0, H0 = 0, res = 1, effectsScale=1; function resize(force) { const w = innerWidth, h = innerHeight; if (!force && w === W0 && h === H0) return; W0 = w; H0 = h; const dpr=Math.min(devicePixelRatio||1,Math.max(1,Math.sqrt((opts.quality==='max'?3686400:2073600)/(w*h))));
  const pr = Math.min(dpr, opts.quality === 'low' ? (matchMedia('(pointer: coarse)').matches ? 1.6 : 1) : opts.quality === 'max' ? 2 : 1.75) * (opts.quality === 'low' ? 0.75 : 1) * res; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); const scale = (opts.quality === 'max' ? .68 : .5)*effectsScale;
  weather?.setScale(effectsScale); mirrorRT.setSize(Math.ceil(w * pr * scale), Math.ceil(h * pr * scale)); renderer.getDrawingBufferSize(shared.uRes.value); shade?.setSize(shared.uRes.value.x, shared.uRes.value.y); grade.uniforms.asp.value = w / h; camera.aspect = w / h; camera.updateProjectionMatrix(); }

// ---------------------------------------------------------------- game
let time = 0, playing = false, zone = 'atrium', shakeK = 0, zoomK = 0, held = 0, locked = null, safe = [8, 7, 0, 0], safeT = 0, focus = null, cut = null, falling = 0, back = '';
// above ground: the top floor, and everywhere south of the building, where nothing is dug
const orbit = () => SH.aboard(player) && !story.scene?.sky, riding = () => !!story.scene?.sky;
const above = () => player.z > -5.6 || CO.south(player);
const G = { W, ui, audio, player, solids, sky, camera, opts, state: R.newState(), moodName: 'arrive', mood: (from, to, secs) => setMood(to, secs), shake: k => { if (!opts.calm) shakeK = Math.max(shakeK, k); },
  save() { if (G.state === stormRun) return; const s = G.state, z = s.hydro?hydro.zone():zoneAt(player.x, player.y, player.z); if (z !== 'lift' && z !== 'void') s.checkpoint = { x: player.x, y: player.y, z: player.z, yaw: player.yaw }; store.set(SAVE_KEY, R.serialise(s)); },
  askCommit() { const s = G.state, b = R.pendingBranch(s); $('cText').textContent = { WP: 'The closure panel is on the Workshop inlet. The Archive vent is open.', AR: 'The closure panel is on the Archive vent. The Workshop inlet is open.', NONE: 'The panel is still stowed. Continue with the essential kit secured?' }[b]; $('cBranch').textContent = { WP: 'Protect the Workshop', AR: 'Protect the Archive', NONE: 'Leave both open' }[b]; pause('commit'); },
  eraCut, endCard, keyName: () => KEY(), toSky() {
    if(G.state.returnRoute){
      G.podParent=W.groups.pod.parent;scene.add(W.groups.pod);
      W.root.visible=false;hydro.approach(true);
    }
    setMood(G.state.returnRoute?'eve2280':'dawn2280'); bakeEnv(); zone = 'coast'; cull(1); ambience(1); }, landing(skip) { ui.fade(1, 0.8); cut = { t: 16.2, n: 7, land: true, soft: !skip }; input.active = false; }, input, device: () => input.device, falling: () => falling > 0, recover(t) { if (!falling) { falling = 0.001; back = t; ui.fade(1, 0.35); } } };
const feel = G.feel = makeFeel({ opts, input, audio, player, camera, scene });
let stepCursor=0, stormRun=null, fan=true, storedWater=0, wheel=0, wheelAt=-1;
function updateFloor(dt) {
  const running=G.state.era===2280;
  if(!running) storedWater=0;
  else if(dt<=0) storedWater=mood.rain;
  else storedWater+=(mood.rain-storedWater)*(1-Math.exp(-dt*(mood.rain>storedWater?.88:.11)));
  if(!running||zone!=='atrium'||!player.cart||player.speed<.18||time-wheelAt<.14)return;
  wheelAt=time;
  const {x,y,yaw}=G.cart, dx=Math.sin(yaw)*.36,dy=Math.cos(yaw)*.36;
  for(const side of [-1,1]) {
    const row=shared.uTracks.value[wheel++%4];
    row.set(x-dx*side,-y-dy*side,time,Math.min(1,player.speed*.56));
  }
}
feel.splash=(t,strength,side)=>{
  if(G.state.era!==2280 || zone!=='atrium' || Math.abs(player.z)>.25)return;
  const p=shared.uWake.value[stepCursor++%5];
  p.set(player.x-.115*side*Math.sin(player.yaw), -player.y-.115*side*Math.cos(player.yaw), t, .6+.55*strength);
};
addEventListener('pagehide',()=>{
  if(playing&&!cut&&G.state.hydro?.evening)G.save();
});
const story = makeStory(G); G.story=story; W.G = G; const hydro = makeHydro(G, scene, begin, S, shared);
const coach = makeCoach({ opts, save: () => saveOpts(), ui, input });
const act = i => { coach.C.used++; if (holdOf(i)) coach.C.heldDone = true; $('toast').classList.remove('on'); i.act(); const d = $('dot'); d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit'); focus = null; };

const SHIP_AT = () => { const p = SH.P(...SH.STAND, 0); return { x: p[0], y: p[1], z: p[2], yaw: Math.PI / 2 }; };
function begin(state, at) {
  const evening=arrive(state);eveningSave=0;
  if(evening){lampK=evening.torch?1:0;handK=lampK}
  $('touchTorch').hidden=!evening;
  if(!evening)audio.bed('podFan',0,.1);
  audio.bed('raceWater',0,.1);
  if(G.podParent){G.podParent.add(W.groups.pod);G.podParent=null}
  hydro.approach(false);hydro.root.visible=!!state.hydro; W.root.visible=!state.hydro;player.S=state.hydro?hydro.collision:solids;
  sky.far.rotation.y=0;
  G.stormCart=state===stormRun && state.era===2280;
  if(state!==stormRun)fan=true;
  for(const w of shared.uTracks.value)w.set(0,0,-10,0);
  wheelAt=-1; storedWater=0;
  for(const w of shared.uWake.value) w.set(0,0,-10,0); G.state = state; W.person(null); W.setEra(state.era, state.branch, state); feel.settle(); G.wayT = 0; ui.way(null); story.enter(state); if(state.hydro){G.wayT=0;coach.hide()} setMood(state.era === 2060 ? (state.kit === 'staged' ? 'dusk' : 'arrive') : state.firstLight ? 'eve2280' : state.arrived ? 'day2280' : state.ship.done ? 'dawn2280' : 'orbit'); if(state.hydro?.step==='shelter')setMood('storm'); if(evening)eveningSky(evening,true); bakeEnv(); let c = at || state.checkpoint || { x: 8, y: 7, z: 0, yaw: 0 }; if (state.era === 2280 && !state.ship.done && !(state.ship.woke && SH.aboard(c))) c = SHIP_AT(); player.place(c.x, c.y, c.z, c.yaw || 0); safe = [c.x, c.y, c.z, c.yaw || 0]; lampWant = evening?.torch??null; focus = null; cut = null; locked = null; falling = 0; ui.card(''); $('toast').classList.remove('on'); $('still').style.opacity = 0; ui.fade(0, 1.4); resume(); }
function pause(id) { if(G.state.hydro?.evening)G.save(); if (ui.wristOn()) ui.wrist(false); ui.scope(null); ui.coach(null); playing = false; input.active = false; ui.show(id); if (document.pointerLockElement) document.exitPointerLock(); ui.prompt(null); $('hud').classList.toggle('dim', true); }
function resume() { if (ui.menu() === 'end') $('still').style.opacity = 0; ui.show(null); playing = true; input.active = true; input.flush(); $('hud').classList.remove('dim'); audio.start(); input.lock(); if (document.activeElement?.blur) document.activeElement.blur(); }
G.pause = pause; G.resume = resume;

// The signature cut: one camera, two centuries. The last frame of 2060 is held as a
// still and dissolved into the live 2280 view from the same anchor.
function eraCut() { if (ui.wristOn()) ui.wrist(false); ui.fade(1, 0.5); cut = { t: 0, n: 0 }; input.active = false; ui.clearLines(); audio.bed('alarm', 0, 0.3); }
addEventListener('pointerdown', () => { if (cut?.open && cut.t > 0.3) cut.fast = true; }); // any press
function cutTick(dt) {
  // the way in: a date, a door closing behind you, and the lights are still on. Use skips it.
  if (cut.open) { cut.t += dt * (cut.fast || (cut.fast = cut.t > 0.3 && (input.use || input.menu === 'ok')) ? 8 : 1); const at = (n, t, f) => { if (cut?.n === n && cut.t >= t) { cut.n++; f(); } }; at(0, 0.5, () => ui.card('2060', 'You built this robotics lab. Everyone else has gone home.')); at(1, 4.4, () => ui.card('')); at(2, 5.0, () => { audio.play('door'); ui.fade(0, 2.4); }); at(3, 5.5, () => { audio.play('clunk'); cut = null; input.active = true; input.flush(); }); return; }
  cut.t += dt; const step = (n, t, f) => { if (cut.n === n && cut.t >= t) { cut.n++; f(); } };
  step(0, 0.7, () => { const A = AT.matched; player.place(A[0], A[1], 0, 0); zone = 'atrium'; locked = [A[0], A[1], EYE]; cull(1); draw(0); const c = $('still'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); });
  step(1, 1.0, () => { const s = G.state; R.toFuture(s); W.setEra(2280, s.branch, s); story.enter(s); setMood('day2280'); bakeEnv(); s.checkpoint = SHIP_AT(); if(s!==stormRun) store.set(SAVE_KEY, R.serialise(s)); audio.bed('storm', 0, 1.5); });
  step(2, 2.6, () => { $('still').style.transition = 'none'; $('still').style.opacity = 1; ui.fade(0, 2.2); ui.card('2060'); });
  step(3, 6.6, () => ui.card('220 YEARS LATER')); step(4, 9.0, () => { $('still').style.transition = 'opacity 5s ease-in-out'; $('still').style.opacity = 0; });
  step(5, 12.6, () => ui.card('2280')); step(6, 15.4, () => { ui.card(''); ui.fade(1, 1.4); });
  // that was the same room. She is not in it yet: she is four hundred kilometres above it, waking up
  if (!cut.land) return step(7, 17.4, () => { locked = null; const L = SHIP_AT(); player.place(L.x, L.y, L.z, L.yaw, 1.05); zone = 'wake'; safe = [L.x, L.y, L.z, L.yaw]; setMood('orbit'); bakeEnv(); cull(1); ambience(1); ui.fade(0, 3.2); cut = null; input.active = true; input.flush(); story.introShip(); });
  // flown or skipped, this is the only way down to the ground, so both arrive exactly the same
  if(G.state.returnRoute && cut.n===7 && cut.t>=17.2){
    const s=G.state;
    story.landed();s.hydro=s.returnRoute;s.returnRoute=null;
    s.arrived=s.isolated=true;s.known=['atrium','terrace'];
    begin(s,{x:-45,y:66.5,z:9.5,yaw:-Math.PI/2});
    G.save();ui.clearLines();
    ui.say('2280','Last light. Pick up the scanner by the hatch.  '+torchHint(input.device));
    return;
  }
  step(7, 17.2, () => { locked = null; story.landed(); if (cut.soft) cut.t = 18.6; const L = CO.LAND_AT; player.place(L.x, L.y, L.z, L.yaw, 0.06); zone = 'clearing'; safe = [L.x, L.y, L.z, L.yaw]; setMood('dawn2280'); bakeEnv(); cull(1); ambience(1); });
  step(8, 18.6, () => { if (!cut.soft) { audio.play('touch'); G.shake(0.8); } audio.bed('descent', 0, 0.25); }); step(9, 20.2, () => { ui.fade(0, 2.6); cut = null; input.active = true; input.flush(); G.save(); story.introDown(); });
}
function endCard() { const s = G.state, b = s.branch, m = Math.floor(s.seconds / 60), L = [['Kept', { WP: 'The Workshop, behind Closure 01', AR: 'The Demo Archive, behind Closure 01', NONE: 'Only the kit' }[b]], ['Way down', { WP: 'Stair A and the dry Workshop', AR: 'The Archive and the Inspection Link', NONE: 'The service ledge' }[b]], ['Found', s.jig ? 'Workshop jig' : s.recording ? 'Archive recording' : b === 'NONE' ? 'Nothing survived to find' : 'Something was missed'], ['Energy', `${Math.round(s.spent)} units spent, ${Math.round(s.charged)} from daylight`], ['Time', `${m} min ${Math.floor(s.seconds % 60)} s`]]; $('report').innerHTML = L.map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join(''); $('other').textContent = { WP: 'In another 2060 you closed the Archive instead, or left the panel on its rack.', AR: 'In another 2060 you closed the Workshop instead, or left the panel on its rack.', NONE: 'In another 2060 the panel went on a wall, and there was something left to find.' }[b]; endPicture(); setMood('eve2280', 60); pause('end'); }
// The picture behind the end card: the same terrace as the title, 220 years on.
function endPicture() { const P = [player.x, player.y, player.z, player.yaw, player.pitch], z0 = zone, c = $('still'); W.person('inheritor', [27.25, 5.0, 0, 0.12]); setMood('eve2280'); sky.update(renderer, time, true); player.place(25.35, 5.75, 0, -0.02, 0.05); zone = 'atrium'; cull(1); ambience(1); renderer.shadowMap.needsUpdate = sun.shadow.needsUpdate = true; draw(0);
  c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); W.person(null); player.place(...P); zone = z0; setMood('day2280'); cull(1); ambience(1); c.style.transition = 'opacity 2.5s'; c.style.opacity = 1; }

const floras = []; W.root.traverse(o => { if (o.userData.flora > 1) floras.push(o); }); const fv = new THREE.Vector3();
function cullFlora() { const c = camera.position; for (const o of floras) { const s = o.boundingSphere; o.visible = fv.copy(s.center).sub(c).length() - s.radius < o.userData.flora * (opts.quality === 'low' ? 0.6 : 1); } }
function cull(force) { cullFlora(); const z = player.z, x = player.x, g = W.groups; g.ship.visible = orbit(); g.pod.visible = g.ship.visible || riding(); if (g.ship.visible) { for (const k in g) if (k !== 'ship' && k !== 'pod') g[k].visible = false; sky.far.visible = W.dyn.cart.visible = W.dyn.kit.visible = false; return; } const up = above(), b1 = !up && z < -9 && z > -20.5, b2 = z < -24; g.L1.visible = up; g.ext.visible = sky.far.visible = up || (b1 && x > 8); g.B1.visible = b1; g.B2.visible = b2; g.stairA.visible = x < 0; g.stairB.visible = x > (b1 || b2 ? -1 : 2); g.lift.visible = x < 1; W.dyn.cart.visible = (G.stormCart || G.state.era === 2060) && Math.abs(story.cart.z - z) < 9; W.dyn.kit.visible = Math.abs(W.dyn.kit.position.y - z) < 9; }
let amb = { h: 1, s: 1, f: 0.002, e: 1, env: 1, n: 0, hz: 0.006, ray: 0.4 }; const WHITE = new THREE.Color(1, 1, 1), AMBERC = new THREE.Color(0xdcb894), ROOMC = new THREE.Color(0xd8d2c6), ROOMG = new THREE.Color(0x8b7f70), fogC = new THREE.Color(), DARK = new THREE.Color(0x0a0d0e), WARM = new THREE.Color(0x191512);
function ambience(dt) {
  const era = G.state.era, up = above(), inside = ['reception', 'archive', 'staff', 'inspection', 'lift', 'stairA', 'stairB'].includes(zone), storm = mood.aur, k = 1 - Math.exp(-dt * 2.6); let t;
  if (up) t = inside ? { h: era === 2060 ? 0.8 - storm * 0.34 : 1.0, s: 1, f: 0.0022 - mood.rain * 0.0006, e: era === 2060 ? 1.12 : 1.36 + 0.34 * (1 - mood.rain), env: 0.4, n: 0.7 } : { h: 1, s: 1, f: era === 2060 ? 0.0008 : 0.0011 + mood.rain * 0.0009, e: 1, env: 1, n: 0, hz: 0.006, ray: 0.4 };
  else if (zone === 'daylight') t = { h: 0.7, s: 0, f: 0.006, e: 1.05, env: 0.7, n: 0.2 }; else if (zone === 'receiving') t = { h: era === 2060 ? 0.75 : 0.4, s: 0, f: 0.012, e: era === 2060 ? 1.45 : 1.95, env: 0.38, n: 0.8 }; else t = { h: era === 2060 ? 0.8 * (1 - storm * 0.6) : 0.15, s: 0, f: era === 2060 ? 0.008 : 0.03, e: era === 2060 ? 1.25 : 1.35, env: era === 2060 ? 0.3 : 0.12, n: 1 };
  if (zone === 'workshop') t.e = era === 2060 ? 1.85 : 1.6;
  const outside = zone === 'terrace' || zone === 'ledge' || zone === 'yard' || CO.isCoast(zone); if (CO.isCoast(zone)) t.f = 0.0024 + mood.rain * 0.003; t.hz = !up ? 0 : inside ? 0.004 : outside ? 0.0012 : era === 2060 ? 0.008 : 0.013; t.ray = era === 2060 ? 0.42 : 0.62;
  if(G.state.hydro && (zone==='atrium'||zone==='hydro')){
      const future=era===2280;
      t.e=future?1.12:1.04;t.env=future?.98:.89;t.h=future?1.13:1.05;
      t.ray=future?.105:.185;
    }
    const sh = orbit(); if (riding()) { t = { h: 0.9, s: 1, f: 0.0014, e: 1, env: 0.9, n: 0.1, hz: 0, ray: 0 }; } if (sh) t = { h: G.state.ship.battery === 'printer' ? 1.0 : 0.78, s: 1, f: 0.004, e: 1.24, env: 0.5, n: 0.8, hz: 0, ray: 0 };
  if (zone === 'core' && G.state.firstLight) t = { h: 0.3, s: 0, f: 0.006, e: 0.95, env: 0.2, n: 1, hz: 0, ray: 0 };
  // Rain knocks down direct sun, but the large broken skylights still admit
  // broad cool light. Let the original adaptation ease this at the doors.
  if (zone === 'atrium' && era === 2280) {
    t.e *= 1 + .38 * mood.rain;
    t.h *= 1 + .64 * mood.rain;
    t.env *= 1 + .24 * mood.rain;
  }
  const evening=G.state.hydro?.evening;
  if(evening){
    const interior=['spine','stairA','stairB','freight','archive','heritage','play'].includes(zone);
    const nightfall=darkening(evening);
    t.h=interior?.138:zone==='coast'?1.06:.84;t.n=0;
    t.env=(interior?.065:.57)*(1-.83*nightfall);
    t.e=(interior?1:1.13)*opts.eveningBrightness;
    t.ray=interior?0:.12*(1-nightfall);
    $('touchTorch').setAttribute('aria-pressed',String(evening.torch));
  }
  if (dt >= 1) amb = t; else for (const q in t) amb[q] += (t[q] - amb[q]) * k; hemi.intensity = mood.hemiI * amb.h + sky.u.uFlash.value * 0.8; hemi.color.copy(mood.sky).lerp(sh && G.state.ship.battery !== 'printer' ? AMBERC : ROOMC, amb.n); hemi.groundColor.copy(mood.gnd).lerp(ROOMG, amb.n); sun.intensity = up ? mood.keyI*(G.state.hydro ? (era===2060?.62:.35):1) : 0; scene.environmentIntensity = amb.env * 0.8; renderer.toneMappingExposure = mood.exp * amb.e; scene.fog.density = amb.f; shared.uFogN.value = up && !sh && !riding() ? 0 : 1; fogC.copy(mood.haze); if (!up) fogC.lerp(era === 2060 ? WARM : DARK, zone === 'daylight' ? 0.4 : 1); if (dt >= 1) scene.fog.color.copy(fogC); else scene.fog.color.lerp(fogC, k);
  const day = Math.min(1, 0.15 + mood.elev / 10) * (1 - storm * 0.7); W.circuits.day.target = day; W.dayEmit.c.copy(mood.key).lerp(mood.sky, 0.4); W.dayEmit2.c.copy(W.dayEmit.c); for (const l of pool) if (l.userData.e === W.dayEmit || l.userData.e === W.dayEmit2) l.color.copy(l.userData.e.c);
  const auto = era === 2280 && (!up || ((inside || zone === 'atrium') && mood.rain > 0.55 && !G.state.firstLight) || ['archive', 'inspection', 'staff', 'stairA', 'reception'].includes(zone)) && zone !== 'daylight' && !(zone === 'core' && G.state.firstLight), want = evening?.torch ?? lampWant ?? auto; lampK += ((want ? 1 : 0) - lampK) * Math.min(1, dt * 7); { const e = [player.x, player.y, player.eye], far = 5, ray = (a, b) => { const y = player.yaw + a, p = player.pitch + b, q = Math.cos(p); return (evening?hydro.collision:solids).cast(e, [e[0] + Math.cos(y) * q * far, e[1] + Math.sin(y) * q * far, e[2] + Math.sin(p) * far]); }, t = lampK > 0.01 ? Math.min(ray(0, 0), ray(0.24, 0), ray(-0.24, 0), ray(0, -0.24), ray(0, 0.2)) : 1; lampN += (Math.max(0.16, Math.min(1, (t * far / 3.4) ** 1.3)) - lampN) * Math.min(1, dt * 5); } { const c = Math.cos(player.pitch), e = [player.x, player.y, player.eye], far = 24, d = (evening?hydro.collision:solids).cast(e, [e[0] + Math.cos(player.yaw) * c * far, e[1] + Math.sin(player.yaw) * c * far, e[2] + Math.sin(player.pitch) * far]) * far, use = era === 2280 && !sh && !riding() && !story.scene && !story.fly && !cut && !locked && !W.hideHand && W.dyn.panel.parent !== camera && playing;
    handK += ((use && want ? 1 : 0) - handK) * Math.min(1, dt * 6); hand.tick(dt, handK, { yaw: player.yaw, pitch: player.pitch, walked: feel.phase / 2.15, k: opts.bob ? Math.min(1, player.speed / 3.5) * 0.022 : 0, aspect: camera.aspect, dist: d >= far - 0.01 ? 99 : d }); hand.fill.copy(hemi.color).multiplyScalar(0.25 + hemi.intensity * 0.55).addScalar(1.15 * lampK * (1.25 - lampN * 0.8)); { const e = [player.x, player.y, player.eye], sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), r = solids.cast(e, [e[0] + sy * 0.7, e[1] - cy * 0.7, e[2] - 0.25]) * 0.74, k = Math.max(0, Math.min(1, (r - 0.16) / 0.40)); lampOut += (k - lampOut) * Math.min(1, dt * 9); lamp.position.set(0.10 + 0.30 * lampOut, -0.12 - 0.16 * lampOut, 0.02); /* held out to the right, as far as the wall allows: that distance is what lets you see the shadows it throws */ } }
  lamp.intensity = lampK * (zone === 'core' ? 17 : zone === 'receiving' ? 20 : 34) * lampN; // a hand comes up in front of the beam: no glare off near things
  if (audio.ready && (sh || riding())) { for (const k of ['wind', 'sea', 'rock', 'rain']) audio.bed(k, 0); } else if (audio.ready) { const out = zone === 'terrace' || zone === 'ledge' || zone === 'yard' || CO.isCoast(zone), rock = !up; audio.bed('wind', out ? 0.5 : up && era === 2280 ? 0.26 : zone === 'daylight' ? 0.25 : up ? 0.05 : 0); audio.bed('sea', out ? 0.3 : zone === 'atrium' && era === 2280 ? 0.14 : zone === 'daylight' ? 0.22 : 0.02); audio.bed('rain', mood.rain * (out ? 0.55 : zone === 'atrium' ? 0.45 : up ? 0.12 : 0)); audio.bed('rock', rock ? 0.3 : 0); if (era === 2060 || !up) audio.bed('machine', era === 2060 && (zone === 'workshop' || zone === 'core' || zone === 'receiving') && W.circuits.tech.target > 0.5 ? 0.35 : 0); if (era === 2280 && (rock || zone === 'atrium' || inside) && Math.random() < dt * 0.4) audio.play('drip');
    if (era === 2280 && up && Math.random() < dt * (out ? 0.25 : 0.16)) audio.play('bird'); if (up && mood.aur < 0.15 && Math.random() < dt * (out ? 0.12 : 0.012)) audio.play('gull'); if (rock && Math.random() < dt * 0.03) audio.play('creak'); if (up && mood.aur > 0.6 && Math.random() < dt * 0.14) audio.play('far'); }
}

const fwd = new THREE.Vector3();
function pick() { const e = [player.x, player.y, player.eye], c = Math.cos(player.pitch), d = [Math.cos(player.yaw) * c, Math.sin(player.yaw) * c, Math.sin(player.pitch)], loose = input.device === 'keys' ? 1 : 1.35; let best = null, bs = 9, near = false; for (const i of (G.state.hydro?hydro:story).items) { if (!i.when()) continue; const p = typeof i.p === 'function' ? i.p() : i.p, v = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], L = Math.hypot(...v); if (L > i.reach + 1.6) continue; const along = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (L > 0.5 && along < 0) continue; const off = Math.sqrt(Math.max(0, L * L - along * along)); if (L > i.reach) { if (off < 1.2) near = true; continue; } const q = off / (i.r * loose) - (i.prio || 0); if (off > i.r * loose || q >= bs) continue; if (player.S.blocked(e, p, 0.62 + i.r * 0.5)) continue; best = i; bs = q; } ui.near(near || !!best); return best; }
const holdOf = i => typeof i?.hold === 'function' ? i.hold() : i?.hold || 0;
G.key = k => ({ map: { keys: 'M', pad: 'the View button', touch: 'the Wrist button' } })[k][input.device]; G.time = () => time;
const KEY = () => ({ keys: 'E', pad: 'A', touch: 'TAP' })[input.device];

function step(dt) {
  const s = G.state; time += dt; s.seconds += playing && !cut ? dt : 0; W.wind.value = time; shared.uTime.value = time;
  if(s.hydro?.evening&&playing&&!cut&&!ui.wristOn()){
    const e=s.hydro.evening;
    advanceEvening(e,dt);
    eveningSky(e);
    if((eveningSave+=dt)>15){eveningSave=0;G.save()}
  }
  if (moodT < 1) { moodT = Math.min(1, moodT + dt / moodD); const e = moodT * moodT * (3 - 2 * moodT); lerpMood(mood, moodA, moodB, e); applyMood(); if ((envT -= dt) < 0) { envT = 5; G.envDirty = true; } }
  input.aim = !!story.align; if (story.align && !cut) { // the relay: look, stick, thumb or keys all steer the dish
    const a = story.align, k = { keys: 1.5, pad: 0.32, touch: 0.8 }[input.device], out = input.taps.has('drop') || (input.usePressed && a.t > 0.6); ui.prompt(input.device === 'touch' ? 'Step back' : null, ''); $('scopeh').textContent = { keys: 'Mouse or WASD steers. G steps back.', pad: 'A stick steers. B steps back.', touch: 'Drag to steer.' }[input.device];
    if (input.taps.has('pause')) { story.endAlign(); pause('pause'); } else if (out) story.endAlign(); else story.alignTick(input.dx * k + input.r * dt * 0.7, -input.dy * k + input.f * dt * 0.7, dt); player.update(dt, { f: 0, r: 0 }, false); ui.scope(story.align);
  } else if (story.scene && !cut) { if (input.taps.has('pause')) pause('pause'); else { const lie = story.scene.kind === 'lie'; player.yaw -= input.dx; player.pitch = Math.max(-1.1, Math.min(1.4, player.pitch - input.dy)); player.yaw = lie ? Math.max(0.3, Math.min(2.8, player.yaw)) : Math.max(-2.4, Math.min(2.4, player.yaw)); story.sceneTick(dt); }
  } else if (story.fly && !cut) { if (input.taps.has('pause')) pause('pause'); else { player.update(dt, { f: 0, r: 0 }, false); story.flyTick(dt); }
  } else if (cut) cutTick(dt); else {
    const k = 1 - 0.68 * zoomK; player.yaw -= input.dx * k; player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - input.dy * k)); player.slow = player.cart ? 0.72 : s.panel === 'carried' ? 0.78 : 1;
    const move = input.active ? input : { f: 0, r: 0 }; player.update(dt, move, input.run && !player.cart && s.panel !== 'carried'); zone = s.hydro?hydro.zone():zoneAt(player.x, player.y, player.z + 0.1);
    feel.step(dt, time, zone === 'lift' || zone.startsWith('stair') || SH.isShip(zone) ? 'metal' : CO.isCoast(zone) ? (CO.inPool(player.x, player.y, 0) ? 'wet' : 'gravel') : zone === 'ledge' ? 'grit' : s.era === 2280 ? (zone === 'atrium' && player.x > 5 || zone === 'terrace' && mood.rain > 0.4 ? 'wet' : 'grit') : 'stone', move.r, input.run && !player.cart);
    if (player.grounded && (safeT -= dt) < 0 && zone !== 'void' && !(zone === 'coast' && CO.inPool(player.x, player.y, 0.5)) && !(zone === 'ledge' && player.x > 21 && player.x < 26.4 && player.y > 17.6)) { safeT = 0.4; safe = [player.x, player.y, player.z, player.yaw]; }
    if (!falling && !player.grounded && player.z < safe[2] - 4.5) { falling = 0.001; s.falls++; ui.fade(1, 0.35); } if (falling) { falling += dt; if (falling > 0.7) { player.place(...safe); falling = 0; ui.fade(0, 0.9); if (back) ui.clearLines(); ui.say('HELPER', back || 'Easy. You are back on the last solid step.'); back = ''; } }
    { const C = coach.C, moving = player.grounded ? player.speed : 0, near = zone === 'atrium' && player.x > 19; if(!s.hydro) coach.tick(dt, { turned: C.turned + Math.abs(input.dx) + Math.abs(input.dy), walked: C.walked + moving * dt, stride: moving > 2.5 ? C.stride + moving * dt : 0, ran: C.ran + (moving > 4.2 ? dt : 0), pushed: C.pushed + (player.cart ? moving * dt : 0), zoomed: C.zoomed + (input.zoom ? dt : 0), focus: !!focus, hold: !!holdOf(focus), cart: !!player.cart, view: s.looked && near && s.era === 2060, task: s.era === 2280 ? s.ship.woke : s.looked, wrist: ui.wristOn(), busy: ui.pageOn() || !!player.cart, talk: ui.busy(), dark: s.era === 2280 && lampK > 0.6 && !above(), lamp: input.taps.has('lamp'), hinted: input.taps.has('hint'), goalT: story.story.hintT }); }
    // use
    if (ui.pageOn() && (input.usePressed || input.taps.has('drop'))) { ui.page(null); audio.play('tick'); coach.C.used++; held = -1; }
    else if (player.cart && (input.usePressed || input.taps.has('drop'))) { const it = pick(); if (it?.id === 'seat') it.act(); else story.release(); held = 0; }
    else if (input.active) { focus = pick(); input.over = !!focus; const hd = holdOf(focus); if (hd) { if (!input.use) held = 0; else if (held >= 0) { held += dt; if (held >= hd) { held = -1; act(focus); } } } else { held = 0; if (focus && input.usePressed) { act(focus); held = -1; } } }
    if (player.cart) { const it = pick(); ui.prompt(it?.id === 'seat' ? it.label() : 'Let go of the cart', KEY()); } else { const hd = holdOf(focus); ui.prompt(playing && focus && !(input.zoom && focus.id === 'photo') ? focus.label() + (hd ? '  (hold)' : '') : null, KEY(), hd ? { k: Math.max(0, held) / hd } : null, focus?.need?.()); if (focus?.bat) ui.wake('batT', 1.2); if (['rack', 'desk', 'vent-WP', 'vent-AR'].includes(focus?.id) || s.panel === 'carried') ui.wake('prepT', 1.2); }
    if(input.taps.has('lamp'))toggleTorch(); if (input.taps.has('hint')) { (G.state.hydro?hydro:story).hint(); ui.wake('objT', 7); } if (input.taps.has('map')) ui.wrist(); for (const i of [0, 1, 2]) if (input.taps.has('layer' + i) && ui.wristOn()) { ui.setLayer(i); audio.play('tick'); } if (ui.wristOn() && input.taps.has('layer+')) ui.setLayer(ui.layer + 1); if (ui.wristOn() && input.taps.has('layer-')) ui.setLayer(ui.layer - 1); if (input.taps.has('pause') && playing) pause('pause');
  }
  document.body.classList.toggle('cutting', !!cut); if (cut || story.scene || story.fly || story.align || story.story.storm >= 0 || (story.story.first >= 0 && story.story.first < 24)) coach.hide(); // nothing is taught over the moments that matter
  if (ui.pageOn() && (cut || ui.wristOn() || !playing || Math.hypot(player.x - AT.desk[0], player.y - AT.desk[1]) > 2.6)) ui.page(null);
  if (G.wayT > 0) { G.wayT -= dt; const w = cut || G.wayT <= 0 || story.align ? null : (s.hydro?hydro:story).way(); ui.way(w?.p ? Math.atan2(Math.sin(player.yaw - Math.atan2(w.p[1] - player.y, w.p[0] - player.x)), Math.cos(player.yaw - Math.atan2(w.p[1] - player.y, w.p[0] - player.x))) : null, w?.t); }
  if (playing || cut) { if(s.hydro){story.doorTick(dt); hydro.tick(dt,time)}else story.tick(dt, zone); } W.updateCircuits(dt, time); ui.update(dt); ambience(dt); audio.music?.tick(G.state, playing || !!cut || ui.menu() === "end", G.state === stormRun); if(!G.state.hydro)lightPool(dt, zone);else for(const l of pool)l.intensity=0; zoomK += ((input.zoom && input.active ? 1 : 0) - zoomK) * (1 - Math.exp(-dt * 9)); shakeK = Math.max(0, shakeK - dt * 0.9); input.flush();
  ui.meter(s, s.era === 2280 && s.ship.done && !cut); ui.prep(s, s.era === 2060 && s.kit === 'staged' && !s.branch); if (ui.wristOn()) s.hydro?hydro.map():ui.map(player,zone,s,story.goal);
}
W.circuits.day ||= { level: 1, target: 1, speed: 3, mats: [], out: 1 };

function draw(dt) {
  resize(); feel.draw(dt); const q = shakeK * shakeK * 0.035;
  if (story.scene?.kind === 'ride') { const e = W.groups.pod; camera.position.set(SH.EYE_IN[0], SH.EYE_IN[2], -SH.EYE_IN[1]).applyQuaternion(e.quaternion).add(e.position); camera.rotation.set(player.pitch + Math.sin(time * 47) * q, player.yaw - Math.PI / 2 + Math.sin(time * 39) * q, 0); camera.quaternion.premultiply(e.quaternion); } else if (story.scene) { camera.position.copy(W.V(...story.scene.p)); camera.rotation.set(player.pitch, player.yaw - Math.PI / 2, 0); } else if (locked) { camera.position.copy(W.V(...locked)); camera.rotation.set(0, -Math.PI / 2, 0); } else if (story.fly) { const y = story.fly; camera.position.copy(W.V(y.x, y.y, y.z)); camera.rotation.set(y.pitch, y.yaw - Math.PI / 2, opts.calm ? 0 : -(y.vx * Math.sin(y.yaw) - y.vy * Math.cos(y.yaw)) * 0.018); } else { camera.position.copy(W.V(player.x + Math.sin(player.yaw) * feel.x, player.y - Math.cos(player.yaw) * feel.x, player.eye + feel.y)); camera.rotation.set(player.pitch + feel.pitch + Math.sin(time * 47) * q, player.yaw - Math.PI / 2 + Math.sin(time * 39) * q, feel.roll); }
  const f = (G.state===stormRun && opts.fov===70?52:opts.fov) * (camera.aspect < 1 ? 1.12 : 1) * (1 - zoomK * 0.68) + (story.scene || locked || story.fly ? 0 : feel.fov * (1 - zoomK)); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  if (orbit()) { const a = W.V(...SH.P(11, 11, 1)); if (sun.target.position.distanceTo(a) > 0.5) { sun.target.position.copy(a); sun.position.copy(a).addScaledVector(keyDir, 80); sun.target.updateMatrixWorld(); shadowDirty = true; shadowT = 0; } W.space.dome.position.copy(camera.position); } else { const c = CO.south(player) && player.y < -12, a = c ? W.V(player.x, player.y + 4, player.z) : W.V(4, 9, 1); if (sun.target.position.distanceTo(a) > (c ? 9 : 0.5)) { sun.target.position.copy(a); sun.position.copy(a).addScaledVector(keyDir, 80); sun.target.updateMatrixWorld(); shadowDirty = true; shadowT = 0; } }   // the shadow map follows you down the coast
  W.nearby({ x: camera.position.x, y: -camera.position.z, z: camera.position.y });
  sky.follow(camera); if (sky.far.visible) sky.update(renderer, time); if (G.envDirty) { G.envDirty = false; bakeEnv(); }
  if (shadowDirty && (W.groups.L1.visible || W.groups.ship.visible)) { shadowT -= 1; if (shadowT <= 0 || moodT >= 1) { renderer.shadowMap.needsUpdate = sun.shadow.needsUpdate = true; shadowDirty = moodT < 1; shadowT = 6; } }
  if (lamp.castShadow && lamp.intensity > 0.05) renderer.shadowMap.needsUpdate = lamp.shadow.needsUpdate = true;
  grade.uniforms.hall.value=zone==='atrium'?1:0;
  updateFloor(dt);
  shared.uAtrium.value.set(G.state.era===2060 ? Math.min(1,mood.keyI/3.25)*Math.max(0,1-mood.rain):0,
    G.state.era===2280 && G.state.atriumLit ? W.circuits.lamp.out : 0, storedWater,0);
  lightSheets(); renderer.info.reset(); renderMirror(); if (shade) shade.render(camera); grade.uniforms.t.value = time; air(); grade.uniforms.era.value = G.state.era === 2280 ? 1 : 0; weather?.update(zone,G.state,mood,keyDir,lampK,comp.readBuffer.depthTexture,dt,fan); comp.render(dt);
}
let shadowT = 0, lampOut = 1; const sv = new THREE.Vector3(), sc = new THREE.Vector3();
// sun shafts, haze and dust all take their colour and direction from one sun
function air() {
  const up = above(), g = grade.uniforms, U = W.air.u, open = up || zone === 'daylight'; camera.getWorldDirection(sv); const face = sv.dot(sky.sunDir); sc.copy(camera.position).addScaledVector(sky.sunDir, 5000).project(camera);
  const off = Math.max(Math.abs(sc.x), Math.abs(sc.y)); g.sun.value.set(sc.x * 0.5 + 0.5, sc.y * 0.5 + 0.5, !open || face < 0.1 || opts.quality === 'low' ? 0 : amb.ray * Math.min(1, face * 1.4) * Math.max(0, Math.min(1, 1.7 - off * 0.7))); g.sunC.value.copy(mood.key).lerp(WHITE, 0.25);
  shared.uSunDir.value.copy(sky.sunDir); shared.uSunCol.value.copy(mood.key).multiplyScalar(up ? mood.keyI * 0.16 : 0.04); shared.uHaze.value = amb.hz; shared.uMist.value = up && !orbit() ? mood.mist ?? 0.25 : 0;
  { const s2 = orbit() || riding() ? 0 : mood.rain; W.air.wet(open || !up ? s2 : 0); if (s2 > 0.5 && !opts.calm && Math.random() < 0.0009) { boltK = 1; setTimeout(() => audio.play('far'), 900 + Math.random() * 1800); } if (boltK > 0.004) { boltK *= 0.90; sky.u.uFlash.value = boltK * boltK * (Math.random() < 0.2 ? 0.3 : 0.8); } else if (boltK) { boltK = 0; sky.u.uFlash.value = 0; } }
  U.uC.value.copy(camera.position); U.uDir.value.copy(sv); U.uLamp.value = lampK * 0.8; U.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity * (up ? 0.11 : 0.07)); U.uSun.value.copy(mood.key).multiplyScalar(up ? mood.keyI * 0.2 : 0); U.uAmt.value = orbit() ? 0.3 : riding() ? 0 : G.state.era === 2280 ? 1 : 0.42; U.uPx.value = shared.uRes.value.y;
  W.air.gullU.uCol.value.copy(mood.hor).lerp(mood.dark, 0.55).multiplyScalar(0.8); W.air.gullU.uGo.value = Math.max(0, Math.min(1, (mood.aur - 0.1) * 1.6)); W.air.gulls.visible = W.air.gullU.uGo.value < 1;
}


// ---------------------------------------------------------------- menus
const saveOpts = () => store.set(OPT_KEY, JSON.stringify(opts));
const bind = (id, key, fmt, after) => { const e = $(id), o = $(id + 'V'); const show = () => { if (e.type === 'checkbox') e.checked = opts[key]; else e.value = opts[key]; if (o) o.textContent = fmt(opts[key]); }; show(); e.addEventListener('input', () => { opts[key] = e.type === 'checkbox' ? e.checked : +e.value; show(); saveOpts(); after?.(); }); };
bind('oEvening','eveningBrightness',v=>Math.round(v*100)+'%');bind('oFov', 'fov', v => v + '°'); bind('oSens', 'sens', v => v.toFixed(2)); bind('oMusic', 'music', v => Math.round(v * 100) + '%'); bind('oVol', 'volume', v => Math.round(v * 100) + '%', () => audio.volume()); bind('oText', 'text', v => Math.round(v * 100) + '%', () => document.documentElement.style.setProperty('--t', opts.text)); bind('oBob', 'bob'); bind('oCalm', 'calm'); bind('oInv', 'invert'); bind('oRum', 'rumble'); bind('oTips', 'tips', null, () => { if (opts.tips) { coach.reset(); saveOpts(); } }); bind('oHud', 'hud'); document.documentElement.style.setProperty('--t', opts.text);
const qb = $('oQ'), qs = () => { qb.textContent = 'Picture: ' + (opts.quality === 'low' ? 'Fast' : opts.quality === 'max' ? 'Max' : 'Full'); }; qs(); qb.onclick = () => { opts.quality = opts.quality === 'low' ? 'max' : opts.quality === 'max' ? 'high' : 'low';
  saveOpts(); G.save();
  const url = new URL(location.href);
  url.searchParams.delete('q');
  location.replace(url.href); };
let titlePitch = 0.09; const saved = () => R.restore(store.get(SAVE_KEY) || ''); let menuFrom = 'title';
const title = () => { titlePitch = W.people.founder?.visible ? 0.09 : player.pitch; const s = saved(); $('bCont').hidden = !(s && (s.looked || s.briefed || s.era === 2280)); if (!$('bCont').hidden) $('bCont').textContent = `Continue in ${s.era}`; ui.show('title'); };
$('bCont').onclick = () => begin(saved()); const fresh = () => { store.del(SAVE_KEY); begin(R.newState(), { x: -5, y: 0.75, z: 0, yaw: innerWidth < innerHeight ? 2.04 : 1.84 }); ui.fade(1, 0); cut = { t: 0, n: 0, open: true }; input.active = false; coach.C.walked = coach.C.turned = 0; story.intro60(); }; $('bLegacy').onclick = fresh;
$('bNew').onclick = () => startLight(false);
$('bOrbit').onclick = () => startLight(true);
function startLight(viaShip){
  const s=R.newState(); s.hydro=freshHydro(); s.hydro.viaShip=viaShip; s.briefed=true;
  begin(s,{x:16.5,y:25.5,z:0,yaw:Math.PI});
  G.save();ui.say('2060','The last tour of the evening. Find the lit desk at Reception.');
};
$('pHint').onclick = () => { resume(); (G.state.hydro?hydro:story).hint(); ui.wake('objT', 7); };
$('bChap').onclick = () => ui.show('chapters'); for (const b of document.querySelectorAll('[data-ch]')) b.onclick = () => { const c = b.dataset.ch, s = R.newState(); s.looked = true; if (c === '2060') return fresh(); R.togglePower(s, 'exhibits'); R.togglePower(s, 'climate'); R.togglePower(s, 'lift'); R.stageKit(s); if (c === 'panel') { s.liftZ = -30; s.cart = { x: -7, y: 14.7, z: -30, yaw: 1.57 }; begin(s, { x: -6, y: 14, z: -30, yaw: 3.0 }); return; } if (c === 'storm') { R.commit(s); begin(s, { x: -7, y: 5.3, z: 0, yaw: -1.57 }); return; } const br = c === 'land' || c === 'ship' ? 'WP' : c; if (br !== 'NONE') { R.takePanel(s); R.placePanel(s, br); } R.commit(s); s.message = true; R.toFuture(s); if (c === 'ship') { begin(s); story.introShip(); return; } R.landed(s); if (c === 'land') { begin(s, { ...CO.LAND_AT }); story.introLand(); return; } s.arrived = true; begin(s, { x: 8, y: 7, z: 0, yaw: 0 }); story.intro80(); };
$('bOpt').onclick = () => { menuFrom = 'title'; ui.show('options'); }; $('pOpt').onclick = () => { menuFrom = 'pause'; ui.show('options'); }; $('oBack').onclick = $('kBack').onclick = () => ui.show(menuFrom); $('bKeys').onclick = () => { menuFrom = 'title'; ui.show('controls'); }; $('pKeys').onclick = () => { menuFrom = 'pause'; ui.show('controls'); }; $('hBack').onclick = () => ui.show('title'); $('pRes').onclick = resume; $('pTitle').onclick = () => { G.save();audio.bed('podFan',0,.1);audio.bed('raceWater',0,.1);$('touchTorch').hidden=true; hydro.root.visible=false; W.root.visible=true; sky.far.rotation.y=0; title(); };
$('cYes').onclick = () => { const r = R.commit(G.state); if (!r.ok) return ui.toast(r.why); story.setPanel(); audio.play('clunk'); G.save(); resume(); ui.clearLines(); ui.say('HELPER', { WP: 'Workshop protection confirmed.', AR: 'Archive protection confirmed.', NONE: 'Panel left stowed. The essential kit is secured.' }[G.state.branch]); ui.say('HELPER', 'The external network is still up. This terminal can send one message.'); }; $('cNo').onclick = resume;
$('eStay').onclick = resume; $('eAgain').onclick = fresh; $('eTitle').onclick = () => { $('still').style.opacity = 0; G.save(); hydro.root.visible=false; W.root.visible=true; sky.far.rotation.y=0; title(); }; $('touchPause').onclick = () => playing && pause('pause'); $('touchMap').onclick = () => ui.wrist();

// ---------------------------------------------------------------- run
W.setEra(2060, null, G.state); story.enter(G.state); setMood('storm'); bakeEnv(); W.person('founder', [27.25, 5.0, 0, 0]); player.place(25.35, 5.75, 0, innerWidth < innerHeight ? -0.24 : -0.02, 0.09); ambience(1); resize(true); renderer.setRenderTarget(comp.renderTarget1); renderer.compile(scene, camera); renderer.setRenderTarget(null); ui.fade(0, 1.6); title(); document.body.classList.add('ready');
// if the machine cannot keep up, spend fewer pixels rather than fewer frames
let fpsT = 0, fpsN = 0; let told = false; function adapt(ms) { if (ms > 150 || !playing || cut) return; fpsT += ms; if (++fpsN < 75 && fpsT < 2500) return; if (fpsN < 3) { fpsT = fpsN = 0; return; } const a = fpsT / fpsN; fpsT = fpsN = 0; if (opts.quality !== 'low') {
    // Scale secondary effects first. Max preserves the native scene resolution.
    const old=effectsScale;
    if(a>21)effectsScale=Math.max(.56,effectsScale-.15);
    else if(a<15.2)effectsScale=Math.min(1,effectsScale+.08);
    if(Math.abs(old-effectsScale)>.001){resize(true);return;}
    if(opts.quality==='max')return;
  }
  if (a > 24 && res > 0.6) { res = Math.max(0.6, res * (a > 60 ? 0.7 : 0.86)); resize(true); } else if (a > 45 && !told && playing && opts.quality !== 'low') { told = true; ui.toast('Running slowly? Options, Picture: Fast is much lighter.'); } }
let last = performance.now(), hold = Q.has('hold'); function loop(now) { if (hold) return void setTimeout(() => requestAnimationFrame(loop), 300); requestAnimationFrame(loop); adapt(now - last); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; document.body.dataset.device = input.device; input.poll(dt); if (!input.active && input.menu != null) ui.nav(input.menu); if (!playing && !cut) { input.flush(); if (ui.menu() === 'title') { time += dt; player.yaw += Math.cos(time * 0.09) * dt * 0.006; player.pitch = titlePitch + Math.sin(time * 0.07) * 0.012; } W.wind.value = time; shared.uTime.value = time; W.updateCircuits(dt, time); if(!G.state.hydro)lightPool(dt, zone);else for(const l of pool)l.intensity=0; cull(); draw(dt); return; } step(dt); cull(); draw(dt); }
requestAnimationFrame(loop);

// The seam the playtest drives. Steps the real loop; never moves the player by itself.
window.__sky = { get eveningStatus(){const h=G.state.hydro;return h?.evening?{...h.evening,sky:mood.elev,beam:lamp.intensity,desk:G.state.atriumLit,zone}:null}, get visualState(){return {fan,door:W.doors['atrium-terrace'].open,effectsScale,storedWater,wakes:shared.uTracks.value.filter(q=>q.w>0 && time-q.z<1.3).length}}, get mistActive(){return !!weather?.shader.enabled}, get wakeCount(){return shared.uWake.value.filter(w=>w.w>0 && time>=w.z && time-w.z<1.8).length}, shade, coach, pool, G, W, R, CO, SH, player, story, hydro, pick, input, ui, opts, renderer, begin, setMood, fresh, get zone() { return zone; }, get mood() { return mood; }, get cut() { return cut; }, hold: v => { hold = v; last = performance.now(); }, advance(n, dt = 1 / 60) { for (let i = 0; i < n; i++) { input.poll(dt); if (playing || cut) step(dt); } cull(); }, frame(dt) { input.poll(dt); if (playing || cut) step(dt); }, paint(dt) { cull(); draw(dt); }, draw: () => { draw(0); cull(); ambience(1); bakeEnv(); for (let i = 0; i < 30; i++) { W.updateCircuits(0.05, time + i); lightPool(0.05, zone); } shadowDirty = true; shadowT = 0; draw(0); }, look(x, y, z, yaw, pitch = 0) { player.place(x, y, z, yaw, pitch); zone = zoneAt(x, y, z + 0.1); } };

// Time comparison is confined to the no-save Atrium preview. The normal
// campaign still controls its own cart, power, doors and transition to 2280.
function showAtrium(future) {
  if(player.cart)story.release();
  const s=R.newState();
  s.looked=true;
  if(future){
    for(const k of ['exhibits','climate','lift']) R.togglePower(s,k);
    R.stageKit(s); R.takePanel(s); R.placePanel(s,'WP'); R.commit(s);
    s.message=true; R.toFuture(s); R.landed(s); s.arrived=s.atriumLit=true;
    s.cart={x:14.9,y:3.35,z:0,yaw:0};
  }
  stormRun=s; fan=true;
  begin(s,{x:11.7,y:5.1,z:0,yaw:.522});
  player.pitch=.024;
  setMood(future?'squall2280':'arrive'); bakeEnv(); lampWant=false;
  ui.toast('T  Switch years  ·  J  Terrace door  ·  K  Fan  ·  No autosave');
}
$('study').onclick=()=>showAtrium(true);
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!playing||G.state!==stormRun||ui.pageOn()||ui.wristOn()||cut)return;
  if(e.code==='KeyT')return showAtrium(G.state.era===2060);
  if(G.state.era!==2280 || !['atrium','terrace'].includes(zone))return;
  const door=W.doors['atrium-terrace'];
  if(e.code==='KeyJ'){
    if(door.mode!=='shut' && (Math.hypot(player.x-25,player.y-2)<1.9 || Math.hypot(G.cart.x-25,G.cart.y-2)<1.8))
      return ui.toast('Clear the terrace doorway first.');
    const close=door.mode!=='shut';
    door.mode=close?'shut':'manual';
    if(!close)door.open=1;
    ui.toast(close?'Terrace closed · draft fading':'Terrace open · sea air entering');
  }
  if(e.code==='KeyK'){
    fan=!fan;ui.toast(fan?'Extraction fan on':'Extraction fan off');
  }
});