#!/usr/bin/env python3
# Un faux Google Text-to-Speech, sur cette machine : il répond comme le vrai, pour tester et pour répéter toute la chaîne (banc
# d'écoute, pack) sans rien envoyer ni rien dépenser. En répétition, chaque voix emprunte un style de Supertonic (installer.sh d'abord) :
#   python3 scripts/voix/faux_google.py 8123 &
#   VOIX_GOOGLE_ESSAI=http://127.0.0.1:8123 python3 scripts/voix/banc.py --envoyer
import array, base64, hashlib, html, http.server, io, json, math, os, random, re, socket, sys, threading, wave

SR = 24000
FEMMES = "Achernar Aoede Autonoe Callirrhoe Despina Erinome Gacrux Kore Laomedeia Leda Pulcherrima Sulafat Vindemiatrix Zephyr".split()
VOIX = [f"fr-FR-Chirp3-HD-{n}" for n in FEMMES] + ["fr-FR-Chirp-HD-F", "fr-FR-Neural2-F", "fr-FR-Neural2-G", "fr-FR-Polyglot-1", "fr-FR-Standard-F",
                                                "fr-FR-Standard-G", "fr-FR-Studio-A", "fr-FR-Studio-D", "fr-FR-Wavenet-F", "fr-FR-Wavenet-G"]

texte_dit = lambda contenu: html.unescape(re.sub(r"<[^>]+>", "", contenu))


def en_wav(pcm, sr=SR):
    f = io.BytesIO()
    with wave.open(f, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)
    return f.getvalue()


def bip(voix, contenu, debit):
    """Un son simple, toujours le même pour une même demande, sauf chez Chirp, qui change un peu à chaque prise."""
    n = int(SR * 0.06 * max(2, len(texte_dit(contenu))) / debit)
    note = 180 + int(hashlib.sha1((voix + contenu).encode()).hexdigest()[:4], 16) % 200 + (random.random() * 9 if "Chirp" in voix else 0)
    return array.array("h", (int(9000 * math.sin(2 * math.pi * note * i / SR)) for i in range(n))).tobytes()


class FauxGoogle(http.server.ThreadingHTTPServer):
    """recus : (voix, contenu, code) de chaque demande ; corps : la demande entière. pannes : les codes des prochaines réponses (0 : la
    connexion est coupée ; -1 : coupée au milieu de la réponse ; -2 : la réponse est illisible). refuser(voix, contenu) : ce que Google n'accepte pas."""
    daemon_threads = True

    def __init__(self, port=0, parler=bip):
        super().__init__(("127.0.0.1", port), Reponse)
        self.parler, self.recus, self.corps, self.entetes, self.pannes, self.acces = parler, [], [], [], [], 200
        self.message, self.sr, self.refuser, self.heure = "panne d'essai", SR, lambda voix, contenu: "refuse-moi" in contenu, None
        self.verrou = threading.Lock()

    @property
    def url(self): return f"http://127.0.0.1:{self.server_address[1]}"

    def caracteres(self): return sum(len(c) for _v, c, code in self.recus if code == 200)


class Reponse(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def date_time_string(self, timestamp=None): return super().date_time_string(self.server.heure or timestamp)

    def rendre(self, code, corps, entetes=()):
        d = json.dumps(corps).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(d)))
        for k, v in entetes: self.send_header(k, v)
        self.end_headers(); self.wfile.write(d)

    def erreur(self, code, message, entetes=()): self.rendre(code, {"error": {"code": code, "message": message}}, entetes)

    def do_GET(self):
        self.server.entetes.append(dict(self.headers))
        if self.server.acces != 200: return self.erreur(self.server.acces, "Method doesn't allow unregistered callers. Clé AIzaSyFAUSSEfaussefaussefausse")
        if self.path.startswith("/voices"): return self.rendre(200, {"voices": [{"name": v, "languageCodes": ["fr-FR"]} for v in VOIX]})
        self.erreur(404, "Not found")

    def do_POST(self):
        q = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        contenu, voix = q["input"].get("ssml") or q["input"]["text"], q["voice"]["name"]
        with self.server.verrou:
            code = self.server.pannes.pop(0) if self.server.pannes else 200
            if code == 200 and self.server.refuser(voix, contenu): code = 400
            self.server.recus.append((voix, contenu, code)); self.server.corps.append(q); self.server.entetes.append(dict(self.headers))
        if code == 0: self.close_connection = True; return self.connection.shutdown(socket.SHUT_RDWR)
        if code == 302: return self.erreur(302, "ailleurs", [("Location", "http://127.0.0.1:9/ailleurs")])
        if code in (-1, -2):
            debut = b'{"audioContent": "UklG'
            self.send_response(200); self.send_header("Content-Length", str(len(debut) + (500 if code == -1 else 0))); self.end_headers()
            self.close_connection = True; self.wfile.write(debut); return
        if code != 200: return self.erreur(code, self.server.message)
        son = self.server.parler(voix, contenu, q["audioConfig"].get("speakingRate", 1))
        self.rendre(200, {"audioContent": base64.b64encode(en_wav(son, self.server.sr)).decode()})


def voix_supertonic():
    """Une vraie voix pour la répétition : un style de Supertonic par voix de Google, et l'accent mis exprès sur aucun mot."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    os.environ["VOIX_MOTEUR"] = "supertonic"
    import numpy as np
    import generer as g
    verrou = threading.Lock()
    def parler(voix, contenu, debit):
        with verrou:
            avant = dict(g.VOICE)
            try:
                g.VOICE.update({"sid": 1 + VOIX.index(voix) % 9, "speed": 0.9 * debit})
                x, sr = g.synth(texte_dit(contenu))
            finally: g.VOICE.update(avant)
        n = int(len(x) * SR / sr)
        y = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
        return (np.clip(y, -1, 1) * 32767).astype("<i2").tobytes()
    return parler


if __name__ == "__main__":
    s = FauxGoogle(int(sys.argv[1]) if len(sys.argv) > 1 else 8123, voix_supertonic())
    print(f"faux Google : {s.url}", flush=True)
    s.serve_forever()
