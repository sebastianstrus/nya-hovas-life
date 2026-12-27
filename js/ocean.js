/* The open sea. Three sheets of forty waves each are added up on the graphics card into tiling pictures (how far the water moves, how steep
   it is), and a fan-shaped net around the camera follows them. The same waves are worked out here in JavaScript for whatever floats.
   On top of that: a small pool simulation that travels with the jet ski for its wake and foam, a mirror picture of the cliffs, and light that
   shines through the crests. */
import * as T from 'three';
const { sin, cos, abs, min, max, hypot, floor, sqrt, exp, PI, log2, atan2 } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const SEA = .16, SM = { x: -3700, z: -1900, w: 2200, h: 2800, nx: 440, nz: 560 };
const CH = 1.28, NW = 40, LEN = [173, 37.7, 7.9], N = 256, VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

/* which waves: whole numbers of crests per tile, chosen by how much energy the wind gives them */
function spectrum(ci, seed) {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; for (let i = 0; i < 9; i++) rnd();
  const L = LEN[ci], k0 = 2 * PI / L, lo = [1, 2, 2][ci], hi = [9, 13, 26][ci], peak = 2 * PI / 34, wind = -.35, C = [];
  for (let i = -hi; i <= hi; i++) for (let j = -hi; j <= hi; j++) { const m = hypot(i, j); if (m < lo || m > hi) continue; const k = m * k0, a = atan2(j, i) - wind, d = max(0, cos(a * .5)) ** (ci ? 3 : 7), e = exp(-1.1 * (peak / k) ** 2) / k ** (ci ? 3.2 : 3.6) * (d + .02); C.push([i * k0, j * k0, k, sqrt(e), rnd() ** (1 / max(e * 1e3, 1e-9))]); }
  C.sort((a, b) => b[3] * (.35 + b[4]) - a[3] * (.35 + a[4])); const W = C.slice(0, NW), rms = sqrt(W.reduce((q, w) => q + w[3] ** 2 / 2, 0)), want = [.68, .30, .078][ci];
  return W.map(w => ({ kx: w[0], kz: w[1], k: w[2], a: w[3] * want / rms, w: sqrt(9.81 * w[2] * (1 + (w[2] / 370) ** 2)), p: rnd() * 2 * PI, f: 0 }));
}

export const NOISE = (() => { let t = null; return () => { // r soft clouds, g veins between cells, b fine grain, a wide patches
  if (t) return t; const n = 512, d = new Uint8Array(n * n * 4), H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const V = (x, y, p, s) => { x *= p / n; y *= p / n; const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), i1 = (i + 1) % p, j1 = (j + 1) % p; return lerp(lerp(H(i, j, s), H(i1, j, s), a), lerp(H(i, j1, s), H(i1, j1, s), a), b); };
  const cell = (x, y, p, s) => { x *= p / n; y *= p / n; const i = floor(x), j = floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const I = (i + q + p) % p, J = (j + r + p) % p, e = hypot(i + q + H(I, J, s) - x, j + r + H(I, J, s + 1) - y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return b - a; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; let f = 0, a = .5; for (let k = 0, p = 6; k < 6; k++, p *= 2, a *= .5) f += V(x, y, p, k) * a; const wx = (x + (V(x, y, 12, 30) - .5) * 46 + n) % n, wy = (y + (V(x, y, 12, 31) - .5) * 46 + n) % n; d[o] = f * 255; d[o + 1] = min(1, min(cell(wx, wy, 14, 7) * 1.5, cell(wx, wy, 34, 9) * 1.9 + .12)) * 255; d[o + 2] = (V(x, y, 128, 11) * .5 + V(x, y, 256, 12) * .5) * 255; d[o + 3] = (V(x, y, 3, 13) * .6 + V(x, y, 7, 14) * .4) * 255; }
  t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }; })();

export function createOcean({ R, S, cam, sun, hemi, skyU, skyGL, touch, map }) {
  const W = [spectrum(0, 11), spectrum(1, 23), spectrum(2, 37)], o = { t: 0, rough: 1, splats: [], falls: [] };
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc2 = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc2.add(quad);
  const draw = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(sc2, cam2); };
  const HF = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
  const rt = LEN.map(() => { const r = new T.WebGLRenderTarget(N, N, { ...HF, count: 2 }); for (const t of r.textures) { t.anisotropy = 8; t.type = T.HalfFloatType; } return r; });
  const wm = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { w: { value: Array.from({ length: NW }, () => new T.Vector4()) }, L: { value: 1 } }, vertexShader: VS.replace('varying', 'out'), fragmentShader: `in vec2 v;uniform vec4 w[${NW}];uniform float L;layout(location=0) out vec4 A;layout(location=1) out vec4 B;
void main(){vec2 x=v*L;vec3 d=vec3(0.);vec4 b=vec4(0.);float j=0.;for(int i=0;i<${NW};i++){vec4 q=w[i];float k=length(q.xy),f=dot(q.xy,x)+q.w,s=sin(f),c=cos(f);vec2 n=q.xy/k;d+=vec3(-n.x*s,c,-n.y*s)*q.z;b.xy-=q.xy*q.z*s;b.zw-=q.xy*n*q.z*c;j-=q.x*n.y*q.z*c;}A=vec4(d,j);B=b;}` });

  /* the travelling pool: r height, g height before, b foam */
  const PN = touch ? 256 : 512, PS = touch ? 96 : 128, ph = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; let pa = new T.WebGLRenderTarget(PN, PN, ph), pb = pa.clone(), pc = new T.Vector2(1e6, 0), poolT = 0, calm = 9;
  const pm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, nz: { value: NOISE() }, sh: { value: new T.Vector2() }, c: { value: pc }, s: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, q: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, tm: { value: 0 } }, vertexShader: VS, fragmentShader: `varying vec2 v;uniform sampler2D t,nz;uniform vec2 sh,c;uniform vec4 s[8],q[8];uniform float tm;
void main(){vec2 u=v+sh;vec2 e=vec2(1./${PN}.,0.);vec4 a=texture2D(t,u);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)a=vec4(0.);
float l=texture2D(t,u+e.xy).r+texture2D(t,u-e.xy).r+texture2D(t,u+e.yx).r+texture2D(t,u-e.yx).r-4.*a.r;
float h=(2.*a.r-a.g+l*.17)*.988;float fb=(texture2D(t,u+e.xy*1.5).b+texture2D(t,u-e.xy*1.5).b+texture2D(t,u+e.yx*1.5).b+texture2D(t,u-e.yx*1.5).b)*.25;float f=mix(a.b,fb,.07)*mix(.972,.990,smoothstep(.1,.6,a.b));
vec2 p=c+(v-.5)*${PS}.;float g=texture2D(nz,p*.21+tm*.13).r;
for(int i=0;i<8;i++){vec4 S=s[i];if(S.z<=0.)continue;vec2 A=S.xy,B=q[i].xy,D=B-A,w=p-A;float k=clamp(dot(w,D)/max(dot(D,D),1e-4),0.,1.),d=length(w-D*k)/S.z;float m=exp(-d*d*2.2);h+=q[i].z*m;f=max(f,q[i].w*smoothstep(1.2,.1,d+(g-.5)*1.7)*(.35+1.1*g));}
f+=smoothstep(.10,.34,abs(h-a.r)*9.)*.05;vec2 m=smoothstep(vec2(0.),vec2(.06),v)*smoothstep(vec2(1.),vec2(.94),v);float z=m.x*m.y;gl_FragColor=vec4(clamp(h,-1.4,1.4)*z,a.r*z,min(f,1.4)*z,1.);}` });

  /* what the sea is like where: r height of the big waves, g depth, b metres to the nearest rock, a shade */
  const md = new Uint8Array(SM.nx * SM.nz * 4); for (let j = 0; j < SM.nz; j++) for (let i = 0; i < SM.nx; i++) { const q = map(SM.x + (i + .5) / SM.nx * SM.w, SM.z + (j + .5) / SM.nz * SM.h), k = (j * SM.nx + i) * 4; md[k] = clamp(q[0], 0, 1) * 255; md[k + 1] = clamp(q[1] / 5, 0, 1) * 255; md[k + 2] = clamp(q[2] / 30, 0, 1) * 255; md[k + 3] = clamp(q[3], 0, 1) * 255; }
  const mt = new T.DataTexture(md, SM.nx, SM.nz, T.RGBAFormat); mt.minFilter = mt.magFilter = T.LinearFilter; mt.needsUpdate = true;
  o.calm = (x, z) => { const u = clamp((x - SM.x) / SM.w * SM.nx - .5, 0, SM.nx - 1.001), v = clamp((z - SM.z) / SM.h * SM.nz - .5, 0, SM.nz - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, g = (p, q) => md[(q * SM.nx + p) * 4] / 255; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };

  /* height of the water, for whatever floats */
  const sum = (x, z, am, out) => { let dx = 0, dy = 0, dz = 0; for (let c = 0; c < 2; c++) { const g = am[c]; for (const w of W[c]) { const f = w.kx * x + w.kz * z + w.f, s = sin(f) * w.a * g; dx -= w.kx / w.k * s; dz -= w.kz / w.k * s; dy += cos(f) * w.a * g; } } out[0] = dx * CH; out[1] = dy; out[2] = dz * CH; }, Q = [0, 0, 0], am = [1, 1];
  const amps = (x, z) => { const a = o.calm(x, z) * o.rough; am[0] = a; am[1] = min(1.3, .16 + a * .95); };
  o.height = (x, z) => { amps(x, z); let u = x, v = z; for (let i = 0; i < 3; i++) { sum(u, v, am, Q); u = x - Q[0]; v = z - Q[2]; } return SEA + Q[1]; };

  /* the mirror */
  const RS = touch ? 384 : 768, mir = new T.WebGLRenderTarget(RS, RS >> 1, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), mc = new T.PerspectiveCamera(), pm4 = new T.Matrix4(), plane = new T.Plane(), cp = new T.Vector4(), qv = new T.Vector4(), v3 = new T.Vector3(), v4 = new T.Vector3(); mc.layers.set(3); sun.layers.enable(3); hemi.layers.enable(3);
  const mirror = () => { v3.setFromMatrixPosition(cam.matrixWorld); mc.position.set(v3.x, 2 * SEA - v3.y, v3.z); v4.set(0, 0, -1).applyQuaternion(cam.quaternion); mc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mc.up.y *= -1; mc.up.negate(); mc.lookAt(mc.position.x + v4.x, mc.position.y - v4.y, mc.position.z + v4.z); mc.projectionMatrix.copy(cam.projectionMatrix); mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
    pm4.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse); u.mv.value.copy(pm4);
    plane.setFromNormalAndCoplanarPoint(v3.set(0, 1, 0), v4.set(0, SEA - .04, 0)).applyMatrix4(mc.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = mc.projectionMatrix.elements; qv.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
    const a = R.shadowMap.autoUpdate, c = R.getClearAlpha(); R.shadowMap.autoUpdate = false; R.setClearAlpha(0); R.setRenderTarget(mir); R.clear(); R.render(S, mc); R.shadowMap.autoUpdate = a; R.setClearAlpha(c); };

  /* the net: rings that grow with distance */
  const NR = touch ? 150 : 250, NS = touch ? 160 : 288, P = [], ix = [], G = 1 + (touch ? .056 : .034); { let r = .35; for (let i = 0; i < NR; i++) { for (let j = 0; j < NS; j++) { const a = (j + (i % 2) * .5) / NS * 2 * PI; P.push(sin(a) * r, max(r * (G - 1), r * 2 * PI / NS), cos(a) * r); if (i) { const k = i * NS + j, k1 = i * NS + (j + 1) % NS, p = k - NS, p1 = k1 - NS; ix.push(p, k, k1, p, k1, p1); } } r *= G; r += .012; if (r > 2500) { r = 2500 + i; } } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setIndex(ix);
  const u = { a0: { value: rt[0].textures[0] }, b0: { value: rt[0].textures[1] }, a1: { value: rt[1].textures[0] }, b1: { value: rt[1].textures[1] }, a2: { value: rt[2].textures[0] }, b2: { value: rt[2].textures[1] }, pool: { value: null }, pc: { value: pc }, sm: { value: mt }, nz: { value: NOISE() }, mir: { value: mir.texture }, mv: { value: new T.Matrix4() }, ce: { value: new T.Vector2() }, rg: { value: 1 }, tm2: { value: 0 }, sunC: { value: new T.Color() }, sk: { value: new T.Color() }, fogC: { value: new T.Color() }, fogD: { value: .001 }, fl: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) }, big: { value: touch ? 0 : 1 }, ...skyU };
  const mat = new T.ShaderMaterial({ uniforms: u, transparent: true, side: T.DoubleSide, vertexShader: `uniform sampler2D a0,a1,a2,pool,sm;uniform vec2 ce,pc;uniform float rg;varying vec2 g;varying vec3 w;varying float hh;
void main(){vec2 x=ce+position.xz;float s=position.y;g=x;vec2 m=(x-vec2(${SM.x}.,${SM.z}.))/vec2(${SM.w}.,${SM.h}.);float a=texture2D(sm,m).r*rg;
vec3 d=textureLod(a0,x/${LEN[0]}.,max(0.,log2(s*${N}./${LEN[0]}.)+.4)).xyz*a+textureLod(a1,x/${LEN[1]},max(0.,log2(s*${N}./${LEN[1]})+.4)).xyz*min(1.3,.16+a*.95)+textureLod(a2,x/${LEN[2]},max(0.,log2(s*${N}./${LEN[2]})+.4)).xyz*min(1.2,.35+a*.7);
d.xz*=${CH};vec2 q=(x+d.xz-pc)/${PS}.+.5;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.)d.y+=clamp(textureLod(pool,q,0.).r*.45,-.3,.22)*smoothstep(2.5,.8,s);hh=d.y;w=vec3(x.x+d.x,${SEA}+d.y,x.y+d.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform sampler2D b0,b1,b2,a0,a1,pool,sm,nz,mir;uniform vec2 pc;uniform mat4 mv;uniform float rg,tm2,fogD,big;uniform vec3 sunC,sk,fogC;uniform vec4 fl[4];varying vec2 g;varying vec3 w;varying float hh;
${skyGL}
void main(){vec2 m=(g-vec2(${SM.x}.,${SM.z}.))/vec2(${SM.w}.,${SM.h}.);vec4 M=texture2D(sm,m);float a=M.r*rg,A1=min(1.3,.16+a*.95),A2=min(1.2,.35+a*.7),dep=M.g*5.,rk=M.b*30.;
vec3 V=cameraPosition-w;float D=length(V);V/=D;
vec4 s0=texture2D(b0,g/${LEN[0]}.),s1=texture2D(b1,g/${LEN[1]}),s2=texture2D(b2,g/${LEN[2]});vec2 r1=mat2(.8,.6,-.6,.8)*g;vec4 s3=texture2D(b2,r1/2.9+.3);
vec2 sl=s0.xy*a+s1.xy*A1+s2.xy*A2*1.15;vec2 s3r=vec2(.8*s3.x+.6*s3.y,-.6*s3.x+.8*s3.y);sl+=s3r*A2*1.05*exp(-D*.010);
vec2 q=(w.xz-pc)/${PS}.+.5;float pf=0.,ph=0.;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float e=1./${PN}.;vec4 p=texture2D(pool,q);ph=p.r;pf=p.b;sl+=vec2(texture2D(pool,q+vec2(e,0.)).r-texture2D(pool,q-vec2(e,0.)).r,texture2D(pool,q+vec2(0.,e)).r-texture2D(pool,q-vec2(0.,e)).r)*${(PN / PS / 2).toFixed(3)}*1.1;}
float jx=1.+(s0.z*a+s1.z*A1)*1.28,jz=1.+(s0.w*a+s1.w*A1)*1.28,jy=(texture2D(a0,g/${LEN[0]}.).w*a+texture2D(a1,g/${LEN[1]}).w*A1)*1.25,J=jx*jz-jy*jy;
vec3 n=normalize(vec3(-sl.x,1.,-sl.y));float nv=dot(n,V),gz=smoothstep(-.02,.07,nv);if(nv<.03){n=normalize(n+V*(.03-nv));nv=.03;}
vec3 L=sun;float up=smoothstep(-.03,.05,L.y);float F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.72,smoothstep(20.,400.,D));
vec3 rf=reflect(-V,n);rf.y=abs(rf.y)*.96+.03+.20*smoothstep(15.,300.,D)*min(a+.2,1.);rf=normalize(rf);vec3 sky=skyC(rf,big>.5?1.:0.);
vec4 mp=mv*vec4(w.x,${SEA},w.z,1.);vec2 mu=mp.xy/mp.w*.5+.5+n.xz*vec2(-.055,.10);vec4 mr=texture2D(mir,clamp(mu,.002,.998));sky=mix(sky,mr.rgb,clamp(mr.a,0.,1.));
float shade=M.a,occ=mix(.28,1.,shade);sky*=mix(.45,1.,shade);
vec3 H=normalize(V+L);float nh=max(dot(n,H),0.),ra=mix(.0022,.010,smoothstep(10.,500.,D)),rb=mix(.026,.055,smoothstep(8.,350.,D))*min(.35+a,1.),g1=nh*nh*(ra-1.)+1.,g2=nh*nh*(rb-1.)+1.;float bk=texture2D(nz,g/1.35+tm2*vec2(.05,-.04)).b,b2_=texture2D(nz,g*vec2(.21,.33)-tm2*vec2(.021,.013)).r;float sp=.45*min(ra/(3.14159*g1*g1),240.)+.95*rb/(3.14159*g2*g2)*smoothstep(.30,.66,bk*.45+b2_*.6)*1.7;float Fs=.02+.98*pow(1.-max(dot(V,H),0.),5.);vec3 spec=sunC*sp*Fs*.25/max(nv,.10)*max(dot(n,L),0.)*up*(1.-clamp(mr.a,0.,1.)*.92)*shade*gz;spec=min(spec,vec3(30.));
float lv=max(dot(-V,normalize(vec3(L.x,L.y*.4,L.z))),0.),cr=clamp(hh*.62+.26,0.,1.7);
vec3 deep=vec3(.003,.021,.028),tq=vec3(.012,.235,.165);vec3 body=deep*(sk*1.7+sunC*.30*up);
body+=tq*(sunC*up*occ*(cr*cr*pow(lv,2.2)*.80*pow(clamp(.62-.5*dot(n,L),0.,1.),1.6)+.024*cr*nv)+sk*(.075*cr*cr+.012)*(1.-F));
float shal=exp(-dep*1.1);body+=tq*(sk*.35+sunC*.10*max(L.y,0.)*3.)*shal*.35;
float tx=texture2D(nz,g/5.3+tm2*vec2(.013,.009)).g,ty=texture2D(nz,g/1.9-tm2*vec2(.017,.012)).g,lace=1.-min(tx*.75+ty*.45,1.),cl=texture2D(nz,g/23.+tm2*.004).r;
float foam=smoothstep(.62,.10,J+(cl-.5)*.5)*smoothstep(.30,.75,lace+.18)*.95*smoothstep(.15,.7,a);
foam+=smoothstep(.95,.35,J)*smoothstep(.66,.92,lace)*.16*smoothstep(.2,.8,a)*exp(-D*.004);
float ed=rk+(cl-.5)*7.-1.6*sin(tm2*.8+g.x*.11+g.y*.07)*1.2;foam=max(foam,smoothstep(6.5,1.,ed)*(.35+.75*smoothstep(.15,.7,lace)));foam=max(foam,smoothstep(13.,3.,ed)*smoothstep(.5,.85,lace)*.7);
foam=max(foam,smoothstep(.30,.08,dep+(tx-.5)*.18)*smoothstep(.02,.10,dep)*smoothstep(.35,.7,lace)*.4);
for(int i=0;i<4;i++)if(fl[i].z>0.){float d=length((w.xz-fl[i].xy))/fl[i].z,k=smoothstep(1.25,.25,d+(cl-.5)*.5);vec2 o=normalize(w.xz-fl[i].xy+.001);float p1=fract(tm2*.45),p2=fract(p1+.5),wt=abs(p1*2.-1.);float ch=mix(texture2D(nz,(w.xz-o*p1*7.)/8.).r,texture2D(nz,(w.xz-o*p2*7.)/8.+.4).r,wt),c2=mix(texture2D(nz,(w.xz-o*p1*5.)/3.1).g,texture2D(nz,(w.xz-o*p2*5.)/3.1+.4).g,wt);foam=max(foam,k*(.25+1.05*smoothstep(.36,.60,ch))*(.45+.75*(1.-c2)));}
float t3=texture2D(nz,g/.83+vec2(.2,.6)).g,l3=1.-min(tx*.35+ty*.55+t3*.45,1.);float wf=smoothstep(1.02-pf*1.15,1.30-pf*.95,l3+.24*cl);foam=max(foam,clamp(wf,0.,1.)*smoothstep(.02,.2,pf));foam=clamp(foam,0.,1.);
vec3 fn=normalize(vec3(-sl.x*.6-(tx-.5)*.5,1.,-sl.y*.6-(ty-.5)*.5));vec3 fc=vec3(.80,.86,.87)*(sunC*up*shade*(max(dot(fn,L),0.)*.75+.10+.22*pow(lv,2.))*.318+sk*(.45+.25*fn.y))*(.72+.4*lace);
body+=tq*pf*.25*(sunC*up*.10+sk*.5);
vec3 c=mix(body,sky,F)+spec;c=mix(c,fc,foam*.94);
float al=clamp(1.-exp(-max(dep,0.)*1.7)*(1.-F)*.93,0.,1.);al=max(al*smoothstep(.0,.06,dep),foam*step(.02,dep));
vec3 hz=skyC(normalize(vec3(-V.x,.028,-V.z)),0.);float fg=1.-exp(-fogD*fogD*D*D);c=mix(c,mix(fogC,hz,.75),fg);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const net = new T.Mesh(geo, mat); net.frustumCulled = false; net.renderOrder = 1; S.add(net); net.visible = false; o.net = net; o.u = u;

  /* once per frame, before the picture is drawn */
  o.step = (dt, cx, cz) => {
    o.t += dt; for (const c of W) for (const w of c) w.f = (w.p - w.w * o.t) % (2 * PI);
    u.tm2.value = o.t % 3600; u.rg.value = o.rough; u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); u.sk.value.copy(hemi.color).multiplyScalar(hemi.intensity * .318); u.fogC.value.copy(S.fog.color); u.fogD.value = S.fog.density; o.falls.forEach((f, i) => u.fl.value[i].set(f.x, f.z, f.r, 0));
    o.cx = cx; o.cz = cz; o.dt = (o.dt || 0) + dt;
  };
  o.render = still => {
    if (!net.visible) return; const old = R.getRenderTarget(), ac = R.autoClear, tm = R.toneMapping, vis = net.visible, sh = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
    for (let c = 0; c < 3; c++) { W[c].forEach((w, i) => wm.uniforms.w.value[i].set(w.kx, w.kz, w.a, w.f)); wm.uniforms.L.value = LEN[c]; draw(wm, rt[c]); }
    // the pool moves in whole cells so that nothing smears
    const cell = PS / PN, X = Math.round(o.cx / cell) * cell, Z = Math.round(o.cz / cell) * cell; let dx = (X - pc.x) / PS, dz = (Z - pc.y) / PS; if (abs(dx) > 1 || abs(dz) > 1) dx = dz = 3; const any = o.splats.length > 0; calm = any ? 0 : calm + (o.dt || 0); let n = clamp(Math.round((o.dt || 0) * 60 + poolT), 0, 3); poolT = clamp((o.dt || 0) * 60 + poolT - n, -1, 1); o.dt = 0; if (dx || dz) n = max(1, n);
    if (calm < 25) for (let i = 0; i < n; i++) { const U = pm.uniforms; U.t.value = pa.texture; U.sh.value.set(i ? 0 : dx, i ? 0 : dz); if (!i) pc.set(X, Z); U.tm.value = o.t % 60; for (let k = 0; k < 8; k++) { const s = o.splats[k]; if (s) { U.s.value[k].set(s.x0, s.z0, s.r, 0); U.q.value[k].set(s.x1, s.z1, s.h / n, s.f); } else U.s.value[k].z = 0; } draw(pm, pb); [pa, pb] = [pb, pa]; } else pc.set(X, Z); o.splats.length = 0; u.pool.value = pa.texture;
    u.ce.value.set(cam.position.x, cam.position.z); net.visible = false; if (!o.eco || (o.odd = !o.odd)) mirror(); net.visible = vis;
    R.setRenderTarget(old); R.autoClear = ac; R.shadowMap.autoUpdate = sh;
  };
  o.save = () => { o.eco = 1; u.big.value = 0; }; o.dispose = () => { rt.forEach(r => r.dispose()); pa.dispose(); pb.dispose(); mir.dispose(); };
  return o;
}
