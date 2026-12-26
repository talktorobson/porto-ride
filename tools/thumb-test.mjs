// node tools/thumb-test.mjs [outdir] [upright|side|bell] : rides with one touch on a phone screen, upright and on its side: hold, steer, let go to brake, tap twice for fast, three taps for the bell and what people do, labels, menu. Without a word all three run at the same time.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const out=process.argv[2]||'/tmp/thumb-test';fs.mkdirSync(out,{recursive:true});
const WAY=process.argv[3];
if(!WAY){const {spawn}=await import('child_process'),me=new URL(import.meta.url).pathname,all=await Promise.all(['upright','side','bell'].map(w=>new Promise(r=>spawn(process.execPath,[me,out,w],{stdio:'inherit'}).on('exit',r))));process.exit(all.some(Boolean)?1:0)}
const sv=await serve(),b=await launch();let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',w,i);if(!ok)bad++};
const c=await b.newContext({viewport:WAY==='side'?{width:740,height:340}:{width:393,height:700},hasTouch:true,isMobile:true}),p=await c.newPage();const seen=new Set;p.on('pageerror',e=>{if(!seen.has(e.message)){seen.add(e.message);check('page error',false,e.message)}});
await drawLess(p,15);await p.goto(sv.url+'?nointro');const wait=(f,timeout=120000)=>p.waitForFunction(f,null,{timeout});await wait("window.G&&G.mode==='ride'",120000);
const cdp=await c.newCDPSession(p);let clock=Date.now()/1000;   // own clock, so that a slow computer still taps twice in time
const send=(type,x,y,later=.05)=>{clock=Math.max(clock+later,later>1?Date.now()/1000:0);return cdp.send('Input.dispatchTouchEvent',{type,timestamp:clock,touchPoints:x===undefined?[]:[{x,y}]})},inp=()=>p.evaluate('({...G.ride.input})'),ring=()=>p.evaluate("(r=>[r.x,r.y])(document.querySelector('.thumb').getBoundingClientRect())"),is=(i,go,boost)=>i.go===go&&i.boost===boost&&i.brake===0,shot=async n=>{await fresh(p);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85,timeout:240000})},labels=on=>wait(`(+getComputedStyle(document.querySelector('.thumb')).opacity>.5)===${on}`);
await labels(true);check('labels while standing',true);
const bar=await p.evaluate("(()=>{const b=document.querySelector('.top'),t=b.getBoundingClientRect();return{t:t.top,b:t.bottom,l:t.left,r:innerWidth-t.right,line:[...b.children].every(e=>{const q=e.getBoundingClientRect();return q.top>=t.top&&q.bottom<=t.bottom&&q.right<=t.right}),others:[...document.querySelectorAll('.hud button')].filter(e=>!b.contains(e)&&!e.closest('.offers')).length}})()");
check('map, way, speed and menu on one line at the top',bar.t<20&&bar.b<80&&bar.l>=0&&bar.r>=0&&bar.line&&!bar.others,JSON.stringify(bar));if(WAY!=='bell')await shot(WAY+'-rest');
const run=async(n,x,y)=>{let i;await send('touchStart',x,y,2);await wait('G.ride.input.go===1');i=await inp();check(n+' hold pedals straight',is(i,1,0)&&i.turn===0,JSON.stringify(i));await wait('G.ride.v>.5');await labels(false);await wait("getComputedStyle(document.querySelector('.toss')).visibility==='hidden'");check(n+' labels go once riding',true);
  await send('touchMove',x+4,y+3);i=await inp();check(n+' a small tremble does not steer',i.turn==0&&i.go===1);
  await send('touchMove',x+35,y);i=await inp();check(n+' short slide right steers right',i.turn<-.4&&is(i,1,0),i.turn.toFixed(2));
  await send('touchMove',x-50,y+25);i=await inp();check(n+' slide left in a bow steers left',i.turn>.8&&is(i,1,0),i.turn.toFixed(2));
  await send('touchMove',x,y-120);i=await inp();check(n+' up changes nothing',is(i,1,0)&&i.turn===0);await send('touchMove',x,y+60);i=await inp();check(n+' down changes nothing',is(i,1,0)&&i.turn===0);
  await send('touchMove',x-150,y);await send('touchMove',x-98,y);i=await inp();check(n+' answers at once after a slide too far',Math.abs(i.turn)<.1,i.turn.toFixed(2));
  await wait('G.ride.v>3');await send('touchEnd');i=await inp();check(n+' let go brakes',is(i,0,0)&&i.ease===1&&i.turn===0);
  await send('touchStart',x,y,.12);check(n+' no shove at the first touch',(await inp()).boost===0);await wait('G.ride.input.boost===1');i=await inp();check(n+' tapped again at once is fast',is(i,1,1)&&i.ease===0,JSON.stringify(i));await wait('G.ride.v>4');if(n!=='left hand')await shot(WAY+'-ride');await send('touchEnd');
  await wait('Math.abs(G.ride.v)<.3');await labels(true);check(n+' stops by itself and the labels are back',true)};
if(WAY==='side')await run('on its side',620,190);else if(WAY==='bell'){
// the bell: standing, riding, and never by accident
await p.evaluate("window.rung=0;window.said=[];window.most=0;window.low=99;G.on('bell',()=>{rung++;window.heard=G.walkers.filter(q=>q.rang>0).length});G.on('say',e=>said.push(e.kind));G.tick.push(()=>{const I=G.ride.input;if(I.boost)window.most=1;window.low=Math.min(low,G.ride.v)})");
const taps=async(n,gap=.12)=>{for(let k=0;k<n;k++)await Promise.all([send('touchStart',250,450,k?gap:2),send('touchEnd',undefined,undefined,.07)])},rung=()=>p.evaluate('rung');
await taps(2);check('two taps do not ring',await rung()===0);await taps(3,.6);check('three slow taps do not ring',await rung()===0);await wait('Math.abs(G.ride.v)<.3');
// somebody a few steps ahead, in the way
await p.evaluate("(()=>{const R=G.ride,q=window.q=G.walkers.filter(q=>q.stand&&!q.sit&&!q.fall).sort((a,b)=>a.g-b.g)[0]||G.walkers.find(q=>!q.sit);const a=.3;R.pos.set(q.x+Math.sin(a)*5,q.y,q.z+Math.cos(a)*5);R.yaw=a;R.v=0;window.side=()=>Math.abs((q.x-R.pos.x)*Math.cos(a)-(q.z-R.pos.z)*Math.sin(a));window.p0=R.pos.clone()})()");
await taps(3);check('three quick taps ring',await rung()===1,await p.evaluate('heard')+' people hear it');check('people hear it',await p.evaluate('heard')>0);
await wait('side()>.45');check('whoever is in the way steps aside',true,(await p.evaluate('side()')).toFixed(2)+' m');await wait("said.some(k=>k.startsWith('bell'))");check('and somebody answers',true,(await p.evaluate('said')).join(' '));
check('a standing bike stays where it is',await p.evaluate('Math.hypot(G.ride.pos.x-p0.x,G.ride.pos.z-p0.z)')<.6,(await p.evaluate('Math.hypot(G.ride.pos.x-p0.x,G.ride.pos.z-p0.z)')).toFixed(2)+' m');
await p.evaluate("said.length=0;G.emit('bell')");await wait('said.length');check('they answer again',true,(await p.evaluate('said')).join(' '));
// riding: hold, let go, three taps, hold again
await p.evaluate("G.ride.dock(...G.start)");await send('touchStart',250,450,2);await wait('G.ride.v>4');await p.evaluate('rung=0;most=0;low=99');await send('touchEnd',undefined,undefined,1);   // a long hold, not a tap
await send('touchStart',250,450,.12);await send('touchEnd');for(let k=0;k<2;k++){await send('touchStart',250,450,.12);await send('touchEnd')}await send('touchStart',250,450,.12);await p.evaluate('window.t4=G.time');await wait('G.time>t4+.6');
const e=await p.evaluate('({rung,most,low,v:G.ride.v,...G.ride.input})');check('rings while riding, no jerk, no brake, no fast',e.rung===1&&!e.most&&e.low>3&&e.go===1,JSON.stringify(e));await send('touchEnd');await wait('Math.abs(G.ride.v)<.3');
}else{
await run('upright',290,480);
const r=await ring();check('the ring waits where the thumb was',Math.abs(r[0]-290)<2&&r[1]>=350&&r[1]<=480,r.join(' '));
await run('left hand',100,430);
// standing, a thumb that moves off at once looks around, one that stays pedals
await send('touchStart',200,430,2);await send('touchMove',230,425);await send('touchMove',330,440);await wait('G.gaze');check('a swipe while standing looks around',await p.evaluate('Math.abs(G.ride.lookX)>.4&&!G.ride.input.go'),(await p.evaluate('G.ride.lookX')).toFixed(2));await send('touchEnd');await wait("getComputedStyle(document.querySelector('.hud')).visibility==='hidden'&&+getComputedStyle(document.querySelector('.thumb')).opacity===0");await p.evaluate('window.t4=G.time');await wait('G.time>t4+1');check('the view stays, with a clear screen',await p.evaluate("G.gaze&&Math.abs(G.ride.lookX)>.4&&getComputedStyle(document.querySelector('.hud')).visibility==='hidden'&&+getComputedStyle(document.querySelector('.thumb')).opacity===0"));await shot('view');
await send('touchStart',200,430,2);await wait('G.ride.input.go===1&&!G.gaze');await wait('G.ride.lookX===0');check('holding still rides on, eyes ahead',true);await send('touchEnd');await wait('Math.abs(G.ride.v)<.3');
await send('touchStart',200,430,2);await send('touchMove',260,430);await send('touchEnd');await wait('G.gaze');await send('touchStart',200,430,2);await send('touchEnd');await wait('!G.gaze');check('a tap brings the buttons back',true);
{const q=await p.locator('.speed').boundingBox();await p.touchscreen.tap(q.x+q.width/2,q.y+q.height/2);check('a tap on the speed changes the help',await p.evaluate("G.ride.assist==='turbo'"));await shot('help');await p.evaluate("G.ui.power.set('tour')")}
// pausing with the thumb down must not leave the bike pedalling
await send('touchStart',200,430,2);await p.evaluate('G.ui.pause()');check('menu takes the thumb off',is(await inp(),0,0));await p.evaluate('G.ui.resume()');await send('touchMove',260,430);check('and it stays off',is(await inp(),0,0));await send('touchEnd');
// every way out of the menu, with real taps
const tap=async s=>{const r=await p.locator(s).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)},icon=await p.locator('.men').boundingBox();
for(const[n,go]of[['the cross',()=>tap('.menu .x')],['Back to the ride',()=>tap('.menu .go')],['an empty place',()=>p.touchscreen.tap(330,130)]]){await tap('.men');await wait("G.mode==='pause'&&+getComputedStyle(document.querySelector('.menu')).opacity===1");if(n==='the cross'){const x=await p.locator('.menu .x').boundingBox();check('the cross is where the menu icon was',Math.abs(x.x+x.width/2-icon.x-icon.width/2)<8&&Math.abs(x.y+x.height/2-icon.y-icon.height/2)<8);await shot('menu')}await go();await wait("G.mode==='ride'&&!document.querySelector('.menu').classList.contains('on')");await p.waitForTimeout(800);check(n+' closes the menu',true)}
const m=await p.locator('.mini').boundingBox();await p.touchscreen.tap(m.x+m.width/2,m.y+m.height/2);await wait("G.mode==='map'");check('small map still opens the big one',true);await p.evaluate('G.ui.map.close()');
await wait("G.mode==='ride'");check('closing the map rides on',true);await p.evaluate('G.ui.openMap()');await p.waitForTimeout(400);check('a closing map does not catch the thumb',await p.evaluate("G.ui.map.close(),document.elementFromPoint(200,430).id==='view'"));
await p.setViewportSize({width:740,height:340});await wait("innerWidth===740&&document.querySelector('.thumb').getBoundingClientRect().y<=190");const q=await ring();check('turning the phone keeps the ring on the screen',q[0]<=654&&q[1]<=190,q.join(' '));await send('touchStart',600,170,2);await wait('G.ride.input.go===1');check('and the thumb still pedals',is(await inp(),1,0),await p.evaluate("G.mode+' '+document.elementFromPoint(600,170).outerHTML.slice(0,80)"));await send('touchEnd')}
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
