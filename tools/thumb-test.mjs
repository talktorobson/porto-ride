// node tools/thumb-test.mjs [outdir] [upright|side] : rides with one touch on a phone screen, upright and on its side: hold, steer, let go to brake, tap twice for fast, labels, menu. Without a word both ways run at the same time.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const out=process.argv[2]||'/tmp/thumb-test';fs.mkdirSync(out,{recursive:true});
const WAY=process.argv[3];
if(!WAY){const {spawn}=await import('child_process'),me=new URL(import.meta.url).pathname,all=await Promise.all(['upright','side'].map(w=>new Promise(r=>spawn(process.execPath,[me,out,w],{stdio:'inherit'}).on('exit',r))));process.exit(all.some(Boolean)?1:0)}
const sv=await serve(),b=await launch();let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',w,i);if(!ok)bad++};
const c=await b.newContext({viewport:WAY==='side'?{width:740,height:340}:{width:393,height:700},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>check('page error',false,e.message));
await drawLess(p,15);await p.goto(sv.url+'?nointro');const wait=(f,timeout=120000)=>p.waitForFunction(f,null,{timeout});await wait("window.G&&G.mode==='ride'",120000);
const cdp=await c.newCDPSession(p);let clock=Date.now()/1000;   // own clock, so that a slow computer still taps twice in time
const send=(type,x,y,later=.05)=>{clock=Math.max(clock+later,later>1?Date.now()/1000:0);return cdp.send('Input.dispatchTouchEvent',{type,timestamp:clock,touchPoints:x===undefined?[]:[{x,y}]})},inp=()=>p.evaluate('({...G.ride.input})'),ring=()=>p.evaluate("(r=>[r.x,r.y])(document.querySelector('.thumb').getBoundingClientRect())"),is=(i,go,boost)=>i.go===go&&i.boost===boost&&i.brake===0,shot=async n=>{await fresh(p);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85,timeout:240000})},labels=on=>wait(`(+getComputedStyle(document.querySelector('.thumb')).opacity>.5)===${on}`);
await labels(true);check('labels while standing',true);
const bar=await p.evaluate("(()=>{const b=document.querySelector('.top'),t=b.getBoundingClientRect();return{t:t.top,b:t.bottom,l:t.left,r:innerWidth-t.right,line:[...b.children].every(e=>{const q=e.getBoundingClientRect();return q.top>=t.top&&q.bottom<=t.bottom&&q.right<=t.right}),others:[...document.querySelectorAll('.hud button')].filter(e=>!b.contains(e)).length}})()");
check('map, way, speed and menu on one line at the top',bar.t<20&&bar.b<80&&bar.l>=0&&bar.r>=0&&bar.line&&!bar.others,JSON.stringify(bar));await shot(WAY+'-rest');
const run=async(n,x,y)=>{let i;await send('touchStart',x,y,2);i=await inp();check(n+' hold pedals straight',is(i,1,0)&&i.turn===0,JSON.stringify(i));await wait('G.ride.v>.5');await labels(false);check(n+' labels go once riding',true);
  await send('touchMove',x+4,y+3);i=await inp();check(n+' a small tremble does not steer',i.turn==0&&i.go===1);
  await send('touchMove',x+35,y);i=await inp();check(n+' short slide right steers right',i.turn<-.4&&is(i,1,0),i.turn.toFixed(2));
  await send('touchMove',x-50,y+25);i=await inp();check(n+' slide left in a bow steers left',i.turn>.8&&is(i,1,0),i.turn.toFixed(2));
  await send('touchMove',x,y-120);i=await inp();check(n+' up changes nothing',is(i,1,0)&&i.turn===0);await send('touchMove',x,y+60);i=await inp();check(n+' down changes nothing',is(i,1,0)&&i.turn===0);
  await send('touchMove',x-150,y);await send('touchMove',x-98,y);i=await inp();check(n+' answers at once after a slide too far',Math.abs(i.turn)<.1,i.turn.toFixed(2));
  await wait('G.ride.v>3');await send('touchEnd');i=await inp();check(n+' let go brakes',is(i,0,0)&&i.ease===1&&i.turn===0);
  await send('touchStart',x,y,.12);i=await inp();check(n+' tapped again at once is fast',is(i,1,1)&&i.ease===0,JSON.stringify(i));await wait('G.ride.v>4');if(n!=='left hand')await shot(WAY+'-ride');await send('touchEnd');
  await wait('Math.abs(G.ride.v)<.3');await labels(true);check(n+' stops by itself and the labels are back',true)};
if(WAY==='side')await run('on its side',620,190);else{
await run('upright',290,480);
const r=await ring();check('the ring waits where the thumb was',Math.abs(r[0]-290)<2&&r[1]>=350&&r[1]<=480,r.join(' '));
await run('left hand',100,430);
// pausing with the thumb down must not leave the bike pedalling
await send('touchStart',200,430,2);await p.evaluate('G.ui.pause()');check('menu takes the thumb off',is(await inp(),0,0));await p.evaluate('G.ui.resume()');await send('touchMove',260,430);check('and it stays off',is(await inp(),0,0));await send('touchEnd');
// every way out of the menu, with real taps
const tap=async s=>{const r=await p.locator(s).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)},icon=await p.locator('.men').boundingBox();
for(const[n,go]of[['the cross',()=>tap('.menu .x')],['Back to the ride',()=>tap('.menu .go')],['an empty place',()=>p.touchscreen.tap(330,130)]]){await tap('.men');await wait("G.mode==='pause'&&+getComputedStyle(document.querySelector('.menu')).opacity===1");if(n==='the cross'){const x=await p.locator('.menu .x').boundingBox();check('the cross is where the menu icon was',Math.abs(x.x+x.width/2-icon.x-icon.width/2)<8&&Math.abs(x.y+x.height/2-icon.y-icon.height/2)<8);await shot('menu')}await go();await wait("G.mode==='ride'&&!document.querySelector('.menu').classList.contains('on')");await p.waitForTimeout(800);check(n+' closes the menu',true)}
const m=await p.locator('.mini').boundingBox();await p.touchscreen.tap(m.x+m.width/2,m.y+m.height/2);await wait("G.mode==='map'");check('small map still opens the big one',true);await p.evaluate('G.ui.map.close()');
await wait("G.mode==='ride'");check('closing the map rides on',true);await p.evaluate('G.ui.openMap()');await p.waitForTimeout(400);check('a closing map does not catch the thumb',await p.evaluate("G.ui.map.close(),document.elementFromPoint(200,430).id==='view'"));
await p.setViewportSize({width:740,height:340});await wait("innerWidth===740&&document.querySelector('.thumb').getBoundingClientRect().y<=190");const q=await ring();check('turning the phone keeps the ring on the screen',q[0]<=654&&q[1]<=190,q.join(' '));await send('touchStart',600,170,2);await p.waitForTimeout(300);check('and the thumb still pedals',is(await inp(),1,0),await p.evaluate("G.mode+' '+document.elementFromPoint(600,170).outerHTML.slice(0,80)"));await send('touchEnd')}
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
