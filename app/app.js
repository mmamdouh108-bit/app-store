{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('egd_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('egd_' + k, JSON.stringify(v)); } catch {} }
};
const SEV = {contra: 'ممنوع', major: 'خطير', moderate: 'متوسط', minor: 'بسيط'};
const SEVR = {contra: 0, major: 1, moderate: 2, minor: 3};
const LOCAL = new Set(['TOPICAL', 'EYE', 'EAR', 'VAGINAL', 'MOUTH', 'SOAP', 'SPRAY']);
const ROUTE = {'ORAL.SOLID': 'أقراص / كبسول', 'ORAL.LIQUID': 'شراب', INJECTION: 'حقن', TOPICAL: 'كريم / موضعي', EYE: 'للعين', EAR: 'للأذن', VAGINAL: 'مهبلي', MOUTH: 'للفم', RECTAL: 'لبوس', SPRAY: 'بخاخ', EFF: 'فوار', SOAP: 'غسول'};
// human names for interaction groups
const G = {nsaid:'NSAIDs (anti-inflammatory painkillers)',anticoag:'Anticoagulants',antiplatelet:'Antiplatelets',acei:'ACE inhibitors',arb:'ARBs (sartans)',diuretic:'Diuretics',corticosteroid:'Systemic corticosteroids',methotrexate:'Methotrexate',lithium:'Lithium',ssri:'SSRIs',snri:'SNRIs',kspare:'Potassium-sparing diuretics',calcineurin:'Tacrolimus / cyclosporin',quinolone:'Fluoroquinolones',warfarin_pot:'Drugs that increase warfarin effect',macrolide:'Macrolides',inducer:'Strong enzyme inducers',levothyroxine:'Levothyroxine',tetracycline:'Tetracyclines',doac:'DOACs (rivaroxaban, apixaban, dabigatran)',cyp3a4i:'Strong CYP3A4 inhibitors',cyp3a4i_mod:'Moderate CYP3A4 inhibitors',cyp3a4s:'CYP3A4-metabolised drugs',pgp_i:'P-gp inhibitors',ccb_nondhp:'Verapamil / diltiazem',serotonergic:'Serotonergic drugs',serotonergic_weak:'Weakly serotonergic drugs',maoi_weak:'Linezolid (MAO inhibition)',seizure:'Drugs lowering seizure threshold',cyp2d6i:'CYP2D6 inhibitors',cyp2d6s:'CYP2D6-metabolised drugs',qt:'QT-prolonging drugs',hypok:'Potassium-lowering drugs',cnsdep:'CNS depressants / sedatives',opioid:'Opioids',benzodiazepine:'Benzodiazepines',gabapentinoid:'Pregabalin / gabapentin',z_drug:'Z-hypnotics',arni:'Sacubitril/valsartan',potassium:'Potassium supplements',hyperk:'Drugs raising potassium',statin:'Statins',statin_3a4:'Simvastatin / atorvastatin',statin_rhabdo:'Drugs raising myopathy risk with statins',fibrate:'Fibrates',estrogen:'Estrogens / combined pills',progestin:'Progestins',pde5:'PDE5 inhibitors (sildenafil, tadalafil…)',ergot:'Ergot alkaloids',cation:'Antacids, iron, calcium, zinc, magnesium',ppi:'Proton pump inhibitors',bisphosphonate:'Bisphosphonates',acid_suppress:'Acid suppressants',hypoglycemic:'Insulin / sulfonylureas',sulfonylurea:'Sulfonylureas',beta:'Beta blockers',azole:'Azole antifungals',sulfonamide:'Co-trimoxazole',antidiabetic:'Antidiabetics',nitrate:'Nitrates',alpha_block:'Alpha blockers',digoxin:'Digoxin',brady:'Heart-rate lowering drugs',beta2:'Beta-2 agonists',antifolate:'Antifolates',penicillin:'Penicillins',hepatotox:'Hepatotoxic drugs',valproate:'Valproate',lamotrigine:'Lamotrigine',carbapenem:'Carbapenems',theophylline:'Theophylline',cyp1a2i:'CYP1A2 inhibitors',cyp1a2s:'CYP1A2-metabolised drugs',antipsychotic:'Antipsychotics',d2:'Metoclopramide (central D2 blocker)',anticholinergic:'Anticholinergics',cholinesterase_i:'Cholinesterase inhibitors',loop:'Loop diuretics',aminoglycoside:'Aminoglycosides',nephrotox:'Nephrotoxic drugs',ototox:'Ototoxic drugs',calcium_ppt:'Ceftriaxone',disulfiram_like:'Nitroimidazoles',retinoid:'Isotretinoin',vitamin_a:'Vitamin A',sympathomimetic:'Decongestants / sympathomimetics',stimulant:'CNS stimulants',xo_inhib:'Allopurinol',xo_substrate:'Azathioprine',agranulo:'Drugs causing agranulocytosis',tca:'Tricyclic antidepressants',nitrate_potent:'Acetylcysteine',hyponat:'Drugs causing hyponatraemia',thiazide:'Thiazides',glp1:'GLP-1 agonists',sglt2:'SGLT2 inhibitors',fluid_retention:'Pioglitazone',kspare_mild:'Drospirenone',thrombo:'Prothrombotic drugs'};

let ST = null, D = null, C = null, hay = null, skel = null, scimap = null, bySci = null, byCls = null, keyIdx = null, meta = null;
const tagCache = new Map(), catCache = new Map();
let OTC = new Set(), CATX = [], CIX = null, FDX = null, CHG = new Map(), CHGL = [];
const CAT_RX = new Set(['علاج الأورام', 'تطعيم', 'أدوية نفسية', 'كورتيزون', 'محاليل طبية']);
let favs = store.get('fav', []);
document.documentElement.style.setProperty('--fs', store.get('fs', 1));
const num = n => Number(n).toLocaleString('en-US', {maximumFractionDigits: 2});
const egp = p => p == null ? '—' : `${num(p)} EGP`;
const byPrice = (a, b) => (D.rows[a][6] ?? 1e9) - (D.rows[b][6] ?? 1e9);
const PL = {s: ['آمن غالباً', 's'], c: ['بحذر', 'c'], x: ['تجنّبه', 'x'], '-': ['لا ينطبق', '']};
const FOOD = {b: 'قبل الأكل', a: 'بعد/مع الأكل', n: 'أي وقت', '-': 'مش بالفم'};
const toast = async (btn, text) => { try { await navigator.clipboard.writeText(text); const o = btn.textContent; btn.textContent = t('اتنسخ ✓'); setTimeout(() => btn.textContent = o, 1500); } catch { btn.textContent = 'مقدرتش أنسخ'; } };

// ---------- loading ----------
async function fetchJSON(url, onProg) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' ' + res.status);
  if (!res.body || !onProg) return res.json();
  const reader = res.body.getReader(); const chunks = []; let got = 0;
  for (;;) { const {done, value} = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProg(got); }
  const buf = new Uint8Array(got); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}
const norm = s => (s || '').toLowerCase()
  .replace(/[أإآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[\u064B-\u0652\u0640]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Arabic "skeleton": drop long vowels so أوجمنتين and أوجمينتين match
const sk = s => norm(s).replace(/[اويه]/g, '').replace(/خ/g, 'ك');   // خ/ك: TAKHZYRO is written both ways

async function load() {
  try {
    const [d, c] = await Promise.all([
      fetchJSON('data/drugs.json', n => { $('loadText').textContent = `بيجهز الأدوية لأول مرة… ${(n / 1048576).toFixed(1)} MB`; $('progBar').style.width = Math.min(100, n / 28500) + '%'; }),
      fetchJSON('data/clinical.json'),
      fetchJSON('data/i18n.json').then(x => I18N.add(x)).catch(() => {}),
      fetchJSON('data/supplies.json').then(x => window.SUP?.load(x)).catch(() => {}),
      fetchJSON('data/changes.json').then(x => { CHGL = x.slice().reverse(); CHG = new Map(x.map(c => [c[0], c])); }).catch(() => {})
    ]);
    I18N.refresh();
    D = d; C = c; meta = d.meta; scimap = c.scimap;
    OTC = new Set(C.otc || []); CATX = (C.cat || []).map(x => new RegExp('\\b(?:' + x[0] + ')'));
    FDX = new Map(); for (const [t, tag, txt] of C.fd || []) (FDX.get(t) || FDX.set(t, []).get(t)).push(txt);
    hay = D.rows.map(r => norm(r[0]) + ' | ' + norm(r[1]) + ' | ' + norm(D.sci[r[2]]));
    skel = D.rows.map(r => sk(r[1]));
    bySci = new Map(); byCls = new Map();
    D.rows.forEach((r, i) => {
      (bySci.get(r[2]) || bySci.set(r[2], []).get(r[2])).push(i);
      if (D.cls[r[3]]) (byCls.get(r[3]) || byCls.set(r[3], []).get(r[3])).push(i);
    });
    keyIdx = new Map();
    for (const [s, keys] of Object.entries(scimap)) for (const k of keys) (keyIdx.get(k) || keyIdx.set(k, []).get(k)).push(+s);
    $('loading').classList.add('hide');
    $('sub').textContent = 'اكتب اسم الدواء بالعربي أو الإنجليزي';
    const cov = D.rows.reduce((n, r) => n + (scimap[r[2]] ? 1 : 0), 0);
    $('stats').innerHTML = `<span><b>${num(meta.count)}</b> دواء</span><span><b>${num(Object.keys(C.mono).length)}</b> مادة فعالة</span><span><b>${Math.round(cov / meta.count * 100)}%</b> بمعلومات كاملة</span><span>شغال من غير نت</span>`;
    $('symChips').innerHTML = C.sym.map((s, n) => `<button class="chip${n >= 18 ? ' hide' : ''}" data-sym="${n}">${esc(s[0].split('|')[0])}</button>`).join('') + `<button class="chip" id="symMore" style="font-weight:600">كل الأعراض (${num(C.sym.length)}) ▾</button>`;
    doSearch(); renderCheck(); renderAbout(); renderCalc(); renderSettings();
    const runV = store.get('runV');
    if (runV && runV !== meta.v) announce('تم تحديث البرنامج للنسخة الجديدة.', 'El-Rayes has been updated to the new version.', 'El-Rayés a été mis à jour.');
    store.set('runV', meta.v);
    checkUpdate(false);
  } catch (e) {
    $('loadText').textContent = 'محتاج إنترنت أول مرة بس عشان الأدوية تتحفظ على الموبايل. اتأكد من النت وافتح التطبيق تاني.';
  }
}

// ---------- search ----------
function search(q, limit = 60, filter) {
  const n = norm(q); if (!n) return [];
  const words = n.split(' ');
  const ar = /[\u0600-\u06FF]/.test(n), sw = ar ? sk(q).split(' ').filter(Boolean) : [];
  // also try without a leading «ال» (people write «الديورازيم» for Aldurazyme)
  const sw2 = ar ? sk(norm(q).replace(/(^| )ال(?=\S{3,})/g, '$1')).split(' ').filter(Boolean) : [];
  const a = [], b = [];
  for (let i = 0; i < hay.length; i++) {
    if (filter && !filter(i)) continue;
    const h = hay[i];
    if (!words.every(w => h.includes(w)) && !(sw.length && sw.every(w => skel[i].includes(w))) && !(sw2.length && sw2.every(w => skel[i].includes(w)))) continue;
    (h.startsWith(n) || h.includes('| ' + n) || (sw.length && skel[i].startsWith(sw[0])) ? a : b).push(i);
    if (a.length >= limit) break;
  }
  return a.concat(b).slice(0, limit);
}
function itemHTML(i, extra = '') {
  const r = D.rows[i], st = rxStatus(i);
  return `<li><button class="item" data-i="${i}"><span class="nm en blk">${esc(r[0])}</span><span class="pill en">${egp(r[6])}</span><span class="ar"><span class="arn">${esc(r[1])}</span>${st ? `<span class="tg ${st}">${st === 'rx' ? 'بروشتة' : 'من غير روشتة'}</span>` : ''}${extra}</span><span class="ing en blk">${esc(D.sci[r[2]])}</span></button></li>`;
}
// product category (for products without a monograph): skin care, sunscreen, baby milk…
function catOf(i) {
  if (catCache.has(i)) return catCache.get(i);
  const r = D.rows[i], s = (D.cls[r[3]] + ' | ' + r[0]).toUpperCase();
  const n = CATX.findIndex(x => x.test(s)); catCache.set(i, n); return n;
}
function rxStatus(i) {
  const r = D.rows[i], {keys} = tagsOf(i);
  if (D.route[r[5]] === 'INJECTION') return 'rx';
  if (keys.length) return keys.every(k => OTC.has(k)) ? 'otc' : 'rx';
  const c = catOf(i); if (c < 0) return '';
  return CAT_RX.has(C.cat[c][1]) ? 'rx' : 'otc';
}
// contraindications, food and renal/hepatic notes for a list of ingredient keys
function ciOf(keys) { const out = []; for (const k of keys) for (const t of [k, ...C.mono[k].g]) { const x = C.ci[t]; if (x && !out.includes(x)) out.push(x); } return out; }
function foodOf(keys) { const out = []; for (const k of keys) for (const t of [k, ...C.mono[k].g]) for (const x of FDX.get(t) || []) if (!out.includes(x)) out.push(x); return out; }
const rnOf = (keys, w) => keys.map(k => [k, C.rn[k]?.[w]]).filter(([, v]) => v && v !== '-');
function symMatch(q) {
  const n = norm(q); if (n.length < 3) return null;
  return C.sym.find(([names]) => names.split('|').some(a => { const x = norm(a); return x === n || (n.length >= 4 && (x.includes(n) || n.includes(x))); }));
}
function symHTML(s) {
  const keys = s[1].filter(k => keyIdx.has(k));
  return `<div class="card"><h3 style="font-size:17px">أدوية لـ «${esc(s[0].split('|')[0])}»</h3><p class="muted" style="margin:2px 0 10px">دوس على المادة الفعالة تشوف أسماءها التجارية وأسعارها.</p><div class="chips">${keys.map(k => `<button class="chip en" data-key="${esc(k)}">${esc(label(k))}</button>`).join('')}</div></div>`;
}
function productsOfKey(k) {
  const out = []; for (const s of keyIdx.get(k) || []) for (const j of bySci.get(s) || []) out.push(j);
  return out.sort((a, b) => (scimap[D.rows[a][2]].length - scimap[D.rows[b][2]].length) || byPrice(a, b));
}
let keyView = null;
function doSearch() {
  if (!D) return;
  const q = $('q').value; $('qx').classList.toggle('hide', !q);
  store.set('q', q);
  const has = !!q.trim() || keyView;
  $('start').classList.toggle('hide', !!has);
  if (keyView) {
    const list = productsOfKey(keyView);
    $('results').innerHTML = `<li class="card" style="margin:0"><b class="en">${esc(label(keyView))}</b> <span class="muted">${num(list.length)} منتج، المفرد الأول ومن الأرخص</span></li>` + list.slice(0, 80).map(i => itemHTML(i)).join('');
    return;
  }
  if (!has) { renderRecent(); renderFavs(); renderNew(); $('results').innerHTML = ''; return; }
  const sm = symMatch(q), res = search(q);
  const sup = window.SUP ? SUP.searchHTML(q) : '';
  $('results').innerHTML = (sm ? `<li>${symHTML(sm)}</li>` : '') + sup + (res.length ? res.map(i => itemHTML(i)).join('')
    : sm || sup ? '' : `<li class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5"/></svg>مفيش دواء بالاسم ده.<br>جرّب جزء من الاسم، أو المادة الفعالة، أو العَرَض زي «كحة» أو «حموضة».</li>`);
}
function renderFavs() {
  const idx = favs.map(n => D.rows.findIndex(r => r[0] === n)).filter(i => i >= 0);
  $('favWrap').classList.toggle('hide', !idx.length);
  $('favs').innerHTML = idx.map(i => itemHTML(i)).join('');
  $('favCount').textContent = idx.length ? `${num(idx.length)} دواء محفوظ` : 'دوس ⭐ في صفحة أي دواء';
}
function renderNew() {
  const log = store.get('log', []), cur = log.find(x => x.v === meta.v);
  $('newCard').innerHTML = cur && store.get('seenV') !== meta.v ? `<div class="whatsnew"><h3>✨ الجديد في التحديث ده</h3><p>${esc(cur.notes)}</p><button id="seenNew">تمام</button></div>` : '';
}
function renderRecent() {
  const rec = store.get('recent', []);
  $('recentWrap').classList.toggle('hide', !rec.length);
  $('recent').innerHTML = rec.slice(0, 8).map(n => `<button class="chip en" data-recent="${esc(n)}">${esc(n.split(' ').slice(0, 2).join(' '))}</button>`).join('');
}

// ---------- clinical helpers ----------
function tagsOf(i) {
  if (tagCache.has(i)) return tagCache.get(i);
  const keys = scimap[D.rows[i][2]] || [];
  const t = new Set(keys);
  for (const k of keys) for (const g of C.mono[k].g) t.add(g);
  const v = {keys, t}; tagCache.set(i, v); return v;
}
const label = s => s === s.toLowerCase() ? (G[s] || s) : s.charAt(0) + s.slice(1).toLowerCase();
const examples = g => Object.entries(C.mono).filter(([, m]) => m.g.includes(g)).map(([k]) => label(k)).slice(0, 6).join(', ');
function pairHits(i, j) {
  const A = tagsOf(i), B = tagsOf(j), out = [];
  for (const [a, b, sev, txt] of C.rules) if ((A.t.has(a) && B.t.has(b)) || (A.t.has(b) && B.t.has(a))) out.push({sev, txt});
  const dup = A.keys.filter(k => B.keys.includes(k));
  if (dup.length) out.push({sev: 'major', txt: `Same active ingredient in both (${dup.map(label).join(', ')}): risk of double dose. Don't take them together.`});
  const seen = new Map();
  for (const h of out) if (!seen.has(h.txt) || SEVR[h.sev] < SEVR[seen.get(h.txt).sev]) seen.set(h.txt, h);
  return [...seen.values()].sort((x, y) => SEVR[x.sev] - SEVR[y.sev]);
}
const ixHTML = (h, who) => `<div class="ix ${h.sev}"><span class="sev ${h.sev}">${SEV[h.sev]}</span>${who ? `<div class="w en blk">${esc(who)}</div>` : ''}<p class="en blk">${esc(h.txt)}</p>${h.eg ? `<p class="eg en blk">e.g. ${esc(h.eg)}</p>` : ''}</div>`;
// worst pregnancy / breastfeeding rating across ingredients
const RANK = {x: 3, c: 2, s: 1, '-': 0};
function safety(keys, w) {
  let best = null;
  for (const k of keys) { const e = C.ex[k]; if (!e) continue; const v = e[w]; if (!best || RANK[v[0]] > RANK[best[0]] || (RANK[v[0]] === RANK[best[0]] && v[1] && !best[1])) best = v; }
  return best;
}
function adviceText(i) {
  const r = D.rows[i], {keys} = tagsOf(i);
  const food = [...new Set(keys.map(k => C.ex[k]?.f).filter(f => f && f !== '-'))];
  const tips = keys.map(k => C.ex[k]?.a).filter(Boolean);
  return [I18N.lang === 'ar' ? (r[1] || r[0]) : r[0], food.length ? `• يتاخد: ${food.map(f => FOOD[f]).join(' / ')}` : '', ...tips.map(t => '• ' + t), ...foodOf(keys).map(t => '• ' + t)].filter(Boolean).map(t).join('\n');
}
const pedKey = keys => keys.find(k => C.peds[k]);
function safetyHTML(keys, local) {
  const ci = ciOf(keys), rn = rnOf(keys, 0), hp = rnOf(keys, 1), fd = foodOf(keys), many = keys.length > 1;
  if (!ci.length && !rn.length && !hp.length && !fd.length) return '';
  const kl = (list) => many ? `<div class="kl">${list.map(([k, v]) => `<div><span class="k en">${esc(label(k))}</span><span class="en blk">${esc(v)}</span></div>`).join('')}</div>` : `<p class="en blk">${esc(list[0][1])}</p>`;
  return `<div class="card safety"><h3 style="font-size:18px">قبل ما تصرفه</h3>`
    + (ci.length ? `<div class="sec"><h4><i class="i5">⛔</i>موانع الاستعمال</h4><ul class="en blk">${ci.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${local ? '<p class="muted" style="margin-top:4px">دي موانع الشكل اللي بالبُق أو الحقن، والموضعي أخف بكتير.</p>' : ''}</div>` : '')
    + (rn.length ? `<div class="sec"><h4><i class="i6">🫘</i>لو عنده ضعف كلى</h4>${kl(rn)}<button class="btn ghost" data-go="calc" data-ct="kid" style="height:40px;margin-top:8px">احسب الـ CrCl</button></div>` : '')
    + (hp.length ? `<div class="sec"><h4><i class="i7">◐</i>لو عنده ضعف كبد</h4>${kl(hp)}</div>` : '')
    + (fd.length ? `<div class="sec"><h4><i class="i2">🍽</i>الأكل والشرب</h4>${fd.map(x => `<p class="ar-p">• ${esc(x)}</p>`).join('')}</div>` : '')
    + '</div>';
}

// chemical structures load on first use (separate file)
let stLoading = null;
function loadST() {
  if (ST || stLoading) return stLoading;
  stLoading = fetch('data/structures.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { ST = j; if (cur != null && curTab === 'info') renderTab(); });
  return stLoading;
}
function structHTML(k) {
  if (!ST) return '<p class="muted">بيحمّل التركيب…</p>';
  const s = ST[k];
  if (!s) return '<p class="muted">مفيش تركيب كيميائي واحد للمادة دي (بروتين أو خليط أو معدن).</p>';
  // svg is generated by our own build script from PubChem data (trusted, not user input)
  return `<div class="mol">${s.svg}</div><div class="molf"><span>Formula <b>${esc(s.f).replace(/(\d+)/g, '<sub>$1</sub>')}</b></span><span>MW <b>${num(s.mw)}</b> g/mol</span></div>`;
}

// ---------- detail ----------
let cur = null, curTab = 'info', sameN = 30;
function openDetail(i, tab = 'info') {
  cur = i; curTab = tab; sameN = 30;
  const r = D.rows[i], route = D.route[r[5]];
  $('dName').textContent = r[0];
  $('dAr').textContent = r[1];
  $('dPrice').textContent = egp(r[6]);
  const was = CHG.get(r[0]); $('dWas').textContent = was ? `كان ${egp(was[1])}` : '';
  $('dPriceNote').textContent = meta.main != null && i >= meta.main ? (r[6] == null ? 'مفيش سعر مصري متاح' : 'السعر الرسمي من هيئة الدواء') : 'سعر يونيو 2026';
  const st = rxStatus(i);
  $('dMeta').innerHTML = [st === 'rx' ? '℞ بروشتة' : st === 'otc' ? '✓ من غير روشتة' : '', ROUTE[route] || '', D.mfr[r[4]] ? `<span class="en">${esc(D.mfr[r[4]].split('>').pop().trim())}</span>` : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('favBtn').setAttribute('aria-pressed', favs.includes(r[0]));
  $('dIng').textContent = D.sci[r[2]] || '';
  $('home').classList.add('hide'); $('detail').classList.remove('hide');
  scrollTo(0, 0); renderTab();
  const recent = store.get('recent', []).filter(x => x !== r[0]); recent.unshift(r[0]); store.set('recent', recent.slice(0, 12));
}
function closeDetail() { $('detail').classList.add('hide'); $('home').classList.remove('hide'); cur = null; doSearch(); }
function badge(title, v) {
  if (!v) return `<div class="bd"><span>${title}</span><b>—</b></div>`;
  const [t, c] = PL[v[0]] || PL['-'];
  return `<div class="bd ${c}"><span>${title}</span><b>${t}</b>${v[1] ? `<small>${esc(v[1])}</small>` : ''}</div>`;
}
function renderTab() {
  for (const b of $('dTabs').children) b.setAttribute('aria-selected', b.dataset.t === curTab);
  const i = cur, r = D.rows[i], body = $('dBody'), {keys} = tagsOf(i);
  const local = LOCAL.has(D.route[r[5]]);
  if (curTab === 'info') {
    if (!ST) loadST();
    if (!keys.length) {
      const c = catOf(i), cat = c >= 0 ? C.cat[c] : null;
      body.innerHTML = cat ? `<div class="card catc"><span class="cls">نوع المنتج</span><h3 style="margin-top:8px">${esc(cat[1])}</h3><p class="ar-p" style="margin:8px 0 0">${esc(cat[2])}</p>
        <div class="sec"><h4><i class="i2">✓</i>نصايح للمريض</h4><ul>${cat[3].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
        <div class="row2"><button class="btn ghost" id="cpCat">انسخ النصايح</button></div></div>
        <div class="note">دي معلومات عامة عن نوع المنتج، لأن المكونات بالتفصيل مش متسجلة. ${D.sci[r[2]] ? 'المكونات: <span class="en">' + esc(D.sci[r[2]]) + '</span>' : ''}</div>`
        : `<div class="note">مفيش معلومات علمية عن المنتج ده لسه. تقدر تشوف المثيل والبديل.</div>`;
      $('cpCat')?.addEventListener('click', e => toast(e.target, [I18N.lang === 'ar' ? (r[1] || r[0]) : r[0], ...cat[3].map(t => '• ' + t)].map(t).join('\n')));
      return;
    }
    const food = [...new Set(keys.map(k => C.ex[k]?.f).filter(f => f && f !== '-'))];
    const tips = keys.map(k => C.ex[k]?.a).filter(Boolean);
    const pk = pedKey(keys);
    body.innerHTML = `<div class="badges">${badge('الحمل', safety(keys, 'p'))}${badge('الرضاعة', safety(keys, 'l'))}<div class="bd"><span>يتاخد</span><b>${food.length ? food.map(f => FOOD[f]).join(' / ') : (local ? 'موضعي' : '—')}</b></div></div>`
      + (tips.length ? `<div class="advice"><h4>قول للمريض</h4>${tips.map(t => `<p>• ${esc(t)}</p>`).join('')}<div class="row2"><button class="btn ghost" id="cpAdv">انسخ النصايح</button>${pk ? '<button class="btn" id="toPed">احسب جرعة طفل</button>' : ''}</div></div>` : '')
      + safetyHTML(keys, local)
      + keys.map(k => {
      const m = C.mono[k];
      return `<div class="card"><h3 class="en blk">${esc(label(k))}</h3><div style="text-align:left"><span class="cls en">${esc(m.c)}</span></div>
      <div class="sec"><h4><i class="i1">⚙</i>بيشتغل إزاي</h4><p class="en blk">${esc(m.m)}</p></div>
      <div class="sec"><h4><i class="i2">✓</i>بيستخدم في</h4><ul class="en blk">${m.u.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>
      <div class="sec"><h4><i class="i3">+</i>استخدامات تانية (Off-label)</h4>${m.o.length ? `<ul class="en blk">${m.o.map(u => `<li>${esc(u)}</li>`).join('')}</ul>` : '<p class="muted">مفيش استخدامات تانية مشهورة.</p>'}</div>
      <div class="sec"><h4><i class="i4">⬡</i>التركيب الكيميائي (Structure)</h4>${structHTML(k)}</div></div>`;
    }).join('');
    $('cpAdv')?.addEventListener('click', e => toast(e.target, adviceText(i)));
    $('toPed')?.addEventListener('click', () => { pedSel = i; calcTab = 'ped'; closeDetail(); show('calc'); });
  } else if (curTab === 'same') {
    const all = D.sci[r[2]] ? (bySci.get(r[2]) || []).filter(j => j !== i) : [];
    const sameForm = all.filter(j => D.rows[j][5] === r[5]).sort(byPrice), other = all.filter(j => D.rows[j][5] !== r[5]).sort(byPrice);
    const list = sameForm.concat(other);
    if (!list.length) { body.innerHTML = '<div class="empty">مفيش أدوية تانية بنفس المادة الفعالة.</div>'; return; }
    const p0 = r[6], cs = cheapestSame(i);
    const diff = j => { const p = D.rows[j][6]; if (D.rows[j][5] !== r[5]) return ` · <span class="diff">${esc(ROUTE[D.route[D.rows[j][5]]] || '')}</span>`; if (p == null || p0 == null || p === p0) return ''; const d = p - p0; return ` · <span class="diff ${d < 0 ? 'lo' : 'hi'}">${d < 0 ? 'أرخص' : 'أغلى'} <span class="en">${num(Math.abs(d))} EGP</span></span>`; };
    body.innerHTML = (cs ? `<div class="best">أرخص مثيل بنفس التركيز: <b class="en">${esc(D.rows[cs.j][0])}</b> (<span class="en">${egp(D.rows[cs.j][6])}</span>)${cs.per ? `، ونفس الكمية (${cs.per}) هتكلف <b class="en">${egp(cs.cost)}</b>` : ''}، يعني توفير <b class="en">${egp(Math.round((p0 - cs.cost) * 100) / 100)}</b></div>` : '')
      + `<p class="muted" style="margin:0 0 10px">${num(list.length)} دواء بنفس المادة الفعالة، نفس الشكل الأول ومن الأرخص للأغلى. خد بالك إن التركيز وعدد الأقراص ممكن يختلفوا.</p>`
      + `<ul class="list">${list.slice(0, sameN).map(j => itemHTML(j, diff(j))).join('')}</ul>`
      + (list.length > sameN ? `<button class="btn ghost full" data-more style="margin-top:10px">اعرض كمان (${num(list.length - sameN)})</button>` : '');
  } else if (curTab === 'alt') {
    let pool = [];
    if (D.cls[r[3]]) pool = (byCls.get(r[3]) || []).filter(j => D.rows[j][2] !== r[2]);
    if (!pool.length && keys.length) {
      const cl = new Set(keys.map(k => C.mono[k].c)), sc = new Set();
      for (const [k, m] of Object.entries(C.mono)) if (cl.has(m.c) && !keys.includes(k)) (keyIdx.get(k) || []).forEach(s => sc.add(s));
      sc.forEach(s => (bySci.get(s) || []).forEach(j => pool.push(j)));
    }
    const groups = new Map(); for (const j of pool) (groups.get(D.rows[j][2]) || groups.set(D.rows[j][2], []).get(D.rows[j][2])).push(j);
    const g = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 40);
    body.innerHTML = g.length ? `<p class="muted" style="margin:0 0 10px">مواد فعالة تانية بتعالج نفس الحاجة. اسأل الدكتور قبل ما تغيّر.</p>` +
      g.map(([s, js], n) => { js.sort(byPrice); const lo = D.rows[js[0]][6];
        return `<details class="grp"${n ? '' : ' open'}><summary><span class="en">${esc(D.sci[s] || '—')}</span><span class="c en">${num(js.length)}${lo != null ? ` · ${num(lo)}+ EGP` : ''}</span></summary><div class="in"><ul class="list">${js.slice(0, 6).map(j => itemHTML(j)).join('')}</ul></div></details>`; }).join('')
      : '<div class="empty">مفيش بدائل متسجلة لنفس التصنيف.</div>';
  } else if (curTab === 'ix') {
    if (!keys.length) { body.innerHTML = '<div class="note">مفيش معلومات تفاعلات عن المادة دي لسه.</div>'; return; }
    const t = tagsOf(i).t, hits = [];
    for (const [a, b, sev, txt] of C.rules) { const ia = t.has(a), ib = t.has(b); if (ia || ib) { const o = ia ? b : a; hits.push({sev, txt, who: label(o), eg: o === o.toLowerCase() && examples(o) !== label(o) ? examples(o) : ''}); } }
    hits.sort((x, y) => SEVR[x.sev] - SEVR[y.sev]);
    const cnt = s => hits.filter(h => h.sev === s).length;
    body.innerHTML = `<button class="btn full" id="toCheck" style="margin-bottom:12px">ضيفه للروشتة</button>`
      + (local ? '<div class="note">ده مستحضر موضعي، فاحتمال التفاعلات معاه أقل بكتير من الأقراص والحقن.</div>' : '')
      + `<div class="sumrow">${['contra', 'major', 'moderate', 'minor'].map(s => `<div><b class="en" style="color:var(--${s})">${cnt(s)}</b><span>${SEV[s]}</span></div>`).join('')}</div>`
      + (hits.length ? hits.map(h => ixHTML(h, h.who)).join('') : '<div class="safe">مفيش تفاعلات مهمة متسجلة للدواء ده.</div>');
    $('toCheck').onclick = () => { addCheck(i); closeDetail(); show('check'); };
  }
}

// ---------- prescription ----------
let checkList = store.get('check', []);
function addCheck(i) { const n = D.rows[i][0]; if (!checkList.includes(n)) checkList.push(n); store.set('check', checkList); renderCheck(); }
// strength ("400 MG") and pack count ("30 TABS") from the product name, to compare like with like
function unitInfo(i) {
  const n = D.rows[i][0];
  const st = n.match(/(\d+(?:\.\d+)?)\s*(MG|MCG|GM|G|IU|%)(?![A-Z])/i);
  const ct = n.match(/(\d+)\s*(?:F\.?\s*C\.?\s*|S\.?\s*C\.?\s*|E\.?\s*C\.?\s*|CHEWABLE\s*|EFF\.?\s*|ORAL\s*|SUGAR\s*C\.?\s*|COATED\s*|HARD\s*|SOFT\s*|GELATIN\s*)*(TAB|CAP|SACHET|AMP|VIAL|SUPP|LOZ|PATCH)/i);
  return {st: st ? (+st[1]) + st[2].toUpperCase() : '', n: ct ? +ct[1] : null};
}
// cheapest product with the same ingredient, form and strength; price compared per unit when pack sizes are known
function cheapestSame(i) {
  const r = D.rows[i];
  if (!D.sci[r[2]] || r[6] == null) return null;
  const u = unitInfo(i);
  let best = null, bestCost = r[6];
  for (const j of bySci.get(r[2]) || []) {
    if (j === i || D.rows[j][5] !== r[5] || D.rows[j][6] == null) continue;
    const v = unitInfo(j);
    if (v.st !== u.st) continue;
    let cost;
    if (u.n && v.n) cost = D.rows[j][6] / v.n * u.n;      // same number of units as the original pack
    else if (!u.n && !v.n) cost = D.rows[j][6];
    else continue;
    if (cost < bestCost - 0.01) { bestCost = cost; best = j; }
  }
  return best == null ? null : {j: best, cost: Math.round(bestCost * 100) / 100, per: u.n && unitInfo(best).n ? u.n : null};
}
function renderCheck() {
  if (!D) return;
  $('tPreg').checked = store.get('preg', false); $('tLact').checked = store.get('lact', false);
  $('tKid').checked = store.get('kid', false); $('tLiv').checked = store.get('liv', false);
  const preg = $('tPreg').checked, lact = $('tLact').checked, kid = $('tKid').checked, liv = $('tLiv').checked;
  const idx = checkList.map(n => D.rows.findIndex(r => r[0] === n)).filter(i => i >= 0);
  let total = 0, cheapTotal = 0;
  $('rx').innerHTML = idx.map(i => {
    const r = D.rows[i], c = cheapestSame(i), {keys} = tagsOf(i);
    total += r[6] || 0; cheapTotal += c ? c.cost : (r[6] || 0);
    const warn = [];
    if (preg) { const v = safety(keys, 'p'); if (v && v[0] === 'x') warn.push(['contra', 'تجنّبه في الحمل' + (v[1] ? ': ' + v[1] : '')]); else if (v && v[0] === 'c') warn.push(['moderate', 'بحذر في الحمل' + (v[1] ? ': ' + v[1] : '')]); }
    if (lact) { const v = safety(keys, 'l'); if (v && v[0] === 'x') warn.push(['contra', 'تجنّبه في الرضاعة']); else if (v && v[0] === 'c') warn.push(['moderate', 'بحذر في الرضاعة' + (v[1] ? ': ' + v[1] : '')]); }
    if (kid) for (const [k, v] of rnOf(keys, 0).filter(([, v]) => !/^No change/i.test(v))) warn.push(['minor', '🫘 ' + (keys.length > 1 ? label(k) + ': ' : '') + v, 1]);
    if (liv) for (const [k, v] of rnOf(keys, 1).filter(([, v]) => !/^No change/i.test(v))) warn.push(['moderate', '◐ ' + (keys.length > 1 ? label(k) + ': ' : '') + v, 1]);
    return `<div class="rxi"><div class="top2"><span class="en">${esc(r[0])}</span><b class="en">${egp(r[6])}</b><button class="x2" data-rm="${esc(r[0])}" aria-label="شيل">×</button></div>`
      + warn.map(([s, t, en]) => `<div class="warnp${en ? ' en blk' : ''}" style="color:var(--${s})">${esc(t)}</div>`).join('')
      + (c ? `<div class="swap"><span>أرخص: <b class="en">${esc(D.rows[c.j][0])}</b> <span class="en">(${egp(D.rows[c.j][6])})</span>${c.per ? `<br><span class="muted">نفس الكمية (${c.per}) بـ <span class="en">${egp(c.cost)}</span></span>` : ''}</span><button data-swap="${i}|${c.j}">استبدل</button></div>` : '') + '</div>';
  }).join('');
  let html = '';
  if (idx.length) html += `<div class="total"><div><span>إجمالي الروشتة</span><b>${egp(total)}</b></div><div><span>بأرخص مثيل</span><b>${egp(cheapTotal)}</b></div></div>`;
  if (idx.length < 2) html += `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>${idx.length ? 'ضيف دواء كمان عشان نفحص التفاعلات.' : 'ابدأ بإنك تضيف أول دواء.'}</div>`;
  else {
    let n = 0, body = '';
    for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) {
      const h = pairHits(idx[x], idx[y]); n += h.length;
      if (h.length) body += `<div class="pair en blk">${esc(D.rows[idx[x]][0].split(' ')[0])}  +  ${esc(D.rows[idx[y]][0].split(' ')[0])}</div>` + h.map(k => ixHTML(k)).join('');
    }
    html += `<div class="label">التفاعلات</div>` + (n ? body : `<div class="safe">✓ مفيش تفاعلات معروفة بين الأدوية دي.<div class="muted" style="font-weight:400;margin-top:4px">ده مش ضمان 100%، راجع النشرة.</div></div>`);
    const fds = [...new Set(idx.flatMap(i => foodOf(tagsOf(i).keys)))];
    if (fds.length) html += `<div class="label">الأكل والشرب</div><div class="card" style="padding:12px 16px">${fds.map(x => `<p class="ar-p" style="margin:0 0 6px">• ${esc(x)}</p>`).join('')}</div>`;
    const no = idx.filter(i => !tagsOf(i).keys.length);
    if (no.length) html += `<div class="note" style="margin-top:12px">مفيش معلومات تفاعلات عن: <span class="en">${no.map(i => esc(D.rows[i][0].split(' ')[0])).join(', ')}</span></div>`;
  }
  if (idx.length) html += `<div class="row2"><button class="btn ghost" id="cpRx">انسخ النصايح للمريض</button><button class="btn ghost" id="clr">روشتة جديدة</button></div>`;
  $('cout').innerHTML = html;
  $('cpRx')?.addEventListener('click', e => toast(e.target, idx.map(adviceText).join('\n\n')));
}

// ---------- calculators ----------
let calcTab = store.get('calcTab', 'ped'), pedSel = null;
// mg of the dosed ingredient per 5 mL, from the product name (e.g. "250MG/5ML", "125/31", "40 MG/ML")
const AMOXCLAV = {156: 125, 156.25: 125, 228: 200, 228.5: 200, 312: 250, 312.5: 250, 457: 400, 642.9: 600, 643: 600};
function concFromName(name, combo) {
  let m = name.match(/(\d+(?:\.\d+)?)\s*(?:MG|MCG)?\s*\/\s*(\d+(?:\.\d+)?)\s*ML/i);
  if (m) { let mg = +m[1] * 5 / +m[2]; if (/MCG/i.test(m[0])) mg /= 1000; if (combo && AMOXCLAV[+m[1]] && +m[2] === 5) mg = AMOXCLAV[+m[1]]; return mg; }
  m = name.match(/(\d+(?:\.\d+)?)\s*MG\s*\/\s*ML/i); if (m) return +m[1] * 5;
  m = name.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*(?:MG)?\b/); if (m && combo) return +m[1];
  return null;
}
function pedInfo(i) {
  const keys = tagsOf(i).keys, k = pedKey(keys); if (!k) return null;
  let p = C.peds[k];
  const comboKey = p.combo && Object.keys(p.combo).find(c => keys.includes(c));
  if (comboKey) p = {...p, ...p.combo[comboKey]};
  const liquid = D.route[D.rows[i][5]] === 'ORAL.LIQUID';
  return {k, p, conc: liquid ? concFromName(D.rows[i][0], !!comboKey) : null, liquid};
}
const roundMl = v => v >= 2 ? Math.round(v * 2) / 2 : Math.round(v * 10) / 10;
function renderCalc() {
  if (!D) return;
  for (const b of $('cTabs').children) b.setAttribute('aria-selected', b.dataset.ct === calcTab);
  store.set('calcTab', calcTab);
  const body = $('calcBody');
  if (calcTab === 'icu') { ICU.render(body); return; }
  if (calcTab === 'ped') {
    if (pedSel == null) {
      body.innerHTML = `<div class="fld"><label for="pq">اختار الشراب أو الدواء</label><div class="sbox"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="pq" type="search" placeholder="مثلاً: Cetal، Augmentin، Brufen" autocomplete="off" style="box-shadow:none;border:1px solid var(--line)"></div></div><ul class="list" id="pres"></ul>
      <div class="label">أدوية الحاسبة</div><div class="chips">${Object.keys(C.peds).map(k => `<button class="chip en" data-pk="${esc(k)}">${esc(label(k))}</button>`).join('')}</div>`;
      $('pq').addEventListener('input', () => { const q = $('pq').value; $('pres').innerHTML = search(q, 15, i => !!pedKey(tagsOf(i).keys)).sort((a, b) => (D.route[D.rows[b][5]] === 'ORAL.LIQUID') - (D.route[D.rows[a][5]] === 'ORAL.LIQUID')).map(i => itemHTML(i)).join(''); });
      return;
    }
    const r = D.rows[pedSel], {k, p, conc} = pedInfo(pedSel);
    const presets = p.presets || [];
    const savedW = store.get('wt', '');
    body.innerHTML = `<div class="selp"><span class="en">${esc(r[0])}</span><button class="btn ghost" id="pchg" style="height:40px">غيّر</button></div>
      <div class="two"><div class="fld"><label for="pw">وزن الطفل (كيلو)</label><input id="pw" type="number" inputmode="decimal" min="1" max="150" step="0.1" value="${esc(savedW)}" placeholder="مثلاً 12"></div>
      ${p.t === 'ml' ? '' : `<div class="fld"><label for="pc">التركيز (mg في 5 mL)</label><select id="pc">${conc ? `<option value="${conc}">${num(conc)} mg/5 mL (من اسم الدواء)</option>` : ''}${presets.map(([l, v]) => `<option value="${v}"${!conc && 0 ? '' : ''}>${esc(l)}</option>`).join('')}<option value="other">تركيز تاني…</option></select></div>`}</div>
      <div class="fld hide" id="pcoWrap"><label for="pco">اكتب الـ mg في كل 5 mL من العلبة</label><input id="pco" type="number" inputmode="decimal" min="0.1" step="0.1"></div>
      ${p.t === 'age' || p.t === 'ml' ? `<div class="fld"><label for="pa">السن</label><select id="pa">${p.bands.map((b, n) => `<option value="${n}">${esc(b[0])}</option>`).join('')}</select></div>` : ''}
      <div id="pout"></div>`;
    const calc = () => {
      const w = parseFloat($('pw').value); store.set('wt', $('pw').value);
      let c = $('pc') ? $('pc').value : null;
      $('pcoWrap').classList.toggle('hide', c !== 'other');
      if (c === 'other') c = $('pco').value;
      c = parseFloat(c);
      const ml = mg => c > 0 ? roundMl(mg * 5 / c) : null;
      let out = '';
      if (p.t === 'w') {
        if (!(w > 0)) { $('pout').innerHTML = '<div class="note">اكتب وزن الطفل.</div>'; return; }
        let lo = p.min * w, hi = p.max * w, capped = false;
        if (p.maxSingle && hi > p.maxSingle) { hi = p.maxSingle; lo = Math.min(lo, hi); capped = true; }
        const dayMax = Math.min(p.maxDayKg ? p.maxDayKg * w : Infinity, p.maxDay || Infinity);
        const mlTxt = c > 0 ? (lo === hi ? `${num(ml(hi))} mL` : `${num(ml(lo))} – ${num(ml(hi))} mL`) : '';
        out = `<div class="res"><div class="big">${mlTxt || `${num(Math.round(lo))}–${num(Math.round(hi))} mg`}</div><p>${mlTxt ? `= <span class="en">${num(Math.round(lo))}${lo !== hi ? '–' + num(Math.round(hi)) : ''} mg</span> في المرة، ` : 'في المرة، '}${esc(p.every)}</p>${dayMax < Infinity ? `<p>أقصى جرعة في اليوم: <span class="en">${num(Math.round(dayMax))} mg${c > 0 ? ` (${num(ml(dayMax))} mL)` : ''}</span></p>` : ''}${capped ? '<p>⚠ الجرعة وصلت للحد الأقصى للكبار.</p>' : ''}</div>`;
      } else if (p.t === 'wt') {
        if (!(w > 0)) { $('pout').innerHTML = '<div class="note">اكتب وزن الطفل.</div>'; return; }
        const b = p.bands.find(b => w >= b[0] && w < b[1]);
        out = `<div class="res"><div class="big">${c > 0 ? num(ml(b[2])) + ' mL' : b[2] + ' mg'}</div><p>= <span class="en">${b[2]} mg</span>، ${esc(b[3])}</p></div>`;
      } else if (p.t === 'age') {
        const b = p.bands[+$('pa').value];
        const mg = b[1] ?? (w > 0 ? 0.05 * w : null);
        out = mg == null ? '<div class="note">اكتب الوزن للسن ده.</div>' : `<div class="res"><div class="big">${c > 0 ? num(ml(mg)) + ' mL' : num(mg) + ' mg'}</div><p>= <span class="en">${num(mg)} mg</span>، ${esc(b[2])}</p></div>`;
      } else if (p.t === 'ml') {
        const b = p.bands[+$('pa').value];
        out = `<div class="res"><div class="big" style="font-size:26px;text-align:start;direction:rtl">${esc(b[1])}</div></div>`;
      }
      if (p.age) out += `<div class="note">السن: ${esc(p.age)}</div>`;
      if (p.note) out += `<div class="note">${esc(p.note)}</div>`;
      $('pout').innerHTML = out;
    };
    for (const id of ['pw', 'pc', 'pco', 'pa']) $(id)?.addEventListener('input', calc);
    $('pchg').onclick = () => { pedSel = null; renderCalc(); };
    calc();
  } else if (calcTab === 'dm') {
    const t = store.get('gType', 'f'), v = store.get('gVal', ''), dx = store.get('gDx', true);
    body.innerHTML = `<div class="two"><div class="fld"><label for="gt">نوع القراءة</label><select id="gt">
      <option value="f">صايم</option><option value="p">بعد الأكل بساعتين</option><option value="r">عشوائي</option><option value="a">التراكمي HbA1c</option></select></div>
      <div class="fld"><label for="gv" id="gvl">القراءة (mg/dL)</label><input id="gv" type="number" inputmode="decimal" value="${esc(v)}" placeholder="مثلاً 180"></div></div>
      <div class="toggles" style="margin-top:0"><label><input type="checkbox" id="gdx"${dx ? ' checked' : ''}> مريض سكر معروف</label></div><div id="gout"></div>`;
    $('gt').value = t;
    const calc = () => {
      const type = $('gt').value, val = parseFloat($('gv').value), known = $('gdx').checked;
      store.set('gType', type); store.set('gVal', $('gv').value); store.set('gDx', known);
      $('gvl').textContent = type === 'a' ? 'القراءة (%)' : 'القراءة (mg/dL)';
      if (!(val > 0)) { $('gout').innerHTML = '<div class="note">اكتب القراءة.</div>'; return; }
      let cls, title, msg = '', extra = '';
      const a1c = type === 'a' ? val : null;
      if (type === 'a') {
        const eag = Math.round(28.7 * val - 46.7);
        if (val < 5.7) [cls, title] = ['ok', 'طبيعي'];
        else if (val < 6.5) [cls, title] = ['warn', 'مرحلة ما قبل السكر'];
        else if (known && val < 7) [cls, title] = ['ok', 'السكر متظبط (الهدف أقل من 7%)'];
        else if (val < 9) [cls, title] = ['warn', known ? 'أعلى من الهدف' : 'في مستوى السكري'];
        else [cls, title] = ['bad', 'عالي جداً'];
        msg = `يعني متوسط السكر حوالي <b class="en">${eag} mg/dL</b> آخر 3 شهور.` + (val >= 7 && known ? ' محتاج مراجعة العلاج مع الدكتور.' : '');
      } else if (val < 54) { cls = 'emer'; title = 'هبوط شديد!'; extra = hypo(); }
      else if (val < 70) { cls = 'bad'; title = 'هبوط سكر'; extra = hypo(); }
      else if (val >= 400) { cls = 'emer'; title = 'عالي جداً: طوارئ'; msg = 'لو فيه ترجيع أو نهجان أو تعب أو لخبطة: اطلب الإسعاف أو روح الطوارئ فوراً.'; }
      else if (val >= 300) { cls = 'bad'; title = 'عالي جداً'; msg = 'لازم يكلم الدكتور النهارده. يشرب مية كتير، ولو عنده سكر نوع أول يقيس الكيتون.'; }
      else if (type === 'f') {
        if (known) [cls, title, msg] = val <= 130 ? ['ok', 'في الهدف', 'هدف الصايم لمريض السكر: 80 – 130.'] : ['warn', 'أعلى من الهدف', 'هدف الصايم: 80 – 130. لو متكرر محتاج مراجعة العلاج.'];
        else [cls, title, msg] = val < 100 ? ['ok', 'طبيعي', ''] : val < 126 ? ['warn', 'مرحلة ما قبل السكر', 'يتأكد بتحليل تراكمي.'] : ['bad', 'في مستوى السكري', 'لو اتكرر في يوم تاني يبقى تشخيص سكر: يروح للدكتور.'];
      } else {
        if (known) [cls, title, msg] = val < 180 ? ['ok', 'في الهدف', 'الهدف بعد الأكل بساعتين: أقل من 180.'] : ['warn', 'أعلى من الهدف', 'الهدف بعد الأكل بساعتين: أقل من 180.'];
        else [cls, title, msg] = val < 140 ? ['ok', 'طبيعي', ''] : val < 200 ? ['warn', 'أعلى من الطبيعي', 'محتاج تحليل صايم وتراكمي.'] : ['bad', 'في مستوى السكري', 'محتاج دكتور لتأكيد التشخيص.'];
      }
      const est = a1c ?? (type === 'f' ? (val + 46.7) / 28.7 : null);
      $('gout').innerHTML = `<div class="res ${cls}"><div class="big">${num(val)}${type === 'a' ? '%' : ''}</div><p><b>${title}</b></p>${msg ? `<p>${msg}</p>` : ''}</div>${extra}`
        + (type === 'a' || val >= 70 ? dmTable(est, a1c != null) : '');
    };
    for (const id of ['gt', 'gv', 'gdx']) $(id).addEventListener('input', calc);
    calc();
  } else if (calcTab === 'bp') {
    body.innerHTML = `<div class="two"><div class="fld"><label for="bs">الانقباضي (الكبير)</label><input id="bs" type="number" inputmode="numeric" value="${esc(store.get('bs', ''))}" placeholder="مثلاً 150"></div>
      <div class="fld"><label for="bd">الانبساطي (الصغير)</label><input id="bd" type="number" inputmode="numeric" value="${esc(store.get('bd', ''))}" placeholder="مثلاً 95"></div></div><div id="bout"></div>`;
    const calc = () => {
      const s = parseFloat($('bs').value), d = parseFloat($('bd').value);
      store.set('bs', $('bs').value); store.set('bd', $('bd').value);
      if (!(s > 0 && d > 0)) { $('bout').innerHTML = '<div class="note">اكتب القراءتين.</div>'; return; }
      let cls, title, msg = '';
      if (s >= 180 || d >= 120) { cls = 'emer'; title = 'ارتفاع شديد'; msg = 'لو فيه ألم صدر أو نهجان أو ضعف في ناحية من الجسم أو زغللة أو صداع شديد أو لخبطة: طوارئ فوراً. لو مفيش أعراض: يرتاح 5 دقايق ويقيس تاني، ويكلم الدكتور النهارده.'; }
      else if (s < 90 || d < 60) { cls = 'warn'; title = 'ضغط واطي'; msg = 'لو فيه دوخة أو إغماء: يقعد أو ينام ويرفع رجليه ويشرب سوائل. لو بياخد أدوية ضغط يراجع الدكتور.'; }
      else if (s >= 140 || d >= 90) { cls = 'bad'; title = 'ضغط عالي (درجة تانية)'; msg = 'محتاج دكتور، وغالباً علاج بدوائين.'; }
      else if (s >= 130 || d >= 80) { cls = 'warn'; title = 'ضغط عالي (درجة أولى)'; msg = 'تغيير نمط الحياة، وعلاج لو فيه سكر أو أمراض قلب أو كلى.'; }
      else if (s >= 120) { cls = 'warn'; title = 'أعلى شوية من الطبيعي'; msg = 'تقليل الملح والرياضة.'; }
      else { cls = 'ok'; title = 'طبيعي'; }
      $('bout').innerHTML = `<div class="res ${cls}"><div class="big">${num(s)}/${num(d)}</div><p><b>${title}</b></p>${msg ? `<p>${msg}</p>` : ''}</div>` + (s >= 130 || d >= 80 ? bpTable(s, d) : '');
    };
    for (const id of ['bs', 'bd']) $(id).addEventListener('input', calc);
    calc();
  } else if (calcTab === 'kid') {
    const g = k => store.get(k, '');
    body.innerHTML = `<div class="two"><div class="fld"><label for="ka">السن (سنة)</label><input id="ka" type="number" inputmode="numeric" value="${esc(g('ka'))}" placeholder="مثلاً 65"></div>
      <div class="fld"><label for="kw">الوزن (كيلو)</label><input id="kw" type="number" inputmode="decimal" value="${esc(g('kw'))}" placeholder="مثلاً 70"></div></div>
      <div class="two"><div class="fld"><label for="ks">النوع</label><select id="ks"><option value="m">راجل</option><option value="f">ست</option></select></div>
      <div class="fld"><label for="kc">الكرياتينين</label><input id="kc" type="number" inputmode="decimal" step="0.1" value="${esc(g('kc'))}" placeholder="مثلاً 1.4"></div></div>
      <div class="toggles" style="margin-top:0"><label><input type="checkbox" id="ku"${store.get('ku', false) ? ' checked' : ''}> الكرياتينين بالـ µmol/L</label></div>
      <div id="kout"></div>
      <div class="fld"><label for="kq">تعديل جرعة دوا للكلى والكبد</label><div class="sbox"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="kq" type="search" placeholder="اسم الدواء…" autocomplete="off" style="box-shadow:none;border:1px solid var(--line)"></div></div>
      <ul class="list" id="kres"></ul><div id="kdrug"></div>`;
    $('ks').value = store.get('ks', 'm');
    const calc = () => {
      const a = parseFloat($('ka').value), w = parseFloat($('kw').value), f = $('ks').value === 'f', u = $('ku').checked;
      let cr = parseFloat($('kc').value);
      for (const k of ['ka', 'kw', 'kc', 'ks']) store.set(k, $(k).value); store.set('ku', u);
      $('kc').step = u ? '1' : '0.1';
      if (!(a > 0 && w > 0 && cr > 0)) { $('kout').innerHTML = '<div class="note">اكتب السن والوزن والكرياتينين.</div>'; return; }
      if (u) cr = cr / 88.4;
      const v = Math.round((140 - a) * w / (72 * cr) * (f ? 0.85 : 1));
      const [cls, t, m] = v >= 90 ? ['ok', 'وظائف كلى طبيعية', 'غالباً مش محتاج تعديل جرعات.'] : v >= 60 ? ['ok', 'نقص بسيط', 'أدوية قليلة محتاجة تعديل.'] : v >= 30 ? ['warn', 'نقص متوسط', 'أدوية كتير محتاجة تعديل جرعة أو تباعد. راجع كل دوا.'] : v >= 15 ? ['bad', 'نقص شديد', 'تعديل الجرعات ضروري، وفيه أدوية ممنوعة (ميتفورمين، نتروفيورانتوين، NSAIDs…).'] : ['emer', 'فشل كلوي', 'محتاج متابعة نفرولوجي، والجرعات حسب الغسيل.'];
      $('kout').innerHTML = `<div class="res ${cls}"><div class="big">${num(v)} <span style="font-size:18px">mL/min</span></div><p><b>${t}</b></p><p>${m}</p><p style="font-size:13px;opacity:.85">بمعادلة Cockcroft-Gault بالوزن الفعلي. للتخان جداً استخدم الوزن المثالي.</p></div>`;
    };
    for (const id of ['ka', 'kw', 'kc', 'ks', 'ku']) $(id).addEventListener('input', calc);
    $('kq').addEventListener('input', () => { $('kres').innerHTML = search($('kq').value, 10, i => tagsOf(i).keys.some(k => C.rn[k])).map(i => itemHTML(i)).join(''); });
    calc(); if (kidSel != null) showKid(kidSel);
  }
}
let kidSel = null;
function showKid(i) {
  kidSel = i; const {keys} = tagsOf(i), rn = rnOf(keys, 0), hp = rnOf(keys, 1);
  const row = (k, v) => `<div><span class="k en">${esc(label(k))}</span><span class="en blk">${esc(v)}</span></div>`;
  $('kres').innerHTML = ''; $('kq').value = '';
  $('kdrug').innerHTML = `<div class="card"><div class="selp" style="border:0;padding:0"><span class="en">${esc(D.rows[i][0])}</span></div>
    <div class="sec"><h4><i class="i6">🫘</i>الكلى</h4>${rn.length ? `<div class="kl">${rn.map(([k, v]) => row(k, v)).join('')}</div>` : '<p class="muted">مش محتاج تعديل عادةً.</p>'}</div>
    <div class="sec"><h4><i class="i7">◐</i>الكبد</h4>${hp.length ? `<div class="kl">${hp.map(([k, v]) => row(k, v)).join('')}</div>` : '<p class="muted">مش محتاج تعديل عادةً.</p>'}</div></div>`;
}
function hypo() {
  return `<div class="card"><h3 style="font-size:17px">قاعدة الـ 15 (هبوط السكر)</h3><ol class="steps">
  <li>لو واعي: 15 جرام سكر سريع، يعني نص كوباية عصير أو 3 معالق صغيرة سكر في مية.</li>
  <li>يستنى 15 دقيقة ويقيس تاني.</li><li>لو لسه أقل من 70 يكرر.</li><li>لما يتحسن ياكل وجبة خفيفة (عيش أو بسكوت).</li>
  <li><b>لو مش واعي: ممنوع أي حاجة بالبق. اطلب الإسعاف فوراً.</b></li></ol></div>`;
}
function dmTable(a1c, given) {
  const rows = C.chr.dm.map(r => {
    const after = a1c ? `${num(Math.max(5, a1c - r.a1c[1]).toFixed(1))} – ${num((a1c - r.a1c[0]).toFixed(1))}%` : '';
    return `<tr><td><button class="lnk" data-keys="${esc(r.k.join(','))}">${esc(r.n)}</button><div class="muted en" style="font-size:12px">${esc(r.en)}</div></td><td><b>${r.a1c[0]}–${r.a1c[1]}%</b><div class="muted" style="font-size:12px">≈ ${Math.round(r.a1c[0] * 28.7)}–${Math.round(r.a1c[1] * 28.7)} mg/dL</div></td>${a1c ? `<td><b class="en">${after}</b></td>` : ''}<td>${esc(r.hypo)}</td></tr>`;
  }).join('');
  return `<div class="card"><h3 style="font-size:17px">الأدوية بتنزّل السكر قد إيه؟</h3><p class="muted" style="margin:4px 0 8px">متوسط النزول في التراكمي لما الدوا يتضاف (والمتوسط اليومي بالـ mg/dL).${a1c ? ` محسوب على تراكمي <b class="en">${num(a1c.toFixed(1))}%</b>${given ? '' : ' تقريبي من قراءة الصايم'}.` : ' اكتب التراكمي أو الصايم عشان نحسب المتوقع.'} دوس على اسم المجموعة تشوف أدويتها.</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>المجموعة</th><th>بتنزّل</th>${a1c ? '<th>المتوقع بعدها</th>' : ''}<th>خطر الهبوط</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="muted" style="margin:8px 0 0">كل ما السكر يكون أعلى في الأول، النزول بيبقى أكبر. ودوائين مع بعض مفعولهم بيتجمع تقريباً.</p></div>`;
}
function bpTable(s, d) {
  const rows = C.chr.bp.map(r => `<tr><td><button class="lnk" data-keys="${esc(r.k.join(','))}">${esc(r.n)}</button><div class="muted" style="font-size:12px">${esc(r.note)}</div></td><td><b class="en">${r.sbp[0]}–${r.sbp[1]} / ${r.dbp[0]}–${r.dbp[1]}</b></td><td><b class="en">~${Math.round(s - (r.sbp[0] + r.sbp[1]) / 2)}/${Math.round(d - (r.dbp[0] + r.dbp[1]) / 2)}</b></td></tr>`).join('');
  return `<div class="card"><h3 style="font-size:17px">الأدوية بتنزّل الضغط قد إيه؟</h3><p class="muted" style="margin:4px 0 8px">متوسط النزول (mmHg) بجرعة عادية من دوا واحد، والقراءة المتوقعة بعدها تقريباً.</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>المجموعة</th><th>بتنزّل</th><th>المتوقع</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="muted" style="margin:8px 0 0">• دوائين من مجموعتين مختلفتين بينزلوا حوالي الضعف (~ 15 – 20 mmHg).<br>• مضاعفة جرعة نفس الدوا بتزوّد النزول حوالي 20% بس.</p>
  <div class="label">ومن غير أدوية (mmHg)</div><table class="tbl"><tbody>${C.chr.bpLife.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b class="en">${esc(b)}</b></td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- updates ----------
// chime + spoken sentence (Arabic voice if the device has one), unless the user turned it off
function announce(textAr, textEn, textFr) {
  const L = I18N.lang, text = L === 'fr' ? textFr : L === 'en' ? textEn : textAr;
  if (!store.get('snd', true)) return;
  try {
    const A = new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime;
    [[784, 0], [1047, 0.16], [1319, 0.32]].forEach(([f, d]) => {
      const o = A.createOscillator(), g = A.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.22, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.6);
      o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + 0.65);
    });
    setTimeout(() => A.close(), 2000);
  } catch {}
  // the Mac app speaks with the system voice (more reliable than the browser's)
  if (window.elrayes?.say && (L === 'ar' || window.elrayes.lang)) { setTimeout(() => window.elrayes.say(L === 'ar' ? textAr : '', L === 'ar' ? textEn : text, L), 900); return; }
  try {
    if (!('speechSynthesis' in window)) return;
    const say = () => {
      const vs = speechSynthesis.getVoices(), v = vs.find(x => x.lang.toLowerCase().startsWith(L));
      const u = new SpeechSynthesisUtterance(v || L !== 'ar' ? text : textEn);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = L === 'fr' ? 'fr-FR' : 'en-US';
      u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u);
    };
    setTimeout(() => speechSynthesis.getVoices().length ? say() : (speechSynthesis.onvoiceschanged = () => { speechSynthesis.onvoiceschanged = null; say(); }), 900);
  } catch {}
}
async function checkUpdate(manual) {
  if (manual) $('chkMsg').textContent = 'بيدوّر…';
  try {
    const v = await (await fetch('version.json?t=' + Date.now(), {cache: 'no-store'})).json();
    store.set('lastCheck', new Date().toLocaleString('en-GB', {dateStyle: 'medium', timeStyle: 'short'}));
    if (v.log) { store.set('log', v.log); if (v.version === meta?.v && $('start') && !$('start').classList.contains('hide')) renderNew(); }
    if (meta && v.version !== meta.v) {
      $('bannerText').textContent = 'فيه تحديث جديد للأدوية والأسعار';
      $('banner').classList.remove('hide'); $('navDot').classList.remove('hide');
      if (store.get('announced') !== v.version) { store.set('announced', v.version); announce('فيه تحديث جديد لبرنامج الريّس. دوس حدّث.', 'A new El-Rayes update is available. Press Update.', 'Une nouvelle mise à jour d’El-Rayés est disponible. Appuyez sur Mettre à jour.'); }
      if (manual) $('chkMsg').textContent = 'فيه تحديث جديد! دوس "حدّث" فوق.';
    } else if (manual) $('chkMsg').textContent = 'عندك أحدث نسخة ✓';
  } catch { if (manual) $('chkMsg').textContent = 'مفيش نت دلوقتي. التطبيق شغال بالبيانات اللي على الموبايل.'; }
  renderAbout();
}
async function applyUpdate() {
  $('updBtn').textContent = '…';
  try { if ('caches' in self) for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch {}
  location.reload();
}
function renderAbout() {
  if (!meta) return;
  $('chgWrap').classList.toggle('hide', !CHGL.length);
  $('chg').innerHTML = CHGL.slice(0, 40).map(c => { const up = c[2] > c[1];
    return `<li><button class="chgRow" data-recent="${esc(c[0])}"><span class="en">${esc(c[0])}</span><b class="en ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'} ${esc(egp(c[2]))}</b><small class="en muted">${esc(egp(c[1]))} · ${esc(c[3])}</small></button></li>`; }).join('');
  $('kv').innerHTML = `<div><b>${num(meta.count)}</b><span>دواء</span></div><div><b>${num(Object.keys(C.mono).length)}</b><span>مادة فعالة</span></div><div><b>${num(C.rules.length)}</b><span>قاعدة تفاعل</span></div>`;
  const log = store.get('log', []);
  $('log').innerHTML = log.length ? log.map(x => `<li><b>${esc(x.v)}</b> <span class="muted en">${esc(x.date)}</span><p>${esc(x.notes)}</p></li>`).join('') : '<li><p class="muted">دوس «دوّر على تحديث» عشان تشوف السجل.</p></li>';
  $('verCard').innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">نسخة البيانات</span><b class="en">${esc(meta.v)}</b></div>
  <div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px"><span class="muted">آخر مرة دوّر على تحديث</span><span class="en">${esc(store.get('lastCheck', '—'))}</span></div>
  <div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px"><span class="muted">الحالة</span><span>${navigator.onLine ? 'متصل بالنت' : 'شغال من غير نت'}</span></div>`;
}

// ---------- navigation ----------
function show(v) {
  if (!$('detail').classList.contains('hide')) { $('detail').classList.add('hide'); $('home').classList.remove('hide'); cur = null; }
  for (const s of ['search', 'check', 'calc', 'sup', 'about']) $('v-' + s).classList.toggle('hide', s !== v);
  $('topBand').classList.toggle('hide', v !== 'search');
  for (const b of document.querySelectorAll('nav.bar button')) b.setAttribute('aria-current', b.dataset.v === v);
  store.set('view', v); scrollTo(0, 0);
  if (v === 'sup') SUP.render();
  if (v === 'check') renderCheck(); if (v === 'about') renderAbout(); if (v === 'search') doSearch(); if (v === 'calc') renderCalc();
}
let t1; $('q').addEventListener('input', () => { keyView = null; clearTimeout(t1); t1 = setTimeout(doSearch, 120); });
$('qx').onclick = () => { $('q').value = ''; keyView = null; doSearch(); $('q').focus(); };
$('qSearch').onclick = () => $('q').focus();
let t2; $('cq').addEventListener('input', () => { clearTimeout(t2); t2 = setTimeout(() => {
  $('cres').innerHTML = D ? search($('cq').value, 6).map(i => itemHTML(i)).join('') : '';
}, 120); });
$('tPreg').addEventListener('change', () => { store.set('preg', $('tPreg').checked); renderCheck(); });
$('tLact').addEventListener('change', () => { store.set('lact', $('tLact').checked); renderCheck(); });
$('tKid').addEventListener('change', () => { store.set('kid', $('tKid').checked); renderCheck(); });
$('tLiv').addEventListener('change', () => { store.set('liv', $('tLiv').checked); renderCheck(); });
document.addEventListener('click', e => {
  const it = e.target.closest('.item');
  if (it) {
    const i = +it.dataset.i;
    if (it.closest('#cres')) { addCheck(i); $('cq').value = ''; $('cres').innerHTML = ''; return; }
    if (it.closest('#pres')) { pedSel = i; renderCalc(); return; }
    if (it.closest('#kres')) { showKid(i); return; }
    if (it.closest('#iL')) return;
    openDetail(i); return;
  }
  const t = e.target;
  const sym = t.closest('[data-sym]'); if (sym) { const s = C.sym[+sym.dataset.sym]; $('q').value = s[0].split('|')[0]; keyView = null; doSearch(); scrollTo(0, 0); return; }
  const key = t.closest('[data-key]'); if (key) { keyView = key.dataset.key; doSearch(); scrollTo(0, 0); return; }
  const keys = t.closest('[data-keys]'); if (keys) { const ks = keys.dataset.keys.split(','); show('search'); $('q').value = ''; keyView = null; $('start').classList.add('hide'); $('results').innerHTML = `<li>${symHTML(['المجموعة دي', ks])}</li>`; return; }
  const pk = t.closest('[data-pk]'); if (pk) { const list = productsOfKey(pk.dataset.pk); const liq = list.find(j => D.route[D.rows[j][5]] === 'ORAL.LIQUID' && pedInfo(j)?.conc) ?? list.find(j => D.route[D.rows[j][5]] === 'ORAL.LIQUID') ?? list[0]; if (liq != null) { pedSel = liq; renderCalc(); } return; }
  const rc = t.closest('[data-recent]'); if (rc) { const i = D.rows.findIndex(r => r[0] === rc.dataset.recent); if (i >= 0) openDetail(i); return; }
  const rm = t.closest('[data-rm]'); if (rm) { checkList = checkList.filter(n => n !== rm.dataset.rm); store.set('check', checkList); renderCheck(); return; }
  const sw = t.closest('[data-swap]'); if (sw) { const [a, b] = sw.dataset.swap.split('|').map(Number); checkList = checkList.map(n => n === D.rows[a][0] ? D.rows[b][0] : n); store.set('check', checkList); renderCheck(); return; }
  if (t.id === 'symMore') { for (const c of $('symChips').children) c.classList.remove('hide'); t.remove(); return; }
  if (t.id === 'seenNew') { store.set('seenV', meta.v); renderNew(); return; }
  if (t.id === 'clr') { checkList = []; store.set('check', checkList); renderCheck(); return; }
  const tab = t.closest('[data-t]'); if (tab) { curTab = tab.dataset.t; renderTab(); return; }
  const ct = t.closest('[data-ct]'); if (ct) { calcTab = ct.dataset.ct; if (ct.dataset.go) show('calc'); else renderCalc(); return; }
  const go = t.closest('[data-go]'); if (go) { show(go.dataset.go); return; }
  const nv = t.closest('nav.bar button'); if (nv) { if (nv.dataset.v === 'sup' && store.get('view') === 'sup') SUP.home(); show(nv.dataset.v); return; }
  if (t.closest('[data-more]')) { sameN += 30; renderTab(); }
});
$('backBtn').onclick = closeDetail;
$('favBtn').onclick = () => {
  const n = D.rows[cur][0], on = !favs.includes(n);
  favs = on ? [n, ...favs] : favs.filter(x => x !== n); store.set('fav', favs);
  $('favBtn').setAttribute('aria-pressed', on);
};
$('qFav').onclick = () => { renderFavs(); if (favs.length) $('favWrap').scrollIntoView({behavior: 'smooth', block: 'start'}); else $('favCount').textContent = 'افتح أي دواء ودوس ⭐ فوق على الشمال'; };
$('updBtn').onclick = applyUpdate;
$('chkBtn').onclick = () => checkUpdate(true);
window.checkUpdate = checkUpdate;
window.EGD_show = show;
window.EGD_data = () => D;
window.EGD_search = (q, lim, f) => search(q, lim, f);
function renderSettings() {
  const fs = String(store.get('fs', 1));
  document.querySelectorAll('#fsz button').forEach(b => b.setAttribute('aria-pressed', b.dataset.fs === fs));
  $('sndSw').setAttribute('aria-pressed', store.get('snd', true));
}
$('fsz').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  store.set('fs', +b.dataset.fs); document.documentElement.style.setProperty('--fs', b.dataset.fs); renderSettings();
};
$('sndSw').onclick = () => { store.set('snd', !store.get('snd', true)); renderSettings(); };
$('sndTest').onclick = () => { const on = store.get('snd', true); store.set('snd', true); announce('فيه تحديث جديد لبرنامج الريّس. دوس حدّث.', 'A new El-Rayes update is available. Press Update.', 'Une nouvelle mise à jour d’El-Rayés est disponible. Appuyez sur Mettre à jour.'); store.set('snd', on); };   // the desktop app calls this after it downloads an update
document.addEventListener('visibilitychange', () => { if (!document.hidden && D) checkUpdate(false); });
addEventListener('online', () => { renderAbout(); if (D) checkUpdate(false); }); addEventListener('offline', renderAbout);

document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) I18N.setLang(b.dataset.lang); });
I18N.start();
window.elrayes?.lang?.(I18N.lang);
addEventListener('langchange', () => { window.elrayes?.lang?.(I18N.lang); if (D) { renderSettings(); if (cur != null) renderTab(); } });
$('q').value = store.get('q', '');
show(store.get('view', 'search'));
if ('serviceWorker' in navigator && !/Electron/.test(navigator.userAgent)) navigator.serviceWorker.register('sw.js').catch(() => {});
load();
}
