"""Vehicles for the game. Reads CARLA's car meshes (CC BY 4.0, see credits/vehicles.json), takes off badges and wheels,
keeps what can be seen from the street, thins it to three levels, bakes soft shade into the corners and packs it as JSON.
Run: python3 pipeline/vehicles.py <folder with the .uasset files> [names]   needs bpy, numpy, scipy, pillow. Mesh reader: vehicles_uasset.py."""
import sys,os,json,math,zlib,base64
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import vehicles_uasset as ua
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
R='';HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','game','assets','vehicles');TMP=os.environ.get('VEH_TMP','/tmp/cars/build')
C4='Car/4Wheeled/'
# kinds, as js/mods/vehicles.js knows them
PLAIN,PAINT,TAIL,PLATE,ROOF,LENS,GLASS,ROUND,AMBER=0,1,2,4,5,9,11,12,13
DARK=((26,27,29),.62,0);BLACK=((17,18,20),.42,0);RUB=((22,22,23),.92,0);CHR=((196,199,203),.16,1.);SIL=((140,143,148),.34,.75);INT=((52,52,55),.85,0);SEAT=((74,73,74),.92,0);BELT=((12,13,14),.3,0);WHITE=((226,226,220),.3,0)
def F(c,kind=PLAIN): return (kind,*c)
PNT=(PAINT,(255,255,255),.2,0);GL=(GLASS,(14,18,20),.04,0);LN=(LENS,(255,255,255),.06,0);TL=(TAIL,(255,255,255),.1,0);PL=(PLATE,(255,255,255),.45,0)
S=lambda i:f'MaterialSlot_{i}'
CARS=dict(
 leon=dict(src=[C4+'Leon/SM_SeatLeon'],fin={S(0):PNT,S(1):F(CHR),S(2):GL,S(3):F(BLACK),S(4):LN,S(5):LN,S(6):F(CHR),S(9):F(BLACK),S(10):F(INT),S(11):PL,S(12):TL,S(13):F(BLACK)},drop=[(S(6),1),(S(6),2),(S(6),3),(S(6),4)]),
 c3=dict(src=[C4+'Citroen/SM_Citroen_C3'],fin={S(0):GL,S(1):F(DARK),S(2):PNT,S(3):F(DARK),S(4):F(CHR),S(5):F(DARK),S(6):TL,S(7):LN,S(8):F(INT),S(9):F(BLACK),S(12):F(CHR),S(13):LN,S(14):PL},drop=[(S(12),i) for i in(1,2,3,4)]),
 mini=dict(scale=(.93,1,1),src=[C4+'MIni/SM_MiniCooperS'],fin={'WindScreenWiper':F(BLACK),'MiniMat':F(CHR),'MetalMat':F(CHR),'lambert1':F(DARK),'GrillBackground':F(BLACK),'GrillMat':F(CHR),'License':PL,'_RearviewMat':F(DARK),'MirrorMat':F(CHR),'_GlassMat':GL,'BodyworkMat':PNT,'WindowMat':F(BLACK),'RoofMat':(ROOF,(255,255,255),.2,0),'BofyworkDown':F(DARK),'BodyworkEdgeMat':F(BLACK),'EdegeWhite':F(BLACK),'Interior':F(INT),'LightBack':TL,'LightFrontDown':(ROUND,(255,255,255),.08,0),'LightFrontSpot':LN,'LightFrontMiddle':LN,'LightGlass':(ROUND,(255,255,255),.05,0),'FrontCircle':F(CHR)},drop=[('MiniMat',0),('MiniMat',1),('_MetalMat',9),('_MetalMat',10)]),
 a2=dict(src=[C4+'AudiA2/SM_AudiA2'],fin={'GrillMat':F(DARK),'LightFrontMat':LN,'LightGlassFront':LN,'LightBack':TL,'BodyworkMat':PNT,'AudiA2Mat':F(BLACK),'BodyworkDown':F(DARK),'_GlassMat':GL,'_WindowMat':F(BLACK),'Interior':F(INT),'Mirror':F(CHR),'lambert1':F(DARK),'GlassBack':GL,'License':PL,'Wiper':F(BLACK)},drop=[('AudiA2Mat',1),('AudiA2Mat',2)]),
 bmw=dict(scale=(.9,1,.98),src=[C4+'BmwGranTourer/SM_BMWGrandTourer'],fin={'_RearviewMat':PNT,'MirrorRear':F(CHR),'Wiper':F(BLACK),'GrillMat':F(BLACK),'LightGlassFront':LN,'LightBackground':LN,'BodyworkMat':PNT,'_WindowMat':F(BLACK),'GlassEdge':F(CHR),'_GlassMat':GL,'lambert2':F(BLACK),'LightGlassBack':TL,'Interior':F(INT),'BmwMat':F(CHR),'License':PL},drop=[('GlassEdge',6),('GlassEdge',7)]+[('Tourer_BmwMat',i) for i in range(4)]),
 prius=dict(src=[C4+'Toyota_Prius/SK_Toyota_Prius'],fin={'plastiCbLACK':F(BLACK),'Skyblue':F(CHR),'AluminiumBlack':F(BLACK),'AluminiumWhite_Inst':F(CHR),'BodyW':PNT,'GlassInstance':GL,'Material 8':F(BLACK),'Material 9':F(BLACK),'Orange':(AMBER,(220,110,20),.2,0),'LightFrontDown':LN,'aluminium_2':F(SIL),'LightMat':LN,'LicenseP':PL,'LicensePL':PL,'Glass':LN},drop=[('Skyblue',0),('Skyblue',1),('AluminiumBlack',3),('AluminiumBlack',4),('PolishedAluminiumWhite',0),('PolishedAluminiumWhite',1)]),
 etron=dict(src=[C4+'AudiETron/SM_EtronParked'],fin={'LightGlass':LN,'Interior':'T_AudiETron_Details_D','CarExterior':'body:T_AudiETron_Bodywork_D','License':PL,'CarGlass':GL},drop=[('Interior',29)]),
 t2=dict(src=[C4+'ParkedVehicles/VolkswagenT2/SM_VolkswagenT2_2021_Parked'],fin={'Bodywork':PNT,'Interior':'T_T2_2021_Interior_d','Glass':GL},drop=[('Interior',108)],plates=[('Interior',109),('Interior',110)],budget=(7600,3200,1900)),
 sprinter=dict(src=['Truck/Sprinter/SK_Sprinter','Truck/Sprinter/SM_Glass_Sprinter_Ext1','Truck/Sprinter/SM_Sprinter_DoorL','Truck/Sprinter/SM_Sprinter_DoorR','Truck/Sprinter/SM_DoorL_Sprinter_Ext1_DoorL','Truck/Sprinter/SM_DoorR_Sprinter_Ext1_DoorR'],at={2:'Door_L',3:'Door_R'},
   fin={'Bodywork':PNT,'BodyWork':PNT,'Details2':'T_Details2_Sprinter_d','Details1':'T_Details_Sprinter_d','Details_':'T_Details_Sprinter_d','License':PL,'LightGlass':LN,'Glass':GL},drop=[('Details_Sprinter',i) for i in(130,135,136,139,151)]+[('Details2_Sprinter',70)],budget=(6800,4600,1500)),
 rosa=dict(src=['Bus/Mitsubishi_FusoRosa/SK_Mitsubishi_FusoRosa','Bus/Mitsubishi_FusoRosa/Glasses/SM_glass_ext_1_FusoRosa'],scale=(.762,.74,.95),fin={'BodyWork':PNT,'Interior':'T_Interior_FusoRosa_D','License':PL,'Lights':LN,'Glass':GL},drop=[('Interior',i) for i in(160,192,193,206,211,214,220,225)],budget=(7000,4200,2600)),
 vespa=dict(src=['Motorcycle/Vespa/SM_Vespa'],two=True,fin={S(0):F(SIL),S(1):TL,S(2):PNT,S(3):(ROUND,(255,255,255),.1,0),S(4):F((( 40,32,27),.7,0))},drop=[],budget=(2700,3000,0)),
)
def islands(P,T,tol=2e-4):
    u,inv=np.unique(T,return_inverse=True);q=np.round(P[u]/tol).astype(np.int64);_,w=np.unique(q,axis=0,return_inverse=True);t=w.reshape(-1)[inv.reshape(-1,3)]
    n=t.max()+1;a=np.r_[t[:,0],t[:,1]];b=np.r_[t[:,1],t[:,2]];_,l=connected_components(coo_matrix((np.ones(len(a)),(a,b)),(n,n)),directed=False);return np.unique(l[t[:,0]],return_inverse=True)[1].reshape(-1)
_tex={}
def tex(n,uv):
    from PIL import Image
    if n not in _tex:
        import glob,io
        b=open(glob.glob(R+'/**/'+n+'.uasset',recursive=True)[0],'rb').read();_tex[n]=np.asarray(Image.open(io.BytesIO([d for _,d in ua.blocks(b) if d[:4]==b'\x89PNG'][0])).convert('RGB'))[:,:,::-1]
    a=_tex[n];h,w=a.shape[:2];return a[(uv[:,1]%1*h).astype(int)%h,(uv[:,0]%1*w).astype(int)%w]
def read(k):
    """Triangles of one vehicle in game axes: V corners, N corner normals, f finish per triangle, FIN list, bones, wheels"""
    c=CARS[k];V=[];N=[];f=[];FIN=[];bones={}
    def fid(x):
        if x not in FIN:FIN.append(x)
        return FIN.index(x)
    for si,s in enumerate(c['src']):
        p=f'{R}/{s}.uasset';sk='/SK_' in p;m=(ua.skel if sk else ua.load)(p);P=m['P'][:,[1,2,0]].astype(float)/100;P[:,2]*=-1
        if sk:bones={b[0]:np.array([b[2][5],b[2][6],-b[2][4]])/100 for b in m['bones']}
        if si in c.get('at',{}):P=P+bones[c['at'][si]]
        T=m['vi'][m['T']];n=m['N'][m['T']][:,:,[1,2,0]].astype(float);n[:,:,2]*=-1;uv=m['UV'][0][m['T']];fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
        if ((fn*n.mean(1)).sum(1)<0).mean()>.5:T=T[:,::-1];n=n[:,::-1];uv=uv[:,::-1]
        for g in np.unique(m['g']):
            q=m['g']==g;nm=m['slots'][g];key=nm
            t,nn,u=T[q],n[q],uv[q].mean(1);hit=[x for x in c['fin'] if (x==nm if x.startswith('MaterialSlot') else x in nm)]
            if 'icense' in nm.lower() and 'fin' in c:hit=[x for x in c['fin'] if 'icen' in x] or hit
            l=islands(P,t);keep=np.ones(len(t),bool);fi=np.zeros(len(t),int)
            fin=c['fin'][max(hit,key=len)] if hit else None
            if fin is None:
                if k=='prius' or 'yre' in nm or 'heel' in nm or nm in(S(7),S(8),S(10),S(11),S(5)):fin=F(DARK)
                else:print('   no finish for',nm);fin=F(DARK)
            if isinstance(fin,str):
                if fin.startswith('body:'):fi[:]=np.where(tex(fin[5:],u)[:,0]>128,fid(PNT),fid(F(BLACK)))
                else:
                    cc=tex(fin,u).astype(int);cc=np.clip((cc//24)*24+10,8,215)
                    if k=='etron':
                        z=(cc.max(1)>70)&((P[t].mean(1)[:,1]<1.02)&(abs(P[t].mean(1)[:,2])>1.0)|(abs(P[t].mean(1)[:,0]-.02)>.84));cc[z]=(46,47,50)
                    for col in np.unique(cc,axis=0):
                        z=(cc==col).all(1);y=int(col.max());ro=.35 if y>150 else .7;fi[z]=fid((PLAIN,tuple(int(v) for v in col),ro,.6 if y>165 and np.ptp(col)<30 else 0))
            else:fi[:]=fid(fin)
            for a,i in c['drop']:
                if a in nm.replace('_Mat','') or a in nm:keep&=l!=i
            for a,i in c.get('plates',[]):
                if a in nm:fi[l==i]=fid(PL)
            V.append(P[t][keep]);N.append(nn[keep]);f.append(fi[keep])
    V=np.concatenate(V);N=np.concatenate(N);f=np.concatenate(f)
    if 'scale' in c:
        s=np.array(c['scale']);V=V*s;N=N/s;bones={k:v*s for k,v in bones.items()}
    N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9;return V,N,f,FIN
def wheels(k,V,f):
    """Find the round things standing on the road: centre, radius, width. Returns them and the mask of triangles without wheels."""
    l=islands(V.reshape(-1,3),np.arange(len(V)*3).reshape(-1,3));n=l.max()+1;lo=np.full((n,3),9.);hi=np.full((n,3),-9.)
    for q in range(3):np.minimum.at(lo,l,V[:,q]);np.maximum.at(hi,l,V[:,q])
    _,sy,sz=CARS[k].get('scale',(1,1,1));d=hi-lo;ground=lo[:,1].min();cand=[i for i in range(n) if .38<d[i,1]<1.05 and abs(d[i,1]/sy-d[i,2]/sz)<.06*d[i,1]/sy and d[i,0]<.42 and lo[i,1]<.06+max(0,V[:,:,1].min())]
    W=[]
    for i in sorted(cand,key=lambda i:-d[i,1]):
        c=(lo[i]+hi[i])/2
        if all(np.hypot(*(c-w[0])[1:])>.3 or abs(c[0]-w[0][0])>.5 and not CARS[k].get('two') for w in W):W.append([c,d[i,1]/2,d[i,0]])
    out=np.zeros(n,bool)
    for c,r,w in W:out|=(np.hypot(np.maximum(abs(lo[:,1]-c[1]),abs(hi[:,1]-c[1])),0)<r*1.05)&(np.maximum(abs(lo[:,2]-c[2]),abs(hi[:,2]-c[2]))<r*1.05*sz/sy)&(abs((lo[:,0]+hi[:,0])/2-c[0])<w*.9)&(d[:,0]<w*1.3)
    if CARS[k].get('two'):
        m=(f!=-2)
    return W,~out[l]
def bvh(V):
    from mathutils.bvhtree import BVHTree
    return BVHTree.FromPolygons(V.reshape(-1,3).tolist(),np.arange(len(V)*3).reshape(-1,3).tolist())
def seen(V,tree,n=40,low=-.06):
    """Which triangles does a passer-by see: a clear way out to the open from the middle or near any corner of the face."""
    from mathutils import Vector
    D=[]
    for i in range(n*2):
        y=low+(1-low)*((i+.5)/(n*2))**1.4;a=i*2.399963;h=math.sqrt(max(0,1-y*y));D.append(Vector((math.cos(a)*h,y,math.sin(a)*h)))
    c=V.mean(1);fn=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;out=np.zeros(len(V),bool);B=np.array(D);side=B@fn.T
    big=np.linalg.norm(V-c[:,None],axis=2).max(1)>.02
    for i in range(len(V)):
        w=Vector(fn[i])
        for p in ([c[i]]+[V[i,q]*.86+c[i]*.14 for q in range(3)]+[(V[i,q]+V[i,q-1])*.45+c[i]*.1 for q in range(3)] if big[i] else [c[i]]):
            p=Vector(p)
            for j,d in enumerate(D):
                s=side[j,i]
                if abs(s)<.03:continue
                if tree.ray_cast(p+w*(.0015 if s>0 else -.0015),d,9)[0] is None:out[i]=True;break
            if out[i]:break
    return out
def outward(V,tree,n=16):
    """Which triangles have their back to the open: more free ways out behind than in front."""
    from mathutils import Vector
    c=V.mean(1);fn=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;out=np.zeros(len(V),bool)
    for i in range(len(V)):
        m=fn[i];t=np.cross(m,(0,1,0) if abs(m[1])<.9 else (1,0,0));t/=np.linalg.norm(t)+1e-12;b=np.cross(m,t);k=[0,0]
        for q in range(n):
            u=(q+.5)/n;a=q*2.399963;r=math.sqrt(u);h=math.sqrt(1-u);e=t*(r*math.cos(a))+b*(r*math.sin(a))
            for g in(0,1):
                w=m*(-1 if g else 1);k[g]+=tree.ray_cast(Vector(c[i]+w*.003),Vector(e+w*h),6)[0] is None
        out[i]=k[1]>k[0]
    return out
def thin(V,f,target,name='m'):
    """Collapse edges until about target triangles are left. Seams between equal places are closed first."""
    import bpy
    if target<=0:return V[:0],f[:0]
    q=np.round(V.reshape(-1,3)/1e-4).astype(np.int64);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);P=V.reshape(-1,3)[ix];T=inv.reshape(-1,3);ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]);T=T[ok];f=f[ok]
    if len(T)<=target*1.03:return P[T],f
    me=bpy.data.meshes.new(name);me.from_pydata(P.tolist(),[],T.tolist());n=f.max()+1
    at=me.attributes.new('fin','INT','FACE')
    if len(me.polygons)!=len(T):raise SystemExit('lost faces')
    at.data.foreach_set('value',f.astype(np.int32))
    for i in range(min(n,200)):me.materials.append(bpy.data.materials.get(f'm{i}') or bpy.data.materials.new(f'm{i}'))
    me.polygons.foreach_set('material_index',f.astype(np.int32));o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    d=o.modifiers.new('d','DECIMATE');d.ratio=target/len(T);d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles();n=len(e.loop_triangles);t=np.empty(n*3,np.int32);e.loop_triangles.foreach_get('vertices',t);co=np.empty(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',co);pi=np.empty(n,np.int32);e.loop_triangles.foreach_get('polygon_index',pi);mi=np.empty(len(e.polygons),np.int32);e.polygons.foreach_get('material_index',mi)
    r=co.reshape(-1,3)[t.reshape(-1,3)].astype(float),mi[pi].astype(int);bpy.data.objects.remove(o);bpy.data.meshes.remove(me);return r
def normals(V,f,V0,N0,f0,tree,crease=.55):
    """Normals read back from the full mesh, near each corner on the same face side, so thin meshes shade like the original."""
    from mathutils import Vector
    fn=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;c=V.mean(1);out=np.empty_like(V)
    for i in range(len(V)):
        for q in range(3):
            p=V[i,q]*.9+c[i]*.1;h=tree.find_nearest(Vector(p));n=fn[i]
            if h[2] is not None and h[3]<.06:
                a,b,d=V0[h[2]];v0,v1,v2=b-a,d-a,np.array(h[0])*.0+np.array(tree.find_nearest(Vector(V[i,q]*.985+c[i]*.015))[0] if 0 else h[0])-a
                d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;dn=d00*d11-d01*d01
                if abs(dn)>1e-16:
                    v=min(max((d11*d20-d01*d21)/dn,0),1);w=min(max((d00*d21-d01*d20)/dn,0),1);m=N0[h[2]][0]*max(0,1-v-w)+N0[h[2]][1]*v+N0[h[2]][2]*w;s=m@fn[i]
                    if s<0:m=-m;s=-s
                    if s>crease*np.linalg.norm(m):n=m
            out[i,q]=n
    # corners that share a place and nearly a direction share the normal
    P=np.round(V.reshape(-1,3)/2e-4).astype(np.int64);_,inv=np.unique(P,axis=0,return_inverse=True);inv=inv.reshape(-1);N=out.reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;order=np.argsort(inv);res=N.copy();st=np.r_[0,np.flatnonzero(np.diff(inv[order]))+1,len(order)]
    for a,b in zip(st[:-1],st[1:]):
        ix=order[a:b]
        if len(ix)>1:g=N[ix];m=(g@g.T)>.8;s=m.astype(float)@g;res[ix]=s/(np.linalg.norm(s,axis=1,keepdims=True)+1e-9)
    return res.reshape(V.shape)
def shade(V,N,tree,n=44,far=1.1,ground=True):
    """Ambient light per corner, 0..1"""
    from mathutils import Vector
    P=V.reshape(-1,3);M=N.reshape(-1,3);key=np.c_[np.round(P/1e-3),np.round(M*6)].astype(np.int64);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);c=np.repeat(V.mean(1),3,0);out=np.empty(len(ix))
    for j,i in enumerate(ix):
        m=M[i];g=c[i]-P[i];p=P[i]+g*min(.34,.09/(np.linalg.norm(g)+1e-6))+m*.004;t=np.cross(m,(0,1,0) if abs(m[1])<.9 else (1,0,0));t/=np.linalg.norm(t);b=np.cross(m,t);s=0
        for q in range(n):
            u=(q+.5)/n;a=q*2.399963;r=math.sqrt(u);d=t*(r*math.cos(a))+b*(r*math.sin(a))+m*math.sqrt(1-u);h=tree.ray_cast(Vector(p),Vector(d),far)
            if h[0] is None:
                if ground and d[1]<0 and p[1]/-d[1]<2.2:s+=.45
                else:s+=1
            else:s+=.55*(h[3]/far)
        out[j]=s/n
    a=out[inv.reshape(-1)]
    # a corner takes the lightest value found around it, so skin tucked under trim does not smear
    key=np.c_[np.round(P/3e-4),np.round(M*2.5)].astype(np.int64);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.reshape(-1);m=np.zeros(inv.max()+1);np.maximum.at(m,inv,a);return m[inv].reshape(-1,3)
def lampuv(V,f,FIN):
    """Lay the lamp pictures over each lens: u from the middle of the car outwards, v upwards"""
    UV=np.zeros((len(V),3,2));z=(f>=0)&np.isin([FIN[i][0] for i in f],(LENS,TAIL,ROUND,PLATE))
    if not z.any():return UV
    ix=np.flatnonzero(z);v=V[ix];l=islands(v.reshape(-1,3),np.arange(len(v)*3).reshape(-1,3),1e-3)
    for i in range(l.max()+1):
        m=l==i;p=v[m].reshape(-1,3);lo,hi=p.min(0),p.max(0);k=FIN[f[ix[m][0]]][0]
        if k==PLATE or (lo[0]<-.1 and hi[0]>.1):u=(p[:,0]-lo[0])/(hi[0]-lo[0]+1e-6);u=u if k!=PLATE or hi[2]>0 else 1-u
        else:
            e=np.array([hi[0]-lo[0],hi[2]-lo[2]]);e/=np.linalg.norm(e)+1e-6;s=np.sign(lo[0]+hi[0]);g=abs(p[:,0])*e[0]+(1 if lo[2]>0 else -1)*-p[:,2]*e[1];u=(g-g.min())/(np.ptp(g)+1e-6)
        if k==TAIL and lo[0]<-.1 and hi[0]>.1:u=abs(u-.5)*2
        w=(p[:,1]-lo[1])/(hi[1]-lo[1]+1e-6);uv=np.c_[u,w]
        UV[ix[m]]=uv.reshape(-1,3,2)
    return UV
def pack(name,out,V,N,UV,A,f,s):
    """Weld equal corners; order triangles for the zip"""
    n=len(V)*3;P=np.round(V.reshape(-1,3)/s*32767).astype(np.int16);M=np.round(np.nan_to_num(N.reshape(-1,3))*127).astype(np.int8);U=np.round(UV.reshape(-1,2)*255).clip(0,255).astype(np.uint8);a=(np.round(A.reshape(-1).clip(0,1)*31)*8).clip(0,255).astype(np.uint8);k=np.repeat(f,3).astype(np.uint8)
    # normals 4 steps coarser are invisible and zip better
    M=(np.round(M/2.).clip(-63,63)*2).astype(np.int8)
    row=np.c_[P,M,U,a,k].astype(np.int32);_,ix,inv=np.unique(row,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);order=np.argsort(ix);rank=np.empty(len(ix),int);rank[order]=np.arange(len(ix));ix=ix[order];I=rank[inv]
    I=I.reshape(-1,3);I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
    d=lambda x:np.diff(x,axis=0,prepend=x[:1]*0)
    out[name+'P']=d(P[ix].astype(np.int32)).astype(np.int16).T.reshape(-1);out[name+'N']=d(M[ix].astype(np.int32)).astype(np.uint8).T.reshape(-1);out[name+'U']=d(U[ix].astype(np.int32)).astype(np.uint8).T.reshape(-1);out[name+'A']=d(a[ix].astype(np.int32)[:,None]).astype(np.uint8).reshape(-1);out[name+'K']=k[ix]
    j=I.reshape(-1).astype(np.int64);out[name+'I']=(d(j[:,None]).astype(np.int64)%65536).astype(np.uint16).reshape(-1);return len(ix),len(I)
def write(path,head,arrs,about):
    A={};b=b''
    for k,a in arrs.items():
        while len(b)%4:b+=b'\0'
        A[k]=[a.dtype.name,len(b),len(a)];b+=a.tobytes()
    h=json.dumps({**head,'_a':A},separators=(',',':')).encode();h+=b' '*(-(len(h))%4);raw=np.uint32(len(h)).tobytes()+h+b;z=zlib.compress(raw,9)
    with open(path,'w') as w:w.write('{\n"about":'+json.dumps(about)+',\n"pack":"'+base64.b64encode(z).decode()+'"\n}\n')
    return os.path.getsize(path)
def build(k):
    import time;t0=time.time();c=CARS[k];V,N,f,FIN=read(k);W,keep=wheels(k,V,f)
    if not c.get('two'):V,N,f=V[keep],N[keep],f[keep]
    else:W=sorted(W,key=lambda w:w[0][2])
    print(k,'read',len(V),'wheels',[(w[0].round(2).tolist(),round(w[1],3),round(w[2],2)) for w in W],flush=True)
    K=np.array([x[0] for x in FIN])
    # glass low down near an end is a lamp
    if not c.get('two'):
        g=np.flatnonzero(np.isin(K[f],(GLASS,)));l=islands(V[g].reshape(-1,3),np.arange(len(g)*3).reshape(-1,3),1e-3);zl,zh=V[:,:,2].min(),V[:,:,2].max()
        for i in range(l.max()+1):
            p=V[g[l==i]].reshape(-1,3);b=p.max(0)
            if k=='prius' and p[:,0].min()<-.4 and b[0]>.4 and b[1]<1.25 and b[2]>zh-.6: # the low rear pane has nothing behind it
                x=(PLAIN,(16,18,21),.08,0)
                if x not in FIN:FIN.append(x)
                f[g[l==i]]=FIN.index(x);continue
            if (p[:,0].min()>-.4 or b[0]<.4) and b[1]<1.13*(1.15 if k=='rosa' else 1) and (b[2]<zl+1.2 or p[:,2].min()>zh-1.2):
                x=(TAIL if b[2]>0 else ROUND if k=='t2' else LENS,(255,255,255),.06,0)
                if x not in FIN:FIN.append(x)
                f[g[l==i]]=FIN.index(x)
        K=np.array([x[0] for x in FIN])
        # every lens at the back is red
        for i in range(len(FIN)):
            if FIN[i][0]==LENS:
                m=(f==i)&(V[:,:,2].mean(1)>0)
                if m.any():
                    if TL not in FIN:FIN.append(TL)
                    f[m]=FIN.index(TL)
        K=np.array([x[0] for x in FIN])
    # plates of European size
    pz=np.flatnonzero(K[f]==PLATE)
    if len(pz):
        l=islands(V[pz].reshape(-1,3),np.arange(len(pz)*3).reshape(-1,3),1e-3)
        for i in range(l.max()+1):
            q=pz[l==i];p=V[q].reshape(-1,3);a,b=p.min(0),p.max(0);m=(a+b)/2;sc=np.array([.5/(b[0]-a[0]),.11/(b[1]-a[1]),1]);cx=0 if abs(m[0])<.12 else m[0];V[q]=(V[q]-m)*sc+[cx,m[1],m[2]+(.004 if m[2]>0 else -.004)]
    f=f.copy();win=K[f]==GLASS
    full=bvh(V);solid=bvh(V[~win]);ext=seen(V,full)|win;ins=np.zeros(len(V),bool);r=~ext;ins[np.flatnonzero(r)]=seen(V[r],solid) if r.any() else False
    if c.get('two'):ext[:]=True;ins[:]=False
    x=np.flatnonzero(ext&~win);x=x[outward(V[x],full)];V[x]=V[x][:,::-1];N[x]=-N[x][:,::-1];print('  turned',len(x),flush=True)
    body=ext&~win;paint=body&np.isin(K[f],(PAINT,ROOF));lamp=body&np.isin(K[f],(LENS,TAIL,ROUND,PLATE,AMBER));trim=body&~paint&~lamp;b=c.get('budget',(6700,2300,1600))
    print('  seen',ext.sum(),'inside',ins.sum(),'paint',paint.sum(),'trim',trim.sum(),'lamps',lamp.sum(),'glass',win.sum(),round(time.time()-t0),'s',flush=True)
    mk=lambda m,t:thin(V[m],f[m],t) if m.any() else (V[:0],f[:0])
    L0=[mk(paint,b[0]),mk(trim,b[1]),mk(lamp,900),mk(ins,b[2])];g0=mk(win,700)
    # the inside stays clear of the skin after thinning
    if len(L0[3][0]):
        v=L0[3][0];zl,zh=V[ext][:,:,2].min(),V[ext][:,:,2].max();hx=np.percentile(abs(V[ext][:,:,0]),97);v[:,:,0]=np.clip(v[:,:,0]*.965,-hx+.1,hx-.1);lowz=v[:,:,1]<1.02;v[:,:,2]=np.where(lowz,np.clip(v[:,:,2],zl+.5,zh-.24),v[:,:,2]*.985)
    v0=np.concatenate([x[0] for x in L0]);f0=np.concatenate([x[1] for x in L0]);two=c.get('two')
    l1=thin(V[ext],f[ext],1500 if two else 2700);big=ext&~trim if not two else ext;l2=thin(V[big],f[big],260 if two else 430)
    base=W[0][0][1]-W[0][1] if W else 0;res={}
    # middle of the car, standing on its tyres
    zc=(V[ext][:,:,2].min()+V[ext][:,:,2].max())/2;off=np.array([0,base,zc]);ref=[bvh(V[ext]),V[ext],N[ext],f[ext]];inn=[bvh(V[ins]),V[ins],N[ins],f[ins]] if ins.any() else None
    arr={};sc=max(abs(V).max(),2.);head={}
    ao=bvh(V[ext|ins])
    for nm,v,ff in(('a',v0,f0),('g',*g0),('b',*l1),('c',*l2)):
        if not len(v):continue
        if nm!='g':
            x=np.arange(len(v)-(len(L0[3][0]) if nm=='a' else 0));x=x[outward(v[x],bvh(v))];v[x]=v[x][:,::-1]
        if nm=='a' and inn:
            q=np.arange(len(v))>=len(v)-len(L0[3][0]);n=np.empty_like(v);n[~q]=normals(v[~q],ff[~q],*ref[1:],ref[0]) ;n[q]=normals(v[q],ff[q],*inn[1:],inn[0])
        else:n=normals(v,ff,*ref[1:],ref[0],crease=.55 if nm!='c' else .3)
        a=shade(v,n,ao) if nm!='g' else np.ones(v.shape[:2]);z=np.isin(K[ff],(PAINT,ROOF))[:,None]&(v[:,:,1]-base>.42);a=np.where(z,np.maximum(a,.5),a);uv=lampuv(v,ff,FIN);head[nm]=pack(nm,arr,v-off,n,uv,a,ff,sc);print('  ',nm,head[nm],round(time.time()-t0),'s',flush=True)
    e=V[ext]-off;hw=np.percentile(abs(e[(e[:,:,1].mean(1)>.35)&(e[:,:,1].mean(1)<.85)][:,:,0]),99.5);H=dict(s=sc,fin=[[x[0],*x[1],x[2],x[3]] for x in FIN],half=[round(float(hw),3),round(float(abs(e[:,:,2]).max()),3)],h=round(float(e[:,:,1].max()),3),ends=[round(float(e[:,:,2].min()),3),round(float(e[:,:,2].max()),3)],w=[[*(np.round(w[0]-off,3).tolist()),round(w[1],3),round(w[2],3)] for w in W])
    os.makedirs(TMP,exist_ok=True);np.savez(f'{TMP}/{k}.npz',head=json.dumps(H),**arr);print('  half',H['half'],'h',H['h'],'zip',len(zlib.compress(b''.join(a.tobytes() for a in arr.values()),9))//1024,'kB',flush=True)
def join(names):
    head={};arr={}
    for k in names:
        z=np.load(f'{TMP}/{k}.npz');head[k]=json.loads(str(z['head']))
        for a in z.files:
            if a!='head':arr[k+'.'+a]=z[a]
    os.makedirs(OUT,exist_ok=True);print('models.json',write(OUT+'/models.json',dict(cars=head),arr,"Vehicle meshes from CARLA (CC BY 4.0), reworked: positions, normals, lamp uv, shade, finish and indices as differences, deflated, base64. Made by pipeline/vehicles.py, read in js/mods/vehicles.js.")//1024,'kB')
if __name__=='__main__':
    R=sys.argv[1]+'/Static' if os.path.isdir(sys.argv[1]+'/Static') else sys.argv[1]
    a=sys.argv[2:]
    if a[:1]==['join']:join(a[1:] or [k for k in CARS if os.path.exists(f'{TMP}/{k}.npz')])
    else:
        import bpy;bpy.ops.wm.read_factory_settings(use_empty=True)
        for k in a or CARS:build(k)
