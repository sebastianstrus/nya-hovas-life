/* Image pipeline: HDR scene with MSAA -> half-res ambient occlusion -> five-step bloom -> tone map, grade, sharpen. */
import * as T from 'three';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, uniforms, extra) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const U = value => ({ value });

const AO_FS = `varying vec2 v;uniform sampler2D dp;uniform mat4 ip;uniform vec2 px;uniform float near,far,sc;
// depth is read at the exact centre of a full-size pixel: half-size pixels sit between two rows, and rounding either way drew dark stripes
vec3 P(vec2 u){vec2 sz=vec2(textureSize(dp,0));ivec2 i=clamp(ivec2(floor(u*sz)),ivec2(0),ivec2(sz)-1);float d=texelFetch(dp,i,0).r,z=near*far/((far-near)*d-far);u=(vec2(i)+.5)/sz;vec4 q=ip*vec4(u*2.-1.,0.,1.);q.xyz/=q.w;return q.xyz*(z/q.z);}
void main(){vec2 v=(floor(gl_FragCoord.xy)*2.+.5)*px*.5;vec3 p=P(v);if(-p.z>170.){gl_FragColor=vec4(1.);return;}
vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),u=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));
vec3 dx=v.x<px.x*1.5||abs(r.z)<abs(l.z)&&v.x<1.-px.x*1.5?r:l,dy=v.y<px.y*1.5||abs(u.z)<abs(d.z)&&v.y<1.-px.y*1.5?u:d,n=normalize(cross(dx,dy));
float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.,R=1.15,k=min(sc*R/-p.z,.16);
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;a+=2.39996;vec2 q=v+vec2(cos(a)*px.x/px.y,sin(a))*k*f;vec3 w=P(q)-p;float m=dot(w,w);o+=max(0.,dot(w,n)-.035+p.z*.0035)/(m+.06)*max(0.,1.-m/(R*R));}
gl_FragColor=vec4(vec3(mix(1.,clamp(1.-o*.33,0.,1.),smoothstep(170.,90.,-p.z))),1.);}`;

const BLUR_FS = `varying vec2 v;uniform sampler2D t,dp;uniform vec2 d;uniform float near,far;
float z(vec2 o){ivec2 i=clamp((ivec2(gl_FragCoord.xy)+ivec2(o))*2,ivec2(0),textureSize(dp,0)-1);float q=texelFetch(dp,i,0).r;return near*far/((far-near)*q-far);}
void main(){float c=z(vec2(0.)),s=0.,w=0.;vec2 e=1./vec2(textureSize(t,0));for(int i=-3;i<=3;i++){vec2 o=d*float(i);float k=exp(-abs(z(o)-c)/(.12-c*.035));s+=texture2D(t,(gl_FragCoord.xy+o)*e).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`;

// 13-tap downsample with a soft threshold on the first step, so small bright spots do not flicker
const DOWN_FS = `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;
vec3 S(float x,float y){return min(texture2D(t,v+px*vec2(x,y)).rgb,vec3(24.));}
void main(){vec3 c=S(0.,0.)*.125+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125+(S(-2.,0.)+S(2.,0.)+S(0.,-2.)+S(0.,2.))*.0625+(S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.))*.03125;
if(th>0.){float b=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.4,b);}gl_FragColor=vec4(c,1.);}`;
const UP_FS = `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float k;
vec3 S(float x,float y){return texture2D(t,v+px*vec2(x,y)).rgb;}
void main(){gl_FragColor=vec4((S(0.,0.)*4.+(S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))*2.+S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))/16.*k,1.);}`;

const OUT_FS = `varying vec2 v;uniform sampler2D t,ao,bl;uniform vec2 px;uniform float useAO,bloom,ex,night,mb,wet,tm,asp;
float dh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 aces(vec3 c){c*=ex/.6;const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(B*c,0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec2 v=v;if(wet>.003){float k=0.;vec2 o=vec2(0.);for(int i=0;i<3;i++){float s=5.+float(i)*6.;vec2 g=v*vec2(asp,1.)*s;g.y+=tm*(.12+.25*float(i==0))*wet;vec2 c=floor(g),f=fract(g)-.5;float h=dh(c+float(i)*17.);vec2 q=f-(vec2(h,fract(h*7.7))-.5)*.6;q.y*=.8;float r=(.12+.26*fract(h*3.3))*step(1.-wet*.8,fract(h*11.1)),d=length(q);float m=smoothstep(r,r*.2,d)*step(.001,r);o+=q*m/s*1.6;k+=m;}float sh=wet*wet;o+=vec2(sin(v.y*31.+tm*9.),cos(v.x*27.-tm*7.))*.006*sh;v=clamp(v-o,0.,1.);}
vec3 c=max(texture2D(t,v).rgb,0.);if(mb>.004){vec2 d=(v-vec2(.5,.56))*mb*.085;float e=smoothstep(.10,.62,length((v-vec2(.5,.56))*vec2(1.,.9)));vec3 s=c;float j=dh(gl_FragCoord.xy)*.9;for(int i=1;i<8;i++)s+=max(texture2D(t,v-d*e*(float(i)-j)/7.).rgb,0.);c=s/8.;}
vec3 n=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;
vec3 sh=c+(c-n*.25)*.35;c=mix(c,clamp(sh,c*.7,c*1.35),step(max(c.r,max(c.g,c.b)),3.));
if(useAO>.5){float a=texture2D(ao,v).r;float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,clamp(l*.35,0.,.6));}
c+=texture2D(bl,v).rgb*bloom;c=aces(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.02);c=mix(c,c*c*(3.-2.*c),.1);
c*=mix(vec3(.985,1.,1.02),vec3(1.02,1.,.97),smoothstep(.1,.75,l)*(1.-night));
vec2 q=v-.5;c*=1.-dot(q,q)*.42;c=srgb(clamp(c,0.,1.));
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`;

export function createFX(R, { ao = true, samples = 4 } = {}) {
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene2 = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false; scene2.add(quad);
  const HF = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  let main, aoA, aoB, mips = [], W = 0, H = 0;
  const aoM = pass(AO_FS, { dp: U(null), ip: U(new T.Matrix4()), px: U(new T.Vector2()), near: U(.4), far: U(2600), sc: U(1) });
  const blM = pass(BLUR_FS, { t: U(null), dp: U(null), d: U(new T.Vector2()), near: U(.4), far: U(2600) });
  const dnM = pass(DOWN_FS, { t: U(null), px: U(new T.Vector2()), th: U(0) });
  const upM = pass(UP_FS, { t: U(null), px: U(new T.Vector2()), k: U(1) }, { blending: T.AdditiveBlending, transparent: true });
  const outM = pass(OUT_FS, { t: U(null), ao: U(null), bl: U(null), px: U(new T.Vector2()), useAO: U(0), bloom: U(.05), ex: U(1), night: U(0), mb: U(0), wet: U(0), tm: U(0), asp: U(1) });
  const draw = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(scene2, cam2); };

  function dispose() { main?.depthTexture?.dispose(); main?.dispose(); aoA?.dispose(); aoB?.dispose(); mips.forEach(m => m.dispose()); mips = []; main = null; }
  function resize(w, h) {
    if (w === W && h === H && main) return;
    dispose(); W = w; H = h;
    main = new T.WebGLRenderTarget(w, h, { ...HF, depthBuffer: true, samples });
    if (ao) {
      main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
      const o = { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
      aoA = new T.WebGLRenderTarget(w >> 1, h >> 1, o); aoB = aoA.clone();
    }
    for (let i = 0, a = w >> 1, b = h >> 1; i < 5 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) mips.push(new T.WebGLRenderTarget(a, b, HF));
  }
  function render(S, cam, night, mb = 0, wet = 0, tm = 0) {
    const s = R.getDrawingBufferSize(new T.Vector2()); resize(s.x, s.y);
    const shadows = R.shadowMap.autoUpdate, clear = R.autoClear;
    R.setRenderTarget(main); R.render(S, cam);
    R.shadowMap.autoUpdate = false;
    if (ao) {
      const u = aoM.uniforms; u.dp.value = main.depthTexture; u.ip.value = cam.projectionMatrixInverse; u.px.value.set(2 / W, 2 / H); u.near.value = cam.near; u.far.value = cam.far; u.sc.value = cam.projectionMatrix.elements[5] * .5;
      draw(aoM, aoA);
      const b = blM.uniforms; b.dp.value = main.depthTexture; b.near.value = cam.near; b.far.value = cam.far;
      b.t.value = aoA.texture; b.d.value.set(1, 0); draw(blM, aoB);
      b.t.value = aoB.texture; b.d.value.set(0, 1); draw(blM, aoA);
    }
    let src = main, sw = W, sh = H;
    mips.forEach((m, i) => { const u = dnM.uniforms; u.t.value = src.texture; u.px.value.set(1 / sw, 1 / sh); u.th.value = i ? 0 : 1.15; draw(dnM, m); src = m; sw = m.width; sh = m.height; });
    R.autoClear = false;
    for (let i = mips.length - 1; i > 0; i--) { const u = upM.uniforms; u.t.value = mips[i].texture; u.px.value.set(1 / mips[i].width, 1 / mips[i].height); draw(upM, mips[i - 1]); }
    R.autoClear = clear;
    const o = outM.uniforms; o.t.value = main.texture; o.ao.value = aoA?.texture; o.bl.value = mips[0].texture; o.px.value.set(1 / W, 1 / H); o.useAO.value = ao ? 1 : 0; o.bloom.value = .055 + .045 * night; o.ex.value = R.toneMappingExposure; o.night.value = night; o.mb.value = mb; o.wet.value = wet; o.tm.value = tm; o.asp.value = W / H;
    draw(outM, null);
    R.shadowMap.autoUpdate = shadows;
  }
  /* gets every program ready ahead, in the background where the browser can. They depend on where the picture goes, so it is done for the real target */
  async function compile(S, cam) {
    const s = R.getDrawingBufferSize(new T.Vector2()); resize(s.x, s.y); R.setRenderTarget(main);
    let p; try { p = R.compileAsync(S, cam); } finally { R.setRenderTarget(null); }
    await Promise.race([p, new Promise(r => setTimeout(r, 12000))]);
  }
  return { render, dispose, compile };
}
