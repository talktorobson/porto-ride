// Finding the way: route, turn banner, and the soft chevrons on the ground ahead.
import {el,arrow,icon,into,metres,minutes,fit,brief} from './shell.js';
export function makeNav(G,U){const T=G.THREE,W=G.world,ride=G.ride,ban=el('span','turn','<span class="ar"></span><span class="tx"><b></b><i></i></span>');U.hud.turns(ban);const ar=ban.querySelector('.ar'),big=ban.querySelector('b'),small=ban.querySelector('i');
  const N={route:null,goal:null,at:0,mode:'flat'};
  // ribbon
  const M=64,pos=new Float32Array(M*6),along=new Float32Array(M*4),idx=[];for(let i=0;i<M-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const geo=new T.BufferGeometry;geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('q',new T.BufferAttribute(along,2).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12,uniforms:{t:{value:0},from:{value:0}},vertexShader:'attribute vec2 q;varying vec2 k;void main(){k=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 k;uniform float t,from;void main(){float d=k.y-from,s=abs(k.x);float c=fract((k.y-t*2.6+s*.95)/3.4),w=fwidth((k.y+s*.95)/3.4)+.012;float chev=smoothstep(.0,w,c)*smoothstep(.36+w,.36,c)*smoothstep(1.,.86,s);float glow=smoothstep(1.,.1,s)*.2;float fade=smoothstep(3.5,9.,d)*smoothstep(88.,48.,d);vec3 col=mix(vec3(.16,.42,.86),vec3(1.),chev);gl_FragColor=vec4(col,(chev*.86+glow)*fade);
#include <colorspace_fragment>
}`});const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;G.scene.add(mesh);
  // flag at the goal
  const pin=new T.Group,blue=new T.MeshStandardMaterial({color:0x2a62c4,roughness:.5,emissive:0x16387a,emissiveIntensity:.5}),white=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,emissive:0xffffff,emissiveIntensity:.25});const ball=new T.Mesh(new T.SphereGeometry(.62,24,16),blue),cone=new T.Mesh(new T.ConeGeometry(.5,1.5,24),blue),eye=new T.Mesh(new T.SphereGeometry(.27,16,12),white),ring=new T.Mesh(new T.RingGeometry(1.1,1.35,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false}));ball.position.y=3.3;cone.rotation.x=Math.PI;cone.position.y=2.35;eye.position.set(0,3.35,.44);pin.add(ball,cone,eye,ring);pin.visible=false;G.scene.add(pin);
  const P=(d,o)=>{const r=N.route,D=r.d;d=Math.max(0,Math.min(r.dist,d));let i=Math.min(o.i|0,D.length-2);while(i>0&&D[i]>d)i--;while(i<D.length-2&&D[i+1]<d)i++;o.i=i;const f=(d-D[i])/(D[i+1]-D[i]||1),p=r.p;o.x=p[i*3]+(p[i*3+3]-p[i*3])*f;o.y=p[i*3+1]+(p[i*3+4]-p[i*3+1])*f;o.z=p[i*3+2]+(p[i*3+5]-p[i*3+2])*f;return o};
  const A={i:0},B={i:0},C={i:0};let laid=-99;
  const lay=()=>{laid=N.at;const n0=Math.floor(N.at/1.5)*1.5;let lx=0,lz=0;for(let i=0;i<M;i++){const d=n0+i*1.5,e=Math.min(d,N.route.dist);P(e-2.4,A);P(e+2.4,B);P(e,C);const x=(A.x+B.x+C.x*2)/4,z=(A.z+B.z+C.z*2)/4,y=(A.y+B.y+C.y*2)/4;let dx=B.x-A.x,dz=B.z-A.z;const l=Math.hypot(dx,dz);if(l>.01){dx/=l;dz/=l;lx=dx;lz=dz}else{dx=lx;dz=lz}const w=d>N.route.dist?0:.62;
      for(let s=0;s<2;s++){const e=s?w:-w,X=x-dz*e,Z=z+dx*e,k=(i*2+s)*3;pos[k]=X;pos[k+1]=W.surfaceAt(X,Z,y+1).y+.17;pos[k+2]=Z;along[(i*2+s)*2]=s?1:-1;along[(i*2+s)*2+1]=d}}geo.attributes.position.needsUpdate=geo.attributes.q.needsUpdate=true};
  /** Where on the route is this point: [distance along, distance from]. */
  const seek=(x,z,a,b)=>{const r=N.route,D=r.d,p=r.p;let bd=1e9,at=0;for(let i=0;i<D.length-1;i++){if(D[i+1]<a)continue;if(D[i]>b)break;const ax=p[i*3],az=p[i*3+2],dx=p[i*3+3]-ax,dz=p[i*3+5]-az,L=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/L;t=t<0?0:t>1?1:t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z)+Math.max(0,Math.abs(p[i*3+1]-ride.pos.y)-6)*2;if(d<bd){bd=d;at=D[i]+(D[i+1]-D[i])*t}}return[at,bd]};
  let lost=0,asking=false,t1=0,last='';
  N.set=(route,goal,mode)=>{N.route=route;N.goal=goal;N.mode=mode;N.at=0;lost=0;last='';t1=0;A.i=B.i=C.i=0;const e=route.p.length-3,x=route.p[e],z=route.p[e+2];pin.position.set(x,W.surfaceAt(x,z,route.p[e+1]+1).y,z);pin.visible=mesh.visible=true;laid=-99;U.hud.way(true)};
  N.clear=()=>{N.route=N.goal=null;pin.visible=mesh.visible=false;U.hud.way(false)};
  N.again=async()=>{if(asking||!N.goal)return;asking=true;const g=N.goal,p=ride.pos,r=await U.atlas.route([p.x,p.z,p.y],[g.x,g.z],N.mode);asking=false;if(r&&N.goal===g){N.set(r,g,N.mode)}lost=0};
  N.say=()=>{const r=N.route;if(!r)return'';const s=r.steps.find(q=>q.d>N.at+3),left=r.dist-N.at;let a,b,c=[`${metres(left)}, ${minutes(r.secs*left/r.dist)} to ${N.goal.name}`,`${metres(left)} to ${N.goal.name}`,`${metres(left)}, ${minutes(r.secs*left/r.dist)}`];if(!s){a=icon.flag;b=left<30?'Just here':`In ${metres(left)}`;c=[N.goal.name,brief(N.goal.name)]}else{const d=s.d-N.at,turn=s.dir==='back'?'turn around':s.dir;if(d>230){a=icon.up;b=`Straight on ${metres(d)}`}else{a=arrow(s.dir);if(s.dir!=='back')c=[into(s.name),into(brief(s.name))];b=d<18?turn[0].toUpperCase()+turn.slice(1):`In ${metres(d)} ${turn}`}}
    // facing the wrong way: say so first
    P(N.at,A);P(N.at+9,B);const y=Math.atan2(-(B.x-A.x),-(B.z-A.z))-ride.yaw;if(left>25&&Math.cos(y)<-.45){a=icon.back;b='Turn around';c=[`to ${N.goal.name}`]}
    if(a!==last){last=a;ar.innerHTML=a}fit(big,b,b.replace(' slight',''));fit(small,...c);return b};
  N.tick=dt=>{if(!N.route)return;mat.uniforms.t.value+=dt;ring.scale.setScalar(1+.25*Math.sin(G.time*2.4));eye.parent.rotation.y=Math.atan2(G.camera.position.x-pin.position.x,G.camera.position.z-pin.position.z);
    if((t1-=dt)>0)return;t1=.12;const p=ride.pos,r=N.route;let[a,d]=seek(p.x,p.z,N.at-25,N.at+70);if(d>18){const[a2,d2]=seek(p.x,p.z,0,r.dist);if(d2<d-6){a=a2;d=d2}}
    if(d<30){N.at=a;lost=0}else if((lost+=.12)>1.6&&!asking&&ride.speed>.5){N.again();return}
    mat.uniforms.from.value=N.at;if(Math.abs(N.at-laid)>2.9)lay();N.say();
    if(r.dist-N.at<13&&Math.hypot(p.x-pin.position.x,p.z-pin.position.z)<16){const g=N.goal;N.clear();U.toast('You have arrived',g.name===r.end?`${g.name}. Put a foot down and look around.`:`${g.name}, on ${r.end}.`);G.sound?.play?.('arrive');G.emit('arrive',g)}};
  /** Route on a canvas already in metres. */
  N.line=(q,k,r=N.route)=>{if(!r)return;const p=r.p;q.beginPath();q.moveTo(p[0],p[2]);for(let i=3;i<p.length;i+=3)q.lineTo(p[i],p[i+2]);q.lineJoin=q.lineCap='round';q.strokeStyle='#fff';q.lineWidth=9/k*N.dpr;q.stroke();q.strokeStyle='#2a62c4';q.lineWidth=5.5/k*N.dpr;q.stroke()};N.dpr=Math.min(2,devicePixelRatio||1);
  N.pin=pin;return N}
