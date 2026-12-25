import json,sys,urllib.request,os
from concurrent.futures import ThreadPoolExecutor
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"porto-ride"}),timeout=60).read()
def tex(n,res="1k"):
    f=json.loads(get("https://api.polyhaven.com/files/"+n)); o={}
    for k,s in(("Diffuse","d"),("nor_gl","n"),("Rough","r"),("AO","a")):
        if k in f:
            p=f"/tmp/ph/{n}_{s}.jpg"; open(p,"wb").write(get(f[k][res]["jpg"]["url"])); o[s]=p
    return o
if __name__=="__main__":
    with ThreadPoolExecutor(6) as ex:
        for n,r in zip(sys.argv[1:],ex.map(tex,sys.argv[1:])): print(n,list(r))
