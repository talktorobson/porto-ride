// node tools/riverside-check.mjs ["x,z" ...] : stands at places on both banks and looks for things that overlap, float, sink or block the way.
import {execFileSync} from 'child_process';import path from 'path';
const at=process.argv.slice(2),P=at.length?at:['-140,570','-30,555','-270,595','-100,840','-280,893','-440,935','-600,930'],dir=path.dirname(new URL(import.meta.url).pathname);
const look=()=>{const W=G.world,R=G.riverside,S=G.street,B=R.blocks,out=[],say=(k,b,o)=>out.push(`${k} ${b.kind||b[0]} ${(b.x??b[1]).toFixed(1)},${(b.z??b[3]).toFixed(1)}${o?' / '+o:''}`);
  const corner=(b,m=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[b.x+u*(b.w-m)*b.c+v*(b.d-m)*b.s,b.z-u*(b.w-m)*b.s+v*(b.d-m)*b.c]);
  const meet=(a,b)=>{let deep=9;for(const[p,q]of[[a,b],[b,a]])for(const ax of[[p.c,-p.s],[p.s,p.c]]){const f=o=>corner(o).map(v=>v[0]*ax[0]+v[1]*ax[1]),A=f(p),C=f(q);deep=Math.min(deep,Math.min(Math.max(...A),Math.max(...C))-Math.max(Math.min(...A),Math.min(...C)))}return deep};
  B.forEach((b,i)=>{if(b.kind==='forecourt')return;for(let j=i+1;j<B.length;j++){const o=B[j];if(o.kind==='forecourt'||Math.hypot(b.x-o.x,b.z-o.z)>30)continue;const d=meet(b,o);if(d>.06)say('overlap '+d.toFixed(2),b,o.kind+' '+o.x.toFixed(1)+','+o.z.toFixed(1))}
    if(b.kind==='pavilion'||b.kind==='fountain'||b.kind==='post')return;
    for(const[x,z]of corner(b,.05)){const m=W.maskAt(x,z),g=W.heightAt(x,z);if(m&&m.road>-.2)say('on the road',b);if(g<W.level+.6)say('in the river',b);if(W.surfaceAt(x,z,g+1.2).y>g+.15)say('under a deck',b);for(const l of R.lanes){const t=Math.max(0,Math.min(1,((x-l.ax)*l.dx+(z-l.az)*l.dz)/l.L/l.L)),d=Math.hypot(l.ax+l.dx*t-x,l.az+l.dz*t-z);if(l.ped&&d<1.25)say('in the way '+d.toFixed(2),b)}}
    // house walls through a block
    if(!S.clear(b.x,b.z,Math.min(b.w,b.d)*.8,true)&&!['tables','box','board','heater','screen','stall','kiosk','poster','bench','busker','tub'].includes(b.kind))say('wall',b)});
  // things of street.js and clutter.js inside a block, and feet off the ground
  for(const o of G.streams.list)for(const e of o.live.values()){const pl=e?.userData?.plan,l=e?.userData?.cell?.l;if(!l)continue;if(!pl){for(const q of l){const h=R.hit(q[1],q[3],.05);if(h&&h.kind!=='forecourt'&&q[2]<W.heightAt(q[1],q[3])+1.6)say('shares a place',q,h.kind)}continue}
    for(const q of l){const g=S.gy(q[1],q[3]),d=q[2]-g;if(q[0]==='rseat'?d>1.0||d<-.09:Math.abs(d)>.12)say('feet '+d.toFixed(2),q)}
    for(const q of pl.d)if(/^(col|one|box|stand|stall|bench|tub|poster|kiosk)/.test(q.k)&&q.y-S.gy(q.x,q.z)<1.2){const d=q.y-S.gy(q.x,q.z);if(d<-.09||d>.13&&!pl.d.some(p=>p.k==='deck'&&Math.hypot(p.x-q.x,p.z-q.z)<.1))say('height '+d.toFixed(2),{kind:q.k,x:q.x,z:q.z})}}
  return{blocks:B.length,seats:[...G.streams.list].flatMap(o=>[...o.live.values()]).reduce((n,e)=>n+(e?.userData?.plan?.l.length||0),0),out:[...new Set(out)]}};
let bad=new Set;for(const p of P){let t;try{t=execFileSync('node',[dir+'/shot.mjs','/tmp/riverside-check.jpg','at='+p+(process.env.X?'&'+process.env.X:''),'500','300'],{env:{...process.env,TOUCH:'1',EVAL:`(${look})()`}}).toString()}catch(e){console.log(p,'failed',e.message);continue}const j=t.split('\n').find(l=>l.startsWith('{"blocks'));if(!j){console.log(p,t.slice(0,300));continue}const r=JSON.parse(j);console.log(p,r.blocks,'things',r.seats,'places for people',r.out.length,'faults');r.out.forEach(o=>bad.add(o))}
console.log([...bad].sort().join('\n')||'nothing overlaps, floats or blocks the way');
