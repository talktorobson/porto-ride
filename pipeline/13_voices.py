"""Records everything in game/js/lines.js with open speech models made for Portuguese from Portugal, and packs it into game/assets/voices/.
Run from the project folder after changing a line, first with each voice's name, then once without to pack them:
  pip install torch piper-tts tts_eu_pt faster-whisper soundfile   (and tiny-voca-pt-pt with its pronuncia-pt-0.4, from github.com/joseruimemory/tiny-voca-pt-pt)
  python3 pipeline/13_voices.py <folder with the models> [voice ...]      needs huggingface.co the first time, and ffmpeg with rubberband
Folder: tugao.onnx + tugao.onnx.json (rhasspy/piper-voices pt_PT tugão medium), tv.pt and tv1.pt (tiny-voca-pt-pt-2.1.1.pt and tiny-voca-pt-pt.pt), pronuncia-pt (the older rules, from that repository), tk.pth + tvp.pt (logus2k/kokoro_tts_eu_pt).
A speech recogniser listens to every take, and a line is spoken again until it is understood, at most TAKES times. That does not replace a human ear."""
import os,sys,json,subprocess,difflib,re,unicodedata
os.environ['TINY_VOCA_FRONTEND']='pt'
import numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pack_voices import lines,pack
MODELS=os.path.abspath(sys.argv[1]);WORK=os.path.join(MODELS,'takes');TAKES=5;THREADS=2;CLEAR=.5;SR=24000;os.makedirs(WORK,exist_ok=True)
# how a kind of line is said: speed, pitch (semitones), liveliness, and how much it is pressed like a shout
MOOD={'pass':(1,.3,1.15,0),'up':(1.05,1,1.3,.3),'down':(1.05,1,1.3,.3),'watch':(1.08,1.2,1.35,.4),'hurt':(1.02,2,1.4,.6),'cross':(1.1,1.7,1.45,.7),'brush':(1.08,1.5,1.4,.5),
 'shock':(1,1.5,1.4,.4),'help':(1,.3,1.15,0),'helped':(.95,-.3,1,0),'bell':(1.05,1.2,1.35,.2),'bell_cross':(1.08,1.4,1.45,.6),'knock':(1,0,1.1,0),'light':(.97,0,1.1,0),'mid':(.93,-.3,1.05,0),'bad':(.9,-.5,1.05,0),'driver':(1.1,1.7,1.45,.8)}
# voice: model, own voice in it, pitch (semitones), size of the throat (1 as recorded, less is a bigger body), speed
VOICES={'rita':('tiny','F07',0,1,1),'ines':('piper',None,0,1,1),'beatriz':('kokoro',None,-.7,1,1.08),'fernanda':('tiny','F07',-2.2,.95,.9),
 'tiago':('tiny','M02',1.5,1,1.12),'nuno':('tiny1','M1',0,1,1),'joaquim':('tiny','M02',-.8,.95,.95),'rider':('tiny','M02',.4,1,1.04)}   # rider says only RIDER, the others only LINES
ABOUT={'rita':(1,0),'ines':(1,0),'beatriz':(1,0),'fernanda':(1,1),'tiago':(0,0),'nuno':(0,0),'joaquim':(0,1),'rider':(0,0)}   # woman, old
_m={}
def model(k):
    if k in _m: return _m[k]
    if k in('tiny','tiny1'):
        if k=='tiny1':   # 1.1 was made with the older rules, so this voice needs a process of its own, and an installed newer copy must not come first
            sys.meta_path[:]=[f for f in sys.meta_path if 'pronuncia' not in str(getattr(f,'__module__',''))+str(f)];sys.path.insert(0,MODELS+'/pronuncia-pt')
        from pathlib import Path
        from tiny_voca.infer import load_model
        _m[k]=load_model(Path(MODELS,'tv.pt' if k=='tiny' else 'tv1.pt'))
    elif k=='piper':
        from piper import PiperVoice
        _m[k]=PiperVoice.load(MODELS+'/tugao.onnx')
    elif k=='kokoro':
        from tts_eu_pt import TTS
        _m[k]=TTS(device='cpu',model_path=MODELS+'/tk.pth',voicepack_path=MODELS+'/tvp.pt')
    else:
        from faster_whisper import WhisperModel
        _m[k]=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=THREADS)
    return _m[k]
def speak(kind,own,text,speed,semis,lively,take):
    """The bare voice, and what is left to do to its pitch."""
    if kind in('tiny','tiny1'):
        m=model(kind)
        from tiny_voca.infer import speak_text
        w=speak_text(m,text,own,speed=speed,pitch_shift=semis*.0578,seed=take,pitch_range=lively)
        w=w[0] if isinstance(w,tuple) else w;return np.asarray(w.detach().cpu() if hasattr(w,'detach') else w,dtype=np.float32).reshape(-1),SR,0
    if kind=='piper':
        from piper import SynthesisConfig
        c=list(model(kind).synthesize(text,SynthesisConfig(length_scale=1/speed,noise_scale=.5+.05*take+(.12 if lively>1.2 else 0),noise_w_scale=.333)))
        return np.concatenate([x.audio_float_array for x in c]).astype(np.float32),c[0].sample_rate,semis
    return model(kind).say(text,speed=speed*(1-.03*take)),SR,semis
def finish(w,sr,semis,throat,press,to):
    """Pitch and throat, silence off both ends, the press of a shout, and the same loudness for all."""
    a=to+'.raw.wav';sf.write(a,w,sr);f=[]
    if throat!=1: f+=[f'asetrate={round(sr*throat)}',f'aresample={SR}',f'atempo={1/throat:.4f}'];semis-=12*np.log2(throat)
    if abs(semis)>.05: f.append(f'rubberband=pitch={2**(semis/12):.5f}:formant=preserved')
    f+=[f'aresample={SR}','highpass=f=90','silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02','areverse','silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06','areverse']
    if press: f+=[f'equalizer=f=2600:t=q:w=.9:g={4*press:.1f}',f'equalizer=f=250:t=q:w=.8:g={-2.5*press:.1f}',f'acompressor=threshold=-22dB:ratio={1+3*press:.1f}:attack=4:release=80:makeup=2']
    subprocess.run(['ffmpeg','-y','-v','error','-i',a,'-af',','.join(f),'-ac','1',to],check=True);os.remove(a)
    x,_=sf.read(to,dtype='float32');n=int(.02*SR);e=np.array([np.sqrt(np.mean(x[i:i+n]**2)) for i in range(0,max(1,len(x)-n),n)]);loud=np.sqrt(np.mean(np.sort(e)[len(e)//2:]**2))
    x=x*(.16/max(loud,1e-4));x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
    k=int(.006*SR);x[:k]*=np.linspace(0,1,k);x[-k:]*=np.linspace(1,0,k);sf.write(to,x,SR);return len(x)/SR
def bare(t): return re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()).split()
def understood(wav,text):
    """0 to 1: how much of the line the recogniser writes down."""
    from scipy.signal import resample_poly
    s,_=model('ear').transcribe(resample_poly(sf.read(wav,dtype='float32')[0],2,3).astype(np.float32),language='pt',beam_size=3,condition_on_previous_text=False);got=' '.join(x.text for x in s)
    return difflib.SequenceMatcher(None,''.join(bare(text)),''.join(bare(got))).ratio(),got.strip()
def record(v):
    kind,own,semis,throat,pace=VOICES[v];had=f'{WORK}/{v}.json';out,log=json.load(open(had)) if os.path.exists(had) else ({},{})
    every={t for l in lines(v=='rider').values() for t in l};out={t:p for t,p in out.items() if t in every};log={t:q for t,q in log.items() if t in every}
    for k,l in lines(v=='rider').items():
        sp,up,lively,press=MOOD[k]
        for i,t in enumerate(l):
            if t in out: continue        # delete the voice's json in takes/ to record it all again
            best=None
            for take in range(TAKES):
                p=f'{WORK}/{v}-{k}{i}-{take}.wav';d=finish(*speak(kind,own,t,sp*pace,semis+up,lively,take),throat,press,p);q,got=understood(p,t)
                if best is None or q>best[0]: best=(q,p,got,d)
                if q>=.86: break
            out[t]=best[1];log[t]=(round(best[0],2),best[2],round(best[3],2))
    json.dump([out,log],open(f'{WORK}/{v}.json','w'),ensure_ascii=False)
if __name__=='__main__':
    for v in sys.argv[2:]: record(v)       # one voice a process, to run them side by side
    if not sys.argv[2:]:
        best={}
        for v in VOICES:
            out,log=json.load(open(f'{WORK}/{v}.json'));best[v]={t:p for t,p in out.items() if log[t][0]>=CLEAR}
            print(v,'left out:',[(t,*log[t]) for t in out if log[t][0]<CLEAR])
        pack(best,{v:{'woman':bool(w),'old':bool(o),**({'rider':True} if v=='rider' else {})} for v,(w,o) in ABOUT.items()})
