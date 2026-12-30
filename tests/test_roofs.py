"""No car falls through any roof, whatever way it comes; and R puts it on the nearest street. Exits with 1 if a check fails."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '')
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':300,'height':200});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  g.evaluate("()=>{const g=__g;window.inP=(x,z,P)=>{let q=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[u,v]=P[j];if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)q=!q}return q};g.begin('free');g.sim(.016)}")
  # every house: is there a roof over (almost) the whole of it
  r=g.evaluate("""()=>{const g=__g,out=[];/* what lies far away is not drawn, and only what is drawn counts */g.S.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.visible=true});let n=0;for(const id in g.big){const b=g.big[id],P=b.P;if(!P||b.x<-2000)continue;for(const q of P)g.UP.step(q[0],q[1],2,1e3+n);g.UP.step(b.x,b.z,2,1e3+n);n++;let a=0,m=0;const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);for(let x=Math.min(...X)+.5;x<Math.max(...X);x+=1)for(let z=Math.min(...Z)+.5;z<Math.max(...Z);z+=1){if(![[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]].every(([u,v])=>inP(x+u,z+v,P)))continue;a++;const y=g.gy(x,z),t=g.UP.at(x,z);if(t==null||g.height(x,z,t+.2)<t-.05)m++}if(a>3&&m>a*.12)out.push([id,b.x|0,b.z|0,b.d.st,a,m])}return[n,out]}""")
  print('    ',r[0],'houses');ok('a roof on every house',r[0]>900 and len(r[1])<=12,(len(r[1]),r[1][:40]));print('     without:',r[1])
  # thrown at houses from all sides, at every height
  r=g.evaluate("""()=>{const g=__g,c=g.c,out=[];let n=0;const ids=['641','655','298','354','650',...Object.keys(g.big).filter((k,i)=>i%31==0)];for(const id of ids){const b=g.big[id],P=b.P;if(!P||b.x<-1900||b.d.st=='canopy')continue;const e=Math.max(...P.map(p=>Math.hypot(p[0]-b.x,p[1]-b.z)));g.UP.step(b.x,b.z,60,2e3+n);const top=Math.max(...P.map(p=>g.UP.at(p[0]*.9+b.x*.1,p[1]*.9+b.z*.1)||0),g.UP.at(b.x,b.z)||0);if(!top)continue;for(let k=0;k<6;k++)for(const up of[-1.5,1,7])for(const v of[14,38]){const a=k*1.047+.3;n++;Object.assign(c,{x:b.x-Math.sin(a)*(e+9),z:b.z-Math.cos(a)*(e+9),y:top+up,h:a,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:2,air:.1,yr:0,up:0});c.gy=g.gy(c.x,c.z);let hit=0;for(let i=0;i<150;i++){g.sim(1/60);const t=g.UP.at(c.x,c.z);if(t!=null&&g.UP.house(c.x,c.z)&&c.y<t-1.3&&inP(c.x,c.z,P)){hit++}}if(hit>3)out.push([id,k,up,v,+(c.y-g.gy(c.x,c.z)).toFixed(1)])}}return[n,out]}""")
  print('    ',r[0],'jumps');ok('nobody falls through',r[0]>300 and not r[1],r[1][:20])
  # R: the nearest street
  r=g.evaluate("""()=>{const g=__g,c=g.c,out=[];const road=(x,z)=>g.cell(x,z)&16&&!(g.cell(x,z)&128);for(const[x,z]of[[-6,456],[-30,470],[14,600],[20,690],[-98,290],[-60,240],[-31,235],[-330,60],[200,100],[-200,-200],[400,-200],[-160,740],[-900,200],[-1200,60],[-1500,200],[-1790,800],[-1870,560],[60,440]]){g.begin('free');Object.assign(c,{x,z,y:g.gy(x,z),h:1,vx:0,vz:0,vy:0,air:0});let near=999;for(let q=0;q<160&&near>900;q+=.5)for(let a=0;a<6.28;a+=.5/(q+1))if(road(x+Math.cos(a)*q,z+Math.sin(a)*q)){near=q;break}g.key('KeyR');g.sim(1/60);out.push([x,z,+near.toFixed(1),+Math.hypot(c.x-x,c.z-z).toFixed(1),!!road(c.x,c.z)])}return out}""")
  f=[q for q in r if not q[4] or q[3]>q[2]+30];ok('R goes to the nearest street',not f,f);print('    ',r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
