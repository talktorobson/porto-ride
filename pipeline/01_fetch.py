"""Pull the Porto extract of Overture Maps (OpenStreetMap et al.) from its public bucket."""
import os, time, sys
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
from pyarrow import fs
R="overturemaps-us-west-2/release/2026-12-16.0"
W,S,E,N=-8.700,41.130,-8.570,41.192
kw={}
p=os.environ.get("HTTPS_PROXY")
if p: kw["proxy_options"]=p
s3=fs.S3FileSystem(anonymous=True,region="us-west-2",**kw)
os.makedirs("data",exist_ok=True)
for th,ty in [("transportation","segment"),("buildings","building"),("buildings","building_part"),("base","water"),("base","land_use"),("base","land"),("base","infrastructure"),("places","place")]:
    t=time.time()
    try:
        d=ds.dataset(f"{R}/theme={th}/type={ty}/",filesystem=s3,format="parquet")
        f=(pc.field("bbox","xmin")<E)&(pc.field("bbox","xmax")>W)&(pc.field("bbox","ymin")<N)&(pc.field("bbox","ymax")>S)
        tb=d.to_table(filter=f); pq.write_table(tb,f"data/{ty}.parquet")
        print(ty,tb.num_rows,round(time.time()-t),flush=True)
    except Exception as e: print(ty,"ERR",str(e)[:300],flush=True)
