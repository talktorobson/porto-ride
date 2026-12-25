"""Smaller copies of the big pictures for phones, in game/phone/. A picture takes four bytes a dot in memory however small its file is, and Safari ends a page that uses too much.
Run from the project folder after changing any picture named here: python3 pipeline/12_phone.py"""
import os
from PIL import Image
L=Image.LANCZOS
# picture, stacked parts, width of the copy, quality. Parts are made smaller one by one so that they do not run into each other.
LIST=[('tex/ground_c',6,512,86),('tex/ground_n',6,512,90),('tex/wall_c',10,512,86),('tex/wall_n',10,512,90),('tex/wear',1,512,88),('tex/sky',1,2048,90),('world/over',2,1500,92),('world/sun',1,1500,92),
  *[(f'assets/centre/{k}',1,1024,88) for k in('bento','carmo','almas','ildefonso','congregados')]]
os.makedirs('game/phone',exist_ok=True)
for name,n,w,q in LIST:
    im=Image.open(f'game/{name}.webp').convert('RGB'); h=im.height//n; k=round(h*w/im.width); out=Image.new('RGB',(w,k*n))
    for i in range(n): out.paste(im.crop((0,i*h,im.width,(i+1)*h)).resize((w,k),L),(0,i*k))
    to=f'game/phone/{name.split("/")[-1]}.webp'; out.save(to,quality=q,method=6); print(to,out.size,os.path.getsize(to)//1024,'KB')
