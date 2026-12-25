// Campanhã station: the white and granite front of 1877 with its clock, the stone tower, the louvred glass hall of the metro and the open platform roofs.
// Shapes by eye from open photos (credits/houses.json), outlines OpenStreetMap by way of Overture.
import {PLASTER,GRANITE,ROOF,PLAIN,LIT,centre} from './outer/kit.js';
import {ring} from './outer/gaia.js';
import {side,ground,curtain,disc} from './boavista.js';
const WHITE=0xf1f1ec,STONE=0x9c9282,GLASS=0x26323b,TILE=0xb2583a,CONC=0xc9c7be;
const FRONT=[[2128.4,-370.3],[2123.3,-340]],BACK=[2150,-352];
const STATION=[[2128.4,-370.3],[2123.3,-340],[2127,-339.4],[2120.6,-303.9],[2132.7,-301.9],[2149.6,-403.3],[2137.2,-405.3],[2132,-369.7]];
/** Hide every map building that lies under a ring: the map often holds one house as several parts. */
export function clear(G,P,step=4){const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);for(let x=Math.min(...X)+1;x<Math.max(...X);x+=step)for(let z=Math.min(...Z)+1;z<Math.max(...Z);z+=step){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}if(c)G.hideAt(x,z)}}
/** Arched window or door with a stone surround and white bars; z is the wall it sits on. */
export function arched(k,L,u,y0,h,w,z,stone=STONE,glass=GLASS,bar=WHITE){const n=L?16:8;k.set(stone,GRANITE,.9).box(u,y0+h/2,z+.05,w+.26,h/2+.05,.1,'');disc(k,u,y0+h,z+.1,w+.26,n);k.set(glass,PLAIN,.15).box(u,y0+h/2,z+.12,w,h/2,.06,'');disc(k,u,y0+h,z+.14,w,n);if(L){k.set(bar,PLAIN,.6);k.box(u,y0+(h+w)/2,z+.2,.045,(h+w)/2,.03,'');for(let j=1;j<=3;j++)k.box(u,y0+h*j/3,z+.2,w,.04,.03,'');for(const e of[-1,1])k.box(u+e*(w-.05),y0+h/2,z+.2,.05,h/2,.03,'')}}
/** Straight headed window with a stone frame, a hood and maybe an iron balcony. */
export function hooded(k,L,u,y0,h,w,z,{stone=STONE,balcony=0,hood=1,glass=GLASS}={}){k.set(stone,GRANITE,.9).box(u,y0+h/2,z+.05,w+.22,h/2+.2,.1,'');if(hood)k.box(u,y0+h+.42,z+.16,w+.45,.13,.24,'');k.set(glass,PLAIN,.15).box(u,y0+h/2,z+.12,w,h/2,.06,'');if(L){k.set(WHITE,PLAIN,.6).box(u,y0+h/2,z+.2,.045,h/2,.03,'');for(let j=1;j<=3;j++)k.box(u,y0+h*j/4,z+.2,w,.035,.03,'')}
  if(balcony){k.set(stone,GRANITE,.9).box(u,y0-.12,z+.4,w+.4,.1,.42,'');k.set(0x1d211f,PLAIN,.5,.4).box(u,y0+.95,z+.78,w+.38,.03,.03,'');for(let i=0;i<=(L?9:3);i++)k.box(u-(w+.36)+2*(w+.36)*i/(L?9:3),y0+.45,z+.78,.018,.5,.018,'')}}
function station(G,M){const W=G.world,s=side(...FRONT,BACK),y=ground(W,STATION);clear(G,STATION,5);ring(G,STATION,y-1,y+12);
  M.add({name:'Estação de Campanhã',x:s.x,z:s.z,r:52,near:150,vis:1000,y:0,build(k,L){k.at(s.x,y,s.z,s.w);const l=s.l;
    const body=(u,hu,z0,z1,h)=>{k.set(WHITE,PLASTER,.9).box(u,h/2-.5,(z0+z1)/2,hu,h/2+.5,(z0-z1)/2);k.set(STONE,GRANITE,.9).box(u,.35,(z0+z1)/2,hu+.12,.75,(z0-z1)/2+.12,'');k.box(u,h+.05,(z0+z1)/2,hu+.55,.28,(z0-z1)/2+.55,'').box(u,h-.4,(z0+z1)/2,hu+.2,.22,(z0-z1)/2+.2,'')};
    body(0,l,0,-15.9,12);k.set(STONE,GRANITE,.9).box(0,6.1,-8,l+.35,.3,8.3,'');for(const e of[-1,1])k.box(e*(l-.4),6,.02,.42,6,.14,'');
    k.set(TILE,ROOF,.9).hip(0,12.3,-8,l,7.9,3,.4);
    k.set(STONE,GRANITE,.9).box(0,6.4,.1,6.7,6.4,.4,'');for(const u of[-6.2,-2.05,2.05,6.2])for(const h of[3.1,9])k.box(u,h,.55,.42,2.7,.16,'');k.box(0,6.1,.3,7,.34,.6,'').box(0,12.1,.3,7.1,.34,.8,'').box(0,13,.1,5.3,.75,.45,'').box(0,13.85,.15,5.6,.16,.65,'');
    for(const u of[-4.1,0,4.1]){arched(k,L,u,.5,3.3,.95,.5);arched(k,L,u,7.3,2,.68,.5)}
    for(const u of[-13,-8.9,8.9,13]){arched(k,L,u,.9,2.6,.85,0);arched(k,L,u,7.4,1.9,.7,0);k.set(STONE,GRANITE,.9).box(u,10.55,.25,1.25,.14,.3,'');if(L){k.set(WHITE,PLASTER,.8).box(u,7.3,.3,.75,.4,.08,'')}}
    // the clock
    k.set(STONE,GRANITE,.9).box(0,15,.1,1.9,1.3,.45,'').tube([0,16.2,-.35],[0,16.2,.6],1.9,1.9,L?24:12,true);for(const e of[-1,1]){k.box(e*2.5,14.7,.1,.7,.75,.4,'');k.ball(e*2.5,15.6,.1,.42,.5,.42,8)}k.ball(0,18.3,.1,.45,.55,.45,8);k.set(0x6f675a,GRANITE,.9);disc(k,0,16.1,.66,1.32,24);k.set(0xf7f7f0,LIT,.4);disc(k,0,16.1,.72,1.12,24);k.set(0x151515,PLAIN,.6).box(0,16.45,.79,.05,.4,.02,'').box(.25,16.1,.79,.28,.05,.02,'');
    for(const e of[-1,1]){const a=l,b=51.2,m=(a+40.4)/2,h=(40.4-a)/2;body(e*m,h+.1,-3.7,-15.9,6);k.set(TILE,ROOF,.9).hip(e*m,6.2,-9.8,h,6,2.4,.3);for(let i=0;i<8;i++)arched(k,L,e*(a+1.9+i*3.02),.8,2.7,.72,-3.7);
      body(e*45.8,5.4,-3.7,-15.9,11);k.set(TILE,ROOF,.9).hip(e*45.8,11.2,-9.8,5.4,6,2.2,.4);k.set(STONE,GRANITE,.9).box(e*45.8,6.1,-9.8,5.7,.25,6.4,'');for(const q of[-5.05,5.05])k.box(e*45.8+q,5.6,-3.7,.35,5.4,.12,'');for(const q of[-2.5,2.5]){arched(k,L,e*45.8+q,.8,2.7,.85,-3.7);hooded(k,L,e*45.8+q,7.2,2.1,.62,-3.7)}}
    k.at(s.x+Math.sin(s.w)*.55,y+12.62,s.z+Math.cos(s.w)*.55,s.w).set(0x2a2723,PLAIN,.7);k.text('CAMPANHÃ',.72,.1);
    // the short sides
    for(const[a,b]of[[STATION[3],STATION[4]],[STATION[5],STATION[6]]]){const t=side(a,b,[2135,-353]);k.at(t.x,y,t.z,t.w);for(const u of[-3.6,0,3.6]){arched(k,L,u,.8,2.7,.8,.02);hooded(k,L,u,7.2,2.1,.62,.02)}}k.at()}})}
const TOWER=[[2149.8,-430.1],[2137.3,-426.9],[2139.2,-419.3],[2151.8,-422.5]];
function clocktower(G,M){const W=G.world,y=ground(W,TOWER);G.hideAt(2144.5,-424.7);ring(G,TOWER,y-1,y+24);
  M.add({name:'Torre do Relógio',x:2144.5,z:-424.7,r:8,near:140,vis:1600,y:0,build(k,L){k.at().set(0xd2d0c7,PLASTER,.92).prism(TOWER,y+6.4,y+25);k.lid(TOWER,y+6.4,true);if(L){k.set(0xa9a79f,PLAIN,.95);for(let h=7.4;h<25;h+=1.9)k.band(TOWER,y+h,y+h+.03,.015)}const s=side(TOWER[1],TOWER[2],[2146,-425]),t=side(TOWER[2],TOWER[3],[2144,-427]);k.set(0xc6c4bb,PLASTER,.92).at(2144.5,y,-424.7,t.w).box(0,3,-1.2,5.7,3.6,2.2);for(const u of[-6,-3.2,.2,6])k.box(u,3,3.4,.42,3.6,.42);k.box(6,3,0,.42,3.6,3.8);k.at()}})}
const HALL=[[2197.9,-672.1],[2131.8,-683],[2119.6,-612.6],[2113.1,-613.7],[2105.4,-565],[2105.6,-561.4],[2086.2,-560.1],[2087.2,-530.3],[2083.9,-512.3],[2112.4,-507.4],[2103.5,-455.3],[2155,-446.9],[2152,-430.1],[2149.8,-430.1],[2151.8,-422.5],[2155.5,-426]];
const BLOCK=[[2089.2,-511.7],[2168.3,-498.7],[2171.4,-516.9],[2092.2,-529.9]];
function hall(G,M){const W=G.world,y=ground(W,[[2104,-455],[2084,-512],[2112,-507]]);clear(G,HALL,14);for(const p of[[2151.3,-439],[2143.4,-455.7],[2130.8,-514.1],[2127.7,-544.6],[2101.4,-531.2],[2116.1,-462.4],[2157.8,-627.7]])G.hideAt(...p);ring(G,HALL,y-2,y+7);const c=[2130,-514];
  M.add({name:'Interface de Campanhã',x:2130,z:-545,r:130,near:230,vis:1500,y:0,build(k,L){k.at().set(0x202b2f,PLAIN,.12,.35).walls(HALL,y-4,y+6);k.set(0x8d9391,PLAIN,.6).band(HALL,y+6,y+6.7,.5);k.set(0x9b9c98,PLAIN,.9).lid(HALL,y+6.6);
    k.set(0x6b7472,PLAIN,.5,.3);for(let i=0;i<HALL.length;i++){const s=side(HALL[i],HALL[(i+1)%HALL.length],[2140,-560]);if(s.l<4)continue;k.at(s.x,y,s.z,s.w);const n=Math.round(s.l/(L?1.6:5));for(let j=0;j<=n;j++)k.box(-s.l+2*s.l*j/n,2.8,.1,.05,3.2,.08,'');k.box(0,3.1,.1,s.l,.06,.08,'')}
    // canopy and doors towards the square
    const f=side([2103.5,-455.3],[2155,-446.9],[2130,-470]);k.at(f.x,y,f.z,f.w).set(0x59615f,PLAIN,.5,.3).box(0,5.2,2.2,f.l,.14,2.4,'');for(let u=-f.l;u<=f.l;u+=3.2)k.box(u,5.5,2.2,.08,.3,2.4,'');k.set(0xe9eceb,PLAIN,.5);for(const u of[-14,-2,10]){k.box(u,2.75,.25,2,.1,.12,'');for(const q of[-2,0,2])k.box(u+q,1.4,.25,.09,1.4,.12,'')}
    k.at().set(0x1f2f3c,PLAIN,.1,.4).prism(BLOCK,y+6.6,y+22.5);k.set(0x787c7b,PLAIN,.9).lid(BLOCK,y+22.52);for(let i=0;i<4;i++){const s=side(BLOCK[i],BLOCK[(i+1)%4],c);k.at(s.x,y,s.z,s.w);k.set(0xaeb4b5,PLAIN,.45,.3);for(let h=8;h<23;h+=L?.62:1.86)k.box(0,h,.55,s.l+.4,L?.07:.16,.28,'');k.set(0x5a6265,PLAIN,.5,.3);for(let u=-s.l;u<=s.l+.1;u+=s.l/(L?14:5))k.box(u,14.8,.3,.06,7.8,.1,'')}k.at()}})}
const ROOFS=[[[2149.5,-307.1],[2157.9,-305.7],[2192.4,-511.7],[2184,-513.1]],[[2166.6,-304.4],[2174.4,-303.1],[2208.6,-509.1],[2200.8,-510.4]],[[2152.6,-421.3],[2130,-285.6],[2137.7,-284.3],[2160.2,-420.1]],[[2208.4,-397.4],[2199.6,-398.9],[2185.2,-312.5],[2194.1,-311.1]],[[2223.4,-383.8],[2215,-385.2],[2200.7,-298.2],[2208.9,-296.8]]];
/** The platform roofs: one row of posts, arms and a thin lid. */
function platforms(G,M){const W=G.world,A=ROOFS.map(p=>{const c=centre(p);G.hideAt(...c);return{p,c,y:ground(W,p)}});
  M.add({name:'Cais de Campanhã',x:2178,z:-390,r:130,near:200,vis:900,y:0,build(k,L){for(const[i,o]of A.entries()){const e=o.p.map((a,j)=>[a,o.p[(j+1)%4]]).sort((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])-Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])),s=side(...e[0],o.c),d=side(...e[2],o.c).l,x=o.c[0],z=o.c[1];k.at(x,o.y,z,s.w);
      if(i!==2){k.set(CONC,PLASTER,.95).box(0,.1,0,s.l,.6,d-.3);k.set(0xe3c64a,PLAIN,.8);for(const q of[-1,1])k.box(0,.71,q*(d-1),s.l,.01,.08,'')}
      k.set(0xd9dbd8,PLAIN,.6).box(0,5.3,0,s.l,.13,d,'');k.set(0x3c4a48,PLAIN,.5,.4);const n=Math.round(s.l/(L?5:12));for(let j=0;j<=n;j++){const u=(-s.l+2)+2*(s.l-2)*j/n;k.box(u,2.7,0,.13,2.6,.13);if(L)k.box(u,4.95,0,.08,.2,d-.4,'')}}k.at()}})}
const WALK=[[2089.2,-511.5],[2085.8,-512],[2082.1,-490.2],[2086.6,-489.4],[2085.6,-484],[2092.4,-482.8],[2078.8,-401.6],[2083.2,-400.9],[2086,-413],[2100.7,-501.1],[2087.7,-503.2]];
function walkway(G,M){const W=G.world,y=ground(W,WALK);G.hideAt(2089,-460);G.hideAt(2090,-470);ring(G,WALK,y-1,y+4);
  M.add({name:'Passagem do metro',x:2089,z:-456,r:58,near:140,vis:500,y:0,build(k,L){const p=[[2092.4,-482.8],[2078.8,-401.6],[2083.2,-400.9],[2100.7,-501.1]];k.at().set(CONC,PLASTER,.95).walls(p,y-3,y+1.1);for(let i=0;i<4;i++){const s=side(p[i],p[(i+1)%4],[2089,-450]);k.at(s.x,y,s.z,s.w);k.set(0x35504a,PLAIN,.12,.3).box(0,2.3,-.1,s.l,1.3,.05,'');k.set(0x4b5553,PLAIN,.5,.3);const n=Math.round(s.l/(L?1.2:4));for(let j=0;j<=n;j++)k.box(-s.l+2*s.l*j/n,2.3,0,.045,1.3,.06,'')}k.at().set(0x8d9391,PLAIN,.6).lid(p,y+3.66).band(p,y+3.5,y+3.7,.25)}})}
/** Flat headed lamps on the slabs in front of the station. */
function lamps(G,M){const W=G.world,P=[];for(const z of[-318,-338,-378,-398,-418,-438]){const x=2136-(-405-z)*.17-20;P.push([x,W.heightAt(x,z),z]);W.addPost?.(x,z,.12)}
  M.add({name:'Candeeiros de Campanhã',x:2110,z:-378,r:62,near:110,vis:350,y:0,build(k,L){for(const[x,y,z]of P){k.at(x,y,z,-1.4).set(0x555b5d,PLAIN,.45,.5).lathe(0,0,[[.16,0],[.16,.1],[.07,.2],[.055,7.4]],L?10:5).box(.5,7.4,0,.55,.04,.05,'').lathe(1,0,[[.05,7.3],[.42,7.36],[.4,7.5],[.05,7.62]],L?16:8);k.set(0xfff0d0,LIT,.4).lathe(1,0,[[0,7.28],[.36,7.35]],L?16:8)}k.at()}})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[station,clocktower,hall,platforms,walkway,lamps]){try{f(G,M)}catch(e){console.error('campanha',f.name,e)}await 0}}
