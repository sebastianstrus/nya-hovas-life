"""The square map: the land between the older parts, its streets and houses, the seams, the edge and the water."""
import harness,sys
from playwright.sync_api import sync_playwright
R=[]
def ok(n,v):R.append(bool(v));print('ok  ' if v else 'FAIL',n,'' if v else v)
def run(p):
  j=lambda s:p.evaluate('()=>{const g=window.__g,OU=g.OU;'+s+'}')
  j("g.begin('walk');g.sim(.03)")
  a=j("return [OU.X0,OU.Z0,OU.X1-OU.X0,OU.Z1-OU.Z0,OU.HO.length,OU.ROADS.filter(r=>r.c).reduce((s,r)=>s+r.p.length*3.5,0)/1000]");ok(f'a square of {a[2]} x {a[3]} m',a[2]==a[3]==4200);ok(f'{a[4]} houses, {a[5]:.0f} km of streets',a[4]>1800 and a[5]>40)
  # the seams: a step between old and new ground that a car or a walker would feel
  s=j("let n=0,bad=[],w=0;for(let x=OU.X0+12;x<OU.X1-12;x+=5)for(let z=OU.Z0+12;z<OU.Z1-12;z+=5){const h=OU.has(x,z);for(const[a,b]of[[5,0],[0,5]]){if(OU.has(x+a,z+b)===h)continue;let lo=0,hi=1;for(let k=0;k<14;k++){const m=(lo+hi)/2;OU.has(x+a*m,z+b*m)===h?lo=m:hi=m}const u=g.gy(x+a*lo,z+b*lo),v=g.gy(x+a*hi,z+b*hi);n++;const d=Math.abs(u-v);w=Math.max(w,d);if(d>.7&&Math.max(u,v)>.3)bad.push([Math.round(x),Math.round(z),+u.toFixed(1),+v.toFixed(1)])}}return [n,bad.length,w,bad.slice(0,30)]");ok(f'seams level ({s[0]} places, {s[1]} steps, worst {s[2]:.1f} m) {s[3]}',s[1]<=s[0]*.01)
  t=j("let off=0,n=0,jump=0;const P=new Set(g.traffic.map(t=>t.path));for(const p of P)for(let i=1;i<p.x.length;i++){if(!OU.has(p.x[i],p.z[i]))continue;n++;if(!(g.cell(p.x[i],p.z[i])&16))off++;const y=g.height(p.x[i],p.z[i],(p.Y??g.gy(p.x[i],p.z[i]))+1),q=p.Y??y;p.Y=y;jump=Math.max(jump,Math.abs(y-q))}return [n,off,jump]");ok(f'cars keep to the new streets ({t[0]} points, {t[1]} beside, steepest step {t[2]:.2f} m)',t[0]>3000 and t[1]<t[0]*.03 and t[2]<1.6)
  w=j("""const W=g.W,me=W.me,o=[],at=(x,z,h,n)=>{Object.assign(me,{x,z,v:0,kx:0,kz:0,air:0});me.y=g.height(x,z,99);W.snap();g.K.KeyW=g.K.ShiftLeft=1;for(let i=0;i<n;i++){W.yaw=me.h=h;g.sim(.05)}g.K.KeyW=g.K.ShiftLeft=0;return [Math.round(me.x),Math.round(me.z),+OU.depth(me.x,me.z).toFixed(2)]};
   o.push(at(-1755,1150,-Math.PI/2,500));o.push(at(665,-10,Math.PI/2,100));o.push(at(660,300,Math.PI/2,200));return o""");ok(f'the sea stops a walker before it is deep: {w[0]}',w[0][2]<1.6 and w[0][0]<-1775 and w[0][2]>.4);ok(f'on foot out to the east: {w[1:]}',w[2][0]>690)
  # drive: out of the old map to the north, over the bridge, out to every edge
  d=j("""const c=g.c,W=g.W,L=[];W.on&&g.sim(0);const go=(x,z,h,n,want)=>{g.begin('lap');g.place({x,z,dx:Math.sin(h),dz:Math.cos(h)},999);let up=0;for(let i=0;i<n;i++){g.K.KeyW=1;const y=c.y;g.sim(1/60);up=Math.max(up,Math.abs(c.y-y))}g.K.KeyW=0;L.push([Math.round(c.x),Math.round(c.z),+up.toFixed(2)])};
   go(-349,-500,Math.PI,240);go(1380,1000,Math.PI/2,900);go(-900,2700,0,600);go(-1000,-1400,Math.PI,900);return L""");ok(f'one drives out of the old map to the north: {d[0]}',d[0][1]<-560);ok(f'the edges stop the car: {d[1:]}',d[1][0]<=1492 and d[2][1]<=2737 and d[3][1]>=-1447)
  b=j("return OU.BR.map(b=>{const x=b.x,z=b.z;return [g.height(x,z,999)-g.gy(x,z),g.height(x,z,g.gy(x,z)+.5)-g.gy(x,z)]})");ok(f'bridges can be crossed above and below {b}',len(b)==3 and all(q[0]>3.5 and abs(q[1])<.1 for q in b))
  m=j("const B=[...document.querySelectorAll('script')].length;g.MAP.open();const v=g.MAP.view;const r=[v.x,v.z];g.MAP.close();return r");ok(f'the big map is centred on the square {m}',abs(m[0]+600)<2 and abs(m[1]-645)<2)
  h=j("let n=0,bad=0;for(const q of OU.HO){n++;if(g.OU.depth(q.x,q.z)>0||g.OU.has(q.x,q.z)&&!(g.cell(q.x,q.z)&128)&&!q.poly)bad++}return [n,bad]");ok(f'houses stand on land and count as houses ({h[1]} of {h[0]} not)',h[1]<h[0]*.02)
  e=j("const m=[];for(const n of g.J.TX?['fall']:[])m.push(n);return [[-2160,-240],[-2344,-604],[-2560,-700],[-2004,207]].map(([x,z])=>g.J.landY(x,z))");ok(f'the courses at sea are still water {e}',all(v<-.5 for v in e))
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':520});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:ok('no script error '+str(e),False));A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000);run(A);b.close()
print(sum(not v for v in R),'failed');sys.exit(not all(R))
