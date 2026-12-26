// The interface: opening, riding display, map and way finding, finds, menu, touch.
import {SKIES} from './weather.js';
import {BIKES,kindOf} from './bikes.js';
import {el,esc,icon,store,QUALITY,quality,setQuality} from './ui/shell.js';
import {makeIntro} from './ui/intro.js';
import {makeTune} from './ui/tune.js';
import {makeHud} from './ui/hud.js';
import {makeNav} from './ui/nav.js';
import {makeMap} from './ui/map.js';
import {makeFinds} from './ui/finds.js';
import {makePower} from './ui/power.js';
import {makeGaze} from './ui/gaze.js';
import {makePostcard} from './ui/postcard.js';
import {ASSIST} from '../ride.js';
import {Atlas} from './ui/atlas.js';
export async function init(G){
  const css=el('link');css.rel='stylesheet';css.href=new URL('../../ui.css',import.meta.url);const styled=new Promise(r=>{css.onload=css.onerror=r;setTimeout(r,4000)});document.head.append(css);
  const root=el('div');root.id='ui';const U=G.ui={root,muted:!!store.get('muted',0)};
  setQuality(G,G.lite?'low':store.get('quality','medium'),false);
  G.start=[-162,577];   // Praça da Ribeira, on the quay
  if(G.still&&!G.params.has('hud'))return;
  await styled;document.body.append(root);if(G.touch)root.classList.add('touch');
  /** The rider's bike: kept for the next visit, and changed at once if one is already built. */
  U.bike=kindOf(store.get('bike'));U.ride=k=>{U.bike=kindOf(k);store.set('bike',U.bike);G.bike?.set(U.bike)};
  const intro=G.still?null:makeIntro(G,U);if(intro&&!G.back&&!G.params.has('nointro'))U.tune=makeTune(G,U);U.introAt=t=>intro.at(t);const focus=()=>G.canvas.focus({preventScroll:true}),calm=()=>{U.letGo?.();Object.assign(G.ride.input,{go:0,brake:0,turn:0,boost:0})};
  const shade=el('div','blink');root.append(shade);
  /** Close the eyes for a moment while something jumps. */
  U.blink=(fn,ready)=>{shade.classList.add('on');setTimeout(()=>{fn();const t0=performance.now(),wait=()=>{if((!ready||ready())||performance.now()-t0>5000)shade.classList.remove('on');else setTimeout(wait,80)};setTimeout(wait,ready?250:60)},260)};
  const toast=el('div','toast');toast.setAttribute('role','status');root.append(toast);let toastT=0;
  U.toast=(a,b='',c='',s=6)=>{toast.innerHTML=`${c?`<small>${esc(c)}</small>`:''}<b>${esc(a)}</b>${b?`<p>${esc(b)}</p>`:''}`;toast.classList.add('on');toastT=s};
  U.mute=m=>{U.muted=m;store.set('muted',m?1:0);G.sound?.setMuted?.(m);U.dress?.()};
  G.on('ready',()=>{
    // look up the river, towards the bridge
    if(!G.back&&!G.spot&&!['at','x','yaw'].some(k=>G.params.has(k))&&Math.sin(G.ride.yaw)>0)G.ride.yaw+=Math.PI;
    U.atlas=new Atlas(G);U.atlas.start();const hud=U.hud=makeHud(G,U),nav=U.nav=makeNav(G,U),finds=U.finds=makeFinds(G,U),map=U.map=makeMap(G,U),power=U.power=makePower(G,U),gaze=U.gaze=makeGaze(G,U),card=U.postcard=makePostcard(G,U);
    U.resume=()=>{menu.classList.remove('on');calm();G.mode='ride';hud.show(true);root.classList.remove('busy');focus()};
    const busy=U.busy=m=>{gaze.end(true);calm();G.mode=m;root.classList.add('busy')};
    U.openMap=o=>{if(G.mode==='intro'){if(o?.start)map.show(o);return}if(menu.classList.contains('on'))menu.classList.remove('on');busy('map');map.show(o)};
    U.jump=d=>{if(G.mode==='intro')return U.begin(d);nav.clear();U.blink(()=>{calm();G.ride.dock(d.x,d.z,d.y);G.ride.lookX=G.ride.lookY=0;if(d.kind==='dock')G.ride.charge=1;U.toast(d.name,'Here is your bike. Mind the hills.','',5)},()=>G.streams.idle)};
    // menu
    const menu=el('div','menu');root.append(menu);U.dress=()=>{const q=(k,t,on,extra='')=>`<button data-do="${k}" aria-pressed="${!!on}" ${extra}>${t}</button>`;menu.innerHTML=`<button class="x" data-do="resume" aria-label="Close the menu and ride on">${icon.close}</button><div><h2>Paused</h2><button class="go" data-do="resume">Back to the ride</button>${hud.harmed?q('fix','Fix bike'):''}${G.plane?q('fly','Paper airplane'):''}${G.race?G.race.on?q('race','Start the race again')+q('norace','Stop the race'):q('race','Downhill race'):''}${q('card','Postcard')}${q('map','Map')}${q('start','Start somewhere else')}${q('dock','Bike docks')}<p class="row"><span>Sound</span><span class="opts">${q('on','On',!U.muted)}${q('off','Off',U.muted)}</span></p><p class="row"><span>E-bike</span><span class="opts">${Object.entries(ASSIST).map(([k,v])=>q('a-'+k,v.name,G.ride.assist===k)).join('')}</span></p><p class="row"><span>Picture</span><span class="opts">${Object.entries(QUALITY).map(([k,v])=>q('q-'+k,v.name,G.quality===k)).join('')}</span></p><p class="row"><span>Sky</span><span class="opts">${Object.entries(SKIES).map(([k,v])=>q('s-'+k,v.name,(G.sky||'evening')===k)).join('')}</span></p><p class="row"><span>Bike</span><span class="opts">${Object.entries(BIKES).map(([k,v])=>q('b-'+k,v.name,U.bike===k)).join('')}</span></p><p class="foot">${finds.got.size} of ${finds.total} small stories found. <a href="credits.html">Credits</a></p></div>`};
    U.pause=()=>{if(G.mode!=='ride')return;busy('pause');U.dress();menu.classList.add('on');menu.querySelector('.go').focus({preventScroll:true})};const wake=U.resume;
    menu.onclick=e=>{const d=e.target.closest('button')?.dataset.do;if(!d){if(!e.target.closest('.row,.foot'))wake();return}if(d==='resume')wake();else if(d==='fix'){wake();G.damage?.fix()}else if(d==='map')U.openMap();else if(d==='fly'){menu.classList.remove('on');G.plane.open()}else if(d==='race'){menu.classList.remove('on');G.race.start()}else if(d==='norace'){G.race.stop();wake()}else if(d==='card'){wake();card.take()}else if(d==='dock')U.openMap({docks:true});else if(d==='start')U.openMap({start:true});else if(d==='on'||d==='off')U.mute(d==='off');else if(d.startsWith('s-')){G.setSky?.(d.slice(2));store.set('sky',d.slice(2));U.dress()}else if(d.startsWith('a-')){power.set(d.slice(2));U.dress()}else if(d.startsWith('b-')){U.ride(d.slice(2));U.dress()}else if(d.startsWith('q-')){if(d!=='q-low'&&G.lite){store.set('quality',d.slice(2));G.light?.better?.();location.reload();return}setQuality(G,d.slice(2));store.set('quality',d.slice(2));U.dress()}};
    // keys
    G.on('key',c=>{if(G.mode==='intro'){if(map.open){if(c==='Escape')map.close();return}if(!/^(Alt|Control|Meta|Tab|F\d)/.test(c)&&document.activeElement?.tagName!=='BUTTON')intro?.key?.();return}
      if(c==='KeyN')U.mute(!U.muted);
      if(G.mode==='ride'){if(c==='KeyM')U.openMap();else if(c==='KeyE')U.openMap({docks:true});else if(c==='KeyQ')power.next();else if(c==='KeyV')card.take();else if(c==='KeyT')gaze.on?gaze.end():gaze.begin();else if(c==='Escape'&&gaze.on)gaze.end();else if(c==='Escape'||c==='KeyP')U.pause()}
      else if(G.mode==='map'){if(c==='Escape'||c==='KeyM'||c==='KeyE')map.close()}
      else if(G.mode==='card'){if(c==='Escape'||c==='KeyV')card.close()}
      else if(G.mode==='pause'){if(c==='Escape'||c==='KeyP')wake();else if(c==='KeyM')U.openMap()}});
    let back=false,look=0;const kb=e=>{if(e.code==='KeyC'&&!e.target.closest?.('input'))back=e.type==='keydown'};addEventListener('keydown',kb);addEventListener('keyup',kb);addEventListener('blur',()=>back=false);
    // two quick taps on the pedal key ring the bell, the second one may stay down to ride on. A long push before does not count
    let down=-1e9,tapped=false;const ring=e=>{if(!/^(KeyW|ArrowUp)$/.test(e.code)||e.repeat||e.target.closest?.('input'))return;const t=e.timeStamp;if(e.type==='keyup'){tapped=t-down<220;return}if(tapped&&t-down<400&&G.mode==='ride'){tapped=false;down=-1e9;G.emit('bell')}else{tapped=false;down=t}};addEventListener('keydown',ring);addEventListener('keyup',ring);
    G.canvas.addEventListener('pointerdown',focus);root.addEventListener('click',e=>{if(G.mode==='ride'&&e.target.closest('button'))focus()});
    touch();
    G.late.push(()=>map.draw());
    // a slow computer gets a coarser picture before it gets a slower ride
    let ft=0,fn=0,ratio=0;
    G.tick.push(dt=>{if(G.mode==='ride'||G.still){hud.tick(dt);nav.tick(dt);finds.tick(dt);power.tick(dt);gaze.tick(dt)}if(toastT>0&&(toastT-=dt)<=0)toast.classList.remove('on');
      if(back||Math.abs(look)>.01){look+=((back?2.75:0)-look)*(1-Math.exp(-dt*11));G.ride.lookX=Math.abs(look)>.01?look:0}
      if(G.mode==='ride'&&!G.still&&!document.hidden){ft+=dt;fn++;if(ft>5){const fps=fn/ft;ft=fn=0;const now=G.renderer.getPixelRatio();const low=G.touch?1.1:.7;if(fps<27&&G.touch&&G.film&&G.post?.lighten());else if(fps<27&&now>low+.01)G.renderer.setPixelRatio(Math.max(low,now*.82));else if(fps<22&&G.touch&&G.far>1800){G.far=1800;const h=G.streams.list.find(o=>o.name==='houses');if(h)h.radius=1800}else if(fps<18&&G.film&&G.post){G.film=false;G.post.drop()}else if(fps>56&&ratio<2&&now<Math.min(devicePixelRatio||1,quality(G,G.quality).ratio)*.95){ratio++;G.renderer.setPixelRatio(Math.min(now*1.2,devicePixelRatio||1))}}}});
    // chosen on the first screen: the airplane is one of the late modules, so it may still be on its way
    const toss=()=>{if(G.mode!=='ride'||G.ride.input.go)return;if(G.plane)G.plane.open();else setTimeout(toss,150)};
    const start=()=>{if(map.open)map.close();G.sound?.unlock?.();G.sound?.setMuted?.(U.muted);setQuality(G,G.quality);U.resume();G.emit('start')};
    if(G.still){hud.show(true);const h=G.params.get('hud');if(h==='map'||h==='docks'){busy('map');map.show({docks:h==='docks'})}else if(h==='menu'){U.dress();menu.classList.add('on')}else if(h==='find')U.toast(finds.list[0][0],finds.list[0][1],'1 of 60',99);return}
    if(G.params.has('nointro')||G.back){intro.done();start();if(G.lite&&!G.back)U.toast('A lighter city','The full one was too much for this phone.','',7);if(G.back)U.toast('Here is your bike','Your device needed a short break. You are back where you were.','',6)}else{G.mode='intro';intro.fly(start,()=>U.openMap({start:true}),toss);U.begin=d=>{G.ride.dock(d.x,d.z,d.y);intro.skip()}}
  });
  /** One thumb rides, as in a car with one pedal: hold anywhere on the street to pedal, slide sideways to steer, let go to brake. Tap and hold again at once for fast, three quick taps ring the bell. Up and down do nothing, so the thumb never runs out of screen. */
  function touch(){const I=G.ride.input,pad=el('div','thumb','<i class="look">Swipe: look around</i><i class="bell">Tap three times: bell</i><i class="up">Tap twice and hold: fast</i><i class="down">Let go: brake</i><b class="pedal">Hold to pedal</b>');pad.setAttribute('aria-hidden','true');root.prepend(pad);
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),EDGE=5,FULL=52,AGAIN=300,TAP=200;   // pixels: no steering yet, bars fully turned. Milliseconds between letting go and a second tap that means fast, and the longest touch that still counts as a tap
    let still=false,looking=false,far=0,lx=0,ly=0,id=null,x0=0,up=-1e9,down=0,taps=0,fast=false,held=0,roll=0,seen=false;
    // while standing still the ring waits where the thumb last was, so left and right hands both find it
    const spot=()=>'thumb'+(innerWidth>innerHeight?'.wide':''),rest=()=>{const wide=innerWidth>innerHeight,[a,b]=store.get(spot(),wide?[.84,.5]:[.5,.68]);pad.style.left=clamp(a*innerWidth,92,innerWidth-92)+'px';pad.style.top=clamp(b*innerHeight,innerHeight*.5,innerHeight-(wide?150:240))+'px';pad.classList.toggle('left',parseFloat(pad.style.left)<innerWidth/2)};
    const free=()=>{if(id===null)return;id=null;if(looking){looking=false;return}I.turn=I.go=I.boost=0;I.ease=roll>0?0:1;rest()};
    U.letGo=free;const c=G.canvas;
    c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||G.mode!=='ride'||id!==null)return;root.classList.add('touch');id=e.pointerId;c.setPointerCapture(id);x0=e.clientX;store.set(spot(),[x0/innerWidth,e.clientY/innerHeight]);
      // a quick tap must not shove the bike: full power waits until the thumb stays, and so does setting off from a stop
      fast=e.timeStamp-up<AGAIN;taps=fast&&up-down<TAP?taps+1:1;down=e.timeStamp;held=roll=0;I.go=Math.abs(G.ride.v)>.5?1:0;I.ease=I.boost=0;
      looking=false;far=0;lx=e.clientX;ly=e.clientY;still=taps===1&&Math.abs(G.ride.v)<.5&&!G.ride.fall;if(taps===3){taps=0;fast=false;if(!G.ride.fall)G.emit('bell')}});
    c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;
      // standing, a thumb that moves off at once turns the head. One that stays pedals
      if(still){far=Math.max(far,Math.hypot(e.clientX-x0,e.clientY-ly));if(!looking&&far>9){looking=true;taps=0;lx=e.clientX;ly=e.clientY;U.gaze.begin()}if(looking){G.lookBy((e.clientX-lx)*.005,(e.clientY-ly)*.005);lx=e.clientX;ly=e.clientY}return}
      let dx=e.clientX-x0;
      // past a full turn the middle comes along, so that sliding back answers at once
      if(Math.abs(dx)>FULL){x0+=dx-Math.sign(dx)*FULL;dx=Math.sign(dx)*FULL}
      I.turn=-Math.sign(dx)*clamp((Math.abs(dx)-EDGE)/(FULL-EDGE),0,1)**1.2});
    for(const k of['pointerup','pointercancel','lostpointercapture'])c.addEventListener(k,e=>{if(e.pointerId!==id)return;if(k==='pointerup'){if(looking)return free();if(still&&U.gaze.on)U.gaze.end();roll=e.timeStamp-down<TAP?AGAIN/1000:0;up=taps?e.timeStamp:-1e9}free()});addEventListener('blur',free);G.on('key',()=>I.ease=roll=0);
    // Safari must not swipe back a page, zoom or show its magnifier under a riding thumb
    c.addEventListener('touchstart',e=>{if((G.mode==='ride'||G.mode==='fly')&&e.cancelable)e.preventDefault()},{passive:false});c.addEventListener('contextmenu',e=>{if(G.touch)e.preventDefault()});
    addEventListener('resize',rest);rest();
    // the labels are for a rider who stands still
    G.tick.push(dt=>{if(id!==null&&!looking){held+=dt;if(held>(still?U.gaze.on?.4:.2:taps===1?.1:TAP/1000)){if(still){still=false;if(U.gaze.on)U.gaze.end()}I.go=1}if(fast&&held>TAP/1000)I.boost=1}else if(roll>0&&(roll-=dt)<=0)I.ease=1;   // between two taps the bike rolls on
      const w=(id===null||!I.go)&&!G.ride.fall&&Math.abs(G.ride.v)<.3;if(w!==seen){seen=w;pad.classList.toggle('wait',w)}})}
}
