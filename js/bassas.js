/* The two bus stops called Bassås on Billdalsvägen: A below the rock, for buses towards the town, and B across the street. Pavement, white kerb, shelter, bench, bin and a rail.
   The shelters themselves are built in js/street.js, where the others are. */
import * as T from 'three';
const { sin, cos, abs, max, hypot, atan2, floor, PI } = Math;
const STOPS = [{ k: 'A', n: 'bus-x2n', x: -218.5, z: 334, from: -13, to: 25, w: 3.4, c: 0x716f6c }, { k: 'B', n: 'bus-x2s', x: -236, z: 342, from: -15, to: 13, w: 3.2, c: 0x8d736b }];

export function bassasPlan({ paths, cell }) {
  const o = {}, o2 = {};
  return STOPS.map(d => { const p = paths.find(q => q.n === d.n); let b = 9e9, s0 = 0; for (let s = 2; s < p.len - 2; s++) { p.at(s, o); const q = hypot(o.x - d.x, o.z - d.z); if (q < b) { b = q; s0 = s; } }
    /* `at(t, w)`: t metres on along the street from the stop, w metres in from the kerb on the right-hand side */
    const edge = new Map(), raw = t => { if (edge.has(t)) return edge.get(t); p.at(s0 + t, o); p.at(s0 + t + 1, o2); const l = hypot(o2.x - o.x, o2.z - o.z) || 1, dx = (o2.x - o.x) / l, dz = (o2.z - o.z) / l, x = o.x, z = o.z; let w = 1; while (w < 10 && cell(x - dz * w, z + dx * w) & 16) w += .1; const r = [x, z, dx, dz, w]; edge.set(t, r); return r; };
    /* the map is made of squares: a parabola through all of it is the kerb */ const fit = (() => { const M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let t = d.from - 2; t <= d.to + 2; t++) { const v = [1, t / 20, t * t / 400], w = raw(t)[4]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i][j] += v[i] * v[j]; M[i][3] += v[i] * w; } } for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const f = M[j][i] / M[i][i]; for (let k = 0; k < 4; k++) M[j][k] -= f * M[i][k]; } return M.map((r, i) => r[3] / r[i]); })(), kerb = t => fit[0] + fit[1] * t / 20 + fit[2] * t * t / 400;
    const at = (t, w) => { const k = floor(t), f = t - k, a = raw(k), c = raw(k + 1), e0 = kerb(k), e1 = kerb(k + 1), P = (q, e) => [q[0] - q[3] * (e + w), q[1] + q[2] * (e + w)], A = P(a, e0), C = P(c, e1); return [A[0] + (C[0] - A[0]) * f, A[1] + (C[1] - A[1]) * f, atan2(a[3], -a[2])]; };
    return { ...d, s: s0, at, path: p }; });
}

export function createBassas(plan, { S, std, flat, gy, seg, B, join }) {
  const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z), metal = std({ vertexColors: true, roughness: .55, metalness: .2 });
  /* a ribbon that lies on the ground */
  const ribbon = (q, t0, t1, w0, w1, up, c, o = {}) => { const pos = [], col = [], ix = [], n = Math.ceil((t1 - t0) / 1), m = max(1, Math.ceil((w1 - w0) / .7)), C = new T.Color(c); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = t0 + (t1 - t0) * i / n, w = w0 + (w1 - w0) * j / m, [x, z] = q.at(t, w); pos.push(x, gy(x, z) + up, z); const v = .94 + .12 * abs(sin(i * 12.9 + j * 78.2) * 43758 % 1); col.push(C.r * v, C.g * v, C.b * v); if (i && j) { const a = (i - 1) * (m + 1) + j - 1, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); flat(g, std({ vertexColors: true, roughness: .95, side: T.DoubleSide, ...o })); };
  const grass = [], spots = [];
  for (const q of plan) {
    ribbon(q, q.from, q.to, .28, q.w, .05, q.c); ribbon(q, -9, 9, .3, .72, .06, 0xe8e6e0, { roughness: .8 });
    for (let t = q.from; t <= q.to; t += .5) for (let w = .2; w < q.w + .2; w += .5) grass.push(q.at(t, w));
    for (const [t, w] of [[-3, 1.3], [-4.6, 1.5], [1.4, 1.2], [-6.2, 1.3]]) { const [x, z, a] = q.at(t, w); spots.push([x, z, a + PI]); }
    if (q.k === 'B') { /* the rail behind the bench */ const L = [], a = q.at(-9, 3.1), b = q.at(-3.4, 3.1), n = 4; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; L.push([new T.CylinderGeometry(.025, .025, 1, 8).translate(x, gy(x, z) + .5, z), 0x3a3d40]); } const l = hypot(b[0] - a[0], b[1] - a[1]), ya = gy(a[0], a[1]), yb = gy(b[0], b[1]), h = atan2(b[0] - a[0], b[1] - a[1]); for (const y of [.55, 1]) L.push([new T.CylinderGeometry(.025, .025, l, 8).rotateX(PI / 2 - Math.atan2(0, 1)).rotateX(-Math.atan2(yb - ya, l)).rotateY(h).translate((a[0] + b[0]) / 2, (ya + yb) / 2 + y, (a[1] + b[1]) / 2), 0x3a3d40]); const m = new T.Mesh(join(L), metal); m.castShadow = true; S.add(m); seg(a[0], a[1], b[0], b[1], ya - .5, ya + 1.1); }
  }
  return { grass, spots };
}
export const binGeo = join => { const b = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z); return join([[b(.56, 1.0, .46, 0, .54, 0), 0x17191b], [b(.44, .62, .02, 0, .52, .235), 0x1d5f9a], [b(.60, .07, .5, 0, 1.07, 0), 0x0f1011], [b(.30, .09, .02, 0, .93, .24), 0x050505], ...[-1, 1].flatMap(x => [-1, 1].map(z => [b(.05, .1, .05, x * .24, .05, z * .19), 0x0f1011]))]); };
