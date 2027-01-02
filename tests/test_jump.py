"""Carl's helicopter at the airfield: to be flown without a mission, and his jump: the way up, the sign, the free fall through the rings, the parachute, the cross, and what happens when
one jumps too early, too late or lands far away. Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[];OUT=os.path.join(os.path.dirname(__file__),'out')
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':960,'height':540});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.set_default_timeout(560000);g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  E=lambda js:g.evaluate("()=>{const g=window.__g,K=g.K,W=g.W,M=g.MI,H=g.H,J=M.errands.jump,me=W.me,c=g.c,run=(n,d=1/30)=>{for(let i=0;i<n;i++)g.sim(d)},off=()=>{for(const k in K)K[k]=0},wr=a=>Math.atan2(Math.sin(a),Math.cos(a)),P=H.PADS[7];%s}"%js)
  def shot(n):E("g.render()");g.screenshot(path=OUT+f'/jump_{n}.jpg',type='jpeg',quality=90)
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(3)")
  r=E("me.x=P.x+3.4;me.z=P.z;me.y=g.height(me.x,me.z);run(4);const f=W.find();const k=f?.k;const y=g.gy(P.x,P.z),o=M.G.jump.o;f.f();run(3);const a=[H.on,H.k,H.plane];K.Space=1;run(260);off();const u=H.y;run(5);return[k,Math.abs(y-85.6)<.05,a,u,g.cell(o.x,o.z)&128,g.gy(J.CR.x,J.CR.z)]");shot('a');ok('a third helicopter, offered without a mission, and it flies',r[0]=='heli' and r[1] and r[2]==[True,7,False] and r[3]>95 and not r[4] and abs(r[5]-85.6)<.05,r)
  r=E("H.stop(1);g.begin('walk');run(3);const o=M.G.jump.o;me.x=o.x+1.3;me.z=o.z+.8;me.y=g.height(me.x,me.z);run(4);W.find().f();run(4);return[M.G.jump.n,/carl/i.test(document.body.innerText)]");shot('b');ok('Carl has something to say',r==['Carl',True],r)
  r=E("M.start('jump');run(3);const w=M.goal.w;me.x=P.x+2.6;me.z=P.z;me.y=g.height(me.x,me.z);run(3);const f=W.find();const k=f?.k;f.f();run(30);return[w,k,J.st,H.on,H.k]");ok('he takes one on board',r[1:]==['board','ride',True,7],r)
  r=E("K.Space=1;run(2);off();run(240);return[J.st,H.y,H.on]");shot('c');ok('no jumping on the way up',r[0]=='ride' and r[1]>150,r)
  r=E("let n=0,low=999,sp=0,lx=H.x,lz=H.z;while(J.st==='ride'&&n++<2400){g.sim(1/30);low=Math.min(low,H.y-g.gy(H.x,H.z));sp=Math.max(sp,Math.hypot(H.x-lx,H.z-lz)*30);lx=H.x;lz=H.z}return[n/30,J.st,H.y,low,sp]");print('    ',r);ok('up to a thousand metres in well under a minute',r[1]=='door' and r[0]<45 and r[2]>1000 and r[3]>20 and r[4]<90,r)
  r=E("run(45);J.leap();const a=J.st;run(22);return[a,J.st,document.querySelector('#jumpb').hidden]");shot('d');ok('not before the sign',r[:2]==['door','door'],r)
  r=E("run(300);const a=[J.st,J.round>0];let n=0;while((J.round>0||J.s<3.5)&&n++<900)g.sim(1/30);return[...a,J.st,J.s,n]");print('    ',r);ok('who waits too long is flown round once more',r[1] and r[2]=='door' and r[3]<4,r);shot('e')
  BOT="const fly=(far)=>{let n=0,top=0;const log=[];while((J.st==='fall'||J.st==='para')&&n++<4800){const m=J.st==='fall'&&J.i<6?J.rings[J.i].position:null,tx=m?m.x:far?J.CR.x+far:J.CR.x,tz=m?m.z:J.CR.z,dx=tx-J.x,dz=tz-J.z,d=Math.hypot(dx,dz);off();{const v=J.st==='fall'?2.7:1.7,ex=dx-J.vx/v,ez=dz-J.vz/v,S=Math.sin(J.cy),C=Math.cos(J.cy),f=ex*S+ez*C,r=-ex*C+ez*S,q=J.st==='fall'?2.5:1.5;K.KeyW=f>q?1:0;K.KeyS=f<-q?1:0;K.KeyD=r>q?1:0;K.KeyA=r<-q?1:0;if(J.st==='fall'){if(J.alt<400)J.pull()}else if(J.alt<9&&J.brk<9)me.fix.tap()}top=Math.max(top,-J.vy);g.sim(1/30);if(n===75)window.__p1=1}off();return[n/30,top]};"
  r=E("J.leap();const a=[J.st,W.on,H.on,!!H.coming[7]];run(50);return[...a,J.vy,me.y,M.people]");shot('f');ok('out: he falls, and Carl flies home',r[:4]==['fall',True,False,True] and r[4]<-15 and r[5]>900,r)
  POSE="const pose=()=>{const o=[];for(const k of['KeyW','KeyS','KeyA','KeyD']){K[k]=1;run(6);off();o.push(me.fix?.id,me.mv?.k,me.v)}return[o.join(),me.ph]};const ph=me.ph,a=pose();"
  r=E(POSE+"const C=g.cam.position;return[a[0],a[1]-ph,(C.y-J.y)/Math.hypot(C.x-J.x,C.z-J.z)]");ok('the steering keys do not make him walk in the air, and one sees him from above',r[0]==','.join(['jump,fall,0']*4) and r[1]==0 and r[2]>3.5,r)
  r=E(BOT+"let n=0;while(J.st==='fall'&&J.i<3&&n++<600){const q=J.rings[J.i].position;g.sim(1/30)}return[J.i,J.alt]");shot('g')
  r=E(BOT+"let n=0;while(J.st==='fall'&&n++<900)g.sim(1/30);run(60);return[J.st,J.alt,J.vy]");shot('h');ok('it opens by itself when one forgets',r[0]=='para' and 90<r[1]<230 and -9<r[2]<-3,r)
  r=E(POSE+"return[a[0],a[1]-ph]");ok('nor under the parachute',r[0]==','.join(['jump,para,0']*4) and r[1]==0,r)
  r=E(BOT+"const t=fly(600);run(3);return[J.st,M.cur?.id,M.cur?.s,Math.hypot(me.x-P.x,me.z-P.z),W.on]");ok('far from the cross: back to Carl, and the mission goes on',r[0] is None and r[1]=='jump' and r[3]<20 and r[4],r)
  r=E("let n=0;while(H.coming[7]&&n++<1500)g.sim(1/30);run(3);me.x=P.x+2.6;me.z=P.z;run(3);const f=W.find();J.quick=0;f?.f();while(J.st==='ride')g.sim(1/30);while(J.s<3.45)g.sim(1/30);J.leap();"+BOT+"const t=fly();run(20);return[t,J.last,M.cur?.id||null,JSON.parse(localStorage.nhMis||'{}').jump,localStorage.nhJump,W.on,me.fix||null]");shot('i');print('    ',r);ok('through the rings and onto the cross with the keys alone',r[1] and r[1]['d']<14 and r[1]['got']>=5 and r[2] is None and r[3] and r[5] and r[6] is None,r);ok('soft, because he brakes in time',r[1] and r[1]['soft'],r)
  r=E("M.start('jump');run(3);let n=0;while(H.coming[7]&&n++<1500)g.sim(1/30);J.board();run(200);M.stop();run(5);return[H.on,W.on,J.st,H.auto||null,Math.hypot(me.x-P.x,me.z-P.z)]");ok('giving up on the way puts one back beside the pad',r[:4]==[False,True,None,None] and r[4]<20,r)
  # on a phone: the stick is there, and no button lies on it
  x=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True);harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  r=E("""g.begin('walk');run(3);M.start('jump');run(3);me.x=P.x+2.6;me.z=P.z;me.y=g.height(me.x,me.z);run(3);W.find().f();while(J.st==='ride')g.sim(1/30);while(J.s<3.45)g.sim(1/30);J.leap();run(30);const B=q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},see=()=>{const s=B('#stick'),a=B('#act');return[s[2]-s[0]>100,a[2]-a[0]>60,a[0]>=s[2]||a[3]<=s[1],a[3]<=B('#alti')[1]+12]};const s0=B('#stick');while(J.alt>500)g.sim(1/30);run(2);const f=see();J.pull?.();while(J.st==='fall')g.sim(1/30);run(3);return[s0[2]-s0[0]>100,f,see()]""");ok('on a phone the stick is there all the way down, and the yellow button beside it',r==[True,[True]*4,[True]*4],r)
  b.close()
sys.exit(1 if bad else 0)
