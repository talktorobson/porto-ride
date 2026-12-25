// Names of buildings and streets: which house carries which name, brown boards by the sights, and street name posts at the crossings.
import * as THREE from 'three';
import {Mesher} from '../stream.js';
import {clamp} from '../lib.js';
import {fold} from './facades_shops.js';
import {ready} from './site.js';
const PI=Math.PI,Q=100,
  GENERIC=/^(edif[ií]cios? n[ao]s? .*|cl[ií]nica|mercado|bloco|edif[ií]cio|entrada|sede|bar|loja|garagem|parque|escola|torre|pavilh[aã]o|portaria|anexo|cantina|biblioteca|capela|igreja|audit[oó]rio|balne[aá]rios?|wc|sanit[aá]rios|arrumos|armaz[eé]m|oficinas?|recep[cç][aã]o|bloco.*|edif[ií]cio de .*|edif[ií]cio tend.*|conjunto .*|lote .*|pt .*|posto de transf.*|esta[cç][aã]o elevat.*|torre \w+|casa mortu.*|capela mortu.*)( \w)?$/,
  SIGHT=/^(igreja|capela|s[eé] |pal[aá]cio|palacete|museu|teatro|coliseu|torre|esta[cç][aã]o|mercado|convento|mosteiro|livraria|casa da m|casa do inf|casa museu|c[aâ]mara|hospital|universidade|faculdade|forte|fortaleza|castelo|farol|alf[aâ]ndega|centro|bolhao|cadeia|biblioteca|cinema|hotel|grande hotel|escola|instituto|conservat|funda|caves|galeria|tribunal|quartel|reitoria|pavilh)/;
const short=n=>{n=n.split(';')[0].split(' / ')[0].replace(/\s*\(.*?\)/g,'').replace(/^Edif[ií]cios? [–-] /,'').replace(/ [–-] .*/,'').replace(/^Edif[ií]cio d(o|a|os|as) (?=["“”A-Z])/,'').replace(/["“”]/g,'').trim();
  if(n.length>52)n=n.slice(0,52).replace(/\s\S*$/,'').replace(/(\s(de|da|do|dos|das|e|a|o|para|em|no|na|,))+$/i,'');return n};
export async function init(G){
  const W=G.world,N=W.net,D=await fetch('world/places.json').then(r=>r.json()).catch(()=>({list:[],loose:[]}));
  const grid=(q)=>{const m=new Map;return{m,put(x,z,v){const k=Math.floor(x/q)*8192+Math.floor(z/q);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(v)},*near(x,z,r){for(let a=Math.floor((x-r)/q);a<=Math.floor((x+r)/q);a++)for(let b=Math.floor((z-r)/q);b<=Math.floor((z+r)/q);b++)yield*m.get(a*8192+b)||[]}}};
  // what already stands on a shop front is not written twice
  const shops=grid(50),named=grid(50);for(const p of D.list)shops.put(p[0],p[1],[p[0],p[1],fold(p[6])]);
  const said=(x,z,k)=>{for(const[a,b,n]of shops.near(x,z,45))if(Math.hypot(a-x,b-z)<45&&(n===k||n.length>5&&k.includes(n)||k.length>5&&n.includes(k)))return true;return false};
  const all=[];for(const[n,x,z]of W.index.named){const name=short(n),k=fold(name);if(name.length<4||GENERIC.test(k)||/onde (morreu|nasceu)/.test(k))continue;const e={name,x,z,sight:SIGHT.test(k),wall:false,shop:said(x,z,k)};all.push(e);named.put(x,z,e)}
  const inside=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  G.names={all,
    /** Gives a house its name and the wall that carries it: the longest one on a street. */
    claim(b){if(b.kind===1||b.mh>0||b.H<4)return;const r=Math.sqrt(b.area)+12;for(const e of named.near(b.cx,b.cz,r)){if(e.shop||!inside(b.ring,e.x,e.z))continue;const R=b.ring;let w=-1,best=2.2;
      for(let i=0;i<R.length;i++){if(b.ef[i]!==2)continue;const p=R[i],q=R[(i+1)%R.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<best)continue;const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,s=W.nearestStreet(mx,mz,16);if(!s)continue;const v=Math.min(L,14)-s.dist*.4;if(v>best){best=v;w=i}}
      if(w>=0){b.title=e.name;b.titleWall=w;e.wall=true}return}},
    /** The nearest sight to a point, for the words on the screen. */
    near(x,z,r=32){let b=null,d=r;for(const e of named.near(x,z,r)){if(!e.sight)continue;const q=Math.hypot(e.x-x,e.z-z);if(q<d){d=q;b=e}}return b?.name||null}};
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.1}),STEEL=[.16,.17,.18],WHITE=[.86,.87,.84],BLUE=[.03,.09,.3],BROWN=[.16,.07,.03],CREAM=[.85,.8,.7];
  const ST={kind:'tile',fg:[20,52,128],bold:true,font:'',caps:false,below:'',lines:2},SI={kind:'tile',fg:[250,244,230],bold:true,font:'',caps:false,below:'',lines:2};
  function board(m,L,X0,Z0,x,y,z,yaw,w,h,spec,name,face,rim,both=true){
    m.box(x-X0,y,z-Z0,w/2,h/2,.018,yaw,rim);const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const g of both?[1,-1]:[1]){const nx=s*g,nz=c*g;m.box(x-X0+nx*.02,y,z-Z0+nz*.02,w/2-.02,h/2-.02,.003,yaw,face);
      L.push({x:x+nx*.03,y,z:z+nz*.03,rx:c*g,rz:-s*g,w:w-.1,h:h-.07,key:name+'|nm'+spec.fg.join()+w+'x'+h,spec:{...spec,name},glow:0,d:0,want:0,cell:null})}}
  const width=(n,a,b)=>Math.round(clamp(n.length*.075,a,b)*20)/20;
  /** Junctions of named streets in one square: {x,z,l:[[name,dx,dz,w,class]]} */
  function crossings(a,b){const M=new Map;for(let i=a*2;i<a*2+2;i++)for(let j=b*2;j<b*2+2;j++){const l=W.segCells.get(i*4096+j);if(!l)continue;for(let k=0;k<l.length;k+=2){const s=l[k],q=l[k+1],n=N.name[s],c=N.classes[N.cls[s]];if(!n||N.lv[q]&2)continue;const dx=N.px[q+1]-N.px[q],dz=N.pz[q+1]-N.pz[q],d=Math.hypot(dx,dz)||1;
        for(const v of[q,q+1]){const x=N.px[v],z=N.pz[v];if(Math.floor(x/Q)!==a||Math.floor(z/Q)!==b)continue;const key=Math.round(x*2)+','+Math.round(z*2);let e=M.get(key);if(!e)M.set(key,e={x,z,l:[]});const nm=N.names[n],o=e.l.find(t=>t[0]===nm);if(o){o[3]=Math.max(o[3],N.w[s]/10)}else e.l.push([nm,dx/d,dz/d,N.w[s]/10])}}}
    return[...M.values()].filter(e=>e.l.length>1)}
  /** A free spot on the pavement round a point. */
  function spot(x,z,r0,r1,far,ok){const S=G.street;for(let r=r0;r<=r1;r+=.7)for(let i=0;i<16;i++){const t=i*2.39996,X=x+Math.sin(t)*r,Z=z+Math.cos(t)*r,m=W.maskAt(X,Z);if(!m||m.road>-.4||!far&&m.road<-1.7||m.bike>-.3||m.green>.5||!S.clear(X,Z,.5)||!S.free(X,Z,.3)||G.riverside?.hit(X,Z,.6))continue;if(Math.abs(W.surfaceAt(X,Z,W.heightAt(X,Z)+3)-W.heightAt(X,Z))>.3||ok&&!ok(X,Z))continue;return[X,Z]}return null}
  const known=new Map; // decided once a square: its own posts would be in the way the second time
  function decide(a,b,x0,z0){const S=G.street,out=[],used=[];
    for(const e of crossings(a,b)){if(used.some(u=>Math.hypot(u[0]-e.x,u[1]-e.z)<16))continue;const big=Math.max(...e.l.map(t=>t[3])),p=spot(e.x,e.z,big/2+.8,big/2+6.5);if(!p||!S.claim(p[0],p[1],1.1,'nm'+Math.round(e.x)+'_'+Math.round(e.z)))continue;
      used.push([e.x,e.z]);const y=S.gy(...p);W.addPost(p[0],p[1],.08,y-.5,y+3);out.push({p,y,l:e.l.slice(0,3)})}
    for(const e of named.near(x0+Q/2,z0+Q/2,Q/2)){if(Math.floor(e.x/Q)!==a||Math.floor(e.z/Q)!==b||!e.sight||e.shop||e.wall)continue;
      const s=W.nearestStreet(e.x,e.z,70);if(!s)continue;const d=Math.hypot(e.x-s.x,e.z-s.z)||1,ux=(e.x-s.x)/d,uz=(e.z-s.z)/d,w=width(e.name,1.3,2.1),yaw=Math.atan2(s.dx,s.dz),c=Math.cos(yaw),q=Math.sin(yaw);
      const p=spot(s.x+ux*(s.w/2+1.2),s.z+uz*(s.w/2+1.2),0,9,true,(x,z)=>[-1,1].every(k=>{const X=x+c*k*w/2,Z=z-q*k*w/2,m=W.maskAt(X,Z);return m&&m.road<-.4&&S.clear(X,Z,.3)}));if(!p||!S.claim(p[0],p[1],1.3,'ns'+Math.round(e.x)+'_'+Math.round(e.z)))continue;
      const[x,z]=p,y=S.gy(x,z);W.addWall(x-c*w/2,z+q*w/2,x+c*w/2,z-q*w/2,y-.5,y+2.6);out.push({p,y,sight:e.name,w,yaw})}
    return out}
  function draw(list,x0,z0){if(!list.length)return null;const m=new Mesher,L=[];
    for(const{p:[x,z],y,l,sight,w,yaw}of list)if(sight){const c=Math.cos(yaw),q=Math.sin(yaw);for(const k of[-1,1])m.box(x+c*k*(w/2-.12)-x0,y+1.25,z-q*k*(w/2-.12)-z0,.03,1.25,.03,yaw,STEEL);board(m,L,x0,z0,x,y+2.32,z,yaw,w,.5,SI,sight,BROWN,CREAM)}
      else{{const h=2.92-(l.length-1)*.38-.17;m.box(x-x0,y+h/2,z-z0,.03,h/2,.03,0,STEEL);m.box(x-x0,y+(h+3.08)/2,z-z0,.012,(3.08-h)/2,.012,0,STEEL)}l.forEach(([n,dx,dz],i)=>board(m,L,x0,z0,x,y+2.92-i*.38,z,Math.atan2(-dz,dx),width(n,1.05,1.7),.34,ST,n,WHITE,BLUE))}
    const o=new THREE.Mesh(m.geometry(),mat);o.position.set(x0,0,z0);o.castShadow=o.receiveShadow=true;o.userData.signs=L;G.signs.add(L);return o}
  G.streams.add({name:'names',size:Q,radius:G.touch?80:110,dispose(o){if(o.userData.signs)G.signs.remove(o.userData.signs)},build(a,b,x0,z0){
    if(x0<W.x0||z0<W.z0||x0>=W.x0+W.w||z0>=W.z0+W.h)return null;const k=a*8192+b;if(known.has(k))return draw(known.get(k),x0,z0);
    return Promise.all([[.02,.02],[.98,.02],[.02,.98],[.98,.98]].map(([i,j])=>ready(G,x0+i*Q,z0+j*Q))).then(async ok=>{if(!ok.every(Boolean))return null;if(G.riverside)for(const i of[0,1])for(const j of[0,1])await G.riverside.around(a*2+i,b*2+j);const l=decide(a,b,x0,z0);known.set(k,l);return draw(l,x0,z0)})}});
}
