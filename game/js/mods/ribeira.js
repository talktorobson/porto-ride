// The two banks as people know them: the Muro da Ribeira with its arches, the raised walk of the Muro dos Bacalhoeiros, the arcade of Praça da Ribeira,
// the granite front of Sandeman and the low glass pavilions on the quays. What the plain houses look like is in pipeline/known_ribeira.json.
import * as THREE from 'three';
import {Kit,M,mk,stoneMaterial} from './centre/kit.js';
import {MURO as WALL,overMuro} from '../style.js';
const OX=-60,OZ=560,STEEL=mk(4,0x2c3236,.45,.4),DECK=mk(4,0x8f8a82,.8),DOORS=[M.green,M.red,M.wood,mk(4,0x23405a,.5)];
const top=x=>12.4+(x+153)/185*1.6; // the walk on the wall climbs gently towards the bridge
// west side of the square, south to north, and the corner house on the river
const ARCADE=[[[-185.3,573.9],[-188.2,558]],[[-188.2,551.3],[-190.1,542.6]],[[-190.1,542.6],[-194.7,524.1]],[[-196.6,575.4],[-186.5,574.2]]];
const CAFE=[[-235.4,592.6],[-269.1,597.5],[-266.4,606],[-235.4,601.6]],KIOSK=[[-205.5,856],[-230.6,863.5],[-228.6,870],[-203.6,862.5]],RIO=[[-322.3,889.3],[-357.1,899.8],[-354.5,908.5],[-319.7,898]];
/** One sheet: the boards with the names over the arches, and three lit rooms behind the glass. */
function sheet(names,an){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),at={},cell=(k,X,Y,w,h,f)=>{at[k]=[X/W,1-(Y+h)/H,w/W,h/H];x.save();x.translate(X,Y);x.beginPath();x.rect(0,0,w,h);x.clip();f(w,h);x.restore()};
  for(let q=0;q<3;q++)cell('room'+q,q*341,0,340,256,(w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a1613');g.addColorStop(.6,'#33271c');g.addColorStop(1,'#120e0b');x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){x.fillStyle='rgba(20,12,8,.8)';x.fillRect(20,70+j*28,w-40,3);for(let i=0;i<26;i++){x.fillStyle=['#43201a','#6d5a36','#22352a','#77705f','#2f1f15'][(i*7+j*5+q)%5];const t=8+(i*13+j*7+q*3)%12;x.fillRect(24+i*11.4,70+j*28-t,7,t)}}
    x.fillStyle='rgba(30,18,10,.92)';x.fillRect(0,190,w,66);for(let i=0;i<4;i++){const X=42+i*85,r=x.createRadialGradient(X,34,0,X,34,60);r.addColorStop(0,'rgba(255,226,160,.9)');r.addColorStop(.12,'rgba(255,190,100,.38)');r.addColorStop(1,'rgba(255,170,80,0)');x.fillStyle=r;x.fillRect(X-60,0,120,110)}});
  const ink=[['#20302a','#efe6cf'],['#5a1a18','#f4e7cb'],['#efe8d8','#2b2420'],['#1d3850','#f2ede0'],['#33241a','#ecd3a0']],fam=['600 34px Georgia,serif','italic 600 34px Georgia,serif','600 30px "Helvetica Neue",Arial,sans-serif'];
  names.forEach((n,i)=>cell(n,(i%3)*341,262+(i/3|0)*50,340,46,(w,h)=>{const[a,b]=ink[(n.length*3+i)%5];x.fillStyle=a;x.fillRect(0,0,w,h);x.fillStyle=b;x.font=fam[(n.length+i)%3];x.textAlign='center';x.fillText(n,w/2,34,w-24)}));
  cell('SANDEMAN',0,962,682,60,(w,h)=>{x.fillStyle='#a8a093';x.fillRect(0,0,w,h);x.fillStyle='#24211e';x.font='600 52px Georgia,serif';x.textAlign='center';x.fillText('S A N D E M A N',w/2,48,w-20)});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=an;return{at,mat:new THREE.MeshStandardMaterial({map:t,roughness:.45,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16})}}
export async function init(G){
  const W=G.world,N=W.net,K=new Kit(OX,OZ),H=(x,z)=>W.heightAt(x,z),D=await(await fetch('world/places.json')).json();
  for(const p of[[-150,560],[-145,562],[-137,560.5],[-100,557],[-252,595],[-252,600.5],[-338.4,898.9],[-227.3,866.1],[-214.7,862.3]])G.hideAt(...p);
  // the houses behind the wall look out over it (the mesh worker does the same)
  const open=v=>{for(const b of v.list){const R=b.ring,n=R.length;for(let i=0;i<n;i++)if(b.ef[i]===0&&overMuro(R[i],R[(i+1)%n]))b.ef[i]=2}return v},set=G.houses.set;for(const v of G.houses.values())open(v);G.houses.set=function(k,v){return set.call(this,k,open(v))};
  // the map's garden walls on the climb to the bridge: there is a rail there, below
  const nw=G.noWall;G.noWall=(x,z)=>x>-12&&x<72&&z>534.5&&z<553||x>5&&x<14&&z>474&&z<497||x>-466&&x<-412&&Math.abs(z-574.5-(x+465.5)*.593)<1.5||x>-438&&x<-412&&Math.abs(z-576.5-(x+437)*.23)<1.5||nw(x,z);
  const names=[],pic=(art,x0,x1,y0,y1,z,k)=>{const[u,v,w,h]=art[k],sx=(x1-x0)/w,sy=(y1-y0)/h;K.plate([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],[],z-.02,z,{edge:false,art:['s',x0-u*sx,y0-v*sy,x0-u*sx+sx,y0-v*sy+sy]})};
  // ---- streets that pass under the wall, and the walk on top of it
  const pass=[];for(let s=0;s<N.count;s++){const nm=N.names[N.name[s]];for(let i=N.off[s];i<N.off[s+1]-1;i++){const x=(N.px[i]+N.px[i+1])/2,z=(N.pz[i]+N.pz[i+1])/2,riba=x>-300&&x<40&&z>530&&z<612,gaia=x>-480&&x<0&&z>790&&z<950;if(!riba&&!gaia)continue;
      const br=(N.lv[i]|N.lv[i+1])&1;if(nm==='Rua de Cima do Muro'&&br)continue;if(nm==='Muro dos Bacalhoeiros'&&br){G.skipDeck.add(s);continue}
      // short footways the map calls bridges but that lie on the ground
      if(br&&Math.abs((N.py[i]+N.py[i+1])/2-H(x,z))<1.3&&N.w[s]<30)G.skipDeck.add(s);if(!br&&riba)pass.push([N.px[i],N.pz[i],N.px[i+1],N.pz[i+1]])}}
  for(const d of W.decks){if(d.seg<0||N.names[N.name[d.seg]]!=='Rua de Cima do Muro')continue;d.ay=top(d.ax);d.by=top(d.bx);G.skipDeck.add(d.seg)}
  for(let s=0;s<N.count;s++)if(N.names[N.name[s]]==='Rua de Cima do Muro')for(let i=N.off[s];i<N.off[s+1];i++)if(N.lv[i]&1&&N.px[i]<31)N.py[i]=top(N.px[i]);
  const under=(ax,az,bx,bz)=>{const o=[];for(const[px,pz,qx,qz]of pass){const dx=bx-ax,dz=bz-az,ex=qx-px,ez=qz-pz,q=dx*ez-dz*ex;if(Math.abs(q)<1e-6)continue;const t=((px-ax)*ez-(pz-az)*ex)/q,u=((px-ax)*dz-(pz-az)*dx)/q;if(t>0&&t<1&&u>=-.05&&u<=1.05)o.push(t)}return o};
  // ---- bays of the wall: shops, doors and passages
  const front=[[2,3],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11]],bays=[];for(const[i,j]of front){const a=WALL[i],b=WALL[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/4.25)),P=under(...a,...b);for(let k=0;k<n;k++){const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;bays.push({a,b,L,k,n,x,z,w:L/n,y:H(x-(b[1]-a[1])/L*.8,z+(b[0]-a[0])/L*.8),pass:P.some(p=>p>=k/n&&p<(k+1)/n),name:null})}}
  for(const[x,z,,nz,,,name]of D.list){if(nz<.9||x<-154||x>33||z<534||z>565)continue;let e=null,bd=3.6;for(const q of bays){const d=Math.hypot(q.x-x,q.z-z);if(d<bd&&!q.pass&&!q.name){bd=d;e=q}}if(e){e.name=name;if(!names.includes(name))names.push(name)}}
  const S=sheet(names,Math.min(4,G.renderer.capabilities.getMaxAnisotropy())),A=S.at;
  bays.forEach((q,m)=>{const{a,b,L,k,w,y}=q,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,p=[a[0]+ux*w*k,a[1]+uz*w*k],r=[p[0]+ux*w,p[1]+uz*w],h=top(q.x)-y,aw=Math.min(2.8,w-1),ah=Math.min(3.25,h-1.25),o={x:w/2,y:0,w:aw,h:ah,top:'round',kind:'void',frame:.3,p:.07};
    K.root(...p,...r,y,()=>{K.use(m%5===2?M.graniteD:M.granite,()=>K.facade(w,h,[o],{y0:-1.2,depth:q.pass?4.4:.55}));
      K.use(M.carved,()=>{K.box(0,w,h-.42,h-.2,0,.16,'blr');K.box(0,w,h-.2,h+.08,-.45,.26,'lr')});K.railing(0,w,h+.08,.08,1.02,.16);
      if(q.pass)return;if(q.name){pic(A,w/2-aw/2,w/2+aw/2,0,ah,-.5,'room'+m%3);K.fine(()=>K.use(DOORS[m%4],()=>{for(const x of[-.5,-.17,.17,.5])K.box(w/2+x*aw-.045,w/2+x*aw+.045,0,ah*(Math.abs(x)>.3?.55:.93),-.48,-.38,'db');K.box(w/2-aw/2,w/2+aw/2,ah*.62,ah*.62+.1,-.48,-.38,'b');for(const s of[-1,1])K.box(w/2+s*aw*.335-aw*.165,w/2+s*aw*.335+aw*.165,0,.55,-.48,-.4,'db')}));
        K.use(M.wood,()=>K.box(w/2-1.72,w/2+1.72,ah+.36,ah+.9,.02,.12,'b'));pic(A,w/2-1.7,w/2+1.7,ah+.38,ah+.88,.13,q.name)}
      else K.use(DOORS[(m*3+1)%4],()=>{K.box(w/2-aw/2,w/2+aw/2,-.2,ah,-.55,-.46,'blrdu');K.fine(()=>{for(const s of[-1,1])for(let j=0;j<2;j++)K.box(w/2+s*aw*.25-aw*.19,w/2+s*aw*.25+aw*.19,.2+j*1.3,1.3+j*1.2,-.46,-.42,'b')})})});
    if(!q.pass)W.addWall(...p,...r,y-1,y+h+1);else for(const s of[[p,(w-aw)/2],[r,(aw-w)/2]]){const e=s[0];W.addWall(e[0],e[1],e[0]+ux*s[1],e[1]+uz*s[1],y-1,y+h+1)}});
  K.use(M.granite,()=>{for(let i=0;i<WALL.length;i++){if(front.some(f=>f[0]===i))continue;const a=WALL[i],b=WALL[(i+1)%WALL.length],t0=top(a[0]),t1=top(b[0]),l=Math.min(H(...a),H(...b))-1;const f=(p,y)=>[p[0]-OX,y,p[1]-OZ];K.face(f(a,l),f(b,l),f(b,t1),f(a,t0));
      if(!under(...a,...b).length)W.addWall(...a,...b,l,Math.max(t0,t1)+(i===1||i===11?1:-.3))}});
  K.use(DECK,()=>{const V=WALL.map(p=>new THREE.Vector2(...p));for(const t of THREE.ShapeUtils.triangulateShape(V,[])){const q=t.map(i=>[V[i].x-OX,top(V[i].x)+.03,V[i].y-OZ]);if((q[1][0]-q[0][0])*(q[2][2]-q[0][2])-(q[1][2]-q[0][2])*(q[2][0]-q[0][0])>0)q.reverse();K.face(...q)}});
  // ---- the raised walk before the Muro dos Bacalhoeiros: retaining wall, coping, iron rail
  for(let s=0;s<N.count;s++){if(N.names[N.name[s]]!=='Muro dos Bacalhoeiros')continue;for(let i=N.off[s];i<N.off[s+1]-1;i++){let a=[N.px[i],N.pz[i],N.py[i]],b=[N.px[i+1],N.pz[i+1],N.py[i+1]];if(!((N.lv[i]|N.lv[i+1])&1))continue;if(a[0]>b[0])[a,b]=[b,a];if(b[0]<-288||a[0]>-205)continue;const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,n=Math.max(1,Math.round(L/4));
      for(let k=0;k<n;k++){const f=t=>[a[0]+(b[0]-a[0])*t-uz*1.25,a[1]+(b[1]-a[1])*t+ux*1.25],p=f(k/n),q=f((k+1)/n),y=a[2]+(b[2]-a[2])*(k+.5)/n+.06,w=L/n,g=Math.min(H(...p),H(...q));K.root(...p,...q,y,()=>{K.use(M.granite,()=>K.box(0,w,g-y-1,-.16,-.4,0,'blrdu'));K.use(DECK,()=>K.box(0,w,-.2,0,-3.1,-.2,'blrd'));K.use(M.carved,()=>K.box(0,w,-.2,.05,-.32,.14,'lr'));if(y-g>.7){K.railing(0,w,.05,-.08,1,.16);if(y-g>2.3&&k%2)K.use(DOORS[k%4],()=>K.box(w/2-.6,w/2+.6,g-y-.2,Math.min(g-y+2.1,-.45),0,.05,'bd'))}});if(y-g>.5)W.addWall(...p,...q,g-1,y+1)}}}
  // ---- arcade of the square, stepping with the slope before the shop fronts
  for(const[a,b]of ARCADE){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/3.9),P=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(let k=0;k<n;k++){const p=P(k/n),q=P((k+1)/n),w=L/n,g0=H(...p),g1=H(...q),y=(g0+g1)/2;K.root(...p,...q,y,()=>{K.use(M.graniteW,()=>K.facade(w,4.35,[{x:w/2,y:-.4,w:w-.95,h:4,top:'round',kind:'void',frame:0}],{y0:-1.4,depth:.42,z:.5}));K.use(M.carved,()=>{K.box(0,w,4.35,4.62,.0,.66,'b');for(const x of[0,w-.47])K.box(x,x+.47,2.05,2.25,.5,.6,'b')})})}}
  // ---- low pavilions of glass and steel on the quays
  for(const[R,h]of[[CAFE,3.5],[RIO,3.6],[KIOSK,3.4]]){let g=-1e9;for(const p of R)g=Math.max(g,H(...p));for(let i=0;i<4;i++){const a=R[i],b=R[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/3.4)),w=L/n;K.root(...a,...b,g,()=>{K.use(M.graniteW,()=>K.box(0,L,-2.5,.12,-.4,.06,'bd'));K.use(M.glassB,()=>K.box(0,L,.12,h,-.16,-.12,'bd'));K.use(STEEL,()=>{for(let k=0;k<=n;k++)K.box(k*w-.05,k*w+.05,.1,h,-.12,.02,'bd');K.box(0,L,2.35,2.43,-.12,0,'b')})});W.addWall(...a,...b,g-2,g+h)}
    const c=R.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]),e=R.map(p=>{const d=Math.hypot(p[0]-c[0],p[1]-c[1]);return[p[0]+(p[0]-c[0])/d*1.5-OX,p[1]+(p[1]-c[1])/d*1.5-OZ]});K.use(mk(4,0xd9d6cd,.7),()=>{K.prism(e,g+h,g+h+.32);K.face(...e.slice().reverse().map(p=>[p[0],g+h,p[1]]))})}
  // ---- where the quay climbs to the bridge: granite face and iron rail above the lower quay, and the mouth of the tunnel in the hill
  const EDGE=[[[-8.7,550.4],[33,542.3]],[[43.5,541.4],[51.5,539.6]],[[53.6,550.7],[71,551]],[[-458,575.8],[-437,577]],[[-437,577],[-413.5,582.2]]];
  for(const[a,b]of EDGE){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/2.5),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;for(let k=0;k<n;k++){const f=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],p=f(k/n),q=f((k+1)/n),w=L/n,hi=P=>H(P[0]+uz*2.6,P[1]-ux*2.6),lo=Math.min(H(p[0]-uz*2.6,p[1]+ux*2.6),H(q[0]-uz*2.6,q[1]+ux*2.6)),y=(hi(p)+hi(q))/2+.1;
    K.root(...p,...q,y,()=>{K.use(M.granite,()=>K.box(0,w,Math.min(-.4,lo-y-.6),-.02,-.75,.3,'blrdu'));K.use(M.carved,()=>K.box(0,w,-.02,.08,-.75,.36,'b'));K.railing(0,w,.08,.12,1.02,.16)});W.addWall(...p,...q,lo-1,y+1.1)}}
  {const a=[17.6,496.5],b=[17.6,476.5],y=Math.min(H(20,484),H(20,488))-.2,h=Math.max(H(8,478),H(8,484),H(8,492))-y+1.1;K.root(...a,...b,y,()=>{K.use(M.granite,()=>K.facade(20,h,[{x:11,y:0,w:11.4,h:6.4,top:'round',kind:'void',frame:.6,p:.12}],{y0:-1,depth:1.1}));K.use(M.carved,()=>K.box(0,20,h-.3,h,-.6,.2,'b'));K.use(mk(4,0x0b0b0c,.95),()=>K.box(4.6,17.4,-1,7,-1.3,-.95,'blrdu'))});W.addWall(...a,...b,y-1,y+h)}
  // ---- one mesh for the shell, one for what is only worth drawing nearby, one for the painted sheet
  const m=stoneMaterial(G.tex),grp=new THREE.Group;grp.position.set(OX,0,OZ);grp.name='ribeira';let fine=null;
  for(const[g,t,d]of[[K.shell.geometry(),m],[K.det.geometry(),m,1],[K.arts.get('s').artGeometry(),S.mat]]){const q=new THREE.Mesh(g,t);q.castShadow=!d;q.receiveShadow=true;grp.add(q);if(d)fine=q}
  G.scene.add(grp);const far=G.touch?110:170;G.tick.push(()=>{const c=G.camera.position,s=Math.hypot(Math.max(0,-460-c.x,c.x-72),Math.max(0,520-c.z,c.z-606)),t=Math.hypot(Math.max(0,-150-c.x,c.x+115),Math.max(0,c.z-890,870-c.z));fine.visible=Math.min(s,t)<far});
  if(G.params.has('lminfo'))console.warn('ribeira shell',K.shell.I.length/3,'detail',K.det.I.length/3,'names',names.length);
}
