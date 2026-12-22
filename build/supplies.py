"""Merge build/supplies/*.json into app/data/supplies.json, checking every text has ar/en/fr."""
import glob, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'app', 'data', 'supplies.json')
errs = []
def tri(x, where):
    if isinstance(x, str): return
    if not (isinstance(x, list) and len(x) == 3 and all(isinstance(s, str) and s.strip() for s in x)):
        errs.append(f'{where}: expected [ar, en, fr], got {str(x)[:80]}')
secs_out, ids = [], set()
for f in sorted(glob.glob(os.path.join(HERE, 'supplies', '*.json'))):
    s = json.load(open(f, encoding='utf-8'))
    tri(s['name'], s['id']); tri(s['intro'], s['id'])
    for it in s['items']:
        w = f"{s['id']}/{it['id']}"
        if it['id'] in ids: errs.append(f'duplicate id {w}')
        ids.add(it['id']); tri(it['name'], w)
        if 'kind' in it: tri(it['kind'], w)
        for sec in it['secs']:
            tri(sec['h'], w)
            if 'p' in sec: tri(sec['p'], w)
            for k in ('ul', 'ol'):
                for x in sec.get(k, []): tri(x, w)
            if 'table' in sec:
                t = sec['table']; n = len(t['head'])
                for c in t['head']: tri(c, w)
                for r in t['rows']:
                    if len(r) != n: errs.append(f'{w}: row has {len(r)} cells, head has {n}: {str(r)[:60]}')
                    for c in r: tri(c, w)
    secs_out.append(s)
if errs: sys.exit('\n'.join(errs))
json.dump({'sections': secs_out}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f"supplies: {len(secs_out)} sections, {len(ids)} items, {os.path.getsize(OUT)//1024} KB")
