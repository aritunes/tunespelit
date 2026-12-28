// The opening in orbit, 2280: five pods, a short corridor, one maintenance room, a landing capsule.
// Pure data, like layout.js and coast.js. Metres in the pack's own ship frame (Orbital_Layout_Proposal):
// +X along the pods, +Y onward, +Z up. ORIGIN is only where it is kept, far above the coast.
export const ORIGIN = [600, 600, 300];
export const P = (x, y, z = 0) => [x + ORIGIN[0], y + ORIGIN[1], z + ORIGIN[2]];
export const aboard = p => p.z > 200;
export const HIGH = 3;
export const ROOMS = {
  wake:    { b: [0, 13, 0, 6], name: 'WAKE BAY' },
  passage: { b: [10.4, 12.6, 6, 9], name: 'PASSAGE' },
  maint:   { b: [8, 15, 9, 15], name: 'MAINTENANCE' },
  capsule: { b: [10, 14, 15, 20], name: 'LANDING CAPSULE' },
};
export const isShip = z => z in ROOMS;
export function shipZone(x, y) { x -= ORIGIN[0]; y -= ORIGIN[1]; let near = 'void', d = 0.7; for (const [id, { b }] of Object.entries(ROOMS)) { const e = Math.max(b[0] - x, x - b[1], b[2] - y, y - b[3]); if (e <= 0) return id; if (e < d) { d = e; near = id; } } return near; }
export const DOORS = [{ y: 6, x: 11.5, w: 1.6 }, { y: 9, x: 11.5, w: 1.6 }, { y: 15, x: 11.65, w: 1.3 }];
// exactly five, one row, the pack's own centres
export const PODS = [1.8, 4.0, 6.2, 8.4, 10.6].map((x, i) => ({ x, y: 2.0, state: ['active', 'remains', 'empty', 'empty', 'empty'][i] }));
export const POD = [1.25, 2.4, 1.1];
export const STAND = [2.0, 4.15];                          // where she is on her feet
export const AT = { lid: [1.8, 2.0, 1.1], battery: [9.35, 5.72, 1.12], printer: [8.62, 12.3, 1.22], dock: [8.55, 11.15, 1.06], hatch: [10.6, 14.86, 1.3], console: [14.52, 12.2, 1.05], drone: [13.35, 9.42, 1.3], power: [14.05, 9.42, 1.3], solar: [14.45, 9.42, 0.55], seat: [11.62, 17.4, 0.75] };
export const CAPSULE = [12, 17.4];                         // centre of the capsule floor
export const EYE_IN = [-0.42, 0, 1.3];                     // the seat, measured from that centre
export const CARGO = [['drone', 'Survey drone'], ['power', 'Portable battery'], ['solar', 'Solar module']];
export const SUN = (() => { const e = 9 * Math.PI / 180, a = -0.42, c = Math.cos(e); return [c * Math.cos(a), c * Math.sin(a), Math.sin(e)]; })();   // plan axes: low, right of the window
