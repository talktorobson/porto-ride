// node tools/files-test.mjs : every data file can be read, and the credits page lists everything in credits/.
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');let bad=0,n=0;const check=(what,ok,info='')=>{console.log(ok?'ok  ':'FAIL',what,info);if(!ok)bad++};
for(const d of['game','credits'])for(const f of fs.readdirSync(path.join(root,d),{recursive:true}))if(f.endsWith('.json')){n++;try{JSON.parse(fs.readFileSync(path.join(root,d,f),'utf8'))}catch(e){check(d+'/'+f,false,e.message)}}
check('data files',!bad,n+' read');
const list=path.join(root,'game/assets/credits.json'),was=fs.readFileSync(list,'utf8');execFileSync('python3',[path.join(root,'tools/credits.py')]);const now=fs.readFileSync(list,'utf8');fs.writeFileSync(list,was);
check('credits page is up to date',was===now,was===now?'':'run python3 tools/credits.py and commit game/assets/credits.json');process.exit(bad?1:0);
