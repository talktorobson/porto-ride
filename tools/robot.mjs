// node tools/robot.mjs [riders] [seconds] — robots ride the real physics without drawing and report where they get stuck, fall or bump.
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/node-tools/')('playwright');const N=+(process.argv[2]||40),S=+(process.argv[3]||150),root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../game');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.css':'text/css'};
const sv=http.createServer((r,s)=>{fs.readFile(path.join(root,decodeURIComponent(r.url.split('?')[0]).replace(/\/$/,'/index.html')),(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(r.url.split('?')[0])||'.html']||'application/octet-stream'});s.end(d)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`http://localhost:${sv.address().port}/?still=1&skip=traffic,people,river,facades,sound,ui,bike,green&x=0&z=0`);await p.waitForFunction('window.__ready',null,{timeout:120000});
const r=await p.evaluate(async([N,S])=>{const G=window.G,W=G.world,n=W.net,{Ride}=await import('./js/ride.js'),{rng}=await import('./js/lib.js'),{loadPack}=await import('./js/lib.js');
  G.streams.list=G.streams.list.filter(o=>['solid','masks'].includes(o.name));
  // joints: which pieces meet where
  const key=i=>n.x[i]+'_'+n.z[i],at=new Map(),ok=s=>{const c=n.cls[s];return c!==0&&c!==14&&!(n.fl[s]&96)&&c!==15&&c!==12&&c!==1&&!(c===11)};
  for(let s=0;s<n.count;s++)if(ok(s))for(let i=n.off[s];i<n.off[s+1];i++){const k=key(i);let l=at.get(k);if(!l)at.set(k,l=[]);l.push([s,i])}
  const R=rng(11),out=[],tot={m:0,s:0};
  const near=(x,z)=>{const s=W.nearestStreet(x,z,400,{ride:true,named:true});return s};
  const homes=[[-162,577],[-220,100],[-60,-250],[-300,-10],[-5300,-600],[-1600,-1400],[-6200,-3000],[1500,-900],[500,-300],[-800,350],[-300,1000],[-2500,-300],[100,780],[2100,-1700],[-3500,-1500],[-900,-2500]];
  for(let q=0;q<N;q++){const h=homes[q%homes.length],x0=h[0]+(q>=homes.length?(R()-.5)*1200:0),z0=h[1]+(q>=homes.length?(R()-.5)*900:0);
    const ride=new Ride({...G,emit(){} });ride.G.world=W;const s0=near(x0,z0);if(!s0)continue;for(let k=0;k<200;k++){G.streams.update(s0.x,s0.z,60);if(W.maskAt(s0.x,s0.z)&&G.streams.idle)break;await new Promise(f=>setTimeout(f,5))}
    ride.dock(x0,z0);let seg=s0.seg,i=s0.i,dir=1,tgt=[],still=0,last=[ride.pos.x,ride.pos.z],lt=0,prevY=ride.pos.y;
    let cur=dir>0?s0.i+1:s0.i;
    const step=()=>{ // next corner of the street, or another street at a joint
      const l=(at.get(key(cur))||[]).filter(([s,j])=>s!==seg&&!(n.lv[j]&2));if(l.length&&(R()<.35||cur+dir<n.off[seg]||cur+dir>=n.off[seg+1])){const [s,j]=l[Math.floor(R()*l.length)];seg=s;cur=j;dir=j===n.off[s]?1:j===n.off[s+1]-1?-1:R()<.5?1:-1}
      if(cur+dir<n.off[seg]||cur+dir>=n.off[seg+1])dir=-dir;if(n.lv[cur+dir]&2)dir=-dir;cur+=dir;if(cur<n.off[seg]||cur>=n.off[seg+1])cur=n.off[seg]};
    let stuckN=0;for(let t=0;t<S;t+=1/30){const dx=n.px[cur]-ride.pos.x,dz=n.pz[cur]-ride.pos.z,d=Math.hypot(dx,dz);if(d<2.2+ride.speed*.25)step();
      let a=Math.atan2(-dx,-dz)-ride.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));ride.input.turn=Math.max(-1,Math.min(1,a*2.2));ride.input.go=Math.abs(a)>1&&ride.speed>2?0:1;ride.input.brake=Math.abs(a)>1.2&&ride.speed>3?1:0;ride.update(1/30);
      if((lt+=1/30)>4){const m=Math.hypot(ride.pos.x-last[0],ride.pos.z-last[1]);tot.m+=m;tot.s+=4;if(m<1.5){out.push(['stuck',n.names[n.name[seg]]||n.classes[n.cls[seg]],+ride.pos.x.toFixed(1),+ride.pos.z.toFixed(1),+ride.pos.y.toFixed(1),'grade '+ride.grade.toFixed(2)+' v'+ride.v.toFixed(1)+' to '+n.px[cur].toFixed(0)+','+n.pz[cur].toFixed(0)+','+n.py[cur].toFixed(1)]);if(++stuckN>3)break;const s=n.off[seg];ride.place(n.px[cur],n.pz[cur],ride.yaw,n.py[cur]+1);step()}last=[ride.pos.x,ride.pos.z];lt=0}
      const dy=Math.abs(ride.pos.y-prevY);if(dy>.35)out.push(['jump',n.names[n.name[seg]]||n.classes[n.cls[seg]],+ride.pos.x.toFixed(1),+ride.pos.z.toFixed(1),+ride.pos.y.toFixed(1),dy.toFixed(2)]);prevY=ride.pos.y;
      if((t*30|0)%60===0)for(let k=0;k<40;k++){G.streams.update(ride.pos.x,ride.pos.z,30);if(W.maskAt(ride.pos.x,ride.pos.z)&&!G.streams.list.some(o=>o.pending.size))break;await new Promise(f=>setTimeout(f,3))}}}
  return{out,tot,grid:W.solid.size}},[N,S]);
const c={};for(const o of r.out){const k=o[0]+' '+o[1]+' '+Math.round(o[2]/15)+' '+Math.round(o[3]/15);(c[k]??=[0,o])[0]++}
console.log(`rode ${(r.tot.m/1000).toFixed(1)} km, average ${(r.tot.m/r.tot.s*3.6).toFixed(1)} km/h, stuck ${r.out.filter(o=>o[0]==='stuck').length}, jumps ${r.out.filter(o=>o[0]==='jump').length}`);for(const [n,o] of Object.values(c).sort((a,b)=>b[0]-a[0]).slice(0,40))console.log(n,JSON.stringify(o));await b.close();sv.close();
