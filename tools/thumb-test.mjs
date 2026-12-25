// node tools/thumb-test.mjs [outdir] [upright|side] : rides with one touch on a phone screen, upright and on its side: hold, steer, fast, brake, let go, menu. Without a word both ways run at the same time.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const out=process.argv[2]||'/tmp/thumb-test';fs.mkdirSync(out,{recursive:true});
const WAY=process.argv[3];
if(!WAY){const {spawn}=await import('child_process'),me=new URL(import.meta.url).pathname,all=await Promise.all(['upright','side'].map(w=>new Promise(r=>spawn(process.execPath,[me,out,w],{stdio:'inherit'}).on('exit',r))));process.exit(all.some(Boolean)?1:0)}
const sv=await serve(),b=await launch();let bad=0;const check=(w,ok,i='')=>{console.log(ok?'ok  ':'FAIL',w,i);if(!ok)bad++};
const c=await b.newContext({viewport:WAY==='side'?{width:740,height:340}:{width:393,height:700},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>check('page error',false,e.message));
await drawLess(p,15);await p.goto(sv.url+'?nointro');const wait=(f,timeout=120000)=>p.waitForFunction(f,null,{timeout});await wait("window.G&&G.mode==='ride'",120000);
const cdp=await c.newCDPSession(p),send=(type,...t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t.map(([x,y,id=0])=>({x,y,id}))}),inp=()=>p.evaluate('({...G.ride.input})'),ring=()=>p.evaluate("(r=>[r.x,r.y])(document.querySelector('.thumb').getBoundingClientRect())"),is=(i,go,boost,brake)=>i.go===go&&i.boost===boost&&i.brake===brake,shot=async n=>{await fresh(p);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85,timeout:240000})};
check('tells how at the start',/One thumb/.test(await p.evaluate("document.querySelector('.toast').textContent")));
await shot(WAY+'-rest');
const run=async(n,x,y)=>{let i;await send('touchStart',[x,y]);i=await inp();check(n+' hold pedals straight',is(i,1,0,0)&&i.turn===0,JSON.stringify(i));
  await send('touchMove',[x+4,y+3]);i=await inp();check(n+' a small tremble does not steer',i.turn==0&&i.go===1);
  await send('touchMove',[x+50,y]);i=await inp();check(n+' slide right steers right and pedals',i.turn<-.4&&is(i,1,0,0),i.turn.toFixed(2));
  await send('touchMove',[x-60,y+25]);i=await inp();check(n+' slide left in a bow steers left and pedals',i.turn>.6&&is(i,1,0,0),i.turn.toFixed(2));
  await send('touchMove',[x-40,y-58]);i=await inp();check(n+' up and left is fast and steers',i.turn>.3&&is(i,1,1,0),JSON.stringify(i));await wait('G.ride.v>3');if(n!=='left hand')await shot(WAY+'-fast');
  await send('touchMove',[x,y+60]);i=await inp();check(n+' down brakes',is(i,0,0,1));await wait('G.ride.v<.5');check(n+' stops',true);
  await send('touchMove',[x,y]);i=await inp();check(n+' back to the middle pedals again',is(i,1,0,0));
  await send('touchMove',[x-150,y]);await send('touchMove',[x-90,y]);i=await inp();check(n+' answers at once after a slide too far',i.turn<.1,i.turn.toFixed(2));
  await send('touchEnd');i=await inp();check(n+' let go rolls',is(i,0,0,0)&&i.turn===0)};
if(WAY==='side')await run('on its side',620,190);else{
await run('upright',290,480);
const r=await ring();check('the ring waits where the thumb was',Math.abs(r[0]-290)<2&&r[1]>=350&&r[1]<=480,r.join(' '));
await run('left hand',100,430);
// pausing with the thumb down must not leave the bike pedalling
await send('touchStart',[200,430]);await p.evaluate('G.ui.pause()');check('menu takes the thumb off',is(await inp(),0,0,0));await p.evaluate('G.ui.resume()');await send('touchMove',[260,430]);check('and it stays off',is(await inp(),0,0,0));await send('touchEnd');
const m=await p.locator('.mini').boundingBox();await p.touchscreen.tap(m.x+m.width/2,m.y+m.height/2);await wait("G.mode==='map'");check('small map still opens the big one',true);await p.evaluate('G.ui.map.close()');
await wait("G.mode==='ride'");check('closing the map rides on',true);
await p.setViewportSize({width:740,height:340});await wait('innerWidth===740');const q=await ring();check('turning the phone keeps the ring on the screen',q[0]<=654&&q[1]<=190,q.join(' '));await send('touchStart',[600,170]);await p.waitForTimeout(300);check('and the thumb still pedals',is(await inp(),1,0,0),await p.evaluate("G.mode+' '+document.elementFromPoint(600,170).outerHTML.slice(0,80)"));await send('touchEnd')}
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
