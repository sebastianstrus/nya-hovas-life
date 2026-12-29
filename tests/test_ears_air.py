"""The cat ears on the car are seen by everybody and can be taken off; two helicopters never fly through each other. Exits with 1 if a check fails."""
import harness,sys,json,time,re
from playwright.sync_api import sync_playwright
FAKE=re.search(r"FAKE='''(.*?)'''",open(harness.ROOT+'/tests/test_two_players.py').read(),re.S).group(1)
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});G=[];harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE);x.add_init_script("{const D=Date,h=new D().getUTCHours(),k=(10-h)*36e5,N=D.now.bind(D);D.now=()=>N()+k;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now())}};window.Date.now=D.now}")
  def join(n):
    g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.on('console',lambda m:ok('state fits',False,m.text) if 'too big' in m.text else None);g.add_init_script("localStorage.nhMe=JSON.stringify(%s)"%json.dumps({'g':1,'a':0,'sk':1,'h':6,'hc':4,'gl':0,'t':4,'tc':8,'b':0,'bc':6,'sc':9,'ht':0,'hh':0,'bk':1,'kc':5,'cc':5,'n':n,'p':1}));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);ev(g,'g.begin("walk");');G.append(g);return g
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,H=g.H;%s}'%js)
  def run(n=20,dt=.033):
    for i in range(n):
      for g in G:ev(g,'g.sim(%f)'%dt)
      time.sleep(.004)
  def shot(g,n):ev(g,'g.render()');g.screenshot(path=harness.OUT+'/'+n+'.jpg',type='jpeg',quality=88,timeout=120000)
  A=join('Alva');B=join('Hugo');run(20)
  EARS="const p=[...P.pals.values()][0];let n=0;g.S.traverse(o=>{if(o.isInstancedMesh&&o.geometry.type!=='x'&&o.userData.ears)n=o.count});return[!!p.ears,n]"
  LOOK="P.openEd();[...document.querySelectorAll('#ed nav button')].pop().click();const q=[...document.querySelectorAll('#edr>div')].pop().children;return[q.length,q[0].getAttribute('aria-pressed'),q[1].getAttribute('aria-pressed'),q[1].disabled,q[1].textContent]"
  CLOSE="document.querySelector('#ed footer .go').click();"
  ok('nobody has ears to begin with',ev(B,EARS)==[False,0],ev(B,EARS))
  r=ev(A,LOOK);ok('locked before the cats are home',r[1]=='true' and r[3] and '10' in r[4],r);ev(A,CLOSE)
  ev(A,"W.st.fill(3);W.leave&&0;P.dress();const q=W.car;q.x=-31;q.z=236;q.h=.8;q.y=g.height(-31,236);W.placeCar?.()");ev(B,"Object.assign(me,{x:-28,z:241,y:g.height(-28,241)});W.yaw=Math.atan2(-31+28,236-241);W.pitch=.1;W.snap()");run(30)
  ok('all ten home: the other player sees the ears',ev(B,EARS)==[True,1],ev(B,EARS));shot(B,'ears_other')
  r=ev(A,LOOK);ok('and they are on in the wardrobe',r[1]=='false' and r[2]=='true' and not r[3],r);run(3);shot(A,'ears_ed')
  ev(A,"[...document.querySelectorAll('#edr>div')].pop().children[0].click()");ev(A,CLOSE);run(20);ok('taken off: gone for the other one',ev(B,EARS)==[False,0],ev(B,EARS));ok('kept off',ev(A,'return JSON.parse(localStorage.nhMe).ce')==0)
  ev(A,LOOK);ev(A,"[...document.querySelectorAll('#edr>div')].pop().children[1].click()");ev(A,CLOSE);run(20);ok('and on again',ev(B,EARS)==[True,1])
  # ---- in the air
  FLY="H.tough=%d;Object.assign(H,{x:%f,y:%f,z:%f,h:%f,rp:1,landed:false,vx:%f,vz:%f,vy:0,yr:0,pit:0,rol:0,st:0,fw:0,up:0})"
  BOOM=lambda:[ev(g,'return window.__n') for g in G]
  D="const o=[...H.others.values()][0].G.position;return[Math.hypot(H.x-o.x,H.z-o.z),H.y-o.y,H.x,H.y,H.z,H.landed,!!H.out]"
  ev(A,'H.start(0)');ev(B,'H.start(1)');run(10)
  for g in G:ev(g,"window.__n=0;let w=0;setInterval(()=>{if(H.out&&!w)window.__n++;w=!!H.out},5)")
  def meet(n,ax,ay,av,bx,by,bv,keys,ha=1.5708,hb=-1.5708,az=60.,tough=1):
    ev(A,FLY%(tough,ax,ay,az,ha,av,0));ev(B,FLY%(tough,bx,by,60.,hb,bv,0));run(12,.001);low=99;pos=[]
    for i in range(130):
      for g,k in zip(G,keys):ev(g,"for(const k of ['KeyW','ShiftLeft','Space'])g.K[k]=0;"+(f"g.K.{k}=1;" if k else ''))
      run(1,.033);d=ev(A,D);pos.append(d)
      if abs(d[1])<2.6:low=min(low,d[0])
    for g in G:ev(g,"for(const k of ['KeyW','ShiftLeft','Space'])g.K[k]=0")
    print('    ',n,'closest at the same height %.1f m'%low,[round(v,1) for v in pos[-1][:5]]);return low,pos
  l,q=meet('head on',-60,120,40,20,120,-40,('KeyW','KeyW'));ok('head on at full speed: no way through',l>7.5,l);ok('A stays on its side, and neither is thrown far away',ev(A,'return H.x')<ev(B,'return H.x') and q[-1][0]<90,q[-1])
  l,q=meet('hard, not tough',-60,120,40,20,120,-40,('KeyW','KeyW'),tough=0);ok('at full speed both are broken, and the wrecks do not go through each other',BOOM()==[1,1] and l>6,(BOOM(),l));run(80);[ev(g,'H.stop(true);H.tidy();H.start(%d)'%i) for i,g in enumerate(G)];run(5)
  l,q=meet('into one that hovers',-50,120,20,0,120,0,('KeyW',''));ok('one that hovers cannot be flown through',l>7.5,l)
  l,q=meet('from above',0,140,0,0,120,0,('ShiftLeft',''),0,0);ok('coming down on another one',l>7.5 and min(v[1] for v in q if v[0]<6)>2.2,(l,min(v[1] for v in q)))
  l,q=meet('over',-60,128,40,0,120,0,('KeyW',''));ok('eight metres higher one flies over freely',min(v[0] for v in q)<4 and q[-1][2]>10,(min(v[0] for v in q),q[-1][2]))
  l,q=meet('the same spot',0,120,0,0,120,0,('',''),0,0);ok('put into each other: they part',q[-1][0]>8 or abs(q[-1][1])>3.2,q[-1])
  for g in G:ev(g,"window.__n=0")
  l,q=meet('into one that hovers, hard',-60,120,45,0,120,0,('KeyW',''),tough=0);ok('rammed while hovering: both are broken',BOOM()==[1,1],BOOM());run(80);ok('and both are back on their pads',ev(A,"return Math.hypot(H.x-H.PADS[0].x,H.z-H.PADS[0].z)")<1 and ev(B,"return Math.hypot(H.x-H.PADS[1].x,H.z-H.PADS[1].z)")<1)
  for g in G:ev(g,"window.__n=0")
  l,q=meet('gently',-12,120,9,0,120,0,('',''),tough=0);ok('a gentle bump breaks nothing',BOOM()==[0,0] and l<10.6,(BOOM(),l))
  # one that stands there, nobody in it
  ev(B,"const x=-31,z=236,y=g.height(x,z);Object.assign(H,{x,z,y,h:.7});H.settle();H.stop()");run(20)
  ev(A,"const q=H.homes[1];"+FLY%(1,0,0,0,1.5708,8,0)+";H.x=q.x-22;H.z=q.z;H.y=q.y+1.5;")
  low=99
  for i in range(90):ev(A,'g.K.KeyW=1');run(1);d=ev(A,"const q=H.homes[1];return[Math.hypot(H.x-q.x,H.z-q.z),H.y-q.y]");low=min(low,d[0]) if abs(d[1])<2.6 else low
  ev(A,'g.K.KeyW=0');ok('one that is parked is solid too',low>7,low)
  for g in G:ev(g,"H.hear([0,[Math.floor(Date.now()/1000)+60,60,120,60,0,0]])")
  ev(A,"H.stop(true);H.tidy();H.start(0);window.__n=0;"+FLY%(0,47,120,60,1.5708,40,0));run(70);r=[ev(g,"return[H.homes[1].x-H.PADS[1].x,H.homes[1].z-H.PADS[1].z]") for g in G];ok('an empty one that is hit hard is back on its pad for both',BOOM()[0]==1 and abs(r[0][0])+abs(r[0][1])<1 and abs(r[1][0])+abs(r[1][1])<1,r)
  ev(A,"H.stop(true);H.tidy()");ev(B,"H.tidy()");run(5);r=ev(A,"H.start(0);g.K.Space=1;for(let i=0;i<150;i++)g.sim(.033);g.K.Space=0;return[H.x-H.PADS[0].x,H.z-H.PADS[0].z,H.y-H.PADS[0].y]");ok('from the pad it rises straight up beside the other one',abs(r[0])<2 and abs(r[1])<2 and r[2]>10,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
