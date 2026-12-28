"""Two players in the gym: they meet inside, and through the walls nobody is seen. Exits with 1 if a check fails."""
import harness,sys,json,time,re
from playwright.sync_api import sync_playwright
FAKE=re.search(r"FAKE='''(.*?)'''",open(harness.ROOT+'/tests/test_two_players.py').read(),re.S).group(1)
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':300,'height':200});G=[];harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE)
  def join(n):
    g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.on('console',lambda m:ok('state fits',False,m.text) if 'too big' in m.text else None);g.add_init_script("localStorage.nhMe=JSON.stringify(%s)"%json.dumps({'g':1,'a':0,'sk':1,'h':6,'hc':4,'gl':0,'t':4,'tc':8,'b':0,'bc':6,'sc':9,'ht':0,'hh':0,'bk':1,'kc':5,'n':n,'p':1}));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);ev(g,'g.begin("walk");');G.append(g);return g
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,H=g.H;%s}'%js)
  def run(n=20,dt=.033):
    for i in range(n):
      for g in G:ev(g,'g.sim(%f)'%dt)
      time.sleep(.004)
  A=join('Alva');B=join('Hugo');run(20)
  A_="g.GYM.enter(true);me.z+=0"
  ev(A,A_);run(20);r=ev(B,'const p=[...P.pals.values()][0];return[p.y,p.lb.hidden]');ok('one inside: the other is told, and sees no name through the wall',abs(r[0]-12)<.2 and r[1],r)
  ev(B,'g.GYM.enter(true);me.x+=1.2');run(25);r=ev(B,'const p=[...P.pals.values()][0];return[Math.hypot(p.x-me.x,p.z-me.z),Math.abs(p.y-me.y),W.find()?.k]');ok('both inside: they stand by each other and can high five',.3<r[0]<2.2 and r[1]<.1 and r[2] in('five','gymOut'),r)
  ev(A,'g.GYM.leave(true)');run(20);r=ev(B,'const p=[...P.pals.values()][0];return[p.y,p.lb.hidden]');ok('one goes out again',r[0]>30 and r[1],r);b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
