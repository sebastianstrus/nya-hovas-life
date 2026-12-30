/* Krogabäcken, the brook through Billdals park: clear, a little brown, running over gravel. It ripples along the current, faster in the middle and where the
   bed is shallow, mirrors the sky, glitters in the sun and goes white round the stones. Rings, drops and foam from boots, hooves and wheels come from wade.js. */
import * as T from 'three';
const { min, max, abs, hypot, floor } = Math;

export function createBrook({ S, line = { p: [], n: 0 }, still = [], level, ground, stones, skyU, skyGL, sun, touch, night, pond, width = () => 3.5, steep = null, deep = null, rows = 60 }) {
  const L = line, u = { ...skyU, now: { value: 0 }, sunC: { value: new T.Color() }, amb: { value: new T.Color() }, fogC: { value: S.fog.color }, fogD: { value: 0 } };
  const noise = `float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`;
  const FOG = 'float fd=length(w-cameraPosition)*fogD;float fg=1.-exp(-fd*fd);';
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec4 st;varying vec4 s;varying vec3 w;varying vec2 dir;attribute vec2 run;void main(){s=st;dir=run;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    /* s: across, along (metres), depth, how steep the brook runs here */
    fragmentShader: `varying vec4 s;varying vec3 w;varying vec2 dir;uniform vec3 sunC,amb,fogC;uniform float now,fogD;
${skyGL}
${noise}
/* the height of the little waves in one layer that drifts along with the water; two layers take turns, so that nothing is ever drawn out for long */
const mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.45,-.89,.89,.45);
float wav(vec2 q,float r){q*=vec2(1.5,.8);return vn(r1*q*2.1)*.46+vn(r2*q*4.3+7.)*.27+vn(r1*q*8.7+3.)*(.13+.08*r)+vn(r2*q*17.+5.)*(.04+.07*r);}
float tear(vec2 q,float k){return vn(r1*q*vec2(4.,1.6)*k)*.5+vn(r2*q*7.*k+4.)*.3+vn(r1*q*15.*k+9.)*.2;}
void main(){float dp=s.z;if(dp<-.02)discard;
float mid=1.-smoothstep(.4,3.,abs(s.x)),fast=(.35+.75*mid)*(1.+s.w*1.6),rif=clamp(s.w*1.3+smoothstep(.20,.04,dp)*.55,0.,1.);
float P=1.7,a=fract(now/P),b=fract(now/P+.5),k=abs(a*2.-1.);vec2 q=vec2(s.x,s.y);
vec2 qa=q-vec2(0.,(a-.5)*P*fast)+floor(now/P)*vec2(3.7,0.),qb=q-vec2(0.,(b-.5)*P*fast)+floor(now/P+.5)*vec2(3.7,0.)+11.;
float e=.045,h0=mix(wav(qa,rif),wav(qb,rif),k),hx=mix(wav(qa+vec2(e,0.),rif),wav(qb+vec2(e,0.),rif),k),hy=mix(wav(qa+vec2(0.,e),rif),wav(qb+vec2(0.,e),rif),k);
float D=length(cameraPosition-w),am=(.085+.10*rif)*smoothstep(-.02,.10,dp)/(1.+D*.035);vec2 g=vec2(hx-h0,hy-h0)/e*am;
vec2 sd=vec2(-dir.y,dir.x);vec3 n=normalize(vec3(-(sd.x*g.x+dir.x*g.y),1.,-(sd.y*g.x+dir.y*g.y)));
vec3 V=normalize(cameraPosition-w);if(V.y<0.){n=-n;}
vec3 R=reflect(-V,n);R.y=abs(R.y)+.03;float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);
/* banks and trees stand in the way of the lowest sky */
vec3 sky=skyC(normalize(R),0.)*mix(.30,1.,smoothstep(.04,.42,R.y+g.x*.4));
float path=dp/max(.25,V.y),thick=1.-exp(-path*3.1);vec3 body=mix(vec3(.085,.070,.036),vec3(.022,.028,.018),smoothstep(.04,.40,dp))*amb;
float al=mix(thick*.80,1.,F);vec3 c=mix(body*thick*.80,sky,F)/max(al,.001);
vec3 H=normalize(V+sun);float sp=pow(max(dot(H,n),0.),420.)*2.6+pow(max(dot(H,n),0.),60.)*.05;c+=sunC*sp*step(0.,V.y);al=max(al,min(1.,sp*.8));
/* light dancing on the gravel: brighter lines where the waves gather it */
float c1=1.-abs(vn(r1*q*3.3+vec2(now*.5,-now*.6))*2.-1.),c2=1.-abs(vn(r2*q*4.1+vec2(-now*.4,now*.5)+8.)*2.-1.),ca=pow(c1*c2,3.)*smoothstep(.0,.1,dp)*smoothstep(.5,.15,dp);c+=sunC*ca*.022/max(al,.35);
/* white water: threads along the current where it is steep or shallow, and a thin edge along the bank */
float f1=mix(tear(qa,1.),tear(qb,1.),k),f2=mix(tear(qa,2.6),tear(qb,2.6),k),fo=smoothstep(.64-.08*rif,.90-.08*rif,f1*.65+f2*.38)*smoothstep(.25,.95,rif)*smoothstep(-.01,.05,dp);
/* where it goes over the edge it is all white */
fo=max(fo,smoothstep(.9,1.7,s.w)*smoothstep(.10,.55,f1*.7+f2*.45)*smoothstep(-.01,.06,dp));fo=max(fo,smoothstep(.05,.012,dp)*smoothstep(-.01,.008,dp)*smoothstep(.42,.75,f2)*.5);c=mix(c,amb*vec3(.80,.86,.86),fo*.75);al=max(al,fo*.75);
al*=smoothstep(-.012,.03,dp);${FOG}c=mix(c,fogC,fg);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  /* the surface: in pieces of 150 points, so that only what is near is drawn */
  const M = touch ? 10 : 16, G = new T.Group(); let s0 = 0; const along = L.p.map((q, i) => i ? s0 += hypot(q[0] - L.p[i - 1][0], q[1] - L.p[i - 1][1]) : 0);
  const pieces = []; for (let a = 0; a < L.n - 1; a += rows) { const p = [], st = [], run = [], ix = []; for (let i = a; i <= min(L.n - 1, a + rows); i++) { const W = width(i), b = p.length / 3, y = level(i), fall = steep ? steep(i) : min(1, max(0, (level(max(0, i - 4)) - level(min(L.n - 1, i + 4))) / 16 * 14)); for (let k = 0; k <= M; k++) { const w = (k / M * 2 - 1) * W, x = L.p[i][0] - L.d[i][1] * w, z = L.p[i][1] + L.d[i][0] * w; p.push(x, y, z); st.push(w, along[i], deep ? deep(i, w) : y - ground(x, z), fall); run.push(L.d[i][0], L.d[i][1]); if (i > a && k) ix.push(b + k - M - 2, b + k - M - 1, b + k - 1, b + k - M - 1, b + k, b + k - 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('st', new T.Float32BufferAttribute(st, 4)); g.setAttribute('run', new T.Float32BufferAttribute(run, 2)); g.setIndex(ix); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.renderOrder = 0; S.add(m); pieces.push(m); }
  /* lakes: pieces that come ready made, still water with a breeze on it */
  for (const q of still) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('st', new T.Float32BufferAttribute(q.st, 4)); g.setAttribute('run', new T.Float32BufferAttribute(q.run, 2)); g.setIndex(q.ix); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.userData.reach = 1500; m.userData.own = 1; S.add(m); pieces.push(m); }
  /* and a still pond of the same water */
  if (pond) { const p = [], st = [], run = [], ix = [], R = 12, K = 48; for (let i = 0; i <= R; i++) for (let k = 0; k <= K; k++) { const a = k / K * 2 * Math.PI, r = i / R * (pond.r + .8) * pond.rim(a), x = pond.x + Math.sin(a) * r, z = pond.z + Math.cos(a) * r; p.push(x, pond.y, z); st.push(3.2 + r * .2, z * .5 + x * .3, max(pond.y - ground(x, z), (.8 - r / pond.rim(a) + pond.r) * .1 - .02), 0); run.push(.6, .8); if (i && k) { const b = i * (K + 1) + k; ix.push(b - K - 2, b - K - 1, b - 1, b - K - 1, b, b - 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('st', new T.Float32BufferAttribute(st, 4)); g.setAttribute('run', new T.Float32BufferAttribute(run, 2)); g.setIndex(ix); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); S.add(m); pieces.push(m); }
  /* the water piles up in front of a stone, runs white round it and leaves a tail behind it */
  const fg = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: u,
    vertexShader: 'varying vec2 p;varying float id;varying vec3 w;void main(){p=position.xz*vec2(2.1,3.4)+vec2(0.,1.6);id=float(gl_InstanceID);vec4 q=instanceMatrix*vec4(p.x,0.,p.y,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 p;varying float id;varying vec3 w;uniform vec3 amb,fogC;uniform float now,fogD;${noise}
void main(){float r=length(p*vec2(1.,p.y<0.?1.25:.95)),t=p.y;vec2 q=p+id*3.1;float n=vn(q*vec2(3.6,1.6)-vec2(0.,now*2.3))*.6+vn(q*vec2(8.,3.6)-vec2(0.,now*3.1))*.4;
float ring=smoothstep(1.55,1.12,r)*smoothstep(.75,1.,r)*(t<.3?1.:.6),side=abs(abs(p.x)-(.95+.13*max(t,0.))),tail=smoothstep(.30,.02,side)*smoothstep(-.2,.5,t)*smoothstep(4.6,.8,t),in_=smoothstep(1.,.3,abs(p.x))*smoothstep(.6,1.2,t)*smoothstep(2.6,1.,t)*.35;
float f=max(ring,max(tail*.75,in_))*smoothstep(.36,.68,n+ring*.16);if(f<.02)discard;${FOG}gl_FragColor=vec4(mix(amb*vec3(.80,.86,.87),fogC,fg),f*.72);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  if (stones.length) { const m = new T.InstancedMesh(fg, fm, stones.length), o = new T.Object3D(); stones.forEach((q, i) => { o.position.set(q.x, q.y + .015, q.z); o.rotation.y = q.a; o.scale.setScalar(q.r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.renderOrder = 1; S.add(m); pieces.push(m); m.userData.all = true; }
  return { step(t, cam) { u.now.value = t; let any = false; for (const m of pieces) if (m.userData.all) m.visible = any; else { const b = m.geometry.boundingSphere; m.visible = hypot(b.center.x - cam.x, b.center.z - cam.z) - b.radius < (m.userData.reach || (touch ? 260 : 460)); any ||= m.visible; } if (!any) return; const n = night(); u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity * (n ? .25 : 1)); u.fogD.value = S.fog.density; const v = n ? .10 : .55 + .13 * sun.intensity; u.amb.value.setRGB(v * (n ? .75 : 1), v * (n ? .88 : 1), v * (n ? 1.2 : 1)); } };
}
