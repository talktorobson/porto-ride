"""Joins the recorded lines of each voice into one file in game/assets/voices/ and writes list.json: where each line begins and how long it is, in bytes.
Used by 13_voices.py. Every line is an MP3 of its own (Safari cannot be trusted with the newer kinds), so a slice of the file can be unpacked alone."""
import json,os,re,subprocess
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');OUT=os.path.join(ROOT,'game','assets','voices')
def lines(rider=False):
    js="import(process.argv[1]).then(m=>console.log(JSON.stringify(m[process.argv[2]])))"
    src=open(os.path.join(ROOT,'game','js','lines.js'),encoding='utf-8').read()
    return json.loads(subprocess.run(['node','-e',js,'data:text/javascript,'+__import__('urllib.parse',fromlist=['quote']).quote(src),'RIDER' if rider else 'LINES'],capture_output=True,text=True,check=True).stdout)
def pack(clips,about):
    """clips: {voice:{line:path of a wav}}, about: {voice:{woman,old}}"""
    os.makedirs(OUT,exist_ok=True);out={}
    for v,l in clips.items():
        body=b'';at={}
        for text,wav in l.items():
            mp3=subprocess.run(['ffmpeg','-v','error','-i',wav,'-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','32k','-map_metadata','-1','-id3v2_version','0','-f','mp3','-'],capture_output=True,check=True).stdout
            at[text]=[len(body),len(mp3)];body+=mp3
        open(os.path.join(OUT,v+'.mp3'),'wb').write(body);out[v]={'file':v+'.mp3',**about[v],'lines':at};print(v,len(at),'lines',len(body)//1024,'KB')
    json.dump(out,open(os.path.join(OUT,'list.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
