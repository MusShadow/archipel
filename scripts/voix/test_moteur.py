#!/usr/bin/env python3
# Tests du moteur Google de generer.py et du banc d'écoute (banc.py), de bout en bout : un petit dépôt, un « GitHub » local, un faux Google,
# une fausse reconnaissance vocale. Rien ne sort de la machine : aucune requête ne peut partir vers le vrai Google (voir LANCEUR).
# Il leur faut les outils de la voix (installer.sh) ; sans eux, comme dans la CI, ils le disent et s'arrêtent là.
#   python3 scripts/voix/test_moteur.py        (une minute et demie ; à lancer avant toute vraie génération)
import base64, datetime, json, os, re, shutil, subprocess, sys, tempfile, threading, unittest, zlib
sys.dont_write_bytecode = True
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.abspath(os.path.join(ICI, "../..")); sys.path.insert(0, ICI)
try: import numpy as np, espeakng_loader, phonemizer
except ImportError: np = None
if np is None or not shutil.which("ffmpeg"):
    print("Outils de la voix absents (bash scripts/voix/installer.sh) : le moteur Google et le banc d'écoute ne sont pas testés ici."); sys.exit(0)
from branche import Branche
from compteur import NOM, NOTICE, Compteur
from faux_google import FauxGoogle, SR, texte_dit

# Lance generer.py ou banc.py comme en vrai, à quatre choses près : la date est fixe, toute requête va au faux Google, le débit n'attend
# pas, et sherpa_onnx est remplacé. Une reconnaissance vocale sourde (rien d'entendu) fait refaire chaque clip autant qu'il est permis.
LANCEUR = r'''
import datetime, hashlib, json, os, runpy, sys, types, urllib.request
sys.dont_write_bytecode = True
racine, faux, script = sys.argv[1:4]; sys.argv = [script, *sys.argv[4:]]; sys.path.insert(0, f"{racine}/scripts/voix")
import numpy as np, compteur, voix_google as vg
assert compteur.RACINE == os.path.realpath(racine)
compteur.courant = lambda: compteur.Compteur(maintenant=lambda: datetime.datetime(2026, 12, 15, 12, tzinfo=datetime.timezone.utc))
compteur.PLAFOND["chirp3-hd"], compteur.TRANCHE = int(os.environ.get("ESSAI_PLAFOND", "900000")), int(os.environ.get("ESSAI_TRANCHE", "20000"))
vg.PAR_MINUTE = 10 ** 6
class Detour:
    local = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    def open(self, r, timeout):
        assert r.full_url.startswith(vg.URL)
        return self.local.open(urllib.request.Request(faux + r.full_url.removeprefix(vg.URL), data=r.data, headers=dict(r.header_items())), timeout=timeout)
init = vg.Google.__init__
def __init__(self, *a, **k): init(self, *a, **k); self._ouvreur, self.dormir = Detour(), lambda s: None
vg.Google.__init__ = __init__
s = sys.modules["sherpa_onnx"] = types.ModuleType("sherpa_onnx")
class Souple:
    def __init__(self, *a, **k): pass
s.OfflineTtsSupertonicModelConfig = s.OfflineTtsModelConfig = s.OfflineTtsConfig = s.GenerationConfig = Souple
class Tts(Souple):
    n = 0
    def generate(self, texte, gc):
        Tts.n += 1; t = np.arange(4410 * max(2, len(texte) // 3)); return types.SimpleNamespace(sample_rate=44100, samples=0.3 * np.sin(t * (0.02 + Tts.n / 5000)))
s.OfflineTts = Tts
class Asr:
    @classmethod
    def from_transducer(cls, **k): return cls()
    def create_stream(self): return types.SimpleNamespace(accept_waveform=lambda sr, y: None, result=types.SimpleNamespace(text=os.environ.get("ESSAI_ENTENDU", "")))
    def decode_stream(self, flux): pass
    # La deuxième oreille : ESSAI_LU donne des [texte, de telle durée, à telle durée] ; les sons qu'on lui donne sont séparés par des blancs.
    # Sinon, elle entend toujours la phrase des essais.
    @classmethod
    def from_omnilingual_asr_ctc(cls, **k): return Lettres()
class Lettres:
    lus = json.loads(os.environ.get("ESSAI_LU", "[]"))
    def create_stream(self):
        f = types.SimpleNamespace(result=types.SimpleNamespace(text="")); f.accept_waveform = lambda sr, y: setattr(f, "y", y); return f
    def decode_stream(self, f):
        plein = np.flatnonzero(np.abs(f.y) > 1e-3)
        f.result.text = " ".join(next((t for t, a, b in self.lus if a <= len(x) / 16000 < b), "touche la petite aiguille") for x in np.split(plein, np.flatnonzero(np.diff(plein) > 2400) + 1))
s.OfflineRecognizer = Asr
if script == "banc.py":
    import banc
    if banc.TOUR == "1": banc.VOIX = [banc.VOIX[0], banc.VOIX[3], banc.VOIX[5]]
    try: banc.main()
    except (compteur.Refus, vg.Panne) as e: sys.exit(f"Arrêt. {e}")
else: runpy.run_path(f"{racine}/scripts/voix/{script}", run_name="__main__")
'''


def son(voix, contenu, debit):
    """Un son par texte et par voix, toujours le même, sauf chez Chirp (une petite variation de longueur)."""
    n = int(SR * 0.05 * max(4, len(texte_dit(contenu))) / debit) + (int.from_bytes(os.urandom(2), "big") // 20 if "Chirp" in voix else 0)
    return (8000 * np.sin(np.arange(n) * (0.03 + zlib.crc32((voix + contenu).encode()) % 1000 / 25000))).astype("<i2").tobytes()


class Atelier(unittest.TestCase):
    """Un petit dépôt avec son « GitHub », et un faux Google."""
    VOIX = "fr-FR-Chirp3-HD-Leda"

    def setUp(self):
        d = tempfile.TemporaryDirectory(); self.addCleanup(d.cleanup); self.dossier = os.path.realpath(d.name)
        self.google = FauxGoogle(0, son); threading.Thread(target=self.google.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(self.google.server_close); self.addCleanup(self.google.shutdown)
        self.git(self.dossier, "init", "-q", "--bare", "-b", "v2", "distant.git"); self.n = 0
        a = self.session("a"); shutil.copytree(ICI, f"{a}/scripts/voix", ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copytree(f"{RACINE}/voix", f"{a}/voix", ignore=shutil.ignore_patterns("inventaire.json", "clips.json", "pack.json", "rapport.json"))
        self.ecrire(f"{a}/voix/pack.json", {}); self.ecrire(f"{a}/voix/clips.json", self.clips())
        self.garnir(a); self.pousser(a); Compteur(Branche(NOM, a), f"{self.dossier}/journal").recreer(neuf=True)
        self.google.heure = datetime.datetime(2026, 12, 15, 12, tzinfo=datetime.timezone.utc).timestamp()

    def garnir(self, a): pass
    def clips(self): return []
    def ecrire(self, chemin, d):
        with open(chemin, "w", encoding="utf-8") as f: json.dump(d, f, ensure_ascii=False)
    def lire(self, chemin):
        with open(chemin, encoding="utf-8") as f: return json.load(f)

    def git(self, ou, *a): return subprocess.run(["git", "-C", os.path.join(self.dossier, ou), *a], check=True, capture_output=True, text=True, env={**os.environ, "GIT_CONFIG_GLOBAL": "/dev/null"}).stdout
    def pousser(self, ou): self.git(ou, "add", "-A"); self.git(ou, "commit", "-q", "--allow-empty", "-m", "essai"); self.git(ou, "push", "-q", "origin", "HEAD:v2")

    def session(self, nom):
        """Une machine neuve : sa copie du dépôt, son cache vide."""
        ou = f"{self.dossier}/{nom}"; self.git(self.dossier, "clone", "-q", "distant.git", nom)
        for k, v in (("user.name", "essai"), ("user.email", "essai@exemple.fr"), ("commit.gpgsign", "false")): self.git(ou, "config", k, v)
        if os.listdir(ou) == [".git"]: self.git(ou, "checkout", "-q", "-b", "v2")
        return ou

    def lancer(self, ou, script, *options, code=0, **env):
        env = {"VOIX_MOTEUR": "google", "VOIX_GOOGLE": self.VOIX, "VOIX_DEBIT": "0.95", "VOIX_CONTROLE": "0", "VOIX_BANC": f"{ou}-banc", "VOIX_CACHE": f"{ou}-cache", "VOIX_GOOGLE_ESSAI": "", **env}
        r = subprocess.run([sys.executable, "-c", LANCEUR, ou, self.google.url, script, *options], cwd=ou, capture_output=True, text=True, timeout=170,
                           env={**{k: v for k, v in os.environ.items() if not k.startswith("VOIX_")}, "GIT_CONFIG_GLOBAL": "/dev/null", **{k: v for k, v in env.items() if v is not None}})
        self.assertEqual(r.returncode, code, r.stdout + r.stderr); return r.stdout + r.stderr

    def compte(self):
        """Le compteur, tel que GitHub le garde : (séries, encore ouvertes, caractères, appels)."""
        noms = [f for f in self.git("distant.git", "ls-tree", "--name-only", NOM).split() if f != NOTICE]; series = [json.loads(self.git("distant.git", "show", f"{NOM}:{f}")) for f in noms]
        x = [y for s in series for y in s["familles"].values()]; return len(series), sum(not s["clos"] for s in series), sum(y["envoye"] for y in x), sum(y["requetes"] for y in x)

    def recu(self): return sum(len(c) for _v, c, _code in self.google.recus), len(self.google.recus)
    def index(self, ou): return self.lire(f"{ou}/public/voix/" + next(f for f in os.listdir(f"{ou}/public/voix") if f.startswith("index-")))


class LePack(Atelier):
    def clips(self):
        tous = self.lire(f"{RACINE}/voix/clips.json")
        voulus = [c for c in tous if c["say"] in ("⟨m⟩", "ba", "an", "pu !", "Les coquilles d'œuf.", "Touche la petite aiguille.")]
        return voulus + [c for c in tous if c["words"] > 3 and "œuf" not in c["say"] and "aiguille" not in c["say"]][:44]

    def test_du_premier_essai_au_lot_suivant(self):
        a = f"{self.dossier}/a"; n = len(self.clips()) - 1; caracteres = sum(len(c["say"]) for c in self.clips() if not c["say"].startswith("⟨"))
        sortie = self.lancer(a, "generer.py"); self.assertIn(f"{n} clips à faire sur {n + 1}", sortie); self.assertIn("Essai à blanc", sortie)
        self.assertIn("Attendre le mois suivant", self.lancer(a, "generer.py", "--envoyer", code=1, ESSAI_PLAFOND=str(caracteres + 500)))  # tout, ou rien ce mois-ci
        self.assertEqual((self.google.recus, self.google.entetes, self.compte()), ([], [], (0, 0, 0, 0)))
        self.assertIn("Série finie : 0 clips de plus", self.lancer(a, "generer.py", "--envoyer", code=3, VOIX_MINUTES="0"))
        self.google.pannes = [200] * 45 + [403]  # l'accès est coupé dans le deuxième paquet de quarante
        sortie = self.lancer(a, "generer.py", "--envoyer", code=1, ESSAI_TRANCHE="500"); self.assertIn("Google refuse (403)", sortie); self.assertIn("« pack », chirp3-hd", sortie)
        self.assertEqual(self.compte(), (1, 0, *self.recu()), "close au caractère près, même sur une panne"); self.google.pannes = []
        sortie = self.lancer(a, "generer.py", "--envoyer"); self.assertIn("Pack de Google terminé", sortie); self.assertIn(f"{n - 40}/{n - 40} clips", sortie)
        faits = [c for _v, c, code in self.google.recus if code == 200]
        self.assertEqual(sorted(faits), sorted(set(faits)), "chaque phrase n'est demandée qu'une fois")
        self.assertEqual(self.compte(), (2, 0, *self.recu())); self.assertGreaterEqual(self.recu()[0], caracteres)
        index = self.index(a); self.assertEqual((index["voix"], index["vitesse"], len(index["clips"])), ("Google Cloud · Chirp3-HD-Leda", 0.95, n + 1))
        self.assertIn(f"{n} clips mis à l'abri", self.lancer(a, "generer.py", "--abri"))  # assemblé, mais pas encore committé : une machine effacée perdrait tout
        self.pousser(a); self.git("distant.git", "branch", "-D", "voix-google-en-cours"); self.assertIn("0 clips mis à l'abri", self.lancer(a, "generer.py", "--abri"))  # le pack les porte
        # Une machine neuve, au lot suivant : les clips publiés sont repris tels quels, seuls les nouveaux partent.
        b = self.session("b"); nouveaux = [c for c in self.lire(f"{RACINE}/voix/clips.json") if c["words"] > 3][300:303]
        self.ecrire(f"{b}/voix/clips.json", self.clips() + nouveaux); avant = len(self.google.recus)
        # D'abord vingt phrases du pack, redites pour savoir si Google a changé sa voix ; une fois par mois, pas à chaque série.
        self.assertIn("Série finie : 0 clips", self.lancer(b, "generer.py", "--envoyer", code=3, VOIX_MINUTES="0"))
        self.assertIn("Même voix que le pack : 20 phrases redites", self.lancer(b, "generer.py", "--envoyer")); lot = [c for _v, c, _code in self.google.recus[avant:]]
        self.assertEqual(sorted(lot[20:]), sorted(c["say"] for c in nouveaux)); self.assertLessEqual(set(lot[:20]), {c["say"] for c in self.clips()}); self.assertEqual(len(set(lot)), 23)
        self.assertEqual(self.compte(), (3, 0, *self.recu()))
        self.assertEqual([k for k in index["clips"] if self.octets(a, index, k) != self.octets(b, self.index(b), k)], [])

    def test_google_a_change_sa_voix(self):
        a = f"{self.dossier}/a"; self.lancer(a, "generer.py", "--envoyer"); self.pousser(a); nouveaux = [c for c in self.lire(f"{RACINE}/voix/clips.json") if c["words"] > 3][300:303]
        b = self.session("b"); self.ecrire(f"{b}/voix/clips.json", self.clips() + nouveaux); avant = len(self.google.recus)
        self.google.parler = lambda voix, contenu, debit: son(f"{voix}, refaite", contenu, debit)
        for _ in range(2): self.assertRegex(self.lancer(b, "generer.py", "--envoyer", code=1), r"Arrêt\. La voix de Google a changé")
        self.assertEqual(len(self.google.recus) - avant, 20, "rien d'autre ne part, et les témoins ne sont pas redemandés"); self.assertEqual(self.index(b), self.index(a))

    def octets(self, ou, index, cle):
        paquet, debut, longueur, _ms = index["clips"][cle]
        with open(f"{ou}/public/voix/{index['paquets'][paquet]['nom']}", "rb") as f: f.seek(debut); return f.read(longueur)

    def test_un_mot_dicte_et_une_balise_refusee(self):
        a = f"{self.dossier}/a"; self.ecrire(f"{a}/voix/prononciation-google.json", {"dictees": {"œuf": "œf", "aiguille": "eɡɥij", "zèbre": "zɛbʁ"}})
        self.google.refuser = lambda voix, contenu: "aiguille</phoneme>" in contenu
        sortie = self.lancer(a, "generer.py"); self.assertRegex(sortie, "« œuf » dicté dans 1 clips"); self.assertRegex(sortie, "« zèbre » dicté dans 0 clips")
        self.google.pannes = [200] * 49 + [403]
        self.lancer(a, "generer.py", "--envoyer", code=1); self.google.pannes = []; self.lancer(a, "generer.py", "--envoyer"); self.lancer(a, "generer.py", "--envoyer")
        self.assertEqual(sum("aiguille</phoneme>" in c for _v, c, _code in self.google.recus), 1, "un refus n'est jamais redemandé")
        pack = {m["say"]: m["spelling"] for m in self.lire(f"{a}/voix/pack.json").values()}
        self.assertEqual((pack.get("Touche la petite aiguille.", "absente"), pack.get('<speak>Les coquilles <phoneme alphabet="ipa" ph="dœf">d\'œuf</phoneme>.</speak>')), (None, "dictée"))

    def test_une_reconnaissance_vocale_qui_n_entend_rien(self):
        # Trois prises par écriture, une seconde écriture dictée pour une syllabe, et un petit lot reste sous le pire annoncé. Une phrase dont on
        # dicte un mot reste dictée : le contrôle devine, il ne décide pas de revenir au texte normal.
        a = f"{self.dossier}/a"; self.ecrire(f"{a}/voix/clips.json", [c for c in self.clips() if c["say"] in ("ba", "Touche la petite aiguille.", "Les coquilles d'œuf.")])
        self.ecrire(f"{a}/voix/prononciation-google.json", {"dictees": {"œuf": "œf"}})
        sortie = self.lancer(a, "generer.py", "--envoyer", VOIX_CONTROLE="1"); self.assertLess(self.recu()[0], int(re.search(r"([\d ]+) au pire", sortie).group(1).replace(" ", "")))
        recus = [c for _v, c, _code in self.google.recus]
        self.assertEqual({c: recus.count(c) for c in recus}, {"Je dis": 1, "ba": 3, '<speak><phoneme alphabet="ipa" ph="ba">ba</phoneme></speak>': 3, "Touche la petite aiguille.": 3,
                                                              '<speak>Les coquilles <phoneme alphabet="ipa" ph="dœf">d\'œuf</phoneme>.</speak>': 3})
        self.assertEqual(len(self.lire(f"{a}/voix/rapport.json")["a_revoir"]), 3)
        self.google.recus.clear(); self.lancer(a, "generer.py", "--envoyer", VOIX_CONTROLE="1"); self.assertEqual(self.google.recus, [])

    def test_les_memes_mots_ecrits_autrement(self):
        # La reconnaissance vocale écrit à sa façon des mots bien entendus : ils comptent pour justes. Un autre nombre, non.
        justes = {"Cherche le onze.": "Cherche le 11.", "Août, c'est en été.": "Aout, c'est en été.", "Voilà le tee-shirt en entier.": "Voilà le t-shirt en entier.", "C'est le dix-sept.": "C'est le 17.",
                  "Il est vingt heures quarante.": "Il est 20h40.", "Touche le soixante et onze.": "Touche le 71.", "Touche le quatre-vingt-onze.": "Touche le 91.", "Quatre-vingts.": "80."}
        faux = {"Cherche le onze.": "Cherche le 12.", "C'est le dix-sept.": "C'est le 16.", "Touche le soixante et onze.": "Touche le 61.", "Touche la petite aiguille.": "Touche la petite anguille."}
        code = "import json, sys; sys.path.insert(0, sys.argv.pop(1)); paires = json.loads(sys.argv.pop(1)); import generer as g; print(json.dumps([round(g.per(g.expected_of(a), b), 2) for a, b in paires]))"
        notes = lambda d: json.loads(subprocess.run([sys.executable, "-c", code, ICI, json.dumps(list(d.items()))], capture_output=True, text=True, check=True, env={k: v for k, v in os.environ.items() if not k.startswith("VOIX_")}).stdout)
        self.assertEqual(dict(zip(justes, notes(justes))), dict.fromkeys(justes, 0.0)); self.assertGreater(min(notes(faux)), 0.08)

    def test_un_silence_ou_une_syllabe_jamais_entendue_se_redemande(self):
        a = f"{self.dossier}/a"; self.ecrire(f"{a}/voix/clips.json", [c for c in self.clips() if c["say"] == "an"]); vides = []
        self.google.parler = lambda voix, contenu, debit: vides.append(contenu) or (b"\x20\x02" * 4000 if contenu == "an" and len(vides) < 3 else son(voix, contenu, debit))  # un souffle, à 0,017
        self.lancer(a, "generer.py", "--envoyer"); self.assertEqual([c for _v, c, _code in self.google.recus], ["an"] * 3, "deux silences, puis la voix")
        self.assertEqual((next(iter(self.lire(f"{a}/voix/pack.json").values()))["per"], self.lire(f"{a}/voix/rapport.json")["a_revoir"]), (0.0, []))
        # La reconnaissance vocale n'entend que « Je dis » : trois prises, puis trois avec la prononciation dictée, et le clip est à revoir.
        b = self.session("b"); self.ecrire(f"{b}/voix/clips.json", [c for c in self.clips() if c["say"] == "an"]); self.google.recus.clear(); self.google.parler = son
        self.lancer(b, "generer.py", "--envoyer", VOIX_CONTROLE="1", ESSAI_ENTENDU="Je dis")
        self.assertEqual([c for _v, c, _code in self.google.recus if c != "Je dis"], ["an"] * 3 + ['<speak><phoneme alphabet="ipa" ph="ɑ̃">an</phoneme></speak>'] * 3)
        self.assertEqual(len(self.lire(f"{b}/voix/rapport.json")["a_revoir"]), 1)

    def test_le_silence_d_avant_et_d_apres_la_phrase(self):
        # Un ronflement à 18 Hz sous tout le son, qu'on n'entend pas ; un souffle très faible, un blanc, la phrase, puis le « t » de « sept », faible lui
        # aussi, juste après sa petite coupure : seule la phrase reste, avec son « t ».
        a = f"{self.dossier}/a"; self.ecrire(f"{a}/voix/clips.json", [c for c in self.clips() if c["say"] == "Touche la petite aiguille."])
        ton = lambda secondes, force: force * np.sin(np.arange(int(SR * secondes)) * 0.06); blanc = lambda secondes: np.zeros(int(SR * secondes))
        x = np.concatenate([blanc(0.3), ton(0.15, 200), blanc(0.25), ton(1.0, 9000), blanc(0.1), ton(0.03, 400), blanc(0.4)]); x += 300 * np.sin(2 * np.pi * 18 * np.arange(len(x)) / SR)
        self.google.parler = lambda voix, contenu, debit: x.astype("<i2").tobytes()
        self.lancer(a, "generer.py", "--envoyer"); self.assertAlmostEqual(self.le_clip(a)[0], 1130, delta=70)

    def test_une_voix_toujours_pareille_n_est_pas_redemandee(self):
        # Rien n'est entendu : chaque clip est refait. Dix phrases redites à l'identique, et les suivantes ne sont plus demandées qu'une fois.
        a = f"{self.dossier}/a"; clips = [c for c in self.clips() if c["words"] > 3][:14]; self.ecrire(f"{a}/voix/clips.json", clips)
        self.lancer(a, "generer.py", "--envoyer", VOIX_CONTROLE="1", VOIX_GOOGLE="fr-FR-Wavenet-F")
        self.assertGreaterEqual(len(self.google.recus), 14 + 10); self.assertLess(len(self.google.recus), 3 * 14)
        self.google.recus.clear(); self.lancer(a, "generer.py", "--envoyer", VOIX_CONTROLE="1"); self.assertEqual(len(self.google.recus), 3 * 14, "Chirp, lui, change : toujours trois prises")

    LA_SIENNE = {"VOIX_MOTEUR": None, "VOIX_GOOGLE": None, "VOIX_DEBIT": None}  # sans variable devant la commande : la voix de Plume
    def durer(self, *secondes):
        """Le faux Google rend des sons de ces durées, dans l'ordre."""
        suite = list(secondes); self.google.parler = lambda voix, contenu, debit: (8000 * np.sin(np.arange(int(SR * suite.pop(0))) * 0.06)).astype("<i2").tobytes()
    def demandes(self): r = [c for _v, c, _code in self.google.recus]; self.google.recus.clear(); return r
    def le_clip(self, ou): return next(iter(self.index(ou)["clips"].values()))[3], [f.get("allure") for f in self.lire(f"{ou}/voix/rapport.json")["a_revoir"]]

    def test_une_allure_trop_rapide_ou_trop_lente_se_redemande(self):
        # « Touche la petite aiguille. » prend d'habitude 1,3 seconde à la voix de Plume.
        dite = "Touche la petite aiguille."; a, b, c = f"{self.dossier}/a", self.session("b"), self.session("c")
        for ou in (a, b, c): self.ecrire(f"{ou}/voix/clips.json", [x for x in self.clips() if x["say"] == dite])
        self.durer(0.7, 2.4, 1.3); self.lancer(a, "generer.py", "--envoyer", **self.LA_SIENNE); self.assertEqual(self.demandes(), [dite] * 3)
        ms, revoir = self.le_clip(a); self.assertAlmostEqual(ms, 1300, delta=40); self.assertEqual(revoir, []); self.assertEqual(self.index(a)["voix"], "Google Cloud · Chirp3-HD-Sulafat")
        # Trois prises hors des bornes : la moins loin reste, et le clip est à revoir. Une autre voix n'a pas d'allure connue : une prise suffit.
        self.durer(0.5, 0.8, 0.6); self.lancer(b, "generer.py", "--envoyer", **self.LA_SIENNE); self.assertEqual(self.demandes(), [dite] * 3)
        ms, revoir = self.le_clip(b); self.assertAlmostEqual(ms, 800, delta=40); self.assertEqual(len(revoir), 1); self.assertTrue(0.55 < revoir[0] < 0.7)
        self.durer(0.6); self.lancer(c, "generer.py", "--envoyer"); self.assertEqual(self.demandes(), [dite])

    def test_les_pauses_qui_ne_s_entendent_pas(self):
        # Le silence de la fin est coupé : les deux points de « Je te conseille : » ne durent rien. « Là, », comme « Ça, », est dit d'un trait.
        for nom, dite, secondes in (("a", "Je te conseille :", 0.9), ("b", "Là, il fait jour.", 0.95)):
            ou = f"{self.dossier}/a" if nom == "a" else self.session(nom); self.ecrire(f"{ou}/voix/clips.json", [x for x in self.lire(f"{RACINE}/voix/clips.json") if x["say"] == dite])
            self.durer(secondes, secondes, secondes); self.lancer(ou, "generer.py", "--envoyer", **self.LA_SIENNE); self.assertEqual(self.demandes(), [dite])

    def test_un_blanc_en_pleine_phrase_se_redemande(self):
        # « Touche la petite… aiguille. » : une demi-seconde de blanc sans virgule. Dans « Ça, c'est la guitare électrique. », le blanc de la virgule est normal.
        ton = lambda secondes: 9000 * np.sin(np.arange(int(SR * secondes)) * 0.06); coupee = lambda blanc: np.concatenate([ton(0.6), np.zeros(int(SR * blanc)), ton(0.4)]).astype("<i2").tobytes()
        for nom, dite, blancs, prises, garde in (("a", "Touche la petite aiguille.", [0.6, 0.45, 0.1], 3, 1100), ("b", "Touche la petite aiguille.", [0.6, 0.45, 0.5], 3, 1450), ("c", "Ça, c'est la guitare électrique.", [0.6], 1, 1600)):
            ou = f"{self.dossier}/a" if nom == "a" else self.session(nom); self.ecrire(f"{ou}/voix/clips.json", [x for x in self.lire(f"{RACINE}/voix/clips.json") if x["say"] == dite])
            suite = list(blancs); self.google.parler = lambda voix, contenu, debit: coupee(suite.pop(0))
            self.lancer(ou, "generer.py", "--envoyer", **self.LA_SIENNE); self.assertEqual(self.demandes(), [dite] * prises)
            index, revoir = self.index(ou)["clips"], self.lire(f"{ou}/voix/rapport.json")["a_revoir"]; self.assertAlmostEqual(next(iter(index.values()))[3], garde, delta=40)
            self.assertEqual([(400 < f["blanc"] < 500, "allure" in f) for f in revoir], [(True, False)] if nom == "b" else [])

    # Deux phrases, et ce que la deuxième oreille écrit selon leur durée : la première est toujours bien dite, la seconde seulement en 1,3 seconde.
    DITES = ("Regarde bien : c'est un sapin.", "Touche la petite aiguille.")
    LUES = json.dumps([[DITES[1].lower(), 1.2, 1.38], ["touche la tetite anguille", 1.38, 1.7], [DITES[0].lower(), 1.7, 3]])
    def deux_phrases(self, ou, *secondes):
        """Un pack de deux clips. La seconde phrase dure tant à chaque nouvelle prise."""
        self.ecrire(f"{ou}/voix/clips.json", [{"key": t, "say": t, "text": t, "words": n, "pack": "commun", "fams": []} for t, n in zip(self.DITES, (6, 4))]); suite = list(secondes)
        self.google.parler = lambda voix, contenu, debit: (8000 * np.sin(np.arange(int(SR * (1.9 if contenu == self.DITES[0] else suite.pop(0)))) * 0.06)).astype("<i2").tobytes()
        os.makedirs(f"{self.dossier}/modeles/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12", exist_ok=True)
    def outil(self, ou, *options, **env): return self.lancer(ou, "generer.py", *options, **{**self.LA_SIENNE, "ESSAI_LU": self.LUES, "VOIX_MODELES": f"{self.dossier}/modeles", **env})
    def duree(self, ou, dite): return self.index(ou)["clips"][dite][3]

    def test_la_deuxieme_oreille(self):
        a, b, (_, dite) = f"{self.dossier}/a", self.session("b"), self.DITES
        self.deux_phrases(a, 1.5, 1.3); self.outil(a, "--envoyer"); self.assertEqual(sorted(self.demandes()), sorted(self.DITES)); self.assertAlmostEqual(self.duree(a, dite), 1500, delta=40)
        # La reconnaissance vocale n'a rien vu ; la deuxième oreille lit « tetite anguille ». Écouter ne demande rien à Google.
        self.assertIn("1 clips à reprendre", self.outil(a, "--ecoute") + self.outil(a, "--reprise")); self.assertEqual(self.demandes(), [])
        self.outil(a, "--reprise", "--envoyer"); self.assertEqual(self.demandes(), [dite]); self.assertAlmostEqual(self.duree(a, dite), 1300, delta=40); self.assertEqual(self.lire(f"{a}/voix/rapport.json")["a_revoir"], [])
        self.assertIn("0 clips à reprendre", self.outil(a, "--reprise"))
        # Mal dite six fois : le clip est à revoir, avec ce qui a été entendu.
        self.deux_phrases(b, *[1.5] * 6); self.outil(b, "--envoyer"); self.outil(b, "--ecoute"); self.outil(b, "--reprise", "--envoyer"); self.assertEqual(self.demandes().count(dite), 6)
        revoir = self.lire(f"{b}/voix/rapport.json")["a_revoir"]; self.assertEqual([(f["key"], f["fautes"] > 1) for f in revoir], [(dite, True)]); self.assertTrue(revoir[0]["lu"].endswith("touche la tetite anguille"))

    def test_une_syllabe_lue_comme_des_lettres_se_reprend(self):
        # « lo », dit « L, O » en 0,6 seconde : la reconnaissance vocale n'a rien vu, la deuxième oreille lit « elle hau ». Dictée, la syllabe est bien dite.
        a, dictee = f"{self.dossier}/a", '<speak><phoneme alphabet="ipa" ph="lo">lo</phoneme></speak>'; lues = json.dumps([["ça commence par", 0.8, 1.2], ["elle hau", 0.5, 0.8], ["lo", 0.2, 0.5]])
        self.deux_phrases(a); self.ecrire(f"{a}/voix/clips.json", [{"key": t, "say": t, "text": t, "words": n, "pack": "commun", "fams": []} for t, n in (("Ça commence par :", 3), ("lo", 1))])
        self.google.parler = lambda voix, contenu, debit: (8000 * np.sin(np.arange(int(SR * {"lo": 0.6, dictee: 0.3}.get(contenu, 0.9))) * 0.06)).astype("<i2").tobytes()
        self.outil(a, "--envoyer", ESSAI_LU=lues); self.assertEqual(sorted(self.demandes()), ["lo", "Ça commence par :"]); self.assertAlmostEqual(self.duree(a, "lo"), 600, delta=40)
        self.assertIn("1 à reprendre", self.outil(a, "--ecoute", ESSAI_LU=lues)); self.outil(a, "--reprise", "--envoyer", ESSAI_LU=lues)
        self.assertEqual(self.demandes(), ["lo"] * 5 + [dictee]); self.assertAlmostEqual(self.duree(a, "lo"), 300, delta=40); self.assertEqual(self.lire(f"{a}/voix/rapport.json")["a_revoir"], [])

    def test_les_fautes_de_la_deuxieme_oreille(self):
        # Les sons d'un texte sont ici ses lettres, une consonne finale restant muette. Un nombre, qu'elle n'écrit pas, n'est jamais une faute.
        import oreille
        muette = lambda t: re.sub(r"[^\w•]", "", re.sub(r"[dtnsx]\b", "", t.lower()))
        for dit, lu, n in (("La grande oreille.", "la grand oreille", 0), ("Le chat.", "le tchat", 1), ("La sanza.", "", 7), ("C'est le vingt et un.", "c'est le", 0), ("Vingt-huit.", "", 0),
                           ("Il est trois heures et quart.", "il est toi heures et quar", 0), ("Il est trois heures et quart.", "il est trois eures et car", 3), ("Une boule.", "une poule", 1), ("Le onzième.", "le", 7)):
            self.assertEqual(oreille.fautes(oreille.attendus(dit, muette), lu, muette), n, (dit, lu, oreille.attendus(dit, muette)))

    def test_la_liste_refusee_par_le_proprietaire(self):
        a, (_, dite), liste = f"{self.dossier}/a", self.DITES, f"{self.dossier}/liste.txt"
        self.deux_phrases(a, 1.3, 1.25, 1.35); self.outil(a, "--envoyer"); self.demandes()
        with open(liste, "w", encoding="utf-8") as f: f.write(f"À refaire :\n- {dite}  [{dite}]\n")
        self.assertIn("À refaire", self.outil(a, f"--refaire={liste}", code=1)); self.outil(a, "--refaire", code=1)
        with open(liste, "w", encoding="utf-8") as f: f.write(f"- {dite}  [{dite}]\n")
        self.assertIn("1 clips à refaire", self.outil(a, f"--refaire={liste}")); self.assertEqual(self.demandes(), [])
        # Une autre prise la remplace, même si le contrôle préférait la première. La même liste ne la refait pas deux fois, une autre liste si.
        for _ in range(2): self.outil(a, f"--refaire={liste}", "--envoyer")
        self.assertEqual(self.demandes(), [dite]); self.assertAlmostEqual(self.duree(a, dite), 1250, delta=20); self.outil(a, "--reprise", "--envoyer")
        with open(liste, "w", encoding="utf-8") as f: f.write(f"{dite}\n")
        self.outil(a, f"--refaire={liste}", "--envoyer"); self.assertEqual(self.demandes(), [dite]); self.assertAlmostEqual(self.duree(a, dite), 1350, delta=20)

    def test_une_prise_refusee_ne_revient_pas(self):
        """Google redonne une fois sur quatre exactement le même son : ce n'est pas une autre prise."""
        a, (_, dite), liste = f"{self.dossier}/a", self.DITES, f"{self.dossier}/liste.txt"
        def refaire(ligne):
            with open(liste, "w", encoding="utf-8") as f: f.write(f"{ligne}\n")
            return self.outil(a, f"--refaire={liste}", "--envoyer")
        self.deux_phrases(a, 1.3, 1.3, 1.25, 1.25, 1.3, 1.25, 1.35); self.outil(a, "--envoyer"); self.demandes()
        refaire(f"- {dite}  [{dite}]"); self.assertEqual(self.demandes(), [dite] * 2); self.assertAlmostEqual(self.duree(a, dite), 1250, delta=20)
        # Refusée une seconde fois : ni cette prise, ni la toute première. Trois demandes pour rien, l'outil le dit ; relancé, il en demande d'autres.
        self.assertIn("Google redonne", refaire(dite)); self.assertEqual(self.demandes(), [dite] * 3); self.assertAlmostEqual(self.duree(a, dite), 1250, delta=20)
        self.assertNotIn("Google redonne", refaire(dite)); self.assertEqual(self.demandes(), [dite]); self.assertAlmostEqual(self.duree(a, dite), 1350, delta=20)

    def test_la_reprise_donne_une_seconde_chance(self):
        dite = "Touche la petite aiguille."; a = f"{self.dossier}/a"; reprise = lambda *o, **env: self.lancer(a, "generer.py", "--reprise", *o, **{**self.LA_SIENNE, **env})
        self.ecrire(f"{a}/voix/clips.json", [x for x in self.clips() if x["say"] in (dite, "Les coquilles d'œuf.")])
        self.google.parler = lambda voix, contenu, debit, suite=[0.5, 0.8, 0.6]: (8000 * np.sin(np.arange(int(SR * (suite.pop(0) if contenu == dite else 1.0))) * 0.06)).astype("<i2").tobytes()
        self.lancer(a, "generer.py", "--envoyer", **self.LA_SIENNE); self.assertEqual(sorted(self.demandes()), ["Les coquilles d'œuf."] + [dite] * 3)
        sortie = reprise(); self.assertIn("1 clips à reprendre sur 2", sortie); self.assertIn("Essai à blanc", sortie); self.assertEqual(self.demandes(), [])
        # Le clip mis à l'abri avant la reprise est remplacé par le nouveau, pas seulement ajouté.
        self.assertIn("2 clips mis à l'abri", self.lancer(a, "generer.py", "--abri", **self.LA_SIENNE))
        self.durer(4, 1.3); self.assertIn("Pack de Google terminé", reprise("--envoyer")); self.assertEqual(self.demandes(), [dite] * 2, "les trois premières prises sont déjà là")
        ms = {k: v[3] for k, v in self.index(a)["clips"].items()}; self.assertAlmostEqual(ms["touche la petite aiguille|."], 1300, delta=40); self.assertEqual(self.lire(f"{a}/voix/rapport.json")["a_revoir"], [])
        self.assertIn("1 clips mis à l'abri", self.lancer(a, "generer.py", "--abri", **self.LA_SIENNE)); self.assertEqual(self.compte()[:2], (2, 0))

    def test_la_reprise_s_arrete_a_six_prises_et_ne_touche_pas_au_pack_publie(self):
        dite = "Touche la petite aiguille."; a = f"{self.dossier}/a"; self.ecrire(f"{a}/voix/clips.json", [x for x in self.clips() if x["say"] == dite])
        lancer = lambda *o, **env: self.lancer(a, "generer.py", *o, **{**self.LA_SIENNE, **env})
        self.durer(0.6, 0.6, 0.6); lancer("--envoyer"); self.demandes()
        self.assertIn("Attendre le mois suivant", lancer("--reprise", "--envoyer", code=1, ESSAI_PLAFOND="1500")); self.assertEqual(self.demandes(), [])
        self.durer(0.6, 0.9, 0.6); lancer("--reprise", "--envoyer"); self.assertEqual(self.demandes(), [dite] * 3); self.assertAlmostEqual(self.le_clip(a)[0], 900, delta=40)
        self.assertIn("0 clips à reprendre", lancer("--reprise", "--envoyer")); self.assertEqual(self.demandes(), [], "six prises, pas une de plus")
        self.pousser(a); b = self.session("b"); self.assertIn("0 clips à reprendre", self.lancer(b, "generer.py", "--reprise", **self.LA_SIENNE))

    def test_la_reprise_sur_une_autre_machine_garde_l_ancien_clip_s_il_est_meilleur(self):
        dite = "Touche la petite aiguille."; a, seul = f"{self.dossier}/a", [x for x in self.clips() if x["say"] == dite]; self.ecrire(f"{a}/voix/clips.json", seul)
        self.durer(0.5, 0.8, 0.6); self.lancer(a, "generer.py", "--envoyer", **self.LA_SIENNE); self.lancer(a, "generer.py", "--abri", **self.LA_SIENNE)
        b = self.session("b"); self.ecrire(f"{b}/voix/clips.json", seul); self.demandes()  # les prises de la première machine n'y sont pas
        self.durer(*[0.5] * 6); self.lancer(b, "generer.py", "--reprise", "--envoyer", **self.LA_SIENNE); self.assertEqual(self.demandes(), [dite] * 6); self.assertAlmostEqual(self.le_clip(b)[0], 800, delta=40)
        self.assertIn("0 clips à reprendre", self.lancer(b, "generer.py", "--reprise", "--envoyer", **self.LA_SIENNE)); self.assertEqual(self.demandes(), [])

    def test_sans_github(self):
        a = f"{self.dossier}/a"; self.git("a", "remote", "set-url", "origin", f"{self.dossier}/nulle-part.git")
        for options in ((), ("--envoyer",)): self.assertRegex(self.lancer(a, "generer.py", *options, code=1), r"^Arrêt\. GitHub ne répond pas")
        self.assertEqual(self.google.entetes, [])

    def test_avant_un_long_arret(self):
        a = f"{self.dossier}/a"; self.google.pannes = [200] * 45 + [403]; self.lancer(a, "generer.py", "--envoyer", code=1); self.google.pannes = []
        for combien in (40, 0): self.assertIn(f"{combien} clips mis à l'abri", self.lancer(a, "generer.py", "--abri"))
        b = self.session("b"); n = len(self.clips()) - 1
        sortie = self.lancer(b, "generer.py"); self.assertIn("40 clips repris de la branche voix-google-en-cours", sortie); self.assertIn(f"{n - 40} clips à faire", sortie)
        self.assertIn("Pack de Google terminé", self.lancer(b, "generer.py", "--envoyer")); self.assertEqual((len(self.index(b)["clips"]), self.compte()), (n + 1, (2, 0, *self.recu())))

    def test_les_oublis(self):
        a = f"{self.dossier}/a"
        self.assertIn("enlever VOIX_MOTEUR=supertonic", self.lancer(a, "generer.py", "--envoyer", code=1, VOIX_MOTEUR="supertonic"))
        for oubli in ("VOIX_GOOGLE", "VOIX_DEBIT"): self.assertIn("VOIX_GOOGLE et VOIX_DEBIT vont ensemble", self.lancer(a, "generer.py", "--envoyer", code=1, **{oubli: None}))
        self.assertIn("Voix refusée", self.lancer(a, "generer.py", code=1, VOIX_GOOGLE="fr-FR-Polyglot-1"))
        for options in (("--envoie",), ("--abri", "--envoyer"), ("--abri", "--reprise")): self.assertIn("Arrêt. Options", self.lancer(a, "generer.py", *options, code=1))
        self.assertEqual((self.google.recus, os.path.exists(f"{a}/public")), ([], False))


class LeBanc(Atelier):
    def clips(self): return self.lire(f"{RACINE}/voix/clips.json")
    def garnir(self, a): os.symlink(f"{RACINE}/public", f"{a}/public")

    def test_a_l_aveugle_de_bout_en_bout(self):
        a = f"{self.dossier}/a"; self.google.refuser = lambda voix, contenu: "Chirp" in voix and "<phoneme" in contenu
        self.assertIn("Essai à blanc", self.lancer(a, "banc.py")); self.assertIn("pas assez de gratuit ce mois-ci pour chirp3-hd.", self.lancer(a, "banc.py", "--envoyer", code=1, ESSAI_PLAFOND="2000")); self.assertEqual(self.google.entetes, [])
        self.google.pannes = [400]; self.assertRegex(self.lancer(a, "banc.py", "--envoyer", code=1), r"^Vrai Google[^$]*\nArrêt\. Google refuse \(400\)[^\n]*Au centre de tri[^\n]*\n$"); self.google.pannes = []
        sortie = self.lancer(a, "banc.py", "--envoyer"); self.assertEqual(self.compte(), (2, 0, *self.recu())); noms = re.compile(r"chirp|leda|studio|wavenet|neural|supertonic|google cloud", re.I)
        montre = sortie[sortie.index("À donner avec la page"):]; self.assertNotRegex(montre, noms); self.assertNotRegex(sortie, "(?i)refus|envoyés|comptés|restants")
        page = open_texte(f"{a}-banc/page.html"); mesures = open_texte(f"{a}-banc/mesures.json")
        for texte in (mesures, re.sub(r"[A-Za-z0-9+/=]{40,}", "", page)): self.assertFalse(re.search(r"(?i)fr-FR|leda|studio-|wavenet|supertonic", texte), "un nom de voix se lit")
        self.assertEqual({k for m in json.loads(mesures).values() for k in m}, {"phrases"}, "ni variation, ni débit, ni refus")
        d = json.loads(re.search(r"^const D = (.*);$", page, re.M).group(1).replace("<\\/", "</")); cle = self.lire(f"{a}-banc/cle.json")
        self.assertEqual((d["lettres"], len(d["phrases"]), len(d["prises"])), (list("ABCD"), 26, 11))
        lettre = {c["voix"]: l for l, c in cle.items()}; leda, actuelle = lettre[self.VOIX], next(l for v, l in lettre.items() if v.startswith("Supertonic"))
        for p in d["phrases"]:
            self.assertTrue(all(p["sons"].values()) and all(p["dictees"].values()), "aucune lame grisée")
            if p["dictee"]:  # la balise refusée, et la voix actuelle, rejouent le texte normal : rien ne les distingue à l'écran
                self.assertEqual([l for l in "ABCD" if p["dictees"][l] == p["sons"][l]], sorted((leda, actuelle)), p["texte"])
        for p in d["prises"]: self.assertEqual({l: len(x) for l, x in p["sons"].items()}, dict.fromkeys("ABCD", 4))
        # La voix actuelle : le clip publié, pas une copie réencodée.
        index = self.index(a); paquet, debut, longueur, _ms = index["clips"][next(c["key"] for c in self.clips() if c["say"] == "ba")]
        with open(f"{a}/public/voix/{index['paquets'][paquet]['nom']}", "rb") as f: f.seek(debut); self.assertTrue(base64.b64decode(next(p for p in d["phrases"] if p["texte"] == "ba")["sons"][actuelle]) == f.read(longueur))
        # Relancer ne redemande rien, refus compris, et garde les lettres.
        avant = len(self.google.recus); self.lancer(a, "banc.py", "--envoyer"); self.assertEqual((len(self.google.recus), {l: c["voix"] for l, c in self.lire(f"{a}-banc/cle.json").items()}), (avant, {l: c["voix"] for l, c in cle.items()}))
        # Après son choix, même sur une autre machine : la page suffit.
        montree = self.lancer(a, "banc.py", "--cle"); self.assertRegex(montree, rf"{leda} = {self.VOIX} .*refusée 18"); self.assertRegex(montree, rf"{lettre['fr-FR-Wavenet-F']} = fr-FR-Wavenet-F .*± 0.0 %.*toujours pareille")
        self.assertEqual(self.lancer(a, "banc.py", f"--cle={a}-banc/page.html", VOIX_BANC=f"{self.dossier}/ailleurs"), montree)
        self.assertIn("Arrêt. Options", self.lancer(a, "banc.py", "--envoyer", "--cle", code=1))

    def test_la_deuxieme_ecoute(self):
        a, preferee = f"{self.dossier}/a", "fr-FR-Chirp3-HD-Sulafat"
        self.assertRegex(self.lancer(a, "banc.py", VOIX_TOUR="2"), "(?s)12 voix, 12 phrases, .*Essai à blanc"); self.assertEqual(self.google.entetes, [])
        self.assertIn("VOIX_TOUR vaut 1", self.lancer(a, "banc.py", code=1, VOIX_TOUR="3"))
        # Chaque voix souffle d'abord au lieu de dire « ba » ; Kore ne dit jamais « pu ! ».
        souffle, vus = b"\x20\x02" * 4000, set()
        def parler(voix, contenu, debit):
            muette = (contenu == "ba" and (voix, contenu) not in vus) or (contenu == "pu !" and voix.endswith("Kore")); vus.add((voix, contenu))
            return souffle if muette else son(voix, contenu, debit)
        self.google.parler = parler
        sortie = self.lancer(a, "banc.py", "--envoyer", VOIX_TOUR="2"); self.assertEqual(self.compte(), (1, 0, *self.recu()))
        self.assertLessEqual(self.recu()[0], int(re.search(r"([\d ]+) en tout", sortie).group(1).replace(" ", "")))
        self.assertIn("Jamais dites par au moins une voix, même redemandées (le dire avec la page) : pu !\n", sortie)
        self.assertNotRegex(sortie[sortie.index("À donner avec la page"):], "(?i)chirp|sulafat|zephyr|kore|google cloud"); self.assertIn("VOIX_TOUR=2 banc.py --cle", sortie)
        page, cle = open_texte(f"{a}-banc/page.html"), self.lire(f"{a}-banc/cle.json"); self.assertIn("Douze voix mélangées", page)
        self.assertNotRegex(re.sub(r"[A-Za-z0-9+/=]{40,}", "", page), "(?i)fr-FR|sulafat|achernar|chirp")
        d = json.loads(re.search(r"^const D = (.*);$", page, re.M).group(1).replace("<\\/", "</"))
        self.assertEqual(("".join(d["lettres"]), len(d["phrases"]), d["prises"]), ("ABCDEFGHIJKL", 12, []))
        self.assertEqual((sorted(cle), len({c["voix"] for c in cle.values()})), (list("ABCDEFGHIJKL"), 12))
        kore = next(l for l, c in cle.items() if c["voix"].endswith("Kore"))  # la page écrit qui n'a rien dit : toutes ces voix sont de la même famille
        self.assertEqual({p["texte"]: p["muettes"] for p in d["phrases"] if any(p["muettes"])}, {"pu !": [[kore], []]})
        self.assertEqual([l for l, m in self.lire(f"{a}-banc/mesures.json").items() for p in m["phrases"] if p["suspect"]], [kore], "un silence n'est jamais bien reconnu")
        # Seule la préférée est redite, et cela ne se voit que dans la clé.
        self.assertEqual(sorted(json.dumps(c["silences"]) for c in cle.values()), ['{"ba": 1, "pu !": 10}'] + ['{"ba": 1}'] * 11)
        demandes = [json.dumps(q, sort_keys=True) for q in self.google.corps if q["input"].get("text") not in ("ba", "pu !")]
        self.assertEqual({json.loads(q)["voice"]["name"] for q in demandes if demandes.count(q) > 1}, {preferee})
        self.assertEqual([c["voix"] for c in cle.values() if c["variation"]], [preferee])
        montree = self.lancer(a, "banc.py", "--cle", VOIX_TOUR="2"); self.assertEqual((montree.count("une seule prise"), montree.count("d'une prise à l'autre")), (11, 1))


def open_texte(chemin):
    with open(chemin, encoding="utf-8") as f: return f.read()


if __name__ == "__main__":
    unittest.main()
