/* Water and mud on the track of the quad park: puddles that lie in the ruts with a soft wet edge, the forest tarn the ford runs through, and the tracks the quad leaves behind it.
   The water is brown and clear where it is shallow, mirrors the sky above the black line of the trees and the quad that stands in it, and is stirred up where one drives.
   What wheels do to it (rings, sheets of water, foam, sound) is wade.js; it asks `surface` where there is any. */
import * as T from 'three';
import { WX } from './weather.js';
const { sin, cos, abs, min, max, hypot, floor, round, ceil, atan2, PI, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const vn = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };

/* ---- where the puddles are. In a zone of mud they lie in the two ruts, now and then one fills the whole track ---- */
const RES = .1, WID = 2.7, zones = [];
export const setMire = list => { zones.length = 0; for (const [a, b] of list) { const q = []; for (let s = a + 5, i = 0; s < b - 5; i++) { const big = hs(s, 9) > .74, l = big ? 2.6 + hs(s, 3) * 1.6 : 1.5 + hs(s, 3) * 2.3; q.push([s + l, big ? (hs(s, 2) - .5) * .5 : (i % 2 ? .96 : -.96) + (hs(s, 2) - .5) * .25, l, big ? 1.75 : .50 + hs(s, 5) * .38, hs(s, 6) * 6]); s += l * (big ? 2 : 1.25) + .6 + hs(s, 7) * 2.6; } zones.push({ a, b, q }); } };
/* above zero: water; a little below: wet earth */
export const puddle = (s, o) => { for (const z of zones) if (s > z.a && s < z.b) { let e = -1; for (const [ps, po, a, b, k] of z.q) { const du = (s - ps) / a, dv = (o - po) / b; if (abs(du) > 1.5 || abs(dv) > 1.5) continue; const t = atan2(dv, du); e = max(e, 1 - hypot(du, dv) * (1 + .13 * sin(t * 3 + k) + .08 * sin(t * 5 + k * 2))); } return min(e, 1.4 * smooth(WID, WID - .7, abs(o)) - .4) + (vn(s * 1.9, o * 2.3) - .5) * .34 - .04; } return -1; };

/* ---- the tarn. e: 1 in the middle, 0 at the shore ---- */
export const TARN = { A: 13.5, B: 10.5, y: null, s: 0 };
TARN.e = (u, v) => { const t = atan2(v / TARN.B, u / TARN.A); return 1 - hypot(u / TARN.A, v / TARN.B) * (1 + .07 * sin(t * 3 + 1) + .05 * sin(t * 5 + 2.4) + .03 * sin(t * 9)); };

export function createMire({ add, S, at, H, hw, up, skyU, skyGL, sun, touch, night, rocks, rockM, std, post, plants }) {
  const u = { ...skyU, now: { value: 0 }, sunC: { value: new T.Color() }, amb: { value: new T.Color() }, fogC: { value: S.fog.color }, fogD: { value: 0 }, qd: { value: new T.Vector4(0, -99, 0, 0) }, qh: { value: new T.Vector3(0, 1, 0) }, qc: { value: new T.Color(0x1c62c9) }, rain: { value: 0 }, snow: { value: 0 } };
  const make = (pud, map) => new T.ShaderMaterial({ defines: pud ? { PUD: '' } : {}, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: pud ? -4 : -1, polygonOffsetUnits: pud ? -14 : -2, uniforms: pud ? { ...u, map: { value: map } } : u,
    vertexShader: 'attribute vec2 st;varying vec2 q;varying vec3 w;void main(){q=st;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    /* q: for a puddle the place in the picture of depths, for the tarn the depth itself and the way to the shore */
    fragmentShader: `varying vec2 q;varying vec3 w;uniform vec3 sunC,amb,fogC,qh,qc;uniform vec4 qd;uniform float now,fogD,rain,snow;
${skyGL}
#ifdef PUD
uniform sampler2D map;
#endif
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
const mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.45,-.89,.89,.45);
/* the quad and its rider as two smooth bodies, seen in the water */
float body(vec3 o,vec3 d,vec3 r){o/=r;d/=r;float b=dot(o,d),a=dot(d,d),c=dot(o,o)-1.,k=b*b-a*c;return b<0.?smoothstep(-.10,.35,k/a):0.;}
void main(){
#ifdef PUD
float e=texture2D(map,q).r*1.5-.5+(vn(w.xz*8.)-.5)*.10+(vn(w.xz*27.)-.5)*.05;if(e<-.34)discard;float dp=e*.15,line=smoothstep(-.015,.02,e);
#else
float dp=q.x+(vn(w.xz*3.1)-.5)*.05+(vn(w.xz*13.)-.5)*.02,line=smoothstep(0.,.03,dp);if(dp<-.01||q.y<-.06)discard;
#endif
vec3 V=normalize(cameraPosition-w);float D=length(cameraPosition-w);vec3 c=vec3(0.);float al=0.;
vec2 to=w.xz-qd.xy;float dq=length(to),st=qd.w*exp(-dq*dq/(7.+qd.w*6.));
/* a breath of wind, and the waves the wheels make */
vec2 p=w.xz;float ev=.05;vec2 g=vec2(0.);
#define HT(P) (vn(r1*(P)*2.3+now*vec2(.34,.21))*.55+vn(r2*(P)*5.1-now*vec2(.5,.3))*.3+vn(r1*(P)*11.+now*.9)*.15)
#define HS(P) (vn(r1*(P)*5.+now*vec2(2.1,1.3))*.6+vn(r2*(P)*11.-now*vec2(2.9,1.7))*.4)
float h0=HT(p);g=vec2(HT(p+vec2(ev,0.))-h0,HT(p+vec2(0.,ev))-h0)/ev*
#ifdef PUD
.010;
#else
.019;
#endif
if(st>.02){float s0=HS(p);g+=vec2(HS(p+vec2(ev,0.))-s0,HS(p+vec2(0.,ev))-s0)/ev*.085*st;}
if(rain>.02&&D<30.){vec2 z=p*2.6,i=floor(z),f=fract(z)-.5;float h=hh(i+3.),ph=fract(now*1.5+h),r=length(f-(vec2(h,fract(h*7.3))-.5)*.5),d=r-ph*.34;g+=normalize(f+1e-4)*exp(-d*d*1500.)*(1.-ph)*step(h,rain)*.35;}
g/=1.+D*.03;vec3 n=normalize(vec3(-g.x,1.,-g.y));
vec3 R=reflect(-V,n);R.y=abs(R.y)+.01;R=normalize(R);float F=.022+.978*pow(1.-max(dot(n,V),0.),5.);
/* the wood stands round it: spruces reach up into the mirrored sky */
vec2 az=normalize(R.xz+1e-5);float tl=.07+.15*vn(az*5.+4.)+.10*vn(az*17.)+.05*vn(az*43.);float tr=smoothstep(tl+.035,tl-.035,R.y/length(R.xz+1e-5)*.62);
vec3 sky=skyC(R,1.);sky=mix(sky,amb*vec3(.030,.040,.024)*(.7+.9*vn(az*60.)),tr*.93);
if(qd.w>=0.&&dq<9.){vec3 o=w-vec3(qd.x,qd.z,qd.y);vec3 a=vec3(o.x*qh.y-o.z*qh.x,o.y,o.x*qh.x+o.z*qh.y),d=vec3(R.x*qh.y-R.z*qh.x,R.y,R.x*qh.x+R.z*qh.y);
float b1=body(a-vec3(0.,.62,0.),d,vec3(.62,.34,1.05)),b0=body(a-vec3(0.,.28,0.),d,vec3(.60,.30,.95)),b2=body(a-vec3(0.,1.22,-.12),d,vec3(.27,.52,.24));sky=mix(sky,amb*.035,b0*.9);sky=mix(sky,qc*amb*.30,b1*.85);sky=mix(sky,amb*vec3(.10,.07,.06),b2*.85);}
#ifdef PUD
float path=max(dp,0.)/max(.25,V.y),thick=1.-exp(-path*(15.+40.*st));vec3 mud=vec3(.118,.080,.048)*(.8+.4*vn(p*1.7));
#else
float path=max(dp,0.)/max(.22,V.y),thick=1.-exp(-path*(3.0+9.*st));vec3 mud=mix(vec3(.070,.056,.030),vec3(.014,.017,.011),smoothstep(.05,.5,dp));mud=mix(mud,vec3(.11,.085,.055),st*.6);
#endif
al=mix(thick*.92,1.,F);c=mix(mud*amb*thick*.92,sky,F)/max(al,.001);
vec3 H=normalize(V+sun);float nh=max(dot(H,n),0.),sp=(pow(nh,700.)*1.6+pow(nh,90.)*.03)*(1.-tr*.6)*(1.-.75*st);c+=sunC*sp;al=max(al,min(1.,sp*.7));
/* a thin film along the edge that catches the light */
#ifdef PUD
float wet=smoothstep(-.34,-.02,e)*.55;c=mix(vec3(.034,.023,.014)*amb,c,line);al=mix(wet,al,line);
#else
al*=line;float fr=smoothstep(.055,.02,dp)*line*smoothstep(.45,.75,vn(p*6.+now*.12)*.6+vn(p*19.)*.4);c=mix(c,amb*vec3(.42,.38,.30),fr*.35);al=max(al,fr*.35);
#endif
if(snow>.01){float k=snow*(.72+.28*vn(p*1.3));c=mix(c,amb*vec3(.66,.72,.78),k*.9);al=max(al,k*.92*line);}
float fd=D*fogD;c=mix(c,fogC,1.-exp(-fd*fd));gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const mesh = (p, st, ix, m, x, z, r, order) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('st', new T.Float32BufferAttribute(st, 2)); g.setIndex(ix); g.computeBoundingSphere(); const q = new T.Mesh(g, m); q.renderOrder = order; q.userData.flat = 1; add(q, x, z, r, touch ? 300 : 460); return q; };
  const Y = (x, z) => H(x, z) + up(x, z);

  /* ---- the puddles: one picture of depths for all zones, a thin sheet over the track in each ---- */
  { const nx = zones.map(z => ceil((z.b - z.a) / RES)), W = max(...nx), h = round(WID * 2 / RES), d = new Uint8Array(W * h * zones.length); zones.forEach((z, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < nx[k]; i++) d[(k * h + j) * W + i] = clamp((puddle(z.a + (i + .5) * RES, (j + .5) * RES - WID) + .5) / 1.5, 0, 1) * 255; });
    const t = new T.DataTexture(d, W, h * zones.length, T.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const m = make(true, t), OO = [-WID, -2.3, -1.5, -.72, 0, .72, 1.5, 2.3, WID], lim = .5 / h;
    zones.forEach((z, k) => { const p = [], st = [], ix = [], n = ceil((z.b - z.a) / (touch ? 1.6 : 1)); for (let i = 0; i <= n; i++) { const s = z.a + (z.b - z.a) * i / n; OO.forEach((o, j) => { const [x, zz] = at(s, o); p.push(x, Y(x, zz) + .035, zz); st.push((s - z.a) / RES / W, (k + clamp((o + WID) / (2 * WID), lim, 1 - lim)) / zones.length); if (i && j) { const q = i * OO.length + j; ix.push(q - OO.length - 1, q - OO.length, q - 1, q - OO.length, q, q - 1); } }); } const [x, zz] = at((z.a + z.b) / 2); mesh(p, st, ix, m, x, zz, (z.b - z.a) / 2, -5); }); }

  /* ---- the tarn, with boulders and sedge along the shore ---- */
  { const [cx, cz, dx, dz] = at(TARN.s), y = TARN.y, W = (a, b) => [cx + dx * a - dz * b, cz + dz * a + dx * b], R = touch ? 12 : 18, K = touch ? 56 : 84, p = [], st = [], ix = [], shore = t => { let lo = 0, hi = 30; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; TARN.e(cos(t) * m, sin(t) * m) > 0 ? lo = m : hi = m; } return lo; };
    for (let i = 0; i <= R; i++) for (let k = 0; k <= K; k++) { const t = k / K * 2 * PI, r = shore(t) * 1.07 * (i / R) ** .8, [x, z] = W(cos(t) * r, sin(t) * r); p.push(x, y, z); st.push(y - H(x, z), TARN.e(cos(t) * r, sin(t) * r)); if (i && k) { const b = i * (K + 1) + k; ix.push(b - K - 2, b - K - 1, b - 1, b - K - 1, b, b - 1); } }
    mesh(p, st, ix, make(false), cx, cz, 15, -5);
    const o = new T.Object3D(), c = new T.Color(), RK = [[], [], []], SE = []; for (let i = 0; i < 64; i++) { const t = i / 64 * 2 * PI + hs(i) * .09, r = shore(t) + (hs(i, 2) - .35) * 1.5, a = cos(t) * r, b = sin(t) * r; if (abs(b) < hw + 1.7) continue; const [x, z] = W(a, b), g = H(x, z); if (hs(i, 8) < .46) { const k = .16 + hs(i, 3) ** 2 * .62; RK[i % 3].push([x, g + k * .12, z, k, i]); if (k > .45) post?.(x, z, k * .8, 1.2); for (let j = 0; j < 3; j++) { const v = k * (.25 + hs(i, j + 50) * .3), w = hs(i, j + 60) * 6, e = k * 1.3 + v; const X = x + cos(w) * e, Z = z + sin(w) * e; RK[(i + j) % 3].push([X, H(X, Z) + v * .1, Z, v, i * 7 + j]); } } else for (let j = 0; j < 2; j++) { const w = hs(i, j + 7) * 6, e = .2 + hs(i, j + 20) * .7, X = x + cos(w) * e, Z = z + sin(w) * e; SE.push([X, H(X, Z) - .02, Z, .75 + hs(i, j + 30) * .6, hs(i, j + 40) * 6]); } }
    RK.forEach((L, k) => { if (!L.length) return; const m = new T.InstancedMesh(rocks[k], rockM, L.length); L.forEach(([x, y_, z, s, i], j) => { o.position.set(x, y_, z); o.rotation.set(hs(i, 1) * .5, hs(i, 2) * 6, hs(i, 3) * .5); o.scale.set(s * (1 + hs(i, 4) * .5), s * (.62 + hs(i, 5) * .25), s); o.updateMatrix(); m.setMatrixAt(j, o.matrix); m.setColorAt(j, c.setScalar(.62 + hs(i, 6) * .3)); }); m.castShadow = m.receiveShadow = true; m.userData.fixed = 1; m.computeBoundingSphere(); add(m, cx, cz, 15, touch ? 260 : 420); });
    /* a tuft: blades that bend outwards, straw-coloured at the tips, two or three with a brown head */
    { const P_ = [], C_ = [], I_ = []; for (let i = 0; i < 26; i++) { const a = hs(i, 1) * 6.283, r = hs(i, 2) * .16, l = .45 + hs(i, 3) * .6, b = .12 + hs(i, 4) * .42, w = .0085 + hs(i, 5) * .005, x = cos(a) * r, z = sin(a) * r, sx = -sin(a) * w, sz = cos(a) * w, dry = .35 + .65 * hs(i, 6), n = P_.length / 3; for (let k = 0; k <= 4; k++) { const t = k / 4, e = b * l * t * t, y_ = l * (t - b * .35 * t * t), q = 1 - t * .9; P_.push(x + cos(a) * e - sx * q, y_, z + sin(a) * e - sz * q, x + cos(a) * e + sx * q, y_, z + sin(a) * e + sz * q); const d = dry * smooth(.1, .9, t); c.setRGB(.10, .15, .045).lerp(new T.Color(.42, .33, .15), d); for (let v = 0; v < 2; v++) C_.push(c.r, c.g, c.b); if (k) I_.push(n + k * 2 - 2, n + k * 2 - 1, n + k * 2, n + k * 2 - 1, n + k * 2 + 1, n + k * 2); } if (i % 11 === 3) { const q = new T.CylinderGeometry(.016, .016, .13, 6).toNonIndexed().attributes.position, m = P_.length / 3, e = b * l * .8; for (let k = 0; k < q.count; k++) { P_.push(x + cos(a) * e + q.getX(k), l * .9 + q.getY(k), z + sin(a) * e + q.getZ(k)); C_.push(.11, .055, .025); I_.push(m + k); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P_, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C_, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P_.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I_); const m = new T.InstancedMesh(g, std({ vertexColors: true, roughness: .8, side: T.DoubleSide }), SE.length); SE.forEach(([x, y_, z, s, a], i) => { o.position.set(x, y_, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = !touch; m.receiveShadow = true; m.userData.fixed = 1; m.computeBoundingSphere(); add(m, cx, cz, 15, touch ? 150 : 260); } }

  /* ---- tracks: prints of coarse tyres behind the back wheels, darker when they come out of the water, gone after a while ---- */
  const NT = touch ? 160 : 420, LIFE = 26, tg = new T.PlaneGeometry(.25, .62).rotateX(-PI / 2), born = new T.InstancedBufferAttribute(new Float32Array(NT * 2).fill(-99), 2); born.usage = T.DynamicDrawUsage; tg.setAttribute('born', born);
  const tu = { now: { value: 0 } }, trk = new T.InstancedMesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -18, uniforms: tu, vertexShader: 'attribute vec2 born;uniform float now;varying vec2 q;varying float k;varying vec3 w;void main(){q=uv;float t=(now-born.x)/' + LIFE + '.;k=born.y*(1.-smoothstep(.35,1.,t))*step(t,1.);vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=k>.01?projectionMatrix*viewMatrix*p:vec4(2.,2.,2.,1.);}',
    fragmentShader: 'varying vec2 q;varying float k;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=q.x*2.-1.,a=smoothstep(1.,.72,abs(x));float l=fract(q.y*6.2+abs(x)*.62+(x>0.?.5:0.));float lug=smoothstep(.08,.2,l)*smoothstep(.62,.5,l)*smoothstep(.04,.14,abs(x));float d=(.30+.62*lug)*a*(.6+.6*n(w.xz*7.))*smoothstep(0.,.1,q.y)*smoothstep(1.,.9,q.y);float s=smoothstep(.0,.9,l)*0.;gl_FragColor=vec4(vec3(.020,.013,.008)+s,d*k);\n#include <colorspace_fragment>\n}' }), NT);
  { const Z = new T.Matrix4(); for (let i = 0; i < NT; i++) trk.setMatrixAt(i, Z); } trk.frustumCulled = false; trk.renderOrder = -4.8; trk.visible = false; trk.userData.fixed = 1; S.add(trk); let ti = 0, clock = 0, run = 0, wetW = 0, last = -99; const M = new T.Matrix4(), X_ = new T.Vector3(), Y_ = new T.Vector3(), Z_ = new T.Vector3();
  const print = (x, z, s, k, y, k_) => { const f = (a, b) => y(x + a, z + b); Z_.set(s, (f(s * .3, k * .3) - f(-s * .3, -k * .3)) / .6, k).normalize(); X_.set(k, (f(k * .12, -s * .12) - f(-k * .12, s * .12)) / .24, -s).normalize(); Y_.crossVectors(Z_, X_).normalize(); X_.crossVectors(Y_, Z_); M.makeBasis(X_, Y_, Z_).setPosition(x, f(0, 0) + .037, z); trk.setMatrixAt(ti, M); born.setXY(ti, clock, k_); ti = (ti + 1) % NT; trk.instanceMatrix.needsUpdate = born.needsUpdate = true; last = clock; };

  const A = { u, tracks: trk, wheels: 0 };
  /* q: the quad one rides, or null; wet: how deep it stands; ground(x, z); soft: is there earth under it that takes a print */
  A.step = (dt, t, q, wet, ground, soft) => { clock += dt; tu.now.value = clock; trk.visible = clock - last < LIFE; u.now.value = t; const n = night(); u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity * (n ? .25 : 1)); u.fogD.value = S.fog.density; const v = n ? .10 : .42 + .15 * sun.intensity; u.amb.value.setRGB(v * (n ? .75 : 1), v * (n ? .88 : 1), v * (n ? 1.2 : 1)); u.rain.value = WX.rain; u.snow.value = smooth(.3, .8, WX.snow);
    const d = u.qd.value; if (!q) { d.w = d.w > .02 ? d.w * exp(-dt * .8) : -1; if (d.w < 0) d.y = d.x = -9999; run = wetW = 0; A.wheels = 0; return; } const sp = hypot(q.vx, q.vz), s = sin(q.h), k = cos(q.h), w = wet > .02 ? min(1, sp / 7) : 0; d.set(q.x, q.z, q.y, max(0, d.w) + (w - max(0, d.w)) * (1 - exp(-dt * (w > d.w ? 7 : .7)))); u.qh.value.set(s, k, 0); if (q.col != null) u.qc.value.setHex(q.col);
    wetW = A.wheels = wet > .02 ? 1 : max(0, wetW - sp * dt / 26); if (q.air > .05 || !soft) { run = 0; return; } run += sp * dt; if (run > .52) { run = min(run - .52, .5); if (wet > .09) return; const b = -.64 * (q.f < 0 ? -1 : 1); for (const e of [.47, -.47]) print(q.x + k * e + s * b, q.z - s * e + k * b, s, k, ground, .62 + .38 * wetW); } };
  return A;
}
