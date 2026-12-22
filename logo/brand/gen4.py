# El-Rayés brand marks: simple geometric symbols, one idea each, flat colours.
import math
TEAL, DEEP, CORAL, CREAM = '#0f766e', '#0b4f4a', '#ff7a59', '#fff8ec'
BG = f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#139488"/><stop offset="1" stop-color="{DEEP}"/></linearGradient>'

def icon(body, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>{BG}{defs}</defs>'
            f'<rect width="1024" height="1024" rx="230" fill="url(#bg)"/>{body}</svg>')

# 1. Serpent capsule: the seam between the two halves of a capsule is a snake (negative space)
S = 'M-60 170 C 90 80 -96 -10 10 -60'
cap = 'M-170 -136 H170 A136 136 0 0 1 170 136 H-170 A136 136 0 0 1 -170 -136 Z'
m1 = f'''<g transform="translate(512 512) rotate(-40)">
<path d="{cap}" fill="{CREAM}"/>
<path d="{S} C 50 -96 70 -140 64 -190 L 420 -190 L 420 190 L -60 190 Z" fill="{CORAL}" clip-path="url(#capc)"/>
<path d="{S}" fill="none" stroke="#0f7a71" stroke-width="40" stroke-linecap="round" clip-path="url(#capc)"/>
<g transform="translate(14 -64) rotate(-58)"><path d="M-24 -36 C 22 -40 62 -18 66 0 C 62 18 22 40 -24 36 Z" fill="#0f7a71"/><circle cx="24" cy="-11" r="8" fill="{CREAM}"/></g>
</g>'''
open('M1.svg', 'w').write(icon(m1, f'<clipPath id="capc"><path d="{cap}" transform="translate(0 0)"/></clipPath>'))

# 2. R monogram whose leg is a snake
m2 = f'''<g fill="none" stroke="{CREAM}" stroke-width="74" stroke-linecap="round" stroke-linejoin="round">
<path d="M372 780 V250 H538 A146 146 0 0 1 538 542 H372"/>
<path d="M470 542 C 560 560 612 612 580 672 C 548 732 588 786 662 772"/>
</g>
<g transform="translate(680 766) rotate(-18)"><path d="M-30 -40 C 20 -46 66 -20 70 0 C 66 20 20 46 -30 40 Z" fill="{CREAM}"/><circle cx="26" cy="-12" r="9" fill="{DEEP}"/>
<path d="M68 0 H100 M100 0 L114 -12 M100 0 L114 12" stroke="{CORAL}" stroke-width="8" stroke-linecap="round" fill="none"/></g>'''
open('M2.svg', 'w').write(icon(m2))

# 3. The cup's bowl IS the snake; coral medicine inside
m3 = f'''<path d="M348 430 H676 A164 164 0 0 1 348 430 Z" fill="{CORAL}"/>
<g fill="none" stroke="{CREAM}" stroke-linecap="round">
<path d="M712 392 A200 200 0 0 1 312 392 C 304 330 330 278 392 270 C 444 264 476 296 486 330" stroke-width="54"/>
</g>
<path d="M724 392 A12 12 0 0 1 700 392" fill="{CREAM}"/>
<g transform="translate(494 352) rotate(68)"><path d="M-26 -34 C 18 -40 58 -18 62 0 C 58 18 18 40 -26 34 Z" fill="{CREAM}"/><circle cx="22" cy="-11" r="8" fill="{DEEP}"/>
<path d="M60 0 H88 M88 0 L100 -10 M88 0 L100 10" stroke="{CORAL}" stroke-width="7" stroke-linecap="round" fill="none"/></g>
<rect x="484" y="590" width="56" height="140" rx="10" fill="{CREAM}"/>
<rect x="392" y="722" width="240" height="52" rx="26" fill="{CREAM}"/>'''
open('M3.svg', 'w').write(icon(m3))

# 4. A snake forming a ring around a capsule
def arcpt(a, r=300): return (512 + r*math.cos(math.radians(a)), 512 + r*math.sin(math.radians(a)))
a0, a1 = -62, 262                      # head end .. tail end (clockwise)
pts = [arcpt(a0 + (a1-a0)*i/120) for i in range(121)]
L, R = [], []
for i, (x, y) in enumerate(pts):
    t = i / 120; w = 62 - 50*t**1.4    # tapers to the tail
    nx, ny = (x-512)/300, (y-512)/300
    L.append((x+nx*w/2, y+ny*w/2)); R.append((x-nx*w/2, y-ny*w/2))
ring = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in L + R[::-1]) + ' Z'
hx, hy = arcpt(a0)
m4 = f'''<path d="{ring}" fill="{CREAM}"/>
<g transform="translate({hx:.1f} {hy:.1f}) rotate({a0-90}) translate(4 0)"><path d="M-30 -40 C 20 -46 66 -20 70 0 C 66 20 20 46 -30 40 Z" fill="{CREAM}"/><circle cx="24" cy="-13" r="9" fill="{DEEP}"/>
<path d="M68 0 H98 M98 0 L111 -11 M98 0 L111 11" stroke="{CORAL}" stroke-width="8" stroke-linecap="round" fill="none"/></g>
<g transform="translate(512 520) rotate(-40)">
<path d="M0 -78 H-92 A78 78 0 0 0 -92 78 H0 Z" fill="{CREAM}"/><path d="M0 -78 H92 A78 78 0 0 1 92 78 H0 Z" fill="{CORAL}"/></g>'''
open('M4.svg', 'w').write(icon(m4))
print('ok')
