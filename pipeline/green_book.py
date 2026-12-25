"""Bind barks, twigs, grass and litter into game/assets/green/: leaves_c.webp (colour), leaves_a.webp (opacity), leaves_n.webp (small normals), each a strip of square layers,
and print how opacity must grow with distance so that crowns keep their cover. After green_leaves.py and green_twigs.py."""
import numpy as np,json
from PIL import Image,ImageDraw,ImageEnhance
from scipy import ndimage as N
W="/tmp/trees/"; OUT="/home/user/porto/game/assets/green/"; S=512
NAMES="barkPlane barkOak barkPine barkPalm planeA planeB limeA limeB elmA elmB camA camB magA magB oliveA oliveB gumA gumB pineA pineB spray frond hydrangea grass flowers litter".split()
def bark(f,s=1,b=1,c=1):
    i=Image.open(f).convert("RGB").resize((S,S),Image.LANCZOS)
    for E,k in((ImageEnhance.Color,s),(ImageEnhance.Contrast,c),(ImageEnhance.Brightness,b)): i=E(i).enhance(k)
    return np.dstack([np.asarray(i),np.full((S,S),255,np.uint8)])
def grass(fl):
    d=Image.open(W+"src/gm_d.jpg").convert("RGB"); a=np.asarray(Image.open(W+"src/gm_a.png").convert("L")).copy(); a[1440:1546]=0
    def tuft(x0,y0,x1,y1,w):
        q=a[1480+y0:1480+y1,x0:x1].copy(); L,n=N.label(q>90); z=N.sum(q>90,L,range(1,n+1)); q[~np.isin(L,1+np.where(z>400)[0])]=0; i=Image.fromarray(np.dstack([np.asarray(d.crop((x0,1480+y0,x1,1480+y1))),q])); return i.resize((w,int(i.height*w/i.width)),Image.LANCZOS)
    o=Image.new("RGBA",(S,S)); T=[tuft(1180,285,1600,558,400),tuft(490,340,1020,535,470),tuft(400,40,1015,312,512)]
    for i,(t,x,y) in enumerate(((T[0],60,0),(T[0].transpose(0),40,-20),(T[1],20,6),(T[2],0,0))):
        t=t.resize((t.width,int(t.height*(1.45,1.7,1.2,1.35)[i]))); t=ImageEnhance.Brightness(t).enhance((.7,.8,.95,1)[i]); o.alpha_composite(t,(x,max(0,S-t.height+y)) if S-t.height+y>=0 else (x,0))
    if fl:
        g=ImageDraw.Draw(o); r=np.random.default_rng(4)
        for i in range(9):
            X=r.uniform(60,450); Y=r.uniform(90,260); g.line([(256+(X-256)*.6,S),(X,Y)],fill=(74,92,38,255),width=4)
            for k in range(13):
                t=k/13*6.283; x,y=X+np.cos(t)*15,Y+np.sin(t)*9; g.ellipse((x-7,y-4,x+7,y+4),fill=(226,222,208,255) if i%4 else (214,170,40,255))
            g.ellipse((X-6,Y-4,X+6,Y+4),fill=(205,150,30,255))
    return np.asarray(o)
C=[];Nn=[]
for n in NAMES:
    if n.startswith("bark"): a={"barkPlane":lambda:bark(W+"src/t_japanese_sycamore.jpg",1.5,.80,1.45),"barkOak":lambda:bark("/tmp/ph/bark_brown_02_d.jpg",.8,1.),"barkPine":lambda:bark(W+"src/t_pine_bark.jpg",.85,1),"barkPalm":lambda:bark("/tmp/ph/palm_tree_bark_d.jpg",.8,1)}[n](); m=None
    elif n in("grass","flowers"): a=grass(n=="flowers"); m=None
    else: a=np.asarray(Image.open(W+f"tw/{n}_c.png").convert("RGBA")); m=np.asarray(Image.open(W+f"tw/{n}_n.png").convert("RGBA"))
    a=a.copy(); i=N.distance_transform_edt(a[...,3]<140,return_distances=False,return_indices=True); c=a[...,:3][i[0],i[1]].astype(float)
    # far from any leaf fade to the mean so small mips stay the right colour
    if a[...,3].min()<140:
        d=N.distance_transform_edt(a[...,3]<140); w=np.clip((d-6)/20,0,1)[...,None]; w=N.gaussian_filter(w,(2,2,0)); c=c*(1-w)+a[a[...,3]>140][:,:3].mean(0)*w
    C.append(np.dstack([c.astype(np.uint8),a[...,3]]))
    if m is None: Nn.append(np.dstack([np.full((S,S),128),np.full((S,S),128),np.full((S,S),255)]).astype(np.uint8))
    else: q=m[...,3]<140; i=N.distance_transform_edt(q,return_distances=False,return_indices=True); Nn.append(m[...,:3][i[0],i[1]])
Z=np.concatenate(C); Image.fromarray(Z[...,:3]).save(OUT+"leaves_c.webp",quality=80,method=6); Image.fromarray(Z[...,3]).save(OUT+"leaves_a.webp",quality=72,method=6)
Image.fromarray(np.concatenate(Nn)).resize((256,256*len(NAMES)),Image.BOX).save(OUT+"leaves_n.webp",quality=62,method=6)
k=[]
for a in C:
    al=a[...,3]/255.; cov=(al>.42).mean(); g=[]
    if cov>.98: k.append(0); continue
    for l in range(1,6):
        n=2**l; q=al.reshape(S//n,n,S//n,n).mean((1,3)); q=N.zoom(q,4,order=1); g.append(.42/max(np.quantile(q,1-cov),.02)-1)
    k.append(round(float(np.polyfit([1,2,3,4,5],g,1,w=[1,1,1,.6,.3])[0]),3))
print("cover",[round(float((a[...,3]>107).mean()),2) for a in C]); print("gain",k); print(json.dumps({n:i for i,n in enumerate(NAMES)}))
Image.fromarray(np.vstack([np.hstack([np.asarray(Image.alpha_composite(Image.new("RGBA",(S,S),(120,150,190,255)),Image.fromarray(C[NAMES.index(x)])).convert("RGB")) for x in r]) for r in(("pineA","pineB","spray"),("grass","flowers","barkPlane"))])).resize((960,640)).save(W+"book.jpg")
