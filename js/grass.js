/* Grass around the camera: single curved blades close by, tufts further out, a few wild flowers in between.
   The instances wrap around the viewer like a torus and everything else (height, density, colour, wind, bending) happens in the shader.
   Whoever walks, drives or rolls through it presses it down: `press` writes into a small map that follows the viewer, and the blades rise again. */
import * as T from 'three';
export function createGrass({ S, heights, nx, nz, step, x0, z0, cover, ground, roads, cell, bare, sunDir, X0, Z0, touch }) {
  const { cos, sin, max, min, floor, exp, hypot, random: rnd } = Math, f1 = v => (v < 0 ? `(${v.toFixed(3)})` : v.toFixed(3));
  const tx = (d, w, h, f, t, wrap) => { const q = new T.DataTexture(d, w, h, f, t); if (wrap) q.wrapS = q.wrapT = T.RepeatWrapping; if (t !== T.FloatType) q.minFilter = q.magFilter = T.LinearFilter; q.needsUpdate = true; return q; };
  // soft tiling noise: gusts, tussocks and patches of longer grass
  const NQ = 64, nd = new Uint8Array(NQ * NQ * 4); for (let k = 0; k < 4; k++) { const oct = [[4, .5], [8, .3], [16, .2]].map(([n, a]) => [n, a, Float32Array.from({ length: n * n }, rnd)]), v = new Float32Array(NQ * NQ); let lo = 9, hi = -9; for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) { let s = 0; for (const [n, a, g] of oct) { const x = i / NQ * n, y = j / NQ * n, ix = floor(x), iy = floor(y), e = t => t * t * (3 - 2 * t), fx = e(x - ix), fy = e(y - iy), G = (p, q) => g[(q % n) * n + p % n]; s += a * ((G(ix, iy) * (1 - fx) + G(ix + 1, iy) * fx) * (1 - fy) + (G(ix, iy + 1) * (1 - fx) + G(ix + 1, iy + 1) * fx) * fy); } v[j * NQ + i] = s; lo = min(lo, s); hi = max(hi, s); } for (let i = 0; i < v.length; i++) nd[i * 4 + k] = 255 * (v[i] - lo) / (hi - lo); }
  // where nothing may grow: roads, paths, car parks, buildings
  const turf = (x, z) => { const a = x + 98.5, b = z - 290.5, c = cos(-.55), q = sin(-.55); return Math.abs(c * a + q * b) < 7.7 && Math.abs(c * b - q * a) < 6 || bare(x, z); }, MW = floor(-2 * X0), MH = floor(-2 * Z0), md = new Uint8Array(MW * MH); for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) md[j * MW + i] = cell(X0 + i + .5, Z0 + j + .5) & 240 || turf(X0 + i + .5, Z0 + j + .5) ? 0 : 255;
  // between a street and its house fronts only real lawn (green in the aerial photo) counts, never tall wild grass
  const ring = Array.from({ length: 8 }, (_, k) => [cos(k * .7854), sin(k * .7854)]), nearTo = (x, z, r, bit) => ring.some(([a, b]) => cell(x + a * r, z + b * r) & bit); for (let j = 0; j < MH; j += 2) for (let i = 0; i < MW; i += 2) { const x = X0 + i + 1, z = Z0 + j + 1; if ((nearTo(x, z, 3, 128) || nearTo(x, z, 7, 128)) && (nearTo(x, z, 8, 16) || nearTo(x, z, 15, 16))) for (const q of [0, 1]) for (const w of [0, 1]) { const o = (j + q) * MW + i + w; if (j + q < MH && i + w < MW && md[o]) md[o] = 150; } }
  const PN = 128, PS = .2, PW = PN * PS, pd = new Uint8Array(PN * PN * 4), pf = new Float32Array(PN * PN * 3), pt = tx(pd, PN, PN, T.RGBAFormat, T.UnsignedByteType, true); for (let i = 0; i < pd.length; i += 4) pd[i] = pd[i + 1] = 128; let cx = 0, cz = 0, live = 0, last = 0;
  const ct = new T.Texture(cover); ct.colorSpace = T.NoColorSpace; ct.generateMipmaps = false; ct.minFilter = T.LinearFilter; ct.needsUpdate = true;
  const u = { ht: { value: tx(heights, nx, nz, T.RedFormat, T.FloatType) }, ct: { value: ct }, gt: { value: ground }, rt: { value: roads }, mt: { value: tx(md, MW, MH, T.RedFormat, T.UnsignedByteType) }, nt: { value: tx(nd, NQ, NQ, T.RGBAFormat, T.UnsignedByteType, true) }, pt: { value: pt }, eye: { value: new T.Vector3() }, time: { value: 0 }, sunD: { value: sunDir } };
  u.mt.value.unpackAlignment = 1; u.mt.value.needsUpdate = true;

  const make = (kind, N, R, verts, idx) => {
    const off = new Float32Array(N * 4).map(rnd), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Array(verts.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); g.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
    const m = new T.MeshStandardMaterial({ roughness: .78, side: T.DoubleSide }), fl = kind === 'flower', tuft = kind === 'tuft';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 off;uniform highp sampler2D ht;uniform sampler2D ct,gt,rt,mt,nt,pt;uniform vec3 eye,sunD;uniform float time;varying vec3 gc;vec3 gN,gP;float slope;
float hh(ivec2 i){return texelFetch(ht,clamp(i,ivec2(0),ivec2(${nx - 1},${nz - 1})),0).r;}
float groundY(vec2 w){vec2 q=(w-vec2(${f1(x0)},${f1(z0)}))/${step.toFixed(4)};ivec2 i=ivec2(floor(q));vec2 f=fract(q);float a=hh(i),b=hh(i+ivec2(1,0)),c=hh(i+ivec2(0,1)),d=hh(i+ivec2(1,1));slope=length(vec2(b-a,c-a))/${step.toFixed(4)};return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
void grass(){
vec2 L=vec2(${f1(2 * R)}),w=off.xy*L;w+=floor((eye.xz-w)/L+.5)*L;${tuft ? 'vec2 root=w;w+=(position.zx-.5)*0.;' : ''}
vec2 uv0=vec2((w.x-${f1(X0)})/${f1(-2 * X0)},(w.y-${f1(Z0)})/${f1(-2 * Z0)}),uvg=vec2(uv0.x,1.-uv0.y);float ds=distance(w,eye.xz);gP=vec3(w.x,-999.,w.y);gN=vec3(0.,1.,0.);gc=vec3(0.);
if(ds>${f1(R)}||uv0.x<0.||uv0.x>1.||uv0.y<0.||uv0.y>1.)return;
vec3 tc=textureLod(gt,uvg,1.5).rgb;float lp=dot(tc,vec3(.3,.6,.1)),gr=smoothstep(.0,.055,(tc.g*2.-tc.r-tc.b)/(lp*3.+.05)*.6);
vec3 rd=(textureLod(rt,uvg,0.).rgb-.50196)*15.9375;float edge=1.-smoothstep(-.75,-.3,max(rd.r,max(rd.g,rd.b)));
float urb=smoothstep(-7.4,-5.,rd.r)*(1.-gr)*smoothstep(.09,.17,lp),open=textureLod(mt,uv0,0.).r,cov=max(mix(0.,textureLod(ct,uvg,0.).r,smoothstep(.65,.95,open)),max(gr,smoothstep(.65,.95,open)*.85*(1.-urb)*smoothstep(.02,.06,lp)))*(1.-smoothstep(.2,.55,urb))*edge*smoothstep(.2,.5,open);
vec4 n1=textureLod(nt,w/11.,0.),n2=textureLod(nt,w/53.,0.);
float id=fract(off.z*7.31+off.w*3.17),wild=clamp(smoothstep(.5,.85,n2.r)*.8+(1.-gr)*.55,0.,1.)*smoothstep(.6,.95,open);
if(off.z*.86+.04>cov*(.8+.5*n1.g))return;
${fl ? 'if(n2.g<.42||wild>.95)return;' : ''}
float gy=groundY(w);if(slope>.62)return;
float fade=smoothstep(${f1(R)},${f1(R * .62)},ds);
float H=mix(.095+.06*off.w,.2+.24*off.w*off.w,wild)*(.78+.44*n1.r)*fade${tuft ? '*1.12*(.7+.6*position.z)' : fl ? '*1.25+.03' : ''};
float a=off.w*6.2832+n1.b*4.${tuft ? '+position.z*41.' : ''};vec2 fd=vec2(cos(a),sin(a));${tuft ? 'w+=vec2(cos(a*1.7),sin(a*1.7))*(.03+.11*fract(position.z*7.7));' : ''}
// wind: broad gusts travel over the lawn, every blade also trembles on its own
vec2 wd=vec2(.8,.6);float g1=textureLod(nt,(w-wd*time*3.4)/29.,0.).r,g2=textureLod(nt,(w-wd*time*2.1)/6.5,0.).g,gust=.1+.85*smoothstep(.32,.85,g1)*(.55+.45*g2);
float flut=sin(time*(5.5+3.*id)+off.w*43.+w.x*1.7)*.11*(.25+gust);
vec4 pr=textureLod(pt,w/${f1(PW)},0.);float am=pr.b*smoothstep(${f1(PW * .5)},${f1(PW * .42)},ds);vec2 pv=(pr.xy-.50196)*2.;
vec2 B=fd*(.28+.45*id)*(1.-.6*am)+wd*(gust*.8+flut)*(1.-am)+pv*2.4*am;B+=fd*sin(time*13.+off.w*50.)*.5*am*(1.-am);
float th=clamp(length(B),.02,1.48);vec2 bd=normalize(B+1e-4);th=mix(th,1.45,am*am);
float t=position.y,q=th*t;vec3 pos=vec3(bd.x*(1.-cos(q))/th,sin(q)/th,bd.y*(1.-cos(q))/th)*H;
vec2 vd=normalize(w-eye.xz+1e-4),sd=normalize(mix(vec2(-fd.y,fd.x),vec2(-vd.y,vd.x)*sign(dot(vec2(-fd.y,fd.x),vec2(-vd.y,vd.x))+1e-4),.45));
float wi=(.0058+.003*id)*(1.+ds*${tuft ? '.15' : '.12'})*(1.+wild*.25)*(1.-pow(t,1.7)*.93);
${fl ? `float kind=step(.6,id);if(position.x>1.5||position.x<-1.5){}
float hd=step(1.5,abs(position.x));vec2 pt2=vec2(cos(position.z),sin(position.z))*(abs(position.x)>2.5?1.:.0);
pos.xz+=mix(sd*position.x*.0032*(1.+ds*.1),pt2*mix(.021,.016,kind)*(1.+ds*.05)*fade,hd);pos.y+=hd*(abs(position.x)>2.5?.004:.0)*(1.-kind);` : 'pos.xz+=sd*position.x*wi;'}
gN=normalize(mix(vec3(0.,1.,0.),vec3(-bd.x*cos(q),sin(q)+.25,-bd.y*cos(q)),.42)+vec3(sd.x,0.,sd.y)*position.x*.35);
gP=vec3(w.x+pos.x,gy+pos.y-.012,w.y+pos.z);
// colour follows the lawn underneath; light shines through the tips when looking towards the sun
vec3 green=mix(vec3(.70,1.05,.25),vec3(.98,1.08,.27),n1.a*.75+id*.25),straw=vec3(1.22,1.0,.5);
vec3 cl=mix(green,straw,clamp((1.-gr)*.62+step(.93,id)*.55+wild*t*.22,0.,1.));
float back=pow(max(dot(normalize(gP-eye),sunD),0.),3.);
gc=cl*mix(lp,.13,.45)*mix(.62,1.5,pow(t,.8))*(.86+.28*off.w)*(1.+back*t*1.1)*(1.+(gust-.4)*.28*t)*(1.-.25*am);
${fl ? 'if(hd>.5)gc=mix(abs(position.x)>2.5?vec3(.80,.79,.76):vec3(.75,.42,.03),vec3(.82,.52,.02),kind);' : ''}
}`)
        .replace('#include <beginnormal_vertex>', 'grass();vec3 objectNormal=gN;').replace('#include <begin_vertex>', 'vec3 transformed=gP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gc;').replace('#include <color_fragment>', 'diffuseColor.rgb=wxDull(gc);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;');
    }; m.customProgramCacheKey = () => 'grass-' + kind;
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; S.add(mesh); return mesh;
  };
  // one blade: x is the side, y runs from root to tip, z tells the blades of a tuft apart
  const blade = (n, z, P, I) => { const k = P.length / 3; for (let i = 0; i < n; i++) P.push(1, i / n, z, -1, i / n, z); P.push(0, 1, z); for (let i = 0; i < n; i++) { const a = k + i * 2; if (i < n - 1) I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else I.push(a, a + 1, a + 2); } };
  const P1 = [], I1 = [], P2 = [], I2 = [], P3 = [], I3 = []; blade(touch ? 3 : 4, 0, P1, I1); for (let i = 0; i < (touch ? 5 : 6); i++) blade(2, (i + .5) / 6, P2, I2);
  blade(2, 0, P3, I3); { const k = P3.length / 3; P3.push(2, 1, 0); for (let i = 0; i < 7; i++) P3.push(3, 1, i / 7 * 6.283); for (let i = 0; i < 7; i++) I3.push(k, k + 1 + i, k + 1 + (i + 1) % 7); }
  const near = make('blade', touch ? 17000 : 78000, touch ? 7 : 11.5, P1, I1), far = make('tuft', touch ? 7000 : 26000, touch ? 22 : 37, P2, I2), flo = make('flower', touch ? 500 : 1700, touch ? 12 : 20, P3, I3), all = [near, far, flo]; let shown = true;

  /* press the grass at x,z within radius r; (dx,dz) is the way it is swept, `a` how flat it ends up */
  const press = (x, z, r, a = 1, dx = 0, dz = 0) => { if (Math.abs(x - cx * PS) > PW * .46 || Math.abs(z - cz * PS) > PW * .46) return; const n = Math.ceil(r / PS), ix = floor(x / PS), iz = floor(z / PS); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const qx = (ix + i + .5) * PS - x, qz = (iz + j + .5) * PS - z, d = hypot(qx, qz); if (d > r + PS * .5) continue; const k = a * min(1, (r + PS * .5 - d) / (PS * 1.2)), o = (((iz + j) % PN + PN) % PN * PN + ((ix + i) % PN + PN) % PN) * 3; if (k < pf[o + 2] * .9) continue; let vx = qx / (d + .06) + dx, vz = qz / (d + .06) + dz; const l = hypot(vx, vz) || 1; pf[o] = vx / l; pf[o + 1] = vz / l; pf[o + 2] = max(pf[o + 2], k); live = 1; } };
  const recentre = (x, z) => { const nx_ = floor(x / PS), nz_ = floor(z / PS), H = PN / 2; if (nx_ === cx && nz_ === cz) return; const wipe = (c, o, col) => { const m = min(PN, Math.abs(c - o)), s = Math.sign(c - o); for (let k = 0; k < m; k++) { const e = ((s > 0 ? c + H - 1 - k : c - H + k) % PN + PN) % PN; for (let i = 0; i < PN; i++) pf[(col ? i * PN + e : e * PN + i) * 3 + 2] = 0; } }; wipe(nx_, cx, true); wipe(nz_, cz, false); cx = nx_; cz = nz_; };
  const settle = dt => { if (!live) return; live = 0; const a = exp(-dt / 9), b = exp(-dt / 1.1); for (let i = 0, j = 0; i < pf.length; i += 3, j += 4) { let v = pf[i + 2]; if (v > 0) { v *= v > .55 ? a : b; if (v < .012) v = 0; else live = 1; pf[i + 2] = v; } if (v || pd[j + 2]) { pd[j] = 128 + pf[i] * 127; pd[j + 1] = 128 + pf[i + 1] * 127; pd[j + 2] = v * 255; } } pt.needsUpdate = true; };
  return { mesh: near, press, at: (x, z) => pf[((floor(z / PS) % PN + PN) % PN * PN + (floor(x / PS) % PN + PN) % PN) * 3 + 2], show(v) { shown = v; }, less() { for (const m of all) m.geometry.instanceCount = floor(m.geometry.instanceCount * .5); },
    update(cam, car, t, down, bodies) { const on = cam.position.y < car.y + 40 || bodies; for (const m of all) m.visible = !!on && shown; if (!on) return; u.eye.value.copy(cam.position); u.time.value = t; const dt = min(.1, max(0, t - last)); last = t; recentre(cam.position.x, cam.position.z);
      if (down) { const s = sin(car.h), c = cos(car.h), v = min(1, hypot(car.vx, car.vz) / 5), dx = car.vx * .09, dz = car.vz * .09; for (const f of [1.38, .7, 0, -.7, -1.42]) for (const r of [-.78, 0, .78]) press(car.x + s * f + c * r, car.z + c * f - s * r, r && Math.abs(f) > 1 ? .34 : .44, r && Math.abs(f) > 1 ? 1 : .86, dx * v, dz * v); }
      if (bodies) for (const [x, z, r, a, vx, vz] of bodies) press(x, z, r, a, vx, vz); settle(dt); } };
}
