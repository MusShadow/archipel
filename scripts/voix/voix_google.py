#!/usr/bin/env python3
# L'appel à Google Cloud Text-to-Speech, pour fabriquer la voix à l'avance (docs/voix-google.md). L'appli, elle, n'appelle jamais Google.
#
# Aucune clé ici, et le script n'en lit aucune : elle est rangée dans l'environnement « Archipel » de Claude (« Network secrets »), qui
# l'ajoute aux requêtes après leur départ. Partout ailleurs, Google répond « accès refusé », et c'est voulu.
# Avant le premier caractère : l'envoi demandé exprès (envoyer=True), et un contrôle gratuit (la liste des voix, l'heure). À chaque appel : une
# phrase de l'appli et rien d'autre, le débit limité, les caractères comptés avant de partir, sur une tranche que GitHub connaît (compteur.py).
# Chaque réponse est gardée telle quelle (VOIX_CACHE/google), balises refusées comprises : ni les réglages ni une relance ne redemandent rien.
# Seule la bibliothèque standard de Python est utilisée (tests : scripts/voix/test_google.py).
#
#   python3 scripts/voix/voix_google.py             → ce qui serait fait, sans rien envoyer
#   python3 scripts/voix/voix_google.py controle    → la clé marche-t-elle ? (liste des voix françaises, zéro caractère)
import base64, collections, concurrent.futures, email.utils, fcntl, hashlib, html, http.client, json, os, re, sys, threading, time, unicodedata, urllib.error, urllib.request, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compteur as cpt
from compteur import CACHE, LOCALE, REPETITION, Refus

URL = "https://texttospeech.googleapis.com/v1"
SR = 24000
PAR_MINUTE = 90      # sous le quota de 100 requêtes par minute réglé dans la console
ESSAIS = 3           # par phrase, en cas de panne passagère ; chaque essai est compté
PREUVES = 10         # phrases différentes redites à l'identique avant de croire qu'une voix l'est toujours : Chirp retombe parfois sur le même son
LONGUEUR_MAX = 1000  # nos phrases font 164 caractères au plus, balises en plus : au-delà, c'est une erreur du script
PORTEUSE = "Je dis"  # phrase porteuse des syllabes, dans generer.py
MODE = f"RÉPÉTITION avec le faux serveur {REPETITION} : rien ne sort de cette machine" if REPETITION else "Vrai Google, vrai compteur"


class Panne(Exception):
    """Google refuse l'accès ou ne répond pas : la série s'arrête."""


class TexteRefuse(Exception):
    """Google n'accepte pas la balise d'une phrase dictée : le texte normal passera."""


class FinDeSerie(Exception):
    """Le temps de la série est écoulé : relancer reprend où on en était."""


def masquer(s):
    """Un message d'erreur s'affiche parfois en public : jamais de clé dedans."""
    return re.sub(r"AIza[0-9A-Za-z_-]{10,}|\bAQ\.[0-9A-Za-z_-]{10,}|ya29\.[0-9A-Za-z_.-]+", "[clé masquée]", s)


# ---------- Prononciation dictée ----------
# Un mot élidé se dit d'un bloc : dicter « œuf » vaut aussi pour « d'œuf », et le petit mot d'avant est dicté avec lui.
ELISIONS = {"l": "l", "d": "d", "j": "ʒ", "m": "m", "t": "t", "n": "n", "s": "s", "c": "s", "qu": "k", "jusqu": "ʒysk", "lorsqu": "lɔʁsk", "puisqu": "pɥisk"}


# Les seules balises qui partent : celles de dicter(). Une autre pourrait porter du texte qui n'est pas de l'appli.
SON = r"[^\"<>&\s0-9A-Z]{1,40}"
BALISES = re.compile(rf'<speak>(?:[^<>]|<phoneme alphabet="ipa" ph="{SON}">[^<>]+</phoneme>)*</speak>')


def _motif(mots):
    un_de = lambda x: "|".join(re.escape(m) for m in sorted(x, key=len, reverse=True))
    return re.compile(rf"(?<![\w'’-])(?:({un_de(ELISIONS)})['’])?({un_de(mots)})(?![\w'’-])", re.I)


def mots_dictes(texte, sons):
    """Les mots de « sons » que dit cette phrase, élidés ou non."""
    vus = {m.group(2).lower() for m in _motif(sons).finditer(texte)} if sons else set()
    return {m: p for m, p in sons.items() if m.lower() in vus}


def dicter(texte, sons):
    """La phrase en SSML, avec la prononciation dictée de certains mots (alphabet phonétique) : dicter("Une aiguille.", {"aiguille": "eɡɥij"})."""
    if not sons: return texte
    if len(mots_dictes(texte, sons)) != len(sons): raise ValueError(f"« {texte} » ne dit pas tous ces mots : {sorted(sons)}")
    par_mot, bouts, fin = {m.lower(): p for m, p in sons.items()}, [], 0
    for m in _motif(sons).finditer(texte):
        # Le g phonétique a sa propre lettre (ɡ) ; dans la table française de Google, c'est un g ordinaire.
        son = ((ELISIONS[m.group(1).lower()] if m.group(1) else "") + par_mot[m.group(2).lower()]).replace("ɡ", "g")
        if not re.fullmatch(SON, son): raise ValueError(f"« {son} » n'est pas une prononciation en alphabet phonétique (mot « {m.group(0)} »)")
        bouts += [html.escape(texte[fin:m.start()], quote=False), f'<phoneme alphabet="ipa" ph="{son}">{html.escape(m.group(0), quote=False)}</phoneme>']
        fin = m.end()
    return "<speak>" + "".join(bouts) + html.escape(texte[fin:], quote=False) + "</speak>"


def texte_dit(contenu):
    """Ce que dit un contenu, sans ses balises."""
    return html.unescape(re.sub(r"<[^>]*>", "", contenu)) if contenu.startswith("<speak>") else contenu


def phrases_de_l_appli():
    """Les seuls textes qui ont le droit de partir : ceux de voix/clips.json (publics, sans prénom)."""
    clips = json.loads(cpt.lire_texte(os.path.join(cpt.RACINE, "voix/clips.json")))
    return {unicodedata.normalize("NFC", c["say"]) for c in clips if not c["say"].startswith("⟨")} | {PORTEUSE}


# ---------- Débit ----------
class Cadence:
    """Au plus « par_minute » départs sur 60 secondes glissantes, tous fils confondus. « departs » : ceux d'une série qui vient de finir."""
    def __init__(self, par_minute, horloge=time.monotonic, dormir=time.sleep, departs=()):
        self.par_minute, self.horloge, self.dormir = par_minute, horloge, dormir
        self._departs, self._verrou = collections.deque(sorted(departs)), threading.Lock()

    def attendre(self):
        with self._verrou:
            while True:
                t = self.horloge()
                while self._departs and t - self._departs[0] >= 60: self._departs.popleft()
                if len(self._departs) < self.par_minute: self._departs.append(t); return
                self.dormir(max(0.05, 60 - (t - self._departs[0])))


def cadence_en_cours(brut=None):
    """Le débit permis, en comptant la série d'avant : ses sons ont moins d'une minute. Relancer aussitôt ne double pas le débit."""
    if REPETITION: return Cadence(10 ** 6)
    brut = brut or os.path.join(CACHE, "brut")
    ages = [time.time() - f.stat().st_mtime for f in os.scandir(brut) if f.name.endswith(".wav")] if os.path.isdir(brut) else []
    return Cadence(PAR_MINUTE, departs=[time.monotonic() - a for a in ages if a < 60])


_series = {}
def une_seule_serie(dossier):
    """Refuse une deuxième série sur cette machine : une commande arrêtée par son délai continue parfois en arrière-plan."""
    if dossier in _series: return
    fd = os.open(os.path.join(dossier, ".serie"), os.O_CREAT | os.O_RDWR, 0o644)
    try: fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        os.close(fd)
        raise Refus("Une autre série tourne déjà sur cette machine, peut-être passée en arrière-plan. Attendre qu'elle finisse, puis relancer.") from None
    _series[dossier] = fd  # gardé jusqu'à la fin du programme


class _SansDetour(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None


class Google:
    """Une voix de Google. dire() rend le son, du cache si la phrase a déjà été faite."""

    def __init__(self, voix, travail, debit=1.0, envoyer=False, compteur=None, cache=None, url=URL, phrases=None, cadence=None, fin=None, dormir=time.sleep):
        self.famille = cpt.famille(voix)
        if url != URL and not LOCALE.fullmatch(url): raise Refus(f"Adresse refusée : {url}")
        if not 0.5 <= debit <= 1.5: raise Refus(f"Débit refusé : {debit}")
        self.voix, self.travail, self.debit, self.envoyer, self.url = voix, travail, round(debit, 3), envoyer, url
        self.compteur = compteur or cpt.courant()
        self.brut = os.path.join(cache or CACHE, "brut"); os.makedirs(self.brut, exist_ok=True)
        self.phrases = phrases if phrases is not None else phrases_de_l_appli()
        self.cadence, self.fin, self.dormir = cadence or cadence_en_cours(self.brut), fin, dormir
        self._pret, self._verrou, self._heure = False, threading.Lock(), None
        self._ouvreur = urllib.request.build_opener(_SansDetour, *([urllib.request.ProxyHandler({})] if url != URL else []))

    # ---------- Cache ----------
    def chemin(self, contenu, prise=0):
        h = hashlib.sha1(json.dumps([self.voix, self.debit, contenu, prise], ensure_ascii=False).encode()).hexdigest()[:20]
        return os.path.join(self.brut, f"{h}.wav")

    def _refus(self, contenu): return self.chemin(contenu) + ".refus"

    @property
    def _reprises(self): return os.path.join(self.brut, f"{self.voix}-{self.debit}.reprises")

    def _noter_reprise(self, contenu, pareille):
        """Une ligne par phrase refaite : « = » ou « ≠ » devant l'empreinte de la phrase."""
        with self._verrou, open(self._reprises, "a", encoding="utf-8") as f: f.write(f"{'=' if pareille else '≠'} {hashlib.sha1(contenu.encode()).hexdigest()[:12]}\n")

    def toujours_pareil(self):
        """Cette voix redonne-t-elle exactement le même son d'une prise à l'autre ? Alors refaire une phrase telle quelle ne sert à rien.
        Une coïncidence ne prouve rien : il faut PREUVES phrases différentes, toutes pareilles. Une seule différence dit non, pour de bon."""
        if not os.path.exists(self._reprises): return False
        lignes = set(cpt.lire_texte(self._reprises).splitlines())
        return len(lignes) >= PREUVES and all(l.startswith("=") for l in lignes)

    def deja_fait(self, contenu, prise=0):
        """A-t-on déjà la réponse de Google, le son ou le refus d'une balise ?"""
        contenu = unicodedata.normalize("NFC", contenu)
        return (os.path.exists(self.chemin(contenu, prise)) or os.path.exists(self._refus(contenu))
                or (prise > 0 and self.toujours_pareil() and os.path.exists(self.chemin(contenu))))

    # ---------- Appels ----------
    def _requete(self, chemin, corps=None):
        r = urllib.request.Request(self.url + chemin, data=json.dumps(corps, ensure_ascii=False).encode() if corps else None,
                                   headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": "archipel-voix"})
        with self._ouvreur.open(r, timeout=60) as f: self._heure = f.headers.get("Date"); return json.load(f)

    @staticmethod
    def _message(e):
        with e:
            try: return masquer(json.loads(e.read())["error"]["message"])
            except Exception: return f"HTTP {e.code}"

    def controle(self):
        """La clé et le réseau marchent-ils, la voix existe-t-elle, et sommes-nous le même jour que Google ? La liste des voix ne coûte aucun caractère."""
        try: noms = sorted(v["name"] for v in self._requete("/voices?languageCode=fr-FR").get("voices", []))
        except urllib.error.HTTPError as e:
            raise Panne(f"Google refuse l'accès ({e.code}) : {self._message(e)}\nLa clé vient de l'environnement « Archipel » (« Network secrets ») : "
                        "la session est-elle ouverte dans cet environnement ? (docs/voix-google.md)") from None
        except (OSError, http.client.HTTPException, ValueError, KeyError) as e:
            raise Panne(f"Google est injoignable d'ici ({masquer(str(e))}). La génération se lance dans une session Claude Code, environnement « Archipel » (docs/voix-google.md).") from None
        if self.voix not in noms: raise Panne(f"La voix {self.voix} n'est plus dans la liste de Google.")
        # Une machine mise en pause peut se réveiller avec l'heure d'avant : ses caractères seraient comptés dans le mauvais mois.
        ecart = abs((email.utils.parsedate_to_datetime(self._heure) - self.compteur.maintenant()).total_seconds()) if self._heure else 0
        if ecart > 3600: raise Panne(f"L'horloge de cette machine n'est pas à l'heure : {self.compteur.maintenant():%d/%m %H:%M} ici, {self._heure} chez Google. Attendre qu'elle se règle, ou ouvrir une autre session.")
        return noms

    def _preparer(self):
        with self._verrou:
            if self._pret: return
            if not self.envoyer: raise Refus("Essai à blanc : rien n'est envoyé à Google sans --envoyer.")
            if self.url == URL and not self.compteur.vrai: raise Refus("Le vrai Google ne va qu'avec le vrai compteur, celui que GitHub garde.")
            une_seule_serie(os.path.dirname(self.brut))
            self.controle()
            self._pret = True

    def dire(self, contenu, origine=None, prise=0):
        """Le son d'une phrase (PCM 16 bits, 24 kHz). « contenu » : le texte, ou du SSML ; « origine » : la phrase de l'appli qu'il doit dire."""
        contenu = unicodedata.normalize("NFC", contenu)
        origine = unicodedata.normalize("NFC", origine or contenu)
        if not contenu.strip() or len(contenu) > LONGUEUR_MAX: raise Refus(f"Texte vide ou trop long ({len(contenu)} caractères).")
        if origine not in self.phrases: raise Refus(f"« {origine[:80]} » n'est pas une phrase de l'appli (voix/clips.json) : elle ne part pas.")
        if contenu != origine and not (BALISES.fullmatch(contenu) and texte_dit(contenu) == origine): raise Refus(f"« {contenu[:80]} » ne dit pas la phrase de l'appli « {origine[:80]} » : elle ne part pas.")
        ou = self.chemin(contenu, prise)
        if os.path.exists(ou): return lire_wav(ou)
        if os.path.exists(self._refus(contenu)): raise TexteRefuse(cpt.lire_texte(self._refus(contenu)))
        if self.deja_fait(contenu, prise): return lire_wav(self.chemin(contenu))
        self._preparer()
        corps = {"input": {"ssml" if contenu.startswith("<speak>") else "text": contenu}, "voice": {"languageCode": "fr-FR", "name": self.voix},
                 "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": SR, "speakingRate": self.debit}}
        for essai in range(1, ESSAIS + 1):
            if self.fin and time.monotonic() > self.fin: raise FinDeSerie()
            self.cadence.attendre()
            self.compteur.debiter(self.travail, self.famille, len(contenu))
            try:
                son = base64.b64decode(self._requete("/text:synthesize", corps)["audioContent"])
                break
            except urllib.error.HTTPError as e:
                message = self._message(e)
                # Seule une balise refusée se retient. Une phrase normale refusée est une anomalie, comme une clé supprimée (400 aussi) : on s'arrête.
                if e.code == 400 and contenu.startswith("<speak>") and not re.search(r"api.?key", message, re.I):
                    with open(self._refus(contenu), "w", encoding="utf-8") as f: f.write(f"{message} | {contenu}")
                    raise TexteRefuse(f"{message} | {contenu}") from None
                if e.code not in (429, 500, 502, 503, 504): raise Panne(f"Google refuse ({e.code}) : {message} | {contenu}") from None
            except (OSError, http.client.HTTPException, ValueError, KeyError) as e: message = masquer(f"réponse coupée ou illisible, {e!r}")
            if essai == ESSAIS: raise Panne(f"Google ne répond pas après {ESSAIS} essais : {message}")
            self.dormir(5 * 4 ** (essai - 1))
        tmp = f"{ou}.{threading.get_ident()}.tmp"
        with open(tmp, "wb") as f: f.write(son)
        try: resultat = lire_wav(tmp)
        except (wave.Error, EOFError, ValueError) as e:
            os.remove(tmp); raise Panne(f"Réponse illisible de Google : {e}") from None
        os.replace(tmp, ou)
        premiere = self.chemin(contenu)
        if prise > 0 and os.path.exists(premiere): self._noter_reprise(contenu, lire_wav(premiere)[0] == resultat[0])
        return resultat

    def precharger(self, demandes, fils=4):
        """Fait partir plusieurs phrases en même temps, dans la limite du débit. demandes : (contenu, origine, prise). S'arrête à la première panne."""
        demandes = [d for d in demandes if not self.deja_fait(d[0], d[2])]
        if not demandes: return 0
        self._preparer()
        refuses = 0
        with concurrent.futures.ThreadPoolExecutor(fils) as ex:
            en_cours = [ex.submit(self.dire, *d) for d in demandes]
            try:
                for f in concurrent.futures.as_completed(en_cours):
                    try: f.result()
                    except TexteRefuse: refuses += 1
            except BaseException:
                for f in en_cours: f.cancel()
                raise
        return len(demandes) - refuses


def lire_wav(chemin):
    with wave.open(chemin) as w:
        if (w.getnchannels(), w.getsampwidth(), w.getframerate()) != (1, 2, SR): raise ValueError(f"format inattendu : {w.getparams()}")
        # Un en-tête écrit au fil de l'eau peut annoncer une longueur fausse : on lit ce qu'il y a.
        return w.readframes(w.getnframes()), SR


def ouvrir(voix, travail, debit=1.0, envoyer=False, **options):
    """La voix prête à l'emploi, vraie ou en répétition (VOIX_GOOGLE_ESSAI=http://127.0.0.1:8123, scripts/voix/faux_google.py)."""
    if REPETITION: options = {"url": REPETITION, "cache": os.path.join(CACHE, "repetition"), **options}
    return Google(voix, travail, debit, envoyer, **options)


def main(args):
    print(MODE)
    if args == ["controle"]:
        noms = ouvrir("fr-FR-Wavenet-F", "controle").controle()
        permises = collections.Counter()
        for n in noms:
            try: permises[cpt.famille(n)] += 1
            except Refus: permises["refusées"] += 1
        print(f"Accès ouvert, aucun caractère dépensé. {len(noms)} voix françaises :", ", ".join(f"{k} {v}" for k, v in permises.items()))
    elif not args:
        print("Essai à blanc : rien n'est envoyé. « controle » vérifie la clé sans dépenser un caractère ;\n"
              "le banc d'écoute est dans banc.py, le pack dans generer.py (docs/voix-google.md).\n\n" + cpt.courant().bilan())
    else: sys.exit("Usage : voix_google.py [controle]")


if __name__ == "__main__":
    try: main(sys.argv[1:])
    except (Refus, Panne) as e: sys.exit(f"Refusé. {e}" if isinstance(e, Refus) else str(e))
