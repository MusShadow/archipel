"""Le voyage des déchets, en scène vivante (retours de l'essai, lot E) : le centre de tri, à la fin de chaque partie.

Une scène large (280 × 160 dans le repère de l'appli, peinte trois fois plus grande), comme la coupe du volcan : le
grand hangar du centre de tri. À gauche, Octave et le pupitre au gros bouton ; le tas que le camion a vidé ; le tapis
qui monte, puis le grand tapis roulant ; au-dessus, l'aimant (son câble est tracé par l'appli) ; sous le tapis, la
caisse du métal (grise) ; au bout du tapis, celle du papier et du carton (brune), puis celle du plastique (bleue) : les
couleurs des caisses du chapitre 3.
L'enfant appuie sur le gros bouton : le tapis démarre et les déchets avancent ; il touche l'aimant : les boîtes en métal
sautent dessus, puis tombent dans leur caisse ; au bout du tapis, chaque déchet tombe dans la sienne.
Le fond est opaque ; l'aimant, le bouton allumé et Octave (dans ses poses) sont des calques du même cadre. Les déchets
sont les images du grand tri ; leur chemin, les taquets du tapis qui défilent et les étincelles sont tracés par
l'appli (src/activities/dechets_scene.ts)."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, INK
import hotes as H
import decors as D

K = 3
SCENE = (280 * K, 160 * K)
SOL = 132                                     # le sol du hangar
TAPIS_Y = 84                                  # le dessus du grand tapis
TAPIS = (98, 232)                             # le grand tapis : début et fin, en x
MONTEE = [(64, 122), (98, TAPIS_Y)]           # le tapis qui monte, du tas jusqu'au grand tapis
AIMANT = (150, 52)                            # le bas de l'aimant, au repos (il descend chercher les boîtes)
BAC_METAL = (168, SOL)                        # le milieu du bac, au sol
BAC_PAPIER = (238, SOL)
BAC_PLASTIQUE = (266, SOL)
BOUTON = (44, 104)
OCTAVE = (20, SOL, 0.5)                       # le milieu des pieds, l'échelle de rendu


def _k(pts):
    return np.array([(x * K, y * K) for x, y in pts], float)


def _rect(x0, y0, x1, y1):
    return _k([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def _bac(R, x, y, c, w=22, h=20):
    corps = R.mask(_k([(x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2 - 2, y), (x - w / 2 + 2, y)]))
    part(R, corps, c, Mat(puff=6, profile="pillow", line_w=1.5, tex=1.0))
    bord = R.mask(_rect(x - w / 2 - 1, y - h - 2.4, x + w / 2 + 1, y - h + 0.6))
    part(R, bord, c, Mat(puff=3, profile="pillow", line_w=1.3, tex=1.0), shadow=False)
    flat(R, R.mask(_rect(x - w / 2 + 2, y - h + 0.6, x + w / 2 - 2, y - h + 2.4)), "#3A3F4A")   # l'ouverture, sombre


def fond(R):
    # le hangar : le mur du fond, de grandes vitres en haut, des poutres
    R.vgradient([(0, "#DDE3E8"), (0.7, "#E9E4DA"), (1, "#E9E4DA")])
    vitres = R.mask(_rect(24, 8, 256, 32))
    def alb_vitre(x, y, base):
        t = np.clip((y / K - 8) / 24, 0, 1)[..., None]
        return mix(L("#CFEAF5"), L("#A9D6EB"), t)
    part(R, vitres, "#BFE3F2", Mat(puff=2, line_w=1.3, spec=0.3), albedo=alb_vitre, shadow=False)
    for x in np.linspace(24, 256, 9):
        flat(R, R.mask(_rect(x - 0.8, 8, x + 0.8, 32)), "#8E98A6")
    for x in (8, 140, 272):
        part(R, R.mask(_rect(x - 3, 0, x + 3, SOL)), "#9AA4B1", Mat(puff=3, profile="pillow", line_w=1.2, tex=0.8), shadow=False)
    part(R, R.mask(_rect(0, 36, 280, 40)), "#9AA4B1", Mat(puff=2, profile="pillow", line_w=1.1, tex=0.8), shadow=False)
    # le sol en béton
    sol = R.mask(_rect(0, SOL, 280, 160))
    def alb_sol(x, y, base):
        t = np.clip((y / K - SOL) / 28, 0, 1)[..., None]
        return mix(L("#CFC8BB"), L("#B5AD9F"), t)
    part(R, sol, "#C9C2B6", Mat(puff=3, profile="pillow", line_w=1.2, tex=1.0), albedo=alb_sol, shadow=False)
    flat(R, R.mask(_rect(0, SOL + 9, 280, SOL + 10.2)), "#F2D25C")   # la ligne jaune du sol
    # (le câble de l'aimant est tracé par l'appli : il le suit quand il descend ou se déplace)
    # le tas que le camion a vidé, à gauche
    tas = R.mask(_k(catmull([(48, SOL), (54, 116), (64, 108), (76, 110), (86, 118), (90, SOL)], n=8)))
    part(R, tas, "#B9A27E", Mat(puff=8, profile="pillow", line_w=1.4, tex=1.0))
    r = np.random.default_rng(4)
    for x, y, c in zip(r.uniform(54, 86, 14), r.uniform(112, 128, 14), r.choice(["#5BB8E6", "#E8504A", "#FFC145", "#F2EEE6", "#9AA3B5", "#7CC062"], 14)):
        part(R, m_clip(R.mask(_k(ellipse(x, y, r.uniform(2.2, 3.6), r.uniform(1.4, 2.4), rot=r.uniform(0, 180)))), tas), c, Mat(puff=2, line_w=0.9, tex=0.6), shadow=False)
    # le tapis qui monte, puis le grand tapis : le caoutchouc sombre, les rouleaux, les pieds
    (ax, ay), (bx, by) = MONTEE
    montee = R.line_mask(_k([(ax, ay), (bx, by)]), 7 * K, smooth_it=False)
    part(R, montee, "#4A4F5A", Mat(puff=3, profile="pillow", line_w=1.4, tex=0.6), shadow=False)
    for x in np.linspace(TAPIS[0] + 8, TAPIS[1] - 8, 6):
        part(R, R.mask(_rect(x - 1.6, TAPIS_Y + 7, x + 1.6, SOL)), "#8E98A6", Mat(puff=2, profile="pillow", line_w=1.0), shadow=False)
    tapis = R.mask(_k(rrect(TAPIS[0] - 2, TAPIS_Y, TAPIS[1] - TAPIS[0] + 4, 7, 3.4)))
    part(R, tapis, "#4A4F5A", Mat(puff=3, profile="pillow", line_w=1.5, tex=0.6))
    flat(R, R.mask(_rect(TAPIS[0], TAPIS_Y + 0.4, TAPIS[1], TAPIS_Y + 1.6)), "#6B7280")
    part(R, R.mask(_rect(TAPIS[0] - 2, TAPIS_Y + 6.2, TAPIS[1] + 2, TAPIS_Y + 8)), "#F2B033", Mat(puff=2, profile="pillow", line_w=1.0), shadow=False)
    for x in (TAPIS[0], TAPIS[1]):
        part(R, R.mask(_k(ellipse(x, TAPIS_Y + 3.5, 3.6, 3.6))), "#9AA4B1", Mat(puff=3, line_w=1.0, spec=0.3), shadow=False)
    # les bacs : le métal sous le tapis ; au bout du tapis, les papiers et cartons, les bouteilles en plastique
    _bac(R, *BAC_METAL, "#9AA3B5")
    _bac(R, *BAC_PAPIER, "#C9A374")
    _bac(R, *BAC_PLASTIQUE, "#5B9BE8")   # bleue, comme la caisse du plastique du chapitre 3
    # le pupitre du gros bouton (le bouton est un calque)
    bx, by = BOUTON
    pied = R.mask(_rect(bx - 3, by + 6, bx + 3, SOL))
    part(R, pied, "#8E98A6", Mat(puff=2, profile="pillow", line_w=1.1), shadow=False)
    pupitre = R.mask(_k([(bx - 11, by - 7), (bx + 11, by - 7), (bx + 12, by + 7), (bx - 12, by + 7)]))
    part(R, pupitre, "#C7CED8", Mat(puff=4, profile="pillow", line_w=1.4, tex=0.8))
    part(R, R.mask(_k(ellipse(bx, by, 6.2, 6.2))), "#59606C", Mat(puff=2, line_w=1.1), shadow=False)
    D.ground_shadow(R, OCTAVE[0] * K, (SOL - 1) * K, 70 * OCTAVE[2], 11 * OCTAVE[2], 0.24, dx=5, blur=5)


def bouton(R, allume=False):
    bx, by = BOUTON
    c = "#46D07F" if allume else "#2E8C57"
    if allume:
        from jeux_decouvertes import glacis
        glacis(R, R.mask(_k(ellipse(bx, by, 9.5, 9.5))), "#8CF0B4", 0.55, flou=4)
    part(R, R.mask(_k(ellipse(bx, by - 0.6, 4.8, 4.8))), c, Mat(puff=5, line_w=1.2, spec=0.5, shin=30), shadow=False)


def aimant(R):
    """Le gros aimant rouge, en fer à cheval, pointes en bas ; son crochet en haut (au bout du câble)."""
    x, y = AIMANT
    flat(R, R.line_mask(_k([(x, y - 16), (x, y - 12)]), 1.2 * K, smooth_it=False), "#59606C")
    fer = R.mask(ribbon(catmull(_k([(x - 7, y), (x - 7, y - 7), (x - 4, y - 11.5), (x, y - 12.6), (x + 4, y - 11.5), (x + 7, y - 7), (x + 7, y)]), closed=False, n=8),
                        np.full(49, 2.6 * K)))
    part(R, fer, "#E8504A", Mat(puff=6, profile="pillow", line_w=1.4, spec=0.35, shin=24))
    for sx in (-7, 7):
        part(R, R.mask(_rect(x + sx - 2.7, y - 2.4, x + sx + 2.7, y + 0.8)), "#D9DEE5", Mat(puff=3, profile="pillow", line_w=1.2, spec=0.5), shadow=False)


def _octave(R, **kw):
    x, y, s = OCTAVE
    H.octave(R, x * K, y * K - 140 * s, s, **kw)   # le milieu de la tête : 140 (repère local) au-dessus des pieds


POSES = {"regarde": dict(), "montre": dict(pose="montre"), "waouh": dict(expr="rieur", pose="joie")}

ELEMENTS = {
    "centre-tri/fond": dict(cadre=SCENE, dessin=fond, opaque=True, infos={"echelle": K}),
    "centre-tri/bouton": dict(cadre=SCENE, dessin=lambda R: bouton(R, False)),
    "centre-tri/bouton-allume": dict(cadre=SCENE, dessin=lambda R: bouton(R, True)),
    "centre-tri/aimant": dict(cadre=SCENE, dessin=aimant, points={"bas": (AIMANT[0] * K, AIMANT[1] * K)}),
    **{f"centre-tri/octave-{p}": dict(cadre=SCENE, dessin=(lambda R, kw=kw: _octave(R, **kw)), points={"pieds": (OCTAVE[0] * K, OCTAVE[1] * K)})
       for p, kw in POSES.items()},
}
