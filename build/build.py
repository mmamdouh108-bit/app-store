#!/usr/bin/env python3
"""Builds the app's data files from:
  egyptian-drugs.csv  (Egyptian drug list, CC0: github.com/karem505/egyptian-drug-database)
  eda-extra.csv       (registered products missing above, from the Egyptian Drug Authority register)
  manual-drugs.csv    (products added by hand)
  monographs.txt      (clinical info per active ingredient)
  interactions.txt    (interaction rules by drug or group)
Usage: python3 build.py <version-label> "<release notes>"
"""
import csv, json, re, sys, os, datetime, collections

HERE = os.path.dirname(os.path.abspath(__file__))
# content translations (English / French) -> app/data/i18n.json
import subprocess as _sp
_sp.run([sys.executable, os.path.join(HERE, 'i18n.py')], check=True)
_sp.run([sys.executable, os.path.join(HERE, 'supplies.py')], check=True)
OUT = os.path.join(HERE, '..', 'app', 'data')
os.makedirs(OUT, exist_ok=True)

version = sys.argv[1] if len(sys.argv) > 1 else 'auto'
if version == 'auto':   # e.g. 2026.12.23-0317 (date and time, so a later build is always newer)
    version = datetime.datetime.now().strftime('%Y.%m.%d-%H%M')
notes = sys.argv[2] if len(sys.argv) > 2 else ''

# ---------- monographs ----------
mono, alias = {}, {}
import glob
dup = []
mlines = [l for fn in sorted(glob.glob(os.path.join(HERE, 'monographs*.txt'))) for l in open(fn, encoding='utf-8')]
for line in mlines:
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    f = line.split('|')
    if len(f) != 7 or not f[0].strip():
        print('skip bad monograph line:', line[:60]); continue
    key, al, groups, cls, moa, uses, off = [x.strip() for x in f]
    mono[key] = {'c': cls, 'm': moa,
                 'u': [u.strip() for u in uses.split(';') if u.strip()],
                 'o': [u.strip() for u in off.split(';') if u.strip()],
                 'g': [g.strip() for g in groups.split(',') if g.strip()]}
    if key in mono and key not in dup: pass
    for n in [key] + [a.strip() for a in al.split(',') if a.strip()]:
        if n.upper() in alias and alias[n.upper()] != key: dup.append((n, alias[n.upper()], key))
        alias[n.upper()] = key
if dup: print('DUPLICATE aliases:', dup)
names = sorted(alias, key=len, reverse=True)
EXCLUDE = {'CALCIUM PANTOTHENATE',
           'IRON OXIDE', 'IRON OXIDES', 'MAGNESIUM STEARATE', 'POTASSIUM SORBATE', 'ZINC RICINOLEATE'}

def match(comp):
    comp = comp.upper().strip()
    if not comp or any(comp.startswith(e) for e in EXCLUDE):
        return None
    cands = [re.sub(r'\(.*', '', comp).strip()] + re.findall(r'\(([^()]*)\)', comp)
    for c in cands:
        c = c.strip()
        for n in names:
            if c == n or (c.startswith(n) and not c[len(n)].isalpha()):
                return alias[n]
    return None

# ---------- interactions ----------
groups = {g for m in mono.values() for g in m['g']}
rules, unknown = [], set()
for line in open(os.path.join(HERE, 'interactions.txt'), encoding='utf-8'):
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    f = [x.strip() for x in line.split('|')]
    if len(f) != 4 or not f[3]:
        continue
    a, b, sev, txt = f
    ok = True
    for s in (a, b):
        if s.islower() and s not in groups: unknown.add(s); ok = False
        if not s.islower() and s not in mono: unknown.add(s); ok = False
    if ok:
        rules.append([a, b, sev, txt])
if unknown:
    print('rules dropped (no matching drug/group yet):', sorted(unknown))

# ---------- drugs ----------
def clean(s):
    return re.sub(r'\s+', ' ', (s or '').strip())

def norm_sci(s):
    parts = [re.sub(r'\s+', ' ', p.strip().upper()) for p in s.split('+') if p.strip()]
    return '+'.join(sorted(parts))

tables = {k: {} for k in ('sci', 'cls', 'mfr', 'route')}
lists = {k: [] for k in tables}
def idx(t, v):
    d = tables[t]
    if v not in d:
        d[v] = len(lists[t]); lists[t].append(v)
    return d[v]

rows = []
# main list, then registered products it lacks (Egyptian Drug Authority register, see eda_import.py),
# then products added by hand (manual-drugs.csv)
def all_rows():
    for fn in ('egyptian-drugs.csv', 'eda-extra.csv', 'manual-drugs.csv'):
        if os.path.exists(os.path.join(HERE, fn)):
            yield from csv.DictReader(open(os.path.join(HERE, fn), encoding='utf-8'))
        if fn == 'egyptian-drugs.csv': yield None   # marker: end of the main list
main_n = None
for r in all_rows():
    if r is None: main_n = len(rows); continue
    sci = clean(r['scientific_name'])
    cls = clean(r['drug_class'])
    if cls in ('.', '-'): cls = ''
    p = r['price_egp']
    try: price = round(float(p), 2) if p else None
    except ValueError: price = None
    if price is not None and price == int(price): price = int(price)
    rows.append([clean(r['commercial_name_en']), clean(r['commercial_name_ar']),
                 idx('sci', norm_sci(sci) if sci else ''), idx('cls', cls),
                 idx('mfr', clean(r['manufacturer'])), idx('route', clean(r['route'])), price])

# active-ingredient formula -> monograph keys
scimap, covered = {}, 0
for i, s in enumerate(lists['sci']):
    keys = []
    for comp in s.split('+'):
        k = match(comp)
        if k and k not in keys: keys.append(k)
    if keys: scimap[i] = keys
covered = sum(1 for r in rows if r[2] in scimap)
used = {k for v in scimap.values() for k in v}

# prices set by hand win over the lists (build/price-overrides.csv: name,price)
PO = os.path.join(HERE, 'price-overrides.csv')
if os.path.exists(PO):
    over = {}
    for r in csv.DictReader(open(PO, encoding='utf-8')):
        n, p = clean(r.get('name') or ''), (r.get('price') or '').strip()
        try: over[n.upper()] = round(float(p), 2)
        except ValueError: pass
    hit = 0
    for r in rows:
        if r[0].upper() in over:
            p = over[r[0].upper()]; r[6] = int(p) if p == int(p) else p; hit += 1
    print(f'price overrides: {hit} of {len(over)} applied' + ('' if hit == len(over) else ' (check names that did not match)'))

today = datetime.date.today().isoformat()
# price changes since the last build -> app/data/changes.json (kept 120 days) and automatic notes
old_f = os.path.join(OUT, 'drugs.json')
changed = []
if os.path.exists(old_f):
    try:
        orows = json.load(open(old_f, encoding='utf-8'))['rows']
        oc, nc = collections.Counter(r[0] for r in orows), collections.Counter(r[0] for r in rows)
        old = {r[0]: r[6] for r in orows if oc[r[0]] == 1}          # names that appear once: no mix-ups
        changed = [[r[0], old[r[0]], r[6]] for r in rows if nc[r[0]] == 1 and r[0] in old
                   and old[r[0]] is not None and r[6] is not None and old[r[0]] != r[6]]
        added = sum(1 for r in rows if r[0] not in oc)
    except Exception as e:
        print('could not compare with previous prices:', e); added = 0
else:
    added = 0
ch_f = os.path.join(OUT, 'changes.json')
hist = json.load(open(ch_f, encoding='utf-8')) if os.path.exists(ch_f) else []
cutoff = (datetime.date.today() - datetime.timedelta(days=120)).isoformat()
hist = [h for h in hist if h[3] >= cutoff and h[0] not in {c[0] for c in changed}] + [c + [today] for c in changed]
json.dump(hist, open(ch_f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'price changes: {len(changed)}, new products: {added}')
if notes == 'auto':
    parts = []
    if changed: parts.append(f'تحديث الأسعار: {len(changed)} صنف اتغير سعره')
    if added: parts.append(f'{added} صنف جديد')
    notes = '، '.join(parts) or 'تحديث البيانات'

meta = {'v': version, 'date': today, 'source': 'Egyptian Drug Database (CC0), June 2026 snapshot + Egyptian Drug Authority register, Dec 2026',
        'count': len(rows), 'main': main_n}

with open(os.path.join(OUT, 'drugs.json'), 'w', encoding='utf-8') as f:
    f.write('{"meta":' + json.dumps(meta, ensure_ascii=False))
    for k in ('sci', 'cls', 'mfr', 'route'):
        f.write(',\n"' + k + '":' + json.dumps(lists[k], ensure_ascii=False, separators=(',', ':')))
    f.write(',\n"rows":[\n')
    f.write(',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows))
    f.write('\n]}\n')

with open(os.path.join(OUT, 'clinical.json'), 'w', encoding='utf-8') as f:
    json.dump({'mono': mono, 'rules': rules, 'scimap': scimap}, f, ensure_ascii=False, separators=(',', ':'))

clog_f = os.path.join(HERE, 'changelog.json')
clog = json.load(open(clog_f, encoding='utf-8')) if os.path.exists(clog_f) else []
clog = [c for c in clog if c['v'] != version]
if version != 'test':
    clog.insert(0, {'v': version, 'date': today, 'notes': notes})
    json.dump(clog, open(clog_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(os.path.join(HERE, '..', 'app', 'version.json'), 'w', encoding='utf-8') as f:
    json.dump({'version': version, 'date': today, 'notes': notes,
               'drugs': len(rows), 'monographs': len(mono), 'log': clog[:12]}, f, ensure_ascii=False, indent=1)

print(f'rows {len(rows)}, formulas {len(lists["sci"])}, classes {len(lists["cls"])}')
print(f'monographs {len(mono)} (used {len(used)}), rules {len(rules)}')
print(f'products with clinical info: {covered} ({100*covered/len(rows):.0f}%)')
print('unused monographs:', sorted(set(mono) - used))

# bump the service worker cache name so installed apps pick up the new files
sw = os.path.join(HERE, '..', 'app', 'sw.js')
if os.path.exists(sw):
    s = open(sw, encoding='utf-8').read()
    s = re.sub(r"const CACHE = '[^']*'", f"const CACHE = 'egd-{version}'", s)
    open(sw, 'w', encoding='utf-8').write(s)

# chemical structures (from smiles.tsv, fetched from PubChem by fetch_smiles.py) drawn as SVG
SM = os.environ.get('SMILES_FILE') or os.path.join(HERE, 'smiles.tsv')
if os.path.exists(SM):
    from rdkit import Chem, RDLogger
    from rdkit.Chem import rdMolDescriptors, Descriptors
    from rdkit.Chem.Draw import rdMolDraw2D
    RDLogger.DisableLog('rdApp.*')
    st = {}
    for line in open(SM, encoding='utf-8'):
        k, _, smi = line.rstrip('\n').partition('\t')
        if k not in mono or not smi:
            continue
        m = Chem.MolFromSmiles(smi)
        if m is None:
            continue
        d = rdMolDraw2D.MolDraw2DSVG(360, 240, -1, -1, True)  # plain <text> labels, much smaller
        o = d.drawOptions(); o.clearBackground = False; o.bondLineWidth = 2; o.padding = 0.08
        rdMolDraw2D.PrepareAndDrawMolecule(d, m); d.FinishDrawing()
        svg = d.GetDrawingText()
        svg = svg[svg.index('<svg'):].replace('\n', '')
        svg = re.sub(r"<!-- .*? -->", '', svg)
        svg = re.sub(r"(\d+\.\d)\d+", r"\1", svg)               # 1 decimal is enough
        svg = re.sub(r" class='[^']*'", '', svg)
        def compact(m):  # turn long style strings into short attributes
            st = dict(x.split(':', 1) for x in m.group(1).strip(';').split(';') if ':' in x)
            a = []
            if st.get('fill', 'none') != 'none': a.append(f"fill='{st['fill']}'")
            if st.get('stroke', 'none') != 'none': a.append(f"stroke='{st['stroke']}'")
            if 'font-size' in st: a.append(f"font-size='{st['font-size'].rstrip('px')}'")
            if st.get('text-anchor', 'start') != 'start': a.append(f"text-anchor='{st['text-anchor']}'")
            return ' ' + ' '.join(a)
        svg = re.sub(r" style='([^']*)'", compact, svg)
        svg = re.sub(r"<svg[^>]*>", "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 240' fill='none' stroke-width='2' font-family='sans-serif'>", svg)
        svg = re.sub(r"\s+/>", '/>', re.sub(r"\s{2,}", ' ', svg))
        svg = svg.replace("<rect style='opacity:1.0;fill:#FFFFFF;stroke:none' width='360.0' height='240.0' x='0.0' y='0.0'> </rect>", '')
        st[k] = {'svg': svg, 'f': rdMolDescriptors.CalcMolFormula(m), 'mw': round(Descriptors.MolWt(m), 2)}
    with open(os.path.join(OUT, 'structures.json'), 'w', encoding='utf-8') as f:
        json.dump(st, f, separators=(',', ':'))
    print(f'structures drawn: {len(st)}')

# extra clinical data: pregnancy/breastfeeding/food/advice, pediatric doses, symptoms, chronic disease tables
cj = os.path.join(OUT, 'clinical.json')
clin = json.load(open(cj, encoding='utf-8'))
ex, bad = {}, []
for line in [l for fn in sorted(glob.glob(os.path.join(HERE, 'extras*.txt'))) for l in open(fn, encoding='utf-8')]:
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    f = line.split('|')
    if len(f) != 5 or f[0] not in mono:
        bad.append(line[:40]); continue
    def pl(v):
        c, _, note = v.partition(':')
        return [c.strip(), note.strip()]
    ex[f[0]] = {'p': pl(f[1]), 'l': pl(f[2]), 'f': f[3].strip(), 'a': '' if f[4].strip() == '—' else f[4].strip()}
peds = {k: v for k, v in json.load(open(os.path.join(HERE, 'peds.json'), encoding='utf-8')).items() if not k.startswith('_')}
sym = json.load(open(os.path.join(HERE, 'symptoms.json'), encoding='utf-8'))
chron = json.load(open(os.path.join(HERE, 'chronic.json'), encoding='utf-8'))
for k in list(peds) + [k for _, ks in sym for k in ks] + [k for t in ('dm', 'bp') for r in chron[t] for k in r['k']]:
    if k not in mono: bad.append('unknown key ' + k)

# contraindications / renal-hepatic / food interactions / OTC list / product categories
groups_all = {g for m in mono.values() for g in m['g']}
def okt(t): return (t in mono) if not t.islower() else (t in groups_all)
def rows_of(fn, n):
    out = []
    for line in open(os.path.join(HERE, fn), encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        f = [x.strip() for x in line.split('|')]
        if len(f) != n: bad.append(fn + ': ' + line[:40]); continue
        out.append(f)
    return out
ci = {}
for t, txt in rows_of('ci.txt', 2):
    if okt(t): ci[t] = txt
    else: bad.append('ci unknown ' + t)
rn = {}
for k, r, h in rows_of('renal.txt', 3):
    if k in mono: rn[k] = [r, h]
    else: bad.append('renal unknown ' + k)
fd = []
for t, tag, txt in rows_of('food.txt', 3):
    if okt(t): fd.append([t, tag, txt])
    else: bad.append('food unknown ' + t)
otc_names = sorted(mono, key=len, reverse=True)
otc = set()
for line in open(os.path.join(HERE, 'otc.txt'), encoding='utf-8'):
    if line.startswith('#'): continue
    rest = ' ' + line.strip() + ' '
    while rest.strip():
        rest = rest.lstrip()
        for n in otc_names:
            if rest.startswith(n + ' '):
                otc.add(n); rest = rest[len(n):]; break
        else:
            w = rest.split(' ', 1)
            bad.append('otc unknown ' + w[0]); rest = w[1] if len(w) > 1 else ''
cat = json.load(open(os.path.join(HERE, 'categories.json'), encoding='utf-8'))
clin.update({'ci': ci, 'rn': rn, 'fd': fd, 'otc': sorted(otc), 'cat': cat})
print(f'contraindications {len(ci)}, renal/hepatic {len(rn)}, food {len(fd)}, otc {len(otc)}, categories {len(cat)}')
if bad: print('extras problems:', bad)
clin.update({'ex': ex, 'peds': peds, 'sym': sym, 'chr': {k: v for k, v in chron.items() if not k.startswith('_')}})
with open(cj, 'w', encoding='utf-8') as f:
    json.dump(clin, f, ensure_ascii=False, separators=(',', ':'))
print(f'extras {len(ex)}, pediatric {len(peds)}, symptoms {len(sym)}; missing extras: {len(set(mono) - set(ex))}')

# list every app file in version.json so the desktop app can download a full update
APP = os.path.join(HERE, '..', 'app')
vf = os.path.join(APP, 'version.json')
vj = json.load(open(vf, encoding='utf-8'))
vj['files'] = sorted(os.path.relpath(os.path.join(d, n), APP).replace(os.sep, '/')
                     for d, _, ns in os.walk(APP) for n in ns
                     if n not in ('version.json', 'sw.js') and not n.startswith('.')
                     and not os.path.relpath(d, APP).replace(os.sep, '/').startswith('shell'))
json.dump(vj, open(vf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('files listed in version.json:', len(vj['files']))
