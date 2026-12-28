// Runs inside the page. Walks with the real controller and presses the real button:
// it may read the building to find its way, but it never moves the player itself.
(() => { const K = window.__sky, P = K.player, S = P.S, I = K.input; const B = window.__bot = { log: [], steps: 0 };
  const st = () => K.G.state, note = t => B.log.push(`${(B.steps / 60).toFixed(0).padStart(4)}s  ${t}`);
  const tick = (n = 1) => { K.advance(n); B.steps += n; }; B.wait = s => tick(Math.round(s * 60)); I.bot = {};
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const doors = Object.values(K.W.doors);
  const clear = (x, y, z, r) => { if (y < 0 && S.land.edge(x, y) > -r) return false; for (const s of S.near(x, y, r + 0.05)) { if (!s.on || s.b[5] <= z + 0.33 || s.b[4] >= z + 1.8) continue; const cx = Math.max(s.b[0], Math.min(x, s.b[1])), cy = Math.max(s.b[2], Math.min(y, s.b[3])); if (Math.hypot(x - cx, y - cy) < r) return false; } return true; };
  // search on the real collision, doors that open by themselves counted as open
  B.path = (goal, r = 0.33, C = 0.2, cap = 260000) => {
    const shut = []; for (const d of doors) if (d.solid?.on && (d.mode === 'auto' || (d.mode === 'lift' && Math.abs(K.W.lift.z - d.z) < 0.05))) { d.solid.on = false; shut.push(d.solid); }
    const key = (i, j, z) => i + ',' + j + ',' + Math.round(z * 4), s0 = [Math.round(P.x / C), Math.round(P.y / C), P.z], Q = [s0], prev = new Map([[key(...s0), null]]); let end = null;
    for (let h = 0; h < Q.length && h < cap; h++) { const n = Q[h], [i, j, z] = n; if (goal(i * C, j * C, z)) { end = n; break; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = (i + a) * C, y = (j + b) * C, f = S.floor(x, y, z, 0.33, 0.12); if (f < z - 0.6) continue; const k = key(i + a, j + b, f); if (prev.has(k) || !clear(x, y, f, r)) continue; prev.set(k, n); Q.push([i + a, j + b, f]); } }
    for (const s of shut) s.on = true; if (!end) return null; const out = []; for (let n = end; n; n = prev.get(key(...n))) out.unshift([n[0] * C, n[1] * C, n[2]]); return out; };
  const turn = (yaw, pitch = 0, k = 0.12) => { const a = wrap(yaw - P.yaw), b = pitch - P.pitch; I.dx = -Math.max(-k, Math.min(k, a)); I.dy = -Math.max(-k, Math.min(k, b)); return Math.abs(a) + Math.abs(b); };
  B.walk = (goal, { r, run = true, look = true, until, name = '' } = {}) => { const p = B.path(goal, r); if (!p) throw Error(`no way to ${name} from ${[P.x, P.y, P.z].map(v => v.toFixed(1))} (${K.zone})`); let i = 0, stuck = 0, tries = 0;
    while (i < p.length) { if (until?.()) break; const q = p[i], dx = q[0] - P.x, dy = q[1] - P.y, d = Math.hypot(dx, dy); if (d < 0.16) { i++; stuck = 0; continue; } const L = p[Math.min(p.length - 1, i + 4)]; if (look) turn(Math.atan2(L[1] - P.y, L[0] - P.x), -0.05); const a = Math.atan2(dy, dx) - P.yaw; I.bot.f = Math.cos(a) * Math.min(1, d * 6); I.bot.r = -Math.sin(a) * Math.min(1, d * 6); I.bot.run = run && p.length - i > 8; tick();
      if (++stuck > 260) { if (++tries > 3) throw Error(`stuck on the way to ${name} at ${[P.x, P.y, P.z].map(v => v.toFixed(2))}`); return B.walk(goal, { r, run: false, look, until, name }); } }
    I.bot.f = I.bot.r = 0; tick(8); };
  B.to = (x, y, z, o = {}) => B.walk((a, b, c) => Math.hypot(a - x, b - y) < 0.24 && Math.abs(c - z) < 0.7, { name: `${x},${y},${z}`, ...o });
  B.aim = (p, n = 90) => { while (n-- > 0) { const dx = p[0] - P.x, dy = p[1] - P.y, dz = p[2] - P.eye; const e = turn(Math.atan2(dy, dx), Math.atan2(dz, Math.hypot(dx, dy))); tick(); if (e < 0.01) break; } };
  B.item = id => K.story.items.find(i => i.id === id); const pos = i => typeof i.p === 'function' ? i.p() : i.p;
  B.use = (id, { near = 0.86 } = {}) => { const it = B.item(id); if (!it.when()) throw Error(`${id} is not on offer (${K.R.objective(st()).id}, ${JSON.stringify(K.R.serialise(st())).slice(0, 300)})`); const p = pos(it);
    const ok = (x, y, z) => { const e = z + 1.7, d = Math.hypot(p[0] - x, p[1] - y, p[2] - e); return d < it.reach * near && Math.hypot(p[0] - x, p[1] - y) > 0.45 && !S.blocked([x, y, e], p, 0.62 + it.r * 0.5); };
    if (!ok(P.x, P.y, P.z)) B.walk(ok, { name: id }); B.aim(pos(it)); tick(2); const lab = document.getElementById('plabel').textContent, want = it.label(); if (!lab.startsWith(want)) throw Error(`aimed at ${id} ("${want}") but the prompt says "${lab}"`);
    note(want); const hd = typeof it.hold === 'function' ? it.hold() : it.hold; if (hd) { I.bot.hold = true; tick(Math.ceil(hd * 60) + 4); I.bot.hold = false; } else I.bot.press = true; tick(3); };
  // steer for the glow the way a hand would: quickly, then gently
  B.relay = () => { const t0 = B.steps; let n = 1800; while (K.story.align && n--) { const a = K.story.align, ex = (a.tx ?? 0) - a.x, ey = (a.ty ?? 0) - a.y, l = Math.hypot(ex, ey) || 1, v = Math.min(1, l * 3); I.bot.r = ex / l * v; I.bot.f = ey / l * v; tick(); } I.bot.f = I.bot.r = 0; note(`relay found in ${((B.steps - t0) / 60).toFixed(1)} s`); return (B.steps - t0) / 60; };
  B.note = note; B.say = () => document.getElementById('toast').textContent;
})();
