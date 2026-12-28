// First-person body. Works in plan metres (x east, y north, z up) against plain boxes.
export const EYE = 1.7, RADIUS = 0.3, HEIGHT = 1.8, STEP = 0.33;

export class Solids {
  constructor(list) { this.list = list; this.cells = new Map(); this.moving = []; this.land = null; const C = 2;
    for (const s of list) { if (s.lift) { this.moving.push(s); continue; } const b = s.b; for (let i = Math.floor(b[0] / C); i <= Math.floor(b[1] / C); i++) for (let j = Math.floor(b[2] / C); j <= Math.floor(b[3] / C); j++) { const k = i * 4096 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(s); } } }
  near(x, y, r = 0.7) { const out = new Set(this.moving), C = 2; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++) for (const s of this.cells.get(i * 4096 + j) || []) out.add(s); return out; }
  // push a standing cylinder out of everything it overlaps
  resolve(p, r, step, h) { let hit = false; for (let n = 0; n < 4; n++) { let moved = false; for (const s of this.near(p.x, p.y, r + 0.1)) { if (!s.on) continue; const b = s.b; if (b[5] <= p.z + step || b[4] >= p.z + h) continue;
      const cx = Math.max(b[0], Math.min(p.x, b[1])), cy = Math.max(b[2], Math.min(p.y, b[3])), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d >= r) continue;
      if (d > 1e-6) { p.x = cx + dx / d * (r + 1e-4); p.y = cy + dy / d * (r + 1e-4); } else { const e = [p.x - b[0], b[1] - p.x, p.y - b[2], b[3] - p.y], m = Math.min(...e), i = e.indexOf(m); if (i === 0) p.x = b[0] - r; else if (i === 1) p.x = b[1] + r; else if (i === 2) p.y = b[2] - r; else p.y = b[3] + r; } moved = hit = true; } if (this.land && p.y < 0) moved = this.shore(p, r) || moved; if (!moved) break; } return hit; }
  // open ground: the path has an edge, with rocks and growth standing on it
  shore(p, r) { const E = this.land.edge, e = E(p.x, p.y); if (e <= -r || e > 3) return false; const h = 0.05, gx = E(p.x + h, p.y) - E(p.x - h, p.y), gy = E(p.x, p.y + h) - E(p.x, p.y - h), l = Math.hypot(gx, gy) || 1; p.x -= gx / l * (e + r + 1e-3); p.y -= gy / l * (e + r + 1e-3); return true; }
  floor(x, y, z, step, r = 0.2) { let top = -Infinity; for (const s of this.near(x, y, r)) { if (!s.on) continue; const b = s.b; if (b[5] > z + step || b[5] <= top) continue; if (x < b[0] - r || x > b[1] + r || y < b[2] - r || y > b[3] + r) continue; top = b[5]; } if (this.land && y < 0.2 && this.land.edge(x, y) < 0.4) { const h = this.land.height(x, y); if (h <= z + step && h > top) top = h; } return top; }
  // is there something solid between two points?
  blocked(a, b, ignore = 0.4) { return this.cast(a, b, ignore) < Infinity; }
  // how far along a..b (0 to 1) the first solid thing is
  cast(a, b, ignore = 0) { let near = Infinity; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); const end = Math.max(0, 1 - ignore / L); const seen = new Set(); for (let t = 0; t <= 1; t += 0.2) for (const s of this.near(a[0] + d[0] * t, a[1] + d[1] * t)) seen.add(s);
    for (const s of seen) { if (!s.on) continue; let lo = 0, hi = end, ok = true; for (let i = 0; i < 3; i++) { const q0 = s.b[i * 2], q1 = s.b[i * 2 + 1]; if (Math.abs(d[i]) < 1e-9) { if (a[i] < q0 || a[i] > q1) { ok = false; break; } continue; } let t0 = (q0 - a[i]) / d[i], t1 = (q1 - a[i]) / d[i]; if (t0 > t1) [t0, t1] = [t1, t0]; lo = Math.max(lo, t0); hi = Math.min(hi, t1); if (lo > hi) { ok = false; break; } } if (ok && hi > 0) near = Math.min(near, lo); } return near; }
}

export class Player {
  constructor(solids) { this.S = solids; this.x = 8; this.y = 7; this.z = 0; this.yaw = 0; this.pitch = 0; this.vx = this.vy = this.vz = 0; this.grounded = true; this.eye = EYE; this.bob = 0; this.walked = 0; this.speed = 0; this.slow = 1; this.cart = null; this.impact = 0; }
  place(x, y, z, yaw = this.yaw, pitch = 0) { Object.assign(this, { x, y, z, yaw, pitch, vx: 0, vy: 0, vz: 0, eye: z + EYE, grounded: true }); }
  update(dt, move, run) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), sp = (run ? 5.0 : 3.5) * this.slow;
    const wx = (c * move.f + s * move.r) * sp, wy = (s * move.f - c * move.r) * sp, k = 1 - Math.exp(-dt * (!this.grounded ? 2 : this.cart ? 4.5 : 11)); // a loaded cart takes a moment to get going, and to stop
    this.vx += (wx - this.vx) * k; this.vy += (wy - this.vy) * k;
    const ox = this.x, oy = this.y; this.x += this.vx * dt; this.y += this.vy * dt; this.S.resolve(this, RADIUS, STEP, HEIGHT);
    if (this.cart) this.push(dt);
    const g = this.S.floor(this.x, this.y, this.z, STEP);
    if (this.vz <= 0 && this.z - g < (this.grounded ? STEP + 0.03 : 0.02)) { this.z = g; this.vz = 0; this.grounded = true; }
    else { this.grounded = false; this.vz -= 14 * dt; this.z += this.vz * dt; if (this.z < g && this.vz < 0) { this.impact = -this.vz; this.z = g; this.vz = 0; this.grounded = true; } }
    const d = Math.hypot(this.x - ox, this.y - oy); if (this.grounded) this.walked += d; this.speed = d / dt;
    this.eye += (this.z + EYE - this.eye) * (1 - Math.exp(-dt * 13)); if (Math.abs(this.z + EYE - this.eye) > 1.2) this.eye = this.z + EYE;
  }
  // the cart rides ahead; whatever stops the cart stops you
  push(dt) {
    const c = this.cart, D = 1.32, tx = this.x + Math.cos(this.yaw) * D, ty = this.y + Math.sin(this.yaw) * D;
    const k = Math.min(1, dt * 14), n = Math.max(1, Math.ceil(Math.hypot(tx - c.x, ty - c.y) / 0.15)); const gx = (tx - c.x) * k / n, gy = (ty - c.y) * k / n;
    for (let i = 0; i < n; i++) { c.x += gx; c.y += gy; this.S.resolve(c, 0.56, 0.12, 1.2); }
    c.yaw += Math.atan2(Math.sin(this.yaw - c.yaw), Math.cos(this.yaw - c.yaw)) * Math.min(1, dt * 10);
    const f = this.S.floor(c.x, c.y, c.z, 0.2, 0.1); if (f > -Infinity) c.z = f;
    const bx = c.x - Math.cos(this.yaw) * D, by = c.y - Math.sin(this.yaw) * D, e = Math.hypot(bx - this.x, by - this.y);
    if (e > 0.12) { const q = (e - 0.12) / e; this.x += (bx - this.x) * q; this.y += (by - this.y) * q; this.S.resolve(this, RADIUS, STEP, HEIGHT); }
    if (Math.hypot(c.x - this.x, c.y - this.y) > 2.3) this.cart = null;
  }
}
