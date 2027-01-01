# presses every button and key like a player would, on a phone and on a computer, and checks what happened
import harness,json,sys,time
from playwright.sync_api import sync_playwright
bad=[];n=0
def ok(name,v,info=''):
  global n;n+=1
  if not v:bad.append((name,info));print('FAIL',name,info)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for mob in (True,False):
    x=b.new_context(viewport={'width':390,'height':760} if mob else {'width':1200,'height':720},has_touch=mob,is_mobile=mob);g=x.new_page();T='phone ' if mob else 'desk '
    g.on('console',lambda m:ok(T+'console',0,m.text[:200]) if m.type=='error' and not any(e in m.text for e in('ERR_FAILED','ERR_TUNNEL','WebSocket')) else None);g.on('pageerror',lambda e:ok(T+'error',0,str(e)+(e.stack or '')[:400]))
    harness.local_three(g);g.route('**/fonts.*/**',lambda r:r.abort())
    g.add_init_script('window.__still=1;window.__ed=1');g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=60000)
    ev=lambda js:g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me,$=i=>document.getElementById(i);%s}'%js)
    sim=lambda k=10:ev('for(let i=0;i<%d;i++)g.sim(.033)'%k)
    tap=lambda s:(g.tap if mob else g.click)(s,timeout=4000)
    def T_(name,s):
      try:tap(s);return True
      except Exception as e:ok(T+name,0,'cannot press '+s+' '+str(e)[:260].replace('\n',' '));return False
    mv=lambda:ev('return me.mv&&me.mv.k')
    rest=lambda x=-31,z=219:ev('me.mv=null;me.air=0;me.vy=0;me.v=0;me.kx=me.kz=0;me.flip=me.flipV=0;me.ride=false;Object.assign(me,{x:%f,z:%f});me.y=g.height(me.x,me.z);P.kids.forEach((k,i)=>{k.x=-57+i*2;k.z=247;k.go=null;k.t=5});W.snap();g.sim(.033)'%(x,z))
    T_('walk','#walk');sim(3);ok(T+'editor opens',ev('return P.edit&&!$("ed").hidden'))
    # every choice in the wardrobe
    g.fill('#myname','Zoë 12345 fuck');cnt=0
    for t in range(5):
      T_('tab','#ed nav button:nth-child(%d)'%(t+1));k=g.locator('#edr button:not([disabled])').count()
      for i in range(k):
        q=g.locator('#edr button:not([disabled])')
        if i<q.count():q.nth(i).click(timeout=4000);cnt+=1
      if t==3:ok(T+'locked items',g.locator('#edr button[disabled]').count()==31,g.locator('#edr button[disabled]').count())
    ok(T+'choices',cnt>60,cnt);T_('surprise','#ed footer button:first-child');sim(2);T_('ready','#ed .go');sim(3);ok(T+'editor closes',ev('return !P.edit&&$("ed").hidden&&W.on'));ok(T+'rude name dropped',ev('return P.name()').lower().find('fuck')<0,ev('return P.name()'));ok(T+'waves',mv()=='wave',mv())
    T_('me','#bme');g.fill('#myname','Alva');T_('ready2','#ed .go');ok(T+'name',ev('return P.name()')=='Alva');ok(T+'saved',ev('return JSON.parse(localStorage.nhMe).n')=='Alva')
    # moves from the panel
    M=['wave','dance','cheer','clap','laugh','sit','wheel','robot','kiss','pushup']
    for i,m in enumerate(M):
      rest()
      if mob:T_('moves','#wmv');T_('move '+m,'#mv div button:nth-child(%d)'%(i+1))
      else:g.keyboard.press(str((i+1)%10))
      sim(4);ok(T+m,mv()==m,mv());ok(T+'panel closes',ev('return $("mv").hidden'))
      x0=ev('return me.x');sim(40)
      if m=='wheel':ok(T+'cartwheel travels',1.2<abs(ev('return me.x')-x0)+abs(ev('return me.z')-219)<3.4,ev('return [me.x,me.z].join()'))
      if m in('dance','sit','robot','pushup'):ok(T+m+' keeps going',mv()==m,mv());ev('g.K.KeyW=1');sim(8);ev('g.K.KeyW=0');ok(T+m+' stops when walking',mv() is None,mv())
    # friends panel
    rest();T_('friends','#bpal');ok(T+'friends text',len(g.inner_text('.pp:not([hidden])'))>120);c0=ev('return JSON.parse(localStorage.nhMe).p');T_('allow','.pp:not([hidden]) input');ok(T+'push choice saved',ev('return JSON.parse(localStorage.nhMe).p')!=c0);T_('allow','.pp:not([hidden]) input')
    T_('tag','.pp:not([hidden]) .y:text-matches("tag","i")');sim(5);ok(T+'tag starts',ev('return !!P.getTag()&&!$("tagb").hidden'));T_('friends','#bpal');T_('tag stop','.pp:not([hidden]) .y:text-matches("tag","i")');sim(3);ok(T+'tag stops',ev('return !P.getTag()&&$("tagb").hidden'))
    # scooter, jump, call, snowball, push, journal, camera, night, sound, reset, car
    rest();scoot=lambda:(T_('moves','#wmv'),T_('scoot','#mv div button:nth-child(11)')) if mob else g.keyboard.press('b');scoot();sim(3);ok(T+'scooter',ev('return me.ride'));ev('g.K.KeyW=1;g.K.ShiftLeft=1');sim(45);v=ev('return me.v');ev('g.K.KeyW=g.K.ShiftLeft=0');ok(T+'scooter is fast',v>7,v);scoot();ok(T+'scooter off',ev('return !me.ride'))
    rest();T_('jump','#wjump') if mob else g.keyboard.press('Space');sim(3);ok(T+'jump',ev('return me.air>0'));sim(40);ok(T+'lands',ev('return me.air<=0'))
    rest();(T_('moves','#wmv'),T_('call','#mv div button:nth-child(12)')) if mob else g.keyboard.press('q');ok(T+'call',ev('return me.wave>1'))
    rest();ev('const k=P.kids[0];Object.assign(k,{x:me.x+3.2,z:me.z,y:me.y,go:null,t:9,mv:null,safe:0});W.yaw=me.h=Math.PI/2;W.pitch=.3');T_('snow','#wsnow') if mob else g.keyboard.press('t');time.sleep(.3);sim(20);ok(T+'snowball hits',ev('return P.kids[0].mv&&P.kids[0].mv.k==="laugh"||P.kids[0].back!=null'),ev('return JSON.stringify(P.kids[0].mv)'));sim(50);time.sleep(.35);sim(40)
    rest();ev('const k=P.kids[0];Object.assign(k,{x:me.x+1.1,z:me.z,y:me.y,go:null,t:9,mv:null,safe:0});W.yaw=me.h=Math.PI/2');sim(1);T_('push','#wpush') if mob else g.keyboard.press('x');time.sleep(.25);x0=ev('return P.kids[0].x');sim(20);ok(T+'push',ev('return P.kids[0].mv&&P.kids[0].mv.k')=='oops',ev('return JSON.stringify(P.kids[0].mv)'));ok(T+'pushed away',ev('return P.kids[0].x')>x0+.3)
    sim(60);ev('for(const k of [...W.strays,...W.cats])if(Math.hypot(k.x-me.x,k.z-me.z)<8)k.x+=30;const k=P.kids[0];Object.assign(k,{x:me.x+1.2,z:me.z,go:null,t:9,mv:null})');sim(1);ok(T+'talk offered',ev('return W.find().k')=='kidTalk',ev('return W.find()?.k'));T_('act','#act') if mob else g.keyboard.press('e');sim(3);ok(T+'high five offered',ev('return W.find().k')=='five',ev('return W.find()?.k'));T_('act','#act');sim(3);ok(T+'high five',mv()=='five',mv())
    sim(40);T_('progress','#bprog');ok(T+'progress opens',ev('return g.MI.isOpen'))
    for k,w in(('cats','timber steps'),('stars','Golden stars'),('acts','trampoline'),('rec','Fastest lap'),('mis','Ten hot pizzas')):T_('page '+k,'#prog nav [data-k=%s]'%k);ok(T+'page '+k,w in g.inner_text('#prog'),g.inner_text('#prog')[:200])
    T_('close','#prog header>button');ok(T+'progress closes',not ev('return g.MI.isOpen'))
    ok(T+'nothing counted on the screen','Treats' not in g.inner_text('#where') and 'Stars' not in g.inner_text('#where') and '/10' not in g.inner_text('#where'),g.inner_text('#where'));ok(T+'only a phone has the Moves button',g.is_visible('#wmv')==mob)
    if not mob:
      for q,k in(('j','cats'),('l','rec'),('g','mis')):g.keyboard.press(q);ok(T+'key '+q,ev('return g.MI.isOpen&&document.querySelector("#prog nav [aria-selected=true]").dataset.k')==k)
      g.keyboard.press('g');ok(T+'G closes',not ev('return g.MI.isOpen'));T_('help','#bhelp');t=g.inner_text('#help');ok(T+'every move has its key',all(w in t for w in('Wave','Dance','Cartwheel','Robot','Blow a kiss','Push-ups','Scooter')),t);T_('help close','#help header button')
    ev('me.mv=null;me.ride=false;me.v=0');[(sim(1),ev('g.render()')) for _ in range(14)];ok(T+'the face is on the button',ev('const c=document.querySelector("#bme canvas"),d=c.getContext("2d").getImageData(0,0,88,88).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)n++;return !c.classList.contains("no")&&n>1500&&n<7000'))
    pt=ev('return W.pitch');T_('camera','#bcam');ok(T+'camera',ev('return W.pitch')!=pt);T_('sky','#bnight');[(T_('sky '+v,'#skyw [data-v=%s]'%v),sim(2),ok(T+'weather '+v,ev('return g.SKYW.pick.'+('t' if v in('night','day') else 'w'))==v)) for v in('night','day','rain','snow','storm','fog','clear')];T_('sky close','#skyw header button');ok(T+'sky closed',not ev('return g.SKYW.isOpen'));T_('sound','#bsnd');T_('sound','#bsnd');T_('reset','#brst');ok(T+'reset',ev('return isFinite(me.x)'))
    # dance floor, trampoline, football, star
    rest(-26,211);ev('me.y+=.1');sim(50);ok(T+'dance floor',mv()=='dance',mv())
    rest();ev('me.mv=null;const q=P.TR[1];Object.assign(me,{x:q.x,z:q.z,y:q.y+1.4,air:.1,vy:0})');top=0
    for i in range(30):sim(8);top=max(top,ev('return me.y-P.TR[1].y'))
    ok(T+'trampoline',top>4,top);ev('g.K.KeyW=1');sim(60);ev('g.K.KeyW=0');sim(30);ok(T+'off the trampoline',ev('return me.air<=0&&Math.abs(me.flip||0)<.01'),ev('return JSON.stringify([me.air,me.flip,me.y-g.height(me.x,me.z)])'))
    s=ev('return P.ball.s');ev('Object.assign(P.ball,{x:P.PITCH.x+3.5,z:P.PITCH.z,y:g.height(P.PITCH.x+3.5,P.PITCH.z)+.17,vx:0,vy:0,vz:0,wait:0});me.mv=null;Object.assign(me,{x:P.PITCH.x+1.5,z:P.PITCH.z,v:0,air:0});me.y=g.height(me.x,me.z);W.yaw=me.h=Math.PI/2;g.K.KeyW=1;g.K.ShiftLeft=1');sim(28);ev('g.K.KeyW=g.K.ShiftLeft=0');sim(25);ok(T+'goal',ev('return $("toast").textContent').startswith('Goal'),ev('return JSON.stringify([$("toast").textContent,P.ball.x,P.ball.s])'))
    ev('const q=P.STARS[0];me.mv=null;Object.assign(me,{x:q[0]+.4,z:q[1],y:q[2],air:0})');sim(3);ok(T+'star',ev('return P.got.size')==1)
    # in and out of the car, scooter and dance end there
    rest();T_('car','#foot');sim(3)
    if ev('return W.on'):T_('car','#foot');sim(3)
    ok(T+'in the car',not ev('return W.on'));ok(T+'walk buttons gone',not g.is_visible('#pbtn'));T_('out','#foot');sim(3);ok(T+'out again',ev('return W.on'));ok(T+'buttons back',g.is_visible('#pbtn'))
    if not mob:
      for i,m in enumerate(M):rest();g.keyboard.press(str((i+1)%10));sim(3);ok(T+'key '+m,mv()==m,mv())
      rest();g.keyboard.press('o');ok(T+'key O',ev('return P.edit'));g.keyboard.press('Escape');ok(T+'Esc closes',not ev('return P.edit'));g.keyboard.press('p');ok(T+'key P',g.is_visible('.pp:not([hidden]) h3'));g.keyboard.press('Escape');ok(T+'Esc closes panel',not g.is_visible('.pp:not([hidden]) h3'))
      g.keyboard.press('o');g.click('#myname');g.keyboard.type('Xtbf');ok(T+'typing stays in the box',ev('return !me.ride&&P.edit&&W.on'));g.keyboard.press('Enter');g.click('#ed .go')
    # overlaps between buttons
    R=ev('return [...document.querySelectorAll("#pbtn button,#wr button,#stick,#menu button,#map,#ears")].filter(e=>e.offsetParent!==null||e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return[e.id||e.textContent,r.left,r.top,r.right,r.bottom]})')
    for i in range(len(R)):
      a=R[i];ok(T+'on screen '+a[0],a[1]>=0 and a[2]>=0 and a[3]<=(390 if mob else 1200)+1 and a[4]<=(760 if mob else 720)+1,a)
      for c in R[:i]:ok(T+'overlap '+a[0]+' / '+c[0],a[1]>=c[3]-1 or c[1]>=a[3]-1 or a[2]>=c[4]-1 or c[2]>=a[4]-1,[a,c])
    x.close()
  b.close()
print(n,'checks,',len(bad),'failed')
