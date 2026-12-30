# the two missions at Oxsjön, played from the first word to the prize: sausages on the fire, and six arrows at three targets
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
PRE='''()=>{const g=window.__g,W=g.W,me=W.me,MI=g.MI,E=MI.errands,run=n=>{for(let i=0;i<n;i++)g.sim(1/60)},at=(x,z,h=0)=>{Object.assign(me,{x,z,h,v:0,air:0,vy:0});me.y=g.height(x,z,99);W.yaw=h},won=k=>!!JSON.parse(localStorage.nhMis||'{}')[k],talk=k=>{const o=MI.G[k].o;at(o.x+1.4*Math.sin(o.h0),o.z+1.4*Math.cos(o.h0),o.h0+Math.PI);run(3);W.act();const L=[];for(let i=0;i<6&&W.dlg();i++){L.push(document.querySelector('#talk span').textContent);W.next();run(1)}return[MI.cur?.id,L]};'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);E=lambda js:g.evaluate(PRE+js+'}')
  def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+'.jpg'),type='jpeg',quality=85,timeout=120000)
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(4)")
  r=E("return talk('grill')");ok('Sture asks for help',r[0]=='grill' and len(r[1])==2 and 'Sture' in r[1][0],r)
  r=E("const P=g.LK.GR,o=[];at(P.wood[0],P.wood[1],0);run(3);o.push(W.find().k);W.act();run(3);o.push(me.carry);at(P.x+1.7,P.z+1.3,0);run(3);o.push(W.find().k);W.act();run(3);o.push(MI.cur.s);return o");ok('wood on the fire',r==['wood',1,'lay',2],r)
  r=E("run(60);const n=MI.cur.n,s=E.saus.map(s=>s.s);W.act();run(2);return[n,E.saus.map(s=>s.s).join()===s.join()]");ok('a pale one cannot be turned',r==[0,True],r)
  r=E("for(let i=0;i<900&&!MI.cur.b;i++)run(1);return[MI.cur.b,MI.cur.n]");ok('and one that is forgotten burns',r==[1,0],r)
  r=E("let t=0;for(;t<6000&&MI.cur.s===2;t++){run(1);const s=E.saus.filter(s=>s.s<2).sort((a,b)=>b.k-a.k)[0];if(s&&s.k>.62)W.act();if(t===400)window.__x=1}return[MI.cur.s,MI.cur.n,Math.round(t/60)]");ok('four golden brown sausages',r[0]==3 and r[1]==4 and r[2]<60,r)
  r=E("const q=MI.cur,o=E.guests[0];at(o.x+1.2,o.z+.8,0);run(3);W.act();const w=[...document.querySelectorAll('#pick .o button')].find(b=>b.dataset.k!==o.want);w.click();run(2);return[q.g,o.fed]");ok('the wrong sauce is sent back',r==[0,0],r)
  r=E("for(const o of E.guests){at(o.x+Math.sin(o.h0)*1.3,o.z+Math.cos(o.h0)*1.3,0);run(3);W.act();const b=[...document.querySelectorAll('#pick .o button')].find(b=>b.dataset.k===o.want);b?.click();run(5)}return[MI.cur,won('grill')]");ok('everybody has eaten',r==[None,True],r)
  r=E("return talk('bow')");ok('Ylva lends a bow',r[0]=='bow' and len(r[1])==2,r)
  AIM='''const A=E.aim,fire=(ox,oz)=>{const q=MI.cur,T=E.targets[Math.min(2,Math.floor(q.i/2))],n=q.i;run(2);W.act();for(let i=0;i<150;i++){const ex=1391.4,ez=-487,ey=g.height(1391.4,-487)+1.56*Math.max(.86,me.L.size),d=T.x-.1-ex,ph=Math.asin(Math.max(-1,Math.min(1,T.dz/(1.35*Math.max(.05,T.am||.1))))),v=(T.dz-(T.o??T.dz))*60;T.o=T.dz;const z=T.z+T.dz+(T.sw?v*.55:0)+oz,y=T.y+ox;W.yaw=Math.atan2(d,z-ez)+A.x;W.pitch=-Math.atan2(y-ey,Math.hypot(d,z-ez))+A.y;run(1)}W.act();for(let i=0;i<200&&MI.cur===q&&q.i===n&&!(q.wait>0);i++)run(1);return q.last};'''
  r=E(AIM+"at(1391,-486.5,1.57);run(3);const k=W.find().k;W.act();run(3);const o=[];for(let i=0;i<6;i++)o.push(fire(1.4,0));run(3);const q=MI.cur;const p=q.p;run(150);return[k,A.on,o,p,q.i,q.p,!!MI.cur]");ok('six bad arrows: one more try',r[0]=='bow' and r[3]<30 and r[4]==0 and r[6],r)
  r=E(AIM+"const o=[];for(let i=0;i<5;i++)o.push(fire(0,0));return[A.on,o,MI.cur.p]");shot('bow_hits');ok('a steady hand hits the middle',min(r[1][:4])>=8 and r[2]>=30,r)
  r=E(AIM+"fire(0,0);const p=MI.cur?.p;run(150);return[p,MI.cur,won('bow'),A.on,me.fix??null,W.aim??null,document.querySelector('#aim').hidden]");ok('and the hat is won',r[1] is None and r[2] and not r[3] and r[4] is None and r[5] is None and r[6],r)
  r=E("MI.start('bow');at(1391,-486.5,1.57);run(3);W.act();run(3);const a=E.aim.on;MI.stop();run(3);const h=me.x;g.K.KeyW=1;run(60);g.K.KeyW=0;return[a,E.aim.on,Math.abs(me.x-h)]");ok('one can stop in the middle and walk away',r[0] and not r[1] and r[2]>1,r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
