// People: on pavements, squares and stairs, in front of cafés and at the viewpoints.
// Bodies and movements: Microsoft Rocketbox avatars, made small by pipeline/people.py. Everyone in view is one row of a picture of bones, so each kind of person is one instanced draw.
import * as THREE from 'three';
import {sees} from './kit.js';
import {loadPack,rng,hash2,clamp,once} from '../lib.js';
import {Rag,LIMIT} from '../fall.js';
import {line} from '../lines.js';
const CLOTH=[[238,236,230],[225,220,208],[40,44,54],[28,28,31],[104,34,36],[52,74,116],[92,122,150],[176,156,118],[70,88,64],[142,88,62],[204,178,182],[110,110,114],[150,66,54],[24,60,72],[206,174,98],[140,150,130]],LEGS=[[38,48,72],[48,60,88],[30,30,34],[60,60,64],[92,82,66],[150,134,108],[24,28,44],[70,88,120],[196,188,170]];
const BN=22,PAR=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20],TW=72,FAR=400;
// one row of the picture: 22 bones of 3 texels (rows of a 3x4 matrix, already in the world), then place+slope, colour of the upper clothes, of the lower ones
const SKIN=`attribute vec2 iR;uniform highp sampler2D bones;vec4 kB(int c){return texelFetch(bones,ivec2(c,int(iR.x+.5)),0);}
#ifdef FARAWAY
uniform highp sampler2D shape;
#define kF(n) texelFetch(shape,ivec2(gl_VertexID,int(iR.y+.5)*2+n),0)
#else
attribute vec4 aI;attribute vec4 aW;attribute float aG;
#endif
vec3 kP,kN;vec2 kU;float kReg;
void who(){vec4 a,b,c;vec3 n;
#ifdef FARAWAY
vec4 s=kF(0),t=kF(1);float g=floor(s.w/32.+.001);int i=int(s.w-g*32.+.5)*3;a=kB(i);b=kB(i+1);c=kB(i+2);kP=s.xyz;kReg=g;kU=vec2(floor(t.x),floor(t.y))/8192.;n=vec3(fract(t.x),fract(t.y),t.z)*vec3(4.,4.,1.)-vec3(2.,2.,0.);
#else
ivec4 i=ivec4(aI+.5)*3;a=kB(i.x)*aW.x;b=kB(i.x+1)*aW.x;c=kB(i.x+2)*aW.x;
if(aW.y>0.){a+=kB(i.y)*aW.y;b+=kB(i.y+1)*aW.y;c+=kB(i.y+2)*aW.y;}
#ifdef FINE
if(aW.z>0.){a+=kB(i.z)*aW.z;b+=kB(i.z+1)*aW.z;c+=kB(i.z+2)*aW.z;}
if(aW.w>0.){a+=kB(i.w)*aW.w;b+=kB(i.w+1)*aW.w;c+=kB(i.w+2)*aW.w;}
#else
{float k=1./(aW.x+aW.y);a*=k;b*=k;c*=k;}
#endif
kP=position;kReg=aG;kU=uv;n=normal;
#endif
vec4 h=vec4(kP,1.);kP=vec3(dot(a,h),dot(b,h),dot(c,h));kN=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));
vec4 o=kB(66);float sz=kB(69).x,y=kP.y-o.y;kP.y+=dot(kP.xz-o.xz,vec2(o.w,sz))*clamp(1.-y/.9,0.,1.);}
`;
/** Everybody's bodies and movements. */
async function Crew(G,MAX){
  const {scene,renderer}=G,U='assets/people/',D=await loadPack(U+'people.json'),NM=D.people.length,cast=G.touch?[1,2,4,6,9,12]:D.people.map((_,i)=>i),often=cast.flatMap(i=>[0,4,6].includes(i)?[i]:[i,i]),old=[6,9,13];
  const data=new Float32Array(TW*MAX*4),bones=new THREE.DataTexture(data,TW,MAX,THREE.RGBAFormat,THREE.FloatType);bones.minFilter=bones.magFilter=THREE.NearestFilter;bones.generateMipmaps=false;
  const LN=new THREE.ImageLoader,pic=async(name,srgb,k=1)=>{let im=await LN.loadAsync(U+name+'.webp');if(k<1){const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im=c}const t=once(new THREE.Texture(im));t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=srgb?4:1;t.needsUpdate=true;return t};
  // the far crowd: all kinds of people in one draw, corners read from a picture
  const shape=new Float32Array(FAR*3*NM*2*4);
  for(let a=0;a<NM;a++){const f=D[a+'cf'],p=D[a+'cp'],n=D[a+'cn'],u=D[a+'cu'],g=D[a+'cg'],b=D[a+'ci'],o=a*2*FAR*3*4;for(let i=0;i<f.length&&i<FAR*3;i++){const v=f[i],q=o+i*4,r=q+FAR*12;for(let k=0;k<3;k++)shape[q+k]=p[v*3+k]/12000;shape[q+3]=b[v*4]+32*g[v];shape[r]=Math.round((u[v*2]/65535+a%4)/4*8192)+(n[v*3]/127+2)/4;shape[r+1]=Math.round((u[v*2+1]/65535+(a>>2))/4*8192)+(n[v*3+1]/127+2)/4;shape[r+2]=n[v*3+2]/127}}
  const shapeT=new THREE.DataTexture(shape,FAR*3,NM*2,THREE.RGBAFormat,THREE.FloatType);shapeT.minFilter=shapeT.magFilter=THREE.NearestFilter;shapeT.needsUpdate=true;
  const uni={bones:{value:bones},shape:{value:shapeT}};
  const kind=(def,map,nor)=>{const m=new THREE.MeshStandardMaterial({map,normalMap:nor||null,roughness:1,side:THREE.DoubleSide,alphaTest:nor?.5:0,alphaToCoverage:!!nor});if(nor)Object.assign(m,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor});   // the picture itself stays opaque where hair is thin
    m.defines={...m.defines,...def};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SKIN+'flat varying float kG;varying vec4 kT;').replace('#include <uv_vertex>',`who();kG=kReg;kT=kReg==1.?kB(67):kReg==2.?kB(68):vec4(0.);
#include <uv_vertex>
#ifdef FARAWAY
vMapUv=kU;
#endif`).replace('#include <beginnormal_vertex>','vec3 objectNormal=kN;').replace('#include <begin_vertex>','vec3 transformed=kP;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nflat varying float kG;varying vec4 kT;\n#ifdef OWN\n#define HAIR .95\n#define SCALP mix(.95,.56,smoothstep(.03,.14,dot(kC.rgb,vec3(.3333))))\n#else\n#define HAIR .62\n#define SCALP .56\n#endif')
      .replace('#include <map_fragment>',`vec4 kC=texture2D(map,vMapUv);float kM;
#ifdef FARAWAY
kM=kC.a*2.-1.;kC.a=1.;
#else
vec3 kNT=texture2D(normalMap,vNormalMapUv).xyz;kM=kNT.z;if(kG!=4.)kC.a=1.;
#endif
if(kT.a>0.&&kM>0.)kC.rgb=mix(kC.rgb,kT.rgb*dot(kC.rgb,vec3(.2126,.7152,.0722)),kT.a*clamp(kM,0.,1.));if(kG==3.)kC.rgb*=.78;diffuseColor=kC;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=kG==3.?.12:kG==4.?HAIR:kG==5.?SCALP:mix(.6,.92,clamp(kM,0.,1.));')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(kG==4.)normal*=faceDirection;')
      .replace('#include <normal_fragment_maps>',nor?'if(kG!=4.&&kG!=3.){vec3 mapN=vec3(kNT.xy*2.-1.,0.)*vec3(1.,-1.,1.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);}':'')};
    m.customProgramCacheKey=()=>'folk'+Object.keys(def).join();return m};
  const depth=def=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});m.defines=def;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SKIN).replace('#include <begin_vertex>','who();if(kReg==4.)kP=vec3(kB(66).xyz);vec3 transformed=kP;')};m.customProgramCacheKey=()=>'folkD'+Object.keys(def).join();return m};
  const dep=[depth({FINE:1}),depth({}),depth({FARAWAY:1})],flocks=[];
  const flock=(g,mat,max,d,shadow)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*2),2);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iR',a);g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e9);g.userData.keep=true;const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.visible=false;m.castShadow=shadow;m.receiveShadow=true;m.customDepthMaterial=d;scene.add(m);const f={g,m,a,max,n:0};flocks.push(f);return f};
  const geo=(a,t)=>{const g=new THREE.InstancedBufferGeometry,p=D[a+t+'p'],n=D[a+t+'n'],c=p.length/3,P=new Float32Array(p.length),N=new Int8Array(c*4);for(let i=0;i<p.length;i++)P[i]=p[i]/12000;for(let i=0;i<c;i++)for(let k=0;k<3;k++)N[i*4+k]=n[i*3+k];
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('uv',new THREE.BufferAttribute(D[a+t+'u'],2,true));g.setAttribute('aI',new THREE.BufferAttribute(D[a+t+'i'],4));g.setAttribute('aW',new THREE.BufferAttribute(D[a+t+'w'],4,true));g.setAttribute('aG',new THREE.BufferAttribute(Float32Array.from(D[a+t+'g']),1));g.setIndex(new THREE.BufferAttribute(D[a+t+'f'],1));return g};
  const near=[],mid=[];let far=null;
  const load=async()=>{const t=await pic('far',true),g=new THREE.InstancedBufferGeometry;t.generateMipmaps=true;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(FAR*9),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(FAR*12),4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Uint8Array(FAR*12),4));far=flock(g,kind({FARAWAY:1},t,null),MAX,dep[2],!G.touch);
    for(const a of cast){const[c,n]=await Promise.all([pic(a,true,G.touch?.6:1),pic(a+'n',false)]);renderer.initTexture(c);renderer.initTexture(n);near[a]=flock(geo(a,'a'),kind({FINE:1},c,n),10,dep[0],true);mid[a]=flock(geo(a,'b'),kind({},c,n),24,dep[1],true);if(!G.still)await new Promise(r=>setTimeout(r,30))}};
  const done=load().catch(e=>console.error('people',e));if(G.still)await done;
  // ---- who they are
  const man=(k,a)=>{const J=D[a+'J'],q=D[a+'Q'],off=new Float32Array(66),inv=new Float32Array(88),S=D[a+'S'],so=new Float32Array(12);for(let b=0;b<BN;b++){for(let i=0;i<3;i++)off[b*3+i]=J[b*3+i]-(b?J[PAR[b]*3+i]:0);inv[b*4]=-q[b*4];inv[b*4+1]=-q[b*4+1];inv[b*4+2]=-q[b*4+2];inv[b*4+3]=q[b*4+3]}for(let i=0;i<4;i++)for(let c=0;c<3;c++)so[i*3+c]=S[i*3+c]-J[SB[i]*3+c];return{...k,ball:[1,3].map(i=>[S[i*3],S[i*3+1],S[i*3+2]]),old:old.includes(a),J,off,inv,so,hip:J[1]}},men=D.people.map(man);
  const CL={f:{},m:{}};for(const c of D.clips){c.len=(c.n-1)/c.fps;CL[c.sex][c.name]=c}
  const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b,pal=[CLOTH,LEGS].map(l=>l.map(c=>c.map(v=>(v/255)**2.2)));
  const tint=(k,i,r)=>{const m=k.mean[i];if(r()<.3)return[0,0,0,0];const l=pal[i].filter(c=>{const q=lum(...c)/m;return q>.22&&q<3.6});if(!l.length)return[0,0,0,0];const c=l[Math.floor(r()*l.length)],v=(.85+r()*.3)/m;return[c[0]*v,c[1]*v,c[2]*v,.86]};
  // ---- the rider seen from outside: one body of their own for each bike (pipeline/riders.py), only the chosen one in memory, always in full detail
  let rides='';const hire=async who=>{if(rides===who)return;rides=who;const U='assets/riders/'+who,A=NM,[R,c,n]=await Promise.all([loadPack(U+'.json'),pic('../riders/'+who,true,G.touch?.5:1),pic('../riders/'+who+'n',false,G.touch?.5:1)]);if(rides!==who)return;
    const f=near[A];if(f){flocks.splice(flocks.indexOf(f),1);scene.remove(f.m);f.g.dispose();f.m.material.map.dispose();f.m.material.normalMap.dispose();f.m.material.dispose()}
    for(const k in R)if(R[k]?.length!==undefined)D[A+k]=R[k];men[A]=man({woman:R.woman,mean:[1,1],size:R.size},A);near[A]=mid[A]=flock(geo(A,'a'),kind({FINE:1,OWN:1},c,n),1,dep[0],true);if(G.me)Object.assign(G.me,{av:A,w:R.woman,sc:R.size})};
  // ---- movement
  const Q=D.Q,P=D.P,oq=new Float32Array(88),op=new Float32Array(3),wp=new Float32Array(66),wq=new Float32Array(88);
  /** Add a movement at time t with weight w. */
  const add=(c,t,w,first)=>{t=t%c.len*c.fps;const i=Math.min(c.n-2,Math.floor(t)),f=t-i,a=(c.at+i)*88,b=a+88,g=(1-f)*w/32767,h=f*w/32767;for(let j=0;j<88;j+=4){let x=Q[a+j]*g+Q[b+j]*h,y=Q[a+j+1]*g+Q[b+j+1]*h,z=Q[a+j+2]*g+Q[b+j+2]*h,q=Q[a+j+3]*g+Q[b+j+3]*h;if(first){oq[j]=x;oq[j+1]=y;oq[j+2]=z;oq[j+3]=q}else{const s=oq[j]*x+oq[j+1]*y+oq[j+2]*z+oq[j+3]*q<0?-1:1;oq[j]+=x*s;oq[j+1]+=y*s;oq[j+2]+=z*s;oq[j+3]+=q*s}}
    const e=(c.at+i)*3,k=w/20000/c.hip;for(let j=0;j<3;j++){const v=(P[e+j]*(1-f)+P[e+3+j]*f)*k;op[j]=first?v:op[j]+v}};
  /** Tip a bone forward by an angle, about the line through both hips. */
  const tip=(b,t)=>{const j=b*4,s=Math.sin(t/2),c=Math.cos(t/2),x=oq[j],y=oq[j+1],z=oq[j+2],w=oq[j+3];oq[j]=c*x+s*w;oq[j+1]=c*y-s*z;oq[j+2]=c*z+s*y;oq[j+3]=c*w-s*x};
  /** Tip it to the side. */
  const roll=(b,t)=>{const j=b*4,s=Math.sin(t/2),c=Math.cos(t/2),x=oq[j],y=oq[j+1],z=oq[j+2],w=oq[j+3];oq[j]=c*x-s*y;oq[j+1]=c*y+s*x;oq[j+2]=c*z+s*w;oq[j+3]=c*w-s*z};
  const CROUCH=[[0,-.55],[1,-.75],[2,-.85],[3,-.8],[4,-.5],[5,-.3],[10,1.55],[18,.75],[11,-.55],[19,-1.0],[20,-.45],[7,.5],[8,.75],[9,.7],[15,.35],[16,.9],[17,.9]];
  const POSE=[['idle','look'],['talk','listen'],['look','idle'],['idle'],['photo','text','look'],['listen','talk']];
  /** What the body does by itself: standing, walking, sitting. */
  const moves=(p,dt)=>{const k=men[p.av],L=CL[k.woman?'f':'m'],wc=p.v0&&p.v0*(k.old?1:1)<1.12?L.stroll:L.walk,s=p.sc;let first=true;
    p.wk+=clamp((p.rs>(p.stand?.18:.12)?1:0)-p.wk,-dt*3.5,dt*3.5);if(p.hold>0)p.wk=Math.min(p.wk,.4);if(p.stand===undefined&&p.clip===null&&p.v>.1)p.wk=1;   // small steps with a bicycle in the hands
    // standing
    if(p.clip===null){p.seq=p.pose&1;const l=POSE[p.pose||0];p.ci=0;p.clip=L[l[0]]||L.text;p.ct%=p.clip.len}
    if(p.act?.k==='film'&&p.clip.name!=='photo'&&L.photo){p.pc=p.clip;p.pt=p.ct;p.fd=1;p.clip=L.photo;p.ct=0}
    p.ct+=dt;if(p.ct>p.clip.len-.35&&p.act?.k==='film'&&p.clip===L.photo)p.ct=p.clip.len*.4;else if(p.ct>p.clip.len-.35){const l=POSE[p.pose||0];p.pc=p.clip;p.pt=p.ct;p.fd=1;p.ci=(p.ci+1)%l.length;p.clip=L[l[p.ci]]||L.text;p.ct=0}
    const w=p.wk*p.wk*(3-2*p.wk);if(w<1){let f=0;if(p.fd>0){p.fd=Math.max(0,p.fd-dt/.6);p.pt+=dt;f=p.fd*p.fd*(3-2*p.fd);if(f>0){add(p.pc,p.pt,f*(1-w),first);first=false}}add(p.clip,p.ct,(1-f)*(1-w),first);first=false}
    if(w>0){const st=wc.go*k.hip/wc.hip*s;p.ph=(p.ph===undefined?0:p.ph+p.mv/st+1)%1;add(wc,p.ph*wc.len,w,first)}
    // on a chair: thighs level, back a little against the rest, hands in the lap unless they talk
    if(p.sit){const t=1.36+p.lean*.5;tip(10,t);tip(18,t);tip(11,-p.lean);tip(19,p.lean*.6);tip(0,-.10);for(let b=1;b<4;b++)tip(b,-.10+p.lean*.25);const n=p.clip.name;p.aw+=((n==='idle'||n==='look'?1:0)-p.aw)*Math.min(1,dt*2.5);if(p.aw>.01){const a=p.aw;tip(7,.22*a);tip(15,.22*a);tip(8,1.05*a);tip(16,1.05*a);tip(9,1.15*a);tip(17,1.15*a)}}
    // knocked: the upper body gives way and comes back. Hurt: bent a little, one arm held, short on one leg
    if(p.sway>0){const a=Math.sin(Math.min(1,p.sway*1.5)*Math.PI*.5)*Math.min(1,p.sway*2)*p.swK,fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),f=(p.swX*fx+p.swZ*fz)*a,r=(p.swX*-fz+p.swZ*fx)*a;for(let b=1;b<10;b++){tip(b,-f*(b<4?.3+b*.2:1));roll(b,-r*(b<4?.3+b*.2:1))}for(let b=14;b<18;b++){tip(b,-f);roll(b,-r)}for(const b of[7,8,15,16])tip(b,a*.9);tip(10,a*.5)}
    if(p.fl>0){const a=Math.sin(Math.min(1,p.fl*1.4)*Math.PI*.5);for(let b=1;b<6;b++)tip(b,.13*a);for(const[b,t]of[[7,.5],[15,.6],[8,1.9],[16,2],[9,2],[17,2.1]])tip(b,t*a)}
    if(p.bend>0){const a=p.bend*p.bend*(3-2*p.bend);for(const[b,t]of CROUCH)tip(b,t*a)}
    // one leg over the bicycle: lifted out to the side with a bent knee, and down again
    if(p.over>0){const a=p.over,b=p.overLeg,s=b===10?1:-1;tip(b,.95*a);tip(b+1,-.75*a);tip(b+2,-.55*a);tip(b+3,-.55*a);for(let k=0;k<4;k++)roll(b+k,-s*.42*a);for(let k=0;k<6;k++){tip(k,-.16*a);roll(k,-s*.10*a)}}
    if(p.hurt>0){const h=Math.min(1,p.hurt*.4),l=Math.sin((p.ph||0)*6.283)*w*h;for(let b=1;b<4;b++){tip(b,-.13*h);roll(b,.07*l)}tip(15,.25*h);tip(16,1.35*h);tip(17,1.35*h)}
  };
  /** Turn the bones into the world: every joint, and how low the soles are. */
  let lo=0;
  const world=p=>{const k=men[p.av],s=p.sc;
    // look at who comes by
    const cy=Math.cos(p.yaw/2),sy=Math.sin(p.yaw/2),off=k.off,inv=k.inv,Y=Math.sin(p.yaw),X=Math.cos(p.yaw),hs=k.hip;lo=1e9;
    for(let b=0;b<BN;b++){const j=b*4;let x=oq[j],y=oq[j+1],z=oq[j+2],q=oq[j+3],n=1/Math.sqrt(x*x+y*y+z*z+q*q),c=cy,e=sy;x*=n;y*=n;z*=n;q*=n;if((b===4||b===5)&&p.look){const a=(p.yaw+p.look*(b===4?.4:1))/2;c=Math.cos(a);e=Math.sin(a)}
      // about the upright, then away from the pose in which the body was modelled
      const x1=c*x+e*z,y1=c*y+e*q,z1=c*z-e*x,q1=c*q-e*y,ix=inv[j],iy=inv[j+1],iz=inv[j+2],iq=inv[j+3];
      const a0=wq[j]=q1*ix+x1*iq+y1*iz-z1*iy,a1=wq[j+1]=q1*iy-x1*iz+y1*iq+z1*ix,a2=wq[j+2]=q1*iz+x1*iy-y1*ix+z1*iq,a3=wq[j+3]=q1*iq-x1*ix-y1*iy-z1*iz;
      const o=b*3;if(!b){const u=op[0]*hs,v=op[2]*hs;wp[0]=X*u+Y*v;wp[1]=op[1]*hs;wp[2]=X*v-Y*u}else{const r=PAR[b],m=r*4,ux=off[o],uy=off[o+1],uz=off[o+2],b0=wq[m],b1=wq[m+1],b2=wq[m+2],b3=wq[m+3],tx=2*(b1*uz-b2*uy),ty=2*(b2*ux-b0*uz),tz=2*(b0*uy-b1*ux),t=r*3;wp[o]=wp[t]+ux+b3*tx+b1*tz-b2*ty;wp[o+1]=wp[t+1]+uy+b3*ty+b2*tx-b0*tz;wp[o+2]=wp[t+2]+uz+b3*tz+b0*ty-b1*tx}}
    for(let i=0;i<4;i++){const b=SB[i],m=b*4,ux=k.so[i*3],uy=k.so[i*3+1],uz=k.so[i*3+2],b0=wq[m],b1=wq[m+1],b2=wq[m+2],b3=wq[m+3],tx=2*(b1*uz-b2*uy),ty=2*(b2*ux-b0*uz),tz=2*(b0*uy-b1*ux);lo=Math.min(lo,wp[b*3+1]+uy+b3*ty+b2*tx-b0*tz)}};
  /** Into the picture of bones. */
  const write=(p,row,lo)=>{const k=men[p.av],s=p.sc;let o=row*TW*4;const J=k.J,T=o+264;for(let b=0;b<BN;b++,o+=12){const m=b*4,x=wq[m],y=wq[m+1],z=wq[m+2],w=wq[m+3],q=b*3,jx=J[q],jy=J[q+1],jz=J[q+2];
      const a=(1-2*(y*y+z*z))*s,c=2*(x*y-z*w)*s,d=2*(x*z+y*w)*s,e=2*(x*y+z*w)*s,f=(1-2*(x*x+z*z))*s,g=2*(y*z-x*w)*s,h=2*(x*z-y*w)*s,i=2*(y*z+x*w)*s,l=(1-2*(x*x+y*y))*s;
      data[o]=a;data[o+1]=c;data[o+2]=d;data[o+3]=wp[q]*s+p.x-a*jx-c*jy-d*jz;data[o+4]=e;data[o+5]=f;data[o+6]=g;data[o+7]=(wp[q+1]-lo)*s+p.y-e*jx-f*jy-g*jz;data[o+8]=h;data[o+9]=i;data[o+10]=l;data[o+11]=wp[q+2]*s+p.z-h*jx-i*jy-l*jz}
    data[T]=p.x;data[T+1]=p.y;data[T+2]=p.z;data[T+3]=p.sx||0;for(let i=0;i<4;i++){data[T+4+i]=p.top[i];data[T+8+i]=p.bot[i]}data[T+12]=p.sz||0};
  /** Hands on something: p.grab holds a place in the world for the left and the right wrist, p.hold how firmly. Elbows hang down and back. */
  const G1=new THREE.Vector3,G2=new THREE.Vector3,G3=new THREE.Vector3,G4=new THREE.Vector3,gq=new THREE.Quaternion,g0=new THREE.Quaternion,ARM=[[7,8,9],[15,16,17]];
  const grab=p=>{const s=p.sc,off=men[p.av].off;ARM.forEach(([a,b,h],i)=>{const to=p.grab[i];if(!to)return;const l1=Math.hypot(off[b*3],off[b*3+1],off[b*3+2]),l2=Math.hypot(off[h*3],off[h*3+1],off[h*3+2]);
    G1.fromArray(wp,a*3);G2.set((to.x-p.x)/s,(to.y-p.y)/s+lo,(to.z-p.z)/s).sub(G1);const d=clamp(G2.length(),.24,(l1+l2)*.985);G2.normalize();const k=(l1*l1-l2*l2+d*d)/(2*d),e=Math.sqrt(Math.max(0,l1*l1-k*k));
    const out=i?1:-1;G3.set(Math.sin(p.yaw)*.5+Math.cos(p.yaw)*.35*out,-1,Math.cos(p.yaw)*.5-Math.sin(p.yaw)*.35*out);G3.addScaledVector(G2,-G3.dot(G2)).normalize();G3.multiplyScalar(e).addScaledVector(G2,k);   // from the shoulder to the elbow
    const turn=(from,to,want,...bones)=>{G4.fromArray(wp,to*3).sub(X1.fromArray(wp,from*3)).normalize();gq.setFromUnitVectors(G4,want).slerp(g0.identity(),1-p.hold);for(const q of bones)g0.fromArray(wq,q*4).premultiply(gq).toArray(wq,q*4);for(const q of[b,h])if(q!==from){G4.fromArray(wp,q*3).sub(X1).applyQuaternion(gq).add(X1).toArray(wp,q*3)}};
    const el=G3.clone();turn(a,b,G3.clone().normalize(),a,b,h);turn(b,h,G2.clone().multiplyScalar(d).sub(el).normalize(),b,h)})};
  const pose=(p,row,dt)=>{if(p.fall){fallen(p);write(p,row,0);return}moves(p,dt);world(p);if(p.hold>0&&p.grab)grab(p);write(p,row,lo)};
  // ---- falling and getting up
  const X1=new THREE.Vector3;
  const BODY=[0,3,5,7,8,9,15,16,17,10,11,18,19],THICK=[.1,.12,.1,.07,.045,.035,.07,.045,.035,.09,.055,.09,.055];
  /** Knock somebody down. v(height,side)→speed there: side 1 and -1 for the two arms and legs, 0 for the trunk. */
  const drop=(p,v)=>{if(p.clip===undefined||p.clip===null&&p.pose===undefined)p.pose=0;p.look=0;moves(p,0);world(p);for(let b=0;b<BN;b++)wp[b*3+1]-=lo;p.fall={rag:new Rag(wp,wq,p.x,p.y,p.z,p.sc,v,men[p.av].J),at:'fall',t:0,rest:2,q:null,h:0};p.sit=false;p.aw=0;p.sway=0};
  // The way up, as people do it: over one side onto hands and knees, one foot forward, a push off that leg, and upright. All angles from upright, bent forward is minus for the trunk, plus for arms and legs.
  const WAY={side:[[0,-1.45],[1,-1.5],[2,-1.55],[3,-1.6],[4,-1.7],[5,-1.6],[10,-.35],[11,-1.75],[12,-1.95],[13,-1.95],[18,-.75],[19,-1.95],[20,-2.1],[21,-2.1],[7,-.15],[8,.5],[9,.55],[15,-.25],[16,.6],[17,.65]],
    quad:[[0,-1.25],[1,-1.32],[2,-1.35],[3,-1.3],[4,-1.05],[5,-.8],[10,.1],[18,.2],[11,-1.5],[19,-1.5],[12,-1.9],[13,-1.9],[20,-1.9],[21,-1.9],[7,.12],[15,.2],[8,.18],[16,.26],[9,.3],[17,.38]],
    heels:[[0,-.12],[1,-.25],[2,-.38],[3,-.42],[4,-.6],[5,-.75],[10,.85],[18,.8],[11,-1.14],[19,-1.18],[12,-1.6],[13,-1.6],[20,-1.66],[21,-1.66],[7,-.02],[15,.04],[8,.62],[16,.7],[9,.85],[17,.95]],
    kneel:[[0,-.14],[1,-.26],[2,-.38],[3,-.4],[4,-.35],[5,-.25],[10,1.4],[11,-.12],[12,0],[13,0],[18,-.05],[19,-1.5],[20,-1.15],[21,-.45],[7,.38],[8,.98],[9,1.0],[15,.05],[16,.4],[17,.45]],
    push:[[0,-.6],[1,-.72],[2,-.8],[3,-.78],[4,-.5],[5,-.3],[10,1.0],[11,-.42],[12,-.05],[13,0],[18,.12],[19,-.85],[20,-.7],[21,-.15],[7,.18],[8,.62],[9,.7],[15,0],[16,.35],[17,.4]],
    bow:[[0,-.3],[1,-.45],[2,-.6],[3,-.65],[4,-.6],[5,-.55],[10,.55],[18,.45],[11,-.35],[19,-.45],[7,.02],[15,0],[8,.42],[16,.38],[9,.5],[17,.46]]};
  // what stays where it is on the ground while the body goes over into each position
  const STAYS={side:[0],quad:[11,19],heels:[11,19],kneel:[19],push:[12],bow:[12],up:[12]};
  /** How somebody gets up when nothing else is asked for: position, seconds to get there, seconds to stay. */
  const RISE={light:[['quad',.75,.1],['kneel',.65,.1],['push',.45,0],['up',.6,0]],hard:[['quad',1.1,.5],['kneel',.9,.4],['push',.6,.05],['bow',.6,.5],['up',.8,0]]};
  const stance=(p,n,out,near)=>{const L=CL[men[p.av].woman?'f':'m'];add(L.idle,1,1,true);for(const[b,t]of WAY[n]||[])tip(b,t);
    // over the side that is already nearer to the ground
    if(n==='side'){const keep=oq.slice();let best=-1;for(const k of[1.35,-1.35]){oq.set(keep);for(let b=0;b<BN;b++)roll(b,k);p.look=0;world(p);let d=0;if(near)for(let c=0;c<4;c++)d+=wq[c]*near[c]+wq[12+c]*near[12+c];if(Math.abs(d)>best){best=Math.abs(d);out.set(wq)}}return}
    p.look=0;world(p);out.set(wq)};
  /** Halfway between two positions, joint by joint: every bone turns against the one it hangs on, so nothing is stretched or bent on the way that was not before or after. */
  const qa=new THREE.Quaternion,qb=new THREE.Quaternion,qc=new THREE.Quaternion,mixj=(A,B,t,o)=>{for(let b=0;b<BN;b++){qa.fromArray(A,b*4);qb.fromArray(B,b*4);if(b){const r=PAR[b]*4;qa.premultiply(qc.fromArray(A,r).invert());qb.premultiply(qc.fromArray(B,r).invert())}qa.slerp(qb,t);if(b)qa.premultiply(qc.fromArray(o,PAR[b]*4));qa.normalize().toArray(o,b*4)}};
  /** Joints from the turns, hips at the middle. */
  const joints=k=>{wp[0]=wp[1]=wp[2]=0;for(let b=1;b<BN;b++){const o=b*3,r=PAR[b],m=r*4,t=r*3,ux=k.off[o],uy=k.off[o+1],uz=k.off[o+2],b0=wq[m],b1=wq[m+1],b2=wq[m+2],b3=wq[m+3],tx=2*(b1*uz-b2*uy),ty=2*(b2*ux-b0*uz),tz=2*(b0*uy-b1*ux);wp[o]=wp[t]+ux+b3*tx+b1*tz-b2*ty;wp[o+1]=wp[t+1]+uy+b3*ty+b2*tx-b0*tz;wp[o+2]=wp[t+2]+uz+b3*tz+b0*ty-b1*tx}};
  const lowest=k=>{let l=1e9;for(let i=0;i<BODY.length;i++)l=Math.min(l,wp[BODY[i]*3+1]-THICK[i]);for(let i=0;i<4;i++){const b=SB[i],m=b*4,ux=k.so[i*3],uy=k.so[i*3+1],uz=k.so[i*3+2],b0=wq[m],b1=wq[m+1],b2=wq[m+2],b3=wq[m+3],tx=2*(b1*uz-b2*uy),ty=2*(b2*ux-b0*uz),tz=2*(b0*uy-b1*ux);l=Math.min(l,wp[b*3+1]+uy+b3*ty+b2*tx-b0*tz)}return l};
  const ease=t=>t*t*(3-2*t),middle=(l,c)=>{let v=0;for(const b of l)v+=wp[b*3+c];return v/l.length};
  /** The body on its way down, lying, or getting up. Leaves joints and turns ready to be written. */
  const fallen=p=>{const f=p.fall,k=men[p.av],r=f.rag;if(f.at!=='rise'){r.turns(wq);joints(k);const[x,y,z]=r.hip;for(let b=0;b<BN;b++){wp[b*3]+=(x-p.x)/p.sc;wp[b*3+1]+=(y-p.y)/p.sc;wp[b*3+2]+=(z-p.z)/p.sc}return}
    const[n,s]=f.plan[f.i],t=ease(clamp(f.t/s,0,1)),stay=STAYS[n];if(n==='up'){const keep=p.bend;p.bend=0;moves(p,0);world(p);p.bend=keep;f.to.set(wq)}
    // where the knee or foot that carries the body stood when this began
    if(f.pin!==f.i){f.pin=f.i;wq.set(f.q);joints(k);f.px=(f.hx??0)+middle(stay,0)*p.sc;f.pz=(f.hz??0)+middle(stay,2)*p.sc}
    mixj(f.q,f.to,t,wq);joints(k);const l=lowest(k),up=f.i?0:f.h*(1-t);f.hx=f.px-middle(stay,0)*p.sc;f.hz=f.pz-middle(stay,2)*p.sc;for(let b=0;b<BN;b++){wp[b*3]+=f.hx/p.sc;wp[b*3+1]-=l-up;wp[b*3+2]+=f.hz/p.sc}};
  const fallStep=(p,dt,ground,solid)=>{const f=p.fall,r=f.rag;f.t+=dt;p.v=0;
    if(f.at==='fall'){r.step(dt,ground,solid);r.at(0,X1);p.x=X1.x;p.z=X1.z;p.y=ground(p.x,p.z,X1.y);if(r.quiet>.2||r.t>4.5){f.at='lie';f.t=0}}
    else if(f.at==='lie'){if(f.t>f.rest){const l=r.lying();p.yaw=Math.atan2(-l.x,-l.z);r.turns(wq);joints(men[p.av]);f.h=Math.max(0,(r.hip[1]-p.y)/p.sc+lowest(men[p.av]));f.q=wq.slice();f.plan=(l.back?[['side',f.hard||f.plan?1.1:.7,f.plan?.35:.05]]:[]).concat(f.plan||RISE[f.hard?'hard':'light']);f.i=0;f.to=new Float32Array(88);stance(p,f.plan[0][0],f.to,f.q);f.at='rise';f.t=0;f.rag=null}}
    else{const s=f.plan[f.i];if(f.t>=s[1]+s[2]){f.t=0;fallen(p);
        // the body has moved over its knees and feet: carry on from there
        if(++f.i>=f.plan.length){p.x+=f.hx-wp0(p,0);p.z+=f.hz-wp0(p,2);p.fall=null;p.wk=0;p.lx=undefined;return true}f.q=f.to;f.to=new Float32Array(88);const n=f.plan[f.i][0];if(n!=='up')stance(p,n,f.to)}}
    return false};
  /** Where the hips of a standing person are, sideways from their place. */
  const wp0=(p,c)=>{moves(p,0);world(p);return wp[c]*p.sc};
  const R0=G.touch?8:12,R1=G.touch?26:38,put=(f,row,a)=>{if(!f||f.n>=f.max)return false;f.a.array[f.n*2]=row;f.a.array[f.n*2+1]=a;f.n++;return true},P0=G.ride.pos;
  /** Draw those in view, dt seconds later. */
  // a telephone in the hand: to read, or held up with both hands for a picture
  const tel=new THREE.InstancedMesh(new THREE.BoxGeometry(.073,.0085,.148),new THREE.MeshStandardMaterial({color:0x15161a,roughness:.22,metalness:.2}),16),Y1=new THREE.Vector3,Z1=new THREE.Vector3,MT=new THREE.Matrix4;tel.frustumCulled=false;tel.count=0;tel.castShadow=false;scene.add(tel);
  const phone=(p,row)=>{if(tel.count>=16)return;const s=p.sc,k=men[p.av],lift=(b)=>wp[b*3+1];
    if(p.clip.name==='photo'){if(Math.min(lift(9),lift(17))<lift(3)-.02)return;Z1.set(-Math.cos(p.yaw),0,Math.sin(p.yaw));Y1.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw));X1.set(0,1,0);MT.makeBasis(X1,Y1,Z1);
      MT.setPosition(p.x+(wp[27]+wp[51])/2*s+Y1.x*.05,p.y+Math.max(lift(9),lift(17))*s+.045,p.z+(wp[29]+wp[53])/2*s+Y1.z*.05)}
    else{if(lift(17)<lift(16)-.03)return;const J=k.J;Z1.set(J[51]-J[48],J[52]-J[49],J[53]-J[50]).normalize();Y1.set(0,-1,0).addScaledVector(Z1,Z1.y).normalize();X1.crossVectors(Y1,Z1);const o=row*TW*4+204,q=v=>{const x=v.x,y=v.y,z=v.z;return v.set(data[o]*x+data[o+1]*y+data[o+2]*z,data[o+4]*x+data[o+5]*y+data[o+6]*z,data[o+8]*x+data[o+9]*y+data[o+10]*z).divideScalar(s)};q(X1);q(Y1);q(Z1);
      MT.makeBasis(X1,Y1,Z1);MT.setPosition(p.x+wp[51]*s+Z1.x*.1+Y1.x*.036,(data[o+7]+data[o+4]*J[51]+data[o+5]*J[52]+data[o+6]*J[53])+Z1.y*.1+Y1.y*.036,p.z+wp[53]*s+Z1.z*.1+Y1.z*.036)}
    tel.setMatrixAt(tel.count++,MT)};
  const owner=new Array(MAX).fill(null);let beat=0,free=0,moved=0;
  const draw=(all,dt)=>{if(!far)return;tel.count=0;moved=0;for(const f of flocks)f.n=0;let n=0;const c=G.camera.position;beat++;
    for(const p of all){const d=Math.hypot(p.x-c.x,p.z-c.z);p.dt=(p.dt||0)+dt;
      // steps follow the ground really covered, so that feet stand still when someone is held up
      {let mx=p.x-(p.lx??p.x),mz=p.z-(p.lz??p.z);p.lx=p.x;p.lz=p.z;const m=Math.hypot(mx,mz);if(m>.6)mx=mz=0;p.mv=mx*-Math.sin(p.yaw)+mz*-Math.cos(p.yaw);p.rs=p.rs===undefined?p.v:p.rs+(Math.min(m,.6)/Math.max(dt,.004)-p.rs)*Math.min(1,dt*7)}if(d>135||!sees(G,p.x,p.y+.9,p.z,d<30?3:1)){if(p.row>=0){owner[p.row]=null;p.row=-1}p.dt=0;if(p.v>.1&&p.ph!==undefined)p.ph=(p.ph+p.v*dt/1.4)%1;continue}
      // a glance at the rider
      let want=0;const T0=p.act?p.act.at:P0,g=Math.hypot(T0.x-p.x,T0.z-p.z);if(g<(p.act?20:p.rang>0?15:7)&&(p.act||p.alarm>0||p.talk>0||(p.av*7+(p.sc*1000|0))%3===0)){let a=Math.atan2(-(T0.x-p.x),-(T0.z-p.z))-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1.7)want=clamp(a,-1.05,1.05)}p.look+=(want-p.look)*Math.min(1,dt*4);
      let row=p.row??-1,fresh=false;if(row<0||owner[row]!==p){row=-1;for(let i=0;i<MAX;i++){const q=owner[free=(free+1)%MAX];if(!q||q.seen<beat-2){if(q)q.row=-1;row=free;break}}if(row<0)continue;owner[row]=p;p.row=row;fresh=true}p.seen=beat;
      // far off: people at rest move ten times a second, those who walk every other frame
      const every=G.still||p.fall||d<R1||p.talk>0?1:p.v>.1?(d>55?2:1):d>60?9:5;if(fresh||(beat+row)%every===0){pose(p,row,Math.min(p.dt,.3));p.dt=0;moved++}if(!p.fall&&d<R1&&p.wk<.5&&(p.clip.name==='photo'||p.clip.name==='text'))phone(p,row);if(!(d<R0&&put(near[p.av],row,p.av)||d<R1&&put(mid[p.av],row,p.av)))put(far,row,p.av);n++}
    bones.needsUpdate=moved>0;tel.instanceMatrix.needsUpdate=tel.count>0;for(const f of flocks){f.g.instanceCount=f.n;f.m.visible=f.n>0;if(f.n){f.a.clearUpdateRanges();f.a.addUpdateRange(0,f.n*2);f.a.needsUpdate=true}}};
  const hired=k=>hire(k).catch(e=>{rides='';console.error('rider',e)});G.on('bike',hired);if(G.still)await hired(G.bike?.kind||'classic');else done.then(()=>hired(G.bike?.kind||'classic'));
  return G.crew={rider:NM,drop,fallStep,men,cast,often,tint,draw,flocks,bones};
}
const SB=[12,13,20,21];   // bones under heel and ball of both feet
export async function init(G){
  const {world:W,scene,ride}=G,N=W.net,P=ride.pos,rnd=rng(G.still?5:Date.now()&65535),MAX=G.touch?110:240,C=await Crew(G,MAX);
  // ---- where one can walk
  const key=i=>N.x[i]*65536+N.z[i],node=new Map(),E=[],cells=new Map(),CW=[0,0,1.6,1.6,1.8,1.5,2,1,0,5,0,3,1,0,1.2,0];
  {const ids=[];for(let s=0;s<N.count;s++){if(!CW[N.cls[s]])continue;let t=0;for(let i=N.off[s];i<N.off[s+1];i++)t|=N.lv[i]&2;if(t)continue;if(G.riverside?.beside.has(s))continue;ids.push(s);for(const i of[N.off[s],N.off[s+1]-1])if(!node.has(key(i)))node.set(key(i),[])}
    for(const s of ids){let a=N.off[s];for(let i=a+1;i<N.off[s+1];i++){const n=node.get(key(i));if(!n)continue;let L=0;for(let j=a;j<i;j++)L+=Math.hypot(N.px[j+1]-N.px[j],N.pz[j+1]-N.pz[j]);if(L>.4){const e={s,a,b:i,L,n0:node.get(key(a)),n1:n};E.push(e);e.n0.push(e);if(n!==e.n0)n.push(e);const seen=new Set;for(let j=a;j<=i;j++){const k=Math.floor(N.px[j]/50)*4096+Math.floor(N.pz[j]/50);if(!seen.has(k)){seen.add(k);let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(e)}}}a=i}}}
  const V={x:0,z:0,y:0,ux:0,uz:0,deck:0};
  const on=(e,s)=>{for(let i=e.a;i<e.b;i++){const dx=N.px[i+1]-N.px[i],dz=N.pz[i+1]-N.pz[i],L=Math.hypot(dx,dz);if(s<=L||i===e.b-1){const t=L?clamp(s/L,0,1):0;V.x=N.px[i]+dx*t;V.z=N.pz[i]+dz*t;V.y=N.py[i]+(N.py[i+1]-N.py[i])*t;V.ux=dx/(L||1);V.uz=dz/(L||1);V.deck=N.lv[i]&1;return V}s-=L}return V};
  // metres to the side of the middle line: on streets the pavement, on paths a little off centre
  const side=(e,p)=>{const c=N.cls[e.s],w=N.w[e.s]/10;if((c===14||c===9)&&G.riverside?.zone(p.x??N.px[e.a],p.z??N.pz[e.a]))return p.sd*(.3+p.lane*(w<3.5?.7:1.1));return c<=7?p.sd*(w/2+(V.deck?.35:.75+p.lane*.7)):c===14?p.sd*p.lane*w*.3:p.sd*(.35+p.lane*Math.max(0,w/2-.8))};
  const floor=(x,z,y)=>{const s=W.surfaceAt(x,z,y+.9);if(s.deck)return s.y;const k=W.maskAt(x,z);return s.y+(k&&k.road<=0&&k.road>-2.3&&k.green<.2?.14:0)};
  // who it is, how tall, and what colour the clothes are; not: people already in the company
  const dress=(r,not)=>{let av;for(let i=0;i<9;i++){av=C.often[Math.floor(r()*C.often.length)];if(!not||!not.includes(av))break}not?.push(av);const k=C.men[av];return{av,w:k.woman,old:k.old,sc:(k.woman?.935:.945)*(.955+r()*.09),top:C.tint(k,0,r),bot:C.tint(k,1,r),clip:null,ct:r()*20,wk:0,look:0}};
  // where Porto is really full: middle, reach, how much
  const BUSY=[[-110,565,150,1],[-260,590,110,.8],[-150,865,170,1],[-330,905,160,.9],[-560,935,130,.6],[100,640,130,.9],[-205,175,200,.9],[-10,-230,170,.8],[330,-130,170,.8],[410,-400,230,.9],[-30,-60,120,.6],[-420,-200,150,.4]];
  const lively=(x,z)=>{let b=0;for(const[a,c,R,k]of BUSY)b=Math.max(b,k*clamp(1.6-Math.hypot(a-x,c-z)/R,0,1));return b};
  const FULL=new Set(['Rua do Cais da Ribeira','Praça da Ribeira','Cais da Estiva','Muro dos Bacalhoeiros','Largo do Terreiro','Rua das Flores','Rua de Santa Catarina','Avenida dos Aliados','Praça da Liberdade','Avenida de Diogo Leite','Avenida Ramos Pinto','Rua de São João','Ponte Luís I','Ponte Dom Luís I','Ponte de Dom Luís I']),fav=e=>(FULL.has(N.names[N.name[e.s]])?2.6:1)*((N.lv[e.a]|N.lv[e.b])&1&&Math.hypot(N.px[e.a]-100,N.pz[e.a]-640)<170?3:1)*(G.riverside&&N.classes[N.cls[e.s]]==='pedestrian'&&G.riverside.zone(N.px[e.a],N.pz[e.a])?2.2:1);
  const crowd=[],still=new Map();let want=60;
  const badPlace=(x,z,y)=>{if(G.traffic?.at(x,z,.3))return true;if(Math.hypot(x-P.x,z-P.z)<4.5)return true;if(W.heightAt(x,z)<W.level+.5&&!W.surfaceAt(x,z,y+.9).deck)return true;return W.collide(x,z,y+.3,.28).hit};
  // nobody meets a double
  const unlike=(p,R,l)=>{const near=[];for(const q of l)if(Math.hypot(q.x-p.x,q.z-p.z)<R)near.push(q.av);if(near.includes(p.av)){const v=p.v0;Object.assign(p,dress(rnd,near));if(p.old&&v>1.12)p.v0=v*.75}};
  const hot=[];let hotL=0; // pieces of the full streets nearby, where most people go
  function walker(first){const a=rnd()*6.283,d=first?4+Math.sqrt(rnd())*112:70+rnd()*48,l=hot.length&&rnd()<.68?hot:cells.get(Math.floor((P.x+Math.cos(a)*d)/50)*4096+Math.floor((P.z+Math.sin(a)*d)/50));if(!l)return;let e=null,b=0;if(l===hot){let q=rnd()*hotL;for(const h of hot)if((q-=h.L)<0){e=h;break}}else for(let i=0;i<4;i++){const q=l[Math.floor(rnd()*l.length)],w=rnd()*CW[N.cls[q.s]]*Math.min(1,q.L/12)*fav(q);if(w>b){b=w;e=q}}if(!e)return;
    const seen=[],p={...dress(rnd,seen),e,d:rnd()<.5?1:-1,s:rnd()*e.L,sd:rnd()<.5?1:-1,lane:rnd(),ph:rnd(),v0:1.08+rnd()*.42,v:1,pose:0,talk:0,push:0,near:0,slow:0};if(p.old)p.v0*=.75;on(e,p.s);const o=side(e,p);p.x=V.x-V.uz*o;p.z=V.z+V.ux*o;p.y=V.y;
    const g=Math.hypot(p.x-P.x,p.z-P.z);if(g>122||!first&&g<100&&sees(G,p.x,p.y+1,p.z,2))return;const c=N.cls[e.s];if(!V.deck){const k=W.maskAt(p.x,p.z);if(!k||c<=5&&k.road>-.25)return}if(badPlace(p.x,p.z,p.y))return;p.y=floor(p.x,p.z,p.y);p.yaw=Math.atan2(-V.ux*p.d,-V.uz*p.d);unlike(p,18,crowd);crowd.push(p);
    if(rnd()<.32&&crowd.length<want){const m={...p,...dress(rnd,seen),mate:p,ph:rnd(),v0:p.v0,o:rnd()<.5?.58:-.58};m.x+=.3;unlike(m,18,crowd);crowd.push(m)}}
  function next(p){const n=p.d>0?p.e.n1:p.e.n0,l=n.filter(q=>q!==p.e),hx=-Math.sin(p.yaw),hz=-Math.cos(p.yaw);let b=null,bw=0,bd=1;for(const q of l){const f=q.n0===n,i=f?q.a:q.b,j=f?i+1:i-1,L=Math.hypot(N.px[j]-N.px[i],N.pz[j]-N.pz[i])||1,c=((N.px[j]-N.px[i])*hx+(N.pz[j]-N.pz[i])*hz)/L,w=rnd()*CW[N.cls[q.s]]*(1.25+c)*fav(q);if(w>bw){bw=w;b=q;bd=f?1:-1}}
    if(!b){p.d*=-1;p.sd*=-1;return}if(bd!==p.d)p.sd*=-1;p.e=b;p.d=bd;p.s=bd>0?0:b.L}
  // ---- standing about
  const spots=[];
  fetch('world/places.json').then(r=>r.json()).then(S=>{for(const[x,z,,,,t]of S.list){const k=S.trades[t]??t;if((k==='cafe'||k==='bakery'||k==='restaurant'||k==='bar')&&!G.riverside?.zone(x,z))spots.push([x,z,0])}}).catch(()=>{});
  const vp=W.props.viewpoint;for(let i=0;i<vp.length;i+=2)spots.push([vp[i]*W.props.scale+W.props.x0,vp[i+1]*W.props.scale+W.props.z0,1]);
  for(const e of E)if(N.cls[e.s]===9&&e.L>9&&hash2(e.a,3)%3===0){on(e,e.L/2);spots.push([V.x-V.uz*1.6,V.z+V.ux*1.6,2])}
  function stand(i){const[X,Z,t]=spots[i],r=rng(i*77+3),out=[];if(!t&&r()<.45)return out;let cx=X,cz=Z,y;const s=W.nearestStreet(X,Z,30);if(!s)return out;y=s.y;let nx=s.x-X,nz=s.z-Z,l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
    if(!t){let ok=false;for(let q=.4;q<Math.min(l,9);q+=.35){const x=X+nx*q,z=Z+nz*q,k=W.maskAt(x,z);if(k&&k.road<-.55&&!W.collide(x,z,y+.3,.75).hit){cx=x;cz=z;ok=true;break}}if(!ok||W.collide(cx+nx*2.2,cz+nz*2.2,y+.3,1).hit)return out}else if(t===2&&W.collide(cx,cz,y+.3,2).hit)return out;
    const seen=[],n=t===1?1+Math.floor(r()*4):2+Math.floor(r()*2),a0=r()*6.283;let down=0;if(t===1){let b=1e9;for(let a=0;a<6.28;a+=.4){const h=W.heightAt(cx+Math.sin(a)*-60,cz-Math.cos(a)*60);if(h<b){b=h;down=a}}}
    for(let k=0;k<n;k++){const a=a0+k/n*6.283,R=t===1?.7+k*.35:.5+r()*.1,x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R;if(badPlace(x,z,y))continue;const kk=W.maskAt(x,z);if(kk&&kk.road>-.15&&t!==2)continue;const p={...dress(r,seen),stand:true,x,z,v:0,talk:0,push:0,near:0,x0:x,z0:z};p.y=floor(x,z,y);p.yaw=t===1?down+(r()-.5)*.8:Math.atan2(-(cx-x),-(cz-z))+(r()-.5)*.3;if(t!==2)slope(p);p.pose=t===1?n===1?4:[4,2,3,4][k%4]:[1,5,1,2][Math.floor(r()*4)];out.push(p)}return out}
  // ---- sitting: on the benches and café chairs that the street has put near the rider. Places as x, z and turn, seen from the bench or table
  const T2=[0,1,2,3].map(i=>{const a=i*Math.PI/2+.08;return[Math.sin(a)*-.75,Math.cos(a)*-.75,a+Math.PI]}),PLACES={bench:[[-.40,-.05,Math.PI],[.42,-.05,Math.PI]],cchair:[[0,.08,0]],mono:[[0,.06,0]],table:[[-.72,.05,-Math.PI/2],[.7,-.10,Math.PI/2+.13]],table2:T2,rseat:[[0,0,0]],waiter:[[0,0,0]],vendor:[[0,0,0]],guest:[[0,0,0]],shoot:[[0,0,0]],model:[[0,0,0]]};
  // staff and visitors who stand where riverside.js wants them: pose, and what they wear
  const BLACK=[.055,.055,.06,1],STAFF={waiter:{pose:3,top:BLACK,bot:BLACK},vendor:{pose:0},guest:{pose:1},shoot:{pose:4},model:{pose:3}};
  const seated=new Map();let sitT=0;
  let more=false;function seats(){let made=0;more=false;for(const[k,p]of seated)if(p&&Math.hypot(p.x-P.x,p.z-P.z)>120)seated.delete(k);if(seated.size>3000)seated.clear();
    for(const o of G.streams.list)for(const v of o.live.values()){const l=v?.userData?.cell?.l;if(!l)continue;for(const[k,x,y,z,yaw]of l){const pl=PLACES[k];if(!pl||Math.hypot(x-P.x,z-P.z)>85)continue;const bench=k==='bench',h=hash2(Math.round(x*10),Math.round(z*10)),empty=k.startsWith('table')&&h%5<2,role=STAFF[k];
      for(let i=0;i<pl.length;i++){const key=(Math.round(x*10)*400000+Math.round(z*10))*4+i;if(seated.has(key))continue;if(made>50&&!G.still){more=true;continue}made++;const r=rng(h+i*7);if(!role&&(empty||r()>(bench?.42:k==='rseat'?.72:k==='table2'?.5:k==='table'?.75:.5))||Math.hypot(x-P.x,z-P.z)<2.5){seated.set(key,null);continue}
        const near=[];for(const q of seated.values())if(q&&Math.hypot(q.x-x,q.z-z)<9)near.push(q.av);const[u,w,t]=pl[i],p={...dress(r,near),stand:true,sit:true,aw:1,lean:(r()-.5)*.24,v:0,talk:0,push:0,near:0,y},c=Math.cos(yaw),s=Math.sin(yaw);p.x=p.x0=x+u*c+w*s;p.z=p.z0=z-u*s+w*c;p.yaw=yaw+t+(r()-.5)*.25;p.pose=(bench?[3,0,2,1]:[1,5,1,0])[Math.floor(r()*4)];if(role){p.sit=false;p.aw=0;p.yaw=yaw+t;p.pose=k==='guest'?[1,5,0,3][Math.floor(r()*4)]:role.pose;if(role.top&&p.top){p.top=role.top;p.bot=role.bot}}seated.set(key,p)}}}}
  // ---- a word in passing
  let hush=0;const speak=(p,kind)=>G.emit('say',{text:line(kind,rnd),kind,by:p,woman:!!p.w,old:!!p.old,x:p.x,y:p.y+(p.fall?.7:1.6*p.sc),z:p.z});
  const say=(p,l)=>{if(hush>0||p.talk>0)return;hush=5+rnd()*5;p.talk=25;speak(p,l)};
  // ---- the bell: whoever is near hears it, looks up and clears the way, and up to three answer in turn. Who has heard it before loses patience
  let answers=[];const bell=()=>{const l=[],bx=-Math.sin(ride.yaw),bz=-Math.cos(ride.yaw);for(const p of all){if(p.fall||p.act||Math.abs(p.y-P.y)>3)continue;const dx=p.x-P.x,dz=p.z-P.z,g=Math.hypot(dx,dz),f=dx*bx+dz*bz;if(g>(f>0?24:7))continue;p.alarm=2.6;p.rang=2.6;const again=p.bells>0;p.bells=25;
      if(!again&&!p.sit&&f>0&&g<7&&dx*-Math.sin(p.yaw)+dz*-Math.cos(p.yaw)>0&&rnd()<.6)p.fl=.45;   // had their back to it
      if(g<17&&!(p.talk>18&&!again))l.push([g+Math.abs(-dx*bz+dz*bx)*.7+rnd()*3,p,again])}
    l.sort((a,b)=>a[0]-b[0]);const n=Math.min(l.length,1+Math.floor(rnd()*3));answers=l.slice(0,n).map(([,p,again],i)=>({p,t:.45+i*(1+rnd()*.3),kind:rnd()<(again?.8:.12)?'bell_cross':'bell'}));if(n)hush=Math.max(hush,n+3)};G.on('bell',bell);
  const answer=dt=>{for(const a of answers)if((a.t-=dt)<=0&&!a.p.fall&&!a.p.dead&&!ride.fall){a.p.talk=6;speak(a.p,a.kind)}answers=answers.filter(a=>a.t>0)};
  // ---- hit by the bicycle
  const cry=(p,l)=>{hush=3;p.talk=6;speak(p,l)};
  const notices=(p,dx,dz,g)=>{if(g>14)return true;return p.note??=rnd()<((dx*-Math.sin(p.yaw)+dz*-Math.cos(p.yaw))<0?.88:.5)};
  const MOST=G.touch?3:6;
  const hits=(p,f,l,bv,bx,bz,dt)=>{if(bv<.8||p.sway>.3||f<-.2||f>.55+bv*dt||Math.abs(l)>.5)return false;const side=l/.62,into=bv*Math.sqrt(1-side*side);let nx=bx*Math.sqrt(1-side*side)-bz*side,nz=bz*Math.sqrt(1-side*side)+bx*side;
    const down=into>2.8&&all.reduce((n,q)=>n+(q.fall?1:0),0)<MOST;ride.hit(into,-nx,-nz,{kind:'person',x:p.x,z:p.z});
    if(down){const hard=into>6.9,wx=(p.wx||0)*(p.v>.1),wz=(p.wz||0)*(p.v>.1),sp=into*(hard?.68:.6),up=Math.min(2.1,into*.17),low=rnd()*.35+.1,turn=(rnd()-.5)*.5+side*.6;
      // hit at the height of the bars: the legs lag or lead, one shoulder goes first
      C.drop(p,(h,side)=>{const k=1+(1-h)*(h>1?.35:low),t=side*turn;return[nx*sp*(k+t*.35)+wx,up*(.6+h*.4)+rnd()*.3,nz*sp*(k+t*.35)+wz]});p.fall.rest=hard?2.6+rnd()*1.4:.9+rnd()*.8;p.fall.hard=hard;p.push=0;p.act=null;p.fl=p.bend=0;cry(p,'hurt')}
    else{p.sway=1;p.swX=nx;p.swZ=nz;p.swK=clamp(into*.3,.3,1);p.alarm=2;cry(p,'brush')}
    for(const q of all)if(q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<15)q.alarm=Math.max(q.alarm||0,5);return true};
  // ---- the street reacts: startled, then some stare, some film and somebody comes to help. p.act={k: help, film or stare, at: where they look, t: seconds, end}
  let S=null;
  const faces=p=>Math.atan2(-(p.act.at.x-p.x),-(p.act.at.z-p.z)),turn=(p,to,k)=>{const d=to-p.yaw;p.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k};
  G.on('crash',e=>{if(e.speed<2.8)return;S={x:e.kind==='person'?e.x:P.x,z:e.kind==='person'?e.z:P.z,t:0,hard:e.hard,said:false,set:false,down:null}});
  /** Nothing solid between a person and the place they would walk to in a straight line. */
  const clear=(p,at)=>{const d=Math.hypot(at.x-p.x,at.z-p.z);for(let k=.4;k<d-1;k+=.4){const x=p.x+(at.x-p.x)*k/d,z=p.z+(at.z-p.z)*k/d;if(solid(x,p.y+.3,z,.26).hit||G.traffic?.at(x,z,.3))return false}return true};
  /** Who does what: decided a moment after the crash, when it is clear who lies there. */
  function roles(){S.set=true;const down=S.down=all.find(p=>p.fall&&Math.hypot(p.x-S.x,p.z-S.z)<6)||null,at=down||(ride.fall?(G.drama?.on?G.me:P):S),near=all.filter(p=>!p.fall&&!p.act&&Math.hypot(p.x-S.x,p.z-S.z)<15&&Math.abs(p.y-P.y)<3).sort((a,b)=>Math.hypot(a.x-S.x,a.z-S.z)-Math.hypot(b.x-S.x,b.z-S.z));
    let helpers=all.some(p=>p.act?.k==='help'&&p.act.at===at)||!(down||ride.fall)?0:1,films=(S.hard?4:2)-(G.touch?1:0);const can=p=>!p.sit&&!(p.hurt>0)&&Math.hypot(p.x-S.x,p.z-S.z)<9&&clear(p,at),mate=helpers?near.find(p=>down&&(p.mate===down||down.mate===p)&&can(p))||near.find(can):null;if(mate)near.unshift(...near.splice(near.indexOf(mate),1));
    for(const p of near){const g=Math.hypot(p.x-S.x,p.z-S.z);let k='stare';if(helpers&&!p.sit&&g<9&&!(p.hurt>0)){helpers--;k='help'}else if(films>0&&!p.sit&&g>2.5&&rnd()<.45){films--;k='film'}else if(rnd()>(S.hard?.95:.7)-g*.02)continue;
      p.act={k,at,t:-rnd()*.3-g*.02,end:k==='help'?22:(S.hard?9:5)+rnd()*(k==='film'?12:7),y0:p.yaw};if(g<11&&k!=='help')p.fl=.75+rnd()*.3}
    // two who walk together stop together
    for(const p of all)if(p.mate&&!p.fall&&!p.mate.fall){const m=p.mate;if(p.act&&!m.act&&!m.fall)m.act={...p.act,k:'stare'};else if(m.act&&!p.act)p.act={...m.act,k:'stare'}}}
  /** One step of a reaction. True: nothing else moves this person now. */
  function acts(p,g,dt){const a=p.act;a.t+=dt;p.wx=p.wz=0;if(a.t<0)return false;const d=Math.hypot(a.at.x-p.x,a.at.z-p.z);
    if(a.k==='help'){const lying=a.at.rider?a.at.fall&&a.at.fall.at!=='rise':S?.down?!!S.down.fall:!!ride.fall,near=a.near||1.05;if(lying&&a.there)a.end=Math.max(a.end,a.t+2);let sp=0;if(!lying&&!a.up){a.up=1;a.end=Math.min(a.end,a.t+2.6);if(a.spoke)cry(p,'helped')}
      if(d>near+(a.there?.5:0)&&!a.up){a.there=0;sp=Math.min(2.5,(d-near)*2.5+.3)}else if(!a.up){a.there=1;if(!a.spoke){a.spoke=1;cry(p,'help')}}
      p.bend=clamp((p.bend||0)+(a.there&&!a.up&&p.rs<.3?dt*1.7:-dt*1.9),0,1);const x=(a.at.x-p.x)/(d||1)*sp,z=(a.at.z-p.z)/(d||1)*sp;p.v+=(sp-p.v)*Math.min(1,dt*7);const k=p.v/(sp||1);if(sp){p.x+=x*k*dt;p.z+=z*k*dt;if((a.jam=(a.jam||0)+dt)>7){a.k='stare'}}
      if(g<.8&&!ride.fall&&g>.01){p.x+=(p.x-P.x)/g*dt*1.5;p.z+=(p.z-P.z)/g*dt*1.5}}
    else{p.v=0;p.bend=Math.max(0,(p.bend||0)-dt*2);if(p.fl>0&&!p.sit&&d<8&&d>.1){const s=p.fl*1.1*dt;p.x-=(a.at.x-p.x)/d*s;p.z-=(a.at.z-p.z)/d*s}}
    if(!p.sit)turn(p,faces(p),Math.min(1,dt*(a.k==='help'?8:5)));const c=solid(p.x,p.y+.3,p.z,.26);
    if(c.hit){const nx=c.x-p.x,nz=c.z-p.z,n=Math.hypot(nx,nz);p.x=c.x;p.z=c.z;
      if(a.k==='help'&&d<1.9)a.near=1.9;   // blocked, but within reach: close enough to help
      // somebody with a free way takes over from a helper who is cut off, by a railing for example
      if(a.k==='help'&&!a.near&&!a.there&&!a.up&&!(a.ask>a.t)){a.ask=a.t+.6;const q=all.filter(q=>q!==p&&!q.fall&&!q.sit&&!(q.hurt>0)&&q.act?.k!=='help'&&Math.hypot(q.x-a.at.x,q.z-a.at.z)<12&&Math.abs(q.y-p.y)<2&&clear(q,a.at)).sort((m,n)=>Math.hypot(m.x-a.at.x,m.z-a.at.z)-Math.hypot(n.x-a.at.x,n.z-a.at.z))[0];
        if(q){q.act={k:'help',at:a.at,t:0,end:22,y0:q.act?.y0??q.yaw};q.fl=0;a.k='stare';a.end=a.t+8}}
      // a helper walks round what stands in the way: along its edge, and the other way after a while without luck
      if(a.k==='help'&&!a.near&&!a.there&&!a.up&&n>1e-4){const tx=-nz/n,tz=nx/n;a.side||=tx*(a.at.x-p.x)+tz*(a.at.z-p.z)<0?-1:1;if((a.round=(a.round||0)+dt)>2.2){a.round=0;a.side*=-1}p.x+=tx*a.side*1.9*dt;p.z+=tz*a.side*1.9*dt}}
    p.ty=floor(p.x,p.z,p.y);p.y+=(p.ty-p.y)*Math.min(1,dt*9);
    if(a.t>a.end||d>24){p.act=null;p.y0=a.y0;if(p.clip?.name==='photo')p.ct=Math.max(p.ct,p.clip.len-.36)}return true}
  const solid=(x,y,z,r)=>{const c=W.collide(x,z,y,r);for(const o of G.obstacles||[]){if(y>o.y+1.35||y<o.y-1)continue;const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz),m=o.r+r*.5;if(d<m&&d>.01){c.x+=dx/d*(m-d);c.z+=dz/d*(m-d);c.hit=true}}return c};
  const falling=(p,g,dt)=>{const f=p.fall,r=f.rag,quiet=r?.thud;const up=C.fallStep(p,dt,floor,solid);if(r&&!quiet&&r.thud)G.emit('body',{x:p.x,z:p.z,speed:r.thud});p.sx=p.sz=0;p.x0=p.x;p.z0=p.z;p.ty=p.y;
    if(g<.55&&Math.abs(ride.v)>.6){ride.v*=Math.exp(-dt*4);ride.bump+=dt*.5}
    if(f.at==='rise'&&!f.said){f.said=1;cry(p,'cross')}
    if(up){p.hurt=f.hard?40:14;p.note=undefined;p.jam=0;if(p.mate){p.mate=null}}};
  let ax=NaN,az=NaN,mx=NaN,mz=NaN,first=true,frame=0;const all=G.walkers=[],near=[];
  G.tick.push(dt=>{frame++;hush-=dt;if(answers.length)answer(dt);
    if(Math.hypot(P.x-ax,P.z-az)>150){first=true;crowd.length=0}if(!W.maskAt(P.x,P.z))return;
    if(!(Math.hypot(P.x-mx,P.z-mz)<15)){mx=P.x;mz=P.z;let L=0;hot.length=hotL=0;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const e of cells.get(Math.floor(mx/50+i)*4096+Math.floor(mz/50+j))||[]){L+=Math.min(60,e.L)*CW[N.cls[e.s]];if(!hot.includes(e)&&fav(e)>1){hot.push(e);hotL+=e.L}}const c=Math.exp(-Math.hypot(mx+150,mz-150)/1500);want=clamp(L/(95-55*c),8+34*c,G.touch?40:92);{const b=lively(mx,mz);want=want+(G.touch?60:90)*b;}
      for(const[k]of still)if(Math.hypot(spots[k][0]-mx,spots[k][1]-mz)>150)still.delete(k);for(let i=0;i<spots.length;i++)if(!still.has(i)&&Math.hypot(spots[i][0]-mx,spots[i][1]-mz)<115)still.set(i,null)}
    let b=G.still||first?40:2;for(const[k,v]of still)if(!v){if(!W.maskAt(spots[k][0],spots[k][1]))continue;still.set(k,stand(k));if(--b<=0)break}
    ax=P.x;az=P.z;for(let i=crowd.length-1;i>=0;i--){const p=crowd[i];if(p.dead||Math.hypot(p.x-ax,p.z-az)>140||p.mate?.dead){p.dead=true;p.fall=null;crowd.splice(i,1)}}
    for(let i=0;i<(first?500:3)&&crowd.length<want;i++)walker(first);first=false;
    all.length=0;near.length=0;for(const l of still.values())if(l)for(const p of l){p.g=(p.x-ax)**2+(p.z-az)**2;near.push(p)}if((sitT-=dt)<0||G.still){seats();sitT=more?.12:1}for(const p of seated.values())if(p){p.g=(p.x-ax)**2+(p.z-az)**2;near.push(p)}if(near.length>30)near.sort((a,b)=>a.g-b.g);for(let i=0;i<near.length&&i<(G.touch?84:140);i++)all.push(near[i]);const ns=all.length;for(const p of crowd)if(all.length<MAX)all.push(p);
    const bx=-Math.sin(ride.yaw),bz=-Math.cos(ride.yaw),bv=ride.v;
    if(S){S.t+=dt;if(S.t>.12&&!S.set)roles();if(S.t>1&&!S.said){S.said=true;const l=all.filter(p=>p.act&&p.act.k!=='help'&&p.talk<=0&&Math.hypot(p.x-P.x,p.z-P.z)<14);if(l.length)cry(l[0],'shock')}if(S.t>30)S=null}
    for(let i=0;i<all.length;i++){const p=all[i],dx=p.x-P.x,dz=p.z-P.z,g=Math.hypot(dx,dz);if(p.talk>0)p.talk-=dt;if(p.alarm>0)p.alarm-=dt;if(p.rang>0)p.rang-=dt;if(p.bells>0)p.bells-=dt;
      if(p.sway>0)p.sway-=dt*1.3;if(p.hurt>0)p.hurt-=dt;if(p.fl>0)p.fl-=dt;if(p.bend>0&&!p.act)p.bend=Math.max(0,p.bend-dt*2);
      if(p.fall){falling(p,g,dt);continue}
      let vx=0,vz=0;if(p.sway>0){vx=p.swX*p.sway*p.swK*2.4;vz=p.swZ*p.sway*p.swK*2.4}
      // step aside for the bicycle
      let dodge=0;const rang=p.rang>0&&p.rang<2.3;if(g<Math.max(rang?14:11,bv*1.8+2)&&Math.abs(P.y-p.y)<2&&!p.sit){const f=dx*bx+dz*bz,l=dx*-bz+dz*bx;
        if(hits(p,f,l,bv,bx,bz,dt)){if(p.fall)continue}
        // whoever looks the other way often notices a fast bicycle too late, unless the bell rings
        else if((p.alarm>0||bv<4||p.sway>0||notices(p,dx,dz,g))&&f>-.7&&f<(rang?6+bv*2:3+bv*1.3)&&Math.abs(l)<1.25&&(bv>.8||p.alarm>0||g<.9)){dodge=(l>=0?1:-1)*(g<4?2.6:bv>7?2.3:1.5)*(1.3-Math.abs(l));vx+=-bz*dodge;vz+=bx*dodge}
        if(g>16)p.note=undefined;
        if(g<.72&&g>.01&&!(p.sway>0)){const k=(.72-g);vx+=dx/g*k*14;vz+=dz/g*k*14;if(Math.abs(bv)>1){ride.v*=Math.exp(-dt*7);say(p,'watch')}}
        else if(g<2.6&&bv>1.2)say(p,ride.grade>.045?'up':ride.grade<-.07&&bv>5?'down':g<1.3?'watch':'pass')}
      if(p.act&&!(p.sway>0)&&(!dodge||p.act.k==='help')&&acts(p,g,dt))continue;
      if(p.sit){p.v=0;continue}
      if(p.stand){if(!dodge){const x=p.x0-p.x,z=p.z0-p.z,k=Math.min(.8,1.25/(Math.hypot(x,z)||1));vx+=x*k;vz+=z*k}p.v=Math.hypot(vx,vz);if(p.y0!==undefined){if(p.v>.35&&!dodge)turn(p,Math.atan2(-vx,-vz),Math.min(1,dt*6));else{turn(p,p.y0,Math.min(1,dt*4));if(p.v<.1&&Math.abs(Math.sin((p.y0-p.yaw)/2))<.02)p.y0=undefined}p.y+=(floor(p.x,p.z,p.y)-p.y)*Math.min(1,dt*9)}if(p.v<.08)vx=vz=p.v=0;p.x+=vx*dt;p.z+=vz*dt;continue}
      let tx,tz,yaw;if(p.mate){const m=p.mate;tx=m.x+Math.cos(m.yaw)*p.o;tz=m.z-Math.sin(m.yaw)*p.o;const ex=tx-p.x,ez=tz-p.z,k=1/Math.max(dt,.02);vx+=m.wx+clamp(ex*1.4,-1,1);vz+=m.wz+clamp(ez*1.4,-1,1);p.s=m.s;p.e=m.e}
      else{on(p.e,clamp(p.s+p.d*1.1,0,p.e.L));let o=side(p.e,p);tx=V.x-V.uz*o;tz=V.z+V.ux*o;const ex=tx-p.x,ez=tz-p.z,l=Math.hypot(ex,ez);let sp=p.v0*(p.hurt>0?.55:1)*(G.obstacles&&l>.1&&wait(p)?0:1);if(l>.05){p.wx=ex/l*sp;p.wz=ez/l*sp}vx+=p.wx||0;vz+=p.wz||0;
        const a=(p.wx||0)*V.ux*p.d+(p.wz||0)*V.uz*p.d;p.s+=p.d*Math.max(l>2.2?0:.0,Math.min(sp,a>0?a:sp*.4*(l<2.5)))*dt;if(p.d>0?p.s>=p.e.L-.05:p.s<=.05)next(p);if(l>9)p.dead=true}
      const v=Math.hypot(vx,vz);p.v+=(v-p.v)*Math.min(1,dt*8);p.x+=vx*dt;p.z+=vz*dt;
      if(v>.15){let d=Math.atan2(-vx,-vz)-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*Math.min(1,dt*(dodge?4:6))}
      if((i+frame)%4===0){const c=W.collide(p.x,p.z,p.y+.3,.26);if(c.hit){p.x=c.x;p.z=c.z;if((p.jam=(p.jam||0)+dt*4)>3){if(p.mate||p.jam>7)p.dead=!sees(G,p.x,p.y,p.z,2);else{p.d*=-1;p.sd*=-1;p.jam=3.2}}}else p.jam=Math.max(0,(p.jam||0)-dt);const c2=N.cls[p.e.s];if(!p.mate)on(p.e,p.s);const y=floor(p.x,p.z,Math.max(p.y,V.deck?V.y:-99));p.ty=y;slope(p);if(W.heightAt(p.x,p.z)<W.level+.3&&!V.deck)p.dead=true}
      p.y+=((p.ty??p.y)-p.y)*Math.min(1,dt*9)}
    // friends keep their distance
    for(let i=ns;i<all.length;i++){const p=all[i];if(p.fall)continue;for(let j=(i*7+frame)%5;j<all.length;j+=5){const q=all[j];if(q===p)continue;const x=p.x-q.x,z=p.z-q.z,d=x*x+z*z;if(d<.2&&d>1e-5){const k=dt*2.2/Math.sqrt(d);p.x+=x*k;p.z+=z*k}}}
    if(G.drama?.seen){const M=G.me;for(const p of all)if(!p.fall&&!p.sit&&p.act?.k!=='help'){const x=p.x-M.x,z=p.z-M.z,d=Math.hypot(x,z);if(d<.9&&d>.01){p.x+=x/d*dt*1.4;p.z+=z/d*dt*1.4}}C.draw([M,...all],dt)}else C.draw(all,dt)});
  Object.assign(C,{floor,solid});
  /** How the ground falls under the feet, so that legs reach it on Porto's hills. */
  function slope(p){const h=.3,k=.5/h;p.sx=clamp((W.heightAt(p.x+h,p.z)-W.heightAt(p.x-h,p.z))*k,-.4,.4);p.sz=clamp((W.heightAt(p.x,p.z+h)-W.heightAt(p.x,p.z-h))*k,-.4,.4);if(V.deck&&!p.stand)p.sx=p.sz=0}
  /** Wait at the kerb while something comes. */
  function wait(p){const c=N.cls[p.e.s],m=W.maskAt(p.x,p.z);if(c<=8&&c!==11||!m||m.road>-.1||m.road<-1.6)return false;for(const o of G.obstacles){const v=o.vx*o.vx+o.vz*o.vz;if(v<1)continue;const x=p.x-o.x,z=p.z-o.z,d=x*x+z*z;if(d<500&&x*o.vx+z*o.vz>0&&Math.abs(x*o.vz-z*o.vx)/Math.sqrt(v)<5)return true}return false}
}
