// Starts the city. Query string for testing: ?x=&z=&yaw=&pitch=&y=&up= or &at=x,z[,height] (nearest street, &rev to face back) &spot= (a postcard, see spot.js) &still=1&only=a,b&skip=a,b
import * as THREE from 'three';
import {World} from './world.js';
import {Streams} from './stream.js';
import {makeCity} from './city.js';
import {Ride} from './ride.js';
import {MODULES} from './modules.js';
import {makePost} from './post.js';
import {air,sunMap,mood} from './air.js';
import {lean,recover,whereWas,howLight} from './lean.js';
import {PHONE,big} from './lib.js';
import {readSpot,goTo} from './spot.js';
const P=new URLSearchParams(location.search),still=P.has('still'),num=(k,d)=>P.has(k)?+P.get(k):d;
const light=still?{lite:0}:howLight(PHONE),lite=P.has('lite')?num('lite',1):light.lite;
const plain=()=>{if(lite)return true;try{return JSON.parse(localStorage.getItem('porto.quality'))==='low'}catch{return false}};
const canvas=document.getElementById('view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:!!(P.has('plain')||plain()),powerPreference:'high-performance',preserveDrawingBuffer:still});
renderer.setPixelRatio(still?num('ratio',1):Math.min(devicePixelRatio,lite?1.25:1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
const scene=new THREE.Scene,camera=new THREE.PerspectiveCamera(68,1,.16,16000);
const ev={};
/** Everything modules may use. See MODULES.md. */
const G=window.G={THREE,scene,camera,renderer,canvas,params:P,still,tick:[],late:[],streams:new Streams(scene),world:new World,mode:'load',time:0,touch:PHONE,lite,light,
  on:(k,f)=>(ev[k]??=[]).push(f),emit:(k,d)=>{for(const f of ev[k]||[])f(d)}};
G.far=lite?1200:G.touch?2200:9000;G.start=[-150,545];
G.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;   // no tumbling view for those who asked for less motion
const ride=G.ride=new Ride(G);if(!still){G.back=whereWas();recover(G)}G.spot=G.back?null:readSpot(P);
function size(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',size);size();
async function sky(){
  const L=new THREE.TextureLoader(),[light,img]=await Promise.all([L.loadAsync('tex/light.webp'),L.loadAsync(big('tex/sky.webp'))]);
  // the light of the sky, kept as a picture: brightness up to 12, to the power 1/2.2 (pipeline/06_web.py)
  const w=light.image.width,h=light.image.height,cv=new OffscreenCanvas(w,h),q=cv.getContext('2d',{willReadFrequently:true});q.drawImage(light.image,0,0);
  const px=q.getImageData(0,0,w,h).data,lut=Uint16Array.from({length:256},(_,i)=>THREE.DataUtils.toHalfFloat(12*(i/255)**2.2)),d=new Uint16Array(px.length);for(let i=0;i<px.length;i+=4){const a=px[i],b=px[i+1],e=px[i+2],g=a*.3+b*.55+e*.15;d[i]=lut[Math.min(255,Math.round(g+(a-g)*.8+2))];d[i+1]=lut[Math.round(g+(b-g)*.8)];d[i+2]=lut[Math.max(0,Math.round(g+(e-g)*.7))];d[i+3]=15360}   // less blue than the sky itself: warm walls bounce into the shade
  const hdr=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.HalfFloatType);hdr.colorSpace=THREE.LinearSRGBColorSpace;hdr.minFilter=hdr.magFilter=THREE.LinearFilter;hdr.flipY=true;light.dispose();
  // where the sun stands in the photograph; turn the sky so it is in the south-west, over the river mouth
  const phi=(.613-.5)*2*Math.PI,el=.40,dir=new THREE.Vector3(Math.cos(phi),0,Math.sin(phi));   // it hides behind the low clouds there; ours stands a little higher, in the gap above them
  const want=Math.atan2(.75,-.66),turn=want-Math.atan2(dir.z,dir.x);
  dir.set(Math.cos(want)*Math.cos(el),Math.sin(el),Math.sin(want)*Math.cos(el));G.sunDir=dir;air(dir);
  hdr.mapping=THREE.EquirectangularReflectionMapping;hdr.needsUpdate=true;const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(hdr).texture;scene.environmentRotation.y=turn;scene.environmentIntensity=.58;hdr.dispose();
  img.colorSpace=THREE.SRGBColorSpace;img.wrapS=THREE.RepeatWrapping;img.anisotropy=4;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{t:{value:img},turn:{value:turn},haze:mood.haze,night:sunMap.uNight,cloud:mood.cloud,sun:{value:dir}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);}',
    fragmentShader:`varying vec3 d;uniform sampler2D t;uniform float turn;uniform vec3 haze,sun;uniform float night,cloud;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(d);float a=atan(n.z,n.x)-turn;float v=.5-asin(n.y)/3.14159265;vec2 uv=vec2(fract(a/6.2831853+.5),1.-v*2048./1100.);vec2 e=vec2(dFdx(uv.x),dFdy(uv.x));if(abs(e.x)>.5||abs(e.y)>.5)e=vec2(0.);vec3 c=textureGrad(t,uv,vec2(e.x,dFdx(uv.y)),vec2(e.y,dFdy(uv.y))).rgb;float g=dot(c,vec3(.3,.55,.15));c*=1.25+3.2*g*g*g;float k=max(dot(n,sun),0.);vec3 hz=haze+vec3(.95,.48,.15)*pow(k,6.);c=mix(hz,c,smoothstep(-.02,.24,n.y));c+=vec3(1.,.72,.42)*(pow(k,24.)*.55+pow(k,160.)*1.6)+vec3(60.,46.,30.)*smoothstep(.99978,.9999,k);
if(cloud>0.){vec2 q=n.xz/(max(n.y,0.)+.22);float m=vn(q*.9)*.5+vn(q*2.1+3.)*.3+vn(q*4.7+9.)*.2;vec3 o=haze*mix(1.18,.72,smoothstep(.25,.8,m));c=mix(c,mix(haze*.95,o,smoothstep(.0,.3,n.y)),smoothstep(0.,.75,cloud)*mix(.86,1.,cloud));}
if(night>0.){vec3 o=mix(vec3(.030,.030,.042),vec3(.004,.007,.018),smoothstep(-.02,.55,n.y));o+=vec3(.05,.028,.012)*exp(-max(n.y,0.)*9.);vec2 q=vec2(atan(n.z,n.x)*180.,asin(n.y)*200.),g=floor(q);float s=h(g);vec2 e=fract(q)-.5-(vec2(h(g+7.),h(g+13.))-.5)*.6;o+=vec3(.8,.88,1.)*step(.985,s)*smoothstep(.16,.02,length(e*vec2(cos(asin(n.y)),1.)))*(.2+1.2*h(g+3.))*smoothstep(.03,.3,n.y);c=mix(c,o+c*.006,night);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));dome.frustumCulled=false;dome.renderOrder=-1000;scene.add(dome);G.dome=dome;
  scene.add(G.hemi=new THREE.HemisphereLight(0xdfe6f0,0xa8886a,.26));   // light bounced between warm façades
  scene.fog=new THREE.FogExp2(0xc3d2dc,.00021);
  const sun=G.sun=new THREE.DirectionalLight(0xffcb92,8.2);sun.castShadow=true;const s=sun.shadow;s.mapSize.setScalar(lite?1024:G.touch?1536:4096);const r=G.shadowR=G.touch?62:95;Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r,near:10,far:900});s.bias=-.0006;s.normalBias=G.touch?.11:.08;s.radius=2.2;scene.add(sun,sun.target);
}
const tmp=new THREE.Vector3;
/** One picture: with all the film work, or plain on the lowest setting. */
G.post=P.has('plain')?null:makePost(G);G.film=!plain();
const draw=()=>{if(G.post?.on&&G.film)G.post.render();else renderer.render(scene,camera)};
/** What the rider sees now, as a picture of its own size on a new canvas. The page keeps no copy of what it draws, so everything happens at once, and the screen gets its own picture back before anybody sees it. */
G.photo=(w,h)=>{const r=renderer.getPixelRatio(),s=renderer.getSize(new THREE.Vector2),shape=(x,y,k)=>{renderer.setPixelRatio(k);renderer.setSize(x,y,false);camera.aspect=x/y;camera.updateProjectionMatrix()},c=document.createElement('canvas');c.width=w;c.height=h;
  try{shape(w,h,1);draw();draw();c.getContext('2d').drawImage(canvas,0,0)}finally{shape(s.x,s.y,r);draw()}return c};   // twice: wet streets mirror the picture before
/** Keep the shadow square around the rider, in steps of one shadow texel so edges do not crawl. */
G.aimSun=(p,f)=>{const s=G.sun,c=s.shadow.camera,k=G.shadowR*2/s.shadow.mapSize.x;tmp.copy(p).addScaledVector(f,G.shadowR*.6);tmp.y=p.y;const e=new THREE.Matrix4().lookAt(G.sunDir,new THREE.Vector3,new THREE.Vector3(0,1,0)),inv=e.clone().invert();tmp.applyMatrix4(inv);tmp.x=Math.round(tmp.x/k)*k;tmp.y=Math.round(tmp.y/k)*k;tmp.applyMatrix4(e);s.target.position.copy(tmp);s.position.copy(tmp).addScaledVector(G.sunDir,450);s.target.updateMatrixWorld();sunMap.shC.value.set(tmp.x,tmp.z,G.shadowR)};
const only=P.get('only')?.split(','),skip=[...P.get('skip')?.split(',')||[],...lite>1?['clutter','river','people','traffic','riverside','foz','ribeira','green']:lite?['clutter','river']:[]];   // what a light city does without
(async()=>{
  const bar=v=>G.emit('progress',v);
  const early=MODULES.filter(m=>m.early&&!(only&&!only.includes(m.name))&&!skip.includes(m.name)),rest=MODULES.filter(m=>!m.early&&!(only&&!only.includes(m.name))&&!skip.includes(m.name));
  const run=async l=>{for(const m of l)try{const k=await import(m.src);const had=new Set(scene.children);await k.init(G);if(m.fixed)for(const o of scene.children)if(!had.has(o))lean(o)}catch(e){console.error('module '+m.name,e)}};
  await run(early);
  await Promise.all([G.world.load(v=>bar(v*.5)),sky()]);await makeCity(G);bar(.7);
  // with the opening flight ahead, what only matters on the street waits until the start button shows (or the ride begins)
  const wait=still||P.has('nointro')||G.back||!early.some(m=>m.name==='ui')?[]:rest.filter(m=>m.late);
  await run(rest.filter(m=>!wait.includes(m)));G.world._walls(G.noWall);
  let asked=false;const others=async()=>{if(asked)return;asked=true;await Promise.all(wait.map(m=>run([m])));G.allIn=true};G.on('open',others);G.on('start',others);
  if(G.spot)goTo(G,G.spot);else if(P.has('at')){const[a,b,y]=P.get('at').split(',').map(Number);ride.dock(a,b,y);if(P.has('rev'))ride.yaw+=Math.PI}else if(P.has('x'))ride.place(num('x',0),num('z',0),0,num('ry',undefined));else if(G.back){ride.place(G.back.x,G.back.z,G.back.yaw,G.back.y+.8)}else ride.dock(...G.start);if(P.has('yaw'))ride.yaw=num('yaw',0);
  bar(.8);G.mode='ride';G.emit('ready');
  const fwd=new THREE.Vector3;
  const freecam=()=>{if(!P.has('y')&&!P.has('up'))return;const g=G.world.heightAt(ride.pos.x,ride.pos.z);camera.position.set(ride.pos.x,P.has('y')?num('y',0):g+num('up',0),ride.pos.z);camera.rotation.set(num('pitch',0),ride.yaw,0,'YXZ');camera.updateMatrixWorld()};
  const frame=(dt,ms)=>{G.time+=dt;if(G.mode==='ride')ride.update(dt);for(const f of G.tick)f(dt,G);if(!G.freeCamera){ride.camera(camera,dt);if(still){if(P.has('pitch'))camera.rotation.x=num('pitch',0);freecam()}}
    for(const f of G.late)f(dt,G);const p=G.focus||camera.position;const busy=G.streams.update(p.x,p.z,ms);camera.getWorldDirection(fwd);fwd.y=0;fwd.normalize();G.aimSun(camera.position,fwd);return busy};
  if(still){let t0=performance.now(),q=0;while(performance.now()-t0<num('wait',60)*1000){const b=frame(1/30,200);await new Promise(r=>setTimeout(r,10));q=b?0:q+1;if(q>4)break}
    if(P.has('v')){ride.speed=ride.v=num('v',0);G.rush=1}frame(1/30,50);draw();frame(1/30,50);if(P.has('v'))ride.speed=num('v',0);draw();const nfo=G.post?.info||{tris:renderer.info.render.triangles,calls:renderer.info.render.calls};window.__ready={...nfo,pos:ride.pos.toArray(),ms:Math.round(performance.now()-t0)};return}
  // after a hard fall the edges of the picture go dark for a moment
  const hurt=document.createElement('div');hurt.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(12,8,6,.55) 0%,rgba(12,8,6,1) 78%)';canvas.after(hurt);let dark=0;const dim=()=>{const v=ride.fall?.black||0;if(v!==dark)hurt.style.opacity=dark=v};
  let last=performance.now(),odd=0;const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000)*(G.pace||1);last=t;frame(dt,G.mode==='ride'||G.mode==='fly'?4:12);if(G.touch){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=!!(odd^=1)}draw();dim();G.emit('frame',dt)};requestAnimationFrame(loop);window.__ready={};
})().catch(e=>{console.error(e);G.emit('fail',e)});
if(!still){const K={},m=e=>{const d=e.type==='keydown';if(e.target.closest?.('input,textarea'))return;K[e.code]=d;const I=ride.input;I.go=K.KeyW||K.ArrowUp?1:0;I.brake=K.KeyS||K.ArrowDown?1:0;I.turn=(K.KeyA||K.ArrowLeft?1:0)-(K.KeyD||K.ArrowRight?1:0);I.boost=K.ShiftLeft||K.ShiftRight?1:0;if(d&&/Arrow|Space/.test(e.code))e.preventDefault();if(d&&!e.repeat)G.emit('key',e.code)};addEventListener('keydown',m);addEventListener('keyup',m);addEventListener('blur',()=>{for(const k in K)K[k]=false;Object.assign(ride.input,{go:0,brake:0,turn:0,boost:0})});
  /** Turn the rider's head. All the way round while taking in the view, else as far as a neck goes. */
  const lookBy=G.lookBy=(x,y)=>{const c=THREE.MathUtils.clamp;ride.lookX=G.gaze?ride.lookX+x:c(ride.lookX+x,-2.6,2.6);ride.lookY=c(ride.lookY+y,-.9,1.2)};
  let drag=false,back=0;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){drag=true;canvas.setPointerCapture(e.pointerId)}});addEventListener('pointerup',()=>{drag=false;back=1.2});canvas.addEventListener('pointermove',e=>{if(!drag||G.mode!=='ride')return;lookBy(-e.movementX*.003,-e.movementY*.003)});
  G.tick.push(dt=>{if(!drag&&!G.gaze&&(back-=dt)<0&&ride.speed>1){const k=Math.exp(-dt*2.5);ride.lookX*=k;ride.lookY*=k}})}
