// The cathedral: fortress towers, battlements, rose window, Nasoni's gallery, and the twisted pillory on its terrace.
import {M,Kit,stage,chsq,oct,vane,block,rows,under,steps} from './parts.js';
const PI=Math.PI;
/** battlements along a plan */
export function merlons(K,path,y,closed=true,w=.75,gap=.7,h=.95,t=.5){const n=path.length;for(let i=0;i<(closed?n:n-1);i++){const a=path[i],b=path[(i+1)%n];K.wall(a[0],a[1],b[0],b[1],0,L=>{const k=Math.max(1,Math.round((L-w)/(w+gap))),s=(L-w)/k;K.box(0,L,y-.1,y+.45,-t,.06,'d');for(let j=0;j<=k;j++){const x=j*s;K.box(x,x+w,y+.45,y+.45+h,-t,.06,'du');K.face([x,y+.45+h,.06],[x+w,y+.45+h,.06],[x+w/2,y+.8+h,-t/2]);K.face([x+w,y+.45+h,-t],[x,y+.45+h,-t],[x+w/2,y+.8+h,-t/2]);K.face([x+w,y+.45+h,.06],[x+w,y+.45+h,-t],[x+w/2,y+.8+h,-t/2]);K.face([x,y+.45+h,-t],[x,y+.45+h,.06],[x+w/2,y+.8+h,-t/2])}})}}
export function se(K,L,H,o){const g=M.graniteD,t=M.carvedD,lt=M.carved;K.m=g;
  const lead=(x,y,w,h,q={})=>({x,y,w,h,kind:'lead',frame:.2,p:.1,top:'round',...q});
  const tower=(cx,cz,h,left)=>K.at(cx,0,cz,0,()=>{
    stage(K,h,0,-5,29.6,i=>i===0?[lead(0,6.5,.8,2,{d:.8}),lead(0,13.6,.9,2.4,{d:.8}),lead(0,18.2,1,1,{top:'oval'})]:i===(left?3:1)?[lead(0,8,.8,2,{d:.8}),lead(0,14,.9,2.4,{d:.8})]:[],{trim:t,depth:.8});
    for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>K.at(0,0,h,0,()=>{for(const s of[-1,1]){const a=s*(h-.75);K.box(a-.75,a+.75,-5,20.5,0,.95,'bdu');K.face([a-.75,20.5,.95],[a+.75,20.5,.95],[a+.75,22,0],[a-.75,22,0]);K.face([a+.75,20.5,.95],[a+.75,20.5,0],[a+.75,22,0]);K.face([a-.75,20.5,0],[a-.75,20.5,.95],[a-.75,22,0])}
      // two bell arches high up
      for(const s of[-1,1]){const w={x:s*1.7,y:22.6,w:1.6,h:4,top:'round'};K.use(M.dark,()=>K.plate(Kit.shape(w),[],-.1,.02,{edge:false}));K.use(lt,()=>K.plate(Kit.shape(w,.3,0),[Kit.shape(w)],-.05,.14));K.at(w.x,24.2,.12,0,()=>K.fine(()=>K.bell(0,0,0,.35)))}
      K.use(t,()=>{K.box(-h,h,21.9,22.2,0,.18,'b')})}));
    K.use(lt,()=>{const r=K.rect(-h,h,-h,h);K.cornice(r,28.8,.6,.85);K.cap(K.rect(-h-.5,h+.5,-h-.5,h+.5),29.68);for(let i=0;i<4;i++)K.at(0,29.68,0,i*PI/2,()=>{K.at(0,0,h+.15,0,()=>K.balustrade(-h-.1,h+.1,0,0,1.1,2.5));K.obelisk(h+.1,1.1,h+.1,2.2,.55)});
      K.prism(oct(2.95),29.6,32.4,false);K.cornice(oct(2.95),32,.35,.5)});
    K.use(M.dark,()=>{for(let i=0;i<8;i+=1)K.at(0,0,0,i*PI/4,()=>K.box(-.35,.35,30.3,31.8,2.6,2.76,'bd'))});
    K.use(M.carvedW,()=>K.lathe(0,0,[[2.95,32.5],[2.95,33.2],[2.75,34.4],[2.2,35.6],[1.3,36.5],[.6,36.9],[.55,37.9],[.75,38],[.4,38.7],[0,39]],16,{sm:true}));vane(K,0,38.8,0,1.9)});
  tower(4.65,-4.7,4.5,true);tower(21.6,-4.95,4.9,false);
  // between the towers: porch and rose
  K.at(9.1,0,-.9,0,()=>{const W=7.7,c=W/2;K.facade(W,21.2,[{x:c,y:.9,w:2.4,h:4.7,top:'round',kind:'door',col:M.green,frame:.35,p:.2,d:1.2},{x:c,y:12.4,w:4.9,h:4.9,top:'oval',n:24,kind:'none',frame:.45,p:.3,d:1.1},lead(c,8,1.3,2,{top:'round'})],{y0:-5,depth:1.1,trim:lt});
    // rose tracery
    K.at(c,14.85,-.85,0,()=>{K.use(M.glassB,()=>K.disc(0,0,-.05,2.5,24));K.use(lt,()=>{const ring=(r,w,n=20)=>K.ribbon(Array.from({length:n},(_,i)=>[r*Math.cos(2*PI*i/n),r*Math.sin(2*PI*i/n)]),w,w,0,.22,true);ring(.55,.09);ring(2.36,.12,24);for(let i=0;i<12;i++)K.roll(0,0,0,i*PI/6,()=>{K.box(-.055,.055,.55,1.75,0,.18,'b');K.at(0,0,0,0,()=>{const n=8,q=Array.from({length:n+1},(_,k)=>[.42*Math.cos(PI/12*0+PI*k/n),1.78+.42*Math.sin(PI*k/n)]);K.ribbon(q,.05,.05,0,.18)})})})});
    K.use(lt,()=>{for(const s of[-1,1]){for(const u of[2,2.9])K.column(c+s*u,.55,.27,.9,6.2,'corinth');K.box(c+s*2.45-.95,c+s*2.45+.95,-5,.9,0,1.1,'bd')}K.box(c-3.5,c+3.5,6.2,7,0,1.1,'b');K.pediment(c,6.6,7.1,1.8,0,.95,'vol');for(const s of[-1,1])K.urn(c+s*3.1,7.1,.5,.8);K.fine(()=>{K.shield(c,8.2,.5,.7);K.box(c-2.6,c+2.6,11.5,11.8,0,.3,'b')});K.cornice([[0,0],[W,0]],20.5,.35,.6,false)});merlons(K,[[0,0],[W,0]],21.3,false);
    K.use(M.granite,()=>steps(K,c,6.8,H(13,3)-.1,.9,1.1,.36))});
  // nave, aisles with sloping shoulders and flying arches, transept, crossing, chancel
  K.prism([[7.4,-6],[17,-6],[17,-37],[7.4,-37]],-3,20.6,false);K.gable(7.4,17,-37,-1.6,20.7,2.2,'z',0,M.roof,g);for(const x of[7.4,17])merlons(K,x<9?[[7.4,-36],[7.4,-9.5]]:[[17,-9.5],[17,-36]],20.6,false);
  for(const[a,b,d]of[[2.7,7.4,-1],[21.8,17,1]]){const A=Math.min(a,b),B=Math.max(a,b);K.prism([[A,-9],[B,-9],[B,-36],[A,-36]],-3,14.6,false);K.use(M.roof,()=>d<0?K.face([a,14.7,-36],[a,14.7,-9],[b,16.6,-9],[b,16.6,-36]):K.face([a,14.7,-9],[a,14.7,-36],[b,16.6,-36],[b,16.6,-9]));merlons(K,d<0?[[a,-36],[a,-9.4]]:[[a,-9.4],[a,-36]],14.5,false);
    for(const z of[-12.9,-18.8,-24.5,-30.3]){K.box(d<0?a-.5:a-1.2,d<0?a+1.2:a+.5,-3,17.4,z-.5,z+.5,'d');K.at((a+b)/2,0,z,0,()=>{const q=[];for(let i=0;i<=6;i++){const u=i/6;q.push([-d*(-2.2+4.4*u)*1,16.9+2.9*Math.sin(u*PI/2)])}K.ribbon(q,.25,.25,-.45,.45);})}
    K.wall(...(d<0?[a,-36,a,-9.4]:[a,-9.4,a,-36]),0,l=>{for(let i=0;i<4;i++){const w=lead(2.6+i*5.9,9.4,1,2.6);K.use(M.glass,()=>K.plate(Kit.shape(w),[],-.1,.03,{edge:false}));K.use(t,()=>K.plate(Kit.shape(w,.22),[Kit.shape(w)],-.05,.12))}})}
  const tr=K.rect(-4.3,29.3,-47,-36);block(K,tr,-4,20.6,l=>l>20?[]:[lead(l/2,8.5,1.7,6,{d:.7})],{trim:t,depth:.7,cor:0});K.use(t,()=>K.band(tr,19.9,.35,.2));K.gable(-4.3,29.3,-47,-36,20.7,2.4,'x',-.3,M.roof,g);merlons(K,tr,20.6);for(const x of[-4.3,29.3])for(const z of[-36.9,-46.1])K.box(x-1,x+1,-4,18.5,z-.9,z+.9,'d');
  const cr=K.rect(8.2,16.2,-45.8,-37.4);K.prism(cr,18,25.4,false);K.use(t,()=>K.cornice(cr,24.9,.35,.5));K.hip(8.2,16.2,-45.8,-37.4,25.5,2.6);K.use(t,()=>K.cross(12.2,28,-41.6,1.6));
  const ch=K.rect(4,20.9,-67,-46.5);block(K,ch,-4,19.6,l=>rows(l-2,Math.round(l/5.5),[{y:9.5,w:1.6,h:4,kind:'lead',top:'seg',frame:.3,p:.15,hood:'seg'}],1),{trim:lt,depth:.6,cor:.5});K.hip(4,20.9,-67,-46.5,20,3.4);
  // apse chapels and sacristy
  for(const x of[-1.2,25.2])K.at(x,0,-47,0,()=>{K.lathe(0,0,[[3.4,-4],[3.4,10.4],[3.75,10.5],[3.75,10.9],[3.3,11]],12,{a0:PI,a1:2*PI});K.use(M.roof,()=>K.lathe(0,0,[[3.7,10.9],[0,13.2]],12,{a0:PI,a1:2*PI}))});
  block(K,K.rect(29.5,46.9,-46,-36.2),-6,12.6,l=>rows(l,Math.round(l/4.4),[{y:6.6,w:1.4,h:2.4,kind:'lead',frame:.25,hood:'flat'}]),{wall:M.white,trim:t,cor:.4,quoin:.6});K.hip(29.5,46.9,-46,-36.2,13,2.8);
  // the baroque gallery on the north side, five open arches
  K.wall(-3.1,-36.2,-3.1,-9.6,0,l=>{const y=H(-4,-22),n=5,b=(l-2.6)/n;K.use(M.granite,()=>K.facade(l,y+7.4,Array.from({length:n},(_,i)=>({x:1.3+b*(i+.5),y:y+.3,w:b-1.5,h:5.3,top:'round',kind:'void',frame:.28,p:.14,key:1})),{y0:-4,depth:.8,trim:lt,back:true}));
    K.use(lt,()=>{K.cornice([[0,0],[l,0]],y+6.9,.55,.8,false);for(let i=0;i<=n;i++)K.pilaster(1.3+b*i,.75,y+.2,y+6.9,.28,0);K.at(0,0,-.3,0,()=>K.balustrade(.2,l-.2,y+7.7,0,1.1,b));for(let i=0;i<=n;i++)K.urn(1.3+b*i,y+8.8,-.3,.7)});
    // blue tiles glimpsed at the back of it
    K.at(0,0,-5.7,0,()=>{K.use(M.bluew,()=>K.box(0,l,y+.9,y+4.6,-.05,0,'bd'));K.use(M.carved,()=>K.box(0,l,y+4.6,y+4.8,-.05,.08,'bd'))});K.use(M.slate,()=>K.face([0,y+7.6,0],[l,y+7.6,0],[l,y+7.6,-5.8],[0,y+7.6,-5.8]));K.face([0,y+7.2,-5.8],[l,y+7.2,-5.8],[l,y+7.2,0],[0,y+7.2,0]);K.use(M.granite,()=>K.box(0,l,-4,y+.3,-5.8,0,'b'))});
  // cloister block, low and battlemented
  const cl=K.rect(22,48.6,-36,-9.5);block(K,cl,-9,9.4,l=>rows(l,Math.round(l/6),[{y:3.2,w:.9,h:2,kind:'lead',top:'round',frame:.2}]),{trim:t,cor:0});K.use(t,()=>K.band(cl,8.8,.3,.18));merlons(K,cl,9.4);K.use(M.slate,()=>{for(const r of[[22,48.6,-14.3,-9.5],[22,48.6,-36,-30.6],[22,27.5,-30.6,-14.3],[43.4,48.6,-30.6,-14.3]])K.cap(K.rect(...r),9.3)});
  const yd=K.rect(27.5,43.4,-30.6,-14.3).reverse();K.use(M.granite,()=>K.prism(yd,-4,9.3,false))}
export function pillory(K,L,H,o){K.use(M.granite,()=>{for(let i=0;i<5;i++){const r=2.7-i*.42;K.prism(oct(r),i?(i-1)*.24-.05:-1.5,i*.24+.19)}});K.use(M.carved,()=>{K.prism(oct(.55),1.1,1.9);K.lathe(0,0,[[.62,1.9],[.5,2.05],[.42,2.3]],12);
    // twisted shaft
    const n=40;for(let s=0;s<4;s++)for(let i=0;i<n;i++){const y0=2.3+i*.125,y1=y0+.127,a=s*PI/2+i*.16,b=a+.16,w=.62,R=.36,P=(t,y)=>[Math.cos(t)*R,y,Math.sin(t)*R],mid=(t,y)=>[Math.cos(t)*.24,y,Math.sin(t)*.24];K.face(P(a,y0),P(b,y1),mid(b+PI/4,y1),mid(a+PI/4,y0));K.face(mid(a+PI/4,y0),mid(b+PI/4,y1),P(b+PI/2,y1),P(a+PI/2,y0))}
    K.lathe(0,0,[[.42,7.2],[.6,7.5],[.72,7.9],[.55,8.1],[.7,8.4],[.4,8.6],[.32,9.1],[.42,9.3],[.1,9.8],[0,10]],12,{sm:true});for(let i=0;i<4;i++)K.at(0,8.3,0,i*PI/2,()=>K.limb([.5,0,0],[1.1,.15,0],.05,.03))});o.post(0,0,2.4,4)}
