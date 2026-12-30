"""On horseback: cars keep the horse out, from every side, at a gallop and in a leap; and the nine moves a rider has. Exits with 1 if a check fails."""
import harness,sys
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,'' if v else i)
  if not v:bad.append(n)
def live(g):
  ev=lambda js:g.evaluate('()=>{const g=__g,W=g.W,P=W.P,me=W.me,E=g.MI.errands,run=(n,d=1/60)=>{for(let i=0;i<n;i++)g.sim(d)},off=()=>{for(const k in g.K)g.K[k]=0},up=(x,z,h)=>{if(me.ride!==2){Object.assign(me,{x,z,h});Object.assign(E.stella,{x,z,h,y:g.height(x,z)});E.ride(1)}Object.assign(me,{x,z,h,v:0,air:0,vy:0});me.y=g.height(x,z,60);W.yaw=h};'+js+'}')
  g.evaluate("()=>__g.W.horses.ready");ev("window.__still=1;g.traffic.length=0;g.begin('walk');run(5)")
  r=ev("""const L=g.LOT.filter(p=>!p.net&&p.x>-120&&p.x<60),o=[];let n=0;const inside=p=>{let m=9;for(const a of[.95,0,-.75]){const x=me.x+Math.sin(me.h)*a-p.x,z=me.z+Math.cos(me.h)*a-p.z,s=Math.sin(p.h),k=Math.cos(p.h);m=Math.min(m,Math.max(Math.abs(x*k-z*s)-p.hw,Math.abs(x*s+z*k)-p.hl))}return m};
    for(let i=0;i<L.length&&n<48;i+=2){const p=L[i];for(const a of[p.h,p.h+Math.PI,p.h+1.57]){const R=7,x=p.x-Math.sin(a)*R,z=p.z-Math.cos(a)*R;if(g.cell(x,z)&144||L.some(q=>q!==p&&Math.hypot(q.x-x,q.z-z)<3.2))continue;for(const J of[0,1]){up(x,z,a);me.v=10;g.K.KeyW=1;g.K.ShiftLeft=1;let w=9;for(let t=0;t<75;t++){if(J&&Math.hypot(me.x-p.x,me.z-p.z)<4.6&&me.air<=0)W.jump();run(1);w=Math.min(w,inside(p))}off();run(40);const e=L.concat(g.LOT).map(q=>q.net?9:inside(q)).reduce((a,b)=>Math.min(a,b),9);n++;if(w<.12||e<.12)o.push([i,J,+w.toFixed(2),+e.toFixed(2)])}}}return[n,o]""")
  ok('no horse ends up in a parked car',r[0]>=20 and not r[1],r)
  r=ev("up(-430,1935,1);const c=W.car;W.car={x:-430+6*Math.sin(1),z:1935+6*Math.cos(1),y:me.y,h:0};me.v=10;g.K.KeyW=1;g.K.ShiftLeft=1;let w=9;for(let t=0;t<80;t++){if(t===18)W.jump();run(1);w=Math.min(w,Math.hypot(me.x-W.car.x,me.z-W.car.z))}off();W.car=c;return w");ok('nor in my own car',r>1.2,r)
  r=ev("const o=[];for(let i=0;i<9;i++){up(-430,1935,1);run(20);P.key('Digit'+(i+1));run(3);const k=me.mv?.k,b=E.stella;run(25);const n=k==='hgraze'||k==='hprance';const h0=me.h;run(220);o.push([k,!!me.mv===n,me.ride]);P.pose(null)}return o");ok('nine moves on the keys 1 to 9',[q[0] for q in r]==['hrear','hbow','hpaw','hkick','hspin','hprance','hneigh','hgraze','hwave'] and all(q[1] and q[2]==2 for q in r),r)
  r=ev("up(-430,1935,1);run(20);P.move('hrear');run(60);const S=E.stella,y=W.horses.joint(0,'head').y-me.y,f=W.horses.joint(0,'fpasL').y-me.y,h=W.horses.joint(0,'hpasL').y-me.y;run(130);const f2=W.horses.joint(0,'fpasL').y-me.y;return[y,f,h,f2]") ;ok('it stands on its hind legs and comes down again',r[0]>2.2 and r[1]>.8 and r[2]<.2 and r[3]<.2,r)
  r=ev("up(-430,1935,1);run(20);const a=me.h;P.move('hspin');run(130);const d=me.h-a;P.move('dance');const no=me.mv?.k;P.move('hwave');g.K.KeyW=1;run(30);const w=me.mv?.k;P.move('hbow');run(3);const b=me.mv?.k;off();run(40);P.move('hgraze');run(20);E.ride(0);run(3);const z=me.mv?.k;P.move('hrear');return[d,no,w,b,z,me.mv?.k]");ok('a full turn; waving while riding, bowing only at rest; nothing left over on foot',abs(r[0]-6.283)<.25 and r[1] is None and r[2]=='hwave' and r[3] is None and r[4] is None and r[5] is None,r)
harness.go([],mobile=False,live=live);print(len(bad),'failed');sys.exit(bool(bad))
