// node tools/preload.mjs — opens the page as a computer and as a phone, notes every file it needs before the start button shows,
// and writes them into game/index.html as preload links, so the browser asks for all of them at once. Run it after adding or removing files.
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/node-tools/')('playwright');
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../game'),page=path.join(root,'index.html');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const A='<!-- preload: written by tools/preload.mjs -->',Z='<!-- /preload -->',html=fs.readFileSync(page,'utf8'),i=html.indexOf(A),j=html.indexOf(Z);if(i<0||j<i)throw new Error('no preload marks in index.html');
const put=l=>html.slice(0,i+A.length)+'\n'+l+html.slice(j),bare=put('');
const sv=http.createServer((r,s)=>{const u=decodeURIComponent(r.url.split('?')[0]).replace(/\/$/,'/index.html');if(u==='/index.html'){s.writeHead(200,{'content-type':'text/html'});return s.end(bare)}fs.readFile(path.join(root,u),(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(u)]||'application/octet-stream'});s.end(d)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const visit=async phone=>{const p=await b.newPage({viewport:{width:420,height:300},...(phone?{hasTouch:true,isMobile:true}:{})}),seen=new Map,at=`http://localhost:${sv.address().port}/`;
  p.on('request',r=>{const u=r.url().replace(at,''),k=r.resourceType(),w=r.serviceWorker?.();if(u&&!/^(https?|blob|data):/.test(u)&&!w&&['script','fetch','image','font'].includes(k)&&!/^workers\/|favicon|icon\.svg/.test(u)&&!seen.has(u))seen.set(u,k)});
  await p.goto(at);await p.waitForFunction("document.querySelector('.go')?.hidden===false",null,{timeout:120000});const out=new Map(seen);await p.close();return out};
const[pc,phone]=await Promise.all([visit(false),visit(true)]);await b.close();sv.close();
const rows=[...pc].filter(([u])=>phone.has(u)).map(([u,k])=>k==='script'?`<link rel="modulepreload" href="./${u}">`:`<link rel="preload" href="./${u}" as="${k}"${k==='font'?' type="font/woff2"':''} crossorigin>`);
fs.writeFileSync(page,put(rows.join('\n')+'\n'));console.log(rows.length,'files');
