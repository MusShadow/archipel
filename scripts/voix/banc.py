#!/usr/bin/env python3
# Le banc d'écoute : 26 phrases de l'appli, dites par six voix de Google et par la voix actuelle, à écouter à l'aveugle (de A à G).
# VOIX_TOUR=2 : la deuxième écoute, plus courte (12 phrases) : la préférée de la première contre les onze autres voix de femme de sa famille.
# Sortie, hors du dépôt (VOIX_BANC, sinon /home/claude/voix/banc, ou banc-2) :
#   page.html     la page d'écoute, un seul fichier, à montrer au propriétaire (page privée) ; aucun nom de voix dedans
#   mesures.json  ce que la reconnaissance vocale a entendu, lettre par lettre ; aucun nom non plus
#   cle.json      quelle voix se cache derrière chaque lettre, et tout ce qui la trahirait : à n'ouvrir qu'après son choix (il voit ce
#                 que la session affiche)
#
#   python3 scripts/voix/banc.py              → essai à blanc : les phrases, les caractères ; rien n'est envoyé
#   python3 scripts/voix/banc.py --envoyer    → appelle Google, mesure, écrit la page ; relancer reprend où on en était
#   python3 scripts/voix/banc.py --cle        → après son choix : les noms, les débits, la régularité, l'effet de la prononciation dictée
#   python3 scripts/voix/banc.py --cle=page.html → la même chose si la machine a été effacée : la clé voyage, illisible, dans la page publiée
# Répétition sans Google : scripts/voix/faux_google.py.
import base64, hashlib, json, os, random, re, statistics, string, subprocess, sys, time, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ["VOIX_MOTEUR"] = "supertonic"  # generer.py sert ici à la voix actuelle et au contrôle ; Google passe par voix_google.py
import compteur, generer as g, voix_google as vg

TOUR = os.environ.get("VOIX_TOUR", "1")
if TOUR not in ("1", "2"): sys.exit("Arrêt. VOIX_TOUR vaut 1 (la première écoute) ou 2 (la deuxième).")
BANC = os.environ.get("VOIX_BANC", "/home/claude/voix/banc" + ("-2" if TOUR == "2" else "") + ("-repetition" if vg.REPETITION else ""))
TRAVAIL = "banc"
VOIX = ["fr-FR-Chirp3-HD-Leda", "fr-FR-Chirp3-HD-Sulafat", "fr-FR-Chirp3-HD-Erinome", "fr-FR-Studio-A", "fr-FR-Neural2-F", "fr-FR-Wavenet-F"]
ACTUELLE = "Supertonic 3 · F1 (la voix actuelle)"

# Ce qu'on teste, la phrase telle qu'elle est dans voix/clips.json, et pour les mots difficiles la prononciation à dicter.
PHRASES = [
    ("Longue consigne", "Au centre de tri, des machines et des agents de tri font le tri, sur un grand tapis : le plastique, le métal, le papier et le carton.", None),
    ("Longue consigne", "Mets dix oranges dans le panier, puis touche la coche.", None),
    ("Encouragement", "Tu n'as rien lâché, et tu as trouvé !", None),
    ("Encouragement", "Bravo, tu as continué à chercher.", None),
    ("Question", "On part en voyage ?", None),
    ("Question", "À ton avis, qu'est-ce qui est le plus lourd : le grand ballon, ou le petit œuf ?", None),
    ("Syllabe seule", "ba", {"ba": "ba"}),
    ("Syllabe seule", "an", {"an": "ɑ̃"}),
    ("Syllabe seule", "pu !", {"pu": "py"}),
    ("Syllabe seule", "mo.", {"mo": "mo"}),
    ("Syllabe seule", "vé !", {"vé": "ve"}),
    ("Nombre", "sept", {"sept": "sɛt"}),
    ("Nombre", "cent", {"cent": "sɑ̃"}),
    ("Nombre", "soixante-dix-sept", {"soixante-dix-sept": "swasɑ̃tdisɛt"}),
    ("Consonne finale", "Ça, c'est Vénus.", {"Vénus": "venys"}),
    ("Consonne finale", "Les coquilles d'œuf.", {"d'œuf": "dœf"}),
    ("Consonne finale", "Bravo, tu as fini l'ours !", {"l'ours": "luʁs"}),
    ("Liaison", "Aigu, comme un petit oiseau.", {"petit oiseau": "pətitwazo"}),
    ("Liaison", "Il est vingt heures.", {"vingt heures": "vɛ̃tœʁ"}),
    ("Liaison", "La nuit, on voit la Lune et les étoiles.", None),
    ("Mot difficile", "Touche la petite aiguille.", {"aiguille": "eɡɥij"}),
    ("Mot difficile", "Le pot de yaourt est en plastique.", {"yaourt": "jauʁt"}),
    ("Mot difficile", "Voici le didgeridoo.", {"didgeridoo": "didʒeʁidu"}),
    ("Mot difficile", "Ça, c'est août.", {"août": "ut"}),
    ("Mot difficile", "Trouve-le, et touche-le !", {"Trouve-le": "tʁuvlə", "touche-le": "tuʃlə"}),
    ("Recollée au son « m »", "Mouton commence par :", None),
]
# Dites quatre fois, pour voir si la voix reste la même d'une fois à l'autre.
REPETEES = ["ba", "an", "pu !", "mo.", "vé !", "sept", "cent", "soixante-dix-sept", "Ça, c'est Vénus.", "Les coquilles d'œuf.", "Tu n'as rien lâché, et tu as trouvé !"]
PRISES = 4
A_REPETER = set(VOIX)
ETALONS = [PHRASES[0][1], PHRASES[5][1]]  # dites d'abord au débit normal, pour régler chaque voix sur le débit de la voix actuelle
ESSAIS, RESERVE = 10, 1000  # un son muet (generer.py, « muet ») se redemande : dix prises au plus, et 1 000 caractères de plus en tout
SON_RECOLLE, BLANC_SON = "m", 0.12        # comme dans l'appli : 120 ms entre la phrase et le son (src/voix.ts, GAP_SON)

INTRO = "Sept voix mélangées, dont celle d'aujourd'hui."
if TOUR == "2":
    # La préférée du 30 décembre, et les voix que la première écoute avait laissées de côté. Surtout des syllabes : l'appli apprend à lire.
    # Seule la préférée est redite quatre fois, pour la mesurer : à l'écran, cela la trahirait. Ses sons de la première écoute resservent.
    PREFEREE = "fr-FR-Chirp3-HD-Sulafat"
    VOIX = [PREFEREE] + [f"fr-FR-Chirp3-HD-{n}" for n in "Achernar Aoede Autonoe Callirrhoe Despina Gacrux Kore Laomedeia Pulcherrima Vindemiatrix Zephyr".split()]
    ACTUELLE, A_REPETER, INTRO = None, {PREFEREE}, "Douze voix mélangées, dont ta préférée de la première écoute."
    COURTES = ["Mets dix oranges dans le panier, puis touche la coche.", "Tu n'as rien lâché, et tu as trouvé !",
               "À ton avis, qu'est-ce qui est le plus lourd : le grand ballon, ou le petit œuf ?", "ba", "an", "pu !", "mo.", "vé !", "cent",
               "Les coquilles d'œuf.", "Touche la petite aiguille.", "Mouton commence par :"]
    PHRASES = [next(p for p in PHRASES if p[1] == t) for t in COURTES]

CLIPS = {c["say"]: c for c in json.load(open(os.path.join(g.ROOT, "voix/clips.json"), encoding="utf-8")) if not c["say"].startswith("⟨")}
absentes = [t for _, t, _ in PHRASES if t not in CLIPS]
if absentes: sys.exit(f"Ces phrases ne sont plus dans l'appli (voix/clips.json) : {absentes}")


def demandes(voix):
    """Tout ce qu'on demande à une voix, une fois son débit réglé : (contenu, phrase d'origine, prise)."""
    out = [(vg.PORTEUSE, vg.PORTEUSE, 0)]
    out += [(t, t, 0) for _, t, _ in PHRASES]
    out += [(vg.dicter(t, d), t, 0) for _, t, d in PHRASES if d]
    if voix in A_REPETER: out += [(t, t, p) for p in range(1, PRISES) for t in REPETEES]
    return out


def besoins():
    """Au plus, par voix : (appels, caractères), et les caractères par famille. Ce qui est déjà dans le cache ne repart pas."""
    par_voix, out = {v: (len(demandes(v)) + len(ETALONS), sum(len(c) for c, *_ in demandes(v)) + sum(map(len, ETALONS))) for v in VOIX}, {}
    for v in VOIX: out[compteur.famille(v)] = out.get(compteur.famille(v), 0) + par_voix[v][1]
    if "chirp3-hd" in out: out["chirp3-hd"] += RESERVE  # la seule famille qui rend des silences
    return par_voix, out


def parlante(voix, contenu, origine, reserve):
    """La première prise qui n'est pas un silence : (son, silences entendus avant elle). Comme dans le pack, un silence se redemande."""
    for prise in range(ESSAIS):
        if prise and not voix.deja_fait(contenu, prise):
            if reserve["reste"] < len(contenu): return x, prise
            reserve["reste"] -= len(contenu)
        x = flottants(voix.dire(contenu, origine, prise)[0])
        if not g.muet(x): return x, prise
    return x, ESSAIS


def flottants(pcm): return np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768


def mp3_du_pack():
    """Les clips publiés de la voix actuelle, tels que l'iPad les joue."""
    out = os.path.join(g.ROOT, "public/voix")
    index = json.load(open(os.path.join(out, next(f for f in os.listdir(out) if f.startswith("index-") and f.endswith(".json"))), encoding="utf-8"))
    def lire(cle):
        paquet, debut, longueur, _ms = index["clips"][cle]
        with open(os.path.join(out, index["paquets"][paquet]["nom"]), "rb") as f: f.seek(debut); return f.read(longueur)
    return lire


def decoder(mp3):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", "24000", "-"], input=mp3, capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


def encoder(x):
    chemin = os.path.join(BANC, "clip.mp3"); g.encode(x, 24000, chemin)
    with open(chemin, "rb") as f: return f.read()


def hauteur(x, sr=24000):
    """Hauteur médiane de la voix (Hz), par autocorrélation ; None si rien n'est chanté assez nettement."""
    w, pas, notes = int(sr * 0.04), int(sr * 0.01), []
    for i in range(0, len(x) - w, pas):
        y = x[i:i + w] - np.mean(x[i:i + w]); e = float(np.dot(y, y))
        if e < 1e-3 * w * 0.01: continue
        r = np.fft.irfft(np.abs(np.fft.rfft(y, 2 * w)) ** 2)[:w] / (e * (1 - np.arange(w) / w))
        a, b = sr // 420, sr // 130; q = r[a:b]
        # le premier sommet presque aussi haut que le plus haut : sinon on entend une octave trop bas
        k = next((i for i in range(1, len(q) - 1) if q[i] >= 0.9 * q.max() and q[i] >= q[i - 1] and q[i] >= q[i + 1]), None)
        if k and q[k] > 0.6: notes.append(sr / (a + k))
    return statistics.median(notes) if len(notes) >= 3 else None


def controle(x, clip, muette):
    """Part de sons faux selon la reconnaissance vocale, et ce qu'elle a entendu. Un silence, ou rien d'entendu : tout est faux, comme pour le pack."""
    if muette: return 1.0, ""
    court = clip["words"] <= 2; per, entendu = g.check(x, 24000, clip["say"], court, g.expected_of(clip["say"]))
    return 1.0 if g.rien_entendu(entendu, court) else round(per, 3), entendu


def suspect(per, clip): return per > (0.2 if clip["words"] <= 2 else 0.15)


def mesurer_voix(dire, publie=None, repeter=True, muette=lambda contenu: False):
    """Les sons d'une voix pour la page, ses mesures, et ce qui la trahirait. dire(contenu, origine, prise) rend le son prêt à jouer, ou
    None si Google refuse une balise ; sans numéro de prise, la première qui n'est pas un silence. publie(phrase) : pour la voix actuelle,
    le clip du pack tel quel. Ses corrections sont déjà dedans : le même son est mis des deux côtés (texte normal, prononciation dictée),
    pour ne pas la trahir."""
    g._carrier = (dire(vg.PORTEUSE, vg.PORTEUSE), 24000)
    page, mesure, secret = {"sons": [], "dictees": [], "prises": []}, {"phrases": []}, {"dictees": []}
    son_m = decoder(mp3_du_pack()(f"⟨{SON_RECOLLE}⟩|."))
    for groupe, t, d in PHRASES:
        clip, x = CLIPS[t], dire(t, t)
        per, entendu = controle(x, clip, muette(t))
        mesure["phrases"].append({"phrase": t, "ms": round(len(x) / 24), "erreur": per, "entendu": entendu, "suspect": suspect(per, clip)})
        if groupe.startswith("Recollée"): son = encoder(np.concatenate([x, np.zeros(int(24000 * BLANC_SON), np.float32), son_m]))
        else: son = publie(t) if publie else encoder(x)
        page["sons"].append(son)
        if not d: page["dictees"].append(None); continue
        if publie: page["dictees"].append(son); continue
        y = dire(vg.dicter(t, d), t); dictee, entendu = (None, "(refusée par Google)") if y is None else controle(y, clip, muette(vg.dicter(t, d)))
        # Une balise refusée ne se voit pas dans la page (elle désignerait la voix) : le texte normal est rejoué.
        page["dictees"].append(encoder(y) if y is not None else son)
        secret["dictees"].append({"phrase": t, "normale": per, "dictee": dictee, "entendu": entendu})
    if not repeter: secret["variation"] = None; return page, mesure, secret
    durees, hauteurs = [], []
    for t in REPETEES:
        prises = [dire(t, t, p) for p in range(PRISES)]
        page["prises"].append([encoder(y) for y in prises])
        durees.append(statistics.pstdev(map(len, prises)) / statistics.mean(map(len, prises)))
        h = [v for v in map(hauteur, prises) if v]
        if len(h) >= 2: hauteurs.append(statistics.pstdev([12 * np.log2(v / 440) for v in h]))
    # Zéro pile pour une voix qui se répète à l'identique : cela aussi désignerait sa famille.
    secret["variation"] = {"duree_pourcent": round(100 * statistics.mean(durees), 1), "hauteur_demi_tons": round(statistics.mean(hauteurs), 2) if hauteurs else None}
    return page, mesure, secret


def regler_debit(voix, actuel):
    """Le débit qui donne à cette voix la même durée que la voix actuelle, sur deux phrases."""
    normale = sum(len(g.post(flottants(voix.dire(t)[0]), 24000)) for t in ETALONS)
    return min(1.15, max(0.8, round(normale / sum(len(actuel(t)) for t in ETALONS), 2)))


def lancer(c):
    os.makedirs(BANC, exist_ok=True)
    pack = mp3_du_pack(); actuel = lambda t: decoder(pack(CLIPS[t]["key"]))
    # Un seul compteur, une seule cadence et une seule fin de série pour toutes les voix.
    commun = {"envoyer": True, "compteur": c, "cadence": vg.cadence_en_cours(), "fin": time.monotonic() + 60 * float(os.environ.get("VOIX_MINUTES", "9"))}
    pages, mesures, secrets, prets, reserve, restent = {}, {}, {}, {}, {"reste": RESERVE}, set()
    for nom in VOIX:
        debit = regler_debit(vg.ouvrir(nom, TRAVAIL, 1.0, **commun), actuel)
        v = vg.ouvrir(nom, TRAVAIL, debit, **commun)
        # Quelques phrases redites d'abord : si toutes sont identiques à la première prise, les suivantes ne partent pas.
        reprises = [d for d in demandes(nom) if d[2] > 0]
        for suite in ([d for d in demandes(nom) if d[2] == 0], reprises[:vg.PREUVES], reprises[vg.PREUVES:]): v.precharger(suite)
        prets[nom] = v; print(f"{nom} : débit {debit}, sons reçus", flush=True)
    for nom, v in prets.items():
        silences = {}
        def dire(contenu, origine, prise=None):
            try:
                if prise is not None: return g.post(flottants(v.dire(contenu, origine, prise)[0]), 24000)
                x, n = parlante(v, contenu, origine, reserve)
            except vg.TexteRefuse: return None  # noté dans cle.json, rien à l'écran
            if n: silences[vg.texte_dit(contenu) + (" (dictée)" if contenu != origine else "")] = n
            if g.muet(x): restent.add((v.voix, contenu))
            return g.post(x, 24000)
        pages[nom], mesures[nom], secrets[nom] = mesurer_voix(dire, repeter=nom in A_REPETER, muette=lambda contenu: (nom, contenu) in restent)
        secrets[nom].update({"silences": silences, "debit": v.debit, "toujours_pareille": v.toujours_pareil()}); print(f"{nom} : mesurée", flush=True)
    if ACTUELLE: mesurer_l_actuelle(actuel, pack, pages, mesures, secrets)
    # Dans la deuxième écoute, toutes les voix sont de la même famille : la page peut écrire lesquelles n'ont rien dit. Dans la première, cela la trahirait.
    ecrire(pages, mesures, secrets, restent if TOUR == "2" else set())
    if restent: print(f"Jamais dites par au moins une voix, même redemandées (le dire avec la page) : {', '.join(sorted({vg.texte_dit(c) + (' (dictée)' if c.startswith('<') else '') for _, c in restent}))}")


def mesurer_l_actuelle(actuel, pack, pages, mesures, secrets):
    """La voix actuelle : ses clips publiés ; ses autres prises demandent le modèle Supertonic (installer.sh sans « controle »)."""
    def dire(contenu, origine, prise=0):
        if contenu != vg.PORTEUSE and prise == 0: return actuel(origine)
        x, sr = g.synth(g.fix_text(contenu)); y = g.post(x, sr)
        return np.interp(np.linspace(0, len(y) - 1, int(len(y) * 24000 / sr)), np.arange(len(y)), y).astype(np.float32)
    g._carrier = None
    pages[ACTUELLE], mesures[ACTUELLE], secrets[ACTUELLE] = mesurer_voix(dire, publie=lambda t: pack(CLIPS[t]["key"]))


def lire_cle(): return json.loads(compteur.lire_texte(os.path.join(BANC, "cle.json")))


def emballer(*choses): return base64.b64encode(zlib.compress(json.dumps(choses, ensure_ascii=False).encode(), 9)).decode()


def deballer(page):
    """Retrouve cle.json et mesures.json dans une page déjà publiée."""
    m = re.search(r'<meta name="banc" content="([A-Za-z0-9+/=]+)">', compteur.lire_texte(page))
    if not m: sys.exit(f"Pas de clé dans {page} : ce n'est pas une page du banc d'écoute.")
    os.makedirs(BANC, exist_ok=True)
    for nom, d in zip(("cle.json", "mesures.json"), json.loads(zlib.decompress(base64.b64decode(m.group(1))))):
        with open(os.path.join(BANC, nom), "w", encoding="utf-8") as f: json.dump(d, f, ensure_ascii=False, indent=1)


def ecrire(pages, mesures, secrets, muettes):
    """La page, les mesures et la clé. muettes : les (voix, contenu) où Google n'a jamais rien dit. La page l'écrit, sinon on croirait à une panne."""
    # Les lettres sont tirées une fois pour toutes : relancer ne les change pas.
    if os.path.exists(os.path.join(BANC, "cle.json")): cle = {l: c["voix"] for l, c in lire_cle().items()}
    else: noms = list(pages); random.SystemRandom().shuffle(noms); cle = dict(zip(string.ascii_uppercase, noms))
    with open(os.path.join(BANC, "cle.json"), "w", encoding="utf-8") as f: json.dump({l: {"voix": nom, **secrets[nom]} for l, nom in cle.items()}, f, ensure_ascii=False, indent=1)
    b64 = lambda m: base64.b64encode(m).decode()
    # Un autre tirage de lettres est un autre banc : les cœurs du premier n'y comptent pas.
    donnees = {"banc": hashlib.sha1(json.dumps(cle).encode()).hexdigest()[:8], "lettres": list(cle), "phrases": [{"groupe": gr, "texte": t, "dictee": bool(d), "sons": {l: b64(pages[v]["sons"][i]) for l, v in cle.items()},
                                                  "dictees": {l: b64(pages[v]["dictees"][i]) for l, v in cle.items()} if d else {},
                                                  "muettes": [[l for l, v in cle.items() if c and (v, c) in muettes] for c in (t, d and vg.dicter(t, d))]} for i, (gr, t, d) in enumerate(PHRASES)],
               "prises": [{"texte": t, "sons": {l: [b64(m) for m in pages[v]["prises"][i]] for l, v in cle.items()}} for i, t in enumerate(REPETEES)] if TOUR == "1" else []}
    page = compteur.lire_texte(os.path.join(os.path.dirname(os.path.abspath(__file__)), "banc.html"))
    pieces = {f"%{nom}%": b64(open(os.path.join(g.ROOT, "public", f), "rb").read()) for nom, f in
              (("BALOO", "polices/baloo-2-latin-700-normal.woff2"), ("ANDIKA", "polices/andika-latin-400-normal.woff2"), ("PLUME", "illustrations/personnages/plume-pense.webp"))}
    # La clé suit la page, au cas où la machine serait effacée avant son choix ; rien n'y est lisible à l'œil nu.
    pieces["%INTRO%"] = INTRO
    pieces["%SECRET%"] = emballer(lire_cle(), {l: mesures[nom] for l, nom in cle.items()})
    pieces["/*DONNEES*/null"] = json.dumps(donnees, ensure_ascii=False).replace("</", "<\\/")
    for repere, valeur in pieces.items():
        assert page.count(repere) == 1, repere
        page = page.replace(repere, valeur)
    with open(os.path.join(BANC, "page.html"), "w", encoding="utf-8") as f: f.write(page)
    with open(os.path.join(BANC, "mesures.json"), "w", encoding="utf-8") as f: json.dump({l: mesures[nom] for l, nom in cle.items()}, f, ensure_ascii=False, indent=1)
    print("\nÀ donner avec la page (rien n'y trahit une voix) :\n\n| Voix | Phrases mal reconnues | Sons faux en moyenne |\n|---|---|---|")
    for l, nom in cle.items():
        ph = mesures[nom]["phrases"]
        print(f"| {l} | {sum(p['suspect'] for p in ph)} sur {len(ph)} | {100 * statistics.mean(p['erreur'] for p in ph):.1f} % |")
    print(f"\nPage d'écoute : {BANC}/page.html ({os.path.getsize(os.path.join(BANC, 'page.html')) / 1e6:.1f} Mo), à publier en page privée. Détail phrase par phrase : {BANC}/mesures.json.\n"
          f"Les noms restent dans cle.json : « {'VOIX_TOUR=2 ' if TOUR == '2' else ''}banc.py --cle », seulement après son choix.")


def montrer_cle():
    for l, c in lire_cle().items():
        dic, va = c["dictees"], c["variation"]; ok = [p for p in dic if p["dictee"] is not None]
        haut = "inconnue" if not va or va["hauteur_demi_tons"] is None else f"± {va['hauteur_demi_tons']} demi-ton"
        print(f"{l} = {c['voix']} ; " + (f"d'une prise à l'autre : durée ± {va['duree_pourcent']} %, hauteur {haut}" if va else "une seule prise")
              + (f" ; débit {c['debit']}{', toujours pareille' if c['toujours_pareille'] else ''} ; silences redemandés {sum(c.get('silences', {}).values())} ; prononciation dictée : "
              f"mieux reconnue {sum(p['dictee'] < p['normale'] - 1e-9 for p in ok)}, moins bien {sum(p['dictee'] > p['normale'] + 1e-9 for p in ok)}, refusée {len(dic) - len(ok)}" if dic else ""))


def main():
    demandees = sys.argv[1:]
    page = next((a.split("=", 1)[1] for a in demandees if a.startswith("--cle=")), None)
    if len(demandees) > 1 or not (page or set(demandees) <= {"--envoyer", "--cle"}): sys.exit("Arrêt. Options : --envoyer ou --cle, une seule à la fois.")
    if page: deballer(page)
    if page or "--cle" in demandees: return montrer_cle()
    par_voix, total = besoins()
    n = compteur.nombre; appels, caracteres = (max(x) for x in zip(*par_voix.values()))
    print(f"{vg.MODE}\n{len(VOIX)} voix, {len(PHRASES)} phrases, {appels} appels et {n(caracteres)} caractères par voix au plus, {n(sum(total.values()))} en tout.")
    c = compteur.courant(); restes = c.restes(); manque = [f for f, k in total.items() if k > restes[f]]
    if manque: raise compteur.Refus(f"Il ne reste pas assez de gratuit ce mois-ci pour {', '.join(manque)}. Attendre le mois suivant.")
    # Rien de plus ici sur le compteur, ni à la fin : ce que chaque famille a consommé dirait lesquelles se répètent à l'identique.
    print("Il en reste assez ce mois-ci, dans chaque famille de voix.")
    if not demandees: print("\nEssai à blanc : rien n'est envoyé. Ensuite : --envoyer."); return
    try: lancer(c)
    except vg.FinDeSerie: print("Série finie : relancer la même commande pour la suite."); sys.exit(3)
    finally: c.finir(TRAVAIL, bilan=False)


if __name__ == "__main__":
    try: main()
    except (compteur.Refus, vg.Panne) as e: sys.exit(f"Arrêt. {e}")
