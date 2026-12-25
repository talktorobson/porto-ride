// Pictures for the house fronts, painted on canvases at start: menus and offers, wrought iron, doors, washing. Rooms behind the glass are photographs.
import * as THREE from 'three';
import {rng,PHONE,once} from '../lib.js';
export const LAY={paper:0,iron:1,iron2:2,door:3,misc:4}, S=1024;
export async function makeArt(aniso){
  const base=new URL('../../assets/facades/',import.meta.url);
  await Promise.all([['Playfair','playfair'],['Limelight','limelight'],['Josefin','josefin'],['Lobster','lobster'],['Cinzel','cinzel'],['Oswald','oswald']].map(async([n,f])=>{try{const k=new FontFace('Fac '+n,`url(${new URL(f+'.woff2',base)})`);await k.load();document.fonts.add(k)}catch(e){console.warn('font',f)}}));
  const N=5,data=new Uint8Array(S*S*4*N),r=rng(77),R=(a,b)=>a+r()*(b-a),pick=a=>a[Math.floor(r()*a.length)];
  const cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d',{willReadFrequently:true});
  const layer=(i,bg,draw,fix)=>{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.shadowBlur=0;c.clearRect(0,0,S,S);if(bg){c.fillStyle=bg;c.fillRect(0,0,S,S)}draw();c.setTransform(1,0,0,1,0,0);const d=c.getImageData(0,0,S,S).data;if(fix)for(let k=0;k<d.length;k+=4)if(d[k+3]<8){const f=fix(k>>2);d[k]=f[0];d[k+1]=f[1];d[k+2]=f[2]}data.set(d,i*S*S*4)};
  const cell=(x,y,w,h,f)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);f(w,h);c.restore()};
  const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  const grad=(x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));return g};
  // ---- paper in shop windows: 4 by 2 sheets of 256 by 384, and a strip of blue and white tiles (128 high, 2 tiles) at the foot
  const say=(t,x,y,z,col,f='Fac Oswald',al='center',max=236)=>{c.fillStyle=col;c.textAlign=al;c.textBaseline='alphabetic';c.font=`${z}px "${f}", Georgia, serif`;c.fillText(t,x,y,max)};
  const menu=(bg,ink,head,L,foot)=>(w,h)=>{rect(0,0,w,h,bg);c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(9,9,w-18,h-18);say(head,w/2,48,34,ink,'Fac Playfair');rect(w/2-30,60,60,2,ink);L.forEach(([a,b],i)=>{const y=96+i*(h-150)/L.length;if(!b){say(a,w/2,y,17,ink,'Fac Cinzel');return}say(a,20,y,17,ink,'Fac Josefin','left',178);say(b,w-20,y,17,ink,'Fac Josefin','right')});say(foot,w/2,h-22,15,ink,'Fac Josefin')};
  const offer=(bg,ink,top,what,price,cent,unit,pic)=>(w,h)=>{rect(0,0,w,h,bg);rect(0,0,w,64,'#d8141c');say(top,w/2,49,46,'#ffffff');say(what,w/2,104,34,ink);pic(w,h);c.textAlign='right';say(price,146,h-34,128,'#d8141c','Fac Oswald','right',130);say(cent,152,h-88,60,'#d8141c','Fac Oswald','left',90);say(unit,152,h-38,28,ink,'Fac Oswald','left',90)};
  const orb=(x,y,q,a,b)=>{const g=c.createRadialGradient(x-q*.3,y-q*.35,q*.1,x,y,q);g.addColorStop(0,'#fff');g.addColorStop(.25,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(x,y,q,0,7);c.fill()};
  const sheet=[menu('#f4ecd8','#3a2417','Ementa',[['Entradas'],['Pão e azeitonas','2,50'],['Caldo verde','3,00'],['Peixe'],['Bacalhau à Brás','13,50'],['Polvo à lagareiro','18,00'],['Sardinhas','11,00'],['Carne'],['Francesinha','12,50'],['Tripas à moda','10,50']],'Bom apetite'),
    menu('#24302a','#f0ead8','Prato do dia',[['Segunda'],['Rojões à minhota','9,50'],['Terça'],['Arroz de pato','9,50'],['Quarta'],['Filetes de pescada','9,80'],['Quinta'],['Feijoada','8,90'],['Sexta'],['Bacalhau com natas','9,90']],'sopa, bebida e café'),
    offer('#ffe94a','#1b1b1b','Promoção','Laranja do Algarve','0','99','kg',()=>{for(const [x,y] of[[70,170],[128,150],[186,172],[100,196],[158,198]])orb(x,y,34,'#ffa22a','#c4560a')}),
    offer('#ffffff','#1b1b1b','Poupe 30%','Bacalhau','9','99','kg',()=>{for(let i=0;i<3;i++){c.fillStyle=['#d9c79a','#e8dab4','#cbb684'][i];c.beginPath();c.moveTo(40+i*12,150+i*18);c.lineTo(206,138+i*18);c.lineTo(222,166+i*18);c.lineTo(52+i*10,184+i*16);c.fill()}}),
    offer('#ffe94a','#1b1b1b','Só esta semana','Vinho do Douro','2','49','garrafa',()=>{for(const x of[74,128,182]){rect(x-7,122,14,30,'#241016');c.fillStyle='#3a1420';c.beginPath();c.roundRect(x-17,146,34,80,8);c.fill();rect(x-17,172,34,32,'#efe4c8')}}),
    offer('#ffffff','#1b1b1b','Fresco','Maçã de Alcobaça','1','29','kg',()=>{for(const [x,y] of[[70,170],[128,150],[186,172],[100,196],[158,198]])orb(x,y,33,'#e0402c','#7a1410')}),
    (w,h)=>{rect(0,0,w,h,'#c8181f');say('Saldos',w/2,130,78,'#ffffff');say('até',w/2,190,40,'#ffffff');say('50%',w/2,310,128,'#ffffff')},
    (w,h)=>{rect(0,0,w,h,'#f6f5ef');c.lineWidth=5;c.strokeStyle='#1f7a42';c.strokeRect(12,12,w-24,h-24);say('Aberto',w/2,104,62,'#1f7a42','Fac Playfair');[['Segunda a sexta',''],['9h00 às 19h00',''],['Sábado',''],['9h00 às 13h00','']].forEach(([a],i)=>say(a,w/2,176+i*40,27,'#2a2a2a','Fac Josefin'))}];
  layer(LAY.paper,'#fff',()=>{for(let i=0;i<8;i++)cell(i%4*256,(i>>2)*384,256,384,sheet[i]);
    cell(0,896,S,128,()=>{rect(0,0,S,128,'#f1f3ee');for(let x=0;x<S;x+=64)for(const y of[0,64]){c.strokeStyle='rgba(120,130,140,.55)';c.lineWidth=1.5;c.strokeRect(x,y,64,64);c.globalAlpha=.06*r();rect(x,y,64,64,'#203050');c.globalAlpha=1}for(const y of[0,117])rect(0,y,S,11,'#23489a');for(const y of[15,111])rect(0,y,S,2,'#23489a')})});
  const ball=(x,y,q,col)=>{const g=c.createRadialGradient(x-q*.3,y-q*.35,q*.1,x,y,q);g.addColorStop(0,'#fff2d0');g.addColorStop(.25,col);g.addColorStop(1,'#2a1408');c.fillStyle=g;c.beginPath();c.arc(x,y,q,0,7);c.fill()};
  // ---- wrought iron: white is metal. Three bands of 341 px, 0.95 m high; they repeat every 1024 px
  const ln=(w,...p)=>{c.lineWidth=w;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()},ring=(x,y,q,w)=>{c.lineWidth=w;c.beginPath();c.arc(x,y,q,0,7);c.stroke()};
  const spiral=(x,y,q,dir,flip,w)=>{c.lineWidth=w;c.beginPath();for(let a=0;a<=Math.PI*3.2;a+=.15){const k=q*(1-a/11),X=x+Math.cos(a*dir+flip)*k,Y=y+Math.sin(a*dir+flip)*k;a?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke()};
  const iron=()=>{c.strokeStyle=c.fillStyle='#fff';c.lineCap='round'};
  const rails=h=>{rect(0,0,S,9,'#fff');rect(0,h-14,S,8,'#fff')};
  layer(LAY.iron,'#000',()=>{iron();const h=341;
    cell(0,0,S,h,()=>{rails(h);rect(0,52,S,6,'#fff');for(let x=16;x<S;x+=32){ln(6,[x,0],[x,h-10]);if((x-16)/32%2===0){ring(x+16,30,13,5)}c.beginPath();c.arc(x,190,7.5,0,7);c.fill()}});              // straight bars, rings under the rail
    cell(0,h,S,h,()=>{rails(h);for(let x=0;x<S;x+=128){ln(7,[x,0],[x,h]);ln(7,[x+S,0],[x+S,h]);const m=x+64;ln(5,[m,0],[m,h]);for(const s of[-1,1]){spiral(m+s*31,88,27,-s,s>0?Math.PI:0,5);spiral(m+s*31,248,27,s,s>0?Math.PI:0,5);c.lineWidth=5;c.beginPath();c.moveTo(m+s*58,88);c.bezierCurveTo(m+s*58,150,m+s*8,185,m+s*4,248);c.stroke()}c.beginPath();c.ellipse(m,168,9,15,0,0,7);c.fill();for(const s of[-1,1]){c.beginPath();c.arc(x+128*(s>0),168,8,0,7);c.fill()}}});  // S scrolls
    cell(0,h*2,S,h,()=>{rails(h);rect(0,44,S,6,'#fff');rect(0,h-62,S,6,'#fff');for(let x=0;x<S;x+=64){const m=x+32;ring(m,26,14,5);ring(m,h-37,14,5);ln(5,[x,48],[x,h-60]);ln(5,[x+S,0],[x+S,h]);c.lineWidth=5;c.beginPath();c.ellipse(m,165,19,88,0,0,7);c.stroke();ln(4,[m-30,165],[m+30,165]);c.beginPath();c.moveTo(m,128);c.quadraticCurveTo(m+22,165,m,202);c.quadraticCurveTo(m-22,165,m,128);c.fill();ring(m,95,8,4);ring(m,235,8,4)}})});  // cast almond panels
  layer(LAY.iron2,'#000',()=>{iron();const h=341;
    cell(0,0,S,h,()=>{rect(0,0,S,12,'#fff');rect(0,h-16,S,9,'#fff');for(let x=16;x<S;x+=32)ln(6,[x,0],[x,h-8])});                                                       // plain bars
    cell(0,h,S,h,()=>{for(let x=0;x<S;x+=64){c.fillStyle='#fff';c.beginPath();c.moveTo(x,0);c.lineTo(x+64,0);c.lineTo(x+64,h*.42);c.bezierCurveTo(x+60,h*.86,x+36,h*.97,x+32,h*.97);c.bezierCurveTo(x+28,h*.97,x+4,h*.86,x,h*.42);c.fill()}}); // ends of roof tiles, also the scalloped edge of awnings
    cell(0,h*2,S,h,()=>{for(let x=0;x<S;x+=128){ln(6,[x+32,0],[x+32,h]);ln(6,[x+96,0],[x+96,h]);for(let y=20;y<h;y+=100){ln(5,[x,y],[x+128,y]);ring(x+64,y+50,20,5);ring(x,y+50,20,5);ring(x+128,y+50,20,5)}}})});  // grille
  // ---- doors in greys, times the paint: 4 by 2
  const panel=(x,y,w,h,d=9)=>{rect(x-3,y-3,w+6,h+6,'#7c7c7c');rect(x,y,w,h,'#a2a2a2');c.fillStyle='#6a6a6a';c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-d,y+d);c.lineTo(x+d,y+d);c.lineTo(x+d,y+h-d);c.lineTo(x,y+h);c.fill();c.fillStyle='#e2e2e2';c.beginPath();c.moveTo(x+w,y+h);c.lineTo(x+w,y);c.lineTo(x+w-d,y+d);c.lineTo(x+w-d,y+h-d);c.lineTo(x+d,y+h-d);c.lineTo(x,y+h);c.fill();rect(x+d,y+d,w-2*d,h-2*d,'#c4c4c4')};
  const leafs=(w,h)=>{rect(0,0,w,h,'#bdbdbd');c.globalAlpha=.12;for(let i=0;i<120;i++)rect(R(0,w),R(0,h),1,R(30,200),r()<.5?'#000':'#fff');c.globalAlpha=1;rect(w/2-1.5,0,3,h,'#2c2c2c');rect(w/2+3,0,2,h,'#dedede')};
  const glass=(x,y,w,h)=>{rect(x-4,y-4,w+8,h+8,'#777');rect(x,y,w,h,grad(x,y,x+w,y+h,'#30343a','#191c20'));};
  const D=[
    (w,h)=>{leafs(w,h);for(const x of[16,w/2+14]){panel(x,22,98,120);panel(x,166,98,150);panel(x,340,98,148)}},
    (w,h)=>{leafs(w,h);for(const x of[16,w/2+14]){glass(x+6,30,86,210);panel(x,276,98,90);panel(x,390,98,98);c.strokeStyle='#8a8a8a';for(let k=0;k<4;k++){ring(x+49,58+k*51,20,4);ln(4,[x+49,78+k*51],[x+49,90+k*51])}}},
    (w,h)=>{leafs(w,h);for(const x of[16,w/2+14]){panel(x,20,98,60);panel(x,100,98,250);panel(x,372,98,116);c.fillStyle='#d8d8d8';c.beginPath();c.moveTo(x+49,150);c.lineTo(x+76,225);c.lineTo(x+49,300);c.lineTo(x+22,225);c.fill()}},
    (w,h)=>{rect(0,0,w,h,'#b4b4b4');for(let x=0;x<w;x+=32){rect(x,0,3,h,'#4a4a4a');rect(x+3,0,2,h,'#d8d8d8')}for(const y of[70,250,430]){rect(0,y,w,20,'#a4a4a4');rect(0,y+20,w,4,'#555');for(let x=16;x<w;x+=32){c.fillStyle='#555';c.beginPath();c.arc(x,y+10,3,0,7);c.fill()}}rect(w/2-2,0,4,h,'#222')},
    (w,h)=>{rect(0,0,w,h,'#c0c0c0');for(let y=0;y<h;y+=16){rect(0,y,w,16,grad(0,y,0,y+16,'#d6d6d6','#b2b2b2','#7e7e7e'))}rect(0,h-22,w,22,'#8a8a8a')},                    // rolling shutter
    (w,h)=>{rect(0,0,w,h,'#c2c2c2');for(let y=0;y<4;y++)for(let x=0;x<3;x++)panel(10+x*82,10+y*126,72,112,7)},                                                // garage
    (w,h)=>{rect(0,0,w,h,'#b8b8b8');glass(30,30,w-60,h-120);panel(30,h-70,w-60,50,6);rect(w-24,h*.42,8,90,'#eee')},                                              // plain door with glass
    (w,h)=>{leafs(w,h);for(const x of[16,w/2+14]){for(let k=0;k<3;k++)glass(x+6,26+k*92,86,78);panel(x,314,98,174)}}];
  layer(LAY.door,'#aaa',()=>{for(let i=0;i<8;i++)cell(i%4*256,(i>>2)*512,256,512,(w,h)=>{D[i](w,h);rect(0,0,w,46,grad(0,0,0,46,'rgba(0,0,0,.6)','rgba(0,0,0,0)'));rect(0,0,20,h,grad(0,0,20,0,'rgba(0,0,0,.4)','rgba(0,0,0,0)'));rect(w-20,0,20,h,grad(w-20,0,w,0,'rgba(0,0,0,0)','rgba(0,0,0,.4)'));rect(0,h-60,w,60,grad(0,h-60,0,h,'rgba(0,0,0,0)','rgba(0,0,0,.35)'))})});
  // ---- hanging signs (8 cells of 256), a row of geraniums, washing (4 cells of 256)
  const icon=[
    w=>{c.fillStyle='#f0e2bf';c.fillRect(80,104,80,58);c.lineWidth=10;c.strokeStyle='#f0e2bf';c.beginPath();c.arc(162,130,18,-1.5,1.5);c.stroke();c.fillRect(64,170,116,9);for(const x of[100,122,144]){c.lineWidth=5;c.beginPath();c.moveTo(x,94);c.bezierCurveTo(x-10,80,x+10,74,x,58);c.stroke()}},
    w=>{c.fillStyle='#e2b368';c.beginPath();c.ellipse(128,132,62,34,-.25,0,7);c.fill();c.strokeStyle='#8a5a20';for(const x of[96,120,144])ln(6,[x,114],[x+14,148])},
    w=>{c.fillStyle='#e8d9a4';c.beginPath();c.ellipse(120,130,56,26,0,0,7);c.fill();c.beginPath();c.moveTo(164,130);c.lineTo(202,104);c.lineTo(202,156);c.fill();c.fillStyle='#14284a';c.beginPath();c.arc(88,124,5,0,7);c.fill()},
    w=>{c.fillStyle='#e8d9a4';c.fillRect(94,66,56,60);c.beginPath();c.arc(122,126,28,0,Math.PI);c.fill();c.fillRect(118,150,8,34);c.fillRect(96,182,52,8);c.fillStyle='#8a1d28';c.fillRect(100,92,44,32);c.beginPath();c.arc(122,124,22,0,Math.PI);c.fill()},
    w=>{ball(104,140,30,'#e07a1a');ball(150,146,27,'#b82a1e');ball(128,104,26,'#7aa43a')},
    w=>{c.fillStyle='#e9f6ea';c.fillRect(108,62,40,132);c.fillRect(62,108,132,40)},
    w=>{c.strokeStyle='#f0e2bf';ring(100,174,18,9);ring(156,174,18,9);ln(10,[108,158],[160,66]);ln(10,[148,158],[96,66])},
    w=>{c.fillStyle='#f0e2bf';c.beginPath();c.moveTo(128,92);c.quadraticCurveTo(92,70,58,84);c.lineTo(58,174);c.quadraticCurveTo(92,160,128,182);c.quadraticCurveTo(164,160,198,174);c.lineTo(198,84);c.quadraticCurveTo(164,70,128,92);c.fill();c.strokeStyle='#4a2c18';ln(5,[128,92],[128,182])}];
  layer(LAY.misc,null,()=>{icon.forEach((f,i)=>cell(i%4*256,(i>>2)*256,256,256,()=>{const bg=['#4a2c18','#6d1a1c','#14284a','#2b2724','#1d3b2c','#1f7a42','#20201f','#8a5a1e'][i];c.fillStyle='#1a1a1a';c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#d8b45c';c.beginPath();c.arc(128,128,116,0,7);c.fill();c.fillStyle=bg;c.beginPath();c.arc(128,128,108,0,7);c.fill();f()}));
    cell(0,512,S,256,()=>{for(let k=0;k<1500;k++){const x=R(0,S),y=Math.min(252,60+Math.abs(R(-1,1)+R(-1,1))*70+R(0,110)),q=R(5,13);for(const o of[-S,0,S]){c.fillStyle=r()<.5?'#3c6428':'#557f38';if(k>1130){c.fillStyle=x%340<150?'#c8242c':x%340<250?'#e0607a':'#e9e2dc'}c.beginPath();c.ellipse(x+o,k>1130?y*.9:y+14,k>1130?q*.7:q,k>1130?q*.7:q*.6,R(0,3),0,7);c.fill()}}});
    const wash=[()=>{c.fillStyle='#e6e4dc';c.beginPath();c.moveTo(70,0);c.lineTo(186,0);c.lineTo(250,60);c.lineTo(222,104);c.lineTo(188,78);c.lineTo(188,240);c.lineTo(68,240);c.lineTo(68,78);c.lineTo(34,104);c.lineTo(6,60);c.fill()},()=>{c.fillStyle='#33486a';c.beginPath();c.moveTo(66,0);c.lineTo(190,0);c.lineTo(206,250);c.lineTo(146,250);c.lineTo(128,70);c.lineTo(110,250);c.lineTo(50,250);c.fill()},()=>{rect(20,0,216,230,'#c8dbe2');for(let y=150;y<220;y+=26)rect(20,y,216,10,'#3a6a9a')},()=>{rect(4,0,248,250,'#f0ede2');c.globalAlpha=.5;for(let x=10;x<250;x+=42)rect(x,0,20,250,'#d8a0a0');c.globalAlpha=1}];
    wash.forEach((f,i)=>cell(i*256,768,256,256,()=>{f();c.globalCompositeOperation='source-atop';for(let x=0;x<256;x+=4){const s=Math.sin(x*.09)+.6*Math.sin(x*.21+i);rect(x,0,4,256,s>0?`rgba(255,255,255,${s*.12})`:`rgba(20,20,50,${-s*.2})`)}c.globalCompositeOperation='source-over'}))},
    k=>{const y=k/S|0;return y>=512&&y<768?[70,100,48]:y>=768?[150,150,150]:[26,26,26]});
  let s=S,d=data;if(PHONE){s=S/2;d=new Uint8Array(s*s*4*N);for(let l=0,o=0;l<N;l++)for(let y=0;y<S;y+=2)for(let x=0;x<S;x+=2)for(let k=0,i=(l*S*S+y*S+x)*4;k<4;k++,i++)d[o++]=(data[i]+data[i+4]+data[i+S*4]+data[i+S*4+4])/4}   // half the size on a phone
  const t=once(new THREE.DataArrayTexture(d,s,s,N));t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;
  return t}
/** Rooms seen through the glass: 15 full panoramas in one tall picture (0 to 6 homes, 7 to 13 shops, 14 the aisles of a supermarket), deepest part in the middle. */
export async function makeRooms(aniso,small){
  const n=15,b=await createImageBitmap(await(await fetch(new URL('../../assets/facades/rooms.webp',import.meta.url))).blob()),w=small?512:1024,h=w/2,cv=new OffscreenCanvas(w,h),x=cv.getContext('2d',{willReadFrequently:true}),data=new Uint8Array(w*h*4*n);
  for(let i=0;i<n;i++){x.drawImage(b,0,i*b.height/n,b.width,b.height/n,0,0,w,h);data.set(x.getImageData(0,0,w,h).data,i*w*h*4)}b.close();
  const t=once(new THREE.DataArrayTexture(data,w,h,n));t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
/** Street names on tiles: a sheet of 32 places filled as streets come near. */
export class Plaques{
  constructor(renderer,aniso){this.r=renderer;this.at=new Map;this.k=0;const c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').fillRect(0,0,1024,1024);const t=this.tex=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;t.minFilter=THREE.LinearMipmapLinearFilter;this.cv=c}
  /** Number of the place showing this name. */
  get(name){let s=this.at.get(name);if(s!==undefined){this.at.delete(name);this.at.set(name,s);return s}if(this.k<32)s=this.k++;else{const [old,v]=this.at.entries().next().value;this.at.delete(old);s=v}this.at.set(name,s); // the longest unused place goes first
    this.draw(name,s);return s}
  draw(name,s){const c=this.cv.getContext('2d'),W=256,H=128;c.save();c.translate(s%4*W,(s>>2)*H);c.fillStyle='#eef0ea';c.fillRect(0,0,W,H);const b='#1d3f8c';
    c.strokeStyle=b;c.lineWidth=5;c.strokeRect(5,5,W-10,H-10);c.lineWidth=1.5;c.strokeRect(12,12,W-24,H-24);c.fillStyle=b;for(const x of[18,W-18])for(const y of[18,H-18]){c.beginPath();c.moveTo(x-9,y);c.lineTo(x,y-9);c.lineTo(x+9,y);c.lineTo(x,y+9);c.fill()}
    const w=name.toUpperCase().split(' ');let best=null;const fam='"Fac Cinzel", Georgia, serif';for(let n=1;n<=3;n++){const L=[];const tot=w.join(' ').length;let q='';for(const k of w){if(q&&(q+' '+k).length>Math.ceil(tot/n)+2&&L.length<n-1){L.push(q);q=k}else q=q?q+' '+k:k}L.push(q);let z=Math.min(34,84/L.length);c.font=`700 ${z}px ${fam}`;const m=Math.max(...L.map(t=>c.measureText(t).width));z*=Math.min(1,208/m);if(!best||z>best.z*1.08)best={z,L}}
    c.textAlign='center';c.textBaseline='middle';c.font=`700 ${best.z}px ${fam}`;best.L.forEach((t,i)=>c.fillText(t,W/2,H/2+(i-(best.L.length-1)/2)*best.z*1.16+1));
    c.strokeStyle='rgba(60,70,90,.35)';c.lineWidth=1;c.beginPath();for(let x=64;x<W;x+=64){c.moveTo(x,0);c.lineTo(x,H)}c.moveTo(0,H/2);c.lineTo(W,H/2);c.stroke();c.restore();this.dirty=true}
  /** Send new tiles to the graphics card, at most one sheet per frame. */
  flush(){if(this.dirty){this.dirty=false;this.tex.needsUpdate=true}}
}
