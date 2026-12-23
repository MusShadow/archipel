"""« Le voyage dans l'espace » (livraison 6, lot 3), avec Nova : le Soleil, les huit planètes, Pluton et la Lune, le ciel du
jour et de la nuit, la Terre vue de très haut, et le voyage vers la Lune.

Les planètes sont des boules peintes dans la finition album. Leur dessin est une carte (longitude, latitude) enroulée sur
la boule (sphere) : les bandes de Jupiter, les continents de la Terre (les contours de src/flags.ts, comme la carte du
monde), les mers de la Lune à leur place. Ce qui aide à les reconnaître est vrai (sources : README, « Lot 3, 2e partie ») :
Mercure grise et criblée de cratères ; Vénus jaune pâle, tout en nuages ; Mars rouille, son pôle blanc ; Jupiter rayée,
sa grande tache rouge au sud ; les grands anneaux de Saturne ; Uranus et Neptune presque de la même couleur, bleu-vert,
Neptune un peu plus bleue (Oxford, 2024 : les images très bleues de Neptune étaient trop contrastées), Uranus couchée,
son anneau fin presque debout ; Pluton et son cœur clair. Les tailles et les distances, elles, ne sont pas à l'échelle
(sauf dans la question « la plus grosse, la plus petite », que l'appli met à l'échelle : src/espace.ts)."""
import math
import pathlib
import re
import numpy as np
import cv2
from moteur import *
from personnages import part, flat, INK
import decors as D
from jeux_decouvertes import glacis

R0 = 80                 # le rayon d'une planète dans son cadre
CADRE = (200, 200)      # le cadre d'une planète ; son milieu en (100, 100)
C0 = 100
MW, MH = 1024, 512      # les cartes : longitude de -180 à 180, latitude de 90 à -90


# ---------------------------------------------------------------------------- une carte enroulée sur une boule
def sphere(cx, cy, r, carte, axe=0.0, vers=0.0, lon0=0.0):
    """albedo d'une boule : le pôle nord penche de « axe » degrés vers la droite et de « vers » degrés vers nous ; la
    longitude lon0 est en face. vers=90 : la boule vue du dessus, le pôle au milieu."""
    a, b = math.radians(axe), math.radians(vers)
    Rx = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])   # le nord se penche vers nous (z)
    Rz = np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1]])   # puis vers la droite
    M = Rz @ Rx  # colonnes : l'est, le nord et l'avant de la planète, dans le repère de l'image (x à droite, y en haut, z vers nous)
    def alb(x, y, base):
        u, v = (x - cx) / r, -(y - cy) / r
        q = np.clip(np.hypot(u, v), 1e-6, None)
        k = np.where(q > 0.998, 0.998 / q, 1.0)
        u, v = u * k, v * k
        z = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))
        est, nord, avant = (M[0, i] * u + M[1, i] * v + M[2, i] * z for i in range(3))
        lat = np.arcsin(np.clip(nord, -1, 1))
        lon = np.arctan2(est, avant) + math.radians(lon0)
        px = ((lon / (2 * math.pi) + 0.5) % 1.0) * MW - 0.5
        py = (0.5 - lat / math.pi) * MH - 0.5
        return cv2.remap(carte, px.astype(np.float32), py.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return alb

def bruit(cell, graine, octaves=4, etire=(1.0, 1.0), pers=0.5):
    return value_noise(MH, MW, cell, graine, octaves=octaves, pers=pers, stretch=etire)

LAT = np.linspace(90, -90, MH, dtype=np.float32)[:, None] * np.ones((1, MW), np.float32)
LON = np.linspace(-180, 180, MW, dtype=np.float32)[None, :] * np.ones((MH, 1), np.float32)

def bandes(etapes, graine, remous=5.0, fil=0.35, cell=46):
    """Des bandes de nuages : la couleur selon la latitude (etapes : latitude, couleur), déformées par des remous."""
    d = (bruit(cell, graine, 4, (3.2, 0.7)) - 0.5) * 2 * remous + (bruit(16, graine + 5, 3, (6.0, 0.5)) - 0.5) * 2 * remous * fil
    lat = LAT + d * np.cos(np.radians(LAT))
    pos = [e[0] for e in etapes]
    out = np.zeros((MH, MW, 3), np.float32)
    for c in range(3):
        out[..., c] = np.interp(lat, pos, [L(e[1])[c] for e in etapes])
    return out

def tache(carte, lon, lat, rl, rh, couleur, doux=2.0, op=1.0, contour=None, brut=0.0):
    """Une tache ovale (une tempête, une mer de la Lune), en degrés ; brut : son bord irrégulier."""
    q = np.hypot((LON - lon) * np.cos(np.radians(np.clip(lat, -80, 80))) / rl, (LAT - lat) / rh)
    if brut:
        q = q + (bruit(26, 7 + int(abs(lon * 3 + lat)), 3) - 0.5) * 2 * brut
    if contour:
        a = np.clip(1 - np.abs(q - 1.12) / 0.16, 0, 1) * 0.8
        carte = mix(carte, L(contour), a[..., None])
    a = np.clip((1 - q) * rl / doux + 0.5, 0, 1) * op
    return mix(carte, L(couleur), a[..., None])


# ---------------------------------------------------------------------------- les cartes
def carte_mercure():
    n = bruit(70, 11) * 0.6 + bruit(18, 12, 3) * 0.4
    return mix(L("#A79C92"), L("#7F766F"), np.clip((n - 0.42) * 3.4, 0, 1)[..., None])

def carte_venus():
    return bandes([(-90, "#E9CE92"), (-55, "#F3DFAE"), (-30, "#E7C884"), (-8, "#F8EBC6"), (14, "#EBCF90"), (38, "#F6E6B9"), (62, "#E6C681"), (90, "#EDD49A")], 21, remous=17, cell=74)

def continents():
    """Les terres, d'après les contours de src/flags.ts (longitude, latitude) ; l'Antarctique est la calotte du sud."""
    src = (pathlib.Path(__file__).resolve().parents[2] / "src/flags.ts").read_text(encoding="utf-8")
    formes = re.findall(r"^const [A-Z]+: LL\[\] = (\[\[.*?\]\]);", src, re.M)
    assert len(formes) >= 15, "les contours des continents ont changé de forme dans src/flags.ts"
    m = np.zeros((MH * 2, MW * 2), np.uint8)
    for f in formes:
        pts = np.array(eval(f, {"__builtins__": {}}), float)  # des nombres seulement : le motif le garantit
        poly = np.stack([(pts[:, 0] + 180) / 360 * MW * 2, (90 - pts[:, 1]) / 180 * MH * 2], 1)
        cv2.fillPoly(m, [np.round(catmull(poly, n=5)).astype(np.int32)], 255)
    return cv2.resize(m, (MW, MH), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

def carte_terre(nuages=True):
    terre = continents()
    mer = mix(L("#2F7FD0"), L("#2467B4"), bruit(60, 31)[..., None])
    # les déserts (Sahara, Arabie, Asie centrale, Australie), les forêts, les steppes
    sec = np.zeros((MH, MW), np.float32)
    for (lo, la, rl, rh) in ((8, 23, 30, 11), (46, 24, 16, 10), (72, 41, 26, 9), (133, -25, 15, 10), (-110, 34, 11, 10), (20, -24, 9, 8), (-69, -26, 5, 14)):
        sec = np.maximum(sec, np.clip(1.25 - np.hypot((LON - lo) * np.cos(np.radians(la)) / rl, (LAT - la) / rh), 0, 1))
    sol = mix(L("#5DAA52"), L("#86BB57"), bruit(26, 33)[..., None])
    sol = mix(sol, L("#E2C37A"), np.clip(sec * 1.7, 0, 1)[..., None])
    sol = mix(sol, L("#F4F8FA"), np.clip((LAT - 66) / 7 + (bruit(20, 35) - 0.5), 0, 1)[..., None])  # le Groenland, le Grand Nord
    col = mix(mer, sol, terre[..., None])
    # la glace du pôle Nord et l'Antarctique : un bord en grandes vagues (on voit aussi la Terre du dessus)
    bord = np.where(LAT > 0, 78, 69) + 1.5 * np.sin(np.radians(3 * LON + 40)) + 0.9 * np.sin(np.radians(7 * LON + 10))
    glace = np.clip((np.abs(LAT) - bord) / 1.6, 0, 1)
    col = mix(col, L("#F7FBFD"), glace[..., None])
    if nuages:
        n = bruit(58, 41, 5, (2.4, 0.8)) * 0.7 + bruit(24, 42, 3, (3.0, 0.7)) * 0.3
        a = np.clip((n - 0.56) * 7, 0, 1) * np.clip(1.15 - np.abs(np.abs(LAT) - 42) / 60, 0, 1)
        col = mix(col, L("#FFFFFF"), (a * 0.92)[..., None])
    return col

def carte_mars():
    n = bruit(80, 51) * 0.65 + bruit(22, 52, 3) * 0.35
    col = mix(L("#E07A47"), L("#C45A30"), np.clip((n - 0.4) * 3, 0, 1)[..., None])
    # les plaines sombres, surtout au sud ; la grande faille ; les calottes de glace
    for (lo, la, rl, rh) in ((-20, -18, 34, 9), (22, -8, 14, 14), (62, -34, 26, 9), (-64, -40, 24, 8), (-34, 42, 20, 7)):
        col = tache(col, lo, la, rl, rh, "#9A4226", doux=9, op=0.55, brut=0.4)
    col = tache(col, -4, -8, 25, 2.6, "#8C3A22", doux=4, op=0.6, brut=0.5)
    glace = np.clip((LAT - 74) / 3 + (bruit(18, 53) - 0.5) * 3, 0, 1) + np.clip((-LAT - 80) / 3 + (bruit(18, 54) - 0.5) * 3, 0, 1)
    return mix(col, L("#FBF4EC"), np.clip(glace, 0, 1)[..., None])

def carte_jupiter():
    col = bandes([(-90, "#B79C86"), (-60, "#C9B097"), (-50, "#E9D9C0"), (-40, "#C99E78"), (-33, "#F1E6D2"), (-27, "#B96F47"), (-12, "#C27B4E"), (-8, "#F8EEDC"), (6, "#FBF3E4"),
                  (9, "#A95E3A"), (18, "#C6825A"), (24, "#F2E5CE"), (32, "#CFA981"), (40, "#EDDDC4"), (52, "#C4A88E"), (90, "#AF9581")], 61, remous=3.6, cell=40)
    # la grande tache rouge, au sud de l'équateur
    return tache(col, 24, -22, 17, 9.5, "#D27B50", doux=3.0, contour="#F7EAD6")

def carte_saturne():
    return bandes([(-90, "#C9A871"), (-55, "#DDBE85"), (-32, "#EFD9A6"), (-14, "#E1C288"), (4, "#F8E9C3"), (22, "#E6C98F"), (44, "#EED7A4"), (66, "#D3B47C"), (90, "#C6A672")], 71, remous=2.0, cell=40)

def carte_uranus():
    # la lumière, chaude, tire vers le vert : la carte part donc d'un bleu plus franc, pour arriver au bleu-vert pâle des photos
    return bandes([(-90, "#A6D9E9"), (-30, "#AEDDEC"), (10, "#B9E4F1"), (45, "#C7EAF5"), (90, "#DBF3F9")], 81, remous=2.0, cell=60)

def carte_neptune():
    col = bandes([(-90, "#83BFE0"), (-50, "#92CCE6"), (-22, "#82BDDF"), (0, "#9AD1E9"), (28, "#88C3E2"), (60, "#96CDE7"), (90, "#84BEDF")], 91, remous=3.0, cell=50)
    col = tache(col, -18, -20, 15, 7, "#5E9DC9", doux=4, op=0.85)
    for (lo, la, rl, rh) in ((-16, -31, 17, 2.4), (26, 24, 22, 2.2), (6, 33, 15, 1.8), (34, -46, 16, 2.0)):  # des filets de nuages blancs
        col = tache(col, lo, la, rl, rh, "#FFFFFF", doux=7.0, op=0.75, brut=0.35)
    return col

def carte_pluton():
    n = bruit(64, 95) * 0.6 + bruit(20, 96, 3) * 0.4
    col = mix(L("#D9BE9F"), L("#B08C6C"), np.clip((n - 0.4) * 3, 0, 1)[..., None])
    col = tache(col, -50, -14, 34, 13, "#6E4A38", doux=8, op=0.75, brut=0.35)
    # la grande plaine de glace, en forme de cœur : deux lobes, une pointe vers le bas (longitude 10, latitude -2)
    t = np.linspace(0, 2 * math.pi, 90)
    x, y = 16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    pts = np.stack([(10 + x * 2.35 + 180) / 360 * MW, (90 - (-1 + y * 2.35)) / 180 * MH], 1)
    m = np.zeros((MH, MW), np.uint8); cv2.fillPoly(m, [np.round(pts * 8).astype(np.int32)], 255, lineType=cv2.LINE_AA, shift=3)
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.6)
    return mix(col, L("#FBEFDD"), m[..., None])

def carte_lune():
    n = bruit(58, 101) * 0.6 + bruit(16, 102, 3) * 0.4
    col = mix(L("#EDE8DC"), L("#CFC8BA"), np.clip((n - 0.4) * 2.6, 0, 1)[..., None])
    # les « mers » de la face que l'on voit, à leur place (longitude, latitude)
    for (lo, la, rl, rh) in ((-17, 34, 17, 14), (18, 28, 11, 9.5), (31, 8, 14, 9.5), (59, 17, 7, 7.5), (52, -6, 10, 11), (35, -15, 6, 6), (-55, 20, 13, 28), (-38, -24, 7, 7), (-16, -21, 12, 9), (-22, 4, 15, 10)):
        col = tache(col, lo, la, rl, rh, "#A9A69D", doux=6, op=0.8, brut=0.42)
    # Tycho, le cratère aux longs rayons clairs, au sud
    est, nord = (LON + 11) * math.cos(math.radians(43)), LAT + 43
    d, a = np.hypot(est, nord), np.arctan2(nord, est)
    rayons = np.clip((np.abs(np.sin(a * 4.5 + 0.4)) - 0.86) * 9, 0, 1) * np.clip(1 - d / 34, 0, 1)
    col = mix(col, L("#FBF8EF"), (rayons * 0.6)[..., None])
    return tache(col, -11, -43, 4.6, 3.6, "#FFFDF6", doux=2, op=0.9)

_CARTES = {}
def carte(nom, **kw):
    cle = (nom, tuple(sorted(kw.items())))
    if cle not in _CARTES:
        _CARTES[cle] = np.ascontiguousarray(globals()[f"carte_{nom}"](**kw).astype(np.float32))
    return _CARTES[cle]


# ---------------------------------------------------------------------------- les boules
def boule(R, nom, cx, cy, r, trait=1.7, **vue):
    m = R.mask(circle(cx, cy, r, n=120))
    part(R, m, "#CFC8BA", Mat(puff=r * 0.92, line_w=trait, tex=0.5, spec=0.05, shin=12), shadow=False, albedo=sphere(cx, cy, r, carte(nom), **vue))
    return m

def crateres(R, liste, clair, sombre):
    """Des cratères : le fond dans l'ombre du côté de la lumière, le bord opposé éclairé."""
    for (x, y, q) in liste:
        m = R.mask(ellipse(x, y, q, q * 0.92))
        glacis(R, m, sombre, 0.42, flou=0.5)
        glacis(R, m_sub(m, R.mask(ellipse(x - q * 0.26, y - q * 0.28, q, q * 0.92))), clair, 0.75, flou=0.5)

def mercure(R, c=C0, r=R0):
    boule(R, "mercure", c, c, r)
    k = r / 80
    crateres(R, [(c + x * k, c + y * k, q * k) for x, y, q in ((-34, -30, 13), (18, -44, 8), (-6, -4, 10), (36, -8, 12), (-46, 16, 8), (8, 34, 14), (-22, 46, 7), (44, 32, 7), (-14, -58, 6), (56, -34, 5), (30, 58, 5), (-60, -12, 5))], "#D6CBC0", "#5D544D")

def venus(R):
    boule(R, "venus", C0, C0, R0, axe=14)

def terre(R):
    boule(R, "terre", C0, C0, R0, axe=20, vers=20, lon0=14)

def mars(R):
    boule(R, "mars", C0, C0, R0, axe=18, vers=8)
    crateres(R, [(76, 66, 6), (128, 128, 7), (64, 124, 5), (140, 74, 4)], "#F0A070", "#8A3B22")

def jupiter(R):
    boule(R, "jupiter", C0, C0, R0, axe=3)

def anneaux(R, cx, cy, r, bords, aplati, rot, devant=0):
    """Des anneaux (bords : rayon dedans, rayon dehors, couleur). devant=0 : entiers, derrière la planète. Puis, une fois
    la planète peinte, seulement leur moitié de devant (devant=1 : celle du bas, -1 : l'autre) : les mêmes, au même
    endroit, donc sans raccord."""
    anneau = lambda a, b: m_sub(R.mask(ellipse(cx, cy, r * b, r * b * aplati, rot, n=160)), R.mask(ellipse(cx, cy, r * a, r * a * aplati, rot, n=160)))
    avant = R.img.copy() if devant else None
    part(R, m_union(*[anneau(a, b) for a, b, _ in bords]), bords[0][2], Mat(puff=r * 0.05, profile="pillow", line_w=1.3, tex=0.5, spec=0.06), shadow=False,
         decal=[(anneau(a, b), col, 0.3) for a, b, col in bords])
    if devant:
        u = np.array([math.cos(math.radians(rot)), math.sin(math.radians(rot))]); v = np.array([-u[1], u[0]]) * devant
        c, g = np.array([cx, cy]), r * 4
        demi = R.mask(np.array([c - u * g, c + u * g, c + u * g + v * g, c - u * g + v * g])).to((0, 0, R.w, R.h))[..., None]
        R.img = avant * (1 - demi) + R.img * demi

ANNEAUX_SATURNE = [(1.24, 1.50, "#C2A070"), (1.50, 1.94, "#F0DCAE"), (2.02, 2.26, "#DBC08A")]  # la division de Cassini reste vide
CADRE_SATURNE = (400, 200)
def saturne(R):
    cx, cy, rot, ap = 200, 100, -14, 0.30
    r = 74
    anneaux(R, cx, cy, r, ANNEAUX_SATURNE, ap, rot)
    boule(R, "saturne", cx, cy, r, axe=-14, vers=17)
    # l'ombre des anneaux sur la planète, puis les anneaux de devant
    ombre = m_clip(R.mask(ellipse(cx - 2, cy + 9, r * 1.9, r * 1.9 * ap, rot, n=160)), R.mask(circle(cx, cy, r - 1)))
    ombre = m_sub(ombre, R.mask(ellipse(cx, cy, r * 1.24, r * 1.24 * ap, rot, n=160)), R.mask(np.array([(cx - 200, cy + 200 * 0.249), (cx + 200, cy - 200 * 0.249), (cx + 200, -200), (cx - 200, -200)])))
    glacis(R, ombre, "#7A5C34", 0.34, flou=1.2)
    anneaux(R, cx, cy, r, ANNEAUX_SATURNE, ap, rot, 1)

ANNEAU_URANUS = [(1.42, 1.50, "#E9F3F1")]
CADRE_URANUS = (200, 260)
def uranus(R):
    # couchée : son axe est presque à l'horizontale, et son anneau, très fin, presque debout
    cx, cy, r = 100, 130, 76
    anneaux(R, cx, cy, r, ANNEAU_URANUS, 0.20, 82)
    boule(R, "uranus", cx, cy, r, axe=-98, vers=12)
    anneaux(R, cx, cy, r, ANNEAU_URANUS, 0.20, 82, -1)

def neptune(R):
    boule(R, "neptune", C0, C0, R0, axe=22)

def pluton(R):
    boule(R, "pluton", C0, C0, R0, axe=8)
    crateres(R, [(58, 62, 6), (136, 56, 5), (62, 138, 7), (44, 92, 4)], "#F0DCC4", "#7D5B45")

def lune(R, cx=C0, cy=C0, r=R0):
    boule(R, "lune", cx, cy, r)
    k = r / 80
    crateres(R, [(cx + x * k, cy + y * k, q * k) for x, y, q in ((-22, 62, 6), (24, 52, 7), (48, 40, 5), (6, 30, 5), (60, -44, 4), (-60, -14, 5), (-34, -10, 4), (36, 62, 4), (2, -66, 4))], "#FFFDF6", "#9C978C")

CADRE_SOLEIL = (300, 300)
def soleil(R):
    # il fait sa propre lumière : pas de côté dans l'ombre, un cœur presque blanc, un bord orangé, un grand halo
    c, r = 150, 92
    m = R.mask(circle(c, c, r + 58)); m.a = np.ones_like(m.a)
    yy, xx = np.mgrid[m.box[1]:m.box[3], m.box[0]:m.box[2]].astype(np.float32) / R.S
    d = np.hypot(xx - c, yy - c)
    m.a = (np.clip(1 - (d - r) / 56, 0, 1) ** 2.2 * 0.8).astype(np.float32)
    R.paint(m, "#FFCF6B", Mat(flat=True))
    grain = value_noise(R.h, R.w, 15 * R.S, 112, octaves=4)
    def feu(x, y, base):
        q = np.clip(np.hypot(x - c, y - c) / r, 0, 1)[..., None]
        ix, iy = np.clip((x * R.S).astype(int), 0, R.w - 1), np.clip((y * R.S).astype(int), 0, R.h - 1)
        col = np.where(q < 0.62, mix(L("#FFF0B0"), L("#FFD250"), q / 0.62), mix(L("#FFD250"), L("#FF9F2A"), (q - 0.62) / 0.38))
        return col * (1 + 0.34 * (grain[iy, ix][..., None] - 0.5))
    R.paint(R.mask(circle(c, c, r, n=120)), "#FFD24D", Mat(flat=True), albedo=feu)


# ---------------------------------------------------------------------------- le ciel, au-dessus de la maison
import ile_ciel as IC
import ile_commun as CM

def la_nuit(a):
    """Les couleurs du jour, vues la nuit : plus sombres, bleuies."""
    return mix(a * 0.40, L("#2B3A86"), 0.36)

CADRE_CIEL = (900, 900)  # le bas du ciel : l'horizon est caché par la bande de terre
def ciel(R, etapes, etoiles=0):
    R.vgradient(sorted((1 - h, c) for h, c in etapes))  # h : la hauteur au-dessus de l'horizon, de 0 à 1
    if etoiles:
        r = np.random.default_rng(etoiles)
        yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / R.S
        # une écharpe de lumière pâle : la Voie lactée
        d = (xx * 0.5 + (yy - 560)) / 150 + (value_noise(R.h, R.w, 110 * R.S, 7, octaves=4) - 0.5) * 2.4
        R.img = R.img + (np.exp(-d * d) * 0.075 * (0.6 + value_noise(R.h, R.w, 30 * R.S, 8)))[..., None] * L("#B9C4FF")
        for _ in range(230):
            x, y = r.random() * 900, r.random() * 700
            R.paint(R.mask(circle(x, y, 0.8 + r.random() ** 2 * 1.5)), "#FFF8E4", Mat(flat=True), haze=0.0)

def etoile4(x, y, r, creux=0.22):
    pts = []
    for k in range(8):
        a, q = math.radians(k * 45 - 90), r if k % 2 == 0 else r * creux
        pts.append((x + q * math.cos(a), y + q * math.sin(a)))
    return np.array(pts)

def etoile(R):
    """Une étoile à toucher : quatre branches douces, un halo."""
    c = 50
    h = R.mask(circle(c, c, 17)).padded(int(26 * R.S)); h.a = cv2.GaussianBlur(h.a, (0, 0), 9 * R.S) * 0.8
    R.paint(h, "#FFE9A6", Mat(flat=True))
    flat(R, R.mask(etoile4(c, c, 32)), "#FFF6D8")
    flat(R, R.mask(circle(c, c, 8.5)), "#FFFFFF")

CADRE_LUNE_CIEL = (260, 260)
def lune_pleine(R):
    """La Lune dans le ciel de la nuit : la même, avec sa lueur."""
    c, r = 130, 74
    h = R.mask(circle(c, c, r + 40)).padded(4); yy, xx = np.mgrid[h.box[1]:h.box[3], h.box[0]:h.box[2]].astype(np.float32) / R.S
    h.a = (np.clip(1 - (np.hypot(xx - c, yy - c) - r) / 42, 0, 1) ** 2 * 0.55).astype(np.float32)
    R.paint(h, "#E9EDFF", Mat(flat=True))
    lune(R, c, c, r)

def lune_du_jour(R):
    """La Lune en plein jour : on ne voit que son côté éclairé, pâle dans le bleu (au premier quartier, le côté droit)."""
    c, r = C0, R0
    demi = np.array([(c + r * math.cos(a), c + r * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 60)] + [(c - 20 * math.cos(a), c + r * math.sin(a)) for a in np.linspace(math.pi / 2, -math.pi / 2, 60)])
    f = sphere(c, c, r, carte("lune"))
    R.paint(R.mask(demi), "#FFFFFF", Mat(flat=True), albedo=lambda x, y, b: mix(f(x, y, b), L("#DDEFF8"), 0.52))

CADRE_NUAGE = (230, 110)
def nuage(c):
    return lambda R: D.cloud(R, 62, 66, 1.05, 4, c=c)

# ---------------------------------------------------------------------------- la maison, et la bande de terre
def maison(R, x, y, s=1.0, allumee=False):
    """La maison de l'enfant : murs crème, toit de tuiles, une cheminée ; (x, y) = le milieu du seuil."""
    R.push(Affine.T(x, y) @ Affine.S(s))
    M = lambda pts, n=4: R.mask(catmull(pts, n=n))
    part(R, R.mask(rrect(17, -92, 13, 30, 2)), "#C46F4C", Mat(puff=3, line_w=1.3, tex=1.0))
    part(R, M([(-38, 0, "c"), (-37, -48, "c"), (37, -48, "c"), (38, 0, "c")]), "#F8EACF", Mat(puff=9, profile="pillow", line_w=1.5, tex=0.9))
    part(R, M([(-49, -44, "c"), (-24, -84), (0, -90), (24, -84), (49, -44, "c")], 8), "#D9774F", Mat(puff=8, line_w=1.6, tex=1.0),
         decal=[(m_union(*[R.line_mask([(-46 + k * 4, -52 - k * 10), (0, -49 - k * 11), (46 - k * 4, -52 - k * 10)], 1.4) for k in range(3)]), "#B85F3C", 0.4)])
    part(R, M([(-9, 0, "c"), (-9, -24), (0, -32), (9, -24), (9, 0, "c")], 6), "#8E5F37", Mat(puff=3, line_w=1.2, tex=1.0), shadow=False)
    flat(R, R.mask(circle(5, -14, 1.6)), "#FFC145")
    for wx in (-25, 25):
        part(R, R.mask(rrect(wx - 7.5, -35, 15, 15, 3)), "#BFE6F2", Mat(puff=2.4, line_w=1.2, tex=0.2, spec=0.3), shadow=False)
        flat(R, m_union(R.mask(rrect(wx - 0.8, -35, 1.6, 15, 0)), R.mask(rrect(wx - 7.5, -28.3, 15, 1.6, 0))), "#FFFDF6")
    if allumee:
        t, R.teinte = getattr(R, "teinte", None), None
        for wx in (-25, 25):
            h = R.mask(rrect(wx - 9, -37, 18, 19, 3)).padded(int(16 * R.k)); h.a = cv2.GaussianBlur(h.a, (0, 0), 6 * R.k) * 0.7
            R.paint(h, "#FFE08A", Mat(flat=True))
            part(R, R.mask(rrect(wx - 7.5, -35, 15, 15, 3)), "#FFE38F", Mat(puff=2.4, line_w=1.2, tex=0.2), shadow=False)
            flat(R, m_union(R.mask(rrect(wx - 0.8, -35, 1.6, 15, 0)), R.mask(rrect(wx - 7.5, -28.3, 15, 1.6, 0))), "#C98B3C")
        R.teinte = t
    R.pop()

CADRE_MAISON = (156, 130)
def maison_seule(R, nuit=False):
    """La maison et son arbre, posés sur la Terre vue de très haut."""
    R.teinte = la_nuit if nuit else None
    x, y = 62, 118
    part(R, R.mask(ellipse(70, y, 58, 8)), "#6DB95B", Mat(puff=4, profile="pillow", line_w=1.3, tex=0.9), shadow=False)
    D.round_tree(R, 108, y - 1, 0.44, seed=75)
    maison(R, x, y - 1, 1.0, allumee=nuit)
    R.teinte = None

CADRE_SOL = (1100, 240)
def sol(R, nuit=False):
    """La terre sous le ciel : des collines, la maison, l'observatoire de Nova, des arbres. Le jour, ou la nuit."""
    R.teinte = la_nuit if nuit else None
    loin = R.mask(catmull([(-40, 150), (110, 112), (300, 142), (500, 104), (720, 138), (930, 100), (1140, 146), (1140, 270), (-40, 270)], n=10))
    part(R, loin, "#9AD0A0", Mat(puff=12, line_w=1.2, tex=0.6), shadow=False)
    pre = R.mask(catmull([(-40, 182), (160, 166), (380, 184), (600, 168), (840, 182), (1140, 164), (1140, 280), (-40, 280)], n=10))
    bruit_pre = value_noise(R.h, R.w, 9 * R.S, 5, octaves=3)
    def herbe(x, y, base):
        ix, iy = np.clip((x * R.S).astype(int), 0, R.w - 1), np.clip((y * R.S).astype(int), 0, R.h - 1)
        return mix(L("#86CB6C"), L("#66B255"), np.clip((y - 170) / 70 * 0.7 + (bruit_pre[iy, ix] - 0.5) * 0.9 + 0.2, 0, 1)[..., None])
    part(R, pre, "#77C062", Mat(puff=10, line_w=1.5, tex=1.0), shadow=False, albedo=herbe)
    part(R, R.mask(catmull([(421, 200, "c"), (439, 200, "c"), (446, 220), (462, 250, "c"), (410, 250, "c"), (424, 222)], n=8)), "#EAD9B0", Mat(puff=3, line_w=1.1, tex=0.9), shadow=False)
    for (x, y, s, g) in ((226, 200, 0.70, 71), (566, 192, 0.50, 72), (930, 202, 0.74, 73), (1040, 196, 0.5, 74), (70, 200, 0.6, 75)):
        D.round_tree(R, x, y, s, seed=g)
    IC.observatoire(R, 742, 206)
    maison(R, 430, 202, 1.06, allumee=nuit)
    for (x, y, s, g) in ((330, 212, 0.62, 81), (640, 214, 0.55, 82), (860, 214, 0.5, 83)):
        D.bush(R, x, y, s, "#5DB04E", seed=g, flowers="#FFFDF6")
    for (x, y, c) in ((520, 224, "#FF9F5B"), (548, 228, "#F49AB8"), (290, 226, "#FFC145"), (690, 228, "#8C6BE0"), (150, 226, "#F49AB8"), (820, 230, "#FFC145")):
        D.flower_stem(R, x, y, c, h=13)
    if nuit:  # la fenêtre de l'observatoire aussi
        R.teinte = None
        for wx in (742 - 29, 742 + 29):
            h = R.mask(circle(wx, 176, 8)).padded(int(14 * R.S)); h.a = cv2.GaussianBlur(h.a, (0, 0), 5 * R.S) * 0.7
            R.paint(h, "#FFE08A", Mat(flat=True))
            part(R, R.mask(circle(wx, 176, 7)), "#FFE38F", Mat(puff=3, line_w=1.1, tex=0.3), shadow=False)
    R.teinte = None

JOUR = [(0.0, "#E9F7F6"), (0.16, "#CDEEF6"), (0.40, "#93D4F0"), (0.62, "#6CBFEA"), (1, "#5FB4E6")]
SOIR = [(0.0, "#FFD79A"), (0.15, "#FFD79A"), (0.23, "#F7B99A"), (0.32, "#D999B4"), (0.44, "#9385C2"), (0.60, "#5A66AE"), (1, "#46549C")]
NUIT = [(0.0, "#5A6CB4"), (0.16, "#4A5BA6"), (0.36, "#2F3E86"), (0.62, "#1D2963"), (1, "#18224F")]

# ---------------------------------------------------------------------------- les cartes « le jour », « la nuit »
CADRE_CARTE = (260, 190)
def carte_moment(R, nuit):
    R.vgradient([(0, "#1D2963"), (0.6, "#3C4C99"), (1, "#5A6CB4")] if nuit else [(0, "#6CBFEA"), (0.7, "#B5E3F3"), (1, "#DFF4F5")])
    if nuit:
        r = np.random.default_rng(5)
        for _ in range(26):
            R.paint(R.mask(circle(r.random() * 260, r.random() * 110, 0.9 + r.random() * 1.0)), "#FFF8E4", Mat(flat=True))
        for (x, y, q) in ((40, 40, 9), (118, 26, 7), (150, 66, 6), (236, 88, 7)):
            flat(R, R.mask(etoile4(x, y, q)), "#FFF6D8")
        x, y, q = 200, 48, 25
        h = R.mask(circle(x + 5, y + 2, q * 0.9)).padded(int(36 * R.S)); h.a = cv2.GaussianBlur(h.a, (0, 0), 12 * R.S) * 0.5
        R.paint(h, "#C9CDF2", Mat(flat=True))
        part(R, m_sub(R.mask(circle(x, y, q)), R.mask(circle(x - q * 0.52, y - q * 0.22, q * 0.92))), "#FFF0C2", Mat(puff=8, line_w=1.3, tex=0.6), shadow=False)
    else:
        x, y, q = 200, 52, 26
        h = R.mask(circle(x, y, q * 1.5)).padded(int(40 * R.S)); h.a = cv2.GaussianBlur(h.a, (0, 0), 13 * R.S) * 0.75
        R.paint(h, "#FFF1B0", Mat(flat=True))
        for k in range(12):
            a = math.radians(k * 30 + 8)
            R.paint(R.mask(ribbon(np.array([(x + (q + 7) * math.cos(a), y + (q + 7) * math.sin(a)), (x + (q + 11) * math.cos(a), y + (q + 11) * math.sin(a)), (x + (q + 15) * math.cos(a), y + (q + 15) * math.sin(a))]), np.array([2.8, 2.4, 0.8]))), "#FFC145", Mat(flat=True))
        part(R, R.mask(circle(x, y, q)), "#FFD24D", Mat(puff=12, line_w=1.4, tex=0.5), shadow=False)
        D.cloud(R, 52, 58, 0.5, 4)
    R.teinte = la_nuit if nuit else None
    part(R, R.mask(catmull([(-20, 128), (70, 108), (160, 130), (280, 106), (280, 210), (-20, 210)], n=10)), "#9AD0A0", Mat(puff=8, line_w=1.2, tex=0.6), shadow=False)
    part(R, R.mask(catmull([(-20, 158), (90, 146), (190, 156), (280, 146), (280, 210), (-20, 210)], n=10)), "#77C062", Mat(puff=8, line_w=1.4, tex=1.0), shadow=False)
    D.round_tree(R, 190, 172, 0.52, seed=71)
    maison(R, 98, 174, 0.86, allumee=nuit)
    R.teinte = None

# ---------------------------------------------------------------------------- la Terre vue de très haut
CADRE_POLE = (340, 340)
def terre_du_pole(R):
    """La Terre vue d'au-dessus du pôle Nord : la glace au milieu, la France en haut du dessin. Sans ombre : l'appli
    pose la nuit sur la moitié qui tourne le dos au Soleil. Vue d'ici, la Terre tourne dans le sens inverse des
    aiguilles d'une montre."""
    c, r = 170, 146
    h = R.mask(circle(c, c, r + 16)).padded(4); yy, xx = np.mgrid[h.box[1]:h.box[3], h.box[0]:h.box[2]].astype(np.float32) / R.S
    h.a = (np.clip(1 - (np.hypot(xx - c, yy - c) - r) / 15, 0, 1) ** 1.6 * 0.6).astype(np.float32)
    R.paint(h, "#A9DDF6", Mat(flat=True))
    f = sphere(c, c, r, carte("terre", nuages=False), vers=90, lon0=182)
    n = value_noise(R.h, R.w, 26 * R.S, 43, octaves=4)
    def vue(x, y, base):
        q = np.clip(np.hypot(x - c, y - c) / r, 0, 1)[..., None]
        ix, iy = np.clip((x * R.S).astype(int), 0, R.w - 1), np.clip((y * R.S).astype(int), 0, R.h - 1)
        col = mix(f(x, y, base), L("#FFFFFF"), np.clip((n[iy, ix] - 0.62) * 6, 0, 1)[..., None] * 0.55)
        return mix(col, L("#1F5B9E"), np.clip((q - 0.86) / 0.14, 0, 1) * 0.42)
    m = R.mask(circle(c, c, r, n=140))
    R.paint(m, "#2F7FD0", Mat(flat=True), albedo=vue)
    flat(R, m_sub(m, R.mask(circle(c, c, r - 1.6, n=140))), "#1C4E88")

# ---------------------------------------------------------------------------- l'espace
CADRE_FOND = (1100, 1100)
def fond(R):
    """Le ciel profond : bleu nuit, deux voiles de couleur, beaucoup d'étoiles. L'appli le recadre selon l'écran."""
    R.vgradient([(0, "#141B45"), (0.5, "#1C2657"), (1, "#141B45")])
    yy, xx = np.mgrid[0:R.h, 0:R.w].astype(np.float32) / R.S
    for (cx, cy, rx, ry, a, col, f, g) in ((760, 380, 430, 170, -24, "#6A58C8", 0.20, 3), (330, 760, 400, 160, -30, "#2F7FA8", 0.18, 4), (560, 560, 640, 120, -28, "#8C7BE0", 0.12, 5)):
        t = math.radians(a)
        u, v = (xx - cx) * math.cos(t) + (yy - cy) * math.sin(t), -(xx - cx) * math.sin(t) + (yy - cy) * math.cos(t)
        n = value_noise(R.h, R.w, 120 * R.S, 200 + g, octaves=5)
        R.img = R.img + (np.exp(-((u / rx) ** 2 + (v / ry) ** 2)) * f * np.clip(n * 1.9 - 0.45, 0, 1.4))[..., None] * L(col)
    r = np.random.default_rng(12)
    for _ in range(520):
        x, y, q = r.random() * 1100, r.random() * 1100, 0.6 + r.random() ** 3 * 1.7
        R.paint(R.mask(circle(x, y, q)), ("#FFF8E4", "#DCE6FF", "#FFE9C4")[int(r.random() * 3)], Mat(flat=True))
    for _ in range(18):
        x, y, q = r.random() * 1100, r.random() * 1100, 4 + r.random() * 4
        flat(R, R.mask(etoile4(x, y, q, 0.16)), "#FFFDF0")

# ---------------------------------------------------------------------------- le voyage vers la Lune
NUIT_BLEU = "#4457B8"
CADRE_FUSEE = (150, 250)
def fusee(R):
    IC.fusee(R, 75, 236)

CADRE_PAS = (230, 270)
def pas_de_tir(R):
    IC.pas_de_tir(R, 118, 254)

def flamme(R, x, y, s=1.0):
    for (l, h, c) in ((17, 62, "#FF8A3C"), (11, 44, "#FFC145"), (5.5, 26, "#FFF3C4")):
        m = R.mask(catmull([(x - l * s, y, "c"), (x - l * 0.9 * s, y + h * 0.45 * s), (x, y + h * s, "c"), (x + l * 0.9 * s, y + h * 0.45 * s), (x + l * s, y, "c")], n=8))
        R.paint(m, c, Mat(flat=True))

def fumee(R, boules, c="#FFFFFF"):
    m = m_fuse(m_union(*[R.mask(circle(x, y, q)) for x, y, q in boules]), 2.0 * R.S)
    part(R, m, c, Mat(puff=12, line=False, tex=0.4), shadow=False)

def astronaute(R, x, y, s=1.0, salut=True):
    """Un astronaute en combinaison : blanche, un sac à air dans le dos, une visière dorée. (x, y) = entre les pieds."""
    R.push(Affine.T(x, y) @ Affine.S(s))
    M = lambda pts, n=8: R.mask(catmull(pts, n=n))
    blanc, gris, bleu = "#F5F6FA", "#D3D8E6", NUIT_BLEU
    part(R, R.mask(rrect(-34, -132, 68, 62, 12)), "#B9C1D6", Mat(puff=9, line_w=1.6, tex=0.5))  # le sac à air
    for c in (-1, 1):  # les jambes et les bottes
        part(R, M([(c * 5, -52), (c * 26, -52), (c * 27, -20), (c * 25, -8), (c * 7, -8), (c * 5, -20)]), blanc, Mat(puff=9, line_w=1.6, tex=0.6), decal=[(R.mask(rrect(c * 16 - 14, -30, 28, 4, 1)), gris, 0.4)])
        part(R, M([(c * 5, -13), (c * 26, -13), (c * 33, -2), (c * 30, 2, "c"), (c * 4, 2, "c")]), bleu, Mat(puff=6, line_w=1.5, tex=0.6))
    # le bras gauche le long du corps, puis le corps
    part(R, R.mask(ribbon(stroke_pts([(-26, -98), (-42, -78), (-40, -54)], n=10), np.linspace(11, 9.5, 21))), blanc, Mat(puff=9, line_w=1.6, tex=0.6))
    part(R, R.mask(circle(-39, -47, 9.5)), bleu, Mat(puff=6, line_w=1.5, tex=0.6))
    part(R, M([(-24, -112), (24, -112), (32, -84), (28, -46), (0, -42), (-28, -46), (-32, -84)]), blanc, Mat(puff=16, line_w=1.7, tex=0.6), decal=[(R.mask(rrect(-34, -58, 68, 6, 1)), "#FFC145", 0.4)])
    part(R, R.mask(rrect(-14, -90, 28, 18, 4)), gris, Mat(puff=3, line_w=1.2, tex=0.4), shadow=False)
    for (bx, bc) in ((-7, "#4FB3A5"), (0, "#FFC145"), (7, "#8C6BE0")):
        part(R, R.mask(circle(bx, -81, 2.6)), bc, Mat(puff=2, line_w=0.8, spec=0.3), shadow=False)
    if salut:
        part(R, R.mask(ribbon(stroke_pts([(26, -98), (46, -112), (52, -136)], n=10), np.linspace(11, 9.5, 21))), blanc, Mat(puff=9, line_w=1.6, tex=0.6))
        part(R, R.mask(circle(53, -145, 10)), bleu, Mat(puff=6, line_w=1.5, tex=0.6))
    else:
        part(R, R.mask(ribbon(stroke_pts([(26, -98), (42, -78), (40, -54)], n=10), np.linspace(11, 9.5, 21))), blanc, Mat(puff=9, line_w=1.6, tex=0.6))
        part(R, R.mask(circle(39, -47, 9.5)), bleu, Mat(puff=6, line_w=1.5, tex=0.6))
    # le casque et sa visière dorée
    part(R, R.mask(circle(0, -142, 34)), blanc, Mat(puff=20, line_w=1.8, spec=0.2, tex=0.4))
    vis = R.mask(ellipse(0, -140, 25, 21))
    part(R, vis, "#F2B33D", Mat(puff=12, line_w=1.5, spec=0.9, shin=40, tex=0.2), shadow=False, decal=[(m_clip(R.mask(ellipse(-4, -122, 24, 12)), vis), "#C98A1C", 3.0), (R.mask(ellipse(-9, -149, 7, 3.6, -28)), "#FFF6DC", 0.8)])
    R.pop()

CADRE_ASTRONAUTE = (160, 210)

def vaisseau(R, x, y, s=1.0, rot=0):
    """Le vaisseau des astronautes : une capsule en cône devant, un module rond derrière, son moteur."""
    R.push(Affine.T(x, y) @ Affine.R(rot) @ Affine.S(s))
    M = lambda pts, n=6: R.mask(catmull(pts, n=n))
    part(R, M([(-9, 36, "c"), (9, 36, "c"), (16, 54, "c"), (-16, 54, "c")]), "#6B7390", Mat(puff=6, line_w=1.4, spec=0.25))
    part(R, R.mask(rrect(-24, -14, 48, 52, 5)), "#E6E9F3", Mat(puff=14, line_w=1.6, spec=0.2, tex=0.5), decal=[(R.mask(rrect(-30, 22, 60, 7, 0)), "#FFC145", 0.4), (R.mask(rrect(-30, -10, 60, 4, 0)), NUIT_BLEU, 0.4)])
    part(R, M([(-26, -14, "c"), (-9, -50), (0, -56), (9, -50), (26, -14, "c")]), "#FFF7E6", Mat(puff=12, line_w=1.6, spec=0.2, tex=0.5))
    part(R, R.mask(circle(0, -28, 7)), "#FFC145", Mat(puff=3, line_w=1.2, spec=0.3), shadow=False)
    part(R, R.mask(circle(0, -28, 4.6)), "#8FD9E8", Mat(puff=3, line_w=0.9, spec=0.8, shin=40), shadow=False)
    R.pop()

CADRE_VOYAGE = (300, 220)
def ciel_de_nuit(R, haut="#141B45", bas="#1C2657", n=46, graine=3):
    R.vgradient([(0, haut), (1, bas)])
    r = np.random.default_rng(graine)
    for _ in range(n):
        R.paint(R.mask(circle(r.random() * 300, r.random() * 220, 0.7 + r.random() ** 2 * 1.2)), "#FFF8E4", Mat(flat=True))

def voyage_1(R):
    """La fusée décolle, au crépuscule."""
    R.vgradient([(0, "#46549C"), (0.45, "#9385C2"), (0.72, "#E9A9A8"), (0.86, "#FFD79A"), (1, "#FFD79A")])
    r = np.random.default_rng(2)
    for _ in range(16):
        R.paint(R.mask(circle(r.random() * 300, r.random() * 80, 0.8 + r.random())), "#FFF6DF", Mat(flat=True))
    R.teinte = lambda a: mix(a * 0.72, L("#4B4A96"), 0.22)
    part(R, R.mask(catmull([(-20, 186), (80, 172), (180, 184), (320, 170), (320, 240), (-20, 240)], n=10)), "#77C062", Mat(puff=8, line_w=1.4, tex=1.0), shadow=False)
    for px in (88, 104):
        part(R, R.mask(rrect(px - 2.5, 76, 5, 118, 2)), "#A9703F", Mat(puff=2.4, line_w=1.0, tex=1.0))
    for k in range(6):
        part(R, R.mask(rrect(88, 84 + k * 18, 16, 3.6, 1.5)), "#C98B55", Mat(puff=1.6, line_w=0.8, tex=1.0), shadow=False)
    R.teinte = None
    flamme(R, 156, 138, 0.95)
    fumee(R, [(96, 202, 20), (124, 196, 22), (156, 190, 20), (188, 196, 23), (218, 203, 20), (150, 210, 26), (70, 212, 16), (242, 212, 15)], "#FFF6EA")
    R.push(Affine.T(156, 142) @ Affine.S(0.60)); IC.fusee(R, 0, 0); R.pop()

def voyage_2(R):
    """Le vaisseau file entre la Terre et la Lune."""
    ciel_de_nuit(R, graine=4)
    boule(R, "terre", 52, 196, 74, axe=24, vers=24, lon0=8)
    lune(R, 252, 46, 27)
    traine = R.mask(ribbon(stroke_pts([(124, 138), (150, 116), (166, 103)], n=10), np.linspace(0.5, 9, 21))).padded(int(8 * R.S)); traine.a = cv2.GaussianBlur(traine.a, (0, 0), 2.4 * R.S) * 0.8
    R.paint(traine, "#FFD27A", Mat(flat=True))
    vaisseau(R, 186, 88, 0.82, rot=50)

def voyage_3(R):
    """Un astronaute marche sur la Lune ; la Terre est dans le ciel, l'atterrisseur au fond."""
    ciel_de_nuit(R, "#0E1436", "#18204C", graine=6)
    boule(R, "terre", 62, 48, 25, axe=20, vers=20, lon0=-60)
    loin = R.mask(catmull([(-20, 142), (60, 128), (150, 138), (240, 122), (320, 134), (320, 240), (-20, 240)], n=10))
    part(R, loin, "#B9B4A8", Mat(puff=10, line_w=1.3, tex=0.8), shadow=False)
    # l'atterrisseur : des pattes, une cabine
    for (a, b) in (((226, 116), (208, 142)), ((250, 116), (268, 142)), ((238, 118), (240, 146))):
        part(R, R.mask(ribbon(stroke_pts([a, b], n=4), np.full(5, 2.4))), "#C98A1C", Mat(puff=2, line_w=1.0))
        part(R, R.mask(ellipse(b[0], b[1] + 1, 6, 2.6)), "#C98A1C", Mat(puff=2, line_w=1.0), shadow=False)
    part(R, R.mask(rrect(218, 104, 40, 17, 3)), "#F2B33D", Mat(puff=5, line_w=1.3, spec=0.35, tex=0.8))
    part(R, R.mask(catmull([(222, 104, "c"), (224, 82), (238, 76), (252, 82), (254, 104, "c")], n=6)), "#E6E9F3", Mat(puff=8, line_w=1.4, spec=0.2), shadow=False)
    part(R, R.mask(circle(234, 91, 4.6)), "#8FD9E8", Mat(puff=2.4, line_w=1.0, spec=0.7), shadow=False)
    pres = R.mask(catmull([(-20, 172), (90, 160), (200, 172), (320, 158), (320, 240), (-20, 240)], n=10))
    part(R, pres, "#D6D1C4", Mat(puff=10, line_w=1.5, tex=1.0), shadow=False)
    for (x, y, q) in ((44, 196, 15), (226, 200, 18), (276, 178, 9), (178, 212, 8)):
        m = R.mask(ellipse(x, y, q, q * 0.42))
        glacis(R, m, "#8F897C", 0.6, flou=0.5); glacis(R, m_sub(m, R.mask(ellipse(x - q * 0.12, y - q * 0.16, q, q * 0.42))), "#FFFDF4", 0.8, flou=0.4)
    for k in range(5):  # ses pas dans la poussière
        glacis(R, R.mask(ellipse(16 + k * 21, 186 - (k % 2) * 7 + k * 1.4, 5, 2.4)), "#8F897C", 0.75, flou=0.3)
    D.ground_shadow(R, 136, 194, 30, 6, 0.34, dx=8, blur=3)
    astronaute(R, 130, 192, 0.70)

def voyage_4(R):
    """La capsule revient : trois parachutes, la mer dessous."""
    R.vgradient([(0, "#7CC8EE"), (0.62, "#CDEEF6"), (1, "#CDEEF6")])
    D.cloud(R, 44, 60, 0.42, 4); D.cloud(R, 226, 92, 0.34, 6)
    mer = R.mask(np.array([(-10, 160), (310, 160), (310, 230), (-10, 230)], float))
    part(R, mer, "#3FA9C4", Mat(puff=4, profile="pillow", line_w=1.2, tex=0.6), shadow=False)
    for (x, y, l) in ((20, 178, 34), (92, 190, 40), (214, 180, 40), (256, 200, 34), (150, 208, 30), (40, 206, 26)):
        flat(R, R.line_mask([(x, y), (x + l * 0.25, y - 4), (x + l * 0.5, y), (x + l * 0.75, y - 4), (x + l, y)], 2.0), "#DDF4F4")
    cx, cy = 150, 130
    for (px, py) in ((100, 60), (200, 60), (150, 44)):
        for d in (-26, -9, 9, 26):
            flat(R, R.line_mask([(px + d, py), (cx, cy - 26)], 1.1, smooth_it=False), "#7C6A5A")
    for (px, py, q) in ((100, 60, 30), (200, 60, 30), (150, 46, 33)):
        voile = R.mask(catmull([(px - q, py, "c"), (px - q * 0.8, py - q * 0.72), (px, py - q * 1.02), (px + q * 0.8, py - q * 0.72), (px + q, py, "c"), (px + q * 0.5, py - 5), (px, py), (px - q * 0.5, py - 5)], n=8))
        part(R, voile, "#FF9A4D", Mat(puff=8, line_w=1.4, tex=0.6), decal=[(m_union(*[m_clip(R.mask(catmull([(px + a * q - q * 0.17, py + 4), (px + a * q * 0.5 - 3, py - q), (px + a * q * 0.5 + 3, py - q), (px + a * q + q * 0.17, py + 4)], n=5)), voile) for a in (-0.62, 0, 0.62)]), "#FFFDF6", 0.4)])
    caps = R.mask(catmull([(cx - 26, cy + 14, "c"), (cx - 10, cy - 22), (cx, cy - 27), (cx + 10, cy - 22), (cx + 26, cy + 14, "c"), (cx, cy + 20)], n=6))
    part(R, caps, "#FFF7E6", Mat(puff=11, line_w=1.6, spec=0.2, tex=0.5), decal=[(m_clip(R.mask(rrect(cx - 40, cy + 7, 80, 20, 0)), caps), "#8A7466", 0.6)])
    part(R, R.mask(circle(cx, cy - 6, 6)), "#8FD9E8", Mat(puff=3, line_w=1.2, spec=0.8, shin=40), shadow=False)

CADRE_ROBOT = (220, 170)
def robot(R):
    """Le robot à six roues qui roule sur Mars : un mât et ses deux yeux, un bras, des roues crantées."""
    x, y = 108, 150
    D.ground_shadow(R, x + 4, y + 6, 88, 8, 0.24, dx=5, blur=4)
    for (a, b) in (((x - 40, y - 52), (x - 58, y - 20)), ((x - 40, y - 52), (x - 4, y - 24)), ((x + 30, y - 50), (x + 56, y - 20))):
        part(R, R.mask(ribbon(stroke_pts([a, b], n=4), np.full(5, 4.0))), "#8A93AD", Mat(puff=3, line_w=1.2, spec=0.2))
    for wx in (x - 60, x - 3, x + 58):
        part(R, R.mask(circle(wx, y - 14, 19)), "#3E4660", Mat(puff=6, line_w=1.6, tex=0.6), decal=[(m_union(*[R.mask(ellipse(wx + 16 * math.cos(math.radians(k * 30)), y - 14 + 16 * math.sin(math.radians(k * 30)), 2.6, 2.6)) for k in range(12)]), "#6E7896", 0.4)])
        part(R, R.mask(circle(wx, y - 14, 9)), "#C3CADC", Mat(puff=4, line_w=1.2, spec=0.3), shadow=False)
        part(R, R.mask(circle(wx, y - 14, 3)), "#FFC145", Mat(puff=2, line_w=0.9), shadow=False)
    part(R, R.mask(rrect(x - 56, y - 76, 104, 30, 8)), "#F1EEE6", Mat(puff=8, line_w=1.7, tex=0.6), decal=[(R.mask(rrect(x - 60, y - 58, 112, 6, 0)), "#FFC145", 0.4)])
    part(R, R.mask(rrect(x - 62, y - 86, 60, 13, 4)), NUIT_BLEU, Mat(puff=4, profile="pillow", line_w=1.4, spec=0.25), decal=[(m_union(*[R.mask(rrect(x - 62 + k * 15, y - 86, 1.6, 13, 0)) for k in (1, 2, 3)]), "#8FA3EE", 0.3)])
    # le bras, plié devant
    part(R, R.mask(ribbon(stroke_pts([(x + 44, y - 62), (x + 78, y - 72), (x + 92, y - 40)], n=8), np.full(17, 4.6))), "#C3CADC", Mat(puff=4, line_w=1.3, spec=0.2))
    part(R, R.mask(rrect(x + 84, y - 44, 16, 14, 4)), "#8A93AD", Mat(puff=4, line_w=1.3, spec=0.2))
    # le mât et la tête : deux objectifs, comme deux yeux
    part(R, R.mask(rrect(x + 16, y - 118, 8, 44, 3)), "#C3CADC", Mat(puff=3, line_w=1.3, spec=0.2))
    part(R, R.mask(rrect(x - 2, y - 140, 46, 25, 8)), "#F1EEE6", Mat(puff=7, line_w=1.6, tex=0.5))
    for (ex, q) in ((x + 12, 8.5), (x + 32, 7)):
        part(R, R.mask(circle(ex, y - 128, q)), "#2A3250", Mat(puff=4, line_w=1.3, spec=0.8, shin=40, tex=0.2), shadow=False, decal=[(R.mask(circle(ex - 2.4, y - 131, 2.2)), "#FFFFFF", 0.4)])


ELEMENTS = {
    "espace/mercure": dict(cadre=CADRE, dessin=mercure, S=3),
    "espace/venus": dict(cadre=CADRE, dessin=venus, S=3),
    "espace/terre": dict(cadre=CADRE, dessin=terre, S=3),
    "espace/mars": dict(cadre=CADRE, dessin=mars, S=3),
    "espace/jupiter": dict(cadre=CADRE, dessin=jupiter, S=3),
    "espace/saturne": dict(cadre=CADRE_SATURNE, dessin=saturne, S=3),
    "espace/uranus": dict(cadre=CADRE_URANUS, dessin=uranus, S=3),
    "espace/neptune": dict(cadre=CADRE, dessin=neptune, S=3),
    "espace/pluton": dict(cadre=CADRE, dessin=pluton, S=3),
    "espace/lune": dict(cadre=CADRE, dessin=lune, S=3),
    "espace/soleil": dict(cadre=CADRE_SOLEIL, dessin=soleil, S=3),
    "espace/fond": dict(cadre=CADRE_FOND, dessin=fond, S=1.5, opaque=True, qualite=80),
    # le ciel au-dessus de la maison
    "espace/ciel-jour": dict(cadre=CADRE_CIEL, dessin=lambda R: ciel(R, JOUR), S=1, opaque=True, qualite=82),
    "espace/ciel-soir": dict(cadre=CADRE_CIEL, dessin=lambda R: ciel(R, SOIR), S=1, opaque=True, qualite=82),
    "espace/ciel-nuit": dict(cadre=CADRE_CIEL, dessin=lambda R: ciel(R, NUIT, etoiles=9), S=1.5, opaque=True, qualite=82),
    "espace/sol-jour": dict(cadre=CADRE_SOL, dessin=sol),
    "espace/sol-nuit": dict(cadre=CADRE_SOL, dessin=lambda R: sol(R, nuit=True)),
    "espace/etoile": dict(cadre=(100, 100), dessin=etoile),
    "espace/lune-pleine": dict(cadre=CADRE_LUNE_CIEL, dessin=lune_pleine),
    "espace/lune-jour": dict(cadre=CADRE, dessin=lune_du_jour),
    "espace/nuage": dict(cadre=CADRE_NUAGE, dessin=nuage("#FFFFFF")),
    "espace/nuage-nuit": dict(cadre=CADRE_NUAGE, dessin=nuage("#8E9ACB")),
    "espace/carte-jour": dict(cadre=CADRE_CARTE, dessin=lambda R: carte_moment(R, False), opaque=True, qualite=86),
    "espace/carte-nuit": dict(cadre=CADRE_CARTE, dessin=lambda R: carte_moment(R, True), opaque=True, qualite=86),
    # la Terre vue de très haut, et la maison posée dessus
    "espace/terre-pole": dict(cadre=CADRE_POLE, dessin=terre_du_pole, S=3),
    "espace/maison": dict(cadre=CADRE_MAISON, dessin=maison_seule),
    "espace/maison-nuit": dict(cadre=CADRE_MAISON, dessin=lambda R: maison_seule(R, nuit=True)),
    # le voyage
    "espace/fusee": dict(cadre=CADRE_FUSEE, dessin=fusee),
    "espace/pas-de-tir": dict(cadre=CADRE_PAS, dessin=pas_de_tir),
    "espace/astronaute": dict(cadre=CADRE_ASTRONAUTE, dessin=lambda R: (D.ground_shadow(R, 82, 198, 34, 6, 0.24, dx=4, blur=4), astronaute(R, 74, 196))),
    "espace/robot": dict(cadre=CADRE_ROBOT, dessin=robot),
    "espace/voyage-1": dict(cadre=CADRE_VOYAGE, dessin=voyage_1, opaque=True, qualite=86),
    "espace/voyage-2": dict(cadre=CADRE_VOYAGE, dessin=voyage_2, opaque=True, qualite=86),
    "espace/voyage-3": dict(cadre=CADRE_VOYAGE, dessin=voyage_3, opaque=True, qualite=86),
    "espace/voyage-4": dict(cadre=CADRE_VOYAGE, dessin=voyage_4, opaque=True, qualite=86),
}
