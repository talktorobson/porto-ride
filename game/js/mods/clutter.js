// What makes a street look lived in: grass and weeds, scrub on bare ground, stains, covers and paint on the road, café islands, market stalls,
// parked bicycles, works, crates and bags by the doors, paper flags over old streets and the wires of the tram.
// Plants are pictures of scanned plants (pipeline/clutter_plants.py), things are scanned models cut down hard (pipeline/clutter_props.py).
import * as THREE from 'three';
import {rng,hash2,clamp,lerp,loadPack,once} from '../lib.js';
import {Mesher} from '../stream.js';
import {ready,wallRay,inside as within,wallGap} from './site.js';
const inside=(G,x,z)=>{const b=within(G,x,z);return b&&b.kind!==4?b:null}; // under an open roof there is ground too
const A='assets/clutter/',TAU=Math.PI*2;
const picture=async(u,o={})=>{const b=await createImageBitmap(await(await fetch(A+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=once(new THREE.Texture(b));t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=o.an||4;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
const A2C={alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}; // soft edges by coverage, the page stays opaque
// smooth noise on the ground, for patches
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>(hash2(a,b)&1023)/1023;return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
const LUSH=0,DRY=1,MEADOW=2,NETTLE=3,WEEDS=4,FERN=5,BUSH=6,SHRUB=7,ROSETTE=8,TURF=9,STRAW=10,CLOVER=11;
const OLD=[[-100,60,950],[-420,-200,500],[-350,900,420]]; // old quarters: paper flags, chairs at the door

export async function init(G){
  const W=G.world,N=W.net,S=G.street,touch=G.touch,an=Math.min(touch?4:8,G.renderer.capabilities.getMaxAnisotropy());if(!S)return;
  const[plants,pc,pn,PK]=await Promise.all([picture('plants.webp',{srgb:true,an}),picture('props_c.webp',{srgb:true,an}),picture('props_n.webp',{an:2}),loadPack(A+'props.json')]);
  props(G,S,pc,pn,PK);const cover=plantCover(G,S,plants);G.clutter={cover};
  life(G,S);marks(G,S,an);strings(G,S);
}
// ---------------------------------------------------------------- scanned things, one batch
function props(G,S,map,nr,P){
  const mat=new THREE.MeshStandardMaterial({map,normalMap:nr,alphaTest:.5});
  mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float metal;varying float vMt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMt=metal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vMt;').replace('#include <roughnessmap_fragment>','vec3 nrT=texture2D(normalMap,vNormalMapUv).xyz;float roughnessFactor=clamp(nrT.z,.2,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMt;')
      .replace('#include <normal_fragment_maps>','{vec3 q=vec3(nrT.xy*2.-1.,0.);q.z=sqrt(max(.05,1.-dot(q.xy,q.xy)));normal=normalize(tbn*q);}')};
  const n=P.names.length,batch=new THREE.BatchedMesh(G.touch?1500:2400,P.vo[n],P.off[n],mat);batch.sortObjects=false;batch.frustumCulled=false;batch.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e5);batch.matrixAutoUpdate=false;batch.castShadow=batch.receiveShadow=true;
  const nn=new Int8Array(P.n.buffer,P.n.byteOffset,P.n.length),name={table:'ctable',chair:'cchair'};
  for(let i=0;i<n;i++){const a=P.vo[i],b=P.vo[i+1],c=b-a,g=new THREE.BufferGeometry(),p=new Float32Array(c*3),m=new Float32Array(c*3),u=new Float32Array(c*2),mt=new Float32Array(c).fill(P.metal[i]);for(let k=0;k<c*3;k++){p[k]=P.p[a*3+k]/4000;m[k]=nn[a*3+k]/127}for(let k=0;k<c*2;k++)u[k]=P.u[a*2+k]/65535;
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(m,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setAttribute('metal',new THREE.BufferAttribute(mt,1));g.setIndex(new THREE.BufferAttribute(P.ix.slice(P.off[i],P.off[i+1]),1));
    S.other[name[P.names[i]]||P.names[i]]=[batch,batch.addGeometry(g)]}
  // chairs and tables beyond a few steps are drawn with a quarter of the triangles
  for(const[k,l]of[['ctable','table_low'],['cchair','chair_low'],['mono','mono_low']])S.other[k][2]=S.other[l][1];
  const lod=S.lod,R2=G.touch?196:576;let next=0;const look=(q,i)=>{const dx=q[0]-G.camera.position.x,dz=q[1]-G.camera.position.z,w=dx*dx+dz*dz<R2*(q[3]?1.2:1);if(w!==q[3]){q[3]=w;batch.setGeometryIdAt(i,q[2][w?1:2])}};G.late.push(()=>{if(!G.still&&G.time<next)return;next=G.time+.25;lod.forEach(look)});
  G.scene.add(batch);S.props=batch}
// ---------------------------------------------------------------- plants
/** Upright cards and flat tufts. Each plant has its own distance at which it has shrunk to nothing, so none ever pops up. */
function plantCover(G,S,map){
  const W=G.world,touch=G.touch,RM=touch?52:85,Q=8,time={value:0},eye={value:new THREE.Vector3};
  const card=()=>{const p=[],t=[],ix=[];for(let a=0;a<3;a++){const c=Math.cos(a*TAU/6+.3),s=Math.sin(a*TAU/6+.3),b=a*4,o=(a-1)*.10;for(const[u,v]of[[-.5,0],[.5,0],[.5,1],[-.5,1]]){p.push(c*u-s*o,v,s*u+c*o);t.push(a===1?.5-u:u+.5,1-v)}ix.push(b,b+1,b+2,b,b+2,b+3)}return[p,t,ix]};
  const flat=()=>[[-.5,0,-.5,-.5,0,.5,.5,0,.5,.5,0,-.5],[0,0,0,1,1,1,1,0],[0,1,2,0,2,3]];
  const uni={uT:time,uEye:eye,uSun:{value:G.sunDir}};
  const crowd=([p,t,ix],lying,cap)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(t),2));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(p.length).map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);g.userData.keep=true;
    const at=['iA','iB','iC'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a});g.instanceCount=0;
    const m=new THREE.MeshStandardMaterial({map,roughness:.85,side:THREE.DoubleSide,alphaTest:lying?.4:.38,polygonOffset:lying,polygonOffsetFactor:-6,polygonOffsetUnits:-6,...A2C});m.customProgramCacheKey=()=>'cover'+lying;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 iA,iB,iC;uniform float uT;uniform vec3 uEye;varying vec3 vCv;varying vec2 vCu;`)
      // iA place and turn, iB width height kind range, iC slope x z, tint, dryness
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(-iC.x,1.,-iC.y));').replace('#include <begin_vertex>',`float cd=distance(uEye,iA.xyz),cz=1.-smoothstep(iB.w*.62,iB.w,cd),c1=cos(iA.w),s1=sin(iA.w);
  vec3 q0=position*vec3(iB.x,iB.y,iB.x)*cz;q0=vec3(q0.x*c1+q0.z*s1,q0.y,-q0.x*s1+q0.z*c1);${lying?'':`float gu=.5+.5*sin(uT*.7+iA.x*.05+iA.z*.04);q0.xz+=vec2(.8,.6)*position.y*position.y*iB.y*(sin(uT*1.9+iA.x*1.3+iA.z)*.10+.10)*(.35+gu);`}
  q0.y+=dot(q0.xz,iC.xy)${lying?'':'*(1.-.75*position.y)'};vec3 transformed=q0+iA.xyz;vCv=vec3(position.y,iC.z,iC.w);
  float kk=floor(iB.z+.5);vCu=${lying?'(vec2(1024.+mod(kk,2.)*512.,floor((kk-8.)*.5)*512.)+uv*508.+2.)/vec2(2048.,1024.)':'(vec2(mod(kk,2.)*512.,floor(kk*.5)*256.)+uv*vec2(508.,254.)+vec2(2.,1.))/vec2(2048.,1024.)'};`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCv;varying vec2 vCu;').replace('#include <map_fragment>',`vec4 lf=texture2D(map,vCu);vec2 e=fwidth(vCu)*vec2(2048.,1024.);lf.a*=1.+.09*max(0.,log2(max(max(e.x,e.y),1.)));diffuseColor.a=min(1.,lf.a);
  float gr=dot(lf.rgb,vec3(.35,.55,.1));vec3 cc=lf.rgb*mix(vec3(.92,1.12,.78),vec3(1.38,1.34,1.04),vCv.y);cc=mix(cc,gr*vec3(1.75,1.48,1.),max(vCv.z,0.));if(vCv.z<-.5)cc*=vec3(.74,.93,.62);cc=mix(vec3(dot(cc,vec3(.3,.6,.1))),cc,.86);diffuseColor.rgb=cc${lying?'':'*mix(.62,1.12,smoothstep(0.,.55,vCv.x))'};`)
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') // both faces are lit like the ground they stand on
      .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS>0
{float bk=pow(saturate(dot(normalize(vViewPosition),-directLight.direction)),3.);reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.25,1.2,.5)*.318*(${lying?'.05':'.10+.6*bk*smoothstep(.1,.8,vCv.x)'});}
#endif`).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.25;reflectedLight.indirectSpecular*=.25;')};
    const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.matrixAutoUpdate=false;e.receiveShadow=true;e.visible=false;G.scene.add(e);return{g,at,e,cap,n:0}};
  const up=crowd(card(),false,touch?5200:14000),low=crowd(flat(),true,touch?1500:4000);
  // ---- what grows on a square of 8 m
  const cells=new Map,have=new Set(W.index.tiles.map(t=>t.join('_'))),nr=[0,1,0],B=[.95,.95,.95,.95,.62,1.05,1.3,1,1,1,1,1];
  const lawns=(W.index.mown||[]).map(q=>[q,Math.min(...q.map(p=>p[0])),Math.max(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[1]))]),mown=(x,z)=>{for(const[q,a,b,c,d]of lawns){if(x<a||x>b||z<c||z>d)continue;let s=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const p=q[i],o=q[j];if(p[1]>z!==o[1]>z&&x<(o[0]-p[0])*(z-p[1])/(o[1]-p[1])+p[0])s=!s}if(s)return true}return false};
  const open=(x,z)=>{const k=Math.floor((x-W.x0)/1000)+'_'+Math.floor((z-W.z0)/1000);return W.masks.has(k)&&(!have.has(k)||G.houses.has(k))};
  const seed=(a,b)=>{const x0=a*Q,z0=b*Q,cx=x0+Q/2,cz=z0+Q/2;if(!open(cx,cz))return null;const r=rng(hash2(a,b)^0x2f1d),L=[],F=[],m0=W.maskAt(cx,cz);if(!m0||W.heightAt(cx,cz)<1.6)return[L,F];
    W.normalAt(cx,cz,nr);const sx=-nr[0]/nr[1],sz=-nr[2]/nr[1],steep=Math.hypot(sx,sz);
    // range: most plants are seen from close by only, one in ten from afar
    const add=(x,z,k,s,o={})=>{const u=r(),R=o.far??(k>7?lerp(13,RM*.62,u**2.2):lerp(touch?13:20,RM,u**1.9)),l=k>7?F:L;if(!o.y&&k<6)s*=1+.9*u**1.9;const w=B[k]*s*(o.w||1);l.push([x,(o.y??W.heightAt(x,z))+(k>7?.02:-.015),z,r()*TAU,w,(k>7?1:B[k]*.5*s*lerp(.8,1.2,r())),k,Math.max(R,Math.min(RM,w*16)),sx,sz,clamp(vn(x*.15,z*.15)*.8+r()*.35-.1,0,1),o.dry||(k===LUSH||k===TURF?-1:0)])};
    // footways through the green stay open
    const P=[],sg=W.segCells.get(Math.floor(cx/50)*4096+Math.floor(cz/50))||[];for(let q=0;q<sg.length;q+=2){const i=sg[q+1],w=N_w(sg[q]);const ax=W.net.px[i],az=W.net.pz[i],bx=W.net.px[i+1],bz=W.net.pz[i+1];if(Math.max(ax,bx)<x0-4||Math.min(ax,bx)>x0+Q+4||Math.max(az,bz)<z0-4||Math.min(az,bz)>z0+Q+4)continue;P.push([ax,az,bx-ax,bz-az,(bx-ax)**2+(bz-az)**2||1,w])}
    const path=(x,z)=>{for(const[ax,az,dx,dz,l,w]of P){const t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1);if(Math.hypot(ax+dx*t-x,az+dz*t-z)<w)return true}return false};
    const near=[[1,1],[7,1],[4,4],[1,7],[7,7]].map(([u,v])=>W.maskAt(x0+u,z0+v)),bank=steep>.27&&!OLD.some(([p,q,R])=>Math.hypot(p-cx,q-cz)<R),lawn=near.some(k=>k&&k.green>0),soft=bank||near.some(k=>k&&(k.green>-1||k.road<-3&&k.paved<-1.8));
    if(soft){const n=touch?(lawn?430:290):lawn?640:420;for(let i=0;i<n;i++){const x=x0+r()*Q,z=z0+r()*Q,k=W.maskAt(x,z);if(!k)continue;const g=k.green>.1||G.lawn?.(x,z)>.35;
        if(k.road>-.35||k.bike>-.3||k.sand>.3&&r()>.04)continue;const p1=bank?Math.max(.45,vn(x*.11,z*.11)):vn(x*.11,z*.11),p2=vn(x*.31+40,z*.31),t=r();
        if(g){if(k.paved>.1&&!(G.lawn?.(x,z)>.35)||path(x,z))continue;if(mown(x,z)){add(x,z,t<.72?TURF:t<.95?LUSH:CLOVER,t<.72?lerp(.7,1.2,r()):lerp(.2,.3,r()));continue}const wild=steep>.22||p1>.72,s=wild?lerp(.7,1.25,r()):lerp(.36,.62,r())*lerp(.8,1.25,p1);
          if(k.green<.6&&t<.2){add(x,z,TURF,lerp(.6,1.2,r()));continue}
          if(t<.045)add(x,z,t<.025?CLOVER:TURF,lerp(.6,1.1,r()));
          else add(x,z,wild?(t<.55?LUSH:t<.72?NETTLE:t<.8&&p2>.5?FERN:t<.87?DRY:MEADOW):(p2>.66&&t<.35?MEADOW:LUSH),s,{dry:p1<.3?.35:0})}
        else if(k.road<-3.5&&k.paved<-2||bank&&k.road<-1.2){ // bare earth: straw, weeds and scrub in patches
          if(inside(G,x,z)||path(x,z))continue;const d=p1*.65+p2*.35;if(t>smooth(.12,.52,d)*.85+.12)continue;const q=r();
          if(q<(bank?.05:.26))add(x,z,q<.15?STRAW:q<.19?ROSETTE:q<.23?CLOVER:TURF,lerp(.6,1.3,r()));
          else if(q<(bank?.3:.6))add(x,z,DRY,lerp(.45,1.1,r()));else if(q<.80)add(x,z,LUSH,lerp(.4,.95,r()),{dry:.45*r()});else if(q<.88)add(x,z,MEADOW,lerp(.5,.95,r()));
          else if(q<.93)add(x,z,p2>.5?NETTLE:SHRUB,lerp(.6,1.4,r()));else if(q<.945||steep>.2&&q<.952){const big=r()<.7;add(x,z,big?(r()<.6?NETTLE:FERN):BUSH,big?lerp(1,1.9,r()):lerp(.6,1.1,r()),{far:RM})}else add(x,z,WEEDS,lerp(.6,1.2,r()))}}}
    // at the foot of walls
    const wl=W.solid.get(a*16384+b);if(wl){const done=new Set;for(const w of wl){if(done.has(w))continue;done.add(w);const dx=w[2]-w[0],dz=w[3]-w[1],l=Math.hypot(dx,dz);if(l<.9)continue;for(let t=.15;t<l;t+=.3){const X=w[0]+dx*t/l,Z=w[1]+dz*t/l;if(X<x0||X>=x0+Q||Z<z0||Z>=z0+Q)continue;const g=W.heightAt(X,Z);if(w[5]<g+.5||w[4]>g+.3)continue;const damp=vn(X*.45+9,Z*.45);if(r()>(damp-.42)*1.15)continue;
          const sd=r()<.5?1:-1;for(const e of[sd,-sd]){const x=X-dz/l*e*.09,z=Z+dx/l*e*.09;if(inside(G,X-dz/l*e*.4,Z+dx/l*e*.4))continue;const k=W.maskAt(x,z);if(!k)break;const q=r(),y=S.gy(x,z);add(x,z,q<.38?WEEDS:q<.62?LUSH:q<.74?DRY:q<.86?NETTLE:q<.93?FERN:MEADOW,lerp(.22,.62,r()*r()+damp*.25),{y,w:.8});if(q>.8)add(x,z,ROSETTE,.4,{y:y+.004});break}}}}
    // between kerb and road, and where the pavement ends in earth
    const K=G.kerbs?.();if(K){const l=K.cells.get(Math.floor(cx/60)*8192+Math.floor(cz/60));if(l)for(const i of l){const f=j=>K.K.p[j]*K.K.scale,ax=f(i*2)+K.K.x0,az=f(i*2+1)+K.K.z0,bx=f(i*2+2)+K.K.x0,bz=f(i*2+3)+K.K.z0,L0=Math.hypot(bx-ax,bz-az);if(L0<.2||Math.max(ax,bx)<x0||Math.min(ax,bx)>x0+Q||Math.max(az,bz)<z0||Math.min(az,bz)>z0+Q)continue;const ux=(bx-ax)/L0,uz=(bz-az)/L0,w=K.K.w[i]/20;
          for(let t=.1;t<L0;t+=.3){const X=ax+ux*t,Z=az+uz*t;if(X<x0||X>=x0+Q||Z<z0||Z>=z0+Q)continue;const d=vn(X*.5,Z*.5+7);if(r()<(d-.6)*.7)add(X+uz*.035,Z-ux*.035,r()<.5?WEEDS:LUSH,lerp(.14,.32,r()),{w:.8});
            // the kerb's data gives how wide the pavement is: its back edge meets earth or grass
            const bx1=X-uz*(w+.12),bz1=Z+ux*(w+.12),k=r()<.75?W.maskAt(bx1,bz1):null;if(k&&k.road<-.6&&(k.green>-.6||k.paved<-1.2)&&!inside(G,bx1,bz1)&&!path(bx1,bz1)){const q=r();add(bx1,bz1,q<.3?(k.green>-.6?TURF:STRAW):q<.6?(k.green>-.6?LUSH:DRY):q<.8?WEEDS:LUSH,q<.3?lerp(.7,1.2,r()):lerp(.35,.8,r()))}}}}else if(!G.kerbs)void 0;else return null;
    // a few in the joints of quiet pavements
    if(!soft||m0.paved>0)for(let i=0;i<4;i++){const x=x0+r()*Q,z=z0+r()*Q,k=W.maskAt(x,z);if(!k||k.road>-.6&&k.cobble<.3||S.onStreet(x,z)||inside(G,x,z)||r()>.5)continue;add(x,z,r()<.55?ROSETTE:WEEDS,lerp(.16,.42,r()),{y:S.gy(x,z)+.004})}
    const pack=l=>{l.sort((p,q)=>q[7]-p[7]);const o=new Float32Array(l.length*12);l.forEach((p,i)=>o.set(p,i*12));return o};return[pack(L),pack(F)]};
  const N_w=s=>{const c=W.net.cls[s];return(c>=9?Math.max(1.1,W.net.w[s]/20):W.net.w[s]/20)+.15};
  const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  const pots=new Map,near=[];{const n=Math.ceil(RM/Q)+1;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const d=Math.max(0,Math.hypot(i,j)*Q-Q*1.3);if(d<RM)near.push([i,j,d])}near.sort((p,q)=>p[2]-q[2])}
  let gx=1e9,gz=1e9,ga=9,wait=false,last=0;const fw=new THREE.Vector3;
  G.late.push(dt=>{time.value+=dt;const c=G.camera.position;eye.value.copy(c);if(c.y-W.heightAt(c.x,c.z)>45){if(up.n){up.n=low.n=0;up.e.visible=low.e.visible=false}gx=1e9;return}
    G.camera.getWorldDirection(fw);const l=Math.hypot(fw.x,fw.z)||1,ux=fw.x/l,uz=fw.z/l,an=Math.atan2(ux,uz);let da=Math.abs(an-ga);if(da>Math.PI)da=TAU-da;const moved=Math.hypot(c.x-gx,c.z-gz)>2.5||da>.1;if(!moved&&!wait)return;
    const ca=Math.floor(c.x/Q),cb=Math.floor(c.z/Q),t0=performance.now(),lim=G.still?80:touch?1.6:2.5;let fresh=0;wait=false;
    for(const[i,j,d]of near){const k=(ca+i)*16384+cb+j;if(cells.has(k))continue;if(performance.now()-t0>lim){wait=true;break}const q=seed(ca+i,cb+j);if(q){cells.set(k,q);fresh++}else wait=true}
    if(cells.size>1600)for(const k of cells.keys()){const a=Math.floor((k+8192)/16384),b=k-a*16384;if(Math.abs(a-ca)>18||Math.abs(b-cb)>18)cells.delete(k)}
    if(!moved&&!(fresh&&G.time-last>.25)&&!(!wait))return;last=G.time;gx=c.x;gz=c.z;ga=an;
    const flat=Math.abs(fw.y)<.6,half=Math.min(1.4,Math.atan(Math.tan(G.camera.fov*.00873)*G.camera.aspect)+.16),co=Math.cos(half),si=Math.sin(half);up.n=low.n=0;
    for(const[i,j,d]of near){const q=cells.get((ca+i)*16384+cb+j);if(!q)continue;const X=(ca+i+.5)*Q-c.x,Z=(cb+j+.5)*Q-c.z;if(flat&&(X*ux+Z*uz)*si-Math.abs(X*uz-Z*ux)*co<-7)continue;
      for(let w=0;w<3;w++){const D=w<2?q[w]:pots.get((ca+i)*16384+cb+j);if(!D)continue;const C=w===1?low:up,[a,b,e]=C.at,aa=a.array,bb=b.array,ee=e.array;for(let o=0;o<D.length;o+=12){const R=D[o+7]+3;if(R<d)break;const dx=D[o]-c.x,dz=D[o+2]-c.z;if(dx*dx+dz*dz>R*R||flat&&(dx*ux+dz*uz)*si-Math.abs(dx*uz-dz*ux)*co<-1.6)continue;if(C.n>=C.cap)break;const p=C.n++*4;for(let s=0;s<4;s++){aa[p+s]=D[o+s];bb[p+s]=D[o+4+s];ee[p+s]=D[o+8+s]}}}}
    for(const C of[up,low]){C.g.instanceCount=C.n;C.e.visible=C.n>0;if(C.n)for(const q of C.at){q.clearUpdateRanges();q.addUpdateRange(0,C.n*4);q.needsUpdate=true}}});
  /** Plants in a planter box: middle of its earth, direction of its long side. */
  const pot=(x,y,z,yaw,h,small)=>{const k=Math.floor(x/Q)*16384+Math.floor(z/Q),o=[],n=small?2:3,kinds=[[WEEDS,MEADOW],[FERN,WEEDS],[SHRUB,NETTLE],[MEADOW,LUSH],[BUSH,MEADOW]][h%5];for(let i=0;i<n;i++){const e=(i-(n-1)/2)*.27,q=kinds[i&1];o.push(x+Math.cos(yaw)*e,y,z-Math.sin(yaw)*e,yaw+i*2.1,small?.42:.55,B[q]*(small?.34:.5),q,RM,0,0,.5+.12*i,0)}const old=pots.get(k)||[];pots.set(k,Float32Array.from([...old,...o]));gx=1e9};
  return{up,low,cells,pot,seed,far:()=>{gx=1e9}}}
// ---------------------------------------------------------------- things people leave, sell, park and repair
function life(G,S){const W=G.world,N=W.net,{free,claim,clear,gy,room,along,vehicle,walk,onStreet,tints,tableSet}=S,Q=S.Q;
  const col=h=>new THREE.Color(h),PAINT=[0x1d4a63,0x7c1f22,0xd8d4c8,0x1f3b2a,0x22252a,0xc9a23a,0x3d6f86,0x8f8f8a].map(col),SCOOT=[0x2f8f5a,0xd7dad8,0xc46a22].map(col);
  const flatAt=(x,z,r,m)=>Math.abs(W.heightAt(x+r,z)-W.heightAt(x-r,z))<m*r*2&&Math.abs(W.heightAt(x,z+r)-W.heightAt(x,z-r))<m*r*2;
  const old=(x,z)=>OLD.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
  let near1=null;
  /** Wide paving, level enough, off every way that people and bicycles take. */
  const spot=(x,z)=>{const m=W.maskAt(x,z);if(!m||m.road>-3.4||m.green>-1.2||m.bike>-1||m.paved<.6||inside(G,x,z))return false;const st=near1=W.nearestStreet(x,z,14);if(st){const c=st.cls,foot=c==='footway'||c==='path'||c==='steps';if(st.dist<(foot?st.w<2.5&&!st.name?1:1.9:c==='pedestrian'?2.6:st.w/2+2.4))return false}return flatAt(x,z,2.6,.21)&&wallGap(W,x,z,2.2)>=2.1};
  /** Planters are as solid as they look: half their length and depth. */
  const BOX={box1:[.45,.2],box3:[.45,.32]};
  /** Boxes, bags or a barrel close to a wall: x z on the wall, nx nz out of it. */
  const heap=(C,x,z,nx,nz,h)=>{const yaw=Math.atan2(nx,nz),ux=nz,uz=-nx,at=(u,d)=>[x+ux*u+nx*d,z+uz*u+nz*d],q=h%9,put=(k,u,d,a,o={})=>{const[X,Z]=at(u,d);if(clear(X,Z,.1)&&W.maskAt(X,Z)?.road<-.4)C.put(k,X,Z,yaw+a,o)};
    if(q<2){put('can',0,.42,h%6,{post:.3,high:1});put('bag',.62,.4,h%5);if(h&64)put('carton',-.62,.36,.5)}
    else if(q===2){put('utility',0,.32,0,{post:.3,high:1.1})}
    else if(q===3){put('barrel',0,.5,h%6,{post:.4,high:.9});put('barrel',.85,.48,2,{post:.4,high:.9});if(h&32)put('chest',-.95,.42,1.57)}
    else if(q===4){put('crate',0,.36,.05);put('crate',.02,.36,.12,{y:gy(...at(0,.36))+.235});put('crate',.58,.38,-.1);if(h&32)put('crate',.01,.36,0,{y:gy(...at(0,.36))+.47})}
    else if(q===5){put('cchair',0,.55,Math.PI);if(h&16)put('mono',.8,.55,Math.PI+.3)}
    else if(q===6){put('mono',0,.5,Math.PI);C.put('box1',...at(-.95,.36),yaw,{})}
    else if(q===7){put('box3',0,.45,0,{post:.4,high:.9});put('box1',1.05,.34,0)}
    else{put('carton',0,.35,.3);put('carton',.1,.36,.1,{y:gy(...at(.1,.36))+.33});put('bag',.6,.4,1)}};
  async function fill(C,a,b){const rest=S.breath();const put0=C.put;C.put=function(k,x,z,yaw,o={}){if(BOX[k])o={...o,box:BOX[k],high:.9};put0.call(this,k,x,z,yaw,o);if(k==='box1'||k==='box3')G.clutter.cover.pot(x,gy(x,z)+(k==='box1'?.33:.74),z,yaw,Math.abs(x*7+z*3|0),k==='box1')};const cx=a*Q+Q/2,cz=b*Q+Q/2,H=hash2(a*3+1,b*5+2);
    // ---- along streets: heaps by the wall, bicycles and signs by the kerb
    along(a,b,11,4,s=>vehicle(s)||walk(s),(x,z,dx,dz,s,n,len)=>{const foot=!vehicle(s),w=N.w[s]/10;for(const sd of[1,-1]){const h=hash2(s*31+n*977+sd,n*7+5),nx=-dz*sd,nz=dx*sd,hit=wallRay(G,x,z,nx,nz,w/2+6),key='L'+s+'_'+n+sd,density=old(x,z)?52:foot?34:20,roll=(h>>>3)%100;
      if(roll<density){if(!hit||hit.b.ef[hit.i]!==2||hit.b.kind===4||hit.b.mh>.5||(foot?hit.d<2.6:hit.d-w/2<1.9))continue;
        // a small table by the door, on one side of the street only
        if(foot&&sd>0&&hit.d>3&&h>>>20&1){const X=hit.x+hit.nx*.98,Z=hit.z+hit.nz*.98;if(free(X,Z,.6)&&claim(X,Z,1.1,key)){tableSet(C,X,Z,Math.atan2(hit.nx,hit.nz)+.8,(h>>>9)*3>>>0,h>>>14);if(h&2048&&hit.d>3.4)C.put('parasol',X+dx*.5,Z+dz*.5,0,{tint:tints[(h>>>16)%tints.length],s:.8});continue}}
        const X=hit.x+hit.nx*.45,Z=hit.z+hit.nz*.45;if(free(X,Z,.25)&&claim(X,Z,.95,key))heap(C,hit.x,hit.z,hit.nx,hit.nz,h>>>5)}
      else if(!foot&&roll<density+14){const X=x+nx*(w/2+.52),Z=z+nz*(w/2+.52),gap=hit?hit.d-w/2:9;if(gap<1.75||!free(X,Z,.3)||!claim(X,Z,.95,key))continue;const t=Math.atan2(-dz,dx);
        if(h>>>12&3)C.put('velo',X,Z,t+(h&2?Math.PI:0),{tint:PAINT[(h>>>14)%8],lay:1});else for(let i=0;i<2+(h>>>16)%2;i++){const e=(i-.5)*.55;C.put('trotti',X+dx*e,Z+dz*e,t+1.2+i*.12,{tint:SCOOT[(h>>>18)%3],lay:1})}}}});
    if(rest.due())await rest();
    // ---- signs near the ends of streets, on the right hand
    along(a,b,1e5,7.5,vehicle,(x,z,dx,dz,s,n,len)=>{if(len<32||N.w[s]<35)return;const one=N.fl[s]&3,h=hash2(s,77);for(const e of[1,-1]){let X=x,Z=z,ux=dx,uz=dz;if(e<0){const i=N.off[s+1]-1;X=N.px[i];Z=N.pz[i];ux=N.px[i-1]-X;uz=N.pz[i-1]-Z;const l=Math.hypot(ux,uz);if(l<7)continue;ux/=l;uz/=l;X+=ux*7.5;Z+=uz*7.5}
        // u points into the street; traffic that leaves it comes towards us on our left hand
        const w=N.w[s]/20+.48,leave=(h>>>(e>0?3:6))%5;let k=null,sd=1,face=1; // face 1: read by those who drive in
        if(one){const inn=(one===1)===(e>0);k=inn?(leave<3?'sg_oneway':'sg_v30'):'sg_noentry';}else k=leave<2?'sg_yield':leave===2?'sg_stop':leave===3?'sg_v30':'sg_nopark';if(k==='sg_yield'||k==='sg_stop')face=-1;if(N.cls[s]<=4&&leave>1)k='sg_cross';
        sd=face;const rx=-uz*sd,rz=ux*sd,PX=X+rx*w,PZ=Z+rz*w;if(room(PX,PZ,rx,rz,3)<.75||!free(PX,PZ,.12)||!claim(PX,PZ,.45,'S'+s+e))continue;C.put(k,PX,PZ,Math.atan2(-ux*face,-uz*face)+((h>>>9)%7-3)*.03,{post:.06,high:2.4})}});
    along(a,b,70,38,s=>vehicle(s)&&N.w[s]>=60,(x,z,dx,dz,s,n)=>{const h=hash2(s,n+31),sd=1,w=N.w[s]/20+.48,X=x-dz*w*sd,Z=z+dx*w*sd;if(h%3||room(X,Z,-dz*sd,dx*sd,3)<.8||!free(X,Z,.12)||!claim(X,Z,.45,'T'+s+'_'+n))return;C.put(['sg_park','sg_nopark','sg_park','sg_v30'][(h>>>4)%4],X,Z,Math.atan2(-dx,-dz),{post:.06,high:2.4})});
    // ---- wide paved places: a grid of spots, each with its own small scene
    if(rest.due())await rest();for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(rest.due())await rest();const h=hash2(a*4+i,b*4+j);let x,z,st=null,good=false;for(let t=0;t<4&&!good;t++){x=a*Q+(i+.5)*12.5+((h>>>t&15)-7.5)*.6;z=b*Q+(j+.5)*12.5+((h>>>t+5&15)-7.5)*.6;good=spot(x,z);st=near1}if(!good)continue;
      const yaw=st?Math.atan2(st.dx,st.dz):(H%7)*.4,ux=Math.sin(yaw),uz=Math.cos(yaw),vx=uz,vz=-ux,at=(u,v)=>[x+ux*u+vx*v,z+uz*u+vz*v],kq=(hash2(Math.floor(x/34),Math.floor(z/34))>>>4)%16,kind=kq<10?kq:old(x,z)?(kq<13?0:kq-9):kq-6,p=(h>>>8)%100;
      const ok=(u,v,r)=>{const[X,Z]=at(u,v);return free(X,Z,r)&&claim(X,Z,r,'P'+i+j+a+','+b+'/'+u+','+v)};
      if(kind<4&&p<78){const t=tints[(H>>>5)%tints.length];for(const[u,v]of[[-1.35,-1.35],[1.35,-1.35],[-1.35,1.35],[1.35,1.35]]){if(!ok(u,v,1))continue;const[X,Z]=at(u,v);tableSet(C,X,Z,yaw+((h>>>u+3)&3)*.3,h>>>(u>0?9:12),H);C.put('parasol',X+.4,Z+.35,yaw,{tint:t})}
        for(const v of[-3.1,3.1])if(ok(0,v,.5)){const[X,Z]=at(0,v);C.put('box3',X,Z,yaw+(v<0?0:Math.PI)+Math.PI/2,{post:.42,high:.9})}if(h&1024&&ok(3.2,.6,.45)){const[X,Z]=at(3.2,.6);C.put('board',X,Z,yaw+1.2,{lay:1})}}
      else if(kind===4&&p<80){for(const u of[-1.5,1.5])if(ok(u*1.05,0,1.35)){const[X,Z]=at(u*1.05,0);C.put('stall',X,Z,yaw+Math.PI/2,{post:.9,high:2,lay:1,tint:[col(0xffffff),col(0xe8efe2),col(0xdfe6f0)][h>>>13&1]});C.put('crate',...at(u*1.05+.9,1.35),yaw,{lay:1});if(h&512)C.put('crate',...at(u*1.05-.5,-1.3),yaw+.5,{lay:1});if(h&256)C.put('chest',...at(u*1.05+.2,-1.45),yaw,{lay:1})}}
      else if(kind===5&&p<70){if(ok(0,0,1.7)){const[X,Z]=at(0,0);C.put('rack',X,Z,yaw,{post:.3,high:.8});for(let q=0;q<4;q++)if((h>>>q+8)&3){const[A1,B1]=at((q-1.5)*.8+.14,.06);C.put('velo',A1,B1,yaw+(q&1?Math.PI:0),{tint:PAINT[(h>>>q+11)%8],post:.3,high:.9})}}}
      else if(kind<8&&p<60){if(ok(0,0,1.3)){const[X,Z]=at(0,0);C.put(h&4096?'bench':'slab',X,Z,yaw,{post:.55,high:.8,lay:1});for(const v of[-1.75,1.75]){const[A1,B1]=at(0,v);if(clear(A1,B1,.5))C.put('box3',A1,B1,yaw+Math.PI/2,{post:.4,high:.9})}if(h&2048){const[A1,B1]=at(.3,2.6);if(clear(A1,B1,.3))C.put('bin',A1,B1,yaw,{post:.2,high:.9})}}}
      else if(kind===8&&p<34){for(const[k,u,v,g]of[['barrel',0,0,0],['barrel',.9,.35,1],['chest',-.95,.5,.4],['crate',.3,1.05,.2]]){const[X,Z]=at(u,v);if(free(X,Z,.4)&&claim(X,Z,.4,'B'+k+u+i+j+a+','+b))C.put(k,X,Z,yaw+g,{post:.36,high:.9,lay:1})}}
      else if(kind===9&&p<30&&ok(0,0,1)){const[X,Z]=at(0,0);for(let q=0;q<3;q++)C.put('trotti',...at(q*.5-.5,0),yaw+1.3+q*.1,{tint:SCOOT[H%3],lay:1})}}
    // ---- works: a stretch of pavement dug up, once in a while
    if(H%23===0)along(a,b,60,24,s=>vehicle(s)&&N.w[s]>=55,(x,z,dx,dz,s,n)=>{if(n)return;const w=N.w[s]/20,sd=H&64?1:-1,nx=-dz*sd,nz=dx*sd,X=x+nx*(w+1.15),Z=z+nz*(w+1.15);if(room(x+nx*(w+.3),z+nz*(w+.3),nx,nz,5)<3.6||![-3,0,3].every(u=>free(X+dx*u,Z+dz*u,.5))||!claim(X,Z,4.2,'W'+s))return;const y=Math.atan2(-dz,dx),P=(k,u,v,g,o)=>C.put(k,X+dx*u+nx*v,Z+dz*u+nz*v,y+g,o);
        for(const u of[-2.1,0,2.1]){P('rail',u,-.75,0,{post:.2,high:1});P('rail',u,.75,0,{post:.2,high:1})}for(const u of[-3.2,3.2]){P('rail',u,0,1.57,{post:.3,high:1,s:.72});P('cone',u*1.16,-.5,0);P('cone',u*1.16,.5,.4)}P('cement',-1,.1,.3);P('cement',-1.05,.05,.5,{y:gy(X-dx,Z-dz)+.16});P('cement',-.4,.2,1.2);P('barrier',1.3,.15,.1,{})})}
  S.layer('street life',G.touch?80:125,fill)}
// ---------------------------------------------------------------- flat things on the ground
function marks(G,S,an){const W=G.world,N=W.net,Z0=1024,U={},c=document.createElement('canvas');c.width=c.height=Z0;const x=c.getContext('2d'),r=rng(91);
  const cell=(n,X,Y,w,h,f)=>{U[n]=[X,Y,w,h];x.save();x.translate(X,Y);x.beginPath();x.rect(2,2,w-4,h-4);x.clip();f(w,h);x.restore()},PA='rgba(226,224,214,';
  const wear=(w,h,n)=>{x.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){x.fillStyle=`rgba(0,0,0,${.25+r()*.6})`;const s=1+r()*r()*9;x.beginPath();x.ellipse(r()*w,r()*h,s,s*(.4+r()),r()*3,0,7);x.fill()}x.globalCompositeOperation='source-over'};
  const soft=(w,h,col,n,k=.5)=>{for(let i=0;i<n;i++){const a=r()*TAU,d=Math.sqrt(r())*k,X=w/2+Math.cos(a)*w*d*.62,Y=h/2+Math.sin(a)*h*d*.62,s=(6+r()*r()*Math.min(w,h)*.22),g=x.createRadialGradient(X,Y,0,X,Y,s);g.addColorStop(0,col+(.10+r()*.16)+')');g.addColorStop(1,col+'0)');x.fillStyle=g;x.fillRect(X-s,Y-s,s*2,s*2)}};
  // tar laid again over a trench or a hole, with its darker sealed edge
  for(let v=0;v<3;v++)cell('patch'+v,v*256,0,256,256,(w,h)=>{const P=v===2?Array.from({length:14},(_,i)=>{const a=i/14*TAU,q=84+r()*26;return[128+Math.cos(a)*q,128+Math.sin(a)*q]}):[[22+r()*8,20+r()*10],[232-r()*8,16+r()*12],[236-r()*10,234-r()*8],[18+r()*10,236-r()*8]],go=()=>{x.beginPath();P.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};go();x.fillStyle=v===1?'rgba(74,72,70,.8)':'rgba(34,34,36,.78)';x.fill();x.save();go();x.clip();for(let i=0;i<5200;i++){const g=r()<.5?20+r()*30:90+r()*70;x.fillStyle=`rgba(${g},${g},${g*.97},${.12+r()*.3})`;x.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}x.restore();go();x.strokeStyle='rgba(14,14,16,.75)';x.lineWidth=7;x.stroke()});
  cell('oil',768,0,128,128,(w,h)=>soft(w,h,'rgba(12,11,12,',26,.35));cell('wet',896,0,128,128,(w,h)=>soft(w,h,'rgba(40,36,30,',40,.5));
  cell('stain',768,128,256,128,(w,h)=>soft(w,h,'rgba(44,37,29,',95,.5));
  cell('crack',0,256,512,128,(w,h)=>{for(let q=0;q<3;q++){x.strokeStyle=`rgba(12,12,13,${.85-q*.2})`;x.lineWidth=5-q*1.5;let X=8,Y=64+(r()-.5)*20;x.beginPath();x.moveTo(X,Y);while(X<w-14){X+=10+r()*22;Y=clamp(Y+(r()-.5)*30,16,112);x.lineTo(X,Y);if(r()<.2&&!q){const a=X,b=Y;x.lineTo(X+18,clamp(Y+(r()-.5)*90,10,118));x.moveTo(a,b)}}x.stroke()}});
  const iron=(w,h,f)=>{x.fillStyle='#3d3b39';x.fillRect(3,3,w-6,h-6);f();x.fillStyle='rgba(120,84,52,.10)';for(let i=0;i<90;i++)x.fillRect(r()*w,r()*h,r()*18,r()*8);x.strokeStyle='#1a1918';x.lineWidth=5;x.strokeRect(5,5,w-10,h-10)};
  cell('hatch',512,256,128,128,(w,h)=>iron(w,h,()=>{for(let i=0;i<12;i++)for(let j=0;j<12;j++){x.save();x.translate(10+i*10,10+j*10);x.rotate((i+j)%2?.785:-.785);x.fillStyle='#6c6763';x.fillRect(-4,-1.3,8,2.6);x.restore()}}));
  cell('hatch2',640,256,256,128,(w,h)=>iron(w,h,()=>{x.fillStyle='#575350';for(const X of[12,134])for(let i=0;i<9;i++)x.fillRect(X,14+i*12,110,5);x.strokeStyle='#1a1918';x.lineWidth=4;x.beginPath();x.moveTo(128,4);x.lineTo(128,124);x.stroke();for(const X of[40,216]){x.fillStyle='#171615';x.beginPath();x.arc(X,64,6,0,7);x.fill()}}));
  cell('valve',896,256,64,64,(w,h)=>{x.fillStyle='#242220';x.beginPath();x.arc(32,32,28,0,7);x.fill();x.fillStyle='#5a5551';x.beginPath();x.arc(32,32,23,0,7);x.fill();x.fillStyle='#2b2927';x.fillRect(16,28,32,8)});
  cell('gully',896,320,128,64,(w,h)=>{x.fillStyle='#53504d';x.fillRect(3,3,w-6,h-6);x.fillStyle='#0d0d0d';for(let i=0;i<9;i++)x.fillRect(10+i*12.4,9,7,46)});
  const arrow=f=>(w,h)=>{x.fillStyle=PA+'.86)';f(w,h);wear(w,h,150)};
  cell('ahead',0,384,96,384,arrow(()=>{x.fillRect(40,120,16,250);x.beginPath();x.moveTo(48,14);x.lineTo(82,130);x.lineTo(14,130);x.fill()}));
  cell('turnr',96,384,128,384,arrow(()=>{x.fillRect(24,150,16,220);x.beginPath();x.moveTo(24,170);x.quadraticCurveTo(28,104,72,100);x.lineTo(72,64);x.lineTo(118,122);x.lineTo(72,178);x.lineTo(72,142);x.quadraticCurveTo(40,142,40,180);x.fill()}));
  cell('bike',224,384,160,256,arrow(()=>{x.strokeStyle=PA+'.86)';x.lineWidth=9;for(const X of[42,118]){x.beginPath();x.ellipse(X,160,26,44,0,0,7);x.stroke()}x.beginPath();x.moveTo(42,160);x.lineTo(66,96);x.lineTo(104,96);x.lineTo(78,160);x.lineTo(42,160);x.moveTo(78,160);x.lineTo(62,80);x.moveTo(50,78);x.lineTo(76,78);x.moveTo(118,160);x.lineTo(100,66);x.lineTo(84,62);x.stroke()}));
  cell('v30',384,384,192,256,arrow(w=>{x.font='700 170px Arial,sans-serif';x.textAlign='center';x.save();x.scale(1,1.45);x.fillText('30',w/2,140);x.restore()}));
  cell('line',576,384,64,256,arrow(w=>x.fillRect(18,0,28,256)));cell('tee',640,384,256,64,arrow(()=>x.fillRect(4,16,248,30)));
  cell('zebra',640,448,128,256,arrow((w,h)=>{x.fillRect(8,6,w-16,h-12)}));
  // small rubbish seen from above, 1 m across
  for(let v=0;v<2;v++)cell('litter'+v,v*256,768,256,256,(w,h)=>{const at=f=>{x.save();x.translate(24+r()*(w-48),24+r()*(h-48));x.rotate(r()*6);x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=2;x.shadowOffsetX=1.4;x.shadowOffsetY=1.4;f();x.restore()};
      for(let i=0;i<9;i++)at(()=>{x.fillStyle='#d9d2c0';x.fillRect(-2,-1,4,2);x.fillStyle='#b9793a';x.fillRect(-5,-1,3.2,2)});for(let i=0;i<2;i++)at(()=>{x.fillStyle=['#e6e2d6','#cfd8dc','#d8cfa8'][r()*3|0];x.beginPath();x.moveTo(-12,-15);x.lineTo(9,-13);x.lineTo(12,12);x.lineTo(-8,15);x.fill();x.strokeStyle='rgba(90,85,75,.5)';x.lineWidth=1;for(let k=0;k<5;k++){x.beginPath();x.moveTo(-6,-8+k*4);x.lineTo(5,-7+k*4);x.stroke()}});
      if(v)at(()=>{x.fillStyle='#b8322a';x.fillRect(-9,-5,18,10);x.fillStyle='#d8d8d8';x.fillRect(-11,-5,2,10);x.fillRect(9,-5,2,10)});else at(()=>{x.fillStyle='#efeee8';x.beginPath();x.arc(0,0,11,0,7);x.fill();x.strokeStyle='#bbb8ae';x.lineWidth=1.4;x.beginPath();x.arc(0,0,8.4,0,7);x.stroke()});
      for(let i=0;i<14;i++)at(()=>{x.fillStyle=['#7a5226','#9a6a28','#5c3b1c'][i%3];x.beginPath();x.ellipse(0,0,8,3.4,0,0,7);x.fill()});for(let i=0;i<60;i++)at(()=>{const g=70+r()*110;x.fillStyle=`rgb(${g},${g*.95},${g*.86})`;x.fillRect(-1,-1,1.5+r()*2,1.5+r()*2)})});
  const map=once(new THREE.CanvasTexture(c));map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=an;map.premultiplyAlpha=false;
  const mat=new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,vertexColors:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const Q=50;G.streams.add({name:'marks',size:Q,radius:G.touch?50:95,build(a,b,x0,z0){if(x0<W.x0||z0<W.z0||x0>=W.x0+W.w||z0>=W.z0+W.h)return null;return ready(G,x0+Q/2,z0+Q/2).then(ok=>{if(!ok)return null;const p=[],n=[],t=[],col=[],ix=[],nr=[0,1,0],h0=hash2(a+7,b*3),q=rng(h0);
      /** picture, middle, direction of its top, width, length */
      const put=(k,X,Z,dx,dz,w,l,o={})=>{if(k==='wet'&&Math.hypot(W.normalAt(X,Z,nr)[0],nr[2])>.02)return;   // water runs off a slope
        const[u0,v0,uw,vh]=U[k],nu=Math.max(1,Math.ceil(w/1.3)),nv=Math.max(1,Math.ceil(l/1.3)),s=p.length/3,al=o.a??1,g=o.c??1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const f=i/nu-.5,e=j/nv-.5,xx=X-dz*f*w-dx*e*l,zz=Z+dx*f*w-dz*e*l;W.normalAt(xx,zz,nr);p.push(xx-x0,(o.y?S.gy(xx,zz):W.heightAt(xx,zz))+.012,zz-z0);n.push(nr[0],nr[1],nr[2]);t.push((u0+3+(f+.5)*(uw-6))/Z0,(v0+3+(e+.5)*(vh-6))/Z0);col.push(g,g,g,al)}
        for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=s+j*(nu+1)+i;ix.push(c,c+nu+1,c+1,c+1,c+nu+1,c+nu+2)}};
      const veh=S.vehicle,on=(X,Z,m=.4)=>{const k=W.maskAt(X,Z);return k&&k.road>m?k:null};
      S.along(a,b,13,5,veh,(X,Z,dx,dz,s,i,len)=>{const h=hash2(s*3+2,i+9),w=N.w[s]/10,o=((h&255)/255-.5)*Math.max(0,w-2),x1=X-dz*o,z1=Z+dx*o,k=on(x1,z1,.8);if(!k)return;const tar=k.cobble<-.3,e=h>>>9&15;
        if(tar&&e<5)put('patch'+(h>>>13)%3,x1,z1,dx,dz,1+(h>>>16&7)*.25,1.2+(h>>>19&7)*(e?.35:.9),{a:.8});else if(tar&&e<8)put('crack',x1,z1,dz,-dx,1+(e-5),1.1,{a:.8});else if(e<11)put('oil',x1,z1,dx,dz,.8+(h>>>16&7)*.12,1.1,{a:.9});else if(e<13&&k.road>.9)put(e<12?'hatch':'hatch2',x1,z1,dx,dz,e<12?.62:1.25,.62);else if(k.road>.7)put('valve',x1,z1,dx,dz,.2,.2);
        if(h>>>24&1){const g=(h>>>25&1?1:-1)*(w/2-.35);if(on(X-dz*g,Z+dx*g,.1))put('stain',X-dz*g,Z+dx*g,dz,-dx,2.6,.9,{a:.75});if(h>>>26&1)put('litter'+(h>>>27&1),X-dz*g,Z+dx*g,dx,dz,1,1.1)}});
      // arrows and lane signs towards the ends of larger streets
      S.along(a,b,1e5,.5,veh,(X,Z,dx,dz,s,i,len)=>{const w=N.w[s]/10,cl=N.cls[s],h=hash2(s,3);if(len<42||w<5.6)return;const e0=N.off[s],e1=N.off[s+1]-1;for(const e of[1,-1]){ // walk 11 m in from each end
          let d=e>0?11:len-11,j=e0;let acc=0;while(j<e1-1){const l=Math.hypot(N.px[j+1]-N.px[j],N.pz[j+1]-N.pz[j]);if(acc+l>=d)break;acc+=l;j++}const l=Math.hypot(N.px[j+1]-N.px[j],N.pz[j+1]-N.pz[j])||1,f=clamp((d-acc)/l,0,1),ux=(N.px[j+1]-N.px[j])/l,uz=(N.pz[j+1]-N.pz[j])/l,xx=lerp(N.px[j],N.px[j+1],f),zz=lerp(N.pz[j],N.pz[j+1],f),one=N.fl[s]&3,out=-e,gx=ux*out,gz=uz*out; // g: the way traffic leaves
          if((N.lv[j]|N.lv[j+1])&3||one&&(one===1)!==(e<0))continue;const o=one?0:w/4,x2=xx-gz*o,z2=zz+gx*o,k=on(x2,z2,.9);if(!k||k.cobble>.2)continue;put(cl<=5&&(h>>>(e+2))&1?'turnr':'ahead',x2,z2,gx,gz,cl<=5&&(h>>>(e+2))&1?1.1:.8,3.4);
          if(cl>=5&&!(h&12)&&!one){const x3=xx+gz*w/4,z3=zz-gx*w/4;if(on(x3,z3,.9))put('v30',x3,z3,-gx,-gz,1.5,2.1)}}});
      S.along(a,b,45,20,s=>N.cls[s]===10,(X,Z,dx,dz)=>put('bike',X,Z,dx,dz,.9,1.5));
      // bays along wide quiet streets
      S.along(a,b,5.4,9,s=>veh(s)&&N.cls[s]>=4&&N.w[s]>=68&&hash2(s,41)%10<6,(X,Z,dx,dz,s,i,len)=>{const w=N.w[s]/10;for(const sd of hash2(s,42)&1?[1,-1]:[1]){const g=sd*(w/2-2.05),x1=X-dz*g,z1=Z+dx*g,k=on(x1,z1,1.5);if(!k||k.road>2.7||k.cobble>.2||i*5.4+9>len-10)continue;put('tee',X-dz*(g+sd*.95),Z+dx*(g+sd*.95),dx,dz,1.9,.13);put('line',x1,z1,dx,dz,.22,1.1)}});
      // squares and pavements: stains, lids, rubbish
      for(let i=0;i<(G.touch?95:130);i++){const X=x0+q()*Q,Z=z0+q()*Q,k=W.maskAt(X,Z),e=q(),v=q()*TAU;if(!k||k.road>-.5||k.green>-.8||k.paved<.3&&k.road<-2.2||inside(G,X,Z))continue;const dx=Math.sin(v),dz=Math.cos(v);if(e<.3)put('stain',X,Z,dx,dz,1.4+q()*3,1+q()*1.8,{y:1,a:.75});else if(e<.5)put('wet',X,Z,dx,dz,.8+q()*1.6,.8+q()*1.2,{y:1,a:.8});else if(e<.72)put('litter'+(e<.61?0:1),X,Z,dx,dz,1,1,{y:1});else if(e<.9){const s=W.nearestStreet(X,Z,20),D=s?[s.dx,s.dz]:[0,1];put(e<.8?'hatch':e<.86?'valve':'hatch2',X,Z,...D,e<.8?.6:e<.86?.2:1.2,e<.86&&e>=.8?.2:.6,{y:1})}else if(e<.96)put('gully',X,Z,1,0,.5,.3,{y:1})}
      if(!ix.length)return null;const g=new THREE.BufferGeometry(),A1=(k,v,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(v),s));A1('position',p,3);A1('normal',n,3);A1('uv',t,2);A1('color',col,4);g.setIndex(ix);g.computeBoundingSphere();const e=new THREE.Mesh(g,mat);e.position.set(x0,0,z0);e.receiveShadow=true;e.renderOrder=1;return e})}})}
// ---------------------------------------------------------------- lines overhead: paper flags and bulbs, the wires of the tram
function strings(G,S){const W=G.world,N=W.net,R=W.rails,Q=50;
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide});mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float kerb;varying float vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=kerb;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vG;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vG;')};
  const FEST=new Set(['Rua das Flores','Rua de Santa Catarina','Rua dos Mercadores','Rua de Cedofeita','Rua Cândido dos Reis','Rua da Galeria de Paris','Rua de São João','Rua da Bainharia','Rua da Reboleira']);
  const FLAG=[[.62,.05,.06],[.9,.62,.06],[.03,.25,.5],[.05,.36,.16],[.85,.84,.78],[.75,.2,.04]],WIRE=[.02,.02,.022];
  const wire=(m,P,r,c=WIRE)=>{let prev=null;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,sx=-dz/l*r,sz=dx/l*r,p=P[i],k=[[sx,-r*.5,sz],[-sx,-r*.5,-sz],[0,r,0]].map(([u,v,w])=>m.v(p[0]+u,p[1]+v,p[2]+w,u/r,v/r+.2,w/r,0,0,c,0));if(prev)for(let j=0;j<3;j++){const n=(j+1)%3;m.quad(prev[j],prev[n],k[n],k[j])}prev=k}};
  const tr=new Map;for(let s=0;s<R.cls.length;s++)if(R.cls[s]===1||R.cls[s]===2)for(let i=R.off[s];i<R.off[s+1]-1;i++){if((R.lv[i]|R.lv[i+1])&3)continue;const k=Math.floor(R.p[i*2]/Q)+','+Math.floor(R.p[i*2+1]/Q);let l=tr.get(k);if(!l)tr.set(k,l=[]);l.push(s,i)}
  const run=new Float32Array(R.p.length/2);for(let s=0;s<R.cls.length;s++)for(let i=R.off[s]+1;i<R.off[s+1];i++)run[i]=run[i-1]+Math.hypot(R.p[i*2]-R.p[i*2-2],R.p[i*2+1]-R.p[i*2-1]);
  const put=(G,m,x0,z0,sh)=>{const g=m.geometry();if(!g)return null;const e=new THREE.Mesh(g,mat);e.position.set(x0,0,z0);e.castShadow=sh;return e};
  G.streams.add({name:'paper flags',size:Q,radius:G.touch?80:130,build(a,b,x0,z0){if(!OLD.some(([x,z,r])=>Math.hypot(x-x0-25,z-z0-25)<r+30))return null;return ready(G,x0+Q/2,z0+Q/2).then(ok=>{if(!ok)return null;const m=new Mesher;
      S.along(a,b,8.5,5,s=>(S.walk(s)||N.cls[s]>=5&&N.cls[s]<=8&&S.vehicle(s))&&N.w[s]<75&&(hash2(s,19)%10<5||FEST.has(N.names[N.name[s]])),(x,z,dx,dz,s,n)=>{const A=wallRay(G,x,z,-dz,dx,7.5),B=wallRay(G,x,z,dz,-dx,7.5);if(!A||!B||A.b.H<5.6||B.b.H<5.6)return;const L=A.d+B.d;if(L<2.6)return;const g=W.heightAt(x,z),h=hash2(s,n),ya=g+Math.min(6.2,A.b.H-.6)+(h&3)*.12,yb=g+Math.min(6.2,B.b.H-.6)+(h>>>2&3)*.12,e=(h>>>4&7)*.25-.9,sag=.12+L*.05,at=t=>[lerp(A.x,B.x+dx*e,t)-x0,lerp(ya,yb,t)-sag*4*t*(1-t),lerp(A.z,B.z+dz*e,t)-z0];
        if(hash2(s,23)&1){ // paper flags
          wire(m,Array.from({length:7},(_,i)=>at(i/6)),.006);const k=Math.floor(L/.34);for(let i=0;i<k;i++){const p=at((i+.25)/k),q=at((i+.85)/k),c=FLAG[(i+h)%6],w=((i*7+h)%5-2)*.03,u=[p,q,[q[0]+dx*w,q[1]-.27,q[2]+dz*w],[(p[0]+q[0])/2+dx*w,(p[1]+q[1])/2-.2,(p[2]+q[2])/2+dz*w],[p[0]+dx*w,p[1]-.27,p[2]+dz*w]].map(v=>m.v(...v,dx,.15,dz,0,0,c,.12));m.i.push(u[0],u[1],u[2],u[0],u[2],u[3],u[0],u[3],u[4])}}
        else{wire(m,Array.from({length:9},(_,i)=>at(i/8)),.009);const k=Math.floor(L/.6);for(let i=0;i<k;i++){const p=at((i+.5)/k),c=[1,.72,.36],y=p[1]-.09,v=[[0,.055,0],[.036,0,0],[0,0,.036],[-.036,0,0],[0,0,-.036],[0,-.045,0]].map(q=>m.v(p[0]+q[0],y+q[1],p[2]+q[2],...q,0,0,c,1.6));for(let j=0;j<4;j++){const n=1+(j+1)%4;m.i.push(v[0],v[1+j],v[n],v[5],v[n],v[1+j])}}}});
      return put(G,m,x0,z0,false)})}});
  G.streams.add({name:'tram wires',size:Q,radius:G.touch?170:260,build(a,b,x0,z0){const l=tr.get(a+','+b);if(!l)return null;return ready(G,x0+Q/2,z0+Q/2).then(ok=>{if(!ok)return null;const m=new Mesher,IR=[.045,.06,.055];
      for(let q=0;q<l.length;q+=2){const s=l[q],i=l[q+1],ax=R.p[i*2],az=R.p[i*2+1],bx=R.p[i*2+2],bz=R.p[i*2+3],L=Math.hypot(bx-ax,bz-az);if(L<.1)continue;const H=R.cls[s]===2?5.9:5.5,ux=(bx-ax)/L,uz=(bz-az)/L,ga=W.heightAt(ax,az),gb=W.heightAt(bx,bz);wire(m,[[ax-x0,ga+H,az-z0],[bx-x0,gb+H,bz-z0]],.012);if(R.cls[s]===2)wire(m,[[ax-x0,ga+H+.9,az-z0],[bx-x0,gb+H+.9,bz-z0]],.01);
        const st=28;for(let n=Math.ceil(run[i]/st);n*st<run[i+1];n++){const t=(n*st-run[i])/L,x=lerp(ax,bx,t),z=lerp(az,bz,t),g=W.heightAt(x,z)+H,A=wallRay(G,x,z,-uz,ux,10),B=wallRay(G,x,z,uz,-ux,10);
          if(A&&B&&A.b.H>6.6&&B.b.H>6.6){wire(m,[[A.x-x0,g+.75,A.z-z0],[x-x0,g+.12,z-z0],[B.x-x0,g+.75,B.z-z0]],.009);continue}
          for(const e of[1,-1]){let done=false;for(let d=2.4;d<8.5;d+=.35){const X=x-uz*e*d,Z=z+ux*e*d;if(!S.free(X,Z,.3))continue;if(!S.claim(X,Z,.4,'tw'+s+'_'+n))break;const y=W.heightAt(X,Z),yaw=Math.atan2(ux,uz),r=(R0,R1,y0,y1)=>{const o=[];for(let j=0;j<9;j++){const w=j/8*TAU,c=Math.cos(w),f=Math.sin(w);o.push([m.v(X+c*R0-x0,y0,Z+f*R0-z0,c,0,f,0,0,IR,0),m.v(X+c*R1-x0,y1,Z+f*R1-z0,c,0,f,0,0,IR,0)])}for(let j=0;j<8;j++)m.quad(o[j][0],o[j][1],o[j+1][1],o[j+1][0])};
              r(.15,.15,y-.3,y+.9);r(.15,.1,y+.9,y+1);r(.1,.065,y+1,g+1);wire(m,[[X-x0,g+.35,Z-z0],[x-x0,g+.2,z-z0]],.028,IR);wire(m,[[X-x0,g+.95,Z-z0],[lerp(X,x,.6)-x0,g+.3,lerp(Z,z,.6)-z0]],.012,IR);const k='tw'+X+Z;if(!S.posted.has(k)){S.posted.add(k);W.addPost(X,Z,.14,y-.5,y+3)}done=true;break}if(done)break}}}
      return put(G,m,x0,z0,true)})}})}
