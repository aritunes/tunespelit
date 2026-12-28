// The dark that gathers where things meet: under a crate, behind a robot's heel, between books.
// The baked sheets know the building but not what was put in it afterwards, so this is worked out
// from the picture's own depth, at half size, and it only ever dims light that has bounced.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared } from './materials.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';
export function makeShade(renderer, scene) {
  const half = { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }, depth = new THREE.WebGLRenderTarget(8, 8, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(8, 8, THREE.FloatType) }), a = new THREE.WebGLRenderTarget(8, 8, half), b = new THREE.WebGLRenderTarget(8, 8, half);
  const bare = new THREE.MeshBasicMaterial({ colorWrite: false }), size = new THREE.Vector2();
  const occ = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: depth.depthTexture }, uP: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector2() }, uR: { value: 1.0 } }, vertexShader: VERT, fragmentShader: `
    uniform sampler2D tD; uniform vec4 uP; uniform vec2 uS; uniform float uR; varying vec2 vUv;       // uP: tan of half the view (x, y), near, far
    float zAt(vec2 u) { float d = texture2D(tD, u).x; return uP.z * uP.w / (uP.w - d * (uP.w - uP.z)); }
    vec3 at(vec2 u) { float z = zAt(u); return vec3((u * 2. - 1.) * uP.xy * z, -z); }
    void main() {
      vec3 p = at(vUv); float z = -p.z; if (z > 44.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
      // the surface it lies on, from whichever neighbours are on the same one
      vec2 ex = vec2(uS.x, 0.), ey = vec2(0., uS.y); vec3 l = p - at(vUv - ex), r = at(vUv + ex) - p, d = p - at(vUv - ey), u = at(vUv + ey) - p; vec3 N = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
      float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0., W = 0.; vec2 k = min(vec2(uR) / (z * uP.xy * 2.), vec2(.30));
      for (int i = 0; i < 18; i++) { float f = (float(i) + .5) / 18., q = pow(f, 1.7), t = float(i) * 2.39996323 + phi; vec2 s = vUv + vec2(cos(t), sin(t)) * k * q; vec3 v = at(clamp(s, vec2(.001), vec2(.999))) - p; float L2 = dot(v, v), w = .35 + f; float o = max(0., dot(v, N) * inversesqrt(L2 + 1e-6) - .10 - .0015 * z) * smoothstep(uR * uR * 1.2, uR * uR * .15, L2); sum += o * w; W += w; }
      gl_FragColor = vec4(pow(clamp(1. - sum / W * 3.2, 0., 1.), 1.5), z, 0., 1.);
    }` });
  const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uD: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: `
    uniform sampler2D t; uniform vec2 uD; varying vec2 vUv; void main() { vec2 c = texture2D(t, vUv).xy; float s = c.x, w = 1.; vec2 a1 = texture2D(t, vUv - uD).xy, b1 = texture2D(t, vUv + uD).xy; float slope = (b1.y - a1.y) * .5; slope = abs(slope) < .04 * c.y ? slope : 0.;
      for (int i = -4; i <= 4; i++) { if (i == 0) continue; float k = float(i); vec2 q = texture2D(t, vUv + uD * k).xy; float g = exp(-k * k * .09) * exp(-abs(q.y - c.y - slope * k) / (.012 * c.y + .01)); s += q.x * g; w += g; } gl_FragColor = vec4(s / w, c.y, 0., 1.); }` });
  const quad = new FullScreenQuad(occ), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; shared.uAO.value = white;
  return {
    setSize(w, h) { const x = Math.max(2, Math.ceil(w / 2)), y = Math.max(2, Math.ceil(h / 2)); if (size.x === x && size.y === y) return; size.set(x, y); for (const t of [depth, a, b]) t.setSize(x, y); shared.uAOSize.value.copy(size); },
    look() { const m = new THREE.ShaderMaterial({ uniforms: { t: { value: a.texture } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(texture2D(t, vUv).x), 1.); }' }); renderer.setRenderTarget(null); new FullScreenQuad(m).render(renderer); },
    render(cam) {
      const bg = scene.background, fog = scene.fog, rt = renderer.getRenderTarget(), ac = renderer.autoClear, su = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.autoClear = true; scene.overrideMaterial = bare; scene.background = null; scene.fog = null; cam.layers.set(1); const far = cam.far; cam.far = 46; cam.updateProjectionMatrix();      // nothing further off is drawn: its shade would be smaller than a pixel
      renderer.setRenderTarget(depth); renderer.render(scene, cam); const nf = cam.far; cam.far = far; cam.updateProjectionMatrix(); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; cam.layers.set(0); renderer.shadowMap.needsUpdate = su;
      const ty = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; occ.uniforms.uP.value.set(ty * cam.aspect, ty, cam.near, nf); occ.uniforms.uS.value.set(1 / size.x, 1 / size.y);
      quad.material = occ; renderer.setRenderTarget(a); quad.render(renderer); quad.material = blur; blur.uniforms.t.value = a.texture; blur.uniforms.uD.value.set(1 / size.x, 0); renderer.setRenderTarget(b); quad.render(renderer); blur.uniforms.t.value = b.texture; blur.uniforms.uD.value.set(0, 1 / size.y); renderer.setRenderTarget(a); quad.render(renderer);
      renderer.setRenderTarget(rt); renderer.autoClear = ac; shared.uAO.value = a.texture; shared.uAOOn.value = 1;
    },
  };
}
