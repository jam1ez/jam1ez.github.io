"""Generate the ASCII cherry-blossom branch used on the homepage.

Usage:
    python3 tools/blossom.py            # rewrites the art in index.html (+ mockups/poster-ink.html, poster-blue.html)
    python3 tools/blossom.py --print    # print plain text to the terminal

Petal characters are wrapped in <i> (light shading) and <em> (dark shading).
The page's CSS decides their colour: ink by default, pink or blue with
<body class="pink"> (index.html) / <body class="blue">.
Change SEED for a different branch.
"""
import math, random, re, sys
from pathlib import Path

SEED = 96
S = 1.5                      # resolution scale (bigger = finer dots)
W, H = int(132 * S), int(78 * S)
ASPECT = 1.9                 # glyph height / width
RAMP = " .:-=+*#%@"

random.seed(SEED)
val = [[0.0] * W for _ in range(H)]
tag = [[""] * W for _ in range(H)]     # "p" = petal fill (colourable)

def put(x, y, v, t="", over=False):
    if 0 <= x < W and 0 <= y < H and (over or v > val[y][x]):
        val[y][x], tag[y][x] = v, t

def bezier(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3))

def branch(pts4, w0, w1, steps=600):
    pts4 = [(x * S, y * S) for x, y in pts4]
    w0, w1 = w0 * S, w1 * S
    path = []
    for i in range(steps + 1):
        t = i / steps
        x, y = bezier(*pts4, t)
        w = w0 + (w1 - w0) * t
        path.append((x, y))
        r = int(w) + 2
        for dy in range(-r, r + 1):
            for dx in range(-2 * r, 2 * r + 1):
                d = math.hypot(dx / 2, dy * ASPECT / 2)
                if d <= w:
                    v = 0.97 - 0.25 * (d / max(w, .1)) + random.uniform(-.06, .03)
                    put(int(x) + dx, int(y) + dy, v)
    return path

def blossom(cx, cy, R, rot):
    """Five petals: shaded fill (pink-able), crisp dark outline, dark heart."""
    R *= S
    for y in range(int(cy - R) - 1, int(cy + R) + 2):
        for x in range(int(cx - 2.3 * R) - 1, int(cx + 2.3 * R) + 2):
            dx, dy = (x - cx) / 2 * 1.1, (y - cy) * ASPECT / 2
            d = math.hypot(dx, dy)
            th = math.atan2(dy, dx) + rot
            edge = R * (0.58 + 0.42 * abs(math.cos(2.5 * th)) ** 0.7)
            if d > edge:
                continue
            k, seam = d / edge, abs(math.sin(2.5 * th))
            if seam > 0.955 and k > 0.35:
                put(x, y, 0.0, "", over=True); continue          # white seam
            if edge - d < 0.9 * S:
                put(x, y, 0.85 + random.uniform(-.1, .1), "", over=True); continue  # outline
            if k < 0.15:
                put(x, y, 1.0, "", over=True); continue          # heart
            if k < 0.3:
                put(x, y, 0.8 if (x * 3 + y) % 4 == 0 else 0.25, "", over=True); continue  # stamens
            # petal fill: shadow near base + one side, like a printed halftone
            side = 0.5 + 0.5 * math.cos(th - rot * 0.7)
            v = 0.28 + 0.4 * (1 - k) ** 1.2 + 0.3 * side * (1 - k) + random.uniform(-.06, .06)
            put(x, y, max(0, min(1, v)), "p", over=True)

# Composition (in the original 132x78 space, scaled by S)
main  = branch([(138, 6), (102, 18), (86, 44), (54, 70)], 3.0, 0.9)
twig1 = branch([(main[180][0] / S, main[180][1] / S), (112, 30), (122, 42), (134, 52)], 1.6, 0.5)
twig2 = branch([(main[340][0] / S, main[340][1] / S), (66, 36), (48, 30), (32, 20)], 1.4, 0.4)
twig3 = branch([(main[480][0] / S, main[480][1] / S), (62, 62), (72, 72), (80, 77)], 1.1, 0.4)

for p in [main[60], main[220], main[390], main[560], twig1[600], twig2[330], twig2[600], twig3[600]]:
    blossom(p[0] + random.uniform(-5, 5), p[1] + random.uniform(-3, 3), random.uniform(8, 12), random.uniform(0, math.pi))
for _ in range(7):                                                  # buds
    x, y = random.choice(main + twig1 + twig2)
    blossom(x + random.uniform(-14, 14), y + random.uniform(-8, 8), random.uniform(2, 3.2), random.uniform(0, 3))
for _ in range(22):                                                 # drifting petals
    x, y = random.randrange(W // 4, W), random.randrange(H)
    if val[y][x] == 0:
        put(x, y, random.choice([.2, .35, .5]), "p")

# Ordered dither turns the shading into a dot-matrix texture
B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
lines_txt, lines_html = [], []
DENSE = set("+*#%@")
for y in range(H):
    txt, html, cur = "", "", None          # cur = open tag: None, "i" (light petal) or "em" (dark petal)
    for x in range(W):
        v = val[y][x]
        ch = " "
        if v > 0.02:
            v = min(1, max(0, v + (B[y % 4][x % 4] / 16 - .5) * .32))
            ch = RAMP[min(len(RAMP) - 1, int(v * (len(RAMP) - 1) + .5))]
        want = None
        if tag[y][x] == "p" and ch != " ":
            want = "em" if ch in DENSE else "i"
        if ch != " " and want != cur:
            if cur: html += f"</{cur}>"
            if want: html += f"<{want}>"
            cur = want
        txt += ch; html += ch
    if cur: html += f"</{cur}>"
    lines_txt.append(txt.rstrip())
    lines_html.append(re.sub(r"\s+((?:</(?:i|em)>)?)$", lambda m: m.group(1), html))

if "--print" in sys.argv:
    print("\n".join(lines_txt))
else:
    page = Path(__file__).resolve().parent.parent / "index.html"
    s = page.read_text()
    s = re.sub(r'(<pre class="art"[^>]*>).*?(</pre>)', lambda m: m.group(1) + "\n".join(lines_html) + m.group(2), s, flags=re.S)
    page.write_text(s)
    # index.html is the pink version. Other colour variants go to mockups/ with paths adjusted.
    variants = {"ink": "<body>", "blue": '<body class="blue">'}
    for name, body in variants.items():
        v = (s.replace('<body class="pink">', body, 1)
              .replace('href="assets/', 'href="../assets/').replace('src="assets/', 'src="../assets/')
              .replace('"assets/robots/', '"../assets/robots/')
              .replace('import("./assets/', 'import("../assets/')
              .replace('href="resume.pdf"', 'href="../resume.pdf"'))
        (page.parent / "mockups" / f"poster-{name}.html").write_text(v)
    print(f"wrote {W}x{H} art into {page.name} and mockups/poster-{{{','.join(variants)}}}.html")
