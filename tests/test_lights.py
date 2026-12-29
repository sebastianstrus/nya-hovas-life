# lamps give light at night: the list of the nearest ones, the low posts by the footpath, and what happens when one is knocked over
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':520});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page()
  err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and err.append(m.text[:300]))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=120000)
  ev=lambda js:g.evaluate('()=>{const g=__g,L=g.GLOW,S=n=>{for(let i=0;i<n;i++)g.sim(1/30)},lum=()=>{g.render();const c=document.createElement("canvas");c.width=90;c.height=52;const q=c.getContext("2d");q.drawImage(document.querySelector("canvas#c")||document.querySelector("canvas"),0,0,90,52);const d=q.getImageData(0,26,90,26).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/(d.length/4*3)};%s}'%js)
  r=ev("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');Object.assign(g.W.me,{x:-60,z:275});S(40);return [L.all.length,Math.max(...L.val.map(Math.abs))]");chk('many lamps, all dark by day',r[0]>200 and r[1]==0,r)
  r=ev("g.SKYW.choose({t:'night',w:'clear'});S(90);const a=lum(),n=[...L.val].filter((v,i)=>i%4==3&&v>1).length;L.val.fill(0);const b=lum();return[n,a,b]");chk('at night the nearest ones shine',r[0]>=12 and r[1]>r[2]*1.25,r)
  r=ev("return g.BR.items.filter(q=>q.kind=='cortenLight').map(q=>[g.cell(q.c[0],q.c[2])&208,g.KERB.size&&+(g.walkH(q.c[0],q.c[2])-g.gy(q.c[0],q.c[2])).toFixed(2)])");chk('no post stands on the paving',len(r)>=6 and all(q==[0,0] for q in r),r)
  r=ev("const q=g.BR.items.find(q=>q.kind=='cortenLight'),l=L.all.find(l=>Math.hypot(l.x-q.c[0],l.z-q.c[2])<.1),a=!!l.off();g.BR.hit(q.id,4,0,0,true);const k=l.off();const s=g.lamps[3],m=L.all[3],b=!!m.off();s.t=1;const e=m.off();s.t=0;return[a,k,b,e]");chk('a fallen lamp goes out',r==[False,True,False,True],r)
  chk('no errors',not err,err[:2]);print(len(bad),'failed');b.close();sys.exit(bool(bad))
