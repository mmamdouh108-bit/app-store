// ICU infusion calculator: dose <-> pump rate (mL/h), ampoules used per day, and cost.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L = () => ({ ar: 0, en: 1, fr: 2 })[window.I18N?.lang] ?? 0;
const pick = x => Array.isArray(x) ? x[L()] : x;
const fmt = (n, d = 2) => n == null || !isFinite(n) ? '—' : (+n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : d)).toLocaleString('en-US');
const T = {
  drug: ['الدوا', 'Drug', 'Médicament'],
  weight: ['وزن المريض (كيلو)', 'Patient weight (kg)', 'Poids du patient (kg)'],
  dose: ['الجرعة', 'Dose', 'Dose'],
  or: ['أو سرعة المضخة', 'or pump rate', 'ou débit de la pompe'],
  amp: ['تركيز الأمبول', 'Ampoule strength', 'Dosage de l’ampoule'],
  perAmp: ['في الأمبول', 'per ampoule', 'par ampoule'],
  nAmp: ['عدد الأمبولات في السرنجة/الكيس', 'Ampoules per syringe/bag', 'Ampoules par seringue/poche'],
  vol: ['الحجم النهائي (mL)', 'Final volume (mL)', 'Volume final (mL)'],
  hours: ['المدة (ساعة)', 'Duration (hours)', 'Durée (heures)'],
  conc: ['التركيز بعد التخفيف', 'Concentration after dilution', 'Concentration après dilution'],
  rate: ['سرعة المضخة', 'Pump rate', 'Débit de la pompe'],
  perH: ['في الساعة', 'per hour', 'par heure'],
  total: ['الإجمالي في', 'Total over', 'Total sur'],
  h: ['ساعة', 'h', 'h'],
  lasts: ['السرنجة بتخلص بعد', 'One syringe lasts', 'Une seringue dure'],
  syr: ['عدد السرنجات', 'Syringes needed', 'Seringues nécessaires'],
  ampsUsed: ['هتصرف', 'You will dispense', 'À délivrer'],
  amps: ['أمبول', 'ampoules', 'ampoules'],
  exact: ['المستهلك فعلياً', 'actually infused', 'réellement perfusé'],
  product: ['المنتج (للسعر)', 'Product (for price)', 'Produit (pour le prix)'],
  price: ['سعر الأمبول (ج.م)', 'Price per ampoule (EGP)', 'Prix par ampoule (EGP)'],
  cost: ['التكلفة', 'Cost', 'Coût'],
  match: ['اتأكد إن تركيز الأمبول فوق هو نفس تركيز المنتج اللي اخترته، والسعر للأمبول الواحد.', 'Make sure the ampoule strength above matches the product you chose; the price is per ampoule.', 'Vérifiez que le dosage de l’ampoule correspond au produit choisi ; le prix est par ampoule.'],
  none: ['مش موجود في القاعدة، اكتب السعر بإيدك', 'Not in the database; type the price', 'Absent de la base ; saisissez le prix'],
  needW: ['اكتب وزن المريض.', 'Enter the patient’s weight.', 'Saisissez le poids du patient.'],
  needD: ['اكتب الجرعة أو سرعة المضخة.', 'Enter the dose or the pump rate.', 'Saisissez la dose ou le débit.'],
  usual: ['الجرعة المعتادة', 'Usual range', 'Plage habituelle'],
  high: ['⚠ الجرعة أعلى من المعتاد، راجعها.', '⚠ Dose above the usual range; double-check.', '⚠ Dose au-dessus de la plage habituelle ; vérifiez.'],
  low: ['الجرعة أقل من المعتاد.', 'Dose below the usual range.', 'Dose en dessous de la plage habituelle.'],
  disc: ['للمساعدة في الحساب بس. الجرعة والتخفيف حسب بروتوكول المستشفى وقرار الطبيب، وراجع كل رقم قبل التحضير.', 'A calculation aid only. Dose and dilution follow your hospital protocol and the doctor’s order; check every number before preparing.', 'Aide au calcul uniquement. Dose et dilution selon le protocole de l’hôpital et la prescription ; vérifiez chaque valeur avant préparation.'],
  g: [['قابضات الأوعية والمنشطات', 'Vasopressors & inotropes', 'Vasopresseurs et inotropes'], ['التهدئة والمسكنات', 'Sedation & analgesia', 'Sédation et analgésie'], ['مرخيات العضلات', 'Neuromuscular blockers', 'Curares'], ['الضغط وموسعات الأوعية', 'Antihypertensives & vasodilators', 'Antihypertenseurs et vasodilatateurs'], ['أدوية تانية', 'Other infusions', 'Autres perfusions']],
};
const t = k => T[k][L()];
// base: 'mg' or 'U'. amp = amount per ampoule in base. units: [label, factor to base/h, needs weight]
const U = {
  'mcg/kg/min': [w => w * 60 / 1000, true], 'mcg/min': [() => 60 / 1000, false], 'mcg/kg/h': [w => w / 1000, true], 'mcg/h': [() => 1 / 1000, false],
  'mg/kg/h': [w => w, true], 'mg/h': [() => 1, false], 'mg/min': [() => 60, false], 'mg/24h': [() => 1 / 24, false], 'g/h': [() => 1000, false],
  'U/min': [() => 60, false], 'U/h': [() => 1, false], 'U/kg/h': [w => w, true],
};
// [id, group, name, search terms, base, amp amount, amp label, units (first = default), usual [lo, hi] in default unit, default dose, amps per syringe, volume (mL), multi-dose vial?, note]
const DR = [
  ['nor', 0, 'Norepinephrine (noradrenaline)', ['NORADRENALINE', 'NOREPINEPHRINE'], 'mg', 4, '4 mg / 4 mL', ['mcg/kg/min', 'mcg/min'], [0.05, 1], 0.1, 2, 50, 0, ['أصغر جرعة توصّل الضغط المطلوب (MAP 65 غالباً). يفضل في وريد مركزي.', 'Lowest dose that reaches the target (usually MAP 65). Central line preferred.', 'Dose minimale pour l’objectif (PAM 65 en général). Voie centrale de préférence.']],
  ['adr', 0, 'Epinephrine (adrenaline)', ['ADRENALINE', 'EPINEPHRINE'], 'mg', 1, '1 mg / 1 mL', ['mcg/kg/min', 'mcg/min'], [0.01, 0.5], 0.05, 4, 50, 0, ['ممكن يرفع اللاكتات والسكر.', 'Can raise lactate and glucose.', 'Peut augmenter lactates et glycémie.']],
  ['dop', 0, 'Dopamine', ['DOPAMINE'], 'mg', 200, '200 mg / 5 mL', ['mcg/kg/min'], [2, 20], 5, 1, 50, 0, ['', '', '']],
  ['dob', 0, 'Dobutamine', ['DOBUTAMINE'], 'mg', 250, '250 mg / 20 mL', ['mcg/kg/min'], [2, 20], 5, 1, 50, 0, ['', '', '']],
  ['vas', 0, 'Vasopressin', ['VASOPRESSIN', 'ARGIPRESSIN'], 'U', 20, '20 U / 1 mL', ['U/min', 'U/h'], [0.01, 0.04], 0.03, 1, 50, 0, ['جرعة ثابتة غالباً 0.03 وحدة/دقيقة، ومش بتتظبط حسب الوزن.', 'Usually a fixed 0.03 U/min, not titrated by weight.', 'Généralement 0,03 U/min fixe, non adaptée au poids.']],
  ['ter', 0, 'Terlipressin', ['TERLIPRESSIN'], 'mg', 1, '1 mg vial', ['mg/24h'], [2, 12], 2, 2, 50, 0, ['تسريب مستمر في متلازمة الكبد والكلى أو نزيف الدوالي.', 'Continuous infusion in hepatorenal syndrome or variceal bleeding.', 'Perfusion continue dans le syndrome hépatorénal ou l’hémorragie variqueuse.']],
  ['phe', 0, 'Phenylephrine', ['PHENYLEPHRINE HYDROCHLORIDE', 'PHENYLEPHRINE'], 'mg', 10, '10 mg / 1 mL', ['mcg/min', 'mcg/kg/min'], [10, 200], 50, 1, 50, 0, ['', '', '']],
  ['mil', 0, 'Milrinone', ['MILRINONE'], 'mg', 10, '10 mg / 10 mL', ['mcg/kg/min'], [0.125, 0.75], 0.375, 1, 50, 0, ['قلل الجرعة في ضعف الكلى.', 'Reduce in kidney impairment.', 'Réduire en cas d’insuffisance rénale.']],
  ['lev', 0, 'Levosimendan', ['LEVOSIMENDAN'], 'mg', 12.5, '12.5 mg / 5 mL', ['mcg/kg/min'], [0.05, 0.2], 0.1, 1, 500, 0, ['بيتدي على 24 ساعة في جلوكوز 5%.', 'Given over 24 hours in glucose 5%.', 'Administré sur 24 h dans du glucosé 5 %.']],
  ['mid', 1, 'Midazolam', ['MIDAZOLAM'], 'mg', 15, '15 mg / 3 mL', ['mg/h', 'mg/kg/h'], [1, 10], 3, 3, 45, 0, ['بيتراكم في الكلى والكبد الضعيفة.', 'Accumulates in kidney and liver failure.', 'S’accumule en cas d’insuffisance rénale ou hépatique.']],
  ['fen', 1, 'Fentanyl', ['FENTANYL'], 'mg', 0.1, '0.1 mg / 2 mL', ['mcg/h', 'mcg/kg/h'], [25, 200], 50, 5, 50, 0, ['', '', '']],
  ['mor', 1, 'Morphine', ['MORPHINE', 'MORPHINE SULPHATE', 'MORPHINE SULFATE'], 'mg', 10, '10 mg / 1 mL', ['mg/h'], [1, 10], 2, 5, 50, 0, ['', '', '']],
  ['pro', 1, 'Propofol 1%', ['PROPOFOL'], 'mg', 200, '200 mg / 20 mL', ['mg/kg/h', 'mcg/kg/min'], [0.3, 4], 1.5, 2, 40, 0, ['من غير تخفيف. فوق 4 mg/kg/h لمدة طويلة خطر متلازمة البروبوفول (PRIS). غيّر السرنجة كل 12 ساعة.', 'Undiluted. Above 4 mg/kg/h for long: risk of propofol infusion syndrome. Change the syringe every 12 h.', 'Non dilué. Au-delà de 4 mg/kg/h prolongé : risque de syndrome de perfusion du propofol. Changer la seringue toutes les 12 h.']],
  ['dex', 1, 'Dexmedetomidine', ['DEXMEDETOMIDINE'], 'mg', 0.2, '200 mcg / 2 mL', ['mcg/kg/h'], [0.2, 1.4], 0.5, 1, 50, 0, ['ممكن يعمل بطء في القلب وهبوط في الضغط.', 'Can cause bradycardia and hypotension.', 'Peut provoquer bradycardie et hypotension.']],
  ['ket', 1, 'Ketamine', ['KETAMINE', 'KETAMINE HYDROCHLORIDE'], 'mg', 500, '500 mg / 10 mL', ['mg/kg/h'], [0.1, 2], 0.3, 1, 50, 0, ['', '', '']],
  ['cis', 2, 'Cisatracurium', ['CISATRACURIUM BESYLATE', 'CISATRACURIUM'], 'mg', 10, '10 mg / 5 mL', ['mcg/kg/min', 'mg/h'], [1, 3], 2, 10, 50, 0, ['لازم المريض يبقى متهدّي كويس قبله.', 'The patient must be deeply sedated first.', 'Le patient doit être profondément sédaté au préalable.']],
  ['atr', 2, 'Atracurium', ['ATRACURIUM BESYLATE', 'ATRACURIUM'], 'mg', 50, '50 mg / 5 mL', ['mcg/kg/min'], [5, 10], 6, 5, 50, 0, ['', '', '']],
  ['roc', 2, 'Rocuronium', ['ROCURONIUM BROMIDE', 'ROCURONIUM'], 'mg', 50, '50 mg / 5 mL', ['mcg/kg/min'], [5, 12], 8, 5, 50, 0, ['', '', '']],
  ['ntg', 3, 'Nitroglycerin (GTN)', ['NITROGLYCERIN', 'GLYCERYL TRINITRATE'], 'mg', 50, '50 mg / 10 mL', ['mcg/min'], [5, 200], 10, 1, 50, 0, ['', '', '']],
  ['snp', 3, 'Sodium nitroprusside', ['SODIUM NITROPRUSSIDE'], 'mg', 50, '50 mg vial', ['mcg/kg/min'], [0.3, 3], 0.5, 1, 50, 0, ['احميه من الضوء. الجرعات العالية لمدة طويلة خطر تسمم السيانيد.', 'Protect from light. High doses for long risk cyanide toxicity.', 'Protéger de la lumière. Fortes doses prolongées : risque d’intoxication au cyanure.']],
  ['lab', 3, 'Labetalol', ['LABETALOL'], 'mg', 100, '100 mg / 20 mL', ['mg/min', 'mg/h'], [0.5, 2], 1, 2, 40, 0, ['', '', '']],
  ['esm', 3, 'Esmolol', ['ESMOLOL'], 'mg', 100, '100 mg / 10 mL', ['mcg/kg/min'], [50, 300], 50, 5, 50, 0, ['', '', '']],
  ['ami', 4, 'Amiodarone', ['AMIODARONE'], 'mg', 150, '150 mg / 3 mL', ['mg/min', 'mg/h'], [0.5, 1], 1, 6, 500, 0, ['في جلوكوز 5% بس. المعتاد 1 mg/min أول 6 ساعات وبعدين 0.5 mg/min.', 'In glucose 5% only. Usually 1 mg/min for 6 h, then 0.5 mg/min.', 'Uniquement dans du glucosé 5 %. Habituellement 1 mg/min pendant 6 h puis 0,5 mg/min.']],
  ['hep', 4, 'Heparin (unfractionated)', ['HEPARIN SODIUM', 'HEPARIN'], 'U', 25000, '25,000 IU / 5 mL', ['U/kg/h', 'U/h'], [12, 18], 18, 1, 50, 1, ['الجرعة بتتظبط حسب الـ aPTT أو anti-Xa.', 'Adjust to aPTT or anti-Xa.', 'Adapter au TCA ou à l’anti-Xa.']],
  ['ins', 4, 'Insulin regular', ['INSULIN NEUTRAL HUMAN', 'INSULIN HUMAN', 'INSULIN SOLUBLE', 'INSULIN REGULAR'], 'U', 1000, '1,000 IU vial (100 IU/mL × 10 mL)', ['U/h', 'U/kg/h'], [0.5, 10], 3, 0.05, 50, 1, ['تابع السكر كل ساعة والبوتاسيوم. في الحماض الكيتوني 0.1 وحدة/كيلو/ساعة.', 'Check glucose hourly and potassium. In DKA 0.1 U/kg/h.', 'Contrôler la glycémie toutes les heures et le potassium. En acidocétose 0,1 U/kg/h.']],
  ['fur', 4, 'Furosemide', ['FUROSEMIDE'], 'mg', 20, '20 mg / 2 mL', ['mg/h'], [5, 40], 10, 10, 50, 0, ['', '', '']],
  ['pan', 4, 'Pantoprazole', ['PANTOPRAZOLE'], 'mg', 40, '40 mg vial', ['mg/h'], [8, 8], 8, 2, 50, 0, ['8 mg/h بعد جرعة 80 mg في نزيف المعدة (لمدة 72 ساعة).', '8 mg/h after an 80 mg bolus in upper GI bleeding (72 h).', '8 mg/h après un bolus de 80 mg dans l’hémorragie digestive haute (72 h).']],
  ['oct', 4, 'Octreotide', ['OCTREOTIDE'], 'mg', 0.1, '0.1 mg / 1 mL', ['mcg/h'], [25, 50], 50, 5, 50, 0, ['نزيف الدوالي: 50 mcg/h لمدة 2–5 أيام.', 'Variceal bleeding: 50 mcg/h for 2–5 days.', 'Hémorragie variqueuse : 50 mcg/h pendant 2 à 5 jours.']],
  ['mag', 4, 'Magnesium sulfate 10%', ['MAGNESIUM SULPHATE', 'MAGNESIUM SULFATE'], 'mg', 1000, '1 g / 10 mL', ['g/h'], [1, 2], 1, 5, 50, 0, ['تسمم الحمل: 1 جم/ساعة، وتابع ردود الفعل العصبية والتنفس والبول.', 'Pre-eclampsia: 1 g/h; monitor reflexes, breathing and urine output.', 'Prééclampsie : 1 g/h ; surveiller réflexes, respiration et diurèse.']],
];
const byId = Object.fromEntries(DR.map(d => [d[0], d]));
const st = (() => { try { return JSON.parse(localStorage.getItem('egd_icu')) || {}; } catch { return {}; } })();
const save = () => localStorage.setItem('egd_icu', JSON.stringify(st));
const PACK = /(?:^|\s)(\d+)\s+(?:(?:I\.?\s?V\.?|S\.?\s?C\.?|I\.?\s?M\.?|S\.C\.\/I\.V\.)\s*)*(?:AMPS?|VIALS?|AMPOULES?)\b|(?:^|\s)(\d+)AMPS?\b/;

// amount per ampoule read from a product name, in the drug's base unit (mg or IU); null if unclear
function amountOf(name, base) {
  const N = name.toUpperCase().replace(/,/g, '');
  const unit = base === 'U' ? '(I\\.?U\\.?|IU|UNITS?)' : '(MCG|MG|GM?)';
  const k = u => u === 'MCG' ? 0.001 : /^G/.test(u) ? 1000 : 1;
  let m = N.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*' + unit + '\\s*\\/\\s*(\\d+(?:\\.\\d+)?)\\s*ML'));
  if (m) return +m[1] * (base === 'U' ? 1 : k(m[2]));
  m = N.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*' + unit + '\\s*\\/\\s*ML'));
  const vol = N.match(/(?:^|[\s*(])(\d+(?:\.\d+)?)\s*ML\b(?!\s*\/)/);
  if (m && vol) return +m[1] * (base === 'U' ? 1 : k(m[2])) * +vol[1];
  return null;
}
function products(d) {
  const D = window.EGD_data?.(); if (!D) return [];
  const out = [];
  D.rows.forEach(r => {
    if (D.route[r[5]] !== 'INJECTION' || r[6] == null) return;
    const comps = D.sci[r[2]].split('+'); if (comps.length !== 1) return;
    const c = comps[0].trim(); if (!d[3].some(x => c === x || c.startsWith(x + ' '))) return;
    const m = r[0].match(PACK), n = m ? +(m[1] || m[2]) : 1;
    out.push({ name: r[0], n, per: r[6] / n, amt: amountOf(r[0], d[4]), nm: /NOT MARKETED|CANCELLED|N\/A/.test(r[0]) });
  });
  const score = p => (p.nm ? 2 : 0) + (p.amt === d[5] ? 0 : 1);
  return out.sort((a, b) => score(a) - score(b) || a.per - b.per).slice(0, 25);
}

function render(box) {
  const id = byId[st.d] ? st.d : 'nor', d = byId[id];
  const ds = st[id] || (st[id] = {});
  const unit = d[7].includes(ds.u) ? ds.u : d[7][0];
  const prods = products(d);
  const pi = prods[ds.p] ? ds.p : 0;
  box.innerHTML = `<div data-noi18n>
    <div class="fld"><label for="iD">${esc(t('drug'))}</label><select id="iD">${T.g.map((g, gi) => `<optgroup label="${esc(pick(g))}">${DR.filter(x => x[1] === gi).map(x => `<option value="${x[0]}"${x[0] === id ? ' selected' : ''}>${esc(x[2])}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <div class="two"><div class="fld"><label for="iW">${esc(t('weight'))}</label><input id="iW" type="number" inputmode="decimal" min="1" max="300" step="0.1" value="${esc(st.w ?? '')}" placeholder="70"></div>
    <div class="fld"><label for="iH">${esc(t('hours'))}</label><input id="iH" type="number" inputmode="decimal" min="1" max="240" step="1" value="${esc(st.h ?? 24)}"></div></div>
    <div class="fld"><label for="iX">${esc(t('dose'))}</label><div class="iu"><input id="iX" type="number" inputmode="decimal" min="0" step="any" value="${esc(ds.x ?? (unit === d[7][0] ? d[9] : ''))}"><select id="iU">${d[7].map(u => `<option${u === unit ? ' selected' : ''}>${u}</option>`).join('')}</select></div></div>
    <div class="fld"><label for="iR">${esc(t('or'))} (mL/h)</label><input id="iR" type="number" inputmode="decimal" min="0" step="any"></div>
    <div class="two"><div class="fld"><label for="iA">${esc(t('amp'))} (${d[4] === 'U' ? 'IU' : 'mg'} ${esc(t('perAmp'))})</label><input id="iA" type="number" inputmode="decimal" min="0" step="any" value="${esc(ds.a ?? d[5])}"><small class="muted en" dir="ltr">${esc(d[6])}</small></div>
    <div class="fld"><label for="iN">${esc(t('nAmp'))}</label><input id="iN" type="number" inputmode="decimal" min="0" step="any" value="${esc(ds.n ?? d[10])}"></div></div>
    <div class="fld"><label for="iV">${esc(t('vol'))}</label><input id="iV" type="number" inputmode="decimal" min="1" step="any" value="${esc(ds.v ?? d[11])}"></div>
    <div class="two"><div class="fld"><label for="iP">${esc(t('product'))}</label><select id="iP">${prods.length ? prods.map((p, i) => `<option value="${i}"${i === pi ? ' selected' : ''}>${esc(p.name)} — ${fmt(p.per)} EGP</option>`).join('') : `<option>${esc(t('none'))}</option>`}</select></div>
    <div class="fld"><label for="iC">${esc(t('price'))}</label><input id="iC" type="number" inputmode="decimal" min="0" step="any" value="${esc(ds.c ?? (prods[pi] ? +prods[pi].per.toFixed(2) : ''))}"></div></div>
    <p class="muted" style="font-size:12.5px;margin:-4px 0 8px">${esc(t('match'))}</p>
    <div id="iOut"></div>
    ${pick(d[13]) ? `<div class="note">${esc(pick(d[13]))}</div>` : ''}
    <p class="muted" style="font-size:13px">${esc(t('disc'))}</p></div>`;
  const calc = from => {
    const w = parseFloat($('iW').value), h = parseFloat($('iH').value) || 24, u = $('iU').value, [f, needW] = U[u];
    const a = parseFloat($('iA').value), n = parseFloat($('iN').value), v = parseFloat($('iV').value);
    Object.assign(ds, { u, a: $('iA').value, n: $('iN').value, v: $('iV').value, c: $('iC').value }); st.w = $('iW').value; st.h = $('iH').value; st.d = id;
    const conc = a > 0 && n > 0 && v > 0 ? a * n / v : null;   // base per mL
    const out = $('iOut');
    if (needW && !(w > 0)) { out.innerHTML = `<div class="note">${esc(t('needW'))}</div>`; save(); return; }
    const k = f(w);
    let x = parseFloat($('iX').value), rate = parseFloat($('iR').value);
    if (from === 'r' && rate >= 0 && conc) { x = rate * conc / k; $('iX').value = +x.toPrecision(3); }
    else if (x >= 0 && conc) { rate = x * k / conc; $('iR').value = +rate.toFixed(1); }
    ds.x = $('iX').value; save();
    if (!(x > 0) || !conc) { out.innerHTML = `<div class="note">${esc(t('needD'))}</div>`; return; }
    const perH = x * k, tot = perH * h, lasts = v / rate, syr = h / lasts;
    const exact = tot / a, multi = d[12];
    const used = multi ? Math.ceil(exact) : Math.ceil(syr - 1e-9) * Math.ceil(n - 1e-9);
    const price = parseFloat($('iC').value);
    const bu = d[4] === 'U' ? 'IU' : 'mg', show = (q, unitB) => unitB === 'mg' && q < 1 ? `${fmt(q * 1000)} mcg` : unitB === 'mg' && q >= 1000 ? `${fmt(q / 1000)} g` : `${fmt(q)} ${unitB}`;
    // usual range in the chosen unit (converted from the default unit)
    const [lo, hi] = d[8], f0 = U[d[7][0]][0](w || 70);
    const clo = lo * f0 / k, chi = hi * f0 / k;
    const warn = x > chi * 1.001 ? `<p class="warnTxt">${esc(t('high'))}</p>` : x < clo * 0.999 ? `<p class="muted">${esc(t('low'))}</p>` : '';
    out.innerHTML = `<div class="res icuRes"><div class="big en">${fmt(rate, 1)} mL/h</div>
      <p>${esc(t('conc'))}: <b class="en">${show(conc, bu)}/mL</b></p>
      <p>${esc(t('usual'))}: <span class="en">${fmt(clo, 3)}–${fmt(chi, 3)} ${u}</span></p>${warn}
      <table class="tbl"><tbody>
      <tr><td>${esc(t('dose'))} ${esc(t('perH'))}</td><td class="en"><b>${show(perH, bu)}</b></td></tr>
      <tr><td>${esc(t('total'))} ${fmt(h, 0)} ${esc(t('h'))}</td><td class="en"><b>${show(tot, bu)}</b></td></tr>
      <tr><td>${esc(t('lasts'))}</td><td class="en"><b>${fmt(lasts, 1)} ${esc(t('h'))}</b></td></tr>
      <tr><td>${esc(t('syr'))}</td><td class="en"><b>${fmt(syr, 1)}</b></td></tr>
      <tr class="hl"><td>${esc(t('ampsUsed'))}</td><td><b class="en" style="font-size:20px">${used}</b> ${esc(t('amps'))}<br><small class="muted">${esc(t('exact'))}: <span class="en">${fmt(exact, 2)}</span></small></td></tr>
      ${price > 0 ? `<tr><td>${esc(t('cost'))}</td><td class="en"><b>${fmt(used * price)} EGP</b></td></tr>` : ''}
      </tbody></table></div>`;
  };
  $('iD').onchange = () => { st.d = $('iD').value; save(); render(box); };
  $('iU').onchange = () => { ds.u = $('iU').value; ds.x = ''; save(); render(box); };
  $('iP').onchange = () => { ds.p = +$('iP').value; const p = prods[ds.p]; if (p) { ds.c = +p.per.toFixed(2); if (p.amt) ds.a = String(+p.amt.toPrecision(4)); } save(); render(box); };
  for (const i of ['iW', 'iH', 'iX', 'iA', 'iN', 'iV', 'iC']) $(i).addEventListener('input', () => calc('x'));
  $('iR').addEventListener('input', () => calc('r'));
  calc($('iX').value ? 'x' : 'r');
}
addEventListener('langchange', () => { if ($('iD')) render($('calcBody')); });
window.ICU = { render };
}
