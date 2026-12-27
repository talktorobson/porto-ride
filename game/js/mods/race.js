// A race against the clock: from the Clérigos church down to Praça da Ribeira. Any way down counts, the blue arrows show an easy one.
// G.race: start() puts the rider on the line, stop() calls it off. The clock runs from the first turn of the wheels and only while riding, so the map and the menu hold it.
import * as THREE from 'three';
import {el,icon,store} from './ui/shell.js';
const FROM=[-212,-31],TO={kind:'race',name:'Praça da Ribeira',x:-162,z:572},NEAR=18;   // at the top of Rua dos Clérigos, below the church, on the square, metres from its middle that count as there
/** 83.42 is 1:23.4 */
export const clock=(s,fine=true)=>{const t=Math.floor(s*10+1e-6),m=Math.floor(t/600),r=t-m*600;return`${m}:${String(Math.floor(r/10)).padStart(2,'0')}${fine?'.'+r%10:''}`};
export async function init(G){
  const {ride,world:W}=G,U=G.ui;if(!U?.root)return;
  const api=G.race={on:false,time:0,rolling:false,to:TO,near:NEAR,get best(){return store.get('race',0)}};let top=0,lx=0,lz=0,shown='',turn=0,braking=0;
  // ---- the line: a street piece near FROM, looking down the hill
  const s=W.nearestStreet(...FROM,60,{ride:true,named:true}),k=s.dx>0?1:-1,dx=s.dx*k,dz=s.dz*k,yaw=Math.atan2(-dx,-dz),right=Math.min(1.2,s.w*.2),line=[s.x-dz*right,s.z+dx*right];
  // ---- a banner over the start, chequered flags around the end. Seen only during a race
  const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:.8,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22,side:THREE.DoubleSide})};
  const chess=(q,x,y,w,h,n)=>{q.fillStyle='#fff';q.fillRect(x,y,w,h);q.fillStyle='#1b2230';for(let i=0;i*n<w;i++)for(let j=0;j*n<h;j++)if(i+j&1)q.fillRect(x+i*n,y+j*n,n,n)};
  const deco=new THREE.Group,pole=new THREE.MeshStandardMaterial({color:0xd9dcdf,roughness:.4,metalness:.5}),put=(g,m,x,y,z,r=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=r;o.castShadow=true;deco.add(o);return o};deco.visible=false;G.scene.add(deco);
  {const cloth=paint(1024,128,q=>{q.fillStyle='#2a62c4';q.fillRect(0,0,1024,128);chess(q,0,0,160,128,32);chess(q,864,0,160,128,32);q.fillStyle='#fff';q.font='700 92px Figtree,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('PARTIDA',512,70)}),half=s.w/2+.9,x=s.x+dx*18,z=s.z+dz*18,y=W.surfaceAt(x,z,s.y+1).y,rod=new THREE.CylinderGeometry(.06,.06,5.2,10).translate(0,2.6,0);
    for(const e of[-1,1]){const a=x-dz*half*e,b=z+dx*half*e;put(rod,pole,a,W.surfaceAt(a,b,y+1).y,b)}
    const w=half*2,sheet=new THREE.PlaneGeometry(w,w/8);cloth.side=THREE.FrontSide;put(sheet,cloth,x-dx*.04,y+4.6,z-dz*.04,yaw);put(sheet,cloth,x+dx*.04,y+4.6,z+dz*.04,yaw+Math.PI)}
  {const cloth=paint(128,384,q=>chess(q,0,0,128,384,32)),rod=new THREE.CylinderGeometry(.03,.04,3.6,8).translate(0,1.8,0),flag=new THREE.PlaneGeometry(.75,2.3).translate(.4,2.4,0),y0=W.surfaceAt(TO.x,TO.z).y;
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3,x=TO.x+Math.sin(a)*6.5,z=TO.z+Math.cos(a)*6.5,y=W.surfaceAt(x,z).y;if(Math.abs(y-y0)>2||W.collide(x,z,y+.5,.3).hit)continue;put(rod,pole,x,y,z);put(flag,cloth,x,y,z,a)}}
  // ---- on the screen: the clock takes the place of the slope in the top line, the result comes on a card
  const cell=el('div','clock','<b></b><span></span>'),now=cell.firstChild,old=cell.lastChild,end=el('div','landed');U.root.append(end);
  const face=()=>{const t=clock(api.time,false);if(t!==shown)now.textContent=shown=t};
  const show=on=>{if(!cell.parentNode)U.hud.el.querySelector('.slope').before(cell);deco.visible=on;U.root.classList.toggle('racing',on);const b=api.best;old.textContent=b?'Best '+clock(b,false):'';shown='';face()};
  api.stop=()=>{if(!api.on)return;api.on=api.rolling=false;show(false);if(U.nav.goal===TO)U.nav.clear()};
  /** To the line, whole bike, full battery, so that every race begins the same. */
  api.start=async()=>{if(G.mode==='fly'||G.mode==='intro')return;if(ride.fall){if(G.mode==='pause')U.resume();return}   // first back on the feet
    const id=++turn;end.classList.remove('on');U.gaze.end(true);U.letGo?.();api.stop();G.mode='pause';U.root.classList.add('busy');
    const route=await U.atlas.route([line[0],line[1],s.y],[TO.x,TO.z],'flat');if(id!==turn)return;if(!route){U.resume();return}
    U.blink(()=>{ride.place(line[0],line[1],yaw,s.y+.8);ride.lookX=ride.lookY=0;ride.charge=1;U.nav.set(route,TO,'flat');Object.assign(api,{on:true,rolling:false,time:0});top=0;lx=ride.pos.x;lz=ride.pos.z;show(true);
      // the eyes open first, then the bike is free to go
      const eyes=U.root.querySelector('.blink'),wait=()=>{if(id!==turn)return;if(eyes.classList.contains('on'))return setTimeout(wait,60);U.resume();const b=api.best;U.toast('Clérigos to Ribeira','Any way down counts. The clock starts when you pedal.',b?'Your best time is '+clock(b):'Downhill race',6)};setTimeout(wait,100)},()=>G.streams.idle)};
  function finish(){const t=Math.floor(api.time*10+1e-6)/10,was=api.best,rec=!was||t<was;api.last={time:t,top,rec};api.stop();if(rec)store.set('race',t);G.mode='finish';braking=2.4;U.letGo?.();U.root.classList.add('busy');
    const d=Math.abs(was-t).toFixed(1),sec=d==='1.0'?'second':'seconds',word=!was?'Your first time down. Now beat it.':rec?`${d} ${sec} faster than before.`:d==='0.0'?'The same as your best, to the tenth.':`${d} ${sec} behind your best.`;
    end.innerHTML=`<p><b>${clock(t)}</b><i>${rec?'Your best time':'Best '+clock(was)}</i></p><p>${word} Top speed ${Math.round(top*3.6)} km/h.</p><div class="act"><button class="go" data-do="again">Race again</button><button class="quiet" data-do="ride">Ride on from here</button></div>`;
    G.sound?.play?.('arrive');G.emit('race',api.last);const id=turn;setTimeout(()=>{if(G.mode==='finish'&&id===turn){end.classList.add('on');end.querySelector('.go').focus({preventScroll:true})}},900)}
  // a button beside the airplane's whenever the bike stands, once the riding screen has a place for it
  const offer=()=>U.hud?.offer?.('race',icon.flag,'Race to the river',()=>api.start(),()=>!api.on);if(U.hud)offer();else G.on('ready',offer);
  const on=()=>{end.classList.remove('on');U.resume()};
  end.onclick=e=>{const d=e.target.closest('button')?.dataset.do;if(d==='again')api.start();else if(d==='ride')on()};
  G.on('key',c=>{if(c==='KeyH'&&(G.mode==='ride'||G.mode==='finish'))api.start();else if(c==='Escape'&&G.mode==='finish')setTimeout(on)});   // a moment later, or the same key would open the menu
  const tick=api.tick=dt=>{
    // over the line the bike brakes by itself, and nothing more can happen to it
    if(G.mode==='finish'){if((braking-=dt)>0||ride.speed>.1){const I=ride.input;Object.assign(I,{go:0,turn:0,boost:0,brake:ride.v>1?1:0,ease:1});ride.hitT=1;ride.update(dt);I.brake=0}return}
    if(!api.on||G.mode!=='ride')return;const p=ride.pos,d=Math.hypot(p.x-lx,p.z-lz);lx=p.x;lz=p.z;
    // another goal, a stopped route or a jump to elsewhere ends the race
    if(U.nav.goal!==TO||d>12)return api.stop();
    if(!api.rolling){if(ride.speed<.3)return;api.rolling=true;U.root.querySelector('.toast').classList.remove('on')}
    api.time+=dt;if(!ride.fall)top=Math.max(top,ride.speed);face();if(!ride.fall&&Math.hypot(p.x-TO.x,p.z-TO.z)<NEAR)finish()};
  G.tick.push(tick);
}
