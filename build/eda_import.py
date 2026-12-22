"""One-off import: registered products from the Egyptian Drug Authority (EDA) register that the main
list lacks, from the public read-only copy at github.com/mahmagha/eda-viewer (data/index.json).
Writes build/eda-extra.csv in the same columns as egyptian-drugs.csv.
Usage: python3 eda_import.py <path to eda-viewer/data>"""
import csv, json, os, re, sys, collections
HERE = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(sys.argv[1], 'index.json'), encoding='utf-8'))
c, D = d['cols'], d['dicts']
companies = d['companies']
STOP = {'acid','sodium','hydrochloride','with','potassium','calcium','vitamin','extract','oil','magnesium'}
w1 = lambda s: (re.findall(r'[a-z]{3,}', s.lower()) or [''])[0]
gtok = lambda s: {t for t in re.findall(r'[a-z]{4,}', s.lower()) if t not in STOP}
have = collections.defaultdict(set)
for r in csv.DictReader(open(os.path.join(HERE, 'egyptian-drugs.csv'), encoding='utf-8')):
    have[w1(r['commercial_name_en'])] |= gtok(r['scientific_name']) | {'*'}

def route(form, ro):
    f, r = form.lower(), ro.lower()
    if any(x in f for x in ('effervescent',)): return 'EFF'
    if any(x in f for x in ('eye', 'ophthalmic')) or 'ophthalmic' in r: return 'EYE'
    if 'ear' in f or r == 'otic': return 'EAR'
    if any(x in f for x in ('inject', 'infusion', 'vial', 'ampoule', 'for solution for i', 'prefilled', 'pre-filled', 'implant')): return 'INJECTION'
    if any(x in f for x in ('supposit', 'rectal', 'enema')): return 'RECTAL'
    if any(x in f for x in ('vaginal', 'pessar', 'ovule')): return 'VAGINAL'
    if any(x in f for x in ('spray', 'inhal', 'aerosol', 'nebul')): return 'SPRAY'
    if any(x in f for x in ('mouth', 'oral gel', 'gargle', 'lozenge', 'oromucosal', 'dental')): return 'MOUTH'
    if any(x in f for x in ('cream', 'ointment', 'gel', 'lotion', 'topical', 'paste', 'patch', 'shampoo', 'powder for cutaneous', 'cutaneous', 'scalp', 'foam')): return 'TOPICAL'
    if any(x in f for x in ('tablet', 'capsule', 'caplet', 'granule', 'sachet', 'pellet', 'chewable', 'film')): return 'ORAL.SOLID'
    if any(x in f for x in ('syrup', 'suspension', 'solution', 'drops', 'elixir', 'emulsion', 'liquid', 'powder for oral')): return 'ORAL.LIQUID'
    if r in ('orally', 'sublingual', 'buccal'): return 'ORAL.SOLID'
    if any(x in r for x in ('i.v', 'iv ', 'i.m', 's.c', 'inject', 'infusion', 'intrathecal')): return 'INJECTION'
    return 'UNKNOWN'
SHORT = [('film coated tablet', 'F.C. TABS.'), ('tablet', 'TABS.'), ('capsule', 'CAPS.'), ('syrup', 'SYRUP'), ('suspension', 'SUSP.'),
         ('cream', 'CREAM'), ('ointment', 'OINT.'), ('gel', 'GEL'), ('drops', 'DROPS'), ('suppositor', 'SUPP.'), ('sachet', 'SACHETS'),
         ('infusion', 'VIAL'), ('injection', 'INJ.'), ('vial', 'VIAL'), ('spray', 'SPRAY'), ('solution', 'SOLUTION')]
def gens(s):
    out = []
    for part in s.split(';'):
        part = re.sub(r'\s+\d[\d.,]*\s*[^\s;]*.*$', '', part.strip())   # drop "100.000 unit/ml"
        if part and part.upper() not in out: out.append(part.upper())
    return '+'.join(out)


# rough Arabic spelling of a Latin trade name, so Arabic search finds it (e.g. ALDURAZYME -> ألدورازيمي)
DI = [('SCH', 'ش'), ('TCH', 'تش'), ('CH', 'تش'), ('SH', 'ش'), ('TH', 'ث'), ('PH', 'ف'), ('KH', 'خ'), ('GH', 'غ'), ('CK', 'ك'),
      ('QU', 'كو'), ('OU', 'و'), ('OO', 'و'), ('EE', 'ي'), ('EA', 'ي'), ('AI', 'اي'), ('AY', 'اي'), ('EY', 'اي'), ('OA', 'و'), ('IE', 'ي')]
L1 = dict(A='ا', B='ب', C='ك', D='د', E='ي', F='ف', G='ج', H='ه', I='ي', J='ج', K='ك', L='ل', M='م', N='ن', O='و', P='ب',
          Q='ك', R='ر', S='س', T='ت', U='و', V='ف', W='و', X='كس', Y='ي', Z='ز')
def ar_word(w):
    w = re.sub(r'(.)\1+', r'\1', w.upper()); out, i = '', 0
    while i < len(w):
        for a, b in DI:
            if w.startswith(a, i): out += b; i += len(a); break
        else:
            ch = w[i]
            if i == 0 and ch in 'AEIOU': out += {'A': 'أ', 'E': 'إ', 'I': 'إ', 'O': 'أو', 'U': 'أو'}[ch]
            elif ch == 'C' and w[i + 1:i + 2] in ('E', 'I', 'Y'): out += 'س'
            elif ch == 'G' and w[i + 1:i + 2] in ('E', 'I', 'Y'): out += 'ج'
            elif ch == 'E' and i == len(w) - 1 and len(w) > 3: out += 'ي'
            else: out += L1.get(ch, '')
            i += 1
    return re.sub(r'([اوي])\1+', r'\1', out)
def ar_name(tn):
    words = re.findall(r'[A-Za-z]+', re.split(r'\d', tn)[0])[:3]
    return ' '.join(ar_word(w) for w in words if len(w) > 1)

seen, out = set(), []
for i in range(len(c['t'])):
    ty = D['type'][c['t'][i]]
    if ty not in ('human', 'biological', 'herbal') or c['li'][i] != 0: continue   # licence valid only
    tn, gen = c['lv'][i][0].strip(), c['lv'][i][1]
    k, g = w1(tn), gtok(gen)
    if k in have and (not g or g & have[k] or not (have[k] - {'*'})): continue  # already in the main list
    form = D['form'][c['fm'][i]] if c['fm'][i] >= 0 else ''
    ro = D['route'][c['ro'][i]] if c['ro'][i] >= 0 else ''
    sh = next((s for a, s in SHORT if a in form.lower()), '')
    name = re.sub(r'\s+', ' ', tn.upper() + (' ' + sh if sh and sh.split('.')[0] not in tn.upper() else ''))
    if c['mk'][i] == 0: name += ' (NOT MARKETED)'
    key = (name, gens(gen))
    if key in seen: continue
    seen.add(key)
    co = companies[c['co'][i]][1] if c['co'][i] >= 0 else ''
    out.append({'commercial_name_en': name, 'commercial_name_ar': ar_name(tn), 'scientific_name': gens(gen), 'manufacturer': co,
                'drug_class': {'biological': 'BIOLOGICAL', 'herbal': 'HERBAL'}.get(ty, ''), 'route': route(form, ro),
                'price_egp': c['pr'][i] if c['pr'][i] is not None else ''})
out.sort(key=lambda r: r['commercial_name_en'])
with open(os.path.join(HERE, 'eda-extra.csv'), 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(out[0])); w.writeheader(); w.writerows(out)
print('EDA products added:', len(out), collections.Counter(r['route'] for r in out).most_common())
