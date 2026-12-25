// The street graph and the way through it. Runs in a worker, has no dependencies (also runs in node).
export const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
//             motorway trunk primary second tertiary resid living unclass service pedest cycle footway path track steps unknown
const COST=[0,4,1.5,1.25,1.05,1,.95,1.05,1.25,1.1,.72,1.75,1.4,1.5,22,1.5],MINC=.72;
export class Graph{
  constructor(n){this.n=n;const {px,pz,py,off,cls,lv}=n;const S=n.count,CELL=30,grid=new Map();
    const ok=this.ok=(s,i)=>cls[s]!==0&&!(lv[i]&2&&lv[i+1]&2);
    for(let s=0;s<S;s++)for(let i=off[s];i<off[s+1]-1;i++){if(!ok(s,i))continue;const a0=Math.floor((Math.min(px[i],px[i+1])-.6)/CELL),a1=Math.floor((Math.max(px[i],px[i+1])+.6)/CELL),b0=Math.floor((Math.min(pz[i],pz[i+1])-.6)/CELL),b1=Math.floor((Math.max(pz[i],pz[i+1])+.6)/CELL);
      for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++){const k=a*8192+b;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(s,i)}}
    this.grid=grid;this.cell=CELL;
    // every place where a street must be cut: its ends, and wherever another one touches it
    const cs=[],cp=[],par=[],cuts=Array.from({length:S},()=>[]);
    const find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};
    const cut=(s,p)=>{for(const c of cuts[s])if(Math.abs(cp[c]-p)<1e-3)return c;const c=cp.length;cs.push(s);cp.push(p);par.push(c);cuts[s].push(c);return c};
    const join=(s,p,t,q)=>{const a=find(cut(s,p)),b=find(cut(t,q));if(a!==b)par[a]=b};
    for(let s=0;s<S;s++)if(cls[s]!==0){cut(s,off[s]);cut(s,off[s+1]-1)}
    for(let s=0;s<S;s++){if(cls[s]===0)continue;for(let i=off[s];i<off[s+1];i++){ // corners lying on another street
      const x=px[i],z=pz[i],l=grid.get(Math.floor(x/CELL)*8192+Math.floor(z/CELL));if(!l)continue;const end=i===off[s]||i===off[s+1]-1,R=end?.6:.3;
      for(let q=0;q<l.length;q+=2){const t=l[q],j=l[q+1];if(t===s)continue;const dx=px[j+1]-px[j],dz=pz[j+1]-pz[j],L=dx*dx+dz*dz||1;let u=((x-px[j])*dx+(z-pz[j])*dz)/L;u=u<0?0:u>1?1:u;const ex=px[j]+dx*u-x,ez=pz[j]+dz*u-z;if(ex*ex+ez*ez>R*R)continue;if(Math.abs(py[j]+(py[j+1]-py[j])*u-py[i])>2.6)continue;
        if(u*Math.sqrt(L)<.35)u=0;else if((1-u)*Math.sqrt(L)<.35)u=1;join(s,i,t,j+u)}}}
    for(const l of grid.values())for(let a=0;a<l.length;a+=2)for(let b=a+2;b<l.length;b+=2){ // plain crossings
      const s=l[a],t=l[b];if(s===t)continue;const i=l[a+1],j=l[b+1],ax=px[i],az=pz[i],rx=px[i+1]-ax,rz=pz[i+1]-az,sx=px[j+1]-px[j],sz=pz[j+1]-pz[j],D=rx*sz-rz*sx;if(Math.abs(D)<1e-6)continue;const qx=px[j]-ax,qz=pz[j]-az,u=(qx*sz-qz*sx)/D,v=(qx*rz-qz*rx)/D;if(u<=0||u>=1||v<=0||v>=1)continue;
      if(Math.abs(py[i]+(py[i+1]-py[i])*u-py[j]-(py[j+1]-py[j])*v)>.9)continue;join(s,i+u,t,j+v)}
    // edges between neighbouring cuts
    const id=new Map(),nx=[],nz=[],ny=[];this.cs=cs;
    const at=(s,p)=>{const i=Math.min(Math.floor(p),off[s+1]-2),f=p-i;return[px[i]+(px[i+1]-px[i])*f,py[i]+(py[i+1]-py[i])*f,pz[i]+(pz[i+1]-pz[i])*f]};this.at=at;
    const node=c=>{const r=find(c);let k=id.get(r);if(k===undefined){id.set(r,k=nx.length);const p=at(cs[c],cp[c]);nx.push(p[0]);ny.push(p[1]);nz.push(p[2])}return k};
    const E={a:[],b:[],s:[],p:[],q:[],len:[],up:[],dn:[],steep:[]};this.segEdges=Array.from({length:S},()=>null);
    for(let s=0;s<S;s++){const c=cuts[s];if(!c.length)continue;c.sort((u,v)=>cp[u]-cp[v]);const mine=this.segEdges[s]=[];
      for(let k=0;k<c.length-1;k++){const p=cp[c[k]],q=cp[c[k+1]];let bad=false,len=0,up=0,dn=0,st=0,o=at(s,p);
        for(let i=Math.floor(p);i<q;i++){if(!ok(s,Math.min(i,off[s+1]-2))){bad=true;break}const e=i+1>=q?at(s,q):[px[i+1],py[i+1],pz[i+1]],d=Math.hypot(e[0]-o[0],e[2]-o[2]),h=e[1]-o[1];len+=d;if(h>0)up+=h;else dn-=h;o=e}
        if(bad)continue;const x=node(c[k]),y=node(c[k+1]);if(x===y&&len<1)continue;if(len>8)st=Math.max(up,dn)/len;
        mine.push(E.a.length);E.a.push(x);E.b.push(y);E.s.push(s);E.p.push(p);E.q.push(q);E.len.push(len);E.up.push(up);E.dn.push(dn);E.steep.push(st)}}
    this.nx=Float32Array.from(nx);this.nz=Float32Array.from(nz);this.ny=Float32Array.from(ny);const N=this.N=nx.length,M=this.M=E.a.length;this.E=E;
    const deg=new Uint32Array(N+1);for(let e=0;e<M;e++){deg[E.a[e]+1]++;deg[E.b[e]+1]++}for(let i=0;i<N;i++)deg[i+1]+=deg[i];const adj=new Uint32Array(M*2),w=deg.slice();for(let e=0;e<M;e++){adj[w[E.a[e]]++]=e;adj[w[E.b[e]]++]=e}this.first=deg;this.adj=adj;
    // the largest connected web is where rides begin and end
    const comp=new Int32Array(N).fill(-1);let best=-1,bn=0,c=0;for(let i=0;i<N;i++){if(comp[i]>=0)continue;const st=[i];comp[i]=c;let k=0;while(st.length){const v=st.pop();k++;for(let j=deg[v];j<deg[v+1];j++){const e=adj[j],o=E.a[e]===v?E.b[e]:E.a[e];if(comp[o]<0){comp[o]=c;st.push(o)}}}if(k>bn){bn=k;best=c}c++}this.comp=comp;this.main=best;this.mainSize=bn;
    this.g=new Float64Array(N);this.from=new Int32Array(N);this.stamp=new Uint32Array(N);this.done=new Uint32Array(N);this.run=0}
  /** Nearest rideable piece of the main web: {e,p,x,y,z,d}. */
  snap(x,z,y){const {n,E,cell}=this,{px,pz,py,cls}=n;let best=null,bd=1e9;const ca=Math.floor(x/cell),cb=Math.floor(z/cell);
    for(let r=0;r<40;r++){for(let a=ca-r;a<=ca+r;a++)for(let b=cb-r;b<=cb+r;b++){if(Math.max(Math.abs(a-ca),Math.abs(b-cb))!==r)continue;const l=this.grid.get(a*8192+b);if(!l)continue;
        for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1],c=cls[s];const dx=px[i+1]-px[i],dz=pz[i+1]-pz[i],L=dx*dx+dz*dz||1;let u=((x-px[i])*dx+(z-pz[i])*dz)/L;u=u<0?0:u>1?1:u;const X=px[i]+dx*u,Z=pz[i]+dz*u,Y=py[i]+(py[i+1]-py[i])*u;let d=Math.hypot(X-x,Z-z)+(c===14?25:c===1?40:c===11?3:0)+(n.fl[s]&64?10:0);if(y!==undefined)d+=Math.max(0,Math.abs(Y-y)-2)*3;if(d>=bd)continue;
          const p=i+u,e=(this.segEdges[s]||[]).find(e=>E.p[e]<=p+1e-6&&E.q[e]>=p-1e-6);if(e===undefined||this.comp[E.a[e]]!==this.main)continue;bd=d;best={e,p,x:X,y:Y,z:Z,d}}}
      if(best&&bd<r*cell)break}return best}
  cost(e,fwd,mode){const E=this.E,s=E.s[e],fl=this.n.fl[s],c=this.n.cls[s],len=E.len[e],up=fwd?E.up[e]:E.dn[e],st=E.steep[e];let k=COST[c];if(fl&16||fl&8)k*=1.15;if(fl&32)k*=1.3;if(fl&64)k*=2;
    if(c<9&&(fwd?fl&2:fl&1))k*=3.2;      // against the traffic only when nothing else helps
    let v=len*k;if(mode==='flat')v+=up*55+(st>.06?len*(st-.06)*14:0);else v+=up*6;return v}
  /** Best way from one place to another. mode 'flat' or 'short'. */
  route(ax,az,ay,bx,bz,by,mode='flat'){const A=this.snap(ax,az,ay),B=this.snap(bx,bz,by);if(!A||!B)return null;const {E,g,from,stamp,done,adj,first,nx,nz}=this,run=++this.run;
    const gx=B.x,gz=B.z,h=v=>Math.hypot(nx[v]-gx,nz[v]-gz)*MINC;
    const H=[],K=[];const push=(v,k)=>{let i=H.length;H.push(v);K.push(k);while(i){const p=(i-1)>>1;if(K[p]<=k)break;H[i]=H[p];K[i]=K[p];i=p}H[i]=v;K[i]=k};
    const pop=()=>{const r=H[0],v=H.pop(),k=K.pop(),n=H.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;H[i]=H[c];K[i]=K[c];i=c}H[i]=v;K[i]=k}return r};
    const relax=(v,c,f)=>{if(stamp[v]!==run||c<g[v]){stamp[v]=run;g[v]=c;from[v]=f;push(v,c+h(v))}};
    const part=(q,toB)=>{const w=E.q[q.e]-E.p[q.e]||1,f=(q.p-E.p[q.e])/w;return toB?1-f:f};
    let bestC=1e18,bestV=-1,direct=false;
    if(A.e===B.e){direct=true;bestC=Math.abs(part(A,1)-part(B,1))*this.cost(A.e,B.p>=A.p,mode)}
    relax(E.a[A.e],part(A,0)*this.cost(A.e,false,mode),-1);relax(E.b[A.e],part(A,1)*this.cost(A.e,true,mode),-2);
    const ea=E.a[B.e],eb=E.b[B.e],ca=part(B,0)*this.cost(B.e,true,mode),cb=part(B,1)*this.cost(B.e,false,mode);
    while(H.length){if(K[0]>=bestC)break;const v=pop();if(done[v]===run)continue;done[v]=run;const gv=g[v];if(v===ea&&gv+ca<bestC){bestC=gv+ca;bestV=v;direct=false}if(v===eb&&gv+cb<bestC){bestC=gv+cb;bestV=v;direct=false}
      for(let j=first[v];j<first[v+1];j++){const e=adj[j],f=E.a[e]===v,o=f?E.b[e]:E.a[e];if(done[o]===run)continue;relax(o,gv+this.cost(e,f,mode),e)}}
    if(!direct&&bestV<0)return null;
    // walk back
    const legs=[];if(direct)legs.push([A.e,A.p,B.p]);else{let v=bestV;legs.push(v===ea&&(v!==eb||ca<=cb)?[B.e,E.p[B.e],B.p]:[B.e,E.q[B.e],B.p]);for(;;){const e=from[v];if(e===-1){legs.push([A.e,A.p,E.p[A.e]]);break}if(e===-2){legs.push([A.e,A.p,E.q[A.e]]);break}if(E.b[e]===v){legs.push([e,E.p[e],E.q[e]]);v=E.a[e]}else{legs.push([e,E.q[e],E.p[e]]);v=E.b[e]}}legs.reverse()}
    return this.describe(legs,A,B,mode)}
  describe(legs,A,B,mode){const n=this.n,P=[],S=[];                     // points, and the street each piece belongs to
    const add=(x,y,z,s)=>{const k=P.length;if(k&&Math.hypot(P[k-3]-x,P[k-1]-z)<.05){return}P.push(x,y,z);if(k)S.push(s)};
    for(const[e,p,q]of legs){const s=this.E.s[e];let o=this.at(s,p);add(...o,s);if(q>p)for(let i=Math.floor(p)+1;i<q;i++)add(n.px[i],n.py[i],n.pz[i],s);else for(let i=Math.ceil(p)-1;i>q;i--)add(n.px[i],n.py[i],n.pz[i],s);o=this.at(s,q);add(...o,s)}
    if(P.length<6){P.push(P[0]+.5,P[1],P[2]);S.push(this.E.s[A.e])}
    const N=P.length/3,D=new Float32Array(N);for(let i=1;i<N;i++)D[i]=D[i-1]+Math.hypot(P[i*3]-P[i*3-3],P[i*3+2]-P[i*3-1]);const total=D[N-1];
    const pos=d=>{d=Math.max(0,Math.min(total,d));let a=0,b=N-1;while(b-a>1){const m=(a+b)>>1;if(D[m]<=d)a=m;else b=m}const f=(d-D[a])/(D[b]-D[a]||1);return[P[a*3]+(P[b*3]-P[a*3])*f,P[a*3+1]+(P[b*3+1]-P[a*3+1])*f,P[a*3+2]+(P[b*3+2]-P[a*3+2])*f,a]};
    // profile, smoothed; climb counted with a metre of patience so ripples do not add up
    const m=80,prof=new Float32Array(m+1);for(let i=0;i<=m;i++)prof[i]=pos(total*i/m)[1];
    let climb=0,drop=0,ref=P[1],step=Math.max(8,Math.min(20,total/50));for(let d=step;d<total+step;d+=step){const y=pos(d)[1];if(y>ref+1){climb+=y-ref;ref=y}else if(y<ref-1){drop+=ref-y;ref=y}}
    const nameAt=s=>n.names[n.name[s]],kind=s=>{const c=n.cls[s],f=n.fl[s];return c===10?'the cycleway':c===14?'the steps':c===11||c===12||c===13?(f&8?'the crossing':'the path'):c===9?'the square':'the side street'};
    let stairs=0;for(let i=0;i<N-1;i++)if(n.cls[S[i]]===14)stairs+=D[i+1]-D[i];
    // name of the road around a piece: its own, or the next one soon after
    const label=i=>{for(let j=i;j<N-1&&D[j]-D[i]<45;j++){const q=nameAt(S[j]);if(q)return q}return kind(S[i])};
    const ang=(d)=>{const a=pos(d-13),b=pos(d-2),c=pos(d+2),e=pos(d+13),u=Math.atan2(-(b[0]-a[0]),-(b[2]-a[2])),v=Math.atan2(-(e[0]-c[0]),-(e[2]-c[2]));return Math.atan2(Math.sin(v-u),Math.cos(v-u))};
    const T=[];for(let i=1;i<N-1;i++){if(D[i]<6||total-D[i]<8)continue;const j=S[i]!==S[i-1]||Math.abs(ang(D[i]))>1;if(!j)continue;const a=ang(D[i]),A=Math.abs(a),na=label(Math.max(0,i-1)),nb=label(i);if(A<.55||A<1.05&&(na===nb||!nameAt(S[i])&&!nameAt(S[i-1])))continue;const l=T[T.length-1];if(l&&D[i]-l.d<(l.name===nb?24:14)){if(A>Math.abs(l.a)){l.a=a;l.d=D[i];l.i=i}l.name=nb;continue}T.push({d:D[i],a,name:nb,i})}
    const steps=T.map(t=>{const p=pos(t.d),A=Math.abs(t.a);return{d:t.d,x:p[0],z:p[2],dir:A>2.6?'back':t.a>0?(A<.85?'slight left':'left'):(A<.85?'slight right':'right'),name:t.name}});
    const via=[];{const len=new Map();for(let i=0;i<N-1;i++){const q=nameAt(S[i]);if(q)len.set(q,(len.get(q)||0)+D[i+1]-D[i])}via.push(...[...len].sort((a,b)=>b[1]-a[1]).slice(0,2).map(v=>v[0]))}
    return{p:Float32Array.from(P),d:D,dist:total,climb,drop,stairs,secs:total/6.8+climb*1.6+T.length*2,prof,steps,via,mode,end:label(N-2)}}
}
/** Streets to search for and to write on the map: name, longest straight piece, length. Streets that share a name far apart are kept apart. */
export function streets(n){const by=new Map();for(let s=0;s<n.count;s++){const k=n.name[s];if(!k||n.cls[s]===0)continue;let l=by.get(k);if(!l)by.set(k,l=[]);l.push(s)}
  const out=[];for(const[k,l]of by){const groups=[];for(const s of l){const a=n.off[s],b=n.off[s+1]-1;let len=0;for(let i=a;i<b;i++)len+=Math.hypot(n.px[i+1]-n.px[i],n.pz[i+1]-n.pz[i]);const m=(a+b)>>1,q={s,x:n.px[m],z:n.pz[m],len};const near=groups.filter(g=>g.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<450+o.len/2+len/2));if(!near.length)groups.push([q]);else{const t=near[0];t.push(q);for(const o of near.slice(1)){t.push(...o);groups.splice(groups.indexOf(o),1)}}}
    for(const g of groups){const len=g.reduce((a,b)=>a+b.len,0);let cx=0,cz=0;for(const q of g){cx+=q.x*q.len;cz+=q.z*q.len}cx/=len||1;cz/=len||1;let bp=null,bs=-1e9,lp=null,ls=-1e9,c=99;for(const q of g){c=Math.min(c,n.cls[q.s]);for(let i=n.off[q.s];i<n.off[q.s+1]-1;i++){if(n.lv[i]&2)continue;const x=(n.px[i]+n.px[i+1])/2,z=(n.pz[i]+n.pz[i+1])/2,w=-Math.hypot(x-cx,z-cz);if(w>bs){bs=w;bp=[x,z]}const L=Math.hypot(n.px[i+1]-n.px[i],n.pz[i+1]-n.pz[i])*3+w*.4;if(L>ls){ls=L;lp=[x,z,Math.atan2(n.pz[i+1]-n.pz[i],n.px[i+1]-n.px[i])]}}}
      if(bp)out.push({name:n.names[k],x:bp[0],z:bp[1],lx:lp[0],lz:lp[1],a:lp[2],len:Math.round(len),cls:c})}}
  return out}
