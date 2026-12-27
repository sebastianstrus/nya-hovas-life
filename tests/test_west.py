"""Brottkärrsvägen from the roundabout to the bridge of Stora Amundön: no holes or steps in the ground, cars drive on, people walk along the foot path, nobody leaves the map or walks into the sea. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
SET='''async()=>{const d=await(await fetch('./assets/west.json')).json(),L=[];for(let i=0;i<d.line.length;i+=2)L.push([d.line[i]/20,d.line[i+1]/20]);window.__L=L;window.__at=(i,o)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[L[i][0]+(b[1]-a[1])/l*o,L[i][1]-(b[0]-a[0])/l*o]};const o=[];let v=6.3;for(const q of d.off){v=q??v;o.push(v)}window.__off=o;return L.length}'''
STEP='''()=>{const g=__g;let m=[0,0],nan=0;for(const o of[-2,2]){let q=null;for(let i=4;i<__L.length-14;i++){const y=g.gy(...__at(i,o));if(!isFinite(y))nan++;if(q!==null&&Math.abs(y-q)>m[0])m=[Math.abs(y-q),i,o];q=y}}return{m,nan}}'''
DRIVE='''()=>{const g=__g,c=g.c,B=[];for(let s=6;s<__L.length-60;s+=48){const a=__at(s,2),b=__at(s+1,2),l=Math.hypot(b[0]-a[0],b[1]-a[1]);let moved=0;g.place({x:a[0],z:a[1],dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l},0);g.K.KeyW=1;for(let i=0;i<100;i++)g.sim(1/60);g.K.KeyW=0;moved=Math.hypot(c.x-a[0],c.z-a[1]);if(moved<3)B.push([s,moved,c.x,c.z])}return B}'''
WALK='''()=>{const g=__g,W=g.W,me=W.me,B=[];for(let s=20;s<__L.length-70;s+=70){let[x,z]=__at(s,__off[s]);me.x=x;me.z=z;me.y=g.height(x,z);me.air=0;g.K.KeyW=1;let t=s+4;const e=s+44;for(let n=0;n<60*70&&t<e;n++){const[a,b]=__at(t,__off[t]);W.yaw=Math.atan2(a-me.x,b-me.z);g.sim(1/60);if(Math.hypot(a-me.x,b-me.z)<1.4)t+=4}if(t<e)B.push([s,t,me.x,me.z])}g.K.KeyW=0;g.sim(.03);return B}'''
AWAY='''()=>{const g=__g,W=g.W,me=W.me,B=[];for(const s of[60,300,600,900])for(const k of[-1,1]){const[x,z]=__at(s,k*12);me.x=x;me.z=z;me.y=g.height(x,z);const[a,b]=__at(s,k*2000);W.yaw=Math.atan2(a-x,b-z);g.K.KeyW=1;for(let n=0;n<60*50;n++)g.sim(1/60);g.K.KeyW=0;if(!isFinite(me.y)||me.y<-1.5)B.push([s,k,me.x,me.y,me.z])}return B}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=120000);g.wait_for_timeout(300);g.evaluate("__g.begin('free')");n=g.evaluate(SET)
  r=g.evaluate(STEP);ok('the street has no holes or steps',r['nan']==0 and r['m'][0]<.5,r)
  r=g.evaluate(DRIVE);ok('a car drives everywhere along the street',len(r)<2,r)
  g.evaluate("__g.begin('free')");g.evaluate("()=>{const W=__g.W;if(!W.on)document.querySelector('#foot').click();for(let i=0;i<5;i++)__g.sim(.03)}")
  ok('on foot',g.evaluate('__g.W.on'));r=g.evaluate(WALK);ok('people walk along the foot path',not r,r)
  r=g.evaluate(AWAY);ok('nobody falls out of the map',not r,r)
  r=g.evaluate('''()=>{const g=__g,T=g.TF.cars.filter(t=>t.path.turn);g.begin('free');const t=T[0];t.s=t.path.turn-330;t.cv=0;t.stop=0;const o={n:T.length,west:1e9,line0:t.line,stop:0,min:1e9};for(let i=0;i<60*110;i++){g.sim(1/60);if(i===30)o.line0=t.line;if(t.stop>0&&Math.hypot(t.x+1866,t.z-438.6)<8)o.stop=1;o.west=Math.min(o.west,t.x)}o.line=t.line;o.x=t.x;o.z=t.z;o.s=t.s-t.path.turn;return o}''')
  ok('bus 82 goes round the island at Lillövägen, stops there and turns back',r['n']==2 and r['west']<-1905 and r['stop']==1 and r['line0']==0 and r['line']==1 and r['s']>20,r)
  RAM='''([x,z,h,v,w])=>{const g=__g,c=g.c,n=g.BR.broken();g.place({x:x-Math.sin(h)*9,z:z-Math.cos(h)*9,dx:Math.sin(h),dz:Math.cos(h)},0);c.vx=Math.sin(h)*v;c.vz=Math.cos(h)*v;g.K.KeyW=1;for(let i=0;i<w;i++)g.sim(1/60);g.K.KeyW=0;return{n:g.BR.broken()-n,past:(c.x-x)*Math.sin(h)+(c.z-z)*Math.cos(h)}}'''
  near="(k,x,z)=>{const e=__g.BR.items.filter(e=>e.kind.startsWith(k)&&!e.hit&&Math.hypot(e.c[0]-x,e.c[2]-z)<60).sort((a,b)=>Math.hypot(a.c[0]-x,a.c[2]-z)-Math.hypot(b.c[0]-x,b.c[2]-z))[0];return e&&[e.c[0],e.c[2]]}"
  for what,k,x,z,h in(('the sign at Lillövägen','signnL',-1802,450,3.7),('bushes in the car park','hedge',-1872,492,0),('a boat stand','stand',-1845,419,1.2),('the sign at the crossing','signyield',-1259,150,1.4),('a bench','bench',-1360,166,1.2),('a railing','rail194',-1430,170,1.2),('a bin','wheelie',-1530,240,1.5),('a letter box','letter',-1530,240,.7)):
    q=g.evaluate(f"([k,x,z])=>({near})(k,x,z)",[k,x,z]);r=q and g.evaluate(RAM,[q[0],q[1],h,14,70]);ok(what+' can be knocked down',bool(r) and r['n']>0 and r['past']>1,(q,r))
  # nothing big can simply be driven through: from every side the car is stopped or something gives way
  THRU='''([X,Z])=>{const g=__g,c=g.c,o=[];for(let k=0;k<8;k++){const h=k*.785;g.BR.reset();g.place({x:X-Math.sin(h)*11,z:Z-Math.cos(h)*11,dx:Math.sin(h),dz:Math.cos(h)},0);c.vx=Math.sin(h)*9;c.vz=Math.cos(h)*9;const n=g.BR.broken();g.K.KeyW=1;let inn=0;for(let i=0;i<110;i++){g.sim(1/60);if(Math.hypot(c.x-X,c.z-Z)<1)inn=1}g.K.KeyW=0;if(inn&&g.BR.broken()==n)o.push(k)}g.BR.reset();return o}'''
  for n,x,z in(('the shelter with slats',-574.1,164.9),('the grey wall',-1562,312.2),('the racks at the marina',-1883,408),('the masts',-1929.8,396.3),('the blue container',-1420.5,134),('the wall by the tennis road',-1384,119.5)):
    r=g.evaluate(THRU,[x,z]);ok('one cannot simply drive through '+n,not r,r)
  r=g.evaluate('''()=>{const g=__g,c=g.c,o=[];g.place({x:-1930,z:762,dx:-.6,dz:.8},0);g.K.KeyW=1;let d=0;for(let i=0;i<900;i++){g.sim(1/60);const y=.16-g.gy(c.x,c.z);d=Math.max(d,y);if(d>.2&&y<-.1)break}g.K.KeyW=0;return[c.x,c.z,d,.16-g.gy(c.x,c.z)]}''')
  ok('one can drive through the shallow water to the island',.15<r[2]<.6 and r[3]<0 and r[1]>785,r)
  r=g.evaluate('''()=>{const g=__g,c=g.c,L=g.BR.items.filter(e=>e.local);let n=0,m=0;for(let i=5;i<L.length;i+=Math.floor(L.length/25)){const e=L[i];if(e.hit)continue;m++;g.place({x:e.c[0],z:e.c[2]-1.2,dx:0,dz:1},0);c.y=c.gy=e.c[1]-e.half[1];c.vz=9;for(let k=0;k<40;k++)g.sim(1/60);n+=e.hit?1:0}g.BR.reset();return[L.length,m,n,g.BR.items.length]}''')
  ok('bushes everywhere give way',r[0]>200 and r[2]>=r[1]*.8 and r[3]<20000,r)
  r=g.evaluate('''()=>{const g=__g,c=g.c,e=g.BR.items.find(e=>e.kind=='block'&&!e.hit),o=[];for(let n=0;n<3;n++){const x=e.col.x,z=e.col.z;g.place({x,z:z+7,dx:0,dz:-1},0);c.vx=0;c.vz=-7;g.K.KeyW=1;for(let i=0;i<70;i++)g.sim(1/60);g.K.KeyW=0;g.place({x:x+25,z:z+30,dx:0,dz:1},0);for(let i=0;i<1000;i++)g.sim(1/60);o.push(Math.hypot(e.col.x-x,e.col.z-z),e.rest)}const y=e.b.p.y-g.height(e.b.p.x,e.b.p.z);g.BR.reset();return[o,y,Math.hypot(e.col.x-e.home[0],e.col.z-e.home[1])]}''')
  ok('a concrete block can be pushed again and again',all(v>.3 for v in r[0]) and .1<r[1]<.9 and r[2]==0,r)
  r=g.evaluate('''()=>{const g=__g,c=g.c,B=[];const cor=(x,z,h,w,l)=>[[-w,-l],[w,-l],[w,l],[-w,l]].map(([i,j])=>[x+Math.cos(h)*i+Math.sin(h)*j,z-Math.sin(h)*i+Math.cos(h)*j]),inn=(P,x,z,h,w,l)=>Math.max(...P.map(([a,b])=>{const u=a-x,v=b-z;return Math.min(w-Math.abs(u*Math.cos(h)-v*Math.sin(h)),l-Math.abs(u*Math.sin(h)+v*Math.cos(h)))}));
    const L=g.LOT.filter(p=>p.home[0]<-1840);for(const p of L)for(let k=0;k<8;k++){const a=k*.785+.3,off=(k%3-1)*1.3;g.lotSet(p,...p.home);const x=p.x-Math.sin(a)*8+Math.cos(a)*off,z=p.z-Math.cos(a)*8-Math.sin(a)*off;g.place({x,z,dx:Math.sin(a),dz:Math.cos(a)},0);c.vx=Math.sin(a)*(3+k);c.vz=Math.cos(a)*(3+k);g.K.KeyW=1;for(let i=0;i<150;i++){g.sim(1/60);const d=Math.max(inn(cor(c.x,c.z,c.h,.9,2.15),p.x,p.z,p.h,p.hw,p.hl),inn(cor(p.x,p.z,p.h,p.hw,p.hl),c.x,c.z,c.h,.9,2.15));if(i>20&&d>.22){B.push([L.indexOf(p),k,i,+d.toFixed(2)]);break}}g.K.KeyW=0}for(const p of L)g.lotSet(p,...p.home);return[L.length,B]}''')
  ok('cars never drive into each other',r[0]>8 and not r[1],r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
