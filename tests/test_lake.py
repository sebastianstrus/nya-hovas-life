# Oxsjön: the way there and all the way round on foot, how far one can wade, the bridge, cars, stars and the land where it meets the old map
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x,flush=True);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':520});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:chk('no script error',False,str(e)));A.on('console',lambda m:chk('no shader error',False,m.text[:600]) if 'THREE.WebGLProgram' in m.text else None)
  A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000)
  ev=lambda js:A.evaluate('()=>{const g=window.__g,W=g.W,me=W.me,LK=g.LK,go=(x,z)=>{Object.assign(me,{x,z,v:0,kx:0,kz:0,air:0});me.y=g.height(x,z,99);W.snap()};%s}'%js)
  ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');for(let k=0;k<4;k++)g.sim(.03)")
  r=ev("const L=LK.LAKES;return[L.length,L[0].y,L[1].y,Math.min(...L[0].P.map(p=>p[0])),Math.max(...L[0].P.map(p=>p[0])),LK.shore(1150,-450),LK.shore(1256,-418)]");chk('the lake at its real height, with the tarn and the island',r[0]==2 and 62<r[1]<64 and 67<r[2]<69 and r[5]<-60 and r[6]>4,r)
  walk='''const pts=[];for(const[k,r]of WAY){const p=LK.lines[k].p.slice();if(r)p.reverse();pts.push(...p)}go(...pts[FROM]);let i=FROM,worst=0,len=0,t=0;g.K.KeyW=1;g.K.ShiftLeft=1;while(i<pts.length-1&&t<12000){t++;let n=0;while(i<pts.length-1&&Math.hypot(pts[i][0]-me.x,pts[i][1]-me.z)<2.6){i++;n=1}W.yaw=me.h=Math.atan2(pts[i][0]-me.x,pts[i][1]-me.z);const X=me.x,Z=me.z;g.sim(.05);len+=Math.hypot(me.x-X,me.z-Z);worst=n?0:worst+1;if(worst>120)break}g.K.KeyW=g.K.ShiftLeft=0;return{i,n:pts.length,at:[me.x,me.z].map(Math.round),len:Math.round(len),t}'''
  r=ev(walk.replace('FROM','14').replace('WAY',"[['oxv',0],['nw',0],['north',0],['east',0],['south',0],['west',0],['cab',1]]"));chk('from the car park, right round the lake and back',r['i']>=r['n']-1 and r['len']>2500,r)
  r=ev(walk.replace('FROM','0').replace('WAY',"[['kop',0]]"));chk('from the last street to the lake',r['i']>=r['n']-1,r)
  r=ev(walk.replace('FROM','0').replace('WAY',"[['kopm',0],['kopn',0]]"));chk('the other path through the wood',r['i']>=r['n']-1,r)
  r=ev("go(1096,-812);W.yaw=me.h=Math.PI*.05;g.K.KeyW=1;let n=0;for(let k=0;k<240;k++){g.sim(.05);n=Math.max(n,g.WADE.n)}g.K.KeyW=0;const d=LK.shore(me.x,me.z),h=LK.LAKES[0].y-me.y;return[d,h,n]");chk('one can wade out, not swim away',-7<r[0]<-4 and .8<r[1]<1.6 and r[2]>4,r)
  r=ev("const j=LK.JT[0];go(j.x+Math.sin(j.a)*1,j.z+Math.cos(j.a)*1);W.yaw=me.h=j.a;g.K.KeyW=1;for(let k=0;k<30;k++)g.sim(.05);g.K.KeyW=0;return[me.y-j.y,LK.shore(me.x,me.z)]");chk('and walk out on the jetty',abs(r[0])<.2 and r[1]<-3,r)
  r=ev("W.quit();Object.assign(g.c,{x:1086,z:-808,h:.1,vx:0,vz:8,vy:0,air:0});g.c.y=g.gy(g.c.x,g.c.z);let m=0;g.K.KeyW=1;for(let k=0;k<300;k++){g.sim(.033);m=Math.min(m,LK.shore(g.c.x,g.c.z))}g.K.KeyW=0;return[m,g.c.x,g.c.z,g.c.y]");chk('a car does not drive into the deep',-7.5<r[0]<-4,r)
  r=ev("const o=[];for(let z=-530;z<-24;z+=2)o.push(Math.abs(g.gy(672.05,z)-g.gy(671.95,z)));for(let x=424;x<670;x+=2)o.push(Math.abs(g.gy(x,-537.65)-g.gy(x,-537.55)));return Math.max(...o)");chk('no step where it meets the old map',r<.12,r)
  r=ev("return[W.P.STARS.filter(s=>LK.isIn(s[0],s[1])).length,W.P.STARS.length]");chk('stars in the wood too',2<=r[0]<=12 and r[1]==50,r)
  r=ev("let far=0,seen=0,under=0;for(let k=0;k<2600;k++){g.sim(.05);for(const t of g.traffic)if(t.x>660){seen++;far=Math.max(far,t.x);if(Math.abs(t.y-g.gy(t.x,t.z))>1)under++}}return[seen,far,under]");chk('cars turn in at the last houses',r[0]>0 and r[1]<700 and r[2]==0,r)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
