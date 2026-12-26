// Shared by the checks: a small web server for game/, and Chrome drawing without a graphics card.
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const here=path.dirname(new URL(import.meta.url).pathname),root=path.resolve(here,'../game');
// playwright from tools/node_modules (npm ci --prefix tools), or from the machine these tools were first written on
const {chromium}=(()=>{try{return createRequire(import.meta.url)('playwright-core')}catch{return createRequire('/opt/node-tools/')('playwright')}})();
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.txt':'text/plain'};
/** Serves game/ on a free port. close() stops it. */
export async function serve(){
  const sv=http.createServer((r,s)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});s.end(d)})});
  await new Promise(r=>sv.listen(0,r));return{url:`http://localhost:${sv.address().port}/`,close:()=>{sv.closeAllConnections();sv.close()}}
}
export const launch=(more=[])=>chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox',...more]});
/** Without a graphics card a picture takes seconds, so the game runs every frame but draws only one in `every` (an odd number: phones renew shadows every second frame). A postcard is always drawn. Clicks get longer too: they wait for a few frames. Call before goto. */
export const drawLess=(page,every=9)=>{page.setDefaultTimeout(150000);return page.addInitScript(every=>{let G;window.__drawn=0;Object.defineProperty(window,'G',{configurable:true,get:()=>G,set(g){G=g;let post,photo,all=false;Object.defineProperty(g,'photo',{configurable:true,get:()=>photo,set(f){photo=(...a)=>{all=true;try{return f(...a)}finally{all=false}}}});Object.defineProperty(g,'post',{configurable:true,enumerable:true,get:()=>post,set(p){post=p;if(!p)return;const render=p.render;let n=0;p.render=function(){if(!all&&n++%every)return;render.call(this);window.__drawn++}}})}})},every)};
/** Waits until what is on the screen has been drawn anew, twice. */
export const fresh=async page=>{const n=await page.evaluate('window.__drawn');await page.waitForFunction(n=>window.__drawn>n+1,n,{timeout:120000})};
