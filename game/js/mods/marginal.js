// The sea front from the lighthouse to Castelo do Queijo: green lamps with three globes and red benches along the cream balustrade (SEA in foz.js),
// the turret of the Andresen villa, the fountain and the blue tiled wall in the gardens of Avenida de Montevideu.
// Shapes by eye from open photos (credits/houses.json), places OpenStreetMap by way of Overture and the photos' own positions.
import {PLASTER,GRANITE,ROOF,PLAIN,LIT} from './outer/kit.js';
import {SEA} from './foz.js';
const TAU=Math.PI*2,TEAL=0x1c5550,CREAM=0xe9dcb8,GLASS=0x20292c;
/** Points along a line every d metres: x, z and the direction. */
function*walk(L,d,s=d/2){for(let i=0;i+1<L.length;i++){const[a,b]=L[i],[c,e]=L[i+1],l=Math.hypot(c-a,e-b);for(;s<l;s+=d)yield[a+(c-a)*s/l,b+(e-b)*s/l,(c-a)/l,(e-b)/l];s-=l}}
function lamp(k,L){const n=L?10:6;k.set(CREAM,PLASTER,.85).box(0,.55,0,.3,.6,.3).box(0,1.2,0,.36,.06,.36,'');k.set(TEAL,PLAIN,.5,.3).lathe(0,0,[[.24,1.25],[.24,1.4],[.13,1.55],[.1,1.9],[.075,4.3],[.12,4.4],[.12,4.7],[.07,4.8],[.06,5.2]],n).box(0,4.55,0,.62,.05,.05,'');
  for(const u of[-.62,0,.62]){const y=u?4.6:5.15;k.set(TEAL,PLAIN,.5,.3).lathe(u,0,[[.05,y-.1],[.13,y],[.13,y+.06]],n).lathe(u,0,[[.2,y+.42],[.1,y+.54],[.03,y+.66],[0,y+.7]],n);k.set(0xf3efe2,LIT,.4).lathe(u,0,[[.1,y+.05],[.2,y+.2],[.2,y+.42]],n)}}
/** Double bench of red slats on black iron feet. */
function bench(k,L){k.set(0x1a1c1c,PLAIN,.6,.4);for(const s of[-1,1]){k.box(s*.85,.22,0,.04,.22,.5);k.box(s*.85,.7,0,.03,.3,.08)}k.set(0xb3202a,PLAIN,.55);for(const s of[-1,1]){if(L)for(let i=0;i<4;i++)k.box(0,.45+i*.012,s*(.16+i*.12),1.05,.022,.048,'');else k.box(0,.46,s*.34,1.05,.03,.24,'');for(let i=0;i<3;i++)k.box(0,.6+i*.14,s*(.1-i*.03),1.05,.05,.02,'')}}
function promenade(G,M){const W=G.world;for(const[n,Q]of SEA.entries()){const S=[];for(const[x,z,dx,dz]of walk(Q,26,9)){const w=n?1.7:4;S.push([lamp,x+dz*w,z-dx*w,dx,dz])}for(const[x,z,dx,dz]of walk(Q,26,18)){const w=n?-1.1:1.2;S.push([bench,x+dz*w,z-dx*w,dx,dz])}
    for(const[f,x,z,dx,dz]of S){const y=W.heightAt(x,z),r=Math.atan2(-dz,dx);M.add({name:f===lamp?'candeeiro':'banco',x,z,r:2,near:f===lamp?60:40,vis:f===lamp?420:160,y:0,build(k,L){k.at(x,y,z,r);f(k,L);k.at()}});W.addPost(x,z,f===lamp?.35:.8,y-1,y+(f===lamp?5:1))}}}
/** Moradia Henrique Andresen, today a hotel: the corner turret with its pointed red roof, and the dormers. */
function andresen(G,M){const W=G.world,x=-6178.3,z=-1766,y=W.heightAt(-6176,-1758),C=0xeee4cb;(G.noTrees??=[]).push([x,z,6]);
  M.add({name:'Moradia Henrique Andresen',x,z,r:9,near:110,vis:900,y:0,build(k,L){k.at(x,y,z).set(C,PLASTER,.88).lathe(0,0,[[3.7,-3],[3.7,15.2]],8,{a0:TAU/16,a1:TAU*17/16});k.set(0xd6cbb0,GRANITE,.86);for(const h of[4.6,8.4,11.6,14.9])k.lathe(0,0,[[3.7,h],[3.95,h+.08],[3.95,h+.28],[3.7,h+.4]],8,{a0:TAU/16,a1:TAU*17/16});
    for(let i=0;i<8;i++){const a=i/8*TAU,s=Math.sin(a),c=Math.cos(a);for(const h of[6.4,13.2])for(const[col,w,t,d]of[[0xf6f1e2,.72,1.25,3.44],[GLASS,.52,1.05,3.48]]){k.at(x+s*d,y+h,z+c*d,a).set(col,PLAIN,col===GLASS?.1:.7).box(0,0,0,w,h<7?t:t*.85,.03,'')}k.at(x,y,z)}
    k.set(0xd06a48,ROOF,.85).lathe(0,0,[[4.6,15.1],[3.1,16.3],[1.3,19],[.12,22]],8,{a0:TAU/16,a1:TAU*17/16});k.set(0x2a2d2d,PLAIN,.5,.4).tube([0,21.8,0],[0,24,0],.06,.02,5).ball(0,22.4,0,.16);k.at()}})}
/** Round fountain with three columns under a ring, and a curved wall of blue tiles with a stone seat by the sea. */
function gardens(G,M){const W=G.world,x=-6516,z=-2330,y=W.heightAt(x,z);
  M.add({name:'Fonte de Montevideu',x,z,r:9,near:80,vis:420,y:0,build(k,L){const n=L?40:18;k.at(x,y,z).set(0xd8cfba,GRANITE,.86).lathe(0,0,[[7.6,-1],[7.6,.35],[7.1,.35],[7.1,-.1]],n);k.set(0x5b7f7a,PLAIN,.08).lathe(0,0,[[7.1,.12],[3.4,.12]],n);k.set(0xc79c8c,GRANITE,.85).lathe(0,0,[[3.4,-.5],[3.4,1],[3,1.05],[3,.8]],n);k.set(0x5b7f7a,PLAIN,.08).lathe(0,0,[[3,.92],[0,.93]],n);k.set(0xe2d8c0,GRANITE,.85).lathe(0,0,[[1.7,.6],[1.7,1.5],[1.3,1.6],[1.3,1.9],[0,1.9]],n);for(let i=0;i<3;i++){const a=i/3*TAU+.4;k.lathe(Math.cos(a)*.55,Math.sin(a)*.55,[[.32,1.9],[.3,6.4]],L?14:8)}k.lathe(0,0,[[.9,6.3],[1.25,6.5],[1.25,6.8],[0,6.85]],n);k.at()}});
  W.addPost(x,z,7.6,y-1,y+1);(G.noTrees??=[]).push([x,z,9],[-6557,-2337,8]);
  const X=-6557,Z=-2337,h=W.heightAt(X,Z);M.add({name:'Muro de azulejo',x:X,z:Z,r:9,near:80,vis:420,y:0,build(k,L){k.at(X,h,Z,1.15);const n=L?22:8,R=16,P=i=>{const a=(i/n-.5)*.85;return[Math.sin(a)*R,(1-Math.cos(a))*R]},T=i=>3+2.6*(i/n)**1.8;
      for(let i=0;i<n;i++){const[a,b]=P(i),[c,d]=P(i+1),s=T(i),t=T(i+1);k.set(i%2?0x2f9bab:0x3aa7b5,PLAIN,.18).quad([a,-1,b],[c,-1,d],[c,t,d],[a,s,b]).quad([c,-1,d-.6],[a,-1,b-.6],[a,s,b-.6],[c,t,d-.6]);k.set(0x8a6f5a,PLAIN,.6).quad([a,s,b+.1],[c,t,d+.1],[c,t,d-.7],[a,s,b-.7]);k.set(0xd9d2c2,GRANITE,.85).quad([a,.5,b+.9],[c,.5,d+.9],[c,.5,d],[a,.5,b]).quad([a,-.5,b+.9],[c,-.5,d+.9],[c,.5,d+.9],[a,.5,b+.9])}
      for(const i of[0,n]){const[a,b]=P(i),s=T(i),q=[[a,-1,b],[a,s,b],[a,s,b-.6],[a,-1,b-.6]];k.set(0x2f9bab,PLAIN,.18).quad(...q).quad(...q.reverse())}k.at()}})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[promenade,andresen,gardens]){try{f(G,M)}catch(e){console.error('marginal',f.name,e)}await 0}}
