import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import * as K from '../src/wrist.js';
let n = 0; const t = (name, f) => { f(); n++; };
const staged = () => { const s = R.newState(); s.looked = true; R.togglePower(s, 'exhibits'); R.togglePower(s, 'public'); assert(R.togglePower(s, 'lift').ok); R.stageKit(s); return s; };

t('bible numbers', () => { const r = R.RULES; assert.deepEqual([r.prepPoints, r.panelCost, r.capacity, r.startCharge, r.chargePerSec, r.adapterEnergy, r.firstLightEnergy, r.atriumLightEnergy, r.adapterMetal, r.adapterPolymer], [3, 3, 100, 35, 2, 25, 30, 15, 2, 1]); });
t('the lift trips until two units are freed', () => {
  const s = R.newState(); assert(!R.togglePower(s, 'lift').ok);
  R.togglePower(s, 'climate'); assert(!R.togglePower(s, 'lift').ok);
  R.togglePower(s, 'exhibits'); assert(R.togglePower(s, 'lift').ok); assert.equal(R.busLoad(s), 3);
  assert(!R.togglePower(s, 'climate').ok);
});
t('no commit without the kit', () => { const s = R.newState(); assert(!R.commit(s).ok); assert.equal(s.branch, null); });
t('panel is one, refundable, and cannot be in two places', () => {
  const s = staged(); assert(!R.placePanel(s, 'WP').ok);
  R.takePanel(s); R.placePanel(s, 'WP'); assert.equal(s.prep, 0); assert(!R.placePanel(s, 'AR').ok);
  R.takePanel(s); assert.equal(s.prep, 3); R.placePanel(s, 'AR'); assert.equal(s.prep, 0); assert.equal(R.pendingBranch(s), 'AR');
  R.takePanel(s); R.placePanel(s, 'rack'); assert.equal(s.prep, 3); assert.equal(R.pendingBranch(s), 'NONE');
});
t('commit happens exactly once', () => {
  const s = staged(); R.takePanel(s); R.placePanel(s, 'WP'); assert.equal(R.commit(s).branch, 'WP');
  assert(!R.commit(s).ok); assert(!R.takePanel(s).ok); assert(!R.placePanel(s, 'AR').ok); assert.equal(s.branch, 'WP');
});
t('a panel in your hands at commit is a panel unused', () => { const s = staged(); R.takePanel(s); R.commit(s); assert.equal(s.branch, 'NONE'); assert.equal(s.panel, 'rack'); });
const future = b => { const s = staged(); if (b !== 'NONE') { R.takePanel(s); R.placePanel(s, b); } R.commit(s); s.message = true; R.toFuture(s); R.landed(s); s.arrived = true; return s; };
for (const b of ['WP', 'AR', 'NONE']) t('every branch reaches First Light: ' + b, () => {
  const s = future(b); assert.equal(s.branch, b);
  assert(!R.print(s).ok); s.blueprint = true; assert(!R.print(s).ok);
  R.takeStock(s, 'metal'); assert(!R.print(s).ok); R.takeStock(s, 'polymer'); assert(!R.print(s).ok);
  R.dockBattery(s, 'printer'); assert(R.print(s).ok); assert.equal(s.battery.charge, 10); assert.equal(s.metal, 0);
  assert(R.checklist({ ...s, era: 2280, arrived: true }).every(([t, ok]) => ok && !/0\//.test(t)), 'the parts the printer took still count as found');
  assert(!R.print(s).ok, 'no duplicate'); R.takeAdapter(s); assert(!R.takeAdapter(s).ok);
  assert.equal(R.objective(s).id, 'recharge');
  R.takeBattery(s); assert(!R.dockBattery(s, 'solar').ok); s.solar = true; R.dockBattery(s, 'solar');
  R.charge(s, 10); assert.equal(s.battery.charge, 30); assert.equal(R.objective(s).id, 'core');
  R.takeBattery(s); assert(!R.lightCore(s).ok); R.fitAdapter(s); assert(!R.lightCore(s).ok, 'not docked');
  R.dockBattery(s, 'core'); assert(R.lightCore(s).ok); assert.equal(s.battery.charge, 0); assert(s.firstLight);
});
t('an empty battery is never the end: spend it all on the optional light, still finish', () => {
  const s = future('NONE'); assert(!R.lightAtrium(s).ok, 'parts first'); R.takeStock(s, 'polymer'); assert(!R.lightAtrium(s).ok); assert(R.takeModule(s).ok); assert(!R.takeModule(s).ok, 'only one'); assert(R.lightAtrium(s).ok); assert.deepEqual([s.polymer, s.electronics], [0, 0], 'debited once'); assert.equal(s.battery.charge, 20); assert(!R.lightAtrium(s).ok);
  R.dockBattery(s, 'printer'); s.blueprint = true; R.takeStock(s, 'metal'); R.takeStock(s, 'polymer');
  const r = R.print(s); assert(!r.ok); assert.match(r.why, /Needs 25/); assert.equal(s.metal, 2, 'nothing consumed on refusal');
  R.takeBattery(s); s.solar = true; R.dockBattery(s, 'solar'); R.charge(s, 1e4); assert.equal(s.battery.charge, 100);
});
t('bins repeat and cap', () => { const s = future('AR'); for (let i = 0; i < 9; i++) R.takeStock(s, 'metal'); assert.equal(s.metal, 4); });
t('save round trip at every step, and rubbish is refused', () => {
  const s = future('WP'); s.jig = true; s.adapter = 'tray'; s.battery.charge = 12.5;
  assert.deepEqual(R.restore(R.serialise(s)), s);
  assert.equal(R.restore('{"v":1,"era":2280}'), null); assert.equal(R.restore('nope'), null);
  const o = R.restore('{"v":1,"battery":{"charge":50}}'); assert.equal(o.battery.at, 'pack');
});
t('the relay: found by moving to it, held for a moment, and never failed', () => {
  const go = (vx, vy, secs) => { const a = R.newAlign(); for (let i = 0; i < secs * 60; i++) { const e = [R.RELAY.x - a.x, R.RELAY.y - a.y], l = Math.hypot(...e) || 1; if (R.alignStep(a, e[0] / l * vx / 60, e[1] / l * vy / 60, 1 / 60)) return i / 60; } return Infinity; };
  const quick = go(0.6, 0.6, 30); assert(quick > 1.2 && quick < 10, 'about the bible\'s 5 to 10 seconds, was ' + quick); assert.equal(go(0, 0, 30), Infinity, 'it does not solve itself');
  const a = R.newAlign(); a.x = R.RELAY.x + 0.28; a.y = R.RELAY.y; a.t = 40; let n = 0; while (!R.alignStep(a, 0, 0, 1 / 60) && n++ < 900); assert(n < 900, 'after a while, near is near enough');
});
t('the wrist speaks only about rooms it has seen', () => {
  const s = future('NONE'); assert(K.knows(s, 'atrium')); assert(!K.knows(s, 'archive')); assert(K.learn(s, 'archive')); assert(!K.learn(s, 'archive')); assert(K.knows(s, 'archive')); assert.equal(K.room(s, 'archive', 'structure')[0], 'hazard');
  assert.deepEqual(R.newState().known, ['atrium'], 'one run does not leak into the next'); assert(K.knows(R.newState(), 'core'), 'the Founder knows his own building'); assert(!K.tasks(s).some(x => x.title === 'ATRIUM LIGHT'), 'not before it is found');
});
t('READY on the wrist means it will work, for every mix of parts', () => {
  for (const polymer of [0, 1, 3]) for (const electronics of [0, 1]) for (const charge of [0, 14.9, 15, 25, 30, 100]) for (const blueprint of [false, true]) for (const metal of [0, 2]) {
    const mk = () => Object.assign(future('WP'), { polymer, electronics, blueprint, metal, lampSeen: true, battery: { charge, at: 'pack' } }); let s = mk(); const lamp = K.met(K.needs.lamp(s)); assert.equal(K.tasks(s).find(x => x.title === 'ATRIUM LIGHT').state, lamp ? 'ready' : 'missing'); assert.equal(R.lightAtrium(s).ok, lamp);
    s = mk(); s.battery.at = 'printer'; const pr = K.met(K.needs.print(s)); assert.equal(R.print(s).ok, pr);
    s = mk(); s.adapter = 'fitted'; s.battery.at = 'core'; const co = K.met(K.needs.core(s)); assert.equal(R.lightCore(s).ok, co); }
});
t('every room, layer and state has words, in both centuries', () => {
  for (const s of [R.newState(), staged(), future('WP'), future('AR'), future('NONE')]) for (const l of K.LAYERS) for (const id of ['atrium', 'reception', 'archive', 'staff', 'inspection', 'yard', 'terrace', 'workshop', 'receiving', 'daylight', 'core', 'east', 'west', 'ledge', 'stairA', 'stairB', 'lift']) { const [st, w] = K.room(s, id, l); assert(st in K.MARK && w, id + ' ' + l); }
  for (const s of [R.newState(), staged(), future('NONE')]) for (const x of K.tasks(s)) assert(x.title && x.line && x.state in K.MARK, JSON.stringify(x));
});
t('the pack\'s own defaults', () => { const r = R.RULES; assert.deepEqual([r.printSeconds, r.commitHold, r.hintCooldown], [4, 0.35, 15]); });
t('the way in: nothing on it can be lost, and nothing below needs it', () => {
  const s = future('WP'); s.arrived = false; assert.equal(R.objective(s).id, 'coast'); assert(!R.launch(s).ok, 'no drone yet'); assert(R.takeDrone(s).ok); assert(!R.takeDrone(s).ok); assert(R.launch(s).ok); assert(R.launch(s).ok); assert(!R.launch(s).ok, 'flat'); assert(R.takeDrone(s).charged); assert(R.launch(s).ok);
  assert(R.mark(s, 'pool')); assert(!R.mark(s, 'pool')); assert.deepEqual(R.restore(R.serialise(s)), s); s.arrived = true; assert.notEqual(R.objective(s).id, 'coast');
});
t('the cable always warns before it bites, and an isolator ends it', () => {
  let was = 'quiet', lives = 0; for (let i = 0; i < 6000; i++) { const p = R.pulse(i / 60); if (p === 'live' && was !== 'live') { assert.equal(was, 'warn'); lives++; } was = p; } assert(lives > 10);
  assert(R.RULES.pulse.warn >= 0.8 && R.RULES.pulse.quiet + R.RULES.pulse.warn > 5.8 / 3.5 + 1, 'time to walk across, with a second over'); const s = future('AR'); assert(R.poolLive(s, 3.5)); assert(R.isolate(s).ok); assert(!R.isolate(s).ok); for (let i = 0; i < 600; i++) assert(!R.poolLive(s, i / 60));
});
t('a save from before the coast opens where it was', () => { const s = future('AR'); const o = JSON.parse(R.serialise(s)); delete o.arrived; delete o.drone; const r = R.restore(JSON.stringify(o)); assert(r.arrived); assert(r.drone); });
t('aboard: one battery, one print, three cases, and no way to leave short', () => {
  const s = future('AR'); s.ship = R.newState().ship; s.arrived = false; const at = id => assert.equal(R.objective(s).id, id); at('wake'); assert(R.wake(s).ok); assert(!R.wake(s).ok); at('sbattery');
  assert(!R.shipPrint(s).ok, 'no power'); assert(!R.takeFitting(s).ok); assert(!R.fitHatch(s).ok); assert(!R.stow(s, 'drone').ok, 'hatch shut'); assert(!R.board(s).ok); assert(R.shipBattery(s).ok); at('sprint'); assert(R.shipBattery(s).docked); assert(!R.shipBattery(s).ok);
  assert(R.shipPrint(s).ok); assert(!R.shipPrint(s).ok, 'one is enough'); assert.deepEqual(R.restore(R.serialise(s)), s, 'a reload cannot lose the part'); assert(R.takeFitting(s).ok); at('shatch'); assert(R.fitHatch(s).ok); at('smessage'); s.ship.heard = true; at('scargo');
  assert(R.stow(s, 'drone').ok); assert(!R.stow(s, 'drone').ok); assert(!R.stow(s, 'kettle').ok); assert(!R.board(s).ok); assert(R.stow(s, 'power').ok); assert.equal(R.stow(s, 'solar').left, 0); at('sboard'); assert(R.board(s).ok); const was = R.serialise(s.battery);
  R.landed(s); at('coast'); assert.equal(R.serialise(s.battery), was, 'nothing aboard costs anything on the ground'); assert(!R.newState().ship.cargo.length, 'one run does not leak into the next');
});
t('the wrist has words for every moment aboard, and names nobody', () => { const s = future('WP'); s.ship = R.newState().ship; s.arrived = false; for (const f of [() => 0, () => R.wake(s), () => R.shipBattery(s), () => R.shipBattery(s), () => R.shipPrint(s), () => R.takeFitting(s), () => R.fitHatch(s), () => { s.ship.heard = true; }, () => R.CARGO.map(c => R.stow(s, c))]) { f(); for (const x of K.tasks(s)) assert(x.title && x.line && x.state in K.MARK); for (const l of K.LAYERS) for (const id of ['wake', 'passage', 'maint', 'capsule']) assert(K.room(s, id, l)[1]); assert(!/inheritor|daughter|adam/i.test(JSON.stringify([K.tasks(s), R.objective(s)]))); } });
t('a save from before the ship opens on the ground', () => { const o = JSON.parse(R.serialise(future('WP'))); delete o.ship; o.arrived = false; const r = R.restore(JSON.stringify(o)); assert(r.ship.done); assert.equal(R.objective(r).id, 'coast'); });
console.log(`rules: ${n} checks passed`);
