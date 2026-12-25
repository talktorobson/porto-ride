// How a Porto house is dressed. Used by the mesh worker and by the close-up facade details, so both agree.
import {rng,hash2} from './lib.js';
export const LAYER={plaster:0,granite:1,roof:2,azulejo:3,brick:9};      // azulejo patterns are layers 3..8 of tex/wall_*
const ACCENT=[[40,70,52],[120,34,34],[36,52,84],[90,60,40],[235,235,230],[60,60,62],[30,92,88],[150,30,40]];
export const accentColour=i=>ACCENT[i%ACCENT.length];
/** Window sizes: [greatest width, greatest height, sill as part of a storey]. The far view (materials.js) reads the same table, so a wall keeps its windows as you come near. */
export const WIN=[[1.12,2.05,.12],[.95,1.3,.26],[1.4,1.5,.27],[1.05,1.65,.2]],WINM=[[1.7,1.45,.3],[2.4,1.5,.28],[1.45,1.3,.31],[2,2.15,.06]];
/** The kinds of Porto house. pal: plaster colours, tile and stone: how often the front wears azulejo or granite, win: line of WIN or WINM, bay: metres from window to window,
 *  bal: chances of [none, long balcony then small ones, long ones on every floor, small ones, low railings, long one then railings], sash: window paint, shut: outside shutters, frame: stone or thin painted. */
export const TYPES={
  ribeira:{pal:[[222,176,92],[206,142,62],[178,84,58],[160,62,50],[224,190,160],[236,228,208],[238,232,216],[186,196,190],[212,160,120],[230,206,140]],tile:.3,stone:.05,win:0,bay:[1.7,.35],bal:[.04,.12,.44,.12,.26,.02],sash:[[232,230,220],[232,230,220],[38,70,54],[104,34,32]],frame:'stone'},
  bourgeois:{pal:[[236,230,214],[226,205,150],[230,190,170],[168,190,200],[190,200,170],[196,120,80],[240,236,226]],tile:.64,stone:.05,win:0,bay:[1.95,.5],bal:[.03,.3,.05,.34,.1,.18],sash:[[236,234,228],[232,230,220],[232,230,220],[38,70,54],[104,34,32]],frame:'stone'},
  granite:{pal:[[225,218,205]],tile:0,stone:1,win:0,bay:[2.3,.5],bal:[.1,.46,.04,.36,.04,0],sash:[[232,230,220],[60,62,60]],frame:'stone'},
  cottage:{pal:[[242,240,232],[242,240,232],[238,232,214],[232,212,160],[226,196,180],[190,206,212],[204,212,190]],tile:.16,stone:.05,win:1,bay:[2.2,.7],bal:[1,0,0,0,0,0],sash:[[236,234,228],[38,70,54],[104,34,32],[82,54,36]],shut:.12,frame:'thin'},
  villa:{pal:[[242,238,226],[240,232,208],[234,214,196],[232,206,150],[214,222,218],[238,236,230]],tile:.05,stone:.08,win:3,bay:[2.7,.9],bal:[.62,0,0,.3,.08,0],sash:[[236,234,228],[236,234,228],[38,70,54]],shut:.62,frame:'thin'},
  estado:{pal:[[232,226,208],[222,212,190],[214,202,186],[206,204,196],[226,206,186],[208,214,200],[236,228,204]],tile:.12,stone:0,win:2,bay:[2.6,.5],bal:[.44,0,.06,.42,.08,0],sash:[[222,222,218],[232,230,220],[82,54,36]],frame:'thin'},
  brick:{modern:true,win:2,bay:[2.9,.5],pal:[[232,146,100],[214,120,84],[224,166,118],[206,150,120]]},
  flats:{modern:true,win:0,bay:[3.1,.4],pal:[[236,234,228],[232,228,218],[214,206,190],[204,190,168],[190,190,186],[240,240,236],[222,206,184]]}};
const near=(b,x,z,r)=>Math.hypot(b.x-x,b.z-z)<r;
/** Which kind stands here: quarter first, then storeys and size. p: a number from 0 to 1. */
function typeOf(b,old,p){
  const f=b.floors,a=b.area,river=near(b,-120,420,460)||near(b,-889,289,330)||near(b,-300,880,430),foz=b.x<-4300&&b.z>-2700&&b.z<150,village=near(b,-5230,-420,430)||near(b,-3110,289,330)||near(b,-3750,-150,260);
  if(river)return f<=1?'cottage':a>600&&f<=2?'cottage':'ribeira';
  if(f<=2&&a<115||village&&f<=2)return old>.6&&f===2&&p<.5?'bourgeois':'cottage';
  if(village)return p<.6?'bourgeois':'estado';
  if(foz)return f<=3?'villa':'estado';
  if(old>.62)return f>=4&&a>330&&near(b,-20,-350,520)?'granite':p<.86?'bourgeois':'estado';
  if(old>.3)return a>240&&f<=3&&p<.4?'villa':p<.56?'bourgeois':'estado';
  return f<=3&&a<420?(p<.52?'villa':f<=2&&p<.75?'cottage':'estado'):'estado'}
/** b: {x,z,kind,floors,hh,area,fcol,rcol}; the same building always gets the same dress. */
export function houseStyle(b){
  const r=rng(hash2(Math.round(b.x*2),Math.round(b.z*2))), seed=Math.floor(r()*256);
  // how old is this quarter? the centre and the riverside wear tiles and granite
  const d=Math.hypot(b.x+150,b.z+50), gaia=Math.hypot(b.x+300,b.z-900), old=Math.max(0,1-Math.min(d,gaia+500)/2600), k=b.kind;
  const plain=k===0||k===5||k===6||k===7&&b.area<=700||k===4;
  let layer=0,col,modern=false,type='estado';
  const p=r(),q=r(),pick=l=>l[Math.floor(r()*l.length)];
  if(k===1){layer=q<.45?1:0;col=layer?[215,208,196]:[240,238,230];type='bourgeois'}
  else if(k===2||k===3){col=pick([[205,200,190],[222,218,208],[180,176,168],[200,170,140]]);type='cottage'}
  else if(k===10||k===11||k===12){type=k===10?'brick':'flats';col=k===10?[236,150,104]:k===11?[240,240,236]:[176,174,168]}
  else if(!plain)type='flats';
  else if(b.floors>=(old>.55&&k===0?8:6)||b.area>420&&!(old>.55&&k===0)&&q>.35*old+.2)type=old<.45&&b.floors>=4&&p<.34?'brick':'flats';
  else type=typeOf(b,old,p);
  const T=TYPES[type];modern=!!T.modern;
  if(type==='brick')layer=9;
  if(!col){col=pick(T.pal);const t=r();if(!modern){if(t<T.tile){layer=3+Math.floor(r()*6);col=[255,255,255]}else if(t<T.tile+T.stone){layer=1;col=[225,218,205]}}else if(type==='flats'&&t<.1)layer=7}
  if(b.fcol!==0xFFFFFFFF&&b.fcol!==undefined){col=[b.fcol>>16&255,b.fcol>>8&255,b.fcol&255];const g=(col[0]+col[1]+col[2])/3;col=col.map(v=>Math.min(240,(g+(v-g)*.45)*.7+60));layer=0}
  // a front described by hand (pipeline/known_ribeira.json): #RRGGBB with red%8=3 and green%8=5 keeps its colour, blue%8 names the skin: 0 plaster, 1 granite, 2 azulejo layer 8, 3..7 that azulejo layer
  const hand=b.fcol!==undefined&&(b.fcol&0x070700)===0x030500&&b.fcol!==0x8B4513;if(hand){layer=[0,1,8,3,4,5,6,7][b.fcol&7];col=[b.fcol>>16&255,b.fcol>>8&255,b.fcol&255];modern=k===11||k===12}
  const t=hand?.97+r()*.05:.9+r()*.12; col=col.map(v=>Math.min(255,v*t));
  let roof=[255,255,255].map(v=>v*(.82+r()*.18)); roof[1]*=.94+r()*.06;
  if(b.rcol!==0xFFFFFFFF&&b.rcol!==undefined) roof=[b.rcol>>16&255,b.rcol>>8&255,b.rcol&255]; if(roof[0]>190&&roof[1]<70&&roof[2]<70)roof=[205,150,120];     // "red" on the map means tiles, not paint
  if(modern&&!T.modern||!modern&&T.modern)type=modern?'flats':'estado';
  if(hand&&b.floors>2&&(Math.abs(b.x+15+(b.z+240)*.12)<75&&b.z<-60&&b.z>-385||b.x>-352&&b.x<-222&&b.z>-180&&b.z<-55||Math.hypot(b.x+417,b.z-111)<30))type='granite';     // the stone palaces of the avenue
  if(hand&&type==='estado'&&b.floors>3&&(b.x>-230&&b.x<-50&&b.z>-100&&b.z<5||b.x>280&&b.x<460&&b.z<-200&&b.z>-480||b.x>-580&&b.x<-430&&b.z<-355&&b.z>-680)||hand&&!modern&&b.x>-1720&&b.x<-1674&&b.z>-1400&&b.z<-1370)type='bourgeois'; // Clérigos, Santa Catarina, Cedofeita, facing Casa da Música: long windows and iron balconies
  const Y=TYPES[type],win=type==='flats'?[0,1,3,0][Math.floor(r()*4)]:Y.win;
  return {seed,type,layer,col,roof,modern,hand,win,accent:Math.floor(r()*ACCENT.length),bay:Y.bay[0]+r()*Y.bay[1],old};
}
/** Windows of one wall. Cell (i,j): column i of n, storey j of floors. All sizes in metres, u along the wall, v up from the building's base. */
export function wallGrid(style,len,H,floors){
  const n=len<1.7?0:Math.max(1,Math.floor((len-.3)/style.bay)), cw=n?len/n:len, fh=H/Math.max(1,floors);
  const W=(style.modern?WINM:WIN)[style.win||0], w=Math.min(W[0],cw*.68), h=Math.min(W[1],fh*.7), sill=fh*W[2];
  return {n,cw,fh,w,h,sill};     // window (i,j): u=(i+.5)*cw±w/2, v=j*fh+sill … +h ; storey 0 holds doors and shops, same w, from v≈0 to min(fh-.45,2.7)
}

/** Long rows drawn as one building on the map are dressed as the narrow houses they are. Returns [{u0,u1,style}] or null. */
export function splitWall(b,style,L,named){
  const row=b.area>450&&style.old>.55&&b.kind===0;     // a whole row in one outline
  if(style.hand||style.type==='brick'||style.type==='villa'||style.modern&&b.floors>=6||named||style.old<.3||L<(row?3.2:13)||![0,5,6].includes(b.kind))return null;
  const n=Math.max(row?1:2,Math.round(L/6.2)),r=rng(hash2(Math.round(b.x*2)+7,Math.round(L*10))),o=[];let c=0;const w=Array.from({length:n},()=>.75+r()*.5),s=w.reduce((a,v)=>a+v,0);
  for(let i=0;i<n;i++){const u0=c,u1=i===n-1?L:c+w[i]/s*L;c=u1;o.push({u0,u1,style:houseStyle({...b,x:b.x+i*3.7+L,z:b.z+i*1.3,area:80,floors:Math.min(5,b.floors),fcol:0xFFFFFFFF,rcol:0xFFFFFFFF})})}return o}

/** Outline of the Muro da Ribeira (OpenStreetMap, ODbL), outside on the right hand. js/mods/ribeira.js builds it as a low wall, so the houses behind have their fronts there. */
export const MURO=[[-130.6,556.9],[-153.5,558],[-153,563.6],[-134.7,563.1],[-134.7,560.3],[-131.7,560.2],[-106.6,559.3],[-79.1,557.1],[-43.4,550.4],[-32.2,548.2],[-12.7,543.9],[32.1,535.1],[31.4,531.7],[4.8,536.3],[4.4,530.8],[.3,531.5],[1.5,537],[-11.4,539.6],[-26.9,542.7],[-27.2,540.8],[-33.3,542],[-32.9,544.5],[-46.6,546.8],[-60.7,550.1],[-78.8,553.3],[-94.2,554.5],[-116.4,556.2]];
/** Does the wall from a to c, a party wall on the map, look out over the Muro? */
export const overMuro=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.3||a[0]<-156||a[0]>34||a[1]<528||a[1]>562)return false;const x=(a[0]+c[0])/2+(c[1]-a[1])/L*.5,z=(a[1]+c[1])/2-(c[0]-a[0])/L*.5;let q=false;for(let i=0,j=MURO.length-1;i<MURO.length;j=i++){const p=MURO[i],s=MURO[j];if(p[1]>z!==s[1]>z&&x<(s[0]-p[0])*(z-p[1])/(s[1]-p[1])+p[0])q=!q}return q};
