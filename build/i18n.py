"""Content translations: tr/source.json (Arabic texts from the clinical data) + tr/t*.tsv (id, English, French)
-> ../app/data/i18n.json, a list of [Arabic, English, French] read by the app."""
import json, glob, os, sys
H = os.path.dirname(os.path.abspath(__file__))
src = json.load(open(os.path.join(H, 'tr', 'source.json'), encoding='utf-8'))
tr = {}
for f in sorted(glob.glob(os.path.join(H, 'tr', 't*.tsv'))):
    for n, line in enumerate(open(f, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip(): continue
        p = line.split('\t')
        if len(p) != 3 or not p[0].isdigit(): sys.exit(f'{os.path.basename(f)}:{n}: expected "id<TAB>English<TAB>French"')
        i = int(p[0])
        if i in tr: sys.exit(f'{os.path.basename(f)}:{n}: id {i} translated twice')
        tr[i] = (p[1].strip(), p[2].strip())
miss = [i for i in range(len(src)) if i not in tr]
extra = [i for i in tr if i >= len(src)]
if extra: sys.exit(f'unknown ids: {extra[:10]}')
out = [[src[i], *tr[i]] for i in range(len(src)) if i in tr]
json.dump(out, open(os.path.join(H, '..', 'app', 'data', 'i18n.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'i18n.json: {len(out)} texts translated' + (f', {len(miss)} still in Arabic only (ids {miss[:10]}…)' if miss else ''))
