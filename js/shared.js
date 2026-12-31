/* One world for everybody in the same game: traffic, knocked-down things, passers-by.
   There is no server simulation. The player who has been here longest runs the traffic and keeps the list of broken things;
   the others run the same traffic and are nudged towards it. Passers-by follow the longest-present walker nearby.
   Whoever knocks something over tells the rest at once. If the leading player goes quiet, the next one takes over. */
const { abs, min, max, hypot, floor, round, sin, cos, atan2 } = Math;
const LAMP = 20000, r1 = v => round(v * 10) / 10, r2 = v => round(v * 100) / 100, wrap = a => atan2(sin(a), cos(a));
const nums = (s, most) => typeof s === 'string' ? s.slice(0, 900).split(';').slice(0, most).map(q => q.split(',').map(Number)).filter(a => a.length && a.every(Number.isFinite)) : [];
const okPos = (x, z) => abs(x) < 4000 && abs(z) < 2000, near0 = (q, x, z) => Number.isFinite(x) && Number.isFinite(z) && (q.bike ? abs(x) < 4000 && abs(z) < 3000 : hypot(x - q.home[0], z - q.home[1]) < 150);

export function createShared({ BR, TF, lamps, knock, stand, c, LOT, lotSet }) {
  let P = null, W = null, born = floor(Date.now() / 1000), wall = 0, clock = 0; const now = () => clock;
  const pals = () => P.pals, brokenAt = new Map(), mine = [], queue = [];
  const senior = (u, id) => u < born || u === born && id < P.id();
  /* 3 seconds of silence and a leader no longer counts; somebody new gets the same time to speak up */
  const awake = (p, k) => clock - max(p[k] ?? -9, p.since ?? -9) < 3;
  let host = true, lead = null;

  TF.env.others = () => { const L = LOT.filter(p => p.moved && p.shift); if (!P) return L; for (const p of pals().values()) if (p.m === 'w') L.push({ x: p.x, y: p.y, z: p.z, h: p.h, walk: 1 }); for (const o of P.autos()) { o.y ??= W.floor(o.x, o.z); L.push(o); } if (W.car && W.parked()) L.push({ x: W.car.x, y: W.car.y, z: W.car.z, h: W.car.h, bus: W.bus }); return L; }; // cars brake for everybody, on foot or driving, for every player's parked car, and for parked cars that were pushed into the road

  /* ---- breaking and mending ---- */
  const isDown = id => id >= LAMP ? !!lamps[id - LAMP]?.t : !!BR.items[id]?.hit, exists = id => Number.isInteger(id) && id >= 0 && (id >= LAMP ? id - LAMP < lamps.length : id < BR.items.length);
  const where = id => id >= LAMP ? [lamps[id - LAMP].x, lamps[id - LAMP].z] : [BR.items[id].c[0], BR.items[id].c[2]];
  const mend = id => { brokenAt.delete(id); if (id >= LAMP) stand(id - LAMP); else BR.fix(id); };
  /* called for everything that goes down on this screen, whoever caused it */
  const broke = (id, vx, vz, side, told) => { if (brokenAt.has(id)) return; brokenAt.set(id, clock); if (!told && P && pals().size) mine.push({ s: [id, vx, vz, side].join(), t: 0 }); };
  BR.told = (id, vx, vz, side, quiet) => broke(id, vx, vz, side, quiet);
  const reset = () => { if (P && pals().size) return false; for (const id of [...brokenAt.keys()]) if (id < LAMP) brokenAt.delete(id); queue.length = 0; return true; };

  /* ---- what goes out with my own state ---- */
  let ci = 0, bi = 0, ni = 0, li = 0, beat = 0;
  const cars = n => { const o = [], L = TF.cars; let k = 0; const odd = L.filter(t => t.hit > 0 || abs(t.ox) + abs(t.oz) > .6); for (let i = 0; i < min(3, odd.length); i++) { const t = odd[(beat + i) % odd.length]; o.push([t.i, r1(t.s), r1(t.cv), r2(t.x), r2(t.z), r2(wrap(t.a)), t.hit > 0 ? 1 : 0].join()); } while (o.length < n && k++ < L.length) { const t = L[ci = (ci + 1) % L.length]; if (!odd.includes(t)) o.push([t.i, r1(t.s), r1(t.cv)].join()); } return o.join(';'); };
  const list = () => { const ids = [...brokenAt.keys()].sort((a, b) => a - b), at = ids.filter(i => i >= bi).slice(0, 25), end = at.length < 25, o = [bi, end ? 99999 : at[at.length - 1], ...at].join(); bi = end ? 0 : at[at.length - 1] + 1; return o; };
  const walkers = n => { const L = [...W.peds, ...P.kids.filter(k => hypot(k.x - W.me.x, k.z - W.me.z) < 120)], o = []; for (let i = 0; i < min(n, L.length); i++) { const p = L[ni = (ni + 1) % L.length], id = p.kid != null ? 100 + p.kid : p.i; o.push(p.kid == null && !p.on ? '' + id : [id, r1(p.x), r1(p.z), r2(wrap(p.h)), r1(p.v), P.moves.indexOf(p.mv?.k)].join()); } return o.join(';'); };
  /* extras for one message, the least urgent dropped first when it gets long */
  const out = room => {
    const o = { u: born }; if (!pals().size) return o; beat++; const fit = (k, v) => { if (v && JSON.stringify(o).length + v.length + 8 < room) o[k] = v; };
    const k = mine.slice(0, 10); if (k.length) { fit('K', k.map(q => q.s).join(';')); if (o.K) for (const q of k) q.t ||= clock; }
    if (host) { fit('T', cars(5)); if (beat % 3 === 0) fit('B', list()); if (beat % 3 === 1) { const m = LOT.filter(p => p.moved && !p.on && !p.rid), o = []; for (let i = 0; i < min(4, m.length); i++) { const p = m[li = (li + 1) % m.length]; o.push([p.i, r2(p.x), r2(p.z), r2(wrap(p.h))].join()); } fit('L', o.join(';')); } }
    if (W.on && !lead) fit('N', walkers(4)); return o;
  };
  const busy = () => pals().size > 0 && (host || mine.length > 0 || W.on && !lead);

  /* ---- what the others say ---- */
  const hear = (p, s) => {
    if (p.since == null) p.since = clock; p.u = Number.isInteger(s.u) ? s.u : null;
    for (const [id, vx, vz, side] of nums(s.K, 10)) if (exists(id) && !isDown(id)) down(id, vx, vz, side);
    if (s.T) { p.tAt = clock; if (p === boss()) for (const r of nums(s.T, 8)) car(r); }
    if (s.B && p === boss()) ledger(nums(s.B, 1)[0]);
    if (s.L && p === boss()) for (const [i, x, z, a] of nums(s.L, 4)) { const q = LOT[i]; if (q && !q.on && !q.rid && a != null && near0(q, x, z) && clock - (q.told ?? -9) > 2 && (hypot(q.x - x, q.z - z) > .15 || abs(wrap(q.h - a)) > .05)) lotSet(q, x, z, a); }
    if (s.N) { p.nAt = clock; if (W.on && p === guide()) for (const r of nums(s.N, 8)) person(r); }
  };
  const down = (id, vx = 0, vz = 0, side = 0) => { vx = max(-40, min(40, vx)); vz = max(-40, min(40, vz)); side = max(-3, min(3, side)); if (id >= LAMP) knock(id - LAMP, vx, vz); else BR.hit(id, vx, vz, side, true); broke(id, vx, vz, side, true); };
  /* part of the leader's list: everything broken between two numbers. What I have extra there has been mended. */
  const ledger = a => { if (!a || a.length < 2) return; const [lo, hi, ...ids] = a, S = new Set(ids); for (const id of ids) if (exists(id) && !isDown(id) && !queue.includes(id)) queue.push(id); for (const [id, t] of [...brokenAt]) if (id >= lo && id <= hi && !S.has(id) && clock - t > 6) mend(id); };
  const car = ([i, s, v, x, z, a, hit]) => { const t = TF.cars[i]; if (!t || !(s >= 0) || s > t.path.len) return; if (x != null && !okPos(x, z)) return; TF.correct(t, s, v, x, z, a, hit); };
  const person = ([id, x, z, h, v, m]) => {
    const k = id >= 100 ? P.kids[id - 100] : W.peds[id]; if (!k) return; if (x == null) { if (k.kid == null) k.on = false; return; } if (!okPos(x, z)) return;
    if (k.kid == null && !k.on || hypot(k.x - x, k.z - z) > 9) { k.x = x; k.z = z; k.y = W.floor(x, z); k.h = h; k.air = 0; } k.on = true; k.path = null; k.go = null; Object.assign(k, { nx: x, nz: z, nh: h, nv: max(0, min(7, v)), nT: clock });
    const mv = P.moves[m] || ''; if (mv !== (k.nm || '')) { k.nm = mv; if (mv || k.mv?.k !== 'oops') k.mv = mv ? { k: mv, t: 0 } : null; }
  };
  const best = (k, near) => { let b = null; for (const p of pals().values()) if (p.u != null && awake(p, k) && senior(p.u, p.id) && near(p) && (!b || p.u < b.u || p.u === b.u && p.id < b.id)) b = p; return b; };
  const boss = () => best('tAt', () => true), guide = () => best('nAt', p => p.m === 'w' && hypot(p.x - W.me.x, p.z - W.me.z) < 110);
  /* messages about one thing that has just happened */
  const act = a => {
    if (a.k === 'bump') { const t = TF.cars[a.c]; if (t && okPos(a.x, a.z) && [a.a, a.u, a.w, a.r].every(Number.isFinite)) TF.bump(t, a.x, a.z, a.a, max(-30, min(30, a.u)), max(-30, min(30, a.w)), max(-4, min(4, a.r))); }
    else if (a.k === 'lot') { const q = LOT[a.c]; if (q && near0(q, a.x, a.z) && [a.a, a.u, a.w, a.r].every(Number.isFinite)) { lotSet(q, a.x, a.z, a.a); Object.assign(q, { vx: max(-30, min(30, a.u)), vz: max(-30, min(30, a.w)), w: max(-4, min(4, a.r)), on: true, moved: true, told: clock }); } }
    else if (a.k === 'clr' && okPos(a.x, a.z)) TF.clearAt(a.x, a.z);
    else if (a.k === 'np') { const o = a.c >= 100 ? P.kids[a.c - 100] : W.peds[a.c]; if (o && W.on && (o.kid != null || o.on)) P.tumble(o, a.x === 0 && a.z === 0 ? 1 : +a.x || 0, +a.z || 0); }
    else if (a.k === 'na') { const o = W.peds[a.c]; if (o && o.on && !lead) { o.wait = 6; o.face = 0; o.wave = 1; } }
  };

  /* ---- every frame ---- */
  const step = dt => {
    clock += dt; const real = performance.now(); if (wall && real - wall > 2500 && !window.__still) { born = floor(Date.now() / 1000); for (const p of pals().values()) p.since = clock; } wall = real; // back after a pause: no longer the one who knows best
    const b = boss(); host = !b; TF.follow = !host; lead = W.on && pals().size ? guide() : null;
    while (mine.length && mine[0].t && clock - mine[0].t > .7) mine.shift();
    if (queue.length) { const id = queue.shift(); if (!isDown(id)) { if (id >= LAMP) down(id, 6, 0); else { BR.settle(id); brokenAt.set(id, clock); } } }
    for (let i = 0; i < lamps.length; i++) if (lamps[i].t && !brokenAt.has(LAMP + i)) { const l = lamps[i]; broke(LAMP + i, r1(sin(l.d + l.a) * 9), r1(cos(l.d + l.a) * 9), 0, false); }
    if (host && pals().size && brokenAt.size) for (const [id, t] of brokenAt) { if (clock - t < 180) break; const [x, z] = where(id); if ([c, W.me, ...pals().values()].every(p => hypot(p.x - x, p.z - z) > 45)) { mend(id); break; } }
  };
  /* somebody else leads the passers-by: glide towards what they report */
  const glide = (p, dt) => {
    if (clock - (p.nT ?? -9) > 4) { if (p.kid == null) p.on = false; p.nT = null; return; }
    if (p.mv?.k === 'oops') return; const q = min(1, dt * 4); p.nx += sin(p.nh) * p.nv * dt; p.nz += cos(p.nh) * p.nv * dt; const age = clock - p.nT; if (age > 1.5) p.nv *= 1 - q;
    p.x += (p.nx - p.x) * q; p.z += (p.nz - p.z) * q; p.h += wrap(p.nh - p.h) * min(1, dt * 6); p.v += (p.nv - p.v) * min(1, dt * 6);
  };
  return { bind: (p, w) => { P = p; W = w; }, out, busy, hear, act, step, glide, reset, linked: () => { born = floor(Date.now() / 1000); }, tell: a => P && pals().size && P.act(a), get host() { return host; }, get lead() { return lead; }, brokenAt, LAMP, debug: () => ({ host, lead: lead?.id, born, down: brokenAt.size }) };
}
