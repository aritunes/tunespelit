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

// Both renderers address the same tile in the same orientation.
export function weatherNoise() {
  const W = 512, a = fbm(W, 4, 6, 11), b = fbm(W, 24, 4, 29), c = fbm(W, 3, 5, 47), s = fbm(W, 3, 5, 71, 9, 0.6);
  // four independent noises packed together: ageing, water, clouds and glass all read this
  const nd = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { nd[i * 4] = a[i] * 255; nd[i * 4 + 1] = b[i] * 255; nd[i * 4 + 2] = c[i] * 255; nd[i * 4 + 3] = s[i] * 255; }
  return {data:nd,width:W};
}
