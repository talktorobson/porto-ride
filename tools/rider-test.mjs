// node tools/rider-test.mjs : every bike has its own rider, a change of bike changes the person, the voice and the clothes, and only one body stays in memory. TOUCH=1 for the phone settings.
import {serve,launch} from './browser.mjs';let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',w,i);if(!ok)bad++};
const sv=await serve(),b=await launch(),p=await b.newPage({viewport:{width:320,height:240},...(process.env.TOUCH?{hasTouch:true,isMobile:true}:{})});p.on('pageerror',e=>check('page error',false,e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))check('console',false,m.text().slice(0,300))});
await p.goto(sv.url+'?still=1&only=bike,people,drama&bike=classic&at=-150,545');await p.waitForFunction('window.__ready',null,{timeout:200000});
const tall={classic:1.82,flower:1.76,offroad:1.90},base=await p.evaluate(()=>[G.crew.flocks.length,G.renderer.info.memory.textures]);
for(const k of['flower','offroad','classic','flower']){const r=await p.evaluate(async k=>{const C=G.crew,was=C.men[C.rider];await G.bike.set(k);for(let i=0;i<200&&C.men[C.rider]===was;i++)await new Promise(r=>setTimeout(r,50));const m=C.men[C.rider];G.renderer.render(G.scene,G.camera);return{woman:!!m.woman,size:m.size,hip:m.hip,flocks:C.flocks.length,tex:G.renderer.info.memory.textures}},k);
  check(`${k}: another person, ${k==='flower'?'a woman':'a man'}`,r.woman===(k==='flower')&&r.size>.98&&r.size<1.06,JSON.stringify(r));check(`${k}: the one before is gone`,r.flocks===base[0]&&r.tex<=base[1]+3)}
// quick changes: the last one wins
check('three quick changes end with the last',await p.evaluate(async()=>{G.bike.set('classic');G.bike.set('flower');await G.bike.set('offroad');await new Promise(r=>setTimeout(r,2500));const C=G.crew,m=C.men[C.rider];return G.bike.kind==='offroad'&&!m.woman&&m.size>1.03&&C.flocks.length})===base[0]);
await b.close();sv.close();process.exit(bad?1:0);
