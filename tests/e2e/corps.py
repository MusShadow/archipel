"""Test de bout en bout (livraison 6, lot 3) : « Mon corps », chez Pico, au doigt, comme sur l'iPad Pro 11 (paysage
1194 × 834, portrait 834 × 1194), avec des événements tactiles :
- le lieu s'ouvre depuis l'île du Cœur ; toucher : la partie touchée est nommée, puis la bonne ; un doigt juste à côté
  compte pour la partie demandée ; de face et de dos ;
- chaque partie de chaque dessin répond au doigt posé en son milieu, dans les deux orientations ;
- la devinette ne donne pas le nom ; nommer : un temps de silence, puis trois bulles qui parlent, encore après une erreur ;
  un appui long sur « Dit tout seul » compte une réussite à l'oral ;
- le pantin plie là où le doigt se pose ; les cinq sens, dans les deux sens de la question ;
- le voyage de la pomme, organe par organe, avec le foie pour piège ; au doigt posé, ou en faisant glisser la pomme ; la
  pomme elle-même n'est pas une erreur ; chaque étape a sa question et ses aides ;
- ce qu'on ne demande pas (le bassin, les os des membres, le milieu du pied, le bois du pantin) est nommé, et ne compte
  jamais pour la partie d'à côté ; le centre de chaque bouton est sur sa partie ;
- les quatre aides de chaque exercice ; la gym du pantin à la fin, puis la gommette ;
- « Répondre après la question » : le dessin est pâle et ne répond pas pendant que Pico pose la question ;
- « Réduire les animations » : rien ne bouge, tout se joue ;
- « Premiers pas » : l'activité est ouverte, et s'arrête au troisième niveau ;
- tout tient dans l'écran, cibles d'au moins 78 px, axe-core (WCAG 2.1 A et AA) sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/corps.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-corps")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""
now = int(time.time() * 1000)
PAYSAGE, PORTRAIT = {"width": 1194, "height": 834}, {"width": 834, "height": 1194}
errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg, flush=True)
    return cond

def donnees(level=1, reglages=None, **plus):
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {}, "flags": {}, "log": [],
         "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {"corps": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil", **(reglages or {})}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, exercices: %d, corps: %s,
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { (window.__spoken = window.__spoken || []).push(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
# Un point au milieu d'une partie : le plus loin du bord, là où aucune autre partie n'est dessinée par-dessus. « à côté » :
# juste sous la partie, à d points de son bord.
POINT_JS = """([figure, id, k, bas]) => {
  const f = document.querySelector(`.mc-figure[data-figure="${figure}"]`), b = f && f.querySelectorAll(`.mc-bouton[data-z="${id}"]`)[k];
  if (!b) return null;
  const trait = (e) => e.nextElementSibling.querySelector('.mc-trait'), p = trait(b), r = p.getBBox(), m = f.querySelector('svg').getScreenCTM(), N = 26, dans = (q, x, y) => q.isPointInFill(new DOMPoint(x, y));
  const tous = Array.from(f.querySelectorAll('.mc-bouton')), aire = (e) => { const c = trait(e).getBBox(); return c.width * c.height; };
  const autres = tous.filter((e) => e !== b && e.dataset.z !== id && aire(e) < aire(b)).map(trait);
  const g = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => { const x = r.x + r.width * (i + .5) / N, y = r.y + r.height * (j + .5) / N; return dans(p, x, y) && !autres.some((a) => dans(a, x, y)); }));
  let mieux = null, d0 = -1;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (g[i][j]) {
    let d = 0; while (d < N && [[d, 0], [-d, 0], [0, d], [0, -d]].every(([a, c]) => g[i + a]?.[j + c])) d++;
    if (d > d0) { d0 = d; mieux = [r.x + r.width * (i + .5) / N, r.y + r.height * (j + .5) / N]; }
  }
  if (bas != null) mieux = [r.x + r.width / 2, r.y + r.height + bas / m.d];
  return mieux && [m.a * mieux[0] + m.e, m.d * mieux[1] + m.f];
}"""
def doigt(cdp, x, y):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "radiusX": 10, "radiusY": 10, "force": 1}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
def toucher(page, cdp, figure, partie, k=0, bas=None):
    pt = page.evaluate(POINT_JS, [figure, partie, k, bas])
    if pt: doigt(cdp, *pt)
    page.wait_for_timeout(160)
    return pt

def contexte(browser, d, imposes=(), vp=PAYSAGE, scenes=False, reduit=False, duree=90, exercices=None):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), duree, "true" if scenes else "false", exercices or max(1, len(imposes)) + (0 if scenes else 1), json.dumps(list(imposes))))
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def ouvrir(page):
    # la garde des doubles appuis avale un appui trop tôt : on attend qu'elle parte, même sur une machine chargée
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="coeur"]'); pret(500)
    page.click('[data-isl="coeur"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="corps"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap, .mc-gym')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
# Le dessin (ses images, pas la boîte du SVG) tient dans l'écran, sans passer sur les points ni sur les boutons du haut.
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className.baseVal ?? e.className);
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => [e, e.getBoundingClientRect()]);
  const du = (el) => el.closest('.mc-cerne')?.previousElementSibling || el;
  const dessins = document.querySelectorAll('.stage .mc-cerne .mc-trait, .stage .mc-contour, .stage button, .stage .mc-chose, .stage .mc-montre .mc-fond');
  for (const el of dessins) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(du(el)));
    for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(c) + ' : ' + nom(du(el)));
  }
  for (const el of document.querySelectorAll('.stage button:not(.vh-adulte), .stage .mc-bouton')) { const r = el.getBoundingClientRect(); if (r.width < 78 || r.height < 78) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
  // l'hôte (sans sa marge transparente) ne couvre pas une réponse
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of document.querySelectorAll('.stage button')) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .2 && r.top < hote.bottom) out.push('sous Pico : ' + nom(el)); }
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Toucher, deviner, le pantin (paysage) ----------
    imposes = [{"kind": "toucher", "cible": "ventre", "deux": False}, {"kind": "toucher", "cible": "dos"}, {"kind": "toucher", "cible": "cou", "figure": "enfant-face", "deux": False},
               {"kind": "devinette", "cible": "majeur"}, {"kind": "toucher", "cible": "a-coude"}]
    ctx, page, cdp = contexte(browser, donnees(), imposes)
    ouvrir(page); it = attendre(page, 1)
    check(it["kind"] == "toucher" and "Touche le ventre." in dits(page), "« Mon corps » s'ouvre depuis l'île du Cœur : « Touche le ventre. »")
    page.screenshot(path=str(OUT / "toucher-paysage.png")); auditer(page, "toucher (paysage)"); mesurer(page, "toucher (paysage)")
    toucher(page, cdp, "enfant-face", "tete")
    check(dits(page)[-1] == "Ça, c'est la tête. Cherche le ventre.", f"une autre partie est nommée ({dits(page)[-1]})")
    check(page.locator('.mc-bouton[data-z="tete"].mc-touche').count() == 1, "la partie touchée s'entoure un moment")
    doigt(cdp, 330, 200); page.wait_for_timeout(150)
    check(page.evaluate("() => window.__archipelTest.n") == 1 and dits(page)[-1].startswith("Ça, c'est la tête"), "un doigt loin du corps ne compte pas")
    toucher(page, cdp, "enfant-face", "ventre"); check(suivant(page, 1, "ventre"), "le ventre : réussi")
    check(any(t.startswith("Oui ! C'est le ventre. Il gargouille quand tu as faim.") or t.rstrip().endswith("!") for t in dits(page)[dits(page).index("Ça, c'est la tête. Cherche le ventre.") + 1:]), f"Pico félicite, et redit souvent ce qui a été trouvé ({dits(page)[-2:]})")
    attendre(page, 2)
    page.screenshot(path=str(OUT / "dos-paysage.png")); mesurer(page, "de face et de dos (paysage)")
    toucher(page, cdp, "enfant-dos", "dos"); check(suivant(page, 2, "dos"), "le dos, sur l'enfant qui nous tourne le dos : réussi")
    attendre(page, 3)
    toucher(page, cdp, "enfant-face", "cou", bas=14); check(suivant(page, 3, "cou"), "le cou : un doigt 14 points en dessous compte pour lui")
    attendre(page, 4)
    page.screenshot(path=str(OUT / "devinette-paysage.png")); mesurer(page, "la main (paysage)")
    toucher(page, cdp, "main", "pouce")
    check(dits(page)[-1] == "Ça, c'est le pouce. Écoute encore. Je suis le plus long des doigts.", "la devinette ne donne pas le nom")
    toucher(page, cdp, "main", "majeur"); check(suivant(page, 4, "majeur"), "la devinette du majeur : réussie")
    attendre(page, 5)
    page.screenshot(path=str(OUT / "pantin-paysage.png")); auditer(page, "le pantin (paysage)"); mesurer(page, "le pantin (paysage)")
    pt = toucher(page, cdp, "pantin", "a-genou", 1); page.wait_for_timeout(350)
    ici, la = ("genou-g", "genou-d") if pt[0] < 597 else ("genou-d", "genou-g")
    angle = lambda a: page.evaluate("(a) => Number(/rotate\\(([-\\d.]+)/.exec(document.querySelector(`[data-a=\"${a}\"]`).getAttribute('transform'))[1])", a)
    check(abs(angle(ici)) > 5 and angle(la) == 0, "le pantin plie là où le doigt s'est posé : ce genou-là, pas l'autre")
    check(dits(page)[-1] == "Ça, c'est un genou. Cherche un coude.", "et Pico le nomme")
    page.wait_for_timeout(1400); toucher(page, cdp, "pantin", "a-coude"); check(suivant(page, 5, "coude"), "le coude : réussi")
    ctx.close()

    # ---------- Nommer : la pause, les bulles, l'adulte ----------
    ctx, page, cdp = contexte(browser, donnees(level=2), [{"kind": "nommer", "cible": "nez"}, {"kind": "nommer", "cible": "a-genou"}, {"kind": "nommer", "cible": "poumons"}])
    ouvrir(page); it = attendre(page, 1)
    avant = len(dits(page)); page.wait_for_timeout(700)
    check(len(dits(page)) == avant, "nommer : un temps de silence pour répondre tout haut avant que les bulles parlent")
    page.wait_for_function("(n) => (window.__spoken || []).length >= n", arg=avant + 3, timeout=8000)
    check(len(set(dits(page)[-3:])) == 3 and "Le nez." in dits(page)[-3:], f"puis les trois bulles parlent ({dits(page)[-3:]})")
    page.screenshot(path=str(OUT / "nommer-paysage.png")); auditer(page, "nommer (paysage)"); mesurer(page, "nommer (paysage)")
    faux = next(c for c in it["choix"] if c != "nez")
    page.click(f'.stage [data-t="{faux}"]'); page.wait_for_timeout(200)
    check(dits(page)[-1].startswith("Cette bulle dit…"), "une autre bulle : Pico redit ce qu'elle dit")
    page.wait_for_timeout(1200); check(len(set(dits(page)[-3:])) == 3, "puis les bulles sont redites")
    page.click('.stage [data-t="nez"]'); check(suivant(page, 1, "nommer"), "la bonne bulle : réussi")
    attendre(page, 2); page.wait_for_timeout(500)
    page.screenshot(path=str(OUT / "nommer-pantin-paysage.png")); mesurer(page, "nommer ce qui plie (paysage)")
    b = page.locator(".vh-adulte").bounding_box()
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
    check(suivant(page, 2, "adulte"), "un appui long sur « Dit tout seul » : réussi")
    log = stockees(page)["profiles"][0]["log"][-1]
    check(log["correct"] and log["form"] == "recit" and log["skill"] == "CORPS.ARTICULATIONS", f"compté comme une vraie réussite, dite à l'oral ({log['skill']})")
    attendre(page, 3); page.screenshot(path=str(OUT / "nommer-dedans-paysage.png")); mesurer(page, "nommer un organe (paysage)")
    page.click('.stage [data-t="poumons"]'); check(suivant(page, 3, "poumons"), "les poumons : réussi")
    ctx.close()

    # ---------- Les cinq sens, dedans, le voyage de la pomme (paysage et portrait) ----------
    imposes = [{"kind": "sens", "cible": "odorat"}, {"kind": "sens", "cible": "toucher"}, {"kind": "chose", "cible": "entendre"}, {"kind": "toucher", "cible": "foie"}, {"kind": "devinette", "cible": "cote"}, {"kind": "trajet", "cible": "pomme"}]
    for vue, vp in (("paysage", PAYSAGE), ("portrait", PORTRAIT)):
        ctx, page, cdp = contexte(browser, donnees(level=6), imposes, vp=vp)
        ouvrir(page); attendre(page, 1)
        page.screenshot(path=str(OUT / f"sens-{vue}.png")); auditer(page, f"les sens ({vue})"); mesurer(page, f"les sens ({vue})")
        toucher(page, cdp, "visage", "oreille")
        check(dits(page)[-1] == "Ça, ce sont les oreilles. Avec les oreilles, on entend. Cherche encore.", f"{vue} : l'oreille, pour une odeur : Pico dit à quoi elle sert")
        toucher(page, cdp, "visage", "nez"); check(suivant(page, 1, "nez"), f"{vue} : l'odeur, avec le nez : réussi")
        attendre(page, 2); toucher(page, cdp, "main", "main"); check(suivant(page, 2, "main"), f"{vue} : le toucher, avec la main : réussi")
        it = attendre(page, 3)
        page.screenshot(path=str(OUT / f"chose-{vue}.png")); mesurer(page, f"une question à l'envers ({vue})")
        page.click(f'.stage [data-t="{it["chose"]["e"]}"]'); check(suivant(page, 3, "chose"), f"{vue} : ce qu'on peut entendre : réussi")
        attendre(page, 4)
        page.screenshot(path=str(OUT / f"dedans-{vue}.png")); auditer(page, f"dedans ({vue})"); mesurer(page, f"dedans ({vue})")
        toucher(page, cdp, "dedans", "foie"); check(suivant(page, 4, "foie"), f"{vue} : le foie : réussi")
        attendre(page, 5); mesurer(page, f"le squelette ({vue})")
        page.screenshot(path=str(OUT / f"squelette-{vue}.png"))
        toucher(page, cdp, "squelette", "cote"); check(suivant(page, 5, "cote"), f"{vue} : les côtes : réussi")
        attendre(page, 6)
        page.screenshot(path=str(OUT / f"pomme-{vue}.png")); auditer(page, f"la pomme ({vue})"); mesurer(page, f"la pomme ({vue})")
        # la pomme, dans la bouche : le premier geste de beaucoup d'enfants ; ce n'est pas une erreur
        POMME = "() => { const g = document.querySelector('.mc-pomme'), m = g.closest('svg').getScreenCTM(), t = /translate\\(([-\\d.]+) ([-\\d.]+)/.exec(g.getAttribute('transform')); return [m.a * t[1] + m.e, m.d * t[2] + m.f]; }"
        x, y = page.evaluate(POMME); doigt(cdp, x, y); page.wait_for_timeout(200)
        check(dits(page)[-1] == "La pomme est dans la bouche. Où va-t-elle après ?", f"{vue} : toucher la pomme redit où elle est ({dits(page)[-1]})")
        toucher(page, cdp, "dedans", "foie")
        check(dits(page)[-1] == "Ça, c'est le foie. La pomme n'y passe pas.", f"{vue} : le foie est un piège")
        # la pomme suit le doigt ; lâchée loin de tout, elle revient ; posée sur l'œsophage, elle descend
        def glisser(a, b):
            for t, pt in [("touchStart", a)] + [("touchMove", (a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10)) for i in range(1, 11)]:
                cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [{"x": pt[0], "y": pt[1], "radiusX": 10, "radiusY": 10, "force": 1}]}); page.wait_for_timeout(15)
            suivie = page.evaluate(POMME); cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); return suivie
        n = len(dits(page)); ou = glisser((x, y), (x - 150, y - 20)); page.wait_for_timeout(600); la = page.evaluate(POMME)
        check(abs(ou[0] - x + 150) < 6 and abs(la[0] - x) < 2 and abs(la[1] - y) < 2 and len(dits(page)) == n, f"{vue} : la pomme suit le doigt ; lâchée à côté du corps, elle revient dans la bouche")
        glisser((x, y), page.evaluate(POINT_JS, ["dedans", "oesophage", 0, None])); page.wait_for_timeout(3000)
        check("Elle descend dans l'œsophage, un long tube. Et après ?" in dits(page), f"{vue} : posée sur l'œsophage, la pomme y descend")
        page.click('[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(250)
        check(dits(page)[-1] == "La pomme est dans l'œsophage. Où va-t-elle après ?", f"{vue} : l'oreille redit la question de cette étape")
        redits = []
        for o in ("estomac", "intestin-grele", "gros-intestin", "rectum"):
            # le doigt posé sur la pomme, là où elle attend, au milieu de l'organe : la question redite, jamais la réponse
            x, y = page.evaluate(POMME); n = len(dits(page)); doigt(cdp, x, y); page.wait_for_timeout(700); la = page.evaluate(POMME)
            if len(dits(page)) != n + 1 or not dits(page)[-1].endswith("Où va-t-elle après ?") or abs(la[0] - x) + abs(la[1] - y) > 1: redits.append((o, dits(page)[n:]))
            # une erreur à chaque étape : les compteurs repartent de zéro, aucune pause n'est proposée
            if o != "rectum": toucher(page, cdp, "dedans", "foie")
            toucher(page, cdp, "dedans", o); page.wait_for_timeout(3000)
        check(page.locator(".sheet").count() == 0, f"{vue} : une erreur par étape, chaque étape réussie : pas de pause proposée")
        check(not redits, f"{vue} : à chaque étape, toucher la pomme redit la question, sans avancer{(' ; ' + str(redits)) if redits else ''}")
        ou = page.evaluate("() => { const g = document.querySelector('.mc-pomme'); return g ? g.dataset.etat : 'finie'; }")
        check(ou in ("reste", "finie") and suivant(page, 6, "pomme"), f"{vue} : tout le voyage de la pomme : réussi")
        ctx.close()

    # ---------- Chaque partie répond au doigt posé en son milieu ----------
    ou_chercher = [("enfant-face", "ventre"), ("enfant-dos", "dos"), ("visage", "nez"), ("bouche", "langue"), ("oeil", "cil"), ("main", "paume"), ("main-dos", "ongle"), ("pied", "talon"), ("dedans", "foie"), ("squelette", "colonne")]
    for vue, vp in (("paysage", PAYSAGE), ("portrait", PORTRAIT)):
        for figure, cible in ou_chercher:
            ctx, page, cdp = contexte(browser, donnees(), [{"kind": "toucher", "cible": cible, "figure": figure}], vp=vp, duree=20)
            ouvrir(page); attendre(page, 1)
            ids = page.evaluate("(f) => Array.from(document.querySelectorAll(`.mc-figure[data-figure=\"${f}\"] .mc-bouton`)).map((b) => b.dataset.z)", figure)
            rates, compte = [], {}
            for z in ids:
                k = compte.get(z, 0); compte[z] = k + 1
                if z == cible: continue
                nom = page.evaluate("(z) => document.querySelector(`.mc-bouton[data-z=\"${z}\"]`)?.getAttribute('aria-label').toLowerCase()", z)
                if not nom: rates.append((z, k, "la question est déjà finie")); break
                n = len(dits(page)); toucher(page, cdp, figure, z, k)
                page.wait_for_timeout(60)
                entoure = page.evaluate("() => { const e = Array.from(document.querySelectorAll('.mc-touche')); return e.length === 1 ? e[0].dataset.z : e.length; }")
                recus = dits(page)[n:]
                # entourée, et nommée (sauf quand l'appli propose une pause, après quatre erreurs de suite)
                if entoure != z or not any(nom in t.lower() or "petite pause" in t for t in recus): rates.append((z, k, entoure, recus[:1]))
                # quatre erreurs de suite : l'appli propose une pause, qu'on refuse
                if page.locator(".sheet").count(): page.click("text=Je continue"); page.wait_for_timeout(120)
            check(not rates, f"{vue}, {figure} : les {len(ids)} zones répondent au doigt{(' ; ' + str(rates[:4])) if rates else ''}")
            toucher(page, cdp, figure, cible); check(suivant(page, 1, f"{figure}-{cible}"), f"{vue}, {figure} : la partie demandée est trouvée")
            ctx.close()

    # ---------- Ce qu'on ne demande pas ne compte pour personne ; le centre de chaque bouton est sur sa partie ----------
    for cible, figure, autre, dit in (("colonne", "squelette", "bassin", "Ça, ce sont les os du bassin. Cherche la colonne vertébrale."), ("cote", "squelette", "os-bras", "Ça, ce sont les os du bras. Cherche les côtes."),
                                      ("orteil", "pied", "milieu-pied", "Ça, c'est le milieu du pied. Cherche les orteils."), ("cerveau", "dedans", "d-yeux", "Ça, ce sont les yeux. Cherche le cerveau."), ("a-coude", "pantin", "p-jambe", "Ça, c'est une jambe. Cherche un coude.")):
        ctx, page, cdp = contexte(browser, donnees(level=6), [{"kind": "toucher", "cible": cible, "figure": figure}], duree=20)
        ouvrir(page); attendre(page, 1); toucher(page, cdp, figure, autre)
        check(dits(page)[-1] == dit and page.evaluate("() => window.__archipelTest.n") == 1, f"{figure}, « {cible} » : {dits(page)[-1]}")
        # le centre de chaque bouton, comme l'appuie un lecteur d'écran
        faux = page.evaluate("""async (cible) => {
          const out = [];
          for (const b of document.querySelectorAll('.stage .mc-bouton')) {
            // le bois du pantin, tout près d'une articulation, peut compter pour elle : c'est la tolérance du doigt
            if (b.dataset.z === cible || b.dataset.z.startsWith('p-')) continue;
            const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            document.elementFromPoint(x, y).dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail: 1 }));
            await new Promise((f) => setTimeout(f, 40));
            document.querySelector('.sheet .bigbtn.alt')?.click();
            const e = document.querySelector('.mc-touche'); if (e?.dataset.z !== b.dataset.z) out.push(b.dataset.z + ' : ' + e?.dataset.z);
          }
          return out; }""", cible)
        check(not faux, f"{figure} : le centre de chaque bouton est sur sa partie{(' ; ' + str(faux[:5])) if faux else ''}")
        ctx.close()

    # ---------- Les quatre aides de chaque exercice, dans les deux sens ----------
    imposes = [{"kind": "toucher", "cible": "epaule", "deux": True}, {"kind": "devinette", "cible": "annulaire"}, {"kind": "nommer", "cible": "a-coude"}, {"kind": "nommer", "cible": "dos"},
               {"kind": "sens", "cible": "ouie"}, {"kind": "chose", "cible": "doux"}, {"kind": "toucher", "cible": "a-hanche"}, {"kind": "trajet", "cible": "pomme"}, {"kind": "nommer", "cible": "colonne"}]
    for vue, vp in (("paysage", {"width": 1133, "height": 744}), ("portrait", {"width": 744, "height": 1133})):
        for i, v in enumerate(imposes):
            ctx, page, cdp = contexte(browser, donnees(level=6), [v], vp=vp, duree=20)
            ouvrir(page); attendre(page, 1)
            n = len(dits(page)); page.wait_for_timeout(300)
            for _ in range(4): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(200)
            check(page.locator(".stage .glow").count() > 0, f"iPad mini, {vue}, {v['kind']} « {v['cible']} » : la quatrième aide montre la réponse")
            mesurer(page, f"iPad mini, {vue}, {v['kind']} « {v['cible']} » après quatre aides")
            if i in (1, 4): page.screenshot(path=str(OUT / f"aides-{v['kind']}-{vue}.png"))
            ctx.close()

    # ---------- La gym du pantin, puis la gommette ----------
    for vue, vp, reduit in (("paysage", PAYSAGE, False), ("portrait", PORTRAIT, True)):
        ctx, page, cdp = contexte(browser, donnees(), [{"kind": "toucher", "cible": "nez"}], vp=vp, scenes=True, reduit=reduit)
        ouvrir(page); attendre(page, 1); toucher(page, cdp, "visage", "nez")
        page.wait_for_selector(".mc-gym", timeout=20000); page.wait_for_timeout(1100)
        check(any(t.startswith("Et maintenant, fais comme le pantin !") for t in dits(page)), f"{vue} : la partie finit par la gym du pantin")
        page.screenshot(path=str(OUT / f"gym-{vue}.png")); auditer(page, f"la gym ({vue})"); mesurer(page, f"la gym ({vue})")
        for k in range(3):
            check(page.locator(".mc-gym-points .fait").count() == k, f"{vue} : mouvement {k + 1} sur 3")
            page.click(".mc-gym-ok"); page.wait_for_timeout(850)
        try: page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); ok = True
        except Exception: ok = False
        check(ok, f"{vue} : après la gym, la partie est finie")
        ctx.close()
    # sans toucher à rien : la scène continue d'elle-même
    ctx, page, cdp = contexte(browser, donnees(), [{"kind": "toucher", "cible": "nez"}], scenes=True)
    ouvrir(page); attendre(page, 1); toucher(page, cdp, "visage", "nez"); page.wait_for_selector(".mc-gym", timeout=20000)
    page.wait_for_timeout(12500)
    check(page.locator(".mc-gym-points .fait").count() == 1, "sans rien toucher, le pantin passe au mouvement suivant")
    # « Revenir à la carte ? » par-dessus la gym : le pantin attend, sans rien dire
    page.click('[aria-label="Retour à la carte"]'); page.wait_for_timeout(300); n = len(dits(page)); page.wait_for_timeout(12500)
    check(page.locator(".mc-gym-points .fait").count() == 1 and len(dits(page)) == n, "pendant « Revenir à la carte ? », la gym attend, et Pico se tait")
    page.click("text=Non, je reste"); page.wait_for_timeout(2600); check(page.locator(".mc-gym-points .fait").count() == 2, "puis elle reprend")
    ctx.close()
    ctx, page, cdp = contexte(browser, donnees(), [{"kind": "toucher", "cible": "nez"}], scenes=True)
    ouvrir(page); attendre(page, 1); toucher(page, cdp, "visage", "nez"); page.wait_for_selector(".mc-gym", timeout=20000); page.wait_for_timeout(900)
    b = page.locator(".mc-gym-ok").bounding_box()
    for _ in range(2): doigt(cdp, b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.wait_for_timeout(120)
    check(page.locator(".mc-gym-points .fait").count() == 1, "un double appui sur le gros bouton ne saute pas un mouvement")
    ctx.close()

    # ---------- Répondre après la question ; réduire les animations ----------
    ctx, page, cdp = contexte(browser, donnees(attendreConsigne=True), [{"kind": "toucher", "cible": "ventre", "deux": False}], duree=2600)
    ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
    n = len(dits(page)); pale = page.evaluate("() => Number(getComputedStyle(document.querySelector('.mc-dessin')).opacity)")
    toucher(page, cdp, "enfant-face", "tete")
    check(pale < 0.7 and len(dits(page)) == n, f"pendant la question, le dessin est pâle et ne répond pas (opacité {pale})")
    page.wait_for_timeout(2700)
    check(page.evaluate("() => Number(getComputedStyle(document.querySelector('.mc-dessin')).opacity)") == 1, "la question finie, le dessin s'éveille")
    toucher(page, cdp, "enfant-face", "ventre"); check(suivant(page, 1, "apres-question"), "et il répond")
    ctx.close()
    ctx, page, cdp = contexte(browser, donnees(level=6), [{"kind": "toucher", "cible": "a-epaule"}, {"kind": "nommer", "cible": "a-cou"}, {"kind": "trajet", "cible": "pomme"}], reduit=True)
    ouvrir(page); attendre(page, 1)
    toucher(page, cdp, "pantin", "a-genou"); page.wait_for_timeout(1500)
    check(page.evaluate("() => getComputedStyle(document.querySelector('.mc-touche + .mc-cerne .mc-trait')).opacity") == "1", "« Réduire les animations » : la partie touchée reste entourée")
    SANS_FIN = "() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length"
    toucher(page, cdp, "pantin", "a-epaule"); page.wait_for_timeout(200)
    check(page.evaluate("() => ['g', 'd'].some((c) => Math.abs(Number(/rotate\\(([-\\d.]+)/.exec(document.querySelector(`[data-a=\"epaule-${c}\"]`).getAttribute('transform'))[1])) > 100)"), "« Réduire les animations » : le pantin montre la pose d'un coup")
    check(suivant(page, 1, "reduit-epaule"), "et l'exercice continue")
    attendre(page, 2); check(page.evaluate(SANS_FIN) == 0, "aucune animation sans fin"); page.click('.stage [data-t="a-cou"]'); suivant(page, 2, "reduit-cou")
    attendre(page, 3)
    check(page.evaluate(SANS_FIN) == 0, "le cœur et les poumons ne bougent plus")
    for o in ("oesophage", "estomac", "intestin-grele", "gros-intestin", "rectum"): toucher(page, cdp, "dedans", o); page.wait_for_timeout(250)
    check(suivant(page, 3, "reduit-pomme"), "la pomme fait son voyage, sans mouvement")
    ctx.close()

    # ---------- Premiers pas ----------
    ctx, page, cdp = contexte(browser, donnees(level=5, parcours="premiers", minutes=8), exercices=5, vp=PORTRAIT)
    page.click(".kid"); page.wait_for_timeout(500); page.click('[data-isl="coeur"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    check(page.evaluate("() => Array.from(document.querySelectorAll('.a-pastille[data-act]')).map((x) => x.dataset.act).sort().join()") == "calme,corps,theatre", "Premiers pas : le corps est ouvert, avec le théâtre et le coin calme")
    page.screenshot(path=str(OUT / "ile-portrait.png"))
    page.click('.a-pastille[data-act="corps"]')
    for n in range(1, 6):
        it = attendre(page, n)
        if not check(it["level"] <= 3 and it["skill"] in ("CORPS.PARTIES", "CORPS.VISAGE", "CORPS.MAIN") and len(it.get("choix") or [0, 0]) == 2, f"Premiers pas : {it['kind']} « {it['cible']} », niveau {it['level']}"): break
        if it["kind"] == "nommer": page.click(f'.stage [data-t="{it["cible"]}"]')
        else: toucher(page, cdp, "enfant-dos" if it["cible"] == "dos" else it["figure"], it["cible"])
        suivant(page, n, f"premiers-{n}")
    ctx.close()
    browser.close()

print(f"\n{'TOUT VA BIEN' if not errors else str(len(errors)) + ' ÉCHEC(S)'}")
for e in errors: print(" -", e)
sys.exit(1 if errors else 0)
