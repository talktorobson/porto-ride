// Takes the small pictures of the bikes for the picker on the first screen: game/assets/bike/pick_<kind>.webp, from the models in js/mods/bike.js.
// Run after any change of looks:  node pipeline/bike_pictures.mjs
import {serve,launch} from '../tools/browser.mjs';import fs from 'fs';
const {BIKES}=await import('../game/js/mods/bikes.js'),sv=await serve(),b=await launch();
await Promise.all(Object.keys(BIKES).map(async kind=>{const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>console.log(e.message));
  await p.goto(`${sv.url}?still=1&only=bike&whole=1&bike=${kind}&at=-150,545`);await p.waitForFunction('window.__ready',null,{timeout:200000});
  const url=await p.evaluate(async()=>{const {THREE,renderer,bike,scene}=G,R=bike.root,W=360,H=300,k=3,S=new THREE.Scene,own=new Set(bike.parts());R.position.set(0,0,0);R.rotation.set(0,0,0);R.visible=true;bike.steer.parent.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,.36).normalize(),.16);
    R.traverse(o=>{if(o.isMesh&&(o.morphTargetInfluences||!own.has(o)&&o.parent===R))o.visible=false;else if(o.parent?.parent===R)o.parent.visible=true});   // the bike without its rider
    S.add(R);S.environment=scene.environment;S.environmentIntensity=2.6;const L=new THREE.DirectionalLight(0xffe6c8,8);L.position.set(-2.5,3.5,-3);S.add(L);G.sunDir.copy(L.position).normalize();
    const c=new THREE.PerspectiveCamera(17.5,W/H,.1,20);c.position.set(-1.45,1.62,-3.05);c.lookAt(.03,.80,-.48);renderer.shadowMap.enabled=false;renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(W*k,H*k,false);renderer.setClearColor(0,0);renderer.clear();renderer.render(S,c);
    const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(renderer.domElement,0,0,W,H);return o.toDataURL('image/webp',.86)});
  const d=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(new URL(`../game/assets/bike/pick_${kind}.webp`,import.meta.url),d);console.log(kind,d.length,'bytes');await p.close()}));
await b.close();sv.close();
