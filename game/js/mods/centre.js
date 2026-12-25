// The landmarks of the old centre, built stone by stone on their true footprints.
import * as THREE from 'three';
import {big} from '../lib.js';
import {Kit,M,stoneMaterial} from './centre/kit.js';
import {PLAN} from './centre/plan.js';
import {clerigos} from './centre/clerigos.js';
import {carmo,carmelitas,almas,ildefonso,congregados,trindade} from './centre/tiled.js';
import {se,pillory} from './centre/se.js';
import {bento,camara,reitoria,bolsa,francisco,ferreira,bolhao,lello,cabido} from './centre/civic.js';
import {pedro,leoes,cubo,garrett,joao6,leme} from './centre/monuments.js';
const at=(x,z,y)=>({a:[x,z],b:[x+1,z],y});
const LIST=[['pedro',pedro,at(-42.2,-95.2)],['leoes',leoes,at(-395.3,-168.7)],['cubo',cubo,at(-176.3,537.3)],['garrett',garrett,at(11.3,-452.6)],['joao6',joao6,at(-6511,-2470)],['leme',leme,{a:[-6213.2,-1684],b:[-6212.8,-1685]}],['bento',bento,{open:true}],['camara',camara],['reitoria',reitoria],['bolsa',bolsa],['francisco',francisco],['ferreira',ferreira],['bolhao',bolhao],['lello',lello],['cabido',cabido],['se',se],['pillory',pillory,{a:[-87.9,339.9],b:[-86.9,339.9]}],['clerigos',clerigos],['carmo',carmo],['carmelitas',carmelitas],['almas',almas],['ildefonso',ildefonso],['congregados',congregados],['trindade',trindade]];
export async function init(G){
  const {world:W,scene}=G,mat=stoneMaterial(G.tex),near=[],pick=G.params.get('lm')?.split(',');
  const art={},ld=new THREE.TextureLoader,artMat=k=>art[k]??=(()=>{const t=ld.load(big(`assets/centre/${k}.webp`));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.28})})();
  for(const[key,build,o={}]of LIST){ if(pick&&!pick.includes(key))continue;
    const t0=performance.now();try{
      const P=PLAN[key]||o.plan,a=o.a||P.a,b=o.b||P.b;let K;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),X=[(b[0]-a[0])/L,(b[1]-a[1])/L];
      const at=(x,z)=>[a[0]+X[0]*x-X[1]*z,a[1]+X[1]*x+X[0]*z],mid=at(L/2,1.5),y0=o.y??W.heightAt(...mid),H=(x,z)=>W.heightAt(...at(x,z))-y0;
      K=new Kit(...a);
      const wall=(x0,z0,x1,z1,h0=-6,h1=12)=>W.addWall(...at(x0,z0),...at(x1,z1),y0+h0,y0+h1);
      K.root(...a,...b,0,()=>build(K,L,H,{wall,at,post:(x,z,r,h)=>W.addPost(...at(x,z),r,y0-2,y0+h),deck:(x0,y,z0,x1,y1,z1,w)=>{const p=at(x0,z0),q=at(x1,z1);W.addDeck(p[0],y0+y,p[1],q[0],y0+y1,q[1],w)},y0,W,G}));
      for(const h of P?.hide||[])G.hideAt(...h);
      if(!o.open)for(const r of P?.rings||[])r.forEach((p,i)=>{const q=r[(i+1)%r.length],y=W.heightAt((p[0]+q[0])/2,(p[1]+q[1])/2);W.addWall(...p,...q,y-4,y+14)});
      const g=new THREE.Group;g.position.set(a[0],y0,a[1]);g.name='centre-'+key;
      const add=(geo,m,det)=>{if(!geo)return;const q=new THREE.Mesh(geo,m);q.castShadow=q.receiveShadow=true;q.matrixAutoUpdate=true;g.add(q);if(det){const c=geo.boundingSphere.center;near.push({q,x:c.x+a[0],z:c.z+a[1],r:geo.boundingSphere.radius})}};
      add(K.shell.geometry(),mat);add(K.det.geometry(),mat,true);for(const[k,b]of K.arts)add(b.artGeometry(),artMat(k));
      g.updateMatrixWorld(true);scene.add(g);if(G.params.has('lminfo'))console.warn(key,'shell',K.shell.I.length/3,'detail',K.det.I.length/3,'ms',Math.round(performance.now()-t0));
    }catch(e){console.error('centre '+key,e)}
    await 0;}
  const far=G.touch?80:130;G.tick.push(()=>{const c=G.camera.position;for(const n of near)n.q.visible=Math.hypot(c.x-n.x,c.z-n.z)-n.r<far});
}
