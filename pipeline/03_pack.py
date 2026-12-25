"""Write the files the game loads: terrain, network, buildings, ground masks, props."""
import pickle, sys, os, re, numpy as np, pyarrow.parquet as pq, shapely, time, zlib
from shapely import STRtree
from scipy import ndimage
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw
from common import *
OUT="game/world"; os.makedirs(OUT,exist_ok=True)
t0=time.time()
def log(*a): print(round(time.time()-t0),*a,flush=True)
G=pickle.load(open("data/ground.pkl","rb")); segs,rails,B,big,ponds,ter=[G[k] for k in("segs","rails","B","big","ponds","ter")]
def samp(x,z): return ndimage.map_coordinates(ter,[(np.asarray(z)-Z0)/CELL,(np.asarray(x)-X0)/CELL],order=1,mode="nearest")
def geom(b):
    g=shapely.from_wkb(b); return shapely.transform(g,lambda c: np.column_stack(proj(c[:,0],c[:,1])))
def load(t,cols=None): return pq.read_table(f"data/{t}.parquet",columns=cols).to_pylist()
only=set(sys.argv[1:])
KNOWN={"buildings":{},"slabs":[],"lawns":[],"hedges":[],"trees":[],"parked":[]}
import glob
for f in sorted(glob.glob("pipeline/known*.json")):
    d=json.load(open(f)); KNOWN["buildings"].update(d.get("buildings",{})); [KNOWN[k].extend(d.get(k,[])) for k in KNOWN if k!="buildings"]
def want(k): return not only or k in only
CLS=["motorway","trunk","primary","secondary","tertiary","residential","living_street","unclassified","service","pedestrian","cycleway","footway","path","track","steps","unknown"]
box=shapely.box(X0,Z0,X0+NX*T,Z0+NZ*T)
if want("terrain"):
    q=np.round((ter+10)*100).clip(0,65535).astype(np.int32)           # centimetres, delta coded
    d=np.diff(q,axis=1,prepend=0).astype(np.int16)
    pack(f"{OUT}/terrain.bin",dict(x0=X0,z0=Z0,cell=CELL,w=GW,h=GH,scale=.01,offset=-10),dict(lo=(d.view(np.uint16)&255).astype(np.uint8),hi=(d.view(np.uint16)>>8).astype(np.uint8)))
if want("net"):
    names=[""];ni={"":0}
    def nm(s):
        if s not in ni: ni[s]=len(names); names.append(s)
        return ni[s]
    pts=[];hs=[];off=[0];cl=[];fl=[];wd=[];na=[];lv=[]
    for e in segs:
        # drop points that say nothing (straight, same height), keep bridges dense
        p=e["p"];h=e["h"];fr=e["br"]|e["tu"]; keep=[0]
        for i in range(1,len(p)-1):
            a=keep[-1]; L=e["s"][i+1]-e["s"][a]
            if L>40: keep.append(i);continue
            f=(e["s"][a+1:i+1]-e["s"][a])/L
            dev=np.abs(p[a]+(p[i+1]-p[a])*f[:,None]-p[a+1:i+1]).max(); dh=np.abs(h[a]+(h[i+1]-h[a])*f-h[a+1:i+1]).max()
            if dev>.12 or dh>.12 or fr[i]!=fr[a]or fr[i+1]!=fr[i]: keep.append(i)
        keep.append(len(p)-1); p=p[keep]
        pts.append(np.round((p-[X0,Z0])*5)); hs.append(np.round((h[keep]+10)*100)); off.append(off[-1]+len(keep))
        lv.append(e["br"][keep]*1+e["tu"][keep]*2)
        cob=e["surf"]=="paving_stones" or (e["cls"] in("living_street","pedestrian","steps"))
        cl.append(CLS.index(e["cls"])); wd.append(round(e["w"]*10)); na.append(nm(e["name"]))
        fl.append((1 if e["ow"]==1 else 0)|(2 if e["ow"]==-1 else 0)|(4 if cob else 0)|(8 if e["sub"]=="crosswalk" else 0)|(16 if e["sub"]=="sidewalk" else 0)|(32 if e["sub"]=="parking_aisle" else 0)|(64 if e["sub"]=="driveway" else 0)|(128 if e["sub"]=="link" else 0))
    P=np.vstack(pts).astype(np.int32)
    pack(f"{OUT}/net.bin",dict(x0=X0,z0=Z0,scale=.2,names=names,classes=CLS),dict(x=P[:,0].clip(0,65535).astype(np.uint16),z=P[:,1].clip(0,65535).astype(np.uint16),h=np.concatenate(hs).clip(0,65535).astype(np.uint16),lv=np.concatenate(lv).astype(np.uint8),off=np.array(off,np.uint32),cls=np.array(cl,np.uint8),fl=np.array(fl,np.uint8),w=np.array(wd,np.uint16),name=np.array(na,np.uint16)))
    rp=[];rh=[];ro=[0];rc=[];rl=[]
    for e in rails:
        rp.append(e["p"]);rh.append(e["h"]);ro.append(ro[-1]+len(e["p"]));rc.append({"tram":1,"light_rail":2,"standard_gauge":3,"funicular":4}.get(e["cls"],0));rl.append(e["br"]*1+e["tu"]*2)
    pack(f"{OUT}/rails.bin",dict(classes=["other","tram","light_rail","train","funicular"],names=[e["name"] for e in rails]),dict(p=np.vstack(rp).astype(np.float32),h=np.concatenate(rh).astype(np.float32),lv=np.concatenate(rl).astype(np.uint8),off=np.array(ro,np.uint32),cls=np.array(rc,np.uint8)))
if want("buildings"):
    parts={}
    for r in load("building_part"):
        if r["is_underground"]: continue
        parts.setdefault(r["building_id"],[]).append((r,geom(r["geometry"])))
    B=[b for b in B if not KNOWN["buildings"].get(b[0]["id"],{}).get("gone")]   # outlines that cover a better one
    cen=np.array([g.centroid.coords[0] if not g.is_empty else (0,0) for _,g in B])
    # Facts about single buildings that the map lacks, by hand: pipeline/known*.json, {"buildings":{map id:{"floors","height","wall","facade_color","roof","roof_color"}},"slabs":[[x,z],..rings],"lawns":[rings]}
    # Heights measured by machine from the air come out low here: this table turns them into storeys, from the 1,856 houses that have both.
    ML=([0,4,5.2,6.3,8.7,10.3,13.5,15.9,18.2,20,25,40],[1,1,2,3,4,5,6,7,8,9,13,20])
    def storeys(r):
        if r["num_floors"]: return r["num_floors"]
        if not r["height"]: return np.nan
        return round(float(np.interp(r["height"],*ML))) if any(q["dataset"].startswith("Microsoft") for q in r["sources"] or []) else r["height"]/3.2
    for r,_ in B:
        k=KNOWN["buildings"].get(r["id"])
        if k: r["has_parts"]=False; r["num_floors"]=k.get("floors") or r["num_floors"]; r["height"]=k.get("height") or (k["floors"]*3+.8 if k.get("floors") else r["height"]); r["wall"]=k.get("wall"); r["facade_color"]=k.get("facade_color") or r["facade_color"]; r["roof_shape"]=k.get("roof") or r["roof_shape"]; r["roof_color"]=k.get("roof_color") or r["roof_color"]
    fl=np.array([storeys(r) for r,_ in B],float); fl[(fl<1)|(fl>40)]=np.nan
    from scipy.spatial import cKDTree
    # the rest is guessed from the five nearest buildings of like size whose storeys people counted (tested on 1,200 known ones: finds 60 % of the tall ones, plain neighbours only 24 %)
    ar=np.maximum(np.array([g.area for _,g in B]),1); X=np.column_stack([cen,150*np.log(ar)])
    kn=np.flatnonzero(np.isfinite(fl)&np.array([bool(r["num_floors"]) for r,_ in B])); dd,ii=cKDTree(X[kn]).query(X,k=5)
    est=np.median(fl[kn][ii],axis=1); est=np.where(dd[:,2]>500,2,est)
    # A second opinion where there is one (01b_heights.py): when the two differ by more than a storey, the truth is usually in between.
    more=np.zeros(len(B),bool)
    if os.path.exists("data/heights.npz"):
        z=np.load("data/heights.npz"); at=dict(zip(z["id"],z["height"])); e=np.array([at.get(r["id"],np.nan) for r,_ in B],float)/3.1; more=np.isfinite(e)
        est=np.where(more&(abs(e-est)>=1.2),(e+est)/2,est)
    rng=np.random.default_rng(7)
    hexc=lambda s: [int(s[i:i+2],16) for i in(1,3,5)] if s and re.fullmatch("#[0-9A-Fa-f]{6}",s) else None
    KIND=dict(church=1,chapel=1,cathedral=1,monastery=1,industrial=2,warehouse=2,garage=3,garages=3,shed=3,hut=3,carport=4,roof=4,service=3,greenhouse=3,house=5,detached=5,semidetached_house=5,terrace=5,apartments=6,residential=6,office=7,commercial=7,retail=7,hotel=7,school=8,university=8,hospital=8,public=8,stadium=9,grandstand=9)
    ROOF=dict(flat=1,hipped=2,gabled=3,pyramidal=4,dome=5,skillion=6,round=7,onion=5,mansard=2,half_hipped=2,gambrel=3)
    tiles={};named=[]
    ways=[shapely.LineString(e["p"]) for e in segs if e["cls"] not in("motorway","steps") and not e["tu"].any() and not e["br"].any()]; wt=STRtree(ways)
    def doors(ring):
        # where a street runs through a house, cut the wall so the arch is no wider than it must be
        n=len(ring);P=shapely.Polygon(ring);hit=[ways[k] for k in wt.query(P,predicate="intersects")]
        op=[]
        if not hit: return ring,np.zeros(n,np.uint8)
        out=[]
        for i in range(n):
            a,b=ring[i],ring[(i+1)%n];L=np.hypot(*(b-a));e=shapely.LineString([a,b]);cuts=[]
            for w in hit:
                x=e.intersection(w)
                for q in (x.geoms if hasattr(x,"geoms") else [x]):
                    if not q.is_empty and q.geom_type=="Point": cuts.append(np.hypot(q.x-a[0],q.y-a[1]))
            out.append(a)
            if not cuts: op.append(0);continue
            lo=max(0,min(cuts)-1.7);hi=min(L,max(cuts)+1.7)
            if lo>.4: op.append(0);out.append(a+(b-a)*lo/L)
            op.append(1)
            if hi<L-.4: out.append(a+(b-a)*hi/L);op.append(0)
        return np.array(out),np.array(op,np.uint8)
    def add(r,g,i,h0,hid,isp):
        if g.is_empty: return
        for q in (g.geoms if hasattr(g,"geoms") else [g]):
            if q.geom_type!="Polygon": continue
            a=q.area
            if a<6: continue
            q=shapely.orient_polygons(q.simplify(.25))
            if q.is_empty or q.geom_type!="Polygon": continue
            c=q.centroid
            if not box.contains(c): continue
            ext=np.array(q.exterior.coords)[:-1]
            if len(ext)<3 or len(ext)>250: ext=np.array(q.simplify(1).exterior.coords)[:-1]
            holes=[np.array(x.coords)[:-1] for x in q.interiors if shapely.Polygon(x).area>12][:20]
            dd=[doors(q) for q in [ext]+holes]; ext=dd[0][0]; holes=[q[0] for q in dd[1:]]; ops=np.concatenate([q[1] for q in dd])
            base=float(samp(ext[:,0],ext[:,1]).min()); top=float(samp(ext[:,0],ext[:,1]).max())
            kd=KIND.get(r.get("class") or "",0)
            f=fl[i] if not isp else (r["num_floors"] or np.nan)
            hh=r["height"]
            if hh and not isp and np.isfinite(f) and not r.get("wall"): hh=max(hh,f*3.05+.4)
            if not hh:
                n=f if np.isfinite(f) else est[i]
                if not np.isfinite(f):
                    if a<28: n=1
                    elif kd==5: n=min(n,3)
                    elif kd==2: n=2
                    elif kd==1: n=3
                    j=rng.choice([-1,0,0,0,1]); n=max(1,round(n+(0 if more[i] else j))) if a>=28 else 1
                hh=n*3.15+.5
            if not np.isfinite(f): f=max(1,round((hh-.5)/3.2))
            kd={"brick":10,"white":11,"concrete":12}.get(r.get("wall"),kd)
            rs=ROOF.get(r["roof_shape"] or "",0)
            if rs==0: rs=2 if (hh<(24 if a<250 else 17) and a<900 and kd not in(2,3,4,10,11,12)) else 1
            mh=r["min_height"] or 0
            tx=int((c.x-X0)//T);tz=int((c.y-Z0)//T)
            tiles.setdefault((tx,tz),[]).append((ext,holes,base,top,float(hh),float(mh),int(min(f,60)),rs,kd,hexc(r["facade_color"]),hexc(r["roof_color"]),hid,ops))
            return
    for i,(r,g) in enumerate(B):
        nmz=(r["names"] or {}).get("primary")
        hid=0
        if nmz:
            named.append([nmz,round(float(cen[i][0]),1),round(float(cen[i][1]),1),r["id"]]); hid=len(named) if not nmz.startswith(("Muro","Ateliers")) else 0
        pp=parts.get(r["id"])
        if r["has_parts"] and pp and sum(g2.area for _,g2 in pp)>.7*g.area:
            for r2,g2 in pp: add(r2,g2,i,0,hid,True)
        else: add(r,g,i,0,hid,False)
    # what each wall looks at: 0 a neighbour's wall, 1 a yard, 2 a street
    M=[];
    for k,L in sorted(tiles.items()):
        for a in L:
            for q in [a[0]]+a[1]:
                d=np.roll(q,-1,0)-q; n=np.column_stack([d[:,1],-d[:,0]])/np.maximum(np.hypot(d[:,0],d[:,1]),1e-6)[:,None]
                M.append(np.column_stack([(q+np.roll(q,-1,0))/2,n]))
    M=np.vstack(M); bt=STRtree([g for _,g in B]); pv=lambda o: shapely.points(M[:,:2]+M[:,2:]*o)
    ef=np.ones(len(M),np.uint8); st=STRtree([shapely.LineString(e["p"]) for e in segs if e["cls"] not in("motorway","unknown") and e["sub"] not in("parking_aisle","driveway")])
    hit=np.zeros(len(M),bool)
    for o in(5,11):
        rays=shapely.linestrings(np.stack([M[:,:2]+M[:,2:]*(o-5.),M[:,:2]+M[:,2:]*o],1)); blocked=np.zeros(len(M),bool); a,_=bt.query(shapely.linestrings(np.stack([M[:,:2]+M[:,2:]*.7,M[:,:2]+M[:,2:]*(o*.8)],1)),predicate="intersects"); blocked[a]=True
        a,_=st.query(rays,predicate="dwithin",distance=1.5); h2=np.zeros(len(M),bool); h2[a]=True; hit|=h2&~blocked
    ef[hit]=2; a,_=bt.query(pv(.45),predicate="within"); ef[a]=0; log("walls",np.bincount(ef)); ek=0
    tot=0
    for (tx,tz),L in sorted(tiles.items()):
        v=[];ring=[];nr=[];A=[];O=[]
        for ext,holes,base,top,hh,mh,f,rs,kd,fc,rc,hid,ops in L:
            rr=[ext]+holes; nr.append(len(rr))
            for q in rr: v.append(q);ring.append(len(q))
            A.append((base,top,hh,mh,f,rs,kd,fc,rc,hid)); O.append(ops)
        V=np.round((np.vstack(v)-[X0+tx*T-500,Z0+tz*T-500])*20).clip(0,65535).astype(np.uint16)   # 5 cm steps, 500 m margin -> up to 3276 m
        c=lambda k:np.array([ (a[k][0]<<16|a[k][1]<<8|a[k][2]) if a[k] else 0xFFFFFFFF for a in A],np.uint32)
        pack(f"{OUT}/b_{tx}_{tz}.bin",dict(tx=tx,tz=tz,x=X0+tx*T-500,z=Z0+tz*T-500,scale=.05),dict(vx=V[:,0],vz=V[:,1],ef=ef[ek:ek+len(V)],op=np.concatenate(O),ring=np.array(ring,np.uint8 if max(ring)<256 else np.uint16),nr=np.array(nr,np.uint8),base=np.array([a[0] for a in A],np.float32).round(2),top=np.array([a[1] for a in A],np.float32).round(2),hh=np.array([a[2] for a in A],np.float32).round(2),mh=np.array([a[3] for a in A],np.float32).round(2),floors=np.array([a[4] for a in A],np.uint8),roof=np.array([a[5] for a in A],np.uint8),kind=np.array([a[6] for a in A],np.uint8),fcol=c(7),rcol=c(8),hid=np.array([a[9] for a in A],np.uint16)))
        tot+=len(L); ek+=len(V)
    json.dump(dict(tiles=[list(k) for k in sorted(tiles)],named=named,parked=KNOWN["parked"],mown=KNOWN["lawns"]),open(f"{OUT}/buildings.json","w"),ensure_ascii=False,separators=(",",":")); log("buildings",tot)
if want("props") or want("masks") or want("kerbs"):
    LU=load("land_use",["class","subtype","geometry"]); LA=load("land",["class","geometry","source_tags","names"])
if want("props"):
    from collections import defaultdict
    TY=["tree","palm","conifer","lamp","bench","bollard","bus_stop","waste_basket","recycling","fire_hydrant","traffic_signals","fountain","drinking_water","bicycle_parking","bicycle_rental","post_box","artwork","viewpoint","shrub","power_pole","motorcycle_parking","drinking"]
    out=defaultdict(list)
    for r in LA:
        g=r["geometry"]
        if r["class"]=="tree":
            p=geom(g).centroid; t=dict(r["source_tags"] or []); s=" ".join(t.values()).lower()
            k="palm" if "palm" in s or "phoenix" in s or "washingtonia" in s else "conifer" if ("needle" in s or "pinus" in s or "araucaria" in s or "cedrus" in s) else "tree"; out[k].append((p.x,p.y))
        elif r["class"]=="tree_row":
            l=geom(g)
            if l.geom_type=="LineString":
                for s in np.arange(2,l.length,7): p=l.interpolate(s); out["tree"].append((p.x,p.y))
        elif r["class"]=="shrub": p=geom(g).centroid; out["shrub"].append((p.x,p.y))
    rng=np.random.default_rng(3)
    btree=STRtree([g for _,g in B]); roadt=STRtree([shapely.LineString(e["p"]) for e in segs]); rw=np.array([e["w"]/2 for e in segs])
    def scatter(g,dens,kinds):
        n=rng.poisson(g.area*dens)
        if n==0: return
        a,b,c,d=g.bounds; xy=np.column_stack([rng.uniform(a,c,n*4),rng.uniform(b,d,n*4)]); P=shapely.points(xy)
        shapely.prepare(g); m=shapely.contains(g,P)&shapely.dwithin(P,box,0); xy=xy[m][:n]
        for q in xy: out[kinds[rng.integers(len(kinds))]].append(tuple(q))
    for r in LA:
        if r["class"] in("wood","forest"):
            g=geom(r["geometry"])
            if g.area>50: scatter(g,1/70,["tree","tree","tree","conifer"])
        elif r["class"]=="scrub":
            g=geom(r["geometry"])
            if g.area>50: scatter(g,1/60,["shrub","shrub","tree"])
    for r in LU:
        if r["class"] in("park","garden","cemetery"):
            g=geom(r["geometry"])
            if g.area>250: scatter(g,1/260,["tree","tree","shrub"])
    for r in load("infrastructure",["class","geometry"]):
        k={"street_lamp":"lamp"}.get(r["class"],r["class"])
        if k in TY: p=geom(r["geometry"]).centroid; out[k].append((p.x,p.y))
    out["tree"]+=[tuple(p) for p in KNOWN["trees"]]
    arr={}
    for i,k in enumerate(TY):
        if not out[k]: continue
        xy=np.array(out[k]); P=shapely.points(xy); m=shapely.contains(box,P)
        if k in("tree","palm","conifer","shrub","lamp","bench"):
            a,b=btree.query(P,predicate="within"); m[a]=False
            a,b=roadt.query(P,predicate="dwithin",distance=.6) if False else (np.array([],int),0)
            q,ti=roadt.query_nearest(P,max_distance=6,all_matches=False); dist=shapely.distance(P[q],roadt.geometries[ti]); m[q[dist<rw[ti]+.35]]=False
            shapely.prepare(big); m&=~shapely.contains(big,P)
        xy=xy[m]
        if k in("tree","palm","conifer","shrub"):          # not on top of one another
            kk=np.round(xy/2.5).astype(int); _,u=np.unique(kk,axis=0,return_index=True); xy=xy[np.sort(u)]
        arr[k]=np.round((xy-[X0,Z0])*5).clip(0,65535).astype(np.uint16).ravel()
    pack(f"{OUT}/props.bin",dict(x0=X0,z0=Z0,scale=.2,types=TY),arr); log({k:len(v)//2 for k,v in arr.items()})
    # trades: only what kind of shop, never whose
    sh=[]
    q=load("place",["basic_category","geometry","confidence"]); cats=Counter()
    MAP=[("cafe","cafe|coffee|tea"),("bakery","bakery|patisserie|dessert|cake"),("restaurant","restaurant|pizz|food|diner|burger|sushi|steak"),("bar","bar|pub|wine|brew|lounge|club"),("market","grocery|supermarket|market|convenience|butcher|fruit|fish"),("pharmacy","pharmacy|drug"),("hair","hair|beauty|barber|spa|nail"),("clothes","cloth|fashion|shoe|boutique|jewel|accessor"),("books","book|stationery|library"),("hotel","hotel|hostel|accommodation|guest|bed_and|apartment"),("bank","bank|insurance|financ|atm"),("shop","shop|store|retail|gift|florist|hardware|furniture|electronics|optic|toy")]
    for r in q:
        c=(r["basic_category"] or "").lower()
        for i,(k,pt) in enumerate(MAP):
            if re.search(pt,c):
                p=geom(r["geometry"]); 
                if box.contains(p): sh.append((p.x,p.y,i)); cats[k]+=1
                break
    a=np.array(sh); pack(f"{OUT}/shops.bin",dict(x0=X0,z0=Z0,scale=.2,trades=[k for k,_ in MAP]),dict(p=np.round((a[:,:2]-[X0,Z0])*5).astype(np.uint16).ravel(),t=a[:,2].astype(np.uint8))); log(cats)
    # walls
    wv=[];wo=[0];wk=[]
    rl=roadt
    for r in load("infrastructure",["class","geometry","height"]):
        if r["class"] in("wall","retaining_wall","city_wall","fence","hedge","guard_rail"):
            g=geom(r["geometry"])
            if g.geom_type=="Polygon": g=shapely.LineString(g.exterior.coords)
            if g.geom_type!="LineString" or g.length<1.5: continue
            hit=rl.query(g.buffer(.2),predicate="intersects")
            for i in hit:                                   # leave the streets open
                if segs[i]["tu"].any() or segs[i]["br"].any(): continue
                g=g.difference(rl.geometries[i].buffer(max(segs[i]["w"]/2+.3,1.3)))
            for q2 in (g.geoms if hasattr(g,"geoms") else [g]):
                if q2.is_empty or q2.length<1.5 or not box.contains(q2): continue
                c=np.array(q2.simplify(.15).coords); wv.append(c); wo.append(wo[-1]+len(c)); wk.append(["wall","retaining_wall","city_wall","fence","hedge","guard_rail"].index(r["class"]))
    for q in KNOWN["hedges"]: wv.append(np.array(q,float)); wo.append(wo[-1]+len(q)); wk.append(4)
    V=np.round((np.vstack(wv)-[X0,Z0])*5).clip(0,65535).astype(np.uint16)
    pack(f"{OUT}/walls.bin",dict(x0=X0,z0=Z0,scale=.2,kinds=["wall","retaining_wall","city_wall","fence","hedge","guard_rail"]),dict(p=V.ravel(),off=np.array(wo,np.uint32),k=np.array(wk,np.uint8))); log("walls",len(wk))
if want("masks") or want("kerbs"):
    bt=STRtree([g for _,g in B]); allb=np.array([g for _,g in B],dtype=object)
    road=[];cob=[];ped=[];bike=[]
    for e in segs:
        m=~(e["br"]|e["tu"]); p=e["p"]
        if m.sum()<2: continue
        idx=np.flatnonzero(m); runs=np.split(idx,np.flatnonzero(np.diff(idx)>1)+1)
        for rr in runs:
            if len(rr)<2: continue
            g=shapely.LineString(p[rr]).buffer(e["w"]/2,quad_segs=5)
            c=e["cls"]; cobble=e["surf"]=="paving_stones" or c=="living_street"
            if c in("pedestrian","footway","path","steps","unknown"): ped.append(g)
            elif c=="cycleway": bike.append(g)
            elif c=="track": ped.append(g)
            else:
                road.append((g,e)); 
                if cobble: cob.append(g)
    green=[];sand=[]
    for r in LU:
        if r["class"] in("garden","grass","meadow","park","flowerbed","cemetery","farmland","allotments","recreation_ground","village_green","pitch","golf_course"): 
            g=geom(r["geometry"]); 
            if g.geom_type.endswith("Polygon"): green.append(g)
        elif r["class"] in("pedestrian","plaza"):
            g=geom(r["geometry"])
            if g.geom_type.endswith("Polygon"): ped.append(g)
    for r in LA:
        if r["class"] in("scrub","grassland","forest","wood","heath","grass"):
            g=geom(r["geometry"]); 
            if g.geom_type.endswith("Polygon"): green.append(g)
        elif r["class"] in("beach","sand","shingle","bare_rock"):
            g=geom(r["geometry"]); 
            if g.geom_type.endswith("Polygon"): sand.append(g)
    # squares laid with slabs from wall to wall: the streets in them are floor, not carriageway
    for q in KNOWN["slabs"]:
        q=shapely.Polygon(q); road=[(d,e) for g,e in road if not (d:=g.difference(q)).is_empty]; cob=[d for g in cob if not (d:=g.difference(q)).is_empty]; ped.append(q)
    for q in KNOWN["lawns"]:
        q=shapely.Polygon(q); green.append(q); ped=[d for g in ped if not (d:=g.difference(q)).is_empty]
    log("layers",len(road),len(cob),len(ped),len(green),len(sand))
    trees={k:(STRtree(v),np.array(v,dtype=object)) for k,v in dict(road=[g for g,_ in road],cob=cob,ped=ped,bike=bike,green=green,sand=sand).items()}
    ww=shapely.STRtree
    def ras(geoms,x,z,res,n,sc):
        im=Image.new("L",(n*sc,n*sc)); d=ImageDraw.Draw(im); f=lambda c:[((a-x)*sc/res,(b-z)*sc/res) for a,b in c]
        for g in geoms:
            for q in (g.geoms if hasattr(g,"geoms") else [g]):
                if q.geom_type!="Polygon" or q.is_empty: continue
                d.polygon(f(np.array(q.exterior.coords)[:,:2]),fill=255)
                for h in q.interiors: d.polygon(f(np.array(h.coords)[:,:2]),fill=0)
        return np.asarray(im)>127
    def sdf(m,sc,rng_):
        d=ndimage.distance_transform_edt(m)-ndimage.distance_transform_edt(~m); d=d-np.sign(d)*.5
        n=m.shape[0]//sc; d=d.reshape(n,sc,n,sc).mean((1,3))/sc
        d=np.round(d*(127/rng_)); d=np.where(abs(d)>16,np.round(d/10)*10,d)       # exact within .75 m of an edge, coarse further off: a quarter less to download
        return (128+d).clip(0,255).astype(np.uint8)
    # one picture a tile, 1 m a texel, two halves: [road, paved, green] over [cobbles, cycleway, sand]
    def tile(k):
        tx,tz=k; x=X0+tx*T-1; z=Z0+tz*T-1; n=1002; sc=3; bx=shapely.box(x-6,z-6,x+n+6,z+n+6)
        o=[]
        # the map leaves the ground between pavement and house blank: a paved forecourt at blocks of flats and in the old town, a strip of short grass at houses further out
        M=20; big_=shapely.box(x-M-8,z-M-8,x+n+M+8,z+n+M+8); t,a=trees["road"]; gap=ndimage.distance_transform_edt(~ras(a[t.query(big_)],x-M,z-M,1,n+2*M,1)); near=gap<15
        q=allb[bt.query(big_)]; ar=shapely.area(q); c=shapely.centroid(q); town=np.minimum(np.hypot(shapely.get_x(c)+150,shapely.get_y(c)+50),np.hypot(shapely.get_x(c)+300,shapely.get_y(c)-900)+500)<2600 if len(q) else np.zeros(0,bool); block=town|(ar>260)|(np.hypot(shapely.get_x(c)+5100,shapely.get_y(c)+380)<560)
        by=lambda g,d:ndimage.distance_transform_edt(~ras(g,x-M,z-M,1,n+2*M,1))<d if len(g) else np.zeros_like(near)
        court=near&by(q[block],10); yard=near&by(q[~block],8)&~court; court|=yard&(gap<3.2); yard&=~court
        fill={"ped":court,"green":yard}; have={}
        for nm_ in("road","ped","green","cob","bike","sand"):
            t,a=trees[nm_]; have[nm_]=ras(a[t.query(bx)],x,z,1,n,sc)
        free=~(have["road"]|have["ped"]|have["green"]|have["bike"]|have["sand"])
        for nm_ in("road","ped","green","cob","bike","sand"):
            m=have[nm_]
            if nm_ in fill: m=m|(free&np.repeat(np.repeat(fill[nm_][M:-M,M:-M],sc,0),sc,1))
            o.append(sdf(m,sc,6))
        im=np.zeros((2*n,n,3),np.uint8); im[:n]=np.dstack(o[:3]); im[n:]=np.dstack(o[3:])
        if (im>1).any()==False: return 0
        Image.fromarray(im).save(f"{OUT}/m_{tx}_{tz}.webp",lossless=True,quality=80,method=5); return os.path.getsize(f"{OUT}/m_{tx}_{tz}.webp")
    if want("masks"):
        ks=[(a,b) for a in range(NX) for b in range(NZ)]
        import multiprocessing as mp
        with ProcessPoolExecutor(4,mp_context=mp.get_context("fork")) as ex: s=list(ex.map(tile,ks))
        log("masks",sum(s)//1024,"KB")
    if want("kerbs"):
        U=shapely.unary_union([g for g,e in road if e["cls"]!="motorway" and e["sub"] not in("parking_aisle","driveway")])
        U=U.buffer(.4).buffer(-.4).simplify(.12)
        kv=[];kw=[];ko=[0]
        lines=[]
        for q in U.geoms:
            for i,rg in enumerate([q.exterior,*q.interiors]):
                if shapely.Polygon(rg).area<4: continue
                lines.append((np.array(shapely.segmentize(rg if rg.is_ccw!=(i>0) else rg.reverse(),6).coords),i>0))
        allp=np.vstack([l for l,_ in lines]); P=shapely.points(allp); dd=np.full(len(P),4.0)
        q,ti=bt.query_nearest(P,max_distance=4,all_matches=False); dd[q]=shapely.distance(P[q],allb[ti])
        # room to the next street, so pavements never lie on the asphalt across an island
        k=0
        for l,_ in lines:
            d=dd[k:k+len(l)]; k+=len(l)
            d=np.where(d>3.5,2.2,np.minimum(d,3.0)); d=np.minimum(d,np.minimum(np.roll(d,1),np.roll(d,-1))+.8)
            kv.append(l); kw.append(np.round(d*20)); ko.append(ko[-1]+len(l))
        V=np.round((np.vstack(kv)-[X0,Z0])*5).clip(0,65535).astype(np.uint16)
        # split by tile on the client; order outward = left of travel in x,z(south) sense is resolved there with ccw flag 1
        pack(f"{OUT}/kerbs.bin",dict(x0=X0,z0=Z0,scale=.2),dict(p=V.ravel(),w=np.concatenate(kw).clip(0,255).astype(np.uint8),off=np.array(ko,np.uint32))); log("kerbs",len(lines),len(V))
if want("over"):
    im=np.zeros((2*NZ*250,NX*250,3),np.uint8)
    for a in range(NX):
        for b in range(NZ):
            f=f"{OUT}/m_{a}_{b}.webp"
            if os.path.exists(f):
                t=np.asarray(Image.open(f)).astype(float)
                for h in(0,1): im[h*NZ*250+b*250:h*NZ*250+b*250+250,a*250:a*250+250]=t[h*1002+1:h*1002+1001,1:1001].reshape(250,4,250,4,3).mean((1,3))
    Image.fromarray(im).save(f"{OUT}/over.webp",quality=88,method=5); log("over",os.path.getsize(f"{OUT}/over.webp")//1024)
if want("water"):
    import mapbox_earcut as ec
    vs=[];ts=[];n=0
    W2=shapely.box(X0-200,Z0-200,X0+NX*T+200,Z0+NZ*T+200)
    sh=[]
    for q in big.geoms if hasattr(big,"geoms") else [big]:
        for rg in [q.exterior,*q.interiors]:
            l=shapely.LineString(rg.coords).intersection(box.buffer(-3))
            for s in (l.geoms if hasattr(l,"geoms") else [l]):
                if s.geom_type=="LineString" and s.length>8: sh.append(np.array(shapely.segmentize(s.simplify(.3),12).coords))
    pv=[];pr=[]
    for g in ponds:
        for q in (g.geoms if hasattr(g,"geoms") else [g]):
            if q.geom_type=="Polygon" and q.area>20 and box.contains(q): pv.append(np.array(q.simplify(.3).exterior.coords)[:-1])
    pack(f"{OUT}/shore.bin",dict(),dict(p=np.vstack(sh).astype(np.float32).ravel(),off=np.cumsum([0]+[len(s) for s in sh]).astype(np.uint32),pp=np.vstack(pv).astype(np.float32).ravel(),poff=np.cumsum([0]+[len(s) for s in pv]).astype(np.uint32))); log("shore",len(sh),len(pv))
