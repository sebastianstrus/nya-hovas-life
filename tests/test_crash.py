"""Cars of two players really collide, posts at the school stop a car, and the way south of Berguven can be walked and driven. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
FAKE='''window.__still=1;window.__pals=1;window.claude={use:async()=>({onConnection:f=>setTimeout(()=>f(true),5),onPeers:f=>{window.push=l=>f({peers:[{sameTab:true,peer:'zz',presence:{}},...l]});setTimeout(()=>push([]),5)},presence:async()=>{}})}'''
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i)
  if not v:bad.append(n)
PRE='''()=>{const g=__g;g.begin('free');g.sent=[];const A=g.W.P.act;g.W.P.act=o=>{g.sent.push(o);A(o)};let q=1;
window.pal=(x,z,h,v,a=[],m='d',park)=>push([{peer:'p1',kind:'viewer',presence:{g:1,u:9e9,n:'Alva',l:'0.0.1.0.1.0.2.2.0.6.9.0.0.1.5.0',m,s:[x,g.gy(x,z),z,h,v,0,0,0],k:['',0],f:0,a,b:null,t:null,...(park?{v:park}:{})}}]);
window.put=(x,z,h,v)=>{g.place({x,z,dx:Math.sin(h),dz:Math.cos(h)},-999);g.c.vx=Math.sin(h)*v;g.c.vz=Math.cos(h)*v};
window.keys=o=>{for(const k in g.K)delete g.K[k];Object.assign(g.K,o)};
window.far=()=>{for(const t of g.traffic){t.x=600;t.z=-500;t.y=-90}}}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':500,'height':400});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE)
  g=x.new_page();g.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(300)
  g.evaluate(PRE)
  # head on: I do 20 m/s, the other one stands still
  R=g.evaluate('''()=>{const g=__g,a=g.SO.lines.bill,i=45,[x,z]=a.p[i],[dx,dz]=a.d[i],h=Math.atan2(dx,dz);const X=x+dx*14,Z=z+dz*14;g.sent.length=0;put(x,z,h,20);pal(X,Z,h,0);let m=9;put(x,z,h,20);for(let k=0;k<60;k++){pal(X,Z,h,0);g.sim(1/60);far();const o=g.W.P.autos()[0];if(o)m=Math.min(m,Math.hypot(g.c.x-o.x,g.c.z-o.z))}
   return{m,v:(g.c.vx*dx+g.c.vz*dz),s:g.sent.filter(o=>o.k=='ram'),n:g.W.P.pals.size}}''')
  ok('I do not drive through the other car',R['m']>4,R);ok('the other player is told once',len(R['s'])==1 and R['s'][0]['to']=='p1' and 8<(R['s'][0]['x']**2+R['s'][0]['z']**2)**.5<18);ok('I lose speed',R['v']<14)
  R=g.evaluate('''()=>{const g=__g,a=g.SO.lines.bill,i=60,[x,z]=a.p[i],[dx,dz]=a.d[i],h=Math.atan2(dx,dz),X=x-dx*4.6,Z=z-dz*4.6;put(x,z,h,0);for(let k=0;k<140;k++){pal(X-dx*3,Z-dz*3,h,0);g.sim(1/60);far()}put(x,z,h,0);const id=g.W.P.id();pal(X-dx*3,Z-dz*3,h,0,[{i:5e6,k:'ram',to:id,x:dx*9,z:dz*9,w:.4,v:18}]);const v0=g.c.vx*dx+g.c.vz*dz,w=g.c.yr;pal(X-dx*3,Z-dz*3,h,0,[{i:5e6+1,k:'ram',to:id,x:dx*9,z:dz*9,w:.4,v:18}]);const v1=g.c.vx*dx+g.c.vz*dz;pal(X,Z,h,0,[{i:5e6+2,k:'ram',to:id,x:'a',z:1e9,w:NaN,v:1}]);return{v0,v1,w,v2:g.c.vx}}''')
  ok('a push from behind moves me',8<R['v0']<10,R);ok('the same crash does not count twice',abs(R['v1']-R['v0'])<.01);ok('nonsense is ignored',abs(R['v2'])<50)
  R=g.evaluate('''()=>{const g=__g,a=g.SO.lines.bill,i=80,[x,z]=a.p[i],[dx,dz]=a.d[i],h=Math.atan2(dx,dz),X=x+dx*12,Z=z+dz*12;let m=9,mv=0;for(let k=0;k<200;k++){if(k<100)put(x,z,h,15);pal(600,0,0,0,[],'w',[X,Z,h+1.57]);g.sim(1/60);far();const o=g.W.P.autos()[0];if(k>100&&o){m=Math.min(m,Math.hypot(g.c.x-o.x,g.c.z-o.z));mv=Math.max(mv,Math.hypot(o.x-X,o.z-Z))}}return[m,mv]}''')
  ok('a parked car of another player is pushed, not driven through',R[0]>1.6 and R[1]>.6,R)
  r=g.evaluate('''()=>{const g=__g,P=g.W.P,h=g.c.h,X=g.c.x+Math.sin(h)*7,Z=g.c.z+Math.cos(h)*7;let shown=0,near=9;g.c.vx=Math.sin(h)*7;g.c.vz=Math.cos(h)*7;for(let i=0;i<90;i++){pal(X,Z,h,0,[],'w',[X,Z,h]);g.sim(1/60);const p=[...P.pals.values()][0];near=Math.min(near,Math.hypot(g.c.x-X,g.c.z-Z));if(p.hid)shown++}return[shown,near]}''');ok('and it does not vanish when I hit it',r[0]==0 and r[1]<4.8,r)
  R=g.evaluate('''()=>{const g=__g,out=[];push([]);const P=[];for(const l of g.hash.values())for(const e of l)if(e.pole&&e.x>-52&&e.x<-16&&e.z>-24&&e.z<9&&!P.includes(e))P.push(e);let m=9,n=0;for(const e of P){for(const a of[0,1.57,3.14,4.71]){const x=e.x-Math.sin(a)*5,z=e.z-Math.cos(a)*5;put(x,z,a,9);g.c.y=g.c.gy=g.height(x,z,42.5);if(g.c.y<40||g.cell(x,z)&128)continue;n++;for(let k=0;k<70;k++){g.sim(1/60);if(g.c.y<e.top){const s=Math.sin(g.c.h),c=Math.cos(g.c.h),dx=e.x-g.c.x,dz=e.z-g.c.z,u=dx*s+dz*c,v=dx*c-dz*s;if(Math.abs(u)<1.9)m=Math.min(m,Math.abs(v))}}}}return{posts:P.length,n,m}}''')
  ok('posts in the school yard stop the car',R['posts']>15 and R['n']>20 and R['m']>.6,R)
  R=g.evaluate('''()=>{const g=__g,L=g.BR.items.filter(e=>e.kind==='alleBollard'),o=[];for(const v of[2.5,12]){let hit=0,m=9;for(const e of L){g.BR.reset();const x=e.c[0]+Math.sin(e.yaw)*4.2,z=e.c[2]+Math.cos(e.yaw)*4.2;put(x,z,e.yaw+Math.PI,v);far();for(let k=0;k<90;k++){g.sim(1/60);if(!e.hit)m=Math.min(m,Math.hypot(g.c.x-e.c[0],g.c.z-e.c[2]))}hit+=!!e.hit}o.push([hit,m])}g.BR.reset();return[L.length,...o]}''')
  ok('the posts along Systembolaget stop a slow car, and a fast one knocks them down',R[0]>15 and R[1][0]==0 and R[1][1]>1.8 and R[2][0]>=R[0]-4,R)
  # on foot from Berguven to the crossing and over the street, then by car along Billdalsvägen
  R=g.evaluate('''()=>{const g=__g,L=g.SO.lines.ugg,W=g.W;put(L.p[2][0],L.p[2][1],3,0);for(let i=0;i<20;i++)g.sim(.02);W.toggle();for(let i=0;i<10;i++)g.sim(.02);const T=[...L.p.slice(4),[-184.5,733.3],[-189,734]],me=W.me;me.x=L.p[2][0];me.z=L.p[2][1];me.y=g.height(me.x,me.z);let t=0,stuck=null,dy=0;for(const[x,z]of T){let k=0;while(Math.hypot(me.x-x,me.z-z)>1.2&&k++<200){far();keys({KeyW:1,ShiftLeft:1});W.yaw=Math.atan2(x-me.x,z-me.z);me.h=W.yaw;const y=me.y;g.sim(1/30);dy=Math.max(dy,Math.abs(me.y-y));t++}if(k>=200){stuck=[me.x,me.z,x,z];break}}keys({});return{stuck,dy,x:me.x,z:me.z,t:t/30}}''')
  ok('the path can be walked to the end and across the street',not R['stuck'] and R['dy']<.4,R)
  R=g.evaluate('''()=>{const g=__g;for(let i=0;i<4&&g.W.on;i++){g.W.toggle();g.sim(.02)}const L=g.SO.lines.bill,out=[];for(const way of[1,-1]){const P=L.p.map(([x,z],i)=>[x-L.d[i][1]*1.95*way*(Math.abs(i-g.SO.sx)<9?1.5:1),z+L.d[i][0]*1.95*way*(Math.abs(i-g.SO.sx)<9?1.5:1)]).filter(q=>q[1]<800);if(way<0)P.reverse();const h=Math.atan2(P[3][0]-P[0][0],P[3][1]-P[0][1]);put(P[0][0],P[0][1],h,0);let n=0,air=0,k=3;while(k<P.length-2&&n++<4000){const c=g.c;while(k<P.length-2&&Math.hypot(P[k][0]-c.x,P[k][1]-c.z)<9)k++;let a=Math.atan2(P[k][0]-c.x,P[k][1]-c.z)-c.h;a=Math.atan2(Math.sin(a),Math.cos(a));keys({ArrowUp:Math.hypot(c.vx,c.vz)<16?1:0,ArrowLeft:a>.03?1:0,ArrowRight:a<-.03?1:0});g.sim(1/60);far();air=Math.max(air,c.y-g.gy(c.x,c.z))}out.push([k,P.length,n,air,g.c.z])}keys({});return out}''')
  ok('Billdalsvägen can be driven both ways',all(r[0]>=r[1]-2 and r[3]<.6 for r in R),R)
  R=g.evaluate('''()=>{const g=__g,c=g.c,o=[];for(const[x,z,h]of[[-172,1700,-1.57],[-280,600,-1.57],[-50,780,1.57],[-60,640,1.57],[-20,545,-2]]){put(x,z,h,20);keys({ArrowUp:1});for(let i=0;i<900;i++){g.sim(1/60)}o.push([Math.round(c.x),Math.round(c.z),g.OU.inside(c.x,c.z)&&Math.abs(c.y-g.height(c.x,c.z,c.y+1))<1.5])}keys({});return o}''')
  ok('past the old edges the land goes on, and nobody falls out of it',all(r[2] for r in R),R)
  # the low stone walls: no part of the body goes into them, whichever way one steers
  R=g.evaluate('''()=>{const g=__g,c=g.c,E=[...new Set([...g.hash.values()].flat())].filter(e=>e.box&&Math.hypot(e.a+50,e.b-368)<12),o=[];const pen=()=>{let m=0;const s=Math.sin(c.h),k=Math.cos(c.h);for(const e of E)for(let t=0;t<=1;t+=.1){const x=e.a+(e.c-e.a)*t-c.x,z=e.b+(e.d-e.b)*t-c.z;m=Math.max(m,Math.min(1.12-Math.abs(x*k-z*s),2.17-Math.abs(x*s+z*k-.13)))}return m};for(const e of E.filter((_,i)=>i%5===0))for(const w of[1,-1])for(const turn of[-.6,-.15,.15,.6,1.57]){const l=Math.hypot(e.c-e.a,e.d-e.b);if(l<.5)continue;const nx=(e.d-e.b)/l*w,nz=-(e.c-e.a)/l*w;put(e.a+nx*3.4,e.b+nz*3.4,Math.atan2(-nx,-nz)+1.57-turn,4);far();if(pen()>0)continue;keys({ArrowUp:1});let m=0;for(let i=0;i<70;i++){g.sim(1/60);far();m=Math.max(m,pen())}keys({});o.push(+m.toFixed(3))}return[E.length,o.length,Math.max(...o)]}''')
  ok('no corner of the car goes into the low stone wall',R[0]>15 and R[1]>20 and R[2]<.03,R)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
