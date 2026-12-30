# the brook in Billdals park: open water all the way, and boots, hooves and wheels move it
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x,flush=True);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':520});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:chk('no script error',False,str(e)));A.on('console',lambda m:chk('no shader error',False,m.text[:600]) if 'THREE.WebGLProgram' in m.text else None)
  A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000)
  ev=lambda js:A.evaluate('()=>{const g=window.__g,W=g.W,me=W.me,PK=g.PK,L=PK.lines.stream,i=520,p=L.p[i],d=L.d[i],y=PK.level(i);%s}'%js)
  ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');for(let k=0;k<4;k++)g.sim(.03)")
  r=ev('''let dry=0,wet=0,deep=0;for(let k=3;k<L.n-3;k++){const[a,b]=L.p[k];if(b<PK.Z0+3)continue;const dp=PK.level(k)-PK.ground(a,b);dp>.1?wet++:dry++;deep=Math.max(deep,dp)}return{wet,dry,deep}''');chk('open water, except where a street crosses',r['wet']>r['dry']*8 and r['deep']<.9,r)
  r=ev("Object.assign(me,{x:p[0],z:p[1],y:y-.4,v:0});W.yaw=me.h=Math.atan2(d[0],d[1]);W.snap();g.K.KeyW=1;let n=0,m=0;for(let k=0;k<25;k++){g.sim(.033);n=Math.max(n,g.WADE.n);m=Math.max(m,g.WADE.depth)}g.K.KeyW=0;return[n,m]");chk('boots make rings',r[0]>4 and r[1]>.2,r)
  r=ev("for(let k=0;k<90;k++)g.sim(.033);const n0=g.WADE.n;g.MI.errands.ride(1);Object.assign(me,{x:p[0],z:p[1],y:y-.4});W.yaw=me.h=Math.atan2(d[0],d[1]);g.K.KeyW=1;let n=0;for(let k=0;k<30;k++){g.sim(.033);n=Math.max(n,g.WADE.n)}g.K.KeyW=0;const u=me.x+5,w=me.z+2;g.free(u,y+2.6,w,me.x,y+.5,me.z);g.render();return[n0,n,me.ride]");A.screenshot(path=harness.OUT+'/p_hoof.jpg',type='jpeg');chk('hooves too',r[1]>r[0]+5 and r[2]==2,r)
  r=ev("g.MI.errands.ride(0);W.quit();const h=Math.atan2(d[1],-d[0]);Object.assign(g.c,{x:p[0]-Math.sin(h)*9,z:p[1]-Math.cos(h)*9,h,vx:Math.sin(h)*11,vz:Math.cos(h)*11,vy:0,air:0});g.c.y=g.gy(g.c.x,g.c.z);let m=0,n=0;for(let k=0;k<30;k++){g.sim(.033);m=Math.max(m,g.WADE.car);n=Math.max(n,g.WADE.n)}return[m,n]");chk('wheels too',r[0]>.15 and r[1]>12,r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
