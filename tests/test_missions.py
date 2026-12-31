"""The five missions from talk to prize, the pizzas that go cold, and the progress page. Exits with 1 if a check fails."""
import harness,sys,json,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:400]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  def ev(js):return g.evaluate('()=>{const g=window.__g,W=g.W,me=W.me,H=g.H,M=g.MI,c=g.c,S=(n,d=1/30)=>{for(let i=0;i<n;i++)g.sim(d)};const at=(x,z,y)=>{Object.assign(me,{x,z,v:0,vy:0,air:0,kx:0,kz:0});me.y=g.height(x,z,y);};const to=k=>{const o=M.G[k].o;at(o.x+Math.sin(o.h0)*1.8,o.z+Math.cos(o.h0)*1.8,o.y>47?60:undefined);S(4)};const talk=k=>{to(k);const f=W.find();const n=f&&f.name;if(f)f.f();const L=[];while(W.dlg()){L.push(document.querySelector("#talk span").textContent);W.next()}S(2);return [n,L.length,M.cur&&M.cur.id]};const car=(x,z)=>{if(W.on){W.car={x:me.x+1,z:me.z,y:me.y,h:0};W.enter()}g.place({x,z,dx:0,dz:-1});S(3)};%s}'%js)
  def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+'.jpg'),type='jpeg',quality=85,timeout=120000)
  ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');S(5)")
  ok('nothing done at first',ev('return M.percent()')==0 and g.inner_text('#bprog')=='0%',ev('return M.percent()'))
  # 1 ten pizzas
  r=ev("return talk('pizza')");ok('Luca hands over the pizzas',r==['Luca',2,'pizza'],r)
  r=ev("const t0=M.cur.t;S(60);return[t0,M.cur.t,M.goal.w,document.querySelector('#mis').innerText]");ok('the clock waits for the car',r[0]==r[1] and 'car' in r[2],r);shot('mis_pizza')
  r=ev("const u=M.cust;car(u.x+30,u.z);S(3);const a=M.cur.t<M.cur.T;W.leave();at(u.x+Math.sin(1)*1.8,u.z+Math.cos(1)*1.8,u.y+1);W.yaw=me.h=1+Math.PI;W.snap();S(12);const f=W.find();return[a,f&&f.k,f&&f.name]");ok('a guest can be given one on foot',r[0] and r[1]=='give',r);shot('mis_give')
  r=ev("W.find().f();S(4);return[M.cur.i,M.cur.hot,document.querySelector('#mis').innerText]");ok('then comes the next address',r[0]==1 and r[1]==1 and '2 of 10' in r[2],r)
  r=ev("""const o=[];while(M.cur&&M.cur.id==='pizza'&&o.length<12){const u=M.cust,cl=g.cell(u.x,u.z)&(16|128),i=M.cur.i,T0=Math.round(M.cur.T);let q=null;for(let a=0;a<24&&!q;a++)for(const d of[6,8,10]){const x=u.x+Math.sin(a/3.8)*d,z=u.z+Math.cos(a/3.8)*d;if(g.cell(x,z)&16){q=[x,z];break}}q=q||[u.x+5,u.z];car(...q);let n=0;while(M.cur&&M.cur.i===i&&n++<240)S(1);o.push([i,T0,n,Math.round(Math.hypot(g.c.x-u.x,g.c.z-u.z)),cl,+(u.y-g.gy(u.x,u.z)).toFixed(2)])}return[o,M.cur,document.querySelector('#mfin').innerText,localStorage.nhMis,M.percent()]""");print('    ',r[0]);print('    ',r[2].replace('\n',' / '));ok('the other nine come to the car',len(r[0])==9 and all(q[2]<200 and q[4]==0 for q in r[0]) and r[1] is None and 'pizza' in r[3],r);shot('mis_car');ok('percent counts it',r[4]==1,r[4])
  r=ev("W.leave();S(3);M.start('pizza');M.cur.go=1;const o=[];for(let i=0;i<3;i++){M.cur.t=.05;S(3);o.push(M.cur&&M.cur.i,document.querySelector('#toast').textContent)}for(let i=0;i<7;i++)M.hand();S(2);return[o,M.cur,document.querySelector('#mfin').innerText]");ok('three may go cold',r[0][0]==1 and 'cold' in r[0][1] and r[1] is None and '7 of 10' in r[2],r)
  r=ev("M.start('pizza');M.cur.go=1;for(let i=0;i<4;i++){M.cur.t=.05;S(3)}return[M.cur,document.querySelector('#toast').textContent]");ok('four are too many',r[0] is None and 'Four' in r[1],r)
  # fish
  r=ev("return talk('fish')");ok('Ingvar needs fish',r==['Ingvar',2,'fish'],r);shot('mis_ingvar')
  r=ev("g.J.build();const P=M.SPOT;at(-1943.6,384,2);S(3);const y0=me.y;g.K.KeyW=1;let k=0;while(Math.hypot(me.x-P.x,me.z-P.z)>1&&k++<400){W.yaw=me.h=Math.atan2(P.x-me.x,P.z-me.z);S(1)}g.K.KeyW=0;S(8);const f=W.find();return[y0,me.y,k,f&&f.k,M.goal.w]");ok('one can walk out to the spot',r[2]<400 and r[3]=='cast' and .5<r[1]<1.2,r)
  r=ev("W.find().f();S(40);const a=M.cur.f;W.find().f();S(3);return[a,M.cur.f,M.cur.n,document.querySelector('#toast').textContent]");ok('pulling too early loses it',r[0]=='wait' and r[1]=='' and 'early' in r[3],r)
  r=ev("W.find().f();let n=0;while(M.cur.f!=='bite'&&n++<400)S(1);const a=M.goal.w;S(70);return[a,M.cur.f,M.cur.n]");ok('a slow hand loses the fish',r[0].startswith('Now') and r[1]=='wait' and r[2]==0,r)
  shot('mis_wait')
  for i in range(9):
    r=ev("if(!M.cur.f)W.find().f();let n=0;while(M.cur.f!=='bite'&&n++<400)S(1);W.find().f();S(14);return[M.cur.n,M.cur.s,M.cur.k]")
    if i==2:shot('mis_haul')
    r=ev("S(25);return[M.cur.n,M.cur.s]")
    if r[1]==2:break
  ok('five fish are caught',r==[5,2],r);r=ev("S(4);W.yaw=me.h+2.6;W.snap();S(3);return[M.crate.visible,M.goal.w]");ok('the crate is carried',r[0] and 'Hovås Fisk' in r[1],r);shot('mis_crate')
  r=ev("const o=M.G.fish.o;at(o.x+Math.sin(o.h0)*1.9,o.z+Math.cos(o.h0)*1.9);W.yaw=me.h=o.h0+Math.PI;W.snap();S(6);const f=W.find();const k=f&&f.k;f.f();S(10);return[k,M.cur,localStorage.nhMis]");ok('Ingvar gets his fish',r[0]=='giveF' and r[1] is None and 'fish' in r[2],r);shot('mis_fishend')
  # 4 preschool
  r=ev("return talk('school')");ok('Karin asks for the children',r==['Karin',2,'school'],r)
  r=ev("const o=[];for(const k of M.kids){car(k.home[0]+5,k.home[1]+3);S(5);window.__k=k;for(let i=0;i<260&&k.st<2;i++)S(1);o.push([k.n,k.st,M.cur.n,g.cell(...k.home)&128])}return o");ok('all three hop in',[q[1] for q in r]==[2,2,2],r)
  r=ev("const t=M.goal.w;S(2);car(-25.5,438);const s=[g.c.x,g.c.z,g.cell(g.c.x,g.c.z)];S(20);return[t,M.goal.w,M.kids.map(k=>k.st),s]");print('    ',r);shot('mis_school')
  r=ev("for(let i=0;i<400&&M.cur;i++)S(1);return[M.cur,M.kids.map(k=>[k.st,+k.x.toFixed(1),+k.z.toFixed(1)]),localStorage.nhMis]");ok('delivered to the preschool',r[0] is None and 'school' in r[2],r)
  # 7 dog
  ev("W.leave();S(5)");r=ev("return talk('dog')");ok('Gunnar misses his dog',r==['Gunnar',2,'dog'],r)
  r=ev("""const L=M.RUN,o=[];let bad=0,i=0;window.__q=[];g.K.KeyW=1;g.K.ShiftLeft=1;let n=0;for(const[x,z]of[...L,[M.D.x+1.6,M.D.z]]){let k=0;while(Math.hypot(me.x-x,me.z-z)>1.1&&k++<240){W.yaw=me.h=Math.atan2(x-me.x,z-me.z);S(1);n++}if(k>=240){bad++;o.push([x,z,+me.x.toFixed(1),+me.z.toFixed(1)]);at(x,z,me.y+1)}}g.K.KeyW=0;g.K.ShiftLeft=0;S(20);const f=W.find();return[bad,o,n/30|0,M.cur.r,M.steps.length,f&&f.k,f&&f.name,Math.hypot(me.x-M.D.x,me.z-M.D.z)]""");print('    ',r);ok('the trail can be walked to the dog',r[0]==0 and r[5]=='pet' and r[6]=='Sigge',r)
  ev("const D=M.D;W.yaw=Math.atan2(D.x-me.x,D.z-me.z)+.5;W.pitch=.2;W.snap();S(2)");shot('mis_dog')
  r=ev("W.find().f();const o=M.G.dog.o,L=[...M.RUN].reverse();g.K.KeyW=1;g.K.ShiftLeft=1;let far=0;for(const[x,z]of L){let k=0;while(Math.hypot(me.x-x,me.z-z)>1.1&&k++<240){W.yaw=me.h=Math.atan2(x-me.x,z-me.z);S(1);far=Math.max(far,Math.hypot(me.x-M.D.x,me.z-M.D.z));if(M.cur&&M.cur.s!==1)break}}g.K.KeyW=0;g.K.ShiftLeft=0;at(o.x+3,o.z+2);for(let i=0;i<200&&M.cur;i++)S(1);return[M.cur,far,localStorage.nhMis]");ok('Sigge follows and is home',r[0] is None and r[1]<9 and 'dog' in r[2],r)
  shot('mis_dog2')
  # 11 rescue
  r=ev("return talk('rescue')");ok('Helena needs a pilot',r==['Helena',2,'rescue'],r)
  r=ev("const I=M.ISLE;S(3);const a=M.goal.w;H.start(0);S(20);const w=M.goal.w;Object.assign(H,{x:I.x+60,z:I.z+40,y:26,h:-2.2,vx:0,vz:0,vy:0,landed:false,rp:1});g.J.build();S(60);return[a,w,M.goal.w]");print('    ',r);shot('mis_isle')
  g.wait_for_timeout(300)
  r=ev("const I=M.ISLE;Object.assign(H,{x:I.x-4,z:I.z-2,y:9,vx:0,vz:0,vy:0});return 1")
  for i in range(60):
    r=ev("g.K.ShiftLeft=1;S(6);g.render();return[H.landed,+H.y.toFixed(2),M.cur.s]");g.wait_for_timeout(15)
    if r[0]:break
  ev("g.K.ShiftLeft=0");ok('the helicopter lands on the skerry',r[0] and 1.8<r[1]<2.8,r)
  r=ev("for(let i=0;i<300&&M.cur.s<2;i++)S(1);return[M.cur.s,M.goal.w]");ok('Viktor climbs aboard',r[0]==2,r);shot('mis_isle2')
  ev("Object.assign(H,{x:14,z:713.4,y:54,h:3.14,landed:false,vx:0,vz:0,vy:0});S(3)")
  for i in range(60):
    r=ev("g.K.ShiftLeft=1;S(6);g.render();return[H.landed,+H.y.toFixed(2),M.cur&&M.cur.s]");g.wait_for_timeout(15)
    if r[0]:break
  r=ev("g.K.ShiftLeft=0;for(let i=0;i<400&&M.cur;i++)S(1);return[M.cur,localStorage.nhMis,H.landed]");ok('home on the pad',r[0] is None and 'rescue' in r[1],r)
  ev("H.stop();S(20)");r=ev("M.G.rescue.o.h=0;return[M.percent(),localStorage.nhDid]");ok('missions count, and so does flying',r[0]>=10 and 'heli' in r[1],r)
  # the page
  ev("M.open()");g.screenshot(path=os.path.join(harness.OUT,'mis_page.jpg'),type='jpeg',quality=88);r=ev("const t=document.querySelector('#prog').innerText;return[M.isOpen,t.slice(0,300),document.querySelectorAll('#prog li.ok').length]");ok('the page lists it',r[0] and r[2]>=5,r)
  g.keyboard.press('KeyG');ok('G closes it',not ev('return M.isOpen'));g.keyboard.press('KeyG');ok('and opens it',ev('return M.isOpen'));ev("M.close()")
  g.click('#lang button[data-l=sv]',force=True) if False else ev("document.querySelector('#lang [data-l=sv]').click()");ev("M.open('mis')");t=g.inner_text('#prog');ev("M.open('stars')");t+=g.inner_text('#prog');ok('in Swedish',all(w in t for w in['Uppdrag','Klart','Guldstjärnor']) and 'Mission' not in t,t[:200]);ev("M.close();document.querySelector('#lang [data-l=en]').click()")
  r=ev("W.P.openEd();const o=[...document.querySelectorAll('#ed nav button')];o[3].click();const L=[...document.querySelectorAll('#edr button')].filter(b=>/hef|Dog ears|aptain|Teddy|isherman/.test(b.textContent)).map(b=>[b.textContent,b.disabled]);return L");ok('prizes can be worn, and only the rower’s hat is still to be won',len(r)==6 and [q[0] for q in r if q[1]]==['Captain’s straw hatMission'],r)
  r=ev("const o=[];for(const w of['isherman','hef','Teddy']){[...document.querySelectorAll('#edr button')].find(b=>b.textContent.includes(w)).click()}S(5);return me.L.ht+','+me.L.bk");ok('and are put on',r=='7,4',r);shot('mis_ed');g.keyboard.press('Escape')
  g.reload();g.wait_for_function('window.__g',timeout=170000);r=g.evaluate("()=>[__g.MI.percent(),__g.W.me.L.ht]");ok('kept after a reload',r[0]>=10 and r[1]==7,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
