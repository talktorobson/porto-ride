"""The evening sky and the long shadows it throws.
Needs data/sky/evening.hdr (2k) and evening.jpg (8k tone mapped) of Poly Haven's kloppenheim_06_puresky, CC0.
Writes game/tex/sky.webp, game/tex/light.webp (radiance / 12 to the power 1/2.2) and game/world/sun.webp:
for each 4 m of the map, how high above the ground the shadow of houses and hills reaches (0.2 m a step)."""
import json,base64,zlib,os,numpy as np
from PIL import Image,ImageDraw
from common import NX,NZ,X0,Z0
Image.MAX_IMAGE_PIXELS=None
EL=.40; AZ=np.arctan2(.75,-.66)      # the same sun as in js/main.js
raw=open("data/sky/evening.hdr","rb").read(); i=raw.index(b"\n-Y ")+1; e=raw.index(b"\n",i); _,h,_,w=raw[i:e].split(); h,w=int(h),int(w); d=np.frombuffer(raw,np.uint8,offset=e+1); p=0; im=np.zeros((h,w,4),np.uint8)
for y in range(h):
    assert d[p]==2 and d[p+1]==2; p+=4
    for c in range(4):
        x=0
        while x<w:
            n=int(d[p]); p+=1
            if n>128: im[y,x:x+n-128,c]=d[p]; p+=1; x+=n-128
            else: im[y,x:x+n,c]=d[p:p+n]; p+=n; x+=n
f=im[...,:3]*np.ldexp(1.,im[...,3:].astype(int)-136); lum=f.mean(-1); y,x=np.unravel_index(lum.argmax(),lum.shape); print("sun in the photograph at",(x+.5)/w,(y+.5)/h,"max",lum.max(),"mean upper",lum[:h//2].mean())
k=w//512; s=f.reshape(h//k,k,w//k,k,3).mean((1,3)); s=s/s[:s.shape[0]//2].mean()          # mean brightness of the sky is 1
Image.fromarray((np.clip(s/12,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save("game/tex/light.webp",lossless=True,method=6)
j=Image.open("data/sky/evening.jpg").convert("RGB"); j=j.resize((4096,2048),Image.LANCZOS).crop((0,0,4096,1100)); j.save("game/tex/sky.webp",quality=84,method=6)
def unpack(b):
    r=zlib.decompress(b); n=np.frombuffer(r,'<u4',1)[0]; h=json.loads(r[4:4+n]); a=4+n
    return {**{k:v for k,v in h.items() if k!='_a'},**{k:np.frombuffer(r,t,l,a+o) for k,(t,o,l) in h['_a'].items()}}
def load(p):
    o=json.load(open(p)); return unpack(base64.b64decode(o['pack']))
R=4; W,H=NX*1000//R,NZ*1000//R
t=load("game/world/terrain.json"); q=(t['lo'].astype(np.int32)|t['hi'].astype(np.int32)<<8).astype(np.uint16).astype(np.int16).reshape(t['h'],t['w']); g=np.cumsum(q.astype(np.int32),1).astype(np.int16)*t['scale']+t['offset']
from scipy import ndimage as N
yy,xx=np.mgrid[:H,:W].astype(np.float32); g=N.map_coordinates(g.astype(np.float32),[(yy+.5)*R/t['cell'],(xx+.5)*R/t['cell']],order=1,mode='nearest'); print("ground",g.min(),g.max())
hi=Image.new("F",(W*2,H*2),0); dr=ImageDraw.Draw(hi)
for key,b in json.load(open("game/world/houses.json")).items():
    t=unpack(base64.b64decode(b)); vi=ri=0
    for a in range(len(t['nr'])):
        for r in range(t['nr'][a]):
            n=int(t['ring'][ri]); ri+=1
            if r==0 and n>2 and t['kind'][a]!=4:
                X=(t['vx'][vi:vi+n]*t['scale']+t['x']-X0)/R*2; Z=(t['vz'][vi:vi+n]*t['scale']+t['z']-Z0)/R*2
                dr.polygon(list(zip(X.tolist(),Z.tolist())),fill=float(t['hh'][a]))
            vi+=n
hh=np.asarray(hi,np.float32).reshape(H,2,W,2).mean((1,3)); top=g+hh
dx,dz=np.cos(AZ),np.sin(AZ); tan=np.tan(EL); s=np.zeros_like(g)
for m in list(range(4,200,4))+list(range(200,900,20)):
    o=N.shift(top,(-dz*m/R,-dx*m/R),order=1,mode='nearest',prefilter=False) if m<200 else np.roll(top,(-round(dz*m/R),-round(dx*m/R)),(0,1))
    s=np.maximum(s,o-tan*m-g)
s=np.clip(s,0,51); print("in shade at the ground",(s>.5).mean())
Image.fromarray((s*5).astype(np.uint8)).save("game/world/sun.webp",quality=80,method=6); print({p:os.path.getsize(p)//1024 for p in("game/world/sun.webp","game/tex/light.webp","game/tex/sky.webp")})
