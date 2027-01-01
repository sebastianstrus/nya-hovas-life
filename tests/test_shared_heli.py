"""Two players, one pair of helicopters: where one leaves a machine the other sees it and can fly on. Exits with 1 if a check fails."""
import harness,sys,json,time,re
from playwright.sync_api import sync_playwright
FAKE=re.search(r"FAKE='''(.*?)'''",open(harness.ROOT+'/tests/test_two_players.py').read(),re.S).group(1)
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':640,'height':400});G=[];harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE);x.add_init_script("{const D=Date,h=new D().getUTCHours(),k=(22-h)*36e5,N=D.now.bind(D);D.now=()=>N()+k;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now())}};window.Date.now=D.now}") # in company the time of day is the real one, so it is always ten in the evening here
  def join(n):
    g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.on('console',lambda m:ok('state fits',False,m.text) if 'too big' in m.text else None);g.add_init_script("localStorage.nhMe=JSON.stringify(%s)"%json.dumps({'g':1,'a':0,'sk':1,'h':6,'hc':4,'gl':0,'t':4,'tc':8,'b':0,'bc':6,'sc':9,'ht':0,'hh':0,'bk':1,'kc':5,'n':n,'p':1}));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);ev(g,'g.begin("walk");');G.append(g);return g
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,H=g.H;%s}'%js)
  def run(n=20,dt=.033):
    for i in range(n):
      for g in G:ev(g,'g.sim(%f)'%dt)
      time.sleep(.004)
  A=join('Alva');B=join('Hugo');run(20)
  ok('they see each other',ev(A,'return P.pals.size')==1 and ev(B,'return P.pals.size')==1)
  ev(A,'H.start(0);');run(15);ok('while it flies the other does not see it on the pad',ev(B,'return !H.crafts[0].G.visible&&[...P.pals.values()][0].m=="h"'))
  spot=ev(A,'const x=-31,z=236,y=g.height(x,z);Object.assign(H,{x,z,y,h:.7});H.settle();const r=H.stop();return[r,H.homes[0].x,H.homes[0].y,H.homes[0].z,H.on]');run(20)
  r=ev(B,'const q=H.homes[0];return[q.x,q.y,q.z,q.h]');ok('left by one, seen by the other in the same place',spot[0] and not spot[4] and abs(r[0]-spot[1])<.02 and abs(r[2]-spot[3])<.02 and abs(r[1]-spot[2])<.02,(spot,r))
  r=ev(B,'const q=H.homes[0];Object.assign(me,{x:q.x+2.4,z:q.z,y:g.height(q.x+2.4,q.z)});W.snap();g.sim(.03);const f=W.find();const k=f&&f.k,v=H.crafts[0].G.visible;if(k=="heli")f.f();return[k,v,H.on,H.k]');ok('and the other can fly on with it',r==['heli',True,True,0],r)
  run(15);ok('then it is gone for the first one',ev(A,'return !H.crafts[0].G.visible&&!H.homes.some((q,k)=>k==0&&W.find()?.k=="heli")'))
  ev(B,'const x=-200,z=-60,y=g.height(x,z);Object.assign(H,{x,z,y,h:2});H.settle();H.stop()');run(20);r=ev(A,'return[H.homes[0].x,H.homes[0].z,H.crafts[0].G.visible]');ok('the newest place counts',abs(r[0]+200)<.1 and abs(r[1]+60)<.1 and r[2],r)
  # the searchlight at night
  for q in G:ev(q,"g.SKYW.choose({t:'night',w:'clear'})")
  ev(A,"const q=H.homes[1];H.start(1);Object.assign(H,{x:-30,y:g.height(-30,215)+24,z:200,h:0,rp:1,landed:false,vx:0,vz:0,vy:0})");ev(B,"Object.assign(me,{x:-28,z:262});me.y=g.height(-28,262);W.yaw=Math.PI;W.pitch=-.05;W.snap()");run(25)
  L="const o=[...H.others.values()][0];if(!o)return null;let l=null;o.G.traverse(q=>{if(q.isSpotLight)l=q});return[!!(o.beam&&o.beam.visible),o.bs&&o.bs.visible,!!l,l&&+l.intensity.toFixed(1),o.bs&&o.bs.position.toArray().map(v=>+v.toFixed(1))]"
  r=ev(B,L);ok('a friend on foot sees the searchlight, and it lights the ground',r and r[0] and r[1] and r[2] and r[3]>0,r);print('    ',r)
  ev(B,"g.render()");B.screenshot(path=harness.ROOT+'/tests/out/searchlight.jpg',type='jpeg',quality=88,timeout=120000)
  ev(B,"document.querySelector('#hud').style.display=document.querySelector('#wui').style.display='none';g.free(-72,g.height(-30,215)+7,262,-28,g.height(-30,215)+13,214);g.render()");B.screenshot(path=harness.ROOT+'/tests/out/searchlight2.jpg',type='jpeg',quality=88,timeout=120000);ev(B,"document.querySelector('#hud').style.display=document.querySelector('#wui').style.display=''")
  ev(B,"W.car={x:me.x,z:me.z,y:me.y,h:0};W.enter()");run(6);r=ev(B,L);ok('from a car the beam is seen too, and the car has its own lamp back',r[0] and r[1] and not r[2],r)
  ev(A,"H.x=-30;H.z=200;H.y=g.height(-30,200);H.settle();H.stop();H.homes[1]={...H.PADS[1]}");run(12);r=ev(B,"let n=0;g.S.traverse(q=>{if(q.isSpotLight)n++});return[H.others.size,n]");ok('gone when he has landed',r[0]==0 and r[1]>=1,r)
  for q in G:ev(q,"g.SKYW.choose({t:'day',w:'clear'});if(!W.on)W.leave()")
  # an aeroplane: the other sees the right one fly, and finds it where it was left
  ev(A,"H.start(4);H.place(900,120,300,1);H.vx=30;H.vz=20");run(20);r=ev(B,"const o=[...H.others.values()][0],p=[...P.pals.values()][0];return[!!o?.plane,o?.k,p.kv,p.m,H.crafts[4].G.visible,Math.hypot(p.x-o.G.position.x,p.z-o.G.position.z)<40]");ok('a friend in a plane',r==[True,4,4,'h',False,True],r)
  ev(A,"const q=H.PADS[4];Object.assign(H,{x:q.x+20,z:q.z-30,y:q.y,h:.4});H.settle();H.stop()");run(20);r=ev(B,"const q=H.homes[4],p=H.PADS[4];return[q.x-p.x,q.z-p.z,H.others.size]");ok('the plane stands where he left it, for both',abs(r[0]-20)<.1 and abs(r[1]+30)<.1 and r[2]==0,r)
  C=join('Maja');run(20);r=ev(C,'return[H.homes[0].x,H.homes[0].z,H.homes[1].x]');ok('who comes later sees it there too',abs(r[0]+200)<.1 ,r)
  ev(C,'H.call(0)');run(8);ok('called back: all see it come',ev(A,'return !!H.coming[0]') and ev(B,'return !!H.coming[0]'));run(330);r=[ev(g,'return[H.homes[0].x,H.homes[0].z,!!H.coming[0]]') for g in G];ok('and land',all(q==r[0] and not q[2] and abs(q[1]-713.4)<1 for q in r),r)
  print('state bytes',ev(A,'return JSON.stringify(H.told()).length'));b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
