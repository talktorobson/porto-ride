// Everything you hear except what people say (voices.js), made on the spot, except the tyres on rough ground (assets/roll, made by pipeline/15_rolling.py). Freewheel, chain, wind, bells, gulls, the river, and a guitar somewhere in Ribeira.
import {clamp,lerp,smooth,rng} from '../lib.js';
const TAU=Math.PI*2,X=lon=>(lon+8.6109)*83820,Z=lat=>-(lat-41.1456)*111132;
const CLERIGOS=[X(-8.6139),Z(41.1458)],SE=[X(-8.6112),Z(41.1428)],RIBEIRA=[X(-8.6131),Z(41.1406)],TRAMS=[[X(-8.6155),Z(41.1407)],[X(-8.6073),Z(41.1457)],[X(-8.6163),Z(41.1477)],[X(-8.6290),Z(41.1455)]];
// how loud the tyres are on each ground at 8 m/s
const ROLL={cobble:.44,paving:.27,gravel:.29,grass:.29,sand:.23};
const wait=()=>new Promise(r=>setTimeout(r,0));

/** The instrument itself. Works on a live or an offline audio context, so it can be measured. */
export class Voices{
  constructor(ctx,offline){this.c=ctx;this.roll={};this.off=offline;const c=ctx,g=v=>{const n=c.createGain();n.gain.value=v;return n};
    this.master=g(0);const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.003;lim.release.value=.18;const trim=g(.8);const ears=this.ears=c.createBiquadFilter();ears.type='lowpass';ears.frequency.value=20000;ears.Q.value=.2;const street=this.street=g(1);this.master.connect(ears).connect(street).connect(lim).connect(trim);const last=c.createDynamicsCompressor();last.threshold.value=-3;last.knee.value=0;last.ratio.value=20;last.attack.value=.001;last.release.value=.08;const out=g(.88);trim.connect(last).connect(out).connect(c.destination);
    const near=this.earsNear=c.createBiquadFilter();near.type='lowpass';near.frequency.value=20000;near.Q.value=.2;this.mouths=g(0);const keep=c.createDynamicsCompressor();keep.threshold.value=-10;keep.knee.value=8;keep.ratio.value=8;keep.attack.value=.004;keep.release.value=.12;this.mouths.connect(near).connect(keep).connect(last);   // voices have a way out of their own, so a crash cannot push them down
    this.wheels=g(1);this.air=g(1);this.wheels.connect(this.master);this.air.connect(this.master);this.wet=g(1);this.buf={};this.L={};this.ready=false}
  mono(sec,f,peak=.7){const n=Math.round(sec*this.c.sampleRate),b=this.c.createBuffer(1,n,this.c.sampleRate),d=b.getChannelData(0);f(d,n,this.c.sampleRate);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));if(m>0)for(let i=0;i<n;i++)d[i]*=peak/m;return b}
  /** Loops and notes are computed in a worker (this same file), or here if that fails. */
  async build(){if(!this.off)try{await this._worker();return}catch(e){console.warn('sound worker',e)}await this.make();this._ready();await this._guitar(this.off?()=>0:wait)}
  _worker(){return new Promise((ok,no)=>{const w=new Worker(new URL('./sound.js',import.meta.url),{type:'module'}),end=(f,x)=>{w.terminate();f(x)};w.onerror=e=>end(no,e.message);w.onmessage=({data:d})=>{for(const[k,l]of Object.entries(d.b)){const b=this.c.createBuffer(l.length,l[0].length,this.c.sampleRate);l.forEach((x,i)=>b.copyToChannel(x,i));this.buf[k]=b}if(d.b.echo)this._ready();if(d.b.guitar)end(ok)};w.postMessage(this.c.sampleRate)})}
  _ready(){const c=this.c,cv=this.cv=c.createConvolver(),wr=c.createGain();cv.buffer=this.buf.echo;wr.gain.value=.5;this.wet.connect(cv).connect(wr).connect(this.air);this._loops();this.ready=true;for(const[k,l]of Object.entries(this.roll))this._roll(k,l)}
  async make(){const c=this.c,sr=c.sampleRate,B=this.buf,R=rng(7),W=()=>R()*2-1,rest=this.off?()=>0:wait;
    // seamless noise: the end is folded over the start
    const noise=(sec,step,peak)=>this.mono(sec,(d,n)=>{const f=Math.floor(sr*.25),t=new Float32Array(n+f);for(let i=0;i<n+f;i++)t[i]=step();for(let i=0;i<n;i++)d[i]=t[i];for(let i=0;i<f;i++){const k=i/f;d[i]=t[i]*Math.sqrt(k)+t[n+i]*Math.sqrt(1-k)}},peak);
    B.white=noise(2.3,W,.8);await rest();let a=0,b=0,e=0;B.pink=noise(4.1,()=>{const w=W();a=.997*a+w*.03;b=.963*b+w*.08;e=.57*e+w*.3;return a*1.6+b+e*.6},.8);await rest();
    let q=0;B.brown=noise(5.3,()=>(q=q*.996+W()*.05),.8);await rest();
    // stone rattle for crashes, landings and trams
    B.cobble=this.mono(3,(d,n)=>{let t=0;while(t<n){const am=.35+R()*.65,f=95+R()*70,l=sr*.03;for(let i=0;i<l*3;i++){const e=Math.exp(-i/l*2.2);d[(t+i|0)%n]+=am*e*Math.sin(TAU*f*i/sr)*(1-Math.exp(-i/30))}
      if(R()<.7){const f2=700+R()*1900,l2=sr*.006,k=am*(.12+R()*.22);for(let i=0;i<l2*5;i++)d[(t+i+sr*.004|0)%n]+=k*Math.exp(-i/l2)*(Math.sin(TAU*f2*i/sr)*.6+W()*.6)}t+=sr*(.016+R()*.013)}},.8);await rest();
    // freewheel pawls, at the reference 5 m/s: 18 teeth, 2.34 turns a second
    B.tick=this.mono(24/42,(d,n)=>{for(let k=0;k<24;k++){const t=k/24*n,am=.75+.25*Math.sin(k*2.1);for(let i=0;i<sr*.009;i++){const e=Math.exp(-i/(sr*.0011));d[(t+i|0)%n]+=am*(e*(Math.sin(TAU*3350*i/sr)+.6*Math.sin(TAU*5230*i/sr)+W()*.35)+.25*Math.exp(-i/(sr*.003))*Math.sin(TAU*1180*i/sr))}}},.7);await rest();
    // chain over the sprocket: soft regular clinks
    B.chain=this.mono(1,(d,n)=>{for(let k=0;k<30;k++){const t=k/30*n,am=.6+R()*.4;for(let i=0;i<sr*.02;i++)d[(t+i|0)%n]+=am*Math.exp(-i/(sr*.0032))*(Math.sin(TAU*2100*i/sr)*.4+W()*.5+Math.sin(TAU*760*i/sr)*.4)}},.6);await rest();
    // people talking far away: little voices with moving vowels, no words
    const sec=7.3,n=Math.round(sec*sr),L=[new Float32Array(n),new Float32Array(n)];for(let v=0;v<18;v++){let t=R()*n,left=n*.72;const f0=v%2?105+R()*45:185+R()*60,pan=R(),am=.5+R()*.5;while(left>0){const len=sr*(.09+R()*.15)|0,F1=300+R()*500,F2=900+R()*1300,p0=f0*(.88+R()*.3),p1=p0*(.85+R()*.25);let y1=0,y2=0,z1=0,z2=0,ph=0;const r1=Math.exp(-Math.PI*90/sr),r2=Math.exp(-Math.PI*140/sr),a1=2*r1*Math.cos(TAU*F1/sr),b1=r1*r1,a2=2*r2*Math.cos(TAU*F2/sr),b2=r2*r2;
        for(let i=0;i<len;i++){const u=i/len;ph+=(p0+(p1-p0)*u)/sr;const s=((ph%1)*2-1)*.7+W()*.12,o=s+a1*y1-b1*y2;y2=y1;y1=o;const o2=s+a2*z1-b2*z2;z2=z1;z1=o2;const w=(o*.02+o2*.03)*am*Math.sin(Math.PI*u),k=(t+i|0)%n;L[0][k]+=w*(1-pan);L[1][k]+=w*pan}
        const gap=R()<.16?sr*(.3+R()*.8):sr*.02*R();t+=len+gap;left-=len+gap}if(v%3===2)await rest()}
    {const b=B.talk=c.createBuffer(2,n,sr);let m=0;for(const l of L)for(let i=0;i<n;i++)m=Math.max(m,Math.abs(l[i]));L.forEach((l,k)=>{const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=l[i]/m*.7})}await rest();
    // river against the quay: slow swells of filtered noise with a few hollow plops
    B.lap=this.mono(8.7,(d,n)=>{let y=0,z=0;const w=[];for(let k=0;k<9;k++)w.push([k/9*n+R()*sr*.5,.5+R()*.5,sr*(.25+R()*.3)]);for(let i=0;i<n;i++){let e=.10;for(const[t,am,l]of w){let u=(i-t+n)%n;if(u>n/2)u-=n;e+=am*(u<0?Math.exp(u/(l*.5)):Math.exp(-u/l))}const c0=.05+.10*Math.min(1,e);y+=c0*(W()-y);z+=c0*(y-z);d[i]=(y-z*.5)*e}
      for(let k=0;k<16;k++){const t=R()*n|0,f=230+R()*420,l=sr*.028,am=.05+R()*.10;for(let i=0;i<l*4;i++)d[(t+i)%n]+=am*.4*Math.exp(-i/l)*Math.sin(TAU*(f+f*.7*i/(l*4))*i/sr)*Math.min(1,i/60)}},.7);await rest();
    // echo of stone streets
    {const m=Math.round(sr*2.4),b=c.createBuffer(2,m,sr);for(let k=0;k<2;k++){const d=b.getChannelData(k);let y=0;for(let i=0;i<m;i++){const t=i/sr;y+=lerp(.55,.12,Math.min(1,t))*(W()-y);d[i]=y*Math.exp(-t*2.9)*(i<sr*.012?i/(sr*.012):1)}for(let e=0;e<7;e++)d[sr*(.018+R()*.11)|0]+=(R()-.5)*1.4}B.echo=b}}
  _loops(){const c=this.c,L=this.L,mk=(name,buf,out,...fx)=>{const s=c.createBufferSource();s.buffer=this.buf[buf];s.loop=true;const g=c.createGain();g.gain.value=0;let n=s;for(const f of fx){n.connect(f);n=f}n.connect(g).connect(out);s.start(0,buf==='white'?0:.1);L[name]={s,g:g.gain,r:s.playbackRate,f:fx}};
    const F=(type,f,q=.7)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b},P=()=>c.createStereoPanner(),W=this.wheels,A=this.air;
    mk('hum','pink',W,F('lowpass',420),F('highpass',60));mk('hiss','pink',W,F('bandpass',1500,.6));
    mk('tick','tick',W,F('highpass',900),F('lowpass',6500));mk('chain','chain',W,F('bandpass',1700,.6));
    const wl=P(),wr=P();wl.pan.value=-.75;wr.pan.value=.75;mk('windL','pink',W,F('bandpass',420,.55),wl);mk('windR','pink',W,F('bandpass',480,.55),wr);L.windR.s.playbackRate.value=.93;
    mk('scrub','white',W,F('bandpass',2700,2.2));mk('talk','talk',A,F('lowpass',1900),F('highpass',170));mk('city','brown',A,F('lowpass',240),F('highpass',45));mk('lap','lap',A,F('lowpass',2600),P());
    // hub motor: two quiet tones and the grain of the gears
    const m=c.createGain(),o1=c.createOscillator(),o2=c.createOscillator(),g2=c.createGain(),bp=F('lowpass',1100);m.gain.value=0;g2.gain.value=.35;o1.type='triangle';o2.type='sawtooth';o1.connect(bp);o2.connect(g2).connect(bp);bp.connect(m).connect(W);o1.start();o2.start();L.motor={g:m.gain,o1:o1.frequency,o2:o2.frequency};
    // brake squeal: a wavering pair of tones
    const s1=c.createOscillator(),s2=c.createOscillator(),v=c.createOscillator(),vg=c.createGain(),sg=c.createGain(),sm=c.createGain();s1.type='triangle';s1.frequency.value=2140;s2.frequency.value=3217;v.frequency.value=31;vg.gain.value=26;v.connect(vg);vg.connect(s1.frequency);vg.connect(s2.frequency);sm.gain.value=.4;sg.gain.value=0;s1.connect(sg);s2.connect(sm).connect(sg);sg.connect(W);s1.start();s2.start();v.start();L.squeal={g:sg.gain,o:s1.frequency}}
  /** Tyres on one kind of ground: loops for rising speeds, [{v,len,buf}]. Each has PAD seconds of itself on both ends, so it turns round inside, away from the silence MP3 adds. */
  addRoll(kind,loops){this.roll[kind]=loops;if(this.ready)this._roll(kind,loops)}
  _roll(kind,loops){const c=this.c;for(const l of loops){const s=c.createBufferSource(),g=c.createGain();g.gain.value=0;s.buffer=l.buf;s.loop=true;s.loopStart=.06;s.loopEnd=.06+l.len;s.connect(g).connect(this.wheels);s.start(0,.06+Math.random()*l.len);l.g=g.gain;l.r=s.playbackRate}}
  /** Blends the two loops nearest in speed. Faster means more stones, not smaller ones, so the pitch hardly moves. */
  _rolling(sf,v,on,T){for(const[kind,l]of Object.entries(this.roll)){const n=l.length,here=kind===sf&&on>0;let i=0;while(i<n-2&&v>l[i+1].v)i++;const x=n>1?clamp(Math.log(Math.max(v,.1)/l[i].v)/Math.log(l[i+1].v/l[i].v),0,1):0;
    l.forEach((o,j)=>{const w=j===i?Math.cos(x*Math.PI/2):j===i+1?Math.sin(x*Math.PI/2):0;T(o.g,here?on*ROLL[kind]*Math.pow(clamp(v/8,0,1.5),1.05)*w:0,.14);T(o.r,clamp(Math.pow(Math.max(v,.1)/o.v,.3),.84,1.14),.2)})}}
  /** s: speed m/s, surface, pedal 0..1, brake 0..1, near (0..1) water, town 0..1, waterPan, riding */
  set(s,now=this.c.currentTime,k=.09){const L=this.L;if(!this.ready)return;const v=Math.abs(s.speed),q=clamp(v/8,0,1.6),on=s.riding&&!s.air?1:0,T=(p,x,t=k)=>p.setTargetAtTime(x,now,t),sf=s.surface,mv=smooth(.1,1.4,v);
    const hard=sf==='asphalt'||sf==='paving',r=clamp(v/5,.12,2.2);
    const bare=!this.roll[sf];   // asphalt, or the loops have not come yet
    T(L.hum.g,on*mv*(hard?bare?.25:.13:bare?.2:.05)*Math.pow(q,.8));T(L.hum.f[0].frequency,240+q*330);T(L.hiss.g,on*mv*(sf==='asphalt'?.085:sf==='paving'?.05:.02)*q);this._rolling(sf,v,on*mv,T);
    const rid=s.riding?1:0,coast=s.pedal?0:1;T(L.tick.g,rid*coast*mv*(.12+.08*clamp(1.3-q,0,1)),.05);T(L.tick.r,Math.max(.08,r),.05);
    const cad=clamp(v,1.2,7)/7;T(L.chain.g,rid*s.pedal*mv*.055);T(L.chain.r,.35+cad*.8);T(L.motor.g,rid*s.pedal*smooth(.3,2,v)*({off:0,eco:.008,tour:.012,turbo:.021}[s.help]??.012));T(L.motor.o1,95+v*46);T(L.motor.o2,190.7+v*92.6);
    const w=Math.pow(clamp(v/12,0,1.3),1.9)*.55*(s.riding||s.fly?1:0)+.010;T(L.windL.g,w*(1+.25*Math.sin(s.time*.9)),.25);T(L.windR.g,w*(1+.25*Math.sin(s.time*1.13+2)),.25);T(L.windL.f[0].frequency,330+v*42,.3);T(L.windR.f[0].frequency,370+v*45,.3);
    const br=rid*s.brake*smooth(.8,3,v);T(L.scrub.g,br*.075,.06);T(L.squeal.g,br*smooth(6.8,2.2,v)*.034+br*.003,.08);T(L.squeal.o,2090+140*smooth(5,1,v),.1);
    T(L.talk.g,.02+.15*s.town,.8);T(L.city.g,.10+.20*s.town,.8);T(L.lap.g,.30*s.water,.6);T(L.lap.f[1].pan,(s.waterPan||0)*.6,.3)}
  fade(v,t=.4){for(const m of[this.master,this.mouths])m.gain.setTargetAtTime(v,this.c.currentTime,t/3)}
  // ---- single sounds
  out(gain,pan=0,wet=0,lp=0,dest=this.air){const c=this.c,g=c.createGain();g.gain.value=gain;let n=g;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.3;n.connect(f);n=f}const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);n.connect(p);p.connect(dest);if(wet){const w=c.createGain();w.gain.value=wet;p.connect(w).connect(this.wet)}return g}
  partial(dest,t,f,a,d,attack=.002){const o=this.c.createOscillator(),g=this.c.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+attack);g.gain.exponentialRampToValueAtTime(a*.001,t+d);o.connect(g).connect(dest);o.start(t);o.stop(t+d+.02)}
  shot(dest,t,buf,rate=1,at=0,len=1){const s=this.c.createBufferSource();s.buffer=this.buf[buf];s.playbackRate.value=rate;const g=this.c.createGain();g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(g).connect(dest);s.start(t,at,len*rate+.05);return s}
  /** Somebody speaks: how loud, from which side, how much air in between. Returns the parts that move with the person. */
  speak(buffer,{gain,pan,air,rate=1,at=0}){const c=this.c,src=c.createBufferSource(),f=c.createBiquadFilter(),vol=c.createGain(),p=c.createStereoPanner(),w=c.createGain();src.buffer=buffer;src.playbackRate.value=rate;f.type='lowpass';f.Q.value=.3;f.frequency.value=air;vol.gain.value=gain;p.pan.value=pan;w.gain.value=.16;
    src.connect(f).connect(vol).connect(p).connect(this.mouths);p.connect(w).connect(this.wet);src.start(at);return{src,f,vol,p,end(){p.disconnect();w.disconnect()}}}
  /** The street steps back while somebody shouts or helps, 1 is as usual. */
  duck(v,t=this.c.currentTime){this.street.gain.setTargetAtTime(v,t,v<1?.05:.35)}
  /** Stunned: everything far away for a while, and a thin ringing. */
  stun(){const t=this.c.currentTime,f=this.ears.frequency;f.cancelScheduledValues(t);f.setValueAtTime(420,t);f.setValueAtTime(420,t+1.5);f.exponentialRampToValueAtTime(20000,t+5);
    const n=this.earsNear.frequency;n.cancelScheduledValues(t);n.setValueAtTime(3800,t);n.exponentialRampToValueAtTime(20000,t+3);   // what people say stays clear enough to follow
    const o=this.c.createOscillator(),g=this.c.createGain();o.frequency.value=3150;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022,t+.15);g.gain.exponentialRampToValueAtTime(.0004,t+4.2);o.connect(g).connect(this.ears.context.destination);if(this.master.gain.value<.05)g.gain.cancelScheduledValues(t),g.gain.setValueAtTime(0,t);o.start(t);o.stop(t+4.3)}
  tower(dest,t,f,a,d){for(const[r,k,l]of[[.5,.45,1],[1,.5,.62],[1.19,.42,.5],[1.5,.16,.34],[2,.55,.42],[2.51,.18,.22],[2.66,.16,.2],[3.01,.2,.17],[4.12,.12,.1]]){this.partial(dest,t,f*r*(1+.0009*Math.sin(r*9)),a*k*.45,d*l,.004);if(r<2.1)this.partial(dest,t,f*r*1.0022,a*k*.2,d*l*.9,.004)}}
  play(name,o={}){if(!this.ready)return false;const c=this.c,t=Math.max(o.at||0,c.currentTime)+.01,R=Math.random,g=o.gain??1,pan=o.pan||0,far=o.far||0;
    if(name==='bell'){const d=this.out(.46*g,-.15,.22,0,this.wheels);[0,.055,.30,.355].forEach((s,i)=>{const a=i%2?.55:1;for(const[f,k,l]of[[2093,.5,1.3],[2106,.3,1.2],[4417,.35,.7],[5790,.22,.42],[8240,.10,.2]])this.partial(d,t+s,f*(i%2?1.012:1),a*k*.5,l,.001);this.partial(d,t+s,900,a*.2,.02,.001)})}
    else if(name==='crash'){const k=clamp((o.speed||6)/8,.35,1.2),d=this.out(.95*k*g,0,.2,0,this.wheels),b=c.createOscillator(),bg=c.createGain();b.frequency.setValueAtTime(150,t);b.frequency.exponentialRampToValueAtTime(42,t+.16);bg.gain.setValueAtTime(1,t);bg.gain.exponentialRampToValueAtTime(.001,t+.34);b.connect(bg).connect(d);b.start(t);b.stop(t+.36);const n=this.out(.9*k*g,0,.15,1500,this.wheels);this.shot(n,t,'pink',1,.3,.13);const r=this.out(.75*k*g,.1,.2,0,this.wheels);this.shot(r,t+.03,'cobble',1.35,.2,.42);for(const f of[1240,1873,2790,3610])this.partial(d,t+.012+R()*.05,f,.05,.25+R()*.3)}
    else if(name==='metal'){const k=clamp((o.speed||5)/9,.25,1.2),d=this.out(.8*k*g,pan,.3,lerp(2500,7000,k),this.wheels);for(const[f,a,l]of[[92,.9,.2],[171,.5,.28],[263,.35,.4],[418,.25,.32],[655,.16,.4],[1130,.09,.3]])this.partial(d,t,f*(.94+R()*.12),a,l*(.7+k*.5),.001);this.shot(d,t,'pink',.7,.6,.16);this.shot(this.out(.35*k*g,pan,.2,0,this.wheels),t+.05,'cobble',1.7,.3,.5)}
    else if(name==='glass'){const d=this.out(.32*g,pan,.3,0,this.wheels);for(let i=0;i<14;i++)this.partial(d,t+.02+R()*R()*.55,2600+R()*5200,.12+R()*.16,.05+R()*.16,.001);this.shot(this.out(.3*g,pan,.2,0,this.wheels),t+.01,'white',1.5,.4,.2)}
    else if(name==='alarm'){const d=this.out(.13*g,pan,.4,lerp(3600,1300,far)),b=o.id%3,f=[1850,2150,960][b];for(let i=0;i<2;i++){const q=c.createOscillator(),a=c.createGain(),s=t+i*.45;q.type='square';q.frequency.setValueAtTime(f,s);if(b===1)q.frequency.linearRampToValueAtTime(f*.62,s+.36);a.gain.setValueAtTime(0,s);a.gain.linearRampToValueAtTime(.4,s+.01);a.gain.setValueAtTime(.4,s+.26);a.gain.linearRampToValueAtTime(0,s+.3);q.connect(a).connect(d);q.start(s);q.stop(s+.4)}}
    else if(name==='rub'){this.shot(this.out(.10*g,-.05,0,4200,this.wheels),t,'white',.8,R(),.09)}
    else if(name==='fix'){const d=this.out(.3*g,0,.05,0,this.wheels);for(let i=0;i<11;i++)this.partial(d,t+i*.055,1700+R()*300,.35,.03,.001);this.partial(d,t+.85,620,.6,.12,.001);this.partial(d,t+1.12,1240,.5,.35,.001)}
    else if(name==='body'){const k=clamp((o.speed||3)/6,.25,1.1),d=this.out(.9*k*g,pan,.12,620,this.wheels);this.partial(d,t,88,.9,.13,.003);this.partial(d,t+.01,54,.7,.2,.004);this.shot(d,t,'pink',.55,.9,.1);const c2=this.out(.22*k*g,pan,.05,2600,this.wheels);this.shot(c2,t+.02,'pink',1.1,1.3,.22)}
    else if(name==='land'){const k=clamp((o.v||4)/7,.3,1),d=this.out(.95*k*g,0,.05,900,this.wheels);this.partial(d,t,74,.9,.2,.004);this.shot(d,t,'pink',.8,.4,.09);this.shot(this.out(.4*k*g,0,0,0,this.wheels),t+.02,'cobble',1.2,1,.2)}
    else if(name==='paper'){this.shot(this.out(.22*g,0,.05,0,this.wheels),t,'white',1.6,R(),.05);this.shot(this.out(.14*g,0,.05,0,this.wheels),t+.05,'white',1.2,R(),.06)}
    else if(name==='splash'){this.shot(this.out(.20*g,0,.2,1400,this.wheels),t,'pink',1.1,R(),.22);this.partial(this.out(.12*g,0,.2,0,this.wheels),t+.05,520,.5,.12,.004)}
    else if(name==='click'){const d=this.out(.3*g,0,0,0,this.wheels);this.partial(d,t,1500,.6,.05,.001);this.partial(d,t+.05,2000,.4,.07,.001)}
    else if(name==='find'||name==='arrive'){const d=this.out(.30*g,0,.7),up=name==='find'?[69,76,81]:[64,69,72,76];up.forEach((m,i)=>{const f=440*Math.pow(2,(m-69)/12);for(const[k,a,l]of[[1,.45,1.5],[2.003,.22,.9],[3.01,.10,.5],[4.02,.05,.3]])this.partial(d,t+i*.11,f*k,a*.55,l,.003)})}
    else if(name==='horn'){const d=this.out(.16*g,pan,.35,lerp(3200,1500,far)),b=o.big?.72:1;for(const[a0,l]of[[0,.16],[.24,.34]])for(const f of[415*b,523*b]){const q=c.createOscillator(),a=c.createGain();q.type='sawtooth';q.frequency.value=f;a.gain.setValueAtTime(0,t+a0);a.gain.linearRampToValueAtTime(.45,t+a0+.012);a.gain.setValueAtTime(.45,t+a0+l);a.gain.linearRampToValueAtTime(0,t+a0+l+.05);q.connect(a).connect(d);q.start(t+a0);q.stop(t+a0+l+.06)}}
    else if(name==='gull'){const d=this.out(.17*g,pan,.8,lerp(5200,2400,far)),n=o.n||3+(R()*5|0),b0=880+R()*260,long=R()<.4;let u=t;for(let i=0;i<n;i++){const l=long&&i<2?.55+R()*.25:.17+R()*.09,f=b0*(1+.10*Math.sin(i*1.7)),q=c.createOscillator(),m=c.createOscillator(),mg=c.createGain(),a=c.createGain(),bp=c.createBiquadFilter();q.type='sawtooth';m.type='sine';m.frequency.value=38+R()*24;mg.gain.value=f*.05;m.connect(mg).connect(q.frequency);bp.type='bandpass';bp.frequency.value=f*2.5;bp.Q.value=1.6;
        q.frequency.setValueAtTime(f*.82,u);q.frequency.linearRampToValueAtTime(f*1.42,u+l*.28);q.frequency.exponentialRampToValueAtTime(f*.86,u+l);a.gain.setValueAtTime(0,u);a.gain.linearRampToValueAtTime(.9*(1-i/n*.45),u+l*.2);a.gain.linearRampToValueAtTime(0,u+l);q.connect(bp).connect(a).connect(d);q.start(u);m.start(u);q.stop(u+l+.02);m.stop(u+l+.02);u+=l+.05+R()*.07}}
    else if(name==='tram'){const d=this.out(.26*g,pan,.8,lerp(6000,1500,far));for(const s of[0,.27,.62])for(const[f,k,l]of[[1046,.5,.8],[1561,.25,.5],[2790,.28,.45],[4210,.1,.2]])this.partial(d,t+s,f,k*.6,l,.001);const w=this.out(.10*g,pan,.4,520);const s=this.shot(w,t+.5,'cobble',.42,0,3.4);s.loop=true}
    else if(name==='clerigos'){const d=this.out(.30*g,pan,.8,lerp(4200,1100,far));const tune=[0,4,2,-3,-3,2,4,0],b=349;tune.forEach((s,i)=>this.tower(d,t+i*.62+(i>3?.45:0),b*Math.pow(2,s/12),i===7?.8:.6,3.6));const n=o.strikes??2;for(let i=0;i<n;i++)this.tower(d,t+7.2+i*2.3,b/2,.9,6)}
    else if(name==='se'){const d=this.out(.36*g,pan,.8,lerp(3200,800,far)),n=o.strikes??4;for(let i=0;i<n;i++){this.tower(d,t+i*2.05,164.8,.85,7);if(i%2)this.tower(d,t+i*2.05+.95,196,.5,5)}}
    else if(name==='guitar'){if(!this.buf.guitar)return false;const s=c.createBufferSource();s.buffer=this.buf.guitar;const d=this.out(.42*g,pan,.45,lerp(6500,2300,far));s.connect(d);s.start(t);return{d,s,len:s.buffer.duration}}
    else return false;return true}
  /** Twelve plucked strings in six pairs, a slow tune of our own in A minor. */
  async _guitar(rest){const sr=this.c.sampleRate,beat=.50,R=rng(21),out=new Float32Array(Math.round(sr*20.5)),N=(m,at,vel,dur,br=.5)=>({m,at,vel,dur,br}),S=[];
    const harm=[[45,52,57,60],[45,52,57,60],[50,53,57,62],[45,52,57,60],[40,52,56,59],[40,50,56,59],[45,52,57,60],[45,52,57,60]];   // Am Am Dm Am E E7 Am Am, six quavers to the bar
    // melody: [bar, quaver, note, quavers]
    const mel=[[0,0,76,2],[0,2,77,1],[0,3,76,1],[0,4,74,1],[0,5,72,1],[1,0,71,1],[1,1,72,1],[1,2,69,4],[2,0,77,2],[2,2,81,1],[2,3,79,1],[2,4,77,1],[2,5,76,1],[3,0,76,5],[4,0,74,1],[4,1,76,1],[4,2,74,1],[4,3,71,2],[4,5,68,1],[5,0,71,2],[5,2,74,1],[5,3,72,1],[5,4,71,1],[5,5,68,1],[6,0,69,1],[6,1,72,1],[6,2,76,1],[6,3,81,3],[7,0,80,1],[7,1,81,1],[7,2,76,1],[7,3,69,3]];
    const q=beat*.62,bar=6*q;harm.forEach((h,b)=>[0,2,3,4,5].forEach((e,i)=>S.push(N(h[[0,1,2,3,2][i]],b*bar+e*q+(R()-.5)*.012,i?.23:.42,1.9,.32))));
    const turn=[0,.25,.6][0];for(const[b,e,m,l]of mel){const at=b*bar+e*q+turn;if(l>=3){const st=.082,k=Math.floor(l*q*.8/st);S.push(N(m,at,.85,.9,.75));for(let i=2;i<k;i++)S.push(N(m,at+i*st+(R()-.5)*.006,(.30+.26*Math.sin(i/k*Math.PI))*(i&1?.85:1),.45,.7))}else{if(l===2&&e===0)S.push(N(m+(m%12===4?1:2),at-.055,.4,.09,.6));S.push(N(m,at,.8,1.5,.72))}}
    // the last chord, rolled
    [45,52,57,60,64,69,76].forEach((m,i)=>S.push(N(m,8*bar+i*.045,.55,4.5,.55)));
    const pluck=(f,at,vel,dur,br)=>{const p=sr/f,n=Math.floor(p-.62),fr=p-.42-n,co=(1-fr)/(1+fr),L=new Float32Array(n),s0=Math.round(at*sr),len=Math.min(out.length-s0,Math.round((dur+.25)*sr)),pos=Math.max(1,Math.round(n*.13));let y=0;for(let i=0;i<n;i++){y+=br*((R()*2-1)-y);L[i]=y}const E=new Float32Array(n);let mean=0;for(let i=0;i<n;i++){E[i]=L[i]-L[(i+n-pos)%n];mean+=E[i]}for(let i=0;i<n;i++)L[i]=E[i]-mean/n;
      const loss=Math.pow(.001,1/(f*(1.6+280/f)));let k=0,pv=0,ax=0,ay=0;for(let i=0;i<len;i++){const x=L[k],av=(x*.58+pv*.42)*loss;pv=x;const o=co*av+ax-co*ay;ax=av;ay=o;L[k]=o;k=k+1===n?0:k+1;const t=i/sr;out[s0+i]+=x*vel*(t>dur?Math.max(0,1-(t-dur)/.25):1)}};
    let i=0;for(const s of S){if(s.at<0)s.at=0;const f=440*Math.pow(2,(s.m-69)/12);pluck(f*.9988,s.at,s.vel*.5,s.dur,s.br);pluck(s.m<60?f*2.0015:f*1.0016,s.at+.004,s.vel*(s.m<60?.22:.42),s.dur,s.br);if(++i%4===0)await rest()}
    // a small pear shaped body
    const c0=[[210,.02,.5],[440,.02,.35],[1150,.05,.3]];const src=out.slice();for(const[f,bw,a]of c0){const r=Math.exp(-Math.PI*f*bw*8/sr),A1=2*r*Math.cos(TAU*f/sr),B1=r*r;let y1=0,y2=0;const nr=(1-r)*2;for(let j=0;j<src.length;j++){const y=src[j]*nr+A1*y1-B1*y2;y2=y1;y1=y;out[j]+=y*a}await rest()}
    let hp=0;this.buf.guitar=this.mono(out.length/sr,(d,n)=>{for(let j=0;j<n;j++){hp+=.012*(out[j]-hp);d[j]=out[j]-hp}},.7)}
}

export async function init(G){
  let muted=false;try{muted=localStorage.getItem('porto.muted')==='1'}catch{}
  let ctx=null,V=null,tried=false;const st={speed:0,surface:'asphalt',pedal:0,brake:0,boost:0,riding:false,air:false,water:0,waterPan:0,town:.3,time:0};
  // the tyres on rough ground: fetched once the sound is on, one after the other, a phone unpacks them slowly
  let rolls=false;const loadRolls=async()=>{if(rolls||muted||!V)return;rolls=true;const at='./assets/roll/',get=async f=>{const r=await fetch(at+f);if(!r.ok)throw new Error(f+' '+r.status);return r};
    try{for(const[kind,l]of Object.entries(await(await get('list.json')).json())){const loops=[];for(const o of l)loops.push({v:o.v,len:o.len,buf:await ctx.decodeAudioData(await(await get(o.file)).arrayBuffer())});V.addRoll(kind,loops)}}catch(e){rolls=false;console.warn('rolling sound',e)}};
  const level=()=>muted?0:G.mode==='pause'?.25:G.mode==='map'?.55:1;let lv=-1;
  const api=G.sound={get muted(){return muted},get context(){return ctx},setMuted(b){b=!!b;if(b===muted)return;muted=b;try{localStorage.setItem('porto.muted',b?'1':'0')}catch{}session();G.emit('muted',b);if(!b){start();loadRolls()}},play(n,o){return !muted&&V?!!V.play(n,o):false}};
  // an iPhone switched to silent mutes sound made in the page unless the page says that it plays media. With the sound off here, other music goes on undisturbed
  const session=()=>{try{if(navigator.audioSession)navigator.audioSession.type=muted?'auto':'playback'}catch{}};
  const start=()=>{if(G.still)return;if(ctx){if(ctx.state!=='running'&&!document.hidden)ctx.resume();return}if(tried)return;tried=true;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;session();try{ctx=new A({latencyHint:'interactive'})}catch{return}ctx.resume();V=new Voices(ctx);G.sound.voices=V;V.build().catch(e=>console.warn('sound',e));loadRolls()};
  for(const e of['pointerdown','pointerup','keydown','touchend'])addEventListener(e,start,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()});
  // when the menus are there, M is the map and they do the muting themselves
  G.on('key',k=>{if(k==='KeyM'&&!G.ui)api.setMuted(!muted);else if(k==='KeyB'&&G.mode==='ride')G.emit('bell')});G.on('bell',()=>api.play('bell'));G.on('crash',e=>{const q=ear(e.x??0,e.z??0);if(e.kind==='person')api.play('body',{speed:e.speed*.9,pan:q.pan*.4});if(e.kind==='car')api.play('metal',{speed:e.speed});if(e.speed>2.8)api.play('crash',{speed:e.kind==='person'?e.speed*.6:e.speed});if(e.hard&&V?.ready&&!muted)V.stun()});G.on('alarm',e=>{const q=ear(e.x,e.z);api.play('alarm',{pan:q.pan,gain:clamp(near(q.d,13)*1.3,.03,1),far:clamp(q.d/60,0,1),id:e.id})});G.on('body',e=>{const q=ear(e.x,e.z);api.play('body',{speed:e.speed,pan:q.pan,gain:near(q.d,9)})});G.on('land',e=>{if(e.v>3)api.play('land',e)});
  // where things are, seen from the rider's head
  G.on('horn',e=>{const q=ear(e.x,e.z);api.play(e.kind==='bell'?'tram':'horn',{pan:q.pan,gain:clamp(near(q.d,14)*1.3,.1,1),far:clamp(q.d/60,0,1),big:e.kind==='bus'})});
  const at={d:0,pan:0},ear=(x,z)=>{const p=G.ride.pos,dx=x-p.x,dz=z-p.z,y=G.ride.yaw+G.ride.lookX;at.d=Math.hypot(dx,dz);at.pan=at.d<1?0:(dx*Math.cos(y)-dz*Math.sin(y))/at.d*.85*Math.min(1,at.d/12);return at};
  const near=(d,r)=>1/(1+(d/r)*(d/r)),next={bell:14,se:55,gull:4,tram:26,guitar:3};let step=0,slow=0,gtr=null,gT=0,now=0;
  /** Nearest water: look around in rings. */
  const water=()=>{const W=G.world,p=G.ride.pos;if(!W.H)return;for(const r of[6,14,26,45,75,120,200]){let n=0,sx=0,sz=0;for(let i=0;i<10;i++){const a=i/10*TAU+r,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(W.heightAt(x,z)<W.level+.2){n++;sx+=x;sz+=z}}if(n){const h=Math.max(0,p.y-W.level);st.water=near(Math.hypot(r,h),26);st.waterD=r;st.waterPan=ear(sx/n,sz/n).pan;return}}st.water=0;st.waterD=999};
  G.tick.push(dt=>{if(!V||!V.ready||ctx.state!=='running')return;const l=level();if(l!==lv){lv=l;V.fade(l*.95,.5)}
    now+=dt;if((step+=dt)<.05)return;step=0;const r=G.ride,I=r.input,play=G.mode==='ride';st.riding=play;st.fly=G.mode==='fly';st.speed=st.fly?G.plane.s.v*.8:r.speed||0;st.surface=r.surface;st.pedal=I.go?1:0;st.boost=I.boost;st.help=r.help;st.brake=I.brake||(I.ease&&!I.go?.5:0);st.air=r.air;st.time=now;
    if((slow-=.05)<=0){slow=.8;water();const d=Math.hypot(r.pos.x-60,r.pos.z+20);st.town=clamp(Math.exp(-d*d/(900*900))+.55*near(ear(...RIBEIRA).d,150),0,1)}
    V.set(st);if(muted||G.mode==='pause')return;
    if(now>next.bell){const e=ear(...CLERIGOS),g=near(e.d,260);if(g>.012)V.play('clerigos',{gain:Math.min(1,g*1.25+.05),pan:e.pan,far:clamp(e.d/1500,0,1),at:ctx.currentTime+Math.min(3,e.d/340),strikes:1+Math.floor(Math.random()*3)});next.bell=now+110+Math.random()*70}
    if(now>next.se){const e=ear(...SE),g=near(e.d,280);if(g>.012)V.play('se',{gain:Math.min(1,g*1.25+.05),pan:e.pan,far:clamp(e.d/1500,0,1),at:ctx.currentTime+Math.min(3,e.d/340),strikes:3+Math.floor(Math.random()*3)});next.se=now+130+Math.random()*80}
    if(now>next.gull){const w=st.waterD<999?near(st.waterD,130):.05;if(Math.random()<.25+w)V.play('gull',{gain:(.25+.75*Math.random())*(.18+w),pan:Math.random()*1.6-.8,far:Math.random()});next.gull=now+(w>.3?3.5:11)+Math.random()*9}
    if(now>next.tram){let b=null,bd=1e9;for(const t of TRAMS){const d=ear(...t).d;if(d<bd){bd=d;b=t}}const e=ear(...b),g=near(e.d,170);if(g>.02)V.play('tram',{gain:Math.min(1,g+.05),pan:e.pan,far:clamp(e.d/900,0,1)});next.tram=now+38+Math.random()*50}
    // the guitar stays where it is while you ride past, and waits while the tune of the opening plays
    const e=ear(...RIBEIRA);if(gtr&&now>gT+gtr.len){gtr=null;next.guitar=now+9+Math.random()*12}
    if(!gtr&&now>next.guitar&&e.d<330&&G.mode!=='intro'){const q=V.play('guitar',{gain:.001,pan:e.pan,far:clamp(e.d/300,0,1)});if(q&&q.d){gtr=q;gT=now}else next.guitar=now+2}
    if(gtr)gtr.d.gain.setTargetAtTime(.42*near(e.d,62)*smooth(360,240,e.d),ctx.currentTime,.25)});
}
// ---- the same file as a worker: compute, send, done
if(typeof window==='undefined'&&typeof postMessage==='function')onmessage=async({data:sr})=>{const V=Object.create(Voices.prototype);V.off=true;V.buf={};V.c={sampleRate:sr,createBuffer:(k,n)=>{const l=Array.from({length:k},()=>new Float32Array(n));return{l,getChannelData:i=>l[i]}}};
  const send=()=>{const b={},t=[];for(const k in V.buf){b[k]=V.buf[k].l;t.push(...b[k].map(x=>x.buffer))}V.buf={};postMessage({b},t)};await V.make();send();await V._guitar(()=>0);send()};
