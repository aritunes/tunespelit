// Everything flat: subtitles, prompt, objective, map, menus. Quiet by design (§26).
import { ROOMS, SHAFTS, LIFT, DOORS, LEDGE } from './layout.js';
import * as CO from './coast.js';
import * as SH from './ship.js';
import { diagnostics, LAYERS, MARK, WORD, room as roomState, knows, tasks, met } from './wrist.js';
import { FONT } from './textures.js';
const $ = id => document.getElementById(id);
export function makeUI(opts, audio) {
  const U = { el: $, queue: [], line: null, t: 0, objT: 0, batT: 0, prepT: 0 };
  const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  U.say = (who, text, dur, done) => U.queue.push({ who, text, done, dur: dur || 1.5 + text.length * 0.052 });
  U.clearLines = () => { U.queue.length = 0; U.line = null; $('sub').classList.remove('on'); };
  U.busy = () => !!U.line || U.queue.length > 0;
  U.toast = t => { set('toast', t); $('toast').classList.add('on'); U.tt = 3.6; };
  U.prompt = (label, key, hold, need) => { const e = $('prompt'), q = $('preq'), ok = need && met(need); q.className = need ? (ok ? 'ready' : 'missing') : ''; if (need) html('preq', `<b>${ok ? '✓ READY' : '+ NEEDS'}</b>${parts(need)}`); if (!label) { e.classList.remove('on'); return; } set('pkey', key); set('plabel', label); e.classList.add('on'); e.classList.toggle('no', !!hold?.no); $('pbar').style.transform = `scaleX(${hold?.k || 0})`; $('touchUse').textContent = label; };
  U.way = (a, t) => { const e = $('way'); e.classList.toggle('on', !!t); if (!t) return; set('wayt', t); const on = a != null; $('wayc').style.opacity = on ? 1 : 0; if (on) { $('wayc').style.transform = `rotate(${(a * 57.2958).toFixed(1)}deg) translateY(calc(-1 * min(17vh, 118px)))`; e.classList.toggle('there', Math.abs(a) < 0.2); } };
  U.coach = (keys, t, ok, up) => { const e = $('coach'); if (keys) e.classList.toggle('up', !!up); e.classList.toggle('on', !!keys); e.classList.toggle('ok', !!ok); if (!keys) return; html('coachk', keys.map(k => `<kbd>${esc(k)}</kbd>`).join('')); set('coacht', t); };
  // something to read, held up beside the thing it is written on
  U.page = (p, key) => { $('page').classList.toggle('on', !!p); document.body.classList.toggle('reading', !!p); if (!p) return; html('page', `<h4>${esc(p.head)}</h4><dl>${p.rows.map(([a, b, c]) => `<dt>${esc(a)}</dt><dd class="${c || ''}">${esc(b)}</dd>`).join('')}</dl><h5>${esc(p.sub)}</h5><ol>${p.list.map(l => `<li>${esc(l)}</li>`).join('')}</ol><p><kbd>${esc(key)}</kbd>Close</p>`); }; U.pageOn = () => $('page').classList.contains('on');
  U.near = v => $('dot').classList.toggle('near', v);
  // v1.2 'normal view stays clean': the goal says itself once, then gets out of the way
  U.wake = (k, t = 6) => { U[k] = Math.max(U[k], t); };
  U.objective = (text, list) => { if (text && $('obj').textContent !== text) U.wake('objT', 8); set('obj', text || ''); const h = list.map(([t, d]) => `<li class="${d ? 'done' : ''}">${d ? '✓' : '·'} ${t}</li>`).join(''); if ($('list').innerHTML !== h) { $('list').innerHTML = h; if (h) U.wake('objT', 5); } };
  U.meter = (s, show) => { $('bat').hidden = !show; if (!show) return; const e=s.hydro?.evening;
    if(e){
      const label=e.torch?'TORCH ON':'TORCH OFF';
      if(U.lastTorch!==label){U.lastTorch=label;U.wake('batT',5)}
      $('bfill').style.width=e.fieldWh/2+'%';
      set('bnum',Math.round(e.fieldWh)+' Wh');set('bwhere',label);return;
    }
    const c = s.battery.charge, k = Math.floor(c) + s.battery.at; if (k !== U.bk) { U.bk = k; U.wake('batT', 5); } $('bfill').style.width = c + '%'; set('bnum', `${Math.floor(c)}`); set('bwhere', { pack: 'BATTERY', solar: 'BATTERY · CHARGING', printer: 'BATTERY · IN PRINTER', core: 'BATTERY · AT CORE', atrium: 'BATTERY' }[s.battery.at]); };
  U.prep = (s, show) => { $('prep').hidden = !show; if (show) { if (s.prep !== U.pk) { U.pk = s.prep; U.wake('prepT', 6); } set('prepn', `PREPARATION ${s.prep}/3`); } };
  U.fade = (v, t = 0.8) => { const e = $('fade'); e.style.transition = `opacity ${t}s`; e.style.opacity = v; };
  U.card = (a, b) => { set('carda', a); set('cardb', b || ''); $('card').classList.toggle('on', !!a); };
  U.show = id => { for (const e of document.querySelectorAll('.menu')) e.hidden = e.id !== id; document.body.classList.toggle('inmenu', !!id); if (id) $(id).querySelector('button:not([disabled])')?.focus({ preventScroll: true }); };
  U.menu = () => [...document.querySelectorAll('.menu')].find(e => !e.hidden)?.id;
  U.nav = a => { const m = [...document.querySelectorAll('.menu')].find(e => !e.hidden); if (!m) return; const b = [...m.querySelectorAll('button:not([disabled]),input')].filter(e => e.getClientRects().length), i = b.indexOf(document.activeElement); if (a === 'ok') (i < 0 ? b[0] : b[i])?.click(); else if (a === 'back') m.querySelector('[data-back]')?.click(); else b[i < 0 ? (a > 0 ? 0 : b.length - 1) : (i + a + b.length) % b.length]?.focus(); };
  U.update = dt => { for (const [k, id] of [['objT', 'top'], ['batT', 'bat'], ['prepT', 'prep']]) { U[k] = Math.max(0, U[k] - dt); $(id).classList.toggle('on', U[k] > 0 || U.wristOn() || (opts.hud && k !== 'prepT')); } if (U.tt > 0 && (U.tt -= dt) <= 0) $('toast').classList.remove('on');
    U.queue = U.queue.filter(l => !l.done?.()); if (U.line) { if (U.line.done?.() && U.t > 0.5 && U.line.dur - U.t > 0.9) U.t = 0.5; U.t -= dt; if (U.t <= 0) U.line = null; } if (!U.line) { U.line = U.queue.shift() || null; if (U.line) { U.t = U.line.dur; set('who', U.line.who); set('text', U.line.text); $('sub').classList.add('on'); } else $('sub').classList.remove('on'); } };
  // ---- the wrist computer (v1.2): surviving plan, three layers, what a repair needs
  const HUE = { hazard: '#ff8672', missing: '#f2b750', ready: '#93f0ab', done: '#8fe0c8', plain: '#8fb0ba' }, esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), html = (id, h) => { const e = $(id); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
  const parts = p => p.map(([n, a, b]) => `<i class="${a >= b ? 'ok' : 'lack'}">${n} ${a >= b && b === 1 ? '✓' : `${a}/${b}`}</i>`).join('');
  U.layer = 0; U.setLayer = i => { U.layer = (i + LAYERS.length) % LAYERS.length; for (const b of $('layers').children) b.setAttribute('aria-pressed', +b.dataset.l === U.layer); };
  U.wrist = v => { const m = $('map'), on = v ?? !U.wristOn(); m.hidden = false; m.classList.toggle('on', on); document.body.classList.toggle('wrist', on); audio.play(on ? 'wristUp' : 'wristDown'); }; U.wristOn = () => $('map').classList.contains('on');
  const level = z => z > -7.5 ? 'L1' : z > -22.5 ? 'B1' : 'B2', EXTRA = { ledge: { name: 'SERVICE LEDGE', lv: 'L1', b: [14.2, 27.9, 14, 20.9] }, lift: { name: 'LIFT', lv: '*', b: LIFT.b } }; for (const [k, q] of Object.entries(SHAFTS)) EXTRA[k] = { name: q.name, lv: '*', b: q.b };
  const PLACE = { ...ROOMS, ...EXTRA };
  U.map = (p, zone, s, goal) => { const c = $('mapc'), g = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const lv = level(p.z), layer = LAYERS[U.layer], onC = CO.isCoast(zone), shp = SH.aboard(p), sc = shp ? Math.min(w / 17, h / 22) : onC ? Math.min(w / 70, h / 122) : Math.min(w / 53, h / 26.5), X = x => w / 2 + (x - (shp ? SH.ORIGIN[0] + 7.5 : onC ? 18 : 2.5)) * sc, Y = y => h / 2 - (y - (shp ? SH.ORIGIN[1] + 10 : onC ? -32 : 11.5)) * sc, list = [];
    const boxes = shp ? Object.entries(SH.ROOMS).map(([id, r]) => [id, { ...r, b: r.b.map((v, i) => v + SH.ORIGIN[i >> 1]) }]) : Object.entries(PLACE).filter(([, r]) => r.lv === lv || r.lv === '*'), known = id => knows(s, id);
    const coastMap = () => { const R2 = (x, y, r) => { g.beginPath(); g.arc(X(x), Y(y), r * sc, 0, 7); };
      g.fillStyle = 'rgba(120,160,175,.13)'; g.strokeStyle = 'rgba(143,176,186,.5)'; g.lineWidth = 1.2; for (const [id, t] of [['atrium', 'FACILITY'], ['terrace', '']]) { const b = PLACE[id].b; g.fillRect(X(b[0]), Y(b[3]), (b[1] - b[0]) * sc, (b[3] - b[2]) * sc); g.strokeRect(X(b[0]), Y(b[3]), (b[1] - b[0]) * sc, (b[3] - b[2]) * sc); if (t) lab(b, t, '#d7e4e6', ''); }
      g.lineCap = g.lineJoin = 'round'; for (const [lw, col] of [[CO.HALF * 2 * sc + 2, 'rgba(143,176,186,.55)'], [CO.HALF * 2 * sc, '#1c2b30']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); CO.TRAIL.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); } g.lineCap = 'butt';
      g.font = `600 11px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; for (const [o, id, t] of [[CO.CLEARING, 'clearing', 'LANDER'], [CO.LOOKOUT, 'lookout', 'LOOKOUT']]) { if (!known(id)) continue; g.fillStyle = zone === id ? 'rgba(160,200,212,.3)' : '#1c2b30'; g.strokeStyle = 'rgba(143,176,186,.55)'; g.lineWidth = 1; R2(o.x, o.y, o.r); g.fill(); g.stroke(); g.fillStyle = '#d7e4e6'; g.fillText(t, X(o.x + o.r) + 6, Y(o.y)); const [q, d] = roomState(s, id, layer); list.push([t, q, d]); }
      if (known('coast')) { const [q, d] = roomState(s, 'coast', layer); list.push(['COAST PATH', q, d]); } if (known('pool')) { g.fillStyle = s.isolated ? HUE.done : HUE.hazard; R2(CO.POOL.x, CO.POOL.y, 2.4); g.fill(); g.fillText(s.isolated ? '✓ ISOLATED' : '! LIVE CABLE', X(CO.POOL.x + 4), Y(CO.POOL.y)); }
      for (const m of CO.MARKS) if (m[0] !== 'pool' && s.marks.includes(m[0])) { g.fillStyle = HUE.ready; g.beginPath(); g.arc(X(m[2][0]), Y(m[2][1]), 4, 0, 7); g.fill(); g.fillText(m[1].toUpperCase(), X(m[2][0]) + 9, Y(m[2][1])); } };
    const lab = (b, t, col, mark) => { const bw = (b[1] - b[0]) * sc, bh = (b[3] - b[2]) * sc, turn = bh > bw * 1.25; g.save(); g.translate(X((b[0] + b[1]) / 2), Y((b[2] + b[3]) / 2)); if (turn) g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; let fs = Math.max(10, Math.min(14, sc * 1.1)); g.font = `600 ${fs}px ${FONT}`; const full = (mark ? mark + ' ' : '') + t, m = g.measureText(full).width, room = (turn ? bh : bw) - 6; if (m > room) fs = Math.max(7, fs * room / m); g.font = `600 ${fs}px ${FONT}`; g.fillText(full, 0, 0); g.restore(); };
    const co = CO.isCoast(zone); if (co) coastMap(); else for (const [id, r] of boxes) { const x = X(r.b[0]) + 1, y = Y(r.b[3]) + 1, bw = (r.b[1] - r.b[0]) * sc - 2, bh = (r.b[3] - r.b[2]) * sc - 2; if (id === 'ledge') { if (!known('ledge') && !known('terrace')) continue; }
      if (!known(id)) { g.setLineDash([3, 4]); g.strokeStyle = 'rgba(143,176,186,.34)'; g.lineWidth = 1; g.strokeRect(x, y, bw, bh); g.setLineDash([]); lab(r.b, '?', 'rgba(143,176,186,.5)'); continue; }
      const [state, words] = roomState(s, id, layer), hue = HUE[state]; if (r.name !== 'WEST LINK' || id === 'west') list.push([r.name, state, words]);
      if (id === 'ledge') { g.fillStyle = 'rgba(143,176,186,.16)'; g.strokeStyle = hue; g.lineWidth = 1.2; for (const l of LEDGE) { g.fillRect(X(l[0]), Y(l[3]), (l[1] - l[0]) * sc, (l[3] - l[2]) * sc); g.strokeRect(X(l[0]), Y(l[3]), (l[1] - l[0]) * sc, (l[3] - l[2]) * sc); } g.fillStyle = hue; g.font = `700 13px ${FONT}`; g.textAlign = 'center'; g.fillText(MARK[state], X(24.2), Y(19.2)); continue; }
      g.fillStyle = zone === id ? 'rgba(160,200,212,.26)' : 'rgba(120,160,175,.13)'; g.fillRect(x, y, bw, bh); if (state === 'hazard') { g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); g.strokeStyle = 'rgba(255,134,114,.2)'; g.lineWidth = 3; for (let q = -bh; q < bw; q += 10) { g.beginPath(); g.moveTo(x + q, y + bh); g.lineTo(x + q + bh, y); g.stroke(); } g.restore(); }
      g.strokeStyle = hue; g.globalAlpha = state === 'plain' ? 0.55 : 1; g.lineWidth = state === 'plain' ? 1.2 : 2; g.strokeRect(x, y, bw, bh); g.globalAlpha = 1; lab(r.b, r.name, state === 'plain' ? '#d7e4e6' : hue, state === 'plain' ? '' : MARK[state]); }
    if (!co && !shp) for (const d of DOORS) if (d.lv === lv && d.sides.some(known)) { g.fillStyle = d.tag === 'freight' ? '#c99b5c' : '#eef4f2'; g.fillRect(...(d.axis === 'x' ? [X(d.at) - 2, Y(d.c + d.w / 2), 4, d.w * sc] : [X(d.c - d.w / 2), Y(d.at) - 2, d.w * sc, 4])); }
    const at = goal && Object.entries(PLACE).find(([, r]) => (r.lv === '*' || r.lv === level(goal[2])) && goal[0] >= r.b[0] && goal[0] <= r.b[1] && goal[1] >= r.b[2] && goal[1] <= r.b[3])?.[0], sure = goal && (co || !at || known(at));
    if (sure && (co || level(goal[2]) === lv)) { g.strokeStyle = '#ffb25a'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(goal[0]), Y(goal[1]), 9, 0, 7); g.stroke(); }
    g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(-p.yaw); g.fillStyle = '#ff8a4a'; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 6.5); g.lineTo(-3.5, 0); g.lineTo(-7, -6.5); g.closePath(); g.fill(); g.restore();
    set('mapt', s.era === 2060 ? 'WRIST / CAMPUS SYSTEMS' : shp ? 'WRIST / SHIP DIAGNOSTICS' : 'WRIST / FACILITY DIAGNOSTICS'); set('maplv', shp ? 'LOCAL SECTION' : co ? 'COAST PATH' : `LEVEL ${lv}${sure && level(goal[2]) !== lv ? `, go to ${level(goal[2])}` : ''}`);
    set('mapn', s.hydro ? $('obj').textContent : shp ? 'Only this section answers.' : co ? 'Drawn as you walk. Drone marks appear here.' : diagnostics(s, layer));
    html('mrooms', list.map(([n, st, t]) => `<li class="${st}"><b>${st === 'plain' ? '·' : MARK[st]}</b>${esc(n)}<span>${esc(t)}</span></li>`).join(''));
    html('mtasks', tasks(s).map(t => `<li class="${t.state}"><h4><em>${t.kind === 'main' ? 'MAIN' : 'OPTIONAL'}</em> ${esc(t.title)}</h4><p>${t.word || WORD[t.state] ? `<b>${MARK[t.state]} ${t.word || WORD[t.state]}</b> ` : ''}${esc(t.line)}</p>${t.parts ? `<div class="parts">${parts(t.parts)}</div>` : ''}</li>`).join('')); };

  // ---- the relay scope: a glow to steer for, a waveform that comes clean
  U.scope = a => { const e = $('scope'); e.classList.toggle('on', !!a); if (!a) return; const c = $('scopec'), g = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const wave = h * 0.2, R = Math.min(w / 2, (h - wave) / 2) - 8, cx = w / 2, cy = R + 8, X = v => cx + v * R * 0.92, Y = v => cy - v * R * 0.92, lk = a.lock / 1.2; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#0b1518'; g.fill(); g.clip();
    const gl = g.createRadialGradient(X(a.tx || 0), Y(a.ty || 0), 0, X(a.tx || 0), Y(a.ty || 0), R * 1.1); gl.addColorStop(0, `rgba(255,186,104,${0.3 + a.k * 0.35})`); gl.addColorStop(0.35, `rgba(214,120,90,${0.13 + a.k * 0.1})`); gl.addColorStop(1, 'rgba(60,40,90,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(159,214,203,.2)'; g.lineWidth = 1; for (const r of [0.33, 0.66, 0.98]) { g.beginPath(); g.arc(cx, cy, R * r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    const px = X(a.x), py = Y(a.y); g.strokeStyle = lk > 0.02 ? '#93f0ab' : '#f1ece2'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 15, 0, 7); g.moveTo(px - 24, py); g.lineTo(px - 9, py); g.moveTo(px + 9, py); g.lineTo(px + 24, py); g.moveTo(px, py - 24); g.lineTo(px, py - 9); g.moveTo(px, py + 9); g.lineTo(px, py + 24); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(px, py, 21, -Math.PI / 2, -Math.PI / 2 + lk * Math.PI * 2); g.stroke(); g.restore(); g.strokeStyle = 'rgba(159,214,203,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    g.strokeStyle = lk > 0.02 ? '#93f0ab' : '#ffcf92'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 120; i++) { const x = i / 120, y = Math.sin(x * 34 + a.t * 9) * a.k + (Math.sin(i * 12.9 + a.t * 61) * 0.6 + Math.sin(i * 7.7 - a.t * 47) * 0.5) * (1 - a.k) * 0.8; g[i ? 'lineTo' : 'moveTo'](w * (0.06 + 0.88 * x), h - wave / 2 - y * wave * 0.4); } g.stroke(); set('scopet', lk > 0.02 ? 'Carrier found. Hold still.' : `Carrier ${Math.round(a.k * 100)}%`); };
  U.setLayer(0); for (const b of $('layers').children) b.onclick = () => { U.setLayer(+b.dataset.l); audio.play('tick'); };
  return U;
}
