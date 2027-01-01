/* Where people cross the street. All zebras (found in js/street.js) are known here, and so is the signalled junction by ICA: Hovås Allé and the street down to the car park.
   Walkers ask `gate` before they step off the kerb, cars look at `halt`. The lights follow the clock on the wall, so that everybody who plays sees the same colour. */
import * as T from 'three';
import { join } from './street.js';
const { sin, cos, abs, min, max, hypot, atan2, floor, PI } = Math;

/* the junction: its middle, and the direction of Hovås Allé there (towards Säröleden) */
export const ICA = { x: 13, z: 97, u: [.827, -.562], out: 11.5, arms: [-17, 18.5] };
/* seconds: green for Hovås Allé, yellow, all red, then the walkers over Hovås Allé together with the cars of the side street */
export const CYC = { T: 46, g: 24, y: 27, walk: [29, 37.5], ry: 44.6, side: [29, 38, 41], sideWalk: [0, 16] };

/* what has to be painted for the junction: the middle of each zebra, the direction of driving and half the width of the road */
export function junction(cell) {
  const J = ICA, [ux, uz] = J.u, nx = -uz, nz = ux, road = (x, z) => cell(x, z) & 16, L = [], far = (x, z, dx, dz, lim) => { let o = 0; while (o < lim && road(x + dx * (o + .2), z + dz * (o + .2))) o += .2; return o; };
  for (const f of [-J.out, J.out]) for (const s of [-1, 1]) { const x = J.x + ux * f, z = J.z + uz * f; let a = 0; while (a < 9 && !road(x + nx * s * a, z + nz * s * a)) a += .2; const b = a + far(x + nx * s * a, z + nz * s * a, nx * s, nz * s, 14), m = (a + b) / 2 * s; /* one drives on the right: on the ICA side towards Säröleden */ L.push({ x: x + nx * m, z: z + nz * m, dx: ux * s, dz: uz * s, hw: (b - a) / 2, light: 'main', out: 1, ways: 1 }); }
  for (const f of J.arms) { const x = J.x + nx * f, z = J.z + nz * f; let c = 0; for (let q = 0; q < 8 && !road(x + ux * c, z + uz * c); q += .2) c = q * (floor(q * 5) % 2 ? 1 : -1); const a = far(x + ux * c, z + uz * c, ux, uz, 9), b = far(x + ux * c, z + uz * c, -ux, -uz, 9), m = c + (a - b) / 2, s = -Math.sign(f); /* towards the junction */ L.push({ x: x + ux * m, z: z + uz * m, dx: nx * s, dz: nz * s, hw: (a + b) / 2, light: 'side', ways: 2 }); }
  return L;
}

export function createCrossings({ S, std, tex, cv, put, gy, cell, rdAt, xs, paths, touch, flat, paint, white }) {
  const X = { xs }, G = 8, H = new Map(), key = (x, z) => floor(x / G) * 4096 + floor(z / G); let clock = 0, base = Date.now() / 1000;
  xs.forEach((c, i) => { c.i = i; c.busy = c.want = -9; c.on = []; const r = c.hw + 14; for (let x = c.x - r; x < c.x + r + G; x += G) for (let z = c.z - r; z < c.z + r + G; z += G) { const k = key(x, z); (H.get(k) || H.set(k, []).get(k)).push(c); } });
  const uv = (c, x, z) => { const a = x - c.x, b = z - c.z; return [a * c.dx + b * c.dz, b * c.dx - a * c.dz]; };
  /* the zebra one stands on, if any; `m` metres more at each end */
  X.zone = (x, z, m = 1.2, w = 1.75) => { for (const c of H.get(key(x, z)) || []) { const [u, v] = uv(c, x, z); if (abs(u) < w && abs(v) < c.hw + m) return c; } return null; };
  /* ---- streets with through traffic: nobody walks across them but on a zebra ---- */
  const K = (x, z) => floor(x / 2) * 8192 + floor(z / 2), M = new Set(), o = {}; for (const p of paths) { if (p.n === 'bus' || p.slow) continue; for (let s = 0; s < p.len; s += 2) { p.at(s, o); if (abs(o.x) > 720 || abs(o.z) > 600) continue; for (let a = -6; a <= 6; a += 2) for (let b = -6; b <= 6; b += 2) if (a * a + b * b < 44) M.add(K(o.x + a, o.z + b)); } }
  X.main = (x, z) => !!(cell(x, z) & 16) && M.has(K(x, z));
  /* the strip between two carriageways */
  const isle = (x, z) => { for (const [a, b] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) { let n = 0; for (const s of [-1, 1]) for (let q = 1; q < 7.5; q += 1) if (X.main(x + a * q * s, z + b * q * s)) { n++; break; } if (n === 2) return true; } return false; };
  const near = (x, z, d) => (H.get(key(x, z)) || []).some(c => hypot(c.x - x, c.z - z) < c.hw + d);
  /* how gladly somebody walks here; 0: not at all. The answer never changes, so it is kept */
  const memo = new Map(); X.cost = (x, z) => { const k = (floor(x * 2) + 4000) * 8192 + floor(z * 2) + 4000; let c = memo.get(k); if (c === undefined) memo.set(k, c = cost(x, z)); return c; };
  const cost = (x, z) => { const k = cell(x, z); if (k & 128) return 0; if (k & 16) return X.zone(x, z) ? 1.5 : X.main(x, z) ? 0 : 14; if (k & 32) return 1; const r = rdAt(x, z); if (r < 7 && isle(x, z)) return near(x, z, 7) ? 2 : 0; /* not right on the kerb either */ for (const [a, b] of r < 3 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : []) if (X.main(x + a, z + b) && !X.zone(x + a, z + b)) return 2.1; return k & 64 ? r < 5 ? 1.1 : 1.5 : r < 4.6 ? 1.3 : 5; };

  /* ---- the lights ---- */
  const now = () => ((base + clock) % CYC.T + CYC.T) % CYC.T; X.now = now;
  X.car = c => { const t = now(), [a, b, e] = CYC.side; return c.light === 'main' ? t < CYC.g ? 'g' : t < CYC.y ? 'y' : t < CYC.ry ? 'r' : 'ry' : t >= a && t < b ? 'g' : t >= b && t < e ? 'y' : t >= a - 1.4 && t < a ? 'ry' : 'r'; };
  X.walk = c => { const t = now(), [a, b] = c.light === 'main' ? CYC.walk : CYC.sideWalk; return t >= a && t < b; };
  X.shift = s => { base += s; }; /* for tests */

  /* ---- cars ---- */
  const q = {}; paths.forEach(p => { p.xs = []; if (p.n === 'bus') return; for (const c of xs) { let b = null; for (let s = 1; s < p.len - 1; s += .5) { p.at(s, o); if (abs(o.x - c.x) > c.hw + 2 || abs(o.z - c.z) > c.hw + 2) continue; const [u, v] = uv(c, o.x, o.z); if (abs(v) < c.hw + .3 && abs(u) < (b ? b[0] : 1)) { p.at(s + 1, q); if (abs((q.x - o.x) * c.dx + (q.z - o.z) * c.dz) > .7) b = [abs(u), s]; } } if (b) { p.xs.push({ s: b[1], c }); c.on.push(p); } } });
  /* how far this car may still go: the line before the next zebra, if it has to stop there and still can */
  X.halt = t => { let g = 99, hold = null; for (const e of t.path.xs) { const d = e.s - 3.1 - t.k.hl - t.s; if (d < -1.2 || d > 42) continue; const c = e.c, brake = t.cv * t.cv / (c.light && X.car(c) === 'y' ? 7 : 11); if (c.light ? X.car(c) === 'g' : clock - max(c.busy, c.want) > .5) continue; /* too late to stop: on. Whoever has begun to brake for it does stop */ if (t.held !== e && (d < brake - .4 || d < -.3 && t.cv > 1)) continue; if (d < g) { g = max(0, d); hold = e; } } t.held = hold; return g; };
  /* ---- walkers: may one step off the kerb here? ---- */
  X.gate = (c, traffic) => { if (c.light) return X.walk(c); c.want = clock; for (const t of traffic) if (t.hit > 0 ? hypot(t.x - c.x, t.z - c.z) < 9 && hypot(t.vx, t.vz) > 1 : c.on.includes(t.path) && t.cv > .7) { if (t.hit > 0) return false; const e = t.path.xs.find(e => e.c === c), d = e.s - t.s; if (d > -t.k.hl - 1.5 && d < t.k.hl + 3 + t.cv * 2.4) return false; } return true; };
  X.on = (x, z) => { const c = X.zone(x, z, .2, 2.4); if (c) c.busy = clock; return c; };

  /* ---- posts and lamps at the junction ---- */
  const L = [], lamps = [], men = [[], []], GREY = 0x7d8488, K0 = 0x16181a, B = (w, h, d, x, y, z, a, c) => { L.push([new T.BoxGeometry(w, h, d).rotateY(a).translate(x, y, z), c]); }, V = new T.Matrix4();
  const post = (x, z, h) => { const y = gy(x, z); L.push([new T.CylinderGeometry(.055, .065, h, 12).translate(x, y + h / 2, z), GREY], [new T.CylinderGeometry(.11, .12, .12, 12).translate(x, y + .06, z), GREY]); put({ x, z, r: .12, y, top: y + h }, x - .2, z - .2, x + .2, z + .2); return y; };
  const disc = (x, y, z, a, d) => new T.Matrix4().makeRotationY(a).setPosition(x + sin(a) * d, y, z + cos(a) * d);
  /* a head with three lamps; `a` is where it looks */
  const head = (c, x, z, y, a) => { const X_ = x + sin(a) * .13, Z = z + cos(a) * .13; B(.34, 1.02, .2, X_, y, Z, a, K0); for (let k = 0; k < 3; k++) { const Y = y + .32 - k * .32, g = new T.CylinderGeometry(.145, .145, .2, 14, 1, true, PI * .5, PI).rotateX(PI / 2).rotateZ(PI / 2).rotateY(a).translate(X_ + sin(a) * .18, Y, Z + cos(a) * .18); L.push([g, K0]); lamps.push({ c, k, m: disc(X_, Y, Z, a, .108) }); } };
  const walkHead = (c, x, z, y, a) => { const X_ = x + sin(a) * .12, Z = z + cos(a) * .12; B(.27, .56, .18, X_, y, Z, a, K0); for (let k = 0; k < 2; k++) men[k].push({ c, m: disc(X_, y + .135 - k * .27, Z, a, .095) }); };
  const line = paint(), JX = xs.filter(c => c.light); for (const c of JX) { const P = (u, v) => [c.x + c.dx * u - c.dz * v, c.z + c.dz * u + c.dx * v], A = atan2(-c.dx, -c.dz);
    { const w = c.ways === 2 ? c.hw - .25 : c.hw * 2 - .5, [x, z] = P(-2.9, c.ways === 2 ? c.hw / 2 : 0); line.q(x, z, c.dx, c.dz, .35, w); }
    for (const s of c.ways === 1 ? [1, -1] : [1]) { const [x, z] = P(-2.7, s * (c.hw + .75)), y = post(x, z, 3.3); head(c, x, z, y + 2.72, A); if (s === 1) { B(.2, .26, .05, x + sin(A) * .08, y + 1.02, z + cos(A) * .08, A, 0x1c4f9c); } }
    for (const s of [1, -1]) { const [x, z] = P(1.95, s * (c.hw + .7)), y = post(x, z, 2.75), a = atan2(s * c.dz, -s * c.dx); walkHead(c, x, z, y + 2.38, a); B(.12, .22, .1, x - sin(a) * .1, y + 1.05, z - cos(a) * .1, a, 0xe8b21c); B(.1, .1, .02, x - sin(a) * .16, y + 1.06, z - cos(a) * .16, a, 0x1c4f9c); } }
  if (JX.length) { flat(line.mesh(), white); const m = new T.Mesh(join(L), std({ vertexColors: true, roughness: .5, metalness: .25, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); S.add(m); X.posts = m;
    const lm = (n, map) => { const g = new T.InstancedMesh(map ? new T.PlaneGeometry(.235, .235) : new T.CircleGeometry(.118, 20), new T.MeshBasicMaterial({ toneMapped: false, map: map || null }), n); g.frustumCulled = false; S.add(g); return g; };
    const man = go => tex(cv(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(32, 11, 6, 0, 7); g.fill(); g.lineWidth = 9; const l = (...p) => { g.beginPath(); p.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.stroke(); }; l([32, 24], [32, 38]); g.lineWidth = 5; if (go) { l([32, 38], [22, 57]); l([32, 38], [41, 46], [44, 57]); l([32, 23], [21, 33]); l([32, 23], [44, 31]); } else { l([30, 38], [29, 57]); l([35, 38], [36, 57]); l([28, 23], [22, 37]); l([36, 23], [42, 37]); } }));
    X.lamps = lm(lamps.length); lamps.forEach((l, i) => X.lamps.setMatrixAt(i, l.m)); X.men = men.map((Q, k) => { const g = lm(Q.length, man(k)); Q.forEach((l, i) => g.setMatrixAt(i, l.m)); return g; }); }
  const ON = [new T.Color(2.2, .10, .06), new T.Color(2.2, 1.05, .05), new T.Color(.08, 2.0, .75)], OFF = [new T.Color(.06, .008, .006), new T.Color(.06, .035, .004), new T.Color(.004, .045, .02)], DIM = new T.Color(.02, .02, .02); let seen = '';
  /* the sound for those who cannot see the lights: slow ticks at red, quick ones at green */
  let tk = 0; X.step = (dt, me, tick) => { clock += dt; if (!JX.length) return; const s = JX.map(c => X.car(c) + X.walk(c)).join(); if (s !== seen) { seen = s; lamps.forEach((l, i) => { const a = X.car(l.c), on = l.k === 0 ? a[0] === 'r' : l.k === 1 ? a === 'y' || a === 'ry' : a === 'g'; X.lamps.setColorAt(i, (on ? ON : OFF)[l.k]); }); X.lamps.instanceColor.needsUpdate = true; men.forEach((Q, k) => { Q.forEach((l, i) => X.men[k].setColorAt(i, X.walk(l.c) === !!k ? ON[k ? 2 : 0] : DIM)); X.men[k].instanceColor.needsUpdate = true; }); }
    if (me && tick && hypot(me.x - ICA.x, me.z - ICA.z) < 34 && (tk -= dt) < 0) { let b = 9, c = null; for (const q of JX) { const [u, v] = uv(q, me.x, me.z), d = hypot(max(0, abs(u) - 2), max(0, abs(v) - q.hw - 1)); if (d < b) { b = d; c = q; } } tk = c && X.walk(c) ? .13 : .8; if (c) tick((1 - b / 9) * .05); } };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && !X.held) base = Date.now() / 1000 - clock; });
  X.step(0); return X;
}
