import json, re, difflib, itertools, os
from collections import defaultdict
D = json.load(open('verses.json', encoding='utf-8')); V = D['v']
DIAC = re.compile(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
def norm_tokens(t):
    t = DIAC.sub('', t).replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ٱ','ا').replace('ى','ي').replace('ة','ه')
    return tuple(w for w in t.split() if w)
verses=[]
for si,row in enumerate(V,1):
    for ai,txt in enumerate(row,1):
        if txt: verses.append((si,ai,norm_tokens(txt)))
idx=defaultdict(list)
for i,(s,a,t) in enumerate(verses):
    if len(t)<4: continue
    for j in range(len(t)-3): idx[t[j:j+4]].append(i)
pairs=set()
for k,ids in idx.items():
    if 2<=len(ids)<=400:
        for i,j in itertools.combinations(ids,2): pairs.add((i,j))
edges=[]
for i,j in pairs:
    t1,t2=verses[i][2],verses[j][2]
    if abs(len(t1)-len(t2))>3 or min(len(t1),len(t2))<4: continue
    r=difflib.SequenceMatcher(None,t1,t2,autojunk=False).ratio()
    if 0.80<=r<1.0: edges.append((i,j,r))
par=list(range(len(verses)))
def find(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for i,j,r in edges:
    a,b=find(i),find(j)
    if a!=b: par[a]=b
comps=defaultdict(set)
for i,j,r in edges: comps[find(i)].update((i,j))
groups=[sorted(c) for c in comps.values() if len(c)>1]
groups.sort(key=lambda g:(g[0][0] if False else min(g)))
out=[]
for g in groups:
    # keep the most-connected 8 if larger
    if len(g)>8:
        deg=defaultdict(int)
        for i,j,r in edges:
            if i in g and j in g: deg[i]+=1; deg[j]+=1
        g=sorted(sorted(g,key=lambda i:-deg[i])[:8])
    out.append([[verses[i][0],verses[i][1]] for i in g])
json.dump(out, open('groups.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('groups',len(out),'verses',sum(len(g) for g in out),'bytes',os.path.getsize('groups.json'))
print('sizes hist', sorted((len(g) for g in out), reverse=True)[:10])
