"""Pack the page's number files tighter, without losing a bit. Run it last, after anything that writes a pack into game/ (06_web.py, people.py, vehicles.py, green_trees.py ...). It is safe to run twice.
For each array it keeps the smallest of: as it is, differences to the value `step` places back, and the bytes sorted by their place in the number.
The header then says [type, offset, length, step, sorted]. js/lib.js loadPack undoes it. Run from the project folder: python3 pipeline/11_tighten.py"""
import json,base64,zlib,glob,numpy as np
from concurrent.futures import ProcessPoolExecutor
SIZE={'uint8':1,'uint16':2,'int16':2,'uint32':4,'int32':4,'float32':4}
def undo(raw,t,n,step=0,planes=0):
    s=SIZE[t]; a=np.frombuffer(raw,np.uint8)
    if planes: a=a.reshape(s,n).T.reshape(-1)
    a=np.frombuffer(a.tobytes(),f'<u{s}').copy()
    for k in range(step): a[k::step]=np.cumsum(a[k::step],dtype=a.dtype)
    return a
def do(a,step,planes):
    d=a.copy()
    if step: d[step:]=a[step:]-a[:-step]
    b=np.frombuffer(d.tobytes(),np.uint8)
    return (b.reshape(-1,a.itemsize).T if planes else b).tobytes()
def tight(b):
    r=zlib.decompress(b); n=int.from_bytes(r[:4],'little'); h=json.loads(r[4:4+n]); at=4+n; A={}; parts=[]; o=0
    for k,(t,off,ln,*f) in h['_a'].items():
        s=SIZE[t]; a=undo(r[at+off:at+off+ln*s],t,ln,*f); best=None
        for step in ([0] if t=='float32' or ln<8 else [0,1,2,3,4]):
            for planes in ([0,1] if s>1 else [0]):
                c=do(a,step,planes); z=len(zlib.compress(c,6))
                if best is None or z<best[0]: best=(z,c,step,planes)
        _,c,step,planes=best; assert (undo(c,t,ln,step,planes)==a).all()
        pad=-o%4; parts.append(b'\0'*pad+c); o+=pad; A[k]=[t,o,ln]+([step,planes] if step or planes else []); o+=len(c)
    h['_a']=A; j=json.dumps(h,ensure_ascii=False,separators=(',',':')).encode(); j+=b' '*(-(4+len(j))%4)
    out=zlib.compress(len(j).to_bytes(4,'little')+j+b''.join(parts),9); return out if len(out)<len(b) else b
def one(f):
    J=json.load(open(f)); was=now=0
    for k,v in J.items():
        if not isinstance(v,str) or len(v)<200 or (k=='about'): continue
        b=base64.b64decode(v)
        if b[:1]!=b'\x78': continue
        t=tight(b); was+=len(b); now+=len(t); J[k]=base64.b64encode(t).decode()
    if now<was:
        with open(f,'w') as w: w.write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in J.items())+'\n}\n')
    return f,was,now
if __name__=='__main__':
    L=[f for f in glob.glob('game/world/*.json')+glob.glob('game/assets/*/*.json') if f.split('/')[-1] in ('houses.json',) or '"pack"' in open(f).read(3000)]
    with ProcessPoolExecutor() as ex:
        T=[0,0]
        for f,a,b in ex.map(one,L):
            if a: print(f'{f:40}{a/1e6:7.2f} MB {b/1e6:7.2f} MB'); T[0]+=a; T[1]+=b
    print(f'together {T[0]/1e6:.2f} MB, now {T[1]/1e6:.2f} MB')
