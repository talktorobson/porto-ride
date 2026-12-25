"""Joins credits/*.json into game/assets/credits.json, which game/credits.html shows. Run after any module changes its credits."""
import json, glob, os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); out={}; seen=set()
for f in sorted(glob.glob(os.path.join(root,'credits','*.json'))):
    k=os.path.splitext(os.path.basename(f))[0]
    try: L=json.load(open(f,encoding='utf-8'))
    except ValueError as e: print('skipped',f,e); continue
    for a in (L if isinstance(L,list) else L.get('items',[])):
        key=(a.get('name'),a.get('url'))
        if key in seen: continue
        seen.add(key); out.setdefault(k,[]).append({q:str(a.get(q) or '') for q in('name','by','licence','url','changes')})
os.makedirs(os.path.join(root,'game','assets'),exist_ok=True)
json.dump(out,open(os.path.join(root,'game','assets','credits.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print({k:len(v) for k,v in out.items()})
