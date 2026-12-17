"""Test de bout en bout (retours de l'essai sur l'iPad, lot G) : l'intrus du volcan, touché au doigt.
Sur l'iPad, « on ne peut pas cliquer sur la glace » : la glace (et le chocolat) est posée au bord du cratère, entre le
nuage de cendres et le cratère, deux parties du volcan (de mauvaises réponses). Comme sur l'iPad Pro 11 (paysage
1194 × 834, portrait 834 × 1194), avec un doigt (des événements tactiles, pas la souris) :
- un doigt au milieu du dessin : c'est l'intrus ;
- même quand le navigateur ne fabrique pas de « clic » après l'appui (Safari peut ne pas le faire) : le doigt suffit ;
- un doigt un peu à côté du dessin (21 points de plus, environ 4 mm sur l'iPad, en haut, en bas, à gauche, à droite,
  quand c'est encore dans la scène) : c'est encore l'intrus, pas le nuage ni le cratère ;
- un doigt sur la poche de magma, loin de l'intrus : Plume explique que c'est une partie du volcan ;
- au clavier, l'intrus reste un bouton : Entrée le trouve ;
- un autre doigt posé ailleurs (la main qui tient l'iPad) n'empêche pas de toucher la glace ;
- « Répondre après la question » : un doigt posé pendant la question et levé après ne répond pas ; le suivant, oui.
Les dix intrus en paysage ; la glace et le chocolat aussi en portrait, avec le doigt au milieu sans clic, au clavier.

Usage : python3 tests/e2e/intrus.py [dist/index.html]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
DOIGT = 21  # points autour du dessin (environ 4 mm sur l'iPad Pro 11)
# les dix intrus (src/activities/volcan.ts, INTRUS) ; la glace et le chocolat, au bord du cratère, sous le nuage
TOUS = ["poisson", "grenouille", "bonhomme", "manchot", "glace", "chocolat", "nounours", "glacon", "canard", "ballon"]
CRATERE = ["glace", "chocolat"]

def data(attendre):
    p = {"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 15,
         "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
         "stairs": {"volcan": {"level": 1, "up": 0, "down": 0}}}
    if attendre: p["attendreConsigne"] = True
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [p]}

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { scenes: false, intrus: [%s], item: null, n: 0, onItem(item) { this.item = item; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  // Safari peut ne pas fabriquer le « clic » qui suit un appui du doigt : ici, ce clic-là n'arrive jamais à l'appli.
  if (%s) window.addEventListener('click', (e) => { if (e.isTrusted && e.pointerType === 'touch') { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();
"""

errors, vus = [], []
def check(cond, msg):
    vus.append(msg)
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)

def ouvrir(browser, vp, intrus, sans_clic=False, attendre=False):
    ctx = browser.new_context(viewport=vp, device_scale_factor=2, has_touch=True)
    ctx.add_init_script(INIT % (json.dumps(json.dumps(data(attendre))), 1500 if attendre else 20, json.dumps(intrus), "true" if sans_clic else "false"))
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(PAGE.as_uri())
    page.wait_for_timeout(500)
    page.click(".kid"); page.wait_for_timeout(600)
    page.click('[data-isl="decouvertes"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click('[data-act="volcan"]'); page.wait_for_timeout(500)
    for _ in range(4):  # la présentation du chapitre (une fois par partie)
        if page.locator('[aria-label="Continuer"]').count(): page.click('[aria-label="Continuer"]'); page.wait_for_timeout(350)
    page.wait_for_selector('.vv [data-t="intrus"]', timeout=6000)
    page.wait_for_timeout(450)  # la garde des doubles appuis (400 ms) est passée
    it = page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
    if not it or it.get("intrus") != intrus:
        errors.append(f"{intrus} : la question n'est pas cet intrus ({it and it.get('intrus')})")
    return ctx, page, it

def dessin(page):
    """La boîte du dessin de l'intrus, à l'écran."""
    return page.evaluate("() => { const r = document.querySelector('.vv .vintrus-im').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }")

def svg_point(page, x, y):
    return page.evaluate("""([x, y]) => { const s = document.querySelector('.vv svg'); const p = s.createSVGPoint(); p.x = x; p.y = y;
      const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""", [x, y])

def doigt(ctx, page, x, y, pose=None):
    """Un doigt (une surface de contact, pas un point) posé en (x, y), puis levé ; pose() se joue pendant qu'il est posé."""
    cdp = ctx.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "radiusX": 12, "radiusY": 12, "force": 1}]})
    if pose: pose()
    else: page.wait_for_timeout(90)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(500)

def deux_doigts(ctx, page, repos, tape):
    """Un doigt reste posé (repos) pendant qu'un autre touche (tape), puis se lève à son tour."""
    cdp = ctx.new_cdp_session(page)
    p1 = {"x": repos[0], "y": repos[1], "radiusX": 12, "radiusY": 12, "force": 1, "id": 1}
    p2 = {"x": tape[0], "y": tape[1], "radiusX": 12, "radiusY": 12, "force": 1, "id": 2}
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [p1]})
    page.wait_for_timeout(150)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [p1, p2]})
    page.wait_for_timeout(90)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [p1]})  # le second doigt se lève
    page.wait_for_timeout(400)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(300)

def dit(page, s0):
    return page.evaluate("() => window.__spoken || []")[s0:]

def resultat(page, it, s0):
    """« intrus » si Plume a dit la bonne réponse ; sinon la partie dont elle a parlé ; sinon None."""
    d = dit(page, s0)
    if any(t.startswith(it["win"]) for t in d): return "intrus"
    for k, t in it["retry"].items():
        if t in d: return k
    return None

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True)
    for nom_vp, vp in [("paysage", {"width": 1194, "height": 834}), ("portrait", {"width": 834, "height": 1194})]:
        for intrus in (TOUS if nom_vp == "paysage" else CRATERE):
            pre = f"{nom_vp}, {intrus}"
            # au milieu du dessin, puis la même chose quand le navigateur ne fabrique pas de clic
            for sans_clic in ((False, True) if intrus in CRATERE else (True,)):
                ctx, page, it = ouvrir(browser, vp, intrus, sans_clic=sans_clic)
                x, y, l, h = dessin(page)
                s0 = len(dit(page, 0))
                doigt(ctx, page, x + l / 2, y + h / 2)
                r = resultat(page, it, s0)
                check(r == "intrus", f"{pre} : un doigt au milieu du dessin{' (sans clic après l’appui)' if sans_clic else ''} → {r}")
                ctx.close()
            # un peu à côté du dessin : encore l'intrus
            for cote in ["en haut", "en bas", "à gauche", "à droite"]:
                ctx, page, it = ouvrir(browser, vp, intrus)
                x, y, l, h = dessin(page)
                px, py = {"en haut": (x + l / 2, y - DOIGT), "en bas": (x + l / 2, y + h + DOIGT),
                          "à gauche": (x - DOIGT, y + h / 2), "à droite": (x + l + DOIGT, y + h / 2)}[cote]
                vx, vy, vl, vh = page.evaluate("() => { const r = document.querySelector('.vv').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }")
                if not (vx + 4 < px < vx + vl - 4 and vy + 4 < py < vy + vh - 4):
                    ctx.close(); continue  # hors de la scène (le canard et le ballon, tout en haut du ciel)
                s0 = len(dit(page, 0))
                doigt(ctx, page, px, py)
                r = resultat(page, it, s0)
                check(r == "intrus", f"{pre} : un doigt {DOIGT} points {cote} du dessin → {r}")
                ctx.close()
            # loin de l'intrus, la poche de magma : une partie du volcan, avec son explication
            ctx, page, it = ouvrir(browser, vp, intrus)
            s0 = len(dit(page, 0))
            doigt(ctx, page, *svg_point(page, 150, 139))
            r = resultat(page, it, s0)
            check(r == "chambre", f"{pre} : un doigt sur la poche de magma → {r}")
            ctx.close()
            if intrus not in CRATERE: continue
            # au clavier : l'intrus est un bouton
            ctx, page, it = ouvrir(browser, vp, intrus)
            s0 = len(dit(page, 0))
            page.focus('.vv [data-t="intrus"]'); page.keyboard.press("Enter"); page.wait_for_timeout(400)
            r = resultat(page, it, s0)
            check(r == "intrus", f"{pre} : au clavier (Entrée) → {r}")
            ctx.close()
        # un doigt posé sur la mer (la main qui tient l'iPad), un autre touche la glace
        ctx, page, it = ouvrir(browser, vp, "glace")
        x, y, l, h = dessin(page)
        s0 = len(dit(page, 0))
        deux_doigts(ctx, page, svg_point(page, 268, 112), (x + l / 2, y + h / 2))
        r = resultat(page, it, s0)
        check(r == "intrus", f"{nom_vp} : un doigt posé sur la mer, un autre sur la glace → {r}")
        ctx.close()
        # « Répondre après la question » : un doigt posé pendant la question et levé après ne répond pas
        ctx, page, it = ouvrir(browser, vp, "glace", attendre=True)
        page.wait_for_selector(".stage.ecoute", timeout=3000)
        x, y, l, h = dessin(page)
        s0 = len(dit(page, 0))
        def attendre_fin():
            page.wait_for_selector(".stage.ecoute", state="detached", timeout=6000)
            page.wait_for_timeout(150)
        doigt(ctx, page, x + l / 2, y + h / 2, pose=attendre_fin)
        r = resultat(page, it, s0)
        check(r is None and not page.locator(".vv.fini").count(), f"{nom_vp} : « Répondre après la question », doigt posé pendant la question, levé après → {r}")
        s1 = len(dit(page, 0))
        doigt(ctx, page, x + l / 2, y + h / 2)
        r = resultat(page, it, s1)
        check(r == "intrus", f"{nom_vp} : « Répondre après la question », doigt posé après la question → {r}")
        ctx.close()
    browser.close()

print(f"{len(vus) - len(errors)} vérifications sur {len(vus)}")
if errors:
    print("ERREURS :")
    for e in errors: print(" -", e)
    sys.exit(1)
print("OK")
