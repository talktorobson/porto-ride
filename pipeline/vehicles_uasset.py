"""Reads meshes and pictures out of uncooked Unreal 4.26 asset files: only what pipeline/vehicles.py needs. Nothing in the files is ever run."""
import struct,zlib,sys
TAG=b'\xc1\x83\x2a\x9e'
class R:
    def __init__(s,b,p=0): s.b=b;s.p=p
    def i(s): v=struct.unpack_from('<i',s.b,s.p)[0];s.p+=4;return v
    def I(s): v=struct.unpack_from('<I',s.b,s.p)[0];s.p+=4;return v
    def q(s): v=struct.unpack_from('<q',s.b,s.p)[0];s.p+=8;return v
    def f(s): v=struct.unpack_from('<f',s.b,s.p)[0];s.p+=4;return v
    def s_(s):
        n=s.i()
        if n==0:return ''
        if n<0: v=s.b[s.p:s.p-2*n].decode('utf-16le');s.p-=2*n
        else: v=s.b[s.p:s.p+n].decode('latin1');s.p+=n
        return v.rstrip('\0')
class Pkg:
    def __init__(k,path):
        b=k.b=open(path,'rb').read();r=k.r=R(b)
        assert b[:4]==TAG
        r.I();k.legacy=r.i();r.i();k.ue4=r.i();r.i()
        if k.legacy<=-8: k.ue5=k.ue4
        n=r.i();k.custom={}
        for _ in range(n): g=b[r.p:r.p+16].hex();r.p+=16;k.custom[g]=r.i()
        k.hdr=r.i();k.folder=r.s_();k.flags=r.I()
        nc,no=r.i(),r.i()
        if k.ue4>=516 and not(k.flags&0x80000000): k.locid=r.s_()
        if k.ue4>=459: r.i();r.i()
        ec,eo,ic,io=r.i(),r.i(),r.i(),r.i();k.depoff=r.i()
        # names
        r.p=no;k.names=[]
        for _ in range(nc): k.names.append(r.s_());r.p+=4
        r.p=io;k.imp=[]
        for _ in range(ic):
            cp=k.nm();cn=k.nm();o=r.i();nm=k.nm()
            if k.ue4>=520: k.nm()
            k.imp.append((cn,o,nm))
        r.p=eo;k.exp=[]
        for _ in range(ec):
            c,sup=r.i(),r.i()
            if k.ue4>=508: r.i()
            o=r.i();nm=k.nm();r.I();sz,of=r.q(),r.q()
            r.p+=12;r.p+=16;r.I()
            if k.ue4>=365: r.i()
            if k.ue4>=485: r.i()
            if k.ue4>=507: r.p+=20
            k.exp.append(dict(cls=k.obj(c),outer=o,name=nm,size=sz,off=of))
    def nm(k):
        i,n=k.r.i(),k.r.i();return k.names[i]+(f'_{n-1}' if n else '')
    def obj(k,i): return '' if i==0 else k.imp[-i-1][2] if i<0 else (k.exp[i-1]['name'] if i-1<len(k.exp) else f'exp{i}')
def blocks(b):
    """zlib chunk groups: tag, blocksize, total sizes, chunk sizes"""
    p=0;out=[]
    while True:
        p=b.find(TAG,p)
        if p<0:break
        try:
            _,bs,c,u=struct.unpack_from('<qqqq',b,p)
            if bs==131072 and 0<c<len(b) and u>0:
                n=(u+bs-1)//bs;q=p+32;S=[struct.unpack_from('<qq',b,q+16*i) for i in range(n)];q+=16*n;d=b''
                for cs,us in S: d+=zlib.decompress(b[q:q+cs]);q+=cs
                assert len(d)==u;out.append((p,d));p=q;continue
        except Exception as e: pass
        p+=4
    return out
import numpy as np
SZ={0:4,1:3,2:2,3:1,4:1}
def mesh(d,verbose=0):
    r=R(d)
    def bits():
        n=r.i();w=(n+31)//32;b=np.unpackbits(np.frombuffer(d,np.uint8,4*w,r.p),bitorder='little')[:n];r.p+=4*w;return np.nonzero(b)[0]
    def arr(dt,ids,w):
        a=np.full((ids.max()+1 if len(ids) else 0,w),-1,np.int64);n=len(ids)*w;v=np.frombuffer(d,dt,n,r.p).reshape(-1,w);r.p+=4*n
        if len(ids):a[ids]=v
        return a
    def attrs():
        n=r.i();cnt=r.i();out={}
        for _ in range(cnt):
            nm=r.s_().strip();ty=r.I();ne=r.i()
            nch=r.i();ch=[]
            for _ in range(nch):
                if ty in(0,1,2,3,4):
                    es,c=r.i(),r.i();dt='<i4' if ty==4 else '<f4';w=es//4;ch.append(np.frombuffer(d,dt,c*w,r.p).reshape(c,w));r.p+=es*c
                elif ty==5:
                    es,c=r.i(),r.i();ch.append(np.frombuffer(d,np.uint8,c*es,r.p));r.p+=es*c
                else:
                    c=r.i();ch.append([r.s_() for _ in range(c)])
            if ty in SZ:r.p+=4*SZ[ty]
            elif ty==5:r.p+=4
            else:r.s_()
            fl=r.I();out[nm]=ch
            if verbose:print('  attr',nm,ty,ne,nch,[getattr(c,'shape',c) for c in ch],fl)
        return out
    V=bits();VI=bits();vi=arr('<i4',VI,1);E=bits();arr('<i4',E,2);P=bits();pg=arr('<i4',P,2)[:,1:];G=bits()
    if verbose:print(len(V),len(VI),len(E),len(P),len(G),r.p,len(d))
    va,ia,ea,pa,ga=attrs(),attrs(),attrs(),attrs(),attrs()
    T=bits();tr=arr('<i4',T,4)
    if verbose:print('T',len(T),tr[:3],r.p,len(d))
    tri=tr[T];slots=ga.get('ImportedMaterialSlotName',[None])[0]
    return dict(P=va['Position'][0],vi=vi[:,0],T=tri[:,:3],g=pg[tri[:,3],0],N=ia['Normal'][0],UV=ia['TextureCoordinate'],slots=slots,C=ia.get('Color'),pg=pg)
def mats(f):
    """imported slot name -> material name, from the StaticMaterials list"""
    k=Pkg(f);r=k.r;N=k.names;out=[]
    e=[e for e in k.exp if e['cls'] in('StaticMesh','SkeletalMesh')][0]
    ix={n:N.index(n) for n in('MaterialInterface','MaterialSlotName','ImportedMaterialSlotName') if n in N}
    b=k.b;p=e['off'];end=p+e['size'];cur=None
    pat=struct.pack('<ii',ix['MaterialInterface'],0)
    q=b.find(pat,p,end)
    while q>=0:
        r.p=q+8;t=k.nm();sz=r.q()
        if t!='ObjectProperty': q=b.find(pat,q+4,end);continue
        r.p+=1;o=r.i();a=[k.obj(o),None,None]
        for j in(1,2):
            n=k.nm()
            if n=='None':break
            t=k.nm();r.q();r.p+=1;a[j]=k.nm()
        out.append(a);q=b.find(pat,r.p,end)
    return out
def load(f,i=0,verbose=0): return mesh(blocks(open(f,'rb').read())[i][1],verbose)
def skel(f):
    d=max((x for _,x in blocks(open(f,'rb').read())),key=len);r=R(d);h=[r.i() for _ in range(9)]
    n=r.i();dt=np.dtype([('m','u1'),('a','u1',2),('s','<u4'),('w','<u4',3),('tx','<f4',(3,3)),('ty','<f4',(3,3)),('tz','<f4',(3,3))]);F=np.frombuffer(d,dt,n,r.p);r.p+=n*dt.itemsize
    n=r.i();I=np.frombuffer(d,[('w','<f4'),('v','<i4'),('b','<i4')],n,r.p);r.p+=12*n
    M=[r.s_() for _ in range(r.i())]
    n=r.i();P=np.frombuffer(d,'<f4',3*n,r.p).reshape(-1,3);r.p+=12*n
    n=r.i();r.p+=4*n
    B=[]
    for _ in range(r.i()):
        nm=r.s_();r.i();r.i();pa=r.i();t=[r.f() for _ in range(10)];B.append((nm,pa,t))
    n=r.i();dt=np.dtype([('v','<u4'),('c','u1',4),('m','u1',2),('uv','<f4',(4,2))]);W=np.frombuffer(d,dt,n,r.p);r.p+=n*dt.itemsize
    bone=np.zeros(len(P),int);best=np.zeros(len(P))
    for w,v,b in I:
        if w>best[v]:best[v]=w;bone[v]=b
    T=np.arange(3*len(F)).reshape(-1,3);wi=F['w'].reshape(-1)
    return dict(P=P,vi=W['v'][wi].astype(int),T=T,g=F['m'].astype(int),N=F['tz'].reshape(-1,3),UV=[W['uv'][wi][:,0]],slots=M,bones=B,bone=bone)
