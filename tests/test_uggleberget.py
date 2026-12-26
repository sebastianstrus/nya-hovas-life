"""Uggleberget by number 12 and Berguven 34: the foot and cycle path is level with the street, free from trees, and a car gets from the street to the parking bays. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')")
  r=g.evaluate("[[-35.4,365.4],[-23.3,367.8],[-11.4,369.7],[-4,370.8],[2.1,371.4],[14,372.4],[26,373.6],[37.1,375.3]].map(([x,z])=>[__g.gy(x,z+1),__g.gy(x+.25,z-1),__g.gy(x+.6,z-4.4)])");ok('the path is level with the street',all(max(q)-min(q)<.22 for q in r),r)
  D='''(P)=>{const g=__g,c=g.c;const[a,b]=P;g.place({x:a[0],z:a[1],dx:(b[0]-a[0])/Math.hypot(b[0]-a[0],b[1]-a[1]),dz:(b[1]-a[1])/Math.hypot(b[0]-a[0],b[1]-a[1])},0);g.K.KeyW=1;let m=1e9;for(let i=0;i<420;i++){const d=Math.hypot(c.x-b[0],c.z-b[1]);m=Math.min(m,d);if(d<1)break;const v=Math.hypot(c.vx,c.vz);g.K.KeyW=v<5?1:0;g.sim(1/60)}g.K.KeyW=0;return[m,c.x,c.z]}'''
  for n,q in(('a car drives in from the street',[[10,374.2],[9.2,386.5]]),('and out again',[[9.2,386.5],[10,374.2]]),('up the drive past the house',[[4.6,386.5],[-7,388.4]]),('along the cycle path without hitting a tree',[[8,369.2],[-9,367.6]])):
    r=g.evaluate(D,q);ok(n,r[0]<1.2,r)
  r=g.evaluate("()=>{const o=[];const L=[[-104,346],[-97,350.8],[-91,353.5],[-85,356.4],[-76,359.3],[-64,362.6],[-52,364.4],[-40,367.4]];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],l=Math.hypot(c-a,d-b);for(const w of[-1.8,0,1.8])for(let s=0;s<l;s+=.5)o.push([a+(c-a)*s/l-(d-b)/l*w,b+(d-b)*s/l+(c-a)/l*w,w])}return o.map(([x,z,w])=>[x,z,w,__g.gy(x,z)])}")
  j=max((abs(a[3]-c[3]) for a,c in zip(r,r[1:]) if a[2]==c[2] and abs(a[0]-c[0])<.6),default=9);ok('no hump on the road by the steps',j<.06,j)
  h=g.evaluate("[5.6,7,9,11,12.8].map(x=>__g.gy(x,392))");ok('level floor in front of the garage door',max(h)-min(h)<.02,h)
  r=g.evaluate("()=>{const L=[[-99.8,360],[-96.8,359.3],[-93.6,358.6],[-89.6,356.5],[-88.6,355.6]],o=[];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i];for(let t=0;t<1;t+=.1)o.push(__g.height(a+(c-a)*t,b+(d-b)*t))}return o}");ok('the steps lead down to the street',max(abs(a-c) for a,c in zip(r,r[1:]))<.42,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
