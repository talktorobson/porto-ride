"""How level are the streets? Looks at every street of the city each 4 m and compares the ground on both sides with the ground in the middle.
python3 tools/tilt.py [folder with terrain.json and net.json] [--worst]. The bare ground is measured with the same triangles the game draws."""
import json,base64,sys,os,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../pipeline'))
from packs import unpack
def load(d,n): return unpack(base64.b64decode(json.load(open(f'{d}/{n}.json'))['pack']))
def ground(t):
    d=(t['lo'].astype(np.uint16)|(t['hi'].astype(np.uint16)<<8)).view(np.int16).astype(np.int64).reshape(-1,(t['w']+1)//2 if 'gap' in t else t['w'])
    if 'gap' not in t: return np.cumsum(d,1)*t['scale']+t['offset']
    a=np.cumsum(d,1); H=np.empty((t['h'],t['w']),np.int64); H[::2,::2]=a; H[::2,1::2]=(a[:,1:]+a[:,:-1])//2; H[1::2,::2]=(a[1:]+a[:-1])//2; H[1::2,1::2]=(a[:-1,1:]+a[1:,:-1])//2
    odd=np.ones(H.shape,bool); odd[::2,::2]=False; v=H[odd]; v[np.cumsum(t['gap'].astype(np.int64))]+=t['fine']; H[odd]=v
    return H*t['scale']+t['offset']
def height(t,H,x,z):
    """The same as World.heightAt in js/world.js."""
    fx=np.clip((x-t['x0'])/t['cell'],0,t['w']-1.001); fz=np.clip((z-t['z0'])/t['cell'],0,t['h']-1.001); i=fx.astype(int); j=fz.astype(int); u=fx-i; v=fz-j
    a,b,c,d=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
    return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))
def samples(n,step=4.):
    """Points along all streets on the ground: x, z, height in the net, direction, width, class, street."""
    X=n['x']*n['scale']+n['x0']; Z=n['z']*n['scale']+n['z0']; Y=n['h']*.01-10; o=[]
    for s in range(len(n['cls'])):
        for i in range(int(n['off'][s]),int(n['off'][s+1])-1):
            if n['lv'][i] or n['lv'][i+1]: continue
            dx,dz=X[i+1]-X[i],Z[i+1]-Z[i]; L=np.hypot(dx,dz)
            if L<.3: continue
            for f in (np.arange(max(1,round(L/step)))+.5)/max(1,round(L/step)): o.append((X[i]+dx*f,Z[i]+dz*f,Y[i]+(Y[i+1]-Y[i])*f,dx/L,dz/L,n['w'][s]/10,n['cls'][s],s,L/max(1,round(L/step))))
    o=np.array(o); x0,z0=n['x0'],n['z0']; return o[(o[:,0]>x0+20)&(o[:,0]<x0+11980)&(o[:,1]>z0+20)&(o[:,1]<z0+6980)]     # streets run on past the edge of the world
def measure(d):
    t,n=load(d,'terrain'),load(d,'net'); H=ground(t); S=samples(n); x,z,y,dx,dz,w,c,s,L=S.T; at=lambda o:height(t,H,x-dz*o,z+dx*o)
    m=at(0*w); tilt=abs(at(w/2)-at(-w/2))/w*100; bump=np.max([abs(at(k*(w/2+2))-m) for k in(-1,-.75,-.5,.5,.75,1)],0)
    return S,tilt,bump,m,n
if __name__=='__main__':
    a=[q for q in sys.argv[1:] if q[0]!='-']; S,tilt,bump,m,n=measure(a[0] if a else 'game/world'); c=S[:,6]; L=S[:,8]
    for nm,k in (('streets for cars',c<=8),('squares, foot and bike ways',(c>8)&(c!=14))):
        T=L[k].sum(); q=lambda b:f'{100*L[k][b[k]].sum()/T:.1f} %'
        print(f"{nm}: {T/1000:.0f} km. Side tilt over 2 %: {q(tilt>2)}, over 5 %: {q(tilt>5)}, over 10 %: {q(tilt>10)}, worst {tilt[k].max():.0f} %. Pavement or edge more than 0.3 m off: {q(bump>.3)}, 1 m: {q(bump>1)}. Net and ground differ by over 0.3 m: {q(abs(m-S[:,2])>.3)}")
    # where a street meets another on a hill, one of them has to lean into the slope of the other: count the rest apart
    from scipy.spatial import cKDTree
    q=np.flatnonzero(c<=8); T=cKDTree(S[q,:2]); at=np.zeros(len(S),bool); p=T.query_pairs(16,output_type='ndarray'); A,B=np.r_[q[p[:,0]],q[p[:,1]]],np.r_[q[p[:,1]],q[p[:,0]]]
    at[A[(S[A,7]!=S[B,7])&(np.hypot(*(S[A,:2]-S[B,:2]).T)<(S[A,5]+S[B,5])/2+3)&(abs(S[A,3]*S[B,3]+S[A,4]*S[B,4])<.9)]]=True; k=(c<=8)&~at; T=L[k].sum(); print(f"streets for cars away from crossings: {T/1000:.0f} km. Side tilt "+', '.join(f"over {b} %: {100*L[k][tilt[k]>b].sum()/T:.2f} % ({L[k][tilt[k]>b].sum()/1000:.1f} km)" for b in(2,5,10)))
    k=c<=8; st=np.unique(S[k,7]); bad=np.unique(S[k&(tilt>5),7]); nn=lambda q:len({n['names'][n['name'][int(i)]] for i in q}-{''}); print(f'named car streets with a spot over 5 %: {nn(bad)} of {nn(st)}')
    if '--worst' in sys.argv:
        k=np.flatnonzero(c<=8); k=k[np.argsort(-(tilt[k]/10+bump[k]))]; seen=set()
        for i in k:
            q=n['names'][n['name'][int(S[i,7])]]
            if q in seen: continue
            seen.add(q); print(f'{q or "(no name)":40} {S[i,0]:.0f},{S[i,1]:.0f} tilt {tilt[i]:.0f} % edge {bump[i]:.1f} m')
            if len(seen)>25: break
