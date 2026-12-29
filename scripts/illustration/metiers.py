"""« Les métiers d'Octave » (livraison 6, lot 7) : trente-trois métiers, chacun en femme et en homme. Une même silhouette, des tenues
vraies, des visages, des peaux, des cheveux et des âges différents. Aucun ne porte l'outil de son métier : l'appli le demande à l'enfant.
Puis les chapeaux seuls (Octave les essaie : la même échelle que sur les personnages). Les outils, les lieux et les étapes sont des dessins
au trait repeints (src/activities/metiers_art.ts, module « pictos »)."""
import math
import cv2
import numpy as np
from moteur import *
from personnages import part, flat, leaf
from corps import membre, doux, repere, boucles
import hotes

CADRE = (300, 440)
CX, TY, K = 150, 152, 0.88   # le milieu du corps ; la hauteur du milieu de la tête et son échelle (le repère de « Mon corps »)
BLANC, NOIR, MARINE, GRIS, ARGENT, OR, BOIS = "#FBFAF5", "#3A3F55", "#35456F", "#8D95A8", "#CDD4DE", "#F2BE45", "#B9793F"
# peau, son ombre, son éclat, la joue
PEAUX = {"claire": ("#F5CDAA", "#DDA57A", "#FCE3CC", "#F29C88"), "doree": ("#E6B088", "#C98A62", "#F2C7A5", "#EE9079"), "mate": ("#CC9467", "#A97048", "#DEAC84", "#DE7F64"),
         "brune": ("#9F6846", "#7C4B2C", "#B8835D", "#C5654E"), "foncee": ("#74492F", "#54321F", "#90634A", "#A9543F")}
CHEVEUX = {"noir": ("#352B31", "#5D4D56"), "brun": ("#4B3129", "#74503F"), "chatain": ("#7F5130", "#A8764D"), "blond": ("#E2AF4C", "#F5D27E"), "roux": ("#C5602E", "#E68C52"), "gris": ("#A6AAB6", "#CFD3DC"), "blanc": ("#DFE1E7", "#FAFBFC")}
SOURCILS = {"noir": "#352B31", "brun": "#4B3129", "chatain": "#6B4227", "blond": "#B98530", "roux": "#A44C20", "gris": "#7E8390", "blanc": "#A6AAB6"}

def Q(R, pts, c, puff=9, lw=1.7, spec=0.12, tex=0.7, shadow=True, **kw):
    m = R.mask(pts); part(R, m, c, Mat(puff=puff, line_w=lw, spec=spec, shin=24, tex=tex), shadow=shadow, **kw); return m
def QM(R, m, c, puff=9, lw=1.7, spec=0.12, tex=0.7, shadow=True, **kw): part(R, m, c, Mat(puff=puff, line_w=lw, spec=spec, shin=24, tex=tex), shadow=shadow, **kw); return m
def trait(R, pts, w, c, lisse=True): flat(R, R.line_mask(pts, w, smooth_it=lisse), c)
def deux(f):
    """f(côté, miroir) à gauche puis à droite : miroir ramène un point de la gauche de l'autre côté."""
    for cote in (-1, 1): f(cote, (lambda x, y: (x, y)) if cote < 0 else (lambda x, y: (2 * CX - x, y)))

# ---------------------------------------------------------------------------- les cheveux (repère de la tête : milieu 200, 122)
def derriere(R, P, k, style, c):
    """Ce qui passe derrière la tête : les longs cheveux, le chignon, la queue de cheval, les tresses."""
    mat = Mat(puff=13 * k, line_w=1.6, tex=0.9)
    if style == "long": part(R, R.mask(catmull([P(200, 18), P(272, 40), P(300, 110), P(308, 190), P(312, 252), P(284, 276), P(200, 250), P(116, 276), P(88, 252), P(92, 190), P(100, 110), P(128, 40)], n=10)), c[0], mat)
    elif style == "carre": part(R, R.mask(catmull([P(200, 18), P(270, 36), P(300, 100), P(302, 168), P(286, 206), P(240, 206), P(200, 200), P(160, 206), P(114, 206), P(98, 168), P(100, 100), P(130, 36)], n=10)), c[0], mat)
    elif style == "queue":
        q = R.mask(catmull([P(266, 44), P(316, 46), P(346, 90), P(342, 150), P(316, 196), P(304, 168), P(306, 120), P(284, 84)], n=10)); part(R, q, c[0], mat, decal=[(m_clip(R.line_mask([P(286, 58), P(322, 88), P(326, 140), P(318, 176)], 3.4 * k), q), c[1], 0.7)])
        part(R, R.mask(ellipse(*P(278, 62), 11 * k, 14 * k, 30)), "#F2797F", Mat(puff=5 * k, line_w=1.4))
    elif style == "chignon":
        q = R.mask(circle(*P(200, 12), 34 * k)); part(R, q, c[0], mat, decal=[(m_clip(R.line_mask([P(182, 16), P(192, -2), P(212, -2), P(220, 14)], 3.4 * k), q), c[1], 0.7)])
    elif style == "tresses":
        for s in (-1, 1):
            for j, (x, y, r) in enumerate(((86, 168, 19), (92, 200, 18), (94, 230, 16), (92, 256, 13))): part(R, R.mask(circle(*P(200 + s * x, y), r * k)), c[0], Mat(puff=9 * k, line_w=1.5, tex=0.9))
            part(R, R.mask(rrect(P(200 + s * 92, 0)[0] - 9 * k, P(0, 264)[1], 18 * k, 9 * k, 3 * k)), "#F2B33D", Mat(puff=3 * k, line_w=1.2))
    elif style == "afro": part(R, m_union(boucles(R, *P(200, 92), 92 * k, 88 * k, 34 * k, 0, 360, 22, seed=11), R.mask(ellipse(*P(200, 92), 96 * k, 92 * k))), c[0], mat)
    elif style == "locks":
        for x, y in ((92, 176), (104, 216), (122, 232), (308, 176), (296, 216), (278, 232)): part(R, membre(R, [P(200 + (x - 200) * 0.86, 70), P(x, 130), P(x, y)], [11 * k, 11 * k, 8 * k]), c[0], Mat(puff=7 * k, line_w=1.4, tex=0.9))

def devant(R, P, k, style, c, coupe):
    """La chevelure de devant. coupe : la hauteur sous laquelle elle paraît, quand un chapeau couvre le haut."""
    m = None; clairs = []
    if style in ("court", "queue", "chignon"):
        m = R.mask(catmull([P(117, 124), P(114, 84), P(136, 44), P(178, 22), P(224, 22), P(264, 44), P(286, 84), P(283, 124), P(272, 112), P(264, 88), P(238, 70), P(200, 64), P(162, 70), P(136, 88), P(128, 112)], n=8)); clairs = [[P(150, 56), P(176, 40), P(204, 36)], [P(226, 42), P(250, 58), P(262, 78)]]
    elif style == "raie":
        m = R.mask(catmull([P(116, 126), P(110, 84), P(128, 42), P(168, 18), P(222, 14), P(266, 38), P(287, 84), P(283, 126), P(273, 110), P(262, 84), P(228, 58), P(196, 78), P(160, 88), P(134, 92), P(128, 114)], n=8)); clairs = [[P(140, 70), P(166, 46), P(206, 34)], [P(156, 78), P(186, 62), P(216, 44)]]
    elif style in ("long", "carre", "tresses"):
        m = R.mask(catmull([P(112, 138), P(108, 88), P(132, 42), P(176, 20), P(224, 20), P(268, 42), P(292, 88), P(288, 138), P(276, 124), P(266, 92), P(236, 68), P(200, 50), P(164, 68), P(134, 92), P(124, 124)], n=8)); clairs = [[P(136, 78), P(158, 50), P(190, 36)], [P(264, 78), P(242, 50), P(210, 36)]]
    elif style == "frange":
        m = R.mask(catmull([P(112, 146), P(108, 88), P(132, 42), P(176, 20), P(224, 20), P(268, 42), P(292, 88), P(288, 146), P(272, 128), P(266, 104), P(240, 98), P(200, 102), P(160, 98), P(134, 104), P(128, 128)], n=8)); clairs = [[P(150, 86), P(156, 60), P(176, 38)], [P(200, 88), P(200, 60), P(206, 38)], [P(248, 86), P(244, 60), P(228, 40)]]
    elif style in ("boucles", "afro", "locks"):
        ms = [boucles(R, *P(200, 114), 78 * k, 80 * k, 23 * k, 184, 356, 15, bouts=0.45), R.mask(catmull([P(120, 106), P(130, 66), P(166, 38), P(200, 32), P(234, 38), P(270, 66), P(280, 106), P(264, 100), P(246, 82), P(200, 72), P(154, 82), P(136, 100)], n=8))]
        m = m_union(*ms); clairs = [[P(x, y), P(x + 9, y - 8), P(x + 17, y)] for x, y in ((140, 66), (170, 48), (204, 42), (236, 52), (256, 76), (186, 68), (222, 68))]
    elif style == "degarni":   # il n'en reste que sur les côtés
        m = m_union(*[R.mask(catmull([P(200 + s * 84, 128), P(200 + s * 92, 104), P(200 + s * 84, 74), P(200 + s * 66, 60), P(200 + s * 70, 84), P(200 + s * 73, 108)], n=8)) for s in (-1, 1)])
    if m is None: return
    if coupe is not None: m = m_clip(m, R.mask([P(60, coupe), P(340, coupe), P(340, 330), P(60, 330)]))
    dec = [(m_clip(m_union(*[R.line_mask(l, 3.4 * k) for l in clairs]), m), c[1], 0.7)] if clairs and coupe is None else None
    part(R, m, c[0], Mat(puff=12 * k, line_w=1.6, tex=0.9), decal=dec)

# ---------------------------------------------------------------------------- la tête
def tete(R, P, k, a, coupe=None):
    peau, ombre_, eclat, joue = PEAUX[a["peau"]]; c = CHEVEUX[a["cheveux"]]
    mp = lambda puff: Mat(puff=puff * k, line_w=1.7, tex=0.55, spec=0.06)
    if a["coiffure"] == "tresses": derriere(R, P, k, "tresses", c)
    for x, s in ((120, 1), (280, -1)):
        o = R.mask(catmull([P(x - s * 2, 114), P(x - s * 14, 120), P(x - s * 16, 136), P(x - s * 10, 150), P(x, 156), P(x + s * 10, 146), P(x + s * 10, 122)], n=8))
        part(R, o, peau, mp(6), decal=[(R.line_mask([P(x + s * 2, 124), P(x - s * 7, 126), P(x - s * 9, 136), P(x - s * 3, 146)], 2.2 * k), ombre_, 0.5 * k)])
        if a.get("boucle"): part(R, R.mask(circle(*P(x - s * 7, 161), 5.5 * k)), OR, Mat(puff=3 * k, line_w=1.1, spec=0.5), shadow=False)
    crane = R.mask(catmull([P(200, 34), P(262, 60), P(280, 120), P(266, 172), P(232, 204), P(200, 211), P(168, 204), P(134, 172), P(120, 120), P(138, 60)], n=10))
    part(R, crane, peau, mp(26))
    for x in (150, 250): flat(R, doux(R.mask(ellipse(*P(x, 168), 14 * k, 9 * k)), 2.4 * R.S * k), joue)
    if a.get("age"):
        for s in (-1, 1): flat(R, m_union(R.line_mask([P(200 + s * 54, 150), P(200 + s * 61, 154)], 1.6 * k), R.line_mask([P(200 + s * 32, 164), P(200 + s * 37, 176)], 1.6 * k)), ombre_)
    if a.get("barbe"):
        b = R.mask(catmull([P(121, 132), P(134, 150), P(160, 164), P(200, 160), P(240, 164), P(266, 150), P(279, 132), P(272, 182), P(240, 216), P(200, 226), P(160, 216), P(128, 182)], n=9))
        part(R, b, c[0], Mat(puff=8 * k, line_w=1.4, tex=0.9), shadow=False)
    # les yeux, les sourcils, le nez, la bouche
    fermes, mal = a.get("yeux") == "fermes", a.get("mal")
    for x, s in ((170, -1), (230, 1)):
        ex, ey = P(x, 136)
        if fermes:
            flat(R, R.line_mask([P(x - 14, 136), P(x - 6, 142), P(x + 6, 142), P(x + 14, 136)], 4.2 * k), "#33231D")
            flat(R, R.line_mask([P(x - 13, 113), P(x - 5, 109), P(x + 5, 109), P(x + 13, 113)], 3.4 * k), SOURCILS[a["cheveux"]]); continue
        part(R, R.mask(ellipse(ex, ey, 13 * k, 15.5 * k)), "#FFFFFF", Mat(puff=3, line_w=1.1, tex=0.1), shadow=False)
        flat(R, R.mask(ellipse(ex + 0.4 * k, ey + 1.4 * k, 8.8 * k, 11 * k)), "#33231D"); flat(R, R.mask(circle(ex - 2.6 * k, ey - 3.4 * k, 3.5 * k)), "#FFFFFF"); flat(R, R.mask(circle(ex + 3.4 * k, ey + 4.8 * k, 1.7 * k)), "#FFFFFF")
        if a.get("cils"): flat(R, m_union(R.line_mask([P(x + s * 11, 126), P(x + s * 18, 120)], 2.2 * k), R.line_mask([P(x + s * 12.5, 131), P(x + s * 20, 127)], 2.0 * k)), "#33231D")
        dy = (-6 * s, 6 * s) if mal else (0, 0)   # quand ça fait mal, les sourcils remontent vers le nez
        flat(R, R.line_mask([P(x - 13, 112 + (1.5 if s < 0 else -0.5) + dy[0]), P(x - 5, 107 + dy[0] * 0.4), P(x + 5, 107 + dy[1] * 0.4), P(x + 13, 112 + (1.5 if s > 0 else -0.5) + dy[1])], (3.0 if a.get("cils") else 4.0) * k), SOURCILS[a["cheveux"]])
    flat(R, R.line_mask([P(194, 157), P(200, 162), P(207, 157)], 2.8 * k), ombre_)
    x, y = P(200, 180); w = 42 * k
    if a.get("moustache"): Q(R, catmull([P(200, 166), P(222, 162), P(244, 172), P(236, 180), P(214, 178), P(200, 175), P(186, 178), P(164, 180), P(156, 172), P(178, 162)], n=8), c[0], puff=5 * k, lw=1.3, shadow=False); y += 7 * k; w *= 0.8
    if mal or fermes: flat(R, R.line_mask([(x - w * 0.24, y + w * (0.22 if mal else 0.06)), (x, y + w * 0.04), (x + w * 0.24, y + w * (0.22 if mal else 0.06))], 3.4 * k), "#7A2E3A")
    m = None if mal or fermes else R.mask(catmull([(x - w / 2, y - w * 0.08), (x, y - w * 0.02), (x + w / 2, y - w * 0.08), (x + w * 0.32, y + w * 0.24), (x, y + w * 0.35), (x - w * 0.32, y + w * 0.24)], n=8))
    if m: part(R, m, "#7A2E3A", Mat(puff=2, line_w=1.2, tex=0.2), shadow=False, decal=[(m_clip(R.mask(ellipse(x, y + w * 0.34, w * 0.26, w * 0.15)), m), "#EF8B95", 0.8), (m_clip(R.mask(rrect(x - w * 0.34, y - w * 0.12, w * 0.68, w * 0.16, w * 0.05)), m), "#FFFDF6", 0.4)])
    devant(R, P, k, a["coiffure"], c, coupe)
    if a.get("lunettes"):
        col = a["lunettes"] if isinstance(a["lunettes"], str) else "#4A4F63"
        for x in (170, 230): flat(R, R.line_mask([tuple(np.array(P(x, 137)) + 22 * k * np.array([math.cos(t), math.sin(t) * 0.94])) for t in np.linspace(0, 2 * math.pi, 40)], 4.0 * k, closed=True), col)
        flat(R, m_union(R.line_mask([P(192, 134), P(200, 131), P(208, 134)], 4 * k), *[R.line_mask([P(200 + s * 52, 133), P(200 + s * 80, 128)], 3.6 * k, smooth_it=False) for s in (-1, 1)]), col)

# ---------------------------------------------------------------------------- les chapeaux (repère de la tête ; COUPE : où s'arrêtent les cheveux du haut)
def toque(R, P, k):
    haut = m_union(*[R.mask(circle(*P(x, y), r * k)) for x, y, r in ((140, 16, 33), (172, -4, 35), (212, -8, 36), (250, 8, 34), (200, 20, 50))], R.mask([P(128, 16), P(272, 16), P(266, 66), P(134, 66)]))
    part(R, haut, BLANC, Mat(puff=16 * k, line_w=1.8, tex=0.7), decal=[(m_clip(m_union(*[R.line_mask([P(x, 60), P(x + d, 14)], 2.6 * k) for x, d in ((164, -8), (200, 0), (236, 8))]), haut), "#CFD0D8", 0.8)])
    Q(R, catmull([P(120, 60, )[:2], P(200, 48), P(280, 60), P(279, 92), P(200, 80), P(121, 92)], n=8), "#F1EFE8", puff=7 * k)
def calot(R, P, k):   # le petit bonnet blanc du boulanger
    Q(R, catmull([P(120, 88), P(126, 42), P(166, 16), P(200, 12), P(234, 16), P(274, 42), P(280, 88), P(240, 74), P(200, 70), P(160, 74)], n=8), BLANC, puff=13 * k); Q(R, catmull([P(118, 74), P(200, 56), P(282, 74), P(281, 96), P(200, 80), P(119, 96)], n=8), "#EDE8DC", puff=5 * k, shadow=False)
def casque_pompier(R, P, k):
    m = R.mask(catmull([P(108, 104), P(106, 60), P(134, 12), P(200, -14), P(266, 12), P(294, 60), P(292, 104), P(246, 88), P(200, 84), P(154, 88)], n=10))
    part(R, m, "#D5DBE4", Mat(puff=22 * k, line_w=1.8, tex=0.4, spec=0.55, shin=30))
    Q(R, catmull([P(188, 74), P(184, 20), P(192, -20), P(208, -20), P(216, 20), P(212, 74)], n=8), "#B9C2CF", puff=6 * k, lw=1.4, spec=0.5)
    Q(R, catmull([P(116, 72), P(200, 50), P(284, 72), P(280, 102), P(200, 82), P(120, 102)], n=9), "#EFB03A", puff=7 * k, spec=0.5)
    for s in (-1, 1): Q(R, circle(*P(200 + s * 86, 92), 8 * k), "#8D95A8", puff=4 * k, lw=1.2, shadow=False)
def casque_chantier(R, P, k, c="#FFC93C", f="#DF9A1B"):
    m = R.mask(catmull([P(112, 84), P(114, 44), P(146, 6), P(200, -8), P(254, 6), P(286, 44), P(288, 84), P(200, 70)], n=10)); part(R, m, c, Mat(puff=20 * k, line_w=1.8, spec=0.4, tex=0.4))
    for x, h_ in ((164, 0), (200, -10), (236, 0)): Q(R, catmull([P(x - 9, 64), P(x - 7, h_ + 10), P(x, h_ - 2), P(x + 7, h_ + 10), P(x + 9, 64)], n=8), f if x != 200 else c, puff=4 * k, lw=1.3, shadow=False)
    Q(R, catmull([P(98, 88), P(146, 68), P(200, 62), P(254, 68), P(302, 88), P(290, 102), P(200, 82), P(110, 102)], n=9), c, puff=6 * k, spec=0.4)
def casquette(R, P, k, c, visiere, bande=None, sens=1):
    m = R.mask(catmull([P(116, 92), P(116, 46), P(146, 10), P(200, -2), P(254, 10), P(284, 46), P(284, 92), P(200, 78)], n=10)); part(R, m, c, Mat(puff=18 * k, line_w=1.8, tex=0.8))
    trait(R, [P(200, 0), P(200, 74)], 1.8 * k, visiere, lisse=False)
    if bande: Q(R, catmull([P(117, 62), P(200, 46), P(283, 62), P(284, 84), P(200, 68), P(116, 84)], n=8), bande, puff=4 * k, lw=1.2, shadow=False)
    Q(R, catmull([P(200 - sens * 72, 84), P(200, 70), P(200 + sens * 84, 80), P(200 + sens * 128, 96), P(200 + sens * 112, 108), P(200 + sens * 40, 96), P(200 - sens * 60, 98)], n=9), visiere, puff=6 * k, spec=0.25)
def casquette_plate(R, P, k, c, bande, visiere="#2B3049", insigne=OR):
    """La casquette d'un uniforme : un plateau large, une bande, une visière de face, un insigne."""
    Q(R, catmull([P(96, 40), P(130, 4), P(200, -14), P(270, 4), P(304, 40), P(280, 66), P(200, 56), P(120, 66)], n=9), c, puff=16 * k)
    Q(R, catmull([P(118, 58), P(200, 44), P(282, 58), P(280, 90), P(200, 76), P(120, 90)], n=8), bande, puff=5 * k, lw=1.4)
    Q(R, catmull([P(128, 88), P(200, 72), P(272, 88), P(252, 104), P(200, 98), P(148, 104)], n=8), visiere, puff=6 * k, spec=0.5)
    Q(R, catmull([P(200, 22), P(216, 34), P(212, 54), P(200, 62), P(188, 54), P(184, 34)], n=8), insigne, puff=5 * k, lw=1.4, spec=0.5)
def chapeau_paille(R, P, k, ruban="#D9583F"):
    m = R.mask(catmull([P(128, 74), P(132, 26), P(160, 0), P(200, -8), P(240, 0), P(268, 26), P(272, 74), P(200, 84)], n=10))
    bord = R.mask(catmull([P(64, 82), P(120, 62), P(200, 58), P(280, 62), P(336, 82), P(290, 102), P(200, 92), P(110, 102)], n=10))
    tresse = lambda mm, ys: [(m_clip(m_union(*[R.line_mask([P(60, y + 8), P(200, y - 6), P(340, y + 8)], 1.8 * k) for y in ys]), mm), "#D9A53F", 0.6)]
    part(R, m, "#F3CC6E", Mat(puff=16 * k, line_w=1.8, tex=1.0), decal=tresse(m, range(6, 60, 12)))
    Q(R, catmull([P(129, 48), P(200, 58), P(271, 48), P(272, 70), P(200, 80), P(128, 70)], n=8), ruban, puff=4 * k, lw=1.3, shadow=False)
    part(R, bord, "#F3CC6E", Mat(puff=8 * k, line_w=1.8, tex=1.0), decal=tresse(bord, range(70, 100, 9)))
def chapeau_brousse(R, P, k):  # l'archéologue
    Q(R, catmull([P(130, 72), P(128, 28), P(152, 0), P(180, -2), P(200, 8), P(220, -2), P(248, 0), P(272, 28), P(270, 72), P(200, 82)], n=10), "#A5713F", puff=15 * k, tex=1.1)
    Q(R, catmull([P(129, 46), P(200, 56), P(271, 46), P(271, 68), P(200, 78), P(129, 68)], n=8), "#5F3D22", puff=4 * k, lw=1.3, shadow=False)
    Q(R, catmull([P(66, 78), P(98, 60), P(140, 66), P(200, 72), P(260, 66), P(302, 60), P(334, 78), P(290, 102), P(200, 94), P(110, 102)], n=10), "#A5713F", puff=8 * k, tex=1.1)
def suroit(R, P, k):  # le chapeau de pluie du pêcheur
    Q(R, catmull([P(130, 78), P(132, 30), P(164, 2), P(200, -4), P(236, 2), P(268, 30), P(270, 78), P(200, 86)], n=10), "#FFCB2E", puff=17 * k, spec=0.4)
    for x, d in ((172, -8), (228, 8)): trait(R, [P(x, 66), P(x + d * 0.2, 30), P(200 + (x - 200) * 0.4, 2)], 2.0 * k, "#DB9A12")
    Q(R, catmull([P(92, 104), P(110, 74), P(150, 64), P(200, 62), P(250, 64), P(290, 74), P(308, 104), P(286, 126), P(262, 96), P(200, 84), P(138, 96), P(114, 126)], n=10), "#FFCB2E", puff=8 * k, spec=0.4)
def casque_argent(R, P, k):  # le volcanologue : le casque argenté, visière dorée relevée
    Q(R, catmull([P(104, 118), P(100, 60), P(132, 8), P(200, -16), P(268, 8), P(300, 60), P(296, 118), P(268, 92), P(200, 80), P(132, 92)], n=10), "#C6CDD7", puff=22 * k, spec=0.6)
    Q(R, catmull([P(124, 64), P(146, 28), P(200, 12), P(254, 28), P(276, 64), P(240, 72), P(200, 74), P(160, 72)], n=9), "#F2B93B", puff=8 * k, spec=0.7)
def voile(R, P, k):  # l'apiculteur : le chapeau, et le voile qui descend autour du visage
    v = R.mask(catmull([P(96, 74), P(304, 74), P(318, 150), P(296, 232), P(200, 250), P(104, 232), P(82, 150)], n=10))
    grille = m_clip(m_union(*[R.line_mask([P(x, 60), P(200 + (x - 200) * 1.06, 150), P(x, 256)], 1.0 * k) for x in range(84, 320, 17)], *[R.line_mask([P(76, y), P(200, y + 8), P(324, y)], 1.0 * k) for y in range(84, 250, 17)]), v)
    g = Mask(grille.a * 0.45, grille.x0, grille.y0); R.paint(Mask(v.a * 0.16, v.x0, v.y0), "#7E8AA0", Mat(flat=True)); R.paint(g, "#4C566B", Mat(flat=True))
    Q(R, catmull([P(98, 226), P(200, 250), P(302, 226), P(306, 244), P(200, 268), P(94, 244)], n=8), "#F1ECDD", puff=6 * k)
    Q(R, catmull([P(132, 62), P(138, 22), P(168, -2), P(200, -8), P(232, -2), P(262, 22), P(268, 62), P(200, 72)], n=10), "#F4EEDD", puff=15 * k, tex=0.9)
    Q(R, catmull([P(62, 74), P(120, 52), P(200, 48), P(280, 52), P(338, 74), P(290, 94), P(200, 84), P(110, 94)], n=10), "#F4EEDD", puff=8 * k, tex=0.9)
def casque_astro_arriere(R, P, k): Q(R, circle(*P(200, 118), 128 * k), "#F2F4F8", puff=22 * k, lw=2.0, spec=0.4); Q(R, circle(*P(200, 118), 108 * k), "#2F3A63", puff=5 * k, lw=1.6, shadow=False)
def casque_astro(R, P, k):
    c = P(200, 118)
    anneau = m_sub(R.mask(circle(*c, 128 * k)), R.mask(circle(*c, 107 * k))); part(R, anneau, "#F2F4F8", Mat(puff=9 * k, line_w=1.8, spec=0.5, tex=0.3), shadow=False)
    vitre = R.mask(circle(*c, 107 * k)); R.paint(Mask(vitre.a * 0.06, vitre.x0, vitre.y0), "#BFE3FF", Mat(flat=True))
    for a0, a1, r, w in ((200, 236, 92, 9), (244, 252, 92, 9)): m = R.line_mask([(c[0] + r * k * math.cos(math.radians(t)), c[1] + r * k * math.sin(math.radians(t))) for t in np.linspace(a0, a1, 10)], w * k); R.paint(Mask(m.a * 0.7, m.x0, m.y0), "#FFFFFF", Mat(flat=True))
    for s in (-1, 1): Q(R, rrect(P(200 + s * 126, 0)[0] - 10 * k, P(0, 98)[1], 20 * k, 44 * k, 7 * k), "#E2564A", puff=6 * k, spec=0.3)
def lunettes_front(R, P, k):  # la chercheuse : ses lunettes de protection, relevées
    Q(R, catmull([P(118, 74), P(200, 56), P(282, 74), P(282, 84), P(200, 68), P(118, 84)], n=8), "#5B6480", puff=3 * k, lw=1.2, shadow=False)
    m = R.mask(catmull([P(148, 52), P(200, 44), P(252, 52), P(260, 74), P(244, 90), P(212, 86), P(200, 78), P(188, 86), P(156, 90), P(140, 74)], n=8)); part(R, m, "#BFE6F5", Mat(puff=5 * k, line_w=2.6, spec=0.7, tex=0.2))
def bonnet_bloc(R, P, k): Q(R, catmull([P(112, 96), P(110, 48), P(148, 10), P(200, 0), P(252, 10), P(290, 48), P(288, 96), P(244, 82), P(200, 78), P(156, 82)], n=9), "#8FD3CF", puff=16 * k); trait(R, [P(116, 80), P(156, 66), P(200, 62), P(244, 66), P(284, 80)], 2.2 * k, "#5FB1AD")
def beret(R, P, k): Q(R, catmull([P(100, 66), P(108, 28), P(160, 2), P(226, -2), P(284, 22), P(300, 60), P(272, 78), P(200, 68), P(128, 80)], n=9), "#C8484C", puff=15 * k); trait(R, [P(206, 0), P(212, -14)], 6 * k, "#C8484C")

# nom → (ce qui passe devant la tête, ce qui passe derrière, où les cheveux recommencent)
CHAPEAUX = {
    "toque": (toque, None, 84), "calot": (calot, None, 84), "casque-pompier": (casque_pompier, None, 90), "casque-chantier": (casque_chantier, None, 84), "casque-blanc": (lambda R, P, k: casque_chantier(R, P, k, "#F6F7F9", "#C9CFDA"), None, 84),
    "casquette-orange": (lambda R, P, k: casquette(R, P, k, "#F28A2E", "#C95F12", "#F4F5F7"), None, 84), "casquette-bleue": (lambda R, P, k: casquette(R, P, k, "#2E6BC0", "#1D4685", "#FFCB3D"), None, 84),
    "casquette-verte": (lambda R, P, k: casquette(R, P, k, "#5BA55A", "#3C7C40", None, -1), None, 84), "casquette-blanche": (lambda R, P, k: casquette(R, P, k, BLANC, "#D6D8E0", None, -1), None, 84), "casquette-grise": (lambda R, P, k: casquette(R, P, k, "#6D7891", "#4C566E", None), None, 84),
    "casquette-police": (lambda R, P, k: casquette_plate(R, P, k, "#2F3E6B", "#E9EDF4", insigne="#F2BE45"), None, 84), "casquette-pilote": (lambda R, P, k: casquette_plate(R, P, k, BLANC, "#2F3E6B"), None, 84),
    "casquette-train": (lambda R, P, k: casquette_plate(R, P, k, "#5A6478", "#D9483F", insigne="#E8ECF2"), None, 84), "chapeau-paille": (chapeau_paille, None, 86), "chapeau-paille-vert": (lambda R, P, k: chapeau_paille(R, P, k, "#4E9B4A"), None, 86),
    "chapeau-brousse": (chapeau_brousse, None, 86), "suroit": (suroit, None, 92), "casque-argent": (casque_argent, None, 92), "voile": (voile, None, 84), "casque-astronaute": (casque_astro, casque_astro_arriere, None), "lunettes": (lunettes_front, None, None), "bonnet-bloc": (bonnet_bloc, None, 88), "beret": (beret, None, 56),
}

# ---------------------------------------------------------------------------- le corps et la tenue
TORSE = [(128, 240), (150, 246), (172, 240), (194, 248), (205, 266), (200, 300), (199, 350), (150, 356), (101, 350), (100, 300), (95, 266), (106, 248)]
def torse(R, grandi=0.0, bas=350):
    pts = [(CX + (x - CX) * (1 + grandi), y if y < 345 else bas + (y - 350)) for x, y in TORSE]; return R.mask(catmull(pts, n=10))
def bras(R, t, peau, sans=()):
    """Les deux bras, le long du corps. sans : le côté (-1 ou 1) qu'une scène dessine autrement."""
    manche = t.get("manches", "longues"); c = t.get("bras", t["haut"])
    def un(cote, f):
        if cote in sans: return
        e, co, p = f(106, 264), f(84, 302), f(75, 334)
        main = m_union(R.mask(circle(*f(73, 345), 12.5)), R.mask(ellipse(*f(84, 342), 6.5, 8.5, cote * 30)))
        mg = t.get("gants")
        if manche == "courtes":
            part(R, m_fuse(m_union(membre(R, [e, co, p], [15, 13.5, 10.5]), main if not mg else R.mask(circle(*p, 10))), 1.0 * R.S), PEAUX[peau][0], Mat(puff=11, line_w=1.7, tex=0.55, spec=0.06))
            if mg: part(R, main, mg, Mat(puff=9, line_w=1.7))
            part(R, membre(R, [e, ((e[0] + co[0]) / 2 + 0, (e[1] + co[1]) / 2)], [17.5, 17.5]), c, Mat(puff=11, line_w=1.7, tex=0.8))
        else:
            part(R, main, mg or PEAUX[peau][0], Mat(puff=9, line_w=1.7, tex=0.55 if not mg else 0.8, spec=0.06))
            m = membre(R, [e, co, p], [17, 15.5, 13.5]); dec = []
            if t.get("bandes"):
                for u in (0.42, 0.72): q = np.array(e) * (1 - u) + np.array(p) * u + np.array([-4 if cote < 0 else 4, 0]); dec.append((m_clip(R.line_mask([(q[0] - 20, q[1] + (6 if cote < 0 else -6) - 3), (q[0] + 20, q[1] + (-6 if cote < 0 else 6) + 3)], 6.5, smooth_it=False), m), t["bandes"], 0.3))
            if t.get("galons"): dec.append((m_clip(m_union(*[R.line_mask([f(56, 316 + j * 8), f(96, 324 + j * 8)], 3.2, smooth_it=False) for j in range(t["galons"])]), m), OR, 0.3))
            part(R, m, c, Mat(puff=11, line_w=1.7, tex=0.8), decal=dec or None)
            if t.get("poignets"): part(R, m_clip(membre(R, [co, p], [16.5, 14.6]), R.mask([f(40, 316), f(112, 325), f(112, 337), f(40, 329)])), t["poignets"], Mat(puff=4, line_w=1.4), shadow=False)
    deux(un)
def jambes(R, t):
    def une(cote, f):
        m = membre(R, [f(127, 338), f(126, 372), f(125, 402)], [22, 19.5, 17]); dec = []
        if t.get("bandes"): dec.append((m_clip(R.mask(rrect(f(126, 0)[0] - 26, 376, 52, 8, 1)), m), t["bandes"], 0.3))
        part(R, m, t["bas"], Mat(puff=11, line_w=1.7, tex=0.8), decal=dec or None)
        if t.get("bottes"): part(R, m_union(membre(R, [f(125, 376), f(125, 404)], [19.5, 19]), R.mask(catmull([f(104, 396), f(146, 396), f(147, 416), f(130, 422), f(104, 422), f(94, 412)], n=8))), t["bottes"], Mat(puff=11, line_w=1.7, spec=0.35, tex=0.4))
        else: part(R, R.mask(catmull([f(106, 400), f(142, 399), f(147, 412), f(142, 422), f(106, 422), f(95, 413)], n=8)), t.get("chaussures", "#4A4238"), Mat(puff=9, line_w=1.7, spec=0.2))
    deux(une)

def boutons(R, xs, ys, c, r=3.4):
    for x in xs:
        for y in ys: part(R, R.mask(circle(x, y, r)), c, Mat(puff=2.4, line_w=1.0, spec=0.4), shadow=False)
def col(R, c, creux=None):
    if creux: flat(R, R.mask([(136, 240), (164, 240), (150, 268)]), creux)
    deux(lambda cote, f: Q(R, [f(150, 262), f(131, 238), f(120, 248), f(136, 270)], c, puff=4, lw=1.4))
def cravate(R, c): Q(R, [(144, 262), (156, 262), (154, 272), (160, 312), (150, 324), (140, 312), (146, 272)], c, puff=4, lw=1.3, shadow=False)
def tablier(R, c, f, bavette=True, poche=True, bas=378):
    if bavette:
        for s in (-1, 1): trait(R, [(CX + s * 22, 274), (CX + s * 30, 244)], 4.6, f, lisse=False)
        Q(R, catmull([(124, 272, "c"), (176, 272, "c"), (182, 306), (201, 314), (203, bas, "c"), (150, bas + 6), (97, bas, "c"), (99, 314), (118, 306)], n=8), c, puff=8, tex=0.9)
    else: Q(R, catmull([(100, 316, "c"), (200, 316, "c"), (204, bas, "c"), (150, bas + 6), (96, bas, "c")], n=8), c, puff=8, tex=0.9)
    if poche: Q(R, rrect(127, 326, 46, 28, 6), c, puff=3, lw=1.5, shadow=False); trait(R, [(150, 327), (150, 353)], 1.4, f, lisse=False)
def salopette(R, c, f, poche=True):
    m = torse(R, 0.02); b = m_clip(m, R.mask([(80, 306), (118, 306), (122, 270), (178, 270), (182, 306), (220, 306), (220, 370), (80, 370)]))
    deux(lambda cote, g: Q(R, ribbon(np.array([g(108, 244), g(118, 258), g(127, 278)], float), [6, 6, 6]), c, puff=4, lw=1.5))
    part(R, b, c, Mat(puff=9, line_w=1.7, tex=0.9)); boutons(R, (127, 173), (279,), OR, 3.6)
    if poche: Q(R, rrect(133, 288, 34, 24, 5), c, puff=3, lw=1.4, shadow=False); trait(R, [(134, 295), (166, 295)], 1.4, f, lisse=False)
def blouse(R, c, f, dedans, bas=378, ouverte=True):
    """Une blouse longue, ouverte sur ce qu'il y a dessous (dedans), ou fermée par des boutons."""
    m = torse(R, 0.05, bas)
    if ouverte: m = m_sub(m, R.mask(catmull([(135, 236), (165, 236), (160, 280), (158, 330), (164, bas + 16), (136, bas + 16), (142, 330), (140, 280)], n=8)))
    part(R, m, c, Mat(puff=9, line_w=1.7, tex=0.7))
    deux(lambda cote, g: Q(R, [g(146, 292), g(129, 238), g(117, 247), g(126, 268), g(118, 273)], c, puff=4, lw=1.4, shadow=False))
    if not ouverte: trait(R, [(150, 292), (150, bas + 4)], 1.6, f, lisse=False); boutons(R, (143,), (306, 328, 350), f, 2.8)
    deux(lambda cote, g: Q(R, [g(105, 326), g(131, 326), g(130, 348), g(106, 348)], c, puff=2, lw=1.3, shadow=False))
def bandes(R, m, ys, c, h_=9): part_ = [m_clip(R.mask(rrect(80, y, 140, h_, 1)), m) for y in ys]; [part(R, b, c, Mat(puff=2, line_w=1.1, spec=0.4), shadow=False) for b in part_]
def gilet(R, c, bande=None):
    m = m_sub(torse(R, 0.03, 336), R.mask(catmull([(130, 232), (170, 232), (156, 288), (155, 344), (145, 344), (144, 288)], n=8))); part(R, m, c, Mat(puff=7, line_w=1.7, tex=0.8))
    if bande: bandes(R, m, (290, 312), bande, 8)
def ceinture(R, c, boucle=ARGENT, y=334): Q(R, rrect(99, y, 102, 12, 4), c, puff=4, lw=1.5, shadow=False); Q(R, rrect(141, y - 1.5, 18, 15, 3), boucle, puff=3, lw=1.3, spec=0.5, shadow=False)
def foulard(R, c): Q(R, catmull([(122, 240), (150, 250), (178, 240), (176, 256), (150, 266), (124, 256)], n=8), c, puff=6); Q(R, [(146, 258), (158, 258), (166, 286), (152, 280), (142, 288)], c, puff=5, lw=1.4)
def taches(R, liste):
    for x, y, r, c in liste: flat(R, m_union(R.mask(circle(x, y, r)), R.mask(circle(x + r * 0.9, y + r * 0.5, r * 0.55))), c)
def patte(R, x, y, k, c):
    """L'empreinte d'une patte : pour reconnaître celui qui soigne les animaux."""
    flat(R, m_union(R.mask(ellipse(x, y + 4 * k, 7.4 * k, 6 * k)), *[R.mask(ellipse(x + dx * k, y + dy * k, 2.9 * k, 3.8 * k, a)) for dx, dy, a in ((-9, -3, -24), (-3.4, -8, -8), (3.4, -8, 8), (9, -3, 24))]), c)
def epaulettes(R, c, barres=0): deux(lambda cote, g: (Q(R, [g(101, 250), g(124, 241), g(127, 250), g(103, 260)], c, puff=3, lw=1.4, shadow=False), [trait(R, [g(105 + j * 5, 249 - j * 2), g(107 + j * 5, 258 - j * 2)], 2.0, OR, lisse=False) for j in range(barres)]))
def poches(R, c, y=276): deux(lambda cote, g: (Q(R, rrect(min(g(108, 0)[0], g(132, 0)[0]), y, 24, 20, 4), c, puff=2.5, lw=1.4, shadow=False), trait(R, [g(108, y + 7), g(132, y + 7)], 1.4, c, lisse=False)))
def metre(R): Q(R, ribbon(np.array(stroke_pts([(124, 244), (116, 274), (120, 322)], n=12), float), np.full(12 * 2 + 1 if False else len(stroke_pts([(124, 244), (116, 274), (120, 322)], n=12)), 5.0)), "#FFD84D", puff=2.5, lw=1.3); Q(R, ribbon(np.array(stroke_pts([(176, 244), (184, 270), (180, 306)], n=12), float), np.full(len(stroke_pts([(176, 244), (184, 270), (180, 306)], n=12)), 5.0)), "#FFD84D", puff=2.5, lw=1.3)

def carreaux(c, f):
    """Une chemise à carreaux : ses lignes, prêtes à poser sur le torse."""
    return lambda R, m: [(m_clip(m_union(*[R.line_mask([(x, 230), (x, 360)], 3.4, smooth_it=False) for x in range(92, 214, 17)], *[R.line_mask([(80, y), (220, y)], 3.4, smooth_it=False) for y in range(250, 360, 17)]), m), f, 0.3)]

# chaque tenue : les couleurs (haut, bras, bas, chaussures ou bottes, gants), le motif du haut, puis ce qui se met par-dessus
TENUES = {
    "boulanger": dict(haut="#FFFDF6", manches="courtes", bas="#A9B7CE", chaussures="#6B5442", chapeau="calot", plus=lambda R: (tablier(R, "#F0DDB6", "#C9A66B"), taches(R, [(116, 288, 4, "#FFFFFF"), (186, 338, 5, "#FFFFFF")]))),
    "pompier": dict(haut="#2E3A5F", bas="#2E3A5F", bottes="#2B2E3E", bandes="#FFD23F", chapeau="casque-pompier", plus=lambda R: (bandes(R, torse(R), (288, 316), "#FFD23F"), trait(R, [(150, 246), (150, 352)], 2.4, "#8D95A8", lisse=False), Q(R, catmull([(124, 240), (150, 250), (176, 240), (180, 252), (150, 264), (120, 252)], n=8), "#D9483F", puff=5))),
    "eboueur": dict(haut="#F28A2E", bas="#F28A2E", chaussures="#3A3F4E", bandes="#EEF2F6", gants="#4C566E", chapeau="casquette-orange", plus=lambda R: (bandes(R, torse(R), (286, 312), "#EEF2F6"), trait(R, [(150, 246), (150, 352)], 2.2, "#C95F12", lisse=False), col(R, "#C95F12"))),
    "facteur": dict(haut="#2E6BC0", bas="#2C3A5E", chaussures="#2B2E3E", chapeau="casquette-bleue", poignets="#FFCB3D", plus=lambda R: (col(R, "#FFCB3D", "#F4F6FA"), trait(R, [(150, 268), (150, 352)], 2.0, "#1D4685", lisse=False), Q(R, rrect(162, 282, 24, 14, 4), "#FFCB3D", puff=2.5, lw=1.3, shadow=False))),
    "docteur": dict(haut="#9CCBE8", bras="#FBFBFA", bas="#5B7DB3", chaussures="#F0F1F4", plus=lambda R: blouse(R, "#FBFBFA", "#C9CEDA", "#9CCBE8")),
    "maitre": dict(haut="#FFF3D9", bras="#7BB66B", bas="#7B5B45", chaussures="#5B4032", plus=lambda R: (gilet(R, "#7BB66B"), boutons(R, (143,), (300, 318), "#F2BE45"), col(R, "#FFF9EA"))),
    "cuisinier": dict(haut="#FBFBFA", bas="#5C6275", chaussures="#3A3F4E", chapeau="toque", plus=lambda R: (tablier(R, "#EDF0F5", "#C9CEDA", bavette=False, poche=False), boutons(R, (134, 166), (276, 292, 308), "#8D95A8"), foulard(R, "#E2564A"))),
    "agriculteur": dict(haut="#E2705C", motif=carreaux("#E2705C", "#B9432F"), manches="courtes", bas="#3F72B5", bottes="#5C9A4C", chapeau="chapeau-paille", plus=lambda R: salopette(R, "#3F72B5", "#2B5088")),
    "coiffeur": dict(haut="#4A4F63", manches="courtes", bas="#6C7896", chaussures="#F0F1F4", plus=lambda R: tablier(R, "#EE7FA5", "#C24F7C")),
    "macon": dict(haut="#F4F0E4", manches="courtes", bas="#6C7FA8", chaussures="#A5713F", gants="#E0B15F", chapeau="casque-chantier", plus=lambda R: (gilet(R, "#FF8A3C", "#F4F6F8"), ceinture(R, "#8A5A32"))),
    "policier": dict(haut="#3B4D86", bas="#2C3A5E", chaussures="#23273A", chapeau="casquette-police", plus=lambda R: (col(R, "#2F3E6B", "#DCE6F6"), boutons(R, (150,), (278, 296, 314), "#CDD4DE"), epaulettes(R, "#2F3E6B"), poches(R, "#3B4D86"), ceinture(R, "#23273A"))),
    "pilote": dict(haut="#2F3E6B", bas="#2F3E6B", chaussures="#23273A", galons=3, chapeau="casquette-pilote", plus=lambda R: (flat(R, R.mask([(134, 238), (166, 238), (150, 292)]), "#FBFBFA"), cravate(R, "#23273A"), deux(lambda cote, g: Q(R, [g(150, 296), g(131, 238), g(119, 246), g(134, 276)], "#2F3E6B", puff=4, lw=1.5)), boutons(R, (143, 157), (308, 326), OR), epaulettes(R, "#23273A", 3))),
    "veterinaire": dict(haut="#6FC2A0", manches="courtes", bas="#6FC2A0", chaussures="#F0F1F4", plus=lambda R: (flat(R, R.mask([(136, 238), (164, 238), (150, 268)]), "#F4F6FA"), trait(R, [(134, 240), (150, 270), (166, 240)], 3.0, "#3F8F70", lisse=False), poches(R, "#6FC2A0", 320), patte(R, 178, 290, 1.15, "#F4F6FA"))),
    "dentiste": dict(haut="#BFE3EE", manches="courtes", bas="#BFE3EE", chaussures="#F0F1F4", gants="#7FC4E8", chapeau="bonnet-bloc", plus=lambda R: (trait(R, [(128, 252), (172, 262)], 2.0, "#7FAFC0"), trait(R, [(132, 262), (132, 352)], 2.0, "#7FAFC0", lisse=False), boutons(R, (126,), (276, 298, 320), "#7FAFC0"), Q(R, catmull([(128, 236), (150, 232), (172, 236), (168, 250), (150, 256), (132, 250)], n=8), "#EAF6FA", puff=4, lw=1.4))),
    "jardinier": dict(haut="#F6D58A", manches="courtes", bas="#5E9E54", bottes="#3E6E4B", gants="#E0905A", chapeau="chapeau-paille-vert", plus=lambda R: salopette(R, "#5E9E54", "#3C7C40")),
    "mecanicien": dict(haut="#4B79C4", bas="#4B79C4", chaussures="#3A3F4E", chapeau="casquette-grise", plus=lambda R: (col(R, "#36599A", "#E8ECF2"), trait(R, [(150, 268), (150, 352)], 2.2, "#36599A", lisse=False), poches(R, "#4B79C4"), ceinture(R, "#36599A", "#36599A", 326), taches(R, [(120, 310, 5, "#39415A"), (182, 344, 4, "#39415A")]))),
    "plombier": dict(haut="#F0A04B", manches="courtes", bas="#7A8499", chaussures="#5B4032", plus=lambda R: salopette(R, "#7A8499", "#566078")),
    "menuisier": dict(haut="#79A35A", motif=carreaux("#79A35A", "#557B3B"), manches="courtes", bas="#5C6785", chaussures="#6B4A30", plus=lambda R: (tablier(R, "#A86F3E", "#7C4C28"), )),
    "peintre": dict(haut="#F6F6F2", bas="#F6F6F2", chaussures="#C9CEDA", chapeau="casquette-blanche", plus=lambda R: (salopette(R, "#F6F6F2", "#C9CEDA"), taches(R, [(112, 322, 5, "#3D8BEA"), (182, 316, 4.5, "#F2BE45"), (160, 340, 5, "#4FAE6A"), (120, 380, 5, "#E85D9A"), (176, 384, 4.5, "#3D8BEA")]))),
    "pecheur": dict(haut="#FFCB2E", bas="#FFCB2E", bottes="#3E7F57", chapeau="suroit", plus=lambda R: (col(R, "#F0B414", "#3D5C93"), trait(R, [(150, 268), (150, 352)], 2.4, "#DB9A12", lisse=False), boutons(R, (158,), (284, 306, 328), "#3A3F55", 3.8))),
    "photographe": dict(haut="#5E6785", bas="#7C6A55", chaussures="#4A4238", plus=lambda R: (gilet(R, "#CDB98F"), poches(R, "#CDB98F", 300), trait(R, [(121, 243), (189, 336)], 6.0, "#3E465A", lisse=False))),
    "conducteur": dict(haut="#5A6478", bas="#3E465A", chaussures="#2B2E3E", chapeau="casquette-train", plus=lambda R: (flat(R, R.mask([(134, 238), (166, 238), (150, 284)]), "#FBFBFA"), cravate(R, "#D9483F"), deux(lambda cote, g: Q(R, [g(150, 290), g(131, 238), g(119, 246), g(134, 272)], "#5A6478", puff=4, lw=1.5)), boutons(R, (143,), (304, 324), "#E8ECF2"))),
    "apiculteur": dict(haut="#F4EEDD", bas="#F4EEDD", bottes="#C9A66B", gants="#E0C68E", chapeau="voile", plus=lambda R: (trait(R, [(150, 262), (150, 352)], 2.4, "#C9BFA3", lisse=False), poches(R, "#F4EEDD", 300))),
    "architecte": dict(haut="#3F4A66", bas="#8A92A6", chaussures="#4A4238", chapeau="casque-blanc", plus=lambda R: (Q(R, catmull([(126, 236), (150, 242), (174, 236), (176, 250), (150, 258), (124, 250)], n=8), "#3F4A66", puff=5), blouse(R, "#B9A184", "#8C7657", "#3F4A66", bas=352))),
    "couturier": dict(haut="#9B7BD0", bas="#5B4C82", chaussures="#C8484C", plus=lambda R: (col(R, "#F4F0FA"), metre(R), Q(R, rrect(128, 314, 44, 22, 6), "#8666BE", puff=3, lw=1.4, shadow=False))),
    "electricien": dict(haut="#2F7FA8", bas="#2F7FA8", chaussures="#4A4238", gants="#F28A2E", poignets="#FFD23F", plus=lambda R: (col(R, "#FFD23F", "#E8ECF2"), Q(R, [(156, 272), (138, 299), (149, 299), (142, 321), (166, 291), (154, 291), (163, 272)], "#FFD23F", puff=3, lw=1.6, shadow=False), ceinture(R, "#8A5A32"))),
    "fleuriste": dict(haut="#FBE7EE", manches="courtes", bas="#7088B8", chaussures="#8A5A42", plus=lambda R: tablier(R, "#6FB08A", "#3F7F5C")),
    "chercheur": dict(haut="#E98F6B", bras="#FBFBFA", bas="#59627C", chaussures="#4A4238", gants="#8E7CC8", chapeau="lunettes", plus=lambda R: blouse(R, "#FBFBFA", "#C9CEDA", "#E98F6B", ouverte=False)),
    "bibliothecaire": dict(haut="#D98A4E", bras="#D98A4E", bas="#6B4F6E", chaussures="#5B4032", plus=lambda R: (col(R, "#FFF6E3"), [trait(R, [(104, y), (196, y)], 2.6, "#F6D9A8") for y in (296, 306)], boutons(R, (150,), (280, 318, 334), "#FFF6E3"))),
    "archeologue": dict(haut="#D9C08C", manches="courtes", bas="#A98A56", bottes="#6B4A30", chapeau="chapeau-brousse", plus=lambda R: (poches(R, "#D9C08C"), foulard(R, "#D9583F"), ceinture(R, "#6B4A30", OR))),
    "astronaute": dict(haut="#F2F4F8", bas="#F2F4F8", bottes="#C6CDD7", gants="#C6CDD7", chapeau="casque-astronaute", poignets="#E2564A", plus=lambda R: (Q(R, rrect(122, 280, 56, 38, 8), "#D5DBE4", puff=5, lw=1.5), boutons(R, (134,), (292,), "#E2564A", 5), boutons(R, (150,), (292,), "#F2BE45", 5), boutons(R, (166,), (292,), "#4FAE6A", 5), Q(R, rrect(130, 302, 40, 9, 3), "#3D8BEA", puff=2, lw=1.1, shadow=False), Q(R, catmull([(118, 236), (150, 246), (182, 236), (186, 252), (150, 264), (114, 252)], n=8), "#C6CDD7", puff=6, spec=0.4))),
    "ambulancier": dict(haut="#F4F6FA", manches="courtes", bas="#2F4A86", chaussures="#2B2E3E", gants="#7FC4E8", plus=lambda R: (bandes(R, torse(R), (292, 304), "#3D7BD0", 8), col(R, "#2F4A86", "#F4F6FA"), poches(R, "#2F4A86", 372 if False else 268))),
    "volcanologue": dict(haut="#C6CDD7", bas="#C6CDD7", bottes="#5A6478", gants="#97A1B1", chapeau="casque-argent", plus=lambda R: (trait(R, [(150, 256), (150, 352)], 2.6, "#97A1B1", lisse=False), Q(R, catmull([(120, 238), (150, 250), (180, 238), (184, 254), (150, 268), (116, 254)], n=8), "#EEF2F6", puff=6, spec=0.5), poches(R, "#C6CDD7", 296))),
}
# chaque personne : (peau, cheveux, coiffure, le reste). Femme, puis homme.
GENS = {
    "boulanger": (("doree", "chatain", "queue", dict(cils=1)), ("brune", "noir", "court", dict(barbe=1))),
    "pompier": (("claire", "roux", "queue", dict(cils=1)), ("foncee", "noir", "court", {})),
    "eboueur": (("brune", "noir", "tresses", dict(cils=1)), ("claire", "blond", "court", dict(barbe=1))),
    "facteur": (("foncee", "noir", "boucles", dict(cils=1, boucle=1)), ("doree", "gris", "court", dict(moustache=1, age=1))),
    "docteur": (("mate", "noir", "carre", dict(cils=1)), ("brune", "noir", "court", dict(lunettes=1))),
    "maitre": (("claire", "blond", "carre", dict(cils=1, lunettes="#C8484C")), ("doree", "brun", "raie", dict(barbe=1, lunettes=1))),
    "cuisinier": (("brune", "noir", "chignon", dict(cils=1)), ("claire", "brun", "court", dict(moustache=1))),
    "agriculteur": (("claire", "chatain", "tresses", dict(cils=1)), ("mate", "gris", "court", dict(age=1, barbe=1))),
    "coiffeur": (("foncee", "roux", "afro", dict(cils=1, boucle=1)), ("doree", "noir", "raie", {})),
    "macon": (("doree", "brun", "carre", dict(cils=1)), ("mate", "noir", "court", dict(moustache=1))),
    "policier": (("mate", "brun", "queue", dict(cils=1)), ("claire", "roux", "court", {})),
    "pilote": (("claire", "gris", "carre", dict(cils=1, age=1)), ("foncee", "noir", "court", dict(barbe=1))),
    "veterinaire": (("claire", "roux", "carre", dict(cils=1)), ("mate", "noir", "boucles", {})),
    "dentiste": (("brune", "noir", "court", dict(cils=1, boucle=1)), ("doree", "blanc", "court", dict(age=1, lunettes=1))),
    "jardinier": (("doree", "blanc", "carre", dict(cils=1, age=1)), ("brune", "noir", "court", dict(barbe=1))),
    "mecanicien": (("foncee", "noir", "queue", dict(cils=1)), ("claire", "chatain", "court", {})),
    "plombier": (("claire", "brun", "frange", dict(cils=1)), ("foncee", "noir", "locks", {})),
    "menuisier": (("mate", "chatain", "queue", dict(cils=1)), ("claire", "blanc", "degarni", dict(barbe=1, age=1, lunettes=1))),
    "peintre": (("foncee", "noir", "carre", dict(cils=1)), ("doree", "blond", "court", {})),
    "pecheur": (("doree", "noir", "tresses", dict(cils=1)), ("claire", "blanc", "court", dict(barbe=1, age=1))),
    "photographe": (("mate", "noir", "frange", dict(cils=1)), ("claire", "roux", "court", dict(barbe=1))),
    "conducteur": (("brune", "noir", "carre", dict(cils=1, lunettes=1)), ("mate", "brun", "court", {})),
    "apiculteur": (("claire", "gris", "carre", dict(cils=1, age=1)), ("doree", "chatain", "court", dict(barbe=1))),
    "architecte": (("doree", "noir", "long", dict(cils=1, lunettes=1)), ("brune", "noir", "court", dict(lunettes="#3D7BD0"))),
    "couturier": (("claire", "blanc", "chignon", dict(cils=1, age=1, lunettes=1)), ("foncee", "noir", "boucles", {})),
    "electricien": (("mate", "roux", "court", dict(cils=1)), ("claire", "brun", "court", dict(lunettes=1))),
    "fleuriste": (("brune", "noir", "long", dict(cils=1, boucle=1)), ("claire", "chatain", "boucles", dict(barbe=1))),
    "chercheur": (("doree", "noir", "queue", dict(cils=1)), ("mate", "gris", "raie", dict(age=1))),
    "bibliothecaire": (("foncee", "gris", "chignon", dict(cils=1, lunettes=1, age=1)), ("doree", "noir", "frange", dict(lunettes=1))),
    "archeologue": (("claire", "blond", "tresses", dict(cils=1)), ("brune", "noir", "court", dict(barbe=1, lunettes=1))),
    "astronaute": (("brune", "noir", "boucles", dict(cils=1)), ("claire", "blond", "court", {})),
    "ambulancier": (("doree", "chatain", "chignon", dict(cils=1)), ("foncee", "noir", "court", dict(barbe=1))),
    "volcanologue": (("mate", "noir", "court", dict(cils=1)), ("claire", "roux", "court", dict(barbe=1))),
}
METIERS = list(GENS)
CIVILS = {
    "maman": (dict(haut="#F2A65A", manches="longues", bas="#5B7DB3", chaussures="#8A5A42", plus=lambda R: (Q(R, catmull([(128, 238), (150, 254), (172, 238), (176, 250), (150, 268), (124, 250)], n=8), "#E58A3C", puff=4, lw=1.4), trait(R, [(104, 330), (196, 330)], 2.0, "#D9823A"))), ("doree", "brun", "long", dict(cils=1))),
    "papa": (dict(haut="#5FA8A0", manches="longues", bas="#6B5B4B", chaussures="#4A4238", plus=lambda R: (col(R, "#F4F6FA"), boutons(R, (150,), (274, 292, 310), "#F4F6FA"))), ("brune", "noir", "court", dict(barbe=1))),
    "mamie": (dict(haut="#B79BE8", manches="longues", bas="#6E5A93", chaussures="#5B4032", plus=lambda R: (col(R, "#F6EFFD"), boutons(R, (150,), (276, 296, 316), "#F6EFDF"))), ("claire", "blanc", "chignon", dict(cils=1, age=1, lunettes=1))),
    "monsieur": (dict(haut="#8CB4D9", manches="longues", bas="#59627C", chaussures="#4A4238", plus=lambda R: (col(R, "#FFFFFF"), boutons(R, (150,), (276, 296, 316), "#FFFFFF"))), ("mate", "gris", "court", dict(age=1, moustache=1))),
    "vendeuse": (dict(haut="#F4F6FA", manches="courtes", bas="#4A5470", chaussures="#F0F1F4", plus=lambda R: (gilet(R, "#E2564A"), Q(R, rrect(108, 276, 26, 14, 3), "#FFFFFF", puff=2, lw=1.2, shadow=False))), ("foncee", "noir", "carre", dict(cils=1))),
}

def personne(R, metier, genre=0, au_sol=True, sans=(), **plus):
    """Un personnage debout, de face. genre : 0 (une femme) ou 1 (un homme). plus : l'état du visage (yeux fermés, il a mal)."""
    t, (peau, tif, coiffure, reste) = CIVILS[metier] if metier in CIVILS else (TENUES[metier], GENS[metier][genre]); reste = {**reste, **plus}; a = dict(peau=peau, cheveux=tif, coiffure=coiffure, **reste)
    P = repere(CX, TY, K); ch = CHAPEAUX.get(t.get("chapeau"))
    if au_sol: R.cast(R.mask(ellipse(CX + 3, 419, 72, 8)), dx=4, dy=2, blur=5, op=0.26)
    if ch and ch[1]: ch[1](R, P, K)
    if coiffure != "tresses": derriere(R, P, K, coiffure, CHEVEUX[tif])
    jambes(R, t); bras(R, t, peau, sans)
    cou = R.mask(catmull([(135, 216), (165, 216), (167, 240), (174, 252), (150, 260), (126, 252), (133, 240)], n=8)); part(R, cou, PEAUX[peau][0], Mat(puff=8, line_w=1.7, tex=0.55), decal=[(R.mask(ellipse(CX, 228, 22, 8)), PEAUX[peau][1], 3.5)])
    m = torse(R); part(R, m, t["haut"], Mat(puff=12, line_w=1.7, tex=0.8), decal=t["motif"](R, m) if t.get("motif") else None)
    t["plus"](R)
    tete(R, P, K, a, ch[2] if ch else None)
    if ch: ch[0](R, P, K)

# ---------------------------------------------------------------------------- ceux qui ont besoin de secours (niveau 6), sans rien d'effrayant
def tombee(R):
    """Une dame est allongée par terre, les yeux fermés ; sa canne est à côté d'elle."""
    R.cast(R.mask(ellipse(220, 256, 190, 14)), dx=4, dy=3, blur=7, op=0.28)
    R.push(Affine.T(20, 302) @ Affine.R(-90) @ Affine.S(0.92)); personne(R, "mamie", au_sol=False, yeux="fermes"); R.pop()
    c = np.array(stroke_pts([(70, 292), (330, 286), (366, 280), (372, 262), (356, 254)], n=16), float); Q(R, ribbon(c, np.full(len(c), 6.5), closed_caps=False), "#A5713F", puff=5, lw=1.7)
def poitrine(R):
    """Un monsieur a mal : il se tient la poitrine."""
    personne(R, "monsieur", mal=1, sans=(1,))
    m = membre(R, [(196, 266), (206, 304), (160, 296)], [17, 16, 13.5]); part(R, m, "#8CB4D9", Mat(puff=11, line_w=1.7, tex=0.8))
    part(R, m_union(R.mask(ellipse(148, 292, 15, 12, -12)), *[R.mask(ellipse(135, 285 + j * 6.5, 9, 3.9, -10)) for j in range(3)]), PEAUX["mate"][0], Mat(puff=8, line_w=1.7, tex=0.55))
def naissance(R):
    """Une dame va avoir son bébé : son ventre est tout rond."""
    personne(R, "maman", mal=1, sans=(-1, 1))
    v = R.mask(catmull([(104, 296), (118, 268), (150, 260), (182, 268), (196, 296), (190, 334), (150, 350), (110, 334)], n=10)); part(R, v, "#F2A65A", Mat(puff=30, line_w=1.7, tex=0.8))
    for cote, y in ((-1, 324), (1, 282)):
        e, co, p = (CX + cote * 44, 266), (CX + cote * 62, 304), (CX + cote * 26, y); part(R, membre(R, [e, co, p], [17, 15.5, 13]), "#F2A65A", Mat(puff=11, line_w=1.7, tex=0.8))
        part(R, R.mask(ellipse(CX + cote * 18, y, 14, 9.5, cote * 8)), PEAUX["doree"][0], Mat(puff=8, line_w=1.7, tex=0.55))

# ---------------------------------------------------------------------------- les chapeaux seuls : Octave les essaie
CHAPEAU = (320, 260)
def chapeau_seul(nom):
    def d(R):
        P = repere(160, 176, 0.92); f, arr, _ = CHAPEAUX[nom]
        if arr: arr(R, P, 0.92)
        f(R, P, 0.92)
    return d
OCTAVE = (300, 336)
def octave_coiffe(nom=None, expr="content"):
    """Octave de face, tête nue ou avec un chapeau : le même cadre à chaque fois, l'appli change l'image quand le chapeau se pose."""
    def d(R):
        x, y, s = 150, 174, 1.0; P = repere(x, y - 23, 0.8925); f, arr, _ = CHAPEAUX[nom] if nom else (None, None, None)
        R.cast(R.mask(ellipse(x + 3, y + 142, 78, 7)), dx=4, dy=2, blur=5, op=0.22)
        if arr: arr(R, P, 0.8925)
        hotes.octave(R, x, y, s, expr=expr)
        if f: f(R, P, 0.8925)
    return d
ESSAYES = ["toque", "casque-pompier", "casque-chantier", "casquette-police", "casquette-pilote", "chapeau-paille", "voile", "casque-astronaute", "suroit", "casque-argent", "chapeau-brousse", "casquette-train"]

ELEMENTS = {f"metiers/{m}-{'fh'[g]}": dict(cadre=CADRE, dessin=(lambda R, m=m, g=g: personne(R, m, g)), S=1.6) for m in METIERS for g in (0, 1)}
ELEMENTS.update({f"metiers/{c}": dict(cadre=CADRE, dessin=(lambda R, c=c: personne(R, c)), S=1.6) for c in ("maman", "papa", "vendeuse")})
ELEMENTS.update({"metiers/tombee": dict(cadre=(440, 320), dessin=tombee, S=1.5), "metiers/poitrine": dict(cadre=CADRE, dessin=poitrine, S=1.5), "metiers/naissance": dict(cadre=CADRE, dessin=naissance, S=1.5)})
# (le casque de l'astronaute et le voile descendent plus bas que la tête : un cadre plus haut, pour ne rien couper)
ELEMENTS.update({f"metiers/chapeau-{n}": dict(cadre=(320, 372) if n in ("casque-astronaute", "voile") else CHAPEAU, dessin=chapeau_seul(n), S=1.6) for n in ESSAYES})
ELEMENTS.update({"metiers/octave-nu": dict(cadre=OCTAVE, dessin=octave_coiffe(), S=1.6), **{f"metiers/octave-{n}": dict(cadre=OCTAVE, dessin=octave_coiffe(n, "rieur"), S=1.6) for n in ESSAYES}})
