// A paper airplane to throw from high places. It glides like a real one: height turns into speed, the breeze from the sea lifts it where it meets a hill, and the smoke of the chestnut stoves carries it up.
// G.plane: open() shows where to throw from, throw(place) flies. While it is in the air G.mode is 'fly' and the rider's place moves along under it, so the city around it is alive.
import * as THREE from 'three';
import {clamp,lerp,smooth} from '../lib.js';
import {el,esc,metres,store} from './ui/shell.js';
import {hoodAt} from './ui/data.js';
/** name, words after a flight, x, z, height above the ground, where it looks. deck: on the bridge near there, a deck higher than this. */
export const PLACES=[{k:'clerigos',name:'Clérigos tower',x:-292,z:6,up:64,to:[90,640]},{k:'luis',name:'Ponte Luiz I',x:115,z:600,deck:50,up:2.4,to:[-700,640]},{k:'pilar',name:'Serra do Pilar',x:285,z:774,up:17,to:[-420,860]},{k:'arrabida',name:'Ponte da Arrábida',x:-2464,z:-160,deck:50,up:2.4,to:[-4400,60]}];
/** Chestnut stoves: their smoke rises, and the plane with it. */
const STOVES=[[-150,556],[-300,884],[-20,345],[318,40],[-12,-200],[-505,-20],[-620,150],[-846,372],[150,840],[60,30],[315,-380],[-1190,-60],[-1700,-70],[-900,905],[-2300,-250],[-2900,262],[-3180,-290],[-3800,-250],[-4470,-250],[-5110,-260],[-5740,-1000],[700,560],[1150,560]];
const REACH=17,HIGH=135,LIFT=4.6,WIND=[2.9,3.6];   // metres around a stove, metres above it, metres a second in its middle, the breeze from the north-west, as on most afternoons
export async function init(G){
  const {ride,world:W,ride:{input:I}}=G,U=G.ui;if(!U?.root)return;const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  // ---- the plane: one sheet of paper, folded
  const pts={n:[0,0,-.30],k:[0,-.055,.17],a:[.004,.012,.17],w:[.15,.026,.17],t:[.15,.05,.17]},P=[];const tri=(...q)=>P.push(...q.flat()),m=p=>[-p[0],p[1],p[2]];
  for(const f of[p=>p,m]){tri(f(pts.n),f(pts.a),f(pts.w));tri(f(pts.n),f(pts.k),f(pts.a))}
  const geo=new THREE.BufferGeometry;geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(P.flatMap((_,i)=>i%3?[]:[P[i]/.32+.5,P[i+2]/.5+.6]),2));geo.computeVertexNormals();
  const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#fbfaf5';q.fillRect(0,0,256,256);q.strokeStyle='#2a5cab';q.lineWidth=3;for(let i=0;i<4;i++)for(let j=0;j<4;j++){q.save();q.translate(i*64+32,j*64+32);q.globalAlpha=.8;q.beginPath();for(let a=0;a<4;a++){q.rotate(Math.PI/2);q.moveTo(0,0);q.quadraticCurveTo(14,-8,24,-24);q.quadraticCurveTo(8,-14,0,0)}q.stroke();q.beginPath();q.arc(0,0,27,0,7);q.stroke();q.restore()}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const dart=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.85,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.10}));dart.castShadow=true;dart.visible=false;dart.frustumCulled=false;dart.scale.setScalar(1.6);dart.rotation.order='YXZ';G.scene.add(dart);
  // ---- smoke: soft discs that rise and turn to the viewer
  const N=G.touch?34:54,quad=new THREE.PlaneGeometry(1,1),puff=new THREE.InstancedBufferGeometry;puff.index=quad.index;puff.setAttribute('position',quad.attributes.position);puff.setAttribute('uv',quad.attributes.uv);puff.instanceCount=N*3;
  {const a=new Float32Array(N*3*4);for(let i=0;i<N*3;i++){a[i*4]=i/3%1;a[i*4]=((i%N)+Math.random()*.6)/N;a[i*4+1]=Math.random()*6.28;a[i*4+2]=Math.random();a[i*4+3]=Math.floor(i/N)}puff.setAttribute('s',new THREE.InstancedBufferAttribute(a,4))}
  const at=[V(0,-999),V(0,-999),V(0,-999)],smoke=new THREE.Mesh(puff,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},at:{value:at}},
    vertexShader:`attribute vec4 s;uniform float t;uniform vec3 at[3];varying vec2 k;varying float o;void main(){float h=fract(s.x+t*.030),a=s.y+h*5.;vec3 b=at[int(s.w)];float r=(.3+h*${(REACH*.55).toFixed(1)})*sqrt(s.z);vec3 p=b+vec3(cos(a)*r+h*h*9.,h*${HIGH.toFixed(1)},sin(a)*r+h*h*11.);k=uv*2.-1.;vec4 v=viewMatrix*vec4(p,1.);o=smoothstep(0.,.05,h)*(1.-h)*smoothstep(2.,14.,-v.z)*(b.y<-900.?0.:1.);v.xy+=position.xy*(2.+h*15.);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 k;varying float o;void main(){float d=max(0.,1.-dot(k,k));gl_FragColor=vec4(vec3(.93,.88,.82),d*d*o*.34);
#include <colorspace_fragment>
}`}));smoke.frustumCulled=false;smoke.visible=false;smoke.renderOrder=6;G.scene.add(smoke);
  const stoves=STOVES.map(([x,z])=>({x,z,y:W.surfaceAt(x,z).y})).filter(s=>s.y>W.level+1);
  // ---- roofs: the walls of the city are known to world.js, here is what lies on top of them
  const cells=new Map,done=new Set;const learn=k=>{const h=G.houses.get(k);if(!h||done.has(k))return;done.add(k);for(const b of h.list){if(b.mh>=2.4)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[x,z]of b.ring){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}const o={r:b.ring,y:b.ground+b.H};for(let i=Math.floor(x0/25);i<=Math.floor(x1/25);i++)for(let j=Math.floor(z0/25);j<=Math.floor(z1/25);j++){const c=i*4096+j;let l=cells.get(c);if(!l)cells.set(c,l=[]);l.push(o)}}};
  const roofAt=(x,z)=>{learn(Math.floor((x-W.x0)/1000)+'_'+Math.floor((z-W.z0)/1000));let y=-1e9;for(const b of cells.get(Math.floor(x/25)*4096+Math.floor(z/25))||[]){if(b.y<=y)continue;let i=false;const r=b.r;for(let a=0,e=r.length-1;a<r.length;e=a++)if(r[a][1]>z!==r[e][1]>z&&x<(r[e][0]-r[a][0])*(z-r[a][1])/(r[e][1]-r[a][1])+r[a][0])i=!i;if(i)y=b.y}return y};
  /** Air that rises here: along hills that face the breeze, and over the stoves. */
  const lift=(x,y,z)=>{const e=35,gx=(W.heightAt(x+e,z)-W.heightAt(x-e,z))/(2*e),gz=(W.heightAt(x,z+e)-W.heightAt(x,z-e))/(2*e),up=Math.max(0,y-Math.max(W.level,W.heightAt(x,z)));let l=clamp(gx*WIND[0]+gz*WIND[1],-.18,2.6)*Math.exp(-up/70);
    for(const s of stoves){const h=(y-s.y)/HIGH;if(h<0||h>1.05)continue;const d=Math.hypot(x-s.x-h*h*9,z-s.z-h*h*11);if(d<REACH)l+=LIFT*smooth(REACH,REACH*.35,d)*smooth(1.05,.75,h)}return l};
  // ---- on the screen
  const bar=el('div','fly','<span><b class="far"></b><i>flown</i></span><span><b class="high"></b><i>high</i></span><span class="over"><b></b></span><button aria-label="Stop the flight"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>'),tip=el('p','gaze'),end=el('div','landed'),pick=el('div','menu throws');U.root.append(bar,tip,end);
  const [far,high,over]=['.far','.high','.over b'].map(s=>bar.querySelector(s));bar.querySelector('button').onclick=()=>quit();
  const S={x:0,y:0,z:0,yaw:0,pitch:0,bank:0,v:0},api=G.plane={s:S,state:'',places:PLACES,stoves,lift,roofAt};let D=null,home=null,last=null,cam=V(),look=V(),px=0,py=0,id=null,x0=0,y0=0,t1=0;const best=store.get('flights',{});
  api.open=()=>{if(G.mode==='fly')return;G.mode='throw';U.root.append(pick);U.root.classList.add('busy');pick.innerHTML=`<button class="x" data-k="" aria-label="Close and ride on"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div class="sheet" role="dialog" aria-label="Paper airplane"><div class="head"><div><h2>Paper airplane</h2><p>Smoke and hills carry it up. Your bike waits where it lands.</p></div></div><h3>Throw it from</h3><div class="deeds">${[...PLACES,{k:'here',name:'Where I am'}].map(p=>`<button class="deed" data-k="${p.k}"><span>${esc(p.name)}</span>${best[p.k]?`<small>Best ${metres(best[p.k])}</small>`:''}</button>`).join('')}</div></div>`;pick.offsetWidth;pick.classList.add('on');pick.querySelector('.deed').focus({preventScroll:true})};
  const shut=()=>{pick.classList.remove('on')};pick.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.k){shut();api.throw(b.dataset.k)}else if(b||!e.target.closest('.sheet')){shut();U.resume()}};
  const aim=k=>{const p=PLACES.find(p=>p.k===k);if(!p){const y=home.yaw;return{k:'here',name:H(home.x,home.z),x:home.x,z:home.z,y:home.y+2.1,yaw:y}}let {x,z}=p,g=W.heightAt(x,z);if(p.deck)for(let r=0;r<40&&g<p.deck;r+=2)for(let a=0;a<6.28;a+=.4){const X=p.x+Math.cos(a)*r,Z=p.z+Math.sin(a)*r,q=W.surfaceAt(X,Z,120);if(q.deck&&q.y>p.deck){x=X;z=Z;g=q.y;break}}return{...p,x,z,y:g+p.up,yaw:Math.atan2(-(p.to[0]-x),-(p.to[1]-z))}};
  const H=(x,z)=>W.nearestStreet(x,z,45,{named:true})?.name||hoodAt(x,z);
  /** Throw it. k: one of PLACES, or 'here'. */
  api.throw=k=>{shut();if(!home)home={x:ride.pos.x,y:ride.pos.y,z:ride.pos.z,yaw:ride.yaw};last=k;const p=aim(k);U.gaze?.end(true);end.classList.remove('on');U.root.classList.add('busy');G.mode='pause';
    U.blink(()=>{Object.assign(S,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:.06,bank:0,v:13});D={p,t:0,d:0,top:p.y,hits:0,rest:0};Object.assign(I,{go:0,brake:0,turn:0,boost:0,ease:0});px=py=0;id=null;G.freeCamera=true;G.focus=G.focus||V();ride.fall=null;ride.v=ride.speed=0;dart.visible=smoke.visible=true;api.state='ready';G.mode='fly';pose(0);film(0,true);far.textContent='0 m';high.textContent=over.textContent='';bar.classList.add('on');
      tip.textContent=G.touch||U.root.classList.contains('touch')?'Slide your thumb to steer, up and down too':'A and D turn, W climbs, S dives. Or drag';tip.classList.add('on')},()=>api.state!=='ready');
    // it leaves the hand once the houses around are there, however long that takes, or after 15 s without them
    const tile=Math.floor((p.x-W.x0)/1000)+'_'+Math.floor((p.z-W.z0)/1000),t0=performance.now(),me=api.wait={},look=()=>{if(api.wait!==me||api.state&&api.state!=='ready')return;if(api.state==='ready'&&(G.streams.idle||G.houses.has(tile)||performance.now()-t0>15000))go();else setTimeout(look,100)};setTimeout(look,300)};
  const go=()=>{if(api.state!=='ready')return;api.state='air';bar.classList.add('on');G.canvas.focus({preventScroll:true})};
  /** The bike comes to where the plane is, or the rider goes back to the bike. */
  const leave=(x,z,y,yaw)=>{end.classList.remove('on');bar.classList.remove('on');tip.classList.remove('on');U.blink(()=>{dart.visible=smoke.visible=false;api.state='';api.wait=null;D=null;G.freeCamera=false;G.focus=null;ride.lookX=ride.lookY=0;if(yaw!==undefined)ride.place(x,z,yaw,y+.5);else{const s=W.nearestStreet(x,z,1500,{ride:true,named:true,y});ride.dock(s?.x??x,s?.z??z,s?.y??y)}home=null;G.camera.fov=ride.fov;G.camera.updateProjectionMatrix();U.resume()},()=>G.streams.idle)};
  const quit=()=>{if(home&&api.state)leave(home.x,home.z,home.y,home.yaw)};
  const flown=()=>D?Math.hypot(S.x-D.p.x,S.z-D.p.z):0;
  function land(how){if(api.state!=='air')return;api.state='down';api.how=how;const d=Math.round(flown()),k=D.p.k,old=best[k]||0,rec=d>old&&d>20;if(rec){best[k]=d;store.set('flights',best)}bar.classList.remove('on');tip.classList.remove('on');
    const name=H(S.x,S.z),where=how==='water'?(S.x<-5750?'It landed in the Atlantic. Now it is a boat.':'It landed in the Douro. Now it is a boat.'):how==='roof'?`It landed on a roof near ${name}.`:`It landed at ${name}.`;
    end.innerHTML=`<p><b>${metres(d)}</b>${rec?old?'<i>Your best from here</i>':'':`<i>Best ${metres(old||d)}</i>`}</p><p>${esc(where)}</p><div class="act"><button class="go" data-do="ride">Ride from here</button><button class="quiet" data-do="again">Throw again</button><button class="quiet" data-do="back">Back to my bike</button></div>`;
    setTimeout(()=>{if(api.state==='down'){end.classList.add('on');end.querySelector('.go').focus({preventScroll:true})}},900);G.sound?.play?.(how==='water'?'splash':'find');G.emit('flight',{d,how,from:k})}
  end.onclick=e=>{const d=e.target.closest('button')?.dataset.do;if(d==='ride')leave(S.x,S.z,S.y);else if(d==='again')api.throw(last);else if(d==='back')quit()};
  // ---- steering: the keys that ride, or a thumb or mouse that drags from where it went down
  const C=G.canvas,free=e=>{if(e.pointerId===id){id=null;px=py=0}};C.addEventListener('pointerdown',e=>{if(G.mode!=='fly'||id!==null)return;id=e.pointerId;C.setPointerCapture(id);x0=e.clientX;y0=e.clientY;px=py=0});
  C.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const X=64,Y=84,ax=e.clientX-x0,ay=e.clientY-y0;if(Math.abs(ax)>X)x0+=ax-Math.sign(ax)*X;if(Math.abs(ay)>Y)y0+=ay-Math.sign(ay)*Y;const s=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.06)/.94;px=s(clamp((e.clientX-x0)/X,-1,1));py=s(clamp((y0-e.clientY)/Y,-1,1))});for(const k of['pointerup','pointercancel','lostpointercapture'])C.addEventListener(k,free);
  // Escape waits a moment, or the same key would open the menu
  G.on('key',k=>{if(pick.classList.contains('on')){if(k==='Escape')setTimeout(()=>{shut();U.resume()});return}if(k==='KeyF'&&G.mode==='ride'&&!ride.fall)api.open();else if(G.mode==='fly'&&k==='Escape')quit()});
  // ---- the flight
  function step(h){const turn=clamp(I.turn-px,-1,1),nose=clamp(I.go-I.brake+py,-1,1);let want=nose>0?lerp(-.125,.34,nose):lerp(-.125,-.62,-nose);want=lerp(-.55,want,smooth(5,8,S.v));   // too slow: the nose drops by itself
    S.pitch+=(want-S.pitch)*(1-Math.exp(-h*2.6));S.bank+=(turn*.85-S.bank)*(1-Math.exp(-h*4));S.yaw+=9.81*Math.tan(S.bank)/Math.max(7,S.v)*h;
    S.v=clamp(S.v+(-9.81*Math.sin(S.pitch)-.0043*S.v*S.v-62/Math.max(16,S.v*S.v)*(1+S.bank*S.bank))*h,3,26);const up=api.lifting=lift(S.x,S.y,S.z),f=Math.cos(S.pitch)*S.v,ox=S.x,oy=S.y,oz=S.z;
    S.x-=Math.sin(S.yaw)*f*h;S.z-=Math.cos(S.yaw)*f*h;S.y+=(Math.sin(S.pitch)*S.v+up)*h;D.top=Math.max(D.top,S.y);
    // the edge of the map: the wind turns it round
    if(S.x<W.x0+80||S.x>W.x0+W.w-80||S.z<W.z0+80||S.z>W.z0+W.h-80){const a=Math.atan2(S.x-(W.x0+W.w/2),S.z-(W.z0+W.h/2))-S.yaw;S.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-h*1.6))}
    const hit=W.collide(S.x,S.z,S.y,.2),roof=roofAt(S.x,S.z);
    // on a slope the walls of world.js reach higher than the eaves: above the roof the way is free
    if(hit.hit){const r=Math.max(roof,roofAt(hit.x-hit.nx*.7,hit.z-hit.nz*.7));if(r>-1e8&&S.y>r)hit.hit=false}
    if(roof>-1e8&&S.y<roof&&oy>=roof-.6){S.y=roof+.03;return land('roof')}
    if(hit.hit){const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),k=fx*hit.nx+fz*hit.nz;if(k<0){const rx=fx-2*k*hit.nx,rz=fz-2*k*hit.nz;S.yaw=Math.atan2(-rx,-rz);S.v*=1+k*.6;S.pitch=Math.min(S.pitch,-.15);if(k<-.25){D.hits++;G.sound?.play?.('paper')}}S.x=hit.x;S.z=hit.z}
    const g=W.surfaceAt(S.x,S.z,S.y-1.1),wet=!g.deck&&g.y<W.level+.35,floor=wet?W.level:g.y;if(S.y<floor+.04){S.y=floor+.04;land(wet?'water':g.deck?'deck':'ground')}}
  api.step=step;   // for the checks: a flight without waiting for pictures
  function pose(dt){const t=G.time,air=api.state==='air';dart.position.set(S.x,S.y+(api.how==='water'&&api.state==='down'?Math.sin(t*1.7)*.02:0),S.z);dart.rotation.set(S.pitch*1.0+(air?Math.sin(t*5.1)*.012:0),S.yaw,S.bank+(air?Math.sin(t*3.3)*.03:0));
    const n=[...stoves].sort((a,b)=>Math.hypot(a.x-S.x,a.z-S.z)-Math.hypot(b.x-S.x,b.z-S.z));smoke.material.uniforms.t.value=t;for(let i=0;i<3;i++)if(n[i])at[i].set(n[i].x,n[i].y+1,n[i].z);
    ride.pos.set(S.x,S.y,S.z);ride.yaw=S.yaw;ride.v=ride.speed=0;G.focus.set(S.x,S.y,S.z)}
  /** After the landing: from which side nothing stands between the camera and the plane. */
  const open=(a,B,Y)=>{for(const k of[.35,.7,1,1.25]){const x=S.x+Math.sin(a)*B*k,z=S.z+Math.cos(a)*B*k,y=S.y+Y*k;if(W.collide(x,z,y,.3).hit||roofAt(x,z)>y&&S.y>=roofAt(S.x,S.z)-.1||W.surfaceAt(x,z,S.y).y>y-.1)return false}return true};
  const view=(B,Y)=>{for(let i=0;i<16;i++){const a=S.yaw+.5+(i%2?-1:1)*Math.ceil(i/2)*.39;if(open(a,B,Y))return a}return S.yaw};
  function film(dt,cut){const R=G.camera,tall=R.aspect<1?1.25:1,down=api.state==='down';let a=S.yaw,B=2.3*tall,Y=.95;if(down){B=1.7*tall;Y=.75;D.see??=view(B,Y);D.rest+=dt;a=D.see+Math.sin(D.rest*.25)*.12}
    const x=S.x+Math.sin(a)*B,z=S.z+Math.cos(a)*B;let y=S.y+Y-(down?0:S.pitch*1.1);if(!down){const r=roofAt(x,z);if(r>y&&r<y+2.5)y=r+.3}const g=W.surfaceAt(x,z,S.y).y;y=Math.max(y,Math.max(g,W.level)+.35);const k=cut?1:1-Math.exp(-dt*(down?2.2:9));
    cam.lerp(tmp.set(x,y,z),k);if(!down&&!cut){const d=cam.distanceTo(tmp2.set(S.x,S.y,S.z)),M=3.2*tall;if(d>M)cam.lerp(tmp2,1-M/d)}
    look.lerp(tmp.set(S.x-Math.sin(S.yaw)*(down?0:5),S.y+(down?-.5:Math.sin(S.pitch)*4),S.z-Math.cos(S.yaw)*(down?0:5)),cut?1:1-Math.exp(-dt*(down?3:11)));R.position.copy(cam);R.up.set(0,1,0);R.lookAt(look);if(!down)R.rotateZ(S.bank*(G.calm?0:.32));
    const F=ride.fov-4+clamp((S.v-12)*.9,-2,12);if(Math.abs(R.fov-F)>.05){R.fov=lerp(R.fov,F,cut?1:.08);R.updateProjectionMatrix()}R.updateMatrixWorld()}
  const tmp=V(),tmp2=V();
  G.tick.push(dt=>{if(!D)return;if(api.state==='air'&&G.mode==='fly'){D.t+=dt;const n=Math.max(1,Math.ceil(dt/.02));for(let i=0;i<n&&api.state==='air';i++)step(dt/n);if(D.t>6)tip.classList.remove('on');
      if((t1-=dt)<=0){t1=.12;const g=Math.max(W.level,W.heightAt(S.x,S.z));far.textContent=metres(flown());high.textContent=Math.max(0,Math.round(S.y-g))+' m';over.textContent=W.heightAt(S.x,S.z)<W.level+.3?S.x<-5750?'Atlantic':'Douro':hoodAt(S.x,S.z);bar.classList.toggle('up',api.lifting>1.3)}}
    pose(dt);film(dt)});
}
