"""Cuts the acted recordings made with ElevenLabs into single lines, listens to them, keeps the better take of each, and packs them into game/assets/voices/.
  python3 pipeline/14_voices_acted.py texts                      prints what each voice has to say, passage by passage (one generation each, model eleven_v4, language pt-PT, two takes)
  python3 pipeline/14_voices_acted.py cut <folder> <voice ...>   cuts <folder>/<voice><passage>-<take>.mp3, and single lines <voice>-<kind><number>-<take>.mp3. One voice a process, to run them side by side
  python3 pipeline/14_voices_acted.py pack <folder>              joins them, and says which lines are unclear
Needs faster-whisper, scipy, soundfile and ffmpeg. Who says what stands in voice_script.json, and game/js/lines.js holds the same words without the directions (made by `texts`)."""
import os,sys,json,re,glob,difflib,subprocess,unicodedata
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
D=json.load(open(HERE+'/voice_script.json',encoding='utf-8'));L={x['kind']:x['text'] for x in D['lines']};RIDER=[x['kind'] for x in D['lines'] if x.get('by')=='rider']
SR=24000;CLEAR=.55;PASS={'A':['hurt','shock','brush'],'B':['cross','driver','watch','bell_cross'],'C':['help','helped','bell','up','down','pass'],'R':['knock','light','mid','bad']}
def plain(t): return re.sub(r'\s+',' ',re.sub(r'\[[^\]]*\]','',t)).strip()
def said(voice,t): return t.replace('surdo','surda') if D['voices'][voice].get('woman') else t
def passages(voice):
    ks=['R'] if D['voices'][voice].get('rider') else ['A','B','C'];alone=[(k,i) for k,i,v in D['trial'] if v==voice]
    return {p:[(k,i) for k in PASS[p] for i in range(len(L[k])) if (k,i) not in alone] for p in ks},alone
def bare(t): return re.sub(r'[^a-z]','',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode())
_ear=None
def ear(x,**k):
    global _ear
    from faster_whisper import WhisperModel
    _ear=_ear or WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1)
    return list(_ear.transcribe(x,language='pt',beam_size=3,condition_on_previous_text=False,**k)[0])
def load(p,sr):
    import numpy as np
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32).copy()
def quiet(x,sr):
    """Level every 10 ms, in dB under the loudest."""
    import numpy as np
    n=sr//100;e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12);return 20*np.log10(e/e.max())
def cut(x,sr,texts):
    """Start and end in seconds of each line, and what was heard in it: the words heard are laid beside the words written, and between two lines the longest silence is the border."""
    import numpy as np
    words=[w for s in ear(x,word_timestamps=True) for w in s.words];heard='';when=[]
    for w in words:
        b=bare(w.word);heard+=b;when+=[w.start+(w.end-w.start)*(i+.5)/max(1,len(b)) for i in range(len(b))]
    want=[bare(t) for t in texts];full=''.join(want);own=[i for i,t in enumerate(want) for _ in t];first={},{}
    for m in difflib.SequenceMatcher(None,full,heard,autojunk=False).get_matching_blocks():
        if m.size<2: continue
        for q in range(m.size):
            i=own[m.a+q];t=when[m.b+q];first[0].setdefault(i,t);first[1][i]=t
    q=quiet(x,sr);low=q<-34;runs=[];i=0
    while i<len(low):
        if low[i]:
            j=i
            while j<len(low) and low[j]: j+=1
            if j-i>=12: runs.append((i/100,j/100))
            i=j
        else: i+=1
    border=[0.];n=len(texts);end=len(x)/sr
    for i in range(n-1):
        a=max((first[1][k] for k in range(i+1) if k in first[1]),default=0);b=min((first[0][k] for k in range(i+1,n) if k in first[0]),default=end)
        a=max(a,border[-1]);mid=[(e-s,(s+e)/2) for s,e in runs if (s+e)/2>a-.05 and (s+e)/2<b+.05 and (s+e)/2>border[-1]+.2]
        if mid: border.append(max(mid)[1]);continue
        u,w=int(max(a-.04,border[-1]+.2)*100),int((b+.04)*100);border.append((u+int(q[u:w].argmin())+.5)/100 if w>u else (a+b)/2)      # said in one breath: the softest moment
    return [(a,b,' '.join(w.word.strip() for w in words if a<=(w.start+w.end)/2<b)) for a,b in zip(border,border[1:]+[end])]
def finish(x,to):
    """Silence off both ends, one loudness for all, and nothing over the top."""
    import numpy as np,soundfile as sf
    q=quiet(x,SR);k=np.where(q>-38)[0];x=x[max(0,k[0]*SR//100-SR//50):min(len(x),(k[-1]+1)*SR//100+SR//16)]
    e=np.sort(np.sqrt((x[:len(x)//480*480].reshape(-1,480)**2).mean(1)));x=x*(.16/max(np.sqrt((e[len(e)//2:]**2).mean()),1e-4));x=np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
    n=int(.008*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);sf.write(to,x,SR);return len(x)/SR
def lively(x,sr=16000):
    """How far the pitch travels, in semitones: the flat take loses."""
    import numpy as np
    p=[];n=1024;top=np.sqrt((x**2).mean())
    for i in range(0,len(x)-n,512):
        w=x[i:i+n]
        if np.sqrt((w**2).mean())<top*.5: continue
        w=w-w.mean();a=np.correlate(w,w,'full')[n-1:]/(w@w+1e-9);lo,hi=sr//700,sr//70;k=lo+a[lo:hi].argmax()
        if a[k]>.5: p.append(12*np.log2(sr/k/100))
    return float(np.percentile(p,90)-np.percentile(p,10)) if len(p)>4 else 0
def one(v,k,i,take,x,work,got=''):
    to=f'{work}/{v}-{k}{i}-{take}.wav';d=finish(x,to);y=load(to,16000);t=bare(said(v,plain(L[k][i])));like=lambda g:round(difflib.SequenceMatcher(None,t,bare(g),autojunk=False).ratio(),2)
    if like(got)<.75: got=max(got,' '.join(s.text for s in ear(y)).strip(),key=like)       # unclear in passing: listen to the line alone
    return [k,i,take,to,like(got),round(d,2),round(lively(y),1),got]
def voice(folder,v):
    work=folder+'/lines';os.makedirs(work,exist_ok=True);P,alone=passages(v);out=[]
    for p,seq in P.items():
        for f in sorted(glob.glob(f'{folder}/{v}{p}-*.mp3')):
            take=re.search(r'-(\w+)\.mp3',f)[1];parts=cut(load(f,16000),16000,[said(v,plain(L[k][i])) for k,i in seq]);x=load(f,SR)
            for (k,i),(a,b,got) in zip(seq,parts): out.append(one(v,k,i,p+take,x[int(a*SR):int(b*SR)],work,got))
    for k,i in alone:
        for f in sorted(glob.glob(f'{folder}/{v}-{k}{i}-*.mp3')): out.append(one(v,k,i,'t'+f[-5],load(f,SR),work))
    json.dump(out,open(f'{work}/{v}.json','w'),ensure_ascii=False)
def pack_all(folder):
    from pack_voices import pack
    clips={};about={}
    for v,o in D['voices'].items():
        best={}
        for r in json.load(open(f'{folder}/lines/{v}.json')):
            s=min(r[4],.85)*20+min(r[6],14)*.25-max(0,r[5]-5);key=(r[0],r[1])       # understood first, then the livelier take, not one that drags on
            if key not in best or s>best[key][0]: best[key]=(s,r)
        bad=[(r[0],r[1],r[4],r[7]) for _,r in best.values() if r[4]<CLEAR]
        if bad: print(v,'left out:',bad)
        clips[v]={plain(L[k][i]):r[3] for (k,i),(_,r) in best.items() if r[4]>=CLEAR};about[v]={'woman':bool(o.get('woman')),'old':bool(o.get('old')),**({'rider':o['rider']} if o.get('rider') else {})}
    pack(clips,about)
if __name__=='__main__':
    do=sys.argv[1]
    if do=='texts':
        for v in D['voices']:
            for p,seq in passages(v)[0].items(): print(f'== {v}{p}\n'+'\n\n'.join(said(v,L[k][i]) for k,i in seq))
    elif do=='cut':
        for v in sys.argv[3:]: voice(sys.argv[2],v)
    else: pack_all(sys.argv[2])
