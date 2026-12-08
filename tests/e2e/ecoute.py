"""Test de bout en bout (retours de l'essai, lot F) : « répondre après la question », réglage du parent pour chaque enfant.
- Dans l'espace parent (Réglages), « Écoute de … » : « À tout moment » (par défaut) ou « Après la question » ; le choix
  est gardé dans le profil de cet enfant seulement.
- Avec « Après la question » : pendant que Plume pose la question, les réponses sont pâles et un appui ne répond pas
  (l'oreille s'éclaire) ; dès que Plume a fini, elles s'éveillent et répondent ; la réécoute (l'oreille) ne les rendort
  pas ; un indice les éveille ; un doigt posé pendant la question et levé après ne répond pas ; au clavier aussi.
- Sans le réglage : aucune attente. Avec « Réduire les animations » : même chose, sans animation.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/ecoute.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots9")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
OREILLE = '[aria-label="Réécouter la consigne"]'
PLUME = '[aria-label="Demander un indice à Plume"]'

def profil(pid, nom, attendre):
    p = {"id": pid, "name": nom, "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 25,
         "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
         "stairs": {"lis": {"level": 1, "up": 0, "down": 0}}}
    if attendre: p["attendreConsigne"] = True
    return p

def data(attendre=True):
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [profil("p1", "Lou", attendre), profil("p2", "Élio", False)]}

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: 6, graine: 5, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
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

def ouvrir(browser, attendre=True, duree=1600, reduit=False, vp=None):
    ctx = browser.new_context(viewport=vp or {"width": 1180, "height": 820}, device_scale_factor=1, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    # données posées par la page elle-même (pas par le contexte) : une autre page du contexte relit ce qui est gardé
    page.add_init_script(INIT % (json.dumps(json.dumps(data(attendre))), duree))
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page

def lancer_lis(page, qui="Lou"):
    page.click(f'.kid:has-text("{qui}")'); page.wait_for_timeout(600)
    page.click('[data-isl="mots"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click('[data-act="lis"]')
    page.wait_for_function("() => window.__archipelTest.item && document.querySelector('.stage [data-t]')", timeout=15000)
    page.wait_for_selector(".garde-appui", state="detached")  # la garde des 400 ms d'un nouvel écran prendrait l'appui

def item(page):
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")

def en_ecoute(page):
    return page.evaluate("() => document.querySelector('.stage').classList.contains('ecoute')")

def opacite(page, sel):
    return page.evaluate("(sel) => +getComputedStyle(document.querySelector(sel)).opacity", sel)

def taille(page, sel):
    return page.evaluate("(sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.width, r.height]; }", sel)

def mauvaise(it):
    return next(c for c in it["choices"] if c != it["target"])

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])

    # ---- 1. Le réglage dans l'espace parent : pour chaque enfant ----
    ctx, page = ouvrir(browser, attendre=False)
    page.wait_for_timeout(500)
    box = page.locator(".lockbtn").bounding_box()
    page.mouse.move(box["x"] + 20, box["y"] + 20)
    page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
    for d in "1234":
        page.click(f'.pin button:text-is("{d}")')
    page.wait_for_timeout(400)
    page.click('.p-tab:text-is("Réglages")'); page.wait_for_timeout(300)
    carte = page.locator('.p-card:has(h2:text-is("Écoute de Lou"))')
    check(carte.count() == 1, "pas de carte « Écoute de Lou » dans les réglages")
    check(carte.locator('.opt.on').inner_text() == "À tout moment", "le réglage n'est pas « À tout moment » par défaut")
    carte.scroll_into_view_if_needed()
    page.screenshot(path=str(OUT / "ecoute-01-reglage.png"))
    carte.locator('.opt:text-is("Après la question")').click(); page.wait_for_timeout(200)
    d = page.evaluate("() => JSON.parse(localStorage.getItem('archipel2.donnees'))")
    check(d["profiles"][0].get("attendreConsigne") is True, "le choix n'est pas gardé dans le profil de Lou")
    check(not d["profiles"][1].get("attendreConsigne"), "le choix a changé le profil d'Élio")
    page.screenshot(path=str(OUT / "ecoute-02-reglage-apres.png"))
    # l'autre enfant : son propre réglage
    page.click('.kidchip:has-text("Élio")'); page.wait_for_timeout(300)
    check(page.locator('.p-card:has(h2:text-is("Écoute d\'Élio")) .opt.on').inner_text() == "À tout moment", "le réglage d'Élio n'est pas le sien (ou le titre n'est pas « Écoute d'Élio »)")
    # (relire les données gardées à la réouverture : voir tests/retours-essai-f.test.ts, normalize)
    ctx.close()

    # ---- 2. Avec « Après la question » : les réponses attendent la fin de la question ----
    ctx, page = ouvrir(browser, attendre=True, duree=3000)
    lancer_lis(page)
    it = item(page)
    bonne, autre = f'.stage [data-t="{it["target"]}"]', f'.stage [data-t="{mauvaise(it)}"]'
    check(en_ecoute(page), "les réponses ne sont pas endormies pendant la question")
    check(opacite(page, bonne) < 0.7, f"les réponses ne sont pas pâles pendant la question ({opacite(page, bonne)})")
    w, h_ = taille(page, bonne)
    check(w >= 78 and h_ >= 78, f"réponse trop petite ({w}×{h_})")
    page.screenshot(path=str(OUT / "ecoute-03-pendant-la-question.png"))
    # l'oreille est éclairée tant que Plume pose la question ; un appui trop tôt : rien ne se passe
    check(page.evaluate(f"() => document.querySelector('{OREILLE}').classList.contains('oreille-ecoute')"), "l'oreille n'est pas éclairée pendant la question")
    page.click(bonne, force=True)
    page.wait_for_timeout(80)
    page.screenshot(path=str(OUT / "ecoute-04-appui-trop-tot.png"))
    page.wait_for_timeout(150)
    check(item(page) == it and page.locator(".stage .right").count() == 0, "un appui pendant la question a répondu")
    # l'oreille pendant la question ne la recommence pas ; Plume pendant la question ne donne pas d'indice
    n0 = len(page.evaluate("() => window.__spoken || []"))
    page.click(OREILLE); page.wait_for_timeout(120)
    page.click(PLUME); page.wait_for_timeout(120)
    check(len(page.evaluate("() => window.__spoken || []")) == n0, f"l'oreille ou Plume pendant la question ont fait parler : {page.evaluate('() => window.__spoken')[n0:]}")
    check(en_ecoute(page), "l'oreille ou Plume pendant la question ont éveillé les réponses")
    # au clavier aussi (Entrée sur une réponse)
    page.focus(autre); page.keyboard.press("Enter"); page.wait_for_timeout(150)
    check(item(page) == it and not any("Regarde bien" in s for s in page.evaluate("() => window.__spoken || []")), "Entrée pendant la question a répondu")
    # la question finie : les réponses s'éveillent (en douceur)
    page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000)
    page.wait_for_timeout(450)
    check(opacite(page, bonne) > 0.95, f"les réponses ne se sont pas éveillées ({opacite(page, bonne)})")
    check(not page.evaluate(f"() => document.querySelector('{OREILLE}').classList.contains('oreille-ecoute')"), "l'oreille reste éclairée après la question")
    page.screenshot(path=str(OUT / "ecoute-05-apres-la-question.png"))
    # elles répondent : une mauvaise réponse
    page.click(autre); page.wait_for_timeout(200)
    check(any("Regarde bien" in s for s in page.evaluate("() => window.__spoken || []")), "une réponse après la question ne répond pas")
    # la réécoute ne les rendort pas
    page.wait_for_timeout(1700)
    page.click(OREILLE); page.wait_for_timeout(150)
    check(not en_ecoute(page), "la réécoute (l'oreille) rendort les réponses")
    page.click(bonne); page.wait_for_timeout(200)
    check(page.locator(".stage .right").count() == 1, "la bonne réponse pendant la réécoute ne répond pas")
    # l'exercice suivant : la question endort à nouveau les réponses
    page.wait_for_function("() => window.__archipelTest.n >= 2 && document.querySelector('.stage [data-t]') && !document.querySelector('.stage .right')", timeout=20000)
    page.wait_for_timeout(150)
    check(en_ecoute(page), "l'exercice suivant n'attend pas la fin de la question")
    it2 = item(page)
    # un doigt posé pendant la question et levé après : pas de réponse
    b2 = page.locator(f'.stage [data-t="{it2["target"]}"]').bounding_box()
    page.mouse.move(b2["x"] + b2["width"] / 2, b2["y"] + b2["height"] / 2)
    page.mouse.down()
    page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000)
    page.mouse.up(); page.wait_for_timeout(200)
    check(page.locator(".stage .right").count() == 0 and item(page) == it2, "un doigt posé pendant la question et levé après a répondu")
    ctx.close()
    # une voix qui ne dit jamais qu'elle a fini : les réponses s'éveillent quand même
    ctx, page = ouvrir(browser, attendre=True, duree=600000)
    lancer_lis(page)
    check(en_ecoute(page), "pas d'attente avec une voix qui ne finit pas")
    page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=20000)
    ctx.close()

    # ---- 3. Sans le réglage : aucune attente ----
    ctx, page = ouvrir(browser, attendre=False, duree=1600)
    lancer_lis(page)
    it = item(page)
    check(not en_ecoute(page), "les réponses attendent alors que le réglage est « À tout moment »")
    page.click(f'.stage [data-t="{it["target"]}"]'); page.wait_for_timeout(200)
    check(page.locator(".stage .right").count() == 1, "sans le réglage, la réponse pendant la question ne répond pas")
    ctx.close()

    # ---- 4. « Réduire les animations », en portrait : même attente ----
    ctx, page = ouvrir(browser, attendre=True, duree=1600, reduit=True, vp={"width": 834, "height": 1194})
    lancer_lis(page)
    it = item(page)
    check(en_ecoute(page), "pas d'attente avec « Réduire les animations »")
    page.screenshot(path=str(OUT / "ecoute-06-portrait-reduit.png"))
    page.click(f'.stage [data-t="{it["target"]}"]', force=True); page.wait_for_timeout(150)
    check(page.locator(".stage .right").count() == 0, "« Réduire les animations » : un appui pendant la question a répondu")
    page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000)
    check(opacite(page, f'.stage [data-t="{it["target"]}"]') > 0.95, "« Réduire les animations » : les réponses ne s'éveillent pas tout de suite")
    page.click(f'.stage [data-t="{it["target"]}"]'); page.wait_for_timeout(200)
    check(page.locator(".stage .right").count() == 1, "« Réduire les animations » : la réponse après la question ne répond pas")
    ctx.close()
    browser.close()

print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
