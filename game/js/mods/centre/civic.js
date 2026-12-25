// Station, town hall, stock exchange, markets, university and the famous bookshop.
import {M,Kit,mk,stage,chsq,oct,vane,block,rows,under,steps,pic} from './parts.js';
import {merlons} from './se.js';
const PI=Math.PI;
const lead=(x,y,w,h,q={})=>({x,y,w,h,kind:'lead',frame:.25,p:.14,...q}),sash=(x,y,w,h,q={})=>({x,y,w,h,frame:.24,p:.12,...q});
/** slate mansard with a flat top, following a plan */
const mansard=(K,p,y,h=3.6,d=1.7,m=M.slate)=>{K.use(m,()=>{K.sweep(p,[[.25,y],[.05,y+.5],[-d*.55,y+h*.72],[-d,y+h]])});const n=p.length,q=p.map((b,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz);ux/=lu;uz/=lu;vx/=lv;vz/=lv;const k=Math.max(.4,1+ux*vx+uz*vz);return[b[0]+(uz+vz)/k*d,b[1]-(ux+vx)/k*d]});K.use(M.lead,()=>{K.cap(q,y+h);K.fine(()=>K.band(q,y+h-.1,.25,.12))})};
const dormer=(K,x,y,z,w=1.5,h=2)=>{K.use(M.carved,()=>{K.plate([[x-w/2-.3,y],[x+w/2+.3,y],...Kit.shape({x,y,w:w+.6,h:h+.3,top:'round'}).slice(2)],[Kit.shape({x,y:y+.35,w:w*.7,h:h-.4,top:'round'})],z-1.6,z)});K.use(M.glass,()=>K.box(x-w*.36,x+w*.36,y+.3,y+h,z-.3,z-.2,'bdu'))};

export function bento(K,L,H,o){const g=M.graniteW,t=M.carvedW,f=1.3,C0=15.6,C1=57.3,c=(C0+C1)/2,z=1.8,top=15.2;
  // ---- the middle: five tall bays, the three inner ones open into the hall
  K.at(0,0,z,0,()=>{const b=5.9,ops=[];for(let i=-2;i<=2;i++){ops.push(Math.abs(i)<2?{x:c+i*b,y:f,w:3.1,h:4.5,top:'seg',kind:'void',frame:.35,p:.18}:sash(c+i*b,f+.9,2.6,3.4,{top:'seg',cols:3,frame:.3}));ops.push(lead(c+i*b,7.9,3.1,5.2,{top:'round',cols:4,bars:6,frame:.35,p:.18,key:1}))}
    K.use(g,()=>K.facade(29.8,top,ops,{x0:c-14.9,y0:-3,depth:.75,back:true}));
    K.use(t,()=>{for(let i=-3;i<=3;i++){const x=c+(i-(i>0?.5:i<0?-.5:0))*b;if(i)K.pilaster(x,.9,f,13.9,.3,0,'ionic')}for(const x of[c-14.5,c+14.5])K.pilaster(x,.8,f,13.9,.3,0,'ionic');K.cornice([[c-14.9,0],[c+14.9,0]],14.1,.7,1.1,false);K.box(c-14.9,c+14.9,6.7,7.1,0,.2,'b');K.at(0,0,-.4,0,()=>K.balustrade(c-14.8,c+14.8,15.3,0,1.15,2.95));K.plate(Kit.shape({x:c,y:15.3,w:5,h:3.2,top:'seg'}),[],-.7,.1);K.shield(c,17,.1,1.25);for(const s of[-1,1])K.urn(c+s*3.2,16.4,-.3,1.2)});
    K.use(M.iron,()=>{K.box(c-9.6,c+9.6,6.1,6.25,0,2.3,'b');K.fine(()=>{for(let i=0;i<=24;i++)K.box(c-9.6+i*.8-.03,c-9.6+i*.8+.03,6.25,6.5,2.2,2.28,'')})});K.use(M.glassB,()=>K.box(c-9.5,c+9.5,6.25,6.27,.05,2.2,'dblr'));
    K.use(M.granite,()=>{K.box(C0,C1,-3,f,-.8,.02,'bd');for(let i=0;i<9;i++)K.box(c-10-(9-i)*.3,c+10+(9-i)*.3,-3,f-.17*i-.0,0,.38*(i+1),'bd')});
    // ---- clock towers
    for(const s of[-1,1]){const x=c+s*17.85;K.at(x,0,-2.9,0,()=>{const h=2.95;K.use(g,()=>{stage(K,h,.25,-3,16.2,i=>i===2?[]:[sash(0,f+.9,1.7,3.2,{top:'seg',cols:3}),lead(0,8.2,1.8,4.4,{top:'round',hood:'seg',cols:3})],{trim:t});stage(K,h-.12,.3,16.2,21.8,i=>[],{trim:t})});
      K.use(t,()=>{K.cornice(chsq(h,.25),14.1,.7,1.1);for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>{K.at(0,0,h-.12,0,()=>{for(const q of[-1,1])K.pilaster(q*2.1,.6,16.3,20.9,.2);K.clock(0,18.9,0,1.15);K.fine(()=>K.shield(0,21,.2,.5))});K.urn(h-.1,21.9,h-.1,1.1);K.pediment(0,3.2,21.6,1,h-.2,.5,'seg')});K.cornice(chsq(h-.12,.3),20.9,.55,.85)});
      K.use(M.slate,()=>K.lathe(0,0,[[3.7,21.8],[3.45,22.6],[2.9,24],[2.2,25.1],[1.2,25.9],[1.1,26.1]],4,{a0:PI/4,a1:PI/4+2*PI}));K.use(t,()=>K.lathe(0,0,[[1,26],[1,27.6],[1.25,27.7],[.6,28.5],[0,28.9]],8));vane(K,0,28.7,0,1.9)})}});
  // ---- the hall: blue tiles on every wall
  const x0=C0+.35,x1=C1-.35,zb=-14.3,zf=z-.8,A=9;
  K.at(0,f+1.6,zb,0,()=>K.plate([[x0,0],[x1,0],[x1,A],[x0,A]],[],-.1,0,{edge:false,art:pic('bento',2048,900,[0,0,2048,442],x0,0,x1,A)}));
  K.wall(x0,zf,x0,zb,0,l=>0);
  K.wall(x0,zb,x0,zf,0,l=>0);
  K.at(x0,f+1.6,zf,PI/2,()=>K.plate([[0,0],[zf-zb,0],[zf-zb,A],[0,A]],[],-.1,0,{edge:false,art:pic('bento',2048,900,[0,450,815,892],0,0,zf-zb,A)}));
  K.at(x1,f+1.6,zb,-PI/2,()=>K.plate([[0,0],[zf-zb,0],[zf-zb,A],[0,A]],[],-.1,0,{edge:false,art:pic('bento',2048,900,[835,450,1650,892],0,0,zf-zb,A)}));
  K.use(M.carvedW,()=>{K.at(0,0,zb,0,()=>{K.box(x0,x1,f,f+1.6,-.1,.12,'bd');K.box(x0,x1,f+1.6+A,14,-.1,.1,'bd');for(let i=-2;i<=2;i+=2){K.use(M.green,()=>K.box(c+i*6-1.4,c+i*6+1.4,f,f+3.3,0,.14,'bd'));K.box(c+i*6-1.7,c+i*6+1.7,f+3.3,f+3.65,0,.25,'b')}});for(const[x,s]of[[x0,1],[x1,-1]]){K.box(Math.min(x,x+s*.1),Math.max(x,x+s*.1),f,f+1.6,zb,zf,'d');K.box(Math.min(x,x+s*.1),Math.max(x,x+s*.1),f+1.6+A,14,zb,zf,'d')}});
  K.use(mk(3,0xb8ae9c,.6),()=>K.face([x0,f,zf],[x1,f,zf],[x1,f,zb],[x0,f,zb]));K.use(M.cream,()=>{K.face([x0,13.7,zb],[x1,13.7,zb],[x1,13.7,zf],[x0,13.7,zf]);for(let i=0;i<5;i++)K.box(x0+i*8.2+3.6,x0+i*8.2+4.1,13.3,13.7,zb,zf,'fbu')});
  K.use(g,()=>K.face([C1,-2,-15],[C0,-2,-15],[C0,14.9,-15],[C1,14.9,-15]));mansard(K,K.rect(C0+.1,C1-.1,-14.9,z-1.3),14.9,3.4,3);
  o.deck(c,f-1.5,z+4,c,f,z-.4,3);o.deck(x0+.3,f,-6.6,x1-.3,f,-6.6,7.4);
  // ---- corner houses
  for(const s of[0,1]){const p=s?K.rect(59.2,72.9,-41.8,0):K.rect(0,13.9,-41.8,0),a=s?C1:0;const q=s?[[C1,0],[72.9,0],[72.9,-41.8],[60.3,-41.8],[60.3,-15],[C1,-15]]:[[0,0],[C0,0],[C0,-15],[12.6,-15],[12.6,-41.8],[0,-41.8]];
    block(K,q,-3,14.4,(l,i)=>l<8?[]:rows(l,Math.round(l/3.9),[{y:2.6,w:1.7,h:3,top:'seg',kind:'sash',frame:.26},{y:7.2,w:1.5,h:3,kind:'sash',frame:.26,hood:'tri',sill:1},{y:11.2,w:1.4,h:2,kind:'sash',frame:.24,sill:1}]),{wall:g,trim:t,quoin:.8,plinth:2.2,cor:.6,depth:.4});K.use(t,()=>K.band(q,6.2,.35,.18));mansard(K,q,14.9,4.4,2);
    K.at(0,0,-.3,0,()=>{for(let i=0;i<3;i++)dormer(K,a+3+i*4.8,15.6,0)});K.at(s?72.6:.3,0,0,s?PI/2:-PI/2,()=>{for(let i=0;i<8;i++)dormer(K,s?3.2+i*5:-3.2-i*5,15.6,0)})}
  // ---- side wings along the tracks and iron roofs over the platforms
  for(const[a,b]of[[-2.2,12.2],[60,72.5]])for(let i=0;i<3;i++){const z1=-42-i*45.8,z0=z1-45.8;block(K,K.rect(a,b,z0,z1),-1,9.6+i*.5,(l)=>l>20?rows(l,11,[{y:5.6,w:1.5,h:2.6,top:'round',frame:.22}]):[],{wall:M.cream,trim:t,cor:.3});K.hip(a,b,z0,z1,9.9+i*.5,2.2)}
  for(let k=0;k<2;k++){const a=14+k*22.6,b=a+22.6;K.use(M.iron,()=>{for(const zz of[-15.5,-30,-45,-60,-75]){for(const x of[a+.3,b-.3])K.lathe(x,zz,[[.16,1],[.13,10.4]],6);K.face([a,10.4,zz],[b,10.4,zz],[(a+b)/2,14.4,zz]);K.face([b,10.4,zz],[a,10.4,zz],[(a+b)/2,14.4,zz])}});K.gable(a,b,-76,-15.2,10.5,4,'z',0,M.glassB);K.use(M.dark,()=>{K.face([a,10.45,-15.2],[a,10.45,-76],[(a+b)/2,14.4,-76],[(a+b)/2,14.4,-15.2]);K.face([b,10.45,-76],[b,10.45,-15.2],[(a+b)/2,14.4,-15.2],[(a+b)/2,14.4,-76])});K.use(M.iron,()=>K.fine(()=>{for(let i=0;i<=20;i++){const zz=-15.2-i*3.04;for(const s of[a,b])K.limb([s,10.55,zz],[(a+b)/2,14.55,zz],.05,.05,4)}}))}
  // what one bumps into: everything but the middle door
  const w=o.wall;w(0,0,C0,0);w(C0,0,C0,z);w(C0,z,c-1.5,z);w(c+1.5,z,C1,z);w(C1,z,C1,0);w(C1,0,72.9,0);w(72.9,0,75,-180);w(0,0,-2.5,-180);w(x0,zb,x1,zb);w(x0,zb,x0,zf);w(x1,zb,x1,zf);w(c-1.5,z,c-1.5,z-1);w(c+1.5,z,c+1.5,z-1)}

export function camara(K,L,H,o){const g=M.graniteW,t=M.marble,W=50,c=25.3;
  const lv=[{y:1.6,w:1.9,h:4.2,top:'round',kind:'sash',frame:.3,cols:2,key:1},{y:7.6,w:1.7,h:3.9,kind:'sash',frame:.3,hood:'tri'},{y:12.9,w:1.6,h:3.1,kind:'sash',frame:.26,hood:'flat',sill:1},{y:17.6,w:1.5,h:2.3,kind:'sash',frame:.24,sill:1}],p=[[0,0],[W,0],[57,-6],[40,-51],[10,-51],[-7,-6]];
  block(K,p,-3,21.4,(l,i)=>i===0?[...rows(19.2,5,lv),...rows(18.6,5,lv,31.4)]:l<12?rows(l,2,lv):rows(l,Math.round(l/4.2),lv),{wall:g,trim:M.carvedW,quoin:1,plinth:1.4,cor:.9,depth:.45});K.use(M.carvedW,()=>{K.band(p,6.3,.5,.3);K.fine(()=>{K.band(p,2.6,.12,.06);K.band(p,3.8,.12,.06);K.band(p,5,.12,.06)});
    for(let i=0;i<5;i++)for(const x of[i*3.84,31.4+i*3.72])K.pilaster(x+(x<20?.0:0)+.35,.8,6.9,20.6,.28,0,'corinth');for(const x of[19.2,W-.4])K.pilaster(x,.8,6.9,20.6,.28,0,'corinth')});
  K.at(0,0,0,0,()=>{for(const[a,b]of[[0,19.2],[31.4,W]])K.use(M.carvedW,()=>K.balustrade(a+.2,b-.2,22.5,.3,1.2,3.8))});for(const x of[...Array(5)].map((_,i)=>1.92+i*3.84))K.balcony(x,2.9,7.3);for(const x of[...Array(5)].map((_,i)=>31.4+1.86+i*3.72))K.balcony(x,2.9,7.3);
  mansard(K,p,22.3,5.4,3);K.at(0,0,-.6,0,()=>{for(let i=0;i<5;i++){dormer(K,1.92+i*3.84,23.4,0,1.7,2.6);dormer(K,33.26+i*3.72,23.4,0,1.7,2.6)}});
  // corner pavilions carry slate domes
  for(const x of[2.6,W-2.6])K.at(x,0,-3,0,()=>{K.use(M.carvedW,()=>{K.prism(K.rect(-2.9,2.9,-2.9,2.9),21,26,false);K.cornice(K.rect(-2.9,2.9,-2.9,2.9),25.4,.4,.6)});K.use(M.slate,()=>K.lathe(0,0,[[4.2,26],[4,27.6],[3,29.6],[1.4,31],[1,31.3]],4,{a0:PI/4,a1:PI/4+2*PI}));K.use(t,()=>K.ball(0,32,0,.7,8));vane(K,0,32.5,0,1.8)});
  // ---- the tower
  K.at(c,0,-4.4,0,()=>{const h=6.05;K.use(g,()=>stage(K,h,.5,-3,31,i=>i===0?[{x:0,y:.6,w:3.4,h:5.4,top:'round',kind:'door',col:M.iron,frame:.5,p:.3,d:.9,key:1},...[-3.9,3.9].map(x=>sash(x,1.8,1.5,3.2,{top:'round'})),...[-3.4,0,3.4].map(x=>sash(x,8,1.9,5,{top:'round',hood:x?0:'vol'})),...[-3.4,0,3.4].map(x=>sash(x,15.6,1.7,3.6,{hood:'flat'})),...[-3.4,0,3.4].map(x=>sash(x,24,1.6,4,{top:'round'}))]:[...[-3.4,0,3.4].map(x=>sash(x,24,1.6,4,{top:'round'}))],{trim:M.carvedW,depth:.6}));
    K.use(M.carvedW,()=>{for(const y of[6.5,21,30])K.cornice(chsq(h,.5),y,.75,1.1);K.at(0,0,h,0,()=>{for(const x of[-5.1,-1.7,1.7,5.1])K.column(x,.5,.42,7.6,20.8,'corinth',10);K.box(-5.7,5.7,6.9,7.6,0,1.2,'b');K.balustrade(-5.4,5.4,7.6,1.9,1,2.7);K.box(-5.7,5.7,7.2,7.6,0,2.1,'b');K.pediment(0,8,22.2,1.9,0,.6,'tri');K.shield(0,22.9,.4,.8);for(const x of[-4.6,4.6])K.statue(x,22.2,.3,2.6)});
      for(let i=0;i<4;i++)K.at(0,31.2,0,i*PI/2,()=>{K.at(0,0,h-.1,0,()=>K.balustrade(-5.6,5.6,0,0,1.2,2.8));K.obelisk(h-.4,0,h-.4,4.2,1.1)})});K.cap(chsq(h+.5,.6),31.2);
    K.use(g,()=>stage(K,4.7,.7,31,45.4,()=>[lead(0,34,2.2,6.8,{top:'round',cols:4,frame:.4,p:.25,key:1})],{trim:M.carvedW,depth:.8,deco:()=>{K.use(M.carvedW,()=>{for(const s of[-1,1])for(const u of[2,3.4])K.pilaster(s*u,.8,32,44.2,.35,0,'corinth')})}}));
    K.use(M.carvedW,()=>{K.cornice(chsq(4.7,.7),44.3,.9,1.3)});K.cap(chsq(5.4,.8),45.8);
    K.use(g,()=>stage(K,4.1,.9,45.6,54,()=>[],{}));for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>{K.clock(0,49.8,4.12,2.05);K.use(M.carvedW,()=>{K.pediment(0,5.6,53,1.6,3.9,.8,'seg');K.urn(4,45.8,4.4,1.7);for(const s of[-1,1])K.pilaster(s*2.75,.7,46,53,.25,4.1)})});K.use(M.carvedW,()=>K.cornice(chsq(4.1,.9),53,.75,1.1));K.cap(chsq(4.7,1),54.3);
    // lantern and copper cap
    K.use(M.carvedW,()=>{for(let i=0;i<8;i++){const a=i*PI/4+PI/8;K.column(Math.cos(a)*2.5,Math.sin(a)*2.5,.3,54.3,60.4,'tuscan',8)}K.lathe(0,0,[[1.5,54.3],[1.5,60.4]],8);K.cornice(oct(2.8),60.2,.35,.7);for(let i=0;i<4;i++)K.at(0,54.2,0,i*PI/2,()=>K.urn(3.4,0,3.4,1.5))});
    K.use(M.copper,()=>K.lathe(0,0,[[3,60.9],[2.95,62],[2.5,63.6],[1.6,65],[.8,65.8],[.7,66.8],[.95,67],[.4,68],[.15,69.4],[0,69.6]],8,{sm:true}));vane(K,0,69.2,0,2.6)});
  K.use(M.granite,()=>steps(K,c,9,H(c,8)-.2,.5,1.6,.36))}

export function reitoria(K,L,H){const g=M.granite,t=M.carved,W=59.9,p=[[0,0],[W,0],[61.2,-87.5],[.2,-87.7]];
  const lv=[{y:.4,w:2.3,h:4.5,top:'round',kind:'door',col:M.iron,frame:.32,key:1},{y:6.9,w:1.6,h:3.3,kind:'sash',frame:.3,sill:1},{y:11.9,w:1.5,h:1.7,kind:'sash',frame:.28,sill:1}];
  block(K,p,-8,15.8,(l,i)=>i===0?[...rows(23.4,6,lv),...rows(22.1,6,lv,37.8)]:rows(l,Math.round(l/4.6),i===0?lv:[{y:-3,w:1.3,h:2,kind:'sash',frame:.22},...lv]),{wall:g,trim:t,quoin:1,cor:.75,depth:.4});K.use(M.white,()=>{for(const[a,b]of[[0,23.4],[37.8,59.9]]){const n=6,c=(b-a)/n;for(let i=0;i<n;i++){const u=a+(i+.5)*c;for(const s of[-1.62,1.12])K.box(u+s,u+s+.5,6.5,14.3,0,.06,'b');K.box(u-1.12,u+1.12,10.6,11.55,0,.06,'b')}}});K.use(t,()=>{K.band(p,5.4,.45,.25);K.fine(()=>{for(const y of[1.2,2.4,3.6])K.band(p,y,.1,.05)});K.box(0,W,-8,.9,0,.2,'bd')});
  K.at(0,0,1.3,0,()=>{const a=23.4,b=37.8,c=30.6;K.use(g,()=>{K.facade(b-a,16.6,[-4.5,0,4.5].flatMap(d=>[{x:c+d,y:.6,w:2.2,h:4.2,top:'round',kind:'door',col:M.green,frame:.3,key:1},sash(c+d,7,1.8,3.8,{hood:'seg'}),sash(c+d,12.4,1.6,2.4)]),{x0:a,y0:-3,depth:.6});K.face([a,-3,-1.4],[a,-3,0],[a,16.6,0],[a,16.6,-1.4]);K.face([b,-3,0],[b,-3,-1.4],[b,16.6,-1.4],[b,16.6,0])});
    K.use(t,()=>{K.box(a,b,5.5,6.1,0,1.5,'b');for(const x of[-6.4,-2.25,2.25,6.4])K.column(c+x,.75,.5,6.1,15.4,'ionic',14);K.box(a-.1,b+.1,15.4,16.7,0,1.35,'b');K.pediment(c,b-a+.8,16.9,3.1,0,1.5,'tri');K.shield(c,18.1,.6,1);K.cornice([[a,-1],[a,0],[b,0],[b,-1]],16.1,.4,.5,false);for(const x of[a,c,b])K.urn(x,x===c?20.1:17.2,.4,1)});K.use(M.granite,()=>steps(K,c,13,H(c,3)-.1,.6,0))});
  for(const[a,b,z0,z1]of[[0,W,-13,0],[0,W,-87.5,-73.5],[0,12.6,-73.5,-13],[47.8,61,-73.5,-13],[12.6,47.8,-46.4,-34.3]])K.hip(a,b,z0,z1,16.3,3.2);K.use(M.slate,()=>K.cap(p,15.7));
  K.at(30.6,0,-40,0,()=>{K.use(t,()=>{K.lathe(0,0,[[4,16],[4,21.6],[4.4,21.7],[4.4,22.1]],12);});K.use(M.slate,()=>K.lathe(0,0,[[4.3,22.1],[3.8,24],[2.4,25.8],[0,26.8]],12,{sm:true}))})}

export function bolsa(K,L,H){const g=M.graniteW,t=M.carvedW,W=55.6,a=21.9,b=34.8,c=(a+b)/2,p=[[0,0],[W,0],[55.4,-73],[39.8,-73],[39.8,-60.8],[35.4,-57.8],[-6.3,-59],[-6.2,-47],[.8,-46.9]];
  const lv=[{y:.9,w:1.7,h:3.9,top:'round',kind:'sash',frame:.3,key:1},{y:7,w:1.7,h:3.8,kind:'sash',frame:.3,hood:'tri'},{y:12.4,w:1.6,h:2.6,kind:'sash',frame:.26,sill:1}];
  block(K,p,-7,16.6,(l,i)=>i===0?[...rows(21.9,6,lv),...rows(20.8,6,lv,34.8).map(o=>o.y<1?{...o,y:3-.1,h:2.4}:o)]:l<5?[]:rows(l,Math.max(1,Math.round(l/4)),lv.slice(i===0?0:1)),{wall:g,trim:t,quoin:1,cor:.85,depth:.45});K.use(t,()=>{K.band(p,5.6,.5,.28);K.fine(()=>{for(let i=0;i<5;i++)K.band(p,.3+i*1,.1,.06)});K.at(0,0,-.2,0,()=>{K.balustrade(.2,a,17.6,0,1.2,3.65);K.balustrade(b,W-.2,17.6,0,1.2,3.5)});for(let i=0;i<=6;i++){K.pilaster(.45+i*3.5,.7,6.1,15.6,.2);K.pilaster(b+.45+i*3.3,.7,6.1,15.6,.2)}});
  for(let i=0;i<6;i++){K.balcony(1.82+i*3.65,2.6,6.7);K.balcony(34.8+1.73+i*3.467,2.6,6.7)}
  K.at(0,0,.7,0,()=>{K.use(g,()=>{K.facade(b-a,17.8,[-4,0,4].flatMap(d=>[{x:c+d,y:.4,w:2.3,h:4.6,top:'round',kind:'door',col:M.green,frame:.35,key:1},sash(c+d,7.1,2,5.2,{top:'round',hood:d?0:'vol'})]),{x0:a,y0:-4,depth:.6});K.face([a,-4,-1],[a,-4,0],[a,17.8,0],[a,17.8,-1]);K.face([b,-4,0],[b,-4,-1],[b,17.8,-1],[b,17.8,0])});
    K.use(t,()=>{K.box(a-.2,b+.2,5.5,6.2,0,1.6,'b');for(const x of[-5.7,-2,2,5.7])K.column(c+x,.8,.5,6.2,15.6,'tuscan',14);K.box(a-.2,b+.2,15.6,17,0,1.4,'b');K.pediment(c,b-a+1,17.2,3,0,1.6,'tri');K.shield(c,18.3,.7,1);K.balustrade(a,b,6.2,1.35,1,2.1)});K.use(M.granite,()=>steps(K,c,11.6,H(c,3)-.4,.4,0))});
  // little clock turret, tiled roofs, and the iron and glass vault over the inner court
  K.at(c,0,-5,0,()=>{K.use(g,()=>stage(K,2.2,.3,17,24.4,()=>[],{}));K.use(t,()=>{K.cornice(chsq(2.2,.3),23.7,.45,.7);for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>{K.clock(0,22,2.22,1);K.urn(2,24.5,2,.8)})});K.use(M.slate,()=>K.lathe(0,0,[[2.2,24.4],[2,25.6],[1.1,26.9],[.3,27.6]],8,{sm:true}));vane(K,0,27.4,0,1.6)});
  for(const[x0,x1,z0,z1]of[[0,W,-12.8,0],[42.2,W,-73,-12.8],[.6,16,-46.9,-12.8],[-6.3,42.2,-58.5,-38.6]])K.hip(x0,x1,z0,z1,17.1,3);K.use(M.slate,()=>K.cap(p,16.5));
  K.at(29,0,-25.8,0,()=>{K.use(M.ironRed,()=>K.prism(K.rect(-11,11,-11,11),16.6,19.6,false));K.use(M.glassB,()=>{K.lathe(0,0,[[15.4,19.6],[13,22.6],[9,25],[5,26.4],[4.6,26.5]],4,{a0:PI/4,a1:2*PI+PI/4});K.lathe(0,0,[[4.2,26.4],[4.2,28.2],[2.4,29.6],[0,30.2]],8)});K.use(M.iron,()=>{for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>{for(let j=-3;j<=3;j++){const u=j/3.0;const P=(r,y)=>[u*r*.7,y,r*.707];let a=P(15.5,19.7);for(const[r,y]of[[13.1,22.7],[9.1,25.1],[5,26.5]]){const q=P(r,y);K.limb(a,q,.09,.09,4);a=q}}})})})}

export function francisco(K,L,H){const g=M.granite,t=M.carved,W=15.9,c=W/2;K.m=g;const goth=(x,y,w,h,q={})=>lead(x,y,w,h,{top:'point',frame:.25,p:.12,d:.7,...q});
  // west front
  K.facade(W,16.4,[{x:c,y:.6,w:2.2,h:4.2,top:'round',kind:'door',col:M.wood,frame:.35,p:.2,d:.9},{x:c,y:8.8,w:4.6,h:4.6,top:'oval',n:24,kind:'none',frame:.4,p:.25,d:.9}],{y0:-3,depth:.9,outline:[[0,-3],[W,-3],[W,14.4],[W-3.8,15.2],[c,19.4],[3.8,15.2],[0,14.4]],edge:true});
  K.at(c,11.1,-.7,0,()=>{K.use(M.glassB,()=>K.disc(0,0,0,2.4,24));K.use(t,()=>{for(let i=0;i<14;i++)K.roll(0,0,0,i*PI/7,()=>K.box(-.05,.05,.5,2.3,0,.18,'b'));for(const r of[.5,1.4])K.ribbon(Array.from({length:20},(_,i)=>[r*Math.cos(i*PI/10),r*Math.sin(i*PI/10)]),.08,.08,0,.2,true)})});
  K.use(t,()=>{K.ribbon([[W,14.4],[W-3.8,15.2],[c,19.4],[3.8,15.2],[0,14.4]],.05,.3,-.9,.25);K.cross(c,19.7,-.3,1.8);for(const s of[-1,1]){for(const u of[1.9,2.7])K.column(c+s*u,.5,.24,.6,5.4,'corinth');K.box(c+s*7.3-.65,c+s*7.3+.65,-3,14.6,-.6,.7,'d');K.obelisk(c+s*7.3,14.6,.1,2.6,.8)}K.box(c-3.3,c+3.3,5.4,6.1,0,.95,'b');K.pediment(c,6,6.2,1.7,0,.8,'vol')});K.use(M.granite,()=>steps(K,c,6,H(c,3)-.1,.6,0));
  // body with buttresses and pointed windows
  for(const[a,b]of[[[W,0],[W,-33]],[[0,-33],[0,-1]]])K.wall(...a,...b,0,l=>{K.facade(l,13.2,[3.4,9.5,15.6,21.7,27.8].map(x=>goth(x,6.4,1.5,5)),{y0:-4,depth:.7});K.use(t,()=>K.cornice([[0,0],[l,0]],12.7,.35,.5,false));for(const x of[.4,6.4,12.5,18.6,24.7,30.9]){K.box(x-.5,x+.5,-4,9.6,0,1.2,'bd');K.face([x-.5,9.6,1.2],[x+.5,9.6,1.2],[x+.5,11.4,0],[x-.5,11.4,0])}});
  K.gable(0,W,-42.8,-.9,13.3,5.6,'z',.2,M.roof,g);
  // side porch towards the square
  K.at(18.2,0,-23.9,PI/2,()=>{K.facade(5.8,8.4,[{x:0,y:-.4,w:2.4,h:4.6,top:'point',kind:'door',col:M.wood,frame:.4,p:.2,d:.8}],{x0:-2.9,y0:-4,depth:.8});K.use(t,()=>K.cornice([[-2.9,-2.4],[-2.9,0],[2.9,0],[2.9,-2.4]],7.9,.35,.6,false))});K.prism(K.rect(15.9,18,-26.8,-21),-4,8.4,true);
  // transept and choir
  const tr=K.rect(-4.8,23.2,-43.5,-33.5);block(K,tr,-4,14,(l,i)=>i%2?[goth(l/2,4.8,2.6,6.4,{cols:4})]:[],{trim:t,depth:.7,cor:.4});K.gable(-4.8,23.2,-43.5,-33.5,14.1,3.8,'x',.25,M.roof,g);for(const x of[-4.8,23.2])for(const z of[-34.2,-42.8])K.box(x-1.1,x+1.1,-4,11.5,z-.6,z+.6,'d');
  const ap=[[W,-43],[W,-46],[11.4,-51.3],[4.4,-51.3],[0,-46],[0,-43]];block(K,ap,-4,15,l=>l>4?[goth(l/2,4.4,1.7,7.4)]:[],{trim:t,depth:.7,cor:.4});merlons(K,ap,15.1);for(const q of ap.slice(1,5))K.lathe(q[0],q[1],[[1,-4],[1,10],[.5,12.5]],4,{a0:PI/4,a1:PI/4+2*PI});K.use(M.roof,()=>K.cap(ap,15.2))}

export function ferreira(K,L,H){const W=37.4,D=52.3,r=M.ironRed,g=M.granite,f=3.4,e=11.4,c=W/2,sp=[0,12.8,24.6,W]; // red iron on a granite base
  const bs=[[0,0],[W,0],[W,-D],[0,-D]];K.use(g,()=>K.prism(bs,-3,f));K.use(M.carved,()=>K.cornice(bs,f-.4,.3,.4));K.use(M.graniteD,()=>{K.box(-.05,W+.05,f,10.4,-D,-30,'ud');K.box(-.05,W+.05,f,7.2,-30,-12,'ud')});
  const bay=(w,h,n)=>{ // glazed iron panel between posts, arched on top
    K.use(M.glassB,()=>K.box(0,w,0,h,-.12,-.06,'budlr'));K.use(r,()=>{K.box(-.16,.16,0,h,-.2,.2,'db');K.box(0,w,0,.5,-.1,.1,'db');K.box(0,w,h*.42,h*.42+.16,-.08,.12,'b');K.box(0,w,h-.35,h,-.12,.18,'b');const R=w/2-.16,q=[];for(let i=0;i<=8;i++)q.push([w/2+R*Math.cos(PI*i/8),h*.99-R*.95+R*.9*Math.sin(PI*i/8)]);K.ribbon(q,.1,.1,-.05,.14);
      K.fine(()=>{for(let i=1;i<n;i++)K.box(w*i/n-.03,w*i/n+.03,.5,h-.3,-.06,.05,'bdu');for(const y of[.2,.3,.62,.74,.86])K.box(0,w,h*y-.02,h*y+.02,-.06,.04,'b');for(const s of[0,1])K.at(s?w:0,h-.35,0,0,()=>{for(let k=0;k<3;k++)K.ribbon(Array.from({length:8},(_,i)=>[(s?-1:1)*(.35+k*.32)+.22*Math.cos(i*PI/4),-.3-k*.07+.2*Math.sin(i*PI/4)]),.02,.02,.02,.08,true)})})})};
  K.at(0,f,0,0,()=>{const Y=e-f;
    for(const[a,b]of[[[0,0],[W,0]],[[W,-D],[0,-D]]])K.wall(...a,...b,0,l=>{for(let k=0;k<3;k++){const x0=sp[k],w=sp[k+1]-x0,n=k===1?2:3;for(let i=0;i<n;i++)K.at(x0+i*w/n,0,0,0,()=>bay(w/n,Y,6));
        // gable with fan of glass
        const m=x0+w/2,hh=k===1?6.2:4.2,o=[];for(let i=0;i<=12;i++){const t=PI*(1-i/12);o.push([m+w/2*Math.cos(t),Y+hh*Math.sin(t)])}K.use(M.glassB,()=>K.plate([...o].reverse(),[],-.2,-.06,{edge:false}));K.use(r,()=>{K.ribbon([...o].reverse(),.18,.22,-.25,.25);K.ribbon([...o].reverse().map(p=>[m+(p[0]-m)*.45,Y+(p[1]-Y)*.45]),.08,.08,-.1,.12);for(let i=1;i<12;i++){const a=PI*i/12;K.limb([m+w/2*.45*Math.cos(a),Y+hh*.45*Math.sin(a),0],[m+w/2*Math.cos(a),Y+hh*Math.sin(a),0],.05,.05,4)}});if(k===1){K.use(r,()=>{K.shield(m,Y+hh+.7,.1,1);K.limb([m,Y+hh,0],[m,Y+hh+3,0],.07,.04,5)})}}});
    for(const[a,b]of[[[W,0],[W,-D]],[[0,-D],[0,0]]])K.wall(...a,...b,0,l=>{const n=9;for(let i=0;i<n;i++)K.at(i*l/n,0,0,0,()=>bay(l/n,Y,6))});
    K.use(r,()=>{for(const x of[0,W])for(const z of[0,-D]){K.box(x-.35,x+.35,0,Y+.6,z-.35,z+.35,'d');K.ball(x,Y+1.1,z,.4)}});
    // vaults: zinc with a glazed ridge
    for(let k=0;k<3;k++){const x0=sp[k],w=sp[k+1]-x0,m=x0+w/2,hh=k===1?6.2:4.2;for(let i=0;i<10;i++){const a=PI*(1-i/10),b=PI*(1-(i+1)/10),A=[m+w/2*Math.cos(a),Y+hh*Math.sin(a)],B=[m+w/2*Math.cos(b),Y+hh*Math.sin(b)];K.use(i>3&&i<6?M.glassB:M.lead,()=>K.face([A[0],A[1],-.1],[B[0],B[1],-.1],[B[0],B[1],-D+.1],[A[0],A[1],-D+.1].map(v=>v)));}
      K.use(M.lead,()=>{for(let i=0;i<10;i++){}})}});
  // stairs up from the square
  K.use(g,()=>{const w=9;K.at(0,0,0,0,()=>steps(K,c,w,H(c,6)-.2,f,0,.34,false));for(const s of[-1,1]){const x=c+s*(w/2+.35);K.face([x-.35,-1,6.8],[x+.35,-1,6.8],[x+.35,f+.9,.4],[x-.35,f+.9,.4]);for(const q of[-.35,.35])K.face(...(q<0?[[x+q,-2,0],[x+q,-2,6.8],[x+q,-1,6.8],[x+q,f+.9,.4],[x+q,f+.9,0]]:[[x+q,-2,6.8],[x+q,-2,0],[x+q,f+.9,0],[x+q,f+.9,.4],[x+q,-1,6.8]]))}})}

export function bolhao(K,L,H){const g=M.granite,t=M.carved;
  const lv=(y,u)=>[{y:y+.2,w:2.5,h:3.6,top:'seg',kind:'door',col:M.green,frame:.28,panels:2},{y:y+u,w:2.1,h:3.1,top:'seg',kind:'sash',cols:3,frame:.26,sill:1}];
  const A=[[2.4,.2],[49.5,.2],[52.4,-3],[54,-70],[-.4,-70],[-1.4,-3]],B=[[54.1,-70],[55.4,-141.2],[.9,-138.6],[-.4,-70]].map(p=>p);
  block(K,A,-3,11.4,(l,i)=>i===0?[...rows(16.5,4,lv(.4,6)),...rows(16.5,4,lv(.6,6),30.6)]:l>30?rows(l,15,lv(1.2,5.6)):[],{wall:g,trim:t,cor:.7,depth:.45});
  block(K,B,-1,15.6,l=>l>30?rows(l,Math.round(l/4.6),[{y:5.6,w:2.4,h:3.2,top:'seg',kind:'door',col:M.green,frame:.26,panels:2},{y:11,w:2,h:2.9,top:'seg',kind:'sash',cols:3,frame:.26,sill:1}]):[],{wall:g,trim:t,cor:.7,depth:.45});
  K.use(t,()=>{K.band(A,5.5,.4,.22);K.band(B,9.8,.4,.22);K.at(0,0,0,0,()=>{K.balustrade(3,18.6,12.3,0,1.1,3.9);K.balustrade(31,49,12.3,0,1.1,3.9)})});
  // roofs round the two courts and a light canopy over the stalls
  for(const[a,b,z0,z1,y]of[[-1,14,-70,-3,11.8],[40.6,53.6,-70,-3,11.8],[2,50,-12.6,0,11.8],[.2,15.4,-139,-70,16],[41,55,-140,-70,16],[1,55,-139.5,-123,16]])K.hip(a,b,z0,z1,y,2.6);
  for(const[z0,z1,y]of[[-68,-13,9.6],[-122.8,-75.8,13]])for(let i=0;i<3;i++){const a=15+i*8.5;K.gable(a,a+8.5,z0,z1,y,1.7,'z',0,M.glassB)}
  // the entrance: great arch, figures and a crowning gable
  K.at(24.6,0,1.5,0,()=>{K.use(g,()=>{K.facade(12.4,15.4,[{x:0,y:.3,w:5,h:8.4,top:"round",kind:"door",col:M.iron,frame:.55,p:.35,d:.9,panels:5,key:1},...[-4.4,4.4].map(x=>sash(x,7.2,1.3,2.8,{top:'round'}))],{x0:-6.2,y0:-3,depth:.9});for(const s of[-1,1])K.face(...(s>0?[[6.2,-3,0],[6.2,-3,-3],[6.2,15.4,-3],[6.2,15.4,0]]:[[-6.2,-3,-3],[-6.2,-3,0],[-6.2,15.4,0],[-6.2,15.4,-3]]));K.face([6.2,11,-3],[-6.2,11,-3],[-6.2,15.4,-3],[6.2,15.4,-3])});
    K.use(t,()=>{for(const s of[-1,1]){for(const u of[3.55,5.4])K.column(s*u,.6,.36,.8,10.4,'ionic',10);K.box(s*4.5-1.6,s*4.5+1.6,-3,.8,0,1.2,'bd');K.box(s*4.5-1.6,s*4.5+1.6,10.4,11.3,0,1.2,'b');K.at(s*4.4,11.3,.7,0,()=>{K.use(M.marble,()=>K.statue(0,0,0,2.7,0))});K.urn(s*5.6,16.2,-.4,1.2)}K.cornice([[-6.2,-3],[-6.2,0],[6.2,0],[6.2,-3]],14.7,.7,1,false);K.pediment(0,8.6,15.9,2.6,-.4,.8,'seg');K.shield(0,17,.1,1.1);K.shield(0,11.6,.3,1.1)});K.use(M.slate,()=>K.lathe(0,-3.6,[[8.6,15.6],[7.6,18],[5.4,20.4],[2.6,21.6],[2.4,21.7]],4,{a0:PI/4,a1:2*PI+PI/4}));vane(K,0,21.6,-3.6,2.6)});
  // round corner turrets
  for(const[x,z,y]of[[1.8,-2.6,0],[49.9,-2.6,1]])K.at(x,0,z,0,()=>{K.use(g,()=>K.lathe(0,0,[[3.5,-3],[3.5,13.6]],16));K.use(t,()=>{for(const q of[[5.5,.25],[11.2,.5],[13,.5]])K.lathe(0,0,[[3.5,q[0]],[3.5+q[1],q[0]+.25],[3.5+q[1],q[0]+.6],[3.5,q[0]+.7]],16)});for(let i=0;i<5;i++){const a=PI/2+(i-2)*.72;K.at(Math.cos(a)*3.46,0,Math.sin(a)*3.46,PI/2-a,()=>{for(const o of[{x:0,y:1+y*.6,w:1.5,h:3.4,top:'seg'},{x:0,y:7,w:1.4,h:3,top:'seg'}]){K.use(M.glass,()=>K.plate(Kit.shape(o),[],-.3,.08,{edge:false}));K.use(t,()=>K.plate(Kit.shape(o,.22),[Kit.shape(o)],-.3,.2));K.use(M.sash,()=>K.fine(()=>{K.box(-.04,.04,o.y,o.y+o.h,.05,.13,'bd');for(let j=1;j<4;j++)K.box(-.7,.7,o.y+o.h*j/4-.025,o.y+o.h*j/4+.025,.05,.12,'b')}))}})}K.use(M.slate,()=>K.lathe(0,0,[[3.8,13.7],[3.7,15],[3,17],[1.8,18.4],[.6,19.2],[.5,19.6]],16,{sm:true}));vane(K,0,19.5,0,1.8)})}

export function lello(K,L,H){const W=6.1,c=W/2,w=mk(3,0xe2ddd0,.8),d=mk(3,0xc6bfae,.85); // a small white gothic front
  K.use(w,()=>{K.facade(W,14.2,[{x:c,y:.1,w:4.4,h:4.6,top:'seg',kind:'void',frame:.3,p:.2},...[-1.5,0,1.5].map(x=>lead(c+x,6.6,1.1,3.7,{top:'round',cols:3,frame:.16,p:.16}))],{y0:-3,depth:.9})});
  K.at(0,0,-.88,0,()=>{K.use(M.glass,()=>K.box(c-2.2,c+2.2,.1,4.8,-.05,0,'bdlr'));K.use(M.wood,()=>{for(const x of[-2.1,-.75,.75,2.1])K.box(c+x-.07,c+x+.07,.1,4.7,0,.16,'bd');K.box(c-2.2,c+2.2,3,3.14,0,.18,'b');K.box(c-2.2,c-.75,.1,.85,0,.12,'bd');K.box(c+.75,c+2.2,.1,.85,0,.12,'bd');K.fine(()=>{for(let i=0;i<9;i++)K.box(c-2.1+i*.52-.02,c-2.1+i*.52+.02,3.14,4.7,0,.08,'bd')});K.box(c-.04,c+.04,.1,3,0,.12,'bd')});
    K.fine(()=>{const r=[M.red,M.green,M.ochre,M.wood,M.cream];for(const s of[-1,1])for(let i=0;i<11;i++)K.use(r[(i*3+s+5)%5],()=>K.box(c+s*1.45-.6+i*.11,c+s*1.45-.51+i*.11,.86,1.15+((i*7)%5)*.05,.02,.1,'bd'))})});
  K.use(d,()=>{K.box(0,W,5.3,5.6,0,.3,'b');K.box(0,W,11.2,11.5,0,.35,'b');K.box(0,W,13.9,14.3,0,.4,'b');for(const x of[.22,W-.22]){K.box(x-.22,x+.22,-3,14.2,0,.32,'bd');for(const y of[5.4,9.6,14.2]){K.box(x-.3,x+.3,y,y+.25,0,.42,'b')}K.obelisk(x,14.3,.08,3.2,.55)}
    for(const x of[-.75,.75]){K.box(c+x-.1,c+x+.1,5.6,12,0,.22,'b')}for(let i=0;i<9;i++)K.at(c-2.4+i*.6,14.3,.1,0,()=>{K.box(-.05,.05,0,1.15,-.08,.08);K.fine(()=>{const n=10;if(i<8)K.ribbon(Array.from({length:n},(_,k)=>[.3+.2*Math.cos(2*PI*k/n),.55+.2*Math.sin(2*PI*k/n)]),.03,.03,-.05,.05,true)})});K.box(.3,W-.3,15.35,15.5,.02,.2,'');for(const x of[c-1.5,c,c+1.5])K.obelisk(x,15.4,.1,x===c?2.6:1.7,.36);
    K.fine(()=>{for(let i=0;i<14;i++)K.disc(.55+i*.385,12.7,.16,.15,8,.16);for(let i=0;i<14;i++)K.disc(.55+i*.385,5.05,.12,.12,6,.12)})});
  // two painted figures beside the windows
  K.fine(()=>{for(const s of[-1,1])K.at(c+s*2.52,6.7,.02,0,()=>{K.use(mk(4,0xb99a52,.7),()=>K.box(-.27,.27,0,3.9,0,.04,'bd'));K.use(mk(4,s<0?0x7d4a3a:0x3f5d73,.8),()=>K.statue(0,.5,.04,2.1));})});
  K.use(M.cream,()=>K.prism([[.02,-1],[6.08,-1],[6.3,-25.4],[.9,-23.9]],-3,14,false));K.gable(.1,6.1,-25,-.5,14.1,1.6,'z',0,M.roof,M.cream)}

export function cabido(K,L,H){const p=[[-1,0],[22,0],[26.5,-.4],[26.5,-9.4],[-.3,-10]];block(K,p,-6,17,l=>l>9?rows(l,Math.round(l/3.7),[{y:.6,w:1.5,h:2.6,kind:'door',col:M.green,frame:.24},{y:5,w:1.4,h:2.3,frame:.24,sill:1},{y:9,w:1.6,h:3.4,frame:.28,hood:'tri'},{y:14,w:1.2,h:1.3,frame:.2}]):[],{wall:M.white,quoin:.9,plinth:.5,cor:.8,trim:M.carvedD});for(let i=0;i<6;i++)K.balcony(.95+i*3.83-1+0,2.4,8.7);K.use(M.roof,()=>K.sweep(p,[[.5,17.4],[-4.4,20.4]]))}
