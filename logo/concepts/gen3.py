# Logo 5 (capsule + snake) with the Dancing Script wordmark (option B), three colour designs.
# The snake is a real tapered shape (wide near the head, thin at the tail), built from a smooth path.
import math

def bez(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n):
        t = i / n
        x = (1-t)**3*p0[0] + 3*(1-t)**2*t*p1[0] + 3*(1-t)*t*t*p2[0] + t**3*p3[0]
        y = (1-t)**3*p0[1] + 3*(1-t)**2*t*p1[1] + 3*(1-t)*t*t*p2[1] + t**3*p3[1]
        out.append((x, y))
    return out

# snake centre line: a spiral around the capsule's axis, tail (lower left) to neck (upper right)
U = (math.cos(math.radians(38)), -math.sin(math.radians(38)))   # along the capsule
V = (-U[1], U[0])                                                # across the capsule
PTS, Z = [], []
STEPS = 220
for i in range(STEPS + 1):
    t = i / STEPS
    sx = -300 + 470 * t                       # position along the axis
    ph = math.pi * (0.35 + 2.6 * t)           # turns around the capsule
    amp = 150
    PTS.append((512 + U[0]*sx + V[0]*amp*math.sin(ph), 470 + U[1]*sx + V[1]*amp*math.sin(ph)))
    Z.append(math.cos(ph))                    # > 0: in front of the capsule
# the neck rises clear of the capsule towards the head
hx, hy = PTS[-1]
for i in range(1, 25):
    t = i / 24
    PTS.append((hx + 70*t, hy - 60*t - 10*math.sin(t*math.pi))); Z.append(1)

def width(i):
    t = i / (len(PTS) - 1)
    return 8 + 50 * (t ** 0.6)          # thin tail, full body near the head

def ribbon(a, b):
    """polygon for the body between point indices a..b"""
    L, R = [], []
    for i in range(a, b + 1):
        x0, y0 = PTS[max(i-1, 0)]; x1, y1 = PTS[min(i+1, len(PTS)-1)]
        dx, dy = x1-x0, y1-y0; d = math.hypot(dx, dy) or 1
        nx, ny = -dy/d, dx/d; w = width(i) / 2
        x, y = PTS[i]
        L.append((x+nx*w, y+ny*w)); R.append((x-nx*w, y-ny*w))
    pts = L + R[::-1]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'

def centre(a, b):
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in PTS[a:b+1])

N = len(PTS) - 1
# split the body into runs that pass behind or in front of the capsule
RUNS = []
for i in range(1, len(PTS)):
    f = Z[i] > 0
    if RUNS and RUNS[-1][0] == f: RUNS[-1][2] = i
    else: RUNS.append([f, max(i - 1, 0), i])

def snake(body, belly, outline, eye, part):
    out = ''
    for f, a, b in RUNS:
        if f != (part == 'front'): continue
        a2, b2 = max(a - (0 if f else 3), 0), min(b + (0 if f else 3), N)
        out += (f'<path d="{ribbon(a2, b2)}" fill="{body}" stroke="{outline}" stroke-width="6" stroke-linejoin="round"/>'
                f'<path d="{centre(min(a2 + 2, b2), max(b2 - 1, a2))}" fill="none" stroke="{belly}" stroke-width="5" stroke-linecap="round" opacity=".85"/>')
    return out

def head(body, outline, eye, tongue='#ff5e5e'):
    return (f'<g transform="translate(752 316) rotate(28)">'
            f'<path d="M-40 -28 C0 -40 52 -30 72 0 C52 30 0 40 -40 28 C-52 14 -52 -14 -40 -28 Z" fill="{body}" stroke="{outline}" stroke-width="6" stroke-linejoin="round"/>'
            f'<ellipse cx="30" cy="-13" rx="9" ry="8" fill="{eye}"/><circle cx="32" cy="-14" r="3.5" fill="#000"/>'
            f'<path d="M70 0 L100 0 M100 0 L112 -10 M100 0 L112 10" stroke="{tongue}" stroke-width="5" stroke-linecap="round" fill="none"/></g>')

CAP = (262, 372, 500, 196)
def capsule(left, right, seam, gloss, inside=''):
    x, y, w, h = CAP; r = h / 2; cx = x + w / 2
    return (f'<g transform="rotate(-38 512 470)">'
            f'<path d="M{cx} {y} H{x+r} A{r} {r} 0 0 0 {x+r} {y+h} H{cx} Z" fill="{left}"/>'
            f'<path d="M{cx} {y} H{x+w-r} A{r} {r} 0 0 1 {x+w-r} {y+h} H{cx} Z" fill="{right}"/>{inside}'
            f'<rect x="{cx-7}" y="{y}" width="14" height="{h}" fill="{seam}"/>'
            f'<rect x="{x+34}" y="{y+26}" width="{w-68}" height="30" rx="15" fill="#fff" opacity="{gloss}"/></g>')

def granules():
    import random; random.seed(7)
    cols = ['#ff7a59', '#f4c45a', '#0f766e', '#fff']
    x, y, w, h = CAP; out = []
    for _ in range(34):
        gx = random.uniform(x + w/2 + 14, x + w - 30); gy = random.uniform(y + 22, y + h - 22)
        if (gx - (x + w - h/2))**2 + (gy - (y + h/2))**2 > (h/2 - 18)**2 and gx > x + w - h/2: continue
        out.append(f'<circle cx="{gx:.0f}" cy="{gy:.0f}" r="{random.uniform(9, 15):.0f}" fill="{random.choice(cols)}"/>')
    return ''.join(out)

GOLD = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c2"/><stop offset=".5" stop-color="#e6bb62"/><stop offset="1" stop-color="#b8862f"/></linearGradient>'
WORD = '<text x="512" y="915" text-anchor="middle" font-family="DS" font-weight="700" font-size="160" fill="{c}">El-Rayés</text>'

def logo(name, bg, disc, cap, sn, word):
    body = (f'<rect width="1024" height="1024" rx="230" fill="{bg}"/>'
            f'<g transform="translate(512 430) scale(.86) translate(-512 -470)">'
            f'<circle cx="512" cy="470" r="330" fill="{disc}"/>'
            + snake(*sn, 'back') + cap + snake(*sn, 'front') + head(sn[0], sn[2], sn[3]) +
            '</g>' + WORD.format(c=word))
    open(name, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>{GOLD}'
                          '<linearGradient id="tealG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#0f766e"/></linearGradient>'
                          '<linearGradient id="coral" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa07a"/><stop offset="1" stop-color="#ff6a4d"/></linearGradient>'
                          '<linearGradient id="emerG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#047857"/></linearGradient>'
                          f'</defs>{body}</svg>')

# 1: coral and cream capsule, teal snake with a gold belly line
logo('P1.svg', '#fdf8ee', '#f6ead3',
     capsule('url(#coral)', '#fff6e6', '#f3dcc0', .35),
     ('url(#tealG)', '#f4c45a', '#0b3b37', '#f4c45a'), '#0b3b37')
# 2: half solid teal, half clear with coloured granules; dark snake with gold outline
logo('P2.svg', '#f4faf9', '#e2f2ef',
     capsule('url(#tealG)', 'rgba(255,255,255,.75)', '#cfe7e3', .4, granules()),
     ('#0b3b37', '#f4c45a', '#e6bb62', '#f4c45a'), '#0b3b37')
# 3: navy and gold capsule, emerald snake with cream belly
logo('P3.svg', '#fdf8ee', '#efe6d2',
     capsule('#12355b', 'url(#g)', '#0b2442', .22),
     ('url(#emerG)', '#fff6dc', '#064e3b', '#fff6dc'), '#12355b')
print('ok', len(PTS), [(r[0], r[1], r[2]) for r in RUNS])
