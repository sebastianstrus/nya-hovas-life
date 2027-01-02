/* Sky, light and weather. "Natural" follows the real sun over Nya Hovås and the weather there right now, which the relay in server/ fetches
   from Open-Meteo every ten minutes for everybody. Time and weather can also be chosen by hand, except when playing together.
   Rain, snow and lightning are drawn here; snow lying on the ground and wet asphalt are added to every standard material through `WX`. */
import * as T from 'three';
const { sin, cos, max, min, abs, PI, floor, exp, asin, atan2, hypot, random } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/* shared by all materials: three copies uniform values that are plain objects by reference */
export const WX = { snow: 0, wet: 0, rain: 0, dry: 0, t: 0, dens: .00125, roof: 0 };
{ const C = T.ShaderChunk; for (const k of ['standard', 'physical']) T.ShaderLib[k].uniforms.wx = { value: WX };
  C.roughnessmap_pars_fragment += `
struct Weather{float snow;float wet;float rain;float dry;float t;};uniform Weather wx;
#ifdef ROAD
float wxKeep=.42,wxHard=1.,wxRoad=1.;
#elif defined(SOFT)||defined(USE_ALPHATEST)
float wxKeep=1.,wxHard=.12,wxRoad=0.;
#else
float wxKeep=1.,wxHard=1.,wxRoad=0.;
#endif
vec3 wxDull(vec3 c){float l=dot(c,vec3(.3,.6,.1)),g=clamp((c.g*2.-c.r-c.b)/(l*2.+.02),0.,1.);return mix(c,l*vec3(1.2,1.,.56),g*wx.dry);}
float wxH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wxN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wxH(i),wxH(i+vec2(1.,0.)),f.x),mix(wxH(i+vec2(0.,1.)),wxH(i+vec2(1.,1.)),f.x),f.y);}`;
  C.normal_fragment_maps += `
#if defined(STANDARD)&&!defined(DRY)
if(wx.snow+wx.wet>.004){vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz),wP=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;float far=length(vViewPosition),n1=wxN(wP.xz*.33),n2=wxN(wP.xz*2.1+wP.y),up=smoothstep(.45,.85,wN.y);
float w=wx.wet*up*(1.-wx.snow*wxKeep);diffuseColor.rgb*=1.-.3*w*(1.-metalnessFactor);roughnessFactor=mix(roughnessFactor,.34,w*.75*wxHard);float pd=w*wxRoad*smoothstep(.46,.76,n1+n2*.12);roughnessFactor=mix(roughnessFactor,.045,pd);
if(wx.rain>.02&&far<26.&&wxHard>.5&&w>.3){vec2 q=wP.xz*2.6,c=floor(q),f=fract(q)-.5;float h=wxH(c),ph=fract(wx.t*1.5+h),r=length(f-(vec2(h,fract(h*7.3))-.5)*.5),d=r-ph*.34,a=exp(-d*d*1500.)*(1.-ph)*step(h,wx.rain)*smoothstep(26.,8.,far);normal=normalize(normal+(viewMatrix*vec4(normalize(f+1e-4).x,0.,normalize(f+1e-4).y,0.)).xyz*a*.5);roughnessFactor=mix(roughnessFactor,.1,a);}
float s=smoothstep(.28,.62,wx.snow*(.35+.65*smoothstep(.25,.8,wN.y+(n2-.5)*.3))*wxKeep*1.15+(n1-.5)*.22*(1.-wx.snow*wxKeep))*smoothstep(.12,.5,wN.y)*step(.004,wx.snow);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.785,.85)*(.93+.1*n2),s*.97);roughnessFactor=mix(roughnessFactor,.82,s);metalnessFactor*=1.-s;}
#endif`; }
/* things that move or live indoors stay free of snow and puddles */
export const dry = m => { m.defines = { ...m.defines, DRY: '' }; return m; }, kind = (m, k) => { m.defines = { ...m.defines, [k]: '' }; return m; };

const now = () => window.__now ?? Date.now();
/* what people say when they meet: good morning only in the morning, good evening when it is evening or dark. `chosen` is the time picked in the menu, if any */
let chosen = 'natural'; export const part = (ms = now()) => { if (chosen === 'night' || chosen === 'sunset') return 'evening'; const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' }).format(ms); if (chosen === 'day') return h >= 5 && h < 10 ? 'morning' : 'day'; return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 18 ? 'day' : 'evening'; };
const HELLO = { en: { morning: 'Good morning!', day: 'Hello!', evening: 'Good evening!' }, sv: { morning: 'God morgon!', day: 'God dag!', evening: 'God kväll!' } }; export const hello = lang => HELLO[lang][part()];
/* trees and lawns follow the calendar of the west coast: bare from November to April */
export const season = (ms = now()) => { const d = new Date(ms), n = floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1; return { bare: n > 315 || n < 110, gold: n >= 268 && n <= 315, fresh: n >= 110 && n < 140, dull: max(smooth(275, 335, n), 1 - smooth(85, 128, n)) }; };
/* height of the sun in degrees and its direction in the game (x east, z south) */
export const sunAt = (ms = now()) => { const d = ms / 864e5 - 10957.5, r = PI / 180, g = (357.529 + .98560028 * d) * r, l = (280.459 + .98564736 * d + 1.915 * sin(g) + .02 * sin(2 * g)) * r, e = 23.439 * r, dec = asin(sin(e) * sin(l)), ra = atan2(cos(e) * sin(l), cos(l)), h = (280.46062 + 360.98564737 * d + 11.95) * r - ra, f = 57.6 * r, up = sin(f) * sin(dec) + cos(f) * cos(dec) * cos(h); return { el: asin(up) / r, x: -cos(dec) * sin(h), y: up, z: -(sin(dec) * cos(f) - cos(dec) * sin(f) * cos(h)) }; };

/* what a weather report means for the picture */
const RAIN = { 51: .2, 53: .3, 55: .45, 56: .3, 57: .45, 61: .4, 63: .65, 65: 1, 66: .4, 67: .8, 80: .45, 81: .7, 82: 1, 95: .8, 96: 1, 97: 1, 99: 1 }, FLAKES = { 71: .35, 73: .6, 75: 1, 77: .3, 85: .45, 86: .9 };
export const readReport = r => { const c = r.code, rain = RAIN[c] || 0, flakes = FLAKES[c] || 0, fog = c === 45 || c === 48 ? 1 : 0, depth = r.depth || 0; return { cov: rain || flakes || fog ? max(.85, r.cloud / 100) : r.cloud / 100, rain, flakes, fog, thunder: c >= 95 ? 1 : 0, snow: max(smooth(.004, .06, depth), flakes && r.temp <= 1 ? .35 : 0), wet: rain ? 1 : flakes && r.temp > 0 ? .8 : r.damp ? .7 : 0, wind: clamp(r.wind, 0, 25), temp: r.temp, code: c }; };
const PRESET = { clear: { cov: .35, wind: 3 }, rain: { cov: .97, rain: .7, wet: 1, wind: 6 }, snow: { cov: .95, flakes: .7, snow: 1, wind: 3 }, storm: { cov: 1, rain: 1, wet: 1, thunder: 1, wind: 14 }, fog: { cov: .9, fog: 1, wet: .5, wind: 1 } };
const TX = {
  en: { t: 'Time and weather', time: 'Time', sky: 'Weather', natural: 'As outside', day: 'Day', sunset: 'Sunset', night: 'Night', clear: 'Clear', rain: 'Rain', snow: 'Snow', storm: 'Thunder', fog: 'Fog', none: 'The weather report cannot be reached here, so only the light follows Nya Hovås.', by: 'In Nya Hovås now', close: 'Close', w: { clear: 'clear', part: 'partly cloudy', grey: 'overcast', fog: 'fog', rain: 'rain', snow: 'snow', storm: 'thunder' } },
  sv: { t: 'Tid och väder', time: 'Tid', sky: 'Väder', natural: 'Som ute', day: 'Dag', sunset: 'Solnedgång', night: 'Natt', clear: 'Klart', rain: 'Regn', snow: 'Snö', storm: 'Åska', fog: 'Dimma', none: 'Väderrapporten går inte att nå här, så bara ljuset följer Nya Hovås.', by: 'I Nya Hovås just nu', close: 'Stäng', w: { clear: 'klart', part: 'växlande molnighet', grey: 'mulet', fog: 'dimma', rain: 'regn', snow: 'snö', storm: 'åska' } }
};
const col = h => new T.Color(h), mul = (h, m) => col(h).multiplyScalar(m);
const NIGHT = { top: col(0x050a1c), mid: col(0x101c3c), low: col(0x33406a), glow: mul(0x5068a0, .5), fog: col(0x1b2440), dens: .0028, hemi: col(0x5a74b8), gnd: col(0x20242e), hi: 1.9, env: 1.5, ex: 1.2, base: col(0x11141c) };
const DAY = { top: col(0x2a68b4), mid: col(0x86b4da), low: col(0xdce6ea), glow: mul(0xffe6c0, .3), fog: col(0xc9d6de), dens: .00125, hemi: col(0xcfe2f7), gnd: col(0x76715f), hi: 1.05, env: .75, ex: 1.02, base: col(0x6b6654) };
const GREY = { top: col(0x7f8b98), mid: col(0x9aa5af), low: col(0xb9c1c8) }, GREYN = { top: col(0x0c0f18), mid: col(0x161a26), low: col(0x2c3142) };

export function createWeather({ R, S, sun, hemi, sky, skyU, sunDir, cam, touch, lang, say, company, setNight, lamps, audio, base, menu, tr }) {
  const t_ = () => TX[lang()], load = () => { try { return JSON.parse(localStorage.nhSky || 'null'); } catch { return null; } }, still = !!window.__still;
  const pick = still && !window.__sky ? { t: 'day', w: 'clear' } : { t: 'natural', w: 'natural', ...load() }; if (!['natural', 'day', 'sunset', 'night'].includes(pick.t)) pick.t = 'natural'; if (pick.w !== 'natural' && !PRESET[pick.w]) pick.w = 'natural';
  let report = null, isN = false, tellT = 0, wasCo = false, envT = 0, sig = [], wind = 0, snap = true; const ZERO = { cov: .35, rain: 0, flakes: 0, fog: 0, thunder: 0, snow: 0, wet: 0, wind: 3, gold: 0 }, st = { ...ZERO, el: 38 }, moon = sunDir.clone(), dir = sunDir.clone();
  WX.dry = season().dull * .75;
  let over = false, held = false; const west = new T.Vector3(-.93, .135, .30).normalize(), eff = () => company() ? { t: 'natural', w: 'natural' } : over && !held && pick.t === 'natural' ? { ...pick, t: 'sunset' } : pick;
  const goal = () => { const e = eff(); chosen = e.t; const s = sunAt(), o = { ...ZERO, ...(e.w === 'natural' ? report || {} : PRESET[e.w]) }; o.el = e.t === 'day' ? 38 : e.t === 'night' ? -25 : e.t === 'sunset' ? 8 : s.el; o.gold = e.t === 'sunset' ? 1 : 0; o.dir = e.t === 'sunset' ? west : e.t === 'natural' && s.el > -5 ? s : null; return o; };

  /* ---- light ---- */
  const c1 = new T.Color(), pm = new T.PMREMGenerator(R); let envRT = null; const scE = new T.Scene(), skE = sky.clone(), gE = new T.Mesh(new T.CircleGeometry(900, 24).rotateX(-PI / 2), new T.MeshBasicMaterial()); gE.position.y = -12; scE.add(skE, gE);
  const mix = (o, k, u) => o.lerpColors(NIGHT[k], DAY[k], u); let flash = 0, hi0 = 1;
  function light(force) {
    const el = st.el, u = smooth(-7, 5, el), dusk = exp(-(((el + .6) / (el > -.6 ? 3.2 : 5)) ** 2)) * (1 - smooth(.5, .95, st.cov)), o = smooth(.55, .97, st.cov), heavy = max(st.rain * .75, st.flakes * .3, st.thunder), dk = 1 - .36 * heavy;
    for (const k of ['top', 'mid', 'low']) { const c = mix(skyU[k].value, k, u); c1.lerpColors(GREYN[k], GREY[k], u).multiplyScalar(dk); c.lerp(c1, o); } skyU.low.value.lerp(c1.setRGB(.95, .36, .13), dusk * .6); skyU.mid.value.lerp(c1.setRGB(.42, .24, .32), dusk * .38); const gd = st.gold * (1 - o * .85); if (gd > .001) { skyU.low.value.lerp(c1.setRGB(.74, .36, .075), gd * .92); skyU.mid.value.lerp(c1.setRGB(.165, .155, .185), gd * .9); skyU.top.value.lerp(c1.setRGB(.026, .058, .115), gd * .9); } skyU.gold.value = gd;
    mix(skyU.glow.value, 'glow', u).lerp(c1.setRGB(1, .4, .13), dusk).lerp(c1.setRGB(.62, .29, .075), gd * .92).multiplyScalar(1 - o); skyU.night.value = 1 - u; skyU.cov.value = st.cov; skyU.vis.value = 1 - smooth(.6, .92, st.cov);
    mix(S.fog.color, 'fog', u).lerp(c1.copy(skyU.low.value).lerp(skyU.mid.value, .3), max(o, dusk * .7)); S.fog.density = lerp(NIGHT.dens, DAY.dens, u) + st.rain * .0016 + st.flakes * .0042 + st.fog * .014 + st.thunder * .0008; if (gd > .001) S.fog.color.lerp(c1.copy(skyU.low.value).multiplyScalar(.86), gd * .8); WX.dens = S.fog.density;
    mix(hemi.color, 'hemi', u).lerp(c1.setRGB(.78, .84, .9).multiplyScalar(lerp(.35, 1, u)), o * .7); mix(hemi.groundColor, 'gnd', u).lerp(c1.setRGB(.6, .64, .7).multiplyScalar(lerp(.25, 1, u)), st.snow * .6); hi0 = lerp(NIGHT.hi, DAY.hi, u) * (1 + .3 * o * u) * lerp(1, dk, u * .7) * (1 + .4 * u * (1 - smooth(6, 30, el)) * (1 - o));
    /* the sun goes down before the moon takes over its place, so shadows never jump */
    const day = smooth(-1.5, 11, el) ** .62, m = 1 - smooth(-12, -6, el), useSun = el > -5; sun.color.setHex(0x9db4ff); if (useSun) sun.color.setHex(0xfff0d8).lerp(c1.setHex(0xff9a4a), 1 - smooth(1, 17, el)); sun.intensity = (useSun ? 3.5 * day : 1.1 * m) * (1 - .94 * o); if (gd > .001) { sun.color.lerp(c1.setRGB(1, .66, .34), gd); sun.intensity = lerp(sun.intensity, 4.3 * (1 - .9 * o), gd); }
    sunDir.copy(useSun ? dir : moon); R.toneMappingExposure = lerp(NIGHT.ex, DAY.ex, u) * (1 + .5 * smooth(-1, 3, el) * (1 - smooth(8, 24, el)) * (1 - o) * (1 - gd)); S.environmentIntensity = lerp(NIGHT.env, DAY.env, u) * lerp(1, dk, u) * (1 - .12 * gd); hi0 *= 1 - .22 * gd;
    lamps(1 - .5 * st.snow); const n = el < -1.5 || el < 2 && o > .7; if (n !== isN || force) { isN = n; setNight(n); if (company()) tellT = 3.5; }
    const s = [u * 3, st.cov, dusk, heavy, st.snow * .5, (el > -5 && el < 20 ? el / 20 : 0) + st.gold]; if (force || envT <= 0 && s.some((v, i) => abs(v - sig[i]) > .035)) { sig = s; envT = .9; mix(gE.material.color, 'base', u).lerp(c1.setRGB(.62, .66, .72).multiplyScalar(lerp(.18, 1, u)), st.snow); const old = envRT; envRT = pm.fromScene(scE, 0, .1, 2000); S.environment = envRT.texture; old?.dispose(); }
  }

  /* ---- falling rain and snow: a box of drops that follows the viewer ---- */
  const fall = (N, box, flake) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('of', new T.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, random), 4)); g.instanceCount = N;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: flake ? T.NormalBlending : T.AdditiveBlending, uniforms: { eye: { value: new T.Vector3() }, mv: { value: new T.Vector3() }, vel: { value: new T.Vector3(0, -9, 0) }, tm: { value: 0 }, amt: { value: 0 }, c: { value: new T.Color() }, a: { value: .3 } },
      vertexShader: `attribute vec4 of;uniform vec3 eye,mv,vel;uniform float tm,amt;varying vec2 q;varying float f;void main(){q=position.xy;vec3 B=vec3(${box.map(v => v.toFixed(1))}),p=of.xyz*B+mv*(${flake ? '.7+.6*of.w' : '.85+.3*of.w'});${flake ? 'p.xz+=vec2(sin(tm*1.3+of.w*40.),cos(tm*1.1+of.w*31.))*.35;' : ''}
vec3 w=mod(p-eye,B)-B*.5+eye;w.y+=B.y*.18;vec3 v=w-cameraPosition;float d=length(v);f=smoothstep(B.x*.5,B.x*.3,length(v.xz))*smoothstep(.5,1.6,d)*step(of.w*.98+.01,amt);
${flake ? 'float s=(.012+.016*fract(of.w*9.7))*(1.+d*.035);vec4 e=viewMatrix*vec4(w,1.);e.xy+=(position.xy-vec2(0.,.5))*vec2(s,s*2.);gl_Position=projectionMatrix*e;' : 'vec3 dr=normalize(vel),sd=normalize(cross(dr,v/d));w+=dr*(position.y-.5)*(.38+.3*of.w)+sd*position.x*max(.004,d*.00125);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);'}if(f<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `uniform vec3 c;uniform float a;varying vec2 q;varying float f;void main(){float k=${flake ? 'smoothstep(1.,.35,length(vec2(q.x,q.y*2.-1.)))' : '(1.-q.x*q.x)*smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y)'};gl_FragColor=vec4(c,a*k*f);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 6; q.visible = false; S.add(q); return { q, u: m.uniforms, box }; };
  const rain = fall(touch ? 2600 : 7500, [30, 17, 30], false), flakes = fall(touch ? 2600 : 8000, [26, 15, 26], true);
  const drift = (o, amt, vy, vx, dt) => { o.q.visible = amt > .01; if (!o.q.visible) return; const u = o.u, v = u.vel.value.set(vx * .8, -vy, vx * .6); for (const k of ['x', 'y', 'z']) u.mv.value[k] = (u.mv.value[k] + v[k] * dt) % (o.box[{ x: 0, y: 1, z: 2 }[k]] * 100); u.eye.value.copy(cam.position); u.amt.value = amt; u.tm.value = WX.t; u.c.value.copy(skyU.low.value).multiplyScalar(o === rain ? .8 : 1.5).addScalar(o === rain ? .035 : .16).addScalar(flash * .4); u.a.value = o === rain ? .3 : .85; };

  /* ---- lightning: the same strikes for everybody, worked out from the clock; never more than two soft pulses ---- */
  const boltG = new T.BufferGeometry(), bolt = new T.Mesh(boltG, new T.MeshBasicMaterial({ color: new T.Color(5, 5.6, 7.5), transparent: true, fog: false, side: T.DoubleSide, depthWrite: false, toneMapped: true })); bolt.frustumCulled = false; bolt.visible = false; S.add(bolt); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let slot = -1, hitT = 9, boomAt = 0, boomV = 0;
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  function strike(seed) { const r = rng(seed * 7919 + 13); r(); const a = r() * 2 * PI, d = 230 + r() * 520, x = cam.position.x + sin(a) * d, z = cam.position.z + cos(a) * d, p = [], ix = [], rx = cos(a), rz = -sin(a), seg = (X, Y, x2, y2, w, w2) => { const n = p.length / 3; for (const [q, y, s] of [[X, Y, -w], [X, Y, w], [x2, y2, w2], [x2, y2, -w2]]) p.push(x + rx * (q + s), y, z + rz * (q + s)); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const go = (X, Y, end, w, side) => { while (Y > end) { const y2 = Y - 9 - r() * 13, x2 = X + (r() - .5) * 17 + side; seg(X, Y, x2, y2, w, w * .94); if (w > .5 && r() < .24) go(x2, y2, y2 - 40 - r() * 60, w * .38, (r() < .5 ? -1 : 1) * (5 + r() * 6)); X = x2; Y = y2; w *= .97; } }; go(0, 300, 12, 1 + d / 700, 0); boltG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); boltG.setIndex(ix); hitT = 0; boomAt = min(3.2, d / 340); boomV = 1.1 - d / 1100; }
  const boom = v => { const a = audio(); if (!a) return; const x = a.x, t = x.currentTime; for (const [f, dl, len, g0] of [[1700, 0, .5, .35], [240, .05, 2.6, 1.5], [90, .25, 3.8, 1.9]]) { const s = x.createBufferSource(), l = x.createBiquadFilter(), g = x.createGain(); s.buffer = a.nb; s.loop = true; l.type = 'lowpass'; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f * .3, t + dl + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(g0 * v, t + dl + .06); g.gain.setTargetAtTime(g0 * v * (.35 + random() * .4), t + dl + .1, .18); g.gain.setTargetAtTime(.0001, t + dl + len * .45, len * .2); s.connect(l); l.connect(g); g.connect(a.m); s.start(t, random() * .5); s.stop(t + dl + len + .6); } };
  let hiss = null; const sound = () => { const a = audio(); if (!a) return; if (!hiss || hiss.a !== a) { const mk = (ty, f) => { const s = a.x.createBufferSource(), l = a.x.createBiquadFilter(), g = a.x.createGain(); s.buffer = a.nb; s.loop = true; s.playbackRate.value = .9; l.type = ty; l.frequency.value = f; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(a.m); s.start(); return g.gain; }; hiss = { a, r: mk('highpass', 2600), w: mk('lowpass', 260) }; } const t = a.x.currentTime; const q = WX.roof ? .18 : 1; hiss.r.setTargetAtTime(st.rain * .085 * q, t, .5); hiss.w.setTargetAtTime(smooth(5, 18, st.wind) * .22 * q, t, .8); };

  /* ---- the report ---- */
  const okR = r => r && [r.temp, r.code, r.cloud, r.wind].every(Number.isFinite) && r.temp > -50 && r.temp < 50; let raw = null;
  const hear = r => { if (!okR(r)) return; raw = r; report = readReport(r); draw(); }, fetchIt = async () => { if (!base) return; try { const q = await fetch(`${base}/weather`, { signal: AbortSignal.timeout?.(9000) }); if (q.ok) hear(await q.json()); } catch { } }; if (!still || window.__sky) { fetchIt(); setInterval(() => { if (!document.hidden) fetchIt(); }, 6e5); }
  const word = () => { const w = t_().w, r = report; return r.thunder ? w.storm : r.flakes ? w.snow : r.rain ? w.rain : r.fog ? w.fog : r.cov > .8 ? w.grey : r.cov > .25 ? w.part : w.clear; }, deg = () => `${Math.round(raw.temp)}°C`;

  /* ---- every frame ---- */
  let lt = 0; function update(dt) {
    WX.t = (WX.t + dt) % 1000; wind += dt * (.65 + st.wind * .12); skyU.tm.value = wind; envT -= dt; const co = company(); if (co !== wasCo) { wasCo = co; /* what was picked while playing alone does not come back when the last friend leaves: time and weather stay as they are until somebody presses the button */ if (co) { Object.assign(pick, { t: 'natural', w: 'natural' }); try { localStorage.nhSky = JSON.stringify(pick); } catch { } } else held = over; menu.classList.toggle('off', co); if (!co) tellT = 0; close(); } if (tellT > 0 && (tellT -= dt) <= 0) say(tr(isN ? 'isNight' : 'isDay'));
    if ((lt -= dt) < 0 || snap) { lt = .1; const g = goal(), k = snap ? 1 : .055; let ch = snap; for (const i in st) { const d = (i === 'el' ? g.el : g[i]) - st[i], q = i === 'el' && !snap ? abs(d) > 12 ? 1 : .12 : k; if (abs(d) > 1e-4) { st[i] = abs(d) < .002 ? g[i] : st[i] + d * q; ch = true; } } if (g.dir) { const y = max(g.dir.y, .125), h = Math.sqrt(1 - y * y) / hypot(g.dir.x, g.dir.z); c3.set(g.dir.x * h, y, g.dir.z * h); } else c3.copy(moon0); if (dir.distanceTo(c3) > 1e-4) { dir.copy(c3); ch = true; } WX.snow = st.snow; WX.wet = st.wet; WX.rain = st.rain; if (ch) light(snap); snap = false; sound(); }
    drift(rain, st.rain, 11, st.wind * .28, dt); drift(flakes, st.flakes, 1.15, st.wind * .3, dt);
    if (st.thunder > .5) { const s = floor(now() / 11000); if (s !== slot) { strike(s); slot = s; } }
    hitT += dt; if (boomV > 0 && hitT >= boomAt) { boom(boomV); boomV = 0; } flash = calm || st.thunder < .3 ? 0 : hitT < .5 ? exp(-hitT * 13) * .8 + (hitT > .17 ? exp(-(hitT - .17) * 9) * .55 : 0) : 0; bolt.visible = hitT < .34 && st.thunder > .3; bolt.material.opacity = calm ? .6 : clamp(1.2 - hitT * 3, 0, 1); skyU.flash.value = flash; hemi.intensity = hi0 * (1 + flash * 1.7);
  } const c3 = new T.Vector3(), moon0 = moon.clone();

  /* ---- the little window behind the button ---- */
  const css = document.createElement('style'); css.textContent = `#skyw{position:fixed;z-index:8;right:calc(12px + var(--sr));top:calc(12px + var(--st));width:min(330px,calc(100vw - 24px));max-height:calc(100% - 24px);overflow:auto;padding:12px 14px 14px;border-radius:16px;background:rgba(22,20,26,.95);color:#fff;text-shadow:none;touch-action:pan-y}#skyw header{display:flex;justify-content:space-between;align-items:center}#skyw h3{margin:0;font-size:22px}#skyw h4{margin:12px 0 6px;font-size:16px;color:#cfcbd6}#skyw button{min-height:44px;padding:0 14px;border-radius:10px;background:rgba(255,255,255,.14);font-weight:700;font-size:17px;touch-action:pan-y}#skyw .o{display:flex;flex-wrap:wrap;gap:7px}#skyw button[aria-pressed=true]{background:var(--y);color:#1c1700}#skyw p{margin:12px 0 0;font-size:16px;line-height:1.3;color:#d9d6de}`; document.head.append(css);
  const el = (t, x) => { const e = document.createElement(t); if (x != null) e.textContent = x; return e; }, box = el('div'); box.id = 'skyw'; box.hidden = true; box.setAttribute('role', 'dialog'); document.body.append(box);
  function draw() { if (box.hidden) return; const t = t_(), hd = el('header'), x = el('button', t.close); x.onclick = close; hd.append(el('h3', t.t), x); const row = (k, L) => { const d = el('div'); d.className = 'o'; for (const v of L) { const b = el('button', t[v]); b.dataset.v = v; b.setAttribute('aria-pressed', pick[k] === v); b.onclick = () => choose({ [k]: v }); d.append(b); } return d; }; box.setAttribute('aria-label', t.t); box.replaceChildren(hd, el('h4', t.time), row('t', ['natural', 'day', 'sunset', 'night']), el('h4', t.sky), row('w', ['natural', 'clear', 'rain', 'snow', 'storm', 'fog']), el('p', report ? `${t.by}: ${deg()}, ${word()}. ` : t.none)); }
  function choose(o, quiet) { over = held = false; Object.assign(pick, o); if (!quiet) try { localStorage.nhSky = JSON.stringify(pick); } catch { } if (o.t) snap = true; if (o.w) { const g = goal(); for (const k of ['cov', 'rain', 'flakes', 'snow', 'wet', 'fog', 'thunder']) st[k] = lerp(st[k], g[k], .8); slot = floor(now() / 11000); if (g.thunder) { hitT = 9; slot = -1; } } draw(); }
  const open = () => { if (company()) return say(tr('clock')); box.hidden = !box.hidden; draw(); }; function close() { box.hidden = true; } document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !menu.contains(e.target)) close(); });
  const next = () => { if (company()) return say(tr('clock')); const L = ['natural', 'day', 'night']; choose({ t: L[(L.indexOf(pick.t) + 1) % 3] }); say(t_()[pick.t]); };
  return { golden: v => { over = !!v; if (!over) held = false; lt = 0; }, update, open, close, next, choose, hear, draw, st, pick, wind: () => wind, amount: () => 1 - smooth(-7, 5, st.el), set: n => { choose({ t: n ? 'night' : 'day', w: 'clear' }, true); update(0); }, now: () => report && eff().w === 'natural' ? deg() : '', get isOpen() { return !box.hidden; }, get report() { return report; }, refresh: fetchIt };
}
