"""Passers-by walk on pavements and cross only on the zebras; the lights by ICA; cars stop at red and for people on a zebra. Exits with 1 if a check fails."""
import harness,sys,os
from playwright.sync_api import sync_playwright
bad=[];OUT=os.path.join(os.path.dirname(__file__),'out')
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':700,'height':440});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.set_default_timeout(560000);g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  E=lambda js:g.evaluate("()=>{const g=window.__g,W=g.W,X=g.XS,TF=g.TF,me=W.me,c=g.c,road=(x,z)=>!!(g.cell(x,z)&16),to=t=>X.shift(t-X.now());%s}"%js)
  def shot(n):E("g.render()");g.screenshot(path=OUT+f'/cross_{n}.jpg',type='jpeg',quality=88)
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');X.held=1;g.sim(1/30)")
  r=E("return[X.xs.length,X.xs.filter(c=>c.light==='main').length,X.xs.filter(c=>c.light==='side').length,X.xs.every(c=>road(c.x,c.z)&&c.hw>1.8&&c.hw<12),X.xs.filter(c=>!c.light&&!c.on.length).length]");ok('the zebras, six of them with lights',r==[14,4,2,True,2],r)
  # a whole cycle: never green for walkers and cars on the same street
  r=E("const m=X.xs.find(c=>c.light==='main'),s=X.xs.find(c=>c.light==='side'),o=new Set();let clash=0,gap=99,last=-99;to(0);for(let t=0;t<92;t+=.1){const a=X.car(m),b=X.car(s);if(X.walk(m)&&a!=='r'||X.walk(s)&&b!=='r'||a!=='r'&&a!=='ry'&&b!=='r'&&b!=='ry')clash++;if(X.walk(m))last=t;if(a==='g'&&last>0){gap=Math.min(gap,t-last);last=-99}o.add(a+b);X.shift(.1)}return[clash,gap,[...o]]");ok('nobody has green against anybody else, and there is time to get across',r[0]==0 and 6<r[1]<99,r)
  for name,x0,z0 in [('ICA',6,112),('the roundabout',-214,300),('Hovås Allé',-100,190)]:
    r=E(f"me.x={x0};me.z={z0};me.y=g.walkH(me.x,me.z);let off=[],zeb=0,red=0,n=0,far=0;const was=new Map(),was2=new Map(),went=new Map();for(let k=0;k<60*30*4;k++){{g.sim(1/30);if(k%3)continue;for(const q of W.peds){{if(!q.on){{was.delete(q.i);continue}}n++;const on=road(q.x,q.z),z=X.zone(q.x,q.z,.6,2.6),pr=was.get(q.i);if(on&&!z&&X.main(q.x,q.z)&&!q.mv&&[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>road(q.x+a*.9,q.z+b*.9)))off.push([q.i,+q.x.toFixed(1),+q.z.toFixed(1),+(k/30).toFixed(0)]);if(on&&z&&pr===false){{zeb++;if(z.light&&!X.walk(z)){{X.shift(-1.6);if(!X.walk(z))red++;X.shift(1.6)}}}}was.set(q.i,on)}}}}return[n,off.length,zeb,red,off.slice(0,4)]");print('    ',name,r);ok(f'four minutes at {name}: nobody in the middle of the street',r[1]<=r[0]*.0008,r);ok(f'and nobody against red at {name}',r[3]<=1,r)
    shot(name[:3].strip())
    if name!='Hovås Allé':ok(f'people do cross at {name}',r[2]>=3,r)
  # cars at the lights
  r=E("g.begin('free');c.x=13;c.z=60;const m=X.xs.filter(c=>c.light==='main');let over=0,stood=0,n=0;const s0=new Map();to(0);for(let k=0;k<30*46*5;k++){const pre=m.map(c=>X.car(c));X.step(1/30);TF.update(1/30);for(const t of TF.cars)for(const e of t.path.xs)if(e.c.light==='main'){const d=e.s-t.s-t.k.hl,o=s0.get(t.i+'/'+e.s);if(o!=null&&o>1.6&&d<=1.6&&o-d<3){n++;if(pre[m.indexOf(e.c)]==='r')over++}if(d>1&&d<6&&t.cv<.1)stood=Math.max(stood,1);s0.set(t.i+'/'+e.s,d)}}return[over,n,stood]");print('    ',r);ok('cars stop at red, and drive on at green',r[0]==0 and r[1]>12 and r[2]==1,r)
  # a zebra without lights: the cars let me across
  r=E("g.begin('walk');const q=X.xs.find(c=>!c.light&&c.on.some(p=>p.n==='kopp-bill'));me.x=q.x-q.dz*(q.hw-1);me.z=q.z+q.dx*(q.hw-1);me.y=g.walkH(me.x,me.z);me.v=0;let low=99,st=0;for(let k=0;k<30*150&&!(st&&k>1200);k++){g.sim(1/30);for(const t of TF.cars)for(const e of t.path.xs)if(e.c===q){const d=e.s-t.s-t.k.hl;if(d>-3&&d<2&&k>200)low=Math.min(low,d);if(d>1&&d<9&&t.cv<.1)st=1}}return[low,st]");print('    ',r);ok('cars wait for somebody on a zebra',r[1]==1 and r[0]>1,r)
  # Bassås: two stops opposite each other, buses call at them, people wait there
  r=E("const B=g.ST.bass,o=[];for(const q of B){const[x,z]=q.at(1.2,2.5),b=q.path.xs.length;o.push(q.k,road(x,z),g.cell(x,z)&128)}const d=Math.hypot(B[0].at(0,0)[0]-B[1].at(0,0)[0],B[0].at(0,0)[1]-B[1].at(0,0)[1]);return[...o,d]");ok('two stops called Bassås, beside the street',r[:6]==['A',False,0,'B',False,0] and 15<r[6]<35,r)
  r=E("const B=g.ST.bass;g.begin('free');c.x=-225;c.z=300;const hit={};for(const q of B){const t=TF.cars.find(t=>t.path===q.path);t.s=q.s-60;t.init=0;t.last=null;t.stop=0;let st=0;for(let k=0;k<30*30;k++){X.step(1/30);TF.update(1/30);if(t.cv<.05&&Math.abs(t.s-q.s)<2)st+=1/30}hit[q.k]=+st.toFixed(1)}return hit");ok('the bus calls at both',5<r['A']<12 and 5<r['B']<12,r)
  r=E("g.begin('walk');me.x=-222;me.z=300;me.y=g.walkH(me.x,me.z);let w=0;for(let k=0;k<30*200;k++){g.sim(1/30);if(W.peds.some(p=>p.on&&p.at&&p.wait>2&&g.ST.bass.some(q=>Math.hypot(q.at(-2,1.3)[0]-p.x,q.at(-2,1.3)[1]-p.z)<7)))w++}return w/30");print('     somebody waits for',r,'s');ok('people wait for the bus',r>5,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
