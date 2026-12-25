"""People: Microsoft Rocketbox avatars (MIT) made small enough for a crowd in a browser.
python3 -I pipeline/people.py <rocketbox>/Assets game/assets/people [stage ...]   stages: anim mesh tex pack (default all)
Needs bpy, numpy, scipy, Pillow. Work files go to data/people.
All coordinates that leave this file are the game's: x right, y up, facing -z, metres."""
import sys,os,glob,json,zlib,base64
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ND
R,OUT=sys.argv[1],sys.argv[2]; ST=sys.argv[3:] or ["anim","mesh","tex","pack"]
HERE=os.path.dirname(os.path.abspath(__file__)); W=os.path.join(HERE,"../data/people"); os.makedirs(W,exist_ok=True); os.makedirs(OUT,exist_ok=True)
# folder, woman, which body parts of the clothes are bare besides hands (for the tint mask)
A=[("Adults/Female_Adult_01",1),("Adults/Female_Adult_02",1),("Adults/Female_Adult_09",1),("Adults/Female_Adult_14",1),("Adults/Female_Adult_17",1),("Professions/Business_Female_01",1),("Professions/Business_Female_02",1),
   ("Adults/Male_Adult_01",0),("Adults/Male_Adult_02",0),("Adults/Male_Adult_03",0),("Adults/Male_Adult_04",0),("Adults/Male_Adult_08",0),("Adults/Male_Adult_12",0),("Adults/Male_Adult_14",0)]
B=["Pelvis","Spine","Spine1","Spine2","Neck","Head"]+[s+" "+b for s in "LR" for b in ("Clavicle","UpperArm","Forearm","Hand","Thigh","Calf","Foot","Toe0")]
PAR=[-1,0,1,2,3,4, 3,6,7,8,0,10,11,12, 3,14,15,16,0,18,19,20]
C=np.array([[-1,0,0],[0,0,1],[0,1,0.]])   # Blender (z up, facing -y) to the game
CLIPS={"walk":("xy","walk_neutral",30),"stroll":("xy","walk_stroll_01",30),"idle":("static","idle_neutral_01",10),"look":("static","idle_look_around_01",10),"talk":("static","gestic_talk_neutral_01",10),"listen":("static","gestic_listen_neutral_01",10),"text":("static","cell_phone_textmessage",10),"photo":("static","m_take_picture",10)}
def load(f):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f,use_anim=True)
    return bpy,[o for o in bpy.data.objects if o.type=="ARMATURE"][0]
def rot(M): m=np.array(M.to_3x3()); return m/np.linalg.norm(m,axis=0)
def quat(m):  # rows of rotation matrices to x y z w
    from mathutils import Matrix
    q=Matrix(m.tolist()).to_quaternion(); return [q.x,q.y,q.z,q.w]
def anim():
    out={}
    for s in "fm":
        for k,(kind,n,fps) in CLIPS.items():
            f=f"{R}/Animations/all_animations_max_motextr_{kind}/{n if n[1]=='_' else s+'_'+n}.max.fbx"
            if n[1]=="_" and n[0]!=s: continue
            bpy,a=load(f); sc=bpy.context.scene; act=a.animation_data.action; f0,f1=act.frame_range; pb=[a.pose.bones["Bip01 "+b] for b in B]; fing=[p for p in a.pose.bones if "Finger" in p.name]
            step=30/fps; T=np.arange(f0,f1+.01,step); Q=[];P=[];H=[]
            hlp=bpy.data.objects.get("MotionExtractionHelper"); X=[]
            for t in T:
                sc.frame_set(int(t),subframe=float(t%1)); mw=a.matrix_world
                Q.append([quat(C@rot(mw@p.matrix)@C.T) for p in pb]); P.append(C@np.array((mw@pb[0].matrix).translation)); 
                if hlp: X.append(np.array(hlp.matrix_world.translation))
                if t==T[0]: hand={p.name:rot(p.parent.matrix.inverted()@p.matrix) for p in fing}
            rest=C@np.array((a.matrix_world@a.data.bones["Bip01 Pelvis"].matrix_local).translation)
            Q=np.array(Q); P=np.array(P)
            for i in range(1,len(Q)): Q[i][(Q[i]*Q[i-1]).sum(-1)<0]*=-1
            loop=np.abs((Q[-1]*Q[0]).sum(-1)).min()
            print(s,k,len(T),"loop",round(float(loop),4),"pelvis",P.mean(0).round(3),"rest",rest.round(3),"moved",(X[-1]-X[0]).round(3) if X else None,flush=True)
            np.savez(f"{W}/anim_{s}_{k}.npz",Q=Q,P=P,fps=fps,rest=rest)
            if k=="idle": np.save(f"{W}/hand_{s}.npy",hand,allow_pickle=True)
if "anim" in ST: anim()
# ---- meshes. Atlas of one person, 1024 x 768: clothes left, head top right, hair cards below it. x, y, w, h in pixels; the lost edge keeps neighbours apart.
AW,AH=1024,768; CELL={"body":(4,4,504,760),"head":(516,4,504,504),"opacity":(516,516,504,248)}
TRI=[(5600,"a"),(1600,"b"),(400,"c")]
def tex(p,kind,what="color"):
    f=[x for x in glob.glob(f"{R}/Avatars/{p}/Textures/*_{kind}_{what}.tga") if "glasses" not in x]; return Image.open(f[0]) if f else None
def region(kind,u,v,w):  # what a corner is: 0 skin and shoes, 1 upper clothes, 2 lower, 3 eye, 4 hair card, 5 head. v down
    if kind=="opacity": return 4
    if kind=="head": return 3 if (u-.262)**2+(v-.935)**2<.0049 else 5
    side=u<.335 or u>.665
    if not w:   # the men's pictures are laid out the other way up
        if v<.415 and side: return 2
        return 0 if side and (v>.82 or v>.66 and .17<u<.83) else 1
    if v<.285: return 0 if side else 1
    if side: return 2 if v>.5 else 1
    return 1
def mesh():
    import bpy,mathutils
    for ai,(p,w) in enumerate(A):
        n=os.path.basename(p); bpy,a=load(f"{R}/Avatars/{p}/Export/{n}.fbx"); a.data.pose_position="REST"; bpy.context.view_layer.update()
        o=max((o for o in bpy.data.objects if o.type=="MESH"),key=lambda o:len(o.data.polygons)); mw=a.matrix_world
        bones={b.name:b for b in a.data.bones}; idx={}
        def boss(b):
            while b and b.name[6:] not in B: b=b.parent
            return B.index(b.name[6:]) if b else 0
        for b in a.data.bones: idx[b.name]=boss(b)
        rest=[mw@bones["Bip01 "+b].matrix_local for b in B]; J=np.array([C@np.array(m.translation) for m in rest]); Q=np.array([quat(C@rot(m)@C.T) for m in rest])
        # relaxed fingers, taken from the standing man or woman
        hand=np.load(f"{W}/hand_{'f' if w else 'm'}.npy",allow_pickle=True).item(); D={}
        for b in a.data.bones:
            if "Finger" in b.name:
                r=bones[b.parent.name].matrix_local; loc=r.inverted()@b.matrix_local; par=D.get(b.parent.name,r)
                D[b.name]=par@mathutils.Matrix.LocRotScale(loc.translation,mathutils.Matrix(hand[b.name].tolist()).to_quaternion(),None)
        D={k:m@bones[k].matrix_local.inverted() for k,m in D.items()}
        me=o.data; gn={g.index:g.name for g in o.vertex_groups}; ow=mw.inverted()@o.matrix_world; back=ow.inverted()
        mats=[m.name.split("_")[-1].split(".")[0] for m in me.materials]; print(n,mats,len(me.polygons),end=" ")
        for v in me.vertices:
            s=[(g.weight,gn[g.group]) for g in v.groups if g.weight>0]; t=sum(x for x,_ in s)
            if any(k in D for _,k in s):
                q=ow@v.co; r=mathutils.Vector((0,0,0))
                for x,k in s: r+=((D[k]@q) if k in D else q)*(x/t)
                v.co=back@r
        bpy.context.view_layer.objects.active=o
        for m in list(o.modifiers): o.modifiers.remove(m)
        # weld doubles at seams so that they do not open, keep faces fine
        import bmesh
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); uvl=bm.loops.layers.uv.active
        # inside of the mouth is never seen
        gone=[f for f in bm.faces if mats[f.material_index]=="head" and all(l[uvl].uv.x<.215 and l[uvl].uv.y<.36 for l in f.loops)]; gone+=[f for f in bm.faces if mats[f.material_index]=="glasses"]; bmesh.ops.delete(bm,geom=gone,context="FACES")
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5); bm.to_mesh(me); bm.free(); print("tris",len(me.polygons),end=" ")
        face=o.vertex_groups.new(name="_keep"); hz=(ow@mathutils.Vector((0,0,0))).z
        lid={g.index for g in o.vertex_groups if g.name[6:] not in B and "Finger" not in g.name and g.name!="_keep"}
        front=J[5]
        for v in me.vertices:
            c=C@np.array(mw@ow@v.co); k=.25
            if c[1]>front[1]+.0: k=.75 if c[2]<front[2]-.02 else .45
            face.add([v.index],k,"REPLACE")
        out={"J":J,"Q":Q}; full=len(me.polygons)
        for want,tag in TRI:
            q=o.copy(); q.data=me.copy(); bpy.context.collection.objects.link(q); bpy.context.view_layer.objects.active=q
            if tag=="c":   # far: no loose hair
                b2=bmesh.new(); b2.from_mesh(q.data); bmesh.ops.delete(b2,geom=[f for f in b2.faces if mats[f.material_index]=="opacity"],context="FACES"); b2.to_mesh(q.data); b2.free()
            for _ in range(6):
                have=len(q.data.polygons)
                if have<=want*1.02: break
                m=q.modifiers.new("d","DECIMATE"); m.ratio=want/have; m.use_collapse_triangulate=True
                if tag=="a": m.vertex_group="_keep"; m.invert_vertex_group=True; m.vertex_group_factor=1.
                bpy.ops.object.modifier_apply(modifier="d")
            d=q.data; d.calc_loop_triangles(); uv=d.uv_layers[0].data; M=np.array(mw@ow); MN=np.linalg.inv(M[:3,:3]).T
            V=np.array([v.co for v in d.vertices]); V=(np.c_[V,np.ones(len(V))]@M.T)[:,:3]@C.T; N=np.array([v.normal for v in d.vertices])@MN.T@C.T; N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
            WI=np.zeros((len(V),4),np.uint8); WW=np.zeros((len(V),4),np.uint8)
            for v in d.vertices:
                s=np.zeros(22)
                for g in v.groups:
                    nm=gn.get(g.group)
                    if nm: s[idx[nm]]+=g.weight
                k=np.argsort(-s)[:4]; x=s[k]/s[k].sum(); y=np.floor(x*255); y[0]+=255-y.sum(); WI[v.index]=k; WW[v.index]=y
            key={};VV=[];F=[]
            for t in d.loop_triangles:
                kind=mats[t.material_index]; us=[uv[l].uv for l in t.loops]; cu,cv=sum(u.x for u in us)/3,1-sum(u.y for u in us)/3; rg=region(kind,cu%1,cv%1,w); fl=[np.floor(cu),np.floor(cv)]
                x,y,cw,ch=CELL[kind]; f=[]
                for i,u in zip(t.vertices,us):
                    U=np.clip((x+(u.x-fl[0])*cw)/AW,0,1); T=np.clip((y+(1-u.y-fl[1])*ch)/AH,0,1); k=(i,round(U*8192),round(T*8192),rg)
                    if k not in key: key[k]=len(VV); VV.append((i,U,T,rg))
                    f.append(key[k])
                if len(set(f))==3: F.append(f)
            i=np.array([v[0] for v in VV]); P=V[i]; NN=N[i].copy(); G=np.array([v[3] for v in VV],np.uint8)
            card=G==4; hc=J[5]+[0,.07,-.01]; s=P-hc; s/=np.linalg.norm(s,axis=1)[:,None]+1e-9; NN[card]=s[card]   # hair takes light like the head under it
            out.update({tag+"p":np.round(P*12000).astype(np.int16),tag+"n":np.round(NN*127).astype(np.int8),tag+"u":np.array([[v[1]*65535,v[2]*65535] for v in VV],np.uint16),tag+"g":G,tag+"i":WI[i],tag+"w":WW[i],tag+"f":np.array(F,np.uint16)})
            print(tag,len(F),len(VV),end=" ")
        # soles: heel and ball of each foot
        P=out["ap"]/12000; bi=out["ai"][:,0]; S=[]
        for foot,toe in ((12,13),(20,21)):
            m=(bi==foot)|(bi==toe); q=P[m]; z0,z1=q[:,2].min(),q[:,2].max(); h=q[q[:,2]>z1-.05]; t=q[q[:,2]<z0+.45*(z1-z0)]; S+=[h[h[:,1].argmin()],t[t[:,1].argmin()]]
        out["S"]=np.array(S); print("soles",out["S"][:,1].round(3),"tall",round(float(P[:,1].max()),2),flush=True); np.savez(f"{W}/mesh_{ai}.npz",**out)
if "mesh" in ST: mesh()
# ---- pictures: colour (alpha: loose hair), and normal x, y with the tint mask in blue
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def tex_all():
    FT=np.zeros((768,1024,4),np.uint8); info=[]; prev=[]
    for ai,(p,w) in enumerate(A):
        d=np.load(f"{W}/mesh_{ai}.npz"); im=np.zeros((AH,AW,4),np.float32); nm=np.full((AH,AW,2),.5,np.float32); im[...,3]=1
        for k,(x,y,cw,ch) in CELL.items():
            t=tex(p,k)
            if not t: continue
            c=np.asarray(t.convert("RGBA").resize((cw,ch),Image.LANCZOS),np.float32)/255; big=None
            if k=="opacity":   # colour counts only where there is hair
                src=np.asarray(t.convert("RGBA"),np.float32)/255; wa=np.dstack([src[...,:3]*src[...,3:],src[...,3]]); L=[np.asarray(Image.fromarray(wa[...,i]).resize((cw,ch),Image.BOX)) for i in range(4)]
                al=L[3]; c=np.dstack([L[i]/np.maximum(al,1e-3) for i in range(3)]+[np.clip(al*1.25,0,1)])
            else: c=c.copy(); c[...,3]=1
            im[y:y+ch,x:x+cw]=c; q=tex(p,k,"normal")
            if q and k!="opacity": nm[y:y+ch,x:x+cw]=np.asarray(q.convert("RGB").resize((cw,ch),Image.LANCZOS),np.float32)[...,:2]/255
        # what the triangles use, everything else is filled from its nearest used neighbour
        cov=Image.new("L",(AW,AH)); dr=ImageDraw.Draw(cov); top=Image.new("L",(AW,AH)); dt=ImageDraw.Draw(top); uv=d["au"]/65535*[AW,AH]; g=d["ag"]
        for f in d["af"]:
            P=[tuple(uv[i]) for i in f]; dr.polygon(P,fill=255); dt.polygon(P,fill=int(g[f[0]])+1)
        cov=np.asarray(cov)>0; top=np.asarray(top).astype(int)-1
        x,y,cw,ch=CELL["opacity"]; op=np.zeros_like(cov); op[y-4:,x-4:]=True
        ok=cov.copy(); ok[op]=im[op][:,3]>.5
        body=np.zeros_like(cov); body[:,:512]=True
        for zone in (body,op,~body&~op):
            m=ok&zone
            if m.any():
                i=ND.distance_transform_edt(~m,return_indices=True)[1]; r=zone&~m; a=im[...,3].copy(); im[r]=im[i[0][r],i[1][r]]; nm[r]=nm[i[0][r],i[1][r]]; im[...,3]=np.where(op,a,1)
        im[op&~cov,3]*=0
        # dark roots of the hair cards, meant to be hidden, take the colour of the hair; lashes stay dark
        lab,_=ND.label(ND.binary_dilation(ok&op,iterations=2)); sz=np.bincount(lab.ravel()); big=op&(sz[lab]>900)&(lab>0)&ok
        if big.any() and np.median(im[...,:3].mean(-1)[big])>.3:
            l=im[...,:3].mean(-1); md=np.median(l[big]); im[...,:3]=np.where(op[...,None],im[...,:3]*np.where(np.where(big,l,md)<.6*md,(.6*md)/np.maximum(l,.02),1)[...,None],im[...,:3])
        # tint mask: cloth, not skin, not white collars
        L=lin(np.clip(im[...,:3],0,1)); lum=L@[.2126,.7152,.0722]; chroma=L/(L.sum(-1,keepdims=True)+.004)
        hands=body&(top==0)&((np.arange(AH)[:,None]<190) if w else (np.arange(AH)[:,None]>680))&((np.arange(AW)[None]<80)|(np.arange(AW)[None]>432)); skin=np.median(chroma[hands],0); sl=np.median(lum[hands]); mask=np.zeros((AH,AW)); mean=[]
        for r in (1,2):
            m=body&(top==r); med=np.median(chroma[m],0); ml=np.median(lum[m]); dc=np.linalg.norm(chroma-med,axis=-1)+.10*np.abs(np.log((lum+.004)/(ml+.004))); ds=np.linalg.norm(chroma-skin,axis=-1)+.10*np.abs(np.log((lum+.004)/(sl+.004)))
            good=m&(dc<ds)&(dc<.26); good=ND.binary_opening(ND.binary_closing(good,iterations=2),iterations=1)&m; mask[good]=1; mean.append(float(lum[good].mean()))
        i=ND.distance_transform_edt(~(cov&body),return_indices=True)[1]; mask=np.where(body,mask[i[0],i[1]],0); mask=ND.gaussian_filter(mask,1.2)
        out=im.copy(); out[...,3]=.2+.8*out[...,3]; Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save(f"{OUT}/{ai}.webp",quality=84,alpha_quality=80,method=6)
        N=np.dstack([nm,mask]); half=Image.fromarray((np.clip(N,0,1)*255+.5).astype(np.uint8)).resize((AW//2,AH//2),Image.BOX); half.save(f"{OUT}/{ai}n.webp",quality=82,method=6)
        far=np.dstack([im[...,:3],.5+.5*mask]); FT[ai//4*192:ai//4*192+192,ai%4*256:ai%4*256+256]=np.asarray(Image.fromarray((np.clip(far,0,1)*255+.5).astype(np.uint8)).resize((256,192),Image.BOX))
        info.append({"woman":w,"mean":[round(v,4) for v in mean]}); print(ai,p,mean,os.path.getsize(f"{OUT}/{ai}.webp")//1024,os.path.getsize(f"{OUT}/{ai}n.webp")//1024,flush=True)
        v=im[...,:3]*(.35+.65*mask[...,None]); prev.append(Image.fromarray((np.clip(np.hstack([im[...,:3],v[:,:512]]),0,1)*255).astype(np.uint8)).resize((480,240)))
    Image.fromarray(FT).save(f"{OUT}/far.webp",quality=82,method=6); json.dump(info,open(W+"/info.json","w"))
    S=Image.new("RGB",(1920,960)); [S.paste(q,(i%4*480,i//4*240)) for i,q in enumerate(prev)]; S.save(W+"/preview.jpg",quality=88)
if "tex" in ST: tex_all()
# ---- everything else in one file
def pack():
    arr={}; clips=[]; off=0; Q=[];P=[]
    for f in sorted(glob.glob(W+"/anim_*.npz")):
        d=np.load(f); s,k=os.path.basename(f)[5:-4].split("_"); q,p,fps,rest=d["Q"],d["P"].copy(),int(d["fps"]),d["rest"]; n=len(q); go=0; h=np.median(P0[:,1]) if (P0:=p).size else 1
        if k in("walk","stroll"): go=float(p[0,2]-p[-1,2]); p[:,2]+=go*np.linspace(0,1,n); p[:,2]-=p[:,2].mean()
        clips.append({"sex":s,"name":k,"at":off,"n":n,"fps":fps,"go":round(go,4),"hip":round(float(rest[1]),4)}); off+=n; Q.append(np.round(q*32767).astype(np.int16)); P.append(np.round(p*20000).astype(np.int16))
    arr["Q"]=np.concatenate(Q); arr["P"]=np.concatenate(P); people=json.load(open(W+"/info.json"))
    for i in range(len(A)):
        d=np.load(f"{W}/mesh_{i}.npz")
        for k in d.files:
            v=d[k]; v=v.astype(np.int16) if v.dtype==np.int8 else v; arr[f"{i}{k}"]=v.astype(np.float32) if v.dtype==np.float64 else v
    body=b"";idx={}
    for k,a in arr.items():
        a=np.ascontiguousarray(a); body+=b"\0"*((-len(body))%8); idx[k]=[a.dtype.name,len(body),int(a.size)]; body+=a.tobytes()
    h=json.dumps({"clips":clips,"people":people,"_a":idx},separators=(",",":")).encode(); h+=b" "*((-len(h)-4)%8)
    z=zlib.compress(np.uint32(len(h)).tobytes()+h+body,9)
    with open(OUT+"/people.json","w") as f: f.write('{\n"about":"Bodies, bones and movements of the people, from Microsoft Rocketbox (MIT), made by pipeline/people.py. Typed arrays with a JSON header, deflated, as base64. Read by loadPack in js/lib.js.",\n"licence":'+json.dumps(open(R+"/../LICENSE.md").read().strip())+',\n"pack":"'+base64.b64encode(z).decode()+'"\n}\n')
    print(len(body)//1024,"KB raw",len(z)//1024,"KB",off,"frames")
if "pack" in ST: pack()
