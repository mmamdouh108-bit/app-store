# Presentation sheet: each mark as an app icon and as a logo lockup with the wordmark.
import re
W, H = 2400, 1360
def inner(f):
    s = open(f).read(); return s[s.index('>') + 1:s.rindex('</svg>')]
out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="#f4f7f6"/>']
for i, m in enumerate(['M1', 'M2', 'M3', 'M4']):
    x = 60 + i * 585
    out.append(f'<svg x="{x + 52}" y="60" width="420" height="420" viewBox="0 0 1024 1024">{inner(m + ".svg")}</svg>')
    # lockup card
    out.append(f'<rect x="{x}" y="540" width="525" height="560" rx="36" fill="#fff"/>')
    out.append(f'<svg x="{x + 172}" y="590" width="180" height="180" viewBox="0 0 1024 1024">{inner(m + ".svg")}</svg>')
    out.append(f'<text x="{x + 262}" y="900" text-anchor="middle" font-family="DS" font-weight="700" font-size="104" fill="#0b4f4a">El-Rayés</text>')
    out.append(f'<text x="{x + 262}" y="975" text-anchor="middle" font-family="PF" font-weight="700" font-size="26" letter-spacing="7" fill="#0f766e">EGYPTIAN DRUG BOOK</text>')
    out.append(f'<circle cx="{x + 262}" cy="1200" r="44" fill="#0f766e"/><text x="{x + 262}" y="1220" text-anchor="middle" font-family="PF" font-weight="700" font-size="56" fill="#fff">{i + 1}</text>')
out.append('</svg>')
open('sheet.svg', 'w').write(''.join(out))
