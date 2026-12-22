# El-Rayés — دليل الأدوية المصري

Egyptian drug guide by **Pharmacist Mohamed Mamdouh** (created 20 December 2026).
Works offline on iPhone (installed from Safari) and on macOS (desktop app).

Hosted app: https://mmamdouh108-bit.github.io/app-store/ (GitHub Pages, deployed by `.github/workflows/pages.yml` on every push to `main` that changes `app/`).

## Folders
- `app/` — the app itself (static files: HTML, JS, data). Host it over HTTPS (for example GitHub Pages) and it installs on iPhone with Safari → Share → Add to Home Screen.
- `build/` — data sources and `build.py`, which produces `app/data/*.json` and `app/version.json`.
- `mac/` — the macOS app (Electron). It bundles `app/` and updates itself from the hosted copy.
- `logo/` — the El-Rayés logo (SVG sources and PNG sizes).

## Updating the data
1. Replace `build/egyptian-drugs.csv` with the newer copy from github.com/karem505/egyptian-drug-database (`data/egyptian-drugs.csv`).
2. Edit the text files in `build/` if needed (monographs, interactions, extras…).
3. `python3 build/build.py 2027.01.15 "release notes"` (needs `rdkit` for the chemical structures).
4. Upload `app/` again. Installed iPhone apps show the update banner; the Mac app downloads the update and shows a notification.

## Building the Mac app
```
cd mac
npm install
node build.js        # makes mac/dist/El-Rayés-darwin-arm64 and -x64
```
Set `updateUrl` in `mac/package.json` to the hosted address of `app/` (ending with `/`) so the Mac app can update itself.

## Logo
`node logo/render.js 1024` renders `logo/logo.svg` to PNG (uses Playwright). `SVG=logo/mac.svg OUT=logo/mac- node logo/render.js 1024` for the macOS icon.

Drug names and prices: Egyptian Drug Database (CC0).
