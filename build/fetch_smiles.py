#!/usr/bin/env python3
"""Fetch the structure (SMILES) of each active ingredient from PubChem into smiles.tsv.
Run once (and again only for new ingredients): python3 fetch_smiles.py
Already-fetched names are kept; delete a line to refetch it."""
import json, os, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'smiles.tsv')
# no single small-molecule structure (proteins, mixtures, extracts, ions)
SKIP = {'INSULIN', 'HEPARIN', 'ENOXAPARIN', 'ERYTHROPOIETIN', 'IVY LEAF', 'BROMELAIN', 'ALPHA AMYLASE', 'IRON', 'ZINC',
        'CALCIUM', 'MAGNESIUM', 'POTASSIUM CHLORIDE', 'ALUMINIUM HYDROXIDE', 'SEMAGLUTIDE', 'LIRAGLUTIDE', 'DULAGLUTIDE',
        'TIRZEPATIDE', 'CALCITONIN', 'OXYTOCIN', 'POVIDONE- IODINE', 'ACTIVATED CHARCOAL', 'CHONDROITIN', 'SUCRALFATE',
        }
# better search names for PubChem
NAME = {'PARACETAMOL': 'acetaminophen', 'ACETYLSALICYLIC ACID': 'aspirin', 'DIPYRONE': 'metamizole', 'VALPROATE': 'valproic acid',
        'HYOSCINE BUTYLBROMIDE': 'butylscopolamine', 'VITAMIN D3': 'cholecalciferol', 'VITAMIN B12': 'cyanocobalamin', 'VITAMIN A': 'retinol',
        'CYCLOSPORIN': 'cyclosporine', 'SIMETHICONE': 'simethicone', 'ISOSORBIDE': 'isosorbide mononitrate', 'SULPHAMETHOXAZOLE': 'sulfamethoxazole',
        'MESALAZINE': 'mesalamine', 'TIEMONIUM': 'tiemonium', 'SULPIRIDE': 'sulpiride', 'CARBIDOPA': 'carbidopa', 'LATANOPROST': 'latanoprost',
        'GLIBENCLAMIDE': 'glyburide', 'CHLORPHENIRAMINE': 'chlorpheniramine', 'IMIPENEM': 'imipenem', 'METHOTREXATE': 'methotrexate'}

done = {}
if os.path.exists(OUT):
    for line in open(OUT, encoding='utf-8'):
        k, _, s = line.rstrip('\n').partition('\t')
        done[k] = s
keys = [l.split('|')[0].strip() for l in open(os.path.join(HERE, 'monographs.txt'), encoding='utf-8')
        if l.strip() and not l.startswith('#')]

def get(name):
    url = ('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' + urllib.parse.quote(name)
           + '/property/SMILES,IsomericSMILES,CanonicalSMILES/JSON')
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            p = json.load(r)['PropertyTable']['Properties'][0]
        return p.get('SMILES') or p.get('IsomericSMILES') or p.get('CanonicalSMILES') or ''
    except Exception:
        return ''

with open(OUT, 'a', encoding='utf-8') as f:
    for k in keys:
        if k in done or k in SKIP:
            continue
        s = get(NAME.get(k, k.lower()))
        f.write(f'{k}\t{s}\n'); f.flush()
        print(('ok   ' if s else 'MISS ') + k)
        time.sleep(0.25)  # PubChem asks for at most 5 requests/second
