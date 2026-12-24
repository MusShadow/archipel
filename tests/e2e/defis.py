"""Test de bout en bout (livraison 6, lot 6) : « Les défis de Basile », sur l'île des Nombres, au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- les huit sortes de questions, et les neuf petites histoires : ce qu'on entend, une erreur et ce qu'elle dit de vrai, la réussite ;
- le doigt : glisser un fruit d'un panier à l'autre ; lâcher un peu à côté, ou très loin ; toucher ; soulever puis reposer ; un
  deuxième doigt ; une main posée ; un geste coupé ; le clavier ;
- la maison du 5 : trois façons, une façon déjà trouvée (ce n'est pas une erreur), on ne juge que ce qui reste en place ;
- les histoires : ce qui arrive et ce qui part suivent la voix ; partager les bonbons pour de vrai ; la nappe ;
- les scènes : la visite de la maison, la cueillette ; coupées par « Revenir à la carte ? », ou quittées ;
- les quatre aides de chaque sorte de question, sur l'iPad mini ;
- au hasard : des exercices de chaque niveau, tirés comme pour l'enfant, réussis au doigt ;
- tourner l'iPad au milieu ; « Réduire les animations » ; « Premiers pas » ; la gommette ;
- tout tient dans l'écran, cibles d'au moins 78 px, axe-core sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/defis.py [dist/index.html] [dossier_captures]   (SEUL=questions,doigt,… pour quelques parties)
"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-defis")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""
now = int(time.time() * 1000)
PAYSAGE, PORTRAIT, MINI, MINI_P = {"width": 1194, "height": 834}, {"width": 834, "height": 1194}, {"width": 1133, "height": 744}, {"width": 744, "height": 1133}
VUES = (("paysage", PAYSAGE), ("portrait", PORTRAIT))
errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg, flush=True)
    return cond

COMPETENCES = ("COMPARER", "DECOMPOSER", "PROBLEMES", "DOUBLES")
def donnees(level=1, neuf=False, **plus):
    """neuf : aucune réussite encore (la visite de la maison se joue)."""
    skills = {} if neuf else {f"NUM.{c}": {"theta": 0.5, "n": 10, "firstSeen": now - 10**9, "lastSeen": now - 10**8, "forms": ["image"], "streak": 1, "nextReview": now + 10**9, "delayedSuccess": False} for c in COMPETENCES}
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": skills, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [],
         "departDone": True, "stories": [], "stairs": {"defis": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1", "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d; window.__spoken = window.__spoken || [];
  window.__archipelTest = { item: null, n: 0, graine: %d, scenes: %s, scene: null, exercices: %d, defis: %s,
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""

# ---------- La page ----------
def surveiller(page):
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
def contexte(browser, d, imposes=(), vp=PAYSAGE, scenes=False, reduit=False, duree=60, exercices=None, graine=11):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference", locale="fr-FR")
    page = ctx.new_page(); surveiller(page)
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), duree, graine, "true" if scenes else "false", exercices or max(1, len(imposes)) + (0 if scenes else 1), json.dumps(list(imposes))))
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def appui(cdp, sorte, points):
    cdp.send("Input.dispatchTouchEvent", {"type": sorte, "touchPoints": [{"x": x, "y": y, "radiusX": 10, "radiusY": 10, "force": 1, "id": k} for k, (x, y) in enumerate(points)]})
def cadre(page, sel): return page.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }", sel)
def milieu(page, sel): x, y, w, h = cadre(page, sel); return x + w / 2, y + h / 2
def toucher(page, cdp, sel, ms=60):
    """Un doigt au milieu de l'élément (pas un clic programmé : ce qui le couvrirait le prendrait)."""
    appui(cdp, "touchStart", [milieu(page, sel)]); appui(cdp, "touchEnd", []); page.wait_for_timeout(ms)
def glisser(page, cdp, de, vers, lever=True):
    """Le doigt prend un élément, va jusqu'à un autre (ou jusqu'à un point), s'y pose, et se lève."""
    a, b = milieu(page, de), vers if isinstance(vers, tuple) else milieu(page, vers)
    appui(cdp, "touchStart", [a])
    for i in range(1, 13): appui(cdp, "touchMove", [(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12)]); page.wait_for_timeout(8)
    page.wait_for_timeout(70); appui(cdp, "touchMove", [b]); page.wait_for_timeout(20)
    if lever: appui(cdp, "touchEnd", []); page.wait_for_timeout(60)
def ouvrir(page):
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="nombres"]'); pret(500)
    page.click('[data-isl="nombres"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="defis"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def scene(page, nom):
    page.wait_for_function("(n) => window.__archipelTest.scene === n", arg=nom, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap') || window.__archipelTest.scene === 'cueillette'", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
def ecoute(page, attendu, ms=6000):
    """Attend que ce qui a été dit finisse par `attendu` ; rend ce qui a été dit sinon."""
    fin = time.time() + ms / 1000
    while time.time() < fin:
        d = dits(page)
        if d[-len(attendu):] == attendu: return True, d
        page.wait_for_timeout(40)
    return False, dits(page)
def entendu(page, attendu, msg, ms=6000):
    ok, d = ecoute(page, attendu, ms); return check(ok, f"{msg}{'' if ok else ' ; entendu : ' + str(d[-8:])}")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
def auditer(page, nom):
    page.add_script_tag(content=AXE); graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled && !e.classList.contains('ct-partie') && !e.closest('.df-tableau:not(.df-apres) .df-second');
  // (l'assiette de Kiki n'est pas encore arrivée : on ne la voit pas)
  // (une pomme de l'arbre a une cible plus large que son dessin : son ::after dépasse)
  const cible = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e, '::after'), p = (x) => parseFloat(x) || 0; if (s.content === 'none' || s.position !== 'absolute') return r; return { width: Math.max(r.width, r.width - p(s.left) - p(s.right)), height: Math.max(r.height, r.height - p(s.top) - p(s.bottom)) }; };
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  const tous = Array.from(document.querySelectorAll('.stage button, .stage .df-maison, .stage .df-modele, .stage .df-vus, .stage .df-dessous, .stage .df-ardoise, .stage .df-coccinelle, .stage .df-tableau, .stage .df-paquet, .stage .df-assiette, .stage .df-plateau, .stage .df-nappe, .stage .df-pommier, .stage .df-recolte')).filter(vu);
  // (la nappe couvre ce qui est dans son tableau : c'est fait pour)
  const dans = (a, b) => a.closest('.df-maison,.df-pommier,.df-tableau') === b || (a.classList.contains('df-nappe') && a.parentElement.contains(b));
  for (const el of tous) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [x, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(x) + ' : ' + nom(el));
    if (el.tagName === 'BUTTON' && (cible(el).width < 77.5 || cible(el).height < 77.5)) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(cible(el).width) + 'x' + Math.round(cible(el).height));
    for (const autre of tous) { if (autre === el || autre.contains(el) || el.contains(autre) || dans(el, autre) || dans(autre, el)) continue; const a = autre.getBoundingClientRect(); if (r.left < a.right - 2 && r.right > a.left + 2 && r.top < a.bottom - 2 && r.bottom > a.top + 2) out.push('se chevauchent : ' + nom(el) + ' et ' + nom(autre)); }
  }
  // les fruits restent dans leur panier, leur assiette ou leur rang
  for (const d of document.querySelectorAll('.stage .df-panier, .stage .df-assiette, .stage .df-rayon, .stage .df-modele, .stage .df-paquet, .stage .df-plateau')) { const r = d.getBoundingClientRect(); for (const o of d.querySelectorAll('.df-objet')) { if (getComputedStyle(o).opacity === '0') continue; const a = o.getBoundingClientRect(); if (a.width && (a.left < r.left - 3 || a.right > r.right + 3 || a.top < r.top - 8 || a.bottom > r.bottom + 3)) { out.push('déborde de ' + nom(d)); break; } if (a.width && a.width < 13) { out.push('trop petit pour être compté : ' + nom(d) + ' ' + Math.round(a.width)); break; } } }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of tous) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * (vw > vh ? .3 : .14)) out.push('sous l’hôte : ' + nom(el)); }
  for (const im of document.querySelectorAll('.stage img')) if (!im.complete || !im.naturalWidth) out.push('image absente : ' + im.getAttribute('src'));
  return [...new Set(out)];
}"""
def mesurer(page, nom, dire=True):
    pb = page.evaluate(MESURES_JS)
    if dire or pb: check(not pb, f"{nom} : tout tient dans l'écran, rien ne se couvre, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")
    return not pb
present = lambda page, sel: page.locator(sel).count() > 0
objets = lambda page, sel: page.locator(f".stage {sel} .df-objet").count()

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL

# ---------- Ce que fait l'enfant pour réussir ----------
BLEU, ORANGE, PILE, PLUS, RANG, COCHE = ".stage .df-petits .df-bleu", ".stage .df-petits .df-orange", ".stage .df-pile", ".stage .df-reserve", ".stage .df-rayon", ".stage .df-coche"
T = lambda x: f'.stage [data-t="{x}"]'
paniers = lambda page: [objets(page, ".df-pile"), objets(page, ".df-petits .df-bleu"), objets(page, ".df-petits .df-orange")]
etages = lambda page: page.locator(".stage .df-fenetre[aria-label]").count() // 2
def etage(page, n, ms=5000):
    try: page.wait_for_function("(n) => document.querySelectorAll('.stage .df-fenetre[aria-label]').length >= 2 * n", arg=n, timeout=ms); return True
    except Exception: return False
def reussir(page, cdp, it, au_doigt=True):
    """Réussit l'exercice : au doigt en glissant, ou en touchant."""
    k = it["kind"]
    if k == "autant":
        while objets(page, ".df-rayon") > it["bonne"]: toucher(page, cdp, RANG)
        while objets(page, ".df-rayon") < it["bonne"]: glisser(page, cdp, PLUS, RANG) if au_doigt else toucher(page, cdp, PLUS)
        page.wait_for_timeout(330); toucher(page, cdp, COCHE)
    elif k == "maison":
        # tous d'un côté, puis un de moins à chaque fois, en partant du panier le plus plein
        n = etages(page)
        while paniers(page)[0]: glisser(page, cdp, PILE, BLEU) if au_doigt else toucher(page, cdp, BLEU)
        _, x, y = paniers(page); de, vers = (BLEU, ORANGE) if x >= y else (ORANGE, BLEU)
        for _ in range(12):
            if etage(page, n + 1, 1500): n += 1
            if n >= it["facons"]: break
            glisser(page, cdp, de, vers) if au_doigt else toucher(page, cdp, vers)
    else: toucher(page, cdp, T(it["bonne"]))

# Les sortes de questions : ce qu'on impose, ce qu'on entend, une erreur (ce qu'on touche, ce qu'elle dit), ce que dit la réussite.
H = lambda id, a, b, objets=True, choix=None: {"kind": "histoire", "histoire": id, "a": a, "b": b, "objets": objets, **({"choix": choix} if choix else {})}
CONTE = "Écoute cette petite histoire."
QUESTIONS = [
    ("plus", {"kind": "plus", "paniers": [2, 5]}, ["Quel panier a le plus de pommes ?"], 0, "Dans le panier bleu, il y en a 2. Compte aussi dans l'autre panier.", "Oui ! 5, c'est plus que 2."),
    ("moins", {"kind": "plus", "paniers": [10, 9], "cherche": "moins", "objet": "fraise"}, ["Quel panier a le moins de fraises ?"], 0, "Dans le panier bleu, il y en a 10. Compte aussi dans l'autre panier.", "Oui ! 9, c'est moins que 10."),
    ("autant", {"kind": "autant", "n": 4}, ["Mets autant de poires que de pommes. Quand c'est prêt, touche le bouton vert."], "coche", "Il n'y a pas encore assez de poires. Une poire pour chaque pomme.", "Oui ! Il y a autant de poires que de pommes."),
    ("autant-sept", {"kind": "autant", "n": 7, "objet": "orange", "modele": "citron"}, ["Mets autant d'oranges que de citrons. Quand c'est prêt, touche le bouton vert."], "coche", "Il n'y a pas encore assez d'oranges. Une orange pour chaque citron.", "Oui ! Il y a autant d'oranges que de citrons."),
    ("maison", {"kind": "maison", "n": 5}, ["Voici la maison du 5. Range les 5 pommes dans les deux paniers."], None, None, "Oui ! 3 et 2, ça fait 5. La maison est pleine."),
    ("maison-sept", {"kind": "maison", "n": 7, "objet": "fraise"}, ["Voici la maison du 7. Range les 7 fraises dans les deux paniers."], None, None, "Oui ! 5 et 2, ça fait 7. La maison est pleine."),
    ("chapeau", {"kind": "chapeau", "n": 5, "vus": 3, "choix": [2, 3, 5]}, ["Basile a 5 pommes. Il en cache sous son chapeau. Combien de pommes sont cachées ?"], 5, "3 et 5, ça fait 8. Il en faut 5. Cherche encore.", "Oui ! 3 et 2, ça fait 5."),
    ("chapeau-dix", {"kind": "chapeau", "n": 10, "vus": 9, "objet": "citron", "choix": [9, 1, 10]}, ["Basile a 10 citrons. Il en cache sous son chapeau. Combien de citrons sont cachés ?"], 9, "9 et 9, ça fait 18. Il en faut 10. Cherche encore.", "Oui ! 9 et 1, ça fait 10."),
    ("etage", {"kind": "etage", "n": 8, "vus": 5, "choix": [5, 2, 3]}, ["Dans la maison du 8, chaque étage fait 8. Quel nombre manque ?"], 5, "5 et 5, ça fait 10. Il en faut 8. Cherche encore.", "Oui ! 5 et 3, ça fait 8."),
    ("cueillir", H("cueillir", 6, 4, choix=[10, 6, 9]), [CONTE, "Basile a 6 pommes.", "Il en cueille encore 4.", "Combien de pommes a-t-il maintenant ?"], 6, "6, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! 6 et 4, ça fait 10."),
    ("arriver", H("arriver", 5, 3, choix=[5, 8, 9]), [CONTE, "Il y a 5 grenouilles sur l'étang.", "3 grenouilles arrivent.", "Combien de grenouilles y a-t-il maintenant ?"], 5, "5, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! 5 et 3, ça fait 8."),
    ("apporter", H("apporter", 5, 4, choix=[5, 10, 9]), [CONTE, "Mona apporte 5 gâteaux.", "Kiki apporte 4 gâteaux.", "Combien de gâteaux y a-t-il en tout ?"], 5, "Ça, ce sont les gâteaux de Mona. Et ceux de Kiki ? Cherche encore.", "Oui ! 5 et 4, ça fait 9."),
    ("donner", H("donner", 10, 3, choix=[7, 10, 8]), [CONTE, "Basile a 10 pommes.", "Il en donne 3 à Rico.", "Combien de pommes reste-t-il à Basile ?"], 10, "10, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! Il en reste 7."),
    ("plonger", H("plonger", 9, 5, choix=[9, 4, 5]), [CONTE, "Il y a 9 grenouilles sur l'étang.", "5 grenouilles plongent.", "Combien de grenouilles reste-t-il ?"], 9, "9, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! Il en reste 4."),
    ("croquer", H("croquer", 4, 3, choix=[1, 2, 4]), [CONTE, "Il y a 4 biscuits dans l'assiette.", "Kiki en croque 3.", "Combien de biscuits reste-t-il ?"], 4, "4, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! Il en reste un seul."),
    ("partager", H("partager", 9, 3, choix=[4, 9, 3]), [CONTE, "Basile a 9 bonbons.", "Il les partage entre Mona, Rico et Kiki : autant pour chacun.", "Combien de bonbons aura Mona ?"], 9, "Ça, c'est pour tout le monde. Et pour Mona ? Cherche encore.", "Oui ! 3 pour chacun."),
    ("paniers", H("paniers", 5, 2, choix=[2, 7, 10]), [CONTE, "Basile a 5 paniers.", "Dans chaque panier, il y a 2 pommes.", "Combien de pommes y a-t-il en tout ?"], 2, "Ça, c'est dans un seul panier. Et en tout ? Cherche encore.", "Oui ! 2 et 2 et 2 et 2 et 2, ça fait 10."),
    ("nenuphars", H("nenuphars", 2, 5, choix=[10, 11, 5]), [CONTE, "Il y a 2 nénuphars.", "Sur chaque nénuphar, il y a 5 grenouilles.", "Combien de grenouilles y a-t-il en tout ?"], 5, "Ça, c'est sur un seul nénuphar. Et en tout ? Cherche encore.", "Oui ! 5 et 5, ça fait 10."),
    ("sans-objets", H("cueillir", 3, 2, False, [3, 5, 6]), [CONTE, "Basile a 3 pommes.", "Il en cueille encore 2.", "Combien de pommes a-t-il maintenant ?"], 3, "3, c'est au début de l'histoire. Et après ? Cherche encore.", "Oui ! 3 et 2, ça fait 5."),
    ("sans-objets-partage", H("partager", 6, 2, False, [6, 2, 3]), [CONTE, "Basile a 6 bonbons.", "Il les partage entre Mona et Rico : autant pour chacun.", "Combien de bonbons aura Mona ?"], 6, "Ça, c'est pour tout le monde. Et pour Mona ? Cherche encore.", "Oui ! 3 pour chacun."),
    ("double", {"kind": "double", "n": 4, "choix": [8, 4, 9]}, ["La coccinelle a autant de points de chaque côté. Combien de points a-t-elle en tout ?"], 4, "Ça, c'est d'un seul côté. De l'autre côté, il y en a autant. Cherche encore.", "Oui ! 4 et 4, ça fait 8. Le double de 4, c'est 8."),
    ("double-dix", {"kind": "double", "n": 10, "choix": [10, 21, 20]}, ["La coccinelle a autant de points de chaque côté. Combien de points a-t-elle en tout ?", "Le 10.", "Le 21.", "Le 20."], 10, "Ça, c'est d'un seul côté. De l'autre côté, il y en a autant. Cherche encore.", "Oui ! 10 et 10, ça fait 20. Le double de 10, c'est 20."),
    ("moitie", {"kind": "moitie", "n": 10, "objet": "gateau", "choix": [4, 5, 10]}, ["Basile a 10 gâteaux. Il en donne la moitié à Mona. Combien de gâteaux aura Mona ?"], 10, "Ça, ce sont tous les gâteaux. Mona n'en a que la moitié. Cherche encore.", "Oui ! La moitié de 10, c'est 5."),
]
HIST = lambda nom: next(q for q in QUESTIONS if q[0] == nom)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Les huit sortes de questions, et les neuf histoires ----------
    if partie("questions"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, faux, erreur, fete) in enumerate(QUESTIONS, 1):
                it = attendre(page, k); entendu(page, question, f"{nom} ({vue}) : la question"); page.wait_for_timeout(500)
                mesurer(page, f"{nom} ({vue})"); auditer(page, f"{nom} ({vue})"); page.screenshot(path=str(OUT / f"{nom}-{vue}.png"))
                if faux is not None:
                    avant = len(dits(page))
                    if faux == "coche": toucher(page, cdp, PLUS); page.wait_for_timeout(350); toucher(page, cdp, COCHE)
                    else: toucher(page, cdp, T(faux))
                    # une histoire se redit après l'erreur
                    entendu(page, [erreur, *(question[1:] if it["kind"] == "histoire" else [])], f"{nom} ({vue}) : une erreur dit ce qui est vrai", 8000); page.wait_for_timeout(600)
                    check([t for t in dits(page)[avant:] if t == erreur] == [erreur], f"{nom} ({vue}) : elle ne le dit qu'une fois")
                avant = len(dits(page)); chapeau = cadre(page, ".stage .df-chapeau")[1] if it["kind"] == "chapeau" else None; reussir(page, cdp, it, au_doigt=vue == "paysage")
                page.wait_for_timeout(260 if chapeau is None else 420)
                if chapeau is not None: check(cadre(page, ".stage .df-chapeau")[1] < chapeau - 60, f"{nom} ({vue}) : trouvé, le chapeau se lève {chapeau} {cadre(page, '.stage .df-chapeau')[1]}")
                mesurer(page, f"{nom} ({vue}), réussi", dire=False); page.screenshot(path=str(OUT / f"{nom}-{vue}-fin.png"))
                ok = suivant(page, k, f"{nom}-{vue}"); d = dits(page)[avant:]
                vrai = any(t.startswith(fete) for t in d)   # (l'hôte ajoute un encouragement)
                check(ok and vrai, f"{nom} ({vue}) : la bonne réponse, et ce qu'elle dit{'' if vrai else ' ; entendu : ' + str(d[:6])}")
            ctx.close()

    # ---------- Le doigt ----------
    if partie("doigt"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(2), [{"kind": "autant", "n": 5}, {"kind": "maison", "n": 5}, H("partager", 8, 2)], vp); ouvrir(page)
            attendre(page, 1); ecoute(page, ["Mets autant de poires que de pommes. Quand c'est prêt, touche le bouton vert."]); dit = len(dits(page)); rang = lambda: objets(page, ".df-rayon")
            glisser(page, cdp, PLUS, RANG, lever=False); f, c = cadre(page, ".tghost"), milieu(page, RANG); check(abs(f[0] + f[2] / 2 - c[0]) < 3 and abs(f[1] + f[3] / 2 - c[1]) < 3, f"doigt ({vue}) : la poire suit le doigt {f} {c}"); check(present(page, ".stage .df-rayon.ct-dessous"), f"doigt ({vue}) : le rang s'éclaire sous le doigt"); page.screenshot(path=str(OUT / f"glisser-{vue}.png"))
            appui(cdp, "touchEnd", []); page.wait_for_timeout(120); check(rang() == 1 and not present(page, ".tghost"), f"doigt ({vue}) : lâchée, elle s'y pose")
            x, y, w, h = cadre(page, RANG); glisser(page, cdp, PLUS, (x + w / 2, y + h + 14)); check(rang() == 2, f"doigt ({vue}) : lâchée un peu à côté, elle y va quand même")
            glisser(page, cdp, PLUS, (x + w / 2, y + h + 150 if vue == "paysage" else y + h + 90)); check(rang() == 2, f"doigt ({vue}) : lâchée loin, elle revient")
            glisser(page, cdp, PLUS, RANG, lever=False); appui(cdp, "touchCancel", []); page.wait_for_timeout(120); check(rang() == 2 and not present(page, ".tghost, .ct-prise, .ct-dessous"), f"doigt ({vue}) : le geste coupé ne pose rien")
            # du rang vers la réserve : une de moins ; toucher le rang en enlève une aussi
            glisser(page, cdp, ".stage .df-rayon .df-objet", PLUS); check(rang() == 1, f"doigt ({vue}) : ramenée à la réserve, une de moins")
            for _ in range(5): toucher(page, cdp, PLUS, 15)
            page.wait_for_timeout(400); check(rang() == 6, f"doigt ({vue}) : cinq touchers très vite, cinq de plus {rang()}"); toucher(page, cdp, RANG); check(rang() == 5, f"doigt ({vue}) : toucher le rang en enlève une")
            check(len(dits(page)) == dit, f"doigt ({vue}) : rien n'est jugé avant la coche {dits(page)[dit:]}"); page.wait_for_timeout(330); toucher(page, cdp, COCHE); check(suivant(page, 1, f"doigt-autant-{vue}"), f"doigt ({vue}) : la coche, et c'est juste")
            # les paniers : soulever puis reposer, un deuxième doigt, une main posée, le clavier
            attendre(page, 2); ecoute(page, ["Voici la maison du 5. Range les 5 pommes dans les deux paniers."]); n = paniers(page); a = milieu(page, PILE); appui(cdp, "touchStart", [a])
            for q in ((a[0], a[1] - 60), (a[0] + 40, a[1] - 90), (a[0] + 4, a[1] + 3)): appui(cdp, "touchMove", [q]); page.wait_for_timeout(30)
            appui(cdp, "touchEnd", []); page.wait_for_timeout(120); check(paniers(page) == n, f"doigt ({vue}) : soulevée puis reposée, rien ne se passe {paniers(page)}")
            b, o = milieu(page, BLEU), milieu(page, ORANGE); appui(cdp, "touchStart", [a]); appui(cdp, "touchMove", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]); appui(cdp, "touchStart", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), o]); appui(cdp, "touchMove", [b, o]); page.wait_for_timeout(30)
            check(page.locator(".tghost").count() == 1, f"doigt ({vue}) : un deuxième doigt ne prend rien"); appui(cdp, "touchEnd", []); page.wait_for_timeout(200); check(paniers(page) == [4, 1, 0], f"doigt ({vue}) : le premier a posé sa pomme {paniers(page)}")
            r = cadre(page, ".stage .df-maison"); pose = (r[0] + r[2] / 2, r[1] + r[3] * .9); appui(cdp, "touchStart", [pose]); appui(cdp, "touchStart", [pose, a])
            for i in range(1, 9): appui(cdp, "touchMove", [pose, (a[0] + (o[0] - a[0]) * i / 8, a[1] + (o[1] - a[1]) * i / 8)]); page.wait_for_timeout(12)
            page.wait_for_timeout(60); appui(cdp, "touchEnd", [pose]); appui(cdp, "touchEnd", []); page.wait_for_timeout(200); check(paniers(page) == [3, 1, 1], f"doigt ({vue}) : une main posée n'empêche pas l'autre de glisser {paniers(page)}")
            # posée sur un panier, et qui ne bouge plus : l'autre main prend le relais
            appui(cdp, "touchStart", [b]); page.wait_for_timeout(260); b = (b[0] + 14, b[1] + 6); appui(cdp, "touchMove", [b]); page.wait_for_timeout(260); q = milieu(page, ORANGE + " .df-objet"); appui(cdp, "touchStart", [b, q])
            for i in range(1, 9): appui(cdp, "touchMove", [b, (q[0] + (a[0] - q[0]) * i / 8, q[1] + (a[1] - q[1]) * i / 8)]); page.wait_for_timeout(12)
            page.wait_for_timeout(60); appui(cdp, "touchEnd", [b]); page.wait_for_timeout(60); appui(cdp, "touchEnd", []); page.wait_for_timeout(200); check(paniers(page) == [4, 1, 0], f"doigt ({vue}) : une main posée sur un panier, qui glisse un peu, laisse la place à l'autre, et ne bouge rien en se levant {paniers(page)}"); check(not present(page, ".tghost, .ct-prise, .ct-dessous"), f"doigt ({vue}) : et rien ne reste sous elle"); toucher(page, cdp, ORANGE, 500)
            page.focus(BLEU); page.keyboard.press("Enter"); page.focus(ORANGE); page.keyboard.press("Space"); page.wait_for_timeout(120); check(paniers(page) == [1, 2, 2], f"doigt ({vue}) : au clavier aussi {paniers(page)}")
            noms = page.evaluate("() => Array.from(document.querySelectorAll('.stage .df-petits button, .stage .df-pile')).map((e) => e.getAttribute('aria-label'))"); check(noms == ["Le panier bleu : 2 pommes", "Le panier orange : 2 pommes", "Une pomme à ranger"], f"doigt ({vue}) : VoiceOver sait ce qu'il y a dedans {noms}")
            check(etages(page) == 0, f"doigt ({vue}) : tant qu'il en reste à ranger, rien n'est jugé"); toucher(page, cdp, PILE); check(etage(page, 1), f"doigt ({vue}) : la dernière, d'un toucher sur le tas ; l'étage se remplit {paniers(page)}")
            # une façon de passage n'est pas jugée : l'enfant déplace deux pommes d'affilée
            d = len(dits(page)); av = paniers(page); toucher(page, cdp, BLEU, 40); toucher(page, cdp, BLEU, 40); check(etage(page, 2) and paniers(page) == [0, av[1] + 2, av[2] - 2], f"doigt ({vue}) : deux pommes d'affilée, une seule façon de plus {av} {paniers(page)}"); page.wait_for_timeout(900); check(etages(page) == 2 and len([t for t in dits(page)[d:] if "ça fait" in t]) == 1, f"doigt ({vue}) : on n'a jugé que ce qui est resté en place {dits(page)[d:]}")
            d = len(dits(page)); toucher(page, cdp, ORANGE, 40); toucher(page, cdp, ORANGE, 40); entendu(page, [f"{av[1]} et {av[2]}, c'est déjà dans la maison. Trouve une autre façon."], f"doigt ({vue}) : une façon déjà trouvée n'est pas une erreur"); check(not present(page, ".stage .wobble") and etages(page) == 2, f"doigt ({vue}) : rien ne tremble")
            page.screenshot(path=str(OUT / f"maison-deja-{vue}.png")); toucher(page, cdp, ORANGE); toucher(page, cdp, ORANGE); toucher(page, cdp, ORANGE); check(suivant(page, 2, f"doigt-maison-{vue}"), f"doigt ({vue}) : la troisième façon, tout du même côté ; la maison est pleine")
            # partager pour de vrai
            attendre(page, 3); ecoute(page, ["Combien de bonbons aura Mona ?"]); page.wait_for_timeout(300); A = lambda k: f".stage .df-convive:nth-child({k}) .df-assiette"; parts = lambda: [objets(page, ".df-tas")] + [objets(page, f".df-convive:nth-child({k})") for k in (1, 2)]
            glisser(page, cdp, ".stage .df-tas", A(2)); toucher(page, cdp, A(1)); check(parts() == [6, 1, 1], f"doigt ({vue}) : un bonbon glissé, un bonbon touché {parts()}")
            for _ in range(6): toucher(page, cdp, ".stage .df-tas")
            page.wait_for_timeout(330); check(parts() == [0, 4, 4], f"doigt ({vue}) : toucher le panier les distribue, un pour chacun {parts()}"); page.screenshot(path=str(OUT / f"partage-{vue}.png")); mesurer(page, f"partage ({vue}), tout distribué")
            glisser(page, cdp, A(1), A(2)); check(parts() == [0, 3, 5], f"doigt ({vue}) : d'une assiette à l'autre {parts()}"); toucher(page, cdp, T(4)); page.wait_for_timeout(500); check(parts() == [0, 4, 4], f"doigt ({vue}) : à la fin, les parts sont pareilles {parts()}"); suivant(page, 3, f"doigt-partage-{vue}")
            log = [(e["correct"], e["hints"]) for e in stockees(page)["profiles"][0]["log"]]; check(log[:3] == [(True, 0)] * 3, f"doigt ({vue}) : trois exercices réussis, sans erreur notée {log}"); ctx.close()

    # ---------- Les histoires, avec la voix ----------
    if partie("histoires"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(4), [H("cueillir", 3, 2), H("plonger", 5, 2), H("donner", 4, 1, False)], vp, duree=900); ouvrir(page); attendre(page, 1)
            visibles = lambda: page.evaluate("() => Array.from(document.querySelectorAll('.stage .df-tableau .df-objet')).map((e) => Number(getComputedStyle(e).opacity) > .9).filter(Boolean).length")
            dite = lambda k: page.wait_for_function("(k) => document.querySelectorAll('.stage .df-fiche')[k].classList.contains('saying')", arg=k, timeout=9000)
            dite(0); page.wait_for_timeout(500); check(visibles() == 3, f"histoires ({vue}) : au début, 3 pommes {visibles()}"); page.screenshot(path=str(OUT / f"histoire-debut-{vue}.png")); dite(1); page.wait_for_timeout(800); check(visibles() == 5, f"histoires ({vue}) : il en cueille 2, on les voit arriver {visibles()}")
            dite(2); entendu(page, HIST("sans-objets")[2], f"histoires ({vue}) : l'histoire, puis la question"); page.wait_for_timeout(1100); page.click('.top button[aria-label="Réécouter la consigne"]'); dite(0); page.wait_for_timeout(200); f = cadre(page, ".stage .df-plateau"); appui(cdp, "touchStart", [(f[0] + f[2] / 2, f[1] + 20)]); page.wait_for_timeout(120); appui(cdp, "touchEnd", []); entendu(page, HIST("sans-objets")[2], f"histoires ({vue}) : un doigt posé pendant l'histoire ne la coupe pas", 9000); page.wait_for_timeout(1100); avant = len(dits(page)); toucher(page, cdp, '.stage [data-bin="phrase-1"]'); page.wait_for_timeout(1300); check(dits(page)[avant:] == ["Il en cueille encore 2."], f"histoires ({vue}) : toucher une fiche la redit, elle seule {dits(page)[avant:]}")
            page.click('.top button[aria-label="Réécouter la consigne"]'); dite(0); page.wait_for_timeout(500); check(visibles() == 3, f"histoires ({vue}) : l'oreille redit l'histoire, et elle se rejoue {visibles()}"); entendu(page, HIST("sans-objets")[2], f"histoires ({vue}) : jusqu'au bout", 9000)
            page.wait_for_timeout(1000)
            for _ in range(3): page.click(".indice"); page.wait_for_timeout(200)
            dite(0); page.wait_for_timeout(700); check(visibles() == 5, f"histoires ({vue}) : la troisième aide montre les 5 pommes, et elles restent pendant que l'histoire se redit {visibles()}"); page.screenshot(path=str(OUT / f"histoire-aide-{vue}.png"))
            toucher(page, cdp, T(5)); suivant(page, 1, "histoire"); attendre(page, 2); dite(1); page.wait_for_timeout(800); check(visibles() == 3, f"histoires ({vue}) : 2 grenouilles plongent, il en reste 3 {visibles()}"); page.screenshot(path=str(OUT / f"histoire-plonger-{vue}.png")); page.wait_for_timeout(2200); toucher(page, cdp, T(3)); suivant(page, 2, "plonger")
            # sans les objets : la nappe cache tout, jusqu'à la bonne réponse
            attendre(page, 3); ecoute(page, ["Combien de pommes reste-t-il à Basile ?"], 9000); page.wait_for_timeout(900); check(page.evaluate("() => { const n = document.querySelector('.stage .df-nappe'), r = n.getBoundingClientRect(); return [n, ...n.querySelectorAll('*')].includes(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) || getComputedStyle(n).pointerEvents === 'none'; }") and page.evaluate("() => Number(getComputedStyle(document.querySelector('.stage .df-nappe')).opacity)") == 1, f"histoires ({vue}) : la nappe est mise")
            page.screenshot(path=str(OUT / f"nappe-{vue}.png")); toucher(page, cdp, T(3)); page.wait_for_timeout(900); check(not present(page, ".stage .df-couvert") and visibles() == 3, f"histoires ({vue}) : trouvé, la nappe s'enlève, et on voit les 3 pommes {visibles()}"); page.screenshot(path=str(OUT / f"nappe-levee-{vue}.png")); suivant(page, 3, "nappe"); ctx.close()

    # ---------- Les scènes ----------
    if partie("scenes"):
        VISITE, ENCORE, FIN_V = "Voici la maison du 5. Touche un étage : regarde ce qu'il y a derrière ses fenêtres.", "Touche un autre étage.", "À chaque étage, ça fait toujours 5. Maintenant, à toi de jouer !"
        POMMIER, FIN_P = "Voici le pommier de Basile. Touche les pommes, une par une : on les compte !", "10 pommes ! Le panier de Basile est plein. Merci, et bravo !"
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(2, neuf=True), [{"kind": "maison", "n": 4}], vp, scenes=True); ouvrir(page); scene(page, "maison"); entendu(page, [VISITE], f"visite ({vue}) : la consigne"); mesurer(page, f"visite ({vue})"); auditer(page, f"visite ({vue})"); page.screenshot(path=str(OUT / f"visite-{vue}.png"))
            E = lambda k: f'.stage [data-etage="{k}"]'; toucher(page, cdp, E(1)); entendu(page, ["3 et 2, ça fait 5.", ENCORE], f"visite ({vue}) : un étage s'ouvre"); page.wait_for_timeout(300); page.screenshot(path=str(OUT / f"visite-ouverte-{vue}.png"))
            page.set_viewport_size(PORTRAIT if vue == "paysage" else PAYSAGE); page.wait_for_timeout(400); mesurer(page, f"visite ({vue}, puis tourné)"); page.set_viewport_size(vp); page.wait_for_timeout(300)
            toucher(page, cdp, E(0)); toucher(page, cdp, E(2)); entendu(page, ["5 et 0, ça fait 5.", FIN_V], f"visite ({vue}) : les deux autres, d'affilée"); it = attendre(page, 1); check(it["kind"] == "maison", f"visite ({vue}) : puis la première maison"); reussir(page, cdp, it, au_doigt=False); suivant(page, 1, "visite")
            scene(page, "cueillette"); entendu(page, [POMMIER], f"cueillette ({vue}) : la consigne"); mesurer(page, f"cueillette ({vue})"); auditer(page, f"cueillette ({vue})"); page.screenshot(path=str(OUT / f"cueillette-{vue}.png")); page.wait_for_timeout(100)
            for k in range(3): toucher(page, cdp, f'.stage [data-pomme="{k}"]'); entendu(page, [f"{k + 1} !"], f"cueillette ({vue}) : on compte {k + 1}")
            page.set_viewport_size(PORTRAIT if vue == "paysage" else PAYSAGE); page.wait_for_timeout(500); mesurer(page, f"cueillette ({vue}, puis tourné)"); check(objets(page, ".df-recolte") == 3, f"cueillette ({vue}, puis tourné) : les trois pommes sont restées dans le panier")
            for k in range(3, 10): toucher(page, cdp, f'.stage [data-pomme="{k}"]', 25)
            entendu(page, [FIN_P], f"cueillette ({vue}) : les sept autres, très vite"); check(objets(page, ".df-recolte") == 10, f"cueillette ({vue}) : dix pommes dans le panier"); page.wait_for_timeout(500); page.screenshot(path=str(OUT / f"cueillette-fin-{vue}.png")); page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); check(True, f"cueillette ({vue}) : puis la gommette"); ctx.close()
        # « Revenir à la carte ? » coupe la cueillette ; « Non, je reste », puis « Oui »
        ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "plus", "paniers": [1, 4]}], scenes=True, duree=700); ouvrir(page); attendre(page, 1); toucher(page, cdp, T(1)); scene(page, "cueillette"); page.wait_for_timeout(900); toucher(page, cdp, '.stage [data-pomme="0"]'); page.wait_for_timeout(900)
        page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".overlay"); page.wait_for_timeout(200); page.screenshot(path=str(OUT / "cueillette-coupee.png")); page.click("text=Non, je reste"); page.wait_for_timeout(300); toucher(page, cdp, '.stage [data-pomme="1"]'); entendu(page, ["2 !"], "cueillette coupée, puis « Non, je reste » : elle continue à 2")
        page.click('.top button[aria-label="Retour à la carte"]'); page.click(".overlay .bigbtn >> text=Oui"); page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=15000); check(True, "cueillette quittée : la partie compte comme finie"); n = len(dits(page)); page.wait_for_timeout(1500); check(not any("pommes" in t or t.endswith(" !") and t[0].isdigit() for t in dits(page)[n:]), f"cueillette quittée : le pommier se tait {dits(page)[n:]}"); ctx.close()
        # « Revenir à la carte ? » coupe la visite ; « Non, je reste » : elle continue
        ctx, page, cdp = contexte(browser, donnees(2, neuf=True), [{"kind": "maison", "n": 5}], scenes=True, duree=700); ouvrir(page); scene(page, "maison"); page.wait_for_timeout(700); toucher(page, cdp, '.stage [data-etage="0"]'); page.wait_for_timeout(200); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".overlay"); page.wait_for_timeout(1500); n = len(dits(page)); page.click("text=Non, je reste")
        entendu(page, ["Touche un autre étage."], "visite coupée, puis « Non, je reste » : Basile continue")
        # coupée pendant qu'il dit quoi faire : il le redit
        page.wait_for_timeout(150); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".overlay"); page.wait_for_timeout(1500); n = len(dits(page)); page.click("text=Non, je reste"); page.wait_for_timeout(400); check(dits(page)[n:] == ["Touche un autre étage."], f"visite coupée pendant « Touche un autre étage. » : Basile le redit {dits(page)[n:]}"); page.wait_for_timeout(700); toucher(page, cdp, '.stage [data-etage="1"]'); page.wait_for_timeout(100); toucher(page, cdp, '.stage [data-etage="2"]'); entendu(page, [FIN_V], "visite coupée : elle va jusqu'au bout"); attendre(page, 1); check(True, "visite coupée : puis la maison du 5"); ctx.close()
        # la flèche passe la visite ; les quatre aides finissent par faire à sa place
        ctx, page, cdp = contexte(browser, donnees(2, neuf=True), [{"kind": "maison", "n": 5}], scenes=True); ouvrir(page); scene(page, "maison"); page.click(".stage .es-suite"); attendre(page, 1); check(True, "la visite : la flèche verte la passe"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(2, neuf=True), [{"kind": "maison", "n": 4}], scenes=True); ouvrir(page); scene(page, "maison"); page.wait_for_timeout(300)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(500)
        page.wait_for_function("() => document.querySelectorAll('.stage .df-ouvert').length === 1", timeout=9000); entendu(page, ["1 et 4, ça fait 5.", ENCORE], "la visite : la quatrième aide ouvre un étage"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "plus", "paniers": [1, 4]}], scenes=True); ouvrir(page); attendre(page, 1); toucher(page, cdp, T(1)); scene(page, "cueillette"); page.wait_for_timeout(300)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(500)
        page.wait_for_function("() => document.querySelectorAll('.stage .df-recolte .df-objet').length === 1", timeout=9000); check(True, "la cueillette : la quatrième aide cueille une pomme"); ctx.close()

    # ---------- Les aides, sur l'iPad mini ----------
    if partie("aides"):
        for vue, vp in (("mini", MINI), ("mini portrait", MINI_P)):
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, *_) in enumerate(QUESTIONS, 1):
                it = attendre(page, k); ecoute(page, question); page.wait_for_timeout(500); mesurer(page, f"{nom} ({vue})"); textes = []
                for e in range(1, 5):
                    avant = len(dits(page)); page.click(".indice"); page.wait_for_timeout(500); textes.append(next((t for t in dits(page)[avant:] if t not in question), ""))
                    if e in (1, 3): mesurer(page, f"{nom} ({vue}), aide {e}", dire=False)
                    if e == 3 and nom in ("chapeau", "etage", "sans-objets", "double", "moitie", "partager", "plus"): page.screenshot(path=str(OUT / f"aide-{nom}-{vue.replace(' ', '-')}.png"))
                check(len(set(textes)) == 4 and all(len(t) > 4 for t in textes), f"{nom} ({vue}) : quatre aides différentes{'' if len(set(textes)) == 4 else ' ' + str(textes)}")
                g = page.evaluate("() => Array.from(document.querySelectorAll('.stage .glow')).map((e) => e.dataset.t ?? e.className)")
                if it["kind"] == "autant": ok = objets(page, ".df-rayon") == 1
                elif it["kind"] == "maison": ok = etage(page, 1, 9000) and paniers(page)[0] == 0
                else: ok = g == [str(it["bonne"])]
                check(ok, f"{nom} ({vue}) : la dernière montre la bonne réponse, ou fait un pas {g}")
                page.wait_for_timeout(250); reussir(page, cdp, it, au_doigt=vue == "mini"); check(suivant(page, k, f"aide-{nom}"), f"{nom} ({vue}) : après les aides, l'enfant finit")
            ctx.close()

    # ---------- Au hasard, comme pour l'enfant ----------
    if partie("hasard"):
        N = 9
        for level in range(1, 7):
            for (vue, vp), graine in ((("mini", MINI), 20 + level), (("mini portrait", MINI_P), 40 + level)):
                ctx, page, cdp = contexte(browser, donnees(level), vp=vp, exercices=N + 1, graine=graine); ouvrir(page); sortes, rates = [], []
                for k in range(1, N + 1):
                    it = attendre(page, k); sortes.append(it.get("histoire") or it["kind"]); page.wait_for_timeout(300)
                    if not mesurer(page, f"niveau {level} ({vue}), {it['kind']} {it['bonne']}", dire=False): page.screenshot(path=str(OUT / f"hasard-{level}-{vue.replace(' ', '-')}-{k}.png"))
                    reussir(page, cdp, it, au_doigt=k % 2 == 1)
                    if not suivant(page, k, f"hasard-{level}-{k}"): rates.append(f"{it['kind']} {it['bonne']}"); break
                check(not rates, f"niveau {level} ({vue}) : {len(sortes)} exercices au hasard, réussis au doigt ({', '.join(sorted(set(sortes)))}){' ; bloqué : ' + str(rates) if rates else ''}"); ctx.close()

    # ---------- Tourner l'iPad, « Réduire les animations », « Premiers pas », la gommette ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "autant", "n": 5}, {"kind": "maison", "n": 7}, H("partager", 9, 3), H("paniers", 3, 3), {"kind": "etage", "n": 10, "vus": 4}, {"kind": "chapeau", "n": 10, "vus": 6}]); ouvrir(page)
        def debut(it):
            if it["kind"] == "autant": glisser(page, cdp, PLUS, RANG); toucher(page, cdp, PLUS); return lambda: objets(page, ".df-rayon") == 2
            if it["kind"] == "maison": [toucher(page, cdp, BLEU) for _ in range(4)]; [toucher(page, cdp, ORANGE) for _ in range(3)]; return lambda: paniers(page) == [0, 4, 3] and etages(page) == 1
            if it.get("histoire") == "partager": [toucher(page, cdp, ".stage .df-tas") for _ in range(4)]; return lambda: objets(page, ".df-tas") == 5
            return None
        for k in range(1, 7):
            it = attendre(page, k); page.wait_for_timeout(300); garde = debut(it); page.wait_for_timeout(1200)
            for vp, vue in ((PORTRAIT, "portrait"), (MINI, "mini"), (MINI_P, "mini portrait"), (PAYSAGE, "paysage")): page.set_viewport_size(vp); page.wait_for_timeout(350); mesurer(page, f"tourner l'iPad au milieu : {it['kind']} ({vue})", dire=vue == "portrait")
            if garde: check(garde(), f"tourner l'iPad au milieu : {it['kind']}, ce qui est posé reste posé")
            reussir(page, cdp, it); check(suivant(page, k, f"tourner-{k}"), f"tourner l'iPad au milieu : {it['kind']}, l'enfant finit")
        ctx.close()
        # « Réduire les animations » : rien ne vole ; le chapeau, la nappe et la feuille se lèvent d'un coup
        ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "autant", "n": 2}, {"kind": "chapeau", "n": 5, "vus": 3}, {"kind": "double", "n": 3}], reduit=True); ouvrir(page); attendre(page, 1)
        page.evaluate("() => { window.__vols = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('ct-vol')) window.__vols++; }).observe(document.body, { childList: true }); }")
        toucher(page, cdp, PLUS); toucher(page, cdp, PLUS); check(objets(page, ".df-rayon") == 2 and page.evaluate("() => window.__vols") == 0, "animations réduites : les poires se posent tout de suite"); toucher(page, cdp, COCHE); suivant(page, 1, "reduit")
        attendre(page, 2); toucher(page, cdp, T(2)); page.wait_for_timeout(60); check(page.evaluate("() => getComputedStyle(document.querySelector('.stage .df-chapeau')).transitionDuration.split(',').every((x) => parseFloat(x) < .02)") and present(page, ".stage .df-leve"), "animations réduites : le chapeau se lève d'un coup"); suivant(page, 2, "reduit-chapeau"); ctx.close()
        # « Premiers pas » : niveau 1 seulement, et l'on attend la fin de la question
        ctx, page, cdp = contexte(browser, donnees(1, neuf=True, parcours="premiers", attendreConsigne=True), [{"kind": "plus", "paniers": [1, 4], "objet": "fraise"}, {"kind": "autant", "n": 3}], duree=1500); ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(200)
        check(page.evaluate("() => document.querySelector('.stage').classList.contains('ecoute')"), "Premiers pas : les paniers dorment pendant la question"); toucher(page, cdp, T(1)); page.wait_for_timeout(200); check(page.evaluate("() => window.__archipelTest.n") == 1, "Premiers pas : touchés trop tôt, ils ne répondent pas")
        reveil = lambda: (page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=9000), page.wait_for_timeout(200))
        reveil(); page.screenshot(path=str(OUT / "premiers.png")); page.evaluate("() => { window.__dureeVoix = 60; }"); toucher(page, cdp, T(1)); check(suivant(page, 1, "premiers"), "Premiers pas : puis le panier qui a le plus de fraises"); it = attendre(page, 2); reveil(); reussir(page, cdp, it); check(suivant(page, 2, "premiers-autant"), "Premiers pas : autant de poires que de pommes, en glissant"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(1, neuf=True, parcours="premiers"), vp=PORTRAIT, exercices=9, graine=3); ouvrir(page); l = []
        for k in range(1, 9): it = attendre(page, k); l.append((it["level"], it.get("cherche"))); reveil(); reussir(page, cdp, it); suivant(page, k, "premiers-hasard")
        check({x for x, _ in l} == {1} and "moins" not in {y for _, y in l}, f"Premiers pas : huit réussites de suite, toujours le premier niveau, et « le plus » seulement pour commencer {l}"); ctx.close()
        # trois exercices : la gommette du dernier
        ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "plus", "paniers": [2, 5]}, {"kind": "chapeau", "n": 5, "vus": 3}, {"kind": "double", "n": 3}], exercices=3); ouvrir(page)
        for k in range(1, 4): it = attendre(page, k); page.wait_for_timeout(300); reussir(page, cdp, it); suivant(page, k, "gommette")
        page.wait_for_selector(".gommette-rituel .sticker-big image", timeout=15000); page.wait_for_timeout(900); g = page.evaluate("() => Promise.all(Array.from(document.querySelectorAll('.gommette-rituel .sticker-big image')).map((im) => { const i = new Image(); i.src = im.getAttribute('href'); return i.decode().then(() => im.getAttribute('href').split('/').pop(), () => 'absente'); }))")
        check(len(g) == 1 and "coccinelle" in g[0] and any("Celle-ci, c'est pour les doubles et les moitiés que tu as trouvés." in t for t in dits(page)), f"la gommette montre la coccinelle, et dit pourquoi {g}"); page.screenshot(path=str(OUT / "gommette.png")); ctx.close()

    browser.close()

print("\n" + ("TOUT VA BIEN" if not errors else f"{len(errors)} ÉCHEC(S) :\n- " + "\n- ".join(errors)))
sys.exit(1 if errors else 0)
