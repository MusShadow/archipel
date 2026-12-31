# PROJECT_CONTEXT — Archipel 2

Dossier de reprise du projet, pour une nouvelle session de travail (avec Claude ou un autre assistant).
**État au 30 décembre 2026** : branche `v2`, livraison 5 (`1d78678`), le dossier de reprise (`a8cdf6d`, `4abec45`), le
lot G (`2f207e4`, `25087eb` : la glace du volcan au doigt, « le » dit en entier par la voix), puis la livraison 6
(nouveaux contenus), complète : lot 1 complet, 1re partie (`f1fb18c`, `807a834`, `2b9754d` : le tracé au doigt, sa page
d'essai, la cursive) et 2e partie (`d2cf86a` : « J'écris avec Mona », « Les chiffres de Basile » ; `3dd4c85`, `0f027c5` :
les lettres passent de l'Atelier à l'île des Mots, D36) ; lot 2 (`7dd9343` : les sons de Mona, « Premiers pas ») ; lot 3
(`0c40e53` : « Mon corps », l'île du Ciel et « Le voyage dans l'espace ») ; lot 4 (`0d6d510`, `d72e824` : « L'horloge de
Nova » et « Le calendrier de Nova ») ; lot 5 (`3f679a3` : « Le miroir de Kiki » refait ;
`84de0a3` : « L'orchestre de Kiki ») ; lot 6 (`0cf8f3a` : « Les casse-têtes de Rico » ;
`c025946` : « Les défis de Basile ») ; puis `f4a82d8` : chaque type d'exercice garde sa place dans six activités plus anciennes ;
lot 7, 1re partie (`5dbdc39`) : la même règle sur les chants et la lecture, et de nouveaux exercices là où il en manquait ;
lot 7, 2e partie (`cfbc8d1`) : « Les métiers d'Octave » ; enfin la **validation finale** (le commit suivant), avec cinq retours du
propriétaire ; et **la nouvelle voix de Plume** (31 décembre 2026, D42) : Google Cloud, Chirp 3 HD « Sulafat ». La suite dépend de l'essai avec l'enfant sur
l'iPad (8.1, 8.2).

Ce fichier dit ce qui n'est écrit nulle part ailleurs : les règles, les décisions, l'état, la méthode de travail et les
pièges. Pour le reste, il renvoie aux documents du dépôt (section « Carte des documents ») sans les recopier.
À lire en entier avant de modifier quoi que ce soit. À mettre à jour à chaque livraison (sections 2, 7, 8, 9).

Étiquettes :

- sans étiquette : **vérifié** dans le code ou par un test, à la date ci-dessus ;
- **[décision]** : choisi par le propriétaire du projet (le parent). Ne pas remettre en cause sans son accord ;
- **[hypothèse]** : supposé, jamais vérifié. Ne jamais le présenter comme un fait ; le vérifier avant d'agir dessus ;
- **[proposition]** : suggéré, pas encore décidé ;
- **[constaté]** : dit ou observé par le propriétaire, hors du code (rien dans le dépôt ne permet de le vérifier) ;
- **[non vérifié sur iPad]** : vérifié dans Chrome seulement. Tous les tests tournent dans Chrome, aucun sur un iPad.

---

## 0. Règles qui ne se discutent pas

Telles que le propriétaire les a écrites dans les échanges de travail [décision] (la feuille de route reprend la première) :

1. « Aucune donnée de l'enfant envoyée ; aucune dépendance ajoutée à l'exécution ; l'appli doit rester utilisable hors ligne. »
2. « Le prénom de l'enfant ne va jamais dans le pack de voix public : il est seulement affiché. »
3. « Ne pas casser le studio voix (enregistrements du parent) ni les histoires sur mesure. »
4. « Commits en français. Lancer bun run build, puis committer dist/ avec le code. Envoyer avec git -c push.negotiate=true push origin <branche>. »

Règles qui en découlent, appliquées depuis le début [décision] :

- **Le dépôt est public.** Le vrai prénom de l'enfant n'apparaît jamais sur GitHub : ni dans le code, ni dans les tests,
  les captures, les commits ou les documents. Les tests utilisent des prénoms inventés : « Lou », « Élio », « Nina »,
  « Léa », « Sam », « Essai ». Rien de personnel non plus : pas de photo, pas de vraie sauvegarde, pas de clé API.
- La v2 n'écrit jamais dans le stockage de la v1 (clés `archipel.…`, caches `archipel-…`). Elle lit `archipel.v1`
  seulement pour reprendre les progrès de la v1. Ses propres noms sont tous dans `src/identite.ts` et `src/sw.js`.
- La v1 reste en ligne à son adresse, figée (branche `v1`, étiquette `v1.0`) : les icônes de l'iPad et les service
  workers dépendent de cette adresse.
- Design de tout ce que voit l'enfant : jamais de rouge pour une erreur ; contraste d'au moins 4,5:1 ; cibles de
  l'enfant d'au moins 78 px dans les deux sens, en paysage comme en portrait ; animations de 200 à 400 ms ; rien ne
  clignote ; le réglage « Réduire les animations » de l'iPad est respecté ; un seul hôte à l'écran (`data-sans-hote`).
- Les décisions appartiennent au propriétaire : avant un travail coûteux et ambigu, on lui pose la question.

---

## Carte des documents

| Document | Contenu | Quand le lire |
| --- | --- | --- |
| `PROJECT_CONTEXT.md` (ce fichier) | règles, état, décisions, méthode, pièges, reprise | toujours, en premier |
| `README.md` | le comportement détaillé des écrans et des activités, par étape : « Livraison 1 » à « Livraison 3 », « Livraison 2 bis » et les deux « Retours de test » racontent la **v1** ; « Refonte v2 », « Validation finale (livraison 5) », « Retours de l'essai », lots F et G, et « Livraison 6 », la v2. Puis commandes de développement, pipelines voix et illustrations, organisation du code, publication, iPad, licences | avant de toucher à un écran ou à une activité : lire ce qui le concerne |
| Messages des commits des lots A à E (`git log -1 --format=%B ‹commit›`, commits en 2.4) | ce que ces lots ont changé (voix, grand tri, flotte, marché, goûter, déchets, théâtre, volcan, goutte) : **le README ne le décrit pas**, sa section d'une activité peut donc être dépassée | avant de toucher à l'une de ces activités |
| En-têtes des parcours `tests/e2e/*.py`, tests `tests/*.test.ts` | le comportement attendu, écrit en clair en tête de chaque fichier (les tests des lots : `retours-essai*.test.ts`, `lis-f`, `theatre-anime`, `scenes-vivantes`…) | pour savoir ce qui est garanti |
| `docs/design/feuille-de-route-refonte.md` | les livraisons 0 à 5 de la refonte, les décisions prises, les risques et leurs parades | avant une nouvelle livraison |
| `docs/design/systeme-de-design.md` | jetons, composants, îles extensibles, images, accessibilité, marionnettes et scènes des lots D à E | avant de toucher à l'interface |
| `docs/design/identite-visuelle.md` | la direction artistique « album illustré » (lumière, matière, couleurs, mouvement, décor vivant) | avant de dessiner quoi que ce soit |
| `docs/design/guide-personnages.md` | Plume et les hôtes : signes, expressions, portraits | avant de toucher à un personnage |
| `docs/design/audit-visuel.md` | état des lieux de la v1, captures avant et après, revue d'accessibilité de la livraison 5 | pour comparer un écran |
| `docs/reprise-voix.md` | la voix naturelle : procédure pour ajouter ou changer des phrases, pièges | avant de changer une phrase de Plume |
| `docs/voix-google.md` | la voix de Plume (D42), fabriquée avec Google Cloud : décisions, règles du 0 €, génération, contrôles, pannes | avant de fabriquer un seul clip, ou si le propriétaire parle de la voix |
| `scripts/illustration/LISEZMOI.md` | l'atelier d'illustration : modules, prérequis, versions qui donnent les mêmes images | avant de créer ou changer une image |
| `voix/prononciation-google.json`, `voix/prononciation.json` | les mots dont on dicte la prononciation à la voix de Google ; les écritures que lisait la voix d'avant (« pot deu ya-ourte ») | quand un mot est mal prononcé |
| `.github/workflows/verifier.yml` (v2), `publier.yml` (main) | la vérification et la publication | avant de toucher à la CI |

Il n'existe pas de document séparé pour les tests : les noms des fichiers de `tests/` disent ce qu'ils vérifient, et
le README (section « Développement ») donne une ligne pour chaque parcours de bout en bout.

Attention aux noms : « Livraison 1 » à « Livraison 3 » désignent dans le README les livraisons de la v1, et dans la
feuille de route comme dans ce fichier les livraisons de la refonte (v2).

Documents hors du dépôt, dans le compte claude.ai du propriétaire (privés : une session Claude sur ce compte peut les
lire ; un autre assistant ne le peut pas, il faut les exporter) :

- « Archipel sur l'iPad — mode d'emploi » (installation, reprise des progrès de la v1, Accès guidé, sauvegarde,
  liste d'essai avec l'enfant) : https://claude.ai/artifact/SH4i56acbb6aTzi4ZGD7KY
- Étude de la voix de Google Cloud (30 décembre : compte, tarifs, licence, risques), avec ses réponses : https://claude.ai/artifact/RWRtHWfkZ21cBoHmnLcYfR
- Plan de refonte, avec la section « Tes décisions » et les réponses du propriétaire : https://claude.ai/artifact/252A4r7Gdzv7b8MhCFVPdx
- Plan de la livraison 6, avec ses réponses et la section « Décisions du 19 décembre » : https://claude.ai/artifact/SoXmJAE733uJ3spGKD9dkC ;
  écoute des sons des lettres en vraie voix (essai du lot 2, validé) : https://claude.ai/artifact/EW3gAV8qZxRsUEKqg62nBR
- Comptes rendus visuels : validation finale https://claude.ai/artifact/DNgfdBX1V4rGDPuFMePeBo ;
  lot F2 https://claude.ai/artifact/FUqR7sq8oZK4MeFsdM1zDn ; lot F1 https://claude.ai/artifact/UBiT2Aoo8ErabTvfiXaqGG ;
  lots D bis et E https://claude.ai/artifact/Az6ZTgtqEBNwCt5DHNLDhU ; lot D https://claude.ai/artifact/FTtDUp54PsaTbMWAwy5Fye ;
  lot C https://claude.ai/artifact/ByY8Qii4fGkpzV8QVwk7wW ; lot B https://claude.ai/artifact/7YESHc1bZkaEkEpiBRYiSp ;
  avant et après https://claude.ai/artifact/EwmAepM14CzkYhFLMb5yNo (pas de compte rendu séparé pour le lot A).
- Pistes visuelles (refusées, voir décision D10) : https://claude.ai/artifact/3V5f7cQLrUGfeCP24aDLVz
- Plus anciens : audit, direction artistique et plan https://claude.ai/artifact/N5Ba46szoFUFb6ppnZeCTc ;
  proposition pédagogique, fonctionnelle et technique de la v1 https://claude.ai/artifact/NYcYvVKrqKCwHuHA1SwRyq ;
  maquettes de la v1 https://claude.ai/artifact/8zm7sZEGYDCJ8c2UHen2nE ; page de la v1 https://claude.ai/artifact/FStnB71BiHethWgm5QDVaP

---

## 1. Présentation et vision

**Archipel 2** est une application éducative adaptative, en français, pour un enfant de 4-5 ans qui apprend à lire.
C'est une appli web installée sur l'écran d'accueil d'un iPad (iPad Pro 11), qui marche entièrement hors ligne.
L'enfant explore un archipel de huit îles avec **Plume**, un colibri voyageur ; chaque île a son hôte et ses activités :
nombres, lecture, drapeaux du monde, énigmes et formes, découvertes (eau, volcan, déchets), dessin, émotions et corps, ciel,
planètes et temps qui passe.

- **Pour qui** : l'enfant joue ; le parent règle tout dans un espace protégé par un code à 4 chiffres.
- **Principes** [décision] : pas de publicité, pas d'achat, pas de compte, pas d'inconnus, pas d'accès libre à Internet ;
  les progrès restent sur l'appareil ; des séances courtes (12 minutes par défaut) qui finissent par un défi à faire
  hors écran ; une difficulté qui s'ajuste à chaque réponse.
- **Modèle économique** : projet familial, gratuit, rien à vendre. Seul coût possible : la clé API Claude du parent, pour
  les histoires sur mesure (facultatives). L'hébergement (GitHub Pages, dépôt public) est gratuit.
- **Ambition** [constaté] : une qualité de niveau professionnel, et un outil qui accompagne l'enfant pendant plusieurs
  années.
- **Où en est-on** : la refonte (v2) est terminée et validée dans Chrome ; depuis la livraison 5, Archipel 2 est l'appli
  de tous les jours. La v1 reste en ligne, figée. Prochaine étape : l'essai complet avec l'enfant sur l'iPad (section 8.1),
  puis des versions nouvelles à partir de ses retours.

---

## 2. État actuel

### 2.1 Versions publiées

| Appli | Adresse | Branche, commit |
| --- | --- | --- |
| Archipel 2 (tous les jours) | https://musshadow.github.io/archipel/v2/ | `v2` : lot G (`2f207e4`, `25087eb`), puis livraison 6 : lot 1 (19-22 déc. 2026 : `f1fb18c`, `807a834`, `2b9754d`, `d2cf86a`, `3dd4c85`, `0f027c5`), lot 2 (22 déc. : `7dd9343`), lot 3 (23 déc. : `0c40e53`), lot 4 (23 déc. : `0d6d510`, `d72e824`), lot 5 (23-24 déc. : `3f679a3`, le miroir ; `84de0a3`, l'orchestre), lot 6 (24 déc. : `0cf8f3a`, les casse-têtes ; `c025946`, les défis ; `f4a82d8`, la règle des sortes dans six activités plus anciennes), lot 7 (29 déc. : `5dbdc39`, de nouveaux exercices ; `cfbc8d1`, les métiers), validation finale (30 déc. : le commit suivant) |
| Archipel (v1, figée) | https://musshadow.github.io/archipel/ | `v1`, `35873fe` = étiquette `v1.0` (`8694fea`) + un commit : le service worker laisse passer `/v2/`, la CI devient « Vérifier » |
| Publication des deux | — | `main`, `054a4fb` (workflow et assemblage seulement) |

La vitrine cachée https://musshadow.github.io/archipel/v2/#vitrine montre le système de design en taille réelle.
La page cachée https://musshadow.github.io/archipel/v2/#essai-trace sert à l'essai du tracé avec l'enfant (lot 1 de la
livraison 6) : rien n'y est enregistré ni envoyé.

### 2.2 Ce que l'appli contient

Îles, hôtes et activités (`src/iles.ts`, `src/activities/index.ts`) ; entre parenthèses, le nombre de niveaux :

| Île | Hôte | Lieux |
| --- | --- | --- |
| Île des Nombres | Basile (castor) | Le marché de Basile (6), Les nénuphars (5), Le partage du goûter (4), Les chiffres de Basile (6), Les défis de Basile (6) |
| Île des Mots | Mona (baleine) | L'atelier des syllabes (5), Les chants de Mona (5), Lis et trouve (4), J'écris avec Mona (6), Les sons de Mona (6), Mes histoires (histoires sur mesure) ; l'île est pleine (six lieux) |
| Port des Voyages | Plume (colibri, le guide) | Le drapeau mystère (5), L'atelier des drapeaux (4), le drapeau de mon île |
| Île des Énigmes | Rico (raton laveur) | Les formes de Rico (5), Le chemin de Bip (5, avec Bip le robot), Les motifs de Rico (5), Les casse-têtes de Rico (6) |
| Île des Découvertes | Octave (pieuvre) | Flotte ou coule ? (3), Le voyage de la goutte (6), Le volcan d'Octave (6), Le grand tri (6), Le voyage des déchets (6), Les métiers d'Octave (6) ; l'île est pleine (six lieux) |
| Île de l'Atelier | Kiki (caméléon) | Dessine pas à pas (3, avec le miroir libre), Le miroir de Kiki (6), L'orchestre de Kiki (6) |
| Île du Cœur | Pico (hérisson) | Le théâtre de Pico (5), Mon corps (6), le coin calme |
| Île du Ciel | Nova (chouette) | Le voyage dans l'espace (6), L'horloge de Nova (6), Le calendrier de Nova (6) ; la lunette et deux autres places attendent la suite |

Écrans de l'enfant : bienvenue (premier lancement, pour le parent), accueil sur la plage avec le compagnon de voyage
de l'enfant, le grand départ (première aventure qui règle les niveaux de départ), la carte (le soleil mesure la
séance ; au plus deux missions proposées, sur deux îles différentes), l'écran de chaque île, le cadre d'activité habité par
l'hôte, les fêtes de réussite, le carnet (gommettes, dessins, passeport), la fin de séance (coucher de soleil et défi
hors écran), le coin calme, le repos d'une heure après une séance complète.

Espace parent (code à 4 chiffres) : Suivi, Histoires, Profils, Réglages, Studio voix, Données.

Deux parcours (`src/parcours.ts`) : « Explorateur » (tout), et « Premiers pas » (3-4 ans, D32) : quinze activités sans rien
à lire, des niveaux qui s'arrêtent plus tôt, deux réponses au début, une durée de séance à lui ; le parent choisit.

Chiffres : 133 compétences dans 8 domaines (`src/core.ts`) ; pack de voix de 14 558 clips en 10 fichiers (103 Mo) ;
1 651 images embarquées (23,8 Mo) ; 90 sons d'instruments (2,7 Mo) ; `dist/index.html` d'environ 1,9 Mo.

Avec la nouvelle voix de Plume (31 décembre 2026) : 1 191 tests unitaires (58 fichiers ; l'un d'eux lance 66 tests en Python, et 24 de
plus quand les outils de la voix sont installés), types vérifiés. Tous les clips de la voix changent ; aucun écran, aucune image, aucune phrase, aucun
son de lettre. Rejoués avec elle : les parcours `voix`, `voix_ecrans`, `miseajour`, `offline`, `ipad` et `smoke`, tous réussis.

Qualité au 30 décembre 2026 (validation finale de la livraison 6) : 1 185 tests unitaires (57 fichiers), types vérifiés, rejoués aussi dans
l'ordre de la CI ; les 35 parcours de bout en bout, dont `dessins` et `voix_ecrans`, nouveaux, tous passés sur la version finale (`orchestre`
après avoir échoué une fois sous la charge : 8.5). Accessibilité : 112 écrans et 66 conseils de Plume, aucun défaut ; les 112 images passées en
revue à l'œil. Performances : 59 à 60 images par seconde partout. Voix : la liste complète des phrases des 29 activités est enregistrée, et
l'inventaire tiré avec la graine 42 aussi (36 260 phrases sur 36 260).

Au lot 7, 2e partie (29 décembre) : 1 139 tests unitaires (55 fichiers), types vérifiés, rejoués aussi dans l'ordre de la CI ;
les 33 parcours de bout en bout, dont `metiers`, nouveau (485 vérifications), tous passés ; après les derniers réglages (la place des lieux
sur l'île des Découvertes, le texte de « Premiers pas » dans l'espace parent), rejoués : métiers, décor vivant, smoke, livraisons 2 et 3,
sons, espace, orchestre, parent, séance, appuis, jeux. Accessibilité : 112 écrans et 66 conseils de Plume, aucun défaut. Performances : 58 à
60 images par seconde, l'outil posé dans la main et les chapeaux d'Octave compris. Couverture de la voix 100 % (33 068 phrases sur 33 068,
inventaire tiré avec la graine 42).

Au lot 7, 1re partie (29 décembre) : 1 073 tests unitaires (54 fichiers), types vérifiés. Rejoués et passés : les parcours
qui jouent les activités touchées (théâtre, déchets, volcan, intrus, livraisons 2 et 3, décors, retours, jeux, smoke, voix, séance, appuis).
Couverture de la voix 100 % (30 687 phrases sur 30 687, inventaire tiré avec la graine 42).

Après le lot 6 (24 décembre, la règle des sortes) : 1 044 tests unitaires (53 fichiers), types vérifiés. Le changement tient en
une ligne dans six activités : les douze parcours de bout en bout qui jouent ces activités sont rejoués et passés (théâtre, déchets,
volcan, intrus, smoke, livraisons 2 et 3, décors, retours, jeux, séance, appuis) ; les vingt autres, l'accessibilité, les performances et
la voix n'ont pas été rejoués : aucun écran, aucune image, aucune phrase ne change depuis `c025946`.

Au lot 6, 2e partie (24 décembre) : 1 043 tests unitaires (53 fichiers), types vérifiés, rejoués aussi dans l'ordre de
la CI ; les 32 parcours de bout en bout, dont `defis`, nouveau (623 vérifications), tous passés sur la version finale. Accessibilité :
110 écrans et 64 conseils de Plume, aucun défaut. Performances : 58 à 60 images par seconde. Couverture de la voix 100 % (30 304
phrases sur 30 304, inventaire tiré avec la graine 42).

Au lot 6, 1re partie (24 décembre) : 953 tests unitaires (52 fichiers), types vérifiés, rejoués aussi dans l'ordre de
la CI ; les 31 parcours de bout en bout verts en local (neuf rejoués après le second passage de relecture : tri, déchets, sons,
casse-têtes, théâtre, séance, appuis, décor vivant, smoke ; les vingt-deux autres juste avant). La CI, elle, ne joue pas les parcours :
seulement les tests unitaires, les types et la construction. 108 écrans sans défaut grave ; toutes les scènes fluides (57 à 60 i/s) ;
couverture de la voix 29 227/29 227.

Au lot 5, 2e partie (24 décembre) : 860 tests unitaires (51 fichiers), types vérifiés, rejoués aussi dans l'ordre de
la CI ; les 30 parcours de bout en bout, dont `orchestre`, nouveau (280 vérifications), tous passés sur la version finale ;
`retours` et `ecoute` ont d'abord échoué, une île qui ne s'ouvrait pas pendant que trois listes tournaient ensemble, et sont passés
relancés (8.5). Performances : de 57 à 60 images par seconde. Accessibilité (106 écrans, et 60 conseils de Plume) : aucun défaut ;
sa bulle cache au pire un dixième du lieu qu'elle conseille. Couverture de la voix 100 % (27 576 phrases sur 27 576, inventaire tiré
avec la graine 42).

Au lot 5, 1re partie (23 décembre) : 773 tests unitaires (50 fichiers), types vérifiés, rejoués aussi dans l'ordre de la CI ; les
29 parcours de bout en bout, dont `miroir`, nouveau (204 vérifications), tous passés sur la version finale ; `theatre` et
`vitrine` ont d'abord échoué pendant qu'un autre travail chargeait la machine (8.5). Performances : de 58 à 60 images par
seconde. Accessibilité (104 écrans) : aucun défaut d'axe-core ; un défaut ancien de la bulle de Plume, vu une fois sur six,
corrigé dans la 2e partie. Couverture de la voix 100 % (26 986 phrases).

Au lot 4 (23 décembre) : 710 tests unitaires (49 fichiers), types vérifiés ; les 28 parcours de bout en bout,
dont `temps`, nouveau. Après les dernières corrections (deuxième passage de la relecture), repassés sur la version finale :
`temps`, `espace`, `corps`, `ecrire`, `volcan`, `livraison3`, `dechets`, `scenes`, `essai_trace`, `smoke`, `voix`, `offline`,
`miseajour`, l'accessibilité (102 écrans, aucun défaut) et les performances (de 58 à 60 images par seconde partout).
Couverture de la voix 100 % (26 455 phrases sur 26 455, inventaire tiré avec la graine 42).

Au lot 3 (23 décembre, tout repassé) : 588 tests unitaires (46 fichiers), types vérifiés ; les 27 parcours
de bout en bout, dont les deux nouveaux, `corps` et `espace`. Après la dernière correction (le bois du pantin, la
première aide de la visite), `corps`, `espace`, l'accessibilité (98 écrans, aucun défaut) et les performances ont été
repassés sur la version finale : 60 images par seconde partout, sauf l'éruption du volcan (55, seuil 50) ; un premier
passage avait vu une image longue, 50 ms, pendant l'ouverture du rideau du théâtre, que ce lot ne touche pas, le second
non. Couverture de la voix 100 % (23 896 phrases sur 23 896, inventaire tiré avec la graine 42). Le parcours `corps` a
trouvé le bouton « un bras » du pantin, dont le milieu tombait sur le coude (corrigé).

Au lot 2 (22 décembre) : 495 tests unitaires (43 fichiers), types vérifiés. Les 25 parcours passés l'un
après l'autre : seize avant la dernière correction de `src/host.ts` (« Revenir à la carte ? »), neuf après, dont tous
ceux qui passent par cette question. `vivant` y a trouvé l'image des tablettes « S O N » qui prenait le doigt sur un bout
de la conque, puis les coins de la bulle de Plume qui ne laissaient pas passer le doigt (corrigés). Sur la version
finale : `vivant`, `livraison2`, `sons`, `smoke`, `parent` et l'accessibilité (92 écrans, aucun défaut). Performances : 60
images par seconde partout, l'éruption du volcan comprise. Couverture de la voix 100 % (22 077 phrases sur 22 077,
graine 42).

Avant le lot 2 (livraison 6, lot 1, 2e partie, puis D36) : 429 tests unitaires (40 fichiers), types vérifiés. Les 24 parcours
passés l'un après l'autre sur une version d'avant la relecture (21 du premier coup ; `vivant`, `vitrine` et `ecrire`
corrigés puis repassés). Sur la version finale : `ecrire` (56 vérifications), `essai_trace`, `voix`, `vitrine`, `smoke`,
`livraison2`, `livraison3`, `retours`, `jeux`, `intrus`, `parent` ; l'accessibilité (90 écrans, les deux nouvelles
activités comprises : aucun défaut) ; les performances (60 images par seconde sur chaque île ; l'éruption du volcan,
que ce lot ne touche pas, à 56, au-dessus du seuil de 50) ; couverture de la voix 100 % (16 684 phrases sur 16 684,
graine 42). Après le déplacement de l'écriture (D36), repassés : `ecrire`, `vitrine`, `smoke`, `voix`, `livraison2`,
`livraison3`, `retours`, `vivant` et l'accessibilité (90 écrans). Au 19 décembre (1re partie) : `essai_trace` nouveau (23 vérifications), `livraison2`, `smoke`, `intrus`.

Qualité au 17 décembre 2026 (lot G, tout repassé ce jour-là) : 323 tests unitaires (36 fichiers) ; 22 parcours de bout
en bout dans Chrome (la série complète, l'un après l'autre, sur la première version du lot G ; après la relecture
indépendante, `intrus` et `volcan` repassés sur la version finale) ; l'accessibilité (86 écrans au crible d'axe-core,
aucune erreur ; le test échoue dès un défaut grave ou critique ; sa graine ne tombe pas sur une question de l'intrus,
que la relecture a passée à axe-core à part : aucun défaut) ; les performances (60 images par seconde partout, dans
Chrome sans carte graphique) ; couverture de la voix 100 % (16 361 phrases sur 16 361, inventaire tiré avec la graine
42). La CI de `4abec45` était au vert ; celle du lot G se vérifie après l'envoi (10.2, étape 10).

### 2.3 Envisagé, pas fait

- L'essai complet avec l'enfant sur l'iPad (section 8.1).
- Un récapitulatif en images à la fin de la séance (noté dans `audit-visuel.md`, jamais priorisé).
- Le tambour des chants de Mona garde son dessin simple (pas repeint dans la finition album).
- La décision sur la v1 après la livraison 5 est **proposée, pas confirmée** (décision D20).

La livraison 6 (nouveaux contenus) est décidée le 19 décembre : plan, décisions D22 à D35, puis D36 et D37 (22 décembre),
sections 7 et 9 ; les sept lots et la validation finale sont faits.

### 2.4 Historique des livraisons

| Date | Livraison | En une ligne | Commits (v2 sauf mention) |
| --- | --- | --- | --- |
| jusqu'au 17 nov. 2026 | v1 | moteur adaptatif, sept îles, voix naturelle, espace parent, studio voix, histoires | étiquette `v1.0` = `8694fea` |
| 18 nov. | v1, correctif | le service worker de la v1 laisse passer `/v2/` ; sa CI devient « Vérifier » | `35873fe` (branche `v1`) |
| 18 nov. | Livraison 0 : cohabitation | Archipel 2 a son nom, son icône, son stockage ; `main` publie les deux | `7a42b06` ; `054a4fb` (`main`) |
| 18 nov. | Livraison 1 : fondations | polices embarquées, système de design, atelier d'illustration, personnages, île des Nombres, imagier, vitrine, cinq documents de conception | `3b553eb` à `b307b54` |
| 19 nov. | Livraison 2 : pilote | accueil sur la plage, carte, île des Nombres, cadre d'activité habité, nénuphars, fêtes | `212983e`, `ca23dd5`, `db7e2b5` |
| 19-20 nov. | Livraison 3 : généralisation | les sept îles dessinées, l'imagier à la place des emoji, visages, carnet, fin de séance, coin calme, espace parent | `e5a5f97` à `f45bc8c` |
| 20-24 nov. | Livraison 4 : animations | vol de Plume, jeux dessinés, décor vivant avec garde-fous | `52af971` à `b20a1a5` |
| 24-25 nov. | Livraison 4 bis | derniers dessins peints, derniers mots de l'imagier | `af697e5`, `87a291d` |
| 26 nov. | Lot A (retours de l'essai) | voix (consonnes finales, syllabes seules), points de progression, exercices vus gardés d'une séance à l'autre, poubelle, arrivée sur l'île | `63a1a54`, `7fb7938`, `7ac21db` |
| 1er déc. | Lot B | grand tri de 26 à 60 déchets, flotte ou coule de 21 à 37 objets, marché et goûter variés, vrais métiers, la décharge | `acac1ee` |
| 1er déc. | Lot C | théâtre de Pico : figurines en pied, sept personnages, six émotions | `c93d3b6` |
| 2 déc. | Lot D | volcan en coupe vivante que l'enfant manipule, marionnettes peintes, théâtre sans signes | `ad8afc8` |
| 2 déc. | Lots D bis et E | une scène au début et à la fin de chaque partie (volcan, goutte, déchets) | `e1756eb` |
| 8 déc. | Lot F, 1re partie | Lis et trouve de 29 à 97 mots, volcan enrichi, « Répondre après la question », voix | `2813ff0` |
| 8 déc. | Lot F, 2e partie | le théâtre de Pico animé | `f58acca` |
| 9 déc. | Livraison 5 : validation finale | données, hors-ligne et mises à jour, espace parent et confidentialité, accessibilité, performances, captures finales | `1d78678` |
| 9 déc. | Dossier de reprise | ce fichier, `scripts/e2e.sh`, corrections de documentation | `a8cdf6d`, `4abec45` |
| 17-18 déc. | Lot G (retours de l'essai) | la glace du volcan au doigt (zone élargie, réponse au doigt), « -le » dit en entier par la voix ; décision D21 | `2f207e4`, `25087eb` |
| 19 déc. | Livraison 6, lot 1 (1re partie) | la brique « doigt », les modèles des capitales et des chiffres et leur correction, la planche de tracé, la page cachée de l'essai du tracé, la cursive | `f1fb18c`, `807a834`, `2b9754d` |
| 22 déc. | Livraison 6, lot 1 (2e partie) | « J'écris avec Kiki » (Atelier) et « Les chiffres de Basile » (Nombres) : six niveaux chacun, leurs lieux dessinés, huit compétences, la voix | `d2cf86a` |
| 22 déc. | Correction et feuille de route | Plume disait « il » pour Kiki (elle) dans l'aide 2 du tracé ; le miroir refait inscrit au lot 5 (D37) ; la place des lettres à trancher (D36) | `3dd4c85` |
| 22 déc. | Les lettres sur l'île des Mots | « J'écris avec Kiki » (Atelier) devient « J'écris avec Mona » (Mots) : son tableau noir, l'hôte, sept clips (D36) | `0f027c5` |
| 22 déc. | Livraison 6, lot 2 | « Les sons de Mona » en vraie voix, le suivi son par son que le parent confirme, « Premiers pas » pour un enfant plus jeune, le studio voix par enfant | `7dd9343` |
| 23 déc. | Livraison 6, lot 3 | « Mon corps », chez Pico (les parties, le visage, la main, le pantin, les cinq sens, dedans et la digestion) ; l'île du Ciel, la huitième, chez Nova la chouette, et « Le voyage dans l'espace » | `0c40e53` |
| 23 déc. | Livraison 6, lot 4 | « L'horloge de Nova » (les aiguilles au doigt, pile, et demie, et quart, puis 14:35) et « Le calendrier de Nova » (les moments, la journée, les saisons, les jours, les mois, la date) | `0d6d510`, `d72e824` |
| 23 déc. | Livraison 6, lot 5 (1re partie) | « Le miroir de Kiki » refait (D37) : trouver ou dessiner la moitié qui manque, le reflet dans l'eau, une figure sur des points ; la feuille qui se plie ; le miroir libre passe dans « Dessine pas à pas » | `3f679a3` |
| 23-24 déc. | Livraison 6, lot 5 (2e partie) | « L'orchestre de Kiki » (D33) : 45 instruments et de vrais enregistrements, à trouver, à reconnaître derrière un rideau, à ranger ; les sons graves et aigus, forts et doux ; un concert à la fin ; la bulle de Plume ne se fait plus couvrir sur les îles | `84de0a3` |
| 24 déc. | Livraison 6, lot 6 (1re partie) | « Les casse-têtes de Rico » : ranger, ce qui va ensemble, l'intrus, la balance, les grilles, les enquêtes et la tour ; chaque sorte d'exercice garde sa place d'une partie à l'autre | `0cf8f3a` |
| 24 déc. | Livraison 6, lot 6 (2e partie) | « Les défis de Basile » : comparer deux paniers, la maison d'un nombre, ce que cache le chapeau, neuf petites histoires avec puis sans leurs objets, les doubles et les moitiés | `c025946` |
| 24 déc. | Après le lot 6, à la demande du propriétaire | chaque sorte d'exercice garde sa place aussi dans le théâtre, les déchets, la goutte, le volcan, flotte ou coule et les nénuphars | `f4a82d8` |
| 29 déc. | Livraison 6, lot 7 (1re partie), à la demande du propriétaire | la même règle sur les chants de Mona et sur « Lis et trouve » ; cinquante-deux nouvelles questions et vingt-quatre sauts de 2 en 2 dans les sept sortes qui en avaient trop peu | `5dbdc39` |
| 29 déc. | Livraison 6, lot 7 (2e partie) | « Les métiers d'Octave » : trente-trois métiers, en femme et en homme ; leurs outils, leurs lieux, leurs véhicules ; l'intrus, les chapeaux ; dans l'ordre ; qui appeler, et composer 15, 17, 18 ou 112 sur un téléphone pour de faux | `cfbc8d1` |
| 29-30 déc. | Livraison 6, validation finale, avec cinq retours du propriétaire | un bouton pour recommencer un tracé ; l'ordre des traits revu avec la planche de l'Éducation nationale ; les dessins attendent les deux yeux, et le nez et la bouche dans n'importe quel ordre ; plus d'objets à trier ; plus aucune phrase sans sa voix (les drapeaux, puis toute l'appli) ; tout rejoué, une relecture indépendante en deux passages | `32c2ff6` |
| 30 déc. | Une autre voix pour Plume : les outils de l'essai (D42) | un deuxième moteur pour la voix (Google Cloud) à côté de Supertonic, un compteur qui tient les 0 €, un banc d'écoute à l'aveugle ; rien d'envoyé à Google, rien ne change dans l'appli | le commit qui suit `32c2ff6` |
| 31 déc. 2026 | La nouvelle voix de Plume (D42) | Google Cloud, Chirp 3 HD « Sulafat », choisie deux fois à l'aveugle : tout le pack refait (540 491 caractères, dans le gratuit du mois), chaque prise jugée par deux oreilles de machine et à son rythme, un ronflement inaudible enlevé | le commit qui change `public/voix/` |

Presque toutes ces livraisons sont passées par une relecture indépendante (section 10), dont les constats ont été
corrigés : voir leurs commits, et le README pour la livraison 5. Pas de trace écrite pour le lot C.

---

## 3. Architecture et environnement

### 3.1 Technique

- **TypeScript**, sans framework, **sans aucune dépendance d'exécution** [décision]. Dépendances de développement
  seulement : `@happy-dom/global-registrator` (DOM simulé des tests) et `axe-core` (tests d'accessibilité).
- **Bun 1.4.4** construit (`scripts/build.ts`) et lance les tests unitaires ; **TypeScript 7.0.2** vérifie les types.
- **Construction** : `src/main.ts` → un seul fichier `dist/index.html` (IIFE minifié, environ 1 Mo), plus `dist/sw.js`,
  le manifeste, les icônes, et les dossiers copiés de `public/` : `voix/` (pack de voix), `illustrations/`, `imagier/`,
  `polices/`. Les noms des fichiers de voix et les adresses des images et polices portent une empreinte de leur contenu.
- **`dist/` est committé** avec le code [décision] ; la CI vérifie qu'il est identique à ce que produit la construction.
- **Service worker** (`src/sw.js`) : la page de l'appli est servie « réseau d'abord » (copie gardée si le réseau échoue) ;
  voix, images et polices « copie gardée d'abord », dans trois caches fixes (`archipel2-voix`, `archipel2-images`,
  `archipel2-polices`). À l'installation, il met en cache l'appli, les polices latines, la voix et les images (si la voix ou
  les images échouent, elles se gardent au fil de l'usage ; les autres polices, au premier usage) ; à l'activation, il
  efface les caches `archipel2-` d'une autre version et les fichiers que la nouvelle version n'utilise plus. La version
  du cache (`archipel2-‹empreinte›`) vient de l'empreinte de `index.html`.
- **Réseau** : la seule sortie est la demande d'une histoire sur mesure, vers `https://api.anthropic.com/v1/messages`
  (modèle `claude-sonnet-5-5`, `max_tokens` 1200), avec la clé du parent dans l'en-tête, sans prénom ni âge.
  `tests/e2e/parent.py` vérifie qu'aucune autre adresse n'est appelée.

### 3.2 Organisation du code

Le tableau complet est dans le README (« Organisation du code »). Repères :

| Où | Quoi |
| --- | --- |
| `src/main.ts`, `src/app.ts`, `src/nav.ts` | démarrage, état de l'appli, navigation, séance, garde des doubles appuis |
| `src/core.ts` | moteur pédagogique pur (sans DOM, testé) : compétences, modèle de l'enfant, escalier, missions |
| `src/host.ts` | l'hôte commun des activités : consignes, indices, preuves, escalier, scènes de début et de fin, fêtes |
| `src/activities/*.ts` | une activité par fichier, toutes sur le contrat `ActivityModule` ; `*_art.ts` et `*_scene.ts` pour les dessins et les scènes |
| `src/screens/*.ts` | écrans de l'enfant et espace parent (`parent.ts`) ; styles dans `styles.ts` à `styles4.ts` |
| `src/services.ts` | stockage, modèle de données, voix (pack naturel et voix de l'appareil), sons |
| `src/voix.ts` | partie texte de la voix (sans DOM) : mots, prénoms retirés, plan de lecture en clips |
| `src/identite.ts` | toutes les clés de stockage et noms de caches de la v2 |
| `src/design/` | jetons (`jetons.ts`), composants, dessins, marionnettes |
| `src/iles.ts`, `src/fete.ts`, `src/stories.ts`, `src/vitrine.ts` | îles extensibles, fêtes, histoires sur mesure, vitrine |
| `src/traces.ts`, `src/doigt.ts` | modèles des capitales et des chiffres et correction d'un tracé (sans DOM, testé) ; brique « doigt » (un seul doigt suivi) |
| `src/cursive.ts` | les 26 minuscules cursives et le é, l'assemblage d'un mot, la pose sur la planche (sans DOM, testé) |
| `src/screens/planche.ts`, `src/screens/essai_trace.ts` | planche de tracé (modèle, guide, démonstration, écriture libre) ; page cachée de l'essai du tracé (`#essai-trace`) |
| `src/activities/trace_commun.ts`, `ecrire.ts`, `chiffres.ts` | le tracé dans une activité (démonstration, retours, essais, aides) ; « J'écris avec Mona » ; « Les chiffres de Basile » |
| `src/sons.ts`, `src/activities/sons.ts`, `voix/sons/` | les sons des lettres : mots repères, mots à composer, suivi son par son (sans DOM, testé) ; « Les sons de Mona » ; les enregistrements |
| `src/parcours.ts` | « Explorateur » et « Premiers pas » : activités ouvertes, niveaux, nombre de réponses, durée (sans DOM, testé) |
| `src/carte.ts` | les huit îles de la carte : leur place en paysage et en portrait, leur hôte, leur nom |
| `src/corps.ts`, `src/activities/corps.ts`, `corps_scene.ts` | « Mon corps » : contenus (sans DOM, testé) ; exercices ; dessins, pantin, pomme, gym |
| `src/espace.ts`, `src/activities/espace.ts`, `espace_scene.ts` | « Le voyage dans l'espace » : planètes, ciel, questions, places et tailles des astres (sans DOM, testé) ; exercices ; scènes, visite, compte à rebours |
| `src/temps.ts`, `src/activities/horloge.ts`, `horloge_scene.ts` | « L'horloge de Nova » : l'heure en mots et en chiffres, les heures demandées, leurs leurres (sans DOM, testé) ; exercices ; horloge et réveil à régler, tour d'aiguille, découverte, coucou |
| `src/calendrier.ts`, `src/activities/calendrier.ts`, `calendrier_scene.ts` | « Le calendrier de Nova » : moments, saisons, jours, mois, page du mois (sans DOM, testé) ; exercices ; train, arbre, roue de l'année |
| `src/miroir.ts`, `src/miroir_formes.ts` (généré), `src/activities/miroir.ts`, `miroir_scene.ts` | « Le miroir de Kiki » : moitiés, reflets, figures sur des points, l'erreur classique reconnue (sans DOM, testé) ; les bords des images ; exercices ; planche, pli de la feuille, scènes |
| `src/orchestre.ts`, `src/activities/orchestre.ts`, `orchestre_scene.ts` | « L'orchestre de Kiki » : les 45 instruments et leur rang, leurs gestes, leurs familles, ce qui se confond (sans DOM, testé) ; exercices ; kiosque, parade, rencontre, concert |
| `src/musique.ts`, `public/musique/` | un son écrit dans une phrase (« ♪violon♪ »), que la voix laisse jouer à sa place (sans DOM, testé) ; les 90 sons et leur source |
| `src/cassetetes.ts`, `src/activities/cassetetes.ts`, `cassetetes_scene.ts` | « Les casse-têtes de Rico » : les choses et leurs familles, les duos, les poids, les grilles et les enquêtes à une seule solution, la tour (sans DOM, testé) ; exercices ; étagère, balance, grille, fiches d'indices, tour, coffre |
| `src/defis.ts`, `src/activities/defis.ts`, `defis_scene.ts` | « Les défis de Basile » : les paniers, les façons de faire un nombre, les histoires et leurs nombres (sans DOM, testé) ; exercices ; paniers et assiettes où l'on glisse des fruits (`bacs`), maison, chapeau, coccinelle, tableau d'une histoire, visite, cueillette |
| `src/metiers.ts`, `src/activities/metiers.ts`, `metiers_scene.ts`, `metiers_art.ts` | « Les métiers d'Octave » : les métiers, leurs outils, leurs lieux, leurs véhicules, les histoires à ranger, les secours et les bons réflexes, et ce qui se défend (sans DOM, testé) ; exercices ; cartes, frise, téléphone pour de faux, chapeaux ; dessins |
| `src/activities/poser.ts` | poser une pièce à sa place, au doigt, en deux touchers, au clavier ou avec VoiceOver (grille, tour, étagère, coffre, outils à rendre, histoire à ranger) |
| `src/activities/etats.ts` | l'état d'un exercice à l'écran et les gestes d'aide sur des cartes (écarter, éclairer, ramener), communs aux activités des lots 4 à 7 |
| `src/zones.ts` | les zones à toucher d'un dessin : quelle partie le doigt a voulue (sans DOM, testé) ; Mon corps et l'espace |
| `src/activities/voix_haute.ts` | « répondre tout haut » : le silence, les réponses qui parlent, « Dit tout seul » (sons de Mona, Mon corps, planètes, l'heure) |
| `src/illustrations.ts`, `src/imagier.ts`, `src/art_static.ts` | **générés** : ne pas modifier à la main |
| `scripts/voix/`, `voix/` | pipeline de la voix et ses listes |
| `scripts/illustration/` | atelier d'illustration (Python) |
| `tests/*.test.ts`, `tests/e2e/*.py` | tests unitaires (Bun) et parcours de bout en bout (Playwright + Chrome) |

Pour ajouter une activité : README, fin de la section « Organisation du code ».
Les tests lisent des repères dans le DOM (`data-t`, `data-n`, `aria-label`) et des crochets de test
(`window.__archipelTest` : graine du hasard, nombre d'exercices d'une partie, scène du théâtre ou fête imposée, intrus
du volcan imposés, exercices de l'écriture, des chiffres, des sons, du corps, de l'espace, de l'horloge, du calendrier, du miroir, de l'orchestre,
des casse-têtes, des défis et des métiers imposés (`ecrire`, `chiffres`, `sons`, `corps`, `espace`, `horloge`, `calendrier`, `miroir`, `orchestre`, `cassetetes`, `defis`, `metiers`), jour et heure imposés au
calendrier (`maintenant`), lieu que Plume conseille sur une île (`conseil`), durée des sons d'instruments (`dureeSon` ; ce qui a
joué est noté dans `sons` et `concert`), scènes et fêtes activées,
réponse d'histoire simulée, suivi du dessin ; `window.__archipelVoix`).
Ils font partie du contrat : ne pas les retirer.

### 3.3 Branches, CI et publication

- `v1` : figée. `v2` : tout le travail se fait ici. `main` : publication seulement (workflow, `scripts/assembler.sh`,
  `tests/cohabitation.py`) [décision].
- `compteur-google` : les caractères envoyés à Google pour la voix (D42), tenus par `scripts/voix/compteur.py`. Aucun code. À ne jamais
  effacer, fusionner ni modifier à la main.
- Chaque envoi sur `v1` ou `v2` lance « Vérifier » (`.github/workflows/verifier.yml`) : `bun install --frozen-lockfile`,
  `bun test`, `npx -p typescript@7.0.2 tsc --noEmit -p .`, `bun run build`, puis `git diff --exit-code -- dist`.
- Quand « Vérifier » réussit, « Publier Archipel » (sur `main`) reconstruit les deux branches, vérifie leur `dist/`,
  assemble le site (v1 à la racine, v2 dans `v2/`) et le publie sur GitHub Pages. GitHub garde l'ancienne version tant
  que la nouvelle n'a pas réussi.

### 3.4 Données sur l'appareil

Clés (`src/identite.ts`) : `archipel2.donnees` (tout le modèle), `archipel2.voix` (enregistrements du studio voix,
communs), `archipel2.voix.‹profil›` (ceux d'un seul enfant, qui passent avant ; effacés avec son profil),
`archipel2.cleapi` (clé API du parent), `archipel2.dessins.‹profil›` (dessins), `archipel2.copie` (date de la dernière
sauvegarde copiée). `archipel.v1` : lecture seule.

Modèle (`src/services.ts`) : `AppData { version: 1, pin, settings, profiles, activeId }`. Réglages : durée de séance
(12 min), mode accompagné (astuces pour l'adulte), voix (`naturelle` ou `appareil`), débit (0,9), séances par semaine (3),
couleurs des poubelles du grand tri. Profil : prénom, âge en mois, couleur, sons connus (`knownK`), compétences,
escaliers, statistiques des drapeaux, journal des réponses, gommettes, séances, objectifs, fin du repos, grand départ
fait, compagnon (`avatar`), histoires, drapeau de son île, exercices et objets déjà vus (`vus`), îles présentées le jour
même, « Répondre après la question » (`attendreConsigne`), le suivi des sons (`sons` : pour chacun, quand il a été
présenté, montré, retrouvé, ses jours réussis), le parcours (`parcours: "premiers"`, absent pour « Explorateur ») et sa
propre durée de séance (`minutes`) ; les trois derniers sont facultatifs.
`normalize()` répare une sauvegarde abîmée (garde ce qui a la bonne forme) ; `tests/validation-finale.test.ts` le vérifie.

Sauvegarde (espace parent › Données) : le texte JSON de `archipel2.donnees`, à copier (dans Notes, par exemple) et à
recoller pour restaurer. Elle contient le code parent ; jamais la clé API, les dessins ni le studio voix. Au premier
lancement, « J'ai une sauvegarde » restaure directement. Avant de remplacer, l'appli compare les dates de dernière
séance et met en garde si l'appareil est plus récent. « Tout effacer » efface toutes les clés `archipel2.`, jamais la v1.

### 3.5 Environnement de développement

Versions utilisées : Bun 1.4.4 (comme la CI), TypeScript 7.0.2, Python 3 avec Playwright 1.63 et Chrome for Testing 153 ;
pour la voix, sherpa-onnx 1.13.8 et ffmpeg ; pour les illustrations, numpy 2.5.3, OpenCV 5.0.0 et Pillow 12.3.0 (avec
ces versions, les mêmes images octet pour octet : `scripts/illustration/LISEZMOI.md`).

Installer, dans un environnement neuf :

- Bun 1.4.4, puis `bun install --frozen-lockfile` ; TypeScript par `npx -p typescript@7.0.2` (ou installé globalement).
- Parcours de bout en bout : `pip install playwright` et un Chrome récent. Les parcours ouvrent `/usr/bin/google-chrome`,
  ou le Chrome que donne la variable `CHROME`.
- Voix : `bash scripts/voix/installer.sh` (sherpa-onnx 1.13.8, ffmpeg et les deux modèles nommés en tête de
  `scripts/voix/generer.py`, pris dans les versions publiées de sherpa-onnx sur GitHub ; 2 minutes, relançable). Modèles et cache
  des clips sont dans `/home/claude/voix/` (variables `VOIX_MODELES` et `VOIX_CACHE` pour un autre endroit) ; `finales.py` reprend
  les mêmes réglages. La voix de Plume (D42), elle, ne se fabrique que dans une session Claude Code ouverte dans l'environnement
  « Archipel » : `docs/voix-google.md`. Celle d'avant, partout : `VOIX_MOTEUR=supertonic`.
- Illustrations : `pip install "numpy==2.5.3" "opencv-python-headless==5.0.0.*" "pillow==12.3.0" playwright`, et Chrome.

Dans l'environnement cloud de Claude (constaté pendant le projet) : le site publié n'est pas joignable (le proxy le
refuse), on vérifie donc la publication par les journaux de la CI ; `gh` en GraphQL est bloqué, mais `gh api` (REST),
`gh run list` et `gh run view` marchent ; Hugging Face est bloqué (d'où les modèles pris sur GitHub).

---

## 4. Historique des décisions

Statut : **figée** = ne pas remettre en cause sans l'accord du propriétaire ; **active** = en vigueur, discutable s'il
y a une bonne raison ; **proposée** = pas encore tranchée.

| N° | Décision | Alternatives écartées | Pourquoi | Conséquences | Statut |
| --- | --- | --- | --- | --- | --- |
| D1 | Appli web installable, un seul fichier, hors ligne, sur iPad | non documentées ici (voir la proposition de la v1) | [hypothèse sur le pourquoi : ni magasin d'applis ni compte, distribution gratuite] | service worker, tout est embarqué | figée |
| D2 | Aucune dépendance d'exécution, pas de framework | bibliothèques d'interface | règle 1 du propriétaire | tout est écrit à la main (`src/ui.ts`) | figée |
| D3 | Données seulement sur l'appareil ; sauvegarde par texte à copier | compte, synchronisation en ligne | aucune donnée de l'enfant envoyée | sauvegarde manuelle ; sur l'iPad, chaque icône a son stockage [hypothèse, section 8.2] | figée |
| D4 | Voix naturelle enregistrée à l'avance (Supertonic 3, style F1, vitesse 0,9), voix de l'appareil en secours | Kokoro v1.0, Piper (« siwis », « upmc ») : moins nets en français ; voix de l'iPad seule | le propriétaire a choisi cette voix parmi trois essais [constaté] ; hors ligne | chaque phrase nouvelle demande de refaire le pack | la voix : remplacée par D42 ; le reste : figé |
| D5 | Le prénom n'est jamais dit par la voix naturelle, seulement affiché ; pour l'entendre, le parent l'enregistre dans le studio voix | enregistrer le prénom dans le pack | règle 2 : le pack est public | `elideName()` retire tous les prénoms des profils de ce que dit la voix | figée |
| D6 | Histoires sur mesure par l'API Claude, avec la clé du parent, sans prénom ni âge | — | choix du propriétaire [constaté] ; seule exception réseau | clé gardée sur l'appareil ; les histoires sont lues par la voix de l'appareil | figée |
| D7 | Refaire l'appli à côté de la v1 (même site, stockage séparé) | remplacer la v1 sur place | le propriétaire veut garder les deux applis utilisables [constaté] ; ne perdre ni progrès ni icône, pouvoir revenir | préfixes `archipel2`, branche `main` de publication, test de cohabitation | figée |
| D8 | Point de départ : étiquette `v1.0` sur `8694fea` | — | revenir en arrière à tout moment | `v1.0` posée sur GitHub | figée |
| D9 | `main` publie ; `dist/` committé et vérifié par la CI | publier depuis `v2` | GitHub Pages ne publie que depuis la branche principale, d'où part aussi le workflow lancé par un autre | toujours construire avant de committer | figée |
| D10 | Finition « album illustré », par un atelier d'illustration au rendu déterministe | les premières pistes visuelles, géométriques, refusées par le propriétaire ; emoji du système (v1) | le propriétaire veut une qualité proche de Khan Academy Kids et de Montessori Preschool, avec des illustrations stables et cohérentes [constaté ; plan de refonte, et références dans `identite-visuelle.md`] | toutes les images sortent de `scripts/illustration/` | figée |
| D11 | Imagier sur une base libre, Fluent Emoji (licence MIT), restylée par l'atelier | — | des images stables, faites avec les meilleurs moyens disponibles [constaté ; plan de refonte] | licence jointe dans `public/imagier/` | figée |
| D12 | Fêtes : les scènes gardées et redessinées, l'hôte qui réagit, un message d'une seule couleur, une grande scène finale | le message multicolore de la v1 | choix du propriétaire dans le plan de refonte [constaté] | `src/fete.ts` | figée |
| D13 | iPad de référence : iPad Pro 11 (1194 × 834 en paysage ; 1210 × 834 pour les modèles M4, vérifié aussi) | — | l'appareil de l'enfant | dessins faits pour ce format ; portrait aussi vérifié | figée |
| D14 | Îles extensibles : un décor de base, six emplacements, un lieu par activité, des quartiers au-delà | — | pouvoir ajouter des activités | voir `systeme-de-design.md` | active |
| D15 | Décor vivant avec garde-fous ; le guide est l'élément le plus calme de l'écran | — | le propriétaire veut un monde vivant (vagues, fumée, oiseaux…) et trouvait distrayant le battement d'ailes rapide de Plume [constaté] | rien ne bouge pendant que Plume parle ; « Réduire les animations » fige tout | active |
| D16 | Séances courtes (12 min), soleil qui avance, défi hors écran, une heure de repos après une séance complète (code parent pour relancer) | — | [hypothèse sur le pourquoi : limiter le temps d'écran] | `app.ts`, `child.ts` | active |
| D17 | Animations par marionnettes peintes jouées dans l'appli (lot D), pas de fichiers vidéo | vidéos | [hypothèse sur le pourquoi : même finition, hors ligne, léger, réagit au doigt] | `src/design/marionnette.ts` | active |
| D18 | « Répondre après la question » : réglage par enfant, désactivé par défaut (lot F) | toujours actif | demande du propriétaire après un essai [constaté] | réponses pâles et sans effet pendant la question | active |
| D19 | Exceptions voulues aux règles de design : zoom à deux doigts bloqué (`user-scalable=no` ; le Zoom de l'iPad marche) ; un mot court d'une histoire garde sa largeur (moins de 78 px de large, 85 px de haut) | — | un enfant qui zoome par accident ne sait pas revenir ; espacement régulier pour un lecteur débutant | documentées dans le README (« Validation finale ») | active |
| D20 | v1 après la livraison 5 : reste en ligne, figée ; sur l'iPad, reprendre les progrès dans Archipel 2, garder une copie de la sauvegarde, ressaisir la clé des histoires, réenregistrer le studio voix, puis retirer l'icône de la v1 après quelques semaines | — | — | rien à coder | **proposée** |
| D21 | Lot G : dans la question de l'intrus du volcan, la zone de l'intrus (son dessin et la marge d'un doigt) passe avant les parties qu'elle recouvre ; ce qui reste à toucher du cratère sous la glace et le chocolat fait 13 à 16 points (24 à 27 avant), exception à la règle des 78 points | une marge plus petite du côté des parties ; une glace et un chocolat plus grands ou ailleurs | ces parties sont de mauvaises réponses ; la glace, au bord du cratère, doit répondre à un doigt d'enfant un peu à côté | README, « Retours de l'essai, lot G » ; au clavier, chaque partie reste un bouton | active (exception voulue, décidée par le propriétaire le 18 déc. 2026) |
| D22 | Livraison 6 : une île du Ciel (nouvel hôte, carte redessinée, huit îles) pour l'espace et le temps ; les métiers sur l'île des Découvertes ; les autres activités nouvelles sur des places libres | tout sur des places libres ; l'espace au Port ; un deuxième quartier des Découvertes | choix du propriétaire, plan de la livraison 6 (19 déc. 2026) ; nom de l'île : « île du Ciel » | fait au lot 3 : la carte à huit îles (`src/carte.ts`), Nova la chouette ; le temps au lot 4, sur la même île | active |
| D23 | Sons des lettres en vraie voix : la comédienne du corpus SIWIS (licence CC BY 4.0), sons découpés dans de vrais mots puis tenus ; les 26 sons validés à l'écoute ; p, t, d, b, c, g avec un petit e | sons fabriqués par synthèse (refusés à l'écoute : « pas du tout au niveau des attentes ») ; la voix du parent ; une voix payante | le propriétaire a validé l'essai à l'écoute [constaté] | fait au lot 2 (`voix/sons/`, `son()` de `src/voix.ts`) ; crédit dans le README (Licences) et dans l'espace parent | active |
| D24 | Sons connus : l'appli propose d'avancer d'un son, le parent confirme ; il décidera après l'essai si elle avance seule | avance automatique dès le début | choix du propriétaire | fait au lot 2 (`src/sons.ts`) ; la règle « semble acquis » (section 5) est une proposition, à juger sur un vrai enfant [hypothèse] | active |
| D25 | Alphabet : les 26 sons actuels ; eu, è, au, gn plus tard, à la fin de l'ordre | les ajouter tout de suite | choix du propriétaire | le z est enregistré, pas encore enseigné | active |
| D26 | Écriture : les capitales, puis la cursive, toutes deux au lot 1 (« J'écris avec Mona », Kiki à l'origine : capitales aux niveaux 1 à 4, cursive aux niveaux 5 et 6) ; le sens des traits est montré pour les capitales et les chiffres (un trait à l'envers passe, Kiki remontre le geste), compté pour la cursive | compter le sens partout ; la cursive au lot 7 | choix du propriétaire ; la cursive avancée au lot 1 le 19 déc. (« Lot 1 ») | `src/traces.ts` mesure le sens de chaque trait | active |
| D27 | Chiffres : le 1 avec son petit trait de départ, le 7 sans barre ; le zéro au niveau 5 | le 7 barré | choix du propriétaire | modèles de `src/traces.ts` | active |
| D28 | Horloge : heures pile, demi-heures, puis quarts d'heure à un niveau plus haut ; but : lire l'heure numérique hh:mm | s'arrêter aux heures pile | choix du propriétaire | fait au lot 4 (`src/temps.ts`) : pile aux niveaux 1 à 3, l'heure en chiffres dès le niveau 3 (08:00), et demie au 4, les quarts au 5, l'heure de l'iPad (14:35) au 6 | active |
| D29 | Planètes : Pluton est une planète naine, dite au niveau 5 | la taire | choix du propriétaire | fait au lot 3 (`src/espace.ts`) ; jamais dite « la plus lointaine » : elle passe parfois plus près du Soleil que Neptune | active |
| D30 | Corps : « dedans » au palier 3, sans maladies, organes intimes ni nombre d'os, avec plus de détail sur la digestion (estomac, foie, intestins, rectum) | — | choix du propriétaire | fait au lot 3 (`src/corps.ts`) ; les faits et leurs sources sont dans le README | active |
| D31 | Métiers : autant de femmes que d'hommes ; les numéros d'urgence 15, 17, 18 et 112 au niveau 6 | — | choix du propriétaire | lot 7 | active |
| D32 | Un enfant plus jeune (3-4 ans) : « Premiers pas », séance de 8 minutes, ses propres enregistrements du studio voix en plus des communs | — | choix du propriétaire | fait au lot 2 (`src/parcours.ts`) | active |
| D33 | Orchestre : 30 instruments ou plus, par niveaux, « des plus connus aux plus difficiles à reconnaître » | 12 instruments | le propriétaire veut aller au-delà des douze instruments courants, déjà reconnus [constaté] | fait au lot 5 (`src/orchestre.ts`) : 45 instruments, chacun avec un son libre ; les sons et la liste validés à l'écoute par le propriétaire (23 déc. 2026 : « Ça va pour moi tous les sons et le choix des instruments ») | active |
| D34 | « Les réponses suivent le doigt » (lot G) reste à la glace du volcan : les anciennes activités ne changent pas, les nouvelles répondent comme elles (le tracé, lui, suit le doigt par nature) | un lot H qui l'étend à toutes les activités | réponse du propriétaire le 19 déc. 2026 : « change rien finalement » | — | active |
| D35 | Ordre des lots de la livraison 6 : 1 le tracé (capitales, chiffres, cursive), 2 les sons, 3 le corps et l'espace (île du Ciel), 4 le temps, 5 l'orchestre, 6 raisonner, 7 les métiers, puis la validation finale | la cursive au lot 7 | le tracé sert aux deux enfants et aux sons de Mona ; la cursive avancée par le propriétaire le 19 déc. | chaque lot utilisable seul | active |
| D36 | Chaque activité vit sur l'île de sa matière, avec l'hôte de cette île : « J'écris » passe de l'Atelier à l'île des Mots, avec Mona à la place de Kiki ; « Les chiffres de Basile » étaient déjà sur l'île des Nombres | les deux à l'Atelier (deux exercices de chiffres sur trois font compter) ; laisser comme au lot 1 | question du propriétaire le 22 déc. 2026, puis « Oui go » ; dans `DOMAINS` (`src/core.ts`), chaque matière a son île, et 18 activités sur 19 la suivaient déjà ; l'espace parent range l'écriture dans « Lecture » ; au lot 2, Mona fait entendre et tracer les mêmes lettres | un test (`tests/iles.test.ts`) refuse une activité hors de l'île de sa matière, sauf exception écrite ; après le lot 2, l'île des Mots est pleine (6 sur 6) ; « Mon corps » est rangé dans la matière « Cœur », qui s'appelle maintenant « Cœur et corps » (lot 3) ; l'île du Ciel demande sa matière | active |
| D37 | Le miroir de Kiki refait : l'appli montre la moitié d'une image, l'enfant dessine l'autre moitié, par niveaux ; le miroir libre d'aujourd'hui reste, sans note | garder seulement le dessin libre | demande du propriétaire le 22 déc. 2026 (rendre l'exercice plus instructif) ; il a laissé à Claude le choix du lot et l'amélioration de l'idée | fait au lot 5 (`src/miroir.ts`) : six niveaux (section 5) ; le miroir libre est la première carte de « Dessine pas à pas » | active |
| D38 | Le mot repère du son de J est « jambe » | « jus » (la voix dit « jeu ») ; « judo » | proposé au lot 2, validé par le propriétaire le 22 déc. 2026 (« Oui ok pour jambe ») | `REPERES` de `src/sons.ts` | active |
| D39 | L'ordre et le sens des traits suivent la planche de l'Éducation nationale (DGESCO, 2013, p. 21) : le N, le M, le V, le W et le Z sans lever le doigt aux coins, les deux obliques du K d'un seul geste | l'ordre du lot 1 (un trait droit descend toujours, le doigt se lève à chaque coin) | demande du propriétaire le 29 déc. 2026 (« je trouve par exemple contreintuitif l'ordre d'écriture de N ») | là où l'école montre plusieurs façons, le choix du lot 1 reste (A, E, H ; le 5 garde son chapeau à la fin, la planche met la barre d'abord) [proposition] ; l'ordre reste montré, jamais exigé (D26) | active |
| D40 | Un bouton « Recommencer » près de la planche où l'on trace (à côté en paysage, dessous en portrait) : la feuille redevient blanche et l'hôte remontre ; ni une erreur, ni une aide | s'en tenir à la feuille qui s'efface après un essai raté | demande du propriétaire le 29 déc. 2026 | `src/activities/trace_commun.ts` ; « J'écris avec Mona », « Les chiffres de Basile », la leçon des sons | active |
| D41 | Plus d'objets à trier : de quatre à sept déchets au grand tri, six emballages sur le tapis du centre de tri | trois à cinq, et quatre | demande du propriétaire le 29 déc. 2026 | une partie montre plus de la moitié des soixante déchets : ils reviennent plus vite d'une partie à l'autre ; si l'enfant s'en lasse, en dessiner de nouveaux | active |
| D42 | La voix de Plume : Google Cloud, Chirp 3 HD « Sulafat », débit 0,96, choisie deux fois à l'aveugle. À 0 € : seulement le gratuit de chaque mois, 90 % au plus. Banc d'écoute à l'aveugle d'abord ; tout le pack d'un coup ensuite. Fabrication dans une session Claude Code, environnement « Archipel », dont la clé est limitée à Text-to-Speech et jamais visible | rester à Supertonic sans comparer ; GitHub Actions sans clé (secours) ; la clé dans une conversation (elle y resterait) ; le PC du propriétaire ; la coupure automatique de la facturation (elle agit trop tard) | demande du propriétaire le 30 déc. 2026, qui lève D4 pour l'essai | `docs/voix-google.md` ; le compteur de caractères vit sur sa propre branche de GitHub, `compteur-google`, à ne jamais effacer ; Chirp 3 HD Sulafat est choisie, après deux écoutes à l'aveugle ; la question de licence (IA générative et mineurs) reste à poser à Google ; remplace D4 pour la voix, depuis le 31 déc. 2026 | active |

---

## 5. Règles métier

Moteur pédagogique (`src/core.ts`, testé par `tests/core.test.ts`) :

- Chaque compétence a un niveau estimé `theta` (borné de -4 à 5), mis à jour à chaque réponse comme un classement Elo :
  pas `k = max(0,25 ; 0,9 / (1 + 0,12 n))` ; une réussite compte moins quand elle a demandé de l'aide (`HINT_WEIGHT` =
  1 ; 0,7 ; 0,5 ; 0,3 ; 0,15 selon le nombre d'indices), une erreur compte toujours en entier.
- Maîtrise : nouveau, découverte, en cours (probabilité ≥ 0,5), acquise (≥ 0,85 et au moins 5 réponses), consolidée
  (acquise, sous au moins deux formes d'exercice, avec une réussite différée).
- Révisions espacées : 1, 3, 7, 14, 30 jours (`INTERVALS`).
- Escalier de chaque activité : deux réussites sans aide → niveau au-dessus ; deux erreurs du premier coup → niveau en
  dessous.
- Missions (`suggestMissions`) : révisions dues, compétences à la frontière (probabilité entre 0,3 et 0,85), équilibre
  des domaines, objectifs du parent, un peu de hasard ; la carte en propose au plus deux, sur deux îles différentes.

Sons des lettres (`src/sons.ts`, lot 2 de la livraison 6) :

- Trois sons à apprendre à la fois, dans l'ordre de `content.ts`. Une leçon (jamais notée) présente chacun une seule fois ;
  un son jamais présenté n'apparaît dans aucun exercice.
- « Semble acquis » : deux jours réussis. Un jour est réussi quand le son est montré (« Montre-moi… » ou la chasse) et
  retrouvé (« Qu'est-ce que c'est ? »), sans aide, sans une erreur sur ce son ce jour-là. Une erreur efface le dernier
  jour réussi ; une aide sans erreur ne compte ni pour ni contre.
- Un son qui semble acquis laisse la place au suivant dans l'activité. Il n'entre dans les sons connus (`knownK`), qui
  décident des mots de « Lis et trouve » et des histoires, que si le parent répond « Ajouter » ; un son à la fois.
- On fait entendre le son, jamais le nom de la lettre ; le son montré à l'écran est toujours une lettre, jamais « ⟨m⟩ ».

Parcours (`src/parcours.ts`) :

- « Explorateur » par défaut ; « Premiers pas » proposé à la création avant 4 ans, jamais imposé. En changer n'efface
  rien : un niveau plus haut gagné dans l'autre parcours est gardé.
- « Premiers pas » : les activités et leurs niveaux maximum sont dans `PREMIERS_PAS` ; deux réponses, puis trois au plus
  après six réponses ; séance de 8 minutes ; « Répondre après la question » activé.

Le temps (`src/temps.ts`, `src/calendrier.ts`, lot 4 de la livraison 6) :

- Une heure s'écrit partout « hh:mm », avec son zéro de devant, comme sur l'iPad ; ce zéro ne se dit pas. Sur une horloge à
  aiguilles, on dit « et quart », « et demie », « moins le quart » ; en chiffres, « quatorze heures trente-cinq ».
- « Aujourd'hui », « hier », « demain » et la page du mois sont toujours les vrais, lus sur l'horloge de l'iPad au moment où
  la question est posée (l'exercice garde ce jour, même si minuit passe).
- Un mois où la saison change (mars, juin, septembre, décembre) n'est jamais demandé avec sa saison ; le grand arbre de
  la fin de partie commence par la saison du jour (celle qui arrive, les deux ou trois jours où elle change).
- Saisons et fêtes : France métropolitaine (l'astuce parent le dit).

Le miroir (`src/miroir.ts`, lot 5 de la livraison 6) :

- La bonne moitié est toujours la moitié donnée, retournée, même si l'image d'origine a un petit détail d'un seul côté.
  Jamais de lettre ni de chiffre retourné. L'image, le modèle, les repères et l'encre ont le même cadre (`cadreDe`).
- Une erreur n'est nommée (« dans le même sens », « à l'endroit », « de l'autre côté ») que si elle se voit : le bord faux
  s'écarte du bon d'au moins 3,8 unités en moyenne, et le dessin lui ressemble nettement plus qu'au bon.
- Ne comptent jamais comme une erreur : l'encre sur la moitié peinte, celle qui longe le miroir, un petit rond sur place,
  un trait en plusieurs morceaux. Un trait loin du bord s'efface ; trois de suite font un essai.
- Sans les petits points (niveaux 3, 4 et 6), un simple demi-rond ne passe pas pour une image qui n'est pas ronde.
- Sur les points : à moins d'un demi-carreau de la ligne, c'est juste ; un trait surtout faux ne fait rien gagner ; un
  mauvais compte est d'abord dit, et compté la deuxième fois de suite.

L'orchestre (`src/orchestre.ts`, lot 5 de la livraison 6) :

- Quatre rangs, du plus connu au plus rare (10, 12, 11 et 12 instruments) : une estimation [proposition], à régler avec l'enfant
  (`rang`). Le premier se voit et s'écoute dès le niveau 1 ; les autres se voient et se nomment à un niveau, puis se
  reconnaissent à l'oreille au suivant. Une réponse fausse n'est pas plus rare que la bonne, sauf un piège, et les trois d'une
  famille quand on cherche l'intrus.
- Un instrument des rangs 2 à 4 se présente avant sa première question (parade ou rencontre) ; la date en est gardée dans la
  mémoire des objets du profil (`vus["orchestre:objets"]`, clés « +violon »). Dans la parade, il ne compte comme écouté que si son
  son a joué jusqu'au bout, ou neuf dixièmes de seconde au moins.
- À l'oreille, une seule réponse se défend. `timbre` dit ce qui sonne pareil : deux instruments du même timbre ne sont face à face
  que s'ils sont dans la liste des pièges (`PIEGES`), et seulement aux niveaux 5 et 6.
- Un son seul (« Est-ce un son grave, ou un son aigu ? ») : seulement un instrument dont les notes graves sont sous 300 Hz et les
  aiguës au-dessus de 1 000 (`COUPLES.hauteur.seul` : piano, violon, clarinette). Deux sons côte à côte : les six.
- Un geste n'est demandé que s'il est le seul bon (`geste`, sinon `null` : le tambourin se tape et se secoue) ; une famille, que si
  elle ne se discute pas (`classe`) ; « a des touches », jamais à côté d'un instrument à pistons ou à clés (`AVEC_DES_CLES`).
- Une aide ne nomme jamais une autre réponse proposée (`nomme`, `decrire`) : quand la fiche en nomme une (« comme un très grand
  violon »), l'aide dit comment on en joue, ou la phrase `aide` de l'instrument.
- Un son est écrit dans la phrase (« ♪violon♪ », `src/musique.ts`) : tout ce qui lit une phrase doit passer par `bouts`. La voix
  n'enregistre que les mots ; `scripts/voix/inventaire.ts` les sépare.

Les casse-têtes (`src/cassetetes.ts`, lot 6 de la livraison 6) :

- Une seule réponse se défend. Une chose est « sans discussion » d'une famille (`dans`), ou seulement « peut-être » (`peutEtre`) : elle
  n'est alors jamais proposée contre cette famille. L'intrus (`autreIntrus`) n'a jamais la couleur de deux autres images. Un leurre ne
  va pas avec l'image du haut : ni même monde, ni monde proche (`PROCHES`), ni couple de `DEFENDABLES`.
- Une grille se remplit sans deviner ; une enquête, une tour n'ont qu'une solution, et chaque indice sert. Un trait qui se discute, ou
  qui se voit mal sur l'image (`flou`), n'est jamais demandé quand cet animal est à l'écran.
- Deux poids à comparer ont un écart d'au moins trois fois ; en vrai, chaque taille vaut au moins le double de celle d'avant.
- Poser une image qui respecte la règle, là où l'on hésite encore (grille), ou mal placer un ami que deux indices ensemble excluent
  (tour) : une aide, pas une erreur.
- Une aide nomme ce dont elle parle : après une erreur, elle se dit à sa suite, et « il » ou « les autres » désignerait l'image touchée.
- Des échecs ne rendent pas la suite plus dure : `aLAise` regarde le niveau estimé, pas seulement le nombre d'essais.

Les défis (`src/defis.ts`, lot 6 de la livraison 6) :

- Une phrase d'histoire n'a qu'un nombre ; il reste toujours quelque chose à la fin, et rien ne dépasse 10. La première aide ne donne
  jamais la réponse.
- Les nombres proposés : la bonne réponse et deux erreurs probables (redire un nombre de l'histoire, ajouter au lieu d'enlever, se
  tromper d'un). Combien sont plus petits se tire au sort : sinon, « toujours celui du milieu » suffisait. Ce que Basile répond dépend
  de l'erreur.
- Une carte de nombre a ses points, sauf si un des trois nombres dépasse 10 : aucun n'en a alors, et ils sont lus (la carte sans points
  se remarquerait).
- Un nombre seul dans une phrase d'erreur ou d'aide : attention à l'accord (« le gâteau de Mona », « celui de Kiki »), et à ce qu'on
  voit (« il y en a moins » est faux quand tous les bonbons sont à l'écran : « Mona en aura moins que ça. »).
- Une histoire est un `recit` : un doigt posé sur l'écran ne coupe pas sa lecture (les enquêtes et la tour de Rico aussi).
- Dans la maison, « 2 et 3 » et « 3 et 2 » sont deux façons (le panier bleu, le panier orange), et « 5 et 0 » en est une. Une façon déjà
  trouvée n'est pas une erreur. On juge les paniers après 650 ms sans geste.
- À la fin et à la troisième aide, ce qu'on voit doit donner la réponse, et le rester pendant la redite : les parts sont refaites,
  égales, même si l'enfant avait partagé autrement.
- La visite de la maison vient avant la toute première maison (le mot « maison » dans la mémoire des objets montrés le retient).

Séance :

- 12 minutes par défaut (réglable, et par enfant dans Profils › Modifier) ; le soleil glisse sur son arc ; à la fin, coucher de soleil et défi hors écran.
- Après une séance complète, l'enfant se repose une heure ; le code parent permet d'en relancer une.
- Pas deux fois le même exercice dans une séance, et les exercices et objets déjà vus reviennent le moins souvent
  possible d'une séance à l'autre (gardés dans le profil).
- Quand une activité dit la sorte de chaque exercice (`sorte`), la sorte se tire d'abord, comme le niveau la dose, puis l'hôte cherche
  le plus frais de cette sorte. Un exercice vu la veille ne revient pas pour autant (`REPOS_SORTE`, un jour et demi) : une autre sorte
  prend sa place ce jour-là. Posé sur les activités de la livraison 6, sauf « Les sons de Mona », et sur huit plus anciennes (théâtre,
  déchets, goutte, volcan, flotte ou coule, nénuphars, chants, « Lis et trouve »). Une sorte a au moins une douzaine d'exercices
  différents, sinon le même revient presque chaque jour.
- Un double appui est ignoré (garde de 400 ms, y compris pour un appui traité en retard).

Voix et lecture :

- Plume lit la consigne puis, quand c'est utile, les réponses proposées (pas quand lire est l'exercice, ni quand nommer
  donnerait la réponse). L'oreille redit la consigne. Un geste de l'enfant arrête la lecture.
- Avec « Répondre après la question », les réponses ne réagissent qu'une fois la question finie.
- La voix naturelle ne dit jamais un prénom ; s'il manque un clip, la phrase passe par la voix de l'appareil.

Espace parent :

- Code à 4 chiffres ; plusieurs enfants possibles, chacun son profil.
- Grand tri : le parent choisit les couleurs de poubelles de sa commune (papiers jaune ou bleu, déchets de cuisine
  marron ou compost, couleurs nationales ou de Paris).
- Histoires sur mesure : thème libre (« sans prénom »), héros choisi, longueur ; le texte demandé tient compte des sons
  connus de l'enfant.

Le détail de chaque activité (niveaux, questions, aides) est dans la section du README qui la concerne.

---

## 6. Design et UX

Les règles du design sont en section 0 ; le reste est dans `docs/design/` (carte des documents). Repères :

- Jetons dans `src/design/jetons.ts` : couleurs des îles (clair, vif, foncé, ombre), neutres (crème `#FFF7EA`, encre
  `#273043`), retours sans rouge, unité `--u` (paysage `min(100vw/1180, 100vh/820)`, portrait
  `min(100vw/860, 100vh/1180)`), polices (Baloo 2 pour les titres, Andika pour lire, Inter pour l'adulte),
  durées (appui 120, court 200, moyen 300, long 400 ms), cibles (`--cible-min` ≈ 85 px en paysage, 82 en portrait).
- Paysage et portrait sont tous deux pris en charge et testés.
- Un écran nouveau ou modifié passe `tests/e2e/accessibilite.py` (axe-core WCAG 2.1 A et AA, cibles mesurées au doigt :
  le point touché à 39 px du centre tombe encore sur la cible ; aucune cible recouverte).
- Toute image nouvelle sort de l'atelier d'illustration, dans la finition album ; les accessoires viennent de l'imagier.
- Le propriétaire juge sur captures : chaque livraison montre les écrans changés, avant et après, en paysage et en portrait.

---

## 7. État du code, modifications récentes, dette technique

Modifications récentes : livraison 5 (`1d78678`, détail dans le README, « Validation finale »), puis ce dossier de
reprise : `PROJECT_CONTEXT.md`, `scripts/e2e.sh` (lance les parcours l'un après l'autre et résume), section
« Publication » du README remise à jour, parcours `ecoute` et `scenes` ajoutés à sa liste, note en tête de
`docs/reprise-voix.md`, ligne `theatre_scene.py` ajoutée à `scripts/illustration/LISEZMOI.md`, variable `CHROME`
respectée par tous les parcours.

Puis le lot G (17 décembre, deux retours de l'essai sur l'iPad ; détail dans le README, « Retours de l'essai, lot G ») :
- `src/activities/volcan.ts` : l'intrus du volcan (la glace, le chocolat au bord du cratère, et les huit autres) a une
  zone de toucher qui couvre son dessin et la marge d'un doigt (`MARGE_DOIGT`, `zoneIntrus`), séparée du dessin et
  posée par-dessus les parties ; la question répond au doigt lui-même (`repondreAuDoigt` : `pointerdown` puis
  `pointerup`, priorité à la zone de l'intrus ; le clic reste pour le clavier et VoiceOver, ignoré 700 ms après un
  doigt levé). Crochet de test `__archipelTest.intrus` (impose les prochains intrus du premier niveau).
- `voix/prononciation.json` : « -le » après un mot est lu « -leu » ; huit clips refaits (paquets « découvertes » et
  « atelier »).
- Tests : `tests/retours-essai-g.test.ts`, nouveau parcours `tests/e2e/intrus.py` (événements tactiles réels par
  CDP, avec un rayon de doigt ; il peut aussi avaler le clic qui suit un appui, comme Safari peut le faire).
- Les modèles et le cache de la voix (section 3.5) ont été repris de GitHub dans `/home/claude/voix/` : la génération
  ne refait que les clips changés (21 s pour huit clips).

Puis la livraison 6, lot 1, 1re partie (19 décembre ; détail dans le README, « Livraison 6 ») :
- `src/traces.ts` (nouveau, sans DOM) : modèles des capitales (accentuées comprises), du trait d'union et des
  chiffres ; correction d'un tracé (`noter`, `reussi`, `raison`, `sensSur`, `precisionTrait`, et ses réglages :
  `RAYONS`, `TOUCHER`, `POINT`, `TROU`, `NEED_FERME`, `SUIVI_MIN`, `HORS_MAX`, `SURPLUS_MAX`, `PRECISION_MIN`) ; `prenomEnCapitales` (pour
  le niveau 4 de « J'écris avec Kiki ») ; `reconnaitre` (un chiffre écrit sans modèle, niveau 4 des chiffres de
  Basile ; pas encore au point, 8.7).
- `src/cursive.ts` (nouveau, sans DOM ; la cursive avancée au lot 1, D26) : les 26 minuscules attachées et le é,
  l'assemblage d'un mot (`motCursif`), la pose sur la planche (`cursiveSurPlanche` : lignes d'écriture, taille et
  tolérance à la mesure de la lettre) ; dans `src/traces.ts`, `sensParBouts` et `reussiCursive` (le sens et l'ordre
  comptent). La page d'essai a six lettres cursives (e, l, t, a, n, f).
- `src/doigt.ts` (nouveau) : la brique « doigt ». `src/screens/draw.ts` : le tableau du dessin pas à pas et du miroir
  l'utilise. Différences voulues : la capture perdue finit le trait (la garde des doubles appuis pouvait avaler le
  `pointerup`), le bouton droit de la souris ne dessine plus, un nouveau premier doigt finit un trait au doigt resté
  ouvert (`livraison2` repassé).
- `src/main.ts` : le retour arrière depuis la page d'essai demande confirmation si des essais ne sont pas copiés.
- `src/screens/planche.ts` (planche de tracé) et `src/screens/essai_trace.ts` (page `#essai-trace`, branchée dans
  `src/main.ts` comme la vitrine) : nouveaux.
- La relecture indépendante (deux passages) a trouvé, entre autres, qu'une paume posée après le doigt lui volait le
  trait, qu'une paume qui frémit gardait la main, que taper le long des traits les validait, qu'un C passait pour un O
  et qu'un 1 sans son petit trait passait : corrigé et testé (règles de la planche et de la correction, README).
  Restent connus : un Q tracé sur le O passe (sa queue est un trait à part, peu hors du modèle) ; `reconnaitre` (8.7).
- Tests : `tests/traces.test.ts`, `tests/planche.test.ts`, parcours `tests/e2e/essai_trace.py` (ajouté à
  `scripts/e2e.sh`). Aucune phrase nouvelle : la voix ne change pas (la page d'essai ne parle pas).
- Pas encore d'activité ni de compétence nouvelle : elles viennent dans la suite du lot, après l'essai (8.7), avec la
  cursive (D26).

Puis la livraison 6, lot 1, 2e partie (22 décembre ; détail dans le README, « Lot 1, 2e partie ») : le propriétaire a
écrit « Continue » sans résultat de l'essai du tracé [constaté] ; la suite du lot garde les seuils de la 1re partie
[hypothèse] (8.7).
- `src/activities/trace_commun.ts` (nouveau) : le tracé dans une activité (démonstration du crayon de l'hôte, retours
  au fil des traits, essais, relance après cinq secondes, aides de Plume, ménage quand l'exercice s'en va).
- `src/activities/ecrire.ts` (nouveau) : « J'écris avec Kiki », six niveaux (capitales droites, obliques, rondes ; le
  prénom ; la cursive, famille de la boucle ; les ronds et les ponts, puis vingt mots courts), « une lettre, trois
  écritures » dès le niveau 2. Choix de ce lot, à valider [proposition] : les lettres ne sont jamais nommées par la voix
  (les sons viennent au lot 2) ; pas de mot qui monte et descend à la fois (la lettre serait trop petite) ; le prénom
  revient une fois par jour au niveau 4.
- `src/activities/chiffres.ts` (nouveau) : « Les chiffres de Basile », six niveaux (tracer et relier de 1 à 3, 6, 9 ;
  écrire sans modèle ; le zéro ; 10 à 20). Les fruits, la corbeille, le sac de dix et l'ardoise viennent du marché.
- `src/traces.ts` : `nombreATracer` (deux chiffres côte à côte), `lireChiffre` (remplace `reconnaitre` pour écrire
  sans modèle : variantes du 1, du 7, du 4 et du 9, proportions gardées et étirées), `verifierChiffre` et ses seuils
  `LECTURE` (8.7). `src/screens/planche.ts` : cadre plus large pour un mot ou un nombre, écriture libre,
  `tracerPendantDemo` (l'enfant peut suivre le crayon). `src/cursive.ts` : un mot se pose sur une planche plus large.
- `src/core.ts` : huit compétences (ECRIT.*, NUM.CHIFFRE.*) ; `src/content.ts` : leurs défis pour la maison ;
  `src/activities/index.ts` : les deux activités et leurs gommettes.
- Atelier d'illustration : le tableau noir (`ile_mots.py`, emplacement D, chez Mona depuis D36) et l'ardoise de trottoir de Basile
  (`iles.py`, emplacement D) ; l'enseigne « 1 2 3 » de l'étal du marché est retirée (`decors.stall(enseigne=False)`) :
  elle aurait été cachée par l'étiquette du nouveau lieu, et l'ardoise des chiffres la remplace. Les papillons de l'île
  des Nombres ont changé de place (le choix des places évite la nouvelle étiquette).
- Voix : 346 clips nouveaux (« nombres » 259, « atelier » 64, « commun » 22, et une phrase rare du Port), contrôlés par
  la reconnaissance vocale et les consonnes finales ; aucun nouveau clip à revoir ; 4 morceaux de phrase retirés. Les phrases « Compte les pommes avec
  ton doigt, une par une. » sont maintenant enregistrées entières (le marché les lisait en deux morceaux).
- Tests : `tests/lot1_activites.test.ts`, parcours `tests/e2e/ecrire.py` (ajouté à `scripts/e2e.sh`, 24 parcours).
- La relecture indépendante (tout le lot 1, la cursive comprise) a trouvé : une lettre reprise après coup refusée en
  cursive, avec un message faux (bloquant : l'ordre comptait les lettres entre elles) ; un trait à l'envers jamais
  remontré quand il termine le caractère (O, 8…) ; un rond tourné vers la droite accepté en cursive ; un 1 penché lu
  7, une tache qui rendait un chiffre illisible, et l'illisible compté comme erreur ; une phrase sans enregistrement
  (« Regarde où Basile commence ce trait ») ; le f et les mots en portrait trop petits pour la tolérance ; des messages
  qui ne collaient pas ; deux boutons morts après l'aide 4 ; le point vert qui battait 2,4 s. Tout est corrigé et testé
  (README, « Lot 1, 2e partie », et `src/traces.ts` : `datesDesTraits`, `ordreCursiveFaux`, `rondsAEnvers`, chiffres
  penchés, `TACHE`). Restent, mineurs : le x (8.7) ; une planche quittée pour la carte n'est défaite que par le
  ramasse-miettes (ses minuteries vérifient qu'elle est affichée : rien n'est dit ni joué).
- Deuxième passage de la relecture : une lettre cursive faite en trois morceaux dans le bon sens était refusée « à
  l'envers » (le sens se lisait aux bouts du plus long morceau) : le sens se lit maintenant morceau par morceau
  (`sensParMorceaux`, sur l'encre alignée). Aussi corrigés : un message propre au rond qui tourne à l'envers
  (« Ton rond tourne dans l'autre sens… »), les aides après des écritures illisibles comptées par l'hôte
  (`View.aide`, nouveau et facultatif : les autres activités ne changent pas), les traits courts loin du chiffre
  écartés, « Ton trait va un peu trop loin » (sans accord en genre), les contrôles coûteux de la cursive seulement
  quand tous les traits sont faits.
- Correction après l'envoi : l'aide 2 du tracé disait « Regarde Kiki : il trace le trait suivant », alors que Kiki est
  « elle » (`guide-personnages.md`). La phrase est maintenant sans pronom (« Regarde Kiki tracer le trait suivant »),
  pour tous les hôtes ; un test refuse « il » ou « elle » dans les phrases qui nomment l'hôte. Deux clips refaits.
  `scripts/voix/finales.py` accepte aussi une très courte liste de clés.
- Le même jour, D36 : l'activité est passée de l'île de l'Atelier (Kiki) à l'île des Mots (Mona). Son identifiant
  (`ecrire`), ses compétences et les progrès ne changent pas. L'île des Mots : le tableau noir à l'emplacement D (une
  étoile de mer à son pied), la guirlande « a e i o u » accrochée à son montant, les notes de la conque sur les côtés
  (l'étiquette du tableau passe au-dessus d'elle). L'emplacement D de l'Atelier a repris son arbre. Voix : sept clips
  nouveaux, 59 clips passés du fichier « atelier » au fichier « mots ».

Puis la livraison 6, lot 2 (22 décembre ; détail dans le README, « Lot 2 ») :
- `src/voix.ts` : l'écriture « ⟨m⟩ » d'un son isolé (`son`, `parSons`, `sansSons`) et sa lecture recollée ;
  `scripts/voix/clips.ts` et `generer.py` : phrases coupées autour des sons, enregistrements de `voix/sons/` pris tels
  quels ; `voix/prononciation.json` : « os » se dit « osse ».
- `src/sons.ts`, `src/activities/sons.ts` (nouveaux) : « Les sons de Mona », six niveaux, la leçon, le suivi son par son.
  `src/core.ts` : cinq compétences (LECT.SON.*, LECT.MOT.COMPOSER, LECT.DIGRAMME) ; `src/content.ts` : leurs défis.
- `src/parcours.ts` (nouveau) : « Premiers pas ». Il touche `src/host.ts` (niveau maximum, un niveau plus haut gardé,
  exercices par partie), `src/screens/child.ts` (activités ouvertes, missions, défis), `ile.ts` (un lieu hors du parcours
  reste un décor), `depart.ts`, `draw.ts`, `carnet.ts`, `histoires.ts` et l'espace parent.
- `src/host.ts`, pour toutes les activités : `Item.pause` (un silence pour répondre tout haut, puis les réponses parlent ;
  avec « Répondre après la question », elles s'éveillent une fois dites ; redites après une erreur ou une aide),
  `[data-ecouter]` (le bouton d'écoute de l'activité remplace le petit haut-parleur), `[data-adulte]` (un bouton de
  l'adulte, qui répond même pendant la question), `onResult(…, aides)`, `court` (un nom court sur l'île).
- `src/services.ts` : le studio voix par enfant (`voice.enfant`, `voice.oublier`) ; les champs `sons`, `parcours` et
  `minutes` du profil, relus par `normalize()`.
- Atelier d'illustration : le lieu « S O N » (`ile_mots.py`, emplacement F, le dernier de l'île), les trois coquillages
  (`jeux_mots.py`), sept images de l'imagier. `perchoirs` (disposition d'une île) : pour un petit lieu, où se pose Plume
  quand elle le conseille, et où va sa bulle, pour ne pas le cacher.
- Voix : 243 clips nouveaux, dont les 26 sons ; contrôlés par la reconnaissance vocale (sauf les sons) et les
  consonnes finales ; aucun clip douteux.
- Choix de ce lot, à valider [proposition] : la chasse aux lettres, un exercice ajouté au plan ; la règle « semble
  acquis » (section 5) ; l'appui long de l'adulte. (« jambe » pour le J est validé, D38.)
- La relecture indépendante a trouvé, entre autres : un I et un l pareils à l'écran dans la chasse ; une lettre jamais
  présentée qui arrivait au milieu d'une partie ; toucher l'écran pendant le silence rendait les coquillages muets ; un
  enfant qui touche au hasard « acquérait » trop de sons ; toujours la même mission dans « Premiers pas » ; « Elle »
  pour le Port ; les coquillages à réécouter trop petits. Tout est corrigé et testé. Deuxième
  passage : bon pour l'envoi, 37 comparaisons sans différence pour les autres activités ; « Tu veux revenir à la
  carte ? » était coupé par la lecture des réponses (corrigé pour toutes les activités). Des casses volontaires du code
  sont presque toutes vues par les tests unitaires ; quatre le sont seulement par le parcours `sons` (enregistrements
  d'un enfant supprimé, lieux hors du parcours, double appui sur « Ajouter », taille des haut-parleurs). En reprenant le lot, un fichier de tests de la v1 (`tests/sons.test.ts`, les rimes)
  que le nouveau avait remplacé par erreur a été remis en place.
- Reste, mineur : un enregistrement du studio fait pour un enfant n'est pas dans la sauvegarde (comme les communs), et
  reste sur l'iPad si on restaure la sauvegarde d'une autre famille.

Puis la livraison 6, lot 3 (23 décembre 2026 ; détail et sources des faits dans le README, « Lot 3 », 1re et 2e parties) :
- **Mon corps** : `src/corps.ts` (nouveau, sans DOM) : les parties (nom, fait, où chercher, devinette), ce qu'on nomme sans le
  demander (`AUTRES`), les cinq sens, le voyage de la pomme. `src/activities/corps.ts`, `corps_scene.ts` (nouveaux) : six
  niveaux, six sortes d'exercices, la gym du pantin à la fin.
- **L'île du Ciel** : `src/carte.ts` (nouveau) porte les places des huit îles, sorties de `src/art_static.ts` ; en portrait,
  Plume se pose entre les deux colonnes (`src/screens/child.ts`). `src/design/jetons.ts` : les quatre tons du ciel ;
  `src/iles.ts`, `src/screens/ile.ts` et `vivant.ts` : la nuit, les lucioles, l'étoile filante.
- **Le voyage dans l'espace** : `src/espace.ts` (nouveau, sans DOM), `src/activities/espace.ts`, `espace_scene.ts`
  (nouveaux) : six niveaux, treize sortes d'exercices, la visite des planètes juste avant la première question sur elles, le
  compte à rebours à la fin.
- `src/zones.ts` (nouveau, sans DOM) : quelle partie le doigt a voulue (`zoneTouchee`) ; commun au corps et à l'espace.
- `src/activities/voix_haute.ts` (nouveau) : « répondre tout haut », sorti de `sons.ts` (ses classes CSS `sn-coquille`,
  `sn-ecouter`, `sn-adulte` sont devenues `vh-reponse`, `vh-ecouter`, `vh-adulte`).
- `src/host.ts`, pour toutes les activités : `View.etape` (un exercice en plusieurs étapes : à chaque étape réussie, les aides
  et les erreurs repartent de zéro, et l'oreille redit la question de l'étape ; l'exercice entier garde ses comptes) ;
  `avant` (une scène juste avant un exercice, même en pleine partie) ; une fenêtre ouverte (« Revenir à la carte ? ») met la
  partie en attente ; une réponse écartée par une aide n'est plus lue. `tests/hote.test.ts` (nouveau) joue tout ça avec une
  activité d'essai.
- `src/core.ts` : sept compétences CORPS.*, six CIEL.* ; le domaine « Cœur » s'appelle « Cœur et corps », et un huitième,
  « Ciel et temps ». `src/parcours.ts` : dans « Premiers pas », Mon corps (niveaux 1 à 3) et l'espace (niveau 1).
- Atelier d'illustration : `corps.py`, `espace.py`, `ile_ciel.py` (nouveaux) ; `hotes.py` : Nova ; `carte.py` : l'île du Ciel ;
  `moteur.py` : `R.teinte`, un dessin repeint à la lumière du soir ou de la nuit ; `fabriquer.py` met au catalogue les
  `zones`, les `pivots` et le `trajet` d'un dessin, et sait effacer en douceur un dessin coupé (`fondu`).
- Voix : 1 058 clips nouveaux ; « cils » s'écrit « cil » dans `voix/prononciation.json`.
- Choix de ce lot, à valider [proposition] : le banc de l'île du Cœur a disparu sous la feuille de « Mon corps » ; la gym du
  pantin, la visite des planètes et le compte à rebours, trois scènes ajoutées au plan ; une sixième compétence du ciel (la
  fusée et l'astronaute) ; le niveau 1 de l'espace dans « Premiers pas » ; Neptune à peine plus
  bleue qu'Uranus, comme sur les photos corrigées.
- La relecture indépendante de « Mon corps » a trouvé, entre autres : un doigt sur le bassin compté pour la colonne
  vertébrale ; la pomme touchée dans la bouche comptée comme une erreur ; à la deuxième erreur, « Ça, c'est le pouce. Cherche
  encore. Il est au milieu des doigts. », où « il » désigne la mauvaise partie ; des aides qui ne suivaient pas l'étape de la
  pomme ; le centre des boutons à côté de leur partie ; des mots trop rares dans « Premiers pas ». Tout est corrigé et testé.
  À la vérification, encore deux points importants : la pomme attendait à l'entrée de l'organe suivant, et la toucher donnait
  la réponse (elle attend maintenant au milieu du sien) ; la poitrine du pantin s'appelait « le ventre » (le bois du pantin
  est maintenant relevé sur ses pièces).
- La relecture indépendante de l'île du Ciel a trouvé, entre autres : l'oreille du volcan qui redisait l'ancienne question
  (« Octave se trompe » ; vu avant l'envoi) ; la visite des planètes que presque aucun enfant n'aurait vue ; un appui sur le
  Soleil compté comme une erreur ; les petits points du ciel refusés pour « une étoile » ; Saturne et ses anneaux ; la
  fenêtre « Revenir à la carte ? » recouverte par la voix ; seize casses volontaires du code qu'aucun test ne voyait. Tout
  est corrigé et testé.

Puis la livraison 6, lot 4 (23 décembre 2026 ; détail et sources des faits dans le README, « Lot 4 ») :
- **Deux activités au lieu d'une** [validé] : « L'horloge de Nova » et « Le calendrier de Nova », pour que
  chacune ait son escalier de six niveaux.
- `src/temps.ts`, `src/calendrier.ts` (nouveaux, sans DOM) : les contenus. `src/activities/horloge.ts`, `horloge_scene.ts`,
  `calendrier.ts`, `calendrier_scene.ts` (nouveaux) : douze et dix-huit sortes d'exercices, et quatre scènes sans note (la petite
  aiguille qui parle, les coups de l'horloge à compter, le train de la semaine, le grand arbre).
  `src/activities/etats.ts` (nouveau) : ce qu'elles partagent.
- `src/core.ts` : onze compétences TEMPS.* ; `src/parcours.ts` : dans « Premiers pas », le calendrier jusqu'au niveau 3, pas
  l'horloge.
- `src/screens/ile.ts` : la grande horloge de la tour montre l'heure de l'iPad (relue toutes les dix
  secondes). `src/activities/espace_scene.ts` prête à ces activités son cadre, ses flèches et son rangement.
- Atelier d'illustration : `temps.py` (nouveau) ; `ile_ciel.py` : la tour de l'horloge (emplacement D) et le grand arbre
  (emplacement B). Un lampion de l'île a changé de place.
- Changé pour toutes les activités : avec « Réduire les animations », ce qui « brille » a un cadre fixe (`src/ui.ts` ; avant,
  on ne voyait rien sur les cartes) ; une scène qui fait écouter quelque chose recommence quand l'oreille a redit son texte
  (`ScenePartie.relire`, `src/host.ts`) ; `src/doigt.ts` peut refuser un doigt posé à côté (`actif` reçoit le geste). Dans
  les scènes de l'île du Ciel, une aide allumée le reste quand l'iPad tourne (`src/activities/espace_scene.ts`).
- Voix : 1 559 clips nouveaux. La reconnaissance vocale devinait juste des mots mal dits
  (« aiguille », « vingt », « goûter », « automne »…) : corrigés, et vérifiés sur des spectrogrammes ; 165 anciens clips
  refaits avec eux (`docs/reprise-voix.md`, « Les mots que la reconnaissance vocale devine »).
- Choix de ce lot, annoncés dans son compte rendu, acceptés par le propriétaire le 23 décembre (« Oui go lot 5 ») : les deux
  activités ; les saisons avant les jours (elles se voient, les jours se
  récitent), alors que le programme commence par la semaine ; l'horloge fermée dans « Premiers pas » ; l'heure écrite avec
  son zéro (08:00) ; les quatre scènes, ajoutées au plan ; la tour qui montre la vraie heure.
- Relecture indépendante, en deux passages : trois défauts bloquants et treize importants, tous corrigés [vérifié en rejouant
  les scripts du relecteur].
  Bloquants : un doigt sur le six, un peu à gauche, faisait passer de trois heures à deux heures et demie ; un doigt à côté de
  la cloche, ou un pouce qui tient l'iPad, déplaçait une aiguille ; l'iPad tourné pendant le geste laissait la grande aiguille
  entre deux crans, et plus rien n'était juste. Importants, entre autres : deux réponses qui allaient toutes les deux (le soir et
  la nuit pour « On dîne ») ; une image de saison qui donnait la réponse ; des aides qui ne disaient pas quoi faire ; des
  appuis perdus pendant qu'une aiguille glissait ; « aujourd'hui » lu au début de la partie ; les coups de l'horloge
  par-dessus la voix de Nova. Au deuxième passage : la petite sur le quatre, puis la grande sur le neuf, comptaient cinq heures
  moins le quart ; un doigt qui arrêtait la roue des saisons faisait perdre la bonne réponse ; l'histoire d'avant la sieste
  comptait faux l'après-midi.
- 146 casses volontaires du code : les tests en voient 143 ; les trois autres ne changent rien pour l'enfant.
- `tests/design.test.ts` vérifie maintenant que chaque image nommée dans le code existe : une image absente ne se voyait pas,
  son dessin était simplement vide.

Puis la livraison 6, lot 5, 1re partie (23 décembre 2026 ; détail et sources dans le README, « Lot 5 ») :

- « Le miroir de Kiki » devient une activité du moteur (D37) : `src/miroir.ts` (nouveau, sans DOM), `src/miroir_formes.ts`
  (généré par `scripts/illustration/miroir_formes.py` : le bord de chaque image), `src/activities/miroir.ts` et
  `miroir_scene.ts` (nouveaux) ; quatre compétences ART.MIROIR.* ; dans « Premiers pas », les niveaux 1 et 2.
- `src/screens/draw.ts` : le miroir libre est la première carte de « Dessine pas à pas » ; `src/screens/planche.ts` : ce qui
  se juge d'un trait (`utile`), le passage du doigt (`onPoint`), l'épaisseur de l'encre (`trait`).
- Atelier d'illustration : `miroir.py` (le lac, le cadre du miroir rond), `miroir_formes.py` (les bords).
- Voix : 397 clips nouveaux ; « tee-shirt », « le hibou », « manchot » et « cygne », mal dits, sont corrigés (`voix/prononciation.json`).
- Choix de ce lot, à valider [proposition] : la question « Laquelle a deux moitiés pareilles ? » ; une quatrième compétence, pour
  la figure sur des points ; « Premiers pas » jusqu'au niveau 2 ; les trois scènes (le papillon, le canard, le miroir rond).
- Relecture indépendante : deux défauts bloquants et huit importants, tous corrigés et testés. Bloquants : la figure sur des
  points finie sans que rien ne se passe, quand le dernier trait dépassait le miroir ; un cœur fait en cinq petits traits
  jamais compté comme fini. Importants, entre autres : le pointillé 7 % trop petit par rapport à l'image ; l'encre posée le
  long du miroir comptée fausse ; un gribouillis qui remplissait la figure ; un même demi-rond accepté pour une étoile ;
  « du même côté » dit à un enfant qui avait dessiné du bon côté ; onze casses volontaires qu'aucun test ne voyait : le
  parcours compare maintenant les pixels des deux moitiés.

Puis la livraison 6, lot 5, 2e partie (23 et 24 décembre 2026 ; détail et sources dans le README, « Lot 5, 2e partie ») :

- « L'orchestre de Kiki » (D33) : `src/orchestre.ts` et `src/musique.ts` (nouveaux, sans DOM), `src/activities/orchestre.ts` et
  `orchestre_scene.ts` (nouveaux) ; cinq compétences ART.MUSIQUE.* ; dans « Premiers pas », les niveaux 1 et 2. Son lieu, le
  kiosque, prend l'emplacement D de l'île de l'Atelier.
- `src/services.ts` : une phrase peut contenir un son d'instrument (`Speech.direEtJouer`) ; `musique` le joue par le même moteur
  audio que la voix, avec un lecteur de secours ; `Concert` fait tourner les parties de « Frère Jacques » toutes ensemble, baisse
  quand quelqu'un parle, et s'arrête quand la scène quitte l'écran.
- `src/host.ts` : `reecouter`, pour l'enfant qui touche la scène : la lecture en cours s'arrête d'abord, et ce qu'elle n'avait pas
  fini de dire est dit après (`aLire`) ; « Répondre après la question » compte la durée des sons ; la grande fête attend la fin
  de l'instrument qui joue. Pour toutes les activités : « Non, je reste » redit ce que la fenêtre avait coupé (la question, les
  réponses, ou la phrase en cours, `speech.phrase`) ; une scène redit sa consigne, ou reprend elle-même (`reprendre`).
- `public/musique/` : 90 sons, copiés dans `dist/` avec leur empreinte (`scripts/build.ts`) et gardés hors ligne avec les images
  (`src/sw.js`). Leur source et leur licence sont dans `SOURCES.json`, dans le README et dans l'espace parent.
- Un défaut ancien corrigé au passage : la bulle de Plume, sur une île, était parfois couverte par l'étiquette d'un autre lieu
  (celle des chants, entièrement, depuis que « J'écris avec Mona » est sur l'île des Mots). Elle choisit maintenant la première
  place libre à côté d'elle (`placeBulle`, `src/screens/ile.ts`) ; cinq lieux ont leur perchoir (`perchoirs`, dans les modules
  `ile_*.py`). `tests/e2e/accessibilite.py` mesure, pour chaque lieu conseillé, que la bulle se touche et ne cache pas le lieu.
- Voix : 376 clips nouveaux ; « didgeridoo », « güiro », « banjo », « gong » et « congas » sont corrigés (`voix/prononciation.json`).
- Choix de ce lot, à valider [proposition] : l'ordre des instruments ; le rideau qui cache l'instrument ; le concert de la fin ; trois
  familles seulement (les claviers n'en sont pas une : le piano a des cordes, l'orgue des tuyaux) ; « Premiers pas » jusqu'au
  niveau 2.
- Relecture indépendante : un défaut bloquant et dix importants, tous corrigés et testés. Bloquant : un son du xylophone (700 Hz)
  présenté comme grave. Importants : le violon, la guitare électrique et le banjo dessinés sans cordes, alors que l'appli parle de
  leurs cordes ; l'aide du banjo (« comme un tambour ») ; des notes au-dessus de la harpe pendant qu'une boîte joue le gong ;
  l'oreille, Plume ou la fenêtre qui coupaient la rencontre ou la parade, et l'instrument compté comme écouté ; toucher vite, et
  il ne jouait jamais ; toucher l'instrument pendant « Dis son nom tout haut », et les bulles restaient muettes ; une aide qui
  nommait une réponse fausse ; la bulle de Plume posée sur le lieu qu'elle conseille ; dans « Premiers pas », la parade du
  niveau gagné dans l'autre parcours. Il a aussi cassé le code exprès, 45 fois : 34 casses passaient inaperçues. Rejouées avec 24
  autres (69 en tout), toutes celles qui changent quelque chose sont maintenant vues par les tests unitaires. Deuxième passage, sur
  les corrections : les onze points confirmés, cinq défauts mineurs, corrigés eux aussi (la grande fête qui se jouait derrière la
  fenêtre, la parade qui coupait sa consigne redite…).

Puis la livraison 6, lot 6, 1re partie (24 décembre 2026 ; détail et sources dans le README, « Lot 6, 1re partie ») :

- « Les casse-têtes de Rico » : `src/cassetetes.ts` (nouveau, sans DOM), `src/activities/cassetetes.ts`, `cassetetes_scene.ts` et
  `poser.ts` (nouveaux) ; cinq compétences ENIG.* ; dans « Premiers pas », le niveau 1. Leur lieu, au pied de la tour, prend
  l'emplacement D de l'île des Énigmes.
- `src/host.ts` : `sorte` (la sorte d'un exercice se tire d'abord, puis le plus frais de cette sorte, mais pas celui de la veille :
  `REPOS_SORTE`), posée sur les activités de la livraison 6, sauf « Les sons de Mona » ; `relire` (les réponses se redisent après une
  erreur, après une aide, ou les deux) ; une aide née d'une erreur la redit d'abord ; dans l'astuce du parent, plus de « ? » seul au
  début d'une ligne (`insecables`).
- `src/activities/glisser.ts` (les boîtes de Rico, le grand tri, le centre de tri) : tout se fait aussi au clavier et avec VoiceOver ;
  une main posée sur l'écran ne bloque plus l'autre ; le clic qui suit le doigt levé se reconnaît à l'image touchée, plus à la distance.
- Voix : 998 clips nouveaux ; des mots mal dits corrigés, aussi dans d'anciens clips (`voix/prononciation.json`).
- Choix de ce lot, à valider [proposition] : « Premiers pas » jusqu'au niveau 1 ; ce qui s'ajoute au plan (ce qui va ensemble, ranger
  « en vrai », deviner puis peser, les cadeaux, les deux balances, la tour, les cousins de Rico, et trois scènes) ; une image possible,
  mais qu'on ne peut pas encore connaître, compte comme une aide, pas comme une erreur.
- Relecture indépendante, premier passage : vingt et un constats, tous corrigés et testés. Les plus gênants pour l'enfant : l'aide qui
  suivait une erreur disait « il » et parlait de la mauvaise image ; dans la tour, Rico disait « on ne peut pas encore le savoir » alors
  que tous les indices étaient donnés ; dans « Premiers pas », ranger disparaissait au bout de quelques parties ; reposer une pièce où
  elle était comptait comme une erreur ; un toucher rapide se perdait ; quelques intrus et quelques leurres se défendaient. Six
  casses volontaires passaient inaperçues : rejouées avec quarante-deux autres, elles sont toutes vues par les tests.
- Deuxième passage, sur les corrections : six défauts, dont cinq nés des corrections elles-mêmes, corrigés et testés. Un exercice d'une
  sorte qui n'en a que deux revenait presque chaque jour ; la nouvelle règle ralentissait l'apprentissage des sons ; trois phrases
  se faisaient couper quand l'enfant va vite (l'étagère, la balance d'essai, le coffre) ; la pieuvre a un bec.
- Trouvé par `vivant.py` : le bout de la balance et le bord du coffre, sur l'île, répondaient pour le jardin des formes et pour le
  chemin de Bip. Le dessin du lieu tient maintenant entre les deux.

Puis la livraison 6, lot 6, 2e partie (24 décembre 2026 ; détail et sources dans le README, « Lot 6, 2e partie ») :

- « Les défis de Basile » : `src/defis.ts` (nouveau, sans DOM), `src/activities/defis.ts` et `defis_scene.ts` (nouveaux) ; quatre
  compétences (NUM.COMPARER, NUM.DECOMPOSER, NUM.PROBLEMES, NUM.DOUBLES) ; dans « Premiers pas », le niveau 1. Leur lieu, une petite
  maison à trois étages, prend l'emplacement E de l'île des Nombres, déplacé derrière l'étang ; les nénuphars ont reçu leur perchoir (la
  bulle de Plume tombait sur la maison).
- `src/host.ts` : `recit` (une histoire, des indices : un doigt posé sur l'écran ne coupe pas ce qui se lit), posé aussi sur les
  enquêtes et la tour de Rico.
- Voix : 789 clips nouveaux. « Sept » devant un nom perdait son t dans toute l'appli : 123 anciens clips sont refaits.
- Choix de ce lot, à valider [proposition] : « Premiers pas » jusqu'au niveau 1, « le plus » d'abord ; ce qui s'ajoute au plan (le
  chapeau, le nombre qui manque à un étage, les paquets pareils, la nappe, la coccinelle, la visite de la maison, la cueillette) ; les
  doubles jusqu'à 20 quand l'enfant est à l'aise, les moitiés jusqu'à 10.
- Relecture indépendante, premier passage : treize constats, tous corrigés et testés. Les plus gênants pour l'enfant : toucher l'écran
  pendant une histoire la coupait, et il n'entendait jamais la question ; après la troisième aide, la redite remettait la scène au
  début ; les aides de la maison disaient faux quand le panier bleu avait déjà des fruits ; la bonne réponse se devinait à sa taille.
  Trente-cinq casses volontaires passaient inaperçues : rejouées avec quatre-vingt-douze autres, elles sont toutes vues par les tests.
- Deuxième passage : onze corrections justes, deux à compléter (une main posée qui glisse un peu ; la visite qui restait muette), et six
  défauts de plus, corrigés et testés : « il y en a moins que ça » devant neuf bonbons à l'écran, « les gâteaux de Mona » quand il n'y en
  a qu'un, une aide qui proposait ce que l'enfant venait de faire, le bouton vert qui brillait encore quand le compte n'était plus bon…

Puis, après le lot 6 (24 décembre 2026, à la demande du propriétaire) :

- La règle des sortes (`sorte`, `src/host.ts`) est posée sur six activités plus anciennes : `theatre`, `dechets`, `goutte`, `volcan`,
  `flotte`, `nenuphars` (une ligne chacune). Aucune phrase, aucune image ne change.
- Un test (`tests/hote.test.ts`) joue cent vingt parties simulées à chaque niveau, avec et sans la règle : chaque sorte garde au moins la
  moitié de la place prévue (ou possible, quand elle n'a que quelques exercices), et rien ne revient du lendemain plus qu'avant.

Puis la livraison 6, lot 7, 1re partie (29 décembre 2026 ; détail et sources dans le README, « Lot 7, 1re partie ») :

- `sorte` sur `chants` et `lis`. De nouveaux exercices dans `theatre.ts` et `theatre_scene.ts` (huit scènes), `dechets.ts`, `goutte.ts`,
  `volcan.ts`, `flotte.ts` (et `flotte_art.ts`, nouveau) et `nenuphars.ts` (de 2 en 2 : depuis 0, 1 ou 2 d'abord ; puis depuis n'importe
  quel nombre, et en reculant, quand l'enfant est à l'aise).
- `scripts/voix/clips.ts` : une phrase partagée reste dans le paquet commun, et une phrase déjà enregistrée d'une traite ne repasse pas
  en morceaux au hasard d'un inventaire (un pack ne change plus que là où une phrase change).
- `tests/nouveaux_exercices.test.ts` (nouveau) : assez d'exercices par sorte, et le même qui ne revient qu'après trois parties en moyenne.
- Relecture indépendante : six constats importants et huit mineurs, tous corrigés (des scènes du théâtre où l'on tournait le dos à ce que
  l'histoire raconte, une raquette à la place de la balle de tennis, une scène du volcan qui ressemblait à une mauvaise réponse, les sauts
  difficiles donnés trop tôt, une ampoule à filament…). Sur 41 casses volontaires, 25 passaient sans qu'un test le voie : chaque question a
  maintenant sa bonne réponse et ses fausses écrites une deuxième fois, à la main, dans les tests.

Puis la livraison 6, lot 7, 2e partie (29 décembre 2026 ; détail et sources dans le README, « Lot 7, 2e partie ») :

- « Les métiers d'Octave » : `src/metiers.ts` (nouveau, sans DOM), `src/activities/metiers.ts`, `metiers_scene.ts` et `metiers_art.ts`
  (nouveaux) ; cinq compétences DECOUV.METIERS.* ; dans « Premiers pas », le niveau 1 (l'île des Découvertes s'y réveille). Leur lieu, un
  portemanteau et trois chapeaux, prend l'emplacement F de l'île des Découvertes, qui est pleine ; le bassin est un peu plus petit, le
  volcan, leurs étiquettes et le perchoir du camion ont bougé un peu pour lui (aucun dessin sous la boîte d'un autre : le parcours `vivant`
  le vérifie).
- Une seule réponse se défend : un outil dit qui d'autre s'en sert (`aussi`) et ce qui ferait aussi l'affaire (`CONVIENT`), un métier ceux
  qui lui ressemblent (`PROCHES`), un lieu ceux qui iraient aussi (`pas`), une image celles qu'on confondrait (`SE_RESSEMBLENT`). En ajoutant
  un métier ou un outil, remplir ces listes, puis les tableaux de `tests/metiers.test.ts`, écrits une deuxième fois exprès.
- Les conseils de sécurité (qui appeler, les bons réflexes) sont écrits mot pour mot dans les tests, avec leurs sources dans le README : ne
  pas les retoucher sans relire ces sources. Le feu : la question dit « chez toi », parce que la consigne est l'inverse quand il est ailleurs
  dans l'immeuble (rester chez soi, porte fermée).
- Choix de ce lot, à valider [proposition] : trente-trois métiers au lieu de douze ; les bons réflexes ; le téléphone pour de faux, où l'on
  compose 15, 17, 18 et 112 ; les chapeaux, à la fin de chaque partie ; « Premiers pas » jusqu'au niveau 1.
- Relecture indépendante : dix constats importants et une vingtaine de mineurs, tous traités (des réponses justes comptées fausses, parce
  qu'un outil sert aussi à d'autres ; des premières aides qui donnaient la réponse ; des conseils de sécurité trop vagues ; des images et des
  places sans nom à entendre ; une aide qui n'aidait pas quand il n'y a que deux réponses ; des dessins peu reconnaissables). Sur 52 casses
  volontaires, 35 passaient sans qu'un test le voie : les tests ont été complétés, puis rejouées avec 24 autres, les
  76 sont vues.

Puis la validation finale de la livraison 6 (29 décembre 2026 ; détail et sources dans le README, « Validation finale (livraison 6) »), avec
cinq retours du propriétaire :

- `src/drawings.ts` : `etapeDessin` décide quelle étape d'un dessin est finie (chaque trait de l'enfant va au trait du modèle le plus proche) et
  `suiteDuTrait` ce qui s'efface quand il y a trop d'encre : une étape ouverte a toujours un trait à montrer. Sept dessins agrandis. En
  ajoutant un dessin, `tests/dessins.test.ts` le joue : tous les ordres, un trait repassé ou fait en plusieurs fois, un doigt qui tremble.
- `src/traces.ts` : l'ordre de l'école (D39) ; un trait à coins se note morceau par morceau (`NoteTrace.morceaux`, `TROU.PART`) ; `depart` et
  `reperes` disent où reprendre et quoi montrer. Une lettre toute couverte mais faite de petits bouts (`enPetitsBouts`) : la première fois, on
  remontre (« Fais chaque trait, sans lever ton doigt »), sans erreur ; la deuxième, elle passe.
- `src/activities/trace_commun.ts` et `src/screens/planche.ts` : le bouton « Recommencer » (D40), le point vert qui attend au coin où le doigt
  s'est levé, l'encre qui reste d'un trait à refaire (`effacerReste`). « Continue, il manque encore… » : une fois par lettre ou par étape,
  jamais pendant que Plume parle.
- `src/activities/tri.ts`, `dechets.ts` : plus d'objets (D41) ; le tirage prend d'abord ceux que l'enfant n'a jamais vus.
- Voix : la phrase des drapeaux manquait parce que l'inventaire joue au hasard, avec des aides demandées sur un drapeau vide : ce qui dépend
  de l'état du jeu lui échappait. Les 29 activités écrivent maintenant toutes leur liste (`voiceLines`, `COMPLETE` dans
  `scripts/voix/clips.ts`), un test la compare au pack, `scripts/voix/parties.ts` joue de vraies parties au hasard, et le parcours
  `voix_ecrans` visite les écrans hors des activités avec le vrai pack.
- Relecture indépendante, deux passages : cinq bugs vérifiés dans Chrome (une étape de dessin ouverte sans rien à montrer ; la bouche repassée
  comptée comme le nez ; plus de repère quand le doigt se lève à un coin ; un M accepté sur le N ; « Recommencer » pendant la dernière aide qui
  sautait la lettre de la leçon), puis trois défauts plus anciens (une lettre en petits bouts jamais finie ; un rappel qui coupait Plume ; le
  même rappel après chaque trait d'un dessin). Tous corrigés et testés.
- Vu en regardant les 112 images : les oreilles du lapin cachaient le titre du carnet, Nova manquait aux héros des histoires, une pastille vide
  sur la couverture du carnet, une carte de dessin seule en bas d'un écran à faire défiler. Corrigé.

Puis la voix de Google (30 et 31 décembre 2026, D42 ; mode d'emploi : `docs/voix-google.md`) :

- `scripts/voix/generer.py` fabrique avec Google (`CHOISIE`, `DEBIT`) ; `VOIX_MOTEUR=supertonic` rend la voix d'avant, octet pour octet. `compteur.py`, `branche.py`, `voix_google.py` et `sauvegarde.py` n'utilisent que la bibliothèque
  standard de Python : leurs tests (`test_google.py`) tournent dans la CI. `banc.py` et `banc.html` : le banc d'écoute. `installer.sh` installe tout
  ce que demande la voix, empreintes vérifiées ; avec ces outils, `test_moteur.py` essaie le moteur et le banc de bout en bout.
- Le compteur vit sur GitHub, branche `compteur-google`, à l'écart du code. Une série y réserve 20 000 caractères avant d'envoyer, et rend le reste
  à la fin ; tout est automatique.
- `tests/voix_google.test.ts` lance ces tests, refuse une clé de Google dans un fichier du dépôt, et une adresse de Google dans l'appli.
- Répété avec un faux Google (`faux_google.py`) : le banc entier, puis le pack entier. Au vrai, deux écoutes : la seconde (`VOIX_TOUR=2`) compare la
  préférée de la première aux onze autres voix de femme de sa famille. Elles ont montré deux défauts, corrigés avec leurs tests : une syllabe muette
  pouvait entrer dans le pack, et une voix passait pour « toujours pareille » après un seul son identique.
- La fabrication du pack en a montré d'autres, corrigés de même : le rythme change d'une prise à l'autre (`allure`, `blanc`, `--reprise`) ; un ronflement à
  18 Hz, inaudible, cachait où la phrase commence (`sans_grondement`) ; un clip refait ne remplaçait pas l'ancien dans la sauvegarde.
- `temoins.py` : avant chaque lot, vingt phrases du pack sont redites, et leur timbre comparé, pour savoir si Google a changé sa voix.
- Dans l'appli, seul le nom de la voix change (espace parent, `nomDeVoix`) : il vient du pack.
- Relecture indépendante, en trois passages : vingt-quatre constats, dont huit façons de dépasser le gratuit, presque toutes pour la même raison : le
  compteur était un fichier du projet, et git pouvait le faire reculer (annuler un pack, régler un conflit d'un seul côté…). D'où sa propre
  branche, et des tranches assez petites pour qu'une machine perdue ne bloque rien. Cette dernière version, écrite après le troisième passage, est
  vérifiée par ses tests, dont des machines qui envoient, tombent et se doublent au hasard.

Dette connue (rien de bloquant) :

- « Les sons de Mona » n'ont pas la règle des sortes, exprès : au niveau 4, composer des mots tombe de 56 à 8 % des exercices, mais la règle
  ralentirait l'apprentissage des sons (mois simulé du README : 21,9 sons au lieu de 24,8 si l'enfant réussit tout). Proposé au
  propriétaire le 24 décembre : ne rien changer.
- Les styles sont répartis entre `src/screens/styles.ts` à `styles4.ts` et des chaînes CSS dans les modules : chercher
  partout avant de changer un style.
- `docs/reprise-voix.md` a été écrit pour la v1 (noms de clés et de branche d'alors) ; une note en tête le dit.
- Un seul fichier HTML d'environ 1 Mo : rien ne se charge à la demande.
- Tous les fichiers de tests tournent dans le même processus : un fichier qui prend l'écran simulé (`GlobalRegistrator.register`) et ne le
  rend pas (`afterAll(() => dom?.unregister())`) fait sauter, sans bruit, les tests d'écran des fichiers suivants. Un test le surveille
  (`tests/hote.test.ts`) ; `bun test` ne doit annoncer aucun test sauté (« skip »).
- L'inventaire de la voix joue les activités dans un DOM simulé : au-delà d'environ 80 exercices par niveau
  (`ITEMS`), la mémoire ne suffit plus.
- Les parcours `seance`, `vivant` et `appuis` dépendent du temps : ils peuvent échouer sous forte charge (section 8.5).
- Les captures des parcours (`tests/e2e/shots*/`) sont ignorées par git ; les captures gardées sont dans
  `docs/design/captures/`.

---

## 8. Problèmes en cours

### 8.1 L'essai avec l'enfant sur l'iPad n'a pas encore eu lieu

- Constaté : la livraison 5 est validée dans Chrome. Des essais sur l'iPad ont donné les lots A à G [constaté] (le lot
  G, le 17 décembre : la glace du volcan, « le » avalé par la voix) ; on ne sait pas si l'essai complet de la livraison
  5 (paysage et portrait, avec l'enfant, en suivant la liste du mode d'emploi) a eu lieu.
- Attendu : le propriétaire fait l'essai et rapporte ce qui coince.
- Prochaine action : lui demander ce qu'a donné l'essai ; trier ses retours en lots (section 10).

### 8.2 Comportements jamais vérifiés sur un vrai iPad [non vérifié sur iPad]

- Les zones de toucher élargies par un `::after` invisible (pastilles de couleur, symboles) dans Safari.
- Les 60 images par seconde et l'ouverture du rideau du théâtre (mesurées dans Chrome sans carte graphique).
- Les temps de démarrage (accueil 0,2 s, carte 1,3 s, mesurés dans Chrome sur l'ordinateur de test).
- L'effet de `navigator.storage.persist()` dans Safari.
- Lot G : la glace du volcan au doigt. Dans Chrome, un appui au centre de la glace marchait déjà ; on n'a pas su ce
  qui se passait exactement sur l'iPad (rien du tout, ou Plume qui parle du nuage ou du cratère ?). [hypothèse] Deux
  causes possibles, toutes deux traitées : un doigt un peu à côté du dessin (la zone ne dépassait le dessin que de 12
  points) ; un « clic » que Safari n'aurait pas fabriqué après l'appui (rien dans le code ne montre pourquoi il ne le
  ferait pas). À vérifier avec l'enfant : la glace et le chocolat répondent au doigt, en paysage et en portrait. Les
  autres questions de la coupe (« Touche le cratère », l'étape 2 de « Octave se trompe », toucher l'endroit pour un
  outil) répondent toujours au clic seul : si la cause était un clic absent, elles auraient le même défaut ; les
  essais des lots D à F n'en ont rien dit [constaté].
- Lot 2 : le volume et la netteté des sons des lettres sur les haut-parleurs de l'iPad (réglés dans les fichiers, écoutés
  par le propriétaire sur une page d'essai, pas encore dans l'appli) ; les 2,6 secondes laissées pour répondre tout haut
  avant que les coquillages parlent ; l'appui long de l'adulte sur « Dit tout seul ».
- Lot 3 : le doigt d'un enfant sur les petites parties (un sourcil, une épaule, l'œsophage) et sur les petites planètes, les
  marges de `src/activities/corps_scene.ts` (`PRES`, 24 points ; `LOIN`, 44) réglées dans Chrome seulement ; la gym du
  pantin : onze secondes par mouvement, est-ce le bon rythme ? ; le Soleil, la Terre et la Lune qu'on fait bouger au doigt :
  l'enfant comprend-il tout seul, ou lui faut-il les flèches ? ; VoiceOver sur les dessins à toucher (le centre de chaque
  bouton tombe sur sa partie, vérifié dans Chrome).
- Lot 4 : tirer une aiguille du doigt (laquelle des deux l'enfant prend-il ? la petite près du milieu ; sur un numéro, la
  grande si elle peut s'y poser, sinon la petite : réglé dans Chrome seulement) ; la roue de l'année ; les cases de la page du mois (78 points, serrées) ; le
  volume des coups de l'horloge ; l'enfant comprend-il qu'il faut faire sonner la cloche quand c'est prêt ?
- Lot 5, le miroir : plier le papillon et promener le canard, l'enfant comprend-il tout seul ? ; dessiner sans modèle : la
  tolérance est-elle juste pour lui ? ; les points de la dernière planche (un carreau fait 78 points sur l'iPad de 11 pouces en
  paysage, 66 au moins sur le mini).
- Lot 5, l'orchestre : les instruments s'entendent-ils bien sur les haut-parleurs de l'iPad, à côté de la voix de Plume (les très
  graves : le tuba, la contrebasse, le didgeridoo ; les tout doux : le gong, le tambour ; d'après un calcul, sans l'iPad, ils
  restent de 8 à 16 décibels sous la voix) ? ; le concert reste-t-il en mesure dans Safari (réglé et mesuré dans Chrome) ? ;
  l'enfant pense-t-il à toucher le rideau pour réécouter ? ; l'ordre des instruments est-il le bon pour lui ?
- Validation finale : lever le doigt au coin du N, puis repartir du point vert ; l'enfant comprend-il « Recommencer » ? ; un vrai doigt sur les
  petits traits des dessins (les yeux du lapin, dix unités, 65 points au moins sur le mini) ; six ou sept objets à trier, est-ce trop d'un
  coup ? ; les nouvelles phrases des drapeaux (« Il ne reste que la bande de droite… »), jamais écoutées par une oreille humaine.
- Lot 7, les métiers : l'enfant comprend-il que le téléphone est un jouet, et qu'en vrai on n'appelle que si c'est grave ? ; rendre à chacun
  son outil et ranger une histoire au doigt ; les noms des métiers au féminin (« la maçonne », « la plombière ») sont-ils bien dits ? ;
  les métiers rares arrivent-ils trop tôt ?
- Lot 7, 1re partie : les nouvelles scènes du théâtre (le micro, la voiture de maman, le toboggan) se comprennent-elles sans aide ? ; les
  sauts de 2 en 2 en reculant arrivent-ils au bon moment ?
- Lot 6, les défis : glisser une pomme d'un panier à l'autre ; l'enfant voit-il qu'une grenouille pâle n'est plus là ? ; pense-t-il à
  partager les bonbons au doigt ? ; les histoires sans les objets (niveau 5) sont-elles trop difficiles juste après le niveau 4 ?
- Lot 6, les casse-têtes : glisser une image dans une case de la grille de quatre (87 points au moins, sur le mini) ; l'enfant touche-t-il
  les fiches d'indices pour les réentendre ? ; comprend-il la barre « il n'a pas » ? ; l'ordre des niveaux 4 à 6 (grilles, puis
  enquêtes) est une estimation ; « Premiers pas » : ranger, deux familles et ce qui va ensemble, est-ce à la portée d'un enfant de 3-4 ans ?
- [hypothèse] Chaque icône de l'écran d'accueil a son propre stockage, et supprimer une icône efface ses données.
  Toute la procédure de passage de la v1 à la v2 (sauvegarde copiée puis recollée) repose là-dessus, et les README
  (`v2` et `main`) le présentent comme acquis.
- Prochaine action : observer pendant l'essai ; si un problème apparaît, le reproduire dans Chrome par un test avant de
  corriger.

### 8.3 Mise à jour pendant une séance : la voix pourrait passer à celle de l'iPad [hypothèse]

- Constaté dans le code : le nouveau service worker prend la main tout de suite (`skipWaiting`, `clients.claim`) et
  efface les fichiers de voix et d'images que la nouvelle version n'utilise plus.
- Hypothèse (relecture de la livraison 5) : si une version change le pack de voix pendant qu'une séance est ouverte, la
  page encore ouverte peut demander un paquet effacé, qui n'est plus servi : Plume parlerait avec la voix de l'iPad
  jusqu'au prochain lancement. Sans effet quand le pack ne change pas (mêmes noms de fichiers).
- Jamais reproduit. Piste [proposition] : garder les anciens fichiers jusqu'au prochain démarrage. À vérifier d'abord
  avec `tests/e2e/miseajour.py`.

### 8.4 Démarrage peut-être lent sur un Wi-Fi faible [hypothèse]

- Constaté dans le code : la page est demandée au réseau sans délai maximum ; la copie gardée ne sert que si le réseau
  échoue.
- Hypothèse : réseau présent mais très lent → l'ouverture attend le réseau.
- Piste [proposition] : un délai (quelques secondes) puis la copie gardée.

### 8.5 Parcours de test instables sous charge

- Constaté : pendant la livraison 5, `appuis` a échoué dans une série de trois Chrome en parallèle (un double appui en
  portrait), et `seance` et `vivant` se sont montrés fragiles de la même façon ; cause supposée : un appui simulé qui
  arrive en retard sous la charge [hypothèse]. Série du 9 décembre, l'un après l'autre : les 21 parcours passés,
  ceux-là compris. Série du 17 décembre (lot G) : les 22 passés du premier coup, alors qu'une relecture faisait tourner
  d'autres Chrome à côté.
- Constaté au lot 5 : trois listes ensemble sur deux cœurs, c'est trop (`retours` et `ecoute` : un appui sur une île perdu) ; deux
  listes passent. `theatre` (la grande fête n'attend la fin de la scène que quatre secondes) et `vitrine` (une image
  passée trop vite ne se charge pas) échouaient pendant que la machine fabriquait la voix ou jouait un autre parcours ; seuls, ils
  passent. `vitrine` retourne maintenant voir les images qui manquent, et passe aussi sous la charge. Au lot 6, `theatre` a encore
  échoué deux fois pendant que d'autres tests tournaient, et `smoke` une fois, faute de mémoire (un `bun test` prend 1 Go) ; seuls, ils
  passent. À la validation finale de la livraison 6, `metiers` a échoué une fois avec quatre programmes à la fois, et `orchestre` une
  fois avec deux : un son en retard était pris pour l'aide suivante (son test attend maintenant le silence).
- Règle : lancer les parcours l'un après l'autre (`bash scripts/e2e.sh`) et relancer seul un parcours en échec avant
  de conclure à un bug.
- Tests unitaires : la CI n'ouvre pas les fichiers dans le même ordre que la machine de travail, et l'appli (`app.data`) est
  partagée entre eux. Constaté au lot 4 : un test qui laissait des données incomplètes passait ici et faisait échouer 24
  autres tests dans la CI. Un test garde les données entières, ou les remet. Pour rejouer l'ordre de la CI : copier le dépôt dans
  `/dev/shm` (un dossier y est lu du dernier fichier créé au premier), avec les tests créés dans l'ordre inverse du journal.
- Un test qui tire des milliers d'exercices peut passer cinq secondes, le délai de Bun, sur une machine lente (constaté au lot 5) :
  ces fichiers commencent par `setDefaultTimeout(20000)`.

### 8.6 Limites connues, acceptées jusqu'ici

- La sauvegarde contient le code parent en clair ; la clé API est gardée en clair sur l'appareil.
- Les histoires sur mesure sont lues par la voix de l'appareil (leur texte n'existe pas à l'avance).

### 8.7 Tolérances du tracé à régler sur de vrais tracés [hypothèse]

- Le miroir (lot 5) : tolérance 12 à 14 unités (11 pour un reflet, 1,5 de plus dans « Premiers pas »), 44 px au moins ;
  réglée sur des dessins simulés qui tremblent, se décalent et changent de taille (`tests/miroir.test.ts`), jamais sur ceux d'un
  enfant. Elle est large exprès : le bord d'une image voisine peut passer. Pour la régler : `TOL` dans
  `src/activities/miroir.ts`.
- Constaté : les seuils de la correction (tolérance 9 unités sur 100, couverture à 0,8 × la tolérance, trait fait à
  75 % couvert et 85 % pour un trait fermé, chaque morceau entre deux coins à 75 %, morceau oublié au plus 15 %, suivi
  sur 40 %, toucher sous 4 unités, point du tréma à 0,7 × la tolérance, la moitié de l'encre à moins de 1,35 × la
  tolérance, pas plus de 20 unités d'encre hors du modèle par trait, gribouillis au-delà de 2,5 fois ce qu'un trait
  d'encre couvre, trait « loin » sous 35 %) et le choix du doigt quand une paume est posée ont été réglés sur des tracés simulés
  (tests), jamais sur le doigt d'un enfant. Le texte copié les rappelle (`reglages`).
- Écrire sans modèle (niveaux 4 et 5 des chiffres de Basile) : `verifierChiffre` lit le 1 en simple barre, le 1 avec
  un socle, le 7 barré, un 0 étroit, des chiffres penchés et des chiffres avec une petite tache (tests). Ses seuils
  (`LECTURE`) sont réglés sur les modèles déformés (penchés, étirés, tremblés) : 98 % des chiffres bien faits sont lus
  justes, un autre chiffre est pris pour le bon 1,3 fois sur 100 (surtout 5 et 6, 6 et 8, 1 et 7). Jamais essayé avec
  de vrais chiffres d'enfant [hypothèse].
- Cursive : le sens morceau par morceau, le sens de rotation des ronds (`ROND_CURSIF`) et l'ordre des points, barres
  et accents (après le mot entier, `datesDesTraits`) sont réglés sur des tracés simulés ; un doigt qui dérive de deux à
  trois unités, une lettre faite en deux ou trois morceaux ne font jamais dire « à l'envers » (tests). La tolérance
  minimale des activités (`TOL_MIN_PX`, 30 px) est une hypothèse : le f garde 24 px de couverture (36 à 47 px pour une
  capitale) et reste le plus exigeant. Le calcul d'un mot coûte 30 à 70 ms par trait levé dans Chrome, sur cette
  machine chargée [non vérifié sur iPad].
- Le x attaché : son deuxième arc est rangé avec les traits faits après le mot, et un mot avec un x se lie mal (la
  lettre suivante démarre trop haut). Aucun niveau ni aucun mot ne l'utilise ; à reprendre avant d'en mettre un.
- Dans les activités, l'enfant peut tracer pendant que le crayon montre le geste ; sur la page d'essai, non. À observer :
  un enfant qui trace en même temps que le crayon, ou qui attend qu'il ait fini [non vérifié sur iPad].
- Les mots en lettres attachées (niveau 6) : un corps de 21 à 40 unités, plus petit qu'une lettre seule ; la lettre la
  plus petite d'un mot fait environ 90 px de haut en portrait [hypothèse : assez grand pour le doigt].
- Constaté : sur le corps pâle, les repères (trait fait, petits points, point vert) contrastent à 3:1 au moins ; à
  observer pendant l'essai.
- [hypothèse] Le tracé exact des lettres cursives est un choix de l'appli, proche des modèles usuels de l'école : à
  valider par le propriétaire (aperçu envoyé le 19 décembre). La tolérance de la cursive (0,28 × le corps, entre 4,5 et
  9 unités) n'a été réglée que sur des tracés simulés ; le f, petit (corps de 15 unités), sera le plus dur au doigt.
- [hypothèse] Safari donne la taille du contact (`width`, `height` des événements du doigt) ; si non, seule la
  position compte pour écarter une paume. Le texte copié de la page d'essai le dira (`i.w`, `i.h`).
- Prochaine action : l'essai `#essai-trace` avec l'enfant (six lettres, quatre chiffres, six cursives, paysage et
  portrait), le texte « Copier les tracés » collé dans la conversation, puis régler les seuils ; et les deux activités
  sur l'iPad (liste du compte rendu du 22 décembre).

---

## 9. Feuille de route

**Livraison 6, décidée le 19 décembre** (plan et décisions D22 à D37) : sept lots, chacun utilisable seul.

1. **Le tracé** (fait le 22 décembre) : la brique « doigt », la correction du tracé, la page d'essai, la cursive,
   « J'écris avec Mona » et « Les chiffres de Basile ». Reste : régler les seuils sur l'essai avec l'enfant (8.7).
2. **Les sons** (fait le 22 décembre) : les sons de Mona en vraie voix (D23), les sons suivis (D24), « Premiers pas » pour
   un enfant plus jeune (D32). Reste : voir avec un vrai enfant si la règle « semble acquis » avance au bon rythme.
3. **Le corps et l'espace** (fait le 23 décembre) : « Mon corps » ; l'île du Ciel (carte à huit îles, Nova) et « Le voyage
   dans l'espace ». Reste : voir avec l'enfant les petites cibles et les gestes du ciel (8.2).
4. **Le temps** (fait le 23 décembre), dans l'île du Ciel : « L'horloge de Nova » (D28) et « Le calendrier de Nova ». Reste :
   voir avec l'enfant les aiguilles au doigt et la page du mois (8.2).
5. **L'Atelier de Kiki** (fait les 23 et 24 décembre) : le miroir refait (D37), puis l'orchestre (D33). Reste : voir avec l'enfant la
   tolérance du dessin au miroir, et l'ordre des instruments, du plus connu au plus rare (8.2).
6. **Raisonner** : les casse-têtes de Rico et les défis de Basile (faits le 24 décembre).
7. **Les métiers** (fait le 29 décembre), sur l'île des Découvertes, après de nouveaux exercices dans sept sortes anciennes. Reste : voir avec
   l'enfant le téléphone pour de faux et l'ordre des métiers (8.2).

Les sept lots sont faits, et la **validation finale** aussi (29 décembre, avec cinq retours du propriétaire).

**Une autre voix pour Plume** (D42, faite le 31 déc. 2026), à la demande du propriétaire. Reste à noter ce qui sonne faux à l'usage : un mot mal dit se corrige
dans `voix/prononciation-google.json`, au lot suivant (`docs/voix-google.md`).

Après la livraison 6, ordre proposé [proposition] :

1. **Essai avec l'enfant** (8.1) et observation des points de 8.2, dont le lot G (la glace du volcan, « Touche-le »).
   Dépend du propriétaire.
2. **Corrections issues de l'essai**, par lots (le lot G est fait ; les suivants : H, I…). Dépend de 1.
3. **Décision sur la v1** (D20), et une étiquette pour la v2 (par exemple `v2.0` sur `1d78678`, pour pouvoir y
   revenir, et une autre sur la validation finale de la livraison 6 ; seule `v1.0` existe). Dépend du propriétaire ; rien à coder.
4. **Robustesse des mises à jour et du démarrage** (8.3, 8.4), seulement si observé ou si le propriétaire le veut.
5. Récapitulatif en images de fin de séance, tambour des chants repeint (2.3), si le propriétaire les priorise.
6. Dette technique (section 7), au passage, quand on touche la zone concernée.

---

## 10. Méthode de travail et collaboration

### 10.1 Avec le propriétaire

- [constaté] Il écrit en français, souvent depuis son téléphone : réponses courtes, tutoiement, sans jargon ; un
  résultat qu'il peut juger (captures, ce qu'il doit tester sur l'iPad), pas un récit des étapes.
- [constaté] Ses retours viennent des essais avec l'enfant sur l'iPad. Avant un travail long : reformuler, proposer un plan par lots avec les
  questions qui lui reviennent (ses réponses deviennent des décisions), puis attendre sa réponse.
- Ne jamais présenter une hypothèse comme un fait ; dire ce qui n'a pas pu être vérifié (en particulier sur l'iPad).

### 10.2 Déroulé d'un lot

1. Lire ce fichier, puis ce que le README et les commits des lots disent de ce qu'on change (carte des documents),
   le code, et l'en-tête de ses tests.
2. Pour un bug : le reproduire par un test qui échoue (unitaire ou parcours Playwright) avant de corriger.
3. Coder sur `v2`, en gardant le contrat des activités et les repères des tests ; ajouter ou adapter les tests.
4. Si une phrase de Plume change ou apparaît : refaire le pack de voix et vérifier la couverture à 100 % (10.4).
5. Si une image change ou apparaît : la fabriquer avec l'atelier (10.5).
6. Lancer toutes les vérifications (10.3), captures avant et après des écrans changés, paysage et portrait.
7. Relecture indépendante : un relecteur qui n'a pas vu le travail (un agent neuf, ou à défaut une autre session) relit
   le changement et les tests, cherche ce qui casse, vérifie les affirmations des documents ; corriger ses constats.
8. Mettre à jour le README (une section par lot ou par retour d'essai), les documents de `docs/design/` concernés, et ce
   fichier (sections 2, 7, 8, 9).
9. `bun run build`, committer `dist/` avec le code (message en français, ce qui change et pourquoi), envoyer avec
   `git -c push.negotiate=true push origin v2`.
10. Vérifier la CI : `gh run list -R MusShadow/archipel -L 4` (« Vérifier » puis « Publier Archipel » réussis), et que le
    journal de publication cite le nouveau commit (`gh run view <id> --log | grep <commit>`).
11. Rendre compte au propriétaire : ce qui a changé, captures, ce qu'il faut tester sur l'iPad, ce qui n'a pas pu être
    vérifié.

### 10.3 Vérifier (à lancer avant chaque commit)

Durées mesurées le 9 décembre 2026 dans l'environnement cloud de Claude (le 17 décembre pour `intrus`) :

| Commande | Ce qu'elle vérifie | Durée |
| --- | --- | --- |
| `bun install --frozen-lockfile` | dépendances de développement | quelques secondes |
| `bun test` | 1 191 tests unitaires (moteur, contenus, voix, activités, données, tracé, sons, corps, espace, temps, miroir, orchestre, casse-têtes, défis, métiers) | environ 8 min (une de plus avec les outils de la voix) |
| `tsc --noEmit -p .` (la CI : `npx -p typescript@7.0.2 tsc --noEmit -p .`) | types | environ 1 s |
| `bun run build` puis `git status` | `dist/` à jour (à committer) | environ 1 s |
| `bash scripts/e2e.sh` | les 35 parcours de bout en bout, l'un après l'autre (ouvrent `dist/index.html` : construire avant) | environ 160 min (dont `metiers` 15 min, `cassetetes` 18 min, `defis` 15 min, `vivant` 13 min, `temps` 15 min, `orchestre` 6 min, `miroir` 7 min, `voix_ecrans` 6 min, `espace` 9 min, `corps` 8 min, `intrus` 8 min, `jeux` 5 min et `sons` 4 min) |
| `bash scripts/e2e.sh accessibilite` | 112 écrans, axe-core, cibles au doigt ; la bulle de Plume pour chacun des 33 lieux, dans les deux sens | environ 10 min |
| `python3 tests/e2e/performances.py` | 60 images par seconde (machine au calme, rien d'autre ne tourne) | environ 7 min |
| `bash scripts/e2e.sh smoke volcan` | seulement les parcours nommés | selon les parcours |
| Sur `main` : `bash scripts/assembler.sh <dossier v1> <dossier v2> site && python3 tests/cohabitation.py site` | les deux applis côte à côte, en ligne et hors ligne | quelques minutes |

Les journaux des parcours vont dans `/tmp/archipel-e2e/` (variable `LOGS`).

### 10.4 Changer ce que dit Plume

Procédure complète : README, « Refaire le pack de voix », et `docs/reprise-voix.md`. L'essentiel :

```sh
bun scripts/voix/inventaire.ts       # tout ce que dit Plume → voix/inventaire.json
bun scripts/voix/clips.ts            # clips à enregistrer → voix/clips.json
python3 scripts/voix/generer.py --envoyer   # ne fabrique que les clips nouveaux (reprend le pack publié) → public/voix/ ; code 3 : relancer
bun run build
SEED=42 ITEMS=40 OUT=/tmp/inv42.json bun scripts/voix/inventaire.ts
bun scripts/voix/couverture.ts /tmp/inv42.json   # doit donner 100 %
python3 scripts/voix/finales.py      # consonnes finales prononcées par erreur
```

Puis committer `dist/`, `public/voix/` et `voix/` avec le code (`docs/reprise-voix.md`, étape 7).

La voix vient de Google : lire `docs/voix-google.md` d'abord, dans une session de l'environnement « Archipel ». Sans `--envoyer`, `generer.py` ne fait
qu'un essai à blanc.

L'inventaire joue au hasard : il ne suffit pas. Chaque activité écrit la liste **complète** de ses phrases (`voiceLines()`), déclarée dans
`COMPLETE` (`scripts/voix/clips.ts`) : une phrase nouvelle s'y ajoute avec le code, surtout celles qui dépendent de l'état du jeu (la dernière
bande d'un drapeau, le dernier objet, la deuxième erreur). `bun scripts/voix/parties.ts` joue de vraies parties au hasard et nomme toute
phrase sans enregistrement.

`tests/voix.test.ts` échoue si une consigne, un indice, une réussite ou une réponse lue n'a pas sa voix. Un mot mal
prononcé se corrige dans `voix/prononciation-google.json` (sa prononciation, en alphabet phonétique). Chaque clip est contrôlé par une reconnaissance vocale ; les clips
douteux sont listés dans `voix/rapport.json` : les réécouter.

### 10.5 Changer une image

`python3 scripts/illustration/fabriquer.py` (personnages, îles, éléments) et `python3 scripts/illustration/imagier.py`
(imagier). Prérequis, modules et règles de dessin : `scripts/illustration/LISEZMOI.md`. Les catalogues générés
(`src/illustrations.ts`, `src/imagier.ts`) ne se modifient pas à la main.

### 10.6 Pièges connus

- Oublier `bun run build` avant de committer : la CI échoue (`dist/` pas à jour), rien n'est publié.
- Lancer les parcours sans avoir construit : ils testent l'ancien `dist/`.
- La voix naturelle ne marche pas en `file://` : les parcours de la voix passent par un serveur local.
- Écrire le nom d'une lettre dans une phrase de Plume : la voix le dirait. Un son s'écrit `son("m")` (`src/voix.ts`), et le
  morceau de phrase qui l'attend finit par « … » (`docs/reprise-voix.md`, « Les sons des lettres »).
- Créer un fichier de tests au nom déjà pris : `tests/sons.test.ts` vérifie les rimes (v1), `tests/sons_mona.test.ts` les
  sons des lettres.
- Changer une phrase sans refaire la voix : test en échec, et sur l'iPad la phrase passe par la voix de l'appareil.
- Croire l'inventaire de la voix complet : il ne dit que ce que le hasard lui a fait jouer (« Il ne reste que la bande de droite… » a manqué
  depuis la première version). Toute phrase nouvelle va dans la liste de son activité (10.4).
- Écrire un test avec une partie tirée au hasard sans graine : il échoue une fois sur mille, un jour, sans raison (`enPartie(…, graine)`).
- Écrire une clé `archipel.…` ou un cache `archipel-…` : c'est le stockage de la v1.
- Mettre un vrai prénom, une vraie sauvegarde ou une clé dans un test ou une capture : le dépôt est public.
- Appeler Google à la main (`curl`…), assouplir le compteur, ou effacer sa branche `compteur-google` : le 0 € ne tient que par lui
  (`docs/voix-google.md`).
- Lancer les performances en même temps qu'autre chose : les mesures ne valent plus rien.
- Sur l'iPad, Safari traite le son des pages comme un son d'ambiance : voir le README, « Sur l'iPad », avant de toucher
  à l'audio (`navigator.audioSession`, relance du son au toucher, lecteur de secours).

### 10.7 Préparer une nouvelle version

- Nommer [proposition] : les retours d'un essai continuent les lettres (lot H, I… ; le lot G est fait) ; un chantier
  plus large devient une livraison, dont les lots sont numérotés (la livraison 6 : lots 1 à 7) ; une étiquette `v2.x`
  sur chaque version publiée, si le propriétaire le veut (section 9).
- Faire évoluer les données [proposition] : un champ nouveau est facultatif, avec sa valeur par défaut dans
  `normalize()` (`src/services.ts`) ; ne jamais renommer ni retirer un champ sans reprendre les anciennes données ; ne
  changer `version: 1` qu'avec une migration ; vérifier qu'une ancienne sauvegarde se restaure toujours
  (`tests/validation-finale.test.ts`, `tests/e2e/donnees.py`), et les progrès de la v1 aussi (`readV1()`).
- Captures avant et après (le `dist/` committé d'un ancien commit suffit, inutile de le reconstruire) :

  ```sh
  git worktree add /tmp/avant 1d78678
  python3 tests/e2e/captures5.py /tmp/avant/dist/index.html /tmp/captures-avant   # seize écrans, paysage et portrait
  python3 tests/e2e/captures5.py dist/index.html /tmp/captures-apres
  git worktree remove /tmp/avant
  ```

- Un seul fichier de tests : `bun test tests/volcan.test.ts`. Trouver les tests d'une activité :
  `grep -ln volcan tests/*.ts tests/e2e/*.py` (les fichiers sont nommés par activité ou par lot).
- Ajouter une activité : README, fin de la section « Organisation du code ».

---

## 11. Ce qui manque ou reste incertain

- Le résultat de l'essai avec l'enfant (8.1) : inconnu à ce jour.
- Tout le comportement sur un vrai iPad listé en 8.2.
- Les hypothèses 8.3 et 8.4 : jamais reproduites.
- La décision sur la v1 (D20) : proposée, pas confirmée.
- Les alternatives étudiées pour la v1 (D1) : dans la proposition de la v1 (document externe), pas dans le dépôt.
- La raison exacte du choix des marionnettes plutôt que des vidéos (D17) : non écrite.
- Les tolérances du tracé sur le doigt d'un enfant (8.7).
- La voix de Google (D42) : que le gratuit du mois passe avant le crédit d'essai n'est pas vérifié ; cela se lit sur la facture du propriétaire, quand le détail par service y est arrivé.

---

## 12. Reprendre le projet

### 12.1 Quel assistant

1. **Un assistant qui a accès au dépôt et à un terminal** : la bonne façon. Avec Claude, il suffit d'ouvrir une
   nouvelle conversation et d'y coller le message ci-dessous : il nomme le dépôt, et Claude l'ajoute lui-même à la
   conversation (une carte peut demander de confirmer). Le droit d'écrire vient de la connexion GitHub du compte
   claude.ai du propriétaire ; si elle manque, Claude le dit, et il faut reconnecter GitHub dans les réglages de
   claude.ai (Connecteurs). Un autre agent de code doit avoir le droit d'écrire sur `MusShadow/archipel`. Dans les deux
   cas, il faut l'environnement de la section 3.5 pour tester. Rien d'autre à fournir que le message (et les captures
   du bug).
2. **Un assistant sans accès au dépôt** (simple conversation) : lui donner `PROJECT_CONTEXT.md`, le `README.md`, et les
   fichiers concernés (pour un bug d'activité : `src/activities/‹activité›.ts`, son test, `src/host.ts`). Il peut
   expliquer et proposer des modifications, mais ne peut ni lancer les tests, ni refaire la voix, ni construire : il
   faut ensuite un assistant du cas 1 pour appliquer, vérifier et publier.
3. Les documents privés (mode d'emploi, plan, comptes rendus) ne sont lisibles que par une session Claude du compte du
   propriétaire ; pour un autre assistant, les exporter (PDF ou Markdown) si besoin.

### 12.2 Message pour corriger un bug

```text
Tu reprends Archipel 2, l'appli éducative de mon enfant : dépôt GitHub MusShadow/archipel, branche v2.
Lis d'abord PROJECT_CONTEXT.md (à la racine) en entier, puis ce qu'il indique pour ce sujet.
Les règles de sa section 0 ne se discutent pas.

Bug constaté sur l'iPad :
- Où : [île, activité, niveau si connu, ou écran]
- Ce que j'ai fait : [étapes]
- Ce qui s'est passé : [ce qu'on a vu ou entendu]
- Ce que j'attendais : [comportement attendu]
- Fréquence : [toujours / parfois / une fois] ; orientation : [paysage / portrait]
[capture d'écran ou vidéo jointe si possible]

Reproduis d'abord le bug par un test qui échoue, puis corrige. Ne présente pas une hypothèse comme un fait.
Suis la méthode de PROJECT_CONTEXT.md (section 10) : vérifications, voix si une phrase change, documentation,
construction, commit en français, envoi sur v2, CI. Dis-moi ensuite ce que je dois tester sur l'iPad.
```

### 12.3 Message pour une nouvelle version

```text
Tu reprends Archipel 2, l'appli éducative de mon enfant : dépôt GitHub MusShadow/archipel, branche v2.
Lis d'abord PROJECT_CONTEXT.md (à la racine) en entier, puis les documents qu'il indique.
Les règles de sa section 0 ne se discutent pas, ni les décisions marquées « figée ».

Je veux préparer une nouvelle version. Ce que je souhaite, par ordre d'importance :
1. [retour de l'essai ou fonctionnalité]
2. [...]
Ce qui ne doit pas changer : [...]

Avant de coder, propose-moi un plan par lots : ce qui change, fichiers touchés, voix et images à refaire, tests,
risques, et les questions qui me reviennent. Attends ma réponse. Ensuite, lot par lot, suis la méthode de
PROJECT_CONTEXT.md (section 10), y compris la relecture indépendante, et mets ce fichier à jour à la fin.
```

### 12.4 Message pour une question, sans rien changer

```text
Tu reprends Archipel 2 (dépôt GitHub MusShadow/archipel, branche v2). Lis PROJECT_CONTEXT.md en entier.
Ne modifie rien. Ma question : [...]
Dis ce qui est vérifié dans le code et ce qui est une hypothèse.
```

---

## Glossaire

| Terme | Sens |
| --- | --- |
| Île, hôte | une des huit îles et le personnage qui y accueille (Plume, Basile, Mona, Rico, Octave, Kiki, Pico, Nova) |
| Lieu, emplacement, quartier | sur une île : le dessin d'une activité, l'une des six places du décor, un groupe de six lieux au-delà |
| Activité, niveau | un jeu (`ActivityModule`) et son palier dans l'escalier de difficulté |
| Compétence, domaine, maîtrise | ce qu'on apprend (110), ses huit familles, son état (nouveau → consolidée) |
| Mission | île entourée sur la carte, proposée par le moteur |
| Séance, soleil, repos | une session de jeu, sa durée qui s'affiche, l'heure de pause après une séance complète |
| Indice, oreille, points | l'aide graduée, le bouton qui redit la consigne, les ronds de progression d'une partie |
| Gommette, fête, grande fête | récompense d'une partie, scène après une bonne réponse, scène de la dernière réussite |
| Scène de partie | la petite scène que l'enfant fait vivre au début ou à la fin d'une partie (volcan, goutte, déchets ; la gym du pantin ; le compte à rebours ; les coups de l'horloge ; le grand arbre ; le miroir rond), ou juste avant un exercice (la visite des planètes ; la petite aiguille qui parle ; le train de la semaine ; le papillon qu'on plie ; le canard et son reflet ; le téléphone d'Octave), ou à la fin (Octave et ses chapeaux) |
| Marionnettes, figurines | personnages peints animés par l'appli ; personnages en pied du théâtre de Pico |
| Défi hors écran | ce que l'enfant fait après la séance, sans écran |
| Carnet | gommettes, dessins et passeport de l'enfant |
| Grand départ | première aventure, qui règle les niveaux de départ |
| Compagnon de voyage | l'animal qui accompagne l'enfant (chapeau à sa couleur) |
| Mode accompagné | astuces pour l'adulte affichées pendant les activités |
| Pack de voix, clip | les phrases de Plume enregistrées à l'avance, et une phrase ou un morceau de phrase |
| Inventaire, couverture | tout ce que dit Plume, et la part dite en entier par la voix naturelle |
| Studio voix | les phrases que le parent enregistre lui-même (bonjour, bravo, effort, au revoir) |
| Histoires sur mesure | histoires écrites par l'API Claude avec la clé du parent |
| Atelier d'illustration, imagier, vitrine | la fabrique des images, les images des mots, la page cachée du système de design |
| Livraison, lot | une étape de la refonte (0 à 5) ou la livraison 6 (nouveaux contenus) ; un paquet de retours d'essai (A à G) ou une partie d'une livraison (lots 1 à 7 de la livraison 6) |
| Son connu, acquis | connu : le parent l'a confirmé (`knownK`) ; « semble acquis » : l'enfant l'a montré et retrouvé deux jours |
| Mot repère | le mot et l'image toujours associés à un son (moto pour le son de M) |
| Coquillages, bulles | les réponses qui parlent de « Qu'est-ce que c'est ? » (Mona), de « Comment ça s'appelle ? » (Pico, Nova) et de « Quelle heure est-il ? » (Nova) : elles disent un son, un nom ou une heure, sans l'écrire |
| Étape | un pas d'un exercice qui en a plusieurs (la pomme, d'un organe à l'autre ; les planètes à ranger) : sa question, ses aides, ses essais |
| Rang, parade, rencontre | la notoriété d'un instrument, de 1 (le piano) à 4 (la sanza), ou d'un métier, de 1 (la boulangère) à 3 (l'archéologue) ; dans l'orchestre de Kiki, trois instruments nouveaux à écouter au début d'une partie ; un seul, juste avant sa première question |
| Sorte | la sorte d'un exercice (ranger, peser, l'intrus…) : elle se tire d'abord, comme le niveau la dose, puis l'hôte cherche le plus frais de cette sorte |
| Leurre, intrus, coupable | les casse-têtes de Rico : une réponse fausse, vraiment fausse ; celui des quatre qui ne va pas avec les autres ; celui que les indices désignent |
| Bord, repères, copie | le miroir de Kiki : le contour de la moitié à dessiner ; ses points verts (niveau 3) ; l'erreur classique, la moitié recopiée sans être retournée |
| Zone, pivot, trajet | le contour d'une partie à toucher, l'axe d'une pièce du pantin, le chemin de la pomme : relevés sur les dessins par l'atelier, au catalogue des images |
| Explorateur, Premiers pas | les deux parcours d'un profil ; le second est pour un enfant plus jeune (3-4 ans) |
| Tracé, planche, brique « doigt » | l'écriture au doigt sur un modèle ; la surface où l'on trace ; le code commun qui suit un seul doigt |
| Relecture indépendante | relecture d'un changement par un agent neuf, qui n'a pas vu le travail |
| Cohabitation | v1 et v2 sur le même site, chacune avec son stockage |
| Accès guidé | réglage de l'iPad qui verrouille l'appareil sur l'appli |

---

## FIRST ACTIONS FOR THE NEXT SESSION

1. Lire ce fichier en entier, puis ce que le README et les commits des lots disent de ce que la demande touche (carte
   des documents), le code, et l'en-tête de ses tests.
2. Vérifier l'état : `git log --oneline -3` sur `v2` (la validation finale, au-dessus de `cfbc8d1`, ou plus récent),
   `git status` propre, `gh run list -R MusShadow/archipel -L 4` au vert.
3. Vérifier la base avant tout changement (comme la CI) : `bun install --frozen-lockfile && bun test && npx -p typescript@7.0.2 tsc --noEmit -p . && bun run build && git diff --exit-code --stat -- dist`.
4. Si la demande ne le dit pas, demander au propriétaire ce qu'a donné l'essai avec l'enfant sur l'iPad (8.1, 8.2) et
   l'essai du tracé (8.7) ; la livraison 6 est finie : la suite est en section 9.
5. Bug : le reproduire par un test qui échoue avant de corriger. Nouvelle version : proposer un plan par lots avec les
   questions, et attendre la réponse.
6. Avant de finir : vérifications (10.3), voix si besoin, documentation et ce fichier à jour, construction, commit en
   français, envoi sur `v2`, CI et publication vérifiées, compte rendu avec ce qu'il faut tester sur l'iPad.
