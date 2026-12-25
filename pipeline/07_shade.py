"""Soft shade: how much sky each spot of ground sees between the houses, and how far the nearest wall is.
Writes game/world/s_{a}_{c}.webp (2 km squares, 2 m a pixel, upper half sky, lower half wall distance 0..5 m) and game/tex/wear.webp."""
import json,base64,zlib,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as N
from common import NX,NZ,X0,Z0
R=2; W,H=NX*1000//R,NZ*1000//R
def unpack(b):
    r=zlib.decompress(b); n=np.frombuffer(r,'<u4',1)[0]; h=json.loads(r[4:4+n]); a=4+n
    return {**{k:v for k,v in h.items() if k!='_a'},**{k:np.frombuffer(r,t,l,a+o) for k,(t,o,l) in h['_a'].items()}}
S=4; hi=Image.new("F",(W,H),0); d=ImageDraw.Draw(hi); fine=Image.new("L",(W*2,H*2),0); df=ImageDraw.Draw(fine)
for k,s in json.load(open("game/world/houses.json")).items():
    t=unpack(base64.b64decode(s)); vi=ri=0
    for q in range(len(t['nr'])):
        for r in range(t['nr'][q]):
            n=int(t['ring'][ri]); ri+=1
            if r==0 and t['mh'][q]<2.4 and t['kind'][q]!=4:
                x=(t['vx'][vi:vi+n]*t['scale']+t['x']-X0)/R; z=(t['vz'][vi:vi+n]*t['scale']+t['z']-Z0)/R
                p=list(zip(x.tolist(),z.tolist()))
                if n>2: d.polygon(p,fill=float(t['hh'][q])); df.polygon([(a*2,b*2) for a,b in p],fill=1)
            vi+=n
h=np.asarray(hi,np.float32); print("houses",(h>0).mean())
sky=np.zeros_like(h); A=16
for i in range(A):
    a=i/A*2*np.pi; t=np.zeros_like(h)
    for m in (2,4,6,9,13,18,25,35,50):
        dx,dz=round(np.cos(a)*m/R),round(np.sin(a)*m/R); t=np.maximum(t,np.roll(h,(-dz,-dx),(0,1))/m)
    sky+=1/(1+t*t)/A
inside=h>0; ii=N.distance_transform_edt(inside,return_distances=False,return_indices=True); sky=sky[ii[0],ii[1]]  # carry the street's value under the houses
sky=N.gaussian_filter(sky,1.2)
f=np.asarray(fine)>0; dist=np.minimum(N.distance_transform_edt(~f).astype(np.float32),5)
dist=(dist[::2,::2]+dist[1::2,::2]+dist[::2,1::2]+dist[1::2,1::2])/4
pad=lambda a:np.pad(a,1,mode='edge'); sky8=pad((sky*255).astype(np.uint8)); di8=pad((dist*51).astype(np.uint8)); tot=0
import os
for a in range((NX+1)//2):
    for c in range((NZ+1)//2):
        y,x=c*1000,a*1000; o=np.zeros((2004,1002),np.uint8); s1=sky8[y:y+1002,x:x+1002]; s2=di8[y:y+1002,x:x+1002]
        o[:]=255; o[:s1.shape[0],:s1.shape[1]]=s1; o[1002:1002+s2.shape[0],:s2.shape[1]]=s2
        p=f"game/world/s_{a}_{c}.webp"; Image.fromarray(o).save(p,quality=82,method=5); tot+=os.path.getsize(p)
print("shade KB",tot//1024)
# ---- wear, repeating: red cracks, green stains, blue streaks of rain
rg=np.random.default_rng(4); Z=1024; yy,xx=np.mgrid[:Z,:Z].astype(np.float32)
def noise(f,seed,fy=None):
    g=np.random.default_rng(seed).random((fy or f,f)).astype(np.float32); return N.map_coordinates(np.pad(g,2,mode='wrap'),[yy/Z*(fy or f)+2,xx/Z*f+2],order=3,mode='nearest')
wx=xx+(noise(9,1)-.5)*70+(noise(40,2)-.5)*14; wy=yy+(noise(9,3)-.5)*70+(noise(40,4)-.5)*14
from scipy.spatial import cKDTree
def cells(n,seed):
    p=np.random.default_rng(seed).random((n,2))*Z; q=np.concatenate([p+[i*Z,j*Z] for i in(-1,0,1) for j in(-1,0,1)]); dd,_=cKDTree(q).query(np.stack([wx.ravel(),wy.ravel()],1),k=2,workers=-1); return (dd[:,1]-dd[:,0]).reshape(Z,Z)
big=np.clip(1-cells(11,5)/3.2,0,1)*np.clip((noise(6,6)-.45)*6,0,1); small=np.clip(1-cells(260,7)/2.4,0,1)*np.clip((noise(5,8)-.66)*7,0,1)
cr=np.maximum(big,small*.8)*(.6+.4*noise(120,9))
st=np.zeros((Z,Z),np.float32)
for _ in range(70):
    x,y=rg.random(2)*Z; r=rg.choice([5,8,12,22,40],p=[.35,.25,.2,.13,.07])*(.7+.6*rg.random()); e=.7+.6*rg.random(); dx=(wx*.5+xx*.5-x+Z/2)%Z-Z/2; dy=(wy*.5+yy*.5-y+Z/2)%Z-Z/2; st=np.maximum(st,np.clip(1.25-np.hypot(dx*e,dy/e)/r,0,1)*(.3+.6*rg.random()))
st=np.clip(st*(.6+.7*noise(50,10))+np.clip(noise(7,11)-.62,0,1)*.9,0,1)
sr=np.clip((noise(150,12,3)*.6+noise(60,13,5)*.5-.55)*2.6,0,1)*(.5+.7*noise(12,14))
im=(np.clip(np.stack([cr,st,sr],-1),0,1)*255).astype(np.uint8); Image.fromarray(im).save("game/tex/wear.webp",quality=80,method=5); print("wear",os.path.getsize("game/tex/wear.webp")//1024)
