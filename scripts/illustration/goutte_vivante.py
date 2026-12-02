"""Le voyage de la goutte, en scènes vivantes (retours de l'essai, lot E) : l'enfant fait voyager Ploc lui-même.

Deux scènes larges (280 × 160 dans le repère de l'appli, peintes trois fois plus grandes), comme la coupe du volcan :
- la nature (le début de chaque partie) : la montagne enneigée, la vallée et sa rivière, la terre coupée avec l'eau
  cachée dessous (la nappe), la mer. L'enfant fait monter le soleil : la mer chauffe, Ploc s'envole en vapeur et
  devient un nuage ; il touche le nuage : il pleut, Ploc tombe sur la montagne, descend la rivière, revient à la mer ;
- la ville (la fin de chaque partie) : la rivière, la pompe, l'usine d'eau potable, le château d'eau, une maison coupée
  avec son robinet, les égouts sous la rue, la station d'épuration. L'enfant met la pompe en marche, puis ouvre le
  robinet : Ploc fait tout le tour, et revient propre dans la rivière.
Le fond est opaque ; ce qui bouge est un calque du même cadre (le nuage blanc, le nuage de pluie, les reflets chauds de
la mer, le robinet ouvert) ou un petit sujet (Ploc dans ses expressions, la bouffée de vapeur). La pluie, l'eau qui
monte dans le château d'eau, les bulles et le chemin de Ploc sont tracés par l'appli (src/activities/goutte_scene.ts).
"""
import math
import numpy as np
from moteur import *
from personnages import part, flat, INK
import decors as D
from jeux_decouvertes import glacis

K = 3
SCENE = (280 * K, 160 * K)
EAU, EAU_C, EAU_F = "#5BB8E6", "#8FD3F0", "#3F95C4"
PLOC = "#8FD3F0"

# --- la nature (géométrie partagée avec l'appli : src/activities/goutte_scene.ts) ---
SOL_N = 108                                  # le dessus de la vallée
MER_N = (204, 112)                           # la plage commence en x, la surface de la mer en y
# la rivière : un ruisseau qui descend la montagne, puis la rivière le long de la vallée, jusqu'à la mer (chemin de Ploc)
RIVIERE = [(60, 66), (64, 78), (70, 90), (78, 100), (90, 105.6), (120, 106.0), (150, 106.2), (180, 106.4), (200, 106.8), (214, 112.6)]
NUAGE = (82, 24)                             # le milieu du nuage : au-dessus de la source du ruisseau
NAPPE = (126, 146)                           # la nappe : haut et bas de la couche d'eau sous la terre

# --- la ville ---
SOL_V = 112                                  # la rue
RIV_V = 138                                  # la surface de la rivière, en bas
POMPE = (34, SOL_V)                          # le pied de la pompe
USINE = (78, SOL_V)
CHATEAU = (146, 16, 30, 26)                  # la cuve : milieu en x, haut, largeur, hauteur
MAISON = (178, 230)                          # les murs
ROBINET = (206, 84)                          # le bec du robinet
EVIER = (206, 96)
BASSINS = ((233, 254), (259, 277))         # la station d'épuration : le bassin sale, puis le propre (x)
BASSIN_BAS = 133                             # le fond des bassins (ils sont creusés dans la terre)
EAU_BASSIN = SOL_V + 5                       # la surface de l'eau dans les bassins
PASSAGE = SOL_V + 12                         # le tuyau entre les deux bassins
EGOUT = SOL_V + 16                           # les égouts, sous la rue


def _k(pts):
    return np.array([(x * K, y * K) for x, y in pts], float)


def _ruban(R, pts, w0, w1, n=8):
    c = catmull(_k(pts), closed=False, n=n)
    larg = np.linspace(w0, w1, len(c)) * K / 2
    return R.mask(ribbon(c, larg)), c, larg


def _nuage_forme(R, x, y, s=1.0):
    blobs = [(0, 0, 11), (13, -5, 12.5), (27, -1, 10), (37, 4, 7), (-12, 4, 8), (16, 5, 10), (4, 7, 8)]
    m = m_union(*[R.mask(_k([(x - 13 * s + bx * s + math.cos(t) * br * s, y + by * s + math.sin(t) * br * s * 0.92)
                             for t in np.linspace(0, 2 * math.pi, 30, endpoint=False)])) for bx, by, br in blobs])
    m = m_fuse(m, 2.2 * R.S)
    return m_sub(m, R.mask(_k([(x - 40 * s, y + 9.5 * s), (x + 60 * s, y + 9.5 * s), (x + 60 * s, y + 30 * s), (x - 40 * s, y + 30 * s)])))


def _arbre(R, x, y, s=1.0, c="#4FA35A"):
    part(R, R.mask(_k([(x - 0.8 * s, y), (x + 0.8 * s, y), (x + 0.8 * s, y - 3.4 * s), (x - 0.8 * s, y - 3.4 * s)])), "#8D6E4C", Mat(puff=1, line_w=0.9), shadow=False)
    part(R, R.mask(_k(ellipse(x, y - 6.6 * s, 4.4 * s, 5.2 * s))), c, Mat(puff=4, line_w=1.1, tex=0.8, spec=0.05), shadow=False)


def _ciel(R, halo=(236, 60)):
    R.vgradient([(0, "#9FD6EE"), (0.42, "#CFECF4"), (0.66, "#F1EEDD"), (1, "#F1EEDD")])
    yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / R.S
    h = np.exp(-(np.sqrt((xx - halo[0] * K) ** 2 + (yy - halo[1] * K) ** 2) / (110 * K)) ** 2)[..., None]
    R.img = R.img + h * L("#FFF1D6") * 0.28


# ---------------------------------------------------------------------------- Ploc
def ploc(R, x, y, r=7.0, expr="content"):
    """Ploc, la goutte d'eau : pointe en haut, un reflet, deux yeux, des joues roses. (x, y) : le milieu du corps rond."""
    corps = R.mask(_k(catmull([(x, y - 2.1 * r), (x + 0.55 * r, y - 1.15 * r), (x + r, y + 0.05 * r), (x + 0.78 * r, y + 0.78 * r),
                               (x, y + r), (x - 0.78 * r, y + 0.78 * r), (x - r, y + 0.05 * r), (x - 0.55 * r, y - 1.15 * r)], n=8)))
    def alb(xx, yy, base):
        t = np.clip((yy / K - (y - 2 * r)) / (3 * r), 0, 1)[..., None]
        return mix(L("#B8E6F7"), L("#5DB4E2"), t)
    part(R, corps, PLOC, Mat(puff=5, spec=0.55, shin=36, line_w=1.3), albedo=alb, shadow=False,
         decal=[(R.line_mask(_k([(x - 0.62 * r, y - 0.55 * r), (x - 0.72 * r, y + 0.05 * r), (x - 0.58 * r, y + 0.5 * r)]), 0.34 * r * K), "#FFFFFF", 0.6)])
    ex, ey, er = 0.3 * r, -0.05 * r, 0.14 * r
    for sx in (-1, 1):
        if expr == "cligne":
            flat(R, R.line_mask(_k([(x + sx * ex - er, y + ey), (x + sx * ex, y + ey - er * 0.8), (x + sx * ex + er, y + ey)]), 0.09 * r * K), INK)
        else:
            flat(R, R.mask(_k(ellipse(x + sx * ex, y + ey, er, er * 1.15))), INK)
            flat(R, R.mask(_k(ellipse(x + sx * ex + er * 0.35, y + ey - er * 0.4, er * 0.36, er * 0.36))), "#FFFFFF")
        flat(R, R.mask(_k(ellipse(x + sx * 0.52 * r, y + 0.32 * r, 0.14 * r, 0.1 * r))), "#FF9DB0")
    if expr == "waouh":
        bouche = R.mask(_k(ellipse(x, y + 0.42 * r, 0.16 * r, 0.2 * r)))
        part(R, bouche, "#C9506A", Mat(puff=2, line_w=0.8), shadow=False)
    else:
        flat(R, R.line_mask(_k([(x - 0.2 * r, y + 0.34 * r), (x, y + 0.48 * r), (x + 0.2 * r, y + 0.34 * r)]), 0.08 * r * K), INK)


PLOC_CADRE = (24 * K, 30 * K)                # un petit sujet : Ploc au milieu, (12, 18) en unités du cadre
def ploc_sujet(expr):
    return lambda R: ploc(R, 12, 18, 7.0, expr)


# ---------------------------------------------------------------------------- la nature
def nature_fond(R):
    _ciel(R)
    for nx, ny, ns in ((30, 20, 0.5), (250, 26, 0.4)):   # de petits nuages au loin
        part(R, _nuage_forme(R, nx, ny, ns), "#FFFFFF", Mat(puff=8, line=False, tex=0.3), shadow=False)
    # au loin, des collines bleutées
    loin = R.mask(_k([(0, 84), (30, 74), (64, 80), (96, 70), (140, 78), (176, 72), (214, 84), (240, 92), (280, 92), (280, 112), (0, 112)]))
    R.paint(loin, "#A9C9C6", Mat(puff=3, line=False, tex=0.3), haze=0.4)
    # la montagne, à gauche, et sa neige
    mont = R.mask(_k([(-6, 108), (14, 70), (34, 42), (48, 26), (56, 24), (66, 32), (84, 54), (102, 80), (120, 108)]))
    def alb_mont(x, y, base):
        t = np.clip((y / K - 24) / 84, 0, 1)[..., None]
        return mix(L("#9C8E86"), L("#7E9A6C"), t ** 1.2)
    part(R, mont, "#8E8A80", Mat(puff=8, profile="pillow", line_w=1.6, tex=1.0), albedo=alb_mont)
    neige = m_clip(R.mask(_k([(30, 48), (40, 34), (48, 26), (56, 24), (66, 32), (74, 42), (68, 46), (60, 41), (52, 47), (44, 43), (36, 50)])), mont)
    part(R, neige, "#FFFFFF", Mat(puff=5, line_w=1.1, tex=0.4, spec=0.1), shadow=False)
    mont2 = R.mask(_k([(78, 108), (98, 72), (110, 56), (118, 52), (128, 60), (146, 84), (164, 108)]))
    part(R, mont2, "#97A08A", Mat(puff=6, profile="pillow", line_w=1.4, tex=1.0), haze=0.12)
    part(R, m_clip(R.mask(_k([(104, 64), (110, 56), (118, 52), (128, 60), (122, 64), (116, 60), (110, 66)])), mont2), "#FFFFFF", Mat(puff=4, line_w=1.0, tex=0.4), shadow=False)
    # la terre coupée : des couches, et l'eau cachée dessous (la nappe), à gauche de la mer
    bloc = R.mask(_k([(0, SOL_N), (MER_N[0] + 6, SOL_N + 2), (MER_N[0] + 20, 160), (0, 160)]))
    part(R, bloc, "#C49A6C", Mat(puff=6, profile="pillow", line=False, tex=1.0), shadow=False)
    for (y0, y1, c) in ((108, 114, "#7A5236"), (114, 126, "#C9A374"), (146, 160, "#A27453")):
        bande = R.mask(_k([(0, y0), (280, y0 + 1.5), (280, y1 + 1.5), (0, y1)]))
        part(R, m_clip(bande, bloc), c, Mat(puff=2, profile="pillow", line=False, tex=1.0), shadow=False)
    nappe = m_clip(R.mask(_k([(0, NAPPE[0]), (280, NAPPE[0] + 2), (280, NAPPE[1] + 2), (0, NAPPE[1])])), bloc)
    def alb_nappe(x, y, base):
        t = np.clip((y / K - NAPPE[0]) / 20, 0, 1)[..., None]
        return mix(L("#9AD3EC"), L("#5BA9D6"), t)
    part(R, nappe, "#7CC4E6", Mat(puff=3, profile="pillow", line_w=1.0, tex=0.8), albedo=alb_nappe, shadow=False)
    r = np.random.default_rng(5)
    for x, y in zip(r.uniform(8, 190, 16), r.uniform(128, 144, 16)):   # des cailloux dans l'eau de la nappe
        part(R, R.mask(_k(ellipse(x, y, r.uniform(1.8, 3.2), r.uniform(1.2, 2.0)))), "#B9AE9C", Mat(puff=2, line_w=0.8, tex=0.6), shadow=False)
    # la prairie de la vallée : assez large pour que la rivière coule devant
    pre = R.mask(_k([(0, SOL_N + 0.6), (MER_N[0] + 2, SOL_N + 2.6), (MER_N[0] - 2, SOL_N - 5.4), (150, SOL_N - 7.4), (90, SOL_N - 7.8), (0, SOL_N - 7.2)]))
    part(R, pre, "#7CC062", Mat(puff=3, profile="pillow", line_w=1.2, tex=1.0), shadow=False)
    # la mer, à droite (coupée : on voit sa profondeur)
    sable = R.mask(_k([(MER_N[0] - 8, SOL_N + 1), (MER_N[0] + 10, MER_N[1] - 1), (228, 140), (240, 160), (MER_N[0] + 14, 160)]))
    part(R, sable, "#E8CF9C", Mat(puff=2, profile="pillow", line_w=1.0, tex=1.0), shadow=False)
    eau = R.mask(_k([(MER_N[0] + 4, MER_N[1]), (280, MER_N[1]), (280, 160), (236, 160), (222, 136), (MER_N[0] + 10, MER_N[1] + 3)]))
    def alb_mer(x, y, base):
        t = np.clip((y / K - MER_N[1]) / 46, 0, 1)[..., None]
        return mix(L("#7CC8E8"), L("#2F7FB3"), t)
    part(R, eau, EAU, Mat(puff=4, profile="pillow", line_w=1.2, tex=0.4, spec=0.15), albedo=alb_mer, shadow=False)
    for k_ in range(4):
        y = MER_N[1] + 4 + k_ * 7
        flat(R, R.line_mask(_k([(232 + 7 * k_, y), (240 + 7 * k_, y - 1), (248 + 7 * k_, y)]), 1.6), "#D8F1FA")
    # le ruisseau descend la montagne ; la rivière coule dans la vallée, devant la prairie, jusqu'à la mer
    ruisseau, c, larg = _ruban(R, RIVIERE[:5], 1.6, 3.4)
    part(R, ruisseau, EAU, Mat(puff=2, line_w=1.0, spec=0.3, tex=0.3), shadow=False,
         decal=[(R.mask(ribbon(c, larg * 0.3)), "#BFE8F7", 0.6)])
    lit = R.mask(_k([(84, 104.0), (120, 104.2), (160, 104.4), (200, 104.6), (MER_N[0] + 6, MER_N[1]), (MER_N[0] + 9, MER_N[1] + 1.6),
                     (200, 108.2), (160, 108.0), (120, 107.8), (88, 107.4), (80, 104.6)]))
    def alb_riv(x, y, base):
        t = np.clip((y / K - 104) / 4.5, 0, 1)[..., None]
        return mix(L("#9ED9F0"), L("#4FA8D8"), t)
    part(R, lit, EAU, Mat(puff=2, profile="pillow", line_w=1.1, spec=0.25, tex=0.3), albedo=alb_riv, shadow=False)
    for x in (100, 134, 168, 194):
        flat(R, R.line_mask(_k([(x, 105.6), (x + 6, 105.2), (x + 12, 105.6)]), 1.0), "#D8F1FA")
    # des arbres, des buissons
    for x, y, s in ((96, SOL_N - 6, 1.0), (106, SOL_N - 5.4, 0.8), (160, SOL_N - 5.8, 1.0), (172, SOL_N - 5.2, 0.8), (22, SOL_N - 4, 0.9), (34, SOL_N - 3.6, 0.7)):
        _arbre(R, x, y, s)
    for fx, c_ in ((132, "#FF7F50"), (140, "#FFC145"), (186, "#F6A3C0"), (14, "#FFC145")):
        D.flower(R, fx * K, (SOL_N - 7 if fx > 20 else SOL_N - 3.5) * K, 4.0, c_)


def nuage_blanc(R):
    x, y = NUAGE
    m = _nuage_forme(R, x, y, 1.0)
    part(R, m, "#FFFFFF", Mat(puff=12, line_w=1.3, tex=0.4), shadow=False, decal=[(R.mask(_k(ellipse(x + 6, y + 6, 22, 3.5))), "#DCE8F4", 4.0)])


def nuage_pluie(R):
    x, y = NUAGE
    m = _nuage_forme(R, x, y, 1.06)
    def alb(xx, yy, base):
        t = np.clip((yy / K - (y - 14)) / 24, 0, 1)[..., None]
        return mix(L("#B7C2D2"), L("#7D8AA0"), t)
    part(R, m, "#9AA7BA", Mat(puff=12, line_w=1.4, tex=0.5), albedo=alb, shadow=False)


def mer_chaude(R):
    """Le soleil chauffe la mer : des reflets dorés à sa surface."""
    for k_, (x, w) in enumerate(((216, 10), (234, 14), (254, 12), (226, 8), (246, 10), (266, 8))):
        y = MER_N[1] + 1.5 + (k_ // 3) * 4.5
        flat(R, R.line_mask(_k([(x, y), (x + w / 2, y - 0.8), (x + w, y)]), 2.0), "#FFE9A8")
    glacis(R, R.mask(_k([(MER_N[0] + 6, MER_N[1]), (280, MER_N[1]), (280, MER_N[1] + 10), (MER_N[0] + 12, MER_N[1] + 10)])), "#FFD27A", 0.25, flou=6)


# ---------------------------------------------------------------------------- la ville
def _tuyau(R, pts, larg=3.2, c="#8FA3B5"):
    m = R.line_mask(_k(pts), larg * K, smooth_it=False)
    part(R, m, c, Mat(puff=3, profile="pillow", line_w=1.1, spec=0.25), shadow=False)
    return m


def _batiment(R, x0, x1, y_bas, h, c, toit="#B5683F", fenetres=2):
    mur = R.mask(_k([(x0, y_bas), (x1, y_bas), (x1, y_bas - h), (x0, y_bas - h)]))
    part(R, mur, c, Mat(puff=4, profile="pillow", line_w=1.3, tex=1.0))
    t = R.mask(_k([(x0 - 2, y_bas - h), ((x0 + x1) / 2, y_bas - h - 7), (x1 + 2, y_bas - h)]))
    part(R, t, toit, Mat(puff=4, profile="pillow", line_w=1.2, tex=1.0))
    for i in range(fenetres):
        fx = x0 + (i + 1) * (x1 - x0) / (fenetres + 1)
        part(R, R.mask(_k([(fx - 2.6, y_bas - h * 0.62), (fx + 2.6, y_bas - h * 0.62), (fx + 2.6, y_bas - h * 0.62 + 5), (fx - 2.6, y_bas - h * 0.62 + 5)])),
             "#BFE8F7", Mat(puff=2, line_w=0.9, spec=0.3), shadow=False)
    return mur


def ville_fond(R):
    _ciel(R, halo=(40, 40))
    loin = R.mask(_k([(0, 96), (40, 86), (90, 92), (130, 84), (180, 92), (230, 86), (280, 94), (280, 112), (0, 112)]))
    R.paint(loin, "#AFCBC2", Mat(puff=3, line=False, tex=0.3), haze=0.4)
    for nx, ny, ns in ((54, 24, 0.45), (236, 30, 0.4)):   # de petits nuages
        part(R, _nuage_forme(R, nx, ny, ns), "#FFFFFF", Mat(puff=8, line=False, tex=0.3), shadow=False)
    # au loin, le village sur la colline, derrière la station
    for i, (hx, hb, hw, hh, c, t) in enumerate(((238, 102, 8, 6, "#EFE4D2", "#C98B6A"), (249, 100, 7, 8, "#E8DCCB", "#8FB3B8"),
                                                 (259, 101, 9, 6, "#F2E8D8", "#C98B6A"), (270, 99, 7, 7, "#E6DCCB", "#B5806A"))):
        part(R, R.mask(_k([(hx - hw / 2, hb), (hx + hw / 2, hb), (hx + hw / 2, hb - hh), (hx - hw / 2, hb - hh)])), c, Mat(puff=2, profile="pillow", line_w=0.8, tex=0.8), shadow=False, haze=0.3)
        part(R, R.mask(_k([(hx - hw / 2 - 1, hb - hh), (hx, hb - hh - 4), (hx + hw / 2 + 1, hb - hh)])), t, Mat(puff=2, profile="pillow", line_w=0.8, tex=0.8), shadow=False, haze=0.3)
    for x, y, s in ((232, 104, 0.55), (277, 101, 0.5)):
        _arbre(R, x, y, s, c="#6FA877")
    # la terre coupée, entre la rue et la rivière : les tuyaux passent dedans
    terre = R.mask(_k([(0, SOL_V), (280, SOL_V), (280, RIV_V), (0, RIV_V)]))
    part(R, terre, "#C9A374", Mat(puff=5, profile="pillow", line=False, tex=1.0), shadow=False)
    part(R, R.mask(_k([(0, SOL_V), (280, SOL_V), (280, SOL_V + 4), (0, SOL_V + 4)])), "#7CC062", Mat(puff=2, profile="pillow", line_w=1.0, tex=1.0), shadow=False)
    # la rivière, en bas, de gauche à droite
    riv = R.mask(_k([(0, RIV_V), (280, RIV_V), (280, 160), (0, 160)]))
    def alb_riv(x, y, base):
        t = np.clip((y / K - RIV_V) / 22, 0, 1)[..., None]
        return mix(L("#86CDEA"), L("#3F95C4"), t)
    part(R, riv, EAU, Mat(puff=4, profile="pillow", line_w=1.2, tex=0.4, spec=0.15), albedo=alb_riv, shadow=False)
    for x in (18, 60, 104, 150, 196, 240):
        flat(R, R.line_mask(_k([(x, RIV_V + 6), (x + 7, RIV_V + 5), (x + 14, RIV_V + 6)]), 1.4), "#D8F1FA")
    # la pompe : une petite maison au bord, son tuyau plonge dans la rivière
    px, py = POMPE
    _tuyau(R, [(px - 6, py), (px - 6, RIV_V + 10)])
    _batiment(R, px - 12, px + 12, py, 18, "#E6DCCB", toit="#3F8F9A", fenetres=1)
    # l'usine d'eau potable : un bâtiment, et sa cuve d'eau claire
    ux, uy = USINE
    _batiment(R, ux - 18, ux + 18, uy, 26, "#EDE5D6", toit="#3F8F9A", fenetres=3)
    cuve = R.mask(_k(ellipse(ux + 28, uy - 7, 8, 7)))
    part(R, cuve, "#9FDBF2", Mat(puff=4, line_w=1.2, spec=0.35))
    # les tuyaux de l'eau propre (bleus) : la pompe → l'usine → le château d'eau → la maison
    _tuyau(R, [(px + 12, py - 6), (ux - 18, uy - 6)])
    _tuyau(R, [(ux + 28, uy + 1), (ux + 28, SOL_V + 9), (CHATEAU[0] - 3, SOL_V + 9)], c="#7FB3D6")
    _tuyau(R, [(CHATEAU[0] + 3, SOL_V + 9), (EVIER[0] - 14, SOL_V + 9), (EVIER[0] - 14, SOL_V)], c="#7FB3D6")
    # le château d'eau, sur sa colline
    cx, ch, cl, chh = CHATEAU
    colline = R.mask(_k([(112, SOL_V + 0.5), (130, SOL_V - 10), (162, SOL_V - 10), (176, SOL_V + 0.5)]))
    part(R, colline, "#86C46A", Mat(puff=5, profile="pillow", line_w=1.2, tex=1.0), shadow=False)
    pied = R.mask(_k([(cx - 4, SOL_V - 9), (cx + 4, SOL_V - 9), (cx + 3, ch + chh), (cx - 3, ch + chh)]))
    part(R, pied, "#D9D3C7", Mat(puff=4, profile="pillow", line_w=1.3, tex=1.0))
    _tuyau(R, [(cx, SOL_V + 9), (cx, ch + chh)], larg=2.6, c="#7FB3D6")
    cuve_c = R.mask(_k(rrect(cx - cl / 2, ch, cl, chh, 5)))
    part(R, cuve_c, "#F2EEE6", Mat(puff=6, profile="pillow", line_w=1.6, tex=1.0))
    # l'intérieur de la cuve, vide : l'appli y fait monter l'eau
    part(R, R.mask(_k(rrect(cx - cl / 2 + 3, ch + 4, cl - 6, chh - 7, 3))), "#E3EEF3", Mat(puff=2, line_w=0.9), shadow=False)
    part(R, R.mask(_k([(cx - cl / 2 - 2, ch), (cx, ch - 7), (cx + cl / 2 + 2, ch)])), "#3F8F9A", Mat(puff=4, profile="pillow", line_w=1.2))
    # la maison, coupée : une pièce, l'évier et son robinet ; dessous, le tuyau de l'évier descend aux égouts
    x0, x1 = MAISON
    mur = R.mask(_k([(x0, SOL_V), (x1, SOL_V), (x1, 70), (x0, 70)]))
    part(R, mur, "#F6E7CF", Mat(puff=4, profile="pillow", line_w=1.4, tex=1.0))
    part(R, R.mask(_k([(x0 + 3, SOL_V - 1), (x1 - 3, SOL_V - 1), (x1 - 3, 74), (x0 + 3, 74)])), "#FBF3E4", Mat(puff=2, line_w=0.8, tex=0.6), shadow=False)
    toit = R.mask(_k([(x0 - 4, 70), ((x0 + x1) / 2, 52), (x1 + 4, 70)]))
    part(R, toit, "#C2603E", Mat(puff=5, profile="pillow", line_w=1.3, tex=1.0))
    # une fenêtre, et le tuyau de l'eau propre qui monte jusqu'au robinet (on le voit : la maison est coupée)
    part(R, R.mask(_k(rrect(x1 - 18, 77, 13, 12, 1.5))), "#F2EEE6", Mat(puff=3, profile="pillow", line_w=1.1, tex=0.8))
    part(R, R.mask(_k(rrect(x1 - 16.4, 78.6, 9.8, 8.8, 1))), "#BFE8F7", Mat(puff=2, line_w=0.8, spec=0.35), shadow=False)
    flat(R, R.line_mask(_k([(x1 - 11.5, 78.8), (x1 - 11.5, 87.2)]), 0.9), "#F2EEE6")
    _tuyau(R, [(EVIER[0] - 14, SOL_V + 1), (EVIER[0] - 14, ROBINET[1] - 4), (ROBINET[0] - 3, ROBINET[1] - 4)], c="#7FB3D6")
    ex, ey = EVIER
    meuble = R.mask(_k([(ex - 12, ey + 2), (ex + 12, ey + 2), (ex + 12, SOL_V - 1), (ex - 12, SOL_V - 1)]))
    part(R, meuble, "#C9A374", Mat(puff=3, profile="pillow", line_w=1.1, tex=1.0), shadow=False)
    evier = R.mask(_k([(ex - 11, ey - 3), (ex + 11, ey - 3), (ex + 8, ey + 3), (ex - 8, ey + 3)]))
    part(R, evier, "#DDE4EA", Mat(puff=3, line_w=1.1, spec=0.35), shadow=False)
    # le robinet, fermé (l'appli pose le robinet ouvert par-dessus)
    rx, ry = ROBINET
    _tuyau(R, [(rx - 3, ry - 4), (rx + 1, ry - 4), (rx + 1, ry - 1)], larg=2.2, c="#B8C4CF")
    part(R, R.mask(_k(ellipse(rx - 3, ry - 7, 2.2, 1.2))), "#E8504A", Mat(puff=2, line_w=0.9), shadow=False)
    # le tuyau de l'évier, puis les égouts (gris), sous la rue, jusqu'à la station
    _tuyau(R, [(ex, ey + 3), (ex, EGOUT), (BASSINS[0][0] + 1, EGOUT)], larg=3.6, c="#9C9488")
    # la station d'épuration, coupée dans la terre : le bassin de l'eau sale (on la brasse, des bulles montent), puis le
    # bassin de l'eau propre ; un tuyau entre les deux, et la sortie dans la rivière
    haut, bas_ = SOL_V - 3, BASSIN_BAS
    for (x0, x1), eau_c, eau_f in ((BASSINS[0], "#B3A577", "#8C7C52"), (BASSINS[1], "#9ED9F0", "#4FA8D8")):
        paroi = m_sub(R.mask(_k([(x0 - 2.2, haut), (x1 + 2.2, haut), (x1 + 2.2, bas_ + 2.2), (x0 - 2.2, bas_ + 2.2)])),
                      R.mask(_k([(x0, haut - 1), (x1, haut - 1), (x1, bas_), (x0, bas_)])))
        part(R, paroi, "#BDB6A8", Mat(puff=3, profile="pillow", line_w=1.3, tex=1.0))
        part(R, R.mask(_k([(x0, haut), (x1, haut), (x1, EAU_BASSIN), (x0, EAU_BASSIN)])), "#E2DCD0", Mat(puff=2, line=False, tex=0.8), shadow=False)
        def alb(xx, yy, base, c0=eau_c, c1=eau_f):
            t = np.clip((yy / K - EAU_BASSIN) / (bas_ - EAU_BASSIN), 0, 1)[..., None]
            return mix(L(c0), L(c1), t)
        part(R, R.mask(_k([(x0, EAU_BASSIN), (x1, EAU_BASSIN), (x1, bas_), (x0, bas_)])), eau_c, Mat(puff=2, profile="pillow", line_w=0.9, spec=0.3, tex=0.5),
             albedo=alb, shadow=False)
    # dans l'eau sale : des taches et des petits déchets ; au-dessus, le brasseur sur sa passerelle
    (s0, s1), (p0, p1) = BASSINS
    rr = np.random.default_rng(9)
    for x, y in zip(rr.uniform(s0 + 3, s1 - 3, 7), rr.uniform(EAU_BASSIN + 3, bas_ - 3, 7)):
        part(R, R.mask(_k(ellipse(x, y, rr.uniform(1.0, 1.8), rr.uniform(0.7, 1.2)))), "#7A6A45", Mat(puff=1, line=False, tex=0.6), shadow=False)
    sm = (s0 + s1) / 2
    part(R, R.mask(_k([(s0 - 3, haut - 2.6), (s1 + 3, haut - 2.6), (s1 + 3, haut - 0.6), (s0 - 3, haut - 0.6)])), "#8FA3B5", Mat(puff=2, profile="pillow", line_w=1.0, spec=0.3))
    part(R, R.mask(_k(rrect(sm - 3.4, haut - 8, 6.8, 5.6, 1.5))), "#3F8F9A", Mat(puff=3, profile="pillow", line_w=1.1, spec=0.2))
    _tuyau(R, [(sm, haut - 2.4), (sm, bas_ - 6)], larg=1.6, c="#8FA3B5")
    part(R, R.mask(_k([(sm - 5, bas_ - 7.4), (sm + 5, bas_ - 7.4), (sm + 5, bas_ - 5.4), (sm - 5, bas_ - 5.4)])), "#8FA3B5", Mat(puff=2, line_w=0.9))
    # le tuyau entre les bassins, et la sortie de l'eau propre dans la rivière
    _tuyau(R, [(s1 + 1, PASSAGE), (p0 - 1, PASSAGE)], larg=3.0, c="#9C9488")
    pm = (p0 + p1) / 2
    _tuyau(R, [(pm, bas_ + 1.5), (pm, RIV_V + 3)], larg=3.0, c="#7FB3D6")
    # des étincelles sur l'eau propre
    for x, y in ((p0 + 4, EAU_BASSIN + 3), (p1 - 4, EAU_BASSIN + 6)):
        for ang in (0, math.pi / 2):
            flat(R, R.line_mask(_k([(x - 1.6 * math.cos(ang), y - 1.6 * math.sin(ang)), (x + 1.6 * math.cos(ang), y + 1.6 * math.sin(ang))]), 1.0), "#FFFFFF")
    for x, y, s in ((126, SOL_V - 9, 0.8), (170, SOL_V - 1, 0.8), (6, SOL_V - 0.5, 0.9), (53, SOL_V - 0.5, 0.75)):
        _arbre(R, x, y, s)
    # sur l'usine, une grande goutte bleue : ici, on rend l'eau bonne à boire
    gx, gy = USINE[0], USINE[1] - 34
    part(R, R.mask(_k(catmull([(gx, gy - 5.5), (gx + 2.6, gy - 1), (gx + 3.4, gy + 1.6), (gx, gy + 4), (gx - 3.4, gy + 1.6), (gx - 2.6, gy - 1)], n=8))),
         EAU, Mat(puff=3, line_w=1.0, spec=0.5), shadow=False)


def robinet_ouvert(R):
    """Le robinet ouvert : la poignée tournée, et l'eau qui coule dans l'évier."""
    rx, ry = ROBINET
    part(R, R.mask(_k(ellipse(rx - 3, ry - 7, 1.2, 2.2))), "#E8504A", Mat(puff=2, line_w=0.9), shadow=False)
    filet = R.mask(_k([(rx + 0.2, ry - 0.6), (rx + 1.8, ry - 0.6), (rx + 2.2, EVIER[1] - 1.5), (rx - 0.2, EVIER[1] - 1.5)]))
    part(R, filet, EAU_C, Mat(puff=2, line_w=0.7, spec=0.6), shadow=False)
    part(R, R.mask(_k(ellipse(rx + 1, EVIER[1] - 1.4, 4.5, 1.2))), "#BFE8F7", Mat(puff=2, line_w=0.7, spec=0.4), shadow=False)


ELEMENTS = {
    "goutte-vivante/nature-fond": dict(cadre=SCENE, dessin=nature_fond, opaque=True, infos={"echelle": K}),
    "goutte-vivante/nuage": dict(cadre=SCENE, dessin=nuage_blanc),
    "goutte-vivante/nuage-pluie": dict(cadre=SCENE, dessin=nuage_pluie),
    "goutte-vivante/mer-chaude": dict(cadre=SCENE, dessin=mer_chaude),
    "goutte-vivante/ville-fond": dict(cadre=SCENE, dessin=ville_fond, opaque=True, infos={"echelle": K}),
    "goutte-vivante/robinet-ouvert": dict(cadre=SCENE, dessin=robinet_ouvert),
    **{f"goutte-vivante/ploc-{e}": dict(cadre=PLOC_CADRE, dessin=ploc_sujet(e), points={"milieu": (12 * K, 18 * K)}) for e in ("content", "waouh", "cligne")},
}
