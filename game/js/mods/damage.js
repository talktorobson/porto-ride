// What a collision leaves behind: dents in cars, pieces on the road, alarms, and a bike that needs fixing.
import * as THREE from 'three';
import {clamp,rng} from '../lib.js';
import {el} from './ui/shell.js';
export async function init(G){
  const {ride,scene,world:W}=G,rnd=rng(G.still?9:Date.now()&65535),MOST=G.touch?48:110;
  // ---- cars: up to two dents, each the place on the body and how deep (minus: pushed in lengthways)
  const shaken=[];
  function dent(e){const c=e.car,s=e.speed;if(!c||c.railed||c.n==='scooter')return;const hw=c.d.hw,hl=c.d.hl,x=e.flank?Math.sign(e.lb)*hw:clamp(e.lb,-hw*.85,hw*.85),z=e.flank?clamp(-e.la,-hl*.92,hl*.92):-Math.sign(e.la)*hl;
    const deep=clamp((s-1)*.021,.012,.23),m=c.dm??=new Float32Array(8);let i=Math.abs(m[3])<=Math.abs(m[7])?0:4;for(const j of[0,4])if(m[j+3]&&Math.hypot(m[j]-x,m[j+2]-z)<.45)i=j;   // the same place again only gets deeper
    const old=Math.hypot(m[i]-x,m[i+2]-z)<.45?Math.abs(m[i+3]):0;m[i]=x;m[i+1]=.74;m[i+2]=z;m[i+3]=Math.min(.27,Math.max(deep,old+deep*.5))*(e.flank?1:-1);
    // the springs give way, and a parked car wakes up
    let k=c.rk;if(!k){k=c.rk={r:0,p:0,vr:0,vp:0,t:0};shaken.push(c)}k.t=3;const v=clamp(s*.06,.08,.75);if(e.flank)k.vr+=Math.sign(e.lb)*v;else k.vp-=Math.sign(e.la)*v*.6;
    if(c.parked&&s>2.8&&!(c.alarm>0)){c.alarm=11;c.beep=0;c.was=c.on;ringing.push(c)}
    if(s>2.8)burst(e.hx,c.y+.8,e.hz,e.nx,e.nz,s,Math.round(clamp(s*1.3,4,14)),0);if(s>6.9){burst(e.hx,c.y+1.05,e.hz,e.nx,e.nz,s,G.touch?12:26,1);G.sound?.play('glass',{speed:s})}}
  const ringing=[];
  // ---- pieces: flat splinters, all in one drawing
  const geo=new THREE.BufferGeometry;geo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.4,.55,.02,-.25,.1,.0,.6,.05,.18,.05],3));geo.setIndex([0,3,1,1,3,2,2,3,0,0,1,2]);
  const flat=geo.toNonIndexed();flat.computeVertexNormals();const mesh=new THREE.InstancedMesh(flat,new THREE.MeshStandardMaterial({roughness:.25,metalness:.1,side:THREE.DoubleSide}),MOST);mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MOST*3).fill(1),3);mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.castShadow=!G.touch;mesh.receiveShadow=true;scene.add(mesh);
  const bits=[],free=[],col=new THREE.Color,m=new THREE.Matrix4,q=new THREE.Quaternion,eu=new THREE.Euler,p=new THREE.Vector3,sc=new THREE.Vector3;for(let i=0;i<MOST;i++)free.push({i});
  function burst(x,y,z,nx,nz,s,n,glass){for(let k=0;k<n;k++){let b=free.pop();if(!b){b=bits.shift()}const a=rnd()*6.283,v=s*(.12+rnd()*.25);Object.assign(b,{x,y:y+(rnd()-.5)*.3,z,vx:nx*v+Math.cos(a)*(.5+rnd()*1.3),vy:1+rnd()*2.4,vz:nz*v+Math.sin(a)*(.5+rnd()*1.3),a:rnd()*6,b:rnd()*6,wa:(rnd()-.5)*22,wb:(rnd()-.5)*22,s:glass?.012+rnd()*.022:.03+rnd()*.055,t:22+rnd()*10,g:undefined,rest:false});
      const c=glass?.55+rnd()*.3:rnd()<.35?.6:.03;col.setRGB(glass?c*.85:rnd()<.12?.5:c,c,glass?c*.95:c);mesh.setColorAt(b.i,col);bits.push(b)}mesh.instanceColor.needsUpdate=true}
  function fly(dt){if(!bits.length){if(mesh.visible)mesh.visible=false;return}let moving=false;for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t-=dt;if(b.t<=0){bits.splice(i,1);free.push(b);m.makeScale(0,0,0);mesh.setMatrixAt(b.i,m);moving=true;continue}
      if(b.rest&&b.t>1)continue;moving=true;if(!b.rest){b.vy-=9.81*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.wa*dt;b.b+=b.wb*dt;b.g??=W.surfaceAt(b.x,b.z,b.y).y;if(b.y<b.g+.3)b.g=W.surfaceAt(b.x,b.z,b.y+.3).y;const g=b.g+.012;if(b.y<g){b.y=g;if(b.vy<-.9){b.vy*=-.3;b.vx*=.6;b.vz*=.6;b.wa*=.5;b.wb*=.5}else{b.rest=true;b.a=Math.round(b.a/Math.PI)*Math.PI+(rnd()-.5)*.2;b.y=g}}}
      const s=b.s*Math.min(1,b.t);m.compose(p.set(b.x,b.y,b.z),q.setFromEuler(eu.set(b.a,b.b,0)),sc.setScalar(s));mesh.setMatrixAt(b.i,m)}
    mesh.count=MOST;mesh.visible=true;if(moving)mesh.instanceMatrix.needsUpdate=true}
  {m.makeScale(0,0,0);for(let i=0;i<MOST;i++)mesh.setMatrixAt(i,m)}
  // ---- the rider's own bike
  const H=ride.harm,B=el('button','pill fix');B.style.display='none';B.setAttribute('aria-label','Fix the bike');B.textContent=G.touch?'Fix bike':'Fix bike (R)';
  const worst=()=>Math.max(H.basket,H.scratch,H.wheel);let shown=false,fixing=0,turn=0;
  const fix=()=>{if(fixing>0||ride.fall||G.mode!=='ride'||worst()<=0)return;fixing=1.3;ride.daze=Math.max(ride.daze,1.3);G.sound?.play('fix')};B.onclick=fix;G.on('key',k=>{if(k==='KeyR')fix()});
  G.on('crash',e=>{if(e.speed<2.8)return dent(e);const k=clamp((e.speed-2)/9,.08,1)*(e.kind==='person'?.45:1);H.scratch=Math.min(1,H.scratch+k*.6);H.basket=Math.min(1,H.basket+k*.6);if(e.kind!=='person'||e.hard)H.wheel=Math.min(1,H.wheel+k*.45);if(e.kind==='wall'&&e.speed>4)burst(e.x,ride.pos.y+.6,e.z,e.nx||0,e.nz||0,e.speed*.7,G.touch?4:8,0);dent(e)});
  G.on('scrape',dent);
  G.tick.push(dt=>{fly(dt);
    for(let i=shaken.length-1;i>=0;i--){const c=shaken[i],k=c.rk,h=Math.min(dt,.03);k.vr+=(-k.r*95-k.vr*4.2)*h;k.r+=k.vr*h;k.vp+=(-k.p*80-k.vp*4.2)*h;k.p+=k.vp*h;if((k.t-=dt)<0){c.rk=null;shaken.splice(i,1)}}
    for(let i=ringing.length-1;i>=0;i--){const c=ringing[i];c.alarm-=dt;c.on=c.alarm*2.2%1>.5?6:0;if((c.beep-=dt)<0){c.beep=.91;G.emit('alarm',{x:c.x,z:c.z,id:c.pic})}if(c.alarm<=0){c.on=c.was;ringing.splice(i,1)}}
    if(fixing>0&&(fixing-=dt)<=0)H.basket=H.scratch=H.wheel=0;
    if(H.wheel>.15&&ride.speed>1&&!ride.fall){const n=Math.floor(ride.wheel/6.283);if(n!==turn){turn=n;G.sound?.play('rub',{gain:H.wheel*Math.min(1,ride.speed/5)})}}
    const on=worst()>.12&&!ride.fall&&fixing<=0;if(on&&!B.isConnected)G.ui?.root?.querySelector('.corner')?.prepend(B);if(on!==shown){shown=on;B.style.display=on?'':'none'}});
  G.damage={bits,shaken,ringing,burst};
}
