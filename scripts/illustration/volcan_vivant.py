"""Le volcan d'Octave, refait pour les retours de l'essai (lot D) : une coupe vivante que l'enfant manipule.

La scène est large (280 × 160 dans le repère de l'appli, rendue trois fois plus grande) : à gauche, le plateau où
Octave, en combinaison argentée, observe ; au milieu, le volcan coupé en deux (la poche de magma, la cheminée vide, le
cratère, des couches de vieilles laves) ; à droite, la plage et la mer, où la lave fabrique une nouvelle terre.
Le fond est opaque ; tout ce qui bouge est un calque du même cadre, posé par l'appli :
- la lave du cratère, les deux coulées chaudes et les mêmes refroidies (pierre noire), la nouvelle terre dans la mer,
  les plantes qui repoussent, le nuage de cendres, la fontaine de lave ;
- de petits sujets animés : une bombe de lave, une bouffée de fumée, une bouffée de vapeur ;
- Octave dans ses poses (il regarde, montre le volcan, s'émerveille, s'étonne, réfléchit) ;
- Octave qui s'habille, pour la question du métier de volcanologue : sans combinaison, en combinaison, avec le casque,
  avec le masque à gaz (l'appli passe de l'un à l'autre en fondu, avec un petit saut et des étincelles).
Les zones touchables de l'appli (src/activities/volcan_scene.ts : VV_ZONES) tombent sur les parties dessinées :
tests/retours-essai-d.test.ts."""
import math
import numpy as np
import cv2
from moteur import *
from personnages import part, flat, INK
import hotes as H
import decors as D
from jeux_decouvertes import glacis

K = 3
SCENE = (280 * K, 160 * K)
LAVA, LAVA_D, LAVA_L, LAVA_C = "#FF7F50", "#E8504A", "#FFC145", "#FFE07A"
BASALTE, BASALTE_D, BASALTE_L = "#4A4E5C", "#353845", "#6E7484"
SOL_Y = 104          # le dessus du sol (plateau, pied du volcan)
MER_X = 232          # la plage descend dans la mer à partir d'ici
MER_Y = 103          # la surface de la mer

# Géométrie partagée avec l'appli (src/activities/volcan_scene.ts : VV_CHEMINEE, VV_POCHE, VV_COULEE_D/G), en unités de
# l'appli.
CX = 150                                   # le milieu du volcan, de la cheminée, du cratère
CONE = [(72, 104), (134, 40), (142, 36.5), (150, 35), (158, 36.5), (166, 40), (228, 104)]
CHEMINEE = (CX, 42, 128, 13)               # x, haut, bas, largeur
POCHE = (CX, 138, 42, 14)                  # ellipse : centre, rayons
CRATERE = [(134.6, 40), (142, 36.8), (150, 36), (158, 36.8), (165.4, 40), (158, 43.2), (150, 44.2), (142, 43.2)]
COULEE_D = [(163, 41), (172, 48), (182, 58), (192, 69), (202, 80), (212, 91), (222, 100), (230, 103.4), (236, 104.4)]
COULEE_G = [(137, 41), (130, 48), (121, 58), (112, 69), (104, 79), (98, 87)]
TERRE = (246, 104.5, 15, 3.6)              # la nouvelle terre, au bout de la coulée, dans la mer (ellipse)
OCTAVE = (38, SOL_Y, 0.66)                 # Octave : milieu des pieds (unités de l'appli), échelle de rendu
PLANTES = [(188, 62.0, 1.5), (206, 83.0, 1.35), (222, 99.0, 1.25), (115, 63.5, 1.3)]


def _k(pts):
    return np.array([(x * K, y * K) for x, y in pts], float)


def _bande(y0, y1, x0, x1, amp=1.6, seed=0):
    r = np.random.default_rng(seed)
    xs = np.linspace(x0, x1, 18)
    haut = [(x, y0 + amp * math.sin(x * 0.11 + seed) + r.normal(0, 0.4)) for x in xs]
    bas = [(x, y1 + amp * math.sin(x * 0.09 + seed + 2)) for x in xs[::-1]]
    return _k(haut + bas)


def _nuage(R, x, y, s, seed=1, c="#FFFFFF", op=1.0):
    r = np.random.default_rng(seed)
    blobs = [(0, 0, 8), (9, -3, 9.5), (19, 0, 7.5), (25, 3, 5), (-7, 3, 5), (12, 4, 7)]
    m = m_union(*[R.mask(_k([(x + bx * s + math.cos(t) * br * s * (0.95 + 0.1 * r.random()), y + by * s + math.sin(t) * br * s)
                             for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)])) for bx, by, br in blobs])
    m = m_sub(m_fuse(m, 2.0 * R.S), R.mask(_k([(x - 20 * s, y + 6 * s), (x + 40 * s, y + 6 * s), (x + 40 * s, y + 20 * s), (x - 20 * s, y + 20 * s)])))
    R.paint(m, c, Mat(puff=10, line=False, tex=0.4))


# ---------------------------------------------------------------------------- le fond
def fond(R):
    # le ciel : bleu en haut, doré près de l'horizon
    R.vgradient([(0, "#A9DDF0"), (0.38, "#D2EEF4"), (0.62, "#F4EDDA"), (1, "#F4EDDA")])
    yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / R.S
    halo = np.exp(-(np.sqrt((xx - 40 * K) ** 2 + (yy - 14 * K) ** 2) / (120 * K)) ** 2)[..., None]
    R.img = R.img + halo * L("#FFF1D6") * 0.30
    _nuage(R, 22, 22, 1.0, seed=3, op=0.9)
    _nuage(R, 236, 30, 0.8, seed=5)
    # au loin, une île et la ligne de la mer, à droite
    loin = R.mask(_k([(200, 96), (214, 90), (224, 88), (238, 90), (252, 94), (262, 96)]))
    mer_loin = R.mask(_k([(176, 95), (280, 95), (280, 105), (176, 105)]))
    R.paint(mer_loin, "#8CCFE6", Mat(puff=2, line=False, tex=0.3))
    R.paint(loin, "#8FB9AE", Mat(puff=3, line=False, tex=0.3), haze=0.35)
    # la terre, coupée : des couches de couleurs et des cailloux, sur toute la largeur
    bloc = R.mask(_k([(0, SOL_Y), (280, SOL_Y), (280, 160), (0, 160)]))
    part(R, bloc, "#C49A6C", Mat(puff=6, profile="pillow", line=False, tex=1.0), shadow=False)
    for (y0, y1, c, sd) in ((104, 109, "#7A5236", 1), (109, 121, "#C9A374", 2), (121, 134, "#B5865A", 3), (134, 146, "#A27453", 4), (146, 162, "#8E6446", 5)):
        part(R, m_clip(R.mask(_bande(y0, y1, -4, 284, seed=sd)), bloc), c, Mat(puff=2, profile="pillow", line=False, tex=1.0), shadow=False)
    r = np.random.default_rng(8)
    for x, y in zip(r.uniform(6, 274, 26), r.uniform(112, 156, 26)):
        if abs(x - CX) < 54 and y > 118:
            continue   # pas de cailloux sur la poche de magma
        part(R, R.mask(_k(ellipse(x, y, r.uniform(2.5, 5) / 2, r.uniform(1.5, 3) / 2))), "#8F8577", Mat(puff=3, line_w=1.0, tex=0.6), shadow=False)
    # la mer, à droite : elle recouvre le bas de la plage
    # la plage descend sous la mer : une bande de sable sur le fond, la mer par-dessus
    fond_mer = [(216, 104.2), (232, 104.4), (246, 109.0), (262, 116.0), (280, 121.0)]
    plage = R.mask(_k(fond_mer + [(x, y + 3.0) for x, y in fond_mer[::-1]]))
    part(R, plage, "#E8CF9C", Mat(puff=2, profile="pillow", line_w=1.0, tex=1.0), shadow=False)
    eau = R.mask(_k([(MER_X - 3, MER_Y), (280, MER_Y), (280, 121.0), (262, 116.0), (246, 109.0), (236, 105.2)]))
    def alb_eau(x, y, base):
        t = np.clip((y / K - MER_Y) / 18, 0, 1)[..., None]
        return mix(L("#7CC8E8"), L("#3F95C4"), t)
    part(R, eau, "#5BB8E6", Mat(puff=4, profile="pillow", line_w=1.2, tex=0.4, spec=0.15), albedo=alb_eau, shadow=False)
    for k_ in range(3):
        y = MER_Y + 3 + k_ * 4
        flat(R, R.line_mask(_k([(244 + 6 * k_, y), (252 + 6 * k_, y - 1), (260 + 6 * k_, y)]), 1.6), "#D8F1FA")
    # l'herbe du plateau d'Octave, à gauche, et des fleurs
    herbe = R.mask(_k([(0, SOL_Y + 0.6), (78, SOL_Y + 0.6), (76, SOL_Y - 2.4), (60, SOL_Y - 3.2), (30, SOL_Y - 3.6), (0, SOL_Y - 3.0)]))
    part(R, herbe, "#7CC062", Mat(puff=3, profile="pillow", line_w=1.2, tex=1.0), shadow=False)
    for x in np.linspace(4, 72, 14):
        flat(R, R.line_mask(_k([(x, SOL_Y - 2), (x + 0.6, SOL_Y - 4.6)]), 1.6, smooth_it=False), "#4E9A3E")
    for fx, c in ((8, "#FF7F50"), (64, "#F6A3C0"), (70, "#FFC145")):
        D.flower(R, fx * K, (SOL_Y - 3.6) * K, 4.2, c)
    # la chaleur de la poche de magma, qui rougit la roche autour
    px, py, prx, pry = POCHE
    glacis(R, R.mask(_k(ellipse(px, py, prx + 12, pry + 8))), "#FF7F50", 0.45, flou=10)
    # le volcan, coupé : des couches de vieilles laves, en chevrons (chaque éruption en ajoute une)
    cone = R.mask(_k(CONE))
    part(R, cone, "#A77B56", Mat(puff=8, profile="pillow", line_w=1.7, tex=1.0))
    for k_, c in ((1, "#BF9468"), (2, "#9A6E4D"), (3, "#B58A5F"), (4, "#93684A")):
        ch = m_clip(R.mask(_k([(72 + 17 * k_, 104), (CX, 44 + 13 * k_), (228 - 17 * k_, 104)])), cone)
        part(R, ch, c, Mat(puff=3, profile="pillow", line_w=0.8, tex=1.0), shadow=False)
    croute = m_clip(m_sub(cone, m_grow(cone, -9 * R.S)), R.mask(_k([(0, 0), (280, 0), (280, 101), (0, 101)])))
    part(R, croute, "#7E5A3E", Mat(puff=2, profile="pillow", line=False, tex=1.0), shadow=False)
    for x, y, rx in ((110, 90, 2.6), (125, 76, 2.0), (182, 92, 2.4), (172, 72, 1.8), (98, 98, 1.8), (200, 98, 2.0)):
        part(R, R.mask(_k(ellipse(x, y, rx, rx * 0.7))), "#6F6458", Mat(puff=2, line_w=0.8, tex=0.6), shadow=False)
    glacis(R, m_clip(R.mask(_k(ellipse(CX, 120, 40, 22))), cone), "#FF7F50", 0.22, flou=8)
    # de petits arbres sur les pentes (loin des coulées)
    for x, y, s in ((94, 82, 1.0), (86, 92, 0.85), (214, 88, 0.9)):
        tronc = R.mask(_k([(x - 0.8, y), (x + 0.8, y), (x + 0.8, y - 3), (x - 0.8, y - 3)]))
        part(R, tronc, "#8D6E4C", Mat(puff=1, line_w=0.9), shadow=False)
        part(R, R.mask(_k(ellipse(x, y - 6 * s, 4.2 * s, 5 * s))), "#4FA35A", Mat(puff=4, line_w=1.1, tex=0.8, spec=0.05), shadow=False)
    # la cheminée, vide : un tuyau sombre au milieu (le magma y monte, tracé par l'appli)
    cx, haut, bas, larg = CHEMINEE
    x0, x1 = cx - larg / 2, cx + larg / 2
    def alb_tuyau(x, y, base):
        t = np.abs((x / K - cx) / (larg / 2))[..., None]
        return mix(L("#6B4630"), L("#3E2A1E"), np.clip(t, 0, 1) ** 1.5)
    part(R, R.mask(_k([(x0, haut), (x1, haut), (x1, bas), (x0, bas)])), "#5A3A26", Mat(puff=3, profile="pillow", line_w=1.3, tex=0.6), albedo=alb_tuyau, shadow=False)
    # le cratère, vide : un creux sombre en haut
    part(R, R.mask(_k(CRATERE)), "#5A3A26", Mat(puff=3, profile="pillow", line_w=1.3, tex=0.6), shadow=False)
    # la poche de magma, qui brille
    poche = R.mask(_k(ellipse(px, py, prx, pry)))
    def alb_poche(x, y, base):
        d = np.sqrt(((x / K - (px - 2)) / 40) ** 2 + ((y / K - (py - 2)) / 12) ** 2)[..., None]
        return mix(mix(L(LAVA_C), L(LAVA), np.clip(d / 0.55, 0, 1)), L("#C9372F"), np.clip((d - 0.55) / 0.45, 0, 1))
    bulles = m_union(*[R.mask(_k([(x + math.cos(t) * rr, y + math.sin(t) * rr) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)]))
                       for x, y, rr in ((132, 140, 1.6), (168, 134, 1.3), (158, 143, 1.1), (140, 133, 1.0))])
    part(R, poche, LAVA_D, Mat(puff=8, line_w=1.6, spec=0.3, shin=24), albedo=alb_poche, decal=[(bulles, "#FFE9A8", 0.6)], shadow=False)


# ---------------------------------------------------------------------------- les calques de la lave
def cratere_lave(R):
    glacis(R, R.mask(_k(ellipse(CX, 37, 15, 7))), LAVA_L, 0.45, flou=4)
    lave = R.mask(_k([(x, y + (0.2 if y > 40 else 0.3)) for x, y in CRATERE]))
    def alb(x, y, base):
        d = np.sqrt(((x / K - CX) / 15) ** 2 + ((y / K - 40) / 4) ** 2)[..., None]
        return mix(L(LAVA_C), L(LAVA_D), np.clip(d, 0, 1))
    part(R, lave, LAVA, Mat(puff=4, line_w=1.2, spec=0.3), albedo=alb, shadow=False)


def _ruban(R, pts, w0, w1):
    c = catmull(_k(pts), closed=False, n=8)
    larg = np.linspace(w0, w1, len(c)) * K / 2
    return R.mask(ribbon(c, larg)), c, larg


def coulee(R, pts, chaude=True, mare=None):
    """Une coulée de lave le long de la pente : chaude (orange, cœur jaune) ou refroidie (pierre noire, fissurée)."""
    croute, c, larg = _ruban(R, pts, 6.5, 11.5)
    if mare:
        croute = m_union(croute, R.mask(_k(ellipse(*mare))))
    if chaude:
        glacis(R, m_grow(croute, 2.5 * R.S), LAVA_L, 0.30, flou=5)   # la lave chauffe l'air autour : une lueur
        part(R, croute, "#C9372F", Mat(puff=5, line_w=1.4, tex=0.6), shadow=False)
        coeur = R.mask(ribbon(c, larg * 0.55))
        y0 = pts[0][1]
        def alb(x, y, base):
            return mix(L(LAVA_C), L(LAVA), np.clip((y / K - y0) / 70, 0, 1)[..., None])
        part(R, coeur, LAVA, Mat(puff=3, line=False, spec=0.25), albedo=alb, shadow=False)
        if mare:
            mx, my, mrx, mry = mare
            flat(R, R.mask(_k(ellipse(mx - 2, my - 0.4, mrx * 0.45, mry * 0.35))), LAVA_C)
    else:
        part(R, croute, BASALTE, Mat(puff=5, line_w=1.4, tex=1.0, spec=0.12, shin=20), shadow=False)
        r = np.random.default_rng(11)
        fentes = []
        for i in range(4, len(c) - 3, 5):
            p, q = c[i], c[i + 2]
            d = q - p
            nn = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-9)
            a = (p + nn * larg[i] * 0.5 * r.uniform(-0.6, 0.6)) / K   # en unités de l'appli
            b = a + d / K * 0.8 + nn * 1.2
            fentes.append(R.line_mask(_k([tuple(a), tuple(b)]), 1.0, smooth_it=False))
        flat(R, m_clip(m_union(*fentes), croute), BASALTE_D)
        reflets = R.mask(ribbon(c, larg * 0.18))
        flat(R, m_clip(m_shift(reflets, -larg.mean() * 0.25, -larg.mean() * 0.35), croute), BASALTE_L)


def coulee_d_chaude(R):
    coulee(R, COULEE_D, True, mare=(238, 104.4, 6.5, 1.9))


def coulee_d_pierre(R):
    coulee(R, COULEE_D, False, mare=(238, 104.4, 6.5, 1.9))


def coulee_g_chaude(R):
    coulee(R, COULEE_G, True, mare=(97, 88.5, 4.5, 2.0))


def coulee_g_pierre(R):
    coulee(R, COULEE_G, False, mare=(97, 88.5, 4.5, 2.0))


def terre_neuve(R):
    """La nouvelle terre : la lave refroidie dans la mer allonge la plage. Le dessus sort de l'eau, le reste se voit à
    travers la mer (un voile bleu), jusqu'au fond."""
    # lot D, relecture : plus haute et plus longue, pour qu'on la voie sortir de l'eau au bout de la coulée
    dessus = [(226, 103.4), (232, 100.6), (240, 98.6), (250, 97.6), (260, 98.2), (268, 100.2), (274, 103.2)]
    dessous = [(273, 109.8), (262, 114.4), (249, 112.2), (238, 108.0), (230, 105.4)]
    m = R.mask(_k(dessus + dessous))
    part(R, m, BASALTE, Mat(puff=5, line_w=1.4, tex=1.0, spec=0.14), shadow=False,
         decal=[(R.mask(_k(ellipse(250, 99.0, 14, 1.3))), BASALTE_L, 1.0)])
    glacis(R, m_clip(m, R.mask(_k([(200, MER_Y + 0.6), (280, MER_Y + 0.6), (280, 130), (200, 130)]))), "#5BB8E6", 0.42)
    for k_ in range(2):
        flat(R, R.line_mask(_k([(264 + 3 * k_, 104.0 + 1.6 * k_), (270 + 3 * k_, 103.6 + 1.6 * k_), (276 + 2 * k_, 104.2 + 1.6 * k_)]), 1.4), "#E6F6FB")


def plantes(R):
    """Les plantes qui repoussent sur la lave refroidie : des touffes, une fougère, des fleurs."""
    for x, y, s in PLANTES:
        for a, ln in ((-40, 5.2), (-12, 6.4), (16, 5.8), (42, 4.6)):
            t = math.radians(a - 90)
            pied = (x, y)
            bout = (x + math.cos(t) * ln * s, y + math.sin(t) * ln * s)
            milieu = (pied[0] * 0.4 + bout[0] * 0.6 + 0.4, pied[1] * 0.4 + bout[1] * 0.6)
            ligne = stroke_pts(_k([pied, milieu, bout]), n=6)
            m = R.mask(ribbon(ligne, np.linspace(1.3, 0.35, len(ligne)) * K))
            part(R, m, "#5FAE4C", Mat(puff=2, line_w=0.9, tex=0.6), shadow=False)
        D.flower(R, (x + 2.6 * s) * K, (y - 5.2 * s) * K, 1.6 * s * K, "#FFC145" if x > 200 else "#F6A3C0")


def nuage_cendres(R):
    bouffees = [(120, 22, 9), (130, 14, 10.5), (143, 11, 10), (156, 11.5, 10), (168, 16, 9), (174, 23, 7), (114, 26, 6.5), (150, 22, 12),
                (136, 24, 10), (162, 25, 9)]
    m = m_union(*[R.mask(_k(ellipse(x, y, rr, rr * 0.92))) for x, y, rr in bouffees] + [R.mask(_k([(145, 28), (155, 28), (154, 39), (146, 39)]))])
    m = m_fuse(m, 3.0 * R.S)
    def alb(x, y, base):
        t = np.clip((y / K - 2) / 34, 0, 1)[..., None]
        return mix(L("#C9CED8"), L("#7D8597"), t)
    lumieres = m_union(*[R.mask(_k(ellipse(x - rr * 0.3, y - rr * 0.35, rr * 0.45, rr * 0.3))) for x, y, rr in bouffees[:6]])
    part(R, m, "#9AA3B5", Mat(puff=12, line_w=1.6, tex=0.6), albedo=alb, decal=[(m_clip(lumieres, m), "#E6E9EF", 5.0)])


def fontaine(R):
    """La fontaine de lave de l'éruption : elle jaillit du cratère et s'ouvre en gerbes arrondies."""
    gerbes = [(137, 23, 5), (143, 16, 6), (150, 12.5, 7), (157, 16, 6), (163, 23, 5)]
    jet = m_union(R.mask(_k([(143, 40.5), (136, 26), (139, 18), (150, 14), (161, 18), (164, 26), (157, 40.5)])),
                  *[R.mask(_k(ellipse(x, y, rr, rr))) for x, y, rr in gerbes])
    jet = m_fuse(jet, 2.0 * R.S)
    def alb(x, y, base):
        d = np.abs((x / K - CX) / 12)[..., None]
        return mix(L(LAVA_C), L(LAVA), np.clip(d * 1.2, 0, 1))
    part(R, jet, LAVA, Mat(puff=7, line_w=1.5, spec=0.25), albedo=alb, shadow=False)


# ---------------------------------------------------------------------------- petits sujets (cadres à eux)
def bombe(R):
    """Une bombe de lave : un caillou rouge et brillant, avec sa traînée."""
    part(R, R.mask(_k([(4.2, 10.8), (6.2, 6.2), (10.6, 4.6), (14.4, 6.8), (14.8, 11.2), (11.2, 14.6), (6.6, 14.2)])), "#C9372F",
         Mat(puff=4, line_w=1.2, spec=0.3), shadow=False, decal=[(R.mask(_k(ellipse(9.4, 8.6, 2.6, 2.0))), LAVA_L, 0.8)])


def bouffee(R, c="#B8BFCB", seed=2):
    r = np.random.default_rng(seed)
    m = m_union(*[R.mask(_k(ellipse(10 + dx, 10 + dy, rr, rr * 0.92))) for dx, dy, rr in ((0, 1, 6), (-4.5, 2.5, 4), (4.5, 2.2, 4.2), (-1.5, -3, 4.2), (2.5, -2.6, 3.6))])
    m = m_fuse(m, 1.2 * R.S)
    part(R, m, c, Mat(puff=6, line_w=1.2, tex=0.5), shadow=False,
         decal=[(R.mask(_k(ellipse(8, 7, 3.2, 2))), tweak(L(c), dl=0.06, sat=0.9), 1.2)])


# ---------------------------------------------------------------------------- Octave sur son plateau
def _octave(R, **kw):
    x, y, s = OCTAVE
    sx, sy = x * K, y * K
    if kw.pop("ombre", True):
        D.ground_shadow(R, sx, sy - 2, 70 * s, 11 * s, 0.26, dx=5, blur=5)
    # le milieu de la tête est à 140 (repère local) au-dessus du sol de ses pieds
    H.octave(R, sx, sy - 140 * s, s, **kw)


POSES = {
    "regarde": dict(combi=True),
    "montre": dict(combi=True, pose="montre"),
    "waouh": dict(combi=True, expr="rieur", pose="joie"),
    "oh": dict(combi=True, expr="surpris", pose="surprise"),
    "pense": dict(combi=True, expr="pensif"),
}

# Octave s'habille (question du métier) : sans combinaison, en combinaison sans casque, avec le casque, avec le masque.
HABILLE = {
    "nu": dict(),
    "combi": dict(combi=True, casque=False),
    "casque": dict(combi=True),
    "masque": dict(combi=True, masque=True),
}

ELEMENTS = {
    "volcan-vivant/fond": dict(cadre=SCENE, dessin=fond, opaque=True, infos={"echelle": K}),
    "volcan-vivant/cratere-lave": dict(cadre=SCENE, dessin=cratere_lave),
    "volcan-vivant/coulee-d": dict(cadre=SCENE, dessin=coulee_d_chaude),
    "volcan-vivant/coulee-d-pierre": dict(cadre=SCENE, dessin=coulee_d_pierre),
    "volcan-vivant/coulee-g": dict(cadre=SCENE, dessin=coulee_g_chaude),
    "volcan-vivant/coulee-g-pierre": dict(cadre=SCENE, dessin=coulee_g_pierre),
    "volcan-vivant/terre-neuve": dict(cadre=SCENE, dessin=terre_neuve),
    "volcan-vivant/plantes": dict(cadre=SCENE, dessin=plantes),
    "volcan-vivant/nuage": dict(cadre=SCENE, dessin=nuage_cendres),
    "volcan-vivant/fontaine": dict(cadre=SCENE, dessin=fontaine, points={"base": (CX * K, 41 * K)}),
    "volcan-vivant/bombe": dict(cadre=(19 * K, 19 * K), dessin=bombe),
    "volcan-vivant/fumee": dict(cadre=(20 * K, 20 * K), dessin=bouffee),
    "volcan-vivant/vapeur": dict(cadre=(20 * K, 20 * K), dessin=lambda R: bouffee(R, "#F4F7FA", seed=4)),
    **{f"volcan-vivant/octave-{p}": dict(cadre=SCENE, dessin=(lambda R, kw=kw: _octave(R, **kw)),
                                         points={"pieds": (OCTAVE[0] * K, OCTAVE[1] * K)}) for p, kw in POSES.items()},
    **{f"volcan-vivant/habille-{p}": dict(cadre=SCENE, dessin=(lambda R, kw=kw: _octave(R, **kw)),
                                          points={"pieds": (OCTAVE[0] * K, OCTAVE[1] * K)}) for p, kw in HABILLE.items()},
}
