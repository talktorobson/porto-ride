// The light and the weather: golden evening (what the city was made for), clouds, rain, and night with street lamps. Chosen in the pause menu, kept for the next ride; ?sky=rain for testing.
import {sunMap,mood} from '../air.js';
import {rng} from '../lib.js';
export const SKIES={
  evening:{name:'Evening',sun:8.2,tint:0xffcb92,env:.58,hemi:[0xdfe6f0,0xa8886a,.26],fog:0xc3d2dc,haze:.00021,expo:.96,wet:0,cloud:0,night:0,rays:1},
  cloudy:{name:'Cloudy',sun:.9,tint:0xf4f4ff,env:.62,hemi:[0xe6ebf2,0x9a948c,2.5],fog:0xc6cacc,haze:.00034,expo:1,wet:0,cloud:.8,night:0,rays:0},
  rain:{name:'Rain',sun:.35,tint:0xe8eeff,env:.42,hemi:[0xd2dae4,0x7d7a76,1.75],fog:0x9ba2a7,haze:.0011,expo:.98,wet:1,cloud:1,night:0,rays:0},
  night:{name:'Night',sun:.32,tint:0x9db8ff,env:.035,hemi:[0x64789c,0x5a4634,.85],fog:0x0e1420,haze:.0004,expo:1.35,wet:.25,cloud:0,night:1,rays:0}};
/** Where the light of a street lamp hangs: metres forward, metres up, how strong. */
const HEAD={post:[0,3.5,1],twin:[0,3.9,1.5],lampnew:[.74,5.2,1.25],mast:[1.78,9,2.6],wall:[.45,-.1,.9]};
export function init(G){
  const {THREE,scene}=G,cam=G.camera,lamps=new Map(),touch=G.touch;let now='evening';
  /** Every lamp that is set up says where it stands; js/mods/street.js calls this. */
  G.lampAt=(k,x,y,z,yaw)=>{const h=HEAD[k];if(!h)return;const X=x+Math.sin(yaw)*h[0],Z=z+Math.cos(yaw)*h[0],c=Math.floor(X/40)+','+Math.floor(Z/40);let l=lamps.get(c);if(!l)lamps.set(c,l=new Map);l.set(Math.round(X*2)+','+Math.round(Z*2),[X,y+h[1],Z,h[2]])};
  const near=(x,z,r)=>{const o=[],n=Math.ceil(r/40),a=Math.floor(x/40),b=Math.floor(z/40);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const l=lamps.get((a+i)+','+(b+j));if(l)for(const p of l.values()){const d=Math.hypot(p[0]-x,p[2]-z);if(d<r)o.push([d,p])}}return o.sort((p,q)=>p[0]-q[0])};
  // ---- rain: streaks in a box that travels with the rider, one draw call
  let rain=null;const fall={t:{value:0},eye:{value:new THREE.Vector3},vel:{value:new THREE.Vector3},k:{value:1}};
  const makeRain=()=>{const n=touch?1300:2600,r=rng(5),p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=r()*24,y=r()*14,z=r()*24;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}
    const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('end',new THREE.BufferAttribute(e,1));
    rain=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:fall,vertexShader:`attribute float end;uniform float t;uniform vec3 eye,vel;varying float a;
void main(){vec3 v=vec3(1.1,-9.5,.5),B=vec3(24.,14.,24.),p=mod(position+v*t-eye+B*.5,B)-B*.5;float d=length(p.xz);a=smoothstep(.7,2.,d)*(1.-smoothstep(7.,12.,d))*(1.-end*.75);p+=(v-vel)*-.032*end;gl_Position=projectionMatrix*viewMatrix*vec4(p+eye,1.);}`,
      fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.74,.79,.84,a*.34);}'}));rain.frustumCulled=false;rain.renderOrder=50;scene.add(rain)};
  // ---- night: the nearest lamps light the street, those further off only shine
  let pool=null,glow=null,head=null;const N=touch?3:6,G0=touch?180:400,R0=touch?150:260;
  const makeNight=()=>{pool=Array.from({length:N},()=>{const l=new THREE.PointLight(0xffb566,0,24,1.7);scene.add(l);return l});
    head=new THREE.SpotLight(0xfff1d6,0,34,.42,.65,1.5);scene.add(head,head.target);
    const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(G0*3),3).setUsage(THREE.DynamicDrawUsage));
    glow=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:600}},vertexShader:'uniform float h;varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-smoothstep(90.,250.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=clamp(h*1.5/-p.z,3.,150.);}',fragmentShader:'varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(vec3(1.,.66,.32)*(pow(a,2.5)*.5+smoothstep(.80,.95,a)*5.)*f,1.);}'}));glow.frustumCulled=false;glow.onBeforeRender=()=>{glow.material.uniforms.h.value=G.renderer.domElement.height*.55};scene.add(glow)};
  let lx=1e9,lz=1e9,due=0,noise=null;
  const place=()=>{const P=cam.position,l=near(P.x,P.z,R0),A=glow.geometry.attributes.position,n=Math.min(G0,l.length);for(let i=0;i<n;i++)A.setXYZ(i,...l[i][1].slice(0,3));A.needsUpdate=true;glow.geometry.setDrawRange(0,n);
    // the ones ahead count as nearer
    const fx=-Math.sin(G.ride.yaw),fz=-Math.cos(G.ride.yaw),q=l.slice(0,24).sort((a,b)=>{const s=o=>o[0]-.55*((o[1][0]-P.x)*fx+(o[1][2]-P.z)*fz);return s(a)-s(b)}).slice(0,N),free=pool.filter(k=>!q.some(o=>o[1]===k.userData.p));
    for(const o of q)if(!pool.some(k=>k.userData.p===o[1])){const k=free.pop();if(!k)break;k.userData.p=o[1];k.userData.i=0;k.position.set(o[1][0],o[1][1]-.25,o[1][2])}};
  const sound=on=>{const s=G.sound,c=s?.context,V=s?.voices;if(!c||!V?.ready)return;if(!noise){if(!on)return;const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();b.buffer=V.buf.pink;b.loop=true;f.type='highpass';f.frequency.value=900;g.gain.value=0;b.connect(f).connect(g).connect(V.air);b.start();noise=g.gain}noise.setTargetAtTime(on?.34:0,c.currentTime,.6)};
  G.setSky=k=>{const s=SKIES[k]?k:'evening',S=SKIES[s];now=G.sky=s;const sun=G.sun;sun.intensity=S.sun;sun.color.set(S.tint);scene.environmentIntensity=S.env;if(G.hemi){G.hemi.color.set(S.hemi[0]);G.hemi.groundColor.set(S.hemi[1]);G.hemi.intensity=S.hemi[2]}
    scene.fog.color.set(S.fog);scene.fog.density=S.haze;G.rays=S.rays;if(G.post)G.post.exposure.value=S.expo;G.renderer.toneMappingExposure=.86*S.expo/.96;sunMap.uWet.value=S.wet;sunMap.uNight.value=S.night;mood.cloud.value=S.cloud;mood.haze.value.set(S.fog);
    if(S.wet>.9&&!rain)makeRain();if(rain)rain.visible=S.wet>.9;if(S.night&&!pool)makeNight();if(pool){glow.visible=head.visible=!!S.night;head.intensity=S.night?70:0;for(const l of pool){l.visible=!!S.night;if(!S.night)l.intensity=0}lx=1e9}};
  const old=new THREE.Vector3;
  G.late.push(dt=>{
    if(rain?.visible){fall.t.value=(fall.t.value+dt)%2400;fall.eye.value.copy(cam.position);const r=G.ride;fall.vel.value.set(-Math.sin(r.yaw)*r.speed,0,-Math.cos(r.yaw)*r.speed)}
    if((due-=dt)<0){due=1;sound(now==='rain');lx=1e9}
    if(now!=='night'||!pool)return;const P=cam.position;if(Math.hypot(P.x-lx,P.z-lz)>4||G.still){lx=P.x;lz=P.z;place()}
    for(const l of pool){const p=l.userData.p;if(!p)continue;l.userData.i=G.still?1:Math.min(1,l.userData.i+dt*1.6);l.intensity=44*p[3]*l.userData.i}
    const r=G.ride,fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw);head.position.set(r.pos.x+fx*.7,r.pos.y+.95,r.pos.z+fz*.7);head.target.position.set(r.pos.x+fx*11,r.pos.y-.2,r.pos.z+fz*11)});
  let k='evening';try{k=JSON.parse(localStorage.getItem('porto.sky'))||k}catch{}
  G.setSky(G.params.get('sky')||k)}
