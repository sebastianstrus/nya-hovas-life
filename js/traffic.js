/* Traffic. Every car follows one continuous directed route (lanes, roundabouts and the roads leaving the map).
   A car is "position on the route + an offset that fades out", so after a crash it drives back to its lane instead of jumping. */
import * as T from 'three';
import { SIGNS } from './bus.js';
const { sin, cos, abs, min, max, hypot, atan2, sqrt, exp, floor, round, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a));

function makePath(def, env, idx) {
  const n = def.p.length / 2, x = new Float32Array(n), z = new Float32Array(n), s = new Float32Array(n), vmax = new Float32Array(n);
  for (let i = 0; i < n; i++) { x[i] = def.p[i * 2]; z[i] = def.p[i * 2 + 1]; if (i) s[i] = s[i - 1] + hypot(x[i] - x[i - 1], z[i] - z[i - 1]); }
  const len = s[n - 1], deck = def.n[0] === 't' || def.n.startsWith('bus-x3');
  // speed profile: comfortable cornering, then a backward pass so cars brake in time
  for (let i = 0; i < n; i++) {
    const a = max(0, i - 3), b = min(n - 1, i + 3), t0 = atan2(x[i] - x[a], z[i] - z[a]), t1 = atan2(x[b] - x[i], z[b] - z[i]);
    const k = i > 2 && i < n - 3 ? abs(wrap(t1 - t0)) / max(1, s[b] - s[a]) * 2 : 0;
    vmax[i] = min(def.v, max(4.2, sqrt(3.4 / max(k, 1e-4))));
  }
  for (let i = n - 2; i >= 0; i--) vmax[i] = min(vmax[i], sqrt(vmax[i + 1] ** 2 + 2 * 2.6 * (s[i + 1] - s[i])));
  const seek = d => { let i = clamp(floor(d / len * (n - 1)), 0, n - 2); while (i < n - 2 && s[i + 1] <= d) i++; while (i > 0 && s[i] > d) i--; return i; };
  const at = (d, o) => { d = clamp(d, 0, len - .01); const i = seek(d), f = (d - s[i]) / (s[i + 1] - s[i] || 1); o.x = x[i] + (x[i + 1] - x[i]) * f; o.z = z[i] + (z[i + 1] - z[i]) * f; o.v = vmax[i]; return o; };
  // roundabouts on the way: give-way point, and where the car leaves the ring (for the indicator)
  const rings = def.e.map(([m, c]) => { const [cx, cz, r] = env.rings[c], o = {}; let s0 = m * 1; const near = d => { at(d, o); return hypot(o.x - cx, o.z - cz) < r + 2.2; }; while (s0 > 5 && near(s0)) s0--; let s1 = s0 + 3; while (s1 < len && near(s1)) s1++; return { c, cx, cz, r, s0, s1 }; });
  return { x, z, s, len, a0: atan2(x[min(n - 1, 4)] - x[0], z[min(n - 1, 4)] - z[0]), at, deck, rings, n: def.n, idx, halts: def.halts, turn: def.turn, slow: def.v < 11 };
}

export function createTraffic(env) {
  const { S, inst, geo, mats, height, roadY, cell, player, onHonk, fences, colours } = env;
  /* its own random numbers, so that phones and computers get the same cars; the shared ones are still drawn to keep the scenery as it is */
  let seed = 4711; const rnd = () => { env.rnd(); seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, people = () => { const o = env.others?.() || []; return o.length ? [player, ...o] : [player]; };
  const paths = env.routes.map((r, i) => makePath(r, env, i)), cars = [], o1 = {}, o2 = {}, o3 = {};
  const KIND = { est: { hl: 2.33, ax: 1.35, hw: .9, m: 1, w: .34, c: [1.2, -1.2] }, hat: { hl: 2.05, ax: 1.35, hw: .87, m: .85, w: .32, c: [1.05, -1.05] }, suv: { hl: 2.32, ax: 1.35, hw: .93, m: 1.25, w: .37, c: [1.25, -1.25] }, van: { hl: 2.6, ax: 1.35, hw: .98, m: 1.6, w: .36, c: [1.6, 0, -1.6] }, bus: { hl: 6, ax: 2.95, hw: 1.26, m: 7, w: .48, c: [5, 2.5, 0, -2.5, -5] } };
  for (const k in KIND) if (env.fleet[k]) { const f = env.fleet[k]; Object.assign(KIND[k], { w: f.R, tr: f.tr, lf: f.lampF, lr: f.lampR }); }
  /* the route called `bus` only places the stop and the benches; its random numbers are still drawn, so that nothing else moves */
  env.routes.forEach((r, i) => { if (r.n === 'bus') { for (let k = 0; k < 10; k++) rnd(); return; } const line = SIGNS.findIndex(q => q[0] === r.n), rnd_ = rnd; for (let k = 0; k < r.c; k++) {
    const rnd = line < 0 ? rnd_ : () => .5, q = rnd(), kind = line >= 0 ? 'bus' : q < .4 ? 'est' : q < .62 ? 'hat' : q < .87 ? 'suv' : 'van', L = paths[i].len;
    cars.push({ i: cars.length, path: paths[i], kind, k: KIND[kind], s: ((k + .15 + rnd() * .6) / r.c + (r.from || 0)) % 1 * L, f: .88 + rnd() * .2, cv: 0, x: 0, y: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, ox: 0, oz: 0, hit: 0, wait: 0, honk: 0, gap: 99, line, blk: null, brake: 0, roll: rnd() * 6, haz: 0, stop: 0, wob: 0, stuck: 0, rev: 0, col: kind === 'van' ? [0xf0f0ee, 0xf0f0ee, 0x2c4a6e][floor(rnd() * 3)] : colours[floor(rnd() * colours.length)] });
  } });
  const slots = {}, mesh = {}, byKind = k => cars.filter(c => c.kind === k);
  for (const k in KIND) { const L = byKind(k); if (!L.length) continue; mesh[k] = inst(geo[k], k === 'bus' ? mats.bus : env.fleet[k].mat, L, () => k === 'bus' ? 0xffffff : null); L.forEach((c, i) => { slots[c.i] = i; if (k !== 'bus') mesh[k].setColorAt(i, new T.Color(c.col)); }); mesh[k].frustumCulled = false; if (k === 'bus') mesh[k].geometry.setAttribute('ln', new T.InstancedBufferAttribute(new Float32Array(L.map(c => c.line)), 1)); }
  const wheels = inst(geo.wheel, mats.wheel, new Array(cars.length * 4).fill(0), () => null); wheels.frustumCulled = false;
  const buses = byKind('bus'), busW = geo.busWheel && buses.length ? inst(geo.busWheel, mats.wheel, new Array(buses.length * 4).fill(0), () => null) : null; if (busW) busW.frustumCulled = false;
  const lampMat = new T.MeshBasicMaterial({ toneMapped: true }), lights = inst(geo.lamp, lampMat, new Array(cars.length * 8).fill(0), () => 0xffffff, false); lights.frustumCulled = false;
  const M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), SC = new T.Vector3(), Lc = new T.Color();
  let frame = 0, clock = 0, ready = false; const NIL = new T.Matrix4().makeScale(0, 0, 0);

  const ground = (t, x, z) => env.outer?.has(x, z) ? height(x, z, t.y + 1) : (abs(x) > env.LX || abs(z) > env.LZ) && !env.south.inside(x, z) ? roadY(x, z) : height(x, z, t.path.deck && !t.hit && !t.off ? 999 : t.y + 1);

  /* two boxes seen from above: how deep they are in each other (below zero: how far apart) */
  const deep = (ax, az, ah, al, aw, bx, bz, bh, bl, bw) => { const dx = ax - bx, dz = az - bz, as = sin(ah), ac = cos(ah), bs = sin(bh), bc = cos(bh), p = abs(as * bs + ac * bc), q = abs(as * bc - ac * bs); return min(al + bl * p + bw * q - abs(dx * as + dz * ac), aw + bl * q + bw * p - abs(dx * ac - dz * as), bl + al * p + aw * q - abs(dx * bs + dz * bc), bw + al * q + aw * p - abs(dx * bc - dz * bs)); };
  /* nobody drives into anything: may this car go from where it stood to where it stands now? Only if it does not get deeper into another car, a player or a walker */
  const clash = (t, x, z, a) => { const { hl, hw } = t.k, G = .12;
    for (const u of cars) { if (u === t || abs(u.x - t.x) > 13 || abs(u.z - t.z) > 13 || abs(u.y - t.y) > 2.5) continue; const n = deep(t.x, t.z, t.a, hl + G, hw, u.x, u.z, u.a, u.k.hl, u.k.hw); if (n > 0 && n > deep(x, z, a, hl + G, hw, u.x, u.z, u.a, u.k.hl, u.k.hw) + 1e-5) return u; }
    for (const p of folk) { if (abs(p.x - t.x) > 13 || abs(p.z - t.z) > 13 || abs(p.y - t.y) > 2.2) continue; const l = p.walk ? .35 : p.bus ? 5.95 : 2.24, w = p.walk ? .35 : p.bus ? 1.27 : .97, n = deep(t.x, t.z, t.a, hl + G, hw, p.x, p.z, p.h, l, w); if (n > 0 && n > deep(x, z, a, hl + G, hw, p.x, p.z, p.h, l, w) + 1e-5) return p; }
    return null; };
  let folk = [];

  /* What is ahead on my own route? Cars on other lanes and routes only count when they really stand in the way. */
  function look(t) {
    const reach = 8 + t.cv * 1.7, h = t.k.hl, R0 = reach + 14, all = folk.filter(p => hypot(p.x - t.x, p.z - t.z) < R0), near = cars.filter(u => u !== t && abs(u.x - t.x) < R0 && abs(u.z - t.z) < R0); let gap = 99, blk = null, pl = false;
    for (let d = h; d < h + reach && gap === 99; d += 1) {
      t.path.at(t.s + d, o1);
      for (const u of near) {
        const dx = u.x - o1.x, dz = u.z - o1.z, R = u.k.hl + 1.8; if (abs(dx) > R || abs(dz) > R || abs(u.y - t.y) > 2.5) continue;
        for (const c of u.k.c) if (hypot(u.x + sin(u.a) * c - o1.x, u.z + cos(u.a) * c - o1.z) < 1.05 + u.k.hw * .75) { if (u.blk === t && !u.hit && t.i < u.i && t.wait > 1) break; gap = d - h; blk = u; break; }
        if (blk) break;
      }
      if (!blk) for (const p of all) if (abs(p.y - t.y) < 2.2) for (const c of p.walk ? [0] : p.bus ? [4.8, 2.4, 0, -2.4, -4.8] : [1.3, -1.3]) if (hypot(p.x + sin(p.h) * c - o1.x, p.z + cos(p.h) * c - o1.z) < 1.75) { gap = d - h; pl = true; break; }
    }
    // give way when entering a roundabout: anyone already circulating from the left goes first
    for (const g of t.path.rings) { const d = g.s0 - 2.5 - h - t.s; if (d < -1 || d > 16 || t.wait > 7) continue; t.path.at(g.s0 + 2, o2); const a = atan2(o2.z - g.cz, o2.x - g.cx);
      const inside = (x, z, m) => { const q = hypot(x - g.cx, z - g.cz); if (q > g.r + 3.2 || q < 3) return false; const w = ((atan2(z - g.cz, x - g.cx) - a) % (2 * PI) + 2 * PI) % (2 * PI); return w > .12 && w * g.r < m; };
      if (cars.some(u => u !== t && abs(u.y - t.y) < 3 && inside(u.x, u.z, 12 + u.k.hl)) || all.some(p => inside(p.x, p.z, 15))) if (d + .6 < gap) { gap = max(0, d + .6); blk = null; pl = false; } }
    t.gap = gap; t.blk = blk; t.pl = pl;
  }

  function crash(t, dt) {
    t.hit -= dt; const q = exp(-(abs(t.vx * cos(t.a) - t.vz * sin(t.a)) > 1 ? 2.1 : 1.1) * dt), sp = hypot(t.vx, t.vz);
    const nx = t.x + t.vx * dt, nz = t.z + t.vz * dt;
    if (cell(nx, nz) & 128 || (abs(nx) > env.LX || abs(nz) > env.LZ) && !env.south.inside(nx, nz)) { t.vx *= -.25; t.vz *= -.25; } else { const ox = t.x, oz = t.z; t.x = nx; t.z = nz; const u = clash(t, ox, oz, t.a); if (u && u.k) { t.x = ox; t.z = oz; t.vx *= -.15; t.vz *= -.15; } }
    if (sp > 2) fences.sweep(t.x, t.z, t.k.hw + .3, t.vx, t.vz, t.y);
    t.vx *= q; t.vz *= q; t.a += t.w * dt; t.w *= exp(-1.7 * dt); t.haz = 1; t.off = true; t.y = height(t.x, t.z, t.y + 1);
    if (t.hit <= 0 && (sp > .6 || people().some(p => hypot(p.x - t.x, p.z - t.z) < 4.6))) t.hit = .3;
    if (t.hit <= 0) { // find the nearest point of my route and carry on from there, still standing where I stopped
      let b = 1e9, bs = t.s; for (let s = max(0, t.s - 60); s < min(t.path.len, t.s + 90); s += 1.5) { t.path.at(s, o1); const d = hypot(o1.x - t.x, o1.z - t.z); if (d < b) { b = d; bs = s; } }
      t.s = bs + 1; t.path.at(t.s, o1); t.ox = t.x - o1.x; t.oz = t.z - o1.z; t.cv = 0; t.vx = t.vz = t.w = 0; t.wait = 0; }
  }

  function drive(t, dt) {
    const p = t.path; p.at(t.s, o1); let want = o1.v * t.f;
    if (ready && (frame + t.i) % 3 === 0) look(t);
    if (t.gap < 99) want = min(want, t.gap < 1.6 ? 0 : sqrt(max(0, t.gap - 1.4) * 5.2));
    /* lights, and people at a zebra */ const line = ready && api.halt ? api.halt(t) : 99; if (line < 99) want = min(want, line < .7 ? 0 : sqrt(line * 3.6)); t.line_ = line < 1.5;
    if (t.kind === 'bus') { if (t.stop > 0) { t.stop -= dt; want = 0; } else for (const q of p.halts || env.busStops(p)) { const d = q - t.s; if (d > .4 && d < 30 && t.last !== q) { want = min(want, sqrt(d * 2.6)); if (d < 1.2) { t.stop = 7; t.last = q; } } } }
    const far = hypot(t.ox, t.oz); if (far > .6) want = min(want, 4.5);
    const acc = clamp((want - t.cv) * 2.4, -8.5, t.kind === 'bus' ? 1.3 : 2.6); t.cv = max(0, t.cv + acc * dt); if (want < .1 && t.cv < .25) t.cv = 0;
    if (p.turn && mesh.bus) { const q = t.s < p.turn - 1 ? 0 : 1; if (q !== t.line) { t.line = q; const a = mesh.bus.geometry.attributes.ln; a.setX(slots[t.i], q); a.needsUpdate = true; } } t.brake = acc < -.7 || t.cv < .3 && want < .3 ? 1 : 0; t.wait = t.cv < .4 && !t.stop && !t.line_ ? t.wait + dt : 0;
    if (t.pl && t.wait > 2.4) { t.honk -= dt; if (t.honk <= 0) { t.honk = 3 + rnd() * 4; onHonk(t); } }
    /* a knot at a roundabout that does not loosen: one of them drives on elsewhere, unless somebody is close enough to see it go */
    if (!t.pl && t.wait > (t.kind === 'bus' ? 70 : 40) && !api.follow) { const e = env.eye(); if (hypot(t.x - e.x, t.z - e.z) > 110 && !folk.some(p => hypot(p.x - t.x, p.z - t.z) < 110)) { t.wait = 0; t.gap = 99; onward(t); return; } }
    if (t.pl && t.wait > 25 && !api.follow) { const e = env.eye(); if (hypot(t.x - e.x, t.z - e.z) > 260) { t.wait = 0; t.gap = 99; onward(t); return; } }
    const was = [t.s, t.x, t.z, t.a, t.ox, t.oz]; let jump = !t.init; if (t.rev > 0) { t.rev -= dt; t.cv = 0; t.s = max(3, t.s - .9 * dt); }
    t.s += t.cv * dt; if (t.err) { const q = clamp(t.err * 1.5, -max(.6 * t.cv, .8), 6) * dt; t.s = clamp(t.s + q, 0, p.len - 8); t.err -= q; if (abs(t.err) < .05) t.err = 0; } const step = t.cv * dt; if (far > 0) { const k = max(0, 1 - max(step * .16, step / max(far, 1) * .55)); t.ox *= k; t.oz *= k; if (far < .03) t.ox = t.oz = 0; }
    t.haz = far > .6 ? 1 : max(0, t.haz - dt); if (far < 2 && !t.path.deck) t.off = false; if (t.path.deck && far < 1.5) t.off = false;
    if (t.s >= p.len - 8) { // both ends lie far outside the map; still check that nobody is near
      p.at(6 + t.k.hl, o2); p.at(p.len, o3); const c = env.eye(); if (!api.follow && hypot(o2.x - c.x, o2.z - c.z) > 170 && !cars.some(u => u !== t && (u.path === p && u.s < 30 || deep(o2.x, o2.z, p.a0, t.k.hl + 5, t.k.hw, u.x, u.z, u.a, u.k.hl, u.k.hw) > -.2))) { t.s = 6 + t.k.hl; t.last = null; jump = true; } else { t.s = p.len - 8; t.cv = 0; } }
    const px = t.x, pz = t.z; p.at(t.s + t.k.ax, o1); p.at(t.s - t.k.ax, o2); t.x = (o1.x + o2.x) / 2 + t.ox; t.z = (o1.z + o2.z) / 2 + t.oz;
    let a = atan2(o1.x - o2.x, o1.z - o2.z); const moved = hypot(t.x - px, t.z - pz); if (far > .5 && moved < 4) a = t.cv > .3 ? t.a + clamp(wrap(atan2(t.x - px, t.z - pz) - t.a), -1.3 * dt, 1.3 * dt) : t.a; else if (abs(wrap(a - t.a)) > .02 && t.init) a = t.a + clamp(wrap(a - t.a), -2.2 * dt, 2.2 * dt);
    t.a = a; t.init = 1;
    if (ready && dt > 0 && !jump) { const u = clash(t, was[1], was[2], was[3]); if (u) { [t.s, t.x, t.z, t.a, t.ox, t.oz] = was; t.cv = 0; t.brake = 1; t.rev = 0; t.stuck += dt; if (u.k) { t.blk = u; if (t.gap > 1) t.gap = 1; }
      /* two that stand in each other's way: the one with the higher number backs off a little; far from everybody's eyes it simply goes on further along */
      if (t.stuck > 4 && u.k && (t.i > u.i || t.stuck > 9)) { t.stuck = 0; const e = env.eye(); if (hypot(t.x - e.x, t.z - e.z) > 260 && !api.follow) onward(t); else t.rev = 2.2; } } else if (t.cv > 1) t.stuck = 0; }
    t.vx = sin(a) * t.cv; t.vz = cos(a) * t.cv; t.y = ground(t, t.x, t.z);
  }

  const onward = t => { let s = t.s; for (let i = 0; i < 40; i++) { s += 8; if (s > t.path.len - 60) s = 60; t.path.at(s, o1); if (!cars.some(u => u !== t && hypot(u.x - o1.x, u.z - o1.z) < 16) && !folk.some(p => hypot(p.x - o1.x, p.z - o1.z) < 60)) { t.s = s; t.init = 0; t.ox = t.oz = 0; drive(t, 0); return; } } };
  const box = (t, i, x, y, z, w, h, d, r, g, b) => { M2.compose(V.set(x, y, z), Q.identity(), SC.set(w, h, d)); M2.premultiply(M); lights.setMatrixAt(t.i * 8 + i, M2); lights.setColorAt(t.i * 8 + i, Lc.setRGB(r, g, b)); };
  function update(dt) {
    frame++; clock += dt; folk = people(); const night = env.night(), eye = env.eye();
    for (const t of cars) {
      if (t.hit > 0) crash(t, dt); else drive(t, dt);
      const near = hypot(t.x - eye.x, t.z - eye.z) < 260, s = sin(t.a), c = cos(t.a), A = t.k.ax; let pit = 0, rol = 0;
      if (near) { pit = atan2(ground(t, t.x + s * A, t.z + c * A) - ground(t, t.x - s * A, t.z - c * A), 2 * A); rol = atan2(ground(t, t.x + c * .8, t.z - s * .8) - ground(t, t.x - c * .8, t.z + s * .8), 1.6); }
      E.set(-pit, t.a, rol); M.compose(V.set(t.x, t.y + .05, t.z), Q.setFromEuler(E), ONE); mesh[t.kind].setMatrixAt(slots[t.i], M);
      t.roll += (t.hit > 0 ? t.vx * s + t.vz * c : t.cv) / t.k.w * dt; t.path.at(t.s + A * 2.4, o3); const st = t.hit > 0 ? t.w * .1 : clamp(wrap(atan2(o3.x + t.ox - t.x, o3.z + t.oz - t.z) - t.a) * 1.1, -.5, .5);
      for (let k = 0; k < 4; k++) { const sd = k & 1 ? 1 : -1, fr = k < 2; E.set(t.roll, fr ? st : 0, 0); M2.compose(V.set(sd * (t.k.tr ? t.k.tr[fr ? 0 : 1] : t.k.hw - .1), t.k.w, fr ? A : -A), Q.setFromEuler(E), SC.set(sd, t.k.w / .34, t.k.w / .34)); M2.premultiply(M); if (busW && t.kind === 'bus') { M2.compose(V.set(sd * 1.1, t.k.w, fr ? A : -A), Q, SC.set(sd, 1, 1)).premultiply(M); busW.setMatrixAt(slots[t.i] * 4 + k, M2); wheels.setMatrixAt(t.i * 4 + k, NIL); } else wheels.setMatrixAt(t.i * 4 + k, M2); }
      const { hl, hw } = t.k, y = t.kind === 'bus' ? .85 : t.kind === 'suv' ? .82 : t.kind === 'van' ? .78 : .7, on = clock % .8 < .42, B = t.brake ? 5 : night ? 1.5 : .32, H = night ? 9 : 1.5;
      let ind = 0; for (const g of t.path.rings) if (t.s > g.s1 - 15 && t.s < g.s1 + 5) ind = 1; if (t.stop > 0) ind = 1; const hz = t.haz > 0 && on, r = hz || ind && on ? 1 : .06, l = hz ? 1 : .06;
      if (t.k.lf) { const F = t.k.lf, R_ = t.k.lr; for (const q of [0, 1]) { const g = q ? 1 : -1, b = q ? l : r, o = b > .5 ? 1 : 0; box(t, q, g * F[0], F[1], F[2] - .02, .07, .07, .05, H, H * .96, H * .86); box(t, 2 + q, g * R_[0], R_[1], -R_[2] + .02, B > 1 ? .15 : 0, .11, .05, B, B * .06, B * .04); box(t, 4 + q, g * (F[0] + .1), F[1], F[2] - .1, .1 * o, .06 * o, .1 * o, 6 * b, 2.6 * b, .1 * b); box(t, 6 + q, g * R_[0], R_[1] - .085, -R_[2] + .02, .13 * o, .05 * o, .05 * o, 6 * b, 2.6 * b, .1 * b); } }
      else for (const q of [0, 1]) { const x = (q ? 1 : -1) * (hw - .24), b = q ? l : r; box(t, q, x, y, hl - .07, .3, .1, .06, H, H * .96, H * .86); box(t, 2 + q, x + (q ? .06 : -.06), y + .1, -hl + .04, .15, .26, .06, B, B * .06, B * .04); box(t, 4 + q, x + (q ? .16 : -.16), y - .02, hl - .1, .08, .09, .07, 6 * b, 2.6 * b, .1 * b); box(t, 6 + q, x + (q ? .06 : -.06), y - .08, -hl + .035, .14, .07, .06, 6 * b, 2.6 * b, .1 * b); }
    }
    for (const k in mesh) mesh[k].instanceMatrix.needsUpdate = true; wheels.instanceMatrix.needsUpdate = true; if (busW) busW.instanceMatrix.needsUpdate = true; lights.instanceMatrix.needsUpdate = true; lights.instanceColor.needsUpdate = true;
  }
  /* The player starts or is put back on the road: move cars standing on that very spot, only along their own lane. */
  function clearAt(x, z) { for (const t of cars) if (!t.hit && hypot(t.x - x, t.z - z) < 14 + t.k.hl) { let s = t.s; for (let i = 0; i < 40; i++) { s += 8; if (s > t.path.len - 60) s = 60; t.path.at(s, o1); if (hypot(o1.x - x, o1.z - z) > 60 && !cars.some(u => u !== t && hypot(u.x - o1.x, u.z - o1.z) < 14)) break; } t.s = s; t.init = 0; t.ox = t.oz = 0; drive(t, 0); } }
  /* the leading player's version of a car: small differences fade out on the move, large ones are taken over */
  function correct(t, s, v, x, z, a, hit) {
    if (t.hit > 0 && !hit && clock - (t.bumped ?? -9) < 1.5) return; const e = s - t.s;
    if (hit) { if (!(t.hit > 0)) { t.vx = t.vz = t.w = 0; } t.hit = max(t.hit, .7); t.s = s; const k = hypot(x - t.x, z - t.z) > 6 ? 1 : .4; t.x += (x - t.x) * k; t.z += (z - t.z) * k; t.a += wrap(a - t.a) * k; return; }
    const was = t.hit > 0; t.hit = 0; if (was || x != null) { t.s = s; t.err = 0; t.path.at(s, o1); if (x != null) { t.ox = x - o1.x; t.oz = z - o1.z; } else { t.ox = t.x - o1.x; t.oz = t.z - o1.z; if (hypot(t.ox, t.oz) > 12) t.ox = t.oz = 0; } t.cv = clamp(v, 0, 25); return; }
    if (abs(e) > 22) { t.s = s; t.err = 0; t.ox = t.oz = 0; t.init = 0; t.cv = clamp(v, 0, 25); } else t.err = abs(e) < .25 ? 0 : e;
  }
  function bump(t, x, z, a, vx, vz, w) { t.x = x; t.z = z; t.a = a; t.vx = vx; t.vz = vz; t.w = w; t.hit = max(t.hit, 2.6); t.bumped = clock; }
  const api = { cars, paths, update, clearAt, correct, bump, follow: false, env, time: () => clock };
  for (const t of cars) { t.path.at(t.s, o1); t.x = o1.x; t.z = o1.z; t.y = t.path.deck ? 40 : 0; t.cv = o1.v * t.f; drive(t, 0); }
  /* nobody starts inside somebody else */
  for (const t of cars) for (let i = 0; i < 60 && cars.some(u => u !== t && hypot(u.x - t.x, u.z - t.z) < u.k.hl + t.k.hl + 4); i++) { t.s = t.s + 9 > t.path.len - 20 ? 20 : t.s + 9; t.init = 0; drive(t, 0); }
  ready = true;
  return api;
}
