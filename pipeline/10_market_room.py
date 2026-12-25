# The room behind supermarket windows: the aisles of a supermarket in a box room 5.5 x 3.1 x 6.5 m: products on shelves, bright panels, drawn ray by ray.
# Written as the fifteenth picture under the fourteen photographs in game/assets/facades/rooms.webp. Run from the project folder.
import numpy as np
from PIL import Image
W,H=2048,1024
u,v=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H)
az=(u-.5)*2*np.pi;el=(.5-v)*np.pi
d=np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],-1)
o=np.array([0,1.5,0.]);X=5.6;Yc=3.0;Z0=-3;Z1=13.
# gondolas along z at x in centre lines, half width .45, height 1.75, z 2.2..11
def h(*a):
    s=0
    for i,q in enumerate(a): s=s+np.floor(q)*[127.1,311.7,74.7,19.3][i]
    return np.modf(np.abs(np.sin(s)*43758.5453))[0]
best=np.full((H,W),1e9);col=np.zeros((H,W,3))
def put(t,c,m):
    m=m&(t>1e-3)&(t<best);best[m]=t[m];col[m]=c[m]
eps=1e-9;dx,dy,dz=[np.where(np.abs(d[...,i])<eps,eps,d[...,i]) for i in range(3)]
PAL=np.array([[206,30,34],[240,196,40],[30,110,60],[30,80,160],[238,236,228],[232,120,30],[120,30,60],[90,170,70],[250,250,246],[60,150,190],[150,96,50],[236,150,170]])/255.
def shelf(a,y,s,top):   # a along, y height
    lev=.36;k=np.floor((y-.15)/lev);f=(y-.15)/lev-k
    wd=.09+.09*h(np.floor(a/1.1),k,s*1.);i=np.floor(a/wd);fx=a/wd-i
    brand=np.floor(a/(wd*4+.12));c=PAL[(h(brand,k,s+3.)*12).astype(int)%12]*(.78+.3*h(i,k,s)[...,None])
    hh=.55+.32*h(brand,k,s+5.);lab=(np.abs(f-hh*.5)<hh*.16)[...,None]
    c=np.where(lab,c*.35+np.array([.9,.88,.8])*.6,c);c=c*(.62+.38*np.sin(np.clip(fx,0,1)*np.pi))[...,None]
    c=np.where(((f>hh))[...,None],np.array([.16,.16,.17]),c)
    c=np.where(((f>.9))[...,None],np.array([.86,.86,.84]),c)
    tag=(f>.905)&(np.modf(np.abs(a)/.24)[0]<.5);c=np.where(tag[...,None],np.array([.98,.86,.25]),c)
    c=np.where((y<.15)[...,None],np.array([.3,.3,.32]),c);return np.clip(c,0,1)
one=np.ones((H,W,1))
# walls with shelves
for sx in(-1,1):
    t=(sx*X-o[0])/dx;y=o[1]+t*dy;z=o[2]+t*dz;c=np.where((y<2.1)[...,None],shelf(z+20,y,7+sx,2.1),np.array([.93,.93,.9])*one);c=np.where(((y>2.15)&(y<2.6))[...,None],np.array([.12,.47,.25]),c);put(t,c,(y>0)&(y<Yc)&(z>Z0)&(z<Z1))
for zz,s in((Z1,3),(Z0,5)):
    t=(zz-o[2])/dz;y=o[1]+t*dy;x=o[0]+t*dx;c=np.where((y<2.0)[...,None],shelf(x+20,y,s,2),np.array([.93,.93,.9])*one)
    if zz>0: c=np.where(((y>2.1)&(y<2.75))[...,None],np.array([.85,.12,.14]),c)
    put(t,c,(y>0)&(y<Yc)&(np.abs(x)<X))
t=(0-o[1])/dy;x=t*dx;z=t*dz;g=(np.minimum(np.modf(np.abs(x+30)/.6)[0],np.modf(np.abs(z+30)/.6)[0])<.012)[...,None];put(t,np.where(g,.62,.8)*np.array([1,.98,.94])*one,(np.abs(x)<X)&(z>Z0)&(z<Z1))
t=(Yc-o[1])/dy;x=t*dx;z=t*dz;p=((np.modf(np.abs(x+30.3)/1.8)[0]<.2)&(np.modf(np.abs(z+30)/2.4)[0]<.85))[...,None];put(t,np.where(p,1.25,.74)*np.array([1,1,.98])*one,(np.abs(x)<X)&(z>Z0)&(z<Z1))
for cx,s in((-3.3,1),(-1.35,2),(1.35,3),(3.3,4)):
    for sx in(-.45,.45):
        t=(cx+sx-o[0])/dx;y=o[1]+t*dy;z=o[2]+t*dz;put(t,shelf(z+9,y,s*2+(sx>0),1.8),(y>0)&(y<1.8)&(z>1.5)&(z<10.5))
    t=(1.5-o[2])/dz;y=o[1]+t*dy;x=o[0]+t*dx;put(t,shelf(x+9,y,s+20,1.8),(y>0)&(y<1.8)&(np.abs(x-cx)<.45))
    t=(1.8-o[1])/dy;x=t*dx;z=t*dz;put(t,np.full((H,W,3),.8),(np.abs(x-cx)<.45)&(z>1.5)&(z<10.5))
col*=(1.08-.02*np.minimum(best,14))[...,None]
im=Image.fromarray((np.clip(col,0,1)*255).astype('uint8')).resize((1024,512),Image.LANCZOS)
P='game/assets/facades/rooms.webp';r=Image.open(P).convert('RGB').crop((0,0,1024,7168));O=Image.new('RGB',(1024,7680));O.paste(r,(0,0));O.paste(im,(0,7168));O.save(P,quality=80,method=6)
