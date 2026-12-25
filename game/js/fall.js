// Bodies that fall: eleven stiff parts with weight, held together by joints that turn only as far as those of a living person (LIMIT). Pure sums, nothing to draw or load.
// Every small step the parts move freely, then joints, limits and the ground put them right, and the speed is read off from where they ended up (extended position based dynamics).
// Bones as in js/mods/people.js: 0 hips, 1 to 3 back, 4 neck, 5 head, 6 to 9 shoulder to hand, 10 to 13 thigh to toe, 14 to 17 and 18 to 21 the same on the other side.
import * as THREE from 'three';
const PAR=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20];
/** Radians a joint can turn, from standing straight. Bent forward is plus for back, neck, hip and shoulder; out is away from the middle. */
export const LIMIT={back:{fwd:[-.35,.8],side:.4,twist:.5},neck:{fwd:[-.6,.65],side:.5,twist:.8},hip:{fwd:[-.25,1.9],out:[-.25,.65],twist:.45},knee:[.03,2.3],foot:[-.3,.65],shoulder:{fwd:[-.7,2.6],out:[-.45,1.55],twist:1.3},elbow:[.05,2.35]};
/** A hip bent this far takes the knee with it: nobody lies with a straight leg along the chest. */
export const HAM=hip=>Math.max(LIMIT.knee[0],(hip-1.25)*1.3);
// what somebody does with arms and legs on the way down: hands out in front, knees a little bent, chin in
const AIR={leg:[.5,.12,.7],arm:[1,.3,.9],back:.2,neck:.25};
// and once down: legs sink to the ground almost straight, arms rest beside the body. On the back, face down
const REST=[{leg:[.12,.16,.25],arm:[.15,.5,.6],back:.08,neck:.05},{leg:[.05,.2,.2],arm:[.6,.75,1.2],back:.05,neck:-.1}];
const V3=()=>new THREE.Vector3,Q4=()=>new THREE.Quaternion,DOWN=new THREE.Vector3(0,-1,0),AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),E=new THREE.Euler;
const U=V3(),V=V3(),W=V3(),F=V3(),A1=V3(),A2=V3(),B1=V3(),B2=V3(),I=Q4(),q0=Q4(),q1=Q4(),q2=Q4(),q3=Q4(),q4=Q4(),r0=Q4();
const clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=2*Math.PI,turnOf=(s,c)=>{let a=2*Math.atan2(s,c);return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a};
/** A stiff part: kg, from and to: ends in the body as modelled, the bones it carries, and balls that touch the ground (x,y,z,r). */
class Part{
  constructor(kg,a,b,fat,bones,balls){this.a=a;this.b=b;this.bones=bones;this.c=a.clone().lerp(b,.5);const l=a.distanceTo(b);this.ax=b.clone().sub(a).normalize();this.m=1/kg;const It=kg*(l*l/12+fat*fat/2),Ia=Math.max(kg*fat*fat*.5,It*.3);this.it=1/It;this.ia=1/Ia;
    this.balls=balls.map(([x,y,z,r])=>({l:V3().set(x,y,z).sub(this.c),r,g:0,d:V3(),n:0}));this.x=V3();this.o=V3();this.v=V3();this.w=V3();this.q=Q4();this.qo=Q4();this.wax=V3();this.r=V3()}
  /** What a push does to the turning: the inverse of the inertia times u. */
  inv(u,out){const k=this.wax.dot(u)*(this.ia-this.it);return out.copy(u).multiplyScalar(this.it).addScaledVector(this.wax,k)}
  /** Where a point of the modelled body is now, from the middle of the part. */
  arm(p,out){return out.copy(p).sub(this.c).applyQuaternion(this.q)}
  spin(w){const x=w.x*.5,y=w.y*.5,z=w.z*.5,q=this.q,a=q.x,b=q.y,c=q.z,d=q.w;q.set(a+x*d+y*c-z*b,b+y*d+z*a-x*c,c+z*d+x*b-y*a,d-x*a-y*b-z*c).normalize()}
}
/** Move two parts (or one, if q is null) so that a gap d along n closes, at arms r1 and r2. Gives back the size of the push. */
const push=(p,r1,q,r2,n,d)=>{A1.crossVectors(r1,n);p.inv(A1,B1);let w=p.m+A1.dot(B1);if(q){A2.crossVectors(r2,n);q.inv(A2,B2);w+=q.m+A2.dot(B2)}const l=d/w;p.x.addScaledVector(n,l*p.m);p.spin(B1.multiplyScalar(l));if(q){q.x.addScaledVector(n,-l*q.m);q.spin(B2.multiplyScalar(-l))}return l};
/** Turn two parts against each other by the turn t (world), shared by how hard they are to turn. */
const twist=(p,q,t)=>{const a=t.length();if(a<1e-7)return;t.divideScalar(a);p.inv(t,B1);q.inv(t,B2);const l=a/(t.dot(B1)+t.dot(B2));p.spin(B1.multiplyScalar(-l));q.spin(B2.multiplyScalar(l))};
const asTurn=(q,out)=>{const s=q.w<0?-1:1,w=q.w*s,v=Math.hypot(q.x,q.y,q.z);const a=2*Math.atan2(v,w);return v<1e-9?out.set(0,0,0):out.set(q.x,q.y,q.z).multiplyScalar(s*a/v)};
export class Rag{
  /** wp, wq: joints and turns of the bones just now, seen from (x,y,z). s: size of the person, v(height,side)→[x,y,z] metres a second given to that place, J0: joints of the body as it was modelled, standing. */
  constructor(wp,wq,x,y,z,s,v,J0){this.s=s;this.t=0;this.quiet=0;this.thud=0;this.acc=0;this.tone=1;this.calm=0;this.H=1/200;this.a={};
    const j=b=>V3().set(J0[b*3]*s,J0[b*3+1]*s,J0[b*3+2]*s),b=(n,r,dx=0,dy=0,dz=0)=>{const p=j(n);return[p.x+dx*s,p.y+dy*s,p.z+dz*s,r*s]},top=j(5).add(V3().set(0,.19*s,0)),P={};this.J=j;this.p=P;
    P.hips=new Part(12,j(0).add(V3().set(0,-.06*s,0)),j(2),.13,[0],[b(10,.095),b(18,.095),b(0,.10,0,.02,.02),b(0,.10,0,.02,-.03)]);
    P.chest=new Part(26,j(2),j(4),.15,[3,6,14],[b(7,.075),b(15,.075),b(3,.11,0,0,.0),b(3,.10,0,.05,-.04),b(4,.07,0,-.02,0)]);
    P.head=new Part(5,j(4),top,.09,[5],[b(5,.095,0,.10,.01),b(5,.08,0,.07,-.05)]);
    this.limb=[];for(const[n,h,k,f,sg,leg]of[['a',10,11,12,-1,true],['b',18,19,20,1,true],['c',7,8,9,-1,false],['d',15,16,17,1,false]]){
      const hand=leg?j(f):j(f).add(j(f).sub(j(k)).normalize().multiplyScalar(.09*s)),one=P[n]=new Part(leg?8:2.4,j(h),j(k),leg?.075:.045,[h],leg?[b(k,.055),mid(j(h),j(k),.075*s)]:[b(k,.045)]),two=P[n+n]=new Part(leg?4.5:1.8,j(k),leg?j(f):hand,leg?.05:.035,[k,f],leg?[b(f,.055),mid(j(k),j(f),.055*s)]:[b(f,.035),[hand.x,hand.y,hand.z,.03*s]]);
      const B=Q4().setFromUnitVectors(j(k).sub(j(h)).normalize(),DOWN),e=leg?1:-1;U.copy(j(f)).sub(j(k)).normalize().applyQuaternion(B);const tw=leg?0:Math.atan2(e*U.x,e*U.z),kn=Math.atan2(e*(U.x*Math.sin(tw)+U.z*Math.cos(tw)),-U.y),T=Q4().setFromAxisAngle(AY,tw),S=T.clone().multiply(q0.setFromAxisAngle(AX,-e*kn)).invert().multiply(B);
      this.limb.push({n,h,k,f,sg,leg,e,B,Bi:B.clone().invert(),T,Si:S.clone().invert(),S,one,two,root:leg?P.hips:P.chest,at:j(h),mid:j(k),a:[0,0,0,0]})}
    this.parts=Object.values(P);this.wrist=[P.cc,P.dd].map(p=>p.balls[0].l);
    for(const p of this.parts){p.q.fromArray(wq,p.bones[0]*4);const b0=p.bones[0];p.x.copy(p.c).sub(j(b0)).applyQuaternion(p.q);p.x.x+=x+wp[b0*3]*s;p.x.y+=y+wp[b0*3+1]*s;p.x.z+=z+wp[b0*3+2]*s;p.o.copy(p.x);p.qo.copy(p.q);
      const sd=/^[ac]/.test(Object.keys(P).find(k=>P[k]===p))&&p!==P.chest?1:/^[bd]/.test(Object.keys(P).find(k=>P[k]===p))?-1:0,at=e=>{p.arm(e,V);const u=v(V.y+p.x.y-y,sd);return[V.clone(),V3().set(u[0],u[1],u[2])]},[ra,va]=at(p.a),[rb,vb]=at(p.b);p.v.copy(va).lerp(vb,.5);ra.sub(rb).negate();p.w.crossVectors(ra,vb.sub(va)).divideScalar(ra.lengthSq())}
    // arms and legs do not lie inside the trunk or each other: part, ball, part, ball, how near
    const d=(p,i,q,k,m)=>[P[p],P[p].balls[i],P[q],P[q].balls[k],m*s];this.apart=[d('a',0,'b',0,.125),d('aa',0,'bb',0,.11),d('aa',1,'bb',1,.11),d('cc',0,'hips',2,.19),d('dd',0,'hips',2,.19),d('cc',0,'chest',2,.19),d('dd',0,'chest',2,.19),d('cc',1,'hips',2,.18),d('dd',1,'hips',2,.18),d('cc',1,'chest',2,.18),d('dd',1,'chest',2,.18),d('c',0,'chest',2,.19),d('d',0,'chest',2,.19),d('cc',1,'head',0,.13),d('dd',1,'head',0,.13),d('cc',0,'a',1,.13),d('dd',0,'b',1,.13),d('cc',0,'dd',0,.08)];
    const any=k=>.6+Math.random()*k,some=o=>({...o,leg:o.leg.map(v=>v*any(1.2)),two:o.leg.map(v=>v*any(2.6)),arm:o.arm.map(v=>v*any(1)),tre:o.arm.map(v=>v*any(1)),neck:o.neck+(Math.random()-.5)*.3,turn:(Math.random()-.5)*1.1});this.rest=REST.map(some)}
  /** Two parts meet at a joint. */
  hold(p,a,q,b){p.arm(a,U);q.arm(b,V);F.copy(q.x).add(V).sub(p.x).sub(U);const d=F.length();if(d>1e-7)push(p,U,q,V,F.divideScalar(d),d)}
  /** Every joint within its limits. k: how much of the way the muscles go towards a pose, how: that pose. */
  joints(k,how){const L=LIMIT,P=this.p,A=this.a;
    const to=(p,q,want)=>{asTurn(q4.copy(want).multiply(q3.copy(q.q).invert()),W);twist(p,q,W)};
    // back
    q0.copy(P.hips.q).invert().multiply(P.chest.q);E.setFromQuaternion(q0,'YXZ');let f=clamp(-E.x,...L.back.fwd),s=clamp(E.z,-L.back.side,L.back.side),t=clamp(E.y,-L.back.twist,L.back.twist);A.back=[f,s,t];f+=(how.back-f)*k;s*=1-k;t*=1-k;to(P.hips,P.chest,q1.copy(P.hips.q).multiply(q0.setFromEuler(E.set(-f,t,s,'YXZ'))));
    q0.copy(P.chest.q).invert().multiply(P.head.q);E.setFromQuaternion(q0,'YXZ');f=clamp(-E.x,...L.neck.fwd);s=clamp(E.z,-L.neck.side,L.neck.side);t=clamp(E.y,-L.neck.twist,L.neck.twist);A.neck=[f,s,t];f+=(how.neck-f)*k;s*=1-k;t+=((how.turn||0)-t)*k;to(P.chest,P.head,q1.copy(P.chest.q).multiply(q0.setFromEuler(E.set(-f,t,s,'YXZ'))));
    for(const m of this.limb){const l=m.leg?L.hip:L.shoulder,br=m.leg?m.sg>0&&how.two||how.leg:m.sg>0&&how.tre||how.arm;
      // hip or shoulder: where the limb points, then how it is turned about its own length
      q1.copy(m.root.q).invert().multiply(m.one.q).multiply(m.Bi);U.copy(DOWN).applyQuaternion(q1);let fw=Math.atan2(-U.z,-U.y),out=Math.asin(clamp(U.x*m.sg,-1,1));if(fw<-1.9)fw+=TAU;r0.setFromUnitVectors(DOWN,U).invert().multiply(q1);let tw=turnOf(r0.y,r0.w);
      const side=Math.abs(out)>1.2;if(!side)fw=clamp(fw,...l.fwd);out=clamp(out,...l.out);tw=clamp(tw,-l.twist,l.twist);m.a[0]=fw;m.a[1]=out;m.a[2]=tw;fw+=(br[0]-fw)*k;out+=(br[1]-out)*k;tw*=1-k;
      const c=Math.cos(out);U.set(m.sg*Math.sin(out),-c*Math.cos(fw),-c*Math.sin(fw));to(m.root,m.one,q1.copy(m.root.q).multiply(r0.setFromUnitVectors(DOWN,U)).multiply(q0.setFromAxisAngle(AY,tw)).multiply(m.B));
      // knee or elbow: a hinge
      q1.copy(m.one.q).multiply(m.Bi).multiply(m.T);q0.copy(q1).invert().multiply(m.two.q).multiply(m.Si);let kn=-m.e*turnOf(q0.x,q0.w);if(kn<-1.5)kn+=TAU;kn=clamp(kn,...(m.leg?L.knee:L.elbow));if(m.leg)kn=Math.max(kn,HAM(m.a[0]));m.a[3]=kn;kn+=(br[2]-kn)*k;if(m.leg)kn=Math.max(kn,HAM(m.a[0]));
      to(m.one,m.two,q1.multiply(q0.setFromAxisAngle(AX,-m.e*kn)).multiply(m.S))}}
  links(){const P=this.p,j=this.links2||(this.links2=[P.hips,this.J(2),P.chest,P.chest,this.J(4),P.head]);this.hold(j[0],j[1],j[2],j[1]);this.hold(j[3],j[4],j[5],j[4]);for(const m of this.limb){this.hold(m.root,m.at,m.one,m.at);this.hold(m.one,m.mid,m.two,m.mid)}}
  /** ground(x,z,y)→height, solid(x,y,z,r)→{x,z,hit} */
  step(dt,ground,solid){const h=this.H,P=this.p;this.t+=dt;this.acc=Math.min(this.acc+dt,.07);let n=0;while(this.acc>=h){this.acc-=h;n++}if(!n)return;
    for(const p of this.parts)for(const b of p.balls){V.copy(b.l).applyQuaternion(p.q).add(p.x);b.g=ground(V.x,V.z,V.y)+b.r}
    const low=P.chest.x.y<P.chest.balls[2].g+.16*this.s;if(this.thud){this.tone=Math.max(low?.1:.3,this.tone-dt*1.8);this.calm=clamp(this.calm+(low||this.t>2.5?dt*.8:-dt),0,1)}
    const calm=this.calm,want=this.thud?this.rest[this.lying().back?0:1]:AIR,drag=Math.exp(-h*(.25+3.5*calm*calm)),spin=Math.exp(-h*(1.2+5*calm)),tone=this.tone*.012,loose=1-Math.exp(-h*(7+10*calm));
    for(let k=0;k<n;k++){
      for(const p of this.parts){p.o.copy(p.x);p.qo.copy(p.q);p.v.y-=9.81*h;p.x.addScaledVector(p.v,h);p.spin(W.copy(p.w).multiplyScalar(h));p.wax.copy(p.ax).applyQuaternion(p.q);for(const b of p.balls)b.n=0}
      const hit=P.hips.v.y;
      for(let r=0;r<2;r++){this.links();this.joints(r?0:tone,want);
        for(const[p,a,q,b,m]of this.apart){U.copy(a.l).applyQuaternion(p.q);V.copy(b.l).applyQuaternion(q.q);F.copy(p.x).add(U).sub(q.x).sub(V);const d=F.length();if(d<m&&d>1e-5)push(p,U,q,V,F.divideScalar(d),(m-d)*.5)}
        this.links();
        for(const p of this.parts)for(const b of p.balls){U.copy(b.l).applyQuaternion(p.q);const under=b.g-(p.x.y+U.y);if(under<=0)continue;b.n+=push(p,U,null,null,AY,under);
          // what lies on the ground sticks to it, up to a point
          U.copy(b.l).applyQuaternion(p.q);V.copy(b.l).applyQuaternion(p.qo).add(p.o);F.copy(p.x).add(U).sub(V);F.y=0;const d=F.length();if(d>1e-7){F.divideScalar(-d);A1.crossVectors(U,F);p.inv(A1,B1);const w=p.m+A1.dot(B1);push(p,U,null,null,F,Math.min(d,.75*b.n*w))}}}
      this.links();
      for(const p of this.parts){p.v.copy(p.x).sub(p.o).divideScalar(h);q0.copy(p.q).multiply(q1.copy(p.qo).invert());asTurn(q0,p.w).divideScalar(h);
        // no bounce, and no push out of the ground faster than it was gone into
        for(const b of p.balls)if(b.n>0){U.copy(b.l).applyQuaternion(p.q);W.crossVectors(p.w,U).add(p.v);if(W.y>.05){A1.crossVectors(U,AY);p.inv(A1,B1);const l=-(W.y-.05)/(p.m+A1.dot(B1));p.v.y+=l*p.m;p.w.addScaledVector(B1,l)}}
        p.v.multiplyScalar(drag).clampLength(0,16);p.w.multiplyScalar(spin).clampLength(0,14)}
      // joints are not loose hinges: what one part turns against the next dies away
      const rub=(p,q)=>{W.copy(q.w).sub(p.w).multiplyScalar(loose);const a=q.it/(p.it+q.it);p.w.addScaledVector(W,1-a);q.w.addScaledVector(W,-a)};rub(P.hips,P.chest);rub(P.chest,P.head);for(const m of this.limb){rub(m.root,m.one);rub(m.one,m.two)}
      if(!this.thud&&this.t>.12&&(P.hips.balls.some(b=>b.n>0)||P.chest.balls.some(b=>b.n>0)))this.thud=Math.max(1.5,-hit)}
    let fast=0;for(const p of this.parts){const b=p.balls[0];U.copy(b.l).applyQuaternion(p.q);V.copy(U).add(p.x);const c=solid(V.x,V.y,V.z,b.r+.03);if(c&&c.hit){F.set(c.x-V.x,0,c.z-V.z);const d=F.length();if(d>1e-6){F.divideScalar(d);push(p,U,null,null,F,d);const vn=p.v.dot(F);if(vn<0)p.v.addScaledVector(F,-vn)}}fast=Math.max(fast,p.v.length(),p.w.length()*.25)}
    this.quiet=fast<.22?this.quiet+dt:0}
  /** A joint of the body, in the world. */
  at(b,o){const p=b===0?this.p.hips:b===3||b===4?this.p.chest:b===5?this.p.head:this.parts.find(p=>p.bones.includes(b));return p.arm(this.J(b),o).add(p.x)}
  /** Turns of all bones. hip: where the hips are, lifted if anything would be under the ground. */
  turns(wq){const P=this.p,H=P.hips.q,C=this.chest||(this.chest=Q4()),L=LIMIT;
    // for a moment a hard landing can push a joint further than it goes: what is shown stays within the limits
    q0.copy(H).invert().multiply(P.chest.q);E.setFromQuaternion(q0,'YXZ');E.set(clamp(E.x,-L.back.fwd[1],-L.back.fwd[0]),clamp(E.y,-L.back.twist,L.back.twist),clamp(E.z,-L.back.side,L.back.side),'YXZ');C.copy(H).multiply(q0.setFromEuler(E));
    const put=(b,q)=>q.toArray(wq,b*4);put(0,H);put(1,q0.copy(H).slerp(C,.35));put(2,q0.copy(H).slerp(C,.7));for(const b of[3,6,14])put(b,C);
    q0.copy(C).invert().multiply(P.head.q);E.setFromQuaternion(q0,'YXZ');E.set(clamp(E.x,-L.neck.fwd[1],-L.neck.fwd[0]),clamp(E.y,-L.neck.twist,L.neck.twist),clamp(E.z,-L.neck.side,L.neck.side),'YXZ');q2.copy(C).multiply(q0.setFromEuler(E));put(4,q0.copy(C).slerp(q2,.5));put(5,q2);
    for(const m of this.limb){const one=(m.one.shown||(m.one.shown=Q4())).copy(m.one.q);
      if(m.leg){q1.copy(H).invert().multiply(one).multiply(m.Bi);U.copy(DOWN).applyQuaternion(q1);let fw=Math.atan2(-U.z,-U.y);if(fw<-1.9)fw+=TAU;const o=Math.asin(clamp(U.x*m.sg,-1,1)),f=Math.abs(o)>1.2?fw:clamp(fw,...L.hip.fwd),u=clamp(o,...L.hip.out);V.set(Math.sin(u)*m.sg,-Math.cos(u)*Math.cos(f),-Math.cos(u)*Math.sin(f));one.premultiply(q1.copy(H).invert()).premultiply(q0.setFromUnitVectors(U,V)).premultiply(H)}
      put(m.h,one);q1.copy(one).multiply(m.Bi).multiply(m.T);q0.copy(q1).invert().multiply(m.two.q).multiply(m.Si);let kn=-m.e*turnOf(q0.x,q0.w);if(kn<-1.5)kn+=TAU;m.two.shown=q1.clone().multiply(q0.setFromAxisAngle(AX,-m.e*clamp(kn,...(m.leg?LIMIT.knee:LIMIT.elbow)))).multiply(m.S);put(m.k,m.two.shown);if(m.leg){let pl=clamp(this.t*.8,0,.3);   // feet hang, and give way to the ground
        const g=m.two.balls[0].g-.055*this.s;for(let i=0;i<8;i++){q1.copy(m.two.shown).multiply(m.Si).multiply(q0.setFromAxisAngle(AX,-pl)).multiply(m.S);U.copy(this.J(m.f+1)).sub(this.J(m.f)).applyQuaternion(q1).add(this.at(m.f,V));if(!g||U.y>g+.025)break;U.copy(this.at(m.f,V)).sub(this.at(m.k,W));pl=clamp(pl+(q1.set(0,0,0,1),U.y<0&&m.a[3]>.9?-.12:.12),...LIMIT.foot)}
        q1.copy(m.two.shown).multiply(m.Si).multiply(q0.setFromAxisAngle(AX,-pl)).multiply(m.S);put(m.f,q1);put(m.f+1,q1)}else put(m.f,m.two.shown)}
    let up=0;for(const p of this.parts)for(const b of p.balls)if(b.g){V.copy(b.l).applyQuaternion(p.q).add(p.x);up=Math.max(up,b.g-V.y)}this.at(0,V);this.hip=[V.x,V.y+up,V.z]}
  /** On the back or face down, and which way the head points. */
  lying(){const H=this.p.hips;U.set(0,0,-1).applyQuaternion(H.q);V.copy(this.p.head.x).sub(H.x);return{back:U.y>-.2,x:V.x,z:V.z}}
}
const mid=(a,b,r)=>{const p=a.clone().lerp(b,.5);return[p.x,p.y,p.z,r]};
