// Gaia on the hill: Casa Barbot on Avenida da República and the coloured letters of the Jardim do Morro.
// Shapes by eye from open photos (credits/houses.json), outline OpenStreetMap by way of Overture.
import {PLASTER,GRANITE,ROOF,PLAIN} from './outer/kit.js';
import {ring} from './outer/gaia.js';
import {side,ground,disc} from './boavista.js';
import {clear,arched} from './campanha.js';
const HOUSE=[[267,1395.7],[289.5,1390.4],[287.5,1381.7],[282,1382.9],[281.2,1381.2],[278.5,1379.7],[276.9,1380.1],[275.9,1381.1],[275.2,1382.8],[271.4,1383.5],[269.9,1382.6],[267.4,1382.8],[266.5,1385.2],[267.4,1389],[266.1,1389.4]];
const ST=0xb4ab99,TILE=0xf3f0e4,RED=0x7d2a26,SLATE=0x43474e,GLASS=0x232d33;
const balusters=(k,L,a,b,y)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*(L?4:1)));for(const h of[.08,.86])k.tube([a[0],y+h,a[1]],[b[0],y+h,b[1]],.1,.1,4);for(let i=0;i<=n;i++){const t=i/n;k.lathe(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,[[.05,y+.1],[.1,y+.35],[.05,y+.78]],L?6:4)}};
function barbot(G,M){const W=G.world,s=side([287.5,1381.7],[267,1386.5],[279,1391]),y=ground(W,HOUSE.slice(1,12));clear(G,HOUSE,3);ring(G,HOUSE,y-1,y+7);(G.noTrees??=[]).push([277,1384,13]);
  M.add({name:'Casa Barbot',x:277.5,z:1388,r:16,near:120,vis:800,y:0,build(k,L){k.at(s.x,y,s.z,s.w);const l=10.6,n=L?20:10;
    // granite ground floor with its row of round windows
    k.set(ST,GRANITE,.9).box(0,2.7,-4.4,l,3.2,4.4).box(0,1,-4.35,l+.12,.12,4.5,'').box(0,5.7,-4.35,l+.3,.16,4.7,'');for(const u of[-9.2,-7,-5,5,7,9.2])arched(k,L,u,1.7,1.9,.78,0,0x9f9684,GLASS,RED);
    // the round bay in the middle, its terrace, columns and slate cap
    k.set(ST,GRANITE,.9).lathe(0,.2,[[3.6,-1],[3.6,5.5],[3.85,5.6],[3.85,5.85],[0,5.86]],8,{a0:Math.PI/8,a1:Math.PI*2+Math.PI/8});for(let i=0;i<4;i++){const a=(i-1.5)*Math.PI/4,q=s.w+a;k.at(s.x+Math.sin(s.w)*.2+Math.sin(q)*3.33,y,s.z+Math.cos(s.w)*.2+Math.cos(q)*3.33,q);arched(k,L,0,i===1?.9:1.7,i===1?2.7:1.9,.82,0,0x9f9684,GLASS,RED)}k.at(s.x,y,s.z,s.w);
    // white tiled upper floor with a painted frieze
    k.set(TILE,PLAIN,.25).box(0,7.7,-5.4,l-.4,1.9,3.3);k.set(0xd9a95a,PLAIN,.4).box(0,9.2,-2.05,l-.5,.3,.05,'');if(L){k.set(0xb8573f,PLAIN,.4);for(let u=-l+1;u<l-.6;u+=.8)k.ball(u,9.2,-2,.13,.13,.04,6);k.set(0xd9a95a,PLAIN,.4);for(const u of[-2.6,2.6])k.box(u,7.8,-2.05,.22,1.3,.05,'')}k.set(ST,GRANITE,.9).box(0,9.65,-5.4,l-.1,.13,3.7,'');for(const u of[-6.3,0,6.3])arched(k,L,u,6.1,1.7,.68,-2.08,ST,GLASS,RED);
    k.set(SLATE,ROOF,.75).hip(0,9.75,-5.4,l-.4,3.4,2.4,.3);k.set(ST,GRANITE,.9);const O=r=>Array.from({length:8},(_,i)=>{const a=Math.PI/8+i*Math.PI/4;return[Math.cos(a)*r,.2+Math.sin(a)*r]}),q=O(3.4);for(let i=0;i<8;i++){if(q[i][1]<-1.4)continue;k.lathe(...q[i],[[.2,5.86],[.2,6.1],[.13,6.2],[.12,9.1],[.22,9.25],[.22,9.4]],L?10:6);const j=(i+1)%8;if(q[j][1]>=-1.4)balusters(k,L,q[i],q[j],5.86)}
    k.lathe(0,.2,[[3.2,9.35],[3.9,9.4],[4,9.75],[3.7,9.9]],8,{a0:Math.PI/8,a1:Math.PI*2+Math.PI/8});k.set(SLATE,ROOF,.75).lathe(0,.2,[[3.6,9.9],[2.9,11.6],[2.9,11.6],[1.6,12.4],[.1,13]],8,{a0:Math.PI/8,a1:Math.PI*2+Math.PI/8});k.set(ST,GRANITE,.9).tube([0,10.7,3],[0,10.7,3.75],.55,.55,16,true).lathe(0,.2,[[.14,12.9],[.2,13.3],[.05,13.6],[.03,14.6]],8);k.set(GLASS,PLAIN,.2).tube([0,10.7,3.7],[0,10.7,3.79],.36,.36,16,true);
    k.set(ST,GRANITE,.9);for(const e of[-1,1])balusters(k,L,[e*3.7,.05],[e*(l-.9),.05],5.86);
    // corner turret with its onion cap, on the street side
    const t=-l+.6;k.set(ST,GRANITE,.9).lathe(t,-.6,[[1.75,-1],[1.75,.9],[1.5,1],[1.5,5.3],[1.85,5.6],[1.85,6.7],[1.7,6.8]],n).lathe(t,-.6,[[1.6,9.4],[1.95,9.5],[1.95,9.9],[1.3,10],[1.95,10.7],[1.75,11.5],[.9,12],[.55,12.2],[.75,12.6],[.6,13],[.15,13.4],[.05,14.2]],n);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.lathe(t+Math.cos(a)*1.55,-.6+Math.sin(a)*1.55,[[.14,6.75],[.11,7],[.11,9.1],[.18,9.4]],6)}k.set(GLASS,PLAIN,.15).lathe(t,-.6,[[1.3,6.7],[1.3,9.4]],n);
    // chimney, garden wall and railings
    k.set(ST,GRANITE,.9).lathe(l-1.2,-2.6,[[.55,5.8],[.5,9.8],[.7,9.9],[.7,10.3],[.4,10.4],[.35,12],[.5,12.1],[.4,12.4]],n).box(0,.35,6.4,l+1,.5,.25);k.set(0x1e2321,PLAIN,.5,.4).box(0,2.1,6.4,l+1,.03,.03,'').box(0,1,6.4,l+1,.03,.03,'');for(let u=-l-1;u<=l+1;u+=L?.22:.9)k.box(u,1.5,6.4,.014,.72,.014,'');k.at()}})}
/** GAIA in faceted colours on the lawn, read from the metro side. */
function letters(G,M){const W=G.world,x=172,z=903,w=1.25,y=W.heightAt(x,z);W.addWall(x-Math.cos(w)*5.5,z+Math.sin(w)*5.5,x+Math.cos(w)*5.5,z-Math.sin(w)*5.5,y-1,y+3);(G.noTrees??=[]).push([x,z,7]);
  const S={G:[[-1,0],[1,0],[1,1.5],[.1,1.5],[.1,1],[.45,.95],[.4,.6],[-.4,.6],[-.4,2],[1,2],[.8,2.7],[-.7,2.7],[-1.05,2.2]],A:[[-1.1,0],[-.45,0],[-.35,.55],[.35,.55],[.45,0],[1.1,0],[.55,2.7],[-.55,2.7]],I:[[-.45,0],[.5,0],[.4,1.4],[.55,2.7],[-.5,2.6],[-.4,1.2]]},C=[[0x58b04a,0x2f8f46],[0xe9cf4f,0xd9b93a],[0xd23a2e,0xb12a22],[0x2f6fc0,0x5fa9e0]];
  M.add({name:'Letras de Gaia',x,z,r:7,near:90,vis:400,y:0,build(k,L){[...'GAIA'].forEach((c,i)=>{const u=[-3.9,-1.1,1,3][i],P=S[c],X=x+Math.cos(w)*u,Z=z-Math.sin(w)*u;k.at(X,W.heightAt(X,Z)-.05,Z,w);k.set(C[i][0],PLAIN,.45).face(P.map(p=>[...p,.45]));k.set(C[i][1],PLAIN,.45).face(P.map(p=>[...p,-.45]).reverse());P.forEach((a,j)=>{const b=P[(j+1)%P.length];k.set(C[i][j&1],PLAIN,.45).quad([a[0],a[1],.45],[a[0],a[1],-.45],[b[0],b[1],-.45],[b[0],b[1],.45])})});k.at()}})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[barbot,letters]){try{f(G,M)}catch(e){console.error('barbot',f.name,e)}await 0}}
