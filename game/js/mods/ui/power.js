// The electric help: which of four, the battery, and the docks that fill it.
import {store,metres} from './shell.js';
import {ASSIST} from '../../ride.js';
const NEAR=11,FILL=3;   // metres from a dock, seconds from empty to full
const WHAT={off:'Only your legs. Hills are hard work.',eco:'A little help, the battery lasts longest.',tour:'Help up to 28 km/h, hills feel gentle.',turbo:'Up to 45 km/h, but it empties the battery fast.'};
export function makePower(G,U){const T=G.THREE,W=G.world,ride=G.ride,keys=Object.keys(ASSIST),docks=U.map.docks;let warned=1,from=1;
  if(Object.hasOwn(ASSIST,store.get('assist','tour')))ride.assist=store.get('assist','tour');
  const near=()=>{let b=null,bd=1e9;for(const d of docks){const l=Math.hypot(d.x-ride.pos.x,d.z-ride.pos.z);if(l<bd){bd=l;b=d}}return[b,bd]};
  const P={near};
  P.set=k=>{ride.assist=k;store.set('assist',k)};
  /** The next of the four, and a word on what it does. */
  P.next=()=>{P.set(keys[(keys.indexOf(ride.assist)+1)%keys.length]);const a=ride.assist;if(ride.charge<=0&&a!=='off')U.toast(ASSIST[a].name,'The battery is empty. A bike dock fills it.','Electric help',4);else U.toast(ASSIST[a].name,WHAT[a],'Electric help',3)};
  P.tick=dt=>{const c=ride.charge;
    if(c<1&&Math.abs(ride.v)<.4&&!ride.fall&&near()[1]<NEAR){if(P.filling!==true){P.filling=true;from=c}ride.charge=Math.min(1,c+dt/FILL);if(ride.charge===1){if(from<.9){U.toast('Battery full','Ride on, the hills can come.','',4);G.sound?.play?.('find')}warned=1;P.filling=false}return}
    P.filling=false;const step=c<=0?0:c<=.15?.15:1;if(step<warned){const[d,l]=near(),way=`The nearest dock is ${d.name}, ${metres(l)} away. Stop beside it to charge.`;if(step===0)U.toast('Battery empty','You can still ride, only slower. '+way,'',9);else U.toast('Battery low',way,'',8)}warned=step};
  /** Docks on the small map, the same green as on the big one. */
  P.dots=(q,k,r)=>{const s=5.5/k*(U.nav?.dpr||1);for(const d of docks){if(Math.hypot(d.x-ride.pos.x,d.z-ride.pos.z)>r+s)continue;q.beginPath();q.arc(d.x,d.z,s,0,7);q.fillStyle='#fff';q.fill();q.beginPath();q.arc(d.x,d.z,s*.72,0,7);q.fillStyle='#1f7a63';q.fill()}};
  // a charging post beside the street at every dock
  const spot=d=>{const s=W.nearestStreet(d.x,d.z,40,{ride:true});if(!s)return null;for(const o of[s.w/2+.6,s.w/2+1.2,s.w/2+.2,s.w/2-.3])for(const e of[1,-1]){const x=s.x-s.dz*o*e,z=s.z+s.dx*o*e;if(!W.collide(x,z,s.y+.5,.45).hit)return[x,W.surfaceAt(x,z,s.y+1).y,z,Math.atan2(s.dz*e,-s.dx*e)]}return null};
  const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');g.fillStyle='#10231f';g.fillRect(0,0,128,256);g.fillStyle='#1f7a63';g.fillRect(0,0,128,150);g.fillStyle='#fff';g.beginPath();for(const[x,y]of[[74,18],[34,84],[60,84],[50,134],[94,64],[67,64]])g.lineTo(x,y);g.fill();g.fillStyle='#7fe0a8';for(let i=0;i<4;i++)g.fillRect(26,226-i*17,76,10);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mesh=(geo,mat)=>{const m=new T.InstancedMesh(geo,mat,docks.length);m.count=0;m.frustumCulled=false;G.scene.add(m);return m};
  const body=mesh(new T.BoxGeometry(.36,1.3,.2).translate(0,.65,0),new T.MeshStandardMaterial({color:0x2b3034,roughness:.5,metalness:.3})),face=mesh(new T.PlaneGeometry(.28,.56).translate(0,.95,.104),new T.MeshStandardMaterial({map:tex,roughness:.3,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.35}));body.castShadow=true;
  // where a post fits is known once the houses around it are there
  const todo=new Set(docks),o=new T.Object3D;let wait=0;P.posts=[];
  const plant=()=>{for(const d of todo){if(Math.hypot(d.x-ride.pos.x,d.z-ride.pos.z)>160)continue;if(!G.houses?.has(Math.floor((d.x-W.x0)/1000)+'_'+Math.floor((d.z-W.z0)/1000)))continue;todo.delete(d);const p=spot(d);if(!p)continue;o.position.set(p[0],p[1],p[2]);o.rotation.y=p[3];o.updateMatrix();const i=body.count++;face.count=body.count;body.setMatrixAt(i,o.matrix);face.setMatrixAt(i,o.matrix);body.instanceMatrix.needsUpdate=face.instanceMatrix.needsUpdate=true;P.posts.push({x:p[0],y:p[1],z:p[2],yaw:p[3],name:d.name})}};
  const fill=P.tick;P.tick=dt=>{if((wait-=dt)<=0){wait=.7;plant()}fill(dt)};
  return P}
