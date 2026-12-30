# the horses: hooves that stand do not slide, every gait has its order of footfalls, the rider sits in the saddle, grazing reaches the grass, jumping lifts the legs
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)));g.on('console',lambda m:ok('no shader error',False,m.text[:600]) if 'Shader Error' in m.text else 0)
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);g.evaluate("__g.W.horses.ready")
  E=lambda js:g.evaluate('()=>{const g=window.__g,W=g.W,me=W.me,H=W.horses,st=g.MI.errands.stella;'+js+'}')
  E("g.SKYW.choose({t:'day',w:'clear'});g.begin('free');g.sim(.03);g.sim(.03)")
  # a horse on flat ground far up in the air, straight ahead at a steady pace
  RUN="""const run=(v,o={})=>{const i=H.count-1,q={x:0,y:500,z:0,h:0,s:1,ph:0,v,...o},K=['hpasL','fpasL','hpasR','fpasR'],land=[[],[],[],[]],slip=[0,0,0,0],on=[0,0,0,0],was=[];const L=1.2+.36*Math.min(11,v),dt=1/60;let low=9,seat=[9,-9];for(let n=0;n<400;n++){q.z+=v*dt;q.ph+=v*dt*2*Math.PI/L;H.draw(i,q,1000+n*dt);if(n<150)continue;seat=[Math.min(seat[0],q.bob),Math.max(seat[1],q.bob)];K.forEach((k,j)=>{const a=H.joint(i,k,[0,-(k[0]=='f'?.10:.11),.07]),y=a.y-500;low=Math.min(low,y);const d=y<.001;if(d&&!on[j])land[j].push(q.ph/2/Math.PI%1);if(d&&was[j]&&on[j])slip[j]=Math.max(slip[j],Math.abs(a.z-was[j].z)/dt);on[j]=d;was[j]=a})}H.hide(i);return{land:land.map(l=>l.length?+l[l.length-1].toFixed(2):null),slip:slip.map(s=>+s.toFixed(2)),low:+low.toFixed(3),seat}};"""
  for n,v,order in(('walk',1.7,[0,.25,.5,.75]),('trot',4,[0,.5,.5,0]),('canter',6.8,[0,.34,.32,.62]),('gallop',10.5,[0,.42,.13,.56])):
    r=E(RUN+f"return run({v})");rel=[None if q is None else (q-r['land'][0]+.03)%1-.03 for q in r['land']]
    ok(f'the {n} has its order of footfalls',all(q is not None and abs(q-o)<.07 for q,o in zip(rel,order)),rel);ok(f'and hooves that stand do not slide at a {n}',max(r['slip'])<v*.12+.05 and r['low']>-.03,(r['slip'],r['low']))
  r=E("const i=H.count-1,q={x:0,y:500,z:0,h:0,s:0,ph:0,v:0,eat:1};for(let n=0;n<120;n++)H.draw(i,q,2000+n/40);const a=H.joint(i,'head',[0,-.42,.40]);const c=H.joint(i,'head');H.hide(i);return[a.y-500,a.z,c.y-500]");ok('grazing, the lips are at the grass, in front of the feet',-.06<r[0]<.12 and r[1]>.75,r)
  r=E("const i=H.count-1,q={x:0,y:500,z:0,h:0,s:1,ph:0,v:9,air:1,vy:1,pit:-.07};for(let n=0;n<40;n++)H.draw(i,q,3000+n/40);const y=['hpasL','fpasL','hpasR','fpasR'].map(k=>+(H.joint(i,k).y-500).toFixed(2));H.hide(i);return y");ok('over a fence all four legs are drawn up',min(r)>.35,r)
  r=E("g.begin('walk');g.sim(.03);me.x=st.x+1.5;me.z=st.z;g.sim(.03);g.MI.errands.ride(1);const RD=g.PK.ride;me.x=RD[20][0];me.z=RD[20][1];me.y=g.height(me.x,me.z,99);me.h=W.yaw=Math.atan2(RD[23][0]-me.x,RD[23][1]-me.z);g.K.KeyW=1;let lo=9,hi=-9;for(let n=0;n<150;n++){g.sim(1/40);if(n>60){const p=W.P.view(me),a=H.joint(0,'root',[0,.25,0]);lo=Math.min(lo,p.y-a.y);hi=Math.max(hi,p.y-a.y)}}g.K.KeyW=0;return[lo,hi,Math.hypot(W.P.view(me).x-st.x,W.P.view(me).z-st.z)]");ok('the rider stays in the saddle at a trot',r[1]-r[0]<.12 and r[2]<.3,r)
  r=E("const t=performance.now();const i=H.count-1,q={x:0,y:500,z:0,h:0,s:1,ph:0,v:6};for(let n=0;n<600;n++){q.ph+=.1;H.draw(i,q,4000+n/60)}H.hide(i);return(performance.now()-t)/600");ok('a horse costs little to move',r<.6,round(r,3))
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
