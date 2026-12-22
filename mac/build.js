const { packager } = require('@electron/packager');
const fs = require('fs'), path = require('path');
// copy the web app (../app) into web/ so it is bundled inside the Mac app
const WEB = path.join(__dirname, 'web'), APP = path.join(__dirname, '..', 'app');
fs.rmSync(WEB, { recursive: true, force: true });
for (const f of ['index.html', 'app.js', 'manifest.json', 'version.json', 'data', 'icons', 'fonts'])
  fs.cpSync(path.join(APP, f), path.join(WEB, f), { recursive: true });
(async () => {
  for (const arch of ['arm64', 'x64']) {
    const out = await packager({ dir: '.', out: 'dist', platform: 'darwin', arch, icon: 'icon.icns', overwrite: true,
      appBundleId: 'com.mohamedmamdouh.egydrugs', appCopyright: '© 2026 Pharmacist Mohamed Mamdouh', appVersion: '1.0.0', appCategoryType: 'public.app-category.medical', name: 'El-Rayés',
      ignore: [/^\/dist/, /^\/build\.js/, /^\/node_modules\/@fontsource/, /^\/icon\.png/], prune: true,
      extendInfo: { NSHumanReadableCopyright: '© 2026 Pharmacist Mohamed Mamdouh. Created 20 December 2026.', CFBundleDisplayName: 'El-Rayés', LSApplicationCategoryType: 'public.app-category.medical' } });
    console.log(out);
  }
})().catch(e => { console.error(e); process.exit(1); });
