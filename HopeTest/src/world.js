// The building. One set of rooms, doors and stairs from layout.js; everything that
// differs between 2060 and 2280 is a tagged group switched by setEra().
import * as THREE from 'three';
import { furnishWelcome } from './welcome.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOMS, SHAFTS, LIFT, DOORS, LEVEL, LEDGE, BEAM, AT, SEA, stairBoxes, STAIR } from './layout.js';
import { Builder, PLACES, SHEET, shared, surfaceMaterial } from './materials.js';
import { canvasTex, FONT, rng } from './textures.js';
import { makeFlora } from './flora.js';
import { plant } from './green.js';
import { quality } from './quality.js';
import { CAMPUS, CAMPUS_LINES } from './names.js';
import * as CO from './coast.js';
import { makeShip } from './shipset.js';
import { makeAir } from './air.js';
import { drawing } from './drawings.js';
import { makeLibrary, peopleArchive } from './library.js'; import { crewPhoto, dressArchive, dressDesk, freightLeaf, infoStand } from './dressing.js';
import { founder, inheritor } from './figure.js'; import { parts, pose, POSES, paint, build as sculpted, LANDER_SKIN } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, z, -y);          // plan -> three
const T = 0.12;                                               // each room's own half of a wall
// tag -> is it present?  'all' '2060' '2280' 'WP' '!WP' 'AR' '!AR'
export const present = (tag, era, br) => tag === 'all' || (tag === '2060' ? era === 2060 : era === 2280 && (tag === '2280' || (tag[0] === '!' ? br !== tag.slice(1) : br === tag)));

export function makeWorld(scene, S) {
  const W = { solids: [], groups: {}, emitters: [], doors: {}, circuits: {}, dyn: {}, mats: {} };
  const root = W.root = new THREE.Group(); scene.add(root);
  for (const k of ['L1', 'B1', 'B2', 'stairA', 'stairB', 'lift', 'ext', 'ship', 'pod']) root.add(W.groups[k] = new THREE.Group());

  // ---- materials, one instance per area so each area ages on its own
  const DEF = {
    concrete: () => surfaceMaterial(S.concrete, {}), dark: () => surfaceMaterial(S.concrete, { tint: 0x8d8a88 }), soffit: () => surfaceMaterial(S.concrete, { tint: 0xd6d0c8 }),
    floor: () => surfaceMaterial(S.floor, { mirror: 1, normal: 0.7 }), epoxy: () => surfaceMaterial(S.worn, { tint: 0xe4e6e2 }), oak: () => surfaceMaterial(S.oak, { moss: 0.6, grey: 0.62 }),
    panel: () => surfaceMaterial(S.panel, { age: 0.45 }), rock: () => surfaceMaterial(S.rock, { normal: 1.2, rocky: true }), bark: () => surfaceMaterial(S.bark, { age: 0, normal: 1.2 }),
    steel: () => surfaceMaterial(S.metal, { tint: 0x4b5056, metal: 0.8, wear: 0.5, wearC: 0x6a4a34 }), bright: () => surfaceMaterial(S.metal, { tint: 0xd4d8db, metal: 0.95, rough: 0.8 }),
    white: () => surfaceMaterial(S.panel, { tint: 0xf2f0ea, rough: 0.9, moss: 0.4, normal: 0.35, wear: 0.35 }), black: () => surfaceMaterial(S.metal, { tint: 0x1b1d20, rough: 1.1, metal: 0.1, normal: 0.5, wear: 0.4, wearC: 0x4a4b4a }),
    amber: () => surfaceMaterial(S.metal, { tint: 0xe09a34, metal: 0.1, rough: 1.3, wear: 0.9, wearC: 0x3d352c }), orange: () => surfaceMaterial(S.metal, { tint: 0xd8591f, metal: 0.1, rough: 1.25, wear: 0.8, wearC: 0x3a322c }), cloth: () => surfaceMaterial(S.cloth, { tint: 0xa08e78 }),
    rust: () => surfaceMaterial(S.rust, { metal: 0.25 }), crate: () => surfaceMaterial(S.metal, { tint: 0x7f8668, metal: 0.15, rough: 1.4, wear: 0.9, wearC: 0x55504a }), deck: () => surfaceMaterial(S.metal, { tint: 0x6d6a64, metal: 0.55, rough: 1.2, wear: 0.4 }), shell: () => surfaceMaterial(S.panel, { tint: 0xe2d5bf, normal: 0.8, wear: 0.4 }), pale: () => surfaceMaterial(S.metal, { tint: 0xd9cdb9, metal: 0.05, rough: 1.4, normal: 0.6, wear: 0.5 }), soil: () => surfaceMaterial(S.litter, { age: 0, tint: 0x8a7e6e }),
  };
  const SIZE = { concrete: 4.8, dark: 4.8, soffit: 4.8, floor: 5, epoxy: 5, oak: 2, panel: 2.4, rock: 1, steel: 2, bright: 2, crate: 2, rust: 2, soil: 1.6, deck: 2, shell: 2.4, pale: 2, white: 2.4, black: 2, amber: 2, orange: 2, cloth: 0.5, bark: 1 };
  const mat = (area, name) => { const k = area + '/' + name; if (!W.mats[k]) { const m = W.mats[k] = DEF[name](); m.userData.size = SIZE[name] || 1; m.userData.area = area; m.name = k; } return W.mats[k]; };
  const DAMP = { ship: () => 0, ledge: () => 0.45, atrium: () => 1, recep: () => 0.75, archive: b => b === 'AR' ? 0.3 : 1, staff: () => 0.7, insp: () => 0.6, ext: () => 0.8, shop: b => b === 'WP' ? 0.12 : 1, recv: () => 0.2, stairA: b => b === 'WP' ? 0.35 : 1, stairB: () => 0.45, core: () => 0, east: () => 0.25, lift: () => 0.5, prop: () => 0.35 };

  // ---- light circuits: a level per circuit, shared by fixtures and the light pool
  const circuit = (id, on = 1) => W.circuits[id] ||= { level: on, target: on, speed: 6, mats: [] };
  const strip = (id, col, k = 3) => { const c = circuit(id), key = col + '|' + k; let m = c.mats.find(m => m.userData.key === key); if (!m) { m = new THREE.MeshBasicMaterial({ color: 0 }); m.userData = { key, base: new THREE.Color(col).multiplyScalar(k), size: 1, off: new THREE.Color(id === 'emergency' && col === '#7dffa6' ? 0x8d8f80 : 0x4a4742) }; c.mats.push(m); } return m; };
  for (const id of ['public', 'exhibits', 'tech', 'core', 'office']) circuit(id);
  for (const id of ['emergency', 'lamp', 'fl0', 'fl1', 'fl2', 'fl3', 'printer', 'screen']) circuit(id, 0);
  const emit = (g, p, col, I, r, circ, tag = 'all') => W.emitters.push({ g, p: V(...p), c: new THREE.Color(col), I, r, circ: circuit(circ), tag });

  // ---- layers of building: (level group, tag) -> Builder
  const layers = new Map(), DENSE = { L1: 10, B1: 8, B2: 8, stairA: 5, stairB: 5, lift: 3, ext: 5, ship: 16 };   // baked light, in dots a metre
  const L = (g, tag = 'all') => { const k = g + '|' + tag; if (!layers.has(k)) { const o = new THREE.Group(); o.userData.tag = tag; W.groups[g].add(o); layers.set(k, { b: new Builder(DENSE[g] || 0, PLACES[g]), o }); } return layers.get(k).b; };
  const obj = (g, tag, o) => { L(g, tag); layers.get(g + '|' + tag).o.add(o); return o; };
  const solid = (b, tag = 'all', extra = {}) => { const s = { b, tag, on: true, ...extra }; W.solids.push(s); return s; };
  const box = (g, m, b, o = {}) => { L(g, o.tag).box(m, b, o); if (o.solid) solid(b, o.tag); if (o.solid || o.stand) { const w = b[1] - b[0], d = b[3] - b[2], f = { L1: 0, B1: -15, B2: -30 }[g]; if (f !== undefined && Math.abs(b[4] - f) < 0.11 && (o.stand || (b[5] - f < 1.7 && b[5] - f > 0.15)) && Math.min(w, d) > 0.22 && Math.max(w, d) < 4.5) shade(g, o.tag, b[0], b[1], b[2], b[3], f); } };
  // where a thing stands, the floor is dark. One soft-edged patch each, gathered into one mesh a room
  var SHADES; function shade(g, tag, x0, x1, y0, y1, z, k = 1) { (SHADES ||= []).push([g, tag || 'all', x0, x1, y0, y1, z, k]); } W.shade = shade;
  function settleShades() { const bins = new Map(), U4 = [0, 0.5, 0.5, 1]; for (const [g, tag, x0, x1, y0, y1, z, k] of SHADES || []) { const id = g + '|' + tag; if (!bins.has(id)) bins.set(id, { g, tag, p: [], u: [], c: [], i: [] }); const B = bins.get(id), n = B.p.length / 3, m = 0.17, e = 0.05, xs = [x0 - m, x0 + e, x1 - e, x1 + m], ys = [y0 - m, y0 + e, y1 - e, y1 + m]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { B.p.push(xs[i], z + 0.004, -ys[j]); B.u.push(U4[i], U4[j]); B.c.push(0, 0, 0, k); } for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = n + j * 4 + i; B.i.push(a, a + 1, a + 5, a, a + 5, a + 4); } }
    const m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTex(64, 64, c => { const D = c.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const s = t => { const v = Math.min(1, Math.min(t, 63 - t) / 30); return v * v * (3 - 2 * v); }; D.data[(y * 64 + x) * 4 + 3] = 255 * 0.72 * s(x) * s(y); } c.putImageData(D, 0, 0); }) });
    for (const B of bins.values()) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); ge.setIndex(B.i); const o = new THREE.Mesh(ge, m); o.renderOrder = 1; obj(B.g, B.tag, o); } SHADES = []; }
  const geo = (g, m, ge, o = {}) => L(g, o.tag).geo(m, ge, o);
  const at = (ge, x, y, z, ry = 0, rx = 0, rz = 0) => { ge.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))); return ge; };
  const cyl = (g, m, x, y, z, r, h, o = {}) => geo(g, m, at(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 20), x, y, z + h / 2, o.ry || 0, o.rx || 0, o.rz || 0), o);
  const beamTo = (g, m, a, b, w, h, o = {}) => { const A = V(...a), B2 = V(...b), d = B2.clone().sub(A), ge = new THREE.BoxGeometry(w, h, d.length()); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); ge.applyMatrix4(new THREE.Matrix4().compose(A.add(B2).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); geo(g, m, ge, o); };

  // ---- a wall with holes: split along its run, then up each column
  const holesFor = (axis, atv, lv) => DOORS.filter(d => d.axis === axis && Math.abs(d.at - atv) < 0.01 && (!lv || d.lv === lv)).map(d => ({ a: d.c - d.w / 2, b: d.c + d.w / 2, lo: LEVEL[d.lv], hi: LEVEL[d.lv] + d.h }));
  function wall(g, m, axis, atv, dir, a0, a1, z0, z1, holes, room, tag, th = T, ghost = false) {
    const cut = [a0, a1]; holes = holes.filter(h => h.b > a0 && h.a < a1 && h.hi > z0 && h.lo < z1); for (const h of holes) cut.push(Math.max(a0, h.a), Math.min(a1, h.b));
    const c = [...new Set(cut)].sort((p, q) => p - q);
    for (let i = 0; i < c.length - 1; i++) {
      if (c[i + 1] - c[i] < 1e-4) continue; const mid = (c[i] + c[i + 1]) / 2; let z = z0;
      for (const h of [...holes.filter(h => mid > h.a && mid < h.b).sort((p, q) => p.lo - q.lo), { lo: z1, hi: z1 }]) {
        if (h.lo - z > 1e-3) { const lo = Math.min(atv, atv + dir * th), hi = Math.max(atv, atv + dir * th); box(g, m, axis === 'x' ? [lo, hi, c[i], c[i + 1], z, h.lo] : [c[i], c[i + 1], lo, hi, z, h.lo], { room, tag, solid: true, ghost }); }
        z = Math.max(z, h.hi);
      }
    }
  }
  const AREA = { atrium: 'atrium', reception: 'recep', archive: 'archive', staff: 'staff', inspection: 'insp', yard: 'ext', terrace: 'ext', workshop: 'shop', receiving: 'recv', daylight: 'recv', core: 'core', east: 'east', west: 'east', westlink2: 'east' };
  const SKIN = { atrium: ['floor', 'concrete', null], reception: ['floor', 'concrete', 'soffit'], archive: ['floor', 'concrete', 'dark'], staff: ['epoxy', 'concrete', 'soffit'], inspection: ['epoxy', 'dark', 'dark'], yard: ['dark', 'concrete', null], terrace: ['concrete', null, null], workshop: ['epoxy', 'concrete', 'dark'], receiving: ['epoxy', 'concrete', 'dark'], daylight: ['dark', 'rock', 'rock'], core: ['panel', 'panel', 'panel'], east: ['epoxy', 'panel', 'dark'], west: ['epoxy', 'concrete', 'dark'], westlink2: ['epoxy', 'concrete', 'dark'] };
  const RB = {};
  for (const [id, r] of Object.entries(ROOMS)) {
    const [x0, x1, y0, y1] = r.b, z = LEVEL[r.lv], a = AREA[id], [fl, wa, ce] = SKIN[id], rb = RB[id] = r.open ? null : [x0 + T, x1 - T, y0 + T, y1 - T, z, z + r.h];
    box(r.lv, mat(a, fl), [x0, x1, y0, y1, z - 0.25, z], { room: rb, solid: true });
    if (ce) box(r.lv, mat(a, ce), [x0, x1, y0, y1, z + r.h, z + r.h + 0.25], { room: rb });
    if (!wa || id === 'atrium' || id === 'daylight') continue;
    const h = z + r.h, W4 = [['x', x0, 1, y0, y1], ['x', x1, -1, y0, y1], ['y', y0, 1, x0, x1], ['y', y1, -1, x0, x1]];
    for (const [ax, v, d, p, q] of W4) wall(r.lv, mat(a, (id === 'reception' && ax === 'x' && d < 0) ? 'oak' : wa), ax, v, d, p, q, z, h, holesFor(ax, v, r.lv), rb);
  }

  // ---- doors: frame, two sliding leaves, a sign on each side
  const NAME = id => ROOMS[id]?.name || SHAFTS[id]?.name || (id === 'lift' ? LIFT.name : id === 'ledge' ? 'SERVICE LEDGE' : 'FORECOURT');
  const TO = { stairA: 'B1  B2', stairB: 'B1  B2', lift: 'L1  B1  B2' };
  const signMat = (text, sub, num) => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1b2023'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a94e'; g.fillRect(0, 0, 10, h); g.fillStyle = '#eee9df'; g.font = `600 44px ${FONT}`; g.textBaseline = 'middle'; const tw = g.measureText(text).width; g.font = `400 30px ${FONT}`; const nw = g.measureText(sub || num).width, room = w - 30 - 20 - 24 - nw; g.save(); g.translate(30, h / 2 + 2); g.scale(Math.min(1, room / tw), 1); g.font = `600 44px ${FONT}`; g.fillText(text, 0, 0); g.restore(); g.textAlign = 'right'; g.font = `400 30px ${FONT}`; g.fillStyle = '#a9b0b2'; g.fillText(sub || num, w - 20, h / 2 + 2); }), roughness: 0.5 }); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.25; W.signs.push(m); return m; };
  W.signs = [];
  DOORS.forEach((d, n) => {
    const z = LEVEL[d.lv], g = d.lv, hw = d.w / 2, f = 0.09, dep = 0.17, area = 'prop', st = mat(area, 'steel');
    const B = (a0, a1, t0, t1, z0, z1) => d.axis === 'x' ? [d.at + t0, d.at + t1, a0, a1, z0, z1] : [a0, a1, d.at + t0, d.at + t1, z0, z1];
    box(g, st, B(d.c - hw - f, d.c - hw, -dep, dep, z, z + d.h + f)); box(g, st, B(d.c + hw, d.c + hw + f, -dep, dep, z, z + d.h + f)); box(g, st, B(d.c - hw, d.c + hw, -dep, dep, z + d.h, z + d.h + f));
    const door = W.doors[d.id] = { ...d, z, open: 0, mode: 'auto', leaves: [], solid: null };
    if (d.tag !== 'open') {
      for (const s of [-1, 1]) {
        const lw = hw, ge = new THREE.BoxGeometry(d.axis === 'x' ? 0.06 : lw, d.h, d.axis === 'x' ? lw : 0.06);
        const m = d.glass ? null : d.tag === 'freight' ? mat(area, 'amber') : d.lv === 'B2' ? mat(area, 'white') : mat(area, 'black');
        const mesh = new THREE.Mesh(ge, m || glassMat); mesh.castShadow = !!m; mesh.receiveShadow = true; fixAttrs(ge);
        mesh.userData = { s, lw }; const c = d.c + s * lw / 2; mesh.position.copy(d.axis === 'x' ? V(d.at, c, z + d.h / 2) : V(c, d.at, z + d.h / 2)); mesh.userData.home = mesh.position.clone();
        obj(g, 'all', mesh); door.leaves.push(mesh);
        if (m) { const hd = new THREE.Mesh(new THREE.BoxGeometry(d.axis === 'x' ? 0.12 : 0.04, 0.5, d.axis === 'x' ? 0.04 : 0.12), st); fixAttrs(hd.geometry); const o = -s * (lw / 2 - 0.1); hd.position.set(d.axis === 'x' ? 0 : o, 0, d.axis === 'x' ? -o : 0); mesh.add(hd);  if (d.tag === 'freight') freightLeaf(W, mesh, { m, st, dark: mat('prop', 'black'), s, w: lw, h: d.h, along: d.axis === 'x', lv: d.lv, fix: fixAttrs }); }
      }
      door.solid = solid(B(d.c - hw, d.c + hw, -0.08, 0.08, z, z + d.h), 'all', { door });
    } else door.mode = 'none';
    if (d.tag === 'open') return;
    const num = d.lv + '-' + String(n + 1).padStart(2, '0');
    for (const [k, id] of d.sides.entries()) {                  // the side you stand on names the side you are going to
      const to = d.sides[1 - k], w = Math.min(1.5, d.w + 0.1), s = k ? 1 : -1;
      if (ROOMS[id]?.open && id !== 'yard') continue;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), signMat(NAME(to), TO[to] || '', num)), o = 0.19 * s;
      p.position.copy(d.axis === 'x' ? V(d.at + o, d.c, z + d.h + 0.27) : V(d.c, d.at + o, z + d.h + 0.27));
      p.rotation.y = d.axis === 'x' ? s * Math.PI / 2 : (s > 0 ? Math.PI : 0); obj(g, 'all', p);
    }
  });
  function fixAttrs(g) { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1), a = new Float32Array(n * 3).fill(-1e5), b = new Float32Array(n * 3).fill(1e5); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMin', new THREE.BufferAttribute(a, 3)); g.setAttribute('aMax', new THREE.BufferAttribute(b, 3)); const e = new Float32Array(n * 4).fill(9), l = new Float32Array(n * 3).fill(-1); for (let i = 0; i < n; i++) e[i * 4] = e[i * 4 + 1] = 0; g.setAttribute('aE', new THREE.BufferAttribute(e, 4)); g.setAttribute('aLM', new THREE.BufferAttribute(l, 3)); return g; }
  W.fixAttrs = fixAttrs; W.mat = mat;
  const mesh = (ge, m) => { const o = new THREE.Mesh(fixAttrs(ge), m); o.castShadow = o.receiveShadow = true; return o; };
  W.mesh = mesh;

  // ---- glass
  var glassMat; { /* hoisted for the doors above */ }

  // ================================================================ shafts
  for (const [id, s] of Object.entries(SHAFTS)) {
    const [x0, x1, y0, y1] = s.b, rb = [x0 + T, x1 - T, y0 + T, y1 - T, -30, s.top], cm = mat(id, 'concrete');
    for (const [ax, v, d, p, q] of [['x', x0, 1, y0, y1], ['x', x1, -1, y0, y1], ['y', y0, 1, x0, x1], ['y', y1, -1, x0, x1]]) wall(id, cm, ax, v, d, p, q, -30, s.top, holesFor(ax, v), rb);
    box(id, mat(id, 'dark'), [x0, x1, y0, y1, s.top, s.top + 0.25], { room: rb });
    for (const b of stairBoxes(s)) {
      box(id, mat(id, b.k === 'spine' ? 'concrete' : 'dark'), b.b, { room: b.k === 'spine' ? null : [x0, x1, y0, y1, -99, 99], tint: b.k === 'step' ? 1.12 : 1, solid: true });
      if (b.k === 'step') { const down = Math.abs(((b.b[0] + b.b[1]) / 2) - (x0 + (x1 - x0) / 4)) < 0.5; const e = down ? b.b[2] : b.b[3]; box(id, mat('prop', 'amber'), [b.b[0] + 0.12, b.b[1] - 0.12, down ? e : e - 0.035, down ? e + 0.035 : e, b.b[5], b.b[5] + 0.006], { skip: 'b', tint: 0.75 }); }
    }
    const mid = (x0 + x1) / 2;
    for (const z of [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30]) {
      const south = z % 6 !== 0, flat = z % 15 === 0, y = south && !flat ? y0 + 0.2 : y1 - 0.2;
      const lab = { 0: 'L1', '-15': 'B1', '-30': 'B2' }[z] || String(z).replace('-', '−') + ' m';
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ transparent: true, map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = flat ? '#d9a94e' : '#cfcabf'; g.font = `700 ${flat ? 104 : 62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, w / 2, h / 2); }), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
      p.position.copy(V(mid, y === y0 + 0.2 ? y0 + T + 0.004 : y1 - T - 0.004, z + 1.75)); p.rotation.y = y === y0 + 0.2 ? Math.PI : 0; obj(id, 'all', p);
      const ly = y === y0 + 0.2 ? y0 + T : y1 - T, sg = ly < (y0 + y1) / 2 ? 1 : -1;
      box(id, strip('tech', '#ffe2b8', 2.6), [mid - 0.7, mid + 0.7, Math.min(ly, ly + sg * 0.05), Math.max(ly, ly + sg * 0.05), z + 2.32, z + 2.38]);
      emit(id, [mid, ly + sg * 0.5, z + 2.2], '#ffd9a8', 9, 7, 'tech', '2060');
      box(id, strip('emergency', '#ff3a20', 2.2), [mid - 0.16, mid + 0.16, Math.min(ly, ly + sg * 0.06), Math.max(ly, ly + sg * 0.06), z + 2.46, z + 2.52], { tag: '2060' });
      if (z > -13) emit(id, [mid, ly + sg * 0.5, z + 2.3], '#ff4a2a', 4, 6, 'emergency', '2060');
    }
  }
  // Stair A drowned below B1 wherever the workshop inlet was left open
  { const [x0, x1, y0, y1] = SHAFTS.stairA.b; const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.24, y1 - y0 - 0.24), new THREE.MeshStandardMaterial({ color: 0x16211f, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.93, normalMap: S.sea, normalScale: new THREE.Vector2(0.10, 0.10) })); w.rotation.x = -Math.PI / 2; w.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, -13.15)); obj('stairA', '!WP', w); solid([x0, (x0 + x1) / 2, y0, 4.0, -16, -10], '!WP'); }

  // ---- lift shaft and car
  { const [x0, x1, y0, y1] = LIFT.b, rb = [x0 + T, x1 - T, y0 + T, y1 - T, -31, LIFT.top];
    for (const [ax, v, d, p, q] of [['x', x0, 1, y0, y1], ['x', x1, -1, y0, y1], ['y', y0, 1, x0, x1], ['y', y1, -1, x0, x1]]) wall('lift', mat('lift', 'concrete'), ax, v, d, p, q, -31, LIFT.top, holesFor(ax, v), rb);
    box('lift', mat('lift', 'dark'), [x0, x1, y0, y1, -31.2, -31], { solid: true }); box('lift', mat('lift', 'dark'), [x0, x1, y0, y1, LIFT.top, LIFT.top + 0.25]);
    for (const y of [y0 + 0.5, y1 - 0.5]) for (const x of [x0 + 0.2, x1 - 0.2]) box('lift', mat('prop', 'steel'), [x - 0.06, x + 0.06, y - 0.08, y + 0.08, -31, LIFT.top]);
    for (let z = -28; z < 2; z += 3) { box('lift', strip('tech', '#ffe2b8', 2), [x0 + 1.2, x1 - 1.2, y1 - T - 0.05, y1 - T, z, z + 0.06]); }
    const car = new THREE.Group(), b = new Builder(), P = (m, q) => b.box(m, q);
    P(mat('prop', 'steel'), [-1.84, 1.84, -2.34, 2.34, -0.2, 0]); for (const s of [-1, 1]) { P(mat('prop', 'amber'), [-1.84, 1.84, s * 2.3 - 0.04, s * 2.3 + 0.04, 0, 0.12]); for (const [u, v] of s > 0 ? [[-1.84, 1.84]] : [[-1.84, -1.3], [1.3, 1.84]]) for (const h of [0.55, 1.05]) P(mat('prop', 'amber'), [u, v, s * 2.3 - 0.025, s * 2.3 + 0.025, h, h + 0.05]); for (let i = -2; i <= 2; i++) if (s > 0 || Math.abs(i) === 2) P(mat('prop', 'steel'), [i * 0.88 - 0.025, i * 0.88 + 0.025, s * 2.3 - 0.025, s * 2.3 + 0.025, 0, 1.05]); }
    P(mat('prop', 'black'), [-0.75, 0.75, 2.02, 2.2, 0.85, 1.45]); P(mat('prop', 'steel'), [-0.08, 0.08, 2.06, 2.16, 0, 0.85]);
    b.build(car); W.groups.lift.add(car);
    // the Workshop is on the south side, the other two levels are not: that rail is a gate
    const gate = new THREE.Group(); for (const h of [0.3, 0.55, 1.05]) b.box(mat('prop', 'amber'), [-1.28, 1.28, -2.325, -2.275, h, h + 0.05]); b.build(gate); car.add(gate);
    const btn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(560, 200, (g, w, h) => { g.fillStyle = '#0d1113'; g.fillRect(0, 0, w, h); ['L1', 'B1', 'B2'].forEach((t, i) => { const x = 100 + i * 180; g.strokeStyle = '#d9a94e'; g.lineWidth = 6; g.beginPath(); g.arc(x, 100, 62, 0, 7); g.stroke(); g.fillStyle = '#f1e7d2'; g.font = `600 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, 104); }); }) }));
    btn.position.set(0, 1.15, -2.01); btn.rotation.y = 0; car.add(btn);   // faces the middle of the car
    btn.position.z = -2.015; 
    W.lift = { car, z: 0, target: 0, v: 0, moving: false, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, floor: solid([x0 + 0.13, x1 - 0.13, y0 + 0.13, y1 - 0.13, -0.2, 0], 'all', { lift: true }) };
    W.lift.gate = gate; W.lift.gateSolid = solid([x0 + 0.7, x1 - 0.7, y0, y0 + 0.24, 0, 1.1], 'all', { lift: true }); W.lift.rails = [W.lift.gateSolid, solid([x0, x0 + 0.7, y0, y0 + 0.24, 0, 1.1], 'all', { lift: true }), solid([x1 - 0.7, x1, y0, y0 + 0.24, 0, 1.1], 'all', { lift: true }), solid([x0, x1, y1 - 0.42, y1, 0, 1.5], 'all', { lift: true })]; car.position.copy(V(W.lift.cx, W.lift.cy, 0));
    emit('lift', [W.lift.cx, W.lift.cy, 3.2], '#ffd9a8', 14, 8, 'tech', '2060'); W.lift.emitter = W.emitters.at(-1);
  }

  // ================================================================ L1: atrium
  const glass = glassMat = new THREE.MeshStandardMaterial({ color: 0xbfd4d6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  const shard = new THREE.MeshStandardMaterial({ color: 0x6f8a80, roughness: 0.12, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }), shardEdge = new THREE.MeshStandardMaterial({ color: 0x5f7f74, roughness: 0.22, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.1 }); for (const m of [shard, shardEdge]) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular *= .35 / (.35 + reflectedLight.directSpecular);'); }; m.customProgramCacheKey = () => 'shard'; }
  for (const d of Object.values(W.doors)) if (d.glass) d.leaves.forEach(l => { l.material = glass; });
  const R = rng(90), RG = rng(91);
  // a pane: whole in 2060, a jagged remnant in 2280
  function pane(g, axis, v, a0, a1, z0, z1) {
    const w = a1 - a0, h = z1 - z0, P = new THREE.PlaneGeometry(w, h), o = new THREE.Mesh(P, glass);
    const put = o => { o.position.copy(axis === 'x' ? V(v, (a0 + a1) / 2, (z0 + z1) / 2) : axis === 'y' ? V((a0 + a1) / 2, v, (z0 + z1) / 2) : V((a0 + a1) / 2, (z0 + z1) / 2, v)); if (axis === 'x') o.rotation.y = -Math.PI / 2; if (axis === 'z') o.rotation.x = -Math.PI / 2; return o; };
    obj(g, '2060', put(o));
    if (R() < 0.16) return;                                       // some are simply gone
    const sh = new THREE.Shape(), n = 22, per = 2 * (w + h), edge = t => { t = (t % 1) * per; return t < w ? [t, 0] : t < w + h ? [w, t - w] : t < 2 * w + h ? [2 * w + h - t, h] : [0, per - t]; };
    sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2);
    // what is left of a pane is a dirty rim, and in a few places a long blade still standing in the frame
    const hole = new THREE.Path(), H = [], n2 = Math.max(14, Math.round(per / 0.42)); let run = 0;
    for (let i = 0; i < n2; i++) { const t = (i + 0.2 + R() * 0.6) / n2, [px, py] = edge(t), side = t * per < w || (t * per > w + h && t * per < 2 * w + h) ? 'h' : 'v'; if (run <= 0 && R() < 0.16) run = 2 + (R() * 3 | 0); const d = run-- > 0 ? 0.10 + 0.62 * R() ** 1.6 * Math.min(1, h / 2.2) * (py > h * 0.8 ? 1.3 : 1) : 0.012 + 0.05 * R() * R(); const lim = side === 'h' ? h * 0.42 : w * 0.42, e = Math.min(d, lim), c = 0.012;
      let x = px, y = py; if (side === 'h') y += py < h / 2 ? e : -e; else x += px < w / 2 ? e : -e; x = Math.min(w - c, Math.max(c, x)); y = Math.min(h - c, Math.max(c, y)); H.push([x - w / 2, y - h / 2]); }
    if (h < 1.2) { const R = RG; const s = new THREE.Shape(), top = [], side = R() < 0.5 ? -1 : 1, hi = 0.25 + 0.6 * R(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); for (let i = 0; i <= 9; i++) { const u = i / 9, x = w / 2 - u * w, k = side > 0 ? 1 - u : u; top.push([Math.min(w / 2, Math.max(-w / 2, x + (i % 9 ? (R() - 0.5) * 0.10 : 0))), -h / 2 + h * Math.max(0.015, hi * k ** 2.4 + (R() - 0.5) * 0.10 * (0.3 + k))]); } top.forEach(q => s.lineTo(...q)); obj(g, '2280', put(new THREE.Mesh(new THREE.ShapeGeometry(s), shard))); const ep = [], en = [], ei = []; top.slice(1).forEach(([X, Y], i) => { const [x, y] = top[i], k = ep.length / 3; ep.push(x, y - 0.0016, 0.003, x, y + 0.0016, -0.003, X, Y - 0.0016, 0.003, X, Y + 0.0016, -0.003); en.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); ei.push(k, k + 1, k + 3, k, k + 3, k + 2); }); const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setAttribute('normal', new THREE.Float32BufferAttribute(en, 3)); eg.setIndex(ei); obj(g, '2280', put(new THREE.Mesh(eg, shardEdge))); return; }
    H.forEach(([x, y], i) => i ? hole.lineTo(x, y) : hole.moveTo(x, y)); sh.holes.push(hole); obj(g, '2280', put(new THREE.Mesh(new THREE.ShapeGeometry(sh), shard)));
    // the broken edge has a thickness, and that is the part that catches light
    const ep = [], en = [], ei = []; H.forEach(([x, y], i) => { const [X, Y] = H[(i + 1) % H.length], L = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / L, ny = (X - x) / L, tk = 0.0035, k = ep.length / 3; for (const [qx, qy] of [[x, y], [X, Y]]) for (const s of [-1, 1]) { ep.push(qx + nx * tk * s, qy + ny * tk * s, 0.004 * s); en.push(nx * 0.6, ny * 0.6, 0.6); } ei.push(k, k + 1, k + 3, k, k + 3, k + 2); });
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setAttribute('normal', new THREE.Float32BufferAttribute(en, 3)); eg.setIndex(ei); obj(g, '2280', put(new THREE.Mesh(eg, shardEdge)));
  }
  // Interior mapping: the glass front is one flat sheet, but each pixel walks on into a
  // room four metres deep and finds the ceiling lights, desks, screens and shelves.
  function officeRooms(m, W) { W.officeU = { uRuinO: { value: 0 }, uTime: shared.uTime, uNoise: shared.uNoise };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, W.officeU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOW;').replace('#include <project_vertex>', '#include <project_vertex>\n vOW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vOW; uniform float uRuinO; uniform sampler2D uNoise; float oh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        // one box, hit from outside: how far, and which way the face looks
        float hb(vec3 o, vec3 iv, vec3 c, vec3 h, inout vec3 nn, float best) { vec3 a = (c - o) * iv, b = abs(iv) * h, n0 = a - b, f0 = a + b; float tn = max(n0.x, max(n0.y, n0.z)), tf = min(f0.x, min(f0.y, f0.z)); if (tn > tf || tn < 0. || tn > best) return best; nn = tn == n0.x ? vec3(-sign(iv.x), 0., 0.) : tn == n0.y ? vec3(0., -sign(iv.y), 0.) : vec3(0., 0., -1.); return tn; }
        float aa(float d, float w) { return smoothstep(w, -w, d); }
        vec3 room(vec3 o0, vec3 d) { float up2 = step(3.9, o0.y), top = mix(3.55, 3.45, up2), fl = mix(2., 9., up2), deep = 4.6; vec3 o = vec3(o0.x, o0.y - 4.05 * up2, 0.), v = vec3(d.x, d.y, max(-d.z, .001)), iv = 1. / vec3(abs(v.x) < 1e-4 ? 1e-4 : v.x, abs(v.y) < 1e-4 ? 1e-4 : v.y, v.z);
          float tb = deep / v.z, tv = v.y > 0. ? (top - o.y) * iv.y : -o.y * iv.y, t = min(tb, tv), fw = length(cameraPosition - o0); vec3 c, h = o + v * t, nn = vec3(0.); float w = .0011 * (fw + t); float lx = abs(mod(h.x + fl, 3.4) - 1.7), lz = abs(fract(h.z / 1.45 + .35) - .5) * 1.45;
          float glow = .62 + .38 * exp(-abs(fract(h.z / 1.45 + .35) - .5) * 3.);
          if (tv < tb && v.y > 0.) { c = vec3(.34, .265, .19) * (.8 + .5 * exp(-lz * 3.)); float ln = aa(lz - .035, w) * aa(lx - 1.32, w); c = mix(c, vec3(3.4, 2.7, 1.8), ln * step(.12, oh(vec2(floor((h.x + fl) / 3.4), floor(h.z / 1.45 + .35) + fl)))); }
          else if (tv < tb) { c = vec3(.17, .125, .095) * glow; c += vec3(.30, .22, .13) * exp(-lz * 7.) * .35; }
          else { vec2 q = h.xy; c = mix(vec3(.40, .27, .17), vec3(.62, .46, .31), smoothstep(0., 3.2, q.y)); float bay = floor((q.x + fl) / 2.3), bf = mod(q.x + fl, 2.3), has = step(oh(vec2(bay, fl)), .62), inb = has * step(abs(bf - 1.15), 1.03) * step(q.y, 2.32) * step(.10, q.y);
            float r0 = q.y / .37, id = floor(r0), f0 = fract(r0) * .37, sid = oh(vec2(bay, id + fl)); vec3 bc = vec3(.085, .062, .046) * (1. - .45 * smoothstep(.12, .37, f0)); float sx = q.x * 27. + sid * 9., bi = floor(sx), bh = .20 + .11 * oh(vec2(bi, id)), gap = step(.30, texture2D(uNoise, vec2(floor(sx / 9.) * .13 + bay * .31, id * .17)).r + sid * .25); float bk = aa(f0 - bh, w) * step(.02, f0) * aa(.06 - fract(sx), w * 27.) * gap; float hue = oh(vec2(bi + 4., id + 7.)); vec3 bcol = mix(mix(vec3(.30, .20, .14), vec3(.16, .19, .20), step(.55, hue)), vec3(.52, .46, .38), step(.80, hue)) * (.65 + .5 * oh(vec2(bi, id + 3.))); bc = mix(bc, bcol * (.75 + .4 * smoothstep(.0, .3, f0)), bk); bc = mix(bc, vec3(.20, .145, .10), aa(f0 - .02, w)); c = mix(c, bc, inb);
            // a framed print where there are no shelves
            vec2 fr = abs(vec2(bf - 1.15, q.y - 1.62)) - vec2(.62, .42); float fd = max(fr.x, fr.y), hf = 1. - has; c = mix(c, vec3(.05), aa(fd, w) * hf); c = mix(c, mix(vec3(.58, .50, .40), vec3(.30, .30, .33), smoothstep(-.3, .3, q.y - 1.62 + .18 * sin(q.x * 3.))), aa(fd + .03, w) * hf); }
          // desks in two rows, each with its screen, chair and drawers, standing in the room and not painted on it
          for (int i = 0; i < 2; i++) { float z = i == 0 ? 1.55 : 3.35, W2 = 2.5, off = fl * .7 + float(i) * 1.2, n0 = floor((o.x + v.x * (z - .45) * iv.z + off) / W2 + (v.x > 0. ? -.0 : 0.));
            for (int j = -1; j < 2; j++) { float n = n0 + float(j) * (v.x > 0. ? 1. : -1.), x = (n + .5) * W2 - off, r = oh(vec2(n, fl + float(i))), r2 = oh(vec2(n + 3., fl)), t0 = t; vec3 m = vec3(0.); float e = 0.; if (r < .10) continue;
              t = hb(o, iv, vec3(x, .735, z), vec3(.86, .016, .40), nn, t); if (t < t0) { m = vec3(.34, .225, .135); t0 = t; }
              t = hb(o, iv, vec3(x - .82, .36, z), vec3(.018, .36, .36), nn, t); t = hb(o, iv, vec3(x + .82, .36, z), vec3(.018, .36, .36), nn, t); if (t < t0) { m = vec3(.07); t0 = t; }
              t = hb(o, iv, vec3(x + .55, .34, z + .06), vec3(.20, .29, .28), nn, t); if (t < t0) { m = vec3(.28, .27, .25); t0 = t; }
              float sx = x - .22 + .3 * r; t = hb(o, iv, vec3(sx, 1.06, z + .14), vec3(.30, .175, .012), nn, t); if (t < t0) { vec2 s = (o + v * t).xy - vec2(sx, 1.06); m = vec3(.02); float on = step(.28, r) * aa(max(abs(s.x) - .288, abs(s.y) - .163), w); float win = aa(max(abs(s.x + .08) - .17, abs(s.y - .01) - .12), w), side = aa(max(abs(s.x - .20) - .065, abs(s.y - .01) - .12), w), ln = step(.45, fract(s.y * 42.)) * step(s.x, -.20 + .26 * oh(vec2(floor(s.y * 42.), n))) * win; e = on; c = mix(vec3(.02), vec3(.10, .19, .27) + win * vec3(.17, .23, .27) + side * vec3(.10, .15, .17) - ln * .14, on); nn = vec3(0.); t0 = t; }
              t = hb(o, iv, vec3(sx, .82, z + .16), vec3(.022, .075, .014), nn, t); t = hb(o, iv, vec3(sx, .756, z + .15), vec3(.13, .006, .09), nn, t); if (t < t0) { m = vec3(.05); t0 = t; }
              t = hb(o, iv, vec3(x + .50, .80, z - .10), vec3(.13, .05 + .05 * r2, .10), nn, t); if (t < t0) { m = mix(vec3(.55, .50, .43), vec3(.30, .17, .10), step(.5, r2)); t0 = t; }
              float cx = x - .25 + r2 * .4, cz = z + .72; t = hb(o, iv, vec3(cx, .47, cz), vec3(.23, .035, .22), nn, t); t = hb(o, iv, vec3(cx, .80, cz + .21), vec3(.21, .23, .025), nn, t); t = hb(o, iv, vec3(cx, .22, cz), vec3(.025, .22, .025), nn, t); if (t < t0) { m = mix(vec3(.10, .095, .09), vec3(.22, .13, .08), step(.6, r2)); t0 = t; }
              if (m.x > 0.) { vec3 hp = o + v * t; float li = nn.y > .5 ? 1. : nn.y < -.5 ? .16 : .42; c = m * (.55 + 1.15 * li) * (.75 + .5 * smoothstep(0., 1.2, hp.y)); } } }
          c *= mix(1., .70, 1. - exp(-(v.z * t) * .16));
          return c; }`)
        .replace('#include <emissivemap_fragment>', `vec3 oD = normalize(vOW - cameraPosition); vec3 oC = oD.z < 0. ? room(vOW, oD) : vec3(.1); totalEmissiveRadiance *= mix(oC * oC * vec3(1.5, 1.3, 1.1) * .44 + oC * .07, oC * .8, uRuinO); diffuseColor.rgb = mix(vec3(.012), diffuseColor.rgb, uRuinO); { float mw = .0009 * length(vOW - cameraPosition), mu = smoothstep(.030 + mw, .030 - mw, abs(mod(vOW.x + .02, 1.36) - .68)); totalEmissiveRadiance *= 1. - mu; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), mu); }`); }; }
  { const g = 'L1', A = 'atrium', rb = [0, 25, 0, 14, 0, 40], c = mat(A, 'concrete'), st = mat(A, 'steel'), ok = mat(A, 'oak');
    wall(g, c, 'x', 0, 1, 0, 14, 0, 8, holesFor('x', 0, 'L1'), rb);
    wall(g, ok, 'y', 14, -1, 14.6, 25, 0, 8, [], rb); wall(g, c, 'y', 14, -1, 0, 14.6, 0, 8, [], rb, undefined, T, true);   // the Library stands behind it now: the wall keeps its place in the baked light, and what you see is below
    geo(g, c, at(new THREE.BoxGeometry(14.6, 4.4, 0.1), 7.3, 13.95, 5.8)); for (let i = 0; i < 31; i++) geo(g, ok, at(new THREE.BoxGeometry(0.146, 3.6, 0.03), 9.98 + i * 0.1505, 13.865 - (i % 2) * 0.006, 1.8)); geo(g, mat('prop', 'black'), at(new THREE.BoxGeometry(4.7, 3.6, 0.1), 12.25, 13.95, 1.8));
    // office fronts under and over the mezzanine
    const off = lit => canvasTex(1024, 256, (q, w, h) => { const r = rng(6); const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, lit ? '#c98f55' : '#12171a'); gr.addColorStop(1, lit ? '#5d4431' : '#0a0d0e'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { q.fillStyle = lit ? '#ffe6bd' : '#1b2022'; q.fillRect(20 + i * 114, 22 + (i % 2) * 14, 80, 5); } for (let i = 0; i < 26; i++) { const x = r() * w, d = 40 + r() * 50; q.fillStyle = lit ? `rgba(50,36,28,${0.5 + r() * 0.4})` : 'rgba(30,38,36,.8)'; q.fillRect(x, h - d, 46 + r() * 40, d); if (lit && r() < 0.6) { q.fillStyle = '#a9cbe0'; q.fillRect(x + 8, h - d - 22, 30, 19); } }
      q.fillStyle = lit ? 'rgba(20,16,14,.95)' : '#050606'; for (let i = 0; i <= 10; i++) q.fillRect(i * 102 - 3, 0, 6, h); });
    const offM = new THREE.MeshStandardMaterial({ map: off(false), emissiveMap: off(true), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.12, envMapIntensity: 1.2 }); W.office = offM; officeRooms(offM, W); W.officeMaps = [offM.map, canvasTex(1024, 256, (q, w, h) => { const r = rng(9), gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#39443f'); gr.addColorStop(0.55, '#59645a'); gr.addColorStop(1, '#2e3a2c'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { const x = r() * w, d = 40 + r() * 90; q.fillStyle = `rgba(17,22,20,${0.25 + r() * 0.35})`; q.fillRect(x, h - d, 46 + r() * 50, d); }
      for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h * 0.5, l = 30 + r() * 170; q.fillStyle = r() < 0.5 ? `rgba(150,160,140,${r() * 0.09})` : `rgba(12,16,14,${r() * 0.16})`; q.fillRect(x, y, 1 + r() * 5, l); }
      for (let i = 0; i < 900; i++) { const x = r() * w, y = h - r() * r() * h * 0.75, s = 3 + r() * 13; q.fillStyle = `rgba(${40 + r() * 40},${62 + r() * 45},${26 + r() * 20},${0.12 + r() * 0.25})`; q.beginPath(); q.ellipse(x, y, s, s * (0.4 + r() * 0.5), r() * 3, 0, 7); q.fill(); }
      for (let i = 0; i < 5; i++) { const x = 40 + r() * (w - 80), y = 30 + r() * 120; q.fillStyle = '#080b0a'; q.beginPath(); for (let k = 0; k < 9; k++) { const a = (k + r() * 0.7) / 9 * 6.283, d = 20 + r() * 40; q[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } q.closePath(); q.fill(); q.strokeStyle = 'rgba(190,205,190,.35)'; q.lineWidth = 1.5; q.stroke(); }
      q.fillStyle = '#0d100f'; for (let i = 0; i <= 10; i++) q.fillRect(i * 102 - 3, 0, 6, h); })];
    for (const [z0, z1] of [[4.1, 7.5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(13.6, z1 - z0), offM); p.position.copy(V(7.2, 13.86, (z0 + z1) / 2)); obj(g, 'all', p); }
    box(g, c, [0, 14.6, 10.9, 14, 3.62, 4.0], { solid: true }); box(g, ok, [0, 14.4, 11.1, 13.8, 3.57, 3.62], { swap: true });
    for (let i = 0; i < 5; i++) box(g, strip('public', '#ffcf94', 3.4), [1 + i * 2.8, 2.9 + i * 2.8, 12.3, 12.36, 3.53, 3.57]);
    box(g, strip('public', '#ffcf94', 3), [0.5, 14.2, 13.7, 13.75, 7.62, 7.66]);
    for (let x = 0.2; x <= 14.6; x += 1.8) box(g, st, [x - 0.02, x + 0.02, 10.95, 11.0, 4, 5.05]); box(g, ok, [0, 14.6, 10.9, 11.03, 5.05, 5.11], { swap: true }); box(g, ok, [14.5, 14.6, 10.9, 14, 5.05, 5.11]);
    for (let x = 0.2; x < 14.4; x += 1.8) pane(g, 'y', 10.98, x + 0.05, x + 1.75, 4.08, 4.98); pane(g, 'x', 14.55, 11, 13.9, 4.08, 4.98);
    // the leaning column
    const col = new THREE.CylinderGeometry(1.0, 0.62, 8, 28); { const p = col.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - (p.getY(i) + 4) * 0.2); col.computeVertexNormals(); } geo(g, c, at(col, 11.2, 9.9, 4)); solid([10.5, 11.8, 9.3, 10.5, 0, 3]);
    // east glazing
    const zT = 5.5; box(g, c, [24.8, 25, 3.0, 14, 0, 0.45], { solid: true }); box(g, c, [24.8, 25, 0, 1.0, 0, 0.45], { solid: true });
    solid([24.9, 25.05, 2.9, 14, 0, 8]); solid([24.9, 25.05, 0, 1.1, 0, 8]);
    const my = [0.05, 1.02, 2.98, 6.65, 10.3, 13.95]; for (const y of my) box(g, st, [24.86, 25.0, y - 0.05, y + 0.05, 0, 8]);
    box(g, st, [24.88, 25, 0, 14, zT - 0.05, zT + 0.05]); box(g, st, [24.88, 25, 1.0, 3.0, 2.58, 2.68]); box(g, c, [24.5, 25.1, 0, 14, 7.6, 8.1]);
    for (let i = 0; i < 5; i++) { const lo = i === 1 ? 2.68 : 0.45; pane(g, 'x', 24.95, my[i] + 0.05, my[i + 1] - 0.05, lo, zT - 0.05); pane(g, 'x', 24.95, my[i] + 0.05, my[i + 1] - 0.05, zT + 0.05, 7.6); }
    // south glazing and columns
    box(g, c, [0, 25, 0, 0.2, 0, 0.45], { solid: true }); solid([0, 25, -0.05, 0.12, 0, 8]); box(g, c, [0, 25, -0.1, 0.4, 7.6, 8.1]);
    for (let x = 0; x <= 25; x += 5) box(g, c, [Math.max(0, x - 0.24), Math.min(25, x + 0.24), 0, 0.5, 0, 7.6], { solid: true });
    box(g, st, [0, 25, 0.04, 0.14, zT - 0.05, zT + 0.05]);
    for (let x = 0; x < 25; x += 5) { box(g, st, [x + 2.46, x + 2.54, 0.02, 0.16, 0.45, 7.6]); for (const s of [0, 1]) { const a = x + (s ? 2.54 : 0.24), b = x + (s ? 4.76 : 2.46); pane(g, 'y', 0.09, a, b, 0.45, zT - 0.05); pane(g, 'y', 0.09, a, b, zT + 0.05, 7.6); } }
    // roof
    for (let i = 0; i <= 8; i++) { const x = i * 3.125, dead = i === 6; box(g, c, [x - 0.17, x + 0.17, 0, 14, 7.55, 8.3], { tag: dead ? '2060' : 'all' }); }
    for (let y = 1.75; y < 14; y += 1.75) { box(g, st, [0, 25, y - 0.03, y + 0.03, 8.1, 8.2], { tag: '2060' }); for (let i = 0; i < 8; i++) if (R() < 0.62) box(g, st, [i * 3.125, i * 3.125 + 3.125 * (R() < 0.3 ? R() : 1), y - 0.03, y + 0.03, 8.1, 8.2], { tag: '2280' }); }
    for (let i = 0; i < 8; i++) for (let y = 0; y < 14; y += 3.5) pane(g, 'z', 8.22, i * 3.125 + 0.17, i * 3.125 + 2.95, y, y + 3.5);
    beamTo(g, c, [14.5, 1.05, 0.2], [18.7, 0.75, 2.5], 0.34, 0.6, { tag: '2280' }); solid([14.2, 18.9, 0.2, 1.5, 0, 2.6], '2280');
    for (const [a, b] of [[[15.6, 8.8, 8.1], [17.6, 6.2, 5.6]], [[21.9, 4.2, 8.1], [20.4, 5.4, 6.1]], [[9.4, 3.4, 8.1], [10.2, 5.6, 6.6]], [[6.2, 9, 8.1], [7.9, 7.4, 6.9]]]) beamTo(g, st, a, b, 0.07, 0.07, { tag: '2280' });
    // the roof steel that let go: rust, and long
    { const ru = mat(A, 'rust'); for (const [a, b, w] of [[[12.5, 4.3, 8.05], [12.95, 4.05, 4.1], 0.2], [[17.9, 1.75, 0.05], [15.95, 0.42, 5.3], 0.16], [[6.25, 2.4, 8.05], [6.05, 2.2, 5.3], 0.14], [[22.9, 10.8, 0.05], [24.8, 12.4, 4.6], 0.14], [[18.75, 9.4, 8.05], [18.5, 9.7, 5.9], 0.12]]) { beamTo(g, ru, a, b, 0.05, w, { tag: '2280' }); beamTo(g, ru, [a[0], a[1], a[2] + w / 2], [b[0], b[1], b[2] + w / 2], 0.17, 0.03, { tag: '2280' }); beamTo(g, ru, [a[0], a[1], a[2] - w / 2], [b[0], b[1], b[2] - w / 2], 0.17, 0.03, { tag: '2280' }); }
      beamTo(g, ru, [12.2, 2.3, 0.12], [17.2, 4.1, 0.3], 0.2, 0.24, { tag: '2280' }); solid([12.2, 14.7, 2.2, 3.3, 0, 0.42], '2280'); solid([14.7, 17.2, 3.1, 4.2, 0, 0.42], '2280'); for (let i = 0; i < 8; i++) if (i !== 5) box(g, ru, [i * 3.125 + 0.17, i * 3.125 + 0.24, 0.3, 13.8, 7.86, 7.98], { tag: '2280' }); }
    // where the roof is letting go: a length of beam hangs by its own reinforcement
    { const ru = mat(A, 'rust'), q = rng(515), bar = (P, r = 0.008) => geo(g, ru, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), 10, r, 6), { tag: '2280' });
      const lump = (cx, cy, cz, L, w, h, yaw, tilt, seed) => { const G = new THREE.BoxGeometry(L, h, w, Math.round(L * 9), 4, 4), p = G.attributes.position, r = rng(seed), k = [r() * 9, r() * 9, r() * 9]; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const e = Math.max(0, (Math.abs(x) - L / 2 + 0.22) / 0.22), n = Math.sin(y * 19 + z * 13 + k[0]) * 0.5 + Math.sin(z * 31 - y * 9 + k[1]) * 0.3 + Math.sin(y * 47 + k[2]) * 0.2; x -= Math.sign(x) * e * (0.10 + 0.11 * n); y += 0.012 * Math.sin(x * 23 + z * 17 + k[1]) - e * 0.03 * Math.sign(y) * (1 + n); z -= e * 0.03 * Math.sign(z) * (1 - n); p.setXYZ(i, x, y, z); } let ge = mergeVertices(G.deleteAttribute('uv').deleteAttribute('normal')); ge.computeVertexNormals(); ge = ge.toNonIndexed(); ge.userData.faceUV = true; geo(g, c, at(ge, cx, cy, cz, yaw, 0, tilt), { tag: '2280' }); };
      for (const [bx, y0, len, drop, sd] of [[9.375, 3.3, 1.9, 1.05, 71], [15.625, 11.4, 1.5, 0.8, 72], [3.125, 9.6, 1.3, 0.5, 73]]) { const cz = 7.55 - drop, tl = 0.30; lump(bx + 0.05, y0 + len / 2, cz, len, 0.30, 0.42, Math.PI / 2, -tl, sd); for (const s of [-1, 1]) for (const t of [-1, 1]) { const ye = y0 + (t < 0 ? 0.06 : len - 0.06), ze = cz + 0.14 + (t < 0 ? -1 : 1) * tl * len * 0.46 * 1; bar([[bx + s * 0.11, ye + t * 0.55, 7.56], [bx + s * 0.12 + (q() - 0.5) * 0.08, ye + t * (0.42 + q() * 0.1), (7.5 + ze) / 2 + 0.12], [bx + 0.05 + s * 0.10, ye + t * 0.10, ze + 0.02], [bx + 0.05 + s * 0.10, ye - t * 0.2, ze - 0.03]], 0.010); bar([[bx + s * 0.06, ye + t * 0.35, 7.56], [bx + s * 0.10, ye + t * 0.33, 7.36 - q() * 0.2], [bx + s * (0.12 + q() * 0.1), ye + t * (0.2 + q() * 0.2), 7.16 - q() * 0.3]], 0.007); } } }
    // desk
    const arc = new THREE.Shape(); arc.absarc(0, 0, 2.7, Math.PI * 1.12, Math.PI * 1.88, false); arc.absarc(0, 0, 2.05, Math.PI * 1.88, Math.PI * 1.12, true);
    const dk = new THREE.ExtrudeGeometry(arc, { depth: 1.0, bevelEnabled: false, curveSegments: 28 }); dk.rotateX(-Math.PI / 2); dk.translate(16.6, 0.06, -13.1); geo(g, c, dk);
    const gl = new THREE.TorusGeometry(2.715, 0.02, 6, 40, Math.PI * 0.76); gl.rotateZ(Math.PI * 1.12); gl.rotateX(-Math.PI / 2); gl.translate(16.6, 0.04, -13.1); geo(g, strip('public', '#ffb765', 4), gl);
    { const g2 = gl.clone(); g2.translate(0, 0.004, 0); geo(g, strip('fl3', '#ffb765', 4), g2, { tag: '2280' }); }
    dressDesk(S, W, { V, put: (tag, o) => obj(g, tag, o) }); crewPhoto(S, { V, put: (tag, o) => obj(g, tag, o) }, AT.photo);
    solid([14.3, 18.9, 11.7, 12.5, 0, 1.06]); solid([15.0, 18.2, 10.75, 11.7, 0, 1.06]); solid([15.8, 17.4, 10.42, 11, 0, 1.06]);
    // sign
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.2), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, metalness: 0.6, color: 0xe9e4da, emissive:0x57534c, emissiveIntensity:.31, map: canvasTex(1024, 656, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = `600 176px ${FONT}`; q.save(); q.letterSpacing = CAMPUS.length < 6 ? '14px' : '0px'; const m = q.measureText(CAMPUS).width; q.scale(CAMPUS.length < 6 ? 1.12 : Math.min(1, 960 / m), 1); q.fillText(CAMPUS, 20, 190); q.restore(); q.font = `500 78px ${FONT}`; CAMPUS_LINES.forEach((t, i) => q.fillText(t, 24, 310 + i * 92)); }), polygonOffset: true, polygonOffsetFactor: -2 })); sg.position.copy(V(21.95, 13.82, 4.55));
    const sgDark=sg.clone();sgDark.material=new THREE.MeshBasicMaterial({color:0x161a1c,map:sg.material.map,transparent:true,opacity:.87,depthWrite:false});
    sgDark.position.add(new THREE.Vector3(-.032,-.029,-.014));sgDark.renderOrder=-1;obj(g,'all',sgDark); obj(g, 'all', sg); W.campusSign = sg;
    if (quality() !== 'low') furnishWelcome({
      V, strip, max: quality() === 'max',
      put: (tag, mesh) => obj(g, tag, mesh),
      emit: (...args) => emit(g, ...args)
    });
    // plinths
    for (const [x, y, r] of [[20.6, 8.6, 1.3], [21.2, 3.9, 1.05]]) { cyl(g, c, x, y, 0.07, r, 0.36, { seg: 40 }); cyl(g, strip('exhibits', '#ffb765', 4.5), x, y, 0.02, r - 0.08, 0.05, { seg: 40 }); const k = r * 0.8; solid([x - k, x + k, y - k, y + k, 0, 0.43]); emit(g, [x, y - r - 0.2, 0.5], '#ffb060', 3, 4, 'exhibits', '2060'); }
    robot(g, 20.6, 8.6, 0.43, '2060', 'stand', -Math.PI / 2 + 0.25); W.dyn.sentry=robot(g, 19.12, 8.35, -0.80, '2280', 'sit', -Math.PI / 2 - 0.15); robot(g, 13.6, 9.6, 0.11, '2280', 'fallen', 0.7, Math.PI / 2 - 0.04); hound(g, 21.2, 3.9, 0.43);
    for (const [x, y, k] of [[19.2, 9.3, 0], [20.0, 3.2, 1]]) { solid([x - 0.12, x + 0.12, y - 0.12, y + 0.12, 0, 1.1]); infoStand(S, W, { V, put: (tag, o) => obj(g, tag, o), strip }, x, y, k); }
    // seats, planters
    for (const [x, y, r] of [[23.6, 10.9, 0.62], [23.7, 9.4, 0.5], [23.6, 6.2, 0.55], [23.7, 5.0, 0.45]]) { { const e = 0.045, P = [[0, 0.02], [r - 0.06, 0.02], [r - 0.06, 0.06], [r - 0.012, 0.075], [r, 0.11], [r, 0.40 - e], [r - e * 0.3, 0.40 - e * 0.3], [r - e, 0.40], [r * 0.5, 0.412], [0, 0.414]].map(p => new THREE.Vector2(...p)), ge = new THREE.LatheGeometry(P, 40); ge.translate(...V(x, y, 0).toArray()); geo(g, mat(A, 'cloth'), ge); } solid([x - r * 0.8, x + r * 0.8, y - r * 0.8, y + r * 0.8, 0, 0.45]); }
    for (const [x0, x1, y0, y1, h] of [[23.2, 24.7, 12.2, 13.8, 0.7], [0.4, 2.0, 0.6, 2.8, 0.8], [11.4, 13.8, 0.6, 1.6, 0.7], [12.9, 14.3, 12.3, 13.7, 0.75], [5.6, 8.6, 0.6, 1.5, 0.6]]) { box(g, c, [x0, x1, y0, y1, 0, h], { solid: true }); box(g, mat(A, 'soil'), [x0 + 0.08, x1 - 0.08, y0 + 0.08, y1 - 0.08, h, h + 0.02]); }
    emit(g, [7, 12, 3.2], '#ffc488', 13, 9, 'public', '2060'); emit(g, [16.6, 10.0, 2.4], '#ffc080', 9, 8, 'public', '2060'); emit(g, [20.6, 12.6, 5.5], '#ffc890', 12, 8, 'public', '2060');
    for (const [x, y] of [[0.14, 9.2], [12, 13.8]]) { box(g, strip('emergency', '#ff3520', 3), [x - 0.02, x + 0.05, y - 0.25, y + 0.02, 3.0, 3.12], { tag: '2060' }); } emit(g, [2.5, 8, 2.8], '#ff3a22', 13, 13, 'emergency', '2060'); emit(g, [14, 10, 3], '#ff3a22', 10, 11, 'emergency', '2060');
    // what still answers once the Core is running: a few fixtures, not a building
    for (const [x0, x1] of [[1, 2.9], [6.6, 8.5]]) box(g, strip('fl3', '#ffcf94', 3.4), [x0, x1, 12.26, 12.3, 3.52, 3.56], { tag: '2280' }); emit(g, [7.4, 11.6, 3.1], '#ffc488', 17, 11, 'fl3', '2280'); emit(g, [16.6, 10.2, 2.0], '#ffb765', 9, 8, 'fl3', '2280'); box(g, strip('fl3', '#ffb765', 4), [15.2, 18, 10.36, 10.38, -0.09, -0.06], { tag: '2280' }); emit(g, [-5, 4.4, 2.6], '#ffc890', 9, 9, 'fl3', '2280');
    // the lamp you can bring back
    const lp = new THREE.Group(); { const b = new Builder(); b.box(mat('prop', 'steel'), [-0.02, 0.02, -0.02, 0.02, 0, 1.75]); b.box(mat('prop', 'steel'), [-0.22, 0.22, -0.03, 0.03, 0, 0.04]); b.box(mat('prop', 'steel'), [-0.03, 0.03, -0.22, 0.22, 0, 0.04]); b.box(mat('prop', 'orange'), [-0.3, 0.3, -0.08, 0.08, 1.7, 1.98]); b.box(strip('lamp', '#ffc070', 7), [-0.26, 0.26, -0.095, -0.08, 1.74, 1.94]); b.box(mat('prop', 'orange'), [0.2, 0.55, -0.18, 0.18, 0, 0.3]); b.build(lp); } lp.position.copy(V(...AT.atriumLamp)); lp.rotation.y = Math.PI / 2; obj(g, '2280', lp);
    emit(g, [2.6, 7, 1.9], '#ffb868', 36, 13, 'lamp', '2280'); emit(g, [8, 12.2, 3.1], '#ffb868', 16, 10, 'lamp', '2280'); emit(g, [15.5, 10.2, 2.6], '#ffb868', 14, 10, 'lamp', '2280');
    for (let i = 0; i < 26; i++) { const x = 1 + R() * 23, y = 1 + R() * 12, s = 0.12 + R() * 0.35; if (Math.abs(y - 6.6) < 1.3 || (y < 3.4 && x > 19) || (x < 3 && y > 3.6)) continue; rock(g, 'atrium', x, y, s * 0.2, s, '2280', i); }
  }
  // the machines: new and lit on their plinths, or two hundred and twenty years after
  var skins; function skinOf(old) { return (skins ||= {})[+old] ||= { shell: paint(S, old ? { color: 0xb9b2a0, rough: 0.55, tex: 0.5, bump: 0.35, wear: 0.9, years: 0.85, env: 0.7 } : { color: 0xe2ded4, rough: 0.34, tex: 0.12, bump: 0.12, wear: 0.05, env: 0.8, coat: 0.5 }), frame: paint(S, { color: old ? 0x57534a : 0x24262a, rough: old ? 0.8 : 0.45, metal: old ? 0.1 : 0.35, tex: 0.4, bump: 0.4, wear: old ? 0.4 : 0, years: old ? 0.7 : 0, env: 0.8 }), visor: old ? paint(S, { color: 0x0b0d0f, rough: 0.35, years: 0.4, tex: 0.3 }) : paint(S, { color: 0x050608, rough: 0.08, tex: 0, bump: 0, env: 1.2 }) }; }
  function sculpt(g, tag, list, at, rot, old) { const G = new THREE.Group(), m = skinOf(old); for (const [k, ge] of list) { const o = new THREE.Mesh(ge, m[k]); o.castShadow = o.receiveShadow = true; o.layers.enable(1); G.add(o); } G.position.copy(V(...at)); G.rotation.set(rot[0], rot[1], rot[2] || 0, 'YXZ'); obj(g, tag, G); if (!rot[0]) standing(g, tag, G); return G; }
  // where it touches, it is dark: the lowest three centimetres, gathered into feet
  var footMat; function standing(g, tag, G) {
    G.updateMatrixWorld(true); const p = new THREE.Vector3(), F = [], y0 = G.position.y; for (const o of G.children) { const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i++) { p.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); if (p.y - y0 > 0.035) continue; let f = F.find(f => p.x > f[0] - 0.05 && p.x < f[1] + 0.05 && p.z > f[2] - 0.05 && p.z < f[3] + 0.05); if (!f) F.push(f = [p.x, p.x, p.z, p.z]); f[0] = Math.min(f[0], p.x); f[1] = Math.max(f[1], p.x); f[2] = Math.min(f[2], p.z); f[3] = Math.max(f[3], p.z); } }
    if (!F.length || F.length > 8) return; footMat ||= new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTex(64, 64, c => { const r = c.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(0.5, 'rgba(0,0,0,.48)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.clearRect(0, 0, 64, 64); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }) });
    for (const [a, b, c, d] of F) { const o = new THREE.Mesh(new THREE.PlaneGeometry(b - a + 0.12, d - c + 0.12), footMat); o.rotation.x = -Math.PI / 2; o.position.set((a + b) / 2, y0 + 0.003, (c + d) / 2); o.renderOrder = 1; obj(g, tag, o); }
  }
  function robot(g, x, y, z, tag, how, yaw, tip = 0) { return sculpt(g, tag, pose('robot', POSES[how]), [x, y, z], [tip, yaw], tag === '2280'); }
  // light wrapping round the edge of cloth and hair, from the sun behind and the sky above
  const rimLit = (m, k = 1) => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 rv = normalize(vViewPosition), ru = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; float re = pow(1. - clamp(dot(normal, rv), 0., 1.), 4.2);
        totalEmissiveRadiance += re * ${k.toFixed(2)} * (directionalLights[0].color * smoothstep(-.35, .9, dot(normal, directionalLights[0].direction)) * 1.5 + hemisphereLights[0].skyColor * (.25 + 1.4 * clamp(dot(normal, ru) + .35, 0., 1.))) * (.35 + 1.2 * diffuseColor.rgb); }`); }; m.customProgramCacheKey = () => 'rim' + k; return m; };
  // Somebody at the rail. Never in play, which is first person: only on the title and end pictures.
  const people = {}; W.people = people;
  W.person = (who, at) => { if (!who) { for (const o of Object.values(people)) o.visible = false; return null; }
    if (!people[who]) { const C = { coat: [0x54564e, 0.88], trousers: [0x3a3b3c, 0.95], boots: [0x2a211b, 0.7], face: [0xa8785e, 0.6], hair: [0x5b5854, 0.85], hairF: [0x3a2519, 0.8], suit: [0x6a614c, 0.92], trim: [0x4a463c, 0.75], pack: [0x4a4537, 0.9], helmet: [0x8c887c, 0.34] }, G = people[who] = new THREE.Group();
      for (const [k, ge] of ({ founder, inheritor })[who]()) G.add(mesh(ge, rimLit(surfaceMaterial(null, { tint: C[k][0], rough: C[k][1], age: 0 }), k === 'pack' ? 0.16 : k === 'trim' ? 0.3 : who === 'founder' && k !== 'hair' ? 2.4 : 0.8))); W.groups.ext.add(G); }
    const G = people[who]; G.visible = true; G.position.copy(V(at[0], at[1], at[2])); G.rotation.y = Math.PI / 2 + at[3]; return G; };
  function hound(g, x, y, z, yaw = -2.214) { for (const t of ['2060', '2280']) sculpt(g, t, parts('hound'), [x, y, z], [0, yaw], t === '2280'); }
  // a face of living rock along a wall at y: split on its joints, each block with its own lean and its own step out
  function crag(g, m, y, out, x0, x1, z0, z1, seed, room) { const q = rng(seed * 13 + 1), B = [], nx = 5, nz = 4, W0 = x1 - x0, H = z1 - z0; for (let i = -1; i <= nx; i++) for (let j = -1; j <= nz; j++) B.push([(i + 0.15 + q() * 0.7) * W0 / nx, (j + 0.15 + q() * 0.7) * H / nz, 0.03 + q() * 0.20, (q() - 0.5) * 0.26, (q() - 0.62) * 0.30]);
    const f = (x, h) => { let a = 1e9, b = 1e9, k = 0; const xx = x + h * 0.22 + 0.05 * Math.sin(h * 5 + seed), hh = h - x * 0.10; B.forEach((c, i) => { const d = Math.hypot((xx - c[0]) * 0.8, (hh - c[1]) * 1.25); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); const c = B[k], e = b - a; return Math.max(0.01, c[2] + (xx - c[0]) * c[3] + (hh - c[1]) * c[4]) * Math.min(1, 0.35 + e * 5) + 0.012 * Math.sin(x * 9 + h * 7) * Math.sin(h * 13 - x * 5); };
    const NX = Math.round(W0 / 0.09), NH = Math.round(H / 0.09), p = [], idx = []; for (let j = 0; j <= NH; j++) for (let i = 0; i <= NX; i++) { const x = i / NX * W0, h = j / NH * H; p.push(x0 + x, z0 + h, -(y + out * Math.min(0.30, f(x, h)))); } for (let j = 0; j < NH; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; out > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    let ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(idx); ge.computeVertexNormals(); ge = ge.toNonIndexed(); ge.userData.faceUV = true; geo(g, m, ge, { room }); }
  function rock(g, area, x, y, z, s, tag, seed, sq = 0.6, det = 0) {
    const q = rng(seed * 7 + 3); let ge = new THREE.IcosahedronGeometry(s, det ? det : s > 1.4 ? 11 : s > 0.7 ? 6 : 4); ge = mergeVertices(ge.deleteAttribute('uv').deleteAttribute('normal'));
    // granite breaks along planes: a lumpy ball with slabs taken off it
    const p = ge.attributes.position, v = new THREE.Vector3(), cut = Array.from({ length: s > 0.7 ? 19 : 12 }, () => [new THREE.Vector3(q() - 0.5, (q() - 0.5) * 0.9, q() - 0.5).normalize(), s * (0.52 + q() * 0.34)]), J = s > 0.7 ? [new THREE.Vector3(q() - 0.5, 0.9, q() - 0.5).normalize(), new THREE.Vector3(q() - 0.5, (q() - 0.5) * 0.3, q() - 0.5).normalize()] : [], jw = J.map(() => s * (0.34 + q() * 0.2)), h = [q() * 6, q() * 6, q() * 6];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().divideScalar(s); v.multiplyScalar(1 + 0.09 * Math.sin(u.x * 5 + h[0]) * Math.sin(u.z * 4 + h[1]) + 0.05 * Math.sin(u.y * 11 + h[2] + u.x * 6)); for (const [n, d] of cut) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.97); } J.forEach((n, k) => { const t = v.dot(n) / jw[k] + h[k] + 0.12 * Math.sin(u.x * 4 + u.z * 5), f = Math.abs(t - Math.round(t)), L = v.length(); v.multiplyScalar(1 - 0.05 * Math.max(0, 1 - f / 0.10) - 0.045 * (Math.sin(Math.round(t) * 7.7 + k * 3) * 0.5 + 0.5)); }); v.multiplyScalar(1 + 0.012 * Math.sin(u.x * 23 + h[1]) * Math.sin(u.y * 19 + u.z * 21)); p.setXYZ(i, v.x, v.y * sq, v.z); } ge.computeVertexNormals(); ge = ge.toNonIndexed(); ge.userData.faceUV = true; geo(g, mat(area, area === 'ext' ? 'rock' : 'concrete'), at(ge, x, y, z, q() * 6), { tag });
  }

  // ---- framed work: drawn here, hung on a wall, faded by the years
  function hang(g, kind, x, y, z, w, h, ry) {
    const tx = canvasTex(768, Math.round(768 * h / w), (c, W2, H) => drawing(c, W2, H, kind)), m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55, emissive: 0 }); W.signs.push(m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.copy(V(x, y, z)); o.rotation.y = ry; o.receiveShadow = true; obj(g, 'all', o);
  }
  // ================================================================ reception, archive, links, yard
  { const g = 'L1', st = mat('prop', 'steel');
    for (const y of [2.4, 7.6]) { box(g, strip('public', '#ffd09a', 3), [-8.6, -1.4, y - 0.03, y + 0.03, 3.24, 3.29]); emit(g, [-5, y, 2.8], '#ffc890', 27, 11, 'public', '2060'); }
    emit(g, [-5, 5, 2.8], '#ff3a22', 11, 11, 'emergency', '2060'); emit(g, [-12, 5, 2.6], '#ff3a22', 9, 7, 'emergency', '2060'); box(g, strip('emergency', '#ff3520', 3), [-9.88, -9.82, 5.95, 6.25, 2.62, 2.72], { tag: '2060' });
    const sofa = (x0, x1, y0, y1, n, along) => { const oak = mat('recep', 'oak'), cl = mat('recep', 'cloth'), blk = mat('prop', 'black'); solid([x0, x1, y0, y1, 0, 0.44]); box(g, blk, [x0 + 0.08, x1 - 0.08, y0 + 0.08, y1 - 0.08, 0, 0.10]); box(g, oak, [x0, x1, y0, y1, 0.10, 0.25]); for (let i = 0; i < n; i++) { const a = along === 'y' ? [x0 + 0.02, x1 - 0.02, y0 + (y1 - y0) * i / n + 0.012, y0 + (y1 - y0) * (i + 1) / n - 0.012] : [x0 + (x1 - x0) * i / n + 0.012, x0 + (x1 - x0) * (i + 1) / n - 0.012, y0 + 0.02, y1 - 0.02]; const ge = new RoundedBoxGeometry(a[1] - a[0], 0.19, a[3] - a[2], 4, 0.055); ge.userData.faceUV = true; geo(g, cl, at(ge, (a[0] + a[1]) / 2, (a[2] + a[3]) / 2, 0.345, 0), {}); } };
    sofa(-9.4, -8.6, 1.0, 3.6, 3, 'y'); sofa(-3.4, -1.2, 9.0, 9.7, 3, 'x');
    // a low table, and a rug worn to the warp
    box(g, mat('recep', 'cloth'), [-8.45, -6.6, 1.0, 3.6, 0.002, 0.014]); box(g, mat('recep', 'oak'), [-7.9, -7.2, 1.7, 2.9, 0.30, 0.34], { solid: true }); for (const [x, y] of [[-7.82, 1.78], [-7.28, 1.78], [-7.82, 2.82], [-7.28, 2.82]]) box(g, mat('prop', 'black'), [x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0.014, 0.30]); for (const [x, y, h] of [[-7.66, 2.05, 0], [-7.64, 2.06, 1], [-7.42, 2.6, 0]]) box(g, mat('prop', h ? 'crate' : 'white'), [x, x + 0.21, y, y + 0.29, 0.34 + h * 0.016, 0.355 + h * 0.016]);
    { const [a, b2, c, d] = [-1.75, -0.55, 7.35, 8.5], cn = mat('recep', 'concrete'); box(g, cn, [a, b2, c, c + 0.09, 0, 0.62]); box(g, cn, [a, b2, d - 0.09, d, 0, 0.62]); box(g, cn, [a, a + 0.09, c + 0.09, d - 0.09, 0, 0.62]); box(g, cn, [b2 - 0.09, b2, c + 0.09, d - 0.09, 0, 0.62]); box(g, mat('recep', 'soil'), [a + 0.09, b2 - 0.09, c + 0.09, d - 0.09, 0, 0.55]); solid([a, b2, c, d, 0, 0.62]); }
    for (const [x, k] of [[-3.15, 'walker'], [-1.75, 'hand']]) { box(g, mat('recep', 'oak'), [x - 0.60, x + 0.60, 0.205, 0.235, 1.18, 2.08]); hang(g, k, x, 0.2365, 1.63, 1.12, 0.82, Math.PI); }
    box(g, mat('recep', 'oak'), [-9.4, -7.0, 8.7, 9.3, 0, 1.05], { solid: true }); box(g, mat('recep', 'concrete'), [-9.5, -6.9, 8.6, 9.4, 1.05, 1.1]);
    box(g, mat('recep', 'concrete'), [-1.6, -0.5, 0.5, 1.7, 0, 0.7], { solid: true });
    // the way out, underfoot: green against a red room
    for (const y of [3.86, 6.14]) for (const [a, b] of [[0.4, 8], [-9.6, -0.35], [-13.7, -10.3]]) for (let x = a + 0.2; x < b; x += 0.8) box(g, strip('emergency', '#7dffa6', 1.8), [x - 0.075, x + 0.075, y - 0.014, y + 0.014, 0.004, 0.012], { tag: '2060' });
    // Reception: a planted bench, books, and the view it was built for
    { const oak = mat('recep', 'oak'), blk = mat('prop', 'black'); box(g, blk, [-8.32, -4.68, 9.83, 9.875, 1.52, 3.08]); hang(g, 'view', -6.5, 9.824, 2.3, 3.5, 1.42, 0);
      for (const [x, k] of [[-2.5, 0], [-2.44, 1], [-2.39, 0]]) box(g, k ? mat('prop', 'crate') : mat('prop', 'white'), [x, x + 0.045, 9.2, 9.42, 0.42, 0.72]);
      box(g, oak, [-9.8, -9.3, 0.3, 0.9, 0, 0.55], { solid: true }); box(g, mat('prop', 'white'), [-1.3, -0.8, 0.9, 1.25, 0.7, 0.722]); box(g, blk, [-1.24, -0.95, 0.95, 1.2, 0.722, 0.735]); }
    // the message terminal: one console, facing the way out of the room
    { const [x, y] = AT.desk, wh = mat('recep', 'concrete'), blk = mat('prop', 'black'); box(g, wh, [x - 0.42, x + 0.42, y - 0.62, y - 0.24, 0, 0.98], { solid: true }); box(g, blk, [x - 0.46, x + 0.46, y - 0.66, y - 0.2, 0.98, 1.02]); box(g, strip('public', '#ffb765', 4), [x - 0.38, x + 0.38, y - 0.2399, y - 0.2375, 0.03, 0.045]);
      const sc = mesh(new RoundedBoxGeometry(0.78, 0.48, 0.03, 3, 0.012), blk); sc.position.copy(V(x, y - 0.44, 1.32)); sc.rotation.x = 0.24; obj(g, 'all', sc); box(g, blk, [x - 0.04, x + 0.04, y - 0.52, y - 0.44, 1.02, 1.2]); box(g, mat('prop', 'steel'), [x - 0.14, x + 0.14, y - 0.58, y - 0.36, 1.02, 1.028]);
      const lit = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ map: canvasTex(560, 320, (q, w, h) => { q.fillStyle = '#0b1518'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffcf92'; q.font = `600 38px ${FONT}`; q.fillText('LONG-RANGE RELAY', 34, 62); q.fillStyle = '#9fd6cb'; q.font = `500 28px ${FONT}`; q.fillText('EXTERNAL NETWORK   ONLINE', 34, 112); q.strokeStyle = '#ffcf92'; q.lineWidth = 4; q.beginPath(); for (let i = 0; i <= 120; i++) q[i ? 'lineTo' : 'moveTo'](34 + i * 4.1, 210 + Math.sin(i * 0.5) * 40 * Math.sin(i * 0.052) ** 2); q.stroke(); }) })); lit.position.copy(V(x, y - 0.415, 1.325)); lit.rotation.set(-0.24, Math.PI, 0, 'YXZ'); W.dyn.termScreen = lit; { const out = new THREE.Mesh(lit.geometry, lit.material); const back = mesh(new RoundedBoxGeometry(0.78, 0.48, 0.022, 3, 0.01), blk); back.position.copy(V(x, y - 0.592, 1.317)); back.rotation.x = 0.24; obj(g, '2060', back); out.position.copy(V(x, y - 0.6045, 1.3141)); out.rotation.x = 0.24; obj(g, '2060', out); } /* the same page on the public side, so whoever comes in can read it */ lit.userData.relay = lit.material.map; lit.userData.report = canvasTex(560, 320, (q, w, h) => { q.fillStyle = '#0b1518'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffcf92'; q.font = `600 38px ${FONT}`; q.fillText('EVENING REPORT', 34, 62); q.fillStyle = '#9fd6cb'; q.font = `500 26px ${FONT}`; [['SOLAR ACTIVITY', 'RISING'], ['CITY GRID', 'NORMAL'], ['EXPEDITION SHIP', 'WEAK SIGNAL'], ['CAMPUS', 'CLOSED']].forEach(([a, b], i) => { q.fillStyle = '#9fd6cb'; q.fillText(a, 34, 122 + i * 46); q.fillStyle = i % 2 ? '#d7e4e6' : '#f2b750'; q.fillText(b, 330, 122 + i * 46); }); }); obj(g, '2060', lit); emit(g, [x, y + 0.2, 1.6], '#ffcf92', 3.4, 4, 'office', '2060'); }
    // staff link
    box(g, strip('public', '#ffd09a', 2.6), [-12.03, -11.97, 1.8, 7.8, 3.24, 3.29]); emit(g, [-12, 4.8, 2.8], '#ffd0a0', 18, 9, 'public', '2060');
    box(g, mat('staff', 'steel'), [-13.8, -13.3, 1.2, 3.8, 0, 1.9], { solid: true });
    // the drawings everything in the Atrium started as
    ['walker', 'carrier', 'hand', 'arm'].forEach((k, i) => { const x = -8.9 + i * 1.75; box(g, mat('prop', 'black'), [x - 0.68, x + 0.68, 10.125, 10.16, 1.12, 2.16]); hang(g, k, x, 10.166, 1.64, 1.24, 0.92, Math.PI); });
    for (const y of [14.4, 17.4]) { box(g, mat('archive', 'oak'), [-0.16, -0.125, y - 0.9, y + 0.9, 0.95, 2.35]); hang(g, y < 15 ? 'eye' : 'knee', -0.168, y, 1.65, 1.5, 1.1, -Math.PI / 2); }
    mat('archive', 'oak').color.set(0xa8b896); mat('archive', 'concrete').color.set(0xd0dff2);   // the same wood as its tables, not the Atrium's red
    // archive cases
    const rec = (x, y, tag) => { box(g, mat('archive', 'oak'), [x - 0.45, x + 0.45, y - 0.3, y + 0.3, 0.06, 0.8], { solid: true, tag }); box(g, mat('prop', 'black'), [x - 0.4, x + 0.4, y - 0.25, y + 0.25, 0, 0.06], { tag }); box(g, mat('prop', 'black'), [x - 0.46, x + 0.46, y - 0.31, y + 0.31, 0.8, 0.85], { tag }); box(g, strip('exhibits', '#bfe8ff', 1.8), [x - 0.42, x + 0.42, y - 0.27, y - 0.255, 0.851, 0.862], { tag }); for (let i = 0; i < 5; i++) if (i !== 2) box(g, mat('prop', 'bright'), [x - 0.32 + i * 0.15, x - 0.31 + i * 0.15, y - 0.12, y + 0.12, 0.9, 1.14], { tag, ghost: true }); };
    const CASES = [[AT.recording[0], AT.recording[1]], [-1.0, 16.4], [-3.0, 11.2]]; for (const [x, y] of CASES) rec(x, y, 'all');
    for (const [x, y] of CASES) for (const [ax, v, a0, a1] of [['x', x - 0.45, y - 0.3, y + 0.3], ['x', x + 0.45, y - 0.3, y + 0.3], ['y', y - 0.3, x - 0.45, x + 0.45], ['y', y + 0.3, x - 0.45, x + 0.45]]) pane(g, ax, v, a0, a1, 0.86, 1.4);
    { const q = rng(2060), slots = [], box2 = ['crate', 'cloth', 'steel', 'oak', 'crate', 'cloth']; for (let i = 0; i < 2; i++) { const y = 15.2 + i * 1.2; solid([-6.6, -3.4, y, y + 0.35, 0, 1.9]); for (let k = 0; k < 4; k++) for (const e of [0, 0.31]) { const x = -6.6 + k * 1.053; box(g, mat('archive', 'steel'), [x, x + 0.04, y + e, y + e + 0.04, 0, 1.92]); } // open racking: records you can see
      for (const z of [0.1, 0.55, 1.0, 1.45, 1.88]) { box(g, mat('archive', 'steel'), [-6.6, -3.4, y, y + 0.35, z, z + 0.03]); if (z < 1.8) for (let x = -6.52; x < -3.6;) { const w = 0.12 + q() * 0.34, h = 0.17 + q() * 0.2; if (q() < 0.8) { const b = [x, Math.min(-3.45, x + w), y + 0.03, y + 0.31, z + 0.03, z + 0.03 + h]; box(g, mat('prop', box2[q() * 6 | 0]), b, { ghost: true }); slots.push(b); } x += w + 0.02 + (q() < 0.2 ? 0.2 : 0); } } }
      dressArchive(S, W, { put: (tag, o) => obj(g, tag, o), slots, cases: CASES.slice(0, 1) }); W.cases = CASES; solid([-5.55, -5.05, 14.62, 14.98, 0, 0.3], 'AR'); }
    box(g, strip('public', '#ffe0b6', 2.6), [-7.6, -2, 12.5, 12.56, 3.24, 3.29]); box(g, strip('public', '#ffe0b6', 2.6), [-7.6, -2, 18.2, 18.26, 3.24, 3.29]); emit(g, [-4.6, 12.6, 2.8], '#ffd2a0', 25, 11, 'public', '2060'); emit(g, [-5.6, 18.6, 2.8], '#ffd2a0', 25, 11, 'public', '2060'); emit(g, [-8.4, 17, 2.2], '#ffd2a0', 5, 6, 'tech', '2060'); emit(g, [-1.6, 17.4, 1.5], '#9fdcff', 5, 5, 'exhibits', '2060');
    W.dyn.board = mesh(new THREE.BoxGeometry(0.1, 1.15, 2.0), st); W.dyn.board.position.copy(V(-9.82, 17.4, 1.45)); obj(g, 'all', W.dyn.board);
    vent(g, ...AT.ventAR, -1);
    // the stand the one closure panel is kept on
    { const [x, y] = AT.rack; box(g, st, [x - 0.8, x + 0.8, y - 0.1, y + 0.26, 0, 0.18]); for (const s of [-0.75, 0.7]) box(g, st, [x + s, x + s + 0.05, y + 0.18, y + 0.26, 0, 1.7]); box(g, mat('prop', 'amber'), [x - 0.8, x + 0.8, y - 0.11, y - 0.1, 0.05, 0.12]); solid([x - 0.8, x + 0.8, y - 0.1, y + 0.26, 0, 1.6]); }
    // inspection link
    box(g, strip('tech', '#ffe0b6', 2.2), [-8, 9, 22.9, 22.95, 3.2, 3.26]); emit(g, [-4, 21.8, 2.6], '#ffd9a8', 16, 10, 'tech', '2060'); emit(g, [5, 21.8, 2.6], '#ffd9a8', 16, 10, 'tech', '2060');
    for (const [z, r] of [[2.55, 0.11], [2.3, 0.07], [2.12, 0.05]]) { const p = new THREE.CylinderGeometry(r, r, 19.4, 10); p.rotateZ(Math.PI / 2); p.translate(0, z, -23.2); geo(g, mat('insp', 'bright'), p); }
    // yard
    for (const [x, y, s, k] of [[-21.6, 18.4, 1.2, 0], [-21.8, 16.8, 0.9, 0], [-20.4, 18.9, 0.8, 0], [-15.4, 18.8, 1.1, 0]]) box(g, mat('ext', 'crate'), [x - s / 2, x + s / 2, y - s / 2, y + s / 2, 0, s * 0.8], { solid: true });
    box(g, st, [-22.9, -14.1, 11.0, 11.2, 3.7, 3.95]); box(g, st, [-22.9, -14.1, 19, 19.2, 3.7, 3.95]); box(g, mat('prop', 'amber'), [-18.8, -18.4, 11, 19.2, 3.95, 4.25]);
    box(g, strip('public', '#ffdcae', 3), [-18.4, -17.0, 19.8, 19.86, 3.0, 3.08]); emit(g, [-17.6, 18.6, 3], '#ffd2a0', 14, 10, 'public', '2060');
    const gate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), new THREE.MeshStandardMaterial({ color: 0x4a4f50, metalness: 0.5, roughness: 0.6, map: canvasTex(256, 192, (q, w, h) => { q.fillStyle = '#9a9a94'; q.fillRect(0, 0, w, h); q.fillStyle = '#6d6d68'; for (let y = 0; y < h; y += 12) q.fillRect(0, y, w, 3); }) })); gate.position.copy(V(-22.86, 14.5, 1.6)); gate.rotation.y = Math.PI / 2; obj(g, 'all', gate);
  }
  // A moisture aperture: the hazard both options share.
  function vent(g, x, y, z, s) {
    const h = 0.6, st = mat('prop', 'steel'), y0 = y + s * 0.0, d = s * 0.05;
    box(g, mat('prop', 'amber'), [x - h - 0.1, x + h + 0.1, Math.min(y0, y0 + d), Math.max(y0, y0 + d), z - h - 0.1, z + h + 0.1]);
    box(g, strip('dead', '#000', 0), [x - h, x + h, Math.min(y0, y0 + d * 1.1), Math.max(y0, y0 + d * 1.1), z - h, z + h]);
    for (let i = 0; i < 6; i++) box(g, st, [x - h, x + h, Math.min(y0, y0 + d * 1.6), Math.max(y0, y0 + d * 1.6), z - h + 0.08 + i * 0.2, z - h + 0.13 + i * 0.2]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, z % 15 > 0 ? 1.5 : 1.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasTex(256, 256, (q, w, hh) => { const r = rng(5); for (let i = 0; i < 70; i++) { const px = 30 + r() * 196, l = 60 + r() * 190, gr = q.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(12,16,14,.34)'); gr.addColorStop(1, 'rgba(12,16,14,0)'); q.fillStyle = gr; q.fillRect(px, 0, 2 + r() * 10, l); } }) }));
    m.position.copy(V(x, y0 + s * 0.008, z - h - 0.8)); if (s > 0) m.rotation.y = Math.PI; obj(g, 'all', m);
  }

  // ================================================================ B1
  { const g = 'B1', z = -15, st = mat('prop', 'steel'), br = mat('prop', 'bright'), wh = mat('prop', 'white'), am = mat('prop', 'amber');
    for (const y of [3.4, 8.6]) for (let x = -12; x < 10; x += 4.6) box(g, strip('tech', '#ffeacb', 2.8), [x, x + 3.2, y - 0.04, y + 0.04, z + 3.92, z + 3.97]);
    for (const x of [-10.5, -4, 2.5, 8.4]) emit(g, [x, 6, z + 3.3], '#ffdcb0', 20, 10, 'tech', '2060');
    for (let x = -11.5; x < 11; x += 5.6) box(g, mat('shop', 'concrete'), [x, x + 0.4, 1, 11, z + 3.6, z + 4.0]);
    // travelling crane, benches, an arm
    for (const y of [1.5, 10.5]) box(g, st, [-13.8, 10.8, y - 0.1, y + 0.1, z + 3.12, z + 3.35]); box(g, am, [-1.0, -0.5, 1.5, 10.5, z + 3.2, z + 3.48]); box(g, st, [-0.9, -0.6, 8.6, 9.1, z + 2.8, z + 3.2]); box(g, st, [-0.77, -0.73, 8.83, 8.87, z + 2.3, z + 2.8]);
    const bench = (x0, x1, y0, y1) => { box(g, mat('shop', 'oak'), [x0, x1, y0, y1, z + 0.88, z + 0.94], { solid: true, swap: true }); for (const x of [x0 + 0.05, x1 - 0.1]) for (const y of [y0 + 0.05, y1 - 0.1]) box(g, st, [x, x + 0.05, y, y + 0.05, z, z + 0.88], { ghost: true }); solid([x0, x1, y0, y1, z, z + 0.94]);
      const P = corePaint(), n = Math.round((x1 - x0) / 1.8), w = (x1 - x0) / n, up = y0 > 6; for (let i = 0; i < n; i++) { const B = sculptOf('maker', { bench: P.steel }); B.scale.set(w / 1.82, 0.9 / 0.82, 0.8); if (!up) B.rotation.y = Math.PI; put(g, 'all', B, x0 + w * (i + 0.5), (y0 + y1) / 2 + (up ? -0.08 : 0.08), z); } };
    bench(2.0, 6.2, 10.0, 10.86); bench(-9.6, -4.0, 1.14, 2.0); bench(4.0, 8.6, 1.14, 2.0);
    const r2 = rng(44); for (let i = 0; i < 26; i++) { const x = i < 13 ? -9.4 + i * 0.41 : 4.1 + (i - 13) * 0.34, s = 0.05 + r2() * 0.1, h = 0.08 + r2() * 0.3; box(g, [st, br, wh, am, mat('prop', 'orange')][r2() * 5 | 0], [x - s, x + s, 1.4, 1.4 + s * 2, z + 0.94, z + 0.94 + h], { ghost: true }); }   // what lay here is sculpted now
    for (const [x0, w] of [[-9.4, 5.2], [4.2, 4.2]]) { box(g, mat('shop', 'steel'), [x0, x0 + w, 1.12, 1.16, z + 1.35, z + 2.5]); for (let i = 0; i < w * 4; i++) { const h = 0.15 + r2() * 0.45; box(g, br, [x0 + 0.1 + i * 0.25, x0 + 0.14 + i * 0.25, 1.16, 1.19, z + 2.35 - h, z + 2.35], { ghost: true }); } }
    solid([6.25, 7.35, 5.85, 6.95, z, z + 2]); shopThings(g, z);
    box(g, mat('shop', 'crate'), [-3.7, -2.1, 4.5, 5.6, z, z + 0.9], { ghost: true }); solid([-3.7, -2.1, 4.5, 5.6, z, z + 0.9]); box(g, mat('shop', 'crate'), [-2.62, -2.16, 4.6, 5.45, z + 0.9, z + 1.3], { ghost: true });
    // floor lines point along the safe route
    for (const [b] of [[[-13.6, 10.6, 3.9, 3.98]], [[-13.6, 10.6, 8.2, 8.28]]]) box(g, am, [...b, z, z + 0.006], { skip: 'b', tint: 0.8 });
    vent(g, ...AT.ventWP, -1);
    // the bay the activation kit waits in
    { const [x, y] = AT.cart; for (const s of [-1.1, 1.04]) { box(g, am, [x + s, x + s + 0.06, y - 1, y + 1, z, z + 0.007], { skip: 'b' }); box(g, am, [x - 1.1, x + 1.1, y + s, y + s + 0.06, z, z + 0.007], { skip: 'b' }); } }
    // receiving
    for (const x of [12.4, 15.6]) box(g, strip('tech', '#ffeacb', 2.8), [x, x + 2.2, 10.96, 11.04, z + 3.32, z + 3.37]); emit(g, [15, 11, z + 2.9], '#ffdcb0', 17, 9, 'tech', '2060');
    for (const [x, m] of [[AT.metal[0], br], [AT.polymer[0], mat('prop', 'orange')]]) { box(g, mat('recv', 'steel'), [x - 0.46, x + 0.46, 11.68, 12.34, z, z + 0.75], { ghost: true, stand: true }); solid([x - 0.46, x + 0.46, 11.68, 12.34, z, z + 0.75]); const P = corePaint(), metal = m === br; put(g, 'all', sculptOf('tub', { shell: metal ? P.grey : P.green, dark: P.dark }), x, 12.01, z); const one = (dx, dy, dz, rx, ry, rz) => put(g, 'all', sculptOf(metal ? 'bar' : 'reel', { core: metal ? P.bright : P.orange, flange: P.grey }), x + dx, 12.01 + dy, z + dz).rotation.set(rx, ry, rz);
      if (metal) for (let i = 0; i < 15; i++) { const h = i % 5 * 3.7 + i, l = i / 5 | 0; one(Math.sin(h) * 0.05, -0.2 + (i % 5) * 0.1 + Math.sin(h * 2.3) * 0.012, 0.585 + l * 0.042, Math.sin(h * 1.7) * 0.18, Math.sin(h * 3.1) * (l === 2 ? 0.35 : 0.1), Math.sin(h * 0.9) * 0.03); }
      else for (const [dx, dy, dz, rx, ry, rz] of [[-0.25, -0.1, 0.61, 0.05, 0, 0.1], [0.07, -0.12, 0.605, -0.04, 1, 0.03], [-0.08, 0.13, 0.62, 0.1, 2, -0.06], [0.24, 0.1, 0.61, 0, 0.5, 0.06], [-0.13, 0.0, 0.70, 0.16, 0, 0.13], [0.17, -0.02, 0.695, -0.1, 0.3, -0.15], [0.33, -0.08, 0.72, 0.2, 0.4, -1.15]]) one(dx, dy, dz, rx, ry, rz); }
    for (const [x0, x1, y0, y1, h] of [[16.6, 18.8, 8.2, 9.0, 0.9], [17.2, 18.6, 8.3, 8.95, 1.5], [17.7, 18.6, 12.8, 13.7, 1.0]]) { box(g, mat('recv', 'crate'), [x0, x1, y0, y1, z, z + h], { ghost: true, stand: true }); solid([x0, x1, y0, y1, z, z + h]); }
    { const P = corePaint(), C = (x, y, zz, sx, sy, sz, yaw, o) => { const c = put(g, 'all', sculptOf('chest', { shell: o ? P.orange : P.green, dark: P.dark }), x, y, zz); c.scale.set(sx, sz, sy); c.rotation.y = yaw; }; C(17.13, 8.6, z, 0.97, 1.0, 1, 0); C(18.25, 8.6, z, 0.98, 1.0, 1, 0.02); C(17.92, 8.63, z + 0.9, 1.22, 0.86, 0.68, 0, 1); C(18.15, 13.25, z, 0.82, 1.08, 1.11, 0.03); }
    { const M = W.dyn.module = new THREE.Group(), b = new Builder(); b.box(mat('prop', 'white'), [-0.15, 0.15, -0.1, 0.1, 0, 0.05]); b.box(mat('prop', 'orange'), [-0.15, 0.15, -0.1, -0.07, 0.05, 0.075]); b.box(mat('prop', 'black'), [-0.11, 0.05, -0.05, 0.07, 0.05, 0.068]); b.box(mat('prop', 'bright'), [0.07, 0.13, -0.05, 0.07, 0.05, 0.062]); b.build(M); M.position.copy(V(16.9, 8.6, z + 0.905)); M.rotation.y = 0.3; obj(g, '2280', M); }
    // the printer
    { const [x, y] = AT.printer; box(g, mat('recv', 'steel'), [x - 0.9, x + 0.9, y - 0.42, y + 0.62, z, z + 0.82], { ghost: true, stand: true }); solid([x - 0.9, x + 0.9, y - 0.42, y + 0.62, z, z + 0.82]); box(g, wh, [x - 0.62, x + 0.62, y - 0.36, y + 0.56, z + 0.82, z + 0.9], { ghost: true });
      for (const a of [-0.48, 0.456]) for (const b of [-0.332, 0.508]) box(g, wh, [x + a, x + a + 0.05, y + b, y + b + 0.05, z + 0.9, z + 1.62], { ghost: true }); box(g, wh, [x - 0.62, x + 0.62, y - 0.36, y + 0.56, z + 1.62, z + 1.7], { ghost: true });
      { const P = corePaint(); put(g, 'all', sculptOf('maker', { bench: P.steel, shell: P.grey, dark: P.dark, reel: P.orange }), x, y, z); }
      const P = W.dyn.printer = { bar: mesh(new THREE.BoxGeometry(0.92, 0.045, 0.05), br), head: mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), mat('prop', 'orange')), part: null, x, y, z: z + 0.92 };
      P.tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 3.4, 1) })); P.tip.position.y = -0.1; P.head.add(P.tip); P.tip.visible = false; obj(g, 'all', P.bar); obj(g, 'all', P.head); P.bar.position.copy(V(x, y + 0.06, z + 1.4)); P.head.position.copy(V(x, y + 0.06, z + 1.34));
      box(g, strip('printer', '#8fe0c8', 3), [x - 0.46, x + 0.46, y - 0.358, y - 0.348, z + 1.645, z + 1.665]); emit(g, [x, y - 0.6, z + 1.6], '#9fe8d0', 5, 5, 'printer');
      P.part = adapter(); P.part.position.copy(V(x, y + 0.06, z + 0.905)); P.part.visible = false; obj(g, 'all', P.part); }
    // the drawing is pinned to a board standing behind the printer, facing the stair
    { const [x, y, dz] = AT.drawing, oak = mat('recv', 'oak'); box(g, oak, [x - 0.6, x + 0.6, y - 0.06, y - 0.02, dz - 0.46, dz + 0.44]); for (const s of [-0.56, 0.5]) { box(g, st, [x + s, x + s + 0.06, y - 0.1, y - 0.06, z, dz + 0.44]); box(g, st, [x + s, x + s + 0.06, y - 0.34, y + 0.2, z, z + 0.05]); } solid([x - 0.6, x + 0.6, y - 0.12, y, z, dz + 0.4]); }
    // bulkhead tag: the building tells you why
    const tag = (text, sub) => new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(512, 256, (q, w, h) => { q.fillStyle = '#c98a2b'; q.fillRect(0, 0, w, h); q.fillStyle = '#17130c'; q.fillRect(14, 14, w - 28, h - 28); q.fillStyle = '#e8b45c'; q.font = `700 46px ${FONT}`; q.fillText(text, 40, 104); q.font = `500 32px ${FONT}`; q.fillText(sub, 40, 172); }) });
    const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), tag('BULKHEAD SEALED', 'WORKSHOP INLET NOT CLOSED')); tg.position.copy(V(11.2, 9.5, z + 1.5)); tg.rotation.y = Math.PI / 2; obj(g, '!WP', tg); box(g, st, [11.02, 11.19, 8.6, 10.4, z, z + 2.45], { tag: '!WP', solid: true });
    // daylight notch: raw rock, a mouth onto the bay, the solar mount
    const rb = [19, 26.5, 8, 14, z, z + 3.8], rk = mat('recv', 'rock');
    wall(g, mat('recv', 'concrete'), 'x', 19, 1, 8, 14, z, z + 3.8, holesFor('x', 19, 'B1'), rb);
    for (const [y0, y1, s] of [[7.2, 8.12, 1], [13.88, 14.8, 2]]) { box(g, rk, [19, 27, y0, y1, z - 1.5, z + 4.6], { room: rb }); solid([19, 26, s === 1 ? y0 : y0 - 0.16, s === 1 ? y1 + 0.16 : y1, z, z + 4]); crag(g, rk, s === 1 ? y1 : y0, s === 1 ? 1 : -1, 19.02, 27, z - 0.1, z + 3.6, 5 + s, rb); }
    box(g, rk, [23.8, 27.2, 7.4, 14.6, z + 3.5, z + 4.8]); box(g, rk, [23.9, 26.4, 7.4, 14.6, z - 1.6, z - 0.12]);
    solid([23.75, 24.1, 8, 14, z, z + 3]); for (const h of [0.55, 1.05]) box(g, st, [23.8, 23.85, 8.1, 13.9, z + h, z + h + 0.045]); for (let y = 8.2; y < 14; y += 1.4) box(g, st, [23.8, 23.86, y, y + 0.05, z, z + 1.08]);
    { const [x, y] = AT.solar; cyl(g, st, x, y, z, 0.32, 0.06); cyl(g, st, x, y, z, 0.05, 0.95); box(g, mat('prop', 'orange'), [x - 0.85, x - 0.5, y - 0.2, y + 0.2, z, z + 0.42], { ghost: true, stand: true }); solid([x - 0.85, x - 0.5, y - 0.2, y + 0.2, z, z + 0.42]); stand(g, 'all', x - 0.675, y, z, 0.78, 0.86, 0.84); solid([x - 0.3, x + 0.3, y - 0.3, y + 0.3, z, z + 1]);
      const pv = W.dyn.solar = mesh(new THREE.BoxGeometry(1.25, 0.04, 0.85), new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.4, map: canvasTex(256, 176, (q, w, h) => { q.fillStyle = '#0c1830'; q.fillRect(0, 0, w, h); q.strokeStyle = '#5f7898'; for (let i = 0; i <= 8; i++) { q.beginPath(); q.moveTo(i * 32, 0); q.lineTo(i * 32, h); q.stroke(); } for (let i = 0; i <= 6; i++) { q.beginPath(); q.moveTo(0, i * 29); q.lineTo(w, i * 29); q.stroke(); } }) })); pv.position.copy(V(x, y, z + 1.15)); pv.rotation.set(0, 0, -0.75); obj(g, 'all', pv); pv.visible = false; }
    emit(g, [22.8, 11, z + 2.4], '#ffffff', 26, 11, 'day'); W.dayEmit = W.emitters.at(-1); emit(g, [18.0, 11, z + 2], '#ffffff', 7, 8, 'day'); W.dayEmit2 = W.emitters.at(-1);
    for (let i = 0; i < 9; i++) rock(g, 'recv', 19.6 + R() * 4, R() < 0.5 ? 8.3 + R() * 0.4 : 13.3 + R() * 0.4, z + 0.05, 0.14 + R() * 0.25, '2280', 70 + i);
  }
  function adapter() { const G = new THREE.Group(), m = mat('prop', 'bright'); const r = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 6), m); r.position.y = 0.05; const t = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 24), mat('prop', 'orange')); t.position.y = 0.15; G.add(r, t); for (let i = 0; i < 3; i++) { const p = mesh(new THREE.BoxGeometry(0.02, 0.08, 0.035), m); p.position.set(Math.cos(i * 2.09) * 0.045, 0.25, Math.sin(i * 2.09) * 0.045); G.add(p); } return G; }
  W.makeAdapter = adapter;

  // the kit's bed, the column with the old socket and the stand for the battery: art/core.py
  var CP; function corePaint() { return CP ||= { white: paint(S, { color: 0xcfcabd, rough: 0.5, tex: 0.3, size: 0.7, bump: 0.25, wear: 0.16, env: 0.5 }), steel: paint(S, { color: 0x4a4b4a, rough: 0.48, metal: 0.55, tex: 0.5, size: 0.5, bump: 0.35, wear: 0.22, env: 0.7 }), orange: paint(S, { color: 0xb2561f, rough: 0.55, tex: 0.35, size: 0.5, bump: 0.3, wear: 0.24, env: 0.45 }), grey: paint(S, { color: 0x73736e, rough: 0.58, tex: 0.35, size: 0.6, bump: 0.3, wear: 0.2, env: 0.4 }), green: paint(S, { color: 0x525b44, rough: 0.66, tex: 0.45, size: 0.7, bump: 0.35, wear: 0.26, env: 0.4 }), bright: paint(S, { color: 0x9b9d9c, rough: 0.34, metal: 0.9, tex: 0.5, size: 0.3, bump: 0.4, wear: 0.1, env: 0.9 }), dark: paint(S, { color: 0x1c1d1e, rough: 0.5, metal: 0.3, tex: 0.4, size: 0.35, bump: 0.3, wear: 0.15, env: 0.6 }) }; }
  function sculptOf(name, ms) { const G = new THREE.Group(); for (const [k, ge] of parts(name[1] === '_' ? name : 'c_' + name)) if (ms[k]) { const o = new THREE.Mesh(ge, ms[k]); o.castShadow = o.receiveShadow = true; o.layers.enable(1); G.add(o); } return G; }
  function put(g, tag, G, x, y, z) { G.position.copy(V(x, y, z)); return keep(g, tag, G); }
  // none of these ever move: at the end each paint in each room becomes one mesh
  var STILL; function keep(g, tag, G) { (STILL ||= []).push([g, tag, G]); return G; }
  function settleStill() { const bins = new Map(); for (const [g, tag, G] of STILL) { G.updateMatrixWorld(true); for (const o of [...G.children]) { if (!o.geometry.attributes.color) { const m = o.matrixWorld.clone(); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); obj(g, tag, o); continue; } const ge = o.geometry.clone().applyMatrix4(o.matrixWorld), k = [g, tag, g === 'B1' && G.position.x > 11, o.material.uuid].join('|'); if (!bins.has(k)) bins.set(k, [g, tag, o.material, []]); bins.get(k)[3].push(ge); } } for (const [g, tag, m, L] of bins.values()) { const o = new THREE.Mesh(mergeGeometries(L), m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); obj(g, tag, o); L.forEach(x => x.dispose()); } STILL = []; }
  function stand(g, tag, x, y, z, sx = 1, sy = 1, sz = 1) { const P = corePaint(), G = sculptOf('dock', { shell: P.orange, dark: P.dark }); G.position.copy(V(x, y, z)); G.scale.set(sx, sz, sy); keep(g, tag, G); }
  // a drawing made from the thing itself: its triangles, flat, nearest last
  function techDraw(q, list, k, yaw, cx, base) { const T = [], c = Math.cos(yaw), s = Math.sin(yaw); for (const [, ge] of list) { const P = ge.attributes.position, I = ge.index, W = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); W.push(x * c + z * s, y, -x * s + z * c); } for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) * 3, b = I.getX(i + 1) * 3, d = I.getX(i + 2) * 3, ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[d] - W[a], vy = W[d + 1] - W[a + 1], vz = W[d + 2] - W[a + 2], nz = ux * vy - uy * vx; if (nz <= 0) continue; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, l = Math.hypot(nx, ny, nz) || 1, far = Math.max(ux * ux + uy * uy, vx * vx + vy * vy); if (far > 0.004 && nz < far * 0.06) continue; T.push([W[a + 2] + W[b + 2] + W[d + 2], a, b, d, nz / l, ny / l, W]); } }
    T.sort((a, b) => a[0] - b[0]); for (const [, a, b, d, f, up, W] of T) { const v = Math.max(0, Math.min(1, (1 - f) * 1.25 + up * 0.12)); q.fillStyle = q.strokeStyle = `rgb(${24 + 190 * v | 0},${62 + 165 * v | 0},${84 + 150 * v | 0})`; q.beginPath(); q.moveTo(cx + W[a] * k, base - W[a + 1] * k); q.lineTo(cx + W[b] * k, base - W[b + 1] * k); q.lineTo(cx + W[d] * k, base - W[d + 1] * k); q.closePath(); q.fill(); q.lineWidth = 0.6; q.stroke(); } }
  function sheetOf(w, h, title, code, draw) { const t = canvasTex(w, h, q => { q.fillStyle = '#183e54'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(190,220,230,.10)'; q.lineWidth = 1; for (let i = 0; i < w; i += 32) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, h); q.stroke(); } for (let i = 0; i < h; i += 32) { q.beginPath(); q.moveTo(0, i); q.lineTo(w, i); q.stroke(); } draw(q); q.strokeStyle = q.fillStyle = 'rgba(214,234,240,.85)'; q.lineWidth = 3; q.strokeRect(18, 18, w - 36, h - 36); q.font = `700 34px ${FONT}`; q.fillText(title, 44, h - 46); q.textAlign = 'right'; q.font = `600 34px ${FONT}`; q.fillText(code, w - 44, h - 46); q.textAlign = 'left'; }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); }
  function shopThings(g, z) { const P = corePaint(), at0 = (n, ms, x, y, h, yaw = 0, k = 1) => { const o = put(g, 'all', sculptOf(n, ms), x, y, z + h); o.rotation.y = yaw; o.scale.setScalar(k); return o; }, T = { shell: P.steel, metal: P.bright, grip: P.orange }, pi = Math.PI, B = 0.94;
    at0('arm', { shell: P.white, fore: P.orange, dark: P.dark }, 6.8, 6.4, 0);
    const wall = (w, h, m, x, y, zz, yaw) => { const o = mesh(new THREE.PlaneGeometry(w, h), m); o.position.copy(V(x, y, z + zz)); o.rotation.y = yaw; o.castShadow = false; obj(g, 'all', o); };
    for (const x of [-8.72, -4.88, 4.92, 7.70]) at0('tools', T, x, 1.16, 1.36, 0, 1).scale.x = 0.95;
    const dog = parts('hound'), man = pose('robot', POSES.stand);
    wall(2.36, 1.10, sheetOf(1184, 552, 'QUADRUPED PLATFORM', 'Q-11', q => { techDraw(q, dog, 560, 0.6435 + pi / 2, 390, 440); techDraw(q, dog, 560, 0.6435, 900, 440); }), -6.80, 1.175, 1.925, pi);
    wall(1.30, 1.10, sheetOf(652, 552, 'BIPEDAL PLATFORM', 'H-04', q => { techDraw(q, man, 238, 0, 210, 468); techDraw(q, man, 238, pi / 2, 450, 468); }), 6.30, 1.175, 1.925, pi);
    // on the benches
    const M = { shell: P.grey, dark: P.dark }, V2 = { shell: P.green, metal: P.bright }, K = { core: P.dark, bump: P.orange, dark: P.steel }, C = { shell: P.white, dark: P.dark }, scr = strip('tech', '#7fe0c4', 1.6); { scr.map = canvasTex(150, 100, c => { c.fillStyle = '#07120f'; c.fillRect(0, 0, 150, 100); c.strokeStyle = 'rgba(255,255,255,.22)'; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * 25, 0); c.lineTo(i * 25, 100); c.moveTo(0, i * 20); c.lineTo(150, i * 20); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= 150; x++) c.lineTo(x, 50 - 30 * Math.sin(x * 0.11) * Math.exp(-(((x - 75) / 60) ** 2))); c.stroke(); }); scr.needsUpdate = true; }
    const meter = (x, y, yaw) => { const o = at0('meter', M, x, y, B, yaw), s = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.10), scr); s.position.set(-0.055, 0.125, 0.1365); o.add(s); };
    at0('vise', V2, -9.25, 1.78, B, pi); meter(-8.45, 1.5, pi + 0.15); at0('s_crate', C, -4.55, 1.5, B, pi - 0.1); at0('s_pack', K, -5.45, 1.5, B, pi + 0.3); hound(g, -6.85, 1.56, z + B, -2.214 + pi / 2 + 0.64);
    meter(4.55, 1.5, pi - 0.2); at0('s_pack', K, 7.15, 1.52, B, pi - 0.1); at0('vise', V2, 8.25, 1.78, B, pi); for (const [x, y, h, a, t] of [[5.35, 1.45, 0.04, 0, 0], [5.36, 1.46, 0.12, 1, 0], [5.66, 1.55, 0.04, 2, 0], [5.98, 1.32, 0.135, 0, 1.42]]) { const o = at0('reel', { core: P.orange, flange: P.grey }, x, y, B + h, a); o.rotation.x = t; } for (let i = 0; i < 5; i++) at0('bar', { core: P.bright }, 6.42 + Math.sin(i * 5) * 0.03, 1.42 + i * 0.045, B + 0.018 + (i > 3 ? 0.036 : 0), Math.sin(i * 3) * 0.05);
    meter(2.5, 10.55, 0.1); at0('s_pack', K, 3.35, 10.5, B, 0.2); at0('s_crate', C, 4.4, 10.5, B, -0.1); at0('vise', V2, 5.85, 10.2, B, 0); at0('reel', { core: P.orange, flange: P.grey }, 5.1, 10.45, B + 0.04);
    // along the north wall: drawers, and two service stands, one of them with somebody in it
    for (const [x, m] of [[-5.6, P.orange], [-4.72, P.grey], [7.0, P.orange]]) { at0('cab', { shell: m, dark: P.dark }, x, 10.62, 0); solid([x - 0.39, x + 0.39, 10.38, 10.88, z, z + 1.0]); shade(g, 'all', x - 0.38, x + 0.38, 10.38, 10.86, z); }
    shade(g, 'all', -3.68, -2.12, 4.5, 5.6, z); shade(g, 'all', 6.3, 7.3, 5.9, 6.9, z); for (const [a, b, c, d] of [[2.0, 6.2, 10.0, 10.86], [-9.6, -4.0, 1.14, 2.0], [4.0, 8.6, 1.14, 2.0]]) shade(g, 'all', a, b, c, d, z, 0.6);
    for (const x of [-2.6, -0.7]) { at0('rack', { shell: P.steel, dark: P.dark }, x, 10.35, 0); solid([x - 0.64, x + 0.64, 9.9, 10.8, z, z + 2.1]); }
    robot(g, -2.6, 10.32, z, '2060', 'stand', 0); robot(g, -2.6, 10.32, z, '2280', 'stand', 0);
    for (const [x, a] of [[-3.31, 0.01], [-2.49, -0.02]]) { const c = put(g, 'all', sculptOf('chest', { shell: P.green, dark: P.dark }), x, 5.05, z); c.rotation.y = pi / 2 + a; } { const c = put(g, 'all', sculptOf('chest', { shell: P.orange, dark: P.dark }), -2.42, 5.03, z + 0.9); c.rotation.y = pi / 2; c.scale.set(0.8, 0.44, 0.6); } }
  function coreThings(g, kx, ky, ax, ay, z) { const P = corePaint(), a = sculptOf('cradle', { bed: P.steel, guide: P.orange, dark: P.dark }), b = sculptOf('column', { shell: P.white, dark: P.dark }), v = sculptOf('vault', { shell: P.white, frame: P.steel, dark: P.dark }); a.position.copy(V(kx, ky, z)); b.position.copy(V(ax, ay, z)); v.position.copy(V(-5, 20.9, z)); for (const o of [a, b, v]) keep(g, 'all', o); stand(g, 'all', ax + 0.6, ay, z); }

  // ================================================================ B2
  { const g = 'B2', z = -30, c = 'core', st = mat('prop', 'steel'), wh = mat('core', 'white'), br = mat('prop', 'bright'), cx = -5;
    for (const y of [12.6, 19.4]) box(g, strip('core', '#e8f0ff', 2.4), [-9, -1, y - 0.04, y + 0.04, z + 3.43, z + 3.48]); emit(g, [-5, 14, z + 3.0], '#e6eeff', 18, 10, 'core', '2060'); emit(g, [-5, 19, z + 3.0], '#e6eeff', 12, 8, 'core', '2060');
    // the sealed Core behind the vestibule
    geo(g, st, at(new THREE.BoxGeometry(4.3, 3.4, 0.10), cx, 20.85, z + 1.7)); box(g, st, [cx - 2.2, cx + 2.2, 20.72, 20.9, z, z + 3.45], { ghost: true }); for (const s of [-1, 1]) box(g, wh, [Math.min(cx + s * 0.04, cx + s * 1.9), Math.max(cx + s * 0.04, cx + s * 1.9), 20.6, 20.76, z + 0.05, z + 3.2], { ghost: true });
    const ring = (r, t, y) => { const o = new THREE.TorusGeometry(r, t, 10, 64); o.translate(cx, z + 1.75, -y); return o; }; geo(g, br, ring(0.86, 0.02, 20.74)); geo(g, strip('fl3', '#ffd9a0', 3), ring(0.70, 0.024, 20.622)); 
    // cradle for the activation kit
    const [kx, ky] = AT.kit, [ax, ay] = AT.core; box(g, st, [kx - 0.95, kx + 0.95, ky - 0.65, ky + 0.65, z, z + 0.1], { ghost: true, stand: true }); solid([kx - 0.95, kx + 0.95, ky - 0.65, ky + 0.65, z, z + 0.1]); for (const s of [-1, 1]) box(g, mat('prop', 'amber'), [kx + s * 0.8 - 0.05, kx + s * 0.8 + 0.05, ky - 0.5, ky + 0.5, z + 0.1, z + 0.34], { ghost: true });   // sculpted over: see coreThings
    box(g, mat('prop', 'amber'), [kx - 1.2, kx + 1.2, ky - 1.32, ky - 1.26, z, z + 0.006], { skip: 'b' }); for (const s of [-1.2, 1.14]) box(g, mat('prop', 'amber'), [kx + s, kx + s + 0.06, ky - 1.3, ky - 0.7, z, z + 0.006], { skip: 'b' });
    // service column with the old-pattern socket
    box(g, wh, [ax - 0.25, ax + 0.25, ay - 0.3, ay + 0.3, z, z + 1.25], { ghost: true, stand: true }); solid([ax - 0.25, ax + 0.25, ay - 0.3, ay + 0.3, z, z + 1.25]); W.dyn.coreSocket = [ax, ay - 0.32, z + 0.95]; const so = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24); so.rotateX(Math.PI / 2); geo(g, st, at(so, ax, ay - 0.32, z + 0.95)); // a duct in the floor joins the kit to the column
    box(g, st, [kx + 0.95, ax - 0.25, ky + 0.42, ky + 0.56, z, z + 0.05]); box(g, strip('fl0', '#ffcf92', 3), [kx + 0.95, ax - 0.25, ky + 0.48, ky + 0.5, z + 0.05, z + 0.056]); 
    W.dyn.fitted = adapter(); W.dyn.fitted.position.copy(V(ax, ay - 0.34, z + 0.95)); W.dyn.fitted.rotation.x = Math.PI / 2; W.dyn.fitted.visible = false; obj(g, 'all', W.dyn.fitted);
    box(g, mat('prop', 'orange'), [ax + 0.35, ax + 0.85, ay - 0.25, ay + 0.25, z, z + 0.5], { ghost: true, stand: true }); solid([ax + 0.35, ax + 0.85, ay - 0.25, ay + 0.25, z, z + 0.5]); coreThings(g, kx, ky, ax, ay, z);
    // conduits and the rings of light they wake, outward from the kit
    for (const [i, r] of [[0, 1.5], [1, 2.4], [2, 3.4]]) { const o = new THREE.TorusGeometry(r, 0.035, 8, 80); o.rotateX(Math.PI / 2); o.translate(cx, z + 3.4, -15.6); geo(g, strip('fl' + i, '#ffcf92', 3), o); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s < 0 ? -9.86 : -0.14, y = 15.2 + i * 1.35; if (s > 0 || y > 15) { box(g, wh, [Math.min(x, x - s * 0.3), Math.max(x, x - s * 0.3), y, y + 1.05, z + 0.1, z + 2.7], { ghost: true, stand: true }); solid([Math.min(x, x - s * 0.3), Math.max(x, x - s * 0.3), y, y + 1.05, z + 0.1, z + 2.7]); { const P = corePaint(), G = sculptOf('bay', { shell: P.white, dark: P.dark }); G.position.copy(V(x - s * 0.3, y + 0.525, z + 0.06)); if (s > 0) G.rotation.y = Math.PI; keep(g, 'all', G); } box(g, strip('fl' + Math.min(3, i > 1 ? 3 - i + 1 : i + 1), '#ffd6a0', 3.2), [x - s * 0.3 - (s > 0 ? 0.012 : 0), x - s * 0.3 + (s > 0 ? 0 : 0.012), y + 0.1, y + 0.95, z + 2.45, z + 2.52]); } }
    W.dyn.screens = []; for (const [x, y, ry] of [[-0.475, 16.9, -Math.PI / 2], [-9.525, 16.9, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.55), new THREE.MeshBasicMaterial({ color: 0x050708 })); p.position.copy(V(x, y - 0.0 + 0.18, z + 1.5)); p.rotation.y = ry; obj(g, 'all', p); W.dyn.screens.push(p); }
    emit(g, [(kx + ax) / 2, ky - 0.6, z + 2.9], '#ffc98c', 15, 11, 'fl0'); emit(g, [cx, 13, z + 2.9], '#ffc98c', 12, 10, 'fl1'); emit(g, [cx + 3, 19.8, z + 2.2], '#ffd6a6', 4, 7, 'fl2'); emit(g, [cx, 20, z + 1.8], '#ffd6a6', 3.4, 7, 'fl3');
    // links
    box(g, strip('core', '#e8f0ff', 2.2), [1, 13, 12.78, 12.82, z + 3.22, z + 3.27]); emit(g, [4, 12.8, z + 2.5], '#e6eeff', 9, 8, 'core', '2060'); emit(g, [11, 12.8, z + 2.5], '#e6eeff', 9, 8, 'core', '2060'); emit(g, [-12, 6, z + 2.5], '#e6eeff', 9, 8, 'core', '2060'); emit(g, [5, 12.8, z + 2.5], '#ffc98c', 7, 8, 'fl3', '2280');
    for (const [zz, r] of [[2.6, 0.09], [2.35, 0.06]]) { const p = new THREE.CylinderGeometry(r, r, 13.8, 10); p.rotateZ(Math.PI / 2); p.translate(7.1, z + zz, -13.7); geo(g, mat('east', 'bright'), p); }
  }

  settleStill();

  // ================================================================ movable props
  { const G = W.dyn.cart = new THREE.Group(), b = new Builder(); b.box(mat('prop', 'steel'), [-0.62, 0.62, -0.42, 0.42, 0.22, 0.3]); for (const x of [-0.45, 0.45]) for (const y of [-0.36, 0.36]) { const w = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 16); w.rotateX(Math.PI / 2); w.translate(x, 0.11, -y); b.geo(mat('prop', 'black'), w); }
    for (const y of [-0.38, 0.38]) b.box(mat('prop', 'steel'), [-0.66, -0.61, y - 0.025, y + 0.025, 0.3, 1.05]); b.box(mat('prop', 'orange'), [-0.68, -0.6, -0.42, 0.42, 1.02, 1.09]); b.build(G); root.add(G);
    const CK = corePaint(), K = W.dyn.kit = sculptOf('kit', { shell: CK.white, guard: CK.steel, dark: CK.dark, strap: CK.orange }), k = new Builder(); k.box(strip('fl0', '#ffcf92', 5), [-0.18, 0.18, -0.361, -0.34, 0.423, 0.441]); k.build(K);
    const lab = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, map: canvasTex(512, 160, (q, w, h) => { q.fillStyle = '#20262a'; q.font = `700 60px ${FONT}`; q.fillText('ACTIVATION KIT', 16, 66); q.font = `500 34px ${FONT}`; q.fillText('CORE / B2 / DO NOT TILT', 18, 122); }), polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.19), lab); p.position.set(0, 0.14, s * 0.364); if (s < 0) p.rotation.y = Math.PI; K.add(p); }
    root.add(K);
    const P = W.dyn.panel = new THREE.Group(), pb = new Builder(); pb.box(mat('prop', 'bright'), [-0.68, 0.68, -0.03, 0.03, 0, 1.36]); for (const x of [-0.68, 0.62]) pb.box(mat('prop', 'steel'), [x, x + 0.06, -0.05, 0.05, 0, 1.36]); for (const z of [0, 1.3]) pb.box(mat('prop', 'steel'), [-0.68, 0.68, -0.05, 0.05, z, z + 0.06]); pb.build(P);
    const stencil = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: canvasTex(512, 512, (q, w, h) => { q.fillStyle = 'rgba(232,112,48,.96)'; q.textAlign = 'center'; q.font = `800 78px ${FONT}`; q.fillText(CAMPUS, w / 2, 190); q.font = `700 54px ${FONT}`; q.fillText('CLOSURE', w / 2, 286); q.font = `800 104px ${FONT}`; q.fillText('01', w / 2, 402); }), polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), stencil); p.position.set(0, 0.68, s * 0.034); if (s < 0) p.rotation.y = Math.PI; P.add(p); } root.add(P);
    const J = W.dyn.jig = new THREE.Group(), jb = new Builder(); jb.box(mat('prop', 'orange'), [-0.18, 0.18, -0.1, 0.1, 0, 0.04]); jb.box(mat('prop', 'bright'), [-0.15, -0.09, -0.08, 0.08, 0.04, 0.16]); jb.box(mat('prop', 'bright'), [0.09, 0.15, -0.08, 0.08, 0.04, 0.16]); jb.box(mat('prop', 'steel'), [-0.2, 0.2, -0.015, 0.015, 0.09, 0.12]); jb.build(J); J.position.copy(V(...AT.jig)); obj('B1', 'WP', J);
    const RR = W.dyn.recording = mesh(new THREE.BoxGeometry(0.16, 0.2, 0.012), new THREE.MeshStandardMaterial({ color: 0xcfeaf2, roughness: 0.05, metalness: 0.1, emissive: 0x2a5866, emissiveIntensity: 0.6 })); RR.position.copy(V(AT.recording[0], AT.recording[1], 1.06)); obj('L1', 'AR', RR);
    const B = W.dyn.battery = new THREE.Group(), BP = corePaint(); B.add(sculptOf('cell', { shell: BP.white, guard: BP.orange, dark: BP.dark })); W.dyn.gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff })); W.dyn.gauge.position.set(0, 0.21, 0.099); B.add(W.dyn.gauge); root.add(B); B.visible = false;
    const D = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0x9a958a, map: canvasTex(700, 490, (q, w, h) => { q.fillStyle = '#d8d0b8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#2b4a5a'; q.fillStyle = '#2b4a5a'; q.lineWidth = 3; q.strokeRect(16, 16, w - 32, h - 32); q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(190 + 90 * Math.cos(i * 1.047), 220 + 90 * Math.sin(i * 1.047)); q.closePath(); q.stroke(); q.beginPath(); q.arc(190, 220, 48, 0, 7); q.stroke(); q.strokeRect(390, 200, 190, 60); q.strokeRect(430, 120, 110, 80); q.setLineDash([12, 8]); q.beginPath(); q.moveTo(485, 90); q.lineTo(485, 300); q.moveTo(80, 220); q.lineTo(300, 220); q.stroke(); q.font = `700 30px ${FONT}`; q.fillText('CORE SOCKET ADAPTER', 40, 420); q.font = `500 24px ${FONT}`; q.fillText('2 METAL   1 POLYMER   25 UNITS', 40, 455); }) })); D.position.copy(V(...AT.drawing)); D.rotation.y = Math.PI; obj('B1', 'all', D); W.dyn.drawing = D;
  }

  // ================================================================ outside
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const fb = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3) * 0.17;
  const ground = W.ground = (x, y) => {
    const rough = fb(x * 0.045, y * 0.045) - 0.5, d = Math.max(Math.max(-26 - x, x - 26), Math.max(-7 - y, y - 24), 0), away = ss(0, 22, d);
    let h = -0.35 + away * (rough * 9 + ss(-40, -150, x) * 34 + ss(30, 130, y) * 26 + ss(-70, -240, y) * 12) + away * (fb(x * 0.2, y * 0.2) - 0.5) * 2.4;
    h -= 10 * Math.min(1, Math.max(0, (-7 - y) / 73)) * ss(-110, -20, x);
    const c0 = 24.4 - 3.3 * ss(14.5, 17.5, y) + 7 * ss(-6, -40, y) + 10 * ss(40, 100, y) + (fb(y * 0.05, 3) - 0.5) * 9 * ss(2, 30, Math.max(-y, y - 16));
    const t = ss(c0, c0 + 26 + 14 * fb(y * 0.03, 9), x); h = h * (1 - t) + (-70 + rough * 9) * t + t * (1 - t) * 26 * (fb(x * 0.11, y * 0.11) - 0.45);
    // the headland on the right of every window
    const px = x - 300, py = y + 215 - (x - 300) * 0.16, pen = Math.exp(-((px / 215) ** 2)) * Math.exp(-((py / 72) ** 2)); if (x > 60) h = Math.max(h, -66 + pen * (74 + rough * 34) + (fb(x * 0.08, y * 0.08) - 0.5) * 13 * ss(0.05, 0.4, pen));
    // the south half falls away to the clearing, and the path is worn into it
    if (y < -0.3 && x > -30 && x < 60) { const e = CO.edge(x, y), k = (1 - ss(0.3, 6.5, e)) * (1 - ss(-1.7, -0.3, y)); if (k > 0) h += (CO.height(x, y) - h) * k; }
    return h;
  };
  { const ax = (a, b, c, d, f, k) => { const o = []; for (let v = a; v < b; v += k) o.push(v); for (let v = b; v < c; v += f) o.push(v); for (let v = c; v <= d; v += k) o.push(v); return o; };
    const X = ax(-260, -40, 60, 640, 1.6, 9), Y = ax(-430, -98, 48, 300, 1.6, 9), pos = [], idx = [], col = [];
    for (const y of Y) for (const x of X) { const h = ground(x, y); pos.push(x, h, -y); col.push(1, 1, 1); }
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, b = a + 1, c = a + X.length, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); fixAttrs(g);
    const uv = [], N = g.attributes.normal; for (let i = 0; i < N.count; i++) uv.push(pos[i * 3] / 9 + pos[i * 3 + 1] / 14, pos[i * 3 + 2] / 9 + pos[i * 3 + 1] / 9); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const C = g.attributes.color; for (let i = 0; i < N.count; i++) { const e = pos[i * 3 + 2] > 0 ? CO.edge(pos[i * 3], -pos[i * 3 + 2]) : 99; C.setXYZ(i, 1 - ss(-1.7, 0.3, e + (hash(i, 3) - 0.5) * 0.5), 1, 1); }
    const m = W.terrainMat = surfaceMaterial(S.rock, { terrain: true, normal: 1.2, moss: 1 }); m.userData.area = 'ext'; m.userData.size = 1; W.mats['ext/terrain'] = m; const t = new THREE.Mesh(g, m); t.receiveShadow = true; obj('ext', 'all', t);
    // broken rock where the sea has been at it, and loose stones on the way up
    { const q = rng(771), lo = quality() === 'low'; let n = 0; for (let i = 0; i < 60000 && n < (lo ? 60 : 190); i++) { const big = q(), x = 40 + q() * 420, y = -330 + q() * 330, h = ground(x, y); if (h < -62.5 || h > -56.5 + big * 1.5) continue; if (Math.hypot(x - 28, y) > 330) continue; const s = 0.9 + big ** 3 * 4.6; for (let k = 0; k < 1 + (q() * 3 | 0); k++) { const x2 = x + (q() - 0.5) * s * 4, y2 = y + (q() - 0.5) * s * 4, h2 = ground(x2, y2), s2 = s * (k ? 0.35 + q() * 0.4 : 1); if (h2 < -63) continue; rock('ext', 'ext', x2, y2, h2 + s2 * 0.12, s2, 'all', 3000 + n * 4 + k, 0.55 + q() * 0.3, s2 > 2.5 ? 4 : 2); } n++; }
      for (let i = 0, m = 0; i < 9000 && m < (lo ? 90 : 420); i++) { const x = 5 + q() * 34, y = -96 + q() * 94, e = CO.edge(x, y); if (e > 0.9 || CO.inPool(x, y, 0) || Math.hypot(x - CO.LANDER.x, y - CO.LANDER.y) < 2.8) continue; const side = Math.min(1, Math.max(0, (e + 2.0) / 2)); if (q() > 0.22 + side * 0.78) continue; const s = 0.035 + q() ** 3 * 0.17 * (0.35 + side); rock('ext', 'ext', x, y, ground(x, y) + s * 0.10, s, 'all', 9000 + m, 0.62, 1); m++; } }
  }
  { const g = 'ext', A = 'ext', st = mat('prop', 'steel'), c = mat(A, 'concrete');
    // terrace edge, rail and the gate to the ledge
    box(g, c, [24.9, 28, -0.1, 14.1, -0.7, -0.25]); for (const [b, tag] of [[[27.82, 27.9, 0, 14], 'all'], [[25, 27.9, 0.05, 0.13], '2060'], [[25, 25.45, 0.05, 0.13], '2280'], [[27.35, 27.9, 0.05, 0.13], '2280']]) for (const z of [0.12, 1.02]) box(g, st, [...b, z, z + 0.05], { tag });
    for (let y = 0.1; y < 14.2; y += 1.4) box(g, st, [27.82, 27.88, y - 0.03, y + 0.03, 0, 1.05]); for (let y = 0.15; y < 13.9; y += 1.4) pane('ext', 'x', 27.85, y, y + 1.3, 0.18, 1.0);
    solid([27.8, 28, 0, 14.0, 0, 2.4]); solid([25, 28, 0, 0.15, 0, 2.4], '2060'); solid([24.6, 25.45, 0, 0.15, -0.2, 2.4], '2280'); solid([27.35, 28.4, 0, 0.15, -0.2, 2.4], '2280'); for (const x of [25.45, 27.35]) box(g, st, [x - 0.05, x + 0.05, 0.04, 0.14, -0.1, 1.5]); box(g, c, [25.2, 27.7, -1.9, 0, -0.5, -0.012], { solid: true, tint: 1.1 });
    for (const x of [25.3, 26.2, 27.1]) box(g, st, [x, x + 0.8, 13.92, 13.98, 0.1, 1.9], { tag: '2060' }); solid([25, 28, 13.9, 14, 0, 3], '2060');
    for (const [x, y] of [[26.4, 5], [26.4, 9.5]]) { box(g, mat(A, 'oak'), [x - 0.35, x + 0.35, y - 0.9, y + 0.9, 0.4, 0.46], { solid: true }); for (const s of [-0.7, 0.6]) box(g, st, [x - 0.3, x + 0.3, y + s, y + s + 0.08, 0, 0.4]); }
    // the ledge itself
    for (const [x0, x1, y0, y1, z] of LEDGE) { box(g, mat('ledge', 'concrete'), [x0, x1, y0, y1, z - 0.32, z], { solid: true, tint: 1.25 }); box(g, mat(A, 'rock'), [x0, x1, y0, y1, z - 1.6, z - 0.32]); }
    // the painted line maintenance walked to: still the quickest way to see where the path goes
    for (const [x0, x1, y0, y1, z] of [[25.95, 26.03, 14, 15.3, 0], [25.95, 26.03, 15.3, 16.4, -0.25], [25.95, 26.03, 16.4, 19.6, -0.5], [20.6, 22.9, 19.9, 19.98, -0.5], [19.6, 20.6, 19.9, 19.98, -0.3], [18.6, 19.6, 19.9, 19.98, -0.12], [14.9, 18.6, 19.9, 19.98, 0]]) box(g, mat('ledge', 'amber'), [x0, x1, y0, y1, z, z + 0.006]);
    solid([25.0, 25.3, 14, 18.4, -2, 3]); solid([27.9, 28.3, 14, 20.9, -2, 3]);
    for (const [x0, x1, y0, y1] of [[25.3, 27.9, 20.9, 21.2], [14.2, 22.9, 20.9, 21.2], [14.2, 22.9, 18.1, 18.4]]) solid([x0, x1, y0, y1, -2, 3]);
    for (const [y, z] of [[14.1, 0], [16.3, -0.25], [18.4, -0.5], [20.7, -0.5]]) { box(g, st, [27.76, 27.82, y, y + 0.05, z - 0.3, z + 1.0]); } beamTo(g, st, [27.79, 14.1, 0.95], [27.79, 16.3, 0.7], 0.05, 0.05); beamTo(g, st, [27.79, 18.4, 0.48], [27.79, 20.7, 0.48], 0.05, 0.05); beamTo(g, st, [27.79, 16.3, 0.7], [27.4, 17.4, -0.3], 0.05, 0.05, { tag: '2280' }); beamTo(g, st, [27.79, 16.3, 0.7], [27.79, 18.4, 0.48], 0.05, 0.05, { tag: '2060' });
    for (let x = 14.8; x < 22.9; x += 2) box(g, st, [x, x + 0.05, 18.42, 18.47, -0.7, 0.95]); beamTo(g, st, [14.8, 18.45, 0.95], [20.2, 18.45, 0.85], 0.05, 0.05);
    let k = 200; for (const [x, y, z, s] of [[24.2, 23.4, 0.5, 3.0], [20.4, 23.6, 1, 2.9], [16.9, 24, 1.3, 3.1], [27.8, 23.8, -0.8, 2.9], [23.2, 16.3, -2.6, 1.7], [20.2, 16.2, -1.4, 1.75], [17.4, 16.2, -1.2, 1.8], [15.6, 16.1, -1.0, 1.5], [29.8, 18, -3.4, 1.8], [30.2, 8, -7, 3.6], [29.5, 1, -7.5, 3.4], [28.6, -5, -2.6, 2.5], [31, 13.5, -7.4, 3.0]]) rock(g, A, x, y, z, s, 'all', k++, 0.85);
    // the gap, and the beam that crosses it: whole walkway in 2060
    box(g, st, [22.9, 25.3, 18.6, 20.7, -0.62, -0.5], { tag: '2060' });
    const bm = W.dyn.beam = new THREE.Group(), bb = new Builder(), bl = (BEAM.x1 - BEAM.x0) / 2, bw = (BEAM.y1 - BEAM.y0) / 2; // a length of old gangway
    for (const s of [-1, 1]) { const y = s * (bw - 0.05); bb.box(mat('ledge', 'amber'), [-bl, bl, y - 0.02, y + 0.02, -0.12, 0.12]); for (const h of [-0.12, 0.1]) bb.box(mat('ledge', 'amber'), [-bl, bl, y - 0.06, y + 0.06, h, h + 0.02]); }
    for (let i = 0; i < 9; i++) { const x = -bl + 0.05 + i * (2 * bl - 0.05) / 9; bb.box(mat('ledge', 'oak'), [x, x + 2 * bl / 9 - 0.05, -bw + 0.08, bw - 0.08, 0.05, 0.115], { tint: 0.75 + (i * 37 % 10) * 0.04 }); } bb.build(bm); obj(g, '2280', bm); W.beamSolid = solid([BEAM.x0, BEAM.x1, BEAM.y0, BEAM.y1, BEAM.top - 0.24, BEAM.top], '2280', { need: s => s.cleared.beam });
    // no jumping the gap: only the beam carries you, and a miss is a fall you come back from
    // stair B head-house and archive parapet, seen from outside
    box(g, c, [9.9, 14.3, 21.6, 21.9, -0.4, 3.7]); box(g, c, [-10.2, 14.3, 23.6, 23.9, -0.4, 3.4]); box(g, c, [-10.3, 0.1, 9.9, 23.7, 3.55, 4.0]); box(g, c, [-14.2, -9.9, 0.8, 10.9, 3.55, 3.8]); box(g, c, [-14.2, -9.9, 10.9, 16.2, 4.25, 4.5]); box(g, c, [-10.3, 0.1, -0.3, 10.1, 3.55, 4.0]); box(g, c, [9.9, 14.35, 13.9, 21.8, 3.65, 3.95]); box(g, c, [-18.4, -13.9, 0.8, 8.8, 3.65, 3.95]);
    // forecourt
    box(g, c, [-9, 24, -7, 0, -0.32, -0.05]); for (let i = 0; i < 6; i++) { const x = -6 + i * 5.4; box(g, st, [x - 0.06, x + 0.06, -6.6, -6.48, -0.05, 0.85]); box(g, strip('public', '#ffd9a0', 4), [x - 0.062, x + 0.062, -6.602, -6.478, 0.68, 0.8]); }
    makeCoast(g, st, c);
    // pylons on the headland: the first thing to arc
    W.arcs = []; for (let i = 0; i < 4; i++) { const x = 235 + i * 34, y = -168 - i * 3, z = ground(x, y), hh = 25; for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) beamTo(g, st, [x + a, y + b, z - 2], [x + a * 0.15, y + b * 0.15, z + hh], 0.5, 0.5, { tag: i % 2 ? '2060' : 'all' }); for (const h of [15, 20]) { beamTo(g, st, [x, y - 7, z + h], [x, y + 7, z + h], 0.45, 0.45, { tag: i % 2 ? '2060' : 'all' }); if (i < 3) { const x2 = x + 34, y2 = y - 3, z2 = ground(x2, y2); for (const s of [-6.5, 6.5]) beamTo(g, st, [x, y + s, z + h], [x2, y2 + s, z2 + h], 0.12, 0.12, { tag: '2060' }); } } W.arcs.push([x, y, z + 20]); }
    const am = new THREE.LineBasicMaterial({ color: new THREE.Color(4, 5, 11), transparent: true }); W.dyn.arc = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(14 * 3), 3)), am); W.dyn.arc.frustumCulled = false; W.dyn.arc.visible = false; W.groups.ext.add(W.dyn.arc);
  }

  makeShip(W, { S, L, box, geo, mat, cyl, beamTo, solid, strip, emit, obj, circuit, mesh, V });
  // ================================================================ the way in
  function makeCoast(g, st, c) {
    const T8 = '2280', q = rng(5151), o = (b, m, bx, e = {}) => b.box(m, bx, e), P = CO.TRAIL, white = mat('prop', 'white'), black = mat('prop', 'black'), orange = mat('prop', 'orange'), bright = mat('prop', 'bright');
    // ---- the lander: a scorched cone on four legs, one hatch
    { const G = sculpted('lander', { shell: paint(S, { color: 0xc9c3b4, rough: 0.62, tex: 0.25, size: 1.1, bump: 0.22, wear: 0.22, env: 0.75, deco: LANDER_SKIN }), frame: paint(S, { color: 0x33322f, rough: 0.6, metal: 0.35, tex: 0.5, size: 0.5, bump: 0.4, wear: 0.3, env: 0.8 }), metal: paint(S, { color: 0x6d6a64, rough: 0.5, metal: 0.65, tex: 0.6, size: 0.4, bump: 0.45, years: 0.18, env: 0.9 }), piston: paint(S, { color: 0xc9ccd0, rough: 0.18, metal: 1, tex: 0.15, bump: 0.1, env: 1.2 }), steps: paint(S, { color: 0x7e7a72, rough: 0.55, metal: 0.5, tex: 0.6, size: 0.35, bump: 0.5, wear: 0.4, years: 0.15, env: 0.85 }), glass: paint(S, { color: 0x07090b, rough: 0.06, tex: 0, bump: 0, env: 1.5 }), cargo: paint(S, { color: 0x6b5a41, rough: 0.92, grain: S.cloth, tex: 0.55, size: 0.16, bump: 0.7, env: 0.6 }) });
      const lb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.4) })); lb.position.set(0.55, 2.93, 0); G.add(lb);
      G.position.copy(V(CO.LANDER.x, CO.LANDER.y, CO.CLEARING.z - 0.02)); G.rotation.y = CO.LANDER.yaw; obj(g, T8, G); W.dyn.lander = G; solid([CO.LANDER.x - 2.0, CO.LANDER.x + 2.0, CO.LANDER.y - 2.0, CO.LANDER.y + 2.0, -10.3, -5.6], T8); const ld = [CO.LANDER.x + Math.cos(CO.LANDER.yaw) * 2.6, CO.LANDER.y + Math.sin(CO.LANDER.yaw) * 2.6]; solid([ld[0] - 0.55, ld[0] + 0.55, ld[1] - 0.55, ld[1] + 0.55, -10.3, -9.2], T8); emit(g, [CO.LANDER.x - 0.6, CO.LANDER.y - 0.4, -7.4], '#ffd9a0', 7, 7, 'lander', T8); }
    circuit('lander', 1);
    // ---- the drone and its dock
    const drone = W.dyn.drone = new THREE.Group(); { const b = new Builder(), body = new THREE.SphereGeometry(0.17, 24, 14); body.scale(1, 0.62, 1); b.geo(white, body); b.geo(orange, new THREE.CylinderGeometry(0.173, 0.173, 0.022, 28)); const eye = new THREE.SphereGeometry(0.055, 14, 10); eye.translate(0.14, -0.02, 0); b.geo(black, eye); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const r = new THREE.TorusGeometry(0.1, 0.011, 6, 22); r.rotateX(Math.PI / 2); r.translate(x * 0.2, 0.05, z * 0.2); b.geo(st, r); const a = new THREE.CylinderGeometry(0.011, 0.011, 0.2, 6); a.rotateZ(Math.PI / 2); a.rotateY(-Math.atan2(z, x)); a.translate(x * 0.14, 0.03, z * 0.14); b.geo(st, a); } b.build(drone); }
    const D = CO.DOCK; drone.position.copy(V(D[0], D[1], D[2] + 0.12)); drone.rotation.y = 2.6; obj(g, T8, drone); box(g, mat('prop', 'crate'), [D[0] - 0.4, D[0] + 0.4, D[1] - 0.32, D[1] + 0.32, -10.02, D[2] - 0.06], { tag: T8, solid: true }); box(g, black, [D[0] - 0.3, D[0] + 0.3, D[1] - 0.24, D[1] + 0.24, D[2] - 0.06, D[2] - 0.01], { tag: T8 }); box(g, strip('lander', '#ffb25a', 2.4), [D[0] - 0.26, D[0] + 0.26, D[1] + 0.236, D[1] + 0.246, D[2] - 0.05, D[2] - 0.025], { tag: T8 });
    // what the drone is asked to look at: a ring that keeps its size on the screen, seen only from the drone
    W.dyn.marks = Object.fromEntries(CO.MARKS.map(m => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(96, 96, (g, w) => { g.clearRect(0, 0, w, w); g.lineWidth = 11; g.strokeStyle = 'rgba(10,14,16,.55)'; g.beginPath(); g.arc(w / 2, w / 2, 33, 0, 7); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffb25a'; g.stroke(); g.fillStyle = '#ffb25a'; g.beginPath(); g.arc(w / 2, w / 2, 6, 0, 7); g.fill(); }), sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false })); s.position.copy(V(...m[2])); s.scale.setScalar(0.055); s.renderOrder = 50; s.visible = false; scene.add(s); return [m[0], s]; }));
    // ---- edges you can see: stone along both sides, posts with a painted head, slabs of the old service track
    let k = 900, n = 0; for (let i = 2; i < P.length - 5; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      for (const s of [-1, 1]) for (const t of l > 1.7 ? [0.1, 0.6] : [0.3]) { const w = CO.HALF + 0.55 + q() * 0.7, x = a[0] + dx * t + nx * s * w, y = a[1] + dy * t + ny * s * w; if (CO.edge(x, y) < 0.35 || q() < 0.3) continue; rock(g, 'ext', x, y, ground(x, y) + 0.06, 0.38 + q() * 0.62, 'all', k++, 0.8); }
      if (i % 2) { const x = a[0] + (q() - 0.5) * 1.2, y = a[1] + (q() - 0.5), yaw = Math.atan2(dy, dx) + (q() - 0.5) * 0.3, lie = Math.atan2(CO.height(x + Math.cos(yaw) * 0.7, y + Math.sin(yaw) * 0.7) - CO.height(x - Math.cos(yaw) * 0.7, y - Math.sin(yaw) * 0.7), 1.4); if (!CO.inPool(x, y, 0.5)) geo(g, mat('ext', 'concrete'), at(new THREE.BoxGeometry(1.1 + q() * 0.7, 0.12, 1.3 + q() * 0.9), x, y, CO.height(x, y) - 0.053, yaw, (q() - 0.5) * 0.03, lie + (q() - 0.5) * 0.03), { tint: 0.72 + q() * 0.3 }); }
      if (i % 5 === 3) { const s = n++ % 2 ? 1 : -1, x = a[0] + nx * s * (CO.HALF + 0.12), y = a[1] + ny * s * (CO.HALF + 0.12), z = ground(x, y); if (CO.edge(x, y) > -0.2) { const lean = (q() - 0.5) * 0.14; geo(g, st, at(new THREE.BoxGeometry(0.09, 1.15, 0.09), x, y, z + 0.5, 0.3, lean, lean * 0.6)); geo(g, mat('prop', 'amber'), at(new THREE.BoxGeometry(0.1, 0.16, 0.1), x + lean * -0.1, y, z + 0.98, 0.3, lean, lean * 0.6)); } } }
    for (const [x, y, s] of [[11.5, -76.5, 1.3], [12.5, -88.6, 1.6], [24.5, -88.2, 1.2], [29.7, -79, 1.4], [28.2, -73.2, 1.1], [18.4, -89.8, 1.0], [30.4, -84, 0.9]]) rock(g, 'ext', x, y, ground(x, y) + 0.1, s, 'all', k++, 0.8);
    // ---- the lookout: a rail on the seaward side and a post to launch from
    const K = CO.LOOKOUT; for (let i = -3; i <= 3; i++) { const a = i * 0.34, x = K.x + Math.cos(a) * 3.3, y = K.y + Math.sin(a) * 3.3, a2 = a + 0.34, x2 = K.x + Math.cos(a2) * 3.3, y2 = K.y + Math.sin(a2) * 3.3; box(g, st, [x - 0.03, x + 0.03, y - 0.03, y + 0.03, K.z - 0.9, K.z + 1.05]); if (i < 3) for (const h of [0.5, 1.03]) beamTo(g, st, [x, y, K.z + h], [x2, y2, K.z + h], 0.045, 0.045, { tag: i === 1 && h > 1 ? '2060' : 'all' }); }
    box(g, mat('ext', 'concrete'), [K.x + 1.9, K.x + 2.4, K.y - 0.3, K.y + 0.3, K.z - 0.3, K.z + 0.92], { solid: true }); geo(g, bright, at(new THREE.BoxGeometry(0.56, 0.03, 0.66), K.x + 2.15, K.y, K.z + 0.95, 0, 0, 0.12)); box(g, mat('ext', 'oak'), [K.x - 1.6, K.x - 1.2, K.y + 1.4, K.y + 3.0, K.z + 0.38, K.z + 0.45], { solid: true }); for (const y of [1.5, 2.8]) box(g, st, [K.x - 1.55, K.x - 1.25, K.y + y, K.y + y + 0.08, K.z - 0.1, K.z + 0.38]);
    // ---- the mast. Its panels still wake when the sun does, and its cable is in the water.
    const M = CO.MAST, mz = ground(M.x, M.y), O = CO.POOL, I = CO.ISOLATOR; cyl(g, st, M.x, M.y, mz - 0.4, 0.09, 5.6, { r2: 0.06, seg: 12 }); box(g, mat('ext', 'concrete'), [M.x - 0.35, M.x + 0.35, M.y - 0.35, M.y + 0.35, mz - 0.5, mz + 0.16]); solid([M.x - 0.2, M.x + 0.2, M.y - 0.2, M.y + 0.2, mz - 1, mz + 4]);
    for (const s of [-1, 1]) { geo(g, black, at(new THREE.BoxGeometry(1.0, 0.04, 1.4), M.x, M.y + s * 0.8, mz + 4.7, 0, 0, -0.5)); geo(g, st, at(new THREE.BoxGeometry(1.04, 0.03, 1.44), M.x + 0.012, M.y + s * 0.8, mz + 4.67, 0, 0, -0.5)); } beamTo(g, st, [M.x, M.y - 1.4, mz + 4.6], [M.x, M.y + 1.4, mz + 4.6], 0.06, 0.06);
    box(g, st, [M.x + 0.08, I[0] - 0.06, I[1] - 0.05, I[1] + 0.05, I[2] - 0.04, I[2] + 0.04]); box(g, mat('prop', 'amber'), [I[0] - 0.12, I[0] + 0.08, I[1] - 0.19, I[1] + 0.19, I[2] - 0.3, I[2] + 0.26]); box(g, black, [I[0] + 0.08, I[0] + 0.1, I[1] - 0.12, I[1] + 0.12, I[2] - 0.22, I[2] + 0.18]); const lev = W.dyn.isolator = new THREE.Group(), lb = new Builder(); lb.box(orange, [-0.02, 0.05, -0.035, 0.035, 0, 0.24]); lb.build(lev); lev.position.copy(V(I[0] + 0.12, I[1], I[2] - 0.02)); obj(g, 'all', lev);
    W.dyn.warn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshBasicMaterial({ color: 0x15100c })); W.dyn.warn.position.copy(V(M.x + 0.16, M.y, mz + 2.75)); obj(g, T8, W.dyn.warn); box(g, black, [M.x + 0.06, M.x + 0.12, M.y - 0.12, M.y + 0.12, mz + 2.6, mz + 2.9], { tag: T8 });
    const cab = [[M.x + 0.05, M.y + 0.1, mz + 4.3], [M.x + 0.5, M.y + 1.4, mz + 2.2], [O.x - 1.6, O.y - 2.0, O.z + 0.55], [O.x - 0.9, O.y - 1.1, O.z + 0.02], [O.x - 0.2, O.y - 0.3, O.z - 0.04]]; const cv = new THREE.CatmullRomCurve3(cab.map(p => V(...p))); geo(g, black, new THREE.TubeGeometry(cv, 40, 0.028, 6), { tag: T8 });
    // ---- the pool, right across the path
    const wm = W.dyn.poolMat = new THREE.MeshStandardMaterial({ color: 0x0d1514, roughness: 0.06, metalness: 0, envMapIntensity: 1.5, emissive: 0x5a8cff, emissiveIntensity: 0, transparent: true, opacity: 0.93 }); const sh = new THREE.CircleGeometry(O.r + 0.5, 44); sh.rotateX(-Math.PI / 2); { const p = sh.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = 1 + Math.sin(a * 3 + 1) * 0.05 + Math.sin(a * 5) * 0.035; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); } } const pm = new THREE.Mesh(sh, wm); pm.position.copy(V(O.x, O.y, O.z - 0.035)); pm.receiveShadow = true; obj(g, T8, pm);
    const zm = new THREE.LineBasicMaterial({ color: new THREE.Color(3, 4.5, 9), transparent: true }); W.dyn.sparks = [0, 1, 2].map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3)), zm); l.frustumCulled = false; l.visible = false; obj(g, T8, l); return l; }); emit(g, [O.x, O.y, O.z + 1.9], '#7fa8ff', 5, 9, 'pool', T8); circuit('pool', 0); W.circuits.pool.level = W.circuits.pool.target = 0; W.circuits.pool.speed = 30;
  }

  // ================================================================ things that grow
  { const low = quality() === 'low', opt = { obj, quality: quality() }, F = makeFlora(W, opt); W.floraMini = G => makeFlora(W, { obj: (g, t, o) => G.add(o), quality: quality(), share: F }); plant(W, F, { V, geo, mat, obj, solid, rock, beamTo, ground, low }); }
  // sunlight you can see: through the broken roof, and in the daylight notch
  { const m = W.shaftMat = new THREE.MeshBasicMaterial({ color: 0xffe9c8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.15, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.5, '#000'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }) });
    const q = rng(17); for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + q() * 1.6, 11), m); p.position.copy(V(6 + q() * 16, 2 + q() * 10, 4.1)); p.rotation.set(0, 0, 0.85); p.userData.shaft = 1; obj('L1', '2280', p); }
  }

  makeLibrary(S, W, { obj, V, strip, glass, pane, geo, mat, shade }); peopleArchive(S, W, { obj, V, strip, circuit, solid, shade, cases: W.cases });
  W.sheet = SHEET; SHEET.pack(); for (const { b, o } of layers.values()) b.build(o);

  W.air = makeAir(root, W);

  // ---- switching centuries. White things have two centuries of dust on them in 2280.
  W.setEra = (era, branch, state) => { W.era = era; W.office.emissive.set(era === 2280 ? 0x9fb4a4 : 0xffffff); W.office.map = W.officeMaps[era === 2280 ? 1 : 0]; for (const [k, now, then] of [['prop/white', 0xe4e3de, 0x9d998e], ['core/white', 0xe4e3de, 0xb9b5aa]]) W.mats[k]?.color.set(era === 2280 ? then : now); W.office.roughness = era === 2280 ? 0.45 : 0.12; W.officeU.uRuinO.value = era === 2280 ? 1 : 0; W.air.setEra(era, branch, present);
    for (const { o } of layers.values()) o.visible = present(o.userData.tag, era, branch);
    for (const s of W.solids) s.live = present(s.tag, era, branch);
    for (const e of W.emitters) e.live = present(e.tag, era, branch);
    for (const m of Object.values(W.mats)) { const a = m.userData.area, u = m.userData.u; if (!u) continue; u.uAge.value = era === 2280 ? (a === 'ship' ? 0.32 : a === 'prop' ? 0.6 : 1) : 0; u.uDamp.value = era === 2280 ? (DAMP[a] || (() => 1))(branch) : 0; }
    for (const m of W.signs) { m.emissiveIntensity = era === 2060 ? 0.25 : 0.02; m.color.setScalar(era === 2060 ? 1 : 0.55); }
    W.campusSign.material.color.set(era === 2060 ? 0xe9e4da : 0x8d877b);
    for (const o of W.dyn.grime || []) o.visible = era === 2280;
    const D = W.doors, set = (id, mode, open) => { D[id].mode = mode; if (open !== undefined) D[id].open = open; };
    if (era === 2060) {
      for (const d of Object.values(D)) if (d.tag !== 'open') { d.mode = d.tag === 'freight' ? 'lift' : 'auto'; d.open = 0; }
      set('entrance', 'shut'); set('stairB-ledge', 'shut'); if (state?.branch) for (const d of Object.values(D)) if (d.tag === 'freight') d.mode = 'shut';
    } else {
      const wp = branch === 'WP', ar = branch === 'AR', o = (id, y, k = 0.86) => set(id, 'stuck', y ? k : 0);
      o('recep-atrium', 1, 1); o('recep-staff', 1, 0.9); o('staff-stairA', 1, 0.8); o('atrium-terrace', 1, 1); o('stairB-ledge', 1, 0.85); o('entrance', 1, 0.16);
      o('archive-atrium', 1, 0.95); o('archive-insp', ar, 0.85); o('insp-stairB', ar, 0.82); o('stairA-shop', wp, 0.82); o('shop-receiving', wp, 0.9); o('west-core', wp, 0.85); o('stairA-west', wp, 0.85);
      o('recv-daylight', 1, 1); o('stairB-recv', 1, 0.9); o('stairB-east', 1, 0.85); o('east-core', 1, 0.95);
      for (const d of Object.values(D)) if (d.tag === 'freight') { d.mode = 'shut'; d.open = 0; }
    }
    W.refresh(state);
  };
  W.refresh = s => { if (!s) return; for (const q of W.solids) q.on = q.live && (!q.need || q.need(s)); for (const [id, c] of Object.entries(W.clearables)) c.G.visible = !s.cleared[id]; };
  // fixtures follow their circuit
  // the library and the archive are a lot of small things: they are only there while you could see them
  W.nearby = at => { const near = at.x > -9 && at.x < 44 && at.y > -42 && at.y < 34 && at.z > -5 && at.z < 14; if (near !== W.libNear) { W.libNear = near; for (const o of W.libParts) o.visible = near; } const here = at.x > -24 && at.x < 27 && at.y > -6 && at.y < 26 && at.z > -5 && at.z < 14; if (here !== W.archNear) { W.archNear = here; for (const o of W.archParts) o.visible = here; } };
  W.updateCircuits = (dt, time) => { for (const c of Object.values(W.circuits)) { const k = Math.min(1, dt * c.speed); c.level += (c.target - c.level) * k; const f = c.flick ? (Math.sin(time * 31) * Math.sin(time * 17.3) > -0.1 ? 1 : 0.25) : 1; c.out = c.level * f; for (const m of c.mats) m.color.copy(m.userData.off).lerp(m.userData.base, c.out); } W.office.emissiveIntensity = 0.95 * W.circuits.office.out + (W.era === 2280 ? 0.035 : 0); W.libLevel(W.circuits.public.out, W.era === 2060 ? W.circuits.office.out : 0, W.era === 2280); };
  settleShades(); W.V = V; return W;
}
