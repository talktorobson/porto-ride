// How a Porto house is dressed. Used by the mesh worker and by the close-up facade details, so both agree.
import {rng,hash2} from './lib.js';
export const LAYER={plaster:0,granite:1,roof:2,azulejo:3,brick:9};      // azulejo patterns are layers 3..8 of tex/wall_*
const PLASTER=[[236,230,214],[240,236,226],[226,205,150],[214,170,96],[196,120,80],[172,72,58],[150,54,50],[230,190,170],[168,190,200],[120,150,170],[190,200,170],[222,214,196],[238,222,180],[205,205,200]];
const ACCENT=[[40,70,52],[120,34,34],[36,52,84],[90,60,40],[235,235,230],[60,60,62],[30,92,88],[150,30,40]];
export const accentColour=i=>ACCENT[i%ACCENT.length];
/** b: {x,z,kind,floors,hh,area,fcol,rcol}; the same building always gets the same dress. */
export function houseStyle(b){
  const r=rng(hash2(Math.round(b.x*2),Math.round(b.z*2))), seed=Math.floor(r()*256);
  // how old is this quarter? the centre and the riverside wear tiles and granite
  const d=Math.hypot(b.x+150,b.z+50), gaia=Math.hypot(b.x+300,b.z-900), old=Math.max(0,1-Math.min(d,gaia+500)/2600);
  let layer=0,col,k=b.kind,modern=false;
  const p=r();
  if(k===1){layer=r()<.45?1:0;col=layer?[215,208,196]:[240,238,230]}
  else if(k===2||k===3){col=[[205,200,190],[222,218,208],[180,176,168],[200,170,140]][Math.floor(r()*4)]}
  else if(k>=10){modern=true;if(k===10)layer=9;col=k===10?[236,150,104]:k===11?[240,240,236]:[176,174,168]}
  else if(k===8||k===9||k===7&&b.area>700){col=[[225,222,214],[205,200,190],[236,232,222]][Math.floor(r()*3)];modern=true}
  else if(b.floors>=(old>.55&&k===0?8:6)||(b.area>420&&!(old>.55&&k===0)&&r()>.35*old+.2)){modern=true;col=[[232,228,218],[214,206,190],[200,180,160],[190,190,186],[176,140,116],[238,236,230]][Math.floor(r()*6)]; if(old<.45&&b.floors>=4&&r()<.34){layer=9;col=[[232,146,100],[214,120,84],[224,176,128],[206,150,120]][Math.floor(r()*4)]}else if(r()<.18)layer=3+4}
  else if(p<.16+.34*old){layer=3+Math.floor(r()*6);col=[255,255,255]}
  else if(p>.95-.08*old){layer=1;col=[225,218,205]}
  else col=PLASTER[Math.floor(r()*PLASTER.length)];
  if(b.fcol!==0xFFFFFFFF&&b.fcol!==undefined){col=[b.fcol>>16&255,b.fcol>>8&255,b.fcol&255];const g=(col[0]+col[1]+col[2])/3;col=col.map(v=>Math.min(240,(g+(v-g)*.45)*.7+60));layer=0}
  // a front described by hand (pipeline/known_ribeira.json): #RRGGBB with red%8=3 and green%8=5 keeps its colour, blue%8 names the skin: 0 plaster, 1 granite, 2 azulejo layer 8, 3..7 that azulejo layer
  const hand=b.fcol!==undefined&&(b.fcol&0x070700)===0x030500&&b.fcol!==0x8B4513;if(hand){layer=[0,1,8,3,4,5,6,7][b.fcol&7];col=[b.fcol>>16&255,b.fcol>>8&255,b.fcol&255];modern=k===11||k===12}
  const t=hand?.97+r()*.05:.9+r()*.12; col=col.map(v=>Math.min(255,v*t));
  let roof=[255,255,255].map(v=>v*(.82+r()*.18)); roof[1]*=.94+r()*.06;
  if(b.rcol!==0xFFFFFFFF&&b.rcol!==undefined) roof=[b.rcol>>16&255,b.rcol>>8&255,b.rcol&255];
  return {seed,layer,col,roof,modern,hand,accent:Math.floor(r()*ACCENT.length),bay:modern?3.1:1.95+r()*.75,old};
}
/** Windows of one wall. Cell (i,j): column i of n, storey j of floors. All sizes in metres, u along the wall, v up from the building's base. */
export function wallGrid(style,len,H,floors){
  const n=len<1.7?0:Math.max(1,Math.floor((len-.3)/style.bay)), cw=n?len/n:len, fh=H/Math.max(1,floors);
  const w=Math.min(style.modern?1.7:1.12,cw*.62), h=Math.min(style.modern?1.45:2.05,fh*.7), sill=style.modern?fh*.3:fh*.12;
  return {n,cw,fh,w,h,sill};     // window (i,j): u=(i+.5)*cw±w/2, v=j*fh+sill … +h ; storey 0 holds doors and shops, same w, from v≈0 to min(fh-.45,2.7)
}

/** Long rows drawn as one building on the map are dressed as the narrow houses they are. Returns [{u0,u1,style}] or null. */
export function splitWall(b,style,L,named){
  const row=b.area>450&&style.old>.55&&b.kind===0;     // a whole row in one outline
  if(style.hand||style.modern&&b.floors>=6||named||style.old<.3||L<(row?3.2:13)||![0,5,6].includes(b.kind))return null;
  const n=Math.max(row?1:2,Math.round(L/6.2)),r=rng(hash2(Math.round(b.x*2)+7,Math.round(L*10))),o=[];let c=0;const w=Array.from({length:n},()=>.75+r()*.5),s=w.reduce((a,v)=>a+v,0);
  for(let i=0;i<n;i++){const u0=c,u1=i===n-1?L:c+w[i]/s*L;c=u1;o.push({u0,u1,style:houseStyle({...b,x:b.x+i*3.7+L,z:b.z+i*1.3,area:80,floors:Math.min(5,b.floors),fcol:0xFFFFFFFF,rcol:0xFFFFFFFF})})}return o}

/** Outline of the Muro da Ribeira (OpenStreetMap, ODbL), outside on the right hand. js/mods/ribeira.js builds it as a low wall, so the houses behind have their fronts there. */
export const MURO=[[-130.6,556.9],[-153.5,558],[-153,563.6],[-134.7,563.1],[-134.7,560.3],[-131.7,560.2],[-106.6,559.3],[-79.1,557.1],[-43.4,550.4],[-32.2,548.2],[-12.7,543.9],[32.1,535.1],[31.4,531.7],[4.8,536.3],[4.4,530.8],[.3,531.5],[1.5,537],[-11.4,539.6],[-26.9,542.7],[-27.2,540.8],[-33.3,542],[-32.9,544.5],[-46.6,546.8],[-60.7,550.1],[-78.8,553.3],[-94.2,554.5],[-116.4,556.2]];
/** Does the wall from a to c, a party wall on the map, look out over the Muro? */
export const overMuro=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.3||a[0]<-156||a[0]>34||a[1]<528||a[1]>562)return false;const x=(a[0]+c[0])/2+(c[1]-a[1])/L*.5,z=(a[1]+c[1])/2-(c[0]-a[0])/L*.5;let q=false;for(let i=0,j=MURO.length-1;i<MURO.length;j=i++){const p=MURO[i],s=MURO[j];if(p[1]>z!==s[1]>z&&x<(s[0]-p[0])*(z-p[1])/(s[1]-p[1])+p[0])q=!q}return q};
