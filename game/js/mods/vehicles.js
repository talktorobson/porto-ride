// The shapes of everything on wheels. Cars, vans, bus and scooter are meshes (assets/vehicles/models.json, made by pipeline/vehicles.py) with wheels, plates and lamps from here. The rider of the scooter is rider.json (pipeline/rider.py), the helmet is built here. Tram and metro are built from curves. Front looks to −z, right is +x, ground is y=0.
import * as THREE from 'three';
import {Kit,fin,curve,drawn,KIND} from './kit.js';
import {rng,loadPack} from '../lib.js';
import {drawPlates,COLS,PLW,PLH} from './plates.js';
const K={...KIND,lens:9,glass:11,round:12,amber:13,signtext:14},GLASS=fin(0x12181b,.05,.0),BLACK=fin(0x17181a,.6),RUB=fin(0x19191a,.9),DARK=fin(0x070708,.95),CHROME=fin(0xc9cccf,.22,.9),ALLOY=fin(0x86898d,.34,.85),SILVER=fin(0x84878b,.45,.55),STEEL=fin(0x2b2d30,.5,.5),CREAM=fin(0xdcd6c4,.35,.1),LENS=fin(0xe9eef0,.08,.25,0,.12),BULB=fin(0xfff3d8,.15,0,0,.75),RED=fin(0xb3100c,.22,0,K.brake),PLATE=fin(0xffffff,.5,0,K.plate),TEXT=fin(0xffffff,.6,0,K.text);
const OFF=16*PLH-224,AH=1024+OFF,PW=PLW/1024,PH=PLH/AH;export const CELL=[COLS,PW,PH];   // OFF: how far the plates push the rest down
// atlas: 64 number plates, boards for buses, trams and metro, then the insides of lamps
export const BOARDS=['FOZ','BOAVISTA','TRINDADE','CAMPANHÃ','MASSARELOS','INFANTE','MATOSINHOS','S. BENTO'];
const rect=(x,y,w,h)=>[(x+2)/1024,1-(y+OFF+h-2)/AH,(x+w-2)/1024,1-(y+OFF+2)/AH];
export const boardUV=i=>rect(i%4*256,232+Math.floor(i/4)*40,256,40);
const taxiUV=rect(0,312,256,40),numUV=i=>rect(256+i*128,312,128,40),HEAD=i=>rect(i%3*340,360+Math.floor(i/3)*200,340,200),TAILT=i=>rect(i%4*256,764,256,256);
const corners=u=>[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]];
export function atlas(){return drawn(1024,AH,(x,w,h)=>{x.fillStyle='#888';x.fillRect(0,0,w,h);drawPlates(x,rng(77));x.textAlign='center';x.textBaseline='middle';x.translate(0,OFF);
  BOARDS.forEach((t,i)=>{const X=i%4*256,Y=232+(i>>2)*40;x.fillStyle='#0c0d0c';x.fillRect(X,Y,256,40);x.fillStyle='#ffb52e';x.font='bold 27px sans-serif';x.fillText(t,X+128,Y+21)});
  x.fillStyle='#f6f3e6';x.fillRect(0,312,256,40);x.fillStyle='#14493a';x.font='bold 32px sans-serif';x.fillText('TÁXI',128,333);
  for(let i=0;i<4;i++){x.fillStyle='#efe3bd';x.fillRect(256+i*128,312,128,40);x.fillStyle='#5a2a14';x.font='bold 34px serif';x.fillText(['131','205','22','147'][i],320+i*128,334)}
  // reflector bowl: rings of chrome round a bulb
  const bowl=(X,Y,R,proj)=>{const g=x.createRadialGradient(X,Y-R*.1,R*.04,X,Y,R);for(const[t,c]of proj?[[0,'#a9bccb'],[.25,'#4b5a67'],[.55,'#12161a'],[.74,'#0c0e10'],[.8,'#9aa2a9'],[.9,'#454b51'],[1,'#22262a']]:[[0,'#fffbe8'],[.09,'#dcd9cc'],[.16,'#8a9196'],[.5,'#a4acb1'],[.8,'#c3cacd'],[.93,'#8d959a'],[1,'#50575c']])g.addColorStop(t,c);x.fillStyle=g;x.beginPath();x.arc(X,Y,R,0,7);x.fill();x.save();x.clip();if(proj){x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.ellipse(X-R*.2,Y-R*.24,R*.14,R*.07,-.6,0,7);x.fill()}else{for(let q=-R;q<R;q+=R*.13){x.fillStyle='rgba(20,26,32,.16)';x.fillRect(X+q,Y-R,R*.05,R*2)}x.fillStyle='rgba(30,38,46,.35)';x.fillRect(X-R,Y+R*.35,R*2,R*.7);x.fillStyle='rgba(240,246,250,.28)';x.fillRect(X-R,Y-R*.8,R*2,R*.35)}x.restore()};
  // head lamps, inner end on the left: 0 modern twin projectors, 1 plain bowls, 2 slim with light blade, 3 three bowls, 4 van, 5 round
  for(let i=0;i<6;i++){const X=i%3*340,Y=360+Math.floor(i/3)*200;x.save();x.beginPath();x.rect(X,Y,340,200);x.clip();const g=x.createLinearGradient(X,Y,X,Y+200),old=i===1||i===4||i===5;g.addColorStop(0,old?'#5d656c':'#15181b');g.addColorStop(.5,old?'#aeb6bb':'#30363c');g.addColorStop(1,old?'#6b7379':'#1a1d20');x.fillStyle=g;x.fillRect(X,Y,340,200);
    if(old)for(let q=0;q<340;q+=9){x.fillStyle=q%18?'rgba(255,255,255,.10)':'rgba(10,14,18,.10)';x.fillRect(X+q,Y,4,200)}
    if(i===0){bowl(X+112,Y+100,44,1);bowl(X+214,Y+96,38,1);x.strokeStyle='#e6ecf4';x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(X+22,Y+176);x.lineTo(X+250,Y+180);x.lineTo(X+318,Y+60);x.stroke()}
    if(i===1){bowl(X+120,Y+104,74);bowl(X+236,Y+104,52);x.fillStyle='#d9822a';x.fillRect(X+292,Y,48,200);x.fillStyle='rgba(255,220,160,.35)';for(let q=296;q<340;q+=9)x.fillRect(X+q,Y,3,200)}
    if(i===2){bowl(X+150,Y+120,40,1);bowl(X+232,Y+112,34,1);x.fillStyle='#eef4ff';for(let q=0;q<6;q++)x.fillRect(X+26+q*46,Y+162-q*3,36,13);x.fillStyle='#8d959c';x.fillRect(X,Y+22,340,8)}
    if(i===3){bowl(X+66,Y+104,60);bowl(X+176,Y+104,50,1);bowl(X+272,Y+104,40)}
    if(i===4){bowl(X+96,Y+124,68);bowl(X+214,Y+118,50);x.fillStyle='#d9822a';x.beginPath();x.arc(X+296,Y+60,34,0,7);x.fill();bowl(X+260,Y+40,26)}
    if(i===5){bowl(X+170,Y+100,168)}x.restore()}
  // tail lamps, middle of the car on the left: 0 modern with light bars, 1 plain stacked, 2 wide band, 3 van column
  for(let i=0;i<4;i++){const X=i*256,Y=764;x.save();x.beginPath();x.rect(X,Y,256,256);x.clip();const g=x.createLinearGradient(X,Y,X+60,Y+256);g.addColorStop(0,'#9c100c');g.addColorStop(.45,'#5d0605');g.addColorStop(1,'#8a0d0a');x.fillStyle=g;x.fillRect(X,Y,256,256);
    const box=(a,b,c,d,col,rib='rgba(255,255,255,.16)')=>{x.fillStyle=col;x.fillRect(X+a,Y+b,c,d);x.fillStyle=rib;for(let q=3;q<d;q+=9)x.fillRect(X+a,Y+b+q,c,2);x.strokeStyle='rgba(20,0,0,.6)';x.lineWidth=3;x.strokeRect(X+a,Y+b,c,d)};
    if(i===0){x.strokeStyle='#ff4a35';x.lineWidth=12;x.beginPath();x.moveTo(X+20,Y+70);x.lineTo(X+210,Y+60);x.lineTo(X+226,Y+190);x.lineTo(X+120,Y+196);x.stroke();box(18,120,92,54,'#e9e4dc');box(122,96,74,66,'#c21a12')}
    if(i===1){box(10,10,236,80,'#c0140e');box(10,96,236,56,'#e8e2d8');box(10,158,236,88,'#a90f0b');bowl(X+128,Y+50,30)}
    if(i===2){x.fillStyle='#ff4a35';x.fillRect(X,Y+96,256,34);x.fillStyle='#2a0404';x.fillRect(X,Y+134,256,8);box(70,160,90,60,'#e8e2d8');box(170,160,80,60,'#c0140e')}
    if(i===3){box(8,8,240,70,'#d9711c');box(8,84,240,86,'#c0140e');box(8,176,240,72,'#e8e2d8')}x.restore()}
})}
/** A wheel. sd: side the face looks to; type 2 steers; lod 0 near, 1 middle, 2 far. Styles: 0 five twin spokes, 1 ten spokes, 2 plastic cover, 3 black steel, 4 cream steel with a chrome cap */
export function wheel(k,x,y,z,r,w,sd,type,lod,rim=ALLOY,style=0){
  k.tag([y,z,x,type]);const n=[24,12,8][lod],ring=(R,X,m=n,t=0)=>Array.from({length:m},(_,i)=>{const a=i/m*6.2832+t;return[x+sd*X,y+Math.cos(a)*R,z+Math.sin(a)*R]}),h=w/2,rr=r*(style>2?.6:.68),p=(a,R,X)=>[x+sd*X,y+Math.cos(a)*R,z+Math.sin(a)*R],TR=6.2832;
  if(lod===2){k.skin([ring(r,-h),ring(r,h*.9),ring(rr,h)],RUB,{caps:0});k.skin([ring(rr,h*.98),ring(.02,h*.6)],style===3?STEEL:SILVER,{caps:0});return k.tag(null)}
  k.skin((lod?[[r*.9,-h],[r,-h*.7],[r,h*.7],[r*.93,h],[rr,h*.96]]:[[r*.62,-h*.96],[r*.82,-h*1.02],[r*.955,-h*.95],[r*.993,-h*.76],[r,-h*.5],[r,h*.5],[r*.993,h*.76],[r*.955,h*.95],[r*.86,h*1.03],[r*.75,h*1.0],[rr*1.02,h*.9]]).map(q=>ring(...q)),RUB,{caps:0});
  if(style>=2){ // pressed dish
    const M=style===2?fin(0xa7abaf,.36,.45):style===3?STEEL:CREAM,N=lod?12:style===2?36:24,G=lod?[[1.0,.9],[.9,.74],[.45,.62],[.02,.72]]:[[1.02,.9],[.97,.94],[.9,.74],[.76,.7],[.52,.86],[.34,.9],[.3,.62],[.02,.66]];
    k.skin(G.map(([a,b])=>ring(rr*a,h*b,N)),(i,j)=>{const s=lod?1:3;return i===s&&style<4&&(style===2?j%4===1:lod?j%3===0:j%3===0)?DARK:M},{caps:0});if(style===4)k.skin((lod?[[.5,.7],[.3,.95],[.02,1.0]]:[[.52,.84],[.47,1.0],[.34,1.1],[.16,1.16],[.01,1.17]]).map(([a,b])=>ring(rr*a,h*b)),CHROME,{caps:0});return k.tag(null)}
  const S=style?10:5;
  if(lod){k.skin([ring(rr,h*.94),ring(rr*.9,h*.86)],rim,{caps:0});k.skin([ring(rr*.9,h*.3),ring(.02,h*.3)],DARK,{caps:0});for(let i=0;i<S;i++){const a=i/S*TR,b=style?.1:.2;k.quad(p(a-b*1.5,rr*.2,h*.7),p(a+b*1.5,rr*.2,h*.7),p(a+b,rr*.93,h*.84),p(a-b,rr*.93,h*.84),rim)}return k.tag(null)}
  k.skin([ring(rr*1.02,h*.9),ring(rr*.985,h*.955),ring(rr*.93,h*.86),ring(rr*.9,h*.5),ring(rr*.88,-h*.3)],i=>i<2?rim:SILVER,{caps:0});k.skin([ring(rr*.88,-h*.1),ring(.01,-h*.1)],DARK,{caps:0});
  k.skin([ring(rr*.66,h*.05),ring(rr*.66,h*.14),ring(rr*.2,h*.14)],fin(0x6d6f72,.35,.8),{caps:0});k.skin([ring(rr*.26,h*.1,12),ring(rr*.255,h*.7,12),ring(rr*.2,h*.78,12),ring(rr*.13,h*.74,12),ring(.004,h*.75,12)],rim,{caps:0});
  const spoke=(a,b0,b1,t)=>{const q=[[.2,.68,b0*.8],[.6,.74,(b0+b1)*.33],[.94,.86,b1*.68]].map(([R,X,b])=>[p(a-b/R*.2+t*(1-R),rr*R,h*X),p(a+b/R*.2+t*(1-R),rr*R,h*X),p(a+b/R*.2+t*(1-R),rr*R,h*(X-.42)),p(a-b/R*.2+t*(1-R),rr*R,h*(X-.42))]);for(let i=0;i<2;i++)for(const[u,v]of[[0,1],[1,2],[3,0]])k.quad(q[i][u],q[i][v],q[i+1][v],q[i+1][u],rim)};
  for(let i=0;i<S;i++){const a=i/S*TR;if(style)spoke(a,.3,.42,0);else for(const q of[-1,1])spoke(a+q*.17,.36,.42,-q*.13)}
  k.tag(null)}
/** Look of each car: head and tail lamp picture, wheel style, colour of the wheel, taxi */
const DRESS={leon:[0,0,0],c3:[1,1,2],mini:[5,1,1,fin(0x3c3e42,.35,.7)],a2:[3,1,0,SILVER],bmw:[0,0,0],prius:[2,0,1,SILVER,1],etron:[2,2,0,fin(0x55585c,.3,.8)],t2:[5,3,4,ALLOY,16],cargo:[4,3,3],van:[4,3,2],bus:[4,1,3,STEEL,15],scooter:[5,1,1,SILVER]};
/** Where the driver sits: right, up, metres behind the front wheels */
const SEAT={leon:[-.36,.42,1.5],c3:[-.34,.5,1.35],mini:[-.33,.38,1.4],a2:[-.34,.5,1.35],bmw:[-.36,.54,1.5],prius:[-.36,.44,1.45],etron:[-.38,.56,1.55],t2:[-.45,.95,.2],cargo:[-.5,1.2,.75],van:[-.42,.70,1.05],bus:[-.6,1.05,.1]};
const PARTS={P:3,N:3,U:2,A:1,K:1};
function unpack(m,c,L){ // differences back to numbers
  const o={},n=m[`${c}.${L}K`].length;for(const k in PARTS){const s=PARTS[k],a=m[`${c}.${L}${k}`],b=k==='P'?new Int16Array(n*s):k==='N'?new Int8Array(n*s):new Uint8Array(n*s);if(k==='K')b.set(a);else for(let q=0;q<s;q++){let v=0;for(let i=0;i<n;i++){v+=a[q*n+i];b[i*s+q]=v;v=b[i*s+q]}}o[k]=b}
  const d=m[`${c}.${L}I`],I=new Uint16Array(d.length);let v=0;for(let i=0;i<d.length;i++)I[i]=v=v+d[i]&65535;o.I=I;o.n=n;return o}
/** One geometry out of a packed mesh and the parts built here (a finished Kit geometry), in the layout of the vehicle material. */
function weave(o,H,dress,kit,squash,far){const base=o?o.n:0,kn=kit?kit.attributes.position.count:0,n=base+kn,pos=new Float32Array(n*3),nor=new Int8Array(n*3),aC=new Uint8Array(n*4),aM=new Uint8Array(n*4),uv=new Float32Array(n*2),aW=new Float32Array(n*4),s=H.s/32767,[sx,sy,sz]=squash||[1,1,1];
  const hd=HEAD(dress[0]),tl=TAILT(dress[1]),rd=HEAD(5),pl=[.7/1024,1-PH+.7/AH,PW-.7/1024,1-.7/AH],top=H.h*sy*.865,q=new THREE.Vector3;
  for(let i=0;i<base;i++){const y=o.P[i*3+1]*s*sy;pos[i*3]=o.P[i*3]*s*sx;pos[i*3+1]=y;pos[i*3+2]=o.P[i*3+2]*s*sz;q.set(o.N[i*3]/sx,o.N[i*3+1]/sy,o.N[i*3+2]/sz).normalize();nor[i*3]=q.x*127;nor[i*3+1]=q.y*127;nor[i*3+2]=q.z*127;const f=H.fin[o.K[i]];let k=f[0];if(k===1&&dress[4]===1&&y>top)k=5;if(k===1&&dress[4]>2)k=dress[4];
    aC.set([f[1],f[2],f[3],k],i*4);aM.set([f[4]*255,f[5]*255,k===9||k===12?20:0,Math.max(1,o.A[i])],i*4);const t=k===9?hd:k===2?tl:k===12?rd:k===4?pl:null;if(t){const u=o.U[i*2]/255,v=o.U[i*2+1]/255;uv[i*2]=t[0]+(t[2]-t[0])*u;uv[i*2+1]=t[1]+(t[3]-t[1])*v}}
  if(kit){const a=kit.attributes;pos.set(a.position.array,base*3);nor.set(a.normal.array,base*3);aC.set(a.aC.array,base*4);aM.set(a.aM.array,base*4);uv.set(a.uv.array,base*2);aW.set(a.aW.array,base*4);for(let i=base;i<n;i++)if(!aM[i*4+3])aM[i*4+3]=255}
  const ki=kit?kit.index.array:[],bi=o?o.I:[],I=n>65535?new Uint32Array(bi.length+ki.length):new Uint16Array(bi.length+ki.length);I.set(bi);for(let i=0;i<ki.length;i++)I[bi.length+i]=ki[i]+base;
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3,true));g.setAttribute('aC',new THREE.BufferAttribute(aC,4));g.setAttribute('aM',new THREE.BufferAttribute(aM,4));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('aW',new THREE.BufferAttribute(aW,4));g.setIndex(new THREE.BufferAttribute(I,1));g.userData.keep=true;return g}
/** All cars: {name:{near,glass,mid,far,half,wb,r}} */
export async function models(url,pause=()=>0){const[m,body]=await Promise.all([loadPack(url),loadPack(new URL('rider.json',url).href)]),out={};
  const SRC={leon:'leon',c3:'c3',mini:'mini',a2:'a2',bmw:'bmw',prius:'prius',etron:'etron',t2:'t2',cargo:'sprinter',van:'sprinter',bus:'rosa',scooter:'vespa'};
  for(const n in SRC){const c=SRC[n],H=m.cars[c],dr=DRESS[n],sq=n==='van'?[.93,.8,.83]:null,[sx,sy,sz]=sq||[1,1,1],G={};
    const W=H.w.map(([x,y,z,r,w])=>[x*sx,r*(n==='van'?.86:1),z*sz,r*(n==='van'?.86:1),w]),two=n==='scooter';
    for(const[L,lod]of[['a',0],['b',1],['c',2]]){const k=new Kit;if(!two||1)for(const[x,y,z,r,w]of W){const t=z<0?2:1,hw=two?.055:Math.min(.12,w*.42);if(two){wheel(k,.003,y,z,r,.105,1,t,lod,dr[3],1);if(!lod)wheel(k,-.003,y,z,r,.105,-1,t,1,dr[3],1)}else{const s=Math.sign(x);wheel(k,s*(Math.abs(x)+w/2-hw*1.06),y,z,r,hw*2,s,t,lod,dr[3]||ALLOY,dr[2])}}
      if(dr[4]===1){const y=H.h*sy,z=H.ends[0]*.0-.28,Sg=fin(0xf5f0d8,.4,0,K.sign,.12);k.box(0,y+.045,z,.23,.075,.055,Sg,{top:.94,topz:.6});if(lod<2)for(const e of[-1,1])k.quad(...[[-.2,-.05],[.2,-.05],[.19,.06],[-.19,.06]].map(([a,b])=>[a*e,y+.045+b,z+e*(.052-b*.2)]),fin(0xffffff,.5,0,K.signtext,.08),corners(taxiUV))}
      if(n==='bus'&&lod<2)k.quad(...[[.56,2.4],[-.56,2.4],[-.56,2.6],[.56,2.6]].map(([a,b])=>[a,b,H.ends[0]+.24+(b-1.75)*.552]),fin(0xffffff,.5,0,K.text,.3),corners(boardUV(1)));if(n==='bus'&&lod<2)k.quad(...[[-.6,2.36],[.6,2.36],[.6,2.64],[-.6,2.64]].map(([a,b])=>[a,b,H.ends[0]+.25+(b-1.75)*.552]),BLACK);
      // someone at the wheel, there only while the car is driven
      if(!two&&lod<2){const a=k.M.length,zf=Math.min(...W.map(w=>w[2])),seat=SEAT[n];sitter(k,seat[0],seat[1],zf+seat[2],0,n.length+n.charCodeAt(1),lod,3);const own=new Map;for(let i=a;i<k.M.length;i++){let q=own.get(k.M[i]);if(!q)own.set(k.M[i],q={...k.M[i],k:19});k.M[i]=q}}
      if(two){helmet(k,body.head,lod);if(lod<2)for(const[a,b,za,zb,u]of[[.345,.4125,.935,.905,0],[.2775,.345,.965,.935,PW/2]])k.quad([-.085,a,za],[.085,a,za],[.085,b,zb],[-.085,b,zb],PLATE,corners([u,1-PH,u+PW/2,1]))}
      if(n==='bmw'&&lod<2)k.quad([.25,.36,-2.245],[-.25,.36,-2.245],[-.25,.47,-2.245],[.25,.47,-2.245],PLATE,corners([0,1-PH,PW,1]));   // its mesh has a plate at the back only
      G[L]=weave(unpack(m,c,L),H,dr,two?seated(k.done(50),body,L):k.done(),sq,lod===2)}
    if(two){const k=new Kit;visor(k,body.head);G.g=weave(null,H,dr,k.done(60))}
    if(m[c+'.gK'])G.g=weave(unpack(m,c,'g'),H,dr,null,sq);
    const z=W.map(w=>w[2]);out[n]={near:G.a,glass:G.g,mid:G.b,far:G.c,half:[H.half[0]*sx,H.half[1]*sz],wb:Math.max(...z)-Math.min(...z),r:W[0][3]};await pause()}
  return out}
/** The rider of the scooter (assets/vehicles/rider.json, made by pipeline/rider.py) joined to the parts built here. */
function seated(g,B,L){const a=g.attributes,n=a.position.count,P=B[L+'P'],N=B[L+'N'],C=B[L+'C'],O=B[L+'O'],I=B[L+'I'],c=O.length,put=(name,T,s,f,norm=false)=>{const b=new T((n+c)*s);b.set(a[name].array);f(b,n*s);g.setAttribute(name,new THREE.BufferAttribute(b,s,norm))};
  put('position',Float32Array,3,(b,o)=>{for(let i=0;i<c*3;i++)b[o+i]=P[i]/16000});put('normal',Int8Array,3,(b,o)=>b.set(N,o),true);put('aC',Uint8Array,4,(b,o)=>b.set(C,o));put('aM',Uint8Array,4,(b,o)=>{for(let i=0;i<c;i++){b[o+i*4]=205;b[o+i*4+3]=O[i]}});put('uv',Float32Array,2,()=>0);put('aW',Float32Array,4,()=>0);
  const k=g.index.array,x=new Uint32Array(k.length+I.length);x.set(k);for(let i=0;i<I.length;i++)x[k.length+i]=I[i]+n;g.setIndex(new THREE.BufferAttribute(x,1));return g}
/** The shell of an open face helmet, about the joint of the head: a is the way round (0 front), y the height, o metres further out. */
const SH={y:.108,top:.142},shell=(h,a,y,o=0)=>{const d=(y-SH.y)/SH.top,w=d>0?Math.sqrt(Math.max(0,1-d*d))**.94:1-.17*d*d,c=Math.cos(a);return[h[0]+Math.sin(a)*(.124*w+o),h[1]+y+(d>0?o*d:0),h[2]-.006-c*((c>0?.140:.150)*w+o)]};
/** Lower edge of the shell: over the brow, down in front of the ears to the jaw, a little higher at the neck. */
const brim=a=>{const t=Math.min(1,Math.max(0,(Math.abs(a)-.93)/.30)),s=t*t*(3-2*t);return .150-.004*Math.cos(a*3)-s*.166+Math.max(0,Math.abs(a)-1.9)*.022};
/** An open face helmet like most people on a scooter in Porto wear: painted shell, rubber edge, lining, strap, press studs and the hinges of the visor. The paint (kind 20) depends on the picture number. */
function helmet(k,h,lod){const paint=fin(0xffffff,.16,0,20),lin=fin(0x1b1b1d,.95),N=[22,11,6][lod],M=[13,7,4][lod],A=[];
  // more corners where the edge drops
  for(const s of[1,-1]){const l=[];for(let i=0;i<=N;i++){const t=i/N;l.push(s*(t<.25?t/.25*.88:t<.6?.88+(t-.25)/.35*.42:1.30+(t-.6)/.4*1.8416))}A.push(s>0?l:l.reverse())}const az=[...A[0].slice(0,-1),...A[1].slice(0,-1)];
  k.skin(Array.from({length:M+1},(_,i)=>az.map(a=>{const e=Math.acos(Math.max(-1,Math.min(1,(brim(a)-SH.y)/SH.top)));return shell(h,a,SH.y+SH.top*Math.cos(e*Math.max(.02,i/M)))})),paint,{caps:1});
  k.skin([[0,0],[-.026,.003],[-.044,.016],[-.050,.05]].map(([o,u])=>az.map(a=>shell(h,a,brim(a)+u,o))),lin,{caps:0});if(lod===2)return;
  const R=lod?4:7,P=az.map(a=>shell(h,a,brim(a))),n=P.length;k.skin(Array.from({length:R+1},(_,j)=>{const t=j/R*6.2832;return P.map((p,i)=>{const a=az[i],q=P[(i+1)%n],b=P[(i+n-1)%n],up=Math.min(1,Math.abs(q[1]-b[1])/(Math.hypot(q[0]-b[0],q[1]-b[1],q[2]-b[2])||1)),c=Math.cos(t)*.0062,s=Math.sin(t)*.0055;return[p[0]+Math.sin(a)*c,p[1]+s*Math.sqrt(1-up*up),p[2]-Math.cos(a)*c-s*up*Math.sign(Math.cos(a)||1)]})}),RUB,{caps:0});
  for(const s of[-1,1]){k.tube([[h[0]+s*.093,h[1]+.0,h[2]-.028],[h[0]+s*.066,h[1]-.030,h[2]-.055],[h[0],h[1]-.046,h[2]-.072]],.0065,lod?4:6,lin);
    const p=shell(h,s*1.36,.112,-.004),q=shell(h,s*1.36,.112,.012);k.tube([p,q],[.021,.018],lod?8:16,STEEL);if(!lod)k.tube([q,shell(h,s*1.36,.112,.0145)],[.010,.007],10,SILVER)}
  if(!lod)for(const a of[-.42,0,.42])k.tube([shell(h,a,.168,-.002),shell(h,a,.168,.004)],[.0065,.0045],10,SILVER)}
/** Its clear visor, drawn with the window panes. */
function visor(k,h){const pane=fin(0x12171a,.04,0,11,.2),edge=fin(0x0b0d0e,.1,0,11,.6),N=26,at=(a,t,o=0)=>{const q=Math.abs(a)/1.40,m=1-Math.max(0,(q-.62)/.38)**2.2*.80,y=.100+(t>0?.064:.088)*m*t;return shell(h,a,y,.0135+(t<0?.010*m*-t:0)+o)},X=Array.from({length:N+1},(_,i)=>(i/N*2-1)*1.40),T=[1,.94,.5,0,-.5,-.94,-1];
  k.skin(T.map(t=>X.map(a=>at(a,t))),i=>i===0||i===5?edge:pane,{closed:false})}
/** What polished things mirror besides the sky: the road, and house fronts with windows, brighter on the side the sun shines on. Needs a view space ray. Returns colour and how much it hides the sky. */
export const STREET=`
vec4 street(vec3 Rv){vec3 R=normalize((vec4(Rv,0.)*viewMatrix).xyz);float a=atan(R.x,R.z),k=floor(a*3.8),h=fract(sin(k*12.9)*437.5),e=R.y/max(.2,length(R.xz));
float fw=fwidth(R.y)+fwidth(R.x)+fwidth(R.z),roof=.34+.34*h,house=1.-smoothstep(roof-.03-fw,roof+.03+fw,e),lit=1.;
#if NUM_DIR_LIGHTS>0
lit=mix(.4,1.5,smoothstep(.35,-.6,dot(Rv,directionalLights[0].direction)));
#endif
vec2 w=fract(vec2(a*15.2,e*8.5));float win=smoothstep(.22,.3,w.x)*smoothstep(.8,.72,w.x)*smoothstep(.25,.33,w.y)*smoothstep(.9,.82,w.y);
vec3 c=mix(vec3(.36,.33,.28),vec3(.52,.40,.30),fract(h*7.))*(.6+.55*fract(h*13.))*lit;c=mix(c,vec3(.10,.12,.14),win*.32*(1.-smoothstep(.015,.07,fw)));
c=mix(c,vec3(.15,.14,.125)*(.75+.25*lit),smoothstep(.02+fw,-.05-fw,e));return vec4(c,max(house,smoothstep(.02,-.05,e)));}`;
/** The one material of all vehicles, instanced. Per instance: iC paint, iA (turn of the wheels, steering, plate number or 1000 more for a taxi, brake light). */
export function vehicleMaterial(map,glass=false){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,transparent:glass,depthWrite:!glass}),uni=m.userData.uni={atlas:{value:map},cell:{value:new THREE.Vector3(...CELL)}};if(glass)m.premultipliedAlpha=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC;attribute vec4 aM;attribute vec4 aW;attribute vec3 iC;attribute vec4 iA,iD0,iD1;uniform vec3 cell;varying vec3 kC;varying vec4 kM;varying vec2 kU;varying vec4 kP;flat varying float kK;flat varying vec4 kF;varying float kD;
// a dent: the skin moves in, and leans towards the middle of it. Shapes without dents read a depth of 1, which means none
void dent(vec4 D,inout vec3 p,inout vec3 q){float w=abs(D.w);if(w<.001||w>.9)return;float r=.20+w*1.5;vec3 e=p-D.xyz,dir=D.w>0.?vec3(-sign(D.x),0.,0.):vec3(0.,0.,-sign(D.z));float in1=clamp(dot(e,dir),0.,.5);e-=dir*dot(e,dir)*.75;e.y*=.85;float h=exp(-dot(e,e)/(r*r)),c=1.+.22*sin(p.y*31.+p.z*17.+p.x*13.);p+=dir*(w*h*c+smoothstep(.02,.10,in1)*h*w*.45);q=normalize(q+dot(dir,q)*2.*e/(r*r)*w*h*1.4);kD=max(kD,smoothstep(.05,.75,h)*min(1.,.3+w*5.));}`)
    .replace('#include <beginnormal_vertex>',`vec3 p=position,q=normal;float kind=aC.w;kK=kind;kM=aM/255.;kU=uv;kP=vec4(position,fract(iA.z*.137)*(kind<8.||kind>14.5?1.:0.));kC=aC.rgb*aC.rgb/65025.;float taxi=step(999.,iA.z),pic=iA.z-taxi*1000.,lum=dot(iC,vec3(.3,.6,.1));
if(kind==1.||kind==16.||kind==5.&&taxi<.5){kC*=iC*iC;kM.y=.34*(1.-smoothstep(.55,.8,lum))*smoothstep(.02,.1,lum);}else if(kind==5.)kC=vec3(.015,.21,.15);else if(kind==2.)kM.z=.05+min(iA.w,mod(iA.w,2.))*.8+step(1.9,iA.w)*.07;else if(kind==9.||kind==12.)kM.z+=step(1.9,iA.w)*.45;
if(iA.w>5.&&(kind==2.||kind==9.||kind==12.)){kC=vec3(1.,.36,.02);kM.z=1.1;}   // hazard lights
if(kind==20.){int h=int(mod(pic,8.));kC=h<2?vec3(.78,.75,.68):h==2?vec3(.012,.012,.014):h==3?vec3(.30,.012,.012):h==4?vec3(.016,.05,.14):h==5?vec3(.36,.37,.38):h==6?vec3(.045,.05,.055):vec3(.11,.24,.21);if(h==2||h==6)kM.x=.42;}   // helmets
else if(kind==21.){float j=mod(floor(pic/8.),4.);kC*=j<1.?vec3(1.):j<2.?vec3(1.1,1.9,4.2):j<3.?vec3(5.2,3.1,1.9):vec3(3.2,3.5,2.3);}   // jackets
if(kind==4.)kU+=vec2(mod(pic,cell.x)*cell.y,-floor(pic/cell.x)*cell.z);else if((kind==6.||kind==14.)&&taxi<.5||kind==19.&&iA.w<1.9)p=vec3(0.,.4,0.);
if(aW.w>.5){float a=iA.x,c=cos(a),s=sin(a);vec2 r=p.yz-aW.xy;p.yz=aW.xy+vec2(r.x*c-r.y*s,r.x*s+r.y*c);q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);if(aW.w>1.5){a=iA.y;c=cos(a);s=sin(a);r=p.xz-vec2(aW.z,aW.y);p.xz=vec2(aW.z,aW.y)+vec2(r.x*c+r.y*s,-r.x*s+r.y*c);q.xz=vec2(q.x*c+q.z*s,-q.x*s+q.z*c);}}
kD=0.;kF=abs(iD1.w)<.9&&abs(iD1.w)>abs(iD0.w)?iD1:iD0;if(aW.w<.5){vec3 at=p;dent(iD0,p,q);dent(iD1,p,q);if(kind==4.)p.z+=sign(p.z)*.05*min(1.,kD*2.);}   // the plate stays on top of the folds
vec3 objectNormal=q;`).replace('#include <begin_vertex>','vec3 transformed=p;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
flat varying vec4 kF;varying float kD;
float shards(vec2 p){vec2 b=floor(p),f=fract(p);float a=9.,c=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=fract(sin(vec2(dot(b+g,vec2(127.1,311.7)),dot(b+g,vec2(269.5,183.3))))*43758.5);float d=length(g+o-f);if(d<a){c=a;a=d;}else c=min(c,d);}return 1.-smoothstep(.0,.05,c-a);}
varying vec3 kC;varying vec4 kM;varying vec2 kU;varying vec4 kP;flat varying float kK;uniform sampler2D atlas;vec3 glow;float soil,coat,grain;
float speck(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cloudy(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+STREET).replace('#include <map_fragment>',`vec3 kc=kC;float ao=kM.w;coat=0.;grain=.5;if(kK==1.||kK==5.||kK==16.||kK==15.)coat=1.;if(kK==17.){vec3 g=kP.xyz*vec3(38.,38.,38.);g*=abs(kP.w)<.0?vec3(1.):vec3(1.,.12,.12);grain=cloudy(g+cloudy(g*.35)*3.);grain=mix(grain,speck(floor(kP.xyz*vec3(190.,60.,22.))),.18);kc*=.55+.95*grain;coat=.6;}if(kK==18.)coat=.55;if(kK==20.){coat=1.-smoothstep(.2,.4,kM.x);if(!gl_FrontFacing){kc=vec3(.01);coat=0.;}}if(kK==3.||kK==4.||kK==2.||kK==9.||kK==12.||kK==14.)kc*=texture2D(atlas,kU).rgb;
soil=0.;${glass?'':`if(kK==16.&&kP.y>1.26)kc=vec3(.72,.7,.62);if(kK==15.)kc=kP.y<.98?vec3(.02,.1,.3):kP.y<1.03?vec3(.75,.5,.08):vec3(.74,.74,.71);
if(kK<2.||kK==5.||kK==15.||kK==16.||kK==18.){soil=smoothstep(.72,.1,kP.y)*(.35+.65*cloudy(kP.xyz*vec3(5.,9.,5.)+kP.w*40.))*(.3+.9*kP.w);kc=mix(kc,vec3(.13,.105,.08),soil*.62);}
kc*=.45+.55*smoothstep(.05,.55,ao);`}
float torn=0.,crack=0.;${glass?'':`{float w=abs(kF.w);   // dark panels behind the skin have too few corners to bend: leave them out inside a deep dent
if(w>.05&&w<.9&&kP.y<1.0&&!(kK==1.||kK==5.||kK==16.||kK==18.)&&max(kc.r,max(kc.g,kc.b))<.09){vec3 e=(kP.xyz-kF.xyz)*(kF.w>0.?vec3(.25,.85,1.):vec3(1.,.85,.25));float R=.26+w*1.7;if(dot(e,e)<R*R)discard;}}`}if(kD>.02){${glass?'crack=max(shards(vec2(kP.x+kP.z,kP.y)*9.),shards(vec2(kP.x+kP.z,kP.y)*24.)*.7*smoothstep(.35,.7,kD))*smoothstep(.1,.35,kD);crack=max(crack,smoothstep(.6,1.,kD)*.3);kc=mix(kc,vec3(.75,.8,.8),crack);':'if(kK<2.||kK==5.||kK==16.||kK==18.){float l=cloudy(kP.xyz*vec3(6.,85.,6.)+3.)*.7+cloudy(kP.xyz*24.)*.3;torn=smoothstep(.74-.24*kD,.79-.24*kD,l)*smoothstep(.12,.55,kD);kc=mix(kc,mix(vec3(.11),vec3(.42,.42,.43),cloudy(kP.xyz*vec3(9.,60.,9.))),torn*.85);coat*=1.-torn;}else if(kK==9.||kK==12.||kK==2.)kc*=1.-.85*smoothstep(.3,.5,kD);'}}
diffuseColor.rgb=kc;glow=kc*kM.z*3.*(1.-smoothstep(.3,.5,kD));${glass?'glow=vec3(0.);':''}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.05,kM.x)+soil*.5+torn*.3;coat*=1.-min(1.,soil*1.5);').replace('#include <metalnessmap_fragment>','float metalnessFactor=kM.y*(1.-soil*.8);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glow;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(kD>.04)normal=normalize(normal+(vec3(cloudy(kP.xyz*11.),cloudy(kP.xyz*11.+5.),cloudy(kP.xyz*11.+9.))-.5)*kD*.8);').replace('#include <aomap_fragment>',`float sh=mix(.12,1.,ao);reflectedLight.indirectDiffuse*=sh;reflectedLight.indirectSpecular*=smoothstep(.1,.75,ao);
{vec3 V=normalize(vViewPosition);float nv=saturate(dot(normal,V));vec4 st=street(reflect(-V,normal));float gl=1.-smoothstep(.15,.6,roughnessFactor);
if(gl>0.)reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,st.rgb*(material.specularColorBlended+(1.-material.specularColorBlended)*pow(1.-nv,5.)*.8)*smoothstep(.1,.75,ao),st.a*gl);
if(coat>0.){float F=(.045+.955*pow(1.-nv,5.))*coat*smoothstep(.1,.6,ao);vec3 e=mix(getIBLRadiance(V,normal,.05),st.rgb,st.a);reflectedLight.indirectSpecular+=e*F;reflectedLight.indirectDiffuse*=1.-F;reflectedLight.directDiffuse*=1.-F;
#if NUM_DIR_LIGHTS>0
vec3 L=directionalLights[0].direction,H=normalize(L+V);float nh=saturate(dot(normal,H)),a2=.0016,d=nh*nh*(a2-1.)+1.;float vis=saturate(reflectedLight.directDiffuse.g*3.1416/max(.002,material.diffuseContribution.g*directionalLights[0].color.g*max(.05,dot(normal,L))));
reflectedLight.directSpecular+=directionalLights[0].color*min(40.,a2/(3.1416*d*d))*.25*F*vis*step(0.,dot(normal,L));
#endif
}}`);
    if(glass)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float rim=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);gl_FragColor=vec4(outgoingLight,min(1.,(kM.z>.0?kM.z:.5)+rim*.5+crack*.6));`).replace('#include <premultiplied_alpha_fragment>','')};
  m.customProgramCacheKey=()=>'vehicle'+glass;return m}
/** Soft dark patch under a vehicle: works without real shadows. Placed like the vehicle, with iA = half width, half length, strength. */
export function contact(){const g=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:`attribute vec4 iA;varying vec2 vP;flat varying vec4 vA;void main(){vA=iA;vP=position.xz*(iA.xy+.4);vec4 w=modelMatrix*instanceMatrix*vec4(vP.x,.025,vP.y,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 vP;flat varying vec4 vA;void main(){vec2 h=vA.xy-.06,q=abs(vP)-h+.3;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.3,a=1.-smoothstep(-.4,.26,d);gl_FragColor=vec4(.012,.012,.016,a*a*vA.z);
#include <colorspace_fragment>
}`});return{geometry:g,material:m}}
/** Kit shapes carry no baked shade: dark near the road, open above, dim in a cabin (half width, half length, floor, ceiling). */
function lit(g,cab){const m=g.attributes.aM,p=g.attributes.position;for(let i=0;i<m.count;i++){const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i));let a=Math.min(255,90+Math.max(0,y-.1)*260);if(cab&&x<cab[0]&&z<cab[1]&&y>cab[2]&&y<cab[3])a=110+70*Math.min(1,x/cab[0]);m.array[i*4+3]=a}return g}
const HAIR=[0x1d140e,0x3a2618,0x8f8a84,0x5a3b22,0x120e0c],SKIN=[0xc89470,0xa87350,0xd8ab8a,0x7a4c33],COAT=[0x384a63,0x7a3b32,0xc9bfa8,0x40523f,0x22252c,0xa8763c,0x8892a0];
/** Someone sitting: x, height of the seat, z, facing (yaw 0 looks to −z). stand: on straight legs, y is then the height of the hips, 0.86 above the floor. */
export function sitter(k,x,y,z,yaw,q,lod=0,stand=0){const c=Math.cos(yaw),s=Math.sin(yaw),T=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c],n=lod?6:10,coat=fin(COAT[q%7],.92),leg=fin([0x2b3040,0x1c1c20,0x4a4336][q%3],.92),sk=fin(SKIN[(q*3+1)%4],.62),hr=fin(HAIR[(q*7)%5],.85),lean=(q%3-1)*.02;
  k.skin([[.0,.15,.12,0],[.12,.155,.12,.01],[.3,.165,.115,.0],[.44,.19,.11,-.01],[.52,.17,.09,-.01],[.57,.075,.065,-.015],[.6,.052,.055,-.02]].map(([h,a,b,o])=>Array.from({length:n},(_,i)=>{const t=i/n*6.2832,m=Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.8;return T(m*a+lean*h,h,Math.sin(t)*b+o)})),coat);
  k.tube([T(lean,.57,-.015),T(lean,.68,-.03)],.046,n,sk);const h=[lean*1.3,.775,-.035];
  k.skin([[-.115,.03,.035,-.045],[-.10,.05,.06,-.035],[-.06,.066,.085,-.015],[0,.074,.098,0],[.05,.072,.096,.004],[.09,.055,.076,.008],[.115,.02,.03,.01]].map(([d,a,b,o])=>Array.from({length:n},(_,i)=>{const t=i/n*6.2832;return T(h[0]+Math.cos(t)*a,h[1]+d,h[2]+Math.sin(t)*b+o)})),sk);
  k.skin([[-.05,.076,.05,.055],[.0,.081,.085,.026],[.05,.081,.106,.008],[.09,.066,.092,.008],[.125,.02,.035,.01]].map(([d,a,b,o])=>Array.from({length:n},(_,i)=>{const t=i/n*6.2832;return T(h[0]+Math.cos(t)*a,h[1]+d,h[2]+Math.sin(t)*b+o)})),hr);
  if(!lod)k.tube([T(h[0],h[1]-.005,h[2]-.09),T(h[0],h[1]-.03,h[2]-.112)],[.008,.014],5,sk);
  for(const g of[-1,1]){if(stand===3){k.tube([T(g*.2,.49,0),T(g*.26,.28,-.1),T(g*.18,.33,-.36)],[.055,.048,.032],lod?5:7,coat);k.ball(...T(g*.17,.34,-.4),.036,.04,.036,6,5,sk)}else if(stand){const f=stand>1;k.tube([T(g*.2,.49,0),T(g*.25,.24,.03),T(g*.24,f?.14:.02,f?-.18:-.03)],[.055,.048,.034],lod?5:7,coat);k.ball(...T(g*.24,f?.15:-.03,f?-.23:-.04),.036,.045,.036,6,5,sk);k.tube([T(g*.085,.05,.0),T(g*.10,-.4,-.02),T(g*.11,-.82,.02)],[.09,.066,.05],lod?5:8,leg);k.box(...T(g*.115,-.825,-.05),.045,.035,.13,BLACK,{yaw});continue}if(stand!==3){k.tube([T(g*.2,.49,0),T(g*.235,.3,.02),T(g*.2,.13,-.1),T(g*.09,.1,-.24)],[.055,.05,.04,.03],lod?5:7,coat);k.ball(...T(g*.075,.1,-.27),.036,.03,.036,6,5,sk)}k.tube([T(g*.08,.04,.02),T(g*.1,.055,-.36),T(g*.1,-.02,-.44),T(g*.1,-.36,-.42)],[.085,.075,.062,.045],lod?5:7,leg);k.box(...T(g*.1,-.4,-.47),.04,.035,.12,BLACK,{yaw})}}
/** The old wooden tram of the riverside: four wheels, two platforms, seats of oak slats, brass, a raised roof and a trolley pole. part 1: only its window panes. */
export function tram(lod,part=0){const k=new Kit,yel=fin(0xd49a1c,.32,0,18),cream=fin(0xe9dcb8,.36,0,18),wood=fin(0x7a3f1c,.34,0,17),dkw=fin(0x4b2412,.36,0,17),oak=fin(0xa8733e,.45,0,17),iron=fin(0x211e1c,.62,.3),roof=fin(0xa9a391,.8),line=fin(0x5a2b12,.4),brass=fin(0xd0a045,.22,1),pane=fin(0x0b0f11,.04,0,11,.17),W=1.12,L=4.55,D=2.85,B=7;
  const end=[[1,.98],[.985,.7],[.9,.42],[.7,.18],[.4,.045],[0,0]],half=[...end.map(([x,d])=>[x,d]),...end.slice(0,5).reverse().map(([x,d])=>[-x,d])],side=Array.from({length:B+1},(_,i)=>-D+2*D*i/B);
  const plan=o=>[...half.map(([x,d])=>[x*(W+o),-(L+o)+d*(L+o)/L]),...side.map(z=>[-W-o,z]),...half.map(([x,d])=>[-x*(W+o),(L+o)-d*(L+o)/L]),...side.map(z=>[W+o,-z])],n=plan(0).length,at=(o,y)=>plan(o).map(p=>[p[0],y,p[1]]),door=j=>j===10||j===18||j===29||j===37,win=j=>j>10&&j<18||j>29&&j<37;
  const rings=(l,m,caps=0)=>k.skin(l.map(([y,o])=>at(o,y)),m,{caps}),P=plan(0),gapAt=(o,j)=>{const p=plan(o),a=p[j],b=p[(j+1)%n];return[a,b]};
  const glassed=(j,y0,y1,m,o=-.012)=>{const[a,b]=gapAt(o,j);k.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],m)};
  if(part===1||lod)for(let j=0;j<n;j++){if(door(j)){glassed(j,1.2,2.24,part?pane:GLASS,-.005)}else glassed(j,1.47,2.36,part?pane:GLASS)}
  if(part===1){for(const s of[-1,1])for(let i=0;i<9;i++)k.quad([s*.475,2.95,-2.7+i*.6],[s*.475,2.95,-2.18+i*.6],[s*.475,3.1,-2.18+i*.6],[s*.475,3.1,-2.7+i*.6],pane);return lit(k.done(20))}
  // panels: a rocker curving in below, lining, belt rail, letter board, cornice, roof
  rings([[.50,-.11],[.58,-.065],[.70,-.024],[.86,-.004],[1.10,0]],(i,j)=>door(j)?wood:yel);rings([[1.10,0],[1.105,.006],[1.13,.006],[1.135,0]],line);rings([[1.135,0],[1.40,0]],(i,j)=>door(j)?null:cream);if(!lod){rings([[.735,-.010],[.738,-.006],[.752,-.005],[.755,-.010]],(i,j)=>door(j)?null:line);rings([[1.34,0],[1.342,.004],[1.352,.004],[1.354,0]],(i,j)=>door(j)?null:line)}
  rings([[1.40,0],[1.405,.022],[1.43,.03],[1.465,.024],[1.475,-.03]],(i,j)=>door(j)?null:dkw);rings([[2.36,-.03],[2.36,.014],[2.40,.018],[2.41,.0]],dkw);rings([[2.41,0],[2.60,0]],cream);rings([[2.60,0],[2.615,.04],[2.65,.055],[2.68,.09],[2.71,.09]],cream);
  rings([[2.71,.09],[2.745,.07],[2.80,-.05],[2.855,-.26],[2.90,-.52],[2.915,-.75]],roof,2);
  k.skin([[-3.45,2.88,.30],[-3.2,2.93,.43],[-2.9,2.94,.47],[2.9,2.94,.47],[3.2,2.93,.43],[3.45,2.88,.30]].map(([z,y,w],i)=>{const h=i===0||i===5?.03:i===1||i===4?.13:.2;return[[w,y-.06,z],[w,y+h,z],[w+.05,y+h+.01,z],[w+.04,y+h+.035,z],[w*.5,y+h+.075,z],[0,y+h+.085,z],[-w*.5,y+h+.075,z],[-w-.04,y+h+.035,z],[-w-.05,y+h+.01,z],[-w,y+h,z],[-w,y-.06,z]]}),(i,j)=>j===0||j===9?(i===2?cream:dkw):roof);
  if(!lod){for(const s of[-1,1])for(let i=0;i<9;i++)k.box(s*.472,3.025,-2.44+i*.6,.004,.075,.26,fin(0x3a2a18,.3,0,0,.1));for(const s of[-1,1])k.tube([[s*.72,2.93,-2.6],[s*.72,2.93,2.6]],.012,5,iron);for(let i=0;i<7;i++)k.box(0,3.27,-2.4+i*.8,.09,.012,.36,oak)}
  // posts, arches over the panes, sashes
  const post=(j,o,w)=>{const a=P[(j+n-1)%n],p=P[j],b=P[(j+1)%n],yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);k.box(p[0]*(1+o/W),1.92,p[1]*(1+o/L),w,.45,.03,wood,{yaw})};
  for(let j=0;j<n;j++){const e=j<11?j:j>18&&j<30?j-19:-1;if(e<0||[0,2,4,6,8,10].includes(e))post(j,-.018,e<0?.036:.032);
    if(door(j)){const s=P[j][0]>0?1:-1,z=(P[j][1]+P[(j+1)%n][1])/2,x=s*(W+.004);for(const[y,h,w]of[[1.16,.05,.3],[2.30,.07,.3],[.68,.05,.3]])k.box(x,y,z,.022,h,w,dkw);for(const q of[-1,0,1])k.box(x,1.45,z+q*.335,.024,.88,q?.032:.018,dkw);for(const q of[-.5,.5])k.box(s*(W-.02),.92,z+q*.33,.018,.15,.12,wood);if(!lod){for(const q of[-1,1])k.tube([[s*(W+.02),1.05,z+q*.43],[s*(W+.065),1.12,z+q*.43],[s*(W+.065),1.85,z+q*.43],[s*(W+.02),1.92,z+q*.43]],.013,6,brass);k.ball(s*(W+.045),1.22,z+.07,.018,.018,.018,6,5,brass)}k.box(s*(W-.03),.33,z,.16,.018,.3,iron);k.box(s*(W-.03),.352,z,.15,.006,.29,oak);for(const q of[-1,1])k.box(s*(W-.1),.42,z+q*.29,.012,.1,.012,iron);continue}
    if(!lod){const[a,b]=gapAt(.002,j),N=7,F=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],pr=win(j)?0:e%2?-1:1;for(let i=0;i<N;i++){const f=t=>{const u=win(j)?2*t-1:pr>0?t-1:t;return 2.37-.17*Math.abs(u)**2.6},p=F(i/N),q=F((i+1)/N);k.quad([p[0],f(i/N),p[1]],[q[0],f((i+1)/N),q[1]],[q[0],2.38,q[1]],[p[0],2.38,p[1]],wood)}
      if(win(j)){const m=F(.5),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),h=Math.hypot(b[0]-a[0],b[1]-a[1])/2-.03;k.box(m[0]*.985,1.51,m[1],h,.03,.016,wood,{yaw});k.box(m[0]*.985,2.05,m[1],h,.012,.014,wood,{yaw});k.box(m[0]*.985+Math.sign(m[0])*.012,1.52,m[1],.05,.008,.012,brass,{yaw})}}}
  // inside
  k.skin([at(-.05,.62),at(-.06,1.46)],wood,{caps:0});k.box(0,.61,0,W-.07,.012,L-.55,oak);k.skin([at(-.03,2.58),at(-.4,2.66)],cream,{caps:0});k.box(0,2.665,0,W-.36,.006,L-.8,cream);for(const z of[-D,D])for(const s of[-1,1]){k.box(s*.74,1.03,z,.33,.42,.022,wood);k.box(s*.4,1.9,z,.03,.75,.03,wood);k.box(s*.74,2.32,z,.33,.045,.022,wood)}
  for(let i=0;i<6;i++)for(const s of[-1,1]){const z=-2.25+i*.86,x=s*.7;if(lod){k.box(x,1.02,z,.34,.02,.2,oak);k.box(x,1.32,z+.22,.34,.24,.015,oak);continue}
    for(let q=0;q<4;q++)k.box(x,1.02+(q===3?-.01:0),z-.15+q*.1,.34,.011,.042,oak);for(let q=0;q<4;q++)k.box(x,1.14+q*.11,z+.215+q*.014,.34,.042,.01,oak);for(const e of[-1,1]){k.tube([[x+e*.32,.62,z+.05],[x+e*.32,1.0,z+.18],[x+e*.32,1.56,z+.27]],.016,5,iron)}k.tube([[s*.375,1.5,z+.26],[s*.36,1.6,z+.27],[s*.375,1.5,z+.3]],.012,5,brass)}
  if(!lod){for(const s of[-1,1]){k.tube([[s*.42,2.42,-D],[s*.42,2.42,D]],.014,6,brass);for(let i=0;i<9;i++){const z=-2.4+i*.6;k.tube([[s*.42,2.42,z],[s*.425,2.22,z+.01]],.009,4,line);k.tube([[s*.42,2.22,z-.05],[s*.42,2.12,z-.045],[s*.42,2.12,z+.045],[s*.42,2.22,z+.05]],.009,4,oak)}}
    for(const z of[-3.7,-1.9,0,1.9,3.7]){k.tube([[0,2.66,z],[0,2.6,z]],.05,8,brass);k.ball(0,2.55,z,.065,.06,.065,10,7,fin(0xffd9a0,.2,0,0,.8))}
    [[.7,1.03,-2.3,0],[-.66,1.03,-1.42,1],[.6,1.03,-1.42,2],[-.72,1.03,.3,3],[.72,1.03,1.16,4],[-.62,1.03,2.02,5]].forEach(([x,y,z,q])=>sitter(k,x,y,z-.02,0,q))}
  // the motorman at his brass handles
  for(const e of[-1,1]){const z=e*(L-.42);k.tube([[-.28,.62,z],[-.28,1.42,z]],[.13,.12],lod?6:12,iron);k.tube([[-.28,1.42,z],[-.28,1.45,z]],.135,lod?6:12,brass);if(!lod){k.box(-.24,1.475,z,.1,.012,.016,brass,{yaw:.5});k.tube([[.32,.62,z],[.32,1.5,z]],.016,6,brass);k.tube(Array.from({length:13},(_,i)=>[.32+Math.cos(i*.5236)*.14,1.5,z+Math.sin(i*.5236)*.14]),.012,5,iron)}}
  if(!lod){sitter(k,-.05,1.24,-3.72,0,4);k.tube([[-.05,1.99+.115,-3.75],[-.05,1.99+.165,-3.75]],[.088,.1],10,fin(0x1a2338,.8));k.box(-.05,2.12,-3.86,.07,.006,.04,BLACK);k.box(-.05,1.22,-3.66,.2,.02,.16,dkw);k.box(-.05,.92,-3.66,.02,.3,.02,iron)}
  // both ends
  for(const e of[-1,1]){const z=e*L,cc=u=>corners(u),R=HEAD(5),N=lod?8:20;k.tube([[0,.98,z-e*.02],[0,.98,z+e*.09]],[.10,.15],N,iron);k.skin([[.15,.088],[.165,.10],[.165,.118],[.142,.122]].map(([r,d])=>Array.from({length:N},(_,i)=>[Math.cos(i/N*6.2832)*r,.98+Math.sin(i/N*6.2832)*r,z+e*d])),brass,{caps:0});
    const H=fin(0xffffff,.06,.1,12,.35),cu=[(R[0]+R[2])/2,(R[1]+R[3])/2],pt=i=>{const a=i/N*6.2832;return[[Math.cos(a)*.143,.98+Math.sin(a)*.143,z+e*.118],[cu[0]+Math.cos(a)*82/1024,cu[1]+Math.sin(a)*82/1024]]};for(let i=0;i<N;i++){const a=pt(i),b=pt(i+1);k.tri([0,.98,z+e*.135],a[0],b[0],H,cu,a[1],b[1])}
    // bumper, tray against accidents, coupling
    const U=plan(.045),I=e<0?[1,2,3,4,5,6,7,8,9]:[20,21,22,23,24,25,26,27,28];k.tube(I.map(i=>[U[i][0],.5,U[i][1]]),.042,lod?4:7,iron);k.box(0,.4,z+e*.1,.05,.045,.16,iron);for(let i=0;i<(lod?3:8);i++)k.box(-.77+i*(lod?.77:.22),.21,z-e*.12,.028,.012,.34,oak,{pitch:e*.12});for(const q of[-.17,.42])k.box(0,.2+q*.12,z-e*q,.84,.016,.02,iron);for(const q of[-1,1])k.tube([[q*.7,.24,z-e*.35],[q*.7,.48,z-e*.55]],.014,4,iron);
    k.quad(...[[.17,.63],[-.17,.63],[-.17,.76],[.17,.76]].map(([x,y])=>[-x*e,y,z+e*(.012)]),TEXT,cc(numUV(1)));for(const q of[-1,1]){k.ball(q*.62,1.0,z-e*.12,.042,.042,.03,8,6,RED);k.tube([[q*.86,.78,z-e*.4],[q*.89,.8,z-e*.4],[q*.89,1.26,z-e*.4],[q*.86,1.28,z-e*.4]],.012,5,brass)}
    // route number up on the roof, destination under the cornice
    k.box(0,2.95,z-e*.30,.2,.15,.05,dkw);k.quad(...[[.17,2.83],[-.17,2.83],[-.17,3.07],[.17,3.07]].map(([x,y])=>[-x*e,y,z-e*.245]),fin(0xffffff,.5,0,K.text,.12),cc(numUV(2)));k.box(0,2.5,z+e*.02,.5,.085,.03,dkw);k.quad(...[[.46,2.43],[-.46,2.43],[-.46,2.57],[.46,2.57]].map(([x,y])=>[-x*e,y,z+e*.054]),fin(0xffffff,.5,0,K.text,.25),cc(boardUV(e<0?5:4)))}
  for(const s of[-1,1]){k.quad(...[[.17,.88],[-.17,.88],[-.17,1.0],[.17,1.0]].map(([a,y])=>[s*(W+.004),y,a*s]),TEXT,corners(numUV(1)));k.quad(...[[.62,2.44],[-.62,2.44],[-.62,2.575],[.62,2.575]].map(([a,y])=>[s*(W+.005),y,a*s]),fin(0xffffff,.5,0,K.text,.12),corners(boardUV(e2(s))))}
  // truck: frame, axle boxes, leaf springs, brake blocks
  k.box(0,.42,0,.8,.07,2.6,iron);k.box(0,.3,0,.5,.12,.5,iron);for(const s of[-1,1]){k.box(s*.9,.43,0,.028,.05,1.75,iron);k.box(s*.9,.24,0,.02,.025,1.2,iron);for(const z of[-1.15,1.15]){wheel(k,s*.74,.36,z,.36,.09,s,1,lod?1:0,iron,3);k.box(s*.92,.36,z,.055,.09,.085,iron);k.box(s*.8,.36,z-Math.sign(z)*.43,.05,.13,.035,iron);if(!lod)for(let q=0;q<4;q++)k.tube([[s*.93,.5+q*.018,z-.42+q*.07],[s*.93,.445+q*.024,z],[s*.93,.5+q*.018,z+.42-q*.07]],.011,4,iron)}}
  // trolley pole on its base, with the rope behind
  k.box(0,3.32,.1,.16,.04,.42,iron);k.tube([[0,3.36,.1],[0,3.5,.25],[0,5.25,4.1]],[.06,.032,.016],lod?5:8,iron);k.tube([[0,5.22,4.08],[0,5.32,4.13]],[.035,.03],6,brass);if(!lod){for(const q of[-1,1])k.tube([[q*.07,3.36,-.25],[q*.05,3.55,.36]],.018,5,iron);k.tube([[0,5.2,4.05],[.05,3.9,4.45],[.1,2.72,4.52]],.006,3,oak)}
  const g=lit(k.done(32),[W-.03,L-.08,.6,2.67]);g.userData.half=[W,L];g.userData.wb=2.3;g.userData.r=.36;return g}
const e2=s=>s>0?0:5;
/** Metro pieces: cab and middle, pulled together by dark bellows. part 1: only the panes. The arm for the current is on the piece whose picture number is above 999. */
export function metro(cab,lod,part=0){const k=new Kit,yel=fin(0xeeb80c,.24,.0,18),gr=fin(0x8f9497,.42,.2,18),dk=fin(0x2f3236,.55),wht=fin(0xd9dbd9,.55),W=1.32,l=cab?3.4:2.9,pane=fin(0x07090b,.04,0,11,.34),pole=fin(0xf0c010,.3),seat=fin(0x24466f,.85),flo=fin(0x55585c,.8),nose=curve([[0,.62],[.12,.74],[.3,.86],[.8,.965],[1.6,1],[9,1]]),lift=curve([[0,.8],[.6,.35],[1.1,0],[9,0]]);
  const prof=[[.9,.28],[.985,.36],[1,.5],[1,1.22],[1,1.3],[.985,2.42],[.975,2.5],[.95,2.74],[.88,2.94],[.74,3.1],[.42,3.25],[0,3.28]],NP=prof.length;
  const fs=cab?[0,.05,.12,.3,.6,1.0,1.08,1.9,2.2,4.0,4.2,5.6,5.74,6.6,6.8]:[0,.18,2.1,2.2,3.6,3.7,5.62,5.8],hole=cab?[6,8,12]:[1,5],dr=cab?10:3;
  const ring=(f,o=0)=>{const s=cab?nose(f):1,r=prof.map(([x,y])=>[x*W*s-(x>.1?o:0),Math.max(y,o?.42:0)-(y>3?o:0),f-l-(cab&&y>1.2?-lift(f)*(y-1.2)*.55*(f<1.1?1:0):0)]);return[...r,...r.slice(0,-1).reverse().map(p=>[-p[0],p[1],p[2]])]},N=NP*2-1,row=j=>j<NP-1?j:N-2-j;
  k.skin(fs.map(f=>ring(f)),(i,j)=>{if(j===N-1)return dk;const q=row(j);if(i===dr&&q>1&&q<5||hole.includes(i)&&q===4)return null;return q<2?dk:q===2?yel:q===3||q===5?BLACK:q===4?BLACK:q<8?gr:fin(0x8d9194,.6)});k.solid=k.M.length;
  // panes
  const x=(y,s)=>{let i=0;while(i<NP-2&&prof[i+1][1]<y)i++;const a=prof[i],b=prof[i+1];return s*W*(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))},Q=(z0,z1,y0,y1,o,m)=>{for(const s of[-1,1])k.quad([x(y0,s)+s*o,y0,z0],[x(y0,s)+s*o,y0,z1],[x(y1,s)+s*o,y1,z1],[x(y1,s)+s*o,y1,z0],m)},zz=i=>fs[i]-l,gm=part?pane:GLASS,G=()=>{for(const i of hole)Q(zz(i),zz(i+1),1.3,2.42,-.004,gm);const a=zz(dr),b=zz(dr+1),c=(a+b)/2;Q(a+.09,c-.05,.78,2.32,-.02,gm);Q(c+.05,b-.09,.78,2.32,-.02,gm)};
  if(part===1){G();return lit(k.done(20))}if(lod)G();
  // sliding doors with rubber edges
  {const a=zz(dr),b=zz(dr+1),c=(a+b)/2;for(const s of[-1,1]){for(const[p,q]of[[a,c-.012],[c+.012,b]]){const m=(p+q)/2,h=(q-p)/2;k.box(s*(W-.025),.6,m,.018,.17,h,yel);k.box(s*(W-.035),2.38,m,.018,.05,h,yel);for(const e of[-1,1])k.box(s*(W-.028),1.45,m+e*(h-.045),.018,.95,.045,yel)}k.box(s*(W-.012),1.42,c,.02,.98,.012,RUB);k.box(s*(W+.004),.43,c,.05,.02,(b-a)/2,fin(0xd8dadb,.4,.6));k.box(s*(W+.0),1.32,b+.05,.012,.04,.025,fin(0x39c46a,.3,0,0,.25))}}
  for(const i of hole){const c=(zz(i)+zz(i+1))/2,h=(zz(i+1)-zz(i))/2;if(!lod&&h>.6)for(const s of[-1,1]){k.box(s*(W-.012),2.06,c,.014,.012,h,BLACK);k.box(s*(W-.012),1.86,c,.014,.56,.012,BLACK)}}
  // inside
  k.skin(fs.filter(f=>!cab||f>1.9).map(f=>ring(f,.06)),(i,j)=>{const I=cab?i+7:i,q=row(j);if(j===N-1)return flo;if(I===dr&&q>1&&q<5||hole.includes(I)&&q===4)return null;return wht},{caps:0});if(cab)k.box(0,1.75,-l+2.12,W-.1,1.35,.02,fin(0x6a6e72,.6));
  const z0=cab?-1.1:-l;for(const s of[-1,1])k.box(s*.45,3.12,(z0+l)/2,.08,.012,(l-z0)/2-.1,fin(0xf4f7ff,.4,0,0,.7));
  const rows=cab?[-.75,.12,2.72]:[-2.45,-1.62,1.62,2.45];rows.forEach((z,i)=>{for(const s of[-1,1]){const d=i&1?1:-1;if(lod){k.box(s*.84,.86,z,.4,.05,.2,seat);k.box(s*.84,1.2,z+d*.2,.4,.32,.04,seat);continue}for(const q of[-1,1]){k.box(s*.84+q*.205,.87,z,.19,.045,.2,seat,{top:.95});k.box(s*.84+q*.205,1.22,z+d*.21,.185,.34,.035,seat,{pitch:-d*.1,top:.9});k.box(s*.84+q*.205,1.58,z+d*.245,.13,.03,.04,pole)}k.box(s*.84,.6,z,.3,.22,.1,flo);if((i*2+(s>0?1:0)+(cab?1:0))%3!==1)sitter(k,s*.84+(i%2?.2:-.2),.93,z,d>0?0:Math.PI,i*2+(s>0?3:1)+(cab?2:0))}});
  if(!lod){const c=(zz(dr)+zz(dr+1))/2;for(const s of[-1,1])for(const q of[-.78,.78])k.tube([[s*.62,.44,c+q],[s*.6,3.1,c+q]],.018,7,pole);k.tube([[0,.44,c],[0,3.15,c]],.018,7,pole);for(const s of[-1,1])k.tube([[s*.6,2.5,z0+.15],[s*.6,2.5,l-.2]],.014,6,pole)}
  if(cab){k.patch('f',[[-.76,1.34],[.76,1.34],[.7,2.5],[-.7,2.5]],lod?3:12,lod?3:8,GLASS,{off:.012});k.patch('f',[[-.72,2.56],[.72,2.56],[.66,2.82],[-.66,2.82]],4,1,BLACK,{off:.012});k.patch('f',[[.6,2.58],[-.6,2.58],[-.6,2.8],[.6,2.8]],3,1,fin(0xffffff,.5,0,K.text,.35),{off:.022,uv:boardUV(2)});
    k.patch('f',[[.4,.74],[.79,.78],[.79,.98],[.4,.94]],3,1,BLACK,{both:true,off:.008});const h=HEAD(0),t=TAILT(0);k.patch('f',[[.46,.77],[.77,.8],[.77,.95],[.46,.92]],3,1,fin(0xffffff,.08,.1,9,.3),{both:true,off:.016,uv:h});k.patch('f',[[.2,.76],[.36,.76],[.36,.88],[.2,.88]],1,1,fin(0xffffff,.2,0,K.brake),{both:true,off:.012,uv:t});k.patch('f',[[-.5,.42],[.5,.42],[.5,.62],[-.5,.62]],4,1,dk,{off:.03});k.patch('f',[[.17,1.06],[-.17,1.06],[-.17,1.2],[.17,1.2]],1,1,TEXT,{off:.012,uv:numUV(3)});
    if(!lod){for(const s of[-1,1]){const p=k.see('f',s*.32,1.36,k.solid),q=k.see('f',s*.1,2.0,k.solid);if(p!==null&&q!==null)k.tube([[s*.32,1.36,p-.035],[s*.1,2.0,q-.035]],.012,4,BLACK);k.tube([[s*1.12,2.55,-l+.95],[s*1.42,2.5,-l+.72],[s*1.42,2.2,-l+.7]],.02,5,BLACK);k.box(s*1.43,2.12,-l+.7,.07,.17,.03,BLACK)}}k.box(0,3.34,.9,.78,.1,1.3,fin(0x9a9ea1,.6));for(let i=0;i<5&&!lod;i++)k.box(0,3.45,-.1+i*.5,.6,.012,.18,dk)}
  else{k.box(0,3.34,-1.7,.75,.09,.9,fin(0x9a9ea1,.6));k.box(0,3.34,2.1,.75,.09,.5,fin(0x9a9ea1,.6));const s=fin(0x4a4d50,.45,.7,K.sign),r=fin(0x8b2f22,.5,0,K.sign);for(const q of[-1,1]){k.box(q*.42,3.42,.4,.03,.03,.75,s);for(const z of[-.2,1])k.tube([[q*.42,3.3,z],[q*.42,3.4,z]],.045,6,r)}k.box(0,3.45,.9,.42,.03,.05,s);k.tube([[0,3.48,.9],[0,4.28,-.45]],[.05,.04],6,s);k.tube([[.1,3.5,.7],[.05,4.2,-.35]],.016,4,s);for(const q of[-1,1])k.tube([[0,4.28,-.45],[q*.3,5.1,.62]],[.03,.02],5,s);for(const z of[.5,.78]){k.tube([[-.95,4.98,z],[-.78,5.12,z],[-.5,5.16,z],[.5,5.16,z],[.78,5.12,z],[.95,4.98,z]],.02,5,s)}}
  k.box(0,1.72,l+.12,W-.14,1.36,.14,RUB);for(let i=0;i<4&&!lod;i++)k.box(0,1.72,l+.03+i*.06,W-.1,1.4,.012,RUB);for(const z of cab?[-1.2,1.2]:[-.9,.9])for(const q of[-1,1])wheel(k,q*.74,.3,z,.3,.12,q,1,1,dk,3);k.box(0,.32,0,.95,.1,l-.6,dk);
  const g=lit(k.done(),[W-.02,l,.4,3.2]);g.userData.half=[W,l];g.userData.wb=4;g.userData.r=.3;return g}
