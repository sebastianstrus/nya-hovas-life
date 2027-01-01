"""Klåvavägen 70 and the parcel: no grass before the house, the walls hold, the seventh motorbike, and the mission from the first word to the helmet. Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True);v or bad.append(n)
PRE='''()=>{const g=window.__g,W=g.W,me=W.me,MI=g.MI,E=MI.errands,MO=g.MO,c=g.c,run=n=>{for(let i=0;i<n;i++)g.sim(1/60)},at=(x,z,h=0)=>{Object.assign(me,{x,z,h,v:0,air:0,vy:0});me.y=g.height(x,z,99);W.yaw=h},won=k=>!!JSON.parse(localStorage.nhMis||'{}')[k],KA=(t,o)=>{const N=[-292.08,136.46],u=[-2.05/38.8,38.74/38.8];return[N[0]+u[0]*t-u[1]*o,N[1]+u[1]*t+u[0]*o]},talk=k=>{const o=MI.G[k].o;at(o.x+1.4*Math.sin(o.h0),o.z+1.4*Math.cos(o.h0),o.h0+Math.PI);run(3);W.act();const L=[];for(let i=0;i<6&&W.dlg();i++){L.push(document.querySelector('#talk span').textContent);W.next();run(1)}return[MI.cur?.id,L]},type=s=>{for(const d of s)document.querySelector('#pick .keys button[data-k="'+d+'"]').click()},put=(x,z,h)=>{Object.assign(c,{x,z,h,vx:0,vz:0,y:g.gy(x,z)});run(4)};'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':600});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);E=lambda js:g.evaluate(PRE+js+'}')
  def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+'.jpg'),type='jpeg',quality=88,timeout=120000)
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(4)")
  r=E("const o=[];for(let t=.5;t<38;t+=1)for(let q=.5;q<4.4;q+=.5){const v=g.cell(...KA(t,q));if(!(v&240))o.push([t,q,v])}return o");ok('no grass before the house',not r,r[:5])
  r=E("const o=[];for(let t=1;t<38;t+=2){at(...KA(t,1.2),0);me.h=Math.atan2(1,-.05);W.yaw=me.h;g.K.KeyW=1;run(90);g.K.KeyW=0;const u=(me.x+292.08)*.9986+0;if(me.x>KA(t,-1.35)[0]+0)o.push([t,me.x,me.z])}return o");ok('nobody walks through the wall',not r,r[:4])
  r=E("const b=MO.bikes[6],k=KA(12.3,4.15);return[MO.bikes.length,Math.hypot(b.x-k[0],b.z-k[1]),g.cell(b.x,b.z)&144]");ok('the seventh motorbike stands in the bay',r[0]==12 and r[1]<.3 and not r[2],r)
  r=E("const b=MO.bikes[6];at(b.x-.95,b.z,1.5);run(3);const k=W.find()?.k;W.act();run(3);const on=[MO.on,MO.k,MI.cur];g.K.KeyW=1;run(50);g.K.KeyW=0;const v=Math.hypot(c.vx,c.vz);c.vx=c.vz=0;run(2);MO.stop();run(3);MO.bring(6);return[k,on,v,MO.on]");ok('and can be ridden without a mission',r[0]=='moto' and r[1]==[True,6,None] and r[2]>5 and not r[3],r)
  r=E("return talk('post')");code=''.join(ch for ch in r[1][1] if ch.isdigit());ok('Torbjörn tells the code',r[0]=='post' and len(code)==4 and 'Torbj' in r[1][0],r);shot('pa_talk')
  r=E("return[MI.goal.w,MI.goal.x,MI.goal.z,MO.bikes[6].x,MO.bikes[6].z,MI.cur.code]");run0=r;E("run(2)");r=E("return[MI.goal.w,MI.goal.x-MO.bikes[6].x,MI.cur.code]");ok('first the motorbike','motorbike' in r[0] and abs(r[1])<.1 and r[2]==code,r)
  r=E("MO.start(6);run(4);const w=MI.goal.w,s=MI.cur.s,L=MI.goal;put(L.x+4,L.z,0);const w2=MI.goal.w;MO.stop();run(3);return[w,s,w2,MI.goal.w,L.x,L.z,g.cell(L.x,L.z)]");print('    ',r);ok('then the lockers',r[1]==1 and 'Berguven 8' in r[0] and 'off' in r[2] and 'screen' in r[3] and not r[6]&144,r)
  r=E("const L=MI.goal;at(L.x,L.z);const a=E;me.h=W.yaw=0;run(3);const f=W.find();W.act();run(1);return[f?.k,document.querySelectorAll('#pick .keys button').length]");ok('the screen opens',r==['locker',11],r);shot('pa_pad')
  wrong='1111' if code!='1111' else '2222'
  E("type('%s');run(2)"%wrong);g.wait_for_timeout(600);r=E("return[MI.cur.s,document.querySelector('#pick p').textContent]");ok('a wrong code opens nothing',r[0]==1 and 'Wrong' in r[1],r)
  g.keyboard.press('Digit'+code[0]);g.keyboard.press('Digit'+code[1]);r=E("type('%s');run(4);return[MI.cur.s,E.pane.hidden,E.parcel.visible,MI.goal.w]"%code[2:]);ok('the right one does, also from the keyboard',r[0]==2 and r[1] and r[2],r)
  E("W.yaw=me.h=me.h+0;run(6);W.snap();run(2)");shot('pa_locker')
  r=E("const b=MO.bikes[6];const f0=Math.hypot(b.x-me.x,b.z-me.z);MO.start(6);run(4);return[MO.on,f0,E.parcel.visible,MI.goal.w]");ok('the parcel rides behind',r[0] and r[2] and 'Torbj' in r[3],r);E("run(40)");shot('pa_ride')
  r=E("const o=MI.G.post.o;put(o.x-7,o.z+3,0);MO.fall(8,0,9);run(20);const h=MI.cur.hits;run(260);return[h,MO.on,MI.cur?.s]");ok('a fall dents the parcel, but it is not lost',r==[1,False,2],r)
  r=E("const o=MI.G.post.o;at(o.x-1.6,o.z,1.5);run(4);const f=W.find();W.act();run(3);return[f?.k,MI.cur,won('post'),document.querySelector('#mfin')?.innerText,localStorage.nhPost,E.parcel.visible]");print('    ',r);ok('and the helmet is won',r[0]=='giveP' and r[1] is None and r[2] and 'elmet' in r[3] and float(r[4])>0 and r[5],r);E("W.snap();run(2)");shot('pa_give')
  r=E("const o=MI.G.post.o;run(700);return E.parcel.visible");ok('he puts it away',not r,r)
  r=E("me.L.up={...me.L,ht:24};me.mv=null;at(...KA(14,4.4),1.5);run(3);W.yaw=me.h+Math.PI;return 1");
  r=E("MI.start('post');run(2);MI.stop();run(2);return[MI.cur,E.parcel.visible]");ok('one can stop',r==[None,False],r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
