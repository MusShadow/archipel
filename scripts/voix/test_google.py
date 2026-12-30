#!/usr/bin/env python3
# Tests du compteur de caractères, de l'appel à Google et de la sauvegarde des clips (branche.py, compteur.py, voix_google.py, sauvegarde.py),
# contre un faux serveur et un petit « GitHub » sur cette machine : rien ne sort. Le moteur et le banc d'écoute : test_moteur.py.
# Lancés par `bun test` (tests/voix_google.test.ts), donc aussi par la CI. Seuls : python3 scripts/voix/test_google.py
import collections, contextlib, datetime, io, json, multiprocessing, os, random, shutil, subprocess, sys, tempfile, threading, time, unittest, unittest.mock
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compteur as cpt, sauvegarde, voix_google as vg
from branche import Branche
from compteur import Compteur, Refus
from faux_google import FauxGoogle
from sauvegarde import Sauvegarde

ICI = os.path.dirname(os.path.abspath(__file__))
LEDA, WAVENET, STUDIO = "fr-FR-Chirp3-HD-Leda", "fr-FR-Wavenet-F", "fr-FR-Studio-A"
PHRASES = {"Il fait beau.", "Une aiguille.", "Bravo !", "refuse-moi", "Je dis", "ba"}
quand = lambda s: lambda: datetime.datetime.fromisoformat(s).replace(tzinfo=datetime.timezone.utc)
MILIEU, JANVIER = quand("2026-12-15T12:00:00"), quand("2027-01-10T12:00:00")
os.environ["GIT_CONFIG_GLOBAL"] = "/dev/null"  # ni signature ni réglage de cette machine


def debits_en_boucle(depot, journal, n):
    c = Compteur(Branche(cpt.NOM, depot), journal, MILIEU)
    for _ in range(n): c.debiter("banc", "studio", 3)


def jusqu_au_refus(depot, journal, plafond, sortie):
    """Une machine qui envoie tant qu'on la laisse faire."""
    cpt.PLAFOND["studio"], cpt.TRANCHE, partis = plafond, 1000, 0; c = Compteur(Branche(cpt.NOM, depot), journal, MILIEU)
    try:
        while True: c.debiter("pack", "studio", 170); partis += 170
    except Refus as e: sortie.put((partis, str(e)))
    c.clore("pack")


class Base(unittest.TestCase):
    """Un « GitHub » (distant.git), et deux machines : chacune sa copie du projet, chacune son journal."""
    def setUp(self):
        d = tempfile.TemporaryDirectory(); self.addCleanup(d.cleanup); self.dossier = d.name
        self.git(d.name, "init", "-q", "--bare", "-b", "v2", "distant.git")
        for nom in ("a", "b"):
            self.git(d.name, "clone", "-q", "distant.git", nom)
            for k, v in (("user.name", "essai"), ("user.email", "essai@exemple.fr")): self.git(nom, "config", k, v)
        self.git("a", "checkout", "-q", "-b", "v2")
        for i in range(2): self.git("a", "commit", "-q", "--allow-empty", "-m", f"code {i}")
        self.git("a", "push", "-q", "origin", "v2"); self.git("b", "pull", "-q", "origin", "v2")
        self.compteur().recreer(neuf=True)

    def git(self, ou, *a, **k): return subprocess.run(["git", "-C", os.path.join(self.dossier, ou), *a], check=True, capture_output=True, text=True, **k).stdout
    def compteur(self, maintenant=MILIEU, machine="a"): return Compteur(Branche(cpt.NOM, f"{self.dossier}/{machine}"), f"{self.dossier}/journal-{machine}", maintenant)
    def versions(self): return int(self.git("distant.git", "rev-list", "--count", cpt.NOM))

    def github(self):
        """Ce que GitHub garde : {fichier: série}."""
        noms = self.git("distant.git", "ls-tree", "--name-only", cpt.NOM).split()
        return {f: json.loads(self.git("distant.git", "show", f"{cpt.NOM}:{f}")) for f in noms if f != cpt.NOTICE}

    def series(self, fam="studio"):
        """Les séries de GitHub qui ont cette famille, en court : [(travail, close ?, réservés, envoyés)]."""
        return sorted((f.split(".")[1], s["clos"], s["familles"][fam]["reserve"], s["familles"][fam]["envoye"]) for f, s in self.github().items() if fam in s["familles"])

    def abimer(self, fichiers):
        """Quelqu'un écrit à la main dans la branche."""
        b = Branche(cpt.NOM, f"{self.dossier}/b"); self.assertTrue(b.ecrire(b.derniere(), {f: b.objet(t.encode()) for f, t in fichiers.items()}, "à la main"))

    @contextlib.contextmanager
    def coupure(self, machine="a"):
        """GitHub ne répond plus à cette machine."""
        self.git(machine, "remote", "set-url", "origin", f"{self.dossier}/nulle-part.git")
        try: yield
        finally: self.git(machine, "remote", "set-url", "origin", f"{self.dossier}/distant.git")

    def refuse(self, extrait, f, *a, **k):
        avant = self.git("distant.git", "for-each-ref")
        with self.assertRaises(Refus) as e: f(*a, **k)
        self.assertIn(extrait, str(e.exception)); self.assertEqual(self.git("distant.git", "for-each-ref"), avant, "un refus ne change rien sur GitHub")


class LeCompteur(Base):
    def test_seules_les_familles_gratuites(self):
        self.assertEqual([cpt.famille(v) for v in (LEDA, "fr-FR-Neural2-F", STUDIO, WAVENET, "fr-FR-Standard-G")],
                         ["chirp3-hd", "neural2", "studio", "wavenet-standard", "wavenet-standard"])
        for v in ("fr-FR-Polyglot-1", "fr-FR-Chirp-HD-F", "en-US-Studio-O", "gemini-3-flash-tts", "Leda", "", LEDA + "\n", LEDA + "x9", "fr-FR-Chirp3-HD-", "fr-fr-wavenet-f"):
            with self.assertRaises(Refus): cpt.famille(v)

    def test_plafond_a_90_pour_cent(self):
        self.assertEqual(cpt.PLAFOND, {"chirp3-hd": 900_000, "neural2": 900_000, "studio": 900_000, "wavenet-standard": 3_600_000})
        c = self.compteur(); self.refuse("il en reste 900 000", c.debiter, "pack", "studio", 900_001)
        c.debiter("pack", "studio", 899_990); self.assertEqual(self.series(), [("pack", False, 899_990, 0)])
        c.debiter("pack", "studio", 10); self.refuse("il en reste 0", c.debiter, "pack", "studio", 1); self.refuse("il en reste 0", self.compteur(machine="b").debiter, "banc", "studio", 1)
        c.debiter("pack", "neural2", 1); self.assertEqual(c.restes(), {"chirp3-hd": 900_000, "neural2": 880_000, "studio": 0, "wavenet-standard": 3_600_000})
        for n in (0, -5, 1.5, "3", True, None): self.refuse("Nombre de caractères refusé", c.debiter, "pack", "neural2", n)
        self.refuse("Famille inconnue", c.debiter, "pack", "gemini", 1)

    def test_par_tranches_que_github_connait_d_abord(self):
        c = self.compteur(); avant = self.versions(); c.debiter("pack", "studio", 5)
        self.assertEqual((self.series(), self.versions() - avant), ([("pack", False, 20_000, 0)], 1))
        c.debiter("pack", "studio", 19_985); c.debiter("pack", "studio", 10); self.assertEqual(self.versions() - avant, 1)  # rien de plus à dire à GitHub tant que la tranche suffit
        c.debiter("pack", "studio", 7); self.assertEqual((self.series(), self.versions() - avant), ([("pack", False, 40_000, 20_000)], 2))
        c.debiter("pack", "studio", 19_990); c.debiter("pack", "studio", 20); self.assertEqual(self.series(), [("pack", False, 59_997, 39_997)])  # vingt mille de plus que ce qui est parti
        c.debiter("pack", "chirp3-hd", 1); self.assertEqual((self.series(), self.series("chirp3-hd")), ([("pack", False, 59_997, 40_017)], [("pack", False, 20_000, 0)]))

    def test_clore_rend_le_reste(self):
        c = self.compteur(); avant = self.versions(); c.clore("banc"); self.assertEqual(self.versions(), avant)  # rien d'ouvert, rien à dire
        c.debiter("banc", "studio", 1200); self.assertEqual(c.restes()["studio"], 880_000)
        c.clore("banc"); c.clore("banc"); self.assertEqual((self.series(), c.restes()["studio"], self.versions() - avant), ([("banc", True, 20_000, 1200)], 898_800, 2))
        c.debiter("banc", "studio", 5); self.assertEqual(self.series(), [("banc", False, 20_000, 0), ("banc", True, 20_000, 1200)])  # une autre série, un autre fichier
        c.debiter("pack", "studio", 5); c.clore("banc"); self.assertEqual(self.series(), [("banc", True, 20_000, 5), ("banc", True, 20_000, 1200), ("pack", False, 20_000, 5)])

    def test_sans_github_rien_ne_part(self):
        c = self.compteur()
        with self.coupure():
            for _ in range(2): self.refuse("GitHub ne répond pas", c.debiter, "pack", "studio", 1)
            self.refuse("GitHub ne répond pas", c.restes); self.refuse("GitHub ne répond pas", c.bilan); self.refuse("GitHub ne répond pas", c.recreer)
        c.debiter("pack", "studio", 20_000)
        with self.coupure():  # la tranche est finie : la suivante n'existe pas tant que GitHub ne l'a pas dit, même après un premier refus
            for _ in range(2): self.refuse("GitHub ne répond pas", c.debiter, "pack", "studio", 1)
            self.refuse("GitHub ne répond pas", self.compteur().debiter, "pack", "studio", 1)
        c.debiter("pack", "studio", 1); self.assertEqual((self.series(), len(self.github())), ([("pack", False, 40_000, 20_000)], 1))
        with self.coupure(): self.refuse("GitHub ne répond pas", c.debiter, "banc", "studio", 1)
        c.debiter("autre", "studio", 1); self.assertEqual([x[0] for x in self.series()], ["autre", "pack"]); self.assertEqual(len(self.github()), 2)  # la tranche refusée ne laisse rien

    def test_fin_de_serie_sans_github(self):
        c = self.compteur(); c.debiter("pack", "studio", 700)
        with self.coupure(), contextlib.redirect_stdout(io.StringIO()) as sortie: c.finir("pack")
        self.assertIn("Compteur pas à jour sur GitHub", sortie.getvalue()); self.assertEqual(self.series(), [("pack", False, 20_000, 0)])
        c = self.compteur(); self.assertEqual(c.restes()["studio"], 899_300)  # cette machine sait ; les autres comptent toute la tranche
        self.assertEqual(self.compteur(machine="b").restes()["studio"], 880_000)
        c.debiter("banc", "studio", 1); self.assertEqual(self.series(), [("banc", False, 20_000, 0), ("pack", True, 20_000, 700)])
        for bilan, dit in ((True, "899 299 restants"), (False, "à jour sur GitHub.\n")):
            with contextlib.redirect_stdout(io.StringIO()) as sortie: c.finir("banc", bilan)
            self.assertIn(dit, sortie.getvalue()); self.assertEqual("restants" in sortie.getvalue(), bilan)

    def test_reponse_perdue(self):
        # GitHub a bien reçu, mais la réponse se perd : la tranche est à cette machine, pas une autre à prendre.
        c = self.compteur(); vrai = c.branche._git
        def coupe(*a, **k):
            out = vrai(*a, **k)
            if a[0] == "push": raise Refus("connexion coupée")
            return out
        with unittest.mock.patch.object(c.branche, "_git", side_effect=coupe): c.debiter("pack", "studio", 3)
        self.assertEqual(self.series(), [("pack", False, 20_000, 0)]); self.compteur().debiter("pack", "studio", 4)
        self.assertEqual(self.series(), [("pack", False, 20_000, 3)])
        # Pire : la réponse se perd, puis plus rien ne répond. La machine n'envoie pas, mais elle se souvient de sa tranche.
        def coupe_tout(*a, **k):
            if a[0] == "ls-remote" and coupe_tout.apres: raise Refus("GitHub ne répond pas")
            coupe_tout.apres |= a[0] == "push"; return coupe(*a, **k)
        coupe_tout.apres = False; vrai = c.branche._git
        with unittest.mock.patch.object(c.branche, "_git", side_effect=coupe_tout): self.assertRaises(Refus, c.debiter, "banc", "neural2", 3)
        self.compteur().debiter("banc", "neural2", 4); self.assertEqual(self.series("neural2"), [("banc", False, 20_000, 0)])

    def test_deux_machines_a_la_fois(self):
        # La deuxième écrit juste après que la première a lu : GitHub refuse la première, qui relit et voit la place prise.
        a, b = self.compteur(), self.compteur(machine="b"); vrai, fois = a._relire, []
        def lire_puis_se_faire_doubler():
            out = vrai()
            if not fois: fois.append(1); b.debiter("banc", "studio", 895_000)
            return out
        with unittest.mock.patch.object(a, "_relire", side_effect=lire_puis_se_faire_doubler): a.debiter("pack", "studio", 10)
        self.assertEqual(self.series(), [("banc", False, 895_000, 0), ("pack", False, 5000, 0)])
        self.refuse("il en reste 4 990", a.debiter, "pack", "studio", 4991); b.clore("banc"); a.debiter("pack", "studio", 4990)
        with unittest.mock.patch.object(a, "_publier", return_value=False), unittest.mock.patch.object(cpt.time, "sleep"): self.refuse("20 fois de suite", a.debiter, "pack", "neural2", 1)

    def test_plusieurs_machines_jusqu_au_plafond(self):
        contexte = multiprocessing.get_context("spawn"); sortie = contexte.Queue(); self.git(self.dossier, "clone", "-q", "distant.git", "c")
        for k, v in (("user.name", "essai"), ("user.email", "essai@exemple.fr")): self.git("c", "config", k, v)
        taches = [contexte.Process(target=jusqu_au_refus, args=(f"{self.dossier}/{m}", f"{self.dossier}/journal-{m}", 9000, sortie)) for m in "abc"]
        for t in taches: t.start()
        partis = [sortie.get(timeout=100) for _ in taches]
        for t in taches: t.join()
        self.assertEqual([e for _, e in partis if "ce mois-ci sous le plafond" not in e], [])
        self.assertEqual(sum(x[3] for x in self.series()), sum(n for n, _ in partis)); self.assertTrue(8000 < sum(n for n, _ in partis) <= 9000, partis)

    def test_plusieurs_programmes_et_plusieurs_fils(self):
        c = self.compteur(); c.debiter("banc", "studio", 3); lancer = multiprocessing.get_context("spawn").Process
        # Deux copies du projet sur la même machine, un seul journal : aucun débit ne se perd.
        taches = [lancer(target=debits_en_boucle, args=(f"{self.dossier}/{m}", c.journal, 60)) for m in "ab" * 2] + [threading.Thread(target=debits_en_boucle, args=(f"{self.dossier}/a", c.journal, 60)) for _ in range(3)]
        for t in taches: t.start()
        for t in taches: t.join()
        self.compteur().clore("banc"); self.assertEqual(self.series(), [("banc", True, 20_000, 3 + 7 * 60 * 3)])

    def test_close_par_un_autre_programme(self):
        c = self.compteur(); c.debiter("pack", "studio", 10); self.compteur().clore("pack"); c.debiter("pack", "studio", 4)  # deux programmes de la même machine
        self.assertEqual(self.series(), [("pack", False, 20_000, 0), ("pack", True, 20_000, 10)])

    def test_un_arret_en_pleine_serie(self):
        self.compteur().debiter("pack", "studio", 15_000)  # le programme est tué ici
        c = self.compteur(); c.debiter("pack", "studio", 4000); self.assertEqual(self.series(), [("pack", False, 20_000, 15_000)])  # la même série continue
        shutil.rmtree(c.journal)  # la machine est effacée : sa tranche reste comptée en entier, et elle seule
        c = self.compteur(); self.assertEqual(c.restes()["studio"], 880_000); c.debiter("pack", "studio", 1); c.clore("pack")
        self.assertEqual((self.series(), c.restes()["studio"]), ([("pack", False, 20_000, 15_000), ("pack", True, 20_000, 1)], 879_999))

    def test_une_machine_ramenee_a_un_etat_d_avant(self):
        c = self.compteur(); c.debiter("pack", "studio", 100); shutil.copytree(c.journal, f"{self.dossier}/copie"); c.debiter("pack", "studio", 900); c.clore("pack")
        shutil.rmtree(c.journal); os.rename(f"{self.dossier}/copie", c.journal); c = self.compteur(); self.assertEqual(c.restes()["studio"], 899_000)
        c.debiter("pack", "studio", 5); self.assertEqual(self.series(), [("pack", False, 20_000, 0), ("pack", True, 20_000, 1000)])

    def test_git_sur_le_code_ne_touche_pas_au_compteur(self):
        c = self.compteur(); traces = lambda: [self.git("a", *x) for x in (("status", "--porcelain"), ("branch", "-a"), ("rev-parse", "HEAD"), ("stash", "list"))] + [os.path.exists(f"{self.dossier}/a/.git/FETCH_HEAD")]
        with open(f"{self.dossier}/a/en-cours.txt", "w") as f: f.write("travail pas encore committé")
        self.git("a", "add", "en-cours.txt"); avant = traces(); c.debiter("pack", "studio", 700); c.clore("pack"); self.assertEqual(traces(), avant)
        for commande in (("reset", "-q", "--hard", "HEAD~1"), ("clean", "-qfdx"), ("checkout", "-q", "--orphan", "autre")): self.git("a", *commande); self.assertEqual(self.compteur().restes()["studio"], 899_300)
        self.git("b", "push", "-q", "--force", "origin", "HEAD~1:v2"); self.assertEqual(self.compteur(machine="b").restes()["studio"], 899_300)  # même le code effacé sur GitHub

    def test_mois_du_pacifique(self):
        # À Paris le 31 décembre à 8 h 30, il est encore le 30 pour Google ; une heure plus tard, c'est la veille du changement.
        self.assertEqual(self.compteur(quand("2026-12-31T07:30:00")).mois(), "2026-12"); self.compteur(quand("2026-12-31T07:30:00")).debiter("banc", "studio", 1)
        for h in ("2026-12-31T08:30:00", "2027-01-01T07:59:00", "2027-01-01T08:01:00", "2027-01-02T07:59:00", "2027-02-28T20:00:00", "2028-02-29T20:00:00"):
            self.refuse("Le mois de facturation change", self.compteur(quand(h)).debiter, "banc", "studio", 1)
        self.compteur(quand("2028-02-28T20:00:00")).debiter("banc", "studio", 1)
        self.assertEqual(self.compteur(quand("2027-01-02T08:01:00")).mois(), "2027-01")

    def test_une_serie_ne_passe_pas_le_mois(self):
        c = self.compteur(); c.debiter("pack", "studio", 800_000); c.maintenant = JANVIER; c.debiter("pack", "studio", 7)
        self.assertEqual({f.split(".")[0]: s["familles"]["studio"] for f, s in self.github().items()}, {m: {"reserve": r, "envoye": e, "requetes": q} for m, r, e, q in (("2026-12", 800_000, 800_000, 1), ("2027-01", 20_000, 0, 0))})
        c.clore("pack"); self.assertEqual((c.restes()["studio"], self.compteur().restes()["studio"], [s["clos"] for s in self.github().values()]), (899_993, 100_000, [True, True]))
        c = self.compteur(); c.debiter("banc", "neural2", 1); c.maintenant = JANVIER; c.debiter("banc", "neural2", 1); self.assertEqual(self.series("neural2"), [("banc", False, 20_000, 0), ("banc", False, 20_000, 1)])

    def test_compteur_abime(self):
        c = self.compteur(); c.debiter("banc", "studio", 100); (f, s), = self.github().items(); texte = json.dumps(s)
        for casse in ("", "{", "[]", "{}", texte.replace('"reserve": 20000', '"reserve": -20000'), texte.replace('"studio"', '"gemini"'), texte.replace('"clos": false', '"clos": 0'), texte.replace('"envoye": 0', '"envoye": "0"'),
                      texte.replace('"clos": false', '"clos": false, "clos": true'), texte.replace('"requetes": 0', '"autre": 0'), texte.replace('"requetes": 0', '"requetes": 0.5'), texte.replace('"familles"', '"famille"'), "<<<<<<< HEAD\n" + texte):
            self.assertNotEqual(casse, texte); self.abimer({f: casse}); b = self.compteur(machine="b")
            for g, a in ((b.debiter, ("banc", "studio", 1)), (b.bilan, ()), (b.restes, ())): self.refuse("illisible", g, *a)
        self.abimer({f: texte, "copie.json": texte}); self.refuse("nom de fichier inattendu", self.compteur().restes); self.compteur().recreer()
        self.assertEqual((set(self.compteur(machine="b").restes().values()), self.compteur(JANVIER).restes()["studio"]), ({0}, 900_000))
        self.refuse("il en reste 0", c.debiter, "banc", "studio", 19_901); self.refuse("va bien", c.recreer)

    def test_compteur_disparu(self):
        c = self.compteur(); self.refuse("va bien", c.recreer); c.debiter("banc", "studio", 100); self.git("distant.git", "branch", "-q", "-D", cpt.NOM)
        for g, a in ((c.debiter, ("autre", "studio", 1)), (c.clore, ("banc",)), (c.bilan, ()), (self.compteur(machine="b").debiter, ("banc", "studio", 1))): self.refuse("On ne repart jamais de zéro", g, *a)
        with unittest.mock.patch.object(c.branche, "ecrire", return_value=False): self.refuse("Une autre session vient d'écrire", c.recreer)
        c.recreer(); self.refuse("il en reste 0", c.debiter, "banc", "studio", 1); self.assertIn("« inconnu »", c.bilan())
        janvier = self.compteur(JANVIER); janvier.debiter("banc", "studio", 5); self.assertEqual(janvier.restes()["studio"], 880_000)
        self.git("distant.git", "update-ref", f"refs/heads/{cpt.NOM}", "v2"); self.refuse("On ne repart jamais de zéro", c.restes)  # une branche du même nom, mais pas la bonne

    def test_une_branche_ramenee_en_arriere(self):
        c = self.compteur(); c.debiter("pack", "studio", 700); c.clore("pack"); self.git("distant.git", "update-ref", f"refs/heads/{cpt.NOM}", f"{cpt.NOM}~2"); self.assertEqual(self.series(), [])
        self.assertEqual(c.restes()["studio"], 899_300); c.debiter("banc", "studio", 1)  # cette machine se souvient, et le rend à GitHub
        self.assertEqual(self.series(), [("banc", False, 20_000, 0), ("pack", True, 20_000, 700)])
        b = Branche(cpt.NOM, f"{self.dossier}/b"); f = next(iter(self.github())); b.ecrire(b.derniere(), {f: b.objet(json.dumps(self.github()[f]).encode())}, "sans la notice", vider=True)
        self.refuse("On ne repart jamais de zéro", c.restes)

    def test_journal_abime(self):
        c = self.compteur(); c.debiter("banc", "studio", 100); (f,) = os.listdir(c.journal); chemin = os.path.join(c.journal, f)
        with open(chemin, "w") as j: j.write("{")
        self.refuse(f"remet en route, et sa tranche reste comptée en entier : {chemin}", c.debiter, "banc", "studio", 1); self.refuse("va bien", c.recreer)
        os.remove(chemin); self.assertEqual(c.restes()["studio"], 880_000); c.debiter("banc", "studio", 1); self.assertEqual(len(self.series()), 2)

    def test_rien_n_est_ecrit_a_moitie(self):
        c = self.compteur(); c.debiter("banc", "studio", 100); (f,) = os.listdir(c.journal); chemin = os.path.join(c.journal, f); bon = cpt.lire_texte(chemin)
        with unittest.mock.patch.object(cpt.json, "dump", side_effect=lambda d, s, **k: (s.write('{"clos'), (_ for _ in ()).throw(OSError("disque plein")))[0]):
            with self.assertRaises(OSError): c.debiter("banc", "studio", 1)
        self.assertEqual((cpt.lire_texte(chemin), len(os.listdir(c.journal))), (bon, 2)); avant = os.stat(chemin).st_ino; c.debiter("banc", "studio", 1)
        self.assertNotEqual(os.stat(chemin).st_ino, avant, "un fichier neuf prend la place de l'ancien, d'un coup"); c.clore("banc"); self.assertEqual(self.series(), [("banc", True, 20_000, 101)])
        self.refuse("illisible", c._noter, f, {"clos": True, "familles": {"studio": {"reserve": "beaucoup", "envoye": 1, "requetes": 1}}})

    def test_bilan(self):
        a, b = self.compteur(), self.compteur(machine="b"); a.debiter("pack", "studio", 10); a.clore("pack"); a.debiter("pack", "studio", 25); b.debiter("pack", "studio", 40); a.debiter("banc", "neural2", 3)
        sortie = a.bilan(); self.assertIn("2026-12", sortie); self.assertIn("RÉPÉTITION", sortie)
        self.assertIn("« pack », studio : 35 envoyés, 2 appels, 3 séries ; en cours, 20 000 réservés par", sortie); self.assertIn("par cette machine", sortie); self.assertIn("par une autre", sortie)
        self.assertIn("« banc », neural2 : 3 envoyés, 1 appels, 1 série ;", sortie); self.assertIn("40 010 comptés,   859 990 restants sous le plafond de 900 000", sortie)


class EnMemoire:
    """La même chose que Branche, sans git : une écriture n'est acceptée que par-dessus la dernière. « panne » : ce qui casse au prochain appel."""
    def __init__(self, github): self.github, self.panne, self.nom, self.racine = github, None, cpt.NOM, "/en-memoire"
    def _casser(self, quand):
        if self.panne == quand: self.panne = None; raise Refus(f"GitHub ne répond pas ({quand})")
    def derniere(self): self._casser("lecture"); return len(self.github) or None
    def lire(self, version): return self.github[version - 1]
    def objet(self, octets): return octets
    def ecrire(self, version, fichiers, message, vider=False):
        self._casser("envoi")
        if (version or 0) != len(self.github): return False
        self.github.append({**(self.github[version - 1] if version and not vider else {}), **fichiers}); self._casser("réponse"); return True


class AuHasard(unittest.TestCase):
    """Des machines qui réservent, envoient, closent, tombent en panne, sont tuées ou effacées, dans n'importe quel ordre et l'une au milieu de
    l'autre. À chaque instant, ce que GitHub compte doit couvrir ce que Google a vraiment reçu, sans jamais dépasser le plafond."""
    def une_vie(self, graine, pas):
        r, github, recu, epuise = random.Random(graine), [], collections.Counter(), False; instant = [quand("2026-12-10T12:00:00")()]
        with tempfile.TemporaryDirectory() as d:
            neuve = lambda m: Compteur(EnMemoire(github), f"{d}/{m}", lambda: instant[0])
            neuve("a").recreer(neuf=True); machines = {m: neuve(m) for m in "abc"}
            def agir(m, profondeur=0):
                c, travail = machines[m], r.choice(("pack", "banc")); acte = r.choices(("envoyer", "clore", "tuer", "effacer", "panne", "doublee"), (60, 12, 6, 2, 8, 12))[0]
                if acte == "envoyer":
                    fam, n = r.choice(("studio", "neural2")), r.randint(1, 130)
                    try: c.debiter(travail, fam, n)
                    except Refus: return
                    if r.random() < 0.95: recu[c.mois(), fam] += n  # le reste : tuée entre le débit et l'envoi
                elif acte == "clore":
                    with contextlib.suppress(Refus): c.clore(travail)
                elif acte == "tuer": machines[m] = neuve(m)
                elif acte == "effacer": shutil.rmtree(c.journal, ignore_errors=True); machines[m] = neuve(m)
                elif acte == "panne": c.branche.panne = r.choice(("lecture", "envoi", "réponse"))
                elif not profondeur:  # une autre machine agit entre la lecture et l'écriture de celle-ci
                    vrai, fois = c._relire, []
                    def relire():
                        out = vrai()
                        if not fois: fois.append(1); agir(r.choice([x for x in "abc" if x != m]), 1)
                        return out
                    with unittest.mock.patch.object(c, "_relire", side_effect=relire), contextlib.suppress(Refus):
                        n = r.randint(1, 130); c.debiter(travail, "studio", n); recu[c.mois(), "studio"] += n
            for _ in range(pas):
                agir(r.choice("abc")); instant[0] += datetime.timedelta(minutes=r.choice((0, 0, 1, 9, 600)))
                temoin = neuve("temoin"); series = temoin._relire()[2]  # une machine neuve : elle ne sait que ce que GitHub sait
                for (mois, fam), n in recu.items():
                    compte = sum(cpt.compte(s, fam) for f, s in series.items() if f.startswith(mois))
                    self.assertTrue(n <= compte <= cpt.PLAFOND[fam], (graine, mois, fam, n, compte)); epuise |= compte > cpt.PLAFOND[fam] - 130
        return epuise, len({m for m, _ in recu}), sum(recu.values())

    def test_au_hasard(self):
        with unittest.mock.patch.dict(cpt.PLAFOND, {"studio": 3000, "neural2": 1500}), unittest.mock.patch.object(cpt, "TRANCHE", 200), unittest.mock.patch.object(cpt.os, "fsync"), unittest.mock.patch.object(cpt.time, "sleep"):
            vies = [self.une_vie(graine, 250) for graine in range(int(os.environ.get("ESSAI_VIES", "12")))]
        # Le tirage est bien allé là où ça pourrait casser : des plafonds atteints, un changement de mois.
        self.assertGreater(sum(e for e, _, _ in vies), len(vies) // 2); self.assertGreater(max(m for _, m, _ in vies), 1); self.assertGreater(min(n for _, _, n in vies), 500)


class LaSauvegarde(Base):
    def abri(self, nom):
        cache = f"{self.dossier}/cache-{nom}"; os.makedirs(cache, exist_ok=True)
        return Sauvegarde(cache, f"{self.dossier}/{nom}")

    def clip(self, abri, n, h=None, ext=("mp3", "json")):
        nom = f"{n:016x}"
        for e in ext:
            with open(f"{abri.cache}/{nom}.{e}", "wb") as f: f.write(json.dumps({"h": h or nom, "ms": n}).encode() if e == "json" else bytes(range(256)) * n)
        return nom

    def contenu(self, abri):
        out = {}
        for nom in sorted(os.listdir(abri.cache)):
            with open(f"{abri.cache}/{nom}", "rb") as f: out[nom] = f.read()
        return out

    def test_une_autre_session_reprend_les_clips(self):
        a, b = self.abri("a"), self.abri("b")
        self.assertEqual(b.reprendre(), 0)  # pas encore de sauvegarde
        noms = [self.clip(a, n) for n in (1, 2, 3)]
        self.assertEqual((a.envoyer(noms), a.envoyer(noms)), (3, 0))
        self.assertEqual((b.reprendre(), b.reprendre()), (3, 0))
        self.assertEqual(self.contenu(b), self.contenu(a))
        noms.append(self.clip(a, 4))
        self.assertEqual((a.envoyer(noms), b.reprendre()), (1, 1))
        self.assertEqual(self.contenu(b), self.contenu(a))
        noms.append(self.clip(b, 5))
        self.assertEqual((b.envoyer(noms), a.reprendre()), (1, 1))

    def test_un_clip_refait_remplace_celui_qui_etait_a_l_abri(self):
        a, b = self.abri("a"), self.abri("b"); noms = [self.clip(a, n) for n in (1, 2)]; self.assertEqual(a.envoyer(noms), 2)
        with open(f"{a.cache}/{noms[0]}.mp3", "wb") as f: f.write(b"une meilleure prise")
        self.assertEqual((a.envoyer(noms), a.envoyer(noms), b.reprendre()), (1, 0, 2)); self.assertEqual(self.contenu(b), self.contenu(a))

    def test_deux_envois_en_meme_temps_ne_s_ecrasent_pas(self):
        a, b = self.abri("a"), self.abri("b")
        a.envoyer([self.clip(a, 1)]); avant = a.branche.derniere(); b.envoyer([self.clip(b, 2)]); apres = a.branche.derniere()
        with unittest.mock.patch.object(a.branche, "derniere", side_effect=[avant, apres]), self.assertRaisesRegex(Refus, "Une autre session"): a.envoyer([self.clip(a, 3)])
        self.assertEqual(a.reprendre(), 1); self.assertEqual(a.envoyer([f"{3:016x}"]), 1)

    def test_le_depot_ne_bouge_pas(self):
        a = self.abri("a"); ou = a.branche.racine
        with open(f"{ou}/en-cours.txt", "w") as f: f.write("travail pas encore committé")
        self.git(ou, "add", "en-cours.txt")
        etat = lambda: [self.git(ou, *c) for c in (("status", "--porcelain"), ("rev-parse", "HEAD"), ("ls-remote", "origin", "refs/heads/v2"), ("branch",))]
        avant = etat(); a.envoyer([self.clip(a, 1)])
        self.assertEqual(etat(), avant)
        self.assertEqual(a.branche.noms(a.branche.derniere()), {f"{1:016x}.json", f"{1:016x}.mp3"})

    def test_seulement_des_clips_entiers(self):
        a, b = self.abri("a"), self.abri("b")
        noms = [self.clip(a, 1), self.clip(a, 2, ext=("mp3",)), self.clip(a, 3, ext=("json",)), self.clip(a, 4, h="0" * 16), "../../etc/passwd"]
        self.assertEqual(a.envoyer(noms), 2)      # les clips 2 et 3 n'ont qu'un fichier
        self.assertEqual(b.reprendre(), 1)        # l'empreinte écrite dans le clip 4 n'est pas la sienne
        self.assertEqual(sorted(self.contenu(b)), [f"{1:016x}.json", f"{1:016x}.mp3"])
        self.git("a", "checkout", "-q", "--orphan", "intrus")
        for nom in ("intrus.sh", f"{7:016x}.mp3", f"{8:016x}.json"):
            with open(f"{self.dossier}/a/{nom}", "w") as f: f.write(json.dumps({"h": f"{8:016x}"}))
        self.git("a", "add", "."); self.git("a", "commit", "-q", "-m", "intrus"); self.git("a", "push", "-q", "--force", "origin", f"intrus:{sauvegarde.NOM}")
        self.assertEqual(b.reprendre(), 0); self.assertEqual(sorted(self.contenu(b)), [f"{1:016x}.json", f"{1:016x}.mp3"])

    def test_un_clip_repris_a_moitie_n_existe_pas(self):
        a, b = self.abri("a"), self.abri("b"); a.envoyer([self.clip(a, 1)])
        ouvrir, ecrits = open, []
        def open_qui_casse(nom, mode="r", *r, **k):
            if mode == "wb" and str(nom).startswith(b.cache):
                ecrits.append(nom)
                if len(ecrits) == 2: raise OSError("disque plein")
            return ouvrir(nom, mode, *r, **k)
        with unittest.mock.patch("builtins.open", open_qui_casse), self.assertRaises(OSError): b.reprendre()
        self.assertEqual(sorted(self.contenu(b)), [f"{1:016x}.mp3"], "le son d'abord : sans sa fiche, un clip n'est jamais pris pour fini")
        self.assertEqual(b.reprendre(), 1)

    def test_github_injoignable(self):
        a = self.abri("a")
        with self.coupure():
            with self.assertRaisesRegex(Refus, "GitHub ne répond pas"): a.envoyer([self.clip(a, 1)])
            with self.assertRaisesRegex(Refus, "GitHub ne répond pas"): a.reprendre()


class LAppel(Base):
    def setUp(self):
        super().setUp()
        self.google = FauxGoogle(); threading.Thread(target=self.google.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(self.google.server_close); self.addCleanup(self.google.shutdown)
        self.c = self.compteur(); self.google.heure = MILIEU().timestamp(); self.attentes = []

    def voix(self, nom=LEDA, **k):
        return vg.Google(nom, "banc", **{"envoyer": True, "compteur": self.c, "cache": self.dossier, "url": self.google.url, "phrases": PHRASES, "dormir": self.attentes.append, **k})

    def compte(self, fam="chirp3-hd"):
        """Ce que le compteur sait : (caractères envoyés, appels)."""
        x = [s["familles"][fam] for s in self.c._relire()[2].values() if fam in s["familles"]]; return sum(y["envoye"] for y in x), sum(y["requetes"] for y in x)

    def test_essai_a_blanc_par_defaut(self):
        v = vg.Google(LEDA, "banc", compteur=self.c, cache=self.dossier, url=self.google.url, phrases=PHRASES)
        with self.assertRaisesRegex(Refus, "Essai à blanc"): v.dire("Bravo !")
        with self.assertRaisesRegex(Refus, "Essai à blanc"): v.precharger([("Bravo !", None, 0)])
        self.assertEqual((self.google.recus, self.google.entetes, self.compte()), ([], [], (0, 0)))

    def test_une_phrase(self):
        pcm, sr = self.voix(debit=0.9).dire("Il fait beau.")
        self.assertEqual((sr, len(pcm) > 1000), (24000, True))
        self.assertEqual(self.google.recus, [(LEDA, "Il fait beau.", 200)])
        self.assertEqual(self.google.corps, [{"input": {"text": "Il fait beau."}, "voice": {"languageCode": "fr-FR", "name": LEDA},
                                              "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000, "speakingRate": 0.9}}])
        self.assertEqual(self.compte(), (13, 1))

    def test_aucune_cle_dans_la_requete(self):
        self.voix().dire("Bravo !")
        for e in self.google.entetes: self.assertEqual([k for k in e if k.lower() in ("authorization", "x-goog-api-key", "cookie")], [])

    def test_seulement_les_phrases_de_l_appli(self):
        v = self.voix(); aiguille = vg.dicter("Une aiguille.", {"aiguille": "eɡɥij"})
        with self.assertRaisesRegex(Refus, "pas une phrase de l'appli"): v.dire("Bonjour Léa !")
        with self.assertRaisesRegex(Refus, "pas une phrase de l'appli"): v.dire(vg.dicter("Une épine.", {"épine": "epin"}), "Une épine.")
        for contenu in ("Bonjour Léa !", "a" * 900, aiguille.replace("Une", "Léa, une"), "<speak>Léa</speak>", aiguille + "Léa", "<speak>Une aiguille.</speak>".replace("aiguille", '<sub alias="Léa">aiguille</sub>'),
                        "<speak>Une aiguille.<!-- Léa --></speak>", "<speak>Une aiguille.</speak><!-- Léa -->", '<speak>Une <phoneme alphabet="ipa" ph="Léa">aiguille</phoneme>.</speak>', '<speak>Une <phoneme alphabet="ipa" ph="ma léa">aiguille</phoneme>.</speak>', aiguille.replace("<speak>", '<speak xml:lang="fr">')):
            with self.assertRaisesRegex(Refus, "ne dit pas la phrase de l'appli"): v.dire(contenu, "Une aiguille.")
        for contenu in ("a" * 1001, " ", ""):
            with self.assertRaisesRegex(Refus, "vide ou trop long"): v.dire(contenu, "ba")
        self.assertEqual(self.google.recus, [])
        v.dire(aiguille, "Une aiguille.")
        self.assertEqual(self.google.corps[0]["input"], {"ssml": '<speak>Une <phoneme alphabet="ipa" ph="egɥij">aiguille</phoneme>.</speak>'})
        self.assertEqual(self.compte(), (len(aiguille), 1))
        toutes = vg.phrases_de_l_appli(); self.assertTrue({"Je dis", "Une aiguille."} & toutes); self.assertFalse([p for p in toutes if "⟨" in p])

    def test_deja_fait_ne_repart_pas(self):
        a = self.voix().dire("Bravo !"); b = self.voix().dire("Bravo !")
        self.assertEqual((a, len(self.google.recus)), (b, 1))
        self.voix(debit=0.8).dire("Bravo !"); self.assertEqual(len(self.google.recus), 2)
        self.voix("fr-FR-Chirp3-HD-Kore").dire("Bravo !"); self.assertEqual(len(self.google.recus), 3)

    def test_voix_toujours_pareille(self):
        """Il faut plusieurs phrases refaites à l'identique, et aucune différente, pour ne plus rien redemander."""
        with unittest.mock.patch.object(vg, "PREUVES", 3):
            v = self.voix(WAVENET)
            for t in ("Bravo !", "ba", "Je dis"): self.assertFalse(v.toujours_pareil(), t); [v.dire(t, prise=p) for p in (0, 1)]
            self.assertTrue(v.toujours_pareil()); self.assertEqual(len(self.google.recus), 6)
            for t in ("Bravo !", "ba"): self.voix(WAVENET).dire(t, prise=4)
            v.dire("Il fait beau."); v.dire("Il fait beau.", prise=1); self.assertEqual(len(self.google.recus), 7)
            c = self.voix(); [c.dire("Bravo !", prise=p) for p in range(3)]
            self.assertEqual(len(self.google.recus), 10)

    def test_une_coincidence_ne_suffit_pas(self):
        """Le banc du 30 décembre : « ba » redit une fois à l'identique, et toute la voix passait pour toujours pareille."""
        self.google.parler = lambda voix, contenu, debit: b"\1\0" * (2400 if contenu == "ba" else 2400 + len(self.google.recus))
        v = self.voix(); [v.dire("ba", prise=p) for p in range(vg.PREUVES + 2)]
        self.assertFalse(v.toujours_pareil(), "la même phrase, même dix fois, ne prouve rien sur les autres")
        a, b = (v.dire("Bravo !", prise=p) for p in (0, 1)); self.assertNotEqual(a, b)
        with unittest.mock.patch.object(vg, "PREUVES", 1): self.assertFalse(self.voix().toujours_pareil(), "une seule différence suffit, même après un redémarrage")

    def test_pannes_passageres_comptees(self):
        self.google.pannes = [503, 429]
        self.voix().dire("Bravo !")
        self.assertEqual([c for *_, c in self.google.recus], [503, 429, 200])
        self.assertEqual(self.compte(), (21, 3))
        self.assertEqual(self.attentes, [5, 20])

    def test_connexion_coupee(self):
        self.google.pannes = [0, -1, 200, -2, 200]
        v = self.voix(); v.dire("Bravo !"); v.dire("ba")
        self.assertEqual([c for *_, c in self.google.recus], [0, -1, 200, -2, 200])
        self.assertEqual(self.compte(), (3 * 7 + 2 * 2, 5))

    def test_panne_qui_dure(self):
        self.google.pannes = [500] * 9
        with self.assertRaisesRegex(vg.Panne, "après 3 essais"): self.voix().dire("Bravo !")
        self.assertEqual(len(self.google.recus), 3)

    def test_son_d_un_autre_format(self):
        self.google.sr = 16000
        with self.assertRaisesRegex(vg.Panne, "illisible"): self.voix().dire("Bravo !")
        self.assertEqual([f for f in os.listdir(f"{self.dossier}/brut")], [])

    def test_acces_refuse_ne_coute_rien(self):
        self.google.acces = 403
        with self.assertRaises(vg.Panne) as e: self.voix().dire("Bravo !")
        self.assertIn("Network secrets", str(e.exception)); self.assertNotIn("AIza", str(e.exception))
        self.assertEqual((self.google.recus, self.compte()), ([], (0, 0)))

    def test_voix_disparue(self):
        with self.assertRaisesRegex(vg.Panne, "n'est plus dans la liste"): self.voix("fr-FR-Wavenet-Z").dire("Bravo !")
        self.assertEqual(self.google.recus, [])

    def test_acces_retire_en_route(self):
        v = self.voix(); v.dire("Bravo !"); self.google.pannes = [403, 400]
        with self.assertRaisesRegex(vg.Panne, "Google refuse \\(403\\)"): v.dire("Il fait beau.")
        self.google.message = "API key not valid. Please pass a valid API key."
        dictee = vg.dicter("Il fait beau.", {"beau": "bo"})
        with self.assertRaisesRegex(vg.Panne, "Google refuse \\(400\\)"): v.dire(dictee, "Il fait beau.")
        v.dire(dictee, "Il fait beau."); self.assertEqual(len(self.google.recus), 4)  # la balise n'y était pour rien

    def test_une_balise_refusee_est_retenue(self):
        v = self.voix(); self.google.message = "Invalid SSML"; dictee = vg.dicter("refuse-moi", {"refuse-moi": "ʁəfyz"})
        for _ in range(2):
            with self.assertRaisesRegex(vg.TexteRefuse, "Invalid SSML"): v.dire(dictee, "refuse-moi")
        with self.assertRaises(vg.TexteRefuse): self.voix().dire(dictee, "refuse-moi", 2)
        self.assertEqual((self.voix().precharger([(dictee, "refuse-moi", p) for p in range(3)]), len(self.google.recus), self.compte()), (0, 1, (len(dictee), 1)))
        self.assertTrue(self.voix().deja_fait(dictee, 2))
        v.dire("Bravo !")

    def test_une_phrase_normale_refusee_arrete_tout(self):
        self.google.message = "Bizarre"; self.google.pannes = [400]; v = self.voix()
        with self.assertRaisesRegex(vg.Panne, "Google refuse \\(400\\) : Bizarre | Bravo !"): v.dire("Bravo !")
        v.dire("Bravo !"); self.assertEqual(len(self.google.recus), 2)  # rien de retenu : la fois d'après, on redemande

    @unittest.mock.patch.dict(cpt.PLAFOND, {"chirp3-hd": 500})
    def test_jamais_plus_que_le_plafond(self):
        v = self.voix()
        with self.assertRaisesRegex(Refus, "il en reste 6 ce mois-ci"):
            for p in range(100): v.dire("Il fait beau.", prise=p)
        self.assertEqual((self.google.caracteres(), self.compte()), (494, (494, 38)))

    @unittest.mock.patch.dict(cpt.PLAFOND, {"chirp3-hd": 500})
    def test_plusieurs_fils_jamais_plus_que_le_plafond(self):
        with self.assertRaisesRegex(Refus, "il en reste"): self.voix().precharger([("Il fait beau.", None, p) for p in range(100)], fils=8)
        self.assertLessEqual(self.google.caracteres(), 500); self.assertLessEqual(self.google.caracteres(), self.compte()[0])

    def test_precharger(self):
        demandes = [(t, None, p) for t in ("Bravo !", "ba") for p in (0, 1)] + [(vg.dicter("refuse-moi", {"refuse-moi": "ʁəfyz"}), "refuse-moi", p) for p in (0, 1)]
        self.assertEqual(self.voix().precharger(demandes), 4)
        self.assertEqual(self.voix().precharger(demandes[:4]), 0)

    def test_une_panne_arrete_les_demandes_en_attente(self):
        self.google.pannes = [403] * 100
        with self.assertRaisesRegex(vg.Panne, "Google refuse \\(403\\)"): self.voix().precharger([("ba", None, p) for p in range(100)])
        self.assertLess(len(self.google.recus), 20)

    def test_pas_de_detour(self):
        self.google.pannes = [302]
        with self.assertRaisesRegex(vg.Panne, "Google refuse \\(302\\)"): self.voix().dire("Bravo !")

    def test_fin_de_serie(self):
        with self.assertRaises(vg.FinDeSerie): self.voix(fin=1).dire("Bravo !")
        self.assertEqual(self.google.recus, [])

    def test_adresse_et_debit(self):
        for u in ("http://texttospeech.googleapis.com/v1", "https://exemple.fr", "http://127.0.0.1:80@exemple.fr", "http://127.0.0.1:1/x"):
            with self.assertRaises(Refus): self.voix(url=u)
        for d in (0.2, 3): self.assertRaises(Refus, self.voix, debit=d)

    def test_le_vrai_google_ne_va_qu_avec_le_vrai_compteur(self):
        v = self.voix(url=vg.URL); v._ouvreur = None  # aucun appel n'est possible
        with self.assertRaisesRegex(Refus, "vrai compteur"): v.dire("Bravo !")
        self.assertEqual((self.c.vrai, Compteur().vrai, Compteur().branche.nom), (False, True, "compteur-google"))

    def test_sans_github_aucune_phrase_ne_part(self):
        with self.coupure(), self.assertRaisesRegex(Refus, "GitHub ne répond pas"): self.voix().dire("Bravo !")
        self.assertEqual(self.google.recus, []); self.voix().dire("Bravo !"); self.assertEqual(self.compte(), (7, 1))

    def test_une_horloge_fausse_arrete_tout(self):
        for heure, bon in (("2026-12-15T12:50:00", True), ("2027-01-15T12:00:00", False), ("2026-12-15T10:30:00", False)):
            self.google.heure = quand(heure)().timestamp()
            if bon: self.voix().dire("ba"); continue
            with self.assertRaisesRegex(vg.Panne, "pas à l'heure"): self.voix().dire("Bravo !")
        self.assertEqual(len(self.google.recus), 1)

    def test_une_seule_serie_a_la_fois(self):
        code = f"import sys; sys.path.insert(0, {ICI!r}); import voix_google; voix_google.une_seule_serie({self.dossier!r}); print('prête', flush=True); sys.stdin.read()"
        p = subprocess.Popen([sys.executable, "-c", code], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
        with p:
            self.assertEqual(p.stdout.readline(), "prête\n")
            with self.assertRaisesRegex(Refus, "Une autre série tourne déjà"): self.voix().dire("Bravo !")
            p.stdin.close()
        self.assertEqual(self.google.recus, []); self.voix().dire("Bravo !"); self.voix(debit=0.7).dire("Bravo !")  # dans le même programme, pas de gêne

    def test_cadence(self):
        t = [0.0]; c = vg.Cadence(90, lambda: t[0], lambda s: t.__setitem__(0, t[0] + s)); departs = []
        for i in range(400):
            c.attendre(); departs.append(t[0]); t[0] += 0.2 * (i % 3)
        for d in departs: self.assertLessEqual(sum(d <= x < d + 60 for x in departs), 90)

    def test_chaque_appel_attend_son_tour(self):
        cadence = unittest.mock.Mock(); self.google.pannes = [503]
        v = self.voix(cadence=cadence); v.dire("Bravo !"); v.precharger([("ba", None, 0), ("Je dis", None, 0)])
        self.assertEqual((cadence.attendre.call_count, len(self.google.recus)), (4, 4))
        self.assertEqual((vg.PAR_MINUTE, self.voix().cadence.par_minute), (90, 90))

    def test_une_serie_relancee_ne_double_pas_le_debit(self):
        brut = os.path.join(self.dossier, "sons"); os.makedirs(brut); maintenant = time.time()
        for i in range(100):  # quatre-vingts sons de la série d'avant, vingt plus vieux
            nom = os.path.join(brut, f"{i}.wav"); open(nom, "w").close(); os.utime(nom, (maintenant - (30 if i < 80 else 300),) * 2)
        c = vg.cadence_en_cours(brut); c.dormir = lambda s: (_ for _ in ()).throw(InterruptedError)
        for _ in range(10): c.attendre()
        with self.assertRaises(InterruptedError): c.attendre()
        self.assertEqual(len(vg.cadence_en_cours(os.path.join(self.dossier, "rien"))._departs), 0)

    def test_masquer(self):
        self.assertEqual(vg.masquer("clé AIzaSyA-0123456789_abc, jeton ya29.a0b1-c2_d3, nouvelle clé 'AQ.Ab8RN6-0123456789_x', FAQ.exemple"),
                         "clé [clé masquée], jeton [clé masquée], nouvelle clé '[clé masquée]', FAQ.exemple")

    # ---------- Répétition ----------
    def python(self, code, **env):
        r = subprocess.run([sys.executable, "-c", f"import sys; sys.path.insert(0, {ICI!r})\n" + code], capture_output=True, text=True,
                           env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "VOIX_CACHE": self.dossier, "VOIX_GOOGLE_ESSAI": "", **env})
        self.assertEqual((r.returncode, r.stderr), (0, "")); return r.stdout.split()

    def test_la_repetition_est_a_part(self):
        code = f"import voix_google as vg; v = vg.ouvrir({LEDA!r}, 'banc'); print(v.url, v.brut, v.compteur.branche.racine, v.compteur.journal, v.compteur.vrai, v.cadence.par_minute)"
        a_part = f"{self.dossier}/google/repetition"
        self.assertEqual(self.python(code, VOIX_GOOGLE_ESSAI=self.google.url), [self.google.url, f"{a_part}/brut", f"{a_part}/compteur.git", f"{a_part}/journal", "False", "1000000"])
        self.assertEqual(self.python(code), [vg.URL, f"{self.dossier}/google/brut", cpt.RACINE, f"{self.dossier}/google/journal", "True", "90"])

    def test_la_repetition_ne_vise_que_cette_machine(self):
        for adresse in (vg.URL, "http://127.0.0.1:80.exemple.fr", "http://localhost:8123", "1"):
            sortie = self.python(f"import voix_google as vg\ntry: vg.ouvrir({LEDA!r}, 'banc', envoyer=True); print('ouverte')\nexcept vg.Refus: print('refus')", VOIX_GOOGLE_ESSAI=adresse)
            self.assertEqual(sortie, ["refus"], adresse)

    def test_les_commandes_en_repetition(self):
        env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "VOIX_CACHE": self.dossier, "VOIX_GOOGLE_ESSAI": self.google.url}; self.google.heure = None
        lancer = lambda *a: subprocess.run([sys.executable, *a], cwd=cpt.RACINE, capture_output=True, text=True, env=env)
        r = lancer("scripts/voix/voix_google.py", "controle"); self.assertEqual((r.returncode, "Accès ouvert" in r.stdout, len(self.google.entetes)), (0, True, 1), r)
        for options, code, dit in (((), 0, "RÉPÉTITION, pas le vrai compteur"), (("recreer",), 1, "va bien"), (("clore",), 1, "Usage")):
            r = lancer("scripts/voix/compteur.py", *options); self.assertEqual((r.returncode, dit in r.stdout + r.stderr), (code, True), r)
        r = lancer("scripts/voix/voix_google.py"); self.assertEqual((r.returncode, "Essai à blanc" in r.stdout, "900 000 restants" in r.stdout), (0, True, True), r)


class LaDictee(unittest.TestCase):
    def test_dicter(self):
        self.assertEqual(vg.dicter("Il est vingt heures.", {"vingt heures": "vɛ̃tœʁ"}), '<speak>Il est <phoneme alphabet="ipa" ph="vɛ̃tœʁ">vingt heures</phoneme>.</speak>')
        ours = vg.dicter("Ours & « ours » < pas les oursons !", {"ours": "uʁs"})
        self.assertEqual(ours.count("<phoneme"), 2); self.assertIn("&amp; «", ours); self.assertIn("&lt; pas les oursons", ours)
        self.assertEqual(vg.texte_dit(ours), "Ours & « ours » < pas les oursons !")
        self.assertEqual(vg.dicter("ba", {}), "ba")
        for son in ('a"b', "a b", "Ba", "ba1", "", "a" * 41):
            with self.assertRaisesRegex(ValueError, "alphabet phonétique"): vg.dicter("ba", {"ba": son})
        for texte, sons in (("Un chat.", {"ours": "uʁs"}), ("Un ours.", {"ours": "uʁs", "chat": "ʃa"})):
            with self.assertRaises(ValueError): vg.dicter(texte, sons)

    def test_un_mot_elide_se_dit_d_un_bloc(self):
        for texte, attendu in (("Les coquilles d'œuf.", ("dœf", "d'œuf")), ("L’œuf.", ("lœf", "L’œuf")), ("Jusqu'œuf", ("ʒyskœf", "Jusqu'œuf")), ("Un œuf.", ("œf", "œuf"))):
            self.assertIn('ph="%s">%s</phoneme>' % attendu, vg.dicter(texte, {"œuf": "œf"}))
        self.assertIn('ph="dœf">d\'œuf<', vg.dicter("Les coquilles d'œuf.", {"d'œuf": "dœf"}))
        self.assertEqual(vg.mots_dictes("Un œuf et l'ours.", {"Œuf": "œf", "ours": "uʁs", "chat": "ʃa", "our": "uʁ"}), {"Œuf": "œf", "ours": "uʁs"})
        self.assertEqual(vg.mots_dictes("Aujourd'hui, presqu'île, porte-œuf.", {"hui": "ɥi", "île": "il", "œuf": "œf"}), {})


if __name__ == "__main__":
    unittest.main()
