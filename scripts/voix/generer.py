#!/usr/bin/env python3
# Génère le pack de voix naturelle de Plume à partir de voix/clips.json (voir README, « Voix naturelle de Plume »).
#
# Voix : Google Cloud Text-to-Speech, Chirp 3 HD « Sulafat », débit 0,96 (docs/voix-google.md, à lire avant : 0 €, seulement le gratuit du mois).
#   sans option : essai à blanc (caractères à dépenser, ce qui reste ce mois-ci) ; rien n'est envoyé
#   --envoyer   : fabrique, par séries de VOIX_MINUTES (9) minutes ; relancer jusqu'à « Pack de Google terminé »
#   --ecoute    : fait écouter les clips faits, pas encore publiés, à une deuxième oreille qui ne devine pas les mots (oreille.py) ; rien n'est envoyé
#   --reprise   : seconde chance pour ceux qui sont mal entendus, mal écrits par la deuxième oreille, ou dits à une drôle d'allure (seule : essai à blanc)
#   --refaire=… : d'autres prises pour les phrases d'une liste, refusées par le propriétaire (seule : essai à blanc)
#   --abri      : envoie sur GitHub les clips faits et pas encore publiés (sauvegarde.py)
# Chaque clip est contrôlé par une reconnaissance vocale (Parakeet TDT 0.6B v3) : on compare les sons attendus et
# entendus (phonèmes eSpeak) ; un clip raté est refait (trois essais au plus, on garde le meilleur).
# Les syllabes et morceaux de mots isolés sont dits dans une phrase porteuse (« Je dis … ») pour ce contrôle, et
# plusieurs écritures sont essayées quand la voix hésite (« pu », « pue », « pus » : on garde celle qui sonne juste).
#
# Sortie : public/voix/index-<empreinte>.json et un paquet audio par île (MP3 mono 24 kHz, 32 kb/s, clips bout à bout).
# Les clips déjà faits sont gardés dans un cache (VOIX_CACHE) : relancer ne refait que les nouveaux.
#
# Les sons isolés des lettres (« ⟨m⟩ », livraison 6, lot 2) ne passent pas par la synthèse, qui ne sait pas tenir un « m »
# seul : ce sont de vrais enregistrements (voix/sons/, corpus SIWIS, licence CC BY 4.0), encodés comme les autres clips.
#
# Autre moteur : VOIX_MOTEUR=supertonic, la voix d'avant (Supertonic 3, Supertone, modèle OpenRAIL-M, style F1, vitesse 0,9, via sherpa-onnx
# 1.13.x), sans Internet et sans limite. Elle a ses mots mal dits à elle, et les écritures qui les corrigent (voix/prononciation.json).
# Une autre voix de Google : VOIX_GOOGLE=fr-FR-… et VOIX_DEBIT=…, les mêmes à chaque commande (elles font partie de l'empreinte des clips).
#
# Prérequis : bash scripts/voix/installer.sh, c'est-à-dire "sherpa-onnx==1.13.8" numpy soundfile espeakng-loader phonemizer-fork ; ffmpeg ;
# modèles (VOIX_MODELES) depuis https://github.com/k2-fsa/sherpa-onnx/releases :
#   tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
#   asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2   (contrôle, facultatif : VOIX_CONTROLE=0)
import collections, hashlib, json, os, re, subprocess, sys, time, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
MODELS = os.environ.get("VOIX_MODELES", "/home/claude/voix/models")
CACHE = os.environ.get("VOIX_CACHE", "/home/claude/voix/cache")
CONTROLE = os.environ.get("VOIX_CONTROLE", "1") != "0"
# Plusieurs générateurs en parallèle : VOIX_PART=0/2 et VOIX_PART=1/2 (un fil chacun), puis une passe finale qui assemble.
PART = os.environ.get("VOIX_PART")
THREADS = int(os.environ.get("VOIX_FILS", "1" if PART else "2"))
VOICE = {"engine": "supertonic-3-int8", "sid": 0, "speed": 0.9, "steps": 8, "lang": "fr", "post": 2}
NOM_VOIX = "Supertonic 3 · F1"
# La voix de Plume (décision D42) et son débit, puis son allure : la durée habituelle d'un clip, en millisecondes, mesurée sur le pack. Un départ,
# tant par son, tant par virgule (celle de « Ça, c'est… » s'entend à peine), tant par autre pause. Les trois se changent ensemble.
CHOISIE, DEBIT, ALLURE = "fr-FR-Chirp3-HD-Sulafat", 0.96, {"depart": 232, "son": 71.3, "Ça,": 182, ",": 368, "pause": 493}
MOTEUR = os.environ.get("VOIX_MOTEUR", "google")
if MOTEUR == "google":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import compteur, oreille, sauvegarde, temoins, voix_google
    if bool(os.environ.get("VOIX_GOOGLE")) != bool(os.environ.get("VOIX_DEBIT")):
        sys.exit("Arrêt. VOIX_GOOGLE et VOIX_DEBIT vont ensemble, les mêmes à chaque commande (sinon tout serait redemandé). Sans eux : la voix de Plume.")
    VOICE = {"engine": "google", "voix": os.environ.get("VOIX_GOOGLE") or CHOISIE, "debit": float(os.environ.get("VOIX_DEBIT") or DEBIT), "post": 4}
    try: compteur.famille(VOICE["voix"])  # une voix sans gratuit est refusée tout de suite
    except compteur.Refus as e: sys.exit(f"Arrêt. {e}")
    NOM_VOIX = "Google Cloud · " + VOICE["voix"].removeprefix("fr-FR-")
    TRAVAIL, OPTIONS = "pack", [set(), {"--envoyer"}, {"--ecoute"}, {"--reprise"}, {"--reprise", "--envoyer"}, {"--refaire"}, {"--refaire", "--envoyer"}, {"--abri"}]
    if voix_google.REPETITION:  # les sons d'une répétition ne se mélangent jamais aux vrais
        VOICE["repetition"] = True; NOM_VOIX = "RÉPÉTITION · " + NOM_VOIX
elif MOTEUR != "supertonic": sys.exit(f"Moteur inconnu : {MOTEUR}")
SR_OUT, BITRATE = 24000, "32k"
os.makedirs(CACHE, exist_ok=True)

# Chargé au premier besoin : l'essai à blanc et les tests s'en passent.
_so = None
def sherpa():
    global _so
    if _so is None:
        import sherpa_onnx
        _so = sherpa_onnx
    return _so

# ---------- Synthèse ----------
_tts = None
def tts():
    global _tts
    if _tts is None:
        so = sherpa()
        d = f"{MODELS}/sherpa-onnx-supertonic-3-tts-int8-2026-05-11"
        st = so.OfflineTtsSupertonicModelConfig()
        st.duration_predictor = f"{d}/duration_predictor.int8.onnx"; st.text_encoder = f"{d}/text_encoder.int8.onnx"
        st.vector_estimator = f"{d}/vector_estimator.int8.onnx"; st.vocoder = f"{d}/vocoder.int8.onnx"
        st.tts_json = f"{d}/tts.json"; st.unicode_indexer = f"{d}/unicode_indexer.bin"; st.voice_style = f"{d}/voice.bin"
        mc = so.OfflineTtsModelConfig(); mc.supertonic = st; mc.num_threads = THREADS; mc.provider = "cpu"
        cfg = so.OfflineTtsConfig(); cfg.model = mc
        _tts = so.OfflineTts(cfg)
    return _tts

_google = None
def google():
    """La voix de Google (ou sa répétition), ouverte une fois. Rien ne part sans --envoyer."""
    global _google
    if _google is None:
        _google = voix_google.ouvrir(VOICE["voix"], TRAVAIL, VOICE["debit"], envoyer="--envoyer" in sys.argv[1:],
                                      fin=time.monotonic() + 60 * float(os.environ.get("VOIX_MINUTES", "9")))
    return _google

def synth(text, origine=None, prise=0):
    if MOTEUR == "google":
        pcm, sr = google().dire(text, origine, prise)
        return np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768, sr
    so = sherpa()
    gc = so.GenerationConfig(); gc.sid = VOICE["sid"]; gc.speed = VOICE["speed"]; gc.num_steps = VOICE["steps"]; gc.extra = {"lang": VOICE["lang"]}
    a = tts().generate(text, gc)
    return np.array(a.samples, dtype=np.float32), a.sample_rate

def sans_grondement(x, sr):
    """Chirp 3 HD met sous tous ses sons un ronflement à 18 Hz. Personne ne l'entend, mais il cache où la phrase commence et où elle finit : Plume
    répondrait un tiers de seconde trop tard. Tout ce qui est plus grave que la voix s'en va."""
    hz = np.fft.rfftfreq(len(x), 1 / sr)
    return np.fft.irfft(np.fft.rfft(x) * np.clip((hz - 70) / 40, 0, 1), len(x)).astype(np.float32)

def bords(db, th):
    """La première et la dernière trame de voix (trames de 10 ms). Avant une question, Chirp 3 HD inspire parfois : un souffle très faible, puis un
    blanc. Il s'en va aussi."""
    on = np.where(db > th)[0]
    if MOTEUR == "google" and len(on):
        bouts = np.split(on, np.where(np.diff(on) > 8)[0] + 1)
        while len(bouts) > 1 and db[bouts[0]].max() < db.max() - 25: del bouts[0]
        on = np.concatenate(bouts)
    return on[[0, -1]] if len(on) else None

def post(x, sr):
    # Silences coupés au début et à la fin, niveau sonore égal d'un clip à l'autre.
    if not len(x): return x
    if MOTEUR == "google": x = sans_grondement(x, sr)
    f = int(sr * 0.01)
    n = max(1, len(x) // f)
    rms = np.sqrt(np.mean(x[: n * f].reshape(n, f) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    th = max(-48.0, db.max() - 38.0)
    limites = bords(db, th)
    if limites is None: return x
    debut, fin = limites
    a, b = max(0, debut * f - int(sr * 0.015)), min(len(x), (fin + 1) * f + int(sr * 0.04))
    y = x[a:b].copy()
    active = rms[debut: fin + 1]
    level = 20 * np.log10(np.sqrt(np.mean(active[active > 10 ** (th / 20)] ** 2)) + 1e-12)
    y *= 10 ** ((-19.0 - level) / 20)
    peak = np.max(np.abs(y))
    if peak > 0.89: y *= 0.89 / peak
    fade = min(len(y) // 4, int(sr * 0.008))
    if fade > 1:
        y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
    return y

def muet(x):
    """Chirp 3 HD rend souvent un souffle au lieu d'une syllabe seule (docs/voix-google.md), jamais au lieu d'une phrase au banc du 30 décembre 2026.
    Un souffle n'y dépassait pas 0,03 ; une voix, jamais moins de 0,24. À mesurer sur le son brut : post() monterait le souffle au niveau d'une voix."""
    return not len(x) or float(np.max(np.abs(x))) < 0.1

def encode(x, sr, path=None):
    """Écrit le MP3, ou en rend les octets quand il n'y a pas de chemin."""
    p = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                        "-af", f"aresample={SR_OUT}", "-ac", "1", "-c:a", "libmp3lame", "-b:a", BITRATE, *([path] if path else ["-f", "mp3", "-"])],
                       input=x.astype(np.float32).tobytes(), stdout=None if path else subprocess.PIPE)
    if p.returncode: raise RuntimeError(f"ffmpeg {path}")
    return p.stdout

# ---------- Contrôle ----------
_asr = None
def asr():
    global _asr
    if _asr is None:
        d = f"{MODELS}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"
        _asr = sherpa().OfflineRecognizer.from_transducer(encoder=f"{d}/encoder.int8.onnx", decoder=f"{d}/decoder.int8.onnx", joiner=f"{d}/joiner.int8.onnx",
                                                    tokens=f"{d}/tokens.txt", model_type="nemo_transducer", num_threads=THREADS)
    return _asr

def transcribe(x, sr):
    n = int(len(x) * 16000 / sr)
    y = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    s = asr().create_stream(); s.accept_waveform(16000, y); asr().decode_stream(s)
    return s.result.text.strip()

_be = None
def phon(text):
    global _be
    if _be is None:
        import espeakng_loader
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        from phonemizer.backend import EspeakBackend
        _be = EspeakBackend("fr-fr", preserve_punctuation=False, with_stress=False, language_switch="remove-flags")
    return _be.phonemize([text], strip=True)[0]

# Sons proches confondus (é/è, o ouvert/fermé, e muet…), longueur et espaces ignorés.
MERGE = [("ɛ̃", "Ẽ"), ("œ̃", "Ẽ"), ("ɑ̃", "Ã"), ("ɔ̃", "Õ"), ("ɛ", "e"), ("ɔ", "o"), ("œ", "ø"), ("ə", "ø"), ("ɑ", "a"), ("ː", ""), ("ˈ", ""), ("ˌ", ""), ("ɡ", "g")]
def canon(p):
    for a, b in MERGE: p = p.replace(a, b)
    return re.sub(r"[\s\-,.!?;:'’()«»]", "", p)

def dist(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, cb in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))
        prev = cur
    return prev[-1]

# La reconnaissance écrit les heures en chiffres (« Il est 8h30. », « 9 heures ») : on les remet en mots, de toutes les façons de les
# dire (« huit heures trente », « huit heures et demie »), et la plus proche compte.
_UN = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf".split()
def _mots(n, feminin=False):
    un = "une" if feminin else "un"
    if n < 20: return un if n == 1 else _UN[n]
    if n > 99: return str(n)
    d, u = (["vingt", "trente", "quarante", "cinquante", "soixante"][n // 10 - 2], n % 10) if n < 70 else ("soixante", n - 60) if n < 80 else ("quatre-vingt", n - 80)
    if not u: return d + "s" * (n == 80)
    return d + (" et " if u in (1, 11) and n < 80 else "-") + (un if u == 1 else _UN[u])
HEURE = re.compile(r"\b(\d{1,2}) ?(?:heures?|h)(?: ?(\d{1,2}))?\b")
def lectures(t):
    m = HEURE.search(t)
    if not m: return [t]
    dit = lambda h: "une heure" if h == 1 else f"{_mots(h, True)} heures"
    h, mn = int(m.group(1)), int(m.group(2) or 0)
    lues = [dit(h) if not mn else f"{dit(h)} {_mots(mn)}"] + ([f"{dit(h)} et quart"] if mn == 15 else [f"{dit(h)} et demie"] if mn == 30 else [f"{dit(h % 24 + 1)} moins le quart"] if mn == 45 else [])
    return [t[: m.start()] + x + y for x in lues for y in lectures(t[m.end():])]

def relue(t):
    """Ce que la reconnaissance a entendu, écrit comme le texte de l'appli : « le 11 » → « le onze », « Aout » → « Août »."""
    t = re.sub(r"\b\d{1,2}\b", lambda m: _mots(int(m[0])), t)
    return fix_text(re.sub(r"\bt-shirt", "tee-shirt", re.sub(r"\b([Aa])out\b", r"\1oût", t)))

def per(expected_ph, heard_text):
    r = canon(expected_ph)
    return min(dist(r, canon(phon(y)) if y else "") for x in lectures(heard_text) for y in {x, relue(x)}) / max(1, len(r))

_carrier = None
def carrier():
    global _carrier
    if _carrier is None:
        x, sr = synth("Je dis")
        _carrier = (post(x, sr), sr)
    return _carrier

# Écritures à essayer et sons attendus pour les syllabes et morceaux de mots.
PRON = json.load(open(os.path.join(ROOT, "voix/prononciation.json"), encoding="utf-8"))
ALT, IPA = PRON["essais"], PRON["sons"]

def check(y, sr, say, short, expected_ph):
    if not CONTROLE: return 0.0, ""
    if short:
        c, csr = carrier()
        y2 = np.concatenate([c, np.zeros(int(sr * 0.12), np.float32), y])
        heard = transcribe(y2, sr)
        return per("ʒədi" + expected_ph, heard), heard
    heard = transcribe(y, sr)
    return per(expected_ph, heard), heard

def rien_entendu(heard, short):
    """Rien après « Je dis ». Pour « an », l'erreur ne serait que d'un son sur cinq, et le clip passerait pour bon."""
    return bool(short and heard) and per("ʒədi", heard) == 0

def expected_of(say):
    # Les sons attendus : ceux du texte corrigé (eSpeak avale aussi les consonnes finales que les corrections rétablissent,
    # « nounours » → « nounourse ») ; sinon le contrôle trouverait juste ce qui ne l'est pas.
    w = say.strip(" .,!?…").lower()
    return IPA.get(w) or phon(fix_text(say))

# Corrections de prononciation appliquées à tous les textes envoyés à la voix (voir voix/prononciation.json,
# « corrections » : expression régulière → remplacement ; une majuscule de départ est gardée).
def _keep_case(rep):
    def f(m):
        out = m.expand(rep)
        return out[:1].upper() + out[1:] if m.group(0)[:1].isupper() else out
    return f
FIXES = [(re.compile(p, re.I), _keep_case(r)) for p, r in PRON.get("corrections", [])]
# Syllabes ou petits mots en liste (« mot, tôt : moto ! », « Écoute : la, ma. ») : une vraie pause entre chacun,
# sinon la voix les enchaîne trop vite pour qu'on entende les morceaux.
SYL_LIST = re.compile(r"(^|: )((?:[\w'’]{1,6}, )+[\w'’]{1,6})(?=\s*[:.!?]|$)")
NOT_SYL = {"ça", "c'est", "oui", "non", "et", "ou", "bien", "bravo", "super"}
def _slow(m):
    if any(w.lower() in NOT_SYL for w in m.group(2).split(", ")): return m.group(0)
    return m.group(1) + m.group(2).replace(", ", "… ")
# Devant deux-points, la voix prononce une consonne finale muette (« qui choisis : » devenait « choisisses ») :
# ces deux-points deviennent une virgule. Sauf « c'est : é » (pause voulue avant une voyelle seule) et les syllabes
# recollées (« mot… tôt : moto ! »), qui ont besoin de leurs deux-points.
COLON = re.compile(r"([\w'’]+)\s*:(?=\s)")
def _colon(s):
    def rep(m):
        w = m.group(1).lower()
        if w in ("c'est", "c’est") or "…" in s[:m.start()] or len(w) < 3 or not re.search(r"([stdxz]|er)$", w): return m.group(0)
        return m.group(1) + ","
    return COLON.sub(rep, s)

def fix_text(s):
    for rx, rep in FIXES: s = rx.sub(rep, s)
    return _colon(SYL_LIST.sub(_slow, s))

# ---------- Sons isolés des lettres ----------
SONS = json.load(open(os.path.join(ROOT, "voix/sons/SOURCES.json"), encoding="utf-8"))["sons"]
def son_de(clip):
    """Le son d'un clip « ⟨m⟩ » (sinon None)."""
    m = re.fullmatch(r"⟨(.+)⟩", clip["say"])
    return m.group(1) if m else None

def empreinte_son(g):
    s = SONS[g]
    return hashlib.sha1(b"son" + str(s.get("gain_db", 0)).encode() + open(os.path.join(ROOT, "voix/sons", s["fichier"]), "rb").read()).hexdigest()[:16]

def make_son(g):
    """Encode le son enregistré, au volume réglé pour la voix (gain_db), sans le recouper."""
    h = empreinte_son(g)
    meta_path, mp3 = f"{CACHE}/{h}.json", f"{CACHE}/{h}.mp3"
    if os.path.exists(meta_path) and os.path.exists(mp3): return json.load(open(meta_path, encoding="utf-8"))
    w = wave.open(os.path.join(ROOT, "voix/sons", SONS[g]["fichier"]))
    assert w.getnchannels() == 1 and w.getsampwidth() == 2, g
    sr = w.getframerate()
    y = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768 * 10 ** (SONS[g].get("gain_db", 0) / 20)
    assert np.max(np.abs(y)) < 0.95, f"{g} : trop fort"
    encode(y, sr, mp3)
    meta = {"h": h, "say": f"⟨{g}⟩", "per": 0.0, "heard": "", "ms": int(round(len(y) / sr * 1000)), "spelling": None}
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False)
    return meta

def prepare(clip, chosen):
    """Texte dit par la voix, écritures à essayer et empreinte du clip dans le cache."""
    if son_de(clip): return clip["say"], clip["say"], [], empreinte_son(son_de(clip))
    if MOTEUR == "google": return texte_google(clip), clip["say"].strip(" .,!?…:;"), [], empreinte_google(clip)
    say = fix_text(clip["say"])
    tok = say.strip(" .,!?…:;")
    tries = ALT.get(tok.lower(), [tok]) if clip["words"] == 1 else []
    if clip["words"] > 1 and chosen:
        # Pseudo-mots réécrits dans les phrases avec l'écriture retenue (« Touche pu. » → « Touche pue. »).
        say = re.sub(r"(?<![\w'’-])(" + "|".join(map(re.escape, sorted(chosen, key=len, reverse=True))) + r")(?![\w'’-])",
                     lambda m: chosen.get(m.group(1).lower(), m.group(1)), say)
    h = hashlib.sha1(json.dumps([VOICE, say, tries], ensure_ascii=False).encode()).hexdigest()[:16]
    return say, tok, tries, h

# ---------- Voix de Google ----------
# Ses corrections à elle : des mots dont on dicte la prononciation (alphabet phonétique). Celles de prononciation.json réparent les
# défauts de Supertonic ; ici elles ne servent qu'à savoir quels sons attendre au contrôle (expected_of).
DICTEES = json.load(open(os.path.join(ROOT, "voix/prononciation-google.json"), encoding="utf-8"))["dictees"] if MOTEUR == "google" else {}

def est_syllabe(clip): return clip["words"] == 1 and clip["say"].strip(" .,!?…:;").lower() in ALT

def se_dicte(clip):
    """Une syllabe, ou un mot aussi court (« an », « os ») : Google peut les lire comme des lettres, ou ne rien dire."""
    return est_syllabe(clip) or clip["words"] == 1 and len(canon(expected_of(clip["say"]))) <= 2

def texte_google(clip):
    """Ce qu'on demande d'abord à Google : la phrase, avec ses mots dictés s'il y en a."""
    return voix_google.dicter(clip["say"], voix_google.mots_dictes(clip["say"], DICTEES))

def ecritures_google(clip):
    """Les écritures à essayer, dans l'ordre. Pour une syllabe ou un mot aussi court, en second : la prononciation dictée.
    Si Google refuse une balise, il reste le texte normal, toujours là en dernier (refusé, lui, il arrête tout)."""
    out, tok = [texte_google(clip)], clip["say"].strip(" .,!?…:;")
    if se_dicte(clip): out.append(voix_google.dicter(clip["say"], {tok: IPA.get(tok.lower()) or phon(tok).replace(" ", "")}))
    return list(dict.fromkeys(out + [clip["say"]]))

def empreinte_google(clip):
    return hashlib.sha1(json.dumps([VOICE, texte_google(clip), se_dicte(clip)], ensure_ascii=False).encode()).hexdigest()[:16]

# Chirp 3 HD ne dit pas toutes ses phrases à la même allure : « Ça, c'est la guitare électrique. » en 1,2 seconde, puis « Voici la trompette. »
# en 2,2. Hors de ces bornes (1 : l'allure habituelle de la voix choisie), la prise est redemandée comme si elle était mal dite. Un blanc trop long
# (en millisecondes) au milieu d'une phrase sans ponctuation aussi : « C'est l'après… midi. »
VITE, LENT, BLANC = 0.75, 1.3, 350
def corps(clip):
    """Le texte d'un clip, sans la ponctuation de la fin : le silence qui la suit est coupé, « L'orange : » n'a pas de pause."""
    return clip["say"].rstrip(" .,:;!?…")

def allure(clip, ms, attendus=None):
    """Durée d'un clip, comparée à l'habitude de la voix choisie : 0,5 pour deux fois trop vite. 1 quand cela n'a pas de sens (syllabe, autre voix)."""
    if MOTEUR != "google" or (VOICE["voix"], VOICE["debit"]) != (CHOISIE, DEBIT) or son_de(clip) or se_dicte(clip): return 1.0
    dit = corps(clip); ca, virgules, pauses = dit.startswith(("Ça,", "Là,")), dit.count(","), len(re.findall(r"[:;.!?…]", dit))
    return ms / (ALLURE["depart"] + ALLURE["son"] * len(canon(attendus or expected_of(clip["say"]))) + ALLURE["Ça,"] * ca + ALLURE[","] * (virgules - ca) + ALLURE["pause"] * pauses)

def blanc(clip, x, sr):
    """Le plus long blanc d'une phrase dite d'un trait, en millisecondes. 0 quand elle a une virgule ou une autre pause : il est normal."""
    if MOTEUR != "google" or re.search(r"[,:;.!?…–—]", corps(clip)): return 0
    f = int(sr * 0.01); n = len(x) // f
    db = 20 * np.log10(np.sqrt(np.mean(x[: n * f].reshape(n, f) ** 2, axis=1)) + 1e-9)
    return 10 * int(np.diff(np.where(db > db.max() - 30)[0]).max(initial=1) - 1)

def ecart_d_allure(clip, ms, trou, attendus=None):
    a = allure(clip, ms, attendus)
    return max(0.0, VITE - a, a - LENT, (trou - BLANC) / 1000)

def mal_entendu(clip, per): return per > (0.2 if clip["words"] <= 2 else 0.15)

_oreille2 = None
def deuxieme_ecoute(clip, mp3):
    """(nombre de fautes, ce que la deuxième oreille a écrit). Elle écoute chaque clip après une phrase du pack bien dite, et, s'il y a des fautes, après
    « Ça commence par : » : une syllabe toute seule ne lui dirait rien."""
    global _oreille2
    if _oreille2 is None:
        try: _oreille2 = oreille.Oreille(sherpa(), MODELS, THREADS, sons_ecrits)
        except FileNotFoundError: raise compteur.Refus("Il manque la deuxième oreille : bash scripts/voix/installer.sh, puis relancer la même commande.") from None
        clips = [c for c in json.load(open(os.path.join(ROOT, "voix/clips.json"), encoding="utf-8")) if not son_de(c)]
        for debuts in ([c for c in clips if 4 <= c["words"] <= 7], [c for c in clips if c["say"] == "Ça commence par :"]):
            for c in debuts:
                m = cached(c, None)
                if m and not m["per"] and 700 < m["ms"] < 1800 and _oreille2.commencer_par(_oreille2.lire(f"{CACHE}/{m['h']}.mp3"), attendus_ecrits(c)): break
    return _oreille2.ecouter(_oreille2.lire(mp3), attendus_ecrits(clip))

def sons_ecrits(t): return canon(IPA.get(t) or phon(relue(t)))
def attendus_ecrits(clip):
    seul = IPA.get(clip["say"].strip(" .,!?…").lower())
    return canon(seul) if seul else oreille.attendus(clip["say"], lambda t: canon(phon(fix_text(t))))

def permises(clip):
    """Les fautes que la deuxième oreille fait toute seule : une dans une phrase, aucune dans un petit clip ni là où l'enfant fabrique des syllabes
    (« Fabrique mu avec deux lettres. »)."""
    return int(len(canon(expected_of(clip["say"]))) > 8 and not any(f.startswith("syllabes") for f in clip["fams"]))

def make_google(clip, prises=3, refaire=False, refuse=None):
    """Comme make(), pour la voix de Google : on garde la meilleure prise, et on ne refait que ce que le contrôle entend mal ou trouve trop rapide
    ou trop lent. Bien dite d'abord, à la bonne allure ensuite. « refaire » : repartir d'un clip déjà fait, avec plus de prises, jugées aussi par la
    deuxième oreille (--reprise). « refuse » : la prise d'avant ne plaît pas, seules les nouvelles comptent (--refaire), et jamais une prise déjà
    refusée : une fois sur quatre, Google redonne exactement le même son. On la reconnaît à sa durée."""
    h = empreinte_google(clip)
    meta_path, mp3 = f"{CACHE}/{h}.json", f"{CACHE}/{h}.mp3"
    ancien = json.load(open(meta_path, encoding="utf-8")) if os.path.exists(meta_path) and os.path.exists(mp3) else None
    if ancien and not refaire: return ancien
    expected, short = expected_of(clip["say"]), clip["words"] <= 2
    assez, best = 0.3 if est_syllabe(clip) else 0.15 if short else 0.08, None
    sons, tolere = max(1, len(canon(expected))), permises(clip)
    refusees = {*ancien.get("refusees", []), ancien["ms"]} if refuse and ancien else set()
    note = lambda score, rang, ms, trou, fautes: (max(score + 0.1 * rang, assez) + max(0, fautes - tolere) / sons, ecart_d_allure(clip, ms, trou, expected), score + fautes / sons)
    for rang, texte in enumerate(ecritures_google(clip)):
        premiere = next(p for p in range(100) if not google().deja_fait(texte, p)) if refuse else 0
        for prise in range(premiere, premiere + prises):
            if prise and google().toujours_pareil(): break
            try: x, sr = synth(texte, clip["say"], prise)
            except voix_google.TexteRefuse as e: print(f"refusé par Google : {e}", flush=True); break
            y = post(x, sr)
            if int(round(len(y) / sr * 1000)) in refusees: continue
            score, heard = (1.0, "(silence)") if muet(x) else check(y, sr, clip["say"], short, expected)
            if rien_entendu(heard, short): score = 1.0
            fautes, lu = deuxieme_ecoute(clip, encode(y, sr)) if refaire else (0, None)
            trou = blanc(clip, y, sr); sa_note = note(score, rang, 1000 * len(y) / sr, trou, fautes)
            if best is None or sa_note < best[0]: best = (sa_note, score, heard, y, sr, texte, trou, fautes, lu)
            if score <= assez and not sa_note[1] and fautes <= tolere: break
        # Une phrase dictée ne revient au texte normal que si Google refuse la balise, jamais parce que le contrôle l'entend mieux : il devine.
        if best and (best[1] <= assez and best[7] <= tolere or not se_dicte(clip)): break
    if not best and refusees:
        print(f"« {clip['say']} » : Google redonne les prises refusées. Relancer la même commande pour en demander d'autres.", flush=True)
        return ancien
    sa_note, score, heard, y, sr, texte, trou, fautes, lu = best
    if ancien and not refuse and note(ancien["per"], int(se_dicte(clip) and bool(ancien["spelling"])), ancien["ms"], ancien.get("blanc", 0), ancien.get("fautes", 0)) <= sa_note:
        json.dump({**ancien, "prises": prises}, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False)
        return ancien
    encode(y, sr, mp3)
    meta = {"h": h, "say": texte, "per": round(score, 3), "heard": heard, "ms": int(round(len(y) / sr * 1000)), "spelling": "dictée" if texte.startswith("<speak>") else None, "prises": prises, "blanc": trou,
            **({"fautes": fautes, "lu": lu} if refaire else {}), **({"refus": refuse, "refusees": sorted(refusees)} if refuse else {})}
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False)
    return meta

BALISE = len('<speak><phoneme alphabet="ipa" ph=""></phoneme></speak>') + 8  # un mot dicté : ses balises, et environ 8 signes phonétiques
MARGE = 2000  # la phrase porteuse, et de quoi refaire plusieurs fois les clips les plus longs d'un petit lot
def plan_google(clips):
    """Ce qu'il reste à demander à Google. Probable : 10 % de reprises, un mot dicté dans un clip délicat sur quatre. Pire : 30 %, et dans tous."""
    a_faire = [c for c in clips if not son_de(c) and not cached(c, None)]
    a_faire.sort(key=lambda c: google().deja_fait(texte_google(c)))  # d'abord ce que Google n'a jamais dit : une série est courte, et le reste ne l'attend pas
    base = sum(len(texte_google(c)) for c in a_faire if not google().deja_fait(texte_google(c)))
    delicats = sum(len(c["say"]) <= 4 or any(rx.search(c["say"]) for rx, _ in FIXES) for c in a_faire)
    return a_faire, base, int((base + delicats / 4 * BALISE) * 1.1), int((base + delicats * BALISE) * 1.3) + MARGE if a_faire else 0

REPRISES = 6  # prises en tout d'un clip repris, les trois premières comprises ; elles sont dans le cache si la machine n'a pas changé
def publies():
    """Empreintes des clips du dernier pack committé. Un pack assemblé ici, mais pas encore committé, n'est à l'abri nulle part."""
    r = subprocess.run(["git", "-C", ROOT, "show", "HEAD:voix/pack.json"], capture_output=True)
    return {m["h"] for m in json.loads(r.stdout).values()} if not r.returncode else set()

def plan_reprise(clips):
    """Les clips à reprendre, et ce que cela coûte : une prise de plus chacun, deux probables, toutes au pire."""
    deja, a_faire, base, pire = publies(), [], 0, 0
    for c in clips:
        m = None if son_de(c) else cached(c, None)
        if not m or m["h"] in deja or m.get("refus") or m.get("prises", 0) >= REPRISES or not (mal_entendu(c, m["per"]) or ecart_d_allure(c, m["ms"], m.get("blanc", 0)) or m.get("fautes", 0) > permises(c)): continue
        a_faire.append(c); base += len(texte_google(c))
        pire += sum(len(t) for t in ecritures_google(c)[:2 if se_dicte(c) else 1] for p in range(REPRISES) if not google().deja_fait(t, p))
    return a_faire, base, min(2 * base, pire), pire + MARGE if a_faire else 0

def plan_refaire(clips, fichier):
    """Les clips d'une liste refusée par le propriétaire (« - Le texte  [sa clé] », comme la page d'écoute la donne ; ou le texte, ou la clé), et ce
    que coûtent trois prises de plus. La même liste, relancée, ne reprend que ce qui n'a pas encore été refait."""
    lignes = [l.strip(" -\t\r\n") for l in open(fichier, encoding="utf-8")]; lignes = [l for l in lignes if l]
    signe = hashlib.sha1("\n".join(lignes).encode()).hexdigest()[:8]; voulus, inconnues = {}, []
    for l in lignes:
        cle = re.search(r"\[(.+)\]$", l); trouves = [c for c in clips if not son_de(c) and (c["key"] == cle[1] if cle else l in (c["key"], c["say"], c["text"]))]
        voulus.update({c["key"]: c for c in trouves}); inconnues += [] if trouves else [l]
    if inconnues: raise compteur.Refus(f"{len(inconnues)} lignes ne sont pas des phrases du pack : {' ; '.join(inconnues[:5])}")
    a_faire = [c for c in voulus.values() if (cached(c, None) or {}).get("refus") != signe]; base = sum(len(texte_google(c)) for c in a_faire)
    pire = sum(3 * len(t) for c in a_faire for t in ecritures_google(c)[:2 if se_dicte(c) else 1])
    return a_faire, base, min(3 * base, pire), pire + MARGE if a_faire else 0, signe

def ecouter(clips):
    """La deuxième oreille écoute les clips faits, pas encore publiés, une fois chacun : deux heures pour tout un pack (VOIX_PART=0/2 et 1/2 : une).
    Elle dit ensuite quels mots elle n'entend jamais comme il faut : à faire écouter au propriétaire avant de dicter leur prononciation."""
    deja, faits, t0 = publies(), [], time.time(); i, n = map(int, (PART or "0/1").split("/"))
    for k, c in enumerate(clips):
        m = None if son_de(c) or k % n != i else cached(c, None)
        if not m or m["h"] in deja: continue
        if "fautes" not in m:
            m["fautes"], m["lu"] = deuxieme_ecoute(c, f"{CACHE}/{m['h']}.mp3")
            json.dump(m, open(f"{CACHE}/{m['h']}.json", "w", encoding="utf-8"), ensure_ascii=False)
        faits.append((c, m))
        if len(faits) % 200 == 0: print(f"{len(faits)} clips écoutés ({(time.time() - t0) / 60:.1f} min)", flush=True)
    mots = collections.defaultdict(list)
    for c, m in faits:
        for mot in set(re.findall(r"[\w-]{3,}", c["say"].lower())): mots[mot].append(m["fautes"] > 0)
    toujours = sorted((m for m, l in mots.items() if len(l) > 2 and sum(l) >= 0.8 * len(l)), key=lambda m: -len(mots[m]))
    print(f"{len(faits)} clips écoutés, {sum(m['fautes'] > permises(c) for c, m in faits)} à reprendre (--reprise)."
          + (f"\nMots à faire écouter, entendus de travers presque à chaque fois : {', '.join(f'{m} ({sum(mots[m])} sur {len(mots[m])})' for m in toujours)}" if toujours else ""))

def abri_google():
    """La sauvegarde des clips sur GitHub (aucune en répétition)."""
    return None if voix_google.REPETITION else sauvegarde.Sauvegarde(CACHE)

def verifier_la_voix(clips, deja):
    """Des phrases du pack publié, redites une fois par mois : si leur timbre n'est plus le même, Google a changé sa voix, et rien d'autre ne part."""
    phrases = temoins.choisir([c for c in clips if not son_de(c) and empreinte_google(c) in deja])
    if len(phrases) < temoins.COMBIEN: return
    mois, essai = int(f"{google().compteur.maintenant():%Y%m}"), f"{CACHE}/temoin.mp3"
    google().precharger([(texte_google(c), c["say"], mois) for c in phrases])
    avant, apres = [], []
    for c in phrases:
        encode(post(*synth(texte_google(c), c["say"], mois)), voix_google.SR, essai)
        avant.append(temoins.lire_mp3(f"{CACHE}/{empreinte_google(c)}.mp3")); apres.append(temoins.lire_mp3(essai))
    e = temoins.ecart(avant, apres); lu = f"{e:.1f} dB d'écart, {temoins.LIMITE:.0f} au plus".replace(".", ",")
    if e > temoins.LIMITE: raise compteur.Refus(f"La voix de Google a changé : {len(phrases)} phrases du pack, redites, n'ont plus le même timbre ({lu}). Ne rien fabriquer, et le dire au propriétaire.")
    print(f"Même voix que le pack : {len(phrases)} phrases redites ({lu}).", flush=True)

def main_google(clips):
    liste = next((o.partition("=")[2] for o in sys.argv[1:] if o.startswith("--refaire=")), None)
    demandees = {o.partition("=")[0] for o in sys.argv[1:]}
    if demandees not in OPTIONS or ("--refaire" in demandees) != bool(liste): sys.exit("Arrêt. Options : --envoyer, --ecoute, --reprise, --refaire=liste.txt (ces deux-là seules, ou avec --envoyer) ou --abri.")
    n, g, abri, reprise = compteur.nombre, google(), abri_google(), "--reprise" in demandees
    if PART and "--ecoute" not in demandees: sys.exit("VOIX_PART ne va pas avec la voix de Google : le débit est limité pour tout le monde, un seul programme suffit.")
    # Les clips du pack publié, puis ceux d'une génération interrompue : rien de tout cela n'est redemandé.
    graine()
    repris = abri.reprendre() if abri else 0
    if repris: print(f"{n(repris)} clips repris de la branche {sauvegarde.NOM}")
    if "--abri" in demandees: return mettre_a_l_abri(clips, abri)
    if "--ecoute" in demandees: return ecouter(clips)
    signe = None
    if liste: a_faire, base, probable, pire, signe = plan_refaire(clips, liste)
    else: a_faire, base, probable, pire = plan_reprise(clips) if reprise else plan_google(clips)
    print(f"{voix_google.MODE}\n{VOICE['voix']}, débit {VOICE['debit']} : {n(len(a_faire))} clips à {'reprendre' if reprise else 'refaire' if liste else 'faire'} sur {n(len(clips))}, {n(base)} caractères pour une prise de chacun\n"
          f"  avec les reprises : {n(probable)} probables, {n(pire)} au pire ; environ {len(a_faire) * 1.1 / voix_google.PAR_MINUTE / 60:.1f} h d'envoi"
          + "".join(f"\n  « {m} » dicté dans {sum(m in voix_google.mots_dictes(c['say'], {m: p}) for c in clips)} clips" for m, p in DICTEES.items()) + f"\n{g.compteur.bilan()}", flush=True)
    if "--envoyer" not in demandees: print(f"\nEssai à blanc : rien n'est envoyé. Ensuite : {'--reprise ' if reprise else f'--refaire={liste} ' if liste else ''}--envoyer."); return
    # Tout le pack dans un seul mois : si le pire ne tient pas sous le plafond, on ne commence pas.
    reste = g.compteur.restes()[g.famille] if pire else 0
    if pire > reste: raise compteur.Refus(f"Il faudrait {n(pire)} caractères au pire, il en reste {n(max(0, reste))} ce mois-ci ({g.famille}). Attendre le mois suivant.")
    t0, faits = time.time(), 0
    try:
        if a_faire: verifier_la_voix(clips, publies())
        for i in range(0, len(a_faire), 40):
            lot = a_faire[i:i + 40]
            # La première prise qui manque, à plusieurs ; les suivantes, s'il en faut, une par une.
            if not liste: g.precharger([(texte_google(c), c["say"], next((p for p in range(REPRISES if reprise else 1) if not g.deja_fait(texte_google(c), p)), 0)) for c in lot])
            for c in lot: make_google(c, REPRISES if reprise else 3, refaire=bool(reprise or liste), refuse=signe); faits += 1
            print(f"{faits}/{len(a_faire)} clips ({(time.time() - t0) / 60:.1f} min)", flush=True)
    except voix_google.FinDeSerie:
        print(f"Série finie : {faits} clips de plus, il en reste {len(a_faire) - faits}. Relancer la même commande.", flush=True); sys.exit(3)
    finally: g.compteur.finir(TRAVAIL)
    build(clips, {c["key"]: make(c, None) for c in clips})
    print(f"Pack de Google terminé, voix « {NOM_VOIX} ».")

def mettre_a_l_abri(clips, abri):
    """Avant un long arrêt d'une grande génération : les clips faits et pas encore publiés partent sur GitHub. Ils pèsent dans le dépôt : pas à
    chaque série. Une machine effacée ne fait alors plus rien perdre."""
    if not abri: sys.exit("Rien à mettre à l'abri : c'est une répétition.")
    envoyes = abri.envoyer({empreinte_google(c) for c in clips if not son_de(c)} - publies())
    print(f"{compteur.nombre(envoyes)} clips mis à l'abri (branche {sauvegarde.NOM}, à effacer une fois le pack publié). Pour reprendre, ici ou sur une autre machine : --envoyer.")

REAL_WORDS = set("a i o u é la ma sa ta va pa ra si ni du tu vu nu lu pu le me te de ne lit riz nid on rat ré dé né fa mes les ces thé fée".split())

def make(clip, chosen):
    """Fabrique un clip (ou le reprend du cache). Renvoie les métadonnées."""
    if son_de(clip): return make_son(son_de(clip))
    if MOTEUR == "google": return make_google(clip)
    words = clip["words"]
    short = words <= 2
    say, tok, tries, h = prepare(clip, chosen)
    meta_path, mp3 = f"{CACHE}/{h}.json", f"{CACHE}/{h}.mp3"
    if os.path.exists(meta_path) and os.path.exists(mp3):
        return json.load(open(meta_path, encoding="utf-8"))
    expected = expected_of(clip["say"])
    best = None
    if words == 1 and tok.lower() in ALT:
        # Syllabe ou morceau de mot : l'écriture préférée d'abord, les autres seulement si elle est mal entendue.
        for rank, spelling in enumerate(tries):
            text = re.sub(re.escape(tok), spelling, say, count=1)
            for attempt in range(2):
                x, sr = synth(text)
                y = post(x, sr)
                score, heard = check(y, sr, text, True, expected)
                if best is None or score + 0.1 * rank < best[0] + 0.1 * best[6] - 1e-9:
                    best = (score, heard, y, sr, text, spelling, rank)
                if score < 0.3: break
            if best[0] < 0.3: break
    else:
        for attempt in range(3):
            x, sr = synth(say)
            y = post(x, sr)
            score, heard = check(y, sr, say, short, expected)
            if best is None or score < best[0] - 1e-9:
                best = (score, heard, y, sr, say, None, 0)
            if score <= (0.15 if short else 0.08): break
    score, heard, y, sr, text, spelling, _rank = best
    encode(y, sr, mp3)
    meta = {"h": h, "say": text, "per": round(score, 3), "heard": heard, "ms": int(round(len(y) / sr * 1000)), "spelling": spelling}
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False)
    return meta

def graine():
    """Remet dans le cache les clips du pack déjà publié : seuls les clips nouveaux ou changés seront fabriqués."""
    out = os.path.join(ROOT, "public/voix")
    man = os.path.join(ROOT, "voix/pack.json")
    if not (os.path.isdir(out) and os.path.exists(man)): return 0
    idx = [f for f in os.listdir(out) if f.startswith("index-") and f.endswith(".json")]
    if not idx: return 0
    index = json.load(open(os.path.join(out, idx[0]), encoding="utf-8"))
    packs = [open(os.path.join(out, p["nom"]), "rb").read() for p in index["paquets"]]
    n = 0
    for key, m in json.load(open(man, encoding="utf-8")).items():
        if key not in index["clips"] or os.path.exists(f"{CACHE}/{m['h']}.json"): continue
        pi, off, ln, ms = index["clips"][key]
        open(f"{CACHE}/{m['h']}.mp3", "wb").write(packs[pi][off: off + ln])
        json.dump({"h": m["h"], "say": m["say"], "per": m["per"], "heard": "", "ms": ms, "spelling": m.get("spelling")},
                  open(f"{CACHE}/{m['h']}.json", "w", encoding="utf-8"), ensure_ascii=False)
        n += 1
    return n

def cached(clip, chosen):
    """Métadonnées du clip s'il est déjà dans le cache (sans rien fabriquer)."""
    _say, _tok, _tries, h = prepare(clip, chosen)
    meta_path = f"{CACHE}/{h}.json"
    return json.load(open(meta_path, encoding="utf-8")) if os.path.exists(meta_path) and os.path.exists(f"{CACHE}/{h}.mp3") else None

def improve(clip, chosen, takes=4):
    """Nouvelles prises pour un clip jugé douteux : on garde la meilleure, l'ancienne comprise."""
    say, tok, tries, h = prepare(clip, chosen)
    meta_path, mp3 = f"{CACHE}/{h}.json", f"{CACHE}/{h}.mp3"
    meta = json.load(open(meta_path, encoding="utf-8"))
    text, short = meta["say"], clip["words"] <= 2
    expected = expected_of(clip["say"])
    for _ in range(takes):
        x, sr = synth(text)
        y = post(x, sr)
        score, heard = check(y, sr, text, short, expected)
        if score < meta["per"] - 1e-9:
            encode(y, sr, mp3)
            meta.update({"per": round(score, 3), "heard": heard, "ms": int(round(len(y) / sr * 1000))})
            json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False)
        if meta["per"] <= (0.15 if short else 0.08): break
    return meta

def main():
    clips = json.load(open(os.path.join(ROOT, "voix/clips.json"), encoding="utf-8"))
    if MOTEUR == "google": return main_google(clips)
    if any(o.startswith("--") for o in sys.argv[1:]):
        sys.exit("Arrêt. Ces options sont celles de la voix de Google : enlever VOIX_MOTEUR=supertonic devant la commande.")
    only = sys.argv[1] if len(sys.argv) > 1 else None
    seeded = graine() if only != "partiel" else 0
    if seeded: print(f"{seeded} clips repris du pack publié", flush=True)
    if only == "partiel":
        # Paquet d'essai avec les clips déjà faits (pour tester l'appli pendant que la génération continue).
        singles = [c for c in clips if c["words"] == 1 and c["say"].strip(" .,!?…:;").lower() in ALT]
        chosen = {}
        for c in singles:
            m = cached(c, None); tok = c["say"].strip(" .,!?…:;").lower()
            if m and m.get("spelling") and m["spelling"].lower() != tok and tok not in REAL_WORDS: chosen[tok] = m["spelling"]
        metas = {c["key"]: cached(c, None if c in singles else chosen) for c in clips}
        part = [c for c in clips if metas[c["key"]]]
        build(part, metas)
        return
    # 1) Syllabes et morceaux isolés d'abord : leur meilleure écriture sert ensuite dans les phrases.
    singles = [c for c in clips if c["words"] == 1 and c["say"].strip(" .,!?…:;").lower() in ALT]
    chosen = {}
    t0 = time.time(); done = 0
    for c in singles:
        m = make(c, None)
        tok = c["say"].strip(" .,!?…:;").lower()
        # Seuls les pseudo-mots sont réécrits dans les phrases (jamais « a », « la », « lit »… qui y ont leur sens).
        if m.get("spelling") and m["spelling"].lower() != tok and tok not in REAL_WORDS: chosen[tok] = m["spelling"]
        done += 1
    print(f"syllabes : {len(singles)} clips, écritures changées : {chosen}", flush=True)
    rest = [c for c in clips if c not in singles]
    if only == "syllabes": return
    if PART:
        i, n = map(int, PART.split("/"))
        mine = [c for k, c in enumerate(rest) if k % n == i]
        for k, c in enumerate(mine):
            make(c, chosen)
            if k % 100 == 0: print(f"partie {PART} : {k}/{len(mine)} clips ({(time.time() - t0) / 60:.1f} min)", flush=True)
        print(f"partie {PART} : terminé ({(time.time() - t0) / 60:.1f} min)", flush=True)
        return
    metas = {}
    for i, c in enumerate(rest):
        metas[c["key"]] = make(c, chosen)
        if i % 100 == 0:
            el = time.time() - t0
            print(f"{i}/{len(rest)} clips ({el / 60:.1f} min)", flush=True)
    for c in singles: metas[c["key"]] = make(c, None)
    if only == "reprise":
        # Seconde chance pour les clips du rapport précédent.
        flagged = {f["key"] for f in json.load(open(os.path.join(ROOT, "voix/rapport.json"), encoding="utf-8"))["a_revoir"]}
        for c in clips:
            if c["key"] in flagged: metas[c["key"]] = improve(c, None if c in singles else chosen)
        print(f"reprise : {len(flagged)} clips revus", flush=True)
    build(clips, metas)

def build(clips, metas):
    out = os.path.join(ROOT, "public/voix")
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out): os.remove(os.path.join(out, f))
    packs = sorted({c["pack"] for c in clips}, key=lambda p: (p != "commun", p))
    index = {"v": 1, "voix": NOM_VOIX, "vitesse": VOICE["debit"] if MOTEUR == "google" else VOICE["speed"], "paquets": [], "clips": {}}
    total_bytes, total_ms, flagged = 0, 0, []
    for pi, p in enumerate(packs):
        blob = bytearray()
        for c in clips:
            if c["pack"] != p: continue
            m = metas[c["key"]]
            data = open(f"{CACHE}/{m['h']}.mp3", "rb").read()
            index["clips"][c["key"]] = [pi, len(blob), len(data), m["ms"]]
            blob += data; total_ms += m["ms"]
            a, trou = allure(c, m["ms"]), m.get("blanc", 0); rythme = {**({} if VITE <= a <= LENT else {"allure": round(a, 2)}), **({"blanc": trou} if trou > BLANC else {})}
            if m.get("fautes", 0) and m["fautes"] > permises(c): rythme.update({"fautes": m["fautes"], "lu": m["lu"]})
            if rythme or mal_entendu(c, m["per"]): flagged.append({"key": c["key"], "say": m["say"], "heard": m["heard"], "per": m["per"], **rythme})
        # Un paquet est une suite de MP3 complets, mis bout à bout : c'est encore un flux MP3 valable.
        name = f"{p}-{hashlib.sha1(bytes(blob)).hexdigest()[:10]}.mp3"
        open(os.path.join(out, name), "wb").write(bytes(blob))
        index["paquets"].append({"nom": name, "octets": len(blob)})
        total_bytes += len(blob)
    index["octets"], index["secondes"] = total_bytes, round(total_ms / 1000)
    # Empreinte de chaque clip publié : une prochaine génération reprend ces clips tels quels (voir graine()).
    json.dump({c["key"]: {"h": metas[c["key"]]["h"], "say": metas[c["key"]]["say"], "per": metas[c["key"]]["per"], "spelling": metas[c["key"]].get("spelling")} for c in clips},
              open(os.path.join(ROOT, "voix/pack.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    raw = json.dumps(index, ensure_ascii=False, separators=(",", ":")).encode()
    name = f"index-{hashlib.sha1(raw).hexdigest()[:10]}.json"
    open(os.path.join(out, name), "wb").write(raw)
    json.dump({"clips": len(clips), "octets": total_bytes, "minutes": round(total_ms / 60000, 1), "a_revoir": flagged},
              open(os.path.join(ROOT, "voix/rapport.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"pack : {len(clips)} clips, {total_bytes / 1e6:.1f} Mo, {total_ms / 60000:.0f} min, à revoir : {len(flagged)}", flush=True)

if __name__ == "__main__":
    if MOTEUR != "google": main()
    else:
        try: main()
        except (compteur.Refus, voix_google.Panne) as e: sys.exit(f"Arrêt. {e}")
