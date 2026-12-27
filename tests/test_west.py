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
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
