"""« Le miroir de Kiki » (livraison 6, lot 5) : les contours des moitiés à dessiner, calculés depuis les images de l'imagier.

Une image à deux moitiés pareilles est coupée le long de son axe (cherché ici : celui où l'image se superpose le mieux à son
reflet) ; le contour de sa moitié de gauche, retourné, est la moitié qui manque. Un reflet dans l'eau est coupé à la ligne
de l'eau : le contour de ce qui dépasse, retourné de haut en bas, est le reflet à dessiner.

Repère de la planche : 0 à 100 ; l'axe est à x = 50 (moitiés) ou l'eau à y = 50 (reflets). Pour chaque forme : l'image, le
carré où l'appli la pose (x, y, côté), le contour (simplifié à 0,3 unité près), les repères du niveau 3 (les points qui
comptent, indices dans le contour) et les coins (là où un enfant peut lever le doigt : le contour s'y coupe en traits).

    python3 scripts/illustration/miroir_formes.py            # écrit src/miroir_formes.ts
"""
import json, os, sys
import cv2
import numpy as np

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
IMAGIER = os.path.join(RACINE, "public", "imagier")
# les moitiés à dessiner (id : image), puis celles qu'on ne fait que retrouver (contour trop découpé pour un doigt)
MOITIES = {
    "coeur": "red-heart", "goutte": "droplet", "etoile": "star", "cabane": "hut", "teeshirt": "t-shirt", "sac": "backpack",
    "chapeau": "top-hat", "tomate": "tomato", "grenouille": "frog", "ours": "bear", "panda": "panda", "cochon": "pig-face",
    "koala": "koala", "hibou": "owl", "manchot": "penguin", "fantome": "ghost", "singe": "monkey-face", "renard": "fox",
    "poussin": "hatching-chick", "couronne": "crown", "sapin": "evergreen-tree", "tulipe": "tulip", "fleur": "blossom",
    "papillon": "butterfly", "gateau": "cupcake", "cadeau": "wrapped-gift", "soleil": "sun", "robot": "robot",
    "nounours": "teddy-bear", "aimant": "magnet",
}
RETROUVER = {
    "coccinelle": "lady-beetle", "crabe": "crab", "flocon": "snowflake", "chat": "cat-face", "lapin": "rabbit-face",
    "tournesol": "sunflower", "ancre": "anchor", "feuille": "maple-leaf", "bouee": "ring-buoy", "lunettes": "sunglasses",
    "chaise": "chair", "tigre": "tiger-face", "loup": "wolf", "lion": "lion", "reveil": "alarm-clock", "chateau": "castle",
}
# les reflets (id : image, ligne de l'eau en part de la hauteur du dessin : 1 = tout en bas), à dessiner, puis à retrouver
REFLETS = {
    "canard": ("duck", 0.9), "cygne": ("swan", 0.9), "voilier": ("sailboat", 0.79), "maison": ("house", 0.975),
    "cabane": ("hut", 0.98), "tour": ("tokyo-tower", 0.98), "chapiteau": ("circus-tent", 0.98),
    "tortue": ("turtle", 0.93), "montagne": ("snow-capped-mountain", 0.95), "bateau": ("ship", 0.8), "ecole": ("school", 0.98),
}
REFLETS_RETROUVER = {
    "chateau": ("castle", 0.98), "ile": ("desert-island", 0.88), "flamant": ("flamingo", 0.985), "elephant": ("elephant", 0.985),
    "arbre": ("deciduous-tree", 0.98), "sapin": ("evergreen-tree", 0.98), "champignon": ("mushroom", 0.98), "bonhomme": ("snowman-without-snow", 0.96), "manchot": ("penguin", 0.97),
}
# Ce qui dépasse et qu'un doigt ne dessine pas (une antenne, un drapeau) ne fait pas partie du contour ; un vide étroit
# (entre le bec et le cou du cygne) se bouche. L'image, elle, garde tout. En unités de la planche.
EFFACER = {"papillon": 5, "robot": 6, "r-ecole": 4.2, "r-chapiteau": 4, "gateau": 2}
BOUCHER = {"r-cygne": 7, "r-voilier": 6, "r-canard": 2}
T = 800  # la planche, en pixels, pour calculer
U = T / 100

def lire(nom):
    im = cv2.imread(os.path.join(IMAGIER, nom + ".webp"), cv2.IMREAD_UNCHANGED)
    if im is None or im.shape[2] != 4: raise SystemExit(f"image illisible : {nom}")
    return im

def axe(im):
    """L'axe vertical (en pixels de l'image) où la silhouette se superpose le mieux à son reflet, et la part commune."""
    a = (im[:, :, 3] > 128).astype(np.uint8)
    H, W = a.shape
    xs = np.where(a.any(0))[0]
    c0, mieux = (xs[0] + xs[-1]) / 2, (0.0, 0.0)
    for c in np.arange(c0 - 0.05 * W, c0 + 0.05 * W + 0.1, 0.5):
        m = cv2.warpAffine(a, np.float32([[-1, 0, 2 * c], [0, 1, 0]]), (W, H), flags=cv2.INTER_NEAREST)
        p = (a & m).sum() / (a | m).sum()
        if p > mieux[0]: mieux = (float(p), float(c))
    return mieux[1], mieux[0]

def disque(unites): d = max(3, int(round(unites * U)) | 1); return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))
def masque(im, k, x0, y0, cle):
    """La silhouette de l'image posée sur la planche (échelle k, coin x0, y0 en pixels de la planche)."""
    m = cv2.warpAffine(im[:, :, 3], np.float32([[k, 0, x0], [0, k, y0]]), (T, T), flags=cv2.INTER_LINEAR)
    m = (cv2.GaussianBlur(m, (0, 0), 1.2) > 128).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, disque(BOUCHER.get(cle, 1.6)))
    if cle in EFFACER: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, disque(EFFACER[cle]))
    return m

def suite(m, dehors):
    """Le plus long morceau du contour extérieur du masque où dehors(p) est vrai, dans l'ordre, et sa part du contour."""
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    p = max(cs, key=cv2.contourArea)[:, 0, :].astype(float)
    d = np.array([dehors(q) for q in p])
    n, i0 = len(p), int(np.where(~d)[0][0])
    suites, cur = [], []
    for j in range(1, n + 1):
        i = (i0 + j) % n
        if d[i]: cur.append(p[i])
        elif cur: suites.append(cur); cur = []
    if cur: suites.append(cur)
    q = max(suites, key=len)
    return np.array(q), len(q) / d.sum()

def lisser(q, bouts):
    """Le contour, sans les marches des pixels : une moyenne glissante, les deux bouts restent en place."""
    q = np.vstack([bouts[0], q, bouts[1]])
    L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
    n = max(8, int(L[-1] / (0.4 * U)))
    s = np.linspace(0, L[-1], n)
    q = np.stack([np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])], 1)
    f = np.array([1, 2, 3, 2, 1]) / 9
    r = q.copy()
    for k in range(2, n - 2): r[k] = (q[k - 2:k + 3] * f[:, None]).sum(0)
    return r

def simplifier(q, eps):
    """Les indices gardés par Ramer-Douglas-Peucker (en unités de la planche)."""
    garde = {0, len(q) - 1}
    pile = [(0, len(q) - 1)]
    while pile:
        a, b = pile.pop()
        if b - a < 2: continue
        v = q[b] - q[a]; nv = np.hypot(*v)
        w = q[a + 1:b] - q[a]
        d = np.abs(v[0] * w[:, 1] - v[1] * w[:, 0]) / nv if nv > 1e-6 else np.hypot(w[:, 0], w[:, 1])
        i = int(np.argmax(d))
        if d[i] > eps * U:
            garde.add(a + 1 + i); pile += [(a, a + 1 + i), (a + 1 + i, b)]
    return sorted(garde)

def coins(q):
    """Les coins (un virage de plus de 48° sur 3 unités), à 9 unités au moins l'un de l'autre et des bouts."""
    pas = np.hypot(*(q[1] - q[0])) if len(q) > 1 else 1
    k = max(2, int(3 * U / max(pas, 1e-6)))
    n = len(q); ang = np.zeros(n)
    for i in range(k, n - k):
        u, v = q[i] - q[i - k], q[i + k] - q[i]
        ang[i] = np.degrees(np.arccos(np.clip((u @ v) / max(1e-6, np.hypot(*u) * np.hypot(*v)), -1, 1)))
    out = []
    ecart = int(9 * U / max(pas, 1e-6))
    for i in np.argsort(-ang):
        if ang[i] < 48: break
        if i < ecart or i > n - 1 - ecart or any(abs(i - j) < ecart for j in out): continue
        out.append(int(i))
    return sorted(out)

def forme(q, eps=3.0, ecart=12):
    fins, cs = simplifier(q, 0.3), coins(q)
    fins = sorted(set(fins) | set(cs))
    # les repères : les points qui comptent (à eps unités près), jamais deux sous le même doigt
    rep = simplifier(q, eps)
    garde = [rep[0]]
    for i in rep[1:-1]:
        if np.hypot(*(q[i] - q[garde[-1]])) >= ecart * U and np.hypot(*(q[i] - q[rep[-1]])) >= (ecart - 2) * U: garde.append(i)
    garde.append(rep[-1])
    fins = sorted(set(fins) | set(garde))
    u = lambda p: [round(float(p[0]) / U, 1), round(float(p[1]) / U, 1)]
    return {"contour": [u(q[i]) for i in fins], "reperes": [fins.index(i) for i in garde], "coins": [fins.index(i) for i in cs]}

def moitie(cle, nom):
    im = lire(nom); c, part = axe(im)
    a = im[:, :, 3] > 128
    ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
    demi = max(c - xs[0], 1)
    k = min(84 * U / (ys[-1] - ys[0] + 1), 43 * U / demi)
    x0, y0 = T / 2 - c * k, T / 2 - (ys[0] + ys[-1]) / 2 * k
    m = masque(im, k, x0, y0, cle)
    m[:, T // 2:] = 0                        # la moitié de gauche…
    m = m[:, ::-1].copy()                    # … retournée : celle qui manque
    q, seul = suite(m, lambda p: p[0] > T / 2 + 1.5)
    if q[0][1] > q[-1][1]: q = q[::-1]       # de haut en bas
    q = lisser(q, ([T / 2, q[0][1]], [T / 2, q[-1][1]]))
    return {"image": f"imagier/{nom}.webp", "x": x0 / U, "y": y0 / U, "cote": im.shape[0] * k / U, "part": part, "seul": seul, **forme(q)}

def reflet(cle, nom, ligne):
    im = lire(nom); a = im[:, :, 3] > 128
    H = im.shape[0]; ys = np.where(a.any(1))[0]; eau = ys[0] + ligne * (ys[-1] - ys[0] + 1)
    xs = np.where(a[: int(eau)].any(0))[0]
    k = min(42 * U / (eau - ys[0]), 84 * U / (xs[-1] - xs[0] + 1))
    x0, y0 = T / 2 - (xs[0] + xs[-1]) / 2 * k, T / 2 - eau * k
    m = masque(im, k, x0, y0, "r-" + cle)
    m[T // 2:, :] = 0
    q, seul = suite(m, lambda p: p[1] < T / 2 - 2.5)
    if q[0][0] > q[-1][0]: q = q[::-1]       # de gauche à droite
    q = lisser(q, ([q[0][0], T / 2], [q[-1][0], T / 2]))
    q[:, 1] = T - q[:, 1]                    # le reflet : le haut devient le bas
    return {"image": f"imagier/{nom}.webp", "x": x0 / U, "y": y0 / U, "cote": H * k / U, "seul": seul, **forme(q, 1.8, 10)}

def calculer():
    out = {"moities": {}, "retrouver": {}, "reflets": {}, "reflets-retrouver": {}}
    for i, n in MOITIES.items(): out["moities"][i] = moitie(i, n)
    for i, n in RETROUVER.items(): out["retrouver"][i] = moitie(i, n)
    for i, (n, l) in REFLETS.items(): out["reflets"][i] = reflet(i, n, l)
    for i, (n, l) in REFLETS_RETROUVER.items(): out["reflets-retrouver"][i] = reflet(i, n, l)
    return out

def ecrire(out):
    r = lambda v: round(v, 2)
    def ligne(i, f, contour=True):
        base = f'image: "{f["image"]}", x: {r(f["x"])}, y: {r(f["y"])}, cote: {r(f["cote"])}'
        if contour:
            base += f', contour: {json.dumps(f["contour"], separators=(",", ":"))}, reperes: {json.dumps(f["reperes"], separators=(",", ":"))}, coins: {json.dumps(f["coins"], separators=(",", ":"))}'
        return f"  {i}: {{ {base} }},"
    t = ["// Fichier généré par scripts/illustration/miroir_formes.py : ne pas modifier à la main.",
         "// Les contours des moitiés et des reflets du miroir de Kiki, dans le repère de la planche (0 à 100).",
         "export interface Pose { image: string; /** le carré où l'image se pose */ x: number; y: number; cote: number }",
         "export interface Forme extends Pose { contour: [number, number][]; /** les points du niveau 3 (indices) */ reperes: number[]; /** où le contour se coupe en traits (indices) */ coins: number[] }",
         "/** La moitié qui manque : à droite de l'axe (x = 50), de haut en bas. */",
         "export const MOITIES_FORMES: Record<string, Forme> = {", *[ligne(i, f) for i, f in out["moities"].items()], "};",
         "/** Des images à retrouver seulement : leur contour est trop découpé pour un doigt. */",
         "export const RETROUVER_POSES: Record<string, Pose> = {", *[ligne(i, f, False) for i, f in out["retrouver"].items()], "};",
         "/** Le reflet dans l'eau : sous la ligne de l'eau (y = 50), de gauche à droite. */",
         "export const REFLETS_FORMES: Record<string, Forme> = {", *[ligne(i, f) for i, f in out["reflets"].items()], "};",
         "export const REFLETS_POSES: Record<string, Pose> = {", *[ligne(i, f, False) for i, f in out["reflets-retrouver"].items()], "};", ""]
    open(os.path.join(RACINE, "src", "miroir_formes.ts"), "w").write("\n".join(t))

if __name__ == "__main__":
    o = calculer()
    ecrire(o)
    for g in o:
        for i, f in o[g].items():
            print(f"{g[:4]} {i:11} part {f.get('part', 1):.2f} seul {f['seul']:.2f} points {len(f['contour']):3} repères {len(f['reperes']):2} coins {len(f['coins'])}")
