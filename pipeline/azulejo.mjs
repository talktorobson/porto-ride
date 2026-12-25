// node pipeline/azulejo.mjs : paints the figurative tile panels of the landmarks (game/js/mods/centre/azulejo.js) into game/assets/centre/*.webp
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/node-tools/')('playwright'),root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const src=fs.readFileSync(root+'/game/js/mods/centre/azulejo.js','utf8').replace(/export /g,'');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage();await p.setContent('<canvas></canvas>');
await p.addScriptTag({content:src+';window.paint=paint;window.ART=ART'});
for(const n of await p.evaluate(()=>Object.keys(ART))){const u=await p.evaluate(n=>paint(n,document.createElement('canvas')).toDataURL('image/webp',.6),n);const d=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(`${root}/game/assets/centre/${n}.webp`,d);console.log(n,d.length>>10,'KB')}
await b.close();
