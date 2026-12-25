"""The rider of the scooter: one of the people of the street (Microsoft Rocketbox, MIT, already in game/assets/people) sat down on the Vespa once and for all, hands on the grips, feet on the floor.
No bones and no pictures are needed in the page: every corner carries its colour. The helmet is built in js/mods/vehicles.js, so hair and skull are left out here.
Run from the project folder: python3 pipeline/rider.py   then   python3 pipeline/11_tighten.py"""
import json,base64,zlib,os,numpy as np
from PIL import Image,ImageFilter
from packs import unpack
WHO=10; PAR=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20]
HIP=np.array([0,.880,.165]); GRIP=np.array([.268,1.0,-.282]); ANKLE=np.array([.115,.405,-.135])   # right side, metres, scooter's own space
load=lambda f:unpack(base64.b64decode(json.load(open(f))['pack']))
D=load('game/assets/people/people.json'); J=D[f'{WHO}J'].reshape(-1,3).astype(float)
unit=lambda v:v/np.linalg.norm(v)
def turn(ax,a): ax=unit(np.array(ax,float)); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def swing(a,b): # shortest turn from one direction to another
    a,b=unit(a),unit(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else turn(c,np.arctan2(s,a@b))
def part(t):
    g=lambda k:D[f'{WHO}{t}{k}']; return dict(p=g('p').reshape(-1,3)/12000,n=g('n').reshape(-1,3)/127,u=g('u').reshape(-1,2)/65535,g=g('g'),i=g('i').reshape(-1,4),w=g('w').reshape(-1,4)/255,f=g('f').reshape(-1,3).astype(int))
A=part('a')
# ---- the pose: a turn away from the modelled stand for each bone, and where its joint goes
R=[np.eye(3)]*22; T=J.copy()
fwd=lambda a:turn([1,0,0],-a)
for b,a in((0,-.10),(1,.05),(2,.13),(3,.16),(4,.12),(5,.03)): R[b]=fwd(a)
T[0]=HIP
for b in(1,2,3,4,5): T[b]=T[PAR[b]]+R[PAR[b]]@(J[b]-J[PAR[b]])
def limb(root,mid,end,goal,pole): # two bones that reach the goal, the joint between them towards the pole
    s=T[root]; a=np.linalg.norm(J[mid]-J[root]); b=np.linalg.norm(J[end]-J[mid]); d=goal-s; L=min(np.linalg.norm(d),(a+b)*.995); d=unit(d); x=(a*a-b*b+L*L)/(2*L); h=np.sqrt(max(0,a*a-x*x)); p=np.array(pole,float); p=unit(p-d*(p@d))
    T[mid]=s+d*x+p*h; T[end]=s+d*L; R[root]=swing(J[mid]-J[root],T[mid]-s); R[mid]=swing(J[end]-J[mid],T[end]-T[mid])
hands={}
for sd,o in((-1,6),(1,14)):
    m=np.array([sd,1,1.])
    R[o]=turn([0,1,0],sd*.10)@R[3]; T[o]=T[3]+R[3]@(J[o]-J[3]); T[o+1]=T[o]+R[o]@(J[o+1]-J[o])
    # the hand: where fingers and palm look in the modelled stand, and where they shall look
    own=(A['i'][:,0]==o+3)&(A['w'][:,0]>.6); q=A['p'][own]-J[o+3]; f0=unit(q[np.argsort(-np.linalg.norm(q,axis=1))[:40]].mean(0)); fi=q[(q@f0)>.09]; pn=np.linalg.svd(fi-fi.mean(0))[2][2]; pn=unit(pn-f0*(pn@f0)); pn*=np.sign(pn@np.array([-sd,-.3,0])) or 1
    f1=unit(np.array([-sd*.10,-.16,-1])); p1=np.array([-sd*.12,-1,0.]); p1=unit(p1-f1*(p1@f1))
    H=np.c_[f1,p1,np.cross(f1,p1)]@np.c_[f0,pn,np.cross(f0,pn)].T
    KN=.088; wrist=GRIP*m-f1*KN-p1*.030; limb(o+1,o+2,o+3,wrist,[sd*.75,-1,.25])
    # half of the turn of the hand already happens in the forearm
    ax=unit(T[o+3]-T[o+2]); rel=H@R[o+2].T; v=rel@np.cross(ax,[0,1,0]); w0=unit(np.cross(ax,[0,1,0])); v=unit(v-ax*(v@ax)); tw=np.arctan2(np.cross(w0,v)@ax,w0@v); R[o+2]=turn(ax,tw*.55)@R[o+2]; R[o+3]=H; hands[o+3]=(f0,pn,KN)
    print('arm',sd,'twist',round(float(np.degrees(tw))),'reach',np.round(T[o+3]-wrist,3))
for sd,o in((-1,10),(1,18)):
    m=np.array([sd,1,1.]); T[o]=T[0]+R[0]@(J[o]-J[0]); limb(o,o+1,o+2,ANKLE*m,[sd*.30,.5,-1]); R[o+2]=R[o+3]=turn([0,1,0],-sd*.06); T[o+3]=T[o+2]+R[o+2]@(J[o+3]-J[o+2]); print('leg',sd,'foot',np.round(T[o+2]-ANKLE*m,3))
im=Image.open(f'game/assets/people/{WHO}.webp').convert('RGB'); PIC=[np.asarray(im.filter(ImageFilter.BoxBlur(r)),float) for r in(1.2,4)]
def sit(t):
    q=part(t); p,n=q['p'].copy(),q['n']
    for h,(f0,pn,kn) in hands.items():   # fingers close round the grip
        c=np.cross(f0,pn); w=q['i']==h; own=(q['w']*w).sum(1)>.5; e=p-J[h]; x,y,z=e@f0,e@pn,e@c; r=.030; m=own&(x>kn); a=np.minimum((x[m]-kn)/r,3.6); rad=np.clip(r-y[m],.016,.05); nx=kn+np.sin(a)*rad; ny=r-np.cos(a)*rad; p[m]=J[h]+nx[:,None]*f0+ny[:,None]*pn+z[m][:,None]*c
    P=np.zeros_like(p);N=np.zeros_like(p)
    for k in range(4):
        for b in np.unique(q['i'][:,k]):
            m=(q['i'][:,k]==b)&(q['w'][:,k]>0); w=q['w'][m,k][:,None]; P[m]+=w*((p[m]-J[b])@R[b].T+T[b]); N[m]+=w*(n[m]@R[b].T)
    F=q['f']; hand=np.isin(q['i'][:,0],list(hands))
    # what the helmet hides: hair, skull, ears
    hd=(P-T[5])@R[5]; inside=(q['g']==4)|(q['g']!=1)&(hd[:,1]>.02)&((hd[:,2]>-.045)|(hd[:,1]>.135)); top=(q['g']==5)&((hd[:,1]>.145)|(hd[:,1]>.045)&(abs(hd[:,0])>.074)); F=F[~inside[F].all(1)&~(q['g'][F]==4).any(1)&~top[F].any(1)]
    # bent places take their light from the new shape
    key=np.unique(np.round(P*20000).astype(int),axis=0,return_inverse=True)[1].ravel(); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); S=np.zeros((key.max()+1,3))
    for k in range(3): np.add.at(S,key[F[:,k]],fn)
    G=S[key]; G/=np.linalg.norm(G,axis=1)[:,None]+1e-12; G*=np.sign((G*N).sum(1))[:,None]+(np.abs((G*N).sum(1))<1e-9)[:,None]; N=np.where(hand[:,None],G,N*.5+G*.5); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    x=np.clip(q['u'][:,0]*im.width,0,im.width-1).astype(int); y=np.clip(q['u'][:,1]*im.height,0,im.height-1).astype(int); face=(q['g']==5)|(q['g']==3); C=np.where(face[:,None],PIC[0][y,x],PIC[1 if t!='a' else 0][y,x])
    C[hand]=[34,31,30]; C[q['g']==3]*=.62
    kind=np.where((q['g']==1)&~hand&(C.max(1)<80),21,0); u=np.unique(F); to=np.full(len(P),-1); to[u]=np.arange(len(u)); return P[u],N[u],C[u],kind[u],to[F]
def shade(P,N,occ): # how open the sky is: 40 rays each
    r=np.random.default_rng(3); a,ab,ac=occ[:,0],occ[:,1]-occ[:,0],occ[:,2]-occ[:,0]; out=np.zeros(len(P)); K=40
    d0=r.normal(size=(K,3)); d0/=np.linalg.norm(d0,axis=1)[:,None]
    for d in d0:
        s=np.sign(N@d); s[s==0]=1; dd=s[:,None]*d; o=P+N*.006+dd*.004
        h=np.cross(d,ac); det=(ab*h).sum(1); ok=np.abs(det)>1e-12; inv=np.where(ok,1/np.where(ok,det,1),0)
        for i in range(0,len(P),400):
            v=o[i:i+400,None]-a[None]; u=(v*h).sum(2)*inv; c=np.cross(v,ab[None]); w=(c@d)*inv; t=(c*ac[None]).sum(2)*inv*s[i:i+400,None]
            out[i:i+400]+=((u>=0)&(w>=0)&(u+w<=1)&(t>0)&(t<.6)&ok).any(1)*1.
    return 1-out/K
m=load('game/assets/vehicles/models.json'); s=m['cars']['vespa']['s']/32767; n=len(m['vespa.bK']); V=np.cumsum(m['vespa.bP'].reshape(3,n).astype(int),1); V=(((V+32768)&65535)-32768).T*s; VF=(np.cumsum(m['vespa.bI'].astype(int))&65535).reshape(-1,3)
S={t:sit(t) for t in'abc'}; occ=np.concatenate([V[VF],S['b'][0][S['b'][4]]]); arr={}
for t,(P,N,C,k,F) in S.items():
    o=np.clip(shade(P,N,occ)*1.15,0,1); arr[t+'P']=np.round(P*16000).astype(np.int16).ravel(); arr[t+'N']=(np.round(N*127).astype(int)&255).astype(np.uint8).ravel(); arr[t+'C']=np.clip(np.c_[C,k],0,255).round().astype(np.uint8).ravel(); arr[t+'O']=np.round(40+215*o).astype(np.uint8); arr[t+'I']=F.astype(np.uint16).ravel(); print(t,len(P),'corners',len(F),'triangles','shade',o.mean().round(2),'low',P.min(0).round(3),'high',P.max(0).round(3))
A_={};b=b''
for k,a in arr.items():
    b+=b'\0'*(-len(b)%4); A_[k]=[a.dtype.name,len(b),a.size]; b+=a.tobytes()
h=json.dumps({'head':np.round(T[5],4).tolist(),'_a':A_},separators=(',',':')).encode(); h+=b' '*(-(4+len(h))%4); z=zlib.compress(len(h).to_bytes(4,'little')+h+b,9)
with open('game/assets/vehicles/rider.json','w') as w: w.write('{\n"about":"The rider of the scooter, from Microsoft Rocketbox (MIT), made by pipeline/rider.py. Read in js/mods/vehicles.js.",\n"pack":"'+base64.b64encode(z).decode()+'"\n}\n')
hd=(A['p']-J[5])[(A['i'][:,0]==5)&(A['g']!=4)]; print('skull',hd.min(0).round(3),hd.max(0).round(3),'eyes',(A['p'][A['g']==3]-J[5]).mean(0).round(3),'chin',[(round(float(y),2),hd[abs(hd[:,1]-y)<.012][:,2].min().round(3),abs(hd[abs(hd[:,1]-y)<.012][:,0]).max().round(3),hd[abs(hd[:,1]-y)<.012][:,2].max().round(3)) for y in np.arange(-.04,.17,.02)])
print('head',T[5].round(3),len(z)//1024,'kB')
