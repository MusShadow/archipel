"""Test de bout en bout (livraison 6, lot 3) : l'île du Ciel et « Le voyage dans l'espace », chez Nova, au doigt, comme sur
l'iPad Pro 11 (paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- la carte a huit îles, tous les noms se lisent, même en portrait ; l'île du Ciel s'ouvre, son décor vit la nuit ;
- le ciel : ce qu'on touche est nommé ; un doigt juste à côté compte pour ce qu'on cherche ; un doigt sur le ciel étoilé
  allume une étoile ;
- l'enfant fait descendre le Soleil avec son doigt, et la nuit tombe ; il fait tourner la Terre jusqu'à la nuit sur la
  maison ; il fait faire son tour à la Lune ; les flèches font la même chose ; un simple appui n'est jamais une erreur ;
- chaque astre de chaque scène répond au doigt posé en son milieu, dans les deux orientations ; le nom d'une planète
  touchée s'écrit ;
- nommer une planète : un temps de silence, puis trois bulles ; un appui long sur « Dit tout seul » compte à l'oral ;
- ranger les planètes et les images du voyage ; la planète qui manque ; les devinettes, avec Pluton ; les questions ;
- tourner l'iPad au milieu d'un exercice : la scène se redessine, et garde ce que l'enfant a fait ;
- les quatre aides de chaque sorte d'exercice ; la visite des planètes, juste avant la première question sur elles, même en
  pleine partie ; le compte à rebours à la fin ; « Revenir à la carte ? » pendant que le Soleil descend ;
- « Répondre après la question », « Réduire les animations », le clavier, « Premiers pas » ;
- tout tient dans l'écran, cibles d'au moins 78 px, axe-core (WCAG 2.1 A et AA) sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/espace.py [dist/index.html] [dossier_captures]
"""
import math, os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-espace")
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
VUES = (("paysage", PAYSAGE), ("portrait", PORTRAIT))
PLANETES = ["mercure", "venus", "terre", "mars", "jupiter", "saturne", "uranus", "neptune"]
errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg, flush=True)
    return cond

def donnees(level=1, reglages=None, **plus):
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {}, "flags": {}, "log": [],
         "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {"espace": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1",
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil", **(reglages or {})}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d;
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, exercices: %d, espace: %s,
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
# le milieu d'un astre (sa zone), à d points sous son bord si « bas » est donné
ZONE_JS = """([z, k, bas]) => { const b = document.querySelectorAll(`.stage .mc-bouton[data-z="${z}"]`)[k]; if (!b) return null; const r = b.nextElementSibling.querySelector('.mc-trait').getBoundingClientRect(); return [r.left + r.width / 2, bas == null ? r.top + r.height / 2 : r.bottom + bas]; }"""
def toucher(page, cdp, z, k=0, bas=None):
    pt = page.evaluate(ZONE_JS, [z, k, bas])
    if pt: doigt(cdp, *pt)
    page.wait_for_timeout(160)
    return pt
def fleche(page, cdp, nom):
    r = page.locator(f'.stage .es-fleche[aria-label^="{nom}"] circle').bounding_box()
    doigt(cdp, r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
# où est une image posée dans la scène, et combien mesure une unité du dessin à l'écran
POSE_JS = """(sel) => { const g = document.querySelector(`.stage ${sel}`), m = document.querySelector('.stage .es-svg').getScreenCTM(), t = /translate\\(([-\\d.]+) ([-\\d.]+)/.exec(g.getAttribute('transform')) || [0, g.getAttribute('cx'), g.getAttribute('cy')]; return [m.a * t[1] + m.e, m.d * t[2] + m.f, m.a]; }"""
CENTRE_JS = """() => { const t = /rotate\\(([-\\d.]+) ([-\\d.]+) ([-\\d.]+)/.exec(document.querySelector('.stage .es-globe').getAttribute('transform')), m = document.querySelector('.stage .es-svg').getScreenCTM(); return [m.a * t[2] + m.e, m.d * t[3] + m.f, m.a, Number(t[1])]; }"""
def arc(cx, cy, r, de, a, n): return [(cx + r * math.sin(math.radians(de + (a - de) * i / n)), cy - r * math.cos(math.radians(de + (a - de) * i / n))) for i in range(n + 1)]

# ---------- La page ----------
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
    page.click(".kid"); page.wait_for_selector('[data-isl="ciel"]'); pret(500)
    page.click('[data-isl="ciel"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="espace"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap, .es-lancement')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
noms_ecrits = lambda page: page.evaluate("() => Array.from(document.querySelectorAll('.stage .es-nom.vu text')).map((t) => t.textContent)")
opacite = lambda page, sel: page.evaluate("(s) => Number(document.querySelector(`.stage ${s}`).getAttribute('opacity'))", sel)
def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
# Les scènes, les cartes et les boutons tiennent dans l'écran, sans passer sur les points, les boutons du haut ou l'astuce ;
# les cibles de l'enfant font au moins 78 px ; Nova ne couvre pas une réponse.
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className.baseVal ?? e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden';
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  for (const el of Array.from(document.querySelectorAll('.stage svg.es-svg, .stage button, .stage .es-fleche, .stage .es-cases, .stage .es-rangee, .stage .es-hublot')).filter(vu)) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(c) + ' : ' + nom(el));
  }
  for (const el of Array.from(document.querySelectorAll('.stage button:not(.vh-adulte), .stage .mc-bouton, .stage .es-fleche')).filter(vu)) { const r = el.getBoundingClientRect(); if (r.width < 78 || r.height < 78) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of Array.from(document.querySelectorAll('.stage button, .stage .es-fleche')).filter(vu)) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .2 && r.top < hote.bottom) out.push('sous Nova : ' + nom(el)); }
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- La carte et l'île ----------
    if partie("carte"):
        for vue, vp in VUES + (("mini, paysage", {"width": 1133, "height": 744}), ("mini, portrait", {"width": 744, "height": 1133})):
            ctx, page, cdp = contexte(browser, donnees(), vp=vp)
            page.click(".kid"); page.wait_for_selector(".ile-carte"); page.wait_for_timeout(2600)
            caches = page.evaluate("""() => { const c = (e) => e.getBoundingClientRect(), x = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
              const noms = Array.from(document.querySelectorAll('.ile-nom')), sur = [...document.querySelectorAll('.carte-plume [data-plume], .maptip, .hud button')];
              return noms.flatMap((n) => [...sur.filter((s) => x(c(s), c(n))).map((s) => n.textContent + ' sous ' + (s.className.baseVal ?? s.className)), ...noms.filter((o) => o !== n && x(c(o), c(n))).map((o) => n.textContent + ' et ' + o.textContent)]); }""")
            check(page.locator(".ile-carte").count() == 8 and not caches, f"la carte ({vue}) : huit îles, et tous les noms se lisent{(' ; ' + str(caches[:3])) if caches else ''}")
            if "mini" not in vue: page.screenshot(path=str(OUT / f"carte-{vue}.png"))
            page.click('[data-isl="ciel"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(1200)
            check(page.evaluate("() => Array.from(document.querySelectorAll('.a-pastille[data-act]')).map((x) => x.dataset.act)").count("espace") == 1, f"l'île du Ciel ({vue}) : le lieu « L'espace »")
            page.screenshot(path=str(OUT / f"ile-{vue.replace(', ', '-')}.png"))
            if "mini" not in vue: auditer(page, f"l'île du Ciel ({vue})")
            ctx.close()

    # ---------- Le ciel, le Soleil, le jour ou la nuit (niveau 1) ----------
    if partie("ciel"):
        for vue, vp in VUES:
            imposes = [{"kind": "ciel", "cible": "etoile", "ciel": "nuit"}, {"kind": "ciel", "cible": "lune", "ciel": "jour"}, {"kind": "soleil", "cible": "nuit"}, {"kind": "soleil", "cible": "jour"}, {"kind": "moment", "cible": "etoiles"}]
            ctx, page, cdp = contexte(browser, donnees(), imposes, vp=vp)
            ouvrir(page); it = attendre(page, 1)
            check("C'est la nuit. Touche une étoile." in dits(page), f"{vue} : « Le voyage dans l'espace » s'ouvre depuis l'île du Ciel")
            page.screenshot(path=str(OUT / f"nuit-{vue}.png")); auditer(page, f"le ciel de la nuit ({vue})"); mesurer(page, f"le ciel de la nuit ({vue})")
            toucher(page, cdp, "lune")
            check(dits(page)[-1] == "Ça, c'est la Lune. Cherche une étoile.", f"{vue} : ce qu'on touche est nommé ({dits(page)[-1]})")
            toucher(page, cdp, "etoile", 3); check(suivant(page, 1, "etoile"), f"{vue} : n'importe quelle étoile compte")
            attendre(page, 2); page.screenshot(path=str(OUT / f"jour-{vue}.png")); mesurer(page, f"le ciel du jour ({vue})")
            toucher(page, cdp, "lune", bas=12); check(suivant(page, 2, "lune"), f"{vue} : la Lune, en plein jour, un doigt 12 points en dessous")
            # le Soleil suit le doigt ; lâché trop haut, rien n'est compté ; caché, la nuit est là
            attendre(page, 3); mesurer(page, f"le Soleil qui descend ({vue})")
            x, y, k = page.evaluate(POSE_JS, ".es-soleil")
            n = len(dits(page)); trace(page, cdp, [(x, y), (x, y + 20 * k), (x, y + 45 * k)]); page.wait_for_timeout(200)
            check(dits(page)[n:] == ["C'est presque ça. Encore un peu !"] and page.evaluate("() => window.__archipelTest.n") == 3, f"{vue} : le Soleil lâché à mi-chemin : on continue ({dits(page)[n:]})")
            # un simple appui sur le Soleil, un geste vers le haut : jamais une erreur, Nova montre le geste
            x, y, k = page.evaluate(POSE_JS, ".es-soleil"); n = len(dits(page)); doigt(cdp, x, y); page.wait_for_timeout(250); apres = page.evaluate(POSE_JS, ".es-soleil")
            trace(page, cdp, [(x, y), (x, y - 10 * k), (x, y - 24 * k)]); page.wait_for_timeout(250)
            geste = "Pose ton doigt sur le Soleil, et fais-le glisser vers le bas."
            check(dits(page)[n:] == [geste, geste] and abs(apres[1] - y) < 1 and not stockees(page)["profiles"][0]["log"][2:], f"{vue} : un simple appui, ou le Soleil tiré vers le haut : Nova montre le geste, sans erreur ({dits(page)[n:]})")
            x, y, k = page.evaluate(POSE_JS, ".es-soleil")
            bas = min(vp["height"] - 6, y + 460 * k)
            trace(page, cdp, [(x, y + (bas - y) * i / 14) for i in range(15)]); page.wait_for_timeout(120)
            check(opacite(page, ".es-etoiles") == 1 and opacite(page, ".es-jour") == 0, f"{vue} : le Soleil descend avec le doigt, et la nuit tombe, avec ses étoiles")
            page.screenshot(path=str(OUT / f"soleil-couche-{vue}.png"))
            check(suivant(page, 3, "soleil-nuit"), f"{vue} : la nuit : réussi")
            attendre(page, 4); fleche(page, cdp, "Faire descendre"); page.wait_for_timeout(900)
            check(dits(page)[-1] == "Là, il fait nuit. Pour que le jour vienne, fais monter le Soleil.", f"{vue} : la flèche du bas, quand on veut le jour : Nova explique")
            fleche(page, cdp, "Faire monter"); check(suivant(page, 4, "soleil-jour"), f"{vue} : la flèche du haut, et le jour se lève")
            attendre(page, 5); page.screenshot(path=str(OUT / f"moment-{vue}.png")); auditer(page, f"le jour ou la nuit ({vue})"); mesurer(page, f"le jour ou la nuit ({vue})")
            page.click('.stage [data-t="jour"]'); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Le jour, le ciel est trop clair pour voir les étoiles. Cherche encore.", f"{vue} : l'autre image : Nova explique")
            page.click('.stage [data-t="nuit"]'); check(suivant(page, 5, "moment"), f"{vue} : les étoiles, la nuit : réussi")
            ctx.close()
            # le ciel est plein de petits points : le doigt posé sur l'un d'eux allume une étoile
            ctx, page, cdp = contexte(browser, donnees(), [{"kind": "ciel", "cible": "etoile", "ciel": "nuit"}], vp=vp)
            ouvrir(page); attendre(page, 1); m = page.evaluate("() => { const m = document.querySelector('.stage .es-svg').getScreenCTM(); return [m.a, m.e, m.f]; }")
            X, Y = (400, 300) if vue == "paysage" else (420, 640)
            page.evaluate("() => { window.__allumees = 0; new MutationObserver((l) => { for (const x of l) for (const n of x.addedNodes) if (n.classList?.contains('es-allumee')) window.__allumees++; }).observe(document.querySelector('.stage'), { childList: true, subtree: true }); }")
            doigt(cdp, m[0] * X + m[1], m[0] * Y + m[2]); page.wait_for_timeout(200); page.screenshot(path=str(OUT / f"etoile-allumee-{vue}.png"))
            check(page.evaluate("() => window.__allumees") == 1, f"{vue} : un doigt sur le ciel étoilé y allume une étoile")
            check(suivant(page, 1, "etoile-allumee"), f"{vue} : et c'est une étoile trouvée : réussi")
            ctx.close()

    # ---------- La Terre qui tourne, la Lune qui fait son tour, les questions (niveau 2) ----------
    if partie("terre"):
        for vue, vp in VUES:
            imposes = [{"kind": "terre", "cible": "nuit"}, {"kind": "terre", "cible": "jour"}, {"kind": "orbite", "cible": "lune"}, {"kind": "orbite", "cible": "terre"}, {"kind": "question", "cible": "eclaire-lune"}]
            ctx, page, cdp = contexte(browser, donnees(level=2), imposes, vp=vp)
            ouvrir(page); attendre(page, 1)
            page.screenshot(path=str(OUT / f"terre-{vue}.png")); auditer(page, f"la Terre qui tourne ({vue})"); mesurer(page, f"la Terre qui tourne ({vue})")
            check(opacite(page, ".es-maison-jour") == 1, f"{vue} : au départ, il fait jour sur la maison")
            cx, cy, k, rot = page.evaluate(CENTRE_JS)
            trace(page, cdp, arc(cx, cy, 120 * k, 60, 85, 6)); page.wait_for_timeout(200)
            check(abs(page.evaluate(CENTRE_JS)[3] - rot - 25) < 3, f"{vue} : la Terre suit le doigt (25° demandés, {page.evaluate(CENTRE_JS)[3] - rot:.0f}° tournés)")
            check(dits(page)[-1] in ("Il fait encore jour sur la maison. Fais encore tourner la Terre.", "C'est presque ça. Encore un peu !"), f"{vue} : le doigt levé en route n'est pas une erreur ({dits(page)[-1]})")
            for _ in range(8):
                if page.evaluate("() => window.__archipelTest.n") > 1 or any("tourne le dos au Soleil" in t for t in dits(page)): break
                trace(page, cdp, arc(cx, cy, 120 * k, 60, 105, 9)); page.wait_for_timeout(250)
            check(opacite(page, ".es-maison-jour") == 0 and suivant(page, 1, "terre-nuit"), f"{vue} : la maison tourne le dos au Soleil, sa fenêtre s'allume : réussi")
            attendre(page, 2)
            for _ in range(8):
                if page.evaluate("() => window.__archipelTest.n") > 2 or any("du côté du Soleil : c'est le jour" in t for t in dits(page)): break
                fleche(page, cdp, "Tourner la Terre vers la gauche"); page.wait_for_timeout(750)
            check(suivant(page, 2, "terre-jour"), f"{vue} : avec la flèche, jusqu'au jour : réussi")
            attendre(page, 3); page.screenshot(path=str(OUT / f"lune-{vue}.png")); mesurer(page, f"la Lune qui tourne ({vue})")
            x, y, k = page.evaluate(POSE_JS, ".es-astre"); cx, cy, _ = page.evaluate(POSE_JS, ".es-chemin"); r = math.hypot(x - cx, y - cy); a0 = math.degrees(math.atan2(x - cx, cy - y))
            n = len(dits(page)); doigt(cdp, cx, cy); page.wait_for_timeout(200)
            check(dits(page)[n:] == ["Pose ton doigt sur la Lune, et fais-la glisser."], f"{vue} : un doigt ailleurs : Nova dit où le poser")
            trace(page, cdp, arc(cx, cy, r, a0, a0 - 150, 24)); page.wait_for_timeout(250)
            check(dits(page)[-1] == "Continue, jusqu'au bout du tour.", f"{vue} : à mi-chemin, on continue")
            trace(page, cdp, arc(cx, cy, r, a0 - 150, a0 - 352, 32)); check(suivant(page, 3, "orbite-lune"), f"{vue} : la Lune a fait tout le tour, au doigt, en deux fois : réussi")
            attendre(page, 4); mesurer(page, f"la Terre autour du Soleil ({vue})")
            page.screenshot(path=str(OUT / f"annee-{vue}.png"))
            n = len(dits(page)); fleche(page, cdp, "Faire avancer la Terre"); page.wait_for_timeout(560)
            check(len(dits(page)) == n, f"{vue} : un doigt sur la flèche n'est pas un doigt posé à côté de la Terre ({dits(page)[n:]})")
            for _ in range(5): fleche(page, cdp, "Faire avancer la Terre"); page.wait_for_timeout(560)
            check(suivant(page, 4, "orbite-terre"), f"{vue} : la Terre autour du Soleil, avec la flèche : réussi")
            attendre(page, 5); page.screenshot(path=str(OUT / f"question-{vue}.png")); auditer(page, f"une question ({vue})"); mesurer(page, f"une question ({vue})")
            page.click('.stage [data-t="lampe"]'); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Une lampe de poche n'éclaire pas si loin. Cherche encore.", f"{vue} : une image fausse explique")
            page.click('.stage [data-t="soleil"]'); check(suivant(page, 5, "question"), f"{vue} : le Soleil éclaire la Lune : réussi")
            ctx.close()

    # ---------- Les planètes : toucher, nommer, ranger, deviner (niveaux 3 à 5), le voyage (niveau 6) ----------
    if partie("planetes"):
        for vue, vp in VUES:
            imposes = [{"kind": "toucher", "cible": "mars"}, {"kind": "nommer", "cible": "saturne"}, {"kind": "nommer", "cible": "uranus"}, {"kind": "ranger", "cible": "petites"}, {"kind": "ranger", "cible": "toutes"},
                       {"kind": "manque", "cible": "neptune"}, {"kind": "devinette", "cible": "pluton"}, {"kind": "taille", "cible": "terre"}, {"kind": "voyage", "cible": "lune"}]
            ctx, page, cdp = contexte(browser, donnees(level=4), imposes, vp=vp)
            ouvrir(page); attendre(page, 1)
            page.screenshot(path=str(OUT / f"planetes-{vue}.png")); auditer(page, f"les planètes ({vue})"); mesurer(page, f"les planètes ({vue})")
            check(page.locator(".es-nom.vu").count() == 0, f"{vue} : aucun nom n'est écrit avant")
            toucher(page, cdp, "terre")
            check(dits(page)[-1] == "Ça, c'est la Terre. Cherche Mars." and noms_ecrits(page) == ["La Terre"], f"{vue} : la planète touchée est nommée, et son nom s'écrit")
            toucher(page, cdp, "mars", bas=10); check(suivant(page, 1, "mars"), f"{vue} : Mars, un doigt 10 points sous elle : réussi")
            it = attendre(page, 2); avant = len(dits(page)); page.wait_for_timeout(700)
            check(len(dits(page)) == avant, f"{vue}, nommer : un temps de silence pour répondre tout haut")
            page.wait_for_function("(n) => (window.__spoken || []).length >= n", arg=avant + 3, timeout=8000)
            check(len(set(dits(page)[-3:])) == 3 and "Saturne." in dits(page)[-3:], f"{vue} : puis les trois bulles parlent ({dits(page)[-3:]})")
            page.screenshot(path=str(OUT / f"nommer-{vue}.png")); auditer(page, f"nommer ({vue})"); mesurer(page, f"nommer ({vue})")
            page.click('.stage [data-t="saturne"]'); check(suivant(page, 2, "nommer"), f"{vue} : la bonne bulle : réussi")
            attendre(page, 3); page.wait_for_timeout(500)
            b = page.locator(".vh-adulte").bounding_box()
            page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
            check(suivant(page, 3, "adulte"), f"{vue} : un appui long sur « Dit tout seul » : réussi")
            log = stockees(page)["profiles"][0]["log"][-1]
            check(log["correct"] and log["form"] == "recit" and log["skill"] == "CIEL.PLANETES", f"{vue} : compté comme une vraie réussite, dite à l'oral ({log['skill']})")
            for n, ordre in ((4, PLANETES[:4]), (5, PLANETES)):
                attendre(page, n); mesurer(page, f"ranger {len(ordre)} planètes ({vue})")
                if n == 5: page.screenshot(path=str(OUT / f"ranger-{vue}.png")); auditer(page, f"ranger les planètes ({vue})")
                page.click(f'.stage [data-t="{ordre[2]}"]'); page.wait_for_timeout(200)
                check(dits(page)[-1] == "Ça, c'est la Terre. Elle est plus loin du Soleil. Cherche encore.", f"{vue} : trop loin : nommée, puis on cherche plus près")
                for z in ordre: page.click(f'.stage [data-t="{z}"]'); page.wait_for_timeout(620)
                check(suivant(page, n, f"ranger-{n}"), f"{vue} : {len(ordre)} planètes rangées, en partant du Soleil : réussi")
            attendre(page, 6); page.screenshot(path=str(OUT / f"manque-{vue}.png")); mesurer(page, f"la planète qui manque ({vue})")
            page.click('.stage [data-t="neptune"]'); check(suivant(page, 6, "manque"), f"{vue} : la planète qui manque : réussi")
            attendre(page, 7); page.screenshot(path=str(OUT / f"pluton-{vue}.png")); mesurer(page, f"la devinette de Pluton ({vue})")
            toucher(page, cdp, "mercure")
            check(dits(page)[-1].startswith("Ça, c'est Mercure. Écoute encore. Je suis toute petite") and "Pluton" not in dits(page)[-1], f"{vue} : la devinette ne donne pas le nom")
            toucher(page, cdp, "pluton"); check(suivant(page, 7, "pluton"), f"{vue} : Pluton, la planète naine : réussi")
            attendre(page, 8); page.screenshot(path=str(OUT / f"tailles-{vue}.png")); auditer(page, f"les tailles ({vue})"); mesurer(page, f"les tailles ({vue})")
            toucher(page, cdp, "jupiter"); check(dits(page)[-1] == "Ça, c'est Jupiter. Cherche la Terre.", f"{vue} : Jupiter, nommée")
            toucher(page, cdp, "terre"); check(suivant(page, 8, "taille"), f"{vue} : la Terre, toute petite, se touche sans mal : réussi")
            attendre(page, 9); page.screenshot(path=str(OUT / f"voyage-{vue}.png")); auditer(page, f"le voyage vers la Lune ({vue})"); mesurer(page, f"le voyage vers la Lune ({vue})")
            page.click('.stage [data-t="voyage-3"]'); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Ça, c'est pour plus tard. Cherche ce qui se passe avant.", f"{vue} : une image trop tôt")
            for i in range(1, 5): page.click(f'.stage [data-t="voyage-{i}"]'); page.wait_for_timeout(620)
            check(suivant(page, 9, "voyage"), f"{vue} : le voyage vers la Lune, dans l'ordre : réussi")
            ctx.close()

    # ---------- Chaque astre répond au doigt posé en son milieu ----------
    if partie("zones"):
        for vue, vp in VUES:
            for quoi, imp in (("les planètes et Pluton", {"kind": "devinette", "cible": "jupiter"}), ("les tailles", {"kind": "taille", "cible": "jupiter"}), ("le ciel du jour", {"kind": "ciel", "cible": "nuage", "ciel": "jour"}), ("le ciel de la nuit", {"kind": "ciel", "cible": "filante", "ciel": "nuit"})):
                ctx, page, cdp = contexte(browser, donnees(level=5), [imp], vp=vp, duree=20)
                ouvrir(page); attendre(page, 1)
                ids = page.evaluate("() => Array.from(document.querySelectorAll('.stage .mc-bouton')).map((b) => b.dataset.z)")
                rates, compte = [], {}
                for z in ids:
                    k = compte.get(z, 0); compte[z] = k + 1
                    if z == imp["cible"]: continue
                    nom = page.evaluate("(z) => document.querySelector(`.stage .mc-bouton[data-z=\"${z}\"]`)?.getAttribute('aria-label').toLowerCase()", z)
                    if not nom: rates.append((z, k, "la question est déjà finie")); break
                    n = len(dits(page)); toucher(page, cdp, z, k); page.wait_for_timeout(60)
                    entoure = page.evaluate("() => { const e = Array.from(document.querySelectorAll('.mc-touche')); return e.length === 1 ? e[0].dataset.z : e.length; }")
                    recus = dits(page)[n:]
                    if entoure != z or not any(nom in t.lower() or "petite pause" in t for t in recus): rates.append((z, k, entoure, recus[:1]))
                    # quatre erreurs de suite : l'appli propose une pause, qu'on refuse
                    if page.locator(".sheet").count(): page.click("text=Je continue"); page.wait_for_timeout(120)
                check(not rates, f"{vue}, {quoi} : les {len(ids)} zones répondent au doigt{(' ; ' + str(rates[:4])) if rates else ''}")
                toucher(page, cdp, imp["cible"]); check(suivant(page, 1, f"{imp['kind']}-{imp['cible']}"), f"{vue}, {quoi} : ce qu'on cherche est trouvé")
                ctx.close()

    # ---------- Tourner l'iPad au milieu d'un exercice ----------
    if partie("rotation"):
        ctx, page, cdp = contexte(browser, donnees(level=3), [{"kind": "toucher", "cible": "neptune"}, {"kind": "terre", "cible": "nuit"}, {"kind": "orbite", "cible": "lune"}])
        ouvrir(page); attendre(page, 1); toucher(page, cdp, "mars")
        page.set_viewport_size(PORTRAIT); page.wait_for_timeout(700)
        boite = page.evaluate("() => document.querySelector('.stage .es-svg').getAttribute('viewBox')")
        check(boite == "0 0 760 940" and noms_ecrits(page) == ["Mars"], f"l'iPad tourne : la scène passe en portrait, et « Mars » reste écrit ({boite})")
        mesurer(page, "les planètes, l'iPad vient de tourner")
        toucher(page, cdp, "neptune"); check(suivant(page, 1, "rotation"), "et l'exercice continue : réussi")
        attendre(page, 2); cx, cy, k, rot0 = page.evaluate(CENTRE_JS); trace(page, cdp, arc(cx, cy, 120 * k, 60, 80, 6)); page.wait_for_timeout(200)
        jour0, r0 = opacite(page, ".es-maison-jour"), page.evaluate(CENTRE_JS)[3]; page.set_viewport_size(PAYSAGE); page.wait_for_timeout(700)
        check(jour0 == 1, "la Terre un peu tournée : il fait encore jour sur la maison")
        # le Soleil passe du haut à la gauche : la maison tourne avec lui, d'un quart de tour, et garde son jour
        quart = (page.evaluate(CENTRE_JS)[3] - r0 + 540) % 360 - 180
        check(abs(quart + 90) < 3 and opacite(page, ".es-maison-jour") == 1, f"l'iPad tourne : la maison reste du même côté du Soleil ({quart:.0f}°)")
        mesurer(page, "la Terre, l'iPad vient de tourner")
        cx, cy, k, _ = page.evaluate(CENTRE_JS)
        for _ in range(8):
            if page.evaluate("() => window.__archipelTest.n") > 2 or any("tourne le dos au Soleil" in t for t in dits(page)): break
            trace(page, cdp, arc(cx, cy, 120 * k, 60, 105, 9)); page.wait_for_timeout(250)
        check(suivant(page, 2, "rotation-terre"), "la Terre tourne encore après la rotation de l'iPad : réussi")
        attendre(page, 3)
        for _ in range(3): fleche(page, cdp, "Faire avancer la Lune"); page.wait_for_timeout(560)
        page.set_viewport_size(PORTRAIT); page.wait_for_timeout(600)
        check(len(page.evaluate("() => document.querySelector('.es-trace').getAttribute('d')")) > 10, "la Lune garde le chemin déjà fait")
        for _ in range(3): fleche(page, cdp, "Faire avancer la Lune"); page.wait_for_timeout(560)
        check(suivant(page, 3, "rotation-lune"), "et finit son tour")
        ctx.close()

    # ---------- Les quatre aides de chaque sorte d'exercice, sur l'iPad mini ----------
    if partie("aides"):
        imposes = [{"kind": "ciel", "cible": "filante", "ciel": "nuit"}, {"kind": "soleil", "cible": "nuit"}, {"kind": "moment", "cible": "ombre"}, {"kind": "terre", "cible": "nuit"}, {"kind": "orbite", "cible": "terre"}, {"kind": "question", "cible": "robot"},
                   {"kind": "toucher", "cible": "mercure"}, {"kind": "nommer", "cible": "venus"}, {"kind": "ranger", "cible": "toutes"}, {"kind": "manque", "cible": "terre"}, {"kind": "devinette", "cible": "pluton"}, {"kind": "taille", "cible": "mercure"}, {"kind": "voyage", "cible": "lune"}]
        for vue, vp in (("paysage", {"width": 1133, "height": 744}), ("portrait", {"width": 744, "height": 1133})):
            for v in imposes:
                ctx, page, cdp = contexte(browser, donnees(level=6), [v], vp=vp, duree=20)
                ouvrir(page); attendre(page, 1); page.wait_for_timeout(300)
                for _ in range(4): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(200)
                check(page.locator(".stage .glow").count() > 0, f"iPad mini, {vue}, {v['kind']} « {v['cible']} » : la quatrième aide montre la réponse")
                mesurer(page, f"iPad mini, {vue}, {v['kind']} « {v['cible']} » après quatre aides")
                if v["kind"] in ("orbite", "devinette", "ranger"): page.screenshot(path=str(OUT / f"aides-{v['kind']}-{vue}.png"))
                ctx.close()

    # ---------- La visite des planètes, puis le compte à rebours ----------
    if partie("scenes"):
        for vue, vp, reduit in (("paysage", PAYSAGE, False), ("portrait", PORTRAIT, True)):
            ctx, page, cdp = contexte(browser, donnees(level=3), [{"kind": "toucher", "cible": "mars"}], vp=vp, scenes=True, reduit=reduit)
            ouvrir(page); page.wait_for_function("() => window.__archipelTest.scene === 'visite-planetes'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            check(dits(page)[-1].startswith("Voici le Soleil, et ses huit planètes."), f"{vue} : la visite des planètes passe avant la première question sur elles")
            auditer(page, f"la visite ({vue})"); mesurer(page, f"la visite ({vue})")
            for i, z in enumerate(["jupiter", "terre", "neptune", "mercure", "saturne", "mars", "uranus", "venus"]):
                toucher(page, cdp, z); page.wait_for_timeout(120)
                if i == 2: page.screenshot(path=str(OUT / f"visite-{vue}.png")); check(page.locator(".es-nom.vu").count() == 3, f"{vue} : le nom de chaque planète visitée reste écrit")
            check("Neptune. C'est la plus lointaine des huit planètes, et c'est là que le vent souffle le plus fort." in dits(page), f"{vue} : chaque planète dit son nom et un fait")
            attendre(page, 1); check("Bravo, tu as visité les huit planètes !" in dits(page), f"{vue} : les huit visitées, le jeu commence")
            toucher(page, cdp, "mars"); page.wait_for_selector(".es-lancement", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1100)
            check(any(t.startswith("Compte à rebours !") for t in dits(page)), f"{vue} : la partie finit par le compte à rebours")
            page.screenshot(path=str(OUT / f"rebours-{vue}.png")); auditer(page, f"le compte à rebours ({vue})"); mesurer(page, f"le compte à rebours ({vue})")
            page.click('.es-nombre[data-nombre="2"]'); page.wait_for_timeout(200)
            check(dits(page)[-1] == "Deux ! Cherche le cinq." and page.locator(".es-nombre.dit").count() == 0, f"{vue} : un nombre trop tôt redit celui qu'on cherche")
            for v in range(5, 0, -1): page.click(f'.es-nombre[data-nombre="{v}"]'); page.wait_for_timeout(260)
            page.wait_for_timeout(900 if reduit else 1700); page.screenshot(path=str(OUT / f"decollage-{vue}.png"))
            check("Décollage !" in dits(page), f"{vue} : cinq, quatre, trois, deux, un : la fusée décolle")
            try: page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); ok = True
            except Exception: ok = False
            check(ok, f"{vue} : après le décollage, la partie est finie")
            ctx.close()
        # la visite se passe quand on veut ; sans rien toucher, le compte à rebours avance tout seul
        ctx, page, cdp = contexte(browser, donnees(level=3), [{"kind": "toucher", "cible": "mars"}], scenes=True)
        ouvrir(page); page.wait_for_function("() => window.__archipelTest.scene === 'visite-planetes'", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
        page.click(".es-suite"); attendre(page, 1); check(True, "le bouton passe la visite")
        toucher(page, cdp, "mars"); page.wait_for_selector(".es-lancement", timeout=20000)
        page.wait_for_function("() => document.querySelector('.es-nombre.glow')", timeout=20000)
        check(dits(page)[-1] == "Cherche le cinq.", "sans un geste, Plume montre le nombre")
        page.wait_for_function("() => document.querySelectorAll('.es-nombre.dit').length === 1", timeout=20000); check(True, "puis le compte à rebours avance tout seul")
        ctx.close()
        # l'escalier arrive aux planètes en pleine partie : la visite les attend, une seule fois
        ctx, page, cdp = contexte(browser, donnees(level=2), [{"kind": "ciel", "cible": "lune", "ciel": "nuit"}, {"kind": "toucher", "cible": "mars"}, {"kind": "toucher", "cible": "venus"}], scenes=True, exercices=3)
        ouvrir(page); attendre(page, 1); check(page.evaluate("() => window.__archipelTest.scene") is None, "une partie qui commence par le ciel : pas de visite")
        toucher(page, cdp, "lune"); page.wait_for_function("() => window.__archipelTest.scene === 'visite-planetes'", timeout=20000)
        check(page.evaluate("() => window.__archipelTest.n") == 1 and not any("Touche Mars" in t for t in dits(page)), "la visite des planètes passe en pleine partie, avant « Touche Mars. »")
        page.wait_for_timeout(500); page.click(".es-suite"); attendre(page, 2); toucher(page, cdp, "mars"); suivant(page, 2, "visite-milieu"); attendre(page, 3)
        check(sum(t.startswith("Voici le Soleil, et ses huit planètes.") for t in dits(page)) == 1, "et elle ne revient pas avant la planète suivante")
        ctx.close()
        # « Revenir à la carte ? » pendant que le Soleil descend : rien ne parle par-dessus, et la partie attend
        ctx, page, cdp = contexte(browser, donnees(), [{"kind": "soleil", "cible": "nuit"}, {"kind": "ciel", "cible": "lune", "ciel": "jour"}])
        ouvrir(page); attendre(page, 1); fleche(page, cdp, "Faire descendre"); page.click('[aria-label="Retour à la carte"]'); page.wait_for_timeout(5000)
        check(dits(page)[-1] == "Tu veux revenir à la carte ?" and page.evaluate("() => window.__archipelTest.n") == 1, f"« Revenir à la carte ? » : le Soleil est couché, mais rien ne parle par-dessus ({dits(page)[-1]})")
        page.click("text=Non, je reste"); check(suivant(page, 1, "fenetre"), "« Non, je reste » : la nuit est là, et la partie continue")
        ctx.close()

    # ---------- Répondre après la question ; réduire les animations ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, donnees(attendreConsigne=True), [{"kind": "soleil", "cible": "nuit"}], duree=2600)
        ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
        pale = page.evaluate("() => Number(getComputedStyle(document.querySelector('.stage .mc-dessin')).opacity)"); x, y, k = page.evaluate(POSE_JS, ".es-soleil")
        trace(page, cdp, [(x, y + 40 * i) for i in range(9)]); fleche(page, cdp, "Faire descendre"); page.wait_for_timeout(300)
        check(pale < 0.7 and page.evaluate(POSE_JS, ".es-soleil")[1] == y, f"pendant la question, la scène est pâle, et ni le doigt ni la flèche ne bougent le Soleil (opacité {pale})")
        page.wait_for_timeout(2700); fleche(page, cdp, "Faire descendre"); check(suivant(page, 1, "apres-question"), "la question finie, la scène répond")
        ctx.close()
        # au clavier : chaque astre et chaque flèche est un bouton
        ctx, page, cdp = contexte(browser, donnees(level=3), [{"kind": "toucher", "cible": "mars"}, {"kind": "soleil", "cible": "jour"}])
        ouvrir(page); attendre(page, 1)
        page.locator('.stage .mc-bouton[data-z="venus"]').focus(); page.keyboard.press("Enter"); page.wait_for_timeout(200)
        check(dits(page)[-1] == "Ça, c'est Vénus. Cherche Mars.", "au clavier : Entrée touche la planète choisie")
        page.locator('.stage .mc-bouton[data-z="mars"]').focus(); page.keyboard.press("Space"); check(suivant(page, 1, "clavier"), "au clavier : Mars, avec la barre d'espace")
        attendre(page, 2); page.locator('.stage .es-fleche[aria-label^="Faire monter"]').focus(); page.keyboard.press("Enter")
        check(suivant(page, 2, "clavier-soleil"), "au clavier : la flèche fait lever le jour")
        ctx.close()
        ctx, page, cdp = contexte(browser, donnees(level=2), [{"kind": "soleil", "cible": "nuit"}, {"kind": "terre", "cible": "nuit"}, {"kind": "orbite", "cible": "lune"}], reduit=True)
        ouvrir(page); attendre(page, 1)
        SANS_FIN = "() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length"
        check(page.evaluate(SANS_FIN) == 0, "« Réduire les animations » : aucune animation sans fin")
        fleche(page, cdp, "Faire descendre"); page.wait_for_timeout(60)
        check(opacite(page, ".es-etoiles") == 1, "la nuit est là d'un coup"); suivant(page, 1, "reduit-soleil")
        attendre(page, 2)
        for _ in range(8):
            if page.evaluate("() => window.__archipelTest.n") > 2 or any("tourne le dos au Soleil" in t for t in dits(page)): break
            fleche(page, cdp, "Tourner la Terre vers la droite"); page.wait_for_timeout(120)
        check(suivant(page, 2, "reduit-terre"), "la Terre tourne par pas")
        attendre(page, 3)
        for _ in range(6): fleche(page, cdp, "Faire avancer la Lune"); page.wait_for_timeout(120)
        check(suivant(page, 3, "reduit-lune"), "la Lune aussi")
        ctx.close()

    # ---------- Premiers pas ----------
    if partie("premiers"):
        MOMENTS = {"soleil": "jour", "etoiles": "nuit", "noir": "nuit", "clair": "jour", "rue": "nuit", "dormir": "nuit", "ombre": "jour"}
        ctx, page, cdp = contexte(browser, donnees(level=5, parcours="premiers", minutes=8), exercices=5, vp=PORTRAIT)
        page.click(".kid"); page.wait_for_timeout(500)
        check(page.evaluate("() => Array.from(document.querySelectorAll('.ile-carte.sleep')).map((x) => x.dataset.isl).sort().join()") == "decouvertes,port", "Premiers pas : l'île du Ciel est réveillée ; Port et Découvertes dorment")
        page.click('[data-isl="ciel"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850); page.click('.a-pastille[data-act="espace"]')
        for n in range(1, 6):
            it = attendre(page, n)
            if not check(it["level"] == 1 and it["skill"] == "CIEL.JOUR" and it["kind"] in ("ciel", "soleil", "moment"), f"Premiers pas : {it['kind']} « {it['cible']} », niveau {it['level']}"): break
            if it["kind"] == "ciel": toucher(page, cdp, it["cible"])
            elif it["kind"] == "soleil": fleche(page, cdp, "Faire descendre" if it["cible"] == "nuit" else "Faire monter")
            else: page.click(f'.stage [data-t="{MOMENTS[it["cible"]]}"]')
            suivant(page, n, f"premiers-{n}")
        ctx.close()
    browser.close()

print(f"\n{'TOUT VA BIEN' if not errors else str(len(errors)) + ' ÉCHEC(S)'}")
for e in errors: print(" -", e)
sys.exit(1 if errors else 0)
