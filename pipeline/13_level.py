"""Level streets: every street is flat from side to side, pavements included, and only climbs along its way.
The ground of 03_pack.py is a grid of 5 m, too coarse for a street of 6 m beside a cliff or a quay: one corner in the hill or in the river tilts the asphalt. Here the ground gets a grid of 2.5 m,
and every corner that a street or its pavement touches takes the height of the middle of that street straight across from it. The hills between the streets stay.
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
X=n['x']*n['scale']+n['x0']; Z=n['z']*n['scale']+n['z0']; Y=n['h']*.01-10; Y0=Y.copy(); lv=n['lv']; off=n['off'].astype(int); cls=n['cls']; wd=n['w']/20; m=len(X)
seg=np.repeat(np.arange(len(cls)),np.diff(off)); CAR=cls<=8; STEP=cls==14
#    motorway trunk primary secondary tertiary residential living unclassified service pedestrian cycleway footway path track steps unknown
PRI=np.array([1.5,1.5,2,2,1.5,1,1,1,.35,.6,.1,.04,.03,.15,.01,.03])*1.
pri=PRI[cls]*np.where(n['fl']&(8|16|32|64),.3,1)
def height(a,x,z,c=C):
    fx=np.clip((x-x0)/c,0,a.shape[1]-1.001); fz=np.clip((z-z0)/c,0,a.shape[0]-1.001); i=fx.astype(int); j=fz.astype(int); u=fx-i; v=fz-j; p,q,r_,s=a[j,i],a[j,i+1],a[j+1,i],a[j+1,i+1]
    return np.where(u+v<=1,p+(q-p)*u+(r_-p)*v,s+(r_-s)*(1-u)+(q-s)*(1-v))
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
    S=np.vstack(S); i=S[:,0].astype(int); y=lambda Q:Q[i]+(Q[i+1]-Q[i])*S[:,1]; T=cKDTree(S[:,2:4]); p=T.query_pairs(14,output_type='ndarray'); p=p[seg[i[p[:,0]]]!=seg[i[p[:,1]]]]
    A,B=p.T; q=S[B,2:4]-S[A,2:4]; along=np.abs(q[:,0]*S[A,4]+q[:,1]*S[A,5]); side=np.abs(q[:,1]*S[A,4]-q[:,0]*S[A,5]); par=np.abs(S[A,4]*S[B,4]+S[A,5]*S[B,5]); gap=side-wd[seg[i[A]]]-wd[seg[i[B]]]
    k=(par>.8)&(along<1.8)&(gap<4)&(side>.5); A,B,side,gap=A[k],B[k],side[k],gap[k]; Y1=Y.copy(); c=np.zeros(N)
    for turn in range(3):
        yy=y(Y1); dh=yy[A]-yy[B]; g=np.clip(1-gap/4,0,1)*2*(np.abs(dh)<np.where(cls[seg[i[A]]]<2,.45,.22)*side+.5); j=np.arange(len(A)); ia,ib,fa,fb=i[A],i[B],S[A,1],S[B,1]
        D=sparse.coo_matrix((np.r_[1-fa,fa,fb-1,-fb],(np.r_[j,j,j,j],np.r_[node[ia],node[ia+1],node[ib],node[ib+1]])),shape=(len(A),N)).tocsr(); y0=y(Y); W_=sparse.diags(g)
        K=M+D.T@W_@D; c,info=cg(K,-D.T@(g*(y0[A]-y0[B])),x0=c,rtol=1e-6,maxiter=4000,M=sparse.diags(1/K.diagonal())); Y1=Y+c[node]; print('streets side by side: pairs',int((g>0).sum()),'apart before',np.percentile(abs(dh[g>0]),[50,90]).round(2),'after',np.percentile(abs((y(Y1)[A]-y(Y1)[B])[g>0]),[50,90]).round(2),'most moved',abs(c).max().round(2),info)
    Y[:]=Y1
together()
# ---- a foot or bike way beside a street lies on its pavement, at its height, and leaves it gently
def beside():
    from scipy.spatial import cKDTree
    q=[];qh=[];qw=[]
    for i in pieces[CAR[seg[pieces]]]:
        l=np.hypot(X[i+1]-X[i],Z[i+1]-Z[i]); f=np.linspace(0,1,max(2,int(l/1.5)+1)); q.append(np.c_[X[i]+(X[i+1]-X[i])*f,Z[i]+(Z[i+1]-Z[i])*f]); qh.append(Y[i]+(Y[i+1]-Y[i])*f); qw.append(np.full(len(f),wd[seg[i]]))
    q=np.vstack(q);qh=np.concatenate(qh);qw=np.concatenate(qw); T=cKDTree(q); k=np.flatnonzero(~CAR[seg]&~STEP[seg]&(lv==0)&~tied); dd,ii=T.query(np.c_[X[k],Z[k]],k=12,distance_upper_bound=26)
    ok=np.isfinite(dd); ii=np.where(ok,ii,0); e=np.where(ok,np.maximum(dd-qw[ii],0),1e9); b=e.argmin(1); at=np.arange(len(k)); e=e[at,b]; hh=qh[ii[at,b]]
    a=np.clip(1-(e-3.5)/6,0,1); a=a*a*(3-2*a)*(abs(hh-Y[k])<4); Y[k]=Y[k]*(1-a)+hh*a; print('foot and bike ways laid on pavements:',int((a>.5).sum()),'points')
beside()
# ---- streets pressed into the ground
nums=np.zeros((2,H,W),np.float32); dens=np.zeros((2,H,W),np.float32); road=np.full((H,W),99,np.float32); amt=np.zeros((H,W),np.float32); edge=np.full((H,W),99,np.float32)
for i in pieces:
    s=seg[i]; car=CAR[s]; half=wd[s]; full=(2.4 if car else .3 if not STEP[s] else 0)+C*1.42; fade=13. if car else 5. if not STEP[s] else 1.5; R=half+full+fade
    ax,az,bx,bz=X[i],Z[i],X[i+1],Z[i+1]; i0=max(0,int((min(ax,bx)-R-x0)/C)); i1=min(W,int((max(ax,bx)+R-x0)/C)+2); j0=max(0,int((min(az,bz)-R-z0)/C)); j1=min(H,int((max(az,bz)+R-z0)/C)+2)
    if i0>=i1 or j0>=j1: continue
    px=(x0+C*np.arange(i0,i1))[None]-ax; pz=(z0+C*np.arange(j0,j1))[:,None]-az; dx,dz=bx-ax,bz-az; l=np.hypot(dx,dz); f=(px*dx+pz*dz)/l; c=np.clip(f,0,l); over=np.abs(f-c)
    dist=np.hypot(px-dx/l*c,pz-dz/l*c); e=np.maximum(dist-half,0); q=(slice(j0,j1),slice(i0,i1))
    a=np.clip(1-(e-full)/fade,0,1); k=pri[s]/(e+2*over+.25)**3*(a>0); v=int(car); nums[v][q]+=k*(Y[i]+(Y[i+1]-Y[i])*c/l); dens[v][q]+=k; amt[q]=np.maximum(amt[q],a*a*(3-2*a)); edge[q]=np.minimum(edge[q],e+(0 if car else 1.5))
    if car: road[q]=np.minimum(road[q],e)
f=np.clip((road-2.4)/3,0,1); num=nums[1]+nums[0]*f; den=dens[1]+dens[0]*f     # no path tilts the asphalt or its pavement
to=num/np.maximum(den,1e-12); wet=g<1
amt=np.where(wet&(edge>C*1.42+.6),0,amt)          # a street may hold up its own edge over the water, not more
new=np.where(den>0,g*(1-amt)+to*amt,g)
# ---- the ground never comes through a bridge where it did not before
for i in np.flatnonzero((seg[:-1]==seg[1:])&((lv[:-1]&1)|(lv[1:]&1)>0)):
    s=seg[i]; R=wd[s]+(.9 if cls[s]<8 else .3)+C; ax,az,bx,bz=X[i],Z[i],X[i+1],Z[i+1]; i0=max(0,int((min(ax,bx)-R-x0)/C)); i1=min(W,int((max(ax,bx)+R-x0)/C)+2); j0=max(0,int((min(az,bz)-R-z0)/C)); j1=min(H,int((max(az,bz)+R-z0)/C)+2); dx,dz=bx-ax,bz-az; l=np.hypot(dx,dz); car=CAR[s]
    if l<.05 or i0>=i1 or j0>=j1: continue
    px=(x0+C*np.arange(i0,i1))[None]-ax; pz=(z0+C*np.arange(j0,j1))[:,None]-az; f=(px*dx+pz*dz)/l; m_=(f>0)&(f<l)&(np.abs(px*dz-pz*dx)/l<R); q=(slice(j0,j1),slice(i0,i1)); m_&=car|(road[q]>3.6); y=Y0[i]+(Y0[i+1]-Y0[i])*np.clip(f/l,0,1)-.04
    new[q]=np.where(m_&(new[q]>y),np.maximum(y,np.minimum(new[q],g[q])),new[q])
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
k=(lv==0)&~tied; Y[k]=at(X[k],Z[k]); meta=lambda p:{a_:b for a_,b in p.items() if not isinstance(b,np.ndarray)}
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
