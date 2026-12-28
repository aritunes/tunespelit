// What hangs, drifts and lives in the air: motes, falling leaves, gulls, and the dark
// line where a thing meets the floor. None of it is gameplay; all of it is cheap.
import * as THREE from 'three';
import { rng } from './textures.js';
import { shared } from './materials.js';

export function makeAir(scene, W) {
  const A = {}, q = rng(909), attr = (g, n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));

  // ---- motes: one box of dust that wraps round whoever is breathing it
  { const N = 900, p = [], s = []; for (let i = 0; i < N; i++) { p.push(q(), q(), q()); s.push(q()); } const g = new THREE.BufferGeometry(); attr(g, 'position', p, 3); attr(g, 'aS', s, 1);
    A.u = { uTime: shared.uTime, uSunDir: shared.uSunDir, uC: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(1, 0, 0) }, uLamp: { value: 0 }, uAmb: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uAmt: { value: 1 }, uPx: { value: 700 } };
    A.motes = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: A.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aS; uniform vec3 uC, uDir, uAmb, uSun, uSunDir; uniform float uTime, uLamp, uAmt, uPx; varying vec3 vC;
        void main(){ const float L = 9.; float h = fract(aS * 71.3); vec3 p = position * L + vec3(sin(uTime * .11 + h * 40.), -.05 - .05 * h, cos(uTime * .09 + h * 30.)) * vec3(.5, uTime, .5) + vec3(uTime * .035, 0., 0.);
          p = mod(p - uC, L) - L * .5; float d = length(p); vec3 v = p / max(d, .01);
          float fade = smoothstep(.25, .9, d) * smoothstep(L * .5, L * .28, d) * step(h, uAmt);
          float cone = smoothstep(.72, .93, dot(v, uDir)) * uLamp / (1. + d * d * .22);
          vC = (uAmb * .5 + uSun * (.05 + .95 * pow(max(dot(v, uSunDir), 0.), 5.)) + vec3(1., .93, .82) * cone) * fade * (.4 + .6 * h);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + uC, 1.); gl_PointSize = clamp(uPx * (.004 + .007 * aS * aS) / d, 1.1, 5.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float a = smoothstep(.5, .1, length(gl_PointCoord - .5)); gl_FragColor = vec4(vC * a, 1.); }' }));
    A.motes.frustumCulled = false; scene.add(A.motes); W.dust = A.motes; }

  // ---- leaves coming down through the broken roof
  { const N = 46, p = [], o = [], r = [], idx = []; for (let i = 0; i < N; i++) { const c = [0.8 + q() * 23.4, q() * 7.6, -(0.6 + q() * 12.8)], h = [q(), q(), q()]; for (const [a, b] of [[-1, 0], [0, -0.45], [1, 0], [0, 0.45]]) { p.push(a * 0.045, 0, b * 0.045); o.push(...c); r.push(...h); } const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); attr(g, 'position', p, 3); attr(g, 'aO', o, 3); attr(g, 'aR', r, 3); g.setIndex(idx);
    A.leaves = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, uAmb: A.u.uAmb, uSun: A.u.uSun },
      vertexShader: `attribute vec3 aO, aR; uniform float uTime; uniform vec3 uAmb, uSun; varying vec3 vC; mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
        void main(){ float t = uTime * (.16 + .12 * aR.x), y = mod(aO.y - t * 1.6, 9.) - .02, air = smoothstep(0., .1, y); vec3 p = position * (.7 + aR.y * .8); float w = uTime * (1. + aR.z) + aR.x * 40.;
          p.xy *= rot(sin(w * 1.3) * 1.1 * air); p.zy *= rot(cos(w) * .9 * air); p.xz *= rot(aR.y * 6.3 + w * .3 * air); vec3 c = vec3(aO.x + sin(w * .7) * .35 * air, max(y, .012), aO.z + cos(w * .53) * .35 * air);
          vC = mix(vec3(.30, .30, .07), vec3(.42, .30, .08), aR.z) * (uAmb * 1.1 + uSun * .5 * (.4 + .6 * abs(sin(w)))); gl_Position = projectionMatrix * viewMatrix * vec4(p + c, 1.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }' }));
    A.leaves.frustumCulled = false; A.leaves.userData.tag = '2280'; W.groups.L1.add(A.leaves); }

  // ---- gulls over the bay. They are the first to go.
  { const p = [], o = [], r = [], idx = [], B = [[0.40, 0, 0], [0.12, 0, 0.075], [0.12, 0, -0.075], [-0.24, 0, 0.045], [-0.24, 0, -0.045], [-0.44, 0.09, 0], [-0.44, -0.09, 0], [0.10, 0, -0.06]]; for (const s of [-1, 1]) B.push([0.15, 0.05 * s, 0], [-0.10, 0.05 * s, 0], [0.24, 0.42 * s, 0], [0.03, 0.44 * s, 0], [-0.02, 0.80 * s, 0], [-0.10, 0.76 * s, 0], [-0.26, 1.10 * s, 0]);   // a spindle, a fan of a tail, wings with an elbow in them
    const F = [0, 1, 7, 1, 3, 7, 3, 4, 7, 3, 5, 6]; for (const k of [8, 15]) F.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4, k + 4, k + 5, k + 6);
    for (let i = 0; i < 17; i++) { const c = [[78, -4, -14], [150, 6, 30], [60, 9, 46]][i % 3], h = [q(), q(), q()], c1 = [c[0] + q() * 16, c[1] + q() * 9, c[2] + q() * 14], k = i * B.length; for (const [x, t, z] of B) { p.push(x, t, z); o.push(...c1); r.push(...h); } idx.push(...F.map(n => n + k)); }
    const g = new THREE.BufferGeometry(); attr(g, 'position', p, 3); attr(g, 'aO', o, 3); attr(g, 'aR', r, 3); g.setIndex(idx); A.gullU = { uTime: shared.uTime, uCol: { value: new THREE.Color() }, uGo: { value: 0 } };
    A.gulls = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: A.gullU, vertexShader: `attribute vec3 aO, aR; uniform float uTime, uGo; varying float vT;
        void main(){ float w = .12 + .07 * aR.x, a = uTime * w + aR.y * 6.28, R = 14. + 26. * aR.z, dirn = aR.x > .5 ? 1. : -1.; vec3 c = aO + vec3(cos(a) * R, sin(a * 2.3) * 2.5 + uGo * 60., sin(a) * R * dirn) + vec3(1., 0., .6) * uGo * 260.;
          vec2 f = normalize(vec2(-sin(a), cos(a) * dirn)); float beat = sin(uTime * (7. + 3. * aR.x) + aR.y * 20.) * smoothstep(-.2, .5, sin(uTime * .5 + aR.z * 20.) + uGo) * .42 + .2; vec3 p = position; float lat = p.y, t = abs(p.y), b2 = sin(uTime * (7. + 3. * aR.x) + aR.y * 20. - .9) * smoothstep(-.2, .5, sin(uTime * .5 + aR.z * 20.) + uGo) * .5 - .16, hgt = p.z + min(t, .43) * (beat + .12) + max(t - .43, 0.) * (beat * .5 + b2); p.z = lat; p.y = hgt;
          vec3 q = vec3(f.x * p.x - f.y * p.z, p.y + p.z * .22, f.y * p.x + f.x * p.z) * .66; vT = t; gl_Position = projectionMatrix * viewMatrix * vec4(c + q, 1.); }`,
      fragmentShader: 'uniform vec3 uCol; varying float vT; void main(){ gl_FragColor = vec4(uCol * mix(.62, .22, smoothstep(.76, .84, vT)), 1.); }' }));
    A.gulls.frustumCulled = false; W.groups.ext.add(A.gulls); }

  // ---- contact: things that stand on the floor darken it
  { const sets = {}; for (const s of W.solids) { const b = s.b, w = b[1] - b[0], d = b[3] - b[2], h = b[5] - b[4]; if (s.door || s.lift || s.need || w < 0.12 || d < 0.12 || w > 4.4 || d > 4.4 || h < 0.12 || h > 2.4) continue; const lv = [['L1', 0], ['B1', -15], ['B2', -30]].find(l => Math.abs(b[4] - l[1]) < 0.06); if (!lv || (lv[0] === 'L1' && b[0] > 24.8)) continue; (sets[lv[0] + '|' + s.tag] ||= []).push(s.b); }
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'attribute vec2 aP, aH; varying vec2 vP, vH; void main(){ vP = aP; vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vP, vH; void main(){ vec2 e = abs(vP) - vH; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.); gl_FragColor = vec4(0., 0., 0., .62 * exp(-max(d, 0.) / .15) * smoothstep(.7, .3, d)); }' });
    A.contacts = []; for (const [k, L] of Object.entries(sets)) { const [g, tag] = k.split('|'), p = [], P = [], H = [], idx = []; for (const b of L) { const x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2, hx = (b[1] - b[0]) / 2, hy = (b[3] - b[2]) / 2, n = p.length / 3, M = 0.7; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = i * (hx + M), py = j * (hy + M); p.push(x + px, b[4] + 0.005, -(y + py)); P.push(px, py); H.push(hx, hy); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const ge = new THREE.BufferGeometry(); attr(ge, 'position', p, 3); attr(ge, 'aP', P, 2); attr(ge, 'aH', H, 2); ge.setIndex(idx); const o = new THREE.Mesh(ge, m); o.userData.tag = tag; o.renderOrder = 1; W.groups[g].add(o); A.contacts.push(o); } }

  // ---- rain: streaks in a box that travels with you, kept out from under what is still roof
  { const N = 24500, g = new THREE.InstancedBufferGeometry(), r = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) r[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = N;
    A.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, uRain: shared.uRain, uC: A.u.uC, uAmb: A.u.uAmb, uDir: A.u.uDir, uLamp: A.u.uLamp, uPx: A.u.uPx },
      vertexShader: `attribute vec4 aR; uniform float uTime, uRain, uPx; uniform vec3 uC; varying float vA; varying vec2 vQ; varying vec3 vW;
        void main(){ vec3 B = vec3(21., 12., 21.), wind = vec3(-.105 - .086 * aR.x, -1., .12); float sp = 7.5 + aR.w * 2.5; vec3 p = aR.xyz * B + wind * uTime * sp;
          float gust=.86*uTime;
          p.x+=.38*sin(gust);
          wind.x+=.33*cos(gust)/sp; p = mod(p - uC + B * .5, B) - B * .5 + uC; float len = .046 + aR.w * .087; vec3 a = -normalize(wind); vec3 v = p + a * position.y * len; float d = length(v - uC);
          vec3 s = normalize(cross(a, v - uC)); v += s * position.x * max(.00092, d * .79 / uPx); vA = min(.8, .0012 / (d * 1.7 / uPx) + .24) * (1.-smoothstep(7.,10.4,d)) * smoothstep(1.2,2.8,d) * step(aR.y * .98 + .01, uRain); vQ = position.xy; vW = v;
          bool room = v.x > -20. && v.x < 25. && v.z > -26. && v.z < .0 && v.y < 8.2; bool open = v.x > .4 && v.z > -10.7 && !(v.x > 14.4 && v.x < 19. && v.z < -10.2) && fract(sin(dot(floor(v.xz * vec2(.64, .57)), vec2(12.9, 78.2))) * 4375.5) > .30;
          if ((room && !open) || v.y < (v.x > 25. ? -.1 : .0) && room) vA = 0.; gl_Position = vA <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(v, 1.); }`,
      fragmentShader: `uniform vec3 uAmb, uDir, uC; uniform float uLamp; varying float vA; varying vec2 vQ; varying vec3 vW; void main(){ vec3 d = vW - uC; float L = length(d), c = smoothstep(.80, .97, dot(d / L, normalize(uDir))) * uLamp * 3.2 / (1. + L * L * .4); float a = vA * (1. - vQ.x * vQ.x) * sin(vQ.y * 3.14159) * .69; gl_FragColor = vec4(uAmb * 7. + vec3(.08,.14,.21) + vec3(.85,.90,.92) * min(1.35,c * 1.8), a * min(1., .5 + c * 2.4)); }` }));
    A.rain.frustumCulled = false; A.rain.renderOrder = 6; A.rain.visible = false; scene.add(A.rain); A.wet = k => { shared.uRain.value = k; A.rain.visible = k > 0.01; }; }
  A.setEra = (era, branch, present) => { for (const o of [...A.contacts, A.leaves]) o.visible = present(o.userData.tag, era, branch); };
  return A;
}
