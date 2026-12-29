# Audit visuel d'Archipel (v1)

Ce document fait l'état des lieux de l'interface de la v1 avant la refonte : ce qui marche, ce qui manque, écran par écran, et les priorités. Il sert de référence « avant » pour comparer chaque livraison de la v2.

- Version auditée : v1, commit `8694fea` (branche `v1`).
- Méthode : chaque écran parcouru dans Chrome à la taille d'un iPad Air en paysage (1180 × 820), avec le prénom fictif des tests (« Lou »). Sur l'iPad, les emoji ont le dessin d'Apple, ce qui rend l'écart de style encore plus visible à côté des formes plates de Plume.
- Repères de la proposition pédagogique, toujours valables :
  - zones tactiles d'au moins 1,5 cm ;
  - trois boutons fixes (maison, oreille, Plume) ;
  - toucher et glisser seulement ;
  - jamais de rouge pour une erreur ;
  - animations de 200 à 400 ms.

## En bref

La v1 fonctionne de façon claire et cohérente, mais son image ne suit pas encore : trois styles de dessin se mélangent, les écrans sont presque vides et les personnages n'apparaissent qu'en médaillon.

La refonte change la peau, pas les organes : le moteur adaptatif, la pédagogie, la voix et le hors-ligne restent tels quels.

## Captures « avant »

![Accueil, carte, choix d'une activité, activité](captures/avant-1-accueil-carte-activite.webp)

*1. Accueil : un grand vide, l'enfant est une lettre. 2. Carte : sept ovales semblables sur une mer plate. 3. Choix d'une activité : une fenêtre, pas une île. 4. Activité : fond uni, hôte absent.*

![Styles d'images dans les activités](captures/avant-2-styles-d-images.webp)

*5. Lis et trouve : images en emoji du système. 6. Théâtre de Pico : les émotions en emoji. 7. Chants : emoji et tambour d'un autre style. 8. Volcan : dessin cerné d'encre, plus riche.*

![Fêtes, gommettes, carnet, fin de séance](captures/avant-3-fetes-gommettes-carnet.webp)

*9. Fête : voile sombre et lettres arc-en-ciel. 10. Gommette : un rond plat sur la carte. 11. Carnet : une liste de rubriques. 12. Fin de séance : le coucher de soleil, réussi.*

## Les dix améliorations qui changeront le plus la qualité perçue

1. **Un seul style d'illustration pour tout** : personnages, décors, images d'exercice et gommettes.
2. **Des îles qu'on visite** : un écran par île où chaque lieu est une activité, à la place de la fenêtre à cartes.
3. **Une carte vivante** : sept îles toutes différentes, du relief, de l'eau qui bouge, et Plume qui vole vers la mission proposée.
4. **Les personnages en entier** : présents dans leur île et dans leurs activités, avec des expressions et des réactions.
5. **Un cadre d'activité habité** : un décor léger de l'île derrière la zone de jeu, l'hôte à côté.
6. **Un imagier embarqué à la place des quelque 200 emoji** : même dessin sur tous les appareils, mots sans ambiguïté.
7. **Des fêtes redessinées** :
   - l'hôte réagit ;
   - le message est d'une seule couleur ;
   - une grande scène finale clôt l'activité.
8. **Un accueil où l'enfant se reconnaît** : un avatar dessiné qu'il choisit, et pas seulement son initiale.
9. **Un système de design central** : couleurs, textes, espacements, ombres et mouvements définis une seule fois.
10. **Des transitions entre écrans et une réponse « jouet » à chaque contact** (son doux, petit mouvement), avec le réglage « Réduire les animations » respecté.

## Écran par écran

| Écran | Ce qui marche | Ce qui manque | Priorité |
|---|---|---|---|
| Accueil | lisible, Plume bien en vue, cadenas discret | un grand vide crème, aucun décor ; l'enfant est une lettre dans un rond | 1 |
| Carte | missions et soleil compréhensibles, îles bien espacées, portrait géré | sept fois le même ovale à trois teintes, mer plate, repères minuscules, rien ne bouge | 1 |
| Choix d'une activité | « Plume conseille » est clair | une fenêtre sur la carte grisée, des emoji en guise d'images : on ne visite pas l'île | 1 |
| Cadre d'activité | trois boutons fixes partout, progression, astuce parent | fond uni, zone de jeu petite au centre, hôte absent | 1 |
| Lecture : syllabes, lis et trouve, chants | Andika grande et nette, syllabes soulignées, lettres muettes en gris | images en emoji ; tambour d'un autre style | 1 |
| Théâtre de Pico | situations bien choisies | les émotions passent par des emoji, pas par les visages des personnages | 1 |
| Fêtes de réussite | joyeuses, variées, prénom affiché | voile sombre et lettres arc-en-ciel hors de l'univers ; 2 à 4,5 s après chaque bonne réponse | 1 |
| Nombres : marché, nénuphars, partage | manipulation au doigt, grandes cibles | les nénuphars sont un rectangle bleu, le goûter des assiettes blanches : aucun lieu | 2 |
| Énigmes : formes, Bip, motifs | géométrie nette | très sobre, Rico absent | 2 |
| Découvertes : goutte, volcan, tri, déchets, flotte | les dessins les plus riches de l'appli (Ploc, volcan coupé, camion) | style cerné d'encre, différent du reste ; réponses en emoji dans la goutte et le bassin | 2 |
| Gommette | rituel juste : jamais promise, toujours expliquée | un rond plat, sans matière | 2 |
| Carnet | tout y est | une liste de rubriques, pas un carnet qu'on feuillette | 2 |
| Fin de séance | coucher de soleil réussi, défi hors écran | pas de récapitulatif en images | 2 |
| Coin calme | doux, bien rythmé | Pico réduit à sa tête | 3 |
| Espace parent | complet, sobre | dense et générique ; à harmoniser seulement | 3 |

## Par thème

- **Identité.** Plume Aventurier est réussi et reconnaissable ; le reste de l'univers n'a pas encore de personnalité propre.
- **Couleurs.** Contraste du texte très bon (encre sur crème : environ 12 pour 1) et couleurs d'îles bien distinctes. Mais tout est en aplats pastel, sans ombre ni lumière : les écrans paraissent plats.
- **Typographie.** Bonnes polices (Andika pour lire, Baloo 2 pour les titres, Inter pour l'adulte), mais chargées depuis Google : le seul appel extérieur dans l'expérience de l'enfant. Les activités n'ont pas de titre, seulement des points.
- **Hiérarchie.** Les éléments ont tous le même poids visuel : bordure beige, fond blanc. Rien ne guide l'œil vers ce qu'il faut toucher.
- **Navigation.** Claire et constante. Le rond de l'enfant sur la carte sert à arrêter le voyage, ce qu'un enfant ne devine pas.
- **Interactions et animations.** Appui qui rétrécit, balancement en cas d'erreur, bordure verte en cas de réussite : juste, mais minimal. Aucune transition entre écrans : l'écran change d'un coup.
- **Tablette.** Tout est calé sur l'iPad Air en paysage et s'adapte bien au portrait. Les boutons ronds font 86 px, soit environ 1,6 cm (58 px au minimum sur un petit écran), les petits 52 px.

## Inventaire

- **Écrans.** L'enfant traverse une douzaine d'écrans, tous dessinés par du code (SVG et CSS écrits en TypeScript), sans fichier d'image :
  - accueil, grand départ, carte, choix d'une activité ;
  - 17 modules d'activité, fêtes, gommettes ;
  - carnet, coin calme, fin de séance ;
  - dessin pas à pas et miroir, drapeau de mon île, mes histoires.
- **Composants partagés** (`ui.ts`, `screens/common.ts`) :
  - boutons ronds, points de progression, cartes de réponse ;
  - fenêtres, astuce parent, haut-parleur de carte ;
  - barrière adulte, plateau « glisser » du tri ;
  - fêtes et gommettes.
- **Styles.** Trois textes CSS dans le code. Quatorze couleurs sont déclarées en variables. Hors dessins et drapeaux, 126 autres couleurs sont écrites en dur, 504 fois, dans 30 fichiers : il n'y avait pas de système de design central.
- **Images.** Trois styles se mélangent :
  - formes générées par script (personnages, carte) ;
  - dessins par activité (volcan, poubelles, camion) ;
  - environ 200 emoji du système utilisés comme images, dont le dessin change d'un appareil à l'autre.

## Suivi de la refonte

| Livraison | Ce qui répond à l'audit | Captures « après » |
|---|---|---|
| 0, cohabitation | rien de visible : la v2 vit à côté de la v1, avec son nom, son icône et son stockage | — |
| 1, fondations | <ul><li>polices embarquées (plus d'appel à Google) ;</li><li>système de design central ;</li><li>atelier d'illustration, personnages en entier et cinq expressions ;</li><li>modèle des îles, île des Nombres dessinée ;</li><li>imagier de 195 images ;</li><li>vitrine pour juger sur l'iPad.</li></ul>Rien ne change encore dans les écrans de l'enfant. | ci-dessous |
| 2, pilote | <ul><li>accueil sur la plage, compagnon de voyage dessiné (l'enfant se reconnaît) ;</li><li>carte aux sept îles dessinées, toutes différentes ;</li><li>écran de l'île des Nombres ;</li><li>cadre d'activité habité (hôte qui réagit, décor léger, matière album) pour toutes les activités ;</li><li>nénuphars redessinés ;</li><li>fêtes aux objets dessinés, message d'une couleur, rien ne clignote ; gommette dans la matière album ;</li><li>fondu entre les écrans.</li></ul> | ci-dessous |
| 3, généralisation | <ul><li>les sept îles dessinées, chacune avec son écran : on visite l'île, la fenêtre d'activités disparaît ;</li><li>l'imagier à la place des emoji dans toutes les activités ;</li><li>visages dessinés des personnages : médaillons de toutes les activités, émotions du théâtre de Pico ;</li><li>gommette dans sa lumière ; carnet qu'on feuillette ;</li><li>fin de séance peinte ; coin calme avec Pico entier qui respire ;</li><li>écrans à part (dessin, miroir, drapeau de mon île, histoires) dans le cadre des activités ;</li><li>espace parent harmonisé.</li></ul> | ci-dessous |
| 4, animations et décor vivant | <ul><li>Plume vole vers l'île choisie sur la carte ;</li><li>les jeux aux visuels simples dessinés : marché, goûter, flotte ou coule, motifs de Rico, chemin de Bip, grand tri, volcan (même pédagogie) ;</li><li>le décor des îles vit : mer, nuages, fumée, palmes, bateau, papillons, hôtes qui respirent et clignent des yeux ;</li><li>des surprises rares, une à la fois ;</li><li>le décor répond au toucher ;</li><li>réactions des hôtes et bruitages adoucis.</li></ul> | ci-dessous |
| 4 bis, les derniers jeux dessinés | <ul><li>les dessins au trait de la goutte, des déchets, du grand tri et du volcan repeints dans la finition album ;</li><li>la rue du camion poubelle peinte, avec les poubelles dessinées ;</li><li>la carte du monde peinte ;</li><li>les mots du jeu des syllabes et les images des histoires sur mesure dans l'imagier.</li></ul> | ci-dessous |
| 5, validation finale | <ul><li>chaque écran de l'audit repris dans Archipel 2, en paysage et en portrait (planches ci-dessous) ;</li><li>audit d'accessibilité de 86 écrans (axe-core, règles WCAG 2.1 A et AA) : aucun défaut grave restant ;</li><li>zone de toucher d'au moins 78 px pour chaque cible de l'enfant, mesurée au doigt, en paysage et en portrait, et aucune cible recouverte ;</li><li>« Réduire les animations » : rien ne tourne sans fin ;</li><li>60 images par seconde sur chaque île et dans les scènes les plus chargées.</li></ul> | ci-dessous |

![L'île des Nombres dans la vitrine de la livraison 1](captures/apres-1-ile-des-nombres-vitrine.webp)

*Livraison 1 : l'île des Nombres telle qu'elle sera au pilote, montée dans la vitrine (`…/v2/#vitrine`) à partir du décor, des lieux et des composants.*

![La famille d'Archipel](captures/apres-2-famille.webp)

*Livraison 1 : Plume et les hôtes des îles, en entier, dans la finition album.*

![Accueil, carte et île des Nombres, avant et après la livraison 2](captures/apres-3-accueil-carte-ile.webp)

*Livraison 2 : le même parcours avant (à gauche) et après (à droite), iPad en paysage, profil « Lou ».*

![Nénuphars, petite et grande fête, gommette, avant et après la livraison 2](captures/apres-4-activite-fetes-gommette.webp)

*Livraison 2 : l'activité des nénuphars dans son cadre habité, les fêtes et la gommette.*

![Île des Mots, théâtre de Pico et dessin pas à pas, avant et après la livraison 3](captures/apres-5-ile-theatre-dessin.webp)

*Livraison 3 : l'île des Mots dessinée (au lieu de la fenêtre d'activités), le théâtre de Pico avec les visages des personnages, le dessin pas à pas dans le cadre de l'Atelier.*

![Carnet, coin calme, fin de séance et espace parent, avant et après la livraison 3](captures/apres-6-carnet-calme-fin-parent.webp)

*Livraison 3 : le carnet qu'on feuillette, le coin calme avec Pico entier, la fin de séance peinte, l'espace parent harmonisé.*

![Les jeux avant la livraison 4](captures/avant-4-jeux.webp)

![Les mêmes jeux après la livraison 4](captures/apres-7-jeux.webp)

*Livraison 4 : les jeux aux visuels encore simples (en haut), puis dessinés comme les nénuphars (en bas), même niveau, même exercice.*

![Le décor vivant et ses surprises](captures/apres-8-decor-vivant.webp)

*Livraison 4 : le décor vivant des îles, figé au milieu de quelques surprises. Elles jouent une à la fois, toutes les 20 à 60 secondes, jamais pendant que Plume parle.*

![Les derniers dessins au trait, avant la livraison 4 bis](captures/avant-5-jeux-4bis.webp)

![Les mêmes jeux, peints](captures/apres-9-jeux-4bis.webp)

*Livraison 4 bis : les derniers dessins au trait (en haut), puis peints (en bas), même niveau, même exercice : la goutte, le camion poubelle dans sa rue, le voyage des déchets, le grand tri, le volcan, la carte du monde, les mots du jeu des syllabes.*

## Validation finale (livraison 5)

Archipel 2 devient l'appli de tous les jours ; la v1 reste en ligne, telle quelle, pour mémoire. Chaque ligne de
l'audit « Écran par écran », reprise :

| Écran | Ce qui manquait dans la v1 | Dans Archipel 2 |
|---|---|---|
| Accueil | un grand vide crème ; l'enfant est une lettre | la plage peinte ; l'enfant sous les traits de son compagnon de voyage |
| Carte | sept ovales semblables, mer plate, rien ne bouge | sept îles dessinées, toutes différentes ; la mer, les nuages et la fumée vivent ; Plume vole vers l'île choisie |
| Choix d'une activité | une fenêtre sur la carte grisée, des emoji | un écran par île : chaque lieu dessiné ouvre son activité ; Plume conseille |
| Cadre d'activité | fond uni, petite zone de jeu, hôte absent | le décor léger de l'île, l'hôte en entier qui réagit, la matière album |
| Lecture | images en emoji ; tambour d'un autre style | l'imagier peint à la place des emoji ; le tambour des chants garde son dessin simple |
| Théâtre de Pico | émotions en emoji | les visages des personnages ; chaque situation jouée sur une petite scène animée |
| Fêtes de réussite | voile sombre, lettres arc-en-ciel, 2 à 4,5 s | un message d'une couleur, des objets dessinés, l'hôte qui réagit ; la grande scène finale |
| Nombres | un rectangle bleu, des assiettes blanches | l'étang des nénuphars, le marché et le goûter peints |
| Énigmes | très sobre, Rico absent | les formes, le chemin de Bip et les motifs dessinés, Rico présent |
| Découvertes | un style cerné d'encre, des emoji | la goutte, le volcan, le grand tri, les déchets et le bassin repeints dans la finition album |
| Gommette | un rond plat | une gommette dans sa lumière, rangée dans le carnet |
| Carnet | une liste de rubriques | un carnet qu'on feuillette : gommettes, dessins, passeport |
| Fin de séance | pas de récapitulatif en images | le coucher de soleil peint et le défi dans une bulle ; le récapitulatif en images reste à faire |
| Coin calme | Pico réduit à sa tête | Pico entier qui respire |
| Espace parent | dense et générique | harmonisé ; titres des domaines dans les couleurs foncées des îles (contraste vérifié) |

![Chaque écran de l'audit dans Archipel 2, iPad en paysage](captures/apres-10-final-paysage.webp)

*Livraison 5 : les seize écrans de l'audit, iPad 11 pouces en paysage (1194 × 834), profil « Lou »
(`tests/e2e/captures5.py`).*

![Les mêmes écrans, iPad en portrait](captures/apres-11-final-portrait.webp)

*Livraison 5 : les mêmes écrans en portrait (834 × 1194).*

### Accessibilité

`tests/e2e/accessibilite.py` passe 86 écrans au crible d'axe-core (un outil de test seulement, jamais chargé par
l'appli), 43 en paysage et les mêmes en portrait, avec « Réduire les animations » en portrait : premier lancement,
accueil, carte, les sept îles, les 17 activités, le dessin et son coloriage, le miroir, mon drapeau, une histoire, le
carnet, le coin calme, la fin de séance, le code parent et les six onglets de l'espace parent. L'enfant d'essai a
déjà progressé : le Suivi montre ses pastilles à chaque état.

| Constat du premier passage | Correction |
|---|---|
| Six éléments décrits par une étiquette sans rôle (boîte du goûter, coups du tambour, modèle du drapeau, modèle du dessin, programme de Bip, points du code parent) | un rôle à chacun (groupe, image, zone d'état) ; le nombre de coups et de chiffres saisis lu par VoiceOver |
| Titres des domaines du Suivi en couleurs vives (1,6 à 4 pour 1) | la couleur foncée de l'île, au moins 4,5 pour 1 |
| Pastilles « En cours » et « Acquise » du Suivi (4,1 et 4,4 pour 1) | des tons plus foncés : 5,2 et 5,4 pour 1 |
| Pastilles de couleur du dessin, du miroir et des drapeaux de 57 à 71 px ; formes et symboles du drapeau de mon île de 54 px de haut | une zone de toucher d'au moins `--cible-min` (85 px en paysage, 82 en portrait) autour de chaque pastille, sans en changer le dessin ; la pastille choisie grossit, pas sa zone |
| Croix et bordure du cadre du drapeau de mon île : 58 et 44 px ; le contour du drapeau ne réagissait pas au doigt | une zone de toucher élargie (84 px en paysage, 107 en portrait) ; le contour laisse passer le toucher |
| Coloriage en portrait : la planche recouvrait le haut de l'écran, la phrase de Plume recouvrait « J'ai fini » (un tiers du bouton touchable) | la planche laisse la place au modèle, à la palette et aux boutons (au moins 93 % de chaque bouton touchable) |
| Mots d'une histoire de 70 px de haut | 85 px de haut ; un mot court garde sa largeur, pour que l'espace entre les mots reste régulier (exception voulue) |
| « Code oublié ? » de 33 px de haut | 44 px, la taille des cibles de l'adulte |

Une exception, voulue : le zoom à deux doigts reste bloqué (`user-scalable=no`), car un enfant de 4 ans qui zoome
par accident ne sait pas revenir ; le Zoom de l'iPad (Réglages › Accessibilité › Zoom) marche toujours.

## Validation finale (livraison 6)

Les 112 images du parcours d'accessibilité (`CAPTURES=<dossier> bash scripts/e2e.sh accessibilite`), passées en revue à l'œil le 29 décembre
2026. Ce qui n'allait pas, et sa correction :

| Écran | Constat | Correction |
|---|---|---|
| Carnet | les oreilles du lapin (elles dépassent de son rond) cachaient le titre de la couverture | la place des oreilles au-dessus du rond |
| Carnet | une rubrique encore vide avait une pastille blanche à côté de son « 0 » | le portrait de Plume, comme sur l'onglet |
| Dessine pas à pas, en portrait | trois cartes par rangée : la dernière, seule, sous le bord de l'écran | quatre par rangée, tout tient sans défiler |
| Espace parent, Histoires | sept héros : Nova, arrivée avec l'île du Ciel, manquait | huit héros ; un test compare la liste aux hôtes des îles |

![Les écrans de la livraison 6, iPad en paysage](captures/apres-12-livraison6-paysage.webp)

*Livraison 6 : l'île du Ciel, les activités nouvelles ou refaites (au premier niveau), le choix des dessins et le carnet, iPad 11 pouces en paysage
(1194 × 834), profil « Lou ».*

![Les mêmes écrans, iPad en portrait](captures/apres-13-livraison6-portrait.webp)

*Livraison 6 : les mêmes écrans en portrait (834 × 1194).*
