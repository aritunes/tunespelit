// The surfaces themselves are made ahead of time (art/tex.py, art/ground.py, and art/scan.py from photo scans). What is painted here at load
// is the noise that ages them and the canvases for signs and screens.
import * as THREE from 'three';
import { IMG } from './assets.js';

import { weatherNoise } from './noise.js';
export { rng, fbm } from './noise.js';
const tex = (data, w) => { const t = new THREE.DataTexture(data, w, w, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
export function image(name, srgb = false, wrap = THREE.RepeatWrapping, mip = true) {
  const t = new THREE.Texture(IMG[name]); t.flipY = false; t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 8 : 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function makeSurfaces() {
  const S = {};
  for (const [k, size] of Object.entries({ concrete: 4.8, floor: 5, worn: 5, oak: 2, metal: 2, rust: 2, panel: 2.4, rock: 5, bark: 1, cloth: 0.25, forest: 2.4, moss: 0.9, litter: 1.6, gravel: 1.8 })) S[k] = { map: image(k + '_c', true), normal: image(k + '_n'), size };
  S.epoxy = S.worn; S.grass = S.forest; S.rock.more = S; S.sea = image('sea_n');
  const field = weatherNoise();
  S.noise = tex(field.data, field.width);
  return S;
}

// ---- canvas helpers for signs and screens
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const FONT = '"Avenir Next","Montserrat","Segoe UI","Helvetica Neue",Arial,sans-serif';
