// THE METRIC CONTRACT, transcribed from the bible's "Metric Graybox v0.2" plate.
// Origin is the south-west corner of the Atrium's finished floor. +X seaward (east),
// +Y project north, +Z up, metres. Sea level is z = -60.
// Both eras are built from this one table; nothing here knows what year it is.

import { coastZone } from './coast.js';
import { aboard, shipZone } from './ship.js';

export const SEA = -60;
export const LEVEL = { L1: 0, B1: -15, B2: -30 };

// x0,x1,y0,y1, floor z, height
export const ROOMS = {
  atrium:     { name: 'ATRIUM',          lv: 'L1', b: [0, 25, 0, 14],        h: 8 },
  reception:  { name: 'RECEPTION',       lv: 'L1', b: [-10, 0, 0, 10],       h: 3.3 },
  archive:    { name: 'DEMO ARCHIVE',    lv: 'L1', b: [-10, 0, 10, 20],      h: 3.3 },
  staff:      { name: 'STAFF LINK',      lv: 'L1', b: [-14, -10, 1, 8.6],    h: 3.3 },
  inspection: { name: 'INSPECTION LINK', lv: 'L1', b: [-10, 10, 20, 23.6],   h: 3.3 },
  yard:       { name: 'FREIGHT YARD',    lv: 'L1', b: [-23, -14, 10, 20],    h: 4, open: true },
  terrace:    { name: 'TERRACE',         lv: 'L1', b: [25, 28, 0, 14],       h: 3, open: true },
  workshop:   { name: 'WORKSHOP',        lv: 'B1', b: [-14, 11, 1, 11],      h: 4 },
  receiving:  { name: 'DRY RECEIVING',   lv: 'B1', b: [11, 19, 8, 14],       h: 3.4 },
  daylight:   { name: 'DAYLIGHT NOTCH',  lv: 'B1', b: [19, 24, 8, 14],       h: 3.8 },
  core:       { name: 'CORE VESTIBULE',  lv: 'B2', b: [-10, 0, 11, 21],      h: 3.5 },
  east:       { name: 'EAST LINK',       lv: 'B2', b: [0, 14.2, 11.6, 14],   h: 3.3 },
  west:       { name: 'WEST LINK',       lv: 'B2', b: [-14, -10, 1, 8.6],    h: 3.3 },
  westlink2:  { name: 'WEST LINK',       lv: 'B2', b: [-14, -7.6, 8.6, 11],  h: 3.3 },
};
export const SHAFTS = {
  stairA: { name: 'STAIR A', b: [-18.2, -14, 1, 8.6],   top: 3.4 },
  stairB: { name: 'STAIR B', b: [10, 14.2, 14, 21.6],   top: 3.4 },
};
export const LIFT = { name: 'FREIGHT LIFT', b: [-14, -10, 11, 16], top: 4 };

// Five flights of seventeen rises per 15 m segment, straight from the plate.
export const STAIR = { flights: 5, rises: 17, rise: 15 / 85, going: 0.28, landing: 1.56, spine: 0.1 };

// axis 'x' = the opening is in a wall of constant x, centred at y = c. 'y' the reverse.
// tag: all | WP | AR | freight | entrance, which is the plate's marker colour.
export const DOORS = [
  { id: 'recep-atrium',   lv: 'L1', axis: 'x', at: 0,     c: 5,     w: 2.0, h: 2.4, tag: 'all',      sides: ['reception', 'atrium'] },
  { id: 'archive-atrium', lv: 'L1', axis: 'x', at: 0,     c: 12,    w: 1.6, h: 2.3, tag: 'AR',       sides: ['archive', 'atrium'] },
  { id: 'archive-insp',   lv: 'L1', axis: 'y', at: 20,    c: -5,    w: 1.2, h: 2.2, tag: 'AR',       sides: ['archive', 'inspection'] },
  { id: 'insp-stairB',    lv: 'L1', axis: 'x', at: 10,    c: 20.8,  w: 1.2, h: 2.2, tag: 'AR',       sides: ['inspection', 'stairB'] },
  { id: 'stairB-ledge',   lv: 'L1', axis: 'x', at: 14.2,  c: 19.5,  w: 1.2, h: 2.2, tag: 'all',      sides: ['stairB', 'ledge'] },
  { id: 'atrium-terrace', lv: 'L1', axis: 'x', at: 25,    c: 2,     w: 1.8, h: 2.5, tag: 'all',      sides: ['atrium', 'terrace'], glass: true },
  { id: 'recep-staff',    lv: 'L1', axis: 'x', at: -10,   c: 5,     w: 1.2, h: 2.2, tag: 'all',      sides: ['staff', 'reception'] },
  { id: 'staff-stairA',   lv: 'L1', axis: 'x', at: -14,   c: 5,     w: 1.2, h: 2.2, tag: 'all',      sides: ['stairA', 'staff'] },
  { id: 'entrance',       lv: 'L1', axis: 'y', at: 0,     c: -5,    w: 1.6, h: 2.3, tag: 'entrance', sides: ['forecourt', 'reception'] },
  { id: 'lift-archive',   lv: 'L1', axis: 'x', at: -10,   c: 13.5,  w: 2.4, h: 2.7, tag: 'freight',  sides: ['lift', 'archive'] },
  { id: 'lift-yard',      lv: 'L1', axis: 'x', at: -14,   c: 13.5,  w: 2.4, h: 2.7, tag: 'freight',  sides: ['yard', 'lift'] },
  { id: 'lift-workshop',  lv: 'B1', axis: 'y', at: 11,    c: -12,   w: 2.4, h: 2.7, tag: 'freight',  sides: ['workshop', 'lift'] },
  { id: 'stairA-shop',    lv: 'B1', axis: 'x', at: -14,   c: 5,     w: 1.6, h: 2.2, tag: 'WP',       sides: ['stairA', 'workshop'] },
  { id: 'shop-receiving', lv: 'B1', axis: 'x', at: 11,    c: 9.5,   w: 1.6, h: 2.3, tag: 'WP',       sides: ['workshop', 'receiving'] },
  { id: 'recv-daylight',  lv: 'B1', axis: 'x', at: 19,    c: 11,    w: 1.6, h: 2.3, tag: 'all',      sides: ['receiving', 'daylight'] },
  { id: 'stairB-recv',    lv: 'B1', axis: 'y', at: 14,    c: 12.5,  w: 1.2, h: 2.2, tag: 'all',      sides: ['receiving', 'stairB'] },
  { id: 'stairB-east',    lv: 'B2', axis: 'y', at: 14,    c: 12.1,  w: 1.2, h: 2.2, tag: 'all',      sides: ['east', 'stairB'] },
  { id: 'east-core',      lv: 'B2', axis: 'x', at: 0,     c: 13,    w: 1.6, h: 2.3, tag: 'all',      sides: ['core', 'east'] },
  { id: 'lift-core',      lv: 'B2', axis: 'x', at: -10,   c: 13.5,  w: 2.4, h: 2.7, tag: 'freight',  sides: ['lift', 'core'] },
  { id: 'west-core',      lv: 'B2', axis: 'y', at: 11,    c: -8.8,  w: 1.2, h: 2.2, tag: 'WP',       sides: ['westlink2', 'core'] },
  { id: 'stairA-west',    lv: 'B2', axis: 'x', at: -14,   c: 5,     w: 1.2, h: 2.2, tag: 'WP',       sides: ['stairA', 'west'] },
  { id: 'west-west2',     lv: 'B2', axis: 'y', at: 8.6,   c: -12,   w: 2.4, h: 2.6, tag: 'open',     sides: ['west', 'westlink2'] },
];
export const DOOR = Object.fromEntries(DOORS.map(d => [d.id, d]));

// The exterior service ledge: Terrace north end, round the headland, to Stair B.
// Slabs are [x0,x1,y0,y1,top]. The gap between ledge 3 and 4 is bridged by a beam.
export const LEDGE = [
  [25.3, 27.9, 14, 15.3, 0], [25.3, 27.9, 15.3, 16.4, -0.25], [25.3, 27.9, 16.4, 20.9, -0.5],
  [20.6, 22.9, 18.4, 20.9, -0.5], [19.6, 20.6, 18.4, 20.9, -0.3], [18.6, 19.6, 18.4, 20.9, -0.12], [14.2, 18.6, 18.4, 20.9, 0],
];
export const BEAM = { x0: 22.7, x1: 25.6, y0: 19.0, y1: 20.2, top: -0.44 };

// Fixed gameplay anchors [x, y, z].
export const AT = {
  matched:   [8, 7, 0],            // ATRIUM_MATCHED_VIEW: eye at 1.7, looking +X
  // Placement IDs from the pack's Graybox_Layout.json "prop_sockets". z on a wall or a bench is its own.
  desk:      [-7, 4, 0],           // FOUNDER_MESSAGE_TERMINAL, Reception
  photo:     [-7.35, 8.93, 1.2],    // the crew, on the café counter
  atriumLamp:[2, 7, 0],            // ATRIUM_LIGHT_SOCKET
  board:     [-9.8, 17.4, 0],      // utility board, Archive west wall
  cart:      [-8, 8, -15],         // ACTIVATION_KIT_START, Workshop
  kit:       [-7, 16, -30],        // ACTIVATION_KIT_SAFE
  core:      [-3, 17, -30],        // FIRST_LIGHT, the service column
  rack:      [-6, 18, 0],          // PROTECTIVE_PANEL_STORAGE, Demo Archive
  ventWP:    [9, 10.88, -13.4],    // PANEL_DOCK_WP, Workshop north wall
  ventAR:    [-2, 19.88, 1.5],     // PANEL_DOCK_AR, Archive north wall
  jig:       [-3, 5, -14.08],
  recording: [-5, 14, 0.95],
  solar:     [21, 11, -15],
  printer:   [15, 10, -15],
  drawing:   [15.8, 11.2, -13.7],
  metal:     [12.5, 12, -15],      // FEEDSTOCK_PICKUP, two bins about [13, 12]
  polymer:   [13.5, 12, -15],
};

export const inBox = (b, x, y, m = 0) => x >= b[0] - m && x <= b[1] + m && y >= b[2] - m && y <= b[3] + m;

export function zoneAt(x, y, z) {
  if (aboard({ z })) return shipZone(x, y);
  for (const [id, s] of Object.entries(SHAFTS)) if (inBox(s.b, x, y) && z < s.top) return id;
  if (inBox(LIFT.b, x, y)) return 'lift';
  if (y < -0.3) return coastZone(x, y) || 'void';
  let near = null;
  for (const [id, r] of Object.entries(ROOMS)) {
    const f = LEVEL[r.lv];
    if (z > f - 2 && z < f + r.h + 1 && inBox(r.b, x, y)) return id;
    if (z > f - 2 && z < f + r.h + 1 && inBox(r.b, x, y, 0.6)) near = near || id;
  }
  if (z > -8 && x > 14 && y > 14) return 'ledge';
  return near || 'void';
}

// ---- stairs as pure data: solid boxes [x0,x1,y0,y1,z0,z1] for one shaft
export function stairBoxes(shaft) {
  const [x0, x1, y0, y1] = shaft.b, out = [];
  const mid = (x0 + x1) / 2, L = STAIR.landing, g = STAIR.going, r = STAIR.rise, T = 0.24;
  const west = [x0, mid], east = [mid, x1];
  for (const base of [0, -15]) {
    out.push({ k: 'floor', b: [east[0], east[1], y0, y1, base - T, base] });          // the flat lane at each level
    out.push({ k: 'floor', b: [west[0], west[1], y1 - L, y1, base - T, base] });      // its north landing
    for (let f = 0; f < STAIR.flights; f++) {
      const top = base - 3 * f, down = f % 2 === 0;                                   // even flights run north to south, west lane
      const lane = down ? west : east;
      for (let k = 1; k < STAIR.rises; k++) {
        const a = down ? y1 - L - k * g : y0 + L + (k - 1) * g;
        out.push({ k: 'step', b: [lane[0], lane[1], a, a + g, top - k * r - 0.26, top - k * r] });
      }
      const end = top - 3;
      if (f < STAIR.flights - 1) out.push({ k: 'landing', b: down ? [x0, x1, y0, y0 + L, end - T, end] : [x0, x1, y1 - L, y1, end - T, end] });
      else if (base === 0) out.push({ k: 'landing', b: [west[0], west[1], y0, y0 + L, end - T, end] });
    }
  }
  out.push({ k: 'floor', b: [x0, x1, y0, y1, -30 - T, -30] });
  out.push({ k: 'spine', b: [mid - STAIR.spine / 2, mid + STAIR.spine / 2, y0 + L, y1 - L, -30, shaft.top] });
  return out;
}

// The line a person walks through a shaft, for the map and the playtest bot.
export function stairPath(shaft, fromLevel, toLevel) {
  const [x0, x1, y0, y1] = shaft.b, w = x0 + (x1 - x0) * 0.25, e = x0 + (x1 - x0) * 0.75;
  const n = y1 - STAIR.landing / 2, s = y0 + STAIR.landing / 2, pts = [];
  for (let base = fromLevel; base > toLevel; base -= 15) {
    pts.push([e, n, base], [w, n, base]);
    for (let f = 0; f < 5; f++) {
      const z = base - 3 * (f + 1);
      if (f % 2 === 0) { pts.push([w, s, z]); if (f < 4) pts.push([e, s, z]); }
      else pts.push([e, n, z], [w, n, z]);
    }
    pts.push([e, s, base - 15]);
  }
  return pts;
}
