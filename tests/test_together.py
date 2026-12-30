# two players: a friend's bus, a parked car that is pushed, lamp posts that go dark and take their posters along, and the weather when a friend leaves
import harness,sys,json,time,re
from playwright.sync_api import sync_playwright
FAKE=re.search(r"FAKE='''(.*?)'''",open(harness.os.path.join(harness.os.path.dirname(harness.os.path.abspath(__file__)),'test_two_players.py')).read(),re.S).group(1)
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x,flush=True);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':520});G=[]
  harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE)
  for n in('Alva','Hugo'):
    g=x.new_page();g.on('pageerror',lambda e:chk('no script error',False,str(e)+(e.stack or '')[:300]));g.add_init_script("localStorage.nhMe=JSON.stringify({n:'%s',p:1})"%n);g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);G.append(g)
  A,B=G
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,c=g.c,pal=[...P.pals.values()][0];%s}'%js)
  def run(n=20,dt=.033):
    for i in range(n):
      for g in G:ev(g,'g.sim(%f)'%dt)
      time.sleep(.004)
  def pic(g,n):ev(g,'g.render()');g.screenshot(path=harness.OUT+'/p_%s.jpg'%n,type='jpeg')
  time.sleep(.4)
  for g in G:ev(g,'g.SKYW.choose({t:"day",w:"clear"},true);g.begin("walk")')
  run(8)
  # ---- the parked car: Alva stands beside hers, Hugo drives into it
  S0=ev(A,'const a=g.rdAt?0:0;return [W.car.x,W.car.z,W.car.h]');print('car',S0)
  ev(A,'const q=W.car;Object.assign(me,{x:q.x-Math.cos(q.h)*6,z:q.z+Math.sin(q.h)*6});W.snap()');ev(B,'const q=[%f,%f,%f];W.quit();Object.assign(c,{x:q[0]-Math.sin(q[2])*11,z:q[1]-Math.cos(q[2])*11,h:q[2],vx:Math.sin(q[2])*11,vz:Math.cos(q[2])*11})'%tuple(S0));run(6)
  see=ev(B,'return [pal.m,pal.park,pal.hid]');chk('Hugo sees the parked car',see[1] and not see[2],see)
  seen=[]
  for i in range(40):run(1);seen.append(ev(B,'const o=P.autos()[0];return o?[o.x,o.z,o.h]:null'))
  mid=ev(A,'return [W.car.x,W.car.z,W.car.h]');run(60);S1=ev(A,'return [W.car.x,W.car.z,W.car.h,me.x,me.z,g.car?g.car.position.x:0]')
  d=lambda a,b:((a[0]-b[0])**2+(a[1]-b[1])**2)**.5
  chk('it was pushed',.8<d(S0,S1)<25,round(d(S0,S1),2));st=ev(B,'const o=P.autos()[0];return [o.x,o.z,o.h]');chk('both see it in the same place',d(st,S1)<.15,round(d(st,S1),3))
  chk('smooth on the screen of the one who hits',max(d(seen[i],seen[i+1]) for i in range(39))<1,round(max(d(seen[i],seen[i+1]) for i in range(39)),2))
  run(30);S2=ev(A,'return [W.car.x,W.car.z]');chk('and it comes to rest',d(S1,S2)<.01);chk('Alva stays where she is',ev(A,'return W.on'))
  M=ev(A,'let o=null;g.S.traverse(m=>{if(m.isGroup&&Math.hypot(m.position.x-W.car.x,m.position.z-W.car.z)<.05&&m.children.length>3)o=1});return o');chk('her own picture of the car moved too',M==1,M)
  ev(A,'const q=W.car;W.yaw=me.h=Math.atan2(q.x-me.x,q.z-me.z);W.snap()');run(2);pic(A,'push_a');ev(B,'c.vx=c.vz=0');pic(B,'push_b')
  # ---- the bus
  ev(A,'g.busMode(1,W)');run(8);r=ev(B,'return [pal.bus,P.autos()[0]&&P.autos()[0].bus]');chk('a parked bus is a bus',r[0] and r[1],r)
  ev(A,'W.quit()');run(10);ev(A,'const o=[...P.pals.values()][0];');ev(B,'Object.assign(c,{x:pal.x-Math.sin(pal.h+.6)*17,z:pal.z-Math.cos(pal.h+.6)*17,h:pal.h+.6,vx:0,vz:0})')
  ev(A,'c.vx=Math.sin(c.h)*3;c.vz=Math.cos(c.h)*3');run(10);r=ev(B,'return [pal.m,pal.bus]');chk('a bus being driven is a bus',r==['d',True],r);run(15);pic(B,'bus_b')
  ev(A,'g.busMode(0,W)');run(8);chk('and then a car again',not ev(B,'return pal.bus'));pic(B,'bus_after')
  # ---- weather: Alva had chosen day long ago; it is night by the clock
  for g in G:ev(g,'g.WX.t=0')
  before=ev(A,'return [g.SKYW.pick.t,g.SKYW.st.el]');chk('the old choice is forgotten while together',before[0]=='natural',before)
  ev(A,'g.SKYW.golden(true);g.SKYW.golden(false);document.getElementById("bnight").click();');chk('the button waits while together',ev(A,'return !g.SKYW.isOpen'))
  B.evaluate('__bye()');time.sleep(.3);G.pop();B.close();A.bring_to_front();run(40);after=ev(A,'return [g.SKYW.pick.t,g.SKYW.st.el,P.pals.size]')
  chk('the light stays when the friend leaves',after[2]==0 and abs(after[1]-before[1])<1,[before,after])
  ev(A,'g.SKYW.choose({t:"night",w:"clear"})');run(3);chk('and alone the button works',ev(A,'return g.SKYW.st.el<-10'))
  # ---- lamps and posters
  r=ev(A,'''const L=W.posters.map(p=>p.L),l=L[0];if(!W.on)W.on||g.begin('walk');window.__l=l;return [l.x,l.z,l.a]''');print('lamp',r)
  cam='const l=window.__l,u=l.x+Math.sin(l.a+1)*11,w=l.z+Math.cos(l.a+1)*11;g.free(u,g.walkH(u,w)+4,w,l.x,g.walkH(l.x,l.z)+2,l.z);'
  run(5);ev(A,cam);pic(A,'lamp1');y0=ev(A,'return W.posters[0].y');ev(A,'const l=window.__l;l.t=1;l.d=.6');run(50);ev(A,cam);pic(A,'lamp2')
  y1=ev(A,'const p=W.posters[0];return [p.y,p.x-p.L.x,p.z-p.L.z,g.walkH(p.x,p.z),!!p.L.off]');chk('the poster lies on the ground with its post',y1[0]<y0-1 and y1[0]>y1[3]-.05 and y1[4],[y0,y1])
  ev(A,'window.__l.up=1;window.__l.f=0');run(4);ev(A,cam);pic(A,'lamp3');y2=ev(A,'const p=W.posters[0];return [p.y,!!p.L.off]');chk('and stands again with it',abs(y2[0]-y0)<.001 and not y2[1],y2)
  for i,(X,Z) in enumerate([(10,700),(-420,300)]):
    ev(A,'let b=1e9;for(const l of g.lamps){const d=Math.hypot(l.x-(%d),l.z-(%d));if(d<b){b=d;window.__l=l}}Object.assign(me,{x:window.__l.x+5,z:window.__l.z+5});W.snap()'%(X,Z));run(3)
    ev(A,cam);pic(A,'far%d_1'%i);ev(A,'const l=window.__l;l.t=1;l.d=.6');run(50);ev(A,cam);pic(A,'far%d_2'%i)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
