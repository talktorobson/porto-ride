// First the skyline while the city loads, then the flight in from the sea.
import {el,icon} from './shell.js';
import {BIKES} from '../bikes.js';
import {placeOf} from './postcard.js';
/** Porto from the river at dusk, drawn by hand: far hill, near hill with towers, and the bridge. */
const skyline=()=>{const roofs=(x0,x1,y,amp,seed)=>{let d='',x=x0,s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;while(x<x1){const w=9+r()*15,h=y(x)-r()*amp;d+=`L${x.toFixed(1)} ${h.toFixed(1)}`;if(r()>.45)d+=`L${(x+w/2).toFixed(1)} ${(h-3-r()*4).toFixed(1)}`;d+=`L${(x+w).toFixed(1)} ${h.toFixed(1)}`;x+=w}return d};
  const hill=x=>250-95*Math.exp(-(((x-760)/330)**2))-52*Math.exp(-(((x-270)/230)**2)),far=x=>232-60*Math.exp(-(((x-420)/420)**2))-40*Math.exp(-(((x-1150)/300)**2));
  const arch=[];for(let i=0;i<=16;i++){const t=i/16,x=1092+t*236;arch.push([x,300-104*(1-(2*t-1)**2)])}
  const ribs=arch.filter((_,i)=>i>0&&i<16).map(([x,y])=>`M${x} ${y}V188`).join('');
  return `<svg class="sky" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path class="s1" d="M0 420${roofs(0,1600,far,12,77)}L1600 420z"/>
<path class="s2" d="M0 420${roofs(0,1080,hill,15,1234)}L1086 190L1086 420z"/>
<path class="s2" d="M609 178h22v-74h-2v-14h-3v-13l-5-14-1-8-1 8-5 14v13h-3v14h-2z"/><path class="s2" d="M631 180v-26l22-12 22 12v26z"/>
<path class="s2" d="M790 176v-60h4v-6q8-12 16 0v6h4v18h34v-18h4v-6q8-12 16 0v6h4v60z"/><path class="s2" d="M880 184v-42h74v42z"/>
<path class="s2" d="M1330 420V188h20q60-24 118-22v-20q22-24 44 0v20l88 6v248z"/>
<path class="b1" d="M1070 188H1345M1086 300H1336"/><path class="b2" d="${ribs}M${arch.map(p=>p.join(' ')).join('L')}"/><path class="b1" d="M${arch.map(([x,y])=>x+' '+(y+Math.abs(x-1210)*.09)).join('L')}"/>
<rect class="river" y="330" width="1600" height="90"/><path class="s3" d="M300 338q60 10 150 0l14-9q-6 17-22 21H320q-16-3-20-12zM372 334v-46M372 290q34 6 34 30h-34M900 342q50 8 120 0l11-7q-5 14-18 17h-97q-12-3-16-10zM958 338v-38M958 302q28 5 28 25h-28"/></svg>`};
export function makeIntro(G,U){const T=G.THREE,box=el('div','load',skyline()),bar=el('div','bar','<i></i>'),sent=!!G.spot,front=el('div','front',sent?'<h1>A postcard from Porto</h1><p>Someone stopped on a bike ride and sent you the view.</p>':'<h1>Ride a bike through Porto</h1><p>Real streets, real hills, the river always somewhere below.</p>'),go=el('button','go',sent?'Ride from here':'Start riding'),else_=el('button','quiet elsewhere','Choose where to start'),air=el('button','quiet elsewhere air',icon.plane+'Throw a paper airplane');
  // the bikes to choose from, while the city still loads
  const picks=el('fieldset','bikes','<legend>Choose your bike</legend>'+Object.entries(BIKES).map(([k,b])=>`<label><input type="radio" name="bike" value="${k}"${k===U.bike?' checked':''}><img src="assets/bike/pick_${k}.webp" width="236" height="320" alt=""><b>${b.name}</b></label>`).join(''));picks.onchange=e=>U.ride(e.target.value);
  U.root.append(box,front);front.append(...sent?[]:[picks],bar,go,air,else_);go.hidden=else_.hidden=air.hidden=true;let v=0,shown=0;const line=bar.firstChild;
  G.on('progress',p=>v=Math.max(v,p*.92));const raf=()=>{shown+=(v-shown)*.12;line.style.transform=`scaleX(${shown})`;if(v<1||shown<.995)requestAnimationFrame(raf);else bar.classList.add('off')};raf();
  G.on('fail',()=>{front.querySelector('p').textContent='The city could not be loaded. Please try again in a moment.';bar.hidden=true});
  const done=()=>{v=1;box.classList.add('off');setTimeout(()=>box.remove(),1400)};
  const S={done(){done();front.remove()}};
  /** Begin the flight. land(): called when the rider takes over. */
  S.fly=(land,choose,plane)=>{if(sent)front.querySelector('p').textContent=`Someone stopped at ${placeOf(G).name} and sent you the view.`;
    const cam=G.camera,ride=G.ride,p=ride.pos,f=[-Math.sin(ride.yaw),-Math.cos(ride.yaw)],end=new T.PerspectiveCamera;
    G.freeCamera=true;G.focus=new T.Vector3().copy(p);ride.camera(end,0);end.updateMatrixWorld();
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    const E=end.position,way0=[[0,-6500,150,270],[1.6,-5300,78,60],[2.9,-4200,58,110],[3.9,-3300,44,30],[4.8,-2490,29,-152],[5.5,-1900,52,20],[6.4,-1200,84,330],[7.35,-560,96,690],[8.1,-130,92,745],[8.75,170,98,690],[9.35,350,108,560],[9.9,330,118,410],[10.6,150,128,310],[11.25,-70,128,335],[11.95,-250,100,415],[12.6,-325,62,515],[13.4,p.x-f[0]*62,p.y+21,p.z-f[1]*62],[14.4,p.x-f[0]*17,p.y+5.2,p.z-f[1]*17],[15.5,E.x,E.y,E.z]];
    const path=new T.CatmullRomCurve3(way0.map(k=>V(k[1],k[2],k[3])),false,'centripetal');path.arcLengthDivisions=1800;
    const LEN=15.5,a=new T.Vector3,b=new T.Vector3,m=new T.Matrix4,q=new T.Quaternion,up=V(0,1,0),fov=ride.fov;let t=sent?LEN:0,warm=0,over=false,first=true;
    // seconds to way flown: quick over the sea, slow around the cathedral, still at the end
    const ls=path.getLengths(),key=way0.map((k,i)=>[k[0],ls[i*100]/ls[1800]]),slope=key.map((k,i)=>{if(i===key.length-1)return 0;const r=(key[i+1][1]-k[1])/(key[i+1][0]-k[0]);if(!i)return r;const l=(k[1]-key[i-1][1])/(k[0]-key[i-1][0]);return 2*l*r/(l+r)});
    const way=s=>{let i=1;while(i<key.length-1&&key[i][0]<s)i++;const[x0,y0]=key[i-1],[x1,y1]=key[i],h=x1-x0,u=Math.min(1,(s-x0)/h),u2=u*u,u3=u2*u;return Math.min(1,(2*u3-3*u2+1)*y0+(u3-2*u2+u)*h*slope[i-1]+(3*u2-2*u3)*y1+(u3-u2)*h*slope[i])};
    const smooth=(x,y,s)=>{s=Math.max(0,Math.min(1,(s-x)/(y-x)));return s*s*(3-2*s)};
    const pose=()=>{const s=way(Math.min(t,LEN));path.getPointAt(Math.min(1,s),a);path.getPointAt(Math.min(1,s+.022+.02*(1-s)),b);b.y-=6+a.distanceTo(b)*.1;cam.position.copy(a);
      if(a.distanceToSquared(b)>.5){m.lookAt(a,b,up);q.setFromRotationMatrix(m)}q.slerp(end.quaternion,smooth(13.2,15.1,t));if(first)cam.quaternion.copy(q);else cam.quaternion.slerp(q,t>=LEN?1:.14);first=false;const F=fov-14*(1-smooth(9.5,15,t));if(Math.abs(cam.fov-F)>.02){cam.fov=F;cam.updateProjectionMatrix()}cam.updateMatrixWorld()};
    const begin=then=>{if(over)return;over=true;removeEventListener('pointerdown',tap);front.classList.add('off');setTimeout(()=>front.remove(),700);
      const fin=()=>{done();G.tick.splice(G.tick.indexOf(step),1);G.freeCamera=false;G.focus=null;cam.fov=fov;cam.updateProjectionMatrix();land();if(then===plane)plane()};
      if(t>LEN-.8)fin();else U.blink(fin)};
    const tap=e=>{if(e.target===G.canvas&&!U.map?.open)begin()};
    const step=dt=>{if(over||U.map?.open)return;if(warm<9e9){const now=performance.now();warm+=Math.min(1,(now-(S.w||now))/1000);S.w=now;v=Math.min(.99,.9+warm*.02);pose();if(warm>1.2&&G.streams.idle||warm>20){warm=9e9;done();bar.classList.add('off');go.hidden=else_.hidden=false;air.hidden=!!G.lite||sent;requestAnimationFrame(()=>{go.classList.add('on');air.classList.add('on');else_.classList.add('on')});addEventListener('pointerdown',tap);G.emit('open')}return}t+=dt;pose()};
    G.tick.push(step);go.onclick=begin;S.key=begin;else_.onclick=()=>choose?.();air.onclick=()=>begin(plane);
    // the rider was put somewhere else: no flight, just open the eyes there
    S.skip=()=>{if(over)return;over=true;removeEventListener('pointerdown',tap);front.classList.add('off');setTimeout(()=>front.remove(),700);U.blink(()=>{done();G.tick.splice(G.tick.indexOf(step),1);G.freeCamera=false;G.focus=null;cam.fov=fov;cam.updateProjectionMatrix();land();const s=G.world.nearestStreet(p.x,p.z,300,{});U.toast('Here is your bike',s?.name?`You start at ${s.name}.`:'Mind the hills.','',5)},()=>G.streams.idle)};
    S.at=x=>{warm=9e9;t=x}};
  return S}
