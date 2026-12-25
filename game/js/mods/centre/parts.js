// Bigger pieces several landmarks share: towers, gables, plain blocks.
import {M,Kit,mk} from './kit.js';
const PI=Math.PI;
export const chsq=(h,c)=>[[-h+c,h],[h-c,h],[h,h-c],[h,-h+c],[h-c,-h],[-h+c,-h],[-h,-h+c],[-h,h-c]];
export const oct=(r,n=8,a=PI/8)=>Array.from({length:n},(_,i)=>{const t=PI/2+a-i*2*PI/n;return[r*Math.cos(t),r*Math.sin(t)]});
export const shift=(p,x,z)=>p.map(q=>[q[0]+x,q[1]+z]);
/** one stage of a square tower with cut corners, centred on the frame. ops(i): openings of side i (0 front, 1 right, 2 back, 3 left), x from the middle */
export function stage(K,h,c,y0,y1,ops=()=>[],{back=false,depth=.5,trim=M.carved,wall=null,deco=null,corner=null}={}){
  const w=h-c;for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>{K.at(0,0,h,0,()=>{K.use(wall||K.m,()=>K.facade(2*w,y1,ops(i),{x0:-w,y0,depth,trim,back}));deco&&deco(i)});
    if(c>0)K.at(w,0,h,PI/4,()=>{const L=c*Math.SQRT2;K.use(corner||wall||K.m,()=>{K.face([0,y0,0],[L,y0,0],[L,y1,0],[0,y1,0]);if(back)K.face([L,y0,-depth],[0,y0,-depth],[0,y1,-depth],[L,y1,-depth])})})})}
export const lid=(K,path,y)=>K.cap(path,y);
export const under=(K,h,y)=>K.face([-h,y,-h],[h,y,-h],[h,y,h],[-h,y,h]);
/** onion or bell shaped cap; prof as in lathe; square plan if n=4 */
export function vane(K,x,y,z,h){K.use(M.iron,()=>{K.lathe(x,z,[[.07,y],[.05,y+h]],5);K.box(x-h*.25,x+h*.25,y+h*.7,y+h*.7+.08,z-.04,z+.04,'');});K.use(M.gold,()=>K.ball(x,y+h*.22,z,h*.09,8))}
/** baroque gable outline over width w from height y, total rise h: list of points left to right */
export function scrollGable(x0,x1,y,h,{sh=.32,mid=.42,flat=.12}={}){const c=(x0+x1)/2,w=(x1-x0)/2,L=[],n=6;L.push([-w,0],[-w,h*.04]);
  for(let i=0;i<=n;i++){const t=i/n*PI/2;L.push([-w+w*(1-mid)*.55*Math.sin(t),h*.04+h*sh*(1-Math.cos(t))])}
  for(let i=1;i<=n;i++){const t=i/n;L.push([-w+w*(1-mid)*.55+w*(1-mid)*.45*t,h*(.04+sh)+h*.16*Math.sin(t*PI/2)])}
  for(let i=1;i<=n;i++){const t=i/n;L.push([-w*mid+w*(mid-flat)*t,h*(.2+sh)+h*(.8-sh)*(.5-.5*Math.cos(t*PI))])}
  return[...L.map(p=>[c+p[0],y+p[1]]),...L.reverse().map(p=>[c-p[0],y+p[1]])]}
/** rows of openings spread evenly */
export function rows(w,n,list,x0=0){const o=[],b=w/n;for(let i=0;i<n;i++)for(const r of list)if(!r.at||r.at(i,n))o.push({...r,x:x0+(i+.5)*b});return o}
/** a plain block over a plan with the same dress on each wall. sides(L,i) → openings */
export function block(K,path,y0,y1,sides,{trim=M.carved,depth=.3,wall=null,quoin=0,plinth=0,cor=.4,top=false}={}){const n=path.length;for(let i=0;i<n;i++){const a=path[i],b=path[(i+1)%n];K.wall(a[0],a[1],b[0],b[1],0,L=>{K.use(wall||K.m,()=>K.facade(L,y1,L>1.5?sides(L,i):[],{y0,depth,trim}));if(quoin&&L>3)K.use(trim,()=>{K.box(0,quoin,y0,y1,0,.08,'bd');K.box(L-quoin,L,y0,y1,0,.08,'bd')});if(plinth)K.use(trim,()=>K.box(0,L,y0,plinth,0,.12,'bd'))})}
  if(cor)K.use(trim,()=>K.cornice(path,y1-.1,cor,cor*1.2));if(top)K.cap(path,y1)}
/** steps in front of a door, in the wall frame: nosing at z0, going out */
export function steps(K,x,w,y0,y1,z,run=.34,wrap=true){const n=Math.max(1,Math.round((y1-y0)/.17)),r=(y1-y0)/n;for(let i=0;i<n;i++){const k=(n-1-i)*run+run,e=wrap?k-run:0;K.box(x-w/2-e,x+w/2+e,i?y0+r*i:y0-2,y0+r*(i+1),z,z+k,'bd')}return n*run}
export {Kit,M,mk};
/** paints part of a picture on a wall: px [left,top,right,bottom] in the picture of size W x H lands on x0..x1, y0..y1 */
export function pic(name,W,H,px,x0,y0,x1,y1){const u0=px[0]/W,u1=px[2]/W,v0=1-px[3]/H,v1=1-px[1]/H,w=(x1-x0)/(u1-u0),h=(y1-y0)/(v1-v0);return[name,x0-u0*w,y0-v0*h,x0-u0*w+w,y0-v0*h+h]}
