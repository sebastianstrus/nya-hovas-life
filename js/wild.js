/* Walking where the world has no map of its own: on the cliffs, the skerries and the far islands one can only reach by helicopter.
   The ground is read from a small picture taken straight from above (see above.js), so one stands on what one sees. */
const { sin, cos, abs, max, min, hypot, floor } = Math;
const SEA = .55, UP = .85, DROP = 5.5;

export function createWild({ above, S, more, leaves, W, free }) {
  const V = above({ span: 48, top: 60 }), me = W.me, X = { on: false, base: null, V };
  /* leaves and branches are not something to stand on */
  const shoot = () => { if (V.busy) return; const back = []; for (const L of [S.children, more()]) for (const o of L) if (o.visible && leaves.includes(o.material)) { o.visible = false; back.push(o); } V.take(me.x, me.y, me.z); for (const o of back) o.visible = true; };
  /* the height at a point, smooth between the dots of the picture; null where nothing is known */
  X.h = (x, z) => { const q = .5, a = floor(x / q) * q, b = floor(z / q) * q, u = (x - a) / q, v = (z - b) / q; let s = 0, w = 0, lo = 1e9, hi = -1e9; for (const [i, j, k] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) { const h = V.at(a + i * q, b + j * q); if (h == null) continue; s += h * k; w += k; lo = min(lo, h); hi = max(hi, h); } if (w < .2) return null; return hi - lo > 1 ? V.at(x, z) : s / w; };
  X.enter = y => { X.on = true; if (y != null) { me.y = y; me.air = 0; me.vy = 0; } V.drop(); shoot(); };
  X.leave = () => { X.on = false; X.base = null; V.drop(); };
  /* the helicopter that waits here: while it stands there one may walk back to it */
  X.near = () => X.base && hypot(X.base.x - me.x, X.base.z - me.z) < 400;
  const ok = (x, z) => { const h = X.h(x, z); if (h == null || h < SEA) return null; const d = h - me.y; if (me.air > 0) return d > .6 ? null : h; return d > UP || d < -DROP ? null : h; };
  X.step = (dt, foot, land) => {
    const m = V.map; if (!m || hypot(m.x - me.x, m.z - me.z) > 9) shoot(); if (!V.map) return;
    const ox = me.x, oz = me.z, dx = (sin(me.h) * me.v + (me.kx || 0)) * dt, dz = (cos(me.h) * me.v + (me.kz || 0)) * dt; let g = ok(ox + dx, oz + dz);
    /* along the edge rather than over it */
    if (g != null) { me.x += dx; me.z += dz; } else if ((g = ok(ox + dx, oz)) != null) me.x += dx; else if ((g = ok(ox, oz + dz)) != null) me.z += dz; else g = X.h(ox, oz) ?? me.y;
    if (me.air > 0) { me.vy -= 11 * dt; me.y += me.vy * dt; me.air += dt; if (me.y <= g && me.vy < 0) { me.y = g; me.air = 0; me.vy = 0; foot(true); land(g); } }
    else if (g < me.y - .6) { me.air = .01; me.vy = 0; } else me.y += (g - me.y) * min(1, dt * 18);
    /* back on the map */ const f = free(me.x, me.z, me.y); if (me.air <= 0 && f != null && abs(f - me.y) < .5) X.on = false; };
  /* does the ordinary map end here, and may one go on? */
  X.over = (x, z) => { if (!X.near()) return false; const f = free(me.x, me.z, me.y); if (f != null) return false; me.x = x; me.z = z; X.on = true; if (!V.map || hypot(V.map.x - x, V.map.z - z) > 9) shoot(); return true; };
  return X; }
