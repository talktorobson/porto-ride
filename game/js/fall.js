// Bodies that fall: eighteen points held together by sticks, laid over the bones of js/mods/people.js. Pure sums, nothing to draw or load.
// Bones: 0 hips, 1 to 3 back, 4 neck, 5 head, 6 to 9 shoulder to hand, 10 to 13 thigh to toe, 14 to 17 and 18 to 21 the same on the other side.
import * as THREE from 'three';
const J=[0,3,5,7,8,9,15,16,17,10,11,12,13,18,19,20,21],AT=new Array(22).fill(-1);J.forEach((b,i)=>AT[b]=i);const TOP=J.length,N=TOP+1;
// how thick the body is round each point
const R=[.11,.12,.10,.075,.045,.04,.075,.045,.04,.09,.06,.05,.03,.09,.06,.05,.03,.07];
const a=AT,HARD=[[0,10],[0,18],[10,18],[0,3],[3,7],[3,15],[7,15],[3,10],[3,18],[7,10],[15,18],[7,18],[15,10],[3,5],[7,8],[8,9],[15,16],[16,17],[10,11],[11,12],[12,13],[18,19],[19,20],[20,21]].map(([x,y])=>[a[x],a[y],1]).concat([[a[5],TOP,1],[a[7],a[5],.3],[a[15],a[5],.3],[a[3],TOP,.12],[a[11],a[13],.25],[a[19],a[21],.25]]);
// never nearer than this share of the length at the start of the limb, or metres: elbows, knees, knees apart, chin off the chest
const APART=[[a[7],a[9],.24],[a[15],a[17],.24],[a[10],a[12],.36],[a[18],a[20],.36],[a[11],a[19],.15],[a[12],a[20],.13],[a[8],a[0],.24],[a[16],a[0],.24],[a[9],a[0],.18],[a[17],a[0],.18],[TOP,a[7],.19],[TOP,a[15],.19],[a[11],a[3],.56],[a[19],a[3],.56],[a[9],a[3],.18],[a[17],a[3],.18]];
// never further: no splits
const CLOSE=[[a[11],a[19],.52],[a[12],a[20],.72]];
const X=new THREE.Vector3,Y=new THREE.Vector3,Z=new THREE.Vector3,V=new THREE.Vector3,U=new THREE.Vector3,M=new THREE.Matrix4,q0=new THREE.Quaternion,q1=new THREE.Quaternion,qp=new THREE.Quaternion,qc=new THREE.Quaternion,qs=new THREE.Quaternion,qh=new THREE.Quaternion;
export class Rag{
  /** wp, wq: joints and turns of the bones just now, seen from (x,y,z), s: size of the person. v(height,point)→[x,y,z] metres a second given to a point. */
  constructor(wp,wq,x,y,z,s,v){this.p=new Float64Array(N*3);this.o=new Float64Array(N*3);this.g=new Float64Array(N);this.s=s;this.q0=wq.slice();this.t=0;this.quiet=0;this.thud=0;this.acc=0;
    const p=this.p;J.forEach((b,i)=>{p[i*3]=x+wp[b*3]*s;p[i*3+1]=y+wp[b*3+1]*s;p[i*3+2]=z+wp[b*3+2]*s});qh.fromArray(wq,20);V.set(0,.19*s,0).applyQuaternion(qh);for(let c=0;c<3;c++)p[TOP*3+c]=p[AT[5]*3+c]+V.getComponent(c);
    const len=(i,j)=>Math.hypot(p[i*3]-p[j*3],p[i*3+1]-p[j*3+1],p[i*3+2]-p[j*3+2]);this.st=HARD.map(([i,j,k])=>[i,j,k,len(i,j)]);
    this.H=1/90;for(let i=0;i<N;i++){const u=v(p[i*3+1]-y,i);for(let c=0;c<3;c++)this.o[i*3+c]=p[i*3+c]-u[c]*this.H}
    this.b0=this.basis(new THREE.Quaternion,10,18);this.b1=this.basis(new THREE.Quaternion,7,15);this.d0={};for(const[b,i,j]of LIMB)this.d0[b]=new THREE.Vector3(p[j*3]-p[i*3],p[j*3+1]-p[i*3+1],p[j*3+2]-p[i*3+2]).normalize()}
  at(b,o){const i=AT[b]*3;return o.set(this.p[i],this.p[i+1],this.p[i+2])}
  /** How the hips or the shoulders are turned. */
  basis(q,l,r){this.at(r,X).sub(this.at(l,V)).normalize();this.at(3,Y).sub(this.at(0,V));Y.addScaledVector(X,-Y.dot(X)).normalize();Z.crossVectors(X,Y);return q.setFromRotationMatrix(M.makeBasis(X,Y,Z))}
  /** ground(x,z,y)→height, solid(x,y,z,r)→{x,z,hit} */
  step(dt,ground,solid){const p=this.p,o=this.o,h=this.H,g=this.g;this.t+=dt;this.acc=Math.min(this.acc+dt,.07);let n=0;while(this.acc>=h){this.acc-=h;n++}if(!n)return;
    for(let i=0;i<N;i++)g[i]=ground(p[i*3],p[i*3+2],p[i*3+1])+R[i];
    let fast=0;for(let k=0;k<n;k++){
      for(let i=0;i<N;i++){const e=i*3,on=p[e+1]<g[i]+.012,f=on?.86:.999;for(let c=0;c<3;c++){const w=p[e+c],v=(w-o[e+c])*(c===1?.999:f);o[e+c]=w;p[e+c]=w+v}p[e+1]-=9.81*h*h}
      for(let r=0;r<7;r++){
        for(const[i,j,w,l]of this.st){const A=i*3,B=j*3,x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,f=(d-l)/d*.5*w;p[A]+=x*f;p[A+1]+=y*f;p[A+2]+=z*f;p[B]-=x*f;p[B+1]-=y*f;p[B+2]-=z*f}
        for(const[i,j,m]of APART){const l=m*this.s,A=i*3,B=j*3,x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],d2=x*x+y*y+z*z;if(d2<l*l){const d=Math.sqrt(d2)||1e-6,f=(d-l)/d*.35;p[A]+=x*f;p[A+1]+=y*f;p[A+2]+=z*f;p[B]-=x*f;p[B+1]-=y*f;p[B+2]-=z*f}}
        for(const[i,j,m]of CLOSE){const l=m*this.s,A=i*3,B=j*3,x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],d=Math.sqrt(x*x+y*y+z*z);if(d>l){const f=(d-l)/d*.3;p[A]+=x*f;p[A+1]+=y*f;p[A+2]+=z*f;p[B]-=x*f;p[B+1]-=y*f;p[B+2]-=z*f}}
        if(r%3===0)this.knees();
        for(let i=0;i<N;i++){const e=i*3+1;if(p[e]<g[i])p[e]=g[i]}}
      // the first hard touch of the ground is heard
      this.down=Math.max((this.down||0)*.985,(o[1]-p[1])/h);if(!this.thud&&p[1]<g[0]+.03&&this.t>.12)this.thud=Math.max(1.5,this.down)}
    for(let i=0;i<N;i++){if(!(i<3||i===TOP||i===11||i===15))continue;const e=i*3,c=solid(p[e],p[e+1],p[e+2],R[i]+.03);if(c&&c.hit){p[e]=c.x;p[e+2]=c.z;o[e]=lerp(o[e],p[e],.7);o[e+2]=lerp(o[e+2],p[e+2],.7)}}
    for(let i=0;i<N*3;i++)fast=Math.max(fast,Math.abs(p[i]-o[i])/h);this.quiet=fast<.45?this.quiet+dt:0}
  /** Knees and hips only bend the way they do. */
  knees(){const p=this.p;this.basis(q1,10,18);Z.negate();   // forward of the body
    const flip=this.front??(this.front=1);for(const[h,k,f]of[[10,11,12],[18,19,20]]){const H=AT[h]*3,K=AT[k]*3,F=AT[f]*3,c=flip*((p[K]-(p[H]+p[F])/2)*Z.x+(p[K+1]-(p[H+1]+p[F+1])/2)*Z.y+(p[K+2]-(p[H+2]+p[F+2])/2)*Z.z);if(c<0){const m=-c*.4*flip;p[K]+=Z.x*m;p[K+1]+=Z.y*m;p[K+2]+=Z.z*m;p[F]-=Z.x*m*.6;p[F+1]-=Z.y*m*.6;p[F+2]-=Z.z*m*.6}}}
  /** Turns of all bones from the points. */
  turns(wq){const put=(b,d)=>{qp.fromArray(this.q0,b*4).premultiply(d).toArray(wq,b*4)};
    const P=this.basis(q0,10,18);qs.copy(this.b0).invert();P.multiply(qs);const C=this.basis(q1,7,15);qs.copy(this.b1).invert();C.multiply(qs);
    put(0,P);put(1,qc.copy(P).slerp(C,.35));put(2,qc.copy(P).slerp(C,.7));put(3,C);put(4,C);put(6,C);put(14,C);
    const D={};for(const[b,i,j,from,also]of LIMB){const par=from===0?P:from===3?C:D[from],d=D[b]=TMP[b];U.copy(this.d0[b]).applyQuaternion(par);const p=this.p;V.set(p[j*3]-p[i*3],p[j*3+1]-p[i*3+1],p[j*3+2]-p[i*3+2]).normalize();d.setFromUnitVectors(U,V).multiply(par);put(b,d);if(also!==undefined)put(also,d)}}
  /** On the back (1) or face down (−1), and which way the legs point. */
  lying(){this.basis(q1,10,18);const up=-Z.y;this.at(0,X);this.at(3,Y);return{back:up>0,x:X.x-Y.x,z:X.z-Y.z}}
}
const lerp=(a,b,t)=>a+(b-a)*t;
const LIMB=[[5,AT[5],TOP,3],[7,AT[7],AT[8],3],[8,AT[8],AT[9],7,9],[15,AT[15],AT[16],3],[16,AT[16],AT[17],15,17],[10,AT[10],AT[11],0],[11,AT[11],AT[12],10],[12,AT[12],AT[13],11,13],[18,AT[18],AT[19],0],[19,AT[19],AT[20],18],[20,AT[20],AT[21],19,21]],TMP={};for(const[b]of LIMB)TMP[b]=new THREE.Quaternion;
