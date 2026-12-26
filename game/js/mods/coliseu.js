// Coliseu do Porto (Cassiano Branco and others, 1941) and the old Olympia cinema beside it in Rua de Passos Manuel.
// Shapes and colours by eye from open photos (credits/houses.json), outlines from the map, heights are estimates.
import {PLASTER,GRANITE,PLAIN,LIT,ccw} from './outer/kit.js';
import {ring,letters} from './outer/gaia.js';
import {side,ground,curtain,disc} from './boavista.js';
import {clear,arched} from './campanha.js';
import {board} from './nomes.js';
const CREAM=0xe2d8bd,PALE=0xece4cd,DARK=0x33302d,IRON=0x1c2022,RED=0xc22a26,OCHRE=0xd8c9a0,TRIM=0x9d9079;
const HALL=[[458.9,-132.1],[510.2,-173.4],[504,-180.7],[512.1,-194.2],[506.7,-204.6],[477.1,-212.9],[468.9,-199.2],[466.6,-204.2],[446.8,-197.4],[447.2,-189.8],[442.5,-188.5],[450.1,-168.9],[442.4,-153.7],[437.7,-155],[435.4,-149.3],[427.3,-151.4],[424.8,-140.5]];
const CINEMA=[[384.3,-152.4],[424.8,-140.5],[427.3,-151.4],[435.4,-149.3],[437.7,-155],[442.4,-153.7],[445.4,-159.7],[413,-172.5],[408.9,-159.8],[388.3,-167.2]];
const south=(a,b)=>{const s=side(a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2-20]);return s};

function coliseu(G,M){const W=G.world,P=ccw(HALL),s=south([424.8,-140.5],[458.9,-132.1]),y=ground(W,[[424.8,-140.5],[458.9,-132.1]]),l=s.l;clear(G,HALL,5);ring(G,HALL,y-1,y+17);
  // u runs from west to east along the front: slab of offices, glass stair, blade, ribbed pylon, plain end
  M.add({name:'Coliseu do Porto',x:s.x,z:s.z,r:45,near:130,vis:2600,y:0,*build(k,L){k.at().set(CREAM,PLASTER,.88).walls(P,y-1.5,y+17);k.set(0xb9b2a2,PLAIN,.95).lid(P,y+16.8);k.set(PALE,PLASTER,.88).band(P,y+16.6,y+17.3,.15);yield;
    k.at(s.x,y,s.z,s.w);k.set(CREAM,PLASTER,.88).box(-11.2,15.5,-6.4,6.4,10.6,6.9).box(-11.2,27.2,-7.4,4.6,1.4,4.6).box(-1.3,14.5,-5,3.6,9.6,5.4).box(5,16,-3.6,3.8,15.4,3.6).box(8.4,13.4,-2.2,4.9,8.6,3).box(15.4,10.6,-3,2.2,5.9,3.3);k.set(PALE,PLASTER,.88);
    // long windows of the slab, each under a thin lid, and the rail on its roof
    for(let i=0;i<6;i++){const v=8.2+i*3;k.set(0x2a3338,PLAIN,.15,.2).box(-11.6,v,.53,5,.62,.04,'');k.set(PALE,PLASTER,.88).box(-11.6,v+.8,.75,5.3,.1,.32,'').box(-11.6,v-.78,.65,5.3,.1,.2,'');if(L){k.set(0xd8d2c0,PLAIN,.5);for(let j=-4;j<=4;j++)k.box(-11.6+j*1.1,v,.58,.05,.62,.03,'')}}
    k.set(0x3a4a5a,PLAIN,.5,.4);for(const v of[.45,.95])k.box(-11.2,26.1+v,.3,6.3,.03,.03,'');for(let i=0;i<=(L?12:4);i++)k.box(-17.4+i*12.4/(L?12:4),26.6,.3,.03,.55,.03);k.set(PALE,PLASTER,.88).ball(-11.4,28.8,-7,1.5,1,1.5,L?14:8);yield;
    // round balconies one over the other, then the glass of the stair
    for(let i=0;i<4;i++){k.set(PALE,PLASTER,.88);k.lathe(-5.6,.4,[[.95,9.6+i*3.4],[1,9.7+i*3.4],[1,10.3+i*3.4],[.9,10.35+i*3.4]],L?16:8);k.set(0x20262a,PLAIN,.2);disc(k,-5.6,11.3+i*3.4,.5,.7,L?18:10)}
    k.at(s.x-Math.cos(s.w)*1.7,y,s.z+Math.sin(s.w)*1.7,s.w);curtain(k,L,2.7,7.2,22.6,4,11,0x2b3338,0xd9cfa9,.42);k.at(s.x,y,s.z,s.w);
    // the blade over the street and the dark slot beside it
    k.set(PALE,PLASTER,.88).box(1.75,20.3,.9,.42,14.7,1.7).box(1.75,35.2,.4,.42,.6,1.1);k.set(0x1d2023,PLAIN,.2).box(2.65,18.6,.15,.45,12.2,.1,'');k.set(0x6e655a,PLAIN,.4);if(L)for(let i=0;i<30;i++)k.box(2.65,6.8+i*.82,.3,.45,.04,.08,'');
    k.set(PALE,PLASTER,.88);for(let i=0;i<8;i++)k.lathe(4.1,.1,[[.75,27.4+i*.55],[.95,27.55+i*.55],[.95,27.75+i*.55],[.75,27.9+i*.55]],L?14:7);yield;
    // pylon: ribs, comb on top, the city's arms in a ring
    for(let i=0;i<6;i++)k.box(4.3+i*1.62,12.6,.95,.42,7.4,.22);for(let i=0;i<5;i++)k.box(5+i*1.62,21.4,1.1,.2,1.1,.5);k.box(8.4,22.2,.9,5,.22,.4);disc(k,8.4,16.6,1.25,2.35,L?32:14);k.set(CREAM,PLASTER,.9);disc(k,8.4,16.6,1.32,2.05,L?32:14);k.set(PALE,PLASTER,.88).box(8.4,16.3,1.42,.75,.85,.1,'').box(8.4,17.5,1.42,.85,.2,.12,'');for(const e of[-.6,0,.6])k.box(8.4+e,17.85,1.42,.14,.2,.1,'');if(L)for(const e of[-1,1])k.ball(8.4+e*1.25,16.3,1.4,.35,.8,.1,8);
    // doors behind dark pillars under the long canopy
    k.set(0x1a1817,PLAIN,.3).box(0,2.4,.35,l,2.6,.1,'');k.set(0x46331f,LIT,.3);for(let i=0;i<7;i++)k.box(-10.5+i*3.5,1.75,.48,1.25,1.7,.04,'');k.set(DARK,GRANITE,.45);for(let i=0;i<8;i++){const u=-l+1+i*(2*l-2)/7;k.box(u,2,1.3,.72,2.8,.62);if(L){k.set(0x9a5a34,PLAIN,.35,.6);for(let j=0;j<5;j++)k.box(u,.6+j*.85,1.3,.75,.035,.65,'');k.set(DARK,GRANITE,.45)}}
    k.set(0x24211f,PLAIN,.5).box(0,5.35,2,l+.1,.42,2.1);k.set(0xb9b2a2,PLAIN,.7).box(0,5.82,2,l+.15,.06,2.15,'');k.set(0xffe3b0,LIT,.5);if(L)for(let i=0;i<12;i++)k.box(-l+1.6+i*(2*l-3.2)/11,4.9,2.4,.3,.03,.3,'');yield;
    // names: down both sides of the blade and on the tower
    const put=(u,v,z,w)=>k.at(s.x+Math.cos(s.w)*u+Math.sin(s.w)*z,y+v,s.z-Math.sin(s.w)*u+Math.cos(s.w)*z,s.w+w);k.set(0x2a1c1a,PLAIN,.5);for(const e of[-1,1])[...'COLISEU'].forEach((c,i)=>{put(1.75+e*.52,22.4-i*2.25,1.65,e*Math.PI/2);letters(k,c,1.55,.16,0)});
    for(const[w,u,z]of[[-Math.PI/2,1.12,-3.6],[Math.PI/2,8.9,-3.6]])['COLISEU','DO','PORTO'].forEach((c,i)=>{put(u,29.4-i*1.35,z,w);letters(k,c,1,.14,0)});k.at()}});
  board(G,s,-5,y+5.35,4.14,9,.62,'COLISEU PORTO AGEAS',[230,60,48],{glow:.6})}

function olympia(G,M){const W=G.world,P=ccw(CINEMA),s=south([384.3,-152.4],[424.8,-140.5]),y=ground(W,[[384.3,-152.4],[424.8,-140.5]]),l=s.l;clear(G,CINEMA,5);ring(G,CINEMA,y-1,y+8);
  M.add({name:'Olympia',x:s.x,z:s.z,r:26,near:110,vis:900,y:0,*build(k,L){k.at().set(OCHRE,PLASTER,.9).walls(P,y-1.5,y+7.4);k.set(0xa59c8c,PLAIN,.95).lid(P,y+7.2);k.set(TRIM,GRANITE,.9).band(P,y+7.1,y+7.6,.25);yield;
    k.at(s.x,y,s.z,s.w);const cap=(u,w,v,r)=>{const n=L?14:7,A=[];for(let i=0;i<=n;i++){const a=Math.PI*i/n;A.push([u+Math.cos(a)*w,v+Math.sin(a)*r])}for(let i=0;i<n;i++)k.quad([A[i+1][0],v,.35],[A[i][0],v,.35],[...A[i],.35],[...A[i+1],.35]);for(let i=0;i<n;i++)k.tube([...A[i],.35],[...A[i+1],.35],.2,.2,5)};
    // tall house in the west with its balcony, small one in the east
    k.set(OCHRE,PLASTER,.9).box(-l+4.2,5.2,-1.6,4.2,5.6,1.9);k.set(TRIM,GRANITE,.9).box(-l+4.2,8.9,.35,4.4,.2,.35,'');cap(-l+4.2,3.4,10.8,1.7);arched(k,L,-l+4.2,6.1,1.7,1.05,.32,TRIM,0x2b2f31,0x7a2a22);k.set(TRIM,GRANITE,.9).box(-l+4.2,5.5,.95,2,.14,.75,'');k.set(IRON,PLAIN,.5,.4).box(-l+4.2,6.5,1.62,1.95,.03,.03,'');for(let i=0;i<=(L?22:8);i++)k.box(-l+2.25+i*3.9/(L?22:8),6.05,1.62,.015,.45,.015);
    k.set(OCHRE,PLASTER,.9).box(l-2.6,4.3,-.8,2.6,4.8,1.1);k.set(TRIM,GRANITE,.9);cap(l-2.6,2.1,9.1,1);yield;
    k.set(OCHRE,PLASTER,.9).box(1.2,7.9,.05,6.4,.8,.3);k.set(TRIM,GRANITE,.9);cap(1.2,5,8.6,1.25);
    // red doors with a round light over them, flat piers between
    const D=[-l+4.2,-8.4,-3.6,1.2,6,10.8,l-2.6];for(const u of D){k.set(0x74302a,PLAIN,.6).box(u,1.6,.36,1.05,1.75,.06,'');k.set(TRIM,GRANITE,.9);for(const e of[-1,1])k.box(u+e*1.25,1.9,.4,.16,2.1,.12,'');k.box(u,4,.45,1.5,.14,.2,'');k.set(0x2b2f31,PLAIN,.2).box(u,3.62,.4,1.05,.26,.05,'');if(L){k.set(0x53211c,PLAIN,.6);for(const e of[-.52,0,.52])k.box(u+e,1.6,.44,.03,1.7,.03,'')}}
    k.set(0xe8d49c,PLASTER,.9);for(const u of[-10.8,-6,-1.2,3.6,8.4,13.2])k.box(u,3.4,.3,.35,3.7,.12);k.at()}});
  board(G,s,1.2,y+8.05,.62,5.6,.62,'OLYMPIA',[58,46,34],{glow:0})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[coliseu,olympia]){try{f(G,M)}catch(e){console.error('coliseu',f.name,e)}await 0}}
