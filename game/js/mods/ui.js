// The interface: opening, riding display, map and way finding, finds, menu, touch.
import {SKIES} from './weather.js';
import {BIKES,kindOf} from './bikes.js';
import {el,esc,icon,store,QUALITY,quality,setQuality} from './ui/shell.js';
import {makeIntro} from './ui/intro.js';
import {makeHud} from './ui/hud.js';
import {makeNav} from './ui/nav.js';
import {makeMap} from './ui/map.js';
import {makeFinds} from './ui/finds.js';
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
  const intro=G.still?null:makeIntro(G,U);U.introAt=t=>intro.at(t);const focus=()=>G.canvas.focus({preventScroll:true}),calm=()=>{U.letGo?.();Object.assign(G.ride.input,{go:0,brake:0,turn:0,boost:0})};
  const shade=el('div','blink');root.append(shade);
  /** Close the eyes for a moment while something jumps. */
  U.blink=(fn,ready)=>{shade.classList.add('on');setTimeout(()=>{fn();const t0=performance.now(),wait=()=>{if((!ready||ready())||performance.now()-t0>5000)shade.classList.remove('on');else setTimeout(wait,80)};setTimeout(wait,ready?250:60)},260)};
  const toast=el('div','toast');toast.setAttribute('role','status');root.append(toast);let toastT=0;
  U.toast=(a,b='',c='',s=6)=>{toast.innerHTML=`${c?`<small>${esc(c)}</small>`:''}<b>${esc(a)}</b>${b?`<p>${esc(b)}</p>`:''}`;toast.classList.add('on');toastT=s};
  U.mute=m=>{U.muted=m;store.set('muted',m?1:0);G.sound?.setMuted?.(m);U.hud?.sound();U.dress?.()};
  G.on('ready',()=>{
    // look up the river, towards the bridge
    if(!G.back&&!['at','x','yaw'].some(k=>G.params.has(k))&&Math.sin(G.ride.yaw)>0)G.ride.yaw+=Math.PI;
    U.atlas=new Atlas(G);U.atlas.start();const hud=U.hud=makeHud(G,U),nav=U.nav=makeNav(G,U),finds=U.finds=makeFinds(G,U),map=U.map=makeMap(G,U);hud.finds(finds.got.size,finds.total);
    U.resume=()=>{calm();G.mode='ride';hud.show(true);root.classList.remove('busy');focus()};
    const busy=m=>{calm();G.mode=m;root.classList.add('busy')};
    U.openMap=o=>{if(G.mode==='intro'){if(o?.start)map.show(o);return}if(menu.classList.contains('on'))menu.classList.remove('on');busy('map');map.show(o)};
    U.jump=d=>{if(G.mode==='intro')return U.begin(d);nav.clear();U.blink(()=>{calm();G.ride.dock(d.x,d.z,d.y);G.ride.lookX=G.ride.lookY=0;U.toast(d.name,'Here is your bike. Mind the hills.','',5)},()=>G.streams.idle)};
    // menu
    const menu=el('div','menu');root.append(menu);U.dress=()=>{const q=(k,t,on,extra='')=>`<button data-do="${k}" aria-pressed="${!!on}" ${extra}>${t}</button>`;menu.innerHTML=`<div><h2>Taking a breath</h2>${q('resume','Ride on')}${q('map','Map')}${q('start','Start somewhere else')}${q('dock','Bike docks')}<p class="row"><span>Sound</span>${q('on','On',!U.muted)}${q('off','Off',U.muted)}</p><p class="row"><span>Picture</span>${Object.entries(QUALITY).map(([k,v])=>q('q-'+k,v.name,G.quality===k)).join('')}</p><p class="row"><span>Sky</span>${Object.entries(SKIES).map(([k,v])=>q('s-'+k,v.name,(G.sky||'evening')===k)).join('')}</p><p class="row"><span>Bike</span>${Object.entries(BIKES).map(([k,v])=>q('b-'+k,v.name,U.bike===k)).join('')}</p><p class="foot">${finds.got.size} of ${finds.total} small stories found. <a href="credits.html">Credits</a></p></div>`};
    U.pause=()=>{if(G.mode!=='ride')return;busy('pause');U.dress();menu.classList.add('on');menu.querySelector('button').focus({preventScroll:true})};const wake=()=>{menu.classList.remove('on');U.resume()};
    menu.onclick=e=>{const d=e.target.closest('button')?.dataset.do;if(!d){if(e.target===menu)wake();return}if(d==='resume')wake();else if(d==='map')U.openMap();else if(d==='dock')U.openMap({docks:true});else if(d==='start')U.openMap({start:true});else if(d==='on'||d==='off')U.mute(d==='off');else if(d.startsWith('s-')){G.setSky?.(d.slice(2));store.set('sky',d.slice(2));U.dress()}else if(d.startsWith('b-')){U.ride(d.slice(2));U.dress()}else if(d.startsWith('q-')){if(d!=='q-low'&&G.lite){store.set('quality',d.slice(2));G.light?.better?.();location.reload();return}setQuality(G,d.slice(2));store.set('quality',d.slice(2));U.dress()}};
    // keys
    G.on('key',c=>{if(G.mode==='intro'){if(map.open){if(c==='Escape')map.close();return}if(!/^(Alt|Control|Meta|Tab|F\d)/.test(c)&&document.activeElement?.tagName!=='BUTTON')intro?.key?.();return}
      if(c==='KeyN')U.mute(!U.muted);
      if(G.mode==='ride'){if(c==='KeyM')U.openMap();else if(c==='KeyE')U.openMap({docks:true});else if(c==='Escape'||c==='KeyP')U.pause()}
      else if(G.mode==='map'){if(c==='Escape'||c==='KeyM'||c==='KeyE')map.close()}
      else if(G.mode==='pause'){if(c==='Escape'||c==='KeyP')wake();else if(c==='KeyM')U.openMap()}});
    let back=false,look=0;const kb=e=>{if(e.code==='KeyC'&&!e.target.closest?.('input'))back=e.type==='keydown'};addEventListener('keydown',kb);addEventListener('keyup',kb);addEventListener('blur',()=>back=false);
    G.canvas.addEventListener('pointerdown',focus);root.addEventListener('click',e=>{if(G.mode==='ride'&&e.target.closest('button'))focus()});
    touch();
    // speech
    const say=[];for(let i=0;i<4;i++){const b=el('div','say');root.append(b);say.push({b,t:0,p:new G.THREE.Vector3})}const v=new G.THREE.Vector3;
    G.on('say',d=>{if(!d?.text||!hud.el.classList.contains('on'))return;const s=say.reduce((a,b)=>a.t<b.t?a:b);s.t=Math.min(6,2.2+d.text.length*.045);s.p.set(d.x,d.y,d.z);s.b.textContent=d.text;s.b.style.opacity=0});
    G.late.push(dt=>{for(const s of say){if(s.t<=0)continue;s.t-=dt;v.copy(s.p).project(G.camera);const d=G.camera.position.distanceTo(s.p),on=s.t>0&&v.z<1&&Math.abs(v.x)<1.1&&d<45&&G.mode==='ride';s.b.style.opacity=on?Math.min(1,s.t*3):0;if(on)s.b.style.transform=`translate(-50%,-100%) translate(${((v.x+1)/2*innerWidth).toFixed(1)}px,${((1-v.y)/2*innerHeight).toFixed(1)}px) scale(${Math.max(.72,Math.min(1,9/d)).toFixed(3)})`}
      map.draw()});
    // a slow computer gets a coarser picture before it gets a slower ride
    let ft=0,fn=0,ratio=0;
    G.tick.push(dt=>{if(G.mode==='ride'||G.still){hud.tick(dt);nav.tick(dt);finds.tick(dt)}if(toastT>0&&(toastT-=dt)<=0)toast.classList.remove('on');
      if(back||Math.abs(look)>.01){look+=((back?2.75:0)-look)*(1-Math.exp(-dt*11));G.ride.lookX=Math.abs(look)>.01?look:0}
      if(G.mode==='ride'&&!G.still&&!document.hidden){ft+=dt;fn++;if(ft>5){const fps=fn/ft;ft=fn=0;const now=G.renderer.getPixelRatio();const low=G.touch?1.1:.7;if(fps<27&&G.touch&&G.film&&G.post?.lighten());else if(fps<27&&now>low+.01)G.renderer.setPixelRatio(Math.max(low,now*.82));else if(fps<22&&G.touch&&G.far>1800){G.far=1800;const h=G.streams.list.find(o=>o.name==='houses');if(h)h.radius=1800}else if(fps<18&&G.film&&G.post){G.film=false;G.post.drop()}else if(fps>56&&ratio<2&&now<Math.min(devicePixelRatio||1,quality(G,G.quality).ratio)*.95){ratio++;G.renderer.setPixelRatio(Math.min(now*1.2,devicePixelRatio||1))}}}});
    const start=()=>{if(map.open)map.close();G.sound?.unlock?.();G.sound?.setMuted?.(U.muted);setQuality(G,G.quality);U.resume();hud.hints();G.emit('start')};
    if(G.still){hud.show(true);const h=G.params.get('hud');if(h==='map'||h==='docks'){busy('map');map.show({docks:h==='docks'})}else if(h==='menu'){U.dress();menu.classList.add('on')}else if(h==='find')U.toast(finds.list[0][0],finds.list[0][1],'1 of 60',99);return}
    if(G.params.has('nointro')||G.back){intro.done();start();if(G.lite&&!G.back)U.toast('A lighter city','The full one was too much for this phone.','',7);if(G.back)U.toast('Here is your bike','Your device needed a short break. You are back where you were.','',6)}else{G.mode='intro';intro.fly(start,()=>U.openMap({start:true}));U.begin=d=>{G.ride.dock(d.x,d.z,d.y);intro.skip()}}
  });
  /** One thumb rides: hold anywhere on the street to pedal, slide sideways to steer, up for fast, down for the brake. Let go and the bike rolls. */
  function touch(){const I=G.ride.input,pad=el('div','thumb','<i class="up">Fast</i><i class="down">Brake</i><b class="pedal">Pedal</b>'),knob=pad.lastChild,NAME={pedal:'Pedal',fast:'Fast',brake:'Brake'};pad.setAttribute('aria-hidden','true');root.prepend(pad);
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),EDGE=6,FULL=70,SLIDE=46,STAY=30,REACH=62;   // pixels: no steering yet, bars fully turned, slide to change to fast or brake, slide back to leave it, how far up and down the ring lets the thumb go
    let id=null,x0=0,y0=0,how='';
    const put=(x,y)=>{pad.style.left=x+'px';pad.style.top=y+'px'};
    // at rest the ring waits where the thumb last was, so left and right hands both find it
    const spot=()=>'thumb'+(innerWidth>innerHeight?'.wide':''),rest=()=>{const wide=innerWidth>innerHeight,[a,b]=store.get(spot(),wide?[.84,.5]:[.5,.68]);put(clamp(a*innerWidth,86,innerWidth-86),clamp(b*innerHeight,innerHeight*.5,innerHeight-(wide?150:240)))};
    const mode=k=>{if(k===how)return;how=k;I.go=k==='pedal'||k==='fast'?1:0;I.boost=k==='fast'?1:0;I.brake=k==='brake'?1:0;knob.textContent=NAME[k]||NAME.pedal;pad.dataset.how=k;if(k==='fast'||k==='brake')store.set('thumb.known',1)};
    const free=()=>{if(id===null)return;id=null;I.turn=0;mode('');pad.classList.remove('on');knob.style.transform='';rest()};
    U.letGo=free;const c=G.canvas;
    c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||G.mode!=='ride'||id!==null)return;root.classList.add('touch');id=e.pointerId;c.setPointerCapture(id);x0=e.clientX;y0=e.clientY;store.set(spot(),[x0/innerWidth,y0/innerHeight]);put(x0,y0);pad.classList.add('on');mode('pedal')});
    c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let dx=e.clientX-x0,dy=e.clientY-y0;
      // past the rim the ring comes along, so that sliding back answers at once
      if(Math.abs(dx)>FULL){x0+=dx-Math.sign(dx)*FULL;dx=Math.sign(dx)*FULL}if(Math.abs(dy)>REACH){y0+=dy-Math.sign(dy)*REACH;dy=Math.sign(dy)*REACH}put(x0,y0);knob.style.transform=`translate(${dx}px,${dy}px)`;
      I.turn=-Math.sign(dx)*clamp((Math.abs(dx)-EDGE)/(FULL-EDGE),0,1)**1.2;
      const far=SLIDE+Math.abs(dx)*.2;   // a thumb slides in a bow, so a wide turn needs a clearer slide
      mode(dy<-(how==='fast'?STAY:far)?'fast':dy>(how==='brake'?STAY:far)?'brake':'pedal')});
    for(const k of['pointerup','pointercancel','lostpointercapture'])c.addEventListener(k,e=>{if(e.pointerId===id)free()});addEventListener('blur',free);
    // Safari must not swipe back a page, zoom or show its magnifier under a riding thumb
    c.addEventListener('touchstart',e=>{if(G.mode==='ride'&&e.cancelable)e.preventDefault()},{passive:false});c.addEventListener('contextmenu',e=>{if(G.touch)e.preventDefault()});
    addEventListener('resize',()=>{if(id===null)rest()});rest();
    G.on('start',()=>{if(root.classList.contains('touch')&&!store.get('thumb.known',0))U.toast('One thumb is enough','Hold to pedal and slide sideways to steer. Slide up to go fast, down to brake.','',9)})}
}
