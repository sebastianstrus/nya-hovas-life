"""The boardwalk round the stream by Spektrumstorget and the lane beside Sociale: people get all the way round, both ways, and stay on the boards. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
LOOP=[[-52.6,246],[-46.1,238],[-51.3,226.9],[-61,226.9],[-67.2,226.6],[-69.8,227.1],[-86.3,240.7],[-95.4,248.7],[-97.2,252],[-94.6,257.3],[-92.2,259.9],[-84,261.6],[-76,261.6],[-68,258.2],[-60,252.4],[-53.9,247.4]]
WALK='''P=>{const g=__g,W=g.W,me=W.me;let i=1;const[x,z]=P[0];me.x=x;me.z=z;me.y=g.height(x,z);me.air=0;const R=[];g.K.KeyW=1;for(let n=0;n<60*240&&i<P.length;n++){const[a,b]=P[i];W.yaw=Math.atan2(a-me.x,b-me.z);g.sim(1/60);if(n%12===0)R.push([me.x,me.z,me.y,g.gy(me.x,me.z)]);if(Math.hypot(a-me.x,b-me.z)<.5)i++}g.K.KeyW=0;g.sim(.03);return{i,n:P.length,at:[me.x,me.z,me.y],R}}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')")
  g.evaluate("()=>{const W=__g.W;if(!W.on)document.querySelector('#foot').click();for(let i=0;i<5;i++)__g.sim(.03)}")
  for n,L in(('round the water',LOOP),('and back the other way',LOOP[::-1])):
    r=g.evaluate(WALK,L);ok(n,r['i']==r['n'],(r['i'],r['at']));Y=[q[2] for q in r['R']];ok('  without falling in',min(Y)>27.6 and all(abs(a-c)<.6 for a,c in zip(Y,Y[1:])),(min(Y),max(Y)))
  r=g.evaluate(WALK,[[-80,180],[-69.6,197.4],[-58.5,209],[-53.5,213.5],[-55,226.9]]);ok('from Hovas Alle down the lane and the steps to the boards',r['i']==r['n'] and abs(r['at'][2]-29.35)<.2,(r['i'],r['at']))
  r=g.evaluate(WALK,[[-55,226.9],[-53.5,213.5],[-58.5,209],[-67,196.2],[-80,180]]);ok('and up again',r['i']==r['n'],(r['i'],r['at']))
  r=g.evaluate(WALK,[[-46.1,238],[-40.2,234.2],[-30,216]]);ok('up the long steps to the plaza',r['i']==r['n'],(r['i'],r['at']))
  h=g.evaluate("[[-72,224],[-78,229],[-83,233]].map(q=>__g.height(...q))");ok('the courtyard above the wall is level',all(abs(v-33.35)<.6 for v in h),h)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
