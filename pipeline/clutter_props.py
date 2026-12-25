"""Pack street things reduced from Poly Haven models (props_raw.json by meshoptimizer) into game/assets/clutter/props.json with one sheet of colour and one of normal and roughness."""
import json,sys,os,numpy as np
from PIL import Image,ImageFilter
sys.path.insert(0,'/home/user/porto/pipeline'); from common import *
O='/home/user/porto/game/assets/clutter/'; S=512; M=json.load(open(sys.argv[1]))
C=np.zeros((S*4,S*4,4),np.uint8); Q=np.zeros((S*2,S*2,3),np.uint8); a={k:[] for k in('p','n','u','ix')}; names=[]; off=[0]; vo=[0]
for m in M: # the _low ones share the picture of their fuller twin
    y,x=m['i']//4,m['i']%4; f=m['img']; c=np.asarray(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS)).astype(float); arm=np.asarray(Image.open(f.replace('_diff_','_arm_')).convert('RGB').resize((S,S),Image.LANCZOS)).astype(float); nr=np.asarray(Image.open(f.replace('_diff_','_nor_gl_')).convert('RGB').resize((S//2,S//2),Image.LANCZOS))
    c*=(.45+.55*arm[...,:1]/255); al=np.full((S,S),255); p=os.path.dirname(os.path.dirname(f))+'/opacity.png'
    if m['n']=='crate' and os.path.exists(p): al=np.asarray(Image.open(p).convert('L').resize((S,S)))
    C[y*S:y*S+S,x*S:x*S+S]=np.dstack([c,al]).clip(0,255); h=S//2; r=np.asarray(Image.fromarray(arm[...,1].astype(np.uint8)).resize((h,h),Image.BOX)); Q[y*h:y*h+h,x*h:x*h+h]=np.dstack([nr[...,0],nr[...,1],r])
    P=np.array(m['p']).reshape(-1,3); U=np.array(m['u']).reshape(-1,2).clip(.002,.998); U=(U+[x,y])/4
    a['p'].append(np.round(P*4000).astype(np.int16)); a['n'].append(np.round(np.array(m['nn']).reshape(-1,3)*127).astype(np.int8).view(np.uint8)); a['u'].append(np.round(U*65535).astype(np.uint16)); a['ix'].append(np.array(m['ix'],np.uint16)); names.append(m['n']); off.append(off[-1]+len(m['ix'])); vo.append(vo[-1]+len(P))
Image.fromarray(C).save(O+'props_c.webp',quality=80,alpha_quality=60,method=6); Image.fromarray(Q).save(O+'props_n.webp',quality=78,method=6)
A={k:np.concatenate(v).ravel() for k,v in a.items()}; A['off']=np.array(off,np.uint32); A['vo']=np.array(vo,np.uint32)
import base64
pack('/tmp/props.bin',{'names':names,'metal':[m['metal'] for m in M]},A); json.dump({'pack':base64.b64encode(open('/tmp/props.bin','rb').read()).decode()},open(O+'props.json','w'))
