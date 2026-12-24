"""Test de bout en bout (livraison 6, lot 6) : « Les casse-têtes de Rico », sur l'île des Énigmes, au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- les treize sortes de questions : ce qu'on entend, dans l'ordre (la question, puis les fiches d'indices), une erreur et ce
  qu'elle dit de vrai, la bonne réponse ;
- le doigt : glisser une image dans la grille, un ami dans la tour, une poupée sur l'étagère ; lâcher un peu à côté, ou très
  loin ; toucher l'image puis la case, ou la case puis l'image ; un deuxième doigt ; un geste coupé ; le clavier ;
- la balance penche du côté le plus lourd (on mesure les plateaux) ; les cubes s'ajoutent et s'enlèvent ;
- une image qui respecte la règle, mais qu'on ne peut pas encore connaître, donne une aide, pas une erreur ;
- les scènes : essayer la balance, la règle de la grille, le coffre ; coupées par « Revenir à la carte ? », ou quittées ;
- les quatre aides de chaque sorte de question, sur l'iPad mini ;
- au hasard : des exercices de chaque niveau, tirés comme pour l'enfant, réussis au doigt ;
- tourner l'iPad au milieu ; « Réduire les animations » ; « Premiers pas » ; la gommette ;
- tout tient dans l'écran, cibles d'au moins 78 px, axe-core sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/cassetetes.py [dist/index.html] [dossier_captures]   (SEUL=questions,doigt,… pour quelques parties)
"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-cassetetes")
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

COMPETENCES = ("RANGER", "FAMILLES", "BALANCE", "GRILLE", "DEDUIRE")
def donnees(level=1, neuf=False, **plus):
    """neuf : aucune réussite encore (les scènes « essayer la balance » et « la règle » se jouent)."""
    skills = {} if neuf else {f"ENIG.{c}": {"theta": 0.5, "n": 10, "firstSeen": now - 10**9, "lastSeen": now - 10**8, "forms": ["image"], "streak": 1, "nextReview": now + 10**9, "delayedSuccess": False} for c in COMPETENCES}
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": skills, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [],
         "departDone": True, "stories": [], "stairs": {"cassetetes": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1", "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d; window.__spoken = window.__spoken || [];
  window.__archipelTest = { item: null, n: 0, graine: %d, scenes: %s, scene: null, exercices: %d, cassetetes: %s,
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
def toucher(page, cdp, sel):
    """Un doigt au milieu de l'élément (pas un clic programmé : ce qui le couvrirait le prendrait)."""
    appui(cdp, "touchStart", [milieu(page, sel)]); appui(cdp, "touchEnd", []); page.wait_for_timeout(60)
def glisser(page, cdp, de, vers, lever=True):
    """Le doigt prend un élément, va jusqu'à un autre (ou jusqu'à un point), s'y pose, et se lève. (Levé en pleine course, Chrome
    simule un élan pendant une ou deux secondes, et ne donne pas de clic au toucher suivant.)"""
    a, b = milieu(page, de), vers if isinstance(vers, tuple) else milieu(page, vers)
    appui(cdp, "touchStart", [a])
    for i in range(1, 13): appui(cdp, "touchMove", [(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12)]); page.wait_for_timeout(8)
    page.wait_for_timeout(70); appui(cdp, "touchMove", [b]); page.wait_for_timeout(20)
    if lever: appui(cdp, "touchEnd", []); page.wait_for_timeout(60)
def ouvrir(page):
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="enigmes"]'); pret(500)
    page.click('[data-isl="enigmes"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="cassetetes"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def scene(page, nom):
    page.wait_for_function("(n) => window.__archipelTest.scene === n", arg=nom, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap') || window.__archipelTest.scene === 'coffre'", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
pareil = lambda dit, voulu: dit.startswith(voulu[:-1]) if voulu.endswith("…") else dit == voulu   # « Rico a caché… » : le début suffit
def ecoute(page, attendu, ms=6000):
    """Attend que ce qui a été dit finisse par `attendu` ; rend ce qui a été dit sinon."""
    fin = time.time() + ms / 1000
    while time.time() < fin:
        d = dits(page)
        if len(d) >= len(attendu) and all(pareil(x, y) for x, y in zip(d[-len(attendu):], attendu)): return True, d
        page.wait_for_timeout(40)
    return False, dits(page)
def entendu(page, attendu, msg, ms=6000):
    ok, d = ecoute(page, attendu, ms); return check(ok, f"{msg}{'' if ok else ' ; entendu : ' + str(d[-8:])}")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
def auditer(page, nom):
    page.add_script_tag(content=AXE); graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
# La cible d'un bouton : son cadre, agrandi par son ::after quand il en a un (un plateau de balance, une poupée sur l'étagère).
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled;
  const cible = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e, '::after'); if (s.content === 'none' || s.position !== 'absolute') return r; const p = (x) => parseFloat(x) || 0; return { width: r.width - p(s.left) - p(s.right), height: r.height - p(s.top) - p(s.bottom) }; };
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  const tous = Array.from(document.querySelectorAll('.stage button:not(.ct-moitie), .stage .titem, .stage .ct-balance, .stage .ct-grille, .stage .ct-tour, .stage .ct-coffre, .stage .ct-modele')).filter(vu);
  for (const el of tous) {
    const r = el.getBoundingClientRect(), c = cible(el);
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [x, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(x) + ' : ' + nom(el));
    if ((el.tagName === 'BUTTON' || el.classList.contains('titem')) && (c.width < 77.5 || c.height < 77.5)) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(c.width) + 'x' + Math.round(c.height));
    for (const autre of tous) { if (autre === el || autre.contains(el) || el.contains(autre)) continue; const a = autre.getBoundingClientRect(); if (r.left < a.right - 2 && r.right > a.left + 2 && r.top < a.bottom - 2 && r.bottom > a.top + 2) out.push('se chevauchent : ' + nom(el) + ' et ' + nom(autre)); }
  }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of tous) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .3) out.push('sous l’hôte : ' + nom(el)); }
  for (const im of document.querySelectorAll('.stage img')) if (!im.complete || !im.naturalWidth) out.push('image absente : ' + im.getAttribute('src'));
  return [...new Set(out)];
}"""
def mesurer(page, nom, dire=True):
    pb = page.evaluate(MESURES_JS)
    if dire or pb: check(not pb, f"{nom} : tout tient dans l'écran, rien ne se couvre, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")
    return not pb
def hauteurs(page, k=0):
    """La hauteur (en px depuis le haut) des deux plateaux d'une balance : le plus lourd est plus bas."""
    return page.evaluate("(k) => Array.from(document.querySelectorAll('.stage .ct-balance')[k].querySelectorAll('.ct-tige')).map((t) => Math.round(t.getBoundingClientRect().top))", k)
present = lambda page, sel: page.locator(sel).count() > 0

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL

# ---------- Ce que fait l'enfant pour réussir ----------
def gestes(it):
    """Des éléments à toucher, ou (pièce, place) à glisser."""
    k = it["kind"]
    if k in ("ranger", "vrai"): return [(f'.stage .ct-a-ranger[data-t="{x}"]', f'.stage .ct-place[data-place="{i}"]') for i, x in enumerate(it["ordre"])]
    if k == "grille": return [(f'.stage .ct-piece[data-piece="{it["solution"][i]}"]', f'.stage .ct-vide[data-place="{i}"]') for i, x in enumerate(it["depart"]) if x is None]
    if k == "tour": return [(f'.stage .ct-piece[data-piece="{x}"]', f'.stage .ct-etage[data-place="{i}"]') for i, x in enumerate(it["etages"])]
    if k == "equilibre": return [".stage .ct-plus"] * it["cubes"]
    return [f'.stage [data-t="{it["cible"]}"]']
def reussir(page, cdp, it, au_doigt=True):
    """Réussit l'exercice : au doigt en glissant, ou en touchant la pièce puis sa place."""
    if it["kind"] == "boites":
        a, b = (f'.stage .tbin[data-bin="{f}"]' for f in it["familles"])
        for x in it["choix"]:
            s = f'.stage .titem[data-item="{x}"]'
            if not present(page, s): continue
            glisser(page, cdp, s, a); page.wait_for_timeout(250)
            if present(page, s): page.wait_for_timeout(500); glisser(page, cdp, s, b); page.wait_for_timeout(250)
        return
    for g in gestes(it):
        if isinstance(g, str): toucher(page, cdp, g); page.wait_for_timeout(150)
        elif au_doigt: glisser(page, cdp, *g); page.wait_for_timeout(560 if it["kind"] != "grille" else 120)
        else: toucher(page, cdp, g[0]); toucher(page, cdp, g[1]) if it["kind"] not in ("ranger", "vrai") else None; page.wait_for_timeout(560 if it["kind"] != "grille" else 120)

# Les sortes de questions : ce qu'on impose, ce qu'on entend, une erreur (ce qu'on touche, ce qu'elle dit), ce que dit la réussite.
COUSINS = {"kind": "qui", "genre": "cousins", "choses": ["rouge+chapeau", "rouge", "bleue+chapeau", "jaune+lunettes"], "coupable": "rouge+chapeau", "indices": [{"trait": "chapeau"}, {"trait": "bleue", "non": True}]}
ANIMAUX = {"kind": "qui", "genre": "animaux", "n": 6, "choses": ["elephant", "hibou", "flamant", "requin", "cochon", "crocodile"], "coupable": "cochon", "indices": [{"trait": "pattes"}, {"trait": "vert", "non": True}, {"trait": "gris", "non": True}]}
TOUR = {"kind": "tour", "tour": ["souris", "chat", "hibou"], "indicesTour": [{"qui": "hibou", "etage": 2}, {"qui": "souris", "sens": "dessous", "de": "chat"}]}
T = lambda x: f'.stage [data-t="{x}"]'
P = lambda x: f'.stage .ct-piece[data-piece="{x}"]'
QUESTIONS = [
    ("ranger", {"kind": "ranger", "serie": "poupees", "n": 3, "sens": "monte"}, ["Range les poupées, de la plus petite à la plus grande."], T(5), ["Il y en a une plus petite. Cherche encore."], "Oui ! De la plus petite à la plus grande."),
    ("ranger-cinq", {"kind": "ranger", "serie": "crayons", "n": 5, "sens": "descend"}, ["Range les crayons, du plus long au plus court."], T(1), ["Il y en a un plus long. Cherche encore."], "Oui ! Du plus long au plus court."),
    ("vrai", {"kind": "vrai", "trois": ["souris", "chat", "elephant"]}, ["Ici, ils ont tous la même taille. Mais en vrai ? Range-les, du plus petit au plus grand."], T("elephant"), ["En vrai, il y a plus petit que l'éléphant. Cherche encore."], "Oui ! Du plus petit au plus grand."),
    ("ensemble", {"kind": "ensemble", "de": "cle"}, ["Qu'est-ce qui va avec la clé ?"], None, ["Ça, c'est…"], "Oui ! La clé ouvre la porte."),
    ("boites", {"kind": "boites", "familles": ["animal", "fruit"], "choses": ["chat", "pomme", "girafe", "banane"]}, ["Range les animaux dans une boîte, et les fruits dans l'autre."], ('.stage .titem[data-item="pomme"]', '.stage .tbin[data-bin="animal"]'), ["La pomme est un fruit. Elle va dans l'autre boîte."], "Oui ! Tout est bien rangé."),
    ("intrus", {"kind": "intrus", "familles": ["fruit", "animal"], "intrus": "chien", "choses": ["pomme", "banane", "chien", "cerises"]}, ["Trois images vont ensemble. Touche l'intrus : celui qui ne va pas avec les autres."], T("cerises"), ["Les cerises sont des fruits. Cherche encore."], "Oui ! Le chien est un animal. Les autres sont des fruits."),
    ("peser", {"kind": "peser", "paire": ["brique", "plume"], "cherche": "lourd"}, ["Regarde la balance. Qu'est-ce qui est le plus lourd ?"], T("plume"), ["Ce plateau est monté : c'est le plus léger."], "Oui ! C'est la brique. Le plus lourd fait descendre la balance."),
    ("deviner", {"kind": "deviner", "paire": ["ballon", "caillou"]}, ["À ton avis, qu'est-ce qui est le plus lourd…"], T("ballon"), ["Regarde la balance ! Elle descend de l'autre côté."], "Oui ! Le petit caillou est plus lourd que le grand ballon. Grand, ça ne veut pas dire lourd."),
    ("cadeaux", {"kind": "cadeaux", "paire": ["marteau", "plume"], "cherche": "lourd"}, ["Rico a caché…"], T("plume"), ["Ce cadeau est monté : il est léger."], "Oui ! Voilà le marteau."),
    ("equilibre", {"kind": "equilibre", "jouet": "ourson", "cubes": 3}, ["Combien de cubes faut-il, pour peser autant que l'ourson ? Ajoute des cubes, jusqu'à ce que la balance soit bien droite."], "trop", ["Il y a trop de cubes. Touche les cubes de la balance, pour en enlever un."], "Oui ! L'ourson pèse autant que trois cubes."),
    ("trois", {"kind": "trois", "trois": ["ourson", "robot", "canard"], "cherche": "lourd"}, ["Regarde les deux balances. Quel jouet est le plus lourd des trois ?"], T("robot"), ["Un autre jouet est plus lourd que le robot. Cherche encore."], "Oui ! C'est l'ourson le plus lourd des trois."),
    ("grille", {"kind": "grille", "n": 3}, ["Remplis la grille. Sur une ligne, jamais deux fois la même image. Dans une colonne non plus."], "conflit", ["Il y a déjà…"], "Oui ! La grille est complète."),
    ("grille-quatre", {"kind": "grille", "n": 4}, ["Remplis la grille. Sur une ligne, jamais deux fois la même image. Dans une colonne non plus."], "conflit", ["Il y a déjà…"], "Oui ! La grille est complète."),
    ("cousins", COUSINS, ["Un cousin de Rico se cache ici. Écoute les indices, et trouve-le !", "Il a un chapeau.", "Son écharpe n'est pas bleue."], T("rouge"), ["Regarde celui-là. Il n'a pas de chapeau.", "Il a un chapeau.", "Son écharpe n'est pas bleue."], "Oui, c'est lui ! Il a un chapeau. Son écharpe n'est pas bleue."),
    ("animaux", ANIMAUX, ["Rico pense à un animal. Écoute les indices, et trouve-le !", "Il a quatre pattes.", "Il n'est pas vert.", "Il n'est pas gris."], T("crocodile"), ["Regarde celui-là. Il est vert.", "Il a quatre pattes.", "Il n'est pas vert.", "Il n'est pas gris."], "Oui, c'est lui ! Il a quatre pattes. Il n'est pas vert. Il n'est pas gris."),
    ("tour", TOUR, ["Trois amis habitent dans la tour. Écoute les indices, et mets chacun à son étage.", "Le hibou habite tout en haut.", "La souris habite en dessous du chat."], (P("souris"), '.stage .ct-etage[data-place="2"]'), ["Écoute encore. Le hibou habite tout en haut."], "Oui ! Chacun est chez lui."),
]
def conflit(it):
    """Une image déjà sur la ligne ou dans la colonne d'une case vide."""
    n = round(len(it["depart"]) ** 0.5)
    for i, x in enumerate(it["depart"]):
        if x is None:
            for j, y in enumerate(it["depart"]):
                if y and j != i and (j // n == i // n or j % n == i % n): return P(y), f'.stage .ct-vide[data-place="{i}"]'
def se_tromper(page, cdp, it, faux):
    if faux == "trop":   # un enfant pressé : quatre cubes d'un coup, sans attendre la balance
        for _ in range(it["cubes"] + 1): toucher(page, cdp, ".stage .ct-plus")
    elif faux == "conflit": glisser(page, cdp, *conflit(it))
    elif faux is None: toucher(page, cdp, T(next(x for x in it["choix"] if x != it["cible"])))
    elif isinstance(faux, tuple): glisser(page, cdp, *faux)
    else: toucher(page, cdp, faux)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Les treize sortes de questions ----------
    if partie("questions"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, faux, erreur, fete) in enumerate(QUESTIONS, 1):
                it = attendre(page, k); entendu(page, question, f"{nom} ({vue}) : la question")
                page.wait_for_timeout(1300 if it["kind"] in ("peser", "cadeaux", "trois") else 100)
                mesurer(page, f"{nom} ({vue})"); auditer(page, f"{nom} ({vue})"); page.screenshot(path=str(OUT / f"{nom}-{vue}.png"))
                se_tromper(page, cdp, it, faux); entendu(page, erreur, f"{nom} ({vue}) : une erreur dit ce qui est vrai", 8000)
                page.wait_for_timeout(700)
                avant = len(dits(page))
                if faux == "trop": toucher(page, cdp, ".stage .ct-cubes")
                else: reussir(page, cdp, it, au_doigt=vue == "paysage")
                ok = suivant(page, k, f"{nom}-{vue}"); d = dits(page)[avant:]
                check(ok and any(t.startswith(fete) for t in d), f"{nom} ({vue}) : la bonne réponse, et ce qu'elle dit{'' if any(t.startswith(fete) for t in d) else ' ; entendu : ' + str(d[:6])}")
            ctx.close()

    # ---------- Le doigt ----------
    if partie("doigt"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "grille", "n": 4}, TOUR, {"kind": "ranger", "serie": "oursons", "n": 5, "sens": "monte"}, {"kind": "boites", "familles": ["animal", "fruit"], "choses": ["chat", "pomme", "girafe", "banane"]}], vp); ouvrir(page)
            it = attendre(page, 1); ecoute(page, QUESTIONS[12][2]); l = gestes(it); vides = lambda: page.locator(".stage .ct-vide").count(); n = vides(); dit = len(dits(page))
            # en glissant : la pièce suit le doigt, la case s'éclaire, l'image se pose
            glisser(page, cdp, *l[0], lever=False)
            f, c = cadre(page, ".tghost"), milieu(page, l[0][1])
            check(abs(f[0] + f[2] / 2 - c[0]) < 3 and abs(f[1] + f[3] / 2 - c[1]) < 3, f"doigt ({vue}) : l'image suit le doigt, sans saut {f} {c}"); check(present(page, ".stage .ct-vide.ct-dessous"), f"doigt ({vue}) : la case sous le doigt s'éclaire")
            page.screenshot(path=str(OUT / f"glisser-{vue}.png")); appui(cdp, "touchEnd", []); page.wait_for_timeout(120)
            check(vides() == n - 1 and not present(page, ".tghost"), f"doigt ({vue}) : lâchée, elle se pose")
            # un peu à côté de la case : elle y va quand même (à gauche ou à droite, là où il n'y a pas d'autre case vide plus proche)
            (x, y, w, h), g = cadre(page, l[1][1]), cadre(page, ".stage .ct-grille"); glisser(page, cdp, l[1][0], (x + w / 2, y + h + 12)); page.wait_for_timeout(120)
            check(vides() == n - 2, f"doigt ({vue}) : lâchée un peu à côté, elle va dans la case la plus proche")
            # très loin, ou un geste que l'iPad coupe : elle revient, sans un mot, et rien n'est noté
            glisser(page, cdp, l[2][0], (g[0] - 40, g[1] + 20)); glisser(page, cdp, *l[2], lever=False); appui(cdp, "touchCancel", []); page.wait_for_timeout(150)
            check(vides() == n - 2 and len(dits(page)) == dit and not present(page, ".tghost, .ct-prise"), f"doigt ({vue}) : lâchée très loin, ou le geste coupé, elle revient {dits(page)[dit:]}")
            # un deuxième doigt, posé pendant le geste, ne compte pas
            a, b = milieu(page, l[2][0]), milieu(page, l[2][1]); autre = milieu(page, next(x for x in (P(i) for i in it["images"]) if x != l[2][0]))
            appui(cdp, "touchStart", [a]); appui(cdp, "touchMove", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]); appui(cdp, "touchStart", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), autre]); appui(cdp, "touchMove", [b, autre]); page.wait_for_timeout(30)
            check(page.locator(".tghost").count() == 1, f"doigt ({vue}) : un deuxième doigt ne prend rien"); appui(cdp, "touchEnd", []); page.wait_for_timeout(150)
            check(vides() == n - 3, f"doigt ({vue}) : le premier doigt a posé son image")
            # l'image, puis la case
            toucher(page, cdp, l[3][0]); check(page.locator(f'{l[3][0]}.ct-choisie[aria-pressed="true"]').count() == 1, f"doigt ({vue}) : touchée, l'image est choisie"); toucher(page, cdp, l[3][0]); check(not present(page, ".ct-choisie"), f"doigt ({vue}) : touchée encore, elle ne l'est plus")
            toucher(page, cdp, l[3][0]); toucher(page, cdp, l[3][1]); page.wait_for_timeout(120); check(vides() == n - 4, f"doigt ({vue}) : l'image, puis la case")
            # la case, puis l'image
            toucher(page, cdp, l[4][1]); check(present(page, f"{l[4][1]}.ct-visee"), f"doigt ({vue}) : touchée d'abord, la case attend son image"); toucher(page, cdp, l[4][0]); check(suivant(page, 1, f"doigt-{vue}"), f"doigt ({vue}) : la case, puis l'image ; la grille est finie")
            # la tour : toucher un ami dit son nom ; au clavier, Entrée sur l'ami puis sur l'étage
            # (une voix plus lente : le doigt se pose pendant le dernier indice, pas juste après)
            attendre(page, 2); page.evaluate("() => { window.__dureeVoix = 700; }"); ecoute(page, TOUR and QUESTIONS[15][2]); toucher(page, cdp, P("chat")); entendu(page, ["Le chat.", *QUESTIONS[15][2][1:]], f"doigt ({vue}) : toucher un ami pendant qu'on lit les indices dit son nom, puis les redit"); page.evaluate("() => { window.__dureeVoix = 60; }"); page.wait_for_timeout(800)
            page.wait_for_timeout(700); n = len(dits(page)); toucher(page, cdp, P("hibou")); page.wait_for_timeout(700); check(dits(page)[n:] == ["Le hibou."], f"doigt ({vue}) : ensuite, son nom seulement {dits(page)[n:]}"); toucher(page, cdp, P("chat")); toucher(page, cdp, '.stage .ct-etage[data-place="1"]'); page.wait_for_timeout(560); check(present(page, '.stage [data-loge="chat"]'), f"doigt ({vue}) : puis l'étage, et il y habite")
            page.focus(P("souris")); page.keyboard.press("Enter"); page.focus('.stage .ct-etage[data-place="0"]'); page.keyboard.press("Enter"); page.wait_for_timeout(560); check(present(page, '.stage [data-loge="souris"]'), f"doigt ({vue}) : au clavier aussi")
            glisser(page, cdp, P("hibou"), '.stage .ct-etage[data-place="2"]'); check(suivant(page, 2, f"tour-{vue}"), f"doigt ({vue}) : le dernier, en glissant ; la tour est pleine")
            # l'étagère : ailleurs que la bonne place, elle le dit ; à sa vraie place, avant les autres, c'est juste
            attendre(page, 3); ecoute(page, ["Range les oursons, du plus petit au plus grand."]); glisser(page, cdp, T(2), '.stage .ct-place[data-place="4"]'); entendu(page, ["Ce n'est pas sa place. Cherche encore."], f"doigt ({vue}) : un ourson à la mauvaise place")
            page.wait_for_timeout(600); glisser(page, cdp, T(5), '.stage .ct-place[data-place="4"]'); page.wait_for_timeout(560); check(present(page, '.stage .ct-place.ct-pleine[data-place="4"]'), f"doigt ({vue}) : le plus grand, tout de suite à sa place")
            # soulevé, puis reposé où il était : il a changé d'avis, ce n'est pas une réponse
            n = len(dits(page)); a = milieu(page, T(4)); appui(cdp, "touchStart", [a])
            for q in ((a[0], a[1] - 60), (a[0] + 50, a[1] - 120), (a[0] + 10, a[1] - 40), (a[0] + 4, a[1] + 3)): appui(cdp, "touchMove", [q]); page.wait_for_timeout(30)
            appui(cdp, "touchEnd", []); page.wait_for_timeout(500); check(len(dits(page)) == n and not present(page, ".tghost, .stage .ct-prise"), f"doigt ({vue}) : soulevé puis reposé, rien ne se passe {dits(page)[n:]}")
            # une main posée à côté, l'autre glisse ; puis trois oursons touchés d'affilée, pendant que le précédent vole
            r = cadre(page, ".stage .ct-haut"); pose, (x, y), b = (r[0] + r[2] / 2, r[1] + r[3] + 6), milieu(page, T(1)), milieu(page, '.stage .ct-place[data-place="0"]'); appui(cdp, "touchStart", [pose]); appui(cdp, "touchStart", [pose, (x, y)])
            for i in range(1, 9): appui(cdp, "touchMove", [pose, (x + (b[0] - x) * i / 8, y + (b[1] - y) * i / 8)]); page.wait_for_timeout(12)
            page.wait_for_timeout(60); appui(cdp, "touchEnd", [pose]); appui(cdp, "touchEnd", []); page.wait_for_timeout(560); check(present(page, '.stage .ct-place.ct-pleine[data-place="0"]'), f"doigt ({vue}) : une main posée n'empêche pas l'autre de glisser")
            for x in (2, 3, 4): toucher(page, cdp, T(x))
            check(suivant(page, 3, f"etagere-{vue}"), f"doigt ({vue}) : les autres, touchés d'affilée, dans l'ordre")
            # les boîtes : l'image, puis la boîte
            attendre(page, 4); ecoute(page, QUESTIONS[4][2])
            for x, f in (("chat", "animal"), ("banane", "fruit"), ("pomme", "fruit"), ("girafe", "animal")): toucher(page, cdp, f'.stage .titem[data-item="{x}"]'); page.wait_for_timeout(420); toucher(page, cdp, f'.stage .tbin[data-bin="{f}"]'); page.wait_for_timeout(420)
            check(suivant(page, 4, f"boites-{vue}"), f"doigt ({vue}) : les boîtes, en touchant l'image puis la boîte"); ctx.close()

    # ---------- La balance ----------
    if partie("balance"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "peser", "paire": ["ancre", "plume"], "cherche": "leger"}, {"kind": "deviner", "paire": ["chapeau", "brique"]}, {"kind": "cadeaux", "paire": ["livres", "fraise"], "cherche": "leger"}, {"kind": "equilibre", "jouet": "robot", "cubes": 4}, {"kind": "trois", "trois": ["auto", "train", "dino"], "cherche": "leger"}], vp); ouvrir(page)
            it = attendre(page, 1); page.wait_for_timeout(1400); h = hauteurs(page); lourd = it["paire"].index("ancre"); check(h[lourd] > h[1 - lourd] + 20, f"balance ({vue}) : l'ancre fait descendre son plateau {h} {it['paire']}")
            toucher(page, cdp, T("plume")); suivant(page, 1, "peser"); check(any(t.startswith("Oui ! C'est la plume. Le plus léger monte.") for t in dits(page)), f"balance ({vue}) : « le plus léger », c'est la plume")
            # deviner : la balance est droite tant qu'on n'a pas répondu ; puis les deux choses s'y posent
            it = attendre(page, 2); h = hauteurs(page); check(h[0] == h[1] and not present(page, ".stage .ct-charge .ct-chose"), f"deviner ({vue}) : la balance est vide, et droite {h}")
            toucher(page, cdp, T("chapeau")); page.wait_for_timeout(1900); h = hauteurs(page); lourd = it["paire"].index("brique"); check(h[lourd] > h[1 - lourd] + 20 and page.locator(".stage .ct-charge .ct-chose").count() == 2, f"deviner ({vue}) : après une erreur, on pèse, et la brique descend {h}")
            page.screenshot(path=str(OUT / f"deviner-pese-{vue}.png")); toucher(page, cdp, T("brique")); suivant(page, 2, "deviner")
            it = attendre(page, 3); page.wait_for_timeout(1400); h = hauteurs(page); lourd = it["paire"].index("livres"); check(h[lourd] > h[1 - lourd] + 20, f"cadeaux ({vue}) : les livres font descendre leur cadeau {h}")
            noms = page.evaluate("() => Array.from(document.querySelectorAll('.stage .ct-chose')).map((e) => e.getAttribute('aria-label'))"); check(noms == ["Le cadeau de gauche", "Le cadeau de droite"], f"cadeaux ({vue}) : rien ne dit ce qu'il y a dedans {noms}")
            toucher(page, cdp, T("fraise")); page.wait_for_timeout(200); check(present(page, '.stage .ct-chose.ct-ouvert .ct-surprise img'), f"cadeaux ({vue}) : le cadeau s'ouvre sur la fraise"); page.screenshot(path=str(OUT / f"cadeau-ouvert-{vue}.png")); suivant(page, 3, "cadeaux")
            # les cubes : on en met trop, on en enlève
            attendre(page, 4); h = hauteurs(page); check(h[0] > h[1] + 20, f"equilibre ({vue}) : au début, le robot est en bas {h}"); ecarts = []
            for k in range(1, 4): toucher(page, cdp, ".stage .ct-plus"); page.wait_for_timeout(1300); h = hauteurs(page); ecarts.append(h[0] - h[1]); check(page.locator(f'.stage .ct-cubes[data-cubes="{k}"]').count() == 1 and h[0] > h[1], f"equilibre ({vue}) : {k} cube{'s' if k > 1 else ''}, le robot est encore plus lourd {h}")
            check(ecarts == sorted(ecarts, reverse=True) and len(set(ecarts)) == 3, f"equilibre ({vue}) : à chaque cube, la balance penche moins {ecarts}")
            for _ in range(3): toucher(page, cdp, ".stage .ct-plus")
            page.wait_for_timeout(1400); h = hauteurs(page); check(h[1] > h[0] + 10 and page.evaluate("() => window.__archipelTest.n") == 4, f"equilibre ({vue}) : six cubes, c'est trop {h}"); page.screenshot(path=str(OUT / f"trop-de-cubes-{vue}.png")); mesurer(page, f"equilibre ({vue}), six cubes")
            toucher(page, cdp, ".stage .ct-cubes"); page.wait_for_timeout(1300); toucher(page, cdp, ".stage .ct-cubes"); page.wait_for_timeout(1000); h = hauteurs(page); check(abs(h[0] - h[1]) <= 2, f"equilibre ({vue}) : quatre cubes, la balance est droite {h}"); check(suivant(page, 4, "equilibre"), f"equilibre ({vue}) : et c'est gagné")
            # deux balances : le petit train est sur les deux
            it = attendre(page, 5); page.wait_for_timeout(1500); noms = page.evaluate("() => Array.from(document.querySelectorAll('.stage .ct-balance')).map((b) => [b.getAttribute('aria-label'), Array.from(b.querySelectorAll('.ct-chose')).map((c) => c.getAttribute('aria-label'))])")
            for k, (nom, l) in enumerate(noms): h = hauteurs(page, k); lourd = 0 if h[0] > h[1] else 1; check(f"{l[lourd][0].lower()}{l[lourd][1:]} est plus lourd" in nom and "Le petit train" in l, f"deux balances ({vue}) : ce qu'elle montre est ce qu'elle dit {nom} {l} {h}")
            toucher(page, cdp, '.stage .ct-balance [data-t="auto"]'); entendu(page, ["Un autre jouet est plus léger que la petite voiture. Cherche encore."], f"deux balances ({vue}) : un jouet se touche aussi sur sa balance"); page.wait_for_timeout(300)
            toucher(page, cdp, '.stage .ct-cartes [data-t="dino"]'); check(suivant(page, 5, "trois") and any(t.startswith("Oui ! C'est le dinosaure le plus léger des trois.") for t in dits(page)), f"deux balances ({vue}) : le plus léger des trois"); ctx.close()

    # ---------- Une image possible, mais qu'on ne peut pas encore connaître ----------
    if partie("pas-encore"):
        ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "grille", "n": 4}] * 4 + [TOUR], graine=4); ouvrir(page); vu = False
        for k in range(1, 5):
            it = attendre(page, k); ecoute(page, QUESTIONS[12][2]); n = 4; g = it["depart"]
            for i, x in enumerate(g):
                if x is not None or vu: continue
                autour = {g[j] for j in range(16) if j != i and (j // n == i // n or j % n == i % n)}; libres = [y for y in it["images"] if y not in autour and y != it["solution"][i]]
                if not libres: continue
                vu = True; glisser(page, cdp, P(libres[0]), f'.stage .ct-vide[data-place="{i}"]'); entendu(page, ["Peut-être, mais on ne peut pas encore le savoir. Regarde plutôt la case qui brille."], "pas encore : l'image pourrait y aller ; Rico montre une autre case")
                b = page.evaluate("() => Array.from(document.querySelectorAll('.stage .ct-vide.glow')).map((e) => Number(e.dataset.place))"); seule = [y for y in it["images"] if y not in {g[j] for j in range(16) if b and j != b[0] and (j // n == b[0] // n or j % n == b[0] % n)}]
                check(len(b) == 1 and seule == [it["solution"][b[0]]], f"pas encore : dans la case qui brille, une seule image peut aller {b} {seule}"); check(not present(page, ".stage .wobble, .stage .ct-conflit"), "pas encore : rien ne tremble, ce n'est pas une erreur"); page.screenshot(path=str(OUT / "pas-encore.png")); page.wait_for_timeout(400)
            reussir(page, cdp, it); suivant(page, k, f"pas-encore-{k}")
        check(vu, "pas encore : au moins une des quatre grilles a une case où l'on hésite")
        attendre(page, 5); ecoute(page, QUESTIONS[15][2]); glisser(page, cdp, P("souris"), '.stage .ct-etage[data-place="1"]'); entendu(page, ["Pas là. Mets les indices ensemble. Cherche d'abord où habite le hibou.", *QUESTIONS[15][2][1:]], "dans la tour, il faut mettre les deux indices ensemble : ils sont redits, et un autre ami brille")
        page.wait_for_timeout(400); n = len(dits(page)); glisser(page, cdp, P("souris"), '.stage .ct-etage[data-place="2"]'); page.wait_for_timeout(1500); check(dits(page)[n:] == ["Écoute encore. Le hibou habite tout en haut."], f"dans la tour, une erreur redit son indice, une seule fois {dits(page)[n:]}")
        page.click(".indice"); entendu(page, ["Regarde l'étage barré : le hibou n'habite pas là.", *QUESTIONS[15][2][1:]], "dans la tour, l'aide barre un étage, et redit les indices"); check(page.locator(".stage .ct-etage .ct-pas-ici img").count() == 1, "dans la tour, la tête barrée est à cet étage"); page.screenshot(path=str(OUT / "etage-barre.png"))
        reussir(page, cdp, page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")); suivant(page, 5, "tour")
        log = stockees(page)["profiles"][0]["log"]; check(len(log) >= 5, f"pas encore : {len(log)} exercices notés"); ctx.close()

    # ---------- Les fiches d'indices ----------
    if partie("indices"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6), [ANIMAUX, COUSINS], vp, duree=500); ouvrir(page); attendre(page, 1); fiches = ["Il a quatre pattes.", "Il n'est pas vert.", "Il n'est pas gris."]
            page.wait_for_function("() => document.querySelector('.stage .ct-fiche.saying')", timeout=8000); check(page.locator(".stage .ct-fiche.saying").count() == 1, f"indices ({vue}) : la fiche s'éclaire pendant qu'elle est dite"); page.screenshot(path=str(OUT / f"fiche-dite-{vue}.png"))
            entendu(page, [QUESTIONS[14][2][0], *fiches], f"indices ({vue}) : les fiches, l'une après l'autre"); page.wait_for_timeout(700); avant = len(dits(page))
            toucher(page, cdp, '.stage [data-bin="indice-1"]'); page.wait_for_timeout(1300); check(dits(page)[avant:] == ["Il n'est pas vert."], f"indices ({vue}) : toucher une fiche la redit, elle seule {dits(page)[avant:]}")
            avant = len(dits(page)); page.click('.top button[aria-label="Réécouter la consigne"]'); entendu(page, [QUESTIONS[14][2][0], *fiches], f"indices ({vue}) : l'oreille redit tout"); page.wait_for_timeout(700)
            toucher(page, cdp, T("cochon")); suivant(page, 1, "animaux"); attendre(page, 2); ctx.close()

    # ---------- Les scènes ----------
    if partie("scenes"):
        for vue, vp in VUES:
            # essayer la balance, avant sa première question
            ctx, page, cdp = contexte(browser, donnees(3, neuf=True), [{"kind": "peser", "paire": ["brique", "plume"], "cherche": "lourd"}], vp, scenes=True); ouvrir(page); scene(page, "balance"); entendu(page, ["Voici la balance de Rico. Pose quelque chose de chaque côté, et regarde bien."], f"essayer la balance ({vue}) : la consigne")
            mesurer(page, f"essayer la balance ({vue})"); auditer(page, f"essayer la balance ({vue})"); page.screenshot(path=str(OUT / f"essai-{vue}.png"))
            toucher(page, cdp, P("plume")); page.wait_for_timeout(1500); h = hauteurs(page); check(h[0] > h[1] + 10, f"essayer la balance ({vue}) : touchée, la plume se pose, et son plateau descend {h}")
            glisser(page, cdp, P("brique"), '.stage .ct-moitie[data-place="1"]'); entendu(page, ["La brique est plus lourde que la plume.", "Le plus lourd fait descendre la balance. Essaie encore, avec autre chose."], f"essayer la balance ({vue}) : glissée en face, la brique la fait remonter", 8000); h = hauteurs(page); check(h[1] > h[0] + 20, f"essayer la balance ({vue}) : elle est en bas {h}"); page.screenshot(path=str(OUT / f"essai-pese-{vue}.png"))
            glisser(page, cdp, P("fraise"), '.stage .ct-moitie[data-place="1"]'); entendu(page, ["La fraise est plus lourde que la plume.", "Tu sais t'en servir. Maintenant, à toi de jouer !"], f"essayer la balance ({vue}) : une autre à la place, et c'est fini", 8000)
            attendre(page, 1); check(True, f"essayer la balance ({vue}) : puis la question arrive"); toucher(page, cdp, T("brique")); suivant(page, 1, "essai")
            # à la fin de la partie : le coffre
            scene(page, "coffre"); entendu(page, ["Voici le coffre de Rico. Il a trois serrures. Glisse chaque clé dans la bonne serrure !"], f"coffre ({vue}) : la consigne"); mesurer(page, f"coffre ({vue})"); auditer(page, f"coffre ({vue})"); page.screenshot(path=str(OUT / f"coffre-{vue}.png"))
            formes = page.evaluate("() => Array.from(document.querySelectorAll('.stage .ct-serrure')).map((e) => e.dataset.place)"); serrure = lambda f: f'.stage .ct-serrure[data-place="{f}"]'
            glisser(page, cdp, P(formes[0]), serrure(formes[1])); entendu(page, ["Cette clé n'entre pas ici. Regarde sa forme."], f"coffre ({vue}) : une clé d'une autre forme n'entre pas"); check(page.locator(".stage .ct-cle:not(.ct-partie)").count() == 3, f"coffre ({vue}) : elle revient à sa place"); page.wait_for_timeout(450)
            glisser(page, cdp, P(formes[0]), serrure(formes[0])); entendu(page, ["Clac !"], f"coffre ({vue}) : la bonne tourne"); page.wait_for_timeout(300); toucher(page, cdp, P(formes[1])); toucher(page, cdp, serrure(formes[1])); page.wait_for_timeout(500)
            page.set_viewport_size(PORTRAIT if vue == "paysage" else PAYSAGE); page.wait_for_timeout(500); mesurer(page, f"coffre ({vue}, puis tourné)"); check(page.locator(".stage .ct-serrure.ct-tournee").count() == 2, f"coffre ({vue}, puis tourné) : les deux serrures restent ouvertes")
            glisser(page, cdp, P(formes[2]), serrure(formes[2])); entendu(page, ["Oh, un trésor ! Bravo, tu as ouvert le coffre de Rico."], f"coffre ({vue}) : la troisième, et il s'ouvre"); page.wait_for_timeout(250); check(page.locator(".stage .ct-tresor img").count() == 3, f"coffre ({vue}) : trois trésors"); page.screenshot(path=str(OUT / f"coffre-ouvert-{vue}.png"))
            page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); ctx.close()
            # la règle de la grille, avant la première
            ctx, page, cdp = contexte(browser, donnees(4, neuf=True), [{"kind": "grille", "n": 3}], vp, scenes=True); ouvrir(page); scene(page, "regle-grille"); entendu(page, ["Regarde cette grille. Touche une flèche : sur une ligne, chaque image ne vient qu'une fois."], f"règle ({vue}) : la consigne")
            mesurer(page, f"règle ({vue})"); auditer(page, f"règle ({vue})"); page.screenshot(path=str(OUT / f"regle-{vue}.png"))
            ligne = page.evaluate("() => Array.from(document.querySelectorAll('.stage .ct-case')).slice(3, 6).map((c) => c.getAttribute('aria-label') + '.')"); toucher(page, cdp, '.stage [data-fleche="ligne-1"]'); entendu(page, [*ligne, "Et maintenant, touche une flèche du haut. Dans une colonne non plus, jamais deux fois la même image."], f"règle ({vue}) : la ligne touchée se nomme, image par image"); check(len(set(ligne)) == 3, f"règle ({vue}) : trois images différentes {ligne}")
            check(page.evaluate("() => document.querySelector('.stage [data-fleche=\"ligne-0\"]').disabled && !document.querySelector('.stage [data-fleche=\"colonne-0\"]').disabled"), f"règle ({vue}) : maintenant, ce sont les flèches du haut")
            # ou bien en touchant une image de la grille : sa colonne
            col = page.evaluate("() => [2, 5, 8].map((i) => document.querySelectorAll('.stage .ct-case')[i].getAttribute('aria-label') + '.')"); toucher(page, cdp, ".stage .ct-case >> nth=5".replace(" >> nth=5", ":nth-of-type(6)")); entendu(page, [*col, "C'est la règle : jamais deux fois la même image, ni sur une ligne, ni dans une colonne."], f"règle ({vue}) : toucher une image montre sa colonne")
            attendre(page, 1); entendu(page, QUESTIONS[11][2], f"règle ({vue}) : puis la grille à remplir"); ctx.close()
        # coupée par « Revenir à la carte ? » : elle reprend ; quittée, elle se tait
        ctx, page, cdp = contexte(browser, donnees(3, neuf=True), [{"kind": "peser", "paire": ["brique", "plume"], "cherche": "lourd"}], scenes=True, duree=1500); ouvrir(page); scene(page, "balance"); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.wait_for_timeout(700); n = len(dits(page)); page.evaluate("() => { window.__dureeVoix = 100; }"); page.click("text=Non, je reste")
        entendu(page, ["Voici la balance de Rico. Pose quelque chose de chaque côté, et regarde bien."], "scène coupée : « Non, je reste » redit la consigne"); check(len(dits(page)) > n, "scène coupée : elle l'a bien redite")
        toucher(page, cdp, P("plume")); page.wait_for_timeout(1500); page.evaluate("() => { window.__dureeVoix = 1200; }"); toucher(page, cdp, P("brique")); ecoute(page, ["La brique est plus lourde que la plume."]); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.click('.sheet button:has-text("Oui")'); page.wait_for_selector(".mapwrap", timeout=8000); n = len(dits(page)); page.wait_for_timeout(3000); d = dits(page)
        check(not any("Essaie encore" in t or "à toi de jouer" in t for t in d[d.index("La brique est plus lourde que la plume.") + 1:]), f"scène quittée : plus un mot d'elle sur la carte {d[-3:]}"); ctx.close()
        # la flèche passe l'essai ; les quatre aides finissent par faire à sa place
        ctx, page, cdp = contexte(browser, donnees(3, neuf=True), [{"kind": "peser", "paire": ["brique", "plume"], "cherche": "lourd"}], scenes=True); ouvrir(page); scene(page, "balance"); page.click(".stage .es-suite"); attendre(page, 1); check(True, "essayer la balance : la flèche verte la passe"); ctx.close()
        for nom, sc, niv, imp, fin in (("la balance", "balance", 3, {"kind": "peser"}, "Le plus lourd fait descendre la balance. Essaie encore, avec autre chose."), ("la règle", "regle-grille", 4, {"kind": "grille", "n": 3}, "Et maintenant, touche une flèche du haut. Dans une colonne non plus, jamais deux fois la même image.")):
            ctx, page, cdp = contexte(browser, donnees(niv, neuf=True), [imp], scenes=True); ouvrir(page); scene(page, sc); page.wait_for_timeout(300)
            for _ in range(4): page.click(".indice"); page.wait_for_timeout(500)
            entendu(page, [fin], f"{nom} : la quatrième aide le fait à sa place", 9000); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(3), [{"kind": "peser"}], scenes=True); ouvrir(page); attendre(page, 1); toucher(page, cdp, T("brique")); scene(page, "coffre"); page.wait_for_timeout(300)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(500)
        page.wait_for_function("() => document.querySelectorAll('.stage .ct-serrure.ct-tournee').length === 1", timeout=8000); check(True, "le coffre : la quatrième aide tourne une clé"); ctx.close()

    # ---------- Les aides, sur l'iPad mini ----------
    if partie("aides"):
        for vue, vp in (("mini", MINI), ("mini portrait", MINI_P)):
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, *_) in enumerate(QUESTIONS, 1):
                it = attendre(page, k); ecoute(page, question); page.wait_for_timeout(1300 if it["kind"] in ("peser", "cadeaux", "trois") else 100); mesurer(page, f"{nom} ({vue})"); textes = []
                for e in range(1, 5):
                    avant = len(dits(page)); page.click(".indice"); page.wait_for_timeout(500 if it["kind"] != "deviner" else 1500); textes.append(next((t for t in dits(page)[avant:] if t not in question), ""))
                    if e in (1, 3): mesurer(page, f"{nom} ({vue}), aide {e}", dire=False)
                check(len(set(textes)) == 4 and all(len(t) > 4 for t in textes), f"{nom} ({vue}) : quatre aides différentes{'' if len(set(textes)) == 4 else ' ' + str(textes)}")
                g = page.evaluate("() => Array.from(document.querySelectorAll('.stage .glow')).map((e) => e.dataset.t ?? e.dataset.item ?? e.dataset.bin ?? e.dataset.piece ?? e.dataset.place ?? e.className)")
                if it["kind"] in ("ranger", "vrai"): ok = g == ["0", it["ordre"][0]] or g == [it["ordre"][0], "0"]
                elif it["kind"] == "boites": ok = page.locator(".stage .titem").count() == 3
                elif it["kind"] == "grille": ok = len(g) == 2 and any(it["solution"][int(a)] == b for a, b in ((g[0], g[1]), (g[1], g[0])) if a.isdigit())
                elif it["kind"] == "tour": ok = len(g) == 2 and any(it["etages"][int(a)] == b for a, b in ((g[0], g[1]), (g[1], g[0])) if a.isdigit())
                elif it["kind"] == "equilibre": ok = page.locator('.stage .ct-cubes[data-cubes="1"]').count() == 1
                else: ok = g == [it["cible"]]
                check(ok, f"{nom} ({vue}) : la dernière montre la bonne réponse {g}")
                if nom in ("grille-quatre", "animaux", "tour", "ensemble", "deviner"): page.screenshot(path=str(OUT / f"aide-{nom}-{vue.replace(' ', '-')}.png"))
                page.wait_for_timeout(250)
                if it["kind"] == "equilibre":
                    for _ in range(it["cubes"] - 1): toucher(page, cdp, ".stage .ct-plus")
                else: reussir(page, cdp, it, au_doigt=vue == "mini")
                check(suivant(page, k, f"aide-{nom}"), f"{nom} ({vue}) : après les aides, l'enfant finit")
            ctx.close()

    # ---------- Au hasard, comme pour l'enfant ----------
    if partie("hasard"):
        N = 9
        for level in range(1, 7):
            for (vue, vp), graine in ((("mini", MINI), 20 + level), (("mini portrait", MINI_P), 40 + level)):
                ctx, page, cdp = contexte(browser, donnees(level), vp=vp, exercices=N + 1, graine=graine); ouvrir(page); sortes, rates = [], []
                for k in range(1, N + 1):
                    it = attendre(page, k); sortes.append(it["kind"]); page.wait_for_timeout(1200 if it["kind"] in ("peser", "cadeaux", "trois") else 200)
                    if not mesurer(page, f"niveau {level} ({vue}), {it['kind']} {it['cible']}", dire=False): page.screenshot(path=str(OUT / f"hasard-{level}-{vue.replace(' ', '-')}-{k}.png"))
                    reussir(page, cdp, it, au_doigt=k % 2 == 1)
                    if not suivant(page, k, f"hasard-{level}-{k}"): rates.append(f"{it['kind']} {it['cible']}"); break
                check(not rates, f"niveau {level} ({vue}) : {len(sortes)} exercices au hasard, réussis au doigt ({', '.join(sorted(set(sortes)))}){' ; bloqué : ' + str(rates) if rates else ''}"); ctx.close()

    # ---------- Tourner l'iPad, « Réduire les animations », « Premiers pas », la gommette ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "grille", "n": 4}, TOUR, {"kind": "equilibre", "jouet": "ourson", "cubes": 5}, ANIMAUX, {"kind": "ranger", "serie": "maisons", "n": 5, "sens": "monte"}, {"kind": "trois"}, {"kind": "boites", "familles": ["animal", "fruit"], "choses": ["chat", "pomme", "girafe", "banane"]}]); ouvrir(page)
        avant = {"grille": lambda it: glisser(page, cdp, *gestes(it)[0]), "tour": lambda it: glisser(page, cdp, *gestes(it)[0]), "equilibre": lambda it: [toucher(page, cdp, ".stage .ct-plus") for _ in range(2)], "ranger": lambda it: glisser(page, cdp, *gestes(it)[0]), "boites": lambda it: glisser(page, cdp, '.stage .titem[data-item="chat"]', '.stage .tbin[data-bin="animal"]')}
        compte = {"grille": (".stage .ct-posee", 1), "tour": (".stage .ct-loge", 1), "equilibre": ('.stage .ct-cubes[data-cubes="2"]', 1), "ranger": (".stage .ct-place.ct-pleine", 1), "boites": (".stage .titem", 3)}
        for k in range(1, 8):
            it = attendre(page, k); page.wait_for_timeout(300); avant.get(it["kind"], lambda it: None)(it); page.wait_for_timeout(1400)
            for vp, vue in ((PORTRAIT, "portrait"), (MINI, "mini"), (MINI_P, "mini portrait"), (PAYSAGE, "paysage")): page.set_viewport_size(vp); page.wait_for_timeout(350); mesurer(page, f"tourner l'iPad au milieu : {it['kind']} ({vue})", dire=vue == "portrait")
            if it["kind"] in compte: s, n = compte[it["kind"]]; check(page.locator(s).count() == n, f"tourner l'iPad au milieu : {it['kind']}, ce qui est posé reste posé")
            if it["kind"] == "equilibre": [(toucher(page, cdp, ".stage .ct-plus"), page.wait_for_timeout(100)) for _ in range(3)]
            elif it["kind"] == "boites": [(glisser(page, cdp, f'.stage .titem[data-item="{x}"]', f'.stage .tbin[data-bin="{f}"]'), page.wait_for_timeout(300)) for x, f in (("pomme", "fruit"), ("girafe", "animal"), ("banane", "fruit"))]
            elif it["kind"] in avant: [(glisser(page, cdp, *g), page.wait_for_timeout(560)) for g in gestes(it)[1:]]
            else: reussir(page, cdp, it)
            check(suivant(page, k, f"tourner-{k}"), f"tourner l'iPad au milieu : {it['kind']}, l'enfant finit")
        ctx.close()
        # « Réduire les animations » : la balance penche d'un coup, les pièces ne volent pas
        ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "peser", "paire": ["brique", "plume"], "cherche": "lourd"}, TOUR], reduit=True); ouvrir(page); it = attendre(page, 1); h = hauteurs(page); lourd = it["paire"].index("brique"); check(h[lourd] > h[1 - lourd] + 20, f"animations réduites : la balance est déjà penchée {h}")
        toucher(page, cdp, T("brique")); suivant(page, 1, "reduit"); attendre(page, 2); page.evaluate("() => { window.__vols = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('ct-vol')) window.__vols++; }).observe(document.body, { childList: true }); }")
        toucher(page, cdp, P("chat")); toucher(page, cdp, '.stage .ct-etage[data-place="1"]'); page.wait_for_timeout(80); check(present(page, '.stage [data-loge="chat"]') and page.evaluate("() => window.__vols") == 0, "animations réduites : le chat est chez lui tout de suite"); ctx.close()
        # « Premiers pas » : niveau 1 seulement, deux réponses pour commencer, et l'on attend la fin de la question
        ctx, page, cdp = contexte(browser, donnees(1, neuf=True, parcours="premiers", attendreConsigne=True), [{"kind": "ensemble", "de": "chien"}, {"kind": "ranger", "serie": "poupees", "n": 3, "sens": "monte"}], duree=1500); ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(200)
        check(page.locator(".stage .ct-carte").count() == 2, "Premiers pas : deux réponses pour commencer"); check(page.evaluate("() => document.querySelector('.stage').classList.contains('ecoute')"), "Premiers pas : les réponses dorment pendant la question"); toucher(page, cdp, T("os")); page.wait_for_timeout(200); check(page.evaluate("() => window.__archipelTest.n") == 1, "Premiers pas : touchées trop tôt, elles ne répondent pas")
        page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000); page.screenshot(path=str(OUT / "premiers.png")); page.evaluate("() => { window.__dureeVoix = 60; }"); toucher(page, cdp, T("os")); check(suivant(page, 1, "premiers"), "Premiers pas : puis l'os va avec le chien")
        attendre(page, 2); page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000); page.wait_for_timeout(200)
        for x in (1, 3, 5): glisser(page, cdp, T(x), f'.stage .ct-place[data-place="{(x - 1) // 2}"]'); page.wait_for_timeout(560)
        check(suivant(page, 2, "premiers-ranger"), "Premiers pas : les trois poupées, en glissant"); ctx.close()
        # au hasard, « Premiers pas » ne sort jamais du premier niveau
        ctx, page, cdp = contexte(browser, donnees(1, parcours="premiers"), vp=PORTRAIT, exercices=9, graine=3); ouvrir(page); niveaux = []
        for k in range(1, 9): it = attendre(page, k); niveaux.append(it["level"]); page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000); page.wait_for_timeout(150); reussir(page, cdp, it); suivant(page, k, "premiers-hasard")
        check(set(niveaux) == {1}, f"Premiers pas : huit réussites de suite, toujours le premier niveau {niveaux}"); ctx.close()
        # trois exercices : la gommette du dernier
        ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "peser"}, {"kind": "grille", "n": 3}, COUSINS], exercices=3); ouvrir(page)
        for k in range(1, 4): it = attendre(page, k); page.wait_for_timeout(300); reussir(page, cdp, it); suivant(page, k, "gommette")
        page.wait_for_selector(".gommette-rituel .sticker-big image", timeout=15000); page.wait_for_timeout(900); g = page.evaluate("() => Promise.all(Array.from(document.querySelectorAll('.gommette-rituel .sticker-big image')).map((im) => { const i = new Image(); i.src = im.getAttribute('href'); return i.decode().then(() => im.getAttribute('href').split('/').pop(), () => 'absente'); }))")
        check(len(g) == 3 and all("cousin" in x for x in g) and any("Celle-ci, c'est pour le détective que tu es." in t for t in dits(page)), f"la gommette montre un cousin, et dit pourquoi {g}"); page.screenshot(path=str(OUT / "gommette.png")); ctx.close()

    browser.close()

print("\n" + ("TOUT VA BIEN" if not errors else f"{len(errors)} ÉCHEC(S) :\n- " + "\n- ".join(errors)))
sys.exit(1 if errors else 0)
