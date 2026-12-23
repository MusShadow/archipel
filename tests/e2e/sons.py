"""Test de bout en bout (livraison 6, lot 2) : « Les sons de Mona » et « Premiers pas », au doigt, comme sur l'iPad Pro 11
(paysage 1194 × 834, portrait 834 × 1194), avec des événements tactiles :
Les sons de Mona
- le lieu s'ouvre depuis l'île des Mots ; la leçon « C'est… » : trois lettres suivies au doigt, l'image repère de chacune,
  puis les exercices ; les trois sons sont notés « présentés », et la leçon ne revient pas à la partie suivante ;
- montrer : une mauvaise carte dit son propre son, puis la bonne ; dire : les coquillages parlent après un temps de pause,
  un par un, puis encore après une erreur ; un appui court sur « Dit tout seul » ne fait rien, un appui long compte une
  réussite sans aide ;
- les quatre aides de chaque exercice, dans les deux orientations : rien ne sort de l'écran ni ne passe sur les points ;
- la chasse, le premier son, composer « mur » avec les lettres mobiles (une erreur d'abord : les bonnes lettres restent) ;
- deux jours de suite : le son semble acquis, l'espace parent le propose ; « Pas encore », puis « Ajouter » ;
- en portrait : tout tient dans l'écran, les cibles de l'enfant font 78 px au moins ; l'écriture des sons n'est jamais
  visible ; axe-core (WCAG 2.1 A et AA) : aucun défaut grave, dans les deux orientations.
Premiers pas
- à la création, il est proposé avant 4 ans (et pas à l'âge par défaut du formulaire) ; le profil créé a huit minutes et répond après la
  question ; le petit départ : trois jeux, sans drapeaux ; sur la carte, le Port et les Découvertes dorment ;
- sur l'île des Mots, deux étiquettes ; deux réponses proposées au début ; le parent repasse en « Explorateur » : tout
  se réveille, et rien n'est perdu ;
- le studio voix : un enregistrement pour un seul enfant, à côté des communs.
La voix de l'appareil est simulée : chaque phrase dure __dureeVoix ms.

Usage : python3 tests/e2e/sons.py [dist/index.html] [dossier_captures]
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "tests" / "e2e" / "shots-sons")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""
JOUR = 86400000
now = int(time.time() * 1000)
PAYSAGE, PORTRAIT = {"width": 1194, "height": 834}, {"width": 834, "height": 1194}

errors = []
def check(cond, msg):
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)
    return cond

def profil(pid="p1", nom="Lou", k=0, level=1, **plus):
    p = {"id": pid, "name": nom, "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * JOUR, "knownK": k, "skills": {}, "flags": {}, "log": [],
         "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {"sons": {"level": level, "up": 0, "down": 0}}}
    p.update(plus); return p
def donnees(*profils, **reglages):
    return {"version": 1, "pin": "1234", "activeId": profils[0]["id"] if profils else None,
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil", **reglages}, "profiles": list(profils)}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  const decale = %d;                                             // l'horloge de l'appareil, en avance de n jours
  if (decale) { const D = Date.now.bind(Date), V = Date; Date.now = () => D() + decale;
    window.Date = new Proxy(V, { construct: (T, a) => (a.length ? new T(...a) : new T(D() + decale)), apply: () => new V(D() + decale).toString() }); }
  window.__dureeVoix = 90;
  window.__archipelTest = { item: null, n: 0, graine: 11, scenes: %s, scene: null, %s sons: %s,
    onItem(item, mod) { this.item = item; this.mod = mod; this.n++; }, onScene(nom) { this.scene = nom; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { (window.__spoken = window.__spoken || []).push(u.text); (window.__dit = window.__dit || []).push(performance.now()); setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
TRAITS_JS = """() => Array.from(document.querySelectorAll('.stage .pl-corps path, .stage .pl-corps circle')).map((p) => {
  const m = p.getScreenCTM(), out = [];
  if (p.tagName === 'circle') { const x = +p.getAttribute('cx'), y = +p.getAttribute('cy'); return [[m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]]; }
  const L = p.getTotalLength();
  for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength(L * i / 40); out.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
  return out;
})"""
def toucher(cdp, pts, rayon=10):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1], "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    for x, y in pts[1:]: cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
def tracer_modele(page, cdp):
    for t in page.evaluate(TRAITS_JS): toucher(cdp, t); page.wait_for_timeout(60)

def contexte(browser, d, imposes=(), vp=PAYSAGE, scenes=False, exercices=None, jours=0, reduit=False):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, has_touch=True, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(json.dumps(d)), jours * JOUR, "true" if scenes else "false", f"exercices: {exercices or len(imposes) + 1}," if exercices != 0 else "", json.dumps(list(imposes))))
    page.on("pageerror", lambda e: errors.append(f"pageerror : {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type} : {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(500)
    return ctx, page, ctx.new_cdp_session(page)
def vers_les_sons(page, nom="Lou"):
    page.click(f'.kid:has-text("{nom}")'); page.wait_for_timeout(500)
    page.click('[data-isl="mots"]', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(850)
    page.click('.a-pastille[data-act="sons"]')
def attendre(page, n):
    page.wait_for_function("(n) => window.__archipelTest.n >= n", arg=n, timeout=25000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(250)
    return page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))")
def suivant(page, n, quoi):
    try:
        page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.gommette-rituel, .mapwrap')", arg=n, timeout=20000); return True
    except Exception:
        page.screenshot(path=str(OUT / f"echec-{quoi}.png")); return False
dits = lambda page: page.evaluate("() => window.__spoken || []")
stockees = lambda page: json.loads(page.evaluate("() => localStorage.getItem('archipel2.donnees')"))
def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
MESURES_JS = """() => {
  const vw = innerWidth, vh = innerHeight, out = [];
  const cadre = Array.from(document.querySelectorAll('.top .dots, .top button, .bottom .indice, .bottom .tip')).filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => [e, e.getBoundingClientRect()]);
  for (const el of document.querySelectorAll('.stage button, .stage .card, .stage .planche, .stage .panel, .stage .sn-image, .stage .sn-repere')) {
    const r = el.getBoundingClientRect();
    if (r.width) for (const [c, k] of cadre) if (r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1) out.push('sur ' + (c.className || c.getAttribute('aria-label')) + ' : ' + el.className);
  }
  const hote = document.querySelector('.hote')?.getBoundingClientRect();
  for (const el of document.querySelectorAll('.stage button, .stage .card, .stage .planche, .stage .panel, .stage .sn-image')) {
    const r = el.getBoundingClientRect();
    if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('hors écran : ' + el.className);
    if (el.matches('button:not(.vh-adulte)') && (r.width < 78 || r.height < 78)) out.push('cible trop petite : ' + el.className + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    // l'hôte (sans sa marge transparente) ne couvre pas une cible
    if (hote && el.matches('button') && r.left < hote.right - hote.width * .12 && r.bottom > hote.top + hote.height * .22 && r.top < hote.bottom) out.push('sous Mona : ' + el.className);
  }
  if (document.querySelector('.stage')?.textContent.includes('⟨')) out.push('écriture d\\'un son visible');
  return out;
}"""
def mesurer(page, nom):
    pb = page.evaluate(MESURES_JS)
    check(not pb, f"{nom} : tout tient dans l'écran, cibles d'au moins 78 px{(' ; ' + str(pb)) if pb else ''}")
def ouvrir_parent(page):
    page.wait_for_selector(".lockbtn"); page.wait_for_timeout(700)
    b = page.locator(".lockbtn").bounding_box()
    page.mouse.move(b["x"] + 20, b["y"] + 20); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
    for c in "1234": page.click(f'.pin button:text-is("{c}")'); page.wait_for_timeout(40)
    page.wait_for_selector(".p-tabs"); page.wait_for_timeout(300)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    # ---------- La leçon « C'est… » ----------
    ctx, page, cdp = contexte(browser, donnees(profil()), [{"kind": "montrer", "cible": "a"}], scenes=True, exercices=1)
    vers_les_sons(page)
    page.wait_for_selector('.scene-partie[data-scene="lecon-sons"] .pl-corps path', timeout=15000)
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    check(any(t.startswith("Voici un son. C'est : a.") for t in dits(page)), "la leçon s'ouvre : « Voici un son. C'est : a. »")
    page.screenshot(path=str(OUT / "lecon-paysage.png")); auditer(page, "la leçon (paysage)"); mesurer(page, "la leçon (paysage)")
    for i, (g, mot) in enumerate([("a", "arbre"), ("i", "île"), ("o", "olive")]):
        page.wait_for_function("(i) => document.querySelectorAll('.sn-etape')[i]?.classList.contains('courant')", arg=i, timeout=15000); page.wait_for_timeout(200)
        tracer_modele(page, cdp)
        vu = True
        try: page.wait_for_selector(".sn-repere.la img", timeout=6000)
        except Exception: vu = False
        check(vu, f"la lettre {g.upper()} suivie au doigt : l'image repère apparaît ({mot})")
        if i == 0: page.wait_for_timeout(350); page.screenshot(path=str(OUT / "lecon-repere-paysage.png"))
    it = attendre(page, 1)
    check(any("comme dans… olive" in t for t in dits(page)), "chaque son est redit avec son mot repère")
    s = stockees(page)["profiles"][0].get("sons", {})
    check(sorted(s) == ["a", "i", "o"] and all(x.get("vu") for x in s.values()), f"les trois sons sont notés « présentés » ({sorted(s)})")
    check(it["kind"] == "montrer", "après la leçon, les exercices")
    page.click(f'.stage [data-t="{it["cible"]}"]'); check(suivant(page, 1, "montrer-a"), "montrer le son a : réussi")
    s = stockees(page)["profiles"][0]["sons"]["a"]
    check(s.get("montre") == 1, "le son montré sans aide est noté")
    d2 = stockees(page); ctx.close()
    ctx, page, cdp = contexte(browser, d2, [{"kind": "montrer", "cible": "i"}], scenes=True, exercices=1)
    vers_les_sons(page); attendre(page, 1)
    check(page.evaluate("() => window.__archipelTest.scene") is None and not any("Voici un son" in t for t in dits(page)), "à la partie suivante, la leçon ne revient pas")
    ctx.close()

    # ---------- Montrer, dire, la chasse, le premier son, composer, lire (paysage) ----------
    imposes = [{"kind": "montrer", "cible": "m"}, {"kind": "dire", "cible": "s"}, {"kind": "dire", "cible": "l"}, {"kind": "chasse", "cible": "r"}, {"kind": "premier", "cible": "m"},
               {"kind": "composer", "cible": "mur"}, {"kind": "tracer", "cible": "é"}]
    ctx, page, cdp = contexte(browser, donnees(profil(k=9, level=4)), imposes)
    vers_les_sons(page)
    it = attendre(page, 1)
    check(it["kind"] == "montrer" and len(it["choix"]) == 3, "Les sons de Mona s'ouvrent depuis leur lieu : montrer un son parmi trois")
    page.screenshot(path=str(OUT / "montrer-paysage.png")); auditer(page, "montrer (paysage)"); mesurer(page, "montrer (paysage)")
    autre = next(g for g in it["choix"] if g != "m")
    page.click(f'.stage [data-t="{autre}"]'); page.wait_for_timeout(200)
    check(any(t.startswith("Cette lettre dit…") and "Montre-moi : me." in t for t in dits(page)), "une autre lettre dit son propre son, puis Mona redit celui qu'on cherche")
    page.wait_for_timeout(300); page.click('.stage [data-t="m"]'); check(suivant(page, 1, "montrer"), "puis la bonne lettre")
    # dire : la pause, puis les coquillages, un par un
    it = attendre(page, 2)
    avant = len(dits(page)); page.wait_for_timeout(700)
    check(len(dits(page)) == avant, "dire : un temps de silence pour répondre tout haut avant que les coquillages parlent")
    page.wait_for_function("(n) => (window.__spoken || []).length >= n", arg=avant + 3, timeout=8000)
    check(len(set(dits(page)[-3:])) == 3, "puis les trois coquillages parlent, l'un après l'autre")
    page.screenshot(path=str(OUT / "dire-paysage.png")); auditer(page, "dire (paysage)"); mesurer(page, "dire (paysage)")
    faux = next(g for g in it["choix"] if g != "s")
    page.click(f'.stage [data-t="{faux}"]'); page.wait_for_timeout(200)
    check(any(t.startswith("Ce coquillage dit…") for t in dits(page)), "un autre coquillage : Mona dit ce qu'on entend")
    page.wait_for_timeout(1100)
    check(len(set(dits(page)[-3:])) == 3 and all(len(t) <= 4 for t in dits(page)[-3:]), "puis les coquillages sont redits, sans rien toucher")
    n = len(dits(page)); page.locator(".vh-ecouter").nth(1).click(); page.wait_for_timeout(250)
    check(dits(page)[n:] == [dits(page)[-1]] and page.evaluate("() => window.__archipelTest.n") == 2, "le haut-parleur sous un coquillage le fait réentendre, sans répondre")
    page.wait_for_timeout(300); page.click('.stage [data-t="s"]'); check(suivant(page, 2, "dire"), "puis le bon coquillage")
    # l'adulte : un appui court ne fait rien, un appui long valide
    attendre(page, 3)
    b = page.locator(".vh-adulte").bounding_box()
    check(bool(b) and b["height"] >= 48, "le bouton de l'adulte « Dit tout seul » est là (mode accompagné)")
    page.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.wait_for_timeout(400)
    check(page.evaluate("() => window.__archipelTest.n") == 3, "un appui court sur « Dit tout seul » ne fait rien")
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(850); page.mouse.up(); page.wait_for_timeout(500)
    check(page.evaluate("() => window.__archipelTest.n") == 3, "relâché avant la fin : rien non plus")
    page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
    check(suivant(page, 3, "adulte"), "un appui long : réussi")
    d = stockees(page)["profiles"][0]
    check(d["sons"]["l"].get("ditLe") and d["log"][-1]["correct"] and d["log"][-1]["form"] == "recit", "compté comme une vraie réussite, dite à l'oral")
    check(not d["sons"].get("s", {}).get("ditLe") and d["sons"]["s"].get("erreurLe"), "le son trouvé après une erreur ne compte pas comme retrouvé")
    it = attendre(page, 4)
    page.screenshot(path=str(OUT / "chasse-paysage.png")); mesurer(page, "la chasse (paysage)")
    for i in range(3): page.locator('.stage [data-c="r"]:not(.trouve)').first.click(); page.wait_for_timeout(180)
    check(suivant(page, 4, "chasse"), "la chasse : les trois R trouvés")
    it = attendre(page, 5)
    check(any(t.startswith("Écoute : ") and "Quel son entends-tu au début" in t for t in dits(page)), f"le premier son : Mona dit le mot ({it.get('mot')})")
    page.screenshot(path=str(OUT / "premier-paysage.png")); mesurer(page, "le premier son (paysage)")
    page.click('.stage [data-t="m"]'); check(suivant(page, 5, "premier"), "le premier son trouvé")
    it = attendre(page, 6)
    page.screenshot(path=str(OUT / "composer-paysage.png")); auditer(page, "composer (paysage)"); mesurer(page, "composer (paysage)")
    intrus = next(g for g in it["tuiles"] if g not in "mur")
    for g in ["m", intrus, "r"]: page.locator(f'.sn-tuile[data-c="{g}"]:not(.used)').first.click(); page.wait_for_timeout(150)
    page.wait_for_timeout(1500)
    cases = page.evaluate("() => Array.from(document.querySelectorAll('.sn-case')).map((c) => c.dataset.son || '')")
    check(cases == ["m", "", "r"], f"composer : après une erreur, les bonnes lettres restent en place ({cases})")
    page.locator('.sn-tuile[data-c="u"]:not(.used)').first.click(); page.wait_for_timeout(500)
    check(suivant(page, 6, "composer"), "composer « mur » : réussi")
    it = attendre(page, 7); tracer_modele(page, cdp); check(suivant(page, 7, "tracer"), "tracer le É en disant son son : réussi")
    ctx.close()

    # ---------- En portrait ----------
    imposes = [{"kind": "composer", "cible": "dragon"}, {"kind": "montrer", "cible": "ou"}, {"kind": "chasse", "cible": "ch"}, {"kind": "dire", "cible": "on"}, {"kind": "lire", "cible": "savon"}, {"kind": "tracer", "cible": "ou"}]
    ctx, page, cdp = contexte(browser, donnees(profil(k=24, level=6)), imposes, vp=PORTRAIT)
    vers_les_sons(page)
    for n, (quoi, faire) in enumerate([("composer", None), ("montrer", '[data-t="ou"]'), ("chasse", None), ("dire", '[data-t="on"]'), ("lire", '[data-t="savon"]'), ("tracer", None)], 1):
        it = attendre(page, n)
        page.screenshot(path=str(OUT / f"{quoi}-portrait.png")); mesurer(page, f"{quoi} (portrait)")
        if n in (1, 4): auditer(page, f"{quoi} (portrait)")
        if quoi == "composer":
            for g in it["motSons"]["gp"]: page.locator(f'.sn-tuile[data-c="{g}"]:not(.used)').first.click(); page.wait_for_timeout(120)
        elif quoi == "chasse":
            for i in range(3): page.locator('.stage [data-c="ch"]:not(.trouve)').first.click(); page.wait_for_timeout(180)
        elif quoi == "tracer": tracer_modele(page, cdp)
        else: page.click(".stage " + faire)
        check(suivant(page, n, quoi), f"{quoi} « {it['cible']} » en portrait : réussi")
    ctx.close()

    # ---------- Les aides, jusqu'au bout ----------
    ctx, page, cdp = contexte(browser, donnees(profil(k=20, level=4)), [{"kind": "composer", "cible": "sac"}, {"kind": "dire", "cible": "ou"}])
    vers_les_sons(page); attendre(page, 1)
    for _ in range(4): page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(250)
    check(page.evaluate("() => document.querySelector('.sn-case')?.dataset.son") == "s", "les aides : Plume pose la première lettre")
    check(page.locator(".sn-tuile.glow").count() == 1, "puis la lettre suivante brille")
    ctx.close()

    # les quatre aides de chaque exercice, sur l'iPad Pro 11 et l'iPad mini, dans les deux sens : l'image repère et les lettres
    # posées trouvent leur place sans rien pousser hors de l'écran
    for nom, vp in [("paysage", PAYSAGE), ("portrait", PORTRAIT), ("iPad mini, paysage", {"width": 1133, "height": 744}), ("iPad mini, portrait", {"width": 744, "height": 1133})]:
        exos = [{"kind": "dire", "cible": "ch"}, {"kind": "dire", "cible": "m"}, {"kind": "montrer", "cible": "ou"}, {"kind": "chasse", "cible": "oi"}, {"kind": "premier", "cible": "m"}, {"kind": "composer", "cible": "dragon"}, {"kind": "lire", "cible": "savon"}]
        ctx, page, cdp = contexte(browser, donnees(profil(k=26, level=6)), exos, vp=vp)
        vers_les_sons(page); pb = []
        for n, x in enumerate(exos, 1):
            it = attendre(page, n)
            for a in range(1, 5):
                page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(420)
                pb += [f"{x['kind']} {x['cible']}, aide {a} : {m}" for m in page.evaluate(MESURES_JS)]
                if a == 2 and x["kind"] == "dire" and "mini" not in nom: page.screenshot(path=str(OUT / f"dire-{x['cible']}-aide-{nom}.png"))
            if x["kind"] == "chasse":
                for i in range(3): page.locator('.stage [data-c="oi"]:not(.trouve)').first.click(); page.wait_for_timeout(180)
            elif x["kind"] == "composer":
                for i in range(1, len(it["motSons"]["gp"])): page.locator(f'.sn-tuile[data-c="{it["motSons"]["gp"][i]}"]:not(.used)').first.click(); page.wait_for_timeout(120)
            else: page.click(f'.stage [data-t="{x["cible"]}"]')
            suivant(page, n, f"aides-{x['kind']}")
        check(not pb, f"les aides ({nom}) : rien ne sort de l'écran, rien ne passe sur les points ni sur les boutons{(' ; ' + str(pb[:6])) if pb else ''}")
        ctx.close()

    # ---------- D'un jour à l'autre : le son semble acquis, le parent décide ----------
    d = donnees(profil(k=0, sons={g: {"vu": 1, "montre": 1} for g in "aio"}))
    for j in (0, 1):
        ctx, page, cdp = contexte(browser, d, [{"kind": "montrer", "cible": "a"}, {"kind": "dire", "cible": "a"}], jours=j, exercices=2)
        vers_les_sons(page)
        for n in (1, 2): attendre(page, n); page.wait_for_timeout(200); page.click('.stage [data-t="a"]'); suivant(page, n, f"jour-{j}")
        d = stockees(page); d["profiles"][0]["restUntil"] = None; ctx.close()
    check(len(d["profiles"][0]["sons"]["a"]["jours"]) == 2, "le a montré et retrouvé sans aide deux jours différents")
    ctx, page, cdp = contexte(browser, d, jours=1)
    ouvrir_parent(page)
    note = page.locator("[data-son-propose]").first
    check(note.count() == 1 and "Le son « a » semble acquis" in note.inner_text(), "l'espace parent propose d'ajouter le son a")
    check(page.locator('[data-son="a"]').get_attribute("data-etat") == "acquis" and page.locator('[data-son="i"]').get_attribute("data-etat") == "montre", "la carte des sons montre où en est chacun")
    page.screenshot(path=str(OUT / "parent-sons.png")); auditer(page, "l'espace parent, les sons")
    page.locator('[data-son="i"]').click(); page.wait_for_timeout(150)
    check(dits(page)[-1:] == ["i."], "toucher un son le fait entendre")
    note.locator("button", has_text="Pas encore").click(); page.wait_for_timeout(200)
    check(page.locator("[data-son-propose]").count() == 0 and stockees(page)["profiles"][0]["knownK"] == 0, "« Pas encore » : rien ne change, la proposition s'en va")
    d = stockees(page); s = d["profiles"][0]["sons"]; s["a"].pop("refus", None); s["i"]["jours"] = list(s["a"]["jours"]); ctx.close() # le son suivant est prêt lui aussi
    ctx, page, cdp = contexte(browser, d, jours=1); ouvrir_parent(page)
    page.locator('.p-tab:has-text("Réglages")').click(); page.wait_for_timeout(200)
    page.evaluate("() => { for (let i = 0; i < 2; i++) Array.from(document.querySelectorAll('[data-son-propose] button')).find((b) => b.textContent === 'Ajouter').click(); }"); page.wait_for_timeout(200)
    check(stockees(page)["profiles"][0]["knownK"] == 1, "« Ajouter » (Réglages › Lecture), appuyé deux fois de suite : un son connu de plus, un seul")
    check(page.locator("[data-son-propose]").get_attribute("data-son-propose") == "i", "puis l'appli propose le suivant")
    ctx.close()

    # ---------- Premiers pas ----------
    # au tout premier lancement : l'écran « Tout est prêt » annonce la durée de séance de cet enfant
    ctx = browser.new_context(viewport=PAYSAGE, device_scale_factor=1, has_touch=True); page = ctx.new_page(); page.goto(PAGE.as_uri())
    page.locator(".pbtn", has_text="Commencer").click()
    for d in "12341234": page.click(f'.pin button:text-is("{d}")'); page.wait_for_timeout(60)
    page.locator('select[aria-label="Âge en années"]').select_option("3"); page.locator('input[aria-label="Prénom"]').fill("Nina")
    page.locator(".pbtn", has_text="Créer le profil").click(); page.wait_for_timeout(200)
    check("Une séance dure 8 minutes" in page.locator(".setup").inner_text(), "premier lancement, Premiers pas : « Une séance dure 8 minutes »")
    ctx.close()

    ctx, page, cdp = contexte(browser, donnees(profil(k=20)), exercices=0)
    ouvrir_parent(page)
    page.locator('.p-tab:has-text("Profils")').click(); page.locator(".pbtn", has_text="Ajouter un enfant").click()
    actif = lambda: page.locator('.field:has([data-parcours-texte]) .opt.on').inner_text()
    check(actif() == "Explorateur", "à l'âge par défaut du formulaire : « Explorateur »")
    page.locator('select[aria-label="Âge en années"]').select_option("3"); page.wait_for_timeout(100)
    check(actif().startswith("Premiers pas"), "avant 4 ans : « Premiers pas » est proposé")
    page.locator('.field:has([data-parcours-texte]) .opt', has_text="Explorateur").click()
    page.locator('select[aria-label="Mois en plus"]').select_option("2"); page.wait_for_timeout(100)
    check(actif() == "Explorateur", "le choix du parent reste, même si l'âge change ensuite")
    page.locator('.field:has-text("sans se tromper") .opt', has_text="10").first.click()
    page.locator('.field:has([data-parcours-texte]) .opt', has_text="Premiers pas").click(); page.wait_for_timeout(100)
    lecture = page.locator('.field:has-text("En lecture") .opt.on').inner_text()
    check(page.locator('.field:has-text("sans se tromper") .opt.on').inner_text() == "10" and lecture == "Ne lit pas encore", f"en changeant de parcours : un repère choisi à la main reste, les autres suivent ({lecture})")
    page.locator('input[aria-label="Prénom"]').fill("Nina"); page.screenshot(path=str(OUT / "parent-creation.png")); auditer(page, "la création d'un profil")
    page.locator(".pbtn", has_text="Créer le profil").click(); page.wait_for_timeout(300)
    nina = stockees(page)["profiles"][1]
    check(nina.get("parcours") == "premiers" and nina.get("minutes") == 8 and nina.get("attendreConsigne") is True, "le profil créé : Premiers pas, huit minutes, répondre après la question")
    d = stockees(page); ctx.close()
    ctx, page, cdp = contexte(browser, d, exercices=0)
    page.click('.kid:has-text("Nina")'); page.wait_for_timeout(500)
    etapes = []
    page.click(".bigbtn"); page.wait_for_timeout(500)
    for k in range(3):
        etapes.append(page.locator(".depart h1").inner_text()); page.click(".bigbtn"); page.wait_for_timeout(300)
        for _ in range(3):
            n = page.evaluate("() => window.__archipelTest.n")
            page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.depart')", arg=0 if n == 0 else n - 1, timeout=15000)
            page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500)
            it = page.evaluate("() => JSON.parse(JSON.stringify(window.__archipelTest.item))"); n = page.evaluate("() => window.__archipelTest.n")
            if it["kind"] == "frappe":
                for _i in range(it["target"]): page.locator(".drum").click(); page.wait_for_timeout(140)
                page.locator(".stage .round, .stage [aria-label*='fini'], .stage [aria-label*='erminé']").last.click()
            elif it["kind"] == "voir": page.locator(".stage .choices button").nth(it["choices"].index(it["n"])).click()
            else: page.click(f'.stage [data-t="{it["target"]}"]')
            page.wait_for_function("(n) => window.__archipelTest.n > n || document.querySelector('.depart')", arg=n, timeout=20000); page.wait_for_timeout(200)
    check(etapes == ["Basile a besoin d'aide à son marché.", "Mona veut jouer avec les mots.", "Rico a mélangé toutes ses formes."], f"le petit départ : compter, écouter, les formes ({etapes})")
    page.wait_for_selector(".depart .sticker-big", timeout=10000); page.wait_for_timeout(600); page.click(".bigbtn")
    page.wait_for_selector(".mapwrap"); page.wait_for_timeout(700); page.screenshot(path=str(OUT / "premiers-pas-carte.png"))
    dorment = page.evaluate("() => Array.from(document.querySelectorAll('.ile-carte.sleep')).map((e) => e.dataset.isl).sort()")
    check(dorment == ["decouvertes", "port"], f"sur la carte, le Port et les Découvertes dorment ({dorment})")
    page.click('[data-isl="mots"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    lieux = page.evaluate("() => Array.from(document.querySelectorAll('.a-pastille[data-act]')).map((e) => e.dataset.act).sort()")
    check(lieux == ["chants", "sons"], f"sur l'île des Mots : les sons et les chants seulement ({lieux})")
    page.screenshot(path=str(OUT / "premiers-pas-mots.png")); auditer(page, "l'île des Mots, Premiers pas")
    page.evaluate("() => document.querySelectorAll('img.ile-lieu').forEach((x) => x.dataset.lieu || x.click())"); page.wait_for_timeout(300)
    check(page.locator(".ile-ecran").count() == 1, "les autres lieux de l'île restent un décor : rien ne s'ouvre")
    page.click('[aria-label="Retour à la carte"]'); page.wait_for_selector(".mapwrap"); page.wait_for_timeout(600)
    page.click('[data-isl="port"]', force=True); page.wait_for_timeout(300)
    check(dits(page)[-1] == "Le Port des Voyages dort encore. Il se réveillera bientôt !" and page.locator(".mapwrap").count() == 1, "le Port dort : Plume le dit, et la carte reste")
    page.click('[data-isl="enigmes"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900); page.click('.a-pastille[data-act="formes"]')
    page.wait_for_selector(".stage [data-t]", timeout=15000); page.wait_for_timeout(300)
    check(page.locator(".stage [data-t]").count() == 2, "les formes : deux réponses au début"); page.screenshot(path=str(OUT / "premiers-pas-formes.png"))
    d = stockees(page); ctx.close()
    # retour à « Explorateur » : tout se réveille, les progrès restent
    ctx, page, cdp = contexte(browser, d, exercices=0); ouvrir_parent(page)
    page.locator('.p-tab:has-text("Profils")').click(); page.locator('.p-item:has-text("Nina") .pbtn', has_text="Modifier").click(); page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "parent-modifier.png"))
    page.locator('.sheet .field:has([data-parcours-texte]) .opt', has_text="Explorateur").click(); page.locator(".sheet .pbtn", has_text="Enregistrer").click(); page.wait_for_timeout(300)
    n2 = stockees(page)["profiles"][1]
    check("parcours" not in n2 and n2.get("minutes") == 8 and len(n2["log"]) == len(d["profiles"][1]["log"]) and n2["stickers"] == d["profiles"][1]["stickers"], "le parent repasse en « Explorateur » : les progrès restent, la durée choisie aussi")
    page.locator(".pbtn", has_text="Retour au jeu").click(); page.wait_for_timeout(500); page.click('.kid:has-text("Nina")'); page.wait_for_selector(".mapwrap"); page.wait_for_timeout(400)
    check(page.locator(".ile-carte.sleep").count() == 0, "toutes les îles se réveillent")
    ctx.close()

    # ---------- Le studio voix, par enfant ----------
    ctx, page, cdp = contexte(browser, donnees(profil(), profil("p2", "Nina")), exercices=0)
    page.evaluate("""() => { const flux = { getTracks: () => [{ stop() {} }] };
      Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => flux } });
      window.MediaRecorder = class { constructor() { this.state = 'inactive'; this.mimeType = 'audio/webm'; } static isTypeSupported() { return true; }
        start() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.ondataavailable({ data: new Blob(['x'], { type: 'audio/webm' }) }); this.onstop(); } }; }""")
    ouvrir_parent(page); page.locator('.p-tab:has-text("Studio voix")').click(); page.wait_for_timeout(200)
    page.locator('.opt', has_text="Nina").click(); page.wait_for_timeout(200)
    b = page.locator(".p-item .pbtn", has_text="Enregistrer").nth(1); b.click(); page.wait_for_timeout(200); page.locator(".p-item .pbtn", has_text="Arrêter").click(); page.wait_for_timeout(400)
    cles = page.evaluate("() => [localStorage.getItem('archipel2.voix'), Object.keys(JSON.parse(localStorage.getItem('archipel2.voix.p2') || '{}'))]")
    check(cles[1] == ["bravo"] and not json.loads(cles[0] or "{}"), f"un enregistrement pour un seul enfant, sans toucher aux communs ({cles})")
    page.screenshot(path=str(OUT / "parent-studio.png")); auditer(page, "le studio voix")
    page.locator('.p-tab:has-text("Profils")').click(); page.locator('.p-item:has-text("Nina") .pbtn', has_text="Supprimer").click(); page.wait_for_timeout(200)
    page.locator(".sheet .pbtn, .modal .pbtn, .overlay .pbtn", has_text="Supprimer").last.click(); page.wait_for_timeout(300)
    check(len(stockees(page)["profiles"]) == 1 and page.evaluate("() => localStorage.getItem('archipel2.voix.p2')") is None, "supprimer un profil efface aussi les enregistrements faits pour cet enfant")
    ctx.close(); browser.close()

print()
if errors:
    print(f"{len(errors)} problème(s) :"); [print(" -", e) for e in errors]; sys.exit(1)
print("Les sons de Mona et Premiers pas : tout va bien.")
