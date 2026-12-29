"""Performances du décor vivant (livraison 4), mesurées sur chaque île, en paysage (iPad 11 pouces), et pendant les deux
mouvements les plus lourds de la livraison : le vol de Plume vers l'île choisie, l'éruption du volcan d'Octave,
(lot E) la pluie de la goutte et le tapis du centre de tri, (lot F) les deux scènes les plus chargées du théâtre,
(livraison 6) la Terre que l'enfant fait tourner et la fusée qui décolle, la roue de l'année et les aiguilles de l'horloge
qui suivent son doigt, le miroir de Kiki, le rideau du kiosque et le concert, et (livraison 5) le temps de démarrage : de
l'ouverture à l'accueil, puis jusqu'à la carte prête à être touchée.
- Chaque animation du décor ne touche que transform et opacity : le navigateur les confie au compositeur, sans
  recalculer la page à chaque image (vérifié animation par animation).
- Images par seconde et intervalle entre deux images (95e centile, le plus long), pendant 6 s, décor vivant puis animations
  réduites (la référence) ; tâches longues (plus de 50 ms) sur le fil principal.
- Poids des images de l'écran de l'île (décor vivant compris).
Chrome sans écran dessine sans carte graphique : les chiffres sont plus bas que sur l'iPad. Échec si moins de 50 images
par seconde, si une image sur vingt met plus de 34 ms (deux images à 60 Hz), ou si une tâche dure plus de 200 ms.
Usage : python3 tests/e2e/performances.py [fichier.json]"""
import math, os, json, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "dist" / "index.html"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
now = int(time.time() * 1000)
DATA = {"version": 1, "pin": "1234", "activeId": "p1",
        "settings": {"sessionMinutes": 90, "accompanied": False, "voiceURI": None, "rate": 0.9, "sessionsPerWeek": 3, "voix": "appareil"},
        "profiles": [{"id": "p1", "name": "Lou", "ageMonths": 54, "color": "#FFC145", "createdAt": now - 9 * 86400000, "knownK": 15,
                      "skills": {}, "flags": {}, "log": [], "stickers": [], "sessions": [], "goals": [], "departDone": True, "stories": [], "stairs": {}}]}
INIT = """
(() => {
  localStorage.setItem('archipel2.donnees', %s);
  window.__archipelTest = Object.assign({ fetes: false, graine: 5, item: null, mod: null, onItem(item, mod) { this.item = item; this.mod = mod; } }, window.__archipelTest || {});
  const fake = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => [], cancel() {}, pause() {}, resume() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  window.__longues = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longues.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
})();
""" % json.dumps(json.dumps(DATA))
ILES = ["nombres", "mots", "enigmes", "decouvertes", "atelier", "coeur", "port", "ciel"]
MESURE = """(ms) => new Promise((ok) => { const t = []; const t0 = performance.now(); window.__longues = [];
  const pas = (x) => { t.push(x); if (x - t0 < ms) requestAnimationFrame(pas); else {
    const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
    ok({ ips: Math.round((t.length - 1) / ((t[t.length - 1] - t[0]) / 1000)), p95: Math.round(d[Math.floor(d.length * 0.95)]), max: Math.round(d[d.length - 1]), longues: window.__longues.slice() }); } };
  requestAnimationFrame(pas); })"""
PROPRIETES = """() => { const permis = new Set(['transform', 'translate', 'rotate', 'scale', 'opacity', 'offset', 'easing', 'composite', 'computedOffset']);
  return document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest('.ile-cadre'))
    .flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))).filter((p) => !permis.has(p)); }"""
CATALOGUE = json.loads((ROOT / "scripts/illustration/catalogue.json").read_text())
def poids(ile):
    """Poids des images de l'écran de l'île (Ko) et, dedans, celui du décor vivant (ses calques et les petits sujets)."""
    d = CATALOGUE["iles"][ile]
    taille = lambda f: (ROOT / "public/illustrations" / f).stat().st_size
    tout = [d["base"]["fichier"]] + [x["fichier"] for k in ("remplissages", "lieux", "animes") for x in d[k].values()]
    sujets = [e["fichier"] for n, e in CATALOGUE["elements"].items() if n.startswith("vivant/")]
    vivant = [x["fichier"] for x in d["animes"].values()] + sujets
    return round(sum(map(taille, tout + sujets)) / 1024), round(sum(map(taille, vivant)) / 1024)

IPS_MIN, P95_MAX = 50, 34
# Hasard rejouable pour le volcan (comme tests/e2e/volcan.py) : les mêmes exercices à chaque passage.
GRAINE = """(() => { let s = %d >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__archipelTest = { graine: 4082 }; })();"""
LANCER = "(ms) => { window.__mesure = (" + MESURE + ")(ms); }"

def juger(nom, m):
    if m["ips"] < IPS_MIN: echecs.append(f"{nom} : {m['ips']} images par seconde")
    if m["p95"] > P95_MAX: echecs.append(f"{nom} : une image sur vingt met {m['p95']} ms")
    if any(t > 200 for t in m["longues"]): echecs.append(f"{nom} : tâche longue {max(m['longues'])} ms")

def ouvrir(b, data=None, graine=None):
    ctx = b.new_context(viewport={"width": 1194, "height": 834}, device_scale_factor=2)
    if graine is not None: ctx.add_init_script(GRAINE % graine)
    ctx.add_init_script(INIT if data is None else INIT.replace(json.dumps(json.dumps(DATA)), json.dumps(json.dumps(data))))
    page = ctx.new_page()
    page.goto(PAGE.as_uri()); page.wait_for_timeout(600)
    page.click(".kid"); page.wait_for_timeout(1900)
    page.wait_for_selector(".garde-appui", state="detached")
    return ctx, page

def vol(b):
    """Plume vole vers l'île la plus loin d'elle : on mesure pendant le vol (au moins 600 ms), avant l'écran de l'île."""
    ctx, page = ouvrir(b)
    centre = lambda isl: page.evaluate(f"() => {{ const r = document.querySelector('[data-isl={isl}] .ile-zone').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }}")
    px, py = page.evaluate("() => { const r = document.querySelector('.carte-plume .plume-vol').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
    ile = max(["port", "enigmes", "mots", "nombres"], key=lambda i: (centre(i)[0] - px) ** 2 + (centre(i)[1] - py) ** 2)
    page.evaluate(LANCER, 550)
    page.click(f'[data-isl="{ile}"] .ile-zone', force=True)
    envol = page.evaluate("() => document.querySelector('.carte-plume').classList.contains('vers-choix')")
    m = page.evaluate("() => window.__mesure")
    ctx.close()
    if not envol: echecs.append(f"vol vers {ile} : Plume ne s'est pas envolée")
    return ile, m

def eruption(b):
    """Le volcan d'Octave : chaque partie commence par l'éruption (lot D bis, une scène). Octave enfile sa combinaison,
    puis l'enfant pousse le magma : on mesure pendant qu'il monte et que le volcan entre en éruption."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"volcan": {"level": 2, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data, graine=2043)
    page.evaluate("() => { window.__archipelTest.scenes = true; }")
    page.click('[data-isl="decouvertes"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="volcan"]')
    m = None
    try:
        page.wait_for_selector(".scene-partie .vv [data-t=chambre]", timeout=9000)
    except Exception:
        echecs.append("éruption : la coupe du volcan n'arrive pas au début de la partie")
    else:
        page.wait_for_timeout(300)
        x, y = page.evaluate("""() => { const s = document.querySelector('.vv svg'); const p = s.createSVGPoint(); p.x = 150; p.y = 140;
          const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""")
        page.evaluate(LANCER, 2600)
        for _ in range(10):
            page.mouse.click(x, y); page.wait_for_timeout(60)
            if page.locator(".veruption").count(): break
        vu = page.locator(".veruption").count() > 0
        page.wait_for_timeout(2700)
        m = page.evaluate("() => window.__mesure")
        if not vu: echecs.append("éruption : le magma n'est pas arrivé au cratère")
    ctx.close()
    if m is None and not echecs: echecs.append("éruption : pas de mesure")
    return m

def scene_lot_e(b, act, nom):
    """Lot E : les scènes les plus chargées (la pluie de la goutte, le tapis du centre de tri) ; on y arrive au doigt
    (une partie raccourcie à un exercice), puis on mesure pendant qu'elles bougent."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {act: {"level": 1, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data, graine=2051)
    page.evaluate("() => { Object.assign(window.__archipelTest, { scenes: true, exercices: 1, scene: null, onScene(n) { this.scene = n; } }); }")
    page.click('[data-isl="decouvertes"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click(f'[data-act="{act}"]')
    pt = lambda x, y: page.evaluate("""([x, y]) => { const s = document.querySelector('.sl svg'); const p = s.createSVGPoint(); p.x = x; p.y = y;
      const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""", [x, y])
    m = None
    try:
        if act == "goutte":
            page.wait_for_function("() => window.__archipelTest.scene === 'goutte-nature'", timeout=9000); page.wait_for_timeout(500)
            for _ in range(4):   # le soleil monte d'un quart du ciel à chaque toucher : on le suit
                bb = page.locator(".gv-soleil .hit").bounding_box()
                page.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); page.wait_for_timeout(700)
            page.wait_for_selector(".gv-nuage:not([aria-disabled])", timeout=9000)
            page.evaluate(LANCER, 2600)
            page.mouse.click(*pt(92, 25))     # il pleut, Ploc descend la montagne
        else:
            page.wait_for_function("() => window.__archipelTest.scene === 'dechets-camion'", timeout=9000)
            for _ in range(4):
                page.click('[aria-label="Demander un indice à Plume"]'); page.wait_for_timeout(200)
            page.wait_for_function("() => window.__archipelTest.scene === null", timeout=15000)
            for _ in range(40):
                page.wait_for_timeout(250)
                if page.evaluate("() => window.__archipelTest.scene"): break
                if page.locator('[aria-label="Continuer"]').count(): page.click('[aria-label="Continuer"]'); continue
                it = page.evaluate("() => window.__archipelTest.item")
                if it and page.locator(f'.stage [data-t="{it["target"]}"]').count(): page.click(f'.stage [data-t="{it["target"]}"]'); page.wait_for_timeout(600)
            page.wait_for_selector(".ct svg", timeout=9000); page.wait_for_timeout(500)
            page.evaluate(LANCER, 2600)
            page.mouse.click(*pt(44, 103))    # le tapis démarre, les déchets sortent du tas
        m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

# Les images de la scène du théâtre, depuis l'appui sur l'activité : leur durée et la position du rideau gauche.
RIDEAU = """(ms) => new Promise((ok) => { const t = []; const t0 = performance.now();
  const x = () => { const g = document.querySelector('.tscene [data-p="rideau-g"]'); const m = g && /translate\\(([-\\d.]+)/.exec(g.getAttribute('transform') || ''); return m ? Number(m[1]) : null; };
  const pas = (s) => { t.push([s - t0, x()]); if (s - t0 < ms) requestAnimationFrame(pas); else ok(t); };
  requestAnimationFrame(pas); })"""

def theatre(b, jeu, nom):
    """Lot F : le théâtre animé. On impose la situation (l'orage : éclairs, pluie et trois personnages ; la croyance :
    la scène la plus longue, cinq gestes en chaîne). La scène qui apparaît fait une ou deux images longues (le décor et
    les figurines à décoder : 150 à 400 ms dans Chrome sans carte graphique) ; le rideau attend qu'elles soient passées
    (deux images courtes de suite) pour s'ouvrir. On vérifie qu'il ne bouge pendant aucune image longue, puis on juge ce
    que l'œil voit bouger : le rideau qui s'ouvre et la scène jouée."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"theatre": {"level": 2, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate(f"() => {{ Object.assign(window.__archipelTest, {{ theatre: ['{jeu}'], exercices: 2 }}); }}")
    page.click('[data-isl="coeur"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    m = None
    try:
        page.evaluate("(ms) => { window.__rideau = (" + RIDEAU + ")(ms); }", 1600)
        page.click('[data-act="theatre"]')
        page.wait_for_selector(f'.stage .tscene[data-jeu="{jeu}"] svg', timeout=12000)
        page.wait_for_timeout(1700)
        tr = page.evaluate("() => window.__rideau")
        xs = [x for _, x in tr if x is not None]
        ferme = xs[0] if xs else None
        longues = [(tr[i - 1], tr[i]) for i in range(1, len(tr)) if tr[i][0] - tr[i - 1][0] > 40 and tr[i][1] is not None]
        pendant = [(round(a[0]), round(b_[0])) for a, b_ in longues if a[1] is not None and abs(b_[1] - a[1]) > 0.5]
        if pendant: echecs.append(f"{nom} : le rideau bouge pendant une image longue {pendant}")
        if ferme is not None and not any(x < ferme - 1 for x in xs): echecs.append(f"{nom} : le rideau ne s'est pas ouvert en 1,6 s")
        premiere = round(max((b_[0] - a[0] for a, b_ in longues), default=0))
        page.evaluate(LANCER, 4500)
        page.wait_for_timeout(4800)
        m = page.evaluate("() => window.__mesure")
        m["premiere_image_ms"] = premiere
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_espace(b, quoi, nom):
    """Livraison 6, lot 3 : « Le voyage dans l'espace ». La Terre que l'enfant fait tourner au doigt (une grande image, sous
    l'ombre de la nuit), puis la fusée qui décolle pendant que le ciel s'assombrit."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"espace": {"level": 2, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("(v) => { Object.assign(window.__archipelTest, { espace: [v], exercices: 1, scenes: v.kind !== 'terre' }); }",
                  {"kind": "terre", "cible": "nuit"} if quoi == "terre" else {"kind": "question", "cible": "vie"})
    page.click('[data-isl="ciel"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="espace"]')
    m = None
    try:
        page.wait_for_selector(".stage .es-globe, .stage [data-t=terre]", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1500)
        if quoi == "terre":
            cx, cy, k = page.evaluate("""() => { const t = /rotate\\(([-\\d.]+) ([-\\d.]+) ([-\\d.]+)/.exec(document.querySelector('.stage .es-globe').getAttribute('transform')), s = document.querySelector('.stage .es-svg').getScreenCTM(); return [s.a * t[2] + s.e, s.d * t[3] + s.f, s.a]; }""")
            ou = lambda a: (cx + 130 * k * math.sin(math.radians(a)), cy - 130 * k * math.cos(math.radians(a)))
            page.mouse.move(*ou(40)); page.mouse.down()
            page.evaluate(LANCER, 2600)
            for i in range(110): page.mouse.move(*ou(40 + 35 * math.sin(i / 9))); page.wait_for_timeout(18)
            m = page.evaluate("() => window.__mesure"); page.mouse.up()
        else:
            page.click('.stage [data-t="terre"]')
            page.wait_for_selector(".es-nombre", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1200)
            for v in range(5, 0, -1): page.click(f'.es-nombre[data-nombre="{v}"]'); page.wait_for_timeout(150)
            page.wait_for_selector(".es-scene.part", timeout=15000)
            page.evaluate(LANCER, 2600); page.wait_for_timeout(2700)
            m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_temps(b, quoi, nom):
    """Livraison 6, lot 4 : la roue de l'année, que l'enfant tourne au doigt pendant que deux grands arbres se fondent l'un dans
    l'autre ; les aiguilles de la grande horloge, qui suivent le doigt."""
    act = "calendrier" if quoi == "roue" else "horloge"
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {act: {"level": 3, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("([a, v]) => { Object.assign(window.__archipelTest, { [a]: [v], exercices: 1, scenes: false }); }",
                  [act, {"kind": "roue", "cible": "automne", "depuis": "hiver"} if quoi == "roue" else {"kind": "regler", "cible": "03:30", "depart": "02:00"}])
    page.click('[data-isl="ciel"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click(f'[data-act="{act}"]')
    m = None
    try:
        page.wait_for_selector(".stage .ca-jante, .stage .ho-petite", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1500)
        x, y, k = page.evaluate("""() => { const j = document.querySelector('.stage .ca-jante'), e = (j || document.querySelector('.stage .ho-petite').parentNode).getScreenCTM(); return j ? [e.e, e.f, e.a] : [e.a * 300 + e.e, e.d * 300 + e.f, e.a]; }""")
        r = 110 if quoi == "roue" else 150
        ou = lambda a: (x + r * k * math.sin(math.radians(a)), y - r * k * math.cos(math.radians(a)))
        page.mouse.move(*ou(0)); page.mouse.down()
        page.evaluate(LANCER, 2600)
        for i in range(110): page.mouse.move(*ou(60 * math.sin(i / 9))); page.wait_for_timeout(18)
        m = page.evaluate("() => window.__mesure"); page.mouse.up()
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_miroir(b, quoi, nom):
    """Livraison 6, lot 5 : le trait de l'enfant sur la planche du miroir (l'encre suit le doigt, les points s'allument), puis la
    feuille qui se plie et se rouvre sur l'autre moitié."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"miroir": {"level": 3, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("() => { Object.assign(window.__archipelTest, { miroir: [{ kind: 'dessiner', cible: 'papillon', guide: 'coins', cote: 'droite' }], exercices: 1, scenes: false }); }")
    page.click('[data-isl="atelier"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="miroir"]')
    m = None
    try:
        page.wait_for_selector(".stage .mi-planche", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1500)
        t = (ROOT / "src" / "miroir_formes.ts").read_text().split("export const MOITIES_FORMES")[1]
        c = json.loads(re.search(r"\n  papillon: \{[^\n]*contour: (\[\[.*?\]\])", t)[1]); pts = []
        for (ax, ay), (bx, by) in zip(c, c[1:]): n = max(1, int(math.hypot(bx - ax, by - ay) / 1.4)); pts += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
        r = page.evaluate("() => { const e = document.querySelector('.stage .planche'), q = e.getBoundingClientRect(); return [q.left + e.clientLeft, q.top + e.clientTop, e.clientWidth]; }")
        ou = lambda q: (r[0] + (q[0] + 4) / 108 * r[2], r[1] + (q[1] + 4) / 108 * r[2])
        page.mouse.move(*ou(pts[0])); page.mouse.down()
        if quoi == "encre": page.evaluate(LANCER, 1800)
        for q in pts + [c[-1]]: page.mouse.move(*ou(q)); page.wait_for_timeout(14)
        if quoi == "encre": m = page.evaluate("() => window.__mesure")
        page.mouse.up()
        if quoi == "pli":
            page.wait_for_selector(".stage .mi-plie", timeout=6000); page.evaluate(LANCER, 1700); page.wait_for_timeout(1800); m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_orchestre(b, quoi, nom):
    """Livraison 6, lot 5 : le rideau qui s'ouvre pendant que les notes montent, puis le concert (six instruments qui se balancent,
    chacun sous sa lumière)."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"orchestre": {"level": 1, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("""(concert) => { Object.assign(window.__archipelTest, { orchestre: [{ kind: 'ecouter', cible: 'violon', choix: ['violon', 'piano', 'tambour'] }], exercices: 1, scenes: concert, dureeSon: 1500 }); }""", quoi == "concert")
    page.click('[data-isl="atelier"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="orchestre"]')
    m = None
    try:
        if quoi == "concert": page.wait_for_selector(".stage .or-parade", timeout=12000); page.wait_for_timeout(900); page.click(".stage .es-suite")
        page.wait_for_selector(".stage .or-ferme", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1500)
        if quoi == "rideau": page.click(".stage .or-kiosque"); page.wait_for_timeout(200); page.evaluate(LANCER, 1700); page.wait_for_timeout(500)
        page.click('.stage [data-t="violon"]')
        if quoi == "concert":
            page.wait_for_selector(".stage .or-concert", timeout=15000); page.wait_for_timeout(1500)
            for k in range(6): page.click(f".stage .or-musicien >> nth={k}")
            page.wait_for_timeout(600); page.evaluate(LANCER, 2600); page.wait_for_timeout(2700)
        else: page.wait_for_timeout(1400)
        m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_defis(b, quoi, nom):
    """Livraison 6, lot 6 : un fruit qui suit le doigt au-dessus des paniers et de la maison ; dix pommes cueillies d'affilée,
    qui volent toutes jusqu'au panier."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"defis": {"level": 2, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("(x) => { Object.assign(window.__archipelTest, { defis: [x], exercices: 1, scenes: x.kind === 'plus' }); }", {"kind": "maison", "n": 5} if quoi == "maison" else {"kind": "plus", "paniers": [1, 4]})
    page.click('[data-isl="nombres"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="defis"]')
    m = None
    try:
        page.wait_for_selector(".stage .df-maison, .stage .df-choix", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1200)
        if quoi == "maison":
            page.evaluate(LANCER, 2600)
            x, y = page.evaluate("() => { const r = document.querySelector('.stage .df-pile').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
            g = page.evaluate("() => { const r = document.querySelector('.stage .df-petits').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width * .42]; }")
            page.mouse.move(x, y); page.mouse.down()
            for i in range(110): page.mouse.move(g[0] + g[2] * math.sin(i / 7), g[1] + 40 * math.sin(i / 11)); page.wait_for_timeout(18)
            page.mouse.up()
        else:
            page.click('.stage [data-t="1"]'); page.wait_for_selector(".stage .df-pommier", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(900)
            page.evaluate(LANCER, 2600)
            for k in range(10): page.click(f'.stage [data-pomme="{k}"]', force=True); page.wait_for_timeout(170)
        page.wait_for_timeout(500)
        m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_metiers(b, quoi, nom):
    """Livraison 6, lot 7 : un outil qui suit le doigt au-dessus des trois personnes, qui s'éclairent l'une après l'autre ; Octave et
    ses trois chapeaux, essayés d'affilée."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"metiers": {"level": 2, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("(x) => { Object.assign(window.__archipelTest, { metiers: [x], exercices: 1, scenes: x.kind === 'qui' }); }",
                  {"kind": "rendre", "trois": [{"metier": "boulanger", "outil": "pelle_pain"}, {"metier": "facteur", "outil": "sacoche"}, {"metier": "coiffeur", "outil": "peigne"}]} if quoi == "outil" else {"kind": "qui"})
    page.click('[data-isl="decouvertes"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="metiers"]')
    m = None
    try:
        page.wait_for_selector(".stage .me-piece, .stage .me-carte", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1200)
        if quoi == "outil":
            page.evaluate(LANCER, 2600)
            x, y = page.evaluate("() => { const r = document.querySelector('.stage .me-piece').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
            g = page.evaluate("() => { const l = Array.from(document.querySelectorAll('.stage .me-place')).map((e) => e.getBoundingClientRect()); const a = Math.min(...l.map((r) => r.left)), b = Math.max(...l.map((r) => r.right)); return [(a + b) / 2, l[0].top + l[0].height / 2, (b - a) * .42]; }")
            page.mouse.move(x, y); page.mouse.down()
            for i in range(110): page.mouse.move(g[0] + g[2] * math.sin(i / 7), g[1] + 40 * math.sin(i / 11)); page.wait_for_timeout(18)
            page.mouse.move(2, 2); page.mouse.up()
        else:
            page.click(f'.stage [data-t="{page.evaluate("() => window.__archipelTest.item.cible")}"]')
            page.wait_for_selector(".stage .me-chapeaux", timeout=20000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1200)
            page.evaluate(LANCER, 2600)
            for k in range(2): page.click(f".stage .me-chapeaux [data-t] >> nth={k}", force=True); page.wait_for_timeout(1100)
        page.wait_for_timeout(500)
        m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def scene_cassetetes(b, quoi, nom):
    """Livraison 6, lot 6 : la balance qui se balance pendant que l'enfant ajoute des cubes ; une image qui suit le doigt au-dessus
    d'une grille de seize cases, qui s'éclairent l'une après l'autre."""
    data = json.loads(json.dumps(DATA))
    data["profiles"][0]["stairs"] = {"cassetetes": {"level": 5, "up": 0, "down": 0}}
    ctx, page = ouvrir(b, data)
    page.evaluate("(x) => { Object.assign(window.__archipelTest, { cassetetes: [x], exercices: 1, scenes: false }); }", {"kind": "equilibre", "jouet": "robot", "cubes": 6} if quoi == "balance" else {"kind": "grille", "n": 4})
    page.click('[data-isl="enigmes"] .ile-zone', force=True)
    page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(900)
    page.click('[data-act="cassetetes"]')
    m = None
    try:
        page.wait_for_selector(".stage .ct-balance, .stage .ct-grille", timeout=12000); page.wait_for_selector(".garde-appui", state="detached"); page.wait_for_timeout(1500)
        page.evaluate(LANCER, 2600)
        if quoi == "balance":
            for _ in range(5): page.click(".stage .ct-plus"); page.wait_for_timeout(480)
        else:
            x, y = page.evaluate("() => { const r = document.querySelector('.stage .ct-piece').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
            g = page.evaluate("() => { const r = document.querySelector('.stage .ct-grille').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width * .38]; }")
            page.mouse.move(x, y); page.mouse.down()
            for i in range(110): page.mouse.move(g[0] + g[2] * math.sin(i / 7), g[1] + g[2] * math.sin(i / 11)); page.wait_for_timeout(18)
            page.mouse.move(2, 2); page.mouse.up()
        page.wait_for_timeout(500)
        m = page.evaluate("() => window.__mesure")
    except Exception as e:
        echecs.append(f"{nom} : la scène n'a pas pu être jouée ({str(e).splitlines()[0][:120]})")
    ctx.close()
    return m

def demarrage(b):
    """Livraison 5 : de l'ouverture de la page à l'accueil (les prénoms affichés), puis de l'appui sur le prénom à la
    carte prête (Plume a fini de se poser). Moyenne de trois ouvertures à froid."""
    accueil, carte = [], []
    for _ in range(3):
        ctx = b.new_context(viewport={"width": 1194, "height": 834}, device_scale_factor=2)
        ctx.add_init_script(INIT)
        page = ctx.new_page()
        t0 = time.time()
        page.goto(PAGE.as_uri()); page.wait_for_selector(".kid")
        accueil.append((time.time() - t0) * 1000)
        t1 = time.time()
        page.click(".kid"); page.wait_for_selector("[data-isl]"); page.wait_for_selector(".garde-appui", state="detached")
        carte.append((time.time() - t1) * 1000)
        ctx.close()
    return round(sum(accueil) / 3), round(sum(carte) / 3)

echecs, lignes = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, headless=True)
    for ile in ILES:
        res = {"ile": ile}
        for mode in ("vivant", "reduit"):
            ctx = b.new_context(viewport={"width": 1194, "height": 834}, device_scale_factor=2, reduced_motion="reduce" if mode == "reduit" else "no-preference")
            ctx.add_init_script(INIT)
            page = ctx.new_page()
            # servi depuis le disque : on lit le poids réel des fichiers d'images
            page.goto(PAGE.as_uri()); page.wait_for_timeout(600)
            page.click(".kid"); page.wait_for_timeout(1900)
            page.wait_for_selector(".garde-appui", state="detached")
            page.click(f'[data-isl="{ile}"]', force=True)
            page.wait_for_selector(".ile-ecran"); page.wait_for_timeout(1500)
            if mode == "vivant":
                res["animations"] = page.evaluate("() => document.getAnimations().filter((a) => a.playState === 'running').length")
                res["hors_compositeur"] = sorted(set(page.evaluate(PROPRIETES)))
                # une surprise en cours pendant la mesure (la plus lourde : le dauphin et ses gerbes)
                page.evaluate("() => { const v = document.querySelector('.ile-ecran')._vivant; v.sansSurprises(); v.jouer('dauphin'); }")
            m = page.evaluate(MESURE, 6000)
            res[mode] = m
            ctx.close()
        res["poids_ko"], res["dont_vivant_ko"] = poids(ile)
        v, r = res["vivant"], res["reduit"]
        lignes.append(res)
        print(f"{ile:12} {res['animations']:3} animations · vivant {v['ips']:3} i/s (p95 {v['p95']} ms, max {v['max']} ms) · réduit {r['ips']:3} i/s"
              f" · tâches longues {v['longues']} · {res['poids_ko']} Ko d'images (dont {res['dont_vivant_ko']} pour le décor vivant)"
              f" · hors compositeur : {res['hors_compositeur'] or 'aucune'}")
        if res["hors_compositeur"]:
            echecs.append(f"{ile} : propriétés animées hors compositeur {res['hors_compositeur']}")
        juger(ile, v)
    ile, m = vol(b)
    print(f"vol de Plume vers {ile:8} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
    juger("vol de Plume", m)
    lignes.append({"vol": ile, **m})
    m = eruption(b)
    if m:
        print(f"éruption du volcan     : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
        juger("éruption du volcan", m)
        lignes.append({"eruption": True, **m})
    for act, nom in (("goutte", "pluie de la goutte"), ("dechets", "tapis du centre de tri")):
        m = scene_lot_e(b, act, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"scene": act, **m})
    for jeu, nom in (("orage", "théâtre : l'orage"), ("croyance", "théâtre : la croyance")):
        m = theatre(b, jeu, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}"
                  f" · image longue à l'apparition {m['premiere_image_ms']} ms, rideau encore fermé")
            juger(nom, m)
            lignes.append({"theatre": jeu, **m})
    for quoi, nom in (("terre", "la Terre qui tourne"), ("fusee", "la fusée qui décolle")):
        m = scene_espace(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"espace": quoi, **m})
    for quoi, nom in (("roue", "la roue de l'année"), ("aiguilles", "les aiguilles au doigt")):
        m = scene_temps(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"temps": quoi, **m})
    for quoi, nom in (("encre", "l'encre du miroir"), ("pli", "la feuille qui se plie")):
        m = scene_miroir(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"miroir": quoi, **m})
    for quoi, nom in (("rideau", "le rideau du kiosque"), ("concert", "le concert")):
        m = scene_orchestre(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"orchestre": quoi, **m})
    for quoi, nom in (("balance", "la balance et ses cubes"), ("grille", "l'image sur la grille")):
        m = scene_cassetetes(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"cassetetes": quoi, **m})
    for quoi, nom in (("maison", "un fruit sur la maison"), ("cueillette", "la cueillette")):
        m = scene_defis(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"defis": quoi, **m})
    for quoi, nom in (("outil", "un outil sur les métiers"), ("chapeaux", "Octave et ses chapeaux")):
        m = scene_metiers(b, quoi, nom)
        if m:
            print(f"{nom:22} : {m['ips']:3} i/s (p95 {m['p95']} ms, max {m['max']} ms) · tâches longues {m['longues']}")
            juger(nom, m)
            lignes.append({"metiers": quoi, **m})
    a, c = demarrage(b)
    print(f"démarrage              : accueil en {a} ms, carte prête {c} ms après l'appui (index.html {round((PAGE).stat().st_size / 1024)} Ko)")
    if a > 3000: echecs.append(f"démarrage : l'accueil met {a} ms")
    lignes.append({"demarrage": {"accueil_ms": a, "carte_ms": c, "index_ko": round(PAGE.stat().st_size / 1024)}})
    b.close()
if len(sys.argv) > 1:
    Path(sys.argv[1]).write_text(json.dumps(lignes, ensure_ascii=False, indent=1) + "\n")
print(f"{len(echecs)} échec(s) : {echecs}" if echecs else "OK")
sys.exit(1 if echecs else 0)
