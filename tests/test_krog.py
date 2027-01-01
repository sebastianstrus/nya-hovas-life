"""Krogabäcksvägen up to Uggleberget: the kerb goes on without a break, the footway is level, and a car can drive up and park along the street."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i if not v else '',flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':700,'height':440});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.set_default_timeout(300000);g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  E=lambda js:g.evaluate("()=>{const g=window.__g,q=g.KROG,K=g.K,c=g.c,me=g.W.me,off=()=>{for(const k in K)K[k]=0};%s}"%js)
  r=E("let j=0,l=null;for(let s=0;s<=q.S;s+=.5){const k=q.at(s,q.kerb(s));if(l)j=Math.max(j,Math.hypot(k[0]-l[0],k[1]-l[1]));l=k}let st=0,sl=0;for(const w of[-2,0,2,4,5.4])for(let s=1;s<q.S-1;s+=.5){st=Math.max(st,Math.abs(g.gy(...q.at(s,w))-g.gy(...q.at(s+.5,w))))}for(let s=12;s<30;s++)sl=Math.max(sl,Math.abs(g.gy(...q.at(s,5.3))-g.gy(...q.at(s,6.9))));return[j,st,sl,q.S]");print('    ',r);ok('one unbroken kerb, no steps, and a level footway beside the cars',r[0]<1.4 and r[1]<.12 and r[2]<.05 and 40<r[3]<52,r)
  r=E("g.begin('free');const a=q.at(1,0),b=q.at(3,0);c.x=a[0];c.z=a[1];c.h=Math.atan2(b[0]-a[0],b[1]-a[1]);c.vx=c.vz=0;c.y=g.walkH(c.x,c.z);let s=1,top=0,far=0,n=0;while(s<q.S-3&&n++<30*25){let d=9e9;for(let t=s-3;t<s+6;t+=.25){const p=q.at(Math.max(0,t),0),e=Math.hypot(p[0]-c.x,p[1]-c.z);if(e<d){d=e;top=t}}s=Math.max(s,top);far=Math.max(far,d);off();const t=q.at(Math.min(q.S,s+7),0);let w=Math.atan2(t[0]-c.x,t[1]-c.z)-c.h;w=Math.atan2(Math.sin(w),Math.cos(w));if(w>.04)K.KeyA=1;if(w<-.04)K.KeyD=1;if(Math.hypot(c.vx,c.vz)<8)K.KeyW=1;g.sim(1/30)}off();return[s,far,n/30]");print('    ',r);ok('a car drives up to Uggleberget',r[0]>40 and r[1]<1.6 and r[2]<14,r)
  r=E("g.begin('walk');const a=q.at(3,5.2);me.x=a[0];me.z=a[1];me.y=g.walkH(me.x,me.z);let s=3,n=0,far=0;while(s<q.S-5&&n++<30*60){const w=s2=>(q.kerb(s2)+.26+q.out(s2))/2,t=q.at(s+1.5,w(s+1.5));if(Math.hypot(t[0]-me.x,t[1]-me.z)<1)s+=.5;g.W.yaw=Math.atan2(t[0]-me.x,t[1]-me.z);off();K.KeyW=1;g.sim(1/30);far=Math.max(far,Math.abs(me.y-g.gy(me.x,me.z)))}off();return[s,n/30,far]");print('    ',r);ok('and one can walk all along the footway',r[0]>39 and r[2]<.4,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
