"""On foot on the roofs: one can get down from every one, and the camera keeps its distance. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':300,'height':200});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  r=g.evaluate("""()=>{const g=__g,W=g.W,me=W.me,out=[],near=[];let n=0;g.begin('walk');g.sim(.016);g.SKYW.choose({t:'day',w:'clear'});
  const ids=Object.keys(g.big).filter(k=>g.big[k].P&&g.big[k].x>-1200&&g.big[k].d.st!='canopy'),ica=ids.filter(k=>Math.hypot(g.big[k].x+45,g.big[k].z-110)<45),L=[...ica,'641','655',...ids.filter((k,i)=>i%29==0)];
  for(const id of L){const b=g.big[id];g.UP.step(b.x,b.z,60,1e3+n);let s=null;for(const f of[0,.3,.5])for(const q of b.P){const X=b.x+(q[0]-b.x)*f,Z=b.z+(q[1]-b.z)*f,y=g.UP.at(X,Z);if(!s&&y!=null&&y>g.gy(X,Z)+2.2)s=[X,y,Z]}if(!s)continue;
    for(let a=0;a<4;a++){n++;Object.assign(me,{x:s[0],z:s[2],y:s[1],h:a*1.571+.2,v:0,vy:0,air:0,over:0,kx:0,kz:0});W.yaw=me.h;W.pitch=.3;W.dist=0;g.sim(.016);if(a==0){for(let i=0;i<60;i++)g.sim(1/60);near.push([id,+W.dist.toFixed(1)])}g.K.KeyW=1;let i=0,done=0;for(;i<60*22;i++){g.sim(1/60);if(me.air<=0&&me.y<g.gy(me.x,me.z)+1.2){done=1;break}}g.K.KeyW=0;if(!done)out.push([id,b.d.st,a,...[me.x,me.y,me.z,g.gy(me.x,me.z)].map(v=>+v.toFixed(1))])}}return{ica,n,out,near}}""")
  print('     ICA',r['ica'],r['n'],'walks');ok('down from every roof',r['n']>80 and len(r['out'])<=2,r['out']);far=[q for q in r['near'] if q[1]<2.6];ok('the camera keeps its distance on a roof',len(far)<=len(r['near'])*.12,far);print('     ',r['out'],far,len(r['near']))
  # the roof of ICA, with its low edge all around: over it by walking on, and by the jump key
  r=g.evaluate("""()=>{const g=__g,W=g.W,me=W.me,out=[];g.UP.step(48,209,60,9e3);for(const k of[0,1])for(const h of[2,5.2,4.2,4.9]){Object.assign(me,{x:47.8,z:209.2,y:g.UP.at(47.8,209.2),h,v:0,vy:0,air:0,over:0});W.yaw=h;W.pitch=.25;W.dist=0;g.K.KeyW=1;let i=0,hop=0,d=9;for(;i<1500;i++){if(k&&i%20==0)W.jump();g.sim(1/60);if(me.over>.6)hop=1;if(i>20&&me.air<=0&&Math.abs((g.UP.at(me.x,me.z)??-99)-me.y)<.3)d=Math.min(d,W.dist);if(me.air<=0&&me.y<38.3&&g.UP.at(me.x,me.z)==null)break}g.K.KeyW=0;out.push([k,h,i<1500,hop,+d.toFixed(1)])}return out}""")
  ok('down from ICA over the low edge',all(q[2] and q[4]>2.6 and (q[0] or q[3]) for q in r),r)
  r=g.evaluate("""()=>{const g=__g,W=g.W,me=W.me,out=[];for(const k of[0,1])for(const x of[42.5,45,47.8,50]){Object.assign(me,{x,z:190,y:38.55,h:3.14,v:0,vy:0,air:0,over:0});W.yaw=3.14;g.K.KeyW=1;for(let i=0;i<700;i++){if(k&&i%20==0)W.jump();g.sim(1/60)}g.K.KeyW=0;out.push([k,x,+me.y.toFixed(1),+me.z.toFixed(1)])}return out}""")
  ok('but not through its tall wooden wall',all(q[2]>38.3 for q in r),r)
  # the glass rail round the roof playground of Noblaskolan holds, walking, running and jumping
  r=g.evaluate("""()=>{const g=__g,W=g.W,me=W.me,out=[];g.UP.step(-28,-6,60,9e3);const R=g.height(-20,-24,60);let n=0;const P=[[-20,-24],[-40,-32],[-12,0],[-24,8],[-12,10],[-14,-12],[-30,-26],[-36,-24],[-20,-20]].filter(p=>Math.abs(g.height(p[0],p[1],60)-R)<.7);for(const p of P)for(let a=0;a<16;a++)for(const k of[0,1]){n++;Object.assign(me,{x:p[0],z:p[1],y:R,h:a*.3927,v:0,vy:0,air:0,over:0,kx:0,kz:0});W.yaw=me.h;g.K.KeyW=g.K.ShiftLeft=1;let q=null,y0=R;for(let i=0;i<330;i++){if(k&&i%12==0)W.jump();const ox=me.x,oz=me.z;g.sim(1/60);if(me.air<=0)y0=me.y;if(me.y<y0-2){q=[p,a,k,+ox.toFixed(1),+me.y.toFixed(1),+oz.toFixed(1)];break}}g.K.KeyW=g.K.ShiftLeft=0;if(q)out.push(q)}return[R,P.length,n,out]}""")
  ok('the glass rail on Noblaskolan holds',r[1]>=7 and not r[3],r);print('     ',r[:3],len(r[3]),r[3][:8])
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
