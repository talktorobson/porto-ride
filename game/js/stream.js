// Builds what is near and drops what is far, a little each frame.
import * as THREE from 'three';
import {lean} from './lean.js';
export class Streams{
  constructor(scene){this.scene=scene;this.list=[];this.idle=false}
  /** lean: true if build makes fresh shapes that nobody changes or reads later (see lean.js).
   *  build(cx,cz,x,z,size) → Object3D | null | Promise. It is added to the scene and disposed when far (geometry only; set userData.keep on shared geometry). */
  add(o){o.live=new Map();o.pending=new Set();o.drop=o.drop||o.radius*1.25;this.list.push(o);return o}
  clear(o){for(const v of o.live.values())this._kill(o,v);o.live.clear()}
  _kill(o,v){if(!v)return;this.scene.remove(v);o.dispose?.(v);v.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&!m.geometry.userData.keep)m.geometry.dispose()})}
  update(px,pz,ms=5){const t0=performance.now();let busy=false;
    for(const o of this.list){const s=o.size,r=o.radius;
      for(const [k,v] of o.live){const [a,b]=k.split(',').map(Number);if(Math.hypot((a+.5)*s-px,(b+.5)*s-pz)>o.drop+s*.7){this._kill(o,v);o.live.delete(k)}}
      const c=[];for(let a=Math.floor((px-r)/s);a<=Math.floor((px+r)/s);a++)for(let b=Math.floor((pz-r)/s);b<=Math.floor((pz+r)/s);b++){const k=a+','+b,d=Math.hypot(Math.max(0,Math.abs((a+.5)*s-px)-s/2),Math.max(0,Math.abs((b+.5)*s-pz)-s/2));if(d<r&&!o.live.has(k)&&!o.pending.has(k))c.push([d,a,b,k])}
      c.sort((x,y)=>x[0]-y[0]);
      for(const [d,a,b,k] of c){if(performance.now()-t0>ms||o.pending.size>4){busy=true;break}
        let v;try{v=o.build(a,b,a*s,b*s,s)}catch(e){console.error(o.name,e);v=null}
        if(v&&v.then){o.pending.add(k);v.then(q=>{o.pending.delete(k);o.live.set(k,q||null);if(q){if(o.lean)lean(q);this.scene.add(q)}},e=>{console.error(o.name,e);o.pending.delete(k);o.live.set(k,null)})}
        else{o.live.set(k,v||null);if(v){if(o.lean)lean(v);this.scene.add(v)}}}
      if(o.pending.size)busy=true}
    this.idle=!busy;return busy}
}
/** Gathers quads and triangles into one mesh. */
export class Mesher{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.k=[];this.i=[]}
  v(x,y,z,nx,ny,nz,u=0,v=0,c=null,k=null){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);if(c)this.c.push(c[0],c[1],c[2]);if(k!==null)this.k.push(k);return this.p.length/3-1}
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  /** Box from centre, half sizes, heading (radians about y) and colour. */
  box(cx,cy,cz,hx,hy,hz,yaw=0,col=null,open=0){const s=Math.sin(yaw),c=Math.cos(yaw),P=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c],F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for(let f=0;f<6;f++){if(open&1<<f)continue;const n=F[f],a=f>>1,sg=n[a],ax=(a+1)%3,bx=(a+2)%3,q=[];for(const [u,v] of sg>0?[[-1,-1],[1,-1],[1,1],[-1,1]]:[[-1,1],[1,1],[1,-1],[-1,-1]]){const w=[0,0,0];w[a]=sg;w[ax]=u;w[bx]=v;const p=P(w[0]*hx,w[1]*hy,w[2]*hz),h=[hx,hy,hz];q.push(this.v(...p,n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c,u*h[ax],v*h[bx],col))}this.quad(...q)}}
  geometry(){if(!this.i.length)return null;const g=new THREE.BufferGeometry(),A=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);g.setAttribute('position',A(this.p,3));g.setAttribute('normal',A(this.n,3));g.setAttribute('uv',A(this.u,2));if(this.c.length)g.setAttribute('color',A(this.c,3));if(this.k.length)g.setAttribute('kerb',A(this.k,1));g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();return g}
}
