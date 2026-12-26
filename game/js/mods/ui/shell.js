// Small tools of the interface: elements, icons, memory, settings.
export const el=(tag,cls='',html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const store={get(k,d){try{const v=localStorage.getItem('porto.'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('porto.'+k,JSON.stringify(v))}catch{}}};
export const metres=d=>d<995?`${d<200?Math.max(10,Math.round(d/10)*10):Math.round(d/50)*50} m`:`${(d/1000).toFixed(d<9950?1:0)} km`;
export const minutes=s=>`${Math.max(1,Math.round(s/60))} min`;
/** The preposition a street wants: into Rua das Flores, onto the path. */
export const into=n=>/^the |^Ponte |^Viaduto /.test(n)?'onto '+n:'into '+n;
/** Street names as a Portuguese street sign shortens them: Av. de Gustavo Eiffel. */
export const brief=n=>n.replace(/\b(Avenida|Rua|Largo|Travessa|Alameda|Calçada|Estrada|Praça|Praceta)(?= )/g,w=>({Avenida:'Av.',Rua:'R.',Largo:'Lg.',Travessa:'Tv.',Alameda:'Al.',Calçada:'Calç.',Estrada:'Estr.',Praça:'Pç.',Praceta:'Pct.'}[w]));
/** Writes the first of several wordings that fits on the one line of e. The last one may end in dots. */
export const fit=(e,...say)=>{const key=say.join('|')+e.clientWidth+document.fonts?.status;if(e.fits===key)return;e.fits=key;for(const s of say){e.textContent=s;if(e.scrollWidth<=e.clientWidth)break}};
const I=(d,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${x}>${d}</svg>`;
export const icon={plane:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3 2.500 10.500 9 14l3.500 6.500zM21 3 9 14"/></svg>',
  search:I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>'),close:I('<path d="M5 5l14 14M19 5 5 19"/>'),menu:I('<path d="M4 7h16M4 12h16M4 17h16"/>'),map:I('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/>'),
  sound:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),mute:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>'),
  camera:I('<path d="M4 7.500h3.500L9.500 5h5l2 2.500H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.500a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/>'),
  pin:I('<path d="M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0 1 13 0c0 5.300-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>'),stop:I('<circle cx="12" cy="12" r="8.500"/><path d="M9.200 9.200l5.600 5.600M14.800 9.200l-5.600 5.600"/>'),wrench:I('<path d="M14.700 6.300a4.500 4.500 0 0 1 5.600-1.300l-2.900 2.900 1.700 1.700 2.900-2.900a4.500 4.500 0 0 1-6 5.600L8.500 19.800a2.100 2.100 0 0 1-3-3l7.500-7.500a4.500 4.500 0 0 1 1.700-3z"/>'),
  bike:I('<circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16 9.5 9h6L18 16M9.5 9l3 7H6M12.5 16l3-7M8 7h3M15.5 9 15 6.500h2.500"/>'),
  left:I('<path d="M17 20v-7a4 4 0 0 0-4-4H5M9.500 4.500 5 9l4.500 4.500"/>'),right:I('<path d="M7 20v-7a4 4 0 0 1 4-4h8M14.500 4.500 19 9l-4.500 4.500"/>'),
  sleft:I('<path d="M15 20v-6l-7-7M7 13V6h7"/>'),sright:I('<path d="M9 20v-6l7-7M17 13V6h-7"/>'),up:I('<path d="M12 20V5M6 10.500 12 4.500l6 6"/>'),back:I('<path d="M17 20V9.500a4.500 4.500 0 0 0-9 0V17M4 13l4 4 4-4"/>'),flag:I('<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'),me:I('<path d="M12 3l7 17-7-4-7 4z"/>')};
export const arrow=d=>({left:icon.left,right:icon.right,'slight left':icon.sleft,'slight right':icon.sright,back:icon.back}[d]||icon.up);
/** Picture quality. Medium is what the city starts with. */
export const QUALITY={low:{name:'Low',ratio:1,shadow:0,far:2600},medium:{name:'Medium',ratio:1.5,shadow:4096,far:9000},high:{name:'High',ratio:2,shadow:4096,far:9000}};
const PHONE={low:{name:'Low',ratio:1.25,shadow:1024,far:1600},medium:{name:'Medium',ratio:1.5,shadow:1536,far:2200},high:{name:'High',ratio:2,shadow:2048,far:3000}};
export const quality=(G,k)=>(G.touch?PHONE:QUALITY)[k]||QUALITY.medium;
export function setQuality(G,k,live=true){const q=quality(G,k);G.quality=k;G.far=G.touch?Math.min(3500,q.far):q.far;G.film=k!=='low';if(!G.film)G.post?.drop();if(!live)return;
  G.renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.ratio));G.renderer.setSize(innerWidth,innerHeight,false);
  const h=G.streams.list.find(o=>o.name==='houses');if(h)h.radius=G.far;
  const s=G.sun;if(s){s.castShadow=q.shadow>0;const m=G.touch?Math.min(2048,q.shadow):q.shadow;if(m&&s.shadow.mapSize.x!==m){s.shadow.mapSize.set(m,m);s.shadow.map?.dispose();s.shadow.map=null}}}
