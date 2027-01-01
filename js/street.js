/* Street life: fences, shopfronts and signs, cafe terraces, crossings, bus stops. Uses the shared helpers passed in as `env`. */
import * as T from 'three';
import { leafUV } from './flora.js';
import { ROOM, KIND } from './interior.js';
import { junction } from './crossing.js';
import { bassasPlan, binGeo } from './bassas.js';
const { sin, cos, abs, min, max, hypot, atan2, floor, round, ceil, PI } = Math;
const col = h => new T.Color(h);

/* Merge geometries into one, keeping uv, vertex colour and one material group per material index */
export function join(list) {
  const pos = [], nor = [], uv = [], clr = [], out = new T.BufferGeometry(); let start = 0;
  for (const mi of [...new Set(list.map(l => l[2] || 0))].sort()) {
    for (const [g0, c, m = 0] of list) { if (m !== mi) continue; const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = col(c); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); clr.push(k.r, k.g, k.b); } }
    out.addGroup(start, pos.length / 3 - start, mi); start = pos.length / 3;
  }
  for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', clr, 3]]) out.setAttribute(n, new T.Float32BufferAttribute(a, s));
  return out;
}
const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z), cyl = (r, R, h, n, x = 0, y = 0, z = 0) => new T.CylinderGeometry(r, R, h, n).translate(x, y, z);

/* ---------- shop interiors: a room is traced behind each pane, so shelves and lamps shift as you drive past ---------- */
export const shopU = { value: .9 };
export function glaze(mat, kind = 0) {
  mat.onBeforeCompile = s => {
    s.uniforms.shopU = shopU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 iwp,iwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\niwp=(modelMatrix*vec4(position,1.)).xyz;iwn=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float shopU;varying vec3 iwp,iwn;' + ROOM).replace('#include <emissivemap_fragment>', `{vec4 em=texture2D(emissiveMap,vEmissiveMapUv);float gl=smoothstep(.05,.2,max(em.r,em.g));if(gl>0.){vec3 V=normalize(iwp-cameraPosition),n=normalize(iwn);vec3 tg=normalize(cross(vec3(0.,1.,0.),n));vec2 q=vMapUv*4.;vec2 id=floor(iwp.xz/4.6);
float sd=ih(vec2(floor(q.x*.5),floor(dot(iwp,tg)/40.)));vec3 rd=vec3(dot(V,tg),V.y,-dot(V,n));float far=smoothstep(130.,70.,length(iwp-cameraPosition));
vec3 c=far>0.?room(fract(q),rd,sd,${kind.toFixed(1)}):vec3(0.);c=mix(vec3(.5,.4,.3),c,far);totalEmissiveRadiance=c*shopU*gl;diffuseColor.rgb*=1.-.94*gl;}}`);
  }; mat.customProgramCacheKey = () => 'glaze' + kind; mat.needsUpdate = true; return mat;
}

/* make every triangle of a flat, non-indexed mesh face the sky */
export function upward(g) { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i += 3) if ((P.getZ(i + 1) - P.getZ(i)) * (P.getX(i + 2) - P.getX(i)) - (P.getX(i + 1) - P.getX(i)) * (P.getZ(i + 2) - P.getZ(i)) < 0) { for (const A of [P, U]) { const a = [], n = A.itemSize; for (let k = 0; k < n; k++) { a[k] = A.array[(i + 1) * n + k]; A.array[(i + 1) * n + k] = A.array[(i + 2) * n + k]; A.array[(i + 2) * n + k] = a[k]; } } } return g; }

export function buildStreet(env) {
  const { S, std, cv, tex, inst, breakables: B, big, gy, cell, rdAt, inGap, put, world, paint, flat, white, nightMats, leafM, touch, rnd, bxM, paths, shopGlass } = env;
  const cq = 0, metal = std({ vertexColors: true, metalness: .55, roughness: .45 }), wood = std({ vertexColors: true, roughness: .82 }), M4 = T.Matrix4;

  /* ===== fences ===== */
  const mesh = tex(cv(256, 256, g => { g.clearRect(0, 0, 256, 256); g.lineWidth = 7; for (const [c, o] of [['#6f777b', 3], ['#dfe4e6', 0]]) { g.strokeStyle = c; for (let i = -2; i <= 6; i++) for (const d of [1, -1]) { g.beginPath(); g.moveTo(i * 64 + o, -8 + o); g.lineTo(i * 64 + d * 272 + o, 264 + o); g.stroke(); } } })); mesh.anisotropy = 16;
  const chainM = std({ map: mesh, color: 0xc4cbce, metalness: .5, roughness: .5, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: .95 }), L0 = 2.8;
  const pane = (h, u, v) => { const g = new T.PlaneGeometry(1, h).translate(0, h / 2, 0), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
  const bar = (w, h, d, x, y, z = 0) => box(w / L0, h, d, x / L0, y, z), F = {};
  const post = (h, r, x = -L0 / 2) => bar(r * 2, h + .5, r * 2, x, h / 2 - .2);
  F[0] = { kind: 'chain', mat: [chainM, metal], h: 1.55, mass: .8, drag: .93, sound: 'metal', shadow: false, dist: 330, geo: join([[pane(1.5, 7, 3.75), 0xffffff, 0], [post(1.55, .03), 0x9ba3a6, 1], [bar(L0, .04, .04, 0, 1.53), 0x9ba3a6, 1], [bar(L0, .02, .02, 0, .06), 0x9ba3a6, 1]]) };
  const pales = []; for (let i = 0; i < 11; i++) pales.push([bar(.1, .92 - (i % 2) * .04, .022, -L0 / 2 + .16 + i * .254, .54), 0xffffff]);
  F[1] = { kind: 'picket', mat: wood, h: 1, mass: .7, drag: .95, sound: 'wood', dist: 230, tint: [0xf4f2ec, 0xf4f2ec, 0xe9e4d8, 0xd9dcd9], geo: join([...pales, [bar(L0, .08, .035, 0, .3, -.03), 0xe6e4de], [bar(L0, .08, .035, 0, .78, -.03), 0xe6e4de], [post(1, .05), 0xffffff]]) };
  const slats = []; for (let i = 0; i < 8; i++) slats.push([bar(L0, .13, .025, 0, .2 + i * .165), i % 2 ? 0xffffff : 0xefe6de]);
  F[2] = { kind: 'slat', mat: wood, h: 1.45, mass: 1, drag: .92, sound: 'wood', dist: 230, tint: [0x6a4a34, 0x7c3527, 0x5a5048, 0x8a6a4c, 0x3e3c3a], geo: join([...slats, [post(1.5, .06), 0xe0d6cc]]) };
  const boards = []; for (let i = 0; i < 10; i++) boards.push([bar(.25, 1.55, .022, -L0 / 2 + .16 + i * .277, .86, i % 2 ? .025 : 0), i % 3 ? 0xffffff : 0xeee8e2]);
  F[4] = { kind: 'board', mat: wood, h: 1.65, mass: 1.1, drag: .92, sound: 'wood', dist: 230, tint: [0x8e9192, 0x6d6f70, 0xa39a8c, 0x4e4f50], geo: join([...boards, [bar(L0, .09, .04, 0, .4, -.04), 0xd8d2ca], [bar(L0, .09, .04, 0, 1.4, -.04), 0xd8d2ca], [post(1.65, .055), 0xf2ece4]]) };
  F[5] = { ...F[0], kind: 'ballnet', h: 3, geo: join([[pane(2.95, 7.5, 7.4), 0xffffff, 0], [post(3, .04), 0x3f6b4c, 1], [bar(L0, .05, .05, 0, 2.97), 0x3f6b4c, 1], [bar(L0, .05, .05, 0, 1.2), 0x3f6b4c, 1]]) };
  { // hedge: a dark core wrapped in leaf cards from the tree atlas
    const p = [], n = [], u = [], c = [], core = box(1.02, 1.08, .5, 0, .54).toNonIndexed(), A = core.attributes, k0 = col(0x3f5427), k1 = col(0x7d9550);
    for (let i = 0; i < A.position.count; i++) { p.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i)); n.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); u.push(.03, .06); c.push(k0.r, k0.g, k0.b); }
    const N = touch ? 20 : 46, q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
    for (let i = 0; i < N; i++) { const top = i % 3 === 0, x = ((i * .618) % 1 - .5), y = top ? 1.1 + rnd() * .1 : .15 + rnd() * .9, sd = i % 2 ? 1 : -1, z = top ? (rnd() - .5) * .6 : sd * (.3 + rnd() * .1); e.set(top ? -PI / 2 + (rnd() - .5) * .9 : (rnd() - .5) * .7, (rnd() - .5) * .9, rnd() * 6); q.setFromEuler(e); const w = .36 + rnd() * .16, N3 = top ? [0, 1, 0] : [0, .45, sd * .9], l = .55 + .55 * y / 1.2;
      const vs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { v.set(a * w, b * w, 0).applyQuaternion(q); return [x + v.x / L0, y + v.y, z + v.z]; }); for (const t of [0, 1, 2, 0, 2, 3]) { p.push(...vs[t]); n.push(...N3); u.push(...leafUV(t)); c.push(k1.r * l, k1.g * l, k1.b * l); } }
    const g = new T.BufferGeometry(); for (const [a, b, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, s));
    F[3] = { kind: 'hedge', mat: leafM, h: 1.2, mass: 1.6, drag: .88, sound: 'leaf', dist: 230, tint: [0xffffff, 0xe6f0d8, 0xd8dcb8, 0xf2ead0], geo: g };
  }
  const by = {}; let lastEnd = '', tint = 0;
  for (const [t, x0, z0, x1, z1] of world.f) {
    const a = x0 / 10, b = z0 / 10, c = x1 / 10, d = z1 / 10, y0 = gy(a, b), y1 = gy(c, d), l = hypot(c - a, d - b), f = F[t]; if (lastEnd !== x0 + ',' + z0) tint = floor(rnd() * 16); lastEnd = x1 + ',' + z1;
    const mx = (a + c) / 2, mz = (b + d) / 2, my = (y0 + y1) / 2, m = new M4().set(c - a, 0, -(d - b) / l, mx, y1 - y0, 1, 0, my - .03, d - b, 0, (c - a) / l, mz, 0, 0, 0, 1);
    (by[t] ||= []).push({ m, c: [mx, my + f.h / 2, mz], half: [l / 2, f.h / 2, t === 3 ? .3 : .05], yaw: atan2(-(d - b), c - a), col: [a, b, c, d], colour: f.tint ? f.tint[tint % f.tint.length] : null, need: t === 3 ? 4 : 2.6 });
  }
  for (const t in by) B.add(F[t].kind, F[t].geo, F[t].mat, by[t], { ...F[t], shadow: F[t].shadow !== false && !touch, dist: F[t].dist * (touch ? .62 : 1) });

  /* ===== generic knock-over props ===== */
  const clear = (x, z) => !(cell(x, z) & 144) && !inGap(x, z);
  const place = (x, z, a, h, half, r, o = {}) => ({ m: new M4().makeRotationY(a).setPosition(x, gy(x, z), z), c: [x, gy(x, z) + h / 2, z], half, yaw: a, col: [x, z, r], ...o });
  const sheet = (draw, w = 256, h = 256) => std({ map: tex(cv(w, h, draw)), roughness: .5, alphaTest: .4, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: .08 });

  /* ===== crossings, give-way marks and their signs ===== */
  /* every arm of the two roundabouts, and the way down to Säröleden: near each point the shortest line from kerb to kerb */
  const ARMS = [[-231.5, 247.8], [-188.9, 248.4], [-217.5, 304], [-307.8, 154.5], [-337, 184.3], [-322.3, 215.8], [-293, 203.7], [60.1, 75.1]], pt = paint(), done = [], zs = [], ys = [], o = {}, o2 = {}, xs = [];
  for (const [x0, z0] of ARMS) { let b = null; const reach = (x, z, a, b) => { let k = 0; while (k < 20 && cell(x + a * (k + .25), z + b * (k + .25)) & 16) k += .25; return k; };
    for (let u = -2.5; u <= 2.5; u += 1) for (let v = -2.5; v <= 2.5; v += 1) { const x = x0 + u, z = z0 + v; if (!(cell(x, z) & 16)) continue; for (let a = 0; a < PI; a += PI / 24) { const c = cos(a), s = sin(a), p = reach(x, z, c, s), q = reach(x, z, -c, -s), w = p + q + hypot(u, v) * .35; if (p < 20 && q < 20 && p + q > 4 && (!b || w < b.w)) b = { w, x: x + c * (p - q) / 2, z: z + s * (p - q) / 2, dx: s, dz: -c, hw: (p + q) / 2 }; } }
    if (!b) continue; const { x: cx, z: cz, dx, dz, hw } = b; xs.push({ x: cx, z: cz, dx, dz, hw, ways: 2 });
    for (let w = -hw + .45; w < hw - .1; w += .95) pt.q(cx - dz * w, cz + dx * w, dx, dz, 2.6, .48);
    for (const s of [1, -1]) { const w = (hw + .9) * s, sx = cx - dz * w - dx * 1.9 * s, sz = cz + dx * w - dz * 1.9 * s; if (clear(sx, sz)) zs.push([sx, sz, atan2(-dx * s, -dz * s)]); }
  }
  /* the junction by ICA has lights: see js/crossing.js */
  for (const c of junction(cell)) { xs.push(c); for (let w = -c.hw + .45; w < c.hw - .1; w += .95) pt.q(c.x - c.dz * w, c.z + c.dx * w, c.dx, c.dz, 2.6, .48); }
  for (const p of paths) for (const g of p.rings) { p.at(g.s0 - 2, o); if (done.some(e => e.y && hypot(e[0] - o.x, e[1] - o.z) < 4)) continue; p.at(g.s0 - .5, o2); const l = hypot(o2.x - o.x, o2.z - o.z), dx = (o2.x - o.x) / l, dz = (o2.z - o.z) / l, q = [o.x, o.z]; q.y = 1; done.push(q); for (let w = -1.4; w <= 1.45; w += .56) for (const [a, b] of [[0, .38], [.16, .24], [.3, .1]]) pt.q(o.x - dz * w - dx * a, o.z + dx * w - dz * a, dx, dz, .16, b); let w = 1.6; while (w < 7 && cell(o.x - dz * w, o.z + dx * w) & 16) w += .4; w += .8; if (clear(o.x - dz * w, o.z + dx * w)) ys.push([o.x - dz * w, o.z + dx * w, atan2(-dx, -dz)]); }
  flat(pt.mesh(), white);
  const signGeo = y => join([[cyl(.03, .03, y + .75, 8, 0, (y + .75) / 2), 0x9aa0a3, 0], [box(.72, .72, .02, 0, y + .4, -.012), 0x6f7476, 0], [new T.PlaneGeometry(.74, .74).translate(0, y + .4, .035), 0xffffff, 1]]);
  const zebraS = sheet(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1454a5'; g.fillRect(8, 8, 240, 240); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 34); g.lineTo(228, 218); g.lineTo(28, 218); g.fill(); g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(130, 92, 12, 0, 7); g.fill(); g.beginPath(); g.moveTo(130, 112); g.lineTo(126, 152); g.lineTo(104, 188); g.moveTo(126, 152); g.lineTo(150, 188); g.moveTo(104, 146); g.lineTo(130, 118); g.lineTo(156, 144); g.stroke(); g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(62 + i * 30, 208); g.lineTo(76 + i * 30, 208); g.stroke(); } });
  const yieldS = sheet(g => { g.clearRect(0, 0, 256, 256); g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#c8201e'; g.fillStyle = '#ffcf1a'; g.beginPath(); g.moveTo(24, 34); g.lineTo(232, 34); g.lineTo(128, 218); g.closePath(); g.stroke(); g.fill(); });
  const rail = o => ({ mass: .6, drag: .97, sound: 'metal', dist: 240, ...o });
  B.add('sign', signGeo(2), [metal, zebraS], zs.map(([x, z, a]) => place(x, z, a, 2.8, [.36, 1.4, .05], .1)), rail());
  { const g = join([[cyl(.03, .03, 2.8, 8, 0, 1.4), 0x9aa0a3, 0], [new T.PlaneGeometry(.95, .95).translate(0, 2.35, .035), 0xffffff, 1]]); B.add('sign', g, [metal, yieldS], ys.map(([x, z, a]) => place(x, z, a, 2.8, [.4, 1.4, .05], .1)), rail()); }

  /* ===== roundabouts: mown island, cobbled apron, kerbs, painted ring, splitter islands, blue arrow signs ===== */
  const kerbM = std({ color: 0xb9b5ac, roughness: .85 }), cobC = tex(cv(256, 256, g => { g.fillStyle = '#6d6a66'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = (y / 16 % 2) * 8; x < 264; x += 16) { const v = 128 + rnd() * 50 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 9})`; g.beginPath(); g.roundRect(x - 7, y + 1.5, 14, 13, 3); g.fill(); } })), cobM = std({ map: cobC, roughness: .92, side: T.DoubleSide }), blueS = sheet(g => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#1454a5'; g.beginPath(); g.arc(128, 128, 114, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 20; for (let i = 0; i < 3; i++) { g.save(); g.translate(128, 128); g.rotate(i * 2.0944); g.beginPath(); g.arc(0, 0, 62, -.35, 1.05); g.stroke(); g.beginPath(); g.moveTo(66, -52); g.lineTo(32, -14); g.lineTo(90, -8); g.fill(); g.restore(); } });
  const strip = (P0, P1, mat, uvs) => { const p = [], u = [], ix = []; P0.forEach((a, i) => { const b = P1[i]; p.push(...a, ...b); u.push(...(uvs ? [a[0] / uvs, a[2] / uvs, b[0] / uvs, b[2] / uvs] : [0, 0, 0, 0])); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); { const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); } } mat.side = T.DoubleSide; const m = new T.Mesh(g, mat); m.receiveShadow = m.castShadow = true; S.add(m); return m; };
  const circ = (c, r, y) => Array.from({ length: 97 }, (_, i) => { const a = i / 96 * 2 * PI, x = c[0] + cos(a) * r, z = c[1] + sin(a) * r; return [x, gy(x, z) + y, z]; });
  const arrows = [], masts = [];
  world.isle.forEach(({ c, r, ap }, k) => { strip(circ(c, r - .02, .16), circ(c, r + .28, .16), kerbM); strip(circ(c, r + .28, .16), circ(c, r + .3, -.05), kerbM); if (ap) { strip(circ(c, r + .28, .055), circ(c, ap, .055), cobM, 2.2); strip(circ(c, ap, .075), circ(c, ap + .22, .075), kerbM); strip(circ(c, ap + .22, .075), circ(c, ap + .24, -.05), kerbM); flat(strip(circ(c, ap + .38, .035), circ(c, ap + .54, .035), white).geometry, white); } else flat(strip(circ(c, r + .55, .035), circ(c, r + .73, .035), white).geometry, white);
    if (world.isle[k].mast) masts.push(c); for (const p of paths) for (const g of p.rings) if (g.c === k) { p.at(g.s0 - 1, o); const a = atan2(o.z - c[1], o.x - c[0]) + .28, x = c[0] + cos(a) * (r - .9), z = c[1] + sin(a) * (r - .9); if (!arrows.some(q => hypot(q[0] - x, q[1] - z) < 3)) arrows.push([x, z, atan2(cos(a), sin(a))]); } });
  B.add('sign', join([[cyl(.03, .03, 1.5, 8, 0, .75), 0x9aa0a3, 0], [new T.CircleGeometry(.36, 28).translate(0, 1.2, .035), 0xffffff, 1], [new T.CircleGeometry(.36, 28).rotateY(PI).translate(0, 1.2, .028), 0x7d8486, 0]]), [metal, blueS], arrows.map(([x, z, a]) => place(x, z, a, 1.55, [.36, .78, .05], .1)), rail());
  // tall lamp mast with four arms in the middle, as on the aerial photo
  for (const [x, z] of masts) { const y = gy(x, z), L = [[cyl(.09, .17, 12, 12, 0, 6), 0x8d9396]]; for (let i = 0; i < 4; i++) L.push([box(.07, .07, 1.7, 0, 12, .85).rotateY(i * PI / 2 + .3), 0x8d9396], [box(.3, .1, .62, 0, 12, 1.75).rotateY(i * PI / 2 + .3), 0xd9d6cc]); const m = new T.Mesh(join(L), metal); m.position.set(x, y - .1, z); m.castShadow = true; S.add(m); put({ x, z, r: .2, y }, x - .2, z - .2, x + .2, z + .2); }
  for (const P of world.split) { const Q = P.map(([x, z]) => [x, z]), top = Q.map(([x, z]) => [x, gy(x, z) + .14, z]), low = Q.map(([x, z]) => [x, gy(x, z) - .06, z]); top.push(top[0]); low.push(low[0]); strip(top, low, kerbM); const t = T.ShapeUtils.triangulateShape(Q.map(p => new T.Vector2(...p)), []), p = [], u = []; for (const f of t) for (const i of f) { p.push(top[i][0], top[i][1], top[i][2]); u.push(top[i][0] / 2.2, top[i][2] / 2.2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); upward(g); const m = new T.Mesh(g, cobM); m.receiveShadow = true; S.add(m); }

  /* ===== shops ===== */
  const wallOf = (id, i) => { const b = big[id]; if (!b) return null; const P = b.P, E = []; for (let k = 0; k < P.length; k++) { const a = P[k], c = P[(k + 1) % P.length], l = hypot(c[0] - a[0], c[1] - a[1]); if (l < 5) continue; const nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l; E.push({ a, c, l, nx, nz, ry: atan2(nx, nz), mx: (a[0] + c[0]) / 2, mz: (a[1] + c[1]) / 2, b }); } if (typeof i === 'number' || !i) return E.sort((p, q) => rdAt(p.mx + p.nx * 3, p.mz + p.nz * 3) - rdAt(q.mx + q.nx * 3, q.mz + q.nz * 3))[i || 0]; return E.reduce((p, q) => hypot(q.mx - i[0], q.mz - i[1]) < hypot(p.mx - i[0], p.mz - i[1]) ? q : p); };
  // point on a wall: w metres right of its centre as seen from the street, o metres out
  const onWall = (e, w, o_, y) => [e.mx + e.nz * w + e.nx * o_, y, e.mz - e.nx * w + e.nz * o_];
  const LOOK = { noir: ['#1b1b1d', '#f6f1e6', '600 104px Georgia,serif'], cream: ['#efe6d4', '#2a2420', '600 104px Georgia,serif'], green: ['#21463a', '#f3ead6', '700 104px "Barlow Condensed",Arial'], blue: ['#143d73', '#ffffff', '700 108px "Barlow Condensed",Arial'], wine: ['#6a1f2b', '#fbeedd', '700 104px "Barlow Condensed",Arial'], white: ['#f7f7f5', '#1a1a1c', '700 108px "Barlow Condensed",Arial'], ochre: ['#c98a1b', '#1d1406', '700 108px "Barlow Condensed",Arial'], teal: ['#0f5e63', '#eafaf6', '700 108px "Barlow Condensed",Arial'], pink: ['#e9b8bd', '#4a1a26', 'italic 600 108px Georgia,serif'], grey: ['#3b4046', '#ffffff', '700 108px "Barlow Condensed",Arial'] };
  const parts = [], bx = (p, w, h, d, ry, c) => parts.push([p[0], p[1], p[2], w, h, d, ry, c]), shopList = [];
  function board(p, ry, w, h, text, look, up = 1) { const [bg, fg, font] = LOOK[look], W = min(2048, round(w / h * 160)), c = cv(W, 160, g => { g.fillStyle = bg; g.fillRect(0, 0, W, 160); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(text).width; const k = min(1, (W - 50) / m); g.save(); g.translate(W / 2, 84); g.scale(k, k); g.fillText(text, 0, 0); g.restore(); }), t = tex(c), m = std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .16, roughness: .5 }); m.userData.day = .16; nightMats.push([m, 1.15]); const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(...p); q.rotation.y = ry; S.add(q); return q; }
  const panes = {}, shopMat = k => panes[k] ||= glaze(shopGlass.clone(), KIND[k]);
  /* the glazed front of one shop, with its own kind of interior, real mullions and a door */
  function front(e, w, width, kind, off, top = 3.2) {
    const f = e.b.foot, n = max(1, round(width / 4)), W = max(3.4, min(width, n * 4)), g = new T.PlaneGeometry(W, top - .3), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * W / 16, u.getY(i) * .25 * .92); g.setAttribute('color', new T.Float32BufferAttribute(new Array(12).fill(1), 3)); const m = new T.Mesh(g, shopMat(kind)); m.position.set(...onWall(e, w, .07 + off, f + .3 + (top - .3) / 2)); m.rotation.y = e.ry; S.add(m);
    const k = max(2, round(W / 1.45)); for (let i = 0; i <= k; i++) bx(onWall(e, w - W / 2 + i * W / k, .1 + off, f + top / 2 + .1), i % k ? .05 : .11, top - .2, .1, e.ry, 0x1d1e20); bx(onWall(e, w, .1 + off, f + 2.42), W, .05, .08, e.ry, 0x1d1e20); bx(onWall(e, w, .09 + off, f + .2), W + .1, .3, .16, e.ry, 0x2b2b2d); bx(onWall(e, w, .1 + off, f + top), W + .1, .08, .12, e.ry, 0x1d1e20);
    const d = w - W / 2 + (floor(k / 2) + .5) * W / k; bx(onWall(e, d - .28, .19 + off, f + 1.15), .035, 1, .05, e.ry, 0xcfc8b8); bx(onWall(e, d, .7 + off, f + .03), 1.3, .05, .9, e.ry, 0x45464a);
  }
  function shop(e, w, width, text, look, y = 3.68, off = 0, kind = 'office', bay = width) {
    const f = e.b.foot, h = .62; front(e, w, min(bay - .5, 9), kind, off, min(3.2, y - .42)); bx(onWall(e, w, .1 + off, f + y), width + .1, h + .1, .2, e.ry, LOOK[look][0]); board(onWall(e, w, .215 + off, f + y), e.ry, width, h, text, look);
    // a small lit blade sign across the pavement, readable while driving along the street
    const bw = w + width / 2 + .12, short = text.replace(/^(THE|HOVÅS|L) /, m => m === 'L ' ? m : ''), P = onWall(e, bw, .72 + off, f + 2.85); bx(P, 1.06, .5, .1, e.ry + PI / 2, LOOK[look][0]); for (const s of [1, -1]) board([P[0] + e.nz * .056 * s, P[1], P[2] - e.nx * .056 * s], e.ry + PI / 2 * s, 1, .44, short, look); bx(onWall(e, bw, .5 + off, f + 3.14), .04, .04, 1, e.ry, 0x222224);
    for (let i = -1; i <= 1; i++) bx(onWall(e, w + i * width * .33, .42 + off, f + y + .42), .07, .07, .42, e.ry, 0x26272a); shopList.push({ text, x: onWall(e, w, .3, 0)[0], z: onWall(e, w, .3, 0)[2], nx: e.nx, nz: e.nz, y: f + y });
  }
  const row = (id, at, names, opt = {}) => { const e = wallOf(id, at); if (!e) return; const n = names.length, bay = e.l * (opt.part || 1) / n; names.forEach(([t, k, kd], i) => shop(e, -e.l / 2 + (opt.from || 0) * e.l + (i + .5) * bay, min(6.4, bay * .8, 1.1 + t.length * .42), t, k, opt.y, opt.off, kd, bay)); return e; };
  // left to right as seen from the pavement
  const pea = row(248, [-46, 112], [['PEAKABREW', 'ochre', 'food'], ['HOFÅS BAKFICKA', 'wine', 'food']]); row(113, [-28, 104], [['HOVÅS FISK', 'teal', 'display'], ['PRIMO', 'cream', 'office']]);
  row(240, [-103, 150], [['WRAPSODY', 'cream', 'clothes'], ['HOMA HAIR', 'pink', 'salon']]); const nak0 = row(39, [-82, 142], [['DASHING DOGS', 'green', 'display'], ['E/M ARKITEKTUR', 'grey', 'office']]); row(236, [-111, 133], [['HOVÅS CYKEL', 'blue', 'office']]);
  const ben = row(219, [-130, 179], [['HOVÅS OPTIK', 'noir', 'display'], ['REBEL KIDS', 'ochre', 'clothes'], ['SVÄRDEGÅRD KULLBO & CO', 'white', 'office'], ['BENNE PASTABAR', 'wine', 'food'], ['ELAVIÉ', 'pink', 'salon'], ['HOVÅS BARBER LOUNGE', 'noir', 'salon'], ['TRICK OR TREAT', 'teal', 'display']]);
  row(174, [-176, 218], [['USE GOLF', 'green', 'clothes'], ['SOL I HOVÅS', 'ochre', 'salon'], ['FLEXMASSAGE', 'cream', 'salon']], { from: .2, part: .8 });
  row(181, [-90, 189], [['THE POLPO HUB', 'teal', 'food']]); row(177, [-120, 213], [['JUMPY', 'blue', 'office'], ['VASSA SAXAR', 'grey', 'salon']]); row(137, [-106, 200], [['NOKORI', 'noir', 'food'], ['L LINGERIE', 'pink', 'clothes']]);


  // stone piers, plinth and a dark band give the shop floors depth along their whole length
  for (const id of [142, 157, 174, 236]) { const b = big[id]; if (!b) continue; for (let k = 0; k < b.P.length; k++) { const a = b.P[k], c = b.P[(k + 1) % b.P.length], l = hypot(c[0] - a[0], c[1] - a[1]); if (l < 3.5 || id === 174 && (a[1] + c[1]) / 2 > 231) continue; const nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, ry = atan2(nx, nz), n = max(1, round(l / 4)), at = (s, o_, y) => [a[0] + (c[0] - a[0]) * s / l + nx * o_, y, a[1] + (c[1] - a[1]) * s / l + nz * o_]; if (rdAt(a[0] + (c[0] - a[0]) / 2 + nx * 4, a[1] + (c[1] - a[1]) / 2 + nz * 4) > 26) continue; const sc = [0xc9c4ba, 0x8f8b85, 0xb9aa95, 0x5a5856][id % 4]; for (let i = 0; i <= n; i++) bx(at(i * l / n, .1, b.foot + 1.9), .42, 3.8, .3, ry, sc); bx(at(l / 2, .06, b.foot + 3.98), l + .2, .26, .34, ry, 0x3a3b3d); bx(at(l / 2, .09, b.foot + 4.15), l + .3, .1, .44, ry, sc); } }

  /* cafe terraces: every table, chair, parasol and planter can be knocked over */
  const tab = [], chair = [], par = [], plant = [], aboard = [];
  function terrace(e, w0, n, step, d, tone) { if (!e) return; for (let i = 0; i < n; i++) { const w = w0 + (i - (n - 1) / 2) * step, p = onWall(e, w, d, 0); if (cell(p[0], p[2]) & 16 || cell(p[0], p[2]) & 128) continue; tab.push(place(p[0], p[2], e.ry, .74, [.34, .37, .34], .36)); if (i % 2 === 0) par.push(place(p[0] + .05, p[2], e.ry, 2.6, [1.2, 1.3, 1.2], .07, { colour: tone, need: 2 })); for (const s of [1, -1]) { const q = onWall(e, w + s * .72, d, 0); chair.push(place(q[0], q[2], e.ry - s * PI / 2 + (rnd() - .5) * .3, .85, [.21, .42, .21], .2, { colour: tone === 0x6a2c91 ? 0x2a2230 : 0x7a5c40 })); } } for (const s of [1, -1]) { const p = onWall(e, w0 + s * (n * step / 2 + .5), d, 0); if (!(cell(p[0], p[2]) & 16)) plant.push(place(p[0], p[2], e.ry + PI / 2, .9, [.6, .45, .2], .5, { need: 3.5 })); } }
  terrace(pea, -4, 4, 1.9, 2.1, 0xe7d9b8); terrace(ben, -4.5, 4, 2, 2.3, 0x8c2f39);

  inst(new T.BoxGeometry(1, 1, 1), std({ roughness: .55, metalness: .1 }), parts, (b, q) => { q.position.set(b[0], b[1], b[2]); q.scale.set(b[3], b[4], b[5]); q.rotation.y = b[6]; return b[7]; });
  const cafe = { dist: 150, chunk: 60, mass: .5, drag: .985, sound: 'metal' };
  B.add('table', join([[cyl(.34, .34, .03, 18, 0, .73), 0xd9d2c6], [cyl(.025, .025, .7, 8, 0, .37), 0x2a2a2c], [cyl(.2, .22, .03, 14, 0, .02), 0x2a2a2c]]), metal, tab, cafe);
  B.add('chair', join([[box(.4, .035, .4, 0, .45), 0xffffff], [box(.4, .36, .03, 0, .7, -.2), 0xffffff], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [box(.025, .45, .025, a * .18, .225, b * .18), 0x555555])]), wood, chair, { ...cafe, sound: 'wood' });
  B.add('parasol', join([[cyl(.022, .022, 2.6, 8, 0, 1.3), 0xdddddd], [new T.ConeGeometry(1.35, .5, 8, 1, true).translate(0, 2.42, 0), 0xffffff], [new T.ConeGeometry(1.33, .48, 8, 1, true).scale(-1, 1, 1).translate(0, 2.4, 0), 0xaaaaaa], [cyl(.24, .28, .1, 14, 0, .05), 0x555558]]), wood, par, cafe);
  const leaf = []; for (let i = 0; i < 9; i++) leaf.push([new T.IcosahedronGeometry(.17 + rnd() * .07, 0).translate((i / 8 - .5) * 1, .62 + rnd() * .16, (rnd() - .5) * .12), i % 3 ? 0x4d6b34 : 0x708a3e]);
  B.add('planter', join([[box(1.25, .5, .4, 0, .25), 0x2c2a2c], ...leaf]), wood, plant, { ...cafe, mass: 1.8, drag: .93 });
  B.add('aboard', join([[box(.6, .95, .03, 0, .48, .14).rotateX(-.12), 0x5b2482, 0], [box(.6, .95, .03, 0, .48, -.14).rotateX(.12), 0x5b2482, 0], [new T.PlaneGeometry(.52, .8).translate(0, .5, .16).rotateX(-.12), 0xffffff, 1]]), [wood, sheet(g => { g.fillStyle = '#17141b'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#ffe9c4'; g.textAlign = 'center'; g.font = '800 62px "Barlow Condensed",Arial'; g.fillText('PIZZA', 128, 78); g.font = '600 34px Georgia,serif'; ['Margherita', 'Vesuvio', 'Capricciosa', 'Hawaii', 'Kebab'].forEach((t, i) => g.fillText(t, 128, 142 + i * 50)); }, 256, 384)], aboard, cafe);

  /* bins, benches and bus shelters on Hovås Allé */
  const bus = paths[paths.findIndex(p => p.n === 'bus')], stops = [], bins = [], bench = [], shel = [], bass = bassasPlan({ paths, cell });
  const side = (s, m) => { bus.at(s, o); bus.at(s + 1, o2); const l = hypot(o2.x - o.x, o2.z - o.z) || 1, dx = (o2.x - o.x) / l, dz = (o2.z - o.z) / l; let w = 1; while (w < 11 && cell(o.x - dz * w, o.z + dx * w) & 16) w += .4; w += m; return w < 12 ? [o.x - dz * w, o.z + dx * w, atan2(dz, -dx)] : null; };
  for (const [u, v, dir] of [[2540, 2600, -1]]) { let b = 14, bs = 0; const r = bus.rings; for (let s = r[1].s1; s < r[3].s0; s++) { if (dir > 0 ? s > r[2].s0 : s < r[2].s1) continue; bus.at(s, o); const d = hypot(o.x - u / 4 + 672, o.z - v / 4 + 537.5); if (d < b) { b = d; bs = s; } } if (bs) { stops.push(bs); const q = side(bs - 2, 1.5); if (q && clear(q[0], q[1])) shel.push(place(q[0], q[1], q[2], 2.5, [2, 1.25, .7], 1.3, { need: 6 })); } }
  { const r = bus.rings; for (let s = r[1].s1 + 14, i = 0; s < r[3].s0 - 10; s += 23, i++) { if (stops.some(q => abs(q - s) < 9) || s > r[2].s0 - 30 && s < r[2].s1 + 30) continue; const q = side(s, i % 2 ? .75 : 1.1); if (!q || !clear(q[0], q[1]) || q[0] > 26 && q[0] < 60 && q[1] > 84 && q[1] < 106) continue; i % 2 ? bins.push(place(q[0], q[1], q[2], 1, [.22, .5, .22], .24, { need: 2.5 })) : bench.push(place(q[0], q[1], q[2], .8, [.85, .4, .25], .5, { need: 3 })); } }
  B.add('bin', join([[cyl(.23, .21, .8, 14, 0, .5), 0x2f4a3c], [cyl(.25, .25, .07, 14, 0, .93), 0x1d1e20], [cyl(.05, .05, .2, 8, 0, .06), 0x1d1e20]]), metal, bins, rail({ dist: 170 }));
  const benchG = join([...[-.16, 0, .16].map(z => [box(1.7, .05, .13, 0, .46, z), 0x8a6040]), ...[.62, .8].map(y => [box(1.7, .12, .035, 0, y, -.27), 0x8a6040]), ...[-.65, .65].flatMap(x => [[box(.06, .46, .45, x, .23), 0x26272a], [box(.05, .5, .05, x, .66, -.29), 0x26272a]])]); B.add('bench', benchG, wood, bench, rail({ dist: 170, mass: 1.4, drag: .95, sound: 'wood' }));
  const glassT = std({ color: 0xbfd6dc, roughness: .08, metalness: .3, transparent: true, opacity: .32, side: T.DoubleSide, depthWrite: false });
  shel.push(place(-16.3, 130.2, atan2(-.537, -.844), 2.5, [2, 1.25, .7], 1.3, { need: 6 }));
  { const K = 0x26231f, dots = [], post = [-2, -.68, .68, 2].map(x => [cyl(.055, .055, 2.35, 10, x, 1.18, .62), K, 0]), back = [-2, 0, 2].map(x => [cyl(.055, .055, 2.35, 10, x, 1.18, -.68), K, 0]), balls = [-2, -.68, .68, 2].map(x => [new T.SphereGeometry(.075, 10, 8).translate(x, 2.42, .62), 0x8d9296, 0]);
    for (const y of [1.05, 1.72]) for (let i = 0; i < 23; i++) dots.push([new T.CircleGeometry(.05, 12).translate(-1.87 + i * .17, y, -.65), 0xe9eef0, 0]);
    const roof = Array.from({ length: 6 }, (_, i) => { const a = -1 + i / 3 + 1 / 6; return [box(4.5, .05, .34, 0, 2.62 - a * a * .16, a * .92 - .03).rotateX(0), K, 0]; });
    const shG = join([...post, ...back, ...balls, ...dots, ...roof, [box(4.5, .16, .06, 0, 2.5, .95), K, 0], [box(4.5, .16, .06, 0, 2.5, -1), K, 0], [box(4, .07, .07, 0, 2.3, -.68), K, 0], [box(4, .5, .05, 0, .36, -.68), K, 0], ...[-2, 2].flatMap(x => [[box(.05, .5, 1.3, x, .36, -.03), K, 0], [box(.02, 1.6, 1.2, x, 1.42, -.03), 0xffffff, 1]]), [box(3.95, 1.66, .02, 0, 1.44, -.68), 0xffffff, 1],
      ...[-.13, 0, .13].map(z => [box(1.5, .045, .11, 1.05, .52, -.42 + z), 0x9c8a70, 0]), [box(.06, .5, .4, .5, .27, -.42), K, 0], [box(.06, .5, .4, 1.7, .27, -.42), K, 0], [box(.03, .22, .4, .32, .62, -.42), 0xe8b81e, 0], [box(1.05, 1.3, .06, -.75, 1.5, -.6), 0x1d1c1a, 0], [new T.PlaneGeometry(.95, 1.2).translate(-.75, 1.5, -.565), 0xffffff, 2], [box(2.5, .5, .06, -.8, 2.86, .95), K, 0], [new T.PlaneGeometry(2.4, .44).translate(-.8, 2.86, .985), 0xffffff, 3], [new T.PlaneGeometry(2.4, .44).rotateY(PI).translate(-.8, 2.86, .915), 0xffffff, 3]]), plan_ = sheet(g => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, 256, 320); for (let k = 0; k < 4; k++) { const x = 10 + (k % 2) * 122, y = 10 + (k > 1 ? 156 : 0); g.fillStyle = '#fff'; g.fillRect(x, y, 114, 146); g.fillStyle = k === 3 ? '#cfe0ee' : '#d9dcdc'; if (k === 3) g.fillRect(x + 6, y + 26, 102, 112); g.fillStyle = k === 3 ? '#1f5fa8' : '#1f7fc0'; g.fillRect(x, y, 114, 18); g.fillStyle = '#777'; if (k < 3) for (let i = 0; i < 11; i++) g.fillRect(x + 8, y + 28 + i * 10, 60 + (i * 37 % 38), 3); } }, 256, 320);
    const name = (k, t, line, to) => sheet(g => { g.fillStyle = '#26231f'; g.fillRect(0, 0, 1024, 188); g.fillStyle = '#f3f1ec'; g.textBaseline = 'middle'; g.font = '600 128px "Barlow Condensed",Arial'; g.fillText(k, 40, 100); g.fillText(t, 170, 100, line ? 420 : 780); if (line) { g.fillStyle = '#ffd21f'; g.fillRect(640, 52, 108, 84); g.fillStyle = '#1a1a1a'; g.font = '700 76px "Barlow Condensed",Arial'; g.fillText(line, 652, 98, 86); g.fillStyle = '#f3f1ec'; g.fillText(to, 772, 98, 236); } }, 1024, 188), sh = { mass: 3, drag: .8, dist: 260 };
    B.add('shelter', shG, [metal, glassT, plan_, name('A', 'Brottkärrsmotet')], shel, rail(sh));
    /* Bassås: js/bassas.js. Shelter, bench and bin, all with their backs to the slope */
    for (const q of bass) { const P = (t, w, h, half, r, o) => { const [x, z, a] = q.at(t, w); return place(x, z, a, h, half, r, o); }; B.add('shelter', shG, [metal, glassT, plan_, name(q.k, 'Bassås', 'X2', q.k === 'A' ? 'Operan' : 'Snipen')], [P(1.2, 2.5, 2.5, [2, 1.25, .7], 1.3, { need: 6 })], rail(sh)); B.add('bench', benchG, wood, [P(-7, 2.6, .8, [.85, .4, .25], .5, { need: 3 })], rail({ dist: 170, mass: 1.4, drag: .95, sound: 'wood' })); B.add('bin', binGeo(join), metal, [P(-5, 2.7, 1.1, [.28, .55, .24], .3, { need: 2.5 })], rail({ dist: 170 })); } }
  return { shopList, stops, xs, bass, shopMat, front, shop, board, wallOf, onWall, crossings: zs.length, yields: ys.length, pizza: null };
}
