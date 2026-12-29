"""Test de bout en bout (livraison 3, refait aux lots D et D bis) : île des Découvertes, « le volcan d'Octave », les six
niveaux. Chaque partie commence par sa scène : Octave enfile sa combinaison, puis l'enfant réveille le volcan (le magma
monté au doigt, ou en touchant la poche ; une fois avec l'aide de Plume et sa flèche) ; et se termine par la sienne : le
soleil glissé dans le ciel, la lave refroidit (une fois avec les pointillés). Entre les deux : toucher les parties de la
coupe vivante (elles réagissent), les questions, une erreur expliquée et un indice par manche, gommette ; un seul
Octave à l'écran ; format portrait pour un niveau.

Usage : python3 tests/e2e/volcan.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots5")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)

def data(level):
    return {
        "version": 1, "pin": "1234", "activeId": "p1",
        "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
        "profiles": [{
            "id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 15,
            "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
            "stairs": {"volcan": {"level": level, "up": 0, "down": 0}},
        }],
    }

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__archipelTest = { item: null, mod: null, scenes: true, scene: null, vues: [], onItem(item, mod) { this.item = item; this.mod = mod; },
    onScene(nom) { this.scene = nom; if (nom) this.vues.push(nom); } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""

# Hasard rejouable : Math.random suit une graine fixe par contexte (mulberry32), pour que chaque passage voie
# les mêmes exercices (le test ne dépend plus de la chance pour rencontrer les huit types d'exercices).
GRAINE = """
(() => {
  let s = %d >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();
"""

errors, kinds, shots, eveils, fins = [], {}, set(), set(), set()
# lot F : les questions jouées sur la coupe du volcan (Octave y est : l'hôte du coin s'efface)
COUPE = ("partie", "intrus", "outil", "erreur")
erreurs_vues, outils_glisses = set(), [0]

def shot(page, name, wait=250):
    page.wait_for_timeout(wait)
    page.screenshot(path=str(OUT / f"{name}.png"))

def item(page):
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")

def spoken(page):
    return page.evaluate("() => window.__spoken || []")

# Points du repère de la coupe vivante (280 × 160 ; la cheminée au milieu, x = 150), en points de l'écran.
ZONES = {"chambre": (150, 139), "cheminee": (150, 90), "cratere": (150, 43), "coulee": (196, 75), "cendres": (150, 14)}
def part_point(page, t):
    """Point à toucher pour une partie du volcan : au milieu de sa zone de toucher."""
    return svg_point(page, *ZONES[t])

def svg_point(page, x, y):
    return page.evaluate("""([x, y]) => { const s = document.querySelector('.vv svg'); const p = s.createSVGPoint(); p.x = x; p.y = y;
      const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""", [x, y])

def glisser_soleil(page):
    """Faire passer les jours : le soleil glisse dans le ciel, de gauche à droite."""
    import math
    page.mouse.move(*svg_point(page, 24, 30)); page.mouse.down()
    for k in range(1, 25):
        t = k / 24
        page.mouse.move(*svg_point(page, 24 + 232 * t, 30 - 16 * math.sin(math.pi * t))); page.wait_for_timeout(25)
    page.mouse.up()

def raise_magma(page, mode):
    if mode == "doigt":
        x0, y0 = svg_point(page, 150, 140)
        page.mouse.move(x0, y0); page.mouse.down()
        for k in range(1, 15):
            x, y = svg_point(page, 150 + (3 if k % 2 else -3), 140 - k * 7)
            page.mouse.move(x, y); page.wait_for_timeout(20)
        page.mouse.up()
    else:
        x0, y0 = svg_point(page, 150, 140)
        for _ in range(8):
            page.mouse.click(x0, y0); page.wait_for_timeout(60)
            if page.locator(".veruption").count(): break

def scene(page):
    return page.evaluate("() => window.__archipelTest.scene")

def attendre_fin_scene(page, nom, ms=9000):
    t = 0
    while scene(page) == nom and t < ms:
        page.wait_for_timeout(100); t += 100
    if scene(page) == nom:
        errors.append(f"la scène {nom} ne se termine pas")

def jouer_eveil(page, prefix, mode, aide):
    """La scène du début : Octave enfile sa combinaison (la marionnette), puis l'enfant réveille le volcan."""
    if page.locator(".scene-partie .vintro-scene svg").count() != 1:
        errors.append(f"{prefix} : pas de marionnette d'Octave au début de la partie")
    if page.locator(".hote.efface").count() != 1:
        errors.append(f"{prefix} : l'hôte du coin reste à l'écran pendant la marionnette d'Octave")
    # la marionnette finit sur Octave prêt (sa combinaison et son casque), avant que la coupe du volcan arrive
    pret, t = False, 0
    while not pret and t < 4500 and page.locator(".vintro-scene").count():
        pret = page.evaluate("() => { const e = document.querySelector('.vintro-scene [data-p=\"pret\"]'); return !!e && Number(e.getAttribute('opacity')) >= 0.95; }")
        if pret and "eveil-marionnette" not in shots:
            shots.add("eveil-marionnette"); shot(page, f"{prefix}-eveil-marionnette", 0)
        page.wait_for_timeout(100); t += 100
    if not pret:
        errors.append(f"{prefix} : la marionnette ne finit pas sur Octave prêt")
    page.wait_for_selector(".scene-partie .vv", timeout=4000)
    page.wait_for_timeout(300)
    if aide:
        for _ in range(3):
            page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(150)
        if page.locator(".vv .varrow").count() != 1:
            errors.append(f"{prefix} : pas de flèche à l'indice 3 du magma")
        shot(page, f"{prefix}-eveil-indice", 100)
    raise_magma(page, mode)
    page.wait_for_timeout(500)
    if page.locator(".veruption").count() == 0:
        errors.append(f"{prefix} : le magma n'est pas arrivé au cratère ({mode})")
        return
    if "eruption" not in shots:
        shots.add("eruption"); shot(page, f"{prefix}-eruption", 400)
    eveils.add(mode)
    attendre_fin_scene(page, "volcan-eveil")

def jouer_refroidir(page, prefix, aide):
    """La scène de la fin : le soleil glissé dans le ciel, la lave refroidit."""
    page.wait_for_selector(".scene-partie .vv-soleil", timeout=4000)
    page.wait_for_timeout(300)
    if aide:
        for _ in range(3):
            page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(150)
        if page.locator(".vv .varrow").count() != 1:
            errors.append(f"{prefix} : pas de pointillés à l'indice 3 du soleil")
        shots.add("indice-refroidir"); shot(page, f"{prefix}-indice-refroidir", 50)
    glisser_soleil(page)  # au doigt, depuis le soleil, pointillés par-dessus s'il y en a
    page.wait_for_timeout(300)
    pierre = float(page.locator('.vv [data-p="pierre-d"]').get_attribute("opacity") or 0)
    if pierre < 0.95:
        errors.append(f"{prefix} : la lave n'a pas refroidi en faisant passer le temps ({pierre})")
    elif "refroidie" not in shots:
        shots.add("refroidie"); shot(page, f"{prefix}-lave-refroidie", 50)
    attendre_fin_scene(page, "volcan-refroidir")
    fins.add(prefix)

def play_round(page, prefix, mistake_at=1, monte_mode="doigt", max_steps=90, aide=False):
    n, last = 0, None
    for _ in range(max_steps):
        page.wait_for_timeout(150)
        if page.locator(".sticker-big").count() or (page.locator(".mapwrap").count() and page.locator(".stage").count() == 0):
            break
        sc = scene(page)
        if sc == "volcan-eveil":
            jouer_eveil(page, prefix, monte_mode, aide); continue
        if sc == "volcan-refroidir":
            jouer_refroidir(page, prefix, aide); continue
        if page.locator('[aria-label="Continuer"]').count():
            if f"intro-{prefix}" not in shots:
                shots.add(f"intro-{prefix}"); shot(page, f"{prefix}-intro", 150)
            page.click('[aria-label="Continuer"]'); page.wait_for_timeout(250)
        it = item(page)
        if it is None or json.dumps(it, sort_keys=True) == last or page.locator(".stage").count() == 0:
            continue
        if it["kind"] not in COUPE and page.locator(".stage [data-t]").count() == 0:
            continue
        if it["kind"] in COUPE and page.locator(".vv").count() == 0:
            continue
        last = json.dumps(it, sort_keys=True)
        k = it["kind"]
        kinds[k] = kinds.get(k, 0) + 1
        if k not in shots:
            shots.add(k); shot(page, f"{prefix}-ex{n}-{k}", 150)
        # Octave est dans la scène (la coupe, le panneau des habits) : un seul Octave, l'hôte du coin s'efface
        dedans = k in COUPE or bool(it.get("habit"))
        if dedans != (page.locator(".hote.efface").count() == 1):
            errors.append(f"{prefix} : {k} : l'hôte du coin {'reste' if dedans else 'disparaît'} (Octave {'dans' if dedans else 'hors de'} la scène)")
        if n == mistake_at or (k in ("intrus", "outil", "erreur") and k not in erreurs_vues):
            erreurs_vues.add(k)
            bads = [c for c in it["choices"] if c != it["target"] and c != "intrus"]
            if k == "intrus":
                # lot G : la zone de l'intrus (son dessin et la marge d'un doigt) passe avant les parties qu'elle recouvre
                z = page.locator('.vv [data-t="intrus"] rect.hit').bounding_box()
                def dehors(c):
                    px, py = part_point(page, c)
                    return not (z["x"] <= px <= z["x"] + z["width"] and z["y"] <= py <= z["y"] + z["height"])
                bads = [c for c in bads if dehors(c)] or bads
            bad = bads[0]
            s0 = len(spoken(page))
            if k in ("partie", "intrus", "outil"):
                page.mouse.click(*part_point(page, bad))
                page.wait_for_timeout(80)
                if page.locator('.vv [data-p^="reac-"]').count() == 0:
                    errors.append(f"{prefix} : la partie touchée ne réagit pas ({bad})")
            else:
                page.click(f'.stage [data-t="{bad}"]')
            page.wait_for_timeout(300)
            said = spoken(page)[s0:]
            if it["retry"][bad] not in said:
                errors.append(f"{prefix} : explication d'erreur non dite ({it['retry'][bad]}) ; entendu : {said}")
            page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(200)
            page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(250)
            shot(page, f"{prefix}-indice-{k}", 100)
        if k == "partie":
            page.mouse.click(*part_point(page, it["target"]))
        elif k == "intrus":
            # l'intrus, dessiné dans le volcan, assez grand pour un doigt
            r = page.locator('.vv [data-t="intrus"] rect.hit').bounding_box()
            if r["width"] < 78 or r["height"] < 78:
                errors.append(f"{prefix} : l'intrus est trop petit pour un doigt ({r['width']:.0f} × {r['height']:.0f})")
            page.mouse.click(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
            page.wait_for_timeout(120)
            if "intrus-trouve" not in shots:
                shots.add("intrus-trouve"); shot(page, f"{prefix}-intrus-trouve", 0)
        elif k == "outil":
            # glisser l'outil d'Octave jusqu'à la bonne partie (une fois sur deux), ou toucher la partie
            o = page.locator(".vv .voutil").bounding_box()
            if o["width"] < 78:
                errors.append(f"{prefix} : l'outil d'Octave est trop petit pour un doigt ({o['width']:.0f})")
            x0, y0 = o["x"] + o["width"] / 2, o["y"] + o["height"] / 2
            def glisser(tx, ty):
                page.mouse.move(x0, y0); page.mouse.down()
                for st in range(1, 13):
                    page.mouse.move(x0 + (tx - x0) * st / 12, y0 + (ty - y0) * st / 12); page.wait_for_timeout(16)
                page.mouse.up()
            if outils_glisses[0] == 0:
                # lâché à côté du volcan (dans le ciel, tout à gauche) : l'outil revient, Plume redit où le glisser
                s1 = len(spoken(page))
                v = page.locator(".vv").bounding_box()
                glisser(v["x"] + v["width"] * 0.06, v["y"] + v["height"] * 0.1)
                page.wait_for_timeout(500)
                b2 = page.locator(".vv .voutil").bounding_box()
                if abs(b2["x"] - o["x"]) > 4 or abs(b2["y"] - o["y"]) > 4:
                    errors.append(f"{prefix} : l'outil lâché hors du volcan ne revient pas à sa place")
                if not any(t.startswith("Glisse ") for t in spoken(page)[s1:]):
                    errors.append(f"{prefix} : rien n'est dit quand l'outil est lâché hors du volcan")
            if outils_glisses[0] % 3 == 0:
                glisser(*part_point(page, it["target"]))
            elif outils_glisses[0] % 3 == 1:
                page.mouse.click(*part_point(page, it["target"]))
            else:
                # au clavier : la partie du volcan est un bouton (Entrée)
                page.focus(f'.vv [data-t="{it["target"]}"]'); page.keyboard.press("Enter")
            outils_glisses[0] += 1
            page.wait_for_timeout(120)
            if page.locator(".vv .voutil.pose").count() != 1:
                errors.append(f"{prefix} : l'outil d'Octave ne reste pas sur la bonne partie ({it['outil']})")
            if "outil-pose" not in shots:
                shots.add("outil-pose"); shot(page, f"{prefix}-outil-pose", 0)
        elif k == "erreur":
            page.click(f'.stage [data-t="{it["target"]}"]')
            if it["target"] == "non":
                # il se trompe : on lui montre la partie qu'il a nommée
                page.wait_for_timeout(300)
                if page.locator(".verreur").count():
                    errors.append(f"{prefix} : « oui » et « non » restent après « non »")
                # l'oreille redit la consigne de cette étape, pas la question « oui ou non »
                s1 = len(spoken(page))
                page.click('[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(200)
                redit = spoken(page)[s1:]
                if not redit or not redit[0].startswith("Montre à Octave"):
                    errors.append(f"{prefix} : l'oreille, à l'étape 2 de « Octave se trompe », redit : {redit[:1]}")
                if "erreur-etape2" not in shots:
                    shots.add("erreur-etape2"); shot(page, f"{prefix}-erreur-etape2", 0)
                page.mouse.click(*part_point(page, it["dit"]))
        else:
            page.click(f'.stage [data-t="{it["target"]}"]')
            if it.get("habit"):
                page.wait_for_timeout(1300)  # la fête attend qu'Octave ait mis son masque, ou que sa tenue ait brillé
        page.wait_for_timeout(450)
        n += 1
    return n

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    def manche(n, level):
        portrait = level == 4
        vp = {"width": 820, "height": 1180} if portrait else {"width": 1180, "height": 820}
        ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=False)
        ctx.add_init_script(GRAINE % (2026 + 17 * n))
        ctx.add_init_script(INIT % json.dumps(json.dumps(data(level))))
        ctx.add_init_script(f"window.__archipelTest.graine = {4051 + 31 * n};")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
        page.goto(PAGE.as_uri())
        page.wait_for_timeout(500)
        page.click(".kid")
        page.wait_for_timeout(600)
        page.click('[data-isl="decouvertes"]', force=True)
        page.wait_for_selector(".ile-ecran")  # Plume vole d'abord vers l'île (livraison 4)
        page.wait_for_timeout(400)
        if level == 1:
            shot(page, "00-ile-decouvertes")
        page.wait_for_timeout(450)  # fondu de 350 ms entre les écrans
        page.click('[data-act="volcan"]')
        page.wait_for_timeout(400)
        mode = "toucher" if level % 2 == 0 else "doigt"
        print(f"niveau {level} :", play_round(page, f"n{level}", mistake_at=1 if level % 2 else 2, monte_mode=mode, aide=level == 3), "exercices")
        vues = page.evaluate("() => window.__archipelTest.vues") if not page.is_closed() else []
        if vues[:1] != ["volcan-eveil"] or "volcan-refroidir" not in vues:
            errors.append(f"niveau {level} : scènes de la partie {vues} (attendu : le réveil du volcan au début, le soleil à la fin)")
        if page.locator(".sticker-big").count():
            shot(page, f"n{level}-gommette")
        ctx.close()
    for n, level in enumerate([1, 2, 3, 4, 5, 6]):
        manche(n, level)
    # quatre sortes au premier niveau, six exercices : une partie peut en oublier une. On rejoue le premier niveau avec
    # d'autres graines (fixes) jusqu'à les avoir toutes vues, au plus quatre fois.
    for n in range(6, 10):
        if all(k in kinds for k in ("intrus", "outil", "erreur")):
            break
        manche(n, 1)
    browser.close()

print("types d'exercices vus :", kinds, "; volcan réveillé :", sorted(eveils), "; parties finies au soleil :", len(fins))
if eveils != {"doigt", "toucher"}:
    errors.append(f"le volcan n'a pas été réveillé des deux façons : {sorted(eveils)}")
if "indice-refroidir" not in shots:
    errors.append("l'indice du soleil (les pointillés) n'a jamais été joué")
if len(fins) < 6:
    errors.append(f"des parties ne finissent pas par le soleil ({len(fins)} sur 6)")
if len(kinds) < 7:
    errors.append(f"trop peu de types d'exercices vus : {sorted(kinds)}")
for k in ("intrus", "outil", "erreur"):
    if k not in kinds:
        errors.append(f"pas de question « {k} » au premier niveau")
if errors:
    print("ERREURS :")
    for e in errors: print(" -", e)
    sys.exit(1)
print("OK")
