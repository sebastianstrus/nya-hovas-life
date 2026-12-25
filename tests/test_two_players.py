# two players in two pages, joined by a stand-in for the platform's room
import harness,sys,json,time
from playwright.sync_api import sync_playwright
FAKE='''window.__pals=1;window.__ed=0;window.__still=1;{const me=Math.random().toString(36).slice(2,10),P=new Map(),ch=new BroadcastChannel('room');let mine={},cb=null,t=0;const list=()=>[{peer:me,sameTab:true,isMe:true,kind:'viewer',guest:false,by:null,presence:mine},...[...P].map(([k,v])=>({peer:k,sameTab:false,isMe:false,kind:'viewer',guest:false,by:null,presence:v}))],fire=()=>cb&&cb({peers:list(),joined:[],left:[],updated:[]});
ch.onmessage=e=>{const{p,s,bye,hi}=e.data;if(bye)P.delete(p);else P.set(p,s);if(hi)ch.postMessage({p:me,s:mine});fire()};window.claude={use:async n=>n==='room'?{onConnection:f=>{setTimeout(()=>f(true),20);return()=>{}},onPeers:f=>{cb=f;setTimeout(()=>{ch.postMessage({p:me,s:mine,hi:1});fire()},30);return()=>{}},presence:async s=>{mine=JSON.parse(JSON.stringify({...mine,...s}));if(JSON.stringify(mine).length>4096)console.error('presence too big');ch.postMessage({p:me,s:mine})}}:null};window.__bye=()=>ch.postMessage({p:me,bye:1})}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':1100,'height':640});G=[]
  harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE)
  for i,(n,l) in enumerate([('Alva',{'g':1,'a':0,'sk':1,'h':6,'hc':4,'gl':0,'t':4,'tc':8,'b':0,'bc':6,'sc':9,'ht':0,'hh':0,'bk':1,'kc':5}),('Hugo<b>x',{'g':0,'a':1,'sk':4,'h':4,'hc':0,'gl':1,'t':3,'tc':5,'b':1,'bc':3,'sc':0,'ht':2,'hh':0,'bk':0,'kc':0})]):
    g=x.new_page();g.on('console',lambda m,i=i:print(i,'C',m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None);g.on('pageerror',lambda e,i=i:print(i,'ERR',e,(e.stack or '')[:500]))
    g.add_init_script("if(!sessionStorage.k){sessionStorage.k=1}localStorage.nhMe=JSON.stringify(%s)"%json.dumps({**l,'n':n,'p':1}));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=60000);G.append(g)
  A,B=G
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me;%s}'%js)
  def run(n=20,dt=.033):
    for i in range(n):
      for g in G:ev(g,'g.sim(%f)'%dt)
      time.sleep(.004)
  time.sleep(.4)
  for g in G:ev(g,'g.begin("walk");')
  run(10);ev(A,'Object.assign(me,{x:-31,z:221,h:1.2,v:0});W.yaw=1.2;W.snap()');ev(B,'Object.assign(me,{x:-29.6,z:221.6,h:-1.9,v:0});W.yaw=-1.9;W.snap()');run(25)
  st='return JSON.stringify([P.name(),[...P.pals.values()].map(p=>[p.n,p.m,+p.x.toFixed(1),+p.z.toFixed(1),p.mv&&p.mv.k]),me.mv&&me.mv.k,[+me.x.toFixed(2),+me.z.toFixed(2)],P.getTag()&&P.getTag().it===P.id(),P.ball.s])'
  print('see',ev(A,st),ev(B,st));ev(A,'g.render()');A.screenshot(path=harness.OUT+'/d_q1.jpg',type='jpeg')
  ev(A,'const o=[...P.pals.values()][0];me.h=Math.atan2(o.x-me.x,o.z-me.z);P.shove()');time.sleep(.25);run(14);print('push',ev(B,st),ev(A,st));ev(A,'g.render()');A.screenshot(path=harness.OUT+'/d_q2.jpg',type='jpeg');run(60);print('up',ev(B,st))
  ev(B,'P.move("dance")');run(12);print('dance',ev(A,st));ev(A,'const o=[...P.pals.values()][0];me.h=W.yaw=Math.atan2(o.x-me.x,o.z-me.z);W.pitch=.2;P.snow()');time.sleep(.3);run(16);print('snow on B',ev(B,'return document.getElementById("toast").textContent'))
  ev(A,'const o=[...P.pals.values()][0];Object.assign(me,{x:o.x-1,z:o.z-.6})');run(3);print('act',ev(A,'const a=W.find();return a&&a.k'));ev(A,'W.act()');run(8);print('five',ev(B,st));run(30)
  ev(A,'P.tag()');run(6);print('tag',ev(A,st),ev(B,st));ev(A,'Object.assign(me,{x:P.PITCH.x+1.2,z:P.PITCH.z});me.h=-1.57;W.yaw=-1.57;g.K.KeyW=1;');run(60);ev(A,'Object.assign(me,{x:-29.2,z:221.2})');run(30);ev(A,'g.K.KeyW=0');print('tag2',ev(A,st),ev(B,st));print('ball',ev(A,'return [P.ball.x,P.ball.z,P.ball.s].map(v=>+v.toFixed(2)).join()'),ev(B,'return [P.ball.x,P.ball.z,P.ball.s].map(v=>+v.toFixed(2)).join()'))
  run(20);ev(B,'g.render()');B.screenshot(path=harness.OUT+'/d_q3.jpg',type='jpeg')
  ev(B,'W.quit();g.c.vx=0;Object.assign(g.c,{x:-24,z:240,h:-1.2});');run(10);ev(A,'Object.assign(me,{x:-31,z:233,h:.8,v:0});W.yaw=.8;W.snap()');run(12);print('drive',ev(A,st));ev(A,'document.querySelectorAll("#pbtn button")[1].click();g.render()');A.screenshot(path=harness.OUT+'/d_q4.jpg',type='jpeg')
  print('dom',A.evaluate('[...document.querySelectorAll(".nm")].map(e=>e.innerHTML)'));B.evaluate('__bye()');G.pop();time.sleep(.2);run(3);print('bye',ev(A,st));print('size',ev(A,'return 1'));b.close()
