// node tools/shot.mjs out.jpg "x=..&z=..&yaw=.." [width height]  — one still of the city (software GL, one at a time)
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/node-tools/')('playwright');
const [out,q='',w=1000,h=620]=process.argv.slice(2),root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../game');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.glb':'model/gltf-binary'};
const sv=http.createServer((r,s)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});s.end(d)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:+w,height:+h},...(process.env.TOUCH?{hasTouch:true,isMobile:true}:{})});const seen=new Set;p.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text().slice(0,900);if(!seen.has(t)&&!/GPU stall|swiftshader/i.test(t)){seen.add(t);!/404|module .*Failed to fetch/.test(t)&&console.log(m.type(),t)}}});p.on('pageerror',e=>console.log('pageerror',e.message,e.stack?.slice(0,300)));
await p.goto(`http://localhost:${sv.address().port}/?still=1&${q}`);
try{await p.waitForFunction('window.__ready',null,{timeout:170000});console.log(JSON.stringify(await p.evaluate('window.__ready')));if(process.env.EVAL)console.log(JSON.stringify(await p.evaluate(process.env.EVAL)));await p.screenshot({path:out,type:'jpeg',quality:88})}catch(e){console.log(String(e).slice(0,300));await p.screenshot({path:out,type:'jpeg'}).catch(()=>{})}
await b.close();sv.close();
