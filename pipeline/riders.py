"""The three riders, one for each bike: the body of one Rocketbox person (MIT) with the head of another, new colours, made small for the browser.
python3 pipeline/riders.py <rocketbox>/Assets game/assets/riders [kind ...]
Needs bpy, numpy, scipy, Pillow. Uses the mesh step of people.py. Work files go to data/riders. Read by hire() in game/js/mods/people.js."""
import sys,os,glob,json,zlib,base64
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ND
R,OUT=os.path.abspath(sys.argv[1]),os.path.abspath(sys.argv[2]); WANT=sys.argv[3:]; HERE=os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT,exist_ok=True)
sys.argv=[sys.argv[0],R,OUT,"none"]; sys.path.insert(0,HERE); import people as P
P.W=W=os.path.join(HERE,"../data/riders"); os.makedirs(W,exist_ok=True); P.TRI=[(11000,"a")]
BROWN,BLUE=(.30,.15,.06),(.27,.38,.52)
# body, head, woman, height in metres, colour of the eyes, of the gloves (the same as in bikes.js)
WHO={"classic":("Professions/Business_Male_02","Professions/Business_Male_06",0,1.82,BROWN,(.075,.07,.07)),
     "flower":("Professions/Business_Female_04","Adults/Female_Adult_08",1,1.76,BROWN,(.075,.07,.07)),
     "offroad":("Adults/Male_Adult_12","Adults/Male_Adult_06",0,1.90,BLUE,(.36,.21,.12))}
BOOTS="Professions/Construction_Male_03"; SHIFT=(.02,-.09)   # boots for the off road rider, moved to where the old shoes were in the picture
lum=lambda c:c[...,:3]@np.array([.2126,.7152,.0722])
# ---- the fingers of somebody standing, as people.py does it
def hands():
    for s in "fm":
        if os.path.exists(f"{W}/hand_{s}.npy"): continue
        bpy,a=load(f"{R}/Animations/all_animations_max_motextr_static/{s}_idle_neutral_01.max.fbx"); sc=bpy.context.scene; sc.frame_set(int(a.animation_data.action.frame_range[0]))
        np.save(f"{W}/hand_{s}.npy",{p.name:P.rot(p.parent.matrix.inverted()@p.matrix) for p in a.pose.bones if "Finger" in p.name},allow_pickle=True)
# ---- body and head become one shape, joined at the neck, where the collar hides the seam
load=P.load; path=lambda p:f"{R}/Avatars/{p}/Export/{os.path.basename(p)}.fbx"
def ring(o,c,front=False):
    """The lower edge of the neck: angle about the neck and place, in the world."""
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); n=[m.name.split("_")[-1].split(".")[0] for m in o.data.materials]; bmesh.ops.delete(bm,geom=[x for x in bm.faces if n[x.material_index]!="head"],context="FACES"); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5); w=o.matrix_world
    l=[np.array(w@v.co) for v in bm.verts if v.is_boundary]; bm.free(); l=np.array([q for q in l if q[2]<c.z+.035]); a=np.arctan2(l[:,0]-c.x,-(l[:,1]-c.y)); i=np.argsort(a); return a[i],l[i]
neckline=ring
def reach(o,rim,c):
    """Pulls the lower edge of the neck to where the other neck ended, so that an open collar shows skin."""
    A,L=rim; B,E=ring(o,c); w=o.matrix_world; iw=w.inverted(); k=lambda t,a,l:np.array([np.interp(t,a,l[:,j],period=2*np.pi) for j in range(3)]); T=np.linspace(-np.pi,np.pi,73); D=np.array([k(t,A,L)-k(t,B,E)-np.array([0,0,.014])*np.exp(-(t/.5)**2) for t in T]); print("neckline moved up to",np.abs(D).max(0).round(3))
    import mathutils
    n=[m.name.split("_")[-1].split(".")[0] for m in o.data.materials]; skin={v for f in o.data.polygons if n[f.material_index]=="head" for v in f.vertices}
    for v in o.data.vertices:
        if v.index not in skin: continue
        q=np.array(w@v.co); t=np.arctan2(q[0]-c.x,-(q[1]-c.y)); e=k(t,B,E); up=q[2]-e[2]; f=np.clip(1-up/.05,0,1); near=np.hypot(q[0]-e[0],q[1]-e[1])<.05
        if f<=0 or not near or abs(t)>2: continue
        v.co=iw@mathutils.Vector(q+k(t,T,D)*f*f*(3-2*f))
def feet(o,lo,keep):
    """Keeps or removes the shoes of a man, told by their place in the picture and near the ground."""
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); uv=bm.loops.layers.uv.active; w=o.matrix_world
    is_=lambda f:all((w@l.vert.co).z<.22 and .19<min(l[uv].uv.x%1,1-l[uv].uv.x%1)<.46 and 1-l[uv].uv.y%1>lo for l in f.loops); l=[f for f in bm.faces if is_(f)!=keep]; bmesh.ops.delete(bm,geom=l,context="FACES")
    if keep:
        for f in bm.faces:
            left=sum(l[uv].uv.x%1 for l in f.loops)/len(f.loops)<.5
            for l in f.loops: l[uv].uv.x+=SHIFT[0]*(1 if left else -1); l[uv].uv.y-=SHIFT[1]
    print("shoes",keep,len(bm.faces)); bm.to_mesh(o.data); bm.free()
def boots(M):
    import bpy
    old=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=path(BOOTS),use_anim=False); new=[o for o in bpy.data.objects if o not in old]; o=max((o for o in new if o.type=="MESH"),key=lambda o:len(o.data.polygons)); feet(M,.60,False); feet(o,.69,True)
    w=o.matrix_world.copy(); o.parent=None; [o.modifiers.remove(m) for m in list(o.modifiers)]; o.matrix_world=w
    return o,new
def both(f):
    import bpy,bmesh
    kind=os.path.basename(f)[:-4]; body,head=WHO[kind][:2]; _,a=load(path(body)); mine=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path(head),use_anim=False); new=[o for o in bpy.data.objects if o not in mine]; b=[o for o in new if o.type=="ARMATURE"][0]
    big=lambda l:max((o for o in l if o.type=="MESH"),key=lambda o:len(o.data.polygons)); M,H=big(mine),big(new)
    at=lambda r:(r.matrix_world@r.data.bones["Bip01 Neck"].matrix_local).translation; rim=None
    for o,keep in((M,("body",)),(H,("head","opacity"))):
        if o is M and kind=="flower": rim=neckline(o,at(a))
        n=[m.name.split("_")[-1].split(".")[0] for m in o.data.materials]; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[x for x in bm.faces if n[x.material_index] not in keep],context="FACES"); bm.to_mesh(o.data); bm.free()
    d=at(a)-at(b); print(kind,"neck moved",[round(x,3) for x in d])
    w=H.matrix_world.copy(); w.translation+=d; H.parent=None
    for m in list(H.modifiers): H.modifiers.remove(m)
    if kind=="offroad": M2,more=boots(M)
    H.matrix_world=w; bpy.context.view_layer.update()
    if rim is not None: reach(H,rim,at(a))
    if kind=="flower":   # the long hair hangs clear of the jacket on the back
        iw=H.matrix_world.inverted(); c=at(a)
        for v in H.data.vertices:
            q=H.matrix_world@v.co; f=np.clip((c.z+.10-q.z)/.10,0,1)*np.clip((q.y-c.y-.02)/.05,0,1)
            if f>0: q.y+=.016*f; v.co=iw@q
    for o in bpy.data.objects: o.select_set(o in(M,H) or kind=="offroad" and o is M2)
    bpy.context.view_layer.objects.active=M; bpy.ops.object.join()
    for o in new+(more if kind=="offroad" else []):
        if o not in(H,M2 if kind=="offroad" else H): bpy.data.objects.remove(o)
    return bpy,a
# ---- pictures, twice the size of those of the crowd
K=2; AW,AH=1024*K,768*K; CELL={k:tuple(v*K for v in c) for k,c in P.CELL.items()}
def raw(kind,part,what="color"): return P.tex(WHO[kind][0 if part=="body" else 1],part,what)
def like(c,m,to):
    """Skin under m gets the colour and the contrast of the skin samples to."""
    a,b=np.log(c[m]+.02),np.log(to+.02); s=np.minimum(1,b.std(0)/(a.std(0)+1e-6)); c[m]=np.clip(np.exp((a-a.mean(0))*s+b.mean(0))-.02,0,1)
def hue(c,m,col,lo,hi,g=1.):
    """Paint: only light and dark of the old picture stay, between lo and hi of the new colour."""
    l=lum(c); a,b=np.percentile(l[m],[3,97]); t=np.clip((l-a)/(b-a),0,1)**g; c[...,:3]=np.where(m[...,None],np.array(col)*(lo+(hi-lo)*t)[...,None],c[...,:3])
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lengths(hd,im,u,v,high):
    """Long hair: brown at the roots, honey in the lengths, by how high each spot sits on the body."""
    H=len(hd); y0,x0=4*K,AW-4*K-H; part=step(.40,.27,lum(hd)); part[(((u-.5)/.165)**2+((v-.34)/.17)**2<1)|(np.hypot(u-.262,v-.935)<.075)|(v>.60)&(u<.13)]=0
    w=np.zeros(im.shape[:2],np.float32); w[int(516*K):,AW//2:]=1; w[y0:y0+H,x0:x0+H]=ND.gaussian_filter(part.astype(np.float32),K)
    l=lum(im); t=step(1.70,1.44,high)[...,None]; c=np.array([.205,.130,.082])*(1-t)+np.array([.56,.40,.255])*t; m=np.median(l[(w>.9)&(im[...,3]>.5)]); k=np.clip(l/m,.3,1.9)**.8; w=w*step(1.2,1.25,high)
    im[...,:3]=im[...,:3]*(1-w[...,None])+np.clip(c*k[...,None],0,1)*w[...,None]
def beard(hd,u,v):
    """A short dark beard, painted into the skin."""
    H=len(hd); a=np.abs(u-.5); m=Image.new("L",(H,H)); d=ImageDraw.Draw(m)
    for s in(1,-1): d.polygon([((.5+s*x)*H,y*H) for x,y in((.215,.29),(.185,.30),(.165,.375),(.115,.405),(.075,.385),(.05,.362),(0,.366),(0,.525),(.10,.515),(.19,.475),(.225,.40))],fill=255)
    m=ND.gaussian_filter(np.asarray(m,np.float32)/255,.011*H); lips=np.clip(1.35-((u-.5)/.052)**2-((v-.402)/.019)**2,0,1); m=m*(1-np.clip(lips*2,0,1))
    rnd=np.random.default_rng(4); n=ND.gaussian_filter(rnd.random((H,H)).astype(np.float32),(1.5*K/2,.45*K/2)); n=(n-n.mean())/n.std(); f=np.clip(m*(.47+.15*n),0,.88)[...,None]; hd[...,:3]=hd[...,:3]*(1-f)+f*np.array([.085,.062,.05])
def colours(kind,im,top,shoe,high):
    x,y,w,h=CELL["head"]; hd=im[y:y+h,x:x+w]; v,u=np.mgrid[0:h,0:w]/h
    # eyes
    ex,ey=.262,.935; r=np.hypot(u-ex,v-ey); l=lum(hd); f=np.clip((.021-r)/.004,0,1)[...,None]; hd[...,:3]=hd[...,:3]*(1-f)+f*np.array(WHO[kind][4])*np.clip(l*2.1,.05,1.5)[...,None]
    face=hd[int(.40*h):int(.52*h),int(.40*w):int(.60*w),:3].reshape(-1,3); hand=top==0; x,y,w,h=CELL["body"]; bv,bu=np.mgrid[0:AH,0:AW]; bv=(bv-y)/h; bu=(bu-x)/w; body=bu<1
    gloss=np.zeros(im.shape[:2])
    if kind=="offroad":
        skin=hand&(bv>.80)&((bu<.25)|(bu>.75))&~shoe; six=np.asarray(P.tex(WHO[kind][1],"body").convert("RGB").resize((512,512)),np.float32)/255; like(im[...,:3],skin,six[450:505,20:100].reshape(-1,3))
        tee=(bv<.12)&(bu>.28)&(bu<.72); jacket=((top==1)&~tee|hand&~skin)&body&~shoe; s=ND.gaussian_filter(im[...,:3],(1.6,1.6,0)); im[...,:3]=np.where(jacket[...,None],s,im[...,:3]); hue(im,jacket,(.29,.19,.13),.26,1.25,1.1); new=np.asarray(P.tex(BOOTS,"body").convert("RGB").resize((w,h),Image.LANCZOS),np.float32)/255
        for left in(1,0): q=shoe&((bu<.5)==bool(left)); yy,xx=np.nonzero(q); im[yy,xx,:3]=new[np.clip(yy-y-int(SHIFT[1]*h),0,h-1),np.clip(xx-x-int(SHIFT[0]*w)*(1 if left else -1),0,w-1)]
        hue(im,shoe,(.40,.25,.15),.12,1.0); gloss[jacket|shoe]=1
        legs=(top==2)&body; im[...,:3]=np.where(legs[...,None],im[...,:3]*np.array([.62,.66,.74]),im[...,:3])
    if kind=="flower":
        c=im[...,:3]; skinny=body&(c[...,0]>c[...,2]*1.25)&(lum(c)>.12); H=len(hd); neck=hd[int(.60*H):int(.70*H),int(.42*H):int(.58*H),:3].reshape(-1,3); like(im[...,:3],skinny&(bv<.3)&(lum(c)>.25),face); m=skinny&(bv>.40)&(bv<.56)&(abs(bu-.5)<.08); c[m]=np.clip(c[m]*(neck.mean(0)/np.median(c[m],0)*.97),0,1)
        lengths(hd,im,u,v,high)
    if kind=="classic":
        beard(hd,u,v)
        c=im[...,:3]; skin=hand&(bv>.80)&((bu<.25)|(bu>.75))&(c[...,0]>c[...,2]*1.3)&(lum(c)>.2); like(c,skin,face)
    glove=hand&body&~shoe&((bv<.27)&((bu<.19)|(bu>.81)) if WHO[kind][2] else (bv>.80)&((bu<.25)|(bu>.75)))&(im[...,0]>im[...,2]*1.12)&(lum(im)>.1); glove=ND.binary_closing(glove,iterations=3)&hand; hue(im,glove,WHO[kind][5],.45,1.15); gloss[glove]=1
    return gloss
def pictures(kind):
    d=np.load(f"{W}/mesh_{kind}.npz"); im=np.zeros((AH,AW,4),np.float32); im[...,3]=1; nm=np.full((AH,AW,2),.5,np.float32)
    for k,(x,y,cw,ch) in CELL.items():
        t=raw(kind,k)
        if not t: continue
        if k=="opacity":
            s=np.asarray(t.convert("RGBA"),np.float32)/255; wa=np.dstack([s[...,:3]*s[...,3:],s[...,3]]); L=[np.asarray(Image.fromarray(wa[...,i]).resize((cw,ch),Image.BOX)) for i in range(4)]; c=np.dstack([L[i]/np.maximum(L[3],1e-3) for i in range(3)]+[np.clip(L[3]*2.2,0,1)])
        else: c=np.asarray(t.convert("RGBA").resize((cw,ch),Image.LANCZOS),np.float32)/255; c=c.copy(); c[...,3]=1
        im[y:y+ch,x:x+cw]=c; q=raw(kind,k,"normal")
        if q and k!="opacity": nm[y:y+ch,x:x+cw]=np.asarray(q.convert("RGB").resize((cw,ch),Image.LANCZOS),np.float32)[...,:2]/255
    cov=Image.new("L",(AW,AH)); dr=ImageDraw.Draw(cov); uv=d["au"]/65535*[AW,AH]; g=d["ag"]
    for f in d["af"]: dr.polygon([tuple(uv[i]) for i in f],fill=int(g[f[0]])+1)
    top=np.asarray(cov).astype(int)-1; x,y,_,_=CELL["opacity"]; op=np.zeros_like(top,bool); op[y-4*K:,x-4*K:]=True; body=np.zeros_like(op); body[:,:AW//2]=True; ok=top>=0; ok[op]=(im[op][:,3]>.5)
    pos=d["ap"].reshape(-1,3)/12000; m=Image.new("L",(AW,AH)); dr=ImageDraw.Draw(m)
    for f in d["af"]:
        q=uv[f]/[AW,AH]; q=np.minimum(q[:,0]*AW/CELL["body"][2],1-(q[:,0]*AW-CELL["body"][0])/CELL["body"][2])
        if kind=="offroad" and (pos[f,1]<.22).all() and (q>.2).all() and (q<.49).all() and (uv[f][:,1]>CELL["body"][3]*.58).all(): dr.polygon([tuple(uv[i]) for i in f],fill=1)
    shoe=np.asarray(m)>0; high=np.zeros((AH,AW),np.float32); many=high.copy()
    for f in d["af"]:   # how high above the ground each spot of the picture sits
        q=uv[f]; a,b=np.floor(q.min(0)).astype(int),np.ceil(q.max(0)).astype(int)+1; gx,gy=np.meshgrid(np.arange(a[0],b[0]),np.arange(a[1],min(b[1],AH))); e,g2=q[1]-q[0],q[2]-q[0]; D=e[0]*g2[1]-e[1]*g2[0]
        if abs(D)<1e-6: continue
        px,py=gx-q[0,0],gy-q[0,1]; s=(px*g2[1]-py*g2[0])/D; t=(e[0]*py-e[1]*px)/D; m=(s>=-.05)&(t>=-.05)&(s+t<=1.05)&(gx<AW); many[gy[m],gx[m]]+=1; high[gy[m],gx[m]]+=(pos[f[0],1]+s*(pos[f[1],1]-pos[f[0],1])+t*(pos[f[2],1]-pos[f[0],1]))[m]
    high/=np.maximum(many,1); i=ND.distance_transform_edt(high<=0,return_distances=False,return_indices=True); high=ND.gaussian_filter(high[i[0],i[1]],2*K); gloss=colours(kind,im,top,shoe,high)
    if kind=="flower": nm[int(516*K):,AW//2:]=.5   # loose hair lies flat
    # what no triangle uses is filled from its nearest used neighbour
    for zone in(body,op,~body&~op):
        m=ok&zone
        if m.any(): i=ND.distance_transform_edt(~m,return_distances=False,return_indices=True); r=zone&~m; a=im[...,3].copy(); im[r]=im[i[0][r],i[1][r]]; nm[r]=nm[i[0][r],i[1][r]]; gloss[r]=gloss[i[0][r],i[1][r]]; im[...,3]=np.where(op,a,1)
    im[op&(top<0),3]=0; cloth=np.where(body&(top!=0),1-gloss,0); cloth=ND.gaussian_filter(cloth.astype(np.float32),2)
    out=im.copy(); out[...,3]=.2+.8*out[...,3]; b=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); b(out).save(f"{OUT}/{kind}.webp",quality=84,alpha_quality=80,method=4); b(np.dstack([nm,cloth])).resize((AW//2,AH//2),Image.BOX).save(f"{OUT}/{kind}n.webp",quality=82,method=4); b(im[...,:3]).resize((1024,768)).save(f"{W}/{kind}.jpg")
def pack(kind):
    d=np.load(f"{W}/mesh_{kind}.npz"); arr={}; tall=float(d["ap"].reshape(-1,3)[:,1].max()/12000-d["S"][:,1].min())
    for k in d.files:
        v=d[k]; v=v.astype(np.int16) if v.dtype==np.int8 else v; arr[k]=v.astype(np.float32) if v.dtype==np.float64 else v
    body=b"";idx={}
    for k,a in arr.items(): a=np.ascontiguousarray(a); body+=b"\0"*((-len(body))%8); idx[k]=[a.dtype.name,len(body),int(a.size)]; body+=a.tobytes()
    h=json.dumps({"woman":WHO[kind][2],"size":round(WHO[kind][3]/tall,4),"_a":idx},separators=(",",":")).encode(); h+=b" "*((-len(h)-4)%8); z=zlib.compress(np.uint32(len(h)).tobytes()+h+body,9)
    with open(f"{OUT}/{kind}.json","w") as f: f.write('{\n"about":"A rider, from Microsoft Rocketbox (MIT), made by pipeline/riders.py.",\n"licence":'+json.dumps(open(R+"/../LICENSE.md").read().strip())+',\n"pack":"'+base64.b64encode(z).decode()+'"\n}\n')
    print(kind,"tall",round(tall,3),"size",round(WHO[kind][3]/tall,3),len(z)//1024,"KB")
if __name__=="__main__":
    hands()
    for kind in WHO:
        if WANT and kind not in WANT: continue
        if not(os.environ.get("KEEP") and os.path.exists(f"{W}/mesh_{kind}.npz")): P.load=both; P.A=[(kind,WHO[kind][2])]; P.mesh(); os.replace(f"{W}/mesh_0.npz",f"{W}/mesh_{kind}.npz")
        pictures(kind); pack(kind)
