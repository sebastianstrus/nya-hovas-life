/* The waterfall as a body of water, not a painted curtain: the picture walks through it along every line of sight. Each parcel of water keeps
   its own number, the moment it left the edge, so clots stretch and race downwards the way falling water does, fray at the rim, and burst
   into a cloud where they hit the sea. One can ride straight into it. */
import * as T from 'three';
import { NOISE, SEA } from './ocean.js';

export function createFall({ S, sun, hemi, skyU, touch, at }) {
  const { x, z, top } = at, F = v => (+v).toFixed(3), H = top - SEA, U = { nz: { value: NOISE() }, tm: { value: 0 }, sunC: { value: new T.Color() }, sk: { value: new T.Color() }, sun: skyU.sun, fogC: { value: new T.Color() }, fogD: { value: 0 } };
  const frag = (N, M) => `varying vec3 w;uniform sampler2D nz;uniform float tm,fogD;uniform vec3 sunC,sk,sun,fogC;
const vec3 A=vec3(${F(x)},${F(SEA)},${F(z)});float lv;const float H=${F(H)};
/* how long the water at this height has been falling, and where the middle of the leap is by then */
float age(float y){return sqrt(max(H-y,0.)*.204);}
vec2 girth(float t){return vec2(4.7+2.7*t,1.8+2.6*t);}
float core(vec3 p,out float f){float a=age(p.y),t=clamp(1.-p.y/H,0.,1.),s=a-tm;vec2 c=vec2(p.x-.5*sin(a*1.7)*t,p.z-a*1.55);
/* no two strands break at the same moment */
s+=(textureLod(nz,vec2(c.x/11.+c.y/19.,.71),0.).r-.5)*3.4+(textureLod(nz,vec2(c.x/3.1+c.y/6.,.13),0.).r-.5)*1.1;
float big=textureLod(nz,vec2(c.x/15.+c.y/31.,s*.33),lv).r,mid=textureLod(nz,vec2(c.x/5.2-c.y/8.+big*.25,s*.62),lv).r,
fin=textureLod(nz,vec2(c.x/1.55+c.y/2.7+mid*.20,s*1.30),lv).r,hair=textureLod(nz,vec2(c.x/.62-c.y/1.1+fin*.10,s*1.9),lv).r,thr=textureLod(nz,vec2(c.x/6.7+.37,s*.03),lv).r;
vec2 e=c/girth(t);float r=length(e);
/* three ropes that hold together at the lip and melt into one further down */
float rope=.5+.5*cos(c.x*1.75+thr*5.),q=1.02-r+(big-.5)*(.24+.30*t)+(mid-.5)*(.65+.80*t)-(1.-rope)*.40*(1.-.65*t);
f=mid*.36+fin*.34+hair*.30;float d=smoothstep(.0,.55,q+(fin-.5)*(.45+.80*t)+(hair-.5)*.35);
/* thin stray water beside the leap */
d=max(d,smoothstep(.56,.74,mid*.6+fin*.4+(1.-smoothstep(.9,1.9,r))*.10)*smoothstep(2.1,1.1,r)*.42*smoothstep(.08,.4,t));
/* above, the stream itself bends over the edge (cliffs.js) */
return d*smoothstep(.7,4.2,H-p.y);}
float cloud(vec3 p){float y=max(p.y,0.);vec2 c=vec2(p.x,p.z-${F(Math.sqrt(H * .204) * 1.55)});float R=9.+y*.75,g=dot(c,c)/(R*R),b=exp(-g*1.3)*exp(-y/8.5)*(1.-.35*exp(-y*.8));b-=.035;if(b<=0.)return 0.;
float n=textureLod(nz,vec2(p.x+p.z*.6,p.y*1.15-tm*2.6)/21.,lv).r*.6+textureLod(nz,vec2(p.z-p.x*.45,p.y*1.2-tm*3.6)/9.3,lv).r*.4;
return b*1.5*smoothstep(.24,.74,n+b*.30);}
/* the stretch of the line of sight that is really in the leap: an ellipse round its middle at the height where the line passes */
vec2 inside(vec3 o,vec3 d,float g){float k=dot(d.xz,d.xz);if(k<1e-4)return vec2(1.,-1.);float t=-dot(o.xz-vec2(0.,3.),d.xz)/k;vec2 q=vec2(1.,-1.);for(int i=0;i<3;i++){float y=clamp(o.y+d.y*max(t,0.),0.,H),a=age(y);vec2 w=girth(clamp(1.-y/H,0.,1.))*g,c=vec2(0.,a*1.55);vec2 O=(o.xz-c)/w,E=d.xz/w;float A_=dot(E,E),B_=dot(O,E),C_=dot(O,O)-1.,D_=B_*B_-A_*C_;t=-B_/A_;q=D_>0.?vec2(t-sqrt(D_)/A_,t+sqrt(D_)/A_):vec2(1.,-1.);}return q;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 slab(vec3 o,vec3 d,vec3 a,vec3 b){vec3 i=1./d,u=(a-o)*i,v=(b-o)*i,m=min(u,v),n=max(u,v);return vec2(max(max(m.x,m.y),max(m.z,0.)),min(min(n.x,n.y),n.z));}
void main(){vec3 o=cameraPosition-A,d=normalize(w-cameraPosition);d+=vec3(equal(d,vec3(0.)))*1e-5;
/* seen from the land the lip of rock stands in the way of what falls behind it */
if(o.z<-1.&&d.z>0.){vec2 q=slab(o,d,vec3(-6.3,H-9.5,-36.),vec3(6.3,H-.75,-1.9));if(q.y>q.x&&q.y>0.)discard;}float D=1e4;if(d.y<0.)D=max((.15-o.y)/d.y,0.);
vec2 a=slab(o,d,vec3(-17.,0.,-9.),vec3(17.,H+1.,19.)),el=inside(o,d,1.75),m=slab(o,d,vec3(-27.,-.4,-17.),vec3(27.,27.,31.));a=vec2(max(a.x,el.x),min(a.y,el.y));a.y=min(a.y,D);m.y=min(m.y,D);
lv=clamp(log2(length(w-cameraPosition)*.012)+.0,0.,2.5);float j=ign(gl_FragCoord.xy),up=smoothstep(-.03,.05,sun.y),mu=dot(d,sun),hg=.25+.75*pow(max(mu,0.),4.)*3.2;vec3 C=vec3(0.);float Tr=1.;vec3 SC=sunC*.318*up;
/* the cloud in front, the water, the cloud behind */
float mid_=a.y>a.x?(a.x+a.y)*.5:1e5;
if(m.y>m.x){float e=clamp(mid_,m.x,m.y),st=(e-m.x)/${F(M)};for(int i=0;i<${M};i++){vec3 p=o+d*(m.x+(float(i)+j)*st);float q=cloud(p)*.17*st;if(q>.0005){float k=1.-exp(-q);C+=Tr*k*(SC*(.50+hg*.62)+sk*.80);Tr*=1.-k;}}}
if(a.y>a.x&&Tr>.02){float st=(a.y-a.x)/${F(N)},f,f2;for(int i=0;i<${N};i++){vec3 p=o+d*(a.x+(float(i)+.25+j*.5)*st);float q=core(p,f);if(q>.004){
float sh=core(p+sun*.95+vec3(0.,.5,0.),f2),lit=exp(-sh*1.9)*.78+.22,k=1.-exp(-q*st*1.7);
float rel=clamp(.60+(f-.47)*5.2,.12,1.35);
vec3 c=SC*lit*(.46+hg*.72)*rel+sk*(.10+.26*(1.-q)+.42*rel);c*=mix(vec3(.80,.93,.92),vec3(1.),smoothstep(.25,.75,q*rel+.2));C+=Tr*k*c;Tr*=1.-k;if(Tr<.02)break;}}}
if(m.y>m.x&&mid_<m.y&&Tr>.02){float b=max(mid_,m.x),st=(m.y-b)/${F(M)};for(int i=0;i<${M};i++){vec3 p=o+d*(b+(float(i)+j)*st);float q=cloud(p)*.17*st;if(q>.0005){float k=1.-exp(-q);C+=Tr*k*(SC*(.42+hg*.62)+sk*.74);Tr*=1.-k;}}}
float al=1.-Tr;if(al<.004)discard;vec3 c=C/al;al*=smoothstep(2.4,9.,D);float L=a.y>a.x?a.x:m.x;c=mix(c,fogC,1.-exp(-fogD*fogD*L*L));gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
  const VS = 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', mk = (N, M, extra) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: VS, fragmentShader: frag(N, M), ...extra });
  const B = [-27, 27, -.6, H + 1.2, -17, 31], g = new T.BoxGeometry(B[1] - B[0], B[3] - B[2], B[5] - B[4]).translate((B[0] + B[1]) / 2 + x, (B[2] + B[3]) / 2 + SEA, (B[4] + B[5]) / 2 + z);
  /* from outside the box itself is drawn; from inside a pane just beyond the handlebars; the mirror in the sea gets a cheap one of its own */
  const box = new T.Mesh(g, mk(touch ? 16 : 38, touch ? 4 : 8)), low = new T.Mesh(g, mk(8, 2)), pane = new T.Mesh(new T.PlaneGeometry(2, 2), mk(touch ? 16 : 38, touch ? 4 : 8, { depthTest: true, side: T.DoubleSide })); low.layers.set(3); for (const o of [box, low, pane]) { o.renderOrder = 3; o.frustumCulled = o !== pane; S.add(o); } pane.visible = false;
  return { U, step(t, cam) { U.tm.value = t % 900; U.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); U.sk.value.copy(hemi.color).multiplyScalar(hemi.intensity * .318); U.fogC.value.copy(S.fog.color); U.fogD.value = S.fog.density; const p = cam.position, d = 3, i = p.x > x + B[0] - d && p.x < x + B[1] + d && p.y < SEA + B[3] + d && p.z > z + B[4] - d && p.z < z + B[5] + d; box.visible = !i; pane.visible = i; if (i) { const q = 2.4, h = Math.tan(cam.fov * Math.PI / 360) * q * 1.05; pane.scale.set(h * cam.aspect, h, 1); pane.position.set(0, 0, -q).applyQuaternion(cam.quaternion).add(p); pane.quaternion.copy(cam.quaternion); } },
    /* for slower machines */
    save() { box.material = pane.material = mk(14, 3, { side: T.DoubleSide }); }, show(v) { low.visible = v; if (!v) box.visible = pane.visible = false; } };
}
