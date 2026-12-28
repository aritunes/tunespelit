// The way in, 2280: a clearing, about ninety metres of coast path, a lookout, a pool, the terrace.
// Pure data and distance: the terrain is shaped by it, the feet stand on it, the wrist draws it.
// Plan metres, like layout.js. CAPSULE_CLEARING is the pack's (20, -80, -10).
export const CLEARING = { x: 20, y: -80, z: -10, r: 9 };
export const LOOKOUT = { x: 28.4, y: -47, z: -5.5, r: 3.4 };
export const POOL = { x: 23.3, y: -34, z: -4.1, r: 2.9 };
export const MAST = { x: 20.9, y: -38.6 };
export const ISOLATOR = [21.35, -38.5, -2.85];
export const LANDER = { x: 26.2, y: -76.2, yaw: -2.62 };
export const DOCK = [25.2, -80.8, -9.3];
export const LAND_AT = { x: 19.2, y: -79.6, z: -10, yaw: 1.22 };
export const HALF = 2.1;                                  // half the width of the path
const KNOTS = [[20, -80, -10], [15.5, -69, -8.7], [18.5, -57, -7.0], [26, -47, -5.5], [24.4, -38.6, -4.1], [22.3, -29.6, -4.1], [18.6, -21, -2.7], [22, -12, -1.35], [26.4, -5.5, -0.35], [26.4, 0.3, -0.06]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const TRAIL = (() => { const P = KNOTS, out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 7; k++) { const t = k / 7; out.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), b[2] + (c[2] - b[2]) * t]); } } out.push(P[P.length - 1]); return out; })();
export const LENGTH = TRAIL.reduce((n, p, i) => i ? n + Math.hypot(p[0] - TRAIL[i - 1][0], p[1] - TRAIL[i - 1][1]) : 0, 0);
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// nearest point of the path: how far off it you are, and how high it is there
export function onTrail(x, y) { let d = Infinity, z = 0; for (let i = 0; i < TRAIL.length - 1; i++) { const a = TRAIL[i], b = TRAIL[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy))), e = Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t); if (e < d) { d = e; z = mix(a[2], b[2], t); } } return { d, z }; }
// below 0 you are on ground meant for feet; above 0, how far outside it
export function edge(x, y) { if (y > 2 || x < -10 || x > 60) return 99; return Math.min(onTrail(x, y).d - HALF, Math.hypot(x - CLEARING.x, y - CLEARING.y) - CLEARING.r, Math.hypot(x - LOOKOUT.x, y - LOOKOUT.y) - LOOKOUT.r); }
export const inPool = (x, y, m = 0) => Math.hypot(x - POOL.x, y - POOL.y) < POOL.r + m;
export function height(x, y) { const t = onTrail(x, y).z, c = Math.hypot(x - CLEARING.x, y - CLEARING.y), l = Math.hypot(x - LOOKOUT.x, y - LOOKOUT.y), p = Math.hypot(x - POOL.x, y - POOL.y); let h = mix(CLEARING.z, t, ss(5, 11, c)); h = mix(LOOKOUT.z, h, ss(3, 6, l)); return h - 0.2 * Math.exp(-((p / 2.3) ** 4)); }
export const isCoast = z => z === 'clearing' || z === 'coast' || z === 'lookout';
export const south = p => p.y < -0.3;                     // nothing is dug under this half of the site
export function coastZone(x, y) { if (y > -0.3 || edge(x, y) > 1.5) return null; return Math.hypot(x - CLEARING.x, y - CLEARING.y) < CLEARING.r ? 'clearing' : Math.hypot(x - LOOKOUT.x, y - LOOKOUT.y) < LOOKOUT.r ? 'lookout' : 'coast'; }

// What the drone can put on the map: [id, name, point, what the helper says]
export const MARKS = [
  ['pool', 'Live cable', [POOL.x, POOL.y, POOL.z + 0.3], 'Marked: a live cable in standing water. The mast beside it has an isolator.'],
  ['terrace', 'Terrace gate', [26.4, 1.5, 2.2], 'Marked: the terrace. One gate, overgrown, not locked.'],
  ['ledge', 'Service ledge', [26.6, 18, 1.2], 'Marked: a service ledge past the terrace. It runs north, round the rock.'],
];
