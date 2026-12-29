/* Arrows floating over the water that show the way: a row of chevrons from the jet ski along a course, gliding forward.
   The course is a list of [x, z]; the row goes from the ski to the point it has to reach next, and on from there. */
import * as T from 'three';
import { join } from './street.js';
const { sin, cos, min, max, hypot, atan2 } = Math, ease = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const GAP = 8 /* metres between two arrows */, SPEED = 7, NEAR = 8, FAR = 48, N = Math.ceil((FAR - NEAR) / GAP) + 1;

export function createTrail(S, course, water, free) {
  const chevron = (w, t, d) => new T.ExtrudeGeometry(new T.Shape([[0, 1.05 + t], [w, -.35 + t], [w, -1.1 - t], [0, .3 - t], [-w, -1.1 - t], [-w, -.35 + t]].map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  /* lies almost flat, just above the water, so that it never hides the way; long, or it would look squashed from the seat. A dark rim keeps it clear of glitter on the waves */
  const geo = join([[chevron(1.4, 0, .2), 0xffd21f], [chevron(1.56, .15, .1), 0x2a2000]]).scale(.72, 1.15, .6).rotateX(1.2), mat = new T.MeshBasicMaterial({ vertexColors: true, fog: false }), mesh = new T.InstancedMesh(geo, mat, N);
  mesh.visible = mesh.frustumCulled = false; mesh.setColorAt(0, new T.Color(1, 1, 1)); S.add(mesh);

  /* a smooth curve from a to b that leaves along u and arrives along v, added to L as [x, z, metres from the start] */
  const curve = (L, a, u, b, v, n) => { for (let i = L.length ? 1 : 0; i <= n; i++) { const t = i / n, q = t * t, k = q * t, A = 2 * k - 3 * q + 1, B = k - 2 * q + t, C = 3 * q - 2 * k, D = k - q, x = A * a[0] + B * u[0] + C * b[0] + D * v[0], z = A * a[1] + B * u[1] + C * b[1] + D * v[1], p = L[L.length - 1]; L.push([x, z, p ? p[2] + hypot(x - p[0], z - p[1]) : 0]); } return L; };
  const way = course.map((_, i) => { const a = course[max(0, i - 1)], b = course[min(course.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), by = (v, k) => [v[0] * k, v[1] * k], dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  /* the course itself never changes: at[i] is where point i lies on it */
  const all = [], at = [0]; for (let i = 1; i < course.length; i++) { const d = dist(course[i - 1], course[i]), k = min(d, 60); curve(all, course[i - 1], by(way[i - 1], k), course[i], by(way[i], k), 24); at.push(all.length - 1); }
  const o = new T.Object3D(), white = new T.Color(); o.rotation.order = 'YXZ';

  /* p: the ski, i: the point to reach next, back: it has gone past that point and must turn round, t: seconds */
  const step = (p, i, back, t) => {
    const me = [p.x, p.z], to = course[i], w = way[i], L = [];
    /* leaves where the ski is pointing and bends round to the course, so that there is always an arrow in view */
    const nose = b => { const d = dist(me, b), f = ((b[0] - me[0]) * sin(p.h) + (b[1] - me[1]) * cos(p.h)) / (d || 1); return by([sin(p.h), cos(p.h)], min(d * 1.5, 34) + 24 * (1 - f)); };
    if (back) { const s = (p.x - to[0]) * -w[1] + (p.z - to[1]) * w[0] < 0 ? -1 : 1, b = [to[0] - w[0] * 14 - w[1] * 11 * s, to[1] - w[1] * 14 + w[0] * 11 * s], d = dist(me, b); curve(L, me, nose(b), b, by(w, -min(d, 24)), 20); curve(L, b, by(w, -24), to, by(w, 30), 20); }
    else { const d = dist(me, to); curve(L, me, nose(to), to, by(w, min(d, 60)), 24); }
    const end = L[L.length - 1][2], from = all[at[i]]?.[2] ?? 0; for (let k = at[i] + 1; k < all.length && L[L.length - 1][2] < FAR + 2; k++) L.push([all[k][0], all[k][1], end + all[k][2] - from]);
    /* counted along the course, not from the ski: the arrows stand still for somebody who turns, and do not jump when the next point comes */
    const shift = (((end - from + t * SPEED) % GAP) + GAP) % GAP, last = min(FAR, L[L.length - 1][2]); let n = 0, k = 1;
    for (let u = shift; u < last && n < N; u += GAP) {
      const s = ease(NEAR - 2, NEAR + 5, u) * ease(last, last - 14, u); if (u < NEAR - 2 || s < .02) continue; while (k < L.length - 1 && L[k][2] < u) k++;
      const a = L[k - 1], b = L[k], f = (u - a[2]) / (b[2] - a[2] || 1), x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; if (!free(x, z)) continue;
      /* a wave of light and size runs along the row */
      const g = max(0, cos(u * .13 - t * 5)) ** 3, r = s * (1 + .16 * g); const y = atan2(b[0] - a[0], b[1] - a[1]), fx = sin(y) * 1.3, fz = cos(y) * 1.3;
      /* rides on the highest water under it, or a wave would swallow it */
      o.position.set(x, max(water(x, z), water(x + fx, z + fz), water(x - fx, z - fz), water(x + fz, z - fx), water(x - fz, z + fx)) + .5 + .05 * sin(t * 2.4 + u), z); o.rotation.y = y; o.scale.setScalar(r); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n++, white.setScalar(.8 + .35 * g));
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
  return { step, mesh, all, hide: () => { mesh.visible = false; } };
}
