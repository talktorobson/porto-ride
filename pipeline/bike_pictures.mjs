// Takes the small pictures of the bikes, each with the person who rides it, for the picker on the first screen: game/assets/bike/pick_<kind>.webp, from the models in js/mods/bike.js.
// Run after any change of looks:  node pipeline/bike_pictures.mjs
import {serve,launch} from '../tools/browser.mjs';import fs from 'fs';
const {BIKES}=await import('../game/js/mods/bikes.js'),sv=await serve(),b=await launch();
await Promise.all(Object.keys(BIKES).map(async kind=>{const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>console.log(e.message));
  await p.goto(`${sv.url}?still=1&only=bike,people&whole=1&bike=${kind}&at=-150,545`);await p.waitForFunction('window.__ready',null,{timeout:200000});
  const url=await p.evaluate(async()=>{const {THREE,renderer,bike,scene}=G,R=bike.root,W=236,H=320,k=3,S=new THREE.Scene,own=new Set(bike.parts());R.position.set(0,0,0);R.rotation.set(0,0,0);R.visible=true;bike.steer.parent.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,.36).normalize(),.16);
    R.traverse(o=>{if(o.isMesh&&(o.morphTargetInfluences||!own.has(o)&&o.parent===R))o.visible=false;else if(o.parent?.parent===R&&!o.parent.isMesh)o.parent.visible=true});   // the bike without the arms and legs seen from the saddle, its rider stands behind it
    const C=G.crew,man=C.men[C.rider],me={rider:true,av:C.rider,w:man.woman,sc:man.size,top:[0,0,0,0],bot:[0,0,0,0],clip:null,ct:0,wk:0,look:0,pose:3,x:.42,y:0,z:.10,yaw:.42,v:0,row:-1};G.camera.position.set(0,1.5,-3);G.camera.lookAt(0,1,0);G.camera.updateMatrixWorld();G.time+=1;C.draw([me],.1);for(const f of C.flocks)if(f.n)S.add(f.m);
    S.add(R);S.environment=scene.environment;S.environmentIntensity=2.6;const L=new THREE.DirectionalLight(0xffe6c8,8);L.position.set(-2.5,3.5,-3);S.add(L);G.sunDir.copy(L.position).normalize();
    const c=new THREE.PerspectiveCamera(18.6,W/H,.1,20);c.position.set(-1.9,1.5,-6);c.lookAt(.06,.98,-.2);renderer.shadowMap.enabled=false;renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(W*k,H*k,false);renderer.setClearColor(0,0);renderer.clear();renderer.render(S,c);
    const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(renderer.domElement,0,0,W,H);return o.toDataURL('image/webp',.86)});
  const d=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(new URL(`../game/assets/bike/pick_${kind}.webp`,import.meta.url),d);console.log(kind,d.length,'bytes');await p.close()}));
await b.close();sv.close();
