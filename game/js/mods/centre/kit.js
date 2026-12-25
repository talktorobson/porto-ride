// A small stonemason's kit: walls with real openings, mouldings, columns, roofs and ornament, gathered into one mesh per landmark.
import * as THREE from 'three';
import {NOISE,weather} from '../../materials.js';
/** kinds the shader knows */
const PLASTER=0,ASHLAR=1,ROOF=2,CARVED=3,PLAIN=4,GLASS=5,TILE=6,LEAD=7;
const mk=(kind,hex,rough=.9,metal=0,x=0)=>{const c=new THREE.Color(hex);return{kind,c:[c.r,c.g,c.b],rough,metal,x}};
export const M={
  granite:mk(ASHLAR,0xa39b8e),graniteD:mk(ASHLAR,0x8f8a80),graniteW:mk(ASHLAR,0xb5ac9d),carved:mk(CARVED,0xa69e91),carvedD:mk(CARVED,0x8d867b),carvedW:mk(CARVED,0xbbb2a3),marble:mk(CARVED,0xe4dfd4,.6),
  white:mk(PLASTER,0xf0ece2),cream:mk(PLASTER,0xe6dcc2),ochre:mk(PLASTER,0xd9b063),grey:mk(PLASTER,0xc9c5bb),pink:mk(PLASTER,0xd9b3a0),
  roof:mk(ROOF,0xffffff),glass:mk(GLASS,0x10161c,.07),glassB:mk(GLASS,0x2a3a44,.07),dark:mk(PLAIN,0x0d0c0b,1),
  sash:mk(PLAIN,0xe9e6dc,.55),green:mk(PLAIN,0x1d3a2c,.5),red:mk(PLAIN,0x7a2018,.5),wood:mk(PLAIN,0x4b3020,.6),iron:mk(PLAIN,0x15171a,.55,.3),
  ironRed:mk(PLAIN,0x8f2a1f,.55,.1),verde:mk(PLAIN,0x23705f,.42,.35),bronze:mk(PLAIN,0x5d6a55,.48,.6),gold:mk(PLAIN,0xc89a3c,.35,.9),copper:mk(LEAD,0x6fa08c,.7),lead:mk(LEAD,0x7f868a,.6,.2),slate:mk(LEAD,0x565b62,.7),
  blue:mk(TILE,0x24449c,.25),bluew:mk(TILE,0xffffff,.25,0,1),bell:mk(PLAIN,0x54492c,.4,.8),clock:mk(PLAIN,0xf4f0e2,.5)};
export {mk};
/** the one material of all the stonework */
export function stoneMaterial(tex){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1});
  m.onBeforeCompile=s=>{s.uniforms.wC={value:tex.wC};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 kd;attribute vec2 mp;varying vec4 vK;varying vec2 vM;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=kd;vM=mp;vW=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray wC;varying vec4 vK;varying vec2 vM;varying vec3 vW;float kR;
${NOISE}`).replace('#include <color_fragment>',`{ int k=int(vK.x*255.+.5);vec3 c=vColor.rgb;kR=vK.y;vec2 q=vM;vec2 fw=fwidth(q);float f=max(fw.x,fw.y);
  float big=vnoise(vec2(vW.x+vW.z,vW.y)*.22)*.5+vnoise(vec2(vW.x-vW.z,vW.y*.35)*.9+7.)*.5;
  if(k==0){float g=texture(wC,vec3(q/4.,0.)).r;c*=.8+g*.32;c*=.88+.16*big;float r=vnoise(vec2(q.x*2.3,q.y*.12));c*=1.-.1*smoothstep(.55,.95,r);}
  else if(k==1||k==3){ float g=texture(wC,vec3(q/1.7,0.)).r;float sp=h21(floor(vec2(q*70.)));
    c*=.82+g*.3+(sp-.5)*.12*clamp(1.-f*60.,0.,1.);
    if(k==1){float row=floor(q.y/.46);float o=h21(vec2(row,3.));float L=.8+.5*h21(vec2(row,9.));vec2 b=vec2((q.x+o*3.)/L,q.y/.46);vec2 i=floor(b),p=fract(b);float t=h21(i+vec2(5.,row));
      float a=clamp(1.4-f*5.,0.,1.);c*=1.+(t-.5)*.26*a;if(t>.86)c*=mix(vec3(1.),vec3(1.02,.97,.88),a);
      vec2 d=vec2(min(p.x,1.-p.x)*L,min(p.y,1.-p.y)*.46);float j=1.-smoothstep(.006,.006+max(f*1.2,.012),min(d.x,d.y));c*=1.-j*.32*clamp(1.2-f*14.,0.,1.);}
    c*=.76+.42*big;float r=vnoise(vec2((vW.x+vW.z)*1.7,vW.y*.1));c*=mix(vec3(1.),vec3(.62,.61,.58),smoothstep(.55,.95,r)*.65);
    c=mix(c,c*vec3(1.08,1.,.8),smoothstep(.6,.9,vnoise(vW.xz*.4+vW.y*.5))*.5); }
  else if(k==2){c*=texture(wC,vec3(q/2.6,2.)).rgb*(.8+.45*big);}
  else if(k==5){float r=h21(floor(q*.9+vW.xz*.13));c*=.85+r*.35;c+=vec3(.03,.028,.02)*step(.8,r);}
  else if(k==6){ if(vK.w>.5){c*=texture(wC,vec3(q/1.12,8.)).rgb;}else{vec2 p=fract(q/.14),i=floor(q/.14);float a=clamp(1.5-f*16.,0.,1.);c*=1.+(h21(i)-.5)*.3*a;float e=min(min(p.x,1.-p.x),min(p.y,1.-p.y));c*=1.-.35*a*(1.-smoothstep(.02,.07,e));} c*=.9+.15*big;}
  else if(k==7){float r=vnoise(vec2(q.x*1.6,q.y*.3))*.6+big*.4;c*=.7+.6*r;}
  diffuseColor.rgb=c; }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vK.z;');};
  m.customProgramCacheKey=()=>'centre-stone';return weather(m,{k:1.2})}
class Bucket{
  constructor(){this.n=0;this.cap=2048;this.P=new Float32Array(this.cap*3);this.N=new Int8Array(this.cap*4);this.C=new Uint8Array(this.cap*4);this.K=new Uint8Array(this.cap*4);this.U=new Float32Array(this.cap*2);this.I=[]}
  grow(){this.cap*=2;for(const k of 'PNCKU'){const o=this[k],q=new o.constructor(o.length*2);q.set(o);this[k]=q}}
  geometry(){if(!this.n)return null;const g=new THREE.BufferGeometry(),n=this.n,A=(a,s,z)=>new THREE.BufferAttribute(a.slice(0,n*s),s,z);g.setAttribute('position',A(this.P,3));g.setAttribute('normal',A(this.N,4,true));g.setAttribute('color',A(this.C,4,true));g.setAttribute('kd',A(this.K,4,true));g.setAttribute('mp',A(this.U,2));g.setIndex(n>65535?new THREE.BufferAttribute(new Uint32Array(this.I),1):new THREE.BufferAttribute(new Uint16Array(this.I),1));g.computeBoundingSphere();return g}
  artGeometry(){if(!this.n)return null;const g=new THREE.BufferGeometry(),n=this.n;g.setAttribute('position',new THREE.BufferAttribute(this.P.slice(0,n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(this.N.slice(0,n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(this.U.slice(0,n*2),2));g.setIndex(this.I);g.computeBoundingSphere();return g}
}
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
export class Kit{
  /** ox,oz: where the mesh is placed, so numbers stay small */
  constructor(ox,oz){this.ox=ox;this.oz=oz;this.shell=new Bucket;this.det=new Bucket;this.arts=new Map;this.b=this.shell;this.e=[1,0,0, 0,1,0, 0,0,1, 0,0,0];this.stack=[];this.m=M.granite}
  // ---- frames. e: x axis, y axis, z axis, origin
  _push(e){this.stack.push(this.e);this.e=e} _pop(){this.e=this.stack.pop()}
  p(x,y,z){const e=this.e;return[e[0]*x+e[3]*y+e[6]*z+e[9],e[1]*x+e[4]*y+e[7]*z+e[10],e[2]*x+e[5]*y+e[8]*z+e[11]]}
  /** a frame turned by yaw about the upright, moved to x,y,z */
  at(x,y,z,yaw,fn,s=1){const c=cos(yaw)*s,q=sin(yaw)*s,e=this.e,o=this.p(x,y,z),X=[],Z=[];for(let i=0;i<3;i++){X[i]=e[i]*c-e[6+i]*q;Z[i]=e[i]*q+e[6+i]*c}this._push([...X,e[3]*s,e[4]*s,e[5]*s,...Z,...o]);fn(this);this._pop()}
  /** tilt about the local z axis */
  roll(x,y,z,a,fn){const c=cos(a),q=sin(a),e=this.e,o=this.p(x,y,z),X=[],Y=[];for(let i=0;i<3;i++){X[i]=e[i]*c+e[3+i]*q;Y[i]=-e[i]*q+e[3+i]*c}this._push([...X,...Y,e[6],e[7],e[8],...o]);fn(this);this._pop()}
  /** the frame of a wall running from a to b with the street in front: x to the right, y up, z towards the viewer */
  wall(ax,az,bx,bz,y,fn){const L=Math.hypot(bx-ax,bz-az);this.at(ax,y,az,Math.atan2(-(bz-az),bx-ax),()=>fn(L,this))}
  root(ax,az,bx,bz,y,fn){this.wall(ax-this.ox,az-this.oz,bx-this.ox,bz-this.oz,y,fn)}
  /** what is only worth drawing nearby */
  fine(fn){const o=this.b;this.b=this.det;fn(this);this.b=o}
  use(m,fn){const o=this.m;this.m=m;if(fn){fn(this);this.m=o}return this}
  // ---- raw faces
  v(x,y,z,nx,ny,nz,u,w){const b=this.b,e=this.e,m=this.m;if(b.n===b.cap)b.grow();const n=b.n++,i=n*3,j=n*4;b.P[i]=e[0]*x+e[3]*y+e[6]*z+e[9];b.P[i+1]=e[1]*x+e[4]*y+e[7]*z+e[10];b.P[i+2]=e[2]*x+e[5]*y+e[8]*z+e[11];
    const a=e[0]*nx+e[3]*ny+e[6]*nz,c=e[1]*nx+e[4]*ny+e[7]*nz,d=e[2]*nx+e[5]*ny+e[8]*nz,l=127/(Math.hypot(a,c,d)||1);b.N[j]=a*l;b.N[j+1]=c*l;b.N[j+2]=d*l;
    b.C[j]=m.c[0]*255;b.C[j+1]=m.c[1]*255;b.C[j+2]=m.c[2]*255;b.C[j+3]=255;b.K[j]=m.kind;b.K[j+1]=m.rough*255;b.K[j+2]=m.metal*255;b.K[j+3]=m.x*255;b.U[n*2]=u;b.U[n*2+1]=w;return n}
  /** flat polygon through points (counter-clockwise from outside); texture runs level */
  face(...q){const a=q[0],b=q[1],c=q[2];let nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
    let tx=nz,tz=-nx;const h=Math.hypot(tx,tz);if(h<.05){tx=1;tz=0}else{tx/=h;tz/=h}const bx=ny*tz,by=nz*tx-nx*tz,bz=-ny*tx;const s=[];for(const p of q)s.push(this.v(p[0],p[1],p[2],nx,ny,nz,p[0]*tx+p[2]*tz,p[0]*bx+p[1]*by+p[2]*bz));for(let i=2;i<s.length;i++)this.b.I.push(s[0],s[i-1],s[i])}
  /** skip: letters of sides left out, among l r d u b f */
  box(x0,x1,y0,y1,z0,z1,skip='d'){const f=(k,...q)=>skip.includes(k)||this.face(...q);
    f('f',[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);f('b',[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);f('r',[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);f('l',[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);f('u',[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);f('d',[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1])}
  /** slab in the wall plane with holes; the hole sides are drawn down to z0. edge: draw the outer sides too. art: [texture name, x0,y0,x1,y1] paints the front */
  plate(out,holes,z0,z1,{edge=true,art=null,back=false}={}){const V=out.map(p=>new THREE.Vector2(...p)),H=holes.map(h=>h.map(p=>new THREE.Vector2(...p))),all=V.concat(...H),T=THREE.ShapeUtils.triangulateShape(V,H);
    const ob=this.b;let s;if(art){const[k,x0,y0,x1,y1]=art;let a=this.arts.get(k);if(!a)this.arts.set(k,a=new Bucket);this.b=a;s=all.map(p=>this.v(p.x,p.y,z1,0,0,1,(p.x-x0)/(x1-x0),(p.y-y0)/(y1-y0)))}else s=all.map(p=>this.v(p.x,p.y,z1,0,0,1,p.x,p.y));
    const tri=(s,fl)=>{for(const t of T){const[a,b,c]=t.map(i=>all[i]),q=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);(q>0)!==fl?this.b.I.push(s[t[0]],s[t[1]],s[t[2]]):this.b.I.push(s[t[0]],s[t[2]],s[t[1]])}};tri(s,false);this.b=ob;
    if(back)tri(all.map(p=>this.v(p.x,p.y,z0,0,0,-1,p.x,p.y)),true);
    const ar=r=>{let q=0;for(let i=0,j=r.length-1;i<r.length;j=i++)q+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return q};
    const rim=(r,sg)=>{const n=r.length,cc=ar(r)>0;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],[p,q]=(cc?1:-1)*sg>0?[a,b]:[b,a];this.face([p[0],p[1],z1],[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1])}};
    if(edge)rim(out,1);for(const h of holes)rim(h,-1)}
  /** moulding round a plan. path [[x,z]] with the outside on its right hand when walking (as wall()), profile [[out,y]] from bottom to top */
  sweep(path,prof,closed=true){const n=path.length,nrm=[];for(let i=0;i<n;i++){const a=path[closed?(i+n-1)%n:Math.max(0,i-1)],b=path[i],c=path[closed?(i+1)%n:Math.min(n-1,i+1)];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1],lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz);if(lu<1e-6){ux=vx;uz=vz;lu=lv}if(lv<1e-6){vx=ux;vz=uz;lv=lu}ux/=lu;uz/=lu;vx/=lv;vz/=lv;const m=Math.max(.4,1+ux*vx+uz*vz);nrm.push([-(uz+vz)/m,(ux+vx)/m])}
    for(let i=0;i<(closed?n:n-1);i++){const j=(i+1)%n,P=(k,q)=>[path[k][0]+nrm[k][0]*q[0],q[1],path[k][1]+nrm[k][1]*q[0]];for(let h=0;h<prof.length-1;h++)this.face(P(i,prof[h]),P(j,prof[h]),P(j,prof[h+1]),P(i,prof[h+1]))}
    if(!closed)for(const[k,r]of[[0,0],[n-1,1]]){const q=prof.map(o=>[path[k][0]+nrm[k][0]*o[0],o[1],path[k][1]+nrm[k][1]*o[0]]);this.face(...(r?q:q.reverse()))}}
  /** usual classical cornice; d how far it stands out, h its height */
  cornice(path,y,d=.5,h=.6,closed=true){this.sweep(path,[[0,y],[d*.18,y],[d*.18,y+h*.25],[d*.45,y+h*.4],[d*.5,y+h*.55],[d*.92,y+h*.62],[d,y+h*.95],[d,y+h],[-.02,y+h+d*.12]],closed)}
  band(path,y,h,d,closed=true){this.sweep(path,[[0,y],[d,y],[d,y+h],[0,y+h+d*.3]],closed)}
  /** upright block over a plan (path as in sweep) */
  prism(path,y0,y1,top=true){const n=path.length;for(let i=0;i<n;i++){const a=path[i],b=path[(i+1)%n];this.face([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]])}
    if(top)this.cap(path,y1)}
  cap(path,y){const V=path.map(p=>new THREE.Vector2(p[0],p[1])),T=THREE.ShapeUtils.triangulateShape(V,[]),s=path.map(p=>this.v(p[0],y,p[1],0,1,0,p[0],p[1]));for(const[a,b,c]of T){const A=V[a],B=V[b],C=V[c];(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)<0?this.b.I.push(s[a],s[b],s[c]):this.b.I.push(s[a],s[c],s[b])}}
  /** turned shape round an upright axis; prof [[r,y]] bottom to top */
  lathe(x,z,prof,n=12,{a0=0,a1=2*PI,sm=false,sx=1,sz=1}={}){const seg=[];for(let h=0;h<prof.length-1;h++){const a=prof[h],b=prof[h+1],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1;seg.push([dy/l,-dr/l])}
    let run=0;for(let h=0;h<prof.length-1;h++){const a=prof[h],b=prof[h+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;let na=seg[h],nb=seg[h];if(sm){if(h){na=[seg[h][0]+seg[h-1][0],seg[h][1]+seg[h-1][1]]}if(h<seg.length-1)nb=[seg[h][0]+seg[h+1][0],seg[h][1]+seg[h+1][1]]}
      const R=Math.max(a[0],b[0]);let p=-1,q=-1;for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n,c=cos(t),s=sin(t),u=-t*R;const f=(P,N,w)=>this.v(x+c*P[0]*sx,P[1],z+s*P[0]*sz,c*N[0],N[1],s*N[0],u,w),j=f(a,na,run),k=f(b,nb,run+l);if(i){if(a[0]>1e-4)this.b.I.push(p,q,j);if(b[0]>1e-4)this.b.I.push(j,q,k);if(a[0]<=1e-4&&b[0]<=1e-4)continue}p=j;q=k}run+=l}}
  ball(x,y,z,r,n=8,ry=r){const p=[];for(let i=0;i<=n/2+1;i++){const t=-PI/2+PI*i/(n/2+1);p.push([Math.max(0,r*cos(t)),y+ry*sin(t)])}this.lathe(x,z,p,n,{sm:true})}
  /** round bar between two points, for limbs and branches */
  limb(a,b,r0,r1=r0,n=7){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,y=d.map(v=>v/l),k=Math.abs(y[1])>.9?[1,0,0]:[0,1,0];let x=[k[1]*y[2]-k[2]*y[1],k[2]*y[0]-k[0]*y[2],k[0]*y[1]-k[1]*y[0]];const m=Math.hypot(...x);x=x.map(v=>v/m);const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],e=this.e,T=v=>[e[0]*v[0]+e[3]*v[1]+e[6]*v[2],e[1]*v[0]+e[4]*v[1]+e[7]*v[2],e[2]*v[0]+e[5]*v[1]+e[8]*v[2]];
    this._push([...T(x),...T(y),...T(z),...this.p(...a)]);this.lathe(0,0,[[0,-r0*.8],[r0*.75,-r0*.5],[r0,0],[r1,l],[r1*.75,l+r1*.5],[0,l+r1*.8]],n,{sm:true});this._pop()}
  /** band following a line in the wall plane, wi inside and wo outside (left of travel = inside) */
  ribbon(path,wi,wo,z0,z1,closed=false){const n=path.length,o=[];for(let i=0;i<n;i++){const a=path[closed?(i+n-1)%n:Math.max(0,i-1)],b=path[i],c=path[closed?(i+1)%n:Math.min(n-1,i+1)];let ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1],lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);if(lu<1e-6){ux=vx;uy=vy;lu=lv}if(lv<1e-6){vx=ux;vy=uy;lv=lu}ux/=lu;uy/=lu;vx/=lv;vy/=lv;const m=Math.max(.5,1+ux*vx+uy*vy);o.push([(uy+vy)/m,-(ux+vx)/m])}
    const I=path.map((p,i)=>[p[0]-o[i][0]*wi,p[1]-o[i][1]*wi]),O=path.map((p,i)=>[p[0]+o[i][0]*wo,p[1]+o[i][1]*wo]);
    for(let i=0;i<(closed?n:n-1);i++){const j=(i+1)%n;this.face([O[i][0],O[i][1],z1],[O[j][0],O[j][1],z1],[I[j][0],I[j][1],z1],[I[i][0],I[i][1],z1]);this.face([O[i][0],O[i][1],z0],[O[j][0],O[j][1],z0],[O[j][0],O[j][1],z1],[O[i][0],O[i][1],z1]);this.face([I[j][0],I[j][1],z0],[I[i][0],I[i][1],z0],[I[i][0],I[i][1],z1],[I[j][0],I[j][1],z1])}
    if(!closed)for(const[i,s]of[[0,0],[n-1,1]]){const q=[[I[i][0],I[i][1],z0],[O[i][0],O[i][1],z0],[O[i][0],O[i][1],z1],[I[i][0],I[i][1],z1]];this.face(...(s?q.reverse():q))}}
  // ---- openings
  static shape(o,g=0,gb=g){const w=o.w/2+g,x=o.x,y=o.y-gb,t=o.y+o.h+g,k=o.top||'flat',p=[];if(k==='oval'){const n=o.n||16,ry=o.h/2+g;for(let i=0;i<n;i++){const a=2*PI*i/n;p.push([x+w*cos(a),o.y+o.h/2+ry*sin(a)])}return p}
    p.push([x-w,y],[x+w,y]);if(k==='flat')p.push([x+w,t],[x-w,t]);else{const r=k==='round'?w:k==='point'?w*1.5:Math.min(w*.35,o.h*.2),n=o.n||(k==='round'?10:6),s=t-r;for(let i=0;i<=n;i++){const a=PI*i/n;if(k==='point'){const h=i/n<.5?1:-1,f=h>0?i/n*2:2-i/n*2,b=f*Math.acos(.5);p.push([x+h*(2*w*cos(b)-w),s+2*w*sin(b)*r/(w*1.732)])}else if(k==='round')p.push([x+w*cos(a),s+r*sin(a)]);else p.push([x+w*cos(a),s+r*sin(a)])}}
    return p}
  /** a wall w wide and h high with openings. Each: {x,y,w,h,top:flat|round|seg|oval|point, kind:sash|door|void|lead|louvre|none, frame, hood:tri|seg|flat|null, sill, d depth, col, bars} */
  facade(w,h,ops,{x0=0,y0=0,depth=.35,art=null,outline=null,trim=M.carved,edge=false,z=0,back=false}={}){const out=outline||[[x0,y0],[x0+w,y0],[x0+w,h],[x0,h]];const cut=ops.filter(o=>o.kind!=='blind');
    this.plate(out,cut.map(o=>Kit.shape(o)),z-depth,z,{edge,art,back});for(const o of ops)this.opening(o,depth,trim,z)}
  opening(o,depth,trim,z=0){const k=o.kind||'sash',d=o.d||depth,{x,y,w,h}=o,sh=Kit.shape(o),bz=z-d+.02;
    const cl=o.top==='round'?w/2:o.top==='seg'?Math.min(w*.175,h*.2):o.top==='point'?w*.75:0;
    if(k!=='void'&&k!=='none'){const mt=k==='door'?(o.col||M.green):k==='louvre'?(o.col||M.green):k==='lead'?M.glass:M.glass;this.use(mt,()=>this.plate(sh,[],bz-.1,bz,{edge:false}))}
    this.fine(()=>{
      if(k==='sash'){this.use(o.col||M.sash,()=>{const z1=bz+.05,n=o.bars||Math.max(2,Math.round(h/.62)),c=o.cols||2;const T=y+h-cl;this.box(x-w/2,x-w/2+.08,y,T,bz,z1,'dubl');this.box(x+w/2-.08,x+w/2,y,T,bz,z1,'dubr');this.box(x-w/2,x+w/2,y,y+.12,bz,z1,'dblr');if(!cl)this.box(x-w/2,x+w/2,T-.09,T,bz,z1,'ublr');else this.ribbon(Kit.shape(o).slice(1),.09,0,bz,z1);
          for(let i=1;i<c;i++){const X=x-w/2+w*i/c,t=i*2===c?.05:.025;this.box(X-t,X+t,y,y+h-(i*2===c?0:cl*.4),bz,z1,'dub')}for(let j=1;j<n;j++){const Y=y+(T-y)*j/n;this.box(x-w/2,x+w/2,Y-.022,Y+.022,bz,z1-.01,'dublr')}if(cl)this.box(x-w/2,x+w/2,T-.04,T+.04,bz,z1,'dublr')})}
      if(k==='door'){this.use(o.col||M.green,()=>{const z1=bz+.07,T=y+h-cl;for(const s of[-1,1]){const a=s<0?x-w/2+.06:x+.04,b=s<0?x-.04:x+w/2-.06,n=o.panels||3;for(let j=0;j<n;j++){const u=y+.15+(T-y-.2)*j/n,v=y+.15+(T-y-.2)*(j+1)/n-.12;this.box(a+.08,b-.08,u,v,bz,z1,'b')}}this.box(x-.04,x+.04,y,T,bz,z1+.03,'db')})}
      if(k==='louvre'){this.use(o.col||M.green,()=>{const n=Math.round(h/.35);for(let j=0;j<n;j++){const Y=y+(h-cl*.4)*j/n;this.box(x-w/2+.05,x+w/2-.05,Y,Y+.12,bz,bz+.12,'blr')}})}
      if(k==='lead'){this.use(M.lead,()=>{for(let i=1;i<(o.cols||3);i++){const X=x-w/2+w*i/(o.cols||3);this.box(X-.03,X+.03,y,y+h-cl*.3,bz,bz+.05,'dub')}const n=o.bars||Math.round(h/.7);for(let j=1;j<n;j++){const Y=y+h*j/n,q=o.top==='oval'?Math.sqrt(1-(2*j/n-1)**2):1;this.box(x-w/2*q,x+w/2*q,Y-.03,Y+.03,bz,bz+.05,'dublr')}})}
      const f=o.frame===undefined?.2:o.frame;if(f&&trim)this.use(o.trim||trim,()=>{const p=o.p||.1,door=k==='door'||o.y<.2;this.plate(Kit.shape(o,f,door||o.top==='oval'?(o.top==='oval'?f:0):f),[sh],z-.02,z+p);
        if(o.sill)this.box(x-w/2-f-.08,x+w/2+f+.08,y-f-.12,y-f+.05,z,z+p+.14,'b');
        const t=y+h+f;if(o.hood==='flat'){this.box(x-w/2-f-.1,x+w/2+f+.1,t+.12,t+.3,z,z+.32,'b');this.box(x-w/2-f,x+w/2+f,t,t+.12,z,z+.14,'b')}
        if(o.hood==='tri'||o.hood==='seg'||o.hood==='vol')this.pediment(x,w+2*f+.5,t+.1,(w+2*f)*(o.hood==='tri'?.24:.26),z,.32,o.hood);
        if(o.key){this.box(x-.16,x+.16,y+h-.12,t+.12,z,z+p+.12,'b')}})})}
  // ---- ornament (all in a wall frame)
  pediment(x,w,y,h,z=0,d=.4,type='tri',m){this.use(m||this.m,()=>{const p=[];if(type==='tri')p.push([x-w/2,y],[x,y+h],[x+w/2,y]);else if(type==='seg')for(let i=0;i<=10;i++){const t=PI*(1-i/10);p.push([x+w/2*cos(t),y+h*sin(t)])}else for(let i=0;i<=12;i++){const t=i/6-1,s=Math.abs(t);p.push([x+w/2*t,y+h*(.12+.88*Math.pow(cos(s*PI/2),1.6)+.18*sin(s*PI)*s)])}
    this.plate([...p].reverse(),[],z,z+d*.35);this.box(x-w/2,x+w/2,y-.12,y+.05,z,z+d,'b');this.ribbon([...p].reverse(),.03,.16,z,z+d)})}
  pilaster(x,w,y0,y1,d=.22,z=0,order='tuscan'){const c=w/2;this.box(x-c,x+c,y0,y1,z,z+d,'bdu');this.fine(()=>{const q=(h,o,a)=>this.box(x-c-o,x+c+o,a,a+h,z,z+d+o,'b');q(.35,.12,y0);q(.14,.07,y0+.35);if(order==='tuscan'){q(.12,.05,y1-.55);q(.2,.08,y1-.3);q(.12,.14,y1-.12)}else{ // leafy or scrolled head
        q(.08,.04,y1-w*1.05);this.box(x-c*.9,x+c*.9,y1-w,y1-.12,z,z+d*.95,'b');for(const s of[-1,1])for(const[u,r]of[[.72,.2],[.3,.16]])this.at(x+s*c*u*1.35,y1-.12-w*r*1.2,z+d,0,()=>this.disc(0,0,.12,w*r));if(order==='corinth')for(let i=-1;i<=1;i++)this.box(x+i*c*.62-w*.12,x+i*c*.62+w*.12,y1-w*.98,y1-w*.45,z+d,z+d+.1,'b');q(.14,.12,y1-.14)}})}
  /** round plate facing the viewer */
  disc(x,y,z,r,n=12,th=.12){this.plate(Array.from({length:n},(_,i)=>[x+r*cos(2*PI*i/n),y+r*sin(2*PI*i/n)]),[],z-th,z)}
  column(x,z,r,y0,y1,order='tuscan',n=12){const h=y1-y0;this.box(x-r*1.4,x+r*1.4,y0,y0+r*.5,z-r*1.4,z+r*1.4);this.lathe(x,z,[[r*1.35,y0+r*.5],[r*1.35,y0+r*.8],[r*1.05,y0+r],[r,y0+r*1.1],[r*.98,y0+h*.4],[r*.84,y1-r*(order==='tuscan'?1.1:2.3)]],n);
    if(order==='tuscan')this.lathe(x,z,[[r*.84,y1-r*1.1],[r*.95,y1-r*1],[r*.9,y1-r*.8],[r*1.25,y1-r*.45]],n);else{this.lathe(x,z,[[r*.84,y1-r*2.3],[r*1.05,y1-r*2.2],[r*.9,y1-r*2],[r*1.25,y1-r*.4]],n);this.fine(()=>{for(let i=0;i<8;i++){const a=PI/4*i;this.at(x+cos(a)*r*1.05,y1-r*1.9,z+sin(a)*r*1.05,-a+PI/2,()=>{this.box(-r*.25,r*.25,0,r*.9,0,r*.2);this.box(-r*.2,r*.2,r*.7,r*1.3,r*.1,r*.4)})}})}
    this.box(x-r*1.3,x+r*1.3,y1-r*.45,y1,z-r*1.3,z+r*1.3,'')}
  urn(x,y,z,s=1){const f=a=>a.map(([r,h])=>[r*s,y+h*s]);this.box(x-.3*s,x+.3*s,y,y+.25*s,z-.3*s,z+.3*s);this.lathe(x,z,f([[.2,.25],[.1,.4],[.14,.5],[.42,.85],[.44,1.05],[.3,1.2],[.36,1.3],[.2,1.4],[.08,1.6],[.17,1.8],[.12,2],[0,2.25]]),8,{sm:true})}
  obelisk(x,y,z,h,w=.5){const a=w/2;this.box(x-a*1.2,x+a*1.2,y,y+h*.18,z-a*1.2,z+a*1.2);const b=y+h*.18,t=y+h*.9,q=a*.35,c=[[-1,1],[1,1],[1,-1],[-1,-1]];for(let i=0;i<4;i++){const p=c[i],r=c[(i+1)%4];this.face([x+p[0]*a*.85,b,z+p[1]*a*.85],[x+r[0]*a*.85,b,z+r[1]*a*.85],[x+r[0]*q,t,z+r[1]*q],[x+p[0]*q,t,z+p[1]*q])}this.ball(x,t+h*.05,z,h*.07,8)}
  cross(x,y,z,h,t=.16){this.box(x-t/2,x+t/2,y,y+h,z-t/2,z+t/2);this.box(x-h*.3,x+h*.3,y+h*.62,y+h*.62+t,z-t/2,z+t/2,'')}
  /** a robed figure */
  statue(x,y,z,h,yaw=0){const s=h/1.8;this.at(x,y,z,yaw,()=>{this.lathe(0,0,[[.34,0],[.36,.1],[.27,.6],[.24,.95],[.3,1.25],[.27,1.42],[.1,1.52]].map(p=>[p[0],p[1]]),9,{sm:true,sz:.75});this.ball(0,1.65,.02,.125,8,.155);this.roll(-.27,1.36,.02,.35,()=>this.lathe(0,0,[[0,-.62],[.07,-.6],[.085,-.1],[.07,.02],[0,.05]],6,{sm:true}));this.roll(.27,1.36,.02,-.8,()=>this.lathe(0,0,[[0,-.5],[.07,-.48],[.085,-.1],[.07,.02],[0,.05]],6,{sm:true}));for(let i=0;i<5;i++){const a=.4+i*.6;this.box(cos(a)*.3-.02,cos(a)*.3+.02,.05,1,sin(a)*.22,sin(a)*.22+.04,'')}},s)}
  shield(x,y,z,s=1){this.at(x,y,z,0,()=>{const o=[];for(let i=0;i<14;i++){const a=2*PI*i/14;o.push([.62*cos(a)*(1+.12*cos(3*a)),.8*sin(a)*(1+.1*cos(2*a))])}this.plate(o,[],-.05,.16);this.plate(o.map(p=>[p[0]*.62,p[1]*.62]),[],.1,.3);for(const q of[-1,1]){this.disc(q*.6,.5,.26,.2,8,.3);this.disc(q*.5,-.55,.24,.17,8,.3)}this.disc(0,.9,.3,.24,8,.35)},s)}
  balustrade(x0,x1,y,z=0,h=1.05,post=2.6){const L=x1-x0,n=Math.max(1,Math.round(L/post));this.box(x0,x1,y,y+.16,z-.16,z+.16,'d');this.box(x0,x1,y+h-.16,y+h,z-.17,z+.17,'');for(let i=0;i<=n;i++){const X=x0+L*i/n;this.box(X-.17,X+.17,y+.1,y+h+.04,z-.19,z+.19)}
    this.fine(()=>{for(let i=0;i<n;i++){const a=x0+L*i/n+.17,b=x0+L*(i+1)/n-.17,k=Math.max(1,Math.round((b-a)/.3));for(let j=0;j<k;j++){const X=a+(b-a)*(j+.5)/k;this.lathe(X,z,[[.06,y+.16],[.095,y+h*.36],[.045,y+h*.62],[.075,y+h-.16]],5)}}})}
  clock(x,y,z,r,face=M.clock){this.use(face,()=>this.disc(x,y,z+.06,r,20));this.use(M.iron,()=>{this.fine(()=>{for(let i=0;i<12;i++)this.roll(x,y,z,-PI/6*i,()=>this.box(-r*.035,r*.035,r*(i%3?.76:.68),r*.92,.06,.09,'b'))});for(const[a,l,w]of[[-1.9,.55,.05],[-.6,.8,.035]])this.roll(x,y,z,a,()=>this.box(-r*w,r*w,-r*.12,r*l,.06,.11,'b'))});
    const o=Array.from({length:20},(_,i)=>[x+r*cos(2*PI*i/20),y+r*sin(2*PI*i/20)]);this.use(M.carved,()=>this.ribbon(o,0,r*.2,z,z+.2,true))}
  bell(x,y,z,r){this.use(M.bell,()=>this.lathe(x,z,[[r,y],[r*.8,y+r*.3],[r*.62,y+r*.9],[r*.55,y+r*1.4],[0,y+r*1.6]],12,{sm:true}));this.use(M.wood,()=>this.box(x-r*1.3,x+r*1.3,y+r*1.6,y+r*1.9,z-.12,z+.12,''))}
  railing(x0,x1,y,z,h=1,gap=.14){this.use(M.iron,()=>{this.box(x0,x1,y+h-.05,y+h,z-.03,z+.03,'');this.box(x0,x1,y+.06,y+.1,z-.02,z+.02,'');this.fine(()=>{const n=Math.round((x1-x0)/gap);for(let i=0;i<=n;i++){const X=x0+(x1-x0)*i/n;this.box(X-.012,X+.012,y,y+h,z-.012,z+.012,'ud')}})})}
  /** balcony with a stone slab and iron rail in front of an opening */
  balcony(x,w,y,z=0,d=.7){this.use(M.carved,()=>{this.box(x-w/2,x+w/2,y-.2,y,z,z+d,'b');this.fine(()=>{for(const s of[-1,1])this.box(x+s*(w/2-.3)-.12,x+s*(w/2-.3)+.12,y-.6,y-.2,z,z+d*.6,'b')})});this.railing(x-w/2+.05,x+w/2-.05,y,z+d-.06);for(const s of[-1,1])this.use(M.iron,()=>this.box(x+s*(w/2-.07)-.02,x+s*(w/2-.07)+.02,y+.95,y+1,z,z+d-.06,''))}
  // ---- roofs, on a rectangle x0..x1, z0..z1
  gable(x0,x1,z0,z1,y,h,ax='z',o=.35,m=M.roof,ends=null){this.use(m,()=>{if(ax==='z'){const c=(x0+x1)/2,k=h/(c-x0)*o;this.face([x0-o,y-k,z0],[x0-o,y-k,z1],[c,y+h,z1],[c,y+h,z0]);this.face([x1+o,y-k,z1],[x1+o,y-k,z0],[c,y+h,z0],[c,y+h,z1])}else{const c=(z0+z1)/2,k=h/(z1-c)*o;this.face([x0,y-k,z1+o],[x1,y-k,z1+o],[x1,y+h,c],[x0,y+h,c]);this.face([x1,y-k,z0-o],[x0,y-k,z0-o],[x0,y+h,c],[x1,y+h,c])}});
    if(ends)this.use(ends,()=>{if(ax==='z'){const c=(x0+x1)/2;this.face([x0,y,z1],[x1,y,z1],[c,y+h,z1]);this.face([x1,y,z0],[x0,y,z0],[c,y+h,z0])}else{const c=(z0+z1)/2;this.face([x1,y,z1],[x1,y,z0],[x1,y+h,c]);this.face([x0,y,z0],[x0,y,z1],[x0,y+h,c])}})}
  hip(x0,x1,z0,z1,y,h,o=.35,m=M.roof,cut=0){x0-=o;x1+=o;z0-=o;z1+=o;const w=x1-x0,d=z1-z0,s=Math.min(w,d)/2-cut,a=x0+s,b=x1-s,c=z0+s,e=z1-s;this.use(m,()=>{this.face([x0,y,z1],[x1,y,z1],[b,y+h,e],[a,y+h,e]);this.face([x1,y,z0],[x0,y,z0],[a,y+h,c],[b,y+h,c]);this.face([x1,y,z1],[x1,y,z0],[b,y+h,c],[b,y+h,e]);this.face([x0,y,z0],[x0,y,z1],[a,y+h,e],[a,y+h,c]);if(cut)this.face([a,y+h,e],[b,y+h,e],[b,y+h,c],[a,y+h,c])})}
  /** roof falling to any convex-ish plan by a straight inset */
  skirt(path,y,d,h,m=M.roof,o=.3){this.use(m,()=>this.sweep(path,[[o,y],[-d,y+h]]))}
  rect(x0,x1,z0,z1){return[[x0,z1],[x1,z1],[x1,z0],[x0,z0]]}
}
