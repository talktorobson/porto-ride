// Ground, houses, pavements, road paint, viaducts, rails and water, streamed around the rider.
import * as THREE from 'three';
import {loadPack,bytes,clamp,rng,hash2,PHONE,big,once} from './lib.js';
import {weather,wear,layers,buildingMaterial,buildingDepth,groundMaterial} from './materials.js';
import {Mesher} from './stream.js';
import {sunMap} from './air.js';
import {mirror,MIRROR} from './post.js';
export async function makeCity(G){
  const {world:W,scene,streams,renderer}=G,hide=[],an=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  /** Take away the map's plain building standing at a point; call it from init. */
  G.hideAt=(x,z)=>hide.push([x,z]);
  G.noWall=(x,z)=>hide.some(p=>Math.abs(p[0]-x)<30&&Math.abs(p[1]-z)<30);
  const inside=(R,[x,z])=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  const bmp=async u=>createImageBitmap(await(await fetch(u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const maskTex=b=>{const t=once(new THREE.Texture(b));t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
  const [gC,gN,wC,wN,over]=await Promise.all([layers(big('tex/ground_c.webp'),6,true,an),layers(big('tex/ground_n.webp'),6,false,an),layers(big('tex/wall_c.webp'),10,true,an),layers(big('tex/wall_n.webp'),10,false,an),bmp(big('world/over.webp'))]);
  const shared={gC:{value:gC},gN:{value:gN},noShade:maskTex(new ImageData(new Uint8ClampedArray([255,255,255,255]),1,1)),over:maskTex(over),overRect:new THREE.Vector4(W.x0,W.z0,W.w,W.h)};
  {const t=wear.value=once(new THREE.Texture(await bmp(big('tex/wear.webp'))));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=Math.min(4,an);t.needsUpdate=true}
  {const b=await bmp(big('world/sun.webp')),t=sunMap.shT.value=once(new THREE.Texture(b)),k=PHONE?8:4;t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;sunMap.shR.value.set(W.x0,W.z0,b.width*k,b.height*k)}
  G.tex={gC,gN,wC,wN};G.mat={building:buildingMaterial(wC,wN),depth:buildingDepth()};
  // tiles travel in bundles: all houses in one file, one ground picture per square kilometre
  const housesFile=fetch('world/houses.json').then(r=>{if(!r.ok)throw new Error('houses '+r.status);return r.json()}),houseBytes=async k=>bytes((await housesFile)[k]).buffer;
  const maskBlob=async(x,z)=>{const k=x+'_'+z;if(!W.index.masks.includes(k))return null;const r=await fetch(`world/m_${W.index.maskAt?.[k]||k}.webp`);if(!r.ok)throw new Error('ground '+r.status);return r.blob()};
  // ---- ground: 500 m squares in three finenesses
  const tileMat=new Map();
  function matFor(x,z){const tx=Math.floor((x-W.x0)/1000),tz=Math.floor((z-W.z0)/1000),k=tx+'_'+tz;let m=tileMat.get(k);if(!m){m=groundMaterial(shared);tileMat.set(k,m)}return m}
  const stripMat=new Map(),stripFor=G.stripFor=(x,z)=>{const k=Math.floor((x-W.x0)/1000)+'_'+Math.floor((z-W.z0)/1000);let m=stripMat.get(k);if(!m){m=groundMaterial(shared,{strip:true});stripMat.set(k,m);const g=tileMat.get(k)?.userData.uni;if(g){m.userData.uni.shade.value=g.shade.value;m.userData.uni.sRect.value=g.sRect.value}}return m};
  G.mat.strip=groundMaterial(shared,{strip:true});
  // soft shade between the houses: a picture for each 2 km square, sky seen above, wall distance below (pipeline/07_shade.py)
  const shades=new Map(),shadeFor=(a,b)=>{const k=a+'_'+b;let p=shades.get(k);if(!p)shades.set(k,p=bmp(`world/s_${k}.webp`).then(im=>{const c=new OffscreenCanvas(1002,2004),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);im.close();const d=q.getImageData(0,0,1002,2004).data,n=1002*1002,o=new Uint8Array(n*2);for(let i=0;i<n;i++){o[i*2]=d[i*4];o[i*2+1]=d[(i+n)*4]}
      const t=new THREE.DataTexture(o,1002,1002,THREE.RGFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return once(t)}));return p};
  streams.add({name:'masks',size:1000,radius:PHONE?420:900,drop:PHONE?800:1700,async build(a,b,x,z){const tx=Math.round((x-W.x0)/1000),tz=Math.round((z-W.z0)/1000),k=tx+'_'+tz;if(tx<0||tz<0||x>=W.x0+W.w||z>=W.z0+W.h)return null;
      const blob=await maskBlob(tx,tz);if(!blob)return null;const im=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(1002,2004),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);W.masks.set(k,q.getImageData(0,0,1002,2004).data);
      const sa=tx>>1,sb=tz>>1,sh=await shadeFor(sa,sb).catch(()=>null);const t=maskTex(im),u=matFor(x+1,z+1).userData.uni;if(sh)for(const v of[u,stripFor(x+1,z+1).userData.uni]){v.shade.value=sh;v.sRect.value=new THREE.Vector4(W.x0+sa*2000-2,W.z0+sb*2000-2,2004,2004)}u.mask.value=t;u.mRect.value=new THREE.Vector4(x-1,z-1,1002,1002);const o=new THREE.Object3D;o.userData={k,t,u};return o},
    dispose(o){W.masks.delete(o.userData.k);o.userData.u.mask.value=shared.over;o.userData.u.mRect.value=shared.overRect;o.userData.t.dispose()}});
  const grid=(x,z,S,st)=>{const n=S/st,m=n+1,I=[];let P=new Float32Array((m*m+4*m)*3),N=new Int8Array((m*m+4*m)*4),o=[0,1,0];let k=0;
    const put=(i,j,dy)=>{const X=x+i*st,Z=z+j*st;P[k*3]=X-x;P[k*3+1]=W.heightAt(X,Z)-dy;P[k*3+2]=Z-z;const e=st===5?2.5:st,a=W.heightAt(X-e,Z)-W.heightAt(X+e,Z),b=W.heightAt(X,Z-e)-W.heightAt(X,Z+e),l=Math.hypot(a,2*e,b);N[k*4]=a/l*127;N[k*4+1]=2*e/l*127;N[k*4+2]=b/l*127;return k++};
    for(let j=0;j<m;j++)for(let i=0;i<m;i++)put(i,j,0);
    // near the rider a square that is not flat gets the finer corners between its own, shared with the squares beside it
    const X0=Math.round((x-W.x0)/W.t.cell),Z0=Math.round((z-W.z0)/W.t.cell),mid=st===5&&new Map(),half=(i,j)=>{if(!(i&1||j&1))return j/2*m+i/2;const q=j*(2*n+1)+i;let v=mid.get(q);if(v===undefined)mid.set(q,v=put(i/2,j/2,0));return v};
    if(st===5){let e=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(W.rough(X0+i*2,Z0+j*2))e++;const more=q=>{const o=new q.constructor(q.length+e*5*q.length/(m*m+4*m));o.set(q);return o};P=more(P);N=more(N)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*m+i;if(mid&&W.rough(X0+i*2,Z0+j*2)){for(let q=0;q<2;q++)for(let p=0;p<2;p++){const u=i*2+p,v=j*2+q,b=half(u+1,v),c=half(u,v+1);I.push(half(u,v),c,b,b,c,half(u+1,v+1))}}else I.push(a,a+m,a+1,a+1,a+m,a+m+1)}
    for(const [f,flip] of [[i=>[i,0],1],[i=>[i,n],0],[i=>[0,i],0],[i=>[n,i],1]]){let p0=-1,q0=-1;for(let i=0;i<m;i++){const [a,b]=f(i),p=b*m+a,q=put(a,b,st*1.2);if(i){flip?I.push(p0,p,q0,p,q,q0):I.push(p0,q0,p,p,q0,q)}p0=p;q0=q}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P.slice(0,k*3),3));g.setAttribute('normal',new THREE.BufferAttribute(N.slice(0,k*4),4,true));g.setIndex(I);g.computeBoundingSphere();return g};
  const S=500;for(const [st,r,near] of [[5,650,0],[10,1700,650],[25,14000,1700]]){
    streams.add({name:'ground'+st,lean:true,size:S,radius:r,drop:r+S*.9,build(a,b,x,z){if(x<W.x0||z<W.z0||x>=W.x0+W.w||z>=W.z0+W.h)return null;const m=new THREE.Mesh(grid(x,z,S,st),matFor(x+1,z+1));m.position.set(x,-(st===5?0:st===10?.35:1.2),z);m.receiveShadow=true;m.userData.st=st;m.matrixAutoUpdate=false;m.updateMatrix();return m}})}
  // a coarser square under a finer one is hidden
  const gs=streams.list.filter(o=>o.name.startsWith('ground'));
  G.tick.push(()=>{for(let i=1;i<gs.length;i++)for(const [k,m] of gs[i].live)if(m){let f=false;for(let j=0;j<i;j++)if(gs[j].live.get(k))f=true;m.visible=!f}});
  // ---- houses
  const workers=Array.from({length:PHONE?1:Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-2))},()=>new Worker(new URL('../workers/buildings.js',import.meta.url),{type:'module'})),wait=new Map();let wid=0;
  for(const w of workers)w.onmessage=e=>{const f=wait.get(e.data.id);wait.delete(e.data.id);f(e.data)};
  const have=new Set(W.index.tiles.map(t=>t.join('_')));
  streams.add({name:'houses',lean:true,size:1000,radius:G.far||9000,drop:20000,async build(a,b,x,z){const tx=Math.round((x-W.x0)/1000),tz=Math.round((z-W.z0)/1000);if(!have.has(tx+'_'+tz))return null;
      const url=await houseBytes(tx+'_'+tz),d=await new Promise(f=>{const id=++wid;wait.set(id,f);workers[id%workers.length].postMessage({id,hide,url},[url])});if(d.error){console.error(d.error);return null}
      const o=new THREE.Group;for(const g of d.geo){if(!g.i.length)continue;const q=new THREE.BufferGeometry(),A=(n,a,norm=false)=>q.setAttribute(n,new THREE.BufferAttribute(a,4,norm));A('position',g.p);A('bn',g.n);A('bc',g.c,true);A('buv',g.uv);A('ba',g.a);q.setIndex(new THREE.BufferAttribute(g.p.length/4>65535?g.i:new Uint16Array(g.i),1));
        const s=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<g.p.length;i+=4)for(let c=0;c<3;c++){const v=g.p[i+c]*(c===1?.02:.05);if(v<s[c])s[c]=v;if(v>s[c+3])s[c+3]=v}
        q.boundingSphere=new THREE.Sphere(new THREE.Vector3((s[0]+s[3])/2,(s[1]+s[4])/2,(s[2]+s[5])/2),Math.hypot(s[3]-s[0],s[4]-s[1],s[5]-s[2])/2);
        const m=new THREE.Mesh(q,G.mat.building);m.customDepthMaterial=G.mat.depth;m.castShadow=m.receiveShadow=true;o.add(m)}
      o.position.set(d.ox,0,d.oz);return o}});
  // footprints near the rider: collisions, and G.houses for modules that dress façades
  G.houses=new Map(); // 'tx_tz' -> unpacked footprint tile, with .list = [{ring:[[x,z]..],ef,ground,H,mh,floors,kind,roof,cx,cz,area,fcol,rcol,hid,i}]
  streams.add({name:'solid',size:1000,radius:420,drop:1500,async build(a,b,x,z){const tx=Math.round((x-W.x0)/1000),tz=Math.round((z-W.z0)/1000),k=tx+'_'+tz;if(!have.has(k)||G.houses.has(k))return null;const d=await loadPack(await houseBytes(k));let vi=0,ri=0;const list=[];
      for(let q=0;q<d.nr.length;q++){let first=null;for(let r=0;r<d.nr[q];r++){const n=d.ring[ri++],R=[],E=[],v0=vi;for(let i=0;i<n;i++,vi++){R.push([d.vx[vi]*d.scale+d.x,d.vz[vi]*d.scale+d.z]);E.push(d.op[vi]?0:d.ef[vi])}
          if(d.mh[q]<2.4&&d.kind[q]!==4&&!(first&&first.gone)&&!(!first&&hide.some(p=>inside(R,p))))for(let i=0;i<n;i++){const p=R[i],s=R[(i+1)%n];if(!d.op[v0+i])W.addWall(p[0],p[1],s[0],s[1],d.base[q]-1,d.top[q]+d.hh[q])}
          if(!r)first={ring:R,ef:E,gone:hide.some(p=>inside(R,p))}}
        if(first.gone)continue;
        const R=first.ring;let cx=0,cz=0,ar=0;for(let i=0;i<R.length;i++){const p=R[i],s=R[(i+1)%R.length];cx+=p[0];cz+=p[1];ar+=p[0]*s[1]-s[0]*p[1]}
        list.push({...first,cx:cx/R.length,cz:cz/R.length,area:Math.abs(ar)/2,base:d.base[q],ground:d.base[q]+Math.min(3,(d.top[q]-d.base[q])*.5),H:d.hh[q],mh:d.mh[q],floors:Math.max(1,d.floors[q]),kind:d.kind[q],roof:d.roof[q],fcol:d.fcol[q],rcol:d.rcol[q],hid:d.hid[q],i:q})}
      G.houses.set(k,{list});return null}});
  streets(G);water(G);rails(G);
}
function streets(G){
  const {world:W,streams}=G,N=W.net,Q=250;
  // ---- pavements with granite kerbs
  let K=null,kc=new Map();loadPack('world/kerbs.json').then(k=>{if(k.flat){let a=0;W.flat=new Set(Array.from(k.flat,d=>a+=d))}   // squares without kerbs, cells of 2 m
    for(let r=0;r<k.off.length-1;r++)for(let i=k.off[r];i<k.off[r+1]-1;i++){const x=k.p[i*2]*k.scale+k.x0,z=k.p[i*2+1]*k.scale+k.z0,c=Math.floor(x/Q)+','+Math.floor(z/Q);let l=kc.get(c);if(!l)kc.set(c,l=[]);l.push(i,k.off[r],k.off[r+1])}K=k;add()});
  const add=()=>streams.add({name:'kerbs',lean:true,size:Q,radius:430,build(a,b,x0,z0){const l=kc.get(a+','+b);if(!l)return null;const m=new Mesher;
    const P=(i,s,e)=>{ // corner i with its outward direction
      const n=e-1-s,j=s+((i-s)%n+n)%n,f=q=>{const t=s+((q-s)%n+n)%n;return[K.p[t*2]*K.scale+K.x0,K.p[t*2+1]*K.scale+K.z0]},p=f(j),u=f(j-1),v=f(j+1);let ax=p[0]-u[0],az=p[1]-u[1],bx=v[0]-p[0],bz=v[1]-p[1];const la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;ax/=la;az/=la;bx/=lb;bz/=lb;let nx=az+bz,nz=-ax-bx;const q=Math.max(.5,1+ax*bx+az*bz);return[p[0],p[1],nx/q,nz/q,K.w[j]/20]};
    for(let q=0;q<l.length;q+=3){const i=l[q],s=l[q+1],e=l[q+2],A=P(i,s,e),B=P(i+1,s,e),w=Math.min(A[4],B[4]);if(w<.75)continue;
      const row=(C,w)=>{const o=[],y0=W.heightAt(C[0],C[1]);for(const [d,h] of[[0,-.05],[.02,.13],[.2,.14],[w*.5,.15],[w,.15],[w+.12,-.25]]){const X=C[0]+C[2]*d,Z=C[1]+C[3]*d,y=W.heightAt(X,Z);o.push([X,(y<y0&&y>y0-.12?y0:y)+h,Z])}return o},wa=A[4],wb=B[4],R=row(A,wa),T=row(B,wb),ks=[1,1,1,0,0,0];
      for(let h=0;h<5;h++){const nx=h===0?-1:h===4?1:0,ny=h===0||h===4?.15:1,f=(r,C,k,kk)=>m.v(r[k][0]-x0,r[k][1],r[k][2]-z0,C[2]*nx,ny,C[3]*nx,0,0,null,kk),kk=ks[h];
        const a1=f(R,A,h,kk),b1=f(T,B,h,kk),b2=f(T,B,h+1,kk),a2=f(R,A,h+1,kk);m.i.push(a1,a2,b1,b1,a2,b2)}}
    const g=m.geometry();if(!g)return null;const o=new THREE.Mesh(g,G.stripFor(x0+1,z0+1));o.position.set(x0,0,z0);o.receiveShadow=true;return o}});
  // ---- paint on the road
  const paint=new THREE.MeshStandardMaterial({color:0xd8d6cc,roughness:.75,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const cells=new Map(),put=(x,z,s)=>{const c=Math.floor(x/Q)+','+Math.floor(z/Q);let l=cells.get(c);if(!l)cells.set(c,l=[]);if(l[l.length-1]!==s)l.push(s)};
  for(let s=0;s<N.count;s++){const c=N.cls[s];if(c<=4||N.fl[s]&8)put(N.px[N.off[s]],N.pz[N.off[s]],s)}
  streams.add({name:'paint',lean:true,size:Q,radius:330,build(a,b,x0,z0){const l=cells.get(a+','+b);if(!l)return null;const m=new Mesher;
    const strip=(x,z,dx,dz,len,wid,y=null)=>{const n=Math.max(1,Math.ceil(len/2.5)),nx=-dz,nz=dx;let p=-1,q=-1;for(let i=0;i<=n;i++){const X=x+dx*len*i/n,Z=z+dz*len*i/n,f=s=>{const xx=X+nx*wid/2*s,zz=Z+nz*wid/2*s;return m.v(xx-x0,(y?y(i/n):W.heightAt(xx,zz))+.018,zz-z0,0,1,0)};const u=f(-1),v=f(1);if(i)m.i.push(p,q,u,u,q,v);p=u;q=v}};
    for(const s of l){const o=N.off[s],e=N.off[s+1],w=N.w[s]/10,c=N.cls[s];
      if(N.fl[s]&8){let L=0;for(let i=o;i<e-1;i++)L+=Math.hypot(N.px[i+1]-N.px[i],N.pz[i+1]-N.pz[i]);const ax=N.px[o],az=N.pz[o],bx=N.px[e-1],bz=N.pz[e-1],D=Math.hypot(bx-ax,bz-az);if(D<2.5||D>32||N.lv[o]&3)continue;const dx=(bx-ax)/D,dz=(bz-az)/D;
        for(let t=.4;t<D-.3;t+=1){const X=ax+dx*t,Z=az+dz*t,k=W.maskAt(X,Z);if(k&&k.road<.25)continue;strip(X+dz*1.5,Z-dx*1.5,-dz,dx,3,.5)}continue}
      if(w<5.6||N.fl[s]&4&&c>3)continue;const one=N.fl[s]&3;let d=1.5;
      for(let i=o;i<e-1;i++){if((N.lv[i]|N.lv[i+1])&2)continue;const ax=N.px[i],az=N.pz[i],dx=N.px[i+1]-ax,dz=N.pz[i+1]-az,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,br=N.lv[i]&1&&N.lv[i+1]&1,y=t=>(N.py[i]+(N.py[i+1]-N.py[i])*t);if(L<.1)continue;
        while(d<L){const len=Math.min(2,L-d);if(len>.5){const y1=br?t=>y((d+len*t)/L)+.02:null;if(one&&w>6.2)strip(ax+ux*d,az+uz*d,ux,uz,len,.12,y1);else if(!one)strip(ax+ux*d,az+uz*d,ux,uz,len,.12,y1)}d+=c<3?6:4.5}d-=L}}
    const g=m.geometry();if(!g)return null;const o=new THREE.Mesh(g,paint);o.position.set(x0,0,z0);o.receiveShadow=true;return o}});
  // ---- viaducts and footbridges
  const con=G.mat.concrete=weather(new THREE.MeshStandardMaterial({color:0xa9a59c,roughness:.92}),{stone:G.tex.wC}),tar=G.mat.tar=new THREE.MeshStandardMaterial({color:0x4c4c4e,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const dc=new Map();G.skipDeck=new Set(); // street pieces (segment index) whose deck a landmark draws itself
  for(const d of W.decks)if(d.seg>=0){const c=Math.floor(d.ax/500)+','+Math.floor(d.az/500);let l=dc.get(c);if(!l)dc.set(c,l=[]);l.push(d)}
  streams.add({name:'decks',lean:true,size:500,radius:2600,build(a,b,x0,z0){const l=dc.get(a+','+b);if(!l)return null;const m=new Mesher,r=new Mesher;
    for(const d of l){if(G.skipDeck.has(d.seg))continue;const dx=d.bx-d.ax,dz=d.bz-d.az,L=Math.hypot(dx,dz);if(L<.05)continue;const ux=dx/L,uz=dz/L,e=.15,C=(t,o,h)=>[d.ax+dx*t+ux*(t?e:-e)-uz*o-x0,d.ay+(d.by-d.ay)*t+h,d.az+dz*t+uz*(t?e:-e)+ux*o-z0],q=(M,p,n)=>{const k=p.map(v=>M.v(...v,...n));M.quad(...k)};const w=d.half,car=N.cls[d.seg]<=8,hh=car?1:.35;
      q(r,[C(0,-w,0),C(0,w,0),C(1,w,0),C(1,-w,0)],[0,1,0]);
      for(const s of[-1,1]){const nn=[-uz*s,0,ux*s],f=(p,n)=>q(m,s>0?p:p.slice().reverse(),n);f([C(0,s*(w+.25),-hh),C(1,s*(w+.25),-hh),C(1,s*(w+.25),1),C(0,s*(w+.25),1)].reverse(),nn);f([C(0,s*w,1),C(1,s*w,1),C(1,s*w,-.02),C(0,s*w,-.02)].reverse(),nn.map(v=>-v));f([C(0,s*w,1),C(0,s*(w+.25),1),C(1,s*(w+.25),1),C(1,s*w,1)],[0,1,0])}
      q(m,[C(0,-w-.25,-hh),C(1,-w-.25,-hh),C(1,w+.25,-hh),C(0,w+.25,-hh)],[0,-1,0]);
      const g=W.heightAt(d.ax,d.az),hgt=d.ay-hh-g;if(hgt>3.5&&g>1.2&&(hash2(d.ax*4,d.az*4)%5===0||L>25)&&car){const nr=W.nearestStreet(d.ax,d.az,9,{y:g});if(!nr||nr.dist>nr.w/2+1||Math.abs(nr.y-g)>2){m.box(d.ax-x0,g+hgt/2-.5,d.az-z0,Math.min(w*.6,3),hgt/2+.5,.55,Math.atan2(-uz,ux)+Math.PI/2)}}}
    const o=new THREE.Group,g1=m.geometry(),g2=r.geometry();if(!g1)return null;con.side=tar.side=THREE.DoubleSide;for(const[g,t]of[[g1,con],[g2,tar]]){const k=new THREE.Mesh(g,t);k.castShadow=k.receiveShadow=true;o.add(k)}o.position.set(x0,0,z0);return o}});
  for(const d of W.decks)if(d.seg>=0){const dx=d.bx-d.ax,dz=d.bz-d.az,L=Math.hypot(dx,dz)||1;d.nx=-dz/L;d.nz=dx/L}
  // ---- stairs
  const st=new Map();for(let s=0;s<N.count;s++)if(N.cls[s]===14){const i=N.off[s],c=Math.floor(N.px[i]/Q)+','+Math.floor(N.pz[i]/Q);let l=st.get(c);if(!l)st.set(c,l=[]);l.push(s)}
  const stone=G.mat.stone=weather(new THREE.MeshStandardMaterial({color:0xb0a99c,roughness:.9}),{stone:G.tex.wC});
  streams.add({name:'stairs',lean:true,size:Q,radius:300,build(a,b,x0,z0){const l=st.get(a+','+b);if(!l)return null;const m=new Mesher;for(const s of l)for(let i=N.off[s];i<N.off[s+1]-1;i++){if((N.lv[i]|N.lv[i+1])&2)continue;const dx=N.px[i+1]-N.px[i],dz=N.pz[i+1]-N.pz[i],L=Math.hypot(dx,dz),dy=N.py[i+1]-N.py[i],n=Math.min(60,Math.max(1,Math.ceil(Math.max(Math.abs(dy)/.17,L/1.4)))),w=N.w[s]/20;if(L<.2)continue;for(let k=0;k<n;k++){const t=(k+.5)/n,X=N.px[i]+dx*t,Z=N.pz[i]+dz*t,y=Math.max(N.py[i]+dy*t,W.heightAt(X,Z));m.box(X-x0,y-.35,Z-z0,L/n/2+.01,.42,w,Math.atan2(-dz,dx))}}
    const g=m.geometry();if(!g)return null;const o=new THREE.Mesh(g,stone);o.position.set(x0,0,z0);o.castShadow=o.receiveShadow=true;return o}});
  // ---- garden and retaining walls
  const wc=new Map(),V=W.walls;for(let k=0;k<V.k.length;k++){const i=V.off[k],c=Math.floor((V.p[i*2]*V.scale+V.x0)/Q)+','+Math.floor((V.p[i*2+1]*V.scale+V.z0)/Q);let l=wc.get(c);if(!l)wc.set(c,l=[]);l.push(k)}
  const hedge=new THREE.MeshStandardMaterial({map:leaves(),roughness:.9}),wall=weather(new THREE.MeshStandardMaterial({color:0xb9b2a5,roughness:.95}),{stone:G.tex.wC});
  streams.add({name:'walls',lean:true,size:Q,radius:420,build(a,b,x0,z0){const l=wc.get(a+','+b);if(!l)return null;const m=new Mesher,h=new Mesher;for(const k of l)for(let i=V.off[k];i<V.off[k+1]-1;i++){const f=j=>[V.p[j*2]*V.scale+V.x0,V.p[j*2+1]*V.scale+V.z0],[ax,az]=f(i),[bx,bz]=f(i+1),L=Math.hypot(bx-ax,bz-az);if(L<.1||G.noWall((ax+bx)/2,(az+bz)/2))continue;if(V.k[k]===4){clip(h,ax-x0,az-z0,bx-x0,bz-z0,L,(x,z)=>W.heightAt(x+x0,z+z0));continue}const n=Math.max(1,Math.ceil(L/6)),M=m,t=V.k[k]===2?.8:.16,H=V.k[k]===2?5:V.k[k]===3||V.k[k]===5?.9:1.7;
      for(let s=0;s<n;s++){const u=(s+.5)/n,X=ax+(bx-ax)*u,Z=az+(bz-az)*u,ya=W.heightAt(X-(bz-az)/L,Z+(bx-ax)/L),yb=W.heightAt(X+(bz-az)/L,Z-(bx-ax)/L),y=Math.max(ya,yb),lo=Math.min(ya,yb)-1;M.box(X-x0,(y+H*.6+lo)/2,Z-z0,L/n/2+.02,(y+H*.6-lo)/2,t,Math.atan2(az-bz,bx-ax))}}
    const o=new THREE.Group;for(const[M,t]of[[m,wall],[h,hedge]]){const g=M.geometry();if(g){const k=new THREE.Mesh(g,t);k.castShadow=k.receiveShadow=true;o.add(k)}}o.position.set(x0,0,z0);return o}});
}
/** A clipped hedge from a to b: a rounded bank of leaves that follows the ground, 1.05 m high and .8 m thick. */
const HEDGE=[[-.36,-.3],[-.41,.45],[-.33,.92],[0,1.05],[.33,.92],[.41,.45],[.36,-.3]];
function clip(M,ax,az,bx,bz,L,ground){const ux=(bx-ax)/L,uz=(bz-az)/L,n=Math.max(1,Math.round(L/.8)),wob=(x,z,k)=>((hash2(Math.round(x*5)+k*31,Math.round(z*5))%100)/100-.5)*.11;let prev=null;
  for(let i=0;i<=n;i++){const e=i===0?-.3:i===n?.3:0,s=i/n*L+e,cx=ax+ux*s,cz=az+uz*s,y=ground(cx,cz),row=HEDGE.map(([d,h],k)=>{const w=k&&k<6?wob(cx,cz,k):0,q=d*(1+w),len=Math.hypot(d,.45);return M.v(cx-uz*q,y+h+w,cz+ux*q,-uz*d/len,k===3?1:h>.8?.75:.15,ux*d/len,s*.8,k*.42)});
    if(prev)for(let k=0;k<6;k++)M.quad(prev[k],prev[k+1],row[k+1],row[k]);
    if(!i||i===n)for(let k=1;k<5;k++){const t=i?[row[0],row[k],row[k+1]]:[row[0],row[k+1],row[k]];M.i.push(...t);if(k===4)M.i.push(...(i?[row[0],row[5],row[6]]:[row[0],row[6],row[5]]))}
    prev=row}}
/** Small leaves, painted once. */
function leaves(){const c=new OffscreenCanvas(256,256),x=c.getContext('2d'),r=rng(77);x.fillStyle='#10190b';x.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){const t=i/2600,px=r()*256,py=r()*256,l=3+r()*4,a=r()*6.3;x.fillStyle=`hsl(${84+r()*26},${34+r()*18}%,${9+t*20+r()*7}%)`;for(const dx of[0,-256])for(const dy of[0,-256]){x.beginPath();x.ellipse(px+dx+(px<20?256:0),py+dy+(py<20?256:0),l,l*.55,a,0,7);x.fill()}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function rails(G){const {world:W,streams}=G,R=W.rails,Q=500,c=new Map();for(let s=0;s<R.cls.length;s++)for(let i=R.off[s];i<R.off[s+1]-1;i++){if((R.lv[i]|R.lv[i+1])&2)continue;const k=Math.floor(R.p[i*2]/Q)+','+Math.floor(R.p[i*2+1]/Q);let l=c.get(k);if(!l)c.set(k,l=[]);l.push(s,i)}
  const steel=new THREE.MeshStandardMaterial({color:0x8d8f93,roughness:.35,metalness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  streams.add({name:'rails',lean:true,size:Q,radius:600,build(a,b,x0,z0){const l=c.get(a+','+b);if(!l)return null;const m=new Mesher;for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1],ax=R.p[i*2],az=R.p[i*2+1],bx=R.p[i*2+2],bz=R.p[i*2+3],L=Math.hypot(bx-ax,bz-az);if(L<.1)continue;const ux=(bx-ax)/L,uz=(bz-az)/L,br=(R.lv[i]|R.lv[i+1])&1,up=R.cls[s]===3?.18:.02,g=R.cls[s]===3?.83:.72;
      for(const e of[-g,g]){const k=[];for(const[t,o]of[[0,-.035],[0,.035],[1,.035],[1,-.035]]){const X=ax+(bx-ax)*t-uz*(e+o),Z=az+(bz-az)*t+ux*(e+o);k.push(m.v(X-x0,(br?R.h[i+t]+.05:W.heightAt(X,Z))+up,Z-z0,0,1,0))}m.quad(...k)}}
    const g=m.geometry();if(!g)return null;const o=new THREE.Mesh(g,steel);o.position.set(x0,0,z0);steel.side=THREE.DoubleSide;return o}})}
function water(G){
  const {world:W,scene}=G,n=256,c=new OffscreenCanvas(n,n),q=c.getContext('2d'),im=q.createImageData(n,n),h=new Float32Array(n*n),r=rng(4);
  const wv=Array.from({length:46},()=>{const a=r()*6.283,f=1+Math.floor(r()*r()*22);return[Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),r()*6.283,1/(f+2)]});
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(const[a,b,p,k]of wv)s+=Math.sin((a*i+b*j)/n*6.2832+p)*k;h[j*n+i]=s}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=h[j*n+i],dx=(h[j*n+(i+1)%n]-a)*5,dy=(h[((j+1)%n)*n+i]-a)*5,l=Math.hypot(dx,dy,1),k=(j*n+i)*4;im.data[k]=128-dx/l*127;im.data[k+1]=128-dy/l*127;im.data[k+2]=128+127/l;im.data[k+3]=255}
  q.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;
  const m=G.mat.water=new THREE.MeshStandardMaterial({color:0x23423f,roughness:.16,metalness:0,envMapIntensity:1.1}),time={value:0};G.tick.push(dt=>{time.value+=dt});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,mirror);s.uniforms.wT={value:t};s.uniforms.time=time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D wT;uniform float time;varying vec3 vW;vec3 wNn;'+MIRROR).replace('#include <normal_fragment_maps>',`{vec2 p=vW.xz;float d=length(vViewPosition);vec2 a=texture2D(wT,p/9.+time*vec2(.02,.013)).xy+texture2D(wT,p.yx/23.-time*vec2(.011,.017)).xy+texture2D(wT,p/71.+time*.006).xy-1.5;a*=mix(.2,.035,smoothstep(10.,500.,d));wNn=normalize(vec3(a.x,1.,a.y));normal=normalize((viewMatrix*vec4(a.x,1.,a.y,0.)).xyz);}`).replace('#include <opaque_fragment>',`{vec3 I=normalize(vW-cameraPosition);float Fr=.03+.97*pow(1.-clamp(-dot(I,wNn),0.,1.),5.);vec3 Rr=reflect(I,wNn);Rr.y=abs(Rr.y)+.005;float dd=length(vViewPosition);vec4 h=ssr(vW,normalize(Rr)*max(1.,dd*.06),fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))));outgoingLight=mix(outgoingLight,h.rgb,h.a*Fr);}\n#include <opaque_fragment>`)};
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(60000,60000).rotateX(-Math.PI/2),m);sea.position.set(0,W.level=1,0);sea.receiveShadow=true;scene.add(sea);G.sea=sea;
  // granite quays along the river, and still water in ponds
  const S=W.shore,M=new Mesher;
  for(let k=0;k<S.off.length-1;k++)for(let i=S.off[k];i<S.off[k+1]-1;i++){const ax=S.p[i*2],az=S.p[i*2+1],bx=S.p[i*2+2],bz=S.p[i*2+3],L=Math.hypot(bx-ax,bz-az);if(L<.2)continue;let ux=(bx-ax)/L,uz=(bz-az)/L,nx=-uz,nz=ux;const mx=(ax+bx)/2,mz=(az+bz)/2;if(W.heightAt(mx+nx*7,mz+nz*7)>W.heightAt(mx-nx*7,mz-nz*7)){nx=-nx;nz=-nz}
    if(mx<-5150||W.heightAt(mx-nx*7,mz-nz*7)>16)continue; // the ocean front keeps its sand and rocks
    const st=W.nearestStreet(mx,mz,28);if(!st)continue;const y=Math.max(3.4,Math.min(6.5,W.heightAt(mx-nx*5,mz-nz*5)))+.02,o=[[-4.5,-.6],[-1,0],[2.6,0],[2.6,-7]];let e=.1;
    for(let j=0;j<3;j++){const f=(x,z,s,[d,h])=>M.v(x+nx*d+ux*s,y+h,z+nz*d+uz*s,j===2?nx:0,j===2?0:1,j===2?nz:0),q=[f(ax,az,-e,o[j]),f(bx,bz,e,o[j]),f(bx,bz,e,o[j+1]),f(ax,az,-e,o[j+1])];M.quad(...q)}}
  const g=M.geometry();if(g){const s=G.mat.quay=weather(new THREE.MeshStandardMaterial({color:0xa59f92,roughness:.9,side:THREE.DoubleSide}),{stone:G.tex.wC,k:1.3}),k=new THREE.Mesh(g,s);k.receiveShadow=k.castShadow=true;scene.add(k)}
  const pm=new THREE.MeshStandardMaterial({color:0x24382f,roughness:.08});for(let k=0;k<S.poff.length-1;k++){const p=[];let y=1e9;for(let i=S.poff[k];i<S.poff[k+1];i++){p.push(new THREE.Vector2(S.pp[i*2],-S.pp[i*2+1]));y=Math.max(y===1e9?-1e9:y,W.heightAt(S.pp[i*2],S.pp[i*2+1]))}if(p.length<3)continue;const e=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(p)).rotateX(-Math.PI/2),pm);e.position.y=y+.12;scene.add(e)}
}
