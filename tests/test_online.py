"""Two separate browsers meet through the real relay in server/, started locally. Exits with 1 if a check fails.
Needs Node.js: cd server && npm install"""
import harness,sys,json,time,os,subprocess,urllib.request,signal
from playwright.sync_api import sync_playwright
bad=[]
def ok(name,v,info=''):
  print('ok  ' if v else 'FAIL',name,info if not v else '');bad.append(name) if not v else None
S=os.path.join(harness.ROOT,'server');PORT=8791
def serve():
  p=subprocess.Popen(['npx','wrangler','dev','--port',str(PORT),'--ip','127.0.0.1','--var','ALLOWED_ORIGINS:http://127.0.0.1:8123','--var','STATS_KEY:test-password'],cwd=S,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT,start_new_session=True,env={**os.environ,'WRANGLER_SEND_METRICS':'false','CI':'1'})
  op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
  for i in range(120):
    try:
      if op.open(f'http://127.0.0.1:{PORT}/',timeout=2).status==200:return p
    except Exception:time.sleep(.5)
  raise SystemExit('the relay did not start')
def stop(p):os.killpg(p.pid,signal.SIGTERM);p.wait()
# raw client inside a page: gives back what the relay sent and how it closed
RAW='''window.raw=(room,key)=>new Promise(r=>{const o={m:[],code:0,ws:new WebSocket('ws://127.0.0.1:%d/room/'+room+'?k='+key)};o.ws.onmessage=e=>{o.m.push(e.data);r(o)};o.ws.onclose=e=>{o.code=e.code;r(o)}});window.zz=ms=>new Promise(r=>setTimeout(r,ms));window.K=i=>'k'.repeat(18)+String(i).padStart(2,'0');'''%PORT
ST='''{"g":1,"n":"T","s":[1,2,3,0,0,0,0,0]}'''
srv=serve()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def player(n,url):
    x=b.new_context(viewport={'width':620,'height':380});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.grant_permissions(['clipboard-read','clipboard-write'],origin='http://127.0.0.1:8123')
    x.add_init_script("window.__still=1;window.__pals=1;window.__ed=0;if(!localStorage.nhMe)localStorage.nhMe=JSON.stringify({n:'%s',p:1,g:0,a:0,sk:1,h:0,hc:1,gl:0,t:2,tc:%d,b:0,bc:6,sc:9,ht:0,hh:0,bk:1,kc:5})"%(n,len(n)%9))
    g=x.new_page();g.on('pageerror',lambda e:print('note: the graphics process of the test browser was lost') if "reading 'trim'" in str(e) else ok('no script error',False,str(e)));g.goto(url);g.wait_for_function('window.__g',timeout=170000);return g
  U=f'http://127.0.0.1:8123/index.html?server=ws://127.0.0.1:{PORT}'
  A=player('Alva',U);ok('two ways to play',A.is_visible('#walk') and A.is_visible('#priv') and 'everyone' in A.inner_text('#walk'),A.inner_text('#home'));A.screenshot(path=harness.OUT+'/online1.jpg',type='jpeg');ok('no room before one is made','room=' not in A.url)
  A.click('#priv');ok('looking at private rooms makes none','room=' not in A.url and A.is_visible('#code'));A.fill('#code','xy');A.click('#room form button');ok('a wrong code is explained','6 letters' in A.inner_text('#room') and 'room=' not in A.url)
  A.click('#room .y');code=A.inner_text('#room .cd b');ok('a short code is shown',len(code)==6 and code.isalnum() and code==code.upper() and A.url.endswith('room='+code),(code,A.url));A.click('#room .cd button');A.wait_for_timeout(300);link=A.evaluate('navigator.clipboard.readText()');ok('the invite is copied',link==A.url and 'Copied' in A.inner_text('#room .cd button'),link)
  A.click('#room .bk');ok('leaving goes back to the public game','room=' not in A.url and A.is_visible('#walk'));A.click('#priv');A.fill('#code',link);A.click('#room form button');ok('a pasted link leads to its room',A.inner_text('#room .cd b')==code)
  B=player('Hugo',link);ok('who opens an invite sees the room',B.inner_text('#room .cd b')==code and 'invited' in B.inner_text('#room'),B.inner_text('#start'));G=[A,B]
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me;%s}'%js)
  def run(n=20):
    for i in range(n):
      for g in G:ev(g,'g.sim(.033)')
      time.sleep(.012)
  def pals(g):return ev(g,'return [...P.pals.values()].map(p=>[p.n,p.m,p.x,p.z,p.mv&&p.mv.k])')
  for g in G:ev(g,'g.begin("walk")')
  run(50);r=[ev(g,'const q=W.car;return[q.x,q.z]') for g in G];ok('two who start together do not get their cars in one place',((r[0][0]-r[1][0])**2+(r[0][1]-r[1][1])**2)**.5>4,r);ev(A,'Object.assign(me,{x:-31,z:221,h:1.2,v:0});W.yaw=1.2;W.snap()');ev(B,'Object.assign(me,{x:-29.6,z:221.6,h:-1.9,v:0});W.yaw=-1.9;W.snap()');run(35)
  a,h=pals(A),pals(B);ok('both see each other',len(a)==1==len(h) and a[0][0]=='Hugo' and h[0][0]=='Alva',(a,h));ok('right place',a and abs(a[0][2]+29.6)<.3 and abs(a[0][3]-221.6)<.3,a)
  for m in('wave','kiss','pushup'):
    ev(A,f'me.mv=null;P.move("{m}")');run(14);s=pals(B);ok('the other one sees '+m,s and s[0][4]==m,s)
    if m=='pushup':ev(B,'const p=[...P.pals.values()][0];g.free(p.x+2.2,p.y+1.3,p.z+1.6,p.x,p.y+.3,p.z);g.render()');B.screenshot(path=harness.OUT+'/online_push.jpg',type='jpeg')
  ev(A,'P.pose(null)');run(10)
  r=ev(A,'const o={...W.car};g.MI.start("bus");return[o.x,o.z]');run(14);s=ev(B,'const p=[...P.pals.values()][0];return[p.own,p.park,p.bus,P.autos().length]');ok('a friend sees both the bus and the car left behind',s[0] and abs(s[0][0]-r[0])<.1 and s[1][3]==1 and s[2] and s[3]==2,(r,s));ev(A,'g.MI.stop()');run(14);s=ev(B,'const p=[...P.pals.values()][0];return[p.own,p.bus,P.autos().length]');ok('and afterwards only the car',s[0] is None and not s[1] and s[2]==1,s)
  ev(A,'const E=g.MI.errands,o=E.horses[3];window.hx=[me.x,me.z];Object.assign(o,{x:me.x+3,z:me.z,y:me.y});E.ride(1,o)');run(14);s=ev(B,'const p=[...P.pals.values()][0];return[p.ride,p.hk,W.horseC(3)===p.hs_?.c]');ok('a friend sees which horse I ride',s==[2,3,True],s);ev(A,'g.MI.errands.ride(0);me.x=hx[0];me.z=hx[1]');run(8)
  r=ev(A,'const M=g.MO;if(!g.W.on)g.W.leave();M.start(4);M.tough=1;g.place(g.race.at(g.race.len-60),-999);g.c.vx=0;const p=g.W.car;return[g.c.x,g.c.z,p.x,p.z]');run(14);s=ev(B,'const p=[...P.pals.values()][0],q=g.MO.bikes[4];return[p.m,p.kv,q.rid===p.id,Math.hypot(p.x-(%s),p.z-(%s)),p.park,P.autos().some(a=>a.moto),g.W.find()&&g.W.find().k]'%(r[0],r[1]));ok('a friend sees the motorbike with its rider, taken from its place, and the car left behind',s[0]=='b' and s[1]==4 and s[2] and s[3]<1.5 and s[4] and abs(s[4][0]-r[2])<.1 and s[5],(r,s))
  ev(A,'const M=g.MO;for(const t of g.traffic)t.s=60;for(const k of["KeyW"])g.K[k]=1');run(8);ev(A,'g.K.Space=1');run(12);s=ev(B,'const p=[...P.pals.values()][0];return[p.wl,p.v]');ev(A,'g.K.Space=g.K.KeyW=0');ok('and the wheelie',s[0]>.1 and s[1]>1,s);r=ev(A,'const M=g.MO;g.c.vx=g.c.vz=0;M.stop(1);const q=M.bikes[4];return[q.x,q.z,g.W.on]');run(14);s=ev(B,'const q=g.MO.bikes[4],p=[...P.pals.values()][0];return[q.x,q.z,q.rid,p.m]');ok('left somewhere else, it stands there for the friend too',r[2] and abs(s[0]-r[0])<.3 and abs(s[1]-r[1])<.3 and not s[2] and s[3]=='w',(r,s));ev(A,'g.K.KeyW=0;Object.assign(me,{x:-31,z:221,h:1.2,v:0});me.y=g.walkH(-31,221);W.yaw=1.2;W.snap()');run(10)
  time.sleep(.7);r=[g.text_content('#badge') for g in G];ok('the badge names the room and counts',all(code in t and '2 players' in t and 'invite' not in t for t in r),r);ev(A,'g.render()');A.screenshot(path=harness.OUT+'/online2.jpg',type='jpeg')
  ev(A,'const o=[...P.pals.values()][0];me.h=Math.atan2(o.x-me.x,o.z-me.z);P.shove()');time.sleep(.3);run(14);ok('push arrives',ev(B,'return me.mv&&me.mv.k')=='oops');run(70)
  ev(B,'P.move("dance")');run(14);ok('dance arrives',pals(A)[0][4]=='dance');ev(A,'P.tag()');run(10);ok('tag game shared',ev(B,'return !!P.getTag()'))
  C=player('Olle',U);C.click('#priv');C.fill('#code',code.lower());C.click('#room form button');G.append(C);ev(C,'g.begin("walk")');run(20);ok('a third player sees both',sorted(x[0] for x in pals(C))==['Alva','Hugo'],pals(C));ok('nobody replays old pushes',ev(C,'return me.mv&&me.mv.k')!='oops')
  C.context.close();G.remove(C);time.sleep(.4);run(5);ok('leaving is noticed',[x[0] for x in pals(A)]==['Hugo'],pals(A))
  n=ev(B,'const e=g.BR.items.find(e=>!e.hit&&e.kind=="hedge")||g.BR.items[9];g.BR.hit(e.id,9,2,e.c[0],e.c[2]);return e.id');run(15);ok('what one breaks falls for the other',ev(A,'return g.BR.items[%d].hit'%n)==1)
  run(60);d=sorted(((p[0]-q[0])**2+(p[1]-q[1])**2)**.5 for p,q in zip(ev(A,'return g.traffic.map(t=>[t.x,t.z])'),ev(B,'return g.traffic.map(t=>[t.x,t.z])')));ok('the same traffic',d[30]<5,d[-12:]);ok('exactly one leads',ev(A,'return g.SW.host')!=ev(B,'return g.SW.host'))
  stop(srv);time.sleep(1);run(5);srv=serve();time.sleep(9);run(30);ok('both come back after the relay restarts',len(pals(A))==1==len(pals(B)),(pals(A),pals(B)))
  B.reload();B.wait_for_function('window.__g',timeout=170000);ev(B,'g.begin("walk")');time.sleep(.5);run(20);ok('no ghost after a reload',len(pals(A))==1==len(pals(B)),(pals(A),pals(B)))
  ev(B,'g.H.start(1);g.H.place(-31,60,240,1)');run(30);r=ev(A,'const p=[...P.pals.values()][0];g.H.pals([p]);return [p.m,p.kv,p.y,g.H.crafts.map(o=>o.G.visible),!!g.H.palM(p),g.H.spots().length]');ok('a friend in a helicopter',r[0]=='h' and r[1]==1 and abs(r[2]-60)<3 and r[4] and r[5]==1,r)
  B.context.close();G.remove(B) # four games at once are too much for a small computer
  D=player('Vera',U);ev(D,'g.begin("walk")');G.append(D);run(10);ok('private games stay private',not pals(D) and not pals(A))
  A.context.close();G.remove(A)
  F=player('Greta',U);ev(F,'g.begin("walk")');G.append(F);run(25);d,f=pals(D),pals(F);ok('without a link everyone meets',len(d)==1==len(f),(d,f));ok('chosen names are shown in public',d and d[0][0]=='Greta' and f[0][0]=='Vera',(d,f));print('    ',d,f);time.sleep(.6);ok('the badge says public','Public' in F.text_content('#badge') and '2 players' in F.text_content('#badge'),F.text_content('#badge'))
  ev(F,'document.querySelector("#bpal").click()');ok('the panel shows my name','Greta' in F.inner_text('.pp:not([hidden])'),F.inner_text('.pp:not([hidden])'));F.screenshot(path=harness.OUT+'/online3.jpg',type='jpeg')
  F.click('label:has-text("Play with everyone")');run(15);ok('switching it off leaves the public game',not pals(D) and not pals(F));F.click('label:has-text("Play with everyone")')
  for i in range(12):
    time.sleep(.3);run(8)
    if pals(D) and pals(F):break
  print('     back after',i+1);ok('and on again',len(pals(D))==1==len(pals(F)),(pals(D),pals(F)))
  F.click('.pp:not([hidden]) button:has-text("Copy invite")');time.sleep(.3);ok('copying an invite in public changes nothing','room=' not in F.url and 'room=' not in F.evaluate('navigator.clipboard.readText()'));F.click('.pp:not([hidden]) button:has-text("Private room")');time.sleep(.5);run(20);ok('a private room can be made during the game','room=' in F.url and not pals(D) and not pals(F));G.remove(F);F.context.close()
  ev(D,'document.querySelector("#bpal").click()');ok('panel offers an invitation','Copy invite' in D.inner_text('.pp:not([hidden])'));G.remove(D);D.context.close()
  # misuse
  T=b.new_context().new_page();T.goto('http://127.0.0.1:8123/README.md');T.evaluate(RAW);R='test'+'a'*8
  ok('too big a message ends the connection',T.evaluate("async()=>{const o=await raw('%s',K(1));o.ws.send('x'.repeat(5000));await zz(400);return o.code}"%R)==1009)
  ok('garbage ends the connection',T.evaluate("async()=>{const o=await raw('%s',K(2));o.ws.send('{\"a\":1}');await zz(400);return o.code}"%R)==1007)
  r=T.evaluate("async()=>{const a=await raw('%s',K(3)),b=await raw('%s',K(4));for(let i=0;i<500;i++)a.ws.send('%s');await zz(900);const n=b.m.length;a.ws.close();b.ws.close();return n}"%(R,R,ST));ok('flooding is cut down',20<r<130,r)
  r=T.evaluate("async()=>{const o=[];for(let i=10;i<23;i++)o.push(await raw('%s',K(i)));await zz(300);const c=o.map(x=>JSON.parse(x.m[0]).t);o.forEach(x=>x.ws.close());return c}"%('b'*12));ok('twelve fit, the thirteenth is told it is full',r==['hi']*12+['full'],r)
  T.evaluate("async()=>{window.hold=[];for(let i=50;i<62;i++)hold.push(await raw('public-1',K(i)))}")
  M=[player(n,U) for n in('Ada','Bo')];G=M;[ev(g,'g.begin("walk")') for g in M];time.sleep(.8);run(25);ok('a full public game overflows into the next',all(len(pals(g))==1 for g in M),[pals(g) for g in M]);[g.context.close() for g in M];T.evaluate('hold.forEach(x=>x.ws.close())')
  r=T.evaluate("async()=>{const a=await raw('%s',K(30)),w=await raw('%s',K(31));a.ws.send('%s');await zz(100);const n=await raw('%s',K(30));await zz(300);return [a.code,JSON.parse(a.m[0]).id===JSON.parse(n.m[0]).id,w.m.filter(x=>x.includes('bye')).length]}"%('c'*12,'c'*12,ST,'c'*12));ok('the same tab takes its old place',r==[4002,True,0],r)
  ok('ping answered',T.evaluate("async()=>{const o=await raw('%s',K(40));o.ws.send('ping');await zz(200);return o.m.includes('pong')}"%('d'*12)))
  E=b.new_context().new_page();E.route('**/*',lambda r:r.fulfill(body='x',content_type='text/html'));E.goto('http://other.test/');E.evaluate(RAW);ok('other sites are refused',E.evaluate("async()=>{const o=await raw('%s',K(1));return o.m.length===0&&o.code===1006}"%('e'*12)))
  # the owner's page with numbers
  q=b.new_context().new_page();q.goto(f'http://127.0.0.1:{PORT}/stats');q.fill('#p','wrong');q.click('#f button');q.wait_for_timeout(700);ok('a wrong password shows nothing',not q.is_visible('#o') and 'Złe' in q.inner_text('#s'))
  q.fill('#p','test-password');q.click('#f button');q.wait_for_selector('#n b',timeout=9000);n=[int(v) if v.isdigit() else v for v in q.locator('#n b').all_inner_texts()];print('     stats',n);ok('counts who plays now and today',n[0]>=2 and n[1]>=3 and n[2]>=n[1] and n[4]>=n[1],n);q.screenshot(path=harness.OUT+'/stats.png',full_page=True);ok('no names there',not any(t in q.content() for t in['Greta','Vera','Alva']))
  b.close()
finally:stop(srv)
print(len(bad),'failed');sys.exit(1 if bad else 0)
