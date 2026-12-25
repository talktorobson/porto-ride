// The page's end of the worker: ask for routes and map tiles, keep the tiles that were drawn.
export class Atlas{
  constructor(G){this.G=G;this.wait=new Map();this.id=0;this.tiles=new Map();this.stamp=0;this.streets=[];this.ready=false;this.pictures=false;this.w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    this.w.onmessage=e=>{const f=this.wait.get(e.data.id);this.wait.delete(e.data.id);if(e.data.error)console.error('map worker',e.data.error);f?.(e.data)};this.w.onerror=e=>console.error('map worker',e.message)}
  ask(m,move=[]){return new Promise(r=>{const id=++this.id;this.wait.set(id,r);this.w.postMessage({...m,id},move)})}
  async start(){const W=this.G.world,n=W.net,t=W.t,tw=(t.w+1)/2,th=(t.h+1)/2,H=new Float32Array(tw*th),net={};for(let j=0;j<th;j++)for(let i=0;i<tw;i++)H[j*tw+i]=W.H[j*2*t.w+i*2]*t.scale+t.offset;   // the map draws from every second corner
    for(const k of['px','pz','py','off','cls','fl','lv','w','name'])net[k]=n[k].slice();net.names=n.names;net.count=n.count;
    const p=this.ask({type:'init',net,H,W:{x0:W.x0,z0:W.z0,w:W.w,h:W.h,tw,th,cell:t.cell*2},tiles:W.index.tiles},[H.buffer,...Object.values(net).filter(a=>a.buffer).map(a=>a.buffer)]);
    const q=this.ask({type:'pictures'});q.then(()=>this.pictures=true);this.streets=(await p).streets||[];this.ready=true;return this}
  route(a,b,mode){return this.ask({type:'route',a,b,mode}).then(m=>m.route)}
  snap(list){return this.ask({type:'snap',list}).then(m=>m.snaps||[])}
  /** A tile picture, or null while it is being drawn. */
  tile(scale,x,z,want=true){const k=scale+'/'+x+'/'+z;let t=this.tiles.get(k);if(t){t.used=++this.stamp;return t.bmp}if(!want||!this.pictures||this.hold||this.flying>10)return null;t={bmp:null,used:++this.stamp};this.tiles.set(k,t);this.flying=(this.flying||0)+1;
    this.ask({type:'tile',scale,x,z}).then(m=>{this.flying--;if(m.bmp){t.bmp=m.bmp;this.fresh=true}else this.tiles.delete(k)});
    if(this.tiles.size>110){const old=[...this.tiles].filter(([,v])=>v.bmp).sort((a,b)=>a[1].used-b[1].used).slice(0,25);for(const[q,v]of old){v.bmp.close();this.tiles.delete(q)}}return null}
  /** Draw the map under a context whose transform is already in metres. view: box in metres; px: device pixels a metre. */
  draw(q,view,px,min=1/32){const scale=Math.max(min,Math.min(4,2**Math.ceil(Math.log2(px)-.25))),size=512/scale;let whole=true;
    const x0=Math.floor(view[0]/size),x1=Math.floor(view[2]/size),z0=Math.floor(view[1]/size),z1=Math.floor(view[3]/size);
    for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const t=this.tile(scale,a,b);const e=.5/px;if(t){q.drawImage(t,a*size,b*size,size+e,size+e);continue}whole=false;
      for(let s=scale/2,k=1;s>=min;s/=2,k++){const S=512/s,pa=Math.floor(a*size/S+1e-6),pb=Math.floor(b*size/S+1e-6),p=this.tile(s,pa,pb,s<=1/16);if(p){const f=1<<k,u=512/f;q.drawImage(p,(a-pa*f)*u,(b-pb*f)*u,u,u,a*size,b*size,size+e,size+e);break}}}
    return whole}
}
