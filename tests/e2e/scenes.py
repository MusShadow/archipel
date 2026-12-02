"""Test de bout en bout (retours de l'essai, lot E) : les scènes qu'on fait vivre au début et à la fin de chaque partie,
dans la goutte et dans les déchets (comme le volcan et le grand tri).
- La goutte : glisser le soleil vers le haut (la mer chauffe, Ploc s'envole et entre dans le nuage) ; toucher le nuage
  (il pleut, Ploc descend la rivière jusqu'à la mer) ; à la fin, la pompe (Ploc monte au château d'eau, qui se remplit)
  puis le robinet (Ploc se salit dans les égouts, ressort propre de la station d'épuration, revient dans la rivière).
- Les déchets : au début, la poubelle jusqu'au camion ; à la fin, au centre de tri, le gros bouton puis l'aimant, au
  clavier (comme avec VoiceOver) ; un seul Octave à l'écran.
- Plume aide à chaque étape (l'anneau, puis le doigt de l'imagier ; au 4e indice, l'étape se joue d'elle-même) ; les
  cibles font au moins 78 points ; en portrait ; avec « Réduire les animations » (chaque étape reste un moment à
  l'écran) ; quitter pendant la scène de la fin garde la gommette ; aucune erreur dans la page.
Les parties sont raccourcies à un ou deux exercices (__archipelTest.exercices) ; le reste des activités est testé par
livraison3.py (la goutte) et dechets.py.

Usage : python3 tests/e2e/scenes.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots8")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
PLUME = '[aria-label="Demander un indice à Plume"]'

def data(act, level):
    return {
        "version": 1, "pin": "1234", "activeId": "p1",
        "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
        "profiles": [{
            "id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 15,
            "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
            "stairs": {act: {"level": level, "up": 0, "down": 0}},
        }],
    }

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__archipelTest = { item: null, mod: null, scenes: true, exercices: %d, graine: %d, scene: null, vues: [],
    onItem(item, mod) { this.item = item; this.mod = mod; }, onScene(nom) { this.scene = nom; if (nom) this.vues.push(nom); } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
errors, vues, cibles = [], [], {}

def shot(page, name, wait=0):
    if wait: page.wait_for_timeout(wait)
    page.screenshot(path=str(OUT / f"{name}.png"))

def svg_point(page, sel, x, y):
    return page.evaluate("""([sel, x, y]) => { const s = document.querySelector(sel); const p = s.createSVGPoint(); p.x = x; p.y = y;
      const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""", [sel, x, y])

def attendre(page, js, ms=15000, quoi=""):
    try:
        page.wait_for_function(js, timeout=ms); return True
    except Exception:
        errors.append(f"délai dépassé : {quoi or js}"); return False

def scene(page):
    return page.evaluate("() => window.__archipelTest.scene")

def spoken(page):
    return page.evaluate("() => window.__spoken || []")

def piece(page, nom):
    """Une pièce de la scène, dans le repère de la scène (280 × 160) : sa boîte (x0, y0, x1, y1), son milieu (x, y), son
    opacité, et si elle est affichée."""
    return page.evaluate("""(nom) => { const g = document.querySelector(`.sl [data-p="${nom}"]`); if (!g) return null;
      const s = g.ownerSVGElement, r = g.getBoundingClientRect(), m = s.getScreenCTM().inverse();
      const a = new DOMPoint(r.left, r.top).matrixTransform(m), b = new DOMPoint(r.right, r.bottom).matrixTransform(m);
      return { x0: a.x, y0: a.y, x1: b.x, y1: b.y, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
        o: +(g.getAttribute('opacity') || 1), vu: g.style.display !== 'none' }; }""", nom)

def mesurer_cibles(page, nom):
    """Les cibles de la scène font au moins 78 points (les doigts d'un enfant de quatre ans)."""
    for c in page.evaluate("""() => Array.from(document.querySelectorAll('.sl .sc-cible')).map((g) => {
        const r = g.querySelector('.hit').getBoundingClientRect(); return { cls: g.getAttribute('class'), l: r.width, h: r.height }; })"""):
        cibles[f"{nom}:{c['cls'].split()[1]}"] = min(c["l"], c["h"])

def ouvrir(browser, act, level, exercices=1, graine=7, vp=None, reduit=False):
    ctx = browser.new_context(viewport=vp or {"width": 1180, "height": 820}, device_scale_factor=1, reduced_motion="reduce" if reduit else "no-preference")
    ctx.add_init_script(INIT % (json.dumps(json.dumps(data(act, level))), exercices, graine))
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    page.click(".kid"); page.wait_for_timeout(600)
    page.click('[data-isl="decouvertes"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click(f'[data-act="{act}"]')
    return ctx, page

def exercices(page, n_max=4):
    """Répond juste aux exercices, jusqu'à la scène de la fin."""
    for _ in range(60):
        page.wait_for_timeout(200)
        if scene(page): return True
        if page.locator('[aria-label="Continuer"]').count():
            page.click('[aria-label="Continuer"]'); page.wait_for_timeout(300); continue
        it = page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
        if it and it.get("target") and page.locator(f'.stage [data-t="{it["target"]}"]').count():
            page.click(f'.stage [data-t="{it["target"]}"]'); page.wait_for_timeout(700)
    errors.append("pas de scène de fin après les exercices"); return False

def gommette(page, nom, attendue):
    """Après la scène de la fin : la gommette (une partie d'au moins trois exercices), sinon le retour à l'île."""
    try:
        if attendue: page.wait_for_selector(".sticker-big", timeout=8000)
        else: page.wait_for_function("() => !document.querySelector('.stage')", timeout=8000)
    except Exception:
        errors.append(f"{nom} : la partie ne se termine pas après la scène de la fin")

def goutte(browser, prefix, vp=None, reduit=False, n=1):
    ctx, page = ouvrir(browser, "goutte", 1, exercices=n, graine=11, vp=vp, reduit=reduit)
    sel = ".gv svg"
    attendre(page, "() => window.__archipelTest.scene === 'goutte-nature'", quoi="la scène de la nature")
    page.wait_for_timeout(600)
    mesurer_cibles(page, f"{prefix}-nature")
    shot(page, f"{prefix}-nature-1-debut")
    # glisser le soleil vers le haut : à mi-course, la mer chauffe déjà
    page.mouse.move(*svg_point(page, sel, 262, 98)); page.mouse.down()
    for k in range(1, 11):
        page.mouse.move(*svg_point(page, sel, 262, 98 - k * 4)); page.wait_for_timeout(30)
    if not reduit:
        if (piece(page, "mer-chaude") or {"o": 0})["o"] < 0.3:
            errors.append(f"{prefix} : la mer ne chauffe pas quand le soleil monte")
        shot(page, f"{prefix}-nature-2-soleil", 100)
    for k in range(11, 22):
        page.mouse.move(*svg_point(page, sel, 262, 98 - k * 4)); page.wait_for_timeout(30)
    page.mouse.up()
    if not reduit:
        page.wait_for_timeout(1300)
        p = piece(page, "ploc")
        if not p or p["y"] > 80:
            errors.append(f"{prefix} : Ploc ne s'envole pas avec la vapeur ({p})")
        shot(page, f"{prefix}-nature-3-vapeur")
    else:
        page.wait_for_timeout(400)
        p = piece(page, "ploc")
        if not p or not p["vu"] or p["y"] > 60:
            errors.append(f"{prefix} : « Réduire les animations » : on ne voit pas Ploc monter dans le ciel ({p})")
    attendre(page, "() => !!document.querySelector('.gv-nuage:not([aria-disabled])')", quoi="le nuage à toucher")
    # Plume aide : l'anneau, puis le doigt (celui de l'imagier)
    for _ in range(3):
        page.click(PLUME); page.wait_for_timeout(150)
    if page.locator(".gv-nuage.hinted").count() != 1 or page.locator(".sl .sc-doigt img").count() != 1:
        errors.append(f"{prefix} : l'aide de Plume ne montre pas le nuage")
    shot(page, f"{prefix}-nature-4-nuage", 300)
    page.mouse.click(*svg_point(page, sel, 92, 25))
    page.wait_for_timeout(700)
    if (piece(page, "pluie") or {"o": 0})["o"] < 0.5:
        errors.append(f"{prefix} : il ne pleut pas quand on touche le nuage")
    shot(page, f"{prefix}-nature-5-pluie")
    if not reduit:
        page.wait_for_timeout(2600)
        p = piece(page, "ploc")
        if not p or not (70 < p["x"] < 215 and 95 < p["y"] < 112):
            errors.append(f"{prefix} : Ploc ne descend pas la rivière ({p})")
        shot(page, f"{prefix}-nature-6-riviere")
    attendre(page, "() => window.__archipelTest.scene === null", 20000, "la fin de la scène de la nature")
    exercices(page)
    attendre(page, "() => window.__archipelTest.scene === 'goutte-ville'", quoi="la scène de la ville")
    page.wait_for_timeout(500)
    mesurer_cibles(page, f"{prefix}-ville")
    shot(page, f"{prefix}-ville-1-debut")
    page.mouse.click(*svg_point(page, sel, 40, 103))
    if not reduit:
        page.wait_for_timeout(2300)
        shot(page, f"{prefix}-ville-2-usine")
    attendre(page, "() => !!document.querySelector('.gv-robinet:not([aria-disabled])')", 20000, "le robinet à toucher")
    if float(page.get_attribute(".gv-cuve", "height") or 0) < 10:
        errors.append(f"{prefix} : le château d'eau ne se remplit pas")
    shot(page, f"{prefix}-ville-3-chateau", 200)
    page.mouse.click(*svg_point(page, sel, 205, 81))
    if not attendre(page, "() => document.querySelector('.gv-ploc-sale')?.getAttribute('display') === 'inline'", 12000, "Ploc sale dans les égouts"):
        pass
    elif not reduit:
        page.wait_for_timeout(900)
        shot(page, f"{prefix}-ville-4-station")
    attendre(page, "() => window.__archipelTest.scene === null", 25000, "la fin de la scène de la ville")
    gommette(page, prefix, n >= 3)
    vues.extend(page.evaluate("() => window.__archipelTest.vues"))
    ctx.close()

def dechets(browser, prefix, vp=None, reduit=False, n=1):
    ctx, page = ouvrir(browser, "dechets", 1, exercices=n, graine=13, vp=vp, reduit=reduit)
    attendre(page, "() => window.__archipelTest.scene === 'dechets-camion'", quoi="la scène du camion")
    page.wait_for_selector(".drue .dbin"); page.wait_for_timeout(1600)
    shot(page, f"{prefix}-camion-1")
    b = page.locator(".dbin").bounding_box(); l = page.locator(".dlift").bounding_box()
    x0, y0 = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
    x1, y1 = l["x"] + l["width"] * 0.4, l["y"] + l["height"] * 0.6
    page.mouse.move(x0, y0); page.mouse.down()
    for k in range(1, 15):
        page.mouse.move(x0 + (x1 - x0) * k / 14, y0 + (y1 - y0) * k / 14); page.wait_for_timeout(20)
    page.mouse.up()
    page.wait_for_timeout(1000)
    shot(page, f"{prefix}-camion-2-leve")
    attendre(page, "() => window.__archipelTest.scene === null", 15000, "la fin de la scène du camion")
    exercices(page)
    attendre(page, "() => window.__archipelTest.scene === 'dechets-tri'", quoi="la scène du centre de tri")
    page.wait_for_timeout(500)
    mesurer_cibles(page, f"{prefix}-tri")
    # un seul Octave : celui du centre de tri ; l'hôte s'efface
    if page.locator(".hote.efface").count() != 1:
        errors.append(f"{prefix} : deux Octave à l'écran au centre de tri")
    shot(page, f"{prefix}-tri-1-debut")
    # au clavier, comme avec VoiceOver : le gros bouton, puis l'aimant
    page.focus(".ct-bouton"); page.keyboard.press("Enter")
    if not reduit:
        page.wait_for_timeout(2200)
        sur_tapis = [piece(page, f"objet{i}") for i in range(5)]
        if sum(1 for p in sur_tapis if p and p["vu"]) < 3:
            errors.append(f"{prefix} : les déchets ne sortent pas du tas ({sur_tapis})")
        shot(page, f"{prefix}-tri-2-tapis")
    attendre(page, "() => document.querySelector('.ct')?.dataset.etape === 'aimant'", 12000, "le tapis arrêté sous l'aimant")
    fer = [piece(page, "objet1"), piece(page, "objet2")]
    if any(not p or abs(p["y1"] - 84) > 1.5 for p in fer) or abs(fer[0]["x"] - 143) > 1.5 or abs(fer[1]["x"] - 157) > 1.5:
        errors.append(f"{prefix} : les déchets en fer ne sont pas sous les pointes de l'aimant ({fer})")
    shot(page, f"{prefix}-tri-3-aimant", 100)
    page.focus(".ct-aimant"); page.keyboard.press("Enter")
    if not reduit:
        page.wait_for_timeout(750)
        a = piece(page, "aimant")
        if not a or a["y1"] < 56:
            errors.append(f"{prefix} : l'aimant ne descend pas ({a})")
        shot(page, f"{prefix}-tri-4-clac")
        page.wait_for_timeout(1000)
        shot(page, f"{prefix}-tri-5-porte")
    attendre(page, "() => document.querySelector('.ct')?.dataset.etape === 'fin' || window.__archipelTest.scene === null", 15000, "la fin du tri")
    if not reduit:
        page.wait_for_timeout(3300)
        shot(page, f"{prefix}-tri-6-souffle")
    attendre(page, "() => window.__archipelTest.scene === null", 20000, "la fin de la scène du centre de tri")
    dits = spoken(page)
    for t in ("Clac ! L'aimant attrape", "Tout est trié, bravo !"):
        if not any(t in d for d in dits):
            errors.append(f"{prefix} : phrase non dite : {t}")
    gommette(page, prefix, n >= 3)
    vues.extend(page.evaluate("() => window.__archipelTest.vues"))
    ctx.close()

def sortie_pendant_la_fin(browser):
    """On quitte pendant la scène de la fin : les exercices sont faits, la partie compte (la gommette arrive)."""
    ctx, page = ouvrir(browser, "goutte", 1, exercices=3, graine=17)
    attendre(page, "() => window.__archipelTest.scene === 'goutte-nature'", quoi="la scène de la nature (sortie)")
    page.wait_for_timeout(400)
    for _ in range(4):
        page.click(PLUME); page.wait_for_timeout(250)   # au 4e indice, l'étape se joue d'elle-même
    attendre(page, "() => !!document.querySelector('.gv-nuage:not([aria-disabled])')", 20000, "le nuage (sortie)")
    for _ in range(4):
        page.click(PLUME); page.wait_for_timeout(250)
    attendre(page, "() => window.__archipelTest.scene === null", 25000, "la fin de la scène de la nature (sortie)")
    exercices(page)
    attendre(page, "() => window.__archipelTest.scene === 'goutte-ville'", quoi="la scène de la ville (sortie)")
    page.wait_for_timeout(500)
    page.click('[aria-label="Retour à la carte"]'); page.wait_for_timeout(300)
    page.click('.overlay button:has-text("Oui")')
    try:
        page.wait_for_selector(".sticker-big", timeout=8000)
    except Exception:
        errors.append("sortie pendant la scène de la fin : pas de gommette, alors que les exercices sont faits")
    ctx.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    goutte(browser, "goutte", n=3)
    dechets(browser, "dechets", n=3)
    goutte(browser, "goutte-portrait", vp={"width": 820, "height": 1180})
    dechets(browser, "dechets-portrait", vp={"width": 820, "height": 1180})
    goutte(browser, "goutte-reduit", reduit=True)
    dechets(browser, "dechets-reduit", reduit=True)
    sortie_pendant_la_fin(browser)
    browser.close()

print("scènes vues :", vues)
print("cibles (le plus petit côté, en points) :", {k: round(v) for k, v in sorted(cibles.items())})
for nom in ("goutte-nature", "goutte-ville", "dechets-camion", "dechets-tri"):
    if vues.count(nom) != 3:
        errors.append(f"scène {nom} vue {vues.count(nom)} fois (3 attendues)")
petites = {k: round(v) for k, v in cibles.items() if v < 78}
if petites:
    errors.append(f"cibles trop petites pour un doigt d'enfant : {petites}")
if len(cibles) < 12:
    errors.append(f"trop peu de cibles mesurées : {sorted(cibles)}")
if errors:
    print("ERREURS :")
    for e in errors: print(" -", e)
    sys.exit(1)
print("OK")
