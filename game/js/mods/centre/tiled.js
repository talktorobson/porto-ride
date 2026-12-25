// The churches in tiles: Carmo and its neighbour, Almas, Santo Ildefonso, Congregados, and granite Trindade.
import {M,Kit,stage,chsq,oct,shift,vane,block,rows,under,steps,scrollGable,pic} from './parts.js';
const PI=Math.PI;
const door=(x,y,w,h,o={})=>({x,y,w,h,kind:'door',frame:.3,p:.18,d:.6,...o}),lead=(x,y,w,h,o={})=>({x,y,w,h,kind:'lead',frame:.25,p:.14,...o});
/** little bell storey with a dome */
function belfry(K,h,y0,y1,{dome=3,c=.25,wall=null,op=[1.3,2.9],trim=M.carved,cap=M.carved,n=8}={}){K.cap(chsq(h-.05,c),y0+.12);stage(K,h,c,y0,y1,()=>[{x:0,y:y0+1,w:op[0],h:op[1],top:'round',kind:'void',frame:.22,key:1}],{back:true,depth:.5,trim,wall,corner:trim,deco:()=>{K.use(trim,()=>{for(const s of[-1,1])K.pilaster(s*(h-c-.25),.42,y0,y1-.4,.12)});K.at(0,y0+1.9,-h*.6,0,()=>K.fine(()=>K.bell(0,0,0,.42)))}});under(K,h-.3,y1-.1);
  K.use(trim,()=>{K.cornice(chsq(h,c),y1-.35,.45,.6);K.cap(chsq(h+.35,c),y1+.25);K.fine(()=>{for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>K.urn(h-.15,y1+.25,h-.15,.75))})});
  K.use(cap,()=>K.lathe(0,0,[[h*.92,y1+.25],[h*.95,y1+.5],[h*.9,y1+dome*.3],[h*.68,y1+dome*.6],[h*.3,y1+dome*.85],[h*.2,y1+dome],[h*.24,y1+dome*1.06],[0,y1+dome*1.25]],n,{sm:true}));vane(K,0,y1+dome*1.2,0,1.5)}
const body=(K,x0,x1,z0,z1,y,h,wall=M.white)=>{K.use(wall,()=>K.prism(K.rect(x0,x1,z0,z1),-3,y,false));K.use(M.carved,()=>K.cornice(K.rect(x0,x1,z0,z1),y-.4,.35,.45));K.gable(x0,x1,z0,z1,y,h,'z',.3,M.roof,wall)};

export function carmo(K,L,H){const W=14.3,c=W/2,g=M.graniteW,t=M.carvedW;
  K.use(g,()=>{K.facade(W,10.6,[door(c,.5,2.3,4.3,{top:'seg',col:M.green,hood:'vol'}),{x:c-4.6,y:2.2,w:1.4,h:3.1,top:'round',kind:'blind',frame:.25,hood:'tri'},{x:c+4.6,y:2.2,w:1.4,h:3.1,top:'round',kind:'blind',frame:.25,hood:'tri'},lead(c-4.6,7.2,1.1,1.5,{top:'oval'}),lead(c+4.6,7.2,1.1,1.5,{top:'oval'})],{y0:-3,depth:.6});
    K.facade(W,18,[lead(c,12,1.9,4,{top:'round',hood:'vol',p:.25}),lead(c-4.6,12.2,1.5,3.3,{top:'seg',hood:'seg'}),lead(c+4.6,12.2,1.5,3.3,{top:'seg',hood:'seg'})],{y0:10.6,depth:.6});
    const o=scrollGable(.4,W-.4,18.7,6.6);K.plate([...o].reverse(),[Kit.shape({x:c,y:20.4,w:1.5,h:2.4,top:'round'})],-1.1,-.05,{back:true});K.use(M.dark,()=>K.plate(Kit.shape({x:c,y:20.4,w:1.5,h:2.4,top:'round'}),[],-1,-.8));K.use(t,()=>K.ribbon([...o].reverse(),.1,.28,-1.15,.3))});
  K.use(t,()=>{const p=[[0,-2],[0,0],[W,0],[W,-2]];K.cornice(p,9.8,.7,.95,false);K.cornice(p,17.8,.75,1,false);K.band(p,-3,4.4,.16,false);for(const s of[-1,1])for(const u of[2.6,6.5]){K.pilaster(c+s*u,.95,1.4,9.8,.32,0,'ionic');K.pilaster(c+s*u,.9,11,17.8,.3,0,'corinth')}
    for(const s of[-1,1]){K.urn(c+s*6.3,19.2,-.5,1.3);K.urn(c+s*3.7,22.2,-.5,1)}K.cross(c,25.2,-.5,1.9,.18);K.shield(c,23.9,.05,.75);K.fine(()=>{K.shield(c,6.9,.2,1);K.use(M.marble,()=>{K.statue(c-4.6,2.25,.18,2.6);K.statue(c+4.6,2.25,.18,2.6);K.statue(c,20.4,-.3,2)});K.box(c-1.6,c+1.6,17,17.7,0,.2,'b')})});
  K.use(M.granite,()=>steps(K,c,3.6,H(c,3)-.1,.5,0));
  // the famous wall
  K.wall(W,0,16.8,-32.4,0,l=>{K.use(M.granite,()=>K.facade(l,2.4,[door(26,1.9-.4+.0,1.2,.6,{frame:0,kind:'none'})].slice(1),{y0:-3}));
    K.use(M.granite,()=>{K.box(0,l,2.2,2.5,0,.14,'b');K.box(0,.75,-3,17,0,.1,'bd');K.box(l-.6,l,-3,17,0,.1,'bd')});
    K.facade(l,16.6,[lead(5.6,12.2,1.4,2.4,{top:'seg'}),lead(16.2,12.2,1.4,2.4,{top:'seg'}),lead(26.6,12.2,1.4,2.4,{top:'seg'})].slice(0,0),{y0:2.5,art:pic('carmo',2048,960,[0,0,2048,960],.6,2.5,l-.5,16.6)});K.use(t,()=>{K.cornice([[0,0],[l,0]],16.5,.6,.9,false)})});
  K.use(M.white,()=>{K.prism([[0,-1.3],[W-.5,-1.3],[16.6,-32.4],[4.7,-33.9],[3.3,-22.3],[1.7,-20.2]].slice(),-3,17,false)});K.use(M.roof,()=>{const a=[[.2,17.3,-1],[14.6,17.3,-1],[17.2,17.3,-32.6],[4.4,17.3,-33.9]],r=[[7.4,20.6,-1],[10.8,20.6,-33]];K.face(a[1],a[2],r[1],r[0]);K.face(a[3],a[0],r[0],r[1])});K.use(M.white,()=>K.face([16.8,17,-32.4],[4.7,17,-33.9],[10.8,20.6,-33]))}

export function carmelitas(K,L,H){const x0=6.4,W=18.3,c=(x0+W)/2,g=M.granite,t=M.carved; // the plainer twin with its tower on the left
  K.use(g,()=>{K.facade(W-x0,9.6,[-3.6,0,3.6].map((d,i)=>({x:c+d,y:.3,w:i===1?2.4:2,h:i===1?5:4.3,top:'round',kind:'door',col:M.wood,frame:.3,d:1})),{x0,y0:-3,depth:.9});K.facade(W-x0,16.4,[-3.6,0,3.6].map((d,i)=>lead(c+d,11,1.6,i===1?3.6:3,{top:'seg',hood:i===1?'seg':'tri'})),{x0,y0:9.6});
    const o=[[x0+.4,16.6],[x0+2.2,18.2],[x0+3.4,18.6],[c-1.6,21],[c,21.6],[c+1.6,21],[W-3.4,18.6],[W-2.2,18.2],[W-.4,16.6]];K.plate([...o].reverse(),[Kit.shape({x:c,y:17.6,w:1.5,h:2.2,top:'round'})],-1,0,{back:true});K.use(M.dark,()=>K.box(c-.8,c+.8,17.5,19.9,-.95,-.8,'bd'));K.use(t,()=>K.ribbon([...o].reverse(),.08,.26,-1.05,.28))});
  K.use(t,()=>{const p=[[x0,-2],[x0,0],[W,0],[W,-2]];K.cornice(p,8.8,.55,.8,false);K.cornice(p,15.9,.6,.8,false);for(const u of[-5.4,-1.9,1.9,5.4]){K.pilaster(c+u,.8,0,8.8,.25);K.pilaster(c+u,.75,10,15.9,.22)}K.cross(c,21.8,-.5,1.7);for(const s of[-1,1])K.obelisk(c+s*5.4,16.8,-.4,2.4,.6);K.fine(()=>K.use(M.marble,()=>{K.statue(c,17.7,-.4,1.8);K.statue(c-3.6,9.8,.3,.01)}))});
  body(K,6.8,17.1,-26,-1.7,16,3.4);body(K,3.1,17.1,-36.4,-26,13,3);
  K.at(3.2,0,-3.3,0,()=>{K.use(g,()=>stage(K,3.15,.3,-3,16,i=>i<1||i>2?[{x:0,y:2.4,w:1,h:1.8,kind:'lead',frame:.2},{x:0,y:8,w:1,h:2,kind:'lead',frame:.2,hood:'flat'},{x:0,y:12.4,w:.9,h:.9,top:'oval',kind:'lead',frame:.2}]:[],{wall:M.white,corner:g}));K.use(t,()=>{K.band(chsq(3.15,.3),9.4,.35,.2);K.cornice(chsq(3.15,.3),15.3,.45,.7)});belfry(K,2.9,16,21.5,{cap:M.blue,dome:3.4,op:[1.5,3.2],wall:g})});
}

export function almas(K,L,H){const s=712/13,P=(x0,y0,x1,y1)=>pic('almas',2048,1540,[x0*s,828+(13-y1)*s,x1*s,828+(13-y0)*s],x0,y0,x1,y1),t=M.carvedW,g=M.graniteW,c=8.7;
  // front with its curved gable
  const top=[];for(let i=0;i<=16;i++){const a=i/8-1;top.push([c+4*a,10.9+2.6*Math.pow(Math.cos(a*PI/2),.9)*(Math.abs(a)>.98?0:1)])}
  K.facade(8,10.9,[door(c,.35,2,3.7,{top:'seg',col:M.wood,hood:'vol'}),lead(c,5.9,2.1,3.7,{top:'round',p:.2,hood:'seg'})],{x0:4.7,outline:[[4.7,0],[12.7,0],...top.slice().reverse()],art:P(0,0,12.7,13),trim:t});
  K.use(g,()=>{K.facade(8,0,[],{x0:4.7,y0:-3});K.box(4.7,c-1.3,-3,.8,0,.12,'bd');K.box(c+1.3,12.7,-3,.8,0,.12,'bd')});
  K.use(t,()=>{K.ribbon(top.slice().reverse(),.05,.34,-.5,.35);K.cornice([[4.7,0],[12.7,0]],10.2,.4,.55,false);for(const x of[5,12.4]){K.pilaster(x,.6,.8,10.2,.2);K.urn(x,11,.05,.85)}K.cross(c,13.7,-.1,1.6)});K.use(M.granite,()=>steps(K,c,2.8,H(c,2)-.1,.35,0));
  // tower on the left
  K.at(2.35,0,-2.35,0,()=>{const h=2.35;for(const[i,a]of[[0,0],[3,-PI/2],[1,PI/2]])K.at(0,0,0,a,()=>K.at(0,0,h,0,()=>{K.facade(4.7,11,i===0?[lead(0,1.1+.3,.9,1.7),lead(0,9.6,.8,.8,{top:'oval',frame:.16})]:[],{x0:-h,y0:.7,trim:t,art:P(0,0,4.7,13).map((v,q)=>q===1||q===3?v-h:v)});K.use(t,()=>{K.box(-h,-h+.45,-3,11,0,.1,'bd');K.box(h-.45,h,-3,11,0,.1,'bd');K.box(-h,h,-3,.8,0,.12,'bd')})}));K.use(t,()=>K.cornice(K.rect(-h,h,-h,h),10.5,.4,.55));belfry(K,2.1,11,15.6,{wall:M.bluew,trim:t,cap:M.carvedW,dome:2.4,op:[1.2,2.5]})});
  // the long side on Rua de Fernandes Tomás
  K.wall(12.65,0,12.7,-25.8,0,l=>{K.facade(l,10.4,[door(7.4,H(14,-7)+.15,1.5,3,{hood:'flat',col:M.wood}),...[3.9,11.2,17.4,22.6].map(x=>lead(x,7.6,1.5,2.1,{top:'seg'}))],{y0:.4,art:pic('almas',2048,1540,[0,0,2048,824],0,.9,l,10.6),trim:t});K.use(g,()=>{const q=H(14,-7)+.1;K.box(0,6.35,-3,1.1,0,.12,'bd');K.box(8.45,l,-3,1.1,0,.12,'bd');K.box(6.3,8.5,-3,Math.max(.4,q),0,.14,'bd')});K.use(t,()=>{K.cornice([[0,0],[l,0]],10,.4,.55,false);for(const x of[.3,l-.3])K.pilaster(x,.55,1,10,.15)})});
  K.use(M.white,()=>K.prism([[4.7,-.6],[12,-.6],[12,-25.7],[4.7,-25.7]],-3,10.4,false));K.gable(4.7,12.7,-25.8,-.5,10.5,2.4,'z',.3,M.roof,M.white)}

export function ildefonso(K,L,H){const W=15.9,c=8,t=M.carved,g=M.granite,f=2.6,P=[...['ildefonso',0,f,16,f+16]]; // raised over a flight of steps
  K.at(0,f,0,0,()=>{const A=['ildefonso',0,0,16,16];
    K.at(0,0,.7,0,()=>{const o=scrollGable(4.5,11.4,13.4,4.4,{sh:.2,mid:.5,flat:.25});K.facade(6.9,13.4,[door(c,.1,2.4,4.6,{top:'flat',col:M.wood,hood:'tri'}),lead(c,7,2,3.6,{top:'seg',hood:'seg'})],{x0:4.5,outline:[[4.5,0],[11.4,0],...o.slice().reverse()],art:A,trim:t,edge:true,depth:.7});
      K.use(t,()=>{K.ribbon(o.slice().reverse(),.06,.3,-.6,.35);K.cornice([[4.5,-.7],[4.5,0],[11.4,0],[11.4,-.7]],12.2,.5,.7,false);for(const x of[4.75,11.15])K.pilaster(x,.5,0,12.2,.16);K.cross(c,18,-.1,1.7);K.box(4.5,11.4,5.75,6.05,0,.16,'b')})});
    for(const x of[2.25,13.6])K.at(x,0,-2.25,0,()=>{const h=2.25;for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>K.at(0,0,h,0,()=>{const a=[A[0],A[1]-(i%2?2.25:x),0,A[3]-(i%2?2.25:x),16];K.facade(4.5,13,i===0?[lead(0,6.05,.9,.7,{frame:.12}),lead(0,11.75,.7,.7,{frame:.12,top:'oval'})]:[],{x0:-h,y0:0,art:a,trim:t});K.use(t,()=>{for(const s of[-1,1])K.box(s*h-(s>0?.4:0),s*h+(s>0?0:.4),0,13,0,.1,'bd');K.box(-h,h,0,.9,0,.14,'bd')})}));K.use(t,()=>K.cornice(K.rect(-h,h,-h,h),12.2,.5,.7));belfry(K,2.05,13,17.6,{wall:M.bluew,dome:2.6,op:[1.2,2.5]})});
    // sides
    for(const[a,b]of[[[W-.1,-4.5],[W-.1,-26.1]],[[0,-25.8],[0,-4.5]]])K.wall(...a,...b,0,l=>{K.use(M.white,()=>K.facade(l,12.6,rows(l,3,[{y:7.2,w:1.4,h:2.6,top:'seg',kind:'lead',frame:.25}]),{y0:-4}));K.use(t,()=>{K.cornice([[0,0],[l,0]],12.2,.4,.6,false);K.box(0,l,-4,.9,0,.12,'bd')})});
    K.use(M.white,()=>K.prism([[.4,-1],[15.4,-1],[15.4,-26],[.4,-26]],-4,12.7,false));K.gable(0,W-.1,-26,-1,12.8,3.6,'z',.35,M.roof,M.white);body(K,3.9,11.8,-37.4,-26,10.5,2.4)});
  K.use(M.granite,()=>{K.box(-.3,W+.2,-5,f,-3,2.4,'bd');K.at(0,0,2.4,0,()=>steps(K,c,9,H(c,6)-.2,f,0,.36))});K.use(t,()=>{for(const s of[0,1]){const a=s?12.9:-.2,b=s?W+.1:3.1;K.at(0,0,2.2,0,()=>K.balustrade(a,b,f))}K.at(-.1,0,2.2,-PI/2,()=>0)})}

export function congregados(K,L,H){const W=17.9,c=9,t=M.carved,A=['congregados',0,0,18,23],e=17.2;
  const o=scrollGable(.5,W-.5,e,6.4,{sh:.18,mid:.55,flat:.3});
  K.facade(W,e,[door(c,.4,2.5,5,{top:'seg',col:M.green,hood:'vol',p:.25}),lead(c,11,2.1,4.3,{top:'round',hood:'seg',p:.2}),lead(3.25,8.2,1.7,3.2,{top:'seg',hood:'seg',p:.16}),lead(14.75,8.2,1.7,3.2,{top:'seg',hood:'seg',p:.16})],{outline:[[0,0],[W,0],[W,e],...o.slice().reverse(),[0,e]],art:A,trim:t,depth:.6});
  K.use(t,()=>{K.box(0,c-1.6,-3,1.3,0,.16,'bd');K.box(c+1.6,W,-3,1.3,0,.16,'bd');K.box(c-1.6,c+1.6,-3,0,-.3,0,'bd');K.ribbon(o.slice().reverse(),.08,.34,-.8,.35);K.cornice([[0,-2],[0,0],[W,0],[W,-2]],16.4,.6,.9,false);K.box(1.2,W-1.2,7.5,7.8,0,.14,'b');for(const x of[.55,5.6,12.4,W-.55])K.pilaster(x,x<1||x>17?1.1:.85,1.2,16.4,.26,0,'ionic');for(const x of[1,W-1])K.urn(x,18,-.2,1.3);K.cross(c,23.7,-.2,1.9);K.fine(()=>{K.shield(c,7.6,.2,.9);K.use(M.marble,()=>K.statue(c,17.9,.3,.01))})});
  K.use(M.granite,()=>steps(K,c,3.4,H(c,2)-.1,.4,0));body(K,.1,W,-29.2,-.9,16.6,3.6);body(K,3.7,13.8,-41,-29.2,14,2.6)}

export function trindade(K,L,H){const W=17.9,c=W/2,g=M.granite,t=M.carved,b=.6;
  K.use(g,()=>{K.facade(W,11,[-5.2,0,5.2].map((d,i)=>door(c+d,b,i===1?2.6:2.1,i===1?5.4:4.6,{top:'round',col:M.green,hood:i===1?'flat':null,d:.9})),{y0:-3,depth:.7});K.facade(W,19,[-5.2,0,5.2].map((d,i)=>lead(c+d,12.4,1.7,i===1?4:3.4,{hood:i===1?'seg':'tri'})),{y0:11,depth:.6})});
  K.use(t,()=>{const p=[[0,-3],[0,0],[W,0],[W,-3]];K.cornice(p,10.2,.55,.8,false);K.cornice(p,18.2,.75,1,false);K.band(p,-3,4.2,.15,false);for(const u of[-8.2,-2.75,2.75,8.2]){K.pilaster(c+u,1.05,1.2,10.2,.32);K.pilaster(c+u,1,11,18.2,.3,0,'ionic')}for(const s of[-1,1])K.at(0,0,-.4,0,()=>K.balustrade(s<0?.4:c+4,s<0?c-4:W-.4,19.2,0,1.1));for(const s of[-1,1])for(const u of[8.2,4.4])K.urn(c+s*u,20.3,-.4,.95);K.fine(()=>K.shield(c,8.9,.1,.9))});K.use(g,()=>steps(K,c,15,H(c,3)-.1,b,0));
  // tall tower over the middle of the front
  K.at(c,0,-3.9,0,()=>{const h=3.6;K.use(g,()=>{K.prism(K.rect(-h,h,-h,h),17,20,true);stage(K,3.4,.5,20,27.6,i=>[lead(0,22,1.4,2.6,{top:'seg',hood:'seg'})],{});});K.use(t,()=>{K.cornice(chsq(3.4,.5),26.8,.55,.8);for(let i=0;i<4;i++)K.at(0,0,0,i*PI/2,()=>K.clock(0,26,3.42,.7))});K.cap(chsq(3.6,.5),27.55);
    K.use(g,()=>stage(K,3.05,.6,27.6,36.4,()=>[{x:0,y:29,w:1.9,h:5.2,top:'round',kind:'void',frame:.3,key:1}],{back:true,depth:.7,deco:()=>{K.use(t,()=>{for(const s of[-1,1])K.pilaster(s*1.95,.7,28,35.5,.22,0,'ionic')});K.at(0,31.4,-1.6,0,()=>K.bell(0,0,0,.55))}}));under(K,2.6,36);K.use(t,()=>{K.cornice(chsq(3.05,.6),35.5,.7,.95);K.cap(chsq(3.7,.7),36.5);for(let i=0;i<4;i++)K.at(0,36.5,0,i*PI/2,()=>K.urn(2.8,0,2.8,1.2));K.prism(oct(2.4),36.5,39.6);K.cornice(oct(2.4),39.1,.3,.5);K.lathe(0,0,[[2.5,39.6],[2.4,40.8],[1.8,42.2],[1,43.2],[.8,43.6],[.8,45],[1,45.1],[.6,45.8],[0,46.6]],8,{sm:true})});vane(K,0,46.3,0,2)});
  body(K,.2,W-.2,-36.5,-1,17.6,3.8);body(K,-6,24,-53.4,-36.5,17,3.6);body(K,.1,W-.1,-78.6,-53.4,17,3.6);
  K.at(c,0,-45,PI/8,()=>{K.use(M.white,()=>K.lathe(0,0,[[8.6,18],[8.6,23.4]],16));K.use(t,()=>K.lathe(0,0,[[8.6,23],[9.1,23.4],[9.1,23.8],[8.4,24]],16));K.use(M.lead,()=>K.lathe(0,0,[[8.6,23.9],[8,26.4],[6.2,29],[3.6,30.8],[1.4,31.4]],16,{sm:true}));K.use(t,()=>K.lathe(0,0,[[1.4,31.2],[1.4,33.4],[1.7,33.5],[.8,34.4],[0,34.8]],8))});
  // the hospital of the order on both sides
  const win=[{y:1.4,w:1.2,h:2.4,frame:.2},{y:5.6,w:1.2,h:2.5,frame:.2,sill:1,hood:'flat'},{y:9.8,w:1.2,h:2.2,frame:.2,sill:1}],ops=l=>l>4?rows(l,Math.round(l/3.1),win):[];
  for(const p of[[[17.9,-3.5],[33.1,-3.6],[32.4,-105],[22.9,-105],[24,-53],[24,-36.6],[17.9,-36.6]],[[-14,-3.2],[0,-3.3],[0,-36.5],[-6,-36.5],[-6.1,-53.4],[-7.5,-68],[-9,-85.4],[-10.1,-100.4],[-20.5,-100.1],[-17,-53.8]]]){block(K,p,-3,14,ops,{wall:M.cream,quoin:.6,plinth:.9,cor:.45});K.use(M.roof,()=>{K.sweep(p,[[.4,14.3],[-3.6,16.6]]);});K.use(M.slate,()=>K.cap(p,14.2))}}
