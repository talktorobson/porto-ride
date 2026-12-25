// Off the main thread: the street graph, and the map pictures (square tiles in metres, drawn from the same data as the city).
import {Graph,streets} from './route.js';
import {loadPack,bytes} from '../../lib.js';
let n,G,W,H,shade,layers={},tiles=null,houses=new Map(),segGrid=new Map(),shore;
const PX=512,K=1000;
const C={land:'#ebe5d9',sea:'#9cc3d3',shore:'#7fabc0',green:'#c9d8ad',sand:'#efdcb0',paved:'#f6f1e6',house:'#dad0c1',houseLine:'#c6b9a7',case:'#d3c8b7',road:'#ffffff',main:'#fdeecb',mainCase:'#e0c68e',way:'#ef9f8a',wayCase:'#d98570',path:'#cbbca6',steps:'#c9a68c',bike:'#3b8f79'};
/** Areas where a grid of numbers passes a level, as clean shapes, one list a square kilometre. below: keep what lies under the level. */
function contour(v,w,h,cell,x0,z0,level,below){const out=new Map(),val=(i,j)=>below?level-v(i,j):v(i,j)-level;
  const N=Math.round(K/cell);
  for(let bj=0;bj*N<h-1;bj++)for(let bi=0;bi*N<w-1;bi++){const P=[];
    for(let j=bj*N;j<Math.min(h-1,bj*N+N);j++){let run=-1;const z=z0+j*cell,i1=Math.min(w-1,bi*N+N);
      for(let i=bi*N;i<=i1;i++){let a,b,c,d,full=false;if(i<i1){a=val(i,j);b=val(i+1,j);c=val(i+1,j+1);d=val(i,j+1);full=a>0&&b>0&&c>0&&d>0}
        if(full){if(run<0)run=i;continue}if(run>=0){const q=x0+run*cell,r=x0+i*cell;P.push([q,z,r,z,r,z+cell,q,z+cell]);run=-1}
        if(i===i1||a<=0&&b<=0&&c<=0&&d<=0)continue;const x=x0+i*cell,q=[],e=(u,ux,uz,t,tx,tz)=>{if(u>0)q.push(ux,uz);if(u>0!==t>0){const f=u/(u-t);q.push(ux+(tx-ux)*f,uz+(tz-uz)*f)}};
        e(a,x,z,b,x+cell,z);e(b,x+cell,z,c,x+cell,z+cell);e(c,x+cell,z+cell,d,x,z+cell);e(d,x,z+cell,a,x,z);if(q.length>5)P.push(q)}}
    if(P.length){const p=new Path2D;for(const q of P){p.moveTo(q[0],q[1]);for(let k=2;k<q.length;k+=2)p.lineTo(q[k],q[k+1]);p.closePath()}out.set(bi+','+bj,p)}}
  return out}
async function prepare(over){
  const g=new OffscreenCanvas(over.width,over.height),q=g.getContext('2d',{willReadFrequently:true});q.drawImage(over,0,0);const w=over.width,h=over.height/2,d=q.getImageData(0,0,w,h*2).data;over.close();
  const at=(c,o)=>(i,j)=>d[((j+o)*w+i)*4+c],c=W.w/w;
  layers.green=contour(at(2,0),w,h,c,W.x0+c/2,W.z0+c/2,128);layers.paved=contour(at(1,0),w,h,c,W.x0+c/2,W.z0+c/2,140);layers.sand=contour(at(2,h),w,h,c,W.x0+c/2,W.z0+c/2,128);
  const{tw,th,cell}=W;layers.sea=contour((i,j)=>H[j*tw+i],tw,th,cell,W.x0,W.z0,1.15,true);
  // soft relief, sun from the north-west as on every paper map
  const f=4,sw=Math.floor(tw/f),sh=Math.floor(th/f),im=new ImageData(sw,sh);for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){const y=(a,b)=>H[Math.min(th-1,Math.max(0,(j+b)*f))*tw+Math.min(tw-1,Math.max(0,(i+a)*f))],dx=(y(1,0)-y(-1,0))/(2*f*cell),dz=(y(0,1)-y(0,-1))/(2*f*cell),s=(dx+dz)*1.5,k=(j*sw+i)*4;if(H[j*f*tw+i*f]<1.2)continue;const t=s>0;im.data[k]=t?74:255;im.data[k+1]=t?60:250;im.data[k+2]=t?50:235;im.data[k+3]=Math.min(48,Math.abs(s)*170)}
  shade=new OffscreenCanvas(sw,sh);shade.getContext('2d').putImageData(im,0,0);
  for(let s=0;s<n.count;s++)for(const k of new Set(boxes(s))){let l=segGrid.get(k);if(!l)segGrid.set(k,l=[]);l.push(s)}}
function*boxes(s){for(let i=n.off[s];i<n.off[s+1]-1;i++){const m=12,a0=Math.floor((Math.min(n.px[i],n.px[i+1])-m)/250),a1=Math.floor((Math.max(n.px[i],n.px[i+1])+m)/250),b0=Math.floor((Math.min(n.pz[i],n.pz[i+1])-m)/250),b1=Math.floor((Math.max(n.pz[i],n.pz[i+1])+m)/250);for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++)yield a*4096+b}}
const housesFile=()=>housesFile.p??=fetch(new URL('../../../world/houses.json',import.meta.url)).then(r=>r.json());
async function house(tx,tz){const k=tx+'_'+tz;if(!houses.has(k))houses.set(k,(async()=>{const p=new Path2D;if(!tiles.has(k))return p;const d=await loadPack(bytes((await housesFile())[k]));let v=0;for(const r of d.ring){for(let i=0;i<r;i++,v++){const x=d.vx[v]*d.scale+d.x,z=d.vz[v]*d.scale+d.z;i?p.lineTo(x,z):p.moveTo(x,z)}p.closePath()}return p})().catch(()=>new Path2D));return houses.get(k)}
// class: [colour, casing, least width in pixels, from which scale, order]
const STY={0:[C.way,C.wayCase,2.2,0,9],1:[C.way,C.wayCase,2,0,8],2:[C.main,C.mainCase,1.7,0,7],3:[C.main,C.mainCase,1.3,0,6],4:[C.road,C.case,1.1,.06,5],5:[C.road,C.case,.8,.12,4],7:[C.road,C.case,.8,.12,4],6:[C.road,C.case,.7,.12,3],8:[C.road,C.case,.5,.25,2],9:[C.paved,C.case,.8,.12,1],13:[C.path,null,.7,.5,0],12:[C.path,null,.7,.5,0],11:[C.path,null,.7,.5,0],15:[C.path,null,.7,.5,0],14:[C.steps,null,.9,.5,0],10:[C.bike,null,1.1,.06,10]};
async function tile(scale,tx,tz){const size=PX/scale,x0=tx*size,z0=tz*size,c=new OffscreenCanvas(PX,PX),q=c.getContext('2d',{alpha:false});
  q.fillStyle=C.land;q.fillRect(0,0,PX,PX);q.setTransform(scale,0,0,scale,-x0*scale,-z0*scale);
  const ks=(o,m=0)=>{const l=[];for(let a=Math.floor((x0-m-o[0])/K);a<=Math.floor((x0+size+m-o[0])/K);a++)for(let b=Math.floor((z0-m-o[1])/K);b<=Math.floor((z0+size+m-o[1])/K);b++)l.push([a,b]);return l};
  const lay=(k,col,o)=>{const p=new Path2D;let any=false;for(const[a,b]of ks(o)){const r=layers[k].get(a+','+b);if(r){p.addPath(r);any=true}}if(any){q.fillStyle=col;q.fill(p)}},o=[W.x0,W.z0],o2=[W.x0+2,W.z0+2];
  lay('green',C.green,o2);lay('paved',C.paved,o2);lay('sand',C.sand,o2);
  q.imageSmoothingQuality='high';q.drawImage(shade,W.x0-10,W.z0-10,shade.width*20,shade.height*20);lay('sea',C.sea,o);
  // the open sea goes on beyond the data
  q.fillStyle=C.sea;if(x0<W.x0)q.fillRect(x0,z0,W.x0-x0+1,size);
  if(scale>=.5){const l=await Promise.all(ks(o,30).map(([a,b])=>house(a,b)));q.fillStyle=C.house;q.strokeStyle=C.houseLine;q.lineWidth=.8/scale;for(const p of l){q.fill(p,'evenodd');if(scale>=1)q.stroke(p)}}
  const set=new Set;for(let a=Math.floor(x0/250);a<=Math.floor((x0+size)/250);a++)for(let b=Math.floor(z0/250);b<=Math.floor((z0+size)/250);b++)for(const s of segGrid.get(a*4096+b)||[]){const t=STY[n.cls[s]];if(t&&scale>=t[3]*.99&&!(scale<.5&&n.fl[s]&(32|64))&&!(n.fl[s]&(8|16)&&scale<1))set.add(s)}
  const groups=new Map();for(const s of set){const cl=n.cls[s],w=Math.max(STY[cl][2]/scale,(cl===10?2:cl===14?2:cl>10&&cl!==9?1.2:n.w[s]/10*.92)),W2=Math.round(w*10)/10;
    let br=0;for(let i=n.off[s];i<n.off[s+1]-1;i++){const b=n.lv[i]&1,t=n.lv[i]&2&&n.lv[i+1]&2,k=cl+'|'+W2+'|'+(b?1:0)+'|'+(t?1:0);let g=groups.get(k);if(!g)groups.set(k,g={cl,w:W2,b,t,p:new Path2D,last:-1});if(g.last!==i||g.s!==s)g.p.moveTo(n.px[i],n.pz[i]);g.p.lineTo(n.px[i+1],n.pz[i+1]);g.last=i+1;g.s=s}}
  const L=[...groups.values()].sort((a,b)=>STY[a.cl][4]-STY[b.cl][4]);q.lineJoin='round';
  for(const up of[0,1]){const l=L.filter(g=>(g.b?1:0)===up);
    for(const g of l){if(!STY[g.cl][1]||g.t)continue;if(scale<.12&&!g.b)continue;q.lineCap=up?'butt':'round';q.strokeStyle=STY[g.cl][1];q.lineWidth=g.w+(up?2.4:1.5)/scale;q.stroke(g.p)}
    for(const g of l){q.lineCap=g.cl===14?'butt':'round';q.globalAlpha=g.t?.35:1;q.strokeStyle=STY[g.cl][0];q.lineWidth=g.w;if(g.cl===14)q.setLineDash([.9,.7]);q.stroke(g.p);q.setLineDash([]);q.globalAlpha=1}}
  return c.transferToImageBitmap()}
const jobs=[];let busy=false;
async function pump(){if(busy)return;busy=true;while(jobs.length){const m=jobs.pop();try{const b=await tile(m.scale,m.x,m.z);postMessage({id:m.id,bmp:b},[b])}catch(e){postMessage({id:m.id,error:String(e.stack||e)})}await new Promise(r=>setTimeout(r))}busy=false}
onmessage=async e=>{const m=e.data;try{
  if(m.type==='init'){n=m.net;H=m.H;W=m.W;tiles=new Set(m.tiles.map(t=>t.join('_')));G=new Graph(n);postMessage({id:m.id,streets:streets(n)})}
  else if(m.type==='pictures'){await prepare(await createImageBitmap(await(await fetch(new URL('../../../world/over.webp',import.meta.url))).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));postMessage({id:m.id,ok:1})}
  else if(m.type==='route')postMessage({id:m.id,route:G.route(m.a[0],m.a[1],m.a[2],m.b[0],m.b[1],m.b[2],m.mode)});
  else if(m.type==='snap')postMessage({id:m.id,snaps:m.list.map(([x,z])=>G.snap(x,z))});
  else if(m.type==='tile'){jobs.push(m);pump()}
}catch(err){postMessage({id:m.id,error:String(err.stack||err)})}};
