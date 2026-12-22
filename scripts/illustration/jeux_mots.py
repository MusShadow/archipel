"""Objets des jeux de l'île des Mots, dessinés pour Archipel 2 (livraison 6, lot 2), dans la matière de l'album :
- les sons de Mona : trois coquillages qui « parlent » (corail, doré, lagon). Même forme, trois couleurs : rien ne dit à
  l'œil lequel est le bon, et l'enfant peut les nommer (« le doré »)."""
import math
import numpy as np
from moteur import *
from personnages import part, flat

COQUILLE = (200, 200)
# corps, bandes, intérieur de l'ouverture, bord
TEINTES = {
    "corail": ("#FFB79E", "#F58F70", "#C9553B", "#FFE6DB"),
    "or": ("#FFD98A", "#F2B544", "#B87514", "#FFF3D2"),
    "lagon": ("#9ADCE4", "#56B9C6", "#1F7F8D", "#DDF5F7"),
}

def _tour(cx, cy, rx, ry, a, n=40):
    """Une ellipse penchée de a degrés."""
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    return [(cx + rx * math.cos(t) * c - ry * math.sin(t) * s, cy + rx * math.cos(t) * s + ry * math.sin(t) * c) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]

def coquille(R, teinte):
    corps, bande, creux, bord = TEINTES[teinte]
    # les tours de la spirale, de la pointe (en haut à gauche) au corps, chacun posé sur le précédent
    tours = [(36, 40, 13, 10), (50, 54, 24, 18), (70, 76, 37, 28), (106, 118, 66, 54)]
    a = 38
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    for k, (cx, cy, rx, ry) in enumerate(tours):
        m = R.mask(np.array(_tour(cx, cy, rx, ry, a - 72 if k < 3 else a - 60)))
        # des sillons qui suivent la spirale : en travers de l'axe, bombés vers l'ouverture
        cotes = []
        for j in (-0.5, 0.1, 0.62):
            u = []
            for v in np.linspace(-1.1, 1.1, 13):
                d = rx * (j + 0.34 * (1 - v * v)) * 0.95   # le long de l'axe (vers le bas à droite)
                e = max(rx, ry) * v                        # en travers (vers le haut à droite)
                u.append((cx + d * 0.72 + e * 0.70, cy + d * 0.70 - e * 0.72))
            cotes.append(R.line_mask(u, 2.0 + k * 0.8))
        part(R, m, corps, Mat(puff=8 + 4 * k, line_w=1.5, tex=0.9, spec=0.14), decal=[(m_clip(m_union(*cotes), m), bande, 0.8)])
    # l'ouverture, d'où sort le son : une goutte, avec sa lèvre claire et un creux profond
    levre = R.mask(catmull([(118, 84), (150, 96), (170, 128), (166, 164), (142, 184), (114, 172), (102, 142), (106, 108)], n=10))
    part(R, levre, bord, Mat(puff=6, line_w=1.4, tex=0.6))
    trou = R.mask(catmull([(127, 102), (146, 112), (158, 134), (154, 160), (138, 172), (121, 162), (114, 138), (118, 116)], n=10))
    fond = {"corail": "#5B2B2B", "or": "#5E3B0C", "lagon": "#0E4B55"}[teinte]
    part(R, trou, creux, Mat(puff=3, line_w=1.0, tex=0.6), shadow=False,
         decal=[(R.mask(catmull([(136, 122), (148, 134), (146, 156), (134, 162), (126, 146)], n=8)), fond, 5.0)])

ELEMENTS = {f"activites/coquille-{t}": dict(cadre=COQUILLE, dessin=(lambda R, t=t: coquille(R, t))) for t in TEINTES}
