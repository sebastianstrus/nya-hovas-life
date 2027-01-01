# the traffic keeps to the right and stops behind whatever stands in its way: no two cars inside each other, on any route
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x,flush=True);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':700,'height':440});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:chk('no script error',False,str(e)))
  A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000)
  ev=lambda js:A.evaluate('()=>{const g=window.__g,TF=g.TF,c=g.c;%s}'%js)
  # oncoming traffic is on the left of every car
  r=ev('''const A=TF.paths.filter(p=>p.n!=='bus').map(p=>{const o={},L=[];for(let d=0;d<p.len-3;d+=4){p.at(d,o);const x=o.x,z=o.z;p.at(d+2,o);L.push([x,z,Math.atan2(o.x-x,o.z-z)])}return{n:p.n,L}}),out=[];
  for(const p of A){let k=0,w=0;for(const[x,z,a]of p.L){let bad=0;for(const q of A)if(q!==p)for(const[X,Z,b]of q.L){const dx=X-x,dz=Z-z;if(Math.abs(dx)>7||Math.abs(dz)>7||Math.cos(a-b)>-.9||Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>2.5)continue;if(dx*Math.cos(a)-dz*Math.sin(a)<1.5)bad=1}k=bad?k+4:0;w=Math.max(w,k)}if(w>20)out.push(p.n+' '+w+' m')}return out''')
  chk('everybody drives on the right',not r,r)
  ev('''g.begin('free');Object.assign(c,{x:0,z:300});window.__hit=(TF)=>{const o=[];const C=TF.cars;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(Math.abs(a.x-b.x)>13||Math.abs(a.z-b.z)>13||Math.abs(a.y-b.y)>2)continue;const H=window.__box(a,b);if(H>.12)o.push([a.path.n,b.path.n,a.kind,b.kind,Math.round(a.x),Math.round(a.z),+H.toFixed(2),i,j,+a.cv.toFixed(1),+b.cv.toFixed(1)])}return o};
  window.__box=(a,b)=>{let o=1e9;const dx=a.x-b.x,dz=a.z-b.z;for(const h of[a.a,a.a+Math.PI/2,b.a,b.a+Math.PI/2]){const x=Math.sin(h),z=Math.cos(h),e=t=>t.k.hl*Math.abs(Math.sin(t.a)*x+Math.cos(t.a)*z)+t.k.hw*Math.abs(Math.cos(t.a)*x-Math.sin(t.a)*z);o=Math.min(o,e(a)+e(b)-Math.abs(dx*x+dz*z))}return o}''')
  def drive(sec,js=''):
    return ev('''const all={};let n=0;for(let k=0;k<%d;k++){%s;g.XS.step(1/30);TF.update(1/30);if(k%%6===0)for(const h of window.__hit(TF)){n++;const id=h[7]+'/'+h[8];if(!all[id]||all[id][6]<h[6])all[id]=h.concat(Math.round(k/30))}}return{n,all:Object.values(all).slice(0,12),still:TF.cars.filter(t=>t.wait>20).length}'''%(sec*30,js))
  r=drive(600);chk('ten minutes without a car inside another, and nobody is stuck',not r['all'] and r['still']<2,r)
  # my car stands across Billdalsvägen
  r=ev('''const p=TF.paths.find(p=>p.n==='klava-bill'),o={};p.at(p.len-900,o);const x=o.x,z=o.z;p.at(p.len-897,o);window.__at=[x,z,Math.atan2(o.x-x,o.z-z)+1.57];TF.clearAt(x,z);return window.__at''')
  r=drive(240,'c.x=__at[0];c.z=__at[1];c.h=__at[2];c.y=g.walkH(c.x,c.z);g.cam.position.set(c.x+9,c.y+7,c.z+22)');chk('a queue forms behind an obstacle, nobody drives into it',not r['all'],r);print('   waiting',ev('return TF.cars.filter(t=>t.cv<.1&&Math.hypot(t.x-__at[0],t.z-__at[1])<90).length'))
  ev('const X=__at[0],Z=__at[1],h=__at[2]-1.57,y=g.walkH(X,Z);g.SKYW.choose({t:"day",w:"clear"});g.sim(.01);g.free(X+Math.sin(h)*16+Math.cos(h)*9,y+8,Z+Math.cos(h)*16-Math.sin(h)*9,X-Math.sin(h)*20,y,Z-Math.cos(h)*20);g.render()');A.screenshot(path=harness.OUT+'/p_queue.jpg',type='jpeg')
  r=ev('return TF.cars.map(t=>Math.hypot(t.x-__at[0],t.z-__at[1])).sort((a,b)=>a-b)[0]');chk('and nobody touches my car',r>3,round(r,2))
  ev('c.x=0;c.z=300');r=drive(240);chk('and the queue dissolves',not r['all'] and r['still']<2,r)
  # one is knocked out of its lane
  r=ev('''const t=TF.cars.find(t=>t.path.n==='bill-klava'&&t.kind!=='bus');window.__t=t;TF.bump(t,t.x+Math.cos(t.a)*1.5,t.z-Math.sin(t.a)*1.5,t.a+1.2,0,0,0);return t.i''')
  r=drive(180);chk('after a crash nobody drives into anybody',not r['all'],r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
