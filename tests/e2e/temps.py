"""Test de bout en bout (livraison 6, lot 4) : « L'horloge de Nova » et « Le calendrier de Nova », sur l'île du Ciel, au doigt,
comme sur l'iPad Pro 11 (paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- l'île a trois lieux, et la grande horloge de la tour donne la vraie heure ;
- l'horloge : l'enfant met les aiguilles à l'heure avec son doigt (la petite, puis la grande, qui emmène la petite), touche un
  numéro, se sert des flèches ; rien n'est jugé avant la cloche ; une erreur dit l'heure affichée ; il fait faire un tour à la
  grande aiguille ; le réveil, l'heure en chiffres, 15:00 ;
- le calendrier : les moments, la journée à ranger, la roue des saisons, le train, les mois, la vraie page du mois ; « demain »
  est le vrai lendemain (l'appli est ouverte le mercredi 23 décembre 2026) ;
- les scènes : la petite aiguille qui parle, le train de la semaine, le coucou à compter (il attend pendant « Revenir à la
  carte ? »), le grand arbre ;
- tourner l'iPad au milieu d'un exercice : l'heure réglée et la saison restent ;
- les quatre aides de chaque sorte d'exercice, sur l'iPad mini ;
- « Répondre après la question », « Réduire les animations », le clavier, « Premiers pas » ;
- tout tient dans l'écran, cibles d'au moins 78 px, axe-core (WCAG 2.1 A et AA) sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/temps.py [dist/index.html] [dossier_captures]   (SEUL=ile,horloge,… pour quelques parties)
"""
import math, os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-temps")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""
now = int(time.time() * 1000)
LE_23 = 1798020000000  # le mercredi 23 décembre 2026, à 11 h, à Paris
PAYSAGE, PORTRAIT = {"width": 1194, "height": 834}, {"width": 834, "height": 1194}
VUES = (("paysage", PAYSAGE), ("portrait", PORTRAIT))
errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg, flush=True)
    return cond

def donnees(act, level=1, reglages=None, vieux=(), **plus):
    etat = lambda: {"theta": 0.5, "n": 9, "firstSeen": now - 8 * 86400000, "lastSeen": now - 86400000, "forms": ["image"], "streak": 1, "nextReview": now + 86400000, "delayedSuccess": False}
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {s: etat() for s in vieux}, "flags": {}, "log": [],
         "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {act: {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil", **(reglages or {})}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, exercices: %d, maintenant: %d, %s: %s,
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { (window.__spoken = window.__spoken || []).push(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
# ---------- Le doigt ----------
def appui(cdp, type_, points): cdp.send("Input.dispatchTouchEvent", {"type": type_, "touchPoints": [{"x": x, "y": y, "radiusX": 10, "radiusY": 10, "force": 1} for x, y in points]})
def doigt(cdp, x, y): appui(cdp, "touchStart", [(x, y)]); appui(cdp, "touchEnd", [])
def trace(page, cdp, points):
    appui(cdp, "touchStart", [points[0]])
    for q in points[1:]: appui(cdp, "touchMove", [q]); page.wait_for_timeout(12)
    appui(cdp, "touchEnd", [])
def milieu(page, cdp, sel):
    r = page.locator(f".stage {sel}").first.bounding_box(); doigt(cdp, r["x"] + r["width"] / 2, r["y"] + r["height"] / 2); page.wait_for_timeout(120)
def fleche(page, cdp, nom): milieu(page, cdp, f'.es-fleche[aria-label^="{nom}"] circle')
def cloche(page, cdp): milieu(page, cdp, ".ho-cloche .ho-rond")
# le milieu du cadran à l'écran, et la taille d'une unité du cadran (un carré de 600)
CADRAN_JS = """() => { const g = document.querySelector('.stage .ho-pivot-ici') || document.querySelector('.stage .ho-petite').parentNode, m = g.getScreenCTM(); return [m.a * 300 + m.e, m.d * 300 + m.f, m.a]; }"""
ANGLES_JS = """() => ['petite', 'grande'].map((q) => { const g = document.querySelector('.stage .ho-' + q); return g ? Math.round(Number(/rotate\\(([-\\d.]+)/.exec(g.getAttribute('transform'))[1]) * 10) / 10 : null; })"""
def point(c, numero, r): cx, cy, k = c; a = math.radians(numero * 30); return (cx + r * k * math.sin(a), cy - r * k * math.cos(a))
def arc(c, r, de, a, n=16): return [point(c, de + (a - de) * i / n, r) for i in range(n + 1)]

# ---------- La page ----------
# l'horloge de l'iPad, avancée ou reculée : elle continue de marcher
DECALER = "(() => { const R = Date, d = %d - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + d); } static now() { return R.now() + d; } }; })();"
def contexte(browser, act, d, imposes=(), vp=PAYSAGE, scenes=False, reduit=False, duree=90, exercices=None, heure=None):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference", timezone_id="Europe/Paris", locale="fr-FR")
    page = ctx.new_page()
    if heure: page.add_init_script(DECALER % heure)
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), duree, "true" if scenes else "false", exercices or max(1, len(imposes)) + (0 if scenes else 1), LE_23, act, json.dumps(list(imposes))))
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def ouvrir(page, act):
    # la garde des doubles appuis avale un appui trop tôt : on attend qu'elle parte, même sur une machine chargée
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="ciel"]'); pret(500)
    page.click('[data-isl="ciel"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click(f'.a-pastille[data-act="{act}"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(350)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap, .ho-coucou, [data-scene=arbre-des-saisons]')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
angles = lambda page: page.evaluate(ANGLES_JS)
def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
# Les scènes, les cartes et les boutons tiennent dans l'écran, sans passer sur les points, les boutons du haut ou l'astuce ;
# les cibles de l'enfant font au moins 78 px ; Nova ne couvre pas une réponse ; les mots tiennent dans leur case.
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className.baseVal ?? e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled;
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  const VIFS = '.stage button:not(.vh-adulte), .stage .mc-bouton, .stage .es-fleche, .stage .ho-cloche, .stage .ca-touche';
  for (const el of Array.from(document.querySelectorAll('.stage svg.es-svg, .stage .es-cases, .stage .ho-modele, .stage .ca-modele, .stage .ca-annee, .stage .ca-grille, .stage .ca-deux, .stage .ho-moment, ' + VIFS)).filter(vu)) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(c) + ' : ' + nom(el));
  }
  for (const el of Array.from(document.querySelectorAll(VIFS)).filter(vu)) { const r = el.getBoundingClientRect(); if (r.width < 77.5 || r.height < 77.5) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of Array.from(document.querySelectorAll('.stage button, .stage .es-fleche, .stage .ho-cloche')).filter(vu)) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .2 && r.top < hote.bottom) out.push('sous Nova : ' + nom(el)); }
  for (const el of document.querySelectorAll('.stage .ca-titre, .stage .ca-case, .stage .ca-jour, .stage .ca-entete-nom')) if (el.scrollWidth > el.clientWidth + 1) out.push('mot coupé : ' + el.textContent);
  for (const t of document.querySelectorAll('.stage .ca-plaque')) if (t.getBBox().width > 160) out.push('mot trop long pour sa plaque : ' + t.textContent);
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL
H = "horloge"; C = "calendrier"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- L'île : trois lieux, et l'heure qu'il est vraiment ----------
    if partie("ile"):
        for vue, vp in VUES + (("mini, paysage", {"width": 1133, "height": 744}), ("mini, portrait", {"width": 744, "height": 1133})):
            ctx, page, cdp = contexte(browser, H, donnees(H), vp=vp, heure=LE_23 + int(4.5 * 3600000) + 4000)
            page.click(".kid"); page.wait_for_selector('[data-isl="ciel"]'); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            page.click('[data-isl="ciel"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(1100)
            check(sorted(page.evaluate("() => Array.from(document.querySelectorAll('.a-pastille[data-act]')).map((x) => x.dataset.act)")) == ["calendrier", "espace", "horloge"], f"l'île du Ciel ({vue}) : trois lieux")
            check(page.evaluate("() => ['petite', 'grande'].map((q) => document.querySelector('.ile-heure .' + q).getAttribute('transform')).join()") == "rotate(105),rotate(180)", f"{vue} : à trois heures et demie, la grande horloge de la tour montre trois heures et demie")
            sous = page.evaluate("""() => { const c = (e) => e.getBoundingClientRect(), x = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2, h = document.querySelector('.ile-heure');
              return Array.from(document.querySelectorAll('.a-pastille, .ile-haut > *')).filter((e) => x(c(e), c(h))).map((e) => e.textContent || e.className); }""")
            check(not sous, f"{vue} : rien ne cache le cadran{(' ; ' + str(sous)) if sous else ''}")
            page.screenshot(path=str(OUT / f"ile-{vue.replace(', ', '-')}.png"))
            if "mini" not in vue: auditer(page, f"l'île du Ciel ({vue})")
            ctx.close()

    # ---------- L'horloge au doigt ----------
    if partie("horloge"):
        for vue, vp in VUES:
            imposes = [{"kind": "regler", "cible": "03:00", "seule": True, "depart": "06:00"}, {"kind": "regler", "cible": "09:00", "depart": "11:00"}, {"kind": "regler", "cible": "03:30", "depart": "02:00"}, {"kind": "regler", "cible": "07:45", "depart": "07:15"},
                       {"kind": "aiguille", "cible": "petite", "depart": "09:00"}, {"kind": "tour", "cible": "entier", "depart": "03:00"}, {"kind": "tour", "cible": "quart", "depart": "10:00"}]
            ctx, page, cdp = contexte(browser, H, donnees(H, vieux=["TEMPS.HEURE"]), imposes, vp=vp)
            ouvrir(page, H); attendre(page, 1)
            check("Mets l'horloge à trois heures." in dits(page), f"{vue} : « L'horloge de Nova » s'ouvre depuis l'île du Ciel")
            page.screenshot(path=str(OUT / f"regler-{vue}.png")); auditer(page, f"régler l'horloge ({vue})"); mesurer(page, f"régler l'horloge ({vue})")
            # un numéro touché : la petite aiguille y va, et dit l'heure ; rien n'est jugé avant la cloche
            c = page.evaluate(CADRAN_JS); doigt(cdp, *point(c, 5, 200)); page.wait_for_timeout(420)
            check(angles(page)[0] == 150 and dits(page)[-1] == "Cinq heures." and not stockees(page)["profiles"][0]["log"], f"{vue} : un doigt sur le cinq : la petite aiguille y va, et dit « Cinq heures. » ({angles(page)})")
            cloche(page, cdp); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Ça, c'est cinq heures. Mets l'horloge à trois heures.", f"{vue} : la cloche sonne trop tôt : Nova dit l'heure affichée ({dits(page)[-1]})")
            trace(page, cdp, arc(c, 100, 5, 3.2)); page.wait_for_timeout(420)
            check(angles(page)[0] == 90, f"{vue} : l'aiguille suit le doigt et se pose sur le trois ({angles(page)})")
            # à côté de la cloche, et un pouce au bord de la scène : l'heure ne bouge pas
            r = page.locator(".stage .ho-cloche .ho-rond").first.bounding_box(); s = page.locator(".stage .es-svg").bounding_box()
            doigt(cdp, r["x"] - 14, r["y"] + r["height"] / 2); doigt(cdp, s["x"] + 14, s["y"] + s["height"] - 16); page.wait_for_timeout(420)
            check(angles(page)[0] == 90, f"{vue} : un doigt à côté de la cloche, un pouce au bord : l'horloge reste à trois heures ({angles(page)})")
            cloche(page, cdp); check(suivant(page, 1, "regler-1"), f"{vue} : trois heures, la cloche sonne : réussi")
            # deux aiguilles, l'heure pile
            attendre(page, 2); c = page.evaluate(CADRAN_JS); n = len(dits(page))
            trace(page, cdp, arc(c, 90, 11, 9)); page.wait_for_timeout(420)
            check(angles(page) == [270, 0] and len(dits(page)) == n, f"{vue} : neuf heures : la petite aiguille au doigt, la grande reste en haut, et Nova ne souffle rien ({angles(page)}, {dits(page)[n:]})")
            cloche(page, cdp); check(suivant(page, 2, "regler-2"), f"{vue} : neuf heures : réussi")
            # et demie : la grande emmène la petite ; puis la petite seule change d'heure
            attendre(page, 3); c = page.evaluate(CADRAN_JS); mesurer(page, f"et demie ({vue})")
            trace(page, cdp, arc(c, 158, 0.1, 6)); page.wait_for_timeout(420)
            check(angles(page) == [75, 180], f"{vue} : la grande aiguille descend sur le six, et la petite avance entre le deux et le trois ({angles(page)})")
            page.screenshot(path=str(OUT / f"demie-{vue}.png"))
            trace(page, cdp, arc(c, 80, 2.5, 3.4)); page.wait_for_timeout(420)
            check(angles(page) == [105, 180], f"{vue} : la petite aiguille passe à trois heures et demie, la grande ne bouge pas ({angles(page)})")
            # la grande renvoyée en haut, puis un doigt sur le six, un peu à gauche, un peu à droite : l'heure en cours ne change pas
            for a in (5.8, 6.2):
                doigt(cdp, *point(c, 0, 200)); page.wait_for_timeout(420); haut = angles(page); doigt(cdp, *point(c, a, 200)); page.wait_for_timeout(420)
                check(haut == [90, 0] and angles(page) == [105, 180], f"{vue} : le douze, puis le six ({a}) : trois heures, puis trois heures et demie ({haut}, {angles(page)})")
            cloche(page, cdp); check(suivant(page, 3, "regler-3"), f"{vue} : trois heures et demie : réussi")
            # les flèches : un quart d'heure à la fois
            # (vite, et la cloche aussitôt : rien ne se perd pendant que l'aiguille glisse)
            attendre(page, 4); fleche(page, cdp, "Avancer"); fleche(page, cdp, "Avancer"); cloche(page, cdp)
            check(suivant(page, 4, "regler-4"), f"{vue} : huit heures moins le quart, aux flèches : réussi")
            log = stockees(page)["profiles"][0]["log"][-1]; check(log["correct"] and any(t.startswith("Oui ! Il est huit heures moins le quart.") for t in dits(page)), f"{vue} : deux flèches et la cloche, aussitôt : deux quarts d'heure, du premier coup ({log['correct']})")
            # la petite posée sur le quatre, puis la grande sur le neuf : quatre heures moins le quart, comme on le dit
            ctx2, p2, c2 = contexte(browser, H, donnees(H, level=5, vieux=["TEMPS.HEURE"]), [{"kind": "regler", "cible": "03:45", "depart": "03:00"}, {"kind": "regler", "cible": "06:15", "depart": "04:15"}], vp=vp)
            ouvrir(p2, H); attendre(p2, 1); k = p2.evaluate(CADRAN_JS); doigt(c2, *point(k, 4, 200)); p2.wait_for_timeout(420); un = angles(p2); doigt(c2, *point(k, 9, 200)); p2.wait_for_timeout(420)
            check(un == [120, 0] and angles(p2) == [112.5, 270], f"{vue} : le quatre, puis le neuf : quatre heures moins le quart ({un}, {angles(p2)})"); cloche(p2, c2); check(suivant(p2, 1, "moins-le-quart"), f"{vue} : la petite d'abord : réussi")
            attendre(p2, 2); k = p2.evaluate(CADRAN_JS)
            for _ in range(2): p2.click('[aria-label="Demander un indice à Plume"]'); p2.wait_for_timeout(160)
            doigt(c2, *point(k, 6, 200)); p2.wait_for_timeout(420)
            check(dits(p2)[-1] == "Mets la petite aiguille juste après le six." and angles(p2) == [187.5, 90], f"{vue} : Plume dit « juste après le six », et le six est pour la petite ({dits(p2)[-1]}, {angles(p2)})"); ctx2.close()
            # la petite, ou la grande
            attendre(page, 5); page.screenshot(path=str(OUT / f"aiguilles-{vue}.png")); auditer(page, f"les deux aiguilles ({vue})"); mesurer(page, f"les deux aiguilles ({vue})")
            g = page.evaluate("() => { const b = document.querySelector('.stage .mc-bouton[data-z=grande]').nextElementSibling.querySelector('.mc-trait').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }")
            doigt(cdp, *g); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Ça, c'est la grande aiguille : elle est longue. Cherche la petite.", f"{vue} : la grande aiguille touchée se nomme")
            g = page.evaluate("() => { const b = document.querySelector('.stage .mc-bouton[data-z=petite]').nextElementSibling.querySelector('.mc-trait').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }")
            doigt(cdp, *g); check(suivant(page, 5, "aiguille"), f"{vue} : la petite aiguille : réussi")
            # un tour entier, au doigt, en deux fois ; un quart de tour, dépassé puis repris
            attendre(page, 6); c = page.evaluate(CADRAN_JS); mesurer(page, f"un tour entier ({vue})")
            trace(page, cdp, arc(c, 130, 0, 7, 24)); page.wait_for_timeout(250)
            check(dits(page)[-1] == "Continue, jusqu'au douze." and angles(page)[1] == 210, f"{vue} : à mi-chemin, on continue ({dits(page)[-1]}, {angles(page)})")
            page.screenshot(path=str(OUT / f"tour-{vue}.png"))
            trace(page, cdp, arc(c, 130, 7, 12, 20)); check(suivant(page, 6, "tour"), f"{vue} : un tour entier de la grande aiguille : réussi")
            check(any(t.startswith("Oui ! Un tour entier de la grande aiguille, et une heure est passée. Il est quatre heures.") for t in dits(page)), f"{vue} : une heure est passée : il est quatre heures")
            attendre(page, 7); c = page.evaluate(CADRAN_JS); trace(page, cdp, arc(c, 130, 0, 5)); page.wait_for_timeout(250)
            check(dits(page)[-1] == "Tu as dépassé le trois. Reviens un peu.", f"{vue} : trop loin : on revient")
            trace(page, cdp, arc(c, 130, 5, 3.1)); check(suivant(page, 7, "quart"), f"{vue} : un quart de tour : réussi")
            ctx.close()

    # ---------- Trouver, lire, le réveil, 15:00 ----------
    if partie("lire"):
        for vue, vp in VUES:
            imposes = [{"kind": "trouver", "cible": "08:30"}, {"kind": "lire", "cible": "03:45"}, {"kind": "lire", "cible": "05:15"}, {"kind": "pareil", "cible": "10:00", "vers": "aiguilles"}, {"kind": "pareil", "cible": "04:15", "vers": "chiffres"}, {"kind": "agenda", "cible": "basile"},
                       {"kind": "moment", "cible": "sept-soir"}, {"kind": "chiffres", "cible": "14:35"}, {"kind": "reveil", "cible": "20:20"}, {"kind": "soir", "cible": "15:00"}, {"kind": "composer", "cible": "14:35", "depart": "15:15"}]
            ctx, page, cdp = contexte(browser, H, donnees(H, level=6, vieux=["TEMPS.HEURE"]), imposes, vp=vp)
            ouvrir(page, H); it = attendre(page, 1); mesurer(page, f"trouver l'horloge ({vue})"); auditer(page, f"trouver l'horloge ({vue})"); page.screenshot(path=str(OUT / f"trouver-{vue}.png"))
            faux = next(x for x in it["choix"] if x != "08:30"); milieu(page, cdp, f'button[data-t="{faux}"]')
            check(dits(page)[-1].startswith("Ça, c'est ") and dits(page)[-1].endswith("Cherche huit heures et demie."), f"{vue} : l'horloge touchée dit son heure ({dits(page)[-1]})")
            milieu(page, cdp, 'button[data-t="08:30"]'); check(suivant(page, 1, "trouver"), f"{vue} : huit heures et demie : réussi")
            attendre(page, 2); avant = len(dits(page)); page.wait_for_timeout(700)
            check(len(dits(page)) == avant, f"{vue}, lire : un temps de silence pour dire l'heure tout haut")
            page.wait_for_function("(n) => (window.__spoken || []).length >= n", arg=avant + 3, timeout=8000)
            check("Quatre heures moins le quart." in dits(page)[-3:], f"{vue} : puis les trois bulles parlent ({dits(page)[-3:]})")
            page.screenshot(path=str(OUT / f"lire-{vue}.png")); auditer(page, f"lire l'heure ({vue})"); mesurer(page, f"lire l'heure ({vue})")
            page.click('.stage .vh-reponse[data-t="03:45"]'); check(suivant(page, 2, "lire"), f"{vue} : la bonne bulle : réussi")
            attendre(page, 3); page.wait_for_timeout(500); b = page.locator(".vh-adulte").bounding_box()
            page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
            check(suivant(page, 3, "adulte"), f"{vue} : un appui long sur « Dit tout seul » : réussi")
            log = stockees(page)["profiles"][0]["log"][-1]; check(log["correct"] and log["form"] == "recit" and log["skill"] == "TEMPS.QUARTS", f"{vue} : compté comme une heure dite à l'oral ({log['skill']}, {log['form']})")
            for n, bon, nom in ((4, "10:00", "du réveil aux horloges"), (5, "04:15", "des horloges au réveil"), (6, "09:00", "le rendez-vous de Basile"), (7, "diner", "sept heures du soir")):
                attendre(page, n); page.screenshot(path=str(OUT / f"{nom.replace(' ', '-').replace('é', 'e')}-{vue}.png")); mesurer(page, f"{nom} ({vue})"); auditer(page, f"{nom} ({vue})")
                milieu(page, cdp, f'button[data-t="{bon}"]'); check(suivant(page, n, nom), f"{vue}, {nom} : réussi")
            attendre(page, 8); mesurer(page, f"l'heure en chiffres ({vue})"); page.wait_for_timeout(3600); page.screenshot(path=str(OUT / f"chiffres-{vue}.png"))
            page.click('.stage .vh-reponse[data-t="14:35"]'); check(suivant(page, 8, "chiffres"), f"{vue} : 14:35, quatorze heures trente-cinq : réussi")
            for n, bon, nom in ((9, "20:20", "le réveil de 20:20"), (10, "03:00", "quinze heures")):
                attendre(page, n); mesurer(page, f"{nom} ({vue})"); page.screenshot(path=str(OUT / f"{n}-{vue}.png")); milieu(page, cdp, f'button[data-t="{bon}"]'); check(suivant(page, n, str(n)), f"{vue}, {nom} : réussi")
            check(any(t.startswith("Oui ! Quinze heures, c'est trois heures de l'après-midi.") for t in dits(page)), f"{vue} : quinze heures, c'est trois heures de l'après-midi")
            attendre(page, 11); page.screenshot(path=str(OUT / f"composer-{vue}.png")); mesurer(page, f"le réveil à régler ({vue})"); auditer(page, f"le réveil à régler ({vue})")
            fleche(page, cdp, "Moins : les heures"); cloche(page, cdp); page.wait_for_timeout(200)
            check(dits(page)[-1].startswith("Regarde les minutes : trente-cinq."), f"{vue} : les heures sont bonnes, il reste les minutes ({dits(page)[-1]})")
            fleche(page, cdp, "Plus : les minutes"); fleche(page, cdp, "Plus : les minutes")
            check(page.evaluate("() => document.querySelector('.stage .ho-ecran').textContent") == "14:35", f"{vue} : le réveil montre 14:35")
            cloche(page, cdp); check(suivant(page, 11, "composer"), f"{vue} : le réveil à l'heure : réussi")
            ctx.close()

    # ---------- Le calendrier : la journée, les saisons, les jours ----------
    if partie("calendrier"):
        for vue, vp in VUES:
            imposes = [{"kind": "quand", "cible": "gouter"}, {"kind": "quoi", "cible": "soir"}, {"kind": "ranger", "groupe": "actions", "cible": "ecole"}, {"kind": "suite", "groupe": "repas", "cible": "x", "depuis": "dejeuner"}, {"kind": "bout", "cible": "dernier", "depuis": "soir"},
                       {"kind": "signe", "cible": "automne"}, {"kind": "question", "cible": "hiver-habits"}, {"kind": "roue", "cible": "ete", "depuis": "hiver"}, {"kind": "manque", "groupe": "jours", "cible": "mercredi"}, {"kind": "demain", "cible": "x"}, {"kind": "ranger", "groupe": "jours", "cible": "samedi"}]
            ctx, page, cdp = contexte(browser, C, donnees(C, level=4, vieux=["TEMPS.SEMAINE"]), imposes, vp=vp)
            ouvrir(page, C); it = attendre(page, 1); page.wait_for_timeout(500); mesurer(page, f"le goûter ({vue})"); auditer(page, f"le goûter ({vue})"); page.screenshot(path=str(OUT / f"quand-{vue}.png"))
            check("On prend son goûter. C'est quel moment de la journée ?" in dits(page), f"{vue} : « Le calendrier de Nova » s'ouvre depuis l'île du Ciel")
            milieu(page, cdp, f'button[data-t="{next(x for x in it["choix"] if x != "apresmidi")}"]'); check(dits(page)[-1].endswith("Cherche encore."), f"{vue} : le moment touché est nommé ({dits(page)[-1]})")
            milieu(page, cdp, 'button[data-t="apresmidi"]'); check(suivant(page, 1, "quand"), f"{vue} : le goûter, l'après-midi : réussi")
            it = attendre(page, 2); mesurer(page, f"le soir ({vue})"); milieu(page, cdp, f'button[data-t="{it["cible"]}"]'); check(suivant(page, 2, "quoi"), f"{vue} : le soir, {it['cible']} : réussi")
            it = attendre(page, 3); page.wait_for_timeout(400); page.screenshot(path=str(OUT / f"journee-{vue}.png")); mesurer(page, f"la journée à ranger ({vue})"); auditer(page, f"la journée à ranger ({vue})")
            milieu(page, cdp, '.es-carte[data-t="gouter"]'); check(dits(page)[-1] == "On prend son goûter. Ça, c'est pour plus tard. Cherche encore.", f"{vue} : le goûter en premier : nommé, et pour plus tard ({dits(page)[-1]})")
            for x in it["ordre"]: page.click(f'.stage .es-carte[data-t="{x}"]'); page.wait_for_timeout(620)
            check(suivant(page, 3, "journee"), f"{vue} : la journée dans l'ordre : réussi")
            for n, quoi in ((4, "juste après le déjeuner"), (5, "en dernier"), (6, "les feuilles tombent")):
                it = attendre(page, n); page.wait_for_timeout(400); page.screenshot(path=str(OUT / f"{it['kind']}-{vue}.png")); mesurer(page, f"{quoi} ({vue})"); auditer(page, f"{quoi} ({vue})")
                milieu(page, cdp, f'button[data-t="{it["cible"]}"]'); check(suivant(page, n, it["kind"]), f"{vue}, {quoi} : réussi")
            attendre(page, 7); mesurer(page, f"les habits de l'hiver ({vue})"); milieu(page, cdp, 'button[data-t="maillot"]')
            check(dits(page)[-1] == "Avec un maillot de bain, tu aurais bien trop froid. Cherche encore.", f"{vue} : un maillot de bain en hiver : Nova explique")
            milieu(page, cdp, 'button[data-t="gants"]'); check(suivant(page, 7, "habits"), f"{vue} : des gants : réussi")
            # la roue, au doigt : un quart de tour, le printemps ; un autre, l'été
            attendre(page, 8); mesurer(page, f"la roue de l'année ({vue})"); auditer(page, f"la roue de l'année ({vue})")
            m = page.evaluate("() => { const m = document.querySelector('.stage .ca-jante').getScreenCTM(); return [m.e, m.f, m.a]; }"); R = 110 if vue == "paysage" else 78
            tourne = lambda de, a: [(m[0] + R * m[2] * math.sin(math.radians(de + (a - de) * i / 14)), m[1] - R * m[2] * math.cos(math.radians(de + (a - de) * i / 14))) for i in range(15)]
            s = page.locator(".stage .es-svg").bounding_box(); doigt(cdp, s["x"] + 40, s["y"] + 60); page.wait_for_timeout(300)
            check(dits(page)[-1] == "Pose ton doigt sur la roue, et fais-la tourner.", f"{vue} : un doigt sur le ciel : Nova montre la roue ({dits(page)[-1]})")
            trace(page, cdp, tourne(0, 84)); page.wait_for_timeout(900)
            etat = lambda: page.evaluate("() => Array.from(document.querySelectorAll('.stage .ca-etat')).filter((g) => g.getAttribute('opacity') === '1').map((g) => g.dataset.saison).join()")
            check(etat() == "printemps" and dits(page)[-1] == "Là, c'est le printemps. Fais encore tourner la roue.", f"{vue} : un quart de tour : l'arbre fleurit ({etat()}, {dits(page)[-1]})")
            page.screenshot(path=str(OUT / f"roue-{vue}.png"))
            fleche(page, cdp, "Tourner vers la saison d'après"); page.wait_for_timeout(200); doigt(cdp, m[0], m[1] - R * m[2]); check(suivant(page, 8, "roue"), f"{vue} : la flèche, et un doigt qui l'arrête : l'été, réussi")
            attendre(page, 9); page.wait_for_timeout(400); page.screenshot(path=str(OUT / f"train-{vue}.png")); mesurer(page, f"le wagon qui manque ({vue})"); auditer(page, f"le wagon qui manque ({vue})")
            milieu(page, cdp, 'button[data-t="mercredi"]'); check(suivant(page, 9, "wagon"), f"{vue} : le wagon de mercredi : réussi")
            attendre(page, 10); check("Aujourd'hui, c'est mercredi. Et demain, ce sera quel jour ?" in dits(page), f"{vue} : aujourd'hui est le vrai jour"); mesurer(page, f"demain ({vue})")
            milieu(page, cdp, 'button[data-t="jeudi"]'); check(suivant(page, 10, "demain") and any(t.startswith("Oui ! Demain, ce sera jeudi.") for t in dits(page)), f"{vue} : demain, jeudi : réussi ({[t for t in dits(page) if 'jeudi' in t]})")
            it = attendre(page, 11); page.wait_for_timeout(300); mesurer(page, f"les jours à ranger ({vue})"); page.screenshot(path=str(OUT / f"jours-{vue}.png"))
            for x in it["ordre"]: page.click(f'.stage .es-carte[data-t="{x}"]'); page.wait_for_timeout(620)
            check(suivant(page, 11, "jours"), f"{vue} : samedi, dimanche, lundi, mardi : réussi")
            ctx.close()

    # ---------- Les mois, la date ----------
    if partie("mois"):
        for vue, vp in VUES:
            imposes = [{"kind": "suite", "groupe": "mois", "cible": "x", "depuis": "mars"}, {"kind": "manque", "groupe": "mois", "cible": "avril"}, {"kind": "fete", "cible": "mai"}, {"kind": "saison", "cible": "juillet"}, {"kind": "ranger", "groupe": "mois", "cible": "septembre"},
                       {"kind": "case", "cible": "14"}, {"kind": "aujourdhui", "cible": "x"}, {"kind": "lendemain", "cible": "x"}, {"kind": "queljour", "cible": "17"}, {"kind": "premier", "cible": "samedi"}]
            ctx, page, cdp = contexte(browser, C, donnees(C, level=6, vieux=["TEMPS.SEMAINE"]), imposes, vp=vp)
            ouvrir(page, C)
            for n in range(1, 5):
                it = attendre(page, n); page.wait_for_timeout(400); page.screenshot(path=str(OUT / f"mois-{it['kind']}-{vue}.png")); mesurer(page, f"les mois, {it['kind']} ({vue})"); auditer(page, f"les mois, {it['kind']} ({vue})")
                milieu(page, cdp, f'button[data-t="{it["cible"]}"]'); check(suivant(page, n, f"mois-{n}"), f"{vue}, {it['prompt']} {it['cible']} : réussi")
            it = attendre(page, 5); page.wait_for_timeout(300); mesurer(page, f"les mois à ranger ({vue})"); page.screenshot(path=str(OUT / f"mois-ranger-{vue}.png"))
            for x in it["ordre"]: page.click(f'.stage .es-carte[data-t="{x}"]'); page.wait_for_timeout(620)
            check(suivant(page, 5, "mois-ranger"), f"{vue} : septembre, octobre, novembre, décembre : réussi")
            attendre(page, 6); page.screenshot(path=str(OUT / f"page-{vue}.png")); mesurer(page, f"la page du mois ({vue})"); auditer(page, f"la page du mois ({vue})")
            milieu(page, cdp, '.ca-date[data-date="4"]'); check(dits(page)[-1] == "C'est le quatre. Cherche le quatorze.", f"{vue} : la case touchée se lit ({dits(page)[-1]})")
            milieu(page, cdp, '.ca-date[data-date="14"]'); check(suivant(page, 6, "case"), f"{vue} : le quatorze : réussi")
            attendre(page, 7); check("Aujourd'hui, nous sommes le vingt-trois. Touche la case d'aujourd'hui." in dits(page), f"{vue} : la vraie date")
            milieu(page, cdp, '.ca-date[data-date="23"]'); check(suivant(page, 7, "aujourdhui"), f"{vue} : le vingt-trois : réussi")
            attendre(page, 8); milieu(page, cdp, '.ca-date[data-date="24"]'); check(suivant(page, 8, "lendemain"), f"{vue} : demain, le vingt-quatre : réussi")
            attendre(page, 9); page.wait_for_timeout(300); page.screenshot(path=str(OUT / f"queljour-{vue}.png")); mesurer(page, f"le jour du dix-sept ({vue})"); auditer(page, f"le jour du dix-sept ({vue})")
            milieu(page, cdp, 'button[data-t="jeudi"]'); check(suivant(page, 9, "queljour"), f"{vue} : le dix-sept est un jeudi : réussi")
            attendre(page, 10); milieu(page, cdp, '.ca-date[data-date="12"]'); check(dits(page)[-1] == "C'est bien un samedi, mais ce n'est pas le premier. Cherche encore.", f"{vue} : un autre samedi")
            milieu(page, cdp, '.ca-date[data-date="5"]'); check(suivant(page, 10, "premier"), f"{vue} : le premier samedi : réussi")
            ctx.close()

    # ---------- Tourner l'iPad au milieu d'un exercice ----------
    if partie("rotation"):
        ctx, page, cdp = contexte(browser, H, donnees(H, level=4, vieux=["TEMPS.HEURE"]), [{"kind": "regler", "cible": "03:30", "depart": "02:00"}, {"kind": "composer", "cible": "05:00", "depart": "03:00"}, {"kind": "tour", "cible": "demi", "depart": "07:00"}])
        ouvrir(page, H); attendre(page, 1); c = page.evaluate(CADRAN_JS); trace(page, cdp, arc(c, 158, 0.1, 6)); page.wait_for_timeout(420)
        page.set_viewport_size(PORTRAIT); page.wait_for_timeout(700)
        check(angles(page) == [75, 180] and page.evaluate("() => document.querySelector('.stage .es-svg').getAttribute('viewBox')") == "0 0 760 940", f"l'iPad tourne : l'horloge garde deux heures et demie ({angles(page)})")
        mesurer(page, "l'horloge, l'iPad vient de tourner")
        fleche(page, cdp, "Avancer"); page.wait_for_timeout(600); fleche(page, cdp, "Avancer"); page.wait_for_timeout(600); cloche(page, cdp); check(suivant(page, 1, "rotation-1"), "et l'exercice continue : réussi")
        attendre(page, 2); page.set_viewport_size(PORTRAIT); page.wait_for_timeout(300); fleche(page, cdp, "Plus : les heures"); page.set_viewport_size(PAYSAGE); page.wait_for_timeout(700)
        check(page.evaluate("() => document.querySelector('.stage .ho-ecran').textContent") == "04:00", "le réveil garde son heure"); fleche(page, cdp, "Plus : les heures"); cloche(page, cdp); check(suivant(page, 2, "rotation-2"), "et sonne à cinq heures : réussi")
        attendre(page, 3); fleche(page, cdp, "Avancer"); page.wait_for_timeout(700); page.set_viewport_size(PORTRAIT); page.wait_for_timeout(700)
        check(angles(page)[1] == 90, f"la grande aiguille garde son quart de tour ({angles(page)})"); fleche(page, cdp, "Avancer"); check(suivant(page, 3, "rotation-3"), "et finit son demi-tour : réussi")
        ctx.close()
        # l'iPad tourne pendant que le doigt tient la grande aiguille : elle se pose, et la cloche répond toujours
        ctx, page, cdp = contexte(browser, H, donnees(H, level=4, vieux=["TEMPS.HEURE"]), [{"kind": "regler", "cible": "03:30", "depart": "02:00"}])
        ouvrir(page, H); attendre(page, 1); c = page.evaluate(CADRAN_JS); q = arc(c, 158, 0.1, 3.6)
        appui(cdp, "touchStart", [q[0]])
        for x in q[1:]: appui(cdp, "touchMove", [x]); page.wait_for_timeout(12)
        tenue = angles(page); page.set_viewport_size(PORTRAIT); page.wait_for_timeout(700); appui(cdp, "touchEnd", []); page.wait_for_timeout(300)
        check(tenue[1] % 180 != 0 and angles(page)[1] % 180 == 0, f"l'iPad tourne sous le doigt : la grande aiguille se pose ({tenue}, puis {angles(page)})")
        cloche(page, cdp); page.wait_for_timeout(200); check(dits(page)[-1].startswith("Ça, c'est deux heures") and dits(page)[-1].endswith("Mets l'horloge à trois heures et demie."), f"et la cloche répond ({dits(page)[-1]})")
        for _ in range(3):
            if angles(page) == [105, 180]: break
            fleche(page, cdp, "Avancer"); page.wait_for_timeout(700)
        cloche(page, cdp); check(suivant(page, 1, "rotation-tenue"), "et l'exercice se finit : réussi"); ctx.close()
        ctx, page, cdp = contexte(browser, C, donnees(C, level=4, vieux=["TEMPS.SEMAINE"]), [{"kind": "roue", "cible": "automne", "depuis": "hiver"}, {"kind": "manque", "groupe": "jours", "cible": "mardi"}])
        ouvrir(page, C); attendre(page, 1); fleche(page, cdp, "Tourner vers la saison d'après"); page.wait_for_timeout(1300); page.set_viewport_size(PORTRAIT); page.wait_for_timeout(700)
        check(page.evaluate("() => Array.from(document.querySelectorAll('.stage .ca-etat')).filter((g) => g.getAttribute('opacity') === '1').map((g) => g.dataset.saison).join()") == "printemps", "le grand arbre garde sa saison"); mesurer(page, "la roue, l'iPad vient de tourner")
        fleche(page, cdp, "Tourner vers la saison d'après"); page.wait_for_timeout(1300); fleche(page, cdp, "Tourner vers la saison d'après"); check(suivant(page, 1, "rotation-roue"), "et l'automne arrive : réussi")
        attendre(page, 2); page.set_viewport_size(PAYSAGE); page.wait_for_timeout(700); mesurer(page, "le train, l'iPad vient de tourner"); check(page.locator(".stage .ca-point").count() == 1, "le wagon manque toujours")
        ctx.close()

    # ---------- Les quatre aides de chaque sorte d'exercice, sur l'iPad mini ----------
    if partie("aides"):
        horloges = [{"kind": "regler", "cible": "04:15"}, {"kind": "regler", "cible": "07:00", "seule": True}, {"kind": "trouver", "cible": "03:45"}, {"kind": "lire", "cible": "12:30"}, {"kind": "aiguille", "cible": "grande", "depart": "02:00"}, {"kind": "tour", "cible": "moins"}, {"kind": "pareil", "cible": "11:00", "vers": "chiffres"},
                    {"kind": "composer", "cible": "09:00"}, {"kind": "agenda", "cible": "plume"}, {"kind": "moment", "cible": "minuit"}, {"kind": "chiffres", "cible": "22:22"}, {"kind": "reveil", "cible": "08:08"}, {"kind": "soir", "cible": "21:00"}, {"kind": "composer", "cible": "20:40"}]
        jours = [{"kind": "quand", "cible": "dormir"}, {"kind": "quoi", "cible": "midi"}, {"kind": "ranger", "groupe": "repas", "cible": "repas"}, {"kind": "suite", "groupe": "moments", "cible": "x", "depuis": "nuit", "sens": "avant"}, {"kind": "bout", "cible": "premier"}, {"kind": "signe", "cible": "hiver"}, {"kind": "question", "cible": "automne-foret"},
                 {"kind": "roue", "cible": "printemps", "depuis": "ete"}, {"kind": "suite", "groupe": "saisons", "cible": "x", "depuis": "automne"}, {"kind": "ranger", "groupe": "saisons", "cible": "ete"}, {"kind": "manque", "groupe": "jours", "cible": "dimanche"}, {"kind": "demain", "cible": "x", "sens": "avant"}, {"kind": "astre", "cible": "mardi"}, {"kind": "ranger", "groupe": "jours", "cible": "jeudi"},
                 {"kind": "fete", "cible": "septembre"}, {"kind": "manque", "groupe": "mois", "cible": "septembre"}, {"kind": "saison", "cible": "novembre"}, {"kind": "ranger", "groupe": "mois", "cible": "novembre"}, {"kind": "case", "cible": "31"}, {"kind": "lendemain", "cible": "x"}, {"kind": "queljour", "cible": "30"}, {"kind": "premier", "cible": "dimanche"}]
        for vue, vp in (("paysage", {"width": 1133, "height": 744}), ("portrait", {"width": 744, "height": 1133})):
            for act, liste in ((H, horloges), (C, jours)):
                for v in liste:
                    niveau = 6 if act == C or v["kind"] != "composer" or v["cible"] == "20:40" else 3
                    ctx, page, cdp = contexte(browser, act, donnees(act, level=niveau, vieux=["TEMPS.HEURE", "TEMPS.SEMAINE"]), [v], vp=vp, duree=20)
                    ouvrir(page, act); attendre(page, 1); page.wait_for_timeout(300)
                    for _ in range(4): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(160)
                    nom = f"iPad mini, {vue}, {act}, {v['kind']} {v.get('groupe', '')} « {v['cible']} »"
                    check(page.locator(".stage .glow, .stage .ho-fantome").count() > 0, f"{nom} : la quatrième aide montre la réponse"); mesurer(page, nom)
                    page.screenshot(path=str(OUT / f"mini-{act}-{v['kind']}-{v.get('groupe', '')}{v['cible'].replace(':', 'h')}-{vue}.png"))
                    ctx.close()

        # la dernière aide du réveil, suivie jusqu'au bout : la flèche s'éteint à l'heure cherchée, et la cloche brille
        ctx, page, cdp = contexte(browser, H, donnees(H, level=3, vieux=["TEMPS.HEURE"]), [{"kind": "composer", "cible": "09:00", "depart": "07:00"}], duree=20)
        ouvrir(page, H); attendre(page, 1)
        for _ in range(4): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(160)
        for _ in range(5):
            if not page.locator(".stage .es-fleche.glow").count(): break
            milieu(page, cdp, ".es-fleche.glow circle")
        check(page.evaluate("() => document.querySelector('.stage .ho-ecran').textContent") == "09:00" and page.locator(".stage .ho-cloche.glow").count() == 1 and dits(page)[-1] == "C'est prêt ! Fais sonner la cloche.", f"l'aide du réveil mène à neuf heures, puis à la cloche ({dits(page)[-1]})")
        cloche(page, cdp); check(suivant(page, 1, "aide-reveil"), "et la cloche sonne : réussi"); ctx.close()

    # ---------- Les scènes du début et de la fin ----------
    if partie("scenes"):
        for vue, vp, reduit in (("paysage", PAYSAGE, False), ("portrait", PORTRAIT, True)):
            ctx, page, cdp = contexte(browser, H, donnees(H), [{"kind": "trouver", "cible": "03:00", "seule": True}], vp=vp, scenes=True, reduit=reduit)
            ouvrir(page, H); page.wait_for_function("() => window.__archipelTest.scene === 'decouverte-horloge'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            check(dits(page)[-1].startswith("Voici l'horloge de Nova."), f"{vue} : la petite aiguille se présente avant la première question"); auditer(page, f"la découverte ({vue})"); mesurer(page, f"la découverte ({vue})"); page.screenshot(path=str(OUT / f"decouverte-{vue}.png"))
            c = page.evaluate(CADRAN_JS)
            for h in (3, 8, 11): doigt(cdp, *point(c, h, 200)); page.wait_for_timeout(500)
            check([t for t in dits(page) if t in ("Trois heures.", "Huit heures.", "Onze heures.")] == ["Trois heures.", "Huit heures.", "Onze heures."], f"{vue} : à chaque numéro, elle dit l'heure ({dits(page)[-3:]})")
            fleche(page, cdp, "Avancer"); attendre(page, 1); check("Midi." in dits(page) and "Bravo ! La petite aiguille montre l'heure." in dits(page), f"{vue} : quatre heures différentes, et le jeu commence")
            milieu(page, cdp, 'button[data-t="03:00"]'); page.wait_for_selector(".ho-coucou", timeout=20000); page.wait_for_selector(".garde-appui", state="detached")
            check(page.locator(".ho-etoile.allumee").count() == 0, f"{vue} : la partie finit par le coucou ; rien n'est allumé avant les coups")
            n = page.locator(".ho-etoile").count(); page.wait_for_function("(n) => document.querySelectorAll('.ho-etoile.allumee').length === n", arg=n, timeout=20000); page.wait_for_timeout(400)
            check(dits(page)[-1].startswith("Écoute l'horloge de la tour"), f"{vue} : {n} coups, {n} étoiles"); page.screenshot(path=str(OUT / f"coucou-{vue}.png")); auditer(page, f"le coucou ({vue})"); mesurer(page, f"le coucou ({vue})")
            faux = page.evaluate("(n) => Array.from(document.querySelectorAll('.ho-coups')).map((b) => b.dataset.nombre).find((x) => Number(x) !== n)", n); milieu(page, cdp, f'.ho-coups[data-nombre="{faux}"]'); page.wait_for_timeout(300)
            check(dits(page)[-1] == "Écoute encore, et compte avec tes doigts.", f"{vue} : un autre nombre : l'horloge sonne encore")
            page.wait_for_function("(n) => document.querySelectorAll('.ho-etoile.allumee').length < n", arg=n, timeout=8000)
            milieu(page, cdp, f'.ho-coups[data-nombre="{n}"]'); page.wait_for_timeout(250); check(dits(page)[-1].startswith("Oui ! ") and " coups : il est " in dits(page)[-1], f"{vue} : le bon nombre ({dits(page)[-1]})")
            try: page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); ok = True
            except Exception: ok = False
            check(ok, f"{vue} : après le coucou, la partie est finie"); ctx.close()

            ctx, page, cdp = contexte(browser, C, donnees(C, level=4), [{"kind": "suite", "groupe": "jours", "cible": "x", "depuis": "lundi"}], vp=vp, scenes=True, reduit=reduit)
            ouvrir(page, C); page.wait_for_function("() => window.__archipelTest.scene === 'train-des-jours'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            auditer(page, f"le train ({vue})"); mesurer(page, f"le train ({vue})"); page.screenshot(path=str(OUT / f"le-train-{vue}.png"))
            for j in ("jeudi", "lundi", "dimanche", "mardi", "samedi", "vendredi", "mercredi"): milieu(page, cdp, f'.ca-touche[data-jour="{j}"] .ca-prise')
            attendre(page, 1); check("Mardi, c'est le jour de la planète Mars." in dits(page) and "Bravo ! Sept wagons, sept jours. Et après dimanche, la semaine recommence." in dits(page), f"{vue} : les sept wagons ont parlé, et le jeu commence")
            milieu(page, cdp, 'button[data-t="mardi"]'); page.wait_for_function("() => window.__archipelTest.scene === 'arbre-des-saisons'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            auditer(page, f"le grand arbre ({vue})"); mesurer(page, f"le grand arbre ({vue})")
            for i, s in enumerate(("printemps", "ete", "automne", "hiver")):
                milieu(page, cdp, ".ca-arbre .ca-prise"); page.wait_for_timeout(1100)
                if i == 2: page.screenshot(path=str(OUT / f"grand-arbre-{vue}.png"))
            check(dits(page)[-1] == "Et voilà, une année est passée !" or page.locator(".gommette-rituel, .mapwrap").count() > 0, f"{vue} : quatre appuis, une année ({dits(page)[-1]})")
            try: page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); ok = True
            except Exception: ok = False
            check(ok, f"{vue} : après l'année, la partie est finie"); ctx.close()
        # le coucou attend pendant « Revenir à la carte ? » ; le bouton passe la découverte
        ctx, page, cdp = contexte(browser, H, donnees(H, level=5, vieux=["TEMPS.HEURE"]), [{"kind": "trouver", "cible": "03:15"}], scenes=True, exercices=1)
        ouvrir(page, H); attendre(page, 1); check(page.evaluate("() => window.__archipelTest.scene") is None, "l'enfant connaît la petite aiguille : pas de découverte")
        milieu(page, cdp, 'button[data-t="03:15"]'); page.wait_for_function("() => document.querySelectorAll('.ho-etoile.allumee').length === 1", timeout=20000)
        page.click('[aria-label="Retour à la carte"]'); page.wait_for_timeout(300); n = page.locator(".ho-etoile.allumee").count(); page.wait_for_timeout(3500)
        check(page.locator(".ho-etoile.allumee").count() <= n + 1 and dits(page)[-1] == "Tu veux revenir à la carte ?", f"« Revenir à la carte ? » : l'horloge ne sonne pas derrière la fenêtre ({n}, puis {page.locator('.ho-etoile.allumee').count()})")
        page.click("text=Non, je reste"); total = page.locator(".ho-etoile").count(); page.wait_for_function("(n) => document.querySelectorAll('.ho-etoile.allumee').length === n", arg=total, timeout=20000); check(True, "« Non, je reste » : elle finit de sonner")
        ctx.close()

        # l'oreille, puis Plume, coup sur coup : les étoiles qu'on demande de compter restent allumées
        ctx, page, cdp = contexte(browser, H, donnees(H, level=5, vieux=["TEMPS.HEURE"]), [{"kind": "trouver", "cible": "03:15"}], scenes=True, exercices=1, duree=900)
        ouvrir(page, H); attendre(page, 1); page.wait_for_timeout(1200); milieu(page, cdp, 'button[data-t="03:15"]'); page.wait_for_selector(".ho-coucou", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(400)
        n = page.locator(".ho-etoile").count(); page.click('[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(200)
        for _ in range(2): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(200)
        page.wait_for_timeout(2600)
        check(page.locator(".ho-etoile.allumee").count() == n and dits(page)[-1].endswith("Compte les étoiles."), f"l'oreille, puis deux aides : {n} étoiles à compter, toujours là ({page.locator('.ho-etoile.allumee').count()}, {dits(page)[-1]})")
        ctx.close()

    # ---------- Les réglages ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, H, donnees(H, attendreConsigne=True, vieux=["TEMPS.HEURE"]), [{"kind": "regler", "cible": "03:00", "depart": "01:00"}], duree=2600)
        ouvrir(page, H); page.wait_for_function("() => window.__archipelTest.n >= 1"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
        c = page.evaluate(CADRAN_JS); trace(page, cdp, arc(c, 100, 1, 4)); fleche(page, cdp, "Avancer"); cloche(page, cdp); page.wait_for_timeout(300)
        check(angles(page) == [30, 0] and dits(page)[-1] == "Mets l'horloge à trois heures.", f"pendant la question, ni le doigt, ni la flèche, ni la cloche ne répondent ({angles(page)})")
        page.wait_for_timeout(2700); fleche(page, cdp, "Avancer"); page.wait_for_timeout(700); fleche(page, cdp, "Avancer"); page.wait_for_timeout(700); cloche(page, cdp); check(suivant(page, 1, "apres-question"), "la question finie, l'horloge répond")
        ctx.close()
        # au clavier : les flèches, la cloche, les cases, la roue sont des boutons
        ctx, page, cdp = contexte(browser, H, donnees(H, level=2, vieux=["TEMPS.HEURE"]), [{"kind": "regler", "cible": "05:00", "depart": "03:00"}, {"kind": "aiguille", "cible": "grande", "depart": "02:00"}])
        ouvrir(page, H); attendre(page, 1)
        for _ in range(2): page.locator('.stage .es-fleche[aria-label^="Avancer"]').focus(); page.keyboard.press("Enter"); page.wait_for_timeout(700)
        page.locator(".stage .ho-cloche").focus(); page.keyboard.press("Space"); check(suivant(page, 1, "clavier"), "au clavier : deux fois la flèche, puis la cloche : réussi")
        attendre(page, 2); page.locator('.stage .mc-bouton[data-z="grande"]').focus(); page.keyboard.press("Enter"); check(suivant(page, 2, "clavier-aiguille"), "au clavier : la grande aiguille : réussi"); ctx.close()
        ctx, page, cdp = contexte(browser, C, donnees(C, level=3), [{"kind": "roue", "cible": "printemps", "depuis": "hiver"}, {"kind": "case", "cible": "9"}])
        ouvrir(page, C); attendre(page, 1); page.locator('.stage .es-fleche[aria-label$="d\'après"]').focus(); page.keyboard.press("Enter"); check(suivant(page, 1, "clavier-roue"), "au clavier : la roue de l'année : réussi")
        attendre(page, 2); page.locator('.stage .ca-date[data-date="9"]').focus(); page.keyboard.press("Enter"); check(suivant(page, 2, "clavier-case"), "au clavier : la case du neuf : réussi"); ctx.close()
        ctx, page, cdp = contexte(browser, C, donnees(C, level=3), [{"kind": "roue", "cible": "ete", "depuis": "printemps"}], reduit=True)
        ouvrir(page, C); attendre(page, 1)
        check(page.evaluate("() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length") == 0, "« Réduire les animations » : aucune animation sans fin")
        ctx2, p2, c2 = contexte(browser, H, donnees(H, level=2, vieux=["TEMPS.HEURE"]), [{"kind": "trouver", "cible": "04:00"}], reduit=True)
        ouvrir(p2, H); attendre(p2, 1)
        for _ in range(4): p2.click('[aria-label="Demander un indice à Plume"]'); p2.wait_for_timeout(160)
        cadre = p2.evaluate("() => { const e = document.querySelector('.stage .glow'); return e ? getComputedStyle(e).boxShadow : 'rien'; }")
        check("194, 122, 0" in cadre, f"« Réduire les animations » : l'horloge qui brille a un cadre fixe ({cadre[:60]})"); p2.screenshot(path=str(OUT / "reduit-aide.png")); ctx2.close()
        fleche(page, cdp, "Tourner vers la saison d'après"); page.wait_for_timeout(60); check(page.evaluate("() => Array.from(document.querySelectorAll('.stage .ca-etat')).filter((g) => g.getAttribute('opacity') === '1').map((g) => g.dataset.saison).join()") == "ete", "l'été est là d'un coup"); ctx.close()

    # ---------- Premiers pas ----------
    if partie("premiers"):
        ctx, page, cdp = contexte(browser, C, donnees(C, level=6, parcours="premiers", minutes=8), exercices=6, vp=PORTRAIT)
        page.click(".kid"); page.wait_for_timeout(500); page.click('[data-isl="ciel"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
        check(sorted(page.evaluate("() => Array.from(document.querySelectorAll('.a-pastille[data-act]')).map((x) => x.dataset.act)")) == ["calendrier", "espace"], "Premiers pas : le calendrier et l'espace ; l'horloge attend"); page.screenshot(path=str(OUT / "premiers-ile.png"))
        page.click('.a-pastille[data-act="calendrier"]')
        for n in range(1, 7):
            it = attendre(page, n)
            if not check(it["level"] <= 3 and it["skill"] in ("TEMPS.MOMENTS", "TEMPS.JOURNEE", "TEMPS.SAISONS") and (it["kind"] == "ranger" or it["kind"] == "roue" or len(it["choix"]) == 2), f"Premiers pas : {it['kind']} « {it['cible']} », niveau {it['level']}, {len(it.get('choix') or [])} réponses"): break
            if n == 1: page.wait_for_timeout(500); page.screenshot(path=str(OUT / "premiers-1.png")); mesurer(page, "Premiers pas, premier exercice")
            if it["kind"] == "ranger":
                for x in it["ordre"]: page.click(f'.stage .es-carte[data-t="{x}"]'); page.wait_for_timeout(620)
            elif it["kind"] == "roue":
                avant = len(dits(page))
                for _ in range(4):
                    if page.evaluate("() => window.__archipelTest.n") > n or any("Oui ! C'est" in t for t in dits(page)[avant:]): break
                    fleche(page, cdp, "Tourner vers la saison d'après"); page.wait_for_timeout(1300)
            else:
                bonne = {"ete-habits": "chapeau", "hiver-habits": "gants", "hiver-neige": "bonhomme"}.get(it["cible"], it["cible"]); page.click(f'.stage button[data-t="{bonne}"]')
            check(suivant(page, n, f"premiers-{n}"), f"Premiers pas : exercice {n}, réussi")
        ctx.close()
    browser.close()

print(f"\n{'TOUT VA BIEN' if not errors else str(len(errors)) + ' ÉCHEC(S)'}")
for e in errors: print(" -", e)
sys.exit(1 if errors else 0)
