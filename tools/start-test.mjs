// node tools/start-test.mjs [computer|phone] [outdir] : opens the whole game as a visitor does, presses Start riding, pedals a few metres and looks at the picture.
// Fails on any error, any missing file, a ride that does not start or an empty picture. Runs without a graphics card, so it says nothing about speed on a real one.
import fs from 'fs';import {serve,launch,drawLess,fresh} from './browser.mjs';
const phone=process.argv[2]==='phone',out=process.argv[3]||'/tmp/start-test',name=phone?'phone':'computer',MOST=240000;fs.mkdirSync(out,{recursive:true});
const sv=await serve(),b=await launch(),c=await b.newContext(phone?{viewport:{width:400,height:220},hasTouch:true,isMobile:true}:{viewport:{width:480,height:300}}),p=await c.newPage(),t0=Date.now();
let bad=0,got=0;const errors=new Set,check=(what,ok,info='')=>{console.log(ok?'ok  ':'FAIL',what,info);if(!ok)bad++},secs=()=>((Date.now()-t0)/1000).toFixed(0)+' s';
// a few seconds after the first error there is no point in waiting for the rest
let stop;const broken=new Promise((_,no)=>stop=no);broken.catch(()=>{});const wrong=t=>{if(!errors.size)setTimeout(()=>stop(new Error('stopped after the first errors')),4000);errors.add(t)};
p.on('pageerror',e=>wrong('page: '+e.message));
p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/^Failed to load resource/.test(t))wrong(t.slice(0,600))});   // missing files are named below
p.on('response',async r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))wrong('missing file '+r.url().replace(sv.url,''));else got+=+(await r.body().catch(()=>'')).length||0});
p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')wrong('failed '+r.url().replace(sv.url,'')+' '+r.failure()?.errorText)});
const until=(f,arg)=>Promise.race([p.waitForFunction(f,arg,{timeout:MOST}),broken]);
try{
  await drawLess(p);await p.goto(sv.url);await until("window.G&&G.mode!=='load'");check('loads',true,secs());
  const pick=p.locator('.bikes label',{hasText:'Off road'});await Promise.race([phone?pick.tap({timeout:MOST}):pick.click({timeout:MOST}),broken]);
  const go=p.locator('.go');await Promise.race([go.waitFor({state:'visible',timeout:MOST}),broken]);check('start button',true,secs());
  await Promise.race([phone?go.tap({timeout:MOST}):go.click({timeout:MOST}),broken]);await until("G.mode==='ride'");check('ride begins',true,secs());check('rides the chosen bike',await p.evaluate("G.bike.kind==='offroad'&&localStorage.getItem('porto.bike')==='\"offroad\"'"));
  const from=await p.evaluate('G.ride.dist');
  if(phone){ // a real thumb held on the Pedal button
    const r=await p.locator('.pedal').boundingBox(),cdp=await c.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});await until(d=>G.ride.dist>d+4,from);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{await p.locator('#view').focus();await p.keyboard.down('KeyW');await until(d=>G.ride.dist>d+4,from);await p.keyboard.up('KeyW')}
  check('pedals',true,secs());
  const street=await p.evaluate("document.querySelector('.street')?.textContent||''");check('street name',street.length>2,street);
  if(phone){ // an iPhone allows 16 pictures in one shader, and Chrome here allows more
    const most=await p.evaluate(()=>{const g=G.renderer.getContext(),S=new Set([g.SAMPLER_2D,g.SAMPLER_CUBE,g.SAMPLER_3D,g.SAMPLER_2D_SHADOW,g.SAMPLER_2D_ARRAY,g.SAMPLER_2D_ARRAY_SHADOW,g.SAMPLER_CUBE_SHADOW,g.UNSIGNED_INT_SAMPLER_2D,g.INT_SAMPLER_2D]);return Math.max(0,...G.renderer.info.programs.map(q=>{let n=0;const k=g.getProgramParameter(q.program,g.ACTIVE_UNIFORMS);for(let i=0;i<k;i++){const u=g.getActiveUniform(q.program,i);if(S.has(u.type))n+=u.size}return n}))});
    check('shaders fit an iPhone',most>0&&most<=16,most+' of 16 pictures in the fullest one');
  }
  // another bike from the menu
  const swap=async k=>{await p.locator('[data-do=b-'+k+']').evaluate(b=>b.click());await until(k=>G.bike.kind===k,k);return p.evaluate('G.bike.parts().length')};
  await p.evaluate('G.ui.pause()');const n=[];for(const k of['flower','classic','offroad','flower'])n.push(await swap(k));check('bikes change in the menu',n[0]===n[3]&&await p.evaluate("G.bike.root.getObjectsByProperty('isMesh',true).filter(m=>G.bike.parts().includes(m)).length===G.bike.parts().length"),n.join(' ')+' parts');await p.evaluate('G.ui.resume()');
  // the city alone, without buttons and text: an empty or one-coloured picture has very few colours
  await Promise.race([fresh(p),broken]);await p.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:88,timeout:MOST});
  const png=(await p.screenshot({style:'#ui{display:none!important}',timeout:MOST})).toString('base64');
  const colours=await p.evaluate(async s=>{const i=new Image;i.src='data:image/png;base64,'+s;await i.decode();const k=new OffscreenCanvas(i.width,i.height),q=k.getContext('2d');q.drawImage(i,0,0);const d=q.getImageData(0,0,i.width,i.height).data,n=new Set;for(let a=0;a<d.length;a+=4)n.add(d[a]>>4<<8|d[a+1]>>4<<4|d[a+2]>>4);return n.size},png);
  check('picture of a city',colours>150,colours+' colours');
}catch(e){check('run',false,String(e).slice(0,300));
  // what the ride was doing, for a failure that only happens on another machine
  console.log('state',await p.evaluate(()=>{const q=document.querySelector('.pedal')?.getBoundingClientRect(),at=q&&document.elementFromPoint(q.x+q.width/2,q.y+q.height/2),r=G.ride,on=[...document.querySelectorAll('#ui .on,#ui .wait')].map(e=>e.className);return JSON.stringify({mode:G.mode,input:r.input,v:r.v,dist:r.dist,fall:!!r.fall,gaze:!!G.gaze,pos:[r.pos.x,r.pos.y,r.pos.z],pedal:q&&[q.x,q.y,q.width,q.height],at:at?.outerHTML.slice(0,120),on,drawn:window.__drawn})}).catch(x=>String(x)));await p.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',timeout:20000}).catch(()=>{})}
check('no errors or missing files',!errors.size,'\n'+[...errors].slice(0,8).join('\n'));console.log(`${name}: ${(got/1e6).toFixed(0)} MB loaded, ${secs()}`);
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);sv.close();process.exit(bad?1:0);
