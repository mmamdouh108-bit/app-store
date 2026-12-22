"""Download the latest drug lists and refresh build/egyptian-drugs.csv and build/eda-extra.csv.
Run by .github/workflows/update-prices.yml every day. Refuses data that looks broken, so a bad
download never replaces good data."""
import csv, io, json, os, subprocess, sys, tempfile, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
MAIN = 'https://raw.githubusercontent.com/karem505/egyptian-drug-database/main/data/egyptian-drugs.csv'
EDA = 'https://raw.githubusercontent.com/mahmagha/eda-viewer/main/data/index.json'

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'drug-guide-updater'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()

ok = True
try:
    raw = get(MAIN).decode('utf-8')
    rows = list(csv.DictReader(io.StringIO(raw)))
    need = {'commercial_name_en', 'commercial_name_ar', 'scientific_name', 'manufacturer', 'drug_class', 'route', 'price_egp'}
    if len(rows) < 20000 or not need <= set(rows[0]):
        raise ValueError(f'main list looks wrong ({len(rows)} rows)')
    open(os.path.join(HERE, 'egyptian-drugs.csv'), 'w', encoding='utf-8', newline='').write(raw)
    print('main list:', len(rows), 'rows')
except Exception as e:
    ok = False; print('main list NOT updated:', e)

try:
    data = get(EDA)
    d = json.loads(data)
    if len(d['cols']['t']) < 50000:
        raise ValueError('EDA register looks wrong')
    with tempfile.TemporaryDirectory() as t:
        open(os.path.join(t, 'index.json'), 'wb').write(data)
        subprocess.run([sys.executable, os.path.join(HERE, 'eda_import.py'), t], check=True)
    print('EDA register exported', d.get('exported'))
except Exception as e:
    ok = False; print('EDA register NOT updated:', e)
sys.exit(0 if ok else 1)
