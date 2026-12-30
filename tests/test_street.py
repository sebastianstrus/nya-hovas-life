"""Brottkärrsvägen lies on top of the ground from the roundabout to the car park by the sea: nothing green shows through the tarmac."""
import harness,sys
bad=[]
def live(g):
  r=g.evaluate("""()=>{const g=__g,A=g.WE,L=A.L,o=[];let w=-9;for(let i=20;i<1020;i++)for(const v of[-3.6,-2,0,2,3.6]){const[x,z]=A.at(i,v),d=A.ground(x,z)-L.y[i];if(x<A.X1&&d>w)w=d;if(x<A.X1&&d>.005)o.push([i,v,+x.toFixed(1),+d.toFixed(3)])}return[w,o.length,o.slice(0,12)]}""")
  print(r)
  if r[1]:bad.append(r)
harness.go([],live=live);print(len(bad),'failed');sys.exit(bool(bad))
