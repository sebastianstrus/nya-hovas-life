"""Private rooms inside claude.ai, where everybody shares the platform's room: only those with the same code are there for each other. The platform is played by a stand-in."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
FAKE="window.sent=null;window.others=[];window.claude={use:async()=>({onConnection:f=>setTimeout(()=>f(true),5),onPeers:f=>{window.push=l=>{others=l;f({peers:[{sameTab:true,peer:'zz',presence:{}},...l]})};setTimeout(()=>push([]),5)},presence:async s=>{window.sent=JSON.parse(JSON.stringify(s))}})};"
ME="window.__still=1;window.__pals=1;window.__ed=0;localStorage.nhMe=JSON.stringify({n:'T',p:1,g:0,a:0,sk:1,h:0,hc:1,gl:0,t:2,tc:2,b:0,bc:6,sc:9,ht:0,hh:0,bk:1,kc:5});"
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def page(init,mob=False,url='http://127.0.0.1:8123/index.html'):
    x=b.new_context(viewport={'width':390,'height':780} if mob else {'width':1100,'height':700},has_touch=mob,is_mobile=mob);harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(ME+init);g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)));g.goto(url);g.wait_for_function('window.__g',timeout=170000);return g
  A=page(FAKE);run="for(let i=0;i<12;i++)__g.sim(.05);"
  ok('both ways are offered inside claude.ai',A.is_visible('#priv') and A.is_visible('#walk'));A.evaluate("__g.begin('walk');"+run);A.wait_for_timeout(700)
  st="const S=JSON.parse(JSON.stringify(sent));const P=(id,n,rm)=>({peer:id,kind:'viewer',presence:{...S,n,...(rm?{rm}:{rm:undefined})}});const names=()=>[...__g.W.P.pals.values()].map(p=>p.n).sort();"
  r=A.evaluate("()=>{"+st+"push([P('a','Alva'),P('b','Bo','xyz')]);return[names(),S.rm??null]}");ok('in public one meets those in public, not those in a room',r==[['Alva'],None],r)
  A.wait_for_timeout(700);ok('the badge says public',A.inner_text('#badge').startswith('Public') and '2 players' in A.inner_text('#badge'),A.inner_text('#badge'))
  A.evaluate("document.querySelectorAll('#pbtn button')[1].click()");A.click('.pp:not([hidden]) button:has-text("Private room")');A.evaluate(run);A.wait_for_timeout(700);code=A.inner_text('#badge b').replace('Room: ','');tag=A.evaluate('sent.rm');ok('a room of my own: a tag is told, never the code',len(code)==6 and tag and code.lower() not in tag.lower(),(code,tag))
  r=A.evaluate("t=>{"+st+"push([P('a','Alva'),P('b','Bo','xyz'),P('c','Cia',t)]);return names()}",tag);ok('only the one with the same code is here',r==['Cia'],r)
  A.context.close()
  B=page(FAKE);B.click('#priv');B.fill('#code',f'https://x.y/z\nRoom code: {code}');B.click('#room form button');B.evaluate("__g.begin('walk');"+run);ok('the same code gives the same tag',B.inner_text('#badge b')==f'Room: {code}' and B.evaluate('sent.rm')==tag,B.evaluate('sent.rm'));B.evaluate("document.querySelector('[data-l=sv]').onclick()");B.wait_for_timeout(700);ok('Swedish badge','Rum: '+code in B.inner_text('#badge') and 'Kopiera inbjudan' in B.inner_text('#badge'),B.inner_text('#badge'));B.context.close()
  # many arrive at once: nobody's car stands in another
  D=page(FAKE);D.wait_for_timeout(200)
  CAR="const car=()=>{const q=__g.W.on?__g.W.car:__g.c;return[q.x,q.z,q.h]};const gap=(a,b)=>{let m=99;for(const i of[-1.5,0,1.5])for(const j of[-1.5,0,1.5])m=Math.min(m,Math.hypot(a[0]+Math.sin(a[2])*i-b[0]-Math.sin(b[2])*j,a[1]+Math.cos(a[2])*i-b[1]-Math.cos(b[2])*j)-1.9);return m};"
  D.evaluate("__g.begin('walk');"+run);r=D.evaluate("()=>{"+CAR+"return[car(),sent.v]}");ok('alone the car stands where it always did',abs(r[0][0]+27.5)<.1 and abs(r[0][1]-236.6)<.1,r)
  r=D.evaluate("()=>{"+CAR+st+"const o=[],cars=[];const mk=(i,c)=>{const p=P('p'+i,'Ann'+String.fromCharCode(65+i));p.presence.v=[...c,0];return p};let L=[];for(let i=0;i<11;i++){const was=car();L.push(mk(i,was));cars.push(was);push(L);for(let k=0;k<40;k++)__g.sim(.05);const me=__g.W.me,q=car();o.push([+Math.min(...cars.map(c=>gap(c,q))).toFixed(2),+Math.hypot(me.x-q[0],me.z-q[1]).toFixed(1),__g.cell(me.x,me.z)&128?1:0]);__g.begin('walk')}return o}")
  ok('twelve arrive one after another, each with room of his own',len(r)==11 and all(q[0]>=2 and q[1]<4 and not q[2] for q in r),r)
  r=D.evaluate("()=>{"+CAR+"for(let k=0;k<260;k++)__g.sim(.05);const a=car();"+st+"const p=P('z','Zed');p.presence.v=[...a,0];push([p]);for(let k=0;k<60;k++)__g.sim(.05);const b=car();return Math.hypot(a[0]-b[0],a[1]-b[1])}");ok('who has been here a while is not moved',r<.7,r)
  r=D.evaluate("()=>{"+CAR+"push([]);__g.begin('lap');__g.sim(.02);const o=[],cars=[];let L=[];"+st+"for(let i=0;i<5;i++){const w=car();cars.push(w);const p=P('q'+i,'Bea'+String.fromCharCode(65+i));p.presence.m='d';p.presence.s=[w[0],__g.c.y,w[1],w[2],0,0,0,0];delete p.presence.v;L.push(p);push(L);for(let k=0;k<30;k++)__g.sim(.05);const q=car();o.push(+Math.min(...cars.map(c=>gap(c,q))).toFixed(2));__g.begin('lap')}return o}");ok('before a timed lap too',all(q>=1.9 for q in r),r)
  D.context.close()
  # nothing lies under the badge on a phone, and the buttons are big enough
  C=page('',True,'http://127.0.0.1:8123/index.html?server=ws://127.0.0.1:9&room=abc234');ok('a link opens the room',C.inner_text('#room .cd b')=='ABC234');C.evaluate("__g.begin('walk');"+run);C.wait_for_timeout(700)
  r=C.evaluate("()=>{const q=e=>e.getBoundingClientRect(),a=q(document.getElementById('badge'));return[...document.querySelectorAll('#menu button,#wui button,#map')].filter(e=>{const r=q(e);return r.width&&getComputedStyle(e).visibility!='hidden'&&r.left<a.right-1&&r.right>a.left+1&&r.top<a.bottom-1&&r.bottom>a.top+1}).map(e=>e.id+e.textContent)}");ok('the badge covers no button',not r,r);C.context.close()
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
