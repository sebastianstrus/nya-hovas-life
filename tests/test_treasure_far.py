# the far places of the treasure hunt: by helicopter, on foot to the clue, and back
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def chk(n,ok,x=''):
  print('ok  ' if ok else 'FAIL',n,x if not ok else '',flush=True);ok or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':700,'height':440});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:chk('no script error',False,str(e)))
  A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000)
  def ev(g,js):return g.evaluate('()=>{const g=window.__g,W=g.W,P=W.P,me=W.me;%s}'%js)
  ev(A,"g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');for(let i=0;i<5;i++)g.sim(.03);g.J.build()")
  # the far ones: fly there, land, get out, walk to it, read it, and back to the helicopter
  for i in range(17,23):
    r=ev(A,'''const h=g.MI.hunt,H=g.H,K=g.K,S=n=>{for(let k=0;k<n;k++)g.sim(1/30)},I=%d,p=h.PLACES[I],o=[];h.quit();h.start([0,1,2,3,4,I===5?6:5,I]);const q=h.cur;q.s=%d;q.r=[I,...q.r.slice(0,6)].slice(0,7);if(q.s)q.r=[0,1,2,3,4,5,I];h.place();let best=null;
      for(const[dx,dz]of [[0,-9.6],[6,0],[-6,0],[0,6],[0,-6],[9,0],[-9,0],[0,10],[10,10],[-10,10],[14,0],[-14,0]]){if(!H.on)H.start(0);Object.assign(H,{x:p[0]+dx,z:p[1]+dz,y:140,h:1,vx:0,vz:0,vy:0,landed:false,rp:1});S(4);H.photo();const t=H.at(H.x,H.z);if(t[2])continue;H.y=t[0]+7;const w=document.querySelector('#mis').innerText;K.ShiftLeft=1;for(let k=0;k<400&&!H.landed;k++)S(1);K.ShiftLeft=0;S(5);if(!H.landed)continue;if(!H.door())continue;H.stop();S(6);if(!W.on)continue;
        let k=0,f=null;K.KeyW=1;for(;k<400;k++){W.yaw=me.h=Math.atan2(q.x-me.x,q.z-me.z);S(1);f=W.find();if(f&&(f.k==='clue'||f.k==='chest'))break;f=null}K.KeyW=0;const e=[dx,dz,+Math.hypot(q.x-me.x,q.z-me.z).toFixed(1),+me.y.toFixed(1),+q.y.toFixed(1),f&&f.k,w];if(f){best=e;break}best=e;H.beside();S(3);W.find()?.f();S(3)}
      W.yaw+=.7;W.pitch=.25;W.snap();S(2);return best'''%(i,6 if i%2 else 0));g_=A;ev(A,'g.render()');A.screenshot(path=harness.OUT+'/far%d.jpg'%i,type='jpeg')
    chk('land and find place %d'%i,r and r[5] in('clue','chest'),r);print('    ',r)
    k=ev(A,"H=g.H;H.beside();for(let k=0;k<4;k++)g.sim(.03);const f=W.find();const n=f&&f.k;if(n==='heli')f.f();for(let k=0;k<4;k++)g.sim(.03);return[n,H.on]".replace('H=g.H;','const H=g.H;',1));chk('  and back into the helicopter',k==['heli',True],k)
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
