import time,json,base64;t0=time.time()
from sculpt import *;import look,scipy.sparse as sp,fast_simplification as fs
from scipy.spatial import cKDTree
rng=np.random.default_rng(4);H=.0095
# ---------- skin
hv,ht=mesh(body,(-.40,-.02,-1.1),(.40,2.3,1.72),H);ht=ht[:,::1].astype(np.int64);nv=len(hv);print('hi',nv,time.time()-t0)
e=np.vstack([ht[:,[0,1]],ht[:,[1,2]],ht[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr();A.data[:]=1;Lp=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
soft=((hv[:,1]>.95)&(hv[:,2]<1.12)|(np.hypot(hv[:,1]-1.75,hv[:,2]-1.2)<.13)&(hv[:,1]<1.85)).astype(float)
for _ in range(20): soft=Lp@soft
for i in range(26):
    k=np.where(i<4,1,soft)[:,None] if i<4 else soft[:,None]
    hv=hv+.55*k*(Lp@hv-hv);hv=hv-.565*k*(Lp@hv-hv)
def normals(v,t):
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);n=np.zeros_like(v)
    for k in range(3): np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
hn=normals(hv,ht)
if (hn*grad(body,hv)).sum()<0: ht=ht[:,::-1];hn=-hn
# ---------- skeleton
B=['root','pelvis','chest','n1','n2','n3','head','earL','earR','t1','t2','t3','t4'];PA=[-1,0,0,2,3,4,5,6,6,1,9,10,11];eb=hp(-.005,.045,.043)
PO=[(0,1.2,0),(0,1.32,-.38),(0,1.28,.2),(0,1.26,.50),(0,1.50,.82),(0,1.73,1.01),(0,1.985,1.20),eb,(-eb[0],eb[1],eb[2]),(0,1.385,-.955),(0,1.27,-1.09),(0,1.05,-1.14),(0,.80,-1.13)]
for s,n in ((1,'L'),(-1,'R')):
    for grp,pr,seq in ((F,2,('scap','shol','elb','knee','fet','pas')),(R,1,('hip','stif','hock','fet','pas'))):
        for k in seq: B.append(('f' if pr==2 else 'h')+k+n);PA.append(pr if k in('scap','hip') else len(PA)-1);x,y,z=grp[k];PO.append((s*x,y,z))
ix={b:i for i,b in enumerate(B)};PO=np.array(PO);print(len(B),'bones')
def seg(P,a,b): d=np.array(b)-a;t=np.clip((P-a)@d/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1)
x,y,z=hv.T;ax=np.abs(x);Q=np.stack([ax,y,z],1);side=np.where(x>=0,'L','R');lab=np.zeros(nv,int)
lab[z<-.30]=1;lab[z>.14]=2
nk=(z-.50)*.62+(y-1.26)*.78;up=(y>1.18)&(z>.44)|(z>.80)
lab[up&(nk>.0)&(z>.52)]=3
for b,a in((4,'n2'),(5,'n3')): d=PO[b+1]-PO[b-1];lab[up&((hv-PO[b])@d>0)&(z>.6)]=b
sH=(y-HA[0])*HD[0]+(z-HA[1])*HD[1];uH=(y-HA[0])*HU[0]+(z-HA[1])*HU[1]
lab[(z>1.08)&(y>1.45)&((hv-PO[6])@np.array([0,.0,1])+(hv-PO[6])@np.array([0,-.35,0])>-.04)]=6
ear=ears(hv)<.006;ear&=(uH>.055)&(sH<.08)
lab[ear&(x>0)]=7;lab[ear&(x<0)]=8
lab[(z<-.93)&(ax<.045)&(y>1.3)]=9
hum=(seg(Q,F['shol'],F['elb'])<.13)&(ax>.085)&(y<1.2)&(z>.25)&(z<.8);sca=(seg(Q,F['scap'],F['shol'])<.10)&(ax>.09)&(z>.2)&(z<.8)
fem=(seg(Q,R['hip'],R['stif'])<.19)&(ax>.07)&(y<1.24)&(z<-.22)|(z<-.55)&(y<1.16)&(ax>.03)
def put(m,k):
    for s in'LR': lab[m&(side==s)]=ix[k+s]
put(sca,'fscap');put(hum,'fshol');fr=(z>.2)&(z<.8);put(fr&(y<.915)&(ax>.055),'felb');put(fr&(y<.53),'fknee');put(fr&(y<.235),'ffet');put(fr&(y<.092),'fpas')
hd=(z<-.2);put(fem,'hhip');tib=hd&((y<.975-(z+.36)*-.15)&(ax>.05));put(tib&(y<.96),'hstif');put(hd&(y<.605),'hhock');put(hd&(y<.25),'hfet');put(hd&(y<.10),'hpas')
W0=np.zeros((nv,len(B)));W0[np.arange(nv),lab]=1;W=W0.copy()
for i in range(26): W=Lp@W
S1=W.copy();
for i in range(330): W=Lp@W
S2=W
m=np.clip((y-.86)/.14,0,1)*(1-np.clip((z-1.02)/.1,0,1)*0);m*=1-((lab>=6)&(lab<=8));m=np.where((lab==6),0,m)
for _ in range(40): m=Lp@m
hw=S1*(1-m[:,None])+S2*m[:,None]
hw[ear]=W0[ear]*.75+hw[ear]*.25;print('weights',time.time()-t0)
# ---------- occlusion: how much of the hemisphere is free, by marching the field
def occl(P,N,f=body,n=20,R_=(.03,.07,.14,.26)):
    o=np.zeros(len(P))
    for r in R_: o+=np.clip(1-f(P+N*r)/r,0,1)/len(R_)
    return np.clip(1-o*1.15,0,1)
# ---------- levels of detail
KIND=dict(hide=0,hoof=1,eye=2,hair=3,skin=4,dark=5,brown=6,cloth=7,trim=8,metal=9,halter=10)
class G:
    def __init__(s): s.p=[];s.n=[];s.w=[];s.c=[];s.t=[];s.k=0
    def add(s,p,n,w,c,t): s.p.append(p);s.n.append(n);s.w.append(w);s.c.append(c);s.t.append(np.asarray(t)+s.k);s.k+=len(p)
    def cat(s): return [np.concatenate(a) for a in (s.p,s.n,s.w,s.c)]+[np.concatenate(s.t)]
tree=cKDTree(hv);hao=occl(hv,hn)
for _ in range(6): hao=Lp@hao
def wt(P): d,i=tree.query(P,k=4);q=1/(d+.004);q/=q.sum(1)[:,None];return (hw[i]*q[:,:,None]).sum(1)
def one(b,n): w=np.zeros((n,len(B)));w[:,ix[b]]=1;return w
def skin(ntri):
    v,t=fs.simplify(hv.astype(np.float32),ht.astype(np.int32),target_count=ntri,agg=3);v=v.astype(float);_,i=tree.query(v);n=hn[i].copy()
    # which way round the triangles go must agree with the normals
    X,Y,Z=v.T;a=np.abs(X);s=(Y-HA[0])*HD[0]+(Z-HA[1])*HD[1];u=(Y-HA[0])*HU[0]+(Z-HA[1])*HU[1];hd=Z>1.15
    kind=np.zeros(len(v));kind[(Y<.088)|((Z>.3)&(Z<.7)&(Y<.092+(Z-.52)*.0))&(Y<.09)]=1
    q=np.stack([a,Y,Z],1);nos=hd&(ell(q,hp(.562,.013,.057),(.018,.024,.016),np.arctan2(HD[0],HD[1])-.6)<.002);mou=hd&(np.abs(u+.045)<.005)&(s>.51);kind[nos|mou]=4
    pt=np.zeros(len(v));leg=np.abs(Z)<.95;f=Z>.1
    pt=np.where(Y<1.0,np.where(f,1-np.clip((Y-.50)/.22,0,1),1-np.clip((Y-.58)/.2,0,1)),0);pt=np.maximum(pt,np.where(hd,np.clip((s-.42)/.16,0,1)*.8,0));er=ears(v)<.01;pt=np.maximum(pt,np.where(er&hd,np.clip((u-.10)/.09,0,1)*.7,0))
    c=np.stack([kind*20,hao[i]*255,pt*255,np.zeros(len(v))],1);return v,n,hw[i],c,t
# ---------- hair: tapering locks laid over the body
def lock(g,P,out,w0,w,kindv,seed,taper=.75,curl=.25):
    """P: points down the lock; out: direction away from the body; three across so that the light rounds it"""
    m=len(P);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];O=out-(out*T).sum(1)[:,None]*T;O/=np.linalg.norm(O,axis=1)[:,None]+1e-9;S=np.cross(T,O);u=np.linspace(0,1,m);wd=w0*np.minimum(1,.55+u*2.2)*(1-np.clip((u-.35)/.65,0,1)**1.6*taper)*.5
    p=np.stack([P-S*wd[:,None]-O*(wd*curl)[:,None],P+O*(wd*.12)[:,None],P+S*wd[:,None]-O*(wd*curl)[:,None]],1).reshape(-1,3);n=np.stack([O-S*.75,O,O+S*.75],1).reshape(-1,3);n/=np.linalg.norm(n,axis=1)[:,None]
    c=np.zeros((m*3,4));c[:,0]=3*20;c[:,1]=np.tile([0,127,255],m);c[:,2]=seed*255;c[:,3]=np.repeat(u*255,3)
    t=[]
    for i in range(m-1):
        for k in(0,1): a=i*3+k;t+=[[a,a+1,a+3],[a+1,a+4,a+3]]
    g.add(p,n,np.repeat(kindv,3,0),c,np.array(t))
bs=lambda P: body(P)
def mane(g,N,m,layers=2):
    # the crest: highest points of the neck
    C=[]
    for q in np.linspace(0,1,60):
        a=np.array([0,np.interp(q,[0,.25,.5,.75,1],[1.50,1.62,1.76,1.93,2.07]),np.interp(q,[0,.25,.5,.75,1],[.46,.66,.84,1.02,1.155])]);d=np.array([0,.72,-.69]);lo,hi=-.25,.3
        for _ in range(22):
            md=(lo+hi)/2
            if body((a+d*md)[None])[0]<0: lo=md
            else: hi=md
        C.append(a+d*lo)
    C=np.array(C)
    for L in range(layers):
        for i in range(N):
            q=(i+.5+rng.uniform(-.25,.25)+.5*L)/N;q=min(q,.995);r=np.array([np.interp(q*59,np.arange(60),C[:,k]) for k in range(3)]);sd=1 if (layers==1 and i%2) or (L and rng.random()<.62 or (not L and rng.random()<.16)) else -1;ln=(.22+.14*np.sin(np.pi*min(1,q*1.15+.12)))*rng.uniform(.82,1.1);r[0]=.012*(1 if L else -1)*rng.uniform(.2,1);P=[r-np.array([0,.012,-.012])*1.0];ln*=(.86 if sd>0 else 1);v=np.array([sd*.75,.35,.0]);st=ln/(m-1);p=r.copy()+[0,.006,0]
            lean=rng.uniform(-.18,.12)
            for j in range(1,m):
                v=v*.45+np.array([sd*.10,-1,-.10+lean])*.55;v/=np.linalg.norm(v);p=p+v*st;d=body(p[None])[0];off=.010+.009*L+.012*(j/(m-1))
                if d<off: p=p+grad(body,p[None])[0]*(off-d)
                P.append(p.copy())
            P=np.array(P);o=grad(body,P);o[:,0]+=.15*sd;lock(g,P,o,rng.uniform(.040,.058),m,wt(np.repeat(r[None],m,0)),rng.random())
    for i in range(9 if layers>1 else 5): # forelock
        x0=(i/(8 if layers>1 else 4)-.5)*.05;p=np.array(hp(-.012,.075,x0));ln=.24*rng.uniform(.8,1.1);P=[p-[0,.01,0]];v=np.array([x0*3,.35,.7])
        for j in range(1,m):
            v=v*.4+np.array([x0*1.6+rng.uniform(-.1,.1),-.80,.62])*.6;v/=np.linalg.norm(v);p=p+v*ln/(m-1);d=body(p[None])[0]
            if d<.012: p=p+grad(body,p[None])[0]*(.012-d)
            P.append(p.copy())
        P=np.array(P);lock(g,P,grad(body,P),.032,m,one('head',m),rng.random())
def tail(g,N,m):
    dock=np.array([[0,1.40,-.945],[0,1.375,-1.0],[0,1.30,-1.055],[0,1.20,-1.085]])
    for i in range(N):
        a=i*2.39996;q=(i+.5)/N;r=np.array([np.interp(q*3,np.arange(4),dock[:,k]) for k in range(3)]);ln=rng.uniform(.80,1.0)*(1-.12*q);end=np.array([.075*np.cos(a),1.36-ln+.06*q,-1.125+.06*np.sin(a)]);sp_=.6+.4*rng.random();u=np.linspace(0,1,m)[:,None]
        mid=np.array([.085*np.cos(a)*sp_,1.08-.05*q,-1.135+.07*np.sin(a)*sp_]);k0=r+np.array([.03*np.cos(a),.0,-.06])
        P=(1-u)**3*r+3*u*(1-u)**2*k0+3*u*u*(1-u)*mid+u**3*end;o=np.stack([np.full(m,np.cos(a)),np.full(m,.15),np.full(m,np.sin(a)-.25)],1);o/=np.linalg.norm(o,axis=1)[:,None]
        w=np.zeros((m,len(B)));yy=P[:,1];ks=[PO[ix[b]][1] for b in('t1','t2','t3','t4')]
        f=np.interp(-yy,[-1.40,-1.27,-1.10,-.88,-.6],[0,.6,1.5,2.5,3]);
        for j in range(m): lo=int(min(2,f[j]));w[j,ix['t1']+lo]=1-(f[j]-lo);w[j,ix['t1']+lo+1]=f[j]-lo
        lock(g,P,o,rng.uniform(.045,.065),m,w,rng.random(),.8)
# ---------- tack
Z0=1.15
def ray(o,d,f,far=.6):
    lo=np.zeros(len(o));hi=np.full(len(o),far)
    for _ in range(26): md=(lo+hi)/2;ins=f(o+d*md[:,None])<0;lo=np.where(ins,md,lo);hi=np.where(ins,hi,md)
    return o+d*lo[:,None]
bare=lambda P: body(P,False)
def wrap(z,th,off):
    z,th,off=[np.asarray(a,float) for a in np.broadcast_arrays(z,th,off)];sh=z.shape;o=np.stack([0*z,0*z+Z0,z],-1).reshape(-1,3);d=np.stack([np.sin(th),np.cos(th),0*z],-1).reshape(-1,3);p=ray(o,d,bare);n=grad(bare,p,.006);return (p+n*off.reshape(-1,1)).reshape(*sh,3)
def patch(g,P,kind,w=None,rim=.012,flip=False,trim=None,ao=None):
    """a grid of points with its edge folded down to the body"""
    a,b=P.shape[:2]
    if rim:
        Q_=np.pad(P,((1,1),(1,1),(0,0)),'edge').copy();c=grad(bare,Q_.reshape(-1,3),.006).reshape(Q_.shape);ed=np.zeros((a+2,b+2),bool);ed[[0,-1]]=1;ed[:,[0,-1]]=1;Q_[ed]-=c[ed]*rim;P=Q_;a+=2;b+=2
    p=P.reshape(-1,3);i=np.arange(a*b).reshape(a,b);t=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[:-1,1:]],-1).reshape(-1,3),np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);n=normals(p,t)
    if (n*grad(bare,p,.006)).sum()<0: t=t[:,::-1];n=-n
    k=np.full((a,b),KIND[kind],float)
    if trim: j,kk=trim;k[:j]=k[-j:]=KIND[kk];k[:,:j]=k[:,-j:]=KIND[kk]
    c=np.stack([k.ravel()*20,np.full(a*b,255.) if ao is None else np.broadcast_to(ao,(a,b)).ravel()*255,np.zeros(a*b),np.zeros(a*b)],1);g.add(p,n,wt(p) if w is None else w(len(p)),c,t)
def strip(g,P,N_,w,kind,W_): # a flat strap along points P with normals N_
    T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];S=np.cross(T,N_);S/=np.linalg.norm(S,axis=1)[:,None]+1e-9;h=w/2;m=len(P);th=.0035
    R4=[P-S*h,P-S*h+N_*th,P+S*h+N_*th,P+S*h];p=np.stack(R4,1).reshape(-1,3);n=np.stack([-S,N_-S*.5,N_+S*.5,S],1).reshape(-1,3);n/=np.linalg.norm(n,axis=1)[:,None];t=[]
    for i in range(m-1):
        for k in range(3): a=i*4+k;t+=[[a,a+1,a+4],[a+1,a+5,a+4]]
    t=np.array(t);f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);bad=(f*n[t[:,0]]).sum(1)<0;t[bad]=t[bad][:,::-1]
    c=np.zeros((m*4,4));c[:,0]=KIND[kind]*20;c[:,1]=255;g.add(p,n,np.repeat(W_,4,0) if W_.shape[0]==m else W_,c,t)
def torus(g,c,R_,r,kind,W_,ay=np.pi/2,sx=1,sy=1,n=18,m=6):
    a=np.linspace(0,2*np.pi,n,endpoint=False);b=np.linspace(0,2*np.pi,m,endpoint=False);A_,B_=np.meshgrid(a,b,indexing='ij');q=np.stack([(R_+r*np.cos(B_))*np.cos(A_)*sx,(R_+r*np.cos(B_))*np.sin(A_)*sy,r*np.sin(B_)],-1).reshape(-1,3);nn=np.stack([np.cos(B_)*np.cos(A_),np.cos(B_)*np.sin(A_),np.sin(B_)],-1).reshape(-1,3);ca,sa=np.cos(ay),np.sin(ay);M=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]);t=[]
    for i in range(n):
        for j in range(m): a0=i*m+j;a1=i*m+(j+1)%m;b0=(i+1)%n*m+j;b1=(i+1)%n*m+(j+1)%m;t+=[[a0,b0,a1],[b0,b1,a1]]
    c_=np.zeros((n*m,4));c_[:,0]=KIND[kind]*20;c_[:,1]=255;g.add(q@M.T+c,nn@M.T,one(W_,n*m),c_,np.array(t))
hdf=lambda P: head(P)
def ring(s,u0,ph,off): # around the head at s along the nose; ph 0 = forehead
    s,ph,off,u0=[np.atleast_1d(np.asarray(a,float)) for a in np.broadcast_arrays(s,ph,off,u0)];o=np.array([hp(a,b) for a,b in zip(s,u0)]);d=np.sin(ph)[:,None]*np.array([1,0,0])+np.cos(ph)[:,None]*np.array([0,HU[0],HU[1]]);f=lambda P: np.minimum(head(P),1);p=ray(o,d,f,.3);n=grad(f,p,.004);return p+n*off[:,None],n
def headgear(g,kind,nose,full):
    n=30;W1=lambda m: one('head',m);a=np.linspace(0,2*np.pi,n)
    P,N_=ring(nose,-.02,a,.003);strip(g,P,N_,.024 if full else .028,kind,W1(n))
    a=np.linspace(-2.45,2.45,26);P,N_=ring(.035+.10*np.abs(a)/2.45*0,-.02,a,.004);sl=.0;strip(g,P,N_,.024,kind,W1(26))
    if full:
        a=np.linspace(-1.45,1.45,16);P,N_=ring(.085,-.02,a,.005);strip(g,P,N_,.024,kind,W1(16))
    else:
        a=np.linspace(2.3,2*np.pi-2.3,8);P,N_=ring(.06,-.02,a,.004);strip(g,P,N_,.024,kind,W1(8))
    for s in(1,-1):
        S_=np.linspace(.05,.50 if full else nose,12);P,N_=ring(S_,-.02,s*np.interp(S_,[.05,.2,.5],[1.60,1.72,1.95 if full else 1.8]),.006);strip(g,P,N_,.018 if full else .024,kind,W1(12))
        c,_=ring(.50 if full else nose,-.02,s*(1.95 if full else 1.75),.008);torus(g,c[0],.030 if full else .017,.0045,'metal','head')
def tack(g):
    # numnah with a white edge
    zs=np.r_[-.44,-.421,np.linspace(-.418,.308,18),.311,.33];th=np.r_[-1.36,-1.32,np.linspace(-1.31,1.31,29),1.32,1.36];A_,T_=np.meshgrid(zs,th,indexing='ij');q=(T_/1.36);zc=-.055;A_=zc+(A_-zc)*(1-.16*np.abs(q)**5);A_=A_+.03*np.abs(q);patch(g,wrap(A_,T_,.016),'cloth',trim=(2,'trim'))
    # the seat: high behind, a little high in front
    zs=np.linspace(-.35,.235,24);th=np.linspace(-1,1,21);A_,T_=np.meshgrid(zs,th,indexing='ij');u=(A_+.35)/.585;wd=np.interp(u,[0,.12,.45,.75,1],[.50,.72,.62,.55,.42]);hgt=np.interp(u,[0,.06,.2,.5,.8,.93,1],[.105,.118,.085,.060,.082,.098,.080]);ed=np.abs(T_);of=.03+(hgt-.03)*(1-ed**2.6);patch(g,wrap(A_,T_*wd,of),'brown',rim=.03)
    for s in(1,-1):
        v=np.linspace(0,1,13);u=np.linspace(-1,1,10);V_,U_=np.meshgrid(v,u,indexing='ij');half=np.interp(V_,[0,.25,.6,.85,1],[.13,.165,.16,.13,.08]);cen=np.interp(V_,[0,.4,.7,1],[.0,.085,.085,.045]);patch(g,wrap(cen+U_*half,s*(.50+V_*.98),.027+.018*np.exp(-((U_-.8)/.25)**2)*np.exp(-((V_-.35)/.3)**2)),'brown',rim=.014) # flap with its knee roll
        P=np.array([wrap(.05,s*t,.036) for t in np.linspace(.62,1.52,12)]);P=P.reshape(-1,3);N_=grad(bare,P,.006);e_=P[-1]+np.array([s*.0,-.085,.0]);k=6;P2=np.array([P[-1]+(e_-P[-1])*i/k for i in range(1,k+1)]);P=np.vstack([P,P2]);N_=np.vstack([N_,np.tile([s,0,0],(k,1))]);W_=one('root',len(P));strip(g,P,N_,.026,'dark',W_)
        c=P[-1]+np.array([0,-.055,0]);torus(g,c,.056,.0065,'metal','root',ay=0+.35*s,sx=.95,sy=1.05);
        bx=np.array([[i,j,k] for i in(-1,1) for j in(-1,1) for k in(-1,1)],float)*[.052,.007,.021]+c-[0,.058,0];tt=[]
        for ax_ in range(3):
            for sg in(0,1): f_=[i for i in range(8) if (i>>(2-ax_))&1==sg];tt+=[[f_[0],f_[1],f_[2]],[f_[1],f_[3],f_[2]]]
        nb=bx-bx.mean(0);nb/=np.linalg.norm(nb,axis=1)[:,None];cc=np.zeros((8,4));cc[:,0]=KIND['dark']*20;cc[:,1]=255;g.add(bx,nb,one('root',8),cc,np.array(tt))
    th=np.linspace(1.25,2*np.pi-1.25,34);P=wrap(.125,th,.010);strip(g,P,grad(bare,P,.006),.085,'dark',wt(P))
    # breast strap
    headgear(g,'dark',.36,True)
    for s in(1,-1): # reins, from the bit to the hands
        c,_=ring(.50,-.02,s*1.95,.012);a=c[0]+[s*.01,-.03,0];b=np.array([s*.07,1.66,.33]);m=22;u=np.linspace(0,1,m)[:,None];P=a+(b-a)*u;P[:,1]-=.10*np.sin(np.pi*u[:,0])*(1);P[:,0]+=s*.07*np.sin(np.pi*u[:,0])**1.0
        for j in range(m):
            for _ in range(5):
                d=body(P[j][None])[0]
                if d<.012: P[j]+=grad(body,P[j][None])[0]*(.013-d)
        W_=np.zeros((m,len(B)));W_[:,ix['head']]=1-u[:,0];W_[:,0]=u[:,0];strip(g,P,np.tile([s*1.,.0,0],(m,1)),.017,'dark',W_)
    a=np.linspace(-1,1,7);P=np.stack([a*.07,1.66-.05*(1-a*a),.33-.02*(1-a*a)],1);strip(g,P,np.tile([0,0,1.],(7,1)),.017,'dark',one('root',7))
def halter(g): headgear(g,'halter',.31,False)
def eyes(g,n=12):
    for s in(1,-1):
        c=np.array(hp(.165,.018,.0605*s));a=np.linspace(0,np.pi,n);b=np.linspace(0,2*np.pi,n+4,endpoint=False);A_,B_=np.meshgrid(a,b,indexing='ij');q=np.stack([np.sin(A_)*np.cos(B_),np.cos(A_),np.sin(A_)*np.sin(B_)],-1).reshape(-1,3);m=len(b);t=[]
        for i in range(n-1):
            for j in range(m): a0=i*m+j;a1=i*m+(j+1)%m;t+=[[a0,a1,a0+m],[a1,a1+m,a0+m]]
        cc=np.zeros((len(q),4));cc[:,0]=2*20;cc[:,1]=255;g.add(c+q*.0225,q,one('head',len(q)),cc,np.array(t))
def fix(t,p,n): f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);b=(f*(n[t[:,0]]+n[t[:,1]]+n[t[:,2]])).sum(1)<0;t=t.copy();t[b]=t[b][:,::-1];return t
def pack(parts):
    """several groups in one set of vertices"""
    P=[];N_=[];W_=[];C=[];T=[];gr=[];k=0;s=0
    for g in parts: p,n,w,c,t=g.cat();t=fix(t,p,n);P.append(p);N_.append(n);W_.append(w);C.append(c);T.append(t+k);k+=len(p);gr.append([s,len(t)*3]);s+=len(t)*3
    P,N_,W_,C,T=[np.concatenate(a) for a in(P,N_,W_,C,T)];i=np.argsort(-W_,1)[:,:4];w=np.take_along_axis(W_,i,1);w/=w.sum(1)[:,None];q=np.round(w*255);q[:,0]+=255-q.sum(1);assert k<65536
    b=lambda a: base64.b64encode(a.tobytes()).decode()
    return dict(n=k,p=b(np.round(P*10000).astype('<i2')),m=b(np.round(N_*127).astype('i1')),i=b(i.astype('u1')),w=b(q.astype('u1')),c=b(np.clip(np.round(C),0,255).astype('u1')),t=b(T.astype('<u2')),g=gr),(P,N_,C,T,gr)
if __name__=='__main__':
    out=dict(bones=B,parent=PA,pos=np.round(PO,4).tolist(),lod=[]);keep=[]
    for nt,mn,tl,lay,mm in((12500,42,46,2,7),(2600,20,14,1,4)):
        g=G();g.add(*skin(nt));eyes(g,12 if nt>9000 else 6);mane(g,mn,mm,lay);tail(g,tl,mm+1);parts=[g]
        if nt>9000: a=G();tack(a);b=G();halter(b);parts=[b,g,a]
        else: a=G();ln=np.linspace;zs=ln(-.44,.33,6);th=ln(-1.36,1.36,9);A_,T_=np.meshgrid(zs,th,indexing='ij');patch(a,wrap(A_,T_,.016),'cloth',trim=(1,'trim'));A_,T_=np.meshgrid(ln(-.35,.235,6),ln(-.7,.7,7),indexing='ij');patch(a,wrap(A_,T_,.03+.06*(1-(T_/.7)**2)),'brown',rim=.02);parts+=[a]
        d,k=pack(parts);out['lod'].append(d);keep.append(k);print('lod',d['n'],d['g'],time.time()-t0)
    s=json.dumps(out,separators=(',',':'));open('horse.json','w').write(s);print(len(s)/1e3,'kB')
    import pickle;pickle.dump(keep,open('keep.pkl','wb'))
    PAL=np.array([[150,84,44],[60,52,46],[12,9,8],[40,28,22],[60,40,36],[52,30,18],[112,62,32],[36,54,96],[235,235,235],[200,205,210],[40,90,170]],float)
    for i,(P,N_,C,T,gr) in enumerate(keep):
        T=T[gr[0][1]//3:] if i==0 else T;col=PAL[(C[:,0]/20).round().astype(int)]*(C[:,1:2]/255);look.sheet(P,T,N_,col,f'g{i}.jpg',c=(0,1.1,.3),span=3.3)
        if i==0: look.sheet(P,T,N_,col,'gh.jpg',views=((-np.pi/2,0),(-.9,.1),(np.pi/2,0),(-2.3,.35)),c=(0,1.75,1.1),span=1.7)
