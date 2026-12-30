import numpy as np,sys
from PIL import Image
def shade(v,t,n,col,view,W=900,H=620,c=(0,1.05,.3),span=3.1,k=8):
    """a small z-buffer renderer (points on triangles)"""
    a,b=view;R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);R=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])@R
    p=(v-np.array(c))@R.T;m=n@R.T;s=W/span;X=p[:,0]*s+W/2;Y=H/2-p[:,1]*s;Z=p[:,2]
    im=np.full((H,W,3),(205,214,222),float);zb=np.full((H,W),-1e9);L=np.array([.45,.75,.5]);L/=np.linalg.norm(L)
    k=max(k,int(24/span));uv=[(i/k,j/k) for i in range(k+1) for j in range(k+1-i)]
    A,B,C=t.T
    for u,w in uv:
        q=1-u-w;x=(X[A]*q+X[B]*u+X[C]*w).astype(int);y=(Y[A]*q+Y[B]*u+Y[C]*w).astype(int);z=Z[A]*q+Z[B]*u+Z[C]*w;g=m[A]*q+m[B]*u+m[C]*w;g/=np.linalg.norm(g,axis=1)[:,None]+1e-9
        ok=(x>=0)&(x<W)&(y>=0)&(y<H);o=np.argsort(z);o=o[ok[o]];l=.28+.75*np.clip(np.abs(g@L)*np.sign(g@L),0,1)+.12*g[:,1];sp=np.clip(g@((L+[0,0,1])/np.linalg.norm(L+[0,0,1])),0,1)**30*45
        cc=(col[A]*l[:,None]+sp[:,None])[o];yy,xx,zz=y[o],x[o],z[o];np.maximum.at(zb,(yy,xx),zz);vis=zz>=zb[yy,xx]-.004;im[yy[vis],xx[vis]]=cc[vis]
    return np.clip(im,0,255).astype(np.uint8)
def sheet(v,t,n,col,out,views=((-np.pi/2,0),(-2.2,.12),(-.6,.15),(np.pi+.5,.15)),**k):
    I=[shade(v,t,n,col,w,**k) for w in views];Image.fromarray(np.vstack([np.hstack(I[:2]),np.hstack(I[2:4])])).save(out,quality=88)
