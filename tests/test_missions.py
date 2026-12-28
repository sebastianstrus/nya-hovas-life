"""The four missions from talk to prize, the pizza that goes cold, and the progress page. Exits with 1 if a check fails."""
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
  # 1 pizza
  r=ev("return talk('pizza')");ok('Luca hands over a pizza',r==['Luca',2,'pizza'],r)
  r=ev("S(3);const q=M.cur;return[M.cust.x,M.cust.z,q.t,M.goal.w,document.querySelector('#mis').innerText]");print('    ',r);shot('mis_pizza')
  r=ev("const u=M.cust;car(u.x+6,u.z);S(3);const a=!W.on,w=document.querySelector('#mis').innerText;W.leave();at(u.x+Math.sin(1)*1.8,u.z+Math.cos(1)*1.8,u.y+1);W.yaw=me.h=1+Math.PI;W.snap();S(12);const f=W.find();return[a,w,f&&f.k,f&&f.name,W.P.t('x')]");ok('the guest can be given it',r[0] and r[2]=='give',r);shot('mis_give')
  r=ev("W.find().f();S(4);return[M.cur,document.querySelector('#mfin').innerText,localStorage.nhMis,M.percent()]");ok('pizza done',r[0] is None and 'pizza' in r[2] and r[3]==8,r);print('    ',r[1].replace('\n',' / '))
  r=ev("talk('pizza');M.cur.t=.05;S(6);return[M.cur,document.querySelector('#toast').textContent]");ok('a cold pizza ends it',r[0] is None and 'cold' in r[1],r)
  r=ev("const o=[];for(let a=0;a<5;a++){M.start('pizza',a);S(2);o.push([M.cust.x|0,M.cust.z|0,g.cell(M.cust.x,M.cust.z)&128,Math.round(M.cur.t),+(M.cust.y-g.gy(M.cust.x,M.cust.z)).toFixed(2)]);M.stop()}return o");ok('all addresses are free ground',all(q[2]==0 and abs(q[4])<.5 for q in r),r);print('    ',r)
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
  ev("H.stop();S(20)");r=ev("M.G.rescue.o.h=0;return[M.percent(),localStorage.nhDid]");ok('missions count, and so does flying',r[0]>=34 and 'heli' in r[1],r)
  # the page
  ev("M.open()");g.screenshot(path=os.path.join(harness.OUT,'mis_page.jpg'),type='jpeg',quality=88);r=ev("const t=document.querySelector('#prog').innerText;return[M.isOpen,t.slice(0,300),document.querySelectorAll('#prog li.ok').length]");ok('the page lists it',r[0] and r[2]>=5,r)
  g.keyboard.press('KeyG');ok('G closes it',not ev('return M.isOpen'));g.keyboard.press('KeyG');ok('and opens it',ev('return M.isOpen'));ev("M.close()")
  g.click('#lang button[data-l=sv]',force=True) if False else ev("document.querySelector('#lang [data-l=sv]').click()");ev("M.open()");t=g.inner_text('#prog');ok('in Swedish',all(w in t for w in['Uppdrag','Klart','Guldstjärnor']) and 'Mission' not in t,t[:200]);ev("M.close();document.querySelector('#lang [data-l=en]').click()")
  r=ev("W.P.openEd();const o=[...document.querySelectorAll('#ed nav button')];o[3].click();const L=[...document.querySelectorAll('#edr button')].filter(b=>/hef|Dog ears|aptain|Teddy/.test(b.textContent)).map(b=>[b.textContent,b.disabled]);return L");ok('prizes can be worn',len(r)==4 and not any(q[1] for q in r),r)
  r=ev("const o=[];for(const w of['hef','Teddy']){[...document.querySelectorAll('#edr button')].find(b=>b.textContent.includes(w)).click()}S(5);return me.L.ht+','+me.L.bk");ok('and are put on',r=='7,4',r);shot('mis_ed');g.keyboard.press('Escape')
  g.reload();g.wait_for_function('window.__g',timeout=170000);r=g.evaluate("()=>[__g.MI.percent(),__g.W.me.L.ht]");ok('kept after a reload',r[0]>=34 and r[1]==7,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
