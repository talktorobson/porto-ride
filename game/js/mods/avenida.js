// The palaces round Avenida dos Aliados and Praça da Liberdade, the São João theatre, the front of Café Majestic and Nasoni's church in Rua das Flores.
// The avenue's houses keep their map walls and windows (facades.js, storeys and colours from pipeline/known_centro.json). This file adds what makes them palaces: cornices, balustrades, mansards, domes, towers.
// Shapes and proportions by eye from open photos (credits/houses.json), footprints OpenStreetMap by way of Overture.
import {PLASTER,GRANITE,ROOF,PLAIN,LIT,ccw,inset} from './outer/kit.js';
import {ring} from './outer/gaia.js';
const TAU=Math.PI*2,SLATE=0x4b5058,GLASS=0x20292c,IRON=0x1b1e1e,COPPER=0x5f7f74;
/** One palace. f: street fronts, each from left to right as seen from the street. h: height of the walls as in known_centro.json. g: top of the ground floor. c: stone.
 *  mans: ring of a slate mansard. tall: its height. gab: gables along the first front, as parts of its length. top: domes and towers. */
const PALACES=[
  // Rua das Carmelitas and the Conde de Vizela block
  {n:'Edifício Lopes Coelho',c:0xcfcac0,h:14,g:4.6,f:[[[-348.7,-145.6],[-336.4,-135.7]]],gab:[[0,.5,4]]},
  {n:'Edifício António da Silva',c:0xcdc9c0,h:17,g:4.6,f:[[[-331.6,-131.9],[-326.5,-127.8]]]},
  {n:'Edifício Carvalho e Conde',c:0xc9c5bc,h:14,g:4.6,f:[[[-326.5,-127.8],[-318.8,-121.7]]],gab:[[0,.5,3.6]]},
  {n:'Edifício Fernandes Mattos',c:0x96897a,h:12.5,g:4.4,f:[[[-311.5,-116.3],[-303.9,-109.8]]],gab:[[0,.5,4]]},
  {n:'Edifício das Quatro Estações',c:0xe3d7ba,h:18,g:4.8,f:[[[-303.9,-109.8],[-293.6,-101.9]]],giant:1,gab:[[0,.24,3.4],[0,.76,3.4]]},
  {n:'Quarteirão Conde de Vizela',c:0xdfd2b4,h:15,g:4.8,f:[[[-257,-69],[-229.7,-48.9]],[[-251.2,-138],[-258.8,-77.6]]],top:[['dome',-257,-73.6,3.1,{col:0x474c53,drum:4.2,rib:0x343940,steep:1.2}],['dome',-227.6,-52.6,3.1,{col:0x474c53,drum:4.2,rib:0x343940,steep:1.2}]]},
  {n:'Banco de Portugal',c:0xe2d8c8,h:15.5,g:5.4,f:[[[-104,-97.8],[-80,-97]],[[-80,-97],[-74,-141]],[[-74,-147],[-99,-163]]],gab:[[1,.5,9]],top:[['dome',-87,-121,5.2,{col:0xe9e6de,drum:3.4,rib:0xd8d3c8,crown:1}]]},
  {n:'A Nacional',c:0xeee5d2,h:20,g:4.8,f:[[[-83,-166],[-68,-157]],[[-59,-163],[-57,-178]]],mans:[[-80,-167],[-68,-159],[-60,-164],[-58.5,-177.5],[-74,-179.5]],tall:4.6,top:[['tower',-63.4,-160.6,3.3,{clock:1,h:17}]]},
  {n:'Banco Santander Totta',c:0xe9e1d2,h:20.5,g:5,f:[[[-57,-178],[-54,-199]]],gab:[[0,.5,5]]},
  {n:'Comércio e Indústria',c:0xdfd7c6,h:20.5,g:5,f:[[[-54,-199],[-50,-226]]],mans:[[-71.5,-202],[-54.6,-200],[-50.8,-225.4],[-69,-228]],tall:4.4,gab:[[0,.13,5],[0,.87,5]]},
  {n:'Aliados 47',c:0xe9e3d6,h:20,g:4.8,f:[[[-50,-226],[-48,-236]]]},
  {n:'Café Guarany',c:0xb7b0a3,h:20.5,g:5,f:[[[-48,-236],[-47,-246]],[[-51,-250],[-70,-252]]],mans:[[-69,-240],[-48.8,-237],[-48,-245.8],[-51.5,-249.3],[-69.5,-251]],tall:4,top:[['dome',-51.6,-245.8,3.9,{col:SLATE,drum:3.2,rib:0x343940,steep:1.25}]]},
  {n:'O Comércio do Porto',c:0xe6d6b8,h:23,g:5,f:[[[-70,-264],[-49,-263]],[[-46,-269],[-45,-295]]],top:[['steps',-50,-267.4,3.6]]},
  {n:'The Editory Boulevard',c:0xe3dbcb,h:22,g:4.8,f:[[[-45,-295],[-45,-305]]],gab:[[0,.5,4]]},
  {n:'Monumental Palace',c:0xcfcabe,h:21,g:5.2,f:[[[-45,-305],[-44,-339]]],mans:[[-68,-307],[-45.8,-306],[-44.8,-338.3],[-68,-338.3]],tall:4.6,gab:[[0,.1,5.4],[0,.5,7.5],[0,.9,5.4]],pin:1},
  {n:'Banco Nacional Ultramarino',c:0xe9e3d5,h:20,g:5.2,f:[[[-1,-100],[-9,-69]]],gab:[[0,.5,6]]},
  {n:'Café Imperial',c:0xedeadf,h:19.5,g:5.6,f:[[[4,-122],[-1,-100]],[[24,-117],[4,-122]]],mans:[[22.5,-116.2],[4.5,-121],[0,-101],[14.5,-98]],tall:3.6,top:[['dome',5,-118.6,3.3,{col:0x3c4147,drum:2.8,rib:0x2c3035,steep:1.1}]]},
  {n:'Praça da Liberdade',c:0xe9e1cf,h:18.5,g:4.8,f:[[[4,-122],[7,-134]]]},
  {n:'BBVA',c:0xf1eee5,h:20,g:5.2,f:[[[-3,-167],[-5,-149]],[[-5,-149],[9,-145]]],top:[['tower',-1.9,-150.8,3.1,{col:0xf3f0e8,h:19,spire:1}]]},
  {n:'Café Sport',c:0xd6ccb8,h:20,g:4.8,f:[[[0,-186],[-3,-167]]],mans:[[13,-183],[0,-185],[-2.4,-167.8],[11.4,-165]],tall:4.2,gab:[[0,.16,4],[0,.84,4]],top:[['dome',1.6,-181.6,2.3,{col:SLATE,drum:1.6,rib:0x393e45,steep:1.6}]]},
  {n:'Banco Lisboa e Açores',c:0xe9e3d6,h:20,g:5.2,f:[[[3,-202],[0,-186]]],gab:[[0,.5,6]]},
  {n:'Montepio Geral',c:0xe2dbcc,h:21,g:5.6,f:[[[8,-236],[3,-202]],[[44,-231],[12,-239]]],gab:[[0,.45,6]],top:[['dome',12.8,-233.6,4.5,{col:0xdcd6c8,drum:4,rib:0xcac3b3}]]},
  {n:'Caixa Geral de Depósitos',c:0xebe8df,h:21,g:5.8,f:[[[20,-279],[14,-259]],[[14,-252],[44,-245]]],giant:1,top:[['lantern',18.6,-255.8,4.3]]},
  {n:'Jornal de Notícias',c:0xe2dbca,h:20,g:4.8,f:[[[24,-295],[21,-286]],[[21,-286],[36,-282]]],mans:[[36,-290.6],[24.5,-294],[21.8,-286.4],[35.2,-282.9]],tall:4,top:[['dome',24.6,-287.4,2.7,{col:SLATE,drum:2.4,rib:0x393e45,steep:1.2,ball:1}]]},
  {n:'Aliados 100',c:0xebe5d8,h:20,g:4.8,f:[[[26,-302],[24,-295]]]},
  {n:'Aliados 106',c:0xe2d8c4,h:20.5,g:4.8,f:[[[28,-311],[26,-302]]],gab:[[0,.5,4.5]]},
  {n:'Aliados 110',c:0xe9e3d6,h:22,g:4.8,f:[[[30,-318],[28,-311]]],mans:[[54,-311],[30.8,-317.4],[29,-311.2],[54,-304]],tall:4},
  {n:'Aliados Plaza',c:0xb9b4a9,h:21,g:5,f:[[[38,-346],[30,-318]]],mans:[[54,-341.5],[38.6,-345],[31,-318.6],[50,-313.5]],tall:4.4,gab:[[0,.5,6.5]]},
  {n:'Hotel Chique',c:0xe9e1cf,h:19.5,g:4.8,f:[[[40,-355],[38,-346]]]},
  {n:'Hotel Paulista',c:0xdfd7c5,h:19.5,g:4.8,f:[[[42,-363],[40,-355]]],gab:[[0,.5,4]]},
  {n:'Fiação e Tecidos de Fafe',c:0xe3ddd0,h:23,g:5,f:[[[45,-374],[42,-363]],[[56,-376],[50,-378]]],top:[['dome',49.4,-372.8,3.6,{col:0xc9a75a,drum:2.6,rib:0xe3ddd0}]]}];
const mid=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),turn=(a,b)=>Math.atan2(a[1]-b[1],b[0]-a[0]);
const arch=(r,y,z,n=10,x=0)=>Array.from({length:n+1},(_,i)=>[x+Math.cos(i/n*Math.PI)*r,y+Math.sin(i/n*Math.PI)*r,z]);
/** Rows of a stone front in its own axes: x along from -l to l, z towards the street. */
function front(k,L,l,h,g,c,o){
  k.set(c,GRANITE,.86).box(0,g,.06,l,.16,.2,'').box(0,h-.55,.08,l+.06,.14,.22,'').box(0,h+.12,.24,l+.3,.2,.56,'').box(0,h-.12,.12,l+.14,.12,.34,'');
  if(L)for(let i=0,n=Math.round(l*2/.62);i<n;i++)k.box((i+.5)/n*2*l-l,h-.27,.3,.12,.09,.2,'Yz');       // the teeth under a cornice
  for(const s of[-1,1]){k.box(s*(l-.3),(g+h-.6)/2,.07,.27,(h-.7-g)/2,.14,'yY');if(L)k.box(s*(l-.3),h-.95,.1,.36,.24,.2,'').box(s*(l-.3),g+.42,.1,.34,.26,.18,'')}
  if(o.giant)for(let i=1,n=Math.round(l*2/3.9);i<n;i++)k.lathe(i/n*2*l-l,.35,[[.5,g+.2],[.5,g+.5],[.4,g+.6],[.36,h-1.5],[.52,h-1.1],[.52,h-.7]],L?14:7);
  // balustrade
  k.box(0,h+.42,.3,l+.1,.1,.16,'').box(0,h+1.32,.3,l+.12,.08,.18,'');const n=Math.max(1,Math.round(l*2/3.1));
  for(let i=0;i<=n;i++)k.box((i/n*2-1)*(l-.12),h+.9,.3,.2,.6,.19);
  if(L)for(let i=0,m=Math.round(l*2/.36);i<m;i++)k.lathe((i+.5)/m*2*l-l,.3,[[.06,h+.5],[.1,h+.72],[.045,h+1.05],[.08,h+1.26]],5);else k.box(0,h+.87,.3,l,.38,.05,'')}
/** Dormer or gable: a stone window with a round head, standing on the cornice. */
function gable(k,L,x,w,h,c,pin){const r=w/2,y=h+2.7;k.set(c,GRANITE,.86).box(x,h+1.6,-.35,r,1.5,.75);k.face(arch(r,y+.3,.4,12,x)).box(x,y+.35,-.35,r+.18,.13,.9,'');
  const P=arch(r+.12,y+.4,.42,L?14:8,x);for(let i=0;i+1<P.length;i++)k.tube(P[i],P[i+1],.17,.17,5);const Q=arch(r,y+.3,.35,8,x);for(let i=0;i<8;i++)k.quad(Q[i],Q[i+1],[Q[i+1][0],Q[i+1][1],-1.9],[Q[i][0],Q[i][1],-1.9]);
  const m=w>5.6?3:w>3.4?2:1;for(let i=0;i<m;i++){const u=x+(i-(m-1)/2)*1.55;k.set(0xf0ece2,PLAIN,.6).box(u,h+1.85,.42,.56,.98,.04,'').set(GLASS,PLAIN,.12).box(u,h+1.85,.45,.46,.88,.04,'');if(L)k.set(0xf0ece2,PLAIN,.6).box(u,h+1.85,.5,.03,.88,.02,'').box(u,h+2.2,.5,.46,.03,.02,'')}
  k.set(GLASS,PLAIN,.15).ball(x,y+.35+r*.45,.4,r*.24,r*.24,.1,L?12:7);k.set(c,GRANITE,.84);
  if(pin)for(const s of[-1,1])k.box(x+s*(r+.3),h+2.6,.1,.3,2.3,.3).lathe(x+s*(r+.3),.1,[[.3,h+4.9],[.1,h+6.6],[.16,h+6.8],[0,h+7.1]],6);
  else k.lathe(x,.3,[[.24,y+r+.45],[.12,y+r+.8],[.24,y+r+1.05],[0,y+r+1.4]],8)}
/** Slate roof with a steep lower part over a ring, eaves at height e. */
function mansard(k,R,e,t){R=ccw(R);const A=inset(R,.5),B=inset(R,1.9),C=inset(R,4.4),side=(P,Q,y0,y1)=>{for(let i=0;i<P.length;i++){const j=(i+1)%P.length;k.quad([P[j][0],y0,P[j][1]],[P[i][0],y0,P[i][1]],[Q[i][0],y1,Q[i][1]],[Q[j][0],y1,Q[j][1]])}};
  k.at().set(SLATE,PLAIN,.62);side(A,B,e,e+t);side(B,C,e+t,e+t+.9);k.lid(C,e+t+.9);k.set(0x8b9094,PLAIN,.5,.4).band(B,e+t-.06,e+t+.1,.12)}
/** Windows in the slate along the street front from a to b. skip: [part of the length, width] of gables that stand there; tops: towers to stay clear of. */
function dormers(k,L,a,b,e,c,skip,tops=[]){const l=len(a,b),n=Math.max(1,Math.round(l/3.3)),yaw=turn(a,b);for(let i=0;i<n;i++){const u=(i+.5)/n,p=mid(a,b,u);if(skip.some(([s,w])=>Math.abs(u-s)*l<w/2+1)||tops.some(q=>Math.hypot(p[0]-q[1],p[1]-q[2])<q[3]+1.4))continue;k.at(p[0],e,p[1],yaw);
  k.set(c,GRANITE,.86).box(0,1.9,-1.35,.75,1.15,.8).face(arch(.75,3.05,-.55,8));const Q=arch(.75,3.05,-.55,6);k.set(SLATE,PLAIN,.6);for(let j=0;j<6;j++)k.quad(Q[j],Q[j+1],[Q[j+1][0],Q[j+1][1],-2.4],[Q[j][0],Q[j][1],-2.4]);
  k.set(GLASS,PLAIN,.12).box(0,2,-.53,.45,.85,.04,'').ball(0,2.95,-.52,.45,.45,.05,8);if(L)k.set(0xf0ece2,PLAIN,.6).box(0,2.1,-.48,.03,1.1,.02,'').box(0,2.6,-.48,.45,.03,.02,'')}k.at()}
const windows=(k,r,y,w,h,n,col=GLASS)=>{k.set(col,PLAIN,.15);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,c=Math.cos(a),s=Math.sin(a),t=[-s*w/2,c*w/2],p=(u,v)=>[c*r+t[0]*u,v,s*r+t[1]*u];k.quad(p(1,y),p(-1,y),p(-1,y+h),p(1,y+h));k.face([p(1,y+h),p(-1,y+h),p(-.6,y+h+w*.4),p(.6,y+h+w*.4)])}};
const TOPS={
  dome(k,L,c,r,o){const n=L?32:16,d=o.drum,s=o.steep||1;k.set(o.crown?o.col:c,GRANITE,.86).lathe(0,0,[[r+.5,-1.5],[r+.5,.5],[r+.1,.6],[r,.6],[r,d],[r+.45,d+.1],[r+.45,d+.5],[r,d+.6]],n);windows(k,r+.04,1,r*.32,d-1.7,8);
    k.set(c,GRANITE,.86);for(let i=0;i<8;i++){const a=i/8*TAU;k.lathe(Math.cos(a)*(r+.18),Math.sin(a)*(r+.18),[[.24,.6],[.2,d]],6)}
    const P=[];for(let i=0;i<=10;i++){const a=i/10*1.36;P.push([Math.cos(a)*r*1.02,d+.6+Math.sin(a)*r*s])}k.set(o.col,PLAIN,.55).lathe(0,0,P,n);k.set(o.rib,PLAIN,.6);for(let i=0;i<8;i++){const a=i/8*TAU,q=P.map(([R,y])=>[Math.cos(a)*(R+.03),y,Math.sin(a)*(R+.03)]);for(let j=0;j<10;j+=L?1:2)k.tube(q[j],q[Math.min(10,j+(L?1:2))],.11,.11,4)}
    const y=P[10][1],q=r*.24;if(o.crown){k.set(IRON,PLAIN,.5,.4);for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.cos(a),z=Math.sin(a);k.tube([x*q*1.5,y-.1,z*q*1.5],[x*q*1.7,y+1.1,z*q*1.7],.05,.05,4).tube([x*q*1.7,y+1.1,z*q*1.7],[0,y+1.9,0],.05,.05,4)}k.ball(0,y+2.1,0,.25)}
    else if(o.ball)k.set(o.rib,PLAIN,.5).lathe(0,0,[[q,y-.2],[.2,y+.8]],8).ball(0,y+1.4,0,.75,.75,.75,L?12:7);
    else{k.set(c,GRANITE,.84).lathe(0,0,[[q*1.3,y-.3],[q*1.3,y+.1],[q,y+.1],[q,y+1.5],[q*1.35,y+1.6],[q*1.35,y+1.8],[q*.9,y+2.3],[.12,y+2.9],[.2,y+3.2],[0,y+3.5]],10);windows(k,q+.03,y+.35,q*.5,.8,6)}
    k.set(IRON,PLAIN,.5,.4).tube([0,y+1.8,0],[0,y+5.2,0],.05,.02,4)},
  /** Clock tower of A Nacional and the white spire of the bank across the square: storeys that shrink, each with a balcony. */
  tower(k,L,c,r,o){const S=o.col||c,n=L?24:12;let y=-1,R=r;const st=o.spire?[[r,6.4],[r*.74,4.4],[r*.54,3.6]]:[[r,7],[r*.78,4.8]];
    for(const[q,h]of st){k.set(S,GRANITE,.86).lathe(0,0,[[q,y],[q,y+h-.9],[q+.15,y+h-.8],[q+.55,y+h-.45],[q+.55,y+h-.2],[q-.3,y+h-.2]],o.spire?n:8,{a0:Math.PI/8,a1:Math.PI/8+TAU});windows(k,q*(o.spire?1.01:.95),y+1.2,q*.46,h-3.4,o.spire?6:4);k.set(S,GRANITE,.84);
      for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;k.box(Math.cos(a)*(q+.38),y+h+.25,Math.sin(a)*(q+.38),.13,.5,.13)}k.lathe(0,0,[[q+.48,y+h+.7],[q+.48,y+h+.85],[q+.28,y+h+.85],[q+.28,y+h+.7]],n);y+=h;R=q}
    if(o.clock)for(let i=0;i<4;i++){const a=i/4*TAU+.45,p=[Math.sin(a),Math.cos(a)];k.at(k.top[0]+p[0]*r*.97,k.top[1]+4.7,k.top[2]+p[1]*r*.97,a).set(c,GRANITE,.84).ball(0,0,0,1.15,1.15,.2,L?18:9).set(0xf2efe6,LIT,.6).ball(0,0,.12,.95,.95,.14,L?18:9).set(IRON,PLAIN,.5).box(0,.3,.27,.04,.36,.02,'').box(.2,0,.27,.26,.04,.02,'');k.at(...k.top)}
    const q=o.spire?r*.4:r*.56,H=o.spire?2.6:4;k.set(S,GRANITE,.84);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;k.lathe(Math.cos(a)*q,Math.sin(a)*q,[[.2,y],[.16,y+H]],6)}
    k.lathe(0,0,[[q+.4,y+H],[q+.4,y+H+.35],[q*.95,y+H+.5],[q*.8,y+H+1.4],[q*.36,y+H+2.3],[q*.3,y+H+3.1],[q*.42,y+H+3.2],[.1,y+H+(o.spire?6.4:4.8)],[0,y+H+(o.spire?6.5:4.9)]],n);k.set(IRON,PLAIN,.5,.4).tube([0,y+H+4.6,0],[0,y+H+(o.spire?8.6:7.2),0],.05,.02,4)},
  steps(k,L,c,r){k.set(c,GRANITE,.86);let y=-1;for(const[q,h]of[[r,3.6],[r*.8,2.6],[r*.6,2.2]]){k.lathe(0,0,[[q,y],[q,y+h],[q-.6,y+h]],8,{a0:Math.PI/8,a1:Math.PI/8+TAU});windows(k,q*.94,y+(y<0?1.5:.5),q*.36,h-1.6,8);k.set(c,GRANITE,.86);y+=h}
    k.set(0xcfe0dc,LIT,.3).lathe(0,0,[[r*.42,y],[r*.42,y+2.2]],8);k.set(IRON,PLAIN,.5);for(let i=0;i<8;i++){const a=i/8*TAU;k.tube([Math.cos(a)*r*.43,y,Math.sin(a)*r*.43],[Math.cos(a)*r*.43,y+2.2,Math.sin(a)*r*.43],.05,.05,4)}k.set(COPPER,PLAIN,.6).lathe(0,0,[[r*.52,y+2.2],[r*.4,y+2.8],[.1,y+3.5],[0,y+3.6]],12).tube([0,y+3.4,0],[0,y+6.2,0],.05,.02,4)},
  lantern(k,L,c,r){const n=L?28:14;k.set(c,GRANITE,.86).lathe(0,0,[[r+.5,-1],[r+.5,1.2],[r*.7,1.2],[r*.7,5]],n);windows(k,r*.71,1.8,r*.3,2.2,8);k.set(c,GRANITE,.84);for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;k.lathe(Math.cos(a)*(r-.1),Math.sin(a)*(r-.1),[[.3,1.2],[.24,1.5],[.22,4.7],[.32,5]],L?10:6)}
    const P=[];for(let i=0;i<=8;i++){const a=i/8*1.5;P.push([Math.cos(a)*r*.86,6.2+Math.sin(a)*r*.55])}k.lathe(0,0,[[r+.5,5],[r+.5,5.7],[r*.9,5.8],[r*.86,6.2]],n).set(0xc3c6c0,PLAIN,.55).lathe(0,0,P,n);const y=P[8][1];k.set(c,GRANITE,.84).lathe(0,0,[[.6,y-.2],[.5,y+.9],[.7,y+1],[0,y+1.9]],8)}};
function palaces(G,M){const W=G.world;for(const P of PALACES){const all=P.f.flat(),x=all.reduce((s,p)=>s+p[0],0)/all.length,z=all.reduce((s,p)=>s+p[1],0)/all.length;let y=1e9;for(const p of[...all,...P.mans||[]])y=Math.min(y,W.heightAt(...p));
    M.add({name:P.n,x,z,r:18,near:75,vis:1300,y:0,*build(k,L){
      for(const[i,[a,b]]of P.f.entries()){const l=len(a,b),m=mid(a,b);k.at(m[0],y,m[1],turn(a,b));front(k,L,l/2,P.h,P.g,P.c,P);for(const[j,u,w]of P.gab||[])if(j===i)gable(k,L,(u-.5)*l,w,P.h+.3,P.c,P.pin);yield}
      if(P.mans){mansard(k,P.mans,y+P.h+.3,P.tall);for(const[i,[a,b]]of P.f.entries())dormers(k,L,a,b,y+P.h,P.c,(P.gab||[]).filter(q=>q[0]===i).map(q=>[q[1],q[2]]),P.top);yield}
      for(const[t,X,Z,r,o={}]of P.top||[]){k.top=[X,y+P.h+.3,Z];k.at(...k.top);TOPS[t](k,L,P.c,r,o);k.at();yield}}})}}

/** The mirror of water at the top of the avenue, with its low granite wall, and the round gratings of the metro air shafts. */
function basin(G,M){const W=G.world,R=[[9,-400],[5,-368.4],[-3,-369],[1,-401]],x=3,z=-384;let y=-1e9;for(const p of R)y=Math.max(y,W.heightAt(...p));y-=.25;
  M.add({name:'Espelho de Água dos Aliados',x,z,r:17,near:110,vis:700,y:0,build(k,L){const Q=ccw(R),I=inset(Q,.5);k.at().set(0xc3beb3,GRANITE,.85).walls(Q,y-3,y+.55).set(0xb7b2a7,GRANITE,.85).walls(I.slice().reverse(),y-.3,y+.55);
    for(let i=0;i<4;i++){const j=(i+1)%4;k.quad([Q[i][0],y+.55,Q[i][1]],[I[i][0],y+.55,I[i][1]],[I[j][0],y+.55,I[j][1]],[Q[j][0],y+.55,Q[j][1]])}
    k.set(0x2f4a44,PLAIN,.05).lid(I,y+.2);k.set(0xc3beb3,GRANITE,.85);for(const[a,b]of[[R[0],R[1]],[R[2],R[3]]]){const n=10,w=turn(a,b);for(let i=0;i<=n;i++){const p=mid(a,b,i/n);k.at(p[0],y,p[1],w).box(0,.7,0,.34,.42,.34,'')}k.set(IRON,PLAIN,.5,.4).at();if(L)k.tube([a[0],y+1.02,a[1]],[b[0],y+1.02,b[1]],.03,.03,5);k.set(0xc3beb3,GRANITE,.85)}k.at()}});
  ring(G,R,y-1,y+1.1);
  for(const[X,Z]of[[-3,-345],[-16,-262]]){const g=W.heightAt(X,Z);M.add({name:'grelha',x:X,z:Z,r:4,near:60,vis:260,y:0,build(k,L){k.at().set(0x3a2a22,PLAIN,.8,.3).lathe(X,Z,[[3.9,g-.4],[3.9,g+.05],[0,g+.05]],L?40:18)}})}}
/** Teatro Nacional São João (Marques da Silva, 1920), stone by stone: front to the square, plain sides with pink panels. */
function theatre(G,M){const W=G.world,A=[306.3,92.2],B=[283.2,82.5],R=[B,A,[280,148.7],[258.1,138.2]],w=turn(A,B),x=282,z=115;let y=1e9;for(const p of R)y=Math.min(y,W.heightAt(...p));const m=mid(A,B),l=len(A,B)/2,f=W.heightAt(m[0]+Math.sin(w)*1.5,m[1]+Math.cos(w)*1.5),C=0xd9c8a8,D=0x6e1f28;G.hideAt(282,115.6);
  M.add({name:'Teatro Nacional São João',x,z,r:32,near:120,vis:1500,y:0,*build(k,L){k.at().set(0xd6bfae,PLASTER,.92).walls(R,y-1,f+18.4,{floors:3,bay:5.2,w:1.4,h:2.6,base:f-y+1.8,top:2.2,style:0});k.set(0x6d6f70,PLAIN,.8).lid(R,f+18.4);k.set(C,GRANITE,.86).band(ccw(R),f+17.6,f+18.5,.7).band(ccw(R),f+5.6,f+6.1,.25).band(ccw(R),y-1,f+1,.18);k.walls(inset(R,.3),f+18.4,f+20.2);yield;
    k.at(m[0],f,m[1],w).set(C,GRANITE,.86);
    // rusticated ground floor with three doors, corner piers
    k.box(0,9,.22,l,9.4,.3);for(let i=0;i<12;i++)for(const s of[-1,1])k.box(s*(l-1.6),.55+i*1.18,.6,1.6,.53,.16,'');for(let i=0;i<5;i++)for(const u of[-7.6,-2.55,2.55,7.6])k.box(u,.6+i*1.05,.58,1,.46,.12,'');k.box(0,5.75,.62,l+.1,.32,.3,'');
    for(const u of[-5.1,0,5.1]){k.set(D,PLAIN,.5).box(u,2.35,.55,1.35,2.35,.06,'').set(GLASS,PLAIN,.12);for(const s of[-1,1])k.box(u+s*.65,2.3,.63,.42,1.2,.02,'');k.box(u,4.2,.63,1.15,.36,.02,'');
      // tall window under an arch, white frame with a little gable below
      k.set(C,GRANITE,.84);const Q=arch(1.95,11.4,.62,L?18:10,u);for(let i=0;i+1<Q.length;i++)k.tube(Q[i],Q[i+1],.26,.26,6);for(const s of[-1,1])k.box(u+s*1.95,9.1,.6,.26,2.5,.2);k.box(u,13.6,.75,.34,.55,.3,'');
      k.set(D,PLAIN,.5).face(arch(1.7,11.4,.56,14,u)).box(u,9.2,.52,1.7,2.25,.05,'').set(0x7d6f7c,PLAIN,.15).face(arch(1.5,11.4,.6,14,u)).box(u,10.6,.56,1.5,.75,.05,'');
      k.set(0xf0e6de,PLASTER,.8).box(u,8.2,.62,1.5,1.75,.08,'').face([[u-1.3,9.95,.74],[u+1.3,9.95,.74],[u,10.65,.74]]).set(D,PLAIN,.5).box(u,7.85,.7,.85,1.4,.05,'').set(GLASS,PLAIN,.12).box(u,7.95,.74,.68,1.15,.04,'');
      k.set(C,GRANITE,.84).box(u,15.55,.6,1.25,.36,.1,'').set(GLASS,PLAIN,.15).ball(u,15.55,.68,.85,.24,.08,12)}
    yield;k.set(C,GRANITE,.84);for(const u of[-7.75,-2.55,2.55,7.75]){k.lathe(u,.95,[[.72,6.4],[.72,6.75],[.56,6.9],[.5,7.2],[.46,13.2],[.5,13.3],[.62,13.55]],L?18:9).box(u,13.75,.95,.8,.18,.6,'');for(const s of[-1,1])k.ball(u+s*.68,13.62,1.3,.24,.24,.16,8);k.ball(u,15.5,.75,.95,.7,.22,L?9:5);if(L)k.ball(u,16.05,.95,.22,.26,.2,7)}
    k.box(0,14.35,.75,l+.1,.3,.45,'').box(0,17,.7,l+.3,.22,.6,'').box(0,17.75,1.05,l+.8,.32,1.1,'');if(L)for(let i=0;i<34;i++)k.box((i+.5)/34*2*l-l,17.3,1.3,.16,.16,.45,'');
    k.box(0,18.9,.6,l-1.6,.85,.35);k.box(0,20.6,.6,l-2,.12,.35,'');for(let i=0;i<24;i++)k.box((i+.5)/24*2*(l-2)-l+2,20.1,.6,.13,.42,.13);for(const s of[-1,1]){k.box(s*(l-1.6),19.3,.6,1.5,1.4,.7).lathe(s*(l-1.6),.6,[[.8,20.7],[1.05,21.4],[.7,22.4],[1,22.9],[.5,23.3],[.6,23.8],[0,24.2]],L?14:8);for(const q of[-1,1])k.ball(s*(l-1.6)+q*.95,21.3,.8,.5,.75,.5,7)}
    k.set(0xd7a53a,PLAIN,.35,.7).at(m[0]+Math.sin(w)*1.05,f+18.45,m[1]+Math.cos(w)*1.05,w).text('TEATRO NACIONAL S JOÃO',1.05,.12);k.at(m[0],f,m[1],w);
    // long balcony
    k.set(C,GRANITE,.84).box(0,6.25,1.25,8.7,.16,.9,'');for(const u of[-7.75,-5.1,-2.55,0,2.55,5.1,7.75])k.box(u,5.8,.95,.3,.4,.5,'');k.set(IRON,PLAIN,.5,.3).box(0,7.45,2.08,8.7,.04,.04,'');for(let i=0,n=L?64:16;i<=n;i++)k.box((i/n*2-1)*8.65,6.9,2.08,.025,.5,.025);
    for(const u of[-3,0,3])k.tube([u,18,-1.5],[u,27,-1.5],.06,.04,5);k.set(0x1f6b3a,PLAIN,.8).box(.35,26.2,-1.5,.35,.5,.02,'').set(0xc02a2a,PLAIN,.8).box(1.25,26.2,-1.5,.55,.5,.02,'');k.at()}});ring(G,R,y-1,y+18)}
/** Café Majestic (João Queiroz, 1921): cream stone arch, marble, garlands, name in gold. */
function majestic(G,M){const W=G.world,A=[354.3,-180.3],B=[351.9,-171.5],w=turn(A,B),m=mid(A,B),l=len(A,B)/2-.1,y=W.heightAt(m[0]+Math.sin(w)*1.2,m[1]+Math.cos(w)*1.2),C=0xe9dfc9;
  M.add({name:'Café Majestic',x:m[0],z:m[1],r:6,near:80,vis:260,y:0,build(k,L){k.at(m[0],y,m[1],w).set(C,GRANITE,.8);for(const s of[-1,1]){k.box(s*(l-.55),2.6,.25,.55,2.7,.3).box(s*(l-.55),5.4,.3,.68,.16,.42,'').lathe(s*(l-.55),.3,[[.3,5.55],[.42,5.9],[.2,6.3],[0,6.6]],10);k.set(0x8f6d5c,PLAIN,.25).box(s*(l-.55),2.5,.57,.32,1.5,.02,'').set(C,GRANITE,.8)}
    k.box(0,4.85,.25,l-1,.5,.3,'');const r=1.9;for(let i=0,Q=arch(r,3.1,.45,L?18:10);i+1<Q.length;i++)k.tube(Q[i],Q[i+1],.2,.2,6);for(const s of[-1,1])k.box(s*r,1.55,.45,.2,1.6,.2);k.set(0x3b2418,PLAIN,.4).box(0,1.75,.2,l-1.05,1.9,.1,'').set(0x7a5530,PLAIN,.12).box(0,1.7,.3,r-.25,1.5,.04,'').face(arch(r-.25,3.2,.34,12));for(const s of[-1,1])k.box(s*(r+.75),1.9,.3,.42,1.3,.04,'');
    k.set(0x3b2418,PLAIN,.4);for(const u of[-.75,0,.75])k.box(u,1.8,.36,.05,1.7,.03,'');k.box(0,3.15,.36,r-.2,.06,.03,'');k.set(C,GRANITE,.78);for(let i=0,n=L?14:6;i<n;i++){const u=(i+.5)/n*2-1;k.ball(u*(l-1.3),4.75-.22*Math.cos(u*Math.PI*2),.6,.16,.14,.12,6)}
    k.box(0,5.45,.3,l-1,.1,.42,'').face(arch(1.3,5.5,.5,12));k.set(0x2e1c14,PLAIN,.5).box(0,5.02,.66,1.75,.3,.05,'').set(0xe2b657,PLAIN,.4,.3).at(m[0]+Math.sin(w)*.76,y+4.84,m[1]+Math.cos(w)*.76,w).text('MAJESTIC',.36,.05,.13);k.at()}})}
/** Igreja da Misericórdia (Nicolau Nasoni, 1750): the granite front over Rua das Flores. */
function misericordia(G,M){const W=G.world,A=[-313.2,242.9],B=[-303.7,235.5],R=[[-306.4,237.6],[-303.7,235.5],[-322,210.5],[-331.5,211.1],[-332.6,216.4],[-329.1,224.4],[-313.2,242.9]],w=turn(A,B),m=mid(A,B),l=len(A,B)/2,y=W.heightAt(m[0]+Math.sin(w)*1.5,m[1]+Math.cos(w)*1.5),C=0xb5ac9b;let g=1e9;for(const p of R)g=Math.min(g,W.heightAt(...p));G.hideAt(-318.7,225);
  M.add({name:'Igreja da Misericórdia',x:-318,z:226,r:20,near:110,vis:800,y:0,*build(k,L){k.at().set(0xe9e4d8,PLASTER,.92).walls(R,g-1,y+12.6).set(0x9a9184,GRANITE,.9).band(ccw(R),y+12.2,y+12.7,.25);k.ridges(R,y+12.7,[Math.sin(w),Math.cos(w)],1,3,{roofCol:0xe0c4b0,eave:.3});yield;
    k.at(m[0],y,m[1],w).set(C,GRANITE,.88).box(0,7.4,.1,l,7.7,.45);for(const u of[-l+.45,-1.95,1.95,l-.45]){k.box(u,.7,.7,.5,.8,.3).box(u,3.6,.65,.36,2.3,.2).box(u,5.95,.7,.5,.22,.35,'').box(u,9.6,.65,.34,2.9,.2).box(u,12.4,.7,.5,.22,.35,'')}
    k.box(0,6.45,.75,l+.15,.3,.5,'').box(0,12.95,.8,l+.25,.32,.6,'');
    for(const u of[-4,0,4]){const r=u?1.05:1.35;k.set(0x24211d,PLAIN,.9).box(u,2.1,.57,r,2.1,.05,'').face(arch(r,4.2,.62,12,u));k.set(C,GRANITE,.84);const Q=arch(r+.12,4.2,.66,12,u);for(let i=0;i<12;i++)k.tube(Q[i],Q[i+1],.16,.16,5);k.set(IRON,PLAIN,.5,.4);if(L)for(let i=-3;i<=3;i++)k.box(u+i*r/3.5,2.1,.66,.03,2.1,.03);
      k.set(GLASS,PLAIN,.15).box(u,9.3,.57,.82,1.6,.05,'').face(arch(.82,10.9,.62,10,u)).set(C,GRANITE,.82);for(const s of[-1,1])k.box(u+s*.98,9.3,.66,.16,1.75,.14,'').ball(u+s*1.05,11.15,.75,.34,.34,.18,8);k.box(u,7.4,.8,1.2,.16,.3,'').ball(u,11.95,.75,.7,.36,.2,8).set(0xe8e4da,PLAIN,.6).box(u,9.3,.64,.03,1.6,.02,'').box(u,9.8,.64,.8,.03,.02,'')}
    yield;k.set(C,GRANITE,.84);const T=[];for(let i=0;i<=20;i++){const u=i/20*2-1;T.push([-u*l,13.2+3.4*Math.pow(Math.cos(u*Math.PI/2),1.6),.5])}k.face([[-l,13,.5],[l,13,.5],...T]).face([[l,13,-.2],[-l,13,-.2],...T.slice().reverse().map(p=>[p[0],p[1],-.2])]);for(let i=0;i<20;i++)k.tube(T[i],T[i+1],.24,.24,6);
    k.ball(0,14.7,.6,1.15,1.35,.3,L?14:8).ball(0,16.2,.6,.8,.45,.35,L?12:7);for(const s of[-1,1]){k.ball(s*1.45,14.3,.6,.5,.8,.25,8).ball(s*3,13.9,.6,.55,.4,.22,8);for(const u of[l-.45,3.1])k.lathe(s*u,.4,[[.32,u<4?14.6:13.2],[.24,u<4?15:13.8],[.42,u<4?15.5:14.4],[.16,u<4?16:15],[.2,u<4?16.2:15.3],[0,u<4?16.8:15.9]],L?10:6)}k.box(0,17.6,.4,.09,.9,.09,'').box(0,17.8,.4,.42,.09,.09,'').at()}});ring(G,R,g-1,y+12)}
/** Old palace that is now the way into the Via Catarina shopping centre: granite and white, gable, long iron balcony, bronze people walking up the wall. */
function viaCatarina(G,M){const W=G.world,A=[418,-400],B=[412,-379],w=turn(A,B),m=mid(A,B),l=len(A,B)/2,y=W.heightAt(m[0]+Math.sin(w)*1.5,m[1]+Math.cos(w)*1.5),C=0xc4bcad,GREEN=0x1f4a40,h=11.4;
  M.add({name:'Via Catarina',x:m[0],z:m[1],r:12,near:90,vis:450,y:0,build(k,L){k.at(m[0],y,m[1],w).set(C,GRANITE,.86).box(0,2.7,.35,l,3,.5).set(0xf2f0ea,PLASTER,.9).box(0,8.4,.3,l,2.8,.45).set(C,GRANITE,.86).box(0,5.75,.45,l+.1,.18,.5,'').box(0,h,.6,l+.25,.24,.75,'').box(0,h+.75,.45,l,.5,.3);
    for(const u of[-l+.45,-4.6,4.6,l-.45])k.box(u,5.6,.86,.42,5.7,.12,'').lathe(u,.5,[[.3,h+1.25],[.22,h+1.4],[.42,h+1.9],[.5,h+2],[0,h+2.05]],L?14:7);
    k.face([[-4.9,h+.2,1.1],[4.9,h+.2,1.1],[0,h+2.5,1.1]]);for(const s of[-1,1])k.tube([s*5.1,h+.3,1.15],[0,h+2.65,1.15],.17,.17,5);k.ball(0,h+1.1,1.12,.5,.5,.12,L?14:7);
    for(const u of[-7.6,-3,0,3,7.6]){const r=Math.abs(u)>7?1.35:.95;k.set(0x23282b,PLAIN,.08).box(u,1.75,.88,r,1.75,.03,'').set(0x16302b,PLAIN,.4).face(arch(r,3.5,.91,L?14:8,u)).set(C,GRANITE,.84);const Q=arch(r+.14,3.5,.92,L?14:8,u);for(let i=0;i+1<Q.length;i++)k.tube(Q[i],Q[i+1],.15,.15,5);
      if(L){k.set(0x4d7a6c,PLAIN,.5,.3);for(let i=1;i<6;i++){const a=i/6*Math.PI;k.tube([u,3.55,.95],[u+Math.cos(a)*r*.95,3.55+Math.sin(a)*r*.95,.95],.025,.025,4)}}
      k.set(C,GRANITE,.84).box(u,8.1,.8,1.02,1.95,.08,'').box(u,10.2,.9,1.2,.13,.2,'').set(GLASS,PLAIN,.1).box(u,8,.86,.76,1.75,.05,'');if(Math.abs(u)>7){k.set(GREEN,PLAIN,.5,.3).box(u,7.35,1.02,.85,.03,.03,'');for(let i=0;i<9;i++)k.box(u+(i/8-.5)*1.6,6.8,1.02,.02,.55,.02)}}
    k.set(C,GRANITE,.84).box(0,6,1.3,4.5,.12,.6,'').set(GREEN,PLAIN,.5,.3).box(0,7.2,1.86,4.5,.035,.035,'');for(let i=0,n=L?44:14;i<=n;i++)k.box((i/n*2-1)*4.46,6.65,1.86,.022,.55,.022);
    k.set(0x3a2f28,PLAIN,.5,.4);if(L)for(const[u,v,t]of[[-9.4,7.2,1],[-9,8.8,0],[-5.9,7,1],[-5.6,8.6,0],[-1.5,9,0],[-1.6,7.4,1],[1.5,7.6,0],[1.6,9.2,1],[5.8,7,0],[5.5,8.5,1],[9.3,7.3,1],[9.1,9,0]])k.figure(u,v-.6,1,1.25,t?.9:-.9,t);
    k.set(0x5a3c10,PLAIN,.5,.2).at(m[0]+Math.sin(w)*1.02,y+4.98,m[1]+Math.cos(w)*1.02,w).text('VIA CATARINA',.6,.08);k.at()}})}
/** White arcade of the Armazéns Bacellar round the corner, under tiled storeys. */
function bacellar(G,M){const W=G.world,F=[[[393.1,-311.2],[391.1,-304.2],2],[[391.1,-304.2],[412.6,-296.2],5]];let y=1e9;for(const[a,b]of F)y=Math.min(y,W.heightAt(...a),W.heightAt(...b));
  M.add({name:'Armazéns Bacellar',x:400,z:-303,r:13,near:80,vis:300,y:0,build(k,L){for(const[a,b,n]of F){const l=len(a,b),p=mid(a,b),w=turn(a,b),q=W.heightAt(p[0]+Math.sin(w),p[1]+Math.cos(w)),t=4.5;k.at(p[0],q,p[1],w).set(0xf4f2ec,PLASTER,.8).box(0,t/2-.6,.16,l/2+.2,t/2+.6,.26);k.set(0x3f7d6a,PLAIN,.6,.2).box(0,t+.14,.3,l/2+.45,.14,.5,'');
      const c=l/n;for(let i=0;i<n;i++){const u=(i+.5)*c-l/2,r=i%2&&n>2?.75:Math.min(1.6,c/2-.3),f=r>1?.55:1,H=3.5-r*f,E=arch(r,0,.45,L?16:8,u).map(e=>[e[0],H+e[1]*f,e[2]]);k.set(0x262a2d,PLAIN,.08).box(u,H/2+.2,.42,r,H/2-.2,.02,'').face(E).set(0xf4f2ec,PLASTER,.75);for(let j=0;j+1<E.length;j++)k.tube(E[j],E[j+1],.13,.13,5);for(const s of[-1,1])k.box(u+s*r,H/2,.46,.12,H/2,.1);if(r>1)for(const s of[-.33,.33])k.box(u+s*r,H/2+.3,.47,.07,H/2+.25,.04,'');k.ball(u,3.75,.5,.22,.3,.16,L?8:5)}}
    k.at()}})}
/** A Pérola do Bolhão, 1917: grocer's front in yellow with painted tiles. */
function perola(G,M){const W=G.world,A=[356.9,-307.8],B=[350.6,-310.2],w=turn(A,B),m=mid(A,B),l=len(A,B)/2,y=W.heightAt(m[0]+Math.sin(w),m[1]+Math.cos(w)),Y=0xe6cf8c,R=0x6b2a1e,T=0xd9e2a4;
  M.add({name:'A Pérola do Bolhão',x:m[0],z:m[1],r:5,near:70,vis:220,y:0,build(k,L){k.at(m[0],y,m[1],w).set(Y,PLAIN,.55).box(0,1.8,.2,l,2.3,.22);for(const[u,r,h]of[[-l+1.15,1.05,.45],[0,1.3,.75],[l-1.15,1.05,.45]]){const E=arch(r,0,.44,L?14:8,u).map(e=>[e[0],4.05+e[1]*h/r,e[2]]);k.set(Y,PLAIN,.55).face(E);for(let i=0;i+1<E.length;i++)k.tube(E[i],E[i+1],.07,.07,5);k.set(T,PLAIN,.3).box(u,3.78,.45,r*.86,.3,.02,'').set(R,PLAIN,.5).ball(u,4.15+h,.45,.24,.16,.1,L?8:5)}
    for(const s of[-1,1]){k.set(0x4a3a26,PLAIN,.08).box(s*(l-1.15),1.9,.43,.92,1.25,.02,'').set(T,PLAIN,.3).box(s*1.15,1.85,.44,.26,1.25,.02,'').set(0x3f6aa8,PLAIN,.35).ball(s*1.15,1.8,.45,.17,.55,.03,L?10:6).set(0xd9a98c,PLAIN,.4).ball(s*1.15,2.5,.46,.1,.13,.03,8);k.set(R,PLAIN,.5);for(const u of[1.5,l-.12])k.box(s*u,3.4,.46,.08,.3,.06,'');k.set(Y,PLAIN,.5);for(const u of[.86,1.48,l-.12])k.box(s*u,1.7,.46,.06,1.7,.05,'')}
    k.set(0x1d1712,PLAIN,.6).box(0,1.4,.43,.78,1.5,.02,'');k.set(0xa03022,PLAIN,.5);for(const[t,u,h]of[['CHÁ',-l+1.15,.3],['A PÉROLA DO BOLHÃO',0,.17],['CAFÉ',l-1.15,.3]]){const a=[m[0]+Math.sin(w)*.5+Math.cos(w)*u,m[1]+Math.cos(w)*.5-Math.sin(w)*u];k.at(a[0],y+3.78-h/2,a[1],w).text(t,h,.04,.15)}k.at()}})}
/** Praça de Lisboa: shops under a garden of olive trees, level with Rua das Carmelitas and one storey above the church. The trees and the lawn come from green.js and street.js by way of G.roofs. */
const ANJO=[[-358.6,-18.9],[-337.7,-26.4],[-337,-52.4],[-337.5,-59.3],[-335.7,-59.5],[-325.3,-30.9],[-276.7,-48.4],[-276.2,-52.5],[-291,-54],[-289.6,-61.8],[-298.2,-68.7],[-293.1,-75.4],[-338.3,-112.8],[-341.9,-112],[-338.7,-68.4],[-340.8,-73.4],[-349.1,-115.4],[-355.9,-112.7],[-371.4,-29.2]];
function anjo(G,M){const y=91.2,R=ccw(ANJO),X=-320.2,Z=-64.4;G.hideAt(-333,-64);G.hideAt(X,Z);G.hideAt(-288.4,-60.2);(G.roofs||=[]).push({ring:inset(R,.55),y});
  M.add({name:'Praça de Lisboa',x:-323,z:-66,r:52,near:130,vis:1200,y:0,*build(k,L){k.at().set(0xc9c5bb,PLASTER,.85).walls(R,83,y+.25);const I=inset(R,.55);for(let i=0;i<R.length;i++){const j=(i+1)%R.length;k.quad([R[i][0],y+.25,R[i][1]],[I[i][0],y+.25,I[i][1]],[I[j][0],y+.25,I[j][1]],[R[j][0],y+.25,R[j][1]])}yield;
    // shop windows where the wall is a storey high, rust red rail along the edge
    for(let i=0;i<R.length;i++){const b=R[i],a=R[(i+1)%R.length],l=len(a,b);if(l<4)continue;const w=turn(a,b),n=Math.max(1,Math.round(l/4.2));for(let j=0;j<n;j++){const p=mid(a,b,(j+.5)/n),g=G.world.heightAt(p[0]+Math.sin(w),p[1]+Math.cos(w));if(y-g<3)continue;const h=Math.min(3.1,y-g-.9);k.at(p[0],g,p[1],w).set(j%3?0x77664a:0x3a4044,PLAIN,.1).box(0,.25+h/2,.05,l/n/2-.12,h/2,.04,'').set(0x5b6063,PLAIN,.4,.5).box(l/n/2-.06,.25+h/2,.1,.05,h/2,.08,'').box(0,.3+h,.1,l/n/2,.06,.08,'')}
      k.at(...[mid(a,b)].flatMap(p=>[p[0],y,p[1]]),w).set(0xa4502c,PLAIN,.7);const m=Math.round(l/(L?.5:1.6));for(let j=0;j<=m;j++)k.box((j/m-.5)*l,.62,-.9,.035,.42,.035,'');k.box(0,1.02,-.9,l/2,.03,.04,'')}
    yield;k.at(X,y,Z).set(0xe9e6de,PLASTER,.7).lathe(0,0,[[3.3,-.2],[3.3,2.9]],L?24:12);for(let i=0;i<8;i++){const a=i/8*TAU;k.set(GLASS,PLAIN,.1).box(Math.sin(a)*3.28,1.4,Math.cos(a)*3.28,.7,1.1,.7)}
    const n=L?36:18,Q=(r,h,e)=>Array.from({length:n*2},(_,i)=>{const a=i/(n*2)*TAU;return[Math.cos(a)*r,h+(i%2?e:-e),Math.sin(a)*r]}),A=Q(6.4,3.15,.16),B=Q(2.3,3.7,.05);k.set(0xf1eee6,PLASTER,.75);for(let i=0;i<n*2;i++){const j=(i+1)%(n*2);k.quad(A[j],A[i],B[i],B[j]).quad(A[i],A[j],[B[j][0],B[j][1]-.2,B[j][2]],[B[i][0],B[i][1]-.2,B[i][2]])}k.set(0x565b5e,PLAIN,.5).lathe(0,0,[[2.35,3.66],[2.2,3.86],[0,3.9]],L?24:12);k.at()}});ring(G,ANJO,83,y+1)}
/** Armazéns Cunhas (1936): cream shop front with four grey fins and a peacock. */
function cunhas(G,M){const W=G.world,A=[-396.1,-197.3],B=[-381.6,-194.9],w=turn(A,B),m=mid(A,B),l=len(A,B)/2,y=W.heightAt(m[0]+Math.sin(w)*1.5,m[1]+Math.cos(w)*1.5),C=0xead9ad,F=0x6f747a,h=14.8;
  M.add({name:'Armazéns Cunhas',x:m[0],z:m[1],r:9,near:90,vis:500,y:0,build(k,L){const T=(t,s,v,u=0,d=.55,b=.17)=>{k.at(m[0]+Math.sin(w)*d+Math.cos(w)*u,y+v,m[1]+Math.cos(w)*d-Math.sin(w)*u,w).text(t,s,.12,b);k.at(m[0],y,m[1],w)};k.at(m[0],y,m[1],w);
    k.set(C,PLASTER,.85).box(0,2.4,.2,l,2.9,.25).box(0,8.15,.3,l,.75,.35).box(0,11.35,.3,l,.75,.35).box(0,h+.35,.1,l,.45,.3).box(0,h+1.25,.1,3.3,1.3,.32);for(const u of[-l*.33,l*.33,-l+.3,l-.3])k.box(u,2.3,.5,.22,2.3,.1);
    k.set(GLASS,PLAIN,.08);for(const u of[-l*.66,0,l*.66])k.box(u,1.85,.5,l*.3,1.75,.04,'');k.set(0x24324c,PLAIN,.6).box(0,4.05,.52,l-.2,.35,.05,'');k.set(0x8b8f90,PLAIN,.6,.3).box(0,4.7,1.2,l+.5,.09,1.1,'').box(0,4.55,2.28,l+.5,.17,.05,'');
    k.set(F,PLAIN,.6);for(const u of[-l+1.7,-l+3.4,l-3.4,l-1.7])k.box(u,(6.9+h+1.7)/2,.75,.2,(h+1.7-6.9)/2,.42,'');
    k.set(0x4c5257,PLAIN,.6);T('VENDEMOS MAIS BARATO',.38,7.95,0,.68);T('ARMAZENS CUNHAS',.6,11.05,0,.68,.2);T('NOVIDADES',.55,h+1.75,0,.45);
    const V=(a,r,b=0)=>[Math.cos(a)*r,h-.25+Math.sin(a)*r*.9+b,.5];k.set(0x3f8f74,PLAIN,.45,.2);for(let i=0;i<=(L?18:9);i++){const a=i/(L?18:9)*Math.PI,p=V(a,1.55);k.tube([0,h-.25,.5],p,.03,.1,4);k.ball(p[0],p[1],.5,.13,.13,.06,6)}k.set(0x1f5c4c,PLAIN,.4,.2).ball(0,h+.05,.55,.2,.42,.14,8).ball(0,h+.55,.6,.12,.14,.1,7);
    k.set(0xb9b6ac,PLAIN,.6);for(const u of[-2.6,2.6])k.tube([u,h+2.4,0],[u,h+5.4,0],.05,.03,5);k.at()}})}
export async function init(G){const M=G.landmarks;if(!M)return;for(const f of[palaces,basin,theatre,majestic,misericordia,viaCatarina,bacellar,perola,anjo,cunhas]){try{f(G,M)}catch(e){console.error('avenida',f.name,e)}await 0}}
