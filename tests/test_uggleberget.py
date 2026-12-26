"""Uggleberget by number 12 and Berguven 34: the foot and cycle path is level with the street, free from trees, and a car gets from the street to the parking bays. Exits with 1 if a check fails."""
import re,json,harness,sys
from playwright.sync_api import sync_playwright
CYC='[[-106,343,36.2],[-100.2,346.9,36.5],[-94.6,349,36.72],[-89.1,351.5,36.92],[-83.6,354.1,37.15],[-77.8,355.9,37.4],[-71.9,357.5,37.65],[-66.2,359,37.92],[-59.1,360.5,38.25],[-53.2,361.7,38.55],[-47.3,362.95,38.85],[-41.5,364.1,39.2],[-35.4,365.4,39.5],[-29.3,366.7,39.8],[-23.3,367.8,40.05],[-17.3,368.7,40.3],[-11.4,369.7,40.6],[-4,370.8,40.9],[2.1,371.4,41.2],[8.2,371.9,41.5],[14,372.4,41.8],[20.2,372.9,42],[26,373.6,42.3],[32.2,374.4,42.6],[37.1,375.3,42.85],[41.5,376.6,43],[45.6,378.7,43.25]]'
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')")
  r=g.evaluate("[[-35.4,365.4],[-23.3,367.8],[-11.4,369.7],[-4,370.8],[2.1,371.4],[14,372.4],[26,373.6],[37.1,375.3]].map(([x,z])=>[__g.gy(x,z+1),__g.gy(x+.25,z-1),__g.gy(x+.6,z-4.4)])");ok('the path is level with the street',all(max(q)-min(q)<.22 for q in r),r)
  r=g.evaluate("()=>{const C=CYC,o=[];for(let i=1;i<C.length;i++){const[a,b]=C[i-1],[c,d]=C[i],l=Math.hypot(c-a,d-b),nx=(d-b)/l,nz=-(c-a)/l;for(let s=0;s<l;s+=.5){const x=a+(c-a)*s/l,z=b+(d-b)*s/l,y0=__g.gy(x+nx*.8,z+nz*.8);let m=0;for(let w=.8;w<=5;w+=.2)m=Math.max(m,Math.abs(__g.gy(x+nx*w,z+nz*w)-y0));o.push([+x.toFixed(1),+m.toFixed(3)])}}return o.filter(q=>q[1]>.08&&q[0]>-105)}".replace('CYC',CYC,1));ok('the ground is flat under the whole width of the path',not r,r)
  D='''(P)=>{const g=__g,c=g.c;const[a,b]=P;g.place({x:a[0],z:a[1],dx:(b[0]-a[0])/Math.hypot(b[0]-a[0],b[1]-a[1]),dz:(b[1]-a[1])/Math.hypot(b[0]-a[0],b[1]-a[1])},0);g.K.KeyW=1;let m=1e9;for(let i=0;i<420;i++){const d=Math.hypot(c.x-b[0],c.z-b[1]);m=Math.min(m,d);if(d<1)break;const v=Math.hypot(c.vx,c.vz);g.K.KeyW=v<5?1:0;g.sim(1/60)}g.K.KeyW=0;return[m,c.x,c.z]}'''
  for n,q in(('a car drives in from the street',[[10,374.2],[9.2,386.5]]),('and out again',[[9.2,386.5],[10,374.2]]),('up the drive past the house',[[4.6,386.5],[-7,388.4]]),('along the cycle path without hitting a tree',[[8,369.2],[-9,367.6]])):
    r=g.evaluate(D,q);ok(n,r[0]<1.2,r)
  r=g.evaluate("()=>{const o=[];const L=[[-104,346],[-97,350.8],[-91,353.5],[-85,356.4],[-76,359.3],[-64,362.6],[-52,364.4],[-40,367.4]];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],l=Math.hypot(c-a,d-b);for(const w of[-1.8,0,1.8])for(let s=0;s<l;s+=.5)o.push([a+(c-a)*s/l-(d-b)/l*w,b+(d-b)*s/l+(c-a)/l*w,w])}return o.map(([x,z,w])=>[x,z,w,__g.gy(x,z)])}")
  j=max((abs(a[3]-c[3]) for a,c in zip(r,r[1:]) if a[2]==c[2] and abs(a[0]-c[0])<.6),default=9);ok('no hump on the road by the steps',j<.06,j)
  h=g.evaluate("[5.6,7,9,11,12.8].map(x=>__g.gy(x,392))");ok('level floor in front of the garage door',max(h)-min(h)<.02,h)
  r=g.evaluate("()=>{const L=[[-108,362.2],[-102.55,360.1],[-98.35,358.45],[-96.96,357.9],[-93.6,356.6],[-91.5,355.8],[-90,354.5]],o=[];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i];for(let t=0;t<1;t+=.1)o.push(__g.height(a+(c-a)*t,b+(d-b)*t))}return o}");ok('the steps lead down to the street',max(abs(a-c) for a,c in zip(r,r[1:]))<.42,r);r=g.evaluate("()=>{const m=[];for(let x=-106;x<-86;x+=.5){const z=354.45+(x+95)*.53-.6;m.push(Math.abs(__g.height(x,z)-__g.gy(x,z)))}return Math.max(...m)}");ok('nothing of the steps stands on the path',r<.05,r)
  # the lower part, from the side street to the roundabout
  LOW=json.loads(re.search(r'const CYW=(\[\[.*?\]\]);',open(harness.ROOT+'/js/game.js').read()).group(1))
  r=g.evaluate("(C)=>{const o=[];for(let i=1;i<C.length-2;i++){const[a,b]=C[i-1],[c,d]=C[i],l=Math.hypot(c-a,d-b),nx=(d-b)/l,nz=-(c-a)/l;for(let s=0;s<l;s+=.5){const x=a+(c-a)*s/l,z=b+(d-b)*s/l,y0=__g.gy(x+nx*.5,z+nz*.5);let m=0;for(let w=.5;w<=4.9;w+=.2)m=Math.max(m,Math.abs(__g.gy(x+nx*w,z+nz*w)-y0));o.push([+x.toFixed(1),+m.toFixed(3)])}}return o.filter(q=>q[1]>.08)}",LOW);ok('the lower path is flat over its whole width',not r,r)
  mid=lambda x:next(((a[0]+(b[0]-a[0])*t+(b[1]-a[1])/l*2.6,a[1]+(b[1]-a[1])*t-(b[0]-a[0])/l*2.6) for a,b in zip(LOW,LOW[1:]) if a[0]<=x<=b[0] for l in [((b[0]-a[0])**2+(b[1]-a[1])**2)**.5] for t in [(x-a[0])/(b[0]-a[0])]))
  for x0,x1 in((-122,-135),(-135,-150),(-152,-166),(-166,-176)):
    r=g.evaluate(D,[mid(x0),mid(x1)]);ok('nothing stands in the way on the lower path %d'%x0,r[0]<1.6,r)
  r=g.evaluate(D,[[-108.5,335.5],[-114,343]]);ok('a car comes out of the side street over the crossing',r[0]<1.6,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
