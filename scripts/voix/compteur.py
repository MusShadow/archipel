#!/usr/bin/env python3
# Le compteur de caractères de la voix de Google : c'est lui qui garde la facture à 0 € (docs/voix-google.md).
#
# Google Cloud Text-to-Speech facture au caractère, sans plafond chez lui : au-delà du gratuit du mois, il débite la carte. Ici, rien ne
# part sans être compté d'abord, et jamais plus de 90 % du gratuit d'une famille de voix.
#   - Le compteur vit sur GitHub, dans sa propre branche (« compteur-google »). Il n'est jamais parmi les fichiers du projet : aucune commande
#     git sur le code (annuler un pack, revenir en arrière, changer de branche) ne peut le faire reculer.
#   - Avant d'envoyer, une série y réserve une tranche. GitHub n'accepte qu'une écriture à la fois : deux sessions ne prennent jamais la même place.
#   - Chaque appel est noté avant de partir, échecs et reprises compris, dans le journal de la machine : au pire on compte trop.
#   - À la fin de la série, la tranche est close : seul ce qui est parti reste compté. Une machine effacée en pleine série ne fait perdre que le
#     reste de sa tranche.
#   - Un compteur absent ou abîmé arrête tout : on ne repart jamais de zéro.
#   - Le mois change à minuit, heure du Pacifique (9 h à Paris). Rien ne part la veille ni le jour du changement.
# Seule la bibliothèque standard de Python est utilisée : les tests tournent aussi dans la CI (scripts/voix/test_google.py).
#
#   python3 scripts/voix/compteur.py            → où on en est ce mois-ci
#   python3 scripts/voix/compteur.py recreer    → compteur perdu ou abîmé : un neuf, où ce mois-ci compte comme épuisé
import contextlib, copy, datetime, fcntl, json, os, random, re, secrets, sys, tempfile, time, zoneinfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from branche import RACINE, Branche, Refus

NOM = "compteur-google"
CACHE = os.path.join(os.environ.get("VOIX_CACHE", "/home/claude/voix/cache"), "google")
PACIFIQUE = zoneinfo.ZoneInfo("America/Los_Angeles")
# Répétition avec un faux serveur, sur cette machine : le compteur, les sons et le banc restent à part, rien ne sort.
REPETITION = os.environ.get("VOIX_GOOGLE_ESSAI", "")
LOCALE = re.compile(r"http://127\.0\.0\.1:\d{2,5}")

# Caractères gratuits par mois et par famille : page des tarifs de Google, relue le 30 décembre 2026. WaveNet et Standard ont la même
# référence de facturation : un seul pot, par prudence. Toute autre famille est refusée (Polyglot, Chirp HD, Gemini-TTS, voix clonée…).
GRATUIT = {"chirp3-hd": 1_000_000, "neural2": 1_000_000, "studio": 1_000_000, "wavenet-standard": 4_000_000}
PART = 0.9
PLAFOND = {f: int(n * PART) for f, n in GRATUIT.items()}
FAMILLES = [(re.compile(r"fr-FR-Chirp3-HD-[A-Z][a-z]+"), "chirp3-hd"), (re.compile(r"fr-FR-Neural2-[A-Z]"), "neural2"),
            (re.compile(r"fr-FR-Studio-[A-Z]"), "studio"), (re.compile(r"fr-FR-(?:Wavenet|Standard)-[A-Z]"), "wavenet-standard")]
TRANCHE = 20_000  # ce qu'une série réserve d'un coup : sept minutes d'envoi environ
ESSAIS = 20       # écritures refusées de suite par GitHub, parce que d'autres sessions écrivent aussi, avant d'abandonner

NOTICE = "LISEZMOI.md"  # le témoin que la branche est bien celle du compteur
TEXTE = """# Le compteur de la voix de Google

Les caractères envoyés à Google Cloud Text-to-Speech pour fabriquer la voix de Plume : un fichier par série (mois, travail, jeton). C'est lui
qui garde la facture à 0 €.

**Ne pas effacer cette branche, ne pas la fusionner, ne rien y modifier à la main.** Seul `scripts/voix/compteur.py` y écrit. Mode d'emploi :
`docs/voix-google.md`, sur la branche `v2`.
"""
FICHIER = re.compile(r"(\d{4}-(?:0[1-9]|1[0-2]))\.([a-z0-9][a-z0-9-]{1,40})\.([0-9a-f]{12})\.json")  # mois, travail, jeton


class Illisible(Refus):
    """Le compteur est perdu ou abîmé."""


def famille(voix):
    """La famille de facturation d'une voix ; refuse tout ce qui n'a pas de gratuit connu."""
    for motif, nom in FAMILLES:
        if motif.fullmatch(voix): return nom
    raise Refus(f"Voix refusée : « {voix} ». Seules les familles qui ont un gratuit mensuel sont permises : {', '.join(GRATUIT)}.")


def nombre(n): return f"{n:,}".replace(",", " ")


def lire_texte(chemin):
    with open(chemin, encoding="utf-8") as f: return f.read()


class Compteur:
    """Les séries sont rangées par nom de fichier : « 2026-12.banc.0123456789ab.json » (mois, travail, jeton). Chacune n'est écrite que par la
    machine qui l'a ouverte."""

    def __init__(self, branche=None, journal=None, maintenant=None):
        self.branche, self.journal = branche or Branche(NOM), journal or os.path.join(CACHE, "journal")
        self.maintenant = maintenant or (lambda: datetime.datetime.now(datetime.timezone.utc))
        self._ouvertes = {}  # les séries que ce programme a fait enregistrer sur GitHub : {travail: fichier}

    @property
    def vrai(self): return self.branche.racine == RACINE

    # ---------- Journal de la machine ----------
    @contextlib.contextmanager
    def _verrou(self):
        """Un seul débit à la fois : entre fils, et entre programmes de cette machine."""
        os.makedirs(self.journal, exist_ok=True); fd = os.open(self.journal, os.O_RDONLY)
        try: fcntl.flock(fd, fcntl.LOCK_EX); yield
        finally: os.close(fd)

    def _noter(self, f, s):
        """Le fichier est entier, ou n'a pas changé : jamais écrit à moitié, même si la machine s'arrête."""
        verifier(s, f)
        fd, tmp = tempfile.mkstemp(dir=self.journal, prefix=".")
        with os.fdopen(fd, "w", encoding="utf-8") as t: json.dump(s, t); t.flush(); os.fsync(t.fileno())
        os.replace(tmp, os.path.join(self.journal, f))

    def _notee(self, f):
        """Une série de cette machine, telle qu'elle l'a notée ; None si elle ne la connaît pas."""
        chemin = os.path.join(self.journal, f)
        if not os.path.exists(chemin): return None
        try: return charger(lire_texte(chemin), f)
        except Illisible as e: raise Refus(f"{e}\nC'est le journal de cette machine. Effacer ce fichier remet en route, et sa tranche reste comptée en entier : {chemin}") from None

    def _journal(self): return {f: self._notee(f) for f in sorted(os.listdir(self.journal)) if FICHIER.fullmatch(f)} if os.path.isdir(self.journal) else {}

    # ---------- GitHub ----------
    def _series(self, version):
        """Les séries que GitHub connaît."""
        fichiers = self.branche.lire(version) if version else {}
        if NOTICE not in fichiers: raise Illisible(f"Le compteur a disparu de GitHub (branche « {self.branche.nom} »). On ne repart jamais de zéro : docs/voix-google.md, « Quand le script dit non ».")
        return {f: charger(o.decode(errors="replace"), f) for f, o in sorted(fichiers.items()) if f != NOTICE}

    def _relire(self):
        """La dernière version sur GitHub, ses séries, et les mêmes complétées par ce que cette machine a vraiment envoyé ou clos. Une tranche
        qu'elle n'a pas réussi à enregistrer ne compte pas : rien n'en est parti."""
        version = self.branche.derniere(); la_bas = self._series(version); d = copy.deepcopy(la_bas)
        for f, s in self._journal().items():
            partis = {fam: x for fam, x in s["familles"].items() if x["envoye"]}
            if f not in d and not partis: continue
            t = d.setdefault(f, {"clos": False, "familles": {}}); t["clos"] = t["clos"] or s["clos"]
            for fam, x in partis.items():
                y = t["familles"].setdefault(fam, dict(x)); y.update({k: max(x[k], y[k]) for k in ("envoye", "requetes")})
        return version, la_bas, d

    def _publier(self, version, la_bas, d, message):
        """Envoie ce que GitHub ne sait pas encore. Rend False si une autre session a écrit entre-temps."""
        neufs = {f: self.branche.objet((json.dumps(s) + "\n").encode()) for f, s in d.items() if la_bas.get(f) != s}
        return self.branche.ecrire(version, neufs, f"Compteur Google : {message}")

    def _enregistrer(self, changer, message):
        """Relit, change, envoie ; recommence si une autre session a écrit entre-temps."""
        for essai in range(ESSAIS):
            if essai: time.sleep(random.uniform(0, 0.2 * essai))
            version, la_bas, d = self._relire(); resultat = changer(d)
            if self._publier(version, la_bas, d, message): return resultat
        raise Refus(f"GitHub refuse le compteur {ESSAIS} fois de suite : d'autres sessions écrivent en même temps. Relancer dans quelques minutes.")

    # ---------- Mois ----------
    def jour(self): return self.maintenant().astimezone(PACIFIQUE).date()
    def mois(self): return self.jour().strftime("%Y-%m")

    def moment_sur(self):
        """Refuse la veille et le jour du changement de mois : on ne sait pas à la minute près quand Google remet le gratuit à zéro."""
        j = self.jour()
        if j.day == 1 or (j + datetime.timedelta(days=1)).day == 1:
            raise Refus(f"Le mois de facturation change (nous sommes le {j:%d/%m} pour Google) : rien ne part la veille ni le jour même.")

    # ---------- Comptes ----------
    def _utilise(self, d, fam, sauf=None):
        """Caractères comptés ce mois-ci : envoyés pour une série close, réservés pour une série ouverte."""
        return sum(compte(s, fam) for f, s in d.items() if f.startswith(f"{self.mois()}.") and f != sauf)

    def restes(self):
        """Ce qu'il reste ce mois-ci sous le plafond, par famille."""
        d = self._relire()[2]; return {fam: PLAFOND[fam] - self._utilise(d, fam) for fam in PLAFOND}

    def debiter(self, travail, fam, n):
        """Compte n caractères avant leur envoi, sur une tranche que GitHub connaît déjà. Refuse au-delà du plafond : l'appelant n'envoie alors rien."""
        if type(n) is not int or n <= 0: raise Refus(f"Nombre de caractères refusé : {n!r}.")
        if fam not in PLAFOND: raise Refus(f"Famille inconnue : « {fam} ». Familles permises : {', '.join(PLAFOND)}.")
        self.moment_sur()
        with self._verrou():
            f = self._ouvertes.get(travail); s = f and self._notee(f); x = s and s["familles"].get(fam)
            if not x or s["clos"] or not f.startswith(f"{self.mois()}.") or x["envoye"] + n > x["reserve"]:
                self._ouvertes.pop(travail, None)  # tant que GitHub n'a pas dit oui, rien ne part sur cette tranche
                f, s = self._enregistrer(lambda d: self._reserver(d, travail, fam, n), f"une tranche pour « {travail} » ({fam})"); x = s["familles"][fam]
                self._ouvertes[travail] = f
            x["envoye"] += n; x["requetes"] += 1
            self._noter(f, s)

    def _reserver(self, d, travail, fam, n):
        """Ouvre la série de cette machine, ou reprend celle qu'un arrêt a laissée ouverte, avec de quoi envoyer n caractères au moins."""
        ouverte = lambda f, s: FICHIER.fullmatch(f).group(1, 2) == (self.mois(), travail) and not d.get(f, s)["clos"]
        f = next((f for f, s in self._journal().items() if ouverte(f, s)), None) or f"{self.mois()}.{travail}.{secrets.token_hex(6)}.json"
        s = d.setdefault(f, {"clos": False, "familles": {}}); x = s["familles"].setdefault(fam, {"reserve": 0, "envoye": 0, "requetes": 0})
        place = PLAFOND[fam] - self._utilise(d, fam, sauf=f)
        if x["envoye"] + n > place:
            raise Refus(f"{fam} : il faudrait encore {nombre(n)} caractères, il en reste {nombre(max(0, place - x['envoye']))} ce mois-ci sous le plafond de {nombre(PLAFOND[fam])}. Rien ne part avec cette famille de voix avant le mois suivant.")
        if x["envoye"] + n > x["reserve"]: x["reserve"] = min(x["envoye"] + max(n, TRANCHE), place)
        self._noter(f, s)  # avant l'envoi : si la réponse de GitHub se perd, la tranche reste à cette machine
        return f, s

    def clore(self, travail):
        """Fin d'une série : seuls les caractères vraiment envoyés restent comptés. Sans GitHub, le journal garde le compte pour la prochaine fois."""
        with self._verrou():
            miennes = {f: s for f, s in self._journal().items() if FICHIER.fullmatch(f).group(2) == travail and not s["clos"]}
            for f, s in miennes.items(): self._noter(f, {**s, "clos": True})
            if miennes: self._enregistrer(lambda d: None, f"fin d'une série de « {travail} »")

    def finir(self, travail, bilan=True):
        """clore(), même quand la série s'arrête sur une panne, et où on en est."""
        try: self.clore(travail); print(self.bilan() if bilan else "Compteur à jour sur GitHub.", flush=True)
        except Refus as e: print(f"Compteur pas à jour sur GitHub : il le sera à la prochaine série (en attendant, il compte trop). {e}", flush=True)

    def recreer(self, neuf=False):
        """Un compteur neuf, quand celui de GitHub est perdu ou abîmé. On ne sait plus ce qui est parti : ce mois-ci compte comme épuisé.
        « neuf » : le tout premier, ou celui d'une répétition ; rien n'est encore parti."""
        version = self.branche.derniere()
        try: self._series(version)
        except Illisible: pass
        else: raise Refus("Le compteur de GitHub va bien : rien à recréer.")
        epuise = {} if neuf else {f"{self.mois()}.inconnu.{secrets.token_hex(6)}.json": {"clos": True, "familles": {fam: {"reserve": p, "envoye": p, "requetes": 0} for fam, p in PLAFOND.items()}}}
        fichiers = {NOTICE: self.branche.objet(TEXTE.encode()), **{f: self.branche.objet((json.dumps(s) + "\n").encode()) for f, s in epuise.items()}}
        if not self.branche.ecrire(version, fichiers, "Compteur Google : un compteur neuf", vider=True): raise Refus("Une autre session vient d'écrire sur la branche du compteur. Regarder où elle en est : compteur.py")

    def bilan(self):
        d, m, miennes = self._relire()[2], self.mois(), self._journal()
        lignes = [f"Mois de facturation : {m} (heure du Pacifique)" + ("" if self.vrai else " ; RÉPÉTITION, pas le vrai compteur")]
        for fam in PLAFOND:
            u = self._utilise(d, fam)
            lignes.append(f"  {fam:17s} {nombre(u):>9s} comptés, {nombre(max(0, PLAFOND[fam] - u)):>9s} restants sous le plafond de {nombre(PLAFOND[fam])} (gratuit : {nombre(GRATUIT[fam])})")
        par = {}
        for f, s in d.items():
            if not f.startswith(f"{m}."): continue
            for fam, x in s["familles"].items():
                p = par.setdefault((FICHIER.fullmatch(f).group(2), fam), {"envoye": 0, "requetes": 0, "series": 0, "ouvertes": []})
                p["envoye"] += x["envoye"]; p["requetes"] += x["requetes"]; p["series"] += 1
                if not s["clos"]: p["ouvertes"].append(f"{nombre(x['reserve'])} réservés par {'cette machine' if f in miennes else 'une autre'}")
        for (travail, fam), p in sorted(par.items()):
            lignes.append(f"  « {travail} », {fam} : {nombre(p['envoye'])} envoyés, {nombre(p['requetes'])} appels, {p['series']} série{'s' if p['series'] > 1 else ''}" + "".join(f" ; en cours, {o}" for o in p["ouvertes"]))
        return "\n".join(lignes)


def compte(s, fam):
    x = s["familles"].get(fam)
    if not x: return 0
    return x["envoye"] if s["clos"] else max(x["reserve"], x["envoye"])


def _sans_doublon(paires):
    d = dict(paires)
    if len(d) != len(paires): raise ValueError("une entrée est écrite deux fois")
    return d


def charger(texte, f):
    try: return verifier(json.loads(texte, object_pairs_hook=_sans_doublon), f)
    except ValueError as e: raise Illisible(f"Compteur illisible ({f} : {e}). Rien ne part.") from None


def verifier(s, f):
    """Un fichier abîmé arrête tout : on ne devine jamais un compte."""
    try:
        if not FICHIER.fullmatch(f): raise ValueError("nom de fichier inattendu")
        if type(s["clos"]) is not bool: raise ValueError("« clos »")
        for fam, x in s["familles"].items():
            if fam not in PLAFOND or set(x) != {"reserve", "envoye", "requetes"} or any(type(n) is not int or n < 0 for n in x.values()): raise ValueError(f"famille « {fam} »")
        return s
    except (KeyError, TypeError, AttributeError, ValueError) as e: raise Illisible(f"Compteur illisible ({f} : {e}). Rien ne part.") from None


def courant():
    """Le compteur du moment : le vrai, sur GitHub ; ou, en répétition, un autre, dans un petit dépôt de cette machine."""
    if not REPETITION: return Compteur()
    if not LOCALE.fullmatch(REPETITION): raise Refus(f"VOIX_GOOGLE_ESSAI ne peut désigner que cette machine (http://127.0.0.1:port), pas « {REPETITION} ».")
    depot = os.path.join(CACHE, "repetition/compteur.git"); c = Compteur(Branche(NOM, depot), os.path.join(CACHE, "repetition/journal"))
    if not os.path.isdir(depot):
        os.makedirs(depot)
        for a in (("init", "--quiet", "--bare"), ("remote", "add", "origin", "."), ("config", "user.name", "Répétition"), ("config", "user.email", "repetition@exemple.fr")): c.branche._git(*a)
        c.recreer(neuf=True)
    return c


def main(args):
    if args not in ([], ["recreer"]): sys.exit("Usage : compteur.py [recreer]")
    c = courant()
    if args: c.recreer()
    print(c.bilan())


if __name__ == "__main__":
    try: main(sys.argv[1:])
    except Refus as e: sys.exit(f"Refusé. {e}")
