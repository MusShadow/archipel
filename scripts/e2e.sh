#!/usr/bin/env bash
# Lance les parcours de bout en bout (Playwright + Chrome, tests/e2e/*.py) un par un, puis donne un résumé.
# À lancer après « bun run build » : les parcours ouvrent dist/index.html.
#
#   bash scripts/e2e.sh                 # les 35 parcours fonctionnels (environ 160 minutes en série)
#   bash scripts/e2e.sh tout            # les mêmes, puis l'accessibilité (10 min) et les performances (7 min, machine au calme)
#   bash scripts/e2e.sh smoke volcan    # seulement ceux-là
#
# Prérequis : Python 3 avec playwright, Google Chrome (CHROME=/chemin/vers/chrome sinon /usr/bin/google-chrome).
# Plusieurs listes peuvent tourner en parallèle (deux, sur deux cœurs), mais seance, vivant et appuis mesurent des délais :
# sous forte charge, ils peuvent échouer à tort. On les relance alors seuls.
set -u
cd "$(dirname "$0")/.."
SUITES=(smoke livraison2 livraison3 volcan intrus tri dechets donnees voix ipad offline retours jeux miseajour parent seance appuis vivant ecoute scenes vitrine theatre essai_trace ecrire sons corps espace temps miroir orchestre cassetetes defis metiers dessins voix_ecrans)
if [ $# -eq 0 ]; then set -- "${SUITES[@]}"; elif [ "$1" = "tout" ]; then set -- "${SUITES[@]}" accessibilite performances; fi
LOGS="${LOGS:-/tmp/archipel-e2e}"
mkdir -p "$LOGS"
echec=0
for s in "$@"; do
  debut=$(date +%s)
  if timeout 2400 python3 "tests/e2e/$s.py" > "$LOGS/$s.log" 2>&1; then r="ok"; else r="ÉCHEC"; echec=1; fi
  printf "%-14s %-6s %5ss  %s\n" "$s" "$r" "$(( $(date +%s) - debut ))" "$LOGS/$s.log"
done
exit $echec
