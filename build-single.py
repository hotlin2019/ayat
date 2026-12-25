import json, pathlib
site = pathlib.Path('.')
html = (site / 'index.html').read_text(encoding='utf-8')
css = (site / 'style.css').read_text(encoding='utf-8')
js = (site / 'app.js').read_text(encoding='utf-8')
data = {n: json.loads((site / n).read_text(encoding='utf-8'))
        for n in ('verses.json', 'roots.json', 'groups.json')}
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
payload = '<script>window.__DATA__=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';</script>'
html = html.replace('<script src="app.js"></script>', payload + '\n<script>\n' + js + '\n</script>')
out = pathlib.Path('dist'); out.mkdir(exist_ok=True)
(out / 'ayat.html').write_text(html, encoding='utf-8')
print('single file bytes', (out / 'ayat.html').stat().st_size)
