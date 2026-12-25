"""Add the brick layer (Poly Haven brick_wall_12, CC0) under the nine wall pictures. Run once after 04_textures.py."""
import json,urllib.request,io,numpy as np
from PIL import Image
from scipy import ndimage
S=1024
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"porto-ride/1.0"}),timeout=60).read()
f=json.loads(get("https://api.polyhaven.com/files/brick_wall_12"))
pic=lambda k:np.asarray(Image.open(io.BytesIO(get(f[k]["1k"]["jpg"]["url"]))).convert("RGB").resize((S,S),Image.LANCZOS)).astype(float)/255
a=pic("Diffuse"); lo=np.stack([ndimage.gaussian_filter(a[...,i],110,mode="wrap") for i in range(3)],-1); m=a.mean((0,1)); a=a*(m/(lo*.75+m*.25))
g=a.mean(-1,keepdims=True); a=g+(a-g)*.15; c=np.clip(a*.62/a.mean((0,1)),0,1)
N=pic("nor_gl"); n=np.dstack([N[...,0],N[...,1],pic("Rough")[...,0]])
for p,l,q in(("wall_c",c,86),("wall_n",n,90)):
    P=f"game/tex/{p}.webp"; w=np.asarray(Image.open(P).convert("RGB"))[:9*S]; Image.fromarray(np.vstack([w,(l*255+.5).astype(np.uint8)])).save(P,quality=q,method=5); print(p,Image.open(P).size)
