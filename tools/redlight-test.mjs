// node tools/redlight-test.mjs [seconds] — lets the traffic run at busy junctions without drawing: nobody drives over the line at red, cars wait there and set off again at green.
import {serve,launch} from './browser.mjs';
const S=+(process.argv[2]||80),sv=await serve(),b=await launch(),at=[[-110,-275],[-1560,-1400],[-5930,-1300]];let bad=0;
const run=async([x,z])=>{const p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>{bad++;console.log('pageerror',e.message)});
  await p.goto(`${sv.url}?still=1&skip=people,river,facades,sound,ui,race,bike,green,clutter,names&at=${x},${z}`);await p.waitForFunction('window.__ready',null,{timeout:170000});
  return p.evaluate(async S=>{const G=window.G,{shows}=await import('./js/mods/signals.js'),T=G.traffic,L=G.street.posts,dt=1/30,was=new Map,o={lights:L.length,over:0,ran:[],waited:0,longest:0,m:0,s:0,gone:0};
    for(let i=0;i<200;i++){G.streams.update(G.ride.pos.x,G.ride.pos.z,30);if(G.streams.idle)break;await new Promise(f=>setTimeout(f,10))}o.lights=L.length;G.time=0;const red=new Map;
    for(let t=0;t<S;t+=dt){G.time+=dt;const seen=T.cars.map(c=>[c,c.x,c.z,c.hold,c.v]);for(const f of G.tick)f(dt,G);
      for(const l of L){if(shows(l.phase,G.time))red.set(l,0);else red.set(l,(red.get(l)??9)+dt)}
      for(const[c]of seen){if(c.n==='metro'||c.dead)continue;const h=c.d.hl,x=c.x-Math.sin(c.yaw)*h,z=c.z-Math.cos(c.yaw)*h,q=was.get(c);was.set(c,[x,z]);if(!c.railed){o.m+=c.v*dt;o.s+=dt}
        const w=c.held=c.hold&&c.v<.1?(c.held||0)+dt:0;if(w>1&&w-dt<=1)o.waited++;o.longest=Math.max(o.longest,w);
        if(q&&Math.hypot(x-q[0],z-q[1])<2)for(const l of L){const a=(q[0]-l.x)*l.dx+(q[1]-l.z)*l.dz,b=(x-l.x)*l.dx+(z-l.z)*l.dz;if(a>0||b<=0||Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx)>l.w||-Math.sin(c.yaw)*l.dx-Math.cos(c.yaw)*l.dz<.7)continue;o.over++;if(red.get(l)>.5)o.ran.push([c.n,Math.round(x),Math.round(z),'red for '+red.get(l).toFixed(1)+' s',c.v.toFixed(1)+' m/s'])}}
      const now=new Set(T.cars);for(const[c,X,Z,h]of seen)if(!now.has(c)&&h&&Math.hypot(X-G.ride.pos.x,Z-G.ride.pos.z)<200)o.gone++;
      if((t*30|0)%150===0)await new Promise(f=>setTimeout(f))}
    return o},S)};
const R=await Promise.all(at.map(run));await b.close();sv.close();let waited=0,over=0;
R.forEach((o,i)=>{waited+=o.waited;over+=o.over;console.log(`${at[i]}: ${o.lights} lights, ${o.over} cars over a line, ${o.waited} waits at red, longest ${o.longest.toFixed(0)} s, ${o.ran.length} ran a red, ${o.gone} vanished while waiting, average ${(o.m/o.s*3.6).toFixed(1)} km/h`);for(const r of o.ran.slice(0,8))console.log('  FAIL ran a red',r.join(' '));if(o.ran.length)bad++;if(o.gone>3){bad++;console.log('  FAIL cars run into the queue')}if(o.longest>75){bad++;console.log('  FAIL somebody waits for ever')}});
if(waited<10||over<20){bad++;console.log('FAIL hardly any traffic at the lights')}process.exitCode=bad?1:0;
