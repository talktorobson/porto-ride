"""Real businesses on real house fronts. Reads data/place.parquet (Overture Maps places: Meta, Foursquare, Microsoft and others),
gives each one a stretch of street front near its position, the right street first, and writes game/world/places.json:
{trades:[..], list:[[x,z,nx,nz,width,trade,name,size]..], loose:[[x,z,trade,name]..]}
x,z middle of the shop front on the wall, nx,nz outward, size 0 small, 1 chain, 2 supermarket. loose: found no wall of an ordinary house (kiosks, market halls, landmarks)."""
import duckdb,struct,json,base64,zlib,re,unicodedata,collections,numpy as np
from scipy.spatial import cKDTree
def unpack(b):
    r=zlib.decompress(b); n=np.frombuffer(r,'<u4',1)[0]; h=json.loads(r[4:4+n]); a=4+n
    return {**{k:v for k,v in h.items() if k!='_a'},**{k:np.frombuffer(r,t,l,a+o) for k,(t,o,l) in h['_a'].items()}}
def fold(s): return re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFD',(s or '').lower()).encode('ascii','ignore').decode())
STOP=set('de da do das dos e o a rua r av avenida praca pc largo lg travessa tv trav cais beco viela calcada estrada escadas dr doutor'.split())
toks=lambda s:frozenset(t for t in fold(s).split() if t not in STOP and not t.isdigit() and len(t)>1)
TR=['cafe','bakery','restaurant','bar','market','pharmacy','hair','clothes','books','hotel','bank','shop','super']
RULE=[('super','supermarket|superstore|hypermarket|warehouse_club'),('pharmacy','pharmacy|drugstore'),('hair','hair_salon|beauty_salon|barber|nail_salon'),('bakery','bakery|patisserie|dessert|cake|ice_cream|candy|chocolat|gelat'),('restaurant','restaurant|pizz|diner|steakhouse|sushi|food_court|eatery|sandwich|creperie|poke'),('bar','(^|_)bar($|_)|pub|wine|brew|lounge|beer|winery|liquor'),('cafe','cafe|coffee|tea_room|breakfast|juice'),('market','grocery|market|convenience|butcher|produce|fish|deli|cheese|health_food|food_and_beverage'),('books','book|newspaper|office_supply|stationery'),('clothes','cloth|fashion|shoe|jewel|accessor|lingerie|bridal|boutique|sportswear|luggage'),('bank','^bank|credit_union'),('hotel','^hotel|hostel'),('shop','store|shop|shopping|florist')]
SUPER=r'^(pingo doce|continente|lidl|mercadona|aldi|minipreco|my auchan|auchan|intermarche|spar|froiz|e leclerc|el corte ingles|recheio|makro|supercor|amanhecer|meu super|coviran|bom dia|minipreço)\b'
BAD=re.compile(r'locker|unipessoal|\blda\b|\bs\.?a\.?$|online|atm\b|multibanco|https?:|www\.|parking|estacionamento|wedding|consult|parcel|ponto pack|inpost|vending|clinica|clínica|clinic\b|academy|imobili',re.I)
PERSON=re.compile(r'^(?:Maria|Ana|José|Jose|Manuel|António|Antonio|João|Joao|Carlos|Fernando|Rosa|Joaquim|Francisco|Luis|Luís|Paulo|Pedro|Rui|Jorge|Alberto|Armando|Domingos|Albino|Augusto|Isabel|Teresa|Helena|Fernanda|Margarida) (?:[A-ZÀ-Ý][a-zà-ÿ]+ )*(?:[A-NP-Z]\.? )+(?:[A-ZÀ-Ý][a-zà-ÿ]+ ?)+$')      # the owner's name in a register, not a shop sign
KEEP={'minipreco':'Minipreço','minipreco -boavista':'Minipreço','lidl portugal':'Lidl','spar portugal':'Spar','mercadona':'Mercadona','auchan supermercado':'Auchan','grab & go':'Grab&Go'}
def tidy(n):
    n=re.sub(r'[´`]',"'",n).replace('_',' ').strip(" -.,/+&'"); n=re.sub(r'\s+',' ',n)
    if len(n)>40:                                 # never cut in the middle of a word, nor end on a small one
        w=n[:41].split(' ')[:-1] or [n[:40]]
        while len(w)>1 and fold(w[-1]).strip() in STOP|{'and','the','of','at','em','no','na','by','e','&','','com','para','in'}: w.pop()
        n=' '.join(w)
    if n.islower(): n=' '.join(t if t in STOP and i else t[:1].upper()+t[1:] for i,t in enumerate(n.split(' ')))
    return KEEP.get(n.lower(),KEEP.get(fold(n).strip(),n))
# what the name says about the trade beats the category
BYNAME=[('shop',r'^(ourivesaria|joalharia|relojoaria|oculista|optica|florista|drogaria|ferragens|perfumaria|tabacaria)\b'),('clothes',r'^(sapataria|retrosaria|chapelaria|camisaria|alfaiataria|modas)\b'),('pharmacy',r'^farmacia\b'),('hair',r'\b(cabeleireir|barbearia|barber|hairdress|nails?\b|unhas)'),('hotel',r'\b(hotel|hostel|apartments?|apartamentos|guest ?house|suites|residencial|aparthotel|lofts?|studios)\b'),('books',r'^(livraria|papelaria|alfarrabista)\b'),('market',r'^(mercearia|talhos?|frutaria|peixaria|mini ?mercado|mini market|supermercado|charcutaria|salsicharia)\b(?!.*\b(bar|restaurante|tapas|vinhos)\b)'),('bakery',r'^(padaria|pastelaria|confeitaria|pao quente|gelataria|leitaria)\b(?!.*restaurante)'),('restaurant',r'\b(restaurante?|marisqueira|churrasqueira|pizzaria|pizzeria|trattoria|hamburgueria|tasca|tasquinha|taberna)\b'),('cafe',r'^(cafe|cafetaria|snack ?bar)\b')]
raw=[];DROP=[]
for n,g,cf,bc,t,h,b,a,st in duckdb.sql("select names.primary, geometry, confidence, basic_category, taxonomy.primary, taxonomy.hierarchy[1], brand.names.primary, addresses[1].freeform, operating_status from 'data/place.parquet'").fetchall():
    if not n or (st and st!='open') or cf<.5: continue
    lon,lat=struct.unpack('<dd',bytes(g)[5:21]); x,z=(lon+8.6109)*83820,-(lat-41.1456)*111132
    f=fold(b or n); k=next((i for i,p in RULE if re.search(p,t or '')),None); sup=re.match(SUPER,re.sub(' +',' ',f).strip()) and h in('shopping','food_and_drink')
    if sup: k='super'
    if k is None or k=='super' and not sup and cf<.77: continue
    if h not in('food_and_drink','shopping','health_care','lifestyle_services','lodging','services_and_business'): continue
    if BAD.search(n) or t in('auto_dealer','motorcycle_dealer','shopping_mall','auto_parts_store','building_supply_store','lighting_store','hearing_aid_store','party_supply_store','auction_house'): continue
    name=re.sub(r'\s+',' ',re.sub(r'[\u200b-\u200f]|[^\w\s&\'’`´.,!+º°ª/()-]','',n)).strip()
    name=re.split(r'\s[-|/]\s|\s?\(|,',name)[0].strip() or n
    if sup and b: name=b
    name=tidy(name)
    if PERSON.match(name) and not b: DROP.append(name); continue
    if not sup and k!='bank': k=next((q for q,r in BYNAME if re.search(r,re.sub(' +',' ',fold(name)).strip())),k)
    if len(name)<2 or not re.search('[A-Za-zÀ-ÿ0-9]',name): continue
    raw.append(dict(x=x,z=z,n=name,cf=cf,k=k,a=a or '',b=bool(b),s=2 if sup else 1 if b else 0))
# the same place told twice
raw.sort(key=lambda p:(-p['s'],-p['cf'])); seen=collections.defaultdict(list); P=[]
for p in raw:
    w=toks(p['n']) or frozenset([fold(p['n']).strip()]); key=min(w,key=lambda t:(-len(t),t))
    if any(np.hypot(q['x']-p['x'],q['z']-p['z'])<(120 if p['s']==2 else 60) and (w<=v or v<=w or len(w&v)>=2) for q,v in seen[key]): continue
    for t in w: seen[t].append((p,w))
    P.append(p)
print('left out',DROP);print(len(raw),'open places,',len(P),'different')
# streets with names, every 4 m
N=unpack(base64.b64decode(json.load(open('game/world/net.json'))['pack'])); px=N['x']*N['scale']+N['x0']; pz=N['z']*N['scale']+N['z0']; S=[];SI=[]
for s in range(len(N['cls'])):
    if not N['name'][s]: continue
    for i in range(N['off'][s],N['off'][s+1]-1):
        L=np.hypot(px[i+1]-px[i],pz[i+1]-pz[i]); m=max(1,int(L//4))
        for j in range(m+1): S.append((px[i]+(px[i+1]-px[i])*j/m,pz[i]+(pz[i+1]-pz[i])*j/m)); SI.append(N['name'][s])
tree=cKDTree(S); ST=[toks(n) for n in N['names']]
# street fronts, cut in shop widths
W=[]
for key,b in json.load(open('game/world/houses.json')).items():
    t=unpack(base64.b64decode(b)); vi=ri=0
    for q in range(len(t['nr'])):
        for r in range(t['nr'][q]):
            n=int(t['ring'][ri]); ri+=1
            if r==0 and t['mh'][q]<2.4 and t['kind'][q]!=4 and t['hh'][q]>2.8:
                X=t['vx'][vi:vi+n]*t['scale']+t['x']; Z=t['vz'][vi:vi+n]*t['scale']+t['z']; ar=float(np.sum(X*np.roll(Z,-1)-np.roll(X,-1)*Z)); sg=1 if ar>0 else -1
                for i in range(n):
                    j=(i+1)%n; dx,dz=X[j]-X[i],Z[j]-Z[i]; L=float(np.hypot(dx,dz))
                    if L<2.8 or t['ef'][vi+i]!=2 or t['op'][vi+i]: continue
                    m=max(1,int(L//4.6)); nx,nz=dz/L*sg,-dx/L*sg
                    for c in range(m): W.append((X[i]+dx*(c+.5)/m,Z[i]+dz*(c+.5)/m,nx,nz,L/m,len(W)-c,m,c))
            vi+=n
A=np.array(W); print(len(A),'shop fronts possible'); d,ii=tree.query(A[:,:2]+A[:,2:4]*4,distance_upper_bound=25); front=[ST[SI[i]] if np.isfinite(e) else frozenset() for e,i in zip(d,ii)]
wt=cKDTree(A[:,:2]); cand=[]
for i,p in enumerate(P):
    a=frozenset(fold(p['a']).split())
    for j in wt.query_ball_point((p['x'],p['z']),34 if p['s']<2 else 55):
        D=np.hypot(A[j,0]-p['x'],A[j,1]-p['z']); right=len(front[j])>0 and front[j]<=a; c=D+(0 if right else 11)-6*p['cf']-(4 if p['s'] else 0)
        if p['s']==2: c-=min(A[j,6],4)*4
        if c<(26 if p['s']<2 else 45): cand.append((c,i,j))
cand.sort(); used=set(); got={}
for c,i,j in cand:
    if i in got or j in used: continue
    n=1; js=[j]
    if P[i]['s']==2:                              # a supermarket takes up to four widths of the same wall
        f=int(A[j,5]); m=int(A[j,6])
        for e in(j-1,j+1,j-2,j+2):
            if f<=e<f+m and e not in used and len(js)<4 and(min(js)-1<=e<=max(js)+1): js.append(e)
    used.update(js); got[i]=js
L=[];loose=[]
for i,p in enumerate(P):
    if i in got:
        q=A[got[i]]; L.append([round(float(q[:,0].mean()),2),round(float(q[:,1].mean()),2),round(float(q[0,2]),3),round(float(q[0,3]),3),round(float(q[:,4].sum()),2),TR.index(p['k']),p['n'],p['s']])
    else: loose.append([round(p['x'],1),round(p['z'],1),TR.index(p['k']),p['n']])
json.dump(dict(about="Real businesses on their street fronts, from Overture Maps places (CDLA Permissive 2.0). See pipeline/09_places.py.",trades=TR,list=L,loose=loose),open('game/world/places.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(len(L),'on a wall,',len(loose),'loose,',os.path.getsize('game/world/places.json')//1024,'KB'); print(collections.Counter(TR[l[5]] for l in L)); mv=[np.hypot(l[0]-P[i]['x'],l[1]-P[i]['z']) for i,l in zip(sorted(got),L)]; print('moved, median and 90%',np.percentile(mv,[50,90]))
for t,b in(('Ribeira',(-320,20,480,650)),('Gaia',(-700,60,780,1010))):
    f=lambda l:b[0]<l[0]<b[1] and b[2]<l[1]<b[3]; print(t,'wall',sum(map(f,L)),'loose',[l[3] for l in loose if f(l)])
