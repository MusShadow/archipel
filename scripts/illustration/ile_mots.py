"""Île des Mots (livraison 3) : la cabane de lecture (Lis et trouve), l'établi des syllabes, la conque où chante Mona,
le grand livre des histoires. Mona la baleine salue depuis la mer. Couleur de l'île : corail.
Livraison 6 : le tableau noir de « J'écris avec Mona » (une capitale et des boucles attachées, à la craie), et les trois
tablettes de « Les sons de Mona » (S, O, N en lettres de sable, au bord de la crique). L'île a ses six lieux."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf
import decors as D
import hotes as HT
import ile_commun as C

CORAIL, CORAIL_F, CREME = "#FF7F50", "#E2603A", "#FFF4E2"
DISPOSITION = {
    "emplacements": {"A": (318, 470), "B": (842, 496), "C": (560, 660), "D": (590, 398), "E": (990, 640), "F": (368, 676)},
    "lieux": {"lis": "A", "syllabes": "B", "chants": "C", "ecrire": "D", "histoires": "E", "sons": "F"},
    "pastilles": {"lis": (272, 547), "syllabes": (842, 540), "chants": (648, 758), "ecrire": (572, 455), "histoires": (952, 736), "sons": (392, 736)},
    "plume": (726, 330),
    # où Plume vole quand elle conseille ce lieu, et où se pose sa bulle à côté d'elle (x, y, puis l'écart de la bulle) :
    # les tablettes sont petites, elle reste à gauche et sa bulle au-dessus, pour ne pas les cacher ; devant la conque et
    # devant le livre, elle vole plus bas que d'habitude, sous l'étiquette du lieu d'au-dessus
    "perchoirs": {"sons": (262, 616, 140, -104), "chants": (484, 582, 168, -38), "histoires": (852, 636, 190, -56)},
    "animes": ["mona"],
    # décor vivant (livraison 4) : l'hôte, et la surprise propre à l'île (Mona souffle un grand jet d'eau)
    "vivant": {"hote": "mona", "surprise": {"type": "souffle", "point": [227, 702]}},
}
COTE = C.crique(C.contour(seed=21, amp=(22, 12), ondes=(2, 5)))

def base(R):
    C.ciel_mer(R, nuages=((200, 96, 0.92, 4), (690, 126, 0.6, 5), (1010, 84, 0.82, 6)))
    C.ile(R, COTE, herbe=("#A8D67F", "#84C366"), seed=21)
    C.chemin(R, [([(352, 706), (336, 650), (330, 598)], 15), ([(300, 626), (420, 642), (510, 652), (560, 690)], 13),
                 ([(560, 690), (680, 642), (780, 594), (842, 566)], 12), ([(790, 598), (880, 650), (962, 704)], 12)], seed=57)
    for (x, y, rx, ry, sd) in ((104, 528, 20, 14, 31), (128, 546, 12, 8, 32), (1118, 566, 18, 12, 33), (850, 690, 13, 9, 34)):
        D.rock(R, x, y, rx, ry, seed=sd)
    D.round_tree(R, 1048, 618, 0.72, seed=28, fruit="#FFC145")
    D.palm(R, 1084, 506, 1.0, lean=-14, seed=12)
    D.palm(R, 126, 604, 0.9, lean=-10, seed=13)
    for (fx, fy, c) in ((420, 694, CORAIL), (700, 706, "#FFC145"), (510, 566, "#E85D9A"), (700, 470, CORAIL), (1030, 596, "#FFC145")):
        D.flower_stem(R, fx, fy, c, h=14)
    # fanions à lettres, du tableau noir à un poteau
    C.poteau(R, 774, 452, 86)
    C.fanions(R, (656, 356), (774, 370), [CORAIL, "#FFC145", "#3D8BEA", "#34B37A", "#E85D9A"], n=5, creux=14, lettres="aeiou")

def remplissage(R, ident):
    if ident == "D":
        D.round_tree(R, 540, 370, 0.92, seed=24, fruit=CORAIL)
        D.bush(R, 612, 398, 0.85, seed=25, flowers="#FFC145")
    elif ident == "F":
        D.bush(R, 176, 618, 0.78, "#56A84A", seed=26, flowers=CORAIL)
        D.flower_stem(R, 214, 600, "#E85D9A")
    else:
        x, y = DISPOSITION["emplacements"][ident]
        D.bush(R, x, y - 14, 0.9, seed=27, flowers=CORAIL)

# ---------------------------------------------------------------------------- lieux
def lis(R):
    """Lis et trouve : la cabane de lecture, sa pile de livres et son panneau « abc »."""
    x, y = 318, 478
    C.cabane(R, x, y, 176, 96, mur=CREME, toit=CORAIL, porte="#A8703F")
    # étagère de livres sous l'auvent (à droite de la porte)
    for k, (c, hh) in enumerate((("#3D8BEA", 30), ("#FFC145", 26), ("#34B37A", 32), ("#E85D9A", 28))):
        part(R, R.mask(rrect(x + 22 + k * 11, y - 18 - hh, 10, hh, 2)), c, Mat(puff=2, line_w=0.9), shadow=False)
    # pile de livres à gauche, posée dans l'herbe
    for k, (c, w) in enumerate((("#E2603A", 46), ("#3D8BEA", 42), ("#FFC145", 38))):
        yy = y + 4 - k * 11
        part(R, R.mask(rrect(x - 132 - w / 2 + k * 3, yy - 11, w, 11, 3)), c, Mat(puff=3, profile="pillow", line_w=1.0),
             decal=[(R.mask(rrect(x - 132 - w / 2 + k * 3 + w - 8, yy - 9, 5, 7, 1)), "#FFFDF4", 0.3)])
    # enseigne sur le toit
    part(R, R.mask(rrect(x - 34, y - 160, 68, 30, 7)), "#C98B55", Mat(puff=4, profile="pillow", line_w=1.2, tex=1.0))
    flat(R, D.text_mask(R, "abc", x, y - 146, 19), "#4A2C1C")

def syllabes(R):
    """L'atelier des syllabes : l'établi, les cubes à lettres, le parasol corail."""
    x, y = 842, 494
    # parasol
    C.poteau(R, x + 54, y, 150)
    dome = R.mask(catmull([(x - 40, y - 132), (x + 4, y - 174), (x + 54, y - 186), (x + 104, y - 174), (x + 148, y - 132), (x + 54, y - 140)], n=10))
    bandes = m_union(*[R.mask(np.array([(x + 54, y - 186), (x - 40 + k * 47, y - 128), (x - 16 + k * 47, y - 128)], float)) for k in range(0, 5, 2)])
    part(R, dome, CREME, Mat(puff=10, profile="pillow", line_w=1.5, tex=0.9), decal=[(m_clip(bandes, dome), CORAIL, 0.4)])
    C.table(R, x, y, w=164, h=46, c="#C98B55")
    for k, (lettre, c) in enumerate((("m", CORAIL), ("a", "#3D8BEA"), ("p", "#34B37A"), ("o", "#FFC145"))):
        C.cube(R, x - 54 + k * 34, y - 58, 1.05, c, lettre)
    C.cube(R, x - 30, y - 88, 0.95, "#E85D9A", "l")
    # caisse de cubes au pied de l'établi
    part(R, R.mask(rrect(x - 132, y - 28, 50, 30, 4)), "#B98250", Mat(puff=4, profile="pillow", line_w=1.2, tex=1.0))
    for k, c in enumerate(("#3D8BEA", CORAIL, "#34B37A")):
        C.cube(R, x - 120 + k * 15, y - 26, 0.6, c)

def chants(R):
    """Les chants de Mona : une conque géante en coquille Saint-Jacques, sa petite scène, les notes qui s'envolent."""
    x, y = 560, 666
    D.ground_shadow(R, x + 8, y + 4, 110, 14, 0.24, dx=6, blur=5)
    scene = R.mask(ellipse(x, y - 6, 112, 22))
    part(R, scene, "#C98B55", Mat(puff=6, profile="pillow", line_w=1.4, tex=1.0), decal=[(R.mask(ellipse(x, y - 10, 104, 15)), "#D9A26E", 2.0)])
    # coquille : un éventail de côtes, ouvert vers nous
    n = 9
    cotes = []
    for k in range(n):
        a0 = math.radians(196 + k * (148 / n))
        a1 = math.radians(196 + (k + 1) * (148 / n))
        cotes.append(np.array([(x, y - 20), (x + math.cos(a0) * 118, y - 20 + math.sin(a0) * 132), (x + math.cos((a0 + a1) / 2) * 128, y - 20 + math.sin((a0 + a1) / 2) * 142),
                               (x + math.cos(a1) * 118, y - 20 + math.sin(a1) * 132)], float))
    coquille = m_fuse(m_union(*[R.mask(catmull([tuple(p) for p in c], n=6)) for c in cotes]), 2 * R.S)
    sillons = m_union(*[R.line_mask([(x, y - 22), (x + math.cos(math.radians(196 + k * (148 / n))) * 120, y - 20 + math.sin(math.radians(196 + k * (148 / n))) * 134)], 1.6, smooth_it=False) for k in range(1, n)])
    part(R, coquille, "#FFD3C2", Mat(puff=16, line_w=1.6, tex=0.8, spec=0.12),
         decal=[(m_clip(sillons, coquille), "#F2A58A", 0.6), (R.mask(ellipse(x, y - 70, 60, 44)), "#FFE6DB", 8.0)])
    part(R, R.mask(ellipse(x, y - 18, 26, 12)), "#F7B79F", Mat(puff=4, line_w=1.1), shadow=False)
    # notes de musique qui sortent de la conque (sur les côtés : l'étiquette du tableau noir est juste au-dessus ; celle de
    # gauche, plus haut que l'image des tablettes « S O N », qui prendrait le doigt à sa place)
    for (nx, ny, s, c) in ((x - 108, y - 138, 1.0, CORAIL), (x + 2, y - 84, 1.2, "#3D8BEA"), (x + 128, y - 66, 1.0, "#E85D9A")):
        C.note(R, nx, ny, s, c)

def tableau(R):
    """J'écris avec Mona : un tableau noir d'école sur ses deux pieds, une capitale A et des boucles attachées à la
    craie sur une ligne d'écriture ; dans l'auget, des craies et la brosse ; au pied, une étoile de mer."""
    x, y = DISPOSITION["emplacements"]["D"]
    x -= 20  # un peu à gauche : la guirlande de lettres part de son montant droit
    bois, bois_f = "#A9703F", "#8E5F37"
    D.ground_shadow(R, x + 8, y + 3, 92, 10, 0.26, dx=6, blur=5)
    # les deux pieds, avec leur patin au sol
    for px in (x - 78, x + 78):
        part(R, R.mask(rrect(px - 5, y - 182, 10, 182, 3)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
        part(R, R.mask(rrect(px - 20, y - 8, 40, 9, 4)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
    # le cadre et l'ardoise verte
    part(R, R.mask(rrect(x - 90, y - 176, 180, 120, 7)), bois, Mat(puff=3, profile="pillow", line_w=1.3, tex=1.0))
    part(R, R.mask(rrect(x - 81, y - 167, 162, 102, 3)), "#2F5D50", Mat(puff=2, line_w=0.8, tex=0.9), shadow=False)
    craie, jaune = "#F4F1E8", "#FFE08A"
    # la capitale A (trois traits, à la craie blanche)
    ax, ay = x - 48, y - 116
    flat(R, R.line_mask([(ax - 17, ay + 30), (ax, ay - 30), (ax + 17, ay + 30)], 3.4, smooth_it=False), craie)
    flat(R, R.line_mask([(ax - 9, ay + 10), (ax + 9, ay + 10)], 3.4, smooth_it=False), craie)
    # la ligne d'écriture et quatre boucles attachées, à la craie jaune (comme le e et le l de la cursive)
    yb = y - 88
    flat(R, R.line_mask([(x - 20, yb + 1), (x + 72, yb + 1)], 1.3, smooth_it=False), "#8FB0A5")
    a, b = 2.3, 11.0
    t = np.linspace(-0.6, 4 * 2 * math.pi - 1.2, 160)
    boucles = [(x - 14 + a * u - b * math.sin(u) * 0.6, yb - b * (1 - math.cos(u))) for u in t]
    flat(R, R.line_mask(boucles, 2.8), jaune)
    # l'auget sous l'ardoise : trois craies et la brosse
    part(R, R.mask(rrect(x - 84, y - 60, 168, 9, 3)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
    for k, cc in enumerate((craie, jaune, "#F6B8C8")):
        part(R, R.mask(rrect(x - 66 + k * 16, y - 67, 12, 6, 3)), cc, Mat(puff=1.5, line_w=0.8), shadow=False)
    part(R, R.mask(rrect(x + 28, y - 72, 34, 12, 4)), "#D9A26E", Mat(puff=3, profile="pillow", line_w=1.0, tex=1.0), shadow=False)
    part(R, R.mask(rrect(x + 28, y - 63, 34, 5, 2)), "#5B6475", Mat(puff=1.5, line_w=0.8), shadow=False)
    # Mona a laissé une étoile de mer au pied du tableau
    ex, ey = x + 32, y - 10
    D.ground_shadow(R, ex + 3, ey + 11, 18, 4, 0.22, dx=3, blur=3)
    branches = [(ex + math.cos(-math.pi / 2 + k * math.pi / 5) * (19 if k % 2 == 0 else 8.5), ey + math.sin(-math.pi / 2 + k * math.pi / 5) * (17 if k % 2 == 0 else 7.5)) for k in range(10)]
    part(R, R.mask(catmull(branches, n=6)), CORAIL, Mat(puff=5, line_w=1.1, tex=0.9),
         decal=[(R.mask(circle(ex + math.cos(-math.pi / 2 + k * 2 * math.pi / 5) * 9, ey + math.sin(-math.pi / 2 + k * 2 * math.pi / 5) * 8, 1.7)), CREME, 0.4) for k in range(5)])

def sons(R):
    """Les sons de Mona : trois tablettes de bois aux lettres de sable (S, O, N : « son »), sur leur petit présentoir, et
    un coquillage d'où sort un son. Consonnes roses, voyelle bleue, comme les lettres rugueuses de Montessori."""
    x, y = DISPOSITION["emplacements"]["F"]
    bois, bois_f = "#C98B55", "#8E5F37"
    D.ground_shadow(R, x + 2, y + 2, 60, 8, 0.26, dx=3, blur=4)  # courte à droite : l'image ne passe pas sur la conque
    # le présentoir : deux pieds, le fond et la tablette où reposent les lettres
    for px in (x - 46, x + 46):
        part(R, R.mask(rrect(px - 4, y - 34, 8, 34, 2)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
        part(R, R.mask(rrect(px - 11, y - 5, 22, 7, 3)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
    part(R, R.mask(rrect(x - 62, y - 76, 124, 44, 6)), bois, Mat(puff=3, profile="pillow", line_w=1.2, tex=1.0))
    for k, (lettre, c, dy) in enumerate((("S", "#F08FA8", 0), ("O", "#5AA2EE", -5), ("N", "#F08FA8", 0))):
        cx, haut = x - 39 + k * 39, y - 88 + dy
        part(R, R.mask(rrect(cx - 17, haut, 34, 50 - dy, 5)), c, Mat(puff=3, profile="pillow", line_w=1.2, tex=0.8))
        # la lettre, en sable : un trait clair, épais, avec quelques grains plus foncés
        m = D.text_mask(R, lettre, cx, haut + 25, 31)
        flat(R, m, "#FFF1CE")
        rng = np.random.default_rng(40 + k)
        grains = m_union(*[R.mask(circle(cx + rng.uniform(-13, 13), haut + 25 + rng.uniform(-14, 14), 0.8)) for _ in range(26)])
        flat(R, m_clip(grains, m), "#D9B26A")
    part(R, R.mask(rrect(x - 66, y - 40, 132, 10, 4)), bois_f, Mat(puff=2.5, profile="pillow", line_w=1.1, tex=1.0))
    # le coquillage, au pied, et le son qui en sort (deux arcs)
    ex, ey = x - 8, y - 4
    coque = R.mask(catmull([(ex - 17, ey + 3), (ex - 15, ey - 11), (ex - 2, ey - 19), (ex + 12, ey - 13), (ex + 15, ey), (ex + 2, ey + 7)], n=8))
    part(R, coque, "#FFD3C2", Mat(puff=6, line_w=1.2, tex=0.8), decal=[(R.mask(ellipse(ex + 9, ey - 3, 5, 7)), "#E98C74", 0.8)])
    flat(R, m_clip(R.line_mask([(ex - 14, ey - 4), (ex - 4, ey - 13), (ex + 6, ey - 13)], 1.4), coque), "#E9A38E")
    for r in (10, 17):
        flat(R, R.line_mask([(ex + 14 + math.cos(math.radians(a)) * r, ey - 5 + math.sin(math.radians(a)) * r) for a in range(-42, 43, 12)], 2.4), CORAIL_F)

def histoires(R):
    """Mes histoires : le grand livre ouvert sur son pupitre, sous un arbre, et un coussin pour écouter."""
    x, y = 962, 680
    # un peu plus petit et plus bas : l'étiquette de l'atelier des syllabes tient entre la table et le livre
    R.push(Affine.T(x, y) @ Affine.S(0.82) @ Affine.T(-x, -y))
    D.ground_shadow(R, x + 6, y + 2, 54, 9, 0.26, dx=4, blur=4)
    # pupitre
    part(R, R.mask(rrect(x - 6, y - 56, 12, 56, 3)), "#8E5F37", Mat(puff=3, line_w=1.0, tex=1.0))
    part(R, R.mask(rrect(x - 30, y - 6, 60, 8, 3)), "#8E5F37", Mat(puff=3, line_w=1.0, tex=1.0))
    plateau = R.mask(np.array([(x - 58, y - 52), (x + 58, y - 52), (x + 50, y - 70), (x - 50, y - 70)], float))
    part(R, plateau, "#A8703F", Mat(puff=3, profile="pillow", line_w=1.2, tex=1.0))
    # grand livre ouvert, les pages relevées
    for sx in (-1, 1):
        page = R.mask(catmull([(x, y - 64), (x + sx * 26, y - 70), (x + sx * 56, y - 66), (x + sx * 58, y - 116), (x + sx * 28, y - 124), (x, y - 114)], n=6))
        part(R, page, "#FFFDF4", Mat(puff=5, profile="pillow", line_w=1.3, tex=0.6))
        for k in range(4):
            yy = y - 106 + k * 10
            flat(R, R.line_mask([(x + sx * 10, yy + 2), (x + sx * 30, yy - 1), (x + sx * 50, yy + 1)], 1.5), "#C9B79A")
    part(R, R.mask(catmull([(x - 62, y - 64), (x, y - 56), (x + 62, y - 64), (x + 60, y - 58), (x, y - 50), (x - 60, y - 58)], n=6)), CORAIL, Mat(puff=3, line_w=1.2))
    # coussin et petite étoile qui brille
    coussin = R.mask(catmull([(x - 92, y + 14), (x - 74, y - 4), (x - 40, y - 2), (x - 26, y + 14), (x - 58, y + 22)], n=8))
    part(R, coussin, "#8C6BE0", Mat(puff=8, profile="pillow", line_w=1.3, tex=0.9), decal=[(R.mask(circle(x - 58, y + 8, 4)), "#B9A4F2", 1.0)])
    R.pop()

def anime(R, nom):
    if nom == "mona":
        # Mona nage dans sa crique, au pied de la cabane de lecture
        x, y = 215, 728
        R.paint(R.mask(ellipse(x + 4, y + 40, 74, 13)), "#BDEDE6", Mat(puff=4, profile="pillow", line=False, tex=0.4))
        HT.mona(R, x, y, 0.46, expr="content", salut=True)
        for k in range(3):
            xx = x - 58 + k * 42
            flat(R, R.line_mask([(xx, y + 46), (xx + 10, y + 41), (xx + 20, y + 46), (xx + 30, y + 41)], 2.4), "#F2FBF8")
    else:
        raise KeyError(nom)

def lieu(R, activite):
    {"lis": lis, "syllabes": syllabes, "chants": chants, "ecrire": tableau, "histoires": histoires, "sons": sons}[activite](R)

DESSINS = {"base": base, "remplissage": remplissage, "lieu": lieu, "anime": anime}
