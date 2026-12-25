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
  dose: ['الجرعة كده', 'Dose at this rate', 'Dose à ce débit'],
  or: ['أو سرعة المضخة', 'or pump rate', 'ou débit de la pompe'],
  amp: ['تركيز الأمبول', 'Ampoule strength', 'Dosage de l’ampoule'],
  perAmp: ['في الأمبول', 'per ampoule', 'par ampoule'],
  nAmp: ['عدد الأمبولات في السرنجة/الكيس', 'Ampoules per syringe/bag', 'Ampoules par seringue/poche'],
  vol: ['الحجم النهائي (mL)', 'Final volume (mL)', 'Volume final (mL)'],
  hours: ['المدة (ساعة)', 'Duration (hours)', 'Durée (heures)'],
  conc: ['التركيز بعد التخفيف', 'Concentration after dilution', 'Concentration après dilution'],
  rate: ['سرعة المحلول (Rate)', 'Rate', 'Débit'],
  weightOpt: ['الوزن (اختياري، عشان الجرعة)', 'Weight (optional, for the dose)', 'Poids (facultatif, pour la dose)'],
  needR: ['اكتب سرعة المحلول (Rate) بالـ mL/h.', 'Enter the rate in mL/h.', 'Saisissez le débit en mL/h.'],
  in: ['في', 'over', 'sur'],
  perHour: ['اللي بيدخل في الساعة', 'Delivered per hour', 'Délivré par heure'],
  perH: ['في الساعة', 'per hour', 'par heure'],
  total: ['الإجمالي في', 'Total over', 'Total sur'],
  h: ['ساعة', 'h', 'h'],
  lasts: ['السرنجة بتخلص بعد', 'One syringe lasts', 'Une seringue dure'],
  syr: ['عدد السرنجات', 'Syringes needed', 'Seringues nécessaires'],
  ampsUsed: ['هتصرف', 'Dispense', 'Délivrer'],
  amps: ['أمبول', 'ampoules', 'ampoules'],
  exact: ['المستهلك فعلياً', 'Actually infused', 'Réellement perfusé'],
  product: ['المنتج (للسعر)', 'Product (for price)', 'Produit (pour le prix)'],
  price: ['سعر الأمبول (ج.م)', 'Price per ampoule (EGP)', 'Prix par ampoule (EGP)'],
  cost: ['التكلفة', 'Cost', 'Coût'],
  find: ['ابحث عن الدوا (حقن)', 'Search for the drug (injections)', 'Rechercher le médicament (injectables)'],
  findPh: ['اكتب اسم الدوا أو المادة الفعالة، عربي أو إنجليزي', 'Trade name or active ingredient', 'Nom commercial ou principe actif'],
  noHit: ['مفيش حقن بالاسم ده.', 'No injection found with that name.', 'Aucun injectable trouvé avec ce nom.'],
  change: ['غيّر الدوا', 'Change drug', 'Changer'],
  amp1: ['أمبول', 'ampoule', 'ampoule'],
  fromVial: ['من الفيال', 'from the vial', 'du flacon'],
  common: ['التخفيف الشائع (دوس عشان تختار)', 'Common dilution (tap to choose)', 'Dilution usuelle (touchez pour choisir)'],
  noAmt: ['التركيز مش مكتوب في اسم المنتج، اكتبه بإيدك.', 'Strength not in the product name; type it.', 'Dosage absent du nom ; saisissez-le.'],
  needDil: ['اكتب عدد الأمبولات والحجم النهائي.', 'Enter the ampoules and the final volume.', 'Saisissez les ampoules et le volume final.'],
  match: ['اتأكد إن تركيز الأمبول فوق هو نفس تركيز المنتج اللي اخترته، والسعر للأمبول الواحد.', 'Make sure the ampoule strength above matches the product you chose; the price is per ampoule.', 'Vérifiez que le dosage de l’ampoule correspond au produit choisi ; le prix est par ampoule.'],
  none: ['مش موجود في القاعدة، اكتب السعر بإيدك', 'Not in the database; type the price', 'Absent de la base ; saisissez le prix'],
  needW: ['اكتب وزن المريض.', 'Enter the patient’s weight.', 'Saisissez le poids du patient.'],
  needD: ['اكتب الجرعة أو سرعة المضخة.', 'Enter the dose or the pump rate.', 'Saisissez la dose ou le débit.'],
  usual: ['الجرعة المعتادة', 'Usual range', 'Plage habituelle'],
  high: ['⚠ السرعة دي جرعتها أعلى من المعتاد، راجعها.', '⚠ Dose above the usual range; double-check.', '⚠ Dose au-dessus de la plage habituelle ; vérifiez.'],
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
  ['vec', 2, 'Vecuronium', ['VECURONIUM BROMIDE', 'VECURONIUM'], 'mg', 4, '4 mg amp', ['mcg/kg/min'], [0.8, 1.7], 1, 12, 48, 0, ['', '', '']],
  ['rem', 1, 'Remifentanil', ['REMIFENTANIL'], 'mg', 2, '2 mg vial', ['mcg/kg/min'], [0.025, 0.25], 0.1, 1, 50, 0, ['', '', '']],
  ['eso', 4, 'Esomeprazole', ['ESOMEPRAZOLE'], 'mg', 40, '40 mg vial', ['mg/h'], [8, 8], 8, 2, 50, 0, ['8 mg/h بعد جرعة 80 mg في نزيف المعدة (لمدة 72 ساعة).', '8 mg/h after an 80 mg bolus in upper GI bleeding (72 h).', '8 mg/h après un bolus de 80 mg dans l’hémorragie digestive haute (72 h).']],
  ['hyd', 4, 'Hydrocortisone', ['HYDROCORTISONE SODIUM SUCCINATE', 'HYDROCORTISONE'], 'mg', 100, '100 mg vial', ['mg/24h'], [200, 300], 200, 2, 50, 0, ['الصدمة اللي مش بتستجيب: 200 mg في اليوم تسريب مستمر.', 'Refractory shock: 200 mg/day as a continuous infusion.', 'Choc réfractaire : 200 mg/j en perfusion continue.']],
  ['txa', 4, 'Tranexamic acid', ['TRANEXAMIC ACID'], 'mg', 500, '500 mg / 5 mL', ['mg/h'], [125, 125], 125, 2, 50, 0, ['النزيف بعد الإصابات: 1 جم على 10 دقايق وبعدين 1 جم على 8 ساعات.', 'Trauma bleeding: 1 g over 10 min, then 1 g over 8 h.', 'Hémorragie traumatique : 1 g en 10 min puis 1 g sur 8 h.']],
  ['mag', 4, 'Magnesium sulfate 10%', ['MAGNESIUM SULPHATE', 'MAGNESIUM SULFATE'], 'mg', 1000, '1 g / 10 mL', ['g/h'], [1, 2], 1, 5, 50, 0, ['تسمم الحمل: 1 جم/ساعة، وتابع ردود الفعل العصبية والتنفس والبول.', 'Pre-eclampsia: 1 g/h; monitor reflexes, breathing and urine output.', 'Prééclampsie : 1 g/h ; surveiller réflexes, respiration et diurèse.']],
];
const byId = Object.fromEntries(DR.map(d => [d[0], d]));
const DIL = {
  nor: [[8, 50], [4, 50], [16, 50]], adr: [[4, 50], [2, 50], [8, 50]], dop: [[200, 50], [400, 50]], dob: [[250, 50], [500, 50]],
  vas: [[20, 50], [40, 50]], ter: [[2, 50], [4, 50]], phe: [[10, 50], [20, 50]], mil: [[10, 50], [20, 50]], lev: [[12.5, 500], [12.5, 250]],
  mid: [[50, 50], [100, 50]], fen: [[0.5, 50], [1, 50]], mor: [[50, 50]], pro: [[400, 40], [500, 50]], dex: [[0.2, 50], [0.4, 50]],
  ket: [[500, 50]], rem: [[2, 50], [1, 50]], cis: [[50, 50], [100, 50]], atr: [[250, 50], [500, 50]], roc: [[250, 50], [500, 50]], vec: [[48, 48]],
  ntg: [[50, 50]], snp: [[50, 50]], lab: [[200, 40]], esm: [[500, 50], [2500, 250]],
  ami: [[900, 500], [300, 50]], hep: [[25000, 50]], ins: [[50, 50]], fur: [[100, 50], [200, 50]], pan: [[80, 50]], eso: [[80, 50]],
  oct: [[0.5, 50]], mag: [[5000, 50]], hyd: [[200, 50]], txa: [[1000, 50]],
};
// ampoules and final volume for a dilution, given this product's amount per ampoule
function fit([total, vol], amt, multi) {
  const conc = total / vol, n = total / amt;
  if (multi) return [+n.toPrecision(3), vol];
  if (n >= 1 - 1e-9) { const k = Math.floor(n + 1e-9); return [k, +(k * amt / conc).toFixed(1)]; }
  const v = amt / conc; return [1, v <= vol * 1.25 ? +v.toFixed(1) : vol];
}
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
  if (m) return null;
  const pc = N.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pc && vol && base !== 'U') return +pc[1] * 10 * +vol[1];
  m = N.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*' + unit + '(?![\\w.]*\\s*\\/)'));
  if (m) return +m[1] * (base === 'U' ? 1 : k(m[2]));
  return null;
}
// everything the calculator needs about one product (row index i)
function info(i) {
  const D = window.EGD_data(), r = D.rows[i], sci = D.sci[r[2]];
  const comps = sci.split('+').map(x => x.trim());
  const d = comps.length === 1 ? DR.find(x => x[3].some(y => comps[0] === y || comps[0].startsWith(y + ' '))) : null;
  const base = d ? d[4] : /\bI\.?\s?U\.?\b|\bIU\b|UNITS?\b/.test(r[0].toUpperCase()) ? 'U' : 'mg';
  const m = r[0].match(PACK), n = m ? +(m[1] || m[2]) : 1;
  return { i, name: r[0], sci, d, base, amt: amountOf(r[0], base), per: r[6] == null ? null : r[6] / n, pack: n };
}
const isInj = i => { const D = window.EGD_data(); return D.route[D.rows[i][5]] === 'INJECTION'; };
let q = '';

function render(box) {
  const D = window.EGD_data?.(); if (!D) return;
  const sel = st.sel != null ? D.rows.findIndex(r => r[0] === st.sel) : -1;
  const searchBox = `<div class="fld"><label for="iS">${esc(t('find'))}</label><input id="iS" type="search" autocomplete="off" placeholder="${esc(t('findPh'))}" value="${esc(q)}"></div><ul class="list" id="iL"></ul>`;
  if (sel < 0) {
    box.innerHTML = `<div data-noi18n>${searchBox}<p class="muted" style="font-size:13px">${esc(t('disc'))}</p></div>`;
    bindSearch(box); return;
  }
  const P = info(sel), d = P.d, key = d ? d[0] : P.sci;
  const g = (st.g ||= {})[key] ||= {}, pr = (st.p ||= {})[P.name] ||= {};
  const bu = P.base === 'U' ? 'IU' : 'mg';
  const amtNow = parseFloat(pr.a) || P.amt || (d ? d[5] : null);
  const opts = d && DIL[d[0]] && amtNow ? DIL[d[0]] : [];
  const oi = opts[g.o] ? g.o : 0;
  const [pn, pv] = opts.length ? fit(opts[oi], amtNow, d[12]) : [1, 50];
  const qty = q => bu === 'mg' && q < 1 ? `${fmt(q * 1000)} mcg` : bu === 'mg' && q >= 1000 ? `${fmt(q / 1000)} g` : `${fmt(q)} ${bu}`;
  const seen = new Set();
  const chips = opts.length ? `<div class="fld"><label>${esc(t('common'))}</label><div class="dils">${opts.map((o, k) => { const [cn, cv] = fit(o, amtNow, d[12]), sig = cn + '/' + cv; if (seen.has(sig)) return ''; seen.add(sig); return `<button class="dil${k === oi && pr.n == null ? ' on' : ''}" data-o="${k}">${d[12] ? `<b class="en">${qty(cn * amtNow)}</b> ${esc(t('fromVial'))}` : `<b class="en">${fmt(cn, 2)}</b> ${esc(t('amp1'))}`} ${esc(t('in'))} <bdi class="en">${fmt(cv, 1)} mL</bdi><br><small class="en" dir="ltr">${qty(cn * amtNow)} · ${qty(cn * amtNow / cv)}/mL</small></button>`; }).join('')}</div></div>` : '';
  const num = (id, v, extra = '') => `<input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${esc(v ?? '')}"${extra}>`;
  box.innerHTML = `<div data-noi18n>
    <div class="icuSel"><div><b class="en">${esc(P.name)}</b><br><small class="muted en">${esc(P.sci)}</small>${P.per != null ? ` · <small class="en">${fmt(P.per)} EGP / ${esc(t('amp1'))}</small>` : ''}</div><button id="iX" class="btn2">${esc(t('change'))}</button></div>
    ${chips}
    <div class="two"><div class="fld"><label for="iR">${esc(t('rate'))} <bdi dir="ltr">mL/h</bdi></label>${num('iR', g.r, ' placeholder="2" class="rateIn"')}</div>
    <div class="fld"><label for="iH">${esc(t('hours'))}</label>${num('iH', st.h ?? 24)}</div></div>
    <div class="two"><div class="fld"><label for="iN">${esc(t('nAmp'))}</label>${num('iN', pr.n ?? pn)}</div>
    <div class="fld"><label for="iV">${esc(t('vol'))}</label>${num('iV', pr.v ?? pv)}</div></div>
    <div class="two"><div class="fld"><label for="iA">${esc(t('amp'))} (${bu} ${esc(t('perAmp'))})</label>${num('iA', pr.a ?? (P.amt != null ? +P.amt.toPrecision(4) : ''))}${P.amt == null ? `<small class="warnTxt">${esc(t('noAmt'))}</small>` : ''}</div>
    <div class="fld"><label for="iC">${esc(t('price'))}</label>${num('iC', pr.c ?? (P.per != null ? +P.per.toFixed(2) : ''))}</div></div>
    ${d ? `<div class="fld"><label for="iW">${esc(t('weightOpt'))}</label>${num('iW', st.w, ' placeholder="—"')}</div>` : ''}
    <div id="iOut"></div>
    ${d && pick(d[13]) ? `<div class="note">${esc(pick(d[13]))}</div>` : ''}
    <p class="muted" style="font-size:13px">${esc(t('disc'))}</p></div>`;
  const calc = () => {
    const v_ = k => $(k) ? parseFloat($(k).value) : NaN;
    const rate = v_('iR'), h = v_('iH') || 24, a = v_('iA'), n = v_('iN'), v = v_('iV'), w = v_('iW'), price = v_('iC');
    g.r = $('iR').value; Object.assign(pr, { a: $('iA').value, c: $('iC').value });
    if ($('iW')) st.w = $('iW').value; st.h = $('iH').value; save();
    const out = $('iOut');
    const conc = a > 0 && n > 0 && v > 0 ? a * n / v : null;
    if (!(rate > 0)) { out.innerHTML = `<div class="note">${esc(t('needR'))}</div>`; return; }
    if (!(n > 0 && v > 0)) { out.innerHTML = `<div class="note">${esc(t('needDil'))}</div>`; return; }
    const mlTot = rate * h, lasts = v / rate, syr = mlTot / v;
    const multi = d ? d[12] : 0;
    const exact = mlTot * n / v;                      // ampoules actually infused
    const used = multi ? Math.ceil(exact - 1e-9) : Math.ceil(syr - 1e-9) * Math.ceil(n - 1e-9);
    const show = q => bu === 'mg' && q < 1 ? `${fmt(q * 1000)} mcg` : bu === 'mg' && q >= 1000 ? `${fmt(q / 1000)} g` : `${fmt(q)} ${bu}`;
    let doseRow = '', warn = '';
    if (d && conc && d[4] === P.base) {
      const u0 = d[7][0], [f0, needW] = U[u0];
      if (!needW || w > 0) {
        const x = rate * conc / f0(w);
        doseRow = `<tr><td>${esc(t('dose'))}</td><td class="en"><b>${fmt(x, 3)} ${u0}</b></td></tr>`;
        if (x > d[8][1] * 1.001) warn = `<p class="warnTxt">${esc(t('high'))}</p>`;
      }
    }
    out.innerHTML = `<div class="res icuRes"><div class="big">${esc(t('ampsUsed'))} <span class="en">${used}</span> ${esc(t('amps'))}</div>
      <p>${esc(t('in'))} <span class="en">${fmt(h, 0)}</span> ${esc(t('h'))} — <span class="en">${fmt(rate, 1)} mL/h</span>${price > 0 ? ` — <b class="en">${fmt(used * price)} EGP</b>` : ''}</p>${warn}
      <table class="tbl"><tbody>
      <tr><td>${esc(t('exact'))}</td><td class="en"><b>${fmt(exact, 2)}</b> ${esc(t('amps'))}</td></tr>
      <tr><td>${esc(t('lasts'))}</td><td class="en"><b>${fmt(lasts, 1)} ${esc(t('h'))}</b></td></tr>
      <tr><td>${esc(t('syr'))}</td><td class="en"><b>${Math.ceil(syr - 1e-9)}</b> <small>(${fmt(mlTot, 1)} mL)</small></td></tr>
      ${conc ? `<tr><td>${esc(t('conc'))}</td><td class="en"><b>${show(conc)}/mL</b></td></tr><tr><td>${esc(t('perHour'))}</td><td class="en"><b>${show(rate * conc)}</b></td></tr>` : ''}
      ${doseRow}
      </tbody></table></div>`;
  };
  $('iX').onclick = () => { st.sel = null; save(); render(box); setTimeout(() => $('iS')?.focus(), 0); };
  for (const i of ['iR', 'iW', 'iH', 'iC']) $(i)?.addEventListener('input', calc);
  // typing the dilution by hand overrides the common one for this product
  for (const i of ['iN', 'iV']) $(i).addEventListener('input', () => { pr.n = $('iN').value; pr.v = $('iV').value; box.querySelectorAll('.dil.on').forEach(c => c.classList.remove('on')); calc(); });
  $('iA').addEventListener('input', () => { calc(); });
  $('iA').addEventListener('change', () => { if (pr.n == null) render(box); });
  box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { g.o = +b.dataset.o; delete pr.n; delete pr.v; save(); render(box); });
  calc();
}
function bindSearch(box) {
  const list = () => {
    const L_ = $('iL'); if (!L_) return;
    const hits = q.trim() ? window.EGD_search(q, 40, isInj) : [];
    L_.innerHTML = q.trim() && !hits.length ? `<li class="muted" style="padding:10px">${esc(t('noHit'))}</li>` :
      hits.map(i => { const P = info(i); return `<li><button class="item" data-icu="${i}"><span class="nm en blk">${esc(P.name)}</span>${P.per != null ? `<span class="pill en">${fmt(P.per)} EGP</span>` : ''}<span class="ing en blk">${esc(P.sci)}</span></button></li>`; }).join('');
  };
  $('iS').addEventListener('input', e => { q = e.target.value; list(); });
  $('iL').addEventListener('click', e => { const b = e.target.closest('[data-icu]'); if (!b) return; st.sel = window.EGD_data().rows[+b.dataset.icu][0]; save(); render(box); scrollTo({ top: 0 }); });
  list();
}
addEventListener('langchange', () => { if ($('iS') || $('iR')) render($('calcBody')); });
window.ICU = { render };
}
