"""Gloved hands for the bike: takes the rigged generic hand of the WebXR input profiles (MIT), closes it round
a grip (and, as a second shape, over a brake lever), smooths it, and paints leather with seams in its own UVs.
usage: python3 -I pipeline/bike_hands.py path/to/generic-hand/right.glb game/assets/bike"""
import os,sys,json,struct,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N, optimize as O
src,out=sys.argv[1:3]
R=.0165                      # radius of the grip
d=open(src,'rb').read();n=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+n]);b=d[28+n:]
def acc(i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];t={5126:'f4',5123:'u2',5121:'u1'}[a['componentType']]
  return np.frombuffer(b,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
P,UV,JI,W,F,IB=acc(0).astype(float),acc(2).astype(float),acc(3).astype(int),acc(4).astype(float),acc(5).reshape(-1,3).astype(int),acc(6).reshape(-1,4,4).transpose(0,2,1).astype(float)
names=[J['nodes'][k]['name'] for k in J['skins'][0]['joints']];ix={k:i for i,k in enumerate(names)}
B=np.linalg.inv(IB)          # joints at rest
for i in range(len(B)):u,_,v=np.linalg.svd(B[i,:3,:3]);B[i,:3,:3]=u@v
fing=lambda f:[ix[f+'-metacarpal'] if f=='thumb' else ix[f+'-finger-metacarpal']]+[ix[(f if f=='thumb' else f+'-finger')+s] for s in (['-phalanx-proximal','-phalanx-distal','-tip'] if f=='thumb' else ['-phalanx-proximal','-phalanx-intermediate','-phalanx-distal','-tip'])]
FN=['index','middle','ring','pinky'];FI={f:fing(f) for f in FN+['thumb']}
# hand frame: x to the little finger, y out of the back, -z along the fingers, origin at the middle knuckle
o=B[FI['middle'][1],:3,3];z=B[ix['wrist'],:3,3]-o;z/=np.linalg.norm(z);x=B[FI['pinky'][1],:3,3]-B[FI['index'][1],:3,3];x-=z*(x@z);x/=np.linalg.norm(x);y=np.cross(z,x)
print('back of hand agrees',y@B[FI['middle'][1],:3,1])
H=np.eye(4);H[:3,:3]=np.stack([x,y,z],1);H[:3,3]=o;Hi=np.linalg.inv(H);B=Hi@B;P=P@Hi[:3,:3].T+Hi[:3,3]
def rot(a,ax):
  c,s=np.cos(a),np.sin(a);M=np.eye(4);i,j=[(1,2),(2,0),(0,1)][ax];M[i,i]=M[j,j]=c;M[i,j]=-s;M[j,i]=s;return M
T=np.radians(13);AX=np.array([np.cos(T),0,np.sin(T)])        # the grip lies slightly across the palm
AO=np.array([0,-(R+.0145),.009])
def dist(p,o=AO,a=AX):q=p-o;return np.linalg.norm(q-np.outer(q@a,a),axis=-1)
seg=lambda a,b:a+(b-a)*np.linspace(.15,1,9)[:,None]
def finger(f,cyl,stop,first=None):
  j=FI[f];G=np.linalg.inv(B[j[0]]);L=[np.linalg.inv(B[j[k]])@B[j[k+1]] for k in range(4)];M=B[j[0]]@L[0];M=M.copy();res=[]
  # bring the fingers together, square to the grip
  dr=M[:3,:3]@[0,0,-1];per=np.array([AX[2],0,-AX[0]]);yaw=np.arctan2(np.cross(dr*[1,0,1],per)[1],dr*[1,0,1]@per);M[:3,:3]=rot(yaw*.72,1)[:3,:3]@M[:3,:3]
  def go(v):
    m=M;r=[]
    for k in range(3):m=m@rot(-v[k],0);r.append(m);m=m@L[k+1]
    return r+[m]
  want=np.radians(first or [52,82,50])
  def cost(v):
    p=[q[:3,3] for q in go(v)];c=0
    for k in range(3):e=dist(seg(p[k],p[k+1]),*cyl).min()-stop[k];c+=e*e*(5e4 if e<0 else 5e3)*(1 if not first or k else 0)
    return c+np.sum((v-want)**2)*.8
  best=O.minimize(cost,want,method='Nelder-Mead',options=dict(maxiter=3000)).x;g_=go(best);res=[(j[k+1],g_[k],round(float(np.degrees(best[k])))) for k in range(3)];M=g_[3]
  res.append((j[4],M,0));print(f,[r[2] for r in res]);return res
def thumb(axial):
  j=FI['thumb'];L=[np.linalg.inv(B[j[k]])@B[j[k+1]] for k in range(3)];rt=.0098
  def go(v):A=B[j[0]]@rot(v[0],1)@rot(v[1],0)@rot(v[2],2);C=A@L[0]@rot(v[3],0)@rot(v[5],1);D=C@L[1]@rot(v[4],0);return A,C,D,D@L[2]
  up=np.array([0,1.,0]);fw=np.cross(up,AX)
  def cost(v):
    m=go(v);p=[k[:3,3] for k in m];c=0
    for s in (seg(p[1],p[2]),seg(p[2],p[3])):q=dist(s)-(R+rt);c+=np.sum(np.minimum(q,0)**2)*4e5
    c+=(dist(p[2][None])[0]-R-rt)**2*1e5+(dist(p[3][None])[0]-R-rt)**2*2e5
    q=p[3]-AO;ang=np.arctan2(q@fw,-(q@up));c+=(ang-.75)**2*1.6+((q@AX)-axial)**2*6e3
    return c+np.sum((np.array(v)*[1,1,1.6,.8,.7,2.5])**2)*.16
  best=min((O.minimize(cost,s,method='Nelder-Mead',options=dict(maxiter=6000,maxfev=9000,xatol=1e-4)) for s in ([0]*6,[.4,-.4,0,-.4,-.6,0],[-.4,-.4,0,-.4,-.6,0],[0,-.8,.4,-.5,-.5,0],[.5,.4,-.4,-.3,-.5,0])),key=lambda r:r.fun)
  print('thumb',best.fun,np.degrees(best.x).round());return list(zip(j,go(best.x)))
rf=dict(index=.0088,middle=.009,ring=.0086,pinky=.0078)
grip={f:finger(f,(AO,AX),[R+rf[f]]*3) for f in FN}
inner=(B[FI['index'][1],:3,3]-AO)@AX-.0195;TH=thumb(inner)
def pose(parts):
  M=B.copy()
  for r in parts:
    for t in r:M[t[0]]=t[1]
  S=M@np.linalg.inv(B);return np.einsum('vk,vkij,vj->vi',W,S[JI],np.c_[P,np.ones(len(P))])[:,:3]
LO=AO+np.array([.0,-.004,-.042]);LA=np.array([1,0,0.05]);LA/=np.linalg.norm(LA)     # lever when pulled
brake=dict(grip);
for f,a in (('index',16),('middle',22)):brake[f]=finger(f,(LO,LA),[.0133]*3,[a,48,38])
A=pose(list(grip.values())+[TH]);C=pose(list(brake.values())+[TH])
# weld, drop the lid at the wrist
key=np.unique(P.round(6),axis=0,return_inverse=True)[1].ravel();m=key.max()+1;first=np.zeros(m,int);first[key]=np.arange(len(P))
lid=np.all((UV[F,0]>.165)&(UV[F,0]<.295)&(UV[F,1]>.12)&(UV[F,1]<.21),axis=1);F=F[~lid];print('lid',lid.sum())
VX=np.concatenate([A[first],C[first],P[first]],1);T3=key[F];TU=UV[F]
def loop(V,T,U):
  E={}
  for t,(a,b,c) in enumerate(T):
    for p,q,r in((a,b,c),(b,c,a),(c,a,b)):E.setdefault((min(p,q),max(p,q)),[]).append(r)
  nv=len(V);id={e:nv+i for i,e in enumerate(E)};X=np.zeros((nv+len(E),V.shape[1]));nb=[set() for _ in range(nv)];bd=[[] for _ in range(nv)]
  for (p,q),o in E.items():
    nb[p].add(q);nb[q].add(p);X[id[p,q]]=(V[p]+V[q])*.375+(V[o[0]]+V[o[1]])*.125 if len(o)==2 else (V[p]+V[q])/2
    if len(o)==1:bd[p].append(q);bd[q].append(p)
  for i in range(nv):
    if bd[i]:X[i]=V[i]*.75+sum(V[k] for k in bd[i])*.125 if len(bd[i])==2 else V[i];continue
    k=len(nb[i])
    if not k:continue
    be=(.625-(.375+.25*np.cos(2*np.pi/k))**2)/k;X[i]=V[i]*(1-k*be)+be*sum(V[q] for q in nb[i])
  T2=[];U2=[]
  for (a,b,c),(u,v,w) in zip(T,U):
    e=lambda p,q:id[min(p,q),max(p,q)];ab,bc,ca=e(a,b),e(b,c),e(c,a);uv,vw,wu=(u+v)/2,(v+w)/2,(w+u)/2
    T2+=[(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)];U2+=[(u,uv,wu),(uv,v,vw),(wu,vw,w),(uv,vw,wu)]
  return X,np.array(T2),np.array(U2)
def norm(V,T):
  k=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);q=np.zeros_like(V)
  for i in range(3):np.add.at(q,T[:,i],k)
  return q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-12)
V2,T2,U2=loop(VX,T3,TU);S=[V2[:,:3].copy(),V2[:,3:6].copy()]
RP=V2[:,6:9];up_=norm(RP,T2)[:,1]
def bump():
  h=np.zeros(len(RP));ks=[B[FI[f][1],:3,3] for f in FN];on=np.clip(up_*1.6,0,1)
  for f,k in zip(FN,ks):
    q=(RP-k)*[1.25,.35,.95];h+=on*.0030*np.exp(-(np.linalg.norm(q,axis=1)/.0088)**2)          # knuckle
    for i,(a,w) in enumerate(((.0014,.0065),(.0009,.0055))):
      j=B[FI[f][2+i],:3,3];h+=on*a*np.exp(-(np.linalg.norm((RP-j)*[1,.4,1],axis=1)/w)**2)       # finger joints
    e=k+[(-k[0]+.004)*.35,0,.055];p=RP[:,[0,2]];a_,e_=k[[0,2]],e[[0,2]];t=np.clip((p-a_)@(e_-a_)/((e_-a_)@(e_-a_)),0,1);D=np.linalg.norm(p-a_-t[:,None]*(e_-a_),axis=1);h+=on*.0011*np.exp(-(D/.004)**2)*(1-t)   # tendons
  for a,b in zip(ks,ks[1:]):m=(a+b)/2+[0,0,-.004];h-=on*.0022*np.exp(-(np.linalg.norm((RP-m)*[1.6,.3,.62],axis=1)/.0062)**2)   # dips between them
  return h[:,None]
BU=bump()
for i in (0,1):
  S[i]+=norm(S[i],T2)*(.0013+BU)                                   # leather is thicker than skin
  for _ in range(3):
    q=S[i]-AO;al=q@AX;r=q-np.outer(al,AX);l=np.linalg.norm(r,axis=1,keepdims=True);c=(l[:,0]<R+.0004)&(l[:,0]>.002);S[i][c]=(AO+np.outer(al,AX)+r/np.maximum(l,1e-9)*(R+.0004))[c]
Nn=[norm(s,T2) for s in S]
# corners with their own uv
cor=np.c_[T2.reshape(-1),(U2.reshape(-1,2)*65535).round()].astype(int);un,inv=np.unique(cor,axis=0,return_inverse=True);inv=inv.ravel().reshape(-1,3);vi=un[:,0]
# into the grip's own frame: x along the grip outwards, y up, origin on its axis under the middle knuckle
Rg=np.stack([AX,[0,1,0],np.cross(AX,[0,1,0])],1);g=lambda v:(v-AO)@Rg
wr=g(B[ix['wrist'],:3,3]);wrd=(Rg.T@(B[ix['wrist'],:3,:3]@[0,0,1]))
q16=lambda v:np.clip(np.round(v/.16*32767),-32767,32767).astype('<i2');q8=lambda v:np.round((v@Rg)*127).astype('i1')
blob=b''.join(x.tobytes() for x in (q16(g(S[0])[vi]),q16((g(S[1])-g(S[0]))[vi]),un[:,1:].astype('<u2'),inv.astype('<u2'),q8(Nn[0])[vi],q8(Nn[1])[vi]))
open(out+'/hand.bin','wb').write(np.array([len(vi),inv.size],'<u4').tobytes()+blob);import base64;json.dump({'about':'Glove mesh: counts, then positions, uv, indices and normals, as base64. Read in js/mods/bike.js.','pack':base64.b64encode(np.array([len(vi),inv.size],'<u4').tobytes()+blob).decode()},open(out+'/hand.json','w'),separators=(',',':'));os.remove(out+'/hand.bin')
print('verts',len(vi),'tris',len(inv),'bytes',len(blob),'wrist',wr.round(4).tolist(),wrd.round(3).tolist())
print('lever axis in grip frame',((LO-AO)@Rg).round(4).tolist(),(LA@Rg).round(3).tolist())
# ---------- leather
Z=1024;pos=np.zeros((Z,Z,3));cov=np.zeros((Z,Z),bool);ins=np.zeros((Z,Z),bool)
yy,xx=np.mgrid[0:Z,0:Z]+.5
for t in F:
  q=UV[t]*Z;lo=np.maximum(np.floor(q.min(0)).astype(int)-1,0);hi=np.minimum(np.ceil(q.max(0)).astype(int)+1,Z);X,Y=xx[lo[1]:hi[1],lo[0]:hi[0]],yy[lo[1]:hi[1],lo[0]:hi[0]]
  (a,b),(c,d_),(e,f)=q;D=(d_-f)*(a-e)+(e-c)*(b-f)
  if abs(D)<1e-9:continue
  u=((d_-f)*(X-e)+(e-c)*(Y-f))/D;v=((f-b)*(X-e)+(a-e)*(Y-f))/D;w=1-u-v;k=(u>-.02)&(v>-.02)&(w>-.02);s=pos[lo[1]:hi[1],lo[0]:hi[0]];s[k]=(u[...,None]*P[t[0]]+v[...,None]*P[t[1]]+w[...,None]*P[t[2]])[k];ins[lo[1]:hi[1],lo[0]:hi[0]]|=k
ed,near=N.distance_transform_edt(ins,return_indices=True);_,near=N.distance_transform_edt(~ins,return_indices=True);pos=pos[near[0],near[1]]
lab,_=N.label(ins);rs=np.random.RandomState(4)
ed=N.gaussian_filter(ed,1.2);mm=.21                                # about a fifth of a millimetre to the texel
noise=lambda s:(lambda a:(a-a.mean())/a.std())(N.gaussian_filter(rs.randn(Z,Z),s,mode='wrap'))
# pebbled grain: cells
pt=rs.rand(26000,2)*Z;im=np.ones((Z,Z),bool);im[pt[:,1].astype(int),pt[:,0].astype(int)]=False;cell=N.distance_transform_edt(im);cell=N.gaussian_filter(np.clip(cell,0,5),.7)
h=-.16*cell+.10*noise(1.3)+.35*noise(9)
def line(D,w):return np.exp(-(D/w)**2)
# seam round every edge of the two leather halves, with a stitched row beside it
gx,gy=np.gradient(ed);wristcut=pos[...,2]>.085
h+=-2.6*line(ed-1,3.2)+1.3*line(ed-8,3.5)-.9*line(ed-14,1.6)
def stitches(D,along,at,period=11,w=1.9):
  s=(np.abs((along/period)%1-.5)<.36);return line(D-at,w)*s
# a coordinate along the edge: angle of the border walk
lbl=np.zeros((Z,Z));import math
from collections import deque
edge=ins&~N.binary_erosion(ins);co=np.full((Z,Z),-1.);todo=set(map(tuple,np.argwhere(edge)))
while todo:
  p=todo.pop();st=[(p,0.)];co[p]=0
  while st:
    (r,c),s=st.pop()
    for a,b_ in((0,1),(1,0),(0,-1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
      k=(r+a,c+b_)
      if k in todo:todo.remove(k);co[k]=s+math.hypot(a,b_);st.append((k,co[k]))
_,ne=N.distance_transform_edt(co<0,return_indices=True);along=co[ne[0],ne[1]]
sti=stitches(ed,along,14)
back=(lab==lab[int(UV[key.argmax()*0+np.argmax(P[:,1]*(np.abs(P[:,2]-.03)<.02)),1]*Z),int(UV[np.argmax(P[:,1]*(np.abs(P[:,2]-.03)<.02)),0]*Z)])
J2=lambda f,k:B[FI[f][k],:3,3]
# three raised points on the back
pts=np.zeros((Z,Z))
for f,g2 in(('index','middle'),('middle','ring'),('ring','pinky')):
  a=(J2(f,1)+J2(g2,1))/2+[0,0,.006];e=a+[(-a[0]+.004)*.35,0,.052];p=pos[...,[0,2]];a,e=a[[0,2]],e[[0,2]];q=np.clip(((p-a)@(e-a))/((e-a)@(e-a)),0,1);D=np.linalg.norm(p-a-q[...,None]*(e-a),axis=-1)*1000/mm
  h+=back*(2.4*line(D,4)-1.0*line(np.abs(D)-9,2.4));L=np.linalg.norm(e-a)*q*1000/mm;s=back*line(D,1.7)*(np.abs((L/11)%1-.5)<.34);sti=np.maximum(sti,s)
# creases over the finger joints, folds in the palm
wear=np.zeros((Z,Z))
for f in FN+['thumb']:
  for k in((2,3) if f!='thumb' else (1,2)):
    j=J2(f,k);dr=J2(f,k+1)-J2(f,k-1);dr/=np.linalg.norm(dr);q=pos-j;t=(q@dr)*1000;r=np.linalg.norm(q-(q@dr)[...,None]*dr,axis=-1)*1000;on=np.clip((15-r)/4,0,1)*np.exp(-(t/5.5)**2);wob=t+.5*noise(14)
    h+=on*(-1.5*np.clip(np.cos(wob*2*np.pi/2.9),-.2,1)*(back*1.+.7*~back));wear=np.maximum(wear,on*back)
for f in FN:
  q=np.linalg.norm(pos-J2(f,1),axis=-1)*1000;k=np.exp(-(q/12)**2)*back;wear=np.maximum(wear,.8*k);h+=k*.5*noise(5)
h-=1.3*sti;tw=.5+.5*np.sin((along if True else 0)*2.2);h+=2.2*sti*(.7+.3*tw)
# a panel laid over the knuckles, with its own stitched edge
kn=np.array([J2(f,1) for f in FN]);order=np.argsort(kn[:,0]);kx,kz=kn[order,0],kn[order,2];mid=np.interp(pos[...,0],kx,kz);dz=(pos[...,2]-mid)*1000;lim=np.clip((pos[...,0]-kx[0]+.012)*1000,0,99);lim2=np.clip((kx[-1]+.011-pos[...,0])*1000,0,99)
sd=np.minimum(np.minimum(dz+11,15-dz),np.minimum(lim,lim2))/mm;sd=N.gaussian_filter(sd,2.5);panel=back&(sd>0)
h+=back*(2.0*np.clip(sd/2.5,0,1)-1.1*line(sd+2.5,2.5));al2=(pos[...,0]+pos[...,2]*.0)*1000/mm;al2=np.where((np.abs(dz+11)<6)|(np.abs(15-dz)<6),al2,pos[...,2]*1000/mm);sti=np.maximum(sti,stitches(sd,al2,8,11,1.6)*back)
# folds across the back where the wrist bends, small creases everywhere
fz=pos[...,2]*1000;wv=noise(20)*2.2+noise(60)*3;h+=back*np.clip((fz-28)/20,0,1)*.95*np.clip(np.sin((fz+wv)*2*np.pi/6.5),-.35,1);cr=np.abs(noise(6));h-=.55*np.exp(-(cr/.07)**2)*(.4+.6*(noise(24)>0))
# breathing holes on the backs of the fingers
hole=np.zeros((Z,Z))
for f in FN:
  a=J2(f,1);e=J2(f,2);dr=(e-a)/np.linalg.norm(e-a);sdv=np.cross(dr,[0,1,0]);q=pos-a;t=(q@dr)*1000;w_=(q@sdv)*1000
  for ti in (17,21,25):
    for wi in (-3.2,0,3.2):hole=np.maximum(hole,np.exp(-(((t-ti)**2+(w_-wi)**2)/.55**2)))
hole*=back;h-=2.2*hole
# strap at the wrist
z_=pos[...,2]*1000
h=N.gaussian_filter(h,.6);dy,dx=np.gradient(h);nr=np.dstack([-dx*.95,dy*.95,np.ones_like(h)]);nr/=np.linalg.norm(nr,axis=2,keepdims=True)
base=np.array([122,74,41.]);c=np.ones((Z,Z,1))*base
c*=(1+.05*noise(28)+.045*noise(5)+.022*noise(1))[...,None];c*=(1-.30*line(ed,9)-.14*np.clip(cell/5,0,1)*.7)[...,None]
palm=~back;c[palm]*=[.80,.78,.77];c+=(wear*24)[...,None]*[1,.86,.66];g3=np.clip((h-N.gaussian_filter(h,4)),-2,1);c*=(1+.10*g3)[...,None]
c*=(1-.62*hole)[...,None];c[panel]*=[.80,.77,.76];scuff=np.clip(noise(2.2)+.8*noise(10)-1.35,0,1)*np.clip(wear*1.6+.25,0,1);c+=scuff[...,None]*[52,44,36];sd1=np.clip(1-np.abs(sd)/3,0,1)*back;c*=(1-.35*sd1)[...,None]
c=c*(1-sti[...,None])+np.array([222,190,140.])*sti[...,None]
Image.fromarray(np.clip(c,0,255).astype('u1')).save(out+'/glove.jpg',quality=84);Image.fromarray((nr*127.5+127.5).clip(0,255).astype('u1')).save(out+'/glove_n.jpg',quality=84)
