// THE SKYLINE. Sky, sea and the city ten kilometres across the bay.
// The sky is painted into one map each frame; the dome and the water both read it,
// so the sea is always lit by the sky you are looking at. The city is one mesh for
// both centuries: uRuin lowers the same towers, sector power puts them out.
import * as THREE from 'three';
import { rng, image } from './textures.js';
import { SEA } from './layout.js';

export const SECTORS = 10;
const C = h => new THREE.Color(h);
export const SUN_AZ = -0.13;                                  // a little south of due east-by-project, right of the towers

// zen/mid/hor: gradient. sun: elevation in degrees. key: directional light. hemi: fill.
export const MOODS = {
  arrive:  { zen: C('#33539c'), mid: C('#8f72ac'), hor: C('#f7a26c'), lit: C('#ee9a92'), dark: C('#565688'), sunC: C('#ffd9a0'), elev: 6,   cover: 0.55,  aur: 0,    stars: 0,   key: C('#ffcd8b'), keyI: 3.25, sky: C('#aec4cf'), gnd: C('#897963'), hemiI: 1.0, haze: C('#e7b39a'), exp: 0.92, mist: 0.22, rain: 0 },
  dusk:    { zen: C('#26376f'), mid: C('#7a4f8c'), hor: C('#f58a58'), lit: C('#e8697a'), dark: C('#3a3763'), sunC: C('#ffae5c'), elev: 3.2, cover: 0.6, aur: 0.08, stars: 0.1, key: C('#ff9a5c'), keyI: 2.7, sky: C('#8583b8'), gnd: C('#6a4c4c'), hemiI: 0.85, haze: C('#c97f78'), exp: 1.02, mist: 0.28, rain: 0 },
  storm:   { zen: C('#1a0b2c'), mid: C('#3a1238'), hor: C('#c8482a'), lit: C('#a83050'), dark: C('#1f1230'), sunC: C('#ff8038'), elev: 0.9, cover: 0.56, aur: 1,    stars: 0.35, key: C('#d84470'), keyI: 1.0, sky: C('#8a4f8e'), gnd: C('#4e2c32'), hemiI: 0.62, haze: C('#5a2032'), exp: 1.08, mist: 0.2, rain: 0 },
  orbit:   { zen: C('#05060a'), mid: C('#0a0c14'), hor: C('#1b2438'), lit: C('#2a3448'), dark: C('#06070b'), sunC: C('#ffd9a8'), elev: 8, cover: 0.2, aur: 0,    stars: 1, key: C('#ffc48c'), keyI: 2.6, sky: C('#8f98ad'), gnd: C('#6b5746'), hemiI: 1.0, haze: C('#15171d'), exp: 1.12, mist: 0, rain: 0 },
  dawn2280: { zen: C('#2f3f78'), mid: C('#80689f'), hor: C('#f4a184'), lit: C('#e58f98'), dark: C('#4b4a74'), sunC: C('#ffcf9c'), elev: 4.2, cover: 0.7, aur: 0,    stars: 0.08, key: C('#ffb98a'), keyI: 3.6, sky: C('#b9b4d6'), gnd: C('#857a6c'), hemiI: 1.75, haze: C('#c0a0b2'), exp: 1.22, mist: 0.8, rain: 0 },
  day2280: { zen: C('#2a4a68'), mid: C('#4d6d84'), hor: C('#a3b2b0'), lit: C('#b9c2c2'), dark: C('#4a5c6a'), sunC: C('#9a9478'), elev: 21,  cover: 0.8, aur: 0,    stars: 0,   key: C('#dbe6dc'), keyI: 0.95, sky: C('#a0b8c8'), gnd: C('#666c56'), hemiI: 1.32, haze: C('#84989b'), exp: 1.0, mist: 0.5, rain: 0 },
  squall2280: { zen: C('#1a2532'), mid: C('#2a3745'), hor: C('#53656f'), lit: C('#5f7080'), dark: C('#101821'), sunC: C('#5a6a78'), elev: 24, cover: 0.95, aur: 0, stars: 0, key: C('#8ea8c4'), keyI: 0.28, sky: C('#8aabc2'), gnd: C('#485863'), hemiI: 0.68, haze: C('#3d4c59'), exp: 1.12, mist: 0.08, rain: 1 },
  eve2280: { zen: C('#2b3c80'), mid: C('#8c62a8'), hor: C('#ff9f63'), lit: C('#f0808a'), dark: C('#40406f'), sunC: C('#ffd08a'), elev: 2.2, cover: 0.68,  aur: 0,    stars: 0.15, key: C('#ffab6e'), keyI: 2.9, sky: C('#a49acb'), gnd: C('#7a6052'), hemiI: 0.95, haze: C('#d99a92'), exp: 1.04, mist: 0.45, rain: 0 },
};
export const cloneMood = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
export function lerpMood(out, a, b, t) { for (const k in a) out[k].isColor ? out[k].copy(a[k]).lerp(b[k], t) : (out[k] = a[k] + (b[k] - a[k]) * t); return out; }

const SKYMAP = /* glsl */`
  vec3 dirFromUv(vec2 uv) { float az = (uv.x - .5) * 6.2831853, el = uv.y * uv.y * 1.5707963; return vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az)); }
  vec2 uvFromDir(vec3 d) { float el = asin(clamp(d.y, 0., 1.)); return vec2(atan(d.z, d.x) / 6.2831853 + .5, sqrt(el / 1.5707963)); }`;

// The clouds were marched ahead of time (art/sky.py) into one long picture per mood, finest toward the sea.
// Two can be on at once and fade; the light behind them (stars, curtains) is alive.
const PANO = /* glsl */`uniform sampler2D uPA, uPB, uCA, uCB; uniform float uPM, uPG, uTime;
  vec2 panoUv(vec3 d) { float a = atan(d.z, d.x), t = a; for (int i = 0; i < 4; i++) t -= (t - .45 * sin(t) - a) / (1. - .45 * cos(t)); return vec2(t / 6.2831853 + .5, sqrt(asin(clamp(d.y, 0., 1.)) / 1.5707963)); }
  vec3 dec(vec3 c) { return pow(c, vec3(2.4)) * 3.; }
  vec4 two(vec3 d) { vec2 q = panoUv(d); q.y = clamp(q.y, .002, .998); vec3 c = dec(textureLod(uPA, q, 0.).rgb); float k = textureLod(uCA, q, 0.).r; if (uPM > .001) { c = mix(c, dec(textureLod(uPB, q, 0.).rgb), uPM); k = mix(k, textureLod(uCB, q, 0.).r, uPM); } return vec4(c * uPG, k); }
  // the deck slides overhead: two copies, each moving, each faded out before it has gone too far
  vec4 pano(vec3 d) { float T = uTime / 64.; float p = fract(T), q = fract(T + .5); vec2 w = vec2(.0060, -.0085) * smoothstep(.0, .5, d.y) + vec2(.0008, -.0022) * smoothstep(0., .06, d.y); vec4 a = two(normalize(vec3(d.x + w.x * (p - .5), d.y, d.z + w.y * (p - .5)))), b = two(normalize(vec3(d.x + w.x * (q - .5), d.y, d.z + w.y * (q - .5)))); return mix(a, b, abs(p * 2. - 1.)); }`;

export function makeSky(S, { mapW = 2048 } = {}) {
  const far = new THREE.Group(); far.name = 'far'; const black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
  const u = {
    uBlackout:{value:0}, uStormCloud:{value:0}, uNoise: { value: S.noise }, uTime: { value: 0 }, uSky: { value: null }, uAur: { value: null }, uSea: { value: S.sea }, uShore: { value: null }, uSun: { value: new THREE.Vector3(1, 0.1, 0) },
    zen: { value: C(0) }, mid: { value: C(0) }, hor: { value: C(0) }, lit: { value: C(0) }, dark: { value: C(0) }, sunC: { value: C(0) }, haze: { value: C(0) },
    aur: { value: 0 }, stars: { value: 0 }, uRuin: { value: 0 }, uFire: { value: 0 }, uFlash: { value: 0 }, uNight: { value: 0 }, uPA: { value: black }, uPB: { value: black }, uCA: { value: black }, uCB: { value: black }, uPM: { value: 0 }, uPG: { value: 1 },
    uPow: { value: new Float32Array(SECTORS).fill(1) },
  };
  const mk = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const rt = mk(mapW, mapW / 4), ra = mk(mapW, mapW / 4); u.uSky.value = rt.texture; u.uAur.value = ra.texture;
  const kept = new Map(), pic = n => { n = n === 'orbit' ? 'dusk' : n; if (!kept.has(n)) { kept.set(n, [image('sky_' + n, false, THREE.RepeatWrapping, false), image('cov_' + n, false, THREE.RepeatWrapping, false)]); if (kept.size > 3) for (const [k, v] of kept) { if (k !== n && v[0] !== u.uPA.value && v[0] !== u.uPB.value) { v.forEach(t => t.dispose()); kept.delete(k); break; } } } return kept.get(n); };

  // ---- painting the sky
  const quad = f => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: f })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return s; };
  const pScene = quad(/* glsl */`varying vec2 vUv; uniform sampler2D uAur; uniform float aur; ${SKYMAP} ${PANO}
      void main() { vec4 p = pano(dirFromUv(vUv)); vec3 c = p.rgb; if (aur > .01) c += texture2D(uAur, vUv).rgb * (1. - p.a * .82); gl_FragColor = vec4(c, 1.); }`);
  const aScene = quad(/* glsl */`
      varying vec2 vUv; uniform sampler2D uNoise; uniform float uTime, aur;
      ${SKYMAP}
      // Curtains of light, seen from underneath. The sky is laid flat (zenith at the
      // middle, horizon at the rim) and folded; each curtain is one long fold with a
      // hard lower hem, rays standing up out of it, green at the hem and red above.
      vec3 curtains(vec3 d, float t) {
        vec2 q = d.xz / (1. + d.y); const vec2 n = vec2(-.66, -.75), l = vec2(-.75, .66); float a = dot(q, n), b = dot(q, l); vec3 A = vec3(0.);
        a += .10 * sin(b * 2.3 + t * .013 + 1.) + .035 * sin(b * 5.7 - a * 3. - t * .02); b += .07 * sin(a * 3.7 - t * .011);
        for (int i = 0; i < 12; i++) { float k = float(i), h = fract(k * .618 + .21), T = t * .02;
          // smooth folds: a slow swing, a tighter one riding on it, and one that doubles back
          float ph = k * .55 + T, sb = b + .10 * sin(a * 5. + ph * 1.3), f = .17 * sin(sb * 3.1 + ph) + .06 * sin(sb * 7.3 - ph * 1.7 + 1.) + .022 * sin(sb * 16. + k * 2.3 + T);
          float c = -.88 + k * .145 + .05 * h, v = (a - c - f) / (.038 + .062 * h * h); if (v < -.3 || v > 5.) continue;
          float s = sb * (3.2 + h) + k * 1.7, along = texture2D(uNoise, vec2(s * .05 - T * .06, k * .17)).r;
          float fine = texture2D(uNoise, vec2(s * .8 + T * .05, v * .006 + k * .31)).g * .55 + texture2D(uNoise, vec2(s * .28 - T * .04, v * .008 + k * .57)).g * .45;
          float ray = mix(.22, 1.6, smoothstep(.32, .68, fine)) * smoothstep(.34, .62, along);
          float hem = smoothstep(-.25, .22, v), up = exp(-max(v - .15, 0.) * mix(1.15, .62, h)), core = exp(-v * v * 3.);
          float g = smoothstep(.30, .85, sin(sb * 1.7 + k * .42 + 2.2)) * smoothstep(.15, -.35, q.y * -1. + .1 - q.x * .1) ;
          vec3 red = mix(vec3(1., .10, .22), vec3(.46, .02, .24), smoothstep(.1, 2.4, v)) + vec3(.42, .22, .12) * core * ray * ray, grn = mix(vec3(.44, 1., .30), vec3(.06, .50, .28), smoothstep(0., 1.2, v));
          A += mix(red, mix(grn, red, smoothstep(.9, 2.6, v)), g) * hem * up * ray * (.45 + .65 * h); }
        return A; }
      void main() { vec3 d = dirFromUv(vUv); gl_FragColor = vec4(curtains(d, uTime) * .92 * aur * smoothstep(.05, .24, d.y), 1.); }`), pCam = new THREE.Camera();

  const add = (mesh, order) => { mesh.renderOrder = order; mesh.frustumCulled = false; mesh.material.depthTest = false; mesh.material.depthWrite = false; mesh.material.transparent = false; far.add(mesh); return mesh; };

  // ---- dome
  const dome = add(new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uAur, uNoise; uniform float uFlash, stars, aur; uniform float uStormCloud,uBlackout; uniform vec3 uSun, sunC, hor; ${SKYMAP} ${PANO}
      void main(){ vec3 d = normalize(vD); vec4 p = pano(d); vec3 c = p.rgb; float open = 1. - p.a;
        // Low marine stratus under the original moving sky. Wind shear separates
        // the ragged near clouds from the high, backlit edge of the storm.
        if (uStormCloud>.01) {
          vec2 uv=vec2(atan(d.z,d.x)*.89,d.y*1.52);
          vec2 wind=vec2(-.008,.001)*uTime;
          vec3 a0=texture2D(uNoise,uv*.62+wind).rgb;
          vec3 a1=texture2D(uNoise,uv*1.24+wind*1.26+a0.gb*.149).rgb;
          vec3 a2=texture2D(uNoise,uv*3.13+wind*1.7+a1.gb*.2).rgb;
          float w=.42*a0.b+.31*a1.r+.18*a2.g+.09*texture2D(uNoise,uv*7.+wind*2.7).g;
          float holes=smoothstep(.35,.68,w-.14*d.y);
          float seaLight=exp(-max(0.,d.y)*7.);
          vec3 front=mix(vec3(.006,.011,.021),vec3(.113,.14,.164),pow(holes,1.7));
          front+=vec3(.065,.081,.094)*seaLight;
          c=mix(c,front,uStormCloud*.93);
          if(uBlackout>.5){
            // A bright opening in the cloud deck above the drowned city.
            // Sample the same moving weather field for lit and occluded edges.
            vec3 moon=normalize(vec3(.977,.18,-.171));
            vec2 arc=vec2(atan(d.z,d.x)+.173,d.y-.179);
            float fall=length(arc*vec2(.65,1.37));
            float torn=w+.13*(a1.b-.5)+.086*(a2.r-.5);
            float cover=smoothstep(.35,.60,torn);
            float rim=exp(-abs(torn-.473)*28.);
            float gap=exp(-fall*4.55)*(.075+.92*cover+.20*rim);
            vec3 air=vec3(.019,.046,.069)*exp(-abs(d.y)*12.);
            vec3 blue=vec3(.35,.575,.79);
            float radius=length(d-moon);
            c=c*vec3(.52,.75,.93)+blue*(gap*.71+exp(-radius*29.)*.43)+air;
            c+=vec3(1.43,1.62,1.7)*(1.-smoothstep(.012,.014,radius))*(.36+.64*cover);
          }
        } else if(aur<.02 && stars<.02 && uSun.y>.045){
          float beam=length(uSun-d);
          c=pow(max(c,vec3(.0001)),vec3(1.25))*vec3(.92,.8,.785);
          c+=vec3(1.,.4,.08)*(.85*exp(-beam*12.)+3.*exp(-beam*68.));
          c+=sunC*2.2*(1.-smoothstep(.009,.013,beam));
        }
        if (aur > .01) c += texture2D(uAur, uvFromDir(d)).rgb * (1. - p.a * .82);
        if (stars > .01) { vec3 q = d * 210.; vec3 ip = floor(q); float h = fract(sin(dot(ip, vec3(127.1, 311.7, 74.7))) * 43758.5); vec3 o = fract(q) - .5 - (vec3(h, fract(h * 57.), fract(h * 91.)) - .5) * .5; c += stars * step(.982, h) * smoothstep(.16, .02, length(o)) * (h - .975) * 60. * smoothstep(.05, .4, d.y) * open * open; }
        if (uFlash > .003) { float az = atan(-d.z, d.x), y = d.y, x = az + .30 + (texture2D(uNoise, vec2(y * 2.3, .31)).r - .5) * .22 + (texture2D(uNoise, vec2(y * 11., .77)).g - .5) * .035, fk = az + .30 - (y - .1) * .9 + (texture2D(uNoise, vec2(y * 7., .13)).r - .5) * .09, on = smoothstep(.025, .035, y) * smoothstep(.20, .16, y);
          c += uFlash * vec3(.72, .74, 1.) * (on * (smoothstep(.0030, .0008, abs(x)) * 7. + .5 * exp(-abs(x) * 60.)) + on * smoothstep(.0022, .0006, abs(fk)) * step(.1, y) * 4. + (.12 + .6 * p.a) * exp(-length(vec2(az + .30, (y - .12) * 1.6)) * 4.)); } float a = acos(clamp(dot(d, uSun), -1., 1.));
        c += sunC * smoothstep(.0135, .0105, a) * 5. * uPG * smoothstep(-.004, .004, d.y) * open * open; gl_FragColor = vec4(c, 1.); }`,
  })), -1000);

  // ---- distant ranges, painted before the sea
  const ridge = (dist, base, amp, seed, span, shade) => {
    const N = 260, pos = [], idx = [], r = rng(seed), ph = [r() * 9, r() * 9, r() * 9, r() * 9];
    for (let i = 0; i <= N; i++) {
      const a = (i / N - 0.5) * span + SUN_AZ, h = base + amp * (0.5 + 0.28 * Math.sin(a * 5 + ph[0]) + 0.16 * Math.sin(a * 13 + ph[1]) + 0.1 * Math.sin(a * 31 + ph[2]) + 0.04 * Math.sin(a * 83 + ph[3]));
      pos.push(Math.cos(a) * dist, SEA - 30, -Math.sin(a) * dist, Math.cos(a) * dist, SEA + Math.max(0, h), -Math.sin(a) * dist);
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, k: { value: shade } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 hor, dark; uniform float k; uniform sampler2D uSky, uNoise; varying vec3 vD; ${SKYMAP} void main(){ vec3 d = normalize(vD), b = vec3(0.); float az = atan(d.z, d.x), wt = 0.;
        // the air in front of a range takes the light of the whole sky above it, not of one cloud
        for (int i = -4; i <= 4; i++) for (int j = 0; j < 2; j++) { float a = az + float(i) * .075, w = exp(-float(i * i) * .10), y = .035 + .06 * float(j); b += texture2D(uSky, uvFromDir(normalize(vec3(cos(a), y, sin(a))))).rgb * w; wt += w; } b /= wt;
        float lift = clamp((d.y + .004) / .030, 0., 1.), gully = texture2D(uNoise, vec2(az * 6.3 + d.y * 9., d.y * 7.)).g * .6 + texture2D(uNoise, vec2(az * 23. - d.y * 31., d.y * 26.)).b * .4;
        gl_FragColor = vec4(mix(b, dark * .55, k * (.45 + .55 * lift) * (.82 + .42 * gully)), 1.); }` }));
  };
  add(ridge(18500, 180, 620, 5, 3.3, 0.3), -995);
  add(ridge(14500, -60, 330, 9, 3.3, 0.45), -994);

  // ---- sea
  const seaGeo = new THREE.CircleGeometry(19000, 96); seaGeo.rotateX(-Math.PI / 2); seaGeo.translate(0, SEA, 0);
  add(new THREE.Mesh(seaGeo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 vP; uniform sampler2D uSky, uNoise, uSea, uShore; uniform float uTime, uRuin, uFire, uNight, uPow[${SECTORS}]; uniform vec3 uSun, sunC, zen, hor, mid; ${SKYMAP}
      vec3 sw(vec2 p, float s, vec2 v) { return texture2D(uSea, (p + v * uTime) / s).xyz; }
      void main() {
        vec3 v = vP - cameraPosition; float dist = length(v); v /= dist; vec2 p = vP.xz; float t = uTime;
        // a swell, the wind waves on it, the ripples on those; each scale stops where a pixel can no longer hold it
        float gust = texture2D(uNoise, p * .00023 + t * .00035).r * .6 + texture2D(uNoise, p * vec2(.0011, .0006) - t * .0006).b * .4; float wind = smoothstep(.30, .66, gust);
        vec2 r1 = mat2(.8, -.6, .6, .8) * p, r2 = mat2(.96, .28, -.28, .96) * p; vec3 a1 = sw(p, 97., vec2(1.9, -1.2)), a2 = sw(r1, 31., vec2(1.1, -.7)), a3 = sw(r2, 9.3, vec2(.6, -.5)), a4 = sw(r1, 417., vec2(3.2, -2.));
        vec2 n = ((a4.xy - .5) * .55 * exp(-dist / 9000.) + (a1.xy - .5) * .42 * exp(-dist / 2600.) + (a2.xy - .5) * .46 * exp(-dist / 800.) * (.5 + wind) + (a3.xy - .5) * .62 * exp(-dist / 300.) * (.5 + wind)) * .42;
        // the swell: four long trains that agree on a direction, bending a little as they come
        float sh = 0.; { float bend = texture2D(uNoise, p * .0009).b * 5.; for (int i = 0; i < 4; i++) { float k = float(i), a = 2.62 + (k - 1.5) * .24, L = 46. / (1. + k * .62), w = 6.2832 / L; vec2 q = vec2(cos(a), sin(a)); float f = dot(p, q) * w + t * sqrt(9.8 * w) + bend + k * 1.7, s = sin(f); s = s * .5 + .5; float e = (.055 - k * .006) * (.45 + .9 * texture2D(uNoise, p * .0021 + k * .23).g) * exp(-dist / 1500.); n += q * cos(f) * e * (.6 + .8 * s); sh += s * s * s * e * 6.; } }
        float s2 = .0016 + .0055 * smoothstep(200., 3500., dist) + .004 * wind; vec3 N = normalize(vec3(n.x, 1., n.y));
        vec3 r = reflect(v, N); r.y = abs(r.y); float spread = sqrt(s2) * 2.; float cosv = max(-v.y, .0);
        // unresolved waves tilt toward you more than away: the sky you see in far water is higher than the mirror says
        vec3 sky = vec3(0.); for (int i = 0; i < 4; i++) { float k = float(i); vec3 q = r; q.y += spread * (.35 + k * .55) * (.5 + .5 * smoothstep(0., .1, cosv)); q.x += (k - 1.5) * .02; q = normalize(q); sky += texture2D(uSky, uvFromDir(q)).rgb * (.34 - k * .06); }
        float fr = .02 + .98 * pow(1. - clamp(dot(-v, normalize(N + vec3(-v.x, 0., -v.z) * spread * .8)), 0., 1.), 5.); fr = min(fr, .86 - .18 * wind);
        vec3 amb = texture2D(uSky, uvFromDir(normalize(vec3(.2, .8, .1)))).rgb, deep = amb * vec3(.026, .058, .070) + texture2D(uSky, uvFromDir(normalize(vec3(.9, .25, 0.)))).rgb * vec3(.012, .030, .034);
        float crest = smoothstep(.25, .95, sh * .75 + (a2.x - .5) * .6) * exp(-dist / 1500.) * .7; deep += sunC * vec3(.02, .10, .09) * crest * smoothstep(0., .15, uSun.y + .05) * .6;
        // how deep it is under this wave: the bottom shows, then the edge breaks
        vec2 su = (vec2(p.x, -p.y) + vec2(40., 470.)) / vec2(720., 800.); float dep = 40.; if (su.x > 0. && su.x < 1. && su.y > 0. && su.y < 1.) dep = (.75 - texture2D(uShore, su).r) * 40.;
        float shal = exp(-max(dep, 0.) / 3.4); deep = mix(deep, amb * vec3(.050, .135, .125) + sunC * vec3(.006, .022, .020), shal * .85); n *= 1. - .3 * shal;
        vec3 c = mix(deep, sky, fr);
        // sunlight: every wave that happens to lean the right way
        vec3 h = normalize(uSun - v); vec2 hs = h.xz / max(h.y, .02) - n; float sig = s2 * 1.4 + .0022, g = exp(-dot(hs, hs) / (2. * sig)) / (6.28 * sig); float spark = mix(1., smoothstep(.5, .9, texture2D(uSea, r2 / 2.7 + t * .05).x + (a3.x - .5) * .7) * 3.2, exp(-dist / 900.));
        c += sunC * g * spark * .029 * (.25 + .75 * fr) / max(.12, cosv + .1) * smoothstep(-.02, .03, uSun.y);
        float foam = smoothstep(.25, .9, a1.z + a2.z * .35) * (.35 + a3.z * 2. + (a3.x - .5)) * wind * exp(-dist / 1300.); c = mix(c, amb * .8 + sunC * .06, clamp(foam, 0., .55));
        c+=vec3(.12,.157,.18)*smoothstep(.10,.51,foam)*uRuin;
        if (dep < 14.) { float nn = texture2D(uNoise, p * .021 + t * .004).g, nf = texture2D(uNoise, p * .11 - t * .012).b, ph = dep * .22 - t * .055 + nn * 1.6, ln = pow(1. - abs(fract(ph) - .5) * 2., 7.) * smoothstep(9., 1., dep), wash = smoothstep(1.7 + nn * 1.6, .15, dep); float f2 = clamp((ln * 1.1 + wash) * smoothstep(.30, .62, nf * .7 + nn * .45 + wash * .25), 0., 1.); c = mix(c, amb * .95 + sunC * .10, f2 * .82); }
        // the lights of the city, dragged down the water toward you, sector by sector
        float az = atan(-r.z, r.x), s = (az + .27) / .54 * float(${SECTORS});
        if (s > 0. && s < float(${SECTORS})) { float pw = 0.; for (int i = 0; i < ${SECTORS}; i++) pw += uPow[i] * smoothstep(.75, .25, abs(s - .5 - float(i)));
          float lines = pow(texture2D(uNoise, vec2(az * 7., .2)).g, 4.) * 7.; float reach = exp(-abs(r.y - .012) * 26.);
          c += vec3(1., .62, .3) * lines * pw * reach * uNight * .5 * (1. - uRuin);
          c += vec3(1., .3, .08) * uFire * reach * (exp(-abs(az - .16) * 60.) + exp(-abs(az + .06) * 60.) + .7 * exp(-abs(az - .055) * 60.)) * (.7 + .3 * sin(t * 5. + az * 90.)) * .9; }
        c = mix(c, texture2D(uSky, uvFromDir(normalize(vec3(v.x, .012, v.z)))).rgb, smoothstep(3500., 19000., dist) * .72);
        gl_FragColor = vec4(c, 1.);
      }`,
  })), -990);

  // ---- city
  far.add(...makeCity(u, add));
  far.traverse(o => { o.castShadow = o.receiveShadow = false; });

  const sunDir = new THREE.Vector3();
  let strip = 0, then = 0;
  return {
    far, u, rt, sunDir,
    apply(m) {
      for (const k of ['zen', 'mid', 'hor', 'lit', 'dark', 'sunC', 'haze']) u[k].value.copy(m[k]);
      u.aur.value = m.aur; u.stars.value = m.stars; u.uNight.value = Math.min(1, Math.max(0.05, (7 - m.elev) / 6.2));
      u.uStormCloud.value=m.rain; const e = m.elev * Math.PI / 180; sunDir.set(Math.cos(e) * Math.cos(SUN_AZ), Math.sin(e), -Math.cos(e) * Math.sin(SUN_AZ)); u.uSun.value.copy(sunDir);
    },
    // which two pictures, and how far between them
    show(a, b, t) { const A = pic(a), B = pic(b); u.uPA.value = A[0]; u.uCA.value = A[1]; u.uPB.value = B[0]; u.uCB.value = B[1]; u.uPM.value = t; const g = n => n === 'orbit' ? 0.05 : 1; u.uPG.value = g(a) * (1 - t) + g(b) * t; },
    update(renderer, time, force) {
      // One strip of the sky a frame, never the whole of it at once: a full repaint every
      // third frame cost several times a normal frame, and an uneven frame is a stutter.
      const n = force ? 1 : u.aur.value > 0.01 ? 4 : 24; if (force || strip >= n) strip = 0; if (strip === 0) then = time;
      const x0 = Math.floor(rt.width * strip / n), x1 = Math.ceil(rt.width * (strip + 1) / n); for (const q of [rt, ra]) { q.scissorTest = !force; q.scissor.set(x0, 0, x1 - x0, rt.height); } strip++;
      u.uTime.value = then; const old = renderer.getRenderTarget(); if (u.aur.value > 0.01) { renderer.setRenderTarget(ra); renderer.render(aScene, pCam); } renderer.setRenderTarget(rt); renderer.render(pScene, pCam); renderer.setRenderTarget(old); u.uTime.value = time;
    },
    follow(cam) { dome.position.set(cam.position.x, 0, cam.position.z); },
  };
}

const CITY_X = 10000;
function makeCity(u, add) {
  const r = rng(2060), B = [];
  const push = (x, y, w, d, h, kind = 0) => B.push({ x, y, w, d, h, kind, s: Math.max(0, Math.min(SECTORS - 1, Math.floor((y / CITY_X + 0.27) / 0.54 * SECTORS))), q: r() });
  const prof = y => 1 * Math.exp(-(((y - 420) / 520) ** 2)) + 0.62 * Math.exp(-(((y - 1500) / 330) ** 2)) + 0.42 * Math.exp(-(((y + 900) / 420) ** 2));
  for (let i = 0; i < 620; i++) {
    const y = (r() - 0.5) * 5100 * (0.55 + 0.45 * r()) + 60, x = CITY_X + r() * 1500, p = prof(y);
    push(x, y, 45 + r() * 75, 60, 30 + r() * 75 + p * (60 + r() * r() * 420), 0);
  }
  // the landmarks: the shape you learn in 2060 and recognise in 2280
  const L = [[430, 95, 780, 1], [610, 70, 610, 2], [250, 85, 560, 3], [760, 80, 500, 0], [95, 75, 455, 0], [1480, 80, 430, 2], [1610, 60, 345, 0], [-880, 85, 330, 3], [-60, 60, 400, 0]];
  for (const [y, w, h, k] of L) push(CITY_X - 60, y, w, 70, h, 10 + k);
  B.sort((a, b) => b.x - a.x);
  const pos = [], nor = [], at = [], uvh = [], idx = [];
  const quad = (P, n, b, keep) => { const i0 = pos.length / 3; for (const [x, z, y] of P) { pos.push(x, SEA + z, -y); nor.push(n[0], n[1], n[2]); at.push(b.s, b.q, keep, b.h); uvh.push(y - b.y + b.w / 2 + (n[0] ? 0 : x - b.x), z); } idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
  const block = (b, y0, y1, z0, z1, keep) => {
    const x0 = b.x, x1 = b.x + b.d;
    if (y0 > 0) quad([[x1, z0, y0], [x0, z0, y0], [x0, z1, y0], [x1, z1, y0]], [0, 0, 1], b, keep);
    else quad([[x0, z0, y1], [x1, z0, y1], [x1, z1, y1], [x0, z1, y1]], [0, 0, -1], b, keep);
    quad([[x0, z0, y0], [x0, z0, y1], [x0, z1, y1], [x0, z1, y0]], [-1, 0, 0], b, keep);
  };
  for (const b of B) {
    const L0 = b.y - b.w / 2, R0 = b.y + b.w / 2, mark = b.kind >= 10, k = b.kind - 10;
    // only a few fragments of the tallest survive 220 years
    const keep = mark ? [0.52, 0.1, 0.4, 0.62, 0.08, 0.55, 0.12, 0.7, 0.1][L.findIndex(l => l[0] === b.y)] : (b.q > 0.93 ? 0.3 + b.q * 0.25 : 0.1 + b.q * 0.16);
    if (!mark) { block(b, L0, R0, -8, b.h, keep); if (b.q > 0.6 && b.h > 120) block(b, L0 + b.w * 0.25, R0 - b.w * 0.25, b.h, b.h * 1.12, keep); continue; }
    block(b, L0, R0, -8, b.h * 0.7, keep);
    if (k === 1) { block(b, L0 + 12, R0 - 12, b.h * 0.7, b.h * 0.86, keep); block(b, L0 + 26, R0 - 26, b.h * 0.86, b.h * 0.95, keep); block(b, b.y - 4, b.y + 4, b.h * 0.95, b.h * 1.12, keep); }
    else if (k === 2) { block(b, L0, L0 + b.w * 0.38, b.h * 0.7, b.h, keep); block(b, R0 - b.w * 0.38, R0, b.h * 0.7, b.h * 0.93, keep); }
    else if (k === 3) { for (let i = 0; i < 5; i++) block(b, L0 + i * b.w * 0.08, R0 - i * b.w * 0.1, b.h * (0.7 + i * 0.06), b.h * (0.76 + i * 0.06), keep); }
    else block(b, L0 + 6, R0 - 6, b.h * 0.7, b.h, keep);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(at, 4)); g.setAttribute('aW', new THREE.Float32BufferAttribute(uvh, 2)); g.setIndex(idx);
  const city = add(new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: u,
    vertexShader: /* glsl */`attribute vec4 aB; attribute vec2 aW; uniform float uRuin, uPow[${SECTORS}]; varying vec4 vB; varying vec2 vW; varying vec3 vN, vD; varying float vP;
      void main(){ vB = aB; vN = normal; vec3 p = position; float z = p.y + 60.; vW = aW;
        float keep = aB.w * aB.z; float jag = (fract(sin(aW.x * 1.7 + aB.y * 57.) * 91.) - .5) * .28 * keep;
        p.y = -60. + 1.38 * mix(z, min(z, keep*1.39 + (z > keep ? jag*.96 : 0.)), uRuin); vP = uPow[int(aB.x + .5)]; vD = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */`varying vec4 vB; varying vec2 vW; varying vec3 vN, vD; varying float vP; uniform sampler2D uSky, uNoise; uniform float uRuin, uNight, uTime, aur; uniform vec3 uSun, sunC, dark, hor, haze; ${SKYMAP}
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); vec3 back = texture2D(uSky, uvFromDir(vec3(d.x, .02, d.z))).rgb;
        float side = vN.x < -.5 ? .0 : 1.; vec3 c = mix(dark * .32, dark * .52 + sunC * .10, side * step(0., -vN.z * uSun.z)); 
        c = mix(c, vec3(.018,.028,.043)*(.72+side*.35), uRuin);
        c = mix(c, back, mix(.24, .26, uRuin) * (1. - aur * .45));
        if (uRuin>.5) {
          vec2 cut=floor(vW/vec2(12.,17.));
          float wreck=hash(cut+vB.xy*17.);
          c=mix(c,vec3(.024,.037,.048),.57);
          c+=step(.85,wreck)*vec3(.004,.006,.007);
          c+=vec3(.022,.026,.03)*exp(-max(0.,vD.y)*.019);
        }
        if (uRuin < .5 && vN.x < -.5) {
          vec2 cell = vec2(15., 19.); vec2 q = vW / cell, id = floor(q), f = fract(q); float h = hash(id + vB.xy * 71.);
          float on = step(.42 + .3 * vB.y, h); vec2 fw = fwidth(q); float sharp = smoothstep(.62, .22, max(fw.x, fw.y));
          float lit1 = mix(.36 + .5 * hash(floor(q / 6.) + vB.xy * 13.), on, sharp); float win = mix(.33, step(.18, f.x) * step(f.x, .82) * step(.25, f.y) * step(f.y, .8), sharp);
          vec3 lc = mix(vec3(1., .62, .28), vec3(1., .86, .62), hash(id.yx + 3.)); lc = mix(lc, vec3(.62, .8, 1.), step(.93, h));
          lc = mix(vec3(1., .60, .30), lc, sharp); c += lc * lit1 * win * vP * uNight * mix(.85, 1.05 + .9 * hash(id + 9.), sharp);
          c += vec3(1., .5, .22) * exp(-vW.y / 22.) * .55 * vP * uNight;
        }
        gl_FragColor = vec4(c, 1.); }`,
  })), -970);

  // shore: a low dark strip, street-lit in 2060 and green in 2280
  const strip = []; const sr = rng(77); for (let i = 0; i <= 220; i++) strip.push(8 + 13 * Math.sin(i * 0.31) ** 2 + sr() * 15);
  const sp = [], sa = [], si = [];
  for (let i = 0; i <= 220; i++) { const y = -2950 + i * 27, e = Math.min(1, Math.min(i, 220 - i) / 26); sp.push(CITY_X - 130, SEA - 6, -y, CITY_X - 130, SEA + strip[i] * e, -y); const s = (y / CITY_X + 0.27) / 0.54 * SECTORS; sa.push(s, 0, s, strip[i] * e); if (i < 220) { const k = i * 2; si.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(sa, 2)); sg.setIndex(si);
  const shore = add(new THREE.Mesh(sg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec2 aS; varying vec2 vS; varying vec3 vD; varying float vP; uniform float uPow[${SECTORS}], uRuin; void main(){ vS = aS; vec3 p = position; p.y += uRuin * aS.y * 1.3; vD = p; vP = uPow[int(clamp(aS.x, 0., ${SECTORS - 1}.))]; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vS; varying vec3 vD; varying float vP; uniform sampler2D uSky, uNoise; uniform float uRuin, uNight; uniform vec3 dark, hor; ${SKYMAP} void main(){ vec3 d = normalize(vD); vec3 b = texture2D(uSky, uvFromDir(vec3(d.x, .02, d.z))).rgb;
      vec3 c = mix(dark * .3, vec3(.021,.034,.045), uRuin); c = mix(c, b, .33); float l = pow(texture2D(uNoise, vec2(vS.x * .9, .13)).g, 5.) * 20.; c += vec3(1., .6, .28) * l * vP * uNight * (1. - uRuin) * .8; gl_FragColor = vec4(c, 1.); }` })), -968);

  // fires and smoke, after the grid has gone
  const plumes = [];
  for (const [az, k] of [[0.16, 1], [-0.06, 0.8], [0.055, 0.65]]) {
    const g2 = new THREE.PlaneGeometry(1, 1); const m = add(new THREE.Mesh(g2, new THREE.ShaderMaterial({ uniforms: { ...u, k: { value: k }, sd: { value: az * 31 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D uNoise; uniform float uTime, uFire, uRuin, k, sd; void main(){ vec2 p = vUv; float y = p.y; float cx = .5 + y * .16 + (texture2D(uNoise, vec2(sd, y * .4 - uTime * .008)).r - .5) * .22 * y; float w = .03 + y * .2;
        float n = texture2D(uNoise, vec2(p.x * .7 + sd, y * .6 - uTime * .014)).r; float a = smoothstep(w, w * .2, abs(p.x - cx)) * smoothstep(.95, .25, y) * smoothstep(.0, .03, y) * (.35 + n) ;
        vec3 smoke = mix(vec3(.34, .12, .05), vec3(.045, .03, .045), smoothstep(0., .3, y)); float fl = .75 + .25 * sin(uTime * 7. + sd) * sin(uTime * 4.3);
        float g = exp(-length((p - vec2(.5, .02)) * vec2(9., 22.))) * 2.6 * fl; a = clamp(a, 0., .9) * uFire * (1. - uRuin); gl_FragColor = vec4(smoke * a + vec3(1., .36, .08) * g * uFire * (1. - uRuin), a); }` })), -960);
    m.material.transparent = false; m.material.blending = THREE.CustomBlending; m.material.blendSrc = THREE.OneFactor; m.material.blendDst = THREE.OneMinusSrcAlphaFactor; m.material.blendEquation = THREE.AddEquation;
    m.scale.set(1250 * k, 1500 * k, 1); m.rotation.y = -Math.PI / 2; m.position.set(CITY_X - 200, SEA + 750 * k, -az * CITY_X); plumes.push(m);
  }
  return [city, shore, ...plumes];
}
