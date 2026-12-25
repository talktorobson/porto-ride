"""Grow the trees. Branches reach for points of light in the clumps of a crown (space colonisation), thicken by the pipe rule, carry leaf cards at their ends,
and every vertex learns how much sky reaches it through the leaves. Three weights of each: near, middle, shadow only.
python3 pipeline/green_trees.py [preview kind]   → game/assets/green/trees.json (read by loadPack in js/lib.js)"""
import numpy as np,json,zlib,base64,sys
from scipy.spatial import cKDTree
from PIL import Image
OUT="/home/user/porto/game/assets/green/"
NAMES="barkPlane barkOak barkPine barkPalm planeA planeB limeA limeB elmA elmB camA camB magA magB oliveA oliveB gumA gumB pineA pineB spray frond hydrangea grass flowers litter".split(); L={n:i for i,n in enumerate(NAMES)}
# the part of each picture that holds leaves, and where its stalk leaves the lower edge
A=np.asarray(Image.open(OUT+"leaves_a.webp").convert("L")).reshape(-1,512,512)>100; RECT=[];COV=[]
for a in A:
    ys,xs=np.where(a); x0,x1,y0,y1=max(0,xs.min()-3),min(511,xs.max()+3),max(0,ys.min()-3),min(511,ys.max()+3); b=np.where(a[y1-14:y1-4].any(0))[0]
    RECT.append([round(float(v),4) for v in(x0/512,(511-y1)/512,(x1+1)/512,(512-y0)/512,(b.mean() if len(b) else 256)/512)]); COV.append(a.mean())
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class Tree:
    def __init__(s,name,R,H,seed): s.name=name; s.R=R; s.H=H; s.r=np.random.default_rng(seed); s.lods=[dict(P=[],N=[],T=[],K=[],I=[],n=0,F=[],U=[],S=[],M=[],Z=[],L=[],Q=[]) for _ in range(3)]
    # ---- wood
    def tube(s,l,pts,rad,layer,sides,rep=1.1,flute=0):
        o=s.lods[l]; pts=np.asarray(pts,float); rad=np.asarray(rad,float); d=unit(np.gradient(pts,axis=0)); ref=np.array([1.,0,0]) if abs(d[0][1])>.8 else np.array([0,1.,0]); a=unit(np.cross(ref,d[0])); ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; t=np.arange(sides+1)/sides*2*np.pi; reps=max(1,round(rad.max()*6.28/rep*1.3)); u0=s.r.random(); b0=o["n"]
        for i in range(len(pts)):
            a=unit(a-d[i]*np.dot(a,d[i])); b=np.cross(d[i],a); n=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b; f=1+flute*max(0,1-ln[i]/1.6)*(.5*np.sin(5*t+1)+.4*np.sin(3*t))+flute*.5*np.sin(3*t+ln[i]*.9)
            o["P"].append(pts[i]+n*rad[i]*f[:,None]); o["N"].append(n); o["T"].append(np.c_[u0+t/6.2832*reps,np.full(sides+1,-ln[i]/rep)]); o["K"].append(np.c_[np.full(sides+1,layer),np.ones(sides+1),np.zeros(sides+1)])
            if i:
                q=b0+(i-1)*(sides+1)+np.arange(sides); w=q+sides+1; o["I"].append(np.c_[q,q+1,w,w,q+1,w+1])
        o["n"]+=len(pts)*(sides+1)
    def strip(s,l,rows,layer,ph):
        """rows of three points with normals, v from the foot: palm fronds"""
        o=s.lods[l]; b0=o["n"]; x0,y0,x1,y1,_=RECT[layer]
        for i,(p,n) in enumerate(rows):
            v=i/(len(rows)-1); o["P"].append(np.array(p)); o["N"].append(np.array(n)); o["T"].append(np.array([[u,1-(y0+(y1-y0)*v)] for u in(x0,(x0+x1)/2,x1)])); o["K"].append(np.array([[layer,1,ph]]*3))
            if i:
                q=b0+(i-1)*3+np.arange(2); w=q+3; o["I"].append(np.c_[q,q+1,w,w,q+1,w+1])
        o["n"]+=len(rows)*3
    # ---- leaves: foot, direction, broad side, soft normal, size of the whole picture in metres
    def cards(s,l,F,U,M,Z,layers,side=None):
        o=s.lods[l]; n=len(F); U=unit(U); q=unit(s.r.normal(size=(n,3))) if side is None else side; S=unit(np.cross(U,q)); o["F"].append(F); o["U"].append(U); o["S"].append(S); o["M"].append(unit(M)); o["Z"].append(np.broadcast_to(Z,(n,)).astype(float)); o["L"].append(np.broadcast_to(layers,(n,))); o["Q"].append(s.r.random(n))
    # ---- branches
    def grow(s,att,start,step,near=2.2,kill=.75,up=.08,wander=.16,limit=2600,stiff=.35):
        P=[np.array(p,float) for p in start]; par=list(range(-1,len(P)-1)); att=np.array(att); D=[unit(P[max(i,1)]-P[max(i,1)-1]) for i in range(len(P))]; first=len(P)-1
        for it in range(260):
            if not len(att) or len(P)>limit: break
            k=cKDTree(P[first:]); d,i=k.query(att); i=i+first; keep=d>kill
            m=d<max(near,d.min()*1.05); new={}
            for j in np.unique(i[m]):
                v=unit(att[m&(i==j)]-P[j]).sum(0); v=unit(unit(v)+stiff*D[j]+np.array([0,up,0])+s.r.normal(size=3)*wander); new[j]=v
            pts=np.array(P); add=0
            for j,v in new.items():
                p=P[j]+v*step
                if np.min(((pts-p)**2).sum(1))<(step*.45)**2: continue
                P.append(p); par.append(j); D.append(v); add+=1
            att=att[keep]
            if not add: break
        s.P=np.array(P); s.par=np.array(par); n=len(P); kids=[[] for _ in range(n)]
        for i,p in enumerate(par):
            if p>=0: kids[p].append(i)
        s.kids=kids; s.D=np.array(D)
    def thicken(s,r0,tip=.008,e=2.35):
        n=len(s.P); A=np.zeros(n)
        for i in range(n-1,-1,-1): A[i]=sum(A[k] for k in s.kids[i]) if s.kids[i] else 1.
        s.load=A; r=tip*A**(1/e); f=np.log(r0/tip)/np.log(r[0]/tip); s.rad=tip*(r/tip)**f
        for _ in range(9):  # iron out the kinks
            Q=s.P.copy(); thick=np.clip(s.rad*12,.12,1)
            for i in range(1,n):
                if s.kids[i]: b=max(s.kids[i],key=lambda k:A[k]); h=.5*thick[i]; Q[i]=(1-h)*s.P[i]+h*.5*(s.P[s.par[i]]+s.P[b])
            s.P=Q
        ch=[];st=[(0,None)]
        while st:
            i,p=st.pop(); c=[] if p is None else [p]
            while True:
                c.append(i); K=sorted(s.kids[i],key=lambda k:-A[k])
                if not K: break
                st+= [(k,i) for k in K[1:]]; i=K[0]
            ch.append(c)
        s.chains=sorted(ch,key=lambda c:-s.rad[c[min(1,len(c)-1)]])
    def wood(s,l,layer,budget,rmin,sides,tol,rep=1.1,flute=.045,flare=1.6):
        used=0
        for q,c in enumerate(s.chains):
            p=s.P[c]; r=s.rad[c].copy()
            if q: r[0]=min(r[0],r[1]*1.25)
            if r[min(1,len(r)-1)]<rmin: continue
            keep=[0]; i=0; n=len(c)
            while i<n-1:  # as few rings as the curve allows
                j=n-1
                while j>i+1:
                    t=np.linspace(0,1,j-i+1)[:,None]; e=np.linalg.norm(p[i:j+1]-(p[i]*(1-t)+p[j]*t),axis=1).max()
                    if e<tol+.3*r[i] and r[j]>r[i]*.45: break
                    j-=1
                keep.append(j); i=j
            m=[S for a,S in sides if r[min(1,n-1)]>=a][0]
            if used+(len(keep)-1)*m*2>budget: continue
            used+=(len(keep)-1)*m*2; P=p[keep]; R=r[keep]
            if q==0 and flare: P=np.vstack([P[0]-[0,.35,0],P[0]+[0,.0,0],P[0]+[0,.28,0],P[0]+[0,.8,0],P[1:]]); R=np.r_[R[0]*flare*1.1,R[0]*flare,R[0]*(1+(flare-1)*.38),R[0]*1.03,R[1:]]
            s.tube(l,P,R,layer,m,rep,flute if l==0 and q==0 else 0)
        return used
    # ---- how much sky comes through
    def light(s,k=.62):
        o=s.lods[0]; F=np.concatenate(o["F"]); U=np.concatenate(o["U"]); Z=np.concatenate(o["Z"]); La=np.concatenate(o["L"]); C=F+U*Z[:,None]*.5; g=.35; lo=C.min(0)-1.5; dim=np.ceil((C.max(0)+1.5-lo)/g).astype(int); G=np.zeros(dim)
        for t in(.25,.5,.75):
            q=((F+U*Z[:,None]*t-lo)/g).astype(int); np.add.at(G,tuple(q.T),Z**2*np.array(COV)[La]/3/g**3)
        from scipy.ndimage import gaussian_filter; G=gaussian_filter(G,1.); dirs=unit(np.array([(x,y,z) for x in(-1,0,1) for y in(-.6,.25,1) for z in(-1,0,1) if x or z or y==1],float)); w=.35+.65*np.clip(dirs[:,1]+.3,0,1)
        def f(P):
            T=np.zeros(len(P))
            for d,wi in zip(dirs,w):
                e=np.zeros(len(P))
                for t in np.arange(.5,9,.6):
                    q=((P+d*t-lo)/g).astype(int); ok=((q>=0)&(q<dim)).all(1); e[ok]+=G[tuple(q[ok].T)]*.6
                T+=wi*np.exp(-k*e)
            return T/w.sum()
        s.sky=f
        for o in s.lods:
            if o["P"]: P=np.concatenate(o["P"]); K=np.concatenate(o["K"]); K[:,1]=f(P); o["K"]=[K]
            if o["F"]:
                F=np.concatenate(o["F"]); U=np.concatenate(o["U"]); Z=np.concatenate(o["Z"])[:,None]; o["A"]=np.c_[f(F+U*Z*.1),f(F+U*Z*.85)]
        q=np.concatenate([s.lods[0]["A"].ravel()]); s.lo,s.hi=np.quantile(q,.03),np.quantile(q,.97)
        for o in s.lods:
            m=lambda x:np.clip(.16+.84*np.clip((x-s.lo)/(s.hi-s.lo),0,1.1)**.9,0,1)
            if o["P"]: o["K"][0][:,1]=m(o["K"][0][:,1])
            if o["F"]: o["A"]=m(o["A"])
    def tris(s,l): o=s.lods[l]; return sum(len(i)*2 for i in o["I"])+2*sum(len(f) for f in o["F"])
def broad(name,R,H,seed,bark,la,lb,r0,fork,cy,rx,ry,clumps,pr,nleaf,size,egg=0,step=.33,lean=.25,up=.1,hang=0,nmid=560,smid=1.62,twig=.5,stems=1,wood0=3000,flare=1.6,flat=0,rep=1.1):
    s=Tree(name,R,H,seed); r=s.r; C=np.array([r.normal()*lean,cy,r.normal()*lean]); c=[]
    for i in range(clumps):
        y=1-(i+.5)/clumps*(1.8-flat); a=i*2.39996+r.uniform(-.35,.35); q=np.sqrt(max(0,1-y*y)); f=r.uniform(.66,.92)*(1 if i%5 else .5); w=1-egg*max(0,y); c.append(C+[np.cos(a)*q*rx*f*w,y*ry*f,np.sin(a)*q*rx*f*w])
    c=np.array(c); c[:,1]=np.maximum(c[:,1],fork*.9 if stems==1 else .3); P=[]
    for q in c: n=max(10,int(1500/clumps)); d=unit(r.normal(size=(n,3)))*(r.random((n,1))**.45)*pr*r.uniform(.8,1.2)*[1,.8,1]; P.append(q+d)
    att=np.concatenate(P); att=att[att[:,1]>.25]
    if stems==1:
        y=np.arange(0,fork+.01,.45); wob=np.cumsum(r.normal(size=(len(y),2))*.03,axis=0); st=np.c_[wob[:,0],y,wob[:,1]]; st[0]=[0,0,0]; s.grow(att,st,step,near=max(1.8,pr*1.5),kill=step*1.9,up=up)
    else: s.grow(att,[[0,0,0],[.02,.18,0]],step,near=max(.8,pr*1.5),kill=step*1.9,up=up)
    s.thicken(r0); s.wood(0,bark,wood0,.011 if H>6 else .006,[(.16,10),(.07,7),(.03,5),(0,3)],.035,rep,flare=flare); s.wood(1,bark,420,.03 if H>6 else .02,[(.16,6),(.07,4),(0,3)],.16,rep,flare=flare); s.wood(2,bark,60,.07 if H>6 else .04,[(0,4)],.4,rep,flare=0)
    # leaves sit on thin wood only
    thin=np.where((s.load<=5)&(s.P[:,1]>fork*.75))[0]; tk=cKDTree(c)
    def place(l,n,z,lay,spread):
        w=np.where(s.load[thin]<=1,3.,1.); i=r.choice(thin,n,p=w/w.sum()); F=s.P[i]+r.normal(size=(n,3))*spread; _,j=tk.query(F); out=unit((F-C)/[rx,ry,rx]); cl=unit(F-c[j]); U=unit(s.D[i]*.55+cl*.65+out*.35+r.normal(size=(n,3))*.55+[0,.18-hang,0]); M=unit(out*.62+cl*.6+[0,.28,0]); s.cards(l,F,U,M,z*r.uniform(.75,1.2,n),lay)
    n2=int(nleaf*.3); place(0,nleaf-n2,size,la,.05); place(0,n2,size*1.5,lb,.05); place(1,nmid,size*smid*1.32,lb,.10); place(2,max(26,nmid//5),size*smid*2.35,lb,.1)
    s.light(); return s
def pine():
    s=broad("pine",5.6,18,53,L["barkPine"],L["pineA"],L["pineB"],.31,10.5,15.1,5.3,2.1,34,1.15,1500,1.05,step=.36,up=.05,lean=.6,nmid=480,smid=1.5,flat=.45,rep=1.3,wood0=2600); return s
def cypress():
    s=Tree("cypress",2.2,14.4,59); r=s.r; H=14
    for l,(n,z,sd) in enumerate(((2300,1.05,8),(560,1.85,5),(90,3.3,4))):
        s.tube(l,[(0,-.3,0),(0,0,0),(.02,.6,0),(0,5,0),(0,11,0)],[.33,.27,.2,.13,.03],L["barkOak"],sd); s.tube(l,[(0,.9,0),(0,1.9,0),(0,6,0),(0,10,0),(0,12.6,0)],[.1,.72,.62,.42,.05],L["barkOak"],sd-1); t=(np.arange(n)+.5)/n; y=.5+t**1.05*(H-1.5); lump=1+.13*np.sin(y*2.1+np.arange(n)*2.4*2)+.1*np.sin(y*4.7); q=1.5*(1-t)**.6*np.minimum(1,.5+t*5)*lump; a=np.arange(n)*2.39996+r.normal(size=n)*.3; f=r.uniform(.45,.88,n); d=np.c_[np.cos(a),np.zeros(n),np.sin(a)]; F=np.c_[d[:,0]*q*f,y,d[:,2]*q*f]
        s.cards(l,F,d*.35+[0,1,0]+r.normal(size=(n,3))*.16,d+[0,.3,0]+r.normal(size=(n,3))*.25,z*(1-.35*t)*r.uniform(.8,1.15,n),L["spray"],side=unit(d+r.normal(size=(n,3))*.6))
    s.light(.5); return s
def araucaria():
    s=Tree("araucaria",4.9,23,61); r=s.r; H=23
    for l,(T,m,sd,k,z) in enumerate(((17,7,9,10,1.55),(16,6,5,3,2.9),(10,5,4,1,4.2))):
        s.tube(l,[(0,-.4,0),(0,0,0),(0,.6,0),(0,H*.5,0),(0,H-.4,0)],[.66,.55,.42,.25,.03],L["barkOak"],sd,flute=.06 if l==0 else 0)
        for t in range(T):
            f=t/(T-1); y=2.9+f**.93*(H-4); R=4.2*(1-f**1.15*.9)*(.8 if t==0 else 1)
            for j in range(m):
                a=j/m*6.283+t*.9+r.normal()*.08; d=np.array([np.cos(a),0,np.sin(a)]); q=R*r.uniform(.9,1.08); tip=np.array([0,y,0])+d*q+[0,q*.13,0]; mid=np.array([0,y,0])+d*q*.5-[0,q*.02,0]
                if l<2: s.tube(l,[(0,y,0),mid,tip],[.06*(1-.5*f),.04*(1-.5*f),.012],L["barkOak"],4 if l==0 else 3)
                for i in range(k):
                    u=(i+.6)/k*.9+.08; F=np.array([[0,y,0]])+(d*q*u)+[0,q*(.13*u*u),0]; sg=1 if i%2 else -1; sidev=np.array([-d[2],0,d[0]])*sg; zz=z*(1-.45*f)*(1.05-.35*u)
                    if l==0:
                        for sgn in(1,-1): s.cards(l,F,(d*.75+sidev*sgn*.8+[0,.22,0]+r.normal(size=3)*.1)[None],(d*.35+[0,.9,0]+r.normal(size=3)*.15)[None],zz,L["spray"],side=(np.array([[0,1.,0]])+r.normal(size=(1,3))*.9))
                    else: s.cards(l,np.array([[0,y,0]])+d*q*u*.62,(d+[0,.12,0]+sidev*.45*(l==1))[None],(d*.35+[0,.9,0])[None],zz*1.05,L["spray"],side=np.array([[0,1.,0]])+r.normal(size=(1,3))*.75)
    s.light(.5); return s
def palm():
    s=Tree("palm",4.6,12.6,67); r=s.r; H=8.3; y=np.linspace(0,H,17); rad=.38+.03*np.sin(np.arange(17)*2.1); rad[0]=.62; rad[1]=.5; rad[-3:]=[.43,.52,.46]; x=.12*np.sin(y*.32)
    for l,(n,seg,sd) in enumerate(((78,7,12),(44,4,7),(20,2,5))):
        st=[1,2,4][l]; q=list(range(0,17,st)); s.tube(l,np.r_[[[0,-.3,0]],np.c_[x[q],y[q],0*y[q]]],np.r_[.64,rad[q]],L["barkPalm"],sd,.9)
        top=np.array([x[-1],H,0])
        if l==0:  # cut stalks under the crown
            m=70; a=np.arange(m)*2.4; d=np.c_[np.cos(a),0*a,np.sin(a)]; F=top+d*.42+np.c_[0*a,-1.25+np.arange(m)*.021,0*a]
            for i in range(m): s.tube(0,[F[i],F[i]+d[i]*.22+[0,.30,0]],[.05,.02],L["barkPalm"],3)
        for i in range(n):
            f=i/n; a=i*2.39996+r.normal()*.12; el=1.42-2.25*f**.85+r.normal()*.07; ln=r.uniform(3.5,4.25)*(.75+.25*min(1,f*4)); W=.74; d=np.array([np.cos(a),0,np.sin(a)]); sv=np.array([-d[2],0,d[0]]); tw=r.normal()*.25; p=top+d*.22+[0,.25-f*.5,0]; rows=[]; e=el
            for k in range(seg+1):
                t=k/seg; fw=d*np.cos(e)+[0,np.sin(e),0]; nn=np.cross(sv,fw); nn=nn if nn[1]>0 or abs(nn[1])<1e-6 else -nn; sw=sv*np.cos(tw*t)+nn*np.sin(tw*t); fold=.34*(1-.4*t)
                rows.append(([p+sw*u*W+nn*(abs(u)*fold*W-.0) for u in(-1,0,1)],[unit(nn+sw*u*-.45+d*.3+[0,.25,0]) for u in(-1,0,1)])); p=p+fw*ln/seg; e-=(1.45-.45*f)/seg*(.6+.9*t)
            s.strip(l,rows,L["frond"],r.random())
    s.sky=None
    for o in s.lods:
        K=np.concatenate(o["K"]); P=np.concatenate(o["P"]); d=np.linalg.norm(P-top,axis=1); fr=K[:,0]==L["frond"]; K[:,1]=np.where(fr,np.clip(.18+.27*d-.06*np.maximum(0,top[1]-P[:,1]),.16,1),np.clip(.35+.075*(H-P[:,1]),.3,1)); o["K"]=[K]
    return s
def bush(name,seed,la,lb,n,size,nm,sm,bark=1):
    return broad(name,1.1,1.3,seed,bark,la,lb,.028,.25,.62,.86,.60,17,.26,n,size,step=.12,stems=3,lean=.02,nmid=nm,smid=sm,wood0=260,flare=0,rep=.5)
SPEC={
 "plane":lambda:broad("plane",5.9,15.2,3,L["barkPlane"],L["planeA"],L["planeB"],.36,4.1,9.9,5.2,4.9,33,1.02,1850,.95,up=.12,rep=2.2),
 "plane2":lambda:broad("plane2",5,18.5,17,L["barkPlane"],L["planeA"],L["planeB"],.34,5.2,12.0,4.3,6.1,36,1.0,1900,.95,egg=.35,up=.16,rep=2.2),
 "lime":lambda:broad("lime",4.6,13.6,23,L["barkOak"],L["limeA"],L["limeB"],.26,2.7,7.9,3.9,5.4,34,.92,2000,.82,egg=.4,up=.14),
 "oak":lambda:broad("oak",5.6,11.6,31,L["barkOak"],L["elmA"],L["elmB"],.31,2.5,7.0,5.1,4.2,34,1.0,2300,.9,up=.05),
 "small":lambda:broad("small",3.1,7.4,41,L["barkOak"],L["elmA"],L["elmB"],.115,2.1,4.75,2.6,2.4,24,.75,1500,.72,step=.24,wood0=2000,nmid=430,flare=1.35),
 "camellia":lambda:broad("camellia",2.2,5,47,L["barkPlane"],L["camA"],L["camB"],.10,.8,2.75,1.75,2.05,24,.62,1500,.55,step=.2,egg=.2,stems=3,wood0=1500,nmid=420,flare=1.3),
 "pine":pine,"cypress":cypress,"araucaria":araucaria,"palm":palm,
 "gum":lambda:broad("gum",4,21.6,71,L["barkPlane"],L["gumA"],L["gumB"],.27,8.2,15,3.2,5.9,30,1.05,2100,1.15,hang=.75,up=.2,egg=.25,flare=1.35),
 "magnolia":lambda:broad("magnolia",4,10.6,83,L["barkPlane"],L["magA"],L["magB"],.24,1.7,5.9,3.5,4.4,32,1.0,2200,.80,egg=.45,up=.1),
 "olive":lambda:broad("olive",3.2,6.4,89,L["barkOak"],L["oliveA"],L["oliveB"],.22,1.4,4.1,2.8,2.0,24,.8,1900,.78,step=.24,up=.04,wood0=2200,flare=1.7,lean=.4),
 "bush":lambda:bush("bush",73,L["elmA"],L["elmB"],430,.40,70,1.65),
 "hydrangea":lambda:bush("hydrangea",79,L["limeA"],L["hydrangea"],330,.44,70,1.6),
 "camellia bush":lambda:bush("camellia bush",97,L["camA"],L["camB"],430,.36,70,1.7)}
def pack(path,head,arr):
    b=b"";a={}
    for k,v in arr.items():
        while len(b)%4: b+=b"\0"
        a[k]=[str(v.dtype).replace("int8","uint8").replace("uu","u"),len(b),int(v.size)]; b+=v.tobytes()
    head=dict(head,_a=a); j=json.dumps(head,separators=(",",":")).encode(); raw=np.uint32(len(j)).tobytes()+j+b; z=base64.b64encode(zlib.compress(raw,9)).decode()
    open(path,"w").write('{\n"about":"Trees grown by pipeline/green_trees.py: typed arrays with a JSON header, deflated, as base64. Read by loadPack in js/lib.js.",\n"pack":"'+z+'"\n}\n'); return len(z)
if __name__=="__main__":
    kinds=[];B={k:[] for k in"wp wn wt wk wi lf lu ls lm lz ll lq la".split()}
    for n,f in SPEC.items():
        t=f(); e=[]
        for l in range(3):
            o=t.lods[l]; (o["P"] or [o[k].append(np.zeros((0,c))) for k,c in (("P",3),("N",3),("T",2),("K",3))]); w=np.concatenate(o["P"]); I=np.concatenate([i.ravel() for i in o["I"]]) if o["I"] else np.zeros(0); c=sum(len(x) for x in o["F"])
            e.append([len(w),len(I),c]); q=lambda v,k,ty:np.round(np.clip(v*k,np.iinfo(ty).min,np.iinfo(ty).max)).astype(ty).ravel()
            B["wp"].append(q(w,1000,np.int16)); B["wn"].append(q(np.concatenate(o["N"]),127,np.int8)); B["wt"].append(q(np.concatenate(o["T"]),1024,np.int16)); K=np.concatenate(o["K"]); B["wk"].append(q(K*[1,255,255],1,np.uint8)); B["wi"].append(I.astype(np.uint16))
            if c: g=lambda k:np.concatenate(o[k]); B["lf"].append(q(g("F"),1000,np.int16)); B["lu"].append(q(g("U"),127,np.int8)); B["ls"].append(q(g("S"),127,np.int8)); B["lm"].append(q(g("M"),127,np.int8)); B["lz"].append(q(g("Z"),40,np.uint8)); B["ll"].append(g("L").astype(np.uint8)); B["lq"].append(q(g("Q"),255,np.uint8)); B["la"].append(q(o["A"],255,np.uint8))
        P=np.concatenate([np.concatenate(t.lods[0]["P"])]+t.lods[0]["F"]); kinds.append(dict(n=n,R=t.R,H=t.H,l=e)); print(f"{n:14}",[t.tris(l) for l in range(3)],"wood",[sum(len(i)*2 for i in o["I"]) for o in t.lods],"reach %.1f top %.1f"%(np.hypot(P[:,0],P[:,2]).max(),P[:,1].max()),flush=True)
    print("KB",pack(OUT+"trees.json",{"kinds":kinds,"rect":RECT},{k:np.concatenate(v) for k,v in B.items()})//1024)
