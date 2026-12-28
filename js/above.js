/* What is there, seen straight from above: a small picture of the surroundings in which every point is a height.
   It knows the true shape of every roof, so a car that jumps lands on a house instead of in it, and a helicopter can set down anywhere. */
import * as T from 'three';
const { floor, hypot } = Math, N = 96;

export function createAbove({ R, S, veg, hide, still }) {
  const soft = { value: 0 }, mat = new T.ShaderMaterial({ uniforms: { soft }, side: T.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;gl_PointSize=0.;}', fragmentShader: 'uniform float soft;varying float y;void main(){float h=clamp((y+20.)*200.,0.,65535.);gl_FragColor=vec4(floor(h/256.)/255.,mod(floor(h),256.)/255.,soft,1.);}' }), old = new T.Color();
  /* leaves are told apart from walls and roofs */
  const chunks = veg.map(([near, p, , far]) => { near.onBeforeRender = (r, s, k, g, m) => { if (m === mat) { soft.value = 1; m.uniformsNeedUpdate = true; } }; near.onAfterRender = (r, s, k, g, m) => { if (m === mat) { soft.value = 0; m.uniformsNeedUpdate = true; } }; return [near, p, far]; });
  /* one picture that follows one subject; trees = whether they are wanted */
  return function view({ span = 48, top = 54, trees = false, skip } = {}) {
    const eye = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0, 420), rt = new T.WebGLRenderTarget(N, N, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), V = { map: null, busy: false, h: null, leaf: null }; eye.up.set(0, 0, -1); let turn = 0;
    V.take = (x, y, z) => { if (V.busy) return; const back = [], off = o => { if (o && o.visible) { back.push(o); o.visible = false; } }, v = [], me = ++turn; for (const o of S.children) if (o.frustumCulled === false || o.isSprite || o.isPoints) off(o); for (const o of hide()) off(o); if (skip) off(skip);
      for (const [n, p, f] of chunks) { if (trees && hypot(p.x - x, p.z - z) < 125) { v.push([n, n.visible, f, f?.visible]); n.visible = true; if (f) f.visible = false; } else { off(n); off(f); } }
      eye.position.set(x, y + top, z); eye.lookAt(x, y, z); eye.updateMatrixWorld(); const bg = S.background, sh = R.shadowMap.autoUpdate, au = S.matrixWorldAutoUpdate, t0 = R.getRenderTarget(), a0 = R.getClearAlpha(); R.getClearColor(old); S.background = null; S.overrideMaterial = mat; R.shadowMap.autoUpdate = false; S.matrixWorldAutoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(S, eye); S.overrideMaterial = null; S.background = bg; R.shadowMap.autoUpdate = sh; S.matrixWorldAutoUpdate = au; for (const [n, a, f, b] of v) { n.visible = a; if (f) f.visible = b; } for (const o of back) o.visible = true;
      const d = new Uint8Array(N * N * 4), done = () => { V.busy = false; if (me === turn) V.map = { x, z, d }; }; if (still) { R.readRenderTargetPixels(rt, 0, 0, N, N, d); done(); } else { V.busy = true; R.readRenderTargetPixelsAsync(rt, 0, 0, N, N, d).then(done, () => { V.busy = false; }); } R.setRenderTarget(t0); R.setClearColor(old, a0); };
    V.drop = () => { V.map = null; turn++; };
    /* V.h: the height of the solid thing at this point, V.leaf: of the leaves; null where nothing is known */
    V.at = (x, z) => { V.h = V.leaf = null; const m = V.map; if (!m) return null; const i = floor((x - m.x) / span * N + N / 2), j = floor((m.z - z) / span * N + N / 2); if (i < 0 || j < 0 || i >= N || j >= N) return null; const k = (j * N + i) * 4, d = m.d; if (!d[k + 3]) return null; const h = (d[k] * 256 + d[k + 1]) / 200 - 20; if (d[k + 2] > 100) V.leaf = h; else V.h = h; return V.h; };
    return V; };
}
