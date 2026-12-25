// The tune of the opening: a chula, the folk dance of Porto and the Douro, from the first moment until the rider sets off. Then it fades and the street takes over.
import {el,icon} from './shell.js';
const FILE='./assets/ui/chula.mp3',LOUD=.8,OUT=1600;   // milliseconds to fade away
/** Browsers play nothing before the visitor has touched the page, unless they know the site well. So it tries at once, then with the first touch or key, and the button says that there is music. */
export function makeTune(G,U){
  const btn=el('button','pill tune'),a=new Audio;a.loop=true;a.preload='none';a.volume=LOUD;a.src=FILE;let on=true,open=false,raf=0,heard=false;   // heard: `paused` is already false while a browser still thinks about refusing
  const dress=()=>{const p=heard&&!U.muted;btn.innerHTML=(p?icon.sound:icon.mute)+`<span>${p?'Music on':'Play music'}</span>`;btn.setAttribute('aria-pressed',p)};
  const play=()=>{if(on&&!U.muted&&!document.hidden&&!heard)a.play().catch(()=>{}).then(()=>{if(!on)a.pause();dress()})};
  // the touch that sets off must not start the music for half a second
  const leaves=e=>e.type==='keydown'?open&&document.activeElement?.tagName!=='BUTTON':!!e.target.closest?.('.go')||open&&e.target===G.canvas;
  const first=e=>{if(btn.contains(e.target)||leaves(e))return;play()},EV=['pointerup','keydown'];for(const e of EV)addEventListener(e,first,{passive:true});
  const see=()=>{if(document.hidden)a.pause();else play()};document.addEventListener('visibilitychange',see);
  btn.onclick=()=>{const p=heard&&!U.muted;U.mute(p);if(p)a.pause();else play();dress()};
  a.addEventListener('playing',()=>{heard=true;dress()});a.addEventListener('pause',()=>{heard=false;dress()});
  G.on('open',()=>open=true);
  const end=()=>{if(!on)return;on=false;for(const e of EV)removeEventListener(e,first);document.removeEventListener('visibilitychange',see);btn.remove();const t0=performance.now();
    const gone=()=>{heard=false;cancelAnimationFrame(raf);a.pause();a.removeAttribute('src');a.load()};
    // an iPhone does not let a page change how loud a file plays: there it stops while the eyes are closed
    if(!heard||a.volume!==LOUD||U.muted)return gone();
    const fade=()=>{const k=1-(performance.now()-t0)/OUT;if(k<=0||U.muted||document.hidden)return gone();a.volume=LOUD*k*k;raf=requestAnimationFrame(fade)};fade()};
  G.on('start',end);G.on('fail',end);dress();U.root.append(btn);play();
  return{audio:a,end,get on(){return on},get heard(){return heard}}}
