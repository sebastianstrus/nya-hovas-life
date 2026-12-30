"""The eight missions in jobs.js: taxi, parking, photographs, two flights through rings, a parcel for a roof, a slalom, a night patrol."""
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
  ok('twenty-three missions',ev('return M.IDS.length')==23)
  # everybody stands on free ground and hands over the mission
  SAY={'park':'Kjell','photo':'Frida','rings':'Otto','sea':'Saga','roof':'Malin','slalom':'Loke','taxi':'Rolf'}
  for k,n in SAY.items():
    r=ev("const k='%s';const o=M.G[k].o;const r=talk(k);const g0=M.goal,t=document.querySelector('#mis').innerText;S(3);const u=document.querySelector('#mis').innerText;M.stop();S(2);return[r,g.cell(o.x,o.z)&144,u]"%k);ok(n+' gives '+k,r[0]==[n,2,k] and (r[1]==0 or k in('rings','sea')) and len(r[2])>10,r);print('    ',r[2].replace('\n',' / '))
  # taxi
  r=ev("M.start('taxi');const o=[];for(let n=0;n<3;n++){const q=M.cur,u=q.o,near=(x,z)=>{for(const d of[5,7,9])for(let a=0;a<24;a++){const X=x+Math.sin(a/3.8)*d,Z=z+Math.cos(a/3.8)*d;if(g.cell(X,Z)&16)return[X,Z]}return[x+5,z]};car(...near(u.x,u.z));let i=0;while(q.st===0&&i++<260)S(1);const w=M.goal.w;S(2);const to=M.ADDR[q.to],n0=q.n;car(...near(...to));let j=0;while(M.cur&&q.n===n0&&j++<200)S(1);o.push([i,j,w]);if(n==0)window.__t=1}S(3);return[o,M.cur,document.querySelector('#mfin').innerText,localStorage.nhMis]");print('    ',r[0]);ok('three rides',r[1] is None and all(q[0]<250 and q[1]<60 for q in r[0]) and 'taxi' in r[3],r);shot('job_taxi')
  # parking
  r=ev("""M.start('park');const q=M.cur,o=[];const put=(x,z,h)=>{Object.assign(g.c,{x,z,h,vx:0,vz:0,yr:0,st:0});g.c.y=g.c.gy=g.height(x,z)};put(q.x+8,q.z-12,.58);S(3);o.push(M.goal.w);
   const x=q.x+Math.cos(.58)*1.2,z=q.z-Math.sin(.58)*1.2;put(x,z,.58);S(8);o.push([q.bad,M.goal.w,q.i]);return o""");shot('job_cone');ok('a cone is noticed',r[0].startswith('Drive') and r[1][0]==1 and r[1][2]==0,r)
  r=ev("""const q=M.cur,o=[];const put=(x,z,h)=>{Object.assign(g.c,{x,z,h,vx:0,vz:0,yr:0,st:0});g.c.y=g.c.gy=g.height(x,z)};for(let n=0;n<3;n++){const f=g.LOT.map(p=>Math.hypot(p.x-q.x,p.z-q.z)).sort((a,b)=>a-b)[0];put(q.x+8,q.z-12,.58);S(3);put(q.x-Math.sin(.58)*.1,q.z,.58+(n%2?Math.PI:0));const i=q.i;let k=0;if(n==2)window.__p=1;while(M.cur&&q.i===i&&k++<90){S(1)}o.push([i,k,+f.toFixed(1),q.bad,+Math.hypot(g.c.vx,g.c.vz).toFixed(2)])}return[o,M.cur,localStorage.nhMis]""");print('    ',r[0]);ok('parked three times',r[1] is None and all(q[1]<80 and q[2]>2.2 for q in r[0]) and 'park' in r[2],r)
  # photographs
  ev("W.leave();S(3);M.start('photo')");P=ev("return M.cur.left.length")
  spots=ev("""const A=[[-22,44,-8,24,95],[14,49.5,712,10,60],[-46,42,180,20,80],[-45,30.2,234,9,55],[35.4,37,107.1,10,60]],o=[];for(const s of A){let b=null;for(let d=s[3]+4;d<s[4]-3&&!b;d+=4)for(let a=0;a<20&&!b;a++){const x=s[0]+Math.sin(a/3.18)*d,z=s[2]+Math.cos(a/3.18)*d;if(g.cell(x,z)&(16|128|64|32)&&!(g.cell(x,z)&128)&&Math.abs(g.gy(x,z)-s[1])<18)b=[x,z]}o.push(b)}return o""");print('    ',spots)
  for i,s in enumerate(spots):
    r=ev("const A=[[-22,44,-8],[14,49.5,712],[-46,42,180],[-45,30.2,234],[35.4,37,107.1]][%d];at(%f,%f,%d===1?60:undefined);W.yaw=me.h=Math.atan2(A[0]-me.x,A[2]-me.z);let k=0;for(const p of[.2,0,-.15,-.3,.4]){W.pitch=p;W.snap();S(3);const f=W.find();if(f&&f.k==='snap'){k=f;break}}return[k&&k.k,M.goal.w,document.querySelector('#vf').className,W.pitch]"%(i,s[0],s[1],i));g.evaluate('()=>__g.render()')
    if i==2:shot('job_photo')
    ok('photo %d can be taken'%i,r[0]=='snap' and r[2]=='ok',r);r=ev("const f=W.find();if(f&&f.k==='snap')f.f();S(2);return[M.cur&&M.cur.left.length,document.querySelectorAll('#shots canvas').length]");print('    ',r)
  g.wait_for_timeout(300);shot('job_album');r=ev("return[M.cur,localStorage.nhMis,document.querySelectorAll('#shots canvas').length]");ok('the album is full',r[0] is None and 'photo' in r[1] and r[2]==5,r)
  # rings: nothing in the way, and the way through counts
  r=ev("const o=[];for(const id of['rings','sea']){M.start(id);H.on||H.start(0);S(3);g.render();for(let k=0;k<10;k++){const a=M.cur.L[k];let w=0;for(const f of[0,.13,.27,.4]){Object.assign(H,{x:a.x-a.nx*(12+f),z:a.z-a.nz*(12+f),y:a.y,h:0,vx:0,vz:0,vy:0,landed:false});H.photo();for(let u=-5;u<=5;u+=.25)for(let v=-1;v<=1;v+=.25)if(H.at(a.x+a.nz*u+a.nx*v,a.z-a.nx*u+a.nz*v)[0]>a.y-1)w++}o.push(w)}M.stop()}H.stop(1);S(3);return o");ok('a drawn ring is no wall for a helicopter',len(r)==20 and not any(r),r)
  FLY="""M.start('%s');H.stop(1);H.start(%d);const q=M.cur,L=q.L,o=[];let n=0;const c0=[];for(let i=0;i<10;i++){const a=L[i];Object.assign(H,{x:a.x-a.nx*14,z:a.z-a.nz*14,y:a.y,h:Math.atan2(a.nx,a.nz),vx:a.nx*12,vz:a.nz*12,vy:0,landed:false,rp:1});H.photo();S(2);const t=H.at(a.x,a.z);o.push(+(a.y-t[0]).toFixed(1));let k=0;while(M.cur&&q.i===i&&k++<90){H.vx=a.nx*12;H.vz=a.nz*12;S(1)}n+=M.cur?q.i===i+1:1}return[n,o,M.cur,document.querySelector('#mfin').innerText,localStorage.nhMis,localStorage.nhTimes,!!H.out]"""
  r=ev(FLY%('rings',0));print('    ',r[:2],r[3].replace('\n',' / '));ok('ten rings over the town',r[0]==10 and min(r[1])>10 and r[2] is None and 'rings' in r[4] and not r[6],r)
  ev("M.start('rings');const a=M.cur.L[4];M.cur.i=3;const b=M.cur.L[3];Object.assign(H,{x:b.x-b.nx*45,z:b.z-b.nz*45,y:b.y+4,h:Math.atan2(b.nx,b.nz),vx:0,vz:0,vy:0,landed:false,rp:1});S(3)");shot('job_rings');ev("M.stop()")
  ev("g.J.build();S(4)");g.wait_for_timeout(500)
  r=ev(FLY%('sea',0));print('    ',r[:2],r[3].replace('\n',' / '));ok('ten rings over the sea, the last under the arch',r[0]==10 and min(r[1][:9])>7 and r[2] is None and 'sea' in r[4] and not r[6],r)
  r=ev("""M.start('sea');const q=M.cur;q.i=9;q.t=60;const a=q.L[9];H.stop(1);S(1);H.start(0);Object.assign(H,{x:a.x+50,z:a.z,y:a.y,h:-1.5708,vx:0,vz:0,vy:0,landed:false,rp:1});H.photo();S(3);g.K.KeyW=1;let i=0;for(;i<400&&M.cur;i++){const e=a.y-H.y;g.K.Space=e>.6?1:0;g.K.ShiftLeft=e<-.6?1:0;H.h=-1.5708;S(1);if(H.out)break}g.K.KeyW=g.K.Space=g.K.ShiftLeft=0;return[M.cur&&M.cur.i,!!H.out,i,+H.x.toFixed(0)]""");ok('flown for real under the rock',r[0] is None and not r[1],r)
  ev("M.start('sea');const q=M.cur;q.i=9;const a=q.L[9];Object.assign(H,{x:a.x+46,z:a.z,y:a.y+3,h:-1.5708,vx:0,vz:0,vy:0,landed:false,rp:1});H.photo();S(3)");shot('job_arch');ev("M.stop();H.stop(1);S(3)")
  # the parcel
  ev("M.start('roof');at(26,186);S(3)");shot('job_parcel')
  r=ev("const a=[me.carry,M.goal.w];H.start(0);Object.assign(H,{x:54,z:203,y:60,h:0,vx:0,vz:0,vy:0,landed:false,rp:1});S(5);H.photo();const w=M.goal.w;g.K.ShiftLeft=1;let i=0;for(;i<500&&!H.landed;i++)S(1);g.K.ShiftLeft=0;S(4);const y=H.y;H.stop();S(10);const b=[W.on,+me.y.toFixed(1)];return[a,w,i,y,b,M.goal.w,g.big[650].H]");print('    ',r);ok('landed on ICA and out on the roof',r[3]>38 and r[4][0] and r[4][1]>38 and 'cross' in r[5],r)
  r=ev("const T=[47,208];g.K.KeyW=1;let k=0;while(Math.hypot(me.x-T[0],me.z-T[1])>1.6&&k++<300){W.yaw=me.h=Math.atan2(T[0]-me.x,T[1]-me.z);S(1)}g.K.KeyW=0;S(5);const f=W.find();f&&f.f();S(5);return[k,f&&f.k,M.cur,localStorage.nhMis]");shot('job_roof');ok('the parcel is put down',r[1]=='drop' and r[2] is None and 'roof' in r[3],r)
  # slalom, ridden by a simple pilot
  ev("H.stop(1);S(2);if(!g.J.ready)g.J.build();M.start('slalom');g.J.start(g.J.DOCK);S(5)")
  r=ev("const L=M.cur.L,J=g.J,o=[];for(const a of L)for(const u of[-5,-2.5,0,2.5,5])if(!J.free(a.x+a.nz*u,a.z-a.nx*u))o.push([a.x,a.z,u]);return o");ok('open water in every gate',not r,r)
  # from the beach to the first gate: only where the arrow points
  r=ev("const J=g.J,K=g.K,m=[];let i=0,stuck=0,far=0;for(;i<30*150&&M.cur&&!M.cur.i&&J.z>-300;i++){const a=M.goal;if(m[m.length-1]!==a.w+a.x)m.push(a.w+a.x);const d=Math.atan2(a.x-J.x,a.z-J.z),w=Math.atan2(Math.sin(d-J.h),Math.cos(d-J.h)),v=Math.hypot(J.vx,J.vz);K.KeyW=Math.abs(w)<.6&&v<17||v<5?1:0;K.KeyA=w>.05?1:0;K.KeyD=w<-.05?1:0;S(1);if(J.out)far++;if(v<1&&i>60)stuck++}K.KeyW=K.KeyA=K.KeyD=0;return[Math.round(i/30),J.x,J.z,stuck,far,m,document.querySelector('#mis').innerText]");print('    ',r);ok('from the beach out to the first gate',r[2]<=-295 and r[3]<30 and r[4]==0,r)
  for n in range(16):
    r=ev("const q=M.cur,J=g.J,K=g.K;if(!q)return[10,0,0];let t=0;for(let i=0;i<240&&M.cur;i++){const a=q.L[q.i],e=Math.hypot(a.x-J.x,a.z-J.z),k=e>14?0:0,d=Math.atan2(a.x-J.x-0*a.nx,a.z-J.z),w=Math.atan2(Math.sin(d-J.h),Math.cos(d-J.h));K.KeyW=Math.abs(w)<.7||Math.hypot(J.vx,J.vz)<7?1:0;K.KeyA=w>.05?1:0;K.KeyD=w<-.05?1:0;S(1)}K.KeyW=K.KeyA=K.KeyD=0;return[M.cur?q.i:10,+q.t.toFixed(1),J.on,document.querySelector('#toast').textContent]")
    if n==3:shot('job_slalom')
    if r[0]==10:break
  print('    ',r);r=ev("return[M.cur,document.querySelector('#mfin').innerText,localStorage.nhMis,localStorage.nhTimes]");ok('the slalom can be won',r[0] is None and 'slalom' in r[2],r);print('    ',r[1].replace('\n',' / '),r[3])
  ev("if(g.J.on)g.J.stop?.(1);if(!W.on)W.leave();S(3)")
  # patrol
  r=ev("if(!W.on)g.begin('walk');S(3);to('patrol');const f=W.find();f.f();const L=[];while(W.dlg()){L.push(document.querySelector('#talk span').textContent);W.next()}return[f.name,L.length,M.cur]");ok('by day Vera says no',r==['Vera',1,None],r)
  ev("g.SKYW.choose({t:'night',w:'clear'});S(90)");r=ev("return talk('patrol')");ok('after dark she says yes',r==['Vera',2,'patrol'],r)
  r=ev("const q=M.cur;S(20);const l=q.L[0];at(l.x+5,l.z+4);W.yaw=me.h=Math.atan2(l.x-me.x,l.z-me.z);W.pitch=-.1;W.snap();S(3);return q.L.map(l=>[+l.x.toFixed(0),+l.z.toFixed(0),l.src.dead,+(Math.hypot(l.src.x-l.hx,l.src.z-l.hz)).toFixed(2)])");print('    ',r);ok('three lamps are out',len(r)==3 and all(q[3]<.1 for q in r),r);shot('job_dark')
  r=ev("const q=M.cur,o=[];for(const l of q.L){for(let a=0;a<8;a++){at(l.x+Math.sin(a)*1.5,l.z+Math.cos(a)*1.5);if(!(g.cell(me.x,me.z)&144))break}S(3);const f=W.find();o.push(f&&f.k);if(f&&f.k==='fix')f.f();for(let i=0;i<90&&!l.done&&M.cur;i++)S(1);o.push(l.done,l.src.dead)}S(3);return[o,M.cur,localStorage.nhMis]");shot('job_light');ok('and are mended',r[0]==['fix',1,0]*3 and r[1] is None and 'patrol' in r[2],r)
  r=ev("return[M.percent(),g.GLOW.all.filter(l=>l.dead).length]");ok('percent',r[0]>=19 and r[1]==0,r)
  ev("M.open()");g.screenshot(path=os.path.join(harness.OUT,'job_page.jpg'),type='jpeg',quality=88);ev("M.close()")
  ev("document.querySelector('#lang [data-l=sv]').click()");r=ev("const o=[];for(const k of M.IDS){M.start(k);S(2);o.push(document.querySelector('#mis').innerText);M.stop();S(1)}return o");ok('all have Swedish words',len(r)==23 and all(len(t)>8 and 'undefined' not in t for t in r),r);print('    ',[t.replace('\n',' / ') for t in r])
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
