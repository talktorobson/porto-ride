// What people say, heard from where they stand: recordings in Portuguese from Portugal (pipeline/14_voices_acted.py), one file a voice, cut by list.json.
// Only the small packed files stay in memory. A line is unpacked when somebody says it and a few are kept.
import {clamp,lerp} from '../lib.js';
import {to} from '../lines.js';
const DIR='./assets/voices/',MOST=2,KEEP=8,REACH=45;
// how much it matters: a cry or an angry driver is heard over a greeting, never the other way round
const RANK={rider:5,hurt:4,cross:3,driver:3,help:2,helped:2,brush:2,shock:2,bell:1,bell_cross:1,watch:1},LOUD={rider:1.8,hurt:2.4,cross:2.4,driver:2.7,brush:2.1,shock:2,watch:1.7,bell:1.8,bell_cross:2.1,help:1.8,helped:1.6};
export async function init(G){
  let list=null,files=null,asked=null;const on=[],kept=new Map,heard=[];
  const api=G.voices={on,heard,get list(){return list},load};
  function load(){return asked??=(async()=>{const r=await fetch(DIR+'list.json');if(!r.ok)throw new Error('voices '+r.status);const l=await r.json();
    files=Object.fromEntries(await Promise.all(Object.entries(l).map(async([k,v])=>{const f=await fetch(DIR+v.file);if(!f.ok)throw new Error(v.file+' '+f.status);return[k,await f.arrayBuffer()]})));list=l})().catch(e=>{console.warn('voices',e);asked=null})}
  if(G.still)return;
  if(!G.sound?.muted)load();G.on('muted',m=>{if(!m)load()});
  /** Everybody keeps one voice, and a slightly higher or lower one than others who share it. */
  const own=new WeakMap;const rides=e=>e.kind==='rider'||!!e.by?.rider;const rider=()=>{const l=Object.keys(list).filter(k=>list[k].rider);return l.find(k=>list[k].rider===(G.bike?.kind||'classic'))||l[0]};const voiceOf=e=>{if(rides(e))return{voice:rider(),rate:1};let o=e.by&&own.get(e.by);if(o)return o;const all=Object.keys(list).filter(k=>!list[k].rider),fit=all.filter(k=>!!list[k].woman===!!e.woman),same=fit.filter(k=>!!list[k].old===!!e.old),l=same.length?same:fit.length?fit:all,free=l.filter(k=>!on.some(s=>s.voice===k)),m=free.length?free:l;
    o={voice:m[Math.floor(Math.random()*m.length)],rate:.96+Math.random()*.08};if(e.by)own.set(e.by,o);return o};
  const unpack=async(ctx,voice,text)=>{const key=voice+text,was=kept.get(key);if(was){kept.delete(key);kept.set(key,was);return was}const[a,n]=list[voice].lines[text],b=await ctx.decodeAudioData(files[voice].slice(a,a+n));kept.set(key,b);if(kept.size>KEEP)kept.delete(kept.keys().next().value);return b};
  // side and distance, as in sound.js. A voice carries about 40 m and loses its high part on the way.
  const hear=s=>{if(rides(s))return{d:0,pan:0,gain:s.loud,air:14000};const p=G.ride.pos,q=s.by&&Number.isFinite(s.by.x)?s.by:s,dx=q.x-p.x,dz=q.z-p.z,y=G.ride.yaw+(G.ride.lookX||0),d=Math.hypot(dx,dz);return{d,pan:d<.5?0:clamp((dx*Math.cos(y)-dz*Math.sin(y))/d*.85*Math.min(1,d/3),-1,1),gain:d>REACH?0:s.loud/(1+(d/s.far)*(d/s.far))*Math.min(1,(REACH-d)/10),air:lerp(s.car?6000:11000,1800,clamp(d/REACH,0,1))}};
  const drop=s=>{const i=on.indexOf(s);if(i>=0)on.splice(i,1);s.over=true;if(!on.some(o=>o.rank>1))G.sound?.voices?.duck(1)};
  const hush=s=>{drop(s);if(s.src){const t=s.ctx.currentTime;s.vol.gain.cancelScheduledValues(t);s.vol.gain.setTargetAtTime(0,t,.03);s.src.stop(t+.15)}};
  G.on('say',async e=>{const V=G.sound?.voices,ctx=G.sound?.context;if(!list||!V?.ready||!ctx||ctx.state!=='running'||G.sound.muted||G.mode!=='ride')return;
    const rank=rides(e)?RANK.rider:RANK[e.kind]||0,s={text:e.text,kind:e.kind,by:e.by,x:e.x,z:e.z,rank,far:rank>1?10:6.5,car:e.kind==='driver'&&e.by?.n!=='scooter',loud:LOUD[e.kind]||1.35,ctx};if(hear(s).d>REACH)return;
    for(const o of[...on])if(o.by&&o.by===e.by)hush(o);
    if(!rank&&on.length)return;if(on.length>=MOST){const low=on.reduce((a,b)=>b.rank<a.rank?b:a);if(low.rank>=rank)return;hush(low)}
    let{voice,rate}=voiceOf(e);if(!list[voice]?.lines[e.text]){if(rides(e))return;voice=Object.keys(list).find(k=>!list[k].rider&&!!list[k].woman===!!e.woman&&list[k].lines[e.text]);if(!voice)return}s.voice=voice;on.push(s);
    try{const b=await unpack(ctx,voice,e.text);if(s.over)return;const h=hear(s),wait=e.kind==='hurt'?.22:0,a=V.speak(b,{gain:h.gain,pan:h.pan,air:h.air,rate,at:wait&&ctx.currentTime+wait}),src=a.src;Object.assign(s,a);if(rank>1)V.duck(.4);   // a cry comes just after the bang
      src.onended=()=>{drop(s);a.end()};heard.push({text:e.text,voice,kind:e.kind,d:+h.d.toFixed(1),pan:+h.pan.toFixed(2),gain:+h.gain.toFixed(3)});if(heard.length>40)heard.shift()}catch(x){drop(s);console.warn('voice',x)}});
  G.on('muted',m=>{if(m)for(const s of[...on])hush(s)});
  // the voice stays with the person while both move
  G.tick.push(()=>{if(list)to.woman=!!list[rider()].woman;for(const s of on){if(!s.src)continue;const h=hear(s),t=s.ctx.currentTime;s.vol.gain.setTargetAtTime(h.gain,t,.06);s.p.pan.setTargetAtTime(h.pan,t,.06);s.f.frequency.setTargetAtTime(h.air,t,.08)}});
}
