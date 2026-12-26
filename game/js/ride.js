// The bike: balance, slope, kerbs, walls, and the rider's eyes.
import * as THREE from 'three';
import {clamp,lerp,smooth} from './lib.js';
/** How much the motor helps. top: metres a second on the flat, push: strongest shove, power: what is left of it at speed, hill: how much of a slope the rider still feels, share: how much of the work comes from the battery. */
export const ASSIST={off:{name:'Off',top:5.8,push:2.9,power:3,hill:.62,share:0},eco:{name:'Eco',top:6.8,push:2.9,power:6,hill:.42,share:.45},tour:{name:'Tour',top:7.8,push:2.7,power:99,hill:.28,share:.7},turbo:{name:'Turbo',top:12.5,push:4.4,power:99,hill:.28,share:.85}};
const NONE={go:0,brake:0,turn:0,boost:0},STOP={...NONE,brake:1},turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class Ride{
  constructor(G){this.G=G;this.pos=new THREE.Vector3;this.yaw=0;this.v=0;this.steer=0;this.lean=0;this.pitch=0;this.bob=0;this.crank=0;this.wheel=0;this.lookX=0;this.lookY=0;this.bump=0;this.shake=0;this.y0=0;this.hitT=0;this.input={go:0,brake:0,turn:0,boost:0,ease:0};this.grade=0;this.dist=0;this.surface='asphalt';this.stuck=0;this.eye=1.62;this.fov=68;this.assist='tour';this.charge=1;this.fall=null;this.harm={basket:0,scratch:0,wheel:0};this.daze=0;this.wrench=0;this.wrenchV=0;this.view=new THREE.Vector3;this.out=null;this.jam={t:0,x:0,z:0,hit:false,long:0,lx:0,lz:0,tries:0,at:-1e9,now:0}}
  place(x,z,yaw,y){this.fall=this.out=null;this.jam.t=this.jam.long=0;this.jam.hit=false;const u=this.harm;u.basket=u.scratch=u.wheel=0;this.daze=this.wrench=this.wrenchV=this.hitT=0;const s=this.G.world.surfaceAt(x,z,y??1e9);this.pos.set(x,s.y,z);this.yaw=yaw;this.v=0;this.steer=this.lean=0;this.pitch=0;this.lookX=this.lookY=0;this.vy=0;this.dist2=0}
  /** The help at work now: the chosen one, Turbo while fast is held, none with an empty battery. */
  get help(){return this.charge<=0?'off':this.input.boost?'turbo':this.assist}
  /** Put the rider on the nearest street, looking along it. */
  dock(x,z,y){const s=this.G.world.nearestStreet(x,z,300,{ride:true,named:true,y});if(!s)return this.place(x,z,0,y);let yaw=Math.atan2(-s.dx,-s.dz);this.place(s.x-s.dz*Math.min(1.2,s.w*.2),s.z+s.dx*Math.min(1.2,s.w*.2),yaw,s.y+.8);return s}
  /** Something was hit. sp: how fast the two closed in, metres a second, n: from the thing to the rider. what: {kind:'wall'|'car'|'person',x,z}. Up to 10 km/h a brush, up to 25 a knock, above that over the bars. */
  hit(sp,nx,nz,what){if(this.fall||this.hitT>0||sp<.9||this.G.mode==='fly')return;this.hitT=.7;const hard=sp>6.9,knock=sp>2.8;if(knock||what.kind!=='wall')this.G.emit('crash',{speed:sp,hard,nx,nz,...what});
    this.shake=Math.max(this.shake,Math.min(1,sp/(hard?6:9)));const side=Math.sign(Math.cos(this.yaw)*nx-Math.sin(this.yaw)*nz)||1;this.wrenchV+=side*Math.min(13,2+sp*1.7);
    if(knock&&!hard){this.v*=what.kind==='person'?.35:.2;this.daze=.55;return}if(!hard){if(what.kind==='person')this.v*=.75;return}
    // over the bars: the rider keeps most of the speed, less what the thing took
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);let vx=fx*this.v,vz=fz*this.v;const into=-(vx*nx+vz*nz),keep=what.kind==='person'?.62:what.kind==='car'?.5:-.12;if(into>0){vx+=nx*into*(1-keep);vz+=nz*into*(1-keep)}else{vx+=nx*sp*.6;vz+=nz*sp*.6}
    const w=this.view,q=this.fall={t:0,at:'fly',x:w.x,y:w.y,z:w.z,vx,vy:Math.min(3.4,1.1+sp*.16+(what.kind==='car'?.7:0)),vz,side,yaw:this.yaw+this.lookX,pitch:this.pitch,roll:0,tip:0,up:0,black:0,what};if(what.kind==='person'){q.vx-=fz*side*1.7;q.vz+=fx*side*1.7;this.v*=.2}else this.v=-2.6;q.calm=this.G.calm?.25:1;this.lookX=this.lookY=0}
  /** The rider in the air, on the ground, and back on the bike. */
  tumble(dt){const f=this.fall,W=this.G.world;if(f.staged){f.t+=dt;if(f.lift!==undefined)f.tip=1-f.lift;else f.tip+=(1-f.tip)*(1-Math.exp(-dt*6));return}   // js/mods/drama.js has the rider
    f.t+=dt;f.tip+=((f.at==='rise'?0:1)-f.tip)*(1-Math.exp(-dt*(f.at==='rise'?3.2:6)));f.black=Math.max(0,f.black-dt*(f.black>.5?2.2:.42));
    if(f.at==='rise'){const L=2.1,t=Math.min(1,f.t/L);f.up=t;if(t>=1&&f.tip<.03){this.fall=null;this.daze=0;this.pitch=-.13}return}
    const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){f.vy-=9.81*h;let x=f.x+f.vx*h,y=f.y+f.vy*h,z=f.z+f.vz*h;const c=W.collide(x,z,y-.2,.32);if(c.hit){const k=f.vx*c.nx+f.vz*c.nz;if(k<0){f.vx-=c.nx*k*1.25;f.vz-=c.nz*k*1.25}x=c.x;z=c.z}
      let g=W.surfaceAt(x,z,y).y;for(const o of this.G.obstacles||[]){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),r=o.r+.2;if(d>r||y<o.y-.5)continue;const tall=/bus|van|cargo|t2|tram|metro/.test(o.o?.n||'')?2.6:1.25;if(y>o.y+tall)g=Math.max(g,o.y+tall-.05);else if(y<o.y+tall-.2){const e=d>.01?1/d:0,nx=dx*e,nz=dz*e,k=f.vx*nx+f.vz*nz;x+=nx*(r-d);z+=nz*(r-d);if(k<0){f.vx-=nx*k*1.2;f.vz-=nz*k*1.2}}}
      for(const o of this.G.walkers||[])if(o.fall||Math.hypot(x-o.x,z-o.z)<.5){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<.95&&d>.01){x+=dx/d*(.95-d)*.3;z+=dz/d*(.95-d)*.3}}   // beside people, not through them
      if(W.surfaceAt(x,z,y).y<W.level+.4){x=f.x;z=f.z;f.vx=f.vz=0;g=W.surfaceAt(x,z,y).y}   // never into the river
      const lie=g+.2;if(y<=lie){if(f.vy<-1.2){if(!f.down){f.down=true;f.black=.92;f.t=0}this.shake=Math.max(this.shake,Math.min(1,-f.vy/5));this.G.emit('land',{v:Math.max(4,-f.vy*1.5)});f.vy*=-.2}else f.vy=0;y=lie;const k=Math.exp(-h*4.6);f.vx*=k;f.vz*=k}f.x=x;f.y=y;f.z=z}
    const e=1-Math.exp(-dt*(f.down?9:5.5));f.pitch+=((f.down?.02:-1.15)*f.calm-f.pitch)*e;f.roll+=((f.down?1.28:.75)*f.side*f.calm-f.roll)*e;
    if(f.down){f.yaw+=turn(Math.atan2(-(f.what.x-f.x),-(f.what.z-f.z))-f.yaw)*(1-Math.exp(-dt*1.1));if(f.t>5||f.t>2.1&&Math.hypot(f.vx,f.vz)<.3){f.at='rise';f.t=0}}else if(f.t>4)f.down=true}
  // yaw 0 looks north (−z); forward = (−sin yaw, −cos yaw)
  update(dt){let I=this.input;if(this.daze>0){this.daze-=dt;I=this.v>.4?STOP:NONE}if(this.fall){this.tumble(dt);I=NONE;this.v*=Math.exp(-dt*6)}{const h=Math.min(dt,.03);this.wrenchV+=(-this.wrench*210-this.wrenchV*13)*h;this.wrench=clamp(this.wrench+this.wrenchV*h,-.75,.75)}const W=this.G.world,n=Math.max(1,Math.ceil(dt/.02));if(this.out)return this.walkOut(dt,W);for(let i=0;i<n;i++)this.step(dt/n,I,W);this.held(dt,I)}
  // ---- a bike that cannot go on: whoever keeps pedalling against something gets off and walks it to the nearest open place. A thumb has no reverse
  /** Is the rider pedalling without getting anywhere? Hardly moved in 0.8 s, or going round in a tight corner for 3 s. */
  held(dt,I){const j=this.jam,P=this.pos;j.now+=dt;if(!I.go||this.fall||this.daze>0){j.t=j.long=0;j.hit=false;return}
    if(!j.long){j.lx=P.x;j.lz=P.z}if(!j.t){j.x=P.x;j.z=P.z}j.t+=dt;j.long+=dt;if(!j.hit)for(const o of this.G.obstacles||[])if(Math.abs(o.y-P.y)<2.6&&Math.hypot(o.x-P.x,o.z-P.z)<o.r+1.2){j.hit=true;break}
    const still=j.t>=.8&&Math.hypot(P.x-j.x,P.z-j.z)<.2,round=j.long>=3&&Math.hypot(P.x-j.lx,P.z-j.lz)<.9;if(j.hit&&(still||round)){this.leave(I.turn);return}
    if(j.t>=.8){j.t=0;if(j.long<3)return}if(j.long>=3){j.long=0;j.hit=false}}
  leave(side){const j=this.jam,P=this.pos;j.tries=j.now-j.at<8&&Math.hypot(P.x-j.ax,P.z-j.az)<5?j.tries+1:0;j.at=j.now;j.ax=P.x;j.az=P.z;j.t=j.long=0;j.hit=false;
    let w=null;for(let k=j.tries;k<4&&!w;k++)w=this.wayOut(side,k);if(w){this.out={...w,t:0};this.v=0}else{const go=()=>this.dock(P.x,P.z,P.y);j.tries=0;if(this.G.ui?.blink)this.G.ui.blink(go);else go()}}   // walled in: back to the street
  /** Room for a rider at x,z, coming from height y? Gives the height there, or null. */
  room(x,z,y,r,hit){const W=this.G.world,s=W.surfaceAt(x,z,y);if(Math.abs(s.y-y)>.3||!s.deck&&s.y<W.level+.4||hit(x,z,s.y+.3,r))return null;for(const o of this.G.obstacles||[])if(Math.abs(o.y-y)<2.6&&Math.hypot(o.x-x,o.z-z)<o.r+r)return null;return s.y}
  /** The nearest place with an open street ahead: {x,z,yaw}. Things as high as a table may be stepped over if there is no other way, walls, drops and the river never. */
  wayOut(side=0,wide=0){const W=this.G.world,P=this.pos,list=[],fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),far=3.6+wide*2.4,hit=W.around(P.x,P.z,far+4);
    for(let r=wide*.7;r<=far;r+=.3)for(let a=0;a<(r?16:1);a++){const ux=Math.sin(a*Math.PI/8),uz=Math.cos(a*Math.PI/8),n=Math.ceil(r/.15);let y=P.y,over=0,ok=true;
      for(let i=1;i<=n&&ok;i++){const x=P.x+ux*r*i/n,z=P.z+uz*r*i/n,s=W.surfaceAt(x,z,y);if(Math.abs(s.y-y)>.3||!s.deck&&s.y<W.level+.4||hit(x,z,y+1.45,.2))ok=false;else{y=s.y;if(hit(x,z,y+.3,.25))over++}}
      if(ok&&this.room(P.x+ux*r,P.z+uz*r,y,.36,hit)!==null)list.push([r*(1+.3*(ux*fx+uz*fz))+over*.6,P.x+ux*r,P.z+uz*r,y])}
    list.sort((a,b)=>a[0]-b[0]);
    for(const long of[3.2,1.6])for(const[,x,z,y0]of list.slice(0,40)){let best=null,least=1e9;for(let a=0;a<16;a++){const d=turn(a*Math.PI/8),yaw=this.yaw+d,c=Math.abs(d)-(side?.8*side*Math.sign(d):0);if(c>=least)continue;let y=y0;for(let q=.4;q<=long&&y!==null;q+=.4)y=this.room(x-Math.sin(yaw)*q,z-Math.cos(yaw)*q,y,.34,hit);if(y!==null){least=c;best={x,z,yaw}}}if(best)return best}
    return null}
  walkOut(dt,W){const o=this.out,P=this.pos;if(this.fall){this.out=null;return}o.t+=dt;const dx=o.x-P.x,dz=o.z-P.z,d=Math.hypot(dx,dz),m=Math.min(d,1.3*dt),k=d>1e-4?m/d:0,a=turn(o.yaw-this.yaw),b=Math.min(Math.abs(a),1.9*dt)*Math.sign(a),back=-(dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw))<0?-1:1;
    P.x+=dx*k;P.z+=dz*k;P.y=lerp(P.y,W.surfaceAt(P.x,P.z,P.y).y,1-Math.exp(-dt*14));this.yaw+=b;this.wheel+=back*m/.34;this.v=this.vy=0;this.speed=m/dt;const e=Math.exp(-dt*7);this.steer*=e;this.lean*=e;this.shake*=e;this.bump=Math.sin(o.t*8)*.012*Math.min(1,d*3);this.hitT-=dt;
    if(d-m<.02&&Math.abs(a-b)<.02||o.t>7){this.out=null;this.bump=0}}
  step(dt,I,W){
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),y=this.pos.y,ha=W.surfaceAt(this.pos.x+fx*.9,this.pos.z+fz*.9,y).y,hb=W.surfaceAt(this.pos.x-fx*.9,this.pos.z-fz*.9,y).y;
    const g=clamp((ha-hb)/1.8,-.45,.45);this.grade=lerp(this.grade,g,1-Math.exp(-dt*7));
    const k=W.maskAt(this.pos.x,this.pos.z),deck=W.surfaceAt(this.pos.x,this.pos.z,y).deck;
    this.surface=deck?'asphalt':!k?'asphalt':k.road>0?(k.cobble>0?'cobble':'asphalt'):k.green>.2&&k.paved<0?'grass':k.sand>.3?'sand':k.paved>0||k.road>-2.4?'paving':'gravel';
    const drag={asphalt:.05,cobble:.09,paving:.07,grass:.35,sand:.8,gravel:.22}[this.surface];
    // an electric hub helps uphill, as it must in Porto
    // Tour settles near 28 km/h on the flat, Turbo at 45 km/h, without help 20 km/h and much less uphill
    const A=ASSIST[this.help],top=A.top*(1-.16*this.harm.wheel),hold=drag*this.v+.006*this.v*Math.abs(this.v),push=I.go*(this.v<top?Math.min(A.push,A.power/Math.max(.8,this.v),hold+(top-this.v)*(A===ASSIST.turbo?1.5:1.4)):0);
    // the battery pays for the motor's part of the push and for the slope it takes away: about 25 km on the flat in Tour, 10 in Turbo
    if(I.go&&this.v>0&&A.share)this.charge=Math.max(0,this.charge-(push+Math.max(0,this.grade)*9.81*(.62-A.hill)*2)*A.share*7.6e-5*this.v*dt);
    let a=push-9.81*this.grade*(I.go>0&&this.grade>0?A.hill:.62)-drag*this.v-.006*this.v*Math.abs(this.v)-(I.go?0:.12*Math.sign(this.v));
    if(I.brake){if(this.v>.15)a-=7.5;else if(!I.go)a=(this.v>-1.4?-1.6:0)}       // brake, then walk it backwards
    else if(I.ease&&!I.go){if(Math.abs(this.v)>.3)a-=4.5*Math.sign(this.v);else{a=0;this.v*=Math.exp(-dt*8)}}       // a thumb let go, or a look around: slows to a stop, softer than the brake, then a foot holds the bike on any slope
    else if(!I.go&&Math.abs(this.v)<.35&&Math.abs(this.grade)<.35){a=0;this.v*=Math.exp(-dt*8)}
    this.v=clamp(this.v+a*dt,-1.5,17);
    const lim=Math.min(lerp(.62,.16,smooth(0,9,Math.abs(this.v))),Math.atan(1.08*7.2/Math.max(1,this.v*this.v)));   // never more than a leaning rider can hold
    this.steer=lerp(this.steer,I.turn*lim,1-Math.exp(-dt*(I.turn?5:7)));
    const w=this.v*Math.tan(this.steer)/1.08;this.yaw+=w*dt;if(Math.abs(this.v)<.6&&I.turn)this.yaw+=I.turn*dt*.9;   // turning on the spot with a foot down
    this.lean=lerp(this.lean,clamp(Math.atan(this.v*w/9.81)*.85,-.5,.5),1-Math.exp(-dt*6));
    let x=this.pos.x+fx*this.v*dt,z=this.pos.z+fz*this.v*dt;const c=W.collide(x,z,y+.3,.3);
    if(c.hit){this.jam.hit=true;const into=-(fx*c.nx+fz*c.nz)*Math.sign(this.v||1);if(into>0){const sp=Math.abs(this.v);if(sp*into>1.6)this.hit(sp*into,c.nx,c.nz,{kind:'wall',x:x-c.nx*.4,z:z-c.nz*.4});this.v*=1-into*Math.min(1,dt*30)*.9;const side=Math.sign(fx*-c.nz+fz*c.nx)||1;const tx=-c.nz*side,tz=c.nx*side;let d=Math.atan2(-tx,-tz)-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*3)*(1-into*.6)}x=c.x;z=c.z;
      if(W.collide(x,z,y+.3,.27).hit&&!W.collide(this.pos.x,this.pos.z,y+.3,.27).hit){x=this.pos.x;z=this.pos.z}}   // squeezed between two walls: stay out, or the push of one leads into the other and never out again
    this.hitT-=dt;
    const s=W.surfaceAt(x,z,y);if(!s.deck&&s.y<W.level+.35||x<W.x0+20||z<W.z0+20||x>W.x0+W.w-20||z>W.z0+W.h-20){this.v*=.2;this.jam.hit=true;this.G.emit('edge');x=this.pos.x;z=this.pos.z} // the river stops you
    const m=Math.hypot(x-this.pos.x,z-this.pos.z);this.dist+=m;let ty=W.surfaceAt(x,z,y).y;
    if(!deck&&k){const e=k.road;if(e<=0&&e>-2.3&&k.green<.2){const h=.14*smooth(0,.25,-e);ty+=h}}
    this.vy=(this.vy||0)-9.81*dt;let ny=this.pos.y+this.vy*dt;if(ny<=ty){if(this.vy<-3){this.bump-=Math.min(.12,-this.vy*.02);this.G.emit('land',{v:-this.vy})}ny=lerp(this.pos.y,ty,1-Math.exp(-dt*22));if(ny<ty-.25)ny=ty-.25;this.vy=0;this.air=false}else this.air=ny>ty+.3;
    this.pos.set(x,ny,z);this.wheel+=this.v*dt/.34;if(I.go)this.crank+=Math.min(this.v,7)*dt/.9+dt*.6;
    const rough={asphalt:.0015,cobble:.010,paving:.004,grass:.008,sand:.006,gravel:.009}[this.surface]*Math.min(1,Math.abs(this.v)/4),t=this.dist*9;this.bump=lerp(this.bump,(Math.sin(t)+Math.sin(t*1.73+1)+Math.sin(t*2.9+2))*rough,.5);
    this.shake*=Math.exp(-dt*4);this.speed=Math.abs(this.v)}
  camera(cam,dt){const s=this.shake,t=performance.now()/1000,fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);
    cam.position.set(this.pos.x-fx*.18+Math.cos(this.yaw)*-this.lean*.6,this.pos.y+this.eye+this.bump+Math.sin(t*31)*s*.05,this.pos.z-fz*.18-Math.sin(this.yaw)*-this.lean*.6);
    this.pitch=lerp(this.pitch,Math.atan(this.grade)*.75-.13,1-Math.exp(-dt*5));this.view.copy(cam.position);if(this.fall?.staged){this.G.drama.camera(cam,dt,this.view,this.pitch,this.yaw);return}
    if(this.fall){const q=this.fall,j=Math.sin(t*37)*s*.05;const u=smooth(0,.55,q.up),m=smooth(.3,1,q.up),far=Math.hypot(this.view.x-q.x,this.view.z-q.z),ground=q.y+(this.eye-.35)*u;   // first up on the feet, then back to the bike
      cam.position.set(lerp(q.x,this.view.x,m),lerp(ground,this.view.y,m)+Math.sin(q.up*15)*.03*Math.sin(q.up*Math.PI)*Math.min(1,far)+j,lerp(q.z,this.view.z,m));
      cam.rotation.set(lerp(q.pitch,this.pitch-.25*Math.sin(q.up*Math.PI),u)+j*.4,q.yaw+turn(this.yaw-q.yaw)*m,q.roll*(1-u)+Math.sin(t*29)*s*.05,'YXZ');if(Math.abs(cam.fov-this.fov)>.05){cam.fov=lerp(cam.fov,this.fov,.12);cam.updateProjectionMatrix()}return}
    cam.rotation.set(clamp(this.pitch+this.lookY,-1.3,1.3),this.yaw+this.lookX+this.steer*.25,-(-this.lean)*.55+Math.sin(t*27)*s*.04,'YXZ');const f=this.fov+Math.min(12,this.speed*.9);if(Math.abs(cam.fov-f)>.05){cam.fov=lerp(cam.fov,f,.1);cam.updateProjectionMatrix()}}
}
