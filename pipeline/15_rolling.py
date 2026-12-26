#!/usr/bin/env python3
"""What the tyres sound like on each kind of ground, as seamless loops for game/js/mods/sound.js.

    pip install numpy scipy ; python3 pipeline/15_rolling.py        (needs ffmpeg)

pipeline/rolling_src/ holds raw takes (ElevenLabs sound effects). They swell, fade and tick, so none can loop as it is.
Each is taken apart into short grains, evened in loudness and laid out anew in random order: a steady bed with the
grain of the real thing and no beat. On top comes the ground itself, laid out in metres: every stone has its own size
and height, the back wheel meets it 1.08 m after the front one, and the soft tyre rounds off the knock.
One loop for each speed, so the game blends loops and hardly changes their pitch: stones come faster, they do not get smaller.
"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
from scipy import signal
HERE=Path(__file__).resolve().parent;SRC=HERE/'rolling_src';OUT=HERE.parent/'game/assets/roll';FS=44100;BASE=1.08;PAD=.1
R=np.random.default_rng(11)

def load(name):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(SRC/f'{name}.mp3'),'-ac','2','-ar',str(FS),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2)[:,0].astype(float)      # one side only: both together would comb
def rms(x):return float(np.sqrt(np.mean(x*x))+1e-12)
def ring(x,sos):                                                              # filter a loop as a loop, no seam
    n=len(x);return signal.sosfilt(sos,np.concatenate([x,x]))[n:]
def band(lo=None,hi=None,o=2):
    return signal.butter(o,[lo,hi],'bandpass',fs=FS,output='sos') if lo and hi else signal.butter(o,lo or hi,'highpass' if lo else 'lowpass',fs=FS,output='sos')
def tilt(x,points):
    """Give a loop the loudness by octave wanted (dB at Hz), whatever the takes had: also removes ringing tones."""
    n=len(x);S=np.fft.rfft(x);f=np.fft.rfftfreq(n,1/FS);l=np.log2(np.maximum(f,20));g=np.arange(np.log2(20),np.log2(FS/2),1/6)
    e=np.array([np.sqrt(np.mean(np.abs(S[(l>=a-1/6)&(l<a+1/6)])**2)+1e-20) for a in g])
    fx,db=zip(*points);want=10**(np.interp(g,np.log2(fx),db)/20)
    return np.fft.irfft(S*np.interp(l,g,want/e),n)

def bed(names,n,lo=.09,hi=.26):
    """Steady texture: grains from everywhere in the takes, those with a click in them left out."""
    G=[]
    for name in names:
        x=signal.sosfilt(band(lo=50),load(name));w=int(hi*FS)
        for i in range(0,len(x)-w,w//3):
            g=x[i:i+w];r=rms(g);G.append((np.abs(g).max()/r,r,g))
    loud=np.median([g[1] for g in G]);G=[g for g in G if g[1]>loud*.35];calm=np.quantile([g[0] for g in G],.6);G=[g[2]/g[1] for g in G if g[0]<=calm]
    y=np.zeros(n);p=np.zeros(n);t=0
    while t<n:
        w=int(R.uniform(lo,hi)*FS);g=G[R.integers(len(G))];a=R.integers(0,len(g)-w+1);k=(t+np.arange(w))%n;h=np.hanning(w)
        y[k]+=g[a:a+w]*h;p[k]+=h*h;t+=int(w*R.uniform(.2,.32))
    return y/np.sqrt(np.maximum(p,.05))
def clicks(names,ms,lo,count=60):
    """The other half: single knocks and crunches cut from the takes."""
    C=[];w=int(ms*FS/1000)
    for name in names:
        x=signal.sosfilt(band(lo=lo),load(name));e=signal.sosfiltfilt(band(hi=120),np.abs(x));bg=signal.medfilt(e[::64],345).repeat(64)[:len(e)]
        pk,_=signal.find_peaks(e/(bg+1e-9),height=2.2,distance=w)
        for p in pk:
            a=p-w//5
            if a>=0 and a+w<len(x):g=x[a:a+w]*np.minimum(1,np.minimum(np.arange(w)/(w*.12),(w-np.arange(w))/(w*.5)));C.append(g/np.abs(g).max())
    R.shuffle(C);return C[:count]

def stones(size,spread,rough,length):
    """Joints along `length` metres that closes on itself: where, and how hard."""
    d=size*np.clip(1+spread*R.standard_normal(int(length/size)+1),.45,1.9);s=np.cumsum(d);s*=length/s[-1]
    return s,np.exp(rough*R.standard_normal(len(s))-rough*rough/2)
def patches(n,v,metres,amount):
    """Ground is never the same for long: slow swells, `metres` long."""
    x=np.fft.irfft(np.fft.rfft(R.standard_normal(n))*np.exp(-(np.fft.rfftfreq(n,1/FS)*metres/v)**2),n);return np.exp(amount*x/x.std())
def add(y,g,at,k):
    i=(int(at)+np.arange(len(g)))%len(y);y[i]+=g*k
def hits(n,v,s,h):
    """Both wheels over the same stones, the back one later and a little heavier."""
    L=n/FS*v;return [((x+o)%L/v*FS,a*w) for x,a in zip(s,h) for o,w in((0,.85),(BASE,1.))]
def contact(n,v,H,metres):
    """How hard the tyre is pressed: pulses as long as the tyre needs to roll over an edge."""
    w=max(64,int(metres/v*FS));g=np.hanning(w);e=np.zeros(n)
    for t,a in H:add(e,g,t-w/2,a)
    return e/e.mean()
def thumps(n,H,lo,hi,ms,keep=0.):
    """The dull part of a knock, felt in frame and hands: noise, not a note, so nothing sings."""
    x=np.zeros(n);w=int(ms*FS/1000*4);t=np.arange(w)/FS;e=np.exp(-t/(ms/1000))*(1-np.exp(-t/.0035))
    for at,a in H:
        if a>keep:add(x,e*R.standard_normal(w),at,a*R.uniform(.7,1.3))
    return ring(x,band(lo,hi))
def even(x,sec=.35,hard=.5):
    """Take the edge off the loudest moments."""
    n=len(x);e=np.sqrt(np.maximum(1e-12,np.fft.irfft(np.fft.rfft(x*x)*np.exp(-(np.fft.rfftfreq(n,1/FS)*sec)**2),n)));x=x/np.maximum(e,.2*e.mean())**hard
    c=3.6*rms(x);return c*np.tanh(x/c)
def mix(*parts):return sum(p/rms(p)*k for p,k in parts)
def length(sec):return int(sec*FS)

# loudness by octave as heard from the saddle: rubber on stone is mostly below 700 Hz, only loose ground crackles above 2 kHz
TILT={'cobble':[(20,-30),(60,-8),(110,0),(250,-1),(500,-4),(1000,-10),(2000,-17),(4000,-26),(8000,-37),(16000,-52)],
 'paving':[(20,-34),(60,-12),(120,-2),(250,0),(500,-4),(1000,-10),(2000,-17),(4000,-25),(8000,-36),(16000,-52)],
 'gravel':[(20,-36),(60,-14),(120,-7),(250,-5),(500,-3),(1000,-1),(2000,-4),(4000,-10),(8000,-20),(16000,-38)],
 'grass':[(20,-32),(60,-8),(120,0),(250,-2),(500,-7),(1000,-12),(2000,-15),(4000,-18),(8000,-26),(16000,-42)],
 'sand':[(20,-36),(60,-14),(120,-7),(250,-4),(500,-2),(1000,-3),(2000,-6),(4000,-9),(8000,-16),(16000,-32)]}

def cobble(v,sec):
    n=length(sec);L=n/FS*v;s,h=stones(.115,.16,.5,L);H=hits(n,v,s,h);p=patches(n,v,2.2,.16);e=contact(n,v,H,.10)
    b=tilt(bed(['cobble_slow1','cobble_fast1','cobble_fast2'],n),TILT['cobble'])*(.62+.38*e)
    t=thumps(n,H,70,330,17,.5);r=np.zeros(n);C=clicks(['cobble_slow1'],45,900)
    for at,a in H:                                                            # mudguard and chain answer the hard ones
        if a>2.1 and R.random()<.5:add(r,C[R.integers(len(C))],at+R.uniform(.002,.012)*FS,a*R.uniform(.3,1))
    r=ring(r,band(hi=4200));return mix((b,1),(t,.62),(r,.10))*p
def paving(v,sec):
    n=length(sec);L=n/FS*v;s,h=stones(.62,.3,.6,L);H=hits(n,v,s,h);p=patches(n,v,4,.12)
    b=tilt(bed(['paving1','paving2'],n),TILT['paving']);return mix((b,1),(thumps(n,H,70,260,15),.34))*p
def gravel(v,sec):
    n=length(sec);src=['gravel_slow1','gravel_slow3'] if v<4 else ['gravel_fast1','gravel_fast2'];b=tilt(bed(src,n,.06,.2),TILT['gravel'])
    x=np.zeros(n);C=clicks(['gravel_slow1','gravel_slow3','gravel_fast2'],38,350);m=int(sec*(9 if v<4 else 24))
    for _ in range(m):add(x,C[R.integers(len(C))],R.uniform(0,n),R.uniform(.15,1)**2)
    x=ring(x,band(hi=5200,o=1));s,h=stones(.8,.5,.7,n/FS*v)
    return mix((b,1),(x,.42 if v<4 else .3),(thumps(n,hits(n,v,s,h),70,260,18),.22))*patches(n,v,1.6,.2)
def grass(v,sec):
    n=length(sec);b=tilt(bed(['grass2','grass3'],n),TILT['grass']);s,h=stones(.7,.45,.7,n/FS*v)
    return mix((b,1),(thumps(n,hits(n,v,s,h),55,190,26),.5))*patches(n,v,1.8,.22)
def sand(v,sec):
    n=length(sec);return tilt(bed(['sand1','sand3'],n),TILT['sand'])*patches(n,v,1.8,.22)

# kind, speed in m/s it was made for, seconds. Odd lengths, so two loops together never repeat
LOOPS=[(cobble,2.2,8.3),(cobble,4.8,7.7),(cobble,9.5,7.1),(paving,2.8,7.9),(paving,8,7.3),(gravel,2.4,8.1),(gravel,7,7.5),(grass,2.5,8.2),(grass,7,7.4),(sand,3.5,7.6)]
if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True);seen={};L={}
    for f,v,sec in LOOPS:
        k=f.__name__;x=even(f(v,sec));x*=.12/rms(x);x*=min(1,.95/np.abs(x).max());m=int(PAD*FS);i=seen[k]=seen.get(k,0)+1
        y=np.concatenate([x[-m:],x,x[:m]]).astype(np.float32);name=f'{k}{i}.mp3'      # a bit of the loop on both sides, MP3 adds silence at the ends
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(FS),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k','-map_metadata','-1',str(OUT/name)],input=y.tobytes(),check=True)
        L.setdefault(k,[]).append({'file':name,'v':v,'len':len(x)/FS});print(name,v,'m/s',f'{len(x)/FS:.2f} s rms {rms(x):.3f} peak {np.abs(x).max():.2f}')
    (OUT/'list.json').write_text(json.dumps(L))
