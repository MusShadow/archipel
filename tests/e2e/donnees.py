"""Test de bout en bout (livraison 5, validation finale) : les données de l'enfant ne se perdent pas.
- Sauvegarder : « Copier la sauvegarde » donne un texte qui contient les profils, les progrès, les réglages et les
  histoires, mais ni la clé API ni les dessins.
- Restaurer, sur un autre appareil (un navigateur neuf) : le texte collé remplace les données après confirmation ; les
  progrès reviennent à l'identique (niveaux, gommettes, histoires, mémoire des mots lus, réglage d'écoute), et l'enfant
  rejoue tout de suite là où il en était.
- Un texte abîmé, ou sans profil, est refusé avec un message, sans rien changer ; « Annuler » ne change rien non plus.
- Reprendre la première version : une sauvegarde de la v1 collée ici est reprise ; et quand la v1 est sur le même
  appareil, la carte « Reprendre la première version » reprend ses progrès sans jamais modifier ceux de la v1.
- Dès le premier lancement (« J'ai une sauvegarde ») : la sauvegarde collée est reprise sans créer de profil pour rien ;
  un texte abîmé est refusé ; une sauvegarde sans code parent fait d'abord choisir le code, et rien n'est gardé avant.
- Avant de remplacer : les dates de la dernière séance des deux côtés ; une sauvegarde plus ancienne que l'appareil
  met en garde (les séances depuis seraient perdues).
- Tout effacer : demande une confirmation, puis ramène au premier lancement ; efface aussi les dessins, les
  enregistrements du parent et la clé des histoires, jamais la première version.

Usage : python3 tests/e2e/donnees.py [dist/index.html]
"""
import os, sys, json, time, copy
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
JOUR = 86400000

def histoire(i):
    return {"id": f"h{i}", "t": now - i * JOUR, "titre": f"La baleine et la lune {i}", "phrases": ["La baleine nage.", "La lune brille."],
            "question": {"texte": "Qui nage ?", "choix": ["la baleine", "la lune", "le lama"], "bonne": 0}, "k": 18, "emoji": "🐳",
            "images": ["🐳", "🌙"], "theme": "la mer", "heros": "baleine", "lu": 1}

def profil(pid, nom, mois, riche):
    p = {"id": pid, "name": nom, "ageMonths": mois, "color": "#FFC145", "createdAt": now - 40 * JOUR, "knownK": 25 if riche else 3,
         "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": []}
    if riche:
        p["stairs"] = {"lis": {"level": 3, "up": 1, "down": 0}, "volcan": {"level": 2, "up": 0, "down": 0}, "theatre": {"level": 4, "up": 0, "down": 1}}
        p["stickers"] = [{"t": now - i * JOUR, "kind": "lis", "reason": "Tu as lu toute une phrase !"} for i in range(5)]
        p["sessions"] = [{"start": now - i * JOUR, "end": now - i * JOUR + 600000, "minutes": {"mots": 10}, "activities": ["lis"]} for i in range(1, 6)]
        p["stories"] = [histoire(1), histoire(2)]
        p["goals"] = ["LECTURE.SYLLABES"]
        p["vus"] = {"lis": {"moto": now - JOUR, "lit": now - 2 * JOUR}}
        p["attendreConsigne"] = True
    else:
        p["stairs"] = {}
    return p

DONNEES = {"version": 1, "pin": "1234", "activeId": "p1",
           "settings": {"sessionMinutes": 20, "accompanied": True, "voiceURI": None, "rate": 0.85, "sessionsPerWeek": 4, "voix": "appareil"},
           "profiles": [profil("p1", "Lou", 54, True), profil("p2", "Élio", 38, False)]}
NEUF = {"version": 1, "pin": "2468", "activeId": "q1",
        "settings": {"sessionMinutes": 12, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
        "profiles": [profil("q1", "Essai", 60, False)]}
# Une sauvegarde de la première version : même forme, sans les champs ajoutés par la v2.
V1 = copy.deepcopy(DONNEES)
for p in V1["profiles"]:
    for k in ("vus", "attendreConsigne", "avatar", "ilesPresentees"): p.pop(k, None)

INIT = """
(() => {
  const d = %s, v1 = %s;
  if (d && !localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', JSON.stringify(d));
  // une clé API sur l'appareil qui sauvegarde (elle ne doit pas partir dans la sauvegarde)
  if (d && d.pin === '1234' && !localStorage.getItem('archipel2.cleapi')) localStorage.setItem('archipel2.cleapi', 'sk-ant-essai-cle');
  if (v1 && !localStorage.getItem('archipel.v1')) localStorage.setItem('archipel.v1', JSON.stringify(v1));
  window.__dureeVoix = 50;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: 3, graine: 5, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
errors = []

def check(cond, msg):
    if not cond: errors.append(msg)
    return cond

def ouvrir(browser, d, v1=None):
    ctx = browser.new_context(viewport={"width": 1180, "height": 820}, device_scale_factor=1)
    page = ctx.new_page()
    page.add_init_script(INIT % (json.dumps(d), json.dumps(v1)))
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(600)
    return ctx, page

def parent(page, pin):
    page.wait_for_timeout(500)
    box = page.locator(".lockbtn").bounding_box()
    page.mouse.move(box["x"] + 20, box["y"] + 20)
    page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
    for c in pin: page.click(f'.pin button:text-is("{c}")')
    page.wait_for_timeout(400)
    check(page.locator("text=Espace parent").count() > 0, "l'espace parent ne s'ouvre pas")

def onglet(page, nom):
    page.click(f'.p-tab:text-is("{nom}")'); page.wait_for_timeout(250)

def stockees(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('archipel2.donnees'))")

def coller(page, texte):
    page.fill('textarea[aria-label="Sauvegarde à importer"]', texte)
    page.click('button:text-is("Restaurer cette sauvegarde")'); page.wait_for_timeout(300)

def essentiel(d):
    """Ce qui doit revenir à l'identique (sans les champs que l'appli complète elle-même)."""
    out = {"pin": d.get("pin"), "settings": {k: d["settings"].get(k) for k in ("sessionMinutes", "rate", "sessionsPerWeek", "voix", "accompanied")}, "profiles": []}
    for p in d["profiles"]:
        e = {k: p.get(k) for k in ("id", "name", "ageMonths", "knownK", "stairs", "stickers", "sessions", "stories", "goals")}
        e["vus"] = p.get("vus") or {}
        e["attendreConsigne"] = bool(p.get("attendreConsigne"))
        out["profiles"].append(e)
    return out

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])

    # ---- 1. Sauvegarder ----
    ctx, page = ouvrir(browser, DONNEES)
    parent(page, "1234")
    onglet(page, "Données")
    # un dessin gardé sur l'appareil : il ne doit pas partir dans la sauvegarde
    page.evaluate("() => localStorage.setItem('archipel2.dessins.p1', JSON.stringify([{ id: 'd1', t: Date.now(), svg: '<svg>DESSIN-MARQUEUR</svg>' }]))")
    check(page.locator("text=Aucune copie pour l'instant").count() == 1, "la carte Sauvegarder ne dit pas qu'aucune copie n'a été faite")
    page.click('button:text-is("Copier la sauvegarde")'); page.wait_for_timeout(300)
    check(page.locator("[data-derniere-copie]").inner_text().startswith("Dernière copie : aujourd'hui"), "la date de la dernière copie n'est pas notée")
    check(page.evaluate("() => !!localStorage.getItem('archipel2.copie')"), "la date de la dernière copie n'est pas gardée")
    texte = page.input_value('textarea[aria-label="Sauvegarde au format texte"]')
    sauvegarde = json.loads(texte)
    check(essentiel(sauvegarde) == essentiel(stockees(page)), "la sauvegarde n'est pas ce qui est gardé sur l'appareil")
    check([p["name"] for p in sauvegarde["profiles"]] == ["Lou", "Élio"], "la sauvegarde n'a pas les deux profils")
    check(len(sauvegarde["profiles"][0]["stories"]) == 2 and len(sauvegarde["profiles"][0]["stickers"]) == 5, "histoires ou gommettes absentes de la sauvegarde")
    check("sk-ant" not in texte, "la clé API est dans la sauvegarde")
    check("DESSIN-MARQUEUR" not in texte and "archipel2.dessins" not in texte and "data:image" not in texte, "des dessins sont dans la sauvegarde")
    ctx.close()

    # ---- 2. Restaurer sur un appareil neuf ----
    ctx, page = ouvrir(browser, NEUF)
    avant = stockees(page)
    parent(page, "2468")
    onglet(page, "Données")
    coller(page, "{ ceci n'est pas une sauvegarde")
    check(page.locator("text=Ce texte n'est pas une sauvegarde Archipel valide.").count() == 1, "un texte abîmé n'est pas refusé avec un message")
    coller(page, json.dumps({"version": 1, "profiles": []}))
    check(page.locator("text=Aucun profil trouvé dans cette sauvegarde.").count() == 1, "une sauvegarde sans profil n'est pas refusée")
    check(stockees(page) == avant, "un refus a changé les données")
    coller(page, texte)
    check(page.locator("text=/contient 2 profils : Lou, Élio/").count() == 1, "la confirmation ne nomme pas les profils de la sauvegarde")
    dates = page.locator("[data-dates]").inner_text() if page.locator("[data-dates]").count() else ""
    check("dans la sauvegarde" in dates and "aucune sur cet appareil" in dates, f"la confirmation ne compare pas les dates ({dates})")
    check(page.locator("[data-plus-ancienne]").count() == 0, "une mise en garde s'affiche alors que l'appareil n'a aucune séance")
    page.click('button:text-is("Annuler")'); page.wait_for_timeout(200)
    check(stockees(page) == avant, "« Annuler » a changé les données")
    coller(page, texte)
    page.click('button:text-is("Remplacer")'); page.wait_for_timeout(400)
    apres = stockees(page)
    attendu = essentiel(sauvegarde)
    check(essentiel(apres) == attendu, f"la restauration n'est pas fidèle : {json.dumps(essentiel(apres))[:300]}")
    check(apres["pin"] == "1234", "le code parent de la sauvegarde n'est pas repris")
    # les réglages de la voix s'appliquent tout de suite, sans relancer l'appli
    voix = page.evaluate("() => ({ mode: window.__archipelVoix.speech.mode, rate: window.__archipelVoix.speech.rate })")
    check(voix == {"mode": "appareil", "rate": 0.85}, f"les réglages de voix restaurés ne s'appliquent pas tout de suite ({voix})")
    check(page.evaluate("() => localStorage.getItem('archipel2.cleapi')") is None, "une clé API est apparue")
    # l'enfant rejoue tout de suite là où il en était
    page.click('button:text-is("Retour au jeu")'); page.wait_for_timeout(900)
    check(page.locator('.kid:has-text("Lou")').count() == 1 and page.locator('.kid:has-text("Élio")').count() == 1, "les enfants restaurés ne sont pas sur l'accueil")
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(700)
    page.click('[data-isl="mots"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="lis"]')
    try: page.wait_for_function("() => window.__archipelTest.n >= 1 && document.querySelector('.stage [data-t]')", timeout=15000)
    except Exception: check(False, "après la restauration, « Lis et trouve » ne s'ouvre pas")
    ctx.close()

    # ---- 2 bis. Une sauvegarde plus ancienne que ce qui est sur l'appareil : mise en garde ----
    vieille = copy.deepcopy(DONNEES)
    for p_ in vieille["profiles"]:
        for x in p_.get("sessions", []): x["start"] -= 30 * 86400000; x["end"] -= 30 * 86400000
        for x in p_.get("log", []): x["t"] -= 30 * 86400000
    ctx, page = ouvrir(browser, DONNEES)
    parent(page, "1234"); onglet(page, "Données")
    avant = stockees(page)
    coller(page, json.dumps(vieille))
    check(page.locator("[data-plus-ancienne]").count() == 1 and page.locator("text=/plus récent/").count() >= 1, "une sauvegarde plus ancienne ne met pas en garde")
    page.click('button:text-is("Annuler")'); page.wait_for_timeout(200)
    check(stockees(page) == avant, "« Annuler » après la mise en garde a changé les données")
    ctx.close()

    # ---- 3. Reprendre la première version ----
    # a) une sauvegarde de la v1, collée
    ctx, page = ouvrir(browser, NEUF)
    parent(page, "2468"); onglet(page, "Données")
    coller(page, json.dumps(V1))
    page.click('button:text-is("Remplacer")'); page.wait_for_timeout(400)
    d = stockees(page)
    check([p["name"] for p in d["profiles"]] == ["Lou", "Élio"], "une sauvegarde de la v1 n'est pas reprise")
    check(d["profiles"][0]["stairs"]["lis"]["level"] == 3 and len(d["profiles"][0]["stories"]) == 2, "les progrès de la v1 ne sont pas repris à l'identique")
    ctx.close()
    # b) la v1 sur le même appareil : la carte « Reprendre la première version »
    ctx, page = ouvrir(browser, NEUF, V1)
    v1_avant = page.evaluate("() => localStorage.getItem('archipel.v1')")
    parent(page, "2468"); onglet(page, "Données")
    check(page.locator("text=Reprendre la première version").count() == 1, "la carte de reprise de la v1 n'apparaît pas")
    check(page.locator("text=/avec 2 profils : Lou, Élio/").count() >= 1, "la carte de reprise ne nomme pas les profils de la v1")
    page.click('button:text-is("Reprendre ces progrès")'); page.wait_for_timeout(200)
    page.click('button:text-is("Remplacer")'); page.wait_for_timeout(400)
    d = stockees(page)
    check([p["name"] for p in d["profiles"]] == ["Lou", "Élio"], "la reprise de la v1 n'a pas eu lieu")
    check(page.evaluate("() => localStorage.getItem('archipel.v1')") == v1_avant, "la reprise a modifié les données de la v1")
    ctx.close()

    # ---- 4. Dès le premier lancement : « J'ai une sauvegarde » ----
    ctx, page = ouvrir(browser, None)
    check(page.locator("text=Bienvenue dans Archipel").count() == 1, "le premier lancement n'affiche pas la bienvenue")
    page.click('[data-reprendre]'); page.wait_for_timeout(200)
    coller(page, "pas une sauvegarde")
    check(page.locator("text=Ce texte n'est pas une sauvegarde Archipel valide.").count() == 1, "premier lancement : un texte abîmé n'est pas refusé")
    check(page.evaluate("() => localStorage.getItem('archipel2.donnees')") in (None, "null") or not stockees(page)["profiles"], "premier lancement : un refus a gardé des données")
    coller(page, json.dumps(V1))
    check(page.locator("text=Tout est prêt !").count() == 1 and page.locator("text=/Lou et Élio sont repris/").count() == 1, "premier lancement : la reprise ne dit pas quels progrès sont repris")
    d = stockees(page)
    check([p["name"] for p in d["profiles"]] == ["Lou", "Élio"] and d["pin"] == "1234", "premier lancement : la sauvegarde n'est pas reprise (profils ou code parent)")
    check(d["profiles"][0]["stairs"]["lis"]["level"] == 3, "premier lancement : les progrès ne sont pas repris à l'identique")
    page.click('button:text-is("C\'est parti !")'); page.wait_for_timeout(900)
    check(page.locator('.kid:has-text("Lou")').count() == 1 and page.locator('.kid:has-text("Élio")').count() == 1, "premier lancement : les enfants repris ne sont pas sur l'accueil")
    ctx.close()
    # une sauvegarde sans code parent : le code d'abord, puis la reprise
    sans_code = copy.deepcopy(V1); sans_code["pin"] = None
    ctx, page = ouvrir(browser, None)
    page.click('[data-reprendre]'); page.wait_for_timeout(200)
    coller(page, json.dumps(sans_code))
    check(page.locator("text=Choisissez un code parent").count() == 1, "sans code parent : le code n'est pas demandé")
    check(not (page.evaluate("() => localStorage.getItem('archipel2.donnees')") or "").count("Lou"), "sans code parent : la sauvegarde est gardée avant le choix du code")
    for _ in range(2):
        for c in "9753": page.click(f'.pin button:text-is("{c}")')
        page.wait_for_timeout(300)
    d = stockees(page)
    check(d["pin"] == "9753" and [p["name"] for p in d["profiles"]] == ["Lou", "Élio"], "sans code parent : la reprise n'a pas eu lieu avec le nouveau code")
    check(page.locator("text=Tout est prêt !").count() == 1, "sans code parent : la fin de la reprise ne s'affiche pas")
    ctx.close()

    # la première version sur le même appareil (Safari, ordinateur) : sa reprise vient en premier, d'un appui
    ctx, page = ouvrir(browser, None, V1)
    page.click('[data-reprendre]'); page.wait_for_timeout(200)
    check(page.locator("text=La première version est aussi utilisée sur cet appareil").count() == 1, "premier lancement : la première version présente n'est pas proposée")
    page.click('button:text-is("Reprendre ces progrès")'); page.wait_for_timeout(300)
    check(page.locator("text=Tout est prêt !").count() == 1 and page.locator("text=/Le code parent est celui de la sauvegarde/").count() == 1, "premier lancement : la reprise de la v1 ne dit pas que le code est celui de la sauvegarde")
    check([p_["name"] for p_ in stockees(page)["profiles"]] == ["Lou", "Élio"], "premier lancement : les progrès de la v1 ne sont pas repris")
    check(json.loads(page.evaluate("() => localStorage.getItem('archipel.v1')")) == V1, "premier lancement : la première version a été modifiée")
    ctx.close()
    # « Annuler » au moment de choisir le code : rien n'est gardé, retour à la bienvenue
    ctx, page = ouvrir(browser, None)
    page.click('[data-reprendre]'); page.wait_for_timeout(200)
    coller(page, json.dumps(sans_code))
    page.click('.pin button[aria-label="Annuler"]'); page.wait_for_timeout(300)
    check(page.locator("text=Bienvenue dans Archipel").count() == 1, "sans code parent : « Annuler » ne ramène pas à la bienvenue")
    d = stockees(page) or {"profiles": []}
    check(not d["profiles"], "sans code parent : « Annuler » a gardé la sauvegarde")
    ctx.close()

    # ---- 5. Tout effacer ----
    ctx, page = ouvrir(browser, DONNEES, V1)
    # sur l'appareil : un dessin, un enregistrement du parent, la clé des histoires (posée par le script d'essai)
    page.evaluate("""() => { localStorage.setItem('archipel2.dessins.p1', JSON.stringify([{ id: 'd1', t: Date.now(), svg: '<svg/>' }]));
      localStorage.setItem('archipel2.voix', JSON.stringify({ debut: 'data:audio/mp4;base64,AAAA' })); }""")
    parent(page, "1234"); onglet(page, "Données")
    page.click('button:text-is("Tout effacer")'); page.wait_for_timeout(200)
    check(page.locator("text=Cette action est définitive.").count() == 1, "« Tout effacer » ne demande pas de confirmation")
    page.click('button:text-is("Annuler")'); page.wait_for_timeout(200)
    check(len(stockees(page)["profiles"]) == 2, "« Annuler » a effacé les données")
    page.click('button:text-is("Tout effacer")'); page.wait_for_timeout(200)
    page.click('button:text-is("Oui, tout effacer")'); page.wait_for_timeout(700)
    check(len(stockees(page)["profiles"]) == 0, "« Tout effacer » n'a pas effacé les profils")
    check(page.locator(".kid").count() == 0, "après « Tout effacer », l'accueil montre encore des enfants")
    restes = page.evaluate("() => Object.keys(localStorage).filter((k) => k.startsWith('archipel2.') && k !== 'archipel2.donnees')")
    check(not restes, f"« Tout effacer » a laissé {restes}")
    check(json.loads(page.evaluate("() => localStorage.getItem('archipel.v1')")) == V1, "« Tout effacer » a touché à la première version")
    ctx.close()
    browser.close()

print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
