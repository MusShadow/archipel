#!/usr/bin/env python3
# Met à l'abri les clips déjà faits par Google, sur une branche à part du dépôt : si la machine de la session est effacée pendant un long
# arrêt, la suivante les reprend, au lieu de les redemander et de dépenser deux fois le gratuit du mois (docs/voix-google.md).
#   generer.py --abri   envoie les clips faits et pas encore publiés ; toute autre commande de generer.py commence par les reprendre
# Seulement quand il le faut : ces sons pèsent autant que ceux du pack (107 Mo en tout). Publics comme lui, ils ne servent plus une fois
# le pack publié : effacer alors la branche sur GitHub.
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from branche import RACINE, Branche, Refus

NOM = "voix-google-en-cours"
FICHIER = re.compile(r"([0-9a-f]{16})\.(mp3|json)")


class Sauvegarde:
    def __init__(self, cache, racine=RACINE): self.cache, self.branche = cache, Branche(NOM, racine, delai=900)

    def _complet(self, h): return all(os.path.exists(os.path.join(self.cache, f"{h}.{ext}")) for ext in ("mp3", "json"))

    def reprendre(self):
        """Remet dans le cache les clips mis à l'abri qui n'y sont pas. Rend leur nombre."""
        version = self.branche.derniere()
        absents = {h for h, _ext in (m.groups() for m in map(FICHIER.fullmatch, self.branche.noms(version)) if m) if not self._complet(h)} if version else set()
        if not absents: return 0
        lus = {}
        for nom, octets in self.branche.lire(version, lambda nom: FICHIER.fullmatch(nom) and nom[:16] in absents).items(): lus.setdefault(nom[:16], {})[nom[17:]] = octets
        repris = 0
        for h, d in lus.items():
            if set(d) != {"mp3", "json"} or json.loads(d["json"])["h"] != h: continue
            # Le son d'abord : un clip n'existe que quand ses deux fichiers sont là.
            for ext in ("mp3", "json"):
                with open(os.path.join(self.cache, f"{h}.{ext}"), "wb") as f: f.write(d[ext])
            repris += 1
        return repris

    def envoyer(self, empreintes):
        """Envoie sur la branche les clips de cette liste qui n'y sont pas encore, ou qu'on a refaits depuis. Rend leur nombre."""
        version = self.branche.derniere()
        deja = self.branche.contenu(version) if version else {}
        fichiers = [f"{h}.{ext}" for h in sorted(set(empreintes)) if self._complet(h) for ext in ("mp3", "json")]
        objets = zip(fichiers, self.branche.objets([os.path.join(os.path.abspath(self.cache), f) for f in fichiers]), strict=True) if fichiers else ()
        nouveaux = {f: o for f, o in objets if deja.get(f) != o}
        if not nouveaux: return 0
        combien = len({f[:16] for f in nouveaux})
        if not self.branche.ecrire(version, nouveaux, f"Voix de Google en cours : {combien} clips de plus mis à l'abri"):
            raise Refus(f"Une autre session vient d'écrire sur la branche « {NOM} ». Relancer la même commande.")
        return combien
