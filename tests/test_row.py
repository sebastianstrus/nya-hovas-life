"""The rowing boat at Oxsjön: two oars, two buttons, one oar alone goes round in circles, and the parents on the little island come home."""
import harness,sys
from playwright.sync_api import sync_playwright
R=[]
def ok(n,v,x=''):R.append(bool(v));print('ok  ' if v else 'FAIL',n,x,flush=True)
J='''()=>{const g=window.__g,W=g.W,me=W.me,M=g.MI,X=M.errands,B=X.boat,LK=g.LK,run=(n,d=1/30)=>{for(let i=0;i<n;i++)g.sim(d)},go=(x,z)=>{Object.assign(me,{x,z,v:0,kx:0,kz:0,air:0});me.y=g.height(x,z,99);W.snap()},J=LK.JT[2],at=u=>[J.x+Math.sin(J.a)*u,J.z+Math.cos(J.a)*u],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),
 /* row towards a place like a person would: both oars, and only one of them for a while when the bow points elsewhere */
 row=(x,z,r)=>{let t=0,s=0;while(Math.hypot(B.x-x,B.z-z)>r&&t<260){const e=wrap(Math.atan2(x-B.x,z-B.z)-B.h);if(s<=0){s=.74;const left=e<.12,right=e>-.12;if(left)X.pull(0);if(right)X.pull(1)}g.sim(1/30);t+=1/30;s-=1/30}return Math.round(t)};%s}'''
def play(p,mobile):
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':844,'height':390} if mobile else {'width':1100,'height':640},has_touch=mobile,is_mobile=mobile);harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');A=x.new_page();A.on('pageerror',lambda e:ok('no script error',False,str(e)));A.goto('http://127.0.0.1:8123/index.html');A.wait_for_function('window.__g',timeout=170000)
  E=lambda s:A.evaluate(J%s);T='phone: ' if mobile else ''
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('walk');run(4)")
  E("const o=X.G.row.o;go(o.x+1.2,o.z-1);run(6)");r=E("const f=W.find();W.act();run(2);return [f&&f.k,document.querySelector('#talk')?.innerText||'']");ok(T+'Astrid asks for help',r[0]=='talk' and 'Astrid' in r[1],r)
  E("M.start('row');run(2);go(...at(J.l*.6));run(4)");r=E("const f=W.find();W.act();run(3);return [f&&f.k,B.on,me.fix?.id,document.querySelector('#oars').hidden,[...document.querySelectorAll('#oars button')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,b.innerText.trim()]}),innerWidth,innerHeight]")
  ok(T+'into the boat, and there are two buttons',r[0]=='boat' and r[1] and r[2]=='row' and not r[3] and len(r[4])==2 and all(q[0]>=0 and q[2]<=r[5] and q[3]<=r[6] and q[2]-q[0]>=100 and q[3]-q[1]>=80 for q in r[4]),r[4])
  a=E("return B.o.map(o=>o.t)");A.locator('#oars button').nth(0).click(force=True);c=E("return B.o.map(o=>o.t)");ok(T+'a press on the left button pulls the left oar only',a[0]>1 and c[0]<.3 and c[1]>1,[a,c])
  if not mobile:
    E("run(40)");A.keyboard.press('d');c=E("return B.o.map(o=>o.t)");ok('key D pulls the right oar',c[1]<.3 and c[0]>.7,c)
  E("row(...at(60),12);B.v=B.w=0;run(30)")
  r=E("const h0=B.h,x0=B.x,z0=B.z;let h=0,was=B.h,far=0;for(let i=0;i<900;i++){if(i%23===0)X.pull(0);g.sim(1/30);h+=wrap(B.h-was);was=B.h;far=Math.max(far,Math.hypot(B.x-x0,B.z-z0))}return [h,far]");ok(T+'one oar alone: round in circles',r[0]<-7 and r[1]<32,r)
  r=E("run(120);let h=0,was=B.h;const x0=B.x,z0=B.z;for(let i=0;i<300;i++){if(i%23===0){X.pull(0);X.pull(1)}g.sim(1/30);h+=Math.abs(wrap(B.h-was));was=B.h}return [h,Math.hypot(B.x-x0,B.z-z0),B.v]");ok(T+'both together: straight on',r[0]<.5 and r[1]>25,r)
  r=E("const c=LK.ISLES[0].c,t=row(c[0],c[1],LK.ISLES[0].r+4.2);let n=0;while(W.find()?.k!=='aboard'&&n++<200)run(1);run(1);const f=W.find();return [t,f&&f.k,LK.shore(B.x,B.z),B.v]");ok(T+f'to the island in {r[0]} s',r[1]=='aboard' and r[2]<-.5,r)
  r=E("W.act();run(12);const L=X.old.map(o=>[Math.hypot(o.x-B.x,o.z-B.z),o.mv?.k,o.y-LK.LAKES[0].y]);return [B.crew,L,M.cur.s]");ok(T+'both are on board and sit',r[0]==1 and all(q[0]<2 and q[1]=='perch' and q[2]>0 for q in r[1]),r)
  if not mobile:E("const s=Math.sin(B.h),k=Math.cos(B.h),Y=LK.LAKES[0].y;g.free(B.x-s*2+k*3.8,Y+2.2,B.z-k*2-s*3.8,B.x,Y+.5,B.z);g.render()");A.screenshot(path='tests/out/row_crew.jpg',type='jpeg',quality=88)
  r=E("const h=X.boat,t=row(...at(J.l*.6),6.4);let n=0;while(W.find()?.k!=='ashore'&&n++<200)run(1);run(1);const f=W.find();const s=M.cur.s;W.act();run(3);return [t,f&&f.k,s,M.cur,me.fix,B.on,document.querySelector('#mfin')?.innerText,W.P.won.row,LK.deck(me.x,me.z)!=null||LK.shore(me.x,me.z)>0]");ok(T+f'and home again in {r[0]} s',r[1]=='ashore' and r[2]==2 and r[3] is None and r[4] is None and not r[5] and r[7]==1 and r[8],r)
  r=E("run(600);const a=X.G.row.o;return X.old.map(o=>[Math.hypot(o.x-a.x,o.z-a.z),LK.shore(o.x,o.z),o.at])");ok(T+'the parents walk to their daughter',all(q[0]<5 and q[1]>0 and q[2]==2 for q in r),r)
  r=E("M.start('row');run(2);const a=X.old.map(o=>LK.shore(o.x,o.z)),i=Math.hypot(X.old[0].x-LK.ISLES[0].c[0],X.old[0].z-LK.ISLES[0].c[1]);go(...at(J.l*.6));run(4);W.act();run(3);const on=B.on;M.stop();run(3);return [i,on,M.cur,B.on]");ok(T+'again, and stop: one stays in the boat and may row on',r[0]<11 and r[1] and r[2] is None and r[3],r)
  r=E("let n=0;while(W.find()?.k!=='ashore'&&n++<100)run(1);run(1);W.act();run(3);return [B.on,document.body.classList.contains('rowing'),document.querySelector('#oars').hidden]");ok(T+'and get out',r==[False,False,True],r)
  b.close()
with sync_playwright() as p:
  play(p,False)
  if '--quick' not in sys.argv:play(p,True)
print(sum(not v for v in R),'failed');sys.exit(not all(R))
