"""Turn the packed files in data/packs into what the page loads: JSON for data, a plain picture for the sky's light."""
import json,base64,glob,os
import numpy as np
from PIL import Image
P="data/packs/"; b64=lambda b:base64.b64encode(b).decode()
for f in glob.glob("game/world/*.bin"): os.replace(f,P+os.path.basename(f))
def save(path,o):
    # one record per line
    with open(path,"w") as w: w.write("{\n"+",\n".join(json.dumps(k)+":"+json.dumps(v,ensure_ascii=False,separators=(",",":")) for k,v in o.items())+"\n}\n")
note="Typed arrays with a JSON header, deflated, as base64. Read by loadPack in js/lib.js."
for n in "terrain net rails props walls shore kerbs shops".split(): save(f"game/world/{n}.json",{"about":note,"pack":b64(open(P+n+".bin","rb").read())})
J=json.load(open("game/world/buildings.json"))
if J.get("at"):
    b=open(P+"houses.bin","rb").read(); save("game/world/houses.json",{k:b64(b[o:o+n]) for k,(o,n) in J.pop("at").items()})
    json.dump(J,open("game/world/buildings.json","w"),ensure_ascii=False,separators=(",",":"))
save("game/assets/bike/hand.json",{"about":"Glove mesh: counts, then positions, uv, indices and normals, as base64. Read in js/mods/bike.js.","pack":b64(open(P+"hand.bin","rb").read())})
# sky light: radiance / 12 to the power 1/2.2, as an ordinary picture. Highlights above 12 are the sun, which is a lamp in the game.
raw=open(P+"sky.hdr","rb").read(); i=raw.index(b"\n-Y ")+1; e=raw.index(b"\n",i); _,h,_,w=raw[i:e].split(); h,w=int(h),int(w); d=np.frombuffer(raw,np.uint8,offset=e+1); p=0; im=np.zeros((h,w,4),np.uint8)
for y in range(h):
    assert d[p]==2 and d[p+1]==2; p+=4
    for c in range(4):
        x=0
        while x<w:
            n=int(d[p]); p+=1
            if n>128: im[y,x:x+n-128,c]=d[p]; p+=1; x+=n-128
            else: im[y,x:x+n,c]=d[p:p+n]; p+=n; x+=n
f=im[...,:3]*np.ldexp(1.,im[...,3:].astype(int)-136); y,x=np.unravel_index(f[...,0].argmax(),f.shape[:2]); print("sun at",x,y,"of",w,h)
Image.fromarray((np.clip(f/12,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save("game/tex/light.webp",lossless=True,method=6)
