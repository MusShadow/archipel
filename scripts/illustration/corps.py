"""« Mon corps », chez Pico (livraison 6, lot 3) : l'enfant en pied, de face et de dos, son visage, une bouche et un œil en
gros plan, une main (la paume, puis le dos), un pied, le pantin articulé (en pièces, l'appli les fait plier), l'intérieur
du corps (chaque organe à part, pour le faire bouger) et le squelette.

Chaque dessin donne ses zones à toucher : le contour des parties, relevé sur les masques mêmes du dessin (`infos.zones`,
en unités du cadre). L'appli n'a donc pas une deuxième géométrie à tenir à jour. L'enfant dessiné n'a pas de nom ; il est
habillé, et rien d'intime n'est dessiné. Les faits sont dans le README (« Lot 3 »), avec leurs sources."""
import math
import cv2
import numpy as np
from moteur import *
from personnages import part, flat, INK
from couches import Atelier

PEAU, PEAU_F, PEAU_C, JOUE = "#E6B088", "#C98A62", "#F2C7A5", "#EE9079"
CHEVEUX, CHEVEUX_L = "#4B3129", "#74503F"
TSHIRT, TSHIRT_F = "#FFCB57", "#E9A92C"
SHORT, SHORT_F = "#4C8FD3", "#3470B0"
LEVRE, DENT, LANGUE, BOUCHE = "#DB8571", "#FFFDF6", "#EF8B95", "#7A2E3A"

# ---------------------------------------------------------------------------- zones à toucher
def trace(R, m, eps=1.3, mini=12):
    """Le contour d'un masque, simplifié, en unités du cadre : « M x y L… Z » (plusieurs morceaux : plusieurs tracés)."""
    S = R.S
    a = np.pad((m.a > 0.5).astype(np.uint8), 2)
    cs, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < mini * S * S:
            continue
        p = cv2.approxPolyDP(c, eps * S, True)[:, 0, :].astype(float)
        p = (p - 2 + np.array([m.x0, m.y0])) / S
        out.append("M" + "L".join(f"{round(x)} {round(y)}" for x, y in p) + "Z")
    return "".join(sorted(out))

class Zones(dict):
    """Les zones d'un dessin, remplies pendant le rendu (le dessin est peint deux fois : même résultat)."""
    def noter(self, R, nom, *masques):
        self.setdefault("zones", {})[nom] = trace(R, m_union(*masques))

def membre(R, pts, larg, n=18):
    """Un membre : une bande souple le long de ses points, aux bouts ronds."""
    c = catmull(pts, closed=False, n=n)
    w = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(larg)), larg)
    bouts = [R.mask(circle(*c[0], w[0])), R.mask(circle(*c[-1], w[-1]))]
    return m_union(R.mask(ribbon(c, w)), *bouts)

def miroir(pts, cx=200):
    return [(2 * cx - p[0], *p[1:]) for p in pts]

# ---------------------------------------------------------------------------- l'enfant, en pied (cadre 400 × 720)
ENFANT = (400, 720)
MAT_PEAU = dict(puff=13, line_w=1.7, tex=0.55, spec=0.06)
EPAULE, COUDE, POIGNET = (139, 262), (96, 346), (62, 420)
HANCHE, GENOU, CHEVILLE = (169, 440), (161, 548), (156, 640)

def boucles(R, cx, cy, rx, ry, r, a0, a1, n, seed=3, bouts=0.0):
    """Une masse de cheveux bouclés : des ronds le long d'un arc ; bouts : ce que perdent les ronds des deux bouts."""
    rng = np.random.default_rng(seed)
    ms = []
    for k in range(n):
        a = math.radians(a0 + (a1 - a0) * k / (n - 1))
        t = abs(2 * k / (n - 1) - 1)
        ms.append(R.mask(circle(cx + rx * math.cos(a), cy + ry * math.sin(a), r * (0.9 + 0.22 * rng.random()) * (1 - bouts * t ** 4))))
    return m_union(*ms)

def doux(m, r):
    """Un masque au bord fondu (les joues)."""
    p = m.padded(int(r * 3 + 2))
    return Mask(cv2.GaussianBlur(p.a, (0, 0), r), p.x0, p.y0)

def meches(R, m, x0, y0, x1, y1, pas, r, seed=5):
    """Quelques boucles claires, posées en quinconce, pour lire la matière des cheveux."""
    rng = np.random.default_rng(seed)
    ls = []
    for j, y in enumerate(np.arange(y0, y1, pas * 0.86)):
        for x in np.arange(x0 + (pas / 2 if j % 2 else 0), x1, pas):
            cx, cy, b = x + rng.uniform(-3, 3) * r / 9, y + rng.uniform(-3, 3) * r / 9, rng.uniform(0, 360)
            ls.append(R.line_mask([(cx + r * math.cos(math.radians(b + t)), cy + r * math.sin(math.radians(b + t))) for t in (0, 60, 120, 180, 230)], r * 0.26))
    return m_clip(m_union(*ls), m_grow(m, -r * 0.9 * R.S))

def repere(cx, cy, k):
    """Le repère de la tête (centre 200, 122) ramené en (cx, cy), à l'échelle k."""
    return lambda x, y: (cx + (x - 200) * k, cy + (y - 122) * k)

def tete_nue(R, P, k, dos=False, oreille_detail=False):
    """Le crâne, les oreilles et les cheveux bouclés ; renvoie leurs masques."""
    crane = R.mask(catmull([P(200, 34), P(262, 60), P(280, 120), P(266, 172), P(232, 204), P(200, 211), P(168, 204), P(134, 172), P(120, 120), P(138, 60)], n=10))
    oreilles = []
    for x, s in ((120, 1), (280, -1)):
        o = R.mask(catmull([P(x - s * 2, 114), P(x - s * 14, 120), P(x - s * 16, 136), P(x - s * 10, 150), P(x, 156), P(x + s * 10, 146), P(x + s * 10, 122)], n=8))
        creux = [(R.line_mask([P(x + s * 2, 124), P(x - s * 7, 126), P(x - s * 9, 136), P(x - s * 3, 146)], 2.2 * k), PEAU_F, 0.5 * k)]
        if oreille_detail:
            creux.append((R.mask(ellipse(*P(x - s * 1, 137), 4.6 * k, 7 * k)), PEAU_F, 1.6 * k))
        part(R, o, PEAU, Mat(**{**MAT_PEAU, "puff": 6 * k}), decal=creux if not dos else None)
        oreilles.append(o)
    part(R, crane, PEAU, Mat(**{**MAT_PEAU, "puff": 26 * k}))
    masse = boucles(R, *P(200, 114), 78 * k, 80 * k, 23 * k, 184, 356, 15, bouts=0.45)
    haut = R.mask(catmull([P(120, 106), P(130, 66), P(166, 38), P(200, 32), P(234, 38), P(270, 66), P(280, 106), P(264, 100), P(246, 82), P(200, 72), P(154, 82), P(136, 100)], n=8))
    if dos:
        haut = R.mask(catmull([P(116, 116), P(134, 58), P(200, 30), P(266, 58), P(284, 116), P(278, 160), P(252, 188), P(200, 196), P(148, 188), P(122, 160)], n=10))
        masse = m_union(masse, boucles(R, *P(200, 122), 74 * k, 66 * k, 22 * k, 10, 170, 11, seed=8))
    tif = m_union(masse, haut)
    part(R, tif, CHEVEUX, Mat(puff=12 * k, line_w=1.6, tex=0.9), decal=[(meches(R, tif, *P(104, 26), *P(300, 210), 30 * k, 8.5 * k), CHEVEUX_L, 0.6)])
    return crane, oreilles, tif

def tete(R, z=None, dos=False, cx=200, cy=122, k=1.0):
    """La tête, de face (le visage) ou de dos (les cheveux). k : l'échelle, autour de (cx, cy)."""
    P = repere(cx, cy, k)
    crane, oreilles, tif = tete_nue(R, P, k, dos)
    if not dos:
        for x in (150, 250):
            flat(R, doux(R.mask(ellipse(*P(x, 168), 14 * k, 9 * k)), 2.4 * R.S * k), JOUE)
        yeux(R, P, k)
        flat(R, R.line_mask([P(195, 158), P(200, 162), P(206, 158)], 2.6 * k), PEAU_F)
        sourire(R, *P(200, 178), 44 * k)
    if z is not None:
        z.noter(R, "tete", crane, tif, *oreilles)
    return m_union(crane, tif, *oreilles)

def yeux(R, P, k):
    for x, s in ((170, -1), (230, 1)):
        ex, ey = P(x, 136)
        part(R, R.mask(ellipse(ex, ey, 14.5 * k, 17 * k)), "#FFFFFF", Mat(puff=3, line_w=1.1, tex=0.1), shadow=False)
        flat(R, R.mask(ellipse(ex + 0.4 * k, ey + 1.6 * k, 9.6 * k, 12 * k)), "#33231D")
        flat(R, R.mask(circle(ex - 2.8 * k, ey - 3.6 * k, 3.8 * k)), "#FFFFFF")
        flat(R, R.mask(circle(ex + 3.8 * k, ey + 5.2 * k, 1.8 * k)), "#FFFFFF")
        flat(R, R.line_mask([P(x - 13, 111.5 + (1 if s < 0 else 0)), P(x - 5, 107), P(x + 5, 107), P(x + 13, 111.5 + (1 if s > 0 else 0))], 3.4 * k), CHEVEUX)

def sourire(R, x, y, w):
    m = R.mask(catmull([(x - w / 2, y - w * 0.08), (x, y - w * 0.02), (x + w / 2, y - w * 0.08), (x + w * 0.32, y + w * 0.24), (x, y + w * 0.35), (x - w * 0.32, y + w * 0.24)], n=8))
    part(R, m, BOUCHE, Mat(puff=2, line_w=1.2, tex=0.2), shadow=False,
         decal=[(m_clip(R.mask(ellipse(x, y + w * 0.34, w * 0.26, w * 0.15)), m), LANGUE, 0.8), (m_clip(R.mask(rrect(x - w * 0.34, y - w * 0.12, w * 0.68, w * 0.16, w * 0.05)), m), DENT, 0.4)])

def main_simple(R, poignet, angle, s=1.0, cote=1):
    """Une main ouverte, simple (l'enfant en pied) : la paume, quatre doigts et le pouce vers le corps."""
    x, y = poignet
    A = Affine.T(x, y) @ Affine.R(angle) @ Affine.S(s * cote, s)
    T = lambda pts: A.apply(np.array(pts, float))
    ms = [R.mask(T(catmull([(-10, -4), (10, -4), (15, 12), (13, 28), (0, 32), (-13, 28), (-15, 12)], n=8)))]
    for bx, by, tx, ty, l in ((-10, 24, -20, 45, 4.3), (-3.6, 28, -7.5, 53, 4.5), (4, 28, 5.5, 52, 4.5), (10.5, 24, 17.5, 43, 4.1)):
        ms.append(membre(R, T([(bx, by), ((bx + tx) / 2, (by + ty) / 2), (tx, ty)]), [l * s, l * s, l * s * 0.92], n=5))
    ms.append(membre(R, T([(12, 6), (22, 11), (29, 20)]), [6 * s, 5.4 * s, 4.7 * s], n=5))
    return m_union(*ms)

def pied_face(R, cheville, sens, dos=False):
    """Un pied vu de face (les orteils) ou de dos (le talon)."""
    x, y = cheville
    if dos:
        return [R.mask(catmull([(x - 14, y - 10), (x + 14, y - 10), (x + 20, y + 18), (x + 18, y + 42), (x, y + 50), (x - 18, y + 42), (x - 20, y + 18)], n=8))]
    bout = x + sens * 6
    ms = [R.mask(catmull([(x - 13, y - 10), (x + 13, y - 10), (bout + 22, y + 26), (bout + 23, y + 42), (bout, y + 50), (bout - 23, y + 42), (bout - 22, y + 26)], n=8))]
    for k, (dx, r) in enumerate(((-17, 7.6), (-7.0, 6.2), (2.0, 5.6), (10.2, 5.2), (17.6, 4.7))):
        ms.append(R.mask(circle(bout - sens * dx, y + 48 - k * 0.8, r)))
    return ms

def enfant(R, z, dos=False):
    """L'enfant debout, les bras un peu écartés. Les zones : chaque grande partie du corps."""
    D_ = [(200 + s * 40, 700) for s in (-1, 1)]
    R.cast(R.mask(ellipse(204, 694, 92, 11)), dx=5, dy=2, blur=5, op=0.26)
    bras, mains, jambes, pieds, manches, epaules = [], [], [], [], [], []
    for cote in (-1, 1):
        f = (lambda p: p) if cote < 0 else (lambda p: (400 - p[0], p[1]))
        e, c, p = f(EPAULE), f(COUDE), f(POIGNET)
        h, g, ch = f(HANCHE), f(GENOU), f(CHEVILLE)
        jm = membre(R, [h, g, ch], [25, 19, 12.5])
        pm = m_union(*pied_face(R, ch, cote, dos))
        jp = m_fuse(m_union(jm, pm), 1.6 * R.S)
        plis = [] if dos else [(R.line_mask([(g[0] - 10, g[1] + 6), (g[0], g[1] + 10), (g[0] + 10, g[1] + 6)], 2.0), PEAU_F, 0.5)]
        if dos:
            plis = [(R.line_mask([(g[0] - 11, g[1] + 2), (g[0], g[1] - 2), (g[0] + 11, g[1] + 2)], 2.0), PEAU_F, 0.6), (R.line_mask([(ch[0] - 12, ch[1] + 38), (ch[0], ch[1] + 43), (ch[0] + 12, ch[1] + 38)], 1.8), PEAU_F, 0.5)]
        part(R, jp, PEAU, Mat(**MAT_PEAU), decal=plis)
        if not dos:
            for k, dx in enumerate((-17, -7.0, 2.0, 10.2, 17.6)):
                flat(R, R.mask(ellipse(ch[0] + cote * 6 - cote * dx, ch[1] + 50 - k * 0.8, 3.4 - k * 0.3, 2.6 - k * 0.2)), PEAU_C)
        jambes.append(jm); pieds.append(pm)
        bm = membre(R, [e, c, p], [19, 16.5, 12.5])
        a = math.degrees(math.atan2(p[1] - c[1], p[0] - c[0])) - 90
        mm = main_simple(R, p, a, 1.3, cote=1 if cote < 0 else -1)
        bp = m_fuse(m_union(bm, mm), 1.0 * R.S)
        part(R, bp, PEAU, Mat(**MAT_PEAU), decal=[(R.line_mask([(c[0] - 9, c[1] + 2), (c[0], c[1] + 5), (c[0] + 9, c[1] + 1)], 1.8), PEAU_F, 0.6)])
        bras.append(bm); mains.append(mm)
    cou = R.mask(catmull([(181, 196), (219, 196), (221, 226), (232, 240), (200, 246), (168, 240), (179, 226)], n=8))
    part(R, cou, PEAU, Mat(**{**MAT_PEAU, "puff": 9}), decal=[(R.mask(ellipse(200, 208, 24, 9)), PEAU_F, 4.0)])
    # le short, puis le t-shirt et ses manches
    sh = R.mask(catmull([(139, 408, "c"), (261, 408, "c"), (268, 470), (266, 512, "c"), (207, 514, "c"), (200, 470, "c"), (193, 514, "c"), (134, 512, "c"), (132, 470)], n=8))
    part(R, sh, SHORT, Mat(puff=11, line_w=1.7, tex=0.8), decal=[(R.line_mask([(200, 414), (200, 468)], 2.0, smooth_it=False), SHORT_F, 0.5), (m_clip(m_union(R.mask(rrect(130, 503, 66, 7, 2)), R.mask(rrect(204, 503, 66, 7, 2))), sh), SHORT_F, 0.4)])
    ts = [R.mask(catmull([(176, 238), (200, 247 if not dos else 241), (224, 238), (258, 246), (272, 262), (264, 300), (263, 360), (268, 424), (200, 430), (132, 424), (137, 360), (136, 300), (128, 262), (142, 246)], n=10))]
    for cote in (-1, 1):
        f = (lambda p: p) if cote < 0 else (lambda p: (400 - p[0], p[1]))
        manches.append(membre(R, [f((146, 258)), f((128, 284)), f((114, 312))], [20, 20.5, 19.5], n=6))
        epaules.append(R.mask(circle(*f((139, 262)), 25)))
    tm = m_fuse(m_union(*ts, *manches), 1.4 * R.S)
    coeur = [] if dos else [(R.mask(catmull([(200, 326), (177, 302), (176, 285), (188, 278), (200, 288), (212, 278), (224, 285), (223, 302)], n=8)), "#F07FA8", 0.8)]
    ourlets = m_union(*[R.line_mask([f_((101, 318)), f_((114, 327)), f_((130, 330))], 2.4) for f_ in (lambda p: p, lambda p: (400 - p[0], p[1]))])
    part(R, tm, TSHIRT, Mat(puff=13, line_w=1.7, tex=0.8), decal=coeur + [(m_clip(ourlets, tm), TSHIRT_F, 0.5), (m_clip(R.line_mask([(140, 418), (200, 424), (260, 418)], 2.4), tm), TSHIRT_F, 0.5)])
    tete_ = tete(R, z, dos)
    # les zones se touchent sans se recouvrir : chaque point du corps n'a qu'un nom
    corps_, ep = m_sub(m_union(*ts), *epaules), m_union(*epaules)
    cou_ = m_sub(m_clip(R.mask(rrect(162, 205, 76, 38, 6)), m_union(cou, R.mask(rrect(178, 200, 44, 44, 4)))), tete_)
    z.noter(R, "cou", cou_)
    z.noter(R, "epaule", *epaules)
    if dos:
        z.noter(R, "dos", m_sub(m_clip(R.mask(rrect(120, 236, 160, 186, 4)), corps_), cou_))
    else:
        z.noter(R, "poitrine", m_sub(m_clip(R.mask(rrect(120, 236, 160, 88, 2)), corps_), cou_))
        z.noter(R, "ventre", m_clip(R.mask(rrect(120, 324, 160, 100, 2)), corps_))
    z.noter(R, "bras", *[m_sub(m_union(b, m), ep, mn, corps_) for b, m, mn in zip(bras, manches, mains)])
    z.noter(R, "main", *mains)
    z.noter(R, "jambe", *[m_sub(m_union(m_clip(j, R.mask(rrect(120, 470, 160, 180, 2))), m_clip(R.mask(rrect(130 if i == 0 else 202, 450, 68, 66, 3)), sh)), p) for i, (j, p) in enumerate(zip(jambes, pieds))])
    z.noter(R, "pied", *pieds)

# ---------------------------------------------------------------------------- le visage (cadre 640 × 640)
VISAGE = (640, 640)

def visage(R, z):
    k = 2.62
    P = repere(320, 306, k)
    cou = R.mask(catmull([(262, 500), (378, 500), (384, 580), (420, 640, "c"), (220, 640, "c"), (256, 580)], n=8))
    part(R, cou, PEAU, Mat(**{**MAT_PEAU, "puff": 26}), decal=[(R.mask(ellipse(320, 548, 74, 30)), PEAU_F, 9.0)])
    col = R.mask(catmull([(178, 640, "c"), (226, 610), (250, 626), (320, 640), (390, 626), (414, 610), (462, 640, "c"), (462, 700, "c"), (178, 700, "c")], n=8))
    part(R, col, TSHIRT, Mat(puff=12, line_w=1.8, tex=0.8))
    crane, oreilles, tif = tete_nue(R, P, k, oreille_detail=True)
    joues = [R.mask(ellipse(*P(x, 168), 17 * k, 13 * k)) for x in (147, 253)]
    for j in joues:
        flat(R, m_clip(doux(R.mask(ellipse((j.box[0] + j.box[2]) / 2 / R.S, (j.box[1] + j.box[3]) / 2 / R.S, 14 * k, 9.5 * k)), 3 * k * R.S), crane), JOUE)
    # le nez : l'arête, le bout et les narines
    N = lambda x, y: P(x, y - 5)
    nez = R.mask(catmull([N(195, 140), N(205, 140), N(209, 156), N(213, 164), N(208, 171), N(192, 171), N(187, 164), N(191, 156)], n=8))
    part(R, m_clip(nez, R.mask(rrect(*N(180, 146), 40 * k, 30 * k, 4))), PEAU, Mat(puff=9 * k * 0.5, line=False, tex=0.4), shadow=False)
    flat(R, R.line_mask([N(187.5, 163), N(187, 169), N(192, 171.5)], 1.5 * k), PEAU_F)
    flat(R, R.line_mask([N(212.5, 163), N(213, 169), N(208, 171.5)], 1.5 * k), PEAU_F)
    for x in (195.2, 204.8):
        flat(R, R.mask(ellipse(*N(x, 170), 2.5 * k, 1.5 * k)), "#9C5A40")
    flat(R, R.line_mask([N(197, 173), N(200, 174), N(203, 173)], 1.3 * k), PEAU_F)
    # les yeux : le blanc, l'iris, la paupière et les cils ; les sourcils
    oeils, cils_, sourcils = [], [], []
    for x, s in ((170, -1), (230, 1)):
        ex, ey = P(x, 135)
        blanc = R.mask(catmull([P(x - 17, 137), P(x - 11, 125.5), P(x, 122), P(x + 11, 125.5), P(x + 17, 137), P(x + 10, 147), P(x, 149.5), P(x - 10, 147)], n=8))
        part(R, blanc, "#FFFFFF", Mat(puff=8, line_w=1.4, tex=0.1), shadow=False)
        iris = m_clip(R.mask(circle(ex + 0.5 * k, ey + 1.0 * k, 11.5 * k)), blanc)
        part(R, iris, "#8A5A34", Mat(puff=8, line_w=1.2, tex=0.7), shadow=False)
        flat(R, m_clip(R.mask(circle(ex + 0.5 * k, ey + 1.0 * k, 6.4 * k)), blanc), "#2B1C16")
        flat(R, R.mask(circle(ex - 3.4 * k, ey - 3.4 * k, 3.3 * k)), "#FFFFFF")
        flat(R, R.mask(circle(ex + 4.4 * k, ey + 5.2 * k, 1.6 * k)), "#FFFFFF")
        bord = R.line_mask([P(x - 18, 137), P(x - 11, 124.5), P(x, 121), P(x + 11, 124.5), P(x + 18, 137)], 2.4 * k)
        flat(R, bord, "#3A241C")
        cs = []
        for dx in (-15.5, -9.5, 0, 9.5, 15.5):
            bx, by = x + dx * 0.98, 137.5 + (-17 + abs(dx) ** 2 * 0.036)
            cs.append(R.line_mask([P(bx, by), P(bx + dx * 0.10, by - 2.8), P(bx + dx * 0.24, by - 5.0)], 1.7 * k))
        cil = m_union(*cs)
        flat(R, cil, "#3A241C")
        cils_.append(m_grow(cil, 2.0 * R.S))
        oeils.append(blanc)
        so = membre(R, [P(x - 16, 108 + (2 if s < 0 else 0)), P(x - 6, 102), P(x + 6, 102), P(x + 16, 108 + (2 if s > 0 else 0))], [2.0 * k, 3.4 * k, 3.4 * k, 2.0 * k])
        part(R, so, CHEVEUX, Mat(puff=5, line_w=1.0, tex=0.9), shadow=False)
        sourcils.append(so)
    # la bouche : deux lèvres, les dents du haut, la langue
    x, y = P(200, 178.5)
    w = 46 * k
    dehors = R.mask(catmull([(x - w * 0.5, y - w * 0.05), (x - w * 0.22, y - w * 0.135), (x, y - w * 0.10), (x + w * 0.22, y - w * 0.135), (x + w * 0.5, y - w * 0.05), (x + w * 0.33, y + w * 0.22), (x, y + w * 0.33), (x - w * 0.33, y + w * 0.22)], n=10))
    dedans = R.mask(catmull([(x - w * 0.41, y - w * 0.02), (x, y - w * 0.035), (x + w * 0.41, y - w * 0.02), (x + w * 0.27, y + w * 0.16), (x, y + w * 0.235), (x - w * 0.27, y + w * 0.16)], n=10))
    part(R, dehors, LEVRE, Mat(puff=8, line_w=1.2, tex=0.4))
    dents = m_clip(R.mask(rrect(x - w * 0.34, y - w * 0.09, w * 0.68, w * 0.15, w * 0.04)), dedans)
    langue = m_clip(R.mask(ellipse(x, y + w * 0.22, w * 0.21, w * 0.11)), dedans)
    raies = m_union(*[R.line_mask([(x + w * d, y - w * 0.09), (x + w * d, y + w * 0.06)], 1.6, smooth_it=False) for d in (-0.21, -0.105, 0, 0.105, 0.21)])
    part(R, dedans, BOUCHE, Mat(puff=5, line_w=1.2, tex=0.3), shadow=False, decal=[(langue, LANGUE, 1.2), (dents, DENT, 0.5), (m_clip(raies, dents), "#D9D2C2", 0.4)])
    # les zones, de la plus grande à la plus petite
    yeux_y = P(0, 100)[1]
    z.noter(R, "cheveux", tif)
    z.noter(R, "oreille", *[m_sub(o, crane) if False else o for o in oreilles])
    z.noter(R, "front", m_sub(m_clip(R.mask(rrect(*P(130, 60), 140 * k, 40 * k, 2)), crane), tif))
    z.noter(R, "joue", *[m_clip(j, crane) for j in joues])
    z.noter(R, "menton", m_clip(R.mask(ellipse(*P(200, 209), 34 * k, 12 * k)), crane))
    z.noter(R, "nez", nez)
    z.noter(R, "bouche", dehors)
    z.noter(R, "yeux", *oeils)
    z.noter(R, "sourcil", *sourcils)
    z.noter(R, "cou", m_sub(cou, crane, col))

# ---------------------------------------------------------------------------- la bouche et l'œil en gros plan (560 × 400)
LOUPE = (560, 400)

def fond_peau(R, l=560, h=400):
    """Un médaillon de peau, comme vu à la loupe."""
    m = R.mask(rrect(10, 10, l - 20, h - 20, 70))
    part(R, m, PEAU, Mat(puff=20, profile="pillow", line_w=2.2, tex=0.5))
    return m

def bouche(R, z):
    fond_peau(R)
    x, y, w = 280, 188, 440
    dehors = R.mask(catmull([(x - w * 0.5, y - w * 0.04), (x - w * 0.2, y - w * 0.20), (x, y - w * 0.155), (x + w * 0.2, y - w * 0.20), (x + w * 0.5, y - w * 0.04), (x + w * 0.34, y + w * 0.25), (x, y + w * 0.36), (x - w * 0.34, y + w * 0.25)], n=12))
    dedans = R.mask(catmull([(x - w * 0.40, y - w * 0.02), (x, y - w * 0.055), (x + w * 0.40, y - w * 0.02), (x + w * 0.27, y + w * 0.17), (x, y + w * 0.235), (x - w * 0.27, y + w * 0.17)], n=12))
    part(R, dehors, LEVRE, Mat(puff=24, line_w=2.0, tex=0.5, spec=0.10))
    haut = m_clip(m_union(*[R.mask(rrect(x + d * w * 0.108 - w * 0.052, y - w * 0.12, w * 0.104, w * (0.20 if abs(d) < 1 else 0.185 if abs(d) < 2 else 0.17), 9)) for d in (-2.5, -1.5, -0.5, 0.5, 1.5, 2.5)]), dedans)
    langue = m_clip(R.mask(catmull([(x - w * 0.22, y + w * 0.26), (x - w * 0.2, y + w * 0.155), (x - w * 0.05, y + w * 0.125), (x, y + w * 0.14), (x + w * 0.05, y + w * 0.125), (x + w * 0.2, y + w * 0.155), (x + w * 0.22, y + w * 0.26)], n=10)), dedans)
    part(R, dedans, BOUCHE, Mat(puff=12, line_w=1.8, tex=0.3), shadow=False)
    part(R, langue, LANGUE, Mat(puff=16, line_w=1.4, tex=0.7), shadow=False, decal=[(R.line_mask([(x, y + w * 0.15), (x, y + w * 0.225)], 3.0, smooth_it=False), "#D96C79", 1.2)])
    part(R, haut, DENT, Mat(puff=8, line_w=1.4, tex=0.15, spec=0.2), shadow=False,
         decal=[(m_union(*[R.line_mask([(x + d * w * 0.108, y - w * 0.12), (x + d * w * 0.108, y + w * 0.09)], 2.2, smooth_it=False) for d in (-2, -1, 0, 1, 2)]), "#CFC6B2", 0.5)])
    # la lèvre du haut et celle du bas : deux formes, coupées aux coins de la bouche
    levres = m_sub(dehors, dedans)
    z.noter(R, "levre", m_sub(levres, R.mask(rrect(x - w, y - w * 0.02 - 2, 2 * w, 4, 1))))
    z.noter(R, "dent", haut)
    z.noter(R, "langue", langue)

def oeil(R, z):
    fond_peau(R)
    x, y = 280, 236
    blanc = R.mask(catmull([(x - 168, y + 6), (x - 104, y - 74), (x, y - 104), (x + 104, y - 74), (x + 168, y + 6), (x + 98, y + 72), (x, y + 92), (x - 98, y + 72)], n=12))
    part(R, R.mask(catmull([(x - 176, y + 2), (x - 110, y - 88), (x, y - 122), (x + 110, y - 88), (x + 176, y + 2), (x + 104, y - 70), (x, y - 100), (x - 104, y - 70)], n=12)), PEAU_F, Mat(puff=6, line=False, tex=0.4), shadow=False)
    part(R, blanc, "#FFFFFF", Mat(puff=26, line_w=2.0, tex=0.1), shadow=False)
    iris = m_clip(R.mask(circle(x, y - 4, 84)), blanc)
    rais = m_union(*[R.line_mask([(x + 40 * math.cos(a), y - 4 + 40 * math.sin(a)), (x + 78 * math.cos(a), y - 4 + 78 * math.sin(a))], 3.0, smooth_it=False) for a in np.linspace(0, 2 * math.pi, 26, endpoint=False)])
    part(R, iris, "#8A5A34", Mat(puff=22, line_w=2.0, tex=0.7), shadow=False, decal=[(m_clip(rais, iris), "#B07A48", 1.2)])
    flat(R, m_clip(R.mask(circle(x, y - 4, 44)), blanc), "#2B1C16")
    flat(R, R.mask(circle(x - 26, y - 36, 19)), "#FFFFFF")
    flat(R, R.mask(circle(x + 30, y + 26, 9)), "#FFFFFF")
    flat(R, R.line_mask([(x - 172, y + 6), (x - 106, y - 77), (x, y - 107), (x + 106, y - 77), (x + 172, y + 6)], 11), "#3A241C")
    cs = []
    for dx in (-150, -112, -70, -24, 24, 70, 112, 150):
        by = y - 108 + (abs(dx) / 172) ** 2.2 * 104
        cs.append(membre(R, [(x + dx, by + 4), (x + dx * 1.10, by - 24), (x + dx * 1.27, by - 46)], [4.6, 3.6, 1.6], n=8))
    cil = m_union(*cs)
    flat(R, cil, "#3A241C")
    so = membre(R, [(x - 178, y - 142), (x - 90, y - 192), (x + 20, y - 200), (x + 120, y - 184), (x + 186, y - 144)], [8, 17, 19, 16, 7])
    poils = m_union(*[R.line_mask([(x - 170 + k * 17, y - 146 - 48 * math.sin(math.pi * (k + 1) / 22)), (x - 152 + k * 17, y - 162 - 50 * math.sin(math.pi * (k + 1) / 22))], 2.4, smooth_it=False) for k in range(20)])
    part(R, so, CHEVEUX, Mat(puff=10, line_w=1.6, tex=1.0), shadow=False, decal=[(m_clip(poils, so), CHEVEUX_L, 0.8)])
    z.noter(R, "sourcil", so)
    z.noter(R, "oeil", blanc)
    # à toucher : la bande où poussent les cils, plutôt que chaque poil
    bande = membre(R, [(x - 190, y - 6), (x - 122, y - 98), (x, y - 134), (x + 122, y - 98), (x + 190, y - 6)], [18, 25, 27, 25, 18])
    z.noter(R, "cil", m_sub(bande, m_grow(blanc, 2 * R.S), m_grow(so, 3 * R.S)))

# ---------------------------------------------------------------------------- la main (560 × 640) et le pied (600 × 420)
MAIN, PIED = (560, 640), (600, 420)
# les doigts, depuis le pouce : la base, le bout, la demi-largeur ; la paume est tournée vers nous, le pouce à gauche
DOIGTS = {
    "pouce": ((150, 470), (74, 386), (30, 322), 33, 27),
    "index": ((206, 344), (178, 228), (160, 118), 31, 25),
    "majeur": ((282, 330), (283, 190), (284, 62), 31, 25),
    "annulaire": ((354, 346), (386, 228), (408, 116), 30, 24),
    "auriculaire": ((410, 392), (466, 306), (506, 226), 26, 21),
}

def main(R, z, dos=False):
    """Une main ouverte : la paume (dos=False), ou le dos et ses ongles, le pouce de l'autre côté."""
    f = (lambda p: (560 - p[0], p[1])) if dos else (lambda p: p)
    F = lambda pts: [f(p) for p in pts]
    doigts = {n: membre(R, F([a, b, c]), [w0, (w0 + w1) / 2 + 1, w1], n=16) for n, (a, b, c, w0, w1) in DOIGTS.items()}
    paume = R.mask(catmull(F([(176, 350), (240, 322), (320, 322), (392, 356), (428, 414), (418, 498), (372, 552), (210, 556), (150, 506), (132, 446), (150, 396)]), n=12))
    poignet = R.mask(catmull(F([(206, 520), (372, 516), (364, 580), (372, 660, "c"), (212, 660, "c"), (220, 584)]), n=8))
    m = m_fuse(m_union(paume, poignet, *doigts.values()), 5 * R.S)
    lignes = []
    if not dos:
        for pts in ([(170, 408), (250, 394), (330, 404), (392, 392)], [(160, 432), (238, 436), (318, 466), (380, 486)], [(196, 398), (228, 440), (232, 500), (216, 548)]):
            lignes.append((R.line_mask(F(pts), 4.4), PEAU_F, 1.4))
        for n, (a, b, c, w0, w1) in DOIGTS.items():  # les plis des doigts
            for t in ((0.5,) if n == "pouce" else (0.06, 0.40, 0.70)):
                x, y = a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t
                u = np.array([c[0] - a[0], c[1] - a[1]], float); u /= np.linalg.norm(u); v = np.array([-u[1], u[0]]) * w1 * 0.72
                lignes.append((R.line_mask(F([(x - v[0], y - v[1]), (x + u[0] * -4, y + u[1] * -4), (x + v[0], y + v[1])]), 3.4), PEAU_F, 1.1))
    else:
        for n, (a, b, c, w0, w1) in DOIGTS.items():  # les plis des phalanges
            for t in ((0.52,) if n == "pouce" else (0.36, 0.40, 0.66)):
                x, y = a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t
                u = np.array([c[0] - a[0], c[1] - a[1]], float); u /= np.linalg.norm(u); v = np.array([-u[1], u[0]]) * w1 * 0.5
                lignes.append((R.line_mask(F([(x - v[0], y - v[1]), (x + u[0] * 3, y + u[1] * 3), (x + v[0], y + v[1])]), 2.8), PEAU_F, 1.0))
    part(R, m, PEAU, Mat(puff=24, line_w=2.2, tex=0.6, spec=0.08), decal=lignes)
    ongles = []
    if dos:
        for n, (a, b, c, w0, w1) in DOIGTS.items():
            u = np.array([c[0] - b[0], c[1] - b[1]], float); u /= np.linalg.norm(u)
            ang = math.degrees(math.atan2(u[1], u[0])) + 90
            cx, cy = c[0] + u[0] * 1, c[1] + u[1] * 1
            A = Affine.T(cx, cy) @ Affine.R(ang)
            w = w1 * 0.70
            pts = A.apply(np.array(catmull([(-w, 14), (-w, -8), (-w * 0.62, -21), (0, -25), (w * 0.62, -21), (w, -8), (w, 14), (w * 0.6, 21), (0, 23), (-w * 0.6, 21)], n=8)))
            o = R.mask([f(tuple(p)) for p in pts])
            blanc = R.mask([f(tuple(p)) for p in A.apply(np.array(catmull([(-w * 0.8, -14), (0, -27), (w * 0.8, -14), (0, -19)], n=8)))])
            part(R, o, "#F9D3C0", Mat(puff=6, line_w=1.6, tex=0.2, spec=0.35), shadow=False, decal=[(m_clip(blanc, o), "#FFFFFF", 1.0)])
            ongles.append(o)
    man = R.mask(catmull(F([(194, 610), (286, 602), (380, 608), (388, 634), (384, 700, "c"), (190, 700, "c"), (186, 636)]), n=8))
    part(R, man, TSHIRT, Mat(puff=12, line_w=2.0, tex=0.8), decal=[(m_clip(R.line_mask(F([(186, 632), (286, 624), (388, 630)]), 3.4), man), TSHIRT_F, 0.6)])
    bras_ = m_sub(m_clip(R.mask(rrect(150, 540, 270, 130, 4)), m), man)
    z.noter(R, "poignet", bras_)
    z.noter(R, "paume" if not dos else "dosmain", m_sub(m_clip(m_grow(paume, 2 * R.S), m), bras_))
    for n, d in doigts.items():
        z.noter(R, n, m_sub(m_clip(m_grow(d, 2 * R.S), m), m_grow(paume, 2 * R.S)))
    if ongles:
        z.noter(R, "ongle", *ongles)

def pied(R, z):
    """Un pied nu, de trois quarts : les orteils à gauche, le talon à droite, la cheville en haut."""
    R.cast(R.mask(ellipse(310, 384, 250, 16)), dx=6, dy=2, blur=7, op=0.24)
    corps_ = R.mask(catmull([(420, -20, "c"), (532, -20, "c"), (524, 90), (520, 170), (560, 262), (562, 330), (528, 372), (440, 376), (340, 362), (230, 372), (130, 374), (86, 350), (92, 306), (170, 254), (290, 196), (386, 120), (418, 60)], n=12))
    orteils = []
    # le gros orteil devant, les autres derrière lui, de plus en plus petits
    o = [((92, 328), 50, 40, -6), ((104, 286), 39, 29, -14), ((138, 262), 36, 27, -18), ((172, 240), 33, 25, -22), ((206, 220), 30, 22, -24)]
    for (c, rx, ry, a) in reversed(o):
        m = R.mask(ellipse(*c, rx, ry, a))
        part(R, m, PEAU, Mat(puff=14, line_w=1.9, tex=0.6, spec=0.08))
        orteils.append(m)
    part(R, corps_, PEAU, Mat(puff=26, line_w=2.2, tex=0.6, spec=0.08),
         decal=[(R.mask(ellipse(486, 176, 26, 24)), PEAU_C, 7.0), (R.line_mask([(466, 196), (486, 204), (506, 194)], 3.6), PEAU_F, 1.4), (R.line_mask([(250, 366), (320, 338), (400, 356)], 4.0), PEAU_F, 2.0)])
    for (c, rx, ry, a), k in zip(o[:1], (1,)):
        m = R.mask(ellipse(*c, rx, ry, a))
        part(R, m, PEAU, Mat(puff=16, line_w=1.9, tex=0.6, spec=0.08), shadow=False)
    for (c, rx, ry, a) in o:  # les ongles
        m = R.mask(ellipse(c[0] - rx * 0.46, c[1] - ry * 0.40, rx * 0.34, ry * 0.36, a - 14))
        part(R, m, "#F9D3C0", Mat(puff=4, line_w=1.3, tex=0.2, spec=0.3), shadow=False)
    pan = R.mask(catmull([(402, -40, "c"), (550, -40, "c"), (546, 20), (540, 48), (474, 54), (410, 46), (404, 14)], n=8))
    part(R, pan, SHORT, Mat(puff=14, line_w=2.0, tex=0.8), decal=[(m_clip(R.line_mask([(406, 26), (474, 34), (544, 28)], 3.4), pan), SHORT_F, 0.6)])
    chev = m_sub(m_clip(R.mask(rrect(380, 40, 200, 178, 2)), corps_), pan)
    talon = m_clip(R.mask(catmull([(446, 262), (520, 224), (590, 270), (590, 400), (440, 400), (430, 330)], n=8)), corps_)
    bouts = [*orteils, R.mask(ellipse(*o[0][0], o[0][1], o[0][2], o[0][3]))]
    z.noter(R, "cheville", chev)
    z.noter(R, "talon", talon)
    z.noter(R, "orteil", *bouts)
    # seulement nommé, jamais demandé : ce qui reste, entre les orteils, la cheville et le talon
    z.noter(R, "milieu-pied", m_sub(corps_, *[m_grow(m, 2 * R.S) for m in (chev, talon, pan, *bouts)]))

# ---------------------------------------------------------------------------- le pantin articulé (cadre 480 × 760)
# Le même enfant, en bois peint, en pièces : l'appli les fait tourner autour des attaches (src/activities/corps_scene.ts).
# Repère : celui de l'enfant en pied, décalé de (40, 20).
PANTIN, DEC = (480, 760), (40, 20)
LAITON, LAITON_F = "#E8B84B", "#B07F1E"
ATTACHES = {"cou": (200, 240), "epaule": EPAULE, "coude": COUDE, "poignet": POIGNET, "hanche": (168, 436), "genou": GENOU, "cheville": (156, 636)}

def attache(R, x, y, r=8.5):
    """Une attache de laiton : c'est là que ça plie."""
    m = R.mask(circle(x, y, r))
    part(R, m, LAITON, Mat(puff=5, line_w=1.3, tex=0.3, spec=0.5))
    flat(R, R.line_mask([(x - r * 0.42, y + r * 0.42), (x + r * 0.42, y - r * 0.42)], 1.9, smooth_it=False), LAITON_F)

MAT_BOIS = dict(puff=11, line_w=1.9, tex=1.0, spec=0.12)
def veines(R, m, pts, dec=((-6, 0), (5, 3))):
    """Deux veines du bois, le long de la pièce."""
    return [(m_clip(m_union(*[R.line_mask([(x + dx, y + dy) for x, y in pts], 1.3) for dx, dy in dec]), m), PEAU_F, 0.5)]

def piece(nom, cote=-1):
    f = (lambda p: p) if cote < 0 else (lambda p: (400 - p[0], p[1]))
    def dessin(R):
        R.push(Affine.T(*DEC))
        e, c, p, h, g, ch = (f(ATTACHES[k]) for k in ("epaule", "coude", "poignet", "hanche", "genou", "cheville"))
        if nom == "tete":
            cou = R.mask(catmull([(180, 196), (220, 196), (222, 232), (218, 256), (200, 262), (182, 256), (178, 232)], n=8))
            part(R, cou, PEAU, Mat(**MAT_BOIS), decal=[(R.mask(ellipse(200, 210, 24, 9)), PEAU_F, 4.0)])
            tete(R)
        elif nom == "tronc":
            sh = R.mask(catmull([(139, 404, "c"), (261, 404, "c"), (268, 440), (258, 462), (200, 470), (142, 462), (132, 440)], n=8))
            part(R, sh, SHORT, Mat(**{**MAT_BOIS, "puff": 12}))
            t = R.mask(catmull([(170, 236), (200, 246), (230, 236), (262, 246), (274, 266), (266, 300), (264, 360), (268, 418), (200, 424), (132, 418), (136, 360), (134, 300), (126, 266), (138, 246)], n=10))
            coeur = R.mask(catmull([(200, 340), (175, 314), (174, 296), (187, 288), (200, 299), (213, 288), (226, 296), (225, 314)], n=8))
            part(R, t, TSHIRT, Mat(**{**MAT_BOIS, "puff": 13}), decal=[(coeur, "#F07FA8", 0.8)])
            for q in (ATTACHES["cou"], ATTACHES["epaule"], (400 - ATTACHES["epaule"][0], ATTACHES["epaule"][1]), ATTACHES["hanche"], (400 - ATTACHES["hanche"][0], ATTACHES["hanche"][1])):
                attache(R, q[0], q[1] + (10 if q is ATTACHES["cou"] else 0))
        elif nom == "bras":
            m = membre(R, [e, c], [21, 18])
            part(R, m, PEAU, Mat(**MAT_BOIS), decal=veines(R, m, [e, c]))
            k = 0.52
            ma = membre(R, [e, (e[0] + (c[0] - e[0]) * k, e[1] + (c[1] - e[1]) * k)], [23.5, 22])
            part(R, ma, TSHIRT, Mat(**MAT_BOIS), shadow=False)
            attache(R, *c)
        elif nom == "avant-bras":
            m = membre(R, [c, p], [18, 14.5])
            part(R, m, PEAU, Mat(**MAT_BOIS), decal=veines(R, m, [c, p]))
            attache(R, *p, r=7.5)
        elif nom == "main":
            a = math.degrees(math.atan2(p[1] - c[1], p[0] - c[0])) - 90
            m = m_union(main_simple(R, p, a, 1.3, cote=1 if cote < 0 else -1), R.mask(circle(*p, 14)))
            part(R, m, PEAU, Mat(**MAT_BOIS))
        elif nom == "cuisse":
            m = membre(R, [h, g], [27, 22])
            part(R, m, PEAU, Mat(**MAT_BOIS), decal=veines(R, m, [h, g]))
            k = 0.56
            sh = membre(R, [h, (h[0] + (g[0] - h[0]) * k, h[1] + (g[1] - h[1]) * k)], [30, 28.5])
            part(R, sh, SHORT, Mat(**MAT_BOIS), shadow=False)
            attache(R, *g)
        elif nom == "jambe":
            m = membre(R, [g, ch], [22, 15])
            part(R, m, PEAU, Mat(**MAT_BOIS), decal=veines(R, m, [g, ch]))
            attache(R, *ch, r=7.5)
        elif nom == "pied":
            m = m_union(*pied_face(R, ch, cote), R.mask(circle(*ch, 15)))
            part(R, m, PEAU, Mat(**MAT_BOIS))
        R.pop()
    return dessin

def pivots():
    out = {}
    for k, (x, y) in ATTACHES.items():
        for cote, suf in ((-1, "-g"), (1, "-d")) if k != "cou" else ((-1, ""),):
            out[k + suf] = [round((x if cote < 0 else 400 - x) + DEC[0], 1), round(y + DEC[1], 1)]
    return out

PIECES = {"corps/pantin-tronc": piece("tronc"), "corps/pantin-tete": piece("tete"),
          **{f"corps/pantin-{n}-{'g' if c < 0 else 'd'}": piece(n, c) for n in ("bras", "avant-bras", "main", "cuisse", "jambe", "pied") for c in (-1, 1)}}
ORDRE_PANTIN = [f"{n}-{c}" for c in "gd" for n in ("pied", "jambe", "cuisse", "main", "avant-bras", "bras")] + ["tete", "tronc"]

def pantin_entier(R):
    for n in ORDRE_PANTIN:
        PIECES[f"corps/pantin-{n}"](R)

COUPE_TRONC = 324  # où la poitrine laisse la place au ventre, comme sur l'enfant (repère de l'enfant)
class _Echelle:
    S = 2
def bois_du_pantin():
    """Le bois du pantin au repos, seulement nommé (les articulations sont des ronds autour des pivots, dans l'appli) : ce
    qu'on voit de chaque pièce, une fois celles de devant posées. La poitrine et le ventre se partagent le tronc."""
    masques = {}
    for n in ORDRE_PANTIN:
        _, a = Atelier(*PANTIN, S=_Echelle.S).rgba(PIECES[f"corps/pantin-{n}"])
        masques[n] = m_fuse(Mask((a > 0.62).astype(np.float32), 0, 0), 1.0 * _Echelle.S)
    vu = lambda n: m_sub(masques[n], *[masques[k] for k in ORDRE_PANTIN[ORDRE_PANTIN.index(n) + 1:]]) if n != ORDRE_PANTIN[-1] else masques[n]
    H, W = PANTIN[1] * _Echelle.S, PANTIN[0] * _Echelle.S
    haut = np.zeros((H, W), np.float32); haut[: int((COUPE_TRONC + DEC[1]) * _Echelle.S)] = 1
    haut = Mask(haut, 0, 0)
    z = {"p-tete": [vu("tete")], "p-poitrine": [m_clip(vu("tronc"), haut)], "p-ventre": [m_sub(vu("tronc"), haut)]}
    for nom, pieces in (("p-bras", ("bras", "avant-bras")), ("p-main", ("main",)), ("p-jambe", ("cuisse", "jambe")), ("p-pied", ("pied",))):
        z[nom] = [vu(f"{k}-{c}") for c in "gd" for k in pieces]  # le haut et le bas à part : leur milieu est loin du coude
    return {nom: "".join(trace(_Echelle, m, 1.6, mini=200) for m in ms) for nom, ms in z.items()}

# ---------------------------------------------------------------------------- dedans (cadre 480 × 760)
# Le buste de l'enfant, clair comme un papier calque, et chaque organe à part : l'appli les fait vivre (le cœur bat, les
# poumons se gonflent) et suit la pomme le long du tube digestif. Vu de face : la droite de l'enfant est à notre gauche
# (le foie), sa gauche à notre droite (l'estomac, la pointe du cœur). Le rectum est derrière le short, à peine voilé.
DEDANS = (480, 760)
CALQUE, CALQUE_F = "#FBE8D6", "#D9A982"
ORGANES = {"cerveau": "#F4A9BD", "poumon": "#F7B4B4", "coeur": "#D94F63", "oesophage": "#F1B894", "foie": "#A5564A",
           "estomac": "#F0957E", "grele": "#F8BFA0", "gros": "#D88A78", "rectum": "#C26F5F"}
GRELE = [(236, 572), (206, 580), (196, 594), (240, 600), (284, 598), (288, 614), (240, 620), (198, 618), (194, 634), (238, 640), (282, 638), (284, 654), (240, 660), (200, 660), (184, 664)]
GROS = [(174, 672), (164, 640), (162, 606), (168, 570), (204, 558), (240, 562), (280, 556), (316, 568), (322, 606), (320, 644), (306, 676), (276, 690), (250, 696)]
RECTUM = [(250, 696), (242, 708), (240, 730)]
OESOPHAGE = [(246, 226), (250, 262), (251, 330), (252, 400), (254, 460), (264, 498)]

def dedans(R, z):
    """Le fond : la silhouette, le visage qui sourit, le short."""
    tronc = R.mask(catmull([(206, 250), (274, 250), (278, 300), (336, 316), (384, 334), (400, 372), (374, 430), (362, 490), (358, 580), (366, 660), (374, 790, "c"), (106, 790, "c"), (114, 660),
                            (122, 580), (118, 490), (106, 430), (80, 372), (96, 334), (144, 316), (202, 300)], n=10))
    bras_ = [membre(R, [(240 + s * 132, 360), (240 + s * 176, 520), (240 + s * 196, 660), (240 + s * 200, 800)], [32, 27, 23, 20]) for s in (-1, 1)]
    corps_ = m_fuse(m_union(tronc, *bras_), 4 * R.S)
    P = repere(240, 150, 1.28)
    crane = R.mask(catmull([P(200, 34), P(262, 60), P(280, 120), P(266, 172), P(232, 204), P(200, 211), P(168, 204), P(134, 172), P(120, 120), P(138, 60)], n=10))
    oreilles = [R.mask(ellipse(*P(x, 136), 16, 24)) for x in (119, 281)]
    tif = m_union(boucles(R, *P(200, 114), 78 * 1.28, 80 * 1.28, 23 * 1.28, 184, 356, 15, bouts=0.45))
    mc = dict(puff=16, line_w=1.8, tex=0.5)
    for o in oreilles:
        part(R, o, CALQUE, Mat(**mc))
    part(R, tif, "#E3CDB9", Mat(puff=8, line_w=1.4, tex=0.8))
    part(R, corps_, CALQUE, Mat(**{**mc, "puff": 24}))
    part(R, crane, CALQUE, Mat(**{**mc, "puff": 24}))
    sh = m_clip(R.mask(catmull([(100, 676, "c"), (176, 668), (240, 672), (304, 668), (380, 676, "c"), (384, 790, "c"), (96, 790, "c")], n=8)), m_grow(tronc, 3 * R.S))
    part(R, sh, "#BBD6EF", Mat(puff=10, line_w=1.6, tex=0.8), shadow=False)
    for x in (158, 242):
        flat(R, doux(R.mask(ellipse(*P(x, 172), 16, 10)), 3 * R.S), "#F3B29F")
    for x in (170, 230):
        ex, ey = P(x, 148)
        flat(R, R.mask(ellipse(ex, ey, 8.5, 11)), "#4A3328")
        flat(R, R.mask(circle(ex - 2.6, ey - 3.6, 3.1)), "#FFFFFF")
    sourire(R, *P(200, 180), 50)
    # seulement nommés, jamais demandés : la bouche (la pomme y attend, au début de son voyage) et les yeux
    z.noter(R, "d-bouche", R.mask(ellipse(*P(200, 186), 34, 26)))
    z.noter(R, "d-yeux", *[R.mask(ellipse(*P(x, 148), 17, 20)) for x in (170, 230)])

def trachee(R):
    return m_union(membre(R, [(228, 268), (229, 320), (230, 356)], [8, 8, 8]), membre(R, [(230, 352), (206, 378)], [7, 6]), membre(R, [(230, 352), (268, 380)], [7, 6]))

def cerveau(R):
    x, y = 240, 92
    bosses = [(-62, 8, 22), (-52, -18, 24), (-26, -36, 25), (0, -40, 22), (26, -36, 25), (52, -18, 24), (62, 8, 22), (44, 28, 20), (16, 32, 20), (-16, 32, 20), (-44, 28, 20), (0, 0, 44)]
    m = m_fuse(m_union(*[R.mask(circle(x + dx, y + dy, r)) for dx, dy, r in bosses]), 1.2 * R.S)
    plis = []
    for sx in (-1, 1):
        for pts in ([(8, -46), (20, -30), (12, -14), (24, 2), (14, 20)], [(30, -48), (42, -34), (34, -20), (48, -6)], [(62, -26), (56, -12), (70, 2)], [(34, 10), (48, 16), (42, 32)], [(26, 26), (30, 40)], [(68, 14), (60, 22)]):
            plis.append(R.line_mask([(x + sx * a, y + b) for a, b in pts], 3.0))
    part(R, m, ORGANES["cerveau"], Mat(puff=16, line_w=1.8, tex=0.6, spec=0.08), decal=[(m_clip(m_union(*plis), m), "#D97C98", 1.0), (m_clip(R.line_mask([(x, y - 62), (x + 2, y - 20), (x - 1, y + 20), (x, y + 52)], 4.4), m), "#C96785", 1.0)])

def poumons(R):
    # la trachée et ses deux branches, puis les deux poumons ; celui de notre droite laisse sa place au cœur
    tr = trachee(R)
    anneaux = m_union(*[R.line_mask([(220, y), (229, y + 2), (238, y)], 1.8) for y in range(276, 350, 11)])
    part(R, tr, "#D7E6EE", Mat(puff=5, line_w=1.4, tex=0.4), decal=[(m_clip(anneaux, tr), "#9DBACB", 0.4)])
    for pts in ([(188, 334), (210, 362), (216, 420), (212, 470), (168, 482), (130, 494), (122, 446), (134, 386), (160, 344)],
                [(290, 334), (268, 362), (268, 396), (290, 414), (302, 448), (296, 476), (330, 486), (356, 494), (360, 446), (346, 386), (318, 344)]):
        m = R.mask(catmull(pts, n=10))
        cx = sum(q[0] for q in pts) / len(pts); s_ = -1 if cx < 240 else 1
        nerv = m_union(R.line_mask([(cx - s_ * 24, 392), (cx, 420), (cx + s_ * 12, 462)], 2.6), R.line_mask([(cx - s_ * 6, 412), (cx + s_ * 22, 418)], 2.2, smooth_it=False), R.line_mask([(cx, 424), (cx - s_ * 12, 456)], 2.2, smooth_it=False))
        part(R, m, ORGANES["poumon"], Mat(puff=18, line_w=1.8, tex=0.8), decal=[(m_clip(nerv, m), "#E08E92", 1.0)])

def coeur(R):
    for pts, c, w in (([(262, 402), (258, 382), (268, 368), (284, 372), (288, 390)], "#D94F63", 7.5), ([(276, 404), (280, 386), (298, 382)], "#7FA9D8", 6.5), ([(246, 406), (242, 384)], "#7FA9D8", 6)):
        part(R, membre(R, pts, [w, w]), c, Mat(puff=5, line_w=1.3, tex=0.3), shadow=False)
    m = R.mask(catmull([(238, 412), (262, 400), (290, 408), (304, 432), (296, 462), (276, 486), (258, 478), (240, 456), (231, 432)], n=10))
    part(R, m, ORGANES["coeur"], Mat(puff=16, line_w=1.8, tex=0.5, spec=0.25), decal=[(m_clip(R.line_mask([(262, 404), (266, 434), (276, 462)], 3.0), m), "#B23A50", 1.2), (R.mask(ellipse(250, 422, 7, 11, 20)), "#EE8794", 3.0)])

def oesophage(R):
    # il commence derrière la bouche : on le voit à partir du cou
    part(R, m_clip(membre(R, OESOPHAGE, [9, 8.5, 8.5, 9]), R.mask(rrect(200, 266, 120, 300, 3))), ORGANES["oesophage"], Mat(puff=6, line_w=1.5, tex=0.6))

def foie(R):
    m = R.mask(catmull([(122, 512), (150, 486), (204, 478), (262, 492), (280, 506), (252, 520), (206, 540), (160, 566), (126, 556)], n=10))
    part(R, m, ORGANES["foie"], Mat(puff=18, line_w=1.8, tex=0.8, spec=0.16), decal=[(m_clip(R.line_mask([(226, 484), (222, 508), (210, 534)], 2.6), m), "#83413A", 1.0)])
    # la vésicule, où attend la bile
    part(R, R.mask(ellipse(196, 548, 9, 13, 24)), "#8DB56B", Mat(puff=5, line_w=1.2, tex=0.4, spec=0.2), shadow=False)

def estomac(R):
    m = R.mask(catmull([(258, 494), (276, 492), (302, 484), (334, 498), (346, 532), (330, 570), (292, 588), (250, 584), (230, 574), (234, 560), (258, 562), (280, 552), (284, 530), (272, 512)], n=10))
    plis = m_union(R.line_mask([(312, 498), (328, 526), (314, 558)], 2.6), R.line_mask([(298, 506), (308, 530), (296, 556)], 2.4))
    part(R, m, ORGANES["estomac"], Mat(puff=17, line_w=1.8, tex=0.7, spec=0.10), decal=[(m_clip(plis, m), "#D8745F", 1.0)])

def grele(R):
    part(R, membre(R, GRELE, [8.6] * 4, n=14), ORGANES["grele"], Mat(puff=6, line_w=1.5, tex=0.6, spec=0.08))

def gros(R):
    c = catmull(GROS, closed=False, n=14)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    ms = [membre(R, GROS, [12.5, 12.5, 11, 9.5], n=14)]
    for t in np.arange(4, d[-1] - 14, 21):  # les bosses du gros intestin
        x, y = np.interp(t, d, c[:, 0]), np.interp(t, d, c[:, 1])
        ms.append(R.mask(circle(x, y, 15.2 - 3.2 * t / d[-1])))
    part(R, m_fuse(m_union(*ms), 0.8 * R.S), ORGANES["gros"], Mat(puff=9, line_w=1.7, tex=0.7, spec=0.08))

def rectum(R):
    part(R, membre(R, RECTUM, [11, 13.5, 11]), ORGANES["rectum"], Mat(puff=9, line_w=1.7, tex=0.7, spec=0.08))

DEDANS_PIECES = {"poumons": poumons, "oesophage": oesophage, "coeur": coeur, "gros-intestin": gros, "intestin-grele": grele, "estomac": estomac, "foie": foie, "rectum": rectum, "cerveau": cerveau}
ORDRE_DEDANS = ["cerveau", "poumons", "oesophage", "coeur", "gros-intestin", "intestin-grele", "rectum", "estomac", "foie"]

def organe(nom):
    """Un organe seul ; sa zone à toucher : ce qu'on en voit, une fois les organes de devant posés."""
    def dessin(R):
        DEDANS_PIECES[nom](R)
        if R.fond != 0.0:
            devant = [masque_organe(o) for o in ORDRE_DEDANS[ORDRE_DEDANS.index(nom) + 1:]]
            # la trachée est dessinée avec les poumons, mais ce n'est pas un poumon : sa zone est à part, sans nom
            tr = [m_grow(trachee(R), 2.5 * R.S)] if nom == "poumons" else []
            ORG[nom]["zones"] = {nom: trace(R, m_fuse(m_sub(masque_organe(nom), *devant, *tr), 1.5 * R.S), 1.0, mini=60), **({"trachee": trace(R, m_sub(tr[0], *devant))} if tr else {})}
    return dessin
_MASQUES = {}
def masque_organe(nom, S=2):
    """La forme pleine d'un organe (sans son ombre), relevée sur son rendu."""
    if nom not in _MASQUES:
        _, a = Atelier(*DEDANS, S=S).rgba(DEDANS_PIECES[nom])
        _MASQUES[nom] = m_fuse(Mask((a > 0.62).astype(np.float32), 0, 0), 1.0 * S)
    return _MASQUES[nom]
ORG = {n: Zones() for n in DEDANS_PIECES}

def trajet():
    """Le chemin de la pomme, organe par organe (points du cadre)."""
    r = lambda pts: [[round(float(x), 1), round(float(y), 1)] for x, y in pts]
    return {"bouche": [[240, 222], [246, 240]], "oesophage": r(catmull(OESOPHAGE, closed=False, n=4)), "estomac": [[264, 498], [300, 516], [318, 540], [300, 564], [262, 574], [236, 572]],
            "intestin-grele": r(catmull(GRELE, closed=False, n=4)), "gros-intestin": r([(184, 664), *catmull(GROS, closed=False, n=4)]), "rectum": r(RECTUM)}

# ---------------------------------------------------------------------------- le squelette (cadre 400 × 720)
OS, OS_F, OMBRE_OS = "#FFF4DA", "#CDB58A", "#7C6650"
def os_long(R, a, b, w, tetes=1.55):
    """Un os long : un fût mince et deux têtes rondes."""
    a, b = np.array(a, float), np.array(b, float)
    u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
    ms = [membre(R, [tuple(a), tuple((a + b) / 2), tuple(b)], [w * 1.05, w * 0.78, w * 1.05], n=8)]
    for q, s_ in ((a, 1), (b, -1)):
        for d in (-1, 1):
            ms.append(R.mask(circle(*(q + v * d * w * 0.62 + u * s_ * w * 0.2), w * tetes * 0.66)))
    m = m_fuse(m_union(*ms), 0.8 * R.S)
    part(R, m, OS, Mat(puff=w, line_w=1.4, tex=0.5, spec=0.08))
    return m

def squelette(R, z):
    sil = []
    for cote in (-1, 1):
        f = (lambda p: p) if cote < 0 else (lambda p: (400 - p[0], p[1]))
        e, c, p, h, g, ch = (f(q) for q in (EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE))
        a = math.degrees(math.atan2(p[1] - c[1], p[0] - c[0])) - 90
        sil += [membre(R, [e, c, p], [21, 18, 14]), main_simple(R, p, a, 1.36, cote=1 if cote < 0 else -1), membre(R, [h, g, ch], [30, 22, 15]), *pied_face(R, ch, cote)]
    P = repere(200, 122, 1.0)
    sil += [R.mask(catmull([P(200, 34), P(262, 60), P(280, 120), P(266, 172), P(232, 204), P(200, 211), P(168, 204), P(134, 172), P(120, 120), P(138, 60)], n=10)), R.mask(rrect(178, 196, 44, 60, 6)),
            R.mask(catmull([(176, 238), (224, 238), (262, 246), (274, 270), (264, 320), (262, 400), (268, 470), (200, 486), (132, 470), (138, 400), (136, 320), (126, 270), (138, 246)], n=10))]
    fond = m_fuse(m_union(*sil), 2.2 * R.S)
    R.cast(R.mask(ellipse(204, 694, 92, 11)), dx=5, dy=2, blur=5, op=0.22)
    part(R, fond, "#CFE3EC", Mat(puff=14, line_w=1.6, tex=0.5))
    # la colonne vertébrale : des vertèbres empilées
    vert = []
    for k, y in enumerate(range(212, 440, 15)):
        w = 9 + (y - 212) * 0.022
        v = R.mask(rrect(200 - w, y - 5.6, 2 * w, 11.2, 4))
        part(R, v, OS, Mat(puff=4, line_w=1.2, tex=0.4))
        vert.append(v)
    # le bassin
    bas = [R.mask(catmull([(200 + s * 8, 436), (200 + s * 34, 420), (200 + s * 62, 422), (200 + s * 66, 444), (200 + s * 48, 460), (200 + s * 34, 474), (200 + s * 14, 474), (200 + s * 6, 456)], n=8)) for s in (-1, 1)]
    for m in bas:
        part(R, m, OS, Mat(puff=7, line_w=1.4, tex=0.5))
    # les côtes : six paires qui font le tour, et le sternum devant
    cotes = []
    for k in range(6):
        y, l = 262 + k * 17, (40, 50, 55, 57, 55, 48)[k]
        for s in (-1, 1):
            pts = [(200 + s * 6, y - 4), (200 + s * l * 0.66, y - 9), (200 + s * l, y + 5), (200 + s * l * 0.74, y + 19), (200 + s * (9 if k < 5 else 26), y + 21 - k * 0.6)]
            m = membre(R, pts, [3.6, 4.2, 4.4, 4.0, 3.4], n=8)
            part(R, m, OS, Mat(puff=3.4, line_w=1.2, tex=0.4))
            cotes.append(m)
    st = R.mask(rrect(193, 262, 14, 92, 6))
    part(R, st, OS, Mat(puff=4, line_w=1.2, tex=0.4))
    for s in (-1, 1):  # les clavicules
        part(R, membre(R, [(200 + s * 8, 256), (200 + s * 34, 248), (200 + s * 58, 254)], [4, 3.6, 4.6]), OS, Mat(puff=3.4, line_w=1.2, tex=0.4))
    # bras et jambes
    os_ = {"os-bras": [], "os-main": [], "os-jambe": [], "os-pied": []}
    for cote in (-1, 1):
        f = (lambda p: p) if cote < 0 else (lambda p: (400 - p[0], p[1]))
        e, c, p, h, g, ch = (np.array(f(q), float) for q in (EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE))
        os_["os-bras"].append(os_long(R, e + (0, 2), c - (c - e) * 0.05, 7.2))
        n = np.array([-(p - c)[1], (p - c)[0]]) / np.linalg.norm(p - c) * 4.6
        for d in (-1, 1):
            os_["os-bras"].append(os_long(R, c + (p - c) * 0.08 + n * d, p - (p - c) * 0.02 + n * d * 0.9, 3.6, 1.4))
        a = math.degrees(math.atan2(p[1] - c[1], p[0] - c[0])) - 90
        A = Affine.T(*p) @ Affine.R(a) @ Affine.S(1.3 * (1 if cote < 0 else -1), 1.3)
        for bx, by, tx, ty in ((-8, 10, -20, 45), (-3, 11, -7.5, 53), (3, 11, 5.5, 52), (8, 10, 17.5, 43), (11, 6, 29, 20)):
            q = A.apply(np.array([(bx, by), (bx + (tx - bx) * 0.46, by + (ty - by) * 0.46), (bx + (tx - bx) * 0.54, by + (ty - by) * 0.54), (tx, ty)], float))
            for u, w in ((0, 3.3), (2, 2.9)):
                m = membre(R, [tuple(q[u]), tuple(q[u + 1])], [w, w], n=4)
                part(R, m, OS, Mat(puff=2.4, line_w=1.0, tex=0.3), shadow=False)
                os_["os-main"].append(m)
        rotule, perone, tarse = R.mask(circle(g[0], g[1] - 1, 7.5)), membre(R, [(g[0] + cote * 9, g[1] + 20), (ch[0] + cote * 7, ch[1] - 2)], [2.8, 2.8]), R.mask(ellipse(ch[0], ch[1] + 9, 11, 8))
        os_["os-jambe"].append(os_long(R, h + (0, 6), g - (0, 10), 8.6))
        part(R, rotule, OS, Mat(puff=5, line_w=1.3, tex=0.4))
        os_["os-jambe"].append(os_long(R, g + (cote * -2, 13), ch + (cote * -2, -4), 6.6))
        part(R, perone, OS, Mat(puff=2.4, line_w=1.0, tex=0.3))
        part(R, tarse, OS, Mat(puff=5, line_w=1.2, tex=0.4))
        os_["os-jambe"] += [rotule, perone]; os_["os-pied"].append(tarse)
        for k, dx in enumerate((-15, -6.6, 1.4, 9, 16)):
            bx = ch[0] + cote * 6 - cote * dx
            m = membre(R, [(ch[0] - cote * dx * 0.45, ch[1] + 18), (bx, ch[1] + 38), (bx, ch[1] + 47)], [2.6, 2.8, 2.6], n=5)
            part(R, m, OS, Mat(puff=2.2, line_w=1.0, tex=0.3), shadow=False)
            os_["os-pied"].append(m)
    # le crâne, qui sourit
    cr = R.mask(catmull([(200, 44), (246, 58), (266, 104), (256, 142), (236, 156), (232, 188), (200, 198), (168, 188), (164, 156), (144, 142), (134, 104), (154, 58)], n=10))
    part(R, cr, OS, Mat(puff=20, line_w=1.8, tex=0.5, spec=0.10))
    for s in (-1, 1):
        part(R, R.mask(ellipse(200 + s * 27, 118, 16, 18)), OMBRE_OS, Mat(puff=4, line_w=1.2, tex=0.4), shadow=False)
        flat(R, R.mask(circle(200 + s * 27 - 4, 112, 4)), "#FFF4DA")
    flat(R, R.mask(catmull([(200, 134), (207, 147), (200, 144), (193, 147)], n=6)), OMBRE_OS)
    flat(R, R.line_mask([(172, 164), (186, 172), (200, 174), (214, 172), (228, 164)], 3.0), OMBRE_OS)
    flat(R, m_union(*[R.line_mask([(x, y - 5), (x, y + 5)], 2.0, smooth_it=False) for x, y in ((181, 169.5), (191, 173), (200, 174), (209, 173), (219, 169.5))]), OMBRE_OS)
    z.noter(R, "crane", cr)
    cage = m_fuse(m_union(st, *cotes), 5 * R.S)
    dos_ = m_sub(m_union(*vert), cage, cr)  # au cou et sous les côtes : devant, elles la cachent
    z.noter(R, "colonne", dos_)
    z.noter(R, "cote", cage)
    # seulement nommés, jamais demandés : le bassin et les os des membres (un peu plus larges que leur dessin, sans se
    # recouvrir ; les os de la main et du pied, d'un seul tenant)
    bassin = m_sub(m_fuse(m_union(*bas), 9 * R.S), m_grow(dos_, 1.5 * R.S), cage)
    pris = [cage, bassin, cr, m_grow(dos_, 1.5 * R.S)]
    z.noter(R, "bassin", bassin)
    for nom in ("os-bras", "os-jambe", "os-main", "os-pied"):
        m = m_fuse(m_grow(m_union(*os_[nom]), 5 * R.S), 2 * R.S)
        z.noter(R, nom, m_sub(m, *pris))
        pris.append(m)

# ---------------------------------------------------------------------------- les bulles qui parlent (220 × 190)
# « Dis tout haut ce que c'est, puis cherche la bulle qui le dit » : trois bulles, trois couleurs, trois points.
BULLE = (220, 190)
BULLES = {"rose": "#F58FB5", "jaune": "#FFCB4F", "bleue": "#7CC0F2"}

def bulle(couleur):
    def dessin(R):
        corps_ = R.mask(catmull([(110, 14), (176, 24), (206, 62), (200, 108), (168, 138), (112, 146), (92, 145), (58, 176, "c"), (62, 138), (24, 112), (14, 66), (44, 26)], n=10))
        part(R, corps_, BULLES[couleur], Mat(puff=22, profile="pillow", line_w=2.0, tex=0.5, spec=0.22))
        for x in (68, 110, 152):
            part(R, R.mask(circle(x, 82, 12)), "#FFFDF6", Mat(puff=6, line_w=1.3, tex=0.2, spec=0.2), shadow=False)
    return dessin

Z = {k: Zones() for k in ("face", "dos", "visage", "bouche", "oeil", "main", "maindos", "pied", "dedans", "squelette")}
Z["dedans"]["trajet"] = trajet()
ELEMENTS = {
    "corps/enfant-face": dict(cadre=ENFANT, dessin=lambda R: enfant(R, Z["face"]), infos=Z["face"]),
    "corps/enfant-dos": dict(cadre=ENFANT, dessin=lambda R: enfant(R, Z["dos"], dos=True), infos=Z["dos"]),
    "corps/visage": dict(cadre=VISAGE, dessin=lambda R: visage(R, Z["visage"]), infos=Z["visage"], fondu=("bas", 44)),
    "corps/bouche": dict(cadre=LOUPE, dessin=lambda R: bouche(R, Z["bouche"]), infos=Z["bouche"]),
    "corps/oeil": dict(cadre=LOUPE, dessin=lambda R: oeil(R, Z["oeil"]), infos=Z["oeil"]),
    "corps/main": dict(cadre=MAIN, dessin=lambda R: main(R, Z["main"]), infos=Z["main"], fondu=("bas", 40)),
    "corps/main-dos": dict(cadre=MAIN, dessin=lambda R: main(R, Z["maindos"], dos=True), infos=Z["maindos"], fondu=("bas", 40)),
    "corps/pied": dict(cadre=PIED, dessin=lambda R: pied(R, Z["pied"]), infos=Z["pied"], fondu=("haut", 44)),
    "corps/dedans": dict(cadre=DEDANS, dessin=lambda R: dedans(R, Z["dedans"]), fondu=("bas", 60), infos=Z["dedans"]),
    **{f"corps/dedans-{n}": dict(cadre=DEDANS, dessin=organe(n), infos=ORG[n]) for n in DEDANS_PIECES},
    **{f"corps/bulle-{c}": dict(cadre=BULLE, dessin=bulle(c)) for c in BULLES},
    "corps/squelette": dict(cadre=ENFANT, dessin=lambda R: squelette(R, Z["squelette"]), infos=Z["squelette"]),
    **{n: dict(cadre=PANTIN, dessin=d, **({"infos": {"pivots": pivots(), "zones": bois_du_pantin()}} if n.endswith("tronc") else {})) for n, d in PIECES.items()},
}
