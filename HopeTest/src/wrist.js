// What the wrist computer knows (bible v1.2, §14). No DOM, no three.js: it reads the
// state and says it in words, so test/rules.mjs can hold it to the rules it quotes.
// It explains discovered facts only. A room nobody has been in stays a dashed outline.
import { RULES, busLoad, objective, pendingBranch } from './rules.js';

export const LAYERS = ['structure', 'power', 'water'];
export const MARK = { hazard: '!', missing: '+', ready: '○', done: '✓', plain: '·' };
export const WORD = { hazard: 'HAZARD', missing: 'NEEDS', ready: 'READY', done: 'RESTORED', plain: '' };

const c = s => Math.floor(s.battery.charge), cap = (v, n) => Math.min(v, n);
// Requirement counts, [name, have, want]. The prompt in the world and the wrist read these same rows.
export const needs = {
  lift: s => [['Bus units free', cap(RULES.busCapacity - busLoad(s) + (s.power.lift ? RULES.loads.lift : 0), RULES.loads.lift), RULES.loads.lift]],
  print: s => [['Pattern', s.blueprint ? 1 : 0, 1], ['Metal', cap(s.metal, RULES.adapterMetal), RULES.adapterMetal], ['Polymer', cap(s.polymer, RULES.adapterPolymer), RULES.adapterPolymer], ['Charge', c(s), RULES.adapterEnergy]],
  core: s => [['Adapter', s.adapter === 'held' || s.adapter === 'fitted' ? 1 : 0, 1], ['Charge', c(s), RULES.firstLightEnergy]],
  lamp: s => [['Polymer', cap(s.polymer, RULES.lampPolymer), RULES.lampPolymer], ['Electronics', cap(s.electronics, RULES.lampElectronics), RULES.lampElectronics], ['Charge', c(s), RULES.atriumLightEnergy]],
};
export const met = rows => rows.every(([, have, want]) => have >= want);

export const knows = (s, id) => s.era === 2060 || s.known.includes(id);
export function learn(s, id) { if (s.era !== 2280 || s.known.includes(id)) return false; s.known.push(id); return true; }

// One room on one layer: [state, words]
export function room(s, id, layer) {
  const wp = s.branch === 'WP', ar = s.branch === 'AR', P = ['plain', ''];
  if (s.era === 2060) {
    if (layer === 'structure') return id === 'core' ? (s.kit === 'staged' ? ['done', 'Kit seated'] : ['missing', 'Waiting for the kit']) : id === 'workshop' && s.kit !== 'staged' ? ['plain', 'Activation kit'] : ['plain', 'Sound'];
    if (layer === 'power') return id === 'lift' ? (s.power.lift ? ['done', 'On the bus'] : ['missing', 'Off the bus']) : id === 'archive' ? ['plain', s.power.climate ? 'Climate on' : 'Climate off'] : id === 'atrium' ? ['plain', s.power.exhibits ? 'Exhibits on' : 'Exhibits off'] : ['plain', 'Supplied'];
    const v = { workshop: 'WP', archive: 'AR' }[id]; return v ? (s.panel === v ? ['done', 'Vent closed'] : ['missing', 'Vent open to the weather']) : ['plain', 'Dry'];
  }
  const b = s.ship, sh = { wake: ['plain', layer === 'structure' ? 'Pressure holding' : layer === 'power' ? 'Emergency lamps only' : 'Dry'], passage: ['plain', layer === 'structure' ? 'Doors beyond are sealed' : layer === 'power' ? 'Emergency lamps only' : 'Dry'], maint: layer === 'power' ? b.battery === 'printer' ? ['done', 'On the ship battery'] : ['missing', 'Needs the ship battery'] : ['plain', layer === 'water' ? 'Dry' : 'Patched, holding'], capsule: layer === 'structure' ? b.fitting === 'fitted' ? ['done', 'Hatch free'] : ['missing', 'Hatch fitting cracked'] : ['plain', layer === 'power' ? 'Own supply, ready' : 'Dry'] }[id]; if (sh) return sh;
  const co = { clearing: ['plain', layer === 'power' ? 'Drone dock on lander supply' : layer === 'water' ? 'Drained' : 'Landing site'], lookout: ['plain', layer === 'structure' ? 'Rail sound' : layer === 'water' ? 'Drained' : 'No supply'], coast: s.known.includes('pool') && !s.isolated ? ['hazard', layer === 'structure' ? 'Path sound, pool is live' : layer === 'power' ? 'Mast feeding a fallen cable' : 'Standing water on the path'] : ['plain', layer === 'water' && s.known.includes('pool') ? 'Standing water, dead' : 'Walkable'] }[id]; if (co) return co;
  if (layer === 'structure') return ({
    atrium: ['plain', 'Frame sound, roof open'], archive: ar ? ['plain', 'Standing'] : ['hazard', 'Ceiling down'], reception: s.cleared.staff ? ['plain', 'Clear'] : ['plain', 'Growth at the Staff Link'],
    ledge: s.cleared.beam ? ['done', 'Gap bridged'] : ['hazard', 'Gap in the walkway'], stairA: wp ? ['plain', 'Sound'] : ['hazard', 'Flooded below'], receiving: ['plain', 'Sound'], core: ['plain', 'Sealed and whole'],
  })[id] || ['plain', 'Sound'];
  if (layer === 'power') return ({
    atrium: s.atriumLit ? ['done', 'Work light online'] : s.lampSeen ? [met(needs.lamp(s)) ? 'ready' : 'missing', 'Work light broken'] : ['plain', 'No supply'], core: s.firstLight ? ['done', 'Vestibule online'] : [met(needs.core(s)) ? 'ready' : 'missing', 'Dormant'],
    receiving: ['plain', s.battery.at === 'printer' ? 'Printer on battery' : 'Printer needs a battery'], daylight: ['plain', s.solar ? 'Solar module up' : 'Daylight, solar mount'],
  })[id] || ['plain', 'No supply'];
  return ({ atrium: ['plain', 'Standing water, shallow'], archive: ar ? ['plain', 'Dry: vent was closed'] : ['hazard', 'Wet: vent was open'], stairA: wp ? ['plain', 'Dry'] : ['hazard', 'Full of water'], workshop: ['plain', 'Dry: inlet was closed'], receiving: ['plain', 'Dry'], core: ['plain', 'Dry, drains by gravity'], daylight: ['plain', 'Damp'], stairB: ['plain', 'Dry shaft'] })[id] || ['plain', 'Damp'];
}

// What is worth doing: the main line first, then anything optional that has been found.
export function tasks(s) {
  const o = objective(s), L = [];
  if (s.era === 2280 && !s.ship.done) { const b = s.ship; L.push({ kind: 'main', title: { wake: 'WAKE', sbattery: 'MAINTENANCE POWER', sprint: 'HATCH FITTING', shatch: 'HATCH FITTING', smessage: 'STORED TRANSMISSION', scargo: 'SURFACE EQUIPMENT', sboard: 'DESCENT' }[o.id], state: o.id === 'sboard' ? 'ready' : 'plain', line: o.text });
    if (b.woke && o.id !== 'scargo' && o.id !== 'sboard') L.push({ kind: 'main', title: 'SURFACE EQUIPMENT', state: b.cargo.length > 2 ? 'done' : 'missing', word: b.cargo.length > 2 ? 'ABOARD' : '', line: 'Three cases, on the rack in Maintenance.', parts: [['Drone', +b.cargo.includes('drone'), 1], ['Battery', +b.cargo.includes('power'), 1], ['Solar', +b.cargo.includes('solar'), 1]] }); return L; }
  if (o.id === 'coast') { L.push({ kind: 'main', title: 'APPROACH', state: 'plain', line: s.cleared.gate ? 'The terrace door is open.' : 'The path climbs north to the Terrace.' });
    if (s.known.includes('pool')) L.push({ kind: 'optional', title: 'LIVE CABLE', state: s.isolated ? 'done' : 'hazard', word: s.isolated ? 'ISOLATED' : '', line: s.isolated ? 'The pool is only water now.' : 'It pulses. The mast has an isolator, on the dry side.' });
    L.push({ kind: 'optional', title: 'SURVEY DRONE', state: s.marks.length > 2 ? 'done' : 'plain', word: s.marks.length > 2 ? 'SURVEYED' : '', line: !s.drone.held ? 'On its dock beside the lander.' : s.drone.runs ? `${s.drone.runs} ${s.drone.runs === 1 ? 'flight' : 'flights'} left. Launch from the lookout. ${s.marks.length}/3 marked.` : 'Flat. The dock beside the lander charges it.' }); return L; }
  if (s.era === 2060) {
    if (o.id === 'power') L.push({ kind: 'main', title: 'FREIGHT LIFT', state: met(needs.lift(s)) ? 'ready' : 'missing', line: o.text, parts: needs.lift(s) });
    else L.push({ kind: 'main', title: { arrive: 'EVENING REPORT', look: 'EVENING', kit: 'ACTIVATION KIT', panel: 'CLOSURE PANEL', place: 'CLOSURE PANEL', commit: 'COMMIT', message: 'LONG-RANGE RELAY', retreat: 'RETREAT' }[o.id], state: o.id === 'retreat' ? 'hazard' : o.id === 'commit' ? 'ready' : 'plain', line: o.text });
    if (s.kit === 'staged' && !s.branch && o.id === 'commit') L.push({ kind: 'optional', title: 'MOISTURE CLOSURE', state: pendingBranch(s) === 'NONE' ? 'missing' : 'done', word: pendingBranch(s) === 'NONE' ? 'UNUSED' : 'FITTED', line: { WP: 'Workshop inlet closed. Archive vent open.', AR: 'Archive vent closed. Workshop inlet open.', NONE: 'Both vents open. You can leave it so.' }[pendingBranch(s)] });
    return L;
  }
  const rc = knows(s, 'receiving');
  if (s.firstLight) L.push({ kind: 'main', title: 'CORE VESTIBULE', state: 'done', line: 'Power restored. Go up and see the evening.' });
  else if (s.adapter === 'none' || s.adapter === 'tray') L.push({ kind: 'main', title: 'CORE INTERFACE', state: 'missing', line: s.adapter === 'tray' ? 'The adapter is in the printer.' : rc ? 'Adapter required. The printer in Dry Receiving can make one.' : 'Adapter required. Find Dry Receiving, on B1.', parts: rc && s.adapter === 'none' ? needs.print(s) : null });
  else { const r = needs.core(s); L.push({ kind: 'main', title: 'CORE INTERFACE', state: met(r) ? 'ready' : 'missing', line: met(r) ? 'Stair B, down to the Core on B2.' : 'Recharge in the daylight notch beside Receiving.', parts: r }); }
  if (s.lampSeen) { const r = needs.lamp(s); L.push(s.atriumLit ? { kind: 'optional', title: 'ATRIUM LIGHT', state: 'done', line: 'Light online.' } : { kind: 'optional', title: 'ATRIUM LIGHT', state: met(r) ? 'ready' : 'missing', line: met(r) ? 'Hold to restore it, just inside the Atrium.' : rc ? 'Parts are in Dry Receiving.' : 'No parts found yet.', parts: r }); }
  if (s.jig || s.recording) L.push({ kind: 'optional', title: s.jig ? 'WORKSHOP JIG' : 'ARCHIVE RECORDING', state: 'done', word: 'RECOVERED', line: s.jig ? 'Still square.' : 'One voice, optical glass.' });
  return L;
}

export function diagnostics(s, layer) {
  if (s.era === 2060) {
    if (layer === 'power') return 'Grid ' + busLoad(s) + '/' + RULES.busCapacity +
      ' units · Lift ' + (s.power.lift ? 'online' : 'offline, needs ' + RULES.loads.lift + ' units');
    if (layer === 'water') return 'Closure · ' +
      ({WP:'Workshop sealed', AR:'Archive sealed', rack:'Panel on rack', carried:'Panel in hand'}[s.panel] || 'Pending') +
      (s.branch ? ' · Locked' : ' · ' + s.prep + ' prep left');
    return 'Activation kit · ' + (s.kit === 'staged' ? 'Seated' : 'On cart') + (s.branch ? ' · Committed' : ' · Preparation');
  }
  if (layer === 'power' && s.lampSeen) {
    if (s.atriumLit) return 'Optional · Atrium lights restored';
    const needs = [[s.polymer, RULES.lampPolymer, 'polymer'], [s.electronics, RULES.lampElectronics, 'electronics'],
      [Math.floor(s.battery.charge), RULES.atriumLightEnergy, 'EU']];
    const missing = needs.filter(([n,c]) => n < c).map(([n,c,k]) => (c - n) + ' ' + k);
    if (s.battery.at !== 'pack') missing.push('battery in pack');
    return 'Optional lights · ' + (missing.length ? 'Need ' + missing.join(', ') : 'Ready · ' + needs.map(([,c,k])=>c+' '+k).join(' + '));
  }
  return 'Plan drawn 2060. Dashed rooms are not confirmed.';
}
