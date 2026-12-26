// node tools/camera-test.mjs : 24 hard falls around the Ribeira, on a computer and on a phone. How near does the camera of the scene come to the rider between the crash and lying still?
// A body wedged between walls can leave no room, so a few near ones are allowed.
import {serve,launch} from './browser.mjs';
const sv=await serve(),b=await launch();let bad=0;
await Promise.all([0,1].map(async T=>{const p=await b.newPage({viewport:T?{width:390,height:700}:{width:900,height:500},...(T?{hasTouch:true,isMobile:true}:{})});p.on('pageerror',e=>{bad++;console.log('pageerror',e.message)});
await p.goto(sv.url+'?still=1&hud=1&at=-162,577&skip=sound,river,outer,centre,clutter');await p.waitForFunction('window.__ready&&G.drama',null,{timeout:170000});
const falls=await p.evaluate(()=>{const R=G.ride,C=G.camera,W=G.world,P=new G.THREE.Vector3,out=[];G.drama.hold=true;G.mode='ride';
  const run=(s,see,until)=>{for(let t=0;t<s;t+=1/30){const dt=1/30*(G.pace||1);G.time+=dt;R.update(dt);for(const f of G.tick)f(dt,G);R.camera(C,dt);C.updateMatrixWorld();for(const f of G.late)f(dt,G);see?.();if(until?.())return}};
  for(let d=3;d<60&&out.length<24;d+=2.3)for(let a=d;a<d+6.2&&out.length<24;a+=2.1){const x=-162+Math.sin(a)*d,z=577+Math.cos(a)*d,y=W.heightAt(x,z);if(W.collide(x,z,y+.3,1.2).hit||G.traffic.at(x,z,1.2)||(G.obstacles||[]).some(o=>Math.hypot(o.x-x,o.z-z)<o.r+1.2))continue;
    R.place(x,z,a*3);run(.1);R.v=9.8+out.length%3;R.hitT=0;const f=[-Math.sin(R.yaw),-Math.cos(R.yaw)];R.hit(R.v,-f[0],-f[1],{kind:'person',x:x+f[0],z:z+f[1]});let near=99,n=0;
    run(9,()=>{const g=G.me?.fall?.rag;if(!G.drama.on||G.drama.phase==='hit'||!g)return;let m=99;for(const q of[0,3,5,10,18])m=Math.min(m,g.at(q,P).distanceTo(C.position));near=Math.min(near,m);n+=m<1.2},()=>G.drama.phase==='lie');out.push({near:+near.toFixed(2),n});R.fall=null;run(.2)}return out});
const l=falls.filter(f=>f.n),ok=falls.length===24&&l.length<=3;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',T?'phone:':'computer:','the camera keeps its distance in',falls.length-l.length,'of',falls.length,'falls',JSON.stringify(l))}));
await b.close();sv.close();process.exit(bad?1:0);
