// Medical supplies & cath-lab study guide. Texts come in data/supplies.json as [ar, en, fr].
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L = () => ({ ar: 0, en: 1, fr: 2 })[window.I18N?.lang] ?? 0;
const pick = x => Array.isArray(x) ? x[L()] : x;
const UI = {
  title: ['المستلزمات الطبية', 'Medical supplies', 'Fournitures médicales'],
  sub: ['خيوط، قساطر، لزق جراحي، ضمادات، أجهزة، ودليل قسطرة القلب والأوعية.', 'Sutures, catheters, surgical glue, dressings, devices, and a cardiac & vascular cath-lab guide.', 'Fils, sondes, colles chirurgicales, pansements, appareils, et un guide de cathétérisme cardiaque et vasculaire.'],
  back: ['رجوع', 'Back', 'Retour'],
  items: ['عنصر', 'items', 'éléments'],
  guide: ['شرح ومقارنة', 'Guide', 'Guide'],
  study: ['للمذاكرة', 'Study', 'Étude'],
  price: ['سعرك', 'Your price', 'Votre prix'],
  priceHint: ['اكتب السعر اللي بتبيع بيه، وبيتحفظ على الجهاز ده.', 'Type the price you sell at; it is saved on this device.', 'Saisissez votre prix de vente ; il est enregistré sur cet appareil.'],
  ref: ['السعر المرجعي', 'Reference price', 'Prix de référence'],
  egp: ['ج.م', 'EGP', 'EGP'],
  maker: ['الشركة', 'Maker', 'Fabricant'],
  found: ['من المستلزمات', 'In medical supplies', 'Dans les fournitures'],
  note: ['معلومات تعليمية عامة. اتبع تعليمات الشركة وبروتوكول المكان اللي بتشتغل فيه.', 'General educational information. Follow the maker’s instructions and your local protocol.', 'Information éducative générale. Suivez les instructions du fabricant et le protocole local.'],
};
const u = k => UI[k][L()];
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0300-\u036f]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ؤ]/g, 'و').replace(/[ئ]/g, 'ي')
  .replace(/[^\p{L}\p{N}.]+/gu, ' ').trim();
const flat = x => Array.isArray(x) ? x.join(' ') : (x || '');
const PKEY = 'egd_supPrice';
const prices = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { return {}; } };

let S = null, byId = new Map(), hay = [], view = { sec: null, item: null };
try { view = JSON.parse(localStorage.getItem('egd_supView')) || view; } catch {}
const saveView = () => localStorage.setItem('egd_supView', JSON.stringify(view));

function load(data) {
  S = data; byId.clear(); hay = [];
  for (const sec of S.sections) for (const it of sec.items) {
    byId.set(it.id, { it, sec });
    hay.push([it.id, norm([flat(it.name), flat(it.kind), (it.alias || []).join(' '), it.maker || ''].join(' ')), norm(flat(sec.name))]);
  }
  render();
}
function search(q, limit = 5) {
  const n = norm(q); if (!S || n.length < 2) return [];
  const words = n.split(' '), a = [], b = [];
  for (const [id, h, sh] of hay) {
    if (words.every(w => h.includes(w))) (h.split(' ').some(t => t.startsWith(words[0])) ? a : b).push(id);
    else if (words.every(w => sh.includes(w))) b.push(id);
  }
  return a.concat(b).slice(0, limit);
}
function searchHTML(q) {
  const ids = search(q); if (!ids.length) return '';
  return `<li data-noi18n><div class="card supHit"><div class="label" style="margin:0 0 6px">🩺 ${esc(u('found'))}</div>${ids.map(id => { const { it, sec } = byId.get(id);
    return `<button class="supRow" data-sup="${esc(id)}"><b>${esc(pick(it.name))}</b><span class="muted">${esc(pick(it.kind || sec.name))}</span></button>`; }).join('')}</div></li>`;
}

const cell = c => esc(pick(c));
function secHTML(s) {
  let h = `<div class="sec"><h4>${esc(pick(s.h))}</h4>`;
  if (s.p) h += `<p>${cell(s.p)}</p>`;
  if (s.table) h += `<div class="tscroll"><table class="tbl sup"><thead><tr>${s.table.head.map(c => `<th>${cell(c)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${cell(c)}</td>` : `<td><b class="nm0">${cell(c)}</b></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (s.ul) h += `<ul class="supl">${s.ul.map(x => `<li>${cell(x)}</li>`).join('')}</ul>`;
  if (s.ol) h += `<ol class="supl">${s.ol.map(x => `<li>${cell(x)}</li>`).join('')}</ol>`;
  return h + '</div>';
}
function render() {
  const box = $('supBody'); if (!box) return;
  $('supTitle').textContent = u('title'); $('supSub').textContent = u('sub');
  if (!S) { box.innerHTML = ''; return; }
  const back = `<button class="btn ghost supBack" data-supback>${document.documentElement.dir === 'rtl' ? '→' : '←'} ${esc(u('back'))}</button>`;
  const entry = view.item && byId.get(view.item);
  if (entry) {
    const { it, sec } = entry, pr = prices()[it.id] ?? '';
    box.innerHTML = back + `<div class="card supItem"><div class="muted" style="font-size:13px">${esc(sec.icon)} ${esc(pick(sec.name))}</div>
      <h3>${esc(pick(it.name))}</h3>${it.kind ? `<p class="muted" style="margin:2px 0 0">${esc(pick(it.kind))}</p>` : ''}
      ${it.maker ? `<p class="muted" style="margin:4px 0 0">${esc(u('maker'))}: <span class="en">${esc(it.maker)}</span></p>` : ''}
      ${it.guide ? '' : `<div class="supPrice">${it.price != null ? `<span>${esc(u('ref'))}: <b class="en">${esc(it.price)}</b> ${esc(u('egp'))}</span>` : ''}
        <label>${esc(u('price'))} <input type="number" inputmode="decimal" min="0" step="0.5" data-price="${esc(it.id)}" value="${esc(pr)}" aria-label="${esc(u('price'))}"> ${esc(u('egp'))}</label>
        <small class="muted">${esc(u('priceHint'))}</small></div>`}
      ${it.secs.map(secHTML).join('')}</div><p class="muted" style="font-size:13px">${esc(u('note'))}</p>`;
    return;
  }
  const sec = view.sec && S.sections.find(s => s.id === view.sec);
  if (sec) {
    const P = prices();
    box.innerHTML = back + `<div class="card"><h3>${esc(sec.icon)} ${esc(pick(sec.name))}</h3><p class="muted" style="margin:4px 0 0">${esc(pick(sec.intro))}</p></div>
      <ul class="list">${sec.items.map(it => `<li><button class="supRow big" data-sup="${esc(it.id)}"><b>${esc(pick(it.name))}${it.guide ? ` <span class="tg otc">📘 ${esc(u(sec.study ? 'study' : 'guide'))}</span>` : ''}</b>
        <span class="muted">${esc(pick(it.kind || ''))}</span>${P[it.id] ? `<span class="pill en">${esc(P[it.id])} ${esc(u('egp'))}</span>` : ''}</button></li>`).join('')}</ul>`;
    return;
  }
  box.innerHTML = `<div class="supGrid">${S.sections.map(s => `<button class="supSec" data-supsec="${esc(s.id)}"><i>${esc(s.icon)}</i><b>${esc(pick(s.name))}</b><span>${esc(pick(s.intro))}</span><small>${s.items.length} ${esc(u('items'))}${s.study ? ` · 📘 ${esc(u('study'))}` : ''}</small></button>`).join('')}</div>`;
}
function open(id) { const e = byId.get(id); if (!e) return; view = { sec: e.sec.id, item: id }; saveView(); render(); scrollTo(0, 0); }
document.addEventListener('click', e => {
  const t = e.target;
  const a = t.closest('[data-sup]'); if (a) { if (!$('v-sup') || $('v-sup').classList.contains('hide')) window.EGD_show?.('sup'); open(a.dataset.sup); return; }
  const s = t.closest('[data-supsec]'); if (s) { view = { sec: s.dataset.supsec, item: null }; saveView(); render(); scrollTo(0, 0); return; }
  if (t.closest('[data-supback]')) { view = view.item ? { sec: view.sec, item: null } : { sec: null, item: null }; saveView(); render(); scrollTo(0, 0); }
});
document.addEventListener('input', e => {
  const i = e.target.closest?.('[data-price]'); if (!i) return;
  const P = prices(), v = i.value.trim();
  if (v === '' || isNaN(+v)) delete P[i.dataset.price]; else P[i.dataset.price] = +v;
  localStorage.setItem(PKEY, JSON.stringify(P));
});
addEventListener('langchange', render);
window.SUP = { load, search, searchHTML, render, open, home: () => { view = { sec: null, item: null }; saveView(); render(); } };
}
