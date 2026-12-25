// node tools/ui-test.mjs [outdir] — rides live in a small window, opens the map, asks for a way between two streets, checks the banner, takes pictures.
import fs from 'fs';import {serve,launch,drawLess} from './browser.mjs';
const out=process.argv[2]||'/tmp/ui-test';fs.mkdirSync(out,{recursive:true});
const sv=await serve(),b=await launch();
const p=await b.newPage({viewport:{width:760,height:480}}),errors=[];p.on('pageerror',e=>errors.push('pageerror '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to fetch|Failed to load/.test(m.text()))errors.push(m.text().slice(0,300))});p.setDefaultTimeout(180000);
let bad=0;const check=(name,ok,info='')=>{console.log(ok?'ok  ':'FAIL',name,info);if(!ok)bad++},shot=n=>p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:86});
try{
  await drawLess(p);await p.goto(`${sv.url}?nointro&${process.env.Q||'only=ui'}`);await p.waitForFunction("window.G&&G.mode==='ride'&&G.ui.hud&&G.ui.atlas.pictures");
  const near=(await p.evaluate('G.ride.dist'));await p.locator('#view').click({position:{x:380,y:200}});await p.keyboard.down('KeyW');await p.waitForFunction(d=>G.ride.dist>d+4,near);await p.keyboard.up('KeyW');check('pedals',true);
  check('street name',await p.evaluate("document.querySelector('.street').textContent.length>2"),await p.evaluate("document.querySelector('.street').textContent+', '+document.querySelector('.at').textContent"));
  await p.keyboard.press('KeyM');await p.waitForFunction("G.mode==='map'");check('map opens',true);
  await p.locator('.find input').fill('santa catarina');const first=await p.locator('.list button b').first().textContent();check('search',/Santa Catarina/.test(first),first);
  await p.keyboard.press('Enter');await p.waitForFunction("G.ui.map.state().opt.flat&&G.ui.map.state().opt.short");const r=await p.evaluate("(()=>{const o=G.ui.map.state().opt;return[o.flat,o.short].map(r=>[Math.round(r.dist),Math.round(r.climb),Math.round(r.secs/60),r.via.join(' and ')])})()");check('two ways',r.every(a=>a[0]>300),JSON.stringify(r));
  check('short is not longer',r[1][0]<=r[0][0]+5);await p.waitForTimeout(9000);await shot('map');
  await p.locator('[data-do=ride]').click();await p.waitForFunction("G.mode==='ride'&&G.ui.nav.route");await p.waitForFunction("document.querySelector('.turn b').textContent.length>4");check('banner',true,await p.evaluate("document.querySelector('.turn b').textContent+' / '+document.querySelector('.turn i').textContent"));
  // stand before the first turn that has a name and look again
  const turn=await p.evaluate("(()=>{const n=G.ui.nav,r=n.route,s=r.steps.find(s=>s.d>70)||r.steps[0],d=Math.max(1,s.d-60);let i=1;while(r.d[i]<d)i++;const a=(i-1)*3,q=r.p;G.ride.place(q[a],q[a+2],Math.atan2(-(q[a+3]-q[a]),-(q[a+5]-q[a+2])),q[a+1]+1);return s})()");
  await p.waitForFunction("G.ui.nav.at>5");await p.waitForTimeout(6000);const text=await p.evaluate("document.querySelector('.turn b').textContent");check('turn ahead',/^In \d+ m (slight )?(left|right|turn)/.test(text),text+' ('+turn.dir+' '+turn.name+')');await shot('ride');
  // leave the way: a new one must come
  await p.evaluate("(()=>{G.ride.dock(-630,150);G.ride.v=3;window.__old=G.ui.nav.route})()");await p.keyboard.down('KeyW');await p.waitForFunction("G.ui.nav.route&&G.ui.nav.route!==window.__old");await p.keyboard.up('KeyW');check('finds a new way when lost',true);
  await p.evaluate("(()=>{const r=G.ui.nav.route,e=r.p.length-3;G.ui.nav.at=r.dist-6;G.ride.place(r.p[e],r.p[e+2],0,r.p[e+1]+1)})()");await p.waitForFunction("!G.ui.nav.route");check('arrives',await p.evaluate("/arrived/.test(document.querySelector('.toast').textContent)"));
  await p.keyboard.press('KeyE');await p.waitForFunction("G.mode==='map'");await p.locator('.list button').nth(1).click();await p.waitForFunction("G.ui.map.state().opt.flat");const was=await p.evaluate('G.ride.pos.toArray()');await p.locator('[data-do=jump]').click();await p.waitForFunction(a=>Math.hypot(G.ride.pos.x-a[0],G.ride.pos.z-a[2])>80,was);check('jumps to a dock',true);
  await p.waitForFunction("!document.querySelector('.blink').classList.contains('on')");await p.keyboard.press('Escape');await p.waitForFunction("G.mode==='pause'");await p.waitForTimeout(700);await shot('menu');await p.locator('[data-do=q-low]').click();check('quality',await p.evaluate("G.quality==='low'&&!G.sun.castShadow"));await p.keyboard.press('Escape');await p.waitForFunction("G.mode==='ride'");
  const f=await p.evaluate("(()=>{const a=G.ui.finds.at[0];const n=G.ui.finds.got.size;G.ride.place(a[0],a[2]+1,0,a[1]+1);return n})()");await p.waitForFunction(n=>G.ui.finds.got.size>n,f);await p.waitForTimeout(1500);await shot('find');check('find',true,await p.evaluate("document.querySelector('.toast').textContent"));
}catch(e){check('run',false,String(e).slice(0,400));await shot('error').catch(()=>{})}
check('no errors',!errors.length,errors.slice(0,5).join('\n'));await b.close();sv.close();process.exit(bad?1:0);
