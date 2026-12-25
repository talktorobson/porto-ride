"""Storeys for the buildings that nobody counted: the estimates of EUBUCCO v0.2 (eubucco.com, ODbL), a machine's guess for every building in Europe.
Tested on 745 Porto buildings with counted storeys that EUBUCCO did not know: big misses shrink from 2.1 to 1.7 storeys when it is mixed with our own guess (03_pack.py)."""
import os, urllib.request, numpy as np, pyarrow.parquet as pq, shapely
from pyproj import Transformer
U="https://s3.eubucco.com/eubucco/v0.2/buildings/parquet/nuts_id=PT11/PT11.parquet"; F="data/eubucco_pt11.parquet"
if not os.path.exists(F): urllib.request.urlretrieve(U,F+".part"); os.rename(F+".part",F)
T=Transformer.from_crs(4326,3035,always_xy=True)
b=pq.read_table("data/building.parquet",columns=["id","geometry"])
G=shapely.transform(shapely.from_wkb(b["geometry"].to_numpy(zero_copy_only=False)),lambda p:np.c_[T.transform(p[:,0],p[:,1])])
t=pq.read_table(F,columns=["height","geometry"],filters=[("region_id","==","PT11A")])
g=shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)); h=t["height"].cast("float64").to_numpy()
i,j=shapely.STRtree(g).query(shapely.point_on_surface(G),predicate="within")
o=np.full(len(G),np.nan); o[i]=h[j]
np.savez_compressed("data/heights.npz",id=b["id"].to_numpy(zero_copy_only=False).astype(str),height=o.astype(np.float32))
print("buildings",len(o),"with an estimate",int(np.isfinite(o).sum()))
