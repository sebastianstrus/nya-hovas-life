/* Trees, bushes and boulders.
   Near trees are real branches with leaf cards. Far trees are pictures of those same trees, photographed from eight sides at start-up
   (octagonal impostors), so a tree does not change its shape or colour when you drive up to it. */
import * as T from 'three';
const { sin, cos, sqrt, abs, min, max, hypot, PI, floor } = Math;

/* atlas 2048x1024, top row: fir branch | broad leaves | pine needles | birch twigs; white patch bottom left for bark */
export function floraAtlas(cv, rnd, sea = {}) {
  return cv(2048, 1024, g => {
    g.clearRect(0, 0, 2048, 1024);
    const needle = (x, y, a, l, v, w, t = .92) => { g.strokeStyle = `rgb(${v},${v},${v * t | 0})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke(); };
    const twig = (x0, y0, a, len, d) => { for (let i = 0; i < len; i += 2.6) { const x = x0 + cos(a) * i, y = y0 + sin(a) * i, f = 1 - i / len * .55; for (const s of [1, -1]) needle(x, y, a + s * (.6 + rnd() * .5), (d ? 19 : 24) * f + rnd() * 7, 80 + rnd() * 140 | 0, 3.4); if (!d && i > 14 && i % 20.8 < 2.6) twig(x, y, a + (floor(i / 20.8) % 2 ? 1 : -1) * (.75 + rnd() * .2), (len - i) * .55 + 24, 1); } needle(x0, y0, a, len, 70, d ? 2 : 5); };
    twig(6, 256, 0, 486, 0);
    const leaf = (x, y, a, l, w, v, r = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${min(255, v * r) | 0},${v | 0},${v * .78 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -w, l, 0); g.quadraticCurveTo(-l * .1, w, -l, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
    for (let i = 0; i < 11; i++) { const a = i * .571 + rnd() * .3; g.strokeStyle = '#6a6250'; g.lineWidth = 3; g.beginPath(); g.moveTo(768, 256); g.quadraticCurveTo(768 + cos(a) * 90, 256 + sin(a) * 90 + 14, 768 + cos(a + .3) * 205, 256 + sin(a + .3) * 205); g.stroke(); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 270; i++) { const a = rnd() * 6.283, q = sqrt(rnd()) * 232 * (.66 + .34 * sin(a * 5 + 1)); leaf(768 + cos(a) * q, 256 + sin(a) * q, rnd() * 6.283, 14 + rnd() * 6, 10, 70 + k * 48 + rnd() * 45, .92 + rnd() * .2); }
    // pine: round tufts of long needles
    for (let k = 0; k < 24; k++) { const a = rnd() * 6.283, q = sqrt(rnd()) * 175, cx = 1280 + cos(a) * q, cy = 256 + sin(a) * q, t = 60 + k * 4; for (let i = 0; i < 90; i++) needle(cx, cy, rnd() * 6.283, 34 + rnd() * 28, t + rnd() * 85 | 0, 2.8, .96); }
    // birch: thin hanging twigs with small leaves
    for (let k = 0; k < 26; k++) { let x = 1560 + rnd() * 464, y = 20 + rnd() * 150, dx = (rnd() - .5) * 3; const n = 24 + rnd() * 22; g.strokeStyle = '#5c5148'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); const L = []; for (let i = 0; i < n; i++) { x += dx; y += 7.6; dx *= .95; g.lineTo(x, y); if (y < 486) L.push([x, y]); } g.stroke(); for (const [a, b] of L) for (const s of [1, -1]) if (a > 1552 && a < 2032) leaf(a + s * (6 + rnd() * 7), b + rnd() * 6, 1.57 - s * (.7 + rnd() * .5), 9 + rnd() * 3, 7, 105 + rnd() * 125, .95 + rnd() * .15); }
    /* bare twigs for the winter, below: a crown piece of an oak or maple, and the hanging twigs of a birch */
    { let q = 99; const r = () => (q = q * 16807 % 2147483647) / 2147483647, st = (x, y, a, l, w, v) => { g.strokeStyle = `rgb(${v},${v * .97 | 0},${v})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); const mx = x + cos(a) * l * .5, my = y + sin(a) * l * .5, b = a + (r() - .5) * .5, ex = mx + cos(b) * l * .5, ey = my + sin(b) * l * .5; g.lineTo(mx, my); g.lineTo(ex, ey); g.stroke(); return [ex, ey, b]; };
      const grow = (x, y, a, l, w, d) => { const [ex, ey, b] = st(x, y, a, l, w, 130 + r() * 90 | 0); if (d > 0) for (let i = 0; i < 3; i++) grow(ex, ey, b + (i - 1) * .62 + (r() - .5) * .3, l * (.6 + r() * .2), max(2.4, w * .66), d - 1); };
      for (let i = 0; i < 7; i++) grow(768, 768, i * .9 + r() * .4, 82, 7, 4);
      for (let k = 0; k < 34; k++) { let x = 1555 + r() * 470, y = 524 + r() * 130, dx = (r() - .5) * 3; g.strokeStyle = `rgb(${140 + r() * 60 | 0},${120 + r() * 50 | 0},${140 + r() * 50 | 0})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 40 && y < 1000; i++) { x += dx; y += 8; dx *= .95; g.lineTo(x, y); if (i % 6 === 3) { g.lineTo(x + (r() - .5) * 26, y + 22); g.moveTo(x, y); } } g.stroke(); } }
    g.fillStyle = '#fff'; g.fillRect(0, 880, 144, 144);
  });
}
const CELL = [[.004, .246, .504, .996], [.254, .496, .504, .996], [.504, .746, .504, .996], [.754, .996, .504, .996], [.254, .496, .004, .496], [.754, .996, .004, .496]];

/* alpha that keeps its coverage in the distance, soft edges through MSAA, and a breath of wind */
export const wind = { value: 0 };
export function leafMaterial(m) {
  m.alphaToCoverage = true;
  m.onBeforeCompile = q => {
    q.uniforms.wind = wind;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{vec2 o=instanceMatrix[3].xz;float k=min(1.,position.y*.09);k*=k;transformed.xz+=k*vec2(sin(wind*1.1+o.x*.11+o.y*.05),cos(wind*.9+o.y*.12))*.16+min(1.,length(position.xz)*.3)*.028*vec2(sin(wind*3.1+position.y*2.+o.x),cos(wind*2.7+position.x*3.));}
#endif`);
    q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <alphatest_fragment>', '{vec2 k=vMapUv*vec2(2048.,1024.);float l=.5*log2(max(max(dot(dFdx(k),dFdx(k)),dot(dFdy(k),dFdy(k))),1.));diffuseColor.a*=1.+l*.3;}\n#include <alphatest_fragment>');
  };
  return m;
}

/* one mesh out of solid wood and flat cards with leaves on them */
const mk = () => { const p = [], n = [], u = [], c = []; return {
    solid(g0, h) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.push(.03, .06); const k = new T.Color(typeof h === 'function' ? h(P.getY(i)) : h); c.push(k.r, k.g, k.b); } },
    card(v, cell, nf, col) { for (const t of [0, 1, 2, 0, 2, 3]) { p.push(...v[t]); n.push(...nf(v[t])); const [a, b, d, e] = CELL[cell]; u.push([a, b, b, a][t], [d, d, e, e][t]); const k = col(v[t]); c.push(k[0], k[1], k[2]); } },
    done() { const g = new T.BufferGeometry(); for (const [a, b, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, s)); return g; } }; };

export function floraGeo(rnd, touch, sea = {}) {
  const norm = (x, y, z) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler();
  const limb = (m, a, b, r0, r1, c) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new T.CylinderGeometry(r1, r0, l, 5).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a); m.solid(g, c); };

  /* ---- spruce: drooping branches in dense whorls, dark inside, fresh at the tips ---- */
  const s = mk(), H = 12; s.solid(new T.CylinderGeometry(.03, .22, H * .97, 7).translate(0, H * .485, 0), 0x3f3227);
  const fk = new T.Color(0x5b7a45), firC = p => { const r = hypot(p[0], p[2]) / max(.4, (H - p[1]) * .27), l = .24 + .76 * min(1, r) ** 1.5 * (.7 + .3 * p[1] / H); return [fk.r * l, fk.g * l, fk.b * l * .95]; }, R0 = touch ? 14 : 19;
  for (let i = 0; i < R0; i++) { const t = i / R0, y = .75 + (H - 1.1) * t ** .9, L = (H - y) * .27 * (.88 + .12 * sin(i * 2.1)) + .3, m = t > .8 ? 5 : touch ? 7 : 9; for (let b = 0; b < m; b++) { const a = b / m * 6.283 + i * 1.13 + rnd() * .35, l = L * (.8 + rnd() * .35), w = l * .4, dr = .34 + .2 * (1 - t), dx = cos(a), dz = sin(a), tilt = b % 3 ? (rnd() - .5) * .8 : (rnd() < .5 ? 1 : -1) * (1 + rnd() * .4), P = (d, o) => [dx * d - dz * o * cos(tilt), y - d * dr + (d / l) ** 2 * l * .16 + o * sin(tilt), dz * d + dx * o * cos(tilt)]; s.card([P(0, -w), P(l, -w), P(l, w), P(0, w)], 0, q => norm(q[0] * .85, .62, q[2] * .85), firC); } }
  for (const a of [0, 2.1, 4.2]) { const dx = cos(a) * .32, dz = sin(a) * .32; s.card([[-dx, H - 1.4, -dz], [dx, H - 1.4, dz], [dx, H + .2, dz], [-dx, H + .2, -dz]].map((v, i, A) => A[(i + 1) % 4]), 0, q => norm(q[0], .6, q[2]), firC); }

  let gi = 0;
  /* leaf cards scattered over the shell of a cluster */
  const cluster = (m, [x, y, z, r], n, cell0, col0, sz, flat = .8, Y0 = 2, Y1 = 9) => { const lf = Y0 === 2 || Y0 === 2.6, bare = lf && sea.bare, cell = bare ? cell0 === 3 ? 5 : 4 : cell0, k = new T.Color(bare ? cell0 === 3 ? 0x9c8a80 : 0x9a8f86 : lf && sea.gold ? cell0 === 3 ? 0xc9a13a : (gi++ % 3 ? 0xb9762c : 0xa8522a) : lf && sea.fresh ? col0 : col0); if (lf && sea.fresh) k.lerp(new T.Color(0x9fc04e), .55); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, h = 1 - 2 * (i + .5) / n, q = sqrt(1 - h * h), d = r * (.55 + .4 * rnd()), cx = x + cos(a) * q * d, cy = y + h * d * flat, cz = z + sin(a) * q * d, w = r * sz * (.8 + rnd() * .4); E.set((rnd() - .5) * 1.5, rnd() * 6.283, cell0 === 3 ? (rnd() - .5) * 1.1 : rnd() * 6.283); if (cell0 === 3) E.x *= .5; Q.setFromEuler(E); const t = .85 + rnd() * .3; if (bare && i % 5 > 2) continue;
    m.card([[-w, -w], [w, -w], [w, w], [-w, w]].map(([X, Y]) => { V.set(X, Y, 0).applyQuaternion(Q); return [cx + V.x, cy + V.y, cz + V.z]; }), cell, v => { const g = norm(v[0], (v[1] - (Y0 + Y1) / 2) * .8 + 1, v[2]), c = norm(v[0] - x, v[1] - y + .3, v[2] - z); return norm(g[0] + c[0], g[1] + c[1], g[2] + c[2]); }, v => { const e = min(1, hypot(v[0] - x, (v[1] - y) / flat, v[2] - z) / r), l = t * (.3 + .4 * e + .32 * (v[1] - Y0) / (Y1 - Y0)) * (.82 + .18 * (v[1] - y) / r); return [k.r * l, k.g * l, k.b * l]; }); } };

  /* ---- Scots pine: bare orange trunk, layered crown ---- */
  const pn = mk(), PH = 13; pn.solid(new T.CylinderGeometry(.07, .23, PH * .9, 7).translate(0, PH * .45, 0), y => y > PH * .42 ? 0xa3623a : 0x5d4a3c);
  for (const [x, y, z, r] of [[.9, 7, .7, 1.05], [-1.3, 7.9, .5, 1.25], [.6, 8.6, -1.3, 1.3], [1.6, 9.4, .5, 1.35], [-.9, 9.9, -.9, 1.4], [-.8, 10.7, 1.1, 1.3], [.8, 11.3, .1, 1.35], [-.1, 12.2, -.2, 1.15]]) { limb(pn, [0, y - .9, 0], [x * .9, y, z * .9], .07, .03, 0x8f5a3a); cluster(pn, [x, y, z, r], touch ? 12 : 19, 2, 0x6e8a5a, .62, .55, 6, 13); }

  /* ---- birch: white bark with dark marks, light hanging foliage ---- */
  const d = mk(), D = 10.5; d.solid(new T.CylinderGeometry(.05, .15, D * .86, 8, 22).translate(0, D * .43, 0), y => sin(y * 7.3) + sin(y * 17.1) > 1.15 || y < .5 ? 0x3c3834 : 0xd6d2c8);
  for (let i = 0; i < 13; i++) { const a = i * 2.4, y = 3 + i * .5, r = 1.5 * sin((i + 2) / 15 * PI) + .5, x = cos(a) * r * .75, z = sin(a) * r * .75; limb(d, [0, y - .6, 0], [x, y + .5, z], .04, .015, 0x8d857a); cluster(d, [x, y + .3, z, .62 + r * .3], touch ? 6 : 9, i % 3 ? 3 : 1, i % 2 ? 0x7f9a50 : 0x93aa5e, .74, .95, 2, D); }
  cluster(d, [0, D - 1, 0, .9], 10, 3, 0x93aa5e, .8, 1.2, 2, D);

  /* ---- oak and maple: broad crown built from clumps, with light and shade between them ---- */
  const o = mk(), OH = 9.5; o.solid(new T.CylinderGeometry(.12, .25, 4.4, 8).translate(0, 2.2, 0), 0x5c5043);
  for (let i = 0; i < 15; i++) { const a = i * 2.4, v = (i + .5) / 15, y = 3.7 + v * 4.7, r = 2.15 * sqrt(max(.06, 1 - ((y - 5.7) / 3.3) ** 2)), x = cos(a) * r, z = sin(a) * r; if (i % 2) limb(o, [0, 2.8 + v * 1.6, 0], [x * .8, y, z * .8], .09, .03, 0x5c5043); cluster(o, [x, y, z, 1.25 + rnd() * .3], touch ? 9 : 15, 1, i % 3 ? 0x7f9a48 : 0x8ca552, .58, .82, 2.6, OH); }
  cluster(o, [0, 6.4, 0, 1.9], 12, 1, 0x5e7436, .6, .9, 2.6, OH);

  const b = mk(); for (const [x, y, z, r] of [[0, .55, 0, .75], [.62, .45, .2, .58], [-.5, .42, .35, .55], [.1, .4, -.55, .52]]) cluster(b, [x, y, z, r], touch ? 7 : 11, 1, 0x7f9550, .62, .8, 0, 1.3);
  return { fir: s.done(), pine: pn.done(), birch: d.done(), oak: o.done(), bush: b.done() };
}

/* photographs every tree from eight sides and returns a billboard for each */
export function impostors(R, map, geos, std, touch) {
  const N = 8, Cw = touch ? 128 : 256, Ch = Cw * 2, rows = geos.length, rt = new T.WebGLRenderTarget(Cw * N, Ch * rows, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, samples: touch ? 0 : 4, anisotropy: 4 }), sc = new T.Scene(), cam = new T.OrthographicCamera(), m = new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: .35, side: T.DoubleSide, fog: false }), mesh = new T.Mesh(geos[0], m), old = R.getClearColor(new T.Color()), oa = R.getClearAlpha(), ac = R.autoClear;
  sc.add(mesh); R.setClearColor(0x2c3a1c, 0); R.setRenderTarget(rt); R.clear(); R.autoClear = false;
  const out = geos.map((g, k) => { g.computeBoundingBox(); const b = g.boundingBox, hw = max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.04, y0 = -.1, y1 = b.max.y + .1; mesh.geometry = g; Object.assign(cam, { left: -hw, right: hw, bottom: y0, top: y1, near: .1, far: 60 }); cam.updateProjectionMatrix();
    for (let i = 0; i < N; i++) { const a = i / N * 2 * PI; cam.position.set(sin(a) * 30, 0, cos(a) * 30); cam.lookAt(0, 0, 0); rt.viewport.set(i * Cw, k * Ch, Cw, Ch); rt.scissor.set(i * Cw, k * Ch, Cw, Ch); rt.scissorTest = true; R.setRenderTarget(rt); R.render(sc, cam); }
    const q = new T.PlaneGeometry(2 * hw, y1 - y0).translate(0, (y0 + y1) / 2, 0), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, .01 + uv.getX(i) * .98, (k + .004 + uv.getY(i) * .992) / rows); q.computeBoundingSphere(); return q; });
  R.setRenderTarget(null); R.setClearColor(old, oa); R.autoClear = ac; rt.texture.anisotropy = 4;
  const mat = std({ map: rt.texture, alphaTest: .4, roughness: 1, side: T.DoubleSide }); mat.alphaToCoverage = true;
  mat.onBeforeCompile = q => {
    const face = `vec3 io=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,idl=(cameraPosition-io)*mat3(instanceMatrix);idl.y=0.;idl=normalize(idl+vec3(1e-5,0.,0.));vec3 irt=vec3(idl.z,0.,-idl.x);`;
    q.vertexShader = q.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n${face}\n{float f=floor(atan(idl.x,idl.z)/6.2831853*${N}.+.5);vMapUv=vec2((uv.x+mod(f+${N}.,${N}.))/${N}.,uv.y);}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=normalize(idl*.7+irt*position.x*.32+vec3(0.,.62,0.));`).replace('#include <begin_vertex>', 'vec3 transformed=irt*position.x+vec3(0.,position.y,0.);');
    q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <alphatest_fragment>', `{vec2 k=vMapUv*vec2(${Cw * N}.,${Ch * rows}.);float l=.5*log2(max(max(dot(dFdx(k),dFdx(k)),dot(dFdy(k),dFdy(k))),1.));diffuseColor.a*=1.+min(l,5.)*.22;diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,1.12)*.5;}\n#include <alphatest_fragment>`);
  };
  return { geos: out, mat };
}

/* ---------- granite boulders ---------- */
export function rockGeo(rnd, detail) {
  const g = new T.IcosahedronGeometry(1, detail), P = g.attributes.position, cuts = Array.from({ length: 11 }, () => { const a = rnd() * 6.283, y = rnd() * 1.7 - .7, q = sqrt(max(0, 1 - y * y)); return [cos(a) * q, y, sin(a) * q, .62 + rnd() * .33]; }), ph = rnd() * 50, map = new Map(), V = [];
  const n3 = (x, y, z) => sin(x * 2.1 + ph) * cos(y * 2.7 - ph) + sin(z * 2.4 + x * 1.3 + ph * 2) * .7, sx = 1.15 + rnd() * .3, sy = .72 + rnd() * .18;
  for (let i = 0; i < P.count; i++) { const key = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); let r = map.get(key); if (!r) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let s = Math.exp(-14 * 1.02); for (const [a, b, c, d] of cuts) { const t = x * a + y * b + z * c; if (t > .05) s += Math.exp(-14 * d / t); } let q = -Math.log(s) / 14; q *= 1 + .035 * n3(x * 2, y * 2, z * 2) + .016 * n3(x * 6, y * 6, z * 6) + .007 * n3(x * 15, y * 15, z * 15); r = { i: V.length, p: [x * q * sx, y * q * sy, z * q] }; V.push([0, 0, 0]); map.set(key, r); } P.setXYZ(i, ...r.p); P.array[i * 3] = r.p[0]; g.userData.k ||= []; g.userData.k[i] = r.i; }
  // smooth normals, merged by position
  const k = g.userData.k, N = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const n = V[k[i + j]]; n[0] += b.x; n[1] += b.y; n[2] += b.z; } } for (let i = 0; i < P.count; i++) { a.set(...V[k[i]]).normalize(); N.setXYZ(i, a.x, a.y, a.z); } g.userData = {}; g.deleteAttribute('uv'); return g;
}
export function rockMaterial(std, tex, cv, rnd, moss = .82) {
  const G = tex(cv(1024, 1024, g => { g.fillStyle = '#8f8a83'; g.fillRect(0, 0, 1024, 1024); const wrap = f => { for (const u of [-1024, 0, 1024]) for (const v of [-1024, 0, 1024]) { g.save(); g.translate(u, v); f(); g.restore(); } };
    for (let i = 0; i < 70; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 60 + rnd() * 160, c = rnd() < .5 ? '60,56,54' : '214,200,184'; wrap(() => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},.2)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    for (let i = 0; i < 52000; i++) { const t = rnd(); g.fillStyle = t < .3 ? `rgba(38,36,36,${.3 + rnd() * .5})` : t < .62 ? `rgba(232,224,212,${.2 + rnd() * .5})` : t < .8 ? `rgba(176,136,116,${.25 + rnd() * .35})` : `rgba(120,118,116,.5)`; const r = 1 + rnd() * 3.4; g.fillRect(rnd() * 1024, rnd() * 1024, r, r * (.6 + rnd())); }
    for (let i = 0; i < 9; i++) { let x = rnd() * 1024, y = rnd() * 1024, a = rnd() * 6.283; const pts = [[x, y]]; for (let k = 0; k < 40; k++) { a += (rnd() - .5) * .7; x += cos(a) * 15; y += sin(a) * 15; pts.push([x, y]); } wrap(() => { for (const [c, w, o] of [['rgba(28,25,23,.75)', 3.2, 0], ['rgba(240,232,220,.3)', 1.6, 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([p, q], j) => g[j ? 'lineTo' : 'moveTo'](p + o, q + o)); g.stroke(); } }); }
    for (let i = 0; i < 60; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 8 + rnd() * 22, c = rnd() < .6 ? '196,200,186' : '66,68,62'; for (let j = 0; j < 40; j++) { const a = rnd() * 6.283, d = sqrt(rnd()) * r; g.fillStyle = `rgba(${c},.4)`; g.beginPath(); g.arc(x + cos(a) * d, y + sin(a) * d, 1.5 + rnd() * 3.5, 0, 7); g.fill(); } } }));
  const m = std({ roughness: .93 });
  m.onBeforeCompile = s => { s.uniforms.gr = { value: G };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 rp,rn;varying float rh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;rn=normalize(mat3(instanceMatrix)*normal);rh=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D gr;varying vec3 rp,rn;varying float rh;
vec3 tri(float k,vec3 w){return texture2D(gr,rp.zy*k).rgb*w.x+texture2D(gr,rp.xz*k).rgb*w.y+texture2D(gr,rp.xy*k).rgb*w.z;}float rl;`)
      .replace('#include <map_fragment>', `vec3 rw=pow(abs(normalize(rn)),vec3(5.));rw/=rw.x+rw.y+rw.z;vec3 ra=tri(.42,rw),rb=tri(1.7,rw),rc=tri(.11,rw);vec3 rk=ra*mix(vec3(1.),rb*2.1,.55)*mix(.7,1.25,smoothstep(.15,.4,rc.g));rl=dot(ra,vec3(.33))*.8+dot(rb,vec3(.33))*.35;
float up=normalize(rn).y,ms=smoothstep(.38,.72,up+(rc.r-.28)*1.7+(ra.g-.27)*.9);vec3 moss=mix(vec3(.052,.075,.018),vec3(.17,.2,.055),smoothstep(.12,.42,rb.g+ra.r*.3));ms*=smoothstep(0.,.5,${moss.toFixed(2)});rk=mix(rk,moss,ms*${moss.toFixed(2)});rl=mix(rl,rb.g*1.2,ms);
float ft=smoothstep(.16,-.32,rh);rk*=mix(vec3(1.),vec3(.42,.41,.36),ft);diffuseColor.rgb*=rk*1.12;`)
      .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(rl),hy=dFdy(rl),fade=smoothstep(45.,8.,length(vViewPosition));vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-gd*.055*fade);}`); };
  m.customProgramCacheKey = () => 'rock' + moss;
  return m;
}
export const leafUV = t => [[CELL[1][0], CELL[1][1], CELL[1][1], CELL[1][0]][t], [.504, .504, .996, .996][t]];

/* ---------- an old apple tree: a short leaning trunk, crooked limbs, leaves at the ends of the twigs and apples hanging below them ---------- */
export function appleTree(touch) {
  let sd = 4711; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, V3 = (x, y, z) => new T.Vector3(x, y, z), m = mk(), tips = [], UP = V3(0, 1, 0), C0 = V3(.1, 2.75, 0);
  /* a bent, tapering limb: rings along a curve, so that the pieces join without steps */
  const limb = (P, r0, r1, n) => { const c = new T.CatmullRomCurve3(P), k = (P.length - 1) * (touch ? 2 : 3), g = new T.TubeGeometry(c, k, 1, n, false), q = g.attributes.position, v = V3(0, 0, 0); for (let i = 0; i <= k; i++) { const o = c.getPointAt(i / k), r = r0 + (r1 - r0) * i / k; for (let j = 0; j <= n; j++) { const a = i * (n + 1) + j; v.fromBufferAttribute(q, a).sub(o).multiplyScalar(r * (1 + (r0 > .05 ? .1 * sin(j * 2.4 + i) : 0))).add(o); q.setXYZ(a, v.x, v.y, v.z); } } g.computeVertexNormals(); m.solid(g, r0 > .05 ? y => sin(y * 23) + sin(y * 9.7) > .9 ? 0x5a4d42 : 0x75675a : 0x5b4a3c); };
  const grow = (o, d, l, r, k) => { const P = [o.clone()], e = d.clone(); for (let i = 0; i < 3; i++) { e.add(V3((R() - .5) * .55, (R() - .4) * .4, (R() - .5) * .55)).normalize(); P.push(P[i].clone().addScaledVector(e, l / 3)); } limb(P, r, r * .55, k ? 6 : 4); const end = P[3]; if (!k) { tips.push([end, e], [P[2], e]); return; } if (k < 3) tips.push([P[2], e]); const n = k === 2 ? 4 : 3; for (let i = 0; i < n; i++) { const s = V3(R() - .5, .12 + R() * .3, R() - .5).normalize(), q = i && k > 1 ? P[2] : end; grow(q, e.clone().multiplyScalar(.75).add(s.multiplyScalar(.95)).normalize(), l * (.62 + R() * .16), r * .55, k - 1); } };
  limb([V3(0, -.25, 0), V3(.02, .1, 0), V3(.1, .75, .05), V3(.08, 1.4, 0)], .2, .13, 9); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4; m.solid(new T.ConeGeometry(.09, .34, 5).rotateX(.55).rotateY(a).translate(sin(a) * .13, .08, cos(a) * .13), 0x5a4d42); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + R() * .5; grow(V3(.09, 1.18 + i * .06, .02), V3(cos(a) * .95, .62 + R() * .5, sin(a) * .95).normalize(), .95 + R() * .2, .085, 2); }
  /* leaves: small sprays round every twig, darker inside the crown and below */
  const Q = new T.Quaternion(), E = new T.Euler(), v = V3(0, 0, 0), G = [new T.Color(0x86a24a), new T.Color(0x76933f), new T.Color(0x97ad55)], far = max(...tips.map(([p]) => p.distanceTo(C0)));
  for (const [p, d] of tips) for (let i = 0; i < (touch ? 3 : 5); i++) { const w = .2 + R() * .12, c = p.clone().addScaledVector(d, (R() - .35) * .34).add(V3(R() - .5, R() - .45, R() - .5).multiplyScalar(.36)), k = G[floor(R() * 3)], s = .88 + R() * .24; Q.setFromEuler(E.set((R() - .5) * 2.2, R() * 6.283, R() * 6.283));
    m.card([[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => { v.set(x, y, 0).applyQuaternion(Q).add(c); return [v.x, v.y, v.z]; }), 1, q => { const n = V3(...q).sub(C0).normalize().add(V3(...q).sub(p).multiplyScalar(1.2)).add(V3(0, .35, 0)).normalize(); return [n.x, n.y, n.z]; }, q => { const o = min(1, hypot(q[0] - C0.x, q[1] - C0.y, q[2] - C0.z) / far), l = s * (.3 + .5 * o * o + .26 * min(1, max(0, (q[1] - 1.5) / 2.6))); return [k.r * l, k.g * l, k.b * l]; }); }
  /* apples: a hollow at both ends, a stalk, a red cheek towards the light and yellow-green in the shade */
  const L = [], ag = new T.LatheGeometry([[.001, -.041], [.014, -.046], [.03, -.041], [.045, -.022], [.052, .004], [.05, .026], [.038, .042], [.022, .046], [.01, .04], [.001, .031]].map(p => new T.Vector2(...p)), touch ? 9 : 14), red = new T.Color(0xb3201c), deep = new T.Color(0x7d1216), yel = new T.Color(0xc9b24a), c = new T.Color(), hang = [];
  const apple = (x, y, z, s, tilt, stalk) => { const g = ag.clone().rotateY(R() * 6.283).rotateX(tilt).scale(s, s, s).translate(x, y, z), P = g.attributes.position, C = [], ph = R() * 6.283, ripe = .58 + R() * .5; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i) - z, P.getX(i) - x), h = (P.getY(i) - y) / s / .05, k = min(1, max(0, ripe + .42 * cos(a - ph) + .22 * h + .07 * sin(a * 11 + ph))); c.copy(yel).lerp(red, k).lerp(deep, max(0, k - .75) * 1.4); C.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); L.push(g.toNonIndexed()); if (stalk) { const q = new T.CylinderGeometry(.0035, .0045, .07, 4).translate(x, y + .06 * s, z), D = []; for (let i = 0; i < q.attributes.position.count; i++) D.push(.16, .1, .06); q.setAttribute('color', new T.Float32BufferAttribute(D, 3)); L.push(q.toNonIndexed()); } };
  for (const [p] of [...tips].sort(() => R() - .5)) { if (hang.length >= (touch ? 38 : 64)) break; if (p.distanceTo(C0) < far * .5 || p.y < 1.35) continue; const n = R() < .35 ? 2 : 1; for (let i = 0; i < n; i++) { const o = p.clone().sub(C0).setY(0).normalize().multiplyScalar(.1 + R() * .12), q = p.clone().add(o).add(V3((R() - .5) * .12, -.13 - R() * .1, (R() - .5) * .12)); if (hang.some(h => h.distanceTo(q) < .115)) continue; hang.push(q); apple(q.x, q.y, q.z, .92 + R() * .28, (R() - .5) * .5, 1); } }
  const fallen = []; for (let i = 0; i < 9; i++) { const a = R() * 6.283, r = .7 + R() * 1.3; fallen.push([cos(a) * r, sin(a) * r]); }
  return { wood: m.done(), apples: L, fallen, apple: (x, y, z) => { const n = L.length; apple(x, y, z, .95, 1 + R(), 0); return L.splice(n); }, n: hang.length };
}
