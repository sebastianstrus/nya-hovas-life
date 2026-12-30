# things a car must not drive through: the obstacles for the horses, the playgrounds, the low wall at Uggleberget; and who may pass them all the same
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  # a car standing at a, then pushed towards b: how far beyond the line between them did it get, and did it fly
  E=lambda js:g.evaluate('''()=>{const g=window.__g,W=g.W,me=W.me,MI=g.MI,E=MI.errands,c=g.c,sim=(n,d=1/60)=>{for(let i=0;i<n;i++)g.sim(d)},car=(x,z,X,Z,v)=>{const h=Math.atan2(X-x,Z-z),l=Math.hypot(X-x,Z-z);Object.assign(c,{x,z,h,vx:0,vz:0,vy:0,yr:0});c.y=g.gy(x,z);sim(30);Object.assign(c,{x,z,h,vx:Math.sin(h)*v,vz:Math.cos(h)*v});let far=-99;for(let i=0;i<110;i++){sim(1);far=Math.max(far,((c.x-X)*Math.sin(h)+(c.z-Z)*Math.cos(h)))}return +far.toFixed(2)},walk=(x,z,X,Z)=>{const h=Math.atan2(X-x,Z-z);Object.assign(me,{x,z,h,v:0,air:0,vy:0});me.y=g.height(x,z,99);W.yaw=h;g.K.KeyW=1;sim(110,1/30);g.K.KeyW=0;return +((me.x-X)*Math.sin(h)+(me.z-Z)*Math.cos(h)).toFixed(2)};'''+js+'}')
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('free');sim(4)")
  T=[('the swings, between the legs',(-371-4,1795-11),(-371-4,1795-4)),('a leg of the swings',(-371-10,1795-4),(-371-6.2,1795-4)),('the tower',(-371+3.5,1795+10),(-371+3.5,1795+3)),('the slide',(-371+1,1795+9),(-371+1,1795+2.4)),('the sand box',(-371-10,1795+4),(-371-4.9,1795+4)),('the rocking horse',(-371+1,1795-11),(-371+1,1795-5))]
  for n,a,q in T:
    r=E(f"return[car({a[0]},{a[1]},{q[0]},{q[1]},8),car({a[0]},{a[1]},{q[0]},{q[1]},17)]");ok('a car stops at '+n,max(r)<-.5,r)
  r=E("return[car(-92,351,-90.2,345.6,9),car(-80,356,-77.6,350.8,9)]");ok('and at the low wall by the cycle path',max(r)<0,r)
  FE="return E.JUMPS.filter(j=>j.walls).map(j=>{const s=Math.sin(j.a),k=Math.cos(j.a);const a=car(j.x-s*8,j.z-k*8,j.x,j.z,8),b=car(j.x+s*8,j.z+k*8,j.x,j.z,16);return[j.k,j.g.visible,a,b]})"
  r=E(FE);ok('a car stops at every obstacle of the ride, without any mission',len(r)==5 and all(q[1] is True and max(q[2:])<-.5 for q in r),r)
  r=E("MI.start('horse');sim(3);"+FE);ok('and during the ride',len(r)==5 and all(q[1] is True and max(q[2:])<-.5 for q in r),r)
  r=E("MI.stop();sim(3);const o=[];g.S.traverse(m=>{if(typeof m.visible!='boolean')o.push(m.name||m.type)});return o");ok('nothing is shown by mistake',not r,r)
  R="const Y=g.PK.RAIL,t=Y.at(0);"
  r=E("return[car(-442.4-6,2191.3-6,-442.4,2191.3,8)]");ok('and at the water trough by the stables',r[0]<-.5,r)
  r=E("return E.JUMPS.filter(j=>j.k==='pole').map(j=>{const s=Math.sin(j.a),k=Math.cos(j.a);car(j.x-s*7,j.z-k*7,j.x,j.z,8);return j.f>0})");ok('and takes the poles in the ring down',all(r),r)
  r=E("g.begin('walk');sim(3);MI.start('horse');sim(3);const j=E.JUMPS.find(j=>j.k==='wall'),s=Math.sin(j.a),k=Math.cos(j.a);const a=walk(j.x-s*4,j.z-k*4,j.x,j.z);E.ride(1);const b=walk(j.x-s*4,j.z-k*4,j.x,j.z);E.ride(0);MI.stop();sim(3);return[a,b]");ok('on foot one stops at the stone wall, a horse gets past it',r[0]<0 and r[1]>1,r)
  r=E("return[walk(-375,1786,-375,1791),walk(-367.5,1803,-367.5,1797),walk(-381,1799,-374.5,1799)]");ok('children still get between the swings, under the tower and into the sand',min(r)>-.2,r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
