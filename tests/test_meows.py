"""A cat is heard only when it is close by: not from 20 m, not from high above, not from inside the gym."""
from harness import go
import re,io,contextlib
f=io.StringIO()
with contextlib.redirect_stdout(f):
    go([('_m','''g.begin("walk");const W=g.W,me=W.me,k=W.cats.find(c=>W.st[c.i]<2&&c.o.way!=="shy"&&c.o.way!=="runner")||W.cats[0],o=[];
const count=(d,up,room)=>{W.meows=0;for(let i=0;i<900;i++){me.x=k.x+d;me.z=k.z;me.y=k.y+up;me.v=0;me.air=0;if(room)me.y=12;W.update(.033,g.K)}return W.meows};
o.push(count(3,0),count(20,0),count(60,0),count(3,-20,1));return "MEOWS "+JSON.stringify(o)''')])
s=f.getvalue();print(s[-600:]);n=[int(x) for x in re.search(r'MEOWS \[(.*?)\]',s)[1].split(',')]
assert 2<=n[0]<=7 and n[1]==n[2]==n[3]==0,n
print('meows ok')
