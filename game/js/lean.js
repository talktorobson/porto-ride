// Easy on memory, above all on phones: shapes live on the graphics card only, and the ride comes back if the card is taken away.
function gone(){this.array=null}
/** Let the page forget its own copy of the shapes under o once the graphics card has them. Only for shapes that are drawn as they were built and whose numbers and index belong to them alone. Shapes marked userData.keep are left as they are. */
export function lean(o){o?.traverse?.(m=>{const g=m.geometry;if(!g||g.userData.keep)return;if(!g.boundingSphere)g.computeBoundingSphere();
  for(const a of[...Object.values(g.attributes),g.index])if(a?.isBufferAttribute&&!a.isInstancedBufferAttribute&&!a.isInterleavedBufferAttribute&&a.usage===35044)a.onUpload(gone)});return o}
const RUN='porto.run';
/** Safari ends a page that takes too much memory, without a word, and opens it again. So leave a note while the city is open and take it away when the page is left properly. A note still there at the start means the last visit was cut off: then build a lighter city.
 *  0: the city as it is, 1: no film work, no clutter and boats, 2: hardly more than streets and houses. It stays so for three days, or until a better picture is chosen in the menu. */
export function howLight(touch){try{const old=JSON.parse(localStorage.getItem(RUN))||{},now=Date.now();let lite=now-(old.t||0)<2592e5?old.lite||0:0;
    if(touch&&old.open&&now-old.t<18e5)lite=Math.min(2,lite+1);
    const put=open=>{try{localStorage.setItem(RUN,JSON.stringify({open,lite,t:Date.now()}))}catch{}},see=()=>put(!document.hidden);
    see();addEventListener('pagehide',()=>put(false));document.addEventListener('visibilitychange',see);const beat=setInterval(()=>{if(!document.hidden)put(true)},60000);
    return{lite,worse(){if(touch&&lite<2)lite++;put(false)},better(){lite=0;put(!document.hidden)},off(){clearInterval(beat);put(false)}}}catch{return{lite:0,worse(){},better(){},off(){}}}}
const KEY='porto.back';
/** Phones take the graphics away from a page that uses much memory or waits in the background. Then the page starts again, and the rider is put back where they were. */
export function recover(G){let told=false;
  G.canvas.addEventListener('webglcontextlost',()=>{if(told)return;told=true;G.light?.worse?.();
    let last={};try{last=JSON.parse(sessionStorage.getItem(KEY+'.count'))||{}}catch{}
    const n=Date.now()-(last.t||0)<180000?last.n+1:1,p=G.ride.pos;
    try{sessionStorage.setItem(KEY+'.count',JSON.stringify({n,t:Date.now()}));if(G.mode!=='load'&&G.mode!=='intro')sessionStorage.setItem(KEY,JSON.stringify({x:p.x,y:p.y,z:p.z,yaw:G.ride.yaw}));
      if(n>1)localStorage.setItem('porto.quality','"low"')}catch{return stop()}     // twice in three minutes: a simpler picture
    if(n>3)return stop();
    const again=()=>{if(!document.hidden)location.reload()};if(document.hidden)document.addEventListener('visibilitychange',again);else again()});
  const stop=()=>{const d=document.createElement('p');d.setAttribute('role','alert');d.textContent='This device ran out of memory for the city. Close other tabs or apps, then open the page again.';d.style.cssText='position:fixed;inset:auto 20px 20px;z-index:99;margin:0;padding:16px 20px;border-radius:16px;background:#1b2230;color:#fff;font:500 16px/1.4 Figtree,system-ui,sans-serif';document.body.append(d)}}
/** Where the rider was when the graphics went away, once. */
export function whereWas(){try{const s=sessionStorage.getItem(KEY);sessionStorage.removeItem(KEY);const b=s&&JSON.parse(s);return b&&[b.x,b.y,b.z,b.yaw].every(Number.isFinite)?b:null}catch{return null}}
