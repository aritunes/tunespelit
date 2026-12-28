// People and robots, modelled as soft solids and skinned once, the first time one is
// needed. The game is first person: a figure is only ever seen on the title and end
// pictures. Units are metres; x is the figure's left, y is up, z is the way it faces.
import * as THREE from 'three';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
// a limb: a cone with round ends
const limb = (a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / bb)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); }; };
const egg = (c, r) => { const m = Math.min(...r); return (x, y, z) => { const k = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return (k - 1) * m * (k < 1 ? 1 : 0.9); }; };
const slab = (c, h, r, tilt = 0) => { const s = Math.sin(tilt), k = Math.cos(tilt); return (x, y, z) => { const X = x - c[0], Y = y - c[1], Z = z - c[2], y2 = Y * k - Z * s, z2 = Y * s + Z * k, qx = Math.abs(X) - h[0] + r, qy = Math.abs(y2) - h[1] + r, qz = Math.abs(z2) - h[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; }; };
const blend = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
const both = f => (x, y, z) => f(Math.abs(x), y, z);
const above = (f, h, k = 0.01) => (x, y, z) => smax(f(x, y, z), h - y, k), below = (f, h, k = 0.01) => (x, y, z) => smax(f(x, y, z), y - h, k);
const cut = (f, g, k = 0.008) => (x, y, z) => smax(f(x, y, z), -g(x, y, z), k);
// cloth: folds that gather where a sleeve or a trouser leg bends
const folds = (f, amp, fy = 34, tw = 9) => (x, y, z) => f(x, y, z) + amp * (Math.sin(y * fy + x * tw + Math.sin(z * 17) * 1.4) * 0.6 + Math.sin(y * fy * 0.43 - z * tw * 2.1 + x * 21) * 0.5);

// surface nets: one vertex in every cell the skin passes through, joined to its neighbours
export function skin(f, lo, hi, s) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [X, Y, Z] = n, V = new Float32Array(X * Y * Z), at = (i, j, k) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) V[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(X * Y * Z).fill(-1), pos = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) { let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / e) * s, lo[1] + (j + y / e) * s, lo[2] + (k + z / e) * s); }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? idx.push(a, d, b, a, e, d) : idx.push(a, b, d, a, d, e); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const v = V[at(i, j, k)] < 0;
    if (v !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const nor = [], h = s * 0.6;
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), d = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(a, b, d) || 1; nor.push(a / l, b / l, d / l); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}
// a stitched line pressed into cloth, along a plane through p
const seam = (f, axis, at, w = 0.006, d = 0.006) => (x, y, z) => { const v = f(x, y, z); if (v > 0.05 || v < -0.05) return v; const q = (axis === 'y' ? y : axis === 'x' ? x : z) - at; return v + d * Math.exp(-q * q / (w * w)); };
const wh = (y = 0, h = 1.95, x = 0.5, z = 0.42) => [[-x, y, -z], [x, h, z]];

// The Founder: a field parka to mid-thigh, hands in its pockets, hood down.
export function founder() {
  const coat = folds(blend(0.09, slab([0, 1.19, 0], [0.190, 0.27, 0.112], 0.095), slab([0, 0.90, 0.0], [0.188, 0.19, 0.124], 0.07), both(limb([0.175, 1.425, -0.005], [0.265, 1.14, -0.05], 0.074, 0.060)), both(limb([0.265, 1.14, -0.05], [0.205, 0.93, 0.07], 0.060, 0.053))), 0.0062, 41, 13);
  const hood = blend(0.03, cut(egg([0, 1.455, -0.085], [0.135, 0.088, 0.082]), egg([0, 1.53, -0.055], [0.098, 0.070, 0.062]), 0.02), cut(limb([0, 1.44, -0.01], [0, 1.535, -0.006], 0.086, 0.080), limb([0, 1.40, -0.004], [0, 1.62, -0.004], 0.046, 0.048), 0.012));
  const legs = folds(both(blend(0.05, limb([0.10, 0.86, 0], [0.112, 0.48, 0.012], 0.105, 0.078), limb([0.112, 0.48, 0.012], [0.118, 0.13, -0.01], 0.078, 0.068))), 0.0055, 27);
  const boots = both(blend(0.03, limb([0.12, 0.17, -0.012], [0.12, 0.07, -0.012], 0.064, 0.058), below(slab([0.125, 0.055, 0.055], [0.053, 0.055, 0.145], 0.045), 0.12)));
  const head = blend(0.03, egg([0, 1.685, 0.012], [0.077, 0.113, 0.094]), limb([0, 1.50, -0.012], [0, 1.60, -0.006], 0.056, 0.054), both(egg([0.079, 1.672, -0.002], [0.012, 0.031, 0.020])));
  const hair = folds(cut(blend(0.02, egg([0, 1.708, -0.004], [0.083, 0.098, 0.101]), egg([0, 1.655, -0.050], [0.070, 0.066, 0.052])), slab([0, 1.64, 0.115], [0.2, 0.115, 0.07], 0.02)), 0.0028, 120, 95);
  return [['coat', skin(blend(0.018, seam(seam(seam(coat, 'y', 1.335, 0.007, 0.007), 'y', 1.005, 0.010, 0.010), 'x', 0, 0.005, 0.005), hood), ...wh(0.66, 1.62), 0.0125)], ['trousers', skin(above(legs, 0.10), ...wh(0.05, 1.02), 0.0125)], ['boots', skin(boots, ...wh(-0.03, 0.27), 0.011)], ['face', skin(head, ...wh(1.44, 1.85, 0.16, 0.18), 0.009)], ['hair', skin(hair, ...wh(1.52, 1.87, 0.17, 0.2), 0.009)]];
}
// The Inheritor: a patched expedition suit, a pack, her helmet under one arm.
export function inheritor() {
  const suit0 = folds(blend(0.08, slab([0, 1.16, 0.005], [0.180, 0.26, 0.120], 0.10), slab([0, 0.90, 0], [0.172, 0.13, 0.125], 0.10), both(limb([0.165, 1.345, 0], [0.245, 1.09, -0.045], 0.070, 0.062)), limb([-0.245, 1.09, -0.045], [-0.235, 0.86, 0.045], 0.062, 0.050), limb([0.245, 1.09, -0.045], [0.285, 0.93, 0.13], 0.062, 0.050), both(limb([0.095, 0.86, 0], [0.108, 0.47, 0.014], 0.108, 0.087)), both(limb([0.108, 0.47, 0.014], [0.112, 0.19, -0.008], 0.087, 0.080))), 0.0078, 31, 12), suit = seam(seam(suit0, 'x', 0, 0.005, 0.006), 'y', 0.70, 0.007, 0.007);
  const trim = blend(0.012, both(slab([0.110, 0.50, 0.082], [0.058, 0.080, 0.022], 0.02)), slab([0, 1.00, 0], [0.188, 0.026, 0.138], 0.024), limb([-0.075, 1.425, 0], [0.075, 1.425, 0], 0.062, 0.062), both(limb([0.105, 1.42, 0.075], [0.110, 1.04, 0.128], 0.021, 0.021)));
  const bag = folds(slab([0, 1.185, -0.205], [0.148, 0.190, 0.082], 0.028), 0.0045, 31, 17), lid = folds(slab([0, 1.405, -0.200], [0.156, 0.040, 0.092], 0.022), 0.003, 40), roll = folds(limb([-0.165, 0.955, -0.205], [0.165, 0.955, -0.205], 0.060, 0.060), 0.004, 60, 45);
  const strap = x0 => slab([x0, 1.20, -0.205], [0.013, 0.262, 0.093], 0.006), band = slab([0, 1.10, -0.205], [0.1545, 0.011, 0.088], 0.006), pocket = slab([0, 1.155, -0.290], [0.090, 0.085, 0.020], 0.014), flask = limb([0.182, 1.06, -0.200], [0.182, 1.20, -0.200], 0.036, 0.036), buckle = both(slab([0.082, 1.335, -0.300], [0.017, 0.012, 0.007], 0.003));
  const pack = (x, y, z) => Math.min(bag(x, y, z), lid(x, y, z), roll(x, y, z), strap(-0.082)(x, y, z), strap(0.082)(x, y, z), band(x, y, z), pocket(x, y, z), flask(x, y, z), buckle(x, y, z));
  const hs = egg([0.330, 0.985, 0.055], [0.136, 0.148, 0.146]), helm = (x, y, z) => Math.min(cut(hs, slab([0.330, 0.935, 0.055], [0.3, 0.006, 0.3], 0.002), 0.004)(x, y, z), slab([0.330, 0.858, 0.055], [0.104, 0.022, 0.108], 0.018)(x, y, z), limb([0.330, 1.136, 0.02], [0.330, 1.136, 0.09], 0.012, 0.012)(x, y, z));
  const boots = both(blend(0.03, limb([0.114, 0.23, -0.01], [0.114, 0.08, -0.01], 0.075, 0.066), below(slab([0.118, 0.055, 0.050], [0.058, 0.055, 0.145], 0.045), 0.12)));
  const head = blend(0.03, egg([0, 1.585, 0.012], [0.070, 0.106, 0.088]), limb([0, 1.42, -0.01], [0, 1.50, -0.004], 0.047, 0.045));
  const hair = folds(cut(blend(0.025, egg([0, 1.612, -0.012], [0.086, 0.100, 0.102]), egg([0, 1.665, -0.105], [0.050, 0.048, 0.048]), both(limb([0.074, 1.58, 0.025], [0.070, 1.50, 0.030], 0.013, 0.006))), slab([0, 1.545, 0.115], [0.062, 0.105, 0.075], 0.02)), 0.004, 95, 80);
  return [['suit', skin(above(suit, 0.12), ...wh(0.07, 1.47), 0.0125)], ['trim', skin(trim, ...wh(0.36, 1.52), 0.011)], ['pack', skin(pack, [-0.26, 0.86, -0.36], [0.26, 1.50, -0.06], 0.0085)], ['helmet', skin(helm, [0.15, 0.7, -0.14], [0.52, 1.18, 0.26], 0.012)], ['boots', skin(boots, ...wh(-0.03, 0.33), 0.011)], ['face', skin(head, ...wh(1.38, 1.73, 0.15, 0.17), 0.009)], ['hairF', skin(hair, ...wh(1.44, 1.76, 0.17, 0.22), 0.009)]];
}
// The exhibition robot: pale shells over a dark frame. Shells never touch, joints show.
export function robotParts() {
  const P = both,
    head = cut(egg([0, 1.665, 0.008], [0.088, 0.118, 0.106]), slab([0, 1.660, 0.105], [0.070, 0.050, 0.046], 0.034)),
    chest = cut(blend(0.05, slab([0, 1.315, 0.012], [0.165, 0.125, 0.098], 0.085), slab([0, 1.19, 0.010], [0.112, 0.07, 0.082], 0.06)), both(slab([0.0, 1.33, 0.118], [0.004, 0.16, 0.03], 0.003))),
    hip = slab([0, 0.955, 0.004], [0.128, 0.052, 0.088], 0.046), sh = P(egg([0.232, 1.385, 0], [0.064, 0.070, 0.068])),
    arm = P(limb([0.252, 1.295, 0], [0.268, 1.165, -0.004], 0.047, 0.039)), fore = P(limb([0.275, 1.045, 0.004], [0.268, 0.875, 0.034], 0.043, 0.031)),
    thigh = P(limb([0.098, 0.835, 0.006], [0.106, 0.590, 0.012], 0.077, 0.057)), shin = P(limb([0.108, 0.430, 0.012], [0.112, 0.170, -0.008], 0.058, 0.040)), foot = P(cut(slab([0.114, 0.045, 0.045], [0.046, 0.045, 0.118], 0.036), slab([0.114, 0.052, 0.098], [0.08, 0.004, 0.2], 0.003)));
  const u = (...f) => (x, y, z) => { let d = 9; for (const g of f) d = Math.min(d, g(x, y, z)); return d; };
  const frame = u(egg([0, 1.662, 0.018], [0.078, 0.100, 0.098]), limb([0, 1.45, -0.012], [0, 1.60, 0], 0.036, 0.032), limb([0, 1.22, -0.004], [0, 0.95, -0.004], 0.058, 0.062), P(limb([0.12, 1.385, 0], [0.235, 1.385, 0], 0.040, 0.040)), P(limb([0.242, 1.36, 0], [0.272, 1.10, 0], 0.029, 0.029)), P(egg([0.272, 1.098, 0], [0.036, 0.040, 0.038])), P(limb([0.272, 1.09, 0], [0.267, 0.86, 0.036], 0.024, 0.022)), P(blend(0.01, egg([0.266, 0.815, 0.044], [0.021, 0.044, 0.034]), limb([0.262, 0.785, 0.060], [0.256, 0.725, 0.066], 0.011, 0.008), limb([0.270, 0.780, 0.044], [0.265, 0.712, 0.046], 0.011, 0.008), limb([0.270, 0.785, 0.028], [0.266, 0.722, 0.028], 0.011, 0.008))), P(egg([0.090, 0.895, 0], [0.058, 0.060, 0.062])), P(limb([0.098, 0.88, 0.004], [0.107, 0.510, 0.010], 0.036, 0.036)), P(egg([0.107, 0.510, 0.012], [0.046, 0.050, 0.052])), P(limb([0.108, 0.50, 0.010], [0.113, 0.09, -0.012], 0.029, 0.026)), P(egg([0.113, 0.095, -0.010], [0.033, 0.036, 0.040])));
  return [['shell', skin(u(head, chest, hip, sh, arm, fore, thigh, shin, foot), ...wh(-0.03, 1.82, 0.36, 0.2), 0.0125)], ['frame', skin(frame, ...wh(0.03, 1.80, 0.36, 0.17), 0.0125)]];
}
// What is left in the second pod: bones, and an old mission suit. Still, and nothing more.
export function remains() {
  const u = (...f) => (x, y, z) => { let d = 9; for (const g of f) d = Math.min(d, g(x, y, z)); return d; }, B = both;
  const rib = (y0, rx, rz) => (x, y, z) => { const k = Math.hypot(x / rx, z / rz), e = (k - 1) * Math.min(rx, rz); return Math.hypot(e, y - y0 + z * 0.34) - 0.0078; };
  const skull = cut(cut(blend(0.03, egg([0, 1.625, 0.0], [0.074, 0.098, 0.094]), slab([0, 1.565, 0.045], [0.046, 0.034, 0.036], 0.02)), B(egg([0.031, 1.612, 0.092], [0.021, 0.019, 0.034])), 0.006), egg([0, 1.578, 0.094], [0.010, 0.017, 0.022]), 0.004), jaw = cut(slab([0, 1.518, 0.042], [0.042, 0.017, 0.038], 0.014), slab([0, 1.538, 0.07], [0.05, 0.004, 0.04], 0.002), 0.003);
  const ribs = [0, 1, 2, 3, 4, 5].map(i => rib(1.405 - i * 0.037, 0.098 + Math.min(i, 3) * 0.012, 0.066 + Math.min(i, 3) * 0.006));
  const bone = u(skull, jaw, limb([0, 1.5, -0.03], [0, 0.98, -0.04], 0.019, 0.022), slab([0, 1.34, 0.078], [0.017, 0.075, 0.008], 0.007), B(limb([0.015, 1.425, 0.055], [0.155, 1.44, -0.01], 0.009, 0.010)), ...ribs, B(limb([0.225, 0.93, 0.03], [0.232, 0.875, 0.045], 0.017, 0.022)), ...[-2, -1, 0, 1, 2].map(i => B(limb([0.232 + i * 0.011, 0.875, 0.045], [0.236 + i * 0.017, 0.775 + Math.abs(i) * 0.012, 0.035], 0.0075, 0.005))));
  const cloth = folds(cut(u(blend(0.05, slab([0, 1.20, -0.012], [0.170, 0.235, 0.070], 0.055), slab([0, 0.93, -0.01], [0.155, 0.075, 0.070], 0.055)), B(limb([0.185, 1.405, -0.01], [0.235, 1.17, -0.012], 0.050, 0.040)), B(limb([0.235, 1.17, -0.012], [0.225, 0.945, 0.025], 0.040, 0.034))), blend(0.02, egg([0, 1.36, 0.10], [0.072, 0.155, 0.10]), egg([0.03, 1.24, 0.11], [0.03, 0.09, 0.07])), 0.006), 0.006, 43, 15);
  const legs = folds(B(blend(0.04, limb([0.085, 0.88, -0.005], [0.105, 0.50, 0.01], 0.066, 0.048), limb([0.105, 0.50, 0.01], [0.112, 0.17, -0.01], 0.048, 0.044))), 0.006, 31), belt = slab([0, 0.99, -0.01], [0.166, 0.021, 0.078], 0.012), boots = B(blend(0.03, limb([0.114, 0.20, -0.01], [0.114, 0.07, -0.01], 0.056, 0.052), slab([0.118, 0.045, 0.05], [0.046, 0.045, 0.125], 0.035)));
  return [['bone', skin(bone, [-0.32, 0.74, -0.12], [0.32, 1.76, 0.15], 0.0085)], ['old', skin(u(cloth, legs), [-0.34, 0.1, -0.14], [0.34, 1.5, 0.12], 0.0125)], ['strap', skin(u(belt, boots), [-0.24, -0.03, -0.14], [0.24, 1.05, 0.22], 0.0125)]];
}
