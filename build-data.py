import re, json, os
from collections import defaultdict
import xml.etree.ElementTree as ET

B = {'\'':'ء','|':'آ','>':'أ','&':'إ','<':'ٱ','}':'ئ','A':'ا','b':'ب','p':'ة','t':'ت','v':'ث',
     'j':'ج','H':'ح','x':'خ','d':'د','*':'ذ','r':'ر','z':'ز','s':'س','$':'ش','S':'ص','D':'ض',
     'T':'ط','Z':'ظ','E':'ع','g':'غ','f':'ف','q':'ق','k':'ك','l':'ل','m':'م','n':'ن','h':'ه',
     'w':'و','Y':'ى','y':'ي','F':'ً','N':'ٌ','K':'ٍ','a':'َ','u':'ُ','i':'ِ','~':'ّ','o':'ْ','`':'ٰ','{':'ٱ','_':'ـ'}
bw2ar = lambda s: ''.join(B.get(c, c) for c in s)

# Tanzil
tree = ET.parse('quran-uthmani-1.1.xml'); root = tree.getroot()
suras, verses = [], {}
for sura in root.iter('sura'):
    si = int(sura.get('index')); suras.append(sura.get('name'))
    for aya in sura.iter('aya'):
        verses[(si, int(aya.get('index')))] = aya.get('text').strip()

# Corpus roots
root_words = defaultdict(set)
wc = defaultdict(int)
for line in open('quranic-corpus-morphology-0.4.txt', encoding='utf-8'):
    if not line or line[0] in '#\n': continue
    p = line.rstrip('\n').split('\t')
    m = re.match(r'^\((\d+):(\d+):(\d+):(\d+)\)$', p[0].strip())
    if not m: continue
    s, a, w, _ = map(int, m.groups())
    if w > wc[(s, a)]: wc[(s, a)] = w
    for f in p[3].split('|'):
        if f.startswith('ROOT:'):
            root_words[bw2ar(f[5:])].add((s, a, w))

aligned = {k for k in verses if wc.get(k, 0) == len(verses[k].split())}

out = '.'
os.makedirs(out, exist_ok=True)

# verses: v[sura-1][aya-1]
v = [[None] * len([k for k in verses if k[0] == s]) for s in range(1, 115)]
for (s, a), t in verses.items():
    v[s-1][a-1] = t
json.dump({'suras': suras, 'v': v}, open(f'{out}/verses.json', 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))

# roots
occ = {}
for r, ws in root_words.items():
    lst = sorted(ws)
    occ[r] = [x for x in lst]
rlist = sorted(((r, len(ws)) for r, ws in root_words.items()), key=lambda t: (-t[1], t[0]))
json.dump({'list': rlist, 'occ': occ}, open(f'{out}/roots.json', 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))

# forms per root: from Tanzil words
forms = {}
for r, ws in root_words.items():
    d = defaultdict(int)
    for (s, a, w) in ws:
        toks = verses[(s, a)].split()
        if (s, a) in aligned and w <= len(toks):
            d[toks[w-1]] += 1
    forms[r] = sorted(d.items(), key=lambda t: -t[1])
json.dump(forms, open(f'{out}/forms.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

print('verses', len(verses), 'aligned', len(aligned), 'roots', len(root_words))
for f in ('verses.json', 'roots.json', 'forms.json'):
    print(f, os.path.getsize(f'{out}/{f}'))
