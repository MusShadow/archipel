"""« Les défis de Basile » (livraison 6, lot 6) : la maison d'un nombre et ses trois étages, les deux paniers (vus d'en haut, un linge
bleu, un linge orange), le chapeau de paille qui cache des pommes, la coccinelle sans ses points et la feuille qui couvre une aile,
le pommier de la fin d'une partie. L'appli pose par-dessus les fruits, les points et les nombres."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf
from orchestre import P, M, T, rond, fut, ombre, flou, OR, CREME
from jeux import tressage, OSIER, OSIER_D, OSIER_DD, OSIER_L
from jeux_enigmes import arrondi

BLEU, BLEU_F, BLEU_C, BLEU_N = "#4C8FD9", "#2F6FB5", "#D6E7FA", "#24537F"
ORANGE, ORANGE_F, ORANGE_C, ORANGE_N = "#F0A23C", "#B96F14", "#FFE7C2", "#7A4A10"
BOIS, BOIS_F, BOIS_C = "#E3B681", "#A86F3E", "#F3D5AB"

# ---------- la maison d'un nombre ----------
MAISON = (480, 640)
ETAGES = [236, 368, 500]           # le milieu de chaque étage, de haut en bas
FENETRES = [(144, 156), (336, 156)]  # le milieu et la largeur des deux fenêtres
ROND_NOMBRE = (240, 116, 50)
def maison(R):
    """Le toit porte le nombre (écrit par l'appli) ; à chaque étage, une fenêtre bleue et une fenêtre orange."""
    x = 240
    ombre(R, x, 622, 210, 11, 0.26)
    # la cheminée, derrière le toit
    P(R, rrect(352, 44, 44, 84, 6), "#C9785A", puff=8, lw=2.2, tex=1.0); P(R, rrect(345, 36, 58, 18, 6), "#A95B40", puff=6, lw=2.0)
    corps = R.mask(rrect(44, 150, 392, 466, 16)); part(R, corps, BOIS, Mat(puff=14, line_w=2.8, tex=1.2, spec=0.1))
    for y in range(196, 610, 33): T(R, [(50, y), (170, y + 1), (310, y - 1), (430, y)], 1.7, "#C79458")
    for px in (52, 416): M(R, m_clip(R.mask(rrect(px, 160, 13, 452, 3)), corps), BOIS_F, puff=5, lw=1.6, shadow=False)
    # le toit
    toit = R.mask(arrondi([(x, 14), (466, 178), (446, 200), (34, 200), (14, 178)], 16)); part(R, toit, BLEU, Mat(puff=16, line_w=2.8, spec=0.25, tex=0.9))
    for k in range(1, 5):
        y = 34 + k * 34; l = (y - 14) * 1.33
        T(R, [(x - l + 16, y), (x + l - 16, y)], 2.0, BLEU_F, lisse=False)
        for j in range(-6, 7):
            px = x + j * 42 + (k % 2) * 21
            if abs(px - x) < l - 30: T(R, [(px, y), (px, y + 15)], 2.0, BLEU_F, lisse=False)
    P(R, rrect(26, 182, 428, 22, 10), BLEU_F, puff=8, lw=2.2, spec=0.25)
    cx, cy, r = ROND_NOMBRE
    P(R, circle(cx, cy, r + 9), OR, puff=8, lw=2.4, spec=0.4); P(R, circle(cx, cy, r), CREME, puff=3, lw=1.6, shadow=False)
    # les étages : un rebord, deux fenêtres
    for y in ETAGES:
        P(R, rrect(56, y + 56, 368, 12, 5), BOIS_F, puff=5, lw=1.8, shadow=False)
        for (fx, l), c, f in zip(FENETRES, (BLEU, ORANGE), (BLEU_F, ORANGE_F)):
            P(R, rrect(fx - l / 2 - 7, y - 57, l + 14, 112, 14), c, puff=7, lw=2.2, spec=0.25)
            trou = R.mask(rrect(fx - l / 2 + 3, y - 47, l - 6, 92, 9)); part(R, trou, "#FFF8E8", Mat(puff=2, profile="pillow", line_w=1.8, tex=0.6), shadow=False)
            o = m_sub(trou, R.mask(rrect(fx - l / 2 + 6, y - 40, l - 12, 100, 8))).padded(int(6 * R.S)); o.a = flou(o.a, 4 * R.S) * 0.45; R.paint(m_clip(o, trou), "#A8733F", Mat(flat=True))
    # des touffes d'herbe et trois fleurs au pied
    for px, c in ((74, "#F6A5B4"), (404, "#FFD24D"), (426, "#F6A5B4")):
        for a in (-0.5, 0, 0.5): P(R, leaf((px, 616), (px + 26 * math.sin(a), 616 - 30 * math.cos(a)), 7, 0.1), "#6FBF5B", puff=3, lw=1.3, shadow=False)
        for a in range(5): t = a * 1.2566; P(R, circle(px + 7 * math.cos(t), 588 + 7 * math.sin(t), 5), c, puff=3, lw=1.1, shadow=False)
        rond(R, px, 588, 4, OR, puff=2, lw=1.0, shadow=False)

# ---------- les deux paniers, vus d'en haut ----------
PANIER = (460, 300)
FOND_PANIER = (62, 58, 336, 178)  # où poser les fruits : dix places, deux rangs de cinq
def panier(c, f, clair):
    def d(R):
        W, H = PANIER; cx, cy = W / 2, H / 2 - 4
        ombre(R, cx, H - 16, 200, 11, 0.24)
        for sg in (-1, 1):   # les anses
            P(R, ribbon(stroke_pts([(cx + sg * 190, cy - 42), (cx + sg * 212, cy), (cx + sg * 190, cy + 42)], n=14), np.full(29, 10.0)), OSIER_D, puff=6, lw=2.0, tex=1.0)
        bord = rrect(18, 16, W - 36, H - 40, 62); m = R.mask(bord)
        part(R, m, OSIER_L, Mat(puff=12, line_w=2.6, tex=1.0), decal=[(m_clip(m_union(*[R.line_mask([(px, 8), (px + 16, H)], 2.0, smooth_it=False) for px in range(0, W, 21)]), m), OSIER_D, 0.5)])
        # le linge : il dépasse un peu, à petits carreaux
        linge = R.mask(rrect(38, 36, W - 76, H - 80, 48))
        carreaux = m_union(*[R.line_mask([(px, 20), (px, H - 30)], 9, smooth_it=False) for px in range(52, W - 30, 36)], *[R.line_mask([(20, py), (W - 20, py)], 9, smooth_it=False) for py in range(48, H - 40, 36)])
        part(R, linge, clair, Mat(puff=4, profile="pillow", line_w=2.2, tex=0.8), decal=[(m_clip(carreaux, linge), tweak(L(clair), dl=-0.045), 1.0)], shadow=False)
        o = m_sub(linge, R.mask(rrect(46, 48, W - 92, H - 86, 42))).padded(int(8 * R.S)); o.a = flou(o.a, 6 * R.S) * 0.55; R.paint(m_clip(o, linge), f, Mat(flat=True))
        lisere = m_sub(m_grow(linge, 4 * R.S), m_grow(linge, -4 * R.S)); part(R, lisere, c, Mat(puff=3, line_w=1.4, tex=0.6), shadow=False)
    return d

# ---------- le chapeau de paille ----------
CHAPEAU = (440, 280)
def chapeau(R):
    """Un grand chapeau de paille posé à l'envers du monde : on ne voit pas ce qu'il cache."""
    x = 220
    ombre(R, x, 256, 200, 14, 0.28)
    bord = R.mask(ellipse(x, 212, 206, 52))
    def paille(xx, yy, base):
        t = np.clip((yy - 30) / 230, 0, 1)[..., None]; return mix(L("#F9DE9A"), L("#E2B45C"), t)
    tresse = m_union(*[m_sub(R.mask(ellipse(x, 212, 206 * k, 52 * k)), R.mask(ellipse(x, 212, 206 * k - 2.2, 52 * k - 1.6))) for k in (0.62, 0.72, 0.82, 0.92)])
    part(R, bord, "#F0CB7C", Mat(puff=10, profile="pillow", line_w=2.6, tex=1.0), albedo=paille, decal=[(m_clip(tresse, bord), "#C8963F", 0.8)])
    calotte = R.mask(catmull([(x - 118, 206, "c"), (x - 122, 150), (x - 104, 74), (x - 50, 36), (x, 30), (x + 50, 36), (x + 104, 74), (x + 122, 150), (x + 118, 206, "c"), (x, 230)], n=14))
    rangs = m_union(*[R.line_mask([(x - 130, y), (x, y + 14), (x + 130, y)], 1.8) for y in range(52, 160, 17)])
    part(R, calotte, "#F3D28A", Mat(puff=20, line_w=2.6, tex=1.0), albedo=paille, decal=[(m_clip(rangs, calotte), "#C8963F", 0.8)])
    ruban = m_clip(R.mask(catmull([(x - 130, 158, "c"), (x, 176), (x + 130, 158, "c"), (x + 130, 194, "c"), (x, 216), (x - 130, 194, "c")], n=12)), calotte)
    part(R, ruban, BLEU, Mat(puff=6, line_w=2.0, spec=0.25, tex=0.6), shadow=False)
    for sg in (-1, 1): P(R, catmull([(x + 86, 186), (x + 86 + sg * 30, 164), (x + 86 + sg * 34, 200), (x + 86 + sg * 6, 194)], n=8), BLEU_F, puff=5, lw=1.8, spec=0.2)
    rond(R, x + 86, 188, 9, BLEU, puff=5, lw=1.8, spec=0.3)

# ---------- la coccinelle, sans ses points ----------
COCCINELLE = (520, 460)
def coccinelle(R):
    """Vue de dessus, la tête en haut. Les points sont posés par l'appli, autant de chaque côté."""
    x, y = 260, 262
    for sg in (-1, 1):   # les pattes, les antennes
        for a, b, c in ((178, 40, -26), (262, 54, 0), (344, 40, 26)): T(R, [(x + sg * 150, a), (x + sg * (182 + b * 0.3), a + c * 0.5), (x + sg * 226, a + c)], 11, "#33384D")
        T(R, [(x + sg * 30, 62), (x + sg * 48, 28), (x + sg * 80, 20)], 6, "#33384D"); rond(R, x + sg * 82, 20, 8, "#33384D", puff=4, lw=1.4)
    ombre(R, x, 432, 160, 12, 0.24)
    P(R, ellipse(x, 104, 96, 66), "#3E4560", puff=20, lw=2.6, spec=0.35)
    for sg in (-1, 1):
        P(R, ellipse(x + sg * 44, 78, 19, 22), "#FFFFFF", puff=6, lw=2.0, spec=0.2, shadow=False); flat(R, R.mask(circle(x + sg * 40, 82, 10)), "#2B2F42"); flat(R, R.mask(circle(x + sg * 36, 77, 3.6)), "#FFFFFF")
    corps = R.mask(ellipse(x, y, 188, 168)); part(R, corps, "#E5533F", Mat(puff=40, line_w=3.0, spec=0.45, shin=30, tex=0.5), decal=[(R.mask(ellipse(x - 96, y - 92, 40, 22, -35)), "#F58B74", 10.0), (R.mask(ellipse(x + 70, y - 104, 30, 15, 30)), "#F07460", 10.0)])
    # le milieu : les deux ailes se touchent
    P(R, [(x - 40, y - 176), (x + 40, y - 176), (x + 4, y - 112), (x - 4, y - 112)], "#3E4560", puff=4, lw=1.6, shadow=False)
    T(R, [(x, y - 118), (x, y + 166)], 6, "#3E4560", lisse=False)
FEUILLE = (260, 400)
def feuille(R):
    """La feuille qui couvre une aile : sa droite est libre, sa gauche suit le milieu du dos."""
    x = 130
    ombre(R, x, 384, 92, 8, 0.18)
    lim = R.mask(catmull([(x, 12, "c"), (x + 66, 74), (x + 110, 178), (x + 84, 296), (x, 376, "c"), (x - 84, 296), (x - 110, 178), (x - 66, 74)], n=14))
    nerv = m_union(R.line_mask([(x, 18), (x + 3, 190), (x, 380)], 5), *[R.line_mask([(x + 1, 90 + k * 58), (x + sg * 46, 66 + k * 58), (x + sg * 92, 50 + k * 58)], 3) for k in range(5) for sg in (-1, 1)])
    part(R, lim, "#7CC46A", Mat(puff=12, line_w=2.8, spec=0.25, tex=0.9), decal=[(m_clip(nerv, lim), "#4E9B4A", 0.8)])

# ---------- le pommier ----------
POMMIER = (640, 600)
POMMES = [(150, 210), (232, 128), (338, 92), (446, 142), (506, 232), (220, 268), (318, 206), (410, 262), (300, 326), (468, 336)]  # où pendent les dix pommes
def pommier(R):
    x = 322
    ombre(R, x, 578, 190, 12, 0.24)
    tronc = catmull([(x - 34, 576, "c"), (x - 60, 582), (x - 30, 520), (x - 26, 420), (x - 64, 330), (x - 40, 318), (x, 382), (x + 44, 312), (x + 70, 326), (x + 30, 420), (x + 34, 520), (x + 66, 582), (x + 34, 576, "c")], n=10)
    m = R.mask(tronc); part(R, m, "#A9764A", Mat(puff=16, line_w=2.8, tex=1.3), decal=[(m_clip(m_union(*[R.line_mask([(x + dx, 330), (x + dx * 0.6, 460), (x + dx * 1.1, 576)], 2.4) for dx in (-18, -4, 12, 24)]), m), "#7F5230", 0.8)])
    feuillage = m_union(*[R.mask(circle(*c)) for c in ((180, 220, 118), (270, 140, 112), (382, 130, 112), (470, 226, 116), (320, 250, 136), (218, 306, 86), (430, 314, 92))])
    part(R, feuillage, "#79BE62", Mat(puff=34, line_w=3.0, tex=1.4, spec=0.15), decal=[(m_clip(m_union(*[R.mask(ellipse(px, py, 46, 20, -14)) for px, py in ((170, 150), (300, 60), (420, 78), (500, 176), (300, 196))]), feuillage), "#93D078", 16.0), (m_clip(m_union(*[R.mask(ellipse(px, py, 60, 22)) for px, py in ((190, 330), (330, 356), (450, 372), (120, 280))]), feuillage), "#5FA650", 16.0)])
    for px, py, a in ((118, 176, -0.6), (210, 66, -0.2), (330, 44, 0.2), (520, 150, 0.7), (560, 262, 1.2), (120, 300, -1.4), (260, 214, 0.4), (392, 184, -0.3), (360, 300, 0.6), (244, 352, 2.6), (420, 384, 2.9)):
        P(R, leaf((px, py), (px + 30 * math.sin(a), py - 30 * math.cos(a)), 13, 0.12), "#8FD072", puff=3, lw=1.5, shadow=False)

# ---------- la nappe qui cache les objets d'une histoire ----------
NAPPE = (680, 350)
def nappe(R):
    """Une nappe à carreaux posée sur la table : elle retombe en plis devant (son rond « ? » est écrit par l'appli)."""
    W, H = NAPPE
    ombre(R, W / 2, H - 22, 296, 9, 0.24)
    bas = [(W - 22, H - 40), (W - 74, H - 18), (W - 130, H - 34), (W - 200, H - 14), (W - 270, H - 32), (W / 2, H - 16), (270, H - 34), (200, H - 14), (130, H - 32), (74, H - 16), (22, H - 38)]
    m = R.mask(catmull([(30, 26, "c"), (W - 30, 26, "c"), (W - 18, 150)] + bas + [(18, 150)], n=10))
    carreaux = m_union(*[R.line_mask([(px, 10), (px, H)], 22, smooth_it=False) for px in range(56, W, 88)], *[R.line_mask([(0, py), (W, py)], 22, smooth_it=False) for py in range(58, H, 88)])
    plis = m_union(*[R.line_mask([(px, 214 + (k % 2) * 18), (px + 5, 268), (px - 2, H - 30)], 3) for k, px in enumerate(range(74, W - 40, 66))])
    part(R, m, BLEU_C, Mat(puff=14, line_w=2.8, tex=0.9), decal=[(m_clip(carreaux, m), "#A9C8EF", 1.0), (m_clip(plis, m), BLEU, 1.6)])

ELEMENTS = {
    "defis/maison": dict(cadre=MAISON, dessin=maison, S=1.7),
    "defis/panier-bleu": dict(cadre=PANIER, dessin=panier(BLEU, BLEU_F, BLEU_C), S=1.6),
    "defis/panier-orange": dict(cadre=PANIER, dessin=panier(ORANGE, ORANGE_F, ORANGE_C), S=1.6),
    "defis/chapeau": dict(cadre=CHAPEAU, dessin=chapeau, S=1.6),
    "defis/coccinelle": dict(cadre=COCCINELLE, dessin=coccinelle, S=1.6),
    "defis/feuille": dict(cadre=FEUILLE, dessin=feuille, S=1.6),
    "defis/nappe": dict(cadre=NAPPE, dessin=nappe, S=1.4),
    "defis/pommier": dict(cadre=POMMIER, dessin=pommier, S=1.5),
}
