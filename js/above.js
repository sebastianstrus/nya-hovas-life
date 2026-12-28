/* What is there, seen straight from above: a small picture of the surroundings in which every point is a height.
   It knows the true shape of every roof, so a car that jumps lands on a house instead of in it, and a helicopter can set down anywhere. */
import * as T from 'three';
const { floor, hypot } = Math, N = 96;

export function createAbove({ R, S, veg, hide, still }) {
  const soft = { value: 0 }, mat = new T.ShaderMaterial({ uniforms: { soft }, side: T.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;gl_PointSize=0.;}', fragmentShader: 'uniform float soft;varying float y;void main(){float h=clamp((y+20.)*200.,0.,65535.);gl_FragColor=vec4(floor(h/256.)/255.,mod(floor(h),256.)/255.,soft>.5?1.:gl_FrontFacing?0.:.3,1.);}' }), old = new T.Color();
  /* leaves are told apart from walls and roofs */
  const chunks = veg.map(([near, p, , far]) => { near.onBeforeRender = (r, s, k, g, m) => { if (m === mat) { soft.value = 1; m.uniformsNeedUpdate = true; } }; near.onAfterRender = (r, s, k, g, m) => { if (m === mat) { soft.value = 0; m.uniformsNeedUpdate = true; } }; return [near, p, far]; });
  /* one picture that follows one subject; trees = whether they are wanted */
  /* top: how high above the subject the picture is taken, so what lies higher still is not in it; rise = looking up instead of down */
  function view({ span = 48, top = 54, trees = false, skip, rise = false } = {}) {
    const eye = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0, 420), rt = new T.WebGLRenderTarget(N, N, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), V = { map: null, busy: false, h: null, leaf: null }; eye.up.set(0, 0, -1); let turn = 0;
    V.take = (x, y, z, then) => { if (V.busy) return; const back = [], off = o => { if (o && o.visible) { back.push(o); o.visible = false; } }, v = [], me = ++turn; for (const o of S.children) if (o.frustumCulled === false || o.isSprite || o.isPoints) off(o); for (const o of hide()) off(o); if (skip) off(skip);
      for (const [n, p, f] of chunks) { if (trees && hypot(p.x - x, p.z - z) < 125) { v.push([n, n.visible, f, f?.visible]); n.visible = true; if (f) f.visible = false; } else { off(n); off(f); } }
      eye.position.set(x, y + top, z); eye.lookAt(x, y + (rise ? 200 : -200), z); eye.updateMatrixWorld(); const bg = S.background, sh = R.shadowMap.autoUpdate, au = S.matrixWorldAutoUpdate, t0 = R.getRenderTarget(), a0 = R.getClearAlpha(); R.getClearColor(old); S.background = null; S.overrideMaterial = mat; R.shadowMap.autoUpdate = false; S.matrixWorldAutoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(S, eye); S.overrideMaterial = null; S.background = bg; R.shadowMap.autoUpdate = sh; S.matrixWorldAutoUpdate = au; for (const [n, a, f, b] of v) { n.visible = a; if (f) f.visible = b; } for (const o of back) o.visible = true;
      const d = new Uint8Array(N * N * 4), done = () => { V.busy = false; if (me === turn) V.map = { x, z, d }; then?.(d); }; if (still) { R.readRenderTargetPixels(rt, 0, 0, N, N, d); done(); } else { V.busy = true; R.readRenderTargetPixelsAsync(rt, 0, 0, N, N, d).then(done, () => { V.busy = false; then?.(null); }); } R.setRenderTarget(t0); R.setClearColor(old, a0); };
    V.drop = () => { V.map = null; turn++; };
    /* V.h: the height of the solid thing at this point, V.leaf: of the leaves; null where nothing is known */
    V.at = (x, z) => { V.h = V.leaf = null; V.front = true; const m = V.map; if (!m) return null; const i = floor((rise ? m.x - x : x - m.x) / span * N + N / 2), j = floor((m.z - z) / span * N + N / 2); if (i < 0 || j < 0 || i >= N || j >= N) return null; const k = (j * N + i) * 4, d = m.d; if (!d[k + 3]) return null; const h = (d[k] * 256 + d[k + 1]) / 200 - 20; if (d[k + 2] > 100) V.leaf = h; else V.h = h; /* false: the back of a surface, so the picture was taken from inside something */ V.front = d[k + 2] < 40; return V.h; };
    return V; }

  /* Every roof in the game, square by square. A square is pictured once, well before anybody gets there, and then kept.
     houses: [id, outline]; ground: height of the earth; before: makes everything visible that is usually hidden far away; loose: places where something movable stands */
  view.roofs = ({ houses, ground, before, loose, leaves }) => {
    const SPAN = 48, V = view({ span: SPAN, top: 90 }), want = new Map(), tiles = new Map(), Q = { tiles, want, n: 0 }, key = (i, j) => i * 10000 + j, fl = v => floor(v / SPAN), inside = (x, z, P) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) q = !q; } return q; };
    for (const P of houses) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } for (let i = fl(x0 - 2); i <= fl(x1 + 2); i++) for (let j = fl(z0 - 2); j <= fl(z1 + 2); j++) { const k = key(i, j); (want.get(k) || want.set(k, { i, j, L: [], tries: 0, at: -99 }).get(k)).L.push({ P, x0, x1, z0, z1 }); } }
    const shoot = (w, now) => { w.at = now; w.tries++; w.going = true; const cx = (w.i + .5) * SPAN, cz = (w.j + .5) * SPAN, back = []; before(cx, cz); for (const o of S.children) if (o.visible && leaves.includes(o.material)) { o.visible = false; back.push(o); }
      V.take(cx, ground(cx, cz), cz, d => { w.going = false; if (!d) return; Q.n++; const h = new Int16Array(N * N), house = new Uint8Array(N * N), raw = new Float32Array(N * N); let foot = 0, low = 0; const near = loose(cx, cz, SPAN);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = cx + ((i + .5) / N - .5) * SPAN, z = cz - ((j + .5) / N - .5) * SPAN, g = ground(x, z); raw[k] = d[k * 4 + 3] ? (d[k * 4] * 256 + d[k * 4 + 1]) / 200 - 20 : -99; for (const b of w.L) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(x, z, b.P)) { house[k] = 1; break; } if (house[k]) { foot++; if (raw[k] < g - .5) low++; } if (raw[k] < g + (house[k] ? .15 : 1.6) || !house[k] && near.some(q => hypot(q.x - x, q.z - z) < 3)) raw[k] = -99; }
        /* posts, wires and signs are too thin to stand on */
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, v = raw[k]; if (v < -90) continue; if (!house[k]) { let n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const u = i + a, t = j + b; if (u < 0 || t < 0 || u >= N || t >= N || Math.abs(raw[t * N + u] - v) < .9) n++; } if (n < 9) continue; } h[k] = Math.round(v * 100); }
        tiles.set(key(w.i, w.j), { h, house }); w.done = low < foot * .4 || w.tries > 3; }); for (const o of back) o.visible = true; };
    /* what lies ahead of (x, z): nearest first */
    Q.step = (x, z, r, now) => { for (let guard = 0; guard < 40; guard++) { if (V.busy) return; let best = null, b = r; for (let i = fl(x - r); i <= fl(x + r); i++) for (let j = fl(z - r); j <= fl(z + r); j++) { const w = want.get(key(i, j)); if (!w || w.done || w.going || now - w.at < 4) continue; const dx = Math.max(0, i * SPAN - x, x - (i + 1) * SPAN), dz = Math.max(0, j * SPAN - z, z - (j + 1) * SPAN), d = hypot(dx, dz); if (d < b) { b = d; best = w; } } if (!best) return; shoot(best, now); if (!still) return; } };
    let k0 = null, t0 = null; const cell = (x, z) => { const i = fl(x), j = fl(z), k = key(i, j); if (k !== k0 || !t0) { k0 = k; t0 = tiles.get(k); } if (!t0) return -1; return Math.min(N - 1, floor((1 - (z / SPAN - j)) * N)) * N + Math.min(N - 1, floor((x / SPAN - i) * N)); };
    Q.at = (x, z) => { const k = cell(x, z); if (k < 0) return null; const v = t0.h[k]; return v ? v / 100 : null; }; Q.house = (x, z) => { const k = cell(x, z); return k >= 0 && t0.house[k] === 1; };
    return Q; };
  return view;
}
