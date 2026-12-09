"""Test de bout en bout (livraison 5, validation finale) : l'espace parent en entier, et rien qui sorte de l'appareil.
- Le code : un mauvais code n'ouvre pas l'espace parent ; le bon l'ouvre.
- Suivi : chaque enfant a son suivi.
- Profils : ajouter un enfant (il apparaît sur l'accueil), le modifier, annuler, le supprimer après confirmation.
- Réglages : durée des séances et repère par semaine gardés ; « Masquer » les astuces les retire des activités ; la voix
  de Plume (pack enregistré ou voix de l'iPad) gardée.
- Histoires sur mesure (réponse du service simulée) : la demande ne contient ni le prénom ni l'âge d'un enfant, la clé
  ne part que dans l'en-tête prévu ; l'histoire validée arrive dans la bibliothèque de l'enfant, sur l'île des Mots.
- Confidentialité : pendant tout le parcours (accueil, carte, île, activité, espace parent), aucune requête ne quitte
  l'appareil, sauf la demande d'histoire, faite à la demande du parent.

Usage : python3 tests/e2e/parent.py [dist/index.html]
"""
import os, sys, json, time
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)

def profil(pid, nom, mois):
    return {"id": pid, "name": nom, "ageMonths": mois, "color": "#FFC145", "createdAt": now - 30 * 86400000, "knownK": 20,
            "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [],
            "stairs": {"lis": {"level": 2, "up": 0, "down": 0}}}

DONNEES = {"version": 1, "pin": "1234", "activeId": "p1",
           "settings": {"sessionMinutes": 12, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
           "profiles": [profil("p1", "Lou", 54), profil("p2", "Élio", 38)]}
INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = 50;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: 3, graine: 5, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
HISTOIRE = {"titre": "Le lama et la lune", "emoji": "🦙", "phrases": ["Le lama a une pomme.", "Il va sur la colline.", "La lune est là."],
            "images": ["🦙", "🍎", "🌙"], "question": {"texte": "Qui va sur la colline ?", "choix": ["le lama", "la lune", "la pomme"], "bonne": 0}}
errors, requetes, demandes = [], [], []

def check(cond, msg):
    if not cond: errors.append(msg)
    return cond

def stockees(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('archipel2.donnees'))")

def appui_long(page):
    page.wait_for_timeout(500)
    box = page.locator(".lockbtn").bounding_box()
    page.mouse.move(box["x"] + 20, box["y"] + 20)
    page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()

def code(page, pin):
    for c in pin: page.click(f'.pin button:text-is("{c}")'); page.wait_for_timeout(40)
    page.wait_for_timeout(400)

def onglet(page, nom):
    page.click(f'.p-tab:text-is("{nom}")'); page.wait_for_timeout(250)

def api(route):
    demandes.append({"headers": route.request.headers, "body": route.request.post_data or ""})
    reponse = {"content": [{"type": "text", "text": json.dumps(HISTOIRE, ensure_ascii=False)}]}
    route.fulfill(status=200, content_type="application/json", body=json.dumps(reponse))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
    ctx = browser.new_context(viewport={"width": 1180, "height": 820}, device_scale_factor=1)
    ctx.route("https://api.anthropic.com/**", api)
    page = ctx.new_page()
    page.add_init_script(INIT % json.dumps(json.dumps(DONNEES)))
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" and "polices/" not in m.text and "ERR_" not in m.text and "manifest" not in m.text and "icon-" not in m.text else None)
    page.on("request", lambda r: requetes.append(r.url))
    page.goto(PAGE.as_uri()); page.wait_for_timeout(600)

    # un tour côté enfant : accueil, carte, île, une activité (tout doit rester sur l'appareil)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(700)
    page.click('[data-isl="mots"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="lis"]'); page.wait_for_selector(".stage [data-t]")
    check(page.locator(".tip").first.evaluate("(e) => getComputedStyle(e).visibility") == "visible", "les astuces pour l'adulte ne sont pas affichées par défaut")
    page.click('[aria-label="Retour à la carte"]'); page.wait_for_timeout(900)
    page.goto(PAGE.as_uri()); page.wait_for_timeout(700)

    # ---- Le code ----
    appui_long(page); code(page, "9999")
    check(page.locator(".p-tabs").count() == 0, "un mauvais code ouvre l'espace parent")
    page.goto(PAGE.as_uri()); page.wait_for_timeout(700)
    appui_long(page); code(page, "1234")
    check(page.locator(".p-tabs").count() == 1, "le bon code n'ouvre pas l'espace parent")

    # ---- Suivi : un suivi par enfant ----
    check(page.locator(".p-wrap").inner_text().count("Lou") >= 1, "le suivi ne nomme pas l'enfant")
    page.click('.kidchip:has-text("Élio")'); page.wait_for_timeout(300)
    check(page.locator(".kidchip.on").inner_text().strip().startswith("Élio"), "le suivi ne passe pas à l'autre enfant")
    page.click('.kidchip:has-text("Lou")'); page.wait_for_timeout(300)

    # ---- Profils ----
    onglet(page, "Profils")
    page.click('button:text-is("Ajouter un enfant")'); page.wait_for_timeout(200)
    page.fill('.p-card input[aria-label="Prénom"]', "Nina")
    page.select_option('.p-card select[aria-label="Âge en années"]', "5")
    page.click('button:text-is("Créer le profil")'); page.wait_for_timeout(400)
    noms = [p["name"] for p in stockees(page)["profiles"]]
    check(noms == ["Lou", "Élio", "Nina"], f"le profil ajouté n'est pas gardé ({noms})")
    # il est sur l'accueil, avec les autres
    page.click('button:text-is("Retour au jeu")'); page.wait_for_timeout(800)
    check(page.locator('.kid:has-text("Nina")').count() == 1, "l'enfant ajouté n'est pas sur l'accueil")
    appui_long(page); code(page, "1234"); onglet(page, "Profils")
    nina = next(p for p in stockees(page)["profiles"] if p["name"] == "Nina")
    check(nina["ageMonths"] // 12 == 5, f"l'âge du profil ajouté n'est pas gardé ({nina['ageMonths']})")
    item = page.locator('.p-item:has(b:text-is("Nina"))')
    item.locator('button:text-is("Modifier")').click(); page.wait_for_timeout(200)
    page.fill('.sheet input[aria-label="Prénom"], .parent input[aria-label="Prénom"] >> nth=-1', "Nina B")
    page.locator('button:text-is("Annuler")').last.click(); page.wait_for_timeout(200)
    check(any(p["name"] == "Nina" for p in stockees(page)["profiles"]), "« Annuler » a modifié le profil")
    item.locator('button:text-is("Modifier")').click(); page.wait_for_timeout(200)
    page.locator('input[aria-label="Prénom"]').last.fill("Nina B")
    page.locator('button:text-is("Enregistrer")').last.click(); page.wait_for_timeout(300)
    check(any(p["name"] == "Nina B" for p in stockees(page)["profiles"]), "le profil modifié n'est pas gardé")
    page.locator('.p-item:has(b:text-is("Nina B")) button:text-is("Supprimer")').click(); page.wait_for_timeout(200)
    check(page.locator("text=Supprimer le profil de Nina B ?").count() == 1, "supprimer un profil ne demande pas de confirmation")
    page.locator('button:text-is("Annuler")').last.click(); page.wait_for_timeout(200)
    check(len(stockees(page)["profiles"]) == 3, "« Annuler » a supprimé le profil")
    page.locator('.p-item:has(b:text-is("Nina B")) button:text-is("Supprimer")').click(); page.wait_for_timeout(200)
    page.locator('.sheet button:text-is("Supprimer"), button.danger:text-is("Supprimer")').last.click(); page.wait_for_timeout(400)
    check([p["name"] for p in stockees(page)["profiles"]] == ["Lou", "Élio"], "le profil n'est pas supprimé")

    # ---- Réglages ----
    onglet(page, "Réglages")
    page.click('.opt:text-is("15 min")'); page.click('.opt:text-is("5")'); page.click('.opt:text-is("Masquer")'); page.wait_for_timeout(200)
    st = stockees(page)["settings"]
    check(st["sessionMinutes"] == 15 and st["sessionsPerWeek"] == 5 and st["accompanied"] is False, f"les réglages ne sont pas gardés ({st})")
    # la voix de Plume : gardée, et appliquée tout de suite (sans relancer l'appli)
    page.click('.opt:text-is("Naturelle")'); page.wait_for_timeout(200)
    check(stockees(page)["settings"]["voix"] == "naturelle" and page.evaluate("() => window.__archipelVoix.speech.mode") == "naturelle", "la voix « Naturelle » n'est pas gardée ou pas appliquée")
    page.click(".opt:text-is(\"De l'iPad\")"); page.wait_for_timeout(200)
    check(stockees(page)["settings"]["voix"] == "appareil" and page.evaluate("() => window.__archipelVoix.speech.mode") == "appareil", "la voix « De l'iPad » n'est pas gardée ou pas appliquée")

    # ---- Histoires sur mesure (service simulé) ----
    onglet(page, "Histoires")
    page.fill('input[type="password"]', "sk-ant-essai-cle"); page.click('button:text-is("Enregistrer")'); page.wait_for_timeout(200)
    page.click('[data-write="1"]')
    try: page.wait_for_selector('[data-validate="1"]', timeout=10000)
    except Exception: check(False, "la demande d'histoire n'aboutit pas")
    check(len(demandes) == 1, f"{len(demandes)} demandes d'histoire au lieu d'une")
    if demandes:
        corps = demandes[0]["body"]
        for nom in ("Lou", "Élio"):
            check(nom not in corps, f"le prénom « {nom} » part dans la demande d'histoire")
        check("54" not in corps and "4 ans et" not in corps, "l'âge de l'enfant part dans la demande d'histoire")
        check("sk-ant-essai-cle" not in corps and demandes[0]["headers"].get("x-api-key") == "sk-ant-essai-cle", "la clé ne part pas seulement dans l'en-tête prévu")
    page.click('[data-validate="1"]'); page.wait_for_timeout(300)
    histoires = stockees(page)["profiles"][0]["stories"]
    check(len(histoires) == 1 and histoires[0]["titre"] == HISTOIRE["titre"], "l'histoire validée n'est pas dans la bibliothèque de l'enfant")
    page.click('button:text-is("Retour au jeu")'); page.wait_for_timeout(900)

    # l'histoire est dans la bibliothèque de l'enfant, et les astuces sont masquées
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(700)
    page.click('[data-isl="mots"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="histoires"]'); page.wait_for_timeout(700)
    check(page.locator(f'[aria-label="{HISTOIRE["titre"]}"]').count() == 1, "l'histoire n'est pas dans la bibliothèque de l'île des Mots")
    page.goto(PAGE.as_uri()); page.wait_for_timeout(700)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(700)
    page.click('[data-isl="mots"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="lis"]'); page.wait_for_selector(".stage [data-t]")
    check(page.locator(".tip").first.evaluate("(e) => getComputedStyle(e).visibility") == "hidden", "« Masquer » n'a pas retiré les astuces des activités")

    # ---- Confidentialité : rien ne quitte l'appareil, sauf la demande d'histoire ----
    dehors = sorted({urlparse(u).netloc for u in requetes if not u.startswith(("file:", "data:", "blob:"))})
    check(dehors == ["api.anthropic.com"], f"des requêtes quittent l'appareil : {dehors}")
    check(not any("Lou" in u or "%C3%89lio" in u for u in requetes), "un prénom apparaît dans une adresse demandée")
    ctx.close(); browser.close()

print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
