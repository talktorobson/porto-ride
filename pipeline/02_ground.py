"""Road network, road heights, terrain grid."""
import pickle, numpy as np, pyarrow.parquet as pq, shapely, rasterio, time
from shapely import STRtree
from scipy import ndimage, sparse
from scipy.sparse.linalg import cg, spsolve
from common import *
t0=time.time()
def log(*a): print(round(time.time()-t0),*a,flush=True)
def load(t,cols=None): return pq.read_table(f"data/{t}.parquet",columns=cols).to_pylist()
def geom(b):
    g=shapely.from_wkb(b)
    return shapely.transform(g,lambda c: np.column_stack(proj(c[:,0],c[:,1])))
box=shapely.box(X0,Z0,X0+NX*T,Z0+NZ*T)
print('grid',NX,NZ,GW,GH,X0,Z0)
# --- water
water=[]
for r in load("water",["class","geometry","names"]):
    g=shapely.from_wkb(r["geometry"])
    if g.geom_type.endswith("Polygon"):
        if r["class"]=="ocean": g=shapely.clip_by_rect(g,-8.75,41.10,-8.55,41.22)
        g=shapely.make_valid(shapely.transform(g,lambda c: np.column_stack(proj(c[:,0],c[:,1]))))
        a=g.area
        if a>150 and r["class"]!="swimming_pool" : water.append((r["class"],g,a))
big=shapely.unary_union([g for c,g,a in water if c in("river","ocean") and a>8000]).buffer(0.5).buffer(-0.5)
big=shapely.intersection(big,box.buffer(400))
ponds=[g for c,g,a in water if not (c in("river","ocean") and a>8000) and a<60000]
log("water",big.area/1e6,len(ponds))
# --- buildings (for street width)
B=[]
for r in load("building"):
    if r["is_underground"]: continue
    g=geom(r["geometry"]); B.append((r,g))
log("buildings",len(B))
btree=STRtree([g for _,g in B]); bg=np.array([g for _,g in B],dtype=object)
# --- roads
WID=dict(motorway=11,trunk=10,primary=9.5,secondary=8.5,tertiary=7.5,residential=6,living_street=5,unclassified=6,service=4,pedestrian=5,cycleway=2.4,footway=2,path=1.6,track=2.6,steps=2.4,unknown=3.5)
CLS=list(WID)
def ranges(rules,key=None):
    out=[]
    for s in rules or []:
        b=s.get("between") or [0,1]; out.append((b[0],b[1],s["values"] if "values" in s else s["value"]))
    return out
segs=[];rails=[]
for r in load("segment"):
    flags=ranges(r["road_flags"]); rf=ranges(r["rail_flags"])
    fl=set(v for a,b,vs in flags+rf for v in vs)
    if fl&{"is_under_construction","is_abandoned","is_disused","is_indoor"}: continue
    if r["subtype"]=="water": continue
    g=geom(r["geometry"])
    if not g.intersects(box): continue
    L=g.length
    if L<0.3: continue
    c=np.array(g.coords)
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    n=max(1,int(np.ceil(L/6)))
    s=np.unique(np.r_[d,np.linspace(0,L,n+1)]); s=s[np.r_[True,np.diff(s)>0.05]]; s[-1]=L
    p=np.column_stack([np.interp(s,d,c[:,0]),np.interp(s,d,c[:,1])])
    f=s/L; br=np.zeros(len(s),bool); tu=np.zeros(len(s),bool)
    for a,b,vs in flags+rf:
        m=(f>=a-1e-6)&(f<=b+1e-6)
        if "is_bridge" in vs: br|=m
        if "is_tunnel" in vs: tu|=m
    for a,b,v in ranges(r["level_rules"]):
        m=(f>=a-1e-6)&(f<=b+1e-6)
        if v>0: br|=m
        elif v<0: tu|=m
    e=dict(p=p,s=s,br=br,tu=tu,name=(r["names"] or {}).get("primary") or "",cls=r["class"] or "unknown",sub=r["subclass"] or "")
    if r["subtype"]=="rail": rails.append(e); continue
    surf=[v for a,b,v in ranges(r["road_surface"])]; e["surf"]=surf[0] if surf else ""
    ow=0
    for ar in r["access_restrictions"] or []:
        w=ar.get("when") or {}
        if ar["access_type"]=="denied" and w.get("heading") and not w.get("mode") and not w.get("using"): ow=1 if w["heading"]=="backward" else -1
    e["ow"]=ow
    wr=ranges(r["width_rules"]); w=float(wr[0][2]) if wr else 0
    if not 1<w<30: w=WID.get(e["cls"],4)
    if ow and e["cls"] in("primary","secondary","tertiary","residential") and not wr: w-=1.3
    if e["sub"]=="link": w=5.5
    if e["sub"] in("parking_aisle","driveway"): w=min(w,3.6)
    e["w0"]=w; segs.append(e)
log("segs",len(segs),"rails",len(rails))
# street width limited by the houses on both sides
mid=[];own=[]
for i,e in enumerate(segs):
    q=e["p"][::2] if len(e["p"])>4 else e["p"]; mid.append(q); own+= [i]*len(q)
mid=np.vstack(mid); own=np.array(own)
pt=shapely.points(mid); q,ti=btree.query_nearest(pt,max_distance=16,all_matches=False)
dist=np.full(len(pt),16.0); dist[q]=shapely.distance(pt[q],bg[ti])
st=np.r_[0,np.flatnonzero(np.diff(own))+1,len(own)]
for a,b in zip(st[:-1],st[1:]):
    e=segs[own[a]]; dd=dist[a:b]; dd=dd[dd>0.3]; m=np.percentile(dd,35) if len(dd) else 1.5
    e["gap"]=float(m); e["w"]=float(np.clip(min(e["w0"],2*m-1.2),1.4 if e["cls"] in("steps","footway","path") else 2.4,40))
log("widths")
# --- terrain: ground from the surface model, by opening away the roofs
with rasterio.open("data/dem.tif") as d:
    lon0,lat0=X0/KX+LON0,LAT0-Z0/KY
    gx=(X0+np.arange(GW)*CELL)/KX+LON0; gz=LAT0-(Z0+np.arange(GH)*CELL)/KY
    A=d.read(1).astype(float); inv=~d.transform
    ci=(gx-d.transform.c)/d.transform.a-.5; ri=(gz-d.transform.f)/d.transform.e-.5
    c0,c1,r0,r1=int(ci.min())-8,int(ci.max())+9,int(ri.max())+9,int(ri.min())-8
    r0,r1=min(r0,r1),max(r0,r1); sub=A[r0:r1,c0:c1]
op=ndimage.grey_opening(ndimage.median_filter(sub,3),size=(4,5))
low=ndimage.gaussian_filter(op,1.1)
RR,CC=np.meshgrid(ri-r0,ci-c0,indexing="ij")
dem=ndimage.map_coordinates(low,[RR,CC],order=3,mode="nearest").astype(np.float32)
log("dem",dem.min(),dem.max(),sub.min(),sub.max())
from rasterio.features import rasterize
from rasterio.transform import Affine
AF=Affine(CELL,0,X0-CELL/2,0,CELL,Z0-CELL/2)
wm=rasterize([(big,1)],out_shape=(GH,GW),transform=AF).astype(bool)
_q=[]
for e in segs:                      # streets on quays and piers stand on ground, whatever the shoreline says
    m=~(e["br"]|e["tu"])
    if m.all() and e["cls"] not in("steps","path") and len(e["p"])>1: _q.append(shapely.LineString(e["p"]).buffer(e["w"]/2+4.5))
_q=[g for g in _q if g.intersects(big)]; print("quay streets",len(_q))
wm&=~rasterize([(g,1) for g in _q],out_shape=(GH,GW),transform=AF).astype(bool)
dland=ndimage.distance_transform_edt(~wm)*CELL; dwat=ndimage.distance_transform_edt(wm)*CELL
BANK=4.0
dem=np.where(wm,dem,np.maximum(dem,BANK))
def samp(a,x,z): return ndimage.map_coordinates(a,[(z-Z0)/CELL,(x-X0)/CELL],order=1,mode="nearest")
# --- heights along the network
key={};hx=[];hz=[];fixed=[]
nid=[]
def node(x,z):
    k=(round(x*4),round(z*4))
    if k not in key: key[k]=len(hx); hx.append(x); hz.append(z)
    return key[k]
allp=segs+rails
rowsI=[];rowsJ=[];rowsL=[];rowsW=[];free=[]
CLSW=dict(footway=.3,path=.3,steps=.05,service=.6,track=.4)
cnt={}
for e in allp:
    ids=np.array([node(*q) for q in e["p"]]); e["id"]=ids
    fr=e["br"]|e["tu"]
    fr2=fr.copy()                      # ends of a bridge stand on the ground
    fr2[0]=fr[0]; free+= [(i,f) for i,f in zip(ids,fr2)]
    rowsI.append(ids[:-1]);rowsJ.append(ids[1:]);rowsL.append(np.maximum(np.diff(e["s"]),.3))
    rowsW.append(np.full(len(ids)-1,CLSW.get(e["cls"],1.)*(1)))
n=len(hx);hx=np.array(hx);hz=np.array(hz)
wd=np.zeros(n);tot=np.zeros(n)
for i,f in free: tot[i]+=1; wd[i]+=0 if f else 1
wd=np.where(wd>0,.45,0.0)                        # any ground arm ties the node down
target=samp(dem,hx,hz)
I=np.concatenate(rowsI);J=np.concatenate(rowsJ);L=np.concatenate(rowsL);Wt=np.concatenate(rowsW)
def lap(w):
    M=sparse.coo_matrix((np.r_[w,w,-w,-w],(np.r_[I,J,I,J],np.r_[I,J,J,I])),shape=(n,n)).tocsr(); return M
h=target.copy()
for rep in range(3):                 # first guess for spans: a straight line between the ends
    for e in allp:
        fr=e["br"]|e["tu"]; ids=e["id"]
        if fr.any():
            g=~fr; g[0]=g[-1]=True; h[ids[fr]]=np.interp(e["s"][fr],e["s"][g],h[ids[g]])
w=Wt*10/L
# second-difference stiffness along each segment keeps bridges straight
ri_,ci_,vv=[],[],[];k=0
for e in allp:
    ids=e["id"]; s=e["s"]
    if len(ids)<3: continue
    a,b,c=ids[:-2],ids[1:-1],ids[2:]; l1=np.maximum(np.diff(s)[:-1],.5); l2=np.maximum(np.diff(s)[1:],.5)
    f=(e["br"]|e["tu"])[1:-1]; g=np.where(f,60.,26. if e["cls"] in("motorway","trunk","primary","secondary","tertiary") else 14.)*(0.05 if e["cls"]=="steps" else 1)
    m=len(a); r=np.arange(k,k+m); k+=m
    ri_+= [r,r,r]; ci_+= [a,b,c]; vv+= [g/l1,-g*(1/l1+1/l2),g/l2]
D=sparse.coo_matrix((np.concatenate(vv),(np.concatenate(ri_),np.concatenate(ci_))),shape=(k,n)).tocsr()
K=D.T@D
for it in range(4):
    M=lap(w*(1+0*w))*.35+K+sparse.diags(wd+1e-5)
    h,info=cg(M,(wd+1e-5)*target,x0=h,rtol=1e-6,maxiter=1500,M=sparse.diags(1/M.diagonal()))
    g=np.abs(h[I]-h[J])/L
    w=w*np.clip((g/.13)**1.5,1,6)     # stiffen what is too steep
    log("solve",it,info,"grade p50/95/99",np.percentile(g,[50,95,99]).round(3))
for e in allp: e["h"]=h[e["id"]]
# --- press the streets into the terrain
num=np.zeros((GH,GW));den=np.zeros((GH,GW)); best=np.full((GH,GW),1e9);bh=dem.astype(float).copy()
P=[];H=[];Wd=[];Pr=[]
PRI=dict(steps=.01,footway=.05,path=.05,track=.2,service=.35,cycleway=.15,pedestrian=.6,unknown=.05,motorway=1.5,trunk=1.5,primary=2,secondary=2,tertiary=1.5)
for e in segs:
    if e["cls"]=="steps": pass
    m=~(e["br"]|e["tu"])
    s=np.linspace(0,e["s"][-1],max(2,int(e["s"][-1]/2)+1)); mm=np.interp(s,e["s"],m.astype(float))>.99
    P.append(np.column_stack([np.interp(s,e["s"],e["p"][:,0]),np.interp(s,e["s"],e["p"][:,1])])[mm]); H.append(np.interp(s,e["s"],e["h"])[mm]); Wd.append(np.full(mm.sum(),e["w"]/2)); Pr.append(np.full(mm.sum(),PRI.get(e["cls"],1.)*(.3 if e["sub"] in("sidewalk","crosswalk","driveway","parking_aisle") else 1)))
P=np.vstack(P);H=np.concatenate(H);Wd=np.concatenate(Wd);Pr=np.concatenate(Pr)
from scipy.spatial import cKDTree
tr=cKDTree(P); gy,gxx=np.mgrid[0:GH,0:GW]; Q=np.column_stack([X0+gxx.ravel()*CELL,Z0+gy.ravel()*CELL])
dd,ii=tr.query(Q,k=16,distance_upper_bound=30,workers=-1)
ok=np.isfinite(dd); ii2=np.where(ok,ii,0); ed=np.maximum(dd-Wd[ii2],0)
ww=np.where(ok,1/(ed+.6)**3*np.where(dd<Wd[ii2]+3,1,.3)*Pr[ii2],0); sw=ww.sum(1)
rh=np.where(sw>0,(ww*np.where(ok,H[ii2],0)).sum(1)/np.maximum(sw,1e-12),0)
e0=np.where(ok,ed,1e9).min(1)
a=np.where(sw>0,np.clip(1-(e0-4)/16,0,1),0); a=a*a*(3-2*a)
base=ndimage.gaussian_filter(dem,1.5).ravel()
ter=(base*(1-a)+rh*a).reshape(GH,GW)
ter=np.where(wm,np.maximum(-6,-1.2-dwat*.25),np.where(dland<12,np.maximum(ter,BANK-.4),ter))
# sandy shore: open beaches slope into the sea
pickle.dump(dict(segs=segs,rails=rails,B=B,big=big,ponds=ponds,ter=ter.astype(np.float32),wm=wm),open("data/ground.pkl","wb"))
log("terrain",ter.min(),ter.max())
for nm in ("Ponte Luiz I (tabuleiro superior)","Ponte Luiz I (tabuleiro inferior)","Rua das Flores","Rua Mouzinho da Silveira","Avenida dos Aliados","Rua dos Clérigos","Cais da Ribeira","Ponte da Arrábida"):
    x=[e for e in segs if e["name"]==nm]
    if x: hh=np.concatenate([e["h"] for e in x]); print(nm,len(x),hh.min().round(1),hh.max().round(1),"w",round(x[0]["w"],1))
