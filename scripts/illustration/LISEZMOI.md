# Atelier d'illustration d'Archipel 2

Toutes les images d'Archipel 2 sortent de cet atelier, comme la voix sort de `scripts/voix/`. Elles sont fabriquées une fois, ici, puis embarquées dans l'appli : même dessin sur tous les appareils, rien à calculer sur l'iPad, tout marche hors ligne. Le rendu est déterministe : même source, même image, octet pour octet.

La direction artistique (lumière, matières, couleurs, mouvement) est décrite dans `docs/design/identite-visuelle.md`, les personnages dans `docs/design/guide-personnages.md`.

## Ce qu'il y a dedans

| Fichier | Rôle |
|---|---|
| `moteur.py` | Le moteur : formes souples (splines, fusions), lumière d'en haut à gauche, volume, finition « album » (deux tons, trait coloré, texture gouache), ombres posées. `R.teinte` (livraison 6, lot 3) repeint tout un dessin à la lumière du soir ou de la nuit. |
| `personnages.py` | Plume (cinq poses, pièces pour l'animer), Basile, la grenouille ; yeux, bouches, sourcils, les cinq expressions communes, les quatre émotions du théâtre (triste, colère, peur, déçu) et l'expression calme. |
| `hotes.py` | Mona, Rico et Bip, Octave, Kiki, Pico, Nova (livraison 6, lot 3). Depuis le lot D, Octave peut aussi porter sa tenue de volcanologue (combinaison argentée, casque à visière dorée, masque à gaz). |
| `decors.py` | Ciel, mer, île, chemin, végétation, et les lieux de l'île des Nombres (marché, étang, goûter). |
| `creatures.py` | Animaux et effets du décor vivant (dauphin, baleine, oiseaux, fumée…). |
| `vivant.py` | Livraison 4 : le décor vivant des îles. Les petits sujets que l'appli anime (étincelle, bouffée de fumée, papillons, et ceux des surprises : dauphin, gerbe, baleine, souffle, oiseaux, poisson, cœur, voilier, arc-en-ciel, ballon de Rico, étoile filante), les lucioles de l'île du Ciel, les reflets de la mer, et le choix des places (sur la mer libre ou l'herbe libre, loin des lieux, des étiquettes et de Plume, visibles en portrait). |
| `jeux.py`, `jeux_decouvertes.py`, `jeux_enigmes.py` | Livraison 4 : les objets des jeux, dessinés comme les nénuphars. Le marché de Basile et le goûter ; le bassin de verre (en deux calques), les poubelles (corps et couvercle), le volcan coupé (fond et calques posés par-dessus, dans le repère du volcan de l'appli, trois fois plus grand) ; les perles en bois de Rico, leur plateau, le potager de Bip. |
| `jeux_mots.py` | Livraison 6, lot 2 : les trois coquillages des sons de Mona (corail, or, lagon) ; la même forme, seule la couleur change. |
| `corps.py` | Livraison 6, lot 3 : « Mon corps ». L'enfant de face et de dos, le visage, la bouche et l'œil vus de près, la main (paume et dos), le pied ; le pantin de bois en quatorze pièces ; l'intérieur du corps et ses neuf organes ; le squelette ; trois bulles. Chaque dessin donne aussi au catalogue ses `zones` (le contour de chaque partie à toucher, relevé sur les masques du dessin ; elles ne se recouvrent pas), les `pivots` du pantin et le `trajet` de la pomme. |
| `espace.py` | Livraison 6, lot 3 : « Le voyage dans l'espace ». Les huit planètes, Pluton, la Lune et le Soleil, enroulés sur une boule à partir d'une carte à plat (longitude, latitude), puis éclairés ; les continents de la Terre viennent du planisphère de `src/flags.ts` ; la Terre vue du pôle Nord ; la maison, le sol et le ciel, le jour, le soir et la nuit ; la fusée et son pas de tir, l'astronaute, le robot de Mars, les quatre images du voyage vers la Lune. |
| `iles.py` | Disposition des îles dessinées : six emplacements, le lieu de chaque activité, les étiquettes (l'île des Nombres y est dessinée ; les autres sont dans leurs modules `ile_*.py`). |
| `ile_commun.py` | Livraison 3 : les briques des îles (côte ondulée de chaque île, crique où nage l'hôte de l'eau, herbe, chemins, ciel et mer) et les petits objets des lieux (table, cube à lettre, note, panneau, fanions, livre, cabane, cœur, tulipe). |
| `ile_mots.py`, `ile_enigmes.py`, `ile_decouvertes.py`, `ile_atelier.py`, `ile_coeur.py`, `ile_port.py` | Livraison 3 : une île chacun (`DISPOSITION` et `DESSINS` : décor de base, remplissages, lieux, hôte qui salue). |
| `temps.py` | Livraison 6, lot 4 : l'horloge et le calendrier de Nova. Le cadran (sans ses numéros, écrits par l'appli), les deux aiguilles et le pivot, le réveil-hibou, la cloche, la tour (son mur, sa petite porte, et Nova qui en sort) ; la même maison aux cinq moments de la journée ; le même arbre et son pré aux quatre saisons ; la locomotive et les wagons (un par astre, et un sans) ; le brin de muguet. |
| `miroir.py` | Livraison 6, lot 5 : « Le miroir de Kiki ». Le lac, son horizon juste au milieu (c'est la ligne du miroir couché), et le cadre rond du miroir qui répète. |
| `orchestre.py` | Livraison 6, lot 5 : « L'orchestre de Kiki ». 40 instruments, chacun seul dans un carré (les cinq autres viennent de l'imagier, qui dessine le violon, la guitare électrique et le banjo sans leurs cordes : ceux-là sont peints ici) ; sept gestes (les cordes tendues entre deux barres, pour ne montrer aucun instrument) ; le kiosque en calques (le fond, le rideau, le devant), l'estrade du concert ; les notes et les boîtes à musique. |
| `cassetetes.py` | Livraison 6, lot 6 : « Les casse-têtes de Rico ». La balance en trois pièces qui partagent le même cadre (le pied, le fléau, un plateau : l'appli les incline selon le poids) ; cinq poupées et cinq crayons, du plus petit au plus grand, et leur étagère ; le cube, le cadeau ; les deux boîtes ; les grilles de trois et de quatre cases ; les cousins de Rico en calques (l'écharpe, le chapeau, les lunettes, la fleur) ; les signes des indices ; la tour à trois étages ; le coffre, ses clés et ses serrures. |
| `defis.py` | Livraison 6, lot 6 : « Les défis de Basile ». La maison à trois étages et ses six fenêtres (les nombres sont écrits par l'appli) ; les deux paniers et leur linge, bleu et orange ; le chapeau de paille ; la coccinelle sans ses points, et la feuille qui cache une aile ; la nappe ; le pommier sans ses pommes. |
| `metiers.py` | Livraison 6, lot 7 : « Les métiers d'Octave ». Trente-trois métiers, chacun en femme et en homme (`<métier>-f`, `<métier>-h`) : une même silhouette, celle de « Mon corps », des tenues vraies, des visages, des peaux, des cheveux et des âges différents ; aucun ne porte l'outil de son métier, puisque l'appli le demande. Puis douze chapeaux seuls, à l'échelle des personnages, qu'Octave essaie à la fin. Les outils, les lieux et les étapes sont des dessins au trait repeints (`src/activities/metiers_art.ts`, module `pictos`). |
| `miroir_formes.py` | Livraison 6, lot 5 : ne peint rien. Cherche l'axe de chaque image de l'imagier qui a deux moitiés pareilles, relève le bord de sa moitié et de son reflet, le simplifie, y place les repères et les coins ; écrit `src/miroir_formes.ts`. À relancer seulement si une image change. |
| `ile_ciel.py` | Livraison 6, lot 3 : l'île du Ciel, la nuit (ciel étoilé, croissant de lune, mer sombre, lampions, champignons qui luisent), la fusée, la lunette, et Nova qui salue. Lot 4 : la tour de l'horloge contre l'observatoire (sans aiguilles : l'appli les pose à l'heure qu'il est), et le grand arbre aux quatre saisons. |
| `visages.py` | Livraison 3 : les portraits des sept personnages (médaillons), contents et avec les six émotions du théâtre de Pico ; Nova, contente seulement. |
| `fin.py` | Livraison 3 : le coucher de soleil de la fin de séance (fond peint) et le soleil, à part, qui descend derrière l'horizon. |
| `calme.py` | Livraison 3 : le décor du coin calme, et Pico assis, les yeux fermés puis content. |
| `activites.py` | Livraison 2 : les nénuphars (étang, nénuphars sans nombre, grenouille assise et en plein saut) et la gommette de la grenouille. |
| `fetes.py` | Livraison 2 : les objets des fêtes (ballons, voiture, camion de pompiers, roues, gyrophare, fusée, flamme, volcan, guirlande). |
| `carte.py` | Livraison 2 : la mer de la carte, les huit îles (chacune son dessin et son repère), le soleil et la lune. Leurs places sur la carte sont dans `src/carte.ts`. |
| `accueil.py` | Livraison 2 : la plage d'accueil, les huit compagnons de voyage et un chapeau d'explorateur par couleur de profil. |
| `couches.py` | Rendu en couches transparentes (fond noir, fond blanc, la différence donne la transparence) et écriture en WebP. |
| `fabriquer.py` | Fabrique les personnages, les îles et les éléments isolés (une image chacun, avec ses points repères : roues, chapeau, centre d'une île…) ; écrit `catalogue.json` et `src/illustrations.ts`. |
| `imagier.py` | Fabrique l'imagier : une image album pour chaque emoji de l'appli (dont, depuis la livraison 4 bis, le vocabulaire des histoires sur mesure, `IMAGES_HISTOIRES` dans `src/stories.ts`) ; écrit `src/imagier.ts`. |
| `pictos.py`, `pictos_source.ts` | Livraison 4 bis : les dessins au trait de l'appli repeints dans la finition album. `pictos_source.ts` lit les dessins tels que l'appli les écrit (goutte, déchets, grand tri, volcan, flotte ou coule, métiers, tipi, domino et midi des syllabes, rue du camion, carte du monde) ; Chrome les lit sans lissage (une couleur-repère par forme, le trait d'encre à part, les formes translucides avec ce qui les cache) ; chaque forme est peinte par le moteur (volume selon sa taille, prolongée sous ce qui la recouvre, continuée au-delà du bord de l'image) ; le contour d'encre d'une forme prend sa couleur foncée, au moins 3,3:1 contre le papier des cartes ; un trait d'encre sans forme (flèche, fêlure, symbole) reste une encre foncée, au moins 4,5:1 ; un trait d'encre épais sans forme (bras, châssis) se peint comme une forme ; les formes translucides deviennent des glacis. Un dessin ne doit pas toucher le bord de son cadre (l'atelier le refuse) ; celui qui en dépasse (une fumée) a une toile plus haute (`DEBORDE` dans `pictos_source.ts`). Le contenu ne change pas, seule la matière. |
| `figurines.py` | Retours de l'essai, lot C : les figurines du théâtre de Pico, chaque personnage en entier, l'émotion dans tout le corps (pose des bras, visage plus marqué) et les signes des albums (étoiles, nuage de pluie, fumée, gouttes, point d'exclamation). Lot D : les mêmes sans les signes (`<nom>-<émotion>-nu`, seules les larmes restent), pour les quatre personnages de face qui ont des bras (Pico, Basile, Rico, Octave). Écrit `figurines-ecarts.json`. |
| `volcan_vivant.py` | Lot D : le volcan d'Octave en coupe vivante. Un fond opaque et des calques du même cadre (280 × 160 dans le repère de l'appli, dessinés trois fois plus grands) que l'appli pose et anime : la lave du cratère, les coulées chaudes et les mêmes refroidies, la nouvelle terre dans la mer, les plantes, le nuage de cendres, la fontaine de lave ; trois petits sujets (bombe, fumée, vapeur) ; Octave en combinaison dans ses poses, et Octave qui s'habille. La cheminée, la poche de magma et les coulées sont aux mêmes places que dans `src/activities/volcan_scene.ts`. |
| `goutte_vivante.py` | Lot E : le voyage de la goutte en deux scènes larges (280 × 160, dessinées trois fois plus grandes) : la nature (la montagne enneigée, la vallée et sa rivière, la terre coupée avec la nappe, la mer) et la ville (la rivière, la pompe, l'usine d'eau potable, le château d'eau, la maison coupée avec son évier, les égouts, les deux bassins de la station d'épuration, le village au loin) ; des calques du même cadre (le nuage blanc, le nuage de pluie, les reflets chauds de la mer, le robinet ouvert) et Ploc dans trois expressions. Les points (rivière, tuyaux, bassins…) sont ceux de `src/activities/goutte_scene.ts`. |
| `centre_tri.py` | Lot E : le centre de tri, à la fin de chaque partie des déchets (280 × 160, trois fois plus grand) : le hangar, le tas, le tapis qui monte puis le grand tapis, les trois caisses (le métal en gris, le papier et le carton en brun, le plastique en bleu : les couleurs du chapitre 3), le pupitre ; des calques du même cadre : le gros bouton (éteint, allumé), l'aimant, Octave dans trois poses. Les points sont ceux de `src/activities/dechets_scene.ts`. |
| `marionnettes.py` | Lot D : les pièces des marionnettes peintes, que l'appli fait bouger (`src/design/marionnette.ts`) au lieu de vidéos : Octave qui enfile sa combinaison, Basile qui revient du marché, le camion poubelle (caisse, roue, lève-conteneur) dans le repère de la rue. Les points utiles (axe du lève-conteneur, roues, pieds…) sont au catalogue (`infos`). |
| `theatre_scene.py` | Lot F : le théâtre animé de Pico. La scène (fonds, cadre, rideaux), le diable qui sort de sa boîte, l'éclair, et les figurines aux poses neutres (`<nom>-neutre`) que l'appli fait jouer (`src/activities/theatre_scene.ts`, dans le repère 280 × 160 de la scène, dessinée trois fois plus grande). |

## Lancer

Prérequis (développement seulement, rien n'est ajouté à l'appli) : Python 3.11 ou plus, puis

```sh
pip install "numpy==2.5.3" "opencv-python-headless==5.0.0.*" "pillow==12.3.0" playwright
```

et Google Chrome (ou `CHROME=/chemin/vers/chrome`) pour lire les SVG de l'imagier. Pillow doit lire le woff2
(FreeType avec Brotli, le cas des roues officielles).

« Octet pour octet » vaut à versions égales : les images du dépôt ont été rendues avec numpy 2.5.3, OpenCV 5.0.0,
Pillow 12.3.0 (FreeType 2.14.3) et Chrome 153 pour l'imagier. Avec d'autres versions, le rendu reste le même à l'œil,
mais quelques octets peuvent changer.

```sh
python3 scripts/illustration/fabriquer.py              # personnages et îles (environ 1 minute)
python3 scripts/illustration/fabriquer.py personnages  # ou seulement : iles, une île (mots, coeur…), activites, fetes, carte, accueil, visages, fin, calme, jeux, jeux_decouvertes, jeux_enigmes, jeux_mots, corps, espace, temps, miroir, orchestre, cassetetes, defis, metiers, vivant, pictos, figurines, volcan_vivant, marionnettes, goutte_vivante, centre_tri
python3 scripts/illustration/imagier.py                # imagier (environ 2 minutes)
bun run build                                          # puis construire l'appli
```

Pour ne refaire que quelques images d'un module, `ATELIER_SEULS` donne des débuts de noms, séparés par des virgules :

```sh
ATELIER_SEULS=volcan/,figurines/pico python3 scripts/illustration/fabriquer.py pictos figurines
```

Les autres images gardent leur fichier et leur place au catalogue (utile pour `pictos`, plus de dix minutes en entier). Une image retirée d'un module ne part pas dans ce cas : relancer le module entier, ou la retirer à la main du catalogue et du disque.

`imagier.py` clone au premier lancement le dépôt de Fluent Emoji (sans les images 3D) dans `~/.cache/archipel/fluentui-emoji`, à la version notée dans le script ; un autre dossier se donne en argument ou par `IMAGIER_SOURCE`.

## Ce qui sort

- `public/illustrations/personnages/` : chaque hôte dans les cinq expressions (`content`, `rieur`, `surpris`, `pensif`, `doux`), les yeux fermés (`cligne`, pour cligner des yeux) et en train de saluer ; Plume dans ses cinq poses, ses quatre expressions en vol et en trois pièces (aile arrière, corps, aile avant) pour battre des ailes lentement.
- `public/illustrations/iles/<île>/` : le décor de base (opaque), un remplissage pour chaque emplacement libre, un lieu par activité, les calques du décor vivant (`anime-*.webp`).
- `public/illustrations/activites/` et `public/illustrations/vivant/` : les objets des jeux et les petits sujets du décor vivant.
- `public/illustrations/goutte/`, `dechets/`, `tri/`, `volcan/`, `mots/`, `monde/` : les dessins au trait repeints (livraison 4 bis), rendus à l'échelle 3 (la rue à 5), notée `rendu` au catalogue.
- `public/illustrations/figurines/` : les figurines du théâtre (lot C), et sans signes (`-nu`, lot D).
- `public/illustrations/volcan-vivant/` : la coupe vivante du volcan (lot D) ; ses boîtes sont dans le cadre de 840 × 480, trois fois le repère de l'appli (`infos.echelle`).
- `public/illustrations/corps/` : les dessins de « Mon corps » (livraison 6, lot 3). Un dessin coupé (un cou, un poignet, une cheville) s'efface en douceur au bord : option `fondu=("haut"|"bas", hauteur)` de l'élément.
- `public/illustrations/marionnettes/` : les pièces des marionnettes (lot D) ; le camion est rendu à l'échelle 5, comme la rue.
- `public/illustrations/goutte-vivante/` et `public/illustrations/centre-tri/` : les scènes du lot E (la goutte, le centre de tri), dans le cadre de 840 × 480 comme le volcan.
- `public/imagier/` : une image par emoji, 320 × 320, et la licence de la base.
- `src/illustrations.ts` et `src/imagier.ts` : les catalogues pour l'appli (fichiers générés, à ne pas modifier à la main).

Tout est rendu à l'échelle 2 (écran Retina). Les boîtes du catalogue sont en px CSS, dans le repère du dessin : 1194 × 834 pour une île (l'iPad Pro 11 en paysage).

## Ajouter une activité sur une île

- **Île déjà dessinée** (depuis la livraison 3 : toutes). Ses lieux viennent du catalogue de l'atelier.
  1. Dans le module de l'île (`iles.py` pour les Nombres, `ile_<île>.py` pour les autres), dessiner le lieu (fonction `lieu`), l'affecter à un emplacement libre (`lieux`) et placer son étiquette (`pastilles`).
  2. Relancer `fabriquer.py <île>` : le nouveau lieu est rendu, le remplissage de l'emplacement disparaît, le décor de base ne bouge pas.
  3. Garder le lieu, son étiquette et l'hôte dans la partie que le portrait montre (x de 143 à 1051) : `tests/iles.test.ts` le vérifie.

  Tant que le lieu n'est pas dessiné, `placer()` pose l'activité dans un emplacement libre et sa pastille la représente ; `verifier()` signale le dessin qui manque.

  `src/iles.ts` reprend tout du catalogue, et les tests vérifient que l'activité a son lieu.
- **Île pas encore dessinée.** Ajouter l'activité à la liste de son quartier dans `src/iles.ts` (ou laisser `placer()` la poser) ; son lieu sera dessiné avec l'île.

Au-delà de six lieux, l'île passe en quartiers : un deuxième écran, avec ses propres six emplacements.

## Hors ligne et mises à jour

`scripts/build.ts` calcule une empreinte pour chaque image et l'ajoute à son adresse (`?v=…`). Le service worker garde les images dans le cache `archipel2-images`, d'une version à l'autre : seule une image qui change est téléchargée à nouveau. Chaque image de l'imagier tire sa texture d'une graine faite de son nom : ajouter un emoji ne change aucune autre image. `fabriquer.py` retire les images qui ne sont plus au catalogue.

## Licences

- Dessins de l'atelier : ceux du dépôt d'Archipel.
- Imagier : dérivé de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft, licence MIT, jointe dans `public/imagier/`).
- Polices utilisées pour les chiffres des dessins : Baloo 2 (SIL OFL, `public/polices/`).

**Visages du théâtre.** `python3 scripts/illustration/fabriquer.py visages` écrit aussi `visages-ecarts.json` : pour chaque personnage, la part du médaillon (à 140 px) qui change d'une émotion à l'autre, et la taille des images mesurées. `tests/livraison3.test.ts` vérifie que ces mesures sont celles des images publiées et qu'elles atteignent 5 % pour chaque paire qu'un exercice du théâtre peut montrer.

**Figurines du théâtre.** `fabriquer.py figurines` écrit `figurines-ecarts.json` : la même mesure sur les cartes des figurines (110 × 135), pour chaque paire d'émotions d'un personnage, avec et sans les signes (`ecarts`, `sansSignes`), et sur les figurines publiées du niveau sans signes (`nues`). `tests/retours-essai-c.test.ts` et `tests/retours-essai-d.test.ts` vérifient ces mesures et la taille des images publiées.

## Le décor vivant d'une île (livraison 4)

Pendant le rendu du décor de base, `decors.noter()` met de côté ce qui doit bouger seul au lieu de le peindre : les nuages, les palmes des palmiers (le tronc reste dans le décor), les reflets de la mer, la fumée du volcan au loin ; il note aussi le contour de l'île et les objets posés sur la mer (le ponton), que les reflets évitent. `fabriquer.py` rend ensuite chacun en calque à part (`calques_vivants`), avec son **rôle** (`nuage`, `palmes`, `reflets`, `hote`, `cligne`, `bateau`, `bras`, `grenouille`) et, s'il tourne, son **pivot** (le haut du tronc pour les palmes, l'épaule de Basile, la quille du bateau). L'appli anime chaque calque selon son rôle (`src/screens/vivant.ts`).

Dans le module de l'île, `DISPOSITION["vivant"]` donne l'hôte (dont la variante « yeux fermés » est rendue en forçant l'expression `cligne`), la surprise propre à l'île (`poisson`, `souffle`, `ballon`, `volcan`, `arc-en-ciel`, `coeurs`, `voilier`, et son point), et, s'il y en a, la fumée continue d'un lieu. Les places des étincelles, du dauphin, de la baleine et des papillons sont choisies par `vivant.py` et écrites dans le catalogue de l'île (`vivant`).

Partout ailleurs (planches, fin de séance, autres scènes), rien n'est noté : tout est peint comme avant.

