import json, zlib, numpy as np
LON0,LAT0=-8.6109,41.1456           # Sao Bento station is roughly the origin
KX=111320*np.cos(np.radians(LAT0)); KY=111132.0
W,S,E,N=-8.6975,41.1318,-8.5725,41.1895
def proj(lon,lat): return (np.asarray(lon)-LON0)*KX, -(np.asarray(lat)-LAT0)*KY   # x east, z south
X0,Z0=proj(W,N); X1,Z1=proj(E,S)
T=1000                               # tile size in metres
X0=float(np.floor(X0/T)*T); Z0=float(np.floor(Z0/T)*T)
NX=int(np.ceil((X1-X0)/T)); NZ=int(np.ceil((Z1-Z0)/T))
CELL=5.0
GW=int(NX*T/CELL)+1; GH=int(NZ*T/CELL)+1
def pack(path,meta,arrays):
    """JSON header + typed arrays, deflated. arrays: {name: ndarray}"""
    body=b''; idx={}
    for k,a in arrays.items():
        a=np.ascontiguousarray(a); pad=(-len(body))%8; body+=b'\0'*pad
        idx[k]=[a.dtype.name,len(body),int(a.size)]; body+=a.tobytes()
    h=json.dumps({**meta,'_a':idx},ensure_ascii=False,separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%8)
    raw=np.uint32(len(h)).tobytes()+h+body
    z=zlib.compress(raw,9); open(path,'wb').write(z); print(path,len(raw)//1024,'KB ->',len(z)//1024,'KB')
