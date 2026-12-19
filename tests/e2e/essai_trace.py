"""Test de bout en bout (livraison 6, lot 1) : la page cachée de l'essai du tracé (…#essai-trace), au doigt.
Comme sur l'iPad Pro 11 (paysage 1194 × 834, portrait 834 × 1194), avec des événements tactiles (pas la souris) :
- le L suivi trait après trait : réussi ;
- le O fait à l'envers : réussi quand même (le sens est montré, pas exigé), et la page dit « à l'envers » ;
- une paume posée la première, loin du modèle, puis le doigt sur le 1 : le doigt est suivi, le 1 est réussi ;
- le doigt trace le L, une paume se pose sur sa barre en cours de route : le doigt garde son trait ;
- un trait posé loin du modèle s'efface (« trop loin ») ;
- « Copier les tracés » donne un texte JSON avec les points, leurs temps et la taille du contact (et la paume écartée) ;
- en portrait : la planche tient dans l'écran, rien ne déborde, le 8 se trace ;
- les boutons de l'adulte font au moins 48 px ; axe-core (WCAG 2.1 A et AA) ne trouve aucun défaut grave, dans les
  deux orientations ; l'appli normale ne montre pas cette page.

Usage : python3 tests/e2e/essai_trace.py [dist/index.html]
"""
import os, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist" / "index.html").resolve()
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
SHOTS = ROOT / "tests" / "e2e" / "shots-trace"
AXE = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text()
AUDIT = """async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', '));
}"""

def auditer(page, nom):
    page.add_script_tag(content=AXE)
    graves = page.evaluate(AUDIT)
    check(not graves, f"{nom} : axe-core, aucun défaut grave{(' ; ' + str(graves)) if graves else ''}")
SHOTS.mkdir(parents=True, exist_ok=True)

errors, vus = [], []
def check(cond, msg):
    vus.append(msg)
    if not cond: errors.append(msg)
    print(("OK   " if cond else "ÉCHEC"), msg)

# Les traits du modèle affiché, en points de l'écran (le corps du caractère : un chemin par trait, dans l'ordre).
TRAITS_JS = """() => Array.from(document.querySelectorAll('.pl-corps path')).map((p) => {
  const L = p.getTotalLength(), m = p.getScreenCTM(), out = [];
  for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength(L * i / 40); out.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
  return out;
})"""

# Un bouton, le résultat ou le texte qui passe sous la planche, ou un bouton qui sort de sa colonne.
CHEVAUCHE_JS = """() => {
  const pl = document.querySelector('.planche').getBoundingClientRect(), out = [];
  const sur = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  for (const el of document.querySelectorAll('.et-page button, .et-resultat, .et-texte, .et-compte')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue; // caché
    if (sur(r, pl)) out.push('sous la planche : ' + el.textContent.slice(0, 20));
    const col = el.closest('.et-gauche, .et-droite');
    if (col) { const c = col.getBoundingClientRect(); if (r.left < c.left - 1 || r.right > c.right + 1) out.push('hors colonne : ' + el.textContent.slice(0, 20)); }
  }
  return out.length ? out : null;
}"""

def toucher(cdp, pts, rayon=10):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1], "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    for x, y in pts[1:]:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "radiusX": rayon, "radiusY": rayon, "force": 1}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

def ouvrir(browser, vp):
    ctx = browser.new_context(viewport=vp, device_scale_factor=2, has_touch=True)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(PAGE.as_uri() + "#essai-trace")
    page.wait_for_selector(".et-page .planche")
    page.wait_for_timeout(500)  # la garde des doubles appuis (400 ms)
    return ctx, page, ctx.new_cdp_session(page)

def choisir(page, c):
    page.click(f'[data-car="{c}"]'); page.wait_for_timeout(120)

def resultat(page):
    return page.inner_text(".et-resultat")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, args=["--autoplay-policy=no-user-gesture-required"])

    # ---------- Paysage ----------
    ctx, page, cdp = ouvrir(browser, {"width": 1194, "height": 834})
    check(page.locator("[data-car]").count() == 16, "seize caractères à essayer (six lettres, quatre chiffres, six cursives)")
    traits = page.evaluate(TRAITS_JS)
    check(len(traits) == 2, "le L a deux traits")
    for t in traits: toucher(cdp, t); page.wait_for_timeout(60)
    check("Réussi" in resultat(page), f"le L suivi au doigt est réussi : {resultat(page)[:80]}")
    page.screenshot(path=str(SHOTS / "paysage-L.png"))

    choisir(page, "O")
    (o,) = page.evaluate(TRAITS_JS)
    toucher(cdp, list(reversed(o)))
    page.wait_for_timeout(80)
    r = resultat(page)
    check("Réussi" in r and "à l'envers" in r, f"le O fait à l'envers est réussi, et la page le dit : {r[:120]}")

    choisir(page, "1")
    (un,) = page.evaluate(TRAITS_JS)
    boite = page.locator(".planche").bounding_box()
    paume = {"x": boite["x"] + boite["width"] * 0.9, "y": boite["y"] + boite["height"] * 0.92, "radiusX": 45, "radiusY": 45, "force": 1, "id": 1}
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [paume]})
    doigt = lambda q: {"x": q[0], "y": q[1], "radiusX": 9, "radiusY": 9, "force": 1, "id": 2}
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [paume, doigt(un[0])]})
    for q in un[1:]:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [paume, doigt(q)]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [paume]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(80)
    check("Réussi" in resultat(page), f"une paume posée la première, puis le doigt sur le 1 : le doigt est suivi, le 1 est réussi ({resultat(page)[:60]})")

    # le doigt descend la barre du L ; une paume se pose sur la barre du bas en cours de route
    choisir(page, "L")
    (barre, bas) = page.evaluate(TRAITS_JS)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [doigt(barre[0])]})
    for q in barre[1:12]:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [doigt(q)]})
    paume2 = {"x": bas[len(bas) // 2][0], "y": bas[len(bas) // 2][1], "radiusX": 45, "radiusY": 45, "force": 1, "id": 1}
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [doigt(barre[12]), paume2]})
    for q in barre[13:]:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [doigt(q), paume2]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [paume2]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(80)
    r = resultat(page)
    check(", fait" in r.split("·")[0] and r.startswith("Trait 1"),
          f"une paume posée sur le L pendant que le doigt trace : le doigt garde son trait ({r[:70]})")

    # une lettre cursive : le e, dans son sens, puis à l'envers
    choisir(page, "e")
    (e_,) = page.evaluate(TRAITS_JS)
    toucher(cdp, e_)
    page.wait_for_timeout(80)
    check("Réussi" in resultat(page), f"le e cursif suivi au doigt est réussi : {resultat(page)[:70]}")
    page.click("text=Effacer"); page.wait_for_timeout(100)
    toucher(cdp, list(reversed(e_)))
    page.wait_for_timeout(80)
    check("le sens compte" in resultat(page), f"le e cursif fait à l'envers n'est pas réussi, et la page dit pourquoi : {resultat(page)[:70]}")
    page.screenshot(path=str(SHOTS / "paysage-e-cursif.png"))

    choisir(page, "E")
    loin = [(boite["x"] + boite["width"] * 0.95, boite["y"] + boite["height"] * (0.2 + 0.6 * k / 10)) for k in range(11)]
    toucher(cdp, loin)
    page.wait_for_timeout(80)
    check("trop loin" in resultat(page), "un trait posé loin du modèle s'efface (« trop loin »)")

    page.click(".et-copier"); page.wait_for_timeout(200)
    texte = page.input_value(".et-texte")
    try:
        data = json.loads(texte)
    except Exception:
        data = {}
    ok = data.get("v") == 2 and len(data.get("essais", [])) >= 3
    check(ok, f"« Copier les tracés » donne le texte JSON des essais ({len(data.get('essais', []))} essais)")
    if ok:
        e0 = data["essais"][0]
        p0 = e0["traits"][0]["p"]
        check(e0["g"] == "L" and e0["ok"] and e0["o"] == "paysage" and len(e0["traits"]) == 2 and len(p0) % 3 == 0 and len(p0) >= 30 and e0["traits"][0]["i"]["w"] > 0,
              "chaque essai garde ses traits : points et temps (à la suite), taille du contact, orientation")
        un = next((e for e in data["essais"] if e["g"] == "1"), None)
        check(un is not None and any(tr.get("annule") and tr["i"]["w"] >= 60 for tr in un["traits"]),
              "la paume écartée est dans le texte copié, marquée « annulée », avec sa taille")
        check("reglages" in data and data["reglages"]["rayons"]["COUVRE"] == 0.8, "le texte copié donne les réglages de la correction")
        check(len(texte) < 60000, f"le texte copié reste léger ({len(texte)} caractères pour {len(data['essais'])} essais)")
    check(not page.evaluate(CHEVAUCHE_JS), "en paysage, rien ne passe sous la planche ni ne sort de sa colonne")
    petits = page.evaluate("""() => Array.from(document.querySelectorAll('.et-page button')).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5; }).map((b) => b.textContent)""")
    check(not petits, f"les boutons de l'adulte font au moins 48 px{(' ; trop petits : ' + str(petits)) if petits else ''}")
    auditer(page, "en paysage, après des essais et le texte copié")
    ctx.close()

    # ---------- Portrait ----------
    ctx, page, cdp = ouvrir(browser, {"width": 834, "height": 1194})
    b = page.locator(".planche").bounding_box()
    check(b["x"] >= 0 and b["y"] >= 0 and b["x"] + b["width"] <= 834 and b["y"] + b["height"] <= 1194 and b["width"] >= 500,
          f"en portrait, la planche tient dans l'écran ({round(b['width'])} px de côté)")
    check(not page.evaluate(CHEVAUCHE_JS), "en portrait, rien ne passe sous la planche ni ne sort de sa colonne")
    deborde = page.evaluate("() => document.documentElement.scrollWidth > innerWidth")
    check(not deborde, "en portrait, rien ne déborde sur le côté")
    choisir(page, "8")
    (huit,) = page.evaluate(TRAITS_JS)
    toucher(cdp, huit)
    page.wait_for_timeout(80)
    check("Réussi" in resultat(page), f"en portrait, le 8 se trace d'un trait : {resultat(page)[:60]}")
    page.screenshot(path=str(SHOTS / "portrait-8.png"))
    auditer(page, "en portrait")
    ctx.close()

    # ---------- L'appli normale ne montre pas la page ----------
    ctx = browser.new_context(viewport={"width": 1194, "height": 834})
    page = ctx.new_page()
    page.goto(PAGE.as_uri()); page.wait_for_timeout(600)
    check(page.locator(".et-page").count() == 0, "l'appli normale ne montre pas l'essai du tracé")
    ctx.close()
    browser.close()

print(f"\n{len(vus) - len(errors)}/{len(vus)} vérifications réussies")
sys.exit(1 if errors else 0)
