import {M,Kit,stage,chsq,oct,shift,vane,block,rows,under,steps} from './parts.js';
const PI=Math.PI;
export function clerigos(K,L,H){ // the Clerics' church, their house and their tower
  const gt=H(8,-69),y=2.3; // the church floor lies above the street in front
  // ---- front
  const W=14.9,x0=.2,x1=W-.2,cx=W/2;
  K.use(M.graniteW,()=>{
    K.facade(x1-x0,11.4,[{x:cx,y,w:2.3,h:4.3,top:'seg',kind:'door',frame:.35,p:.22,d:.8},{x:cx-4.6,y:y+.6,w:1.2,h:2.6,top:'round',kind:'lead',frame:.25,hood:'seg'},{x:cx+4.6,y:y+.6,w:1.2,h:2.6,top:'round',kind:'lead',frame:.25,hood:'seg'}],{x0,y0:-3,depth:.6});
    K.at(0,0,-.25,0,()=>K.facade(x1-x0-.6,19.4,[{x:cx,y:13.4,w:2.2,h:3.7,top:'round',kind:'lead',frame:.35,p:.25,hood:'vol'},{x:cx-4.5,y:13.6,w:1.3,h:2.7,top:'round',kind:'blind',frame:.22,hood:'seg'},{x:cx+4.5,y:13.6,w:1.3,h:2.7,top:'round',kind:'blind',frame:.22,hood:'seg'}],{x0:x0+.3,y0:11.4}));
    K.box(x0,x0+.01,-3,19.4,-2,0,'fbd');K.face([x0,-3,-2],[x0,-3,0],[x0,19.4,0],[x0,19.4,-2]);K.face([x1,-3,0],[x1,-3,-2],[x1,19.4,-2],[x1,19.4,0]);
    // the restless gable
    const o=[],g=t=>{const s=Math.abs(t);return s<.34?5.4+1.1*Math.cos(s/.34*PI/2):s<.62?2.6+2.2*Math.cos((s-.34)/.28*PI/2):1.1+1.5*Math.pow(Math.max(0,1-(s-.62)/.38),2)};for(let i=0;i<=30;i++){const t=i/15-1;o.push([cx+t*6.9,19.4+g(t)])}
    K.plate([[cx-6.9,19.4],[cx+6.9,19.4],...o.slice().reverse()],[],-1,-.2,{back:true});K.use(M.carvedW,()=>K.ribbon(o.slice().reverse(),.12,.3,-1.05,.3));
    K.use(M.dark,()=>K.box(cx-1.05,cx+1.05,20.1,22.5,-.25,-.19,'bd'));K.use(M.carvedW,()=>{K.plate(Kit.shape({x:cx,y:20,w:2.6,h:2.8,top:'round'}),[Kit.shape({x:cx,y:20.3,w:1.8,h:2.2,top:'round'})],-.2,.12);K.shield(cx,24.2,-.1,1.05);K.cross(cx,25.7,-.6,2.2,.2)});
    K.fine(()=>{K.use(M.marble,()=>{K.statue(cx-4.5,13.7,.05,2.1);K.statue(cx+4.5,13.7,.05,2.1);K.statue(cx,20.3,-.1,1.7)});K.shield(cx,y+6.4,.15,1.1)})});
  K.use(M.carvedW,()=>{const p=[[x0,-2],[x0,0],[x1,0],[x1,-2]];K.cornice(p,10.6,.75,.95,false);K.cornice(p,18.8,.8,.95,false);K.band(p,-3,y+2.6,.18,false);
    for(const s of[-1,1])for(const u of[2.45,6.5]){K.pilaster(cx+s*u,1,y-.2,10.6,.35,0,'ionic');K.pilaster(cx+s*u,.9,11.8,18.8,.3,-.25,'corinth')}
    K.pediment(cx,4.6,y+5.2,1.25,.1,.7,'vol');for(const s of[-1,1]){K.urn(cx+s*6.6,20.7,-.4,1.15);K.urn(cx+s*4.2,23.4,-.5,.9)}});
  // ---- stairs in two arms before the door
  K.use(M.granite,()=>{const n=13;K.box(cx-2.2,cx+2.2,-3,y,0,2.6,'bd');for(const s of[-1,1])for(let i=0;i<n;i++){const a=cx+s*(2.2+i*.33),b=cx+s*(2.2+(i+1)*.33);K.box(Math.min(a,b),Math.max(a,b),-3,y-(i+1)*y/n,0,2.6,'bd')}
    K.at(0,0,2.6,0,()=>{K.balustrade(cx-2.2,cx+2.2,y);K.fine(()=>{K.shield(cx,y-1.2,.05,.8)})});
    for(const s of[-1,1]){K.roll(cx+s*2.2,y,2.6,s<0?0:0,()=>0);const A=[cx+s*2.2,y+.02],B=[cx+s*6.5,.1];for(const h of[0,.9])K.face(...(s>0?[[A[0],A[1]+h,2.75],[B[0],B[1]+h,2.75],[B[0],B[1]+h+.2,2.75],[A[0],A[1]+h+.2,2.75]]:[[B[0],B[1]+h,2.75],[A[0],A[1]+h,2.75],[A[0],A[1]+h+.2,2.75],[B[0],B[1]+h+.2,2.75]]));
      const P=[A,B];K.use(M.carved,()=>{K.plate([[A[0],A[1]+.9],[B[0],B[1]+.9],[B[0],B[1]+1.1],[A[0],A[1]+1.1]],[],2.44,2.76,{back:true});K.fine(()=>{for(let i=1;i<13;i++){const t=i/13,X=A[0]+(B[0]-A[0])*t,Y=A[1]+(B[1]-A[1])*t;K.lathe(X,2.6,[[.06,Y],[.1,Y+.35],[.05,Y+.65],[.08,Y+.92]],5)}});K.box(B[0]-.22,B[0]+.22,-3,1.3,2.38,2.82,'d');K.ball(B[0],1.5,2.6,.24)})}});
  // ---- the oval nave
  const N=22,ov=[];for(let i=0;i<N;i++){const a=PI/2-2*PI*i/N;ov.push([7.65+9.7*Math.cos(a)*(1-.12*Math.sin(a)**2),-15.6+9.4*Math.sin(a)])}
  K.use(M.white,()=>K.prism(ov,-1,17.2,false));K.use(M.carved,()=>{K.cornice(ov,16.6,.6,.8);K.band(ov,-1,3.2,.15);K.fine(()=>ov.forEach((p,i)=>{if(i%2)return;const q=ov[(i+1)%N];K.wall(p[0],p[1],q[0],q[1],0,L=>{K.pilaster(.1,.7,2,16.6,.22);K.opening({x:L/2+.3,y:10,w:1.2,h:2.6,top:'round',kind:'none',frame:.22},.1,M.carved);K.use(M.glass,()=>K.box(L/2-.3,L/2+.9,10,12.3,0,.03,'bd'))})}))});
  K.use(M.roof,()=>{const a=ov.map(p=>[7.65+(p[0]-7.65)*1.04,-15.6+(p[1]+15.6)*1.04]);for(let i=0;i<N;i++){const p=a[i],q=a[(i+1)%N];K.face([p[0],17.4,p[1]],[q[0],17.4,q[1]],[7.65+(q[0]-7.65)*.12,23.4,-15.6+(q[1]+15.6)*.12],[7.65+(p[0]-7.65)*.12,23.4,-15.6+(p[1]+15.6)*.12])}});
  K.use(M.carved,()=>{K.at(7.65,23,-15.6,0,()=>{K.prism(oct(1.3),0,2.2);K.lathe(0,0,[[1.6,2.1],[1.6,2.4],[1,3.1],[.2,3.6],[0,4.2]],8)})});K.use(M.white,()=>{K.prism(K.rect(1.5,14,-8,-1.3),-1,17.5);K.prism(K.rect(.6,14.9,-34,-24.2),-1,17.5,false)});
  K.gable(.6,14.9,-34,-23,17.5,3.4,'z');
  // ---- the house of the brotherhood, four floors with many windows
  const y1=20.2,h=[[15.3,-34],[15.5,-55.1],[12.9,-65.6],[2.8,-65.6],[.2,-55],[.4,-34]].reverse(),hh=h.slice().reverse();const path=[[.4,-34],[.2,-55],[2.8,-65.6],[12.9,-65.6],[15.5,-55.1],[15.3,-34]].reverse();
  block(K,path,-1,y1,L=>L>7?rows(L-1,Math.round(L/2.9),[{y:3.4,w:1.1,h:1.9,frame:.2},{y:7.2,w:1.15,h:2.4,frame:.2,sill:1,hood:'flat'},{y:11.6,w:1.15,h:2.4,frame:.2,sill:1,hood:'flat'},{y:16,w:1.1,h:1.9,frame:.2}],.5):[],{wall:M.white,quoin:.7,plinth:2.6,cor:.55});
  K.use(M.roof,()=>{const c=[[7.8,-37],[7.8,-60]],Y=y1+.4,T=y1+4.2,q=path.map(p=>[7.8+(p[0]-7.8)*1.05,p[1]]);// facets towards a ridge
    for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],ra=a[1]>-45?c[0]:c[1],rb=b[1]>-45?c[0]:c[1];K.face([a[0],Y,a[1]],[b[0],Y,b[1]],[rb[0],T,rb[1]],...(ra===rb?[]:[[ra[0],T,ra[1]]]))}});
  // ---- the tower
  K.at(8,gt,-69.2,0,()=>tower(K));
}
function tower(K){
  const g=M.granite,c=M.carved;K.m=g;const dS=w=>({kind:'door',col:M.green});
  const cor=(h,ch,y,d,t)=>K.use(c,()=>K.cornice(chsq(h,ch),y,d,t));
  // 1: great plain foot with the door and inscription
  stage(K,4.15,1.1,-3,13.2,i=>i===2||i===1?[{x:0,y:.5,w:1.5,h:3.1,top:'round',kind:'door',frame:.35,p:.25,hood:'vol'},{x:0,y:8.4,w:1.1,h:1.5,top:'oval',kind:'lead',frame:.28}]:[{x:0,y:4,w:1,h:2,kind:'lead',frame:.25,hood:'flat'},{x:0,y:8.4,w:1.1,h:1.5,top:'oval',kind:'lead',frame:.28}],{deco:i=>{K.use(c,()=>{for(const s of[-1,1])K.pilaster(s*2.65,.75,-1,12.4,.22);K.box(-1.5,1.5,5.4,7.3,0,.14,'b');K.fine(()=>K.shield(0,11.3,.05,.75))})}});
  K.use(c,()=>K.band(chsq(4.15,1.1),-3,4,.25));cor(4.15,1.1,12.4,.65,.9);
  // 2
  stage(K,3.98,1.05,13.2,24.6,()=>[{x:0,y:15.6,w:1.5,h:3.4,top:'seg',kind:'lead',frame:.32,p:.2,hood:'vol',sill:1}],{deco:i=>K.use(c,()=>{for(const s of[-1,1])K.pilaster(s*2.5,.7,13.9,23.8,.2);K.fine(()=>{K.shield(0,21.9,.05,.8);K.box(-1.1,1.1,14.2,15,0,.12,'b')})})});cor(3.98,1.05,23.8,.6,.85);
  // 3
  stage(K,3.88,1,24.6,35.4,()=>[{x:0,y:26.6,w:1.5,h:3.6,top:'round',kind:'lead',frame:.32,p:.2,hood:'tri'}],{deco:i=>{K.use(c,()=>{for(const s of[-1,1])K.pilaster(s*2.45,.7,25.2,34.6,.2,0,'ionic');K.box(-1.6,1.6,26,26.35,0,.7,'b')});K.at(0,0,.55,0,()=>K.use(c,()=>K.balustrade(-1.5,1.5,26.35,0,.95,1.5)));K.use(c,()=>K.fine(()=>K.shield(0,33,.05,.7)))}});cor(3.88,1,34.6,.7,.95);
  // 4: the bells
  K.cap(chsq(3.8,1),35.6);
  stage(K,3.8,1,35.4,48.2,()=>[{x:0,y:37.4,w:2.3,h:7.6,top:'round',kind:'void',frame:.4,p:.25,key:1}],{back:true,depth:.95,deco:i=>{K.use(c,()=>{for(const s of[-1,1])K.pilaster(s*2.3,.85,36,47.2,.28,0,'corinth')});K.at(0,0,-.1,0,()=>K.use(c,()=>K.balustrade(-1.1,1.1,37.4,0,1,2.2)));K.at(0,41,-1.5,0,()=>K.bell(0,0,0,.62))}});under(K,3,48);
  K.use(c,()=>{K.cornice(chsq(3.8,1),47.1,1.05,1.35);K.cap(chsq(4.8,1.2),48.55);
    for(let i=0;i<4;i++)K.at(0,48.55,0,i*PI/2,()=>{K.at(0,0,4.45,0,()=>K.balustrade(-3.3,3.3,0,0,1.15,2.2));K.at(3.88,0,3.88,PI/4,()=>K.balustrade(-.78,.78,0,0,1.15,1.6));K.urn(3.45,1.1,4.45,1.05);K.urn(4.45,1.1,3.45,1.05)})});
  // 5: the upper, narrower room with the dials
  K.use(M.granite,()=>{K.cap(chsq(2.75,.85),49.6);stage(K,2.75,.85,48.5,59,()=>[{x:0,y:50.6,w:1.35,h:3.9,top:'round',kind:'void',frame:.28,p:.2}],{back:true,depth:.6,deco:i=>{K.use(c,()=>{for(const s of[-1,1])K.pilaster(s*1.55,.6,49.6,58,.22,0,'ionic');});K.clock(0,56.6,.06,.78);K.use(c,()=>{K.pediment(0,2.6,57.6,.7,0,.55,'seg')})}});under(K,2.2,54.9)});
  K.use(c,()=>{K.cornice(chsq(2.75,.85),58.4,.75,1);K.cap(chsq(3.35,1),59.45);for(let i=0;i<4;i++)K.at(0,59.4,0,i*PI/2,()=>{K.urn(2.7,0,2.05,1.2);K.urn(2.05,0,2.7,1.2);K.shield(0,1,2.7,.6)});
    // bulb, lantern and iron cross
    K.lathe(0,0,[[2.35,59.4],[2.4,60.6],[2.62,61.2],[2.55,62.4],[2.15,63.8],[1.55,65],[1.2,65.8],[1.35,66.1],[1.35,66.4]],8,{sm:true});for(let i=0;i<8;i++)K.at(0,0,0,i*PI/4+PI/8,()=>K.sweep([[-.14,0],[.14,0]],[[2.42,59.5],[2.7,61.2],[2.64,62.4],[2.24,63.8],[1.62,65],[1.25,66]],false));
    K.lathe(0,0,[[.55,66.3],[.55,69]],8);for(let i=0;i<8;i++){const a=i*PI/4;K.lathe(Math.cos(a)*1,Math.sin(a)*1,[[.13,66.4],[.11,69]],5)}K.lathe(0,0,[[1.35,68.9],[1.4,69.3],[1.25,69.9],[.7,70.6],[.4,71.2],[.45,71.4],[.15,71.9],[0,72]],8,{sm:true})});
  vane(K,0,71.8,0,3.8);
}
