/* Walking through water: every step pushes a ring of real little waves across the surface, throws up drops that make rings of their own where
   they land, leaves foam behind a runner, and sounds the way water does round a boot. Works in the sea, the ponds and the brook.
   A car does it on a bigger scale: a bow wave, sheets of spray from the wheels, a wake of foam, and water running off it afterwards. */
import * as T from 'three';
const { sin, cos, min, max, hypot, floor, PI, random } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createWade({ S, touch, skyU, skyGL, sun, surface, shot, audio, muted, W, night, sea, ear, car, murk, wheels }) {
  /* ---- rings: a packet of waves runs outwards; the picture bends the sky the way the slope of the water would ---- */
  const N = touch ? 48 : 110, geo = new T.PlaneGeometry(2, 2).rotateX(-PI / 2), dat = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), pos = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); dat.usage = pos.usage = T.DynamicDrawUsage; geo.setAttribute('dat', dat); geo.setAttribute('at', pos);
  const u = { ...skyU, sunC: { value: new T.Color() } }, mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: u,
    vertexShader: 'attribute vec4 dat;attribute vec3 at;varying vec4 d;varying vec2 p;varying vec3 w;void main(){d=dat;p=position.xz*dat.w;w=at+vec3(p.x,0.,p.y);gl_Position=d.y>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.);}',
    fragmentShader: `varying vec4 d;varying vec2 p;varying vec3 w;uniform vec3 sunC;
${skyGL}
void main(){float r=length(p),t=d.x,f=.16+t*.78,q=r-f,wd=.10+t*.17;vec2 o=p/max(r,.001);
float e=exp(-q*q/(wd*wd))*smoothstep(d.w,d.w*.72,r)*d.y,k=6.283/(.15+t*.11),sl=cos(q*k)*e;
/* what is left inside: the surface still rocking where the foot went in */
sl+=sin(r*21.-t*13.)*exp(-r*r*13.)*exp(-t*3.6)*d.y*.42;
vec3 V=normalize(cameraPosition-w),n=normalize(vec3(-o.x*sl*.5,1.,-o.y*sl*.5));float a=abs(sl);if(a<.012)discard;
vec3 R=reflect(-V,n);R.y=abs(R.y)+.02;vec3 c=skyC(normalize(R),0.);float F=.10+.90*pow(1.-max(dot(n,V),0.),4.);
float hi=max(dot(normalize(V+sun),n),0.);c=c*F*1.25+sunC*pow(hi,260.)*1.6;
/* the side turned away shows the dark of the water */
float up=clamp(.5+.5*dot(n.xz,normalize(V.xz+.0001))*5.,0.,1.);c=mix(c*.42,c*1.4,up);
gl_FragColor=vec4(c,clamp(a*1.05,0.,.62)*smoothstep(.0,.10,a));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), mesh = new T.InstancedMesh(geo, mat, N); { const I = new T.Matrix4(); for (let i = 0; i < N; i++) mesh.setMatrixAt(i, I); } mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; S.add(mesh);
  const L = Array.from({ length: N }, () => ({ t: 0, l: 0 })); let ri = 0; const ring = (x, y, z, s, life = 1.6, late = 0) => { const i = ri = (ri + 1) % N, q = L[i]; q.t = -late; q.l = life; q.s = s; pos.setXYZ(i, x, y + .012, z); dat.setXYZW(i, 0, 0, 0, .3 + life * .82); };

  /* ---- drops and mist: thrown once, then the picture works out the flight by itself. A drop is drawn along the way it flies ---- */
  const ND = touch ? 520 : 2600, dg = new T.PlaneGeometry(1, 1), ats = ['at', 'vel', 'inf'].map((n, i) => { const a = new T.InstancedBufferAttribute(new Float32Array(ND * (i < 2 ? 3 : 4)), i < 2 ? 3 : 4); a.usage = T.DynamicDrawUsage; dg.setAttribute(n, a); return a; }), du = { now: { value: 0 }, tint: { value: new T.Color() } };
  const dm = new T.InstancedMesh(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: du,
    vertexShader: `attribute vec3 at,vel;attribute vec4 inf;uniform float now;varying vec2 p;varying float a,m;
void main(){float t=now-inf.x;m=inf.w;p=position.xy*2.;if(t<0.||t>inf.y){gl_Position=vec4(2.,2.,2.,1.);return;}
float g=m>.5?1.2:10.4,k=m>.5?2.2:.35;vec3 w=at+vel*(1.-exp(-k*t))/k-vec3(0.,.5*g*t*t,0.),v=vel*exp(-k*t)-vec3(0.,g*t,0.);if(w.y<at.y-.06&&m<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
vec4 c=viewMatrix*vec4(w,1.);vec2 q=(viewMatrix*vec4(v,0.)).xy;float l=length(q);q=l>.01?q/l:vec2(0.,1.);float s=m>.5?inf.z*(1.+t*3.):inf.z,b=m>.5?s:s+min(l,14.)*.011;
c.xy+=q*position.y*2.*b+vec2(q.y,-q.x)*position.x*2.*s;a=m>.5?(1.-t/inf.y)*.15:min(1.,(inf.y-t)*8.)*.8;a*=smoothstep(.7,3.,-c.z);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 p;varying float a,m;uniform vec3 tint;void main(){float r=dot(p,p);if(r>1.)discard;float f=m>.5?(1.-r)*(1.-r):smoothstep(1.,.45,r);gl_FragColor=vec4(tint*(m>.5?1.:.82+.5*smoothstep(.5,.0,length(p-vec2(-.2,.35)))),f*a);
#include <colorspace_fragment>
}` }), ND); { const I = new T.Matrix4(); for (let i = 0; i < ND; i++) { dm.setMatrixAt(i, I); ats[2].setX(i, -99); } } dm.frustumCulled = false; dm.renderOrder = 3; dm.visible = false; S.add(dm);
  let di = 0, clock = 0, till = 0, dirty = false; const fly = (x, y, z, vx, vy, vz, l, s, m = 0) => { const i = di = (di + 1) % ND; ats[0].setXYZ(i, x, y, z); ats[1].setXYZ(i, vx, vy, vz); ats[2].setXYZW(i, clock, l, s, m); till = max(till, clock + l); dirty = true; };
  const drops = (x, y, z, n, vx, vz, up, wide, big = 1) => { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, o = random(), dx = sin(a) * wide * o + vx, dz = cos(a) * wide * o + vz, v = up * (.35 + .75 * random()), l = v / 5.2 + .1; fly(x + sin(a) * .09, y + .02, z + cos(a) * .09, dx, v, dz, l, (.004 + random() ** 2 * .013) * big); if (random() < (touch ? .15 : .3)) ring(x + dx * l * .9, y, z + dz * l * .9, .28 + random() * .2, .6, l * .9); } };
  const mist = (x, y, z, vx, vz, s) => fly(x, y + .05, z, vx, .35 * s, vz, .55, .16 + .2 * s, 1);

  /* ---- foam that is left on the water: lacy patches that spread, break up and drift with the stream ---- */
  const NF = touch ? 40 : 90, fg = new T.PlaneGeometry(2, 2).rotateX(-PI / 2), fa = new T.InstancedBufferAttribute(new Float32Array(NF * 4), 4), fi = new T.InstancedBufferAttribute(new Float32Array(NF * 4), 4); fa.usage = fi.usage = T.DynamicDrawUsage; fg.setAttribute('at', fa); fg.setAttribute('inf', fi);
  const fm = new T.InstancedMesh(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: du,
    vertexShader: 'attribute vec4 at,inf;uniform float now;varying vec2 p,o;varying float k;void main(){float t=now-inf.x;k=t/inf.y;p=position.xz;if(t<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float s=inf.z*(.55+.75*sqrt(k));o=at.xz+p*s;gl_Position=projectionMatrix*viewMatrix*vec4(at.x+p.x*s,at.y,at.z+p.y*s,1.);}',
    fragmentShader: `varying vec2 p,o;varying float k;uniform vec3 tint;uniform float now;
vec2 h(vec2 c){return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);}
float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),e=h(i+g);e=g+.5+.38*sin(now*.9+6.28*e)-f;float d=dot(e,e);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i).x,h(i+vec2(1.,0.)).x,f.x),mix(h(i+vec2(0.,1.)).x,h(i+vec2(1.,1.)).x,f.x),f.y);}
/* clouds of small bubbles, torn open by noise: thick at first, then only threads are left */
void main(){float r=length(p);if(r>1.)discard;vec2 q=o+.16*vec2(vn(o*4.+now*.3),vn(o*4.+9.-now*.25))+.05*vec2(vn(o*13.),vn(o*13.+5.));
float n=vn(q*2.6)*.5+vn(q*6.1+3.)*.32+vn(q*14.+7.)*.18,b=smoothstep(.02,.34,cell(q*15.)),b2=smoothstep(.03,.3,cell(q*31.+4.)),edge=1.-smoothstep(.25,1.,r+(n-.5)*.7),cut=.34+.34*k,f=smoothstep(cut,cut+.22,n)*edge;
f*=mix(.95-.55*b*b2,.8*(1.-b)+.25*(1.-b2),smoothstep(.0,.7,k));f*=(1.-k)*(1.-k*.4);if(f<.01)discard;gl_FragColor=vec4(tint,min(f,.8));
#include <colorspace_fragment>
}` }), NF); { const I = new T.Matrix4(); for (let i = 0; i < NF; i++) { fm.setMatrixAt(i, I); fi.setXYZW(i, -99, 1, 1, 0); } } fm.frustumCulled = false; fm.renderOrder = 1; fm.visible = false; S.add(fm);
  let fx = 0, fTill = 0; const foam = (x, y, z, s, l) => { const i = fx = (fx + 1) % NF; fa.setXYZW(i, x, y + .008, z, 0); fi.setXYZW(i, clock, l, s, 0); fa.needsUpdate = fi.needsUpdate = true; fTill = max(fTill, clock + l); };

  /* ---- sound: the slap, the wash after it, and a bubble or two ---- */
  const bubble = (f, v, late) => { const a = audio(); if (!a || muted()) return; const x = a.x, t = x.currentTime + late, o = x.createOscillator(), g = x.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.7 + random()), t + .075); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + .085); o.connect(g); g.connect(a.m); o.start(t); o.stop(t + .1); };
  const splash = (s, dp) => { const r = random, d = clamp(dp / .5, 0, 1); shot('bandpass', 820 - 380 * d + r() * 260, .7, .30 * s, .13 + .10 * d); shot('lowpass', 420 + r() * 160, .8, .34 * s * (.4 + d), .20); shot('highpass', 2300 + r() * 900, .4, .10 * s, .26 + .2 * s); setTimeout(() => shot('bandpass', 1300 + r() * 700, .5, .09 * s, .34), 70 + r() * 60); for (let i = 0; i < 1 + r() * 3; i++) bubble(260 + r() * 420 - 120 * d, .045 * min(1.2, s), .05 + r() * .22); };

  /* ---- whoever stands in water ---- */
  const seen = new Map(), at = (o, id, dt, mine) => {
    let q = seen.get(id); if (!q) seen.set(id, q = { ph: 0, in: false, ix: 0, t: 0, air: 0 }); const f = surface(o.x, o.z), dp = f ? f.y - o.y : 0, v = o.v || 0, near = mine ? 1 : clamp(1 - hypot(o.x - ear().x, o.z - ear().z) / 26, 0, 1);
    if (!f || dp < .03) { q.in = false; q.air = o.air > 0 ? max(q.air, o.air) : 0; return 0; }
    const y = sea(o.x, o.z) ?? f.y, h = o.h, s = sin(h), k = cos(h), sz = o.L?.size || 1, p = clamp(v / 5.4, 0, 1.5), add = (x, z, r, hh, ff) => { if (mine) W.pool?.(x, z, r, hh, ff); };
    /* in from the shore, or down from a jump */
    if (!q.in) { q.in = true; const j = q.air > .12 ? 1 : 0, e = j ? 1.5 : .45 + p * .7; ring(o.x, y, o.z, .8 + e * .5, 2.1); if (j) { ring(o.x, y, o.z, .9, 2.5, .16); ring(o.x, y, o.z, .7, 2.6, .34); add(o.x, o.z, .7, -.16, .9); } drops(o.x, y, o.z, j ? touch ? 34 : 110 : 14, s * v * .3, k * v * .3, j ? 3.4 : 1.7, j ? 1.9 : .9, j ? 1.25 : 1); if (j) for (let i = 0; i < 6; i++) mist(o.x, y, o.z, (random() - .5) * 2.2, (random() - .5) * 2.2, 1); if (near > .05) splash(e * near, dp); } q.air = 0;
    /* four hooves, one after the other */
    if (o.ride === 2) { if (v < .3) { if ((q.t += dt) > 2.4) { q.t = random(); ring(o.x + s * .56, y, o.z + k * .56, .3, 1.6); } return dp; } q.t += v * dt; if (q.t < .42 + p * .25) return dp; q.t = 0; const i = q.ix = (q.ix + 1) % 4, e = i < 2 ? .15 : -.15, l = i % 2 ? .62 : -.6, x = o.x + s * l + k * e, z = o.z + k * l - s * e; if (!surface(x, z)) return dp; ring(x, y, z, .7 + p * .8, 1.6 + p * .8); ring(x, y, z, .45 + p * .5, 1.5, .14); drops(x, y, z, round_((touch ? 8 : 24) + p * (touch ? 18 : 60)), s * v * .4, k * v * .4, 1.5 + p * 2.4, .7 + p * 1.3, 1 + p * .5); if (p > .45) { mist(x, y, z, s * v * .3, k * v * .3, p); foam(x, y, z, .4 + p * .4, 1.2 + p); } if (near > .05) splash((.6 + p * .7) * near, dp); return dp; }
    /* each foot */
    if (mine && !o.ride && o.ph != null ? floor(o.ph / PI) !== q.ph : (q.t += dt * (o.ride ? 5.5 : v * 1.25)) > 1) { q.ph = floor((o.ph || 0) / PI); q.t = 0; if (v > .35) { q.ix ^= 1; const e = q.ix ? 1 : -1, x = o.x + k * e * .11 * sz + s * .16, z = o.z - s * e * .11 * sz + k * .16, g = .42 + p * .75; ring(x, y, z, g + .25, 1.3 + p * .7); if (p > .5) ring(x, y, z, g * .6, 1.6, .12); drops(x, y, z, round_((touch ? 5 : 14) + p * (touch ? 12 : 42)), s * v * .42, k * v * .42, 1.0 + p * 2.1, .45 + p * 1.15, .85 + p * .4); if (p > .55) { mist(x, y, z, s * v * .35, k * v * .35, p * .8); drops(x, y, z, touch ? 3 : 8, s * v * .2 + k * e * 1.5, k * v * .2 - s * e * 1.5, 1.7, .5); } add(x, z, .36, -.05 - .06 * p, .04 + .26 * p); if (p > .4 && x > -1560) foam(x, y, z, .3 + p * .35, 1 + p * 1.4); if (near > .05) splash((.42 + p * .75) * near, dp); } }
    /* legs that part the water */
    if (dp > .12 && v > .5) { q.w = (q.w || 0) + dt * (2 + v * 1.5); if (q.w > 1) { q.w = 0; for (const e of [1, -1]) ring(o.x + k * e * .2 - s * .05, y, o.z - s * e * .2 - k * .05, .26 + p * .2, 1.0); } } else if (v <= .5) { q.w = (q.w || 0) + dt; if (q.w > 2.2) { q.w = random() * .8; ring(o.x, y, o.z, .22, 1.5); } }
    return dp;
  }, round_ = Math.round;

  /* ---- a car in the water. o: x, y (the road under the wheels), z, h, vx, vz ---- */
  let hiss = null; const wash = p => { const a = audio(); if (!a) return; if (!hiss || hiss.a !== a) { if (p <= 0) return; const x = a.x, s = x.createBufferSource(), f = x.createBiquadFilter(), h = x.createBiquadFilter(), g = x.createGain(); s.buffer = a.nb; s.loop = true; f.type = 'lowpass'; h.type = 'highpass'; h.frequency.value = 260; g.gain.value = 0; s.connect(f); f.connect(h); h.connect(g); g.connect(a.m); s.start(); hiss = { a, x, f, g }; } const v = muted() ? 0 : p; hiss.g.gain.setTargetAtTime(v * .55, hiss.x.currentTime, v > hiss.v ? .05 : .16); hiss.f.frequency.setTargetAtTime(900 + 3200 * v, hiss.x.currentTime, .08); hiss.v = v; };
  const ring0 = ring, foam0 = foam, drops0 = drops, drive = (o, id, dt, mine) => { const [AX, HW] = mine && wheels?.() || [1.35, .95]; /* a quad is light: smaller waves and finer spray; in a puddle there is no room for rings and no foam */ const lt = AX < 1, pd = lt && murk() > .5, sm = lt ? .2 : 1, ring = (x, y, z, s, l, t) => { if (!pd) return ring0(x, y, z, s * sm, l * (lt ? .8 : 1), t); if (random() < .5) ring0(x, y, z, .22, .45, t); }, foam = (x, y, z, s, l) => { if (!pd) foam0(x, y, z, s * (lt ? .45 : 1), l * (lt ? .7 : 1)); }, drops = (x, y, z, n, a, b, c, e, g = 1) => drops0(x, y, z, n, a, b, c * (pd ? .6 : 1), e, g * (lt ? .5 : 1));
    let q = seen.get(id); if (!q) seen.set(id, q = { in: false, d: 0, t: 0, s: 0, wet: 0 }); const h = o.h, s = sin(h), k = cos(h), v = hypot(o.vx, o.vz), p = clamp(v / 13, 0, 1.25), fw = o.vx * s + o.vz * k < 0 ? -1 : 1, near = mine ? 1 : clamp(1 - hypot(o.x - ear().x, o.z - ear().z) / 60, 0, 1);
    const wh = []; let dp = 0; if (!(o.air > .05)) for (const a of [AX, -AX]) for (const e of [1, -1]) { const x = o.x + s * a + k * e * HW, z = o.z + k * a - s * e * HW, f = surface(x, z), d = f ? f.y - o.y : 0; if (d > .03 && d < 2) { wh.push({ x, z, y: sea(x, z) ?? f.y, e, front: a * fw > 0, d }); dp = max(dp, d); } }
    const n = touch ? .4 : 1, R = () => random() - .5;
    if (!wh.length) { if (q.in) { q.in = false; q.wet = 2.5; } /* water runs off it on the bank */ if (q.wet > 0) { q.wet -= dt; if (random() < q.wet * 14 * n * dt) fly(o.x + k * R() * 1.8 + s * R() * 3.8, o.y + .35 + random() * .3, o.z - s * R() * 1.8 + k * R() * 3.8, o.vx * .6 + R() * .4, 0, o.vz * .6 + R() * .4, .3, .012); } return 0; }
    const deep = clamp(dp / .45, .25, 1), any = wh[0];
    /* in it goes */
    if (!q.in) { q.in = true; const e = .35 + p * .9; for (const w of wh) { ring(w.x, w.y, w.z, 1 + e, 2.2 + p); drops(w.x, w.y, w.z, Math.round((14 + 110 * p) * n), o.vx * .45, o.vz * .45, 1.4 + 5 * p, .8 + 3.2 * p, 1.5); } for (let i = 0; i < (AX < 1 ? 3 : 9) * p; i++) mist(any.x + R() * 2, any.y, any.z + R() * 2, o.vx * .4 + R() * 3, o.vz * .4 + R() * 3, 1.6); if (near > .03) { splash(min(1.6, e * 1.3) * near, dp); if (v > 3) { shot('lowpass', 700, .7, min(1, v * .06) * near, .55); shot('highpass', 1800, .6, min(.6, v * .04) * near, .7); } } }
    if (v > .4) {
      q.d += v * dt; q.s += dt;
      /* sheets of water from every wheel, outwards and up; the back wheels also throw it up behind */
      for (const w of wh) { let c = (w.front ? 420 : 270) * p * deep * n * dt + random(); for (; c >= 1; c--) { const u = (.35 + .65 * random()) * p, out = (1.2 + 4.6 * u) * w.e, bk = w.front ? .55 : .12, up = (.7 + 4.6 * u * (.45 + .55 * random())) * (.55 + .45 * deep); fly(w.x + k * w.e * .1 + s * R() * .7, w.y + .02, w.z - s * w.e * .1 + k * R() * .7, o.vx * bk + k * out + R() * .8, up, o.vz * bk - s * out + R() * .8, up / 5.2 + .12, .004 + random() ** 2 * .013 * (.6 + p) * (lt ? .5 : 1)); }
        if (p > .3 && random() < (AX < 1 ? 9 : 34) * p * n * dt) mist(w.x, w.y + .1, w.z, o.vx * .35 + k * w.e * 2 * p, o.vz * .35 - s * w.e * 2 * p, 1 + p); }
      if (q.d > .55 + p * .5) { q.d = 0; q.ix = (q.ix || 0) + 1;
        /* the nose pushes a wave ahead of it, the sides part the water, and it closes white behind the car */
        const nose = 2.1 * fw, S1 = surface(o.x + s * nose, o.z + k * nose); if (S1 && S1.y > o.y) ring(o.x + s * nose, sea(o.x + s * nose, o.z + k * nose) ?? S1.y, o.z + k * nose, .7 + p * .9, 2 + p);
        for (const w of wh) if (!w.front) { ring(w.x + k * w.e * .15, w.y, w.z - s * w.e * .15, .5 + p * .7, 1.7 + p); foam(w.x + R() * .5, w.y, w.z + R() * .5, .7 + p * .8, 1.6 + p * 2.2); if (w.x < -1560 && mine) W.pool?.(w.x, w.z, .7, -.06 - .1 * p, .2 + .4 * p); } else if (q.ix & 1 && p > .15) foam(w.x + k * w.e * .3, w.y, w.z - s * w.e * .3, .45 + p * .5, .9 + p); }
      if (q.s > .34) { q.s = 0; if (near > .03) splash((mine ? .14 : .3) * (.4 + p) * near, dp); }
    } else if ((q.t += dt) > .8) { q.t = 0; const w = wh[floor(random() * wh.length)]; ring(w.x, w.y, w.z, .3, 2); }
    if (mine) wash(v > .4 ? min(1, (.12 + p) * (.5 + .5 * deep)) : 0); return dp;
  };

  const X = { surface, ring, drops, splash, depth: 0, n: 0, car: 0, get flying() { return till > clock; }, get foaming() { return fTill > clock; } };
  let mk = 0; const mud = new T.Color();
  X.step = dt => {
    clock += dt; du.now.value = clock; const E = ear(), c = car(); W.wet = 0; if (W.on) X.depth = W.wet = at(W.me, 'me', dt, true); else X.depth = 0; const was = X.car; X.car = c ? drive(c, 'car', dt, true) : 0; if (was && !X.car) wash(0);
    for (const [id, p] of W.P.pals) if (hypot(p.x - E.x, p.z - E.z) < 60) { if (p.m === 'w') at(p, id, dt); else if (p.m === 'd') { const v = p.v || 0; drive({ x: p.x, y: p.y, z: p.z, h: p.h, vx: sin(p.h) * v, vz: cos(p.h) * v }, id + 'd', dt); } } if (W.on) W.P.kids.forEach((k, i) => at(k, 'k' + i, dt)); W.herd?.().forEach((o, i) => { if (hypot(o.x - E.x, o.z - E.z) < 60) at(o, 'h' + i, dt); });
    if (dirty) { dirty = false; for (const a of ats) a.needsUpdate = true; } dm.visible = till > clock; fm.visible = fTill > clock; if (dm.visible || fm.visible) { if (night()) du.tint.value.setRGB(.30, .35, .42); else du.tint.value.setRGB(.84, .91, .94); mk += ((+murk?.() || 0) - mk) * Math.min(1, dt * 6); if (mk > .02) du.tint.value.multiply(mud.setRGB(1 - .62 * mk, 1 - .73 * mk, 1 - .82 * mk)); }
    if (seen.size > 40) seen.clear(); let any = 0; for (let i = 0; i < N; i++) { const q = L[i]; if (q.l <= 0) continue; q.t += dt; if (q.t >= q.l) { q.l = 0; dat.setY(i, 0); any++; continue; } any++; if (q.t >= 0) { const f = 1 - q.t / q.l; dat.setX(i, q.t); dat.setY(i, q.s * f * f ** .4 * min(1, .35 + q.t * 9)); } }
    X.n = any; mesh.visible = any > 0; if (any) { dat.needsUpdate = pos.needsUpdate = true; u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); }
  };
  return X;
}
