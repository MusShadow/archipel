"""Test de bout en bout (validation finale de la livraison 6) : la voix naturelle, hors des activités.
Dans les activités, scripts/voix/parties.ts joue des milliers de parties au hasard. Ici, on visite tout le reste avec le
vrai pack de voix, et on relève chaque phrase que l'appli confie à la voix de l'appareil faute d'enregistrement
(speech.misses) : aucune ne doit rester, sauf le texte d'une histoire sur mesure, qu'aucun enregistrement ne peut connaître.
- l'accueil, la carte, chaque île (l'oreille, Plume, un lieu qui dort), le premier « grand départ » ;
- « Dessine pas à pas » : les douze dessins, avec des traits loin du modèle, les aides de Plume et une étape à moitié faite ;
- le miroir libre ; le drapeau de mon île (chaque forme, couleur et symbole) ;
- une histoire (ses pages, sa question, deux erreurs) ; le coin calme ; le carnet, page après page ; la fin de séance.
Les attentes durent cinq fois moins longtemps, et chaque clip s'arrête aussitôt : on vérifie qu'il existe et se lance.

Usage : python3 tests/e2e/voix_ecrans.py   (après bun run build ; sert dist/ sur http://localhost)
"""
import functools, http.server, json, os, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parents[2] / "dist"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
PORT = 8147
ILES = ["nombres", "mots", "port", "enigmes", "coeur", "atelier", "decouvertes", "ciel"]
DESSINS = ["soleil", "maison", "fleur", "arbre", "poisson", "chat", "bateau", "escargot", "lapin", "papillon", "voiture", "oiseau"]

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

serveur = http.server.ThreadingHTTPServer(("localhost", PORT), functools.partial(Muet, directory=str(DIST)))
threading.Thread(target=serveur.serve_forever, daemon=True).start()

now = int(time.time() * 1000)
HISTOIRE = {"id": "h1", "t": now - 86400000, "titre": "La baleine et la lune", "phrases": ["La baleine nage.", "La lune brille."],
            "question": {"texte": "Qui nage ?", "choix": ["la baleine", "la lune", "le lama"], "bonne": 0}, "k": 18, "emoji": "🐳", "images": ["🐳", "🌙"], "theme": "la mer", "heros": "baleine", "lu": 1}
MOTS_HISTOIRE = {"La baleine et la lune.", "La baleine nage.", "La lune brille.", "La", "baleine", "nage", "lune", "brille", "Qui nage ? la baleine, la lune, ou le lama ?"}

def donnees(niveau=1, depart=True, avec=True):
    gommettes = [{"t": now - k * 1000, "kind": "dessin", "ref": d, "reason": f"Celle-ci, c'est pour {u} que tu as dessiné, étape par étape."} for k, (d, u) in enumerate((("lapin", "un lapin"), ("maison", "une maison")))]
    p = {"id": "p1", "name": "Lou", "ageMonths": 50, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 0, "skills": {}, "log": [], "sessions": [], "goals": [],
         "flags": {c: {"seen": 3, "ok": 2, "last": now} for c in ("FR", "IT", "JP", "BR")} if avec else {}, "stickers": gommettes if avec else [], "departDone": depart,
         "stories": [HISTOIRE] if avec else [], "stairs": {"dessin": {"level": niveau, "up": 0, "down": 0}}}
    return {"version": 1, "pin": "1234", "activeId": "p1", "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "naturelle"}, "profiles": [p]}

INIT = """
(() => {
  const VITE = 5, st = window.setTimeout.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => st(f, (Number(ms) || 0) / VITE, ...a);
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__clips = 0; window.__appareil = [];
  window.__archipelTest = { polys: null, step: -1, ready: false, it: null, onItem(it, mod) { this.it = { ...it, mod }; }, onDrawStep(polys, id, i) { this.polys = polys; this.step = i; this.ready = false; }, onDrawReady() { this.ready = true; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {}, speak(u) { if (u.text.trim()) window.__appareil.push(u.text); st(() => u.onend && u.onend(), 5); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (quand = 0, ...a) { const long = this.buffer && this.buffer.duration > 0.01; if (long) window.__clips++; start.call(this, quand, ...a); if (long) try { this.stop(Math.max(quand, this.context.currentTime) + 0.03); } catch (e) {} };
})();
"""
erreurs, vus = [], []
def check(cond, msg):
    vus.append(msg)
    if not cond: erreurs.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)

# les phrases sans enregistrement, et celles que la voix de l'appareil a dites
def bilan(page, quoi, permis=frozenset()):
    r = page.evaluate("() => ({ m: window.__archipelVoix.speech.misses, a: window.__appareil, c: window.__clips })")
    sans = sorted({t for t in r["m"] + r["a"] if t not in permis})
    check(not sans and r["c"] > 0, f"{quoi} : {r['c']} clips joués, aucune phrase sans enregistrement{(' ; ' + str(sans)) if sans else ''}")

def ouvrir(browser, d, vp=None):
    ctx = browser.new_context(viewport=vp or {"width": 1180, "height": 820}, service_workers="block")
    page = ctx.new_page()
    page.add_init_script(INIT % json.dumps(json.dumps(d)))
    page.on("pageerror", lambda e: erreurs.append(f"pageerror : {e}"))
    page.goto(f"http://localhost:{PORT}/")
    page.wait_for_function("() => window.__archipelVoix && window.__archipelVoix.natural.state === 'prête'", timeout=30000)
    page.wait_for_selector(".kid"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(300)
    return ctx, page

def calme(page, ms=350): page.wait_for_timeout(ms)
def sans_garde(page):
    """Un nouvel écran ignore les appuis pendant 400 ms (le doigt qui se relève de l'écran d'avant)."""
    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(450)
def carte(page): page.wait_for_selector('[data-isl="atelier"]'); sans_garde(page)
def ile(page, i):
    page.click(f'[data-isl="{i}"]', force=True); page.wait_for_selector(".ile-ecran"); sans_garde(page)
def retour(page): page.click('[aria-label="Retour à la carte"]'); carte(page)

def point(page, x, y):
    b = page.locator(".board .ov").bounding_box()
    return b["x"] + x / 100 * b["width"], b["y"] + y / 100 * b["height"]
def trait(page, pts):
    page.mouse.move(*point(page, *pts[0])); page.mouse.down()
    for p in pts[1:] or [(pts[0][0] + 0.5, pts[0][1])]: page.mouse.move(*point(page, *p))
    page.mouse.up()

def dessiner(page, d, bavard):
    page.click(f'[data-draw="{d}"]'); page.wait_for_selector(".board")
    for n in range(14):
        page.wait_for_function("() => document.querySelector('[data-done]') || window.__archipelTest.ready", timeout=30000)
        if page.locator("[data-done]").count(): break
        polys = page.evaluate("() => window.__archipelTest.polys")
        if bavard and n == 1:
            page.click('[aria-label="Réécouter"]')
            for _ in range(3): trait(page, [(3, 97), (12, 98)]); calme(page, 120)  # trois traits trop loin : Plume remontre
            page.wait_for_function("() => window.__archipelTest.ready")
            page.click(".indice"); calme(page, 200); page.wait_for_function("() => document.querySelector('.board .guide') && window.__archipelTest.ready")
        page.evaluate("() => { window.__archipelTest.ready = false; }")
        for k, prim in enumerate(polys):
            if bavard and k == 1: calme(page, 900)  # une étape à moitié faite : « Continue… »
            for poly in prim: trait(page, [(x + 0.4, y - 0.4) for x, y in poly])
    calme(page, 300)
    if bavard: page.click(".palette .swatch >> nth=2"); page.mouse.click(*point(page, 50, 50))
    page.click("[data-done]"); calme(page, 300)
    if page.locator(".sticker-big").count(): page.click(".sticker-big"); calme(page, 500)

# la bonne réponse des petits jeux du départ : les paniers et les fruits du marché, le tambour ou la carte des chants, un drapeau ou un continent
REPONDRE = """() => {
  const it = window.__archipelTest.it, un = (s) => document.querySelector(`.stage ${s}`), toucher = (s, n = 1) => { for (let k = 0; k < n; k++) un(s)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
  if (!it || !un('*')) return;
  if (it.mod === 'marche') {
    if (un(`[data-n="${it.n}"]`)) return toucher(`[data-n="${it.n}"]`);
    const sacs = it.kind === 'preparer' ? Math.floor(it.n / 10) : 0;
    toucher('[data-ajout="sac"]', sacs); toucher('[data-ajout="fruit"]', it.n - 10 * sacs); return toucher(`[aria-label="C'est prêt"]`);
  }
  if (it.kind === 'frappe') { toucher('.drum', it.target); return toucher(`[aria-label="C'est prêt"]`); }
  if (it.kind === 'carte') return document.querySelectorAll('.stage [data-cont]').forEach((c) => c.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  toucher(it.mod === 'drapeau' ? `[data-code="${it.target}"]` : `[data-t="${it.target}"]`);
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--autoplay-policy=no-user-gesture-required"])

    # ---------- La carte et les îles ----------
    ctx, page = ouvrir(browser, donnees())
    page.click('.kid:has-text("Lou")'); carte(page)
    page.dispatch_event("[data-plume]", "click"); calme(page)
    for i in ILES:
        ile(page, i)
        for sel in ('[aria-label*="couter"]', "[data-plume]"):
            if page.locator(sel).count(): page.locator(sel).first.dispatch_event("click"); calme(page, 700)
        retour(page)
    bilan(page, "la carte et les huit îles")

    # ---------- Dessine pas à pas, et le miroir libre ----------
    for k, d in enumerate(DESSINS):
        ile(page, "atelier"); page.click('[data-act="dessin"]'); page.wait_for_selector(f'[data-draw="{d}"]'); sans_garde(page)
        dessiner(page, d, k % 3 == 0)
        page.wait_for_selector('.drawpick, [data-isl="atelier"], .ile-ecran', timeout=15000)
        page.evaluate("() => { window.__archipelTest.ready = false; }")
        if page.locator(".drawpick").count() or page.locator(".ile-ecran").count(): page.click('[aria-label="Retour à la carte"]')
        carte(page)
    bilan(page, "les douze dessins, étape par étape")
    ile(page, "atelier"); page.click('[data-act="dessin"]'); page.wait_for_selector('[data-draw="miroir"]'); sans_garde(page); calme(page, 200)
    page.click('[data-draw="miroir"]'); calme(page, 600)
    page.click("[data-keep]"); calme(page)
    page.click("text=1 miroir"); calme(page); page.click("text=2 miroirs"); calme(page)
    trait(page, [(30, 30), (40, 20), (45, 40)]); page.click("[data-keep]"); calme(page, 600)
    page.click('[aria-label="Retour aux dessins"]'); page.wait_for_selector(".drawpick"); sans_garde(page); page.click('[aria-label="Retour à la carte"]'); carte(page)
    bilan(page, "le miroir libre")

    # ---------- Le drapeau de mon île ----------
    for tour in range(2):
        ile(page, "port"); page.click('[data-act="monDrapeau"]'); page.wait_for_selector(".myflag"); sans_garde(page); calme(page)
        if tour == 0:
            page.dispatch_event('.myflag [data-p="0"]', "click"); calme(page, 150)
            for sel in ("[data-layout]", ".swatch[data-c]", "[data-sym]"):
                for b in page.locator(sel).all(): b.click(); calme(page, 120)
        page.click("[data-save]"); carte(page)
    bilan(page, "le drapeau de mon île : chaque forme, chaque couleur, chaque symbole")

    # ---------- Une histoire (son texte est lu par la voix de l'appareil : il vient du parent) ----------
    ile(page, "mots"); page.click('[data-act="histoires"]'); page.wait_for_selector('[data-story="h1"]'); sans_garde(page); calme(page)
    page.click('[data-story="h1"]'); calme(page, 600)
    for b in page.locator(".wordbtn").all(): b.click(); calme(page, 80)
    page.click('[aria-label="Page suivante"]'); calme(page); page.click('[aria-label="Écouter la phrase"]'); calme(page); page.click('[aria-label="Page suivante"]'); calme(page)
    page.click('[data-t="1"]'); calme(page); page.click('[data-t="2"]'); calme(page); page.click('[data-t="0"]'); carte(page)

    # ---------- Le coin calme, le carnet, la fin ----------
    page.click('[aria-label="Aller au coin calme"]'); page.wait_for_selector("text=Oui, je repars", timeout=60000); page.click("text=Encore un peu"); page.wait_for_selector("text=Oui, je repars", timeout=60000)
    page.click("text=Oui, je repars"); carte(page)
    page.click('[aria-label="Ouvrir mon carnet d\'explorateur"]'); calme(page, 900)
    for _ in range(8):
        for b in page.locator(".cn-livre button:visible").all()[:14]:
            try: b.click(timeout=400)
            except Exception: pass
            calme(page, 90)
            if page.locator(".overlay").count(): calme(page, 300); page.locator(".overlay button").last.click(); page.wait_for_selector(".overlay", state="detached")  # un dessin s'ouvre en grand
        suite = page.locator('[aria-label*="suivante"]:visible')
        if not suite.count() or suite.first.is_disabled(): break
        suite.first.click(); calme(page, 500)
    page.click('[aria-label="Retour à la carte"]'); carte(page)
    page.click('[aria-label="Lou : arrêter le voyage"]'); calme(page); page.click("text=Oui, on range"); calme(page, 1200)
    bilan(page, "l'histoire, le coin calme, le carnet et la fin de séance", MOTS_HISTOIRE)
    ctx.close()

    # ---------- Le grand départ d'un nouvel enfant ----------
    ctx, page = ouvrir(browser, donnees(depart=False, avec=False))
    page.click('.kid:has-text("Lou")'); page.wait_for_selector("text=C'est parti"); calme(page, 700)
    page.click("text=C'est parti")
    for _ in range(3):
        page.wait_for_selector("text=On y va !", timeout=20000); sans_garde(page); page.click("text=On y va !"); page.wait_for_selector(".stage", timeout=20000)
        for n in range(60):
            if page.locator("text=On y va !").count() or page.locator("text=Vers l'archipel").count(): break
            if page.locator('[aria-label="Continuer"]').count(): page.locator('[aria-label="Continuer"]').first.dispatch_event("click")
            elif n % 6 == 1 and page.locator(".indice").count(): page.locator(".indice").first.dispatch_event("click")
            else: page.evaluate(REPONDRE)
            calme(page, 700)
    page.wait_for_timeout(600)
    check(page.locator("text=Vers l'archipel").count() == 1, "le grand départ va jusqu'au passeport")
    if page.locator("text=Vers l'archipel").count(): calme(page, 500); page.click("text=Vers l'archipel"); carte(page)
    bilan(page, "le grand départ")
    ctx.close()
    browser.close()

print(f"\n{len(vus) - len([e for e in erreurs if e in vus])} / {len(vus)} vérifications réussies")
for e in erreurs: print(e)
sys.exit(1 if erreurs else 0)
