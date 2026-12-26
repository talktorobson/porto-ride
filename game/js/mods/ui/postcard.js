// A postcard: the view as the rider sees it now, on a card with the name of the place, and a link that opens the ride at that very spot.
// The link is also on the card itself, as a stamp a phone can read, because many apps drop the words when they are sent a picture.
import {el,icon} from './shell.js';
import {hoodAt,southBank} from './data.js';
import {spotLink} from '../../spot.js';
const TOWN={'Matosinhos':'Matosinhos','Senhora da Hora':'Matosinhos','São Mamede':'Matosinhos'};
/** Where a point is, in two lines: the street, then the neighbourhood and town. */
export function placeOf(G,p=G.ride.pos){const hood=hoodAt(p.x,p.z),town=TOWN[hood]||(southBank(p.x,p.z)?'Vila Nova de Gaia':'Porto'),name=G.world.nearestStreet(p.x,p.z,45,{named:true,y:p.y})?.name.replace(/ \(.*\)$/,'')||hood;   // the map says which deck of a bridge, a postcard need not
 
  return{name,where:[...new Set([hood,town])].filter(w=>w!==name).join(', ')||'Portugal'}}
const BLUE='#1f4f9e',INK='#1b2230',PAPER='#f8f4ea',SERIF='"Fac Playfair",Georgia,serif',SANS='Figtree,system-ui,sans-serif';
/** A stamp with small bites along its edge, and the link inside as a code for cameras. s: its side. */
function stamp(q,code,x,y,s){const n=13,r=s/n*.3;q.save();q.translate(x,y);q.shadowColor='rgba(27,34,48,.35)';q.shadowBlur=s*.05;q.shadowOffsetY=s*.012;q.fillStyle='#fff';q.fillRect(0,0,s,s);q.shadowColor='transparent';
  q.fillStyle=PAPER;q.beginPath();for(let i=0;i<=n;i++)for(const[a,b]of[[i/n*s,0],[i/n*s,s],[0,i/n*s],[s,i/n*s]]){q.moveTo(a+r,b);q.arc(a,b,r,0,7)}q.fill();
  // whole pixels, or the code blurs. The white around it belongs to the code
  const c=code.getModuleCount(),k=Math.floor(s*.86/(c+4)),o=Math.round((s-k*c)/2);q.setTransform(1,0,0,1,Math.round(x)+o,Math.round(y)+o);q.fillStyle=INK;for(let i=0;i<c;i++)for(let j=0;j<c;j++)if(code.isDark(i,j))q.fillRect(j*k,i*k,k,k);q.restore()}
/** The card, drawn around a picture. */
function paint(pic,place,code,site){const tall=pic.height>pic.width,W=tall?1080:Math.max(1440,Math.min(1800,pic.width)),m=Math.round(W*(tall?.04:.026)),w=W-2*m,h=Math.round(w*pic.height/pic.width),s=Math.round(W*(tall?.225:.142)),foot=s+2*m,c=el('canvas');c.width=W;c.height=m+h+foot;
  const q=c.getContext('2d');q.fillStyle=PAPER;q.fillRect(0,0,W,c.height);q.imageSmoothingQuality='high';q.drawImage(pic,m,m,w,h);
  const y=m+h+m,room=w-s-m*1.5,line=(t,font,size,col,at)=>{do q.font=font.replace('$',size+'px');while(q.measureText(t).width>room&&(size-=1)>12);q.fillStyle=col;q.textBaseline='alphabetic';q.fillText(t,m,at)};
  line(place.name,`700 $ ${SERIF}`,Math.round(s*.29),INK,y+s*.29);line(place.where,`500 $ ${SANS}`,Math.round(s*.15),INK,y+s*.52);line('Ride from here: '+site,`600 $ ${SANS}`,Math.round(s*.125),BLUE,y+s*.95);
  stamp(q,code,W-m-s,y,s);return c}
export function makePostcard(G,U){const box=el('div','postcard'),P={el:box,open:false};box.setAttribute('role','dialog');box.setAttribute('aria-label','Your postcard');U.root.append(box);
  const snap=el('button','pill snap',`${icon.camera}<span>Postcard</span>`);U.root.append(snap);snap.onclick=()=>P.take();
  let url='',file=null,back=null,turn=0;
  /** The size of the picture. A phone draws no more points than it does while riding, so it needs no more memory. */
  const size=()=>{const R=G.renderer.domElement,tall=innerHeight>innerWidth,a=tall?.8:1.5,most=G.touch?Math.min(R.width*R.height,1.1e6):tall?1.44e6:2.16e6,h=Math.round(Math.sqrt(most/a));return[Math.round(h*a),h]};
  const free=()=>{if(url)URL.revokeObjectURL(url);url='';file=null};
  const shown=()=>box.querySelector('.told');
  const copy=async()=>{let ok=true;try{await navigator.clipboard.writeText(P.link)}catch{const i=el('textarea');i.value=P.link;i.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';box.append(i);i.select();try{ok=document.execCommand('copy')}catch{ok=false}i.remove()}
    shown().textContent=ok?'Link copied. It opens the ride at this very spot.':P.link;return ok};
  const share=async()=>{try{await navigator.share({files:[file],text:`${P.place.name}, seen from a bike. Ride from here: ${P.link}`})}catch(e){if(e.name!=='AbortError')copy()}};
  const save=()=>{const a=el('a');a.href=url;a.download=file.name;box.append(a);a.click();a.remove();shown().textContent='Picture saved. The stamp on it opens this spot.'};
  /** Take the picture and show the card. */
  P.take=async()=>{const ride=G.ride;if(G.mode!=='ride'||ride.fall)return;const me=++turn,look=[ride.lookX,ride.lookY];back=G.gaze?look:null;P.link=location.origin+location.pathname+spotLink(G,look);P.place=placeOf(G);
    G.mode='card';let pic;try{pic=G.photo(...size())}finally{G.mode='ride'}U.busy('card');P.open=true;
    box.innerHTML=`<button class="x" data-do="close" aria-label="Close the postcard and ride on">${icon.close}</button><div class="holds"></div><p class="told" role="status"></p>`;box.classList.add('on');box.querySelector('.x').focus({preventScroll:true});
    try{const[{qrcode}]=await Promise.all([import('../../../lib/qrcode.js'),document.fonts.load(`700 40px ${SERIF}`,'ã'),document.fonts.load(`500 40px ${SANS}`,'ã')]);if(me!==turn)return;
      const code=qrcode(0,'M');code.addData(P.link);code.make();const c=paint(pic,P.place,code,location.host),blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));c.width=pic.width=1;if(!blob)throw new Error('no picture');if(me!==turn)return;
      free();file=new File([blob],`porto-${P.place.name.normalize('NFD').replace(/[^\w ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'postcard'}.jpg`,{type:'image/jpeg'});url=URL.createObjectURL(blob);
      let can=false;try{can=!!navigator.canShare?.({files:[file]})}catch{}
      const img=new Image;img.src=url;img.alt=`Postcard: ${P.place.name}, ${P.place.where}`;await img.decode().catch(()=>{});if(me!==turn)return;box.querySelector('.holds').append(img);
      const act=el('div','act',(can?'<button class="go" data-do="share">Share</button>':'')+`<button class="${can?'quiet':'go'}" data-do="copy">Copy link</button><button class="quiet" data-do="save">Save picture</button>`);shown().before(act);shown().textContent='The link opens the ride at this very spot.';act.firstChild.focus({preventScroll:true})}
    catch(e){console.error('postcard',e);if(me===turn)shown().textContent='The postcard could not be made. Please close it and try again.'}};
  P.close=()=>{if(!P.open)return;P.open=false;turn++;box.classList.remove('on');U.resume();free();
    if(back){[G.ride.lookX,G.ride.lookY]=back;U.gaze.begin();back=null}};   // still taking in the view, for another try
  box.onclick=e=>{const d=e.target.closest('button')?.dataset.do;if(d==='close'||e.target===box||e.target.classList.contains('holds'))P.close();else if(d==='share')share();else if(d==='copy')copy();else if(d==='save')save()};
  return P}
