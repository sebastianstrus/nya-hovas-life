"""Every star can be reached, the last one turns the car into gold, and other players see it. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
FAKE='''window.__still=1;window.__pals=1;window.claude={use:async()=>({onConnection:f=>setTimeout(()=>f(true),5),onPeers:f=>{window.push=l=>f({peers:[{sameTab:true,peer:'zz',presence:{}},...l]});setTimeout(()=>push([]),5)},presence:async s=>{window.sent=s}})}'''
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':600});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script(FAKE)
  g=x.new_page();g.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));go=lambda:(g.goto('http://127.0.0.1:8123/index.html'),g.wait_for_function('window.__g',timeout=90000),g.wait_for_timeout(300))
  go();q=g.evaluate('''()=>{const g=__g,P=g.W.P,s=P.STARS[4];g.begin('free');g.place({x:s[0],z:s[1],dx:1,dz:0},-999);g.c.x=s[0];g.c.z=s[1];for(let i=0;i<30;i++)g.sim(1/60);const a=P.got.size;g.MAP.open();const o=g.MAP.isOpen,l=P.starList();g.MAP.close();return[a,o,l.left.length,l.n,g.MAP.isOpen]}''');ok('from the car a star is seen but not taken, and the map opens',q==[0,True,50,50,False],q)
  go();R=g.evaluate('''()=>{const g=__g,W=g.W,P=W.P,me=W.me;g.begin('walk');for(let i=0;i<5;i++)g.sim(.03);const miss=[],before=document.getElementById('toast');let early=0;
   P.STARS.forEach((q,i)=>{const n=P.got.size;let hit=0;for(let k=0;k<8&&!hit;k++){const a=k*.785,x=q[0]+Math.sin(a)*2.2,z=q[1]+Math.cos(a)*2.2;me.x=x;me.z=z;me.y=g.height(x,z,q[2]+1);me.v=0;me.kx=me.kz=0;for(let j=0;j<60&&!hit;j++){W.yaw=me.h=Math.atan2(q[0]-me.x,q[1]-me.z);g.K.KeyW=1;g.sim(.033);hit=P.got.size>n}}if(!hit)miss.push([i,q[0],q[1]]);if(P.got.size===P.STARS.length-1)early=JSON.parse(localStorage.nhMe||'{}').cc});g.K.KeyW=0;return{n:P.STARS.length,got:P.got.size,miss,early,cc:JSON.parse(localStorage.nhMe).cc}}''')
  ok('every star can be collected on foot',R['got']==R['n'] and R['n']==50,R);ok('the last star gives the golden car',R['cc']==12 and R['early']!=12)
  g.wait_for_timeout(1700);print(g.evaluate("document.getElementById('toast').textContent"));g.evaluate('for(let i=0;i<8;i++)__g.sim(.033)');ok('the others are told',str(g.evaluate('window.sent.l')).split('.')[15]=='12',g.evaluate('window.sent.l'))
  go();ok('the car is still gold next time',g.evaluate('__g.HERO.mats.paint.metalness')>.8)
  g.evaluate('localStorage.nhStars="[1,2]"');go();ok('no gold without the stars',g.evaluate('__g.HERO.mats.paint.metalness')<.5);b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
