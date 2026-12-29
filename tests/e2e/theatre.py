"""Test de bout en bout (retours de l'essai, lot F) : le théâtre de Pico animé.
- Chaque exercice du théâtre (les onze « Comment se sent… ? », l'aide, l'émotion cachée, les goûts, « où va-t-il
  chercher ? », la boîte surprise) se joue sur une petite scène : le rideau s'ouvre, toutes ses images existent.
- Après la bonne réponse, la fin se joue (l'émotion paraît sur la scène, l'aide se joue…) et l'exercice suivant l'attend,
  même quand Plume a vite fini de parler ; la fête reste discrète (le message seul) ; à la dernière question, la grande
  fête attend la fin de la scène, et Pico n'y monte pas s'il joue déjà sur la scène.
- La première erreur rejoue la scène (et pour « Comment se sent… ? », Plume redit l'histoire et la question) ; l'oreille
  la rejoue aussi.
- Pico sur la scène : l'hôte, en bas, s'efface.
- iPad en largeur : la scène à gauche, les réponses à droite, sans se chevaucher, assez grandes ; en hauteur : dessous.
- « Réduire les animations » : le rideau est ouvert tout de suite, la fin se pose d'un coup.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/theatre.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
DIST = PAGE.parent
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots9")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
OREILLE = '[aria-label="Réécouter la consigne"]'
CAUSES = ["glace", "anniversaire", "chien", "tour", "diable", "doudou", "orage", "dessin", "ballon", "oreiller", "pluie"]
AIDES = ["aide-doudou", "aide-genou", "aide-tour", "aide-noir", "aide-cour", "aide-glace"]
CACHEES = ["cache-chaussettes", "cache-noir", "cache-jeu", "cache-vaccin", "cache-anniversaire",
           "cache-bebe", "cache-chanson", "cache-gateau", "cache-maman", "cache-toboggan", "cache-telephone", "cache-dessin", "cache-tour"]
GOUTS = [f"gout-{w}" for w in ["pico", "plume", "basile", "kiki", "rico", "mona", "octave"]]
TOUS = CAUSES + AIDES + CACHEES + GOUTS + ["croyance", "contenu"]
AVEC_EMOTION = set(CAUSES + AIDES + CACHEES + GOUTS)  # la fin change le visage du héros
# le rideau de gauche ouvert : parti de 132 unités dans la coulisse (le milieu de sa peinture, dans le repère de la scène)
_bx, _by, _bl, _bh = json.loads((ROOT / "scripts/illustration/catalogue.json").read_text())["elements"]["theatre/rideau-g"]["boite"]
RIDEAU_OUVERT = (_bx + _bl / 2) / 3 - 132

def data():
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 25,
                          "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
                          "stairs": {"theatre": {"level": 2, "up": 0, "down": 0}}}]}

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: %d, graine: 5, theatre: %s, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
errors = []

def check(cond, msg):
    if not cond: errors.append(msg)
    return cond

def ouvrir(browser, jeux, duree=300, reduit=False, vp=None, exercices=None):
    ctx = browser.new_context(viewport=vp or {"width": 1194, "height": 834}, device_scale_factor=1, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(json.dumps(data())), duree, exercices or len(jeux) + 2, json.dumps(jeux)))
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(400)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(500)
    page.click('[data-isl="coeur"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click('[data-act="theatre"]')
    return ctx, page

def attendre_item(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n && document.querySelector('.stage .tscene svg')", arg=n, timeout=20000)
    page.wait_for_selector(".garde-appui", state="detached")
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")

def rideau(page):
    t = page.get_attribute('.tscene [data-p="rideau-g"]', "transform") or ""
    m = re.match(r"translate\(([-\d.]+)", t)
    return float(m.group(1)) if m else None

def marquer(page):
    page.evaluate("() => document.querySelector('.tscene svg').setAttribute('data-vieux', '1')")

def rejouee(page):
    return page.evaluate("() => !!document.querySelector('.tscene svg') && !document.querySelector('.tscene svg[data-vieux]')")

def boite(page, sel):
    return page.locator(sel).first.bounding_box()

def images_existent(page, jeu):
    hrefs = page.evaluate("() => Array.from(document.querySelectorAll('.tscene svg image')).map((i) => i.getAttribute('href'))")
    check(len(hrefs) >= 6, f"{jeu} : la scène n'a que {len(hrefs)} images")
    for h in hrefs:
        check((DIST / h.split("?")[0]).exists(), f"{jeu} : image absente {h}")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])

    # ---- 1. Chaque exercice, iPad en largeur : la scène, les réponses à côté, la fin, la fête discrète ----
    # (une voix rapide : c'est la fin de la scène que l'exercice suivant attend)
    ctx, page = ouvrir(browser, TOUS, duree=300)
    for i, jeu in enumerate(TOUS):
        it = attendre_item(page, i + 1)
        check(it.get("jeu") == jeu, f"attendu {jeu}, vu {it.get('jeu')}")
        check(page.get_attribute(".tscene", "data-jeu") == jeu, f"{jeu} : la scène n'est pas la sienne")
        check(page.get_attribute(".tscene svg", "role") == "img" and page.get_attribute(".tscene svg", "aria-label") == it["line"], f"{jeu} : la scène n'est pas décrite pour les lecteurs d'écran")
        images_existent(page, jeu)
        if i == 0: page.screenshot(path=str(OUT / "theatre-01-rideau.png"))
        # Pico sur la scène : l'hôte s'efface (et revient sinon)
        avec_pico = page.locator(".tscene[data-sans-hote]").count() == 1
        efface = page.evaluate("() => { const h = document.querySelector('.hote'); return !!h && h.classList.contains('efface'); }")
        check(avec_pico == efface, f"{jeu} : Pico sur la scène = {avec_pico}, hôte effacé = {efface}")
        # la mise en page : la scène à gauche, les réponses à droite, sans chevauchement, dans l'écran, assez grandes
        s = boite(page, ".tscene")
        cartes = [page.locator(f'.stage [data-t="{c}"]').bounding_box() for c in it["choices"]]
        for c in cartes:
            check(c["x"] >= s["x"] + s["width"] - 1, f"{jeu} : une réponse chevauche la scène")
            check(c["width"] >= 78 and c["height"] >= 78, f"{jeu} : une réponse trop petite ({c['width']:.0f} × {c['height']:.0f})")
            check(c["y"] >= 0 and c["y"] + c["height"] <= 834 and c["x"] + c["width"] <= 1194, f"{jeu} : une réponse sort de l'écran")
        check(s["width"] >= 700, f"{jeu} : la scène est petite en largeur ({s['width']:.0f} px)")
        deborde = page.evaluate("() => Array.from(document.querySelectorAll('.stage .pickcard')).filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('aria-label'))")
        check(not deborde, f"{jeu} : une réponse déborde de sa carte ({deborde})")
        # une erreur (une fois sur trois) rejoue la scène, le rideau déjà ouvert ; « Comment se sent… ? » redit l'histoire
        if i % 3 == 1:
            marquer(page)
            faux = [c for c in it["choices"] if c != it["target"]][0]
            page.click(f'.stage [data-t="{faux}"]'); page.wait_for_timeout(150)
            check(rejouee(page), f"{jeu} : l'erreur n'a pas rejoué la scène")
            check(abs((rideau(page) or 0) - RIDEAU_OUVERT) < 0.5, f"{jeu} : après l'erreur, le rideau n'est pas ouvert")
            if jeu in CAUSES or jeu in CACHEES:
                dit = page.evaluate("() => (window.__spoken || []).slice(-1)[0] || ''")
                check(dit == it["prompt"], f"{jeu} : après l'erreur, Plume ne redit pas l'histoire et la question ({dit})")
            page.wait_for_selector(".garde-appui", state="detached")
        # l'oreille rejoue la scène
        if i % 4 == 2:
            marquer(page)
            page.click(OREILLE); page.wait_for_timeout(150)
            check(rejouee(page), f"{jeu} : l'oreille n'a pas rejoué la scène")
        if jeu == "chien":
            page.wait_for_timeout(4200)
            page.screenshot(path=str(OUT / "theatre-02-chien.png"))
        page.click(f'.stage [data-t="{it["target"]}"]')
        page.wait_for_timeout(250)
        check(page.locator('.fete[data-scene="message"]').count() >= 1, f"{jeu} : la fête n'est pas discrète")
        if jeu in AVEC_EMOTION:
            try: page.wait_for_selector(".tscene.revele", timeout=3200)
            except Exception: check(False, f"{jeu} : l'émotion n'a pas paru sur la scène (l'exercice suivant est-il arrivé avant ?)")
        if jeu == "aide-noir": page.screenshot(path=str(OUT / "theatre-03-aide.png"))
        # « où va-t-il chercher ? » et la boîte : sa bulle montre ce qu'il croit (avant l'exercice suivant)
        for k, p_ in (("croyance", "pense"), ("contenu", "croit")):
            if jeu != k: continue
            try: page.wait_for_function("(p) => document.querySelector(`.tscene [data-p=\"${p}\"]`)?.getAttribute('opacity') === '1'", arg=p_, timeout=2500)
            except Exception: check(False, f"{jeu} : la bulle de ce qu'il croit n'a pas paru")
            if jeu == "croyance": page.screenshot(path=str(OUT / "theatre-04-croyance.png"))
        page.wait_for_function("(n) => window.__archipelTest.n > n", arg=i + 1, timeout=20000)
    ctx.close()

    # ---- 1 bis. La dernière question : la grande fête attend la fin de la scène ; Pico (sur la scène) n'y monte pas ----
    ctx, page = ouvrir(browser, ["glace", "chien"], exercices=2)
    for i, jeu in enumerate(["glace", "chien"]):
        it = attendre_item(page, i + 1)
        page.click(f'.stage [data-t="{it["target"]}"]')
        if i == 0: page.wait_for_function("(n) => window.__archipelTest.n > n", arg=1, timeout=20000)
    page.wait_for_selector('.fete[data-scene="finale"]', timeout=8000)
    check(page.locator(".tscene.revele").count() == 1, "dernière question : la grande fête est arrivée avant l'émotion sur la scène")
    check(page.locator(".fete .fp-hote").count() == 0, "dernière question : Pico monte dans la fête alors qu'il joue sur la scène")
    page.wait_for_timeout(900)
    page.screenshot(path=str(OUT / "theatre-07-finale.png"))
    ctx.close()

    # ---- 2. iPad en hauteur : les réponses sous la scène ----
    ctx, page = ouvrir(browser, ["glace", "aide-cour", "croyance"], vp={"width": 834, "height": 1194})
    for i, jeu in enumerate(["glace", "aide-cour", "croyance"]):
        it = attendre_item(page, i + 1)
        s = boite(page, ".tscene")
        for c in it["choices"]:
            b = page.locator(f'.stage [data-t="{c}"]').bounding_box()
            check(b["y"] >= s["y"] + s["height"] - 1, f"portrait {jeu} : une réponse chevauche la scène")
            check(b["y"] + b["height"] <= 1194 and b["width"] >= 78 and b["height"] >= 78, f"portrait {jeu} : réponse hors de l'écran ou trop petite")
        check(s["width"] >= 700, f"portrait {jeu} : la scène est petite ({s['width']:.0f} px)")
        if i == 0: page.screenshot(path=str(OUT / "theatre-05-portrait.png"))
        page.click(f'.stage [data-t="{it["target"]}"]')
        page.wait_for_function("(n) => window.__archipelTest.n > n", arg=i + 1, timeout=20000)
    ctx.close()

    # ---- 3. « Réduire les animations » : le rideau ouvert tout de suite, la fin posée d'un coup ----
    ctx, page = ouvrir(browser, ["glace", "contenu", "aide-doudou"], reduit=True)
    for i, jeu in enumerate(["glace", "contenu", "aide-doudou"]):
        it = attendre_item(page, i + 1)
        check(abs((rideau(page) or 0) - RIDEAU_OUVERT) < 0.5, f"réduit {jeu} : le rideau n'est pas ouvert tout de suite")
        page.click(f'.stage [data-t="{it["target"]}"]'); page.wait_for_timeout(120)
        if jeu == "contenu": check(page.get_attribute('.tscene [data-p="croit"]', "opacity") == "1", "réduit contenu : la bulle n'est pas posée d'un coup")
        else: check(page.locator(".tscene.revele").count() == 1, f"réduit {jeu} : l'émotion n'est pas posée d'un coup")
        if i == 0: page.screenshot(path=str(OUT / "theatre-06-reduit.png"))
        page.wait_for_function("(n) => window.__archipelTest.n > n", arg=i + 1, timeout=20000)
    ctx.close()
    browser.close()

print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
