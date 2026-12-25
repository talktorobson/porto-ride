"""Read the page's packed number files, also after 11_tighten.py has packed them tighter (js/lib.js loadPack does the same in the page)."""
import json,zlib,numpy as np
def undo(raw,t,n,step=0,planes=0):
    """The numbers of one array: put the bytes back in order, then add up the differences to the value `step` places back."""
    t=np.dtype(t).newbyteorder('<'); a=np.frombuffer(raw,np.uint8)
    if planes: a=a.reshape(t.itemsize,n).T.reshape(-1)
    a=np.frombuffer(a.tobytes(),f'<u{t.itemsize}').copy()
    for k in range(step): a[k::step]=np.cumsum(a[k::step],dtype=a.dtype)
    return a.view(t)
def unpack(b):
    r=zlib.decompress(b); n=int.from_bytes(r[:4],'little'); h=json.loads(r[4:4+n]); at=4+n; out={k:v for k,v in h.items() if k!='_a'}
    for k,(t,o,l,*how) in h['_a'].items(): out[k]=undo(r[at+o:at+o+l*np.dtype(t).itemsize],t,l,*how)
    return out
