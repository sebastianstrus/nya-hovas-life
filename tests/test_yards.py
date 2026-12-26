"""The yards of Uggleberget 20 and Berguven 8: people can walk in under both houses and up to the parcel lockers, the ground there is level, a car reaches the parking places. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
WALK='''P=>{const g=__g,W=g.W,me=W.me;let i=1;const[x,z]=P[0];me.x=x;me.z=z;me.y=g.height(x,z);me.air=0;g.K.KeyW=1;for(let n=0;n<60*90&&i<P.length;n++){const[a,b]=P[i];W.yaw=Math.atan2(a-me.x,b-me.z);g.sim(1/60);if(Math.hypot(a-me.x,b-me.z)<.6)i++}g.K.KeyW=0;g.sim(.03);return{i,n:P.length,at:[me.x,me.z,me.y]}}'''
DRIVE='''(P)=>{const g=__g,c=g.c;const[a,b]=P,l=Math.hypot(b[0]-a[0],b[1]-a[1]);g.place({x:a[0],z:a[1],dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l},0);let m=1e9;for(let i=0;i<420;i++){const d=Math.hypot(c.x-b[0],c.z-b[1]);m=Math.min(m,d);if(d<1)break;g.K.KeyW=Math.hypot(c.vx,c.vz)<4?1:0;g.sim(1/60)}g.K.KeyW=0;return[m,c.x,c.z]}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')")
  r=g.evaluate("[[44,452],[43,456],[46,455],[41.5,450],[40,455]].map(q=>__g.gy(...q))");ok('level yard at number 20',max(r)-min(r)<.3,r)
  r=g.evaluate("[[-80,489],[-80,496],[-79,499],[-86,485],[-75,488]].map(q=>__g.gy(...q))");ok('level yard at number 8',max(r)-min(r)<.2,r)
  g.evaluate("()=>{const W=__g.W;if(!W.on)document.querySelector('#foot').click();for(let i=0;i<5;i++)__g.sim(.03)}")
  for n,L in(('in under number 20',[[37.5,454],[41,453.6],[45.6,455]]),('to the parcel lockers and in under number 8',[[-81.4,483.3],[-81.4,488],[-80.6,497.5]])):
    r=g.evaluate(WALK,L);ok(n,r['i']==r['n'],(r['i'],r['at']))
  g.evaluate("()=>{const W=__g.W;if(W.on)document.querySelector('#foot').click();for(let i=0;i<5;i++)__g.sim(.03);__g.begin('free')}")
  r=g.evaluate(DRIVE,[[-80.6,482.5],[-81.6,490.5]]);ok('a car drives in at number 8',r[0]<1.2,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
