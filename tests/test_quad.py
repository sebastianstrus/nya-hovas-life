"""Hovås Quadpark: the track (level, smooth, clear of trees and houses), five quads that are always there, how they drive, and Freja's lap ridden to the end with nothing but the keys.
Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[];OUT=os.path.join(os.path.dirname(__file__),'out')
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':960,'height':540});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.set_default_timeout(560000);g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  E=lambda js:g.evaluate("()=>{const g=window.__g,K=g.K,W=g.W,M=g.MI,MO=g.MO,T=g.TRK,me=W.me,c=g.c,run=(n,d=1/60)=>{for(let i=0;i<n;i++)g.sim(d)},off=()=>{for(const k in K)K[k]=0},wr=a=>Math.atan2(Math.sin(a),Math.cos(a));%s}"%js)
  shot=lambda n:(E("g.render()"),g.screenshot(path=OUT+f'/quad_{n}.jpg',type='jpeg',quality=90))
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(5)")
  r=E("let tilt=0,step=0,sea=0,own=0,wall=0;for(let s=0;s<T.L;s+=2){const a=T.at(s,-1.6),b=T.at(s,1.6),m=T.at(s),n=T.at(s+2),ya=g.gy(a[0],a[1]),yb=g.gy(b[0],b[1]);tilt=Math.max(tilt,Math.abs(ya-yb)/3.2);step=Math.max(step,Math.abs(g.height(n[0],n[1])-g.height(m[0],m[1]))/2);if(g.cell(m[0],m[1])&128)wall++;if(!g.OU.has(m[0],m[1]))own++}return[T.L,tilt,step,wall,own]");print('    ',r);ok('4.2 km, level from side to side and never too steep',4150<r[0]<4350 and r[1]<.06 and r[2]<.5 and r[3]==0 and r[4]==0,r)
  r=E("let n=0;const a=new g.T.Matrix4();for(const[m]of g.vegCh){if(!m.isInstancedMesh)continue;for(let i=0;i<m.count;i++){m.getMatrixAt(i,a);const q=T.near(a.elements[12]+m.position.x,a.elements[14]+m.position.z,3.4);if(q&&a.elements[13]>1)n++}}return n");ok('no tree stands on it',r==0,r)
  r=E("const o=[];for(const q of MO.bikes.filter(q=>q.quad)){me.x=q.x+1.6;me.z=q.z;me.y=g.height(me.x,me.z);run(3);o.push([W.find()?.k,Math.abs(q.y-50.9)<.3])}return o");ok('five quads, each offered without any mission',r==[['quad',True]]*5,r)
  r=E("W.find().f();run(5);const a=[MO.on,MO.quad,W.on];run(60);const d=Math.hypot(c.vx,c.vz);K.KeyW=1;run(110);const v=Math.hypot(c.vx,c.vz);off();K.KeyS=1;run(120);const s=c.f;off();run(60);return[...a,d,v,s]");shot('a');ok('on it: it stands still, drives and brakes',r[:3]==[True,True,False] and r[3]<.05 and r[4]>10 and r[5]<1,r)
  r=E("const[x,z,dx,dz]=T.at(1290);Object.assign(c,{x,z,h:Math.atan2(dx,dz),vx:dx*14,vz:dz*14,vy:0,yr:0});c.y=c.gy=g.height(x,z);K.KeyA=1;run(25);const t=c.yr;K.Space=1;run(20);const l=Math.abs(c.l);off();run(40);const w=MO.w;return[t,l,w,!!MO.out]");ok('it turns, slides with Space, and keeps its wheels down',r[0]>.3 and r[1]>.8 and r[2]==0 and not r[3],r)
  r=E("const[x,z]=T.at(20,20);return[MO.stop(),W.on]");E("off();run(120);MO.stop();run(5)")
  # the mission
  r=E("g.begin('walk');run(3);const o=M.G.quad.o;me.x=o.x+1.4;me.z=o.z+.4;me.y=g.height(me.x,me.z);run(4);const f=W.find();f.f();run(4);return[M.G.quad.n,/freja/i.test(document.body.innerText),g.cell(o.x,o.z)&128]");shot('b');ok('Freja has something to say',r[0]=='Freja' and r[1] and not r[2],r)
  r=E("M.start('quad');run(3);const w=M.goal.w;MO.start(9);run(3);const w2=M.goal.w;const[x,z,dx,dz]=T.at(-7);Object.assign(c,{x,z,h:Math.atan2(dx,dz),vx:0,vz:0,yr:0});c.y=c.gy=g.height(x,z);run(70);const go=T.state.go,w3=M.goal.w;run(230);return[w,w2,go,w3,T.state.go]");shot('c');print('    ',r);ok('the lights count down when one stops at the line',r[0]=='Get on a quad' and 'Roll up' in r[1] and 1<=r[2]<=4 and 'Wait' in r[3] and r[4]==9,r)
  BOT="const V=Math.max;let n=0,air=0,jumps=0,out=0,low=99;const T0=M.cur;const sp=[];let was=-1;while(M.cur&&n++<%d){const q=T.near(c.x,c.z,20);if(!q)break;const v=Math.hypot(c.vx,c.vz);let vm=26;for(let d=0;d<V(12,v*1.9);d+=3){const k=Math.abs(T.KA[Math.floor(((q.s+d)%%T.L)/T.ST)%%T.N]);if(k>.004)vm=Math.min(vm,Math.sqrt(%s/k)+d*.42)}const a=T.at(q.s+4+v*.42),e=wr(Math.atan2(a[0]-c.x,a[1]-c.z)-c.h)-c.yr*.22;K.KeyA=e>.05?1:0;K.KeyD=e<-.05?1:0;K.KeyW=v<vm?1:0;K.KeyS=v>vm+1.5?1:0;g.sim(1/60);if(c.air>.25&&air<=.25)jumps++;air=c.air;if(MO.out)out++;if(M.cur&&M.cur.i!==was){was=M.cur.i;sp.push(+M.cur.t.toFixed(1))}}off();const r=JSON.parse(localStorage.nhQuad||'{}');"
  r=E(BOT%(60*420,'7.5')+"return[r.t,sp,jumps,out,n/60,M.cur?[M.cur.i,c.x,c.z,M.goal?.w]:null,JSON.parse(localStorage.nhMis||'{}').quad]");print('    ',r);ok('a whole lap with the keys alone: the mission is won',r[5] is None and r[6] and len(r[1])>=9 and r[3]==0,r);ok('the jumps lift one off the ground',r[2]>=5,r);shot('d')
  r=E("MO.quads.mud[2]=0;return 1")
  g.keyboard.press('k');g.wait_for_timeout(300);t=g.inner_text('#bmap');g.screenshot(path=OUT+'/quad_map.jpg',type='jpeg',quality=88);g.keyboard.press('Escape')
  g.click('#bhelp');t=g.inner_text('#help');ok('help lists the keys','Quad' in t and 'Slide the tail' in t,t[:200]);g.keyboard.press('Escape')
  b.close()
sys.exit(1 if bad else 0)
