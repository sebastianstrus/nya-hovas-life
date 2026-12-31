"""The low concrete planters and benches outside the gym: one cannot walk into them, one can jump up and stand on top, and get down.
And the sea is one piece: open water south of the map, without strips. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':300,'height':200});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  r=g.evaluate("""()=>{const g=__g,W=g.W,me=W.me,o=[];g.begin('walk');g.sim(.016);for(const b of g.LOW){const in_=(m=0)=>{const dx=me.x-b.x,dz=me.z-b.z,k=Math.cos(b.a),s=Math.sin(b.a);return Math.abs(dx*k-dz*s)<b.w-m&&Math.abs(dx*s+dz*k)<b.d-m};let sunk=0,walkIn=0,top=0,down=1;
   for(const jump of[0,1])for(let a=0;a<8;a++){const h=a*.785+.1;Object.assign(me,{x:b.x-Math.sin(h)*3.4,z:b.z-Math.cos(h)*3.4,h,v:0,vy:0,air:0,over:0});me.y=g.height(me.x,me.z);W.yaw=h;W.lookT=9;g.K.KeyW=1;let on=0;for(let i=0;i<150;i++){if(jump&&i%25==0)W.jump();g.sim(1/60);if(in_()&&me.y<b.y-.12)sunk++;if(in_(.02)&&me.air<=0&&!jump)walkIn++;if(in_()&&me.air<=0&&Math.abs(me.y-b.y)<.05)on=1}g.K.KeyW=0;top+=on}
   Object.assign(me,{x:b.x,z:b.z,y:b.y+.3,v:0,vy:0,air:.01,over:0});for(let i=0;i<40;i++)g.sim(1/60);const st=Math.abs(me.y-b.y)<.03;g.K.KeyW=1;for(let i=0;i<120;i++)g.sim(1/60);g.K.KeyW=0;down=!in_()&&me.y<b.y-.2;o.push([+b.x.toFixed(1),+b.z.toFixed(1),sunk,walkIn,top,st,down])}return o}""")
  print(r);ok('eight things to stand on',len(r)>=7,len(r));ok('nobody sinks in',all(q[2]==0 for q in r),r);ok('nobody walks in',all(q[3]==0 for q in r),r);ok('one can jump up',all(q[4]>0 for q in r),r);ok('stands on top and gets down',all(q[5] and q[6] for q in r),r)
  r=g.evaluate("""()=>{const J=__g.J,o=[];for(let x=-1930;x<-1840;x+=20)for(const z of[925,1000,1400,1430])o.push(J.landY(x,z));return Math.max(...o)}""");ok('open sea between the islands in the south',r<-1,r);b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
