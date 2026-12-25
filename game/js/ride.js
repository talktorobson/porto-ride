// The bike: balance, slope, kerbs, walls, and the rider's eyes.
import * as THREE from 'three';
import {clamp,lerp,smooth} from './lib.js';
export class Ride{
  constructor(G){this.G=G;this.pos=new THREE.Vector3;this.yaw=0;this.v=0;this.steer=0;this.lean=0;this.pitch=0;this.bob=0;this.crank=0;this.wheel=0;this.lookX=0;this.lookY=0;this.bump=0;this.shake=0;this.y0=0;this.hitT=0;this.input={go:0,brake:0,turn:0,boost:0};this.grade=0;this.dist=0;this.surface='asphalt';this.stuck=0;this.eye=1.62;this.fov=68}
  place(x,z,yaw,y){const s=this.G.world.surfaceAt(x,z,y??1e9);this.pos.set(x,s.y,z);this.yaw=yaw;this.v=0;this.steer=this.lean=0;this.pitch=0;this.vy=0;this.dist2=0}
  /** Put the rider on the nearest street, looking along it. */
  dock(x,z,y){const s=this.G.world.nearestStreet(x,z,300,{ride:true,named:true,y});if(!s)return this.place(x,z,0,y);let yaw=Math.atan2(-s.dx,-s.dz);this.place(s.x-s.dz*Math.min(1.2,s.w*.2),s.z+s.dx*Math.min(1.2,s.w*.2),yaw,s.y+.8);return s}
  // yaw 0 looks north (−z); forward = (−sin yaw, −cos yaw)
  update(dt){const I=this.input,W=this.G.world,n=Math.max(1,Math.ceil(dt/.02));for(let i=0;i<n;i++)this.step(dt/n,I,W)}
  step(dt,I,W){
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),y=this.pos.y,ha=W.surfaceAt(this.pos.x+fx*.9,this.pos.z+fz*.9,y).y,hb=W.surfaceAt(this.pos.x-fx*.9,this.pos.z-fz*.9,y).y;
    const g=clamp((ha-hb)/1.8,-.45,.45);this.grade=lerp(this.grade,g,1-Math.exp(-dt*7));
    const k=W.maskAt(this.pos.x,this.pos.z),deck=W.surfaceAt(this.pos.x,this.pos.z,y).deck;
    this.surface=deck?'asphalt':!k?'asphalt':k.road>0?(k.cobble>0?'cobble':'asphalt'):k.green>.2&&k.paved<0?'grass':k.sand>.3?'sand':k.paved>0||k.road>-2.4?'paving':'gravel';
    const drag={asphalt:.05,cobble:.09,paving:.07,grass:.35,sand:.8,gravel:.22}[this.surface];
    // an electric hub helps uphill, as it must in Porto
    // plain pedalling settles near 28 km/h on the flat, full power at 45 km/h
    const top=I.boost?12.5:7.8,hold=drag*this.v+.006*this.v*Math.abs(this.v),push=I.go*(this.v<top?Math.min(I.boost?4.4:2.7,hold+(top-this.v)*(I.boost?1.5:1.4)):0);
    let a=push-9.81*this.grade*(I.go>0&&this.grade>0?.28:.62)-drag*this.v-.006*this.v*Math.abs(this.v)-(I.go?0:.12*Math.sign(this.v));
    if(I.brake){if(this.v>.15)a-=7.5;else if(!I.go)a=(this.v>-1.4?-1.6:0)}       // brake, then walk it backwards
    else if(!I.go&&Math.abs(this.v)<.35&&Math.abs(this.grade)<.35){a=0;this.v*=Math.exp(-dt*8)}
    this.v=clamp(this.v+a*dt,-1.5,17);
    const lim=Math.min(lerp(.62,.16,smooth(0,9,Math.abs(this.v))),Math.atan(1.08*7.2/Math.max(1,this.v*this.v)));   // never more than a leaning rider can hold
    this.steer=lerp(this.steer,I.turn*lim,1-Math.exp(-dt*(I.turn?5:7)));
    const w=this.v*Math.tan(this.steer)/1.08;this.yaw+=w*dt;if(Math.abs(this.v)<.6&&I.turn)this.yaw+=I.turn*dt*.9;   // turning on the spot with a foot down
    this.lean=lerp(this.lean,clamp(Math.atan(this.v*w/9.81)*.85,-.5,.5),1-Math.exp(-dt*6));
    let x=this.pos.x+fx*this.v*dt,z=this.pos.z+fz*this.v*dt;const c=W.collide(x,z,y+.3,.3);
    if(c.hit){const into=-(fx*c.nx+fz*c.nz)*Math.sign(this.v||1);if(into>0){const sp=Math.abs(this.v);if(sp>3&&into>.5&&this.hitT<=0){this.G.emit('crash',{speed:sp});this.shake=Math.min(1,sp/8);this.hitT=.6}this.v*=1-into*Math.min(1,dt*30)*.9;const side=Math.sign(fx*-c.nz+fz*c.nx)||1;const tx=-c.nz*side,tz=c.nx*side;let d=Math.atan2(-tx,-tz)-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*3)*(1-into*.6)}x=c.x;z=c.z}
    this.hitT-=dt;
    const s=W.surfaceAt(x,z,y);if(!s.deck&&s.y<W.level+.35||x<W.x0+20||z<W.z0+20||x>W.x0+W.w-20||z>W.z0+W.h-20){this.v*=.2;this.G.emit('edge');x=this.pos.x;z=this.pos.z} // the river stops you
    const m=Math.hypot(x-this.pos.x,z-this.pos.z);this.dist+=m;let ty=W.surfaceAt(x,z,y).y;
    if(!deck&&k){const e=k.road;if(e<=0&&e>-2.3&&k.green<.2){const h=.14*smooth(0,.25,-e);ty+=h}}
    this.vy=(this.vy||0)-9.81*dt;let ny=this.pos.y+this.vy*dt;if(ny<=ty){if(this.vy<-3){this.bump-=Math.min(.12,-this.vy*.02);this.G.emit('land',{v:-this.vy})}ny=lerp(this.pos.y,ty,1-Math.exp(-dt*22));if(ny<ty-.25)ny=ty-.25;this.vy=0;this.air=false}else this.air=ny>ty+.3;
    this.pos.set(x,ny,z);this.wheel+=this.v*dt/.34;if(I.go)this.crank+=Math.min(this.v,7)*dt/.9+dt*.6;
    const rough={asphalt:.0015,cobble:.010,paving:.004,grass:.008,sand:.006,gravel:.009}[this.surface]*Math.min(1,Math.abs(this.v)/4),t=this.dist*9;this.bump=lerp(this.bump,(Math.sin(t)+Math.sin(t*1.73+1)+Math.sin(t*2.9+2))*rough,.5);
    this.shake*=Math.exp(-dt*4);this.speed=Math.abs(this.v)}
  camera(cam,dt){const s=this.shake,t=performance.now()/1000,fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);
    cam.position.set(this.pos.x-fx*.18+Math.cos(this.yaw)*-this.lean*.6,this.pos.y+this.eye+this.bump+Math.sin(t*31)*s*.05,this.pos.z-fz*.18-Math.sin(this.yaw)*-this.lean*.6);
    this.pitch=lerp(this.pitch,Math.atan(this.grade)*.75-.13,1-Math.exp(-dt*5));
    cam.rotation.set(clamp(this.pitch+this.lookY,-1.3,1.3),this.yaw+this.lookX+this.steer*.25,-(-this.lean)*.55+Math.sin(t*27)*s*.04,'YXZ');const f=this.fov+Math.min(12,this.speed*.9);if(Math.abs(cam.fov-f)>.05){cam.fov=lerp(cam.fov,f,.1);cam.updateProjectionMatrix()}}
}
