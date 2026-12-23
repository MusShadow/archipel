"""« L'horloge de Nova » et « Le calendrier de Nova » (livraison 6, lot 4) : l'horloge à aiguilles et le réveil, la cloche, la
tour et son coucou ; les cinq moments de la journée au-dessus de la même maison ; le grand arbre dans les quatre saisons ;
le train de la semaine.

Ce qui aide à comprendre est vrai : la petite aiguille est orange, courte et large, la grande bleue, longue et fine, et aucune
ne cache un numéro (les numéros sont écrits par l'appli) ; le Soleil se lève à gauche, il est au plus haut à midi, il se couche
à droite ; l'arbre a le même tronc et les mêmes branches dans les quatre saisons, seul son feuillage change ; les wagons des
jours portent leur astre (lundi la Lune, mardi Mars, mercredi Mercure, jeudi Jupiter, vendredi Vénus ; et, comme chez les
Romains, samedi Saturne, dimanche le Soleil)."""
import math
import numpy as np
import cv2
from moteur import *
from personnages import part, flat, leaf
import decors as D
import hotes as HT
import espace as E

BLEU, BLEU_F, BLEU_O, OR, CREME, LAITON = "#4457B8", "#33439A", "#222D6E", "#FFC145", "#FFF9EC", "#D9A85B"
BOIS, BOIS_F = "#B98A4E", "#8E5F37"

def halo(R, m, c, flou, force):
    h = m.padded(int(flou * 2.6 * R.S)); h.a = cv2.GaussianBlur(h.a, (0, 0), flou * R.S) * force
    R.paint(h, c, Mat(flat=True))

# ---------------------------------------------------------------------------- l'horloge
CADRE_CADRAN = (600, 600)
def cadran(R):
    """Le cadran : un cercle de laiton, un fond crème, un petit trait par minute. L'appli écrit les numéros."""
    c = 300
    D.ground_shadow(R, c + 4, c + 8, 286, 286, 0.22, dx=4, blur=6)
    part(R, R.mask(circle(c, c, 292, n=160)), LAITON, Mat(puff=15, line_w=2.2, spec=0.25, shin=24, tex=0.8))
    part(R, R.mask(circle(c, c, 266, n=160)), BLEU, Mat(puff=5, line_w=1.6, tex=0.6), shadow=False)
    for k in range(12):  # des clous d'or sur le cercle bleu
        a = math.radians(k * 30 + 15)
        flat(R, R.mask(circle(c + 259 * math.sin(a), c - 259 * math.cos(a), 3)), OR)
    part(R, R.mask(circle(c, c, 253, n=160)), CREME, Mat(puff=6, profile="pillow", line_w=1.4, tex=0.5), shadow=False)
    traits, gros = [], []
    for k in range(60):
        a = math.radians(k * 6)
        r0, w = (236, 3.4) if k % 5 == 0 else (240, 1.5)
        (gros if k % 5 == 0 else traits).append(R.line_mask([(c + r0 * math.sin(a), c - r0 * math.cos(a)), (c + 247 * math.sin(a), c - 247 * math.cos(a))], w))
    flat(R, m_union(*traits), "#B3A48C")
    flat(R, m_union(*gros), "#6E5F4C")

CADRE_PETITE, CADRE_GRANDE = (80, 170), (60, 240)
def petite(R):
    """La petite aiguille : orange, large, une goutte au bout. Elle tourne autour de (40, 130)."""
    m = R.mask(catmull([(31, 146, "c"), (33, 92), (20, 66), (40, 24, "c"), (60, 66), (47, 92), (49, 146, "c")], n=10))
    part(R, m, "#F0803C", Mat(puff=9, line_w=1.8, spec=0.2, shin=20, tex=0.5), shadow=False, decal=[(R.mask(ellipse(35, 66, 5, 12, 12)), "#FFB27A", 2.4)])
def grande(R):
    """La grande aiguille : bleue, longue, fine. Elle tourne autour de (30, 200)."""
    m = R.mask(catmull([(21, 222, "c"), (23.5, 120), (19, 74), (30, 30, "c"), (41, 74), (36.5, 120), (39, 222, "c")], n=10))
    part(R, m, "#2F6FB8", Mat(puff=7, line_w=1.7, spec=0.22, shin=20, tex=0.5), shadow=False, decal=[(R.mask(ellipse(27, 84, 3, 20, 3)), "#7FB2EA", 1.8)])
def pivot(R):
    part(R, R.mask(circle(30, 30, 19)), OR, Mat(puff=9, line_w=1.7, spec=0.4, shin=30, tex=0.4))
    flat(R, R.mask(circle(25, 24, 4)), "#FFF0C2")

CADRE_REVEIL = (560, 380)
def reveil(R):
    """Le réveil : un hibou carré, deux aigrettes, deux pattes, un grand écran sombre où l'appli écrit l'heure."""
    D.ground_shadow(R, 284, 352, 214, 15, 0.24, dx=5, blur=5)
    for x in (150, 410):
        part(R, R.mask(rrect(x - 34, 316, 68, 34, 15)), OR, Mat(puff=8, line_w=1.7, tex=0.6))
    for s, x in ((-1, 104), (1, 456)):
        part(R, R.mask(catmull([(x - 40, 92, "c"), (x + s * 22, 14, "c"), (x + 40, 92, "c")], n=8)), BLEU_F, Mat(puff=9, line_w=1.8, tex=0.8))
    part(R, R.mask(rrect(34, 56, 492, 276, 74)), BLEU, Mat(puff=26, line_w=2.2, spec=0.12, shin=16, tex=0.9),
         decal=[(m_union(*[R.mask(circle(x, y, q)) for x, y, q in ((62, 150, 4), (68, 238, 3), (500, 134, 4), (496, 250, 3.4), (150, 82, 3), (404, 312, 3.4), (170, 312, 3), (420, 78, 3))]), "#DCE3FA", 0.8)])
    part(R, R.mask(rrect(70, 98, 420, 194, 34)), "#2B3A86", Mat(puff=6, line_w=1.7, tex=0.5), shadow=False)
    ecran = R.mask(rrect(80, 108, 400, 174, 26))
    R.paint(ecran, "#14303F", Mat(flat=True), albedo=lambda x, y, b: mix(L("#0F2836"), L("#1C4152"), np.clip((y - 108) / 174, 0, 1)[..., None]))
    flat(R, m_clip(R.mask(catmull([(84, 112), (260, 108), (210, 150), (92, 176)], n=10)), ecran), "#234C5E")

CADRE_CLOCHE = (200, 224)
def cloche(R):
    """La cloche qu'on fait sonner quand c'est prêt."""
    part(R, R.mask(circle(100, 24, 15)), LAITON, Mat(puff=5, line_w=1.6, spec=0.3), shadow=False)
    flat(R, R.mask(circle(100, 24, 6.5)), "#7A5A2A")
    part(R, R.mask(circle(100, 192, 18)), "#C9893A", Mat(puff=9, line_w=1.7, spec=0.35, shin=28))
    corps = R.mask(catmull([(24, 180, "c"), (38, 158), (46, 104), (66, 50), (100, 36), (134, 50), (154, 104), (162, 158), (176, 180, "c"), (100, 190)], n=12))
    part(R, corps, OR, Mat(puff=24, line_w=2.0, spec=0.4, shin=30, tex=0.6),
         decal=[(m_clip(R.mask(rrect(10, 150, 180, 9, 0)), corps), "#E0982E", 0.6), (R.mask(ellipse(72, 92, 9, 34, 14)), "#FFF0C2", 5)])

CADRE_MUR = (1100, 1100)
def roue_dentee(R, x, y, r, dents, c, rot=0):
    pts = []
    for k in range(dents * 4):
        a = math.radians(rot + k * 360 / (dents * 4))
        q = r if k % 4 in (0, 1) else r * 0.86
        pts.append((x + q * math.cos(a), y + q * math.sin(a)))
    m = m_sub(R.mask(np.array(pts)), *[R.mask(circle(x + r * 0.5 * math.cos(math.radians(rot + b)), y + r * 0.5 * math.sin(math.radians(rot + b)), r * 0.17)) for b in range(0, 360, 60)])
    part(R, m, c, Mat(puff=8, line_w=1.4, tex=0.7, spec=0.1))
    part(R, R.mask(circle(x, y, r * 0.16)), "#8391DA", Mat(puff=4, line_w=1.2, tex=0.5), shadow=False)
def mur(R):
    """Le mur de la tour, derrière l'horloge : des planches bleues et, dans les coins, de grandes roues dentées, à peine plus
    claires. L'appli le recadre selon l'écran."""
    R.vgradient([(0, "#46549F"), (0.5, "#4F5FAE"), (1, "#43519C")])
    g = value_noise(R.h, R.w, 60 * R.S, 21, octaves=4, stretch=(0.35, 3.0)) - 0.5
    R.img = R.img * (1 + g[..., None] * 0.13)
    flat(R, m_union(*[R.line_mask([(x, 0), (x + 2, 550), (x, 1100)], 2.2) for x in range(92, 1100, 131)]), "#3C4991")
    for (x, y, r, d, rot) in ((52, 318, 118, 12, 4), (1062, 760, 132, 13, 9), (1030, 306, 86, 10, 0), (74, 796, 92, 10, 14), (210, 1010, 140, 14, 3), (930, 1040, 120, 12, 8), (180, 60, 130, 13, 5), (900, 84, 150, 14, 2)):
        roue_dentee(R, x, y, r, d, "#6070C0", rot)

# ---------------------------------------------------------------------------- la tour et son coucou
CADRE_TOUR = (520, 720)
FENETRE_TOUR = [(182, 236, "c"), (180, 160), (208, 112), (260, 96), (312, 112), (340, 160), (338, 236, "c")]
def tour(R):
    """La tour de l'horloge, sa fenêtre ronde en haut (Nova y passe la tête), le trou du cadran au milieu, à (260, 392)."""
    D.ground_shadow(R, 272, 706, 206, 15, 0.26, dx=6, blur=6)
    trou = R.mask(catmull(FENETRE_TOUR, n=10))
    mur_ = R.mask(catmull([(92, 712, "c"), (104, 400), (112, 92, "c"), (408, 92, "c"), (416, 400), (428, 712, "c")], n=8))
    pierres = [R.line_mask([(80, y), (440, y + 2)], 1.6) for y in range(268, 720, 56)] + [R.line_mask([(x + (28 if (k % 2) else 0), y), (x + (28 if (k % 2) else 0), y + 56)], 1.6) for k, y in enumerate(range(268, 700, 56)) for x in range(110, 440, 72)]
    m = m_sub(mur_, trou)
    part(R, m, "#F3E3C4", Mat(puff=14, line_w=2.0, tex=1.0), decal=[(m_clip(m_union(*pierres), m), "#D9C39A", 0.8)])
    # le tour de la fenêtre, et son appui
    part(R, m_sub(m_grow(trou, 11 * R.k), trou), BOIS, Mat(puff=5, line_w=1.5, tex=0.9))
    part(R, R.mask(rrect(160, 230, 200, 17, 7)), BOIS_F, Mat(puff=5, line_w=1.6, tex=0.9))
    # le toit
    part(R, R.mask(catmull([(78, 102, "c"), (150, 74), (206, 26), (260, 8), (314, 26), (370, 74), (442, 102, "c"), (260, 112)], n=10)), BLEU, Mat(puff=14, line_w=2.0, tex=1.0),
         decal=[(m_union(*[R.line_mask([(100 + k * 26, 96 - k * 18), (260, 104 - k * 20), (420 - k * 26, 96 - k * 18)], 1.8) for k in range(4)]), BLEU_F, 0.6)])
    part(R, R.mask(circle(260, 10, 9)), OR, Mat(puff=5, line_w=1.4, spec=0.4), shadow=False)
    # la porte, en bas
    part(R, R.mask(catmull([(214, 712, "c"), (214, 618), (260, 578), (306, 618), (306, 712, "c")], n=8)), BOIS_F, Mat(puff=8, line_w=1.8, tex=1.0), shadow=False,
         decal=[(m_union(*[R.line_mask([(x, 596), (x, 716)], 1.6) for x in (238, 260, 282)]), "#6E4726", 0.5)])
    flat(R, R.mask(circle(296, 656, 5)), OR)

def tour_dedans(R):
    """Derrière la fenêtre de la tour : une pièce en bois, éclairée. Nova passe devant."""
    piece = m_grow(R.mask(catmull(FENETRE_TOUR, n=10)), 9 * R.k)
    planches = [R.line_mask([(x, 84), (x + 1, 250)], 1.9) for x in range(192, 346, 23)]
    part(R, piece, "#D98F45", Mat(puff=2, line_w=1.2, tex=1.2), shadow=False,
         decal=[(m_clip(m_union(*planches), piece), "#A9682C", 1.0), (m_clip(R.mask(ellipse(260, 176, 58, 62)), piece), "#FFD98A", 24)])
    # l'ombre du mur, en haut et à gauche : la pièce est en retrait
    ombre = m_sub(piece, R.mask(catmull([(x + 13, y + 15, *q) for (x, y, *q) in FENETRE_TOUR], n=10)))
    flat(R, ombre, "#8A5528")

CADRE_NOVA = (180, 190)
def nova_coucou(R):
    """Nova, la tête et les ailes, qui sort par la fenêtre à chaque coup."""
    HT.nova(R, 90, 204, 0.86, expr="rieur")

# ---------------------------------------------------------------------------- les moments de la journée
CADRE_CIEL = (400, 300)
CIELS = {
    "matin": [(0, "#8FC3EA"), (0.34, "#C5DDF0"), (0.55, "#FBE0C6"), (0.68, "#FFD3A8"), (1, "#FFD3A8")],
    "midi": [(0, "#4FAAE4"), (0.5, "#8DD0F1"), (0.72, "#D6F1F7"), (1, "#D6F1F7")],
    "apresmidi": [(0, "#69B2E2"), (0.45, "#A9D8EC"), (0.72, "#F3EFCB"), (1, "#F3EFCB")],
    "soir": [(0, "#5A5FA8"), (0.28, "#9A7DBB"), (0.48, "#E596A0"), (0.64, "#FFB36F"), (1, "#FFC98A")],
    "nuit": [(0, "#1A2459"), (0.6, "#34448F"), (1, "#5364AE")],
}
SOLEILS = {"matin": (86, 142, 30), "midi": (200, 58, 33), "apresmidi": (322, 98, 31), "soir": (360, 186, 32)}
def soleil_carte(R, x, y, q, rayons=True):
    halo(R, R.mask(circle(x, y, q * 1.5)), "#FFF1B0", 15, 0.8)
    if rayons:
        for k in range(12):
            a = math.radians(k * 30 + 8)
            R.paint(R.mask(ribbon(np.array([(x + (q + d) * math.cos(a), y + (q + d) * math.sin(a)) for d in (8, 13, 19)]), np.array([3.2, 2.7, 0.8]))), OR, Mat(flat=True))
    part(R, R.mask(circle(x, y, q)), "#FFD24D", Mat(puff=13, line_w=1.5, tex=0.5), shadow=False)

TEINTES = {"matin": lambda a: mix(a, L("#FFD0A8"), 0.13), "soir": lambda a: mix(a * 0.76, L("#8A5A8E"), 0.24), "nuit": E.la_nuit}
def moment(R, quand):
    R.vgradient(CIELS[quand])
    if quand == "nuit":
        r = np.random.default_rng(5)
        for _ in range(44):
            x, y, q = r.random() * 400, r.random() * 170, 0.9 + r.random() * 1.2
            if math.hypot(x - 306, y - 70) > 44:  # la Lune entière est là, même son côté sombre : aucune étoile devant elle
                R.paint(R.mask(circle(x, y, q)), "#FFF8E4", Mat(flat=True))
        for (x, y, q) in ((56, 56, 11), (150, 34, 8), (212, 92, 7), (366, 118, 9), (108, 120, 7)):
            flat(R, R.mask(E.etoile4(x, y, q)), "#FFF6D8")
        x, y, q = 306, 70, 34
        halo(R, R.mask(circle(x + 6, y + 3, q * 0.9)), "#C9CDF2", 15, 0.55)
        part(R, m_sub(R.mask(circle(x, y, q)), R.mask(circle(x - q * 0.52, y - q * 0.22, q * 0.92))), "#FFF0C2", Mat(puff=9, line_w=1.4, tex=0.6), shadow=False)
    else:
        soleil_carte(R, *SOLEILS[quand], rayons=quand != "soir")
        for (x, y, s, g) in {"matin": ((300, 66, 0.62, 4),), "midi": ((70, 92, 0.6, 4), (330, 120, 0.5, 6)), "apresmidi": ((110, 74, 0.72, 5),), "soir": ((110, 88, 0.6, 7),)}[quand]:
            D.cloud(R, x, y, s, g, c={"soir": "#F3C2BE", "matin": "#FFF1E4"}.get(quand, "#FFFFFF"))
    R.teinte = TEINTES.get(quand)
    part(R, R.mask(catmull([(-20, 206), (100, 176), (240, 208), (420, 172), (420, 330), (-20, 330)], n=10)), "#9AD0A0", Mat(puff=10, line_w=1.3, tex=0.6), shadow=False)
    part(R, R.mask(catmull([(-20, 250), (130, 232), (290, 248), (420, 232), (420, 330), (-20, 330)], n=10)), "#77C062", Mat(puff=10, line_w=1.5, tex=1.0), shadow=False)
    D.round_tree(R, 284, 268, 0.68, seed=71)
    E.maison(R, 150, 272, 1.24, allumee=quand in ("soir", "nuit"))
    for (x, y, c) in ((44, 280, "#F49AB8"), (74, 288, OR), (232, 286, "#FF9F5B"), (362, 284, "#8C6BE0")):
        D.flower_stem(R, x, y, c, h=15)
    R.teinte = None

# ---------------------------------------------------------------------------- le grand arbre, quatre fois le même
TOUFFES = [(-150, -206, 54), (150, -212, 56), (0, -248, 78), (-108, -286, 72), (110, -292, 74), (-52, -366, 70), (58, -372, 72), (2, -420, 50)]
BRANCHES = [((0, -120), (-60, -190), (-146, -214)), ((2, -126), (64, -196), (148, -222)), ((-2, -150), (-44, -240), (-106, -298)), ((2, -150), (48, -246), (110, -304)), ((0, -160), (-22, -280), (-50, -376)), ((0, -160), (24, -288), (56, -384)), ((0, -170), (2, -310), (2, -424))]
RAMEAUX = [((-92, -202), (-118, -240), (-150, -256)), ((-100, -204), (-140, -184), (-176, -190)), ((96, -208), (124, -246), (158, -262)), ((104, -210), (146, -190), (182, -196)), ((-74, -262), (-120, -270), (-160, -302)), ((-82, -276), (-92, -330), (-128, -356)),
           ((78, -268), (124, -276), (164, -308)), ((86, -282), (96, -336), (132, -362)), ((-34, -330), (-74, -372), (-92, -414)), ((38, -338), (78, -380), (96, -420)), ((-28, -310), (-10, -372), (-22, -430)), ((30, -318), (18, -380), (30, -440))]
def tronc(R, x, y, s, nu=False):
    M = lambda pts, n=8: R.mask(catmull([(x + p[0] * s, y + p[1] * s, *p[2:]) for p in pts], n=n))
    traits = [M([(-42, 0, "c"), (-20, -46), (-16, -110), (-18, -180), (18, -180), (16, -110), (20, -46), (42, 0, "c"), (0, 8)])]
    for b in BRANCHES:
        l = stroke_pts([(x + p[0] * s, y + p[1] * s) for p in b], n=10)
        traits.append(R.mask(ribbon(l, np.linspace(13 * s, 4.2 * s, len(l)))))
    if nu:
        for b in RAMEAUX:
            l = stroke_pts([(x + p[0] * s, y + p[1] * s) for p in b], n=8)
            traits.append(R.mask(ribbon(l, np.linspace(5 * s, 1.5 * s, len(l)))))
    m = m_union(*traits)
    veines = m_clip(m_union(*[R.line_mask([(x + a * s, y - 8 * s), (x + (a * 0.6) * s, y - 70 * s), (x + (a * 0.5) * s, y - 150 * s)], 2.0 * s) for a in (-14, 2, 16)]), m)
    part(R, m, "#9A6A44", Mat(puff=9 * s, line_w=1.7, tex=1.0), decal=[(veines, "#7A5030", 0.5)])
    return m

def feuillage(R, x, y, s, c, clair, graine):
    r = np.random.default_rng(graine)
    ms = [m_wobble(R.mask(circle(x + bx * s, y + by * s, br * s, n=60)), 5 * s * R.S, 15 * s * R.S, graine + i) for i, (bx, by, br) in enumerate(TOUFFES)]
    reflets = m_union(*[R.mask(ellipse(x + (bx - br * 0.28) * s, y + (by - br * 0.36) * s, br * 0.46 * s, br * 0.3 * s, -24)) for bx, by, br in TOUFFES])
    m = m_union(*ms)
    part(R, m, c, Mat(puff=26 * s, line_w=1.9, tex=1.2, spec=0.04), decal=[(reflets, clair, 8 * s)])
    return m, r

def fleur5(R, x, y, r, c, coeur=OR):
    flat(R, m_union(*[R.mask(ellipse(x + r * 0.62 * math.cos(math.radians(k * 72 - 90)), y + r * 0.62 * math.sin(math.radians(k * 72 - 90)), r * 0.46, r * 0.46)) for k in range(5)]), c)
    flat(R, R.mask(circle(x, y, r * 0.3)), coeur)

def feuille_morte(R, x, y, l, a, c, ombre=False):
    b = (x - l * math.cos(a) / 2, y - l * math.sin(a) / 2); t = (x + l * math.cos(a) / 2, y + l * math.sin(a) / 2)
    part(R, R.mask(leaf(b, t, l * 0.62, 0.1)), c, Mat(puff=2.4, line_w=1.0, tex=0.7), shadow=ombre, decal=[(R.line_mask([b, t], 0.9), "#A5552A", 0.3)])

ROUX = ["#F2B544", "#E88B3A", "#D9653B", "#F6CF63"]
CADRE_ARBRE = (520, 500)
def arbre(R, saison, x=260, y=484, s=1.0, sol=True):
    if sol:
        D.ground_shadow(R, x + 12 * s, y + 3 * s, 120 * s, 12 * s, 0.24, dx=4, blur=5)
    if saison == "hiver":
        m = tronc(R, x, y, s, nu=True)
        # la neige, posée sur le dessus des branches et au pied
        haut = m_clip(m_sub(m, m_shift(m, 0, int(6 * s * R.S))), R.mask(rrect(x - 260 * s, y - 470 * s, 520 * s, 372 * s, 0)))
        flat(R, haut, "#FFFFFF")
        part(R, R.mask(catmull([(x - 78 * s, y + 6 * s, "c"), (x - 44 * s, y - 14 * s), (x, y - 20 * s), (x + 46 * s, y - 13 * s), (x + 80 * s, y + 6 * s, "c")], n=8)), "#FFFFFF", Mat(puff=7 * s, line_w=1.3, tex=0.4), shadow=False)
        return
    tronc(R, x, y, s)
    if saison == "printemps":
        m, r = feuillage(R, x, y, s, "#F6BBD0", "#FDE6EE", 41)
        for k in range(64):
            bx, by, br = TOUFFES[k % len(TOUFFES)]
            a, q = r.random() * 6.28, r.random() ** 0.6 * br * 0.84
            fleur5(R, x + (bx + q * math.cos(a)) * s, y + (by + q * math.sin(a)) * s, (8 + r.random() * 4) * s, "#FFFFFF" if k % 3 else "#FFD6E4")
        for k in range(16):
            bx, by, br = TOUFFES[(k * 3) % len(TOUFFES)]; a = r.random() * 6.28
            px, py = x + (bx + br * 0.8 * math.cos(a)) * s, y + (by + br * 0.8 * math.sin(a)) * s
            part(R, R.mask(leaf((px, py), (px + 17 * s * math.cos(a), py + 17 * s * math.sin(a)), 5 * s, 0.1)), "#8CCB6A", Mat(puff=2, line_w=0.9, tex=0.5), shadow=False)
        for (dx, dy) in ((-196, -96), (-120, -60), (130, -84), (204, -58), (60, -34), (-64, -28)):
            flat(R, R.mask(ellipse(x + dx * s, y + dy * s, 6 * s, 3.4 * s, dx)), "#F9C9DA")
    elif saison == "ete":
        feuillage(R, x, y, s, "#57AE4D", "#8BCF74", 43)
    else:
        m, r = feuillage(R, x, y, s, "#E88B3A", "#F7C55C", 45)
        for k in range(74):
            bx, by, br = TOUFFES[k % len(TOUFFES)]; a, q = r.random() * 6.28, r.random() ** 0.6 * br * 0.9
            feuille_morte(R, x + (bx + q * math.cos(a)) * s, y + (by + q * math.sin(a)) * s, (17 + r.random() * 7) * s, r.random() * 6.28, ROUX[k % 4])
        for (dx, dy, a) in ((-206, -120, 0.6), (-150, -70, 2.0), (120, -96, 1.1), (196, -70, 2.6), (70, -52, 0.2), (-84, -36, 2.9), (220, -150, 0.9)):
            feuille_morte(R, x + dx * s, y + dy * s, 22 * s, a, ROUX[int(abs(dx)) % 4])

# ---------------------------------------------------------------------------- le sol des saisons
def bonhomme(R, x, y, s):
    D.ground_shadow(R, x + 4 * s, y, 34 * s, 6 * s, 0.2, dx=3, blur=4)
    for (cy, q) in ((-26, 30), (-68, 22), (-101, 16)):
        part(R, R.mask(circle(x, y + cy * s, q * s)), "#FFFFFF", Mat(puff=12 * s, line_w=1.5, tex=0.4))
    part(R, R.mask(rrect(x - 21 * s, y - 91 * s, 42 * s, 9 * s, 4 * s)), "#E2603F", Mat(puff=3, line_w=1.2, tex=0.9), shadow=False)
    part(R, R.mask(catmull([(x + 1 * s, y - 101 * s, "c"), (x + 24 * s, y - 97 * s, "c"), (x + 1 * s, y - 94 * s, "c")], n=4)), "#FF9A4D", Mat(puff=2, line_w=1.0), shadow=False)
    flat(R, m_union(*[R.mask(circle(x + dx * s, y + dy * s, 2.4 * s)) for dx, dy in ((-6, -106), (6, -106), (0, -72), (0, -60))]), "#3A3F55")
    part(R, R.mask(rrect(x - 17 * s, y - 119 * s, 34 * s, 5 * s, 2)), BLEU_O, Mat(puff=2, line_w=1.0), shadow=False)
    part(R, R.mask(rrect(x - 11 * s, y - 137 * s, 22 * s, 20 * s, 3)), BLEU_O, Mat(puff=4, line_w=1.2), shadow=False)
def tulipe(R, x, y, c, s=1.0):
    flat(R, R.line_mask([(x, y), (x + 1, y - 30 * s)], 3 * s), "#5FA84A")
    part(R, R.mask(leaf((x, y), (x - 13 * s, y - 24 * s), 5 * s, 0.2)), "#6DB95B", Mat(puff=2, line_w=1.0), shadow=False)
    part(R, R.mask(catmull([(x - 9 * s, y - 46 * s, "c"), (x - 4 * s, y - 40 * s), (x, y - 49 * s, "c"), (x + 4 * s, y - 40 * s), (x + 9 * s, y - 46 * s, "c"), (x + 9 * s, y - 32 * s), (x, y - 26 * s), (x - 9 * s, y - 32 * s)], n=6)), c, Mat(puff=4, line_w=1.2, tex=0.6), shadow=False)
def tournesol(R, x, y, s=1.0):
    flat(R, R.line_mask([(x, y), (x - 1, y - 74 * s)], 4 * s), "#5FA84A")
    for sg in (-1, 1):
        part(R, R.mask(leaf((x, y - 26 * s), (x + sg * 24 * s, y - 40 * s), 8 * s, 0.15 * sg)), "#6DB95B", Mat(puff=3, line_w=1.0), shadow=False)
    cy = y - 88 * s
    part(R, m_union(*[R.mask(leaf((x + 8 * s * math.cos(math.radians(k * 24)), cy + 8 * s * math.sin(math.radians(k * 24))), (x + 26 * s * math.cos(math.radians(k * 24)), cy + 26 * s * math.sin(math.radians(k * 24))), 6 * s, 0)) for k in range(15)]), OR, Mat(puff=4, line_w=1.2, tex=0.6))
    part(R, R.mask(circle(x, cy, 12 * s)), "#8A5A30", Mat(puff=5, line_w=1.2, tex=1.2), shadow=False)
def champignon(R, x, y, s=1.0):
    part(R, R.mask(catmull([(x - 6 * s, y, "c"), (x - 5 * s, y - 17 * s), (x + 5 * s, y - 17 * s), (x + 6 * s, y, "c")], n=5)), "#FFF3DC", Mat(puff=4, line_w=1.1, tex=0.6))
    part(R, R.mask(catmull([(x - 18 * s, y - 14 * s, "c"), (x - 11 * s, y - 27 * s), (x, y - 31 * s), (x + 11 * s, y - 27 * s), (x + 18 * s, y - 14 * s, "c"), (x, y - 11 * s)], n=6)), "#C9773D", Mat(puff=7, line_w=1.3, tex=0.8), decal=[(R.mask(ellipse(x - 5 * s, y - 24 * s, 5 * s, 2.6 * s, -20)), "#E8A269", 1.4)])

CADRE_SOL = (1100, 400)  # en paysage, l'appli n'en montre que le haut
PRES = {"hiver": ("#DDE8F4", "#F4F8FC", "#E6EEF7"), "printemps": ("#A9D79C", "#9BD07A", "#A9CC7C"), "ete": ("#8CC57C", "#7DBE5E", "#93BE62"), "automne": ("#D9B878", "#C4B262", "#C9B06C")}
def sol(R, saison):
    loin, pre, bas = PRES[saison]
    part(R, R.mask(catmull([(-40, 74), (140, 34), (340, 66), (560, 26), (780, 64), (980, 28), (1140, 66), (1140, 440), (-40, 440)], n=10)), loin, Mat(puff=12, line_w=1.3, tex=0.6), shadow=False)
    part(R, R.mask(catmull([(-40, 98), (170, 84), (390, 92), (620, 82), (850, 94), (1140, 80), (1140, 450), (-40, 450)], n=10)), pre, Mat(puff=10, line_w=1.6, tex=0.5 if saison == "hiver" else 1.0), shadow=False,
         albedo=lambda x, y, b: mix(L(pre), L(bas), np.clip((y - 96) / 260, 0, 1)[..., None]))
    r = np.random.default_rng(17)
    if saison == "hiver":
        for (x, y, l) in ((120, 150, 120), (520, 172, 160), (820, 140, 130), (300, 206, 150), (960, 202, 140), (420, 268, 170), (700, 316, 190), (240, 348, 150)):
            flat(R, R.mask(ellipse(x, y, l * 0.5, 5)), "#D3E0EE")
        bonhomme(R, 214, 152, 1.0)
    elif saison == "printemps":
        for k, x in enumerate((150, 184, 218, 520, 556, 1010, 1046)):
            tulipe(R, x, 152 + (k * 17) % 26, ("#F2705E", "#FFC145", "#C98BE0")[k % 3], 1.1)
        for k in range(62):
            fleur5(R, 30 + r.random() * 1040, 128 + r.random() * 256, 6.5, "#FFFFFF")
    elif saison == "ete":
        for x, y, s in ((168, 172, 1.1), (222, 184, 0.9), (1044, 170, 1.05), (560, 176, 0.8)):
            tournesol(R, x, y, s)
        for k in range(44):
            D.flower_stem(R, 30 + r.random() * 1040, 140 + r.random() * 246, ("#F2705E", "#FFFDF6", "#8C6BE0")[k % 3], h=13)
    else:
        for k in range(170):
            feuille_morte(R, 14 + r.random() * 1072, 112 + r.random() ** 0.85 * 276, 17 + r.random() * 9, r.random() * 3.14, ROUX[k % 4])
        for x, y, s in ((176, 164, 1.3), (210, 176, 0.9), (546, 170, 1.0), (1030, 168, 1.2)):
            champignon(R, x, y, s)

CADRE_SAISON = (320, 300)
CIEL_SAISON = {"hiver": [(0, "#BCD0E8"), (1, "#EEF4FA")], "printemps": [(0, "#AEDAF4"), (1, "#F3F9EE")], "ete": [(0, "#6FC0EE"), (1, "#E4F5FB")], "automne": [(0, "#E5CFAE"), (1, "#FBF1DF")]}
def saison(R, s):
    """La carte d'une saison : le grand arbre, son ciel, et un signe à son pied."""
    R.vgradient(CIEL_SAISON[s])
    loin, pre, bas = PRES[s]
    if s == "ete":
        soleil_carte(R, 48, 48, 21)
    if s in ("printemps", "ete"):
        D.cloud(R, 262, 44, 0.5, 4)
    part(R, R.mask(catmull([(-20, 234), (90, 214), (200, 232), (340, 212), (340, 330), (-20, 330)], n=10)), loin, Mat(puff=8, line_w=1.2, tex=0.6), shadow=False)
    part(R, R.mask(catmull([(-20, 256), (110, 246), (220, 254), (340, 244), (340, 330), (-20, 330)], n=10)), pre, Mat(puff=8, line_w=1.4, tex=0.8), shadow=False)
    arbre(R, s, 160, 270, 0.56)
    r = np.random.default_rng(8)
    if s == "hiver":
        for _ in range(46):
            R.paint(R.mask(circle(r.random() * 320, r.random() * 236, 1.6 + r.random() * 2.2)), "#FFFFFF", Mat(flat=True))
        bonhomme(R, 44, 286, 0.62)
    elif s == "printemps":
        for k, x in enumerate((26, 48, 276, 298)):
            tulipe(R, x, 288 - (k % 2) * 7, ("#F2705E", "#FFC145", "#C98BE0")[k % 3], 0.95)
    elif s == "ete":
        tournesol(R, 32, 292, 0.72); tournesol(R, 288, 294, 0.62)
    else:
        for k in range(24):
            feuille_morte(R, 10 + r.random() * 300, 264 + r.random() * 28, 13 + r.random() * 5, r.random() * 3.14, ROUX[k % 4])
        champignon(R, 40, 288, 1.05); champignon(R, 66, 292, 0.7)

# ---------------------------------------------------------------------------- le train de la semaine
def roue_train(R, x, y, r, c="#4A5168"):
    part(R, R.mask(circle(x, y, r)), c, Mat(puff=5, line_w=1.7, spec=0.2, tex=0.6), decal=[(m_sub(R.mask(circle(x, y, r * 0.74)), R.mask(circle(x, y, r * 0.6))), "#8A93AD", 0.4)])
    part(R, R.mask(circle(x, y, r * 0.34)), OR, Mat(puff=3, line_w=1.1, spec=0.3), shadow=False)

COULEURS = {"lundi": "#7FA3DE", "mardi": "#E98263", "mercredi": "#6FBF9B", "jeudi": "#D79A5E", "vendredi": "#F2BE4C", "samedi": "#A98BD6", "dimanche": "#FF9F5B"}
ASTRES = {"lundi": "lune", "mardi": "mars", "mercredi": "mercure", "jeudi": "jupiter", "vendredi": "venus", "samedi": "saturne", "dimanche": "soleil"}
CADRE_WAGON = (200, 190)
def wagon(R, jour=None):
    """Un wagon : sa couleur, son astre dans un rond de nuit, une plaque claire où l'appli écrit le jour. Sans jour : une étoile."""
    c = COULEURS.get(jour, "#8F9BC9")
    part(R, R.mask(rrect(-6, 138, 212, 11, 4)), "#5C6480", Mat(puff=4, line_w=1.4, spec=0.2, tex=0.6), shadow=False)
    for x in (50, 150):
        roue_train(R, x, 163, 20)
    part(R, R.mask(rrect(12, 14, 176, 130, 22)), c, Mat(puff=13, line_w=2.0, tex=0.9, spec=0.08))
    part(R, R.mask(rrect(4, 6, 192, 17, 8)), tweak(L(c), -0.12), Mat(puff=6, line_w=1.7, tex=0.8))
    x, y = 100, 62
    part(R, R.mask(circle(x, y, 37)), "#1F2A66", Mat(puff=4, line_w=1.7, tex=0.4), shadow=False)
    a = ASTRES.get(jour)
    if a is None:
        flat(R, R.mask(E.etoile4(x, y, 25)), "#FFE9A8")
    else:
        for (dx, dy) in ((-25, -14), (22, -20), (26, 12), (-20, 22)):
            flat(R, R.mask(circle(x + dx, y + dy, 1.3)), "#FFF8E4")
        # l'astre : le même que dans « Le voyage dans l'espace », réduit
        cadre, (ax, ay, r) = {"saturne": ((400, 200), (200, 100, 74)), "soleil": ((300, 300), (150, 150, 92))}.get(a, ((200, 200), (100, 100, 80)))
        k = {"saturne": 15, "soleil": 21}.get(a, 25) / r
        R.push(Affine.T(x - ax * k, y - ay * k) @ Affine.S(k))
        ASTRE_PEINT[a](R)
        R.pop()
    part(R, R.mask(rrect(19, 104, 162, 44, 13)), CREME, Mat(puff=4, profile="pillow", line_w=1.5, tex=0.4), shadow=False)
# à cette taille, un astre est une boule simple et ses signes : ses bandes, sa tache, ses anneaux
def _boule(R, c, r=80, x=100, y=100, decal=None):
    part(R, R.mask(circle(x, y, r)), c, Mat(puff=26, line_w=1.2, tex=0.5, spec=0.12), shadow=False, decal=decal(R.mask(circle(x, y, r))) if decal else None)
ASTRE_PEINT = {
    "lune": lambda R: _boule(R, "#E3E2DC", decal=lambda m: [(m_clip(m_union(*[R.mask(circle(x, y, q)) for x, y, q in ((72, 78, 22), (120, 66, 15), (112, 118, 20), (68, 132, 12))]), m), "#BDBCB9", 2)]),
    "mars": lambda R: _boule(R, "#D8693F", decal=lambda m: [(m_clip(R.mask(ellipse(100, 26, 30, 10)), m), "#FFF6EE", 1.5), (m_clip(m_union(R.mask(ellipse(80, 112, 40, 14, 12)), R.mask(ellipse(138, 82, 20, 9, -10))), m), "#A84B2C", 3)]),
    "mercure": lambda R: _boule(R, "#A9A6A3", decal=lambda m: [(m_clip(m_union(*[R.mask(circle(x, y, q)) for x, y, q in ((70, 70, 14), (126, 88, 18), (92, 130, 15), (134, 134, 9), (100, 46, 8))]), m), "#85827F", 2)]),
    "jupiter": lambda R: _boule(R, "#EBCFA2", decal=lambda m: [(m_clip(m_union(*[R.mask(rrect(0, y, 200, h, 0)) for y, h in ((44, 12), (72, 18), (112, 15), (144, 10))]), m), "#C08A5A", 2), (m_clip(R.mask(ellipse(130, 126, 20, 12)), m), "#CC5F3C", 1.5)]),
    "venus": lambda R: _boule(R, "#F3DD9A", decal=lambda m: [(m_clip(m_union(R.mask(ellipse(86, 74, 58, 9, -8)), R.mask(ellipse(120, 122, 52, 8, -6))), m), "#DDB866", 4)]),
    "saturne": lambda R: (part(R, R.mask(ellipse(200, 100, 172, 44, -14)), "#D9B777", Mat(puff=6, line_w=1.2, tex=0.4), shadow=False), flat(R, R.mask(ellipse(200, 100, 122, 28, -14)), "#1F2A66"),
                          part(R, R.mask(circle(200, 100, 74)), "#EBCB8C", Mat(puff=24, line_w=1.2, tex=0.5), shadow=False, decal=[(R.mask(rrect(126, 84, 148, 14, 0)), "#D3A964", 2)]),
                          part(R, m_clip(m_sub(R.mask(ellipse(200, 100, 172, 44, -14)), R.mask(ellipse(200, 100, 122, 28, -14))), R.mask(np.array([(20, 146), (380, 56), (380, 220), (20, 220)]))), "#D9B777", Mat(puff=4, line_w=1.2, tex=0.4), shadow=False)),
    "soleil": lambda R: (flat(R, m_union(*[R.mask(ribbon(np.array([(150 + d * math.cos(math.radians(k * 30)), 150 + d * math.sin(math.radians(k * 30))) for d in (104, 122, 142)]), np.array([9.0, 7.0, 2.0]))) for k in range(12)]), OR),
                         part(R, R.mask(circle(150, 150, 92)), "#FFD24D", Mat(puff=26, line_w=1.2, tex=0.4), shadow=False)),
}

CADRE_LOCO = (220, 204)
def loco(R):
    """La locomotive : bleu nuit, une étoile, une fumée ronde. Elle roule vers la gauche ; ses rails sont à y = 197."""
    part(R, R.mask(rrect(14, 148, 214, 12, 4)), "#5C6480", Mat(puff=4, line_w=1.4, spec=0.2, tex=0.6), shadow=False)
    part(R, R.mask(catmull([(12, 158, "c"), (2, 184, "c"), (44, 184, "c"), (42, 158, "c")], n=4)), OR, Mat(puff=4, line_w=1.5, tex=0.6))
    part(R, R.mask(rrect(24, 76, 122, 74, 32)), BLEU, Mat(puff=20, line_w=2.0, spec=0.14, shin=18, tex=0.8), decal=[(m_union(R.mask(rrect(84, 70, 7, 90, 0)), R.mask(rrect(120, 70, 7, 90, 0))), OR, 0.5)])
    part(R, R.mask(circle(40, 112, 25)), BLEU_F, Mat(puff=7, line_w=1.7, tex=0.7), shadow=False)
    flat(R, R.mask(E.etoile4(40, 112, 17)), "#FFE9A8")
    part(R, R.mask(catmull([(44, 80, "c"), (48, 48, "c"), (36, 36, "c"), (82, 36, "c"), (70, 48, "c"), (74, 80, "c")], n=4)), BLEU_F, Mat(puff=6, line_w=1.7, tex=0.7))
    part(R, R.mask(circle(110, 72, 13)), OR, Mat(puff=6, line_w=1.5, spec=0.3))
    part(R, R.mask(rrect(140, 42, 72, 108, 10)), "#5C70CC", Mat(puff=9, line_w=2.0, tex=0.9))
    part(R, R.mask(rrect(130, 30, 90, 17, 8)), BLEU_F, Mat(puff=6, line_w=1.8, tex=0.8))
    part(R, R.mask(rrect(154, 60, 44, 40, 9)), "#BFE6F2", Mat(puff=3, line_w=1.5, spec=0.35, tex=0.3), shadow=False)
    for (x, y, q) in ((62, 20, 12), (82, 12, 9)):
        part(R, R.mask(circle(x, y, q)), "#F4F4F8", Mat(puff=7, line_w=1.3, tex=0.4), shadow=False)
    for (x, q) in ((62, 17), (110, 17), (174, 26)):
        roue_train(R, x, 197 - q, q)

# ---------------------------------------------------------------------------- le muguet du premier mai
CADRE_MUGUET = (200, 200)
def muguet(R):
    for (b, t, w) in (((104, 188), (44, 38), 30), ((108, 190), (168, 52), 28)):
        part(R, R.mask(leaf(b, t, w, 0.08)), "#5FAE55", Mat(puff=8, line_w=1.7, tex=0.8), decal=[(R.line_mask([b, t], 2), "#7FC76E", 1.0)])
    tige = stroke_pts([(106, 190), (108, 120), (100, 62), (76, 30)], n=12)
    flat(R, R.mask(ribbon(tige, np.linspace(3.4, 1.8, len(tige)))), "#4E9A48")
    for k, (px, py, sg) in enumerate(((108, 128, 1), (107, 108, -1), (104, 90, 1), (100, 74, -1), (94, 56, 1), (84, 40, -1))):
        cx, cy, q = px + sg * 21, py + 17, 13.5 - k * 0.9
        flat(R, R.line_mask([(px, py), (px + sg * 15, py - 2), (cx, cy - q)], 1.8), "#4E9A48")
        part(R, R.mask(catmull([(cx - q, cy + q * 0.8, "c"), (cx - q * 0.86, cy - q * 0.3), (cx, cy - q), (cx + q * 0.86, cy - q * 0.3), (cx + q, cy + q * 0.8, "c"), (cx + q * 0.45, cy + q * 0.52), (cx, cy + q * 0.9), (cx - q * 0.45, cy + q * 0.52)], n=5)), "#FFFFFF", Mat(puff=6, line_w=1.4, tex=0.3))

SAISONS = ("hiver", "printemps", "ete", "automne")
JOURS = tuple(COULEURS)
ELEMENTS = {
    "temps/cadran": dict(cadre=CADRE_CADRAN, dessin=cadran, S=2),
    "temps/petite": dict(cadre=CADRE_PETITE, dessin=petite, S=3),
    "temps/grande": dict(cadre=CADRE_GRANDE, dessin=grande, S=3),
    "temps/pivot": dict(cadre=(60, 60), dessin=pivot, S=3),
    "temps/reveil": dict(cadre=CADRE_REVEIL, dessin=reveil, S=2),
    "temps/cloche": dict(cadre=CADRE_CLOCHE, dessin=cloche),
    "temps/mur": dict(cadre=CADRE_MUR, dessin=mur, S=1.2, opaque=True, qualite=80),
    "temps/tour": dict(cadre=CADRE_TOUR, dessin=tour, S=1.8),
    "temps/tour-dedans": dict(cadre=CADRE_TOUR, dessin=tour_dedans),
    "temps/nova-coucou": dict(cadre=CADRE_NOVA, dessin=nova_coucou),
    **{f"temps/ciel-{m}": dict(cadre=CADRE_CIEL, dessin=lambda R, m=m: moment(R, m), opaque=True, qualite=86) for m in CIELS},
    **{f"temps/saison-{s}": dict(cadre=CADRE_SAISON, dessin=lambda R, s=s: saison(R, s), opaque=True, qualite=86) for s in SAISONS},
    **{f"temps/arbre-{s}": dict(cadre=CADRE_ARBRE, dessin=lambda R, s=s: arbre(R, s), S=1.8) for s in SAISONS},
    **{f"temps/sol-{s}": dict(cadre=CADRE_SOL, dessin=lambda R, s=s: sol(R, s), S=1.6) for s in SAISONS},
    "temps/wagon": dict(cadre=CADRE_WAGON, dessin=wagon),
    **{f"temps/wagon-{j}": dict(cadre=CADRE_WAGON, dessin=lambda R, j=j: wagon(R, j)) for j in JOURS},
    "temps/loco": dict(cadre=CADRE_LOCO, dessin=loco),
    "temps/muguet": dict(cadre=CADRE_MUGUET, dessin=muguet, S=3),
}
