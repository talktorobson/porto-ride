"""Cloth of the rider's jacket: folds, twill, a seam with two rows of stitches. One tile is once round the sleeve (u) and 0.36 m along it (v).
usage: python3 -I pipeline/bike_cloth.py game/assets/bike"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
out=sys.argv[1];Z=1024;rs=np.random.RandomState(8);y,x=np.mgrid[0:Z,0:Z]/Z
def noise(sx,sy):a=N.gaussian_filter(rs.randn(Z,Z),(sy,sx),mode='wrap');return(a-a.mean())/a.std()
S=lambda a,dx,dy:N.map_coordinates(a,[(y*Z+dy)%Z,(x*Z+dx)%Z],order=1,mode='grid-wrap')
h=np.zeros((Z,Z))
# folds run across the sleeve and lean to either side: sharp crests, soft valleys
for i,(sx,sy,a) in enumerate(((170,34,1.25),(120,20,.7),(80,10,.28),(46,6,.12))):
  n=noise(sx,sy);w1,w2=noise(120,60),noise(120,60);n=S(n,w1*22,w2*26+(-1)**i*95*np.sin(2*np.pi*x+i*1.7));r=1-np.abs(n)*1.25;h+=a*np.clip(r,-.6,1)**1*7
h=N.gaussian_filter(h,1.8,mode='wrap')
seam=np.abs(x-.30)*Z;h*=1-.55*np.exp(-(seam/26)**2);h+=2.2*np.clip(1-np.abs((x-.30)*Z-9)/12,0,1)-3.2*np.exp(-(seam/2.0)**2)
st=np.zeros((Z,Z))
for d in(7,17):st=np.maximum(st,np.exp(-(((x-.30)*Z-d)/1.5)**2)*(np.abs((y*Z/9)%1-.5)<.33))
pk=noise(16,3)*np.exp(-(seam/22)**2);h+=1.0*pk
twill=np.sin((x*Z+y*Z)*2*np.pi/8)*.5+.2*np.sin((x*Z-y*Z)*2*np.pi/4);fine=noise(.7,.7)
H=h+.42*twill+.16*fine+.9*st
dy,dx=[(np.roll(H,-1,k)-np.roll(H,1,k))/2 for k in(0,1)]
# uv v grows down the arm; picture rows too (flipY off)
n=np.dstack([-dx*.55,-dy*.55,np.ones_like(H)]);n/=np.linalg.norm(n,axis=2,keepdims=True);Image.fromarray((n*127.5+127.5).clip(0,255).astype('u1')).save(out+'/cloth_n.webp',quality=86,method=6)
lo=h-N.gaussian_filter(h,14,mode='wrap');lo/=np.abs(lo).max()
c=.62*(1+.05*noise(60,60)+.04*twill*.8+.05*fine);c*=1+.38*np.clip(lo,0,1)+.62*np.clip(lo,-1,0);c*=1-.5*np.exp(-(seam/2.2)**2);c=c*(1-st*.7)+.95*st*.7;c+=.10*np.clip(noise(3,2)+noise(40,20)*.6-1.5,0,1)
Image.fromarray((c*255).clip(0,255).astype('u1')).resize((512,512),Image.LANCZOS).save(out+'/cloth.webp',quality=84,method=6)
