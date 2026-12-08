"""Le théâtre de Pico, animé (retours de l'essai, lot F) : une petite scène de théâtre où les personnages jouent chaque
situation, avant la question « Comment se sent… ? ».

Une scène large (280 × 160 dans le repère de l'appli, peinte trois fois plus grande), comme la coupe du volcan :
- trois toiles de fond, opaques, avec le plancher de la scène : le jour dehors (ciel, collines peintes), la maison
  (papier peint à rayures, plinthe), la nuit (bleu nuit, étoiles peintes) ;
- le cadre du théâtre (les montants, le lambrequin framboise à franges dorées, l'avant-scène et sa rampe de lumières) ;
- les deux rideaux, qui s'ouvrent ;
- deux accessoires que l'imagier n'a pas : le diable qui sort de la boîte (un ressort et une tête de clown), l'éclair.
Les personnages (les figurines du théâtre : neutre, puis l'émotion) et les accessoires (l'imagier) sont posés et animés
par l'appli (src/activities/theatre_scene.ts). Le framboise des rideaux n'est pas le rouge d'une erreur : c'est la
couleur de l'île du Cœur."""
import math
import cv2
import numpy as np
from moteur import *
from personnages import part, flat, INK
import decors as D

K = 3
SCENE = (280 * K, 160 * K)
OUV = (16, 15, 264, 142)       # l'ouverture de la scène (x0, y0, x1, y1), repère de l'appli
FOND_BAS = 104                 # le bas de la toile de fond : le plancher commence là
AVANT = 142                    # l'avant du plancher (l'avant-scène, en dessous)
FRAMBOISE, FRAMBOISE_D = "#C2477A", "#93305A"
OR, OR_D = "#F2B941", "#C98A1E"
BOIS, BOIS_D = "#A8693A", "#7C4A26"


def _k(pts):
    return np.array([(x * K, y * K) for x, y in pts], float)


def _rect(x0, y0, x1, y1):
    return _k([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def lueur(R, m, couleur, blur, op):
    """Une lueur douce (la forme floutée éclaircit ce qui est peint, vers la couleur) : la rampe, la lune, l'éclair."""
    S = R.S
    bl = max(0.5, blur * S)
    p = m.padded(int(bl * 3 + 4))
    a = cv2.GaussianBlur(p.a, (0, 0), bl)
    h, w = a.shape
    X0, Y0, X1, Y1 = max(0, p.x0), max(0, p.y0), min(R.w, p.x0 + w), min(R.h, p.y0 + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    A = a[Y0 - p.y0:Y1 - p.y0, X0 - p.x0:X1 - p.x0, None] * op
    R.img[Y0:Y1, X0:X1] = R.img[Y0:Y1, X0:X1] * (1 - A) + A * L(couleur)


# ---------------------------------------------------------------------------- le plancher (commun aux trois fonds)
def plancher(R):
    # des lattes de bois, plus étroites au fond (la profondeur)
    ys = [FOND_BAS, 108, 113, 119, 126, 134, AVANT + 2]
    teintes = ["#B9814D", "#C48E59", "#B67E4A", "#C8935E", "#BA8350", "#C6905B"]
    for i in range(len(ys) - 1):
        part(R, R.mask(_rect(-2, ys[i], 282, ys[i + 1])), teintes[i], Mat(puff=2, profile="pillow", line_w=0.9, tex=1.0), shadow=False)
    # les joints des lattes, en quinconce
    for i in range(len(ys) - 1):
        pas = 34 + i * 6
        for x in np.arange(8 + (i % 2) * pas / 2, 280, pas):
            flat(R, R.line_mask(_k([(x, ys[i] + 0.4), (x, ys[i + 1] - 0.4)]), 0.5 * K, smooth_it=False), "#8E5A33")
    # l'ombre de la toile de fond sur le plancher
    R.cast(R.mask(_rect(0, FOND_BAS - 2, 280, FOND_BAS + 0.5)), 0, 1.6 * K, 2.4 * K, 0.30)


# ---------------------------------------------------------------------------- les trois toiles de fond
def _plis_toile(R, op=0.06):
    """Une toile peinte : de grands plis verticaux à peine visibles."""
    yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / (R.S * K)
    v = (np.sin(xx / 9.0) * 0.5 + 0.5) * (yy < FOND_BAS)
    R.img = R.img * (1 - op * v[..., None])


def fond_jour(R):
    R.vgradient([(0, "#9ED6EC"), (0.42, "#CDEBF3"), (0.66, "#E4F4EF"), (1, "#E4F4EF")])
    # le soleil peint et ses nuages
    D.sun(R, 228 * K, 42 * K, r=10 * K)
    D.cloud(R, 50 * K, 46 * K, s=0.8, seed=4)
    D.cloud(R, 140 * K, 38 * K, s=0.6, seed=7)
    # deux collines peintes, l'une derrière l'autre
    for (pts, c) in (([(-4, 84), (40, 70), (96, 66), (150, 74), (200, 64), (250, 68), (290, 76), (290, FOND_BAS), (-4, FOND_BAS)], "#9DD38A"),
                     ([(-4, 92), (60, 82), (120, 86), (190, 78), (240, 84), (290, 88), (290, FOND_BAS), (-4, FOND_BAS)], "#7FC26C")):
        m = R.mask(np.vstack([catmull(_k(pts[:-2]), closed=False, n=10), _k(pts[-2:])]))
        part(R, m, c, Mat(puff=8, profile="pillow", line_w=1.2, tex=0.8), shadow=False)
    # quelques arbres et buissons peints, au loin
    for x, y, s, sd in ((34, 88, 0.42, 2), (248, 86, 0.46, 5)):
        D.round_tree(R, x * K, y * K, s, seed=sd)
    for x, y, s, sd in ((88, 97, 0.42, 3), (196, 96, 0.46, 8)):
        D.bush(R, x * K, y * K, s, seed=sd)
    _plis_toile(R, 0.05)
    plancher(R)


def fond_maison(R):
    R.vgradient([(0, "#F7E6CC"), (1, "#F3DDBE")])
    # le papier peint : de larges rayures douces et de petites fleurs
    for x in np.arange(10, 280, 22):
        flat(R, R.mask(_rect(x, 0, x + 9, 76)), "#F0D4AC")
    for i, x in enumerate(np.arange(21, 280, 22)):
        for y in np.arange(18 + (i % 2) * 14, 70, 28):
            part(R, R.mask(_k(circle(x, y, 1.6))), "#E9A8B9", Mat(puff=1, line=False, tex=0.4), shadow=False)
    # le lambris, sous une cimaise, avec ses panneaux ; puis la plinthe
    part(R, R.mask(_rect(-2, 76, 282, FOND_BAS)), "#BFE0D6", Mat(puff=2, profile="pillow", line_w=1.0, tex=0.9), shadow=False)
    for x in np.arange(6, 280, 30):
        part(R, R.mask(_k(rrect(x, 81, 24, 16, 2))), "#B1D7CB", Mat(puff=2, profile="pillow", line_w=0.8, tex=0.6), shadow=False)
    part(R, R.mask(_rect(-2, 74, 282, 77.5)), "#E8D2AE", Mat(puff=2, profile="pillow", line_w=1.0, tex=0.8))
    part(R, R.mask(_rect(-2, FOND_BAS - 4.5, 282, FOND_BAS)), "#E8D2AE", Mat(puff=2, profile="pillow", line_w=1.0, tex=0.8), shadow=False)
    _plis_toile(R, 0.035)
    plancher(R)


def fond_nuit(R):
    R.vgradient([(0, "#1E2A4F"), (0.7, "#2B3A66"), (1, "#2B3A66")])
    # la lune et des étoiles peintes
    lune = m_sub(R.mask(_k(circle(214, 34, 11))), R.mask(_k(circle(220, 30, 10))))
    lueur(R, R.mask(_k(circle(214, 34, 12))), "#5D6FA8", 7 * K, 0.55)
    part(R, lune, "#FFE9A8", Mat(puff=3, profile="pillow", line_w=1.0, spec=0.2), shadow=False)
    rg = np.random.default_rng(11)
    for _ in range(26):
        x, y, r = rg.uniform(22, 258), rg.uniform(14, 90), rg.uniform(0.7, 1.6)
        if (x - 214) ** 2 + (y - 34) ** 2 < 300:
            continue
        pts = []
        for k in range(8):
            a = k * math.pi / 4
            rr = r if k % 2 == 0 else r * 0.4
            pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
        part(R, R.mask(_k(pts)), "#FFE9A8", Mat(puff=1, line=False, tex=0.3), shadow=False)
    # des toits peints, très sombres, en bas de la toile
    pts = [(-4, 92), (20, 92), (20, 80), (34, 70), (48, 80), (48, 92), (70, 92), (70, 84), (96, 84), (96, 92), (186, 92), (186, 78), (200, 68), (214, 78),
           (214, 92), (240, 92), (240, 82), (262, 82), (262, 92), (290, 92), (290, FOND_BAS), (-4, FOND_BAS)]
    part(R, R.mask(_k(pts)), "#18203D", Mat(puff=2, profile="pillow", line_w=1.0, tex=0.5), shadow=False)
    for x, y in ((28, 80), (84, 88), (196, 80), (248, 87)):
        flat(R, R.mask(_rect(x, y, x + 4, y + 4)), "#F6D77A")
    _plis_toile(R, 0.04)
    plancher(R)
    # la nuit tombe aussi sur le plancher
    R.img = R.img * np.where((np.mgrid[0:R.h, 0:R.w][0] / (R.S * K) >= FOND_BAS)[..., None], 0.72, 1.0)


# ---------------------------------------------------------------------------- le cadre du théâtre
def cadre(R):
    x0, y0, x1, y1 = OUV
    # les deux montants, en bois, avec un filet doré
    for a, b in ((-2, x0), (x1, 282)):
        part(R, R.mask(_rect(a, 0, b, 162)), BOIS, Mat(puff=4, profile="pillow", line_w=1.3, tex=1.0))
        c = (a + b) / 2
        part(R, R.mask(_rect(c - 1.2, 22, c + 1.2, AVANT - 2)), OR, Mat(puff=2, profile="pillow", line_w=0.9, spec=0.4), shadow=False)
    # l'avant-scène : une planche épaisse, et la rampe de lumières
    part(R, R.mask(_rect(-2, AVANT, 282, 162)), BOIS_D, Mat(puff=4, profile="pillow", line_w=1.3, tex=1.0))
    part(R, R.mask(_rect(-2, AVANT - 0.6, 282, AVANT + 2.4)), OR, Mat(puff=2, profile="pillow", line_w=1.0, spec=0.4), shadow=False)
    for x in np.arange(30, 260, 22):
        lueur(R, R.mask(_k(ellipse(x, AVANT - 1.5, 7, 3))), "#FFE9A6", 3 * K, 0.35)
        part(R, R.mask(_k(ellipse(x, AVANT + 4.8, 3.6, 2.4))), "#FFE6A0", Mat(puff=3, line_w=0.9, spec=0.6, shin=30), shadow=False)
    # le lambrequin : une bande framboise, festonnée, frangée d'or
    haut = R.mask(_rect(-2, -2, 282, y0 + 4))
    festons = [R.mask(_k(ellipse(x, y0 + 4, 11.5, 6))) for x in np.arange(x0 + 10, x1, 23)]
    m = m_union(haut, *festons)
    def plis(x, y, base):
        t = (np.sin(x / (K * 3.2)) * 0.5 + 0.5)[..., None]
        return mix(L(FRAMBOISE_D), L(FRAMBOISE), 0.55 + 0.45 * t)
    part(R, m, FRAMBOISE, Mat(puff=5, profile="pillow", line_w=1.4, tex=0.9), albedo=plis)
    for x in np.arange(x0 + 10, x1, 23):
        part(R, R.mask(_k(ellipse(x, y0 + 10.6, 2.0, 2.4))), OR, Mat(puff=2, line_w=0.9, spec=0.4), shadow=False)  # un pompon
    part(R, R.mask(_rect(-2, 2.2, 282, 4.2)), OR, Mat(puff=2, profile="pillow", line_w=0.9, spec=0.4), shadow=False)


# ---------------------------------------------------------------------------- les rideaux (chacun la moitié de l'ouverture)
def rideau(R, cote):
    x0, y0, x1, y1 = OUV
    mid = (x0 + x1) / 2
    a, b = (x0 - 2, mid + 1.5) if cote == "g" else (mid - 1.5, x1 + 2)
    # le bas ondule un peu (le velours tombe en plis)
    bas = [(x, AVANT + 1 + 1.6 * math.sin((x - a) / 7.0)) for x in np.linspace(b, a, 30)]
    pts = [(a, y0 - 2), (b, y0 - 2)] + bas
    m = R.mask(_k(pts))
    def plis(x, y, base):
        t = (np.sin(x / (K * 4.2) + (0 if cote == "g" else 1.3)) * 0.5 + 0.5)[..., None]
        return mix(L(FRAMBOISE_D), L("#D3578B"), 0.25 + 0.75 * t ** 1.4)
    part(R, m, FRAMBOISE, Mat(puff=6, profile="pillow", line_w=1.5, tex=0.9), albedo=plis)
    # la frange dorée du bord intérieur, et l'embrasse
    bord = mid - 1.5 if cote == "d" else mid + 1.5
    part(R, R.mask(_rect(bord - 1.2, y0, bord + 1.2, AVANT)), OR, Mat(puff=2, profile="pillow", line_w=0.9, spec=0.4), shadow=False)


# ---------------------------------------------------------------------------- deux accessoires
def diable(R):
    """Le diable de la boîte à surprise : un ressort, une tête de clown ronde, une collerette."""
    cx = 45
    # le ressort, en zigzag, du bas jusqu'à la collerette
    pts = [(cx + (9 if i % 2 else -9), 120 - i * 7) for i in range(9)]
    flat(R, R.line_mask(pts, 3.2, smooth_it=False), "#8E98A6")
    flat(R, R.line_mask(pts, 1.6, smooth_it=False), "#C9D0DA")
    # la collerette, à pétales
    pet = [R.mask(ellipse(cx + math.cos(a) * 15, 62 + math.sin(a) * 5, 9, 6, math.degrees(a))) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    for i, m in enumerate(pet):
        part(R, m, "#FFC145" if i % 2 else "#2FB8C2", Mat(puff=3, line_w=1.1, tex=0.5), shadow=False)
    # la tête
    part(R, R.mask(circle(cx, 40, 20)), "#FFF4E4", Mat(puff=8, line_w=1.5, tex=0.4, spec=0.2))
    part(R, R.mask(circle(cx - 13, 30, 7)), "#2FB8C2", Mat(puff=3, line_w=1.0), shadow=False)   # les touffes de cheveux
    part(R, R.mask(circle(cx + 13, 30, 7)), "#2FB8C2", Mat(puff=3, line_w=1.0), shadow=False)
    for ex in (cx - 7, cx + 7):
        part(R, R.mask(ellipse(ex, 37, 3.0, 4.2)), INK, Mat(puff=1, line=False), shadow=False)
        flat(R, R.mask(circle(ex - 1, 35.6, 1.1)), "#FFFFFF")
    part(R, R.mask(circle(cx, 44, 4.6)), "#FF7F50", Mat(puff=3, line_w=1.0, spec=0.5, shin=30), shadow=False)  # le nez
    flat(R, R.line_mask([(cx - 9, 50), (cx - 4, 54), (cx + 4, 54), (cx + 9, 50)], 2.0), INK)                    # le sourire
    part(R, R.mask(circle(cx - 12, 47, 3)), "#FFB3B3", Mat(puff=1, line=False), shadow=False)
    part(R, R.mask(circle(cx + 12, 47, 3)), "#FFB3B3", Mat(puff=1, line=False), shadow=False)


def eclair(R):
    pts = [(38, 4), (14, 58), (30, 58), (20, 106), (52, 46), (34, 46), (48, 4)]
    lueur(R, R.mask(np.array(pts, float)), "#FFF6C8", 6, 0.6)
    part(R, R.mask(np.array(pts, float)), "#FFD23F", Mat(puff=3, profile="pillow", line_w=1.4, spec=0.3))


ELEMENTS = {
    "theatre/fond-jour": dict(cadre=SCENE, dessin=fond_jour, opaque=True, infos={"echelle": K}),
    "theatre/fond-maison": dict(cadre=SCENE, dessin=fond_maison, opaque=True, infos={"echelle": K}),
    "theatre/fond-nuit": dict(cadre=SCENE, dessin=fond_nuit, opaque=True, infos={"echelle": K}),
    "theatre/cadre": dict(cadre=SCENE, dessin=cadre),
    "theatre/rideau-g": dict(cadre=SCENE, dessin=lambda R: rideau(R, "g")),
    "theatre/rideau-d": dict(cadre=SCENE, dessin=lambda R: rideau(R, "d")),
    "theatre/diable": dict(cadre=(90, 130), dessin=diable, S=3),
    "theatre/eclair": dict(cadre=(60, 110), dessin=eclair, S=3),
}
