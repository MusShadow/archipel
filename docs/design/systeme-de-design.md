# Système de design d'Archipel 2

Chaque valeur visuelle d'Archipel 2 est définie une seule fois, dans `src/design/jetons.ts`, et posée en variables CSS au démarrage. Les composants de `src/design/composants.ts` ne lisent que ces variables. La vitrine (`…/v2/#vitrine`) montre tout en taille réelle, et les tests (`tests/design.test.ts`) vérifient les règles.

La direction artistique qui justifie ces choix est dans `identite-visuelle.md`.

## Unité d'écran

`--u` vaut 1 px sur l'écran de référence, 1180 × 820 (iPad Air en paysage) : `min(100vw / 1180, 100vh / 820)`. Sur l'iPad Pro 11, 1 u ≈ 1,01 px.

Les tailles s'écrivent en u avec un minimum en px pour les petits écrans : `max(16px, calc(var(--u) * 22))`. En portrait, la référence devient 860 × 1180 : `min(100vw / 860, 100vh / 1180)`.

## Couleurs

### Îles : quatre tons

| Île | clair (fonds) | vif (repère) | foncé (texte, fond d'un texte blanc) | ombre (bords) |
|---|---|---|---|---|
| Nombres | `#D3E5FB` | `#3D8BEA` | `#236EC5` | `#1B4D89` |
| Mots | `#FFE0D3` | `#FF7F50` | `#BB4816` | `#833414` |
| Port des Voyages | `#CFEFF1` | `#1FA9B5` | `#12737B` | `#0D5A60` |
| Énigmes | `#E6DEFA` | `#8C6BE0` | `#7959C6` | `#543F8A` |
| Découvertes | `#D5F0E1` | `#34B37A` | `#007D4B` | `#005532` |
| Atelier | `#FFEDC2` | `#FFC145` | `#976100` | `#694400` |
| Cœur | `#FBD9E7` | `#E85D9A` | `#BC3C77` | `#852D54` |
| Ciel (livraison 6, lot 3) | `#DCE1F7` | `#4457B8` | `#33439A` | `#222D6E` |

- Variables : `--ile-<île>-<ton>`, par exemple `--ile-mots-fonce`.
- Les tons « clair » et « vif » des sept premières îles sont ceux de la v1 : l'enfant les connaît, un test le vérifie.
- Le vif n'est **jamais** une couleur de texte. Pour du texte coloré, on prend le foncé.

### Neutres

| Jeton | Valeur | Usage |
|---|---|---|
| `--creme` | `#FFF7EA` | fond des écrans de l'enfant |
| `--papier` | `#FFFDF8` | cartes, bulles, ce qu'on lit |
| `--surface` | `#FFF8EC` | boutons et pastilles album |
| `--sable` | `#F3E7D3` | second plan |
| `--bord` | `#E2CBA6` | bord des éléments album |
| `--trait` | `#E4D9C5` | séparations discrètes |
| `--encre` | `#273043` | texte principal (12,4 pour 1 sur crème) |
| `--encre-douce` | `#4A5468` | texte secondaire |
| `--mer` | `#BFE8EE` | eau en aplat |
| `--voile` | `rgba(39, 48, 67, 0.45)` | derrière une fenêtre |

### Retours

- **Juste** : anneau `--juste` (`#34B37A`), halo `--juste-halo`, petit rebond de 400 ms.
- **Essai** : la carte balance (classe `wobble`), aucune couleur.
- **Jamais de rouge** : un test refuse les rouges dans les composants.

### Contraste

Chaque paire texte / fond utilisée par les composants atteint **au moins 4,5 pour 1** (WCAG AA). La liste est dans `pairesDeTexte()` et vérifiée par les tests :

- encre et encre douce sur crème, papier, surface, sable ;
- blanc sur chaque foncé ;
- chaque foncé sur crème et sur papier ;
- encre sur chaque clair.

## Textes

| Jeton | Police | Graisse | Taille | Minimum | Usage |
|---|---|---|---|---|---|
| `--texte-titre-ecran` | Baloo 2 | 800 | 56 u | 32 px | grand titre d'écran |
| `--texte-titre` | Baloo 2 | 800 | 40 u | 26 px | titre, ruban |
| `--texte-sous-titre` | Baloo 2 | 700 | 30 u | 20 px | nom d'activité |
| `--texte-etiquette` | Baloo 2 | 700 | 22 u | 16 px | pastilles, boutons texte |
| `--texte-lecture-grande` | Andika | 400 | 104 u | 44 px | mot à lire |
| `--texte-lecture` | Andika | 400 | 40 u | 24 px | phrase à lire |
| `--texte-bulle` | Andika | 400 | 28 u | 19 px | bulle de Plume |
| `--texte-adulte` | Inter | 400 | 15 u | 15 px | astuces, espace parent |
| `--texte-adulte-titre` | Inter | 700 | 24 u | 22 px | titres pour l'adulte |

- Chaque jeton est un raccourci `font` complet : `font: var(--texte-titre)`.
- Les familles seules : `--police-titre`, `--police-lecture`, `--police-adulte`.

### Polices embarquées

- `public/polices/` contient l'alphabet latin et le latin étendu, en woff2, avec les licences SIL OFL.
- `src/index.html` les déclare (`@font-face` avec `unicode-range`) et précharge les trois plus utilisées.
- Chaque adresse de police porte son empreinte (`?v=…`). Le service worker garde les polices dans leur cache, `archipel2-polices`, d'une version à l'autre : l'alphabet latin dès l'installation, les variantes latin-ext au premier usage (seulement si un prénom en a besoin).

## Espacements, rayons, ombres

**Espacements** : `--esp-1` à `--esp-8` valent 4, 8, 12, 16, 24, 32, 48 et 64 u, avec un minimum de 60 % en px.

**Rayons** :

| Jeton | Valeur |
|---|---|
| `--rayon-petit` | 14 u |
| `--rayon-moyen` | 22 u |
| `--rayon-grand` | 32 u |
| `--rayon-pilule` | 999 px |

**Ombres**, toujours chaudes, la lumière venant d'en haut à gauche :

| Jeton | Valeur | Usage |
|---|---|---|
| `--ombre-posee` | `0 3px 0 rgba(122, 86, 50, .20)` | bouton, pastille : l'élément est posé sur la page |
| `--ombre-douce` | posée + flou de 24 px | carte qui se détache |
| `--ombre-haute` | `0 18px 42px rgba(74, 52, 30, .24)` | fenêtre au-dessus de l'écran |
| `--ombre-reflet` | `inset 0 2px 0 rgba(255, 255, 255, .65)` | arête éclairée en haut |

## Cibles tactiles

| Jeton | Valeur | Usage |
|---|---|---|
| `--cible-min` | 84 u, au moins 58 px | minimum de tout ce que l'enfant touche (≈ 1,6 cm sur l'iPad, 1,5 cm en portrait) ; les gros boutons (« Au revoir Plume ! », « Dans mon carnet »…) font au moins `--cible-min` et 78 px |
| `--cible-bouton` | 86 u | boutons ronds |
| `--cible-petit` | 56 u, au moins 44 px | actions de l'adulte seulement (≈ 1,1 cm) : jamais pour l'enfant |

Les pastilles gardent leur dessin (58 u de haut) mais touchent plus large : 12 u de chaque côté, et au moins la hauteur d'une cible. Le test de la vitrine mesure la zone réellement touchée de chaque cible (au moins 78 px, soit 1,5 cm), en paysage et en portrait.

Même règle pour les nénuphars : leur zone de toucher déborde en hauteur, et en portrait l'étang passe sur deux rangées (0 à 5, puis 6 à 10), parce que onze cibles de 1,5 cm ne tiennent pas dans la largeur. Sur la carte, une île répond sur son dessin (une ellipse autour de l'île et de son repère) et sur son nom, posé au-dessus des îles voisines ; Plume, posée sur l'île de la mission, laisse passer les appuis, et sa bulle se place là où elle ne cache ni un nom ni les boutons du haut.

## Mouvement

| Jeton | Durée | Usage |
|---|---|---|
| `--duree-appui` | 120 ms | enfoncement d'un bouton |
| `--duree-court` | 200 ms | changement d'état |
| `--duree-moyen` | 300 ms | apparition |
| `--duree-long` | 400 ms | réussite (rebond) |
| `--duree-ecran` | 350 ms | changement d'écran |
| `--duree-battement-plume` | 1100 ms | un aller du battement d'ailes |
| `--duree-respiration` | 3200 ms | respiration des personnages |
| `--duree-vol-plume` | 1200 ms | Plume vole vers l'île de la mission, sur la carte (mouvement d'ambiance) |
| `--duree-coucher-soleil` | 8000 ms | fin de séance : le soleil descend derrière l'horizon, une seule fois |
| `--duree-inspire` | 4300 ms | coin calme : Pico gonfle doucement, le halo grandit |
| `--duree-souffle` | 5300 ms | coin calme : Pico se repose, le halo rapetisse (l'expiration est plus longue) |

Courbes :

- `--courbe-douce` : arrivée qui ralentit ;
- `--courbe-rebond` : léger dépassement, pour une réussite ;
- `--courbe-calme` : aller-retour d'ambiance.

Le réglage « Réduire les animations » de l'iPad arrête tout. **Le personnage-guide est l'élément le plus calme de l'écran.**

### Livraison 4 : le vol de Plume et le décor vivant

Ces jetons sont dans `MOUVEMENTS` (`src/design/jetons.ts`) ; les feuilles de style les lisent directement.

| Jeton | Durée | Usage |
|---|---|---|
| `volChoixMin`, `volChoixMax` | 600 à 1000 ms | Plume vole vers l'île que l'enfant a choisie, selon la distance (ouverture directe si « Réduire les animations ») |
| `nuages` | 46 s (de 38 à 54 s selon le nuage) | les nuages dérivent, aller-retour |
| `houle` | 6,5 s | deux jeux de reflets s'allument l'un après l'autre : la mer ondule |
| `etincelle` | 5,2 s | une étincelle s'allume et s'éteint sur la mer |
| `palmes` | 5,2 s | les palmes se balancent autour du haut du tronc |
| `bateau` | 3,6 s | le bateau tangue |
| `papillon` | 1,6 s | un battement d'ailes de papillon (un aller) |
| `respiration` | 3,2 s | les hôtes respirent, sur leur île et dans les activités |
| `clignement` | 5,6 s | un clignement d'yeux par cycle (les yeux fermés environ 140 ms) |
| `salut` | 1,8 s, une seule fois | Basile salue depuis son étal, à l'arrivée sur l'île |
| `surpriseMin`, `surpriseMax` | 20 à 60 s | le temps entre deux surprises |

Règles du décor vivant (`src/screens/vivant.ts`) :

- tout ce qui bouge en continu va moins vite que l'aile de Plume (17 °/s, environ 22 px/s au bout de l'aile) : un test calcule les vitesses sur les images-clés ; ce qui est plus vif ne tourne jamais en boucle (Basile salue une fois, la grenouille saute pour une surprise ou quand on la touche) ;
- les surprises sont courtes (de 1,4 à 16 s), une à la fois, jamais pendant que Plume parle ; si Plume se met à parler pendant une surprise, celle-ci s'efface en 300 ms ;
- en arrière-plan, tout se fige, la surprise en cours comprise (son mouvement et sa fin) ; au retour, tout reprend là où il en était ;
- l'île quittée, plus rien ne tourne (minuteries, écoute de l'arrière-plan, surprise en cours) ;
- avec « Réduire les animations », rien ne bouge et il n'y a pas de surprise ; la fumée des volcans reste posée ; ce qu'on touche fait quand même son son ;
- chaque animation ne touche que `transform` et `opacity` (vérifié par `tests/e2e/performances.py`) ;
- ce qu'on peut toucher dans le décor (l'hôte, un palmier, le bateau) est un bouton nommé, posé à côté des lieux : il s'enfonce à l'appui (120 ms) et réagit en 400 ms ; ce qui est posé sur un lieu (la grenouille sur l'étang, la fumée au-dessus du petit volcan) ouvre ce lieu, comme le reste de son dessin ; un palmier dont les palmes passent sur un lieu ne se touche pas : le lieu reste entier sous le doigt (vérifié point par point par `tests/e2e/vivant.py`).

### Retours de l'essai, lot D : les marionnettes peintes

Plutôt que des vidéos, de petites scènes faites des dessins de l'atelier (`scripts/illustration/marionnettes.py`, `volcan_vivant.py`) que l'appli fait bouger (`src/design/marionnette.ts`) : légères, hors ligne, nettes à toutes les tailles.

- Une scène est un SVG du cadre de ses pièces ; ce qui sort du cadre ne se voit pas. Chaque pièce se déplace, tourne, grandit ou apparaît autour de son pivot. Un geste dit, de tel à tel moment (ms), vers quel état va une pièce, avec sa courbe ; un balancement s'y ajoute pour la marche, et ne laisse aucun décalage à la fin.
- Un geste prend la main sur ce qu'il fait bouger quand il commence (`poser` tout de suite) : deux réactions demandées coup sur coup ne se battent pas, et rien ne reste figé en attendant.
- Un personnage qui change de pose ne devient jamais transparent : la pose du dessus apparaît (ou s'efface) sur l'autre, qui reste pleine, en 200 ms.
- Avec « Réduire les animations », une scène montre tout de suite sa dernière image, sans montrer la première ; l'écran quitté, plus rien ne tourne.
- Les trois scènes : Octave enfile sa combinaison (3,4 s, au début de chaque partie du volcan ; si la partie commence par l'habiller, il attend sans elle à côté du portemanteau), Basile revient du marché (3,2 s, au début de chaque partie du grand tri), le camion lève la poubelle et repart (environ 5 s, dans le voyage des déchets ; la poubelle tourne avec le lève-conteneur, autour du même axe, à chaque image). Avec « Réduire les animations », rien ne glisse : la poubelle se montre levée et ouverte au-dessus de la benne un instant, puis reposée.
- Quand le personnage de l'hôte est dans la scène (Octave dans le volcan, dans le panneau des habits, dans la présentation du tri), l'hôte du coin s'efface (`data-sans-hote`) : un seul Octave à l'écran.
- La fête attend la fin de ce que l'enfant a déclenché : l'éruption entière, Octave qui met ce qu'on a choisi.
- Le volcan d'Octave est une coupe vivante (`src/activities/volcan_scene.ts`) : des calques du même cadre (coulées chaudes et refroidies, nouvelle terre, plantes, nuage, fontaine) et Octave dans ses poses. En continu, des bulles dans la poche de magma, de la fumée au cratère, de la vapeur sur la mer, plus lentes que l'aile de Plume. Les zones qu'on touche sont posées par-dessus toutes les images (78 px et plus, en portrait aussi), les pointillés d'un indice ne prennent jamais le doigt ; les zones, la poche de magma et le soleil se déclenchent aussi au clavier et avec VoiceOver.

### Retours de l'essai, lots D bis et E : une scène au début et à la fin de chaque partie

Le volcan, la goutte et les déchets s'ouvrent et se ferment sur une scène que l'enfant fait vivre lui-même, comme le grand tri s'ouvre sur Basile. L'activité les donne (`ouverture`, `cloture`, et `avant` pour une scène juste avant un exercice, en pleine partie : la visite des planètes) ; l'hôte les pose à la place des exercices et la partie attend leur fin (`src/host.ts`).

| Activité | Au début | À la fin |
|---|---|---|
| Le volcan | Octave enfile sa combinaison, puis l'enfant pousse le magma : l'éruption | le soleil fait passer le temps : la lave refroidit, les plantes reviennent |
| La goutte | glisser le soleil vers le haut : la mer chauffe, Ploc s'envole avec la vapeur et entre dans le nuage ; toucher le nuage : il pleut, Ploc tombe sur la montagne, descend le ruisseau puis la rivière, revient à la mer | le bouton vert de la pompe : Ploc passe à l'usine, monte au château d'eau, qui se remplit ; le robinet : Ploc coule dans l'évier, se salit, part aux égouts, ressort propre de la station d'épuration et revient à la rivière |
| Les déchets | glisser le bac jaune jusqu'au camion : il le vide et repart vers le centre de tri (la rue du chapitre 1, qui n'est plus un exercice ; au clavier, Entrée sur la poubelle) | au centre de tri, le gros bouton : le tapis démarre, les déchets sortent du tas ; l'aimant : il attrape les deux déchets en fer et les lâche dans la caisse du métal ; puis le papier et le carton tombent dans leur caisse, un souffle d'air pousse le plastique dans la sienne (les caisses ont les couleurs et les dessins de celles du chapitre 3) |

- Chaque étape a sa consigne (l'oreille la redit, puis ce qui vient de se passer une fois l'étape jouée) et ses quatre indices de Plume : la consigne, l'anneau autour de ce qu'on touche, le doigt de l'imagier (ou la flèche, qui ne prend pas le doigt), puis l'étape se joue d'elle-même : Plume le dit d'abord, et l'explication qui suit n'est jamais coupée. Pendant que la scène joue (Ploc qui voyage, la machine qui trie), Plume se tait. L'astuce des parents est celle de la scène.
- Les scènes de la goutte et des déchets partagent le repère du volcan (280 × 160, peint trois fois plus grand : `goutte_vivante.py`, `centre_tri.py`) et leurs outils (`src/activities/scenes_communes.ts` : cibles, doigt, chemin à vitesse régulière, étapes). Un test vérifie que la peinture et l'appli parlent des mêmes points (la rivière, les tuyaux, les bassins, le tapis, l'aimant, les bacs).
- Les cibles font 89 px et plus sur un iPad de 820 points de large, en portrait aussi (81 px sur un iPad mini) ; elles se déclenchent au clavier et avec VoiceOver, et le focus passe de l'une à la suivante ; ce qui n'est pas encore à toucher, ou déjà touché, ne prend ni le doigt ni le clavier.
- Avec « Réduire les animations », chaque étape d'un voyage se pose d'un coup et reste 1,3 s à l'écran (Ploc dans le ciel, sous la pluie, dans la rivière, dans le bassin sale ; l'aimant avec ses deux boîtes, au-dessus du bac) : on voit le chemin image par image, sans mouvement.
- Au centre de tri, Octave est dans la scène : l'hôte du coin s'efface.
- La partie attend la fin des scènes ; la scène de la fin ne se joue qu'après au moins un exercice ; quitter pendant la scène de la fin compte la partie comme finie (la gommette arrive) ; une scène en panne ne bloque pas la partie.
- Pour les tests de bout en bout : `__archipelTest.scenes` joue les scènes, `__archipelTest.exercices` raccourcit une partie (`tests/e2e/scenes.py`).

### Retours de l'essai, lot F : répondre après la question, lire des phrases, le volcan, le théâtre

- **Répondre après la question** (réglage du parent, pour chaque enfant ; `src/host.ts`) : pendant la première lecture
  de la question, les réponses (ce qui répond au doigt dans l'exercice, le plus extérieur seulement : une carte, pas
  son image) passent à 50 % d'opacité, un peu désaturées ; rien ne clignote, aucun rouge. Elles reviennent en 300 ms
  (une animation à part : ce qui flotte ou se balance continue sans à-coup), tout de suite avec « Réduire les
  animations ». Un appui trop tôt n'arrive pas aux réponses ; l'oreille s'éclaire d'un halo doré (700 ms, une fois par
  seconde au plus). Un doigt posé pendant la question et levé après ne répond pas.
- **Lis et trouve** : quatre façons de montrer une phrase avec les images de l'imagier, toujours trois images de la
  même façon : l'une sur l'autre (« sur », « sous » : l'image du haut un peu plus petite), l'une dans l'autre
  (« dans » : la petite au milieu du contenant, cernée de blanc), deux ou trois fois la même (« deux », « trois »,
  en triangle pour trois), côte à côte (« et »). L'article et son nom sont dans la même case de la ligne.
- **Le volcan, au premier niveau** : l'intrus est une image de l'imagier posée dans la coupe, cernée de blanc
  (20 à 26 unités ; lot G : sa zone de toucher couvre le dessin et la marge d'un doigt, 8 unités tout autour, soit 36
  à 42 unités, 102 px et plus sur l'iPad, par-dessus les parties du volcan ; elle ne contient pas l'image, posée
  dessous) ; trouvé, il s'envole avec des étincelles, sa zone avec lui. Les
  outils d'Octave attendent à côté de lui, dans une pastille papier de 78 px au moins ; on les glisse, ou on touche
  l'endroit ; posés, ils perdent leur pastille (le drone flotte doucement au-dessus du cratère). Ce qu'Octave montre
  est entouré d'un trait doré, sans clignoter ; « oui » et « non » (le pouce de l'imagier, tourné pour « non ») sont à
  côté du volcan en paysage, dessous en portrait ; s'il se trompe, ils s'effacent et le volcan reprend toute la place.
- **Le théâtre animé** (`src/activities/theatre_scene.ts`) : une scène de 280 × 160 unités, peinte trois fois plus
  grande (le plancher entre 104 et 142, le cadre framboise de l'île du Cœur, frangé d'or : ce n'est pas un rouge
  d'erreur). Le rideau s'ouvre en 700 ms ; la situation dure 4 s au plus (10 s pour « où va-t-il chercher ? », une
  petite histoire en trois temps), le temps que Plume la raconte ; la fin, 3 s au plus, pendant qu'elle félicite. Les
  personnages sont les figurines du théâtre (cadre de 76 unités, environ 50 pour le personnage) ; le passage du visage
  neutre à l'émotion est un fondu de 350 ms. Un seul éclair, doux (un voile clair à 42 % qui s'efface en 0,6 s) : rien
  ne clignote. Avec « Réduire les animations », la scène montre sa dernière image, la fin se pose d'un coup, la pluie
  ne tombe plus. Sur l'iPad à l'horizontale, la scène est à gauche et les réponses en colonne à droite (les cartes
  rétrécissent pour tenir à trois : 163 px de haut sur l'iPad Pro 11, jamais moins de 100) ; à la verticale, dessous. La scène est une image décrite (la
  phrase de la situation) ; Pico sur la scène, l'hôte s'efface.

### Bruitages

Tous fabriqués dans le code (`sfx`, `src/services.ts`), en trois timbres doux : le bois (un petit « toc » pour un appui, un bond), le marimba (réussite, essai, fin de séance, fanfare) et les clochettes (gommette). Ils passent par une même sortie, un peu moins forte, dont un filtre doux retire les aigus durs ; les bruits des fêtes sont plus bas qu'avant. La voix de Plume ne passe pas par là.

## Composants

Tous dans `src/design/composants.ts`, dans la finition album :

- papier crème, bord sable de 2,5 u ;
- ombre posée ;
- reflet en haut ;
- un dégradé très doux qui suit la lumière.

Chacun accepte une île (`ile`), qui pose les variables `--accent`, `--accent-fonce`, `--accent-ombre` et `--accent-clair`.

| Composant | Fonction | Règles |
|---|---|---|
| Bouton rond | `boutonRond({ icone, etiquette, onclick, ile?, taille? })` | une icône, jamais de texte ; `etiquette` est lue par VoiceOver ; tailles normal, `petit`, `grand` ; `ile` teinte le fond et l'icône |
| Pastille d'activité | `pastille({ titre, ile, conseillee?, image? })` | l'étiquette d'un lieu sur l'île ; « conseillée » : la couleur de Plume (dégradé de `#16808A` à `#12737B`, blanc à 4,6 pour 1 au moins) et le badge « Plume conseille » (le badge est pour l'adulte, Plume le dit) |
| Ruban de titre | `ruban({ texte, ile })` | le nom de l'île ou de l'activité, la pastille de couleur de l'île, deux bouts repliés |
| Bulle de Plume | `bullePlume({ texte?, onclick, queue? })` | ce que Plume vient de dire ; la toucher le fait répéter ; sans texte, une simple bulle à haut-parleur |
| Carte de réponse | `carte({ contenu, etiquette, onclick, ile?, large? })` et `etatCarte(c, "juste" \| "choisie" \| "normal")` | une image (nœud) ou un mot (texte, jamais interprété comme du HTML) à toucher ; l'état est exposé aux lecteurs d'écran (`aria-pressed`) ; un essai se signale avec `wobble(c)` |

Assemblages de la livraison 2 :

| Assemblage | Où | Règles |
|---|---|---|
| Écran d'île | `ecranIle(ile, { conseil, disponible, onLieu, onRetour, onEcoute, onPlume })`, `src/screens/ile.ts` | le décor couvre l'écran ; lieux et étiquettes ouvrent l'activité ; les étiquettes et la bulle gardent leur taille réelle ; Plume vole près du lieu conseillé |
| Cadre d'activité habité | `src/host.ts` (`hoteActivite`, `decorActivite`) | trois boutons fixes album (carte, oreille, Plume pour l'indice) ; l'hôte en bas à gauche change d'expression : content, rieur après une réussite, doux après un essai, pensif pendant un indice ; décor de l'île très voilé (ou sa couleur claire) ; cartes, tuiles et boutons dans la matière album ; Plume n'est jamais montrée deux fois (sur le Port, elle est l'hôtesse et le bouton d'indice) |
| Compagnon de voyage | `compagnonHTML(animal, couleur)`, `src/design/dessins.ts` | le bébé animal dans un cercle à la bague de la couleur de l'enfant ; le chapeau et les oreilles peuvent dépasser du cercle ; positions en pourcentage, l'avatar garde ses proportions à toutes les tailles |
| Médaillon d'un personnage | `medallion(nom, anneau?)`, `portraitHTML(nom, expression)`, `portraitSVG(nom)` dans `src/ui.ts` | le portrait dessiné (tête et épaules, cadrées pareil pour tous dans un carré de 160) sur la teinte du personnage ; `portraitSVG` pour le poser dans une gommette dessinée en SVG (découpe ronde, un identifiant par découpe) ; personnage inconnu : le visage simple de la v1 |
| Écran à part | `habillerEcran(ecran, ile)`, `src/host.ts` | dessin pas à pas, miroir, drapeau de mon île, histoires : le même cadre que les activités (décor estompé de l'île, couleur, matière album) et un ruban pour titre |
| Changement d'écran | `app.show()`, `src/app.ts` | le nouvel écran est en place tout de suite ; une copie de l'ancien (sans ses écouteurs) s'efface en 350 ms par-dessus, rangée dans une ombre fermée (ni VoiceOver ni les tests ne la voient) ; l'écran quitté est vraiment détaché (ses animations en retard ne répondent plus) ; pendant 400 ms, le nouvel écran ignore les appuis (le second appui d'un double appui ne répond pas à sa place au premier exercice ; le voile du fondu, inerte, ne les arrête pas) ; rien si « Réduire les animations » (la garde des 400 ms reste) |

Assemblages de la livraison 3 :

| Assemblage | Où | Règles |
|---|---|---|
| Carnet qu'on feuillette | `carnetScreen(retour)`, `src/screens/carnet.ts` | couverture, puis les rubriques (neuf gommettes, quatre dessins, six drapeaux par page) ; deux pages en paysage, une en portrait ; flèches (cibles rondes), onglets à image (lisibles sans savoir lire) et glissement du doigt (au-delà de 60 px ; un toucher reste un toucher) ; Plume nomme une rubrique la première fois qu'on y arrive |
| Fin de séance | `sessionEnd()`, `src/screens/child.ts` | fond peint qui couvre l'écran (repère 1194 × 834, rogné sur les côtés en portrait) ; le soleil, à part, descend derrière l'horizon (`--duree-coucher-soleil`, une seule fois, arrêté par « Réduire les animations ») ; les gommettes du voyage arrivent une à une ; Plume et sa bulle avec le défi pour la maison |
| Coin calme | `calmScreen(retour)`, `src/screens/child.ts` | décor doux peint ; Pico entier, les yeux fermés, gonfle à l'inspiration et se repose à l'expiration, un halo clair derrière lui suit le même rythme (rien ne clignote) ; à la fin, il ouvre les yeux |
| Gommette gagnée | `stickerRitual`, `src/screens/child.ts` | ruban, la gommette dans sa lumière (rayons fixes), « Dans mon carnet » ; elle s'envole vers le bouton du carnet |

Assemblages de la livraison 4 :

| Assemblage | Où | Règles |
|---|---|---|
| Décor vivant d'une île | `decorVivant(decor, cadre)`, `src/screens/vivant.ts` | la mer et le ciel juste au-dessus du dessin de base, sous les lieux ; l'île vivante (palmes, hôte, bateau, papillons, surprises de l'île) au-dessus des lieux, sous Plume ; un chef d'orchestre lance les surprises (voir Mouvement) |
| Calque, vignette | `calque(nom)`, `vignette(nom)`, `rapport(nom)`, `src/design/dessins.ts` | une image de l'atelier replacée à sa place dans son cadre de rendu : des calques du même cadre se superposent exactement (le fond et le devant du bassin, le corps et le couvercle d'une poubelle) ; une vignette garde le cadre entier, à la même échelle d'une image à l'autre |
| Objets dessinés des jeux | `src/activities/marche.ts`, `partage.ts`, `flotte.ts`, `motifs.ts`, `bip.ts`, `tri.ts`, `volcan_scene.ts`, `src/screens/styles4.ts` | les images de l'atelier remplacent les formes plates ; les états des jeux (case allumée, boîte survolée, bonne réponse) restent visibles par-dessus ; les zones touchables ne changent pas (sur la coupe du volcan, elles sont posées par-dessus les images) |

Appui « jouet » : les composants album s'enfoncent en 120 ms et reviennent en 300 ms avec un petit rebond.

La matière album des éléments de jeu (cartes, tuiles, panneaux, boutons) est posée avec la spécificité d'une seule classe (`:where(.cadre-act)`) et avant les styles des écrans : les états propres aux activités (carte que Plume lit, boîte survolée, tapis roulant…) gardent toujours le dessus. Un test de bout en bout le vérifie sur le style calculé.

## Îles

Le modèle est dans `src/iles.ts`.

**Structure :**

- Une **île** a un ou plusieurs **quartiers**, un écran chacun.
- Un quartier a un **décor de base** et **six emplacements**.
- Chaque **lieu** occupe un emplacement, avec son **étiquette** (pastille). Un lieu ouvre une activité, ou un écran à part comme le miroir, le drapeau de mon île ou le coin calme.
- Un emplacement libre montre son **remplissage** (buissons, fleurs, arbre).

**Comment l'île grandit :**

- `placer(ile, id)` pose une nouvelle activité dans le premier emplacement libre, sinon ouvre un nouveau quartier. Le décor n'est jamais redessiné.
- Au-delà, des activités proches peuvent partager un lieu (`ids` en liste), et un thème qui grandit devient une nouvelle île.
- `verifier(ile)` liste ce qui ne va pas :
  - nombre d'emplacements ;
  - doublons ;
  - lieu sans dessin ;
  - emplacement libre sans remplissage ;
  - étiquette hors de l'écran.

**Où l'île se dessine à l'écran :**

- `echelle(ecran)` et `versEcran(point, ecran)` passent du repère des dessins (1194 × 834) à l'écran.
- Sur l'iPad en paysage, le dessin couvre l'écran.
- Ailleurs (portrait, téléphone), on rogne au plus 12 % de la largeur et 6 % de la hauteur de chaque côté, pour que chaque lieu reste visible. Le ciel et la mer continuent autour de part et d'autre de l'horizon.

**Ce que vérifient les tests :**

- chaque activité et chaque écran à part a un lieu, un seul, sur la bonne île ;
- chaque île est valide ;
- les quartiers s'ouvrent au-delà de six lieux ;
- les huit îles sont dessinées et bien posées : un dessin par lieu, un remplissage par emplacement libre, des étiquettes qui ne se chevauchent pas (zones de toucher comprises) ;
- sur les iPad, en paysage comme en portrait, chaque lieu, chaque étiquette et l'hôte qui salue restent entiers à l'écran ;
- les lieux de l'île des Nombres restent à l'écran sur cinq formats, téléphone compris.

**Où se tient l'hôte :** à l'entrée du chemin, en bas à gauche de l'île, dans la partie que le portrait garde (au-delà de x = 143 du repère). Mona et Octave nagent dans une petite crique creusée dans la côte (`crique()` de `ile_commun.py`).

## Images

- **Atelier d'illustration** (`scripts/illustration/`) : personnages, décors et lieux des îles, imagier. Voir `LISEZMOI.md`.
- **Catalogues générés** :
  - `src/illustrations.ts` : boîte de chaque image dans son cadre (et le cadre de rendu des éléments), ancre (point au sol ou centre), pivot des ailes et des calques qui tournent, rôle de chaque calque du décor vivant, et les places de ses petits sujets ;
  - `src/imagier.ts` : l'image de chaque emoji.
- **Adresses** : `urlImage(chemin)` (`src/images.ts`) ajoute l'empreinte du fichier (`?v=…`), calculée par `scripts/build.ts`.
- **Hors ligne** : le service worker garde toutes les images dans le cache `archipel2-images`, d'une version à l'autre, et ne retélécharge que celles qui changent. À l'installation, il garde d'abord l'appli et les polices, puis la voix, puis les images, six fichiers à la fois.

## Accessibilité

- Contraste d'au moins 4,5 pour 1 pour tout texte (tests).
- Cibles d'au moins 1,5 cm sur l'iPad, mesurées au toucher par le test de la vitrine ; la taille « petit » est réservée à l'adulte.
- Chaque bouton a un nom lu par VoiceOver (`aria-label`) ; les images décoratives ont un texte vide.
- Aucune information par la couleur seule : la couleur d'une île s'accompagne de son nom, une bonne réponse d'un son et de la voix de Plume.
- « Réduire les animations » respecté partout.

## Vitrine

Page cachée de la v2 : `https://musshadow.github.io/archipel/v2/#vitrine`, à ouvrir dans Safari sur l'iPad. Elle montre :

- l'île des Nombres en taille réelle ;
- les couleurs avec leurs contrastes et les textes ;
- les composants à toucher ;
- les personnages et l'imagier.

Rien n'y est enregistré. Un test de bout en bout (`tests/e2e/vitrine.py`) la parcourt, y compris hors ligne.
