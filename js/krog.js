/* The last piece of Krogabäcksvägen, from where the street along the shops ends (js/places.js) up to the foot and cycle path on Uggleberget: tarmac between two kerbs, a paved
   footway on the side of number 30, and room for three cars parked along the street. s runs along it from that end, w across it, to the right when one walks up to Uggleberget. */
import * as T from 'three';
const { min, max, hypot, atan2, floor, tan, PI } = Math;
const smooth = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, D = [-.737, .676], R = [-.676, -.737];
/* three spaces of six metres, and how deep they are; the edge of the path across the end */
export const BAY = { a: 12.5, n: 3, l: 6, d: 2.2, t: 1.6 };
const END = { x: -111.3, z: 338, n: [-.447, .894] };

export function krogLine({ KR, krAt, cell, ground }) {
  const P0 = krAt(51, KR.C(51)), HW = KR.HW, raw = (s, w) => [P0[0] + D[0] * s + R[0] * w, P0[1] + D[1] * s + R[1] * w], road = (s, w) => cell(...raw(s, w)) & 16;
  /* the map is made of squares; a parabola through the right-hand edge of the old street is the kerb */
  const M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let s = 6; s < 36; s += .5) { let c = -4; while (c < 8 && !road(s, c)) c += .25; let a = c; while (a < c + 9 && road(s, a)) a += .1; const v = [1, s / 20, s * s / 400]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i][j] += v[i] * v[j]; M[i][3] += v[i] * a; } }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const f = M[j][i] / M[i][i]; for (let k = 0; k < 4; k++) M[j][k] -= f * M[i][k]; } const F = M.map((r, i) => r[3] / r[i]);
  const mid = s => (F[0] + F[1] * s / 20 + F[2] * s * s / 400 + .2 - HW) * smooth(0, 13, s) /* and a little away from the balconies of number 30 */ - 1.35 * smooth(5, 15, s) * (1 - smooth(31, 41, s)), past = (s, w) => { const [x, z] = raw(s, mid(s) + w); return (x - END.x) * END.n[0] + (z - END.z) * END.n[1]; }, stop = w => { let s = 20; while (s < 70 && past(s, w) < 0) s += .1; return s; }, S = stop(0), ends = new Map();
  /* the last metres are drawn out or shortened, so that everything ends along the path */
  const at = (s, w) => { const q = S - 7; if (s > q) { const k = Math.round(w * 10); if (!ends.has(k)) ends.set(k, stop(w)); s = q + (s - q) * (ends.get(k) - q) / 7; } return raw(s, mid(s) + w); };
  const bay = s => smooth(BAY.a - BAY.t, BAY.a, s) * (1 - smooth(BAY.a + BAY.n * BAY.l, BAY.a + BAY.n * BAY.l + BAY.t, s)), kerb = s => HW + BAY.d * bay(s), out = s => kerb(s) + .26 + 2.49 - .55 * bay(s);
  const dir = s => { const a = at(s - .5, 0), b = at(s + .5, 0); return atan2(b[0] - a[0], b[1] - a[1]); };
  /* the land falls away towards the house: bay and footway stay level with the street */
  const h = (x, z) => { if (x < -114 || x > -78 || z < 302 || z > 342) return null; const a = x - P0[0], b = z - P0[1], s = a * D[0] + b * D[1], w = a * R[0] + b * R[1] - mid(s); if (s < 2 || s > S - 7 || w < 2 || w > out(s) + .16) return null; const k = smooth(2, 9, s) * (1 - smooth(S - 13, S - 7, s)), g = ground(x, z); return g + (ground(...raw(s, mid(s) + 1.5)) - g) * k; };
  return { S, HW, h, at, bay, kerb, out, dir, road: (s, w) => !!(cell(...at(s, w)) & 16), cars: [0, 2].map(i => { const s = BAY.a + BAY.l * (i + .5) + (i ? -.2 : .25); return [...at(s, HW + 1.2), dir(s)]; }) };
}

export function buildKrog(L, { quad, box, gy, tex, cv, std, S: scene, seg }) {
  const { S, HW, at, kerb, out, bay } = L, N = Math.ceil(S), sk = Array.from({ length: N + 1 }, (_, i) => S * i / N), G = (s, w, d) => { const [x, z] = at(s, w); return [x, gy(x, z) + d, z]; };
  /* level with the path at the far end */
  const low = s => 1 - .88 * smooth(S - 4, S - 1.2, s), val = (v, s) => typeof v === 'function' ? v(s) : v;
  const lay = (m, w0, w1, d0, d1, su, sv, n = 1, t) => { for (let i = 0; i < N; i++) { const a = sk[i], b = sk[i + 1]; if (t && !t((a + b) / 2)) continue; for (let k = 0; k < n; k++) { const q = (s, f) => G(s, val(w0, s) + (val(w1, s) - val(w0, s)) * f, val(d0, s) + (val(d1, s) - val(d0, s)) * f); quad(m, q(a, k / n), q(b, k / n), q(b, (k + 1) / n), q(a, (k + 1) / n), su, sv); } } };
  const face = (w, d, t, lo = -.3) => { for (let i = 0; i < N; i++) { const a = sk[i], b = sk[i + 1]; if (t && !t((a + b) / 2)) continue; const q = (s, h) => G(s, val(w, s), h); for (const [x, y] of [[a, b], [b, a]]) quad('conc', q(x, lo), q(y, lo), q(y, val(d, y)), q(x, val(d, x)), 1, .15); } };
  const h = s => .17 * low(s) + .005, f = s => .155 * low(s) + .01;
  lay('tar2', -HW, HW, .06, .06, .3, .3, 5);
  /* right: kerb, footway, edging; between the street and the parked cars a band of setts */
  lay('conc', kerb, s => kerb(s) + .26, h, h, 1, .2); face(kerb, h); lay('pave', s => kerb(s) + .26, out, f, s => f(s) - .012, .42, 1.05, 3); lay('conc', out, s => out(s) + .11, s => f(s) - .012, s => f(s) - .02, 1, .1); face(s => out(s) + .11, s => f(s) - .02, null, -1.1);
  const inBay = s => bay(s) > .02; lay('tar2', HW, kerb, .06, .062, .3, .3, 2, inBay); lay('cob', s => HW + .02, s => HW + min(.5, kerb(s) - HW), .072, .072, 1.1, .5, 1, inBay);
  for (let i = 0; i <= BAY.n; i++) { const s = BAY.a + i * BAY.l, a = HW + .5, b = HW + BAY.d - .05; for (let k = 0; k < 3; k++) { const q = (u, t) => G(s + u, a + (b - a) * t, .075); quad('paint', q(-.06, k / 3), q(.06, k / 3), q(.06, (k + 1) / 3), q(-.06, (k + 1) / 3), 1, 1); } }
  /* left: the street to the back of the houses opens there, marked with setts; after it a kerb */
  const open = s => L.road(s, -HW - 1.3) && s < 26; lay('cob', -HW - .15, -HW + .75, .072, .072, 1.1, .8, 1, open); const shut = s => !open(s) && s > 4; lay('conc', -HW - .26, -HW, h, h, 1, .2, 1, shut); face(-HW, h, shut); face(-HW - .26, h, shut);
  /* setts across the street before the path */
  for (const c of [S - 9]) for (let k = 0; k < 6; k++) { const a = -HW + HW * 2 * k / 6, b = a + HW * 2 / 6; quad('cob', G(c - .75, a, .078), G(c + .75, a, .078), G(c + .75, b, .078), G(c - .75, b, .078), 1.1, .7); }
  { const s = BAY.a - .6, [x, z] = at(s, kerb(s) + .6), y = gy(x, z), a = L.dir(s) + PI, t = tex(cv(192, 384, g => { g.fillStyle = '#1d55b5'; g.fillRect(0, 0, 192, 384); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 180, 180); g.strokeRect(6, 198, 180, 180); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 160px "Barlow Condensed",Arial'; g.fillText('P', 96, 152); g.font = '700 62px "Barlow Condensed",Arial'; g.fillText('2 tim', 96, 268); g.font = '600 48px "Barlow Condensed",Arial'; g.fillText('8–18', 96, 338); }));
    box('frame', [x, y + 1.35, z], .06, 2.7, .06, 0, 0x9aa3a8); const m = new T.Mesh(new T.PlaneGeometry(.42, .84), std({ map: t, roughness: .5, side: T.DoubleSide })); m.position.set(x + .045 * Math.sin(a), y + 2.25, z + .045 * Math.cos(a)); m.rotation.y = a; scene.add(m); seg(x - .07, z, x + .07, z, y - 1, y + 2.7); }
}
