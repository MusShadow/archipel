"""« L'orchestre de Kiki » (livraison 6, lot 5) : les instruments peints, chacun seul dans un carré de 320 unités.

Ce qui aide à reconnaître est vrai : le nombre de cordes du violon et du violoncelle (quatre), de la guitare (six) ; la pique
du violoncelle et de la contrebasse, et le tabouret à côté qui donne leur taille ; l'anche double du hautbois et du basson,
l'anche simple de la clarinette ; les touches noires par deux et par trois ; les lames qui raccourcissent vers l'aigu."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf

C = (320, 320)
BOIS, BOIS_C, BOIS_F, MIEL = "#B5713C", "#D9A05B", "#7A4526", "#E8BC76"
NOIR, GRIS, ARGENT, CUIVRE, OR = "#3B4056", "#8A92A6", "#CBD5E1", "#EDB23E", "#F3C552"
ROUGE, BLEU, VERT, ROSE, CREME = "#E2564A", "#3D8BEA", "#4FAE6A", "#E85D9A", "#FFF4DC"

def P(R, pts, c, puff=9, lw=2.0, spec=0.18, tex=0.6, shadow=True, **kw): part(R, R.mask(pts), c, Mat(puff=puff, line_w=lw, spec=spec, shin=24, tex=tex), shadow=shadow, **kw)
def M(R, m, c, puff=9, lw=2.0, spec=0.18, tex=0.6, shadow=True, **kw): part(R, m, c, Mat(puff=puff, line_w=lw, spec=spec, shin=24, tex=tex), shadow=shadow, **kw)
def T(R, pts, w, c, lisse=True): flat(R, R.line_mask(pts, w, smooth_it=lisse), c)
def rond(R, x, y, r, c, **kw): P(R, circle(x, y, r), c, **kw)
def fut(pts, larg):
    """Un tube le long d'une ligne : larg, ses largeurs à intervalles réguliers."""
    c = np.array(stroke_pts([tuple(p) for p in pts], n=18), float); t = np.linspace(0, 1, len(c))
    return ribbon(c, np.interp(t, np.linspace(0, 1, len(larg)), larg), closed_caps=False)
def tourne(R, deg, cx=160, cy=160): R.push(Affine.R(deg, cx, cy))
def cordes(R, a, b, n, e0, e1, c="#F4EFE4", w=1.5):
    """n cordes entre deux chevalets : écartées de e0 au départ, de e1 à l'arrivée (perpendiculairement)."""
    a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
    for k in range(n):
        s = (k / (n - 1) - 0.5) if n > 1 else 0
        T(R, [tuple(a + v * e0 * s), tuple(b + v * e1 * s)], w, c, lisse=False)
def ombre(R, cx, cy, rx, ry=9, f=0.2):
    m = R.mask(ellipse(cx, cy, rx, ry)).padded(int(10 * R.S))
    import cv2
    m.a = cv2.GaussianBlur(m.a, (0, 0), 5 * R.S) * f
    R.paint(m, "#3B3F78", Mat(flat=True))
def baguette(R, a, b, c=MIEL, boule=None, r=9, w=6.5):
    P(R, fut([a, b], [w, w * 0.8]), c, puff=4, lw=1.6)
    if boule: rond(R, b[0], b[1], r, boule, puff=6, lw=1.6, spec=0.3)

# ---------- claviers ----------
def touches(R, x, y, l, h, n=7, blanc="#FFFBF2", noir=NOIR, debut=0):
    """Des touches vues de face : les noires par deux et par trois."""
    P(R, rrect(x, y, l, h, 3), blanc, puff=2, lw=1.5, shadow=False)
    p = l / n
    for k in range(1, n): T(R, [(x + k * p, y + 1), (x + k * p, y + h - 1)], 1.3, "#B9AF9F", lisse=False)
    for k in range(n - 1):
        if (k + debut) % 7 not in (2, 6): P(R, rrect(x + (k + 1) * p - p * 0.3, y, p * 0.6, h * 0.58, 1.8), noir, puff=2, lw=1.0, shadow=False)
def piano(R):
    ombre(R, 164, 292, 120)
    for x, dx in ((62, -4), (166, 0), (272, 5)): P(R, [(x - 9, 196), (x + 9, 196), (x + 5 + dx, 284), (x - 5 + dx, 284)], "#2C3145", puff=5); rond(R, x + dx, 288, 6, OR, puff=4, lw=1.4)
    P(R, catmull([(118, 148, "c"), (150, 40, "c"), (214, 52), (262, 78), (296, 74), (300, 148, "c")], n=12), "#4A5170", puff=7)
    P(R, catmull([(132, 146, "c"), (160, 54, "c"), (214, 66), (258, 90), (288, 90), (290, 146, "c")], n=12), "#EBC27A", puff=3, lw=1.2, shadow=False)
    T(R, [(226, 148), (244, 92)], 4.5, "#2C3145", lisse=False)
    P(R, catmull([(26, 158, "c"), (110, 146, "c"), (304, 146, "c"), (306, 176), (292, 204), (240, 206), (110, 206), (30, 206, "c")], n=10), "#343A52", puff=12)
    P(R, rrect(30, 166, 108, 34, 5), "#2C3145", puff=3, lw=1.4, shadow=False)
    touches(R, 35, 170, 98, 26, n=9)
    P(R, [(150, 206), (182, 206), (176, 262), (156, 262)], "#343A52", puff=3, lw=1.4)
    for x in (159, 166, 173): P(R, rrect(x - 2.4, 258, 4.8, 13, 2.4), OR, puff=2, lw=1.0, shadow=False)
def clavecin(R):
    ombre(R, 164, 292, 118)
    for x in (52, 130, 250): P(R, [(x - 6, 200), (x + 6, 200), (x + 4, 284), (x - 4, 284)], OR, puff=4, lw=1.6); rond(R, x, 218, 8, OR, puff=4, lw=1.4)
    P(R, [(70, 140), (108, 34), (170, 50), (300, 118), (300, 140)], "#4E9A86", puff=6)
    P(R, [(84, 136), (114, 48), (166, 62), (284, 124), (284, 136)], "#F4E2B8", puff=2, lw=1.2, shadow=False)
    for x, y, r in ((130, 92, 13), (176, 100, 11), (222, 116, 9)):
        for k in range(5): flat(R, R.mask(circle(x + r * 0.62 * math.cos(k * 1.257), y + r * 0.62 * math.sin(k * 1.257), r * 0.45)), ROSE)
        flat(R, R.mask(circle(x, y, r * 0.36)), OR)
    P(R, [(24, 152), (76, 138), (304, 138), (304, 176), (252, 204), (24, 204)], "#5FB09A", puff=9)
    P(R, [(150, 154), (292, 152), (288, 172), (246, 190), (150, 190)], "#4E9A86", puff=2, lw=1.2, shadow=False)
    P(R, rrect(28, 150, 110, 50, 4), "#8E5F37", puff=3, lw=1.4, shadow=False)
    # deux claviers, aux couleurs inversées : les grandes touches sont noires
    touches(R, 36, 154, 94, 18, n=9, blanc="#474C61", noir="#FFF6E2"); touches(R, 32, 176, 102, 20, n=9, blanc="#474C61", noir="#FFF6E2")
def orgue(R):
    ombre(R, 160, 296, 122)
    P(R, rrect(30, 168, 260, 124, 8), BOIS, puff=9)
    h = [70, 88, 108, 128, 146, 128, 108, 88, 70]
    for k, hh in enumerate(h):
        x = 44 + k * 26.2; l = 21
        P(R, [(x, 170), (x, 170 - hh + 8), (x + l / 2, 170 - hh), (x + l, 170 - hh + 8), (x + l, 170)], ARGENT, puff=8, lw=1.8, spec=0.5, shadow=False)
        P(R, [(x + 4, 150), (x + l - 4, 150), (x + l / 2 + 4, 141), (x + l / 2 - 4, 141)], "#5B6480", puff=1, lw=1.0, shadow=False)
    for a, b in (((30, 176), (30, 84)), ((282, 176), (282, 84))): P(R, rrect(b[0] - 1, b[1], 12, 96, 4), BOIS_F, puff=5)
    P(R, rrect(26, 162, 268, 15, 5), BOIS_F, puff=5)
    P(R, rrect(76, 188, 168, 48, 5), BOIS_F, puff=3, lw=1.4, shadow=False)
    touches(R, 82, 192, 156, 18, n=14); touches(R, 82, 213, 156, 18, n=14, debut=3)
    for k in range(9): P(R, rrect(92 + k * 15.4, 252, 9, 34, 3), MIEL, puff=3, lw=1.3, shadow=False)
    for x in (50, 60, 258, 268): rond(R, x, 206, 4, CREME, puff=2, lw=1.0, shadow=False); rond(R, x, 220, 4, CREME, puff=2, lw=1.0, shadow=False)

# ---------- cordes ----------
def caisse(cx, cy, h, l, taille=0.62, haut=0.82):
    """La caisse des violons : deux rondeurs, une taille, des coins."""
    k, w = h / 2, l / 2; d = [(0.0, -1.0), (0.50, -0.95), (haut, -0.62), (0.70, -0.32), (0.74, -0.24, "c"), (taille, -0.02), (0.76, 0.2, "c"), (0.90, 0.32), (1.0, 0.62), (0.66, 0.94), (0.0, 1.0)]
    droit = [(cx + p[0] * w, cy + p[1] * k, *p[2:]) for p in d]; gauche = [(cx - p[0] * w, cy + p[1] * k, *p[2:]) for p in d[1:-1]][::-1]
    return catmull(droit + gauche, n=12)
def corps_de_violon(R, cx, bas, h, c, epaules=0.82, pique=22):
    """Un violon ; le violoncelle et la contrebasse sont debout sur leur pique."""
    hc = h * 0.60; cy = bas - pique - hc / 2; l = hc * 0.66; k = hc / 190
    if pique: T(R, [(cx, bas - pique - 4), (cx, bas)], 4.5, GRIS, lisse=False); rond(R, cx, bas - 1, 3.5, NOIR, puff=2, lw=1.0)
    P(R, caisse(cx, cy, hc, l, haut=epaules), c, puff=14)
    haut = bas - h
    for s in (-1, 1):
        f = [(cx + s * 22 * k, cy - 8 * k), (cx + s * 17 * k, cy + 8 * k), (cx + s * 25 * k, cy + 26 * k), (cx + s * 20 * k, cy + 42 * k)]
        T(R, f, 3.8 * k, "#4A2A18"); flat(R, R.mask(circle(f[0][0] - s * 3 * k, f[0][1] + 2 * k, 3.6 * k)), "#4A2A18"); flat(R, R.mask(circle(f[-1][0] + s * 3 * k, f[-1][1] - 2 * k, 3.6 * k)), "#4A2A18")
    P(R, [(cx - 5 * k, haut + 34 * k), (cx + 5 * k, haut + 34 * k), (cx + 10 * k, cy - 4 * k), (cx - 10 * k, cy - 4 * k)], NOIR, puff=4, lw=1.6)
    P(R, [(cx - 9 * k, cy + 56 * k), (cx + 9 * k, cy + 56 * k), (cx + 5 * k, cy + 88 * k), (cx - 5 * k, cy + 88 * k)], NOIR, puff=3, lw=1.4, shadow=False)
    P(R, rrect(cx - 15 * k, cy + 24 * k, 30 * k, 7 * k, 2), MIEL, puff=3, lw=1.4)
    cordes(R, (cx, haut + 36 * k), (cx, cy + 58 * k), 4, 7 * k, 15 * k, w=1.5)
    P(R, fut([(cx, haut + 38 * k), (cx, haut + 14 * k), (cx + 5 * k, haut + 3 * k)], [11 * k, 12 * k, 11 * k]), BOIS_F, puff=5, lw=1.7)
    rond(R, cx + 3 * k, haut + 4 * k, 9 * k, BOIS_F, puff=5, lw=1.7); T(R, [(cx + 3 * k + 5 * k * math.cos(a), haut + 4 * k + 5 * k * math.sin(a)) for a in np.linspace(0, 5, 12)], 1.6, BOIS_C)
    for s, y in ((-1, 14), (1, 19), (-1, 25), (1, 30)): P(R, fut([(cx + s * 5 * k, haut + y * k), (cx + s * 17 * k, haut + (y - 2) * k)], [4 * k, 8 * k]), NOIR, puff=3, lw=1.2, shadow=False)
def archet(R, a, b):
    T(R, [a, b], 3.0, "#F3ECDC", lisse=False)
    a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
    P(R, fut([tuple(a - v * 7), tuple((a + b) / 2 - v * 5), tuple(b - v * 8)], [6, 4.5, 3.6]), BOIS_F, puff=3, lw=1.5)
    P(R, [tuple(a - v * 8), tuple(a + u * 16 - v * 8), tuple(a + u * 15 + v * 2), tuple(a + u * 2 + v * 2)], NOIR, puff=3, lw=1.3, shadow=False); T(R, [tuple(b - v * 8), tuple(b + v * 1)], 4.2, NOIR, lisse=False)
def tabouret(R, x, bas, h, l=58):
    """Un tabouret, à la même échelle : il dit si l'instrument est grand."""
    for s in (-1, 1): P(R, [(x + s * l * 0.26 - 3.5, bas - h + 6), (x + s * l * 0.26 + 3.5, bas - h + 6), (x + s * l * 0.42 + 3.5, bas), (x + s * l * 0.42 - 3.5, bas)], "#C79A62", puff=4, lw=1.6)
    T(R, [(x - l * 0.36, bas - h * 0.34), (x + l * 0.36, bas - h * 0.34)], 4, "#A97B47", lisse=False)
    P(R, rrect(x - l / 2, bas - h, l, 11, 5), "#D9705E", puff=5, lw=1.8)
def violoncelle(R):
    ombre(R, 156, 300, 118)
    tabouret(R, 256, 300, 92); corps_de_violon(R, 122, 302, 280, "#B9602F")
    archet(R, (222, 176), (24, 214))
def contrebasse(R):
    ombre(R, 156, 304, 118)
    tabouret(R, 262, 304, 58, l=44); corps_de_violon(R, 128, 306, 298, "#8E5230", epaules=0.62, pique=12)
def violon(R):
    """Le petit de la famille : tenu en biais, sa mentonnière, son archet posé sur ses quatre cordes."""
    tourne(R, 38)
    corps_de_violon(R, 160, 314, 312, "#C8702F", pique=0)
    P(R, ellipse(138, 296, 21, 13, -14), NOIR, puff=5, lw=1.5, shadow=False)
    archet(R, (292, 196), (28, 210)); R.pop()
def guitare_electrique(R):
    """Son corps est plein, avec deux cornes : pas de trou, des micros et des boutons ; et le fil qui la branche."""
    T(R, [(66, 262), (34, 268), (20, 292), (52, 306), (112, 298), (150, 306)], 5, NOIR); P(R, fut([(150, 306), (174, 308)], [9, 7]), ARGENT, puff=3, lw=1.4)
    R.push(Affine.S(0.9, 0.9, 146, 214)); tourne(R, 38)
    P(R, [(152, 6), (168, 6), (170, 190), (150, 190)], "#5A3420", puff=4, lw=1.8)
    P(R, catmull([(150, 176), (128, 174), (112, 146), (98, 136), (88, 152), (100, 190), (102, 212), (84, 246), (94, 292), (140, 312), (196, 310), (234, 286), (238, 246), (216, 212), (216, 188), (222, 164), (210, 152), (196, 166), (188, 182), (170, 180)], n=12), ROUGE, puff=13, spec=0.5)
    P(R, catmull([(148, 190), (122, 182), (112, 200), (112, 236), (124, 264), (172, 276), (212, 262), (208, 226), (198, 198), (172, 190)], n=12), "#343A52", puff=2, lw=1.4, shadow=False)
    P(R, [(153, 8), (167, 8), (169, 198), (151, 198)], "#4A2C1C", puff=3, lw=1.5, shadow=False)
    for k in range(11): T(R, [(152.5, 20 + k * 15), (167.5, 20 + k * 15)], 1.6, "#E8DCC0", lisse=False)
    for y in (212, 238): P(R, rrect(138, y, 44, 12, 5), CREME, puff=3, lw=1.4, shadow=False)
    P(R, rrect(136, 262, 48, 11, 4), ARGENT, puff=4, lw=1.4, spec=0.5)
    cordes(R, (160, 6), (160, 266), 6, 12, 24, c="#FFF9EC", w=1.5)
    for x, y in ((204, 268), (218, 250), (198, 288)): rond(R, x, y, 6.5, OR, puff=4, lw=1.4, spec=0.4, shadow=False)
    P(R, [(150, 10), (170, 10), (180, -22), (166, -36), (148, -30), (144, -8)], ROUGE, puff=6, lw=1.8)
    for k in range(3): P(R, ellipse(139 - k * 0.5, -2 - k * 11, 6.5, 4.2), CREME, puff=3, lw=1.3, shadow=False); P(R, ellipse(182 + k * 0.5, -1 - k * 11, 6.5, 4.2), CREME, puff=3, lw=1.3, shadow=False)
    R.pop(); R.pop()
def banjo(R):
    """Un tambour rond, tendu d'une peau, au bout d'un long manche : quatre grandes cordes, et la petite cinquième, qui part du
    milieu du manche."""
    R.push(Affine.S(0.9, 0.9, 150, 200)); tourne(R, 38)
    P(R, [(150, -8), (170, -8), (172, 176), (148, 176)], BOIS_F, puff=5, lw=1.8)
    rond(R, 160, 232, 80, BOIS, puff=10); rond(R, 160, 232, 71, "#FFF6E4", puff=5, lw=1.8, spec=0.12, shadow=False)
    for k in range(14):
        a = k * math.pi / 7 + 0.22; P(R, circle(160 + 76 * math.cos(a), 232 + 76 * math.sin(a), 5.2), ARGENT, puff=3, lw=1.2, spec=0.5, shadow=False)
    P(R, [(152, -4), (168, -4), (171, 186), (149, 186)], "#5A3420", puff=3, lw=1.5, shadow=False)
    for k in range(11): T(R, [(151.5, 8 + k * 15), (168.5, 8 + k * 15)], 1.6, "#E8DCC0", lisse=False)
    P(R, rrect(140, 252, 40, 8, 3), MIEL, puff=3, lw=1.4); P(R, [(150, 284), (170, 284), (167, 306), (153, 306)], ARGENT, puff=3, lw=1.4, spec=0.5, shadow=False)
    # claires sur le manche, plus foncées sur la peau : on les voit partout
    for x0, x1, x2, y0 in ((154, 151.5, 147, -6), (158, 157.5, 155.5, -6), (162, 163, 164.5, -6), (166, 168.5, 173, -6), (150.4, 147.6, 140.5, 84)):
        y1 = 186; T(R, [(x0, y0), (x1, y1)], 1.6, "#FFF9EC", lisse=False); T(R, [(x1, y1), (x2, 256)], 1.7, "#7C6A58", lisse=False); T(R, [(x2, 256), (160 + (x2 - 160) * 0.3, 286)], 1.7, "#7C6A58", lisse=False)
    P(R, fut([(150, 84), (137, 82)], [4, 8]), CREME, puff=3, lw=1.3, shadow=False)
    P(R, [(150, -4), (170, -4), (178, -34), (160, -42), (142, -34)], BOIS, puff=5, lw=1.8)
    for s in (-1, 1):
        for k in range(2): P(R, ellipse(160 + s * (19 + k * 2), -14 - k * 13, 6.5, 4.2), CREME, puff=3, lw=1.3, shadow=False)
    R.pop(); R.pop()
def guitare(R):
    tourne(R, 32)
    P(R, [(152, 20), (168, 20), (170, 170), (150, 170)], BOIS_F, puff=4, lw=1.8)
    P(R, catmull([(160, 118), (196, 124), (214, 150), (202, 178), (206, 194), (232, 224), (222, 274), (160, 292), (98, 274), (88, 224), (114, 194), (118, 178), (106, 150), (124, 124)], n=12), BOIS_C, puff=13)
    P(R, [(153, 26), (167, 26), (169, 184), (151, 184)], "#5A3420", puff=3, lw=1.5, shadow=False)
    for k in range(9): T(R, [(152.5, 36 + k * 15), (167.5, 36 + k * 15)], 1.6, "#E8DCC0", lisse=False)
    rond(R, 160, 200, 23, "#4A2A18", puff=2, lw=1.4, shadow=False)
    m = m_sub(R.mask(circle(160, 200, 28)), R.mask(circle(160, 200, 24))); flat(R, m, "#F2D59A")
    P(R, rrect(134, 246, 52, 10, 4), BOIS_F, puff=3, lw=1.4)
    cordes(R, (160, 24), (160, 250), 6, 12, 22, w=1.3)
    P(R, [(146, -14), (174, -14), (170, 26), (150, 26)], BOIS, puff=5, lw=1.8)
    for s in (-1, 1):
        for k in range(3): P(R, ellipse(160 + s * 20, -8 + k * 11, 6.5, 4), CREME, puff=3, lw=1.3, shadow=False)
    R.pop()
def harpe(R):
    ombre(R, 160, 300, 100)
    colonne, bas, haut = 88, 288, 52
    table = lambda x: bas - 6 - (x - 124) / 116 * 178         # la caisse, qui monte en biais
    console = lambda x: 74 + 30 * math.sin((x - colonne) / 152 * math.pi) ** 1.0  # la console, en vague
    P(R, [(224, 92), (250, 100), (146, 292), (104, 292)], MIEL, puff=9)
    for k in range(13):
        x = 112 + k * 9.8; T(R, [(x, console(x)), (x, table(x))], 1.7, "#D9534F" if k % 7 == 1 else "#4F70C4" if k % 7 == 4 else "#9A8768", lisse=False)
    P(R, rrect(64, 284, 116, 17, 7), "#D79B3C", puff=7)
    P(R, fut([(colonne, 288), (colonne, 170), (colonne, haut)], [17, 14, 17]), "#E5AE46", puff=7)
    for y in (276, 84): P(R, rrect(colonne - 12, y, 24, 9, 4), OR, puff=4, lw=1.5)
    P(R, fut([(84, 54), (118, 84), (170, 100), (214, 84), (242, 96)], [20, 19, 17, 19, 22]), "#E5AE46", puff=8)
    P(R, circle(90, 44, 17), "#E5AE46", puff=7); T(R, [(90 + (12 - k * 0.7) * math.cos(k * 0.5), 44 + (12 - k * 0.7) * math.sin(k * 0.5)) for k in range(16)], 2.2, "#A8752A")

# ---------- percussions ----------
LAMES = ("#E2564A", "#F0803C", "#F3C042", "#6FBF5B", "#3FA7A0", "#3D8BEA", "#8C6BE0", "#E85D9A")
def lames(R, couleurs, x0, x1, y, h0, h1, n, barre, support=True):
    """Des lames couchées, de la plus longue (grave, à gauche) à la plus courte."""
    if support:
        for s in (-1, 1): P(R, [(x0 - 8, y + s * h0 * 0.27 - 6), (x1 + 8, y + s * h1 * 0.27 - 6), (x1 + 8, y + s * h1 * 0.27 + 6), (x0 - 8, y + s * h0 * 0.27 + 6)], barre, puff=5, lw=1.8)
    p = (x1 - x0) / n
    for k in range(n):
        h = h0 + (h1 - h0) * k / (n - 1); x = x0 + k * p + 2
        P(R, rrect(x, y - h / 2, p - 4, h, 5), couleurs[k % len(couleurs)], puff=6, lw=1.8, spec=0.25)
        for s in (-1, 1): rond(R, x + p / 2 - 2, y + s * h * 0.27, 2.6, "#FFF6E0", puff=1, lw=1.0, shadow=False)
def xylophone(R):
    ombre(R, 160, 262, 128)
    lames(R, LAMES, 26, 294, 176, 156, 82, 8, BOIS)
    baguette(R, (84, 60), (170, 128), boule=ROUGE, r=11); baguette(R, (252, 52), (226, 138), boule=BLEU, r=11)
def carillon(R):
    ombre(R, 160, 262, 128)
    P(R, [(24, 92), (298, 118), (298, 236), (24, 260)], "#4F70C4", puff=8)
    P(R, [(34, 104), (288, 128), (288, 226), (34, 248)], "#33498C", puff=2, lw=1.4, shadow=False)
    p = 25.4
    for k in range(10):
        h = 128 - k * 6.2; x = 38 + k * p - 4; P(R, rrect(x, 176 - h / 2, p - 5, h, 3), "#D8E0EA", puff=5, lw=1.7, spec=0.55)
        for s in (-1, 1): rond(R, x + p / 2 - 2.5, 176 + s * h * 0.36, 2.3, "#6B7690", puff=1, lw=0.9, shadow=False)
    baguette(R, (238, 40), (190, 136), c="#C9D3DE", boule="#8A92A6", r=9, w=5)
def balafon(R):
    ombre(R, 160, 288, 122)
    for k in range(6):
        r = 31 - k * 2.6; y = 236 - k * 5; rond(R, 58 + k * 41, y, r, ("#C98A3C", "#D99B4A")[k % 2], puff=13)
        P(R, ellipse(58 + k * 41 - r * 0.2, y + r * 0.35, r * 0.26, r * 0.26), "#6B4420", puff=1, lw=1.0, shadow=False)
    for x0, x1 in ((22, 34), (286, 300)): P(R, [(x0, 124), (x1, 124), (x1 + 2, 284), (x0 - 2, 284)], BOIS_F, puff=5)
    lames(R, ("#A9672F", "#B97838", "#9C5C2A"), 26, 296, 158, 128, 84, 11, BOIS_F)
    for y, h in ((158 - 34, 0), (158 + 34, 0)): T(R, [(24, y), (298, y - (4 if y < 158 else -4) * -1)], 2.4, "#F3E3C0", lisse=False)
    baguette(R, (92, 36), (142, 108), boule="#2F3448", r=12); baguette(R, (240, 32), (206, 112), boule="#2F3448", r=12)
def triangle(R):
    # une seule tige de métal, pliée deux fois : au troisième coin, ses deux bouts ne se touchent pas
    T(R, [(160, 6), (160, 56)], 3.4, "#C94F62", lisse=False)
    def coin(a, b, c, r=20):
        """Le pli en b, arrondi."""
        a, b, c = (np.array(q, float) for q in (a, b, c)); u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b)
        return [tuple((1 - t) ** 2 * (b + u * r) + 2 * t * (1 - t) * b + t * t * (b + v * r)) for t in np.linspace(0, 1, 9)]
    haut, droite_, debut, bout = (160, 50), (272, 246), (57, 230), (82, 246)
    M(R, R.line_mask([debut] + coin(debut, haut, droite_, 14) + coin(haut, droite_, bout) + [bout], 13, smooth_it=False), ARGENT, puff=6, spec=0.6)
    P(R, circle(160, 10, 9), "#C94F62", puff=4)
    P(R, fut([(284, 118), (214, 196), (186, 228)], [8, 7, 7]), GRIS, puff=4, spec=0.5); P(R, fut([(296, 104), (272, 131)], [15, 15]), ROUGE, puff=5)
def tambourin(R):
    ombre(R, 160, 288, 104)
    tourne(R, -14)
    P(R, ellipse(160, 170, 126, 112), "#B5713C", puff=9); P(R, ellipse(160, 150, 126, 108), "#D98F4C", puff=8); P(R, ellipse(160, 147, 112, 95), "#FFF1D8", puff=5, lw=1.8, shadow=False)
    for k in range(7):
        a = math.radians(20 + k * 23.4); x, y = 160 + 125 * math.cos(a), 160 + 111 * math.sin(a)
        P(R, ellipse(x, y + 4, 19, 9, math.degrees(math.atan2(math.cos(a) * 111, -math.sin(a) * 125))), "#5E3A1C", puff=2, lw=1.4, shadow=False)
        for d in (-3, 4): P(R, ellipse(x, y + d + 3, 17, 5.5, math.degrees(math.atan2(math.cos(a) * 111, -math.sin(a) * 125))), OR, puff=4, lw=1.5, spec=0.5, shadow=False)
    R.pop()
def cymbale(R, cx, cy, rx, ry, rot, c="#F0BE45"):
    P(R, ellipse(cx, cy, rx, ry, rot), c, puff=7, spec=0.5)
    for f in (0.8, 0.58): 
        m = m_sub(R.mask(ellipse(cx, cy, rx * f, ry * f, rot)), R.mask(ellipse(cx, cy, rx * f - 1.6, ry * f - 1.6, rot))); flat(R, m, "#C98F22")
    P(R, ellipse(cx, cy, rx * 0.26, ry * 0.28, rot), "#F8D679", puff=5, lw=1.6, spec=0.5, shadow=False)
def cymbales(R):
    ombre(R, 160, 292, 100)
    cymbale(R, 206, 178, 58, 108, 14, "#E3AC35"); cymbale(R, 118, 160, 66, 118, -12)
    P(R, fut([(118, 160), (86, 172), (58, 206), (66, 236)], [9, 13, 13, 10]), "#C94F62", puff=4); P(R, fut([(206, 178), (240, 190), (266, 220), (256, 250)], [9, 13, 13, 10]), "#C94F62", puff=4)
    for a, b in (((150, 20), (146, 48)), ((176, 22), (178, 54)), ((202, 30), (208, 58))): T(R, [a, b], 5, "#F0803C", lisse=False)
def gong(R):
    ombre(R, 160, 298, 118)
    for x in (48, 272): P(R, rrect(x - 8, 34, 16, 262, 6), "#B2453A", puff=6); P(R, rrect(x - 28, 286, 56, 13, 6), "#8E342C", puff=5)
    P(R, rrect(28, 26, 264, 17, 7), "#B2453A", puff=6)
    for x in (112, 208): T(R, [(x, 40), (x + (8 if x < 160 else -8), 92)], 3.4, CREME, lisse=False)
    rond(R, 160, 168, 92, "#D99A35", puff=9, spec=0.45); m = m_sub(R.mask(circle(160, 168, 76)), R.mask(circle(160, 168, 73))); flat(R, m, "#A9701D"); rond(R, 160, 168, 30, "#EDB84E", puff=8, spec=0.5, shadow=False)
    baguette(R, (300, 250), (226, 214), c=BOIS_F, boule=CREME, r=19, w=8)
def cloche(R, cx, y, k, c=OR):
    d = [(0, 0), (14, 4), (26, 26), (31, 62), (44, 92), (52, 100, "c")]
    P(R, circle(cx, y + 104 * k, 11 * k), "#8E6420", puff=5, lw=1.6)
    P(R, catmull([(cx + p[0] * k, y + p[1] * k, *p[2:]) for p in d] + [(cx - p[0] * k, y + p[1] * k, *p[2:]) for p in d[1:]][::-1], n=10), c, puff=12, spec=0.5)
    T(R, [(cx - 41 * k, y + 88 * k), (cx, y + 91 * k), (cx + 41 * k, y + 88 * k)], 2.6 * k, "#B07D1E")
def cloches(R):
    ombre(R, 160, 296, 122)
    for x in (30, 290): P(R, rrect(x - 9, 42, 18, 254, 6), BOIS, puff=6)
    P(R, rrect(14, 34, 292, 22, 8), BOIS_F, puff=7)
    for x, k in ((104, 1.32), (222, 1.0)):
        P(R, rrect(x - 7, 50, 14, 22, 4), GRIS, puff=3, lw=1.5); cloche(R, x, 68, k)
    T(R, [(104, 205), (108, 262)], 3.6, "#C94F62", lisse=False); rond(R, 108, 266, 7, "#C94F62", puff=4, lw=1.4); T(R, [(222, 172), (226, 226)], 3.6, "#C94F62", lisse=False); rond(R, 226, 230, 7, "#C94F62", puff=4, lw=1.4)
def grelot(R, x, y, r):
    rond(R, x, y, r, OR, puff=8, spec=0.55); T(R, [(x - r * 0.62, y + r * 0.22), (x, y + r * 0.42), (x + r * 0.62, y + r * 0.22)], r * 0.17, "#7A5312"); flat(R, R.mask(circle(x - r * 0.6, y + r * 0.2, r * 0.14)), "#7A5312"); flat(R, R.mask(circle(x + r * 0.6, y + r * 0.2, r * 0.14)), "#7A5312")
def grelots(R):
    ombre(R, 160, 296, 96)
    P(R, fut([(62, 206), (58, 118), (110, 54), (160, 42), (210, 54), (262, 118), (258, 206)], [20, 21, 22, 22, 22, 21, 20]), "#C94F62", puff=6)
    for a in range(9):
        t = math.pi * (0.94 - a * 0.11) ; T(R, [(160 + 100 * math.cos(t) - 3, 146 - 100 * math.sin(t)), (160 + 100 * math.cos(t) + 3, 146 - 100 * math.sin(t))], 2.2, "#F4C6CE", lisse=False)
    for x, y, r in ((62, 226, 30), (112, 122, 25), (160, 92, 28), (208, 122, 25), (258, 226, 30), (84, 168, 26), (236, 168, 26)): grelot(R, x, y, r)
def futs(R, cx, y0, y1, r0, r1, c, peau="#FFF1D8", cercle=ARGENT, ry=0.3, milieu=None):
    """Un tambour debout : un fût, un cercle, une peau vue un peu d'en haut."""
    m = milieu or (r0 + r1) / 2
    P(R, catmull([(cx - r0, y0, "c"), (cx - m, (y0 + y1) / 2), (cx - r1, y1, "c"), (cx, y1 + r1 * ry), (cx + r1, y1, "c"), (cx + m, (y0 + y1) / 2), (cx + r0, y0, "c")], n=10), c, puff=16)
    P(R, ellipse(cx, y0 + 5, r0 + 5, (r0 + 5) * ry), cercle, puff=4, spec=0.45); P(R, ellipse(cx, y0, r0 + 4, (r0 + 4) * ry), cercle, puff=3, spec=0.4, shadow=False); P(R, ellipse(cx, y0 - 1, r0 - 3, (r0 - 3) * ry), peau, puff=4, lw=1.6, shadow=False)
def batterie(R):
    ombre(R, 160, 300, 136)
    # les pieds et les cymbales
    for a, b in (((50, 296), (56, 104)), ((272, 296), (262, 74))): T(R, [a, b], 4.5, GRIS, lisse=False)
    cymbale(R, 58, 100, 46, 13, -8); cymbale(R, 262, 70, 52, 14, 10)
    # la grosse caisse, de face
    for s in (-1, 1): T(R, [(160 + s * 62, 262), (160 + s * 86, 298)], 5, GRIS, lisse=False)
    rond(R, 160, 214, 80, "#C8473C", puff=9); rond(R, 160, 214, 68, "#FFF6E6", puff=4, lw=1.7, shadow=False)
    P(R, [(160 + 26 * math.cos(math.radians(k * 36 - 90)) * (1 if k % 2 == 0 else 0.45), 214 + 26 * math.sin(math.radians(k * 36 - 90)) * (1 if k % 2 == 0 else 0.45)) for k in range(10)], OR, puff=4, lw=1.6, shadow=False)
    # deux toms, une caisse claire, un tom basse
    for x, r in ((118, 38), (202, 38)): futs(R, x, 94, 126, r, r - 1, ROUGE, ry=0.34)
    T(R, [(48, 232), (30, 298)], 4, GRIS, lisse=False); T(R, [(48, 232), (70, 298)], 4, GRIS, lisse=False)
    futs(R, 50, 196, 220, 40, 39, "#D9E0E8", ry=0.32); futs(R, 270, 190, 262, 42, 40, ROUGE, ry=0.3)
    for x in (238, 302): T(R, [(x, 246), (x, 298)], 4, GRIS, lisse=False)
    baguette(R, (22, 128), (60, 190), r=0, w=6); baguette(R, (96, 40), (126, 88), r=0, w=6)
def timbales(R):
    ombre(R, 160, 292, 130)
    for x, r in ((94, 76), (232, 66)):
        for d in (-0.62, 0, 0.62): T(R, [(x + d * r * 0.7, 214), (x + d * r * 1.05, 288)], 5, GRIS, lisse=False)
        y = 138
        P(R, catmull([(x - r, y, "c"), (x - r * 0.92, y + 42), (x - r * 0.45, y + 82), (x, y + 90), (x + r * 0.45, y + 82), (x + r * 0.92, y + 42), (x + r, y, "c")], n=10), "#D9773F", puff=18, spec=0.5)
        P(R, ellipse(x, y + 5, r + 4, r * 0.3), ARGENT, puff=4, spec=0.45); P(R, ellipse(x, y, r + 3, r * 0.29), ARGENT, puff=3, shadow=False); P(R, ellipse(x, y - 1, r - 4, r * 0.24), "#FFF1D8", puff=4, lw=1.6, shadow=False)
    baguette(R, (32, 44), (92, 124), boule=CREME, r=14); baguette(R, (292, 40), (236, 126), boule=CREME, r=14)
def fut_conga(R, x, y0, y1, r, c, bande):
    P(R, catmull([(x - r, y0, "c"), (x - r * 1.18, y0 + (y1 - y0) * 0.36), (x - r * 0.72, y1, "c"), (x, y1 + r * 0.16), (x + r * 0.72, y1, "c"), (x + r * 1.18, y0 + (y1 - y0) * 0.36), (x + r, y0, "c")], n=12), c, puff=17)
    for f in (0.3, 0.72):
        y = y0 + (y1 - y0) * f; l = r * (1.17 if f < 0.5 else 0.96); T(R, [(x - l, y), (x, y + r * 0.2), (x + l, y)], 6, bande)
    P(R, ellipse(x, y0 + 5, r + 4, r * 0.32), bande, puff=4, spec=0.4); P(R, ellipse(x, y0, r + 2, r * 0.3), "#FFF1D8", puff=4, lw=1.7, shadow=False)
def congas(R):
    ombre(R, 160, 296, 118)
    fut_conga(R, 106, 60, 284, 56, "#D9893F", NOIR); fut_conga(R, 222, 84, 290, 50, "#B9552F", NOIR)
def derbouka(R):
    ombre(R, 160, 300, 74)
    P(R, catmull([(82, 56, "c"), (86, 104), (118, 150), (130, 186), (124, 232), (100, 292, "c"), (160, 306), (220, 292, "c"), (196, 232), (190, 186), (202, 150), (234, 104), (238, 56, "c")], n=12), "#2F8F98", puff=17, spec=0.35)
    for k in range(7):
        x = 100 + k * 20; y = 96 - abs(k - 3) * 2.4
        P(R, [(x, y - 13), (x + 9, y), (x, y + 13), (x - 9, y)], OR if k % 2 else CREME, puff=3, lw=1.2, shadow=False)
    T(R, [(90, 118), (160, 130), (230, 118)], 4, OR); T(R, [(130, 178), (160, 184), (190, 178)], 5, OR); T(R, [(112, 262), (160, 272), (208, 262)], 5, OR)
    for k in range(5): rond(R, 136 + k * 12, 226 + abs(k - 2) * -1, 4, CREME, puff=2, lw=1.0, shadow=False)
    P(R, ellipse(160, 60, 83, 26), ARGENT, puff=4, spec=0.5); P(R, ellipse(160, 54, 82, 25), ARGENT, puff=3, shadow=False); P(R, ellipse(160, 53, 72, 20), "#FFF6E6", puff=4, lw=1.6, shadow=False)
def guiro(R):
    ombre(R, 156, 262, 116)
    tourne(R, -10)
    P(R, catmull([(26, 178), (44, 134), (104, 118), (190, 124), (232, 146), (276, 152), (300, 162), (300, 178), (274, 188), (232, 196), (188, 220), (104, 230), (44, 216)], n=12), "#C98A3C", puff=20)
    for k in range(15): T(R, [(74 + k * 10.4, 128 + (k > 11) * (k - 11) * 4), (71 + k * 10.4, 172), (74 + k * 10.4, 212 - (k > 10) * (k - 10) * 4)], 3.2, "#7A4E1E")
    P(R, ellipse(50, 176, 11, 17), "#6B4420", puff=2, lw=1.3, shadow=False)
    R.pop(); P(R, fut([(268, 40), (164, 138)], [8, 6]), BOIS_F, puff=4, lw=1.7); P(R, fut([(292, 18), (258, 50)], [14, 13]), ROUGE, puff=5)
def sanza(R):
    ombre(R, 160, 298, 88)
    P(R, rrect(72, 44, 176, 250, 26), BOIS, puff=11); P(R, rrect(84, 56, 152, 226, 18), BOIS_C, puff=4, lw=1.5, shadow=False)
    rond(R, 160, 226, 25, "#5A3420", puff=2, lw=1.4, shadow=False)
    P(R, rrect(86, 92, 148, 11, 5), GRIS, puff=4, spec=0.4); P(R, rrect(86, 122, 148, 9, 4), GRIS, puff=4, spec=0.4)
    h = [66, 78, 90, 102, 112, 102, 90, 78, 66]
    for k, l in enumerate(h): x = 96 + k * 16; P(R, catmull([(x - 5, 74), (x + 5, 74), (x + 5.5, 74 + l), (x, 80 + l), (x - 5.5, 74 + l)], n=5), ARGENT, puff=4, lw=1.6, spec=0.55, shadow=False)
    P(R, rrect(86, 104, 148, 8, 4), "#6B7690", puff=3, lw=1.4, shadow=False)
def steel_drum(R):
    ombre(R, 160, 300, 92)
    for a, b in (((74, 160), (52, 296)), ((246, 160), (268, 296))): T(R, [a, b], 6, GRIS, lisse=False)
    T(R, [(62, 252), (258, 252)], 5, GRIS, lisse=False)
    P(R, catmull([(38, 138, "c"), (46, 196), (96, 226), (160, 234), (224, 226), (274, 196), (282, 138, "c")], n=10), "#3D8BEA", puff=16, spec=0.4)
    P(R, ellipse(160, 140, 124, 48), ARGENT, puff=6, spec=0.6); P(R, ellipse(160, 143, 110, 39), "#AEBBCB", puff=2, lw=1.4, shadow=False)
    for x, y, rx, ry in ((90, 134, 24, 11), (132, 118, 22, 9), (188, 118, 22, 9), (230, 134, 24, 11), (102, 158, 25, 11), (160, 168, 27, 11), (218, 158, 25, 11), (160, 142, 22, 10)): P(R, ellipse(x, y, rx, ry), "#DCE4EE", puff=5, lw=1.5, spec=0.6, shadow=False)
    baguette(R, (64, 34), (118, 112), boule=ROUGE, r=10); baguette(R, (262, 30), (214, 110), boule=ROUGE, r=10)

# ---------- vents ----------
def trous(R, a, b, n, r=4.5, c="#4A2A18"):
    for k in range(n): u = k / max(1, n - 1); P(R, circle(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, r), c, puff=1, lw=1.0, shadow=False)
def flute_a_bec(R):
    tourne(R, 40)
    P(R, catmull([(151, -18, "c"), (169, -18, "c"), (175, 14), (178, 50, "c"), (178, 58, "c"), (173, 66, "c"), (172, 210), (174, 262, "c"), (178, 270, "c"), (176, 316), (182, 338, "c"), (138, 338, "c"), (144, 316), (142, 270, "c"), (146, 262, "c"), (148, 210), (147, 66, "c"), (142, 58, "c"), (142, 50, "c"), (145, 14)], n=8), "#EFCB8C", puff=12)
    P(R, [(152, 26), (168, 26), (166, 44), (154, 44)], "#5A3420", puff=1, lw=1.2, shadow=False)
    for y in (54, 266): P(R, rrect(140, y, 40, 8, 4), BOIS, puff=4, lw=1.5, shadow=False)
    trous(R, (160, 96), (160, 246), 7, 5.2); R.pop()
def flute_de_pan(R):
    ombre(R, 160, 296, 112)
    for k in range(9):
        x = 40 + k * 26.6; l = 214 - k * 17; P(R, rrect(x, 62, 25, l, 9), ("#D9B45C", "#CDA54B")[k % 2], puff=9, lw=1.8)
        P(R, ellipse(x + 12.5, 65, 11.5, 6), "#6B4E1E", puff=1, lw=1.3, shadow=False); T(R, [(x + 1, 62 + l * 0.62), (x + 24, 62 + l * 0.62)], 1.8, "#A98434", lisse=False)
    P(R, [(34, 100), (284, 100), (284, 116), (34, 116)], ROUGE, puff=4); 
    for k in range(9): P(R, [(46 + k * 28, 101), (54 + k * 28, 108), (46 + k * 28, 115), (38 + k * 28, 108)], CREME, puff=1, lw=0.8, shadow=False)
def clefs(R, x, ys, c=ARGENT, s=1):
    for k, y in enumerate(ys): P(R, ellipse(x + s * (3 if k % 2 else 0), y, 8, 6.5), c, puff=4, lw=1.4, spec=0.55, shadow=False)
def flute_traversiere(R):
    """Un tube d'argent, long et fin, tenu sur le côté : la plaque où l'on souffle, un rang de clés, aucun pavillon."""
    tourne(R, -30)
    P(R, fut([(-6, 160), (326, 160)], [9.5, 9.5, 9.5]), "#DCE4EE", puff=7, lw=2.2, spec=0.5)
    T(R, [(118, 173), (252, 173)], 3.2, "#8A92A6", lisse=False)
    for x in (-4, 100, 262): P(R, rrect(x - 5, 147.5, 10, 25, 4), "#AEB9CA", puff=4, lw=1.7, spec=0.5, shadow=False)
    # la plaque de la bouche, et son trou
    P(R, ellipse(48, 155, 25, 14), "#F4F6FA", puff=6, lw=2.0, spec=0.6); flat(R, R.mask(ellipse(48, 153, 8.5, 5)), "#3B4056")
    for k, x in enumerate((122, 145, 168, 198, 221, 244, 284, 304)): rond(R, x, 158, 10.5 if k < 6 else 8, "#F3C552" if k in (2, 5) else "#C3CDDC", puff=6, lw=1.8, spec=0.5, shadow=False)
    R.pop()
def clarinette(R):
    R.push(Affine.S(0.92, 0.92, 166, 150)); tourne(R, 38)
    P(R, [(154, -30), (166, -30), (171, 8), (149, 8)], "#2F3448", puff=6); P(R, [(156, -28), (164, -28), (166, 4), (154, 4)], "#F0D9A8", puff=2, lw=1.2, shadow=False)
    P(R, catmull([(148, 6, "c"), (172, 6, "c"), (172, 262), (180, 300), (196, 334, "c"), (124, 334, "c"), (140, 300), (148, 262)], n=8), "#343A52", puff=11, spec=0.4)
    for y in (8, 46, 164, 268): P(R, rrect(146, y, 28, 7, 3), ARGENT, puff=4, lw=1.4, spec=0.5, shadow=False)
    P(R, rrect(122, 328, 76, 9, 4), ARGENT, puff=4, lw=1.5, spec=0.5)
    clefs(R, 160, (68, 88, 108, 128, 148, 184, 206, 228, 250)); T(R, [(174, 60), (177, 110), (174, 156)], 3.4, ARGENT); T(R, [(146, 180), (142, 220), (146, 258)], 3.4, ARGENT); R.pop(); R.pop()
def anche_double(R, x, y0, y1, l=6):
    P(R, [(x - l * 0.5, y1), (x + l * 0.5, y1), (x + l, y0), (x - l, y0)], "#E9C274", puff=3, lw=1.4); T(R, [(x - l * 0.6, y1 - 3), (x + l * 0.6, y1 - 3)], 4, ROUGE, lisse=False)
def hautbois(R):
    R.push(Affine.S(0.93, 0.93, 150, 190)); tourne(R, 38)
    T(R, [(160, 10), (160, -10)], 4.5, ARGENT, lisse=False); anche_double(R, 160, -42, -8)
    P(R, catmull([(153, 6, "c"), (167, 6, "c"), (171, 250), (173, 286), (186, 312), (182, 334, "c"), (138, 334, "c"), (134, 312), (147, 286), (149, 250)], n=8), "#6E3F2B", puff=10, spec=0.35)
    for y in (6, 118, 246): P(R, rrect(148, y, 24, 7, 3), OR, puff=4, lw=1.4, spec=0.5, shadow=False)
    P(R, rrect(136, 329, 48, 8, 4), OR, puff=4, lw=1.4, spec=0.5)
    clefs(R, 160, (40, 62, 84, 104, 144, 166, 188, 210, 232), c=OR); T(R, [(173, 34), (177, 76), (173, 112)], 3.2, OR); T(R, [(147, 138), (142, 186), (147, 236)], 3.2, OR); R.pop(); R.pop()
def basson(R):
    R.push(Affine.S(0.88, 0.88, 150, 170)); tourne(R, 16)
    P(R, rrect(122, -8, 27, 330, 12), "#A5442E", puff=11, spec=0.3); P(R, rrect(153, 74, 23, 248, 11), "#B9552F", puff=10, spec=0.3)
    P(R, rrect(119, -14, 33, 16, 6), CREME, puff=5); P(R, rrect(116, 306, 66, 20, 8), ARGENT, puff=6, spec=0.5)
    T(R, [(165, 78), (166, 46), (184, 26), (214, 30), (236, 54)], 6.5, ARGENT)
    tourne(R, 128, 238, 56); anche_double(R, 238, 26, 58, 6.5); R.pop()
    for y in (60, 150, 240): P(R, rrect(119, y, 33, 8, 3), ARGENT, puff=4, lw=1.4, spec=0.5, shadow=False)
    clefs(R, 135, (86, 110, 176, 200, 268)); clefs(R, 165, (108, 132, 156, 196, 222, 252, 280)); R.pop(); R.pop()
def pavillon(R, cx, cy, r, c=OR, dedans="#B57F1E"):
    rond(R, cx, cy, r, c, puff=8, spec=0.55); rond(R, cx, cy, r * 0.82, "#E2A936", puff=5, lw=1.4, spec=0.4, shadow=False); rond(R, cx, cy, r * 0.42, dedans, puff=2, lw=1.2, shadow=False)
def cor(R):
    m = lambda r, w: m_sub(R.mask(circle(150, 158, r + w)), R.mask(circle(150, 158, r - w)))
    M(R, m(88, 8), OR, puff=6, spec=0.55); M(R, m(62, 7), "#E9AE38", puff=6, spec=0.55)
    P(R, fut([(150, 78), (216, 92), (240, 160), (222, 208)], [12, 14, 22, 40]), OR, puff=8, spec=0.5)
    pavillon(R, 218, 232, 72)
    P(R, fut([(98, 92), (60, 66), (30, 40)], [10, 8, 7]), OR, puff=5, spec=0.5); P(R, fut([(34, 44), (22, 32)], [12, 18]), ARGENT, puff=4, spec=0.5)
    for k in range(3): P(R, rrect(104 + k * 24, 140, 19, 42, 6), "#F6D67F", puff=6, lw=1.7, spec=0.5); T(R, [(113 + k * 24, 140), (104 + k * 20, 116)], 3.4, GRIS, lisse=False); P(R, ellipse(101 + k * 20, 112, 9, 5, -20), ARGENT, puff=3, lw=1.4, shadow=False)
def tuba(R):
    ombre(R, 160, 306, 74)
    P(R, fut([(206, 86), (212, 180), (206, 258), (160, 290), (112, 262), (104, 190)], [48, 30, 25, 23, 20, 17]), OR, puff=11, spec=0.5)
    P(R, fut([(104, 200), (108, 124), (140, 104), (170, 122), (172, 200), (150, 232)], [17, 15, 14, 13, 13, 12]), "#E9AE38", puff=8, spec=0.5)
    P(R, fut([(110, 128), (86, 116), (68, 128)], [11, 9, 8]), OR, puff=5, spec=0.5); P(R, fut([(72, 125), (56, 138)], [10, 19]), ARGENT, puff=4, spec=0.5)
    for k in range(4): P(R, rrect(124 + k * 17, 148 + k * 3, 14, 60, 5), "#F6D67F", puff=6, lw=1.6, spec=0.5); P(R, rrect(127.5 + k * 17, 128 + k * 3, 7, 22, 2), GRIS, puff=2, lw=1.1, shadow=False); P(R, ellipse(131 + k * 17, 127 + k * 3, 8.5, 5), ARGENT, puff=3, lw=1.4, shadow=False)
    P(R, catmull([(206 - 26, 96, "c"), (206 - 38, 62), (206 - 78, 26, "c"), (206 + 78, 26, "c"), (206 + 38, 62), (206 + 26, 96, "c")], n=10), OR, puff=9, spec=0.5)
    P(R, ellipse(206, 27, 80, 21), "#F6D67F", puff=5, spec=0.5); P(R, ellipse(206, 29, 68, 14), "#B57F1E", puff=2, lw=1.3, shadow=False)
def trombone(R):
    tourne(R, -32)
    T(R, [(20, 196), (268, 196)], 7, OR, lisse=False); T(R, [(20, 226), (268, 226)], 7, OR, lisse=False)
    P(R, fut([(262, 196), (290, 199), (294, 211), (290, 223), (262, 226)], [9] * 5), OR, puff=4, spec=0.5)
    P(R, rrect(20, 191, 150, 10, 4), "#F6D67F", puff=4, lw=1.5, spec=0.5); P(R, rrect(60, 221, 110, 10, 4), "#F6D67F", puff=4, lw=1.5, spec=0.5)
    for x in (86, 164): P(R, rrect(x, 190, 7, 42, 3), ARGENT, puff=3, lw=1.3)
    P(R, fut([(64, 226), (34, 224), (24, 190), (34, 150), (70, 144), (180, 142), (236, 138)], [9, 10, 11, 12, 13, 18, 36]), OR, puff=7, spec=0.5)
    P(R, catmull([(214, 124, "c"), (258, 108), (290, 78, "c"), (290, 196, "c"), (258, 168), (214, 152, "c")], n=10), OR, puff=9, spec=0.5)
    P(R, ellipse(291, 137, 15, 60), "#F6D67F", puff=5, spec=0.5); P(R, ellipse(293, 137, 9, 48), "#B57F1E", puff=2, lw=1.2, shadow=False)
    P(R, fut([(22, 196), (2, 196)], [10, 18]), ARGENT, puff=4, spec=0.5); R.pop()
def harmonica(R):
    ombre(R, 160, 236, 130)
    tourne(R, -8)
    P(R, rrect(26, 118, 268, 100, 18), "#B2453A", puff=9)
    P(R, rrect(30, 104, 260, 48, 16), ARGENT, puff=11, spec=0.6); P(R, rrect(30, 184, 260, 44, 16), ARGENT, puff=11, spec=0.6)
    for k in range(10): P(R, rrect(44 + k * 23.6, 156, 18, 24, 3), "#3B2A24", puff=1, lw=1.2, shadow=False)
    P(R, rrect(96, 116, 128, 22, 9), "#E8EDF4", puff=2, lw=1.2, shadow=False)
    for k in range(5): P(R, circle(118 + k * 21, 127, 4), "#8A92A6", puff=1, lw=0.8, shadow=False)
    R.pop()
def cornemuse(R):
    ombre(R, 160, 300, 96); R.push(Affine.S(0.95, 0.95, 180, 130))
    for a, b, w in (((186, 150), (216, 22), 15), ((210, 156), (262, 44), 13), ((226, 166), (292, 88), 12)):
        P(R, fut([a, b], [w, w * 0.86, w]), "#4A2E22", puff=6); d = np.array(b, float) - np.array(a, float)
        for u in (0.34, 0.66, 0.98): q = np.array(a, float) + d * u; v = d / np.linalg.norm(d) * 5; P(R, fut([tuple(q - v), tuple(q + v)], [w * 1.35, w * 1.35]), CREME, puff=4, lw=1.4)
    P(R, fut([(116, 158), (84, 112), (60, 70)], [13, 11, 9]), "#4A2E22", puff=5); P(R, fut([(62, 74), (54, 58)], [14, 12]), CREME, puff=4, lw=1.4)
    sac = catmull([(70, 206), (98, 154), (168, 134), (240, 158), (268, 206), (238, 252), (168, 262), (104, 246)], n=12); ms = R.mask(sac)
    rayures = [(R.line_mask([(60 + k * 34, 120), (60 + k * 34, 280)], 11, smooth_it=False), "#2F7A52", 0.6) for k in range(7)] + [(R.line_mask([(50, 150 + k * 30), (290, 150 + k * 30)], 10, smooth_it=False), "#234E8C", 0.6) for k in range(5)] + [(R.line_mask([(77 + k * 34, 120), (77 + k * 34, 280)], 2.4, smooth_it=False), "#F3D26A", 0.4) for k in range(7)]
    part(R, ms, "#C8473C", Mat(puff=22, line_w=2.0, tex=0.8), decal=rayures)
    P(R, fut([(104, 240), (92, 268), (70, 304)], [16, 12, 15]), "#4A2E22", puff=6); trous(R, (92, 262), (78, 288), 4, 2.6, CREME); P(R, fut([(72, 300), (66, 310)], [20, 22]), CREME, puff=4, lw=1.5); R.pop()
def ocarina(R):
    ombre(R, 164, 258, 108)
    P(R, [(214, 84), (252, 40), (276, 56), (246, 112)], "#3E93C9", puff=8); P(R, [(250, 38), (278, 58), (272, 66), (243, 46)], "#2C6E9E", puff=4, lw=1.6)
    P(R, catmull([(36, 178), (62, 122), (130, 92), (206, 88), (268, 118), (290, 164), (262, 206), (190, 226), (106, 232), (56, 220)], n=12), "#4AA3D8", puff=24, spec=0.35)
    P(R, [(212, 96), (232, 100), (226, 116), (206, 112)], "#1E4E73", puff=1, lw=1.2, shadow=False)
    for x, y, r in ((84, 158, 9), (112, 146, 9.5), (142, 142, 10), (172, 144, 9.5), (96, 194, 9), (128, 198, 9.5), (162, 198, 9.5), (194, 188, 9)): P(R, circle(x, y, r), "#1E4E73", puff=1, lw=1.3, shadow=False)
    T(R, [(228, 176), (248, 162), (266, 170)], 4, "#D6EEF9")
def didgeridoo(R):
    R.push(Affine.S(0.9, 0.9, 170, 150)); tourne(R, 52)
    P(R, fut([(160, -26), (158, 70), (163, 190), (160, 346)], [13, 15, 19, 29]), "#8E4E2A", puff=15)
    P(R, ellipse(160, -26, 14, 6), "#E9C274", puff=3, lw=1.5, shadow=False)
    larg = lambda y: 13.5 + (y + 26) * 0.036
    for k, y in enumerate((4, 66, 130, 196, 264, 322)): w = larg(y); T(R, [(160 - w, y), (160, y + 5), (160 + w, y)], 8, "#F0803C" if k % 2 == 0 else OR)
    for y0, y1, c in ((20, 54, CREME), (82, 118, "#F6D67F"), (146, 184, CREME), (212, 252, "#F6D67F"), (280, 312, CREME)):
        for y in np.arange(y0, y1 + 1, 11.5):
            for u in (-0.62, 0, 0.62): P(R, circle(160 + u * larg(y), y + (3 if u == 0 else 0), 2.9), c, puff=1, lw=0.7, shadow=False)
    R.pop(); R.pop()
def sitar(R):
    R.push(Affine.S(0.83, 0.83, 160, 200)); tourne(R, 34)
    P(R, [(146, -44), (174, -44), (172, 190), (148, 190)], "#8E4E2A", puff=6)
    P(R, catmull([(160, 164), (204, 178), (236, 226), (226, 282), (160, 318), (94, 282), (84, 226), (116, 178)], n=12), "#B9652F", puff=20)
    P(R, catmull([(160, 176), (194, 190), (214, 228), (206, 270), (160, 296), (114, 270), (106, 228), (126, 190)], n=12), MIEL, puff=5, lw=1.6, shadow=False)
    for k in range(12): T(R, [(145, -30 + k * 16.5), (160, -33 + k * 16.5), (175, -30 + k * 16.5)], 2.6, OR)
    for k in range(7): P(R, fut([(172, -34 + k * 24), (190, -36 + k * 24)], [4, 8]), CREME, puff=3, lw=1.2, shadow=False)
    for s in (-1, 1): P(R, fut([(147, -36 + (s + 1) * 14), (126, -40 + (s + 1) * 14)], [5, 11]), CREME, puff=4, lw=1.4)
    P(R, rrect(138, 250, 44, 9, 4), CREME, puff=3, lw=1.4, shadow=False); cordes(R, (160, -40), (160, 256), 6, 16, 26, w=1.3)
    for x, y in ((128, 214), (192, 214)):
        for k in range(6): flat(R, R.mask(circle(x + 6 * math.cos(k * 1.047), y + 6 * math.sin(k * 1.047), 2.2)), BOIS_F)
    P(R, circle(160, -52, 13), "#8E4E2A", puff=6); R.pop(); R.pop()
# ---------- les gestes : comment on en joue ----------
PEAU, PEAU_F, FLECHE = "#EDB08A", "#C97F5C", "#3D8BEA"
def doigts(R, pts, larg): return R.mask(fut(pts, larg))
def arc(R, cx, cy, r, a0, a1, w=6, c=FLECHE, bouts=(0, 1)):
    """Une flèche en arc de cercle (degrés, 0 : à droite, sens horaire) ; bouts : où sont les pointes."""
    P_ = lambda a, q=r: (cx + q * math.cos(math.radians(a)), cy + q * math.sin(math.radians(a)))
    T(R, [P_(a) for a in np.linspace(a0, a1, 12)], w, c)
    for b, a, sens in ((0, a0, -1), (1, a1, 1)):
        if b in bouts:
            s = sens * (1 if a1 > a0 else -1); t = math.degrees(12 / r) * s
            flat(R, R.mask([P_(a + t * 1.1), P_(a - t * 0.35, r + 12), P_(a - t * 0.35, r - 12)]), c)
def droite(R, a, b, w=6, c=FLECHE, deux=False):
    T(R, [a, b], w, c, lisse=False); a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
    for q, s in ((b, 1), (a, -1)) if deux else ((b, 1),): flat(R, R.mask([tuple(q + u * s * 13), tuple(q + v * 12 - u * s * 5), tuple(q - v * 12 - u * s * 5)]), c)
def eclats(R, x, y, r, n=5, de=-150, a=-30, c="#F0803C"):
    for t in np.linspace(math.radians(de), math.radians(a), n): T(R, [(x + r * math.cos(t), y + r * math.sin(t)), (x + (r + 22) * math.cos(t), y + (r + 22) * math.sin(t))], 6, c, lisse=False)
def geste_appuyer(R):
    P(R, rrect(28, 128, 264, 164, 14), "#343A52", puff=8)
    for k in range(5):
        x = 42 + k * 47.5; bas = 270 + (9 if k == 2 else 0); P(R, rrect(x, 140, 46, bas - 140, 6), "#FFFBF2" if k != 2 else "#FFE9BF", puff=5, lw=1.7, shadow=False)
    for k in (0, 1, 3): P(R, rrect(72 + k * 47.5, 138, 30, 74, 4), "#343A52", puff=5, lw=1.5, shadow=False)
    m = m_fuse(m_union(doigts(R, [(214, 24), (180, 96), (162, 226)], [32, 25, 13]), doigts(R, [(226, 60), (236, 112), (214, 138)], [17, 14, 12]), doigts(R, [(246, 56), (262, 102), (240, 130)], [16, 13, 11]), R.mask(ellipse(226, 46, 48, 38, 20))), 3 * R.S)
    M(R, m, PEAU, puff=13); P(R, ellipse(160, 216, 7, 9, 12), "#F9D3BB", puff=2, lw=1.1, shadow=False)
    droite(R, (92, 40), (92, 104))
def corde_droite(R, xs, y0, y1, c="#8A92A6", w=4.5):
    for x in xs: T(R, [(x, y0), (x, y1)], w, c, lisse=False)
def cadre_a_cordes(R, xs, w=4.5):
    """Des cordes tendues entre deux barres : le geste se lit sans reconnaître un instrument."""
    corde_droite(R, xs, 44, 276, w=w); P(R, rrect(34, 26, 252, 26, 10), MIEL, puff=7); P(R, rrect(34, 268, 252, 26, 10), MIEL, puff=7)
def geste_pincer(R):
    cadre_a_cordes(R, (70, 118, 250)); T(R, [(202, 50), (164, 160), (202, 270)], 5, "#E2564A", lisse=False)
    m = m_fuse(m_union(doigts(R, [(20, 232), (92, 196), (158, 166)], [30, 21, 12]), doigts(R, [(14, 150), (90, 136), (160, 152)], [30, 19, 11]), R.mask(ellipse(18, 194, 44, 52))), 3 * R.S)
    M(R, m, PEAU, puff=13); droite(R, (226, 118), (282, 118))
def geste_gratter(R):
    cadre_a_cordes(R, [62 + 26 * k for k in range(6)], 4)
    arc(R, 122, 240, 158, -121, -66, bouts=(0, 1))
    P(R, catmull([(150, 224, "c"), (150, 172), (182, 166), (186, 194)], n=8), ROUGE, puff=5)
    m = m_fuse(m_union(doigts(R, [(300, 118), (232, 140), (170, 180)], [38, 25, 12]), doigts(R, [(306, 164), (246, 182), (178, 196)], [28, 19, 11]), doigts(R, [(312, 198), (262, 212), (216, 212)], [24, 17, 12]), R.mask(ellipse(308, 146, 44, 54, 10))), 3 * R.S)
    M(R, m, PEAU, puff=13)
def geste_frotter(R):
    cadre_a_cordes(R, (96, 128, 160, 192), 5)
    tourne(R, 6, 160, 190); T(R, [(20, 200), (270, 200)], 8, "#CDBB98", lisse=False); T(R, [(20, 200), (270, 200)], 4.6, "#FFF6E6", lisse=False); P(R, fut([(16, 184), (150, 179), (286, 182)], [5, 5.5, 7]), BOIS_F, puff=4, lw=1.7)
    P(R, [(244, 180), (276, 180), (274, 206), (248, 206)], "#343A52", puff=4, lw=1.5); T(R, [(20, 182), (19, 203)], 6, "#343A52", lisse=False)
    m = m_fuse(m_union(R.mask(ellipse(300, 194, 34, 38)), *[doigts(R, [(300, 172 + k * 14), (276, 170 + k * 14), (258, 178 + k * 13)], [11, 11, 9]) for k in range(3)]), 2.5 * R.S); M(R, m, PEAU, puff=10); R.pop()
    droite(R, (74, 118), (214, 118), deux=True)
def geste_souffler(R):
    P(R, catmull([(96, 40), (166, 52), (196, 112), (190, 178), (154, 234), (92, 246), (26, 214), (8, 140), (34, 70)], n=12), PEAU, puff=20)
    P(R, catmull([(10, 132), (14, 60), (78, 14), (152, 26), (180, 72), (124, 78), (78, 66), (44, 90), (34, 140)], n=10), "#6B4226", puff=12)
    P(R, ellipse(120, 176, 34, 31), "#F39C82", puff=9, lw=0.1, shadow=False); T(R, [(104, 118), (120, 126), (136, 118)], 5, "#4A2A18"); T(R, [(164, 112), (176, 119), (186, 112)], 5, "#4A2A18")
    P(R, ellipse(188, 178, 13, 15), "#C4574F", puff=5, lw=1.6, shadow=False); P(R, ellipse(191, 178, 6, 7), "#6B2A2A", puff=1, lw=1.0, shadow=False)
    for y, l, b in ((150, 78, -18), (178, 92, 0), (208, 78, 18)): T(R, [(214, 178 + (y - 178) * 0.6), (214 + l * 0.5, y + b * 0.2), (214 + l, y + b)], 7, FLECHE)
    for x, y, s in ((306, 132, -1), (304, 228, 1)): T(R, [(x - 14, y), (x - 2, y - 7 * s), (x - 6, y - 18 * s), (x - 17, y - 14 * s)], 6, FLECHE)
def geste_taper(R):
    ombre(R, 150, 300, 118)
    futs(R, 150, 176, 262, 116, 112, ROUGE, ry=0.3); baguette(R, (294, 34), (176, 160), boule=CREME, r=16, w=9)
    m = m_fuse(m_union(doigts(R, [(312, 44), (284, 44), (266, 66)], [24, 17, 12]), doigts(R, [(312, 14), (278, 22), (262, 46)], [20, 14, 11]), R.mask(ellipse(312, 30, 26, 34))), 3 * R.S); M(R, m, PEAU, puff=11)
    eclats(R, 170, 166, 34, 5, -205, -95)
def geste_secouer(R):
    tourne(R, 22, 160, 170)
    P(R, fut([(160, 160), (160, 304)], [11, 12]), BOIS_F, puff=6); P(R, ellipse(160, 98, 62, 74), "#E2564A", puff=22, spec=0.3)
    T(R, [(100, 92), (160, 106), (220, 92)], 9, OR); T(R, [(106, 126), (160, 140), (214, 126)], 9, "#4FAE6A")
    m = m_fuse(m_union(R.mask(ellipse(160, 232, 38, 32)), *[doigts(R, [(186, 212 + k * 15), (160, 210 + k * 15), (134, 214 + k * 15)], [10, 11, 9]) for k in range(4)]), 2.5 * R.S); M(R, m, PEAU, puff=9)
    for k in range(1, 4): T(R, [(138, 219.5 + (k - 1) * 15), (178, 217.5 + (k - 1) * 15)], 1.8, PEAU_F)
    R.pop(); arc(R, 196, 128, 104, -176, -140, bouts=(0,)); arc(R, 186, 128, 104, -36, 4, bouts=(1,))
# ---------- le kiosque : trois calques du même cadre (le fond, le rideau, le devant) ----------
CADRE_SCENE = (900, 900)
def fond(R):
    """Le kiosque à musique, le soir : le ciel, des arbres, une estrade de bois. Le bas de l'image est l'estrade."""
    R.vgradient([(0, "#2F3E86"), (0.34, "#6D6BB4"), (0.52, "#E9A9A0"), (0.6, "#F8D3A0"), (0.61, "#F8D3A0"), (1, "#F8D3A0")])
    r = np.random.default_rng(12)
    for _ in range(60): x, y = r.random() * 900, r.random() * 300; flat(R, R.mask(circle(x, y, 0.9 + r.random() * 1.5)), "#FFF6D8")
    for x, y, a, b in ((60, 560, 130, 96), (240, 580, 110, 70), (450, 588, 140, 60), (660, 578, 120, 74), (850, 556, 130, 100)): flat(R, R.mask(ellipse(x, y, a, b)), "#5F6FA0")
    flat(R, R.mask([(0, 590), (900, 590), (900, 660), (0, 660)]), "#6F9A62")
    # l'estrade : des planches qui s'élargissent vers nous
    est = R.mask([(0, 640), (900, 640), (900, 900), (0, 900)]); R.paint(est, "#C98C52", Mat(puff=2, line=False, tex=1.2))
    for k in range(-9, 10): T(R, [(450 + k * 62, 640), (450 + k * 104, 900)], 2.4, "#A66E39", lisse=False)
    for y, w in ((640, 9), (654, 3)): T(R, [(0, y), (900, y)], w, "#8E5A2C", lisse=False)
def devant(R):
    """Devant les musiciens : les deux poteaux, le toit rayé et ses festons, une guirlande de lampions."""
    for x in (34, 866): P(R, rrect(x - 11, 120, 22, 540, 6), "#F4E6CC", puff=8, lw=2.2)
    n = 15; p = 900 / n
    for k in range(n):
        c = "#D9534F" if k % 2 == 0 else "#FFF4DC"
        P(R, catmull([(k * p, 0, "c"), ((k + 1) * p, 0, "c"), ((k + 1) * p, 108, "c"), ((k + 0.5) * p, 142), (k * p, 108, "c")], n=8), c, puff=6, lw=1.8, shadow=True)
    fil = [(34 + (832 * t), 150 + 92 * math.sin(math.pi * t) ** 0.9) for t in np.linspace(0, 1, 40)]; T(R, fil, 2.4, "#4A3A5E")
    for k in range(1, 12):
        x, y = fil[int(k * 39 / 12)]; h = R.mask(circle(x, y + 17, 11)).padded(int(26 * R.S))
        h.a = flou(h.a, 12 * R.S) * 0.8; R.paint(h, "#FFD98A", Mat(flat=True)); rond(R, x, y + 17, 11, ("#FFD24D", "#FF9F6E", "#7ED39B", "#8FB8F2")[k % 4], puff=5, lw=1.5, spec=0.4, shadow=False)
CADRE_RIDEAU = (436, 576)
def rideau(R):
    """Un pan du rideau, en velours : des plis souples, un galon doré en bas et au bord du milieu (l'autre pan est le même,
    retourné)."""
    W, H = CADRE_RIDEAU; plis = 7; pas = W / plis
    bas = [(W - k * pas / 4, H - 14 - 9 * math.cos(k * math.pi / 2)) for k in range(plis * 4 + 1)]
    m = R.mask([(0, 0), (W, 0)] + bas); part(R, m, "#6B4DB6", Mat(puff=10, line_w=2.0, tex=1.0, spec=0.1), shadow=False)
    for k in range(plis):
        x = (k + 0.5) * pas; creux = 5 * math.sin(k * 1.7)
        for dx, l, c, f in ((pas * 0.36, pas * 0.24, "#43307C", 0.75), (-pas * 0.05, pas * 0.2, "#8E72D6", 0.6)):
            o = R.line_mask([(x + dx, -10), (x + dx + creux, H * 0.5), (x + dx - creux, H + 10)], l).padded(int(16 * R.S)); o.a = flou(o.a, 7 * R.S) * f
            R.paint(m_clip(o, m), c, Mat(flat=True))
    T(R, [(x, y - 13) for x, y in bas], 11, OR); T(R, [(x, y - 13) for x, y in bas], 3, "#B57F1E")
    T(R, [(W - 9, 0), (W - 9, H - 26)], 9, OR, lisse=False)
CADRE_GRADIN = (880, 190)
def gradin(R):
    """L'estrade du fond, pour le concert : les musiciens de derrière sont debout dessus. Une jupe de velours, un galon."""
    ombre(R, 440, 176, 420, 8, 0.3)
    P(R, [(44, 8), (836, 8), (874, 70), (6, 70)], BOIS_C, puff=4, lw=2.2, tex=1.2)
    for k in range(-6, 7): T(R, [(440 + k * 62, 11), (440 + k * 68, 67)], 2.0, "#A66E39", lisse=False)
    m = R.mask([(8, 68), (872, 68), (872, 170)] + [(872 - k * 18, 170 + 5 * math.cos(k * math.pi)) for k in range(1, 48)] + [(8, 170)]); part(R, m, "#6B4DB6", Mat(puff=8, line_w=2.0, tex=1.0, spec=0.1), shadow=False)
    for k in range(24):
        o = R.line_mask([(26 + k * 36, 74), (26 + k * 36, 172)], 9).padded(int(8 * R.S)); o.a = flou(o.a, 4 * R.S) * 0.6; R.paint(m_clip(o, m), "#43307C", Mat(flat=True))
    T(R, [(8, 76), (872, 76)], 10, OR, lisse=False)
def flou(a, s):
    import cv2
    return cv2.GaussianBlur(a, (0, 0), s)
CADRE_NOTE = (130, 150)
def note(k):
    c = ("#8C6BE0", "#2E7FD6", "#D9488A")[k - 1]
    def d(R):
        def tete(x, y): P(R, [(x + 25 * math.cos(t) * math.cos(-0.36) - 18 * math.sin(t) * math.sin(-0.36), y + 25 * math.cos(t) * math.sin(-0.36) + 18 * math.sin(t) * math.cos(-0.36)) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)], c, puff=8, lw=2.6, spec=0.4, shadow=False)
        def queue(x, y0, y1): P(R, rrect(x - 4.5, y1, 9, y0 - y1, 4), c, puff=4, lw=2.2, shadow=False)
        if k == 2:
            queue(48, 122, 32); queue(106, 112, 22); P(R, [(43.5, 30), (110.5, 18), (110.5, 40), (43.5, 52)], c, puff=4, lw=2.2, shadow=False); tete(28, 122); tete(86, 112)
        else:
            queue(76, 118, 18); tete(54, 118)
            if k == 1: P(R, catmull([(72, 18, "c"), (86, 40), (108, 52), (106, 84), (100, 66), (72, 52, "c")], n=12), c, puff=4, lw=2.2, shadow=False)
    return d
CADRE_BOITE = (260, 260)
def boite(c, fonce, clair):
    """Une boîte à musique : sa manivelle, son couvercle ouvert, une note qui en sort."""
    def d(R):
        ombre(R, 126, 236, 96)
        P(R, [(44, 110), (208, 110), (190, 46), (62, 46)], fonce, puff=8, lw=2.4); P(R, [(56, 104), (196, 104), (182, 56), (70, 56)], clair, puff=3, lw=1.4, shadow=False)
        R.push(Affine.T(84, -2)); R.push(Affine.S(0.62, 0.62)); note(3)(R); R.pop(); R.pop()
        P(R, rrect(34, 108, 184, 122, 14), c, puff=18, lw=2.6, spec=0.3)
        P(R, rrect(34, 108, 184, 20, 8), fonce, puff=6, lw=2.0, shadow=False)
        P(R, [(126 + (30 if k % 2 == 0 else 13) * math.sin(k * math.pi / 5), 180 - (30 if k % 2 == 0 else 13) * math.cos(k * math.pi / 5)) for k in range(10)], OR, puff=6, lw=2.0, spec=0.4, shadow=False)
        P(R, fut([(216, 172), (238, 172)], [9, 9]), ARGENT, puff=4, lw=1.8); P(R, fut([(236, 172), (236, 134)], [9, 9]), ARGENT, puff=4, lw=1.8, shadow=False); rond(R, 236, 128, 11, fonce, puff=6, lw=1.8, spec=0.4)
    return d
GESTES = {f"geste-{k}": globals()[f"geste_{k}"] for k in "appuyer gratter frotter pincer souffler taper secouer".split()}

INSTRUMENTS = {k: globals()[k.replace("-", "_")] for k in ("piano clavecin orgue violon violoncelle contrebasse guitare guitare-electrique banjo harpe sitar xylophone carillon balafon triangle tambourin cymbales gong cloches grelots batterie timbales congas derbouka guiro sanza steel-drum "
               "flute-a-bec flute-de-pan flute-traversiere clarinette hautbois basson cor tuba trombone harmonica cornemuse ocarina didgeridoo").split()}
ELEMENTS = {
    **{f"orchestre/{k}": dict(cadre=C, dessin=f, S=1.7) for k, f in {**INSTRUMENTS, **GESTES}.items()},
    "orchestre/kiosque-fond": dict(cadre=CADRE_SCENE, dessin=fond, S=1.3, opaque=True, qualite=82),
    "orchestre/kiosque-devant": dict(cadre=CADRE_SCENE, dessin=devant, S=1.3),
    "orchestre/rideau": dict(cadre=CADRE_RIDEAU, dessin=rideau, S=1.3),
    "orchestre/gradin": dict(cadre=CADRE_GRADIN, dessin=gradin, S=1.3),
    **{f"orchestre/note-{k}": dict(cadre=CADRE_NOTE, dessin=note(k), S=1.4) for k in (1, 2, 3)},
    "orchestre/boite-corail": dict(cadre=CADRE_BOITE, dessin=boite("#F0836A", "#B9503A", "#FFD9CC"), S=1.7),
    "orchestre/boite-or": dict(cadre=CADRE_BOITE, dessin=boite("#F2B93B", "#A9761A", "#FFEDBE"), S=1.7),
    "orchestre/boite-lagon": dict(cadre=CADRE_BOITE, dessin=boite("#35AFA6", "#1E7A74", "#CDEFEA"), S=1.7),
}
