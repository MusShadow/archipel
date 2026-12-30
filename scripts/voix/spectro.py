#!/usr/bin/env python3
# Voir ce que dit la voix : un spectrogramme par phrase, l'un sous l'autre (livraison 6, lot 4). La reconnaissance vocale devine le
# bon mot même quand il est mal dit (« aiguille » dite comme « béquille ») : on compare le mot et la même chose réécrite.
#   python3 scripts/voix/spectro.py sortie.png "Touche la petite aiguille." "Les coquilles d'œuf."       # des phrases du pack, telles qu'il les dit
#   VOIX_MOTEUR=supertonic python3 scripts/voix/spectro.py sortie.png "Une aiguille." "Une aigu-ille."   # n'importe quel texte, avec la voix d'avant
# Repères : une voyelle, des bandes étagées ; une consonne sonore (v, z), un trait noir en bas ; une sourde (f, s), pas de trait ;
# un [s], du gris jusqu'en haut ; une consonne qui claque (p, t, k), un blanc puis un trait vertical. À gauche, de 1 à 4 kHz.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))

def son(texte, g):
    if g.MOTEUR != "google": x, sr = g.synth(texte); return g.post(x, sr), sr
    # Google ne dit que les phrases de l'appli, et une seule fois : on regarde le clip du pack.
    clip = next((c for c in json.load(open(os.path.join(g.ROOT, "voix/clips.json"), encoding="utf-8")) if c["say"] == texte and g.cached(c, None)), None)
    if not clip: sys.exit(f"« {texte} » n'est pas une phrase du pack, mot pour mot. Pour essayer un autre texte : VOIX_MOTEUR=supertonic.")
    return g.temoins.lire_mp3(f"{g.CACHE}/{g.empreinte_google(clip)}.mp3"), g.SR_OUT

def image(texte, g):
    y, sr = son(texte, g); y = np.append(y[0], y[1:] - 0.95 * y[:-1])
    w, pas, n = int(sr * 0.012), int(sr * 0.002), 2048
    s = np.array([np.abs(np.fft.rfft(y[i:i + w] * np.hanning(w), n)) for i in range(0, len(y) - w, pas)]).T[: int(4500 / (sr / n))]
    d = 20 * np.log10(s + 1e-6); d = np.clip((d - d.max() + 55) / 55, 0, 1)
    im = Image.fromarray((255 - 255 * d[::-1]).astype("uint8")).resize((d.shape[1] * 2, 320))
    c = Image.new("L", (max(im.width, 420), 345), 255); c.paste(im, (0, 25)); t = ImageDraw.Draw(c)
    t.text((4, 4), f"{texte}  ({len(y) / sr * 1000:.0f} ms)", fill=0)
    for f in (1000, 2000, 3000, 4000): t.line([(0, 345 - 320 * f / 4500), (12, 345 - 320 * f / 4500)], fill=0)
    return c

if __name__ == "__main__":
    sortie, textes = sys.argv[1], sys.argv[2:]
    sys.argv = sys.argv[:1]
    import generer as g
    g.graine()
    ims = [image(t, g) for t in textes]
    page = Image.new("L", (max(i.width for i in ims), 350 * len(ims)), 255)
    for k, i in enumerate(ims): page.paste(i, (0, 350 * k))
    page.save(sortie)
