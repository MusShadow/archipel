"""Test de bout en bout (livraison 6, lot 7) : « Les métiers d'Octave », sur l'île des Découvertes, au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- les quatorze sortes de questions : ce qu'on entend, une erreur et ce qu'elle dit de vrai, la bonne réponse ;
- le doigt : rendre un outil, emmener quelqu'un au travail, ranger une histoire ; lâcher un peu à côté, ou très loin ; toucher la
  pièce puis sa place, ou la place puis la pièce ; un deuxième doigt ; un geste coupé ; le clavier ;
- les secours : qui appeler, puis composer 18, 15, 17 et 112 ; le numéro caché quand l'enfant est à l'aise ;
- les scènes : le téléphone pour de faux, avant la première question sur les secours ; Octave et ses chapeaux, à la fin ; coupées par
  « Revenir à la carte ? », ou quittées ;
- les quatre aides de chaque sorte de question, sur l'iPad mini ;
- au hasard : des exercices de chaque niveau, avec les trente-trois métiers, réussis au doigt ;
- tourner l'iPad au milieu ; « Réduire les animations » ; « Premiers pas » ; la gommette ;
- tout tient dans l'écran, aucun nom coupé, cibles d'au moins 78 px, axe-core sans défaut grave.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/metiers.py [dist/index.html] [dossier_captures]   (SEUL=questions,doigt,… pour quelques parties)
"""
import json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-metiers")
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

COMPETENCES = ("QUI", "OUTILS", "LIEUX", "ETAPES", "SECOURS")
def donnees(level=1, n=20, theta=1.0, **plus):
    """n, theta : combien d'exercices déjà faits, et réussis (0 : aucun, la scène du téléphone se joue ; 20 : les trente-trois métiers)."""
    skills = {f"DECOUV.METIERS.{c}": {"theta": theta, "n": n, "firstSeen": now - 10**9, "lastSeen": now - 10**8, "forms": ["image"], "streak": 1, "nextReview": now + 10**9, "delayedSuccess": False} for c in COMPETENCES} if n else {}
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": skills, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [],
         "departDone": True, "stories": [], "stairs": {"metiers": {"level": level, "up": 0, "down": 0}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1", "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d; window.__spoken = window.__spoken || [];
  window.__archipelTest = { item: null, n: 0, graine: %d, scenes: %s, scene: null, exercices: %d, metiers: %s,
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
    """Le doigt prend un élément, va jusqu'à un autre (ou jusqu'à un point), s'y pose, et se lève."""
    a, b = milieu(page, de), vers if isinstance(vers, tuple) else milieu(page, vers)
    appui(cdp, "touchStart", [a])
    for i in range(1, 13): appui(cdp, "touchMove", [(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12)]); page.wait_for_timeout(8)
    page.wait_for_timeout(70); appui(cdp, "touchMove", [b]); page.wait_for_timeout(20)
    if lever: appui(cdp, "touchEnd", []); page.wait_for_timeout(60)
def ouvrir(page):
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="decouvertes"]'); pret(500)
    page.click('[data-isl="decouvertes"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="metiers"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def scene(page, nom):
    page.wait_for_function("(n) => window.__archipelTest.scene === n", arg=nom, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap') || window.__archipelTest.scene === 'essayage'", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
def ecoute(page, motif, depuis=0, ms=6000):
    """Attend qu'une phrase dite réponde au motif ; rend cette phrase (ou rien), et tout ce qui a été dit."""
    fin = time.time() + ms / 1000
    while True:
        d = dits(page)[depuis:]; t = next((x for x in d if re.search(motif, x)), None)
        if t or time.time() > fin: return t, d
        page.wait_for_timeout(40)
def entendu(page, motif, msg, depuis=0, ms=6000):
    t, d = ecoute(page, motif, depuis, ms); return check(bool(t), f"{msg}{'' if t else ' ; attendu : ' + motif + ' ; entendu : ' + str(d[-6:])}")
def auditer(page, nom):
    page.add_script_tag(content=AXE); graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled;
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  const tous = Array.from(document.querySelectorAll('.stage button, .stage .me-modele, .stage .me-octave, .stage .me-telephone')).filter(vu);
  for (const el of tous) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [x, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(x) + ' : ' + nom(el));
    if (el.tagName === 'BUTTON' && (r.width < 77.5 || r.height < 77.5)) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    for (const autre of tous) { if (autre === el || autre.contains(el) || el.contains(autre)) continue; const a = autre.getBoundingClientRect(); if (r.left < a.right - 2 && r.right > a.left + 2 && r.top < a.bottom - 2 && r.bottom > a.top + 2) out.push(nom(el) + ' couvre ' + nom(autre)); }
    const l = el.querySelector('.lab');
    if (l) { const b = l.getBoundingClientRect(); if (l.scrollWidth > l.clientWidth + 1 || b.right > r.right + 1 || b.left < r.left - 1 || b.bottom > r.bottom + 1) out.push('nom coupé : ' + l.textContent); }
  }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote && hote.width) for (const el of tous) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .3) out.push('sous l’hôte : ' + nom(el)); }
  for (const im of document.querySelectorAll('.stage img')) if (!im.complete || !im.naturalWidth) out.push('image absente : ' + im.getAttribute('src'));
  for (const im of document.querySelectorAll('.stage .card img, .stage .me-case img')) { const b = im.closest('.card, .me-case'), r = b.getBoundingClientRect(), i = im.getBoundingClientRect(); if (vu(b) && i.width && (i.left < r.left - 1 || i.top < r.top - 1 || i.right > r.right + 1 || i.bottom > r.bottom + 1)) out.push('image qui déborde : ' + nom(b)); }
  return [...new Set(out)];
}"""
def mesurer(page, nom, dire=True):
    pb = page.evaluate(MESURES_JS)
    if dire or pb: check(not pb, f"{nom} : tout tient dans l'écran, rien ne se couvre, aucun nom coupé, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")
    return not pb
present = lambda page, sel: page.locator(sel).count() > 0

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL

# ---------- Ce que fait l'enfant pour réussir ----------
T = lambda x: f'.stage .me-cartes [data-t="{x}"]'
P = lambda x: f'.stage .ct-piece[data-piece="{x}"]'
L = lambda x: f'.stage .me-place[data-place="{x}"]'
V = lambda x: f'.stage .me-vignette[data-t="{x}"]'
C = lambda k: f'.stage .me-case[data-place="{k}"]'
N = lambda n: f'.stage .me-touche[data-n="{n}"]'
NUMERO = {"pompiers": "18", "samu": "15", "police": "17", "europe": "112"}
def composer(page, cdp, numero):
    page.wait_for_selector(".stage .me-telephone"); page.wait_for_timeout(150)
    for n in numero: toucher(page, cdp, N(n)); page.wait_for_timeout(60)
def reussir(page, cdp, it, au_doigt=True):
    """Réussit l'exercice : au doigt en glissant, ou en touchant la pièce puis sa place."""
    k = it["kind"]
    if k in ("rendre", "ramener"):
        for x in it["paires"]:
            if not present(page, P(x["piece"]) + ":not(.ct-partie)"): continue
            if au_doigt: glisser(page, cdp, P(x["piece"]), L(x["place"]))
            else: toucher(page, cdp, P(x["piece"])); toucher(page, cdp, L(x["place"]))
            page.wait_for_timeout(560)
    elif k == "ordre":
        for i, a in enumerate(it["images"]):
            if not present(page, V(a) + ":not(.ct-partie)"): continue
            glisser(page, cdp, V(a), C(i)) if au_doigt else toucher(page, cdp, V(a))
            page.wait_for_timeout(560)
    elif k == "manque": glisser(page, cdp, V(it["cible"]), C(it["trou"])) if au_doigt else toucher(page, cdp, V(it["cible"]))
    elif k == "secours":
        if it["cible"] != "europe" and present(page, T(it["cible"])): toucher(page, cdp, T(it["cible"])); page.wait_for_timeout(700)
        composer(page, cdp, NUMERO[it["cible"]])
    else: toucher(page, cdp, T(it["cible"]))
autre = lambda it: T(next(x for x in it["choix"] if x != it["cible"]))

# Les sortes de questions : ce qu'on impose, ce qu'on entend, ce qu'on touche de faux, ce que dit l'erreur, ce que dit la réussite.
RENDRE = {"kind": "rendre", "trois": [{"metier": "boulanger", "outil": "pelle_pain"}, {"metier": "facteur", "outil": "sacoche"}, {"metier": "coiffeur", "outil": "peigne"}]}
RAMENER = {"kind": "ramener", "metiers": ["pompier", "maitre", "pecheur"]}
PAIN = {"kind": "ordre", "suite": "pain", "n": 4}
IL, LUI = "(il|elle)", "(lui|elle)"
place_de = lambda it, metier: L(next(x["place"] for x in it["paires"] if x["place"].startswith(metier)))
gens_de = lambda it, metier: P(next(x["piece"] for x in it["paires"] if x["piece"].startswith(metier)))
QUESTIONS = [
    ("qui", {"kind": "qui", "metier": "pompier"}, r"^Qui éteint les incendies et aide les gens en danger \?$", autre, r"^(Le|La|L').*\. Cherche encore\.$", r"^Oui ! (Le pompier|La pompière) éteint les incendies"),
    ("besoin", {"kind": "besoin", "metier": "dentiste"}, r"^Tu as mal à une dent\. Qui va la soigner \?$", autre, r"^(Le|La|L').*\. Cherche encore\.$", r"^Oui ! (Le|La) dentiste soigne les dents\."),
    ("outil", {"kind": "outil", "outil": "truelle"}, r"^Voici la truelle\. Qui s'en sert pour travailler \?$", autre, r"^(Le|La|L').*\. Cherche encore\.$", r"^Oui ! La truelle sert à étaler le ciment\."),
    ("prendre", {"kind": "prendre", "metier": "coiffeur", "outil": "seche_cheveux"}, r"^Voici (le coiffeur|la coiffeuse)\. Que lui faut-il pour sécher les cheveux mouillés \?$", autre, r" ser(t|vent) à .*\. Cherche encore\.$", r"^Oui ! Le sèche-cheveux sert à sécher les cheveux mouillés\."),
    ("rendre", RENDRE, r"^Octave a tout mélangé ! Rends à chacun ce qui est à lui\.$", lambda it: (P("peigne"), place_de(it, "facteur")), r"^Le peigne sert à démêler les cheveux\. Cherche encore\.$", r"^Oui ! Chacun a retrouvé ses affaires\."),
    ("lieu", {"kind": "lieu", "metier": "pilote"}, rf"^Voici (le|la) pilote d'avion\. Où travaille-t-{IL} \?$", autre, r"\. Cherche encore\.$", r"^Oui ! À l'aéroport, les avions décollent et atterrissent\."),
    ("vehicule-qui", {"kind": "vehicule", "vehicule": "tracteur", "sens": "qui"}, r"^Regarde ce tracteur\. Qui le conduit dans les champs \?$", autre, r"^(Le|La|L').*\. Cherche encore\.$", r"^Oui ! Le tracteur a de très grosses roues"),
    ("vehicule-quoi", {"kind": "vehicule", "vehicule": "train", "sens": "quoi"}, rf"^Voici (le conducteur|la conductrice) de train\. Que conduit-{IL} pour travailler \?$", autre, r"\. Cherche encore\.$", r"^Oui ! Le train suit les rails"),
    ("ramener", RAMENER, r"^C'est l'heure d'aller travailler ! Emmène chacun au bon endroit\.$", lambda it: (gens_de(it, "pecheur"), L("ecole")), r"^À l'école, on apprend plein de choses\. Cherche encore\.$", r"^Oui ! Tout le monde est au travail\."),
    ("intrus", {"kind": "intrus", "metier": "coiffeur", "objets": ["peigne", "brosse", "truelle", "seche_cheveux"], "intrus": "truelle"}, rf"^Voici (le coiffeur|la coiffeuse)\. Un objet n'est pas à {LUI}\. Lequel \?$", lambda it: T("peigne"), rf"^Le peigne sert à démêler les cheveux\. C'est bien à {LUI}\. Cherche encore\.$", rf"^Oui ! La truelle sert à étaler le ciment\. Ce n'est pas à {LUI}\."),
    ("chapeau", {"kind": "chapeau", "chapeau": "toque"}, r"^Octave prépare le repas du restaurant\. Que met-il sur sa tête \?$", autre, r"\. Cherche encore\.$", r"^Oui ! La toque empêche les cheveux de tomber dans la soupe\."),
    ("ordre", PAIN, r"^Comment fait-on du pain \? Remets les images dans l'ordre\.$", lambda it: V("pain_four"), r"^On cuit la pâte dans le four\. Mais avant, il se passe autre chose\.$", r"^Oui ! Et voilà du bon pain !"),
    ("manque", {"kind": "manque", "suite": "maison", "trou": 2}, r"^Comment construit-on une maison \? Il manque une image\. Laquelle \?$", lambda it: V(next(x for x in it["choix"] if x != it["cible"])), r"\. Ça, c'est une autre histoire\.$", r"^Oui ! On monte les murs, brique après brique\. La maison est finie !"),
    ("secours", {"kind": "secours", "situation": "feu_maison"}, r"^La maison du voisin est en feu ! Qui faut-il appeler \?$", lambda it: T("police"), r"^La police protège les gens, et elle arrête les voleurs\. Cherche encore\.$", r"^Oui ! Le numéro des pompiers, c'est le 18\."),
    ("europe", {"kind": "secours", "situation": "camping"}, r"^Tu es en vacances en Espagne\. Une tente a pris feu ! Quel numéro marche dans toute l'Europe \?$", lambda it: N("5"), r"^Ça, c'est le 5\. (Cherche le 1|Cherche encore)\.$", r"^Oui ! Le numéro qui marche dans toute l'Europe, c'est le 112\."),
    ("reflexe", {"kind": "reflexe", "reflexe": "fumee"}, r"^Il y a beaucoup de fumée\. Comment avances-tu \?$", autre, r"^La fumée monte : en haut, on respire mal\. Cherche encore\.$", r"^Oui ! Près du sol, il y a moins de fumée : on respire mieux\."),
]
def se_tromper(page, cdp, it, faux):
    f = faux(it)
    glisser(page, cdp, *f) if isinstance(f, tuple) else toucher(page, cdp, f)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Les quatorze sortes de questions ----------
    if partie("questions"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, faux, erreur, fete) in enumerate(QUESTIONS, 1):
                avant = len(dits(page)); it = attendre(page, k); entendu(page, question, f"{nom} ({vue}) : la question")
                noms = page.evaluate("() => Array.from(document.querySelectorAll('.stage [data-t] .lab')).map((e) => e.textContent)")
                if noms: page.wait_for_timeout(120 * len(noms) + 200); d = dits(page); check(all(any(x.rstrip('.') == n for x in d) for n in noms), f"{nom} ({vue}) : puis le nom de chaque réponse {noms}")
                mesurer(page, f"{nom} ({vue})"); auditer(page, f"{nom} ({vue})"); page.screenshot(path=str(OUT / f"{nom}-{vue}.png"))
                avant = len(dits(page)); se_tromper(page, cdp, it, faux); entendu(page, erreur, f"{nom} ({vue}) : une erreur dit ce qui est vrai", avant, 8000)
                page.wait_for_timeout(700); avant = len(dits(page))
                if nom == "secours":
                    toucher(page, cdp, T("pompiers")); entendu(page, r"^(Compose le 18\. Le 18 s'écrit avec un 1, puis un 8\.|Quel est le numéro des pompiers \?)", f"secours ({vue}) : puis le numéro à composer", avant)
                    page.wait_for_selector(".stage .me-telephone"); page.wait_for_timeout(250); mesurer(page, f"le téléphone ({vue})"); auditer(page, f"le téléphone ({vue})"); page.screenshot(path=str(OUT / f"telephone-{vue}.png"))
                reussir(page, cdp, it, au_doigt=vue == "paysage")
                ok = suivant(page, k, f"{nom}-{vue}"); t, d = ecoute(page, fete, avant)
                check(ok and bool(t), f"{nom} ({vue}) : la bonne réponse, et ce qu'elle dit{'' if t else ' ; entendu : ' + str(d[:6])}")
            ctx.close()

    # ---------- Le doigt ----------
    if partie("doigt"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(5), [RENDRE, RAMENER, PAIN, {"kind": "manque", "suite": "maison", "trou": 1}], vp); ouvrir(page)
            it = attendre(page, 1); ecoute(page, QUESTIONS[4][2]); reste = lambda: page.locator(".stage .me-piece:not(.ct-partie)").count(); page.wait_for_timeout(300); dit = len(dits(page))
            boul, fact, coif = (place_de(it, m) for m in ("boulanger", "facteur", "coiffeur"))
            # en glissant : la pièce suit le doigt, la place s'éclaire, l'outil arrive dans la main
            glisser(page, cdp, P("pelle_pain"), boul, lever=False); f, c = cadre(page, ".tghost"), milieu(page, boul)
            check(abs(f[0] + f[2] / 2 - c[0]) < 3 and abs(f[1] + f[3] / 2 - c[1]) < 3, f"doigt ({vue}) : l'outil suit le doigt, sans saut {f} {c}"); check(present(page, ".stage .me-place.ct-dessous"), f"doigt ({vue}) : celui qui est sous le doigt s'éclaire")
            page.screenshot(path=str(OUT / f"glisser-{vue}.png"))
            # très loin, ou un geste que l'iPad coupe : il revient, et rien n'est noté
            appui(cdp, "touchCancel", []); page.wait_for_timeout(150); h = cadre(page, ".stage .me-chacun"); glisser(page, cdp, P("pelle_pain"), (h[0] + 6, h[1] - 30)); page.wait_for_timeout(450)
            check(reste() == 3 and dits(page)[dit:] == ["La grande pelle en bois."] * 2 and not present(page, ".tghost, .ct-prise"), f"doigt ({vue}) : pris, il dit son nom ; lâché très loin, ou le geste coupé, il revient, et rien d'autre ne se dit {dits(page)[dit:]}")
            # un peu à côté : il y va quand même
            x, y, w, hh = cadre(page, boul); glisser(page, cdp, P("pelle_pain"), (x + w / 2, y + hh + 10)); page.wait_for_timeout(560); check(reste() == 2 and present(page, f"{boul}.ct-pleine .me-recu img"), f"doigt ({vue}) : lâché un peu à côté, le boulanger le reçoit")
            # un deuxième doigt, posé pendant le geste, ne compte pas
            a, b, z = milieu(page, P("peigne")), milieu(page, coif), milieu(page, P("sacoche"))
            appui(cdp, "touchStart", [a]); appui(cdp, "touchMove", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]); appui(cdp, "touchStart", [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), z]); appui(cdp, "touchMove", [b, z]); page.wait_for_timeout(80)
            check(page.locator(".tghost").count() == 1, f"doigt ({vue}) : un deuxième doigt ne prend rien"); appui(cdp, "touchEnd", []); page.wait_for_timeout(560); check(reste() == 1, f"doigt ({vue}) : le premier doigt a rendu son peigne")
            # la pièce, puis sa place ; toucher la pièce dit son nom
            n = len(dits(page)); toucher(page, cdp, P("sacoche")); page.wait_for_timeout(200); check(page.locator(f'{P("sacoche")}.ct-choisie').count() == 1 and "La grosse sacoche." in dits(page)[n:], f"doigt ({vue}) : touché, l'outil est choisi, et dit son nom {dits(page)[n:]}")
            toucher(page, cdp, fact); check(suivant(page, 1, f"rendre-{vue}"), f"doigt ({vue}) : l'outil, puis à qui il est")
            # emmener : la place d'abord, puis qui y va ; au clavier ; en glissant
            it = attendre(page, 2); ecoute(page, QUESTIONS[8][2]); page.wait_for_timeout(200); pomp, mait, pech = (gens_de(it, m) for m in ("pompier", "maitre", "pecheur"))
            toucher(page, cdp, L("caserne")); check(present(page, f'{L("caserne")}.ct-visee'), f"doigt ({vue}) : touchée d'abord, la caserne attend quelqu'un"); toucher(page, cdp, pomp); page.wait_for_timeout(600); check(present(page, f'{L("caserne")}.ct-pleine'), f"doigt ({vue}) : la place, puis qui y va")
            page.focus(mait); page.keyboard.press("Enter"); page.focus(L("ecole")); page.keyboard.press("Enter"); page.wait_for_timeout(600); check(present(page, f'{L("ecole")}.ct-pleine'), f"doigt ({vue}) : au clavier aussi")
            glisser(page, cdp, pech, L("port")); check(suivant(page, 2, f"ramener-{vue}"), f"doigt ({vue}) : le dernier, en glissant")
            # l'histoire : lâchée ailleurs qu'à la bonne place, elle le dit ; à sa vraie place, avant les autres, c'est juste
            attendre(page, 3); ecoute(page, QUESTIONS[11][2]); page.wait_for_timeout(200); n = len(dits(page)); glisser(page, cdp, V("moulin"), C(3)); entendu(page, r"^Au moulin, on écrase le blé : ça fait de la farine\. Cherche encore\.$", f"doigt ({vue}) : une image à une place qui n'est pas la sienne", n)
            page.wait_for_timeout(600); glisser(page, cdp, V("pain_four"), C(3)); page.wait_for_timeout(560); check(present(page, f"{C(3)}.ct-pleine img"), f"doigt ({vue}) : la dernière image, tout de suite à la dernière place")
            page.wait_for_timeout(300); n = len(dits(page)); toucher(page, cdp, C(3)); page.wait_for_timeout(250); check("On cuit la pâte dans le four." in dits(page)[n:], f"doigt ({vue}) : une image posée se raconte quand on la touche {dits(page)[n:]}")
            page.wait_for_timeout(500)
            for x in ("champ_ble", "moulin", "pate"): toucher(page, cdp, V(x))
            check(suivant(page, 3, f"ordre-{vue}"), f"doigt ({vue}) : les autres, touchées d'affilée, dans l'ordre")
            # l'image qui manque : toucher les images déjà posées les raconte
            attendre(page, 4); ecoute(page, r"Il manque une image"); page.wait_for_timeout(400); n = len(dits(page)); toucher(page, cdp, C(0)); page.wait_for_timeout(250); check("On dessine le plan." in dits(page)[n:], f"doigt ({vue}) : l'histoire se raconte, image par image {dits(page)[n:]}")
            page.wait_for_timeout(500); glisser(page, cdp, V("fondations"), C(1)); check(suivant(page, 4, f"manque-{vue}"), f"doigt ({vue}) : l'image qui manque, en glissant"); ctx.close()

    # ---------- Les secours ----------
    if partie("secours"):
        for vue, vp in VUES:
            # au début : le numéro est montré, en pâle ; et l'on rappelle que c'est seulement pour de vrai
            ctx, page, cdp = contexte(browser, donnees(6, n=1), [{"kind": "secours", "situation": s} for s in ("feu_foret", "produit_bu", "sac_vole", "vacances")], vp); ouvrir(page)
            for k, (service, numero, dit, suite) in enumerate((("pompiers", "18", r"^Oui ! Le numéro des pompiers, c'est le 18\. En vrai, on appelle seulement si c'est grave\.", r"^Compose le 18\. Le 18 s'écrit avec un 1, puis un 8\.$"), ("samu", "15", r"^Oui ! Le numéro du SAMU, c'est le 15\.", r"^Compose le 15\."), ("police", "17", r"^Oui ! Le numéro de la police, c'est le 17\.", r"^Compose le 17\."), ("europe", "112", r"^Oui ! Le numéro qui marche dans toute l'Europe, c'est le 112\.", None)), 1):
                it = attendre(page, k); n = len(dits(page)); check(it["cible"] == service, f"secours ({vue}) : {service}")
                if service == "samu": check("pompiers" not in it["services"] and page.locator(".stage .me-carte").count() == 2, f"secours ({vue}) : pour un malade, « les pompiers » n'est pas proposé comme une erreur")
                if service != "europe": page.wait_for_timeout(300); toucher(page, cdp, T(service)); entendu(page, suite, f"secours ({vue}) : {service}, puis son numéro", n); page.wait_for_selector(".stage .me-telephone")
                page.wait_for_timeout(250); ecrit = page.evaluate("() => Array.from(document.querySelectorAll('.stage .me-chiffre')).map((c) => c.textContent).join('')"); check(ecrit == numero, f"secours ({vue}) : le {numero} est montré, à suivre")
                if service == "samu":   # une touche à côté : elle dit son chiffre, et rien n'est effacé
                    toucher(page, cdp, N("1")); page.wait_for_timeout(150); n = len(dits(page)); toucher(page, cdp, N("9")); entendu(page, r"^Ça, c'est le 9\. Cherche le 5\.$", f"secours ({vue}) : une autre touche dit son chiffre", n); page.wait_for_timeout(600)
                    check(page.locator(".stage .me-chiffre.me-ecrit").count() == 1, f"secours ({vue}) : le 1 reste écrit"); toucher(page, cdp, N("5"))
                else: composer(page, cdp, numero)
                ok = suivant(page, k, f"secours-{service}-{vue}"); t, d = ecoute(page, dit); check(ok and bool(t), f"secours ({vue}) : le {numero}{'' if t else ' ; entendu : ' + str(d[-5:])}")
            ctx.close()
            # à l'aise : le numéro n'est plus montré ; la troisième aide montre la touche, la quatrième appuie
            ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "secours", "situation": "vitre_cassee"}], vp); ouvrir(page); attendre(page, 1); page.wait_for_timeout(300); n = len(dits(page)); toucher(page, cdp, T("police"))
            entendu(page, r"^Quel est le numéro de la police \? Compose-le sur le téléphone d'Octave\.$", f"secours ({vue}) : à l'aise, on lui demande le numéro", n); page.wait_for_selector(".stage .me-telephone"); page.wait_for_timeout(250)
            check(page.evaluate("() => Array.from(document.querySelectorAll('.stage .me-chiffre')).map((c) => c.textContent).join('')") == "", f"secours ({vue}) : le numéro n'est plus écrit"); attendu = [r"^Le numéro de la police, c'est le 17\.$", r"^Le 17 s'écrit avec un 1, puis un 7\.$", r"^Cherche le 1\.$", r"^Ça, c'est le 1\.$"]
            for e, m in enumerate(attendu, 1): n = len(dits(page)); page.click(".indice"); entendu(page, m, f"secours ({vue}) : l'aide {e} du téléphone", n); page.wait_for_timeout(350)
            check(page.locator(".stage .me-chiffre.me-ecrit").count() == 1, f"secours ({vue}) : la quatrième aide a composé le 1"); page.wait_for_timeout(300); toucher(page, cdp, N("7")); check(suivant(page, 1, f"aise-{vue}"), f"secours ({vue}) : l'enfant finit le numéro"); ctx.close()

    # ---------- Les scènes ----------
    if partie("scenes"):
        for vue, vp in VUES:
            # le téléphone pour de faux, avant la toute première question sur les secours
            ctx, page, cdp = contexte(browser, donnees(6, n=0), [{"kind": "secours", "situation": "feu_maison"}], vp, scenes=True); ouvrir(page); scene(page, "telephone"); entendu(page, r"^Voici le téléphone d'Octave\. C'est un jouet, pour apprendre\. Touche-le\.$", f"le téléphone pour de faux ({vue}) : la consigne")
            mesurer(page, f"le téléphone pour de faux ({vue})"); auditer(page, f"le téléphone pour de faux ({vue})"); page.screenshot(path=str(OUT / f"jouet-{vue}.png")); toucher(page, cdp, ".stage .me-jouet")
            entendu(page, r"^Avec un vrai téléphone, on appelle les secours seulement si c'est grave\.$", f"le téléphone pour de faux ({vue}) : touché, il dit quand s'en servir"); entendu(page, r"^Et si un adulte est là, on le prévient d'abord\.$", f"le téléphone pour de faux ({vue}) : et de prévenir un adulte")
            it = attendre(page, 1); check(it["kind"] == "secours", f"le téléphone pour de faux ({vue}) : puis la question arrive"); page.wait_for_timeout(300); reussir(page, cdp, it); suivant(page, 1, "telephone")
            # à la fin de la partie : Octave essaie des chapeaux
            scene(page, "essayage"); entendu(page, r"^Le travail est fini ! Octave veut se déguiser\. Choisis un chapeau pour lui\.$", f"les chapeaux ({vue}) : la consigne"); mesurer(page, f"les chapeaux ({vue})"); auditer(page, f"les chapeaux ({vue})"); page.screenshot(path=str(OUT / f"chapeaux-{vue}.png"))
            l = page.evaluate("() => Array.from(document.querySelectorAll('.stage .me-chapeaux [data-t]')).map((e) => e.dataset.t)"); check(len(set(l)) == 3, f"les chapeaux ({vue}) : trois chapeaux différents {l}")
            n = len(dits(page)); toucher(page, cdp, T(l[0])); page.wait_for_timeout(700); check(page.evaluate("() => document.querySelector('.stage .me-octave img').getAttribute('src')").split("/")[-1].startswith(f"octave-{l[0]}"), f"les chapeaux ({vue}) : le chapeau est sur sa tête"); entendu(page, r"^Et un autre \?$", f"les chapeaux ({vue}) : un autre s'il veut", n)
            page.screenshot(path=str(OUT / f"chapeau-mis-{vue}.png")); page.set_viewport_size(PORTRAIT if vue == "paysage" else PAYSAGE); page.wait_for_timeout(500); mesurer(page, f"les chapeaux ({vue}, puis tourné)"); toucher(page, cdp, T(l[1])); page.wait_for_timeout(700); check(page.evaluate("() => document.querySelector('.stage .me-octave img').getAttribute('src')").split("/")[-1].startswith(f"octave-{l[1]}"), f"les chapeaux ({vue}, puis tourné) : le deuxième remplace le premier")
            page.wait_for_timeout(500); toucher(page, cdp, T(l[2])); entendu(page, r"^Merci ! Octave est prêt pour demain\.$", f"les chapeaux ({vue}) : après le troisième, c'est fini"); page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); ctx.close()
        # coupée par « Revenir à la carte ? » : elle reprend ; quittée, elle se tait
        ctx, page, cdp = contexte(browser, donnees(6, n=0), [{"kind": "secours", "situation": "feu_maison"}], scenes=True, duree=1200); ouvrir(page); scene(page, "telephone"); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.wait_for_timeout(700); n = len(dits(page)); page.click("text=Non, je reste")
        entendu(page, r"^Voici le téléphone d'Octave\.", "scène coupée : « Non, je reste » redit la consigne", n); page.wait_for_timeout(1300); n = len(dits(page)); toucher(page, cdp, ".stage .me-jouet"); entendu(page, r"^Avec un vrai téléphone", "scène coupée : puis le téléphone répond", n)
        # coupée au milieu de ce qu'elle dit : la fin n'est pas perdue
        page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.wait_for_timeout(700); n = len(dits(page)); page.click("text=Non, je reste"); entendu(page, r"^Et si un adulte est là", "scène coupée en pleine phrase : la suite se dit quand même", n, 9000); attendre(page, 1)
        ctx.close()
        ctx, page, cdp = contexte(browser, donnees(6, n=0), [{"kind": "secours", "situation": "feu_maison"}], scenes=True, duree=1200); ouvrir(page); scene(page, "telephone"); page.wait_for_timeout(1300); toucher(page, cdp, ".stage .me-jouet"); ecoute(page, r"^Avec un vrai téléphone")
        page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.click('.sheet button:has-text("Oui")'); page.wait_for_selector(".mapwrap", timeout=8000); page.wait_for_timeout(2600); check(not any(t.startswith("Et si un adulte") for t in dits(page)), f"scène quittée : plus un mot d'elle sur la carte {dits(page)[-3:]}"); ctx.close()
        # les quatre aides finissent par faire à sa place ; la flèche verte passe les chapeaux
        ctx, page, cdp = contexte(browser, donnees(6, n=0), [{"kind": "secours", "situation": "feu_maison"}], scenes=True); ouvrir(page); scene(page, "telephone"); page.wait_for_timeout(300)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(500)
        it = attendre(page, 1); check(True, "le téléphone pour de faux : la quatrième aide le touche"); page.wait_for_timeout(300); reussir(page, cdp, it); scene(page, "essayage"); page.wait_for_timeout(300)
        for _ in range(4): page.click(".indice"); page.wait_for_timeout(600)
        page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); check(True, "les chapeaux : la quatrième aide en met un, et finit"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "qui"}], scenes=True); ouvrir(page); it = attendre(page, 1); page.wait_for_timeout(300); reussir(page, cdp, it); scene(page, "essayage"); page.click(".stage .es-suite"); page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); check(True, "les chapeaux : la flèche verte les passe"); ctx.close()

    # ---------- Les aides, sur l'iPad mini ----------
    if partie("aides"):
        for vue, vp in (("mini", MINI), ("mini portrait", MINI_P)):
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, *_) in enumerate(QUESTIONS, 1):
                it = attendre(page, k); ecoute(page, question); page.wait_for_timeout(500); mesurer(page, f"{nom} ({vue})"); textes = []
                for e in range(1, 5):
                    avant = len(dits(page)); page.click(".indice"); page.wait_for_timeout(650); textes.append(next(iter(dits(page)[avant:]), ""))
                    if e in (1, 3): mesurer(page, f"{nom} ({vue}), aide {e}", dire=False)
                mini = 3 if it["kind"] in ("rendre", "ramener") else 4   # (la quatrième redit la troisième, et pose l'objet)
                check(len(set(textes)) >= mini and all(len(t) > 4 for t in textes), f"{nom} ({vue}) : des aides différentes{'' if len(set(textes)) >= mini else ' ' + str(textes)}")
                g = page.evaluate("() => Array.from(document.querySelectorAll('.stage .glow')).map((e) => e.dataset.t ?? e.dataset.n ?? e.dataset.piece ?? e.dataset.place ?? e.className)")
                if it["kind"] in ("rendre", "ramener"): ok = page.locator(".stage .me-piece:not(.ct-partie)").count() == 2
                elif it["kind"] == "ordre": ok = page.locator(".stage .me-case.ct-pleine").count() == 1
                elif it["cible"] == "europe": ok = page.locator(".stage .me-chiffre.me-ecrit").count() == 1
                else: ok = g == [it["cible"]]
                check(ok, f"{nom} ({vue}) : la dernière montre la bonne réponse, ou la pose {g}")
                if nom in ("intrus", "ordre", "secours", "lieu"): page.screenshot(path=str(OUT / f"aide-{nom}-{vue.replace(' ', '-')}.png"))
                page.wait_for_timeout(250)
                if it["cible"] == "europe": composer(page, cdp, "12")
                else: reussir(page, cdp, it, au_doigt=vue == "mini")
                check(suivant(page, k, f"aide-{nom}"), f"{nom} ({vue}) : après les aides, l'enfant finit")
            ctx.close()

    # ---------- Au hasard, comme pour l'enfant ----------
    if partie("hasard"):
        N_EX = 9
        for level in range(1, 7):
            for (vue, vp), graine, n in ((("mini", MINI), 20 + level, 20), (("mini portrait", MINI_P), 40 + level, 20), (("portrait", PORTRAIT), 60 + level, 2)):
                ctx, page, cdp = contexte(browser, donnees(level, n=n, theta=1 if n > 2 else 0), vp=vp, exercices=N_EX + 1, graine=graine); ouvrir(page); sortes, rates = [], []
                for k in range(1, N_EX + 1):
                    it = attendre(page, k); sortes.append(it["kind"]); page.wait_for_timeout(200)
                    if not mesurer(page, f"niveau {level} ({vue}), {it['kind']} {it['cible']}", dire=False): page.screenshot(path=str(OUT / f"hasard-{level}-{vue.replace(' ', '-')}-{k}.png"))
                    reussir(page, cdp, it, au_doigt=k % 2 == 1)
                    if not suivant(page, k, f"hasard-{level}-{k}"): rates.append(f"{it['kind']} {it['cible']}"); break
                check(not rates, f"niveau {level} ({vue}) : {len(sortes)} exercices au hasard, réussis au doigt ({', '.join(sorted(set(sortes)))}){' ; bloqué : ' + str(rates) if rates else ''}"); ctx.close()

    # ---------- Tourner l'iPad, « Réduire les animations », « Premiers pas », la gommette ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, donnees(5), [RENDRE, RAMENER, PAIN, {"kind": "manque", "suite": "pain", "trou": 0}, {"kind": "secours", "situation": "feu_maison"}, {"kind": "intrus"}, {"kind": "chapeau"}]); ouvrir(page)
        avant = {"rendre": lambda it: glisser(page, cdp, P(it["paires"][0]["piece"]), L(it["paires"][0]["place"])), "ramener": lambda it: glisser(page, cdp, P(it["paires"][0]["piece"]), L(it["paires"][0]["place"])), "ordre": lambda it: glisser(page, cdp, V(it["images"][0]), C(0)),
                 "secours": lambda it: (toucher(page, cdp, T("pompiers")), page.wait_for_selector(".stage .me-telephone"), page.wait_for_timeout(200), toucher(page, cdp, N("1")))}
        compte = {"rendre": (".stage .me-place.ct-pleine", 1), "ramener": (".stage .me-place.ct-pleine", 1), "ordre": (".stage .me-case.ct-pleine", 1), "secours": (".stage .me-chiffre.me-ecrit", 1)}
        for k in range(1, 8):
            it = attendre(page, k); page.wait_for_timeout(300); avant.get(it["kind"], lambda it: None)(it); page.wait_for_timeout(700)
            for vp, vue in ((PORTRAIT, "portrait"), (MINI, "mini"), (MINI_P, "mini portrait"), (PAYSAGE, "paysage")): page.set_viewport_size(vp); page.wait_for_timeout(350); mesurer(page, f"tourner l'iPad au milieu : {it['kind']} ({vue})", dire=vue == "portrait")
            if it["kind"] in compte: s, n = compte[it["kind"]]; check(page.locator(s).count() == n, f"tourner l'iPad au milieu : {it['kind']}, ce qui est fait reste fait")
            composer(page, cdp, "8") if it["kind"] == "secours" else reussir(page, cdp, it)
            check(suivant(page, k, f"tourner-{k}"), f"tourner l'iPad au milieu : {it['kind']}, l'enfant finit")
        ctx.close()
        # « Réduire les animations » : rien ne vole
        ctx, page, cdp = contexte(browser, donnees(5), [RENDRE, {"kind": "chapeau", "chapeau": "toque"}], reduit=True); ouvrir(page); it = attendre(page, 1); page.evaluate("() => { window.__vols = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('ct-vol')) window.__vols++; }).observe(document.body, { childList: true }); }")
        x = it["paires"][0]; toucher(page, cdp, P(x["piece"])); toucher(page, cdp, L(x["place"])); page.wait_for_timeout(80); check(present(page, f"{L(x['place'])}.ct-pleine .me-recu img") and page.evaluate("() => window.__vols") == 0, "animations réduites : l'outil est rendu tout de suite"); reussir(page, cdp, it); suivant(page, 1, "reduit")
        attendre(page, 2); page.evaluate("() => { window.__vols = 0; }"); toucher(page, cdp, T("toque")); page.wait_for_timeout(80); check(page.evaluate("() => document.querySelector('.stage .me-octave img').getAttribute('src').includes('octave-toque') && window.__vols === 0"), "animations réduites : la toque est sur sa tête tout de suite"); ctx.close()
        # « Premiers pas » : niveau 1 seulement, deux réponses pour commencer, les métiers les plus connus, et l'on attend la fin de la question
        ctx, page, cdp = contexte(browser, donnees(1, n=0, parcours="premiers", attendreConsigne=True), [{"kind": "qui", "metier": "boulanger"}], duree=1500); ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(200)
        it = page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))"); check(page.locator(".stage .me-carte").count() == 2, "Premiers pas : deux réponses pour commencer"); check(page.evaluate("() => document.querySelector('.stage').classList.contains('ecoute')"), "Premiers pas : les réponses dorment pendant la question"); toucher(page, cdp, T(it["cible"])); page.wait_for_timeout(200); check(page.evaluate("() => window.__archipelTest.n") == 1, "Premiers pas : touchées trop tôt, elles ne répondent pas")
        page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=12000); page.screenshot(path=str(OUT / "premiers.png")); page.evaluate("() => { window.__dureeVoix = 60; }"); toucher(page, cdp, T(it["cible"])); check(suivant(page, 1, "premiers"), "Premiers pas : puis la boulangère, ou le boulanger"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(1, parcours="premiers"), vp=PORTRAIT, exercices=9, graine=3); ouvrir(page); niveaux, vus = [], set()
        for k in range(1, 9): it = attendre(page, k); niveaux.append(it["level"]); vus |= {x[:-2] for x in it["choix"]}; page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000); page.wait_for_timeout(150); reussir(page, cdp, it); suivant(page, k, "premiers-hasard")
        connus = {"boulanger", "pompier", "eboueur", "facteur", "docteur", "maitre", "cuisinier", "agriculteur", "coiffeur", "macon", "policier", "pilote"}; check(set(niveaux) == {1} and vus <= connus, f"Premiers pas : huit réussites de suite, toujours le premier niveau, et les douze métiers les plus connus {niveaux} {sorted(vus - connus)}"); ctx.close()
        # trois exercices : la gommette du dernier
        ctx, page, cdp = contexte(browser, donnees(6), [{"kind": "qui"}, {"kind": "outil"}, {"kind": "secours", "situation": "feu_maison"}], exercices=3); ouvrir(page)
        for k in range(1, 4): it = attendre(page, k); page.wait_for_timeout(300); reussir(page, cdp, it); suivant(page, k, "gommette")
        page.wait_for_selector(".gommette-rituel .sticker-big image", timeout=15000); page.wait_for_timeout(900); g = page.evaluate("() => Promise.all(Array.from(document.querySelectorAll('.gommette-rituel .sticker-big image')).map((im) => { const i = new Image(); i.src = im.getAttribute('href'); return i.decode().then(() => im.getAttribute('href').split('/').pop(), () => 'absente'); }))")
        check(len(g) == 1 and "telephone_jouet" in g[0] and any("Celle-ci, c'est parce que tu sais appeler les secours." in t for t in dits(page)), f"la gommette montre le téléphone d'Octave, et dit pourquoi {g}"); page.screenshot(path=str(OUT / "gommette.png")); ctx.close()

    browser.close()

print("\n" + ("TOUT VA BIEN" if not errors else f"{len(errors)} ÉCHEC(S) :\n- " + "\n- ".join(errors)))
sys.exit(1 if errors else 0)
