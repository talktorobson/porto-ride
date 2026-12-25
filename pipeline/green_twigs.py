"""Twigs with photographic leaves, modelled and rendered from straight in front with Blender: colour with shade between the leaves, opacity, normals.
python3 pipeline/green_twigs.py [names]   (needs /tmp/trees/leaves.pkl from green_leaves.py; writes /tmp/trees/tw/<name>_c.png and _n.png)"""
import bpy,sys,math,pickle,random,colorsys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
from mathutils import Matrix,Vector
W="/tmp/trees/"; RAW=pickle.load(open(W+"leaves.pkl","rb"))
def hsv(im,dh=0,s=1,v=1,to=None,k=0):
    """shift colour; `to` pulls the mean towards a colour by k, keeping the photograph's own differences"""
    a=im.astype(float)/255; c=a[...,:3]; h=np.asarray(Image.fromarray(im[...,:3]).convert("HSV")).astype(float)
    if dh or s!=1 or v!=1:
        h[...,0]=(h[...,0]+dh/360*255)%255; h[...,1]=np.clip(h[...,1]*s,0,255); h[...,2]=np.clip(h[...,2]*v,0,255)
        c=np.asarray(Image.fromarray(h.astype(np.uint8),"HSV").convert("RGB"))/255.
    if to:
        m=c[a[...,3]>.6].mean(0); c=c*((1-k)+k*np.array(to)/m)
    return (np.dstack([np.clip(c,0,1),a[...,3]])*255).astype(np.uint8)
def upright(im,deg,clean=9):
    p=Image.fromarray(im,"RGBA").rotate(deg,expand=True,resample=Image.BICUBIC); a=np.asarray(p).copy(); m=N.binary_opening(a[...,3]>120,iterations=clean); L,k=N.label(m)
    if k>1: m=L==1+np.argmax(N.sum(m,L,range(1,k+1)))
    m=N.binary_dilation(m,iterations=2); a[...,3]=(N.gaussian_filter(m.astype(float),1)*255); ys,xs=np.where(m); return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
def bleed(im):
    a=im.copy(); i=N.distance_transform_edt(a[...,3]<200,return_distances=False,return_indices=True); a[...,:3]=a[i[0],i[1],:3]; return a
def pca(im):
    y,x=np.where(im[...,3]>120); c=np.cov(np.stack([x-x.mean(),y-y.mean()])); w,v=np.linalg.eigh(c); d=v[:,1]; return math.degrees(math.atan2(d[1],d[0]))
def plane_leaf(src,seed,brown=0):
    """the lobed London plane outline cut from a photographed heart shaped leaf, with its five veins"""
    r=random.Random(seed); S=640; b=bleed(src); h,w=b.shape[:2]; k=np.asarray(Image.fromarray(b[int(h*.1):int(h*.85),int(w*.18):int(w*.82),:3]).resize((S,S),Image.LANCZOS))
    half=[(.02,1),(.12,.93),(.20,.97),(.33,.98),(.30,.88),(.46,.80),(.43,.72),(.55,.68),(.72,.62),(.62,.55),(.93,.36),(.80,.36),(.78,.28),(.62,.30),(.42,.44),(.36,.42),(.37,.32),(.30,.31),(.31,.22),(.20,.20),(.12,.10),(0,0)]
    pts=[]; jit=lambda q:(q[0]*r.uniform(.92,1.06),q[1]+r.uniform(-.015,.015))
    R=[jit(q) for q in half]; L=[(-x,y) for x,y in [jit(q) for q in half]]
    P=[(S*(.5+x*.5),S*y*.98+4) for x,y in R[::-1]]+[(S*(.5+x*.5),S*y*.98+4) for x,y in L]
    m=Image.new("L",(S,S),0); ImageDraw.Draw(m).polygon(P,fill=255); m=N.gaussian_filter(np.asarray(m)/255.,1.6)
    v=Image.new("L",(S,S),0); d=ImageDraw.Draw(v); foot=(S*.5,S*.93)
    for tx,ty in[(.5,.04),(.9,.38),(.1,.38),(.72,.76),(.28,.76)]:
        ex,ey=S*tx,S*ty; d.line([foot,(ex,ey)],fill=255,width=7)
        for t in np.linspace(.2,.85,6):
            x,y=foot[0]+(ex-foot[0])*t,foot[1]+(ey-foot[1])*t; a=math.atan2(ey-foot[1],ex-foot[0]); q=S*.14*(1-t*.6)
            for s in(-.75,.75): d.line([(x,y),(x+math.cos(a+s)*q,y+math.sin(a+s)*q)],fill=170,width=3)
    v=N.gaussian_filter(np.asarray(v)/255.,1.3); c=k/255.; c=c*(1-.10*N.gaussian_filter(v,9)[...,None]*3)+v[...,None]*np.array([.20,.20,.10])*.8
    if brown: e=np.clip(1-N.distance_transform_edt(m>.5)/60.,0,1)*N.zoom(np.random.default_rng(seed).random((9,9)),S/9,order=1)[:S,:S]; c=c*(1-e[...,None])+np.array([.36,.22,.09])*e[...,None]
    return (np.dstack([np.clip(c,0,1),m])*255).astype(np.uint8)
D={k:upright(v,0) for k,v in RAW.items() if k[:3] in("mag","elm","gum","lim","oli")}
G=(.20,.29,.09)
leaves={
 "plane":[hsv(plane_leaf(RAW[k],i,b),to=c,k=.8) for i,(k,c,b) in enumerate([("lime1",(.27,.36,.10),0),("lime2",(.24,.34,.09),0),("lime2",(.30,.38,.11),0),("lime1",(.42,.42,.11),.8)])],
 "lime":[hsv(D[k],to=c,k=.75) for k,c in[("lime1",(.22,.33,.08)),("lime2",(.19,.30,.075)),("lime3",(.25,.36,.10)),("lime2",(.21,.31,.08))]],
 "elm":[hsv(D[k],to=c,k=.7) for k,c in[("elm0",(.19,.28,.08)),("elm3",(.17,.26,.075)),("elm5",(.21,.30,.09)),("elm7",(.18,.27,.08)),("elm7",(.24,.30,.09))]],
 "mag":[hsv(D[k],to=(.12,.20,.05),k=.8) for k in("mag0","mag2","mag4","mag5")],
 "gum":[hsv(D[k],to=(.24,.31,.18),k=.6) for k in("gum3","gum4","gum5","gum6")],
 "olive":[hsv(D[k],to=c,k=.7) for k,c in[("olive0",(.24,.29,.17)),("olive1",(.27,.32,.20)),("olive6",(.33,.37,.27)),("olive7",(.21,.27,.15))]],
}
# camellia: glossy ovals, photographed lying on their sides
cam=[]
for k,flip in(("cam3",1),("cam9",1),("cam7",1),("cam11",0),("cam1",0)):
    a=upright(RAW[k],0,22); t=pca(a); u=upright(a,t-90+(180 if flip else 0),12); cam.append(hsv(u,to=(.095,.19,.06),k=.85))
leaves["cam"]=cam
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.device="CPU"; s.cycles.samples=36; s.cycles.use_denoising=False; s.cycles.transparent_max_bounces=24; s.cycles.max_bounces=2; s.render.film_transparent=True; s.render.threads_mode="FIXED"; s.render.threads=2
    s.render.resolution_x=s.render.resolution_y=512; s.render.image_settings.file_format="PNG"; s.render.image_settings.color_mode="RGBA"
    w=bpy.data.worlds.new("w"); s.world=w; c=bpy.data.cameras.new("c"); c.type="ORTHO"; c.ortho_scale=2; o=bpy.data.objects.new("c",c); o.location=(0,0,10); s.collection.objects.link(o); s.camera=o; return s
def mat(name,img=None,col=(.2,.13,.08),ao=.35):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); out=n.new("ShaderNodeOutputMaterial"); em=n.new("ShaderNodeEmission"); tr=n.new("ShaderNodeBsdfTransparent"); mx=n.new("ShaderNodeMixShader"); geo=n.new("ShaderNodeNewGeometry"); sw=n.new("ShaderNodeMix"); sw.data_type="RGBA"; sw.name="switch"; sw.inputs[0].default_value=0
    occ=n.new("ShaderNodeAmbientOcclusion"); occ.samples=8; occ.inputs["Distance"].default_value=ao; mul=n.new("ShaderNodeMix"); mul.data_type="RGBA"; mul.blend_type="MULTIPLY"; mul.inputs[0].default_value=1
    # occlusion^1.4, a little random brightness for each leaf, paler undersides
    p=n.new("ShaderNodeMath"); p.operation="POWER"; p.inputs[1].default_value=1.5; l.new(occ.outputs["AO"],p.inputs[0]); inf=n.new("ShaderNodeObjectInfo"); rr=n.new("ShaderNodeMapRange"); rr.inputs[3].default_value=.72; rr.inputs[4].default_value=1.28; l.new(inf.outputs["Random"],rr.inputs[0]); q=n.new("ShaderNodeMath"); q.operation="MULTIPLY"; l.new(p.outputs[0],q.inputs[0]); l.new(rr.outputs[0],q.inputs[1])
    bk=n.new("ShaderNodeMapRange"); bk.inputs[3].default_value=1; bk.inputs[4].default_value=1.35; l.new(geo.outputs["Backfacing"],bk.inputs[0]); q2=n.new("ShaderNodeMath"); q2.operation="MULTIPLY"; l.new(q.outputs[0],q2.inputs[0]); l.new(bk.outputs[0],q2.inputs[1])
    cc=n.new("ShaderNodeCombineColor"); [l.new(q2.outputs[0],cc.inputs[i]) for i in range(3)]; l.new(cc.outputs[0],mul.inputs[7])
    if img is not None:
        h,w=img.shape[:2]; im=bpy.data.images.new(name,w,h,alpha=True); im.colorspace_settings.name="sRGB"; im.alpha_mode="CHANNEL_PACKED"; im.pixels.foreach_set((bleed_a(img)[::-1].astype(np.float32)/255).ravel()); im.pack(); t=n.new("ShaderNodeTexImage"); t.image=im; t.extension="EXTEND"; l.new(t.outputs[0],mul.inputs[6]); l.new(t.outputs[1],mx.inputs[0])
    else: mul.inputs[6].default_value=(*col,1); mx.inputs[0].default_value=1
    vm=n.new("ShaderNodeVectorMath"); vm.operation="MULTIPLY_ADD"; vm.inputs[1].default_value=(.5,.5,.5); vm.inputs[2].default_value=(.5,.5,.5); l.new(geo.outputs["Normal"],vm.inputs[0]); l.new(mul.outputs[2],sw.inputs[6]); l.new(vm.outputs[0],sw.inputs[7]); l.new(sw.outputs[2],em.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(em.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0]); return m
def bleed_a(im): a=bleed(im); a[...,3]=im[...,3]; a[0,:,3]=a[-1,:,3]=0; a[:,0,3]=a[:,-1,3]=0; return a
class Twig:
    def __init__(s,seed,sp,wood=(.10,.07,.045)): s.sc=reset(); s.r=random.Random(seed); s.m=[mat(f"l{i}",im,ao=.09 if sp in("pine","cyp") else .35) for i,im in enumerate(leaves[sp])] if sp else []; s.im=leaves.get(sp,[]); s.wood=mat("wood",None,wood)
    def leaf(s,p,ang,size,roll=0,pitch=0,bend=.35,fold=.25,i=None,z=0,stretch=1):
        i=s.r.randrange(len(s.im)) if i is None else i; im=s.im[i]; asp=im.shape[1]/im.shape[0]*stretch; nx,ny=4,7; v=[];f=[];uv=[]
        for b in range(ny+1):
            t=b/ny
            for a in range(nx+1):
                u=a/nx*2-1; v.append((u*asp*.5,t,abs(u)*asp*.5*fold-bend*t*t*.5)); uv.append((a/nx,t))
        for b in range(ny):
            for a in range(nx): k=b*(nx+1)+a; f.append((k,k+1,k+nx+2,k+nx+1))
        me=bpy.data.meshes.new("l"); me.from_pydata(v,[],f); ul=me.uv_layers.new(); [setattr(ul.data[l.index],"uv",uv[l.vertex_index]) for l in me.loops]; [setattr(q,"use_smooth",True) for q in me.polygons]; me.materials.append(s.m[i]); o=bpy.data.objects.new("l",me)
        o.matrix_world=Matrix.Translation((p[0],p[1],z))@Matrix.Rotation(-ang,4,"Z")@Matrix.Rotation(pitch,4,"X")@Matrix.Rotation(roll,4,"Y")@Matrix.Scale(size,4); s.sc.collection.objects.link(o)
    def stem(s,pts,r0,r1):
        c=bpy.data.curves.new("s","CURVE"); c.dimensions="3D"; c.bevel_depth=1; c.bevel_resolution=2; q=c.splines.new("POLY"); q.points.add(len(pts)-1)
        for i,p in enumerate(pts): q.points[i].co=(*p,1); q.points[i].radius=r0+(r1-r0)*i/(len(pts)-1)
        c.materials.append(s.wood); s.sc.collection.objects.link(bpy.data.objects.new("s",c))
    def shoot(s,p,ang,length,n,size,o,z=0,r=.012):
        """a growing twig: a wandering stem, leaves alternate, a few at the tip"""
        R=s.r; q=[(p[0],p[1],z)]; a=ang; k=9; A=[a]
        for i in range(k): a+=R.uniform(-.13,.13)+o.get("curl",0); q.append((q[-1][0]+math.sin(a)*length/k,q[-1][1]+math.cos(a)*length/k,z+R.uniform(-.02,.02))); A.append(a)
        s.stem(q,r,r*.4); sd=R.choice((-1,1)); g0=o.get("from",.12)
        for i in range(n):
            t=g0+(1-g0)*(i+.5)/n if i<n-1 else 1; j=min(k-1,int(t*k)); u=t*k-j; P=[q[j][d]+(q[j+1][d]-q[j][d])*min(1,u) for d in range(3)]; sd=-sd; d=A[j]+(sd*R.uniform(*o["angle"]) if i<n-1 else R.uniform(-.2,.2)); st=o.get("stalk",.12)*size; e=(P[0]+math.sin(d)*st,P[1]+math.cos(d)*st); zz=P[2]+R.uniform(-.06,.10)
            if st>.01: s.stem([tuple(P),(e[0],e[1],zz)],r*.35,r*.25)
            d+=R.uniform(-.35,.35); dr=o.get("droop",0); d=d+dr*(math.pi-abs(d))*(1 if math.sin(d)>0 else -1)*.5
            s.leaf(e,d,size*R.uniform(.7,1.12)*(1-.25*t*o.get("taper",1)),R.gauss(0,o.get("roll",.55)),R.gauss(-.1,.35),R.uniform(.1,.7),R.uniform(.1,.5),z=zz)
        return q,A
    def bough(s,n,size,o,side=7,stem=1.7,sl=(.45,.8)):
        R=s.r; q=[(R.uniform(-.05,.05),-1,0)]; a=R.uniform(-.1,.1); k=side+2; A=[a]
        for i in range(k): a+=R.uniform(-.16,.16)-q[-1][0]*.25; q.append((q[-1][0]+math.sin(a)*stem/k,q[-1][1]+math.cos(a)*stem/k,R.uniform(-.05,.05))); A.append(a)
        s.stem(q,.02,.006); d=1
        for i in range(1,k+1):
            d=-d; t=i/k; L=R.uniform(*sl)*(1-.45*abs(t-.35))
            for d2 in((d,) if i%3 else(d,-d)): s.shoot(q[i],A[i]+(d2*R.uniform(.6,1.15) if i<k else 0),L*(1 if d2==d else .7),n,size,o,z=R.uniform(-.15,.15),r=.008)
    def render(s,name):
        cam=s.sc.camera
        # everything a little inside the frame
        bpy.context.view_layer.update(); xs=[];ys=[]
        for o in s.sc.objects:
            if o.type in("MESH","CURVE"):
                for c in o.bound_box: w=o.matrix_world@Vector(c); xs.append(w.x); ys.append(w.y)
        for o in list(s.sc.objects):
            if o.type=="CAMERA": continue
            sc=min(.985/max(.5,max(abs(min(xs)),abs(max(xs)))),1.97/max(1,max(ys)-min(ys))); o.matrix_world=Matrix.Translation((0,-.99-min(ys)*sc,0))@Matrix.Scale(sc,4)@o.matrix_world
        for i,(k,v) in enumerate((("c","Standard"),("n","Raw"))):
            s.sc.view_settings.view_transform=v; s.sc.view_settings.look="None"
            for m in bpy.data.materials: m.node_tree.nodes["switch"].inputs[0].default_value=i
            s.sc.cycles.samples=36 if i==0 else 16; s.sc.render.filepath=W+f"tw/{name}_{k}.png"; bpy.ops.render.render(write_still=True)
        print(name,"scale %.2f"%sc,flush=True)
O={"plane":dict(angle=(.7,1.2),stalk=.3,droop=.25,roll=.5),"lime":dict(angle=(.7,1.2),stalk=.25,droop=.35),"elm":dict(angle=(.6,1.05),stalk=.08,droop=.1),"mag":dict(angle=(.5,1.),stalk=.08,**{"from":.35}),"gum":dict(angle=(.4,.9),stalk=.08,droop=.8),"olive":dict(angle=(.35,.7),stalk=.03,roll=.7),"cam":dict(angle=(.6,1.1),stalk=.06)}
def flower(t,x,y,s,col,z):
    # a double camellia: rings of overlapping petals
    me=bpy.data.meshes.new("p"); K=10; v=[(0,0,0)]+[(math.sin(a)*.42*(1+.1*math.cos(2*a)),.5-math.cos(a)*.5,.16*(1-math.cos(a))) for a in[i/K*6.283 for i in range(K)]]; me.from_pydata(v,[],[(0,1+i,1+(i+1)%K) for i in range(K)]); m=mat("petal",None,col,.12); me.materials.append(m)
    for ring,(n,k,tl) in enumerate(((7,1,.2),(6,.72,.55),(5,.42,.95))):
        for i in range(n): o=bpy.data.objects.new("p",me); o.matrix_world=Matrix.Translation((x,y,z+.02*ring))@Matrix.Rotation(i/n*6.283+ring*.5,4,"Z")@Matrix.Rotation(tl,4,"X")@Matrix.Scale(s*k,4); t.sc.collection.objects.link(o)
J={}
J["planeA"]=lambda:(t:=Twig(3,"plane",(.16,.11,.06)),t.shoot((-.02,-1),.05,1.45,9,.62,O["plane"],r=.014),t.shoot((-.05,-.62),-.7,.75,4,.5,O["plane"],z=-.2,r=.01))[0]
J["planeB"]=lambda:(t:=Twig(5,"plane",(.16,.11,.06)),t.bough(6,.37,O["plane"],9,sl=(.6,.95)))[0]
J["limeA"]=lambda:(t:=Twig(7,"lime"),t.shoot((0,-1),-.05,1.5,12,.46,O["lime"],r=.013),t.shoot((.02,-.6),.75,.8,6,.4,O["lime"],z=-.2,r=.009),t.shoot((-.03,-.3),-.8,.7,5,.38,O["lime"],z=-.25,r=.009))[0]
J["limeB"]=lambda:(t:=Twig(9,"lime"),t.bough(9,.25,O["lime"],10,sl=(.6,.95)))[0]
J["elmA"]=lambda:(t:=Twig(11,"elm"),t.shoot((0,-1),.05,1.6,15,.36,O["elm"],r=.013),t.shoot((0,-.65),-.75,.95,9,.32,O["elm"],z=-.15,r=.009),t.shoot((.02,-.4),.7,.9,8,.32,O["elm"],z=-.2,r=.009))[0]
J["elmB"]=lambda:(t:=Twig(13,"elm"),t.bough(12,.2,O["elm"],11,sl=(.6,.95)))[0]
J["camA"]=lambda:(t:=Twig(17,"cam"),t.shoot((0,-1),0,1.45,13,.42,O["cam"],r=.014),t.shoot((0,-.7),.8,.85,7,.38,O["cam"],z=-.15,r=.01),t.shoot((0,-.5),-.75,.85,7,.38,O["cam"],z=-.2,r=.01))[0]
def camB():
    t=Twig(19,"cam"); t.bough(11,.24,O["cam"],10,sl=(.6,.9))
    for x,y in((-.42,.12),(.5,.32),(.05,-.3)): flower(t,x,y,.14,(.40,.045,.10),.3)
    return t
J["camB"]=camB
J["magA"]=lambda:(t:=Twig(23,"mag"),t.shoot((0,-1),.05,1.2,14,.62,O["mag"],r=.02),t.shoot((0,-.7),-.8,.6,7,.5,O["mag"],z=-.2,r=.014))[0]
J["magB"]=lambda:(t:=Twig(25,"mag"),t.bough(10,.33,O["mag"],9,sl=(.55,.85)))[0]
J["oliveA"]=lambda:(t:=Twig(27,"olive",(.2,.17,.12)),t.shoot((0,-1),0,1.7,24,.26,O["olive"],r=.01),t.shoot((0,-.75),.45,1.2,16,.24,O["olive"],z=-.1,r=.008),t.shoot((0,-.6),-.5,1.2,16,.24,O["olive"],z=-.15,r=.008),t.shoot((0,-.1),.6,.7,9,.22,O["olive"],z=-.1,r=.007))[0]
J["oliveB"]=lambda:(t:=Twig(29,"olive",(.2,.17,.12)),t.bough(16,.16,O["olive"],14,sl=(.6,.95)))[0]
J["gumA"]=lambda:(t:=Twig(31,"gum",(.2,.13,.08)),t.shoot((0,-1),0,1.4,17,.5,O["gum"],r=.011),t.shoot((0,-.6),.8,.9,10,.45,O["gum"],z=-.15,r=.008),t.shoot((0,-.35),-.8,.9,10,.45,O["gum"],z=-.15,r=.008))[0]
J["gumB"]=lambda:(t:=Twig(33,"gum",(.2,.13,.08)),t.bough(12,.27,O["gum"],10,sl=(.6,.95)))[0]
# pine: the photographed needle twigs themselves, gathered in tufts
def crop(d,a,box,to,k=.7):
    c=np.asarray(Image.open(W+d).convert("RGB").crop(box)); q=np.asarray(Image.open(W+a).convert("L").crop(box)).copy(); L,n=N.label(q>40)
    for i in set(np.concatenate([L[0],L[-1],L[:,0],L[:,-1]]))-{0}: q[N.binary_dilation(L==i,iterations=3)]=0
    return hsv(np.dstack([c,q]),to=to,k=k)
_t=crop("src/pine_tree_01_twig_diff.jpg","src/pine_tree_01_twig_alpha.png",(50,60,505,911),(.19,.25,.11)); leaves["pine"]=[_t,_t[:,::-1].copy()]
leaves["cyp"]=[hsv(_t,to=(.085,.165,.06),k=1),hsv(_t[:,::-1].copy(),to=(.10,.19,.07),k=1)]
O["pine"]=dict(angle=(.25,.95),stalk=0,roll=.9,taper=.3,**{"from":.4}); O["cyp"]=dict(angle=(.3,.7),stalk=0,roll=.9,taper=.6)
J["pineA"]=lambda:(t:=Twig(35,"pine",(.16,.10,.06)),t.shoot((0,-1),0,1.15,12,.72,O["pine"],r=.02),t.shoot((0,-.7),-.75,.75,9,.62,O["pine"],z=-.15,r=.014),t.shoot((0,-.6),.75,.75,9,.62,O["pine"],z=-.15,r=.014))[0]
J["pineB"]=lambda:(t:=Twig(37,"pine",(.16,.10,.06)),t.bough(9,.34,O["pine"],9,sl=(.6,.9)))[0]
J["spray"]=lambda:(t:=Twig(39,"cyp",(.07,.06,.035)),t.bough(14,.30,O["cyp"],13,sl=(.6,.95)))[0]
def frond():
    t=Twig(41,"gum",(.30,.30,.12)); t.m=[mat(f"f{i}",hsv(im,to=c,k=.85),ao=.1) for i,(im,c) in enumerate(zip(leaves["gum"],((.15,.23,.07),(.17,.25,.08),(.13,.20,.06),(.20,.26,.09))))]; n=58
    t.stem([(0,-1+i*.24,.02) for i in range(9)],.022,.006)
    for i in range(n):
        u=i/n; y=-.93+u*1.78; L=(.30+.62*math.sin(min(1,u*1.2+.1)*2.7))*(1-.55*u**3)
        for s in(-1,1): t.leaf((0,y+t.r.uniform(-.01,.01)),s*(1.02-.62*u+t.r.uniform(-.06,.06)),L*t.r.uniform(.9,1.08),t.r.uniform(-.5,.5),t.r.uniform(-.1,.12),.12,.3,z=t.r.uniform(-.01,.03),stretch=.32)
    return t
J["frond"]=frond
def hydra():
    t=Twig(43,"lime"); t.bough(6,.36,dict(angle=(.7,1.2),stalk=.1),7,sl=(.5,.8)); me=bpy.data.meshes.new("f"); v=[];f=[]
    for k in range(4):
        a=k*math.pi/2; b=len(v); v+=[(0,0,0),(math.cos(a-.5)*.7,math.sin(a-.5)*.7,.05),(math.cos(a)*1.0,math.sin(a),.02),(math.cos(a+.5)*.7,math.sin(a+.5)*.7,.05)]; f.append((b,b+1,b+2,b+3))
    me.from_pydata(v,[],f); ms=[mat(f"h{i}",None,c,.10) for i,c in enumerate(((.10,.15,.40),(.15,.15,.38),(.24,.15,.32)))]; me.materials.append(ms[0])
    for h,(x,y,R) in enumerate(((-.42,.25,.24),(.38,.02,.22),(.05,.66,.22),(-.12,-.3,.2))):
        q=me.copy(); q.materials[0]=ms[h%3]
        for i in range(190):
            z=1-(i+.5)/190; a=i*2.39996; r=math.sqrt(1-z*z); o=bpy.data.objects.new("f",q); d=Vector((math.cos(a)*r,math.sin(a)*r,z+.15)).normalized(); o.matrix_world=Matrix.Translation((x+d.x*R,y+d.y*R*.85,.35+d.z*R*.8))@d.to_track_quat("Z","Y").to_matrix().to_4x4()@Matrix.Rotation(a*3,4,"Z")@Matrix.Scale(R*.17,4); t.sc.collection.objects.link(o)
    return t
J["hydrangea"]=hydra
def litter():
    """sixteen fallen leaves, four by four"""
    P=lambda k,i,c:hsv(plane_leaf(RAW[k],i,.7),to=c,k=.85); L=[P("lime1",31,(.42,.26,.09)),P("lime2",32,(.36,.20,.08)),P("lime0",33,(.50,.36,.10)),P("lime2",34,(.30,.17,.08)),P("lime1",35,(.45,.30,.13)),P("lime6",36,(.40,.34,.11)),P("lime0",37,(.26,.16,.09)),P("lime1",38,(.48,.30,.08)),
       hsv(D["lime0"],to=(.55,.40,.08),k=.6),hsv(D["lime6"],to=(.42,.27,.08),k=.6),hsv(D["lime5"],to=(.35,.21,.08),k=.6),hsv(D["elm2"],to=(.46,.31,.10),k=.4),hsv(D["elm6"],to=(.42,.24,.08),k=.5),hsv(D["elm8"],to=(.38,.25,.10),k=.5),hsv(D["olive9"],to=(.33,.21,.12),k=.6),hsv(D["olive3"],to=(.26,.16,.09),k=.6)]
    leaves["lit"]=L; t=Twig(47,"lit"); s=.40
    for i in range(16): t.leaf((-.75+i%4*.5+(0),.75-i//4*.5-s/2),0,s*(1 if i<8 else .85),t.r.uniform(-.3,.3),t.r.uniform(-.2,.2),.4,.35,i=i)
    # frame of the four by four grid stays where it is
    e=bpy.data.meshes.new("e"); e.from_pydata([(-.985,-.985,-1),(.985,.985,-1)],[],[]); t.sc.collection.objects.link(bpy.data.objects.new("e",e)); return t
J["litter"]=litter
if __name__=="__main__":
    for k in(sys.argv[1:] or J): J[k]().render(k)
