/* آيات — قاموس جذور القرآن والمتشابهات
   البيانات: نص المصحف من مشروع تنزيل، والجذور من المدونة العربية القرآنية.
   لا يُعرض هنا أي تفسير أو شرح ديني؛ الجذور منقولة، والمتشابهات محسوبة من النص نفسه. */

const DATA = '';
const cache = {};

function load(name) {
  if (window.__DATA__ && window.__DATA__[name]) return Promise.resolve(window.__DATA__[name]);
  if (!cache[name]) {
    cache[name] = fetch(DATA + name).then(r => {
      if (!r.ok) throw new Error(name + ' ' + r.status);
      return r.json();
    });
  }
  return cache[name];
}

/* ---------- تطبيع الحروف ---------- */
const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function normWord(w) {
  return w.replace(DIAC, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}
function normText(t) { return normWord(t); }

const app = document.getElementById('app');
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let VERSES = null, ROOTS = null, GROUPS = null;

async function needVerses() { if (!VERSES) VERSES = await load('verses.json'); return VERSES; }
async function needRoots() { if (!ROOTS) ROOTS = await load('roots.json'); return ROOTS; }
async function needGroups() { if (!GROUPS) GROUPS = await load('groups.json'); return GROUPS; }

const verseText = (s, a) => (VERSES && VERSES.v[s - 1] && VERSES.v[s - 1][a - 1]) || '';
const suraName = s => (VERSES && VERSES.suras[s - 1]) || '';

/* ---------- التنقل ---------- */
function setTab(name) {
  document.querySelectorAll('.tabs a').forEach(a => {
    a.classList.toggle('on', a.dataset.tab === name);
  });
}

function route() {
  const h = location.hash.replace(/^#/, '') || '/roots';
  const parts = h.split('/').filter(Boolean);
  window.scrollTo(0, 0);
  if (parts[0] === 'root' && parts[1]) { setTab('roots'); return screenRoot(decodeURIComponent(parts[1])); }
  if (parts[0] === 'mutashabih') { setTab('mutashabih'); return screenMutashabih(); }
  if (parts[0] === 'about') { setTab('about'); return screenAbout(); }
  setTab('roots'); return screenRoots();
}
window.addEventListener('hashchange', route);

/* ---------- ١) شاشة الجذور ---------- */
async function screenRoots() {
  app.innerHTML = '<div class="loading">جارٍ التحميل…</div>';
  await needVerses(); await needRoots();
  app.innerHTML = '';

  const head = el('div', '', '<h1>قاموس الجذور</h1><p class="sub">اكتب جذرًا أو جزءًا من حروفه، أو اختر من الجذور الأكثر ورودًا.</p>');
  app.appendChild(head);

  const input = el('input', 'search');
  input.type = 'search';
  input.placeholder = 'مثال: علم، رحم، كفر';
  input.setAttribute('aria-label', 'ابحث عن جذر');
  app.appendChild(input);

  const hint = el('p', 'hint', 'الحروف تُطبَّع عند البحث: الألف والهمزة سواء، والتاء المربوطة كالهاء.');
  app.appendChild(hint);

  const list = el('div', 'list');
  app.appendChild(list);

  const roots = ROOTS.list; // [[root,count],...] sorted by count

  function render(q) {
    list.innerHTML = '';
    const nq = normText(q.trim());
    let items = roots;
    if (nq) {
      items = roots.filter(([r]) => {
        const nr = normText(r);
        return nr.includes(nq) || nr.replace(/[اوي]/g, '').includes(nq.replace(/[اوي]/g, ''));
      });
    }
    items = items.slice(0, nq ? 60 : 40);
    if (!items.length) {
      list.appendChild(el('p', 'sub', 'لا يوجد جذر مطابق. جرّب حروفًا أقل.'));
      return;
    }
    items.forEach(([r, c]) => {
      const a = el('a', 'item');
      a.href = '#/root/' + encodeURIComponent(r);
      a.innerHTML = `<span class="root">${esc(r)}</span><span class="count"><b>${c}</b> موضعًا</span>`;
      list.appendChild(a);
    });
    if (!nq) list.appendChild(el('p', 'hint', `الأعلى ورودًا فقط. اكتب حروفًا للبحث في ${roots.length} جذرًا.`));
  }

  input.addEventListener('input', () => render(input.value));
  render('');
}

/* ---------- صفحة جذر ---------- */
async function screenRoot(root) {
  app.innerHTML = '<div class="loading">جارٍ التحميل…</div>';
  await needVerses(); await needRoots();
  app.innerHTML = '';

  const occ = ROOTS.occ[root];
  const back = el('a', 'back', '→ كل الجذور');
  back.href = '#/roots';
  app.appendChild(back);

  if (!occ) {
    app.appendChild(el('h1', '', 'جذر غير موجود'));
    app.appendChild(el('p', 'sub', 'هذا الجذر ليس في قائمة المدونة. جرّب جذرًا آخر.'));
    return;
  }

  app.appendChild(el('h1', '', esc(root)));
  const verseCount = new Set(occ.map(o => o[0] + ':' + o[1])).size;
  app.appendChild(el('p', 'sub', `${occ.length} موضعًا في ${verseCount} آية`));

  // الصيغ: الكلمات كما وردت في نص المصحف
  const forms = new Map();
  occ.forEach(([s, a, w]) => {
    const toks = verseText(s, a).split(' ');
    const word = toks[w - 1];
    if (!word) return;
    forms.set(word, (forms.get(word) || 0) + 1);
  });
  const sortedForms = [...forms.entries()].sort((x, y) => y[1] - x[1]);
  if (sortedForms.length) {
    app.appendChild(el('h2', '', 'صيغه في المصحف'));
    const box = el('div', 'chips forms');
    sortedForms.slice(0, 12).forEach(([w, c]) => {
      box.appendChild(el('span', 'chip', `${esc(w)}<b>${c}</b>`));
    });
    if (sortedForms.length > 12) box.appendChild(el('span', 'chip', `${sortedForms.length - 12} صيغة أخرى`));
    app.appendChild(box);
  }

  app.appendChild(el('h2', '', 'مواضعه'));
  const list = el('div', 'list');
  app.appendChild(list);

  // آية واحدة لكل بطاقة، مع تمييز كل مواضع الجذر فيها
  const byVerse = new Map();
  occ.forEach(([s, a, w]) => {
    const key = s + ':' + a;
    if (!byVerse.has(key)) byVerse.set(key, { s, a, ws: [] });
    byVerse.get(key).ws.push(w - 1);
  });
  const verseList = [...byVerse.values()];

  let shown = 0;
  const PAGE = 15;
  const more = el('button', 'more', 'المزيد');
  more.addEventListener('click', () => { draw(); });

  function draw() {
    const slice = verseList.slice(shown, shown + PAGE);
    slice.forEach(({ s, a, ws }) => {
      const set = new Set(ws);
      const toks = verseText(s, a).split(' ');
      const html = toks.map((t, i) => set.has(i) ? `<mark>${esc(t)}</mark>` : esc(t)).join(' ');
      const card = el('div', 'card');
      card.innerHTML = `<div class="card-head"><span class="ref">${suraName(s)} · ${s}:${a}</span></div><p class="verse">${html}</p>`;
      list.appendChild(card);
    });
    shown += slice.length;
    if (shown >= verseList.length) more.remove(); else if (!more.isConnected) app.appendChild(more);
  }
  draw();
}

/* ---------- ٢) شاشة المتشابهات ---------- */
function groupMarkup(refs) {
  const texts = refs.map(([s, a]) => verseText(s, a));
  const toks = texts.map(t => t.split(' '));
  const norm = toks.map(ts => ts.map(normWord));
  const others = norm.map((_, i) => {
    const set = new Set();
    norm.forEach((arr, j) => { if (j !== i) arr.forEach(w => set.add(w)); });
    return set;
  });
  return refs.map(([s, a], i) => {
    const html = toks[i].map((t, k) => others[i].has(norm[i][k]) ? esc(t) : `<mark>${esc(t)}</mark>`).join(' ');
    return `<div class="card"><div class="card-head"><span class="ref">${suraName(s)} · ${s}:${a}</span></div><p class="verse">${html}</p></div>`;
  }).join('');
}

async function screenMutashabih() {
  app.innerHTML = '<div class="loading">جارٍ التحميل…</div>';
  await needVerses(); await needGroups();
  app.innerHTML = '';

  app.appendChild(el('div', '', '<h1>المتشابهات</h1><p class="sub">آيات تتشابه في اللفظ وتختلف في كلمة أو أكثر، مجموعة لتُقارن جنبًا إلى جنب. الكلمات الذهبية هي التي لا ترد في بقية آيات المجموعة.</p>'));

  const input = el('input', 'search');
  input.type = 'search';
  input.placeholder = 'ابحث بكلمة داخل المجموعات';
  input.setAttribute('aria-label', 'ابحث في المتشابهات');
  app.appendChild(input);

  const count = el('p', 'hint', '');
  app.appendChild(count);

  const list = el('div', '');
  app.appendChild(list);

  const groups = GROUPS.map(refs => ({ refs, norm: refs.map(([s, a]) => normText(verseText(s, a))) }));

  function render(q) {
    list.innerHTML = '';
    const nq = normText(q.trim());
    let items = groups;
    if (nq) items = groups.filter(g => g.norm.some(t => t.includes(nq)));
    count.textContent = `${items.length} مجموعة من ${groups.length}`;
    if (!items.length) { list.appendChild(el('p', 'sub', 'لا توجد مجموعة تحتوي هذه الكلمة.')); return; }
    items.forEach((g, gi) => {
      const box = el('div', 'group');
      box.innerHTML = `<div class="gtitle">مجموعة ${gi + 1} · ${g.refs.length} آيات</div><div class="pair">${groupMarkup(g.refs)}</div>`;
      list.appendChild(box);
    });
  }

  input.addEventListener('input', () => render(input.value));
  render('');
}

/* ---------- ٣) عن الموقع ---------- */
function screenAbout() {
  app.innerHTML = `
  <div class="about">
    <h1>عن الموقع</h1>
    <p class="sub">صفحتان فقط: قاموس الجذور، والمتشابهات. لا تفسير ولا شرح ديني هنا، ولا حساب ولا خادم.</p>

    <h2>نص المصحف</h2>
    <p class="kv">النص العثماني كما هو، دون تغيير، من مشروع تنزيل (النسخة ١٫١، فبراير ٢٠٢١).<br>
    المصدر: <a href="https://tanzil.net/download/" target="_blank" rel="noopener">tanzil.net</a> — الرخصة: Creative Commons Attribution 3.0، مع شرط عدم التغيير ونسبة النص إلى تنزيل.</p>

    <h2>الجذور</h2>
    <p class="kv">كل جذر منسوب إلى كلمات المدونة العربية القرآنية (الإصدار ٠٫٤)، جامعة ليدز.<br>
    المصدر: <a href="https://corpus.quran.com/" target="_blank" rel="noopener">corpus.quran.com</a> — الرخصة: GNU GPL، مع شرط عدم التغيير ونسبة التحليل إلى المدونة.</p>
    <p class="kv">نسخة ملف التحليل الصرفي محفوظة كما هي، بنصّ ترخيصها، في ملف <code>LICENSE-corpus-morphology.txt</code> داخل مجلد البيانات.</p>

    <h2>المتشابهات</h2>
    <p class="kv">ليست قائمة منقولة ولا اختيارًا بشريًا. هي محسوبة آليًا من نص المصحف نفسه: تُطبَّع الحروف، ثم تُقارن الآيات، وتُجمع الآيات التي تتشابه ألفاظها بنسبة عالية مع اختلاف في كلمة أو أكثر. الكلمات غير المشتركة تُلوَّن.
    لذلك قد تفوت المجموعة آيةً متشابهة، وقد تدخل آية ليست من المتشابهات المشهورة. هذا حدّ الحساب، وليس حكمًا تفسيريًا.</p>

    <h2>ما ليس هنا</h2>
    <ul>
      <li>لا تفسير ولا معنى ولا سبب نزول: كلها تحتاج مصدرًا مراجعًا، ولم نضعها.</li>
      <li>لا أعداد مذكورة عن فضائل أو خواص.</li>
      <li>لا آيات محرفة: النص يُعرض كما هو من تنزيل.</li>
    </ul>

    <h2>الاستخدام</h2>
    <p class="kv">الموقع صفحة ثابتة تعمل في المتصفح وحده. لا حساب، ولا خادم، ولا ذكاء اصطناعي وقت التشغيل.</p>
  </div>`;
}

function attribution() {
  if (document.querySelector('#app footer')) return;
  app.appendChild(el('footer', '',
    'النص العثماني: <a href="https://tanzil.net/download/" target="_blank" rel="noopener">مشروع تنزيل</a> (CC BY 3.0، دون تغيير) · ' +
    'الجذور: <a href="https://corpus.quran.com/" target="_blank" rel="noopener">المدونة العربية القرآنية</a> (GNU GPL، دون تغيير).'));
}

const _route = route;
route = function () { _route(); setTimeout(attribution, 0); };
window.removeEventListener('hashchange', _route);
window.addEventListener('hashchange', route);

route();
