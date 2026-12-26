"""Adds the car park at Berguven 34, its drive and the full width of Uggleberget to the road map (assets/roads.png, red channel: distance to the road edge, 1/16 m, 128 = edge).
Run once on the original picture: python3 widen_uggleberget.py original.png assets/roads.png"""
import sys,cv2,numpy as np
im=cv2.imread(sys.argv[1],-1);H,W=im.shape[:2];S=1344/W;X0,Z0=-672,-S*H/2
x0,x1,z0,z1=-125,60,335,410;i0,i1,j0,j1=int((x0-X0)/S),int((x1-X0)/S),int((z0-Z0)/S),int((z1-Z0)/S)
X,Z=np.meshgrid(X0+(np.arange(i0,i1)+.5)*S,Z0+(np.arange(j0,j1)+.5)*S)
def segd(L):
  d=np.full(X.shape,1e9)
  for(a,b),(c,e)in zip(L,L[1:]):
    u,v=c-a,e-b;t=np.clip(((X-a)*u+(Z-b)*v)/(u*u+v*v),0,1);d=np.minimum(d,np.hypot(X-a-u*t,Z-b-v*t))
  return d
def poly(P):
  ins=np.zeros(X.shape,bool);n=len(P)
  for i in range(n):
    (a,b),(c,e)=P[i],P[i-1];ins^=((b>Z)!=(e>Z))&(X<(c-a)*(Z-b)/((e-b)or 1e-9)+a)
  d=segd(P+[P[0]]);return np.where(ins,d,-d)
def smax(a,b,k):
  h=np.maximum(k-np.abs(a-b),0)/k;return np.maximum(a,b)+h*h*k/4
KERB=[(-106,343),(-100.2,346.9),(-94.6,349),(-89.1,351.5),(-83.6,354.1),(-77.8,355.9),(-71.9,357.5),(-66.2,359),(-59.1,360.5),(-53.2,361.7),(-47.3,362.95),(-41.5,364.1),(-35.4,365.4),(-29.3,366.7),(-23.3,367.8),(-17.3,368.7),(-11.4,369.7),(-4,370.8),(2.1,371.4),(8.2,371.9),(14,372.4),(20.2,372.9),(26,373.6),(32.2,374.4),(37.1,375.3),(41.5,376.6),(45.6,378.7)]
MID=[(-106,346),(-100,349),(-94,352.2),(-88,355.2),(-82,357.3),(-76,359.4),(-70,361.4),(-64,362.7),(-58,363.6),(-52,364.6),(-46,366.8),(-37,368.2),(-23,370.6),(-6,373),(8,374.2),(20,375.2),(32,376.6),(40,378.6),(44,380.8)]
R=(im[j0:j1,i0:i1,2].astype(float)-128)/16
R=np.maximum(R,poly(KERB+MID[::-1]))
lot=smax(poly([(5.4,374),(14.6,374.6),(14.6,381),(18.7,381.6),(18.7,393.6),(5,393.6),(5,381)]),1.7-segd([(7,384.8),(2.6,386.9),(-1,387.6),(-7,388.4),(-12.6,389.8),(-16.4,392.6),(-18,397),(-19.6,401),(-22.4,405.2)]),3)
R=smax(R,lot,4.5)
im[j0:j1,i0:i1,2]=np.clip(np.round(R*16+128),0,255);cv2.imwrite(sys.argv[2],im,[cv2.IMWRITE_PNG_COMPRESSION,9])
