// What the rider sees: one line at the top with the round map, where this is or where to turn, how steep, how fast, and the menu. The street below stays free.
import {el,icon,fit,brief} from './shell.js';
import {hoodAt} from './data.js';
import {ASSIST} from '../../ride.js';
const cap=(k,name=k)=>`<kbd data-k="${k}">${name}</kbd>`,row=(k,t,name)=>`<li data-r="${k}">${cap(k,name)}<span>${t}</span></li>`;
// drawn, because the font has no arrows to the side
const arr=(turn,say)=>`<svg viewBox="0 0 16 16" role="img" aria-label="${say}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path transform="rotate(${turn} 8 8)" d="M8 13.500V3M3.500 7 8 2.500 12.500 7"/></svg>`,UP=arr(0,'up arrow');
/** How to play with a keyboard: the riding keys as they lie under the left hand, the others as a list. */
const GUIDE=`<div class="guide" role="group" aria-label="How to ride"><div class="ways4"><span class="w">Pedal</span>${cap('W','W / '+UP)}<span class="a">Left</span>${cap('A','A / '+arr(270,'left arrow'))}${cap('S','S / '+arr(180,'down arrow'))}${cap('D','D / '+arr(90,'right arrow'))}<span class="d">Right</span><span class="s">Brake, back up</span></div>
<ul>${row('Shift','Hold with W to go faster')}${row('Q','Change the electric help')}${row('B','Ring the bell, or tap W twice')}${row('C','Look back')}${row('H','Race down to the Ribeira')}${row('V','Send a postcard')}</ul><ul>${row('T','Take in the view, or drag')}${row('M','Map and directions')}${row('E','Jump to a bike dock')}${row('F','Throw a paper airplane')}${row('Esc','Menu')}${row('R','Fix the bike')}</ul><p>Hold <b>W</b> or ${UP} to start riding.</p></div>`;
export function makeHud(G,U){const W=G.world,ride=G.ride,h=el('div','hud',`<div class="top"><button class="where"><canvas class="mini" role="img" aria-label="Open the big map"></canvas><span class="words"><b class="street"></b><span class="at"></span></span></button>
<div class="slope"><svg viewBox="0 0 40 24" aria-hidden="true"><path d="M3 20h34" class="base"/><path d="M3 20h34" class="ramp"/></svg><span></span></div><button class="speed"><b>0</b><span></span><i><u></u></i></button><button class="men" aria-label="Menu">${icon.menu}</button></div>
<div class="offers"></div>${GUIDE}`);
  U.root.append(h);const $=s=>h.querySelector(s),mini=$('.mini'),q=mini.getContext('2d'),street=$('.street'),at=$('.at'),speed=$('.speed b'),ramp=$('.ramp'),grade=$('.slope span'),slope=$('.slope'),men=$('.men');
  const offers=$('.offers'),H={el:h,mini},fast=$('.speed'),help=$('.speed span'),cell=$('.speed u');fast.onclick=()=>U.power.next();let said='';
  /** Under the speed: how much the motor helps, and what is left in the battery. */
  const power=()=>{const a=ASSIST[ride.help].name,c=Math.ceil(ride.charge*100),k=a+c;if(k===said)return;said=k;help.textContent=a;cell.style.width=c+'%';fast.classList.toggle('low',c<=15);fast.setAttribute('aria-label',`Electric help: ${a}, battery ${c} percent. Change it`)};
$('.where').onclick=()=>U.openMap();men.onclick=()=>U.pause();
  /** A button under the top line, there only while the bike stands, like the guide. sign: an svg, ready(): whether it can be used yet. */
  H.offer=(name,sign,text,run,ready=()=>true)=>{const b=document.createElement('button');b.className='pill '+name;b.innerHTML=sign+text;b.onclick=run;b.hidden=true;b.ready=ready;offers.append(b)};
  H.offer('toss',icon.plane,'Throw a paper airplane',()=>G.plane.open(),()=>!!G.plane);
  /** The way finding shows its turns in place of the street name. */
  H.turns=e=>$('.where').append(e);H.way=on=>$('.where').classList.toggle('way',on);
  /** A dot on the menu says that the bike needs fixing. */
  H.harm=on=>{H.harmed=on;$('.guide').classList.toggle('harm',on);men.classList.toggle('harm',on);men.setAttribute('aria-label',on?'Menu, your bike needs fixing':'Menu')};
  // the guide stands there whenever the bike stands still, and leaves the street free once it rolls. A key lights up while it is held
  const guide=$('.guide'),code={KeyW:'W',ArrowUp:'W',KeyS:'S',ArrowDown:'S',KeyA:'A',ArrowLeft:'A',KeyD:'D',ArrowRight:'D',ShiftLeft:'Shift',ShiftRight:'Shift',KeyB:'B',KeyM:'M',KeyE:'E',KeyC:'C',KeyR:'R',KeyQ:'Q',KeyT:'T',KeyF:'F',KeyH:'H',KeyV:'V',Escape:'Esc'};let stood=9,open=false;
  const press=e=>{const k=code[e.code];if(k)guide.querySelector(`kbd[data-k="${k}"]`).classList.toggle('down',e.type==='keydown')};addEventListener('keydown',press);addEventListener('keyup',press);addEventListener('blur',()=>guide.querySelectorAll('.down').forEach(k=>k.classList.remove('down')));
  const teach=dt=>{const still=Math.abs(ride.v)<.3&&!ride.input.go&&!ride.fall&&!G.gaze;stood=still?stood+dt:0;const on=stood>.7;if(on!==open){open=on;guide.classList.toggle('on',on)}if(on)for(const b of offers.children)b.hidden=!b.ready();offers.classList.toggle('on',on)};
  /** Streets by name around a point, nearest first. */
  const near=(x,z,y,r)=>{const n=W.net,best=new Map();for(let a=Math.floor((x-r)/50);a<=Math.floor((x+r)/50);a++)for(let b=Math.floor((z-r)/50);b<=Math.floor((z+r)/50);b++){const l=W.segCells.get(a*4096+b);if(!l)continue;for(let k=0;k<l.length;k+=2){const s=l[k],i=l[k+1],nm=n.name[s];if(!nm||n.cls[s]===0||n.lv[i]&2)continue;const ax=n.px[i],az=n.pz[i],dx=n.px[i+1]-ax,dz=n.pz[i+1]-az,L=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/L;t=t<0?0:t>1?1:t;const Y=n.py[i]+(n.py[i+1]-n.py[i])*t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z)+Math.max(0,Math.abs(Y-y)-3)*3+(n.cls[s]>=9?2:0);if(d<r&&!(best.get(nm)<=d))best.set(nm,d)}}return[...best].sort((a,b)=>a[1]-b[1])};
  let cur=0,next=0,want=0,seen=0;H.street='';
  const where=()=>{const p=ride.pos,l=near(p.x,p.z,p.y,60);if(cur){const c=l.find(e=>e[0]===cur);if(c)c[1]-=4;l.sort((a,b)=>a[1]-b[1])}const hood=hoodAt(p.x,p.z),N=W.net.names;
    if(!l.length||l[0][1]>45){fit(street,hood);fit(at,ride.surface==='sand'?'on the sand':'Porto');H.street=hood;cur=0;return}
    if(l[0][0]!==cur){const old=l.find(e=>e[0]===cur);if(want!==l[0][0]&&old&&old[1]<l[0][1]+9){want=l[0][0];seen=0;return}cur=l[0][0]}const name=N[cur],x=l.find(e=>e[0]!==cur&&N[e[0]]!==name);H.street=name;
    fit(street,name,brief(name));if(x)fit(at,`at ${N[x[0]]}, ${hood}`,`at ${brief(N[x[0]])}, ${hood}`,hood);else fit(at,hood)};
  let size=0,R=0,dpr=1,f=1;const measure=()=>{const c=mini.clientWidth||56;f=Math.min(1,.3+c/250);dpr=Math.min(2,devicePixelRatio||1);size=Math.round(c*dpr);if(mini.width!==size)mini.width=mini.height=size;R=size/2};measure();addEventListener('resize',measure);
  let zoom=.62;const draw=()=>{const p=ride.pos,k=zoom*(.5+f/2)*dpr,c=Math.cos(ride.yaw),s=Math.sin(ride.yaw);q.setTransform(1,0,0,1,0,0);q.fillStyle='#ebe5d9';q.fillRect(0,0,size,size);
    // forward is up; the rider sits a little below the middle
    const cy=R*1.22;q.setTransform(c*k,s*k,-s*k,c*k,R-(p.x*c-p.z*s)*k,cy-(p.x*s+p.z*c)*k);
    const r=R*1.6/k;U.atlas?.pictures&&U.atlas.draw(q,[p.x-r,p.z-r,p.x+r,p.z+r],k,.25);
    U.nav?.line(q,k/f);U.power?.dots(q,k/f,r);U.finds?.dots(q,k/f,r);
    q.setTransform(1,0,0,1,R,cy);q.beginPath();const u=dpr*(3+4.5*f);q.moveTo(0,-u*1.25);q.lineTo(u*.9,u);q.lineTo(0,u*.5);q.lineTo(-u*.9,u);q.closePath();q.fillStyle='#1d4fa3';q.strokeStyle='#fff';q.lineWidth=dpr*(1+1.6*f);q.lineJoin='round';q.stroke();q.fill();
    // north stays on the rim
    const nx=s*(R-7*dpr),nz=-c*(R-7*dpr);q.setTransform(1,0,0,1,R+nx,R+nz);q.beginPath();q.arc(0,0,6.5*dpr,0,7);q.fillStyle='#232a33';q.fill();q.fillStyle='#fff';q.font=`700 ${8.5*dpr}px Figtree,sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillText('N',0,.6*dpr)};
  let t1=0,t2=0,lv=-1,lg=99;
  H.tick=dt=>{if((t1-=dt)<=0){t1=.25;where()}if((t2-=dt)<=0){t2=1/30;const z=ride.speed>9?.5:.62;zoom+=(z-zoom)*.03;draw()}
    const v=Math.round(ride.speed*3.6);if(v!==lv){speed.textContent=lv=v}const g=Math.round(ride.grade*Math.sign(ride.v<-.2?-1:1)*100);if(g!==lg){lg=g;grade.textContent=Math.abs(g)<2?'flat':Math.abs(g)+'%';slope.classList.toggle('hard',g>=9);const y=Math.max(-16,Math.min(16,g*.9));ramp.setAttribute('d',y>=0?`M3 20 37 ${20-y}V20z`:`M3 ${20+y} 37 20H3z`)}
    power();teach(dt)};
  H.show=v=>h.classList.toggle('on',v);return H}
