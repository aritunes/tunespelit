// The metric plan proves itself: doors open onto floor on both sides, stairs climb.
import assert from 'node:assert/strict';
import * as CO from '../src/coast.js';
import { zoneAt } from '../src/layout.js';
import { ROOMS, SHAFTS, LIFT, DOORS, LEVEL, STAIR, stairBoxes, stairPath, inBox, LEDGE, BEAM, AT } from '../src/layout.js';
let n = 0;
const box = id => id === 'lift' ? LIFT.b : (ROOMS[id] || SHAFTS[id])?.b;
for (const d of DOORS) {
  const [lo, hi] = d.axis === 'x' ? d.sides : d.sides;
  for (const [i, id] of [lo, hi].entries()) {
    const b = box(id); if (!b) continue;
    const s = (i ? 1 : -1) * 0.3, e = d.w / 2 - 0.02;
    for (const o of [-e, e]) { const p = d.axis === 'x' ? [d.at + s, d.c + o] : [d.c + o, d.at + s]; assert(inBox(b, ...p), `${d.id} does not open into ${id}`); n++; }
  }
}
assert(Math.abs(STAIR.rise * STAIR.rises * STAIR.flights - 15) < 1e-9); n++;
for (const [id, s] of Object.entries(SHAFTS)) {
  assert(Math.abs(STAIR.going * 16 + 2 * STAIR.landing - (s.b[3] - s.b[2])) < 1e-6, id + ' flights fit the shaft'); n++;
  const B = stairBoxes(s), top = (x, y, z) => Math.max(-99, ...B.filter(b => b.k !== 'spine' && inBox(b.b, x, y) && b.b[5] <= z + 0.32).map(b => b.b[5]));
  const P = stairPath(s, 0, -30); let z = 0;
  for (let i = 1; i < P.length; i++) for (let k = 0; k <= 60; k++) {
    const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / 60, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / 60, g = top(x, y, z);
    assert(z - g < 0.36 && g - z < 0.32, `${id} drop of ${(z - g).toFixed(2)} at ${[x, y, z].map(v => v.toFixed(2))}`); z = g;
    const over = B.filter(b => inBox(b.b, x, y) && b.b[4] > z + 0.4 && b.k !== 'spine').map(b => b.b[4] - z);
    assert(Math.min(9, ...over) > 2.0, `${id} headroom ${Math.min(...over).toFixed(2)} at ${[x, y, z]}`); n += 2;
  }
  assert(Math.abs(z + 30) < 1e-6);
}
for (const d of DOORS.filter(d => d.sides.some(s => SHAFTS[s]))) { // every shaft door lands on a floor at its own level
  const s = SHAFTS[d.sides.find(s => SHAFTS[s])], z = LEVEL[d.lv], inn = d.sides[0] in SHAFTS ? -0.35 : 0.35;
  const p = d.axis === 'x' ? [d.at + inn, d.c] : [d.c, d.at + inn];
  assert(stairBoxes(s).some(b => inBox(b.b, ...p) && Math.abs(b.b[5] - z) < 1e-6), d.id + ' has no floor inside the shaft'); n++;
}
for (let i = 1; i < LEDGE.length; i++) assert(Math.abs(LEDGE[i][4] - LEDGE[i - 1][4]) <= 0.3), n++;
assert(BEAM.x0 < LEDGE[3][1] && BEAM.x1 > LEDGE[2][0]); n++;
// where the pack's Graybox_Layout.json puts things (v0.2 prop_sockets); height is the prop's own business
const PACK = { cart: [-8, 8, -15], kit: [-7, 16, -30], rack: [-6, 18, 0], ventAR: [-2, 19.5, 0], ventWP: [9, 10.5, -15], recording: [-5, 14, 1], jig: [-3, 5, -14], printer: [15, 10, -14.15], drawing: [15.8, 11.2, -13.8], solar: [21, 11, -15], core: [-3, 17, -30], atriumLamp: [2, 7, 0], desk: [-7, 4, 0] };
for (const [k, p] of Object.entries(PACK)) { assert(Math.hypot(AT[k][0] - p[0], AT[k][1] - p[1]) < 0.45 && Math.abs(AT[k][2] - p[2]) < 1.7, `${k} is not where the pack puts it`); n++; }
assert(Math.hypot((AT.metal[0] + AT.polymer[0]) / 2 - 13, AT.metal[1] - 12) < 0.1); n++;
for (const [id, h] of Object.entries({ reception: 3.3, archive: 3.3, staff: 3.3, inspection: 3.3, workshop: 4, receiving: 3.4, core: 3.5, east: 3.3, west: 3.3 })) { assert.equal(ROOMS[id].h, h); n++; }
// the way in: the pack's clearing, one continuous path, nowhere too steep, up to the terrace
assert.deepEqual([CO.CLEARING.x, CO.CLEARING.y, CO.CLEARING.z], [20, -80, -10]); n++;
for (let i = 1; i < CO.TRAIL.length; i++) { const a = CO.TRAIL[i - 1], b = CO.TRAIL[i], run = Math.hypot(b[0] - a[0], b[1] - a[1]); assert(run > 0.3 && Math.abs(b[2] - a[2]) / run < 0.25, 'too steep at ' + a); for (const o of [-1, 0, 1]) { const x = a[0] + o * -(b[1] - a[1]) / run * 1.6, y = a[1] + o * (b[0] - a[0]) / run * 1.6; if (y > -0.4) continue; assert(CO.edge(x, y) < 0, 'path pinches at ' + [x, y]); assert(CO.isCoast(zoneAt(x, y, CO.height(x, y)))); n += 2; } n++; }
{ const e = CO.TRAIL.at(-1), t = ROOMS.terrace.b; assert(e[0] > t[0] && e[0] < t[1] && Math.abs(e[1] - t[2]) < 0.5 && Math.abs(e[2]) < 0.2); assert(CO.LENGTH > 80 && CO.LENGTH < 120); n += 2; }
for (let y = -92; y < -0.5; y += 0.5) for (let x = 5; x < 40; x += 0.5) if (CO.edge(x, y) < -0.4 && CO.edge(x + 0.5, y) < -0.4) { assert(Math.abs(CO.height(x, y) - CO.height(x + 0.5, y)) < 0.33, `a step nobody can climb at ${x},${y}`); n++; }
{ const p = CO.POOL, i = CO.ISOLATOR; assert(CO.edge(p.x, p.y) < 0 && Math.hypot(i[0] - p.x, i[1] - p.y) > p.r + 1, 'the isolator is on the dry side'); assert(!CO.inPool(CO.LAND_AT.x, CO.LAND_AT.y)); n += 2; }
console.log(`layout: ${n} checks passed`);
