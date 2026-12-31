"""People on foot stay in the street when I drive, ride, or fly low, keep walking, and a car goes through them without anything happening. Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
PRE='''()=>{const g=window.__g,W=g.W,me=W.me,c=g.c,MO=g.MO,H=g.H,run=n=>{for(let i=0;i<n;i++)g.sim(1/60)},on=()=>W.peds.filter(p=>p.on),near=(o,r)=>on().filter(p=>Math.hypot(p.x-o.x,p.z-o.z)<r).length,drawn=()=>{g.render();return W.gymParts.F.parts.head.drawn.count},car=(x,z,h)=>{Object.assign(c,{x,z,h,y:g.gy(x,z),vx:0,vz:0,vy:0,yr:0})};'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':1000,'height':600});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);E=lambda js:g.evaluate(PRE+js+'}')
  def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+'.jpg'),type='jpeg',quality=85,timeout=120000)
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(600)")
  r=E("const a=on().filter(p=>Math.hypot(p.x-me.x,p.z-me.z)<55).map(p=>[p.i,p.x,p.z]);W.enter();run(30);const B=on(),k=a.filter(q=>B.some(p=>p.i===q[0]&&Math.hypot(p.x-q[1],p.z-q[2])<2)).length;return[W.on,a.length,k]");ok('getting into the car takes nobody away',not r[0] and r[1]>1 and r[2]==r[1],r);E("W.pitch=0;run(30)");shot('fd_car')
  r=E("const a=on().map(p=>[p.i,p.x,p.z]);run(120);return a.map(q=>{const p=W.peds[q[0]];return Math.hypot(p.x-q[1],p.z-q[2])})");ok('they are also drawn',E('return drawn()')>8);ok('and they walk on',sum(q>.8 for q in r)>len(r)/2,[round(q,1) for q in r])
  r=E("const s=[c.x,c.z];W.leave();const n=on().length;run(5);return[W.on,n]");ok('getting out changes nothing either',r[0] and r[1]>5,r)
  r=E("W.enter();W.enter();run(5);const at=s=>{const q=g.race.at(s);return[q.x??q[0],q.z??q[1]]},A=at(300),Q=at(312),R=at(318),h=Math.atan2(R[0]-A[0],R[1]-A[1]);car(A[0],A[1],h);run(3);const o=on()[0];Object.assign(o,{x:Q[0],z:Q[1],y:g.gy(...Q),wait:99,face:0,v:0});const X=Q[0],Z=Q[1];car(A[0],A[1],h);c.vx=Math.sin(h)*12;c.vz=Math.cos(h)*12;let gone=0;let m=9;for(let i=0;i<80;i++){run(1);m=Math.min(m,Math.hypot(c.x-o.x,c.z-o.z));}gone=(c.x-X)*Math.sin(h)+(c.z-Z)*Math.cos(h);return[m,gone,Math.hypot(c.vx,c.vz),Math.hypot(o.x-X,o.z-Z),o.mv??null,o.on]");ok('a car goes through somebody, and nobody is hurt',r[0]<1.5 and r[1]>1 and r[2]>8 and r[3]<.1 and r[4] is None and r[5],r)
  # a long drive along Brottkärrsvägen: there is always somebody about; nobody appears out of nothing in front of the car
  r=E("const T=[],pop=[];let was=new Set(on().map(p=>p.i)),t0=0,mx=0;for(let k=0;k<900;k++){const s=(g.LAP?g.LAP:0),q=g.race.at(200+k*.25);car(q.x??q[0],q.z??q[1],q.a??Math.atan2(q.dx??q[2],q.dz??q[3]));const t=performance.now();g.sim(1/60);const d=performance.now()-t;mx=Math.max(mx,d);t0+=d;if(k%30==0)T.push(near(c,110));const now=new Set();for(const p of on()){now.add(p.i);if(k>60&&!was.has(p.i)){const D=Math.hypot(p.x-c.x,p.z-c.z);if(D<38)pop.push([k,D])}}was=now}return[T,pop,t0/900,mx]");print('    ',r);ok('all along the road there are people',min(r[0][4:])>=3,r[0]);ok('nobody pops up close by',not r[1],r[1])
  r=E("MO.start(0);run(200);const a=near(c,110);MO.stop();run(5);return[a,near(me,110)]");ok('also from the motorbike',r[0]>3 and r[1]>3,r)
  shot('fd_moto')
  r=E("H.start(0);run(20);const S=[];for(const y of[14,200]){for(let i=0;i<150;i++){Object.assign(H,{x:-30,z:180,vx:0,vz:0,vy:0});H.y=g.gy(-30,180)+y;run(1)}S.push(near(H,140))}return[H.on,S]");ok('and from a helicopter',r[0] and r[1][0]>3,r);shot('fd_heli')
  E("H.stop(1);run(3);g.begin('free');const q=W.peds.filter(p=>p.on);const at=s=>{const q=g.race.at(s);return[q.x??q[0],q.z??q[1]]},a=at(330),b=at(338);car(a[0],a[1],Math.atan2(b[0]-a[0],b[1]-a[1]));run(500)");shot('fd_road')
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
