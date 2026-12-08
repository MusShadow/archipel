"""Figurines du théâtre de Pico (retours de l'essai, lot C) : chaque personnage en entier, et l'émotion dans tout le
corps, pas seulement sur le visage. Les bras (ou les tentacules, les ailes, les nageoires) prennent la pose de
l'émotion, les traits du visage sont plus marqués, et chaque émotion a ses signes, ceux des albums :
- joie : les bras en l'air, un petit saut, des étoiles ;
- tristesse : les bras qui tombent, de grosses larmes, un petit nuage de pluie au-dessus de la tête ;
- colère : les poings sur les hanches, la fumée qui sort de la tête, le visage tout rouge ;
- peur : les mains contre les joues, ça tremble, des gouttes de sueur ;
- surprise : les bras grands ouverts, un saut, un point d'exclamation et des traits qui jaillissent ;
- déception : les bras ballants, le regard en bas, un soupir et un petit nuage gris.
Un même personnage a la même taille et la même place dans toutes ses émotions : les cartes se comparent d'un coup d'œil."""
import math
import numpy as np
from moteur import *
import personnages as P
import hotes as H
import decors as D
from personnages import part, flat, INK

CADRE = (220, 270)
SOL = 256  # le sol, dans le cadre
EMOTIONS = ["joie", "triste", "colere", "peur", "surprise", "decu"]
EXPR = {"joie": "rieur", "triste": "triste", "colere": "colere", "peur": "peur", "surprise": "surpris", "decu": "decu", "neutre": "neutre"}
# les traits qui portent l'émotion, grossis pour se lire sur un personnage entier (voir personnages.ACCENT)
ACCENT = {"oeil": 1.16, "bouche": 1.32, "sourcil": 1.6}
SAUT = {"joie": 12, "surprise": 8}  # petit saut (px du cadre) de ceux qui sont debout : l'ombre reste au sol, plus petite

# Chaque personnage : son dessin, où le poser (x, y, échelle : le point d'ancrage de son repère local), et ses repères
# locaux pour les signes : milieu et rayon de la tête, yeux, bouche, largeur au sol (0 : il flotte).
PERSOS = {
    "pico": dict(dessin=lambda R, x, y, s, e, emo: H.pico(R, x, y, s, expr=e, pose=emo), ancre=(110, 160), pos=(110, 184), s=0.8,
                 tete=(110, 124), r=80, sommet=32, yeux=[(90, 118), (130, 118)], bouche=(110, 152), pieds=(245, 56)),
    "basile": dict(dessin=lambda R, x, y, s, e, emo: P.basile(R, x, y, s, wave=False, expr=e, pose=emo), ancre=(110, 160), pos=(94, 172), s=0.78,
                   tete=(110, 90), r=56, sommet=40, yeux=[(90, 84), (130, 84)], bouche=(110, 128), pieds=(263, 64)),
    "rico": dict(dessin=lambda R, x, y, s, e, emo: H.rico(R, x, y, s, expr=e, pose=emo), ancre=(110, 170), pos=(94, 175), s=0.76,
                 tete=(110, 92), r=62, sommet=30, yeux=[(90, 92), (130, 92)], bouche=(110, 126), pieds=(272, 62)),
    "octave": dict(dessin=lambda R, x, y, s, e, emo: H.octave(R, x, y, s, expr=e, pose=emo), ancre=(120, 110), pos=(110, 141), s=0.76,
                   tete=(120, 84), r=72, sommet=10, yeux=[(96, 99), (144, 99)], bouche=(120, 134), pieds=(256, 70)),
    "kiki": dict(dessin=lambda R, x, y, s, e, emo: H.kiki(R, x, y, s, expr=e, salut=emo in ("joie", "surprise", "peur"), queue=emo), ancre=(136, 140), pos=(94, 190), s=0.76,
                 tete=(222, 100), r=46, sommet=29, yeux=[(223, 97)], bouche=(250, 132), pieds=(214, 0), profil=True),
    "mona": dict(dessin=lambda R, x, y, s, e, emo: H.mona(R, x, y, s, expr=e, salut=emo in ("joie", "surprise", "peur"),
                                                         jet={"surprise": "haut", "triste": "petit", "decu": "petit", "colere": "aucun", "peur": "aucun"}.get(emo, "normal"),
                                                         queue={"joie": 22, "surprise": 14, "colere": 8, "peur": -6, "triste": -24, "decu": -18}.get(emo, 0)),
                 ancre=(150, 112), pos=(104, 170), s=0.7, tete=(226, 100), r=54, sommet=42, yeux=[(218, 96)], bouche=(254, 136), pieds=(0, 0), profil=True),
    "plume": dict(dessin=lambda R, x, y, s, e, emo: P.plume(R, x, y, s, pose=emo or "vol", expr=e), ancre=(160, 150), pos=(104, 168), s=0.7,
                  tete=(204, 108), r=40, sommet=70, yeux=[(213, 103)], bouche=(232, 116), pieds=(0, 0), profil=True),
}


# Le visage de chacun (milieu et rayons, repère local) : la colère le fait rougir.
VISAGES = {"pico": (110, 132, 50, 44), "basile": (110, 96, 46, 40), "rico": (110, 104, 52, 34), "octave": (120, 98, 60, 48),
           "kiki": (230, 104, 34, 30), "mona": (232, 112, 36, 30), "plume": (210, 112, 28, 26)}


# ---------------------------------------------------------------------------- les signes des émotions
def etoile(R, x, y, r, c="#FFC145"):
    """Étincelle à quatre branches (la joie)."""
    pts = []
    for k in range(8):
        a = k * math.pi / 4 - math.pi / 2
        rr = r if k % 2 == 0 else r * 0.38
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    part(R, R.mask(np.array(pts, float)), c, Mat(puff=2, spec=0.3, line_w=1.0), shadow=False)

def goutte_eau(R, x, y, r, c="#7DC4EC"):
    """Goutte, pointe en haut (larme, pluie, sueur)."""
    m = R.mask(catmull([(x, y - 1.8 * r, "c"), (x + r, y - 0.1 * r), (x + 0.7 * r, y + 0.75 * r), (x, y + r), (x - 0.7 * r, y + 0.75 * r), (x - r, y - 0.1 * r)], n=8))
    part(R, m, c, Mat(puff=3, spec=0.6, shin=40, line_w=1.0), shadow=False, decal=[(R.mask(ellipse(x - 0.32 * r, y - 0.1 * r, 0.22 * r, 0.4 * r)), "#FFFFFF", 0.4)])

def nuage(R, x, y, w, c="#C3CAD6"):
    """Petit nuage : trois bosses sur une base plate."""
    boules = [(x - w * 0.28, y + w * 0.06, w * 0.24), (x, y - w * 0.08, w * 0.32), (x + w * 0.3, y + w * 0.05, w * 0.22)]
    m = m_union(*[R.mask(circle(bx, by, br)) for bx, by, br in boules], R.mask(rrect(x - w * 0.5, y, w, w * 0.3, w * 0.15)))
    part(R, m, c, Mat(puff=6, line_w=1.3, tex=0.4), shadow=False, decal=[(R.mask(ellipse(x - w * 0.08, y - w * 0.2, w * 0.2, w * 0.1)), "#FFFFFF", 2.0)])
    return m

def pluie(R, x, y, w):
    """La tristesse : un nuage gris, et la pluie qui tombe."""
    nuage(R, x, y, w, "#AEB8C8")
    for k, dx in enumerate((-0.28, 0.02, 0.3)):
        goutte_eau(R, x + dx * w, y + w * 0.5 + (k % 2) * w * 0.14, w * 0.075)

def larmes(R, yeux, r):
    """Deux grosses larmes qui coulent sous les yeux."""
    for ex, ey in yeux:
        goutte_eau(R, ex + r * 0.15, ey + r * 1.25, r * 0.42)
        goutte_eau(R, ex + r * 0.3, ey + r * 2.25, r * 0.3)

def fumee(R, x, y, sens, k=1.0):
    """Nuage de fumée qui sort de la tête (la colère) : trois boules qui montent vers l'extérieur."""
    boules = [(x + sens * i * 9 * k, y - i * 8 * k, r * k) for i, r in enumerate((9, 7, 5))]
    m = m_union(*[R.mask(circle(bx, by, r)) for bx, by, r in boules])
    part(R, m, "#E6E2DC", Mat(puff=5, line_w=1.3, tex=0.3), shadow=False, decal=[(m_union(*[R.mask(circle(bx - r * 0.3, by - r * 0.3, r * 0.45)) for bx, by, r in boules]), "#FFFFFF", 1.5)])

def rougeur(R, x, y, rx, ry):
    """La colère qui monte au visage : le visage rosit (une teinte posée par-dessus, fondue sur les bords)."""
    R.cast(R.mask(ellipse(x, y, rx, ry)), 0, 0, 5.0, 0.42, tint="#FF9A86")

def tremble(R, x, y, h, sens):
    """Ça tremble : trois traits ondulés à côté du corps, de plus en plus courts."""
    for i in range(3):
        xx, hh = x + sens * i * 7, h * (1 - 0.25 * i)
        pts = [(xx + (2.2 if j % 2 else -2.2), y - hh / 2 + j * hh / 6) for j in range(7)]
        flat(R, R.line_mask(pts, 2.0, smooth_it=True), "#5B6475")

def jaillit(R, x, y, sens):
    """Trois traits qui jaillissent (la surprise)."""
    for a in (-70, -35, 0):
        t = math.radians(a)
        dx, dy = sens * math.cos(t), math.sin(t)
        flat(R, R.line_mask([(x + dx * 4, y + dy * 4), (x + dx * 16, y + dy * 16)], 3.2, smooth_it=False), INK)

def exclamation(R, x, y, h):
    """Un grand point d'exclamation jaune (la surprise)."""
    part(R, R.mask(catmull([(x - h * 0.14, y - h * 0.5), (x + h * 0.14, y - h * 0.5), (x + h * 0.07, y + h * 0.18), (x - h * 0.07, y + h * 0.18)], n=6)),
         "#FFC145", Mat(puff=3, line_w=1.4), shadow=False)
    part(R, R.mask(circle(x, y + h * 0.4, h * 0.11)), "#FFC145", Mat(puff=2, line_w=1.4), shadow=False)

def soupir(R, x, y, sens):
    """Le soupir de la déception : un petit nuage qui s'échappe, et sa spirale."""
    m = m_union(R.mask(circle(x, y, 6.5)), R.mask(circle(x + sens * 8, y + 3, 5)), R.mask(circle(x + sens * 3, y + 6, 4.6)))
    part(R, m, "#E3E7EE", Mat(puff=3, line_w=1.1, tex=0.3), shadow=False)
    flat(R, R.line_mask([(x + sens * 10, y + 12), (x + sens * 15, y + 14), (x + sens * 16, y + 19), (x + sens * 12, y + 20)], 1.8), "#8A93A6")

def gribouillis(R, x, y, w):
    """Le petit nuage gris de la déception : une boucle qui tourne en rond."""
    nuage(R, x, y, w, "#D3D8E1")
    pts = [(x - w * 0.3 + i * w * 0.06 + 0.12 * w * math.cos(i * 1.6), y + 0.06 * w + 0.1 * w * math.sin(i * 1.6)) for i in range(11)]
    flat(R, R.line_mask(pts, 2.0), "#6B7489")


# ---------------------------------------------------------------------------- une figurine
def figurine(R, nom, emo, avec_signes=True, avec_saut=True, larmes_seules=False):
    """Dessine la figurine ; renvoie la place des signes (x, y, rayon). Sans signes ni saut : pour mesurer ce que disent
    le corps et le visage seuls. larmes_seules (lot D, le niveau sans signes) : sans les signes des albums (nuage, fumée,
    étoiles, gouttes, traits), mais les larmes restent : elles font partie du visage."""
    p = PERSOS[nom]
    (ax, ay), (x, y), s = p["ancre"], p["pos"], p["s"]
    neutre = emo == "neutre"  # (lot F) les bras au repos : pas de pose d'émotion
    saut = SAUT.get(emo, 0) if avec_saut and p["pieds"][1] and not p.get("profil") else 0
    f = lambda px, py: (x + s * (px - ax), y - saut + s * (py - ay))  # repère local → cadre
    # l'ombre au sol (ceux qui flottent ont une ombre légère, plus bas)
    piedy, piedw = p["pieds"]
    if piedw:
        gx, gy = f(ax, piedy)
        D.ground_shadow(R, gx, SOL - 2, piedw * s * (0.8 if saut else 1.0), 9 * s, 0.24, dx=4, blur=5)
    else:
        D.ground_shadow(R, x + 8, SOL - 4, 60 * s, 8 * s, 0.14, dx=4, blur=6)
    P.ACCENT.update(ACCENT)
    try:
        p["dessin"](R, x, y - saut, s, EXPR[emo], None if neutre else emo)
    finally:
        P.ACCENT.update({"oeil": 1.0, "bouche": 1.0, "sourcil": 1.0})
    tx, ty = f(*p["tete"])
    r = p["r"] * s
    yeux = [f(*e) for e in p["yeux"]]
    bx, by = f(*p["bouche"])
    haut = f(p["tete"][0], p["sommet"])[1]  # le dessus de la tête (oreilles, béret, piquants compris)
    W = CADRE[0]
    if not avec_signes:
        if larmes_seules and emo == "triste":
            larmes(R, yeux, 10 * s * ACCENT["oeil"] * (1.25 if len(yeux) == 1 else 1.0))
        return []
    cl = lambda v, m=16: max(m, min(W - m, v))  # les signes restent dans la carte
    profil = p.get("profil", False)  # de profil (Kiki, Mona, Plume) : le visage est à droite, les signes vont derrière ou dessus
    signes = []  # (x, y, rayon) de chaque signe, pour vérifier qu'aucun ne couvre les yeux ni la bouche
    def note(x, y, rr):
        signes.append((float(x), float(y), float(rr)))
    if emo == "joie":
        places = ((-1.2, -0.6, 9), (-0.45, -1.3, 7), (0.45, -1.3, 10), (-1.3, 0.45, 7)) if profil else ((-1.15, -0.55, 9), (1.2, -0.7, 11), (-0.55, -1.25, 7), (0.85, 0.35, 7))
        for dx, dy, rr in places:
            ex, ey = cl(tx + dx * r, rr + 4), ty + dy * r
            etoile(R, ex, ey, rr); note(ex, ey, rr)
    elif emo == "triste":
        larmes(R, yeux, 10 * s * ACCENT["oeil"] * (1.25 if len(yeux) == 1 else 1.0))
        ny = max(30, haut - 26)
        pluie(R, tx, ny, 56); note(tx, ny + 8, 30)
    elif emo == "colere":
        vx, vy, vrx, vry = VISAGES[nom]
        fx, fy = f(vx, vy)
        rougeur(R, fx, fy, vrx * s, vry * s)
        for fxx, sens in (((tx - r * 0.7, -1), (tx + r * 0.15, 1)) if profil else ((tx - r * 0.75, -1), (tx + r * 0.75, 1))):
            fxx = cl(fxx, 34)
            fumee(R, fxx, haut + 6, sens, 1.1); note(fxx + sens * 9, haut - 2, 14)
    elif emo == "peur":
        gouttes = ((-0.95, -0.55, 7.5), (-0.4, -1.05, 6.5), (0.1, -1.15, 5.5)) if profil else ((-0.95, -0.55, 7.5), (1.0, -0.2, 6.5), (-0.5, -1.05, 5.5))
        for dx, dy, rr in gouttes:
            gx_, gy_ = cl(tx + dx * r), ty + dy * r
            goutte_eau(R, gx_, gy_, rr, "#8FD3F4"); note(gx_, gy_, rr * 1.3)
        cy = (ty + SOL) / 2 if piedw else ty + r * 0.6
        xg = max(12, min(tx - r * 1.2, W / 2 - 80))  # les traits s'écartent de 14 vers l'extérieur
        if profil:
            xg = 26
        tremble(R, xg, cy, 52, -1); note(xg - 7, cy, 30)
        if not profil:
            xd = min(W - 10 - 14 - 3, max(tx + r * 1.2, W / 2 + 80))
            tremble(R, xd, cy, 52, 1); note(xd + 7, cy, 30)
    elif emo == "surprise":
        ey_ = max(26, haut - 22)
        exclamation(R, tx, ey_, 34); note(tx, ey_, 18)
        for jx, jy, sens in (((tx - r * 0.95, ty - r * 0.85, -1), (tx + r * 0.6, ty - r * 1.15, 1)) if profil
                             else ((tx - r * 0.95, ty - r * 0.75, -1), (tx + r * 0.95, ty - r * 0.75, 1))):
            jx = cl(jx, 24)
            jaillit(R, jx, jy, sens); note(jx + sens * 10, jy - 5, 12)
    elif emo == "decu":
        sens = 1 if profil else -1  # de profil, le soupir part devant la bouche
        sx = cl(bx + sens * 14, 30)
        soupir(R, sx, by + 6, sens); note(sx + sens * 8, by + 12, 4)  # le soupir sort de la bouche : il la frôle
        gy_ = max(30, haut - 22)
        gribouillis(R, tx, gy_, 44); note(tx, gy_, 24)
    return signes


ELEMENTS = {f"figurines/{nom}-{emo}": dict(cadre=CADRE, dessin=(lambda R, nom=nom, emo=emo: figurine(R, nom, emo)), qualite=88)
            for nom in PERSOS for emo in EMOTIONS}
# Lot D : le niveau sans signes (le théâtre, plus tard) : les cinq émotions de base, le corps et le visage seuls. Seuls
# les personnages de face, qui ont des bras (ou des tentacules), y jouent : leur corps parle assez sans signes. Kiki, Mona
# et Plume, de profil, ont un visage trop petit pour se lire sans ses signes à la taille d'une carte.
EMOTIONS_NUES = ["joie", "triste", "colere", "peur", "surprise"]
PERSOS_NUS = ["pico", "basile", "rico", "octave"]
ELEMENTS.update({f"figurines/{nom}-{emo}-nu": dict(cadre=CADRE, dessin=(lambda R, nom=nom, emo=emo: figurine(R, nom, emo, avec_signes=False, avec_saut=False, larmes_seules=True)), qualite=88)
                 for nom in PERSOS_NUS for emo in EMOTIONS_NUES})
# Lot F, le théâtre animé : chacun des sept, le visage neutre et les bras au repos, pendant que la scène se joue ; son
# émotion (la figurine de l'émotion, même taille et même place) n'apparaît sur scène qu'après la réponse.
ELEMENTS.update({f"figurines/{nom}-neutre": dict(cadre=CADRE, dessin=(lambda R, nom=nom: figurine(R, nom, "neutre")), qualite=88) for nom in PERSOS})


# ---------------------------------------------------------------------------- lisibilité
# Écart entre deux émotions d'un même personnage, à la taille de la carte (110 x 135 px) : part des pixels de la carte
# qui changent nettement (distance RVB > 64), sur le fond des cartes, chaque image remise à sa place dans son cadre.
# Les tests de l'appli (tests/retours-essai-c.test.ts) exigent un écart suffisant pour chaque paire.
TAILLE_CARTE, SEUIL_RVB = (110, 135), 64

def ecarts(dossier, elements):
    import itertools
    from PIL import Image
    from couches import Atelier
    def carte(nom):
        e = elements[nom]
        k = e.get("rendu", 2)
        x, y, _w, _h = e["boite"]
        fond = Image.new("RGBA", (round(CADRE[0] * k), round(CADRE[1] * k)), (255, 247, 234, 255))
        fond.alpha_composite(Image.open(dossier / e["fichier"]).convert("RGBA"), (round(x * k), round(y * k)))
        return np.asarray(fond.convert("RGB").resize(TAILLE_CARTE, Image.LANCZOS)).astype(float)
    def nue(nom, emo):
        """La même figurine, sans ses signes ni son saut : ce que disent le corps et le visage seuls."""
        A = Atelier(*CADRE, S=1)
        col, a = A.rgba(lambda R: figurine(R, nom, emo, avec_signes=False, avec_saut=False))
        col = np.asarray(col, float); a = np.asarray(a, float)
        col = col / 255.0 if col.max() > 1.5 else col
        a = (a / 255.0 if a.max() > 1.5 else a)[..., None] if np.asarray(a).ndim == 2 else a
        rgb = col[..., :3] * a + np.array([255, 247, 234]) / 255.0 * (1 - a)
        return np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).resize(TAILLE_CARTE, Image.LANCZOS)).astype(float)
    ecart = lambda u, v: round(float((np.sqrt(((u - v) ** 2).sum(-1)) > SEUIL_RVB).mean() * 100), 2)
    out = {"taille": list(TAILLE_CARTE), "seuilRVB": SEUIL_RVB, "octets": {}, "ecarts": {}, "sansSignes": {}, "nues": {}, "chevauchements": []}
    for nom in PERSOS:
        cartes = {e: carte(f"figurines/{nom}-{e}") for e in EMOTIONS}
        nues = {e: nue(nom, e) for e in EMOTIONS}
        for e in EMOTIONS:
            out["octets"][f"{nom}-{e}"] = (dossier / elements[f"figurines/{nom}-{e}"]["fichier"]).stat().st_size
        paires = list(itertools.combinations(EMOTIONS, 2))
        out["ecarts"][nom] = {f"{a}/{b}": ecart(cartes[a], cartes[b]) for a, b in paires}
        out["sansSignes"][nom] = {f"{a}/{b}": ecart(nues[a], nues[b]) for a, b in paires}
        # lot D : les figurines publiées du niveau sans signes, telles que l'enfant les voit
        if nom in PERSOS_NUS:
            cartes_nues = {e: carte(f"figurines/{nom}-{e}-nu") for e in EMOTIONS_NUES}
            for e in EMOTIONS_NUES:
                out["octets"][f"{nom}-{e}-nu"] = (dossier / elements[f"figurines/{nom}-{e}-nu"]["fichier"]).stat().st_size
            out["nues"][nom] = {f"{a}/{b}": ecart(cartes_nues[a], cartes_nues[b]) for a, b in itertools.combinations(EMOTIONS_NUES, 2)}
        # aucun signe ne couvre les yeux ni la bouche (les larmes, elles, coulent des yeux)
        p = PERSOS[nom]
        (ax, ay), (x, y), s = p["ancre"], p["pos"], p["s"]
        for emo in EMOTIONS:
            A = Atelier(*CADRE, S=1)
            signes = []
            A.rgba(lambda R: signes.extend(figurine(R, nom, emo)))
            saut = SAUT.get(emo, 0) if p["pieds"][1] and not p.get("profil") else 0
            traits_ = [(x + s * (px - ax), y - saut + s * (py - ay), 9.0) for px, py in p["yeux"]] + [(x + s * (p["bouche"][0] - ax), y - saut + s * (p["bouche"][1] - ay), 8.0)]
            for sx, sy, sr in signes:
                for fx, fy, fr in traits_:
                    if math.hypot(sx - fx, sy - fy) < sr + fr:
                        out["chevauchements"].append(f"{nom}-{emo} : un signe en ({sx:.0f}, {sy:.0f}) touche le visage en ({fx:.0f}, {fy:.0f})")
    return out
