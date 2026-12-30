# Google a-t-il changé sa voix ? Avant de fabriquer un lot, generer.py fait redire des phrases du pack et compare leur timbre à celui des clips
# publiés : le spectre moyen de la voix, sur les mêmes phrases, donc avec les mêmes sons. L'allure et l'intonation, elles, changent à chaque prise.
# Mesuré le 30 décembre 2026 sur des phrases dites deux fois par Sulafat, et sur seize autres voix de Google : avec vingt phrases, la même voix
# s'écarte d'elle-même de 0,4 dB en moyenne, et de 0,8 au pire de 400 tirages ; une autre voix, de 1,2 à 3,6 dB.
import hashlib, subprocess
import numpy as np

COMBIEN, LIMITE = 20, 1.0
SR, FENETRE, PAS, BANDES = 24000, 1024, 240, 32

_mel, _hertz = lambda f: 2595 * np.log10(1 + f / 700), lambda m: 700 * (10 ** (m / 2595) - 1)
_bords, _f = _hertz(np.linspace(_mel(100), _mel(9000), BANDES + 2)), np.fft.rfftfreq(FENETRE, 1 / SR)
FILTRES = np.array([np.clip(np.minimum((_f - a) / (b - a), (c - _f) / (c - b)), 0, None) for a, b, c in zip(_bords, _bords[1:], _bords[2:])])


def lire_mp3(chemin):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", chemin, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


def timbre(x):
    """Le spectre moyen d'un clip là où la voix parle, en décibels par bande, sans son volume."""
    trames = np.lib.stride_tricks.sliding_window_view(np.pad(x, (0, max(0, FENETRE - len(x)))), FENETRE)[::PAS] * np.hanning(FENETRE)
    puissance = np.abs(np.fft.rfft(trames)) ** 2
    force = puissance.sum(1); bandes = 10 * np.log10(puissance[force >= force.max() * 1e-3] @ FILTRES.T + 1e-9).mean(0)
    return bandes - bandes.mean()


def ecart(avant, apres):
    """L'écart de timbre entre deux séries des mêmes phrases, en décibels."""
    return float(np.sqrt(np.mean((np.mean([timbre(x) for x in avant], axis=0) - np.mean([timbre(x) for x in apres], axis=0)) ** 2)))


def choisir(clips):
    """Toujours les mêmes phrases, tant qu'elles sont dans le pack : ni très courtes, ni longues."""
    bonnes = [c for c in clips if c["words"] > 3 and 20 <= len(c["say"]) <= 60]
    return sorted(bonnes, key=lambda c: hashlib.sha1(c["key"].encode()).hexdigest())[:COMBIEN]
