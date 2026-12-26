// Taking in the view: a foot down, nothing on the screen, and the head turns all the way round.
import {el} from './shell.js';
export function makeGaze(G,U){const ride=G.ride,I=ride.input,say=el('p','gaze');U.root.append(say);let home=false,shown=0;
  const V={on:false};
  /** Stop, if still rolling, and look. */
  V.begin=()=>{if(V.on||ride.fall||G.mode!=='ride')return;V.on=G.gaze=true;home=false;U.root.classList.add('gazing');say.textContent=G.touch||U.root.classList.contains('touch')?'Swipe to look, hold still to ride on':'Drag to look, hold W to ride on';say.classList.add('on');shown=4};
  /** Eyes back on the street, at once if something else comes up. */
  V.end=now=>{if(!V.on)return;V.on=G.gaze=false;I.ease=0;U.root.classList.remove('gazing');say.classList.remove('on');ride.lookX=Math.atan2(Math.sin(ride.lookX),Math.cos(ride.lookX));if(now)ride.lookX=ride.lookY=0;else home=true};
  V.tick=dt=>{if(V.on){if(I.go||ride.fall)return V.end(!!ride.fall);if(ride.v>.3)I.ease=1;else I.ease=0;if(shown>0&&(shown-=dt)<=0)say.classList.remove('on')}
    else if(home){const k=Math.exp(-dt*7);ride.lookX*=k;ride.lookY*=k;if(Math.abs(ride.lookX)+Math.abs(ride.lookY)<.01){ride.lookX=ride.lookY=0;home=false}}};
  G.on('crash',()=>V.end(true));
  // a mouse that drags while the bike stands wants to look, not to read the keys
  let x=null,y=0;G.canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){x=e.clientX;y=e.clientY;home=false}});addEventListener('pointerup',()=>x=null);
  G.canvas.addEventListener('pointermove',e=>{if(x!==null&&!V.on&&Math.abs(ride.v)<.3&&!I.go&&Math.hypot(e.clientX-x,e.clientY-y)>6)V.begin()});
  return V}
