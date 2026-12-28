// The view out of the ship: a dark Earth, its thin blue edge, the Sun just past it. One dome, traced
// analytically, so coming down is only a smaller number. The face it shows (150W to 50W, 45S to 45N) is painted by art/earth.py from outlines drawn by hand.
import * as THREE from 'three';
import { SUN } from './ship.js';
import { IMG } from './assets.js';
export function makeSpace(noise) {
  const tex = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const sun = new THREE.Vector3(SUN[0], SUN[2], -SUN[1]), u = { uLand: { value: tex(IMG.earth_c, true) }, uCloud: { value: tex(IMG.earth_a) }, uNoise: { value: noise }, uC: { value: new THREE.Vector3() }, uD: { value: 1.2 }, uM: { value: new THREE.Matrix3() }, uSun: { value: sun }, uTime: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`varying vec3 vD; uniform sampler2D uLand, uCloud, uNoise; uniform vec3 uC, uSun; uniform float uD, uTime; uniform mat3 uM;
      vec4 nz(vec3 p, float s){ vec3 w = pow(abs(normalize(p)), vec3(6.)); w /= w.x + w.y + w.z; return texture2D(uNoise, p.zy * s) * w.x + texture2D(uNoise, p.xz * s + .31) * w.y + texture2D(uNoise, p.xy * s + .67) * w.z; }
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ vec3 d = normalize(vD), o = -uC * uD, col = vec3(0.); float b = dot(o, d), k = b * b - dot(o, o) + 1.; float ds = dot(d, uSun);
        // stars, few and small
        for (int i = 0; i < 2; i++) { float s = i == 0 ? 90. : 210.; vec3 q = d * s, c = floor(q); float h = h3(c); vec3 f = fract(q) - .5; col += step(i == 0 ? .985 : .975, h) * smoothstep(.16, .0, length(f - (vec3(h3(c + 3.), h3(c + 5.), h3(c + 9.)) - .5) * .5)) * mix(vec3(.75, .85, 1.), vec3(1., .85, .7), h3(c + 1.)) * (i == 0 ? .9 : .35); }
        col += vec3(.012, .013, .022) * smoothstep(.35, .7, nz(d, .5).g) * .8;
        vec3 md = normalize(vec3(.80, .42, .43)); float mm = length(d - md); if (mm < .02) { vec3 n = normalize(vec3((d - md) / .02) - md * sqrt(max(0., 1. - mm * mm / .0004))); col = vec3(.9, .88, .84) * (.03 + max(dot(n, uSun), 0.)) * (.7 + .5 * nz(d * 9., 1.).r); }
        float day; vec3 blue = vec3(.16, .42, 1.);
        if (k > 0. && b < 0.) { vec3 n = normalize(o + d * (-b - sqrt(k))), e = uM * n; vec4 w = nz(e, .9), w2 = nz(e, 3.3); float lat = asin(clamp(e.y, -1., 1.)), lon = atan(-e.z, e.x);
          vec2 uv = vec2((lon * 57.29578 + 150.) / 100., (lat * 57.29578 + 45.) / 90.), eg = smoothstep(vec2(.5), vec2(.46), abs(uv - .5)); float in_ = eg.x * eg.y;
          float sn = dot(n, uSun), mu = max(dot(n, -d), 0.); day = smoothstep(-.70, -.05, sn); float glow = smoothstep(-.16, .10, sn);
          // finer than the picture holds, when the ground is close
          vec4 f1 = nz(e, 26.), f2 = nz(e, 90.); float near = smoothstep(1.16, 1.03, uD); vec2 wob = (vec2(f1.r, f1.g) - .5) * .0016 * near;
          vec3 g = texture2D(uLand, uv + wob).rgb; float cl = texture2D(uCloud, uv + wob).r; cl = clamp(cl + (f1.b - .5) * (.10 + .22 * near) * smoothstep(.02, .3, cl) * smoothstep(1., .6, cl) + (f2.g - .5) * .3 * near * smoothstep(.04, .4, cl), 0., 1.) * in_;
          g = mix(vec3(.0045, .017, .046), g, in_); float L = smoothstep(.012, .04, g.r - g.b * .35);
          // cloud stands above the ground: it throws a shade away from the Sun, and its sunward side is the bright one
          vec3 tE = normalize(cross(vec3(0., 1., 0.), e)), tN = cross(e, tE), sE = uM * uSun; vec2 sd = vec2(dot(sE, tE), dot(sE, tN)); sd /= max(length(sd), .001); vec2 st = sd * vec2(.0016 / max(cos(lat), .3), .0018);
          float up = texture2D(uCloud, uv + st).r * in_, dn = texture2D(uCloud, uv - st * .8).r * in_, slope = clamp((cl - up) * 1.3 + (dn - cl) * -.0, -.55, .7);
          g *= 1. - .55 * up * day; vec3 wc = vec3(.80, .82, .86) * (.80 + .22 * cl) * (1. + slope * .55);
          vec3 s = mix(g * vec3(1.5, 1.45, 1.2), wc, cl * .96);
          vec3 lit = vec3(.95, .98, 1.02) * day * .80 + vec3(1.5, .66, .28) * glow * (.6 + .9 * cl); col = s * lit;
          float gl2 = max(dot(reflect(d, n), uSun), 0.); col += vec3(1., .78, .55) * (pow(gl2, 120.) * 1.5 + pow(gl2, 18.) * .10) * (1. - L) * (1. - cl) * glow;
          // a thin blue veil, thicker toward the edge
          float veil = 1. - exp(-.050 / max(mu, .05)); col = mix(col, blue * vec3(.55, .85, 1.) * (.02 + .50 * day), veil * .42);
          float rim = pow(1. - mu, 3.2); col = mix(col, mix(blue, vec3(1., .55, .28), glow * .7 * smoothstep(.93, 1., ds)) * (.10 + .95 * smoothstep(-.52, .12, sn)), rim * .72); }
        else { float r = sqrt(max(dot(o, o) - b * b, 0.)); if (b < 0.) { vec3 n = normalize(o - d * b); float a = exp(-(r - 1.) / .0085), a2 = exp(-(r - 1.) / .0026), sn = dot(n, uSun), l = smoothstep(-.55, .15, sn); col = col * (1. - a) + blue * a * (.06 + 1.5 * l) + mix(vec3(1., .45, .16), vec3(1., .9, .75), a2) * a2 * smoothstep(.72, 1., ds) * 2.4; }
          col += vec3(1., .95, .86) * (smoothstep(.99990, .99997, ds) * 40.); }
        col += vec3(1., .72, .46) * (pow(max(ds, 0.), 900.) * .9 + pow(max(ds, 0.), 60.) * .10);
        gl_FragColor = vec4(col, 1.); }` }));
  dome.renderOrder = -20; dome.frustumCulled = false;
  const U0 = new THREE.Vector3(), F0 = new THREE.Vector3(), R0 = new THREE.Vector3(), m = new THREE.Matrix4(), mw = new THREE.Matrix4();
  // over the Pacific off Ecuador, looking north. `horizon`: how far above straight ahead the edge stands, in degrees.
  const set = (dist, horizon, lat = 3, lon = -92, az = 38) => { u.uD.value = dist; const e = (horizon - Math.asin(1 / dist) * 180 / Math.PI) * Math.PI / 180; u.uC.value.set(Math.cos(e), Math.sin(e), 0); U0.copy(u.uC.value).negate(); F0.set(1, 0, 0).addScaledVector(U0, -U0.x).normalize(); R0.crossVectors(F0, U0);
    const a = lat * Math.PI / 180, l = lon * Math.PI / 180, z = az * Math.PI / 180, V = (x, y, q) => new THREE.Vector3(x, y, q), U = V(Math.cos(a) * Math.cos(l), Math.sin(a), -Math.cos(a) * Math.sin(l)), E = V(-Math.sin(l), 0, -Math.cos(l)), No = V(-Math.sin(a) * Math.cos(l), Math.cos(a), Math.sin(a) * Math.sin(l));
    const F = No.clone().multiplyScalar(Math.cos(z)).addScaledVector(E, Math.sin(z)), Rr = E.clone().multiplyScalar(Math.cos(z)).addScaledVector(No, -Math.sin(z)); m.makeBasis(U, F, Rr); mw.makeBasis(U0, F0, R0).transpose(); m.multiply(mw); u.uM.value.setFromMatrix4(m); };
  set(1.2, 4.5); return { dome, u, set };
}
