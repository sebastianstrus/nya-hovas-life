# the stream by ICA answers to whoever goes through it: my car, my feet, a friend's car
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':1000,'height':600});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page()
  err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and err.append(m.text[:300]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=120000)
  ev=lambda js:g.evaluate('()=>{const g=__g,c=g.c,D=g.WADE,S=n=>{for(let i=0;i<n;i++)g.sim(1/60)},P=(x,z,V)=>{Object.assign(c,{x,z,h:Math.atan2(-13,7),vx:0,vz:0,vy:0,air:0});c.y=c.gy=g.height(x,z,40);c.vx=Math.sin(c.h)*V;c.vz=Math.cos(c.h)*V};%s}'%js)
  r=ev("g.begin('drive');P(-78.5,246,9);S(30);g.render();return [D.car,D.n,D.flying,D.foaming]");chk('a car makes spray, waves and foam',r[0]>.3 and r[1]>8 and r[2] and r[3],r)
  r=ev("P(-78.5,246,0);S(300);const a=[D.car,D.n,D.flying,D.foaming];return a");chk('a car standing still only makes a few rings',r[0]>.3 and 0<r[1]<12 and not r[2] and not r[3],r)
  r=ev("P(-78.5,246,9);S(10);P(-40,300,0);S(300);return [D.car,D.n,D.flying,D.foaming]");chk('on dry land it all ends',r==[0,0,False,False],r)
  r=ev("g.W.mode?0:0;g.begin('walk');const m=g.W.me;m.x=-72;m.z=239.5;m.y=g.height(m.x,m.z,28);m.h=g.W.yaw=Math.atan2(-6.5,7);g.W.snap();g.K.KeyW=1;g.K.ShiftLeft=1;S(60);g.K.KeyW=g.K.ShiftLeft=0;g.render();return [D.depth,D.n,D.flying,D.foaming]");chk('running splashes',r[0]>.3 and r[1]>5 and r[2] and r[3],r)
  r=ev("const m=g.W.me,q={m:'d',x:-91.5,z:253,y:g.height(-91.5,253,28),h:-1,v:8,n:'t'};S(300);m.x=-60;m.z=262;m.y=g.height(m.x,m.z);g.W.snap();S(200);const n0=D.n,P0=g.W.P.pals;P0.set('t',q);let n=0,f=0;for(let i=0;i<40;i++){D.step(1/60);n=Math.max(n,D.n);f|=D.foaming&&D.flying}P0.delete('t');return [n0,n,!!f]");chk("a friend's car is seen splashing",r[1]>r[0]+5 and r[2],r)
  chk('no errors',not err,err[:3]);print(len(bad),'failed');b.close();sys.exit(bool(bad))
