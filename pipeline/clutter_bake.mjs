import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/node-tools/')('playwright');const root='/tmp/clut/bake';
const T={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'};
const sv=http.createServer((r,s)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});s.end(d)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage();p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${sv.address().port}/`);await p.waitForFunction('window.ok');
const A='Alpha.png',g1='grass_medium_01',g2='grass_medium_02',ne='nettle_plant',dr='dry.jpg';
// name, metres wide, high, items, top view, height where it is bright, darkness of the foot
const C={
 lush:[.9,.45,[[g2,'.',26,.36,.16,1,1.45,A],[g1,'mid|large',20,.36,.16,.9,1.5,A],[g1,'tall',14,.34,.14,.9,1.3,A]],0,.26,.35],
 dry:[.9,.45,[[g2,'.',22,.36,.16,1,1.5,A,dr],[g1,'mid|large',14,.36,.16,.9,1.4,A,dr],[g1,'tall',26,.36,.14,1,1.35,A,dr],[g1,'large',5,.3,.12,.8,1.1,A]],0,.24,.4],
 meadow:[.9,.45,[[g2,'.',14,.36,.16,.9,1.3,A],[g1,'mid|large',18,.36,.16,.9,1.4,A],['celandine_01','.',7,.33,.14,1.1,1.6,A],['dandelion_01','_a_|_b_',5,.33,.14,1.3,1.9,A],[g1,'tall',10,.36,.14,.9,1.2,A,dr]],0,.24,.4],
 nettle:[.9,.45,[[ne,'tall|medium',34,.33,.13,1.5,2.05,A],[g1,'tall',16,.36,.15,1,1.3,A],[g1,'large',10,.36,.15,1,1.4,A]],0,.3,.35],
 weeds:[.6,.3,[['weed_plant_02','.',7,.22,.07,1.4,2.2,A],['dandelion_01','.',4,.22,.07,1,1.5,A],[g1,'small|mid',7,.23,.06,.7,1.1,A],['shrub_sorrel_01','_[abde]',16,.24,.07,1.6,2.6,A],[g1,'tall',4,.2,.05,.6,.8,A,dr]],0,.12,.45],
 fern:[1.0,.5,[['fern_02','.',7,.24,.12,.85,1.15,A],['periwinkle_plant','.',9,.36,.14,.8,1.15,'opacity.png'],[g1,'large',8,.4,.14,1,1.5,A]],0,.3,.4],
 bush:[1.2,.6,[['wild_rooibos_bush','_[abc]',5,.28,.14,.85,1.15,A],[g1,'tall',12,.5,.16,1,1.4,A,dr]],0,.4,.5],
 shrub:[.9,.45,[['shrub_03','.',24,.32,.12,.8,1.08,A],[ne,'medium|small',8,.36,.12,1.4,2,A]],0,.32,.4],
 // from above
 rosette:[1,1,[['weed_plant_02','.',11,.4,.4,1.1,1.9,A],['shrub_sorrel_01','.',40,.42,.42,1.4,2.4,A],['dandelion_01','[cde]',7,.4,.4,1,1.5,A],[g1,'small|tiny',24,.42,.42,.8,1.2,A]],1,.08,.7],
 turf:[1,1,[[g1,'small|mid|large',70,.38,.38,.9,1.5,A],[g2,'[abc]',40,.42,.42,.9,1.2,A],['weed_plant_02','.',5,.4,.4,1,1.5,A]],1,.12,.45],
 straw:[1,1,[[g1,'small|mid|large',60,.38,.38,.9,1.5,A,dr],[g2,'[abc]',40,.42,.42,.9,1.2,A,dr],[g1,'small',14,.4,.4,1,1.3,A]],1,.12,.45],
 clover:[1,1,[['shrub_sorrel_01','.',260,.4,.4,1.6,2.6,A],['celandine_01','.',14,.36,.36,.8,1.2,A]],1,.08,.55]};
const only=process.argv[2];let sd=11;fs.mkdirSync('/tmp/clut/cells',{recursive:true});for(const n in C){sd+=13;if(only&&!only.split(',').includes(n))continue;const[w,h,it,top,hi,ba]=C[n];const W=2048,HH=Math.round(W*h/w);const d=await p.evaluate(a=>window.bake(...a),[W,HH,w,h,it,top,hi,ba,sd]);fs.writeFileSync(`/tmp/clut/cells/${n}.png`,Buffer.from(d.split(',')[1],'base64'));console.log(n)}
await b.close();sv.close();
