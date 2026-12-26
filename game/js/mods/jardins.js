// Two gardens by hand: Jardim do Morro over the bridge in Gaia, and the gardens of the Palácio de Cristal with the lake, the beds of Emílio David and the blue letters.
// Outlines from OpenStreetMap by way of Overture; planting, rocks and letters by eye from open photos (credits/houses.json), so their exact places are estimates.
// Runs before green.js and street.js: palms and trees go into the lists of the map.
import {GRANITE,PLAIN,RUBBLE} from './outer/kit.js';
import {rng} from '../lib.js';
const TAU=Math.PI*2,HEDGE=0x33491d,DOME=0x34491f,ROCK=0x77716a,CREAM=0xcfc6b4;
const inside=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function*walk(L,step,first=0){let left=first;for(let i=0;i+1<L.length;i++){const[a,b]=L[i],[c,d]=L[i+1],l=Math.hypot(c-a,d-b);for(;left<l;left+=step)yield[a+(c-a)*left/l,b+(d-b)*left/l,(c-a)/l,(d-b)/l];left-=l}}
const MORRO=[[147,843.6],[94.3,898.3],[85.5,910],[79.1,928.1],[78.3,942.6],[80.1,954.7],[90.1,976.4],[99.6,986.2],[114.2,996],[189.9,1035.7],[201,1020.4],[158.9,844.5]];
const POOL=[[124,945.3],[126.3,942],[124.6,938.7],[122,938.1],[111.9,942.9],[111.1,945.7],[114.9,952.3],[115.6,960.6],[120.6,960.1],[122.1,958.5],[119.7,951.9],[124.3,947.7]];
const WALL=[[114.2,922.1],[107,924],[100.8,928.8],[94.9,935.3],[91.7,941.9],[92.2,949.7],[97.1,956.4],[106,963.6]],GROTTO=[[110.6,941.4],[116,938],[122.6,935.8]];
const LAKE=[[-1298.6,-103],[-1329.7,-113.6],[-1331.9,-113.1],[-1332.8,-111.6],[-1333,-102.6],[-1327.7,-88.5],[-1327.6,-78.6],[-1325.8,-70.5],[-1324.7,-67.1],[-1319.5,-60.8],[-1302.7,-55.9],[-1287.9,-55.7],[-1280,-59.5],[-1273.2,-68.5],[-1261.8,-69.8],[-1260.3,-71.7],[-1258,-79.1],[-1261.8,-81.9],[-1263.6,-86.4],[-1266.5,-88.7],[-1269,-89.3],[-1275,-88.2],[-1279.8,-91.4],[-1284.9,-92],[-1290.8,-98.5]];
const ISLE=[[-1310.7,-92.9],[-1308.9,-87.3],[-1306,-85],[-1297.9,-82],[-1294.5,-82.4],[-1290.9,-86.1],[-1291.4,-90.3],[-1302.8,-96.3],[-1308.2,-95.9]];
/** The lawns of the Jardim Emílio David; the last one is the round lawn in the middle. */
const BEDS=[[[-1241.7,-264.6],[-1249.5,-267.2],[-1250.2,-254.8],[-1248.6,-249.8],[-1240.1,-257.7]],[[-1234.7,-274.1],[-1237.3,-285.7],[-1246.1,-277.1],[-1248.6,-269.8],[-1241,-267.6]],[[-1236.9,-296.9],[-1241.4,-303.9],[-1243.1,-304.4],[-1258.6,-290.1],[-1263.2,-281],[-1253.6,-277.8],[-1246.8,-287.5],[-1237.7,-294.7]],[[-1237.8,-254.8],[-1247.1,-246],[-1238.3,-238.2],[-1230.4,-238.2],[-1226.8,-239.5],[-1229.5,-252.1]],[[-1226.4,-252.5],[-1223.7,-241.5],[-1218.7,-245.8],[-1212.9,-256.6],[-1220.1,-258.6],[-1222.5,-254.8]],[[-1223,-271.6],[-1214.2,-280.1],[-1216.5,-283.5],[-1222.8,-288],[-1229.3,-288.4],[-1234.9,-287.3],[-1232.2,-274.5],[-1227.1,-274.3]],[[-1221,-269.6],[-1219.1,-265.9],[-1219,-262.3],[-1212,-259.9],[-1211.1,-270.7],[-1213.1,-277.7]],[[-1211.3,-228.3],[-1204.3,-235.9],[-1197.8,-247.6],[-1200.9,-247.1],[-1206.8,-250.3],[-1212,-241.7],[-1221,-233.7],[-1221.7,-232.1]],[[-1197.6,-288.5],[-1209.3,-287.2],[-1204.6,-275],[-1203.8,-263.9],[-1197.4,-263.3],[-1194.3,-261.6],[-1193.9,-276.1]],[[-1237.5,-266.6],[-1237.5,-259.6],[-1234.3,-256.1],[-1227.6,-255.1],[-1222.3,-259.8],[-1222.1,-265.9],[-1227.1,-270.9],[-1231.1,-271.4],[-1234.7,-269.9]]];
const LET={x:-1221.9,z:-290.2,w:2.925};
const mid=R=>[R.reduce((s,p)=>s+p[0],0)/R.length,R.reduce((s,p)=>s+p[1],0)/R.length];
/** Corner points of a bed, drawn d metres towards its middle. */
const drawn=(R,d)=>{const[cx,cz]=mid(R);return R.map(([x,z])=>{const l=Math.hypot(cx-x,cz-z)||1;return[x+(cx-x)/l*d,z+(cz-z)/l*d]})};
function planting(G){const W=G.world,P=W.props,all=k=>{const a=P[k]||[],o=[];for(let i=0;i<a.length;i+=2)o.push([a[i]*P.scale+P.x0,a[i+1]*P.scale+P.z0]);return o},put=(k,l)=>{const a=new Uint16Array(l.length*2);l.forEach(([x,z],i)=>{a[i*2]=Math.round((x-P.x0)/P.scale);a[i*2+1]=Math.round((z-P.z0)/P.scale)});P[k]=a};
  const dry=([x,z])=>!inside(LAKE,x,z)&&!inside(POOL,x,z)&&Math.hypot(x-LET.x,z-LET.z)>7;
  put('tree',all('tree').filter(dry));put('conifer',all('conifer').filter(dry));put('shrub',all('shrub').filter(p=>dry(p)&&!inside(MORRO,...p)&&!BEDS.some(b=>inside(b,...p))));
  // the tall Canary palms on the hill of the Morro, and those of the island
  put('palm',all('palm').concat([[108.6,936.2],[112.4,933.4],[118.5,923.8],[126.8,939],[129.4,947.5],[104,950.5],[108.2,957.6],[125.5,960.5],[98.6,944.5],[131.5,922],[-1305.5,-91.5],[-1300.5,-88.2],[-1295.6,-87.2]]));
  put('bench',all('bench').filter(([x,z])=>!(x>98&&x<128&&z>870&&z<913)));
  (W.index.mown??=[]).push(MORRO,[[-1330,-340],[-1180,-340],[-1180,-205],[-1330,-205]]);
  // no grass comes up through the water: clutter.js asks this mask
  const m0=W.maskAt.bind(W);W.maskAt=(x,z)=>{const k=m0(x,z);if(k&&k.bike<-.3&&(x>-1334&&x<-1257&&z>-114&&z<-55&&inside(LAKE,x,z)||x>110&&x<127&&z>937&&z<961&&inside(POOL,x,z)))k.bike=-.2;return k}}
const boulders=(k,line,W,rows,size,r)=>{k.at();for(const[x,z,dx,dz]of walk(line,k.L?size*1.35:size*2.4))for(let j=0;j<rows;j++){const s=size*(.8+r()*.5),a=r()-.5,X=x+dx*a*size-dz*(r()-.5)*.3,Z=z+dz*a*size+dx*(r()-.5)*.3,q=.82+r()*.3;k.set(((ROCK>>16)*q|0)<<16|((ROCK>>8&255)*q|0)<<8|((ROCK&255)*q|0),RUBBLE,.95).ball(X,W.heightAt(X,Z)+size*(.25+j*1.05),Z,s*(.85+r()*.45),s*(.6+r()*.4),s*(.7+r()*.4),k.L?5:4,[r()*3,r()*3,r()*3])}};
const dome=(k,x,y,z,r)=>k.set(DOME,RUBBLE,.95).ball(x,y+r*.42,z,r,r*.8,r,k.L?14:8);
/** Low clipped hedge along a line. */
const hedge=(k,L,H,w=.28,h=.38)=>{k.at().set(HEDGE,RUBBLE,.95);for(let i=0;i+1<L.length;i++){const a=L[i],b=L[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.3)continue;const y=Math.min(H(...a),H(...b));k.at((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.atan2(-(b[1]-a[1]),b[0]-a[0])).box(0,h/2-.1,0,l/2+w*.5,h/2+.1,w)}k.at()};
const flowers=(k,L,H,cols,r,wide=.7)=>{k.at();for(const[x,z,dx,dz]of walk(L,k.L?.22:.9)){const n=k.L?3:1;for(let i=0;i<n;i++){const o=(r()-.5)*2*wide,X=x-dz*o,Z=z+dx*o,y=H(X,Z),s=k.L?.075+r()*.05:.24;k.set(0x4c6a2c,RUBBLE,.95).ball(X,y+.14,Z,s*1.7,.17,s*1.7,4);k.set(cols[r()*cols.length|0],PLAIN,.7).ball(X+(r()-.5)*.1,y+.32+r()*.14,Z,s,s*.7,s,5)}}};
function morro(G,M){const W=G.world,H=(x,z)=>W.heightAt(x,z);
  for(const L of[WALL,GROTTO])for(let i=0;i+1<L.length;i++){const a=L[i],b=L[i+1],y=H((a[0]+b[0])/2,(a[1]+b[1])/2);W.addWall(...a,...b,y-1,y+1.6)}
  M.add({name:'Jardim do Morro',x:110,z:940,r:34,near:120,vis:600,y:0,*build(k,L){const r=rng(1927);
    boulders(k,WALL,W,2,.62,r);yield;
    // rim of the pool, then the grotto over it: rocks piled round three dark mouths
    boulders(k,POOL.concat([POOL[0]]),W,1,.42,r);yield;
    boulders(k,GROTTO,W,4,.72,r);const w=Math.atan2(.41,.91),y=64;k.at(116.7,y,939,w).set(0x15130f,PLAIN,1);for(const u of[-3.4,0,3.3]){const P=[];for(let i=0;i<=8;i++){const a=Math.PI*i/8;P.push([u+Math.cos(a)*.95,1.05+Math.sin(a)*.75,.55])}k.face([...P,[u-.95,-.2,.55],[u+.95,-.2,.55]])}k.set(ROCK,RUBBLE,.95);for(let u=-5;u<=5;u+=k.L?.75:1.5)k.ball(u,2.35+r()*.5,.1+r()*.4,.6+r()*.35,.4+r()*.3,.7,k.L?5:4,[r()*3,r()*3,r()*3]);for(const u of[-5,-1.7,1.65,5])for(let j=0;j<3;j++)k.ball(u,.2+j*.75,.35,.5+r()*.25,.4+r()*.25,.5,k.L?5:4,[r()*3,r()*3,r()*3]);k.at();yield;
    // clipped bushes on the lawns
    for(const[x,z,s]of[[128,905,.7],[121,914,.6],[133,911,.75],[126,896,.6],[112,914,.65],[134,897,.6],[129,917,.55],[100,921,.6],[146,905,.7],[150,915,.65],[147,924,.6],[156,928,.7],[160,950,.7],[158,962,.6],[164,972,.7],[96,964,.6],[104,974,.65],[118,978,.7],[132,985,.65],[140,960,.7]])dome(k,x,H(x,z),z,s);yield;
    // long stone benches on the slope that looks over the river
    const n=[0,1,0];k.set(CREAM,GRANITE,.85);for(const[x,z]of[[108,884],[116,880],[104,897],[112,893],[120,889],[101,906],[109,903],[118,900],[125,899]]){W.normalAt(x,z,n);k.at(x,H(x,z),z,Math.atan2(n[0],n[2])).box(0,.18,0,1.7,.27,.24)}k.at()}});
  for(const[x,z]of[[108,884],[116,880],[104,897],[112,893],[120,889],[101,906],[109,903],[118,900],[125,899]]){const n=W.normalAt(x,z),a=Math.atan2(n[0],n[2]),c=Math.cos(a)*1.7,s=Math.sin(a)*1.7,y=H(x,z);W.addWall(x-c,z+s,x+c,z-s,y-.5,y+.45)}}
function lago(G,M){const W=G.world,y=W.heightAt(-1300,-75);
  M.add({name:'Lago do Palácio de Cristal',x:-1295,z:-84,r:42,near:140,vis:500,y:0,*build(k,L){k.at().set(0x566f24,PLAIN,.09).lid(LAKE,y+.17);k.set(0x8f897c,GRANITE,.9);
    for(const[R,w,h]of[[LAKE,.28,.3],[ISLE,.2,.42]])for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);k.at((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.atan2(-(b[1]-a[1]),b[0]-a[0])).box(0,h/2-.3,0,l/2+w*.6,h/2+.3,w)}yield;
    k.at().set(0x5b4c36,RUBBLE,.98).lid(ISLE,y+.4);const r=rng(1865);for(let i=0;i<26;i++){const x=-1311+r()*20,z=-96+r()*14;if(!inside(ISLE,x,z))continue;const s=.45+r()*.7;k.set(r()<.5?0x3e5a26:0x55702f,RUBBLE,.95).ball(x,y+.4+s*.3,z,s,s*.75,s,k.L?9:5)}}})}
function letters(k,L){const D=.38,B=0x1f37c4,S=0x18299a,q=(a,b)=>{k.set(S,PLAIN,.35).quad([a[0],a[1],D],[a[0],a[1],-D],[b[0],b[1],-D],[b[0],b[1],D])};
  const bar=(x0,x1,y0,y1)=>k.set(B,PLAIN,.35).box((x0+x1)/2,(y0+y1)/2,0,(x1-x0)/2,(y1-y0)/2,D,'');
  const arc=(cx,cy,r0,r1,a0,a1)=>{const n=Math.max(3,Math.round((a1-a0)/TAU*(L?36:16))),p=(r,i)=>{const a=a0+(a1-a0)*i/n;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]};for(let i=0;i<n;i++){const a=p(r0,i),b=p(r1,i),c=p(r1,i+1),d=p(r0,i+1);k.set(B,PLAIN,.35).quad([...a,D],[...b,D],[...c,D],[...d,D]).quad([...d,-D],[...c,-D],[...b,-D],[...a,-D]);q(b,c);q(d,a)}};
  bar(-3.45,-2.85,.12,2.5);arc(-2.85,1.78,.3,.72,-Math.PI/2,Math.PI/2);
  arc(-1.2,.92,.34,.8,0,TAU);bar(-.2,.36,.12,1.72);arc(.42,1.06,.14,.66,.35,Math.PI*.55);
  bar(1.3,1.82,.12,2.35);bar(1.02,2.16,1.35,1.72);bar(1.7,2.16,.12,.5);arc(3.05,.92,.34,.8,0,TAU);
  k.set(0xd8d6d0,GRANITE,.85).box(.2,.02,0,4.2,.1,.75)}
function emilio(G,M){const W=G.world,H=(x,z)=>W.heightAt(x,z),y=H(LET.x,LET.z),c=Math.cos(LET.w)*3.9,s=Math.sin(LET.w)*3.9;W.addWall(LET.x-c,LET.z+s,LET.x+c,LET.z-s,y-1,y+2.4);
  M.add({name:'Porto, letras azuis',x:LET.x,z:LET.z,r:6,near:110,vis:450,y:0,build(k,L){k.at(LET.x,y,LET.z,LET.w);letters(k,L);k.at()}});
  M.add({name:'Jardim Emílio David',x:-1230,z:-266,r:42,near:90,vis:380,y:0,*build(k,L){const r=rng(1864),last=BEDS[BEDS.length-1];
    for(const R of BEDS){const E=drawn(R,.55);hedge(k,[...E,E[0]],H);yield}
    // clipped domes at the corners of the beds, larger ones round the middle lawn
    for(const R of BEDS){if(R===last)continue;const E=drawn(R,1.9);let p=null;for(const[x,z]of E){if(p&&Math.hypot(p[0]-x,p[1]-z)<4)continue;p=[x,z];const d=.62+r()*.42;dome(k,x,H(x,z),z,d)}yield}
    for(const[x,z]of[[-1236,-285],[-1217,-281.6],[-1233.2,-277],[-1221.6,-274.6]])dome(k,x,H(x,z),z,1.25);
    // pink, white and purple flowers in bands
    const PINK=[0xd8428f,0xe77fb4,0xf3e6ee,0xc22f78],DUSK=[0x6b4a9c,0xf0eef5,0x4b3680,0xe5c94a],RED=[0xc9402c,0xd9672f];
    flowers(k,[[-1236,-258.4],[-1231.5,-256.6],[-1226.6,-257],[-1223.6,-260.2]],H,PINK,r);yield;flowers(k,[[-1234.6,-268.2],[-1229.5,-270],[-1224.6,-267.2]],H,DUSK,r,.5);yield;
    for(const R of BEDS){if(R===last)continue;const E=drawn(R,1.2),n=E.length,i=r()*n|0;flowers(k,[E[i],E[(i+1)%n]],H,[PINK,DUSK,RED][r()*3|0],r,.45);yield}}})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[planting,morro,lago,emilio]){try{f(G,M)}catch(e){console.error('jardins',f.name,e)}await 0}}
