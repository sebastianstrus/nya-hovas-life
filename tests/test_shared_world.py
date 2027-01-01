"""Two players share one world: traffic, broken things, passers-by. A stand-in passes the messages on. Exits with 1 if a check fails."""
import harness,sys,json,time
from playwright.sync_api import sync_playwright
src=open(harness.ROOT+'/tests/test_two_players.py').read();FAKE=src.split("FAKE='''")[1].split("'''")[0]
bad=[]
def ok(name,v,info=''):
  print('ok  ' if v else 'FAIL',name,info if not v else '');bad.append(name) if not v else None
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560})
  harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE.replace('presence:async s=>{','presence:async s=>{window.sent=(window.sent||0)+1;window.big=Math.max(window.big||0,new TextEncoder().encode(JSON.stringify(s)).length);'))
  G=[]
  def player():
    g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=60000);time.sleep(.3);G.append(g);return g
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,BR=g.BR;%s}'%js)
  def run(n=20):
    for i in range(n):
      for g in G:ev(g,'for(let i=0;i<2;i++)g.sim(.033)')
      time.sleep(.003)
  A=player();ev(A,'g.begin("free");for(let i=0;i<600;i++)g.sim(.033)')
  ids=ev(A,'const L=BR.items.filter(e=>Math.hypot(e.c[0]+30,e.c[2]-230)<160).slice(0,40);L.forEach(e=>BR.hit(e.id,8,3,e.c[0],e.c[2]));g.lamps[5].t=1;g.lamps[5].d=.3;return L.map(e=>e.id)');run(3)
  time.sleep(1.1);B=player();ev(B,'g.begin("free")');run(170)
  ok('the first player leads',ev(A,'return g.SW.host') and not ev(B,'return g.SW.host'),(ev(A,'return g.SW.debug()'),ev(B,'return g.SW.debug()')))
  T='return g.traffic.map(t=>[t.x,t.z])'
  def gap():
    a,c=ev(A,T),ev(B,T);return sorted(((p[0]-q[0])**2+(p[1]-q[1])**2)**.5 for p,q in zip(a,c))
  d=gap();ok('traffic agrees',d[int(len(d)*.8)]<4 and d[-3]<12,[round(v,1) for v in d[-12:]]);print('     gaps in metres: middle %.1f, 80%% %.1f, largest %.1f'%(d[len(d)//2],d[int(len(d)*.8)],d[-1]))
  hit='return BR.items.filter(e=>e.hit).map(e=>e.id)';a,c=ev(A,hit),ev(B,hit);ok('a newcomer sees what was broken before',set(ids)<=set(c) and set(a)==set(c),(len(a),len(c)));ok('and the fallen lamp post',ev(B,'return g.lamps[5].f>1'))
  # B breaks a fence by driving, A sees the same pieces fall the same way
  n=ev(B,'const e=BR.items.find(e=>e.kind.includes("fence")&&!e.hit)||BR.items.find(e=>!e.hit&&e.need<5);BR.hit(e.id,9.13,-4.4,e.c[0]+.3,e.c[2]);return e.id');run(12);ok('a fence broken by one falls for the other',ev(A,'return BR.items[%d].hit'%n)==1);run(90)
  M='const m=new g.T.Matrix4(),e=BR.items[%d];e.mesh.getMatrixAt(e.i,m);return m.elements.slice(12,15)'%n;a,c=ev(A,M),ev(B,M);ok('and lies in the same place',sum((p-q)**2 for p,q in zip(a,c))**.5<.6,(a,c))
  # B crashes into a car
  i=ev(B,'const t=g.traffic.find(t=>Math.abs(t.x)<350&&Math.abs(t.z)<350&&!t.hit&&t.kind!="bus"&&!t.path.deck);Object.assign(g.c,{x:t.x+Math.cos(t.a)*3.4,z:t.z-Math.sin(t.a)*3.4,vx:-Math.cos(t.a)*17,vz:Math.sin(t.a)*17,h:t.a-1.57,y:t.y});return t.i');run(10)
  C='const t=g.traffic[%d];return [t.x,t.z,t.hit,t.a]'%i;a,c=ev(A,C),ev(B,C);ok('a crash is seen by both',a[2]>0 and c[2]>0,(a,c));run(20);a,c=ev(A,C),ev(B,C);ok('and the car ends up in the same place',((a[0]-c[0])**2+(a[1]-c[1])**2)**.5<2.5,(a,c))
  ev(B,'g.place({x:300,z:-300,dx:0,dz:1})');run(230);d=gap();ok('traffic agrees again afterwards',d[int(len(d)*.8)]<4,[round(v,1) for v in d[-12:]])
  # day and night: the clock when together, the button when alone
  N='return g.S.fog.density>.002';noon,late=1798196400000,1798225200000 # 25 December 2026, 12:00 and 20:00 in Sweden
  def clock(t):
    for g in G:g.evaluate('t=>{window.__now=t}',t)
    run(20);return [ev(g,N) for g in G]
  ok('light at noon for both',clock(noon)==[False,False]);ok('dark in the evening for both',clock(late)==[True,True])
  B.click('#bnight');run(20);ok('nobody can switch it when together',[ev(g,N) for g in G]==[True,True] and 'real time' in B.inner_text('#toast'),B.inner_text('#toast'));clock(noon)
  # passers-by
  ev(A,'g.begin("walk")');ev(B,'g.begin("walk");Object.assign(me,{x:-33,z:228})');run(240)
  PD='return W.peds.filter(p=>p.on).map(p=>[p.i,p.x,p.z])';a={q[0]:q for q in ev(A,PD)};c={q[0]:q for q in ev(B,PD)};k=set(a)&set(c);d=[((a[i][1]-c[i][1])**2+(a[i][2]-c[i][2])**2)**.5 for i in k]
  ok('the same passers-by',len(k)>=len(a)-2 and len(c)<=len(k)+2 and len(k)>5 and max(d)<3 and sorted(d)[-2]<1.5,(sorted(a),sorted(c),d));ok('in the same clothes',ev(A,'return JSON.stringify(W.peds.map(p=>({...p.L,up:0})))')==ev(B,'return JSON.stringify(W.peds.map(p=>({...p.L,up:0})))'))
  B.evaluate('window.__g.W.P.openEd()');B.click('#ed nav button:nth-child(5)');B.click('#edr button:nth-child(3)');B.click('#ed .go');run(10);v=ev(A,'const p=[...P.pals.values()][0];return [p.cc,p.park]');w=ev(B,'return [W.car.x,W.car.z]');ok('the colour of a car is seen by others',v[0]==0xc4161c,v);ok('and where it is parked',v[1] and abs(v[1][0]-w[0])<.1 and abs(v[1][1]-w[1])<.1,(v,w))
  KD='return P.kids.map(k=>[k.x,k.z,k.mv&&k.mv.k])';a,c=ev(A,KD),ev(B,KD);ok('the three children are in the same place',max(((p[0]-q[0])**2+(p[1]-q[1])**2)**.5 for p,q in zip(a,c))<2.5,(a,c))
  i=ev(B,'const near=p=>Math.min(...[...W.peds.filter(o=>o.on),...P.kids,...P.pals.values()].filter(o=>o!==p&&o.x!=null).map(o=>Math.hypot(o.x-p.x,o.z-p.z)));const p=W.peds.filter(p=>p.on&&!p.mv&&near(p)>4).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];Object.assign(me,{x:p.x+.9,z:p.z,y:p.y,h:-1.57,mv:null});P.shove();return p.i');time.sleep(.2);run(5);ok('a push is seen by both',[ev(g,'return W.peds[%d].mv&&W.peds[%d].mv.k'%(i,i)) for g in G]==['oops']*2,[ev(g,'return W.peds[%d].mv'%i) for g in G])
  for g in G:g.evaluate('window.__g.render()');
  A.screenshot(path=harness.OUT+'/world_a.jpg',type='jpeg');B.screenshot(path=harness.OUT+'/world_b.jpg',type='jpeg')
  print('     largest message',[g.evaluate('window.big') for g in G],'bytes');ok('messages fit',all(g.evaluate('window.big')<1500 for g in G))
  # the leader leaves
  before=ev(B,T);A.evaluate('__bye()');A.close();G.remove(A);run(3);ok('the other one takes over without a jump',ev(B,'return g.SW.host') and sorted(((p[0]-q[0])**2+(p[1]-q[1])**2)**.5 for p,q in zip(before,ev(B,T)))[-2]<8);run(60);ok('and people keep walking',ev(B,'return W.peds.filter(p=>p.on&&p.path).length')>4)
  B.click('#bnight');B.click('#skyw [data-v=night]');run(3);ok('alone the button works',ev(B,N));run(40);ok('and stays that way',ev(B,N));B.click('#skyw [data-v=day]');B.click('#skyw header button')
  C=player();ev(C,'g.begin("free")');run(120);G2=[B,C];a,c=ev(B,hit),ev(C,hit);ok('the next newcomer gets it all as well',set(a)==set(c),(len(a),len(c)))
  # mending: nobody near for three minutes
  ev(B,'for(const [k,v] of g.SW.brokenAt)g.SW.brokenAt.set(k,v-400);W.quit();g.place({x:-400,z:-500,dx:0,dz:1})');ev(C,'g.place({x:-400,z:-480,dx:0,dz:1})');run(420);a,c=ev(B,hit),ev(C,hit);ok('things get mended for everybody',len(a)<45 and abs(len(a)-len(c))<=8,(len(a),len(c)))
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
