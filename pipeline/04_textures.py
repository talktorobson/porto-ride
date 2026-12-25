"""Even out Poly Haven scans (CC0), draw azulejo patterns, join into layer strips."""
import sys,json,os; sys.path.insert(0,os.path.dirname(__file__))
import numpy as np; from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage
import ph
S=1024
def load(n,s): return np.asarray(Image.open(f"/tmp/ph/{n}_{s}.jpg").convert("RGB").resize((S,S),Image.LANCZOS)).astype(float)/255
def flat(a,sig,keep=.25):
    lo=np.stack([ndimage.gaussian_filter(a[...,i],sig,mode="wrap") for i in range(3)],-1); m=a.mean((0,1)); return a*(m/(lo*(1-keep)+m*keep))
def tone(a,rgb,sat=1.):
    g=a.mean(-1,keepdims=True); a=g+(a-g)*sat; return np.clip(a*np.array(rgb)/a.mean((0,1)),0,1)
def nr(n):
    N=load(n,"n"); R=load(n,"r")[...,0]; return np.dstack([N[...,0],N[...,1],R])
def strip(path,L,q=86): Image.fromarray((np.vstack(L)*255+.5).clip(0,255).astype(np.uint8)).save(path,quality=q,method=5); print(path,os.path.getsize(path)//1024,"KB")
gr=[("asphalt_04",(.30,.30,.31),.4),("cobblestone_floor_08",(.44,.43,.42),.55),("granite_tile_03",(.56,.54,.51),.35),("leafy_grass",(.25,.31,.13),1.1),("coast_sand_01",(.66,.57,.43),1),("grass_path_2",(.42,.39,.32),.8)]
strip("game/tex/ground_c.webp",[tone(flat(load(n,"d"),110),c,s) for n,c,s in gr]); strip("game/tex/ground_n.webp",[nr(n) for n,_,_ in gr],90)
# azulejos: 4x4 tiles of 14 cm repeated, drawn as Porto houses wear them
def tile(fn,s=256):
    k=4; im=Image.new("RGB",(s*k,s*k)); fn(ImageDraw.Draw(im),s*k); return im.resize((s,s),Image.LANCZOS)
def sym(im):   # quarter turn symmetry, the usual way four tiles make one figure
    s=im.width; o=Image.new("RGB",(2*s,2*s)); o.paste(im,(0,0)); o.paste(im.rotate(-90),(s,0)); o.paste(im.rotate(180),(s,s)); o.paste(im.rotate(90),(0,s)); return o
W=(238,238,230);BL=(38,72,150);LB=(120,155,205);Y=(222,170,60);G=(70,120,80);BR=(140,85,50)
def star(a,b,c):
    def f(d,s):
        d.rectangle([0,0,s,s],fill=W); d.pieslice([s*.45,s*.45,s*1.55,s*1.55],0,360,fill=a); d.pieslice([s*.62,s*.62,s*1.38,s*1.38],0,360,fill=W); d.pieslice([s*.76,s*.76,s*1.24,s*1.24],0,360,fill=b)
        d.polygon([(0,0),(s*.5,s*.12),(s*.36,s*.36),(s*.12,s*.5)],fill=a); d.ellipse([-s*.14,-s*.14,s*.14,s*.14],fill=c); d.line([(0,s),(s*.42,s*.58)],fill=a,width=int(s*.05)); d.line([(s,0),(s*.58,s*.42)],fill=a,width=int(s*.05))
    return f
def diam(a,b):
    def f(d,s):
        d.rectangle([0,0,s,s],fill=a); d.polygon([(s,0),(s,s),(0,s)],fill=W); d.polygon([(s,s*.42),(s,s),(s*.42,s)],fill=b); d.line([(0,s),(s,0)],fill=(250,250,245),width=int(s*.05))
    return f
def leaf(a,b):
    def f(d,s):
        d.rectangle([0,0,s,s],fill=b)
        for r in(1.0,.8,.6): d.arc([s*(1-r),s*(1-r),s*(1+r),s*(1+r)],180,270,fill=a,width=int(s*.07))
        d.ellipse([s*.1,s*.1,s*.34,s*.34],fill=a); d.polygon([(s*.4,s*.4),(s*.75,s*.5),(s*.95,s*.95),(s*.5,s*.75)],fill=W)
    return f
def plain(a):
    def f(d,s): d.rectangle([0,0,s,s],fill=a)
    return f
rng=np.random.default_rng(5)
def azu(fn,rep=4):
    t=sym(tile(fn,128)); a=np.asarray(t).astype(float)/255; a=np.tile(a,(rep,rep,1)); k=S//(rep*2); v=np.kron(rng.normal(1,.035,(rep*2,rep*2)),np.ones((k,k)))[...,None]; a=a*v
    g=np.ones((S,S)); 
    for i in range(0,S,k): g[i:i+2]=.72; g[:,i:i+2]=.72; g[i-1 if i else S-1]=.72; g[:,i-1 if i else S-1]=.72
    a=a*g[...,None]; a+= ndimage.gaussian_filter(rng.normal(0,1,(S,S)),6,mode="wrap")[...,None]*.12
    h=ndimage.gaussian_filter(g,1.2,mode="wrap"); gx=ndimage.sobel(h,1,mode="wrap"); gy=ndimage.sobel(h,0,mode="wrap")
    return a.clip(0,1),np.dstack([.5-gx*.5,.5+gy*.5,np.where(g<1,.8,.16)]).clip(0,1)
az=[azu(star(BL,BL,Y)),azu(diam(BL,LB)),azu(leaf(G,(205,215,185))),azu(star(BR,Y,BR)),azu(plain((52,98,150))),azu(leaf(BL,(200,212,230)))]
wl=[(tone(flat(load("painted_plaster_wall","d"),90,.5),(.8,.8,.8),.15),nr("painted_plaster_wall")),(tone(flat(load("large_sandstone_blocks","d"),70,.12)**.6,(.62,.595,.55),.35),nr("large_sandstone_blocks")),(tone(flat(load("clay_roof_tiles_03","d"),120),(.62,.33,.20),.85),nr("clay_roof_tiles_03"))]+az
strip("game/tex/wall_c.webp",[a for a,_ in wl]); strip("game/tex/wall_n.webp",[b for _,b in wl],90)
from urllib.request import Request
f=json.loads(ph.get("https://api.polyhaven.com/files/kloofendal_48d_partly_cloudy_puresky"))
open("game/tex/sky.hdr","wb").write(ph.get(f["hdri"]["1k"]["hdr"]["url"])); open("/tmp/ph/sky.jpg","wb").write(ph.get(f["tonemapped"]["url"]))
im=Image.open("/tmp/ph/sky.jpg").convert("RGB"); print(im.size); im.resize((4096,2048),Image.LANCZOS).crop((0,0,4096,1100)).save("game/tex/sky.webp",quality=88)
