// The city's data and the questions one can ask of it: how high, what surface, which street, what is in the way.
import {loadPack,clamp} from './lib.js';
const B='world/';
export class World{
  async load(progress=()=>{}){
    let k=0;const step=p=>p.then(v=>{progress(++k/7);return v});
    const [t,net,rails,props,walls,shore,index]=await Promise.all([loadPack(B+'terrain.json'),loadPack(B+'net.json'),loadPack(B+'rails.json'),loadPack(B+'props.json'),loadPack(B+'walls.json'),loadPack(B+'shore.json'),fetch(B+'buildings.json').then(r=>r.json())].map(step));
    Object.assign(this,{t,net,rails,props,walls,shore,index,x0:t.x0,z0:t.z0,w:(t.w-1)*t.cell,h:(t.h-1)*t.cell});
    // heights in half centimetres every 2.5 m (pipeline/13_level.py): corners every 5 m, and between them what differs from the straight line
    const w=t.w,h=t.h,H=this.H=new Uint16Array(w*h);for(let j=0,k=0;j<h;j+=2){let a=0;for(let i=0;i<w;i+=2,k++){a+=(t.lo[k]|t.hi[k]<<8)<<16>>16;H[j*w+i]=a}}
    for(let j=0;j<h;j+=2)for(let i=1,k=j*w+1;i<w;i+=2,k+=2)H[k]=H[k-1]+H[k+1]>>1;
    for(let j=1;j<h;j+=2)for(let i=0,k=j*w;i<w;i++,k++)H[k]=i&1?H[k-w+1]+H[k+w-1]>>1:H[k-w]+H[k+w]>>1;
    // the corners in between, counted row by row: w>>1 in an even row, w in an odd one
    for(let q=0,o=0;q<t.gap.length;q++){o+=t.gap[q];const two=w+(w>>1),p=Math.floor(o/two),r=o-p*two;H[r<w>>1?p*2*w+r*2+1:(p*2+1)*w+r-(w>>1)]+=t.fine[q]}
    t.lo=t.hi=t.gap=t.fine=null;
    this._net();this.masks=new Map();this.solid=new Map();this.deckCells=new Map();this._decks();
  }
  /** Height of the bare ground (same triangles as the drawn mesh). */
  heightAt(x,z){const t=this.t,fx=clamp((x-this.x0)/t.cell,0,t.w-1.001),fz=clamp((z-this.z0)/t.cell,0,t.h-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*t.w+i,H=this.H;
    return t.offset+t.scale*(u+v<=1?H[k]+(H[k+1]-H[k])*u+(H[k+t.w]-H[k])*v:H[k+t.w+1]+(H[k+t.w]-H[k+t.w+1])*(1-u)+(H[k+1]-H[k+t.w+1])*(1-v))}
  /** Is the 5 m square whose first corner is i,j (even) more than two flat triangles? */
  rough(i,j){const H=this.H,w=this.t.w,k=j*w+i,a=H[k],b=H[k+2],c=H[k+2*w],d=H[k+2*w+2];return H[k+1]!==a+b>>1||H[k+w]!==a+c>>1||H[k+w+1]!==b+c>>1||H[k+w+2]!==b+d>>1||H[k+2*w+1]!==c+d>>1}
  normalAt(x,z,o=[0,1,0]){const e=1.5,a=this.heightAt(x-e,z)-this.heightAt(x+e,z),b=this.heightAt(x,z-e)-this.heightAt(x,z+e),l=Math.hypot(a,2*e,b);o[0]=a/l;o[1]=2*e/l;o[2]=b/l;return o}
  _net(){ // plain coordinates and a grid of street pieces
    const n=this.net,m=n.x.length;n.px=new Float32Array(m);n.pz=new Float32Array(m);n.py=new Float32Array(m);for(let i=0;i<m;i++){n.px[i]=n.x[i]*n.scale+n.x0;n.pz[i]=n.z[i]*n.scale+n.z0;n.py[i]=n.h[i]*.01-10}
    n.count=n.cls.length;const g=this.segCells=new Map();
    for(let s=0;s<n.count;s++)for(let i=n.off[s];i<n.off[s+1]-1;i++){const x0=Math.min(n.px[i],n.px[i+1]),x1=Math.max(n.px[i],n.px[i+1]),z0=Math.min(n.pz[i],n.pz[i+1]),z1=Math.max(n.pz[i],n.pz[i+1]);
      for(let a=Math.floor(x0/50);a<=Math.floor(x1/50);a++)for(let b=Math.floor(z0/50);b<=Math.floor(z1/50);b++){const k=a*4096+b;let l=g.get(k);if(!l)g.set(k,l=[]);l.push(s,i)}}}
  /** Nearest street piece: {seg,i,t,dist,x,z,y,name,cls,dx,dz}. opts.named: only streets with names; opts.ride: only where bikes go; opts.y: prefer pieces near this height. */
  nearestStreet(x,z,max=40,opts={}){const n=this.net;let best=null,bd=max;const r=Math.ceil(max/50);
    const ca=Math.floor(x/50),cb=Math.floor(z/50);for(let a=ca-r;a<=ca+r;a++)for(let b=cb-r;b<=cb+r;b++){const l=this.segCells.get(a*4096+b);if(!l)continue;
      for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1],c=n.cls[s];if(opts.named&&!n.name[s])continue;if(opts.ride&&(c===0||c===14||n.lv[i]&2))continue;if(!opts.ride&&n.lv[i]&2)continue;
        const ax=n.px[i],az=n.pz[i],dx=n.px[i+1]-ax,dz=n.pz[i+1]-az,L=dx*dx+dz*dz||1,t=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1),ex=ax+dx*t-x,ez=az+dz*t-z;let d=Math.hypot(ex,ez);const y=n.py[i]+(n.py[i+1]-n.py[i])*t;if(opts.y!==undefined)d+=Math.max(0,Math.abs(y-opts.y)-3)*2;if(opts.named&&c>=9)d+=2;
        if(d<bd){bd=d;const l2=Math.sqrt(L);best={seg:s,i,t,dist:d,x:ax+dx*t,z:az+dz*t,y,name:n.names[n.name[s]],cls:n.classes[c],dx:dx/l2,dz:dz/l2,w:n.w[s]/10}}}}
    return best}
  _decks(){ // bridge pieces, hashed in 20 m cells
    const n=this.net;this.decks=[];for(let s=0;s<n.count;s++){for(let i=n.off[s];i<n.off[s+1]-1;i++)if(n.lv[i]&1||n.lv[i+1]&1){if(n.cls[s]===14)continue;this.addDeck(n.px[i],n.py[i],n.pz[i],n.px[i+1],n.py[i+1],n.pz[i+1],Math.max(n.w[s]/20+(n.cls[s]<8?.9:.3),1.4),s)}}}
  /** A flat strip one can ride on above the ground. Landmarks may add their own. */
  addDeck(ax,ay,az,bx,by,bz,half,seg=-1){const d={ax,ay,az,bx,by,bz,half,seg},r=half+1;this.decks.push(d);
    for(let a=Math.floor((Math.min(ax,bx)-r)/20);a<=Math.floor((Math.max(ax,bx)+r)/20);a++)for(let b=Math.floor((Math.min(az,bz)-r)/20);b<=Math.floor((Math.max(az,bz)+r)/20);b++){const k=a*8192+b;let l=this.deckCells.get(k);if(!l)this.deckCells.set(k,l=[]);l.push(d)}return d}
  /** Where a wheel at height y comes to rest: {y,deck}. */
  surfaceAt(x,z,y=1e9){const g=this.heightAt(x,z);let best=g,deck=null;const l=this.deckCells.get(Math.floor(x/20)*8192+Math.floor(z/20));
    if(l)for(const d of l){const dx=d.bx-d.ax,dz=d.bz-d.az,L=dx*dx+dz*dz||1,t=((x-d.ax)*dx+(z-d.az)*dz)/L,m=.6/Math.sqrt(L);if(t<-m||t>1+m)continue;const c=clamp(t,0,1);if(Math.hypot(d.ax+dx*c-x,d.az+dz*c-z)>d.half+.05)continue;const h=d.ay+(d.by-d.ay)*c;if(h<=y+1.3&&(h>best||best>y+1.3)){best=h;deck=d}}
    return{y:best,deck}}
  /** Distances in metres to layer edges at a point, positive inside: {road,paved,green,cobble,bike,sand}. */
  maskAt(x,z){const tx=Math.floor((x-this.x0)/1000),tz=Math.floor((z-this.z0)/1000),m=this.masks.get(tx+'_'+tz);if(!m)return null;const u=Math.floor(x-this.x0-tx*1000)+1,v=Math.floor(z-this.z0-tz*1000)+1,o=(v*1002+u)*4,o2=o+1002*1002*4,f=k=>(m[k]-128)*6/127;return{road:this.flat?.has((Math.floor((z-this.z0)/2))*6000+Math.floor((x-this.x0)/2))?Math.min(f(o),-3):f(o),paved:f(o+1),green:f(o+2),cobble:f(o2),bike:f(o2+1),sand:f(o2+2)}}
  // ---- things to bump into: line pieces in 8 m cells
  addWall(ax,az,bx,bz,y0,y1){const w=[ax,az,bx,bz,y0,y1],s=this.solid;const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/4));let last=-1;for(let i=0;i<=n;i++){const k=Math.floor((ax+(bx-ax)*i/n)/8)*16384+Math.floor((az+(bz-az)*i/n)/8);if(k===last)continue;last=k;let l=s.get(k);if(!l)s.set(k,l=[]);l.push(w)}}
  /** Four low walls round a turned rectangle, w and d from its middle. */
  addBox(x,z,yaw,w,d,y0,y1){const c=Math.cos(yaw),s=Math.sin(yaw),P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w*c+v*d*s,z-u*w*s+v*d*c]);P.forEach((p,i)=>this.addWall(...p,...P[(i+1)%4],y0,y1))}
  /** A round post, trunk or lamp. */
  addPost(x,z,r,y0,y1){this.addWall(x-r*.7,z-r*.7,x+r*.7,z+r*.7,y0,y1);this.addWall(x-r*.7,z+r*.7,x+r*.7,z-r*.7,y0,y1)}
  _walls(skip=()=>false){const w=this.walls;for(let k=0;k<w.k.length;k++)for(let i=w.off[k];i<w.off[k+1]-1;i++){const f=j=>[w.p[j*2]*w.scale+w.x0,w.p[j*2+1]*w.scale+w.z0],[ax,az]=f(i),[bx,bz]=f(i+1),y=this.heightAt((ax+bx)/2,(az+bz)/2);if(!skip((ax+bx)/2,(az+bz)/2))this.addWall(ax,az,bx,bz,y-3,y+1.2)}}
  /** For many questions about one small area: a quick test (x,z,y,r) whether a circle touches a wall, good within R metres of x,z. */
  around(x,z,R){const l=new Set;for(let a=Math.floor((x-R)/8)-1;a<=Math.floor((x+R)/8)+1;a++)for(let b=Math.floor((z-R)/8)-1;b<=Math.floor((z+R)/8)+1;b++)for(const w of this.solid.get(a*16384+b)||[])if(Math.min(w[0],w[2])<x+R&&Math.max(w[0],w[2])>x-R&&Math.min(w[1],w[3])<z+R&&Math.max(w[1],w[3])>z-R)l.add(w);const L=[...l];
    return(x,z,y,r)=>{for(const w of L){if(y>w[5]-.15||y+1.6<w[4])continue;const dx=w[2]-w[0],dz=w[3]-w[1],t=clamp(((x-w[0])*dx+(z-w[1])*dz)/(dx*dx+dz*dz||1),0,1),ex=x-w[0]-dx*t,ez=z-w[1]-dz*t;if(ex*ex+ez*ez<r*r)return true}return false}}
  /** Push a circle of radius r at height y out of walls. Returns {x,z,hit,nx,nz}. */
  collide(x,z,y,r=.4){let hit=false,nx=0,nz=0;for(let pass=0;pass<3;pass++){let any=false;const ca=Math.floor(x/8),cb=Math.floor(z/8);
      for(let a=ca-1;a<=ca+1;a++)for(let b=cb-1;b<=cb+1;b++){const l=this.solid.get(a*16384+b);if(!l)continue;for(const w of l){if(y>w[5]-.15||y+1.6<w[4])continue;const dx=w[2]-w[0],dz=w[3]-w[1],L=dx*dx+dz*dz||1,t=clamp(((x-w[0])*dx+(z-w[1])*dz)/L,0,1),ex=x-w[0]-dx*t,ez=z-w[1]-dz*t,d=Math.hypot(ex,ez);if(d<r){const q=d>1e-4?1/d:0;const mx=q?ex*q:-dz/Math.sqrt(L),mz=q?ez*q:dx/Math.sqrt(L);x+=mx*(r-d+.001);z+=mz*(r-d+.001);nx=mx;nz=mz;any=hit=true}}}
      if(!any)break}return{x,z,hit,nx,nz}}
}
