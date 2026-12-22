// El-Rayés desktop app (macOS).
// Shows the same web app from bundled files, so it works with no internet.
// When online it checks the hosted copy for a newer version, downloads it in the background,
// then shows a macOS notification; the new version opens on the next reload.
const { app, BrowserWindow, protocol, shell, Menu, Notification, net, ipcMain } = require('electron');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const pkg = require('./package.json');
const REMOTE = (process.env.EGD_UPDATE_URL || pkg.updateUrl || '').replace(/\/?$/, '/');   // hosted copy of the web app, e.g. https://user.github.io/repo/
const BUNDLED = path.join(__dirname, 'web');
const DATA = path.join(app.getPath('userData'), 'web');          // downloaded updates live here
const NEXT = DATA + '-next';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

let win = null;
let ready = null;          // remote version.json once its files are downloaded
let busy = false;
let wasOnline = null;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);

const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
// "2026.12.21-3" -> [2026,12,21,3]; true when a is newer than b
function newer(a, b) {
  const x = String(a || '').split(/\D+/).map(Number), y = String(b || '').split(/\D+/).map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}
// the folder the app runs from: the downloaded update if it is newer than the bundled files
function root() {
  const d = readJSON(path.join(DATA, 'version.json')), b = readJSON(path.join(BUNDLED, 'version.json'));
  return d && newer(d.version, b && b.version) ? DATA : BUNDLED;
}
const current = () => readJSON(path.join(root(), 'version.json')) || {};

async function getRemote() {
  if (!/^https:\/\/|^http:\/\/localhost[:/]/.test(REMOTE)) return null;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await net.fetch(REMOTE + 'version.json?t=' + Date.now(), { signal: ctl.signal, cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}

async function download(v) {
  const files = Array.isArray(v.files) && v.files.length ? v.files : null;
  if (!files) return false;
  fs.rmSync(NEXT, { recursive: true, force: true });
  for (const f of files) {
    if (f.includes('..')) return false;
    const r = await net.fetch(REMOTE + encodeURI(f) + '?v=' + encodeURIComponent(v.version), { cache: 'no-store' });
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    if (f.endsWith('.json')) JSON.parse(buf.toString('utf8'));   // refuse a broken data file
    fs.mkdirSync(path.dirname(path.join(NEXT, f)), { recursive: true });
    fs.writeFileSync(path.join(NEXT, f), buf);
  }
  fs.writeFileSync(path.join(NEXT, 'version.json'), JSON.stringify(v));
  fs.rmSync(DATA, { recursive: true, force: true });
  fs.renameSync(NEXT, DATA);
  return true;
}

async function checkForUpdate() {
  checkForShellUpdate();
  if (busy) return; busy = true;
  try {
    const v = await getRemote();
    if (!v || !newer(v.version, current().version)) return;
    if (await download(v)) {
      ready = v;
      notify(v);
      win?.webContents.executeJavaScript('typeof checkUpdate === "function" && checkUpdate(false)').catch(() => {});
    }
  } catch (e) { console.error('update failed', e); fs.rmSync(NEXT, { recursive: true, force: true }); }
  finally { busy = false; }
}

function notify(v) {
  if (!Notification.isSupported()) return;
  const m = MSG.update[uiLang];
  const n = new Notification({
    title: m[0],
    body: (uiLang === 'ar' ? (v.notes || 'أدوية وأسعار جديدة') + '\n' : '') + m[1],
    silent: false
  });
  n.on('click', () => { if (!win) createWindow(); else { win.show(); win.reload(); } });
  n.show();
}

// macOS voices: the first installed voice for a language (ar_, en_, fr_), if any
const voices = {};
function findVoice(lang, cb) {
  if (lang in voices) return cb(voices[lang]);
  execFile('say', ['-v', '?'], (err, out) => {
    const line = !err && String(out).split('\n').find(l => new RegExp(`\\s${lang}[_-]`).test(l));
    voices[lang] = line ? line.split(/\s{2,}/)[0].trim() : null;
    cb(voices[lang]);
  });
}
let uiLang = 'ar';                  // the language chosen in the app (sent by the page)
// speak: Arabic text with an Arabic voice when there is one, otherwise the English/French text
function ipcSay(ar, text, lang) {
  if (process.platform !== 'darwin') return;
  lang = lang || 'ar';
  const speak = (v, t) => execFile('say', v ? ['-v', v, t.slice(0, 240)] : [t.slice(0, 240)], () => {});
  if (lang === 'ar') return findVoice('ar', v => v && ar ? speak(v, ar) : findVoice('en', e => speak(e, text)));
  findVoice(lang, v => speak(v, text));
}
ipcMain.on('say', (_e, ar, text, lang) => ipcSay(String(ar || ''), String(text || ''), ['ar', 'en', 'fr'].includes(lang) ? lang : 'ar'));
ipcMain.on('lang', (_e, l) => { if (['ar', 'en', 'fr'].includes(l)) uiLang = l; });
const MSG = {
  ready: { ar: ['El-Rayés — نسخة جديدة من البرنامج', 'دوس هنا عشان يفتح من جديد بالنسخة الجديدة', 'فيه نسخة جديدة من برنامج الريّس. دوس على التنبيه عشان يفتح من جديد.'],
           en: ['El-Rayés — new app version', 'Click here to restart with the new version', 'A new version of El-Rayes is ready. Click the notification to restart.'],
           fr: ['El-Rayés — nouvelle version', 'Cliquez ici pour redémarrer avec la nouvelle version', 'Une nouvelle version d’El-Rayés est prête. Cliquez sur la notification pour redémarrer.'] },
  update: { ar: ['El-Rayés — فيه تحديث جديد', 'دوس هنا عشان تفتح النسخة الجديدة'],
            en: ['El-Rayés — new update', 'Click here to open the new version'],
            fr: ['El-Rayés — nouvelle mise à jour', 'Cliquez ici pour ouvrir la nouvelle version'] }
};


// ---------- updating the app itself (icon, voice, built-in files) ----------
// The hosted copy has shell/shell.json listing the newest app files (app.asar, the icon) with their sha256.
// When it is newer than this app, they are downloaded, checked, and swapped into the app bundle;
// the bundle is re-signed (ad hoc) and the app restarts into the new version.
let shellReady = false;
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const run = (cmd, args) => new Promise(res => execFile(cmd, args, err => res(!err)));

async function checkForShellUpdate() {
  const TEST = process.env.EGD_TEST_RESOURCES;             // for testing on a copy of the app's files
  if (!TEST && (!app.isPackaged || process.platform !== 'darwin' || !/^https:\/\//.test(REMOTE))) return;
  if (shellReady) return;
  try {
    const r = await net.fetch(REMOTE + 'shell/shell.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const info = await r.json();
    if (!newer(info.version, pkg.version) || !Array.isArray(info.files)) return;
    const res = TEST || process.resourcesPath;               // .../El-Rayes.app/Contents/Resources
    const bundle = path.resolve(res, '..', '..');
    const targets = { 'app.asar': path.join(res, 'app.asar'), 'icon.icns': path.join(res, 'electron.icns') };
    const got = [];
    for (const f of info.files) {
      if (!targets[f.name]) continue;
      const d = await net.fetch(REMOTE + 'shell/' + f.name + '?v=' + encodeURIComponent(info.version), { cache: 'no-store' });
      if (!d.ok) return;
      const buf = Buffer.from(await d.arrayBuffer());
      if (sha256(buf) !== f.sha256) return;                  // refuse a damaged download
      got.push([targets[f.name], buf]);
    }
    if (!got.length) return;
    for (const [dest, buf] of got) {                         // write next to the file, then swap in one step
      fs.writeFileSync(dest + '.new', buf);
      fs.renameSync(dest + '.new', dest);
    }
    await run('codesign', ['--force', '--deep', '--sign', '-', bundle]);
    await run('touch', [bundle]);                            // makes Finder and the Dock pick up the new icon
    await run('/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister', ['-f', bundle]);
    shellReady = true;
    if (Notification.isSupported()) {
      const m = MSG.ready[uiLang];
      const n = new Notification({ title: m[0], body: (uiLang === 'ar' && info.notes ? info.notes + '\n' : '') + m[1] });
      n.on('click', () => { app.relaunch(); app.exit(0); });
      n.show();
    }
    ipcSay(MSG.ready.ar[2], MSG.ready[uiLang][2], uiLang);
  } catch (e) {
    console.error('app update failed', e);
  }
}

// check when the app opens, every 30 minutes, and right after the Mac reconnects to the internet
function watchConnection() {
  setInterval(() => {
    const on = net.isOnline();
    if (on && wasOnline === false) checkForUpdate();
    wasOnline = on;
  }, 20 * 1000);
  setInterval(checkForUpdate, 30 * 60 * 1000);
  setTimeout(checkForUpdate, 4000);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 820, minWidth: 380, minHeight: 600,
    title: 'El-Rayés', backgroundColor: '#0b2545',
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') }
  });
  win.loadURL('app://local/index.html');
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); shell.openExternal(url); } });
}

app.whenReady().then(() => {
  protocol.handle('app', req => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p === '/' || p === '') p = '/index.html';
    // the page asks for version.json to decide whether to show its "update" banner:
    // answer with the downloaded update once it is ready, so the banner's reload opens it
    if (p === '/version.json' && ready && newer(ready.version, current().version))
      return new Response(JSON.stringify(ready), { headers: { 'content-type': 'application/json' } });
    const base = root();
    const file = path.normalize(path.join(base, p));
    if (!file.startsWith(base) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
    return new Response(fs.readFileSync(file), { headers: { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
  app.setAboutPanelOptions({ applicationName: 'El-Rayés Egyptian Drug Book', applicationVersion: pkg.version, copyright: '© 2026 Pharmacist Mohamed Mamdouh\nتاريخ الإنشاء: 20 December 2026', credits: 'فكرة وإعداد: د. محمد ممدوح' });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu', label: 'El-Rayés', submenu: [{ role: 'about' }, { label: 'دوّر على تحديث', click: () => checkForUpdate() }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { type: 'separator' }, { role: 'quit' }] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' }
  ]));
  createWindow();
  watchConnection();
  app.on('activate', () => { if (!win) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
