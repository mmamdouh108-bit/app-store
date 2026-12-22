const { chromium } = require('playwright'); const fs = require('fs');
const dir = __dirname + '/'; const svg = fs.readFileSync(process.env.SVG || dir + 'logo.svg', 'utf8');
const font = fs.readFileSync(dir + 'pf700.woff2').toString('base64');
const fontAr = fs.readFileSync(dir + '../app/fonts/plex-ar-700.woff2').toString('base64');
const sizes = process.argv.slice(2).map(Number);
(async () => { const b = await chromium.launch();
 for (const s of sizes) { const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.setContent(`<style>@font-face{font-family:PF;font-weight:700;src:url(data:font/woff2;base64,${font})}@font-face{font-family:PA;font-weight:700;src:url(data:font/woff2;base64,${fontAr})}html,body{margin:0;background:transparent}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`);
  await p.evaluate(() => Promise.all([document.fonts.load('700 100px PF'), document.fonts.load('700 100px PA', 'الريّس')])); await p.waitForTimeout(150);
  await p.screenshot({ path: (process.env.OUT || dir + 'out-') + s + '.png', omitBackground: true }); await p.close(); }
 await b.close(); })();
