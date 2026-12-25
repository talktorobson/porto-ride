"""Bind the pictures of plants (rendered from Poly Haven models, side views 512x256, top views 512x512) into game/assets/clutter/plants.webp, colour spread under the cut-out edge."""
import numpy as np,sys
from PIL import Image
from scipy import ndimage as N
D=sys.argv[1]; SIDE="lush dry meadow nettle weeds fern bush shrub".split(); TOP="rosette turf straw clover".split()
o=np.zeros((1024,2048,4),np.uint8)
def cell(n,w,h):
    a=np.asarray(Image.open(f"{D}/{n}.png").convert("RGBA")).astype(float); k=a[...,3:]/255; a[...,:3]*=k
    q=np.dstack([np.asarray(Image.fromarray(a[...,i].astype(np.float32)).resize((w,h),Image.BOX)) for i in range(4)]); al=q[...,3:]/255; c=np.where(al>.02,q[...,:3]/np.maximum(al,.02),0)
    m=al[...,0]<.25; i=N.distance_transform_edt(m,return_distances=False,return_indices=True); d=N.distance_transform_edt(m); c=c[i[0],i[1]]; mean=c[~m].mean(0); t=np.clip((d-5)/14,0,1)[...,None]; t=N.gaussian_filter(t,(2,2,0)); c=c*(1-t)+mean*t
    A=np.clip(al[...,0]*1.25,0,1); A[:, :2]=A[:, -2:]=0; A[:2]=0
    if n in TOP: A[-2:]=0
    if n=='bush': c=c*[.86,1.0,.7] # greener, like the gorse and broom of these slopes
    return np.dstack([c,A*255]).clip(0,255).astype(np.uint8)
for i,n in enumerate(SIDE): y,x=(i//2)*256,(i%2)*512; o[y:y+256,x:x+512]=cell(n,512,256)
for i,n in enumerate(TOP): y,x=(i//2)*512,1024+(i%2)*512; o[y:y+512,x:x+512]=cell(n,512,512)
Image.fromarray(o).save("/home/user/porto/game/assets/clutter/plants.webp",quality=84,alpha_quality=80,method=6,exact=True)
