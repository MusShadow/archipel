"""Île du Ciel (livraison 6, lots 3 et 4), la huitième : l'espace et le temps qui passe. Le jour y tombe : un ciel de
crépuscule, les premières étoiles, un croissant de lune, une mer bleu nuit, des lampions allumés le long du chemin. La
fusée de Nova sur son pas de tir (« Le voyage dans l'espace »), son observatoire et la tour de l'horloge (« L'horloge de
Nova »), le grand arbre aux quatre saisons et sa page de calendrier (« Le calendrier de Nova »), des champignons et des cristaux qui luisent. Nova, la chouette, accueille à l'entrée du chemin. Couleur de
l'île : bleu nuit."""
import math
import numpy as np
from moteur import *
from personnages import part, flat, leaf
import decors as D
import hotes as HT
import ile_commun as C

W, H = D.W, D.H
NUIT, NUIT_F, NUIT_O, OR, CREME = "#4457B8", "#33439A", "#222D6E", "#FFC145", "#FFF7E6"
DISPOSITION = {
    "emplacements": {"A": (318, 470), "B": (842, 496), "C": (560, 660), "D": (590, 398), "E": (990, 640), "F": (232, 652)},
    "lieux": {"espace": "A", "calendrier": "B", "horloge": "D"},
    "pastilles": {"espace": (318, 548), "calendrier": (842, 574), "horloge": (590, 462)},
    # le cadran de la tour : son milieu et son rayon ; l'appli y pose deux aiguilles, à l'heure de l'iPad
    "horloge": (654, 306, 25),
    "plume": (726, 330),
    "animes": ["nova"],
    # décor vivant : les étincelles sont ici des étoiles qui scintillent ; la surprise, une étoile filante
    "vivant": {"hote": "nova", "etincelles": [[470, 74], [706, 52], [610, 128], [836, 148], [354, 152], [1010, 172], [250, 60]], "surprise": {"type": "etoile-filante", "point": [760, 60]}, "nuit": True},
}
COTE = C.contour(seed=88, amp=(17, 13), ondes=(3, 5))

# ---------------------------------------------------------------------------- le crépuscule
def etoile4(x, y, r):
    """Une étoile à quatre branches fines."""
    pts = []
    for k in range(8):
        a, q = math.radians(k * 45 - 90), r if k % 2 == 0 else r * 0.24
        pts.append((x + q * math.cos(a), y + q * math.sin(a)))
    return np.array(pts)

def ciel(R):
    R.vgradient([(0, "#39488F"), (0.09, "#5263AC"), (0.17, "#8184C4"), (0.235, "#C99BC2"), (0.27, "#F2BFA8"), (0.285, "#FBD9AE"), (1, "#FBD9AE")])
    # la dernière lueur du soleil, au bord de la mer, à gauche
    yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / R.S
    R.img = R.img + np.exp(-(((xx - 300) / 430) ** 2 + ((yy - 236) / 74) ** 2))[..., None] * L("#FFD9A0") * 0.30
    r = np.random.default_rng(31)
    for _ in range(86):
        x, y = r.random() * W, 6 + (r.random() ** 1.5) * 168
        R.paint(R.mask(circle(x, y, 0.9 + r.random() * 1.1)), "#FFF6DF", Mat(flat=True), haze=min(0.75, y / 260))
    for (x, y, t) in ((84, 116, 7), (560, 34, 7), (776, 104, 6), (1120, 150, 7), (430, 130, 5), (900, 40, 5)):
        flat(R, R.mask(etoile4(x, y, t)), "#FFF6DF")

def lune(R, x=960, y=94, r=34):
    """Un croissant : la lune, éclairée d'un côté."""
    halo = R.mask(circle(x, y, r * 1.5)).padded(int(40 * R.S)); halo.a = cv2.GaussianBlur(halo.a, (0, 0), 15 * R.S) * 0.55
    R.paint(halo, "#C9CDF2", Mat(flat=True))
    m = m_sub(R.mask(circle(x, y, r)), R.mask(circle(x - r * 0.52, y - r * 0.22, r * 0.92)))
    part(R, m, "#FFF0C2", Mat(puff=8, line_w=1.3, tex=0.7), shadow=False, decal=[(m_union(*[R.mask(circle(x + dx, y + dy, q)) for dx, dy, q in ((18, 14, 4), (24, -4, 3), (8, 25, 3))]), "#EAD6A0", 1.2)])

def mer(R):
    y0 = 236
    ys = np.linspace(0, 1, R.h, dtype=np.float32)[:, None]
    t = np.clip((ys * H - y0) / (H - y0), 0, 1)[..., None]
    col = np.where(t < 0.18, mix(L("#D7A9C2"), L("#7F86C4"), t / 0.18), np.where(t < 0.5, mix(L("#7F86C4"), L("#4F6FB8"), (t - 0.18) / 0.32), mix(L("#4F6FB8"), L("#33559E"), (t - 0.5) / 0.5)))
    col = np.repeat(col, R.w, axis=1)
    a = R.mask(np.array([(-10, y0), (W + 10, y0), (W + 10, H + 10), (-10, H + 10)], float)).to((0, 0, R.w, R.h))[..., None]
    br = value_noise(R.h, R.w, 26 * R.S, 91, octaves=3, stretch=(6, 0.5))
    R.img = R.img * (1 - a) + col * (1 + 0.12 * (br[..., None] - 0.5)) * a
    R.paint(R.mask(np.array([(-10, y0 - 1), (W + 10, y0 - 1), (W + 10, y0 + 3), (-10, y0 + 3)], float)), "#FFE7C4", Mat(flat=True))

def lampion(R, x, y, c="#FFD97A"):
    """Un lampion rond sur son piquet, allumé."""
    halo = R.mask(circle(x, y - 48, 22)).padded(int(26 * R.S)); halo.a = cv2.GaussianBlur(halo.a, (0, 0), 9 * R.S) * 0.6
    R.paint(halo, "#FFE9A8", Mat(flat=True))
    D.ground_shadow(R, x + 2, y + 1, 8, 3, 0.2, dx=2, blur=2)
    part(R, R.mask(rrect(x - 2, y - 44, 4, 44, 1.5)), "#6E5137", Mat(puff=2, line_w=0.9, tex=1.0))
    m = R.mask(ellipse(x, y - 50, 11, 12.5))
    part(R, m, c, Mat(puff=6, line_w=1.1, tex=0.4), shadow=False, decal=[(m_union(*[R.line_mask([(x - 11, y - 50 + d), (x, y - 48 + d), (x + 11, y - 50 + d)], 1.0) for d in (-6, 0, 6)]), "#D99A2E", 0.4)])
    for by in (y - 64, y - 39):
        part(R, R.mask(rrect(x - 5, by, 10, 3.4, 1.5)), NUIT_O, Mat(puff=1.6, line_w=0.8), shadow=False)

def base(R):
    ciel(R)
    lune(R)
    for (x, y, s, sd) in ((150, 188, 0.62, 41), (1046, 206, 0.5, 42)):
        D.cloud(R, x, y, s, sd, c="#E4D3EA")
    # les îles au loin, en ombre
    for pts in ([(120, 238), (150, 222), (196, 216), (236, 224), (262, 238)], [(850, 238), (894, 220), (946, 210), (1000, 218), (1050, 238)]):
        R.paint(R.mask(catmull(pts + [(pts[-1][0], 240), (pts[0][0], 240)])), "#6C6FAE", Mat(puff=6, line=False, tex=0.3), haze=0.12)
    mer(R)
    D.noter("reflets", True)
    C.ile(R, COTE, herbe=("#8CCBA4", "#5FA98A"), seed=88, lagon="#86AEE2", ecume="#E6EBFB")
    C.chemin(R, [([(356, 724), (340, 664), (320, 606)], 15), ([(300, 632), (430, 646), (530, 640), (640, 606)], 13), ([(620, 612), (720, 600), (800, 566), (842, 556)], 12), ([(600, 620), (610, 560), (596, 500), (592, 440)], 11)], seed=87, c="#E9DBC2")
    for (x, y, rx, ry, sd) in ((100, 532, 19, 13, 81), (120, 548, 11, 8, 82), (1118, 566, 17, 12, 83), (742, 700, 13, 9, 84)):
        D.rock(R, x, y, rx, ry, c="#A9A9C4", seed=sd)
    D.palm(R, 1086, 504, 1.0, lean=-14, seed=19)
    for (x, y) in ((404, 700), (498, 612), (700, 560), (716, 446)):
        lampion(R, x, y)
    for (fx, fy, c) in ((452, 706, "#F3EFFF"), (760, 662, OR), (512, 560, "#F3EFFF"), (930, 560, "#C9B8F6")):
        D.flower_stem(R, fx, fy, c, h=13)

# ---------------------------------------------------------------------------- ce qui n'est pas un lieu
def observatoire(R, x=590, y=402):
    """L'observatoire de Nova : une tour ronde, sa coupole ouverte, la longue-vue qui regarde le ciel."""
    D.ground_shadow(R, x + 6, y + 2, 62, 9, 0.26, dx=5, blur=4)
    tour = R.mask(catmull([(x - 46, y, "c"), (x - 44, y - 54, "c"), (x + 44, y - 54, "c"), (x + 46, y, "c")], n=4))
    part(R, tour, "#F1EAF7", Mat(puff=12, profile="pillow", line_w=1.5, tex=0.8), decal=[(m_union(*[R.mask(rrect(x - 48, y - 54 + k * 18, 96, 1.6, 0)) for k in (1, 2)]), "#D6CBE6", 0.4)])
    # la longue-vue sort de la fente de la coupole
    u = np.array([math.cos(math.radians(-52)), math.sin(math.radians(-52))]); v = np.array([-u[1], u[0]]); o = np.array([x + 12, y - 82])
    tube = lambda a, b, l0, l1: R.mask(np.array([tuple(o + u * a + v * l0), tuple(o + u * b + v * l1), tuple(o + u * b - v * l1), tuple(o + u * a - v * l0)]))
    dome = R.mask(catmull([(x - 50, y - 52, "c"), (x - 46, y - 82), (x - 24, y - 104), (x, y - 110), (x + 24, y - 104), (x + 46, y - 82), (x + 50, y - 52, "c")], n=8))
    part(R, dome, NUIT, Mat(puff=20, line_w=1.6, tex=0.8, spec=0.10), decal=[(m_union(*[R.mask(circle(x + dx, y + dy, 1.9)) for dx, dy in ((-30, -72), (-14, -92), (-24, -86), (-34, -60))]), "#DCE3FA", 0.6)])
    fente = m_clip(R.mask(catmull([(x + 4, y - 112), (x + 26, y - 106), (x + 34, y - 60), (x + 6, y - 60)], n=6)), dome)
    part(R, fente, NUIT_O, Mat(puff=3, line_w=1.1, tex=0.4), shadow=False)
    part(R, tube(-6, 40, 7, 8.5), OR, Mat(puff=6, line_w=1.3, spec=0.3))
    part(R, tube(38, 48, 10.5, 10.5), "#C98A1C", Mat(puff=5, line_w=1.2, spec=0.3), shadow=False)
    part(R, R.mask(rrect(x - 53, y - 60, 106, 10, 4)), "#C9BDE0", Mat(puff=4, profile="pillow", line_w=1.2))
    part(R, R.mask(catmull([(x - 12, y, "c"), (x - 12, y - 26), (x, y - 36), (x + 12, y - 26), (x + 12, y, "c")], n=6)), "#7A5A8E", Mat(puff=4, line_w=1.2, tex=0.9), shadow=False)
    for wx in (x - 29, x + 29):
        part(R, R.mask(circle(wx, y - 30, 7)), "#FFE08A", Mat(puff=3, line_w=1.1, tex=0.3), shadow=False)

def longue_vue(R, x=842, y=500):
    """La longue-vue sur son trépied, un tabouret, une lanterne : pour regarder le ciel."""
    part(R, R.mask(ellipse(x, y - 6, 96, 20)), "#7D8BD6", Mat(puff=5, profile="pillow", line_w=1.3, tex=0.8), decal=[(m_sub(R.mask(ellipse(x, y - 6, 82, 15)), R.mask(ellipse(x, y - 6, 76, 12))), "#C7CFF6", 0.8)])
    for (a, b) in (((x - 4, y - 70), (x - 34, y - 6)), ((x, y - 70), (x + 6, y - 2)), ((x + 4, y - 70), (x + 38, y - 8))):
        part(R, R.mask(ribbon(stroke_pts([a, b], n=4), np.full(5, 3.4))), "#8E5F37", Mat(puff=2.4, line_w=1.0, tex=1.0))
    u = np.array([math.cos(math.radians(-34)), math.sin(math.radians(-34))]); v = np.array([-u[1], u[0]]); o = np.array([x, y - 78])
    for a, b, l0, l1, c in ((-46, 26, 7, 9, NUIT), (22, 62, 10.5, 12.5, NUIT_F), (58, 68, 14.5, 14.5, OR), (-54, -44, 8.5, 8.5, OR)):
        part(R, R.mask(np.array([tuple(o + u * a + v * l0), tuple(o + u * b + v * l1), tuple(o + u * b - v * l1), tuple(o + u * a - v * l0)])), c, Mat(puff=6, line_w=1.3, spec=0.25))
    part(R, R.mask(circle(x, y - 72, 6)), OR, Mat(puff=3, line_w=1.0, spec=0.3), shadow=False)
    # le tabouret et la lanterne
    tx = x - 66
    for dx in (-12, 12):
        part(R, R.mask(rrect(tx + dx - 2.5, y - 26, 5, 24, 2)), "#8E5F37", Mat(puff=2, line_w=0.9, tex=1.0))
    part(R, R.mask(ellipse(tx, y - 28, 20, 7)), "#C98B55", Mat(puff=4, line_w=1.1, tex=1.0))
    lampion(R, x + 84, y + 2)

def champignons(R, x=560, y=690):
    """Des champignons qui luisent doucement."""
    for (dx, dy, s, c) in ((-44, -4, 0.9, "#8FD9E8"), (-8, 0, 1.25, "#B9A4F2"), (30, -6, 0.8, "#8FD9E8"), (56, 2, 0.62, "#FFD97A")):
        cx, cy = x + dx, y + dy
        halo = R.mask(ellipse(cx, cy - 26 * s, 30 * s, 20 * s)).padded(int(18 * R.S)); halo.a = cv2.GaussianBlur(halo.a, (0, 0), 8 * R.S) * 0.42
        R.paint(halo, c, Mat(flat=True))
        D.ground_shadow(R, cx + 3, cy + 1, 13 * s, 4 * s, 0.22, dx=3, blur=3)
        part(R, R.mask(catmull([(cx - 6 * s, cy, "c"), (cx - 4.5 * s, cy - 22 * s), (cx + 4.5 * s, cy - 22 * s), (cx + 6 * s, cy, "c")], n=5)), "#F6EFE4", Mat(puff=4, line_w=1.0, tex=0.6))
        chapeau = R.mask(catmull([(cx - 22 * s, cy - 20 * s), (cx - 15 * s, cy - 36 * s), (cx, cy - 43 * s), (cx + 15 * s, cy - 36 * s), (cx + 22 * s, cy - 20 * s), (cx, cy - 16 * s)], n=8))
        part(R, chapeau, c, Mat(puff=9 * s, line_w=1.2, tex=0.6, spec=0.12), decal=[(m_union(*[R.mask(ellipse(cx + a * s, cy - b * s, 3.4 * s, 2.6 * s)) for a, b in ((-9, 28), (3, 34), (12, 26))]), "#FFFDF4", 0.6)])

def cristaux(R, x=990, y=652):
    """Des cristaux clairs, tombés du ciel dit-on."""
    D.ground_shadow(R, x + 5, y + 2, 44, 7, 0.24, dx=4, blur=3)
    for (dx, h, l, a, c) in ((-26, 44, 10, -14, "#A9B6F0"), (24, 50, 11, 12, "#C9B8F6"), (0, 78, 14, 0, "#8FA3EE"), (42, 28, 8, 22, "#A9B6F0"), (-44, 26, 7, -24, "#C9B8F6")):
        A = Affine.T(x + dx, y) @ Affine.R(a)
        P = lambda pts: R.mask(A.apply(np.array(pts, float)))
        part(R, P([(-l, 0), (-l * 0.92, -h * 0.72), (0, -h), (l * 0.92, -h * 0.72), (l, 0)]), c, Mat(puff=5, line_w=1.2, spec=0.55, shin=40, tex=0.4),
             decal=[(P([(-l * 0.1, -2), (0, -h * 0.98), (l * 0.86, -h * 0.72), (l, 0)]), tweak(L(c), dl=-0.07), 0.6)])
    for (fx, fy) in ((x - 60, y + 2), (x + 62, y - 4)):
        D.flower_stem(R, fx, fy, "#F3EFFF", h=12)

def remplissage(R, ident):
    if ident == "D":
        observatoire(R)
    elif ident == "B":
        longue_vue(R)
    elif ident == "C":
        champignons(R)
    elif ident == "E":
        cristaux(R)
    elif ident == "F":
        D.bush(R, 168, 606, 0.72, "#4F9A83", seed=86, flowers="#F3EFFF")
        D.flower_stem(R, 208, 616, OR, h=13)
    else:
        x, y = DISPOSITION["emplacements"][ident]
        D.bush(R, x, y - 14, 0.9, "#4F9A83", seed=85, flowers="#F3EFFF")

# ---------------------------------------------------------------------------- lieux
def fusee(R, x, y, s=1.0):
    """La fusée de Nova : crème, le nez et les ailerons bleu nuit, une ceinture d'or, un hublot. (x, y) = le pied."""
    R.push(Affine.T(x, y) @ Affine.S(s))
    M = lambda pts, n=8: R.mask(catmull(pts, n=n))
    # la tuyère, les ailerons de côté
    part(R, M([(-14, -20, "c"), (14, -20, "c"), (19, 0, "c"), (-19, 0, "c")], 4), "#6B7390", Mat(puff=6, line_w=1.3, spec=0.25))
    for c in (-1, 1):
        part(R, M([(c * 22, -78), (c * 48, -44), (c * 58, 2, "c"), (c * 40, -8), (c * 22, -18)]), NUIT, Mat(puff=8, line_w=1.5, spec=0.12, tex=0.7))
    corps = M([(0, -216), (18, -184), (31, -140), (34, -90), (28, -44), (20, -14, "c"), (-20, -14, "c"), (-28, -44), (-34, -90), (-31, -140), (-18, -184)], 10)
    nez = m_clip(R.mask(np.array([(-60, -240), (60, -240), (60, -156), (-60, -156)], float)), corps)
    ceinture = m_clip(R.mask(rrect(-60, -58, 120, 12, 0)), corps)
    part(R, corps, CREME, Mat(puff=20, line_w=1.7, spec=0.16, tex=0.6), decal=[(nez, NUIT, 0.4), (m_clip(R.mask(rrect(-60, -160, 120, 7, 0)), corps), OR, 0.4), (ceinture, OR, 0.4)])
    part(R, R.mask(circle(0, -112, 18)), OR, Mat(puff=5, line_w=1.4, spec=0.3))
    part(R, R.mask(circle(0, -112, 12.5)), "#8FD9E8", Mat(puff=6, line_w=1.1, spec=0.9, shin=46, tex=0.2), shadow=False, decal=[(R.mask(ellipse(-4, -117, 4, 2.6, -30)), "#FFFFFF", 0.7)])
    part(R, m_fuse(R.mask(HT.etoile(0, -76, 9)), 0.8 * R.k), OR, Mat(puff=3, line_w=1.0, spec=0.4), shadow=False)
    # l'aileron de devant
    part(R, M([(0, -62), (7, -34), (6, 4, "c"), (-6, 4, "c"), (-7, -34)]), NUIT_F, Mat(puff=5, line_w=1.3, spec=0.12))
    R.pop()

def pas_de_tir(R, x, y):
    """Le pas de tir : une estrade ronde de bois, une étoile peinte, la tour de l'échelle et son fanion."""
    D.ground_shadow(R, x + 6, y + 4, 104, 12, 0.26, dx=6, blur=5)
    part(R, m_union(R.mask(ellipse(x, y - 4, 98, 19)), R.mask(rrect(x - 98, y - 16, 196, 12, 0))), "#8E5F37", Mat(puff=6, profile="pillow", line_w=1.4, tex=1.0))
    plateau = R.mask(ellipse(x, y - 18, 98, 18))
    part(R, plateau, "#C98B55", Mat(puff=5, profile="pillow", line_w=1.4, tex=1.0), shadow=False, decal=[(m_sub(R.mask(ellipse(x, y - 18, 80, 14)), R.mask(ellipse(x, y - 18, 75, 11.5))), OR, 0.6)])
    # la tour de l'échelle
    for px in (x - 86, x - 62):
        part(R, R.mask(rrect(px - 3.5, y - 206, 7, 188, 3)), "#A9703F", Mat(puff=3, line_w=1.1, tex=1.0))
    for k in range(9):
        part(R, R.mask(rrect(x - 84, y - 196 + k * 20, 20, 4.4, 2)), "#C98B55", Mat(puff=2, line_w=0.9, tex=1.0), shadow=False)
    part(R, R.mask(rrect(x - 92, y - 148, 64, 8, 3)), "#A9703F", Mat(puff=3, line_w=1.1, tex=1.0))
    part(R, R.mask(np.array([(x - 74, y - 246), (x - 74, y - 222), (x - 44, y - 234)], float)), OR, Mat(puff=3, line_w=1.1))
    part(R, R.mask(rrect(x - 76, y - 248, 3.6, 46, 1.5)), "#8E5F37", Mat(puff=1.6, line_w=0.8), shadow=False)

def espace(R):
    """« Le voyage dans l'espace » : la fusée sur son pas de tir, un lampion."""
    x, y = 322, 486
    pas_de_tir(R, x, y)
    fusee(R, x + 8, y - 20, 1.0)
    lampion(R, x + 88, y + 2)

def horloge(R):
    """« L'horloge de Nova » : l'observatoire et, contre lui, la tour de l'horloge. Le cadran n'a pas d'aiguilles : l'appli
    les pose, à l'heure qu'il est vraiment."""
    x, y = 654, 404
    observatoire(R, 562, 402)
    D.ground_shadow(R, x + 5, y + 1, 40, 7, 0.24, dx=4, blur=4)
    part(R, R.mask(catmull([(x - 35, y, "c"), (x - 31, y - 132, "c"), (x + 31, y - 132, "c"), (x + 35, y, "c")], n=4)), "#F3E3C4", Mat(puff=11, line_w=1.6, tex=0.9),
         decal=[(m_union(*[R.mask(rrect(x - 36, y - 54 + k * 18, 72, 1.5, 0)) for k in range(3)]), "#D9C39A", 0.4)])
    part(R, R.mask(catmull([(x - 45, y - 128, "c"), (x - 22, y - 146), (x, y - 176, "c"), (x + 22, y - 146), (x + 45, y - 128, "c"), (x, y - 123)], n=8)), NUIT, Mat(puff=10, line_w=1.6, tex=0.9))
    part(R, m_fuse(R.mask(HT.etoile(x, y - 180, 9)), 0.8 * R.k), OR, Mat(puff=3, line_w=1.0, spec=0.4), shadow=False)
    cx, cy, r = DISPOSITION["horloge"]
    part(R, R.mask(circle(cx, cy, r + 5)), "#D9A85B", Mat(puff=5, line_w=1.4, spec=0.3))
    part(R, R.mask(circle(cx, cy, r)), "#FFF9EC", Mat(puff=3, profile="pillow", line_w=1.1, tex=0.3), shadow=False)
    flat(R, m_union(*[R.line_mask([(cx + a * math.sin(math.radians(k * 30)), cy - a * math.cos(math.radians(k * 30))) for a in ((r - 6.5 if k % 3 == 0 else r - 4.5), r - 1.8)], 2.2 if k % 3 == 0 else 1.2) for k in range(12)]), "#6E5F4C")
    part(R, R.mask(catmull([(x - 10, y, "c"), (x - 10, y - 24), (x, y - 33), (x + 10, y - 24), (x + 10, y, "c")], n=6)), "#8E5F37", Mat(puff=4, line_w=1.2, tex=0.9), shadow=False)

def calendrier(R):
    """« Le calendrier de Nova » : le grand arbre, un quart de feuillage par saison (dans l'ordre des aiguilles : l'hiver, le
    printemps, l'été, l'automne), et une page de calendrier sur son chevalet."""
    import temps as T  # pas en tête : temps importe espace, qui importe cette île
    x, y, s = 872, 512, 0.44
    D.ground_shadow(R, x + 8, y + 1, 62, 8, 0.28, dx=5, blur=4)
    T.tronc(R, x, y, s)
    m = m_union(*[m_wobble(R.mask(circle(x + bx * s, y + by * s, br * s * 1.04, n=50)), 2.4 * R.S, 8 * R.S, 60 + i) for i, (bx, by, br) in enumerate(T.TOUFFES)])
    cx, cy, L_ = x, y - 296 * s, 200
    quart = lambda dx, dy: m_clip(m, R.mask(np.array([(cx, cy), (cx + dx * L_, cy), (cx + dx * L_, cy + dy * L_), (cx, cy + dy * L_)], float)))
    r = np.random.default_rng(23)
    dans = lambda dx, dy: (cx + dx * (6 + r.random() * 62), cy + dy * (4 + r.random() * 46))
    couverte = lambda px, py: any(math.hypot(px - x - bx * s, py - y - by * s) < br * s * 0.84 for bx, by, br in T.TOUFFES)
    for (dx, dy, c, clair) in ((-1, 1, "#E6EEF8", "#FFFFFF"), (-1, -1, "#F6BBD0", "#FDE6EE"), (1, -1, "#57AE4D", "#8BCF74"), (1, 1, "#E88B3A", "#F7C55C")):
        q = quart(dx, dy)
        part(R, q, c, Mat(puff=11, line_w=1.5, tex=1.0, spec=0.04), shadow=False, decal=[(R.mask(ellipse(cx + dx * 30 - 8, cy + dy * 24 - 8, 15, 9, -20)), clair, 4)])
        for k in range(26):
            px, py = dans(dx, dy)
            if not couverte(px, py):
                continue
            if c == "#E6EEF8":
                flat(R, R.mask(circle(px, py, 1.5)), "#B9CBE2")
            elif c == "#F6BBD0":
                T.fleur5(R, px, py, 4.6, "#FFFFFF")
            elif c == "#E88B3A":
                T.feuille_morte(R, px, py, 9, r.random() * 6, T.ROUX[k % 4])
    for (px, py, k) in ((x + 74, y - 34, 0), (x + 58, y - 12, 1), (x + 92, y - 6, 2), (x + 40, y - 2, 3)):
        T.feuille_morte(R, px, py, 10, 0.5 + k, T.ROUX[k])
    # la page de calendrier, sur deux pieds
    px, py, l, h_ = x - 128, y - 86, 70, 66
    for dx in (12, l - 12):
        part(R, R.mask(rrect(px + dx - 2.5, py + h_ - 6, 5, 30, 2)), "#8E5F37", Mat(puff=2, line_w=0.9, tex=1.0))
    part(R, R.mask(rrect(px - 4, py - 5, l + 8, h_ + 10, 6)), "#C98B55", Mat(puff=4, line_w=1.4, tex=1.0))
    part(R, R.mask(rrect(px, py, l, h_, 4)), "#FFFDF8", Mat(puff=2, profile="pillow", line_w=1.1, tex=0.3), shadow=False)
    part(R, R.mask(rrect(px, py, l, 15, 4)), NUIT, Mat(puff=2, line_w=1.0, tex=0.4), shadow=False)
    flat(R, m_union(*[R.mask(rrect(px + 6 + c * 12.2, py + 20 + g * 11.4, 9.4, 8.4, 2)) for g in range(4) for c in range(5)]), "#DCE3FA")
    flat(R, R.mask(etoile4(px + 6 + 3 * 12.2 + 4.7, py + 20 + 11.4 * 2 + 4.2, 8)), "#F0803C")
    lampion(R, x + 104, y + 2)

def anime(R, nom):
    if nom == "nova":
        # Nova accueille à l'entrée du chemin
        D.ground_shadow(R, 240, 702, 30, 7, 0.26, dx=5, blur=4)
        HT.nova(R, 234, 702 - 92 * 0.5, 0.5, expr="content", salut=True)
    else:
        raise KeyError(nom)

def lieu(R, activite):
    {"espace": espace, "calendrier": calendrier, "horloge": horloge}[activite](R)

DESSINS = {"base": base, "remplissage": remplissage, "lieu": lieu, "anime": anime}
