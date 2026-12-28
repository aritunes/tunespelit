// THE RULES. No DOM, no three.js, no clock: every number and every transition of
// the first proof, so test/rules.mjs can assert them in bare node.
// Numbers are the design bible's §20 "Initial numeric defaults".

export const RULES = Object.freeze({
  prepPoints: 3, panelCost: 3,
  capacity: 100, startCharge: 35, chargePerSec: 2,
  adapterEnergy: 25, firstLightEnergy: 30, atriumLightEnergy: 15,
  adapterMetal: 2, adapterPolymer: 1, carryLimit: 4,
  lampPolymer: 1, lampElectronics: 1,                        // v1.2: the one optional restoration
  relayHold: 1.2, relayReach: 0.12,                          // v1.2: the last signal, forgiving on purpose
  droneRuns: 2, droneSeconds: 50, droneRange: 25, droneRise: 12, droneSpeed: 4.5, scanHold: 0.7,   // doc 05 §7
  pulse: { quiet: 2.2, warn: 1.0, live: 1.2 },              // the cable in the pool: it always says so first
  printSeconds: 4, commitHold: 0.35, hintCooldown: 15,
  // Freight power (Puzzle 01). The bus carries three units; the lift needs two.
  busCapacity: 3,
  loads: { lift: 2, exhibits: 1, climate: 1, public: 1 },
});

export const newState = () => ({
  v: 1, era: 2060, hydro: null, returnRoute:null,
  // --- 2060
  briefed: false,              // the evening report, read or walked past
  looked: false,
  power: { lift: false, exhibits: true, climate: true, public: true },
  kit: 'cart',                 // cart | staged
  panel: 'rack',               // rack | carried | WP | AR
  prep: RULES.prepPoints,
  seen: { WP: false, AR: false },
  branch: null,                // null until commit, then WP | AR | NONE for ever
  relay: false, message: false,
  // --- 2280
  battery: { charge: RULES.startCharge, at: 'pack' },  // pack | solar | printer | core | atrium
  solar: false,                // module placed at the daylight notch
  blueprint: false, metal: 0, polymer: 0, electronics: 0, module: true,  // module: the spare is still on its shelf
  adapter: 'none',             // none | tray | held | fitted
  jig: false, recording: false,
  // --- 2280, in orbit. The ship's own battery, printer and fitting; nothing here is spent on the ground.
  ship: { woke: false, battery: 'mount', fitting: 'none', heard: false, cargo: [], done: false },
  arrived: false, isolated: false,                          // the walk in from the lander
  drone: { held: false, runs: RULES.droneRuns }, marks: [], jolts: 0,
  cleared: { gate: false, staff: false, archive: false, beam: false },
  atriumLit: false, firstLight: false, lampSeen: false,
  known: ['atrium'],           // rooms the wrist computer may speak about
  spent: 0, charged: 0, falls: 0, seconds: 0,
  liftZ: null, cart: null, checkpoint: null,
});

const ok = (extra = {}) => ({ ok: true, ...extra });
const no = why => ({ ok: false, why });

// ---------------------------------------------------------------- 2060 / Founder
export const busLoad = s => Object.entries(s.power)
  .reduce((n, [k, on]) => n + (on ? RULES.loads[k] : 0), 0);

export function togglePower(s, id) {
  if (s.branch) return no('The board is dead.');
  if (s.power[id]) { s.power[id] = false; return ok({ on: false }); }
  const need = RULES.loads[id], free = RULES.busCapacity - busLoad(s);
  if (need > free) return no(`Breaker trips. It needs ${need} units and ${free} ${free === 1 ? 'is' : 'are'} free. Switch something off first.`);
  s.power[id] = true;
  return ok({ on: true });
}

export function stageKit(s) {
  if (s.kit === 'staged') return no('The kit is seated.');
  s.kit = 'staged';
  return ok();
}

export function takePanel(s) {
  if (s.branch) return no('Committed.');
  if (s.panel === 'carried') return no('Already carrying it.');
  if (s.panel !== 'rack') s.prep += RULES.panelCost;       // fully refundable before commit
  s.panel = 'carried';
  return ok();
}
export function placePanel(s, where) {                      // 'WP' | 'AR' | 'rack'
  if (s.branch) return no('Committed.');
  if (s.panel !== 'carried') return no('You need the closure panel. It is on its stand in the Demo Archive, L1.');
  if (where !== 'rack') {
    if (s.prep < RULES.panelCost) return no('No preparation left.');
    s.prep -= RULES.panelCost;
  }
  s.panel = where;
  return ok();
}

export const pendingBranch = s => (s.panel === 'WP' || s.panel === 'AR') ? s.panel : 'NONE';

// Written once, before the era cut, and never again.
export function commit(s) {
  if (s.branch) return no('Already committed.');
  if (s.kit !== 'staged') return no('The activation kit has to be in the Core first.');
  s.branch = pendingBranch(s);
  if (s.panel === 'carried') s.panel = 'rack';
  return ok({ branch: s.branch });
}
export function toFuture(s) {
  if (!s.branch) return no('Nothing committed.');
  s.era = 2280;
  return ok();
}

// The last signal. Two axes, a carrier to find, a moment of holding still. It gets easier
// the longer it takes, so it can be slow but it cannot be failed.
export const RELAY = { x: 0.58, y: -0.36 };
export const newAlign = () => ({ x: -0.3, y: 0.28, lock: 0, t: 0, k: 0 });
export function alignStep(a, dx, dy, dt) {
  a.t += dt; const lim = v => Math.max(-1, Math.min(1, v)); a.x = lim(a.x + dx); a.y = lim(a.y + dy);
  const tx = RELAY.x + Math.sin(a.t * 0.5) * 0.03, ty = RELAY.y + Math.cos(a.t * 0.37) * 0.03, reach = RULES.relayReach + Math.min(0.2, a.t * 0.006);
  let d = Math.hypot(a.x - tx, a.y - ty); if (d < reach * 2) { const p = 1 - Math.exp(-dt * 1.6); a.x += (tx - a.x) * p; a.y += (ty - a.y) * p; d = Math.hypot(a.x - tx, a.y - ty); }
  a.k = Math.exp(-((d / 0.42) ** 2)); a.tx = tx; a.ty = ty;
  a.lock = Math.max(0, Math.min(RULES.relayHold, a.lock + (d < reach ? dt : -dt * 0.7)));
  return a.lock >= RULES.relayHold;
}

// ---------------------------------------------------------------- 2280 / Inheritor
export function dockBattery(s, at) {
  if (s.battery.at !== 'pack') return no('The battery is docked somewhere else.');
  if (at === 'solar' && !s.solar) return no('Set up the solar module first.');
  s.battery.at = at;
  return ok();
}
// ---- in orbit: one battery, one print, one hatch, three things to carry down
export const CARGO = ['drone', 'power', 'solar'];
export function wake(s) { if (s.ship.woke) return no('The lid is open.'); s.ship.woke = true; return ok(); }
export function shipBattery(s) { const b = s.ship; if (b.battery === 'mount') { b.battery = 'held'; return ok(); } if (b.battery === 'held') { b.battery = 'printer'; return ok({ docked: true }); } return no('The battery is running this room.'); }
export function shipPrint(s) { const b = s.ship; if (b.fitting !== 'none') return no('One fitting is enough.'); if (b.battery !== 'printer') return no('No power. The ship battery is on its mount in the wake bay.'); b.fitting = 'tray'; return ok(); }
export function takeFitting(s) { if (s.ship.fitting !== 'tray') return no('Nothing in the tray.'); s.ship.fitting = 'held'; return ok(); }
export function fitHatch(s) { const f = s.ship.fitting; if (f === 'fitted') return no('The hatch is free.'); if (f !== 'held') return no('The hatch fitting is cracked through. The printer can make another.'); s.ship.fitting = 'fitted'; return ok(); }
export function stow(s, id) { if (s.ship.fitting !== 'fitted') return no('The capsule hatch is still shut.'); if (!CARGO.includes(id) || s.ship.cargo.includes(id)) return no('Already aboard.'); s.ship.cargo.push(id); return ok({ left: CARGO.length - s.ship.cargo.length }); }
export function board(s) { const b = s.ship; if (b.fitting !== 'fitted') return no('The hatch is still shut.'); if (b.cargo.length < CARGO.length) return no('Not without the surface equipment. It is on the rack in Maintenance.'); if (!b.heard) return no('There is a stored transmission on the console by the window. It has the coordinates.'); if(s.returnRoute&&!s.returnRoute.cubes)return no('The sealed memory cubes are still beside the console.'); return ok(); }
// flown or skipped, the capsule comes down to exactly this
export function landed(s) { Object.assign(s.ship, { woke: true, heard: true, done: true, fitting: 'fitted', battery: 'printer', cargo: [...CARGO] }); return ok(); }
export function shipObjective(s) { const b = s.ship; return !b.woke ? { id: 'wake', text: 'Release the lid.' } : b.fitting === 'none' ? b.battery === 'mount' ? { id: 'sbattery', text: 'Take the ship battery off its mount.' } : { id: 'sprint', text: b.battery === 'held' ? 'Connect the battery to the printer in Maintenance.' : 'Print a new hatch fitting.' } : b.fitting === 'tray' ? { id: 'sprint', text: 'Take the fitting from the printer.' } : b.fitting === 'held' ? { id: 'shatch', text: 'Fit it beside the capsule hatch.' } : !b.heard ? { id: 'smessage', text: 'Play the stored transmission.' } : s.returnRoute&&!s.returnRoute.cubes ? {id:'scubes',text:'Load the sealed memory cubes beside the transmission console.'} : b.cargo.length < CARGO.length ? { id: 'scargo', text: `Load the surface equipment. ${b.cargo.length} of 3 aboard.` } : { id: 'sboard', text: 'Strap in.' }; }

// ---- the way in. Nothing on it can be lost and none of it is needed below.
export const pulse = t => { const p = RULES.pulse, n = p.quiet + p.warn + p.live, u = ((t % n) + n) % n; return u < p.quiet ? 'quiet' : u < p.quiet + p.warn ? 'warn' : 'live'; };
export const poolLive = (s, t) => !s.isolated && pulse(t) === 'live';
export function isolate(s) { if (s.isolated) return no('It is off.'); s.isolated = true; return ok(); }
export function takeDrone(s) { if (s.drone.held) { if (s.drone.runs >= RULES.droneRuns) return no('The drone is charged.'); s.drone.runs = RULES.droneRuns; return ok({ charged: true }); } s.drone.held = true; return ok(); }
export function launch(s) {
  if (!s.drone.held) return no('The drone is on its dock beside the lander.');
  if (s.drone.runs < 1) return no('The drone is flat. Its dock is beside the lander.');
  s.drone.runs--; return ok();
}
export function mark(s, id) { if (s.marks.includes(id)) return false; s.marks.push(id); return true; }
export function takeBattery(s) {
  if (s.battery.at === 'pack') return no('You have it.');
  s.battery.at = 'pack';
  return ok();
}
export function charge(s, dt) {
  if (s.battery.at !== 'solar' || !s.solar) return 0;
  const before = s.battery.charge;
  s.battery.charge = Math.min(RULES.capacity, before + RULES.chargePerSec * dt);
  s.charged += s.battery.charge - before;
  return s.battery.charge - before;
}
function spend(s, n, at) {
  if (s.battery.at !== at) return no('No power here. Dock the battery.');
  if (s.battery.charge < n) return no(`Needs ${n} units, battery holds ${Math.floor(s.battery.charge)}. The daylight notch beside Receiving will recharge it.`);
  s.battery.charge -= n; s.spent += n;
  return ok();
}
export function takeStock(s, kind) {                        // bins never run out
  if (s[kind] >= RULES.carryLimit) return no('Your pouch is full of it.');
  s[kind] = Math.min(RULES.carryLimit, s[kind] + (kind === 'metal' ? 2 : 1));
  return ok();
}
export function takeModule(s) {                              // one, reserved, and never needed to finish
  if (!s.module) return no('That was the only one.');
  s.module = false; s.electronics++;
  return ok();
}
export function print(s) {
  if (s.adapter !== 'none') return no('One adapter is enough.');
  if (!s.blueprint) return no('The printer has no pattern. A drawing should be pinned up in this room.');
  if (s.metal < RULES.adapterMetal) return no(`Needs ${RULES.adapterMetal} metal. The bins are along the wall.`);
  if (s.polymer < RULES.adapterPolymer) return no(`Needs ${RULES.adapterPolymer} polymer. The bins are along the wall.`);
  const p = spend(s, RULES.adapterEnergy, 'printer');
  if (!p.ok) return p;
  s.metal -= RULES.adapterMetal; s.polymer -= RULES.adapterPolymer;
  s.adapter = 'tray';                                       // atomic: a reload can neither lose nor copy it
  return ok();
}
export function takeAdapter(s) {
  if (s.adapter !== 'tray') return no('Nothing in the tray.');
  s.adapter = 'held';
  return ok();
}
export function fitAdapter(s) {
  if (s.adapter === 'fitted') return no('Fitted.');
  if (s.adapter !== 'held') return no('The socket is an old pattern. It needs an adapter; the printer in Receiving can make one.');
  s.adapter = 'fitted';
  return ok();
}
export function lightCore(s) {
  if (s.firstLight) return no('Running.');
  if (s.adapter !== 'fitted') return no('The adapter goes in first.');
  const p = spend(s, RULES.firstLightEnergy, 'core');
  if (!p.ok) return p;
  s.firstLight = true;
  return ok();
}
export function lightAtrium(s) {
  if (s.atriumLit) return no('It is lit.');
  if (s.battery.at !== 'pack') return no('You left the battery docked somewhere.');
  if (s.battery.charge < RULES.atriumLightEnergy) return no(`Needs ${RULES.atriumLightEnergy} units, battery holds ${Math.floor(s.battery.charge)}.`);
  if (s.polymer < RULES.lampPolymer) return no('The housing is cracked. It needs polymer.');
  if (s.electronics < RULES.lampElectronics) return no('The driver is dead. It needs an electronics module.');
  s.battery.charge -= RULES.atriumLightEnergy; s.spent += RULES.atriumLightEnergy;
  s.polymer -= RULES.lampPolymer; s.electronics -= RULES.lampElectronics;
  s.atriumLit = true;                                       // debit once, and it stays lit
  return ok();
}

// ---------------------------------------------------------------- what to do next
// Derived from state, never stored, so a reload can never disagree with it.
export function objective(s) {
  if (s.era === 2060) {
    if (s.message) return { id: 'retreat', text: 'Get into the rock. Stair A, past Reception.' };
    if (s.branch) return { id: 'message', text: 'Send the message from the Reception terminal.' };
    if (!s.looked && !s.briefed) return { id: 'arrive', text: 'Read the evening report at the Reception terminal.' };
    if (!s.looked) return { id: 'look', text: 'Go through to the Atrium and look at the sky.' };
    if (s.kit !== 'staged') {
      return s.power.lift
        ? { id: 'kit', text: 'Roll the activation kit from the Workshop, B1, into the lift and down to the Core, B2.' }
        : { id: 'power', text: 'Give the freight lift power. The board is in the Demo Archive.' };
    }
    if (s.panel === 'rack' && !(s.seen.WP && s.seen.AR)) return { id: 'panel', text: 'One closure panel, two open vents: Workshop (B1) and Demo Archive (L1).' };
    if (s.panel === 'carried') return { id: 'place', text: 'Fit the panel at the Workshop inlet or the Archive vent, or leave it.' };
    return { id: 'commit', text: 'When you are ready, commit at the Reception terminal.' };
  }
  if (!s.ship.done) return shipObjective(s);
  if (!s.arrived) return { id: 'coast', text: 'Follow the old path up to the facility.' };
  if (s.firstLight) return { id: 'after', text: 'Go up and see the evening.' };
  if (s.adapter === 'none' || s.adapter === 'tray') return { id: 'receiving', text: 'Reach Dry Receiving on B1 and make an adapter.' };
  if (s.adapter === 'held') {
    return s.battery.charge < RULES.firstLightEnergy && s.battery.at !== 'solar'
      ? { id: 'recharge', text: `Recharge in the daylight notch. The Core needs ${RULES.firstLightEnergy} units.` }
      : { id: 'core', text: 'Take the adapter and the battery down Stair B to the Core, B2.' };
  }
  return { id: 'light', text: 'Dock the battery and start the Core.' };
}

export function checklist(s) {
  if (s.era !== 2280 || !s.arrived || s.adapter === 'fitted' || s.adapter === 'held') return [];
  return [
    ['Drawing', s.blueprint || s.adapter === 'tray'],
    [`Metal ${s.adapter === 'tray' ? 2 : Math.min(s.metal, 2)}/2`, s.metal >= 2 || s.adapter === 'tray'],
    [`Polymer ${s.adapter === 'tray' ? 1 : Math.min(s.polymer, 1)}/1`, s.polymer >= 1 || s.adapter === 'tray'],
    ['Battery in printer', s.battery.at === 'printer' || s.adapter === 'tray'],
  ];
}

// ---------------------------------------------------------------- saves
export const serialise = s => JSON.stringify(s);
export function restore(text) {
  try {
    const d = JSON.parse(text);
    if (!d || d.v !== 1) return null;
    const base = newState();
    for (const k of Object.keys(base)) {
      if (!(k in d)) continue;
      base[k] = Array.isArray(base[k]) ? (Array.isArray(d[k]) ? [...d[k]] : base[k]) : (base[k] && typeof base[k] === 'object') ? { ...base[k], ...structuredClone(d[k]) } : d[k];
    }
    if (base.era === 2280 && !('ship' in d)) landed(base);   // and one from before the ship
    if (base.era === 2280 && !('arrived' in d)) base.arrived = true;           // a save from before there was a coast
    if (base.era === 2280 && !['WP', 'AR', 'NONE'].includes(base.branch)) return null;
    return base;
  } catch { return null; }
}
