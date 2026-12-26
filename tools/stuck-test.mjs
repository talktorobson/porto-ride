// node tools/stuck-test.mjs [outdir] : nobody gets stuck. Rides into things on the river front with one touch on a phone screen, stands in a flower pot, and checks that holding the thumb always leads out.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const out=process.argv[2]||'/tmp/stuck-test';fs.mkdirSync(out,{recursive:true});
const sv=await serve(),b=await launch();let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',w,i);if(!ok)bad++};
const c=await b.newContext({viewport:{width:393,height:700},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>check('page error',false,e.message));
await drawLess(p,15);await p.goto(sv.url+'?nointro');const wait=(f,timeout=120000)=>p.waitForFunction(f,null,{timeout});await wait("window.G&&G.mode==='ride'&&G.clutter&&G.streams.idle");
const cdp=await c.newCDPSession(p),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]}),shot=async n=>{await fresh(p);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85,timeout:240000})};
// a real thumb, the bike standing in the middle of a planter, as if the planter had loaded under it
const pot=await p.evaluate(()=>{const P=G.ride.pos,l=[];for(const o of G.streams.list)for(const e of o.live.values())for(const q of e?.userData?.cell?.l||[])if(q[0]==='box3')l.push(q);l.sort((a,b)=>Math.hypot(a[1]-P.x,a[3]-P.z)-Math.hypot(b[1]-P.x,b[3]-P.z));const q=window.pot=l[0];return q&&[q[1],q[3]]});
check('there is a planter on the quay',!!pot,String(pot));
await p.evaluate("G.ride.place(pot[1],pot[3],pot[4]);G.ride.pitch=-.9;window.far=()=>Math.hypot(G.ride.pos.x-pot[1],G.ride.pos.z-pot[3])");await shot('in-the-pot');
await send('touchStart',200,430);await wait('G.ride.out');check('holding the thumb walks the bike out',true);await wait('!G.ride.out&&far()>2');check('and rides on',await p.evaluate("G.ride.v>.3&&!G.world.collide(G.ride.pos.x,G.ride.pos.z,G.ride.pos.y+.3,.27).hit"),(await p.evaluate('far()')).toFixed(1)+' m away');await send('touchEnd');await shot('out-of-the-pot');
// the same physics without waiting for pictures: ride at everything near the start from eight sides, then only hold
const r=await p.evaluate(()=>{G.mode='test';G.ui.blink=f=>f();const R=G.ride,W=G.world,I=R.input,L=[],t0=performance.now();let ms=0;const way=R.wayOut.bind(R);R.wayOut=(...a)=>{const t=performance.now(),w=way(...a);ms=Math.max(ms,performance.now()-t);return w};
  for(const q of G.riverside.blocks)if(!/person|photo|chat|forecourt/.test(q.kind))L.push([q.kind,q.x,q.z]);for(const o of G.streams.list)for(const e of o.live.values())for(const q of e?.userData?.cell?.l||[])if(q[5]?.post||q[5]?.box)L.push([q[0],q[1],q[3]]);L.sort((a,b)=>Math.hypot(a[1]+162,a[2]-577)-Math.hypot(b[1]+162,b[2]-577));
  const run=s=>{for(let k=0;k<s*30;k++){R.fall=null;R.daze=0;R.update(1/30)}},in0=(x,z)=>W.collide(x,z,R.pos.y+.3,.27).hit;let n=0,inside=0;const stuck=[],kinds=new Set;
  for(const[k,x,z]of L.slice(0,160))for(let a=0;a<8;a++){if(performance.now()-t0>60000)break;const y=a*Math.PI/4,X=x+Math.sin(y)*4,Z=z+Math.cos(y)*4,h=W.heightAt(X,Z);if(h<W.level+.5||W.collide(X,Z,h+.3,.4).hit)continue;R.place(X,Z,y);Object.assign(I,{go:1,turn:0,brake:0,boost:0,ease:0});
    n++;kinds.add(k);run(3);if(!R.out&&in0(R.pos.x,R.pos.z))inside++;const A=R.pos.x,B=R.pos.z;let far=0;for(let q=0;q<32&&far<1.5;q++){run(.25);far=Math.max(far,Math.hypot(R.pos.x-A,R.pos.z-B))}if(far<1.5)stuck.push(k+' '+A.toFixed(1)+','+B.toFixed(1))}
  return{n,inside,stuck,kinds:[...kinds].join(' '),ms:Math.round(ms)}});
check('rode at things and never got stuck',r.n>200&&!r.stuck.length,`${r.n} tries at ${r.kinds}, longest search ${r.ms} ms${r.stuck.length?', stuck at '+r.stuck.join(' / '):''}`);check('and never got into one',!r.inside,r.inside+' times');
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
