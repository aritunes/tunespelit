// What makes a body feel like one: weight on a landing, a lean, a stride that lengthens when you run, things that travel to your hand.
// Nothing here changes where you are or what you may do. Head movement off, or less shake, and it all goes still.
import * as THREE from 'three';

// how hard each sound is felt through a controller: strong motor, weak motor, milliseconds
const RUMBLE = { clunk: [0.45, 0.35, 90], take: [0, 0.30, 45], slab: [0.55, 0.3, 120], relay: [0.1, 0.35, 40], trip: [0.5, 0.6, 160], no: [0, 0.35, 60], jolt: [1, 1, 380], touch: [1, 0.6, 700], boom: [0.9, 0.4, 900], dead: [0.25, 0.3, 260], beam: [1, 0.5, 520], restore: [0.2, 0.4, 260], start: [0.35, 0.35, 200], branch: [0.1, 0.4, 200], land: [0.5, 0.2, 110], chime: [0, 0.22, 60] };
export function makeFeel({ opts, input, audio, player, camera, scene }) {
  const F = { phase: 0, run: 0, roll: 0, dip: 0, pitch: 0, x: 0, y: 0, fov: 0, k: 0 }; let v = 0, foot = 0, side = 1, was = 0; const fly = [];
  F.rumble = (s, w, ms) => { if (input.device !== 'pad' || !opts.rumble) return; const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); try { const r = g?.vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: s, weakMagnitude: w }); r?.catch?.(() => {}); } catch { /* no motors in this one */ } };
  const play = audio.play; audio.play = (n, ...a) => { play(n, ...a); if (RUMBLE[n]) F.rumble(...RUMBLE[n]); };
  // called once a step, after the player has moved. ground names what is underfoot.
  F.step = (dt, time, ground, strafe, running) => {
    const live = player.grounded ? Math.min(1, player.speed / 3.5) : 0, d = player.grounded ? Math.min(0.5, player.speed * dt) : 0; F.run += ((running && player.speed > 3.9 ? 1 : 0) - F.run) * Math.min(1, dt * 5); F.k += (live - F.k) * Math.min(1, dt * 9);
    F.phase += d * 2.15 * (1 - 0.17 * F.run); const n = Math.floor((F.phase * 2 + Math.PI / 2) / (Math.PI * 2)); if (n !== foot) { foot = n; side = -side; audio.play('step', ground, F.run, side); if(ground==='wet') F.splash?.(time,F.run,side); }
    if (player.impact > 1.6) { const h = Math.min(1, player.impact / 9); v -= 0.35 + h * 1.5; audio.play('step', ground, 1, 0); if(ground==='wet') F.splash?.(time,1,0); if (h > 0.35) audio.play('land', h); } player.impact = 0;
    for (let i = 0; i < 3; i++) { const q = dt / 3; v += (-F.dip * 190 - v * 19) * q; F.dip += v * q; }
    const on = opts.bob && !opts.calm ? 1 : 0, b = F.k * 0.022 * (1 + 0.45 * F.run) * (opts.bob ? 1 : 0), rest = (1 - F.k) * (opts.bob ? 1 : 0); // a chest that breathes, when you stand still
    F.y = Math.sin(F.phase * 2) * b * 0.8 + Math.sin(time * 1.35) * 0.0028 * rest + F.dip * on; F.x = Math.sin(F.phase) * b * 0.62 * on; F.pitch = (F.dip * 0.42 - Math.cos(F.phase * 2) * b * 0.055) * on;
    F.roll += ((-strafe * 0.0105 * F.k + Math.sin(F.phase) * b * 0.10) * on - F.roll) * Math.min(1, dt * 7); F.fov += ((F.run * 3.2) * on - F.fov) * Math.min(1, dt * 6);
    if (player.cart) { const s = Math.min(1, player.speed / 2.5); audio.bed('wheels', s * 0.5, 0.08); if ((was += d) > 1.2) { was = 0; audio.play('joint', s); F.rumble(0.12 * s, 0.22 * s, 50); } } else audio.bed('wheels', 0, 0.12);
  };
  // the thing you take comes to your hand; the thing you place goes from it
  const HAND = new THREE.Vector3(0.16, -0.30, -0.42), H = new THREE.Vector3(), E = m => m * m * (3 - 2 * m);
  F.take = o => { if (!o || !o.visible) return; o.updateWorldMatrix(true, true); const c = o.clone(true); c.matrixAutoUpdate = true; o.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.visible = true; c.traverse(q => { q.castShadow = false; q.frustumCulled = false; }); scene.add(c); fly.push({ o: c, t: 0, from: c.position.clone(), s: c.scale.clone(), own: true }); };
  F.put = (o, from) => { if (!o || !o.parent || opts.calm || fly.some(f => f.o === o)) return; o.parent.updateWorldMatrix(true, false); fly.push({ o, t: 0, to: o.position.clone(), s: o.scale.clone(), rise: from }); };
  // what is in your hand stays in sight, low on the left; drawn small and close, like the scanner, so it never goes through a wall
  let held = null; const K = 0.36, D0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Qi = new THREE.Quaternion(); let sx = 0, sy = 0, ly = 0, lp = 0;
  F.hold = (key, o, at, turn) => { if (held?.key === key) return; if (held) { camera.remove(held.g); held = null; } if (!key) return; const g = new THREE.Group(), c = o.clone(true); c.visible = true; c.traverse(q => { q.castShadow = false; q.frustumCulled = false; if (q !== c) q.visible = true; }); o.updateWorldMatrix(true, false); camera.updateMatrixWorld(); const w = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.matrixWorld.decompose(w, q, s); const from = camera.worldToLocal(w.clone()), near = from.length() < 3.2 && from.z < 0;
    c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.copy(s); g.add(c); camera.add(g); held = { key, g, t: near && !opts.calm ? 0 : 1, from, q0: camera.getWorldQuaternion(Qi).invert().multiply(q).clone(), at: new THREE.Vector3(...at), q1: new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')) }; };
  F.holding = () => held?.key;
  const heldTick = dt => { if (!held) return; const h = held, f = Math.min(1, dt * 9); sx += (Math.max(-0.05, Math.min(0.05, (player.yaw - ly) * 0.35)) - sx) * f; sy += (Math.max(-0.04, Math.min(0.04, (player.pitch - lp) * -0.35)) - sy) * f; ly = player.yaw; lp = player.pitch; h.t = Math.min(1, h.t + dt / 0.34); const k = E(h.t), nar = Math.min(1, camera.aspect / 1.25), b = F.k * 0.022 * (opts.bob ? 1 : 0);
    D0.set((h.at.x * (0.45 + 0.55 * nar) + sx + Math.sin(F.phase) * b * 0.35) * K, (h.at.y + sy - Math.abs(Math.cos(F.phase)) * b * 0.5) * K, h.at.z * K); h.g.position.lerpVectors(h.from, D0, k); h.g.quaternion.copy(Q0.copy(h.q0).slerp(h.q1, k)); h.g.scale.setScalar(1 + (K - 1) * k); h.g.visible = !player.cart; };
  F.settle = () => { F.hold(null); for (const f of fly.splice(0)) f.own ? scene.remove(f.o) : (f.o.position.copy(f.to), f.o.scale.copy(f.s)); };
  F.draw = dt => { heldTick(dt); for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt / (f.own ? 0.26 : 0.22); H.copy(HAND).applyMatrix4(camera.matrixWorld); if (f.own) { const k = E(Math.min(1, f.t)); f.o.position.lerpVectors(f.from, H, k); f.o.position.y += Math.sin(k * Math.PI) * 0.05; f.o.scale.copy(f.s).multiplyScalar(1 - 0.72 * k); if (f.t >= 1) { scene.remove(f.o); fly.splice(i, 1); } }
    else { const k = E(Math.min(1, f.t)); if (f.rise) H.copy(f.rise); else f.o.parent.worldToLocal(H); f.o.position.lerpVectors(H, f.to, k); f.o.scale.copy(f.s).multiplyScalar(f.rise ? 1 : 0.4 + 0.6 * k); if (f.t >= 1) { f.o.position.copy(f.to); f.o.scale.copy(f.s); fly.splice(i, 1); } } } };
  return F;
}
