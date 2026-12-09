"""Captures de la validation finale (livraison 5) : chaque écran de l'audit (docs/design/audit-visuel.md, « Écran par
écran »), dans la v2, iPad 11 pouces en paysage (1194 x 834) puis en portrait (834 x 1194), profil « Lou » avec des
gommettes, des drapeaux, le drapeau de son île et quelques séances. Graine fixe : les mêmes exercices à chaque passage.

Usage : python3 tests/e2e/captures5.py [dist/index.html] [dossier de sortie]
Écrit <sortie>/<vue>-<écran>.png et les planches <sortie>/planche-paysage.webp et <sortie>/planche-portrait.webp.
"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "/tmp/captures5"); OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
JOUR = 86400000
STICKERS = [
    {"t": 1, "kind": "depart", "reason": "Celle-ci, c'est ton passeport d'explorateur : tu as réussi le grand départ !"},
    {"t": 2, "kind": "syllabe", "ref": "ma", "reason": "Tu as lu la syllabe ma."},
    {"t": 4, "kind": "biscuit", "reason": "Tu as partagé les biscuits."},
    {"t": 5, "kind": "drapeau", "ref": "FR", "reason": "Tu as reconnu le drapeau de la France."},
    {"t": 6, "kind": "bip", "reason": "Tu as guidé Bip."},
    {"t": 7, "kind": "theatre", "reason": "Tu as compris les émotions."},
    {"t": 8, "kind": "flotte", "reason": "Tu as trouvé ce qui flotte."},
]
DATA = {
    "version": 1, "pin": "1234", "activeId": "p1",
    "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
    "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "avatar": "renard", "createdAt": now - 30 * JOUR, "knownK": 18,
                  "skills": {}, "log": [], "stickers": STICKERS, "goals": [], "departDone": True, "stories": [],
                  "sessions": [{"start": now - i * JOUR, "end": now - i * JOUR + 900000, "minutes": {"lecture": 6, "nombres": 5, "coeur": 4},
                                "activities": ["lis", "nenuphars", "theatre"]} for i in range(1, 6)],
                  "flags": {c: {"seen": 1, "ok": 1, "last": i} for i, c in enumerate(["FR", "IT", "JP", "DE", "CA", "MA"])},
                  "myFlag": {"layout": "croix", "colors": ["vert", "jaune"], "symbol": "etoile", "symbolColor": "rouge"},
                  "stairs": {"theatre": {"level": 2, "up": 0, "down": 0}, "volcan": {"level": 2, "up": 0, "down": 0}}}],
}
INIT = """
(() => {
  localStorage.setItem('archipel2.donnees', %s);
  window.__archipelTest = { graine: 7, scenes: true, item: null, mod: null, n: 0, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    // une voix qui prend le temps de parler (55 ms par lettre) : les fêtes durent ce qu'elles durent sur l'iPad
    speak(u) { setTimeout(() => u.onend && u.onend(), Math.max(300, Math.min(4000, (u.text || '').length * 55))); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
""" % json.dumps(json.dumps(DATA))
ECRANS = [("accueil", "Accueil"), ("carte", "Carte"), ("ile", "Une île : les Mots"), ("cadre", "Cadre d'activité : le marché"),
          ("lecture", "Lecture : lis et trouve"), ("theatre", "Le théâtre de Pico"), ("fete", "Petite fête"), ("finale", "Grande fête"),
          ("nombres", "Nombres : les nénuphars"), ("enigmes", "Énigmes : le chemin de Bip"), ("decouvertes", "Découvertes : le volcan"),
          ("gommette", "Gommette"), ("carnet", "Carnet"), ("fin", "Fin de séance"), ("calme", "Coin calme"), ("parent", "Espace parent")]
erreurs = []

def ouvrir(browser, vp):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1)
    ctx.add_init_script(INIT)
    page = ctx.new_page()
    page.on("pageerror", lambda e: erreurs.append(f"pageerror: {e}"))
    page.goto(PAGE.as_uri()); page.wait_for_timeout(900)
    return ctx, page

def shot(page, vue, nom, attente=600):
    page.wait_for_timeout(attente)
    page.screenshot(path=str(OUT / f"{vue}-{nom}.png"))

def carte(page):
    page.click(".kid"); page.wait_for_timeout(1900)
    page.wait_for_selector(".garde-appui", state="detached")

def ile(page, i):
    page.click(f'[data-isl="{i}"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(1400)

def activite(page, i, a):
    ile(page, i)
    page.click(f'[data-act="{a}"]')
    page.wait_for_function("() => window.__archipelTest.n >= 1", timeout=20000)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
    for vue, vp in (("paysage", {"width": 1194, "height": 834}), ("portrait", {"width": 834, "height": 1194})):
        # accueil, carte, île
        ctx, page = ouvrir(browser, vp)
        shot(page, vue, "accueil", 300)
        carte(page); shot(page, vue, "carte", 600)
        ile(page, "mots"); shot(page, vue, "ile", 400)
        ctx.close()
        # le marché, lis et trouve, le chemin de Bip : la première question, posée
        for nom, i, a in (("cadre", "nombres", "marche"), ("lecture", "mots", "lis"), ("enigmes", "enigmes", "bip")):
            ctx, page = ouvrir(browser, vp); carte(page)
            activite(page, i, a); shot(page, vue, nom, 1500)
            ctx.close()
        # le théâtre : le chien, au milieu de la scène
        ctx, page = ouvrir(browser, vp); carte(page)
        page.evaluate("() => { window.__archipelTest.theatre = ['chien']; }")
        activite(page, "coeur", "theatre")
        page.wait_for_selector(".tscene svg"); shot(page, vue, "theatre", 3200)
        ctx.close()
        # le volcan : Octave dans sa combinaison, la coupe du volcan
        ctx, page = ouvrir(browser, vp); carte(page)
        ile(page, "decouvertes"); page.click('[data-act="volcan"]')
        try:
            page.wait_for_selector(".scene-partie .vv", timeout=12000); shot(page, vue, "decouvertes", 2500)
        except Exception as e:
            erreurs.append(f"{vue} volcan : {str(e).splitlines()[0][:100]}"); shot(page, vue, "decouvertes", 0)
        ctx.close()
        # les nénuphars, jusqu'au bout : petite fête, grande fête, gommette
        ctx, page = ouvrir(browser, vp); carte(page)
        activite(page, "nombres", "nenuphars"); shot(page, vue, "nombres", 1500)
        def juste():
            it = page.evaluate("() => window.__archipelTest.item")
            if it.get("kind") == "manque": page.click(f'.stage [data-c="{it["target"]}"]')
            else: page.click(f'.pad[data-n="{it["target"]}"]')
        def suivant(n):
            for _ in range(100):
                if page.evaluate("() => window.__archipelTest.n") > n and page.locator(".fete").count() == 0:
                    page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(500); return
                page.wait_for_timeout(150)
        page.evaluate("() => { window.__archipelTest.scene = 'pompiers'; }")
        n = page.evaluate("() => window.__archipelTest.n")
        juste(); page.wait_for_selector(".fete", timeout=8000); shot(page, vue, "fete", 450)
        for k in range(12):
            suivant(n)
            n = page.evaluate("() => window.__archipelTest.n")
            juste()
            try: page.wait_for_selector(".fete", timeout=8000)
            except Exception: pass
            if page.locator(".fete[data-scene='finale']").count():
                shot(page, vue, "finale", 1200); break
        try: page.wait_for_selector(".sticker-big", timeout=20000)
        except Exception: erreurs.append(f"{vue} : pas de gommette à la fin des nénuphars")
        shot(page, vue, "gommette", 1100)
        ctx.close()
        # carnet (la première page de gommettes), fin de séance, coin calme
        ctx, page = ouvrir(browser, vp); carte(page)
        page.click('[aria-label="Ouvrir mon carnet d\'explorateur"]'); shot(page, vue, "carnet", 1400)
        ctx.close()
        ctx, page = ouvrir(browser, vp); carte(page)
        page.click('.hud-moi'); page.wait_for_timeout(500)
        page.click("text=Oui, on range"); shot(page, vue, "fin", 3000)
        ctx.close()
        ctx, page = ouvrir(browser, vp); carte(page)
        page.click('[aria-label="Aller au coin calme"]'); shot(page, vue, "calme", 3200)
        ctx.close()
        # espace parent (Suivi)
        ctx, page = ouvrir(browser, vp)
        box = page.locator(".lockbtn").bounding_box()
        page.mouse.move(box["x"] + 20, box["y"] + 20); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
        for d in "1234": page.click(f'.pin button:text-is("{d}")')
        shot(page, vue, "parent", 800)
        ctx.close()
        print(vue, "OK")
    browser.close()

# Planches : quatre écrans par ligne, le titre au-dessus de chacun.
police = ROOT / "public/polices/baloo-2-latin-700-normal.woff2"
try: f = ImageFont.truetype(str(police), 26)
except Exception: f = ImageFont.load_default()
for vue, (w, hh) in (("paysage", (600, 419)), ("portrait", (420, 601))):
    M, T, COLS = 16, 40, 4
    rows = (len(ECRANS) + COLS - 1) // COLS
    out = Image.new("RGB", (COLS * (w + M) + M, rows * (hh + T + M) + M), (255, 247, 234))
    d = ImageDraw.Draw(out)
    for k, (nom, titre) in enumerate(ECRANS):
        x, y = M + (k % COLS) * (w + M), M + (k // COLS) * (hh + T + M)
        fichier = OUT / f"{vue}-{nom}.png"
        if not fichier.exists(): erreurs.append(f"capture absente : {fichier.name}"); continue
        out.paste(Image.open(fichier).convert("RGB").resize((w, hh), Image.LANCZOS), (x, y + T))
        d.text((x + 2, y + 4), titre, fill=(39, 48, 67), font=f)
    out.save(OUT / f"planche-{vue}.webp", quality=82)
print("erreurs :", erreurs or "aucune")
sys.exit(1 if erreurs else 0)
