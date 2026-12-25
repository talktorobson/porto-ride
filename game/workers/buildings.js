// Turns one packed tile of footprints into meshes: walls with facade coordinates, tiled roofs.
import {loadPack} from '../js/lib.js';
import {houseStyle,wallGrid,splitWall,overMuro} from '../js/style.js';
import earcut from '../lib/earcut.js';
onmessage=async e=>{
  const {url,id,hide}=e.data;
  try{const d=await loadPack(url); const out=build(d,hide||[]); postMessage({id,...out},out.move)}catch(err){postMessage({id,error:String(err)})}
};
class Buf{constructor(){this.n=0;this.cap=4096;this.p=new Int16Array(this.cap*4);this.nn=new Int8Array(this.cap*4);this.c=new Uint8Array(this.cap*4);this.uv=new Uint16Array(this.cap*4);this.a=new Uint8Array(this.cap*4);this.i=[]}
  v(x,y,z,nx,ny,nz,part,c,layer,u,v,l,h,a){ if(this.n===this.cap){this.cap*=2;for(const k of['p','nn','c','uv','a']){const o=this[k],q=new o.constructor(this.cap*4);q.set(o);this[k]=q}}
    const o=this.n*4;this.p[o]=Math.round(x*20);this.p[o+1]=Math.round(y*50);this.p[o+2]=Math.round(z*20);
    this.nn[o]=nx*127;this.nn[o+1]=ny*127;this.nn[o+2]=nz*127;this.nn[o+3]=part;
    this.c[o]=c[0];this.c[o+1]=c[1];this.c[o+2]=c[2];this.c[o+3]=layer;
    this.uv[o]=Math.max(0,u*50);this.uv[o+1]=Math.max(0,v*50);this.uv[o+2]=l*50;this.uv[o+3]=h*50;
    this.a[o]=a[0];this.a[o+1]=a[1];this.a[o+2]=a[2];this.a[o+3]=a[3];return this.n++}
  done(){const s=k=>this[k].slice(0,this.n*4);return{p:s('p'),n:s('nn'),c:s('c'),uv:s('uv'),a:s('a'),i:new Uint32Array(this.i)}}}
function area2(q){let s=0;for(let i=0,j=q.length-1;i<q.length;j=i++)s+=q[j][0]*q[i][1]-q[i][0]*q[j][1];return s}
function inset(q,d){ // ring (positive area), moved inwards by d; null if it folds
  const n=q.length,o=[];
  for(let i=0;i<n;i++){const a=q[(i+n-1)%n],b=q[i],c=q[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const lu=Math.hypot(ux,uz)||1,lv=Math.hypot(vx,vz)||1;ux/=lu;uz/=lu;vx/=lv;vz/=lv;
    const m=1+ux*vx+uz*vz;if(m<.15)return null;o.push([b[0]-(uz+vz)/m*d,b[1]+(ux+vx)/m*d]);}
  for(let i=0;i<n;i++){const j=(i+1)%n;if((o[j][0]-o[i][0])*(q[j][0]-q[i][0])+(o[j][1]-o[i][1])*(q[j][1]-q[i][1])<0)return null}
  return o}
const inside=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function build(d,hide){
  hide=hide.filter(p=>p[0]>d.x&&p[1]>d.z&&p[0]<d.x+2000&&p[1]<d.z+2000);
  const ox=d.x+1000,oz=d.z+1000,parts=[new Buf,new Buf,new Buf,new Buf],y0=d.base.reduce((a,b)=>Math.min(a,b),1e9);
  const N=d.nr.length;let vi=0,ri=0;const info=[];
  for(let b=0;b<N;b++){
    const rings=[],flags=[];
    for(let r=0;r<d.nr[b];r++){const n=d.ring[ri++],q=[],f=[];for(let k=0;k<n;k++,vi++){q.push([d.vx[vi]*d.scale+d.x-ox,d.vz[vi]*d.scale+d.z-oz]);f.push(d.ef[vi]|d.op[vi]<<2)}rings.push(q);flags.push(f)}
    if(hide.length&&hide.some(p=>inside(rings[0],p[0]-ox,p[1]-oz)))continue;
    const o=rings[0];let cx=0,cz=0;for(const p of o){cx+=p[0];cz+=p[1]}cx/=o.length;cz/=o.length;
    const ar=Math.abs(area2(o))/2,kind=d.kind[b],H=d.hh[b],mh=d.mh[b],base=d.base[b],top=d.top[b],floors=Math.max(1,d.floors[b]);
    const S=houseStyle({x:cx+ox,z:cz+oz,kind,floors,hh:H,area:ar,fcol:d.fcol[b],rcol:d.rcol[b]});
    const B=parts[(cx>0?1:0)+(cz>0?2:0)];
    // on a slope the door stands at the mean of the ground, so the front is not all cellar
    const g=base+Math.min(3,(top-base)*.5),yt=g+H,yb=mh>0?g+mh:base-.6;
    info.push(cx+ox,cz+oz,g,H,kind);
    const open=kind===4;
    if(!open)for(let r=0;r<rings.length;r++){const q=rings[r],f=flags[r],n=q.length;
      for(let i=0;i<n;i++){const a=q[i],c=q[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.05)continue;
        const tx=(c[0]-a[0])/L,tz=(c[1]-a[1])/L,nx=tz,nz=-tx,fl=f[i]&3||(overMuro([a[0]+ox,a[1]+oz],[c[0]+ox,c[1]+oz])?2:0),arch=f[i]&4,part=fl===0?2:fl===2?0:1,vb=yb-g,yl=arch?Math.min(yt-.4,g+3.3):yb;
        const face=(a,c,L,S)=>{const G=wallGrid(S,L,H-mh,floors),lay=part===0||S.modern||S.layer<3?S.layer:0,col=part===0||lay===S.layer?S.col:[222,216,204];
          const at=[Math.min(255,G.n),floors,S.seed,S.accent+(S.win||0)*8+(S.modern?64:0)+(kind===1?128:0)+(kind===2||kind===3?32:0)];
          const w=(p,y,u)=>B.v(p[0],y,p[1],nx,0,nz,part,col,lay,u,Math.max(0,y-g+4),L,H,at); // v is stored 4 m up so cellars fit
          const k=w(a,yl,0);w(c,yl,L);w(c,yt,L);w(a,yt,0);B.i.push(k,k+2,k+1,k,k+3,k+2)};
        const sp=part===0&&!arch?splitWall({x:cx+ox,z:cz+oz,kind,floors,hh:H,area:ar},S,L,d.hid[b]>0):null;
        if(sp)for(const q of sp)face([a[0]+tx*q.u0,a[1]+tz*q.u0],[a[0]+tx*q.u1,a[1]+tz*q.u1],q.u1-q.u0,q.style);else face(a,c,L,arch?{...S,bay:99}:S)}}
    roof(B,rings,yt,d.roof[b],S,ar,H,kind,mh);
  }
  const geo=parts.map(p=>p.done()),move=[];for(const g of geo)for(const k in g)move.push(g[k].buffer);
  const inf=new Float32Array(info);move.push(inf.buffer);
  return{geo,ox,oz,info:inf,move}
}
function roof(B,rings,y,type,S,ar,H,kind,mh){
  const q=rings[0].slice();const at=[0,0,S.seed,0];
  if(area2(q)<0)q.reverse();
  const tri=(a,b,c,col,lay,part)=>{let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;if(ny<0&&part!==2){nx=-nx;ny=-ny;nz=-nz;[b,c]=[c,b]}
    const k=B.n;for(const p of[a,b,c])B.v(p[0],p[1],p[2],nx,ny,nz,part,col,lay,0,0,0,0,at);B.i.push(k,k+1,k+2)};
  const flat=(yy,ring,col,lay,part,holes)=>{const co=[],hi=[];for(const p of ring)co.push(p[0],p[1]);if(holes)for(const h of holes){hi.push(co.length/2);for(const p of h)co.push(p[0],p[1])}const t=earcut(co,hi);for(let i=0;i<t.length;i+=3){const f=k=>[co[t[k]*2],yy,co[t[k]*2+1]];tri(f(i),f(i+1),f(i+2),col,lay,part)}};
  const grey=S.modern?[178,174,168]:[190,176,160];
  if(type===5||type===4||type===7){ // dome, spire
    let cx=0,cz=0;for(const p of q){cx+=p[0]/q.length;cz+=p[1]/q.length}const R=Math.sqrt(ar/Math.PI),rise=type===4?R*1.1:R*.95,n=type===4?1:6,col=type===4?S.roof:[120,150,130];let prev=q.map(p=>[p[0],y,p[1]]);
    for(let s=1;s<=n;s++){const a=s/n*Math.PI/2,k=type===4?0:Math.cos(a),yy=y+(type===4?rise:Math.sin(a)*rise),cur=q.map(p=>[cx+(p[0]-cx)*k,yy,cz+(p[1]-cz)*k]);for(let i=0;i<q.length;i++){const j=(i+1)%q.length;tri(prev[i],prev[j],cur[j],col,type===4?2:0,type===4?3:4);if(s<n)tri(prev[i],cur[j],cur[i],col,0,4)}prev=cur}return}
  if(type===1||type===6||rings.length>1&&ar<120||ar<14){return flat(y,q,grey,0,4,rings.slice(1))}
  const sl=.46+S.seed/255*.12;
  if(q.length===4&&rings.length===1){ // ridge along the longer side
    const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let s=L(q[0],q[1])+L(q[2],q[3])>=L(q[1],q[2])+L(q[3],q[0])?0:1;const[a,b,c,e]=[0,1,2,3].map(i=>q[(i+s)%4]);
    const wd=(L(b,c)+L(e,a))/2,ln=(L(a,b)+L(c,e))/2;
    if(wd<16){const m1=[(a[0]+e[0])/2,(a[1]+e[1])/2],m2=[(b[0]+c[0])/2,(b[1]+c[1])/2],hip=type===3?0:Math.min(.5,wd*.5/ln),f=t=>[m1[0]+(m2[0]-m1[0])*t,y+wd/2*sl,m1[1]+(m2[1]-m1[1])*t],A=[a[0],y,a[1]],Bb=[b[0],y,b[1]],C=[c[0],y,c[1]],E=[e[0],y,e[1]],r1=f(hip),r2=f(1-hip);
      tri(A,Bb,r2,S.roof,2,3);tri(A,r2,r1,S.roof,2,3);tri(C,E,r1,S.roof,2,3);tri(C,r1,r2,S.roof,2,3);
      const g=type===3?[S.col,0,2]:[S.roof,2,3];tri(E,A,r1,...g);tri(Bb,C,r2,...g);return}}
  let per=0;for(let i=0;i<q.length;i++){const j=(i+1)%q.length;per+=Math.hypot(q[j][0]-q[i][0],q[j][1]-q[i][1])}
  let dd=Math.min(5.5,1.55*ar/per),ins=null;for(let k=0;k<5&&!ins;k++){ins=inset(q,dd);if(!ins)dd*=.6}
  if(!ins)return flat(y,q,S.roof,2,3,rings.slice(1));
  const yy=y+dd*sl;for(let i=0;i<q.length;i++){const j=(i+1)%q.length,a=[q[i][0],y,q[i][1]],b=[q[j][0],y,q[j][1]],c=[ins[j][0],yy,ins[j][1]],e=[ins[i][0],yy,ins[i][1]];tri(a,b,c,S.roof,2,3);tri(a,c,e,S.roof,2,3)}
  flat(yy,ins,ar>500?grey:S.roof,ar>500?0:2,ar>500?4:3,rings.slice(1));
  for(const h of rings.slice(1))for(let i=0;i<h.length;i++){const j=(i+1)%h.length;tri([h[i][0],y,h[i][1]],[h[j][0],y,h[j][1]],[h[j][0],yy,h[j][1]],S.col,0,2);tri([h[i][0],y,h[i][1]],[h[j][0],yy,h[j][1]],[h[i][0],yy,h[i][1]],S.col,0,2)}
}
