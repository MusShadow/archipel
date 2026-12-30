# Une branche de GitHub qui sert de rangement, à côté du code : on la lit et on l'écrit sans toucher ni aux fichiers de la copie de travail,
# ni à ce qui est prêt à committer. Deux usages : le compteur de la voix de Google (compteur.py) et les clips mis à l'abri (sauvegarde.py).
import io, os, subprocess, tarfile, tempfile

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))


class Refus(Exception):
    """Un garde-fou a dit non : rien n'est parti chez Google."""


class Branche:
    def __init__(self, nom, racine=RACINE, delai=180): self.nom, self.racine, self.delai = nom, racine, delai  # secondes par commande git

    def _git(self, *a, entree=None, index=None):
        env = {**os.environ, **({"GIT_INDEX_FILE": index} if index else {})}
        try: r = subprocess.run(["git", "-C", self.racine, *a], input=entree, capture_output=True, timeout=self.delai, env=env)
        except subprocess.TimeoutExpired: raise Refus(f"GitHub ne répond pas (git {a[0]}).") from None
        if r.returncode: raise Refus(f"GitHub ne répond pas ou refuse (branche « {self.nom} », git {a[0]}) : {r.stderr.decode(errors='replace').strip()[-200:]}")
        return r.stdout

    def derniere(self):
        """La dernière version sur GitHub, copiée ici si besoin ; None si la branche n'existe pas."""
        version = self._git("ls-remote", "origin", f"refs/heads/{self.nom}").decode().split("\t")[0]
        if not version: return None
        if subprocess.run(["git", "-C", self.racine, "cat-file", "-e", f"{version}^{{commit}}"], capture_output=True).returncode:
            self._git("fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", version)
        return version

    def contenu(self, version):
        """Les fichiers d'une version, sans les lire : {nom: objet}."""
        lignes = (l.split("\t", 1) for l in self._git("ls-tree", "-r", "-z", version).decode().split("\0") if l)
        return {nom: infos.split()[2] for infos, nom in lignes}

    def noms(self, version): return set(self.contenu(version))

    def lire(self, version, voulu=lambda nom: True):
        """Les fichiers d'une version : {nom: octets}."""
        if not self.noms(version): return {}  # tarfile ne sait pas lire une archive vide
        with tarfile.open(fileobj=io.BytesIO(self._git("archive", "--format=tar", version))) as t:
            return {f.name: t.extractfile(f).read() for f in t if f.isfile() and voulu(f.name)}

    def objet(self, octets): return self._git("hash-object", "-w", "--no-filters", "--stdin", entree=octets).decode().strip()
    def objets(self, chemins): return self._git("hash-object", "-w", "--no-filters", "--stdin-paths", entree="\n".join(chemins).encode()).decode().split()

    def ecrire(self, version, fichiers, message, vider=False):
        """Ajoute ou remplace des fichiers ({nom: objet}) par-dessus cette version, et l'envoie. Rend False si une autre session a écrit entre-temps :
        GitHub refuse alors la nôtre, et il faut relire. « vider » : les autres fichiers disparaissent."""
        with tempfile.TemporaryDirectory() as d:  # un index à part
            index = os.path.join(d, "index")
            if version and not vider: self._git("read-tree", version, index=index)
            self._git("update-index", "--add", "--index-info", index=index, entree="".join(f"100644 {o}\t{f}\n" for f, o in fichiers.items()).encode())
            arbre = self._git("write-tree", index=index).decode().strip()
        neuve = self._git("commit-tree", arbre, *(["-p", version] if version else []), "-m", f"{message} [skip ci]").decode().strip()
        try: self._git("push", "--quiet", "origin", f"{neuve}:refs/heads/{self.nom}")
        except Refus:
            maintenant = self.derniere()
            if maintenant == version: raise
            return maintenant == neuve  # arrivé quand même, réponse perdue
        return True
