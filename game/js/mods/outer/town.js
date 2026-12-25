// Across the city: the palace gardens dome, the concert hall, the Boavista column, the customs house, the stadium and Serralves.
import {PLASTER,GRANITE,ROOF,PLAIN,BOARD,rect,inset,hull,centre,ccw} from './kit.js';
import {F} from './feet.js';
import {ring,circle} from './gaia.js';
const TAU=Math.PI*2,STONE=0xaca69a,WHITE=0xece8de;
export function rosaMota(G,M){const W=G.world,x=-1256.5,z=-135.5,g=77.2;G.hideAt(x,z);
  M.add({name:'Rosa Mota',x,z,r:46,near:260,*build(k,L){const N=L?96:48,ribs=32,R=44.4;
    k.set(0x8f8d88,BOARD,.85).lathe(x,z,[[R,g-6],[R,g+.25],[R-2,g+.25]],N);
    // glazed ground floor behind a ring of slim concrete frames
    k.set(0xc9ccc8,PLAIN,.4).lathe(x,z,[[R-3.6,g],[R-3.6,g+5.6]],N,{win:[TAU*(R-3.6)/96,5.6,TAU*(R-3.6)/96*.88,4.7,1.1+.45*.9]});
    k.set(0xe6e4dc,PLASTER,.8).lathe(x,z,[[R-4,g+5.5],[R+.6,g+5.5],[R+.9,g+5.8],[R+.9,g+6.5],[R+.4,g+6.7],[R-5,g+7]],N);
    for(let i=0;i<ribs;i++){const a=(i+.5)/ribs*TAU,c=Math.cos(a),s=Math.sin(a);k.at(x+c*(R-.7),0,z+s*(R-.7),Math.PI/2-a).box(0,g+2.7,0,.28,2.9,.7,'yY');if(L)k.box(0,g+5.1,0,.8,.45,.7,'Y')}k.at();yield;
    // the shell: a flattened half ball in thirty two leaves
    const r0=40.6,y0=g+7,h=22.6,pt=(t,a,o=0)=>[x+Math.cos(a)*(r0+o)*Math.cos(t),y0+(h+o)*Math.sin(t),z+Math.sin(a)*(r0+o)*Math.cos(t)];
    const pr=[];const m=L?20:10;for(let i=0;i<=m;i++){const t=i/m*1.44;pr.push([r0*Math.cos(t),y0+h*Math.sin(t)])}k.set(0x7f9d8d,PLASTER,.62,.12).lathe(x,z,[[r0+.5,y0-.2],[r0+.5,y0+.7],[r0,y0+.8]],N).lathe(x,z,pr,N);yield;
    k.set(0x93ae9f,PLAIN,.6,.12);for(let i=0;i<ribs;i++){const a=(i+.5)/ribs*TAU,n=L?12:6;for(let j=0;j<n;j++)k.tube(pt(j/n*1.4,a,.05),pt((j+1)/n*1.4,a,.05),.34*(1-j/n*.6),.34*(1-(j+1)/n*.6),4);if(i%8===7)yield}
    // rows of round windows between the ribs
    const rows=L?[.12,.235,.35,.465,.58,.695,.81,.925]:[.18,.42,.66,.9];for(const t of rows){const rad=(L?.95:1.3)*(1-t*.42),n=L?12:7;for(let i=0;i<ribs;i++)for(const e of L?(t<.8?[-.23,.23]:[0]):(t<.8?[-.22,.22]:[0])){const a=(i+e)/ribs*TAU,C=pt(t,a,L?.1:.35),nn=[Math.cos(a)*Math.cos(t)/r0,Math.sin(t)/h,Math.sin(a)*Math.cos(t)/r0],l=Math.hypot(...nn),q=nn.map(v=>v/l),T=[-Math.sin(a),0,Math.cos(a)],B=[q[1]*T[2]-q[2]*T[1],q[2]*T[0]-q[0]*T[2],q[0]*T[1]-q[1]*T[0]],P=(r,o)=>Array.from({length:n},(_,j)=>{const w=j/n*TAU,c=Math.cos(w)*r,s=Math.sin(w)*r;return[0,1,2].map(d=>C[d]+q[d]*o+T[d]*c+B[d]*s)});if(L){k.set(0xa9beb2,PLAIN,.55,.1);k.face(P(rad*1.2,.0).reverse())}k.set(0x141c20,PLAIN,.08);k.face(P(rad,L?.05:0).reverse())}yield}
    const yt=y0+h*Math.sin(1.4);k.set(0xb9c4bd,PLAIN,.5,.2).lathe(x,z,[[7.4,yt-.6],[7.4,yt+.7],[6.8,yt+.9],[0,yt+1.3]],32);if(L){k.set(0x4a5452,PLAIN,.4,.6);for(let i=0;i<24;i++){const a=i/24*TAU,b=(i+1)/24*TAU,q=(a,y)=>[x+Math.cos(a)*6.9,yt+y,z+Math.sin(a)*6.9];k.tube(q(a,.8),q(a,2),.04,.04,4);k.tube(q(a,2),q(b,2),.05,.05,4)}}
    // entrance porch towards the avenue of the gardens
    k.at(x+13.5,0,z-42,Math.PI-.3).set(0xe6e4dc,PLASTER,.8).box(0,g+5.9,5,11,.35,5,'').box(-10,g+2.8,9,.4,3,.4).box(10,g+2.8,9,.4,3,.4).box(-3.3,g+2.8,9,.4,3,.4).box(3.3,g+2.8,9,.4,3,.4).set(0x141c20,PLAIN,.1).box(0,g+2.6,1.4,9.6,2.6,.3);k.at();
  }});circle(G,x,z,44.6,g-6,g+30);
  // the two iron fountains and low hedges of the garden by the gate
  const fy=(a,b)=>W.heightAt(a,b);M.add({name:'fountains',x:-1232,z:-263,r:40,near:150,vis:500,build(k,L){for(const[a,b]of[[-1264.2,-272.5],[-1203.7,-255.5]]){const y=fy(a,b);k.set(STONE,GRANITE,.9).lathe(a,b,[[5.4,y-1],[5.4,y+.55],[4.9,y+.55],[4.9,y+.1]],L?32:14);k.set(0x3f5a58,PLAIN,.12).lathe(a,b,[[4.9,y+.32],[0,y+.33]],L?32:14);k.set(0x2f3d36,PLAIN,.45,.6).lathe(a,b,[[.9,y],[.7,y+.7],[.3,y+1],[.25,y+1.7],[1.7,y+2.05],[1.75,y+2.2],[.3,y+2.1],[.2,y+3],[.9,y+3.25],[.95,y+3.35],[.15,y+3.3],[.12,y+4],[0,y+4.2]],L?20:8);if(L){for(let i=0;i<4;i++){const q=i/4*TAU;k.figure(a+Math.cos(q)*.75,y+.6,b+Math.sin(q)*.75,1.15,Math.PI/2-q)}k.set(0xdfe9ec,PLAIN,.15);for(let i=0;i<10;i++){const q=i/10*TAU,c=Math.cos(q),s=Math.sin(q);for(let j=0;j<4;j++){const f=u=>[a+c*(1.7+u*.7),y+2.15-u*u*1.8,b+s*(1.7+u*.7)];k.tube(f(j/4),f((j+1)/4),.035,.045,4)}}}}}});
  for(const[a,b]of[[-1264.2,-272.5],[-1203.7,-255.5]])circle(G,a,b,5.5,fy(a,b)-1,fy(a,b)+3)}
export function musica(G,M){const x=-1666.5,z=-1473,g=84.3;for(const p of[[-1668,-1472]])G.hideAt(...p);
  G.hideAt(-1621,-1478);G.hideAt(-1671,-1401.8);G.hideAt(-1684,-1514);G.hideAt(-1730,-1437);
  // The solid by eye from open photos (credits/houses.json): upright walls on the mapped outline, corners cut away underneath, one low corner in the north east.
  const A=[-1695.6,-1491.7],B=[-1706.9,-1459.4],C=[-1697.9,-1448],D=[-1642.8,-1444.5],E=[-1626.7,-1465],F=[-1642.4,-1498.4],N=[-1681.6,-1508.8],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),up=(p,h)=>[p[0],g+h,p[1]];
  /** Where the plane through three points meets the ground on the line from a to b. */
  const foot=(p,q,r,a,b)=>{const u=q.map((v,i)=>v-p[i]),w=r.map((v,i)=>v-p[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],h=s=>n[0]*(s[0]-p[0])+n[1]*(g-p[1])+n[2]*(s[1]-p[2]),s=h(a),e=h(b);return mix(a,b,s/(s-e))};
  const c0=mix(C,D,.4),d0=mix(C,D,.7),e0=foot(up(D,17),up(E,15.5),up(d0,0),E,F),b0=foot(up(C,25),up(B,20),up(c0,0),B,A),f0=mix(E,F,.86),f1=mix(F,N,.48),base=[A,b0,c0,d0,e0,f0,f1,N];
  const H=hull([...base.map(p=>up(p,0)),up(B,20),up(C,25),up(D,17),up(E,15.5),up(F,14),up(A,39),up(N,38),up(B,37),up(C,38),up(D,39),up(E,38),up(F,25)]);
  M.add({name:'Casa da Música',x,z,r:42,near:240,*build(k,L){
    k.set(0xeeece5,BOARD,.82);for(const f of H)if(f.n[1]>-.95)k.face(f.ring);yield;
    /** Glass on the wall from a to b (seen from outside, left to right), u0 to u1 along it: panes in rows and columns, folded where pleats is set. */
    const glass=(a,b,u0,u1,y0,y1,rows,cols,pleats)=>{const p=mix(a,b,(u0+u1)/2),l=Math.hypot(b[0]-a[0],b[1]-a[1])*(u1-u0)/2,h=(y1-y0)/2;k.at(p[0],g+(y0+y1)/2,p[1],Math.atan2(-(b[1]-a[1]),b[0]-a[0]));k.set(0x1d4650,PLAIN,.07,.2).box(0,0,.02,l,h,.08,'');k.set(0xc9cdc8,PLAIN,.45,.3);for(let j=0;j<=rows;j++)k.box(0,-h+2*h*j/rows,.12,l,.14,.1,'');if(!L)return;if(pleats){k.set(0x4d7f86,PLAIN,.1,.25);for(let u=-l+.5;u<l;u+=1.1)k.tube([u,-h,.12],[u,h,.12],.17,.17,4)}else for(let j=0;j<=cols;j++)k.box(-l+2*l*j/cols,0,.12,.07,h,.08,'')};
    glass(D,E,.02,.82,17.6,37.7,3,0,true);glass(B,C,.04,.97,26,36.6,2,0,true);glass(C,D,.66,.82,29.6,37.6,2,6);glass(N,A,.04,.97,22,33,3,0,true);glass(N,A,.14,.9,14.6,17.4,1,5);glass(N,A,.08,.8,8,10.6,1,8);glass(N,A,.2,.9,.5,3.4,1,5);glass(F,N,.42,.64,20,29.5,2,3);glass(C,D,.5,.6,.3,3.2,1,8);yield;
    // the glass slit beside the low corner, and the long window under the overhang towards the roundabout
    const o=.1,pane=(q,n,rows,cols)=>{const P=(u,v,d)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v).map((c,i)=>c+n[i]*d);k.at();k.set(0x1d4650,PLAIN,.07,.2).face(q.map(p=>p.map((c,i)=>c+n[i]*o)));if(!L)return;k.set(0xc9cdc8,PLAIN,.45,.3);for(let i=0;i<=cols;i++)k.tube(P(i/cols,0,o),P(i/cols,1,o),.07,.07,4);for(let j=0;j<=rows;j++)k.tube(P(0,j/rows,o),P(1,j/rows,o),.09,.09,4)};
    const s=Math.hypot(F[0]-E[0],F[1]-E[1]),ne=[-(F[1]-E[1])/s,0,(F[0]-E[0])/s],q=mix(E,F,.72);pane([up(q,3),up(F,14),up(F,24.6),up(q,28.3)],ne,6,3);
    const a=[up(d0,0),up(e0,0),up(E,15.5),up(D,17)],at=(u,v)=>mix(mix(a[0],a[1],u),mix(a[3],a[2],u),v),U=a[1].map((v,i)=>v-a[0][i]),V=a[3].map((v,i)=>v-a[0][i]);let n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];const w=Math.hypot(...n)*(n[1]>0?-1:1);n=n.map(v=>v/w);pane([at(.1,.03),at(.9,.03),at(.9,.44),at(.1,.44)],n,2,12);yield;
    // the wide stair that climbs from the travertine plaza into the building
    k.at(-1670.5,g,-1446.4,.06);k.set(0x20262a,PLAIN,.2).box(0,7.4,-.75,4.2,2.5,1);k.set(0xd8d4ca,BOARD,.8);const m=L?26:8;for(let i=0;i<m;i++){const h=5*(i+1)/m;k.box(0,h-.35-.0,9.6-i*(9.6/m),4,.35,4.8/m+.05,'y')}for(const s of[-1,1])k.face([[s*4.1,.2,9.8],[s*4.1,1,9.8],[s*4.1,6.2,0],[s*4.1,4.4,0]]).face([[s*4.35,.2,9.8],[s*4.35,1,9.8],[s*4.35,6.2,0],[s*4.35,4.4,0]].reverse()).quad([s*4.1,1,9.8],[s*4.35,1,9.8],[s*4.35,6.2,0],[s*4.1,6.2,0]);k.at();
    // the metro canopy in the middle of the avenue
    k.at(-1672,0,-1402.3,-.21).set(0xe8e8e4,PLAIN,.4).box(0,g+5.1,0,19,.16,2.6,'');k.set(0x6d7377,PLAIN,.4,.5);for(let i=-3;i<=3;i++)k.tube([i*5.6,g,0],[i*5.6,g+5,0],.16,.16,8);k.at()
  }});ring(G,ccw(base),g-2,g+40);G.world.addWall(-1673.4,-1449,-1672.4,-1439,g-2,g+6);G.world.addWall(-1664.6,-1449,-1663.6,-1439,g-2,g+6);G.world.addWall(-1672.4,-1439,-1663.6,-1439,g-2,g+6)}
function size(R){let n=[0,0,0];for(let i=1;i+1<R.length;i++){const a=R[i].map((v,j)=>v-R[0][j]),b=R[i+1].map((v,j)=>v-R[0][j]);n[0]+=a[1]*b[2]-a[2]*b[1];n[1]+=a[2]*b[0]-a[0]*b[2];n[2]+=a[0]*b[1]-a[1]*b[0]}return Math.hypot(...n)/2}
export function column(G,M){const x=-1531,z=-1368,g=87;
  M.add({name:'Boavista column',x,z,r:14,near:260,*build(k,L){const N=L?28:12,BR=0x5d6f60;
    k.set(STONE,GRANITE,.9);for(let i=0;i<5;i++)k.lathe(x,z,[[13-i*.75,g-1.5+i*.34],[13-i*.75,g+.34+i*.34],[12.2-i*.75,g+.34+i*.34]],8,{a0:Math.PI/8,a1:Math.PI/8+TAU});const y=g+1.7;k.lathe(x,z,[[9.4,y-.3],[0,y]],8,{a0:Math.PI/8,a1:Math.PI/8+TAU});
    k.at(x,0,z,.35);k.box(0,y+1.1,0,4.8,1.1,4.8).box(0,y+2.35,0,4.4,.15,4.4).box(0,y+5.4,0,3.3,3,3.3).box(0,y+8.55,0,3.9,.3,3.9,'').box(0,y+9,0,3.5,.25,3.5);
    for(let s=0;s<4;s++){const q=.35+s*Math.PI/2;k.at(x,0,z,q).set(STONE,GRANITE,.9).box(0,y+5.2,3.4,1.9,2.2,.12);k.set(BR,PLAIN,.55,.35).box(0,y+5.2,3.5,1.5,1.8,.08)}
    // shaft in drums, swelling a little, a wreath at its foot
    k.at().set(STONE,GRANITE,.85).lathe(x,z,[[2.7,y+9.2],[2.7,y+9.9],[2.25,y+10.3],[2,y+10.6],[2.02,y+16],[1.95,y+22],[1.75,y+30],[1.72,y+30.4]],N);k.lathe(x,z,[[1.72,y+30.3],[2,y+30.6],[2,y+30.9],[1.8,y+31.1],[2.5,y+32.4],[2.7,y+32.5]],N);k.at(x,0,z,.35).box(0,y+32.8,0,2.75,.35,2.75,'').at();for(const h of[13.4,19.5,25.6])k.lathe(x,z,[[2.05,y+h],[2.14,y+h+.1],[2.14,y+h+.5],[2.05,y+h+.6]],N);
    yield;
    // on top: the lion of the allies crushes the eagle of the empire
    const Y=y+33.15;k.at(x,Y,z,.35-Math.PI*.5,1.35).set(BR,PLAIN,.55,.35);const s=L?12:7;k.ball(-.2,.45,0,1.6,.5,1.1,s);// rock and eagle
    k.ball(.7,.75,.1,.85,.4,.45,s,[0,0,.2]).ball(1.7,.95,.1,.28,.24,.22,s).tube([1.9,.95,.1],[2.15,.8,.1],.12,.02,5);for(const e of[-1,1]){k.ball(.5,.75,e*1.25,.65,.13,1.15,s,[e*.35,0,0]);k.ball(.1,.45,e*1.9,.5,.1,.6,s,[e*.8,0,0])}
    k.ball(-.55,2.1,0,1.35,.62,.55,s,[0,0,.16]).ball(.5,2.45,0,.8,.82,.68,s).ball(1.1,2.95,0,.52,.52,.48,s).ball(1.55,2.82,0,.3,.24,.26,s);for(const e of[-1,1]){k.ball(1.02,3.35,e*.32,.13,.16,.1,5);k.tube([.75,2.1,e*.38],[1.05,1.15,e*.42],.27,.17,6).tube([1.05,1.15,e*.42],[1.4,1.05,e*.42],.18,.14,6);k.ball(-1.5,1.7,e*.4,.5,.6,.26,s);k.tube([-1.4,1.4,e*.42],[-1.75,.75,e*.44],.24,.15,6).tube([-1.75,.75,e*.44],[-1.35,.65,e*.44],.16,.13,6)}k.tube([-1.75,2,0],[-2.4,1.8,.1],.11,.09,5).tube([-2.4,1.8,.1],[-2.6,1.1,.2],.09,.08,5).ball(-2.6,.95,.2,.16,.26,.16,5);k.at();yield;
    // bronze crowds round the foot: soldiers, guns, townspeople
    k.set(BR,PLAIN,.55,.35);const rnd=(i)=>{const v=Math.sin(i*127.1)*43758.5;return v-Math.floor(v)};for(let f=0;f<4;f++){const q=.35+f*Math.PI/2;k.at(x,y,z,q);k.set(STONE,GRANITE,.95).box(0,.9,5,2.9,.9,1.6).box(-.2,2,4.7,2.2,.6,1.1).box(.3,2.9,4.5,1.2,.5,.8);k.set(BR,PLAIN,.55,.35);if(L){for(let i=0;i<8;i++){const u=-2.7+i*.77,h=i===4?1.6:0;k.figure(u,2.2+h*.75+rnd(i+f)*.7-Math.abs(u)*.35,5.6-h*.35-rnd(i*3+f)*.6,1.9,(rnd(i+f*9)-.5)*1.4,i===4||i===1)}
        if(f%2===0){k.tube([.6,2.7,6.4],[2.6,3.2,7.2],.24,.16,10,true);for(const e of[-.5,.5])k.tube([1+e*.2,2.5,6.5+e],[1+e*.2+.02,2.5,6.5+e*1.2],.7,.7,12,true)}else{k.ball(0,3.5,6.4,1.1,.42,.4,10,[0,.3,.2]).ball(1.2,4,6.7,.42,.24,.2,8).tube([.8,3.7,6.6],[1.3,4.05,6.7],.24,.16,6)}
        k.tube([.4,3.4,5.2],[.7,7.4,5],.06,.05,5);k.quad([.7,7.3,5],[2.1,7,5.4],[2,6,5.5],[.62,6.2,5]) }else k.ball(0,3,5.5,2.4,1.7,.8,6);if(f%2)yield}k.at()
  }});circle(G,x,z,12.6,g-2,g+6)}
const RUB=12;
export function alfandega(G,M){const W=G.world;for(const k of['alf_c','alf_w','alf_e','alf_e2']){for(const p of F[k].hide)G.hideAt(...p);ring(G,F[k].p[0],0,20)}
  M.add({name:'Alfândega',x:-901,z:284,r:90,near:210,*build(k,L){const D=[.768,.64],STO=0xd6cbb2;const y0=(x,z)=>Math.min(W.heightAt(x,z)-1.5,4);
    const part=function*(key,e,fl,n,o={}){const p=F[key].p[0],g=5.6;k.set(STONE,GRANITE,.9).walls(p,y0,g+.9);k.set(STO,PLASTER,.92).walls(p,g+.9,e,{floors:fl,bay:4.1,w:1.5,h:2.9,base:.2,top:.9,arch:true,v:.42,style:0,ground:{w:1.9,h:3.3,v:.1},...o});yield;k.set(STONE,GRANITE,.88).band(p,e-.7,e-.35,.25).band(p,e-.35,e+.1,.6);if(L)for(let f=1;f<fl;f++)k.band(p,g+1.1+(e-g-2)*f/fl-.12,g+1.1+(e-g-2)*f/fl+.12,.14);k.walls(p,e+.1,e+.95).walls(inset(p,.35).reverse(),e+.1,e+.95);yield;
      k.ridges(inset(p,.9),e+.2,D,n,2.7,{roofCol:0xd8bba6,eave:0});yield;
      if(L){const q=ccw(p);k.set(STONE,GRANITE,.88);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<14)continue;const m=Math.round(l/12.3),yaw=Math.atan2(-(a[1]-b[1]),a[0]-b[0]);for(let j=0;j<=m;j++){const t=Math.min(.99,Math.max(.01,j/m));k.at(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t,yaw).box(0,(g+e)/2,.06,.42,(e-g)/2,.14,'yz').box(0,e+.7,0,.5,.55,.5)}k.at();if(i%2)yield}}};
    yield*part('alf_w',15.4,2,4);yield*part('alf_e',15.4,2,4);yield*part('alf_e2',15.4,2,3);yield*part('alf_c',20.4,3,4);
    // pediments on the river and on the street
    for(const[px,pz,yw]of[[-921.4,300.9,Math.atan2(-.64,.768)],[-884.7,257.7,Math.atan2(-.64,.768)+Math.PI]]){k.at(px,0,pz,yw).set(STONE,GRANITE,.88).box(0,13,.5,9,7.4,.5,'yz').box(0,20.7,.6,9.8,.4,1.1,'z').face([[-9.8,21.1,1.6],[9.8,21.1,1.6],[0,25,1.6]]).quad([-9.8,21.1,1.7],[0,25,1.7],[0,25,-1.4],[-9.8,21.1,-1.4]).quad([0,25,1.7],[9.8,21.1,1.7],[9.8,21.1,-1.4],[0,25,-1.4]).face([[9.8,21.1,-1.4],[-9.8,21.1,-1.4],[0,25,-1.4]]);k.set(STO,PLASTER,.92).wall([-7.4,1.03],[7.4,1.03],6.5,20.2,{floors:3,bay:4.6,w:2,h:3.3,base:.1,top:.8,arch:true,v:.35,style:0,margin:.5,ground:{style:3,h:3.7,w:2.3,v:0}});if(L){k.set(STONE,GRANITE,.88);for(const u of[-7.8,-2.55,2.55,7.8])k.box(u,13,1.1,.5,7.3,.25,'yz')}}k.at()
  }})}
export function stadium(G,M){const W=G.world,x=2280.4,z=-1795,g=122.6;for(const p of [[2239.3,-1893.0],[2240.3,-1700.1],[2321.4,-1700.9],[2320.4,-1893.8],[2360.3,-1796.3],[2149.6,-1793.9],[2173.3,-1795.9],[2387.4,-1797.1],[-5278.8,-377.3],[233.7,823.8],[233.6,823.7],[233.7,823.8],[233.6,823.9]])G.hideAt(...p); // every part the map draws of these buildings
  
  const ax=.1,ca=Math.cos(ax),sa=Math.sin(ax);
  M.add({name:'Estádio do Dragão',x,z,r:141,near:200,*build(k,L){const n=L?108:54,WH=0xf0f1f0;
    // a point at angle a on a rounded box a×b with roundness e
    const se=(t,A,B,e)=>{const c=Math.cos(t),s=Math.sin(t),r=1/Math.pow(Math.pow(Math.abs(c)/A,e)+Math.pow(Math.abs(s)/B,e),1/e),u=c*r,v=s*r;return[x+u*ca-v*sa,z+u*sa+v*ca]};
    const loop=(A,B,e,y)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU,p=se(t,A,B,e);return[p[0],typeof y==='function'?y(t):y,p[1]]});
    const ew=t=>Math.pow(Math.abs(Math.cos(t)),1.3);
    // podium and concourse
    k.set(0xc2c0ba,BOARD,.85).lathe(x,z,[[141,96],[141,g-.2],[141.6,g],[141.6,g+1.1],[141.2,g+1.1],[141.2,g+.1],[112,g+.1]],n);k.set(0x3d5e86,PLAIN,.2,.2).lathe(x,z,[[141.15,g-6.4],[141.15,g-1.6]],n,{win:[TAU*141.15/n/2,4.8,TAU*141.15/n/2*.9,4.2,1.1+.45*.9]});yield;
    const gl=134;k.set(0xbfc7cc,PLAIN,.3).lathe(x,z,[[gl-8,g+.1],[gl-8,g+6]],n,{win:[TAU*(gl-8)/n/2,5.9,TAU*(gl-8)/n/2*.86,5,1.1+.45*.9]});
    // pitch
    const pg=g+.5,PT=(u,v,y)=>[x+u*ca-v*sa,y,z+u*sa+v*ca];for(let i=0;i<12;i++){k.set(i&1?0x2f6b2c:0x3a7a34,PLAIN,.95);const a=-52.5+i*8.75;k.quad(PT(-34,a+8.75,pg),PT(34,a+8.75,pg),PT(34,a,pg),PT(-34,a,pg))}k.set(0x8a8f92,PLAIN,.9);const W0=(a,b,c,d,y,col)=>{k.set(col,PLAIN,.8).quad(PT(a,d,y),PT(b,d,y),PT(b,c,y),PT(a,c,y))};W0(-44,44,-64,64,pg-.12,0x4c5257);for(const s of[-1,1]){W0(s*34-.12,s*34+.12,-52.5,52.5,pg+.05,0xf4f4f0);W0(-34,34,s*52.5-.12,s*52.5+.12,pg+.05,0xf4f4f0);W0(-20,20,s*36-.12,s*36+.12,pg+.05,0xf4f4f0)}W0(-34,34,-.12,.12,pg+.05,0xf4f4f0);yield;
    // lower and upper stands with rows of blue seats
    const st=(A0,B0,A1,B1,y0,y1,rows,e0,e1)=>{let P=loop(A0,B0,e0,y0);for(let i=1;i<=rows;i++){const f=i/rows,m=(a,b)=>a+(b-a)*f,yy=t=>{const a=typeof y0==='function'?y0(t):y0,b=typeof y1==='function'?y1(t):y1;return a+(b-a)*f},yp=t=>{const a=typeof y0==='function'?y0(t):y0,b=typeof y1==='function'?y1(t):y1;return a+(b-a)*(i-1)/rows};const A=loop(m(A0,A1),m(B0,B1),m(e0,e1),yp),B=loop(m(A0,A1),m(B0,B1),m(e0,e1),yy);k.set(i%7===3?0xe9ecef:0x1f4d9c,PLAIN,.6);k.skin([P,A]);k.set(0x7f868c,PLAIN,.8).skin([A,B]);P=B}return P};
    st(42,62,82,96,g+1.6,g+10,L?12:3,5,3);yield;const U=t=>g+13+13.5*ew(t)+3*(1-ew(t)),top=st(84,98,114,120,g+12.4,U,L?12:3,3,2.3);yield;
    k.set(0xd3d3cf,BOARD,.85).skin([loop(114,120,2.3,U),loop(114.4,120.4,2.3,t=>U(t)+1.4),loop(115,121,2.3,t=>U(t)+1.4),loop(115,121,2.3,t=>U(t)-.5),loop(92,104,2.6,g+10.5)]);yield;
    // hanging roof: a long wave, high over the main stands
    const ro=t=>g+25+6.5*ew(t),ri=t=>g+27+5*ew(t);k.set(WH,PLAIN,.45,.1).skin([loop(137,137,2,t=>ro(t)-1.3),loop(137.6,137.6,2,ro),loop(100,108,2.4,t=>ro(t)+2.6),loop(66,84,3.2,t=>ri(t)+1),loop(66,84,3.2,t=>ri(t)-.8)]);k.set(0xcfd6da,PLAIN,.6).skin([loop(66,84,3.2,t=>ri(t)-.8),loop(100,108,2.4,t=>ro(t)+.6),loop(137,137,2,t=>ro(t)-1.3)]);yield;
    k.set(WH,PLAIN,.4,.2);const m=36;for(let i=0;i<m;i++){const t=(i+.5)/m*TAU,p=se(t,137,137,2),b=se(t+.045,134,134,2),b2=se(t-.045,134,134,2),q=se(t,100,108,2.4),c=[p[0],ro(t)-1.1,p[1]];k.tube([b[0],g,b[1]],c,.42,.3,L?7:4).tube([b2[0],g,b2[1]],c,.42,.3,L?7:4);if(L){const v=se(t,66,84,3.2);k.tube([p[0],ro(t)+.2,p[1]],[q[0],ro(t)+5,q[1]],.28,.28,5).tube([q[0],ro(t)+5,q[1]],[v[0],ri(t)+1.2,v[1]],.26,.22,5).tube([q[0],ro(t)+2.6,q[1]],[q[0],ro(t)+5,q[1]],.16,.16,4)}if(i%9===8)yield}
    k.set(0x2456a6,PLAIN,.4).skin([loop(137.7,137.7,2,t=>ro(t)-1.25),loop(137.75,137.75,2,t=>ro(t)-.55)]);
  }});circle(G,x,z,141.2,90,g+1.2,64);circle(G,x,z,126,g,g+30,64)}
export function serralves(G,M){const W=G.world;for(const k of['serralves','museu','siza']){for(const p of F[k].hide)G.hideAt(...p);for(const r of F[k].p)ring(G,r,W.heightAt(...r[0])-4,W.heightAt(...r[0])+10)}
  const PK=0xdd9a92;M.add({name:'Casa de Serralves',x:-3812,z:-1540,r:30,near:170,vis:2200,*build(k,L){const p=F.serralves.p[0],e=76.6,win={floors:2,bay:3.6,w:1.7,h:3,base:1.6,top:1.3,style:1,v:.4};
    k.set(0xb9aca4,GRANITE,.9).walls(p,(x,z)=>W.heightAt(x,z)-1,68.3);k.set(PK,PLASTER,.9).walls(p,68.3,e,win);k.set(0xe6b5ab,PLASTER,.9).band(p,e-.1,e+.35,.28);if(L)k.band(p,72.1,72.3,.12);k.set(0xb7a59c,PLAIN,.95).lid(p,e+.1);yield;
    const yw=-.24+Math.PI*0;k.at(-3816,0,-1562.5,-.23).set(PK,PLASTER,.9);k.box(0,e+1.7,0,12.5,1.8,5).set(0xe6b5ab,PLASTER,.9).box(0,e+3.55,0,12.9,.18,5.4,'').set(PK,PLASTER,.9).wall([-11.5,5.04],[11.5,5.04],e+.3,e+3.3,{floors:1,bay:2.6,w:1.7,h:1.8,style:1});
    // garden front: curved bay with tall lights and a terrace
    k.at(-3816.2,0,-1543,-.23).set(PK,PLASTER,.9).lathe(0,-1,[[3.9,66],[3.9,e+.4]],20,{a0:0,a1:Math.PI,win:null}).set(0x2a3033,PLAIN,.1);for(let i=0;i<7;i++){const a=(i+.5)/7*Math.PI;k.box(Math.cos(a)*3.8,72,-1+Math.sin(a)*3.8,.42,3,.2)}k.set(0xe6b5ab,PLASTER,.9).lathe(0,-1,[[4.2,e+.1],[4.2,e+.5],[0,e+.6]],20,{a0:0,a1:Math.PI});k.set(STONE,GRANITE,.9).box(0,66,6,14,.35,6.5);k.at();yield;
    // clipped hedges and cones beside the long water
    const A=[-3829.5,-1502],B=[-3845.5,-1431],d=[(B[0]-A[0])/72.8,(B[1]-A[1])/72.8],nx=-d[1],nz=d[0],yaw=Math.atan2(-d[1],d[0]);k.set(0x31452a,RUB,1);for(let i=0;i<9;i++)for(const s of[-1,1]){const t=4+i*8,c=[A[0]+d[0]*t+nx*s*17.5,A[1]+d[1]*t+nz*s*17.5],y=W.heightAt(...c);k.at(c[0],y,c[1],yaw).box(0,.55,0,3.5,.75,.55);const q=[A[0]+d[0]*t+nx*s*8.5,A[1]+d[1]*t+nz*s*8.5],w=W.heightAt(...q);if(L){k.at(q[0],w,q[1],yaw).box(0,.2,0,3.2,.35,.35);k.at().lathe(c[0]-d[0]*4,c[1]-d[1]*4,[[1,W.heightAt(...c)],[.9,W.heightAt(...c)+.4],[.05,W.heightAt(...c)+2.6]],8)}}k.at()
  }});
  M.add({name:'Museu de Serralves',x:-4070,z:-1470,r:60,near:120,vis:1800,build(k,L){for(const key of['museu','siza'])for(const p of F[key].p){let hi=-99;for(const q of p)hi=Math.max(hi,W.heightAt(...q));const e=hi+(key==='siza'?8.5:6.5);k.set(0xb7b3ab,GRANITE,.9).walls(p,(x,z)=>W.heightAt(x,z)-1,hi+.7);k.set(0xf2f0ea,PLASTER,.92).walls(p,hi+.7,e,{floors:1,bay:14,w:3.4,h:1.5,base:.6,top:2.2,style:1});k.set(0xd8d6d0,PLAIN,.8).band(p,e-.05,e+.12,.08);k.set(0xc9c5bc,PLAIN,.95).lid(p,e)}}});
}
