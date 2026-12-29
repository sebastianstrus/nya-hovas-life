# the treasure hunt: two players in two pages, then alone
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
  bad=[]
  def chk(n,ok,x=''):
    print('ok  ' if ok else 'FAIL',n,x if not ok else '');ok or bad.append(n)
  def tick(n=12):
    run(n);time.sleep(.15);run(4)
  HH='const h=g.MI.hunt,q=h.cur;'
  put='const p=h.PLACES[q.r[Math.min(6,q.s)]];Object.assign(me,{x:p[0]+.9,z:p[1]+.9,v:0});me.y=p[4]||g.height(me.x,me.z);g.sim(.03);if(p[4])me.y=p[4];const f=W.find();'
  tick();ev(A,'P.hunt.start([1,8,9,12,13,16,4])');tick(20)
  r=[ev(g,HH+'return q&&[q.id,...q.r,q.s]') for g in G];chk('both hunt for the same seven places',r[0]==r[1] and r[0][1:]==[1,8,9,12,13,16,4,0],r)
  r=B.evaluate("[document.querySelector('#toast').textContent,document.querySelector('#mis').innerText]");chk('the friend hears of it and gets the riddle','treasure hunt' in r[0] and 'rainbow' in r[1] and 'Clue 1 of 7' in r[1],r)
  A.screenshot(path=harness.OUT+'/hunt1.jpg',type='jpeg')
  r=ev(A,HH+put+'const k=f&&f.k;f.f();return[k,q.s,q.x,q.z]');chk('a clue can be read',r[0]=='clue' and r[1]==1,r);tick(20)
  r=B.evaluate("document.querySelector('#mis').innerText");chk('one sees how far the other is','2/7' in r,r)
  for i in range(6):ev(B,HH+put+'f.f()')
  tick();ev(A,HH+put+'f.f()');tick();r=ev(B,HH+put+'W.yaw=me.h=Math.atan2(p[0]-me.x,p[1]-me.z)+.5;W.pitch=.3;W.snap();g.sim(.03);return[f&&f.k,q.s]');chk('the seventh leads to a chest',r==['chest',6],r);ev(B,'g.render()');B.screenshot(path=harness.OUT+'/hunt2.jpg',type='jpeg')
  ev(B,HH+'W.find().f()');tick(40);time.sleep(1.2);run(6)
  r=B.evaluate("[document.querySelector('#mfin').innerText,localStorage.nhMis,localStorage.nhDid]");chk('the finder wins and gets the hat','first' in r[0] and 'Pirate' in r[0] and 'hunt' in r[1] and 'hunt' in r[2],r);ev(B,'g.render()');B.screenshot(path=harness.OUT+'/hunt3.jpg',type='jpeg')
  r=[ev(A,'return[!!P.hunt.cur,document.querySelector("#mfin").innerText,P.won.hunt?"hunt":""]')];chk('the other one hears who won',not r[0][0] and 'found the treasure' in r[0][1] and 'hunt' not in r[0][2],r)
  tick(30);chk('it does not start again by itself',not ev(A,'return !!P.hunt.cur'));B.evaluate('__g.MI.hunt.cur.left=0');tick(20);chk('and is over for both',not ev(A,'return !!P.hunt.cur') and not ev(B,'return !!P.hunt.cur'))
  # leaving, and starting again
  ev(B,'P.hunt.start()');tick(20);a=ev(A,HH+'return q.id');ev(A,'P.hunt.quit(true)');tick(20);chk('one can leave while the other goes on',not ev(A,'return !!P.hunt.cur') and ev(B,'return P.hunt.on'))
  B.evaluate('__bye()');G.pop();time.sleep(.3);run(4)
  r=ev(A,"""const h=P.hunt,o=[];for(let k=0;k<250;k++){h.start();const r=h.cur.r;o.push(...r);h.quit()}h.start();const q=h.cur;for(let i=0;i<30;i++)g.sim(.05);q.t=80;for(let i=0;i<5;i++)g.sim(.05);return[new Set(o).size,document.querySelector('#mis').innerText]""");chk('every place comes up, and an arrow helps after a while',r[0]==23 and ' m ' in r[1],r)
  r=ev(A,"""const h=P.hunt,o=[];for(let i=0;i<17;i++){h.quit();const a=[0,1,2,3,4,5,6,7,8,9,10,11].filter(k=>k!==i).slice(0,6);h.start([...a,i]);h.cur.s=6;h.place();const p=h.PLACES[i];let n=0;for(let k=0;k<12;k++){const b=k/12*6.283;Object.assign(me,{x:p[0]+Math.sin(b)*5,z:p[1]+Math.cos(b)*5,v:0,air:0,vy:0,kx:0,kz:0});me.y=g.height(me.x,me.z,p[4]?60:undefined);W.car=null;g.K.KeyW=1;let ok=0;for(let s=0;s<100&&!ok;s++){W.yaw=me.h=Math.atan2(p[0]-me.x,p[1]-me.z);g.sim(1/30);const f=W.find();ok=f&&f.k==='chest'?1:0}g.K.KeyW=0;n+=ok}o.push(n)}h.quit();return o""");chk('every place can be walked up to',min(r)>=4,r);print('    ',r)
  r=ev(A,"P.hunt.start([1,8,2,12,13,16,9]);const h=P.hunt,q=h.cur;q.s=6;h.place();const p=h.PLACES[9];Object.assign(me,{x:p[0]-1.2,z:p[1],y:32,air:0});g.sim(.03);W.find().f();g.sim(.03);return document.querySelector('#mfin').innerText");chk('alone it is against the clock','Your time' in r,r)
  r=ev(A,"const h=P.hunt,o=[];h.quit();for(let k=0;k<80;k++){h.start();const r=h.cur.r;o.push(r.slice(0,3).every(i=>i<12)&&r.slice(3,5).includes(12)&&r.slice(5).includes(17)&&r[6]>16);h.quit()}return o.every(v=>v)");chk('near first, far last, always the big sign and the waterfall',r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
