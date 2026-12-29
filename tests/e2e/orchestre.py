"""Test de bout en bout (livraison 6, lot 5) : « L'orchestre de Kiki », sur l'île de l'Atelier, au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194) et l'iPad mini, avec des événements tactiles :
- les dix sortes de questions : ce qu'on entend, dans l'ordre (les mots, les sons), une erreur, la bonne réponse ;
- le rideau cache l'instrument qui joue, et s'ouvre sur lui ; toucher le kiosque le fait réentendre, sans être coupé ;
- ce qui a été coupé se dit après : la question et les réponses, quand l'enfant touche l'instrument au milieu ; la question ou la
  scène, après « Revenir à la carte ? » et « Non, je reste » ;
- les scènes : la parade des instruments nouveaux (un instrument coupé reste à écouter), la rencontre avant une question, le
  concert de la fin ;
- les sons pour de vrai (servi en http, moteur audio du navigateur) : on mesure ce qui sort, la voix et les instruments l'un
  après l'autre, le concert en mesure, le silence dès qu'on revient à la carte, et tout cela hors ligne ;
- ouvert comme un fichier, les sons jouent aussi ;
- les quatre aides de chaque sorte de question, sur l'iPad mini ; « Réduire les animations » ; « Premiers pas » ;
- tourner l'iPad au milieu ; tout tient dans l'écran, cibles d'au moins 78 px, axe-core sans défaut grave.
La voix de l'appareil est simulée (sauf dans les parties « vrai » et « fichier ») : chaque phrase dure __dureeVoix ms, et
chaque son __archipelTest.dureeSon ms ; les deux se notent dans le même ordre (« Écoute. », « ♪violon », …).

Usage : python3 tests/e2e/orchestre.py [dist/index.html] [dossier_captures]   (SEUL=questions,scenes,… pour quelques parties)
"""
import functools, http.server, io, json, os, sys, threading, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-orchestre")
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

TOUS = """piano guitare tambour violon trompette batterie xylophone flute-a-bec maracas triangle tambourin cloches grelots cymbales accordeon harpe saxophone guitare-electrique harmonica flute-traversiere violoncelle gong
contrebasse clarinette trombone tuba banjo orgue congas carillon cornemuse flute-de-pan timbales hautbois basson cor clavecin ocarina didgeridoo sitar derbouka guiro balafon sanza steel-drum""".split()
def donnees(level=1, vus=TOUS, voix="appareil", **plus):
    """vus : les instruments que l'enfant a déjà rencontrés."""
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [],
         "departDone": True, "stories": [], "stairs": {"orchestre": {"level": level, "up": 0, "down": 0}}, "vus": {"orchestre:objets": {"+" + i: now - 86400000 + k for k, i in enumerate(vus)}}, **plus}
    return {"version": 1, "pin": "1234", "activeId": "p1", "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": voix}, "profiles": [p]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = %d; window.__spoken = window.__spoken || [];
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, exercices: %d, orchestre: %s, concert: [], %s
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  if (!%s) return;
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
FAUX_SONS = "dureeSon: 60, sons: { push(id) { window.__spoken.push('♪' + id); } },"

# ---------- La page ----------
def surveiller(page):
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
def contexte(browser, d, imposes=(), vp=PAYSAGE, scenes=False, reduit=False, duree=60, exercices=None, vrai=False, url=None):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference", locale="fr-FR")
    page = ctx.new_page(); surveiller(page)
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), duree, "true" if scenes else "false", exercices or max(1, len(imposes)) + (0 if scenes else 1), json.dumps(list(imposes)), "" if vrai else FAUX_SONS, "false" if vrai else "true"))
    page.goto(url or PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def doigt(cdp, x, y):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "radiusX": 10, "radiusY": 10, "force": 1}]}); cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
def toucher(page, cdp, sel):
    """Un doigt au milieu de l'élément (pas un clic programmé : ce qui le couvrirait le prendrait)."""
    r = page.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", sel); doigt(cdp, *r); page.wait_for_timeout(60)
def ouvrir(page):
    pret = lambda ms: (page.wait_for_selector(".garde-appui", state="detached"), page.wait_for_timeout(ms))
    page.click(".kid"); page.wait_for_selector('[data-isl="atelier"]'); pret(500)
    page.click('[data-isl="atelier"]', force=True)
    page.wait_for_selector(".ile-ecran"); pret(850)
    page.click('.a-pastille[data-act="orchestre"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def scene(page, nom):
    page.wait_for_function("(n) => window.__archipelTest.scene === n", arg=nom, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
def calme(page, sans=300, au_plus=3000):
    """Attend que plus rien ne se dise ni ne se joue pendant « sans » millisecondes."""
    n, tranquille, t = len(dits(page)), 0, 0
    while tranquille < sans and t < au_plus:
        page.wait_for_timeout(100); t += 100; m = len(dits(page)); tranquille = tranquille + 100 if m == n else 0; n = m
def ecoute(page, attendu, ms=6000):
    """Attend que la suite des mots et des sons finisse par `attendu` ; rend ce qui a été dit sinon."""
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
  const vw = innerWidth, vh = innerHeight, out = [], nom = (e) => e.getAttribute('aria-label') || String(e.className), vu = (e) => getComputedStyle(e).visibility !== 'hidden' && !e.disabled;
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter(vu).map((e) => [e, e.getBoundingClientRect()]);
  const tous = Array.from(document.querySelectorAll('.stage .or-kiosque, .stage button, .stage .or-geste.vu')).filter(vu);
  for (const el of tous) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + nom(el));
    for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + nom(c) + ' : ' + nom(el));
    if (el.tagName === 'BUTTON' && !el.hasAttribute('data-adulte') && (r.width < 77.5 || r.height < 77.5)) out.push('cible trop petite : ' + nom(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    for (const autre of tous) { if (autre === el || autre.contains(el) || el.contains(autre)) continue; const a = autre.getBoundingClientRect(); if (r.left < a.right - 2 && r.right > a.left + 2 && r.top < a.bottom - 2 && r.bottom > a.top + 2) out.push('se chevauchent : ' + nom(el) + ' et ' + nom(autre)); }
  }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  if (hote) for (const el of tous) { const r = el.getBoundingClientRect(); if (r.left < hote.right - hote.width * .14 && r.bottom > hote.top + hote.height * .3) out.push('sous l’hôte : ' + nom(el)); }
  for (const im of document.querySelectorAll('.stage img')) if (!im.complete || !im.naturalWidth) out.push('image absente : ' + im.getAttribute('src'));
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, rien ne se couvre, cibles d'au moins 78 px{(' ; ' + str(pb[:6])) if pb else ''}")
def centre_du_kiosque(page):
    """La couleur moyenne au milieu de la scène : le rideau (violet), ou ce qu'il cachait."""
    page.wait_for_timeout(60); r = page.evaluate("() => { const r = document.querySelector('.stage .or-kiosque').getBoundingClientRect(); return { x: r.left + r.width * .3, y: r.top + r.height * .45, width: r.width * .4, height: r.height * .28 }; }")
    im = Image.open(io.BytesIO(page.screenshot(clip=r))).convert("RGB").resize((1, 1), Image.BOX); return im.getpixel((0, 0))
violet = lambda c: c[2] > c[0] + 40 and c[2] > c[1] + 60 and c[0] < 150

SEUL = set(filter(None, os.environ.get("SEUL", "").split(",")))
partie = lambda nom: not SEUL or nom in SEUL
# Les dix sortes : ce qu'on impose, ce qu'on entend, une réponse fausse et ce qu'elle fait entendre, la bonne et sa réponse.
QUESTIONS = [
    ("nommer", {"kind": "nommer", "cible": "harpe", "choix": ["gong", "harpe", "triangle"]}, ["Où est la harpe ?"], "gong", ["Ça, c'est le gong. Cherche encore."], "harpe", ["Oui ! Voilà la harpe.", "♪harpe"]),
    ("geste", {"kind": "geste", "cible": "violoncelle", "choix": ["secouer", "taper", "frotter"]}, ["Voici le violoncelle. Comment en joue-t-on ?", "On secoue.", "On tape dessus.", "On frotte des cordes, avec un archet."], "taper", ["Ici, on ne tape pas. Regarde bien l'instrument, et essaie encore."], "frotter", ["Oui ! On frotte des cordes, avec un archet.", "♪violoncelle"]),
    ("qui-geste", {"kind": "qui-geste", "cible": "harpe", "choix": ["cymbales", "xylophone", "harpe"]}, ["Quel instrument a des cordes qu'on pince ?"], "xylophone", ["Ça, c'est le xylophone. On tape dessus. Cherche encore."], "harpe", ["Oui ! Voilà la harpe.", "♪harpe"]),
    ("ecouter", {"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}, ["Écoute.", "♪violon", "Quel instrument joue ?"], "triangle", ["Ça, c'est le triangle.", "♪triangle", "Et voici le son à trouver.", "♪violon"], "violon", ["Oui ! Voilà le violon.", "♪violon"]),
    ("dire", {"kind": "dire", "cible": "trombone", "choix": ["gong", "trombone", "banjo"]}, ["Le gong.", "Le trombone.", "Le banjo."], "banjo", ["Ça, c'est le banjo. Regarde bien, et écoute encore.", "Le gong.", "Le trombone.", "Le banjo."], "trombone", ["Oui ! Voilà le trombone.", "♪trombone"]),
    ("quel-son", {"kind": "quel-son", "cible": "trompette", "choix": ["harpe", "trompette", "gong"]}, ["Voici la trompette. Cherche le son qui va avec.", "♪harpe", "♪trompette", "♪gong"], "gong", ["Ça, c'est le gong. Cherche encore.", "♪harpe", "♪trompette", "♪gong"], "trompette", ["Oui ! Voilà la trompette.", "♪trompette"]),
    ("comparer", {"kind": "comparer", "cible": "piano", "qualite": "aigu", "choix": ["grave", "aigu"]}, ["Écoute ces deux sons. Lequel est le plus aigu ?", "♪piano-grave", "♪piano-aigu"], "grave", ["Grave, comme un gros ours. Écoute encore.", "♪piano-grave", "♪piano-aigu"], "aigu", ["Oui ! Aigu, comme un petit oiseau."]),
    ("son", {"kind": "son", "cible": "tambour", "qualite": "fort"}, ["Écoute.", "♪tambour-fort", "Est-ce un son fort, ou un son doux ?", "Fort, comme un lion.", "Doux, comme une souris."], "doux", ["Voici un son doux.", "♪tambour-doux", "Et voici le son à trouver.", "♪tambour-fort"], "fort", ["Oui ! Fort, comme un lion."]),
    ("famille", {"kind": "famille", "cible": "violon"}, ["Voici le violon. Dans quelle famille faut-il ranger cet instrument ?", "Les cordes.", "Les vents.", "Les percussions."], "vents", ["Les vents : on souffle de l'air dedans. Regarde bien l'instrument, et essaie encore."], "cordes", ["Oui ! Les cordes : on fait trembler une corde."]),
    ("intrus", {"kind": "intrus", "cible": "cor", "famille": "cordes", "choix": ["violoncelle", "sitar", "cor", "harpe"]}, ["Trois de ces instruments sont de la même famille. Touche celui qui n'en est pas."], "sitar", ["Ça, c'est le sitar. Les cordes : on fait trembler une corde. Cherche encore."], "cor", ["Oui ! Voilà le cor. Les autres ont des cordes."]),
]
PREMIERES = {n: q for n, *q in QUESTIONS}
def commence(d, attendu):
    """La bonne réponse a été dite (un encouragement peut suivre, sans autre son)."""
    for i in range(len(d) - len(attendu) + 1):
        if d[i][:len(attendu[0])] == attendu[0] and all(d[i + k][:len(a)] == a for k, a in enumerate(attendu)): return True
    return False

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- Les dix sortes de questions ----------
    if partie("questions"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, faux, erreur, bon, fete) in enumerate(QUESTIONS, 1):
                attendre(page, k); entendu(page, question, f"{nom} ({vue}) : la question")
                mesurer(page, f"{nom} ({vue})"); auditer(page, f"{nom} ({vue})"); page.screenshot(path=str(OUT / f"{nom}-{vue}.png"))
                toucher(page, cdp, f'.stage [data-t="{faux}"]'); entendu(page, erreur, f"{nom} ({vue}) : une erreur dit ce qu'on a touché")
                avant = len(dits(page)); toucher(page, cdp, f'.stage [data-t="{bon}"]')
                ok = suivant(page, k, f"{nom}-{vue}"); d = dits(page)[avant:]
                check(ok and commence(d, fete), f"{nom} ({vue}) : la bonne réponse, et ce qu'elle fait entendre{'' if commence(d, fete) else ' ; entendu : ' + str(d[:6])}")
            ctx.close()

    # ---------- Le rideau, et toucher pour réécouter ----------
    if partie("rideau"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "ecouter", "cible": "trompette", "choix": ["piano", "trompette", "tambour"]}, {"kind": "geste", "cible": "harpe", "choix": ["souffler", "pincer", "taper"]}, {"kind": "quel-son", "cible": "harpe", "choix": ["gong", "harpe", "trompette"]}], vp)
            ouvrir(page); attendre(page, 1); ecoute(page, ["Quel instrument joue ?"]); page.wait_for_timeout(200)
            c = centre_du_kiosque(page); check(violet(c), f"rideau ({vue}) : fermé, il couvre la scène {c}")
            check(page.locator(".stage .or-place img").count() == 0, f"rideau ({vue}) : l'instrument caché n'est pas dans la page")
            page.evaluate("() => { window.__dureeVoix = 60; window.__archipelTest.dureeSon = 700; }"); avant = len(dits(page))
            toucher(page, cdp, ".stage .or-kiosque"); page.wait_for_timeout(250)
            check(page.evaluate("() => document.querySelector('.stage .or-kiosque').classList.contains('or-joue')"), f"rideau ({vue}) : des notes montent tant que le son joue")
            page.wait_for_timeout(900); check(dits(page)[avant:] == ["♪trompette", "Quel instrument joue ?"], f"rideau ({vue}) : toucher le kiosque fait réentendre l'instrument, puis la question {dits(page)[avant:]}")
            check(not page.evaluate("() => document.querySelector('.stage .or-kiosque').classList.contains('or-joue')"), f"rideau ({vue}) : plus de son, plus de notes")
            page.evaluate("() => { window.__archipelTest.dureeSon = 1500; }"); toucher(page, cdp, '.stage [data-t="trompette"]'); page.wait_for_timeout(1000)
            c = centre_du_kiosque(page); check(not violet(c) and page.locator(".stage .or-place img").count() == 1, f"rideau ({vue}) : reconnu, le rideau s'ouvre sur la trompette {c}"); page.screenshot(path=str(OUT / f"ouvert-{vue}.png"))
            page.evaluate("() => { window.__archipelTest.dureeSon = 60; window.__dureeVoix = 400; }"); suivant(page, 1, f"rideau-{vue}")
            # toucher pendant que les réponses se lisent : le son demandé n'est pas coupé par la suite de la lecture, et elles se relisent après
            attendre(page, 2); page.evaluate("() => { window.__archipelTest.dureeSon = 500; }"); ecoute(page, ["On souffle dedans."]); avant = len(dits(page)); toucher(page, cdp, ".stage .or-kiosque")
            entendu(page, ["♪harpe", "On souffle dedans.", "On pince des cordes.", "On tape dessus."], f"rideau ({vue}) : toucher l'instrument pendant la lecture : il joue, puis les réponses se relisent"); page.wait_for_timeout(700); check(len(dits(page)) == avant + 4, f"rideau ({vue}) : une seule fois {dits(page)[avant:]}")
            page.evaluate("() => { window.__archipelTest.dureeSon = 60; window.__dureeVoix = 60; }"); toucher(page, cdp, '.stage [data-t="pincer"]'); suivant(page, 2, f"rideau-2-{vue}")
            attendre(page, 3); ecoute(page, ["♪gong", "♪harpe", "♪trompette"]); avant = len(dits(page)); toucher(page, cdp, ".stage .or-kiosque")
            entendu(page, ["Voici la harpe. Cherche le son qui va avec.", "♪gong", "♪harpe", "♪trompette"], f"rideau ({vue}) : quand le son est la réponse, toucher l'instrument redit la question, sans le jouer seul")
            # le bouton d'écoute d'une boîte
            avant = len(dits(page)); page.click(".stage .vh-ecouter >> nth=1"); page.wait_for_timeout(200); check(dits(page)[avant:] == ["♪harpe"], f"rideau ({vue}) : chaque boîte à musique se réécoute seule")
            ctx.close()

    # ---------- Ce qui a été coupé se dit après ----------
    if partie("reprises"):
        ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "dire", "cible": "harpe", "choix": ["harpe", "gong", "banjo"]}, {"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}], duree=500); ouvrir(page); attendre(page, 1)
        bulles = ["La harpe.", "Le gong.", "Le banjo."]; question = "Comment s'appelle cet instrument ? Dis son nom tout haut. Puis cherche la bulle qui dit pareil."
        # toucher l'instrument pendant la question, puis pendant le silence laissé à l'enfant : les bulles parlent quand même
        page.click('.top button[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(200); toucher(page, cdp, ".stage .or-kiosque"); entendu(page, ["♪harpe", question, *bulles], "reprises : l'instrument touché pendant la question joue, puis la question et les bulles viennent", 15000)
        page.click('.top button[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(900); toucher(page, cdp, ".stage .or-kiosque"); entendu(page, ["♪harpe", *bulles], "reprises : touché pendant le silence, il joue, puis les bulles parlent", 15000)
        page.wait_for_timeout(700); n = len(dits(page)); toucher(page, cdp, ".stage .or-kiosque"); page.wait_for_timeout(1500); check(dits(page)[n:] == ["♪harpe"], f"reprises : tout a été dit, il joue et rien de plus {dits(page)[n:]}")
        toucher(page, cdp, '.stage [data-t="harpe"]'); suivant(page, 1, "reprises"); attendre(page, 2)
        # la fenêtre « Revenir à la carte ? » coupe l'instrument : il rejoue avec la question
        page.evaluate("() => { window.__archipelTest.dureeSon = 1500; window.__dureeVoix = 200; }"); page.click('.top button[aria-label="Réécouter la consigne"]'); ecoute(page, ["♪violon"]); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.wait_for_timeout(600); n = len(dits(page)); page.click("text=Non, je reste")
        ok, d = ecoute(page, ["Écoute.", "♪violon", "Quel instrument joue ?"], 9000); check(ok and len(d) == n + 3, f"reprises : « Non, je reste » : la question coupée est reposée, avec son instrument {d[n:]}"); ctx.close()
        # la parade : l'oreille coupe le troisième ; il n'est pas « écouté »
        ctx, page, cdp = contexte(browser, donnees(2, vus=[]), [], scenes=True, exercices=1); ouvrir(page); scene(page, "parade"); ids = page.evaluate("() => Array.from(document.querySelectorAll('.stage .or-musicien')).map((b) => b.dataset.t)")
        for i in ids[:2]: toucher(page, cdp, f'.stage [data-t="{i}"]'); page.wait_for_function("(n) => document.querySelectorAll('.stage .or-vu').length === n", arg=ids.index(i) + 1, timeout=8000)
        page.evaluate("() => { window.__dureeVoix = 700; }"); toucher(page, cdp, f'.stage [data-t="{ids[2]}"]'); page.wait_for_timeout(200); page.click('.top button[aria-label="Réécouter la consigne"]'); page.wait_for_timeout(1500); d = dits(page)
        check(page.locator(".stage .or-vu").count() == 2 and page.evaluate("() => window.__archipelTest.scene") == "parade" and not any("tous écoutés" in t for t in d) and "♪" + ids[2] not in d, f"reprises : l'oreille a coupé le troisième, la parade l'attend {d[-3:]}")
        page.evaluate("() => { window.__dureeVoix = 60; }")
        # toucher vite, six fois : il ne recommence pas, et il joue
        page.evaluate("() => { window.__archipelTest.dureeSon = 900; }"); n = len(dits(page))
        for _ in range(6): toucher(page, cdp, f'.stage [data-t="{ids[2]}"]'); page.wait_for_timeout(60)
        check([t for t in dits(page)[n:] if t.startswith("♪")] == ["♪" + ids[2]], f"reprises : six touchers, un seul son {dits(page)[n:]}")
        page.wait_for_function("() => window.__archipelTest.scene !== 'parade'", timeout=15000); check(any("tous écoutés" in t for t in dits(page)), "reprises : les trois ont joué, « Tu les as tous écoutés »"); ctx.close()
        # la rencontre : la fenêtre s'ouvre pendant la phrase, l'instrument n'a pas joué ; elle recommence
        ctx, page, cdp = contexte(browser, donnees(1, vus=[i for i in TOUS if i != "harpe"]), [{"kind": "nommer", "cible": "harpe", "choix": ["harpe", "gong", "triangle"]}], scenes=True, duree=2500); ouvrir(page); scene(page, "rencontre"); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.wait_for_timeout(900); check("♪harpe" not in dits(page), "reprises : la fenêtre a coupé la rencontre avant le son"); page.evaluate("() => { window.__dureeVoix = 100; }"); page.click("text=Non, je reste")
        entendu(page, ["Voici la harpe. On pince ses longues cordes avec les doigts.", "♪harpe"], "reprises : « Non, je reste » : la rencontre recommence, et la harpe joue"); attendre(page, 1); check(True, "reprises : puis la question arrive")
        ctx.close()
        # toucher l'instrument de la rencontre : il joue tout de suite
        ctx, page, cdp = contexte(browser, donnees(1, vus=[i for i in TOUS if i != "harpe"]), [{"kind": "nommer", "cible": "harpe", "choix": ["harpe", "gong", "triangle"]}], scenes=True, duree=3000); ouvrir(page); scene(page, "rencontre"); toucher(page, cdp, ".stage .or-kiosque"); page.wait_for_timeout(120); check(dits(page)[-1] == "♪harpe", f"reprises : touché, l'instrument joue sans attendre la fin de la phrase {dits(page)[-2:]}"); ctx.close()

    # ---------- Les scènes ----------
    if partie("scenes"):
        for vue, vp in VUES:
            ctx, page, cdp = contexte(browser, donnees(2, vus=["harpe"]), [{"kind": "nommer", "cible": "gong", "choix": ["gong", "piano", "violon"]}], vp, scenes=True); ouvrir(page); scene(page, "parade")
            entendu(page, ["Voici de nouveaux instruments ! Touche chaque instrument, pour l'écouter."], f"parade ({vue}) : la consigne"); mesurer(page, f"parade ({vue})"); auditer(page, f"parade ({vue})"); page.screenshot(path=str(OUT / f"parade-{vue}.png"))
            ids = page.evaluate("() => Array.from(document.querySelectorAll('.stage .or-musicien')).map((b) => b.dataset.t)"); check(ids == ["tambourin", "cloches", "accordeon"], f"parade ({vue}) : trois instruments jamais rencontrés {ids}")
            toucher(page, cdp, '.stage [data-t="cloches"]'); entendu(page, ["Les cloches.", "♪cloches", "On tire sur la corde, et la cloche sonne."], f"parade ({vue}) : touché, il dit son nom, il joue tout de suite, puis comment on en joue")
            page.wait_for_timeout(150); check(page.locator(".stage .or-vu").count() == 1, f"parade ({vue}) : écouté, il a son point")
            page.click(".indice"); entendu(page, ["Touche un instrument que tu n'as pas encore écouté."], f"parade ({vue}) : l'aide de Plume")
            toucher(page, cdp, '.stage [data-t="tambourin"]'); page.wait_for_function("() => document.querySelectorAll('.stage .or-vu').length === 2", timeout=8000); page.wait_for_timeout(150); toucher(page, cdp, '.stage [data-t="accordeon"]')
            page.wait_for_function("() => window.__archipelTest.scene !== 'parade'", timeout=15000); check("Tu les as tous écoutés. Maintenant, à toi de jouer !" in dits(page), f"parade ({vue}) : les trois écoutés, la partie commence")
            vus = stockees(page)["profiles"][0]["vus"]["orchestre:objets"]; check(all("+" + i in vus for i in ids), f"parade ({vue}) : l'appli s'en souvient")
            # le gong n'a pas encore été présenté : quatre instruments connus de ce rang suffisent, il se présente juste avant sa question
            scene(page, "rencontre"); entendu(page, ["Voici le gong. Un grand disque de métal, qui sonne longtemps.", "♪gong"], f"rencontre ({vue}) : l'instrument se présente avant sa question"); mesurer(page, f"rencontre ({vue})"); page.screenshot(path=str(OUT / f"rencontre-{vue}.png"))
            attendre(page, 1); ecoute(page, ["Où est le gong ?"]); toucher(page, cdp, '.stage [data-t="gong"]')
            scene(page, "concert"); entendu(page, ["Voici ton orchestre ! Touche un instrument : il joue. Touche-le encore : il se tait."], f"concert ({vue}) : la consigne"); mesurer(page, f"concert ({vue})"); auditer(page, f"concert ({vue})")
            l = page.evaluate("() => Array.from(document.querySelectorAll('.stage .or-musicien')).map((b) => b.dataset.t)"); check(len(set(l)) == 6, f"concert ({vue}) : six musiciens {l}")
            for i in l[:3]: toucher(page, cdp, f'.stage [data-t="{i}"]')
            check(page.evaluate("() => window.__archipelTest.concert") == ["+" + i for i in l[:3]] and page.locator('.stage .or-musicien[aria-pressed="true"]').count() == 3, f"concert ({vue}) : touchés, trois instruments jouent")
            page.wait_for_timeout(500); page.screenshot(path=str(OUT / f"concert-{vue}.png")); entendu(page, ["Ils jouent ensemble : c'est un orchestre !"], f"concert ({vue}) : à trois, c'est un orchestre")
            toucher(page, cdp, f'.stage [data-t="{l[0]}"]'); check(page.evaluate("() => window.__archipelTest.concert").__getitem__(-1) == "-" + l[0] and page.locator('.stage .or-musicien[aria-pressed="true"]').count() == 2, f"concert ({vue}) : touché encore, il se tait")
            page.set_viewport_size(PORTRAIT if vue == "paysage" else PAYSAGE); page.wait_for_timeout(500); mesurer(page, f"concert ({vue}, puis tourné)"); check(page.locator('.stage .or-musicien[aria-pressed="true"]').count() == 2, f"concert ({vue}, puis tourné) : les mêmes jouent encore")
            page.click(".stage .es-suite"); page.wait_for_function("() => window.__archipelTest.scene === null", timeout=5000); check(True, f"concert ({vue}) : la coche verte finit le concert")
            page.wait_for_selector(".gommette-rituel, .mapwrap", timeout=20000); ctx.close()
        # trois exercices : une gommette, avec le dernier instrument
        ctx, page, cdp = contexte(browser, donnees(2), [{"kind": "nommer", "cible": c, "choix": [c, "piano", "tambour"]} for c in ("harpe", "triangle", "gong")], exercices=3); ouvrir(page)
        for k, c in enumerate(("harpe", "triangle", "gong"), 1): attendre(page, k); toucher(page, cdp, f'.stage [data-t="{c}"]'); suivant(page, k, "gommette")
        page.wait_for_selector(".gommette-rituel .sticker-big image", timeout=15000); page.wait_for_timeout(900); g = page.evaluate("() => { const im = document.querySelector('.gommette-rituel .sticker-big image'), i = new Image(); i.src = im.getAttribute('href'); return i.decode().then(() => im.getAttribute('href'), () => 'absente'); }")
        check("orchestre/gong" in g and any("Celle-ci, c'est pour les instruments que tu as retrouvés." in t for t in dits(page)), f"la gommette montre le gong, et dit pourquoi {g}"); page.screenshot(path=str(OUT / "gommette.png")); ctx.close()
        # revenir à la carte pendant que le troisième se présente : la parade ne finit pas sa phrase sur la carte
        ctx, page, cdp = contexte(browser, donnees(2, vus=[]), [], scenes=True, exercices=1); ouvrir(page); scene(page, "parade"); ids = page.evaluate("() => Array.from(document.querySelectorAll('.stage .or-musicien')).map((b) => b.dataset.t)")
        for i in ids[:2]: toucher(page, cdp, f'.stage [data-t="{i}"]'); page.wait_for_function("(n) => document.querySelectorAll('.stage .or-vu').length === n", arg=ids.index(i) + 1, timeout=8000); page.wait_for_timeout(150)
        page.evaluate("() => { window.__archipelTest.dureeSon = 1500; }"); toucher(page, cdp, f'.stage [data-t="{ids[2]}"]'); ecoute(page, ["♪" + ids[2]]); page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button"); page.click('.sheet button:has-text("Oui")'); page.wait_for_selector(".mapwrap", timeout=8000)
        n = len(dits(page)); page.wait_for_timeout(2500); d = dits(page); check(not any("à toi de jouer" in t or t.startswith("♪") for t in d[d.index("♪" + ids[2]) + 1:]), f"parade quittée : plus un mot d'elle sur la carte {d[-3:]}"); ctx.close()
        # la coche passe la parade ; ce qui n'a pas été écouté reste à présenter
        ctx, page, cdp = contexte(browser, donnees(1, vus=[]), [{"kind": "nommer", "cible": "piano", "choix": ["piano", "violon", "tambour"]}], scenes=True); ouvrir(page); scene(page, "parade"); page.click(".stage .es-suite"); attendre(page, 1)
        check(not [k for k in stockees(page)["profiles"][0]["vus"].get("orchestre:objets", {}) if k[0] == "+"], "parade passée : rien n'est noté comme entendu"); ctx.close()

    # ---------- Les sons pour de vrai : servis en http, mesurés à la sortie ----------
    MESURE_SON = """(() => {
      const AC = window.AudioContext, connect = AudioNode.prototype.connect, start = AudioBufferSourceNode.prototype.start; window.__son = { departs: [], max: 0 };
      AudioNode.prototype.connect = function (vers, ...r) { if (vers === this.context.destination && !(this instanceof AnalyserNode)) { const c = this.context; if (!c.__a) { c.__a = c.createAnalyser(); c.__a.fftSize = 2048; window.__analyse = c.__a; } connect.call(this, c.__a); } return connect.call(this, vers, ...r); };
      AudioBufferSourceNode.prototype.start = function (t, ...r) { if (this.buffer && this.buffer.duration > 0.05) window.__son.departs.push([Math.round((t || this.context.currentTime) * 1000) / 1000, Math.round(this.buffer.duration * 1000) / 1000]); return start.call(this, t, ...r); };
      window.__force = () => { const a = window.__analyse; if (!a) return 0; const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); };
    })();"""
    def force(page, ms):
        """La plus grande force entendue pendant ce temps."""
        m, fin = 0, time.time() + ms / 1000
        while time.time() < fin: m = max(m, page.evaluate("() => window.__force()")); page.wait_for_timeout(30)
        return m
    if partie("vrai"):
        class Muet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        serveur = http.server.ThreadingHTTPServer(("localhost", 8161), functools.partial(Muet, directory=str(PAGE.parent))); threading.Thread(target=serveur.serve_forever, daemon=True).start()
        son = p.chromium.launch(executable_path=CHROME, args=["--autoplay-policy=user-gesture-required"])
        ctx = son.new_context(viewport=PAYSAGE, has_touch=True, locale="fr-FR", service_workers="allow"); page = ctx.new_page(); surveiller(page); page.add_init_script(MESURE_SON)
        imposes = [{"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}, {"kind": "ecouter", "cible": "trompette", "choix": ["triangle", "trompette", "piano"]}]
        page.add_init_script(INIT % (json.dumps(json.dumps(donnees(1, voix="naturelle"))), 60, "true", 1, json.dumps(imposes[:1]), "", "false"))
        page.goto("http://localhost:8161/"); page.evaluate("() => navigator.serviceWorker.ready"); page.reload(); page.wait_for_timeout(3500); ouvrir(page); attendre(page, 1)
        page.wait_for_function("() => window.__son.departs.some(([, d]) => d > 2.5)", timeout=20000); f = force(page, 1200); check(f > 0.01, f"vrai : le violon s'entend, à la sortie du moteur audio (force {f:.3f})")
        page.wait_for_function("() => { const l = window.__son.departs, i = l.findIndex(([, d]) => d > 2.5); return i >= 0 && l.length > i + 1; }", timeout=12000); l = page.evaluate("() => window.__son.departs"); i = next(k for k, (_, d) in enumerate(l) if d > 2.5)
        check(l[i + 1][0] >= l[i][0] + l[i][1] - 0.12, f"vrai : la question attend la fin du violon (il part à {l[i][0]} s et dure {l[i][1]} s, elle à {l[i + 1][0]} s)")
        page.wait_for_timeout(1500); page.click('.stage [data-t="violon"]'); scene(page, "concert"); page.wait_for_timeout(5200); check(force(page, 500) < 0.02, "vrai : avant qu'on le touche, l'orchestre se tait")
        page.evaluate("() => { window.__son.departs = []; }"); ids = page.evaluate("() => Array.from(document.querySelectorAll('.stage .or-musicien')).map((b) => b.dataset.t)")
        page.click(f'.stage [data-t="{ids[0]}"]'); f1 = force(page, 2500); l = page.evaluate("() => window.__son.departs.slice(0, 6).map(([t]) => t)")
        check(f1 > 0.01 and len(set(l)) == 1 and len(l) == 6, f"vrai : au premier toucher, les six parties partent au même instant, et on entend {ids[0]} (force {f1:.3f}, départs {sorted(set(l))})")
        for i in ids[1:3]: page.click(f'.stage [data-t="{i}"]')
        f3 = force(page, 1800); check(f3 > 0.01, f"vrai : à trois, ils jouent ensemble (force {f3:.3f})")
        for i in ids[:3]: page.click(f'.stage [data-t="{i}"]')
        page.wait_for_timeout(700); f = force(page, 500); check(f < 0.002, f"vrai : tous rassis, plus un bruit (force {f:.4f})")
        page.click(f'.stage [data-t="{ids[0]}"]'); page.wait_for_timeout(900); check(force(page, 900) > 0.005, "vrai : il reprend la chanson")
        # la fenêtre « Revenir à la carte ? » : la musique se tait derrière elle, et revient quand l'enfant reste
        page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button", timeout=5000); page.wait_for_timeout(4200); f = force(page, 900); check(f < 0.002, f"vrai : derrière la fenêtre, l'orchestre se tait (force {f:.4f})")
        page.click("text=Non, je reste"); page.wait_for_timeout(900); f = force(page, 1500); check(f > 0.005, f"vrai : l'enfant reste, l'orchestre revient (force {f:.3f})")
        # revenir à la carte au milieu du concert : la musique s'arrête
        page.click('.top button[aria-label="Retour à la carte"]'); page.wait_for_selector(".sheet button", timeout=5000); page.click('.sheet button:has-text("Oui")'); page.wait_for_selector(".mapwrap", timeout=8000)
        page.wait_for_timeout(5000)  # Plume parle en arrivant : on mesure après elle
        page.evaluate("() => { window.__son.departs = []; }"); f = force(page, 5500); l = page.evaluate("() => window.__son.departs.map(([, d]) => d)")
        check(f < 0.002 and not [d for d in l if d > 4], f"vrai : de retour à la carte, la musique s'est arrêtée (force {f:.4f}, départs {l})")
        # hors ligne : les sons sont gardés par le service worker
        page.wait_for_function("async () => { let n = 0; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (r.url.includes('/musique/')) n++; return n >= 90; }", timeout=120000)
        n = page.evaluate("async () => { let n = 0; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (r.url.includes('/musique/')) n++; return n; }"); check(n == 90, f"vrai : {n} sons gardés pour le hors-ligne")
        serveur.shutdown(); serveur.server_close(); ctx.set_offline(True)
        page.add_init_script("window.__archipelTest.orchestre = %s; window.__archipelTest.scenes = false; window.__archipelTest.exercices = 2;" % json.dumps(imposes[1:])); page.reload(); page.wait_for_timeout(3500); ouvrir(page); attendre(page, 1)
        page.wait_for_function("() => window.__son.departs.some(([, d]) => d > 1.5)", timeout=20000); f = force(page, 1200); check(f > 0.01, f"vrai : sans Internet, la trompette s'entend (force {f:.3f})"); page.screenshot(path=str(OUT / "hors-ligne.png")); ctx.close(); son.close()

    # ---------- Ouvert comme un fichier : un lecteur audio joue les sons ----------
    if partie("fichier"):
        ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}], vrai=True); page.close(); page = ctx.new_page(); surveiller(page)
        page.add_init_script("(() => { const A = window.Audio; window.__lecteurs = []; window.Audio = function (...a) { const x = new A(...a); window.__lecteurs.push(x); return x; }; })();")
        page.add_init_script(INIT % (json.dumps(json.dumps(donnees(1))), 60, "false", 2, json.dumps([{"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}]), "", "true"))
        page.goto(PAGE.as_uri()); page.wait_for_timeout(500); ouvrir(page); attendre(page, 1); page.wait_for_timeout(900)
        l = page.evaluate("() => window.__lecteurs.map((a) => [a.src.split('/').slice(-2).join('/').split('?')[0], a.currentTime > 0.2, !!a.error])"); check(["musique/violon.mp3", True, False] in l, f"fichier : le violon joue {l}"); ctx.close()

    # ---------- Les aides, sur l'iPad mini ----------
    if partie("aides"):
        for vue, vp in (("mini", MINI), ("mini portrait", MINI_P)):
            ctx, page, cdp = contexte(browser, donnees(6), [q[1] for q in QUESTIONS], vp); ouvrir(page)
            for k, (nom, _, question, _, _, bon, _) in enumerate(QUESTIONS, 1):
                attendre(page, k); ecoute(page, question); mesurer(page, f"{nom} ({vue})"); textes = []
                for e in range(1, 5):
                    avant = len(dits(page)); page.click(".indice"); page.wait_for_timeout(450); textes.append(dits(page)[avant:][0] if dits(page)[avant:] else "")
                    calme(page)  # (un son rejoué par cette aide, en retard sur une machine chargée, ne doit pas passer pour l'aide suivante)
                    if e == 1: mesurer(page, f"{nom} ({vue}), première aide")
                attendues = 3 if nom in ("comparer", "son") else 4  # deux réponses : rien à écarter, la troisième aide montre déjà la bonne
                check(len(set(textes)) == attendues and all(len(t) > 4 for t in textes), f"{nom} ({vue}) : {attendues} aides différentes{'' if len(set(textes)) == attendues else ' ' + str(textes)}")
                g = page.evaluate("() => Array.from(document.querySelectorAll('.stage [data-t].glow')).map((e) => e.dataset.t)"); check(g == [bon], f"{nom} ({vue}) : la dernière montre la bonne réponse {g}")
                if nom in ("qui-geste", "ecouter", "quel-son"): page.screenshot(path=str(OUT / f"aide-{nom}-{vue.replace(' ', '-')}.png"))
                toucher(page, cdp, f'.stage [data-t="{bon}"]'); suivant(page, k, f"aide-{nom}")
            ctx.close()

    # ---------- « Réduire les animations », « Premiers pas », et l'iPad qu'on tourne ----------
    if partie("reglages"):
        ctx, page, cdp = contexte(browser, donnees(1), [{"kind": "ecouter", "cible": "violon", "choix": ["triangle", "violon", "xylophone"]}], reduit=True); ouvrir(page); attendre(page, 1); page.evaluate("() => { window.__archipelTest.dureeSon = 900; }"); toucher(page, cdp, ".stage .or-kiosque"); page.wait_for_timeout(200)
        r = page.evaluate("() => ({ joue: document.querySelector('.stage .or-kiosque').classList.contains('or-joue'), notes: Array.from(document.querySelectorAll('.stage .or-note')).map((n) => getComputedStyle(n).opacity), anim: document.querySelector('.stage .or-kiosque').getAnimations({ subtree: true }).length })")
        check(r["joue"] and r["notes"] == ["1", "1", "1"] and r["anim"] == 0, f"animations réduites : les notes restent posées, rien ne bouge {r}")
        toucher(page, cdp, '.stage [data-t="violon"]'); page.wait_for_timeout(120); check(not violet(centre_du_kiosque(page)), "animations réduites : le rideau s'ouvre d'un coup"); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(1, parcours="premiers", attendreConsigne=True), [{"kind": "ecouter", "cible": "violon"}], duree=300); page.evaluate("() => { window.__archipelTest.dureeSon = 1500; }"); ouvrir(page); page.wait_for_function("() => window.__archipelTest.n >= 1", timeout=20000); page.wait_for_selector(".garde-appui", state="detached")
        page.wait_for_function("() => (window.__spoken || []).includes('♪violon')", timeout=8000); page.wait_for_timeout(300)
        check(page.locator(".stage [data-t]").count() == 2, "Premiers pas : deux réponses pour commencer"); check(page.evaluate("() => document.querySelector('.stage').classList.contains('ecoute')"), "Premiers pas : pendant que le violon joue, les réponses dorment encore"); pales = lambda s: page.evaluate("(s) => Number(getComputedStyle(document.querySelector(s)).opacity)", s); check(pales(".stage .or-kiosque") > 0.95 and pales(".stage .or-carte") < 0.8, "Premiers pas : le kiosque garde ses couleurs, les réponses sont pâles")
        page.wait_for_function("() => !document.querySelector('.stage').classList.contains('ecoute')", timeout=8000); check(dits(page)[-1] == "Quel instrument joue ?", "Premiers pas : elles s'éveillent quand la question est finie"); page.screenshot(path=str(OUT / "premiers.png")); ctx.close()
        ctx, page, cdp = contexte(browser, donnees(5), [{"kind": "dire", "cible": "harpe", "choix": ["harpe", "gong", "banjo"]}]); ouvrir(page); attendre(page, 1); ecoute(page, ["Le banjo."])
        for vp, vue in ((PORTRAIT, "portrait"), (MINI, "mini"), (PAYSAGE, "paysage")): page.set_viewport_size(vp); page.wait_for_timeout(400); mesurer(page, f"tourner l'iPad au milieu ({vue})")
        r = page.evaluate("() => { const r = document.querySelector('.stage [data-adulte]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }"); check(r[2] >= 47.5, "« Dit tout seul » : le bouton de l'adulte fait au moins 48 px")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": r[0], "y": r[1]}]}); page.wait_for_timeout(1500); cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); check(suivant(page, 1, "adulte"), "« Dit tout seul » : maintenu, l'exercice compte"); ctx.close()

    browser.close()

print("\n" + ("TOUT VA BIEN" if not errors else f"{len(errors)} ÉCHEC(S) :\n- " + "\n- ".join(errors)))
sys.exit(1 if errors else 0)
