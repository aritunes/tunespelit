// The surfaces themselves are made ahead of time (art/tex.py, art/ground.py, and art/scan.py from photo scans). What is painted here at load
// is the noise that ages them and the canvases for signs and screens.
import * as THREE from 'three';
import { IMG } from './assets.js';

export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Tileable value-noise fbm in [0,1].
export function fbm(w, cells, oct, seed, sx = 1, sy = 1) {
  const out = new Float32Array(w * w); let amp = 0.5, sum = 0;
  for (let o = 0; o < oct; o++) {
    const cx = Math.max(1, Math.round(cells * sx * 2 ** o)), cy = Math.max(1, Math.round(cells * sy * 2 ** o));
    const r = rng(seed + o * 101), g = new Float32Array(cx * cy).map(r);
    for (let y = 0; y < w; y++) {
      const fy = y / w * cy, iy = fy | 0, ty = fy - iy, vy = ty * ty * (3 - 2 * ty), a = iy * cx, b = ((iy + 1) % cy) * cx;
      for (let x = 0; x < w; x++) {
        const fx = x / w * cx, ix = fx | 0, tx = fx - ix, vx = tx * tx * (3 - 2 * tx), jx = (ix + 1) % cx;
        const p = g[a + ix] + (g[a + jx] - g[a + ix]) * vx, q = g[b + ix] + (g[b + jx] - g[b + ix]) * vx;
        out[y * w + x] += amp * (p + (q - p) * vy);
      }
    }
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
const tex = (data, w) => { const t = new THREE.DataTexture(data, w, w, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
export function image(name, srgb = false, wrap = THREE.RepeatWrapping, mip = true) {
  const t = new THREE.Texture(IMG[name]); t.flipY = false; t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 8 : 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function makeSurfaces() {
  const W = 512, a = fbm(W, 4, 6, 11), b = fbm(W, 24, 4, 29), c = fbm(W, 3, 5, 47), s = fbm(W, 3, 5, 71, 9, 0.6), S = {};
  for (const [k, size] of Object.entries({ concrete: 4.8, floor: 5, worn: 5, oak: 2, metal: 2, rust: 2, panel: 2.4, rock: 5, bark: 1, cloth: 0.25, forest: 2.4, moss: 0.9, litter: 1.6, gravel: 1.8 })) S[k] = { map: image(k + '_c', true), normal: image(k + '_n'), size };
  S.epoxy = S.worn; S.grass = S.forest; S.rock.more = S; S.sea = image('sea_n');
  // four independent noises packed together: ageing, water, clouds and glass all read this
  const nd = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { nd[i * 4] = a[i] * 255; nd[i * 4 + 1] = b[i] * 255; nd[i * 4 + 2] = c[i] * 255; nd[i * 4 + 3] = s[i] * 255; }
  S.noise = tex(nd, W);
  return S;
}

// ---- canvas helpers for signs and screens
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const FONT = '"Avenir Next","Montserrat","Segoe UI","Helvetica Neue",Arial,sans-serif';
