// Small helpers shared by the page and its workers.
const TYPES={uint8:Uint8Array,uint16:Uint16Array,int16:Int16Array,uint32:Uint32Array,int32:Int32Array,float32:Float32Array};
export const bytes=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);return b};
/** Undo pipeline/11_tighten.py: bytes sorted by their place in the number, then differences to the value `step` places back. */
function loosen(b,A,n,step,sorted){const s=A.BYTES_PER_ELEMENT;let c=b;if(sorted){c=new Uint8Array(n*s);for(let p=0,i=0;p<s;p++)for(let j=p;j<c.length;j+=s)c[j]=b[i++]}else c=b.slice();
  const a=new A(c.buffer);if(step)for(let i=step;i<n;i++)a[i]+=a[i-step];return a}
/** A packed world file: deflated JSON header followed by typed arrays. */
export async function loadPack(url){
  if(typeof url==='string'){const r=await fetch(url); if(!r.ok) throw new Error(url+' '+r.status); url=bytes((await r.json()).pack)} const body=new Response(url).body;   // an address or the bytes themselves
  const buf=await new Response(body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const n=new Uint32Array(buf,0,1)[0], head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))), at=4+n;
  const out={...head}; delete out._a;
  for(const [k,[t,o,len,step=0,sorted=0]] of Object.entries(head._a)){const A=TYPES[t]; if(step||sorted){out[k]=loosen(new Uint8Array(buf,at+o,len*A.BYTES_PER_ELEMENT),A,len,step,sorted);continue}
    out[k]=(at+o)%A.BYTES_PER_ELEMENT? new A(buf.slice(at+o,at+o+len*A.BYTES_PER_ELEMENT)) : new A(buf,at+o,len);}
  return out;
}
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/** Repeatable random numbers. */
export function rng(seed){let a=(seed>>>0)+0x6D2B79F5; return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const hash2=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0};

/** A phone or tablet. Safari ends a page that uses too much memory, so these get smaller pictures (pipeline/12_phone.py) and less of the city at a time. */
export const PHONE=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
/** Address of a big picture: phones have their own copy. */
export const big=u=>PHONE?u.replace(/^(tex|world|assets\/centre)\//,'phone/'):u;
/** Forget the page's copy of a picture once the graphics card has it. Only for pictures that never change and are not shared with a clone. */
export const once=t=>{t.onUpdate=()=>{t.onUpdate=null;const i=t.image;if(!i)return;if(i.close)i.close();else if(i.getContext)i.width=i.height=1;else if(i.data&&!(i instanceof ImageData))i.data=null};return t};
