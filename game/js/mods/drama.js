// After a hard fall the picture leaves the rider's eyes: a camera goes round the scene until the player taps twice, then the rider gets up, says something dry and rides on.
// G.me is the rider seen from outside, the person who belongs to the chosen bike (hire in js/mods/people.js). G.drama.on while the scene lasts, G.pace slows the world for the moment of the fall.
import * as THREE from 'three';
import {clamp,lerp,smooth} from '../lib.js';
import * as L from '../lines.js';
import {el} from './ui/shell.js';
const CAR=/bus|van|cargo|t2|tram|metro|cab/,bend=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/** How the rider gets up: position (WAY in people.js), seconds to get there, seconds to stay. The worse the fall, the longer. Who lies on the back rolls over first. */
export const UP={light:[['quad',.8,.1],['kneel',.7,.1],['push',.5,0],['up',.65,.2,'say']],mid:[['quad',1.2,.7],['heels',.9,1.1,'say'],['kneel',.9,.3],['push',.6,.05],['bow',.6,.5],['up',.8,.1]],
  bad:[['quad',1.6,1],['heels',1.1,1.8,'say'],['quad',.9,.4],['kneel',1.1,.7],['push',.8,.1],['bow',.7,1.1],['up',1.1,.2]]};
const HIGH={side:0,quad:.2,heels:.3,kneel:.45,push:.7,bow:.85,up:1};
export const level=sp=>sp<8.2?'light':sp<10.8?'mid':'bad';
export async function init(G){
  const {ride,world:W}=G,P=ride.pos,api=G.drama={on:false,phase:'',level:'',hold:!G.still},V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  let D=null,due=null,mutter=null;const T=V(),cam0=V(),cam1=V(),q0=new THREE.Quaternion,q1=new THREE.Quaternion,E=new THREE.Euler,M=new THREE.Matrix4,UPV=V(0,1,0);
  // ---- on the screen: two black bars, how to go on, and the words while there is no recording of them
  let box=null,hint=null,words=null,wordsT=0;
  const film=on=>{if(!box&&G.ui?.root){box=el('div','film','<i></i><i></i><p class="tap" role="status"></p><p class="words"></p>');G.ui.root.append(box);hint=box.querySelector('.tap');words=box.querySelector('.words')}if(!box)return;G.ui.root.classList.toggle('filming',on);if(!on){hint.classList.remove('on');words.classList.remove('on')}};
  const ask=on=>{if(!hint)return;if(on)hint.textContent=G.touch?'Tap twice to get up':'Click twice or press Space to get up';hint.classList.toggle('on',on)};
  const say=k=>{if(!L.RIDER?.[k])return;const text=L.line(k,Math.random,L.RIDER),me=G.me;G.emit('say',{text,kind:'rider',by:me,x:me.x,y:me.y+1.6,z:me.z});api.said=text;
    const voiced=G.sound&&!G.sound.muted&&G.sound.context?.state==='running'&&Object.values(G.voices?.list||{}).some(v=>v.rider&&(v.rider===true||v.rider===G.bike?.kind)&&v.lines[text]);if(!voiced){film(api.on);if(words){words.textContent=text;words.classList.add('on');wordsT=2.4+text.length*.05}}};
  // ---- the rider's body
  const body=()=>{if(G.me)return G.me;const C=G.crew,av=C.men[C.rider]?C.rider:C.cast.includes(12)?12:C.cast[0],k=C.men[av];return G.me={rider:true,av,w:k.woman,old:k.old,sc:k.size||.955,top:[0,0,0,0],bot:[0,0,0,0],clip:null,ct:0,wk:0,look:0,pose:0,x:0,y:0,z:0,yaw:0,v:0}};
  /** The bike falls to the side where there is room, for itself and for whoever picks it up. */
  const free=()=>{const c=Math.cos(ride.yaw),s=Math.sin(ride.yaw),full=k=>{let n=0;for(const l of[.45,.85,1.25])for(const a of[-.75,-.2,.35])if(G.crew.solid(P.x+c*l*k-s*a*-1,P.y+.3,P.z-s*l*k+c*a,.15).hit)n+=l>1?1.5:1;return n},f=ride.fall,a=full(-f.side),b=full(f.side);if(b<a)f.side*=-1};
  function begin(e){due=null;const f=ride.fall,me=body(),fx=-Math.sin(ride.yaw),fz=-Math.cos(ride.yaw),lv=level(e.speed);
    Object.assign(me,{x:P.x,y:G.crew.floor(P.x,P.z,P.y),z:P.z,yaw:ride.yaw,v:0,wk:0,hurt:0,hold:0,grab:null,over:0,fl:0,bend:0,sway:0,act:null,lx:undefined,lz:undefined,rs:undefined,dt:0});
    // head and shoulders go on, the feet stay behind; against a wall there is nowhere to go
    const wall=e.kind==='wall',vx=wall?fx*e.speed*.4:f.vx,vz=wall?fz*e.speed*.4:f.vz,up=wall?1:Math.max(1.5,f.vy),turn=(Math.random()-.5)*.5+f.side*.25;
    free();G.crew.drop(me,(h,side)=>{const k=clamp(.45+h*.42,.45,1.15),t=side*turn;return[vx*(k+t*.3),up*(1.15-h*.12)+(h<1?.5:0),vz*(k+t*.3)]});me.fall.rest=1e9;
    D={t:0,e,lv,phase:'hit',shot:-1,shotT:0,cut:0,ang:0,dir:1,R:4,want:4,steer:0,taps:0,tapT:-9,step:-1,hands:0,fly:0};Object.assign(api,{on:true,phase:'hit',level:lv,said:''});G.ui?.letGo?.();ride.input.go=ride.input.boost=ride.input.turn=0}
  function end(){if(!D)return;D=null;api.on=false;api.phase='';G.pace=1;if(G.me)G.me.fall=null;film(false)}
  const go=p=>{D.phase=api.phase=p;D.pt=0};
  // ---- the camera
  const blocked=(x,y,z,low=.35)=>{if(W.collide(x,z,y,.3).hit||W.surfaceAt(x,z,y).y>y-low)return true;for(const o of G.obstacles||[])if(Math.hypot(x-o.x,z-o.z)<o.r+.3&&y>o.y-.6&&y<o.y+(CAR.test(o.o?.n||'')?3.1:1.75))return true;return false};
  /** How far one can see from the middle of the picture in this direction, up to R. Somebody who lies there is close to the ground: that alone does not block the view. */
  const open=(t,a,h,R)=>{const s=Math.sin(a),c=Math.cos(a);for(let d=.5;d<=R+.25;d+=.3){if(blocked(t.x+s*d,t.y+(h-.35)*d/R,t.z+c*d,Math.min(.35,d*.18-.04)))return Math.max(0,d-.35)}return R};
  const wide=()=>{const a=G.camera.aspect;return a<1?1.45:a<1.4?1.15:1};
  /** Cut to a new picture: the direction with the longest free view, near the one asked for, with nobody's back in front. */
  function cut(o){const R=o.R*wide();let best=-1e9,at=0,far=2,high=o.h;for(const h of[o.h,2.5,3.4])if(h>=o.h)for(let i=0;i<20;i++){const a=i*Math.PI/10+.07,d=open(o.t,a,h,R);let s=Math.min(d,R)/R*3-(h-o.h)*.45;if(d<Math.min(2.3,R*.8))s-=2.5;if(d<1.5)s-=4;if(d>=1.5&&Math.min(open(o.t,a-.2,h,R),open(o.t,a+.2,h,R))<d*.6)s-=1.2;   // a gap so narrow that one step closes it
        if(o.from!==undefined)s+=Math.cos(a-o.from)*(o.w??.8);
        if(D.shot>=0&&D.phase==='lie')s-=Math.abs(Math.cos((a-D.ang)/2))*.7;   // not twice from the same side
        const cx=o.t.x+Math.sin(a)*d,cz=o.t.z+Math.cos(a)*d;for(const p of G.walkers||[]){const px=p.x-o.t.x,pz=p.z-o.t.z,f=px*Math.sin(a)+pz*Math.cos(a);if(f<.6||f>d+.8||Math.abs(p.y-P.y)>2)continue;const l=Math.abs(px*Math.cos(a)-pz*Math.sin(a));if(l<.3+.25*(1-f/d))s-=.9;if(Math.hypot(p.x-cx,p.z-cz)<.9)s-=2}
        if(s>best){best=s;at=a;far=d;high=h}}
    o={...o,h:high};
    D.ang=at;D.o=o;D.R=Math.max(.6,far);D.cut=0;D.dir=open(o.t,at+.4,o.h,R)>=open(o.t,at-.4,o.h,R)?1:-1;T.copy(o.t);D.fresh=true}
  const hips=(o=V())=>{const f=G.me.fall;if(f?.rag){f.rag.at(0,o);o.y+=.12;return o}return o.set(G.me.x+(f?.hx||0),G.me.y+(D.phase==='rise'?lerp(.45,1.12,D.high||0):1.12),G.me.z+(f?.hz||0))};
  const victim=()=>(G.walkers||[]).find(p=>(p.fall||p.hurt>0)&&Math.hypot(p.x-D.e.x,p.z-D.e.z)<7);
  function next(){const n=D.shot=(D.shot+1)%5,me=hips(),bike=V(P.x,P.y+.35,P.z),toBike=Math.atan2(me.x-bike.x,me.z-bike.z);D.shotT=0;
    if(n===1){const v=D.e.kind==='person'&&victim();if(v)return cut({t:V(v.x,v.y+.5,v.z),R:3.5,h:1.5,len:5.5,spin:.09,who:v});if(D.e.kind==='car'&&D.e.car&&D.e.hx!==undefined){const nx=D.e.nx,nz=D.e.nz;return cut({t:V(D.e.hx+nx*.3,P.y+.8,D.e.hz+nz*.3),R:3.4,h:1.3,from:Math.atan2(nx,nz),w:2.5,len:5.5,spin:.07})}return cut({t:bike,R:2.9,h:1.1,len:5,spin:.1})}
    if(n===2)return cut({t:V(lerp(bike.x,me.x,.68),me.y,lerp(bike.z,me.z,.68)),R:7.2,h:4.2,len:8,spin:.08});
    if(n===3)return cut({t:me,R:2.5,h:1.15,len:6,spin:-.12,me:true});
    if(n===4)return cut({t:bike,R:3,h:1,from:toBike,len:4.5,spin:.08});
    cut({t:me,R:4.6,h:2,from:toBike+Math.PI/2,w:.4,len:7,spin:.1,me:true})}
  /** Called by ride.camera in place of the rider's eyes; view: where those are. */
  api.camera=(cam,dt,view,pitch,yaw)=>{if(!D?.o)return;const o=D.o,rt=dt/(G.pace||1);D.shotT+=rt;const k=1-Math.exp(-rt*(D.phase==='fall'?9:3.2));if(o.me)hips(cam0),T.lerp(cam0,k);else if(o.who)T.lerp(cam0.set(o.who.x,o.who.y+(o.who.fall?.5:1.1),o.who.z),k);
    const R=o.R*wide(),spin=G.calm?0:o.spin||0;D.ang+=spin*D.dir*rt;let d=open(T,D.ang,o.h,R);if((D.again=(D.again||0)-rt)<=0&&d<Math.min(1.7,R*.6)){const old={ang:D.ang,o:D.o,R:D.R,dir:D.dir};cam1.copy(T);cut({...o,t:cam1.clone(),w:.3});if(D.R>d+.8){D.again=1.1;return api.camera(cam,0,view,pitch,yaw)}Object.assign(D,old);T.copy(cam1);D.again=.2}   // something came close behind the camera: look from elsewhere, if that is better
    if(d<Math.min(R*.6,2.2)&&D.shotT>.5&&!D.turned){D.dir*=-1;D.turned=.8}if(D.turned&&(D.turned-=rt)<=0)D.turned=0;
    // a wall edge between the two for a moment is no reason to rush in, as long as the camera itself stands free
    const held=D.R,free=d<held-.3&&!blocked(T.x+Math.sin(D.ang)*held,T.y+(o.h-.35)*held/R,T.z+Math.cos(D.ang)*held);D.veil=d<held-.3?(D.veil||0)+rt:0;if(free&&D.veil<1.3)d=held;
    D.R=d<D.R?lerp(D.R,d,1-Math.exp(-rt*14)):lerp(D.R,d,1-Math.exp(-rt*(D.R<1.8?5:1.4)));if(D.R>d+.3)D.R=d+.3;const c=Math.max(clamp(d,.45,.9),D.R),y=T.y+(o.h-.35)*c/R+(c<1.6?(1.6-c)*.7:0);
    cam.position.set(T.x+Math.sin(D.ang)*c,y,T.z+Math.cos(D.ang)*c);const s=ride.shake;if(s>.02)cam.position.y+=Math.sin(performance.now()*.031)*s*.03;M.lookAt(cam.position,T,UPV);cam.quaternion.setFromRotationMatrix(M);
    let fov=cam.aspect<1?58:46;if(D.phase==='mount'&&D.fly>0){const t=smooth(0,1,D.fly);E.set(pitch,yaw,0,'YXZ');q1.setFromEuler(E);q0.copy(cam.quaternion);cam.quaternion.copy(q0.slerp(q1,t));cam.position.lerp(view,t);fov=lerp(fov,ride.fov,t)}
    if(Math.abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix()}};
  // ---- what the player does: two taps or clicks, or one key. None of it reaches the bicycle
  const wake=()=>{if(!D||D.phase!=='lie')return false;ask(false);const f=G.me.fall;f.plan=UP[D.lv];f.rest=0;go('rise');D.high=0;const t=hips();cut({t,R:3.3,h:1.5,from:D.ang,w:.5,spin:.06,me:true});return true};api.wake=wake;
  const tap=()=>{const t=performance.now();if(D.phase!=='lie'||!D.ready)return;if(t-D.tapT<650){D.tapT=-9e9;wake()}else{D.tapT=t;hint?.animate?.([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],240)}};
  const held=new Set;addEventListener('pointerdown',e=>{if(!D||G.mode!=='ride'||e.target!==G.canvas)return;held.add(e.pointerId);e.stopPropagation();tap()},true);
  for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(held.delete(e.pointerId))e.stopPropagation()},true);
  addEventListener('keydown',e=>{if(!D||G.mode!=='ride'||e.target.closest?.('input,textarea')||e.code!=='Space'&&e.code!=='Enter')return;e.preventDefault();e.stopPropagation();if(!e.repeat&&D.ready)wake()},true);
  G.on('crash',e=>{if(e.speed<2.8)return;if(e.hard)due=e;else if(Math.random()<.6)mutter=1.1});
  // ---- back on the bike: bend down, a hand on the bars and one on the saddle, up it comes, step in with it, a leg over
  const beside=(l,a)=>[P.x+Math.cos(ride.yaw)*l*D.k+Math.sin(ride.yaw)*a,P.z-Math.sin(ride.yaw)*l*D.k+Math.cos(ride.yaw)*a],SLOW={light:1,mid:1.12,bad:1.4},hands=[V(),V()];
  function mount(me,dt,rt){const s=SLOW[D.lv],t=D.pt/s,B=G.bike,f=ride.fall,k=D.k,front=k>0?1:0;   // seen from beside the bike its front is on the right hand (1) or the left (0)
    const down=smooth(0,.75,t),up=smooth(.85,2.25,t),round=smooth(2.35,2.95,t),over=smooth(2.95,4.05,t);f.lift=up;
    if(B?.place){B.place(over>.02?-.33:round>.5&&k<0?-.33:.13*k,hands[front]);if(round>0)B.place(k*.33,hands[front]);B.place('seat',hands[1-front]);if(over>.02){B.place(-.33,hands[0]);B.place(.33,hands[1])}for(const h of hands)h.y+=.055;me.grab=hands}
    me.hold=Math.min(down,1)*(over>.02?1:1-.9*Math.sin(Math.PI*clamp((t-2.35)/.6,0,1)));
    // knees and back bend as far as the hands have to go down
    const low=(hands[0].y+hands[1].y)/2-me.y,want=clamp((1.02-low)/.8,0,.9)*down*(1-round);me.bend+=(Math.sqrt(want)*.84-me.bend)*Math.min(1,dt*8);
    const l=lerp(lerp(1.25,.52,up),0,over),[x,z]=beside(l,lerp(-.12,.2,Math.max(round,over)));const w=down*(D.to?1:0);me.x=lerp(D.from[0],x,w);me.z=lerp(D.from[1],z,w);me.y+=(G.crew.floor(me.x,me.z,me.y)-me.y)*Math.min(1,dt*9);me.v=0;
    const face=ride.yaw+k*Math.PI/2*(1-round);me.yaw+=bend(me.yaw,face)*Math.min(1,dt*7);me.over=Math.sin(Math.PI*over);me.overLeg=k<0?18:10;me.hurt=Math.max(0,Math.min(me.hurt,2.5)-dt*2);
    if(t>3.7){D.fly=Math.min(1,D.fly+rt/(G.calm?.25:1.1));if(D.fly>.45)f.mounted=true;if(D.fly>=1){me.hold=me.over=me.bend=0;ride.fall=null;ride.daze=0;end()}}}
  // ---- the course of things
  G.tick.push(dt=>{if(wordsT>0&&(wordsT-=dt)<=0)words?.classList.remove('on');
    if(mutter!==null&&(mutter-=dt)<=0){mutter=null;if(!ride.fall&&G.crew?.flocks.length){const m=body();m.x=P.x;m.y=P.y;m.z=P.z;say('knock')}}
    if(due&&!D){if(ride.fall&&api.hold&&G.crew?.floor&&G.crew.flocks.length)begin(due);else due=null}
    if(!D)return;if(!ride.fall){end();return}if(G.mode!=='ride')return;
    const me=G.me,f=me.fall,rt=dt/(G.pace||1);D.t+=rt;D.pt=(D.pt||0)+rt;
    if(f){const r=f.rag,was=r?.thud;G.crew.fallStep(me,dt,G.crew.floor,G.crew.solid);if(r&&!was&&r.thud){D.down=D.t;ride.shake=Math.max(ride.shake,.6);G.emit('land',{v:Math.max(4,r.thud*1.5)});G.emit('body',{x:me.x,z:me.z,speed:r.thud})}}
    if(D.phase==='hit'){if(D.t>.26){ride.fall.staged=true;ride.fall.black=0;go('fall');film(true);G.pace=G.calm?1:.3;cut({t:hips(),R:4.4,h:1.15,from:ride.yaw+Math.PI/2,w:.9,spin:.05,me:true})}}
    else if(D.phase==='fall'){const over=D.down&&D.t-D.down>.35||D.pt>1.9;G.pace=over?Math.min(1,(G.pace||1)+rt*1.6):G.pace;if(me.fall?.at==='lie'&&D.pt>1.6||D.pt>5){G.pace=1;go('lie');D.shot=-1;next()}}
    else if(D.phase==='lie'){if(!D.ready&&D.pt>.5){D.ready=true;ask(true)}if(D.shotT>D.o.len)next()}
    else if(D.phase==='rise'){const s=f?.plan?.[f.i];if(f&&f.at==='rise'&&s){D.high+=((HIGH[s[0]]||0)-D.high)*Math.min(1,rt*2.4);if(f.i!==D.step){D.step=f.i;if(s[3]==='say'){say(D.lv);cut({t:hips(),R:2.3,h:s[0]==='up'?1.2:1,from:me.yaw+Math.PI,w:1.6,spin:.05,me:true})}}}
      if(!me.fall){D.high=1;me.hurt=D.lv==='bad'?30:0;D.k=-ride.fall.side;D.to=beside(1.25,-.12);if(G.crew.solid(D.to[0],P.y+.3,D.to[1],.2).hit){D.k*=-1;D.to=beside(.5,-.12)}D.pace=Math.max(D.lv==='bad'?.95:1.2,Math.hypot(D.to[0]-me.x,D.to[1]-me.z)/4);go('walk');cut({t:hips(),R:4.2,h:1.7,from:Math.atan2(me.x-D.to[0],me.z-D.to[1])+1.1,w:.8,spin:.05,me:true})}}
    else if(D.phase==='walk'){const dx=D.to[0]-me.x,dz=D.to[1]-me.z,d=Math.hypot(dx,dz);if(d<.12||D.pt>5.5){me.v=0;D.from=[me.x,me.z];go('mount');cut({t:V((me.x+P.x)/2,me.y+.85,(me.z+P.z)/2),R:3.7,h:1.6,from:ride.yaw+Math.PI*(D.k>0?.72:1.28),w:.9,spin:.05})}else{const v=me.v=Math.min(D.pace,d*3+.25),s=G.crew.solid(me.x+dx/d*v*dt,me.y+.3,me.z+dz/d*v*dt,.2);me.x=s.x;me.z=s.z;me.yaw+=bend(me.yaw,Math.atan2(-dx,-dz))*Math.min(1,dt*7);me.y+=(G.crew.floor(me.x,me.z,me.y)-me.y)*Math.min(1,dt*9)}}
    else if(D.phase==='mount')mount(me,dt,rt)
  });
  /** Is the body to be drawn? Not before the picture has left its eyes, nor once it is back there. */
  Object.defineProperty(api,'seen',{get:()=>!!D&&D.phase!=='hit'&&!ride.fall?.mounted});
}
