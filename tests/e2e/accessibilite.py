"""Test de bout en bout (livraison 5, validation finale) : l'accessibilité, écran par écran.
- Audit axe-core (outil de test seulement, jamais dans l'appli) sur chaque écran : premier lancement, accueil, carte,
  les huit îles, toutes les activités, les écrans à part (dessin pas à pas et son coloriage, miroir libre, mon drapeau, une
  histoire), carnet, coin calme, fin de séance, code parent et les six onglets de l'espace parent ; règles WCAG 2.1 A
  et AA. Aucun défaut grave ou critique.
  Une exception, voulue : le zoom à deux doigts reste bloqué (meta viewport « user-scalable=no ») ; un enfant de
  4 ans qui zoome par accident ne sait pas revenir. Le Zoom de l'iPad (Réglages > Accessibilité > Zoom) marche
  toujours, lui, pour un adulte qui en a besoin.
- La zone de toucher de chaque cible de l'enfant fait au moins 78 px dans les deux sens, en paysage et en portrait :
  mesurée au doigt (le point touché à 39 px du centre, en haut, en bas, à gauche et à droite, tombe encore sur la
  cible), car une pastille peut garder un petit dessin et une marge invisible. Sauf les petits haut-parleurs posés
  sur une carte, qui relisent la réponse (la carte elle-même est la cible), les boutons de l'adulte (espace parent,
  « Code oublié ? »), qui suivent la taille des cibles d'adulte (44 px), et la largeur des mots d'une histoire : un
  mot court garde sa largeur, pour que l'espace entre les mots reste régulier (sa hauteur fait bien 78 px).
- Aucune cible de l'enfant n'est recouverte : sur les neuf points de sa surface (trois sur trois) qui sont à l'écran,
  un au plus peut tomber ailleurs (un texte ou une planche posés par-dessus la rendraient sourde au doigt). Les îles
  de la carte (leur forme n'est pas leur boîte) et ce qu'une fenêtre ouverte recouvre exprès sont mis à part.
- Quand Plume conseille un lieu (chacun des lieux, sur chaque île), sa bulle se touche partout, reste à côté d'elle, et ne cache
  pas ce qu'elle conseille : au plus 15 % du dessin du lieu, compté sur ses pixels opaques.
- Chaque bouton a un nom pour VoiceOver.
- Avec « Réduire les animations », aucune animation ne tourne sans fin sur ces écrans.

Usage : python3 tests/e2e/accessibilite.py [dist/index.html] [rapport.json]
        CAPTURES=<dossier> : garde aussi une image de chaque écran (112), pour les passer en revue à l'œil
"""
import os, sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
RAPPORT = Path(sys.argv[2]) if len(sys.argv) > 2 else None
CAPTURES = Path(os.environ["CAPTURES"]) if os.environ.get("CAPTURES") else None
if CAPTURES: CAPTURES.mkdir(parents=True, exist_ok=True)
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
ACTIVITES = [("nombres", "marche"), ("nombres", "nenuphars"), ("nombres", "partage"), ("nombres", "chiffres"), ("nombres", "defis"), ("mots", "syllabes"), ("mots", "chants"), ("mots", "lis"),
             ("port", "drapeau"), ("port", "atelierdrapeaux"), ("enigmes", "formes"), ("enigmes", "bip"), ("enigmes", "motifs"), ("enigmes", "cassetetes"),
             ("decouvertes", "flotte"), ("decouvertes", "goutte"), ("decouvertes", "volcan"), ("decouvertes", "tri"), ("decouvertes", "dechets"), ("decouvertes", "metiers"),
             ("coeur", "theatre"), ("coeur", "corps"), ("mots", "ecrire"), ("mots", "sons"), ("ciel", "espace"), ("ciel", "horloge"), ("ciel", "calendrier"), ("atelier", "miroir"), ("atelier", "orchestre")]
A_PART = [("atelier", "dessin"), ("port", "monDrapeau"), ("mots", "histoires")]
ILES = ["nombres", "mots", "port", "enigmes", "coeur", "atelier", "decouvertes", "ciel"]

def donnees(profils=True):
    # des compétences à chaque état (découverte, en cours, acquise, consolidée) : le Suivi montre toutes ses pastilles
    comp = lambda theta, n, formes, tard=False: {"theta": theta, "n": n, "firstSeen": now - 5 * 86400000, "lastSeen": now - 86400000,
                                               "forms": formes, "streak": 2, "nextReview": now + 86400000, "delayedSuccess": tard}
    p = {"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 25,
         "skills": {"LECT.SYL.ECOUTE": comp(3, 8, ["choix", "production"], True), "LECT.SYL.FABRIQUE": comp(3, 6, ["choix"]),
                    "LECT.MOT.FABRIQUE": comp(1.5, 4, ["choix"]), "LECT.MOT.LIRE": comp(-1, 2, ["choix"])}, "flags": {}, "log": [], "stickers": [{"t": now, "kind": "lis", "reason": "Tu as lu toute une phrase !"}],
         "sessions": [], "goals": [], "departDone": True, "stairs": {},
         "stories": [{"id": "h1", "t": now - 86400000, "titre": "La baleine et la lune", "phrases": ["La baleine nage.", "La lune brille."],
                      "question": {"texte": "Qui nage ?", "choix": ["la baleine", "la lune", "le lama"], "bonne": 0}, "k": 18, "emoji": "🐳",
                      "images": ["🐳", "🌙"], "theme": "la mer", "heros": "baleine", "lu": 1}]}
    return {"version": 1, "pin": "1234", "activeId": "p1" if profils else None,
            "settings": {"sessionMinutes": 90, "accompanied": True, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
            "profiles": [p] if profils else []}

INIT = """
(() => {
  if (!localStorage.getItem('archipel2.donnees')) localStorage.setItem('archipel2.donnees', %s);
  window.__dureeVoix = 30;
  window.__archipelTest = { item: null, mod: null, n: 0, exercices: 6, graine: 7, polys: null, pret: false, onItem(item, mod) { this.item = item; this.mod = mod; this.n++; },
    onDrawStep(polys) { this.polys = polys; this.pret = false; }, onDrawReady() { this.pret = true; } };
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), window.__dureeVoix); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
"""
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, aide: v.help, n: v.nodes.length, cibles: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) }));
}"""
CIBLES = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 && !e.closest('[aria-hidden="true"]') && !e.disabled; };
  const els = Array.from(document.querySelectorAll('button, [role="button"], a[href], [data-t], [data-act], [data-isl], input, select, textarea')).filter(vis);
  const petites = [], sansNom = [], recouvertes = [];
  // le doigt touche-t-il encore la cible à ce point ? (sa marge invisible, ::after, compte)
  const touche = (e, x, y) => { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  for (const e of els) {
    const r = e.getBoundingClientRect();
    // les petits haut-parleurs posés sur une carte relisent la réponse ; la carte entière est la cible
    const hp = e.matches('.spk, .hp, [data-lire], .lire') || !!e.closest('.pickcard, .card') && e !== e.closest('.pickcard, .card');
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2, d = 39;
    const adulte = !!e.closest('.parent, .p-wrap, .lockbtn, .linkbtn');
    const mot = e.matches('.wordbtn');
    const assez = (mot || r.width >= 78 || (touche(e, cx - d, cy) && touche(e, cx + d, cy))) && (r.height >= 78 || (touche(e, cx, cy - d) && touche(e, cx, cy + d)));
    // recouverte ? Les éléments HTML seulement (une île, une partie de volcan n'ont pas la forme de leur boîte) ; une
    // fenêtre ouverte (le code parent) rend sourd ce qui est dessous, c'est voulu ; les points hors de l'écran (un décor
    // coupé par le bord, en portrait) ne comptent pas.
    const dessous = !!document.querySelector('.sheet') && !e.closest('.sheet');
    if (!adulte && !hp && !dessous && !(e instanceof SVGElement) && !e.matches('[data-isl]')) {
      let ok = 0, vus = 0;
      for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.2, 0.5, 0.8]) {
        const x = r.x + r.width * fx, y = r.y + r.height * fy;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        vus++; if (touche(e, x, y)) ok++;
      }
      if (vus >= 3 && ok < vus - 1) recouvertes.push({ quoi: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40), points: `${ok}/${vus}` });
    }
    if (!assez && !hp && !adulte) petites.push({ l: Math.round(r.width), h: Math.round(r.height), quoi: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40), cls: typeof e.className === 'string' ? e.className.slice(0, 40) : '' });
    const nom = (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').trim() || (e.querySelector('img[alt]') && e.querySelector('img[alt]').alt) || (e.labels && e.labels.length && e.labels[0].textContent.trim());
    if (!nom && e.tagName !== 'INPUT') sansNom.push((typeof e.className === 'string' ? e.className : e.tagName).slice(0, 40));
  }
  return { petites, sansNom, recouvertes };
}"""
BULLE = """(conseil) => {
  const R = (e) => e.getBoundingClientRect(), ecran = document.querySelector('.ile-ecran'), bulle = ecran.querySelector('.a-bulle'), b = R(bulle), p = R(ecran.querySelector('.plume-vol'));
  let vus = 0, ok = 0;
  for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.2, 0.5, 0.8]) { const t = document.elementFromPoint(b.x + b.width * fx, b.y + b.height * fy); vus++; if (t && (t === bulle || bulle.contains(t))) ok++; }
  const loin = Math.hypot(Math.max(0, b.left - p.right, p.left - b.right), Math.max(0, b.top - p.bottom, p.top - b.bottom));
  const im = ecran.querySelector(`img.ile-lieu[data-lieu="${conseil}"]`), r = R(im), c = document.createElement('canvas'); c.width = Math.round(r.width); c.height = Math.round(r.height);
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let dessous = 0, total = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 128) { total++; const X = x + r.x, Y = y + r.y; if (X > b.left && X < b.right && Y > b.top && Y < b.bottom) dessous++; }
  return { touches: ok, vus, loin: Math.round(loin), cache: Math.round(100 * dessous / Math.max(1, total)), dessin: total > 200, conseille: document.querySelector('.ile-ecran .a-pastille[class*=conseil]')?.dataset.act };
}"""
SANS_FIN = """() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity)
  .map((a) => (a.effect.target && (a.effect.target.className && a.effect.target.className.baseVal !== undefined ? a.effect.target.className.baseVal : a.effect.target.className)) || a.animationName || '?').slice(0, 6)"""

resultats = []
bulles = []
errors = []

def check(cond, msg):
    if not cond: errors.append(msg)
    return cond

def auditer(page, nom, enfant=True, reduit=False):
    if not page.evaluate("() => !!window.axe"): page.add_script_tag(content=AXE)
    page.wait_for_timeout(250)
    v = page.evaluate(AUDIT)
    if enfant and page.locator(".garde-appui").count():
        page.wait_for_selector(".garde-appui", state="detached", timeout=8000)
    c = page.evaluate(CIBLES) if enfant else {"petites": [], "recouvertes": [], "sansNom": page.evaluate(CIBLES)["sansNom"]}
    f = page.evaluate(SANS_FIN) if reduit else []
    if CAPTURES: page.screenshot(path=str(CAPTURES / f"{len(resultats) + 1:03d} {nom}.png"))
    resultats.append({"ecran": nom, "violations": v, "petites": c["petites"], "recouvertes": c["recouvertes"], "sansNom": c["sansNom"], "sansFin": f})
    graves = [x for x in v if x["impact"] in ("serious", "critical")]
    check(not graves, f"{nom} : défauts graves {[(x['id'], x['n'], x['cibles'][:2]) for x in graves]}")
    check(not c["petites"], f"{nom} : cibles de moins de 78 px {c['petites'][:4]}")
    check(not c["sansNom"], f"{nom} : boutons sans nom {c['sansNom'][:4]}")
    check(not c["recouvertes"], f"{nom} : cibles recouvertes {c['recouvertes'][:4]}")
    if reduit: check(not f, f"{nom} : animations sans fin avec « Réduire les animations » {f}")

def ouvrir(browser, vp, reduit=False, profils=True):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1, reduced_motion="reduce" if reduit else "no-preference")
    page = ctx.new_page()
    page.add_init_script(INIT % json.dumps(json.dumps(donnees(profils))))
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(PAGE.as_uri()); page.wait_for_timeout(700)
    return ctx, page

def trait(page, pts):
    box = page.locator(".board").bounding_box()
    pt = lambda x, y: (box["x"] + 3 + x / 100 * (box["width"] - 6), box["y"] + 3 + y / 100 * (box["height"] - 6))
    page.mouse.move(*pt(*pts[0])); page.mouse.down()
    for x, y in pts[1:]: page.mouse.move(*pt(x, y))
    page.mouse.up()

def dessiner(page):
    """Suit chaque étape du modèle (les traits que l'appli attend, donnés par le crochet de test) jusqu'au coloriage."""
    for _ in range(30):
        for _ in range(80):
            if page.locator("[data-done]").count() or page.evaluate("() => window.__archipelTest.pret"): break
            page.wait_for_timeout(100)
        if page.locator("[data-done]").count(): return True
        polys = page.evaluate("() => window.__archipelTest.polys") or []
        page.evaluate("() => { window.__archipelTest.pret = false; }")
        for prim in polys:
            for poly in prim: trait(page, poly)
        page.wait_for_timeout(250)
    return check(page.locator("[data-done]").count() > 0, "dessin pas à pas : le coloriage n'arrive pas")

def accueil(page):
    page.goto(PAGE.as_uri()); page.wait_for_timeout(700)

def carte(page):
    accueil(page)
    page.click('.kid:has-text("Lou")'); page.wait_for_timeout(900)

def ile(page, i):
    carte(page)
    page.click(f'[data-isl="{i}"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(1000)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    for vue, vp, reduit in (("paysage", {"width": 1194, "height": 834}, False), ("portrait", {"width": 834, "height": 1194}, True)):
        # premier lancement
        ctx, page = ouvrir(browser, vp, reduit, profils=False)
        auditer(page, f"{vue} premier lancement", reduit=reduit)
        ctx.close()
        ctx, page = ouvrir(browser, vp, reduit)
        auditer(page, f"{vue} accueil", reduit=reduit)
        carte(page); auditer(page, f"{vue} carte", reduit=reduit)
        for i in ILES:
            ile(page, i); auditer(page, f"{vue} île {i}", reduit=reduit)
        # Plume conseille chaque lieu, l'un après l'autre
        carte(page)
        for i, a in ACTIVITES + A_PART + [("coeur", "calme")]:
            page.evaluate("(a) => { window.__archipelTest.conseil = a; }", a); page.click(f'[data-isl="{i}"]', force=True); page.wait_for_selector(".ile-ecran"); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(450)
            r = page.evaluate(BULLE, a); bulles.append((vue, a, r["cache"]))
            check(r["conseille"] == a and r["dessin"], f"{vue} {a} : Plume ne conseille pas ce lieu, ou son dessin manque {r}")
            check(r["touches"] >= r["vus"] - 1 and r["loin"] <= 40 and r["cache"] <= 15, f"{vue} {a} : la bulle de Plume est couverte, loin d'elle, ou cache le lieu qu'elle conseille {r}")
            page.click('.ile-haut button[aria-label="Retour à la carte"]'); page.wait_for_selector('[data-isl="atelier"]'); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(120)
        for i, a in ACTIVITES + A_PART:
            ile(page, i)
            page.click(f'[data-act="{a}"]')
            try: page.wait_for_selector(".stage [data-t], .stage button, .stage [role=button], canvas, [data-story], .miroir, .drapeau-atelier, .drawpick", timeout=8000)
            except Exception: check(False, f"{vue} {a} : l'activité ne s'ouvre pas (l'écran audité serait celui de l'île)")
            page.wait_for_timeout(900)
            auditer(page, f"{vue} {a}", reduit=reduit)
            if a == "histoires" and check(page.locator('[data-story="h1"]').count() > 0, "histoires : la bibliothèque ne s'ouvre pas"):
                page.click('[data-story="h1"]'); page.wait_for_timeout(1500)
                auditer(page, f"{vue} une histoire", reduit=reduit)
            if a == "dessin":
                # le coloriage, à la fin d'un dessin pas à pas (le soleil : on passe les étapes du test)
                # avant lui, le miroir libre : la première carte (livraison 6, lot 5)
                page.click('[data-draw="miroir"]'); page.wait_for_timeout(1200); auditer(page, f"{vue} miroir libre", reduit=reduit)
                page.click('[aria-label="Retour aux dessins"]'); page.wait_for_selector(".drawpick"); page.wait_for_timeout(700)
                page.click('[data-draw="soleil"]'); page.wait_for_timeout(1200)
                if dessiner(page):
                    page.wait_for_selector(".palette .swatch", timeout=8000); page.wait_for_timeout(600)
                    auditer(page, f"{vue} coloriage", reduit=reduit)
        # carnet et coin calme
        carte(page)
        page.click('[aria-label="Aller au coin calme"]'); page.wait_for_timeout(1200); auditer(page, f"{vue} coin calme", reduit=reduit)
        carte(page)
        if page.locator('[aria-label*="arnet"]').count():
            page.locator('[aria-label*="arnet"]').first.click(); page.wait_for_timeout(1000); auditer(page, f"{vue} carnet", reduit=reduit)
        # fin de séance
        carte(page)
        page.click('[aria-label="Lou : arrêter le voyage"]'); page.wait_for_timeout(300)
        page.click("text=Oui, on range"); page.wait_for_timeout(1200)
        auditer(page, f"{vue} fin de séance", reduit=reduit)
        # le code parent et l'espace parent, dans les deux sens
        accueil(page)
        box = page.locator(".lockbtn").bounding_box()
        page.mouse.move(box["x"] + 20, box["y"] + 20); page.mouse.down(); page.wait_for_timeout(1500); page.mouse.up()
        auditer(page, f"{vue} code parent", reduit=reduit)
        for c in "1234": page.click(f'.pin button:text-is("{c}")')
        page.wait_for_timeout(500)
        for t in ["Suivi", "Histoires", "Profils", "Réglages", "Studio voix", "Données"]:
            page.click(f'.p-tab:text-is("{t}")'); page.wait_for_timeout(300)
            auditer(page, f"{vue} parent {t}", enfant=False)
        ctx.close()
    browser.close()

if RAPPORT: RAPPORT.write_text(json.dumps(resultats, ensure_ascii=False, indent=1))
print(f"{len(resultats)} écrans audités")
print(f"{len(bulles)} conseils de Plume, au pire {max(b[2] for b in bulles)} % du lieu caché par sa bulle ({', '.join(f'{a} en {v}' for v, a, c in bulles if c == max(b[2] for b in bulles))})")
print("erreurs :", errors if errors else "aucune")
sys.exit(1 if errors else 0)
