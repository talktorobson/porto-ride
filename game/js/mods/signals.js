// Which traffic lights the city has: one for each way in to a junction, for vehicles only. The map marks a point on the lane; the post itself stands beside it, see street.js.
const LANE=1<<1|1<<2|1<<3|1<<4|1<<5|1<<6|1<<7; // trunk to unclassified: streets that cars drive through
/** Is street s one for cars, and not a crossing, a sidewalk, a car park or a driveway? */
export const drives=(N,s)=>(LANE>>N.cls[s]&1)===1&&!(N.fl[s]&(8|16|32|64));
/** One round of a light in seconds: green, amber, then red while the streets that cross have their turn. Between two turns all stand 2 seconds. */
const GREEN=10,AMBER=3,TURN=15;
/** What a light shows: 0 red, 1 amber, 2 green. */
export const shows=(phase,time)=>{const t=(time+phase)%(TURN*2);return t<GREEN?2:t<GREEN+AMBER?1:0};
/** The nearest car street under a mapped light, or null: lights on foot and cycle ways, in tunnels and on bridges are left out. */
function under(W,x,z,max=1.6){const N=W.net;let best=null,bd=max;for(let a=Math.floor((x-max)/50);a<=Math.floor((x+max)/50);a++)for(let b=Math.floor((z-max)/50);b<=Math.floor((z+max)/50);b++){const l=W.segCells.get(a*4096+b);if(l)for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1];if(!drives(N,s))continue;
  const dx=N.px[i+1]-N.px[i],dz=N.pz[i+1]-N.pz[i],L=Math.hypot(dx,dz)||1,t=Math.max(0,Math.min(1,((x-N.px[i])*dx+(z-N.pz[i])*dz)/L/L)),d=Math.hypot(N.px[i]+dx*t-x,N.pz[i]+dz*t-z);if(d<bd){bd=d;best={s,i,t,L}}}}return best&&!((N.lv[best.i]|N.lv[best.i+1])&3)?best:null}
/** Metres from a point to the edge of the nearest lane of any car street, less than nothing on the lane itself. Bridges and tunnels do not count. */
export function offLane(W,x,z){const N=W.net;let bd=30;for(let a=Math.floor((x-30)/50);a<=Math.floor((x+30)/50);a++)for(let b=Math.floor((z-30)/50);b<=Math.floor((z+30)/50);b++){const l=W.segCells.get(a*4096+b);if(l)for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1];if(!drives(N,s)||(N.lv[i]&N.lv[i+1]&3))continue;
  const dx=N.px[i+1]-N.px[i],dz=N.pz[i+1]-N.pz[i],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-N.px[i])*dx+(z-N.pz[i])*dz)/L));bd=Math.min(bd,Math.hypot(N.px[i]+dx*t-x,N.pz[i]+dz*t-z)-N.w[s]/20)}}return bd}
/** All lights: {x,z on the lane, dx,dz the way the traffic goes, s street, back [[x,z,dx,dz]] each metre back from there, phase in seconds}. */
export function plan(W){const N=W.net,P=W.props,A=P.traffic_signals||[],key=i=>N.x[i]*65536+N.z[i],at=new Map,out=[];
  for(let s=0;s<N.count;s++)if(drives(N,s))for(let i=N.off[s];i<N.off[s+1];i++){const k=key(i);let l=at.get(k);if(!l)at.set(k,l=[]);l.push(s,i)}
  const ends=(s,i)=>i===N.off[s]||i===N.off[s+1]-1,arms=i=>{const l=at.get(key(i));let n=0;for(let q=0;q<l.length;q+=2)n+=ends(l[q],l[q+1])?1:2;return n};
  /** Metres along street s from corner i, d ahead (1) or back (-1), to the next junction. */
  const reach=(s,i,d)=>{let m=0;for(;;){if(arms(i)>2)return m;const j=i+d;if(j<N.off[s]||j>=N.off[s+1]||m>60)return 99;m+=Math.hypot(N.px[j]-N.px[i],N.pz[j]-N.pz[i]);i=j}};
  /** A light for the traffic that goes way d along piece i of street s, at x,z; the post may stand up to 18 m before that point, but not round a bend. */
  const add=(s,i,d,x,z)=>{const e=N.fl[s]&3;if(e===1&&d<0||e===2&&d>0)return;const back=[];let X=x,Z=z,j=d>0?i:i+1,left=0;
    for(let m=0;m<18;){const ex=N.px[j]-X,ez=N.pz[j]-Z,L=Math.hypot(ex,ez);if(L>.01){const ux=ex/L,uz=ez/L;let t=left;if(back.length&&-ux*back[0][2]-uz*back[0][3]<.75)break;for(;t<L&&m<18;t++,m++)back.push([X+ux*t,Z+uz*t,-ux,-uz]);left=t-L}X=N.px[j];Z=N.pz[j];j-=d;if(j<N.off[s]||j>=N.off[s+1])break}
    if(!back.length)return;const[,,dx,dz]=back[0];
    for(const o of out)if(o.dx*dx+o.dz*dz>.8&&Math.hypot(o.x-x,o.z-z)<14&&Math.abs((x-o.x)*-dz+(z-o.z)*dx)<4)return; // the map often marks the same light twice
    out.push({x,z,dx,dz,s,back,phase:0})};
  for(let q=0;q<A.length;q+=2){const x=A[q]*P.scale+P.x0,z=A[q+1]*P.scale+P.z0,u=under(W,x,z);if(!u)continue;const{s,i,t,L}=u,e=N.fl[s]&3,ahead=reach(s,i+1,1)+(1-t)*L,behind=reach(s,i,-1)+t*L;
    if(Math.min(ahead,behind)<4){ // on the junction itself: every way in gets its own
      const c=ahead<behind?i+1:i;let j=c;while(arms(j)<3)j+=ahead<behind?1:-1;const l=at.get(key(j));for(let r=0;r<l.length;r+=2){const S=l[r],k=l[r+1];if(k>N.off[S])add(S,k-1,1,N.px[k],N.pz[k]);if(k<N.off[S+1]-1)add(S,k,-1,N.px[k],N.pz[k])}}
    else if(e)add(s,i,e===1?1:-1,x,z);
    else if(Math.min(ahead,behind)<40)add(s,i,ahead<=behind?1:-1,x,z); // before a junction: for those who drive up to it
    else{add(s,i,1,x,z);add(s,i,-1,x,z)}} // a crossing between two junctions: both ways
  // lights of one junction work together: the streets that cross take turns
  const left=new Set(out);for(const a of out){if(!left.delete(a))continue;const p=Math.abs(Math.round(a.x*7+a.z*3))%(TURN*2),g=[a];for(let n=0;n<g.length&&n<24;n++)for(const b of left)if(Math.hypot(b.x+b.dx*12-g[n].x-g[n].dx*12,b.z+b.dz*12-g[n].z-g[n].dz*12)<22){left.delete(b);g.push(b)}for(const b of g)b.phase=(p+(Math.abs(b.dx*a.dx+b.dz*a.dz)>.7?0:TURN))%(TURN*2)}
  return out}
