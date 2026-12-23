"""Test de bout en bout (livraison 6, lot 5) : « Le miroir de Kiki », sur l'île de l'Atelier, au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- trouver la moitié : la copie qu'on n'a pas retournée s'essaie sur la planche, et l'appli dit pourquoi elle ne va pas ;
- une image a deux moitiés pareilles : la carte touchée se plie ;
- dessiner la moitié : d'un trait ou de plusieurs, à droite ou à gauche ; la copie est reconnue ; dessiner sur la moitié
  peinte ne compte pas ; réussi, l'image se peint et la feuille se plie (le trait de l'enfant se pose sur l'autre moitié) ;
- le reflet dans l'eau, à trouver et à dessiner ; la figure sur des points, au doigt et en touchant les points ;
- les scènes : le papillon qu'on plie, le canard et son reflet, le miroir rond ;
- tourner l'iPad au milieu d'un dessin : l'encre reste, au bon endroit ;
- les quatre aides de chaque sorte d'exercice, sur l'iPad mini ; « Réduire les animations » ; « Premiers pas » ;
- le miroir libre, dans « Dessine pas à pas » ; tout tient dans l'écran, cibles d'au moins 78 px, axe-core sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/miroir.py [dist/index.html] [dossier_captures]   (SEUL=trouver,dessiner,… pour quelques parties)
"""
import io, json, math, os, re, sys, time
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-miroir")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""
now = int(time.time() * 1000)
PAYSAGE, PORTRAIT, MINI, MINI_P = {"width": 1194, "height": 834}, {"width": 834, "height": 1194}, {"width": 1133, "height": 744}, {"width": 744, "height": 1133}
VUES = (("paysage", PAYSAGE), ("portrait", PORTRAIT))
errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg, flush=True)
    return cond

SKILLS = ["ART.MIROIR.TROUVER", "ART.MIROIR.DESSINER", "ART.MIROIR.REFLET", "ART.MIROIR.POINTS"]
def donnees(level=1, vieux=(), **plus):
    etat = lambda: {"theta": 0.5, "n": 9, "firstSeen": now - 8 * 86400000, "lastSeen": now - 86400000, "forms": ["image"], "streak": 1, "nextReview": now + 86400000, "delayedSuccess": False}
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {s: etat() for s in vieux}, "flags": {}, "log": [],
         "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {"miroir": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, exercices: %d, miroir: %s,
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { (window.__spoken = window.__spoken || []).push(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""

# ---------- Les contours, lus dans src/miroir_formes.ts (les mêmes que l'appli) ----------
FORMES = (ROOT / "src" / "miroir_formes.ts").read_text()
def bord(nom, eau=False, cote="droite"):
    t = FORMES.split("export const " + ("REFLETS_FORMES" if eau else "MOITIES_FORMES"))[1]
    c = json.loads(re.search(r"\n  " + nom + r": \{[^\n]*contour: (\[\[.*?\]\])", t)[1])
    return [(100 - x, y) for x, y in c] if cote == "gauche" else [tuple(p) for p in c]
def copie(nom, eau=False):
    b = bord(nom, eau)
    if eau: bas = max(y for _, y in b); return [(x, 50 + bas - y) for x, y in b]
    m = max(x for x, _ in b); return [(50 + m - x, y) for x, y in b]
def dense(p, k=1.6):
    o = []
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.dist(a, b) / k)); o += [(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) for j in range(n)]
    return o + [p[-1]]
def tremble(p, a=2.0): return [(x + a * math.sin(i / 6), y + a * math.cos(i / 8)) for i, (x, y) in enumerate(p)]
DEBOUT, EAU, POINTS = (-4, -4, 108, 108), (-15, 0, 130, 100), (0, 0, 102, 102)
FIGURES = {"fleche": [(0, 0), (3, 3), (1, 3), (1, 6), (0, 6)], "maison": [(0, 0), (3, 3), (3, 6), (0, 6)], "coeur": [(0, 1), (1, 0), (2, 0), (3, 1), (3, 3), (0, 6)]}
def sur_points(l): return [(9 + (x + 3) * 14, 9 + y * 14) for x, y in l]

# ---------- Le doigt ----------
def appui(cdp, type_, points): cdp.send("Input.dispatchTouchEvent", {"type": type_, "touchPoints": [{"x": x, "y": y, "radiusX": 10, "radiusY": 10, "force": 1} for x, y in points]})
def doigt(cdp, x, y): appui(cdp, "touchStart", [(x, y)]); appui(cdp, "touchEnd", [])
def trace(page, cdp, points, lever=True):
    appui(cdp, "touchStart", [points[0]])
    for q in points[1:]: appui(cdp, "touchMove", [q]); page.wait_for_timeout(5)
    if lever: appui(cdp, "touchEnd", [])
def ecran(page, pts, cadre=DEBOUT):
    """Des points du dessin à l'écran : la planche, sans sa bordure."""
    r = page.evaluate("() => { const e = document.querySelector('.stage .planche'), r = e.getBoundingClientRect(); return [r.left + e.clientLeft, r.top + e.clientTop, e.clientWidth, e.clientHeight]; }")
    return [(r[0] + (x - cadre[0]) / cadre[2] * r[2], r[1] + (y - cadre[1]) / cadre[3] * r[3]) for x, y in pts]
# ---------- Les pixels : ce que l'enfant voit vraiment ----------
def photo(page):
    """La planche, sans sa bordure ni l'encre de l'enfant."""
    page.evaluate("() => { for (const e of document.querySelectorAll('.stage .pl-encre')) e.style.visibility = 'hidden'; }")
    x, y, l, h = page.evaluate("() => { const e = document.querySelector('.stage .planche'), r = e.getBoundingClientRect(); return [r.left + e.clientLeft, r.top + e.clientTop, e.clientWidth, e.clientHeight]; }")
    return Image.open(io.BytesIO(page.screenshot(clip={"x": round(x), "y": round(y), "width": l, "height": h}))).convert("RGB")
def ecart_miroir(im):
    """L'écart moyen (0 à 255) entre la moitié de gauche et celle de droite, retournée, là où la première est peinte ; et la part peinte."""
    L, H = im.size; coupe = (int(L * .04), int(H * .04), int(L * .485), int(H * .96)); a, b = im.crop(coupe), im.transpose(Image.FLIP_LEFT_RIGHT).crop(coupe)
    d, peint = ImageChops.difference(a, b).convert("L").tobytes(), [k < 225 for k in ImageChops.darker(ImageChops.darker(*a.split()[:2]), a.split()[2]).tobytes()]
    v = [x for x, k in zip(d, peint) if k]; return sum(v) / max(1, len(v)), len(v) / max(1, len(d))
def reflet_peint(avant, apres, b):
    """Ce qui s'est peint dans l'eau, comparé au bord du reflet : la part peinte dedans, la part restée vide dehors."""
    L, H = apres.size; d = ImageChops.difference(avant, apres).convert("L"); ferme = b + [b[0]]; dd = dense(b, 1.5); dedans = [0, 0]; dehors = [0, 0]
    for gx in range(-12, 113, 4):
        for gy in range(54, 97, 4):
            if min(math.dist((gx, gy), q) for q in dd) < 3.5: continue
            inside = False
            for (x0, y0), (x1, y1) in zip(ferme, ferme[1:]):
                if (y0 > gy) != (y1 > gy) and gx < (x1 - x0) * (gy - y0) / (y1 - y0) + x0: inside = not inside
            peint = d.getpixel((min(L - 1, round((gx + 15) / 130 * L)), min(H - 1, round(gy / 100 * H)))) > 10; k = dedans if inside else dehors
            k[0] += peint if inside else not peint; k[1] += 1
    return round(100 * dedans[0] / max(1, dedans[1])), round(100 * dehors[0] / max(1, dehors[1]))
def pliee(page):
    """Le moment où la feuille s'est repliée puis rouverte."""
    page.wait_for_function("() => document.querySelector('.stage .mi-plie')", timeout=5000)
    page.wait_for_function("() => document.querySelector('.stage .mi-peint') && !document.querySelector('.stage .mi-plie')", timeout=5000); page.wait_for_timeout(680)
def calage(im, b, cote="droite", cadre=DEBOUT):
    """Le bord à dessiner est-il celui de l'image ? Vu sur la moitié donnée : juste dedans, c'est peint ; juste dehors, non."""
    L, H = im.size; px = lambda x, y: im.getpixel((min(L - 1, max(0, round((x - cadre[0]) / cadre[2] * L))), min(H - 1, max(0, round((y - cadre[1]) / cadre[3] * H)))))
    pts = [(100 - x, y) for x, y in b]; dedans = dehors = n = 0
    for (x0, y0), (x1, y1) in zip(dense(pts, 3), dense(pts, 3)[2:]):
        l = math.dist((x0, y0), (x1, y1)); x, y = (x0 + x1) / 2, (y0 + y1) / 2
        if l < 1 or abs(x - 50) < 6: continue
        nx, ny = (y1 - y0) / l, -(x1 - x0) / l; s = 1 if cote == "droite" else -1  # le dedans, du côté du miroir
        a, z = px(x + s * nx * 2.6, y + s * ny * 2.6), px(x - s * nx * 3.4, y - s * ny * 3.4); n += 1
        dedans += min(a) < 235; dehors += min(z) >= 235
    return round(100 * dedans / max(1, n)), round(100 * dehors / max(1, n))
def dessine(page, cdp, pts, cadre=DEBOUT, a=2.0): trace(page, cdp, ecran(page, tremble(dense(pts), a), cadre)); page.wait_for_timeout(60)

# ---------- La page ----------
def contexte(browser, d, imposes=(), vp=PAYSAGE, scenes=False, reduit=False, duree=60, exercices=None):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference", locale="fr-FR")
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), duree, "true" if scenes else "false", exercices or max(1, len(imposes)) + (0 if scenes else 1), json.dumps(list(imposes))))
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def ouvrir(page, act="miroir"):
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="atelier"]'); pret(500)
    page.click('[data-isl="atelier"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click(f'.a-pastille[data-act="{act}"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(400)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
dernier = lambda page: (dits(page) or [""])[-1]
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
classes = lambda page: page.evaluate("() => document.querySelector('.stage .planche')?.className ?? ''")
def carte(page, sens, autre=False):
    i = page.evaluate("([s, autre]) => { const it = window.__archipelTest.item; return it.choix.findIndex((c) => c.sens === s && (c.id !== it.cible) === autre); }", [sens, autre])
    page.click(f".stage .mi-carte >> nth={i}"); page.wait_for_timeout(250)
def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className.baseVal ?? e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled;
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  for (const el of Array.from(document.querySelectorAll('.stage .planche, .stage .mi-rond, .stage button')).filter(vu)) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(c) + ' : ' + nom(el));
  }
  for (const el of Array.from(document.querySelectorAll('.stage button')).filter(vu)) { const r = el.getBoundingClientRect(); if (r.width < 77.5 || r.height < 77.5) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
  const p = document.querySelector('.stage .mi-points'); if (p && p.clientWidth / 102 * 14 < 66) out.push('points trop serrés : ' + Math.round(p.clientWidth / 102 * 14) + ' px');
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of Array.from(document.querySelectorAll('.stage button, .stage .planche')).filter(vu)) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .2 && r.right > hote.left && r.top < hote.bottom) out.push('sous Kiki : ' + nom(el)); }
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Trouver la moitié, et l'image aux deux moitiés pareilles ----------
    if partie("trouver"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(2, vieux=SKILLS), [{"kind": "trouver", "cible": "papillon", "cote": "droite"}, {"kind": "trouver", "cible": "hibou", "cote": "gauche"}, {"kind": "pareilles", "cible": "etoile"}], vp=vp)
            ouvrir(page); it = attendre(page, 1)
            check(dernier(page) == "Voici la moitié du papillon. Trouve l'autre moitié.", f"trouver ({vue}) : la consigne nomme l'image")
            check(page.locator(".stage .mi-carte").count() == 3, f"trouver ({vue}) : trois moitiés"); mesurer(page, f"trouver ({vue})"); auditer(page, f"trouver ({vue})")
            page.screenshot(path=str(OUT / f"trouver-{vue}.png"))
            carte(page, "copie")
            check("Celle-ci est dans le même sens. Dans un miroir, elle se retourne." in dernier(page) and page.locator(".stage .mi-essai").count() == 1, f"trouver ({vue}) : la copie s'essaie sur la planche, et l'appli dit pourquoi elle ne va pas")
            page.screenshot(path=str(OUT / f"trouver-copie-{vue}.png"))
            page.wait_for_timeout(2000); check(page.locator(".stage .mi-essai").count() == 0, f"trouver ({vue}) : puis elle s'en va")
            carte(page, "juste"); check("mi-peint" in classes(page), f"trouver ({vue}) : la bonne moitié complète l'image")
            pliee(page); e, part = ecart_miroir(photo(page)); check(e < 6 and part > .2, f"trouver ({vue}) : l'image finie est la même des deux côtés, retournée (écart {e:.1f} sur 255)")
            check(suivant(page, 1, f"trouver-{vue}"), f"trouver ({vue}) : la feuille se plie, puis l'exercice suivant")
            attendre(page, 2); check("mi-gauche" in classes(page), f"trouver ({vue}) : la moitié donnée peut être à droite"); page.screenshot(path=str(OUT / f"trouver-gauche-{vue}.png"))
            carte(page, "juste"); pliee(page); e, part = ecart_miroir(photo(page)); check(e < 6 and part > .2, f"trouver ({vue}) : à gauche du miroir aussi (écart {e:.1f})"); suivant(page, 2, f"trouver-gauche-{vue}")
            attendre(page, 3); mesurer(page, f"pareilles ({vue})"); auditer(page, f"pareilles ({vue})")
            faux = page.evaluate("() => window.__archipelTest.item.choix.find((c) => c.id !== 'etoile').id")
            page.click(f'.stage [data-t="{faux}"]'); page.wait_for_timeout(500)
            check(page.evaluate("(f) => document.querySelector(`.stage [data-t='${f}']`).classList.contains('plie')", faux) and "les deux moitiés ne vont pas ensemble" in dernier(page), f"pareilles ({vue}) : l'image touchée se plie, et on voit que cela ne va pas")
            page.screenshot(path=str(OUT / f"pareilles-{vue}.png"))
            # pliée, la moitié de gauche est posée sur celle de droite, retournée
            r = page.evaluate("(f) => { const r = document.querySelector(`.stage [data-t='${f}'] svg`).getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }", faux)
            e, part = ecart_miroir(Image.open(io.BytesIO(page.screenshot(clip=r))).convert("RGB")); check(e < 10 and part > .1, f"pareilles ({vue}) : pliée, on voit la moitié de gauche retournée sur l'autre (écart {e:.1f})")
            page.click('.stage [data-t="etoile"]'); check(suivant(page, 3, f"pareilles-{vue}"), f"pareilles ({vue}) : l'étoile a deux moitiés pareilles"); ctx.close()

    # ---------- Dessiner la moitié ----------
    if partie("dessiner"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(4, vieux=SKILLS), [{"kind": "dessiner", "cible": "coeur", "guide": "fort"}, {"kind": "dessiner", "cible": "cabane", "guide": "coins", "cote": "gauche"}, {"kind": "dessiner", "cible": "etoile", "guide": "aucun"}, {"kind": "dessiner", "cible": "papillon", "guide": "coins"}], vp=vp)
            ouvrir(page); attendre(page, 1)
            check(dernier(page) == "Dessine l'autre moitié du cœur. Suis les petits points.", f"dessiner ({vue}) : la consigne")
            mesurer(page, f"dessiner ({vue})"); auditer(page, f"dessiner ({vue})"); page.screenshot(path=str(OUT / f"dessin-1-{vue}.png"))
            c = calage(photo(page), bord("coeur")); page.evaluate("() => { document.querySelector('.stage .pl-encre').style.visibility = ''; }"); check(min(c) >= 92, f"dessiner ({vue}) : le bord à suivre est bien celui de l'image (dedans peint {c[0]} %, dehors vide {c[1]} %)")
            dessine(page, cdp, bord("coeur"))
            check("mi-peint" in classes(page) and "Bravo, tu as fini le cœur !" in dernier(page), f"dessiner ({vue}) : sur les petits points, le cœur se peint")
            page.wait_for_function("() => document.querySelector('.stage .mi-plie')", timeout=4000); page.wait_for_timeout(750); page.screenshot(path=str(OUT / f"plie-{vue}.png"))
            # la feuille pliée : l'encre de l'enfant est passée de l'autre côté du trait
            check(page.evaluate("() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.stage .pl-encre')).transform); return m.a < -0.9; }"), f"dessiner ({vue}) : la feuille se plie, le trait de l'enfant se pose sur l'autre moitié")
            pliee(page); e, part = ecart_miroir(photo(page)); check(e < 6 and part > .2, f"dessiner ({vue}) : l'image peinte est la même des deux côtés, retournée (écart {e:.1f})")
            suivant(page, 1, f"dessin-1-{vue}"); attendre(page, 2); c = calage(photo(page), bord("cabane", cote="gauche"), "gauche"); page.evaluate("() => { document.querySelector('.stage .pl-encre').style.visibility = ''; }"); check(min(c) >= 90, f"dessiner ({vue}) : à gauche aussi, le bord est celui de l'image ({c[0]} %, {c[1]} %)")
            b = bord("cabane", cote="gauche"); k = len(b) // 2
            dessine(page, cdp, b[:k + 1]); check(page.locator(".stage .mi-reperes .vu").count() >= 2, f"dessiner ({vue}) : les points verts s'allument au passage du doigt"); page.screenshot(path=str(OUT / f"dessin-2-{vue}.png"))
            check("mi-peint" not in classes(page), f"dessiner ({vue}) : à moitié fait, ce n'est pas fini")
            dessine(page, cdp, b[k:]); check(suivant(page, 2, f"dessin-2-{vue}"), f"dessiner ({vue}) : en deux traits, à gauche du miroir")
            attendre(page, 3); n = len(dits(page))
            dessine(page, cdp, bord("etoile", cote="gauche")); check(dernier(page) == "Cette moitié est déjà peinte. Dessine de l'autre côté du trait.", f"dessiner ({vue}) : repasser sur la moitié peinte n'est pas une erreur")
            dessine(page, cdp, copie("etoile")); page.wait_for_timeout(200)
            check("Tu l'as dessinée dans le même sens. Dans un miroir, elle se retourne." in dernier(page), f"dessiner ({vue}) : la copie qu'on n'a pas retournée est reconnue ({dernier(page)})"); page.screenshot(path=str(OUT / f"copie-{vue}.png"))
            dessine(page, cdp, bord("etoile")); check(suivant(page, 3, f"dessin-3-{vue}"), f"dessiner ({vue}) : sans aide, l'étoile est finie")
            attendre(page, 4); dessine(page, cdp, bord("papillon"), a=2.6); check(suivant(page, 4, f"dessin-4-{vue}"), f"dessiner ({vue}) : le papillon, d'un trait qui tremble un peu")
            log = [x for x in stockees(page)["profiles"][0]["log"] if x["activity"] == "miroir"]
            check([x["correct"] for x in log[:4]] == [True, True, False, True] and all(x["skill"] == "ART.MIROIR.DESSINER" for x in log[:4]), f"dessiner ({vue}) : une erreur seulement, la copie ({[x['correct'] for x in log[:4]]})"); ctx.close()

    # ---------- Tourner l'iPad au milieu d'un dessin ----------
    if partie("tourner"):
        ctx, page, cdp = contexte(browser, donnees(3, vieux=SKILLS), [{"kind": "dessiner", "cible": "cabane", "guide": "coins"}])
        ouvrir(page); attendre(page, 1); b = bord("cabane"); k = len(b) // 2
        dessine(page, cdp, b[:k + 1]); encre = lambda: page.evaluate("() => { const c = document.querySelector('.stage .pl-encre'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, x = 0, y = 0; for (let i = 3, k = 0; i < d.length; i += 4, k++) if (d[i] > 90) { n++; x += k % c.width; y += (k / c.width) | 0; } return n ? [Math.round(x / n / c.width * 100), Math.round(y / n / c.height * 100)] : null; }")
        avant = encre(); page.set_viewport_size(PORTRAIT); page.wait_for_timeout(600); apres = encre()
        check(avant and apres and abs(avant[0] - apres[0]) <= 1 and abs(avant[1] - apres[1]) <= 1, f"tourner l'iPad : l'encre reste au même endroit du dessin ({avant} puis {apres})"); mesurer(page, "dessiner, après avoir tourné")
        dessine(page, cdp, b[k:]); check(suivant(page, 1, "tourner"), "tourner l'iPad : le dessin se finit de l'autre façon"); ctx.close()

    # ---------- Le reflet dans l'eau ----------
    if partie("reflet"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(5, vieux=SKILLS), [{"kind": "trouver-reflet", "cible": "canard"}, {"kind": "dessiner-reflet", "cible": "maison", "guide": "fort"}, {"kind": "dessiner-reflet", "cible": "canard", "guide": "coins"}], vp=vp)
            ouvrir(page); attendre(page, 1); mesurer(page, f"trouver le reflet ({vue})"); auditer(page, f"trouver le reflet ({vue})"); page.screenshot(path=str(OUT / f"reflet-1-{vue}.png"))
            carte(page, "copie"); check("Celui-ci est à l'endroit. Dans l'eau, le haut devient le bas." in dernier(page), f"trouver le reflet ({vue}) : à l'endroit, ce n'est pas un reflet")
            carte(page, "tourne"); check("Celui-ci est tourné de l'autre côté." in dernier(page), f"trouver le reflet ({vue}) : tourné de l'autre côté non plus"); page.screenshot(path=str(OUT / f"reflet-tourne-{vue}.png"))
            carte(page, "juste"); check(suivant(page, 1, f"reflet-1-{vue}"), f"trouver le reflet ({vue}) : le bon")
            attendre(page, 2); mesurer(page, f"dessiner le reflet ({vue})"); auditer(page, f"dessiner le reflet ({vue})"); page.screenshot(path=str(OUT / f"reflet-2-{vue}.png"))
            page.evaluate("() => { document.querySelector('.stage .pl-svg').style.opacity = 0; }"); page.wait_for_timeout(350); vide = photo(page); page.evaluate("() => { document.querySelector('.stage .pl-svg').style.opacity = ''; document.querySelector('.stage .pl-encre').style.visibility = ''; }")
            dessine(page, cdp, bord("maison", True), EAU, 1.2); check("Bravo, voilà le reflet de la maison !" in dernier(page), f"dessiner le reflet ({vue}) : la maison, sur les petits points")
            pliee(page); c = reflet_peint(vide, photo(page), bord("maison", True)); check(min(c) >= 90, f"dessiner le reflet ({vue}) : ce qui se peint dans l'eau est l'image à l'envers (dedans {c[0]} %, dehors vide {c[1]} %)"); suivant(page, 2, f"reflet-2-{vue}")
            attendre(page, 3); dessine(page, cdp, [(x, 100 - y) for x, y in bord("canard", True)], EAU, 1.2); check("Dessine dans l'eau, sous la ligne." in dernier(page), f"dessiner le reflet ({vue}) : au-dessus de l'eau, rien ne compte")
            dessine(page, cdp, copie("canard", True), EAU, 1.2); check("Tu l'as dessiné à l'endroit. Dans l'eau, le haut devient le bas." in dernier(page), f"dessiner le reflet ({vue}) : à l'endroit, l'erreur est nommée")
            page.wait_for_timeout(300); dessine(page, cdp, bord("canard", True), EAU, 1.2); check(suivant(page, 3, f"reflet-3-{vue}"), f"dessiner le reflet ({vue}) : le canard, de point en point"); ctx.close()

    # ---------- La figure sur des points ----------
    if partie("points"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6, vieux=SKILLS), [{"kind": "points", "cible": "fleche", "cote": "droite"}, {"kind": "points", "cible": "maison", "cote": "gauche"}, {"kind": "points", "cible": "coeur", "cote": "droite"}], vp=vp)
            ouvrir(page); attendre(page, 1); mesurer(page, f"points ({vue})"); auditer(page, f"points ({vue})"); f = FIGURES["fleche"]
            faits = lambda: page.locator(".stage .mi-faits path").count()
            dessine(page, cdp, sur_points([(0, 0), (2, 2)]), POINTS, 1.0); check(faits() == 2, f"points ({vue}) : un trait juste, même trop court, reste")
            dessine(page, cdp, sur_points([(2, 3), (2, 6)]), POINTS, 0.8); check("Compte les points depuis le trait" in dernier(page) and page.locator(".stage .mi-faux path").count() == 1, f"points ({vue}) : mal compté, le trait se montre en gris"); page.screenshot(path=str(OUT / f"points-faux-{vue}.png"))
            page.wait_for_timeout(1500); check(page.locator(".stage .mi-faux path").count() == 0 and faits() == 2, f"points ({vue}) : puis il s'efface, le reste ne bouge pas")
            dessine(page, cdp, sur_points([(2, 2), (3, 3), (1, 3), (1, 6), (0, 6)]), POINTS, 1.4); check("Oui ! C'est une flèche !" in dernier(page), f"points ({vue}) : la figure finie dit son nom"); page.screenshot(path=str(OUT / f"points-{vue}.png")); suivant(page, 1, f"points-1-{vue}")
            attendre(page, 2)
            for x, y in FIGURES["maison"]: doigt(cdp, *ecran(page, sur_points([(-x, y)]), POINTS)[0]); page.wait_for_timeout(420)
            check(suivant(page, 2, f"points-2-{vue}"), f"points ({vue}) : en touchant les coins l'un après l'autre")
            attendre(page, 3); g = [(3 - x, y) for x, y in FIGURES["coeur"]]
            dessine(page, cdp, sur_points(g), POINTS, 0.6); page.wait_for_timeout(150); check("sans la retourner" in dernier(page), f"points ({vue}) : la moitié recopiée sans être retournée est reconnue ({dernier(page)})")
            dessine(page, cdp, sur_points(FIGURES["coeur"]), POINTS, 1.2); check(suivant(page, 3, f"points-3-{vue}"), f"points ({vue}) : le cœur"); ctx.close()

    # ---------- Les scènes ----------
    if partie("scenes"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "trouver", "cible": "coeur"}], vp=vp, scenes=True, exercices=1)
            ouvrir(page); page.wait_for_function("() => window.__archipelTest.scene === 'papillon-plie'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(600)
            mesurer(page, f"le papillon ({vue})"); auditer(page, f"le papillon ({vue})")
            for k in range(1):
                x, y, l, hh = page.evaluate("() => { const r = document.querySelector('.stage .planche').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }")
                trace(page, cdp, [(x + l * (0.86 - 0.7 * i / 30), y + hh * 0.4) for i in range(16)], lever=False)
                if k == 0: page.screenshot(path=str(OUT / f"scene-papillon-{vue}.png"))
                for i in range(16, 31): appui(cdp, "touchMove", [(x + l * (0.86 - 0.7 * i / 30), y + hh * 0.4)]); page.wait_for_timeout(5)
                appui(cdp, "touchEnd", []); page.wait_for_timeout(1600)
            check("Les deux moitiés vont ensemble, comme dans un miroir !" in dits(page), f"le papillon ({vue}) : plié au doigt, les deux ailes se touchent")
            it = attendre(page, 1); carte(page, "juste")
            page.wait_for_function("() => window.__archipelTest.scene === 'miroir-rond'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(700)
            mesurer(page, f"le miroir rond ({vue})"); auditer(page, f"le miroir rond ({vue})")
            x, y, l = page.evaluate("() => { const r = document.querySelector('.stage .mi-rond').getBoundingClientRect(); return [r.left, r.top, r.width]; }")
            for k in range(2): trace(page, cdp, [(x + l * (0.53 + 0.008 * i), y + l * (0.45 - 0.1 * k - 0.05 * math.sin(i / 3))) for i in range(24)]); page.wait_for_timeout(200)
            quarts = page.evaluate("() => { const c = document.querySelectorAll('.stage .board canvas')[1], g = c.getContext('2d'), m = c.width / 2, n = [[0, 0], [m, 0], [0, m], [m, m]].map(([a, b]) => { const d = g.getImageData(a, b, m, m).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) k++; return k; }); return n; }")
            check(min(quarts) > 200 and max(quarts) / max(1, min(quarts)) < 1.1, f"le miroir rond ({vue}) : le trait se répète dans les quatre quarts ({quarts})"); page.screenshot(path=str(OUT / f"scene-rond-{vue}.png"))
            page.click(".stage .es-suite"); page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); check(True, f"le miroir rond ({vue}) : on s'arrête quand on veut"); ctx.close()
            ctx, page, cdp = contexte(browser, donnees(5, vieux=SKILLS[:2]), [{"kind": "trouver-reflet", "cible": "tour"}], vp=vp, scenes=True, exercices=1)
            ouvrir(page); page.wait_for_function("() => window.__archipelTest.scene === 'reflet-canard'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(600)
            mesurer(page, f"le canard ({vue})"); auditer(page, f"le canard ({vue})")
            trace(page, cdp, ecran(page, [(50 + 18 * i / 20, 40 - 18 * i / 20) for i in range(21)], EAU), lever=False); page.wait_for_timeout(100)
            t = page.evaluate("() => ['.mi-canard', '.mi-ombre'].map((s) => { const r = document.querySelector('.stage ' + s).getBoundingClientRect(), p = document.querySelector('.stage .planche').getBoundingClientRect(); return [r.left + r.width / 2 - p.left, r.top + r.height / 2 - p.top, p.height]; })")
            check(abs(t[0][0] - t[1][0]) < 3 and abs((t[0][1] + t[1][1]) - t[0][2]) < 8, f"le canard ({vue}) : son reflet le suit, à l'envers"); page.screenshot(path=str(OUT / f"scene-canard-{vue}.png")); appui(cdp, "touchEnd", [])
            attendre(page, 1); check("Quand il monte, son reflet descend : l'eau est un miroir couché !" in dits(page), f"le canard ({vue}) : l'appli dit ce qu'on vient de voir"); ctx.close()

    # ---------- Les quatre aides, sur l'iPad mini ----------
    if partie("aides"):
        for vue, vp in (("mini, paysage", MINI), ("mini, portrait", MINI_P)):
            sortes = [{"kind": "trouver", "cible": "panda"}, {"kind": "pareilles", "cible": "coeur"}, {"kind": "dessiner", "cible": "renard", "guide": "aucun"}, {"kind": "trouver-reflet", "cible": "cygne"}, {"kind": "dessiner-reflet", "cible": "bateau", "guide": "coins"}, {"kind": "points", "cible": "maison", "cote": "droite"}]
            ctx, page, cdp = contexte(browser, donnees(5, vieux=SKILLS), sortes, vp=vp)
            ouvrir(page)
            for n, v in enumerate(sortes, 1):
                it = attendre(page, n); nom = f"{v['kind']} ({vue})"; mesurer(page, nom); vus = []
                for k in range(4): page.click(".indice"); page.wait_for_timeout(650); vus.append(dernier(page)); page.screenshot(path=str(OUT / f"aide-{n}-{k + 1}-{vue.split(', ')[1]}.png")) if vue.endswith("paysage") else None
                check(len(set(vus)) == 4, f"{nom} : quatre aides différentes ({[x[:28] for x in vus]})")
                if v["kind"] in ("trouver", "trouver-reflet"): check(page.locator(".stage .glow").count() == 1, f"{nom} : la bonne carte brille"); page.click('.stage [data-t="bon"]')
                elif v["kind"] == "pareilles": page.click('.stage [data-t="coeur"]')
                else:
                    check(page.locator(".stage .pl-demo-trait").count() >= 1, f"{nom} : le crayon de Kiki montre")
                    eau = v["kind"] == "dessiner-reflet"
                    if v["kind"] == "points": dessine(page, cdp, sur_points(FIGURES["maison"]), POINTS, 1.0)
                    else: dessine(page, cdp, bord(v["cible"], eau, it["cote"]), EAU if eau else DEBOUT, 1.2)
                check(suivant(page, n, f"aide-{n}"), f"{nom} : réussi avec l'aide")
            ctx.close()

    # ---------- Réduire les animations ----------
    if partie("reduit"):
        ctx, page, cdp = contexte(browser, donnees(2, vieux=SKILLS), [{"kind": "dessiner", "cible": "coeur", "guide": "fort"}, {"kind": "points", "cible": "maison", "cote": "droite"}], reduit=True)
        ouvrir(page); attendre(page, 1); dessine(page, cdp, bord("coeur")); page.wait_for_function("() => document.querySelector('.stage .mi-plie')", timeout=4000)
        d = page.evaluate("() => ['.pl-encre', '.mi-manque'].map((s) => getComputedStyle(document.querySelector('.stage ' + s)).transitionDuration)")
        check(all(set(x.replace(' ', '').split(',')) <= {"0s"} for x in d), f"« Réduire les animations » : les deux états se montrent, sans mouvement ({d})"); check(suivant(page, 1, "reduit"), "« Réduire les animations » : la suite arrive")
        attendre(page, 2)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(300)
        check(page.evaluate("() => (document.querySelector('.stage .pl-demo-trait')?.getAttribute('d') ?? '').split('L').length") >= 4, "« Réduire les animations » : le chemin de Kiki apparaît d'un coup"); ctx.close()

    # ---------- Premiers pas ----------
    if partie("premiers"):
        ctx, page, cdp = contexte(browser, donnees(6, parcours="premiers", minutes=8), exercices=6, vp=PORTRAIT)
        ouvrir(page)
        for n in range(1, 7):
            it = attendre(page, n)
            check(it["level"] <= 2 and it["skill"] in SKILLS[:2] and (it.get("choix") is None or len(it["choix"]) == 2) and it.get("guide") in (None, "fort"), f"Premiers pas : exercice {n}, {it['kind']}, à son niveau")
            if it["kind"] == "dessiner": dessine(page, cdp, bord(it["cible"], cote=it["cote"]))
            else: page.click(f'.stage [data-t="{"bon" if it["kind"] == "trouver" else it["cible"]}"]')
            check(suivant(page, n, f"premiers-{n}"), f"Premiers pas : exercice {n}, réussi")
        ctx.close()

    # ---------- Le miroir libre ----------
    if partie("libre"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(1), vp=vp); ouvrir(page, "dessin"); page.wait_for_selector(".drawpick"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            check(page.evaluate("() => document.querySelector('.drawpick .actcard').dataset.draw") == "miroir", f"le miroir libre ({vue}) : première carte de « Dessine pas à pas »"); auditer(page, f"le choix du dessin ({vue})"); page.screenshot(path=str(OUT / f"libre-choix-{vue}.png"))
            page.click('[data-draw="miroir"]'); page.wait_for_selector(".drawstage"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500); auditer(page, f"le miroir libre ({vue})")
            r = page.locator(".board").bounding_box(); trace(page, cdp, [(r["x"] + r["width"] * (0.2 + 0.01 * i), r["y"] + r["height"] * (0.3 + 0.01 * i)) for i in range(25)]); page.wait_for_timeout(150)
            moities = page.evaluate("() => { const c = document.querySelectorAll('.board canvas')[1], g = c.getContext('2d'), m = c.width / 2; return [0, m].map((a) => { const d = g.getImageData(a, 0, m, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) k++; return k; }); }")
            check(min(moities) > 100 and max(moities) / max(1, min(moities)) < 1.1, f"le miroir libre ({vue}) : le trait se répète de l'autre côté"); page.click("[data-keep]"); page.wait_for_timeout(300)
            check("Ton dessin est rangé dans ton carnet" in dernier(page), f"le miroir libre ({vue}) : le dessin se garde"); page.screenshot(path=str(OUT / f"libre-{vue}.png"))
            page.click('[aria-label="Retour aux dessins"]'); page.wait_for_selector(".drawpick"); check(True, f"le miroir libre ({vue}) : on revient au choix des dessins"); ctx.close()
    browser.close()

print(f"\n{'TOUT VA BIEN' if not errors else str(len(errors)) + ' ÉCHEC(S)'}")
for e in errors: print(" -", e)
sys.exit(1 if errors else 0)
