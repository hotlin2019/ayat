import re, json, sys, xml.etree.ElementTree as ET
from collections import defaultdict

B = {'\'':'ء','|':'آ','>':'أ','&':'إ','<':'ٱ','}':'ئ','A':'ا','b':'ب','p':'ة','t':'ت','v':'ث',
     'j':'ج','H':'ح','x':'خ','d':'د','*':'ذ','r':'ر','z':'ز','s':'س','$':'ش','S':'ص','D':'ض',
     'T':'ط','Z':'ظ','E':'ع','g':'غ','f':'ف','q':'ق','k':'ك','l':'ل','m':'م','n':'ن','h':'ه',
     'w':'و','Y':'ى','y':'ي','F':'ً','N':'ٌ','K':'ٍ','a':'َ','u':'ُ','i':'ِ','~':'ّ','o':'ْ','`':'ٰ','{':'ٱ','_':'ـ'}

def bw2ar(s):
    return ''.join(B.get(c, c) for c in s)

# --- Tanzil XML ---
tree = ET.parse('quran-uthmani-1.1.xml')
root = tree.getroot()
verses = {}
suranames = {}
for sura in root.iter('sura'):
    si = int(sura.get('index'))
    suranames[si] = sura.get('name')
    for aya in sura.iter('aya'):
        verses[(si, int(aya.get('index')))] = aya.get('text').strip()
print('verses:', len(verses))

# --- Corpus morphology ---
root_words = defaultdict(set)     # root -> {(s,a,w)}
word_roots = defaultdict(set)     # (s,a,w) -> {roots}
seg = 0
for line in open('quranic-corpus-morphology-0.4.txt', encoding='utf-8'):
    if not line or line[0] in '#\n':
        continue
    parts = line.rstrip('\n').split('\t')
    if len(parts) < 4:
        continue
    loc = parts[0].strip()
    m = re.match(r'^\((\d+):(\d+):(\d+):(\d+)\)$', loc)
    if not m:
        continue
    s, a, w, _ = map(int, m.groups())
    feats = parts[3]
    seg += 1
    for f in feats.split('|'):
        if f.startswith('ROOT:'):
            r = bw2ar(f[5:])
            root_words[r].add((s, a, w))
            word_roots[(s, a, w)].add(r)
print('segments:', seg, 'roots:', len(root_words), 'rooted words:', len(word_roots))

# --- alignment check ---
toks = {k: v.split() for k, v in verses.items()}
corpus_wc = defaultdict(int)
for (s, a, w) in word_roots:
    corpus_wc[(s, a)] = max(corpus_wc[(s, a)], w)
mismatch = []
for k, v in toks.items():
    n_t = len(v)
    n_c = corpus_wc.get(k, 0)
    if n_c and n_c != n_t:
        mismatch.append((k, n_t, n_c))
print('verses with word-count mismatch:', len(mismatch), mismatch[:8])
print('total tanzil words:', sum(len(v) for v in toks.values()))
print('total corpus rooted words:', len(word_roots))
json.dump({'roots': {r: sorted(list(v)) for r, v in root_words.items()}}, open('roots_raw.json','w'), ensure_ascii=False)
