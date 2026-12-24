"""Écrans d'île d'Archipel 2 : un décor de base, six emplacements, un lieu dessiné à part pour chaque activité.

Un lieu est rendu seul, avec son ombre, puis posé dans son emplacement : ajouter une activité ne demande jamais de
redessiner l'île. Un emplacement libre montre son « remplissage » (buissons, fleurs, arbre), rendu à part lui aussi.
Repère : 1194 x 834 px CSS (iPad Pro 11 en paysage), rendu à l'échelle 2."""
import math
import numpy as np
from moteur import *
import decors as D
import personnages as P
from personnages import part, flat

W, H = D.W, D.H

# Disposition de chaque île dessinée : emplacements (point au sol du lieu), lieu de chaque activité, pastilles
# (centre de l'étiquette du lieu). Les îles pas encore dessinées utilisent la disposition générique de src/iles.ts.
DISPOSITIONS = {
    "nombres": {
        "emplacements": {"A": (318, 470), "B": (842, 496), "C": (560, 660), "D": (590, 398), "E": (858, 332), "F": (232, 652)},
        "lieux": {"marche": "A", "nenuphars": "B", "partage": "C", "chiffres": "D", "defis": "E"},
        "pastilles": {"marche": (318, 612), "nenuphars": (842, 630), "partage": (560, 750), "chiffres": (585, 458), "defis": (866, 398)},
        "plume": (726, 330),
        # à gauche du toit de la maison du 5, ou entre l'ardoise et la maison : sa bulle ne cache ni la maison ni une étiquette
        "perchoirs": {"defis": (772, 222, 138, -56), "nenuphars": (692, 358, 62, -104)},
        "animes": ["bateau", "bras", "basile-cligne", "grenouille"],  # rendus à part pour bouger seuls (livraison 4)
        # Basile est à son étal (le lieu du marché) : son bras salue, ses yeux clignent ; la grenouille de l'étang saute
        # quand on la touche ; la surprise de l'île : un poisson saute dans l'étang
        "vivant": {"roles": {"basile-cligne": "cligne"}, "pivots": {"bateau": (82, 772), "bras": (357, 466), "grenouille": (646, 540)},
                   "surprise": {"type": "poisson", "point": [884, 548]}},
    },
}

# ---------------------------------------------------------------------------- île des Nombres
def nombres_base(R):
    """Ciel, mer, île, chemin et la végétation qui n'occupe aucun emplacement."""
    D.sky(R)
    for (x, y, s, sd) in ((150, 112, 1.0, 1), (820, 96, 0.72, 2), (1040, 150, 0.85, 3)):
        D.cloud(R, x, y, s, sd)
    D.far_islands(R)
    D.sea(R, None)
    D.island(R)
    D.path(R)
    for (x, y, rx, ry, sd) in ((96, 520, 20, 14, 21), (120, 536, 13, 9, 22), (1120, 560, 18, 12, 23)):
        D.rock(R, x, y, rx, ry, seed=sd)
    D.palm(R, 1078, 500, 1.05, lean=-14, seed=8)
    D.palm(R, 122, 598, 0.92, lean=-10, seed=9)
    for (fx, fy, c) in ((402, 690, "#FF7F50"), (720, 702, "#FFC145"), (520, 560, "#FF7F50"), (700, 470, "#E85D9A")):
        D.flower_stem(R, fx, fy, c, h=14)
    D.rock(R, 860, 666, 14, 10, seed=3)
    D.rock(R, 300, 696, 11, 8, seed=4)
    D.bush(R, 970, 628, 0.95, seed=10, flowers="#E85D9A")
    D.rock(R, 1018, 652, 15, 10, seed=24)
    D.flower_stem(R, 1040, 612, "#FFC145", h=14)
    D.dock_boat(R, part_="ponton")

def nombres_remplissage(R, ident):
    """Ce qui occupe un emplacement libre : il disparaît quand une activité y prend place."""
    if ident == "D":
        D.round_tree(R, 520, 368, 0.95, seed=4, fruit="#E5483F")
        D.bush(R, 600, 396, 0.9, seed=6, flowers="#FF7F50")
        D.bush(R, 676, 386, 0.72, "#56A84A", seed=7)
        D.flower_stem(R, 640, 430, "#FFC145", h=14)
    elif ident == "F":
        D.bush(R, 244, 650, 0.8, "#56A84A", seed=11, flowers="#FFC145")
        D.flower_stem(R, 196, 616, "#E85D9A")
        D.flower_stem(R, 176, 642, "#FF7F50", h=14)
    elif ident == "A":
        D.bush(R, 318, 452, 0.9, seed=13, flowers="#FFC145")
    elif ident == "B":
        D.bush(R, 842, 480, 0.9, seed=14, flowers="#E85D9A")
    elif ident == "C":
        D.bush(R, 560, 646, 0.9, seed=15, flowers="#FF7F50")

def nombres_lieu(R, activite):
    e = DISPOSITIONS["nombres"]["emplacements"]
    if activite == "marche":
        D.stall(R, *e["A"], arm="sans", enseigne=False)   # le bras qui salue est un calque à part ; l'ardoise des chiffres est à côté
    elif activite == "nenuphars":
        D.pond(R, *e["B"], with_frog=False)   # la grenouille est un calque à part : elle saute
    elif activite == "partage":
        D.picnic(R, *e["C"])
    elif activite == "chiffres":
        ardoise_trottoir(R, *e["D"])
    elif activite == "defis":
        maison_du_cinq(R, *e["E"])
    else:
        raise KeyError(activite)

def ardoise_trottoir(R, cx=590, cy=398):
    """Les chiffres de Basile (livraison 6, lot 1) : son ardoise de marché, un chevalet de trottoir où les chiffres
    1, 2, 3 sont écrits à la craie (l'enseigne de l'étal s'est installée ici), et trois pommes dessinées dessous.
    L'ardoise reste entre l'étal et l'étang : chaque point de son dessin répond à son lieu (tests/e2e/vivant.py)."""
    cx = cx - 6
    bois, bois_f = "#C98D58", "#9E6538"
    D.ground_shadow(R, cx + 8, cy + 3, 64, 9, 0.28, dx=6, blur=5)
    # le panneau de derrière dépasse un peu : on voit ses pieds
    for px in (cx - 46, cx + 46):
        part(R, R.mask(rrect(px - 4, cy - 18, 8, 20, 2)), bois_f, Mat(puff=2, line_w=1.0, tex=1.0))
    face = R.mask(np.array([(cx - 48, cy - 160), (cx + 48, cy - 160), (cx + 56, cy), (cx - 56, cy)], float))
    part(R, face, bois, Mat(puff=4, profile="pillow", line_w=1.4, tex=1.0))
    ardoise = R.mask(np.array([(cx - 39, cy - 151), (cx + 39, cy - 151), (cx + 45, cy - 18), (cx - 45, cy - 18)], float))
    part(R, ardoise, "#2F4F4A", Mat(puff=2, line_w=0.8, tex=0.9), shadow=False)
    flat(R, D.text_mask(R, "Basile", cx, cy - 136, 13), "#FFE08A")
    # 1, 2, 3 à la craie
    flat(R, D.text_mask(R, "1 2 3", cx, cy - 92, 32), "#F4F1E8")
    # trois petites pommes dessinées dessous, à la craie rouge
    for k in range(3):
        px, py = cx - 22 + k * 22, cy - 46
        flat(R, R.line_mask(catmull([(px, py - 7), (px + 7, py - 4), (px + 6, py + 5), (px, py + 7), (px - 6, py + 5), (px - 7, py - 4)], n=6, closed=True), 2.2, closed=True), "#F08A84")
        flat(R, R.line_mask([(px, py - 7), (px + 2, py - 12)], 1.8, smooth_it=False), "#A7D39A")

def maison_du_cinq(R, cx=858, cy=332):
    """Les défis de Basile (livraison 6, lot 6) : la maison du 5 ; à chaque étage, deux nombres (ou des pommes) qui font 5. Elle est
    derrière l'étang, et finit au-dessus de lui (y = 374) : là où leurs dessins se couvriraient, un seul des deux répondrait au doigt."""
    import defis as F
    k = 0.3
    D.ground_shadow(R, cx, cy + 24, 58, 9, 0.26, dx=2, blur=4)
    R.push(Affine.T(cx - 5 - 240 * k, cy + 26 - 622 * k) @ Affine.S(k)); F.maison(R)
    flat(R, D.text_mask(R, "5", 240, 118, 82 * k), F.BLEU_N)
    for x, n in ((144, 2), (336, 3)):
        for j in range(n): px = x + (j - (n - 1) / 2) * 46; part(R, R.mask(circle(px, 372, 20)), "#E2564A", Mat(puff=8, line_w=3.0, spec=0.35)); flat(R, R.line_mask([(px, 354), (px + 4, 340)], 5), "#7A4A2C")
    for y, (a, b) in ((236, ("1", "4")), (500, ("4", "1"))): flat(R, D.text_mask(R, a, 144, y, 72 * k), F.BLEU_N); flat(R, D.text_mask(R, b, 336, y, 72 * k), F.ORANGE_N)
    R.pop()

def nombres_anime(R, nom):
    e = DISPOSITIONS["nombres"]["emplacements"]
    if nom == "bateau":
        D.dock_boat(R, part_="bateau")
    elif nom == "bras":
        cx, cy = e["A"]
        P.basile(R, cx + 2, cy + 4, 0.8, wave=True, full=False, arm="seul")
    elif nom == "basile-cligne":
        # le visage de Basile, les yeux fermés, posé sur l'étal le temps d'un clignement
        import vivant as V
        cx, cy = e["A"]
        D.stall(R, cx, cy, arm="sans", expr="cligne")
        V.garder(R, R.mask(ellipse(cx + 2, cy - 64, 30, 18)))
    elif nom == "grenouille":
        cx, cy = e["B"]
        P.frog(R, cx - 196, cy + 14, 0.62)
    else:
        raise KeyError(nom)

DESSINS = {"nombres": {"base": nombres_base, "remplissage": nombres_remplissage, "lieu": nombres_lieu, "anime": nombres_anime}}

# ---------------------------------------------------------------------------- îles de la livraison 3
import ile_mots, ile_enigmes, ile_decouvertes, ile_atelier, ile_coeur, ile_port, ile_ciel
for _id, _m in (("mots", ile_mots), ("enigmes", ile_enigmes), ("decouvertes", ile_decouvertes), ("atelier", ile_atelier), ("coeur", ile_coeur), ("port", ile_port), ("ciel", ile_ciel)):
    DISPOSITIONS[_id] = _m.DISPOSITION
    DESSINS[_id] = _m.DESSINS
