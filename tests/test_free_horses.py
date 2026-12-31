"""Horses for anybody, without a mission: three on the grass behind Pizzeria Luciana and the two beside Stella. Exits with 1 if a check fails."""
import harness,sys
bad=[]
def ok(n,v,i=''):
  print('ok ' if v else 'BAD',n,i if not v else '')
  if not v:bad.append(n)
def live(g):
  g.wait_for_function('__g.W.horses.ready')
  ev=lambda s:g.evaluate('''()=>{const g=__g,W=g.W,me=W.me,E=g.MI.errands,H=E.horses,run=(n,k=[])=>{for(const q of k)g.K[q]=1;for(let i=0;i<n;i++)g.sim(1/30);for(const q of k)g.K[q]=0},by=o=>{Object.assign(me,{x:o.x+Math.cos(o.h)*1.4,z:o.z-Math.sin(o.h)*1.4,v:0,air:0});me.y=g.walkH(me.x,me.z);run(2)};'''+s+'}')
  g.evaluate("window.__still=1")
  r=ev("g.begin('walk');run(3);if(W.P.busy())W.P.key('Escape');run(2);return[g.MI.cur,H.map(o=>[o.n,o.x,o.z,[0,1,2,3,4,5,6,7].some(a=>g.cell(o.x+Math.sin(a*.785)*1.4,o.z+Math.cos(a*.785)*1.4)&240)])]");L=r[1][3:]
  ok('three behind the pizzeria, on the grass',r[0] is None and len(L)==3 and all(((q[1]+318)**2+(q[2]-259)**2)**.5<24 and q[2]>q[1]*0+268 and not q[3] for q in L),r)
  r=ev('''const O=[];for(const k of[3,4,5,1,2,0]){const o=H[k];by(o);const f=W.find();W.act();run(2);const a=[f&&f.k,f&&f.name,me.ride];const x=me.x,z=me.z;W.yaw=me.h=k>2?2.2:me.h+Math.PI;run(50,['KeyW']);const d=Math.hypot(me.x-x,me.z-z),on=o.on&&Math.hypot(o.x-me.x,o.z-me.z)<.01;W.jump();run(6);const up=me.y-g.walkH(me.x,me.z);run(60);W.P.key('Digit1');run(5);const mv=me.mv&&me.mv.k;run(90);const q=W.find();W.act();run(2);O.push([...a,d,on,up,mv,q&&q.k,q&&q.name,me.ride,Math.hypot(o.x-me.x,o.z-me.z)])}return O''')
  ok('every one can be mounted, ridden, jumps, rears up and is left again, with no mission on',all(q[0]=='mount' and q[2]==2 and q[3]>3 and q[4] and q[5]>.3 and q[6]=='hrear' and q[7]=='off' and q[8]==q[1] and not q[9] and q[10]<2.5 for q in r),r);ok('each has a name of its own',len(set(q[1] for q in r))==6,r)
  r=ev('''const o=H[3];Object.assign(me,{x:-60,z:200});me.y=g.walkH(-60,200);run(4);const back=Math.hypot(o.x-o.at[0],o.z-o.at[1]);return[back]''');ok('left alone it is back on its grass',r[0]<.1,r)
  r=ev('''g.begin('walk');Object.assign(me,{x:-300,z:262});me.y=g.walkH(-300,262);const B=[];let m=0,w=0;for(let i=0;i<5400;i++){g.sim(1/15);for(const o of H.slice(3)){m=Math.max(m,Math.hypot(o.x-o.at[0],o.z-o.at[1]));w=Math.max(w,o.v);if(g.cell(o.x,o.z)&240)B.push([o.n,o.x,o.z])}}let near=99;for(let i=3;i<6;i++)for(let j=3;j<i;j++)near=Math.min(near,Math.hypot(H[i].x-H[j].x,H[i].z-H[j].z));return[m,w,B.length,near]''');ok('they graze about there, never on the street or in the house',.8<r[0]<5 and r[1]>.4 and r[2]==0 and r[3]>1.2,r)
harness.go([],live=live);print(len(bad),'failed');sys.exit(bool(bad))
