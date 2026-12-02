"""Objets des jeux de l'île des Découvertes, dessinés pour Archipel 2 (livraison 4), mêmes matières que le marché :
- « Flotte ou coule ? » : le bassin de verre d'Octave, en deux couches (le fond : l'eau, le sable, les plantes ; le
  devant : les bords de verre, le socle en bois, un voile d'eau très léger et les reflets), entre lesquelles l'appli
  fait tomber les objets de l'imagier ; et les deux réponses (« il flotte », « il coule ») en petites vignettes ;
- « Le grand tri » : les poubelles à roulettes (jaune, bleue, verte, blanche, marron, grise) et le composteur, chacune
  en deux calques du même cadre : le corps avec son étiquette, et le couvercle, que l'appli soulève ;
Le volcan coupé en deux de la livraison 4 est devenu la coupe vivante du lot D (volcan_vivant.py)."""
import math
import numpy as np
import cv2
from moteur import *
from personnages import part, flat, leaf, INK
import decors as D

def glacis(R, m, c, op, flou=0.0):
    """Voile translucide (verre, eau, reflet) : la couleur c, à l'opacité op, par-dessus ce qui est déjà peint.
    Rendu sur noir puis sur blanc, il donne une transparence partielle dans l'image finale."""
    a = m.to((0, 0, R.w, R.h))
    if flou:
        a = cv2.GaussianBlur(a, (0, 0), flou * R.S)
    a = (a * op)[..., None]
    R.img = R.img * (1 - a) + L(c) * a

BOIS, BOIS_D, BOIS_L = "#C98B55", "#9C6A3F", "#E2B07A"

# ---------------------------------------------------------------------------- le bassin de verre (« Flotte ou coule ? »)
BASSIN = (600, 300)
EAU_Y = 132          # la ligne d'eau, à 44 % de la hauteur : l'appli pose les objets qui flottent dessus
SABLE_Y = 240        # le dessus du sable, à 80 % : les objets qui coulent s'y posent
_DEHORS = (10, 10, 580, 264, 24)     # le bassin, bords de verre compris
_DEDANS = (24, 20, 552, 250, 14)     # l'intérieur, vu à travers la vitre de devant
_SOCLE = (4, 256, 592, 36, 12)

def _vague(y, x0, x1, amp=2.4, n=9, phase=0.0):
    return [(x0 + (x1 - x0) * k / (n * 4), y + amp * math.sin(phase + k * math.pi / 2)) for k in range(n * 4 + 1)]

def bassin_fond(R):
    W, H = BASSIN
    # l'ombre du bassin, posé sur la table
    R.cast(R.mask(rrect(26, 270, W - 52, 20, 10)), 0, 3, 8, 0.30)
    dedans = R.mask(rrect(*_DEDANS))
    # la vitre du fond, au-dessus de l'eau : un aqua très pâle
    def alb_air(x, y, base):
        t = np.clip((y - 20) / (EAU_Y - 20), 0, 1)[..., None]
        return mix(L("#F7FCFC"), L("#E2F2F3"), t)
    part(R, dedans, "#EEF8F8", Mat(puff=3, profile="pillow", line=False, tex=0.2), albedo=alb_air, shadow=False)
    # l'eau, plus profonde vers le bas, avec des rais de lumière
    eau = m_clip(R.mask(np.array(_vague(EAU_Y, 0, W, 1.6) + [(W, H), (0, H)], float)), dedans)
    def alb_eau(x, y, base):
        t = np.clip((y - EAU_Y) / (SABLE_Y - EAU_Y), 0, 1)[..., None]
        return mix(L("#9FDCE8"), L("#4C9FC0"), t ** 0.9)
    rais = m_union(*[R.mask(np.array([(x, EAU_Y), (x + 26, EAU_Y), (x + 96, SABLE_Y), (x + 58, SABLE_Y)], float)) for x in (130, 250, 372, 470)])
    part(R, eau, "#7CC3DA", Mat(puff=2, profile="pillow", line=False, tex=0.3), albedo=alb_eau,
         decal=[(m_clip(rais, eau), "#CDEFF5", 9.0)], shadow=False)
    # le sable du fond, ondulé, piqué de grains
    sable = m_clip(R.mask(np.array(_vague(SABLE_Y, 0, W, 3.2, n=6, phase=1.0) + [(W, H), (0, H)], float)), dedans)
    r = np.random.default_rng(5)
    grains = m_union(*[R.mask(circle(x, y, 1.3)) for x, y in zip(r.uniform(30, W - 30, 70), r.uniform(SABLE_Y + 4, 262, 70))])
    part(R, sable, "#E8D3A2", Mat(puff=4, profile="pillow", line_w=1.2, tex=0.9), decal=[(grains, "#C9AE78", 0.3)], shadow=False)
    # galets de couleur, à demi enfouis
    for x, y, rx, ry, c in ((118, 250, 13, 8, "#9AA3B5"), (140, 254, 8, 5, "#E8A27E"), (300, 252, 10, 6, "#C8B8E8"),
                            (330, 255, 7, 4.5, "#9AA3B5"), (436, 251, 12, 7, "#B5C99A"), (462, 256, 8, 5, "#E8C27E")):
        g = R.mask(ellipse(x, y, rx, ry))
        part(R, g, c, Mat(puff=4, line_w=1.1, spec=0.25, shin=30, tex=0.4), decal=[(R.mask(ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.35, ry * 0.3)), "#FFFFFF", 1.5)])
    # un coquillage
    cx, cy = 512, 252
    coq = R.mask(catmull([(cx - 14, cy + 4), (cx - 12, cy - 8), (cx, cy - 14), (cx + 12, cy - 8), (cx + 14, cy + 4), (cx, cy + 6)], n=8))
    stries = m_union(*[R.line_mask([(cx, cy + 5), (cx + 15 * math.cos(a), cy + 5 - 17 * math.sin(a))], 1.0, smooth_it=False) for a in np.linspace(0.35, 2.8, 6)])
    part(R, coq, "#FFE3D2", Mat(puff=4, line_w=1.1, spec=0.2, tex=0.4), decal=[(m_clip(stries, coq), "#E8A27E", 0.3)])
    # des plantes d'eau dans les coins : de longues feuilles souples
    for (bx, by, tips, c) in ((52, 258, [(30, 150), (58, 128), (80, 168), (96, 196)], "#4FA35A"),
                              (556, 258, [(540, 168), (566, 142), (582, 190)], "#5FB04F")):
        for k, (tx, ty) in enumerate(tips):
            f = R.mask(leaf((bx + (k - 1) * 5, by), (tx, ty), 15, bend=0.06 * (1 if tx > bx else -1)))
            part(R, m_clip(f, dedans), tweak(L(c), dl=0.03 * (k % 2)), Mat(puff=5, line_w=1.2, tex=0.8, spec=0.05),
                 decal=[(R.line_mask([(bx + (k - 1) * 5, by), ((bx + tx) / 2, (by + ty) / 2), (tx, ty)], 1.2), "#2F8241", 0.4)])
    # quelques bulles qui montent des plantes
    for x, y, rr in ((74, 150, 4.5), (86, 126, 3.2), (70, 140, 2.4), (548, 150, 3.8), (556, 132, 2.6)):
        b = m_sub(R.mask(circle(x, y, rr)), R.mask(circle(x, y, rr - 1.2)))
        flat(R, b, "#E9F8FB")
        flat(R, R.mask(circle(x - rr * 0.35, y - rr * 0.35, rr * 0.28)), "#FFFFFF")

def bassin_devant(R):
    W, H = BASSIN
    dehors, dedans = R.mask(rrect(*_DEHORS)), R.mask(rrect(*_DEDANS))
    # un voile d'eau très léger sur ce qui est dans l'eau (les objets qui ont coulé ont l'air mouillés)
    eau = m_clip(R.mask(np.array(_vague(EAU_Y, 0, W, 1.6) + [(W, H), (0, H)], float)), dedans)
    glacis(R, eau, "#2E86A8", 0.15)
    # la ligne d'eau : un fil de lumière, et un liseré plus clair juste dessous
    glacis(R, m_clip(R.line_mask(_vague(EAU_Y + 3.5, 0, W, 1.6), 5.0), dedans), "#E6F8FB", 0.25, flou=1.2)
    glacis(R, m_clip(R.line_mask(_vague(EAU_Y, 0, W, 1.6), 1.8), dedans), "#FFFFFF", 0.6)
    # reflets sur la vitre de devant : deux traits obliques à gauche, un petit en haut à droite
    for pts, w, op in ((((150, 34), (112, 168)), 12, 0.20), (((176, 34), (164, 74)), 5, 0.22), (((520, 34), (508, 58)), 6, 0.24)):
        glacis(R, R.line_mask(list(pts), w, smooth_it=False), "#FFFFFF", op, flou=1.5)
    # les bords de verre : une bande aqua claire, biseautée, avec son trait d'encre
    bords = m_sub(dehors, dedans)
    part(R, bords, "#CDEEEE", Mat(puff=5, profile="pillow", line_w=1.5, spec=0.5, shin=40, tex=0.2),
         decal=[(m_clip(R.line_mask([(16, 30), (16, 250)], 2.2, smooth_it=False), bords), "#FFFFFF", 0.6),
                (m_clip(R.line_mask([(W - 16, 30), (W - 16, 250)], 2.2, smooth_it=False), bords), "#FFFFFF", 0.6)], shadow=False)
    # le socle en bois
    socle = R.mask(rrect(*_SOCLE))
    veines = m_union(*[R.line_mask(_vague(y, 20, W - 20, 1.2, n=5, phase=y), 1.1) for y in (268, 278, 286)])
    def alb_socle(x, y, base):
        t = np.clip((y - 256) / 36, 0, 1)[..., None]
        return mix(L(BOIS_L), L(BOIS_D), t)
    part(R, socle, BOIS, Mat(puff=8, profile="pillow", line_w=1.6, tex=1.0), albedo=alb_socle, decal=[(m_clip(veines, socle), BOIS_D, 0.5)])

# ---------------------------------------------------------------------------- les deux réponses, en vignettes
VIGNETTE = (160, 120)

def _bocal(R, objet):
    W, H = VIGNETTE
    R.cast(R.mask(rrect(20, 104, 120, 10, 5)), 0, 2, 4, 0.25)
    dehors, dedans = R.mask(rrect(14, 30, 132, 82, 14)), R.mask(rrect(21, 34, 118, 74, 9))
    part(R, dedans, "#EEF8F8", Mat(puff=2, profile="pillow", line=False, tex=0.2), shadow=False)
    eau = m_clip(R.mask(np.array(_vague(58, 0, W, 1.4, n=4) + [(W, H), (0, H)], float)), dedans)
    def alb(x, y, base):
        t = np.clip((y - 58) / 50, 0, 1)[..., None]
        return mix(L("#9FDCE8"), L("#5AAAC8"), t)
    part(R, eau, "#7CC3DA", Mat(puff=2, profile="pillow", line=False, tex=0.3), albedo=alb, shadow=False)
    glacis(R, m_clip(R.line_mask(_vague(58, 0, W, 1.4, n=4), 2.0), dedans), "#FFFFFF", 0.85)
    objet(R)
    glacis(R, eau, "#2E86A8", 0.14)
    part(R, m_sub(dehors, dedans), "#CDEEEE", Mat(puff=3, profile="pillow", line_w=1.4, spec=0.4, shin=40, tex=0.2), shadow=False)
    glacis(R, R.line_mask([(36, 42), (28, 64)], 4, smooth_it=False), "#FFFFFF", 0.4, flou=0.8)

def flotte_oui(R):
    def balle(R):
        part(R, R.mask(circle(80, 52, 15)), "#FFC145", Mat(puff=6, spec=0.35, shin=30, line_w=1.3),
             decal=[(R.mask(ellipse(74, 45, 4.5, 3.4)), "#FFFFFF", 1.0)])
    _bocal(R, balle)

def flotte_non(R):
    def caillou(R):
        part(R, R.mask(catmull([(64, 104), (66, 92), (80, 86), (95, 90), (98, 104)], n=8)), "#9AA3B5", Mat(puff=5, line_w=1.3, tex=0.8, spec=0.1),
             decal=[(R.mask(ellipse(74, 93, 5, 2.6)), "#C9CED6", 1.0)])
        for x, y, rr in ((86, 76, 2.6), (78, 66, 2.0)):
            b = m_sub(R.mask(circle(x, y, rr)), R.mask(circle(x, y, rr - 0.9)))
            flat(R, b, "#E9F8FB")
    _bocal(R, caillou)
    # la flèche qui descend, à l'encre, au-dessus du bocal
    flat(R, R.line_mask([(80, 4), (80, 26)], 4.2, smooth_it=False), INK)
    flat(R, R.line_mask([(71, 18), (80, 27), (89, 18)], 4.2, smooth_it=False), INK)

# ---------------------------------------------------------------------------- les poubelles du grand tri
POUBELLE = (120, 120)
TEINTES = {  # corps, couvercle (mêmes couleurs que les poubelles dessinées par l'appli)
    "jaune": ("#FFD23F", "#E8B400"), "bleu": ("#3D8BEA", "#2F6FC0"), "vert": ("#34B37A", "#25915F"),
    "blanc": ("#F4F1EA", "#CFC8B8"), "marron": ("#9B6B43", "#7A5232"), "gris": ("#8A8F9C", "#6B7080"),
}
POUBELLES = [("jaune", "recyclage"), ("bleu", "papier"), ("vert", "verre"), ("blanc", "verre"), ("marron", "cuisine"), ("gris", "reste"), ("vert", "reste")]
_CHARNIERE = (16, 40)   # le bord arrière gauche du couvercle : l'appli le fait tourner autour

def _symbole(R, sym, cx, cy):
    """Le dessin de l'étiquette, à l'encre et en couleurs douces, dans un carré d'environ 30 px centré en (cx, cy)."""
    if sym == "recyclage":
        for k in range(3):
            a0 = math.radians(-90 + 120 * k + 18)
            arc = [(cx + 12 * math.cos(a0 + t), cy + 12 * math.sin(a0 + t)) for t in np.linspace(0, math.radians(78), 8)]
            flat(R, R.line_mask(arc, 4.2, smooth_it=False), "#2F9E6A")
            ax, ay = arc[-1]
            d = np.array(arc[-1]) - np.array(arc[-3]); d /= np.linalg.norm(d); n = np.array([-d[1], d[0]])
            tete = [tuple(np.array([ax, ay]) + d * 6), tuple(np.array([ax, ay]) + n * 5.5), tuple(np.array([ax, ay]) - n * 5.5)]
            flat(R, R.mask(np.array(tete, float)), "#2F9E6A")
    elif sym == "verre":
        # une bouteille : col étroit, épaules, bouchon doré
        b = R.mask(np.array([(cx - 3, cy - 13), (cx + 3, cy - 13), (cx + 3, cy - 7), (cx + 8, cy - 2), (cx + 8.5, cy + 2), (cx + 8.5, cy + 14), (cx + 7, cy + 15.5),
                             (cx - 7, cy + 15.5), (cx - 8.5, cy + 14), (cx - 8.5, cy + 2), (cx - 8, cy - 2), (cx - 3, cy - 7)], float))
        part(R, m_fuse(b, 0.8 * R.S), "#7FCB9E", Mat(puff=4, spec=0.5, shin=40, line_w=1.2), decal=[(R.line_mask([(cx - 4.5, cy + 1), (cx - 4.5, cy + 11)], 2.0, smooth_it=False), "#E9FFF2", 0.6)], shadow=False)
        part(R, R.mask(rrect(cx - 3.6, cy - 17, 7.2, 4.6, 1.4)), "#E8B400", Mat(puff=2, line_w=1.0), shadow=False)
    elif sym == "cuisine":
        f = R.mask(leaf((cx - 11, cy + 12), (cx + 12, cy - 13), 17, bend=0.08))
        part(R, f, "#6DBE4E", Mat(puff=4, line_w=1.2, tex=0.6), decal=[(R.line_mask([(cx - 11, cy + 12), (cx, cy), (cx + 10, cy - 11)], 1.4), "#3F8F35", 0.3)], shadow=False)
    elif sym == "papier":
        f = R.mask(np.array([(cx - 11, cy - 15), (cx + 6, cy - 15), (cx + 12, cy - 9), (cx + 12, cy + 15), (cx - 11, cy + 15)], float))
        lignes = m_union(*[R.line_mask([(cx - 6, y), (cx + 7, y)], 1.8, smooth_it=False) for y in (cy - 5, cy + 1, cy + 7)])
        part(R, f, "#FFFFFF", Mat(puff=3, line_w=1.2), decal=[(lignes, "#9AA3B5", 0.0)], shadow=False)
    elif sym == "reste":
        sac = R.mask(catmull([(cx - 12, cy + 14), (cx - 13, cy), (cx - 7, cy - 8), (cx + 7, cy - 8), (cx + 13, cy), (cx + 12, cy + 14)], n=6))
        part(R, sac, "#5E6472", Mat(puff=5, spec=0.3, shin=30, line_w=1.2), shadow=False)
        noeud = R.mask(catmull([(cx - 6, cy - 16), (cx, cy - 9), (cx + 6, cy - 16), (cx + 2, cy - 7), (cx - 2, cy - 7)], n=4))
        part(R, noeud, "#5E6472", Mat(puff=2, line_w=1.0), shadow=False)

def poubelle(R, teinte, sym):
    corps_c, _ = TEINTES[teinte]
    D.ground_shadow(R, 62, 112, 44, 6, 0.26, dx=4, blur=4)
    for x in (32, 88):   # les roues, en partie cachées
        part(R, R.mask(circle(x, 106, 9)), "#3B4150", Mat(puff=4, line_w=1.2, spec=0.2), decal=[(R.mask(circle(x, 106, 3.4)), "#9AA3B5", 0.0)], shadow=False)
    # le corps, un peu plus large en haut, aux coins adoucis
    corps = m_fuse(R.mask(np.array([(20, 40), (100, 40), (94, 99), (91, 103), (29, 103), (26, 99)], float)), 2.5 * R.S)
    nervures = m_union(R.line_mask([(23, 49), (97, 49)], 1.6, smooth_it=False), R.line_mask([(27, 94), (93, 94)], 1.6, smooth_it=False))
    part(R, corps, corps_c, Mat(puff=10, profile="pillow", line_w=1.6, spec=0.18, shin=26, tex=0.5), decal=[(m_clip(nervures, corps), tweak(L(corps_c), dl=-0.08), 0.4)])
    etiquette = R.mask(rrect(42, 55, 36, 34, 9))
    part(R, etiquette, "#FFFDF6", Mat(puff=3, profile="pillow", line_w=1.2, tex=0.2), shadow=False)
    _symbole(R, sym, 60, 72)

def couvercle(R, teinte):
    _, lid_c = TEINTES[teinte]
    poignee = R.mask(rrect(48, 21, 24, 10, 4))
    part(R, poignee, lid_c, Mat(puff=3, line_w=1.2, spec=0.2), shadow=False)
    lid = R.mask(rrect(14, 28, 92, 13, 6))
    part(R, lid, lid_c, Mat(puff=6, profile="pillow", line_w=1.5, spec=0.25, shin=30, tex=0.4))

def composteur(R):
    D.ground_shadow(R, 62, 110, 46, 6, 0.26, dx=4, blur=4)
    # des feuilles qui dépassent sous le couvercle
    for (b, t, c) in (((36, 46), (28, 30), "#6DBE4E"), ((50, 46), (52, 28), "#8BCB78"), ((70, 46), (78, 30), "#5FAE4C"), ((84, 46), (94, 34), "#8BCB78")):
        part(R, R.mask(leaf(b, t, 12, bend=0.05)), c, Mat(puff=3, line_w=1.0), shadow=False)
    caisse = R.mask(rrect(18, 42, 84, 66, 5))
    planches = m_union(*[R.line_mask([(18, y), (102, y)], 1.8, smooth_it=False) for y in (58, 75, 92)])
    part(R, caisse, "#C8955F", Mat(puff=6, profile="pillow", line_w=1.6, tex=1.0), decal=[(m_clip(planches, caisse), "#8E5F37", 0.3)])
    for x in (30, 90):
        part(R, R.mask(rrect(x - 4, 42, 8, 66, 2)), "#A87A4C", Mat(puff=2, line_w=1.0, tex=1.0), shadow=False)
    etiquette = R.mask(rrect(44, 60, 32, 30, 8))
    part(R, etiquette, "#FFFDF6", Mat(puff=3, profile="pillow", line_w=1.2, tex=0.2), shadow=False)
    _symbole(R, "cuisine", 60, 75)

def composteur_couvercle(R):
    toit = R.mask(np.array([(12, 43), (20, 30), (100, 30), (108, 43)], float))
    part(R, toit, "#A87A4C", Mat(puff=5, profile="pillow", line_w=1.5, tex=1.0), decal=[(m_clip(R.line_mask([(22, 36), (98, 36)], 1.4, smooth_it=False), toit), "#8E5F37", 0.3)])

ELEMENTS = {
    "activites/bassin-fond": dict(cadre=BASSIN, dessin=bassin_fond, infos={"eau": EAU_Y / BASSIN[1], "sable": SABLE_Y / BASSIN[1]}),
    "activites/bassin-devant": dict(cadre=BASSIN, dessin=bassin_devant),
    "activites/flotte-oui": dict(cadre=VIGNETTE, dessin=flotte_oui),
    "activites/flotte-non": dict(cadre=VIGNETTE, dessin=flotte_non),
    **{f"activites/poubelle-{t}-{sym}": dict(cadre=POUBELLE, dessin=(lambda R, t=t, sym=sym: poubelle(R, t, sym))) for t, sym in POUBELLES},
    **{f"activites/couvercle-{t}": dict(cadre=POUBELLE, dessin=(lambda R, t=t: couvercle(R, t))) for t in TEINTES},
    "activites/composteur": dict(cadre=POUBELLE, dessin=composteur),
    "activites/composteur-couvercle": dict(cadre=POUBELLE, dessin=composteur_couvercle),
}
