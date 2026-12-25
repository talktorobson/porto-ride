"""Cut the single leaves out of the Poly Haven plant photographs (diffuse and alpha, 2k, in /tmp/trees/src) into /tmp/trees/leaves.pkl, with a contact sheet.
Order: green_leaves, green_twigs, green_book, green_trees."""
import os; os.chdir("/tmp/trees")
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
import pickle
P=[('mag','island_tree_01_leaves_diff.jpg','island_tree_01_leaves_alpha.png',(0,0,2048,2048)),
('elm','shrub_01_Diffuse.jpg','shrub_01_Alpha.png',(0,0,2048,2048)),('gum','shrub_02_Diffuse.jpg','shrub_02_Alpha.png',(0,0,2048,2048)),
('lime','shrub_03_Diffuse.jpg','shrub_03_Alpha.png',(0,0,1250,2048)),('olive','shrub_04_Diffuse.jpg','shrub_04_Alpha.png',(0,0,1300,2048)),
('cam','tree_small_02_leaves_diff.jpg','tree_small_02_leaves_alpha.png',(0,0,1750,2048))]
out={}
tiles=[]
for n,d,a,b in P:
    D=np.asarray(Image.open('src/'+d).convert('RGB'));A=Image.open('src/'+a);A=np.asarray(A).astype(float);A=A if A.ndim==2 else A[...,0];A=A/A.max()
    M=A>.6
    M[:, b[2]:]=0
    O=N.binary_opening(M,iterations=12);L,k=N.label(O)
    for i,sl in enumerate(N.find_objects(L)):
        m=L[sl]==i+1;ar=m.sum()
        h,w=m.shape
        if ar<9000 or ar>500000 or sl[0].start==0 and n!='mag' or h>1200: continue
        pad=14;y0=max(0,sl[0].start-pad);y1=min(2048,sl[0].stop+pad);x0=max(0,sl[1].start-pad);x1=min(2048,sl[1].stop+pad)
        mm=N.binary_dilation(L[y0:y1,x0:x1]==i+1,iterations=5)&M[y0:y1,x0:x1]
        al=A[y0:y1,x0:x1]*N.binary_dilation(mm,iterations=1)
        im=np.dstack([D[y0:y1,x0:x1],(al*255).astype(np.uint8)])
        key=f'{n}{len([q for q in out if q.startswith(n)])}';out[key]=im;tiles.append((key,im))
pickle.dump(out,open('leaves.pkl','wb'))
W=Image.new('RGB',(10*150,(len(tiles)+9)//10*165),(90,90,120));dr=ImageDraw.Draw(W)
for i,(k,im) in enumerate(tiles):
    q=Image.fromarray(im,'RGBA');q.thumbnail((146,146));W.paste(q,(i%10*150,i//10*165),q);dr.text((i%10*150+2,i//10*165+148),f'{k} {im.shape[1]}x{im.shape[0]}',fill='white')
W.save('leaves.jpg');print(len(tiles))
