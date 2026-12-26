// node tools/lights-test.mjs [pages] — places every traffic light of the city without drawing and checks where its post stands.
// Fails when one stands on a lane, off the edge of a street, on a crossing, in a wall or facing the wrong way, or when too many find no place.
import {serve,launch} from './browser.mjs';
const n=+(process.argv[2]||3),sv=await serve(),b=await launch();let bad=0;
const part=async i=>{const p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>{bad++;console.log('pageerror',e.message)});
  await p.goto(`${sv.url}?still=1&skip=traffic,people,river,facades,sound,ui,bike,green,clutter,names&x=0&z=0`);await p.waitForFunction('window.__ready',null,{timeout:170000});
  return p.evaluate(async([i,n])=>{const G=window.G,W=G.world,S=G.street,{ready,inside}=await import('./js/mods/site.js'),{offLane}=await import('./js/mods/signals.js');
    G.streams.list=G.streams.list.filter(o=>['solid','masks','houses'].includes(o.name));const tiles=new Map,put=[],lost=[],wrong=[];
    for(const l of[...S.lit.values()].flat()){const k=Math.floor(l.x/1000)+'_'+Math.floor(l.z/1000);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(l)}
    for(const[k,ls]of[...tiles].filter((_,q)=>q%n===i)){const left=new Set(ls);while(left.size){const o=[...left][0],near=[...left].filter(l=>Math.hypot(l.x-o.x,l.z-o.z)<70);
      for(let t=0;t<400;t++){G.streams.update(o.x,o.z,60);if(W.maskAt(o.x,o.z)&&!G.streams.list.some(s=>s.pending.size))break;await new Promise(f=>setTimeout(f,5))}
      const ok=await ready(G,o.x,o.z);for(const l of near){left.delete(l);const at=[+l.x.toFixed(0),+l.z.toFixed(0),W.net.names[W.net.name[l.s]]];if(!ok){lost.push(at);continue}
        let q=null;const C={put:(m,x,z,yaw)=>q={x,z,yaw}};S.lightPost(C,l);if(!q){lost.push(at);continue}put.push([q.x,q.z,q.yaw]);
        const m=W.maskAt(q.x,q.z),why=[];if(offLane(W,q.x,q.z)<.3)why.push('on a lane');if(m.road>-.25||m.road<-2)why.push('not at the edge of a street');if(inside(G,q.x,q.z))why.push('in a house');
        const sx=q.x-l.x,sz=q.z-l.z,side=Math.sign(sx*-l.dz+sz*l.dx)||1;for(const d of[2,4])if((W.maskAt(q.x-l.dz*side*d,q.z+l.dx*side*d)?.road??-1)>.5){why.push('between two roadways');break}
        if(Math.sin(q.yaw)*l.dx+Math.cos(q.yaw)*l.dz>-.6)why.push('turned away');if(Math.hypot(q.x-l.x,q.z-l.z)>30)why.push('far from its place');if(why.length)wrong.push([...at,why.join(', ')])}}}
    return{put,lost,wrong}},[i,n])};
const r=await Promise.all(Array.from({length:n},(_,i)=>part(i)));await b.close();sv.close();const all=k=>r.flatMap(q=>q[k]),put=all('put'),lost=all('lost'),wrong=all('wrong'),total=put.length+lost.length;
console.log(`${total} traffic lights planned, ${put.length} stand beside a lane, ${lost.length} found no place, ${wrong.length} stand wrong`);for(const w of wrong.slice(0,20))console.log('FAIL',w.join(' '));if(process.env.LIST)console.log(JSON.stringify({put,lost}));
if(wrong.length)bad++;if(total<900||lost.length>total*.15){bad++;console.log('FAIL too few lights')}process.exitCode=bad?1:0;
