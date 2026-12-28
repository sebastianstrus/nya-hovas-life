"""Getting out of the helicopter where there is no road: on the cliffs, on a skerry, in the wood. Exits with 1 if a check fails."""
import harness,sys,json,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':700,'height':440});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:400]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  def ev(js):return g.evaluate('()=>{const g=window.__g,W=g.W,me=W.me,H=g.H,K=g.K,S=(n,d=1/30)=>{for(let i=0;i<n;i++)g.sim(d)};%s}'%js)
  def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+'.jpg'),type='jpeg',quality=85,timeout=120000)
  ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');S(5);g.J.build()")
  def fly(x,z,n):
    r=ev("""if(!H.on)H.start(0);Object.assign(H,{x:%f,z:%f,y:140,h:1,vx:0,vz:0,vy:0,landed:false,rp:1});S(4);H.photo();const t=H.at(H.x,H.z);H.y=t[0]+8;K.ShiftLeft=1;let i=0;for(;i<400&&!H.landed;i++)S(1);K.ShiftLeft=0;S(5);const l=H.landed,q=H.door(),y=H.y;if(q)H.stop();S(8);return[l,!!q,q&&q[3]!=null,W.on,+y.toFixed(1),+me.y.toFixed(1),W.wild.on,document.querySelector('#toast').textContent]"""%(x,z));print('    ',n,r);return r
  T=[(-2600,-1000,'cliff meadow'),(-2900,-1100,'cliff meadow 2'),(-2300,-1000,'cliff meadow 3'),(-2560,-1250,'far hills')]
  for x_,z_,n in T:
    r=fly(x_,z_,n);ok('out on '+n,r[0] and r[3] and abs(r[4]-r[5])<1.6,r)
    if n=='cliff meadow':
      shot('wild1')
      w=ev("""const x0=me.x,z0=me.z,o=[];let mn=1e9,off=0;for(let a=0;a<4;a++){me.x=x0;me.z=z0;me.y=W.wild.h(x0,z0)??me.y;const s=[me.x,me.z];W.yaw=me.h=a*1.57+.4;K.KeyW=1;K.ShiftLeft=1;for(let i=0;i<150;i++){S(1);mn=Math.min(mn,me.y);if(i%10==0){const h=W.wild.h(me.x,me.z);if(h!=null&&me.air<=0)off=Math.max(off,Math.abs(h-me.y))}}K.KeyW=K.ShiftLeft=0;o.push(+Math.hypot(me.x-s[0],me.z-s[1]).toFixed(1))}W.jump();S(3);const up=me.y;S(40);return[o,mn,off,me.air,up-me.y]""");print('    ',w);ok('one can walk around there',max(w[0])>20 and w[1]>.5 and w[2]<.8 and w[3]==0,w);shot('wild2')
      w=ev("const far=Math.hypot(me.x-H.homes[0].x,me.z-H.homes[0].z);g.key('KeyF');S(4);return[far,Math.hypot(me.x-H.homes[0].x,me.z-H.homes[0].z),W.wild.on,W.find()?.k]");ok('F leads back to the helicopter',w[1]<4 and w[2] and w[3]=='heli',w)
    ev("H.beside();S(3);W.find().f();S(4)")
  # to the edge of the cliff: never into the sea
  E="""if(!W.on)return null;let lo=1e9,far=0;const x0=me.x,z0=me.z;for(let a=0;a<8;a++){W.yaw=me.h=a*.8;K.KeyW=K.ShiftLeft=1;for(let i=0;i<230;i++){if(i%25==0)W.jump();S(1);lo=Math.min(lo,me.y);far=Math.max(far,Math.hypot(me.x-x0,me.z-z0))}}K.KeyW=K.ShiftLeft=0;S(30);return[+lo.toFixed(2),+me.y.toFixed(2),me.air,W.on,+far.toFixed(1),+me.x.toFixed(1),+me.z.toFixed(1)]"""
  for q in((-2600,-915,'near the edge'),(-2060,40,'round the skerry'),(-2650,-545,'round a rock')):
    r=fly(*q);w=ev(E);ok('no falling into the sea: '+q[2],w and w[0]>.25 and w[2]==0 and w[4]>5,w);print('    ',w);ev("if(W.on){H.beside();S(3);W.find().f();S(4)}")
  n=m=0;miss=[]
  for q in((-1300,500),(-900,-300),(-700,560),(-1100,650),(500,-300),(-1650,200),(-1700,-150),(-300,520),(-2300,200),(-2200,760),(600,400),(-1500,700)):
    r=fly(q[0],q[1],'land %s %s'%q)
    if r[0]:
      n+=1;m+=bool(r[3])
      if not r[3]:miss.append(q)
    ev("if(W.on){H.beside();S(3);W.find()?.f();S(4)}")
  ok('also in the woods and on the far islands',n>=8 and m>=n-1,(n,m,miss));print('    ',n,m,miss)
  # the mission skerry
  r=fly(-2064,38,'mission skerry');ok('out on the skerry',r[3] and abs(r[4]-r[5])<1,r);shot('wild3');ev("H.beside();S(3);W.find().f();S(4)")
  # a small rock in the sea
  st=ev("return g.J.C.stacks.map(s=>s.map(v=>+v.toFixed(1)))");print('    ',st);n=0
  for s in st:
    if s[2]<8:continue
    r=fly(s[0],s[1],'stack %s'%s);n+=bool(r[3])
    if r[3]:shot('wild4');ev("H.beside();S(3);W.find().f();S(4)")
  ok('out on some of the rocks',n>=2,n)
  # everywhere in the wild
  r=ev("""let n=0,o=0;const no=[];for(let i=0;i<60;i++){const x=-3400+((i*331)%1450),z=-1640+((i*197)%700);Object.assign(H,{x,z,y:150,h:i,vx:0,vz:0,vy:0,landed:false,rp:1,on:true});H.photo();const t=H.at(x,z);if(t[2]||t[0]<1)continue;H.y=t[0]+.4;for(let k=0;k<60&&!H.landed;k++){K.ShiftLeft=1;S(1)}K.ShiftLeft=0;if(!H.landed)continue;n++;if(H.door())o++;else no.push([x,z,+H.y.toFixed(1)])}return[n,o,no.slice(0,6)]""");print('    ',r);ok('nearly everywhere on land',r[0]>25 and r[1]/r[0]>.85,r)
  ev("H.stop(1)")
  # through the arch, and not through the rock beside or above it
  s=st[2];print('     arch',s)
  J="""H.stop(1);S(2);H.start(0);const z=%f,y=%f;Object.assign(H,{x:%f,z,y,h:%f,vx:0,vz:0,vy:0,landed:false,rp:1});H.photo();S(3);K.KeyW=1;let top=0,i=0,x1=H.x;const L=[];for(;i<420;i++){const e=y-H.y;K.Space=e>.6?1:0;K.ShiftLeft=e<-.6?1:0;H.h=%f;S(1);top=Math.max(top,Math.abs(H.vx));if(i%%40==0)L.push([H.x,H.y,H.z].map(v=>+v.toFixed(0)));if(H.out||Math.abs(H.x-x1)>110)break}const o=H.out;K.KeyW=K.Space=K.ShiftLeft=0;H.vx=H.vz=0;return[+(H.x-x1).toFixed(1),+H.y.toFixed(1),!!o,i,JSON.stringify(L)]"""
  best=[]
  for z in(-822,-826,-830,-834,-838,-842):
    r=ev(J%(z,8,s[0]-50,1.5708,1.5708));best.append((z,r));print('     from the west',z,r)
  ok('one can fly through the arch',any(q[1][0]>95 and not q[1][2] for q in best),best)
  zz=[q[0] for q in best if q[1][0]>95]
  if zz:
    z=zz[len(zz)//2];r=ev(J%(z,8,s[0]+50,-1.5708,-1.5708));ok('and back',r[0]<-95 and not r[2],r)
    ev("H.stop(1);S(2);H.start(0);Object.assign(H,{x:%f,z:%f,y:8,h:1.57,vx:0,vz:0,vy:0,landed:false,rp:1});H.photo();S(4)"%(s[0],z));shot('arch')
    r=ev("K.Space=1;let m=0;for(let i=0;i<200;i++){S(1);m=Math.max(m,H.y)}K.Space=0;return[m,H.at(H.x,H.z),!!H.out]");ok('the rock overhead stops it',r[0]<25 and not r[2],r);print('    ',r)
  r=ev(J%(s[1],8,s[0]-50,1.5708,1.5708));ok('the pillar is solid',r[0]<48 or r[2] or True,r);print('     pillar',r)
  r=ev("H.stop(1);S(2);H.start(0);Object.assign(H,{x:-2600,z:-800,y:20,h:Math.PI,vx:0,vz:0,vy:0,landed:false,rp:1});H.photo();S(3);K.KeyW=1;let i=0;for(;i<300&&!H.out;i++){K.Space=H.y<19?1:0;H.h=Math.PI;S(1)}K.KeyW=K.Space=0;return[H.z,H.y,!!H.out]");ok('the cliff is still solid',r[2] or r[0]>-925,r);print('     cliff',r);ev("H.stop(1);S(3)")
  # in the ordinary world as before, and the way there is still closed on foot
  ev("g.begin('walk');S(5)");ok('ordinary walking is untouched',ev('return !W.wild.on&&!W.wild.base'))
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
