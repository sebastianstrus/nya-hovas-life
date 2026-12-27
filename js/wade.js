/* Walking through water: every step pushes a ring of real little waves across the surface, throws up drops that make rings of their own where
   they land, leaves foam behind a runner, and sounds the way water does round a boot. Works in the sea, the ponds and the brook. */
import * as T from 'three';
const { sin, cos, min, max, hypot, floor, PI, random } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createWade({ S, touch, skyU, skyGL, sun, surface, puff, shot, audio, muted, W, night, sea }) {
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

  /* ---- drops ---- */
  const tint = () => night() ? [.30, .35, .42] : [.84, .91, .94], drops = (x, y, z, n, vx, vz, up, wide, big = 1) => { const c = tint(); for (let i = 0; i < n; i++) { const a = random() * 2 * PI, o = random(), dx = sin(a) * wide * o + vx, dz = cos(a) * wide * o + vz, v = up * (.35 + .75 * random()), l = v / 5.2 + .1; puff(x + sin(a) * .09, y + .02, z + cos(a) * .09, dx, v, dz, l, (.011 + random() * .022) * big, 10.4, c, .85); if (random() < (touch ? .15 : .3)) ring(x + dx * l * .9, y, z + dz * l * .9, .28 + random() * .2, .6, l * .9); } };
  const mist = (x, y, z, vx, vz, s) => puff(x, y + .05, z, vx, .35 * s, vz, .45, .16 + .2 * s, 1.4, tint(), .16);

  /* ---- sound: the slap, the wash after it, and a bubble or two ---- */
  const bubble = (f, v, late) => { const a = audio(); if (!a || muted()) return; const x = a.x, t = x.currentTime + late, o = x.createOscillator(), g = x.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.7 + random()), t + .075); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + .085); o.connect(g); g.connect(a.m); o.start(t); o.stop(t + .1); };
  const splash = (s, dp) => { const r = random, d = clamp(dp / .5, 0, 1); shot('bandpass', 820 - 380 * d + r() * 260, .7, .30 * s, .13 + .10 * d); shot('lowpass', 420 + r() * 160, .8, .34 * s * (.4 + d), .20); shot('highpass', 2300 + r() * 900, .4, .10 * s, .26 + .2 * s); setTimeout(() => shot('bandpass', 1300 + r() * 700, .5, .09 * s, .34), 70 + r() * 60); for (let i = 0; i < 1 + r() * 3; i++) bubble(260 + r() * 420 - 120 * d, .045 * min(1.2, s), .05 + r() * .22); };

  /* ---- whoever stands in water ---- */
  const seen = new Map(), at = (o, id, dt, mine) => {
    let q = seen.get(id); if (!q) seen.set(id, q = { ph: 0, in: false, ix: 0, t: 0, air: 0 }); const f = surface(o.x, o.z), dp = f ? f.y - o.y : 0, v = o.v || 0, near = mine ? 1 : clamp(1 - hypot(o.x - W.me.x, o.z - W.me.z) / 26, 0, 1);
    if (!f || dp < .03) { q.in = false; q.air = o.air > 0 ? max(q.air, o.air) : 0; return 0; }
    const y = sea(o.x, o.z) ?? f.y, h = o.h, s = sin(h), k = cos(h), sz = o.L?.size || 1, p = clamp(v / 5.4, 0, 1.5), add = (x, z, r, hh, ff) => { if (mine) W.pool?.(x, z, r, hh, ff); };
    /* in from the shore, or down from a jump */
    if (!q.in) { q.in = true; const j = q.air > .12 ? 1 : 0, e = j ? 1.5 : .45 + p * .7; ring(o.x, y, o.z, .8 + e * .5, 2.1); if (j) { ring(o.x, y, o.z, .9, 2.5, .16); ring(o.x, y, o.z, .7, 2.6, .34); add(o.x, o.z, .7, -.16, .9); } drops(o.x, y, o.z, j ? touch ? 26 : 54 : 9, s * v * .3, k * v * .3, j ? 3.4 : 1.7, j ? 1.9 : .9, j ? 1.25 : 1); if (j) for (let i = 0; i < 6; i++) mist(o.x, y, o.z, (random() - .5) * 2.2, (random() - .5) * 2.2, 1); if (near > .05) splash(e * near, dp); } q.air = 0;
    /* each foot */
    if (mine && !o.ride && o.ph != null ? floor(o.ph / PI) !== q.ph : (q.t += dt * (o.ride ? 5.5 : v * 1.25)) > 1) { q.ph = floor((o.ph || 0) / PI); q.t = 0; if (v > .35) { q.ix ^= 1; const e = q.ix ? 1 : -1, x = o.x + k * e * .11 * sz + s * .16, z = o.z - s * e * .11 * sz + k * .16, g = .42 + p * .75; ring(x, y, z, g + .25, 1.3 + p * .7); if (p > .5) ring(x, y, z, g * .6, 1.6, .12); drops(x, y, z, round_((touch ? 4 : 7) + p * (touch ? 9 : 20)), s * v * .42, k * v * .42, 1.0 + p * 2.1, .45 + p * 1.15, .85 + p * .4); if (p > .55) { mist(x, y, z, s * v * .35, k * v * .35, p * .8); drops(x, y, z, touch ? 3 : 8, s * v * .2 + k * e * 1.5, k * v * .2 - s * e * 1.5, 1.7, .5); } add(x, z, .36, -.05 - .06 * p, .04 + .26 * p); if (near > .05) splash((.42 + p * .75) * near, dp); } }
    /* legs that part the water */
    if (dp > .12 && v > .5) { q.w = (q.w || 0) + dt * (2 + v * 1.5); if (q.w > 1) { q.w = 0; for (const e of [1, -1]) ring(o.x + k * e * .2 - s * .05, y, o.z - s * e * .2 - k * .05, .26 + p * .2, 1.0); } } else if (v <= .5) { q.w = (q.w || 0) + dt; if (q.w > 2.2) { q.w = random() * .8; ring(o.x, y, o.z, .22, 1.5); } }
    return dp;
  }, round_ = Math.round;

  const X = { surface, ring, drops, depth: 0, n: 0 };
  X.step = dt => {
    W.wet = 0; if (W.on) { X.depth = W.wet = at(W.me, 'me', dt, true); for (const [id, p] of W.P.pals) if (p.m === 'w' && hypot(p.x - W.me.x, p.z - W.me.z) < 45) at(p, id, dt); W.P.kids.forEach((k, i) => at(k, 'k' + i, dt)); } else { X.depth = 0; for (const [id, p] of W.P.pals) if (p.m === 'w') { const q = seen.get(id); if (q) q.in = false; } }
    if (seen.size > 40) seen.clear(); let any = 0; for (let i = 0; i < N; i++) { const q = L[i]; if (q.l <= 0) continue; q.t += dt; if (q.t >= q.l) { q.l = 0; dat.setY(i, 0); any++; continue; } any++; if (q.t >= 0) { const f = 1 - q.t / q.l; dat.setX(i, q.t); dat.setY(i, q.s * f * f ** .4 * min(1, .35 + q.t * 9)); } }
    X.n = any; mesh.visible = any > 0; if (any) { dat.needsUpdate = pos.needsUpdate = true; u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); }
  };
  return X;
}
