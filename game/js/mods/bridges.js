// The bridges over the Douro. Ponte Luiz I is modelled member by member; the others are simpler but in true proportion.
// Straight bridges are built in their own frame: s along the bridge (from the Porto side), y up, l across (to the right looking to Gaia, i.e. west).
import * as THREE from 'three';
import {clamp,lerp,smooth,once} from '../lib.js';

// ---------------------------------------------------------------- gathering geometry
class Geo{
  constructor(){this.n=0;this.cap=2048;this.p=new Float32Array(this.cap*3);this.q=new Int8Array(this.cap*4);this.u=new Float32Array(this.cap*2);this.i=[]}
  v(x,y,z,nx,ny,nz,u,v){if(this.n===this.cap){this.cap*=2;for(const[k,m]of[['p',3],['q',4],['u',2]]){const a=new this[k].constructor(this.cap*m);a.set(this[k]);this[k]=a}}
    const n=this.n;this.p[n*3]=x;this.p[n*3+1]=y;this.p[n*3+2]=z;this.q[n*4]=nx*127;this.q[n*4+1]=ny*127;this.q[n*4+2]=nz*127;this.u[n*2]=u;this.u[n*2+1]=v;return this.n++}
  /** Four corners in order; the normal is turned towards `out` when that is given. */
  quad(a,b,c,d,uv=null,out=null){let e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let nx=e[1]*f[2]-e[2]*f[1],ny=e[2]*f[0]-e[0]*f[2],nz=e[0]*f[1]-e[1]*f[0];
    if(nx*nx+ny*ny+nz*nz<1e-10){e=[c[0]-b[0],c[1]-b[1],c[2]-b[2]];f=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];nx=e[1]*f[2]-e[2]*f[1];ny=e[2]*f[0]-e[0]*f[2];nz=e[0]*f[1]-e[1]*f[0]}
    const L=Math.hypot(nx,ny,nz)||1,fl=out&&nx*out[0]+ny*out[1]+nz*out[2]<0,k=(fl?-1:1)/L,P=[a,b,c,d].map((p,j)=>this.v(p[0],p[1],p[2],nx*k,ny*k,nz*k,uv?uv[j][0]:0,uv?uv[j][1]:0));
    fl?this.i.push(P[0],P[2],P[1],P[0],P[3],P[2]):this.i.push(P[0],P[1],P[2],P[0],P[2],P[3])}
  /** Box beam from a to b, w across and h in the direction nearest to `hint`. */
  beam(a,b,w,h,hint=[0,1,0],caps=false){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=Math.hypot(dx,dy,dz);if(L<1e-4)return;dx/=L;dy/=L;dz/=L;
    let x=dy*hint[2]-dz*hint[1],y=dz*hint[0]-dx*hint[2],z=dx*hint[1]-dy*hint[0],l=Math.hypot(x,y,z);if(l<1e-3){x=1;y=z=0;if(Math.abs(dx)>.9){x=0;z=1}const k=x*dx+y*dy+z*dz;x-=k*dx;y-=k*dy;z-=k*dz;l=Math.hypot(x,y,z)}x/=l;y/=l;z/=l;
    const X=y*dz-z*dy,Y=z*dx-x*dz,Z=x*dy-y*dx;w/=2;h/=2; // (x,y,z) across, (X,Y,Z) height
    for(const[nx,ny,nz,tx,ty,tz,n,t]of[[x,y,z,X,Y,Z,w,h],[-x,-y,-z,-X,-Y,-Z,w,h],[X,Y,Z,-x,-y,-z,h,w],[-X,-Y,-Z,x,y,z,h,w]]){
      const f=(p,s,u,v)=>this.v(p[0]+nx*n+tx*t*s,p[1]+ny*n+ty*t*s,p[2]+nz*n+tz*t*s,nx,ny,nz,u,v),q=[f(a,-1,0,0),f(b,-1,L,0),f(b,1,L,1),f(a,1,0,1)];
      const c=(dy*tz-dz*ty)*nx+(dz*tx-dx*tz)*ny+(dx*ty-dy*tx)*nz;c>0?this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]):this.i.push(q[0],q[2],q[1],q[0],q[3],q[2])}
    if(caps)for(const[p,s]of[[a,-1],[b,1]]){const g=(i,j)=>[p[0]+x*w*i+X*h*j,p[1]+y*w*i+Y*h*j,p[2]+z*w*i+Z*h*j];this.quad(g(-1,-1),g(1,-1),g(1,1),g(-1,1),[[0,0],[w*2,0],[w*2,h*2],[0,h*2]],[dx*s,dy*s,dz*s])}}
  /** Upright box between two corners, texture in metres. Taper moves the top edges inwards. */
  box(x0,y0,z0,x1,y1,z1,taper=0,bottom=false){const t=taper,B=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],T=[[x0+t,y1,z0+t],[x1-t,y1,z0+t],[x1-t,y1,z1-t],[x0+t,y1,z1-t]],o=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],h=y1-y0;
    for(let i=0;i<4;i++){const j=(i+1)%4,L=i%2?z1-z0:x1-x0;this.quad(B[i],B[j],T[j],T[i],[[0,y0],[L,y0],[L,y0+h],[0,y0+h]],o[i])}
    this.quad(...T,T.map(p=>[p[0],p[2]]),[0,1,0]);if(bottom)this.quad(...B,B.map(p=>[p[0],p[2]]),[0,-1,0])}
  geometry(){if(!this.i.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,this.n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(this.q.slice(0,this.n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(this.u.slice(0,this.n*2),2));g.setIndex(new THREE.BufferAttribute(this.n>65535?new Uint32Array(this.i):new Uint16Array(this.i),1));g.computeBoundingSphere();return g}
}
/** Drags a cross-section [[l,y]…] along stations {x,z,nx,nz,d}. */
function sweep(g,st,sec,{ends=true}={}){let P=null,S0=null;for(let k=0;k<st.length;k++){const s=st[k],q=sec(k,s),Q=q.map(([l,y])=>[s.x+s.nx*l,y,s.z+s.nz*l]);let cl=0,cy=0;for(const[l,y]of q){cl+=l/q.length;cy+=y/q.length}
    const c=[s.x+s.nx*cl,cy,s.z+s.nz*cl];
    if(P){let per=0,ar=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];ar+=a[0]*b[1]-b[0]*a[1]}for(let i=0;i<Q.length;i++){const j=(i+1)%Q.length,L=Math.hypot(q[j][0]-q[i][0],q[j][1]-q[i][1]);if(L<.001)continue;let ol=q[j][1]-q[i][1],oy=q[i][0]-q[j][0];if(ar<0){ol=-ol;oy=-oy}
        g.quad(P[i],Q[i],Q[j],P[j],[[S0,per],[s.d,per],[s.d,per+L],[S0,per+L]],[s.nx*ol,oy,s.nz*ol]);per+=L}}
    if(ends&&(k===0||k===st.length-1)){const o=k===0?st[1]:st[k-1],e=[s.x-o.x,0,s.z-o.z];for(let i=0;i<Q.length;i++)g.quad(c,Q[i],Q[(i+1)%Q.length],c,[[0,0],[1,0],[1,1],[0,0]],e)}
    P=Q;S0=s.d}}
/** Stations along a polyline of [x,z], with mitred cross directions, cut to at most `step`. */
function stations(pts,step=1e9){const o=[];let d=0;const dir=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/L,(b[1]-a[1])/L]};
  for(let i=0;i<pts.length;i++){const a=i?dir(pts[i-1],pts[i]):dir(pts[0],pts[1]),b=i<pts.length-1?dir(pts[i],pts[i+1]):a;let tx=a[0]+b[0],tz=a[1]+b[1];const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;if(i)d+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);o.push({x:pts[i][0],z:pts[i][1],nx:-tz,nz:tx,d,t:i})}
  if(step>1e8)return o;const r=[o[0]];for(let i=1;i<o.length;i++){const a=o[i-1],b=o[i],n=Math.max(1,Math.ceil((b.d-a.d)/step));for(let k=1;k<=n;k++){const t=k/n,m={};for(const q in a)m[q]=lerp(a[q],b[q],t);r.push(m)}}return r}
/** Straight line through knots [[s,y]…]. */
const poly=K=>s=>{if(s<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(s<=K[i][0])return lerp(K[i-1][1],K[i][1],(s-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[K.length-1][1]};
/** Frame of a straight bridge from (ax,az) to (bx,bz). */
function frame(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;return{ax,az,ux,uz,L,at:(s,l)=>[ax+ux*s-uz*l,az+uz*s+ux*l],sl:(x,z)=>[(x-ax)*ux+(z-az)*uz,-(x-ax)*uz+(z-az)*ux],group(){const g=new THREE.Group;g.position.set(ax,0,az);g.rotation.y=-Math.atan2(uz,ux);return g}}}

// ---------------------------------------------------------------- surfaces
async function makeMaterials(G){
  const an=Math.min(8,G.renderer.capabilities.getMaxAnisotropy()),bmp=async u=>createImageBitmap(await(await fetch(u)).blob());
  const [ground,wall]=await Promise.all([bmp('tex/ground_c.webp'),bmp('tex/wall_c.webp')]);
  const tex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=once(new THREE.CanvasTexture(c));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=an;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const layer=(im,k,size,rep)=>{const t=tex(size,size,q=>q.drawImage(im,0,k*1024,1024,1024,0,0,size,size));t.repeat.set(1/rep,1/rep);return t};
  // painted iron: plate edges, two rows of rivets, a little rust and rain. u in metres along, v 0..1 across
  const rivets=(q,w,h,dark,light,r)=>{for(const v of[.13,.87])for(let i=0;i<8;i++){const x=(i+.5)*w/8,y=v*h;q.fillStyle=dark;q.beginPath();q.arc(x+r*.25,y+r*.35,r*1.15,0,7);q.fill();q.fillStyle=light;q.beginPath();q.arc(x,y,r,0,7);q.fill()}};
  const iron=tex(256,128,(q,w,h)=>{q.fillStyle='#e9e9e9';q.fillRect(0,0,w,h);for(let i=0;i<420;i++){const s=rnd();q.fillStyle=s<.12?`rgba(120,84,60,${.05+rnd()*.12})`:s<.6?`rgba(70,80,88,${.03+rnd()*.06})`:`rgba(255,255,255,${.04+rnd()*.08})`;const a=rnd()*w,b=rnd()*h,c=4+rnd()*34,d=1+rnd()*9;for(const o of[-w,0,w])q.fillRect(a+o,b,c,d)}q.fillStyle='rgba(20,28,34,.35)';q.fillRect(0,0,w,3);q.fillRect(0,h-3,w,3);rivets(q,w,h,'rgba(30,38,44,.5)','#f4f4f4',4)});
  const ironB=tex(256,128,(q,w,h)=>{q.fillStyle='#707070';q.fillRect(0,0,w,h);rivets(q,w,h,'#606060','#ffffff',4.4)},false);
  // coursed granite, blocks cut from the speckle of the paving photograph
  const stone=tex(1024,1024,(q,w,h)=>{const rows=8,H=h/rows;for(let r=0;r<rows;r++){let x=r%2?-70:0;const x0=x;while(x<w+x0){let b=[128,170,146,200][Math.floor(rnd()*4)];if(w+x0-x-b<100)b=w+x0-x;const sx=20+rnd()*120,sy=2048+30+rnd()*300,g=.8+rnd()*.34,warm=rnd();for(const o of[0,w]){q.filter=`brightness(${g})`;q.drawImage(ground,sx,sy,b*.9,H*.9,x+o+1,r*H+1,b-2,H-2);q.filter='none';q.fillStyle=`rgba(${170+warm*40|0},${150+warm*16|0},${118},.17)`;q.fillRect(x+o,r*H,b,H);q.fillStyle='rgba(255,250,240,.16)';q.fillRect(x+o+2,r*H+2,b-4,4);q.fillRect(x+o+2,r*H+2,3,H-4);q.fillStyle='rgba(30,26,20,.62)';q.fillRect(x+o,(r+1)*H-3,b,3);q.fillRect(x+o+b-3,r*H,3,H)}x+=b}}
    for(let i=0;i<60;i++){q.fillStyle=`rgba(40,38,30,${rnd()*.09})`;q.fillRect(rnd()*w,0,4+rnd()*30,h)}});stone.repeat.set(1/4.8,1/4.8);
  const M=THREE.MeshStandardMaterial,pave=layer(ground,2,1024,2.4),asph=layer(ground,0,512,5),conc=layer(wall,0,512,5);
  const railT=tex(256,128,(q,w,h)=>{q.clearRect(0,0,w,h);q.strokeStyle=q.fillStyle='#fff';q.lineWidth=5;q.fillRect(0,2,w,9);q.fillRect(0,22,w,6);q.fillRect(0,h-12,w,7);for(let i=0;i<16;i++)q.fillRect(i*w/16+5,24,5,h-34)},false);
  return{iron:new M({color:0x86929a,map:iron,bumpMap:ironB,bumpScale:1.6,roughness:.58,metalness:.12}),ironDark:new M({color:0x66777f,map:iron,roughness:.7,metalness:.1}),
    stone:new M({color:new THREE.Color(1.75,1.66,1.5),map:stone,roughness:.92}),concrete:new M({color:0xb0aca2,map:conc,roughness:.9}),white:new M({color:0xd2cfc6,map:conc,roughness:.85}),
    pave:new M({color:new THREE.Color(1.12,1.09,1.04),map:pave,roughness:.86}),bed:new M({color:0x8b8983,map:conc,roughness:.9}),road:new M({color:0xd4d2ce,map:asph,roughness:.93}),
    far:new M({color:0x86929a,alphaMap:railT,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide,roughness:.6}),
    glass:new M({color:0xfff3d8,emissive:0xffdca0,emissiveIntensity:.35,roughness:.3}),wire:new M({color:0x2b2f32,roughness:.7})}}

// ---------------------------------------------------------------- lattice parts, in local coordinates [s,y,l]
const mid=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],off=(a,d,k)=>[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k];
/** Two flat flanges `w` apart along `dir`, joined by zigzag bars in the fine mesh. */
function laced(g,fine,a,b,w,dir,fl=.12,depth=.3,hint=null){const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const e=[(b[0]-a[0])/L,(b[1]-a[1])/L,(b[2]-a[2])/L];const k=dir[0]*e[0]+dir[1]*e[1]+dir[2]*e[2];let d=[dir[0]-k*e[0],dir[1]-k*e[1],dir[2]-k*e[2]];const m=Math.hypot(...d);if(m<.05)d=[0,1,0];else d=d.map(v=>v/m);
  const h=hint||d;for(const s of[-1,1])g.beam(off(a,d,s*w/2),off(b,d,s*w/2),hint?fl:depth,hint?depth:fl,h);
  if(fine){const n=Math.max(2,Math.round(L/(w*1.25)));for(let i=0;i<n;i++){const s=i%2?1:-1;fine.beam(off(mid(a,b,i/n),d,s*w/2),off(mid(a,b,(i+1)/n),d,-s*w/2),.07,.05,d)}}}
/** Iron tower of four leaning legs with crossed bracing. */
function pylon(g,fine,s0,y0,hs0,hl0,y1,hs1,hl1,panel=5,leg=.5,brace=.2){const C=(t,i,j)=>[s0+lerp(hs0,hs1,t)*i,lerp(y0,y1,t),lerp(hl0,hl1,t)*j],n=Math.max(1,Math.round((y1-y0)/panel));
  for(const i of[-1,1])for(const j of[-1,1])g.beam(C(0,i,j),C(1,i,j),leg,leg,[1,0,0]);
  for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n;
    for(const i of[-1,1]){laced(g,fine,C(a,i,-1),C(b,i,1),brace*1.5,[0,1,0],.08,brace);laced(g,fine,C(a,i,1),C(b,i,-1),brace*1.5,[0,1,0],.08,brace);g.beam(C(b,i,-1),C(b,i,1),brace,brace*1.6);if(!k)g.beam(C(0,i,-1),C(0,i,1),brace,brace*1.8)}
    for(const j of[-1,1]){g.beam(C(a,-1,j),C(b,1,j),brace*.7,brace*.7);g.beam(C(a,1,j),C(b,-1,j),brace*.7,brace*.7);g.beam(C(b,-1,j),C(b,1,j),brace,brace*1.4);if(!k)g.beam(C(0,-1,j),C(0,1,j),brace,brace*1.6)}}}
/** Lattice girder between two profiles of height, at a fixed l. */
function girder(g,S,top,bot,l,chord=.36,web=.14,double=true){for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1],A=[a,top(a),l],B=[b,top(b),l],C=[b,bot(b),l],D=[a,bot(a),l];g.beam(A,B,chord,.22);g.beam(D,C,chord,.22);g.beam(A,D,web*1.3,web*1.3,[1,0,0]);
    g.beam(A,C,web*.5,web*1.5);g.beam(D,B,web*.5,web*1.5);
    if(double){const m=(a+b)/2,Tm=[m,top(m),l],Bm=[m,bot(m),l],Ma=[a,(top(a)+bot(a))/2,l],Mb=[b,(top(b)+bot(b))/2,l];g.beam(Ma,Tm,web*.45,web);g.beam(Tm,Mb,web*.45,web);g.beam(Mb,Bm,web*.45,web);g.beam(Bm,Ma,web*.45,web)}}
  const e=S[S.length-1];g.beam([e,top(e),l],[e,bot(e),l],web*1.3,web*1.3,[1,0,0])}
const range=(a,b,step)=>{const n=Math.max(1,Math.round((b-a)/step));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)};

// ================================================================ Ponte Luiz I
function luiz(G,mat){
  const W=G.world,N=W.net,R=W.rails,F=frame(69.7,408.4,161.2,791.3),{at,sl}=F;
  const UH=4,LH=5.15,ROAD=3.35; // half widths in the clear
  // Heights follow the banks the map gives; knots stand at the corners of the street lines so that painted lines, trams and wheels agree.
  const s0=4,s1=401,gy=(s,l=0)=>{const[x,z]=at(s,l);return W.heightAt(x,z)};
  const up=poly([[s0,59.52],[35.9,58.4],[71.5,57.6],[107.4,57],[143.2,56.6],[179,56.35],[214.8,56.2],[250.6,56.05],[286.4,55.85],[322.1,55.4],[357.9,54.7],[393.7,53.8],[s1,53.68]]);
  const e0=141,e1=316,lo=poly([[e0,8.08],[144.9,8.15],[176.9,9.15],[212.1,9.8],[247.4,10.35],[282.5,11],[e1,11.85]]);
  // the ends spread out to meet the paving of the streets, wherever that lies
  const AP=[[up,s0,-6,UH+.2],[up,s1,411,UH+.2],[lo,e0,132.5,LH+.2],[lo,e1,327,LH+.2]],ends=(f,s,l)=>{for(const[q,a,b]of AP)if(q===f&&(s-a)*(b-a)>0&&(s-b)*(b-a)<0)return Math.max(lerp(f(a),gy(b,l)+.02,(s-a)/(b-a)),gy(s,l)+.03);return f(s)},inU=p=>p>-6&&p<411,inL=p=>p>132.5&&p<327;
  // ---- the map's lines follow our decks
  const segs={};for(let s=0;s<N.count;s++){const nm=N.names[N.name[s]]||'';if(/Ponte Luiz I \(tabuleiro superior/.test(nm))segs[s]='up';else if(/Ponte Luiz I \(tabuleiro inferior/.test(nm))segs[s]='lo';else{const a=N.off[s],b=N.off[s+1]-1;let k=0;for(let i=a;i<=b;i++){const[p,l]=sl(N.px[i],N.pz[i]);if(N.lv[i]&1&&p>146&&p<318&&Math.abs(l)<6&&Math.abs(N.py[i]-lo(p))<5)k++}if(k>1)segs[s]='walk'}}
  for(const k in segs){const s=+k,t=segs[k];G.skipDeck.add(s);for(let i=N.off[s];i<N.off[s+1];i++){const[p,l]=sl(N.px[i],N.pz[i]);if(t==='up'){if(inU(p))N.py[i]=ends(up,p,l)}else if(inL(p)){N.py[i]=ends(lo,p,l)+(t==='walk'&&p>144&&p<314?.1:0);if(t==='walk'&&p>144&&p<314){const[x,z]=at(p,Math.sign(l)*4.25);N.px[i]=x;N.pz[i]=z}}}}
  for(const d of W.decks)if(d.seg in segs)d.half=-9; // the strips made from the map give way to ours
  for(let s=0;s<R.cls.length;s++)if(R.cls[s]===2)for(let i=R.off[s];i<R.off[s+1];i++){const[p,l]=sl(R.p[i*2],R.p[i*2+1]);if(Math.abs(l)<4&&inU(p)&&Math.abs(R.h[i]-up(p))<6){R.h[i]=ends(up,p,l)-.05;R.lv[i]|=1}}
  // a garden wall of the map runs onto the bridge: pull its end back to the kerb
  const V=W.walls,vx=i=>sl(V.p[i*2]*V.scale+V.x0,V.p[i*2+1]*V.scale+V.z0),on=q=>q[0]>-1&&q[0]<s1&&Math.abs(q[1])<UH+.6;
  for(let k=0;k<V.k.length;k++)for(let i=V.off[k];i<V.off[k+1];i++){const q=vx(i),y=W.heightAt(...at(...q));if(!on(q)||y<up(q[0])-2.5)continue;for(const j of[i-1,i+1]){if(j<V.off[k]||j>=V.off[k+1])continue;const r=vx(j);if(on(r))continue;let t=0;while(t<1&&Math.abs(lerp(q[1],r[1],t))<UH+.8)t+=.02;const[x,z]=at(lerp(q[0],r[0],t),lerp(q[1],r[1],t));V.p[i*2]=(x-V.x0)/V.scale;V.p[i*2+1]=(z-V.z0)/V.scale;break}}
  // plain blocks of the map that stand in the bridge's place
  for(const[s,l]of[[3,0],[3,3.8],[9,-8],[66,5],[320,-10],[370,-80],[396.1,-25.2]])G.hideAt(...at(s,l));
  // ---- what the wheels touch
  const strip=(f,a,b,l,h)=>{for(let p=a;p<b-.01;){const q=Math.min(b,p+18),[x0,z0]=at(p,l),[x1,z1]=at(q,l);W.addDeck(x0,f(p),z0,x1,f(q),z1,h);p=q}};
  const knots=(f,a,b,l,h)=>{const K=[a,...[35.9,71.5,107.4,143.2,144.9,176.9,179,212.1,214.8,247.4,250.6,282.5,286.4,322.1,357.9,393.7].filter(s=>s>a+.5&&s<b-.5),b];for(let i=1;i<K.length;i++)strip(f,K[i-1],K[i],l,h)};
  knots(up,s0,s1,0,UH+.15);knots(lo,e0,e1,0,LH+.2);for(const j of[-1,1])knots(s=>lo(s)+.1,144,314,j*(ROAD+LH)/2,(LH-ROAD)/2);
  for(const[f,a,b,w]of AP){const n=Math.round(Math.abs(b-a)/1.25),m=Math.round(w*2/1.05),L=j=>-w+j*2*w/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=lerp(a,b,i/n),q=lerp(a,b,(i+1)/n),l=(L(j)+L(j+1))/2,[x0,z0]=at(p,l),[x1,z1]=at(q,l),e=Math.sign(b-a)*.001;W.addDeck(x0,ends(f,p+e,l),z0,x1,ends(f,q-e,l),z1,w/m)}}
  const fence=(f,a,b,l)=>{for(let p=a;p<b-.01;p+=8){const q=Math.min(b,p+8);W.addWall(...at(p,l),...at(q,l),Math.min(f(p),f(q))-.2,Math.max(f(p),f(q))+1.25)}};
  for(const j of[-1,1]){fence(up,.5,s1-1.5,j*(UH+.05));fence(lo,146,317,j*(LH+.08))}
  // ---- iron
  const root=F.group(),near=[],parts={},CH=48,cell=(n,s)=>{const k=n+Math.floor(s/CH);return parts[k]??={n,s:(Math.floor(s/CH)+.5)*CH,g:new Geo}};
  const chunked=n=>({beam:(a,b,...r)=>cell(n,(a[0]+b[0])/2).g.beam(a,b,...r),quad:(a,b,c,d,...r)=>cell(n,(a[0]+c[0])/2).g.quad(a,b,c,d,...r)});
  const I=chunked('iron'),Fi=chunked('fine'),Rl=chunked('rail'),FR=new Geo,St=new Geo,D=new Geo,Pv=new Geo,Bd=new Geo,Rd=new Geo,Gl=new Geo,Wr=new Geo;
  // upper deck: plates, edge beams, lattice girders, cross beams
  const T=range(5,398,2.93),tt=s=>up(s)-.5,tb=s=>up(s)-3.5,KU=[s0,35.9,71.5,107.4,143.2,179,214.8,250.6,286.4,322.1,357.9,393.7,s1];
  const band=(g,f,a,b,l0,l1,h=0,dn=0)=>{const K=[a,...KU.concat([144.9,176.9,212.1,247.4,282.5]).filter(s=>s>a&&s<b).sort((p,q)=>p-q),b];for(let i=1;i<K.length;i++){const p=K[i-1],q=K[i];g.quad([p,f(p)+h,l0],[q,f(q)+h,l0],[q,f(q)+h,l1],[p,f(p)+h,l1],[[p,l0],[q,l0],[q,l1],[p,l1]],[0,dn?-1:1,0])}};
  band(Bd,up,s0,s1,-3.15,3.15);for(const j of[-1,1]){band(Pv,up,s0,s1,j*3.15,j*(UH+.2));band(St,up,s0,s1,j*3.07,j*3.23,.012)}
  band(D,up,5,400,-UH-.2,UH+.2,-.3,1);
  for(const j of[-1,1]){const l=j*2.9;girder(I,T,tt,tb,l,.4,.17);for(let i=1;i<KU.length;i++){const p=Math.max(KU[i-1],.5),q=Math.min(KU[i],402.5);I.beam([p,up(p)-.17,j*(UH+.24)],[q,up(q)-.17,j*(UH+.24)],.12,.46)}}
  for(let i=0;i<T.length;i++){const s=T[i],y=up(s);I.beam([s,y-.52,-2.9],[s,y-.52,2.9],.16,.36);I.beam([s,y-3.5,-2.9],[s,y-3.5,2.9],.14,.2);if(i<T.length-1){const q=T[i+1];I.beam([s,tb(s),-2.9],[q,tb(q),2.9],.1,.12);I.beam([s,tb(s),2.9],[q,tb(q),-2.9],.1,.12)}
    for(const j of[-1,1]){Fi.beam([s,y-.42,j*2.9],[s,y-.42,j*(UH+.2)],.1,.2);Fi.beam([s,y-1.5,j*2.95],[s,y-.45,j*(UH+.1)],.09,.12)}}
  for(const[f,a,b,w]of AP){const n=8,X=f===up?[-w,-3.15,-1.6,0,1.6,3.15,w]:[-w,-ROAD,-1.7,0,1.7,ROAD,w],e=Math.sign(b-a)*.001;for(let i=0;i<n;i++)for(let j=1;j<X.length;j++){const p=lerp(a,b,i/n),q=lerp(a,b,(i+1)/n),v=(s,l)=>[s,ends(f,s,l)+.004,l];const side=j===1||j===X.length-1;(f===up?(side?Pv:Bd):Rd).quad(v(p+e,X[j-1]),v(q-e,X[j-1]),v(q-e,X[j]),v(p+e,X[j]),[[p,X[j-1]],[q,X[j-1]],[q,X[j]],[p,X[j]]],[0,1,0])}}
  // the arch: two leaning ribs, deep at the banks and slender at the crown
  const c=232,h=86,yS=4.6,yl=s=>yS+40.4*(1-((s-c)/h)**2),yu=s=>20.4+31.9*(1-((s-c)/h)**2),wd=y=>8-(y-4.6)*.1,A=range(c-h,c+h,5.375),Lp=(s,j)=>[s,yl(s),j*wd(yl(s))],Up=(s,j)=>[s,yu(s),j*wd(yu(s))];
  for(let i=0;i<A.length;i++){const s=A[i],q=A[i+1];
    for(const j of[-1,1]){laced(I,Fi,Lp(s,j),Up(s,j),.62,[1,0,0],.14,.42);
      if(q!==undefined){for(const P of[Lp,Up]){I.beam(P(s,j),P(q,j),.62,.8);for(const o of[-.46,.46]){const a=P(s,j),b=P(q,j);I.beam([a[0],a[1]+o,a[2]],[b[0],b[1]+o,b[2]],.84,.07)}}
        laced(I,Fi,Lp(s,j),Up(q,j),.4,[0,1,0],.1,.3);laced(I,Fi,Up(s,j),Lp(q,j),.4,[0,1,0],.1,.3)}}
    const clear=s=>yl(s)>lo(s)+7;I.beam(Up(s,-1),Up(s,1),.3,.4);if(clear(s))I.beam(Lp(s,-1),Lp(s,1),.3,.4);
    if(q!==undefined){laced(I,Fi,Up(s,-1),Up(q,1),.3,[1,0,0],.08,.2);laced(I,Fi,Up(s,1),Up(q,-1),.3,[1,0,0],.08,.2);if(clear(s)&&clear(q)){I.beam(Lp(s,-1),Lp(q,1),.18,.2);I.beam(Lp(s,1),Lp(q,-1),.18,.2)}}
    if(clear(s)&&i%2===0){I.beam(Lp(s,-1),Up(s,1),.16,.2);I.beam(Lp(s,1),Up(s,-1),.16,.2)}
    const gap=tb(s)-yu(s);if(gap>.3&&gap<5)for(const j of[-1,1])I.beam(Up(s,j),[s,tb(s),j*2.9],.3,.4,[1,0,0])}
  // towers over the banks, on the arch and on the slopes
  const tw=[142.3,321.7],topT=21.6;
  for(const s of tw)pylon(I,Fi,s,topT,2.5,7.6,tb(s)-.1,1.3,2.9,5.2,.55,.24);
  for(const s of[186.3,277.7])pylon(I,Fi,s,yu(s)+.3,1.6,wd(yu(s)),tb(s)-.1,1.2,2.9,4.6,.45,.2);
  const box4=(a,b,l0,l1,y0,y1)=>{for(const[p,q,r,t]of[[a,l0,b,l0],[b,l0,b,l1],[b,l1,a,l1],[a,l1,a,l0]])W.addWall(...at(p,q),...at(r,t),y0,y1)};
  for(const s of[26,65.5,103,363]){let g=1e9,m=-1e9;for(const a of[-2,2])for(const l of[-3.4,0,3.4]){const y=gy(s+a,l);g=Math.min(g,y);m=Math.max(m,y)}const t=m+(s===65.5?6.5:2.2);St.box(s-2.3,g-2,-3.9,s+2.3,t-.5,3.9,.12);St.box(s-2.5,t-.5,-4.1,s+2.5,t,4.1,0,true);pylon(I,Fi,s,t,1.75,3.45,tb(s)-.1,1.05,2.9,5,.42,.18);box4(s-2.3,s+2.3,-3.9,3.9,g-1,t)}
  // lower deck
  const B=range(149,315,2.96),bt=s=>lo(s)-.45,bb=s=>lo(s)-2.5;
  band(Rd,lo,e0,e1,-ROAD,ROAD);band(D,lo,146,318,-LH-.2,LH+.2,-.28,1);
  for(const j of[-1,1]){band(Pv,lo,144,314,j*(ROAD+.18),j*(LH+.2),.1);band(St,lo,144,314,j*ROAD,j*(ROAD+.18),.1);const K=[144,144.9,176.9,212.1,247.4,282.5,314];for(let i=1;i<K.length;i++){const p=K[i-1],q=K[i],y=(s,o)=>[s,lo(s)+o,j*ROAD];St.quad(y(p,-.05),y(q,-.05),y(q,.1),y(p,.1),[[p,0],[q,0],[q,.15],[p,.15]],[0,0,-j]);I.beam([p,lo(p)-.12,j*(LH+.26)],[q,lo(q)-.12,j*(LH+.26)],.12,.5)}
    for(const e of[144,314])St.quad([e,lo(e)-.05,j*ROAD],[e,lo(e)-.05,j*(LH+.2)],[e,lo(e)+.1,j*(LH+.2)],[e,lo(e)+.1,j*ROAD],[[1,.15],[2.8,.15],[2.8,.3],[1,.3]],[e<200?-1:1,0,0]);
    for(const[a,b]of[[e0,144],[314,e1]])band(Rd,lo,a,b,j*ROAD,j*(LH+.2));
    girder(I,B,bt,bb,j*4.7,.36,.15,false)}
  for(let i=0;i<B.length;i++){const s=B[i];I.beam([s,lo(s)-.55,-5],[s,lo(s)-.55,5],.16,.44);if(i<B.length-1){const q=B[i+1];I.beam([s,bb(s),-4.7],[q,bb(q),4.7],.1,.12);I.beam([s,bb(s),4.7],[q,bb(q),-4.7],.1,.12)}I.beam([s,bb(s),-4.7],[s,bb(s),4.7],.12,.16)}
  for(let k=-2;k<=2;k++){const i=16+k*5,s=A[i];for(const j of[-1,1]){laced(I,Fi,Lp(s,j),[s,lo(s)-.5,j*5.55],.66,[1,0,0],.13,.34);I.beam([s,lo(s)-.6,j*4.7],[s,lo(s)-.6,j*5.7],.3,.4)}}
  // railings: posts and rails always, thin bars near by
  const rail=(f,a,b,l,h)=>{const S=range(a,b,2.4);for(let i=0;i<S.length;i++){const s=S[i],y=f(s)+h;Rl.beam([s,y-.1,l],[s,y+1.16,l],.09,.09);Fi.beam([s,y+1.16,l],[s,y+1.25,l],.13,.13,[0,0,1],true);if(i===S.length-1)break;const q=S[i+1],z=f(q)+h;for(const[o,w,t]of[[1.12,.085,.06],[.93,.04,.035],[.1,.05,.045]])Rl.beam([s,y+o,l],[q,z+o,l],w,t);
      FR.quad([s,y+.06,l],[q,z+.06,l],[q,z+1.12,l],[s,y+1.12,l],[[0,0],[1,0],[1,1],[0,1]],[0,0,Math.sign(l)]);
      const n=16;for(let k=1;k<n;k++){const t=k/n,x=lerp(s,q,t),w=lerp(y,z,t);Fi.beam([x,w+.1,l],[x,w+.93,l],.022,.022)}
      for(let k=0;k<4;k++){const x=lerp(s,q,(k+.5)/4),w=lerp(y,z,(k+.5)/4),e=.3;Fi.beam([x-e,w+.93,l],[x,w+1.1,l],.02,.02);Fi.beam([x,w+1.1,l],[x+e,w+.93,l],.02,.02)}}};
  for(const j of[-1,1]){rail(up,.4,402,j*(UH+.12),0);rail(lo,147.6,314,j*(LH+.12),.1)}
  // lanterns, and the wires of the metro
  const lamp=(s,y,l,H)=>{Rl.beam([s,y,l],[s,y+.9,l],.2,.2);Rl.beam([s,y+.9,l],[s,y+H,l],.1,.1);lantern(s,y+H,l)},lantern=(s,y,l)=>{Gl.box(s-.15,y+.04,l-.15,s+.15,y+.44,l+.15,-.05);Rl.beam([s-.24,y+.48,l],[s+.24,y+.48,l],.48,.07,[0,1,0],true);Rl.beam([s,y+.5,l],[s,y+.72,l],.16,.16,[1,0,0],true);Rl.beam([s-.17,y+.02,l],[s+.17,y+.02,l],.34,.05,[0,1,0],true)};
  const pole=range(12,392,34.5);for(const s of pole)for(const j of[-1,1]){const y=up(s),l=j*(UH+.32);Rl.beam([s,y-1.2,l],[s,y+1.3,l],.24,.24);Rl.beam([s,y+1.3,l],[s,y+6.9,l],.15,.15);Rl.beam([s,y+6.5,l],[s,y+6.35,j*1.55],.07,.07);Rl.beam([s,y+5.6,l],[s,y+6.35,j*1.9],.04,.04);Rl.beam([s,y+4.35,l],[s,y+4.35,j*(UH-.5)],.06,.06);Rl.beam([s,y+3.7,l],[s,y+4.35,j*(UH-.35)],.04,.04);lantern(s,y+3.75,j*(UH-.5));Rl.beam([s,y+4.4,j*(UH-.5)],[s,y+4.3,j*(UH-.5)],.05,.05)}
  const W0=[s0,...pole,s1];for(const j of[-1,1])for(let i=1;i<W0.length;i++){const a=W0[i-1],b=W0[i],n=6;Wr.beam([a,up(a)+5.35,j*1.7],[b,up(b)+5.35,j*1.7],.022,.022);const sag=t=>lerp(up(a),up(b),t)+6.35-.5*4*t*(1-t);for(let k=0;k<n;k++){Wr.beam([lerp(a,b,k/n),sag(k/n),j*1.7],[lerp(a,b,(k+1)/n),sag((k+1)/n),j*1.7],.022,.022);if(k)Wr.beam([lerp(a,b,k/n),sag(k/n),j*1.7],[lerp(a,b,k/n),lerp(up(a),up(b),k/n)+5.35,j*1.7],.012,.012)}}
  for(let i=0;i<7;i++){const s=156+i*25.4;lamp(s,lo(s)+.1,(i%2?1:-1)*(LH-.12),3.6)}
  // ---- granite: gate towers, abutments
  for(const[k,s]of tw.entries()){const a=k?s-5.4:s-4.9,b=k?s+4.9:s+5.4,rd=lo(s);for(const j of[-1,1]){const l0=j>0?5.75:-10.9,l1=j>0?10.9:-5.75;let g=1e9;for(const p of[a,b])for(const l of[l0,l1])g=Math.min(g,gy(p,l));
      const R=(e,y0,y1,t=0)=>St.box(a-e,y0,l0-(j<0?e:Math.min(e,.3)),b+e,y1,l1+(j>0?e:Math.min(e,.3)),t,true);
      R(.3,Math.min(g-3,-5),rd+1.1);R(.42,rd+1.1,rd+1.4);R(0,rd+1.4,topT-2.2);
      for(const p of[a+.75,b-.75])for(const l of[l0+.75,l1-.75])St.box(p-.95,rd+1.4,l-.95,p+.95,topT-2.2,l+.95); // corner pilasters
      R(.28,topT-2.2,topT-1.8);R(.12,topT-1.8,topT-.9);R(.42,topT-.9,topT-.55);R(.6,topT-.55,topT-.2);R(.3,topT-.2,topT);
      box4(a-.3,b+.3,l0-.2,l1+.2,g-2,topT);
      for(const l of[l0+2.575]){const f=k?b:a,e=k?1:-1;for(const [o,t]of[[.1,0]])St.box(Math.min(f,f+e*.12),rd+4.6,l-.95,Math.max(f,f+e*.12),rd+7,l+.95)}}
    St.box(k?s-6:s-4.5,-6,-5.8,k?s+3:s+6.2,rd-.42,5.8);
    for(const j of[-1,1]){const x=k?316.5:147.5,e=k?-1:1;St.box(Math.min(x,x+e*5),-6,j*8-2.1,Math.max(x,x+e*5),4.2,j*8+2.1,.5);St.box(Math.min(x,x+e*3.2),-6,j*8-1.4,Math.max(x,x+e*3.2),6.2,j*8+1.4,.6)}}
  St.box(-1,44,-4.15,5.4,up(3)-.62,4.15);St.box(-1,56,-4.24,5.2,up(5)-.32,4.24);St.box(397.5,34,-4.15,403.5,up(400)-.5,4.15);
  // tablets on the gate towers
  const cv=document.createElement('canvas');cv.width=256;cv.height=320;const q=cv.getContext('2d');q.fillStyle='#d9d3c5';q.fillRect(0,0,256,320);q.strokeStyle='#8d8576';q.lineWidth=5;q.strokeRect(12,12,232,296);q.fillStyle='#4a4438';q.textAlign='center';q.font='600 42px Georgia,serif';q.fillText('PONTE',128,104);q.fillText('LUIZ I',128,164);q.font='500 34px Georgia,serif';q.fillText('1886',128,240);const pt=new THREE.CanvasTexture(cv);pt.colorSpace=THREE.SRGBColorSpace;pt.anisotropy=4;
  const pm=new THREE.MeshStandardMaterial({map:pt,roughness:.8}),pg=new Geo;for(const[k,s]of tw.entries())for(const j of[-1,1]){const f=k?s+4.9+.14:s-4.9-.14,l=j>0?5.75+2.575:-10.9+2.575,y=lo(s)+4.75,d=k?-1:1;pg.quad([f,y,l-.8*d],[f,y,l+.8*d],[f,y+2.1,l+.8*d],[f,y+2.1,l-.8*d],[[0,0],[1,0],[1,1],[0,1]],[k?1:-1,0,0])}
  // ---- meshes
  const add=(g,m,cast=true,rec=true)=>{const q=g.geometry();if(!q)return null;const o=new THREE.Mesh(q,m);o.castShadow=cast;o.receiveShadow=rec;root.add(o);return o};
  for(const k in parts){const p=parts[k],o=add(p.g,mat.iron,true);if(p.n!=='iron')near.push({o,s:p.s,r:p.n==='fine'?150:520})}
  const fr=add(FR,mat.far,false,true);fr.renderOrder=2;add(St,mat.stone);add(D,mat.ironDark,false);add(Pv,mat.pave,false);add(Bd,mat.bed,true);add(Rd,mat.road,true);add(pg,pm,false);const gl=add(Gl,mat.glass,false),wr=add(Wr,mat.wire,false);
  G.scene.add(root);root.updateMatrixWorld(true);
  const tick=()=>{const p=G.camera.position,[s,l]=sl(p.x,p.z),dy=p.y-32;for(const n of near)n.o.visible=Math.hypot(Math.max(0,Math.abs(s-n.s)-CH/2),l,Math.max(0,Math.abs(dy)-32))<n.r;const d=Math.hypot(Math.max(0,-s,s-400),l);wr.visible=d<140;gl.visible=d<700;fr.visible=d<900};
  G.tick.push(tick);
  return{F,up,lo,s0,s1,e0,e1,UH,LH};
}

// ================================================================ the others
/** Runs of bridge pieces of a street: [[first,last]…] vertex numbers. */
const runs=(N,s)=>{const o=[];let a=-1;for(let i=N.off[s];i<N.off[s+1];i++){if(N.lv[i]&1){if(a<0)a=i}else if(a>=0){o.push([a,i-1]);a=-1}}if(a>=0)o.push([a,N.off[s+1]-1]);return o.filter(r=>r[1]>r[0])};
function others(G,mat){
  const W=G.world,N=W.net,by=(re,cls)=>{const o=[];for(let s=0;s<N.count;s++)if(re.test(N.names[N.name[s]]||'')&&(!cls||cls(N.classes[N.cls[s]]))&&runs(N,s).length)o.push(s);return o},car=c=>/motorway|trunk|primary/.test(c);
  /** Write heights f(x,z,old) into a run, for the map line and the strip under the wheels. */
  const lift=(s,a,b,f)=>{for(let i=a;i<=b;i++)N.py[i]=f(N.px[i],N.pz[i],N.py[i],i);for(const d of W.decks)if(d.seg===s)for(let i=N.off[s];i<N.off[s+1]-1;i++)if(Math.abs(d.ax-N.px[i])<.01&&Math.abs(d.az-N.pz[i])<.01){d.ay=N.py[i];d.by=N.py[i+1]}};
  const build=(name,ox,oz,sets)=>{const g=new THREE.Group;g.name=name;for(const[geo,m,cast=true]of sets){const q=geo.geometry();if(!q)continue;const o=new THREE.Mesh(q,m);o.castShadow=cast;o.receiveShadow=true;g.add(o)}g.position.set(ox,0,oz);G.scene.add(g);g.updateMatrixWorld(true);return g};
  /** Road slab with parapets along a run; l0 and l1 are its edges right and left of the line. */
  const slab=(C,T,s,a,b,l0,l1,ox,oz,th=.5)=>{const P=[],Y=[];for(let i=a;i<=b;i++){P.push([N.px[i]-ox,N.pz[i]-oz]);Y.push(N.py[i])}const st=stations(P);
    sweep(C,st,k=>[[l0,Y[k]-.03],[l1,Y[k]-.03],[l1,Y[k]-th],[l0,Y[k]-th]]);for(let k=1;k<st.length;k++){const p=st[k-1],q=st[k],v=(o,l,y)=>[o.x+o.nx*l,y,o.z+o.nz*l];T.quad(v(p,l0,Y[k-1]),v(q,l0,Y[k]),v(q,l1,Y[k]),v(p,l1,Y[k-1]),[[p.d,l0],[q.d,l0],[q.d,l1],[p.d,l1]],[0,1,0])}
    for(const[l,e]of[[l0,1],[l1,-1]]){sweep(C,st,k=>[[l,Y[k]-.1],[l,Y[k]+.85],[l+e*.22,Y[k]+.85],[l+e*.34,Y[k]-.1]]);for(let k=1;k<st.length;k++){const p=st[k-1],q=st[k];W.addWall(p.x+ox+p.nx*(l+e*.3),p.z+oz+p.nz*(l+e*.3),q.x+ox+q.nx*(l+e*.3),q.z+oz+q.nz*(l+e*.3),Math.min(Y[k],Y[k-1])-.3,Math.max(Y[k],Y[k-1])+1)}}};
  const straight=(F,ox,oz,a,b,step)=>{const p=at=>{const[x,z]=F.at(at,0);return[x-ox,z-oz]};return stations([p(a),p(b)],step).map(q=>({...q,s:a+q.d}))};
  const pillar=(C,F,ox,oz,s,l,hs,hl,y0,y1,spread=1)=>{const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[i*hs,j*hl]),f=(k,y,m)=>{const[x,z]=F.at(s+c[k][0]*m,l+c[k][1]*m);return[x-ox,y,z-oz]};for(let k=0;k<4;k++){const j=(k+1)%4,e=c[k][0]+c[j][0],t=c[k][1]+c[j][1],L=k%2?hl*2:hs*2;C.quad(f(k,y0,spread),f(j,y0,spread),f(j,y1,1),f(k,y1,1),[[0,y0],[L,y0],[L,y1],[0,y1]],[F.ux*e-F.uz*t,0,F.uz*e+F.ux*t])}C.quad(f(0,y1,1),f(1,y1,1),f(2,y1,1),f(3,y1,1),null,[0,1,0])};
  const ground=(F,s,l=0)=>W.heightAt(...F.at(s,l));

  { // ---- Ponte Infante D. Henrique, 2003: a very flat, thin arch melting into the deck; 280 m span, 25 m rise
    const F=frame(742.1,306.2,804.7,703),cars=by(/Infante Dom Henrique/,car),walk=by(/Infante Dom Henrique/,c=>!car(c)),ox=773,oz=504,C=new Geo,T=new Geo;
    const mean=poly([[0,69.6],[100,67.2],[200,66],[300,65.4],[401,65.4]]),sr=(x,z)=>F.sl(x,z)[0];const bot={};
    for(const s of cars.concat(walk)){G.skipDeck.add(s);for(const[a,b]of runs(N,s)){const w=walk.includes(s);lift(s,a,b,(x,z,o)=>{const p=sr(x,z);return w?mean(p)+.02:lerp(o,mean(p),smooth(5,75,Math.min(p,F.L-p)))});
        const l=F.sl(N.px[a],N.pz[a])[1],rev=sr(N.px[b],N.pz[b])<sr(N.px[a],N.pz[a])?-1:1;if(!w){const o=Math.sign(l)*rev,x=[-o*(Math.abs(l)-.15),o*7.3];slab(C,T,s,a,b,Math.min(...x),Math.max(...x),ox,oz,.45)}}}
    const st=straight(F,ox,oz,2,399,9),c=200,h=140,arch=s=>39.5+(mean(c)-3.2-39.5)*(1-((s-c)/h)**2);
    sweep(C,st,(k,q)=>{const y=mean(q.s)-1.1;return[[-8.5,y],[8.5,y],[5,y-3.6],[-5,y-3.6]]});
    const as=[];for(let i=0;i<=8;i++)as.push(...straight(F,ox,oz,c-h+i*35-.01,c-h+i*35,1).slice(1));sweep(C,as,(k,q)=>{const y=arch(q.s),w=lerp(5,10,Math.abs(q.s-c)/h);return[[-w,y+.8],[w,y+.8],[w,y-.8],[-w,y-.8]]});
    for(const e of[-140,-105,-70,-35,35,70,105,140])pillar(C,F,ox,oz,c+e,0,.55,4.8,arch(c+e)-(Math.abs(e)===140?9:0),mean(c+e)-4);
    for(const s of[24,376])pillar(C,F,ox,oz,s,0,.7,4.8,ground(F,s)-3,mean(s)-4);for(const s of[c-h-3,c+h+3])pillar(C,F,ox,oz,s,0,5,10.5,ground(F,s)-9,arch(c-h)+2.2);
    build('infante',ox,oz,[[C,mat.white],[T,mat.road]])}

  { // ---- Ponte da Arrábida, 1963: twin box ribs of 270 m, slender paired columns, lift towers at the feet
    const cars=by(/Autoestrada do Norte/,car).filter(s=>{const r=runs(N,s)[0];return N.px[r[0]]<-2300&&N.pz[r[0]]<100&&N.pz[r[0]]>-500}),F=frame(-2511.9,-443,-2421.8,44),ox=-2467,oz=-200,C=new Geo,T=new Geo,walks=[];
    for(let s=0;s<N.count;s++)if(!car(N.classes[N.cls[s]]))for(const[a,b]of runs(N,s)){const p=F.sl(N.px[a],N.pz[a]),q=F.sl(N.px[b],N.pz[b]);if(Math.abs(p[1])<18&&Math.abs(q[1])<18&&Math.abs(q[0]-p[0])>300)walks.push([s,a,b])}
    const Y=[];for(const s of cars){G.skipDeck.add(s);const[a,b]=runs(N,s)[0];for(let i=a;i<=b;i++)Y.push([F.sl(N.px[i],N.pz[i])[0],N.py[i]]);const l=F.sl(N.px[a],N.pz[a])[1],rev=F.sl(N.px[b],N.pz[b])[0]<F.sl(N.px[a],N.pz[a])[0]?-1:1,o=Math.sign(l)*rev,x=[-o*(Math.abs(l)-.15),o*7];slab(C,T,s,a,b,Math.min(...x),Math.max(...x),ox,oz,.5)}
    Y.sort((a,b)=>a[0]-b[0]);const y=poly(Y);for(const[s,a,b]of walks){G.skipDeck.add(s);lift(s,a,b,(x,z)=>y(F.sl(x,z)[0])+.03)}
    const c=250,h=135,cr=y(c)-2.3,arch=s=>9+(cr-9)*(1-Math.abs((s-c)/h)**2.15);
    for(const l of[-7.6,7.6]){sweep(C,straight(F,ox,oz,3,492,30),(k,q)=>{const t=y(q.s)-.45;return[[l-4.6,t],[l+4.6,t],[l+4,t-1.9],[l-4,t-1.9]]});
      sweep(C,straight(F,ox,oz,c-h,c+h,6.75),(k,q)=>{const t=Math.abs(q.s-c)/h,d=lerp(3.1,4.6,t),a=arch(q.s);return[[l-4,a],[l+4,a],[l+4,a-d],[l-4,a-d]]});
      for(let s=22;s<478;s+=19){const on=Math.abs(s-c)<h-2,t=y(s)-2.2,b=on?arch(s)-.3:ground(F,s,l)-2;if(t-b>2.2)for(const e of[-3,3])pillar(C,F,ox,oz,s,l+e,.55,.75,b,t)}}
    const br=(a,b,la,lb,w,d)=>{const f=(s,l)=>{const[x,z]=F.at(s,l);return[x-ox,arch(s)-1.6,z-oz]};C.beam(f(a,la),f(b,lb),w,d)};
    for(let i=1;i<20;i++){const s=c-h+i*13.5,q=s+13.5;if(arch(s)<ground(F,s))continue;br(s,s,-3.7,3.7,.9,2);if(i<19&&Math.abs(s+6.7-c)>20){br(s,q,-3.7,3.7,.7,1.4);br(s,q,3.7,-3.7,.7,1.4)}}
    for(const s of[c-h+5,c+h-5])for(const l of[-17.4,17.4]){const g=ground(F,s,l)-6,t=y(s);pillar(C,F,ox,oz,s,l,2.7,2.7,g,t+5.2);pillar(C,F,ox,oz,s,l,3.1,3.1,t+5.2,t+5.9);const e=Math.sign(l)*14;pillar(C,F,ox,oz,s,e,1.6,1.6,t-1.2,t-.03)}
    build('arrabida',ox,oz,[[C,mat.concrete],[T,mat.road]])}

  { // ---- Ponte do Freixo, 1995: twin box girders, eight spans, the widest 150 m
    const cars=by(/^Ponte do Freixo/,car),ox=2514,oz=411,C=new Geo,T=new Geo,F=frame(2500.5,37,2529,800),piers=[62,130,205,320,470,585,660,722];
    for(const s of cars){G.skipDeck.add(s);for(const[a,b]of runs(N,s)){if(N.pz[a]<0&&N.pz[b]<0){slab(C,T,s,a,b,-7.2,7.2,ox,oz,1);continue}
        const ya=N.py[a],yb=N.py[b],za=N.pz[a],zb=N.pz[b],L=Math.abs(za-zb)<400;if(!L)lift(s,a,b,(x,z)=>{const t=(z-za)/(zb-za);return lerp(ya,yb,t)+5*Math.sin(Math.PI*clamp(t,0,1))});slab(C,T,s,a,b,-7.6,7.6,ox,oz,.5);if(L)continue;
        const y=z=>{const t=(z-za)/(zb-za);return lerp(ya,yb,t)+5*Math.sin(Math.PI*clamp(t,0,1))},st=stations(Array.from({length:b-a+1},(_,i)=>[N.px[a+i]-ox,N.pz[a+i]-oz]),7);
        const dep=s=>{let d=1e9;for(const p of[320,470])d=Math.min(d,Math.abs(s-p));return lerp(7.4,2.9,smooth(0,1,Math.min(1,d/62)))};
        sweep(C,st,(k,q)=>{const Y=y(q.z+oz)-.45,d=dep(F.sl(q.x+ox,q.z+oz)[0]);return[[-5.2,Y],[5.2,Y],[3.6,Y-d],[-3.6,Y-d]]});
        for(const p of piers){const l=F.sl(N.px[(a+b)>>1],N.pz[(a+b)>>1])[1],[x,z]=F.at(p,l);let bl=l;for(const q of st){const e=F.sl(q.x+ox,q.z+oz);if(Math.abs(e[0]-p)<5)bl=e[1]}const g=W.heightAt(x,z),t=y(z)-dep(p)-.2;if(t-g<2)continue;const big=p===320||p===470;pillar(C,F,ox,oz,p,bl,big?1.9:1.1,big?3.4:3,g-2,t);if(g<1)pillar(C,F,ox,oz,p,bl,big?5:3.2,big?6.5:4.8,-6,2.4)}}}
    build('freixo',ox,oz,[[C,mat.concrete],[T,mat.road]])}

  { // ---- Ponte de São João, 1991: one white concrete portal, 125 + 250 + 125 m, two railway tracks
    const R=W.rails;let best=null;for(let s=0;s<R.cls.length;s++)if(R.cls[s]===3){const P=[];for(let i=R.off[s];i<R.off[s+1];i++){const x=R.p[i*2],z=R.p[i*2+1];if(x>780&&x<1660&&z>410&&z<1200&&R.lv[i]&1)P.push([x,z,R.h[i]])}if(P.length>100)(best??=[]).push(P)}
    if(best){const C=new Geo,ox=1310,oz=745,A=best[0],B=best[1]||A,P=[],Y=[];if(A[0][1]>A[A.length-1][1])A.reverse();// the second track lies a steady distance to one side
      const O=[];for(let i=10;i<A.length-10;i+=9){const a=A[i],t=A[i+1],L=Math.hypot(t[0]-a[0],t[1]-a[1])||1;let d=1e9,o=0;for(const b of B){const e=Math.hypot(b[0]-a[0],b[1]-a[1]);if(e<d){d=e;o=(-(t[1]-a[1])*(b[0]-a[0])+(t[0]-a[0])*(b[1]-a[1]))/L}}if(d<12)O.push(o)}O.sort((a,b)=>a-b);const half=(O[O.length>>1]||0)/2;
      const Q=A.filter((q,i)=>i%2===0&&(!i||Math.hypot(q[0]-A[i-1][0],q[1]-A[i-1][1])>.5));for(const q of stations(Q.map(q=>[q[0]-ox,q[1]-oz]))){P.push([q.x+q.nx*half,q.z+q.nz*half]);Y.push(Q[q.t][2])}
      const st=stations(P);let c=0,bd=1e9;for(const q of st){const d=Math.hypot(q.x+ox-1318,q.z+oz-739);if(d<bd){bd=d;c=q.d}}
      const p1=c-125,p2=c+125,dep=d=>{const e=Math.min(Math.abs(d-p1),Math.abs(d-p2));return d>p1-1&&d<p2+1?lerp(14,6.5,Math.sin(Math.min(1,e/125)*Math.PI/2)):lerp(14,4.6,Math.sin(Math.min(1,e/125)*Math.PI/2))};
      const near=st.filter((q,k)=>k%2===0||k===st.length-1),yk=new Map(st.map((q,k)=>[q,Y[k]]));
      sweep(C,near,(k,q)=>{const y=yk.get(q)+.02,d=dep(q.d);return[[-6,y],[6,y],[6,y-.7],[4.2,y-1.6],[lerp(4,3,clamp(d/14,0,1)),y-d],[-lerp(4,3,clamp(d/14,0,1)),y-d],[-4.2,y-1.6],[-6,y-.7]]});
      for(const l of[-5.95,5.75])sweep(C,near,(k,q)=>{const y=yk.get(q);return[[l,y-.1],[l,y+.75],[l+.2,y+.75],[l+.2,y-.1]]});
      const post=(d,hs,hl,sp)=>{let q=st[0],y=0;for(const e of st)if(Math.abs(e.d-d)<Math.abs(q.d-d))q=e;y=yk.get(q);const x=q.x+ox,z=q.z+oz,g=W.heightAt(x,z);if(y-dep(q.d)-g<2)return;const L={at:(s,l)=>[x+q.nz*s+q.nx*l,z-q.nx*s+q.nz*l],ux:q.nz,uz:-q.nx};pillar(C,L,ox,oz,0,0,hs,hl,g-2,y-dep(q.d)+.4,sp);if(g<1)pillar(C,L,ox,oz,0,0,hs+4,hl+4,-6,2.2)};
      post(p1,3.4,3.6,1.5);post(p2,3.4,3.6,1.5);const e=st[st.length-1].d;for(let d=p1-125;d>10;d-=60)post(d,1.3,3,1.15);for(let d=p2+125;d<e-10;d+=60)post(d,1.3,3,1.15);
      build('saojoao',ox,oz,[[C,mat.white]])}}

  { // ---- Ponte Maria Pia, Eiffel & Cie, 1877: a crescent arch on two hinges, 160 m span, single railway track
    const F=frame(1299,543,1003,758),g=new Geo,St=new Geo,y=()=>58,top=s=>y(s)-.4,bot=s=>y(s)-3.9,c=182,h=80,yS=8,lw=s=>yS+36.4*(1-((s-c)/h)**2),hi=s=>yS+46*(1-Math.abs((s-c)/h)**2.25),w=Y=>7.6-(Y-yS)*.118;
    const S=range(20,350,4.4);for(const l of[-1.75,1.75])girder(g,S,top,bot,l,.34,.17,false);
    for(let i=0;i<S.length;i++){const s=S[i],q=S[i+1];g.beam([s,top(s),-2.4],[s,top(s),2.4],.2,.3);g.beam([s,bot(s),-1.75],[s,bot(s),1.75],.15,.2);if(q)g.beam([s,bot(s),i%2?1.75:-1.75],[q,bot(q),i%2?-1.75:1.75],.12,.14)}
    g.beam([18,y()-.12,0],[352,y()-.12,0],4.9,.14);for(const l of[-2.35,2.35]){g.beam([18,y()+1,l],[352,y()+1,l],.07,.07);g.beam([18,y()+.5,l],[352,y()+.5,l],.05,.05);for(const s of S)g.beam([s,y()-.2,l],[s,y()+1,l],.07,.07)}
    const A=range(c-h,c+h,160/26),L=(s,j)=>[s,lw(s),j*w(lw(s))],U=(s,j)=>[s,hi(s),j*w(hi(s))];
    for(let i=0;i<A.length;i++){const s=A[i],q=A[i+1];for(const j of[-1,1]){if(i&&q)g.beam(L(s,j),U(s,j),.28,.32,[1,0,0]);if(q){g.beam(L(s,j),L(q,j),.55,.62);g.beam(U(s,j),U(q,j),.55,.62);g.beam(L(s,j),U(q,j),.16,.26);g.beam(U(s,j),L(q,j),.16,.26)}}
      g.beam(U(s,-1),U(s,1),.24,.3);g.beam(L(s,-1),L(s,1),.24,.3);if(q){g.beam(U(s,-1),U(q,1),.15,.18);g.beam(U(s,1),U(q,-1),.15,.18);g.beam(L(s,-1),L(q,1),.14,.16);g.beam(L(s,1),L(q,-1),.14,.16)}}
    for(const s of[c-48,c-27,c+27,c+48])if(bot(s)-hi(s)>1.2)pylon(g,null,s,hi(s)+.2,1.5,w(hi(s)),bot(s),1,1.75,6,.34,.17);
    for(const s of[c-h-3,c-h-37,c+h+3,c+h+37]){const G0=ground(F,s),t=Math.max(G0,3)+3.5;St.box(s-3.4,G0-6,-6.2,s+3.4,t,6.2,.3);const k=(bot(s)-t)*.075;pylon(g,null,s,t,1+k*.55,1.75+k,bot(s),1,1.75,7,.42,.2)}
    for(const e of[-1,1])St.box(c+e*(h-1)-3,-6,-10,c+e*(h-1)+3,yS+.4,10,.4);
    St.box(-4,ground(F,8)-8,-3.4,20,y()-.3,3.4);St.box(346,ground(F,358)-8,-3.4,372,y()-.3,3.4);
    const o=F.group();o.name='mariapia';for(const[q,m]of[[g,mat.iron],[St,mat.stone]]){const k=new THREE.Mesh(q.geometry(),m);k.castShadow=k.receiveShadow=true;o.add(k)}G.scene.add(o);o.updateMatrixWorld(true)}
}
export async function init(G){const mat=await makeMaterials(G);G.bridges={luiz:luiz(G,mat)};others(G,mat)}
