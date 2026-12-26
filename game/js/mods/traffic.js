// Cars that drive the street graph, cars that are parked, the wooden tram and the metro.
import {Flock,sees} from './kit.js';
import {models,vehicleMaterial,contact,tram,metro,atlas} from './vehicles.js';
import {plateFor} from './plates.js';
import {rng,hash2,clamp} from '../lib.js';
import {housesAt} from './site.js';
import {line} from '../lines.js';
import {shows} from './signals.js';
// what the Portuguese drive: white, greys, black, some blue and red
const PAINT=[[238,238,234],[240,240,238],[232,232,228],[166,170,174],[190,193,196],[118,122,127],[86,90,95],[58,61,65],[26,27,30],[34,35,39],[34,52,104],[58,96,150],[150,20,16],[112,18,24],[186,172,146],[66,92,78],[196,112,28],[112,160,178]];
// kind: [weight driving, weight parked]
const MIX={leon:[18,18],c3:[13,18],mini:[7,9],a2:[8,11],bmw:[8,8],prius:[13,5],etron:[9,9],t2:[2,3],van:[7,8],cargo:[5,5],scooter:[10,0],bus:[5,0]};
// which far shape stands in for a kind
const FAR={leon:'leon',c3:'leon',mini:'leon',a2:'leon',prius:'leon',bmw:'etron',etron:'etron',t2:'cargo',van:'cargo',cargo:'cargo',scooter:'scooter',bus:'bus'};
export async function init(G){
  const {world:W,scene,ride}=G,N=W.net,R=W.rails,map=atlas(),mat=vehicleMaterial(map),clear2=vehicleMaterial(map,true),rnd=rng(G.still?11:Date.now()&65535),pause=()=>new Promise(r=>setTimeout(r));
  const F={},D={};// flocks of each kind: [near, middle, far, windows], and sizes
  const lay=(n,g,wb,rad,half)=>{D[n]={hw:half[0],hl:half[1],wb,r:rad}};
  const M=await models(new URL('../../assets/vehicles/models.json',import.meta.url).href,pause),far={};
  for(const n in M){const g=M[n],few=n==='bus'?4:10;lay(n,g,g.wb,g.r,g.half);if(FAR[n]===n)far[n]=new Flock(scene,g.far,mat,n==='bus'?10:120,{shadow:false,receive:false});
    F[n]=[new Flock(scene,g.near,mat,few,{dents:true}),new Flock(scene,g.mid,mat,n==='bus'?6:36,{shadow:!G.touch,dents:true}),null,g.glass?new Flock(scene,g.glass,clear2,few,{shadow:false,dents:true}):null];if(F[n][3])F[n][3].mesh.renderOrder=1;await pause()}
  for(const n in M){F[n][2]=far[FAR[n]];D[n].fs=D[n].hl/D[FAR[n]].hl}
  for(const[n,f,a,b]of[['tram',tram,3,6],['cab',(l,p)=>metro(true,l,p),4,12],['mid',(l,p)=>metro(false,l,p),6,24]]){const g=f(0),h=f(1);lay(n,g,g.userData.wb,g.userData.r,g.userData.half);D[n].rail=1;const m=new Flock(scene,h,mat,b,{shadow:!G.touch});const w=new Flock(scene,f(0,1),clear2,a,{shadow:false});w.mesh.renderOrder=1;F[n]=[new Flock(scene,g,mat,a),m,m,w];await pause()}
  const cs=contact(),SH=new Flock(scene,cs.geometry,cs.material,G.touch?60:130,{shadow:false,receive:false});SH.mesh.renderOrder=-1;const NO=[0,0,0];
  // metres to the near shape, to the middle one, and to the end of the soft shade
  const NEAR=G.touch?9:17,MID=G.touch?34:62,SOFT=G.touch?55:110,RAIL=G.touch?26:48,ALL=[...new Set(Object.values(F).flat()),SH].filter(Boolean);
  // ---- a graph with real junctions out of the street pieces
  function graph(count,off,X,Z,ok,oneway,cut=1e9){const key=i=>Math.round(X(i)*5+50000)*131072+Math.round(Z(i)*5+50000),node=new Map(),E=[],ids=[];
    for(let s=0;s<count;s++)if(ok(s)){ids.push(s);for(const i of[off[s],off[s+1]-1])if(!node.has(key(i)))node.set(key(i),{x:X(i),z:Z(i),out:[],deg:0});let q=0;for(let i=off[s]+1;i<off[s+1]-1;i++){q+=Math.hypot(X(i)-X(i-1),Z(i)-Z(i-1));if(q>cut){q=0;if(!node.has(key(i)))node.set(key(i),{x:X(i),z:Z(i),out:[],deg:0})}}}
    for(const s of ids){let a=off[s];for(let i=a+1;i<off[s+1];i++){const n=node.get(key(i));if(!n)continue;const m=node.get(key(a));let L=0;for(let j=a;j<i;j++)L+=Math.hypot(X(j+1)-X(j),Z(j+1)-Z(j));if(L>.5){const e={s,a,b:i,L,n0:m,n1:n,ow:oneway(s),id:E.length};E.push(e);m.deg++;n.deg++;if(e.ow!==2)m.out.push({e,d:1});if(e.ow!==1)n.out.push({e,d:-1})}a=i}}
    return{E,node}}
  const tun=new Set;for(let s=0;s<N.count;s++)for(let i=N.off[s];i<N.off[s+1];i++)if(N.lv[i]&2){tun.add(s);break}
  const drive=graph(N.count,N.off,i=>N.px[i],i=>N.pz[i],s=>{const c=N.cls[s];return c>=2&&c<=7&&!tun.has(s)&&!(N.fl[s]&(8|16))&&N.w[s]>=28},s=>N.fl[s]&3);
  await pause();
  const rail=k=>graph(R.cls.length,R.off,i=>R.p[i*2],i=>R.p[i*2+1],s=>R.cls[s]===k,()=>0,180),tramNet=rail(1),metroNet=rail(2);
  const grid=(E,X,Z)=>{const m=new Map();for(const e of E){const seen=new Set;for(let i=e.a;i<=e.b;i++){const k=Math.floor(X(i)/100)*4096+Math.floor(Z(i)/100);if(!seen.has(k)){seen.add(k);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(e)}}}return m};
  const cells=grid(drive.E,i=>N.px[i],i=>N.pz[i]);
  // where rails and zebra crossings lie, in 4 m cells: nobody parks there
  const keep=new Set,mark=(x,z)=>keep.add(Math.floor(x/4)*16384+Math.floor(z/4)),line=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2)||1;for(let i=0;i<=n;i++)mark(ax+(bx-ax)*i/n,az+(bz-az)*i/n)};
  for(let s=0;s<N.count;s++)if(N.fl[s]&8)for(let i=N.off[s];i<N.off[s+1]-1;i++)line(N.px[i],N.pz[i],N.px[i+1],N.pz[i+1]);
  for(let s=0;s<R.cls.length;s++)if(R.cls[s]>0&&R.cls[s]<3)for(let i=R.off[s];i<R.off[s+1]-1;i++)if(!(R.lv[i]&2))line(R.p[i*2],R.p[i*2+1],R.p[i*2+2],R.p[i*2+3]);
  const clear=(x,z,r)=>{for(let a=Math.floor((x-r)/4);a<=Math.floor((x+r)/4);a++)for(let b=Math.floor((z-r)/4);b<=Math.floor((z+r)/4);b++)if(keep.has(a*16384+b))return false;return true};
  await pause();
  // ---- how a street is shared: parking places and driving lanes, metres right of the drawn direction
  function share(e){if(e.sh)return e.sh;const s=e.s,w=N.w[s]/10,c=N.cls[s],one=e.ow,h=hash2(s,7)&1?1:-1,o={R:0,L:0,f:0,b:0};
    if(one){if(w>=7.2&&c>3){o.R=o.L=1}else if(w>=4.7&&c>2){if(h>0)o.R=1;else o.L=1}o.f=o.b=(o.L-o.R)*1.0;if(!o.R&&!o.L&&w>6)o.f=w/4,o.b=-w/4}
    else{if(w>=9&&c>2)o.R=o.L=1;else if(w>=5.8&&c>3){if(h>0)o.R=1;else o.L=1}const lo=-w/2+(o.L?2:0),hi=w/2-(o.R?2:0),m=(lo+hi)/2;if(hi-lo<4.3){o.nar=h;o.f=o.b=m}else{const q=Math.max(1.08,(hi-lo)/4);o.f=m+q;o.b=m-q}}
    return e.sh=o}
  // ---- no lane may run through a house, a lodge or a garden wall: each piece of street is tried once, when its square is loaded
  const pip=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  function tight(x,z,y,r){if(Math.abs(x+77)<4&&Math.abs(z-433)<5)return true; /* a garden wall of the map stands across the road here */if(W.collide(x,z,y+.55,r).hit||W.collide(x,z,y-.9,.6).hit)return true;const l=G.footprints;if(l)for(let i=0;i<l.length;i++){const f=l[i];if(Math.abs(x-f.x)<f.r&&Math.abs(z-f.z)<f.r&&y<f.top&&pip(f.p,x,z))return true}const h=housesAt(G,x,z);for(let i=0;i<h.length;i++)if(h[i].mh<2.4&&y<h[i].ground+h[i].H&&pip(h[i].ring,x,z))return true;return false}
  function open(e){const o=share(e);if(e.op!==undefined)return e.op;const m=(e.a+e.b)>>1;if(!W.maskAt(N.px[e.a],N.pz[e.a])||!W.maskAt(N.px[e.b],N.pz[e.b])||Math.hypot(N.px[m]-ride.pos.x,N.pz[m]-ride.pos.z)>400)return true;
    const run=off=>{for(let i=e.a;i<e.b;i++){const ax=N.px[i],az=N.pz[i],dx=N.px[i+1]-ax,dz=N.pz[i+1]-az,L=Math.hypot(dx,dz)||1e-6,n=Math.ceil(L/2);for(let k=0;k<=n;k++){const t=k/n,x=ax+dx*t-dz/L*off,z=az+dz*t+dx/L*off,y=W.surfaceAt(x,z,N.py[i]+(N.py[i+1]-N.py[i])*t+.6).y;if(tight(x,z,y,.98))return false}}return true};
    let ok=true;if(e.ow!==2&&!run(o.f)){if(o.f&&run(o.f*.5))o.f*=.5;else ok=false}if(ok&&e.ow!==1&&!run(o.b)){if(o.b&&run(o.b*.5))o.b*=.5;else ok=false}return e.op=ok}
  // ---- parked cars, square by square
  const parked=new Map(),Q=100,types=k=>{let t=0;for(const n in MIX)t+=MIX[n][k];return r=>{let q=r*t;for(const n in MIX)if((q-=MIX[n][k])<0)return n;return'leon'}},pickD=types(0),pickP=types(1);
  function park(a,b){const l=cells.get(a*4096+b),out=[];
    // cars on known squares: [x,z,compass heading]
    for(const[x,z,h]of W.index.parked||[])if(Math.floor(x/Q)===a&&Math.floor(z/Q)===b){const r=rng(Math.round(x*7+z*13)>>>0),n=['leon','c3','a2','prius','bmw','mini'].filter(n=>D[n])[Math.floor(r()*6)]||'leon',P={n,d:D[n],x,z,yaw:-h*Math.PI/180,parked:true,c:PAINT[Math.floor(r()*PAINT.length)],pic:plateFor(n,r()),spin:r()*6,st:0,v:0,vx:0,vz:0,brake:0};pose(P);out.push(P)}
    if(!l)return out;
    for(const e of l){const o=share(e);if(!o.R&&!o.L)continue;const w=N.w[e.s]/10,r=rng(e.id*31+5);
      for(const sd of[1,-1]){if(!(sd>0?o.R:o.L))continue;const full=.55+r()*.4;let next=e.n0.deg>2?7.5:3,at=0;const stop=e.L-(e.n1.deg>2?7.5:3);
        for(let i=e.a;i<e.b;i++){const ax=N.px[i],az=N.pz[i],dx=N.px[i+1]-ax,dz=N.pz[i+1]-az,L=Math.hypot(dx,dz)||1e-6,ux=dx/L,uz=dz/L;
          while(next<at+L){const n=pickP(r()),d=D[n],mid=next+d.hl;const q=r(),jit=r();next+=d.hl*2+.55+r()*.7;if(mid>stop-d.hl)break;if(q>full){next-=r()*2;continue}const t=mid-at;if(t<-.5||t>L+.5)continue;
            const off=sd*(w/2-d.hw-.12-jit*.1),x=ax+ux*t-uz*off,z=az+uz*t+ux*off;if(Math.floor(x/Q)!==a||Math.floor(z/Q)!==b)continue;
            if(N.lv[i]&3||!clear(x,z,2.4))continue;const y=W.heightAt(x,z);if(y<W.level+.6)continue;
            let bad=false;for(const[p,c]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+ux*d.hl*p-uz*d.hw*c,Z=z+uz*d.hl*p+ux*d.hw*c,k=W.maskAt(X,Z);if(!k||k.road<-.12)bad=true;}
            if(bad||W.collide(x,z,y+.4,d.hw+.1).hit)continue;
            const ns=W.nearestStreet(x+uz*sd*.2,z-ux*sd*.2,6);if(ns&&ns.seg!==e.s&&(ns.dist<Math.abs(off)-.6||N.cls[ns.seg]<=7&&ns.dist<2.7)||crosses(x,z,ux,uz,d.hl,e.s))continue;
            if(out.some(p=>Math.hypot(p.x-x,p.z-z)<p.d.hl+d.hl-.4&&Math.abs((p.x-x)*uz-(p.z-z)*ux)<1.9))continue;
            const dir=e.ow===2||!e.ow&&sd<0?-1:1,yaw=Math.atan2(-ux*dir,-uz*dir)+(jit-.5)*.03,P={n,d,x,z,yaw,parked:true,c:PAINT[Math.floor(r()*PAINT.length)],pic:plateFor(n,r()),spin:r()*6,st:(r()-.5)*.3,v:0,vx:0,vz:0,brake:0};
            if(n==='van'||n==='cargo')P.c=r()<.7?PAINT[Math.floor(r()*3)]:P.c;pose(P);out.push(P)}
          at+=L}}}
    return out}
  /** Would a car parked here stand in the lane of another street? */
  function crosses(x,z,ux,uz,hl,own){const L=W.segCells.get(Math.floor(x/50)*4096+Math.floor(z/50))||[];for(let q=0;q<L.length;q+=2){const s=L[q],i=L[q+1];if(s===own||N.cls[s]>7||N.lv[i]&3)continue;const ax=N.px[i],az=N.pz[i],dx=N.px[i+1]-ax,dz=N.pz[i+1]-az,l=dx*dx+dz*dz||1,w=Math.min(2.5,N.w[s]/20+.5);
      for(const k of[-hl,0,hl]){const X=x+ux*k,Z=z+uz*k,t=((X-ax)*dx+(Z-az)*dz)/l;if(t>=0&&t<=1&&Math.hypot(ax+dx*t-X,az+dz*t-Z)<w)return true}}return false}
  /** Height, pitch and roll from the ground under the wheels. */
  function pose(c,deck=null){const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),b=c.d.wb/2,h=(x,z)=>W.surfaceAt(x,z,(deck!==null?deck:W.heightAt(x,z))+.9).y,f=h(c.x+fx*b,c.z+fz*b),r=h(c.x-fx*b,c.z-fz*b),q=c.d.hw*.8,le=h(c.x+fz*q,c.z-fx*q),ri=h(c.x-fz*q,c.z+fx*q);c.y=(f+r)/2;c.p=Math.atan2(f-r,c.d.wb);c.ro=Math.atan2(ri-le,2*q)}
  // ---- driving: a leg is one street with its lane, then the bend into the next
  const YAW=Math.PI*2,turnBy=(a,b)=>{let d=(b-a)%YAW;if(d>Math.PI)d-=YAW;if(d<-Math.PI)d+=YAW;return d};
  function laneOf(e,d,railed){const p=[];const off=railed?0:d>0?share(e).f:-share(e).b,X=railed?i=>R.p[i*2]:i=>N.px[i],Z=railed?i=>R.p[i*2+1]:i=>N.pz[i],Y=railed?i=>R.h[i]:i=>N.py[i],V=railed?R.lv:N.lv,n=e.b-e.a+1;
    for(let k=0;k<n;k++){const i=d>0?e.a+k:e.b-k,i0=d>0?Math.max(e.a,i-1):Math.min(e.b,i+1),i1=d>0?Math.min(e.b,i+1):Math.max(e.a,i-1);const l=Math.hypot(X(i1)-X(i0),Z(i1)-Z(i0))||1,ux=(X(i1)-X(i0))/l,uz=(Z(i1)-Z(i0))/l;p.push([X(i)-uz*off,Z(i)+ux*off,Y(i),V[i]])}return p}
  function cutEnds(p,a,b){let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);a=Math.min(a,L*.42);b=Math.min(b,L*.42);const at=s=>{let q=0;for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(q+l>=s){const t=l?(s-q)/l:0,A=p[i-1],B=p[i];return[[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t,A[3]&B[3]],i]}q+=l}return[p[p.length-1],p.length-1]};const[A,i]=at(a),[B,j]=at(L-b);return[A,...p.slice(i,j),B]}
  const trim=(e,n,railed)=>railed?.6:n.deg>2?Math.max(3,N.w[e.s]/20+2.6):1.2;
  function choose(c){const n=c.d1>0?c.e.n1:c.e.n0,l=n.out.filter(o=>o.e!==c.e&&(c.n!=='bus'||N.cls[o.e.s]<=5&&N.w[o.e.s]>=55));const p=c.lane,q=p[p.length-1],o=p[p.length-2]||p[0],h=Math.atan2(-(q[0]-o[0]),-(q[1]-o[1]));let tot=0;const w=l.map(o=>{const e=o.e,X=c.railed?i=>R.p[i*2]:i=>N.px[i],Z=c.railed?i=>R.p[i*2+1]:i=>N.pz[i],i=o.d>0?e.a:e.b,j=i+o.d,t=Math.abs(turnBy(h,Math.atan2(-(X(j)-X(i)),-(Z(j)-Z(i)))));const k=c.railed?(t<.7?1:0):t>2.6?.0:t<.5?3:1;const v=k===0?0:k*(c.railed?1:open(e)&&!(e.sh.nar&&e.sh.nar!==o.d)?[0,0,5,5,4,2,.6,1.5][N.cls[e.s]]:0);tot+=v;return v});if(tot<=0)return null;let r=rnd()*tot;for(let i=0;i<l.length;i++)if((r-=w[i])<0)return l[i];return null}
  const lim=[0,0,13,12.5,11,8.5,5,8.5];
  function track(c,pts,top){ // add points with distance, bend speed and height
    for(const p of pts){const k=c.path,l=k[k.length-1],d=l?Math.hypot(p[0]-l.x,p[1]-l.z):0;if(l&&d<.05)continue;const deck=p[3]&1;k.push({x:p[0],z:p[1],y:deck?(c.railed?p[2]:W.surfaceAt(p[0],p[1],p[2]+.9).y):null,t:p[3]&2,s:l?l.s+d:0,v:top});const n=k.length;if(n>2){const a=k[n-3],b=k[n-2],e=k[n-1],t=Math.abs(turnBy(Math.atan2(b.x-a.x,b.z-a.z),Math.atan2(e.x-b.x,e.z-b.z))),R=(Math.min(b.s-a.s,6)+Math.min(e.s-b.s,6))/2/Math.max(t,1e-3);b.v=Math.min(b.v,Math.max(c.railed?2.4:2.6,Math.sqrt(2.3*R)))}}
    for(let i=c.path.length-2;i>=0;i--){const a=c.path[i],b=c.path[i+1],v=Math.sqrt(b.v*b.v+2*1.9*(b.s-a.s));if(v<a.v)a.v=v}}
  function extend(c){const o=choose(c);if(!o){c.end=true;return false}
    const e=o.e,lane=laneOf(e,o.d,c.railed),nd=c.d1>0?c.e.n1:c.e.n0,a=trim(e,nd,c.railed),far=o.d>0?e.n1:e.n0,top=c.railed?c.top:lim[N.cls[e.s]]*c.mood,next=cutEnds(lane,a,trim(e,far,c.railed));
    // bend: from the end of the old lane to the start of the new one
    const P=c.path,A=P[P.length-1],B=P[P.length-2]||A,s=next[0],t=next[1]||s;let ux=A.x-B.x,uz=A.z-B.z,l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;let vx=t[0]-s[0],vz=t[1]-s[1];l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;const g=Math.hypot(s[0]-A.x,s[1]-A.z),k=g*.42,bend=[],lv=next[0][3]&(A.y!==null?1:0),n=Math.max(2,Math.ceil(g/1.4));
    for(let i=1;i<n;i++){const q=i/n,w=1-q,a0=w*w*w,a1=3*w*w*q,a2=3*w*q*q,a3=q*q*q;bend.push([A.x*a0+(A.x+ux*k)*a1+(s[0]-vx*k)*a2+s[0]*a3,A.z*a0+(A.z+uz*k)*a1+(s[1]-vz*k)*a2+s[1]*a3,(A.y??next[0][2])*w+next[0][2]*q,lv])}
    c.e=e;c.d1=o.d;c.lane=lane;track(c,bend,Math.min(top,7));track(c,next,top);return true}
  function start(c,e,d,f){c.e=e;c.d1=d;c.path=[];c.end=false;c.lane=laneOf(e,d,c.railed);track(c,cutEnds(c.lane,trim(e,d>0?e.n0:e.n1,c.railed),trim(e,d>0?e.n1:e.n0,c.railed)),c.railed?c.top:lim[N.cls[e.s]]*c.mood);if(c.path.length<2)return false;c.s=f*c.path[c.path.length-1].s;c.i=0;while(c.path[c.path.length-1].s-c.s<70&&extend(c));place(c);return true}
  const at={x:0,z:0,y:null,t:0,v:0,ux:0,uz:0};
  function along(c,s,i=c.i){const p=c.path;while(i<p.length-2&&p[i+1].s<s)i++;while(i>0&&p[i].s>s)i--;const a=p[i],b=p[i+1],l=b.s-a.s||1,t=(s-a.s)/l;at.x=a.x+(b.x-a.x)*t;at.z=a.z+(b.z-a.z)*t;at.y=a.y===null||b.y===null?null:a.y+(b.y-a.y)*t;at.t=a.t&&b.t;at.v=a.v+(b.v-a.v)*clamp(t,0,1);at.ux=(b.x-a.x)/l;at.uz=(b.z-a.z)/l;at.i=i;return at}
  /** Stand on the path with both axles, so long ones swing as they should. */
  function place(c){const h=c.d.wb/2,b=along(c,Math.max(0,c.s-h)),bx=b.x,bz=b.z,by=b.y,f=along(c,c.s+h),dx=f.x-bx,dz=f.z-bz;c.fux=f.ux;c.fuz=f.uz;const y=Math.atan2(-dx,-dz);c.yaw=y;const lat=c.lat||0;c.x=(f.x+bx)/2+Math.cos(y)*lat;c.z=(f.z+bz)/2-Math.sin(y)*lat;c.deck=f.y!==null&&by!==null?(f.y+by)/2:null;c.st=c.railed?0:clamp(turnBy(y,Math.atan2(-f.ux,-f.uz))*1.3,-.6,.6);along(c,c.s);c.i=at.i;c.vmax=at.v;c.hid=at.t;
    if(c.railed&&c.deck!==null){c.y=c.deck;c.p=Math.atan2(f.y-by,c.d.wb);c.ro=0}else if(c.n!=='metro'){pose(c,c.deck);if(c.railed)c.ro=clamp(c.ro,-.035,.035)}c.vx=-Math.sin(y)*c.v;c.vz=-Math.cos(y)*c.v}
  let serial=0;const cars=[];const near=(x,z,r,y)=>cars.some(o=>Math.abs(o.y-y)<4&&Math.hypot(o.x-x,o.z-z)<r+o.d.hl);
  function spawn(first){const a=rnd()*6.283,d=first?18+rnd()*200:120+rnd()*110,px=ride.pos.x+Math.cos(a)*d,pz=ride.pos.z+Math.sin(a)*d,l=cells.get(Math.floor(px/100)*4096+Math.floor(pz/100));if(!l)return;
    let e=null,b=0;for(let i=0;i<5;i++){const q=l[Math.floor(rnd()*l.length)],w=rnd()*[0,0,5,5,4,2,.5,1.5][N.cls[q.s]];if(q.L>14&&w>b){b=w;e=q}}if(!e||!open(e))return;let n=pickD(rnd());if(n==='bus'&&(N.cls[e.s]>4||N.w[e.s]<62))n='leon';if(N.w[e.s]<34&&n!=='scooter')n=rnd()<.6?'c3':'mini';
    const c={n,d:D[n],c:PAINT[Math.floor(rnd()*PAINT.length)],pic:plateFor(n,rnd()),mood:.8+rnd()*.3,spin:0,v:0,brake:0,wait:0,lat:0,room:0,id:++serial,ph:rnd()*6};if(n==='prius'&&rnd()<.85){c.pic+=1000;c.c=[19,19,21]}if((n==='van'||n==='cargo')&&rnd()<.6)c.c=PAINT[0];
    const dir=e.ow===2?-1:e.ow===1?1:share(e).nar||(rnd()<.5?1:-1);if(!start(c,e,dir,.1+rnd()*.8))return;const g=Math.hypot(c.x-ride.pos.x,c.z-ride.pos.z);if(near(c.x,c.z,c.d.hl+4,c.y)||g<(first?11:90)||!first&&g<170&&sees(G,c.x,1+c.y,c.z,4))return;c.v=0;c.v=Math.min(c.vmax*.8,Math.sqrt(4*Math.max(0,redAhead(c,40)-.6)));cars.push(c)}
  // ---- the bodies that others must not run into: circles, two to a car
  const obs=G.obstacles=[],pool=[];let oc=0;const ob=(x,z,y,r,vx,vz,o)=>{const p=pool[oc]||(pool[oc]={x:0,z:0,y:0,r:0,vx:0,vz:0,o:null});oc++;p.x=x;p.z=z;p.y=y;p.r=r;p.vx=vx;p.vz=vz;p.o=o;obs.push(p)};
  const circles=c=>{const k=Math.max(2,Math.round(c.d.hl*2/2.3)),fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),r=c.d.hw+.08;for(let i=0;i<k;i++){const t=(i/(k-1)*2-1)*(c.d.hl-r);ob(c.x+fx*t,c.z+fz*t,c.y,r,c.vx||0,c.vz||0,c)}};
  /** Free metres ahead on the path. */
  function ahead(c,reach){const hw=c.d.hw,P=ride.pos,fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw);let best=1e9,who=null;const rs=Math.hypot(P.x-c.x,P.z-c.z)<reach+14,L=[];
    for(const o of cars)if(o!==c&&Math.abs(o.x-c.x)<reach+10&&Math.abs(o.z-c.z)<reach+10&&!(c.hid!==o.hid)){const h=fx*-Math.sin(o.yaw)+fz*-Math.cos(o.yaw);if(!c.railed&&!o.railed&&h<-.55&&o.v>.2)continue;if(c.railed&&h<.4&&!o.railed&&c.wait>3)continue;if(h<.55&&h>-.55&&o.v<.4&&c.wait>15+c.ph)continue;L.push(o)}
    if(!L.length&&!rs&&!G.walkers)return 1e9;
    for(let q=0;q<reach;q+=1.6){const p=along(c,c.s+c.d.hl+q),X=p.x-p.uz*(c.lat||0),Z=p.z+p.ux*(c.lat||0);
      for(const o of L){const dx=X-o.x,dz=Z-o.z,sx=-Math.sin(o.yaw),sz=-Math.cos(o.yaw),a=Math.abs(dx*sx+dz*sz),b=Math.abs(dx*sz-dz*sx);if(a<o.d.hl+.5&&b<o.d.hw+hw*.95&&q<best){best=q;who=o}else if(o.v>.5&&!o.hold&&(c.railed?o.railed&&c.id>o.id:o.railed||c.id>o.id)&&Math.abs(sx*fx+sz*fz)<(c.railed?.999:2)){const t=(q+c.d.hl)/Math.max(c.v,2.5),X2=dx-o.vx*t,Z2=dz-o.vz*t;if(t<5&&Math.abs(X2*sx+Z2*sz)<o.d.hl+1.6&&Math.abs(X2*sz-Z2*sx)<o.d.hw+hw+.4&&q<best){best=q;who=o}}}
      if(rs&&(Math.hypot(X-P.x,Z-P.z)<hw+.75||ride.v>4&&Math.hypot(X-P.x+Math.sin(ride.yaw)*ride.v*.55,Z-P.z+Math.cos(ride.yaw)*ride.v*.55)<hw+.6)&&Math.abs(P.y-c.y)<3&&q<best){best=q;who=ride}
      if(G.walkers&&!c.railed&&q<16)for(const w of G.walkers)if((c.wait<5||w.fall||w.act?.k==='help')&&Math.abs(w.x-X)<hw+.35&&Math.abs(w.z-Z)<hw+.35&&q<best){best=q;who=w}
      if(!c.railed&&G.drama?.on&&Math.hypot(G.me.x-X,G.me.z-Z)<hw+1.25&&q<best){best=Math.max(0,q-.6);who=G.me}
      if(best<1e9)break}
    c.who=who;return best}
  /** Metres from the bumper to the line of the next light that says stop, or 1e9. Who can no longer brake in time drives on, as with amber. */
  function redAhead(c,reach){const L=G.street?.posts;if(!L||c.n==='metro')return 1e9;let best=1e9;const p=c.path,nose=c.s+c.d.hl;
    for(const l of L){const X=l.x-c.x,Z=l.z-c.z;if(X>60||X<-60||Z>60||Z<-60)continue;const on=shows(l.phase,G.time);if(on===2)continue;
      for(let i=c.i;i<p.length-1&&p[i].s-nose<reach;i++){const a=p[i],b=p[i+1],q=(a.x-l.x)*l.dx+(a.z-l.z)*l.dz,r=(b.x-l.x)*l.dx+(b.z-l.z)*l.dz;if(q>0||r<=0||(b.x-a.x)*l.dx+(b.z-a.z)*l.dz<.7*(b.s-a.s))continue;
        const t=q/(q-r),x=a.x+(b.x-a.x)*t-l.x,z=a.z+(b.z-a.z)*t-l.z;if(Math.abs(x*l.dz-z*l.dx)>l.w+.4)continue;
        const d=a.s+(b.s-a.s)*t-nose;if(d>-.4&&d<best&&c.v*c.v/(on?6.4:10)<=d+.4)best=d;break}}return best}
  /** Metres to swing out (right is plus) so that parked cars are passed with a hand's breadth to spare. */
  function beside(c){let want=0;for(const q of[-1.5,2,5.5,9]){const p=along(c,Math.max(0,c.s+q)),a=Math.floor(p.x/Q),b=Math.floor(p.z/Q),X=p.x,Z=p.z,ux=p.ux,uz=p.uz;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){if(Math.abs((i+.5)*Q-X)>Q/2+5||Math.abs((j+.5)*Q-Z)>Q/2+5)continue;const l=parked.get(i+','+j);if(l)for(let k=0;k<l.length;k++){const o=l[k],dx=o.x-X,dz=o.z-Z;if(dx*dx+dz*dz>30||Math.abs(dx*ux+dz*uz)>o.d.hl+2.4)continue;const s=-Math.sin(o.yaw)*ux-Math.cos(o.yaw)*uz,h=o.d.hw*Math.abs(s)+o.d.hl*Math.sqrt(Math.max(0,1-s*s)),r=-dx*uz+dz*ux,need=h+c.d.hw+.18-Math.abs(r);if(need>0){const v=r>0?-need:need;if(Math.abs(v)>Math.abs(want))want=v}}}}return clamp(want,-1.3,1.3)}
  // ---- after a crash: the driver who was hit stops, puts the hazard lights on, honks and has something to say; others slow down to look
  let wreck=null;
  G.on('crash',e=>{if(e.speed<2.8)return;wreck={x:e.x,z:e.z,t:20};const c=e.car;if(c&&!c.parked&&!c.railed&&c.path&&!(c.shock>0)){c.shock=e.hard?11:7;c.told=0;c.shot=c.shock}});
  function shocked(c,dt){c.shock-=dt;const t=c.shot-c.shock;c.v=Math.max(0,c.v-8.5*dt);c.brake=1;c.wait=1;if(!c.told&&t>.7){c.told=1;G.emit('horn',{x:c.x,y:c.y+1,z:c.z,kind:c.n})}if(c.told===1&&t>1.5){c.told=2;G.emit('say',{text:line('driver',rnd),kind:'driver',by:c,woman:c.id%5<2,old:false,x:c.x,y:c.y+1.2,z:c.z})}
    c.s+=c.v*dt;c.spin=(c.spin-c.v*dt/c.d.r)%YAW;place(c)}
  /** Both sides blinking: 6 is amber in the vehicle shader. */
  const lamps=c=>c.shock>0&&G.time*1.5%1<.5?6:c.brake+2;
  function driveOne(c,dt){const p=c.path;while(!c.end&&p[p.length-1].s-c.s<75)extend(c);if(p[p.length-1].s-c.s<c.d.hl+2){if(sees(G,c.x,c.y+1,c.z,4)&&Math.hypot(c.x-ride.pos.x,c.z-ride.pos.z)<160){c.v=0;c.wait+=dt;c.brake=1;return}c.dead=true;return}
    if(c.i>40){const k=c.i-8;p.splice(0,k);c.i-=k}
    if(c.shock>0){shocked(c,dt);return}
    if(wreck&&!c.railed&&c.vmax>4&&Math.abs(c.x-wreck.x)<18&&Math.abs(c.z-wreck.z)<18)c.vmax=4;
    const reach=clamp(c.v*c.v/5+5,6,42);c.look=(c.look||0)-dt;if(c.look<=0){c.free=ahead(c,reach);c.red=redAhead(c,reach);c.hold=c.red<1e9||!!(c.who?.hold&&c.free<9&&Math.cos(c.who.yaw-c.yaw)>.7);if(!c.railed)c.room=beside(c);c.look=.09+rnd()*.05}else{c.free-=c.v*dt;c.red-=c.v*dt}
    const gap=Math.max(0,Math.min(c.free-1.7,c.red-.6)),want=Math.min(c.vmax,Math.sqrt(2*2.6*gap)),room=Math.min(c.red-.4,c.who?.hold&&c.who.v<c.v?c.free-1.5+c.who.v*c.who.v/6:1e9),need=room<1e8?c.v*c.v/2/Math.max(.1,room):0,a=need>2.2?-Math.min(8,need):clamp((want-c.v)*2.2,-6.5,1.9); /* need: what it takes to stand at the line or behind the one who waits there */const v0=c.v;c.v=Math.max(0,c.v+a*dt);if(c.v<.06&&want<.3)c.v=0;c.brake+=((a<-.6||c.v<.05?1:0)-c.brake)*Math.min(1,dt*10);
    c.wait=c.hold?0:c.v<.3?c.wait+dt:Math.max(0,c.wait-dt*2);
    if((c.who===ride&&c.wait>1.4||c.wait>3+(c.ph||0)*.4&&c.who&&(c.who.shock>0||c.who.fall||c.who.act))&&!c.horn&&Math.hypot(c.x-ride.pos.x,c.z-ride.pos.z)<20){c.horn=9;G.emit('horn',{x:c.x,y:c.y+1,z:c.z,kind:c.n==='tram'?'bell':c.n})}else if(c.horn)c.horn=Math.max(0,c.horn-dt);
    // a rider standing in the road is passed with care
    let lat=c.room||0;if(!c.railed&&c.who===ride&&c.wait>2.2&&!ride.fall)c.pass=5;if(c.pass>0){c.pass-=dt;const w=N.w[c.e.s]/10;lat=w>5?-1.9:lat;if(lat&&c.v<.4){c.v=Math.max(c.v,.9)}}c.lat+=(lat-c.lat)*Math.min(1,dt*(c.room?2.2:1.1));if(Math.abs(c.lat)<.01)c.lat=0;
    // nose to nose at a crossing: the one that came later backs off a little
    if(c.v>1)c.back=0;else if(!c.railed&&c.wait>2.5&&c.who&&c.who.d&&!c.who.parked&&c.who.wait>1&&(c.who.railed||c.id>c.who.id)&&(c.back||0)<6&&c.s>c.d.hl+3){const X=c.x+Math.sin(c.yaw)*(c.d.hl+1.2),Z=c.z+Math.cos(c.yaw)*(c.d.hl+1.2);let ok=Math.hypot(X-ride.pos.x,Z-ride.pos.z)>2.5;for(let i=0;ok&&i<cars.length;i++){const o=cars[i];if(o!==c&&Math.hypot(o.x-X,o.z-Z)<o.d.hl+1)ok=false}if(ok){c.s-=dt;c.back=(c.back||0)+dt;c.spin=(c.spin+dt/c.d.r)%YAW;place(c);return}}
    c.s+=c.v*dt;c.spin=(c.spin-c.v*dt/c.d.r)%YAW;place(c)}
  // ---- rails
  const trams=[],metros=[],inRange=(g,X,r)=>g.E.filter(e=>{const m=(e.a+e.b)>>1;return Math.hypot(X(m)-ride.pos.x,R.p[m*2+1]-ride.pos.z)<r+e.L/2});
  function railStart(net,list,n,top,r){const X=i=>R.p[i*2],E=inRange(net,X,r);if(!E.length)return;let e=E[Math.floor(rnd()*E.length)];if(n==='metro'&&list.fresh&&!list.length)e=E.find(q=>R.lv[(q.a+q.b)>>1]&1)||e; /* the first one crosses the bridge */const c={n,d:D[n]||D.cab,railed:true,top,c:[255,255,255],pic:0,mood:1,spin:0,v:0,brake:0,wait:0,ph:0,lat:0,halt:0,id:++serial};if(!start(c,e,rnd()<.5?1:-1,.3+rnd()*.5))return;const g=Math.hypot(c.x-ride.pos.x,c.z-ride.pos.z);
    if(g>r*1.05||g<12||near(c.x,c.z,n==='tram'?14:20,c.y)||list.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<(n==='tram'?90:130))||!list.fresh&&g<r*.8&&sees(G,c.x,c.y+1,c.z,6))return;c.v=c.vmax*.7;list.push(c);cars.push(c)}
  /** At the end of the line the motorman walks to the other platform and drives back. */
  function back(c){const e=c.e,d=-c.d1;const s=c.path[c.path.length-1].s-c.s;if(!start(c,e,d,0)){c.dead=true;return}c.s=Math.max(c.d.hl,Math.min(s,c.path[c.path.length-1].s*.5));c.v=0;c.halt=4;place(c)}
  trams.fresh=metros.fresh=true;
  const segs=[[ 'cab',0],['mid',6.25],['mid',12.1],['mid',17.95],['cab',24.2]];
  function draw(n,x,y,z,yaw,p,r,c,a0,a1,a2,a3,hl,o){if(o?.rk){r+=o.rk.r;p+=o.rk.p}const dm=o?.dm;const e=G.camera.position,d=Math.hypot(x-e.x,z-e.z);if(d>520||!sees(G,x,y+1,z,hl+(d<60?5:1)))return;const f=F[n],k=D[n];
    if(d<SOFT)SH.add(x,y,z,yaw,p,r,NO,k.hw,k.hl*(n==='scooter'?.8:1),(n==='scooter'?.5:.86)*Math.min(1,(SOFT-d)/14),0);
    if(d<(k.rail?RAIL:NEAR)+hl&&f[0].add(x,y,z,yaw,p,r,c,a0,a1,a2,a3)){f[0].dent(dm);if(f[3]&&f[3].add(x,y,z,yaw,p,r,c,a0,a1,a2,a3))f[3].dent(dm);return}
    if((d<MID+hl||!k.fs)&&f[1].add(x,y,z,yaw,p,r,c,a0,a1,a2,a3)){f[1].dent(dm);return}f[2].add(x,y,z,yaw,p,r,c,a0,a1,a2,a3,k.fs||1)}
  // ---- the rider against the bodies
  const P=ride.pos;let hit=0;
  function bump(c,dt){touch(c,dt,.72*Math.sign(ride.v||1)*(ride.v>.4?1:0))||touch(c,dt,0)}
  /** The rider's place, or that of the front wheel, inside a body: push out and slow down. */
  function touch(c,dt,ahead){if(Math.abs(c.y-P.y)>2.6||ride.fall&&ahead)return;const dx=P.x-Math.sin(ride.yaw)*ahead-c.x,dz=P.z-Math.cos(ride.yaw)*ahead-c.z,L=c.d.hl+.36,H=c.d.hw+.36,fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),a=dx*fx+dz*fz,b=dx*-fz+dz*fx;if(Math.abs(a)>=L||Math.abs(b)>=H)return;
    const pa=L-Math.abs(a),pb=H-Math.abs(b);let nx,nz,d;if(pb<pa){const s=Math.sign(b)||1;nx=-fz*s;nz=fx*s;d=pb}else{const s=Math.sign(a)||1;nx=fx*s;nz=fz*s;d=pa}
    const k=Math.min(d,Math.max(d*Math.min(1,dt*14),.02));let X=P.x+nx*k,Z=P.z+nz*k;const w=W.collide(X,Z,P.y+.3,.42);P.x=w.x;P.z=w.z;
    const vx=-Math.sin(ride.yaw)*ride.v-(c.vx||0),vz=-Math.cos(ride.yaw)*ride.v-(c.vz||0),into=-(vx*nx+vz*nz);if(into>.2){if(into>.9&&hit<=0){hit=.8;ride.hit(into,nx,nz,{kind:'car',x:c.x,z:c.z,car:c,la:a,lb:b,flank:pb<pa,hx:P.x-Math.sin(ride.yaw)*ahead-nx*.3,hz:P.z-Math.cos(ride.yaw)*ahead-nz*.3})}ride.v*=1-Math.min(1,dt*(into>5?36:18))*Math.min(1,into/Math.max(1,Math.abs(ride.v)));
      const t=Math.sign(-Math.sin(ride.yaw)*-nz+-Math.cos(ride.yaw)*nx)||1;ride.yaw+=turnBy(ride.yaw,Math.atan2(nz*t,-nx*t))*Math.min(1,dt*2.5)}if(!c.parked)c.v*=Math.exp(-dt*6);return true}
  /** Two that have run into each other after a long wait: the one further from the rider leaves, out of sight or at a distance. */
  let mess=0;
  function untangle(){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];if(a.dead||b.dead||a.n==='metro'||b.n==='metro'||Math.abs(a.y-b.y)>2)continue;const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>(a.d.hl+b.d.hl)**2)continue;
      let gap=-1e9;for(const o of[a,b]){const fx=-Math.sin(o.yaw),fz=-Math.cos(o.yaw);for(const[ux,uz]of[[fx,fz],[-fz,fx]]){const e=q=>{const gx=-Math.sin(q.yaw),gz=-Math.cos(q.yaw);return q.d.hl*Math.abs(gx*ux+gz*uz)+q.d.hw*Math.abs(-gz*ux+gx*uz)};gap=Math.max(gap,Math.abs(dx*ux+dz*uz)-e(a)-e(b))}}
      if(gap>-.15)continue;const g=o=>Math.hypot(o.x-P.x,o.z-P.z),c=a.railed!==b.railed?(a.railed?b:a):g(a)>g(b)?a:b;if(g(c)>32||!sees(G,c.x,c.y+1,c.z,4))c.dead=true}}
  let ax=NaN,az=NaN,first=true,want=30,list=[];
  G.tick.push(dt=>{
    // a jump across town clears the streets
    if(Math.hypot(P.x-ax,P.z-az)>260){for(const c of cars)c.dead=true;first=true;trams.fresh=metros.fresh=true}
    if(!(Math.hypot(P.x-ax,P.z-az)<12)){ax=P.x;az=P.z;const a=Math.floor(ax/Q),b=Math.floor(az/Q);list=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)list.push([a+i,b+j,Math.hypot(i,j)]);list.sort((p,q)=>p[2]-q[2]);for(const[k,v]of parked)if(Math.hypot((v.a+.5)*Q-ax,(v.b+.5)*Q-az)>420)parked.delete(k);
      let L=0;for(const[i,j]of list)for(const e of cells.get(i*4096+j)||[])L+=e.L*[0,0,1.6,1.4,1.1,.7,.25,.7][N.cls[e.s]];want=clamp(L/115,5,G.touch?20:38)}
    let made=0;for(const[a,b]of list){const k=a+','+b;if(parked.has(k)||!W.maskAt((a+.5)*Q,(b+.5)*Q))continue;const l=park(a,b);l.a=a;l.b=b;parked.set(k,l);if(++made>=(G.still?4:1))break}
    for(let i=cars.length-1;i>=0;i--){const c=cars[i],g=Math.hypot(c.x-P.x,c.z-P.z);if(c.dead||c.railed&&c.wait>5&&c.who!==ride&&!sees(G,c.x,c.y,c.z,20)||g>(c.railed?750:285)||c.wait>7&&!c.railed&&!sees(G,c.x,c.y,c.z,4)||c.wait>14&&!c.railed&&g>60){cars[i]=cars[cars.length-1];cars.pop();for(const l of[trams,metros]){const q=l.indexOf(c);if(q>=0)l.splice(q,1)}}}
    const free=cars.length-trams.length-metros.length;if(free<want)for(let i=0;i<(first?160:2);i++){spawn(first);if(cars.length-trams.length-metros.length>=want)break}
    for(let i=0;i<(trams.fresh?14:1);i++)if(trams.length<3&&(trams.fresh||rnd()<dt*.5))railStart(tramNet,trams,'tram',6.5,420);for(let i=0;i<(metros.fresh?14:1);i++)if(metros.length<2&&(metros.fresh||rnd()<dt*.3))railStart(metroNet,metros,'metro',11,600);first=trams.fresh=metros.fresh=false;
    if(wreck&&(wreck.t-=dt)<0)wreck=null;hit-=dt;for(const c of cars){if(c.railed){const e=c.path[c.path.length-1].s;while(!c.end&&e-c.s<75&&extend(c)&&c.path[c.path.length-1].s-c.s<75);if(c.halt>0){c.halt-=dt;c.v=0;continue}const m=c.n==='metro'?16:c.d.hl;if(c.end){const l=c.path[c.path.length-1].s-c.s-m;c.path[c.path.length-1].v=0;if(l<6)c.vmax=Math.min(c.vmax,Math.max(.4,l*.8));if(l<.7){if(c.n==='metro')c.dead=true;else back(c);continue}}}driveOne(c,dt)}
    if((mess-=dt)<0){mess=.5;untangle()}
    for(const f of ALL)f.begin();obs.length=0;oc=0;
    for(const l of parked.values())for(const c of l){const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<190)draw(c.n,c.x,c.y,c.z,c.yaw,c.p,c.ro,c.c,c.spin,c.st,c.pic,c.on??(c.pic%19?0:2),c.d.hl,c);if(d<60)circles(c);if(d<4.5)bump(c,dt)}
    for(const c of cars){if(c.n==='metro'){for(const[k,o]of segs){const h=k==='cab'?6.1:5.8,q=along(c,Math.max(0,c.s-o+1.6)),fx=q.x,fz=q.z,fy=q.y,b=along(c,Math.max(0,c.s-o-1.6));if(q.t||b.t||c.s-o<2)continue;const y=fy!==null&&b.y!==null?(fy+b.y)/2+.04:W.heightAt((fx+b.x)/2,(fz+b.z)/2)+.04,yf=fy??W.heightAt(fx,fz),yb=b.y??W.heightAt(b.x,b.z),yaw=Math.atan2(-(fx-b.x),-(fz-b.z)),last=o>20,x=(fx+b.x)/2,z=(fz+b.z)/2,pt=Math.atan2(yf-yb,3.2);draw(k,x,y,z,last?yaw+Math.PI:yaw,last?-pt:pt,0,c.c,last?-c.spin:c.spin,0,o>11&&o<13?1000:0,c.brake+2,3.4);
          const far=Math.hypot(x-P.x,z-P.z);if(far<60)for(const t of[-1.7,1.7])ob(x-Math.sin(yaw)*t,z-Math.cos(yaw)*t,y,1.5,c.vx,c.vz,c);if(far<6)bump({x,y,z,yaw,vx:c.vx,vz:c.vz,d:{hw:1.32,hl:3},v:0},dt)}continue}
      if(c.hid)continue;const wob=c.n==='tram'?Math.sin(G.time*3+c.s*.8)*.006:c.n==='scooter'?clamp(-c.st*c.v*.09,-.4,.4):0;draw(c.n,c.x,c.y+(c.railed?.03:0),c.z,c.yaw,c.p,c.ro+wob,c.c,c.spin,c.st,c.pic,lamps(c),c.d.hl,c);const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<60)circles(c);if(d<7.5)bump(c,dt)}
    for(const f of ALL)f.end()});
  G.traffic={cars,trams,metros,parked,kinds:D,at:(x,z,r)=>obs.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r)};
}
