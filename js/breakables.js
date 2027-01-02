/* Things the car can knock down: fence panels, hedges, signs, cafe furniture. Each one is a single instance of a shared mesh;
   when hit it becomes a small rigid body, tumbles, comes to rest on the terrain and stays there. */
import * as T from 'three';
const { sin, cos, abs, min, max, hypot, sqrt, exp, floor, PI } = Math;

export function createBreakables({ S, height, put, onBreak, max: LIMIT = 70 }) {
  const items = [], batches = [], active = [], shaking = [], hidden = new T.Matrix4().makeScale(0, 0, 0);
  const V = new T.Vector3(), W = new T.Vector3(), R = new T.Vector3(), I = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), M2 = new T.Matrix4(), ONE = new T.Vector3(1, 1, 1), AX = new T.Vector3();

  /* list: {m: Matrix4 placing the unit mesh, c: centre [x,y,z], half: [hx,hy,hz], col: collider, colour} */
  function add(kind, geo, mat, list, { mass = 1, drag = .94, dist = 260, shadow = true, chunk = 110, sound = 'wood', push = 0, user = null } = {}) {
    const groups = new Map(); for (const e of list) { const k = floor(e.c[0] / chunk) + ',' + floor(e.c[2] / chunk); (groups.get(k) || groups.set(k, []).get(k)).push(e); }
    for (const g of groups.values()) {
      const mesh = new T.InstancedMesh(geo, mat, g.length); mesh.castShadow = shadow; mesh.receiveShadow = true; if (user) Object.assign(mesh.userData, user);
      g.forEach((e, i) => { mesh.setMatrixAt(i, e.m); if (e.colour != null) mesh.setColorAt(i, e.colour.isColor ? e.colour : new T.Color(e.colour)); const id = items.length; items.push({ id, kind, mesh, i, m: e.m, c: e.c, half: e.half, yaw: e.yaw || 0, mass, drag, sound, push, col: null, hit: 0, need: e.need ?? 2.6 });
        const q = e.col, o = items[id]; if (q && push) { o.home = [q[0], q[1]]; o.col = { x: q[0], z: q[1], r: q[2], y: e.c[1] - 1, brk: id }; o.lay = () => put(o.col, o.col.x - q[2], o.col.z - q[2], o.col.x + q[2], o.col.z + q[2]); o.lay(); } else if (q) q.length === 4 ? put({ a: q[0], b: q[1], c: q[2], d: q[3], y0: e.c[1] - 2.2, y1: e.c[1] + 2, brk: id }, q[0], q[1], q[2], q[3]) : put({ x: q[0], z: q[1], r: q[2], y: e.c[1] - 1, brk: id }, q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]); });
      mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 25; S.add(mesh); batches.push({ mesh, c: mesh.boundingSphere.center.clone(), dist });
    }
  }

  /* bushes that already stand somewhere as instances: from now on they give way too. They are not shared between players, as their number differs from device to device, so they must be added last. */
  function adopt(mesh, ground) {
    const p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); let n = 0;
    for (let i = 0; i < mesh.count; i++) { const m = new T.Matrix4(); mesh.getMatrixAt(i, m); m.decompose(p, q, s); if (s.x < .26 || s.y < .26 || p.y - ground(p.x, p.z) > .45 || p.y - ground(p.x, p.z) < -1.2) continue;
      const id = items.length, r = min(1.1, s.x * .5), c = [p.x, p.y + s.y * .42, p.z]; items.push({ id, kind: 'hedge', mesh, i, m, c, half: [s.x * .5, s.y * .42, s.x * .5], yaw: 0, mass: 1.6, drag: .975, sound: 'leaf', push: 0, col: null, local: 1, hit: 0, need: 1.6 }); put({ x: p.x, z: p.z, r, y: c[1] - 1, brk: id, soft: 1 }, p.x - r, p.z - r, p.x + r, p.z + r); n++; }
    if (n) { mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 25; } return n;
  }

  /* the same knock gives the same tumble on every screen: rounded input, and randomness that follows from the number of the thing */
  const api = { told: () => { } };
  /* things with `push` (concrete blocks, bins) can be shoved again from wherever they came to lie */
  const gone = id => { const e = items[id]; return !!e.hit && !e.rest; };
  function hit(id, vx, vz, px, pz, quick) {
    const e = items[id], again = e.hit && e.rest; if (gone(id)) return 1; const told = pz === true; vx = Math.round(vx * 10) / 10; vz = Math.round(vz * 10) / 10; const v = hypot(vx, vz); e.hit = 1; let sd = id * 7919 + 13; const random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    if (active.length >= LIMIT) { const o = active.shift(); for (let k = 0; k < 200 && !body(o, .025); k++); }
    const [cx, cy, cz] = again ? e.b.p.toArray() : e.c, k = min(1.25, .72 + .25 / e.mass), side = told ? px : Math.round(((px - cx) * vz - (pz - cz) * vx) / (v || 1) * 10) / 10, rand = () => random() - .5;
    const b0 = e.b; e.rest = 0; e.b = { p: new T.Vector3(cx, cy, cz), q: new T.Quaternion(), v: new T.Vector3(vx * k + rand() * 1.5, 1.1 + v * .13 + random() * 1.2, vz * k + rand() * 1.5),
      w: new T.Vector3(vz / (v || 1) * min(7, v * .34) + rand(), -side * min(3, v * .18) + rand() * 1.5, -vx / (v || 1) * min(7, v * .34) + rand()), calm: 0, age: 0,
      off: new T.Matrix4().makeTranslation(-cx, -cy, -cz).multiply(e.m) };
    if (again) { e.b.q = b0.q; e.b.off = b0.off; } if (e.push) { e.b.v.y *= e.mass > 3 ? .3 : .7; e.b.w.multiplyScalar(e.mass > 3 ? .3 : .8); }
    if (quick) return 1; active.push(e); onBreak(e, v, vx, vz, told); if (!e.local) api.told(id, vx, vz, side, told);
    for (const o of items.slice(max(0, id - 3), id + 4)) if (!o.hit && o.kind === e.kind && hypot(o.c[0] - cx, o.c[2] - cz) < 3.4) shaking.push({ o, t: 0, a: min(.32, v * .016), nx: vz / (v || 1), nz: -vx / (v || 1) });
    return e.drag;
  }

  const corners = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]];
  function body(e, dt) {
    const b = e.b, [hx, hy, hz] = e.half, inv = 3 / (hx * hx + hy * hy + hz * hz); b.age += dt;
    b.v.y -= 9.8 * dt; const air = exp(-.25 * dt); b.v.multiplyScalar(air); b.w.multiplyScalar(exp(-.5 * dt)); b.p.addScaledVector(b.v, dt);
    const wl = b.w.length(); if (wl > 1e-4) { Q.setFromAxisAngle(AX.copy(b.w).divideScalar(wl), wl * dt); b.q.premultiply(Q).normalize(); }
    let touch = 0, deep = 0;
    for (const [i, j, k] of corners) {
      R.set(i * hx, j * hy, k * hz).applyAxisAngle(AX.set(0, 1, 0), e.yaw).applyQuaternion(b.q); const x = b.p.x + R.x, y = b.p.y + R.y, z = b.p.z + R.z, g = height(x, z, y + 1.2) + .03; if (y > g) continue;
      touch++; deep = max(deep, g - y); W.crossVectors(b.w, R).add(b.v); // velocity of the corner
      const vn = W.y; if (vn < 0) { const r2 = R.x * R.x + R.z * R.z, j_ = -vn * 1.22 / (1 + r2 * inv); b.v.y += j_ * .6; I.set(0, j_ * .6, 0); V.crossVectors(R, I); b.w.addScaledVector(V, inv); }
      W.y = 0; const f = min(1, dt * 5.5); b.v.x -= W.x * f * .5; b.v.z -= W.z * f * .5; I.set(-W.x * f * .22, 0, -W.z * f * .22); V.crossVectors(R, I); b.w.addScaledVector(V, inv);
    }
    if (touch) { b.p.y += min(deep, .25) * .7; b.w.multiplyScalar(exp(-2.6 * dt)); }
    b.calm = touch && b.v.lengthSq() < .5 && b.w.lengthSq() < .5 ? b.calm + dt : 0;
    // a panel balancing on its edge is given a push, so nothing comes to rest standing up
    if (b.calm > .3) { const up = Math.abs(V.set(0, 1, 0).applyQuaternion(b.q).y); if (up > .35 && hy > hz * 1.5 && !(e.push && e.mass > 3)) { b.calm = 0; AX.set(cos(e.yaw), 0, -sin(e.yaw)).applyQuaternion(b.q); b.w.addScaledVector(AX, (V.set(0, 0, 1).applyQuaternion(b.q).y > 0 ? -1 : 1) * (2 + b.age * .5)); } }
    M.compose(b.p, b.q, ONE).multiply(b.off); e.mesh.setMatrixAt(e.i, M); e.mesh.instanceMatrix.needsUpdate = true;
    const end = b.calm > .5 || b.age > 14; if (end && e.push) { e.rest = 1; Object.assign(e.col, { x: b.p.x, z: b.p.z, y: b.p.y - 1 }); e.lay(); } return end;
  }

  function update(dt) {
    const n = max(1, Math.ceil(dt / .0125)), h = dt / n;
    for (let i = active.length - 1; i >= 0; i--) { const e = active[i]; let done = false; for (let k = 0; k < n && !done; k++) done = body(e, h); if (done) active.splice(i, 1); }
    for (let i = shaking.length - 1; i >= 0; i--) { const s = shaking[i], o = s.o; s.t += dt; if (o.hit || s.t > 1.6) { shaking.splice(i, 1); if (!o.hit) { o.mesh.setMatrixAt(o.i, o.m); o.mesh.instanceMatrix.needsUpdate = true; } continue; }
      const a = s.a * exp(-2.6 * s.t) * cos(s.t * 17), y = o.c[1] - o.half[1]; Q.setFromAxisAngle(AX.set(s.nx, 0, s.nz).normalize(), a); M.makeTranslation(-o.c[0], -y, -o.c[2]).multiply(o.m); M2.compose(V.set(o.c[0], y, o.c[2]), Q, ONE).multiply(M); o.mesh.setMatrixAt(o.i, M2); o.mesh.instanceMatrix.needsUpdate = true; }
  }
  /* broken before I came: put it on the ground without a show. Mending puts it back up. */
  function settle(id) { const e = items[id]; if (e.hit) return; const a = id * 2.4; hit(id, sin(a) * 6, cos(a) * 6, 0, true, true); for (let k = 0; k < 320 && !body(e, .02); k++); }
  function fix(id) { const e = items[id], i = active.indexOf(e); if (i >= 0) active.splice(i, 1); e.hit = e.rest = 0; e.b = null; if (e.push) { e.col.x = e.home[0]; e.col.z = e.home[1]; e.col.y = e.c[1] - 1; } e.mesh.setMatrixAt(e.i, e.m); e.mesh.instanceMatrix.needsUpdate = true; }
  const cull = (x, z, k = 1) => { for (const b of batches) b.mesh.visible = hypot(b.c.x - x, b.c.z - z) < b.dist * k + 60; };
  function reset() { active.length = shaking.length = 0; for (const e of items) if (e.hit) { e.hit = e.rest = 0; e.b = null; if (e.push) { e.col.x = e.home[0]; e.col.z = e.home[1]; e.col.y = e.c[1] - 1; } e.mesh.setMatrixAt(e.i, e.m); e.mesh.instanceMatrix.needsUpdate = true; } }
  return Object.assign(api, { add, adopt, hit, gone, settle, fix, update, cull, reset, items, active, broken: () => items.filter(e => e.hit).length });
}
