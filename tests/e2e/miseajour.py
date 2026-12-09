"""Test de bout en bout (livraison 5, validation finale) : hors ligne, puis une mise à jour, puis hors ligne encore.
- Première ouverture (en ligne) : le service worker garde l'appli, la voix de Plume, les images et les polices.
- Hors ligne : l'appli démarre, l'enfant retrouve son profil, les images et la voix viennent de la copie gardée.
- Une nouvelle version est publiée : à l'ouverture suivante (en ligne), le nouveau service worker s'installe et prend la
  main ; l'ancienne copie de l'appli est effacée, mais la voix, les images et les polices déjà gardées restent (rien
  n'est retéléchargé) ; les données de l'enfant sont intactes ; la page suivante est la nouvelle version.
- Hors ligne de nouveau : c'est la nouvelle version qui démarre.

Usage : python3 tests/e2e/miseajour.py   (après bun run build ; sert une copie de dist/ sur http://localhost)
"""
import os, sys, json, time, shutil, re, threading, functools, tempfile
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
DONNEES = {"version": 1, "pin": "1234", "activeId": "p1",
           "settings": {"sessionMinutes": 20, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "naturelle"},
           "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 25,
                         "skills": {}, "flags": {}, "log": [], "stickers": [{"t": now, "kind": "lis", "reason": "Bravo"}], "sessions": [],
                         "goals": [], "departDone": True, "stories": [], "stairs": {"lis": {"level": 3, "up": 0, "down": 0}}}]}
errors = []

def check(cond, msg):
    if not cond: errors.append(msg)
    return cond

# Le serveur compte lui-même chaque fichier servi : la page ne voit pas les requêtes du service worker, seul le
# serveur peut dire ce qui a vraiment été (re)téléchargé.
SERVIS = []
class Silencieux(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        SERVIS.append(self.path.split("?")[0])
        return super().do_GET()

site = Path(tempfile.mkdtemp(prefix="archipel-maj-")) / "v2"
shutil.copytree(DIST, site)
serveur = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silencieux, directory=str(site)))
threading.Thread(target=serveur.serve_forever, daemon=True).start()
URL = f"http://localhost:{serveur.server_address[1]}/index.html"
sw = (site / "sw.js").read_text()
VA = re.search(r'const CACHE = "(archipel2-[^"]+)"', sw).group(1)
NB_VOIX = len(json.loads(re.search(r"const VOIX_FILES = (\[.*?\]);", sw, re.S).group(1)))
NB_IMAGES = len(json.loads(re.search(r"const IMAGES_FILES = (\[.*?\]);", sw, re.S).group(1)))
INDEX_VOIX = next(f for f in json.loads(re.search(r"const VOIX_FILES = (\[.*?\]);", sw, re.S).group(1)) if "index-" in f)

def caches(page):
    return page.evaluate("""async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).length; return out; }""")

def attendre_caches(page, ok, ms=180000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        c = caches(page)
        if ok(c): return c
        page.wait_for_timeout(500)
    return caches(page)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME)
    ctx = browser.new_context(viewport={"width": 1180, "height": 820}, service_workers="allow")
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    # ---- 1. Première ouverture, en ligne : tout est gardé ----
    page.goto(URL); page.wait_for_timeout(500)
    page.evaluate("(d) => localStorage.setItem('archipel2.donnees', JSON.stringify(d))", DONNEES)
    page.evaluate("() => navigator.serviceWorker.ready")
    c = attendre_caches(page, lambda c: c.get("archipel2-voix", 0) >= NB_VOIX and c.get("archipel2-images", 0) >= NB_IMAGES and VA in c)
    check(VA in c, f"la copie de l'appli n'est pas gardée ({c})")
    check(c.get("archipel2-voix", 0) >= NB_VOIX, f"la voix n'est pas toute gardée ({c.get('archipel2-voix')} / {NB_VOIX})")
    check(c.get("archipel2-images", 0) >= NB_IMAGES, f"les images ne sont pas toutes gardées ({c.get('archipel2-images')} / {NB_IMAGES})")
    check(c.get("archipel2-polices", 0) >= 1, "les polices ne sont pas gardées")
    check(not any(k.startswith("archipel-") for k in c), "un cache sans le préfixe archipel2- existe")
    # le compteur du serveur voit bien les téléchargements du service worker (sinon le contrôle de la mise à jour ne vaut rien)
    check(sum("/voix/" in u for u in SERVIS) >= NB_VOIX, f"le serveur n'a pas vu la voix téléchargée ({sum('/voix/' in u for u in SERVIS)} / {NB_VOIX})")
    page.reload(); page.wait_for_timeout(800)
    check(page.evaluate("() => !!navigator.serviceWorker.controller"), "le service worker ne contrôle pas la page")

    # ---- 2. Hors ligne : l'appli démarre, avec son profil, ses images et sa voix ----
    ctx.set_offline(True)
    page.reload(); page.wait_for_timeout(1200)
    check(page.title() == "Archipel 2", f"hors ligne, l'appli ne démarre pas ({page.title()})")
    check(page.locator('.kid:has-text("Lou")').count() == 1, "hors ligne, le profil n'est pas là")
    images_ok = page.evaluate("""() => Array.from(document.images).filter((i) => i.currentSrc).every((i) => i.complete && i.naturalWidth > 0)""")
    check(images_ok, "hors ligne, une image de l'accueil ne s'affiche pas")
    voix = page.evaluate("async (f) => { try { return (await fetch(f)).ok; } catch { return false; } }", INDEX_VOIX)
    check(voix, "hors ligne, l'index de la voix n'est pas servi par la copie gardée")
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(800)
    page.click('[data-isl="mots"]', force=True)
    try:
        page.wait_for_selector(".ile-ecran", timeout=10000); page.wait_for_timeout(900)
        page.click('[data-act="lis"]'); page.wait_for_selector(".stage [data-t]", timeout=10000)
    except Exception:
        check(False, "hors ligne, une activité ne s'ouvre pas")
    ctx.set_offline(False)

    # ---- 3. Une nouvelle version est publiée ----
    VB = VA + "-b"
    (site / "sw.js").write_text(sw.replace(VA, VB))
    html = (site / "index.html").read_text()
    (site / "index.html").write_text(html.replace("<title>Archipel 2</title>", '<title>Archipel 2</title><meta name="version-essai" content="B">'))
    SERVIS.clear()
    page.goto(URL); page.wait_for_timeout(800)
    c = attendre_caches(page, lambda c: VB in c and VA not in c, 60000)
    check(VB in c and VA not in c, f"la mise à jour n'a pas remplacé l'ancienne copie ({c})")
    check(c.get("archipel2-voix", 0) >= NB_VOIX and c.get("archipel2-images", 0) >= NB_IMAGES, f"la mise à jour a vidé la voix ou les images ({c})")
    page.wait_for_timeout(1500)   # le temps que le nouveau service worker finisse de tout regarder
    voix_servie = [u for u in SERVIS if "/voix/" in u]
    images_servies = [u for u in SERVIS if "/illustrations/" in u or "/imagier/" in u]
    check(any(u.endswith("/sw.js") for u in SERVIS), "le serveur n'a pas vu la nouvelle version (le compte ne vaut rien)")
    check(not voix_servie, f"la mise à jour a retéléchargé {len(voix_servie)} fichiers de voix ({voix_servie[:3]})")
    check(not images_servies, f"la mise à jour a retéléchargé {len(images_servies)} images ({images_servies[:3]})")
    page.reload(); page.wait_for_timeout(800)
    check(page.locator('meta[name="version-essai"]').count() == 1, "après la mise à jour, la page n'est pas la nouvelle version")
    d = page.evaluate("() => JSON.parse(localStorage.getItem('archipel2.donnees'))")
    check(d["profiles"][0]["name"] == "Lou" and d["profiles"][0]["stairs"]["lis"]["level"] == 3 and len(d["profiles"][0]["stickers"]) == 1, "la mise à jour a touché aux données")

    # ---- 4. Hors ligne de nouveau : la nouvelle version démarre ----
    ctx.set_offline(True)
    page.reload(); page.wait_for_timeout(1200)
    check(page.locator('meta[name="version-essai"]').count() == 1, "hors ligne, c'est l'ancienne version qui démarre")
    check(page.locator('.kid:has-text("Lou")').count() == 1, "hors ligne, après la mise à jour, le profil n'est pas là")
    ctx.close(); browser.close()
serveur.shutdown()
shutil.rmtree(site.parent, ignore_errors=True)
print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
