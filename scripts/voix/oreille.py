#!/usr/bin/env python3
# La deuxième oreille. La reconnaissance vocale du contrôle (Parakeet) devine les mots : elle écrit « chat » même quand la voix dit « tchat ».
# Celle-ci (Omnilingual 300M, de Meta, licence Apache 2.0) écrit lettre à lettre ce qu'elle entend. Elle se trompe un peu : une faute dans une
# phrase ne veut rien dire, deux valent une autre prise. Elle connaît 1 600 langues : une phrase bien dite, juste avant, la garde en français.
import functools, os, re, subprocess
import numpy as np

MODELE = "sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12"

# Elle n'écrit pas les nombres (« C'est le vingt et un. » → « c'est le ») : dans les sons attendus, NOMBRE vaut pour n'importe quoi, même rien.
NOMBRE = "•"
_N = "zéro|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|quatre-vingts?|cent|mille"
NOMBRES = re.compile(rf"(?<![\w-])(?:{_N})(?:[ -](?:et[ -])?(?:une?|{_N}))*(?![\w-])", re.I)

def attendus(texte, sons_de):
    """Les sons d'un texte, ses nombres mis à part."""
    return NOMBRE.join(sons_de(bout) if bout.strip() else "" for bout in NOMBRES.split(texte))


def _avance(rang, attendus, sons):
    for s in sons:
        n = [rang[0] + 1]
        for i, a in enumerate(attendus, 1): n.append(min(rang[i], n[i - 1], rang[i - 1]) if a == NOMBRE else min(rang[i] + 1, n[i - 1] + 1, rang[i - 1] + (a != s)))
        rang = n
    return rang

def _depart(attendus):
    rang = [0]
    for a in attendus: rang.append(rang[-1] + (a != NOMBRE))
    return rang

def fautes(attendus, entendu, sons_de):
    """Le moins de sons ajoutés, perdus ou changés entre ce qu'on attend et ce qui est écrit, lu d'un trait (avec ses liaisons) ou mot à mot,
    chaque mot avec ou sans sa dernière consonne : « l'autre grand oreille », « le saxophon »."""
    depart = mots = _depart(attendus)
    for mot in entendu.split():
        lus = {sons_de(mot)} | ({sons_de(mot + "e")} if re.search(r"[bcdfgklmnprstvxz]$", mot) else set())
        mots = [min(x) for x in zip(*(_avance(mots, attendus, s) for s in lus))]
    return min(mots[-1], _avance(depart, attendus, sons_de(entendu))[-1])


class Oreille:
    def __init__(self, sherpa, modeles, fils, sons_de):
        """sons_de : les sons d'un texte (phonèmes d'eSpeak, simplifiés)."""
        d = os.path.join(modeles, MODELE)
        if not os.path.isdir(d): raise FileNotFoundError(d)
        self.asr = sherpa.OfflineRecognizer.from_omnilingual_asr_ctc(model=f"{d}/model.int8.onnx", tokens=f"{d}/tokens.txt", num_threads=fils)
        self.sons_de, self.debuts = functools.lru_cache(20000)(sons_de), []

    @staticmethod
    def lire(mp3):
        """Le son d'un MP3 (son chemin, ou ses octets), comme l'enfant l'entend."""
        ou = {"input": mp3} if isinstance(mp3, bytes) else {}
        p = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", "-" if ou else mp3, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, **ou)
        return np.frombuffer(p.stdout, dtype=np.float32)

    def ecrire(self, x, debut=None):
        blanc = lambda s: np.zeros(int(16000 * s), np.float32); f = self.asr.create_stream()
        f.accept_waveform(16000, np.concatenate([blanc(0.1), *([debut, blanc(0.2)] if debut is not None else []), x, blanc(0.15)])); self.asr.decode_stream(f)
        return f.result.text.strip()

    def commencer_par(self, x, attendus):
        """Une phrase dite avant chaque clip (la deuxième ne sert qu'aux clips mal entendus après la première). Refusée si elle n'est pas
        entendue sans faute."""
        juste = not fautes(attendus, self.ecrire(x), self.sons_de)
        if juste: self.debuts.append((x, attendus))
        return juste

    def ecouter(self, x, attendus):
        """(nombre de fautes, ce qu'elle a écrit), au mieux"""
        mieux = None
        for debut, sons in self.debuts or [(None, "")]:
            lu = self.ecrire(x, debut); n = fautes(sons + attendus, lu, self.sons_de)
            if mieux is None or n < mieux[0]: mieux = n, lu
            if not n: break
        return mieux
