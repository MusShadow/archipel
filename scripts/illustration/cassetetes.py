"""« Les casse-têtes de Rico » (livraison 6, lot 6) : la balance (son pied, son fléau, un plateau), les poupées et les crayons à
ranger, les boîtes, les grilles de bois, les cousins de Rico et leurs indices, la tour à trois étages, le coffre et ses clés.

Ce qui se superpose dans l'appli partage le même cadre : les pièces de la balance, les calques d'un cousin."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf
from orchestre import P, M, T, rond, fut, ombre, flou, OR, CREME, ARGENT
from jeux_enigmes import arrondi
from ile_commun import coeur
import hotes as HT

VIOLET, VIOLET_F, VIOLET_C, VIOLET_N = "#8C6BE0", "#6B4DB6", "#E6DEFA", "#543F8A"
BOIS, BOIS_F, BOIS_C = "#D9A26E", "#A86F3E", "#EFC896"
LAITON, LAITON_F, LAITON_C = "#EFBE4C", "#B4801E", "#FFE39A"

# ---------- la balance (un seul cadre pour ses trois pièces) ----------
CADRE_BALANCE = (640, 440)
PIVOT = (320, 214)
BRAS = 214       # du pivot au milieu d'un plateau
PLATEAU_Y = 190  # le dessus d'un plateau, quand le fléau est droit
def balance_pied(R):
    x, y = PIVOT
    ombre(R, x, 420, 150, 11, 0.24)
    P(R, rrect(x - 132, 388, 264, 34, 14), BOIS, puff=12, lw=2.4, tex=1.0)
    P(R, rrect(x - 100, 368, 200, 26, 11), BOIS_C, puff=9, lw=2.2, tex=1.0)
    P(R, [(x - 26, 372), (x + 26, 372), (x + 13, 250), (x + 15, 214), (x - 15, 214), (x - 13, 250)], VIOLET, puff=10, lw=2.4, spec=0.3)
    P(R, rrect(x - 32, 356, 64, 18, 8), VIOLET_F, puff=6, lw=2.0, spec=0.3)
    # le cadran, où l'aiguille montre le milieu
    P(R, circle(x, 306, 40), LAITON, puff=8, lw=2.4, spec=0.45); P(R, circle(x, 306, 31), CREME, puff=2, lw=1.4, shadow=False)
    for a in (-32, -16, 16, 32): t = math.radians(90 + a); T(R, [(x + 21 * math.cos(t), 306 + 21 * math.sin(t)), (x + 27 * math.cos(t), 306 + 27 * math.sin(t))], 2.2, "#8A7FA8", lisse=False)
    T(R, [(x, 325), (x, 335)], 5, VIOLET, lisse=False)
def balance_fleau(R):
    """Le fléau et son aiguille, qui descend devant le cadran : tout tourne autour du pivot."""
    x, y = PIVOT
    P(R, catmull([(x - BRAS - 14, y + 5), (x - BRAS, y - 7), (x - 90, y - 13), (x, y - 22), (x + 90, y - 13), (x + BRAS, y - 7), (x + BRAS + 14, y + 5), (x + BRAS, y + 14), (x + 80, y + 15), (x, y + 22), (x - 80, y + 15), (x - BRAS, y + 14)], n=10), LAITON, puff=9, lw=2.4, spec=0.5)
    P(R, [(x - 5, y + 12), (x + 5, y + 12), (x + 2.2, 328), (x - 2.2, 328)], VIOLET_N, puff=3, lw=1.4)
    for dx in (-BRAS, BRAS): rond(R, x + dx, y + 3, 9, LAITON_F, puff=6, lw=1.8, spec=0.4)
    rond(R, x, y, 15, VIOLET, puff=9, lw=2.2, spec=0.45); rond(R, x, y, 5.5, LAITON_C, puff=4, lw=1.4, spec=0.5, shadow=False)
CADRE_PLATEAU = (230, 90)
def balance_plateau(R):
    """Un plateau et sa tige (son milieu est à x = 115, son dessus à y = 14) : l'appli le pose à chaque bout du fléau."""
    P(R, rrect(110, 26, 10, 50, 4), LAITON_F, puff=4, lw=1.8, spec=0.4)
    P(R, [(98, 30), (132, 30), (123, 44), (107, 44)], LAITON, puff=5, lw=1.8, spec=0.4)
    P(R, catmull([(8, 14, "c"), (222, 14, "c"), (214, 24), (180, 33), (115, 36), (50, 33), (16, 24)], n=10), LAITON, puff=8, lw=2.4, spec=0.5)
    P(R, ellipse(115, 14, 106, 8), LAITON_C, puff=3, lw=1.8, spec=0.3, shadow=False)
CUBE = (90, 90)
def cube(R):
    """Un cube de bois, vu un peu de dessus : l'unité pour peser."""
    tout = R.mask(arrondi([(8, 28), (25, 9), (82, 9), (82, 65), (66, 84), (8, 84)], 5)); part(R, tout, VIOLET_F, Mat(puff=5, line_w=2.4, spec=0.15, tex=0.8))
    for pts, c in (([(9, 28), (25, 10), (81, 10), (66, 28)], "#B49BF0"), ([(8, 28), (66, 28), (66, 84), (8, 84)], VIOLET)): M(R, m_clip(R.mask(pts), tout), c, puff=4, lw=1.6, spec=0.2, tex=0.8, shadow=False)
    P(R, circle(37, 56, 13), VIOLET_C, puff=3, lw=1.4, shadow=False)

# ---------- à ranger ----------
POUPEE = (220, 320)
POUPEES = [("#3D8BEA", "#FFD24D"), ("#34A77A", "#FF9A8B"), ("#F2A93B", "#4D79C7"), ("#E2664F", "#FFE39A"), ("#8C6BE0", "#FFB3CF")]
def poupee(k):
    robe, fleur = POUPEES[k - 1]
    def d(R):
        x = 110
        ombre(R, x, 306, 74, 10, 0.24)
        corps = R.mask(catmull([(x, 12), (x + 48, 30), (x + 62, 78), (x + 58, 112), (x + 82, 168), (x + 86, 232), (x + 66, 292), (x + 52, 306, "c"), (x - 52, 306, "c"), (x - 66, 292), (x - 86, 232), (x - 82, 168), (x - 58, 112), (x - 62, 78), (x - 48, 30)], n=10))
        part(R, corps, robe, Mat(puff=26, line_w=2.6, spec=0.45, shin=30, tex=0.4), decal=[(R.mask(ellipse(x - 50, 176, 12, 44, 8)), tweak(L(robe), dl=0.12), 8.0)])
        # le visage, les cheveux sous le fichu
        P(R, circle(x, 78, 42), "#FFE1C6", puff=9, lw=2.0, spec=0.1, shadow=False)
        M(R, m_clip(m_sub(R.mask(circle(x, 78, 42)), R.mask(ellipse(x - 24, 92, 34, 44)), R.mask(ellipse(x + 24, 92, 34, 44))), R.mask(circle(x, 78, 42))), "#7A4526", puff=5, lw=1.4, shadow=False)
        for dx in (-15, 15): flat(R, R.mask(ellipse(x + dx, 82, 4.2, 5.4)), "#33384D"); flat(R, R.mask(circle(x + dx - 1.4, 80, 1.5)), "#FFFFFF"); R.paint(R.mask(ellipse(x + dx * 1.75, 95, 8, 5)), "#F2A0A0", Mat(flat=True))
        T(R, [(x - 9, 98), (x, 103), (x + 9, 98)], 3, "#B5483F")
        # le nœud du fichu
        for sg in (-1, 1): P(R, catmull([(x + sg * 4, 122), (x + sg * 26, 112), (x + sg * 30, 130), (x + sg * 8, 134)], n=8), tweak(L(robe), dl=-0.1), puff=5, lw=1.8, shadow=False)
        rond(R, x, 126, 8, tweak(L(robe), dl=-0.1), puff=5, lw=1.8, shadow=False)
        # le tablier et sa fleur (de une à cinq petites fleurs autour : elles ne disent rien de la taille)
        tab = R.mask(catmull([(x - 46, 160), (x, 150), (x + 46, 160), (x + 54, 226), (x + 36, 282), (x, 292), (x - 36, 282), (x - 54, 226)], n=10))
        part(R, tab, CREME, Mat(puff=6, line_w=1.8, spec=0.1, tex=0.6), shadow=False)
        for a in range(6): t = a * math.pi / 3 + 0.3; P(R, circle(x + 19 * math.cos(t), 220 + 19 * math.sin(t), 13), fleur, puff=5, lw=1.5, spec=0.2, shadow=False)
        rond(R, x, 220, 10, OR, puff=5, lw=1.5, shadow=False)
        for sg in (-1, 1): P(R, leaf((x + sg * 8, 268), (x + sg * 34, 252), 15, 0.1), "#5FAE68", puff=3, lw=1.4, shadow=False)
    return d
CRAYONS = ["#E2564A", "#F2A93B", "#34A77A", "#3D8BEA", "#8C6BE0"]
HAUTEUR_CRAYON = 420
def crayon(k, taille):
    """Un crayon debout, la mine en haut : même grosseur, plus ou moins long."""
    c, h = CRAYONS[k - 1], HAUTEUR_CRAYON * taille
    def d(R):
        H, x = HAUTEUR_CRAYON, 45; y0 = H - 8; y1 = H - h + 8
        ombre(R, x, H - 6, 30, 5, 0.22)
        P(R, [(x - 26, y1 + 62), (x, y1), (x + 26, y1 + 62)], "#F1CFA0", puff=6, lw=2.2, tex=1.0)
        M(R, m_clip(R.mask([(x - 9, y1 + 22), (x, y1 - 1), (x + 9, y1 + 22)]), R.mask([(x - 26, y1 + 62), (x, y1), (x + 26, y1 + 62)])), c, puff=3, lw=1.4, shadow=False)
        festons = [(x - 26, y0, "c"), (x - 26, y1 + 60, "c")] + [(x - 26 + 52 * t, y1 + 60 + 7 * abs(math.sin(math.pi * 3 * t))) for t in np.linspace(0.05, 0.95, 19)] + [(x + 26, y1 + 60, "c"), (x + 26, y0, "c")]
        m = R.mask(catmull(festons, n=4)); part(R, m, c, Mat(puff=11, line_w=2.4, spec=0.4, shin=30, tex=0.5))
        for dx, dl in ((-9, 0.1), (9, -0.09)): flat(R, m_clip(R.line_mask([(x + dx, y1 + 74), (x + dx, y0 - 26)], 2.2, smooth_it=False), m), tweak(L(c), dl=dl))
        P(R, rrect(x - 27, y0 - 26, 54, 12, 2), ARGENT, puff=4, lw=1.8, spec=0.5, shadow=False)
        P(R, rrect(x - 26, y0 - 15, 52, 15, 6), "#F6A5B4", puff=5, lw=2.0, shadow=False)
    return d
ETAGERE = (1000, 70)
def etagere(R):
    """Une longue planche, vue de face : ce qu'on range est posé dessus (le dessus est à y = 12)."""
    P(R, rrect(8, 12, 984, 34, 9), BOIS, puff=9, lw=2.6, tex=1.2)
    P(R, [(14, 12), (30, 5), (970, 5), (986, 12)], BOIS_C, puff=2, lw=1.8, tex=1.0, shadow=False)
    for y in (24, 33): T(R, [(40, y), (330, y + 2), (640, y - 1), (960, y + 1)], 1.6, "#C28A55")
    for x in (120, 880): P(R, [(x - 26, 46), (x + 26, 46), (x + 12, 64), (x - 12, 64)], BOIS_F, puff=5, lw=2.0)

# ---------- les boîtes ----------
BOITE = (300, 240)
def boite(c, fonce, clair):
    """Une boîte de bois peint, ouverte ; devant, une étiquette de papier où l'appli pose deux images."""
    def d(R):
        ombre(R, 150, 224, 128, 10, 0.26)
        P(R, [(30, 62), (54, 18), (246, 18), (270, 62)], fonce, puff=7, lw=2.4); P(R, [(46, 60), (64, 28), (236, 28), (254, 60)], "#5B4A66", puff=2, lw=1.4, shadow=False)
        P(R, arrondi([(18, 60), (282, 60), (268, 222), (32, 222)], 14), c, puff=14, lw=2.8, spec=0.2, tex=0.9)
        P(R, arrondi([(12, 50), (288, 50), (286, 78), (14, 78)], 8), fonce, puff=8, lw=2.4, spec=0.2, tex=0.8)
        P(R, arrondi([(56, 94), (244, 94), (238, 204), (62, 204)], 12), CREME, puff=3, lw=1.8, tex=0.8)
        for x, y in ((40, 100), (260, 100), (46, 206), (254, 206)): rond(R, x, y, 4.5, clair, puff=3, lw=1.3, spec=0.4, shadow=False)
    return d

# ---------- les grilles ----------
GRILLE = (640, 640)
MARGE = 34
def grille(n):
    """Un plateau de bois et ses n × n creux. L'appli pose ses cases dessus : marge de 34, creux égaux, 10 entre deux."""
    def d(R):
        ombre(R, 320, 628, 280, 9, 0.24)
        m = R.mask(rrect(8, 8, 624, 616, 34)); part(R, m, BOIS, Mat(puff=16, line_w=3.0, tex=1.3, spec=0.12))
        for k in range(5): T(R, [(26, 70 + k * 126), (220, 78 + k * 126), (430, 64 + k * 126), (614, 74 + k * 126)], 1.8, "#C28A55")
        pas = (640 - 2 * MARGE + 10) / n
        for i in range(n):
            for j in range(n):
                x, y, c = MARGE + j * pas, MARGE + i * pas - 4, pas - 10
                creux = R.mask(rrect(x, y, c, c, 22)); part(R, creux, "#F4DDB8", Mat(puff=3, profile="pillow", line_w=2.0, tex=0.9), shadow=False)
                # l'ombre du bord, en haut du creux
                o = m_sub(creux, R.mask(rrect(x + 3, y + 9, c - 6, c, 20))).padded(int(6 * R.S)); o.a = flou(o.a, 4 * R.S) * 0.5; R.paint(m_clip(o, creux), "#A8733F", Mat(flat=True))
    return d

# ---------- les cadeaux ----------
CADEAU = (240, 250)
def cadeau(R):
    ombre(R, 120, 236, 96, 9, 0.26)
    P(R, rrect(26, 92, 188, 142, 10), VIOLET, puff=14, lw=2.6, spec=0.25)
    for px, py in ((52, 124), (84, 200), (176, 128), (190, 196), (58, 178), (160, 212)): flat(R, R.mask(circle(px, py, 6)), VIOLET_C)
    P(R, rrect(104, 92, 32, 142, 2), OR, puff=5, lw=1.8, spec=0.35, shadow=False)
    P(R, rrect(16, 66, 208, 36, 9), VIOLET_F, puff=9, lw=2.6, spec=0.25); P(R, rrect(102, 66, 36, 36, 2), OR, puff=5, lw=1.8, spec=0.35, shadow=False)
    for sg in (-1, 1): P(R, catmull([(120, 64), (120 + sg * 26, 22), (120 + sg * 62, 18), (120 + sg * 60, 52), (120 + sg * 24, 66)], n=10), OR, puff=8, lw=2.2, spec=0.35); P(R, catmull([(120 + sg * 14, 58), (120 + sg * 32, 36), (120 + sg * 48, 34), (120 + sg * 44, 50)], n=8), LAITON_F, puff=3, lw=1.3, shadow=False)
    rond(R, 120, 60, 13, OR, puff=7, lw=2.0, spec=0.4)
def cadeau_ouvert(R):
    """Le même, ouvert : le couvercle est tombé derrière. Ce qu'il cache se pose au-dessus."""
    ombre(R, 120, 236, 96, 9, 0.26)
    R.push(Affine.T(26, 6) @ Affine.R(-24, 60, 74)); P(R, rrect(-4, 60, 150, 26, 8), VIOLET_F, puff=7, lw=2.2, spec=0.25); P(R, rrect(58, 60, 26, 26, 2), OR, puff=4, lw=1.6, shadow=False); R.pop()
    P(R, [(26, 100), (40, 84), (200, 84), (214, 100)], "#4A3580", puff=2, lw=2.0)
    P(R, rrect(26, 98, 188, 136, 10), VIOLET, puff=14, lw=2.6, spec=0.25)
    for px, py in ((52, 128), (84, 200), (176, 130), (190, 196), (58, 178), (160, 212)): flat(R, R.mask(circle(px, py, 6)), VIOLET_C)
    P(R, rrect(104, 98, 32, 136, 2), OR, puff=5, lw=1.8, spec=0.35, shadow=False)

# ---------- les cousins de Rico : des calques d'un même cadre ----------
COUSIN = (260, 270)
# Rico vu de face, son repère local (220 x 270) agrandi : le milieu de la tête (110, 100) tombe en (130, 138)
KC = 1.22
cx = lambda x: 130 + (x - 110) * KC
cy = lambda y: 138 + (y - 100) * KC
def cousin(R): HT.rico(R, cx(110), cy(170), KC, foulard=False)
def _echarpe(R, c, dx=0, dy=0):
    f = tweak(L(c), dl=-0.1)
    X = lambda x: cx(x) + dx
    Y = lambda y: cy(y) + dy
    P(R, catmull([(X(122), Y(142)), (X(140), Y(148)), (X(150), Y(182)), (X(146), Y(206), "c"), (X(124), Y(208), "c"), (X(126), Y(180))], n=8), c, puff=7, lw=2.2, spec=0.08, tex=1.0)
    for k in range(4): T(R, [(X(127 + k * 6), Y(206)), (X(126.5 + k * 6), Y(212))], 3.2, f, lisse=False)
    T(R, [(X(127), Y(196)), (X(148), Y(194))], 5, CREME, lisse=False)
    P(R, ribbon(stroke_pts([(X(66), Y(134)), (X(88), Y(146)), (X(110), Y(149)), (X(132), Y(146)), (X(154), Y(134))], n=10), np.full(41, 11.5 * KC / 1.22)), c, puff=8, lw=2.2, spec=0.08, tex=1.0)
    P(R, ellipse(X(132), Y(147), 13, 12), f, puff=6, lw=2.0, spec=0.08, shadow=False)
ROUGE, BLEUE, JAUNE = "#D9483C", "#2F7FE0", "#F5BE2E"
def _chapeau(R, dx=0, dy=0):
    """Un chapeau melon, sur le haut du crâne."""
    X = lambda x: cx(x) + dx
    Y = lambda y: cy(y) + dy
    P(R, catmull([(X(76), Y(50)), (X(78), Y(20)), (X(96), Y(2)), (X(124), Y(2)), (X(142), Y(20)), (X(144), Y(50))], n=10), "#4A4F6B", puff=16, lw=2.4, spec=0.2)
    P(R, [(X(76), Y(36)), (X(144), Y(36)), (X(145), Y(50)), (X(75), Y(50))], "#34A77A", puff=4, lw=1.8, shadow=False)
    P(R, catmull([(X(52), Y(50)), (X(76), Y(44)), (X(110), Y(46)), (X(144), Y(44)), (X(168), Y(50)), (X(150), Y(61)), (X(110), Y(64)), (X(70), Y(61))], n=10), "#4A4F6B", puff=8, lw=2.4, spec=0.2)
def _lunettes(R, dx=0, dy=0):
    X = lambda x: cx(x) + dx
    Y = lambda y: cy(y) + dy
    for x in (88, 132):
        verre = R.mask(circle(X(x), Y(93), 24)); v = verre.padded(2); v.a = v.a * 0.28; R.paint(v, "#DDF3FF", Mat(flat=True))
        M(R, m_sub(R.mask(circle(X(x), Y(93), 27)), R.mask(circle(X(x), Y(93), 20.5))), "#F26A3D", puff=4, lw=1.8, spec=0.5)
    P(R, rrect(X(107), Y(89), 6 * KC, 5.5, 2), "#F26A3D", puff=3, lw=1.6, spec=0.4)
    for a, b in ((66, 54), (154, 166)): P(R, fut([(X(a), Y(90)), (X(b), Y(87))], [5, 4.4]), "#F26A3D", puff=3, lw=1.6, spec=0.4)
def _fleur(R, dx=0, dy=0, main=True):
    x, y = 214 + dx, 176 + dy
    T(R, [(x, y), (x - 3, y + 34), (x - 1, y + 72)], 6, "#4F9A57")
    P(R, leaf((x - 2, y + 34), (x + 24, y + 20), 14, 0.1), "#5FAE68", puff=4, lw=1.6)
    for a in range(7): t = a * 2 * math.pi / 7; P(R, circle(x + 17 * math.cos(t), y + 17 * math.sin(t), 11), "#FF9BC0", puff=6, lw=1.7, spec=0.2)
    rond(R, x, y, 11, OR, puff=6, lw=1.7, spec=0.3)
    if main:  # la main de raton laveur, fermée sur la tige
        P(R, catmull([(x - 40, y + 96), (x - 26, y + 62), (x - 4, y + 52), (x + 14, y + 60), (x + 14, y + 78), (x - 2, y + 92), (x - 14, y + 108)], n=10), "#4A5068", puff=9, lw=2.2)
        for k in range(3): T(R, [(x + 13, y + 60 + k * 8), (x - 2, y + 58 + k * 8)], 1.8, "#33384D")

# ---------- les indices : un signe par trait ----------
SIGNE = (160, 160)
def signe_echarpe(c): return lambda R: (R.push(Affine.T(80, 74) @ Affine.S(0.98) @ Affine.T(-130, -212)), _echarpe(R, c), R.pop())
def signe_chapeau(R): R.push(Affine.T(80, 84) @ Affine.S(0.98) @ Affine.T(-130, -54)); _chapeau(R); R.pop()
def signe_lunettes(R): R.push(Affine.T(80, 80) @ Affine.S(1.02) @ Affine.T(-130, -129)); _lunettes(R); R.pop()
def signe_fleur(R): R.push(Affine.T(76, 50) @ Affine.S(1.2) @ Affine.T(-214, -176)); _fleur(R, main=False); R.pop()
def signe_bec(R):
    """Une tête d'oiseau toute simple, avec un grand bec."""
    P(R, circle(62, 82, 44), "#8FC7E8", puff=16, lw=2.4, spec=0.15); flat(R, R.mask(circle(72, 68, 8)), "#33384D"); flat(R, R.mask(circle(69.5, 65, 2.8)), "#FFFFFF")
    P(R, catmull([(96, 62), (128, 72), (154, 90, "c"), (124, 92), (98, 92)], n=8), "#F2A93B", puff=9, lw=2.4, spec=0.3); P(R, catmull([(98, 92), (122, 93), (142, 100, "c"), (118, 108), (96, 104)], n=8), "#D98A1E", puff=6, lw=2.2, spec=0.25)
def signe_pattes(R):
    """La silhouette d'un animal, et ses quatre pattes bien visibles."""
    P(R, catmull([(30, 60), (14, 44), (12, 26), (22, 40), (40, 50)], n=8), "#C9B79C", puff=5, lw=2.0)
    P(R, circle(126, 48, 22), "#D9C9B0", puff=9, lw=2.2); P(R, circle(113, 28, 8), "#C9B79C", puff=5, lw=1.8); P(R, circle(138, 28, 8), "#C9B79C", puff=5, lw=1.8)
    P(R, rrect(22, 48, 108, 46, 22), "#D9C9B0", puff=14, lw=2.4)
    for x in (28, 53, 84, 109): P(R, rrect(x - 3, 82, 21, 50, 9), "#E08A3C", puff=7, lw=2.2, spec=0.3); P(R, ellipse(x + 8, 134, 14, 9), "#B8601C", puff=5, lw=1.8)
def signe_mer(R):
    for k, (y, c) in enumerate(((56, "#8FD0F0"), (86, "#4AA5DE"), (116, "#2F86C4"))):
        haut = [(8 + 144 * t, y - 11 * math.sin(math.pi * 4 * t + k * 1.3)) for t in np.linspace(0, 1, 33)]
        P(R, haut + [(152, 146), (8, 146)], c, puff=6, lw=2.0, spec=0.25)
def signe_ailes(R):
    """Deux ailes ouvertes : leurs plumes, puis le duvet du dessus."""
    for sg in (-1, 1):
        for k, (a, l) in enumerate(((38, 40), (16, 52), (-6, 60), (-26, 64), (-46, 62))):
            t = math.radians(a); P(R, leaf((80 + sg * 12, 88), (80 + sg * (12 + l * math.cos(t)), 88 + l * math.sin(t)), 21, 0.05 * sg), ("#9CC9E8", "#B2D6EE", "#C9E3F4", "#DDEEF9", "#F1F8FD")[k], puff=6, lw=1.9)
        P(R, catmull([(80 + sg * 3, 100), (80 + sg * 5, 74), (80 + sg * 24, 54), (80 + sg * 44, 48), (80 + sg * 34, 74), (80 + sg * 18, 98)], n=10), "#6FB1DC", puff=8, lw=2.0)
def signe_coquille(R):
    m = R.mask(circle(80, 80, 58)); part(R, m, "#C98C52", Mat(puff=22, line_w=2.6, spec=0.2, tex=0.9))
    pts = [(80 + (52 - 6.6 * t) * math.cos(t * 1.55 + 0.4), 80 + (52 - 6.6 * t) * math.sin(t * 1.55 + 0.4)) for t in np.linspace(0, 7.4, 90)]
    T(R, pts, 5, "#8E5A2C")
def signe_tache(c):
    def d(R):
        P(R, catmull([(80 + r * math.cos(a), 78 + r * 0.92 * math.sin(a)) for a, r in zip(np.linspace(0, 2 * math.pi, 11)[:-1], (58, 50, 62, 48, 60, 52, 63, 47, 58, 52))], n=10), c, puff=16, lw=2.6, spec=0.45)
        P(R, circle(136, 126, 11), c, puff=7, lw=2.0, spec=0.4)
    return d

def signe_taches(R):
    """Le même animal que celui des quatre pattes, avec de grandes taches sur le dos."""
    P(R, catmull([(26, 72), (10, 54), (8, 34), (18, 50), (36, 60)], n=8), "#F3E9D6", puff=5, lw=2.0)
    for x in (28, 50, 86, 108): P(R, rrect(x - 3, 96, 19, 42, 8), "#F3E9D6", puff=6, lw=2.0)
    P(R, circle(128, 50, 23), "#FBF3E4", puff=9, lw=2.2); P(R, circle(114, 29, 8), "#F3E9D6", puff=5, lw=1.8); P(R, circle(141, 29, 8), "#F3E9D6", puff=5, lw=1.8)
    m = R.mask(rrect(16, 52, 118, 64, 28)); part(R, m, "#FBF3E4", Mat(puff=15, line_w=2.4, spec=0.12, tex=0.8))
    for x, y, r, k in ((46, 66, 22, 0), (86, 96, 20, 1), (116, 68, 15, 2), (28, 102, 12, 3)):
        t = R.mask(catmull([(x + r * f * math.cos(a), y + r * 0.84 * f * math.sin(a)) for a, f in zip(np.linspace(k, k + 2 * math.pi, 10)[:-1], (1, 0.9, 1.1, 0.92, 1.05, 0.88, 1.1, 0.94, 1.02))], n=8))
        part(R, m_clip(t, m), "#4A3B48", Mat(puff=4, line_w=1.4, spec=0.1, tex=0.8))
def signe_ferme(R):
    """Une grange rouge : la ferme, comme dans les livres."""
    P(R, ellipse(80, 138, 72, 10), "#8FC46A", puff=5, lw=2.0)
    P(R, [(28, 78), (44, 46), (80, 28), (116, 46), (132, 78), (132, 138), (28, 138)], "#D9584A", puff=10, lw=2.6, tex=1.0)
    P(R, [(14, 74), (34, 38), (80, 16), (126, 38), (146, 74), (134, 78), (118, 46), (80, 29), (42, 46), (26, 78)], "#8A4A34", puff=7, lw=2.4, tex=1.0)
    P(R, rrect(67, 48, 26, 22, 5), "#FFF3DC", puff=3, lw=2.0); P(R, rrect(72, 53, 16, 17, 3), "#6B3B2A", puff=2, lw=1.2, shadow=False)
    P(R, rrect(52, 84, 56, 54, 4), "#FFF3DC", puff=4, lw=2.2); P(R, rrect(58, 90, 44, 48, 2), "#B8402F", puff=3, lw=1.6, shadow=False)
    for a, b in (((60, 92), (100, 136)), ((100, 92), (60, 136))): T(R, [a, b], 6, "#FFF3DC", lisse=False)
    T(R, [(80, 90), (80, 138)], 3, "#7E2A1E", lisse=False)

# ---------- la tour à trois étages ----------
TOUR = (460, 700)
# le milieu et la taille de chaque ouverture : l'appli y pose les places (en bas, au milieu, en haut)
ETAGES = [(230, 566), (230, 404), (230, 242)]
OUVERTURE = (196, 138)
def tour(R):
    x = 230
    ombre(R, x, 684, 178, 12, 0.28)
    m = R.mask(catmull([(x - 150, 682, "c"), (x - 158, 560), (x - 144, 380), (x - 136, 158, "c"), (x + 136, 158, "c"), (x + 144, 380), (x + 158, 560), (x + 150, 682, "c")], n=10))
    pierres = m_union(*[R.mask(rrect(x + px, py, 34, 14, 5)) for px, py in ((-146, 196), (110, 214), (-150, 330), (114, 350), (-154, 470), (118, 492), (-152, 630), (112, 640), (-134, 666), (92, 664))])
    part(R, m, VIOLET, Mat(puff=26, line_w=3.0, tex=1.0, spec=0.12), decal=[(m_clip(pierres, m), VIOLET_F, 0.6)])
    for k in range(6): P(R, rrect(x - 152 + k * 53, 126, 38, 44, 7), VIOLET, puff=8, lw=2.6, tex=0.9)
    P(R, rrect(x - 156, 152, 312, 22, 9), VIOLET_F, puff=7, lw=2.6, tex=0.8)
    # le drapeau
    P(R, rrect(x - 4, 26, 8, 104, 3), "#8E5F37", puff=3, lw=1.8); P(R, catmull([(x + 4, 28, "c"), (x + 52, 34), (x + 92, 48, "c"), (x + 50, 66), (x + 4, 78, "c")], n=8), OR, puff=6, lw=2.2)
    w, h_ = OUVERTURE
    for k, (ox, oy) in enumerate(ETAGES):
        P(R, rrect(ox - w / 2 - 9, oy - h_ / 2 - 9, w + 18, h_ + 14, 30), VIOLET_F, puff=6, lw=2.4, shadow=False)
        P(R, rrect(ox - w / 2, oy - h_ / 2, w, h_, 24), ("#FFE9BE", "#FFDFC4", "#E4EEFB")[k], puff=2, lw=2.0, tex=0.7, shadow=False)
        o = m_sub(R.mask(rrect(ox - w / 2, oy - h_ / 2, w, h_, 24)), R.mask(rrect(ox - w / 2 + 4, oy - h_ / 2 + 12, w - 8, h_, 22))).padded(int(8 * R.S)); o.a = flou(o.a, 6 * R.S) * 0.42; R.paint(m_clip(o, R.mask(rrect(ox - w / 2, oy - h_ / 2, w, h_, 24))), "#6B4DB6", Mat(flat=True))
        P(R, rrect(ox - w / 2 - 16, oy + h_ / 2 - 6, w + 32, 18, 7), BOIS_C, puff=6, lw=2.2, tex=1.0)

# ---------- le coffre et ses clés ----------
COFFRE = (560, 440)
SERRURES = [(160, 292), (280, 292), (400, 292)]
def forme(nom, x, y, r):
    if nom == "rond": return circle(x, y, r)
    if nom == "carre": return arrondi([(x - r * 0.88, y - r * 0.88), (x + r * 0.88, y - r * 0.88), (x + r * 0.88, y + r * 0.88), (x - r * 0.88, y + r * 0.88)], r * 0.22)
    if nom == "triangle": return arrondi([(x, y - r * 1.05), (x + r * 1.08, y + r * 0.82), (x - r * 1.08, y + r * 0.82)], r * 0.24)
    if nom == "etoile": return arrondi([(x + (r * 1.16 if k % 2 == 0 else r * 0.52) * math.sin(k * math.pi / 5), y - (r * 1.16 if k % 2 == 0 else r * 0.52) * math.cos(k * math.pi / 5)) for k in range(10)], r * 0.12)
    if nom == "coeur": return coeur(x, y + r * 0.06, r * 1.04)
    if nom == "lune": return catmull([(x + r * 0.62, y - r * 0.92, "c"), (x - r * 0.26, y - r * 0.92), (x - r * 0.86, y), (x - r * 0.26, y + r * 0.92), (x + r * 0.62, y + r * 0.92, "c"), (x + r * 0.02, y + r * 0.44), (x - r * 0.1, y), (x + r * 0.02, y - r * 0.44)], n=10)
FORMES = {"rond": "#3D8BEA", "carre": "#34A77A", "triangle": "#F2A93B", "etoile": "#E2664F", "coeur": "#E85D9A", "lune": "#8C6BE0"}
def coffre(ouvert):
    def d(R):
        ombre(R, 280, 420, 240, 13, 0.3)
        if ouvert:
            P(R, catmull([(50, 196, "c"), (58, 64), (120, 20), (440, 20), (502, 64), (510, 196, "c")], n=10), BOIS_F, puff=16, lw=3.0, tex=1.2); P(R, catmull([(78, 190, "c"), (84, 78), (134, 44), (426, 44), (476, 78), (482, 190, "c")], n=10), "#6B4A7E", puff=6, lw=2.0, tex=0.8, shadow=False)
            P(R, ellipse(280, 208, 214, 34), "#4A2F5C", puff=2, lw=2.0, shadow=False)
            halo = R.mask(ellipse(280, 206, 170, 62)).padded(int(110 * R.S)); halo.a = flou(halo.a, 26 * R.S) * 0.85; R.paint(m_clip(halo, R.mask(catmull([(78, 190, "c"), (84, 78), (134, 44), (426, 44), (476, 78), (482, 190, "c")], n=10))), "#FFE79A", Mat(flat=True))
        else:
            m = R.mask(catmull([(40, 206, "c"), (46, 126), (96, 66), (180, 46), (380, 46), (464, 66), (514, 126), (520, 206, "c")], n=10)); part(R, m, BOIS, Mat(puff=24, line_w=3.0, tex=1.3, spec=0.12))
            for y in (92, 134, 172): flat(R, m_clip(R.line_mask([(30, y), (530, y)], 2.4, smooth_it=False), m), "#A86F3E")
            for x in (112, 448): M(R, m_clip(R.mask(rrect(x - 17, 30, 34, 190, 2)), m), LAITON, puff=7, lw=2.2, spec=0.45, shadow=False)
        devant = R.mask(arrondi([(36, 202), (524, 202), (508, 416), (52, 416)], 12)); part(R, devant, BOIS, Mat(puff=18, line_w=3.0, tex=1.3, spec=0.12))
        for y in (256, 330, 376): flat(R, m_clip(R.line_mask([(30, y), (530, y)], 2.4, smooth_it=False), m_grow(devant, -2 * R.S)), "#A86F3E")
        P(R, rrect(28, 194, 504, 34, 9), LAITON, puff=8, lw=2.6, spec=0.45)
        for x in (74, 486): P(R, arrondi([(x - 20, 226), (x + 20, 226), (x + 18, 416), (x - 18, 416)], 4), LAITON, puff=7, lw=2.2, spec=0.45, shadow=False); [rond(R, x, y, 5, LAITON_F, puff=4, lw=1.4, spec=0.5, shadow=False) for y in (250, 320, 394)]
    return d
SERRURE = (120, 150)
def serrure(nom):
    """Une plaque de laiton et son trou, de la forme de sa clé."""
    def d(R):
        P(R, rrect(10, 8, 100, 132, 24), LAITON, puff=9, lw=2.6, spec=0.45); P(R, rrect(18, 16, 84, 116, 18), LAITON_C, puff=3, lw=1.6, spec=0.3, shadow=False)
        P(R, forme(nom, 60, 74, 31), "#4A3580", puff=2, lw=2.2, shadow=False)
        for x, y in ((28, 26), (92, 26), (28, 122), (92, 122)): rond(R, x, y, 4, LAITON_F, puff=3, lw=1.2, spec=0.5, shadow=False)
    return d
CLE = (130, 230)
def cle(nom):
    c = FORMES[nom]
    def d(R):
        for y, l in ((186, 30), (206, 22)): P(R, rrect(66, y, l, 13, 3), LAITON, puff=5, lw=2.0, spec=0.45)
        P(R, rrect(57, 96, 16, 126, 7), LAITON, puff=7, lw=2.4, spec=0.5)
        P(R, rrect(48, 104, 34, 12, 5), LAITON_F, puff=5, lw=1.8, spec=0.4)
        P(R, forme(nom, 65, 58, 49), LAITON, puff=12, lw=2.6, spec=0.45); P(R, forme(nom, 65, 58, 36), c, puff=7, lw=1.8, spec=0.4, shadow=False)
    return d

ELEMENTS = {
    "cassetetes/balance-pied": dict(cadre=CADRE_BALANCE, dessin=balance_pied, S=1.7), "cassetetes/balance-fleau": dict(cadre=CADRE_BALANCE, dessin=balance_fleau, S=1.7),
    "cassetetes/balance-plateau": dict(cadre=CADRE_PLATEAU, dessin=balance_plateau, S=1.7), "cassetetes/cube": dict(cadre=CUBE, dessin=cube, S=1.7),
    **{f"cassetetes/poupee-{k}": dict(cadre=POUPEE, dessin=poupee(k), S=1.4) for k in range(1, 6)},
    **{f"cassetetes/crayon-{k}": dict(cadre=(90, HAUTEUR_CRAYON), dessin=crayon(k, t), S=1.3) for k, t in zip(range(1, 6), (0.4, 0.5, 0.63, 0.8, 1))},
    "cassetetes/etagere": dict(cadre=ETAGERE, dessin=etagere, S=1.3),
    "cassetetes/boite-bleue": dict(cadre=BOITE, dessin=boite("#5B9BE8", "#2F6FC0", "#CFE4FB"), S=1.7), "cassetetes/boite-orange": dict(cadre=BOITE, dessin=boite("#F2A05A", "#C46A24", "#FFE3CB"), S=1.7),
    "cassetetes/grille-3": dict(cadre=GRILLE, dessin=grille(3), S=1.5), "cassetetes/grille-4": dict(cadre=GRILLE, dessin=grille(4), S=1.5),
    "cassetetes/cadeau": dict(cadre=CADEAU, dessin=cadeau, S=1.7), "cassetetes/cadeau-ouvert": dict(cadre=CADEAU, dessin=cadeau_ouvert, S=1.7),
    "cassetetes/cousin": dict(cadre=COUSIN, dessin=cousin, S=1.6),
    **{f"cassetetes/cousin-{n}": dict(cadre=COUSIN, dessin=(lambda R, c=c: _echarpe(R, c)), S=1.6) for n, c in (("rouge", ROUGE), ("bleue", BLEUE), ("jaune", JAUNE))},
    "cassetetes/cousin-chapeau": dict(cadre=COUSIN, dessin=_chapeau, S=1.6), "cassetetes/cousin-lunettes": dict(cadre=COUSIN, dessin=_lunettes, S=1.6), "cassetetes/cousin-fleur": dict(cadre=COUSIN, dessin=_fleur, S=1.6),
    **{f"cassetetes/signe-{n}": dict(cadre=SIGNE, dessin=f, S=1.5) for n, f in {
        "chapeau": signe_chapeau, "lunettes": signe_lunettes, "rouge": signe_echarpe(ROUGE), "bleue": signe_echarpe(BLEUE), "jaune": signe_echarpe(JAUNE), "fleur": signe_fleur, "bec": signe_bec, "pattes": signe_pattes,
        "mer": signe_mer, "ailes": signe_ailes, "coquille": signe_coquille, "gris": signe_tache("#9AA0B4"), "vert": signe_tache("#3FA864"), "rose": signe_tache("#FF8FB8"), "bleu": signe_tache("#3F8FE0"), "taches": signe_taches, "ferme": signe_ferme}.items()},
    "cassetetes/tour": dict(cadre=TOUR, dessin=tour, S=1.4),
    "cassetetes/coffre-ferme": dict(cadre=COFFRE, dessin=coffre(False), S=1.5), "cassetetes/coffre-ouvert": dict(cadre=COFFRE, dessin=coffre(True), S=1.5),
    **{f"cassetetes/serrure-{n}": dict(cadre=SERRURE, dessin=serrure(n), S=1.6) for n in FORMES}, **{f"cassetetes/cle-{n}": dict(cadre=CLE, dessin=cle(n), S=1.6) for n in FORMES},
}
