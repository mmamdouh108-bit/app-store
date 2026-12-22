// Languages: Arabic (the text written in the app), English and French.
// Every Arabic text on screen is looked up in the dictionaries (lang/*.js and data/i18n.json)
// and replaced with its translation; the Arabic original is kept so switching back is instant.
{
const AR = /[\u0600-\u06FF]/;
const NUM = /\d+(?:[.,]\d+)*/g;
const LANGS = ['ar', 'en', 'fr'];
let lang = (() => { try { const v = JSON.parse(localStorage.getItem('egd_lang')); return LANGS.includes(v) ? v : 'ar'; } catch { return 'ar'; } })();
const exact = new Map(), tmpl = new Map(), pats = [];
const missing = new Set();
const clean = s => s.replace(/\s+/g, ' ').trim();
// leading bullets/icons ("• ", "⚠ ", "🫘 ") stay as they are; the words after them are translated
const split = s => { const m = s.match(/^([^\p{L}\p{N}«("]*)([\s\S]*?)(\s*)$/u); return [m[1], m[2], m[3]]; };

function add(rows) {
  for (const [ar, en, fr] of rows) {
    if (!ar) continue;
    const k = clean(ar), v = {en, fr};
    if (k.includes('{s}')) {
      const esc = k.split('{s}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(NUM, '\\d+(?:[.,]\\d+)*'));
      pats.push([new RegExp('^' + esc.join('([\\s\\S]+?)') + '$'), v]);
      continue;
    }
    exact.set(k, v);
    const nk = (k.match(NUM) || []).length;
    if (nk) tmpl.set(k.replace(NUM, '#'), {v, n: nk});
  }
}
function fill(s, nums) { let n = 0; return s.replace(NUM, () => nums[n++] ?? ''); }
function look(core) {
  const k = clean(core);
  const e = exact.get(k); if (e) return e[lang] ?? null;
  const nums = k.match(NUM);
  if (nums) {
    const t = tmpl.get(k.replace(NUM, '#'));
    if (t && t.v[lang] != null) { const c = (t.v[lang].match(NUM) || []).length; if (c === t.n) return fill(t.v[lang], nums); }
  }
  for (const [re, v] of pats) {
    const m = k.match(re);
    if (m && v[lang] != null) { let i = 1; return v[lang].replace(/\{s\}/g, () => tr(m[i++] || '')); }
  }
  return null;
}
// translate one text; Arabic in, the current language out (unchanged when there is no translation)
function tr(text) {
  if (lang === 'ar' || text == null) return text;
  text = String(text);
  if (!AR.test(text)) return text;
  const ws = text.match(/^(\s*)[\s\S]*?(\s*)$/);
  const whole = look(text); if (whole != null) return ws[1] + whole + ws[2];
  const [pre, core, post] = split(text);
  const r = look(core);
  if (r != null) return pre.replace(/،/g, ',') + r + post;
  // a line of several sentences or a list joined with " / "
  if (core.includes(' / ')) { const parts = core.split(' / ').map(p => look(p)); if (parts.every(p => p != null)) return pre.replace(/،/g, ',') + parts.join(' / ') + post; }
  missing.add(clean(core));
  return text;
}

// ---------- the page ----------
const orig = new WeakMap(), wrote = new WeakMap();
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
let busy = false;
function doText(n) {
  const pn = n.parentNode;
  if (!pn || /^(SCRIPT|STYLE)$/.test(pn.nodeName) || pn.closest?.('.arn,#dAr,[data-noi18n]')) return;   // Arabic drug names stay as they are (hidden in en/fr)
  if (wrote.get(n) !== n.data) orig.set(n, n.data);      // the app wrote new text: that is the new original
  const base = orig.get(n) ?? n.data;
  if (!AR.test(base)) return;
  const out = tr(base);
  if (out !== n.data) { n.data = out; }
  wrote.set(n, n.data);
}
function doAttrs(el) {
  let o = orig.get(el); if (!o) orig.set(el, o = {});
  let w = wrote.get(el); if (!w) wrote.set(el, w = {});
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const cur = el.getAttribute(a);
    if (w[a] !== cur) o[a] = cur;
    if (!AR.test(o[a] || '')) continue;
    const out = tr(o[a]);
    if (out !== cur) el.setAttribute(a, out);
    w[a] = out;
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1) return;
  doAttrs(root);
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = it.nextNode(); n; n = it.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
const mo = new MutationObserver(list => {
  if (busy) return; busy = true;
  try {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
    }
  } finally { mo.takeRecords(); busy = false; }
});
function setDir() {
  const h = document.documentElement;
  h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  lang = l; try { localStorage.setItem('egd_lang', JSON.stringify(l)); } catch {}
  setDir();
  busy = true; try { walk(document.body); } finally { mo.takeRecords(); busy = false; }
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  dispatchEvent(new CustomEvent('langchange', {detail: lang}));
}
setDir();
function start() {
  busy = true; try { walk(document.body); } finally { busy = false; }
  mo.observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
}
window.I18N = {add, tr, setLang, start, get lang() { return lang; }, missing,
  refresh() { busy = true; try { walk(document.body); } finally { mo.takeRecords(); busy = false; } }};
window.t = tr;
}
