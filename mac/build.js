const { packager } = require('@electron/packager');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const pkg = require('./package.json');
// copy the web app (../app) into web/ so it is bundled inside the Mac app
const WEB = path.join(__dirname, 'web'), APP = path.join(__dirname, '..', 'app');
fs.rmSync(WEB, { recursive: true, force: true });
for (const f of ['index.html', 'i18n.js', 'lang', 'supplies.js', 'icu.js', 'app.js', 'manifest.json', 'version.json', 'data', 'icons', 'fonts'])
  fs.cpSync(path.join(APP, f), path.join(WEB, f), { recursive: true });
(async () => {
  for (const arch of ['arm64', 'x64']) {
    const out = await packager({ dir: '.', out: 'dist', platform: 'darwin', arch, icon: 'icon.icns', overwrite: true,
      appBundleId: 'com.mohamedmamdouh.egydrugs', appCopyright: '© 2026 Pharmacist Mohamed Mamdouh', appVersion: pkg.version, appCategoryType: 'public.app-category.medical', name: 'El-Rayes',
      ignore: [/^\/dist/, /^\/build\.js/, /^\/node_modules\/@fontsource/, /^\/icon\.png/], prune: true,
      extendInfo: { NSHumanReadableCopyright: '© 2026 Pharmacist Mohamed Mamdouh. Created 20 December 2026.', CFBundleDisplayName: 'El-Rayés', LSApplicationCategoryType: 'public.app-category.medical' } });
    // the packager writes its own values for these; set the name shown in Finder/Dock and the copyright
    const plist = path.join(__dirname, out[0], 'El-Rayes.app', 'Contents', 'Info.plist');
    const set = (x, k, v) => x.replace(new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*`), `$1${v}`);
    let p = fs.readFileSync(plist, 'utf8');
    p = set(p, 'CFBundleDisplayName', 'El-Rayés');
    p = set(p, 'NSHumanReadableCopyright', '© 2026 Pharmacist Mohamed Mamdouh. Created 20 December 2026.');
    fs.writeFileSync(plist, p);
    console.log(out);
  }
  // put the app's own files on the website (app/shell/) so installed apps can update themselves
  const SH = path.join(APP, 'shell'); fs.rmSync(SH, { recursive: true, force: true }); fs.mkdirSync(SH);
  const res = a => path.join(__dirname, 'dist', `El-Rayes-darwin-${a}`, 'El-Rayes.app', 'Contents', 'Resources');
  const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  if (hash(path.join(res('arm64'), 'app.asar')) !== hash(path.join(res('x64'), 'app.asar'))) throw new Error('app.asar differs between arm64 and x64');
  fs.copyFileSync(path.join(res('arm64'), 'app.asar'), path.join(SH, 'app.asar'));
  fs.copyFileSync(path.join(__dirname, 'icon.icns'), path.join(SH, 'icon.icns'));
  const files = ['app.asar', 'icon.icns'].map(n => ({ name: n, sha256: hash(path.join(SH, n)), size: fs.statSync(path.join(SH, n)).size }));
  fs.writeFileSync(path.join(SH, 'shell.json'), JSON.stringify({ version: pkg.version, notes: process.env.SHELL_NOTES || '', files }, null, 1));
  console.log('app files for self-update:', files.map(f => `${f.name} ${(f.size / 1e6).toFixed(1)} MB`).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
