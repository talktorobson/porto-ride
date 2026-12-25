// A small box of parts for landmarks: shapes that pour into one mesh, and one material that knows stone, plaster, tiles, glass and windows.
import * as THREE from 'three';
import earcut from '../../../lib/earcut.js';
import {NOISE,weather} from '../../materials.js';
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
export const PLASTER=0,GRANITE=1,ROOF=2,PLAIN=10,BOARD=11,RUBBLE=12,LIT=13;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
/** Same ring, always running the same way round, so walls face outwards. */
export const ccw=p=>area(p)>0?p:p.slice().reverse();
export const centre=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1]}return[x/p.length,z/p.length]};
/** Part of a ring on the side n·p<=c. */
export function clip(p,nx,nz,c){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=nx*a[0]+nz*a[1]-c,db=nx*b[0]+nz*b[1]-c;if(da<=0)o.push(a);if(da<0&&db>0||da>0&&db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o}
/** Move a ring inwards (d>0) or outwards. */
export function inset(p,d){p=ccw(p);const n=p.length,o=[];for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const lu=Math.hypot(ux,uz)||1,lv=Math.hypot(vx,vz)||1;ux/=lu;uz/=lu;vx/=lv;vz/=lv;const nx=-uz-vz,nz=ux+vx,q=Math.max(.35,1+ux*vx+uz*vz);o.push([b[0]+nx/q*d,b[1]+nz/q*d])}return o}
export class Kit{
  constructor(ox=0,oy=0,oz=0,L=1){this.o=[ox,oy,oz];this.L=L;this.p=[];this.n=[];this.u=[];this.c=[];this.m=[];this.w=[];this.i=[];this.at();this.set(0xffffff,PLAIN)}
  /** Colour, surface, roughness, metalness of what follows. */
  set(col,lay=PLAIN,rough=.85,metal=0){this.col=lin(col);this.lay=lay;this.rough=rough;this.metal=metal;return this}
  /** Local axes at a world point: x along, y up, z out, turned by yaw. No arguments: world axes. */
  at(x=0,y=0,z=0,yaw=0,s=1){const o=this.o;this.M=[x-o[0],y-o[1],z-o[2],Math.cos(yaw)*s,Math.sin(yaw)*s,s];return this}
  T(p){const M=this.M;return[M[0]+p[0]*M[3]+p[2]*M[4],M[1]+p[1]*M[5],M[2]-p[0]*M[4]+p[2]*M[3]]}
  N(n){const M=this.M,s=M[5];return[(n[0]*M[3]+n[2]*M[4])/s,n[1],(-n[0]*M[4]+n[2]*M[3])/s]}
  _v(p,n,u,v,w){this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u,v);this.c.push(...this.col);this.m.push(this.lay,this.rough,w?w[4]:this.metal);w?this.w.push(w[0],w[1],w[2],w[3]):this.w.push(0,0,0,0);return this.p.length/3-1}
  /** A flat face; uv in metres along the face and up. */
  face(P,uv=null,w=null){P=P.map(p=>this.T(p));let n=[0,0,0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}n=norm(n);
    let t=Math.abs(n[1])>.999?[1,0,0]:norm([n[2],0,-n[0]]),b=cross(n,t);if(b[1]<0)b=[-b[0],-b[1],-b[2]];
    const k=P.map((p,i)=>uv?this._v(p,n,uv[i][0],uv[i][1],w):this._v(p,n,dot(p,t),dot(p,b),w));
    if(k.length===3)this.i.push(...k);else if(k.length===4)this.i.push(k[0],k[1],k[2],k[0],k[2],k[3]);
    else{const f=[];for(const p of P)f.push(dot(p,t),dot(p,b));const tr=earcut(f);for(let i=0;i<tr.length;i+=3){const a=P[tr[i]],q=P[tr[i+1]],c=P[tr[i+2]],s=dot(cross(sub(q,a),sub(c,a)),n)>0;this.i.push(k[tr[i]],k[tr[s?i+1:i+2]],k[tr[s?i+2:i+1]])}}
    return this}
  quad(a,b,c,d,uv,w){return this.face([a,b,c,d],uv,w)}
  /** Box by centre and half sizes. skip: string of faces to leave out: x X y Y z Z. */
  box(cx,cy,cz,hx,hy,hz,skip='y'){const q=(a,b,c)=>[cx+a*hx,cy+b*hy,cz+c*hz];
    if(!skip.includes('Z'))this.quad(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1));if(!skip.includes('z'))this.quad(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1));
    if(!skip.includes('X'))this.quad(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1));if(!skip.includes('x'))this.quad(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1));
    if(!skip.includes('Y'))this.quad(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1));if(!skip.includes('y'))this.quad(q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1));return this}
  /** Turned shape: profile [[r,y],...] from bottom to top around (x,z). A repeated point makes a sharp edge. */
  lathe(x,z,prof,seg=24,{a0=0,a1=Math.PI*2,sx=1,sz=1,win=null}={}){
    const full=Math.abs(a1-a0-Math.PI*2)<1e-6;let v=0;
    for(let j=0;j<prof.length-1;j++){const[r0,y0]=prof[j],[r1,y1]=prof[j+1],l=Math.hypot(r1-r0,y1-y0);if(l<1e-5)continue;
      const slope=k=>{ // smooth across the joint when the bend is gentle
        const A=prof[k-1],B=prof[k],C=prof[k+1];const t=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[(q[1]-p[1])/d,-(q[0]-p[0])/d]};const me=t([r0,y0],[r1,y1]);if(!A||!C)return me;const o=k===j?t(A,B):t(B,C);if(o[0]*me[0]+o[1]*me[1]<.8)return me;const s=[me[0]+o[0],me[1]+o[1]],q=Math.hypot(...s);return[s[0]/q,s[1]/q]};
      const n0=slope(j),n1=slope(j+1),row=[];const R=Math.max(r0,r1)||1;
      for(let i=0;i<=seg;i++){const a=a0+(a1-a0)*i/seg,c=Math.cos(a),s=Math.sin(a),u=(a-a0)*R*(sx+sz)/2;const nn=(m)=>this.N(norm([m[0]*c/sx,m[1],m[0]*s/sz]));
        row.push([this._v(this.T([x+c*r0*sx,y0,z+s*r0*sz]),nn(n0),u,win?0:v,win),this._v(this.T([x+c*r1*sx,y1,z+s*r1*sz]),nn(n1),u,win?y1-y0:v+l,win)])}
      for(let i=0;i<seg;i++){const[a,b]=row[i],[c,d]=row[i+1];if(r1>1e-4)this.i.push(a,b,d);if(r0>1e-4)this.i.push(a,d,c)}v+=l}
    return this}
  /** Round bar from a to b. */
  tube(a,b,r0,r1=r0,seg=6,caps=false){const A=this.T(a),B=this.T(b),s=this.M[5],d=sub(B,A),l=Math.hypot(...d),t=norm(d),e=norm(cross(t,Math.abs(t[1])<.9?[0,1,0]:[1,0,0])),f=cross(t,e),k=[];
    for(let i=0;i<=seg;i++){const q=i/seg*Math.PI*2,n=[0,1,2].map(j=>e[j]*Math.cos(q)+f[j]*Math.sin(q));k.push(this._v([0,1,2].map(j=>A[j]+n[j]*r0*s),n,q*r0,0),this._v([0,1,2].map(j=>B[j]+n[j]*r1*s),n,q*r0,l))}
    for(let i=0;i<seg;i++){const q=i*2;this.i.push(k[q],k[q+3],k[q+1],k[q],k[q+2],k[q+3])}
    if(caps)for(const[C,r,g]of[[A,r0*s,-1],[B,r1*s,1]]){const n=t.map(v=>v*g),c=this._v(C,n,0,0),o=[];for(let i=0;i<=seg;i++){const q=i/seg*Math.PI*2;o.push(this._v([0,1,2].map(j=>C[j]+(e[j]*Math.cos(q)+f[j]*Math.sin(q))*r),n,0,0))}for(let i=0;i<seg;i++)g>0?this.i.push(c,o[i],o[i+1]):this.i.push(c,o[i+1],o[i])}
    return this}
  /** Egg shape, optionally tilted along the direction dir. */
  ball(cx,cy,cz,rx,ry=rx,rz=rx,seg=8,rot=null){const q=rot?new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)):null,v=new THREE.Vector3,k=[],h=Math.max(4,seg*.7|0);
    for(let j=0;j<=h;j++)for(let i=0;i<=seg;i++){const f=Math.PI*(j/h-.5),a=i/seg*Math.PI*2,x=Math.cos(f)*Math.cos(a),y=Math.sin(f),z=Math.cos(f)*Math.sin(a);v.set(x*rx,y*ry,z*rz);if(q)v.applyQuaternion(q);const P=[cx+v.x,cy+v.y,cz+v.z];v.set(x/rx,y/ry,z/rz).normalize();if(q)v.applyQuaternion(q);k.push(this._v(this.T(P),this.N([v.x,v.y,v.z]),a*rx,f*ry))}
    for(let j=0;j<h;j++)for(let i=0;i<seg;i++){const a=k[j*(seg+1)+i],b=k[j*(seg+1)+i+1],c=k[(j+1)*(seg+1)+i],d=k[(j+1)*(seg+1)+i+1];if(j<h-1)this.i.push(a,c,d);if(j)this.i.push(a,d,b)}return this}
  /** Flat lid or floor over a ring [[x,z]]. */
  lid(p,y,down=false){p=ccw(p);const f=typeof y==='function'?y:()=>y,P=p.map(q=>[q[0],f(q[0],q[1]),q[1]]);return this.face(down?P:P.reverse(),P.map(q=>[q[0],q[2]]))}
  /** Walls round a ring; the last argument may bring rows of windows, see wall(). */
  walls(p,y0,y1,o=null){p=ccw(p);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];this.wall(b,a,typeof y0==='function'?Math.min(y0(...a),y0(...b)):y0,y1,o)}return this}
  prism(p,y0,y1,o){this.walls(p,y0,y1,o);return this.lid(p,y1)}
  /** Wall from a to b seen from outside with a on the left. o:{floors,bay,w,h,v (window centre within a storey 0..1),base,top,arch,style,margin,ground:{...}} Windows are painted by the material. style 0 granite frame, 1 modern, 2 white frame, 3 door leaves. */
  wall(a,b,y0,y1,o=null){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)return this;const P=(u,y)=>[a[0]+(b[0]-a[0])*u/L,y,a[1]+(b[1]-a[1])*u/L],Q=(u0,u1,v0,v1,w,uv)=>{if(u1-u0>.01&&v1-v0>.01)this.quad(P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1),uv,w)};
    if(!o||!o.floors){Q(0,L,y0,y1);return this}const base=o.base||0,top=o.top||0,mg=Math.min(o.margin??.4,L*.2),n=Math.floor((L-2*mg)/o.bay+.35),yb=y0+base,yt=y1-top;if(n<1){Q(0,L,y0,y1);return this}
    if(base)Q(0,L,y0,yb);if(top)Q(0,L,yt,y1);Q(0,mg,yb,yt);Q(L-mg,L,yb,yt);const fh=(yt-yb)/o.floors,cw=(L-2*mg)/n;
    for(let j=0;j<o.floors;j++){const g=j===0&&o.ground?{...o,...o.ground}:o,w=Math.min(g.w,cw*.86),h=Math.min(g.h,fh*.94),s=((g.v??.5)-.5)*(fh-h),W=[cw,fh,w,g.arch?-h:h,(g.style||0)+.1+(Math.max(-.45,Math.min(.44,s/fh))+.45)*.9];
      Q(mg,L-mg,yb+j*fh,yb+(j+1)*fh,W,[[0,0],[n*cw,0],[n*cw,fh],[0,fh]])}return this}
  /** Tiled roof of n parallel ridges along direction d over any ring, with gables. Returns the roof height at a point. */
  ridges(p,y,d,n,rise,{wall=null,eave=.35,roofCol=0xffffff,y0=null,win=null}={}){p=ccw(p);const nx=-d[1],nz=d[0];let lo=1e9,hi=-1e9;for(const q of p){const s=q[0]*nx+q[1]*nz;lo=Math.min(lo,s);hi=Math.max(hi,s)}const w=(hi-lo)/n,f=(x,z)=>{const s=Math.min(n-1e-6,Math.max(0,(x*nx+z*nz-lo)/w)),t=s-Math.floor(s);return y+rise*(1-Math.abs(2*t-1))};
    const cuts=[];for(let i=1;i<2*n;i++)cuts.push(lo+w*i/2);
    if(wall){this.set(...wall);for(let i=0;i<p.length;i++){const a=p[(i+1)%p.length],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const g=typeof y0==='function'?y0:()=>y0,sa=a[0]*nx+a[1]*nz,sb=b[0]*nx+b[1]*nz,ts=[0,1];for(const c of cuts){const t=(c-sa)/(sb-sa);if(t>.001&&t<.999)ts.push(t)}ts.sort((u,v)=>u-v);const m=Math.min(g(...a),g(...b)),body=win&&L>4&&y-m>2.5;this.wall(a,b,m,y,body?win:null);
        const P=t=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return[x,f(x,z)-.02,z]};const T=ts.map(P);if(T.some(q=>q[1]>y+.05)){const B=[[a[0],y,a[1]],[b[0],y,b[1]]],l=[...B,...T.reverse()].filter((q,i,A)=>{const o=A[(i+A.length-1)%A.length];return Math.hypot(q[0]-o[0],q[1]-o[1],q[2]-o[2])>.03});if(l.length>2)this.face(l,l.map(q=>[Math.hypot(q[0]-a[0],q[2]-a[1]),q[1]]))}}}
    this.set(roofCol,ROOF,.9);const e=eave?inset(p,-eave):p;
    for(let i=0;i<2*n;i++){let s=e;if(i>0)s=clip(s,-nx,-nz,-(lo+w*i/2));if(i<2*n-1)s=clip(s,nx,nz,lo+w*(i+1)/2);if(s.length<3)continue;const up=i%2===0,base=lo+w*(i+(up?0:1))/2,g=(x,z)=>y+rise*Math.abs(x*nx+z*nz-base)/(w/2)*(Math.sign((x*nx+z*nz-base)*(up?1:-1))||1),A=s.slice().reverse().map(q=>[q[0],g(...q)+.06,q[1]]),k=Math.hypot(1,rise/(w/2));
      this.face(A,A.map(q=>[q[0]*d[0]+q[2]*d[1],-Math.abs(q[0]*nx+q[2]*nz-base)*k*-1]))}
    if(this.L){this.set(0xc06a48,PLAIN,.9);for(let i=0;i<n;i++){const s=lo+w*(i+.5),t=[];for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length],da=a[0]*nx+a[1]*nz-s,db=b[0]*nx+b[1]*nz-s;if(da*db<0){const q=da/(da-db);t.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q])}}t.sort((a,b)=>(a[0]-b[0])*d[0]+(a[1]-b[1])*d[1]);for(let j=0;j+1<t.length;j+=2)this.tube([t[j][0],y+rise+.05,t[j][1]],[t[j+1][0],y+rise+.05,t[j+1][1]],.16,.16,5)}}
    return f}
  /** Four sided roof over a rectangle in the local frame (centre, half sizes); short ends slope too. */
  hip(cx,y,cz,hx,hz,rise,ov=.5){hx+=ov;hz+=ov;const long=hx>=hz,h=Math.min(hx,hz),r=Math.max(hx,hz)-h,A=[cx-hx,y,cz+hz],B=[cx+hx,y,cz+hz],C=[cx+hx,y,cz-hz],D=[cx-hx,y,cz-hz];
    if(long){const E=[cx-r,y+rise,cz],F=[cx+r,y+rise,cz];r>.05?this.quad(A,B,F,E).face([B,C,F]).quad(C,D,E,F).face([D,A,E]):this.face([A,B,E]).face([B,C,E]).face([C,D,E]).face([D,A,E])}
    else{const E=[cx,y+rise,cz+r],F=[cx,y+rise,cz-r];this.face([A,B,E]).quad(B,C,F,E).face([C,D,F]).quad(D,A,E,F)}return this}
  /** Skin through closed rings of world points [[x,y,z]..], each ring as long as the first. */
  skin(R,smooth=true){let v=0;const n=R[0].length;for(let j=0;j+1<R.length;j++){const A=R[j],B=R[j+1];for(let i=0;i<n;i++){const q=(i+1)%n;this.quad(A[q],A[i],B[i],B[q])}}
    if(smooth){} return this}
  /** Band sticking out round a ring: cornices, plinths, string courses. */
  band(p,y0,y1,out){const q=inset(p,-out),n=ccw(p);this.walls(q,y0,y1);for(let i=0;i<n.length;i++){const j=(i+1)%n.length;this.quad([n[i][0],y1,n[i][1]],[n[j][0],y1,n[j][1]],[q[j][0],y1,q[j][1]],[q[i][0],y1,q[i][1]]);this.quad([q[i][0],y0,q[i][1]],[q[j][0],y0,q[j][1]],[n[j][0],y0,n[j][1]],[n[i][0],y0,n[i][1]])}return this}
  /** Standing letters in the local frame, thickness d, centred on x=0, feet at y=0. */
  text(s,h,d=.35,bold=.17){const T=h*bold;let X=0;const out=[];for(const ch of s){if(ch===' '){X+=.45*h;continue}const g=GLYPH[ch];if(!g)continue;out.push([g,X]);X+=(g.w+.24)*h}X-=.24*h;const tot=X,x0=-X/2;
    for(const[g,gx]of out)for(const l of g.l)for(let i=0;i+1<l.length;i++){const a=[x0+gx+l[i][0]*(h-T)*1+T/2*0+0,l[i][1]*(h-T)+T/2],b=[x0+gx+l[i+1][0]*(h-T),l[i+1][1]*(h-T)+T/2];let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const e=T*.42,nx=-dy*T/2,ny=dx*T/2,q=[[a[0]-dx*e+nx,a[1]-dy*e+ny],[a[0]-dx*e-nx,a[1]-dy*e-ny],[b[0]+dx*e-nx,b[1]+dy*e-ny],[b[0]+dx*e+nx,b[1]+dy*e+ny]];
        this.face(q.map(v=>[v[0],v[1],d/2]));if(this.L){this.face(q.map(v=>[v[0],v[1],-d/2]).reverse());for(let k=0;k<4;k++){const u=q[k],v=q[(k+1)%4];this.quad([u[0],u[1],-d/2],[v[0],v[1],-d/2],[v[0],v[1],d/2],[u[0],u[1],d/2])}}}return tot}
  /** Figure of a person in bronze or stone, height h, one arm up if raise. */
  figure(x,y,z,h=1.8,yaw=0,raise=0){const M=this.M;const s=h/1.8;const o=this.T([x,y,z]),q=yaw+Math.atan2(M[4],M[3]),k=s*M[5];this.M=[...o,Math.cos(q)*k,Math.sin(q)*k,k];this.tube([-.12,0,.05],[-.1,.85,0],.09,.12,6);this.tube([.14,0,-.08],[.1,.85,0],.09,.12,6);this.tube([0,.75,0],[0,1.45,0],.2,.24,7);this.ball(0,1.68,0,.13,.16,.14,7);this.tube([-.26,1.42,0],[-.36,1,.15],.08,.06,5);raise?this.tube([.26,1.42,0],[.42,2,.1],.08,.05,5):this.tube([.26,1.42,0],[.34,1,.2],.08,.06,5);this.M=M;return this}
  get tris(){return this.i.length/3}
  geometry(){if(!this.i.length)return null;const g=new THREE.BufferGeometry(),A=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);g.setAttribute('position',A(this.p,3));g.setAttribute('normal',A(this.n,3));g.setAttribute('uv',A(this.u,2));g.setAttribute('color',A(this.c,3));g.setAttribute('mt',A(this.m,3));g.setAttribute('wn',A(this.w,4));g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();return g}
}
// Letters as strokes on a unit square, x scaled by width w
const arc=(cx,cy,rx,ry,a,b,n=7)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[cx+rx*Math.cos(t),cy+ry*Math.sin(t)]});
const O=arc(.33,.5,.33,.5,90,450,14),G_=(w,...l)=>({w,l});
const GLYPH={A:G_(.7,[[0,0],[.35,1],[.7,0]],[[.13,.35],[.57,.35]]),B:G_(.56,[[0,0],[0,1],[.3,1],...arc(.3,.76,.24,.24,80,-90,5),[0,.52]],[[.3,.52],...arc(.3,.26,.28,.26,80,-90,5),[0,0]]),C:G_(.64,arc(.35,.5,.35,.5,48,312,10)),D:G_(.62,[[0,0],[0,1],[.25,1],...arc(.25,.5,.37,.5,80,-80,8),[.25,0],[0,0]]),E:G_(.5,[[.5,1],[0,1],[0,0],[.5,0]],[[0,.52],[.42,.52]]),F:G_(.5,[[.5,1],[0,1],[0,0]],[[0,.52],[.42,.52]]),
  G:G_(.68,[...arc(.35,.5,.35,.5,48,340,11),[.68,.42],[.4,.42]]),H:G_(.6,[[0,0],[0,1]],[[.6,0],[.6,1]],[[0,.52],[.6,.52]]),I:G_(.02,[[0,0],[0,1]]),J:G_(.42,[[.42,1],...arc(.2,.24,.22,.24,0,-170,6)]),L:G_(.48,[[0,1],[0,0],[.48,0]]),M:G_(.76,[[0,0],[0,1],[.38,.3],[.76,1],[.76,0]]),N:G_(.62,[[0,0],[0,1],[.62,0],[.62,1]]),O:G_(.66,O),P:G_(.54,[[0,0],[0,1],[.28,1],...arc(.28,.72,.26,.28,80,-90,6),[0,.44]]),Q:G_(.68,O,[[.42,.2],[.68,-.04]]),
  R:G_(.56,[[0,0],[0,1],[.28,1],...arc(.28,.74,.26,.26,80,-90,6),[0,.48]],[[.28,.48],[.56,0]]),S:G_(.54,[...arc(.28,.74,.25,.26,35,270,8),...arc(.27,.25,.27,.25,85,-150,8)]),T:G_(.6,[[0,1],[.6,1]],[[.3,1],[.3,0]]),U:G_(.6,[[0,1],[0,.3],...arc(.3,.3,.3,.3,190,350,7),[.6,.3],[.6,1]]),V:G_(.68,[[0,1],[.34,0],[.68,1]]),X:G_(.62,[[0,0],[.62,1]],[[0,1],[.62,0]]),Z:G_(.58,[[0,1],[.58,1],[0,0],[.58,0]])};
GLYPH['Ê']=G_(.5,...GLYPH.E.l,[[.1,1.16],[.25,1.3],[.4,1.16]]);GLYPH['É']=G_(.5,...GLYPH.E.l,[[.2,1.15],[.36,1.32]]);GLYPH['Ã']=G_(.7,...GLYPH.A.l,[[.15,1.16],[.27,1.24],[.42,1.17],[.55,1.25]]);GLYPH['Á']=G_(.7,...GLYPH.A.l,[[.27,1.15],[.43,1.32]]);GLYPH['Ó']=G_(.66,...GLYPH.O.l,[[.27,1.15],[.43,1.32]]);
/** The convex solid round a cloud of points: flat faces as rings, seen from outside. */
export function hull(P){const F=[],n=P.length,seen=new Set;let c=[0,0,0];for(const p of P)c=c.map((v,i)=>v+p[i]/n);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){let m=norm(cross(sub(P[j],P[i]),sub(P[k],P[i])));if(!isFinite(m[0])||Math.hypot(...m)<.5)continue;let d=dot(m,P[i]);if(dot(m,c)>d){m=m.map(v=>-v);d=-d}
    const on=[];let ok=true;for(let q=0;q<n;q++){const s=dot(m,P[q])-d;if(s>.03){ok=false;break}if(s>-.03)on.push(q)}if(!ok)continue;const key=on.join();if(seen.has(key))continue;seen.add(key);
    const o=[0,1,2].map(a=>on.reduce((s,q)=>s+P[q][a],0)/on.length),e=norm(sub(P[on[0]],o)),f=cross(m,e);F.push({n:m,o,ring:on.map(q=>({q,a:Math.atan2(dot(sub(P[q],o),f),dot(sub(P[q],o),e))})).sort((a,b)=>a.a-b.a).map(v=>P[v.q])})}return F}
export function kitMaterial(G){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,metalness:1});const uni={wC:{value:G.tex.wC},wN:{value:G.tex.wN}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 color;attribute vec3 mt;attribute vec4 wn;varying vec3 vCol;varying vec3 vMt;varying vec4 vWn;varying vec2 vQ;varying vec3 vW;varying vec3 vNw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=color;vMt=mt;vWn=wn;vQ=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vNw=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray wC,wN;varying vec3 vCol;varying vec3 vMt;varying vec4 vWn;varying vec2 vQ;varying vec3 vW;varying vec3 vNw;
${NOISE}
float bx(vec2 p,vec2 b,vec2 f){vec2 d=clamp((b-abs(p))/f+.5,0.,1.);return d.x*d.y;}
float gR,gM;vec3 gN;`)
    .replace('#include <map_fragment>',`{ float lay=floor(vMt.x+.5);vec3 N=normalize(vNw);if(!gl_FrontFacing)N=-N;vec2 q=vQ;vec3 c=vCol;gR=vMt.y;gM=vWn.x>0.?0.:vMt.z;vec3 nn=vec3(0.,0.,1.);
  vec2 fw=max(fwidth(q),1e-4);float px=max(fw.x,fw.y);float big=vnoise(vW.xz*.33+vW.y*.41)*.6+vnoise(vec2(vW.x+vW.z,vW.y)*1.9)*.4;
  if(lay<9.){float tile=lay==2.?2.6:lay>=3.?1.12:lay==1.?3.6:4.;vec2 t=q/tile;vec3 a=texture(wC,vec3(t,lay)).rgb,b=texture(wN,vec3(t,lay)).rgb;nn.xy=b.xy*2.-1.;gR=clamp(gR*mix(.75,1.15,b.z),.05,1.);
    if(lay==0.)a*=1.62;else if(lay==1.)a=mix(a,vec3(dot(a,vec3(.33))),.45)*2.95;else if(lay==2.)a=mix(a,dot(a,vec3(.5,.4,.1))*vec3(1.55,1.02,.72),.5)*1.05;c*=a;nn.xy*=1.-smoothstep(60.,400.,length(vViewPosition));c*=lay==2.?.72+.5*big:.84+.26*big;}
  else if(lay==11.){vec2 g=abs(fract(q/vec2(2.4,1.2))-.5);float jt=smoothstep(.5-.02-px*.4,.5,max(g.x*1.,g.y));c*=(.93+.1*big)*(1.-.22*jt*(1.-smoothstep(.1,.5,px)));c*=.97+.05*h21(floor(q/vec2(2.4,1.2)));}
  else if(lay==12.){float a=vnoise(q*.9)*.5+vnoise(q*2.7)*.3+vnoise(q*7.)*.2;c*=.55+.85*a;gR=.95;}
  else c*=.92+.12*big;
  if(vWn.x>0.){ // windows laid out in cells
    float cw=vWn.x,fh=vWn.y,w=vWn.z,h=abs(vWn.w),st=floor(vMt.z),off=((vMt.z-st-.1)/.9-.45)*fh;float i=floor(q.x/cw);vec2 p=vec2(q.x-(i+.5)*cw,q.y-fh*.5-off);bool arch=vWn.w<0.;
    float rnd=h21(vec2(i,floor(vW.y/fh))+floor(vCol.xy*50.));float fr=st==1.?.07:.19;
    float inn,out_;vec2 hb=vec2(w,h)*.5;
    if(arch){float r=w*.5;vec2 o=vec2(p.x,p.y-(hb.y-r));float dI=o.y>0.?r-length(o):min(r-abs(p.x),p.y+hb.y);float dO=o.y>0.?r+fr-length(o):r+fr-abs(p.x);inn=clamp(dI/px+.5,0.,1.);out_=clamp(dO/px+.5,0.,1.)*clamp((p.y+hb.y)/px+.5,0.,1.);}
    else{inn=bx(p,hb,fw);out_=bx(p,hb+fr,fw);}
    vec3 stone=texture(wC,vec3(q/3.6,1.)).rgb*1.15;vec3 frame=st==1.?vec3(.55):st==2.?vec3(.8,.78,.72):stone;c=mix(c,frame,out_);gR=mix(gR,.75,out_);nn.xy*=1.-out_*.7;
    float shade=mix(.4,1.,smoothstep(0.,.35,hb.y-p.y))*mix(.65,1.,smoothstep(0.,.14,hb.x-abs(p.x)));
    vec3 glass=mix(vec3(.02,.026,.032),vec3(.3,.29,.26)*(.4+.6*rnd),step(.62,rnd)*.8);vec3 paint=st==1.?vec3(.1):st==3.?vec3(.045,.075,.06):vec3(.74,.73,.69);
    float nxp=max(2.,floor(w/.62+.5)),nyp=max(2.,floor(h/.75+.5));vec2 g=(p+hb)/vec2(w,h)*vec2(nxp,nyp);vec2 e=min(fract(g),1.-fract(g))*vec2(w,h)/vec2(nxp,nyp);float bw=.035;
    float bar=max(1.-smoothstep(bw-fw.x*.5,bw+fw.x,e.x),1.-smoothstep(bw-fw.y*.5,bw+fw.y,e.y));bar*=1.-smoothstep(.12,.5,px)*.6;
    vec3 win=st==3.?paint*(.8+.4*step(.08,e.x)):mix(glass,paint,bar*(st==1.?.8:1.));c=mix(c,win*shade,inn);gR=mix(gR,st==3.?.55:mix(.06,.5,bar),inn);nn.xy*=1.-inn;}
  // soot and rain
  diffuseColor.rgb=c;
  vec3 T=dFdx(vW)*dFdy(q.y)-dFdy(vW)*dFdx(q.y);T-=N*dot(N,T);float tl=length(T);T=tl>1e-9?T/tl:vec3(1.,0.,0.);vec3 B=dFdy(vW)*dFdx(q.x)-dFdx(vW)*dFdy(q.x);B-=N*dot(N,B);float bl=length(B);B=bl>1e-9?B/bl:vec3(0.,1.,0.);
  float hd=sign(dFdx(q.x)*dFdy(q.y)-dFdy(q.x)*dFdx(q.y));gN=normalize(N+(T*nn.x+B*nn.y)*hd*.9); }`)
    .replace('#include <emissivemap_fragment>','if(vMt.x>12.5)totalEmissiveRadiance+=vCol*.42;').replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};
  return weather(m)}
/** Landmarks: a light version always there, the full one built bit by bit when the rider comes near. build(kit) may be a generator. */
export class Marks{
  constructor(G,mat){this.G=G;this.mat=mat;this.list=[];this.job=null}
  add(o){const y=o.y??0,mk=L=>{const k=new Kit(o.x,y,o.z,L);return k};o.make=(L)=>{const k=mk(L),r=o.build(k,L);return{k,r}};o.mesh=k=>{const g=k.geometry();if(!g)return null;const m=new THREE.Mesh(g,this.mat);m.position.set(o.x,y,o.z);m.matrixAutoUpdate=false;m.updateMatrix();m.receiveShadow=true;m.castShadow=k.L>0;this.G.scene.add(m);return m};
    const {k,r}=o.make(0);if(r?.next)while(!r.next().done);o.far=o.mesh(k);o.vis=o.vis||9e9;this.list.push(o);return o}
  update(ms){const G=this.G,p=G.focus||G.camera.position,t0=performance.now();let best=null,bd=1;
    for(const o of this.list){const d=Math.max(0,Math.hypot(o.x-p.x,o.z-p.z)-(o.r||0)),q=d/(o.near||260);if(o.far)o.far.visible=!o.full&&d<o.vis;if(o.full&&q>1.35){G.scene.remove(o.full);o.full.geometry.dispose();o.full=null}if(!o.full&&q<bd){bd=q;best=o}}
    if(!this.job&&best){const o=best,{k,r}=o.make(1);this.job={o,k,r}}
    while(this.job){const j=this.job;if(j.r?.next&&!j.r.next().done){if(performance.now()-t0>ms)return;continue}j.o.full=j.o.mesh(j.k);if(j.o.far)j.o.far.visible=false;this.job=null;break}}
}

/** Smallest rectangle round a ring: centre, half sizes (hx the long one), yaw. */
export function rect(p){let best=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<2)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p){const u=q[0]*ux+q[1]*uz,v=-q[0]*uz+q[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A){const u=(u0+u1)/2,v=(v0+v1)/2;best={A,cx:u*ux-v*uz,cz:u*uz+v*ux,hx:(u1-u0)/2,hz:(v1-v0)/2,yaw:Math.atan2(-uz,ux)}}}if(best.hz>best.hx)best={...best,hx:best.hz,hz:best.hx,yaw:best.yaw+Math.PI/2};return best}
