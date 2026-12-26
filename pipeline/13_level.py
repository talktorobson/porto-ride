"""Level streets: every street is flat from side to side, pavements included, and only climbs along its way.
The ground of 03_pack.py is a grid of 5 m, too coarse for a street of 6 m beside a cliff or a quay: one corner in the hill or in the river tilts the asphalt. Here the ground gets a grid of 2.5 m,
and every corner that a street or its pavement touches, out to the front of the houses up to 9 m from the kerb, takes the height of the middle of that street straight across from it. The hills between the streets stay.
Reads data/packs/{terrain,net,rails}.bin as 03_pack.py and 06_web.py left them, so it can run any number of times. Writes game/world/{terrain,net,rails}.json and the foot and head of every house in houses.json.
Run after 06_web.py and before 11_tighten.py. python3 tools/tilt.py measures the result."""
import json,base64,zlib,os,sys,numpy as np
from scipy import ndimage
from common import pack
from packs import unpack
P='data/packs/'; O='game/world/'; C=2.5
t,n,r=[unpack(open(P+k+'.bin','rb').read()) for k in('terrain','net','rails')]
d=(t['lo'].astype(np.uint16)|(t['hi'].astype(np.uint16)<<8)).view(np.int16).astype(np.int64).reshape(t['h'],t['w']); old=(np.cumsum(d,1)*t['scale']+t['offset']).astype(np.float32)
x0,z0=t['x0'],t['z0']; h,w=old.shape; W,H=2*w-1,2*h-1
# the old ground at twice the fineness, along the triangles the page draws
g=np.empty((H,W),np.float32); g[::2,::2]=old; g[::2,1::2]=(old[:,1:]+old[:,:-1])/2; g[1::2,::2]=(old[1:]+old[:-1])/2; g[1::2,1::2]=(old[:-1,1:]+old[1:,:-1])/2
# ---- streets for cars get a point every 3 m, so that they can level out where another street crosses
def dense():
    x=n['x']*n['scale']+n['x0']; z=n['z']*n['scale']+n['z0']; y=n['h']*.01-10; s=np.repeat(np.arange(len(n['cls'])),np.diff(n['off'].astype(int))); l=np.r_[np.hypot(np.diff(x),np.diff(z)),0]; l[np.r_[s[:-1]!=s[1:],True]]=0
    k=np.where((n['cls'][s]<=8)&(n['lv']==0)&(np.r_[n['lv'][1:],0]==0),np.maximum(np.ceil(l/3),1),1).astype(int); own=np.r_[0,np.cumsum(k)[:-1]]; i=np.repeat(np.arange(len(x)),k); f=(np.arange(len(i))-own[i])/k[i]; j=np.minimum(i+1,len(x)-1)
    return x[i]+(x[j]-x[i])*f,z[i]+(z[j]-z[i])*f,y[i]+(y[j]-y[i])*f,n['lv'][i],s[i],own
X,Z,Y,lv,seg,own=dense(); Y0=Y.copy(); cls=n['cls']; wd=n['w']/20
CAR=cls<=8; STEP=cls==14
#    motorway trunk primary secondary tertiary residential living unclassified service pedestrian cycleway footway path track steps unknown
PRI=np.array([1.5,1.5,2,2,1.5,1,1,1,.35,.6,.1,.04,.03,.15,.01,.03])*1.
PAVED=(cls>=1)&(cls<=8)&~(n['fl']&(32|64)>0)     # no pavement along motorways, driveways and rows of parked cars
WIDE=PAVED&(cls<=7)                               # a service way has no wide pavement, least of all on a square or a quay
pri=PRI[cls]*np.where(n['fl']&(8|16|32|64),.3,1)
def height(a,x,z,c=C):
    fx=np.clip((x-x0)/c,0,a.shape[1]-1.001); fz=np.clip((z-z0)/c,0,a.shape[0]-1.001); i=fx.astype(int); j=fz.astype(int); u=fx-i; v=fz-j; p,q,r_,s=a[j,i],a[j,i+1],a[j+1,i],a[j+1,i+1]
    return np.where(u+v<=1,p+(q-p)*u+(r_-p)*v,s+(r_-s)*(1-u)+(q-s)*(1-v))
# ---- ground set by hand, known_ground.json
def by_hand(a):
    """a with the areas of known_ground.json laid into it. Houses outside an area keep the ground they stand on."""
    from scipy.spatial import cKDTree
    a=a.copy(); done=np.zeros(a.shape,bool); by=done.copy(); K=json.load(open('pipeline/known_ground.json'))['areas']; built=ndimage.binary_dilation(house,iterations=6)
    for k in K:
        ls=k.get('lines')or[k['strip']]; q=np.vstack([np.vstack([np.linspace(u,v,max(2,int(np.hypot(v[0]-u[0],v[1]-u[1])*2)))for u,v in zip(l[:-1],l[1:])])for l in ls]); T=cKDTree(q[:,:2]); e=np.array(k.get('ring')or k['strip']); lo=e[:,:2].min(0)-20-k.get('fade',0); hi=e[:,:2].max(0)+20+k.get('fade',0)
        i=np.arange(max(0,int((lo[0]-x0)/C)),min(W,int((hi[0]-x0)/C)+1)); j=np.arange(max(0,int((lo[1]-z0)/C)),min(H,int((hi[1]-z0)/C)+1)); px,pz=[m.ravel() for m in np.meshgrid(x0+C*i,z0+C*j)]; at_=np.ix_(j,i); dd,ii=T.query(np.c_[px,pz],k=40); ww=1/(dd+.3)**4; y=(q[ii,2]*ww).sum(1)/ww.sum(1)
        if 'ring' in k:
            inn=np.zeros(len(px),bool); near=np.full(len(px),1e9)
            for u,v in zip(e,np.roll(e,-1,0)):
                inn^=((u[1]>pz)!=(v[1]>pz))&(px<(v[0]-u[0])*(pz-u[1])/((v[1]-u[1])or 1e-9)+u[0]); d_=v-u; t_=np.clip(((px-u[0])*d_[0]+(pz-u[1])*d_[1])/(d_@d_),0,1); near=np.minimum(near,np.hypot(px-u[0]-d_[0]*t_,pz-u[1]-d_[1]*t_))
        else:
            b=dd[:,0]; l=ii[:,0]; g_=np.gradient(q[:,:2],axis=0)[l]; side=g_[:,0]*(pz-q[l,1])-g_[:,1]*(px-q[l,0]); inn=(b<np.where(side>0,k['right'],k['left']))&(l>0)&(l<len(q)-1); near=np.full(len(px),1e9)
        sh=(len(j),len(i)); inn=inn.reshape(sh); y=y.reshape(sh); near=near.reshape(sh); o=a[at_]
        if 'bank' in k: hs=built[np.clip((pz+5000).astype(int),0,6999),np.clip((px+8000).astype(int),0,11999)].reshape(sh); o=np.where(~inn&~hs&~done[at_]&(near<16),np.minimum(o,y+k['bank']*near),o)
        if k.get('soft'): sd=np.where(inn,near,-near); v=np.clip(.5+sd/3.6,0,1); y=o+(y-o)*v; o=y
        if 'fade' in k:       # the change at the edge dies away over so many metres, side streets and houses go with it
            dl_=np.where(inn,y-o,np.nan); w_=np.clip(1-ndimage.distance_transform_edt(~inn)*C/k['fade'],0,1); w_=w_*w_*(3-2*w_); o=o+dl_[tuple(ndimage.distance_transform_edt(~inn,return_distances=False,return_indices=True))]*w_*(o>1)
        a[at_]=np.where(inn,y,o); done[at_]|=inn; by[at_]|=inn|((near<18)if 'ring' in k else False)
    return a,done,by
# ---- where the pavement lies: hard ground from the pictures of 03_pack.py, up to the houses and a corner further, so that no slab hangs on a corner in the hill. Under the houses the ground may slope as it likes
sys.path.insert(0,'tools'); from tilt import layers
hard,house,_=layers(); hard&=~house; walk=np.zeros((H,W),bool)
r_=ndimage.distance_transform_edt(~hard); jj=np.clip((np.arange(H)*C).astype(int),0,6999); ii=np.clip((np.arange(W)*C).astype(int),0,11999); walk=(r_[jj][:,ii]<3.6); REACH=9.
g0=g; g,hand,around=by_hand(g); m=hand[np.clip(((Z-z0)/C).round().astype(int),0,H-1),np.clip(((X-x0)/C).round().astype(int),0,W-1)]; m&=lv==0; k=(lv==0)&~m&(X>-560)&(X<200)&(Z>400)&(Z<1250); Y[k]+=height(g,X[k],Z[k])-height(g0,X[k],Z[k]); Y[m]=height(g,X[m],Z[m]); Y0=Y.copy()
pieces=np.flatnonzero(seg[:-1]==seg[1:]); L=np.hypot(X[pieces+1]-X[pieces],Z[pieces+1]-Z[pieces]); pieces=pieces[(L>.05)&(lv[pieces]==0)&(lv[pieces+1]==0)]
key=np.round(X*5).astype(np.int64)*1000003+np.round(Z*5).astype(np.int64)
tied=np.isin(key,key[lv>0])                       # the ends of bridges and tunnels stay where they are
# ---- two carriageways, or two streets that share their asphalt, lie at one height. Where one runs well above the other there is a wall between them, and both keep their height
def together():
    from scipy.spatial import cKDTree
    from scipy import sparse
    from scipy.sparse.linalg import cg
    u,first,node=np.unique(key,return_index=True,return_inverse=True); N=len(u); e=np.flatnonzero(seg[:-1]==seg[1:]); l=np.maximum(np.hypot(X[e+1]-X[e],Z[e+1]-Z[e]),.3); a,b=node[e],node[e+1]; ok=a!=b; e,l,a,b=e[ok],l[ok],a[ok],b[ok]
    w=np.where(CAR[seg[e]],1.,.15)*6/l; M=sparse.coo_matrix((np.r_[w,w,-w,-w],(np.r_[a,b,a,b],np.r_[a,b,b,a])),shape=(N,N)).tocsr()
    fix=np.zeros(N); fix[node[tied|(lv>0)]]=1; M=M+sparse.diags(.01+fix*1000)
    S=[]
    for i in pieces[CAR[seg[pieces]]]:
        d=np.hypot(X[i+1]-X[i],Z[i+1]-Z[i]); k=max(1,round(d/3)); f=(np.arange(k)+.5)/k; S.append(np.c_[np.full(k,i),f,X[i]+(X[i+1]-X[i])*f,Z[i]+(Z[i+1]-Z[i])*f,np.full(k,(X[i+1]-X[i])/d),np.full(k,(Z[i+1]-Z[i])/d)])
    S=np.vstack(S); i=S[:,0].astype(int); y=lambda Q:Q[i]+(Q[i+1]-Q[i])*S[:,1]; T=cKDTree(S[:,2:4]); p=T.query_pairs(18,output_type='ndarray'); p=p[seg[i[p[:,0]]]!=seg[i[p[:,1]]]]
    A,B=p.T; q=S[B,2:4]-S[A,2:4]; along=np.abs(q[:,0]*S[A,4]+q[:,1]*S[A,5]); side=np.abs(q[:,1]*S[A,4]-q[:,0]*S[A,5]); par=np.abs(S[A,4]*S[B,4]+S[A,5]*S[B,5]); gap=side-wd[seg[i[A]]]-wd[seg[i[B]]]
    nm=n['name']; twin=(nm[seg[i[A]]]==nm[seg[i[B]]])&(nm[seg[i[A]]]>0)&((n['fl'][seg[i[A]]]&3)>0)&((n['fl'][seg[i[B]]]&3)>0)      # the two sides of one avenue, trees between them
    k=(par>.8)&(along<1.8)&(gap<np.where(twin,12,4))&(side>.5); A,B,side,gap,twin=A[k],B[k],side[k],gap[k],twin[k]; gap=np.where(twin,np.minimum(gap,1.),gap); Y1=Y.copy(); c=np.zeros(N)
    # where a street crosses another it lies in the plane of the wider one, pavement to pavement, and climbs only behind it
    P_,Q_=np.r_[p[:,0],p[:,1]],np.r_[p[:,1],p[:,0]]; v=S[Q_,2:4]-S[P_,2:4]; al=np.abs(v[:,0]*S[P_,4]+v[:,1]*S[P_,5]); sd=np.abs(v[:,1]*S[P_,4]-v[:,0]*S[P_,5]); pr=np.abs(S[P_,4]*S[Q_,4]+S[P_,5]*S[Q_,5]); sa,sb=seg[i[P_]],seg[i[Q_]]; rank=pri*1000+wd*2-np.arange(len(pri))*1e-6
    k=(pr<=.8)&(al<1.6)&(sd<wd[sa]+2.6)&(rank[sa]>rank[sb]); A=np.r_[A,P_[k]]; B=np.r_[B,Q_[k]]; side=np.r_[side,sd[k]]; gap=np.r_[gap,np.full(k.sum(),-1.)]; hold=np.r_[np.full(len(A)-k.sum(),2.),np.full(k.sum(),12.)]; print('points in the plane of a wider street',int(k.sum()))
    for turn in range(3):
        yy=y(Y1); dh=yy[A]-yy[B]; g=np.clip(1-gap/4,0,1)*hold*(np.abs(dh)<np.where(cls[seg[i[A]]]<2,.45,.22)*side+.5); j=np.arange(len(A)); ia,ib,fa,fb=i[A],i[B],S[A,1],S[B,1]
        D=sparse.coo_matrix((np.r_[1-fa,fa,fb-1,-fb],(np.r_[j,j,j,j],np.r_[node[ia],node[ia+1],node[ib],node[ib+1]])),shape=(len(A),N)).tocsr(); y0=y(Y); W_=sparse.diags(g)
        K=M+D.T@W_@D; c,info=cg(K,-D.T@(g*(y0[A]-y0[B])),x0=c,rtol=1e-6,maxiter=4000,M=sparse.diags(1/K.diagonal())); Y1=Y+c[node]; print('streets side by side: pairs',int((g>0).sum()),'apart before',np.percentile(abs(dh[g>0]),[50,90]).round(2),'after',np.percentile(abs((y(Y1)[A]-y(Y1)[B])[g>0]),[50,90]).round(2),'most moved',abs(c).max().round(2),info)
    Y[:]=Y1
def calm():
    """Streets climb evenly. The satellite heights include roofs, so streets between houses go up and down in waves of 30 to 60 m that Porto does not have: such waves are taken out, long climbs stay."""
    from scipy import sparse
    from scipy.sparse.linalg import cg
    u,node=np.unique(key,return_inverse=True); N=len(u); use=(cls<=11)&(cls!=0); i=np.arange(1,len(X)-1); i=i[(seg[i-1]==seg[i])&(seg[i+1]==seg[i])&use[seg[i]]&(lv[i-1]==0)&(lv[i]==0)&(lv[i+1]==0)]; T_=[np.c_[i-1,i,i+1]]
    # where one piece of street goes straight on as another, the climb goes on too
    a=np.flatnonzero((seg[1:]==seg[:-1])&np.r_[True,seg[1:-1]!=seg[:-2]]); b=np.flatnonzero((seg[1:]==seg[:-1])&np.r_[seg[2:]!=seg[1:-1],True])+1; ends=np.r_[a,b]; inner=np.r_[a+1,b-1]; k=use[seg[ends]]&(lv[ends]==0)&(lv[inner]==0); ends,inner=ends[k],inner[k]; o=np.argsort(node[ends],kind='stable'); ends,inner=ends[o],inner[o]; st=np.flatnonzero(np.r_[True,np.diff(node[ends])!=0]); on=[]
    dx,dz=X[inner]-X[ends],Z[inner]-Z[ends]; l=np.hypot(dx,dz)+1e-9; dx/=l; dz/=l
    for p,q in zip(st,np.r_[st[1:],len(ends)]):
        free=list(range(p,q))
        while len(free)>1:
            c,v,w=min((dx[v]*dx[w]+dz[v]*dz[w],v,w) for n_,v in enumerate(free) for w in free[n_+1:])
            if c>-.82: break
            on.append((inner[v],ends[v],inner[w])); free.remove(v); free.remove(w)
    T_=np.vstack(T_+[np.array(on)]); p,i,q=T_.T; a=np.maximum(np.hypot(X[i]-X[p],Z[i]-Z[p]),1); b=np.maximum(np.hypot(X[q]-X[i],Z[q]-Z[i]),1); m_=(a+b)/2; j=np.arange(len(i)); lam=np.where(CAR[seg[i]],30000.,60000.)
    D=sparse.coo_matrix((np.r_[1/a/m_,-(1/a+1/b)/m_,1/b/m_],(np.r_[j,j,j],np.r_[node[p],node[i],node[q]])),shape=(len(i),N)).tocsr(); own_=np.zeros(N); np.add.at(own_,node[i],m_); own_=np.maximum(own_,.5); fix=np.zeros(N); fix[node[tied|(lv>0)|m]]=1; y=np.zeros(N); y[node]=Y
    from scipy.sparse.linalg import spsolve
    w_=m_*lam; c=spsolve((D.T@sparse.diags(w_)@D+sparse.diags(own_+fix*1e6)).tocsc(),-D.T@(w_*(D@y))); print('streets made even, moved p50/95/99/max',np.percentile(abs(c),[50,95,99,100]).round(2)); c=c.clip(-4,4); Y[:]=Y+np.where(use[seg]&(lv==0),c[node],0)
calm()
together()
# ---- a foot or bike way beside a street lies on its pavement, at its height, and leaves it gently
def beside(host,guest,near):
    from scipy.spatial import cKDTree
    q=[];qh=[];qw=[]
    for i in pieces[host[seg[pieces]]]:
        l=np.hypot(X[i+1]-X[i],Z[i+1]-Z[i]); f=np.linspace(0,1,max(2,int(l/1.5)+1)); q.append(np.c_[X[i]+(X[i+1]-X[i])*f,Z[i]+(Z[i+1]-Z[i])*f]); qh.append(Y[i]+(Y[i+1]-Y[i])*f); qw.append(np.full(len(f),wd[seg[i]]))
    q=np.vstack(q);qh=np.concatenate(qh);qw=np.concatenate(qw); T=cKDTree(q); k=np.flatnonzero(guest[seg]&(lv==0)&~tied); dd,ii=T.query(np.c_[X[k],Z[k]],k=12,distance_upper_bound=26)
    ok=np.isfinite(dd); ii=np.where(ok,ii,0); e=np.where(ok,np.maximum(dd-qw[ii],0),1e9); b=e.argmin(1); at=np.arange(len(k)); e=e[at,b]; hh=qh[ii[at,b]]
    wk=walk[np.clip(((Z[k]-z0)/C).round().astype(int),0,H-1),np.clip(((X[k]-x0)/C).round().astype(int),0,W-1)]; a=np.clip(1-(e-np.where(wk,near,3.5))/6,0,1); a=a*a*(3-2*a)*(abs(hh-Y[k])<4); Y[k]=Y[k]*(1-a)+hh*a; print('foot and bike ways laid on pavements:',int((a>.5).sum()),'points')
square=(cls==9)&(wd>=2); beside(square,~CAR&~STEP&~square,8); beside(CAR,~CAR&~STEP,7)      # the little ways over a square lie in it, then all of them beside a street
# ---- streets pressed into the ground
def press(j0_,j1_):
    """The streets pressed into rows j0_ to j1_ of the ground."""
    h_=j1_-j0_; nums=np.zeros((2,h_,W),np.float32); dens=np.zeros((2,h_,W),np.float32); road=np.full((h_,W),99,np.float32); amt=np.zeros((h_,W),np.float32); edge=np.full((h_,W),99,np.float32); top=z0+C*j0_; end=z0+C*j1_
    zz=np.minimum(Z[pieces],Z[pieces+1]); zy=np.maximum(Z[pieces],Z[pieces+1])
    for i in pieces[(zy>top-45)&(zz<end+45)]:
        s=seg[i]; car=CAR[s]; half=wd[s]; full=(2.4 if car else .3 if not STEP[s] else 0)+C*1.42; fade=13. if car else 5. if not STEP[s] else 1.5; R=half+full+fade+(4 if WIDE[s] else 0)
        ax,az,bx,bz=X[i],Z[i],X[i+1],Z[i+1]; i0=max(0,int((min(ax,bx)-R-x0)/C)); i1=min(W,int((max(ax,bx)+R-x0)/C)+2); j0=max(j0_,int((min(az,bz)-R-z0)/C)); j1=min(j1_,int((max(az,bz)+R-z0)/C)+2)
        if i0>=i1 or j0>=j1: continue
        qx=(x0+C*np.arange(i0,i1))[None]; qz=(z0+C*np.arange(j0,j1))[:,None]; px=qx-ax; pz=qz-az; dx,dz=bx-ax,bz-az; l=np.hypot(dx,dz); f=(px*dx+pz*dz)/l; c=np.clip(f,0,l); over=np.abs(f-c)
        vx=px-dx/l*c; vz=pz-dz/l*c; dist=np.hypot(vx,vz); e=np.maximum(dist-half,0); q=(slice(j0-j0_,j1-j0_),slice(i0,i1)); a=np.clip(1-(e-full)/fade,0,1); far=e
        if WIDE[s]:
            a=np.maximum(a,np.where(walk[j0:j1,i0:i1],np.clip(1-(e-REACH)/7,0,1),0))
        if car:         # a street loses its say behind a house or a garden: the step between two streets of unlike height belongs there, not on a pavement
            for u in(.35,.6,.85): far=far+4*soft[np.clip((qz-vz*(1-u)+5000).astype(int),0,6999),np.clip((qx-vx*(1-u)+8000).astype(int),0,11999)]*(e>2.5)
        k=pri[s]*a/(far+2*over+.25)**6; v=int(car); nums[v][q]+=k*(Y[i]+(Y[i+1]-Y[i])*c/l); dens[v][q]+=k; amt[q]=np.maximum(amt[q],a*a*(3-2*a)); edge[q]=np.minimum(edge[q],e+(0 if car else 1.5))
        if car: road[q]=np.minimum(road[q],np.where(walk[j0:j1,i0:i1]&WIDE[s],e-5.6,e))
    return nums,dens,road,amt,edge
soft=~hard
import multiprocessing as mp
cut=np.linspace(0,H,17).astype(int)
with mp.get_context('fork').Pool(4) as pool: got=pool.starmap(press,list(zip(cut[:-1],cut[1:])),chunksize=1)
nums,dens=(np.concatenate([g_[k] for g_ in got],1) for k in(0,1)); road,amt,edge=(np.concatenate([g_[k] for g_ in got]) for k in(2,3,4))
f=np.clip((road-2.4)/3,0,1); num=nums[1]+nums[0]*f; den=dens[1]+dens[0]*f     # no path tilts the asphalt or its pavement
to=num/np.maximum(den,1e-30); wet=g<1
amt=np.where(wet&(edge>C*1.42+.6),0,amt)          # a street may hold up its own edge over the water, not more
new=np.where(den>0,g*(1-amt)+to*amt,g)
# ---- squares and other paved ground lie between their streets like a sheet, not on the bumps of the hill data; 30 m away from any street the old ground has its say again
def sheet():
    from scipy import sparse
    from scipy.sparse.linalg import cg
    first=new.copy(); pv=hard[jj][:,ii]&~around&(new>1); free=pv&(amt<.9); lab,_n=ndimage.label(pv); has=np.zeros(_n+1,bool); has[np.unique(lab[pv&~free])]=True; free&=has[lab]; idx=np.full(new.shape,-1); idx[free]=np.arange(free.sum()); N=int(free.sum()); R_=[];C_=[];V_=[]; tie=(C/30)**2; dg=np.full(N,tie); b=tie*new[free]
    for ax_,s_ in((0,1),(0,-1),(1,1),(1,-1)):
        o=np.roll(new,s_,ax_)[free]; k=np.roll(idx,s_,ax_)[free]; p_=np.roll(pv,s_,ax_)[free]; dg+=p_; f_=p_&(k<0); b=b+np.where(f_,o,0); e=np.flatnonzero(k>=0); R_.append(e); C_.append(k[e]); V_.append(np.full(len(e),-1.))
    M=sparse.coo_matrix((np.concatenate(V_),(np.concatenate(R_),np.concatenate(C_))),shape=(N,N)).tocsr()+sparse.diags(dg); v,info=cg(M,b,x0=new[free].astype(float),rtol=1e-7,maxiter=3000,M=sparse.diags(1/dg)); print('paved ground between streets:',N,'corners, moved p50/95/max',np.percentile(abs(v-new[free]),[50,95,100]).round(2),info); new[free]=v
    # where two streets lie at unlike heights the paved ground between them is no ramp: each street keeps its level halfway, and a wall stands between (materials.js draws steep paved ground as masonry)
    gz_,gx_=np.gradient(new,C); sl=ndimage.uniform_filter(np.where(pv,np.minimum(np.hypot(gx_,gz_),2),0),5)/np.maximum(ndimage.uniform_filter(pv.astype(float),5),.2); near=lambda ok:new[tuple(ndimage.distance_transform_edt(~ok,return_distances=False,return_indices=True))]
    was=new.copy(); nr=near(pv&~free); up=ndimage.gaussian_filter(np.where(free,np.clip(nr-was,-1,1),0),2)*1.25+.5; up=up.clip(0,1); keep=pv&~free; far=ndimage.distance_transform_edt(~keep,return_distances=False,return_indices=True); hi_=np.where(nr>=was,nr,np.nan); lo_=np.where(nr<was,nr,np.nan); full=lambda a_:a_[tuple(ndimage.distance_transform_edt(np.isnan(a_)|~free,return_distances=False,return_indices=True))]; hi_,lo_=full(hi_),full(lo_)
    T_=np.clip((sl-.16)/.06,0,1)*free*(hi_-lo_>2.2); new[:]=was*(1-T_)+(lo_+(hi_-lo_)*up)*T_
    # grass beside paved ground that moved goes with it and comes back to the old hill within 15 m, so there is a bank and no jagged cliff
    d_,ix=ndimage.distance_transform_edt(~pv,return_indices=True); w_=np.clip(1-d_*C/15,0,1)**2*(~pv&~around&(amt<.5)&(new>1)&~house[np.ix_(jj,ii)]); new[:]=new+(ndimage.uniform_filter(new-first,3)*9/np.maximum(9*ndimage.uniform_filter(pv.astype(float),3),1))[tuple(ix)]*w_; print('paved corners set on two levels with a wall between:',int((T_>.5).sum()))
sheet()
# ---- the ground never comes through a bridge where it did not before
for i in np.flatnonzero((seg[:-1]==seg[1:])&((lv[:-1]&1)|(lv[1:]&1)>0)):
    s=seg[i]; R=wd[s]+(.9 if cls[s]<8 else .3)+C; ax,az,bx,bz=X[i],Z[i],X[i+1],Z[i+1]; i0=max(0,int((min(ax,bx)-R-x0)/C)); i1=min(W,int((max(ax,bx)+R-x0)/C)+2); j0=max(0,int((min(az,bz)-R-z0)/C)); j1=min(H,int((max(az,bz)+R-z0)/C)+2); dx,dz=bx-ax,bz-az; l=np.hypot(dx,dz); car=CAR[s]
    if l<.05 or i0>=i1 or j0>=j1: continue
    px=(x0+C*np.arange(i0,i1))[None]-ax; pz=(z0+C*np.arange(j0,j1))[:,None]-az; f=(px*dx+pz*dz)/l; m_=(f>0)&(f<l)&(np.abs(px*dz-pz*dx)/l<R); q=(slice(j0,j1),slice(i0,i1)); m_&=car|(road[q]>3.6); y=Y0[i]+(Y0[i+1]-Y0[i])*np.clip(f/l,0,1)-.04
    new[q]=np.where(m_&(new[q]>y),np.maximum(y,np.minimum(new[q],g[q])),new[q])
new,_,_=by_hand(new)
# ---- half centimetres; where a 5 m square is as good as flat it is stored exactly flat, so the page can draw it with two triangles
q=np.round((new+10)*100).astype(np.int32)*2; a=q[::2,::2]; lin=np.empty_like(q); lin[::2,::2]=a; lin[::2,1::2]=(a[:,1:]+a[:,:-1])//2; lin[1::2,::2]=(a[1:]+a[:-1])//2; lin[1::2,1::2]=(a[:-1,1:]+a[1:,:-1])//2
q=np.where(abs(q-lin)<=8,lin,q); rest=q-lin
fine=(rest[:-1:2,1::2]!=0)|(rest[2::2,1::2]!=0)|(rest[1::2,:-1:2]!=0)|(rest[1::2,2::2]!=0)|(rest[1::2,1::2]!=0); print(f'squares drawn fine: {fine.mean()*100:.0f} %')
new=(q*.005-10).astype(np.float32)
at=lambda x,z:height(new,x,z)
def out(name,meta,arrays):
    f=f'/tmp/{name}.bin'; pack(f,meta,arrays); b=open(f,'rb').read(); os.remove(f)
    with open(O+name+'.json','w') as o: o.write('{\n"about":"Typed arrays with a JSON header, deflated, as base64. Read by loadPack in js/lib.js.",\n"pack":'+json.dumps(base64.b64encode(b).decode())+'\n}\n')
# the coarse corners as before, then what the corners between them differ from the straight line
dl=np.diff(a,axis=1,prepend=0).astype(np.int16).view(np.uint16)
odd=np.ones_like(rest,bool); odd[::2,::2]=False; v=rest[odd]; z=np.flatnonzero(v); assert abs(v).max()<32767
out('terrain',dict(x0=x0,z0=z0,cell=C,w=W,h=H,scale=.005,offset=-10),dict(lo=(dl&255).astype(np.uint8),hi=(dl>>8).astype(np.uint8),gap=np.diff(z,prepend=0).astype(np.uint32),fine=v[z].astype(np.int16)))
# ---- streets and rails lie on the new ground
k=(lv==0)&(~tied|m); Y[k]=at(X[k],Z[k]); Y=Y[own]; meta=lambda p:{a_:b for a_,b in p.items() if not isinstance(b,np.ndarray)}
out('net',meta(n),{**{a_:b for a_,b in n.items() if isinstance(b,np.ndarray)},'h':np.round((Y+10)*100).clip(0,65535).astype(np.uint16)})
rp=r['p'].reshape(-1,2); rs=np.repeat(np.arange(len(r['cls'])),np.diff(r['off'].astype(int))); rk=np.round(rp*5).astype(np.int64); rk=rk[:,0]*1000003+rk[:,1]
k=(r['lv']==0)&np.isin(r['cls'][rs],[1,2])&~np.isin(rk,rk[r['lv']>0]); rh=r['h'].copy(); rh[k]=at(rp[k,0],rp[k,1])
out('rails',meta(r),{**{a_:b for a_,b in r.items() if isinstance(b,np.ndarray)},'h':rh})
# ---- houses stand on it
J=json.load(open(O+'houses.json')); mv=[]
for key_,s in J.items():
    b=unpack(base64.b64decode(s)); y=at(b['vx']*b['scale']+b['x'],b['vz']*b['scale']+b['z']); first=np.r_[0,np.cumsum(b['nr'].astype(int))[:-1]]; ro=np.r_[0,np.cumsum(b['ring'].astype(int))]
    lo=np.array([y[ro[f]:ro[f+1]].min() for f in first],np.float32).round(2); hi=np.array([y[ro[f]:ro[f+1]].max() for f in first],np.float32).round(2); mv.append(lo-b['base'])
    f=f'/tmp/h_{key_}.bin'; sys.stdout,keep=open(os.devnull,'w'),sys.stdout; pack(f,meta(b),{**{a_:c for a_,c in b.items() if isinstance(c,np.ndarray)},'base':lo,'top':hi}); sys.stdout=keep; J[key_]=base64.b64encode(open(f,'rb').read()).decode(); os.remove(f)
with open(O+'houses.json','w') as o: o.write('{\n'+',\n'.join(json.dumps(k_)+':'+json.dumps(v_) for k_,v_ in J.items())+'\n}\n')
mv=np.abs(np.concatenate(mv)); print('houses moved by more than 0.5 m:',int((mv>.5).sum()),'of',len(mv),', most',mv.max().round(1),'m')
# ---- a square has no kerbs: where a service way runs over a pedestrian street the page draws none, and nobody steps up there
from scipy.spatial import cKDTree
kb=unpack(open(P+'kerbs.bin','rb').read()); kp=kb['p'].reshape(-1,2)*kb['scale']+[kb['x0'],kb['z0']]
def along(m):
    q=[];w_=[]
    for i in np.flatnonzero((seg[:-1]==seg[1:])&m[seg[:-1]]): l=np.hypot(X[i+1]-X[i],Z[i+1]-Z[i]); f=np.linspace(0,1,max(2,int(l/1.5)+1)); q.append(np.c_[X[i]+(X[i+1]-X[i])*f,Z[i]+(Z[i+1]-Z[i])*f]); w_.append(np.full(len(f),wd[seg[i]]))
    return cKDTree(np.vstack(q)),np.concatenate(w_)
def reach(T,p):
    d_,i=T[0].query(p,k=8); return (d_-T[1][i]).min(1)
street,service,foot=along(CAR&(cls!=8)),along(cls==8),along(cls==9)
no=lambda p:(reach(service,p)<1.5)&(reach(street,p)>4)&(reach(foot,p)<9)
off=kb['off'].astype(int); w=kb['w'].copy(); gone=no(kp); cells=[]; lost=0
for a,b in zip(off[:-1],off[1:]):
    for i in range(a,b-1):
        if gone[i]and gone[i+1]:
            l=np.hypot(*(kp[i+1]-kp[i])); lost+=l; f=np.linspace(0,1,int(l)+2)[:,None]; m=kp[i]+(kp[i+1]-kp[i])*f; g_=np.arange(-3,3.1,1); cells.append((m[:,None,None]+np.stack(np.meshgrid(g_,g_),-1)[None]).reshape(-1,2))
w[gone]=0; c=np.vstack(cells); c=np.unique(((c[:,1]-z0)//2).astype(np.int64)*6000+((c[:,0]-x0)//2).astype(np.int64))
out('kerbs',meta(kb),{**{a_:b for a_,b in kb.items() if isinstance(b,np.ndarray)},'w':w,'flat':np.diff(c,prepend=0).astype(np.uint32)}); print(f'kerbs left out on squares: {lost/1000:.1f} km, {len(c)} cells')
