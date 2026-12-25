// The Gaia side: Mosteiro da Serra do Pilar, the port wine lodges with their rooftop letters, and the cable car.
import * as THREE from 'three';
import {PLASTER,GRANITE,ROOF,PLAIN,LIT,Kit,rect,inset,clip,centre} from './kit.js';
import {F,LODGES} from './feet.js';
import {rng} from '../../lib.js';
const TAU=Math.PI*2,WHITE=0xece8de,STONE=0xaca69a,TILE=0xe0c4b0;
export function pilar(G,M){
  for(const k of['pil_e','pil_n','pil_s','pil_m','pil_c','pil_ch','pil_r'])for(const p of F[k].hide)G.hideAt(...p);
  for(const p of[[184.2,789.4],[178.3,768],[167.9,781.6],[150.5,796.6],[150.4,785.7],[188.6,886.8],[179.4,889.1]])G.hideAt(...p);
  const W=G.world,cx=233.6,cz=823.9,R=15.9,qx=281.6,qz=808.5;
  M.add({name:'Serra do Pilar',x:252,z:805,r:60,near:330,*build(k,L){
    const N=L?72:36,pil=24,y0=60,eave=82,ang=i=>i/pil*TAU-.13;
    // ---- the round church
    k.set(STONE,GRANITE,.9).lathe(cx,cz,[[R+.5,y0],[R+.5,68.2],[R+.2,68.6],[R,68.6]],N);
    k.set(WHITE,PLASTER,.9).lathe(cx,cz,[[R,68.6],[R,eave-1.4]],N);
    k.set(STONE,GRANITE,.85).lathe(cx,cz,[[R+.15,eave-1.4],[R+.3,eave-1.1],[R+.3,eave-.6],[R+1.1,eave-.1],[R+1.1,eave+.2],[R-2.6,eave+.5]],N);
    for(let i=0;i<pil;i++){const a=ang(i),c=Math.cos(a),s=Math.sin(a);k.at(cx+c*R,0,cz+s*R,Math.PI/2-a);k.set(STONE,GRANITE,.9).box(0,74.6,.18,.62,6,.42,'yz');if(L){k.box(0,68.9,.2,.8,.5,.6,'yz').box(0,80.4,.2,.8,.35,.6,'yz')}
      if(i%2===0){const b=ang(i+.5),e=Math.cos(b),f=Math.sin(b);k.at(cx+e*(R-.02),0,cz+f*(R-.02),Math.PI/2-b).set(WHITE,PLASTER,.9);k.wall2(1.3,73.3,78.6,L)}
    }k.at();yield;
    // terrace over the cornice: balusters and balls
    k.set(STONE,GRANITE,.9).lathe(cx,cz,[[R+.55,eave+1.35],[R+.55,eave+1.6],[R+.05,eave+1.6],[R+.05,eave+1.35]],N);
    if(L)for(let i=0;i<96;i++){const a=i/96*TAU;k.tube([cx+Math.cos(a)*(R+.3),eave+.2,cz+Math.sin(a)*(R+.3)],[cx+Math.cos(a)*(R+.3),eave+1.4,cz+Math.sin(a)*(R+.3)],.14,.1,5)}else k.lathe(cx,cz,[[R+.3,eave+.2],[R+.3,eave+1.4]],N);
    for(let i=0;i<pil;i++){const a=ang(i),x=cx+Math.cos(a)*(R+.3),z=cz+Math.sin(a)*(R+.3);k.at(x,0,z,Math.PI/2-a).box(0,eave+.9,0,.38,.85,.38);k.at().lathe(x,z,[[.3,eave+1.75],[.14,eave+2.1],[.36,eave+2.6],[.26,eave+3],[.02,eave+3.9]],L?8:5)}
    yield;
    // drum, half ball and lantern
    const r2=13.1,yd=eave+3.3;k.set(WHITE,PLASTER,.9).lathe(cx,cz,[[r2,eave],[r2,yd]],N);k.set(STONE,GRANITE,.9).lathe(cx,cz,[[r2+.1,yd-.5],[r2+.6,yd-.1],[r2+.6,yd+.25],[r2-.4,yd+.45]],N);
    const dome=[];for(let i=0;i<=(L?18:9);i++){const t=i/(L?18:9)*Math.PI/2*.93;dome.push([12.7*Math.cos(t),yd+.4+10.2*Math.sin(t)])}k.set(0xbdb4a4,PLASTER,.95).lathe(cx,cz,dome,N);
    k.set(0x9d9486,GRANITE,.95);for(let i=0;i<12;i++){const a=ang(i*2);for(let j=0;j<(L?14:6);j++){const f=t=>[cx+Math.cos(a)*(12.78*Math.cos(t)),yd+.4+10.28*Math.sin(t),cz+Math.sin(a)*12.78*Math.cos(t)],n=L?14:6;k.tube(f(j/n*1.44),f((j+1)/n*1.44),.24,.24,5)}}
    const yl=yd+10.4;k.set(STONE,GRANITE,.9).lathe(cx,cz,[[2.6,yl-.6],[2.6,yl+.4],[2.2,yl+.5]],16);k.set(WHITE,PLASTER,.9).lathe(cx,cz,[[1.7,yl+.4],[1.7,yl+3.6]],16);k.set(0x20262a,PLAIN,.15);for(let i=0;i<8;i++){const a=i/8*TAU;k.at(cx+Math.cos(a)*1.62,0,cz+Math.sin(a)*1.62,Math.PI/2-a).box(0,yl+2.05,0,.34,1.1,.18)}k.at();
    k.set(STONE,GRANITE,.9).lathe(cx,cz,[[1.7,yl+3.5],[2.3,yl+3.8],[2.3,yl+4.05],[1.8,yl+4.15]],16);k.set(0xbdb4a4,PLASTER,.95).lathe(cx,cz,[[1.8,yl+4.1],[1.6,yl+4.9],[1,yl+5.5],[.35,yl+5.8],[.2,yl+6.4],[.34,yl+6.8],[.02,yl+7.1]],14);k.set(0x33302c,PLAIN,.5,.6).box(cx,yl+8,cz,.07,1.1,.07).box(cx,yl+8.3,cz,.45,.07,.07);
    yield;
    // granite portal looking west over the bridge
    k.at(cx-R*Math.cos(.28),0,cz+R*Math.sin(.28),-Math.PI/2+.28).set(STONE,GRANITE,.85);for(const s of[-1,1]){k.box(s*2.6,72.4,.6,.55,4.4,.8,'yz').box(s*1.65,71.6,.5,.35,3.6,.6,'yz')}k.box(0,77,.7,3.4,.5,1,'z').box(0,75.4,.5,2,.35,.7,'z');k.face([[-3.4,77.5,1.5],[3.4,77.5,1.5],[0,79.6,1.5]]).quad([-3.4,77.5,1.5],[0,79.6,1.5],[0,79.6,-.5],[-3.4,77.5,-.5]).quad([0,79.6,1.5],[3.4,77.5,1.5],[3.4,77.5,-.5],[0,79.6,-.5]);k.set(0x3a2417,PLAIN,.7).box(0,71.6,.25,1.35,3.5,.3,'yz');k.set(STONE,GRANITE,.9);for(let i=0;i<4;i++)k.box(0,67.9-i*.42,1.4+i*.5,3.8+i*.5,.21,1.4+i*.5,'z');k.at();
    // ---- bell tower
    const tx=234.3,tz=796.4,ty=.32;k.at(tx,0,tz,ty).set(WHITE,PLASTER,.9).box(0,77,0,2.7,14,2.7).set(STONE,GRANITE,.9);for(const a of[-1,1])for(const b of[-1,1])k.box(a*2.55,77,b*2.55,.35,14,.35);k.box(0,91.2,0,3.2,.35,3.2,'').box(0,96.9,0,3.2,.35,3.2,'');for(const a of[-1,1])for(const b of[-1,1])k.box(a*2.1,94,b*2.1,.75,2.6,.75);k.box(0,96.2,0,2.7,.5,2.7,'');k.set(0x2e2a26,PLAIN,.4,.7).lathe(0,0,[[1,93.2],[.8,93.6],[.62,94.8],[.3,95.2],[0,95.3]],10);k.set(STONE,GRANITE,.9).face([[-2.8,97.2,2.8],[2.8,97.2,2.8],[0,101.4,0]]).face([[2.8,97.2,2.8],[2.8,97.2,-2.8],[0,101.4,0]]).face([[2.8,97.2,-2.8],[-2.8,97.2,-2.8],[0,101.4,0]]).face([[-2.8,97.2,-2.8],[-2.8,97.2,2.8],[0,101.4,0]]);for(const a of[-1,1])for(const b of[-1,1])k.lathe(a*2.7,b*2.7,[[.3,97.2],[.25,98],[.02,99.3]],5);k.at();
    yield;
    // ---- cloister: a ring of columns under a tiled ring
    const rI=11,rO=17.2,yc=83.6;k.set(WHITE,PLASTER,.9).lathe(qx,qz,[[rO,70],[rO,yc]],N);k.lathe(qx,qz,[[rI,yc+.2],[rI,yc-1.3],[rI+.6,yc-1.3]],N);k.set(TILE,ROOF,.9).lathe(qx,qz,[[rO+.4,yc],[(rI+rO)/2,yc+1.9],[rI-.2,yc+.3]],N);
    if(L){k.set(0xcfc6b4,GRANITE,.85);for(let i=0;i<36;i++){const a=i/36*TAU,x=qx+Math.cos(a)*(rI+.3),z=qz+Math.sin(a)*(rI+.3);k.lathe(x,z,[[.42,77.6],[.42,78],[.3,78.1],[.27,81.6],[.42,81.9],[.42,82.3]],8)}k.lathe(qx,qz,[[1.6,77.6],[1.6,78.4],[1.3,78.4],[1.3,78.1],[.3,78.1],[.3,80],[.9,80.3],[0,80.4]],16)}yield;
    // ---- wings
    const win={floors:3,bay:3.5,w:1.15,h:1.9,base:1.2,top:.8,style:0,ground:{h:1.5}};
    const bar=(key,e,rise,fl,lo)=>{const p=F[key].p[0],q=rect(p);k.set(WHITE,PLASTER,.92).walls(p,(x,z)=>Math.min(lo??99,W.heightAt(x,z)-.6),e,{...win,floors:fl});k.set(STONE,GRANITE,.9).band(p,e-.45,e+.05,.35);k.at(q.cx,0,q.cz,q.yaw).set(TILE,ROOF,.9).hip(0,e,0,q.hx,q.hz,rise,.7);if(L){k.set(0xc06a48,PLAIN,.9);const h=q.hz+.7,r=q.hx+.7-h;k.tube([-r,e+rise,0],[r,e+rise,0],.2,.2,5);for(const s of[-1,1])for(const t of[-1,1])k.tube([s*r,e+rise,0],[s*(q.hx+.7),e,t*h],.2,.2,5);k.set(WHITE,PLASTER,.9);for(let i=-2;i<=2;i++){k.box(i*q.hx*.36,e+rise*.95,q.hz*.35,.5,1.1,.5);}}k.at()};
    bar('pil_n',86.5,3.4,3);yield;bar('pil_e',87.5,3.4,2);yield;
    const p=F.pil_s.p[0],q=rect(p),d=[Math.cos(q.yaw),-Math.sin(q.yaw)];k.ridges(p,88.5,d,1,3.6,{wall:[WHITE,PLASTER,.92],y0:(x,z)=>W.heightAt(x,z)-.6,win:{...win,floors:3},roofCol:TILE,eave:.6});yield;
    const pm=F.pil_m.p[0];k.ridges(pm,84,[.95,-.31],2,3,{wall:[WHITE,PLASTER,.92],y0:64,roofCol:TILE,eave:.4});
  }});
  // walls to bump into
  for(const k of['pil_e','pil_n','pil_s'])ring(G,F[k].p[0],60,90);circle(G,cx,cz,R+.5,60,85);circle(G,qx,qz,17.2,60,85);
}
/** Walls to bump into round a ring, left open where a street runs through on the map. */
export const ring=(G,p,y0,y1)=>{for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/2)),f=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];let s=0;for(let k=0;k<=n;k++){const c=k<n?f(k+.5):null;if(c&&!G.world.nearestStreet(c[0],c[1],2.2,{ride:true}))continue;if(k>s){const u=f(s),v=f(k);G.world.addWall(u[0],u[1],v[0],v[1],y0,y1)}s=k+1}}};
export const circle=(G,x,z,r,y0,y1,n=Math.max(8,Math.min(48,r*2.4|0)))=>{for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;G.world.addWall(x+Math.cos(a)*r,z+Math.sin(a)*r,x+Math.cos(b)*r,z+Math.sin(b)*r,y0,y1)}};
/** One arched window standing on a small flat wall piece in the local frame. */
Kit.prototype.wall2=function(w,y0,y1){const h=y1-y0,W=w+.9;this.quad([-W/2,y0-.4,.06],[W/2,y0-.4,.06],[W/2,y1+.4,.06],[-W/2,y1+.4,.06],[[0,0],[W,0],[W,h+.8],[0,h+.8]],[W,h+.8,w,-h,.1+.45*.9]);return this};
// Where the lodges really stand (game/world/places.json, checked with the map): name, x, z, ridge of the roof below (null: ask the lodge), letter height, turn away from due north, colour.
const NAMES=[['SANDEMAN',-130,899,21.6,3.5,.36,0],['CÁLEM',-13,851,null,4,.5,0],['KOPKE',-56,855,19.4,2.2,.27,0],['BURMESTER',181,724,32.6,1.9,1.82,0],['RAMOS PINTO',-630,905,11.9,3,-.22,1],['FERREIRA',-761,987,26.7,3.6,-.25,0],["GRAHAM'S",-1100,892,56.8,6,-.45,0],["CHURCHILL'S",-942,771,38.1,2.8,-.5,0],["TAYLOR'S",-293,1246,null,5,.1,0],['CROFT',-340,1205,null,5,.05,0],['FONSECA',-307,1111,31.6,3.8,.15,0],["COCKBURN'S",-622,1302,53.1,4.4,-.1,0],['VASCONCELLOS',-336,942,15.3,2.1,.24,2],['QUEVEDO',-324,1003,17.2,2,.1,2],['PORTO CRUZ',-181,891,19.4,2.3,.35,1],['OFFLEY',-247,1080,27.6,2.4,.15,0],['REAL COMPANHIA VELHA',-659,997,16.2,2.4,-.1,0],['QUINTA DO NOVAL',-95,864,17.6,1.3,.32,0]];
// letters the kit does not know, as strokes on a unit square
const MORE={K:[.58,[[0,0],[0,1]],[[.56,1],[0,.42]],[[.2,.6],[.58,0]]],Y:[.62,[[0,1],[.31,.46],[.62,1]],[[.31,.46],[.31,0]]],W:[.9,[[0,1],[.22,0],[.45,.8],[.68,0],[.9,1]]],"'":[.06,[[.04,1.02],[0,.76]]]};
/** Letters in the local frame of the kit, feet at y=y0, middle at x=0, d thick. Returns the width. */
export function letters(k,s,h,d,y0=0){const T=h*.17,W=c=>{const m=MORE[c];if(m)return m[0]*h;if(c==='Á')c='A';return new Kit(0,0,0,0).text(c,h,d)},l=[];let X=0;for(const c of s){if(c===' '){X+=.45*h;continue}const w=W(c);l.push([c,X,w]);X+=w+.24*h}X-=.24*h;const M=k.M;
  const bar=(a,b)=>{let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const e=T*.42,nx=-dy*T/2,ny=dx*T/2,q=[[a[0]-dx*e+nx,a[1]-dy*e+ny],[a[0]-dx*e-nx,a[1]-dy*e-ny],[b[0]+dx*e-nx,b[1]+dy*e-ny],[b[0]+dx*e+nx,b[1]+dy*e+ny]];k.face(q.map(v=>[...v,d/2]));if(k.L){k.face(q.map(v=>[...v,-d/2]).reverse());for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4];k.quad([...u,-d/2],[...v,-d/2],[...v,d/2],[...u,d/2])}}};
  for(const[c,x,w]of l){const x0=x-X/2,m=MORE[c];if(m){for(const p of m.slice(1))for(let i=0;i+1<p.length;i++)bar([x0+p[i][0]*(h-T),y0+T/2+p[i][1]*(h-T)],[x0+p[i+1][0]*(h-T),y0+T/2+p[i+1][1]*(h-T)]);continue}
    const o=k.T([x0+w/2,y0,0]);k.M=[...o,M[3],M[4],M[5]];k.text(c==='Á'?'A':c,h,d);k.M=M;if(c==='Á')bar([x0+w*.48,y0+h*1.12],[x0+w*.72,y0+h*1.26])}
  return X}
export function lodges(G,M){
  const foot=G.footprints=G.footprints||[],W=G.world,inside=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  const plan=LODGES.map(o=>{if(o.i===37704||o.i===37900)o={...o,p:clip(o.p,-.973,.232,18.9)}; /* eight metres clear of the metro on the bridge */G.hideAt(...o.hide);ring(G,o.p,o.g[0]-1,o.g[1]+8);{const c=centre(o.p);foot.push({p:o.p,x:c[0],z:c[1],r:Math.max(...o.p.map(q=>Math.max(Math.abs(q[0]-c[0]),Math.abs(q[1]-c[1]))))+1,top:o.g[1]+8})}const r=rng(o.i),wide=o.w>22,n=Math.max(1,Math.round(o.w/(9+r()*3))),steps=Math.max(1,Math.min(6,Math.round((o.g[1]-o.g[0])/2.6),Math.floor(o.l/9))),big=o.i===37900;
    const [dx,dz]=o.d;let lo=1e9,hi=-1e9;for(const q of o.p){const s=q[0]*dx+q[1]*dz;lo=Math.min(lo,s);hi=Math.max(hi,s)}const parts=[];
    for(let i=0;i<steps;i++){let p=o.p;const a=lo+(hi-lo)*i/steps,b=lo+(hi-lo)*(i+1)/steps;if(i)p=clip(p,-dx,-dz,-a);if(i<steps-1)p=clip(p,dx,dz,b);if(p.length<3)continue;let g=-1e9,s=0;for(const q of p){const h=W.heightAt(...q);g=Math.max(g,h);s+=h/p.length}parts.push({p,y:Math.max(s+4.2,g+3)+(big?6:o.h||0)+r()*.8})}
    return{o,n,parts,col:[0xeee9dd,0xf0ece2,0xe6dcc4,0xe9e4da,0xd9cdb6][r()*5|0],rise:Math.max(1.6,o.w/n*.24),tile:[0xe2c2ac,0xd2ae98,0xc9a893,0xf0ccb4][r()*4|0]}});
  for(const[x0,x1]of[[-999,-355],[-355,-150],[-150,60],[60,999]]){const l=plan.filter(q=>q.o.hide[0]>=x0&&q.o.hide[0]<x1);if(!l.length)continue;let cx=0,cz=0;for(const q of l){cx+=q.o.hide[0]/l.length;cz+=q.o.hide[1]/l.length}
    named(M.add({name:'lodges',x:cx,z:cz,r:130,near:90,*build(k,L){let c=0;for(const q of l){for(const s of q.parts)k.ridges(s.p,s.y,q.o.d,q.n,q.rise,{wall:[q.col,PLASTER,.92],y0:(x,z)=>W.heightAt(x,z)-1.2,roofCol:q.tile,eave:.3,win:{floors:q.o.i===37900?3:1,bay:5.2,w:1.3,h:1.5,base:.9,top:.5,arch:q.o.i%3===0,style:0,v:.72}});if(++c%4===0)yield}}}))}
  // letters on steel frames above the roofs: posts, rails and stays that one can see
  const spots=G.lodgeSigns=NAMES.map(([t,x,z,top,h,turn,col])=>{let y=top;if(y===null){let bd=1e9;for(const a of plan)for(const s of a.parts){const c=centre(s.p),d=Math.hypot(c[0]-x,c[1]-z)-(inside(s.p,x,z)?60:0);if(d<bd){bd=d;y=s.y+a.rise}}}return{t,x,z,y:y+.9,h,yaw:Math.PI+turn,col,w:0}});
  for(const[x0,x1]of[[-9999,-560],[-560,-215],[-215,999]]){const l=spots.filter(s=>s.x>=x0&&s.x<x1);let cx=0,cz=0;for(const s of l){cx+=s.x/l.length;cz+=s.z/l.length}
    named(M.add({name:'letters',x:cx,z:cz,r:170,near:90,*build(k,L){for(const s of l){k.at(s.x,s.y,s.z,s.yaw).set([0xf4f2ec,0x9a1f1b,0x1d2f4c][s.col],LIT,.45);const w=s.w=letters(k,s.t,s.h,.3),n=Math.max(2,Math.ceil(w/2.6)),t=Math.max(.05,s.h*.018);
      k.set(0x5a5f63,PLAIN,.55,.5);for(const y of[-.18,s.h*.5,s.h+.1])k.box(0,y,-.32,w/2+.35,t,t,'');for(let i=0;i<=n;i++){const u=-w/2+w*i/n;k.box(u,s.h/2-1.6,-.32,t,s.h/2+1.75,t);if(L||i%2===0)k.tube([u,s.h*.8,-.35],[u,-3.2,-2.6],t*.8,t*.8,4);if(L)k.tube([u,-.18,-.32],[u,-1.4,-1.45],t*.6,t*.6,4)}
      if(L)for(let i=0;i<n;i++){const u=-w/2+w*i/n,v=u+w/n;k.tube([u,-.18,-.36],[v,s.h*.5,-.36],t*.4,t*.4,3)}k.at();yield}}}))}
}
/** Give the meshes of a landmark its name, so that tools can say what they met. */
const named=o=>{const f=o.mesh;o.mesh=k=>{const m=f(k);if(m)m.name=o.name;return m};if(o.far)o.far.name=o.name;return o};
/** Teleférico de Gaia: 562 m, three towers, the long span 396 m, twelve cabins for eight. The taut rope stays well above every roof. */
export function cable(G,M){
  const W=G.world;for(const p of[...F.teleB.hide,...F.teleA.hide])G.hideAt(...p);
  const gA=W.heightAt(102,856.5),gB=W.heightAt(-442,918.6),P=[[-440,918.2,gB+7.6],[-426.6,916.7,W.heightAt(-426.6,916.7)+11.2],[-304.4,902.5,W.heightAt(-304.4,902.5)+33],[88,856,W.heightAt(88,856)+17.4],[102,854.2,gA+10.5]];
  const line=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/9)),sag=L*L/11000;for(let j=i?1:0;j<=n;j++){const t=j/n;line.push([a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t-sag*4*t*(1-t),a[1]+(b[1]-a[1])*t])}}
  const D=[1,0],l0=Math.hypot(P[4][0]-P[0][0],P[4][1]-P[0][1]);D[0]=(P[4][0]-P[0][0])/l0;D[1]=(P[4][1]-P[0][1])/l0;const nx=-D[1],nz=D[0],off=2.6;
  const path=[...line.map(p=>[p[0]+nx*off,p[1],p[2]+nz*off])];const end=(p,s)=>{for(let i=1;i<6;i++){const a=i/6*Math.PI,c=Math.cos(a)*off,q=Math.sin(a)*off*s;path.push([p[0]+nx*c*s+D[0]*q,p[1],p[2]+nz*c*s+D[1]*q])}};end(line[line.length-1],1);path.push(...line.slice().reverse().map(p=>[p[0]-nx*off,p[1],p[2]-nz*off]));end(line[0],-1);
  // where along the loop: running length table
  const S=[0];for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}const T=S[S.length-1];
  const yaw=Math.atan2(-D[1],D[0]);
  named(M.add({name:'cable car',x:-170,z:888,r:280,near:120,vis:2600,build(k,L){
    k.set(0x26282a,PLAIN,.5,.6);for(const s of[-1,1])for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1],o=p=>[p[0]+nx*off*s,p[1],p[2]+nz*off*s];k.tube(o(a),o(b),L?.04:.07,L?.04:.07,3)}
    for(const i of[1,2,3]){const p=P[i],g=W.heightAt(p[0],p[1]);k.at(p[0],0,p[1],yaw).set(0xd9dcdc,PLAIN,.45,.3);k.tube([0,g-1,0],[0,p[2]+.6,0],i===2?1.05:.75,.45,14);k.box(0,p[2]+.55,0,.35,.3,off+.5,'').box(0,p[2]+.3,off,2.2,.14,.16,'').box(0,p[2]+.3,-off,2.2,.14,.16,'');k.set(0x9c958a,GRANITE,.9).box(0,g+.3,0,1.6,.6,1.6);if(L){k.set(0x303436,PLAIN,.4,.5);for(const s of[-1,1])for(let j=-3;j<=3;j++){k.at(p[0]+nx*s*off+D[0]*j*.6,p[2]+.13,p[1]+nz*s*off+D[1]*j*.6,yaw).lathe(0,0,[[0,0],[.16,0],[.16,.1],[0,.1]],6)}}}
    // stations: a glass house with the platform on its roof, and a long canopy on posts that stands open at the end where the cabins come in
    for(const[key,g,y,e]of[['teleB',gB,P[0][2],P[0]],['teleA',gA,P[4][2],P[4]]]){const low=key==='teleB',s=low?-1:1,hx=9.5,hz=5.6,cx=e[0]+D[0]*s*3.6,cz=e[1]+D[1]*s*3.6,pf=y-4.55,top=y+2.2;k.at(cx,0,cz,yaw);
      const c=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([a,b])=>{const t=k.T([a,0,b]);return[t[0]+k.o[0],t[2]+k.o[2]]});k.at();let gl=1e9;for(const q of c)gl=Math.min(gl,W.heightAt(...q));
      k.set(0xdcdad4,BOARDS,.8).walls(c,gl-1,g+.4);k.set(0xcfd4d6,PLAIN,.3).walls(c,g+.4,pf-.35,{floors:low?1:2,bay:2.1,w:1.9,h:low?2:2.4,style:1});k.at(cx,0,cz,yaw).set(0xe2e1dc,BOARDS,.7).box(0,pf-.17,0,hx+.35,.17,hz+.35,'');
      k.set(0xe8e9e8,PLAIN,.35,.1).box(0,top+.18,0,hx+1.4,.16,hz+.7,'');k.set(0x3a3f43,PLAIN,.5,.4).box(0,top-.1,hz+.5,hx+1.3,.16,.08,'').box(0,top-.1,-hz-.5,hx+1.3,.16,.08,'');
      k.set(0x8d9296,PLAIN,.4,.5);for(const a of[-1,-.33,.33,1])for(const b of[-1,1])k.box(a*hx*.96,(pf+top)/2,b*(hz-.05),.13,(top-pf)/2,.13);
      if(L){k.set(0xb9bfc2,PLAIN,.4,.5);for(const b of[-1,1])for(const h of[.55,1.05])k.tube([-hx,pf+h,b*hz],[hx,pf+h,b*hz],.03,.03,5)}
      k.set(0x2f3336,PLAIN,.35,.6);k.at(e[0],0,e[1],0).lathe(0,0,[[0,y+.3],[off-.15,y+.3],[off-.05,y+.4],[off-.05,y+.6],[0,y+.7]],20).lathe(0,0,[[.35,y+.6],[.35,top]],8);k.at()}
  }}));
  circle(G,P[1][0],P[1][1],1.7,0,40);circle(G,P[2][0],P[2][1],1.7,0,40);
  for(const[e,s,f]of[[P[0],-1,4],[P[4],1,8]]){const x=e[0]+D[0]*s*3.6,z=e[1]+D[1]*s*3.6;ring(G,[[-9.5,-5.6],[9.5,-5.6],[9.5,5.6],[-9.5,5.6]].map(([a,b])=>[x+D[0]*a+nx*b,z+D[1]*a+nz*b]),W.heightAt(x,z)-2,W.heightAt(x,z)+f)}
  // the cabins
  const c=new Kit(0,0,0,1);c.set(0xf2f1ec,PLAIN,.35,.1);const prof=(y,h)=>[[-1.25,-.85],[1.25,-.85],[1.35,0],[1.25,.85],[-1.25,.85],[-1.35,0]].map(q=>[q[0]*h,q[1]*h]);c.lid(prof(0,.86),-4.1,true);const sk=(y0,s0,y1,s1)=>{const a=prof(0,s0),b=prof(0,s1);for(let i=0;i<6;i++){const j=(i+1)%6;c.quad([a[j][0],y0,a[j][1]],[a[i][0],y0,a[i][1]],[b[i][0],y1,b[i][1]],[b[j][0],y1,b[j][1]])}};sk(-4.1,.86,-3.2,1.02);c.set(0x10181d,PLAIN,.08);sk(-3.2,1.02,-2.1,.98);c.set(0xb23a2c,PLAIN,.35,.1);sk(-2.1,.98,-1.85,.8);c.lid(prof(0,.8),-1.85);c.set(0xf2f1ec,PLAIN,.35);for(const p of prof(0,1.03))c.box(p[0],-2.65,p[1],.05,.6,.05);c.set(0x55585a,PLAIN,.4,.6).tube([0,-1.85,0],[0,-.7,0],.07,.07,6).tube([0,-.7,0],[0,0,0],.06,.06,6).box(0,0,0,.5,.1,.12,'');
  const n=12,I=new THREE.InstancedMesh(c.geometry(),M.mat,n);I.name='cabins';G.cable={mesh:I,ends:[[P[0][0],P[0][1],13.6],[P[4][0],P[4][1],13.6]]};I.frustumCulled=false;I.castShadow=true;G.scene.add(I);const m=new THREE.Matrix4,q=new THREE.Quaternion,v=new THREE.Vector3,one=new THREE.Vector3(1,1,1),up=new THREE.Vector3(0,1,0);let t=30;q.setFromAxisAngle(up,yaw);
  G.tick.push(dt=>{const p=G.focus||G.camera.position,see=Math.hypot(p.x+170,p.z-888)<1900;I.visible=see;t=(t+dt*2.6)%T;if(!see)return;for(let i=0;i<n;i++){const s=(t+i*T/n)%T;let a=0,b=S.length-1;while(b-a>1){const h=a+b>>1;S[h]<=s?a=h:b=h}const A=path[a],B=path[(a+1)%path.length],f=(s-S[a])/(S[a+1]-S[a]||1);v.set(A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f-.1,A[2]+(B[2]-A[2])*f);m.compose(v,q,one);I.setMatrixAt(i,m)}I.instanceMatrix.needsUpdate=true});
}
const BOARDS=11;
