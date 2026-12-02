"""Marionnettes peintes (retours de l'essai, lot D) : de petites scènes animées par l'appli, légères et hors ligne,
plutôt que des vidéos. Chaque scène est un cadre ; ses pièces sont des calques du même cadre, peints ici dans la
finition de l'atelier, et l'appli les fait bouger (src/design/marionnette.ts) :
- « Octave enfile sa combinaison » (le volcan d'Octave) : Octave, le portemanteau, la combinaison sur son cintre qui
  vole jusqu'à lui, le casque qui tombe sur sa tête, puis Octave prêt, qui salue ;
- « Basile revient du marché » (le grand tri) : Basile qui marche, son panier plein d'emballages devant lui, le panier posé,
  Basile qui salue, et Octave qui lui montre les poubelles ;
- « Le camion lève la poubelle et repart » (le voyage des déchets) : le camion poubelle en pièces, dans le repère de la
  rue (320 × 170) : la caisse, une roue (posée deux fois), le lève-conteneur qui tourne autour de son axe.
Les points utiles (pieds, axe du lève-conteneur, place de la poubelle accrochée) sont au catalogue (« infos »)."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, INK
import personnages as P
import hotes as H
import decors as D

BOIS, BOIS_D, BOIS_L = "#C98B55", "#9C6A3F", "#E2B07A"

# ============================================================================ Octave enfile sa combinaison
HABILLE = (420, 300)
HO = (150, 282, 0.86)          # Octave : milieu des pieds, échelle
PORTANT = (336, 100, 278)      # le portemanteau : x, haut du mât, sol
CROCHET = (314, 118)           # la patère où pend la combinaison


def _oct(R, ombre=True, **kw):
    x, sol, s = HO
    if ombre:
        D.ground_shadow(R, x, sol - 2, 70 * s, 12 * s, 0.26, dx=6, blur=5)
    H.octave(R, x, sol - 140 * s, s, **kw)


def portant(R):
    """Le portemanteau en bois : trois pieds, un mât, deux patères, une boule en haut (le casque s'y pose)."""
    x, haut, sol = PORTANT
    D.ground_shadow(R, x + 4, sol - 1, 34, 6, 0.22, dx=4, blur=4)
    mat = Mat(puff=4, line_w=1.4, tex=1.0, spec=0.05)
    for dx in (-26, 26):
        part(R, R.mask(ribbon(stroke_pts([(x, sol - 16), (x + dx * 0.6, sol - 6), (x + dx, sol)], n=8), np.linspace(3.4, 2.6, 17))), BOIS_D, mat, shadow=False)
    part(R, R.mask(ribbon(stroke_pts([(x, sol - 16), (x + 2, sol - 4), (x + 4, sol)], n=6), np.linspace(3.4, 2.8, 13))), BOIS_D, mat, shadow=False)
    part(R, R.mask(rrect(x - 4, haut, 8, sol - haut - 10, 3)), BOIS, mat)
    for cx, sens in ((CROCHET[0], -1), (x + 22, 1)):
        part(R, R.mask(ribbon(stroke_pts([(x, CROCHET[1] - 2), (x + sens * 14, CROCHET[1] - 4), (x + sens * 22, CROCHET[1] - 12)], n=8),
                              np.linspace(2.6, 2.0, 17))), BOIS_D, mat, shadow=False)
    part(R, R.mask(circle(x, haut - 2, 7)), BOIS_L, Mat(puff=4, line_w=1.3, tex=0.8, spec=0.15))


def combi_cintre(R):
    """La combinaison argentée sur son cintre, pendue à la patère : un col, quatre manches qui pendent (les quatre
    tentacules de devant), l'écusson orange."""
    cx, cy = CROCHET
    flat(R, R.line_mask([(cx - 6, cy - 2), (cx - 2, cy - 7), (cx + 3, cy - 4), (cx + 1, cy + 4)], 2.0), "#6F7A8C")
    part(R, R.mask(ribbon(stroke_pts([(cx - 30, cy + 12), (cx, cy + 4), (cx + 30, cy + 12)], n=8), np.full(17, 2.6))), BOIS, Mat(puff=3, line_w=1.2, tex=0.8), shadow=False)
    mat = H.MAT_ARGENT
    for k, dx in enumerate((-21, -7, 7, 21)):
        bout = (cx + dx * 1.15 + (4 if k % 2 else -4), cy + 92 - abs(dx) * 0.6)
        pts = [(cx + dx * 0.8, cy + 20), (cx + dx, cy + 52), bout]
        m = R.mask(ribbon(stroke_pts(pts, n=8), np.linspace(8.5, 6.5, 17)))
        plis = m_clip(m_union(*[R.line_mask([(cx + dx - 9, y), (cx + dx + 9, y + 2)], 1.5, smooth_it=False) for y in (cy + 44, cy + 66)]), m)
        part(R, m, H.ARGENT if k in (1, 2) else H.ARGENT_D, mat, decal=[(plis, H.ARGENT_DD, 0.0)])
        part(R, R.mask(circle(bout[0], bout[1], 6.5)), H.ARGENT_DD, Mat(puff=3, spec=0.5, line_w=1.2), shadow=False)
    col = R.mask(ellipse(cx, cy + 20, 32, 11))
    part(R, col, H.ARGENT, mat, decal=[(R.mask(ellipse(cx, cy + 25, 32, 5)), H.ARGENT_D, 1.0)])
    part(R, R.mask(circle(cx + 14, cy + 22, 5.5)), "#FF8C42", Mat(puff=3, spec=0.3, line_w=1.1), shadow=False)


ELEMENTS_HABILLE = {
    "marionnettes/habille-octave-nu": dict(cadre=HABILLE, dessin=lambda R: _oct(R)),
    "marionnettes/habille-octave-combi": dict(cadre=HABILLE, dessin=lambda R: _oct(R, combi=True, casque=False)),
    "marionnettes/habille-casque": dict(cadre=HABILLE, dessin=lambda R: _oct(R, ombre=False, combi=True, only="casque")),
    "marionnettes/habille-octave-pret": dict(cadre=HABILLE, dessin=lambda R: _oct(R, combi=True, expr="rieur", salut=True)),
    "marionnettes/habille-portant": dict(cadre=HABILLE, dessin=portant),
    "marionnettes/habille-combi": dict(cadre=HABILLE, dessin=combi_cintre),
}
# Où vont les objets : le milieu du corps d'Octave (la combinaison y arrive), le bas du casque sur sa tête et sur le
# portemanteau (le casque part de là).
INFOS_HABILLE = {"corpsX": HO[0], "corpsY": HO[1] - 70, "casqueBasY": round(HO[1] - 140 * HO[2] + (62 - 110) * HO[2], 1),
                 "casqueX": HO[0], "portantX": PORTANT[0], "portantHaut": PORTANT[1] + 4, "combiX": CROCHET[0], "combiY": CROCHET[1] + 50}

# ============================================================================ Basile revient du marché
MARCHE = (480, 210)
SOL_M = 196
BAS = (96, 0.62)               # Basile : x, échelle (ses pieds au sol)
OCT_M = (408, 0.5)             # Octave, à droite, qui montre les poubelles


def _basile(R, **kw):
    x, s = BAS
    D.ground_shadow(R, x, SOL_M - 2, 62 * s, 11 * s, 0.26, dx=5, blur=5)
    P.basile(R, x, SOL_M - 103 * s, s, **kw)


def _local_basile(px, py):
    """Un point du repère de Basile, dans le cadre de la scène."""
    x, s = BAS
    return (x + (px - 110) * s, SOL_M - 103 * s + (py - 160) * s)


def _panier(R, cx, cy, mains=False):
    """Le panier en osier de Basile, plein d'emballages vides : une bouteille, une canette, une brique, un pot de yaourt.
    mains=True : les deux mains de Basile tiennent le bord (il le porte devant lui)."""
    w, h = 60, 34
    x0, y0 = cx - w / 2, cy - h / 2
    # ce qui dépasse du panier
    part(R, R.mask(rrect(x0 + 8, y0 - 24, 11, 30, 4)), "#BFE6F5", Mat(puff=3, line_w=1.2, spec=0.45, shin=30), shadow=False,
         decal=[(R.mask(rrect(x0 + 9.5, y0 - 29, 8, 7, 2)), "#3D8BEA", 0.0), (R.mask(rrect(x0 + 8, y0 - 12, 11, 6, 1)), "#7CC6E8", 0.0)])
    part(R, R.mask(rrect(x0 + 21, y0 - 15, 12, 21, 3)), "#E8504A", Mat(puff=3, line_w=1.2, spec=0.5, shin=36), shadow=False,
         decal=[(R.mask(rrect(x0 + 21, y0 - 9, 12, 4, 1)), "#F1F4F8", 0.0)])
    part(R, R.mask([(x0 + 36, y0 + 6), (x0 + 36, y0 - 18), (x0 + 41.5, y0 - 25), (x0 + 47, y0 - 18), (x0 + 47, y0 + 6)]), "#FFFFFF",
         Mat(puff=2, line_w=1.2), decal=[(R.mask(rrect(x0 + 36, y0 - 12, 11, 7, 1)), "#3D8BEA", 0.0)], shadow=False)
    part(R, R.mask([(x0 + 48, y0 + 4), (x0 + 49, y0 - 8), (x0 + 58, y0 - 8), (x0 + 59, y0 + 4)]), "#FFF2D6", Mat(puff=2, line_w=1.1), shadow=False,
         decal=[(R.mask(rrect(x0 + 48, y0 - 9, 11, 3, 1)), "#F6A3C0", 0.0)])
    # le panier : de l'osier tressé, un bord roulé
    corps = R.mask(catmull([(x0, y0), (x0 + w, y0), (x0 + w - 4, y0 + h - 4), (x0 + w - 8, y0 + h), (x0 + 8, y0 + h), (x0 + 4, y0 + h - 4)], closed=True))
    tresse = m_union(*[R.line_mask([(x0 + 2 + i * 6, y0 + 4), (x0 + 5 + i * 6, y0 + h - 2)], 1.3, smooth_it=False) for i in range(10)],
                     *[R.line_mask([(x0, y0 + 10 + j * 8), (x0 + w, y0 + 10 + j * 8)], 1.3, smooth_it=False) for j in range(3)])
    part(R, corps, "#D9A35E", Mat(puff=6, line_w=1.4, tex=1.0), decal=[(m_clip(tresse, corps), "#B07A3C", 0.3)])
    part(R, R.mask(rrect(x0 - 2, y0 - 3, w + 4, 7, 3.5)), "#C48A45", Mat(puff=3, line_w=1.2, tex=1.0), shadow=False)
    if mains:
        for hx, hy in ((_local_basile(70, 198)), (_local_basile(150, 198))):
            part(R, R.mask(circle(hx, hy, 12.5 * BAS[1])), P.FUR_D, Mat(puff=6, line_w=1.5))


PANIER_PORTE = _local_basile(110, 202)       # devant Basile, à hauteur du ventre
PANIER_POSE = (BAS[0] + 64, SOL_M - 18)      # posé par terre, à sa droite


ELEMENTS_MARCHE = {
    "marionnettes/basile-marche": dict(cadre=MARCHE, dessin=lambda R: _basile(R, expr="content", pose="porte")),
    "marionnettes/basile-salut": dict(cadre=MARCHE, dessin=lambda R: _basile(R, wave=True, expr="rieur")),
    "marionnettes/basile-panier-porte": dict(cadre=MARCHE, dessin=lambda R: _panier(R, *PANIER_PORTE, mains=True)),
    "marionnettes/basile-panier-pose": dict(cadre=MARCHE, dessin=lambda R: (D.ground_shadow(R, PANIER_POSE[0], SOL_M - 1, 34, 5, 0.24, dx=3, blur=3),
                                                                            _panier(R, *PANIER_POSE))),
    "marionnettes/basile-octave": dict(cadre=MARCHE, dessin=lambda R: (
        D.ground_shadow(R, OCT_M[0], SOL_M - 2, 70 * OCT_M[1], 12 * OCT_M[1], 0.26, dx=5, blur=5),
        H.octave(R, OCT_M[0], SOL_M - 140 * OCT_M[1], OCT_M[1], pose="montre_g"))),
}
INFOS_MARCHE = {"sol": SOL_M, "basileX": BAS[0], "panierPorteY": round(PANIER_PORTE[1], 1), "panierPoseX": PANIER_POSE[0], "panierPoseY": PANIER_POSE[1],
                "octaveX": OCT_M[0], "bacsX0": 236, "bacsX1": 304, "bacTaille": 64}

# ============================================================================ Le camion poubelle (la rue : 320 × 170)
RUE = (320, 170)
AXE = (176, 72)                # l'axe du lève-conteneur, en haut de l'arrière du camion
ACCROCHE = (147, 98)           # le milieu de la poubelle quand elle est accrochée
ROUES = ((206, 124), (282, 124))
ROUE_R = 11
VERT, VERT_D, VERT_L = "#34B37A", "#25915F", "#7FD3A6"
CREME, ARDOISE, ARDOISE_D = "#FFF2D6", "#5B6475", "#3D4552"


def caisse(R):
    """Le camion sans ses roues ni son lève-conteneur : la benne verte et sa feuille, la cabine, la trémie à l'arrière."""
    D.ground_shadow(R, 236, 135, 70, 4, 0.30, dx=4, blur=3)
    # le châssis
    part(R, R.mask(rrect(170, 114, 132, 8, 3)), ARDOISE_D, Mat(puff=2, line_w=1.0, spec=0.1), shadow=False)
    # la trémie, à l'arrière : là où l'on vide les poubelles
    tremie = R.mask([(172, 66), (190, 60), (190, 116), (172, 116)])
    part(R, tremie, ARDOISE, Mat(puff=4, line_w=1.3, tex=0.6, spec=0.15), decal=[(R.mask(rrect(174, 70, 12, 6, 2)), ARDOISE_D, 0.0)])
    # la benne
    benne = R.mask(rrect(188, 58, 72, 58, 8))
    part(R, benne, VERT, Mat(puff=8, line_w=1.6, tex=0.8, spec=0.15),
         decal=[(R.mask(rrect(188, 96, 72, 6, 1)), "#FFFFFF", 0.0), (R.mask(rrect(192, 62, 64, 6, 3)), VERT_L, 2.0)])
    part(R, R.mask(circle(224, 80, 11)), "#FFFFFF", Mat(puff=4, line_w=1.2), shadow=False)
    feuille = R.mask(catmull([(218, 86), (217, 77), (222, 71), (230, 70), (231, 78), (226, 85)], closed=True))
    part(R, feuille, "#5FAE4C", Mat(puff=2, line_w=1.0), shadow=False)
    flat(R, R.line_mask([(219, 85), (228, 73)], 1.0), "#2F7A3A")
    # la cabine, son pare-brise, son phare et le gyrophare (éteint : rien ne clignote)
    cab = m_fuse(m_union(R.mask(rrect(258, 72, 30, 46, 5)), R.mask([(284, 73.5), (291, 80), (299, 96), (300, 118), (284, 118)])), 1.5 * R.S)
    part(R, cab, CREME, Mat(puff=7, line_w=1.5, tex=0.7, spec=0.12))
    part(R, R.mask([(266, 78), (282, 77), (291, 92), (266, 93)]), "#BFE6F5", Mat(puff=3, line_w=1.2, spec=0.5, shin=40), shadow=False,
         decal=[(R.mask([(270, 80), (276, 80), (270, 88)]), "#FFFFFF", 0.4)])
    part(R, R.mask(rrect(294, 104, 6, 5, 2)), "#FFE07A", Mat(puff=2, line_w=0.9, spec=0.3), shadow=False)
    part(R, R.mask(rrect(270, 66, 10, 7, 3)), "#FF8C42", Mat(puff=3, line_w=1.0, spec=0.4), shadow=False)
    part(R, R.mask(rrect(262, 104, 10, 3, 1.5)), "#C9B79A", Mat(puff=1, line=False), shadow=False)


def roue(R):
    x, y = ROUES[0]
    part(R, R.mask(circle(x, y, ROUE_R)), "#2E3440", Mat(puff=5, line_w=1.3, tex=0.4, spec=0.1))
    part(R, R.mask(circle(x, y, ROUE_R * 0.5)), "#C9CED8", Mat(puff=3, line_w=1.0, spec=0.4, shin=30), shadow=False)
    for k in range(5):  # les boulons : on les voit tourner
        a = k * 2 * math.pi / 5
        flat(R, R.mask(circle(x + math.cos(a) * ROUE_R * 0.3, y + math.sin(a) * ROUE_R * 0.3, 0.9)), "#6F7A8C")


def bras(R):
    """Le lève-conteneur, baissé : une plaque qui pivote autour de l'axe, et le peigne où s'accroche la poubelle."""
    ax, ay = AXE
    plaque = R.mask([(ax - 4, ay - 2), (ax + 4, ay - 2), (ax + 3, ay + 34), (ax - 6, ay + 34)])
    part(R, plaque, "#8A93A3", Mat(puff=3, line_w=1.2, spec=0.3, shin=24))
    part(R, R.mask(rrect(ax - 34, ay + 6, 36, 5, 2)), "#6F7A8C", Mat(puff=2, line_w=1.1, spec=0.3), shadow=False)
    for dx in (-30, -20, -10):
        part(R, R.mask(rrect(ax + dx, ay + 9, 3, 5, 1)), "#6F7A8C", Mat(puff=1, line_w=0.8), shadow=False)
    part(R, R.mask(circle(ax, ay, 4.2)), "#3D4552", Mat(puff=2, line_w=1.0, spec=0.4), shadow=False)


ELEMENTS_CAMION = {
    "marionnettes/camion-caisse": dict(cadre=RUE, dessin=caisse, S=5),
    "marionnettes/camion-roue": dict(cadre=RUE, dessin=roue, S=5),
    "marionnettes/camion-bras": dict(cadre=RUE, dessin=bras, S=5),
}
INFOS_CAMION = {"axeX": AXE[0], "axeY": AXE[1], "accrocheX": ACCROCHE[0], "accrocheY": ACCROCHE[1],
                "roue1X": ROUES[0][0], "roue2X": ROUES[1][0], "roueY": ROUES[0][1], "roueR": ROUE_R}

ELEMENTS = {**{k: {**e, "infos": INFOS_HABILLE} for k, e in ELEMENTS_HABILLE.items()},
            **{k: {**e, "infos": INFOS_MARCHE} for k, e in ELEMENTS_MARCHE.items()},
            **{k: {**e, "infos": INFOS_CAMION} for k, e in ELEMENTS_CAMION.items()}}
