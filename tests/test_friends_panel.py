# the Friends panel while a friend moves about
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
  # a friend is heard ten times a second: every button must still take a slow click
  bad=[]
  def chk(n,ok,x=''):
    print('ok  ' if ok else 'FAIL',n,x);ok or bad.append(n)
  B.evaluate('()=>{const g=__g,me=g.W.me;let i=0;window.__walk=setInterval(()=>{me.x+=(i++%2?.05:-.05);g.sim(.05)},90)}')
  def slow(sel,ms=350):
    r=A.locator(sel).first.bounding_box();A.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);A.mouse.down();A.wait_for_timeout(ms);A.mouse.up();A.wait_for_timeout(250)
  pp='.pp:not(#mv)';hid=lambda s:A.evaluate('s=>document.querySelector(s).hidden',s)
  slow('#pbtn button:nth-of-type(2)');chk('friends opens',not hid(pp),A.locator(pp).inner_text().replace('\n',' ')[:90])
  n=A.evaluate("()=>new Promise(r=>{let n=0;const o=new MutationObserver(()=>n++);o.observe(document.querySelector('.pp:not(#mv)'),{childList:true});setTimeout(()=>{o.disconnect();r(n)},1500)})");chk('the list stays still',n==0,n)
  slow(pp+' header button');chk('Close closes',hid(pp))
  slow('#pbtn button:nth-of-type(2)');ev(A,'me.x-=9;me.z+=4');slow(pp+' li button');chk('Go there goes',hid(pp) and ev(A,'const o=[...P.pals.values()][0];return Math.hypot(o.x-me.x,o.z-me.z)')<4)
  slow('#pbtn button:nth-of-type(2)');slow(pp+' label input');chk('the tick box ticks',not A.locator(pp+' label input').first.is_checked());slow(pp+' label input')
  B.evaluate('()=>{__g.W.quit()}');A.wait_for_timeout(900);chk('the list follows a friend into a car','driving' in A.locator(pp).inner_text().lower(),A.locator(pp).inner_text().replace('\n',' ')[:60])
  slow(pp+' header button');slow('#pbtn button:nth-of-type(1)');slow('#mv header button');chk('Moves closes',hid('#mv'))
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
