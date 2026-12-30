"""Brottkärrsvägen lies on top of the ground from the roundabout to the car park by the sea: nothing green shows through the tarmac."""
import harness,sys
bad=[]
def live(g):
  r=g.evaluate("""()=>{const g=__g,A=g.WE,L=A.L,o=[];let w=-9;for(let i=20;i<1020;i++)for(const v of[-3.6,-2,0,2,3.6]){const[x,z]=A.at(i,v),d=A.ground(x,z)-L.y[i];if(x<A.X1&&d>w)w=d;if(x<A.X1&&d>.005)o.push([i,v,+x.toFixed(1),+d.toFixed(3)])}return[w,o.length,o.slice(0,12)]}""")
  print(r)
  if r[1]:bad.append(r)
  # no bush reaches over the edge of the carriageway
  r=g.evaluate("""()=>{const g=__g,T=g.T,A=g.WE,m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),o=[];let n=0;g.S.traverse(I=>{if(!I.isInstancedMesh||!I.material?.alphaTest)return;const G=I.geometry;G.computeBoundingBox();const b=G.boundingBox,w=Math.max(b.max.x,-b.min.x,b.max.z,-b.min.z);if(b.max.y>4||b.max.y<.3)return;for(let i=0;i<I.count;i++){I.getMatrixAt(i,m);m.premultiply(I.matrixWorld);m.decompose(p,q,s);if(s.x<.01||p.x>A.X1)continue;const N=A.near(p.x,p.z);if(!N)continue;n++;const e=Math.abs(N.o)-w*s.x*.8-4.2;if(e<0)o.push([+p.x.toFixed(1),+p.z.toFixed(1),+e.toFixed(2)])}});return[n,o]}""")
  print(r)
  if r[1] or r[0]<500:bad.append(r)
harness.go([],live=live);print(len(bad),'failed');sys.exit(bool(bad))
