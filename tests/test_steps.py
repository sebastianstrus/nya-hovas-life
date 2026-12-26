"""The car park below Krogabacksvagen: level tarmac, a wall and a railing nobody drives through, steps that people climb and cars do not. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
LIB='''()=>{const g=__g;window.G=(u,o)=>[-31.3-.737*u-.676*o,282.3+.676*u-.737*o];window.U=(x,z)=>{const a=x+31.3,b=z-282.3;return[-.737*a+.676*b,-.676*a-.737*b]};
window.drive=(u,o,du,dO,v)=>{const[x,z]=G(u,o),[a,b]=G(u+du,o+dO),l=Math.hypot(a-x,b-z),c=g.c;g.place({x,z,dx:(a-x)/l,dz:(b-z)/l},0);c.vx=(a-x)/l*v;c.vz=(b-z)/l*v;let m=[-99,99,-99];for(let i=0;i<240;i++){g.sim(1/60);const q=U(c.x,c.z);m=[Math.max(m[0],q[0]),Math.min(m[1],q[1]),Math.max(m[2],c.y)]}return m};
window.walk=(u,o,du,dO,s)=>{const W=g.W,me=W.me,[x,z]=G(u,o),[a,b]=G(u+du,o+dO);me.x=x;me.z=z;me.y=g.gy(x,z);W.yaw=Math.atan2(a-x,b-z);const R=[];g.K.KeyW=1;for(let i=0;i<s*60;i++){g.sim(1/60);const q=U(me.x,me.z);if(i%20===0)R.push([...q,me.y])}g.K.KeyW=0;g.sim(.03);return R}}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')");g.evaluate(LIB)
  h=g.evaluate("[[10,6],[25,8],[40,5],[46,11]].map(q=>__g.gy(...G(...q)))");ok('the tarmac is level',all(abs(v-32)<.02 for v in h),h)
  for v in(9,20,30):
    m=g.evaluate("v=>drive(24,10.6,1,0,v)",v);ok(f'the end wall stops a car at {v} m/s',m[0]<47.6,m)
    m=g.evaluate("v=>drive(30,17.5,0,-1,v)",v);ok(f'the railing stops a car at {v} m/s',m[1]>12,m)
    m=g.evaluate("v=>drive(34,1.3,1,0,v)",v);ok(f'no car on the steps at {v} m/s',m[2]<32.6,m)
  g.evaluate("()=>{const W=__g.W;if(!W.on)document.querySelector('#foot').click();for(let i=0;i<5;i++)__g.sim(.03)}");ok('on foot',g.evaluate('__g.W.on'))
  r=g.evaluate("walk(41,.75,1,0,9)");ok('people walk up the steps',r[-1][2]>34.6 and r[-1][0]>50,r[-1]);ok('without jumps',all(abs(a[2]-c[2])<.75 for a,c in zip(r,r[1:])),r)
  r=g.evaluate("walk(52,.75,-1,0,9)");ok('and down again',r[-1][2]<32.1 and r[-1][0]<42.5,r[-1])
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
