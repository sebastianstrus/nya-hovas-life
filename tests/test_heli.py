"""The helicopters: getting in, taking off, flying, landing on the ground, a roof and the pad, water, trees, walls, getting out, views, map, help; and cars on roofs.
Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':540});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  E=lambda js:g.evaluate("()=>{const g=window.__g,H=g.H,K=g.K,W=g.W,me=W.me,c=g.c,run=n=>{for(let i=0;i<n;i++)g.sim(1/60)},off=()=>{for(const k in K)K[k]=0};%s}"%js)
  E("g.begin('walk');run(5)")
  r=E("Object.assign(me,{x:9.6,z:711,y:48.5,h:-1.6});run(3);const a=[W.find()?.k,g.height(me.x,me.z,me.y+1)];me.x=7;me.z=713;run(2);return [...a,Math.hypot(me.x-7,me.z-713)]")
  ok('offered next to it',r[0]=='heli',r);ok('the pad carries',abs(r[1]-48.5)<.1,r);ok('not walked through',r[2]>1,r)
  r=E("Object.assign(me,{x:9.6,z:711});run(2);W.find().f();const a=[H.on,W.on,H.k];K.Space=1;run(60);const y0=H.y;run(300);off();return [...a,y0,H.y,H.landed]")
  ok('in it',r[0] and not r[1] and r[2]==0,r);ok('the rotor needs time',r[3]<48.8,r);ok('climbs',r[4]>58,r)
  r=E("run(200);const y=H.y;run(300);const a=[H.y-y,Math.hypot(H.vx,H.vz)];K.KeyW=1;run(420);const v=Math.hypot(H.vx,H.vz),G=H.crafts[0].G;G.updateMatrixWorld();const nose=G.localToWorld(new g.T.Vector3(0,0,3)).y,tail=G.localToWorld(new g.T.Vector3(0,0,-3)).y,p=(tail-nose)/6;off();run(480);return [...a,v,p,Math.hypot(H.vx,H.vz)]")
  ok('hovers by itself',abs(r[0])<2 and r[1]<1,r);ok('fast, nose down',45<r[2]<60 and r[3]>.1,r);ok('comes to a stop',r[4]<2,r)
  r=E("H.place(0,120,300,Math.PI);K.KeyW=1;run(200);const h=H.h;K.KeyD=1;run(90);const a=[Math.atan2(Math.sin(H.h-h),Math.cos(H.h-h)),H.rol];off();return a")
  ok('turns right and leans',r[0]<-.4 and r[1]>.2,r)
  r=E("H.place(-31,40,235,.4);K.ShiftLeft=1;run(700);off();const a=[H.landed,H.y,!!H.out];W.toggle();run(3);return [...a,H.on,W.on,me.y,Math.hypot(me.x+31,me.z-235),W.find()?.k]")
  ok('lands on the square',r[0] and abs(r[1]-32)<.3 and not r[2],r);ok('and out',not r[3] and r[4] and abs(r[5]-32)<.3 and r[6]<6,r)
  r=E("Object.assign(me,{x:H.homes[0].x+2.2,z:H.homes[0].z});run(2);W.find().f();const a=[H.on,Math.hypot(H.x+31,H.z-235)];H.reset();return [...a,H.x,H.z]")
  ok('it stayed there',r[0] and r[1]<4,r);ok('back to the pad with R',abs(r[2]-7)<.1 and abs(r[3]-713.4)<.1,r)
  r=E("const b=g.big[61];H.place(b.x,95,b.z,0);H.photo();const t=H.at(b.x,b.z)[0];H.y=t+14;K.ShiftLeft=1;run(1100);off();const a=[t,H.y,H.landed,g.gy(b.x,b.z)];const q=H.door();if(H.landed&&q){H.stop();run(60);return [...a,!H.on,me.y]}return [...a,'no',q]")
  ok('sets down on a roof',r[2] and abs(r[1]-r[0])<1.5 and r[1]>r[3]+3,r);ok('one can stand up there',r[4] is True and r[5]>r[3]+3,r)
  r=E("if(!H.on)H.start(1);H.place(-2150,12,-300,0);K.ShiftLeft=1;run(500);off();const a=[H.y,H.landed];H.stop();return [...a,H.on]")
  ok('stays above water',1<r[0]<3 and not r[1] and r[2],r)
  r=E("const b=g.big[61];H.place(b.x,b.y||(g.gy(b.x,b.z)+6),b.z-70,0);H.vz=52;K.KeyW=1;let c0=0;for(let i=0;i<260;i++){run(1);if(H.out)c0=1}off();const a=[c0];run(200);return [...a,H.x,H.z,!!H.out,H.on]")
  ok('a hard crash ends on the pad',r[0]==1 and abs(r[2]-713.4)<.2 and not r[3] and r[4],r)
  r=E("if(H.on)H.stop(1);H.homes[0]={x:-1905,y:g.gy(-1905,520),z:520,h:0};Object.assign(me,{x:-1900,z:525});if(!W.on){W.leave([-1900,525,0])}run(5);g.J.start(g.J.START);run(300);g.J.stop(1);run(5);const a=[H.homes[0].x,H.homes[0].z,H.spots().length];H.tidy();H.start(0);H.rp=1;return a")
  ok('stays where it was left, also after a ride on the jet ski',r==[-1905,520,2],r)
  r=E("H.place(0,240,0,0);K.Space=1;run(700);off();const y=H.y;H.place(640,120,0,Math.PI/2);K.KeyW=1;run(400);off();return [y,H.x]")
  ok('not too high',r[0]<264,r);ok('the map ends',r[1]<665,r)
  r=E("H.next();const a=H.view;H.next();H.next();g.begin('walk');run(3);return [a,H.view,H.on,document.body.classList.contains('heli'),H.homes.map(h=>h.z).join()]")
  ok('views, and a new start tidies up',r[0]==1 and r[1]==0 and not r[2] and not r[3] and r[4]=='713.4,713.4',r)
  g.click('#bhelp');t=g.inner_text('#help');ok('help lists the keys',all(q in t for q in['Scooter','snowball','Helicopter','Jet ski','Horn']) and g.is_visible('#help h3 small'),t);g.keyboard.press('Escape');ok('help closes',not g.is_visible('#help'));g.keyboard.press('?');ok('the ? key opens it',g.is_visible('#help'));g.keyboard.press('Escape')
  g.keyboard.press('k');t=g.inner_text('#bmap');ok('map: helicopter and posters',('Helicopter' in t) and ('Poster' in t),t);g.keyboard.press('Escape')
  # a car that falls on a roof stays on it
  r=E("""W.enter?.();const out=[];for(const id in g.big){const b=g.big[id];if(b.d.st=='canopy'||!b.P||Math.abs(b.x)>330||Math.abs(b.z)>330)continue;if(!(g.cell(b.x,b.z)&128))continue;if(out.length>=60)break;if((+id*7)%5)continue;const gd=g.gy(b.x,b.z);g.UP.drop();Object.assign(c,{x:b.x,z:b.z,y:gd+45,h:0,vx:0,vz:0,vy:0,air:.2,gy:gd});run(2);const top=g.UP.at(b.x,b.z);if(top==null||top<gd+2.2){continue}c.y=top+3;c.vy=0;c.vx=c.vz=0;run(70);out.push([id,+(top-gd).toFixed(1),+(c.y-gd).toFixed(1),+(c.y-top).toFixed(1),Math.hypot(c.x-b.x,c.z-b.z)|0])}return out""")
  f=[q for q in r if q[3]<-2 and q[4]<3];ok(f'cars stay on {len(r)} roofs',len(r)>15 and not f,f[:12])
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
