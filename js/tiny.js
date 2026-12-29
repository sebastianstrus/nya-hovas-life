/* Leaves out what nobody can see anyway: things so far away that they would be a few pixels wide (window frames, pots, signs on the other side of town),
   and whatever lies behind a hill. There are over a thousand of them in some views, and each costs the computer as much as a whole house in front.
   They are taken off layer 0, so `visible` stays with whoever looks after the thing. */
import * as T from 'three';
const SMALL = .003, NEAR = 170, TURN = 16; // size through distance; never closer than this, as the thing may still throw a shadow; the list is gone through in so many frames
const { min, max, hypot } = Math;

/* ground(x, z): height of the earth */
export function createTiny(S, ground) {
  const V = new T.Vector3(), M = new T.Matrix4(), B = new T.Box3(), last = new T.Vector3(1e9, 0, 0); let L = [], turn = 0, lifted = false;
  const shines = m => !m.isMeshStandardMaterial || m.emissiveMap || m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > .02;
  const show = q => { if (q.off) { q.o.layers.mask = 1; q.off = false; } }, all = () => { L.forEach(show); last.set(1e9, 0, 0); };
  /* everything back for one picture taken from elsewhere; the next step leaves out the same things again */
  const lift = () => { if (lifted) return; lifted = true; for (const q of L) if (q.off) q.o.layers.mask = 1; };
  /* called once everything stands where it belongs. x, z, w: middle and half width seen from above; top: highest point; r: size of the largest single piece */
  const gather = () => { all(); L = []; for (const o of S.children) {
    if (!o.isMesh || !o.frustumCulled || o.layers.mask !== 1) continue; o.updateMatrixWorld();
    const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); let r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (!(r > 0)) continue;
    if (o.isInstancedMesh) { if (!o.count || o.instanceMatrix.usage !== T.StaticDrawUsage) continue; let k = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); k = max(k, M.getMaxScaleOnAxis()); } r *= k; o.computeBoundingBox(); B.copy(o.boundingBox); } else { g.boundingBox || g.computeBoundingBox(); B.copy(g.boundingBox); }
    B.applyMatrix4(o.matrixWorld); const w = hypot(B.max.x - B.min.x, B.max.z - B.min.z) / 2; if (!Number.isFinite(w + B.max.y)) continue;
    L.push({ o, r: [].concat(o.material).some(shines) ? 1e9 : r, w, top: B.max.y + .5, x: (B.min.x + B.max.x) / 2, z: (B.min.z + B.max.z) / 2, y: (B.min.y + B.max.y) / 2, n: o.isInstancedMesh ? o.instanceMatrix.version : -1, m: o.matrixWorld.elements.slice(), off: false }); } };
  /* does the earth stand between the eye and the whole thing? Five lines of sight to its upper edge, all of them well below ground somewhere */
  const behind = (q, p, d) => { const ux = (q.z - p.z) / d, uz = -(q.x - p.x) / d, end = d - q.w - 5; if (end < 60) return false;
    for (const s of [0, -1, 1, -.5, .5]) { const dx = q.x + ux * q.w * s - p.x, dz = q.z + uz * q.w * s - p.z; let hid = false; /* the near edge of the thing stands higher against the sky than its middle */ const rise = (q.top - p.y) / (q.top > p.y ? end : d + q.w);
      for (let a = 25; a < end; a += a < 200 ? 14 : 28) if (ground(p.x + dx * a / d, p.z + dz * a / d) > p.y + rise * a + 1.8) { hid = true; break; } if (!hid) return false; } return true; };
  const step = cam => { const p = cam.position, m = cam.matrixWorld.elements, lx = -m[8], lz = -m[10]; if (lifted) { lifted = false; for (const q of L) if (q.off) q.o.layers.mask = 0; } const far = p.distanceToSquared(last) > 900; if (far || turn === 0) last.copy(p); const under = p.y < ground(p.x, p.z) + .4; if (under) { if (far || turn === 0) L.forEach(show); turn = (turn + 1) % TURN; return; }
    for (let i = far ? 0 : turn; i < L.length; i += far ? 1 : TURN) { const q = L[i], o = q.o; if (q.n === -2) continue; /* an open or hidden thing costs nothing */ if (!o.visible && !q.off) continue;
      const e = o.matrixWorld.elements; if (q.n >= 0 && o.instanceMatrix.version !== q.n || e[12] !== q.m[12] || e[13] !== q.m[13] || e[14] !== q.m[14]) { /* it moves after all */ show(q); q.n = -2; continue; }
      const d = hypot(q.x - p.x, q.z - p.z), near = hypot(d, q.y - p.y) - q.w, off = near > NEAR && (q.r < near * SMALL * (q.off ? 1.12 : 1) || /* what lies behind the back is not drawn anyway */ (q.x - p.x) * lx + (q.z - p.z) * lz > -q.w - d * .3 && behind(q, p, d));
      if (off !== q.off) { q.off = off; o.layers.mask = off ? 0 : 1; } }
    turn = (turn + 1) % TURN; };
  return { gather, step, all, lift, get list() { return L; } };
}
