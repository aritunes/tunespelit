// Mouse + keys, gamepad and touch, all feeding one struct. Nothing downstream knows which.
export function makeInput(canvas, opts) {
  const keys = new Set(), I = { f: 0, r: 0, dx: 0, dy: 0, run: false, zoom: false, use: false, usePressed: false, taps: new Set(), device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', locked: false, active: false, bot: null };
  const tap = n => I.taps.add(n);
  addEventListener('keydown', e => { if (e.code === 'Tab' && I.active) e.preventDefault(); if (e.repeat) return; keys.add(e.code); I.device = 'keys'; if (!I.active) { if (e.code === 'Escape') tap('pause'); return; }
    if (e.code === 'KeyE' || e.code === 'Enter') I.usePressed = true; if (e.code === 'KeyF') tap('lamp'); if (e.code === 'Tab' || e.code === 'KeyM') tap('map'); if (e.code === 'KeyH') tap('hint'); if (e.code === 'Escape' || e.code === 'KeyP') tap('pause'); if (e.code === 'KeyG') tap('drop'); if (/^Digit[123]$/.test(e.code)) tap('layer' + (e.code[5] - 1)); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouse[0] = mouse[2] = false; });
  const mouse = {};
  canvas.addEventListener('mousedown', e => { if (!I.active) return; if (!I.locked && document.pointerLockElement !== canvas) { I.lock(); return; } mouse[e.button] = true; if (e.button === 0 && !I.aim) I.usePressed = true; });
  addEventListener('mouseup', e => { mouse[e.button] = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (!I.active) return; if (document.pointerLockElement !== canvas && !(e.buttons & 1)) return; if (Math.hypot(e.movementX, e.movementY) > 420) return; I.device = 'keys'; const k = 0.0021 * opts.sens; I.dx += e.movementX * k; I.dy += e.movementY * k * (opts.invert ? -1 : 1); });
  I.lock = () => { if (I.device === 'touch' || I.device === 'pad') return; try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* drag-look still works */ } };
  document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === canvas; if (was && !I.locked && I.active) tap('pause'); });
  addEventListener('touchstart', () => { I.device = 'touch'; }, { capture: true, passive: true }); // before any click a tap makes, so a phone never asks for pointer lock
  // touch: left thumb walks, right thumb looks, a tap uses
  const T = I.touch = { move: null, look: null }; const pt = (e, f) => { for (const t of e.changedTouches) f(t); };
  canvas.addEventListener('touchstart', e => { if (!I.active) return; e.preventDefault(); I.device = 'touch'; pt(e, t => { const left = t.clientX < innerWidth * 0.45; if (left && !T.move) T.move = { id: t.identifier, x: t.clientX, y: t.clientY, cx: t.clientX, cy: t.clientY }; else if (!T.look) T.look = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now(), far: 0 }; }); }, { passive: false });
  canvas.addEventListener('touchmove', e => { e.preventDefault(); pt(e, t => { if (T.move?.id === t.identifier) { T.move.cx = t.clientX; T.move.cy = t.clientY; } if (T.look?.id === t.identifier) { const dx = t.clientX - T.look.x, dy = t.clientY - T.look.y; I.dx += dx * 0.0052 * opts.sens; I.dy += dy * 0.0046 * opts.sens * (opts.invert ? -1 : 1); T.look.far += Math.hypot(dx, dy); T.look.x = t.clientX; T.look.y = t.clientY; } }); }, { passive: false });
  const end = e => pt(e, t => { if (T.move?.id === t.identifier) T.move = null; if (T.look?.id === t.identifier) { if (T.look.far < 12 && performance.now() - T.look.t < 260 && !I.aim) I.usePressed = true; T.look = null; } }); addEventListener('touchend', end); addEventListener('touchcancel', end);
  const use = document.getElementById('touchUse'); use.addEventListener('touchstart', e => { e.preventDefault(); T.use = true; I.usePressed = true; }, { passive: false }); use.addEventListener('touchend', e => { e.preventDefault(); T.use = false; });
  const was = {}; let nav = 0, far = 0, go = false; // far: the stick has been hard over for a while; go: a press of the left stick runs until you stop
  I.poll = dt => {
    const has = (...c) => c.some(k => keys.has(k)); let f = 0, r = 0;
    if (I.active) { f = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'); r = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'); }
    let run = has('ShiftLeft', 'ShiftRight'), zoom = !!mouse[2] || has('KeyZ'), hold = has('KeyE', 'Enter') || (I.locked && !!mouse[0]);
    if (T.move) { const dx = (T.move.cx - T.move.x) / 56, dy = (T.move.cy - T.move.y) / 56, l = Math.max(1, Math.hypot(dx, dy)); r = dx / l; f = -dy / l; run = Math.hypot(dx, dy) > 1.5; } if (T.use) hold = true;
    const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); I.menu = null;
    if (g) { const dead = (x, y, d) => { const l = Math.hypot(x, y); if (l < d) return [0, 0]; const k = Math.min(1, (l - d) / (0.96 - d)) / l; return [x * k, y * k]; }, b = i => !!g.buttons[i]?.pressed, edge = i => { const p = b(i), e = p && !was[i]; was[i] = p; return e; };
      const [lx, ly] = dead(g.axes[0] || 0, g.axes[1] || 0, 0.16), [rx, ry] = dead(g.axes[2] || 0, g.axes[3] || 0, 0.13), rl = Math.hypot(rx, ry); if (lx || ly || rx || ry || g.buttons.some(q => q.pressed)) I.device = 'pad';
      const E = Object.fromEntries([0, 1, 2, 3, 8, 9, 10, 12, 13, 14, 15].map(i => [i, edge(i)]));
      if (I.active) { if (lx || ly) { r = lx; f = -ly; } far = rl > 0.94 ? Math.min(1, far + dt / 0.45) : 0; const pace = rl ** 0.9 * (1 + far * 0.55) * (I.over ? 0.62 : 1) * opts.sens * dt; I.dx += rx * 3.0 * pace; I.dy += ry * 2.1 * pace * (opts.invert ? -1 : 1); if (E[10]) go = !go; if (Math.hypot(lx, ly) < 0.3) go = false; run ||= go || b(5); zoom ||= b(6); hold ||= b(0); if (E[0]) I.usePressed = true; if (E[1]) tap('drop'); if (E[2]) tap('hint'); if (E[3]) tap('lamp'); if (E[8]) tap('map'); if (E[14]) tap('layer-'); if (E[15]) tap('layer+'); if (E[9]) tap('pause'); }
      else { nav -= dt; const y = b(12) || ly < -0.5 ? -1 : b(13) || ly > 0.5 ? 1 : 0; if (!y) nav = 0; else if (nav <= 0) { I.menu = y; nav = 0.22; } if (E[0]) I.menu = 'ok'; if (E[1] || E[9]) I.menu = 'back'; } }
    const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
    if (I.bot) { const b = I.bot; f = b.f || 0; r = b.r || 0; run = !!b.run; hold = !!b.hold; zoom = !!b.zoom; if (b.press) { I.usePressed = true; b.press = false; } }
    Object.assign(I, { f, r, run, zoom, use: hold });
  };
  I.flush = () => { I.dx = I.dy = 0; I.usePressed = false; I.taps.clear(); };
  return I;
}
