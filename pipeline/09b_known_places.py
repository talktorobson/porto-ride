"""Shops the map puts at the wrong door, twice or not at all: pipeline/known_places.json, applied to game/world/places.json after 09_places.py.
{"drop":[[name pattern, x, z, within metres (0: anywhere)]..], "put":[{"name","trade","x","z","size","about"}..]} Running it twice changes nothing."""
import json,re,base64,numpy as np
from packs import unpack
F='game/world/places.json';D=json.load(open(F));K=json.load(open('pipeline/known_places.json'));T=D['trades']
gone=lambda n,x,z:any(re.search(p,n,re.I) and (not r or np.hypot(a-x,b-z)<r) for p,a,b,r in K['drop'])
names={p['name'] for p in K['put']}
D['list']=[l for l in D['list'] if not gone(l[6],l[0],l[1]) and not any(l[6]==p['name'] and np.hypot(l[0]-p['x'],l[1]-p['z'])<45 for p in K['put'])]
D['loose']=[l for l in D['loose'] if not gone(l[3],l[0],l[1]) and l[3] not in names]
W=[]                                               # street fronts near the wanted doors, cut in shop widths as in 09_places.py
for key,b in json.load(open('game/world/houses.json')).items():
    t=unpack(base64.b64decode(b));vi=ri=0
    for q in range(len(t['nr'])):
        for r in range(t['nr'][q]):
            n=int(t['ring'][ri]);ri+=1
            if r==0 and t['mh'][q]<2.4 and t['kind'][q]!=4 and t['hh'][q]>2.8:
                X=t['vx'][vi:vi+n]*t['scale']+t['x'];Z=t['vz'][vi:vi+n]*t['scale']+t['z']
                if any(np.hypot(X-p['x'],Z-p['z']).min()<60 for p in K['put']):
                    sg=1 if float(np.sum(X*np.roll(Z,-1)-np.roll(X,-1)*Z))>0 else -1
                    for i in range(n):
                        j=(i+1)%n;dx,dz=X[j]-X[i],Z[j]-Z[i];L=float(np.hypot(dx,dz))
                        if L<2.8 or t['ef'][vi+i]!=2 or t['op'][vi+i]: continue
                        m=max(1,int(L//4.6))
                        for c in range(m): W.append((X[i]+dx*(c+.5)/m,Z[i]+dz*(c+.5)/m,dz/L*sg,-dx/L*sg,L/m))
            vi+=n
hit=lambda w,l:np.hypot(w[0]-l[0],w[1]-l[1])<(w[4]+l[4])/2-.6 and w[2]*l[2]+w[3]*l[3]>.8
for p in K['put']:
    w=min(W,key=lambda w:np.hypot(w[0]-p['x'],w[1]-p['z']));out=[l for l in D['list'] if hit(w,l)];D['list']=[l for l in D['list'] if not hit(w,l)]
    D['list'].append([round(float(w[0]),2),round(float(w[1]),2),round(float(w[2]),3),round(float(w[3]),3),round(float(w[4]),2),T.index(p['trade']),p['name'],p['size']]);print(p['name'],[round(float(v),1) for v in w],'moved',round(float(np.hypot(w[0]-p['x'],w[1]-p['z'])),1))
    for l in out:                                  # who stood there takes the next free front, or none
        free=[v for v in W if np.hypot(v[0]-l[0],v[1]-l[1])<14 and not any(hit(v,q) for q in D['list'])]
        if free: v=min(free,key=lambda v:np.hypot(v[0]-l[0],v[1]-l[1]));D['list'].append([round(float(v[0]),2),round(float(v[1]),2),round(float(v[2]),3),round(float(v[3]),3),round(float(v[4]),2),*l[5:]])
        else: D['loose'].append([round(l[0],1),round(l[1],1),l[5],l[6]])
        print('   made room:',l[6],'moved on' if free else 'without a front')
json.dump(D,open(F,'w'),ensure_ascii=False,separators=(',',':'));print(len(D['list']),'on a wall')
