#!/usr/bin/env bash
# Installe les outils de la voix sur une machine neuve : reconnaissances vocales (deux), eSpeak, ffmpeg et modèles. Une fois par machine ;
# relancer ne refait que ce qui manque. Rien ici ne parle à Google.
#   bash scripts/voix/installer.sh            → tout (Supertonic et les reconnaissances vocales)
#   bash scripts/voix/installer.sh controle   → les reconnaissances vocales seulement (générer avec la voix de Google)
# Dossier des modèles : VOIX_MODELES (sinon /home/claude/voix/models, comme generer.py).
set -euo pipefail

MODELES="${VOIX_MODELES:-/home/claude/voix/models}"
DEPOT="https://github.com/k2-fsa/sherpa-onnx/releases/download"
mkdir -p "$MODELES"

command -v ffmpeg >/dev/null || { apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null; }
# --break-system-packages : les machines cloud ont un Python géré par le système. La version 2 de sherpa-onnx n'a plus eSpeak intégré.
python3 -m pip install --quiet --root-user-action=ignore --break-system-packages "sherpa-onnx==1.13.8" numpy soundfile pillow espeakng-loader phonemizer-fork

# modele <étiquette de la version publiée> <nom> <empreinte SHA-256 de l'archive>
modele() {
  [ -f "$MODELES/$2/.complet" ] && { echo "déjà là : $2"; return; }
  local tmp; tmp="$(mktemp -d "$MODELES/.telechargement.XXXXXX")"
  echo "téléchargement : $2"
  curl -fsSL --retry 3 -o "$tmp/archive" "$DEPOT/$1/$2.tar.bz2"
  echo "$3  $tmp/archive" | sha256sum --check --quiet || { echo "Archive inattendue, rien n'est installé : $2" >&2; rm -rf "$tmp"; exit 1; }
  tar -xjf "$tmp/archive" -C "$tmp"
  rm -rf "${MODELES:?}/$2"
  mv "$tmp/$2" "$MODELES/$2"
  touch "$MODELES/$2/.complet"
  rm -rf "$tmp"
}

modele asr-models sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 45894326b0394a80b928be7f80dad937e94275acd0ebbd8de356c95f4d539f9d
modele asr-models sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12 cdcd0559c7c73efed54209a926e321afc914d046c5fdbf3665f00dc78180e5ed
[ "${1:-}" = controle ] || modele tts-models sherpa-onnx-supertonic-3-tts-int8-2026-05-11 82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427
echo "prêt : $MODELES"
