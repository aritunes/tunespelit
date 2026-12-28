// Teaches one control at a time, at the moment it is useful, and never twice. You learn it by doing it: the card ticks itself off.
// Nothing waits for a lesson and nothing is locked behind one.
const LESSONS = [
  { id: 'look', t: 'Look around', k: { keys: ['Mouse'], pad: ['Right stick'], touch: ['Right thumb'] }, when: c => c.free > 0.6, done: c => c.turned > 1.1 },
  { id: 'walk', t: 'Walk', k: { keys: ['W', 'A', 'S', 'D'], pad: ['Left stick'], touch: ['Left thumb'] }, when: c => c.free > 0.6, done: c => c.walked > 2.2 },
  { id: 'use', up: true, t: 'Aim the dot at something, then press', k: { keys: ['E'], pad: ['A'], touch: ['Tap'] }, when: c => c.focus && c.free > 1, done: c => c.used > 0, max: 14 },
  { id: 'hold', up: true, t: 'Some things take a moment. Hold until the line fills', k: { keys: ['E'], pad: ['A'], touch: ['Hold'] }, when: c => c.hold, done: c => c.heldDone, max: 12 },
  { id: 'cart', up: true, t: 'Walk to push. Use again to let go', k: { keys: ['W', 'A', 'S', 'D'], pad: ['Left stick'], touch: ['Left thumb'] }, when: c => c.cart, done: c => c.pushed > 3, max: 14 },
  { id: 'zoom', t: 'Look closer', k: { keys: ['Right mouse'], pad: ['LT'] }, when: c => c.view, done: c => c.zoomed > 0.5, max: 9 },
  { id: 'wrist', t: 'Your wrist computer: the plan, and what is left to do', k: { keys: ['M'], pad: ['View'], touch: ['Wrist'] }, when: c => c.task && !c.busy && !c.focus && !c.talk, done: c => c.wrist, max: 12 },
  { id: 'run', t: 'Go faster', k: { keys: ['Shift'], pad: ['RB'], touch: ['Push further'] }, when: c => c.stride > 6 && !c.busy, done: c => c.ran > 0.8, max: 8 },
  { id: 'lamp', t: 'Head lamp', k: { keys: ['F'], pad: ['Y'] }, when: c => c.dark && !c.busy, done: c => c.lamp, max: 7 },
  { id: 'hint', t: 'Not sure where to go? Ask for a hint', k: { keys: ['H'], pad: ['X'], touch: ['II'] }, when: c => c.goalT > 40 && !c.busy, done: c => c.hinted, max: 10 },
];
export function makeCoach({ opts, save, ui, input }) {
  let now = null, t = 0, rest = 0, ok = 0; const C = { free: 0, turned: 0, walked: 0, used: 0, stride: 0, ran: 0, pushed: 0, zoomed: 0 };
  const known = id => opts.learned.includes(id), learn = id => { if (!known(id)) { opts.learned = [...opts.learned, id]; save(); } };
  return { C, LESSONS, get now() { return now?.id; }, reset() { opts.learned = []; for (const k in C) C[k] = 0; now = null; },
    hide() { if (now || ok) { now = null; ok = 0; ui.coach(null); } C.free = 0; },
    tick(dt, c) {
      Object.assign(C, c); C.free += dt; if (!opts.tips) { if (now) ui.coach(null); now = null; return; }
      for (const l of LESSONS) if (l !== now && !known(l.id) && l.done(C) && l.when(C)) learn(l.id); // worked it out alone
      if (ok > 0) { if ((ok -= dt) <= 0) { ui.coach(null); now = null; rest = 0.7; } return; } if (rest > 0) { rest -= dt; return; }
      if (now) { if (now.up || !C.focus) t += dt; if (now.done(C) && t > 0.5) { learn(now.id); ok = 0.9; ui.coach(now.k[input.device] || [], now.t, true, now.up); } else if (t > (now.max || 60)) { learn(now.id); ui.coach(null); now = null; rest = 2; } else if (!now.when({ ...C, talk: false }) && t > 2.5) { ui.coach(null); now = null; rest = 0.4; } else ui.coach(now.k[input.device] || [], now.t, false, now.up); return; }
      const n = LESSONS.find(l => !known(l.id) && l.k[input.device] && l.when(C)); if (n) { now = n; t = 0; if (n.id === 'use') C.used = 0; }
    } };
}
