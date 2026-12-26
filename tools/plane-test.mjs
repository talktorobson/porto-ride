// node tools/plane-test.mjs [outdir] [pc|phone] : throws the paper airplane. Glide, steering by keys or thumb, walls, roofs and water, the card after the landing, and riding on from there. Without a word both run at the same time.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const out=process.argv[2]||'/tmp/plane-test',WAY=process.argv[3];fs.mkdirSync(out,{recursive:true});
if(!WAY){const {spawn}=await import('child_process'),me=new URL(import.meta.url).pathname,all=await Promise.all(['pc','phone'].map(w=>new Promise(r=>spawn(process.execPath,[me,out,w],{stdio:'inherit'}).on('exit',r))));process.exit(all.some(Boolean)?1:0)}
const pc=WAY==='pc',sv=await serve(),b=await launch();let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',WAY,w,i);if(!ok)bad++};
const c=await b.newContext(pc?{viewport:{width:1000,height:600}}:{viewport:{width:393,height:700},hasTouch:true,isMobile:true}),p=await c.newPage(),seen=new Set;p.on('pageerror',e=>{if(!seen.has(e.message)){seen.add(e.message);check('page error',false,e.message)}});await drawLess(p,15);await p.goto(sv.url+'?nointro');
const wait=(f,timeout=120000)=>p.waitForFunction(f,null,{timeout}),get=f=>p.evaluate(f),shot=async n=>{await fresh(p);await p.screenshot({path:`${out}/${WAY}-${n}.jpg`,type:'jpeg',quality:85,timeout:240000})};
/** Flies on by itself, a few seconds at a time, so that the houses ahead are there. */
const fly=async(most=60)=>{for(let i=0;i<most&&await get("G.plane.state==='air'");i++){await get("(()=>{for(let i=0;i<200&&G.plane.state==='air';i++)G.plane.step(.02)})()");await wait('G.streams.idle')}return get("G.plane.how")};
const put=s=>get(`Object.assign(G.plane.s,${JSON.stringify(s)})`),card=()=>get("document.querySelector('.landed').innerText.replace(/\\n+/g,' | ')");
await wait("window.G&&G.mode==='ride'&&G.plane");
const home=await get('[G.ride.pos.x,G.ride.pos.z]');
if(pc){
  await p.keyboard.press('f');await wait("document.querySelector('.throws.on')");await shot('places');await p.keyboard.press('Escape');check('Escape closes the list and rides on',await get("G.mode==='ride'&&!document.querySelector('.throws.on')"));
  await p.keyboard.press('f');await p.locator('.throws [data-k=luis]').click();await wait("G.plane.state==='air'");check('it starts on the upper deck',await get('G.plane.s.y')>50);
  // the glide, without waiting for pictures
  const R=await get(()=>{const P=G.plane,s=P.s,I=G.ride.input,k={...s,x:-3000,z:0,y:600},o={};G.mode='pause';for(const[n,g,t]of[['free',0,0],['up',1,0],['down',-1,0],['left',0,1]]){Object.assign(s,k);I.go=g>0?1:0;I.brake=g<0?1:0;I.turn=t;for(let i=0;i<(g<0||t?500:2500);i++)P.step(.02);o[n]={far:Math.hypot(s.x-k.x,s.z-k.z),down:k.y-s.y,v:s.v,yaw:s.yaw-k.yaw}}I.go=I.brake=I.turn=0;Object.assign(s,k);G.mode='fly';return o});const ratio=q=>q.far/q.down;
  check('it glides well by itself',ratio(R.free)>6&&ratio(R.free)<12,ratio(R.free).toFixed(1)+' to 1');check('holding it up is no trick',ratio(R.up)<ratio(R.free),ratio(R.up).toFixed(1));check('diving is fast, not too fast',R.down.v>20&&R.down.v<=26,R.down.v.toFixed(1)+' m/s');check('A turns left',R.left.yaw>1.5,R.left.yaw.toFixed(1));
  const up=await get("G.plane.stoves.every(q=>G.plane.lift(q.x+2,q.y+40,q.z)>2)");check('smoke carries it up',up);
  await get("G.plane.throw('clerigos')");await wait("G.plane.state==='air'");await shot('air');await p.keyboard.down('d');await wait('G.plane.s.bank<-.2');await p.keyboard.up('d');check('D banks to the right',true);
  await get("(()=>{G.ride.input.turn=0;Object.assign(G.plane.s,{pitch:-.5,bank:0})})()");const how=await fly();check('it comes down on something',['roof','ground','deck'].includes(how),how);await wait("document.querySelector('.landed.on')");
  await wait("G.camera.position.distanceTo(G.plane.s)<4");check('the plane can be seen after the landing',await get("(c=>!G.world.collide(c.x,c.z,c.y,.1).hit)(G.camera.position)"));await shot('landed');
  await p.locator('.landed [data-do=back]').click();await wait("G.mode==='ride'&&!G.plane.state");check('back to the bike',await get(`Math.hypot(G.ride.pos.x-(${home[0]}),G.ride.pos.z-(${home[1]}))`)<6&&await get('!G.freeCamera&&!G.focus'));
}else{
  const cdp=await c.newCDPSession(p),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
  await get('G.ui.pause()');await wait("+getComputedStyle(document.querySelector('.menu')).opacity===1");await p.locator('[data-do=fly]').tap();await wait("document.querySelector('.throws.on')");const fits=await get("[...document.querySelectorAll('.throws button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})");check('all places fit on the screen',fits);
  await p.locator('.throws [data-k=luis]').tap();await wait("G.plane.state==='air'");const bar=await get("(()=>{const r=document.querySelector('.fly').getBoundingClientRect();return[r.left,innerWidth-r.right,r.bottom]})()");check('one line at the top',bar[0]>=0&&bar[1]>=0&&bar[2]<80,bar.map(Math.round).join(' '));
  await send('touchStart',200,500);await send('touchMove',264,500);await wait('G.plane.s.bank<-.3');check('thumb to the right banks right',true);await send('touchMove',200,416);await wait('G.plane.s.pitch>.1');check('thumb up climbs',true);await send('touchMove',200,584);await wait('G.plane.s.pitch<-.3');check('thumb down dives',true);await send('touchEnd');await shot('air');
  check('the bike does not pedal meanwhile',await get('G.ride.input.go===0'));
  await put({x:20,z:640,y:30,yaw:1.6,bank:0,pitch:-.2});check('the river makes it a boat',await fly()==='water',await card());await wait("document.querySelector('.landed.on')");await shot('landed');
  check('the best distance is kept',await get("JSON.parse(localStorage.getItem('porto.flights')||'{}').luis")>20);
  const at=await get('[G.plane.s.x,G.plane.s.z]');await p.locator('.landed [data-do=ride]').tap();await wait("G.mode==='ride'&&!G.plane.state");await wait('G.streams.idle');const d=await get(`[Math.hypot(G.ride.pos.x-(${at[0]}),G.ride.pos.z-(${at[1]})),G.ride.pos.y]`);check('the bike waits on a street near it',d[0]<300&&d[1]>2,d.map(v=>v.toFixed(0)).join(' m away, height '));await shot('ride');
}
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
