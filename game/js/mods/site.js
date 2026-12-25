// Questions both green.js and street.js ask about a spot: is it in a house, how far to the next house wall.
/** Wait until masks and house walls of the square kilometre around a point are loaded. */
export async function ready(G,x,z){const W=G.world,a=Math.floor((x-W.x0)/1000),b=Math.floor((z-W.z0)/1000),k=a+'_'+b;have??=new Set(W.index.tiles.map(t=>t.join('_')));if(x<W.x0||z<W.z0||x>=W.x0+W.w||z>=W.z0+W.h)return false;
  for(let i=0;i<400;i++){if(W.masks.has(k)&&(!have.has(k)||G.houses.has(k)))return true;await new Promise(r=>setTimeout(r,60))}return false}
let have=null;
const hash=new Map(),Q=16;
function tile(G,k){let h=hash.get(k);if(h)return h;const t=G.houses.get(k);if(!t)return null;h=new Map;t.list.forEach(b=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of b.ring){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    for(let a=Math.floor(x0/Q);a<=Math.floor(x1/Q);a++)for(let c=Math.floor(z0/Q);c<=Math.floor(z1/Q);c++){const q=a*8192+c;let l=h.get(q);if(!l)h.set(q,l=[]);l.push(b)}});hash.set(k,h);return h}
export function housesAt(G,x,z){const W=G.world,h=tile(G,Math.floor((x-W.x0)/1000)+'_'+Math.floor((z-W.z0)/1000));return h&&h.get(Math.floor(x/Q)*8192+Math.floor(z/Q))||[]}
const pip=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
/** The house standing over a point, or null. */
export function inside(G,x,z){for(const b of housesAt(G,x,z))if(pip(b.ring,x,z))return b;return null}
/** Distance to the nearest house wall within max metres (tall solids only). */
export function wallGap(W,x,z,max){let d2=max*max;const r=Math.ceil(max/8),ca=Math.floor(x/8),cb=Math.floor(z/8),g=W.heightAt(x,z)+2.6;for(let a=ca-r;a<=ca+r;a++)for(let b=cb-r;b<=cb+r;b++){const l=W.solid.get(a*16384+b);if(l)for(const w of l){if(w[5]<g)continue;const dx=w[2]-w[0],dz=w[3]-w[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-w[0])*dx+(z-w[1])*dz)/L)),ex=x-w[0]-dx*t,ez=z-w[1]-dz*t,q=ex*ex+ez*ez;if(q<d2)d2=q}}return Math.sqrt(d2)}
/** First house wall met from a point in a direction: {d,x,z,nx,nz,b,i,u,L} (b house, i its edge, u metres along it) or null. */
export function wallRay(G,x,z,dx,dz,max){let best=null,bd=max;const seen=new Set;for(let s=0;s<=max+Q/2;s+=Q/2)for(const b of housesAt(G,x+dx*Math.min(s,max),z+dz*Math.min(s,max))){if(seen.has(b)||b.mh>2.4)continue;seen.add(b);const R=b.ring;for(let i=0;i<R.length;i++){const p=R[i],q=R[(i+1)%R.length],ex=q[0]-p[0],ez=q[1]-p[1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-6)continue;const t=((p[0]-x)*ez-(p[1]-z)*ex)/D,u=((p[0]-x)*dz-(p[1]-z)*dx)/D;if(t>0&&t<bd&&u>=0&&u<=1){const L=Math.hypot(ex,ez);let nx=-ez/L,nz=ex/L;if(nx*dx+nz*dz>0){nx=-nx;nz=-nz}bd=t;best={d:t,x:x+dx*t,z:z+dz*t,nx,nz,b,i,u:u*L,L}}}}return best}
