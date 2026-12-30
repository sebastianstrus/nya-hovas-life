"""The horse as a distance field: x sideways, y up, z forward; metres. Symmetric, so only |x| counts."""
import numpy as np
from scipy.interpolate import PchipInterpolator as PI_
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def cone(P,a,b,ra,rb,sx=1.):
    """round cone from a to b; sx squeezes it sideways"""
    a=np.array(a,float);b=np.array(b,float);ax=a[0]+(b[0]-a[0])*0
    d=b-a;L=d@d;t=np.clip(((P-a)@d)/L,0,1);q=P-a-t[:,None]*d;r=ra+(rb-ra)*t
    return np.sqrt((q[:,0]/sx)**2+q[:,1]**2+q[:,2]**2)*(1 if sx>=1 else 1)-r if sx==1 else (np.sqrt((q[:,0]/sx)**2+q[:,1]**2+q[:,2]**2)-r)*min(1,sx)
def ell(P,c,r,ay=0,rz=0):
    """ellipsoid; r = half sizes sideways, along, across; ay tilts 'along' from forward to up"""
    q=P-np.array(c,float);
    if rz: cz,sz=np.cos(rz),np.sin(rz); q=np.stack([q[:,0]*cz-q[:,1]*sz,q[:,0]*sz+q[:,1]*cz,q[:,2]],1)
    c_,s_=np.cos(ay),np.sin(ay);al=q[:,2]*c_+q[:,1]*s_;ac=-q[:,2]*s_+q[:,1]*c_
    k0=np.sqrt((q[:,0]/r[0])**2+(al/r[1])**2+(ac/r[2])**2);k1=np.sqrt((q[:,0]/r[0]**2)**2+(al/r[1]**2)**2+(ac/r[2]**2)**2)
    return np.where(k1>1e-9,k0*(k0-1)/np.maximum(k1,1e-9),-min(r))
def tube(P,C,p=2.,cap=None):
    """a body along a curve in the middle plane: rows of (y,z,half width up, half width down, half height up, half height down)"""
    C=np.array(C,float);s=np.r_[0,np.cumsum(np.hypot(*np.diff(C[:,:2],axis=0).T))];n=160;S=np.linspace(0,s[-1],n);Q=PI_(s,C)(S)
    from scipy.spatial import cKDTree
    d,i=cKDTree(Q[:,:2]).query(P[:,1:3]);i=np.clip(i,1,n-2);T=Q[i+1,:2]-Q[i-1,:2];T/=np.hypot(T[:,0],T[:,1])[:,None]
    D=P[:,1:3]-Q[i,:2];al=(D*T).sum(1);up=D[:,0]*T[:,1]-D[:,1]*T[:,0]   # up = left of the direction of travel
    f=np.clip(i+al/(s[-1]/(n-1)),0,n-1);G=np.stack([np.interp(f,np.arange(n),Q[:,k]) for k in range(2,6)],1)
    h=np.where(up>0,G[:,2],G[:,3]);v=np.abs(up)/h;w=np.where(up>0,G[:,0]+(0)*v,G[:,1]);w=G[:,0]*np.clip(.5+up/h*.9,0,1)+G[:,1]*np.clip(.5-up/h*.9,0,1)
    al=np.where((i<=1)&(al<0),al,np.where((i>=n-2)&(al>0),al,0));m=np.minimum(w,h)
    r=(np.abs(P[:,0]/w)**p+v**p+np.abs(al/m)**p)**(1/p);return (r-1)*m*np.clip(.55+.45*r,.6,1)
# landmarks of the legs (x,y,z)
F=dict(scap=(.13,1.42,.40),shol=(.165,1.10,.66),elb=(.165,.93,.44),knee=(.15,.53,.475),fet=(.145,.235,.47),pas=(.145,.10,.535),toe=(.145,0,.60))
R=dict(hip=(.15,1.20,-.62),stif=(.185,.97,-.36),hock=(.145,.605,-.80),fet=(.145,.25,-.755),pas=(.145,.11,-.69),toe=(.145,0,-.625))
def trunk(P):
    # from the buttocks to the breast
    t=tube(P,[[1.27,-.93,.10,.10,.10,.12],[1.27,-.84,.19,.17,.19,.22],[1.255,-.66,.255,.24,.262,.27],[1.23,-.44,.262,.262,.268,.255],[1.185,-.2,.268,.285,.285,.29],[1.15,.05,.262,.292,.308,.32],[1.155,.26,.225,.262,.360,.345],[1.175,.42,.18,.225,.385,.335],[1.18,.58,.165,.20,.32,.285],[1.20,.74,.13,.15,.21,.19]],2.15)
    return t
def neck(P):
    return tube(P,[[1.24,.44,.13,.17,.20,.28],[1.29,.57,.140,.172,.262,.295],[1.385,.72,.120,.155,.272,.268],[1.53,.865,.092,.128,.232,.226],[1.69,.995,.074,.104,.192,.186],[1.84,1.105,.066,.088,.156,.152],[1.955,1.185,.062,.078,.120,.120]],2.05)
HA=np.array([2.0,1.215]);HD=np.array([-.76,.65]);HD/=np.hypot(*HD);HU=np.array([HD[1],-HD[0]])  # head: start, along the nose (y,z), towards the forehead
HU=np.array([.65,.76])/1.0;HU/=np.hypot(*HU)
def hp(s,u,x=0): y,z=HA+HD*s+HU*u; return (x,y,z)
def head(P):
    # rows along the nose from the poll to the lips
    rows=[(-.03,-.035,.062,.06,.085,.085),(.06,-.02,.080,.072,.112,.140),(.15,-.018,.090,.074,.118,.165),(.25,-.018,.078,.060,.110,.138),(.35,-.012,.060,.047,.090,.090),(.45,-.012,.05,.041,.07,.066),(.54,-.02,.052,.045,.064,.062),(.60,-.03,.046,.04,.05,.048),(.625,-.035,.032,.03,.034,.034)]
    C=[[HA[0]+HD[0]*s+HU[0]*u,HA[1]+HD[1]*s+HU[1]*u,a,b,c,d] for s,u,a,b,c,d in rows]
    h=tube(P,C,2.35)
    ax=np.abs(P[:,0]);Q=np.stack([ax,P[:,1],P[:,2]],1);an=np.arctan2(HD[0],HD[1])
    h=smin(h,ell(Q,hp(.145,-.08,.045),(.034,.115,.105),an),.03)                 # cheek
    h=smin(h,ell(Q,hp(.155,.052,.064),(.026,.052,.022),an+.12),.03)                # brow over the eye
    h=smin(h,cone(Q,hp(.215,.012,.066),hp(.36,.0,.046),.012,.008),.035)            # facial crest
    h=-smin(-h,ell(Q,hp(.165,.018,.092),(.018,.03,.021),an),.022)                 # socket
    h=smin(h,ell(Q,hp(.55,.012,.034),(.022,.036,.026),an-.35),.02)                 # nostril wing
    h=-smin(-h,ell(Q,hp(.562,.013,.057),(.017,.021,.0115),an-.6),.010)              # nostril
    h=smin(h,ell(Q,hp(.60,-.062,.0),(.034,.034,.024),an),.018)                     # chin and lower lip
    g=np.maximum(np.abs((P[:,1]-HA[0])*HU[0]+(P[:,2]-HA[1])*HU[1]+.045+.0)-.0034,.505-((P[:,1]-HA[0])*HD[0]+(P[:,2]-HA[1])*HD[1]));h=-smin(-h,g,.009) # mouth
    return h
def ears(P):
    ax=np.abs(P[:,0]);Q=np.stack([ax,P[:,1],P[:,2]],1);a=np.array(hp(-.005,.045,.043));b=a+np.array([.017,.148,.012])
    m=(a+b)/2;d=(b-a)/np.linalg.norm(b-a);t=np.clip((Q-a)@d/np.linalg.norm(b-a),-.2,1.1);r=.034*np.sqrt(np.clip((t+.22)*1.4,0,1))*np.sqrt(np.clip(1.02-t,0.0004,1))**1.15+.001
    q=Q-a-((Q-a)@d)[:,None]*d;o=np.sqrt(q[:,0]**2+(q[:,2]*1.15)**2);e=np.maximum(o-r,np.maximum(-t-.15,t-1.0)*.17)
    f=np.array([.42,0,.9]);c=q-f*.020;inn=np.sqrt(c[:,0]**2+(c[:,2]*1.0)**2)-r*.86;inn=np.maximum(inn,(.16-t)*.17);return -smin(-e,inn,.006)
def legF(Q):
    p=F;k=.035
    d=cone(Q,(.155,1.0,.50),(.158,.80,.455),.098,.078)                              # upper arm into the forearm
    d=smin(d,cone(Q,(.158,.86,.462),p['knee'],.078,.041),.05)
    d=smin(d,ell(Q,(.185,.84,.485),(.036,.045,.13),0),.04)                            # extensor
    d=smin(d,ell(Q,(.152,.845,.40),(.034,.034,.11),0.12),.04)
    d=smin(d,ell(Q,(.15,.535,.482),(.043,.043,.058)),.03)                            # knee
    d=smin(d,ell(Q,(.15,.545,.442),(.024,.02,.03)),.018)                             # accessory bone
    d=smin(d,cone(Q,(.147,.50,.478),(.145,.25,.478),.0275,.027),.025)               # cannon
    d=smin(d,cone(Q,(.147,.49,.445),(.145,.25,.443),.0165,.0175),.012)              # tendon
    d=smin(d,ell(Q,(.145,.235,.467),(.037,.041,.039)),.02);d=smin(d,ell(Q,(.145,.222,.437),(.024,.02,.024)),.018)
    d=smin(d,cone(Q,(.145,.215,.478),(.145,.105,.533),.031,.033),.02)
    return hoof(Q,d,.145,.505,.535,.605)
def legH(Q):
    p=R
    d=cone(Q,(.15,.93,-.47),(.15,.72,-.68),.105,.060)                                  # gaskin
    d=smin(d,ell(Q,(.165,.84,-.565),(.050,.15,.062),.72),.05)
    d=smin(d,cone(Q,(.147,.80,-.705),(.145,.655,-.822),.028,.0205),.035)              # achilles
    d=smin(d,cone(Q,(.15,.72,-.68),(.146,.60,-.775),.056,.043),.04)
    d=smin(d,ell(Q,(.146,.605,-.785),(.041,.05,.062),1.2),.03);d=smin(d,ell(Q,(.145,.655,-.828),(.021,.022,.032)),.022) # hock and its point
    d=smin(d,cone(Q,(.146,.56,-.775),(.145,.265,-.752),.032,.028),.03)
    d=smin(d,cone(Q,(.146,.58,-.815),(.145,.265,-.787),.019,.0175),.014)
    d=smin(d,ell(Q,(.145,.25,-.76),(.037,.041,.039)),.02);d=smin(d,ell(Q,(.145,.236,-.79),(.024,.02,.024)),.018)
    d=smin(d,cone(Q,(.145,.23,-.748),(.145,.108,-.692),.031,.033),.02)
    return hoof(Q,d,.145,-.72,-.69,-.62)
def hoof(Q,d,x,z0,z1,z2):
    # cut cone leaning forward, flat below
    y=Q[:,1];t=np.clip(y/.10,-.3,1.3);c=z1+.022-t*.030;rx=.063-.017*t;rz=.072-.020*t
    h=(np.sqrt(((Q[:,0]-x)/rx)**2+((Q[:,2]-c)/rz)**2)-1)*rx;h=smax(h,y-.092+(Q[:,2]-c)*-.25,.012);h=smax(h,-y,.006)
    band=(np.sqrt(((Q[:,0]-x)/.05)**2+((Q[:,2]-c)/.055)**2+((y-.098+(Q[:,2]-c)*-.25)/.016)**2)-1)*.016
    d=smin(d,h,.010);d=smin(d,band,.012);return np.maximum(d,-y)
def body(P,legs=True):
    ax=np.abs(P[:,0]);Q=np.stack([ax,P[:,1],P[:,2]],1)
    b=smin(trunk(P),neck(P),.10)
    m=lambda c,r,a=0,rz=0,k=.05: smin(b,ell(Q,c,r,a,rz),k)
    b=m((.085,1.42,.34),(.050,.20,.10),-.35,0,.09)                                 # shoulder blade, top
    b=m((.140,1.26,.50),(.062,.24,.095),2.2,0,.10)                                 # shoulder
    b=m((.165,1.07,.43),(.078,.15,.12),.2,0,.07)                                  # triceps
    b=m((.105,1.11,.67),(.085,.13,.12),1.35,0,.10)                                 # breast
    b=m((.120,1.32,-.58),(.142,.28,.170),.10,0,.08)                                # croup
    b=m((.150,1.17,-.74),(.098,.16,.24),.25,0,.08)                                # buttock
    b=m((.180,1.08,-.50),(.085,.17,.20),.9,0,.08)                                 # thigh
    b=m((.130,.97,-.74),(.066,.09,.17),.55,0,.07)                                 # hamstrings
    b=m((.185,.985,-.41),(.052,.07,.085),.9,0,.06)                                 # stifle
    b=smin(b,cone(Q,(0,1.44,-.78),(0,1.375,-.965),.05,.030),.08)                       # root of the tail
    b=smin(b,cone(Q,(.155,.95,.44),(.165,1.1,.55),.075,.09),.06)
    if legs: b=smin(b,smin(legF(Q),legH(Q),.02),.055)
    # flank, groove along the neck, between the breast muscles, behind the shoulder
    b=-smin(-b,ell(Q,(.33,1.12,-.36),(.075,.05,.11),0),.08)
    b=-smin(-b,cone(Q,(.20,1.22,.80),(.118,1.72,1.14),.03,.018),.06)
    b=-smin(-b,cone(Q,(.0,1.18,.99),(.0,.98,.86),.02,.02),.05)
    b=-smin(-b,cone(Q,(.30,1.42,.24),(.33,1.05,.27),.03,.03),.07)
    b=-smin(-b,cone(Q,(.0,1.55,-.62),(.0,1.50,-.88),.006,.006),.03)
    h=smin(head(P),ears(P),.012);return smin(b,h,.045)
def grad(f,P,e=.002):
    g=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],1);return g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
def field(f,lo,hi,h):
    ax=[np.arange(l,u+h/2,h) for l,u in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);o=np.empty(len(G))
    for i in range(0,len(G),400000): o[i:i+400000]=f(G[i:i+400000])
    return o.reshape([len(a) for a in ax]),np.array([a[0] for a in ax])
def mesh(f,lo,hi,h):
    from skimage.measure import marching_cubes
    V,o=field(f,lo,hi,h);v,t,_,_=marching_cubes(V,0,spacing=(h,)*3);return v+o,t
