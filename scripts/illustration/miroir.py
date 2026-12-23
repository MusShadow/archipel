"""« Le miroir de Kiki » (livraison 6, lot 5) : le lac où les images se reflètent, et le cadre rond du kaléidoscope.

Le lac a son horizon juste au milieu : c'est la ligne du miroir couché, l'appli y pose l'image au-dessus et le reflet
dessous. Il reste pâle et calme : le trait de l'enfant et les petits points doivent se lire dessus (tests/miroir.test.ts).
Le cadre du kaléidoscope se répète huit fois autour du centre, comme les dessins qu'on y fait."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf

CADRE_LAC = (780, 600)
def lac(R):
    W, H = CADRE_LAC; mi = H / 2
    R.vgradient([(0, "#DCEFF8"), (0.3, "#EAF5F8"), (0.5, "#FBF3E1"), (0.5001, "#CBE7EF"), (0.7, "#AFD9E7"), (1, "#8FC7DB")])
    r = np.random.default_rng(4)
    # des collines lointaines, et les mêmes à l'envers dans l'eau, plus pâles
    def colline(x, l, h, c, eau=False):
        k = 1 if not eau else -1
        pts = [(x - l, mi + k * 2)] + [(x - l + 2 * l * t, mi - k * h * math.sin(math.pi * t) ** 1.25) for t in np.linspace(0.04, 0.96, 26)] + [(x + l, mi + k * 2)]
        return R.mask(pts), c
    for x, l, h, c, ce in ((70, 170, 66, "#C9DFD2", "#BFDDE2"), (720, 190, 78, "#C3DBCB", "#B9D9DF"), (640, 120, 40, "#B7D3BB", "#ACD1D8"), (150, 120, 34, "#BAD6BF", "#AFD4DA")):
        m, _ = colline(x, l, h, c); flat(R, m, c)
        m, _ = colline(x, l, h * 0.92, ce, eau=True); flat(R, m, ce)
    # la rive, un trait de sable et d'herbe
    flat(R, R.line_mask([(0, mi - 1.5), (W, mi - 1.5)], 3.2), "#A9C79B")
    # des reflets du ciel, en longs traits couchés, plus larges vers le bas
    for _ in range(34):
        y = mi + 14 + (r.random() ** 0.8) * (H - mi - 26); t = (y - mi) / (H - mi); ln = 24 + 70 * t * (0.5 + r.random()); x = r.random() * (W - ln)
        flat(R, R.line_mask([(x, y), (x + ln / 2, y - 1.1), (x + ln, y)], 1.4 + 1.4 * t), mix(L("#E4F4F7"), L("#C4E4EC"), t))
    # des nuages bas, dans le ciel seulement
    for x, y, k in ((120, 74, 0.8), (690, 60, 0.7)):
        m = m_union(*[R.mask(ellipse(x + dx * k, y + dy * k, a * k, b * k)) for dx, dy, a, b in ((0, 0, 58, 17), (-24, -10, 26, 16), (18, -14, 32, 19), (44, -4, 24, 12))])
        R.paint(m, "#FFFFFF", Mat(puff=8, line=False, tex=0.4))
    # des roseaux et des nénuphars dans les coins : jamais là où l'enfant dessine
    for rx, by, h, s in ((26, 596, 120, 1), (44, 600, 150, 1), (62, 598, 104, 1), (W - 30, 598, 132, -1), (W - 50, 600, 104, -1), (W - 14, 596, 96, -1)):
        flat(R, R.line_mask([(rx, by), (rx + 3 * s, by - h * 0.5), (rx + 9 * s, by - h)], 3.0), "#5E9A4B")
        part(R, R.mask(leaf((rx, by), (rx - 16 * s, by - h * 0.66), 9, 0.12 * s)), "#6BAA54", Mat(puff=2, line_w=1.1), shadow=False)
        if h > 110: part(R, R.mask(rrect(rx + 9 * s - 4.5, by - h - 8, 9, 30, 4.5)), "#9A6A42", Mat(puff=3, line_w=1.2, tex=0.8), shadow=False)
    for fx, fy, fr, rot in ((128, 574, 26, 8), (W - 124, 578, 24, -14), (86, 545, 15, 20)):
        part(R, m_sub(R.mask(ellipse(fx, fy, fr, fr * 0.42, 0)), R.mask([(fx, fy), (fx + fr * 1.2, fy - 7), (fx + fr * 1.2, fy + 3)])), "#7DBB62", Mat(puff=3, profile="pillow", line_w=1.2, tex=0.8), shadow=False)
    for k in range(7):
        a = math.radians(-90 + (k - 3) * 26)
        part(R, R.mask(leaf((128, 568), (128 + math.cos(a) * 17, 568 + math.sin(a) * 15), 9)), "#F7B3CB", Mat(puff=3, line_w=1.0, tex=0.5), shadow=False)
    flat(R, R.mask(circle(128, 565, 3.6)), "#FFD24D")

CADRE_ROND = (640, 640)
DEDANS = 236  # le rayon du miroir, à l'intérieur du cadre (l'appli y pose le dessin)
def cadre_rond(R):
    """Un cadre de bois rond, huit fois le même motif autour du centre ; le milieu est vide."""
    c = 320
    trou = R.mask(circle(c, c, DEDANS, n=180))
    anneau = m_sub(R.mask(circle(c, c, 300, n=180)), trou)
    R.cast(anneau, 3, 7, 7, 0.28)
    part(R, anneau, "#C58A4C", Mat(puff=20, line_w=2.4, spec=0.18, shin=20, tex=1.2))
    part(R, m_sub(R.mask(circle(c, c, 252, n=180)), trou), "#FFC145", Mat(puff=6, line_w=1.8, spec=0.3, shin=26, tex=0.6), shadow=False)
    for k in range(8):
        a = math.radians(45 * k - 90); u, v = math.cos(a), math.sin(a)
        for s in (-1, 1):  # deux feuilles en miroir de part et d'autre de chaque rayon
            b = a + s * math.radians(12.5)
            part(R, R.mask(leaf((c + 276 * math.cos(a + s * 0.035), c + 276 * math.sin(a + s * 0.035)), (c + 279 * math.cos(b), c + 279 * math.sin(b)), 17, 0.1 * s)), "#5EB05A", Mat(puff=5, line_w=1.5, tex=0.7), shadow=False)
        part(R, R.mask(circle(c + 277 * u, c + 277 * v, 15)), ("#E85D9A", "#3D8BEA")[k % 2], Mat(puff=8, line_w=1.7, spec=0.45, shin=34, tex=0.3), shadow=False)
        flat(R, R.mask(circle(c + 277 * u - 4, c + 277 * v - 5, 3.4)), "#FFFFFF")

ELEMENTS = {
    "miroir/lac": dict(cadre=CADRE_LAC, dessin=lac, S=2, opaque=True, qualite=84),
    "miroir/cadre-rond": dict(cadre=CADRE_ROND, dessin=cadre_rond),
}
