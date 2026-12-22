# Builds logo concepts 5-8. The cup-and-snake line drawing is taken from concept A (1).
import math, re
A = open('A.svg').read()
DEFS = open('defs.inc').read() + '<linearGradient id="goldU" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="800"><stop offset="0" stop-color="#fdebb3"/><stop offset=".5" stop-color="#e2b65e"/><stop offset="1" stop-color="#a8762a"/></linearGradient>'
mark = A[A.index('<g fill="none" stroke="url(#goldU)"'):A.index('<text ')]

def M(bg, snake='#fff3d0', cup='url(#goldU)'):
    m = mark.replace('#0b5d53', bg).replace('#fff3d0', snake).replace('url(#goldU)', cup)
    return m

def svg(body, extra=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>{DEFS}{extra}</defs>{body}</svg>'

def place(m, cx, cy, s):  # the mark's own centre is about (512, 490)
    return f'<g transform="translate({cx} {cy}) scale({s}) translate(-512 -490)">{m}</g>'

# 5: capsule + serpent, light and modern
cap = '''<g transform="rotate(-38 512 470)">
<rect x="262" y="372" width="500" height="196" rx="98" fill="#0f766e"/>
<path d="M512 372 H664 A98 98 0 0 1 664 568 H512 Z" fill="url(#goldH)"/>
<rect x="290" y="398" width="200" height="34" rx="17" fill="#fff" opacity=".18"/>
</g>'''
snake5 = '''<g fill="none" stroke-linecap="round">
<path d="M330 760 C420 760 430 680 380 640 C330 600 360 540 440 540 C540 540 560 470 500 430 C440 390 470 320 560 300 C640 282 690 300 720 330" stroke="#fdf8ee" stroke-width="46"/>
<path d="M330 760 C420 760 430 680 380 640 C330 600 360 540 440 540 C540 540 560 470 500 430 C440 390 470 320 560 300 C640 282 690 300 720 330" stroke="#0b3b37" stroke-width="30"/>
</g>
<g transform="translate(730 342) rotate(40)"><ellipse rx="40" ry="27" fill="#0b3b37"/><circle cx="10" cy="-9" r="6" fill="#fdf8ee"/><path d="M39 0 L62 0 M62 0 L72 -8 M62 0 L72 8" stroke="#ff7a59" stroke-width="5" stroke-linecap="round" fill="none"/></g>'''
open('E.svg','w').write(svg(f'''<rect width="1024" height="1024" rx="230" fill="#fdf8ee"/>
<circle cx="512" cy="470" r="330" fill="#f3ead6"/>{cap}{snake5}
<text x="512" y="905" text-anchor="middle" font-family="PF" font-weight="700" font-size="120" fill="#0b3b37" letter-spacing="2">El-Rayés</text>'''))

# 6: Arabic wordmark
open('F.svg','w').write(svg(f'''<rect width="1024" height="1024" rx="230" fill="url(#emer)"/>
{place(M('#0c5e54'), 512, 300, .5)}
<text x="512" y="700" text-anchor="middle" font-family="PA" font-weight="700" font-size="250" fill="#fff8e6">الريّس</text>
<path d="M300 770 H724" stroke="url(#goldH)" stroke-width="4"/>
<text x="512" y="850" text-anchor="middle" font-family="PF" font-weight="700" font-size="58" fill="url(#goldH)" letter-spacing="10">EL-RAYÉS</text>'''))

# 7: shield crest with laurels and ribbon
def laurel(side):
    # a branch that curves up beside the shield, with leaves on both sides of the stem
    p0, p1, p2 = (420, 830), (210, 760), (232, 380)
    if side > 0: p0, p1, p2 = [(1024 - x, y) for x, y in (p0, p1, p2)]
    out = [f'<path d="M{p0[0]} {p0[1]} Q{p1[0]} {p1[1]} {p2[0]} {p2[1]}" fill="none" stroke="url(#goldU)" stroke-width="6" stroke-linecap="round"/>']
    for i in range(1, 10):
        t = i / 10
        x = (1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0]; y = (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]
        dx = 2*(1-t)*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0]); dy = 2*(1-t)*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1])
        a = math.degrees(math.atan2(dy, dx))
        for k in (-1, 1):
            la = a + k * 38
            lx = x + 24 * math.cos(math.radians(la)); ly = y + 24 * math.sin(math.radians(la))
            out.append(f'<ellipse cx="{lx:.1f}" cy="{ly:.1f}" rx="28" ry="11" transform="rotate({la:.1f} {lx:.1f} {ly:.1f})"/>')
    return ''.join(out)
shield = 'M512 168 L744 236 V470 C744 640 640 740 512 800 C384 740 280 640 280 470 V236 Z'
open('G.svg','w').write(svg(f'''<rect width="1024" height="1024" rx="230" fill="url(#emer)"/>
<g fill="url(#goldH)" opacity=".9">{laurel(-1)}{laurel(1)}</g>
<path d="{shield}" fill="#063f39" stroke="url(#goldU)" stroke-width="16" stroke-linejoin="round"/>
<path d="{shield}" fill="none" stroke="url(#goldU)" stroke-width="3" transform="translate(512 484) scale(.9) translate(-512 -484)"/>
{place(M('#063f39'), 512, 470, .62)}
<path d="M250 790 L300 760 H724 L774 790 L724 820 H300 Z" fill="url(#goldH)"/>
<path d="M300 760 L270 742 L250 790 M724 760 L754 742 L774 790" fill="#a8762a"/>
<text x="512" y="805" text-anchor="middle" font-family="PF" font-weight="700" font-size="50" fill="#063f39" letter-spacing="8">EL-RAYÉS</text>
<text x="512" y="920" text-anchor="middle" font-family="PF" font-weight="700" font-size="40" fill="url(#goldH)" letter-spacing="7">EGYPTIAN DRUG BOOK</text>''',
 ''))

# 8: benzene ring (chemistry) around the cup and snake
cx, cy, R = 512, 452, 300
pts = [(cx + R * math.sin(math.radians(a)), cy - R * math.cos(math.radians(a))) for a in range(0, 360, 60)]
hexp = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'
dots = ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="16" fill="url(#goldH)"/>' for x, y in pts)
open('H.svg','w').write(svg(f'''<rect width="1024" height="1024" rx="230" fill="#0a2f3a"/>
<rect width="1024" height="1024" rx="230" fill="url(#emer)" opacity=".55"/>
<path d="{hexp}" fill="none" stroke="url(#goldU)" stroke-width="18" stroke-linejoin="round"/>
<circle cx="{cx}" cy="{cy}" r="215" fill="none" stroke="url(#goldU)" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>
{dots}
{place(M('#0b4a4a'), 512, 462, .56)}
<text x="512" y="910" text-anchor="middle" font-family="PF" font-weight="700" font-size="110" fill="url(#gold)" letter-spacing="3">El-Rayés</text>'''))
print('ok')
