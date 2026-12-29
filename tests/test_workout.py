"""The workout in the gym: Sebastian, the bench press, the treadmill, the tyre. Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for phone in(0,1):
    x=b.new_context(viewport={'width':390,'height':780} if phone else {'width':1000,'height':620},has_touch=bool(phone),is_mobile=bool(phone));harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script("window.__still=1;localStorage.nhMe=JSON.stringify({g:1,a:%d,sk:1,h:2,hc:4,gl:0,t:1,tc:8,b:0,bc:6,sc:9,ht:0,hh:0,bk:0,kc:0,n:'Test',p:1})"%(1-phone));g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]))
    g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);g.evaluate("async()=>{const m=await import('/js/gym.js');window.toW=m.toW;window.toL=m.toL}")
    def ev(js):return g.evaluate("()=>{const g=__g,W=g.W,me=W.me,M=g.MI,K=M.gym,S=(n,d=1/30)=>{for(let i=0;i<n;i++)g.sim(d)},go=(x,z)=>{const w=toW(x,z);Object.assign(me,{x:w[0],z:w[1],y:12,air:0,vy:0,v:0});S(2)},txt=q=>document.querySelector(q).innerText,rep=()=>{const q=K.q;if(q.f==='down'&&q.ft/[1.35,1.22,1.1][q.set]>.72)W.act();S(1)};%s}"%js)
    def shot(n):g.evaluate('()=>__g.render()');g.screenshot(path=os.path.join(harness.OUT,n+('_phone' if phone else '')+'.jpg'),type='jpeg',quality=85,timeout=120000)
    ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');S(4)")
    r=ev("M.track='train';S(4);const a=M.goal.w;g.GYM.enter(true);S(5);const b=M.goal.w;go(-3.6,4.4);S(4);const f=W.find();f.f();let t='';for(let i=0;i<3;i++){t+=txt('#talk');W.next()}S(3);return[a,b,f.name,t,M.cur&&M.cur.id]");ok('the way there, and Sebastian explains',r[0]=='Go into the gym' and 'Sebastian' in r[1] and 'made this game' in r[3] and 'three' in r[3] and r[4]=='train',r)
    r=ev("S(150);const s=g.GYM.seb,l=toL(s.x,s.z);go(-.95,2.95);S(4);const k=W.find()?.k;W.act();S(10);return[l,k,me.mv.k,!!me.fix,document.querySelector('#wog').hidden]");ok('he walks behind the bench, and I lie down',abs(r[0][0]+1.8)<.1 and abs(r[0][1]-.98)<.1 and r[1:4]==['lie','bench',True] and not r[4],r)
    r=ev("const q=K.q;let n=0;while(q.f!=='down'&&n++<200)S(1);S(4);W.act();S(20);const a=q.n;n=0;while(q.f!=='down'&&n++<200)S(1);S(60);const b=q.n;const x=me.x;g.K.KeyW=1;S(10);g.K.KeyW=0;return[a,b,Math.abs(me.x-x),me.mv.k]");ok('too early or too late does not count, and walking keys do nothing',r==[0,0,0,'bench'],r)
    r=ev("const q=K.q;let n=0;while(q.n<4&&n++<2000)rep();while(!(q.f==='down'&&q.r<.35))S(1);return[q.n,txt('#wog'),txt('#mis')]");ok('repetitions are counted',r[0]==4 and '4 / 10' in r[1] and 'Set 1 of 3' in r[2],r);shot('wk_bench')
    r=ev("const h=g.GYM.built,p=K.parts.bar.position,l=toL(p.x,p.z);return[p.y-12,l]");ok('the bar is in the hands',.6<r[0]<1.1 and abs(r[1][0]+1.8)<.15 and 2.2<r[1][1]<2.8,r)
    r=ev("const q=K.q;let n=0;while(q.s===0&&n++<4000)rep();S(5);return[n/30,q.s,!!me.fix,M.goal.w,K.parts.bar.position.y-12]");ok('thirty presses, then the treadmill',r[1]==1 and not r[2] and 'treadmill' in r[3] and abs(r[4]-1.08)<.01,r)
    r=ev("S(200);const s=g.GYM.seb,l=toL(s.x,s.z);return[l,s.job]");ok('Sebastian goes back to his place',abs(r[0][0]+3)<.15 and abs(r[0][1]-3.2)<.15 and not r[1],r)
    r=ev("go(7.4,19.9);S(3);const k=W.find()?.k;W.act();S(120);const a=K.q.sec;g.K.KeyW=1;S(150);const b=K.q.sec;g.K.KeyW=0;return[k,a,b,toL(me.x,me.z)]");ok('the clock only runs at the right pace',r[0]=='belt' and r[1]<1.5 and r[2]<4,r)
    r=ev("const q=K.q;let n=0,far=0;while(q.sec<40&&n++<4000){g.K.KeyW=q.p<q.goal?1:0;S(1);far=Math.max(far,Math.abs(q.back))}return[n/30,far,txt('#wog'),me.v]");ok('running for a minute',r[0]<48 and r[3]>2,r);shot('wk_run')
    r=ev("const q=K.q;let n=0;while(q.s===1&&n++<4000){g.K.KeyW=q.p<q.goal?1:0;S(1)}g.K.KeyW=0;S(5);const l=toL(me.x,me.z);return[q.s,me.y-12,l,M.goal.w]");ok('then the tyre',r[0]==2 and r[1]<.1 and 'tyre' in r[3],r)
    r=ev("go(8.2,16.5);S(3);const k=W.find()?.k;W.act();S(5);for(let i=0;i<3;i++){W.act();S(5)}const a=K.q.e;S(90);return[k,a,K.q.e]");ok('it sinks back when one stops',r[0]=='grab' and r[1]>.5 and r[2]<.1,r)
    r=ev("for(let i=0;i<4;i++){W.jump();S(4)}return[K.q.e,me.air]");ok('the jump key lifts too',r[0]>.6 and r[1]==0,r);shot('wk_tyre')
    r=ev("const q=K.q;let n=0,mx=0;while(M.cur&&n++<3000){if(q.tf==='lift')W.act();const x=me.x,z=me.z;S(4);mx=Math.max(mx,Math.hypot(me.x-x,me.z-z))}S(3);return[n*4/30,mx,txt('#mfin'),localStorage.nhMis,!!me.fix,document.querySelector('#wog').hidden,toL(me.x,me.z)]");ok('six flips and the prize',r[0]<30 and r[1]<.8 and 'Sweatband' in r[2] and 'train' in r[3] and not r[4] and r[5],r);shot('wk_won')
    r=ev("S(300);go(-3.6,4.4);S(4);W.act();const t=txt('#talk');for(let i=0;i<4;i++)W.next();S(3);return[t,M.cur]");ok('afterwards he chats as before','made this game' in r[0] and r[1] is None,r)
    # leaving in the middle
    r=ev("M.start('train');S(200);go(-.95,2.95);S(4);W.act();S(30);const a=!!me.fix;g.GYM.leave(true);S(5);const w=M.goal.w,v=[!!me.fix,me.y>30,me.mv,document.querySelector('#wog').hidden];g.GYM.enter(true);S(5);const c=M.goal.w;M.stop(true);S(5);return[a,w,v,c,M.cur,K.q,document.querySelector('#mis').hidden]");ok('one can leave in the middle and come back',r[0] and r[1]=='Go into the gym' and r[2]==[False,True,None,True] and 'bench' in r[3] and r[4] is None and r[5] is None and r[6],r)
    r=ev("M.start('train');S(200);go(-.95,2.95);S(4);W.act();S(30);document.querySelector('#mis button').click();S(5);return[!!me.fix,me.mv,M.cur]");ok('and stop with the cross',r==[False,None,None],r);x.close()
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
