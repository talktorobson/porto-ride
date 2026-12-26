// The rider's own bike, as seen from the saddle: bars, gloved hands, basket, wheels, legs, and the shadow of it all.
import * as THREE from 'three';
import {mergeGeometries} from '../../lib/BufferGeometryUtils.js';
import {clamp,lerp,smooth,rng,loadPack} from '../lib.js';
import {STREET} from './vehicles.js';
import {BIKES,kindOf} from './bikes.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,UP=V(0,1,0);
const EYE_BAR=1.17,HEAD=V(0,1.0,-.51),BB=V(0,.31,0);
// colour, roughness, metalness, what it is: 1 paint under clear coat, 2 brushed aluminium, 3 rubber, 4 basket, 5 polished brass, 6 leather, 7 cable, 8 black plastic, 9 petals and leaves
const PAINT=[0x15406f,.42,.2,1],CREAM=[0xdccfb0,.4,0,1],ALU=[0xb9bcbf,.27,1,2],STEEL=[0x85888c,.33,1,2],BLACK=[0x141517,.52,0,8],RUBBER=[0x161514,.84,0,3],TYRE=[0x24221f,.92,0,3],WALL=[0xa98c62,.85,0,3],BRASS=[0xc98f34,.16,1,5],SADDLE=[0x5a2e15,.46,0,6],CABLE=[0x0d0e0f,.38,0,7];

export async function init(G){
  const api={},stored=()=>{try{return JSON.parse(localStorage.getItem('porto.bike'))}catch{return''}};   // what the picker in ui.js keeps
  const root=new THREE.Group,steer=new THREE.Group;root.name='bike';root.visible=false;G.scene.add(root);
  // ---- materials. Shadows are looked up a little nearer the sun, so houses and trees shade the bike but the coarse shadow of the bike itself does not.
  // How the parts shade each other is baked (pipeline/bike_ao.mjs): aS holds the middle of the open sky seen from each corner and how much of it there is
  const uSun={value:G.sunDir},uBar={value:V(0,1,0)},uJolt={value:new THREE.Vector4},uHarm={value:new THREE.Vector3},NOISE=`
float speck(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cloudy(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const FINISH={parts:`{vec3 P=vO;float k=floor(vRm.z*10.+.5),px=fwidth(P.x)+fwidth(P.y)+fwidth(P.z),fine=1.-smoothstep(.0012,.005,px),n1=cloudy(P*34.),n2=cloudy(P*170.),up=dot(normal,upV);roughnessFactor=vRm.x;metalnessFactor=vRm.y;
if(k==2.){float b=cloudy(P*vec3(60.,900.,900.))-.5;normal=normalize(normal+b*.05*fine*upV);roughnessFactor+=n1*n1*n1*.16+b*.08*fine;diffuseColor.rgb*=.93+.06*n1+.05*b;float sc=smoothstep(.90,.95,cloudy(P.yzx*vec3(900.,60.,420.)))*fine;roughnessFactor+=sc*.2;diffuseColor.rgb*=1.-sc*.16;}
else if(k==1.){coat=1.;float chip=smoothstep(.80,.83,cloudy(P*260.)*.55+cloudy(P*21.+7.)*.45)*fine;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.18),chip);coat-=chip;float hs=smoothstep(.80-.24*uHarm.y,.84-.24*uHarm.y,cloudy(P*vec3(70.,330.,70.))*.6+cloudy(P*23.+4.)*.4)*step(.01,uHarm.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.40),hs*.8);coat-=hs*.8;roughnessFactor+=hs*.3;float sc=smoothstep(.86,.92,cloudy(P.zxy*vec3(700.,45.,500.)))*fine;diffuseColor.rgb+=sc*.05;coat-=n1*.25;}
else if(k==5.){roughnessFactor+=n1*n1*.22+smoothstep(.55,.9,n2)*.12;diffuseColor.rgb*=mix(vec3(.62,.50,.42),vec3(1.),smoothstep(.15,.5,n1));}
else if(k==3.){diffuseColor.rgb*=.65+.8*n2;roughnessFactor-=.2*smoothstep(.5,.8,n1);}
else if(k==4.){float f=cloudy(P*vec3(260.,900.,260.));diffuseColor.rgb*=(.62+.55*f)*(.75+.45*n1);roughnessFactor=.5+.3*f;}
else if(k==6.){diffuseColor.rgb*=.7+.5*n2*n1+.2*n1;coat=.25;roughnessFactor+=.2*n1;}
else if(k==9.){diffuseColor.rgb*=.86+.24*n1;fuzz=.4;}
else if(k==8.){roughnessFactor+=.16*n1;normal=normalize(normal+(n2-.5)*.05*fine*upV);}
float dust=smoothstep(.25,1.,up)*(.2+.8*n1)*(k==9.?.03:k==4.||k==5.?.12:k==2.?.10:k==8.||k==7.?.09:k==3.?.14:.24);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.28,.22),dust);roughnessFactor=mix(roughnessFactor,.95,dust);metalnessFactor*=1.-dust;coat*=1.-dust*1.4;}`,
    cloth:'fuzz=uFuzz;diffuseColor.rgb+=uPin.x*(1.-smoothstep(.02,.05,abs(fract(vMapUv.x*uPin.y)-.5)));',glove:'{float l=dot(diffuseColor.rgb,vec3(.4,.5,.1));roughnessFactor=mix(.74,.42,smoothstep(.02,.16,l))+.22*(cloudy(vO*300.)-.5);fuzz=.25;}',plain:''};
  const shade=(m,kind='plain')=>{const full=kind!=='plain';m.onBeforeCompile=s=>{s.uniforms.uSun=uSun;s.uniforms.uBar=uBar;s.uniforms.uJolt=uJolt;s.uniforms.uHarm=uHarm;s.uniforms.uPin=m.userData.pin||={value:new THREE.Vector2};s.uniforms.uFuzz=m.userData.fuzz||={value:1};
      s.vertexShader='uniform vec3 uSun;'+(full?'uniform vec4 uJolt;uniform vec3 uHarm;attribute vec4 rm;attribute vec4 aS;varying vec4 vRm;varying vec4 vS;varying vec3 vO;':'')+'\n'+s.vertexShader.replace('#include <shadowmap_vertex>','\n#ifdef USE_SHADOWMAP\nworldPosition.xyz+=uSun*2.3;\n#endif\n#include <shadowmap_vertex>');
      if(!full)return;
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vRm=rm;vS=aS;vO=position;${kind==='parts'?`if(rm.z>.35&&rm.z<.45){float kf=smoothstep(-.80,-.96,position.z),kh=clamp((position.y-.83)/.165,0.,1.);transformed+=uHarm.x*vec3(.045*kh+.02*sin(position.y*60.)*kf,-.05*kf*kh,(.085*kf-.03)*kh);transformed.y+=uJolt.y+uJolt.x*position.x;transformed.z+=uJolt.z*(position.y-.83);}else if(rm.z>.65&&rm.z<.75){float w=smoothstep(-.50,-.58,position.z)*smoothstep(.80,1.0,position.y);transformed+=vec3(uJolt.w*sign(position.x),uJolt.w*.6,uJolt.y*1.5)*w;}`:''}`);
      s.fragmentShader='varying vec4 vRm;varying vec4 vS;varying vec3 vO;uniform vec3 uBar,uHarm;uniform vec2 uPin;uniform float uFuzz;float coat,fuzz;'+NOISE+'\n'+s.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+STREET)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
coat=0.;fuzz=0.;vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);${FINISH[kind]}`)
        .replace('#include <aomap_fragment>',`{float open=vS.w,nv=saturate(dot(normal,normalize(vViewPosition)));vec3 V=normalize(vViewPosition),mid=vS.xyz*2.-1.;
float sun=length(mid)<.2?1.:smoothstep(-.22,.24,dot(normalize(mid),uBar)-sqrt(max(0.,1.-open))*.92);reflectedLight.directDiffuse*=sun;reflectedLight.directSpecular*=sun;
float dim=mix(.10,1.,open);reflectedLight.indirectDiffuse*=dim*(1.+fuzz*1.3*pow(1.-nv,3.));reflectedLight.directDiffuse*=1.+fuzz*.5*pow(1.-nv,3.);reflectedLight.indirectSpecular*=smoothstep(.02,.65,open);
${kind==='parts'?`vec4 st=street(reflect(-V,normal));float gl=1.-smoothstep(.2,.75,material.roughness),op=smoothstep(.02,.65,open);
reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,st.rgb*(material.specularColorBlended+(1.-material.specularColorBlended)*pow(1.-nv,5.)*.6)*op,st.a*gl);
if(coat>0.){float F=(.045+.955*pow(1.-nv,5.))*coat*op;vec3 e=mix(getIBLRadiance(V,normal,.08),st.rgb,st.a);reflectedLight.indirectSpecular+=e*F;reflectedLight.indirectDiffuse*=1.-F;
#if NUM_DIR_LIGHTS>0
vec3 L=directionalLights[0].direction,H=normalize(L+V);float nh=saturate(dot(normal,H)),d=nh*nh*(.0036-1.)+1.;float vis=saturate(reflectedLight.directDiffuse.g*3.1416/max(.002,material.diffuseContribution.g*directionalLights[0].color.g*max(.05,dot(normal,L))));reflectedLight.directSpecular+=directionalLights[0].color*min(30.,.0036/(3.1416*d*d))*.25*F*vis*step(0.,dot(normal,L));
#endif
}`:''}}`)};m.customProgramCacheKey=()=>'bike3'+kind;return m};
  const TL=new THREE.TextureLoader,pic=(f,srgb,rep)=>TL.loadAsync('assets/bike/'+f).then(t=>{t.flipY=false;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t});
  const [clothMap,clothN]=await Promise.all([pic('cloth.webp',1,1),pic('cloth_n.webp',0,1)]);
  const parts=shade(new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:1.1}),'parts'),petals=shade(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}),'parts'),jacket=shade(new THREE.MeshStandardMaterial({map:clothMap,normalMap:clothN,normalScale:new THREE.Vector2(1.15,1.15),roughness:.9,side:THREE.DoubleSide}),'cloth'),denim=shade(cloth(1),'cloth');for(const m of[jacket,denim]){m.userData.pin={value:new THREE.Vector2(0,m===jacket?12:2)};m.userData.fuzz={value:1}}
  const bare=g=>{const n=g.attributes.position.count,b=new Float32Array(n*4).fill(1),a=new Uint8Array(n*4);for(let i=0;i<n;i++){a[i*4]=a[i*4+1]=a[i*4+2]=128;a[i*4+3]=255}if(!g.attributes.rm)g.setAttribute('rm',new THREE.BufferAttribute(b,4));g.setAttribute('aS',new THREE.BufferAttribute(a,4,true));return g};
  // The rider hides the saddle and the grips and darkens what is near. For when the rider is off, the pack also holds the corners that look different then (name_at, name_to), and alone() swaps them in, together with the faces nobody sees while riding.
  let baked=null,off=false;const bakes=[],pairs=[],alone=v=>{if(v===off)return;off=v;for(const o of pairs){o.g.setIndex(v?o.all:o.seen);const s=o.g.attributes.aS,a=s.array,t=o.to;for(let k=0;k<o.at.length;k++)for(let j=0,i=o.at[k]*4;j<4;j++){const w=a[i+j];a[i+j]=t[k*4+j];t[k*4+j]=w}s.needsUpdate=true}},unseen=(g,a)=>{const I=g.index.array,o=[];for(let i=0;i<I.length;i+=3)if(Math.max(a[I[i]*4+3],a[I[i+1]*4+3],a[I[i+2]*4+3])>11)o.push(I[i],I[i+1],I[i+2]);g.setIndex(o)},bake=(m,name,whole)=>{bakes.push([name,m]);const a=baked?.[name];if(a&&a.length===m.geometry.attributes.aS.array.length){m.geometry.attributes.aS.array.set(a);const all=m.geometry.index;if(!whole&&!G.params.has('whole'))unseen(m.geometry,a);if(baked[name+'_at'])pairs.push({g:m.geometry,all,seen:m.geometry.index,at:baked[name+'_at'],to:baked[name+'_to'].slice()})}else if(baked)console.warn('bike: shade of '+name+' is out of date, run pipeline/bike_ao.mjs');return m};
  // ---- small workshop
  const col=new THREE.Color,dress=(g,[c,r,m,kd=0],f)=>{g=g.index?g:mergeIdx(g);const n=g.attributes.position.count,a=new Float32Array(n*3),b=new Float32Array(n*4);col.set(c);for(let i=0;i<n;i++){const k=f?f(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i),i):1;a[i*3]=col.r*k;a[i*3+1]=col.g*k;a[i*3+2]=col.b*k;b[i*4]=r;b[i*4+1]=m;b[i*4+2]=kd/10}
    g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('rm',new THREE.BufferAttribute(b,4));g.deleteAttribute('uv');return g};
  const mergeIdx=g=>{const n=g.attributes.position.count,i=new Uint32Array(n);for(let k=0;k<n;k++)i[k]=k;g.setIndex(new THREE.BufferAttribute(i,1));return g};
  const q0=new THREE.Quaternion,m0=new THREE.Matrix4,one=V(1,1,1);
  const tube=(pts,r,mt,seg=0,rad=8)=>dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),false,'centripetal'),seg||pts.length*8,r,rad),mt);
  const rod=(a,b,r,mt,r2=r,rad=r<.007?7:12)=>{a=a.isVector3?a:V(...a);b=b.isVector3?b:V(...b);const d=b.clone().sub(a),l=d.length(),g=new THREE.CylinderGeometry(r2,r,l,rad,r>.003?Math.max(1,Math.ceil(l/.07)):1);g.applyMatrix4(m0.compose(a.clone().lerp(b,.5),q0.setFromUnitVectors(UP,d.divideScalar(l)),one));return dress(g,mt)};
  const lathe=(prof,a,dir,mt,rad=20,f)=>{const g=new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),rad);g.applyMatrix4(m0.compose(a.isVector3?a:V(...a),q0.setFromUnitVectors(UP,V(...dir).normalize()),one));return dress(g,mt,f)};
  const ball=(p,sx,sy,sz,mt,w=16,h=10)=>{const g=new THREE.SphereGeometry(1,w,h);g.scale(sx,sy,sz);g.translate(...p);return dress(g,mt)};
  const slab=(w,h,d,r,mt)=>{const s=new THREE.Shape,x=w/2-r,y=d/2-r;s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,Math.PI*1.5);s.absarc(x,-y,r,Math.PI*1.5,TAU);const b=Math.min(h*.22,.003),g=new THREE.ExtrudeGeometry(s,{depth:h-b*2,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:4});g.translate(0,0,-h/2+b);g.rotateX(-Math.PI/2);return dress(g,mt)};
  const add=(list,mat,parent,cast=true)=>{const g=bare(Array.isArray(list)?mergeGeometries(list):list),m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;parent.add(m);return m};

  // ---- the rider, who is only ever seen as a shadow on the ground
  {const m=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),cap=(a,b,r)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(),g=new THREE.CapsuleGeometry(r,l,3,8);g.applyMatrix4(m0.compose(A.lerp(B,.5),q0.setFromUnitVectors(UP,d.divideScalar(l)),one));for(const k in g.attributes)if(k!=='position')g.deleteAttribute(k);return g};
    const l=[cap([0,.98,.27],[0,1.36,.06],.155),cap([0,1.62,.0],[0,1.70,.0],.10)];for(const s of[-1,1])l.push(cap([s*.17,1.38,.05],[s*.27,1.16,-.18],.05),cap([s*.09,.95,.25],[s*.11,.78,-.12],.075),cap([s*.11,.76,-.12],[s*.10,s>0?.24:.42,.04],.052));
    const o=new THREE.Mesh(mergeGeometries(l),m);o.castShadow=true;o.frustumCulled=false;root.add(o)}
  // the crank, chain wheel and pedals
  const crank=new THREE.Group;crank.position.copy(BB);root.add(crank);
  add([lathe([[.03,-.0015],[.088,-.0015],[.091,0],[.088,.0015],[.03,.0015]],[.062,0,0],[1,0,0],STEEL,26),rod([.078,0,0],[.09,.165,0],.0095,ALU,.0075),rod([-.066,0,0],[-.09,-.165,0],.0095,ALU,.0075)],parts,crank);
  const pedal=()=>{const g=slab(.09,.02,.075,.01,BLACK);return add(g,parts,root,false)},pedals=[pedal(),pedal()];

  // ---- what moves, whichever bike it is. The steering axis leans back; everything is written in bike coordinates
  const axis=V(0,1,.36).normalize(),fw=new THREE.Group,rw=new THREE.Group,inner=new THREE.Group,food=new THREE.Group;root.add(steer,rw);steer.add(inner);steer.position.copy(HEAD);inner.position.copy(HEAD).negate();inner.add(fw,food);
  // bell on the left
  const bell=new THREE.Group,bp=V(-.150,1.166,-.533);inner.add(bell);bell.position.copy(bp);bell.rotation.set(.35,0,.12);
  const bellParts=brass=>[lathe([[.0245,.0135],[.0262,.0145],[.0262,.0165],[.0245,.021],[.0195,.0275],[.011,.0315],[.0035,.0325],[.0035,.035],[0,.0355]],[0,0,0],[0,1,0],brass,28),lathe([[0,.006],[.022,.006],[.0225,.0125],[0,.0128]],[0,0,0],[0,1,0],BLACK,24),rod([0,-.012,0],[0,.008,0],.008,BLACK)].map(g=>{bell.updateMatrix();return g.applyMatrix4(bell.matrix)});
  const thumb=new THREE.Group;bell.add(thumb);thumb.position.set(.0,.010,.0);add([rod([.018,0,.008],[.036,.003,.016],.0032,BLACK),ball([.037,.004,.0165],.0065,.0045,.0065,BLACK,10,6)],parts,thumb,false);

  // ---- display on the stem
  const scr=new THREE.Group;scr.position.set(0,1.146,-.540);scr.rotation.set(.62,0,0);inner.add(scr);
  { const b=slab(.104,.014,.074,.012,BLACK);b.translate(0,0,0);add([b,rod([0,-.028,-.004],[0,-.004,0],.011,BLACK),ball([-.0,.0072,.0325],.007,.0012,.0022,[0x3a3d40,.5,0],10,6)],parts,scr,false) }
  const cv=document.createElement('canvas');cv.width=384;cv.height=240;const cx=cv.getContext('2d'),ct=new THREE.CanvasTexture(cv);ct.colorSpace=THREE.SRGBColorSpace;ct.anisotropy=8;
  const glass=shade(new THREE.MeshStandardMaterial({color:0x050607,roughness:.16,metalness:0,emissive:0xffffff,emissiveMap:ct,emissiveIntensity:1.15,envMapIntensity:.6}));
  { const g=new THREE.PlaneGeometry(.092,.0575);g.rotateX(-Math.PI/2);g.translate(0,.0074,-.003);add(g,glass,scr,false) }
  let shown='';const draw=()=>{const r=G.ride,kmh=Math.round(r.speed*3.6||0),km=r.dist/1000,ba=Math.max(4,Math.round(92-km*1.6)),mode=r.input.boost&&r.input.go?'TURBO':r.input.go?'ASSIST':r.input.brake||r.input.ease?'BRAKE':'GLIDE',k=kmh+'|'+ba+'|'+mode+'|'+km.toFixed(1);if(k===shown)return;shown=k;
    cx.fillStyle='#0a0f14';cx.fillRect(0,0,384,240);const F=(s,w=600)=>`${w} ${s}px "Barlow","Inter","Segoe UI",system-ui,sans-serif`;
    cx.textBaseline='alphabetic';cx.textAlign='right';cx.fillStyle='#f6f3e8';cx.font=F(158,700);cx.fillText(kmh,212,166);cx.textAlign='left';cx.font=F(36);cx.fillStyle='#8fb4d4';cx.fillText('km/h',228,164);
    // battery
    cx.strokeStyle='#f6f3e8';cx.lineWidth=4;cx.strokeRect(232,40,96,42);cx.fillStyle='#f6f3e8';cx.fillRect(331,53,8,16);cx.fillStyle=ba>25?'#7fd08a':'#f0a04a';cx.fillRect(238,46,84*ba/100,30);cx.fillStyle='#f6f3e8';cx.font=F(32);cx.fillText(ba+'%',236,118);
    cx.fillStyle='#24506f';cx.fillRect(24,184,336,3);cx.font=F(30);cx.fillStyle=mode==='TURBO'?'#ffb347':mode==='BRAKE'?'#ff7a66':'#8fd0e8';cx.fillText(mode,26,222);cx.textAlign='right';cx.fillStyle='#cfd8df';cx.fillText(km.toFixed(1)+' km',360,222);ct.needsUpdate=true};draw();

  // ---- in the basket: a box of pastéis de nata in the basket
  const natas=()=>{const at=document.createElement('canvas');at.width=at.height=512;const c=at.getContext('2d'),R=rng(11);c.fillStyle='#d9c19a';c.fillRect(0,0,512,512);
    // lid, printed like a tile panel (0..512 × 0..300)
    c.fillStyle='#f3ecdc';c.fillRect(0,0,512,300);const tile=(x,y,s)=>{c.save();c.translate(x+s/2,y+s/2);c.fillStyle='#f7f3e8';c.fillRect(-s/2,-s/2,s,s);c.strokeStyle='#c3cddb';c.lineWidth=1;c.strokeRect(-s/2,-s/2,s,s);c.fillStyle='#2d5fa0';for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*.2,-s*.12,s*.02,-s*.42);c.quadraticCurveTo(-s*.2,-s*.12,0,0);c.fill();c.beginPath();c.arc(s/2,s/2,s*.2,0,TAU);c.fill()}c.fillStyle='#e0a83c';c.beginPath();c.arc(0,0,s*.09,0,TAU);c.fill();c.restore()};
    for(let i=0;i<12;i++){tile(i*42.67,0,42.67);tile(i*42.67,257.3,42.67)}for(let i=1;i<6;i++){tile(0,i*42.9,42.67);tile(469.3,i*42.9,42.67)}
    c.fillStyle='#1f4a86';c.textAlign='center';c.font='italic 700 74px Georgia,serif';c.fillText('Maré Alta',256,140);c.font='600 31px Georgia,serif';c.fillText('pastéis de nata',256,186);c.font='600 25px Georgia,serif';c.fillText('PORTO',256,226);
    // custard (0..200 × 312..512) and pastry (220..512)
    const g=c.createRadialGradient(100,412,10,100,412,100);g.addColorStop(0,'#f6c64a');g.addColorStop(.75,'#efb23a');g.addColorStop(1,'#b9701f');c.fillStyle=g;c.fillRect(0,312,200,200);for(let i=0;i<34;i++){const a=R()*TAU,r=Math.sqrt(R())*84,s=4+R()*R()*22,x=100+Math.cos(a)*r,y=412+Math.sin(a)*r,q=c.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,'rgba(58,24,8,.92)');q.addColorStop(.55,'rgba(110,48,12,.7)');q.addColorStop(1,'rgba(190,100,25,0)');c.fillStyle=q;c.fillRect(x-s,y-s,2*s,2*s)}
    for(let y=312;y<512;y+=2){const l=48+18*Math.sin(y*.7)+R()*10;c.fillStyle=`hsl(${30+R()*5},62%,${l}%)`;c.fillRect(210,y,150,2)}
    const tx=new THREE.CanvasTexture(at);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const goods=shade(new THREE.MeshStandardMaterial({map:tx,roughness:.62,side:THREE.DoubleSide}),'cloth'),l=[];
    const uv=(g,x,y,w,h)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(x+u.getX(i)*w)/512,1-(y+(1-u.getY(i))*h)/512);return g},face=(w,h,m,...a)=>{const g=uv(new THREE.PlaneGeometry(w,h,1,1),...a);g.applyMatrix4(m);l.push(g)},M=()=>new THREE.Matrix4;
    const W=.205,D=.138,h=.055,y=.932,z=Bk.z+.012,kr=[380,330,100,160];
    face(W,D,M().makeRotationX(-Math.PI/2).setPosition(0,y,z),...kr);face(W,h,M().setPosition(0,y+h/2,z+D/2),...kr);face(W,h,M().setPosition(0,y+h/2,z-D/2),...kr);for(const s of[-1,1])face(D,h,M().makeRotationY(Math.PI/2).setPosition(s*W/2,y+h/2,z),...kr);
    face(W,.12,M().makeRotationX(-.42).setPosition(0,y+h+.055,z-D/2-.024),0,0,512,300);
    for(let i=0;i<6;i++){const px=(i%3-1)*.064,pz=z+(i<3?-.032:.032),ry2=R()*6,rr=.0295,y0=y+.02;const cup=new THREE.CylinderGeometry(rr,.021,.026,40,2,true),p=cup.attributes.position;for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getX(k)),t=p.getY(k)/.026+.5,w=1+(.035+.02*Math.sin(a*3+i))*Math.sin(a*20)*t;p.setX(k,p.getX(k)*w);p.setZ(k,p.getZ(k)*w);p.setY(k,p.getY(k)+t*.0022*Math.sin(a*5+i))}
      cup.computeVertexNormals();uv(cup,212,316,146,190);cup.translate(px,y0+.013,pz);l.push(cup);const cu=new THREE.CircleGeometry(rr*.965,28),q=cu.attributes.position;uv(cu,0,312,200,200);for(let k=1;k<q.count;k++)q.setZ(k,-.003);cu.computeVertexNormals();cu.rotateZ(ry2);cu.rotateX(-Math.PI/2);cu.translate(px,y0+.0262,pz);l.push(cu)}
    const m=put(mergeGeometries(l),goods,food,false);m.userData.own=true;bake(m,'food') };
  // ---- or flowers: camellias, for which Porto is known, daisies, lavender and laurel leaves
  const flowers=()=>{const R=rng(29),l=[],Q=new THREE.Quaternion,T=new THREE.Quaternion,n=V(0,0,0),c0=new THREE.Color,c1=new THREE.Color;
    // one petal: grows from the middle, open is its angle to the axis, cup lifts the edges, tip 0 round, 1 pointed
    const petal=(at,q,turn,open,len,wid,cup,a,b,tip=0,NX=2,NY=3)=>{const g=new THREE.PlaneGeometry(1,1,NX,NY),p=g.attributes.position,col=new Float32Array(p.count*3),rm=new Float32Array(p.count*4);c0.set(a);c1.set(b);
      for(let i=0;i<p.count;i++){const s=p.getX(i)*2,t0=p.getY(i)+.5,t=t0*(1-(tip?0:.2)*s*s),w=wid*(tip?Math.sin(Math.PI*Math.min(1,.06+t0*.94))**.8:Math.sqrt(Math.max(.02,t0))*(1-.18*t0**4)),o=open*(.72+.28*t);
        p.setXYZ(i,s*w,len*t*Math.cos(o)+cup*s*s*len*t0,-len*t*Math.sin(o));const m=t0*t0;for(let k=0;k<3;k++)col[i*3+k]=lerp(c0.toArray()[k],c1.toArray()[k],m);rm.set([.62,0,.9,1],i*4)}
      g.deleteAttribute('uv');g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('rm',new THREE.BufferAttribute(rm,4));g.applyMatrix4(m0.compose(at,T.setFromAxisAngle(UP,turn).premultiply(q),one));g.computeVertexNormals();l.push(g)};
    const up=(x,z,k)=>Q.setFromUnitVectors(UP,n.set(x*k,1,z*k).normalize());
    const camellia=(x,y,z,r,a,b)=>{const at=V(x,y,z),q=up(x*5,(z-Bk.z)*5,1).clone(),t=R()*6;[[7,1.42,1],[6,1.12,.88],[5,.78,.72],[4,.42,.54]].forEach(([N,o,k],j)=>{for(let i=0;i<N;i++)petal(at,q,t+j*.5+i/N*TAU+(R()-.5)*.12,o+(R()-.5)*.14,r*k,r*k*.52,.13,a,b)});
      l.push(ball(at.clone().addScaledVector(n.set(0,1,0).applyQuaternion(q),r*.3).toArray(),r*.13,r*.16,r*.13,[0xe9b53a,.7,0,9],8,6))};
    const daisy=(x,y,z,r)=>{const at=V(x,y,z),q=up(x*6,(z-Bk.z)*6,1).clone(),t=R()*6;for(let i=0;i<15;i++)petal(at,q,t+i/15*TAU,1.38+(R()-.5)*.2,r,r*.13,0,0xe8e6d8,0xfffdf6,0,1,2);l.push(ball(at.clone().addScaledVector(n.set(0,1,0).applyQuaternion(q),r*.08).toArray(),r*.27,r*.16,r*.27,[0xf0ae1c,.75,0,9],10,6))};
    // leaves first, leaning out over the rim
    for(let i=0;i<46;i++){const a=i/46*TAU*3+R(),k=.45+R()*.55,x=Math.cos(a)*Bk.w*k,z=Bk.z+Math.sin(a)*Bk.d*k;petal(V(x,Bk.y+Bk.h-.01+R()*.03,z),up(x*4,(z-Bk.z)*4,1),-a-Math.PI/2+(R()-.5),.7+R()*.75,.052+R()*.026,.013+R()*.006,.10,[0x24401f,0x2f5128,0x3d5c33][R()*3|0],[0x4f7a3c,0x5d8a49,0x6d8f63][R()*3|0],1,2,4)}
    const reds=[[0xb8355a,0xe98aa6],[0xf3c3cd,0xfdeef0],[0xa81e35,0xd9455a],[0xe58aa0,0xf8cdd6]];
    // x, height over the rim, z, size, colour
    for(const[x,h,z,r,c]of[[-.095,.022,.045,.040,0],[-.015,.040,.055,.043,1],[.075,.026,.05,.041,2],[-.055,.052,-.005,.042,3],[.035,.056,0,.044,0],[.112,.022,-.005,.037,1],[-.120,.018,-.02,.036,2],[-.02,.046,-.062,.041,1],[.07,.036,-.062,.039,3],[-.08,.028,-.07,.037,0]])camellia(x,Bk.y+Bk.h+h,Bk.z+z,r,...reds[c]);
    for(const[x,h,z,r]of[[-.055,.050,.085,.024],[.035,.050,.088,.025],[.12,.040,.04,.023],[-.135,.036,.025,.022],[.0,.082,.028,.024],[-.105,.058,.01,.024],[.085,.070,-.03,.024],[.02,.066,-.085,.023],[-.045,.064,-.095,.022],[.13,.032,-.055,.021]])daisy(x,Bk.y+Bk.h+h,Bk.z+z,r);
    for(let i=0;i<9;i++){const s=i-4,a=V(s*.026,Bk.y+Bk.h,Bk.z-.03+(i%3-1)*.05),b=a.clone().add(V(s*.012+(R()-.5)*.02,.115+R()*.03,-.02+(R()-.5)*.04));l.push(rod(a,b,.0013,[0x5f7d4c,.8,0,9],.001,3));for(let j=0;j<9;j++){const t=.55+j*.05,w=.0046*(1-Math.abs(j-3)*.09),e=j*2.4;l.push(ball(a.clone().lerp(b,t).add(V(Math.cos(e)*.003,0,Math.sin(e)*.003)).toArray(),w,w*1.25,w,[j&1?0x7a63b8:0x9480cc,.8,0,9],5,4))}}
    bake(put(l,petals,food,false),'food',true)};

  // ---- hands
  const buf=(await import('../lib.js')).bytes((await(await fetch('assets/bike/hand.json')).json()).pack).buffer,[nv,ni]=new Uint32Array(buf,0,2);let o=8;const S=(A,n)=>{const a=new A(buf.slice(o,o+n*A.BYTES_PER_ELEMENT));o+=n*A.BYTES_PER_ELEMENT;return a};
  const hp=S(Int16Array,nv*3),hd=S(Int16Array,nv*3),hu=S(Uint16Array,nv*2),hi=S(Uint16Array,ni),n0=S(Int8Array,nv*3),n1=S(Int8Array,nv*3);
  const [gm,gn]=await Promise.all([pic('glove.jpg',1),pic('glove_n.jpg')]);
  const leather=shade(new THREE.MeshStandardMaterial({map:gm,normalMap:gn,normalScale:new THREE.Vector2(1.35,1.35),roughness:.56,metalness:0,side:THREE.DoubleSide}),'glove');
  const handG=s=>{const f=(a,k,m)=>{const b=new Float32Array(a.length);for(let i=0;i<a.length;i+=3){b[i]=a[i]*k*s;b[i+1]=a[i+1]*k;b[i+2]=a[i+2]*k}return new THREE.BufferAttribute(b,3)},g=new THREE.BufferGeometry;g.setAttribute('position',f(hp,.16/32767));g.setAttribute('normal',f(n0,1/127));g.setAttribute('uv',new THREE.BufferAttribute(hu,2,true));const dn=new Int16Array(nv*3);for(let i=0;i<dn.length;i++)dn[i]=n1[i]-n0[i];
    g.morphTargetsRelative=true;g.morphAttributes.position=[f(hd,.16/32767)];g.morphAttributes.normal=[f(dn,1/127)];const ix=hi.slice();if(s<0)for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(new THREE.BufferAttribute(ix,1));return g};
  const arms=[1,-1].map(s=>{
    const g=new THREE.Group;inner.add(g);
    const lev=new THREE.Group;inner.add(lev);const piv=new THREE.Group;lev.add(piv);piv.position.set(-s*.102,-.004,-.026);
    return{s,g,lev,h:null,roll:0,piv,wrist:V(s*.0186,.029,.078),fore:null,upper:null}});
  // ---- sleeves, legs, body: tubes with folds
  const limb=(L,prof,mat,parent,seed,fold,cap,NS=26,M=22,bunch=0)=>{const ts=[];for(let i=0;i<=NS;i++)ts.push(i/NS);for(const k of prof)for(const e of[-.004,.004])if(k[0]+e>.01&&k[0]+e<.999)ts.push(k[0]+e);ts.sort((a,b)=>a-b);const N=ts.length-1,g=new THREE.PlaneGeometry(1,1,M,N),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const a=(p.getX(i)+.5)*TAU,t=ts[Math.floor(i/(M+1))];let k=0;while(k<prof.length-2&&prof[k+1][0]<t)k++;const q=smooth(prof[k][0],prof[k+1][0],t);let r=lerp(prof[k][1],prof[k+1][1],q);
      const f=lerp(prof[k][2]??1,prof[k+1][2]??1,q);const bu=bunch*f*(Math.exp(-(((t-.16)/.12)**2))+.8*Math.exp(-(((t-.74)/.09)**2)));if(bu){const w=t*L*TAU/.034+Math.sin(a+seed)*1.5+Math.sin(a*2-seed*2)*.8,rg=1-Math.abs(Math.sin(w*.5));r+=bu*(rg*rg*1.5-.35)*(.65+.35*Math.sin(a*2+seed+t*9))}r+=fold*f*(Math.sin(t*34+Math.sin(a+seed)*2.4+seed)*.5+Math.sin(t*57-Math.cos(a*2+seed)*1.7)*.32+Math.sin(a*3+t*9+seed)*.3);p.setXYZ(i,Math.cos(a)*r,Math.sin(a)*r,-t*L);mat===jacket?u.setXY(i,a/TAU+seed*.13,t*L/.36+seed*.31):u.setXY(i,a/TAU*1.5,t*L/.12)}
    g.computeVertexNormals();const n=g.attributes.normal;for(let j=0;j<=N;j++){const a=j*(M+1),b=a+M;for(let c=0;c<3;c++){const m=(n.array[a*3+c]+n.array[b*3+c])/2;n.array[a*3+c]=n.array[b*3+c]=m}}const o=add(cap?mergeGeometries([g,new THREE.SphereGeometry(cap,12,8)]):g,mat,parent);if(mat===jacket){const q=o.geometry.attributes,sh=q.aS.array;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const e=ts[i];if(e>.9985)sh[(i*(M+1)+j)*4+3]=60;else if(e>.8&&Math.abs(e-.8455)<.006)sh[(i*(M+1)+j)*4+3]=110}}return o};
  // -z points down the limb. The cuff turns back into the sleeve
  const FA=.325,UA=.325,TH=.45,SH=.45,cuff=[[0,.045,.4],[.15,.0485],[.5,.043],[.83,.0375,.7],[.845,.0372,0],[.853,.0422,0],[.865,.0430,0],[.90,.0424,0],[.905,.0412,0],[.910,.0424,0],[.962,.0418,0],[.967,.0406,0],[.972,.0415,0],[.985,.0385,0],[1,.034,0],[1.001,.029,0]];
  for(const a of arms){a.fore=limb(FA,cuff,jacket,root,a.s*2,.0026,.0462,28,20,.0052);a.upper=limb(UA,[[0,0,0],[.015,.030,0],[.05,.049,.1],[.14,.060,.6],[.6,.052],[1,.045,.4]],jacket,root,3+a.s,.0035,0,20,18,.004);
    a.leg=[limb(TH,[[0,.075,.3],[.25,.082,.6],[.8,.062],[1,.060,.4]],denim,root,5+a.s,.003,0,12,12),limb(SH,[[0,.060,.4],[.2,.058],[.75,.050],[.93,.049,.5],[.94,.052,0],[1,.050,0],[1,.030,0]],denim,root,8+a.s,.003,.0615,12,12)];
    
    const sh=new THREE.SphereGeometry(1,14,9),p=sh.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);p.setXYZ(i,p.getX(i)*lerp(.036,.046,smooth(-1,.2,-z)),y<0?Math.max(y,-.55)*.03:y*lerp(.075,.032,smooth(-.5,.45,-z)),z*.142)}sh.computeVertexNormals();const sole=slab(.086,.018,.275,.04,[0xe9e2d2,.7,0]);sole.translate(0,-.02,0);a.shoe=add([dress(sh,[0xffffff,.6,0]),sole],parts,root,false);a.toe=sh.attributes.position.count;
    a.cuff=add(lathe([[.0325,0],[.0365,.001],[.0368,.026],[.0350,.027]],[0,0,-FA+.004],[0,0,-1],[0xf1efea,.8,0],24),parts,a.fore,false)}
  const rider=[];
  { const g=new THREE.SphereGeometry(1,20,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i),w=lerp(.165,.215,smooth(-.6,.6,y));p.setXYZ(i,x*w,1.165+y*.275,.345+z*.115-y*.095)}g.computeVertexNormals();const yo=new THREE.CapsuleGeometry(.066,.27,5,14);yo.rotateZ(Math.PI/2);yo.scale(1,.95,1.15);yo.translate(0,1.375,.262);rider.push(add(mergeGeometries([g,yo]),jacket,root));const hip=new THREE.SphereGeometry(1,18,12);hip.scale(.165,.115,.135);hip.translate(0,.965,.33);rider.push(add(hip,denim,root))
    const head=new THREE.SphereGeometry(.115,14,10);head.scale(.85,1.15,1.1);head.translate(0,1.66,.30);rider.push(add(head,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),root)) }

  for(const a of arms)rider.push(a.g,a.fore,a.upper,...a.leg,a.shoe);   // a.g holds the glove, which fit() changes

  /** What the rider of this bike has on. */
  const wear=w=>{jacket.color.set(w.sleeve[0]).multiplyScalar(2.2);jacket.roughness=w.sleeve[1];jacket.userData.fuzz.value=denim.userData.fuzz.value=1;if(w.sleeve[1]<.7)jacket.userData.fuzz.value=.15;denim.color.set(w.trousers[0]).multiplyScalar(2.6);denim.roughness=w.trousers[1];jacket.userData.pin.value.x=denim.userData.pin.value.x=w.pin||0;leather.color.setRGB(...w.glove);
    const k=w.slim||1;for(const a of arms){a.cuff.visible=!!w.cuff;a.fore.scale.set(k,k,1);a.upper.scale.set(k,k,1);for(const l of a.leg)l.scale.set(k,k,1);a.shoe.scale.set(k*k,1,k);const c=a.shoe.geometry.attributes.color,r=a.shoe.geometry.attributes.rm;for(let i=0;i<c.count;i++){col.set(i<a.toe?w.shoe[0]:w.sole);c.setXYZ(i,col.r,col.g,col.b);r.setX(i,i<a.toe?w.shoe[1]:.8)}c.needsUpdate=r.needsUpdate=true}};

  // ---- one bike at a time. What moves (wheels, bars, basket goods, arms, levers) stays; fit() takes the old parts off it and hangs the new ones on
  const Bk={x:0,z:-.845,y:.835,w:.158,d:.118,h:.165};
  let kind='',made=[],want=0;const put=(...a)=>{const m=add(...a);made.push(m);return m};
  const fit=async next=>{next=kindOf(next);const turn=++want;if(next===kind)return kind;
    const shades=G.params.has('bake')?null:await loadPack('assets/bike/'+BIKES[next].shade).catch(()=>null);if(turn!==want)return kind;   // someone chose another one meanwhile
    for(const m of made){m.removeFromParent();m.geometry.dispose();if(m.userData.own){m.material.map.dispose();m.material.dispose()}}made=[];bakes.length=0;pairs.length=0;off=false;baked=shades;kind=next;
    const K=BIKES[kind];wear(K.wear);const paint=K.paint||PAINT,bar=K.bar||ALU,RW=K.wheel||.34,AX_F=V(0,RW,K.axle||-.80),AX_R=V(0,RW,.42);
    const GR=K.rough?{at:V(.366,1.160,-.448),dir:V(.985,-.03,.16).normalize(),roll:.20}:{at:V(.335,1.168,-.425),dir:V(.972,-.045,.23).normalize(),roll:.20};
    // wheels
    const wheel=()=>{const l=[],tr=K.rough?.047:.024,N=48,M=8,g=new THREE.TorusGeometry(RW-tr,tr,M,N),p=g.attributes.position,shadeT=(x,y,z)=>{const r=Math.hypot(x,y),a=Math.atan2(y,x);return r>RW-.006?(Math.abs(z)<.004?.55:(Math.sin(a*70+(z>0?1.6:0))>0?1.5:.6)):1};
      l.push(dress(g,TYRE,K.rough?null:shadeT));if(K.rough){   // knobs in staggered rows
        const kb=(a,z,w,h,d)=>{const b=new THREE.BoxGeometry(h,d,w);b.translate(RW-z*z*11+.002,0,z);b.rotateZ(a);l.push(dress(b,[0x1b1a19,.95,0,3]))};
        for(let i=0;i<46;i++){const a=i/46*TAU;for(const s of[-1,1]){kb(a+(i&1?.02:-.02),s*.010,.015,.014,.021);kb(a+.068,s*.028,.014,.014,.023);kb(a+(i&1?0:.03),s*.041,.010,.014,.020)}}}
      else for(const s of[-1,1]){const w=new THREE.TorusGeometry(RW-tr*1.25,.0035,3,N);w.translate(0,0,s*.0225);l.push(dress(w,WALL))}
      const rim=new THREE.LatheGeometry([[RW-.044,-.013],[RW-.058,-.006],[RW-.058,.006],[RW-.044,.013],[RW-.034,.014],[RW-.034,-.014],[RW-.044,-.013]].map(a=>new THREE.Vector2(...a)),40);rim.rotateX(Math.PI/2);l.push(dress(rim,K.rough?BLACK:ALU));
      for(let i=0;i<32;i++){const a=i/32*TAU,s=i&1?1:-1,b=a+(i&2?.55:-.55),r=RW-.056;l.push(rod([Math.cos(b)*.026,Math.sin(b)*.026,s*.028],[Math.cos(a)*r,Math.sin(a)*r,s*.003],.0012,STEEL,.0012,3))}
      l.push(rod([0,0,-.032],[0,0,.032],.026,ALU,.026,20),rod([0,0,-.055],[0,0,.055],.006,STEEL));for(const s of[-1,1])l.push(rod([0,0,s*.026],[0,0,s*.031],.033,ALU,.033,20));
      for(const a of[.4,.4+Math.PI]){const e=slab(.02,.007,.075,.007,[0xe06a1c,.35,0]);e.rotateX(Math.PI/2);e.rotateZ(a+Math.PI/2);e.translate(Math.cos(a)*.2,Math.sin(a)*.2,0);l.push(e)}
      const v=mergeGeometries(l);v.rotateY(Math.PI/2);return v};
    const wg=wheel();put(wg,parts,fw);put(wg,parts,rw);rw.position.copy(AX_R);fw.position.copy(AX_F);
    const guard=(a0,a1,c,w=.031,R=RW+.013)=>{const N=28,g=new THREE.PlaneGeometry(1,1,6,N),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,a=lerp(a0,a1,p.getY(i)+.5),e=1-smooth(.96,1,Math.abs(p.getY(i))*2)*.25,r=R-.011*u*u*u*u-.004*u*u;p.setXYZ(i,u*w*e,c.y+Math.cos(a)*r,c.z-Math.sin(a)*r)}g.computeVertexNormals();const o=g.clone();for(let i=0;i<g.index.count;i+=3){const t=g.index.getX(i);g.index.setX(i,g.index.getX(i+1));g.index.setX(i+1,t)}g.computeVertexNormals();const n=g.attributes.normal;return[dress(o,K.guard||CREAM),dress(g,K.guard||CREAM)]};
    // what stays with the frame
    const fr=[],seatTop=V(0,.93,.27);
    fr.push(rod([0,.80,-.583],HEAD,.0225,paint),tube([[0,.86,-.56],[0,.66,-.44],[0,.44,-.22],[0,.34,-.05],BB],.0235,paint,26,12),tube([[0,.94,-.53],[0,.78,-.40],[0,.60,-.16],[0,.545,.075]],.0165,paint,20,10),rod(BB,[0,.72,.155],.0175,paint),rod([0,.70,.15],seatTop,.0135,ALU),rod([0,.70,.149],[0,.725,.157],.0205,STEEL));
    const bat=slab(.066,.075,.36,.022,BLACK);bat.rotateX(-.62);bat.translate(0,.60,-.255);fr.push(bat);
    for(const s of[-1,1])fr.push(tube([[s*.02,.31,.03],[s*.055,.325,.2],[s*.062,.34,.42]],.0095,paint),tube([[s*.016,.70,.15],[s*.05,.56,.28],[s*.062,.34,.42]],.0075,paint));
    if(!K.rough)fr.push(...guard(-1.9,.75,AX_R));
    fr.push(rod([-.045,.31,0],[.045,.31,0],.024,STEEL),lathe([[0,-.012],[.058,-.012],[.062,-.004],[.062,.004],[.058,.012],[0,.012]],[.05,.31,0],[1,0,0],BLACK,20));
    { const s=new THREE.SphereGeometry(1,24,14),p=s.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=lerp(.032,.095,smooth(-.35,.75,z));p.setXYZ(i,p.getX(i)*k,p.getY(i)*(p.getY(i)>0?.028:.045)+z*z*.012,z*.135)}s.computeVertexNormals();s.translate(0,.945,.27);fr.push(dress(s,SADDLE)) }
    bake(put(fr,parts,root),'frame');
    // what turns with the bars
    const st=[];
    for(const s of[-1,1]){
      const o=GR.at.clone().addScaledVector(GR.dir,-.10),e=GR.at.clone().addScaledVector(GR.dir,.055),k=v=>v.clone().setX(v.x*s);
      st.push(tube([[0,1.108,-.545],[s*.045,1.108,-.545],...(K.rough?[[s*.10,1.116,-.543],[s*.165,1.156,-.520],[s*.21,1.168,-.499]]:[[s*.105,1.135,-.552],[s*.165,1.168,-.52],[s*.205,1.177,-.475]]),k(o),k(GR.at)],K.rough?.0125:.0112,bar,42,11));
      // rubber grip with soft ribs, a clamp ring and an end cap
      const pr=[[.011,-.072],[.0205,-.071],[.0205,-.064],[.0168,-.061]];for(let i=0;i<13;i++){const y=-.058+i*.0086;pr.push([.0148,y+.0006],[.0168,y+.0022],[.0168,y+.0072])}pr.push([.0172,.057],[.0172,.066],[.012,.0695],[0,.070]);
      const gd=GR.dir.clone().setX(GR.dir.x*s);st.push(lathe(pr,k(GR.at),gd.toArray(),K.grip||RUBBER,16),lathe([[.012,-.080],[.0185,-.080],[.0185,-.0715],[.012,-.0715]],k(GR.at),gd.toArray(),K.rough?paint:ALU,22));
      // lever clamp and its cable
      const c=GR.at.clone().addScaledVector(GR.dir,-.098);st.push(lathe([[.011,-.009],[.0165,-.009],[.0165,.009],[.011,.009]],k(c),gd.toArray(),BLACK,18));
      const f=k(c.clone().add(V(-.004,-.006,-.024)));st.push(rod(k(c),f,.0115,ALU,.0095),rod(f.clone().add(V(-s*.004,-.008,0)),f.clone().add(V(-s*.004,.009,0)),.0088,ALU),rod(f.clone().add(V(-s*.004,.009,0)),f.clone().add(V(-s*.004,.0115,0)),.0046,STEEL,.0042,6),rod(k(c.clone().add(V(.0,.012,.012))),k(c.clone().add(V(.0,.020,.013))),.0034,STEEL,.0034,6));
      // barrel adjuster where the cable goes in
      {const a=f.clone().add(V(-s*.010,.0005,-.002)),b=f.clone().add(V(-s*.026,.004,-.011));st.push(rod(a,b,.0052,ALU,.0052,10),rod(b,b.clone().addScaledVector(b.clone().sub(a),.45),.0036,BLACK,.0032,10))}
      st.push(tube([f.clone().add(V(-s*.024,.0035,-.010)),f.clone().add(V(-s*.05,.012,-.03)),V(s*.13,1.17,-.605),V(s*.05,1.10,-.625),V(s*.022,.98,-.585),V(s*.018,.84,-.60)],.0027,CABLE,30,6));
    }
    // stem, head set, fork
    const top=V(0,1.108,-.545);st.push(rod([0,1.0,-.512],[0,1.075,-.485],.0165,bar),lathe([[.0225,0],[.0265,.003],[.0265,.013],[.021,.02],[.0165,.021]],[0,1.0,-.51],axis.toArray(),STEEL,24),rod([0,1.0735,-.4857],top,.0168,bar,.0165),ball([0,1.0745,-.4855],.0170,.0170,.0170,bar,20,14),rod([-.024,1.108,-.545],[.024,1.108,-.545],.0195,bar,.0195,20),lathe([[0,.006],[.009,.006],[.0155,.002],[.0165,-.004]],[0,1.0885,-.4805],axis.toArray(),BLACK,20));
    {const pl=slab(.040,.007,.040,.006,bar);pl.rotateX(-Math.PI/2+.28);pl.translate(0,1.107,-.5655);st.push(pl);for(const x of[-.0135,.0135])for(const y of[-.0135,.0135])st.push(lathe([[0,.0042],[.0026,.0042],[.0041,.003],[.0041,0]],[x,1.107+y,-.569+y*.28],[0,.28,-1],BLACK,10))}for(const x of[-.012,.012])st.push(lathe([[0,.004],[.0035,.004],[.0035,0]],[x,1.126,-.553],[0,1,-.3],STEEL,8));
    st.push(rod([0,.80,-.584],[0,.755,-.602],.02,paint),rod([-.05,.755,-.602],[.05,.755,-.602],.015,paint));
    if(K.rough){   // a sprung fork: crown, bright stanchions, stout lowers, an arch behind the tyre, and a small lamp
      const F=(s,t)=>V(s*.082,lerp(.80,AX_F.y,t),lerp(-.622,AX_F.z,t));st.push(rod([-.088,.80,-.622],[.088,.80,-.622],.021,BLACK));
      for(const s of[-1,1])st.push(rod(F(s,-.07),F(s,.5),.0165,[0xc9a25a,.2,1,2]),rod(F(s,.42),F(s,1.03),.0235,paint),rod(F(s,.40),F(s,.43),.0255,BLACK),ball(F(s,-.07).toArray(),.0175,.008,.0175,paint,14,8));
      st.push(tube([F(-1,.47),[-.066,.705,-.722],[0,.72,-.728],[.066,.705,-.722],F(1,.47)],.0105,paint,24,8));
      st.push(lathe([[0,-.03],[.02,-.028],[.026,-.012],[.028,.012],[.026,.016]],[0,.90,-.625],[0,0,-1],BLACK,20),lathe([[0,.006],[.016,.005],[.025,0]],[0,.90,-.639],[0,0,-1],[0xfff6dc,.12,0],20))}
    else{
    for(const s of[-1,1])st.push(tube([[s*.05,.755,-.602],[s*.052,.60,-.665],[s*.053,.45,-.73],[s*.053,.34,-.80]],.0115,paint,24,10));
    st.push(...guard(-.62,.62,AX_F));for(const s of[-1,1])st.push(rod([s*.055,.34,-.80],[s*.031,.34+Math.cos(.55)*.35,-.80+Math.sin(.55)*.35],.0022,STEEL,.0022,6));
    // rack: a hoop of steel tube on struts from the axle
    const ry=.825;
    st.push(tube([[-.05,ry,-.70],[-.13,ry,-.735],[-.135,ry,-.93],[-.06,ry,-.965],[.06,ry,-.965],[.135,ry,-.93],[.13,ry,-.735],[.05,ry,-.70]],.0052,STEEL,40,6));for(const x of[-.075,0,.075])st.push(rod([x,ry,-.705],[x,ry,-.963],.004,STEEL,.004,8));
    for(const s of[-1,1])st.push(rod([s*.062,.35,-.80],[s*.128,ry,-.85],.0045,STEEL,.0045,8),rod([s*.05,ry,-.702],[s*.018,.90,-.565],.0045,STEEL,.0045,8));
    // lamp under the basket
    st.push(lathe([[0,-.03],[.02,-.028],[.03,-.012],[.033,.012],[.031,.016]],[0,.79,-.985],[0,0,-1],BLACK,20),lathe([[0,.006],[.02,.005],[.03,0]],[0,.79,-.999],[0,0,-1],[0xfff6dc,.12,0],20));
    // wicker: upright stakes and willow woven in front and behind
    { const N=40,sq=(a,k)=>{const c=Math.cos(a),s=Math.sin(a),e=.62;return[Math.sign(c)*Math.abs(c)**e*Bk.w*k,Math.sign(s)*Math.abs(s)**e*Bk.d*k]},R=rng(5),wic=(c,j=0)=>[c,.72,0,4],tones=K.wicker||[0xb98a4e,0xa97a40,0xc79a5c,0x9c6d38];
      for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,p=[];for(const t of[0,.5,1]){const[x,z]=sq(a,.80+.20*t);p.push([x,Bk.y+Bk.h*t,Bk.z+z])}st.push(tube(p,.0026,wic(K.stake||0x8d6231),2,3))}
      const rows=14;for(let r=0;r<rows;r++){const t=(r+.5)/rows,pt=[],o=r&1;for(let i=0;i<N*2;i++){const a=i/(N*2)*TAU,w=((i>>1)+o&1?1:-1)*(i&1?.0036:0),[x,z]=sq(a,.80+.20*t),l=Math.hypot(x,z);pt.push(V(x+x/l*w,Bk.y+Bk.h*t+(R()-.5)*.0012,Bk.z+z+z/l*w))}
        const c=new THREE.CatmullRomCurve3(pt,true),g=new THREE.TubeGeometry(c,N*2,.0056,4,true);st.push(dress(g,wic(tones[R()*4|0]),(x,y,z)=>.86+.25*Math.sin(x*310+z*270+r)*.5))}
      for(const ph of[0,Math.PI]){const pt=[];for(let i=0;i<150;i++){const a=i/150*TAU,[x,z]=sq(a,1),l=Math.hypot(x,z),b=a*26+ph;pt.push(V(x+x/l*Math.cos(b)*.0062,Bk.y+Bk.h+.004+Math.sin(b)*.0062,Bk.z+z+z/l*Math.cos(b)*.0062))}st.push(dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt,true),130,.0068,4,true),wic(K.wicker?.[ph?0:1]||(ph?0xb98a4e:0x9f7139))))}
      const fl=slab(Bk.w*1.6,.006,Bk.d*1.6,.05,wic(0x7a5429));fl.translate(0,Bk.y+.004,Bk.z);st.push(fl);
      for(const x of[-.07,.07]){st.push(tube([[x,Bk.y+.14,-.722],[x,Bk.y+.10,-.716],[x,Bk.y+.02,-.725]],.0055,SADDLE,8,6))} }
    }
    for(const g of bellParts(K.bell||BRASS))st.push(g);
    bake(put(st,parts,inner),'bars');
    scr.position.x=K.rough?.098:0;   // out of the way of the front tyre
    if(K.goods!==null)K.goods==='flowers'?flowers():natas();
    for(const a of arms){
      const{s,g,lev,piv}=a;g.position.copy(GR.at).setX(GR.at.x*s);g.rotation.set(0,0,0);
      // x of the group runs along the grip to the right on both sides, so the left hand is a plain mirror image
      const x=GR.dir.clone();x.y*=s;x.z*=s;const z=V(0,0,1).addScaledVector(x,-x.z).normalize(),y=z.clone().cross(x);g.quaternion.setFromRotationMatrix(m0.makeBasis(x,y,z));g.rotateX(GR.roll);a.roll=g.rotation.x;lev.position.copy(g.position);lev.quaternion.copy(g.quaternion);
      const h=a.h=put(handG(s),leather,g,false);if(s>0)bake(h,'hand');else if(baked?.hand?.length===nv*4){const o=h.geometry.attributes.aS.array;o.set(baked.hand);unseen(h.geometry,baked.hand);for(let i=0;i<o.length;i+=4)o[i]=255-o[i]}
      // a flat forged blade, hollow along the front, with a round end
      const bl=[[0,0,0],[.02,0,-.006],[.05,0,-.011],[.095,0,-.018],[.135,0,-.026],[.150,0,-.030]].map(p=>V(p[0]*s,p[1],p[2])),b=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bl),36,1,14);{const c=new THREE.CatmullRomCurve3(bl),p=b.attributes.position,q=V(0,0,0);for(let i=0;i<=36;i++){const t=i/36;c.getPointAt(t,q);const hh=lerp(.0098,.0066,smooth(0,.55,t)),w=lerp(.0052,.0036,t);for(let j=0;j<15;j++){const n=i*15+j,y=p.getY(n)-q.y,z=p.getZ(n)-q.z,x=p.getX(n)-q.x,e=Math.sign(y)*Math.abs(y)**.7;p.setXYZ(n,q.x+x*w,q.y+e*hh,q.z+z*w*(z<0?1-.45*(1-Math.abs(y)):1))}}b.computeVertexNormals()}
      put([dress(b,K.rough?BLACK:ALU),ball([s*.151,0,-.030],.0074,.0082,.0074,K.rough?BLACK:ALU,14,10),rod([0,-.012,0],[0,.0125,0],.0042,STEEL,.0042,6)],parts,piv,false);
    }
    shell();baked=null;api.kind=kind;G.emit('bike',kind);return kind};

  // ---- lying down. The outermost points of the bike (the frame with its rear wheel, and what turns with the bars) are all it takes to know how it comes to rest
  const hull=[[],[]],weight=[V(0,.50,.20),V(0,.72,-.72)],LIE={roll:1.3,pitch:0,turn:0,crank:0};let lies='';
  const shell=()=>{lies='';const all=[[],[]];for(const m of made){const p=m.geometry.attributes.position,front=m.parent===inner||m.parent===fw||m.parent===food;if(!p||!front&&m.parent!==root&&m.parent!==rw)continue;const o=m.parent===fw||m.parent===rw?m.parent.position:V(0,0,0);for(let i=0;i<p.count;i++)all[front?1:0].push([p.getX(i)+o.x,p.getY(i)+o.y,p.getZ(i)+o.z])}
    all.forEach((l,k)=>{const best=new Map;for(let i=0;i<420;i++){const y=1-2*(i+.5)/420,r=Math.sqrt(1-y*y),a=i*2.39996,x=Math.cos(a)*r,z=Math.sin(a)*r;let m=-1e9,w=0;for(let j=0;j<l.length;j++){const q=l[j],d=q[0]*x+q[1]*y+q[2]*z;if(d>m){m=d;w=j}}best.set(w,l[w])}hull[k]=[...best.values()]})};
  /** How far the lowest point of the bike is under the line its wheels stand on, when it is rolled, pitched and its bars turned this way. */
  const H=V(0,0,0),lowAt=(roll,pt,tn,cr)=>{const s=Math.sin(roll),c=Math.cos(roll),S=Math.sin(pt),C=Math.cos(pt);let l=1e9;const see=(x,y,z)=>{l=Math.min(l,(x*s+y*c)*C-z*S)};for(const q of hull[0])see(...q);qs.setFromAxisAngle(axis,tn);for(const q of hull[1]){H.set(...q).sub(HEAD).applyQuaternion(qs).add(HEAD);see(H.x,H.y,H.z)}for(const s of[-1,1])for(const k of[.08,.17])for(const m of[-.036,.036])see(s*k,BB.y+Math.cos(cr)*s*.165,BB.z+Math.sin(cr)*s*.165+m);return l};
  /** The bike comes to rest where its weight is lowest: on tyre, pedal and the end of the bars. side: 1 falls to its left. */
  const settle=side=>{const c0=-G.ride.crank%TAU,E=v=>{const s=Math.sin(v[0]*side),c=Math.cos(v[0]*side),S=Math.sin(v[1]),C=Math.cos(v[1]),l=lowAt(v[0]*side,v[1],v[2],v[3]);let e=0;weight.forEach((w,k)=>{H.copy(w);if(k)H.sub(HEAD).applyQuaternion(qs.setFromAxisAngle(axis,v[2])).add(HEAD);e+=((H.x*s+H.y*c)*C-H.z*S-l)*(k?6:15)});return e+v[2]*v[2]*.25+(v[3]-c0)**2*.05};
    let v=[1.1,0,.2*side,c0],e=E(v),st=[.2,.06,.3,.8];for(let i=0;i<60&&st[0]>.002;i++){let any=false;for(let k=0;k<4;k++)for(const d of[1,-1]){const u=v.slice();u[k]=clamp(u[k]+d*st[k],...[[.8,1.9],[-.2,.2],[-.75,.75],[-9,9]][k]);const x=E(u);if(x<e-1e-6){e=x;v=u;any=true}}if(!any)st=st.map(x=>x*.5)}
    LIE.roll=v[0]*side;LIE.pitch=v[1];LIE.turn=v[2];LIE.crank=v[3]-c0};
  /** A place on the bike, in the world: 'seat', or the bars so far from the middle (minus is left). */
  const place=(what,out)=>{if(what==='seat')out.set(0,.955,.20);else{const x=Math.abs(what),s=Math.sign(what)||1;if(x>.2)out.copy(arms[s>0?0:1].g.position).lerp(H.set(0,1.15,-.5),.1);else out.set(what,1.13,-.545);out.sub(HEAD).applyQuaternion(steer.quaternion).add(HEAD)}root.updateMatrix();return out.applyMatrix4(root.matrix)};

  // ---- motion
  const A=V(0,0,0),B=V(0,0,0),C=V(0,0,0),D=V(0,0,0),X=V(0,0,0),Y=V(0,0,0),Z=V(0,0,0),mx=new THREE.Matrix4,qs=new THREE.Quaternion;
  const aim=(o,a,b,up)=>{Z.copy(a).sub(b).normalize();X.crossVectors(up,Z).normalize();Y.crossVectors(Z,X);mx.makeBasis(X,Y,Z);o.quaternion.setFromRotationMatrix(mx);o.position.copy(a)};
  /** Middle joint of a limb of two bones from a to b, bent towards pole; into out. */
  const bend=(a,b,l1,l2,pole,out)=>{D.copy(b).sub(a);const d=Math.min(D.length(),l1+l2-.001);D.normalize();const k=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-k*k));Y.copy(pole).addScaledVector(D,-pole.dot(D)).normalize();return out.copy(a).addScaledVector(D,k).addScaledVector(Y,h)};
  const poleA=[V(.75,-1,.1),V(-.75,-1,.1)],poleK=[V(.12,.3,-1),V(-.12,.3,-1)],up2=V(0,1,.001),fwdUp=V(0,0,-1);
  let brake=0,ring=0,turn=0,pitch=0,tick=0,vib=0,jy=0,jv=0,jr=0,jw=0,sh=0,sv=0,lastY=0,grip=0,gripT=2;const inv=new THREE.Quaternion;
  const ding=()=>{ring=1};G.on('bell',ding);G.on('key',k=>{if(k==='KeyB')ding()});
  G.late.push(dt=>{
    const r=G.ride;root.visible=!(G.mode==='intro'||G.mode==='map'||G.mode==='load'||G.freeCamera);if(!root.visible||!kind)return;
    uSun.value=G.sunDir;brake+=((r.input.brake||r.input.ease&&r.v>.3?1:0)-brake)*(1-Math.exp(-dt*13));turn=clamp(r.steer*1.25,-.6,.6);pitch=Math.atan(r.grade);
    // the bike hangs from the wheels, but slides along the slope so the bars stay where the arms can reach them
    const sl=pitch*EYE_BAR*.85,sy=Math.sin(r.yaw),cy=Math.cos(r.yaw),wob=r.shake*Math.sin(G.time*41)*.05;vib=lerp(vib,r.bump,.6);
    root.position.set(r.pos.x-sy*sl,r.pos.y+sl*r.grade+r.bump*.35+vib*.9,r.pos.z-cy*sl);const down=r.fall?r.fall.tip:0,self=r.fall?.staged?!!r.fall.mounted:down<.35;if(r.fall){const k=kind+r.fall.side+r.crank;if(lies!==k){lies=k;settle(r.fall.side||1)}}root.rotation.set(pitch+LIE.pitch*down+vib*.35,r.yaw,r.lean*.62+wob+r.bump*.4+down*LIE.roll,'YXZ');if(down>.002)root.position.y-=lowAt(down*LIE.roll,LIE.pitch*down,LIE.turn*down,-r.crank%TAU+LIE.crank*down)-.004*down;for(const o of rider)o.visible=self;alone(!self);   // after a fall the bike lies on its side, without its rider
    // loose things follow late: springs driven by the jolts of the road, stronger at speed
    const h=Math.min(dt,.033),fast=Math.min(1,r.speed/12.5),jolt=clamp((r.bump-lastY)/Math.max(h,.004),-1.2,1.2);lastY=r.bump;jv+=(-jy*2600-jv*26-jolt*22)*h;jy=clamp(jy+jv*h,-.006,.006);jw+=(-jr*1900-jw*20+jolt*(Math.sin(G.time*7.3)*90)+r.steer*6)*h;jr=clamp(jr+jw*h,-.035,.035);
    const hum=Math.sin(G.time*97)*fast*.0007;uJolt.value.set(jr,jy+hum,jr*.5,jy*1.2+hum*2.5+Math.sin(G.time*31)*fast*.0012);food.position.y=jy*1.5+Math.max(0,hum)*1.5;food.rotation.z=jr;
    sv+=(-sh*190-sv*17-jolt*2.6)*h;sh=clamp(sh+sv*h,-.03,.03);
    steer.quaternion.setFromAxisAngle(axis,turn+r.wrench+r.harm.basket*.05+Math.sin(r.wheel)*r.harm.wheel*Math.min(1,r.speed/6)*.022+down*LIE.turn+vib*.9+Math.sin(G.time*23)*fast*.0025);uBar.value.copy(G.sunDir).applyQuaternion(inv.copy(root.quaternion).invert());
    if((gripT-=dt)<0){grip=1;gripT=2.5+Math.random()*5}grip=Math.max(0,grip-dt*1.6);steer.updateMatrix();inner.updateMatrix();
    rw.visible=Math.abs(r.lookX)>.8||!!r.fall;fw.rotation.x=-r.wheel%TAU;rw.rotation.x=fw.rotation.x;fw.rotation.y=r.harm.wheel*.10;uHarm.value.set(r.harm.basket,r.harm.scratch,r.harm.wheel);   // a bent rim wobbles as it turns
    const ca=-r.crank%TAU+LIE.crank*down;crank.rotation.x=ca;ring=Math.max(0,ring-dt*4);thumb.rotation.y=Math.sin(Math.min(1,ring*1.3)*Math.PI)*.7;
    for(let i=0;i<2;i++){const a=arms[i],s=a.s;a.h.morphTargetInfluences[0]=Math.max(smooth(0,.55,brake),.13*Math.sin(Math.PI*grip)*(i?1:.4)+Math.abs(jolt)*.03);a.g.rotation.x=a.roll+brake*.05+sh*1.2;a.piv.rotation.y=s*lerp(.13,-.02,brake);
      // wrist in bike coordinates, then shoulder and elbow
      a.g.updateMatrix();B.copy(a.wrist).applyMatrix4(a.g.matrix).applyMatrix4(inner.matrix).applyMatrix4(steer.matrix);A.set(s*.185,1.37+sh+Math.sin(G.time*1.7)*.003,.235);D.copy(B).sub(A);const far=D.length()-(UA+FA-.03);if(far>0)A.addScaledVector(D,far/(far+UA+FA-.03));bend(A,B,UA,FA-.012,poleA[i],C);
      aim(a.upper,A,C,up2);aim(a.fore,C,B,up2);
      // pedal, ankle, knee
      const sn=Math.sin(ca)*s,cs=Math.cos(ca)*s;B.set(s*.125,BB.y+cs*.165,BB.z+sn*.165);pedals[i].position.copy(B);const tip=-.12-.22*sn;pedals[i].rotation.x=tip*.6;a.shoe.position.set(B.x,B.y+.04,B.z+.035);a.shoe.rotation.set(tip*.6,-s*.06,0);
      B.set(s*.115,B.y+.10,B.z+.10);A.set(s*.095,.965,.30);bend(A,B,TH,SH-.02,poleK[i],C);aim(a.leg[0],A,C,fwdUp);aim(a.leg[1],C,B,fwdUp)}
    if((tick+=dt)>.16){tick=0;draw()}
  });
  Object.assign(api,{place,low:lowAt,lie:LIE,hull,root,steer:inner,front:fw,rear:rw,load:food,screen:cv,bakes,rider,set:fit,parts:()=>made});G.bike=api;
  await fit(G.params.get('bike')||stored());
}
/** Waxed cotton or denim: a woven bump and a little wear. */
function cloth(twill){const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),d=x.createImageData(S,S),R=rng(twill+3);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const w=twill?Math.sin((i+j)*TAU/8)*.5+Math.sin(i*TAU/4)*.2:(Math.sin(i*TAU/4)*(j&2?1:-1))*.4,v=150+w*50+(R()-.5)*50,k=(j*S+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255}x.putImageData(d,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);t.anisotropy=8;const m=t.clone();m.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:m,bumpMap:t,bumpScale:.6,roughness:.88,metalness:0,side:THREE.DoubleSide})}
