// Sixty small stories, each a blue tile hanging in the air at the true place.
import {store,el} from './shell.js';
import {FINDS} from './data.js';
export function makeFinds(G,U){const T=G.THREE,W=G.world,ride=G.ride,got=new Set(store.get('finds',[]).filter(i=>FINDS[i]));
  // an azulejo, painted here
  const c=el('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#f4f1e8';q.fillRect(0,0,256,256);q.translate(128,128);q.strokeStyle=q.fillStyle='#1f4f9e';q.lineWidth=7;q.strokeRect(-117,-117,234,234);q.lineWidth=2.5;q.strokeRect(-105,-105,210,210);
  for(let i=0;i<4;i++){q.save();q.rotate(i*Math.PI/2);q.beginPath();q.moveTo(0,-14);q.bezierCurveTo(-46,-44,-30,-88,0,-98);q.bezierCurveTo(30,-88,46,-44,0,-14);q.globalAlpha=.9;q.fill();q.globalAlpha=1;q.fillStyle='#f4f1e8';q.beginPath();q.ellipse(0,-60,9,22,0,0,7);q.fill();q.fillStyle='#1f4f9e';q.rotate(Math.PI/4);q.beginPath();q.moveTo(0,-30);q.quadraticCurveTo(-20,-90,0,-134);q.quadraticCurveTo(20,-90,0,-30);q.globalAlpha=.55;q.fill();q.globalAlpha=1;q.beginPath();q.arc(0,-112,16,0,7);q.fill();q.restore()}
  q.fillStyle='#e5b84b';q.beginPath();q.arc(0,0,17,0,7);q.fill();q.fillStyle='#1f4f9e';q.beginPath();q.arc(0,0,8,0,7);q.fill();
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;const face=new T.MeshStandardMaterial({map:tex,roughness:.22,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.22}),edge=new T.MeshStandardMaterial({color:0xc9a888,roughness:.8});
  const NEAR=8,mesh=new T.InstancedMesh(new T.BoxGeometry(.62,.62,.05),[edge,edge,edge,edge,face,face],NEAR);mesh.frustumCulled=false;mesh.count=0;G.scene.add(mesh);
  const at=FINDS.map(([,,x,z])=>{const s=W.nearestStreet(x,z,130,{ride:true});return s?[s.x+(x-s.x)*Math.min(1,(s.w*.5+.4)/(s.dist+.01)),s.y,s.z+(z-s.z)*Math.min(1,(s.w*.5+.4)/(s.dist+.01))]:[x,W.heightAt(x,z),z]});
  const F={at,got,total:FINDS.length};const m=new T.Matrix4,e=new T.Euler,u=new T.Quaternion,p=new T.Vector3,one=new T.Vector3(1,1,1);let t1=0,near=[],rest=0;
  F.tick=dt=>{const o=ride.pos;if((t1-=dt)<=0){t1=.3;near=[];for(let i=0;i<at.length&&near.length<NEAR;i++)if(!got.has(i)&&Math.hypot(at[i][0]-o.x,at[i][2]-o.z)<170)near.push(i)}
    mesh.count=near.length;rest-=dt;for(let k=0;k<near.length;k++){const i=near[k],a=at[i];if(!got.has(i)&&rest<0&&G.mode==='ride'&&Math.hypot(a[0]-o.x,a[2]-o.z)<9&&Math.abs(a[1]-o.y)<9){got.add(i);rest=2.5;store.set('finds',[...got]);t1=0;U.hud.finds(got.size,F.total);U.toast(FINDS[i][0],FINDS[i][1],`${got.size} of ${F.total}`,9);G.sound?.play?.('find');G.emit('find',{i,title:FINDS[i][0]})}
      p.set(a[0],a[1]+2.35+Math.sin(G.time*1.6+i)*.1,a[2]);e.set(0,G.time*.9+i,0);u.setFromEuler(e);one.setScalar(got.has(i)?0:1);m.compose(p,u,one);mesh.setMatrixAt(k,m)}if(near.length)mesh.instanceMatrix.needsUpdate=true};
  F.dots=(q,k,r)=>{for(const i of near){if(got.has(i))continue;const a=at[i],s=5/k*(U.nav?.dpr||1);q.fillStyle='#fff';q.fillRect(a[0]-s*1.35,a[2]-s*1.35,s*2.7,s*2.7);q.fillStyle='#1f4f9e';q.fillRect(a[0]-s,a[2]-s,s*2,s*2)}};
  F.list=FINDS;return F}
