// Textures and the two big city materials: houses and ground.
import * as THREE from 'three';
import {WIN,WINM} from './style.js';
const winGLSL=(()=>{const f=t=>t.slice(0,3).map((w,i)=>`wk<${i}.5?vec3(${w.map(v=>v.toFixed(3))}):`).join('')+`vec3(${t[3].map(v=>v.toFixed(3))})`;return`modern?(${f(WINM)}):(${f(WIN)})`})();
import {sunMap,FARSUN} from './air.js';
import {mirror,MIRROR} from './post.js';
export async function layers(url,n,srgb,aniso){
  const b=await createImageBitmap(await (await fetch(url)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),w=b.width,h=b.height/n;
  const c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(w*h*4*n);
  for(let i=0;i<n;i++){x.drawImage(b,0,-i*h);data.set(x.getImageData(0,0,w,h).data,i*w*h*4)} b.close();
  const t=new THREE.DataArrayTexture(data,w,h,n);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};return t}
/** Cracks (red), stains (green), rain streaks (blue): one repeating picture for walls and streets. */
export const wear={value:null};
export const NOISE=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
/** Walls and roofs of every ordinary house. See workers/buildings.js for the attributes. */
export function buildingMaterial(wallC,wallN){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.9});
  const uni={wC:{value:wallC},wN:{value:wallN},wear,...sunMap};m.userData.uni=uni;m.defines={...m.defines,FARSUN:1};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 bn;attribute vec4 bc;attribute vec4 buv;attribute vec4 ba;varying vec4 vC;varying vec4 vUvw;varying vec4 vA_;varying float vPart;varying vec3 vW;varying vec3 vWN;`)
    .replace('#include <beginnormal_vertex>',`vec3 objectNormal=normalize(bn.xyz);vWN=objectNormal;vPart=bn.w;vC=bc;vUvw=buv*.02;vUvw.y-=4.;vA_=ba;`)
    .replace('#include <begin_vertex>',`vec3 transformed=position*vec3(.05,.02,.05);vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray wC,wN;uniform sampler2D wear;varying vec4 vC;varying vec4 vUvw;varying vec4 vA_;varying float vPart;varying vec3 vW;varying vec3 vWN;
${NOISE}${FARSUN}
float bx(vec2 p,vec2 b,vec2 fw){vec2 d=b-abs(p);d=clamp(d/fw+.5,0.,1.);return d.x*d.y;}
vec3 gN;float gR;float gAO=1.;vec3 gLit=vec3(0.);`)
    .replace('#include <map_fragment>',`
{ int part=int(vPart+.5);vec3 N=normalize(vWN);vec3 T=normalize(vec3(N.z,0.,-N.x)+vec3(1e-5,0.,0.));if(abs(N.y)>.97)T=vec3(1,0,0);vec3 Bv=cross(N,T);T=-T;if(Bv.y<0.)Bv=-Bv;
  vec4 vA=floor(vA_+.5);float lay=floor(vC.a*255.+.5);vec2 q=vec2(dot(vW,T),dot(vW,Bv));float tile=lay==2.?2.6:lay==9.?2.2:lay>=3.?1.12:lay==1.?3.6:4.;
  if(part==4){lay=0.;q=vW.xz;}
  vec2 tuv=q/tile;vec3 tint=vC.rgb*vC.rgb;vec3 c=texture(wC,vec3(tuv,lay)).rgb;vec3 nr=texture(wN,vec3(tuv,lay)).rgb;
  float big=vnoise(q*.35+vA.z)*.6+vnoise(q*1.7)*.4;
  if(lay==0.||lay==9.)c*=1.6;c*=tint;gR=nr.z;vec3 nn=vec3(nr.xy*2.-1.,1.);if(lay>=3.)nn.xy*=.6;
  if(lay==2.){c*=.75+.5*big;}else{c*=.86+.22*big;}
  float seed=vA.z/255.;
  vec3 wr=texture2D(wear,q/vec2(9.,13.)+seed*7.).rgb,wr2=texture2D(wear,q/vec2(3.7,5.3)-seed*5.).rgb;
  if(part==3){c*=1.-.35*wr.g;c=mix(c,vec3(.11,.105,.075)*(.6+big),smoothstep(.45,.95,big*.55+wr2.g*.7)*.55);gAO=1.;}
  if(part<=2){ float u=vUvw.x,v=vUvw.y,L=vUvw.z,H=vUvw.w,n=vA.x,fl=max(1.,vA.y);float bits=vA.w;bool church=bits>=128.;bits=mod(bits,128.);bool modern=bits>=64.;bits=mod(bits,64.);bool shed=bits>=32.;float acc=mod(bits,32.);float wk=floor(acc/8.);acc=mod(acc,8.);bool thin=!modern&&wk>.5&&!church&&!shed;
    vec2 fw=max(vec2(fwidth(u),fwidth(v)),1e-4);
    // rain and dust from the ground up, and under the eaves
    c*=mix(.72,1.,smoothstep(-.2,1.6,v+big*.6));c*=mix(1.,.86,smoothstep(H-1.4,H,v)*big);
    bool plas=lay==0.;float low=1.-smoothstep(.3,2.6+big*2.,v),topd=smoothstep(H*.35,H,v);float str=(wr2.b*(.1+.45*topd*topd)+wr.b*.14)*smoothstep(.35,.7,vnoise(vec2(u*.45+seed*30.,v*.12)));c*=1.-(plas?.5:.28)*str;c=mix(c,c*vec3(.74,.76,.66),low*(.35+.5*wr.g));
    if(plas&&!modern){float peel=smoothstep(.80,.84,vnoise(q*.55+seed*40.)*.62+vnoise(q*2.6)*.24+low*.2+wr2.r*.1);vec3 under=texture(wC,vec3(vec2(u,v)/3.,1.)).rgb*vec3(1.02,.97,.88);c=mix(c,under,peel);gR=mix(gR,.95,peel);}
    if(plas)c*=1.-.45*wr.r*smoothstep(.0,.4,big);
    gAO=mix(.58,1.,smoothstep(0.,min(H,14.),v))*mix(.72,1.,smoothstep(0.,.7,v))*mix(.75,1.,smoothstep(0.,.5,H-v));
    vec3 stone=texture(wC,vec3(vec2(u,v)/3.6,1.)).rgb*vec3(1.1,1.07,1.);
    float edge=part==0&&!modern&&!thin?1.-smoothstep(.0,fw.x,min(u,L-u)-.24):0.; // granite quoins
    float cor=part==0&&!modern&&!thin?smoothstep(-fw.y,fw.y,v-(H-.34)):0.;float plinth=(part<2&&!modern)?1.-smoothstep(-fw.y,fw.y,v-.55):0.;
    float st=max(max(edge,cor),plinth);if(thin&&wk<1.5&&part==0)stone=(acc<1.5?vec3(.42,.41,.38):acc<2.5?vec3(.10,.18,.38):acc<3.5?vec3(.55,.33,.10):acc<5.5?vec3(.30,.30,.29):acc<6.5?vec3(.12,.24,.20):vec3(.38,.12,.09))*(.8+.3*big);c=mix(c,stone,st);gR=mix(gR,.85,st);
    if(part<2&&n>0.&&v<H-.3&&!(church&&part==1)){
      float cw=L/n,fh=H/fl;float i=floor(u/cw),j=clamp(floor(v/fh),0.,fl-1.);vec2 p=vec2(u-(i+.5)*cw,v-j*fh);
      vec3 wd=${winGLSL};float w=min(wd.x,cw*.68),h=min(wd.y,fh*.7),sill=fh*wd.z;float rnd=h21(vec2(i*7.+seed*91.,j*3.+seed*17.));
      bool ground=j<.5;if(ground&&part==0){sill=.05;h=min(fh-.45,2.7);w=min(w*1.18,cw*.72);}
      if(shed){w=min(1.4,cw*.5);h=ground&&part==0?2.4:.8;if(!ground||part==1)sill=fh*.62;if(rnd<.5)h=0.;}
      if(church){h=min(2.6,fh*.7);w=.8;if(mod(i,2.)>.5)h=0.;}
      vec2 o=p-vec2(0.,sill+h*.5);
      if(h>.1){ float fr=modern?.05:thin?.11:.2;float outer=bx(o,vec2(w*.5+fr,h*.5+fr),fw),inner=bx(o,vec2(w,h)*.5,fw);
        vec3 frame=modern?vec3(.75):thin?vec3(.70,.68,.62):stone*1.12;c=mix(c,frame,outer);gR=mix(gR,.8,outer);nn.xy*=1.-outer*.6;
        // leaves and glazing bars
        vec2 g=vec2(w,h)*.5-abs(o);float bar=1.-min(1.,bx(vec2(abs(o.x)-w*.25,o.y),vec2(w*.25-.06,h*.5-.07),fw));
        if(!modern){float k=(o.y+h*.5)/h*3.;bar=max(bar,(1.-smoothstep(.0,fw.y*3./h+.001,abs(fract(k+.5)-.5)-.02))*.9);}
        vec3 ac=acc<.5?vec3(.04,.09,.05):acc<1.5?vec3(.2,.02,.02):acc<2.5?vec3(.02,.04,.1):acc<3.5?vec3(.1,.05,.02):acc<4.5?vec3(.75):acc<5.5?vec3(.05):acc<6.5?vec3(.02,.12,.11):vec3(.3,.02,.03);
        vec3 paint=ground&&part==0?ac:(modern?vec3(.12):vec3(.78,.77,.73));
        vec3 glass=mix(vec3(.018,.024,.03),vec3(.42,.4,.36)*(.5+.5*rnd),step(.55,rnd)*smoothstep(-h*.5,h*.1,o.y+rnd*h*.4)*.75);
        if(rnd>.86&&!ground)glass=vec3(.5,.49,.45)*(.85+.15*step(.5,fract(o.y*12.))); // blind down
        bool solid=ground&&part==0&&rnd<.62;vec3 leaf=solid?ac*(.8+.4*bx(vec2(abs(o.x)-w*.25,abs(o.y)-h*.24),vec2(w*.16,h*.16),fw)):glass;
        vec3 win=solid?leaf:mix(leaf,paint,bar);if(uNight>.5&&!solid){float on=h21(vec2(i*3.+seed*57.,j*5.+seed*29.)+.5);gLit=mix(vec3(1.,.62,.28),vec3(1.,.84,.6),h21(vec2(i,j)+seed*9.))*step(.62,on)*(.35+.9*fract(on*37.))*inner*(1.-bar)*(.65+.35*smoothstep(-h*.5,h*.4,o.y))*smoothstep(45.,110.,length(vViewPosition));}
        float shade=mix(.45,1.,smoothstep(0.,.28,h*.5-o.y))*mix(.7,1.,smoothstep(0.,.12,w*.5-abs(o.x)));
        c=mix(c,win*shade,inner);gR=mix(gR,solid?.55:mix(.07,.5,bar),inner);nn.xy*=1.-inner;}
    }
  }
  if(lay>=3.){vec2 gt=floor(q/.14);gR*=.7+.5*h21(gt);nn.xy+=(vec2(h21(gt+3.),h21(gt+7.))-.5)*.05;}
  gSunV=farSun(vW.xz+N.xz*2.5,part==3||part==4?vUvw.w+2.:vUvw.y);
  float far=smoothstep(60.,400.,length(vViewPosition));nn.xy*=1.-far;
  diffuseColor.rgb=c;gN=normalize(T*nn.x+Bv*nn.y+N*nn.z);if(!gl_FrontFacing)gN=-gN; }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR*(1.-.3*uWet*step(uNight,.5)),.05,1.);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gLit;')
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO;')
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);if(!gl_FrontFacing)normal=normal;');
  };
  return m}
export function buildingDepth(){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position*vec3(.05,.02,.05);')};return d}
/** Ground: photographs laid by a map of distances to street edges. */
export function groundMaterial(shared,opt={}){
  const m=new THREE.MeshStandardMaterial({roughness:1,polygonOffset:!!opt.strip,polygonOffsetFactor:opt.strip?-1:0,polygonOffsetUnits:opt.strip?-1:0});
  const uni={gC:shared.gC,gN_:shared.gN,mask:{value:shared.over},mRect:{value:shared.overRect},shade:{value:shared.noShade},sRect:{value:new THREE.Vector4(0,0,1,1)},wear,...sunMap,...mirror};m.defines={...m.defines,FARSUN:1};m.userData.uni=uni;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;'+(opt.strip?'attribute float kerb;varying float vK;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(normal);'+(opt.strip?'vK=kerb;':''));
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray gC,gN_;uniform sampler2D mask;uniform vec4 mRect;uniform sampler2D shade;uniform vec4 sRect;uniform sampler2D wear;float gAO=1.;varying vec3 vW;varying vec3 vWN;${opt.strip?'varying float vK;':''}
${NOISE}
${FARSUN}${MIRROR}
vec3 gNn;float gR;float gWet=0.;
void lay(float l,float size,float w,inout vec3 c,inout vec3 n){if(w<=.002)return;vec2 q=vW.xz/size;vec3 a=texture(gC,vec3(q,l)).rgb,b=texture(gN_,vec3(q,l)).rgb;c=mix(c,a,w);n=mix(n,b,w);}
vec3 sd(vec2 uv,float h){return (texture2D(mask,vec2(uv.x,h>0.?uv.y*.5:uv.y*.5+.5)).rgb*255.-128.)*6./127.;}`)
    .replace('#include <map_fragment>',`{ vec2 uv=(vW.xz-mRect.xy)/mRect.zw;uv=clamp(uv,.0005,.9995);
  vec3 A=sd(uv,1.),B=sd(uv,0.);float px=max(length(fwidth(vW.xz)),.04);
  float wob=(vnoise(vW.xz*1.3)-.5)*.5;
  #define AA(d) smoothstep(-px,px,(d))
  float road=AA(A.x),paved=AA(A.y),green=smoothstep(-.35,.35,A.z+wob),cob=AA(B.x),bike=AA(B.y),sand=smoothstep(-1.,1.,B.z+wob);
  float big=vnoise(vW.xz*.07)*.5+vnoise(vW.xz*.43)*.5;
  vec3 c=vec3(0),n=vec3(.5,.5,.9);
  ${opt.strip?`lay(2.,2.4,1.,c,n);c*=vec3(.86,.85,.84);float k=step(vK,.5);c=mix(c,texture(gC,vec3(vW.xz/2.,2.)).rgb*vec3(.86,.85,.83),k);c*=.8+.4*big;`:`
  float away=1.-smoothstep(-5.6,-4.4,max(A.x,A.y)),steep=smoothstep(.05,.13,1.-clamp(vWN.y,0.,1.))*(1.-smoothstep(-3.2,-1.6,A.x));{float wild=max(steep,away*smoothstep(.42,.62,vnoise(vW.xz*.11+9.)*.7+vnoise(vW.xz*.7)*.3))*(1.-road)*(1.-paved)*(1.-sand);lay(5.,3.5,1.,c,n);c*=vec3(.80,.74,.64);green=max(green,wild*.9);}lay(4.,4.,sand,c,n);lay(3.,3.,green,c,n);if(green>.01)c*=mix(1.,.65+.8*vnoise(vW.xz*.12),green);
  float nearRoad=max(smoothstep(-3.6,-3.2,A.x),smoothstep(-2.6,-2.4,A.y))*(1.-green)*(1.-steep*step(A.y,.4));{float pv=max(paved,nearRoad);lay(2.,2.4,pv,c,n);c*=mix(1.,.82,pv);}
  lay(0.,5.,road*(1.-cob),c,n);lay(1.,1.75,max(road*cob,0.),c,n);
  float patchy=step(.63,vnoise(vW.xz*.09+31.))*road*(1.-cob);c*=1.-.16*patchy;
  c=mix(c,c*vec3(1.25,.62,.5),bike*.8);
  c*=.78+.44*big;
  float gut=road*(1.-smoothstep(.0,.55,A.x));c*=1.-.28*gut;`}
  vec2 sh=texture2D(shade,(vW.xz-sRect.xy)/sRect.zw).rg;float wall=sh.g*5.;gAO=mix(.46,1.,smoothstep(.12,.98,sh.r))*mix(.5,1.,smoothstep(.1,1.6,wall));c*=mix(.72,1.,smoothstep(.0,.9,wall+vnoise(vW.xz*2.2)*.5-.2));
  vec3 w1=texture2D(wear,vW.xz/17.).rgb,w2=texture2D(wear,vW.zx/7.3+.37).rgb;
  ${opt.strip?`float hard=1.;c*=1.-.30*w2.g-.22*w1.g;c*=1.-.35*w2.r;float gum=step(.93,h21(floor(vW.xz*5.)))*(1.-smoothstep(.05,.11,length(fract(vW.xz*5.)-.5)));c*=1.-.35*gum;`:`float tar=road*(1.-cob);c*=1.-(tar*.62+paved*.3)*max(w1.r,w2.r*.7);c*=1.-(road*.38+paved*.3)*max(w1.g,w2.g*.6);float lane=smoothstep(.9,1.5,A.x)*(1.-smoothstep(2.2,3.2,A.x));c*=1.+tar*.1*lane;`}
  float slope=1.-clamp(vWN.y,0.,1.);${opt.strip?'':`float rock=smoothstep(.22,.42,slope)*(1.-road);if(rock>.01){vec2 rq=vec2(abs(vWN.x)>abs(vWN.z)?vW.z:vW.x,vW.y)/3.;c=mix(c,texture(gC,vec3(rq,5.)).rgb*vec3(1.15,1.1,1.02)*(.7+.5*vnoise(rq*.8)),rock*(1.-green*.7));float ms=rock*max(paved,nearRoad)*(1.-green);if(ms>.01){vec2 bk=vec2(rq.x*3./.95,rq.y*3./.42);bk.x+=.5*mod(floor(bk.y),2.)+.2*h21(vec2(floor(bk.y),3.));vec2 fb=fract(bk),pb=fwidth(bk)+.02;float jt=smoothstep(0.,.05+pb.y,min(fb.y,1.-fb.y))*smoothstep(0.,.025+pb.x,min(fb.x,1.-fb.x));c=mix(c,texture(gC,vec3(rq*1.25,2.)).rgb*vec3(.92,.87,.78)*(.8+.3*h21(floor(bk)))*mix(1.,.5+.5*jt,smoothstep(1.2,.4,max(pb.x,pb.y))),ms);}gAO=mix(gAO,max(gAO,.8),rock);}`}
  gSunV=farSun(vW.xz,0.);
  // it rained at noon: puddles where the ground is level, damp around them. Water runs off any slope: puddles thin out from 1 % and are gone at 2.5 %.
  // While it rains (uWet 1) a slope is wet through, but nothing stands on it.
  float dw=length(vViewPosition),wetK=${opt.strip?'.55*step(.5,1.-vK)':'max(road,paved*.62)*(1.-green)*(1.-sand)'},tilt=length(vWN.xz),level=1.-smoothstep(.010,.025,tilt),film=max(level,smoothstep(.5,1.,uWet)*(1.-smoothstep(.25,.4,tilt))),wn=vnoise(vW.xz*.21+3.)*.62+vnoise(vW.xz*.93)*.25+vnoise(vW.xz*3.1)*.13${opt.strip?'':'+.10*road*(1.-smoothstep(.2,1.5,A.x))'}+.05*(1.-n.z);
  float pud=smoothstep(.665-.13*uWet,.70-.10*uWet,wn)*wetK*level,damp=smoothstep(.50-.62*uWet,.68-.50*uWet,wn)*wetK*film;c*=1.-.42*damp-.12*pud;gWet=max(pud,damp*.16);
  vec3 N=normalize(vWN);float far=1.-smoothstep(25.,160.,dw);vec2 t=(n.xy*2.-1.)*far*(1.-pud*.96);
  gNn=normalize(N+vec3(t.x,0.,-t.y));gR=mix(mix(mix(.92,n.z,far),.42,damp),.07,pud);diffuseColor.rgb=c;}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.06,1.);').replace('#include <opaque_fragment>',`if(gWet>.02&&length(vViewPosition)<90.){vec3 I=normalize(vW-cameraPosition),Nn=normalize(mix(vec3(0,1,0),gNn,.6)+vec3(0.,1e-3,0.));float Fr=.03+.97*pow(1.-clamp(-dot(I,Nn),0.,1.),5.);vec3 Rr=reflect(I,Nn);Rr.y=abs(Rr.y)+.01;vec4 h=ssr(vW,normalize(Rr),h21(gl_FragCoord.xy));outgoingLight=mix(outgoingLight,h.rgb,h.a*gWet*min(1.,Fr*1.25));}\n#include <opaque_fragment>`).replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gNn,0.)).xyz);');};
  m.customProgramCacheKey=()=>'ground'+(opt.strip?1:0);
  return m}
/** Age a material: rain streaks, dirt at the foot of things, uneven tone; with stone set, the grain of a photographed granite too. */
export function weather(m,{stone=null,k=1}={}){
  const old=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);Object.assign(s.uniforms,sunMap);s.uniforms.wearT=wear;if(stone)s.uniforms.wStone={value:stone};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 agW;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 a=vec4(transformed,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\nagW=(modelMatrix*a).xyz;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 agW;uniform sampler2D wearT;${stone?'uniform mediump sampler2DArray wStone;':''}
float agH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float agN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(agH(i),agH(i+vec2(1,0)),f.x),mix(agH(i+vec2(0,1)),agH(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <lights_physical_fragment>',`{vec3 n=normalize(cross(dFdx(agW),dFdy(agW)));float up=smoothstep(.5,.8,abs(n.y));vec2 q=mix(vec2(agW.x*abs(n.z)+agW.z*abs(n.x)*sign(n.x*n.z+1e-4),agW.y),agW.xz,step(.7,abs(n.y)));
  vec3 a=texture2D(wearT,q/vec2(8.,12.)).rgb,b=texture2D(wearT,q/vec2(3.1,4.7)+.4).rgb;float g=agN(q*.4)*.6+agN(q*1.9)*.4;
  ${stone?'vec3 st=texture(wStone,vec3(q/2.6,1.)).rgb;diffuseColor.rgb*=mix(vec3(1.),st*2.5,.8);':''}
  diffuseColor.rgb*=1.-${k.toFixed(2)}*((1.-up)*(.1*a.b+.09*b.b*smoothstep(.4,.7,g))+.22*b.g+.12*a.g+.16*(1.-g));}
#include <lights_physical_fragment>`)};
  m.customProgramCacheKey=()=>key+'aged'+(stone?1:0)+k;return m}
