"""Test de bout en bout (livraison 6, lot 1) : « J'écris avec Mona » (Mots) et « Les chiffres de Basile » (Nombres),
au doigt, comme sur l'iPad Pro 11 (paysage 1194 × 834, portrait 834 × 1194), avec des événements tactiles :
- les deux lieux sont sur leur île (l'étiquette ouvre l'activité) ;
- une capitale suivie au doigt pendant que le crayon de Mona la montre : réussie ;
- une capitale dont un trait est fait à l'envers : réussie du premier coup, Mona remontre le geste (aucune erreur notée) ;
  le O d'un seul trait fait à l'envers aussi : Mona le remontre, puis il est réussi ;
- « Recommencer » : une lettre ratée s'efface, le crayon la remontre, l'enfant la refait, sans erreur ni aide notée ;
- un S fait en cinq petits bouts : Mona montre le geste d'un seul trait, sans erreur ; d'un seul geste, il est réussi ;
- le doigt levé au coin du N : ce qui est fait devient plein, le point vert attend au coin ;
- une lettre attachée faite à l'envers : un essai (Plume le dit), puis réussie dans le bon sens ;
- le prénom (niveau 4) : lettre après lettre, la bande avance ; le prénom n'est jamais dit ;
- une lettre en trois écritures : la bonne minuscule ; un mot en lettres attachées, sur une planche plus large ;
- les chiffres : tracer le 3, relier le 2 (un mauvais panier d'abord), le panier vide du zéro, tracer 12 sur une planche
  plus large ; compter puis écrire le 4 sans modèle (lu juste) ; écrire un 1 pour 6 pommes (« compte encore »), puis
  les aides de Plume jusqu'au crayon de Basile, que l'enfant suit ;
- en portrait : la planche, les paniers et les boutons tiennent dans l'écran, les cibles de l'enfant font 78 px au moins ;
- axe-core (WCAG 2.1 A et AA) : aucun défaut grave, dans les deux orientations ;
- « Réduire les animations » : le point vert ne bat pas, le crayon de la démonstration ne glisse pas.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/ecrire.py [dist/index.html] [dossier_captures]
"""
import math, os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-ecrire")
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
ILE = {"ecrire": "mots", "chiffres": "nombres"}
INDICE = '[aria-label="Demander un indice à Plume"]'

errors, vus = [], []
def check(cond, msg):
    vus.append(msg)
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)
    return cond

def data(act, level):
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 25,
                          "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
                          "stairs": {act: {"level": level, "up": 0, "down": 0}}}]}
INIT = """
(() => {
  localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = 120;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: %d, graine: 7, %s: %s, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken = (window.__spoken || []).concat(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
# Les traits du modèle affiché, en points de l'écran (un chemin par trait, dans l'ordre ; un point : un cercle).
TRAITS_JS = """() => Array.from(document.querySelectorAll('.stage .pl-corps path, .stage .pl-corps circle')).map((p) => {
  const m = p.getScreenCTM(), out = [];
  if (p.tagName === 'circle') { const x = +p.getAttribute('cx'), y = +p.getAttribute('cy'); return [[m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]]; }
  const L = p.getTotalLength();
  for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength(L * i / 40); out.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
  return out;
})"""
# Un chiffre écrit à main levée sur la planche sans modèle : ses chemins (repère 0 à 100) passés en points de l'écran.
MAIN_LEVEE_JS = """(ds) => {
  const svg = document.querySelector('.stage .pl-svg');
  return ds.map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); svg.appendChild(p);
    const L = p.getTotalLength(), m = p.getScreenCTM(), out = [];
    for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength(L * i / 40); out.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
    p.remove(); return out;
  });
}"""
CHIFFRES_D = {"4": ["M58 12 L26 62 L76 62", "M62 36 L62 88"], "1": ["M34 32 L56 12 L56 88"]}

def toucher(cdp, pts, rayon=10):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1], "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    for x, y in pts[1:]:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

def tracer_modele(page, cdp, inverse=()):
    for i, t in enumerate(page.evaluate(TRAITS_JS)):
        toucher(cdp, list(reversed(t)) if i in inverse else t)
        page.wait_for_timeout(60)

def ouvrir(browser, act, level, imposes, vp=PAYSAGE, reduit=False, exercices=None):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(json.dumps(data(act, level))), exercices or len(imposes) + 1, act, json.dumps(imposes)))
    page.on("pageerror", lambda e: errors.append(f"{act} : pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"{act} : console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(400)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(500)
    page.click(f'[data-isl="{ILE[act]}"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click(f'.a-pastille[data-act="{act}"]')
    return ctx, page, ctx.new_cdp_session(page)

def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=20000)
    page.wait_for_selector(".garde-appui", state="detached")
    page.wait_for_timeout(250)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")

def suivant(page, n, quoi):
    """L'exercice n est réussi quand l'exercice n + 1 arrive (ou la fin de l'activité)."""
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.fin, .sheet, .gommette, .carnet-gommette')", arg=n, timeout=15000)
        return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png"))
        return False

def dits(page):
    return page.evaluate("() => window.__spoken || []")

def journal(page):
    return json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))["profiles"][0]["log"]

def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")

# Ce qui sort de l'écran, et les cibles de l'enfant de moins de 78 px.
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const el of document.querySelectorAll('.stage .planche, .stage .ch-panier, .stage .ec-lettre, .stage .round, .stage .ch-corbeille, .stage .ch-ardoise, .stage .ec-bande')) {
    const r = el.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + el.className);
    if (el.matches('.ch-panier, .ec-lettre, .round') && (r.width < 78 || r.height < 78)) out.push('cible trop petite : ' + el.className + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
  }
  return out;
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- J'écris avec Mona (paysage) ----------
    imposes = [{"kind": "tracer", "cible": "E"}, {"kind": "tracer", "cible": "L"}, {"kind": "tracer", "cible": "O"}, {"kind": "retrouver", "cible": "A"}]
    ctx, page, cdp = ouvrir(browser, "ecrire", 2, imposes)
    it = attendre(page, 1)
    check(it["kind"] == "tracer" and it["cible"] == "E", "J'écris avec Mona s'ouvre depuis son lieu de l'île des Mots : le E à tracer")
    check(page.locator(".stage .pl-demo path").count() > 0, "le crayon de Mona montre la lettre au début")
    page.screenshot(path=str(OUT / "ecrire-E-demo-paysage.png"))
    tracer_modele(page, cdp)
    check(suivant(page, 1, "E"), "le E suivi au doigt pendant la démonstration est réussi")
    it = attendre(page, 2)
    tracer_modele(page, cdp, inverse=(0,))
    check(suivant(page, 2, "L"), "le L avec son premier trait fait à l'envers est réussi")
    check("C'est bien ! Regarde où Mona commence ce trait." in dits(page), "à l'envers : Mona remontre où commence le trait")
    log = [e for e in journal(page) if e.get("skill") == "ECRIT.CAPITALES"]
    check(len(log) >= 2 and log[-1]["correct"] and log[-1].get("hints", 0) == 0, f"le trait à l'envers ne compte pas comme une erreur ({log[-1] if log else None})")
    it = attendre(page, 3)
    avant = len(dits(page))
    tracer_modele(page, cdp, inverse=(0,))
    page.wait_for_timeout(300)
    check(page.evaluate("() => window.__archipelTest.n") == 3, "le O fait à l'envers : la réussite attend que Mona remontre le geste")
    check(suivant(page, 3, "O"), "le O d'un seul trait fait à l'envers est réussi après la démonstration")
    check("C'est bien ! Regarde où Mona commence ce trait." in dits(page)[avant:], "le O à l'envers : Mona remontre où il commence")
    log = [e for e in journal(page) if e.get("skill") == "ECRIT.CAPITALES"]
    check(bool(log) and log[-1]["correct"], "le O à l'envers ne compte pas comme une erreur")
    it = attendre(page, 4)
    check(it["kind"] == "retrouver" and len(it["choix"]) == 3, "une lettre en trois écritures : trois minuscules proposées")
    page.screenshot(path=str(OUT / "ecrire-retrouver-paysage.png"))
    auditer(page, "J'écris, une lettre en trois écritures (paysage)")
    page.click('[data-t="a"]')
    check(suivant(page, 4, "retrouver"), "la bonne minuscule est trouvée")
    ctx.close()

    # ---------- « Recommencer » (validation finale) : le N, dans l'ordre de l'école ----------
    ctx, page, cdp = ouvrir(browser, "ecrire", 2, [{"kind": "tracer", "cible": "N"}])
    it = attendre(page, 1)
    t = page.evaluate(TRAITS_JS)
    haut, bas = min(y for tr in t for _, y in tr), max(y for tr in t for _, y in tr)
    check(len(t) == 2 and t[1][-1][1] < haut + 12 and t[1][-1][0] > t[1][0][0] + 40 and max(y for _, y in t[1]) > bas - 25, "le N : le trait debout, puis le trait penché qui descend et le trait debout qui remonte, sans lever le doigt")
    toucher(cdp, t[0]); page.wait_for_timeout(60)
    # le deuxième trait est raté : il s'arrête à mi-chemin, un peu de travers
    toucher(cdp, [(x + 6 * k / 12, y) for k, (x, y) in enumerate(t[1][:12])]); page.wait_for_timeout(200)
    check(page.locator(".stage .pl-faits path").count() == 1, "le trait debout est fait, le reste est raté")
    b = page.locator(".stage .tr-refaire").bounding_box()
    check(b["width"] >= 78 and b["height"] >= 78, f"le bouton « Recommencer » est grand comme un doigt d'enfant ({b['width']:.0f} × {b['height']:.0f} px)")
    page.screenshot(path=str(OUT / "ecrire-recommencer-paysage.png"))
    # (Chrome ignore un appui simulé qui suit un trait de moins d'une demi-seconde : il y voit la fin d'un défilement)
    page.wait_for_timeout(700)
    page.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    page.wait_for_timeout(300)
    encre = "() => { const c = document.querySelector('.stage .pl-encre'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }"
    check(page.locator(".stage .pl-faits path").count() == 0 and not page.evaluate(encre), "la feuille est blanche")
    check(any(x.startswith("On recommence !") for x in dits(page)), "Plume dit qu'on recommence")
    check(page.locator(".stage .pl-demo path").count() > 0, "le crayon de Mona remontre le geste")
    check(page.evaluate("() => window.__archipelTest.n") == 1, "c'est toujours la même lettre")
    # le doigt levé au coin, en bas à droite : la barre est pleine, le point vert et la flèche attendent là
    coin = max(range(len(t[1])), key=lambda k: t[1][k][1])
    toucher(cdp, t[0]); page.wait_for_timeout(60); toucher(cdp, t[1][:coin + 1]); page.wait_for_timeout(200)
    b = page.locator(".stage .pl-depart").bounding_box()
    check(math.hypot(b["x"] + b["width"] / 2 - t[1][coin][0], b["y"] + b["height"] / 2 - t[1][coin][1]) < 15 and page.locator(".stage .pl-fleche").count() == 1 and page.locator(".stage .pl-faits path").count() == 2,
          "le doigt levé au coin du N : la barre penchée est pleine, le point vert et une flèche montrent où remonter")
    page.screenshot(path=str(OUT / "ecrire-coin-paysage.png"))
    toucher(cdp, t[1][coin:])
    check(suivant(page, 1, "N"), "le N refait est réussi")
    log = [e for e in journal(page) if e.get("skill") == "ECRIT.CAPITALES"]
    check(len(log) == 1 and log[0]["correct"] and log[0].get("hints", 0) == 0, f"recommencer n'est ni une erreur ni une aide ({log})")
    ctx.close()

    # ---------- Une lettre en petits bouts (relecture indépendante) ----------
    ctx, page, cdp = ouvrir(browser, "ecrire", 3, [{"kind": "tracer", "cible": "S"}])
    it = attendre(page, 1)
    t = page.evaluate(TRAITS_JS)[0]; k = (len(t) - 1) / 5
    for i in range(5): toucher(cdp, t[round(i * k):round((i + 1) * k) + 1]); page.wait_for_timeout(120)
    page.wait_for_timeout(250)
    check(any("sans lever ton doigt" in x for x in dits(page)) and page.locator(".stage .pl-demo path").count() > 0 and not page.evaluate(encre), "le S en cinq petits bouts : la feuille redevient blanche, Mona montre le geste d'un seul trait")
    toucher(cdp, t)
    check(suivant(page, 1, "S"), "le S refait d'un seul geste est réussi")
    log = [e for e in journal(page) if e.get("skill") == "ECRIT.CAPITALES"]
    check(len(log) == 1 and log[0]["correct"] and log[0].get("hints", 0) == 0, f"ce n'est pas une erreur ({log})")
    ctx.close()

    # ---------- La cursive et un mot (paysage), le prénom ----------
    ctx, page, cdp = ouvrir(browser, "ecrire", 5, [{"kind": "cursive", "cible": "e"}, {"kind": "mot", "cible": "lune"}])
    it = attendre(page, 1)
    check(page.locator(".stage .pl-ligne").count() >= 2, "la lettre attachée est posée sur des lignes d'écriture")
    tracer_modele(page, cdp, inverse=(0,))
    page.wait_for_timeout(300)
    check(any(t.startswith("En lettres attachées, on part du point vert.") for t in dits(page)), "un e attaché fait à l'envers : Plume dit de partir du point vert")
    check(page.evaluate("() => window.__archipelTest.n") == 1, "le e à l'envers n'est pas réussi")
    page.wait_for_timeout(2500)
    tracer_modele(page, cdp)
    check(suivant(page, 1, "e"), "le e attaché, dans le bon sens : réussi")
    log = [e for e in journal(page) if e.get("skill") == "ECRIT.CURSIVE"]
    check(bool(log) and not log[-1]["correct"], "en cursive, le sens compte : l'essai à l'envers est noté")
    it = attendre(page, 2)
    b = page.locator(".stage .planche").bounding_box()
    check(b["width"] > b["height"] * 1.1, f"le mot « lune » s'écrit sur une planche plus large que haute ({b['width']:.0f} × {b['height']:.0f})")
    page.screenshot(path=str(OUT / "ecrire-mot-lune-paysage.png"))
    tracer_modele(page, cdp)
    check(suivant(page, 2, "lune"), "le mot « lune » écrit au doigt est réussi")
    ctx.close()

    ctx, page, cdp = ouvrir(browser, "ecrire", 4, [{"kind": "prenom", "cible": "prenom"}])
    it = attendre(page, 1)
    check(page.locator(".stage .ec-case").count() == 3, "le prénom (Lou) est affiché en trois cases")
    dits_avant = len(dits(page))
    for k in range(3):
        check(page.locator(".stage .ec-case.courant").count() == 1, f"une case brille : la lettre {k + 1} à tracer")
        if k == 1: page.screenshot(path=str(OUT / "ecrire-prenom-paysage.png"))
        tracer_modele(page, cdp)
        page.wait_for_timeout(250)
    check(suivant(page, 1, "prenom"), "le prénom tracé lettre après lettre est réussi")
    paroles = dits(page)[dits_avant - 1:]
    check(not any("Lou" in t or "LOU" in t for t in paroles), f"le prénom n'est jamais dit pendant l'exercice ({[t for t in paroles if 'Lou' in t][:2]})")
    ctx.close()

    # ---------- Les chiffres de Basile (paysage) ----------
    ctx, page, cdp = ouvrir(browser, "chiffres", 1, [{"kind": "tracer", "n": 3}, {"kind": "relier", "n": 2}])
    it = attendre(page, 1)
    check(any("Trace le chiffre trois" in t for t in dits(page)), "Les chiffres de Basile s'ouvrent depuis leur lieu : « Trace le chiffre trois »")
    tracer_modele(page, cdp)
    check(suivant(page, 1, "trois"), "le 3 tracé au doigt est réussi")
    it = attendre(page, 2)
    faux = next(c for c in it["choix"] if c != 2)
    page.click(f'.stage [data-n="{faux}"]'); page.wait_for_timeout(300)
    check(any(("trop de" in t or "pas assez" in t) for t in dits(page)), "un mauvais panier : Basile dit s'il y a trop de fruits, ou pas assez")
    page.screenshot(path=str(OUT / "chiffres-relier-paysage.png"))
    auditer(page, "les chiffres, relier (paysage)")
    page.click('.stage [data-n="2"]')
    check(suivant(page, 2, "relier"), "le bon panier est trouvé")
    ctx.close()

    ctx, page, cdp = ouvrir(browser, "chiffres", 4, [{"kind": "ecrire", "n": 4}, {"kind": "ecrire", "n": 6}])
    it = attendre(page, 1)
    check(page.locator(".stage .ch-corbeille .pomme, .stage .ch-corbeille [data-fruit]").count() == 4, "quatre fruits dans la corbeille")
    check(page.locator(".stage .pl-corps path").count() == 0, "sans modèle : la planche est vide")
    check(page.locator('.stage [aria-label="Effacer mon dernier trait"]').count() == 1, "une gomme pour effacer son dernier trait")
    page.click('.stage .round.ok'); page.wait_for_timeout(200)
    check("Écris le nombre bien grand avec ton doigt, puis touche la coche." in dits(page), "la coche sans rien écrit : Basile demande d'écrire d'abord (sans erreur)")
    for t in page.evaluate(MAIN_LEVEE_JS, CHIFFRES_D["4"]): toucher(cdp, t); page.wait_for_timeout(60)
    page.screenshot(path=str(OUT / "chiffres-ecrire-4-paysage.png"))
    page.click('.stage .round.ok')
    check(suivant(page, 1, "ecrire-4"), "le 4 écrit sans modèle est lu juste")
    log = [e for e in journal(page) if e.get("skill") == "NUM.CHIFFRE.ECRIRE"]
    check(bool(log) and log[-1]["correct"], "écrire le 4 : réussi du premier coup")
    it = attendre(page, 2)
    for t in page.evaluate(MAIN_LEVEE_JS, CHIFFRES_D["1"]): toucher(cdp, t)
    page.wait_for_timeout(60)
    page.click('.stage .round.ok'); page.wait_for_timeout(300)
    check(any(t.startswith("Compte encore les") for t in dits(page)), "un 1 écrit pour six fruits : « Compte encore… »")
    for k in range(4):
        page.click(INDICE); page.wait_for_timeout(500)
    check(page.locator(".stage .pl-corps path").count() > 0, "à la quatrième aide, la planche montre le 6 et Basile le trace")
    check(page.evaluate("() => getComputedStyle(document.querySelector('.stage .round.ok')).visibility") == "hidden", "la coche et la gomme s'effacent : la réussite vient du tracé")
    check("Suis le crayon de Basile avec ton doigt." in dits(page), "Plume : « Suis le crayon de Basile avec ton doigt. »")
    tracer_modele(page, cdp)
    check(suivant(page, 2, "ecrire-6-aide"), "le 6 suivi avec Basile est réussi")
    ctx.close()

    ctx, page, cdp = ouvrir(browser, "chiffres", 6, [{"kind": "tracer", "n": 12}, {"kind": "relier", "n": 0}])
    it = attendre(page, 1)
    b = page.locator(".stage .planche").bounding_box()
    check(b["width"] > b["height"], f"12 se trace sur une planche plus large que haute ({b['width']:.0f} × {b['height']:.0f})")
    check(len(page.evaluate(TRAITS_JS)) == 2, "12 : deux traits, le 1 puis le 2")
    tracer_modele(page, cdp)
    check(suivant(page, 1, "douze"), "12 tracé au doigt est réussi")
    it = attendre(page, 2)
    check(0 in it["choix"], "le zéro : un panier vide parmi les paniers")
    page.click('.stage [data-n="0"]')
    check(suivant(page, 2, "zero"), "zéro : le panier vide est trouvé")
    ctx.close()

    # ---------- Portrait : tout tient dans l'écran, les cibles de l'enfant sont assez grandes ----------
    for act, level, imposes, nom in (
        ("ecrire", 4, [{"kind": "prenom", "cible": "prenom"}], "prenom"),
        ("ecrire", 6, [{"kind": "mot", "cible": "maman"}], "mot"),
        ("ecrire", 2, [{"kind": "retrouver", "cible": "N"}], "retrouver"),
        ("chiffres", 4, [{"kind": "ecrire", "n": 7}], "ecrire"),
        ("chiffres", 6, [{"kind": "relier", "n": 14}], "relier"),
    ):
        ctx, page, cdp = ouvrir(browser, act, level, imposes, vp=PORTRAIT)
        attendre(page, 1)
        pb = page.evaluate(MESURES_JS)
        check(not pb, f"portrait, {act} ({nom}) : tout tient dans l'écran, cibles de 78 px au moins{(' ; ' + str(pb)) if pb else ''}")
        page.screenshot(path=str(OUT / f"{act}-{nom}-portrait.png"))
        if nom in ("prenom", "ecrire"): auditer(page, f"{act}, {nom} (portrait)")
        ctx.close()

    # ---------- Réduire les animations ----------
    ctx, page, cdp = ouvrir(browser, "ecrire", 1, [{"kind": "tracer", "cible": "H"}], reduit=True)
    attendre(page, 1)
    check(page.locator(".stage .pl-crayon").count() == 0, "réduire les animations : pas de crayon qui glisse, le trait paraît d'un coup")
    page.click(INDICE); page.wait_for_timeout(300)
    anim = page.evaluate("() => { const s = getComputedStyle(document.querySelector('.stage .pl-depart')); return [s.animationName, s.transitionDuration, s.transform]; }")
    check(anim[0] == "none" and anim[1] == "0s" and anim[2] != "none", f"réduire les animations : le point vert grossit d'un coup, sans battre ({anim})")
    ctx.close()

    browser.close()

print(f"\n{len(vus) - len(errors)} / {len(vus)} vérifications réussies")
if errors:
    print("\n".join(errors))
    sys.exit(1)
