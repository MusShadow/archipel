"""Test de bout en bout (validation finale de la livraison 6) : « Dessine pas à pas » attend tous les traits d'une étape.
- le lapin, au doigt : un œil, puis Plume attend l'autre (même après trois secondes et demie : « Continue… ») ; le guide de
  l'œil déjà fait s'efface, celui de l'autre reste ; le deuxième œil fait passer à la suite ;
- la bouche avant le nez : on attend le nez ; le nez fait passer à la suite ;
- un œil repassé ne compte pas pour deux ; « Effacer mon dernier trait » remet le guide ;
- la bouche dessinée trop haut, puis repassée à sa place : on attend toujours le nez ;
- l'œil du poisson fait comme un vrai œil (un grand rond, puis la pupille) : le rond s'efface, l'étape passe ;
- un trait fait en petits bouts : « Continue… » une fois par étape, jamais plus, et l'étape finit ;
- « Effacer mon dernier trait » touché juste après une étape réussie : le dessin garde son trait ;
- « Réduire les animations » : le crayon de Kiki ne glisse pas, chaque trait apparaît entier, l'un après l'autre ;
- aux trois niveaux, tout le dessin se fait, ses traits dans l'ordre inverse du modèle ;
- en paysage et en portrait (iPad mini) : un trait de 10 unités fait 45 px au moins sur la planche.
La voix de l'appareil est simulée.

Usage : python3 tests/e2e/dessins.py [dist/index.html] [dossier_captures]
"""
import math, os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-dessins")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
errors, vus = [], []

def check(cond, msg):
    vus.append(msg)
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)
    return cond

def data(niveau):
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0,
                          "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
                          "stairs": {"dessin": {"level": niveau, "up": 0, "down": 0}}}]}
INIT = """
(() => {
  localStorage.setItem('archipel2.donnees', %s);
  window.__archipelTest = { polys: null, step: -1, ready: false,
    onDrawStep(polys, id, i) { this.polys = polys; this.step = i; this.ready = false; }, onDrawReady() { this.ready = true; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""

def ouvrir(browser, niveau, dessin, vp, mouvement="no-preference"):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion=mouvement)
    page = ctx.new_page()
    page.add_init_script(INIT % json.dumps(json.dumps(data(niveau))))
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.goto(PAGE.as_uri()); page.wait_for_timeout(400)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(500)
    page.click('[data-isl="atelier"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click('[data-act="dessin"]'); page.wait_for_selector(f'[data-draw="{dessin}"]'); page.wait_for_timeout(450)
    page.click(f'[data-draw="{dessin}"]')
    page.wait_for_selector(".board")
    return ctx, page

def pret(page, etape=None):
    page.wait_for_function("(e) => document.querySelector('[data-done]') || (window.__archipelTest.ready && (e === null || window.__archipelTest.step === e))", arg=etape, timeout=30000)
    return page.evaluate("() => window.__archipelTest.step")

def point(page, x, y):
    b = page.locator(".board .ov").bounding_box()
    return b["x"] + x / 100 * b["width"], b["y"] + y / 100 * b["height"]

def trait(page, pts):
    page.mouse.move(*point(page, *pts[0])); page.mouse.down()
    for p in pts[1:]: page.mouse.move(*point(page, *p))
    page.mouse.up(); page.wait_for_timeout(80)

def tache(page, x, y, r=1.6):
    """Un œil, comme un enfant le fait : un petit rond gribouillé."""
    trait(page, [(x + r * dx, y + r * dy) for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 0), (0, 0))])

def morceau(page, i, dec=(0.6, -0.5)):
    """Le trait i de l'étape, un peu à côté du modèle."""
    poly = page.evaluate("(i) => window.__archipelTest.polys[i][0]", i)
    if len(poly) == 1: tache(page, poly[0][0] + dec[0], poly[0][1] + dec[1])
    else: trait(page, [(x + dec[0], y + dec[1]) for x, y in poly])

def etape(page): return page.evaluate("() => window.__archipelTest.step")
def dits(page): return page.evaluate("() => window.__spoken || []")
def nb(page): return page.evaluate("() => window.__archipelTest.polys.length")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Le lapin, niveau 1 (le guide reste affiché), en paysage ----------
    ctx, page = ouvrir(browser, 1, "lapin", {"width": 1180, "height": 820})
    for e in range(3):
        pret(page, e)
        for i in range(nb(page)): morceau(page, i)
    check(pret(page, 3) == 3, "la tête et les deux oreilles sont faites : on passe aux yeux")
    check(page.locator(".board .guide .target").count() == 2, "le guide montre les deux yeux")
    morceau(page, 0)
    page.wait_for_timeout(700)
    check(etape(page) == 3, "un œil dessiné : l'étape attend l'autre")
    check(page.locator(".board .guide .target").count() == 1, "le guide de l'œil fait s'efface, celui de l'autre reste")
    page.screenshot(path=str(OUT / "lapin-un-oeil-paysage.png"))
    morceau(page, 0, (-0.8, 0.6))
    page.wait_for_timeout(500)
    check(etape(page) == 3, "le même œil repassé : l'étape attend toujours l'autre")
    page.wait_for_timeout(3300)
    check(etape(page) == 3 and any("il manque encore un morceau" in t for t in dits(page)), "Plume dit qu'il manque un morceau")
    morceau(page, 1)
    check(pret(page, 4) == 4, "le deuxième œil fait passer au nez et à la bouche")
    morceau(page, 1)
    page.wait_for_timeout(700)
    check(etape(page) == 4, "la bouche d'abord : l'étape attend le nez")
    check(page.locator(".board .guide .target").count() == 1 and page.locator(".board .guide path").count() == 0, "il ne reste que le nez à suivre")
    page.click('[aria-label="Effacer mon dernier trait"]'); page.wait_for_timeout(200)
    check(page.locator(".board .guide path").count() == 1, "la bouche effacée : son guide revient")
    morceau(page, 1, (0, -4)); page.wait_for_timeout(300)
    morceau(page, 1, (0, 0.5)); page.wait_for_timeout(900)
    check(etape(page) == 4 and page.locator(".board .guide .target").count() == 1, "la bouche trop haut, puis repassée à sa place : l'étape attend toujours le nez")
    page.screenshot(path=str(OUT / "lapin-bouche-avant-nez-paysage.png"))
    morceau(page, 0)
    check(pret(page, 5) == 5, "le nez fait passer aux moustaches")
    ctx.close()

    # ---------- L'œil du poisson, comme un vrai œil ; « Effacer » juste après une étape ----------
    ENCRE = "() => { const c = document.querySelectorAll('.board canvas')[1], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }"
    ctx, page = ouvrir(browser, 1, "poisson", {"width": 1180, "height": 820})
    pret(page, 0)
    # le corps du poisson en trois bouts, quatre secondes et demie entre chacun
    corps = page.evaluate("() => window.__archipelTest.polys[0][0]"); k = len(corps) // 3
    for b in (corps[:k + 1], corps[k:2 * k + 1]): trait(page, b); page.wait_for_timeout(4500)
    check(etape(page) == 0 and sum("il manque encore un morceau" in t for t in dits(page)) == 1, f"le trait en petits bouts : Plume dit de continuer une seule fois ({[t for t in dits(page) if 'morceau' in t]})")
    trait(page, corps[2 * k:])
    page.click('[aria-label="Effacer mon dernier trait"]'); pret(page, 1)
    check(page.evaluate(ENCRE) > 2000, "« Effacer » juste après une étape réussie : le corps du poisson reste")
    morceau(page, 0); pret(page, 2)
    x, y = page.evaluate("() => window.__archipelTest.polys[0][0][0]")
    trait(page, [(x + 10 * math.sin(k * 0.1571), y - 10 * math.cos(k * 0.1571)) for k in range(41)]); page.wait_for_timeout(400)
    check(etape(page) == 2 and page.locator(".board .guide .target").count() == 1, "un grand rond autour de l'œil : le point reste à faire, son guide aussi")
    tache(page, x, y, 1.2)
    check(pret(page, 3) == 3, "la pupille au milieu : l'étape passe à la nageoire")
    ctx.close()

    # ---------- « Réduire les animations » ----------
    ctx, page = ouvrir(browser, 1, "soleil", {"width": 1180, "height": 820}, "reduce")
    for e in range(3): pret(page, e); morceau(page, 0)
    page.wait_for_function("() => window.__archipelTest.step === 3 && document.querySelectorAll('.board .demo path').length === 2", timeout=30000)
    vus_demo = set()
    for _ in range(30):
        vus_demo.add(page.evaluate("() => { const g = document.querySelector('.board .demo'); if (!g) return 'rien'; const l = [...g.querySelectorAll('path')]; return l.filter((x) => x.style.visibility !== 'hidden').length + ' trait(s), ' + l.filter((x) => x.style.strokeDashoffset).length + ' qui se dessinent, crayon : ' + g.querySelectorAll('circle').length; }"))
        page.wait_for_timeout(50)
    check(not any("crayon : 1" in v or not v.endswith("0") for v in vus_demo) and not any(" 1 qui" in v or " 2 qui" in v for v in vus_demo) and any(v.startswith("1 trait") for v in vus_demo) and any(v.startswith("2 trait") for v in vus_demo),
          f"« Réduire les animations » : les deux rayons apparaissent entiers, l'un après l'autre ({sorted(vus_demo)})")
    ctx.close()

    # ---------- Tout le dessin, les traits à l'envers de l'ordre du modèle, aux trois niveaux ----------
    for niveau, dessin, vp in ((2, "chat", {"width": 1133, "height": 744}), (3, "escargot", {"width": 744, "height": 1133}), (3, "lapin", {"width": 744, "height": 1133})):
        ctx, page = ouvrir(browser, niveau, dessin, vp)
        trop_tot, n = [], 0
        for _ in range(12):
            e = pret(page)
            if page.locator("[data-done]").count(): break
            k = nb(page); n += 1
            if n == 1:
                cote = page.locator(".board .ov").bounding_box()["width"] / 10
                check(cote >= 45, f"{dessin} ({vp['width']} × {vp['height']}) : dix unités font {cote:.0f} px sur la planche")
            for j, i in enumerate(reversed(range(k))):
                morceau(page, i)
                if j < k - 1:
                    page.wait_for_timeout(250)
                    if etape(page) != e or not page.evaluate("() => window.__archipelTest.ready"): trop_tot.append((e + 1, i + 1))
            page.evaluate("() => { window.__archipelTest.ready = false; }")
        check(page.locator("[data-done]").count() == 1, f"{dessin}, niveau {niveau} : tout le dessin se fait ({n} étapes), ses traits dans l'ordre inverse")
        check(not trop_tot, f"{dessin}, niveau {niveau} : aucune étape ne finit trop tôt {trop_tot or ''}")
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / f"{dessin}-fini-niveau{niveau}.png"))
        ctx.close()
    browser.close()

print(f"\n{len(vus) - len([e for e in errors if e in vus])} / {len(vus)} vérifications réussies")
for e in errors: print(e)
sys.exit(1 if errors else 0)
