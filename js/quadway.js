/* Arrows over the track at the quad park: a row of chevrons from the quad and on along the track, gliding the way one is meant to ride. Yellow where it is straight,
   orange and red where it bends, like the boards beside it. From the yard they lead to the starting line; whoever rides the wrong way, leaves the track or misses a gate is led back. */
import * as T from 'three';
import { join } from './street.js';
import { TRK } from './skog.js';
const { sin, cos, abs, min, max, hypot, atan2, floor, ceil } = Math, ease = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const GAP = 7, SPEED = 6, NEAR = 7, FAR = 52, N = ceil((FAR - NEAR) / GAP) + 2, DOOR = [39, -945.5] /* the opening in the row of tyres round the yard */;
export function createQuadway(S, height) {
  const chevron = (w, t, d) => new T.ExtrudeGeometry(new T.Shape([[0, 1.05 + t], [w, -.35 + t], [w, -1.1 - t], [0, .3 - t], [-w, -1.1 - t], [-w, -.35 + t]].map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  const geo = join([[chevron(1.4, 0, .2), 0xffffff], [chevron(1.58, .17, .1), 0x1a1410]]).scale(.86, 1.3, .5).rotateX(1.2), mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false }), N);
  mesh.visible = mesh.frustumCulled = false; mesh.userData.fixed = 1; mesh.setColorAt(0, new T.Color(1, 1, 1)); S.add(mesh);
  const Y = new T.Color(0xffd21f), OR = new T.Color(0xff7a14), RE = new T.Color(0xff2f22), col = new T.Color(), o = new T.Object3D(); o.rotation.order = 'YXZ';
  const push = (L, x, z, s) => { const p = L[L.length - 1]; L.push([x, z, p ? p[2] + hypot(x - p[0], z - p[1]) : 0, s]); };
  const curve = (L, a, u, b, v, n = 22) => { for (let i = L.length ? 1 : 0; i <= n; i++) { const t = i / n, q = t * t, k = q * t, A = 2 * k - 3 * q + 1, B = k - 2 * q + t, C = 3 * q - 2 * k, D = k - q; push(L, A * a[0] + B * u[0] + C * b[0] + D * v[0], A * a[1] + B * u[1] + C * b[1] + D * v[1]); } };
  const bend = s => { let k = 0; for (let d = -4; d <= 8; d += 4) k = max(k, abs(TRK.KA[floor(((s + d) % TRK.L + TRK.L) % TRK.L / TRK.ST) % TRK.N] || 0)); return k; };
  let last = null; const W = { mesh, mode: '', hide: () => { mesh.visible = false; W.mode = ''; } };
  /* c: the quad */
  W.step = (on, c, t) => {
    if (!on) { last = null; if (mesh.visible) W.hide(); return; }
    const q = TRK.state, run = q.next >= 0, n = TRK.near(c.x, c.z, 16), yard = !run && c.x > -14 && c.x < 44 && c.z > -978 && c.z < -922, me = [c.x, c.z], f = [sin(c.h), cos(c.h)], L = []; let to = null;
    if (n) last = n.s; if (!n && !yard && !(run && last != null)) return W.hide();
    const nose = b => { const d = hypot(b[0] - me[0], b[1] - me[1]), g = ((b[0] - me[0]) * f[0] + (b[1] - me[1]) * f[1]) / (d || 1), k = min(d * 1.2, 30) + 24 * (1 - g); return [f[0] * k, f[1] * k]; };
    const gate = run ? q.next < TRK.GATES.length ? TRK.GATES[q.next] : TRK.L : 0, past = run && q.miss && ((gate - last) % TRK.L + TRK.L) % TRK.L > TRK.L / 2;
    if (yard) { W.mode = 'yard'; const a = TRK.at(-7), e = [a[0] - DOOR[0], a[1] - DOOR[1]]; if (c.x < DOOR[0] - 4) { const d = hypot(DOOR[0] - me[0], DOOR[1] - me[1]); curve(L, me, nose(DOOR), DOOR, [min(d, 20), 0]); curve(L, DOOR, [9, 0], [a[0], a[1]], [a[2] * 7, a[3] * 7]); } else curve(L, me, nose(a), [a[0], a[1]], [a[2] * 9, a[3] * 9]); to = -7; }
    else if (n && !past && abs(n.o) < TRK.hw + 2.5 && f[0] * TRK.D[n.i][0] + f[1] * TRK.D[n.i][1] > .1) { W.mode = 'on'; for (let u = 0; u <= FAR + 4; u += 2) { const a = TRK.at(n.s + u, n.o * (1 - ease(0, 16, u))); push(L, a[0], a[1], n.s + u); } to = n.s; L.from = 0; }
    else { W.mode = past ? 'missed' : 'back'; to = past ? gate - 13 : last + 13; const a = TRK.at(to), d = hypot(a[0] - me[0], a[1] - me[1]), k = min(max(d, 14), 26); curve(L, me, nose(a), [a[0], a[1]], [a[2] * k, a[3] * k]); }
    const end = L.from ?? L[L.length - 1][2]; if (L.from == null) for (let u = 2; L[L.length - 1][2] < FAR + 2; u += 2) { const a = TRK.at(to + u); push(L, a[0], a[1], to + u); }
    /* counted along the track, so that they glide forward at their own pace whatever the quad does */
    const shift = (((t * SPEED - to + end) % GAP) + GAP) % GAP, stop = min(FAR, L[L.length - 1][2]); let m = 0, k = 1;
    for (let u = shift; u < stop && m < N; u += GAP) { const s = ease(NEAR - 2, NEAR + 4, u) * ease(stop, stop - 14, u); if (s < .03) continue; while (k < L.length - 1 && L[k][2] < u) k++;
      const a = L[k - 1], b = L[k], v = (u - a[2]) / (b[2] - a[2] || 1), x = a[0] + (b[0] - a[0]) * v, z = a[1] + (b[1] - a[1]) * v, y = atan2(b[0] - a[0], b[1] - a[1]), fx = sin(y), fz = cos(y), h0 = height(x - fx, z - fz), h1 = height(x + fx, z + fz), g = max(0, cos(u * .13 - t * 5)) ** 3, w = b[3] == null ? 0 : bend(b[3]);
      o.position.set(x, max(height(x, z), (h0 + h1) / 2) + .42, z); o.rotation.set(-atan2(h1 - h0, 2), y, 0); o.scale.setScalar(s * (1 + .14 * g)); o.updateMatrix(); mesh.setMatrixAt(m, o.matrix);
      if (w < 1 / 46) col.copy(Y); else col.copy(OR).lerp(RE, ease(1 / 40, 1 / 19, w)); mesh.setColorAt(m++, col.multiplyScalar(.85 + .3 * g)); }
    mesh.count = m; mesh.visible = m > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; };
  return W;
}
