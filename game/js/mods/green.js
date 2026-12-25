// Trees, palms, shrubs, grass and fallen leaves. Every plant of the map is one row of numbers; rings of detail are filled from it as the rider moves:
// grown trees close by, lighter ones behind, pictures of the same trees taken at the start beyond that. The trees come from pipeline/green_trees.py.
import * as THREE from 'three';
import {rng,hash2,clamp,lerp,loadPack,once} from '../lib.js';
import {Mesher} from '../stream.js';
import {ready,wallGap,inside} from './site.js';
const S=512,A='assets/green/',TAU=Math.PI*2;
// layers of the leaf book (pipeline/green_book.py)
const L={frond:21,grass:23,flowers:24,litter:25};
/** The three strips of pictures as two array textures: colour with opacity, and small normals. */
async function book(aniso,s){
  const bmp=async u=>createImageBitmap(await(await fetch(A+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),[c,a,nn]=await Promise.all(['leaves_c.webp','leaves_a.webp','leaves_n.webp'].map(bmp)),n=c.height/c.width;
  const strip=(b,s,data,put)=>{const k=new OffscreenCanvas(s,s),q=k.getContext('2d',{willReadFrequently:true}),w=b.width;for(let i=0;i<n;i++){q.drawImage(b,0,i*w,w,w,0,0,s,s);put(data,q.getImageData(0,0,s,s).data,i*s*s*4)}b.close()};
  const tex=(data,s)=>{const t=once(new THREE.DataArrayTexture(data,s,s,n));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
  const d=new Uint8Array(s*s*4*n);strip(c,s,d,(o,p,at)=>o.set(p,at));strip(a,s,d,(o,p,at)=>{for(let i=0;i<p.length;i+=4)o[at+i+3]=p[i]});const e=s>>1,f=new Uint8Array(e*e*4*n);strip(nn,e,f,(o,p,at)=>o.set(p,at));
  const col=tex(d,s);col.colorSpace=THREE.SRGBColorSpace;return{col,nor:tex(f,e),n}}
// ---------------------------------------------------------------- shapes
// soft leaf edges by coverage, while the picture's own alpha stays 1 (the page would shine through)
const A2C={alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
/** Sturdy geometry from plain arrays. k: picture, light that reaches it, bend in the wind, phase. */
function plant(p,n,t,k,i){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('uv',new THREE.BufferAttribute(t,2));g.setAttribute('k',new THREE.BufferAttribute(k,4,true));g.setIndex(new THREE.BufferAttribute(i,1));g.userData.keep=true;return g}
/** Unpack one weight of one tree: wood as it is, leaves from foot, direction and size to a quad each. */
function unpack(T,at,[nv,ni,nc],H,fat=1.14){ // fat: leaf sprays drawn larger, so crowns close
  const V=nv+nc*4,p=new Float32Array(V*3),n=new Int8Array(V*4),t=new Float32Array(V*2),k=new Uint8Array(V*4),ix=new Uint16Array(ni+nc*6),bend=y=>255*clamp(y/H,0,1)**1.2|0;
  for(let i=0;i<nv;i++){const a=at.v+i;for(let j=0;j<3;j++){p[i*3+j]=T.wp[a*3+j]/1000;n[i*4+j]=T.wn[a*3+j]}t[i*2]=T.wt[a*2]/1024;t[i*2+1]=T.wt[a*2+1]/1024;k[i*4]=T.wk[a*3];k[i*4+1]=T.wk[a*3+1];k[i*4+2]=bend(p[i*3+1]);k[i*4+3]=T.wk[a*3+2]}
  for(let i=0;i<ni;i++)ix[i]=T.wi[at.i+i];
  const m=new THREE.Vector3,c=new THREE.Vector3;
  for(let i=0;i<nc;i++){const a=at.c+i,l=T.ll[a],[u0,v0,u1,v1,f]=T.rect[l],z=T.lz[a]/40*fat,F=T.lf,U=T.lu,Sd=T.ls,M=T.lm,b=nv+i*4,a3=a*3;
    for(let j=0;j<4;j++){const x=(j===1||j===2),y=j>1,u=x?u1:u0,v=y?v1:v0,q=b+j,X=(u-f)*z/127,Y=v*z/127;for(let d=0;d<3;d++)p[q*3+d]=F[a3+d]/1000+Sd[a3+d]*X+U[a3+d]*Y;
      // round each spray a little, so it catches light like a clump and not like a board
      m.set(M[a3],M[a3+1],M[a3+2]);c.set(Sd[a3],Sd[a3+1],Sd[a3+2]).multiplyScalar(x?.45:-.45);m.add(c);c.set(U[a3],U[a3+1],U[a3+2]).multiplyScalar(y?.4:-.3);m.add(c).normalize();
      n[q*4]=m.x*127;n[q*4+1]=m.y*127;n[q*4+2]=m.z*127;t[q*2]=u;t[q*2+1]=1-v;k[q*4]=l;k[q*4+1]=T.la[a*2+(y?1:0)];k[q*4+2]=bend(p[q*3+1]);k[q*4+3]=T.lq[a]}
    const o=ni+i*6;ix[o]=b;ix[o+1]=b+1;ix[o+2]=b+2;ix[o+3]=b;ix[o+4]=b+2;ix[o+5]=b+3}
  at.v+=nv;at.i+=ni;at.c+=nc;return plant(p,n,t,k,ix)}
/** trunk radius to bump into, how early it turns yellow (0..9), leaves it sheds, how much sunlight its picture loses to its own shade */
const MORE={plane:{post:.42,gold:3,shed:95},plane2:{post:.4,gold:3,shed:95},lime:{post:.32,gold:2,shed:60,leaf:8},oak:{post:.36,gold:1,shed:32,leaf:11},small:{post:.16,gold:1,shed:20,leaf:11},camellia:{post:.22},pine:{post:.33,fat:1.22},cypress:{post:.32},araucaria:{post:.46},palm:{post:.5},gum:{post:.3,fat:1.45,shed:12,leaf:14},magnolia:{post:.28,shed:14,leaf:14},olive:{post:.25,fat:1.3},bush:{low:1},hydrangea:{low:1},'camellia bush':{low:1}};
let KINDS=[];const K={};['plane','plane2','lime','oak','small','camellia','pine','cypress','araucaria','palm','gum','magnolia','olive','bush','hydrangea','camellia bush'].forEach((n,i)=>K[n]=i);
// ---------------------------------------------------------------- what grows where
const ZONES=[[-310,-78,48,{olive:1}],[-450,-45,170,{plane:.6,plane2:.2,camellia:.08,oak:.12}],[-1250,-270,290,{lime:.36,camellia:.15,oak:.2,plane2:.1,magnolia:.13,araucaria:.03,palm:.03}],[-5030,-260,330,{palm:.5,araucaria:.12,small:.23,oak:.15}],[-1528,-1370,120,{plane:.45,lime:.25,camellia:.15,oak:.15}],[-170,-990,150,{palm:.25,plane:.3,oak:.3,camellia:.15}],[590,-60,130,{lime:.5,plane:.25,camellia:.25}],[500,-1740,120,{plane2:.7,lime:.3}],[-1700,1050,1200,{oak:.45,lime:.2,camellia:.1,small:.2,plane:.05}]];
const STREET=[['plane2',.24],['lime',.27],['oak',.14],['small',.2],['magnolia',.07],['olive',.04],['camellia',.04]];
const pick=(w,r)=>{let s=0;for(const k in w){s+=w[k];if(r<s)return K[k]}return K[Object.keys(w)[0]]};
const FOZ={palm:.2,araucaria:.05,small:.28,olive:.1,plane2:.14,oak:.23};
function species(type,x,z,h,wild){const r=(h&1023)/1024;
  if(type==='palm')return K.palm;if(type==='olive')return K.olive;
  if(type==='self')return r<.5?K.small:r<.8?K.oak:K.gum;
  if(type==='conifer')return wild?(r<.88?K.pine:K.cypress):r<.5?K.pine:r<.84?K.cypress:K.araucaria;
  if(type==='brush')return K.bush;
  if(type==='shrub')return r<.5?K.bush:r<.72?K.hydrangea:K['camellia bush'];
  for(const[a,b,q,w]of ZONES)if(Math.hypot(x-a,z-b)<q)return pick(w,r);
  if(wild)return r<.36?K.gum:r<.84?K.oak:r<.93?K.pine:K.small;
  if(x<-4750&&z>-2800)return pick(FOZ,r);
  let q=(hash2(Math.floor((x+z*.3)/110),Math.floor((z-x*.3)/110))%1000)/1000;if(r>.86)q=(r-.86)/.14;for(const[k,w]of STREET){q-=w;if(q<0)return K[k]}return K.lime}
// ---------------------------------------------------------------- shaders
const FADE=`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const VERT_HEAD=`
attribute vec4 k;attribute vec4 iA;attribute vec4 iB;uniform vec4 uR;uniform vec3 uEye;uniform float uT;varying vec2 vT;varying vec4 vK;varying vec2 vTint;varying vec2 vFade;varying vec3 vNw;
void plant(inout vec3 p,inout vec3 n){float c=cos(iA.w),s=sin(iA.w);vec3 q=p*vec3(iB.x,iB.y,iB.x);q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);n/=max(vec3(iB.x,iB.y,iB.x),.01);n=normalize(vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c));
  float d=distance(uEye,iA.xyz+vec3(0.,3.,0.));vK=vec4(floor(k.x*255.+.5),k.yzw);
  // wind: the whole plant leans in slow gusts, sprays nod, leaves at their tips tremble
  float g=.5+.5*sin(uT*.6+iA.x*.03+iA.z*.021),b=k.z*g;q.xz+=vec2(.8,.6)*b*(sin(uT*1.1+iA.x*.4+iA.z*.3)*.6+.4)*.012*uWind*iB.y;
  float f=k.w*40.;if(vK.x>3.5){float tip=1.-uv.y;q+=vec3(sin(uT*2.1+f+q.y*.6),sin(uT*1.7+f*1.7)*.7,cos(uT*1.9+f*.6+q.x*.5))*.045*tip*(.35+.65*k.z)*(.4+.6*g);}
  p=q+iA.xyz;vT=uv;vTint=vec2(fract(iB.z),floor(iB.z));vNw=n;
  #if PLANT==0
  vFade=vec2(1.-smoothstep(uR.x-.9,uR.x+.9,d),2.);if(vFade.x<=0.)p=iA.xyz;
  #elif PLANT==1
  vFade=vec2(1.-smoothstep(uR.y*.95,uR.y*1.02,d),1.-smoothstep(uR.x-.9,uR.x+.9,d));if(vFade.x<=0.||vFade.y>=1.)p=iA.xyz;
  #elif PLANT==2
  float z=1.-smoothstep(uR.x*.62,uR.x,d);p=mix(iA.xyz,p,z);vFade=vec2(z>0.?2.:0.,2.);
  #else
  vFade=vec2(2.);
  #endif
}`;
const FRAG_HEAD=`
uniform mediump sampler2DArray uB,uL;uniform float uPx;varying vec2 vT;varying vec4 vK;varying vec2 vTint;varying vec2 vFade;varying vec3 vNw;
${FADE}
// far off a leaf is smaller than a pixel: lift the thinned opacity so the crown keeps its cover
vec4 leafy(){float l=floor(vK.x+.5);vec4 c=texture(uB,vec3(vT,l));vec2 e=fwidth(vT)*uPx;c.a*=1.+.07*max(0.,log2(max(max(e.x,e.y),1.)));if(l<3.5)c.a=1.;return c;}
vec3 season(vec3 c,float ph,float gold){float h=fract(ph*7.31),y=smoothstep(0.,.05,gold*.085-h);return mix(c,vec3(dot(c,vec3(.5,.62,.2)))*mix(vec3(2.3,1.62,.32),vec3(1.75,.95,.3),fract(ph*23.7)),y*(.55+.4*fract(ph*13.)));}
`;
const DITHER=`{float q=ign(gl_FragCoord.xy);if(q>=vFade.x||(vFade.y<=1.&&q<vFade.y))discard;}`;
const TINT=`mix(vec3(1.8,2.05,1.7),vec3(2.75,2.6,1.75),vTint.x)`;
const LIGHT=`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS>0
{ // light coming through the leaves: yellower and deeper than what they reflect
  float leaf=LEAF,nl=dot(normal,directLight.direction),back=pow(saturate(dot(normalize(vViewPosition),-directLight.direction)),4.);
  vec3 g=diffuseColor.rgb*vec3(1.5,1.35,.42);reflectedLight.directDiffuse+=directLight.color*g*.318*leaf*(.62*saturate(.5-nl*.75)+1.05*back);}
#endif`,DULL=`#include <lights_fragment_end>
reflectedLight.indirectSpecular*=.22*vAO;reflectedLight.directSpecular*=.5;`;
function plantMaterial(uni,kind,opt={}){const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.72,alphaTest:.42,...A2C,...opt});m.defines={PLANT:kind};m.customProgramCacheKey=()=>'plant'+kind;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;uniform vec3 uSun;'+VERT_HEAD).replace('#include <beginnormal_vertex>','vec3 plantP=position,objectNormal=normal;plant(plantP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=plantP;').replace('#include <shadowmap_vertex>','#ifdef USE_SHADOWMAP\nif(vK.x>3.5)worldPosition.xyz+=uSun*(PLANT==2?.1:.75);\n#endif\n#include <shadowmap_vertex>'); // the shade is cast by coarser leaves: look for it a little towards the sun
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FRAG_HEAD).replace('#include <map_fragment>',`${DITHER}vec4 lf=leafy();float wood=vK.x<3.5?1.:0.,vAO=vK.y;vec3 dpx=dFdx(vViewPosition),dpy=dFdy(vViewPosition),fN=normalize(cross(dpx,dpy));
#if PLANT<2
  if(wood<.5&&vK.x<20.5)lf.a*=smoothstep(.02,.24,abs(dot(fN,normalize(vViewPosition)))); // sprays seen on edge would be bright lines
#endif
  diffuseColor=lf;if(vK.x>22.5&&vK.x<24.5){if(lf.g>=lf.r*.96||vK.x<23.5)diffuseColor.rgb=mix(vec3(dot(lf.rgb,vec3(.4,.5,.1))),lf.rgb,.8)*mix(vec3(1.9,2.8,2.8),vec3(2.8,3.3,2.8),vTint.x);}else if(wood<.5)diffuseColor.rgb=season(lf.rgb*${TINT},vK.w,vTint.y);else diffuseColor.rgb*=.75+.4*vTint.x;diffuseColor.rgb*=mix(.32,1.,vAO);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=wood>.5?.95:(vK.x>9.5&&vK.x<13.5?.40:.62);')
      .replace('#include <normal_fragment_maps>',`{ vec3 n0=normalize((viewMatrix*vec4(vNw,0.)).xyz);vec2 du=dFdx(vT),dv=dFdy(vT);
  #if PLANT<2
  if(wood<.5){ // each leaf keeps its own lean
    vec3 q=texture(uL,vec3(vT,vK.x)).xyz*2.-1.;float dt=du.x*dv.y-du.y*dv.x;vec3 T=normalize((-dpx*dv.y+dpy*dv.x)*sign(dt)+1e-7),B=normalize((-dpy*du.x+dpx*du.y)*sign(dt)+1e-7);normal=normalize(n0+(T*q.x-B*q.y)*vec3(.95));
  }else{ // relief from the photograph of the bark
    float h=dot(lf.rgb,vec3(.4)),hx=dFdx(h),hy=dFdy(h);vec3 R1=cross(dpy,n0),R2=cross(n0,dpx);float D=dot(dpx,R1);normal=normalize(abs(D)*n0-sign(D)*(hx*R1+hy*R2)*-.05*smoothstep(26.,8.,length(vViewPosition)));}
  #else
  normal=n0;
  #endif
}`).replace('#include <lights_fragment_end>',DULL).replace('#include <lights_fragment_begin>',LIGHT.replace('LEAF','(1.-wood)*(.35+.65*vAO)'))};return m}
function plantDepth(uni){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide,alphaTest:.4});m.defines={PLANT:3};m.customProgramCacheKey=()=>'plantd';m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;'+VERT_HEAD).replace('#include <begin_vertex>','vec3 transformed=position,plantN=normal;plant(transformed,plantN);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FRAG_HEAD).replace('#include <map_fragment>','diffuseColor.a=leafy().a;')};return m}
// ---------------------------------------------------------------- pictures of the near trees for the far ones, from eight sides
const VIEWS=8,box=k=>Math.max(k.R*1.04,k.H/2*1.03);
function pictures(G,geos,book,CELL){const{renderer}=G,rows=KINDS.length,W=CELL*VIEWS,big=()=>{const t=new THREE.WebGLRenderTarget(W,CELL*rows,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});t.texture.anisotropy=4;return t},col=big(),nor=big(),row=new THREE.WebGLRenderTarget(W,CELL,{samples:4}),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,200),sc=new THREE.Scene;
  const mat=n=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uB:{value:book.col}},vertexShader:'attribute vec4 k;varying vec2 vT;varying vec4 vK;varying vec3 vN;void main(){vT=uv;vK=vec4(floor(k.x*255.+.5),k.yzw);vN=normalize(mat3(viewMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform mediump sampler2DArray uB;varying vec2 vT;varying vec4 vK;varying vec3 vN;void main(){vec4 c=texture(uB,vec3(vT,floor(vK.x+.5)));if(vK.x>3.5&&c.a*1.12<.42)discard;${n?'gl_FragColor=vec4(normalize(vN)*.5+.5,1.);':'gl_FragColor=vec4(sqrt(c.rgb*mix(.32,1.,vK.y)),1.);'}}`}),ms=[mat(0),mat(1)],old=[renderer.getClearColor(new THREE.Color),renderer.getClearAlpha(),renderer.autoClear,renderer.toneMapping,renderer.getRenderTarget(),renderer.shadowMap.autoUpdate];
  const copy=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:row.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}'}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),copy),qs=new THREE.Scene;quad.frustumCulled=false;qs.add(quad);
  renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0x000000,0);const mesh=new THREE.Mesh(geos[0],ms[0]);mesh.frustumCulled=false;sc.add(mesh);
  [col,nor].forEach((t,pass)=>{t.scissorTest=false;renderer.setRenderTarget(t);renderer.clear();mesh.material=ms[pass];
    KINDS.forEach((k,i)=>{mesh.geometry=geos[i];geos[i].instanceCount=1;const h=box(k);cam.left=-h;cam.right=h;cam.top=h;cam.bottom=-h;cam.updateProjectionMatrix();row.scissorTest=false;renderer.setRenderTarget(row);renderer.clear();row.scissorTest=true;
      for(let v=0;v<VIEWS;v++){const a=v/VIEWS*TAU;cam.position.set(Math.sin(a)*80,k.H/2,Math.cos(a)*80);cam.lookAt(0,k.H/2,0);cam.updateMatrixWorld();row.viewport.set(v*CELL,0,CELL,CELL);row.scissor.copy(row.viewport);renderer.setRenderTarget(row);renderer.render(sc,cam)}
      t.viewport.set(0,i*CELL,W,CELL);t.scissor.copy(t.viewport);t.scissorTest=true;renderer.setRenderTarget(t);renderer.render(qs,cam)})});
  renderer.setRenderTarget(old[4]);renderer.setClearColor(old[0],old[1]);renderer.autoClear=old[2];renderer.toneMapping=old[3];renderer.shadowMap.autoUpdate=old[5];ms.forEach(m=>m.dispose());copy.dispose();quad.geometry.dispose();row.dispose();return{col:col.texture,nor:nor.texture,rows,cell:CELL,rt:[col,nor]}}
function boardMaterial(uni,pic){const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.85,alphaTest:.36,...A2C});Object.assign(uni,{uC:{value:pic.col},uN:{value:pic.nor}});
  const size=KINDS.map(k=>`vec3(${box(k).toFixed(3)},${(k.H/2).toFixed(3)},${k.low?'1.':'0.'})`).join(',');
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 iA;attribute vec4 iB;uniform vec4 uR;uniform vec3 uEye;varying vec4 vT;varying float vMix;varying vec2 vTint;varying vec2 vFade;varying vec3 vX;varying vec3 vY;varying vec3 vZ;const vec3 SZ[${KINDS.length}]=vec3[${KINDS.length}](${size});`).replace('#include <beginnormal_vertex>',`
  int kd=int(iB.w+.01);vec3 sz=SZ[kd];vec3 ctr=iA.xyz+vec3(0.,sz.y*iB.y,0.);float d=distance(uEye,iA.xyz+vec3(0.,3.,0.));vZ=normalize(cameraPosition-ctr);vX=normalize(vec3(vZ.z,0.,-vZ.x)+vec3(1e-5,0.,0.));vec3 cu=cross(vZ,vX);vY=normalize(mix(vec3(0.,1.,0.),cu,smoothstep(.15,.6,abs(vZ.y))));
  // the two pictures taken nearest to where we stand
  float side=fract((atan(vZ.x,vZ.z)-iA.w)/6.2831853+2.)*${VIEWS}.,c0=floor(side),row=float(kd);vMix=smoothstep(.25,.75,side-c0);vec2 e=position.xy,q=e*.496+.5;vT=vec4((mod(c0,${VIEWS}.)+q.x)/${VIEWS}.,(row+q.y)/${pic.rows}.,(mod(c0+1.,${VIEWS}.)+q.x)/${VIEWS}.,0.);vTint=vec2(fract(iB.z),floor(iB.z));
  vFade=vec2(1.-smoothstep(uR.z*.8,uR.z,d),1.-smoothstep(uR.y*.95,uR.y*1.02,d));if(sz.z>.5&&d>uR.w)vFade.x=0.;
  vec3 plantP=ctr+vX*e.x*sz.x*iB.x+vY*e.y*sz.x*iB.y;if(vFade.x<=0.||vFade.y>=1.)plantP=vec3(iA.xyz);vec3 objectNormal=vZ;`).replace('#include <begin_vertex>','vec3 transformed=plantP;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uC,uN;varying vec4 vT;varying float vMix;varying vec2 vTint;varying vec2 vFade;varying vec3 vX;varying vec3 vY;varying vec3 vZ;${FADE}`).replace('#include <map_fragment>',`${DITHER}vec4 lf=mix(texture2D(uC,vT.xy),texture2D(uC,vT.zy),vMix),nf=mix(texture2D(uN,vT.xy),texture2D(uN,vT.zy),vMix);lf.rgb/=max(lf.a,.02);nf.xyz/=max(nf.a,.02);vec2 px=fwidth(vT.xy)*vec2(${pic.cell*VIEWS}.,${pic.cell*pic.rows}.);lf.a*=1.12+.22*max(0.,log2(max(max(px.x,px.y),1.)));float vAO=.6;
  vec3 c2=lf.rgb*lf.rgb;float lv=max(smoothstep(.96,1.08,c2.g/max(c2.r,.001)),step(2.2,c2.r/max(c2.g,.001)));c2*=mix(vec3(.75+.4*vTint.x),${TINT},lv);float gd=vTint.y*.055*lv;diffuseColor.rgb=mix(c2,vec3(dot(c2,vec3(.5,.62,.2)))*vec3(2.1,1.4,.32),gd);diffuseColor.a=min(1.,lf.a);vec3 bn=nf.xyz*2.-1.;`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(vX*bn.x+vY*bn.y+vZ*max(bn.z,.05),0.)).xyz);').replace('#include <lights_fragment_end>',DULL+'reflectedLight.directDiffuse*=.72;').replace('#include <lights_fragment_begin>',LIGHT.replace('LEAF','.75'))};return m}
// ----------------------------------------------------------------
class Crowd{ // one mesh whose rows are refilled as the rider moves
  constructor(G,g,mat,cap,depth){this.cap=cap;this.a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);this.b=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);g.setAttribute('iB',this.b);g.instanceCount=0;this.g=g;const m=this.m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=true;m.visible=false;this.shade=!!depth;
    if(depth){m.castShadow=true;m.customDepthMaterial=depth;m.onBeforeShadow=()=>{g.instanceCount=this.n};m.onAfterShadow=()=>{g.instanceCount=0}} // only its shadow is ever seen
    G.scene.add(m);this.n=0}
  put(D,i){if(this.n>=this.cap)return;const o=this.n++*4,q=i*8;const a=this.a.array,b=this.b.array;a[o]=D[q];a[o+1]=D[q+1];a[o+2]=D[q+2];a[o+3]=D[q+3];b[o]=D[q+4];b[o+1]=D[q+5];b[o+2]=D[q+6];b[o+3]=D[q+7]}
  done(){this.g.instanceCount=this.shade?0:this.n;this.m.visible=this.n>0;if(this.n)for(const q of[this.a,this.b]){q.clearUpdateRanges();q.addUpdateRange(0,this.n*4);q.needsUpdate=true}}
}
const twin=g=>{const h=new THREE.InstancedBufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(g.index);h.userData.keep=true;return h};
export async function init(G){
  const W=G.world,P=W.props,touch=G.touch,[tex,T]=await Promise.all([book(Math.min(touch?2:8,G.renderer.capabilities.getMaxAnisotropy()),touch?384:S),loadPack(A+'trees.json')]);
  KINDS=T.kinds.map(k=>({...k,...MORE[k.n]}));for(const k of['wn','lu','ls','lm'])T[k]=new Int8Array(T[k].buffer,T[k].byteOffset,T[k].length); // kept as uint8 in the pack
  // ---- the list: x y z turn, width height tint kind
  const types=['tree','palm','conifer','shrub'],C=100,cw=Math.ceil(W.w/C),ch=Math.ceil(W.h/C),wild=new Uint8Array(cw*ch),cell=(x,z)=>clamp(Math.floor((z-W.z0)/C),0,ch-1)*cw+clamp(Math.floor((x-W.x0)/C),0,cw-1),px=(a,i)=>a[i]*P.scale+P.x0,pz=(a,i)=>a[i]*P.scale+P.z0;
  for(let i=0;i<P.conifer.length;i+=2){const c=cell(px(P.conifer,i),pz(P.conifer,i+1));if(wild[c]<255)wild[c]++}
  const rows=[];for(const t of types){const a=P[t];if(a)for(let i=0;i<a.length;i+=2)rows.push([cell(px(a,i),pz(a,i+1)),t,px(a,i),pz(a,i+1)])}
  // gardens on roofs (G.roofs, see avenida.js): olive trees that stand on the roof, and two palms of Praça dos Leões seen on photos
  const roofs=G.roofs||[],inside=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const[a,b]=R[i],[d,e]=R[j];if(b>z!==e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c},ground=(x,z)=>{for(const r of roofs)if(inside(r.ring,x,z))return r.y;return W.heightAt(x,z)};
  for(const{ring:R}of roofs){for(const q of rows)if(q[1]==='tree'&&inside(R,q[2],q[3]))q[1]='olive';const r=rng(11),got=[],xs=R.map(p=>p[0]),zs=R.map(p=>p[1]),a=Math.min(...xs),b=Math.min(...zs),w=Math.max(...xs)-a,h=Math.max(...zs)-b;for(let i=0;i<900&&got.length<46;i++){const x=a+r()*w,z=b+r()*h;if(!inside(R,x,z)||![[2.4,0],[-2.4,0],[0,2.4],[0,-2.4]].every(d=>inside(R,x+d[0],z+d[1]))||Math.hypot(x+320.2,z+64.4)<9||got.some(q=>Math.hypot(q[0]-x,q[1]-z)<6.6))continue;got.push([x,z]);rows.push([cell(x,z),'olive',x,z])}}
  for(const[x,z]of[[-377.5,-171.5],[-411.5,-176]])rows.push([cell(x,z),'palm',x,z]);
  // no mapped tree stands in a fountain or a turret built by hand (G.noTrees: x, z, radius)
  for(const[x,z,d]of G.noTrees||[])for(let i=rows.length;i--;)if(Math.hypot(rows[i][2]-x,rows[i][3]-z)<d)rows.splice(i,1);
  // steep ground nobody mapped is overgrown: brambles, bushes and self-sown trees on the Douro's slopes
  {const e=11,r=rng(77);for(let z=W.z0+e;z<W.z0+W.h-e;z+=e)for(let x=W.x0+e;x<W.x0+W.w-e;x+=e){const X=x+(r()-.5)*e,Z=z+(r()-.5)*e,q=r();const y=W.heightAt(X,Z);if(y<4)continue;const a=W.heightAt(X+6,Z)-y,b=W.heightAt(X,Z+6)-y,g=Math.hypot(a,b)/6;if(g<.27||g>1.1||W.nearestStreet(X,Z,11))continue;rows.push([cell(X,Z),q<.28?'self':'brush',X,Z])}}
  rows.sort((a,b)=>a[0]-b[0]);const n=rows.length,D=new Float32Array(n*8);
  const at=new Uint32Array(cw*ch+1);rows.forEach(([c,t,x,z],i)=>{at[c+1]++;const h=hash2(Math.round(x*5),Math.round(z*5)),w=wild[c]>=6,k=species(t,x,z,h,w),r1=(h>>>10&255)/255,r2=(h>>>18&255)/255,o=i*8;let s=lerp(.74,1.12,r1);if(k===K.palm)s=lerp(.8,1.15,r1);if(t==='shrub'||t==='brush')s=lerp(.9,1.9,r1);if(t==='self')s=lerp(.45,.8,r1);if(t==='olive')s*=.62;if(w&&t!=='shrub')s*=.92;
    D[o]=x;D[o+1]=ground(x,z)-.05;D[o+2]=z;D[o+3]=r2*6.283;D[o+4]=s*lerp(.92,1.08,r2);D[o+5]=s*lerp(1.06,.94,r2);D[o+6]=clamp(.15+.6*((h>>>6&63)/63)+.2*r1,0,.99)+Math.floor((KINDS[k].gold||0)*lerp(.2,1.7,((h>>>14&63)/63)**1.6));D[o+7]=k});for(let i=0;i<at.length-1;i++)at[i+1]+=at[i];
  // ---- rings of detail
  const R=new THREE.Vector4(30,90,touch?1800:3300,700),eye=new THREE.Vector3,time={value:0},uni={uB:{value:tex.col},uL:{value:tex.nor},uPx:{value:touch?384:S},uWind:{value:1},uSun:{value:G.sunDir},uR:{value:R},uEye:{value:eye},uT:time},m0=plantMaterial(uni,0),m1=plantMaterial(uni,1),dm=plantDepth(uni);
  const at0={v:0,i:0,c:0},geo=[[],[],[]];for(const k of KINDS)k.l.forEach((n,l)=>geo[l].push(unpack(T,at0,n,k.H,(k.fat||1.14)*(1+l*.05))));for(const k in T)if(k.length===2)T[k]=null;
  const tri=(l,q)=>geo[l][q].index.count/3,pic=pictures(G,geo[0],tex,touch?128:256);
  const shadeA=geo[1].map(g=>new Crowd(G,twin(g),m1,60,dm)),shadeB=geo[2].map(g=>new Crowd(G,g,m1,260,dm)),near=geo[0].map(g=>new Crowd(G,g,m0,60)),mid=geo[1].map(g=>new Crowd(G,g,m1,320));
  const bg=new THREE.InstancedBufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3));bg.setIndex([0,1,2,0,2,3]);const far=new Crowd(G,bg,boardMaterial({...uni},pic),Math.min(n,touch?16000:42000));
  G.green={near:(x,z,r)=>{let h=false;each(x,z,r,i=>{const o=i*8;if(D[o+4]&&Math.hypot(D[o]-x,D[o+2]-z)<r)h=true});return h},kinds:KINDS,data:D,nears:near,mid,far,pic,R,tris:()=>{let a=0,b=0;KINDS.forEach((k,q)=>{a+=near[q].n*tri(0,q)+mid[q].n*tri(1,q);b+=shadeA[q].n*tri(1,q)+shadeB[q].n*tri(2,q)});return{seen:a,shade:b,near:near.reduce((s,q)=>s+q.n,0),mid:mid.reduce((s,q)=>s+q.n,0),far:far.n,R:[R.x,R.y]}}}; // for tests
  // forests are deep: count neighbours to choose how far the modelled trees reach
  const hist=new Uint16Array(64),fw=new THREE.Vector3;let lx=1e9,lz=1e9,ly=1e9,la=9,fx=1e9,fz=1e9,lb=9,first=true,sorted=null;
  const each=(x,z,r,f)=>{const a0=clamp(Math.floor((x-r-W.x0)/C),0,cw-1),a1=clamp(Math.floor((x+r-W.x0)/C),0,cw-1),b0=clamp(Math.floor((z-r-W.z0)/C),0,ch-1),b1=clamp(Math.floor((z+r-W.z0)/C),0,ch-1);for(let b=b0;b<=b1;b++)for(let i=at[b*cw+a0],e=at[b*cw+a1+1];i<e;i++)f(i)};
  const refill=()=>{const c=G.camera,ex=eye.x,ey=eye.y,ez=eye.z;c.getWorldDirection(fw);const fl=Math.hypot(fw.x,fw.z)||1,ux=fw.x/fl,uz=fw.z/fl,flat=Math.abs(fw.y)<.6,M=touch?110:170,half=Math.min(1.5,Math.atan(Math.tan(c.fov*.00873)*c.aspect)+.27),co=Math.cos(half),si=Math.sin(half);
    // in sight: within the picture's angle, or a crown's width beside it
    const seen=(dx,dz)=>!flat||(dx*ux+dz*uz)*si-Math.abs(dx*uz-dz*ux)*co>-7,far3=(o)=>Math.hypot(D[o]-ex,D[o+1]+3-ey,D[o+2]-ez);
    hist.fill(0);each(ex,ez,M,i=>{const o=i*8,d=far3(o);if(d<M&&D[o+4]&&seen(D[o]-ex,D[o+2]-ez))hist[Math.min(63,d/3|0)]+=tri(1,D[o+7])});
    // spend so many triangles: the full trees first, then the middle ones, pictures for all the rest
    let s=0,r0=0,r1=M;const want0=touch?7e3:34e3,want1=touch?34e3:125e3;for(let i=0;i<64;i++){s+=hist[i];if(s<want0)r0=i*3+3;if(s>want1){r1=i*3;break}}r0=clamp(r0,touch?7:14,touch?17:45);r1=clamp(r1,r0+14,touch?62:120);const k=first?1:.35;R.x=lerp(R.x,r0,k);R.y=lerp(R.y,r1,k);first=false;
    for(const l of[near,mid,shadeA,shadeB])for(const q of l)q.n=0;const a=R.x+5,b=R.x-5,e=R.y*1.02+5,sa=touch?0:Math.min(26,R.x),sb=touch?70:118;
    each(ex,ez,Math.max(e,sb),i=>{const o=i*8,d=far3(o),q=D[o+7],dx=D[o]-ex,dz=D[o+2]-ez;if(!D[o+4])return;if(d<sa)shadeA[q].put(D,i);else if(d<sb&&(d<40||dx*ux+dz*uz>-8)&&(!KINDS[q].low||d<45))shadeB[q].put(D,i);if(d>e||!seen(dx,dz))return;if(d<a)near[q].put(D,i);if(d>b)mid[q].put(D,i)});
    for(const l of[near,mid,shadeA,shadeB])for(const q of l)q.done()};
  const refar=()=>{G.camera.getWorldDirection(fw);const fl=Math.hypot(fw.x,fw.z)||1,ux=fw.x/fl,uz=fw.z/fl,flat=Math.abs(fw.y)<.6;const r=R.z+60,ex=eye.x,ez=eye.z;far.n=0;const b=Math.max(0,Math.min(60,R.y*.9-40));each(ex,ez,r,i=>{const o=i*8,dx=D[o]-ex,dz=D[o+2]-ez,d=dx*dx+dz*dz;if(flat&&d>8100&&dx*ux+dz*uz<Math.sqrt(d)*.2)return;if(d<b*b&&Math.abs(D[o+1]-eye.y)<60)return;if(D[o+7]>=K.bush&&d>490000)return;far.put(D,i)});far.done()};
  let dirty=false;
  G.late.push(dt=>{time.value+=dt;const c=G.camera.position;eye.copy(c);G.camera.getWorldDirection(fw);const an=Math.atan2(fw.x,fw.z);let da=Math.abs(an-la);if(da>Math.PI)da=2*Math.PI-da;
    if(dirty||da>.14||Math.hypot(c.x-lx,c.z-lz)>5||Math.abs(c.y-ly)>8){lx=c.x;lz=c.z;ly=c.y;la=an;refill()}
    let db=Math.abs(an-lb);if(db>Math.PI)db=2*Math.PI-db;if(dirty||db>.35||Math.hypot(c.x-fx,c.z-fz)>45){fx=c.x;fz=c.z;lb=an;refar()}dirty=false});
  // ---- trunks to bump into, crowns that keep off the façades, once a square
  const done=new Set;
  G.streams.add({name:'trunks',size:C,radius:300,build(a,b,x,z){const k=a+','+b;if(done.has(k))return null;const c=cell(x+1,z+1);if(x<W.x0||z<W.z0||x>=W.x0+W.w||z>=W.z0+W.h||at[c]===at[c+1])return null;
    return ready(G,x+C/2,z+C/2).then(ok=>{if(!ok||done.has(k))return null;done.add(k);for(let i=at[c];i<at[c+1];i++){const o=i*8,q=KINDS[D[o+7]],X=D[o],Z=D[o+2],y=D[o+1];if(inside(G,X,Z)){D[o+4]=D[o+5]=0;continue}if(!q.post)continue;const r=q.R*D[o+4],g=wallGap(W,X,Z,r+.5);
        if(g<r-.3){const s=clamp((g+.55)/r,.36,1);D[o+4]*=s;D[o+5]*=lerp(s,1,.55)}W.addPost(X,Z,q.post*D[o+4],y-1,y+3)}dirty=true;return null})}});
  // ---- earth squares with granite edging round street trees
  // soft dark foot where a trunk or a shrub meets the ground
  const footing=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  G.streams.add({name:'tree feet',size:C,radius:touch?45:85,build(a,b,x0,z0){if(x0<W.x0||z0<W.z0||x0>=W.x0+W.w||z0>=W.z0+W.h)return null;const c=cell(x0+1,z0+1);if(at[c]===at[c+1])return null;return ready(G,x0+C/2,z0+C/2).then(ok=>{if(!ok)return null;const p=[],col=[],ix=[];
      for(let i=at[c];i<at[c+1];i++){const o=i*8,q=KINDS[D[o+7]],X=D[o],Z=D[o+2];if(!D[o+4])continue;const k=W.maskAt(X,Z),lift=k&&k.road>-2.3&&k.road<-.3&&k.green<-.6?.17:.03,f=q.low?.5*D[o+4]:q.post*D[o+4],m=q.low?.6:.78,b0=p.length/3,rr=q.low?[0,f*1.5,f*2.6]:[0,f*1.5,Math.min(1.9,f*4.2)];
        for(let r=0;r<3;r++)for(let s=0;s<(r?10:1);s++){const t=s/10*TAU,x=X+Math.cos(t)*rr[r],z=Z+Math.sin(t)*rr[r];p.push(x-x0,W.heightAt(x,z)+lift,z-z0);col.push(.03,.025,.015,r===2?0:r?m*.62:m)}
        for(let s=0;s<10;s++){const n=(s+1)%10;ix.push(b0,b0+1+n,b0+1+s,b0+1+s,b0+1+n,b0+11+s,b0+11+s,b0+1+n,b0+11+n)}}
      if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(col),4));g.setIndex(ix);g.computeBoundingSphere();const e=new THREE.Mesh(g,footing);e.position.set(x0,0,z0);return e})}});
  const pit=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  G.streams.add({name:'pits',size:C,radius:110,build(a,b,x0,z0){if(x0<W.x0||z0<W.z0||x0>=W.x0+W.w||z0>=W.z0+W.h)return null;const c=cell(x0+1,z0+1);if(at[c]===at[c+1])return null;return ready(G,x0+C/2,z0+C/2).then(ok=>{if(!ok)return null;const m=new Mesher;
      for(let i=at[c];i<at[c+1];i++){const o=i*8;if(!KINDS[D[o+7]].post||!D[o+4])continue;const X=D[o],Z=D[o+2],k=W.maskAt(X,Z);if(!k||k.green>-.6&&k.paved<.5||G.lawn?.(X,Z)>.6||k.road>-.55||k.sand>0||k.paved<.8&&k.road<-2.6)continue;const s=W.nearestStreet(X,Z,20),yaw=s?Math.atan2(-s.dz,s.dx):0,co=Math.cos(yaw),si=Math.sin(yaw),lift=k.road>-2.3?.155:.02,H=Math.min(.75,-k.road-.1);
        const q=(r,h,col)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>{const xx=X+(u*co+v*si)*r,zz=Z+(-u*si+v*co)*r;return m.v(xx-x0,W.heightAt(xx,zz)+lift+h,zz-z0,0,1,0,0,0,col)}),A=q(H,.012,[.46,.44,.41]),B=q(H-.13,.02,[.42,.4,.37]),E=q(H-.13,.005,[.13,.095,.06]);for(let j=0;j<4;j++){const n=(j+1)%4;m.quad(A[j],A[n],B[n],B[j])}m.quad(...E)}
      const g=m.geometry();if(!g)return null;const e=new THREE.Mesh(g,pit);e.position.set(x0,0,z0);e.receiveShadow=true;return e})}});
  // ---- fallen leaves: thin under the crowns, drifted against the kerbs
  const lm=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,alphaTest:.4,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-6,...A2C});lm.onBeforeCompile=s=>{Object.assign(s.uniforms,{uB:uni.uB});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 lk;varying vec3 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=lk;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform mediump sampler2DArray uB;varying vec3 vL;`).replace('#include <map_fragment>',`diffuseColor=texture(uB,vec3(vL.xy,${L.litter}.));diffuseColor.a*=1.25;diffuseColor.rgb*=vL.z;`).replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')};
  const kerb=new Map;let kd=null;G.kerbs=()=>kd&&kd.p?{K:kd,cells:kerb}:null; // also read by clutter.js: line pieces by 60 m square
  loadPack('world/kerbs.json').then(k=>{for(let r=0;r<k.off.length-1;r++)for(let i=k.off[r];i<k.off[r+1]-1;i++){if(k.w[i]<15)continue;const x=k.p[i*2]*k.scale+k.x0,z=k.p[i*2+1]*k.scale+k.z0,c=Math.floor(x/60)*8192+Math.floor(z/60);let l=kerb.get(c);if(!l)kerb.set(c,l=[]);l.push(i)}kd=k},()=>{kd={}});
  const LQ=20;G.streams.add({name:'fallen leaves',size:LQ,radius:touch?18:38,build(a,b,x0,z0){let any=false;each(x0+LQ/2,z0+LQ/2,LQ/2+9,i=>{if(KINDS[D[i*8+7]].shed&&D[i*8+4])any=true});if(!any)return null;
    return ready(G,x0+LQ/2,z0+LQ/2).then(async ok=>{if(!ok)return null;for(let i=0;i<60&&!kd;i++)await new Promise(r=>setTimeout(r,60));const r=rng(hash2(a,b)^0x51ed),near=[],K0=kd||{},seg=[],p=[],nn=[],lk=[],ix=[];
      each(x0+LQ/2,z0+LQ/2,LQ*.75+9,i=>{const o=i*8,q=KINDS[D[o+7]];if(q.shed&&D[o+4])near.push([D[o],D[o+2],q.R*D[o+4],q.shed,q.leaf||0])});
      const c0=Math.floor((x0-40)/60),c1=Math.floor((x0+LQ+40)/60),e0=Math.floor((z0-40)/60),e1=Math.floor((z0+LQ+40)/60);if(K0.p)for(let u=c0;u<=c1;u++)for(let v=e0;v<=e1;v++)for(const i of kerb.get(u*8192+v)||[]){const f=j=>K0.p[j]*K0.scale,ax=f(i*2)+K0.x0,az=f(i*2+1)+K0.z0,bx=f(i*2+2)+K0.x0,bz=f(i*2+3)+K0.z0,l=Math.hypot(bx-ax,bz-az);if(l<.05||Math.max(ax,bx)<x0-6||Math.min(ax,bx)>x0+LQ+6||Math.max(az,bz)<z0-6||Math.min(az,bz)>z0+LQ+6)continue;seg.push([ax,az,(bx-ax)/l,(bz-az)/l,l,K0.w[i]/20])}
      // how high the pavement stands at a spot
      const lift=(x,z)=>{let bd=9,h=0;for(const[ax,az,dx,dz,l,w]of seg){const t=clamp((x-ax)*dx+(z-az)*dz,0,l),ex=x-ax-dx*t,ez=z-az-dz*t,d=Math.hypot(ex,ez);if(d<bd){bd=d;const s=ex*dz-ez*dx;h=s>0&&s<w?(s<.2?.14:.152):0}}return h};
      const put=(x,z,h,sort,tilt)=>{if(x<x0||x>=x0+LQ||z<z0||z>=z0+LQ||p.length>9600)return;const s=lerp(.055,.115,r())*(sort<8?1.25:.85),t=r()*TAU,c=Math.cos(t)*s,q=Math.sin(t)*s,y=W.heightAt(x,z)+h+.006,g=W.heightAt(x+.5,z)-W.heightAt(x-.5,z),gz=W.heightAt(x,z+.5)-W.heightAt(x,z-.5),b0=p.length/3,u=(sort%4)/4,v=(sort>>2)/4,l=lerp(.55,1.15,r()),k1=r()*tilt,k2=r()*tilt;
        [[-1,-1,k1],[1,-1,.004],[1,1,k2],[-1,1,.004]].forEach(([i,j,up])=>{const X=i*c-j*q,Z=i*q+j*c;p.push(x+X-x0,y+up+g*X+gz*Z,z+Z-z0);lk.push(u+(i+1)/8+(i<0?.006:-.006),v+(j+1)/8+(j<0?.006:-.006),l)});const N=new THREE.Vector3((r()-.5)*.7,1,(r()-.5)*.7).normalize();for(let j=0;j<4;j++)nn.push(N.x,N.y,N.z);ix.push(b0,b0+2,b0+1,b0,b0+3,b0+2)};
      const pickLeaf=L0=>L0+(r()*(L0===8?3:L0===11?3:L0===14?2:8)|0),dens=touch?.45:1;
      for(const[X,Z,R0,n,L0]of near)for(let i=n*dens;i>0;i--){const t=r()*TAU,d=R0*1.35*Math.pow(r(),.62),x=X+Math.cos(t)*d,z=Z+Math.sin(t)*d;if(x<x0||x>=x0+LQ||z<z0||z>=z0+LQ)continue;const k=W.maskAt(x,z);if(k&&k.road>1.2&&r()<.8||inside(G,x,z))continue;const h=lift(x,z);put(x,z,h||(k&&k.road<-.3?.034:.006),pickLeaf(L0),.03)}
      for(const[ax,az,dx,dz,l]of seg)for(let t=0;t<l;t+=.09){const x=ax+dx*t,z=az+dz*t;let w=0,L0=0;for(const[X,Z,R0,n,q]of near){const d=Math.hypot(X-x,Z-z)/(R0*1.7+3);if(d<1){const v=(1-d)*n/95;if(v>w){w=v;L0=q}}}if(!w)continue;const lump=(hash2(Math.floor(x*.9),Math.floor(z*.9))%100)/100;if(r()>w*dens*(lump>.6?2.4:.35))continue;const off=-.05-.30*r()*r();put(x+dz*off,z-dx*off,.004,pickLeaf(L0),.045)}
      if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nn),3));g.setAttribute('lk',new THREE.BufferAttribute(new Float32Array(lk),3));g.setIndex(ix);g.computeBoundingSphere();const e=new THREE.Mesh(g,lm);e.position.set(x0,0,z0);e.receiveShadow=true;return e})}});
}
