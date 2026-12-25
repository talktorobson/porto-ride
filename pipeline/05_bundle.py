"""Join the many small tiles into a few files, with an index in buildings.json."""
import json,os,glob,shutil
from common import NX,NZ
src="data/tiles"; out="game/world"; os.makedirs(src,exist_ok=True)
for f in glob.glob(out+"/b_*.bin")+glob.glob(out+"/m_*.webp"): os.replace(f,src+"/"+os.path.basename(f))
J=json.load(open(out+"/buildings.json")); b=b""; J["at"]={}
for x,z in J["tiles"]:
    d=open(f"{src}/b_{x}_{z}.bin","rb").read(); J["at"][f"{x}_{z}"]=[len(b),len(d)]; b+=d
open(out+"/houses.bin","wb").write(b)
# ground masks stay ordinary WebP pictures, one per square kilometre
J["masks"]=[]
for x in range(NX):
    for z in range(NZ):
        f=f"m_{x}_{z}.webp"
        if os.path.exists(f"{src}/{f}"): shutil.copy(f"{src}/{f}",f"{out}/{f}"); J["masks"].append(f"{x}_{z}")
# squares of open sea are one and the same picture: keep it once
seen={}; J["maskAt"]={}
for k in J["masks"]:
    f=f"{out}/m_{k}.webp"; h=open(f,"rb").read()
    if h in seen: J["maskAt"][k]=seen[h]; os.remove(f)
    else: seen[h]=k
for f in glob.glob(out+"/ground_*.bin"): os.remove(f)
json.dump(J,open(out+"/buildings.json","w"),ensure_ascii=False,separators=(",",":"))
