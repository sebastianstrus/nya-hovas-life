"""The jet ski: starts from the menu, stays on the water, never enters the rock, turns, can be left at the beach and taken again, and friends see it. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':620,'height':380});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=120000);g.wait_for_timeout(300)
  g.click('#jet');r=g.evaluate("()=>{const g=__g,J=g.J;g.K.KeyW=1;for(let i=0;i<600;i++)g.sim(1/60);g.K.KeyW=0;return[J.on,J.x,J.z,Math.hypot(J.vx,J.vz),J.y,document.getElementById('street').textContent]}")
  ok('the menu starts a ride and it gets fast',r[0] and r[3]>20 and abs(r[4])<4,r)
  r=g.evaluate('''()=>{const g=__g,J=g.J,B=[];for(let n=0;n<26;n++){const x=-2090-n*48,h=Math.PI+(n%5-2)*.35;J.place(x,-700,h);J.vx=Math.sin(h)*28;J.vz=Math.cos(h)*28;g.K.KeyW=1;let m=9;for(let i=0;i<620;i++){g.sim(1/60);m=Math.min(m,J.field(J.x,J.z));}g.K.KeyW=0;if(m<1.2||!isFinite(J.x))B.push([x,m])}return B}''');ok('the rock is solid everywhere',not r,r)
  r=g.evaluate('''()=>{const g=__g,J=g.J;const F=[-2560];J.place(-2500,-893,-1.62);J.vx=-22;let wet=0,min=1e9;g.K.KeyW=1;for(let i=0;i<330;i++){g.sim(1/60);wet=Math.max(wet,J.wet)}g.K.KeyW=0;return[J.x,wet]}''');ok('one can ride through the waterfall',r[0]<-2600 and r[1]>.4,r)
  r=g.evaluate('''()=>{const g=__g,J=g.J;J.place(-2200,-620,-1.6);J.vx=-20;const h=J.h;g.K.KeyW=g.K.ArrowRight=1;for(let i=0;i<60;i++)g.sim(1/60);const a=J.h-h;g.K.ArrowRight=0;g.K.ArrowLeft=1;const k=J.h;for(let i=0;i<90;i++)g.sim(1/60);const c=J.h-k;g.K.KeyW=g.K.ArrowLeft=0;return[a,c]}''');ok('it turns both ways',r[0]<-.4 and r[1]>.4,r)
  r=g.evaluate('''()=>{const g=__g,J=g.J;J.place(-2300,-700,-1.6);return[J.stop(),J.on]}''');ok('nobody gets off in the middle of the sea',r==[False,True],r)
  r=g.evaluate('''()=>{const g=__g,J=g.J,W=g.W;J.place(J.DOCK.x-14,J.DOCK.z,1.5);g.K.KeyW=1;for(let i=0;i<240;i++)g.sim(1/60);g.K.KeyW=0;for(let i=0;i<200;i++)g.sim(1/60);const s=J.stop();for(let i=0;i<30;i++)g.sim(1/60);const me=[W.me.x,W.me.y,W.me.z],f=W.find();return[s,J.on,W.on,me,f&&f.k,W.car&&W.car.x]}''');ok('on the beach one gets off',r[0] and not r[1] and r[2] and r[3][1]>.1,r);ok('and can take it again',r[4]=='jet',r)
  r=g.evaluate("()=>{const g=__g;g.W.act&&g.W.find().f();for(let i=0;i<20;i++)g.sim(1/60);return[g.J.on,g.W.on,g.W.car.x]}");ok('back on the water, the car waits where it stood',r[0] and not r[1] and r[2]>-700,r)
  r=g.evaluate('''()=>{const g=__g,J=g.J;J.place(-1966,440,Math.PI);const P=[[-1968,400],[-1978,350],[-1988,300],[-2000,200],[-2020,60],[-2040,-340]];let q=0;for(let i=0;i<60*80&&q<P.length;i++){const w=Math.atan2(P[q][0]-J.x,P[q][1]-J.z),d=Math.atan2(Math.sin(w-J.h),Math.cos(w-J.h));if(Math.hypot(P[q][0]-J.x,P[q][1]-J.z)<14)q++;g.K.KeyW=Math.hypot(J.vx,J.vz)<11?1:0;g.K.ArrowLeft=d>.05?1:0;g.K.ArrowRight=d<-.05?1:0;g.sim(1/60)}g.K.KeyW=g.K.ArrowLeft=g.K.ArrowRight=0;return[J.x,J.z]}''');ok('from the beach past the marina to the open sea',r[1]<-300,r)
  r=g.evaluate('''()=>{const g=__g;g.begin('free');for(let i=0;i<30;i++)g.sim(1/60);g.render();return[g.J.on,g.W.on,g.c.x,document.body.className,g.cam.near]}''');ok('driving afterwards is as before',not r[0] and not r[1] and r[2]>-700 and 'jet' not in r[3] and r[4]==.4,r)
  ok('no script errors',not er,er);b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
