# Archipel 2

> **Branche v2 : la refonte d'Archipel, publiée sur https://musshadow.github.io/archipel/v2/ sous le nom « Archipel 2 ».**
> La première version reste sur https://musshadow.github.io/archipel/ (branche `v1`, étiquette `v1.0`) ; la branche `main` publie les deux.
> Les deux applis partagent le stockage du navigateur : la v2 a ses propres clés (`archipel2.donnees`, `archipel2.voix`, `archipel2.cleapi`,
> `archipel2.dessins.‹profil›`, `archipel2.copie`) et ses propres caches (`archipel2-‹version›`, `archipel2-voix`, `archipel2-images`,
> `archipel2-polices`), réunis dans `src/identite.ts` et `src/sw.js`.
> Elle n'écrit jamais dans ceux de la v1 et ne lit `archipel.v1` que pour reprendre ses progrès (espace parent › Données).
> Sur l'iPad, chaque icône a son propre stockage (comportement de Safari pour une appli ajoutée à l'écran d'accueil,
> qu'aucun test ne vérifie ici) : on passe par la sauvegarde (Copier dans la v1, puis « J'ai une sauvegarde »
> au premier lancement de la v2, ou Restaurer dans son espace parent). Quand la v1 est sur le même appareil (Safari,
> ordinateur), la v2 lit ses progrès (`archipel.v1`, sans jamais l'écrire) et propose de les reprendre.
> **Depuis la livraison 5, Archipel 2 est l'appli de tous les jours** ; la v1 reste en ligne, telle quelle, pour mémoire.
> **Pour reprendre le projet (avec Claude ou un autre assistant) : lire d'abord [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md).**

## Refonte v2 : où en est-on ?

La v2 refait ce que l'enfant voit et touche, dans un seul style d'illustration (« album illustré »), en gardant le moteur
adaptatif, la pédagogie, la voix et le hors-ligne. Tout est décrit dans `docs/design/` :

- [`audit-visuel.md`](docs/design/audit-visuel.md) : l'état des lieux de la v1, captures « avant » et « après » ;
- [`identite-visuelle.md`](docs/design/identite-visuelle.md) : la direction artistique (lumière, matière, couleurs, mouvement, décor vivant) ;
- [`systeme-de-design.md`](docs/design/systeme-de-design.md) : jetons, composants, îles extensibles, images, accessibilité ;
- [`guide-personnages.md`](docs/design/guide-personnages.md) : Plume et les hôtes, leurs signes, leurs expressions et leurs portraits ;
- [`feuille-de-route-refonte.md`](docs/design/feuille-de-route-refonte.md) : les six livraisons et leur avancement.

La refonte est terminée : livraisons **0 à 5** faites, avec les retours des essais sur l'iPad (lots A à G : les lots F
et G ont leur section plus bas ; les lots A à E sont décrits dans leurs messages de commit, dans
`docs/design/systeme-de-design.md` pour les marionnettes et les scènes, et résumés dans `PROJECT_CONTEXT.md`).
La livraison 5 (validation finale) est décrite dans la section du même nom ; avant elle, les livraisons **0** (cohabitation avec la v1), **1** (fondations : polices embarquées, système de design,
atelier d'illustration, personnages, île des Nombres, imagier) et **2** (pilote : accueil sur la plage avec le
compagnon de voyage de l'enfant, carte redessinée, écran de l'île des Nombres, cadre d'activité habité pour toutes les
activités, nénuphars redessinés, fêtes et gommette de la grenouille dans la matière album, fondu entre les écrans) et
**3** (généralisation : les sept îles dessinées avec leur écran, l'imagier à la place des emoji, les visages dessinés
des personnages et les émotions du théâtre de Pico, le carnet qu'on feuillette, la fin de séance et le coin calme
peints, les écrans à part dans le cadre des activités, l'espace parent harmonisé), **4** (animations et décor vivant)
et **4 bis** (les derniers jeux dessinés).
La vitrine cachée https://musshadow.github.io/archipel/v2/#vitrine montre les fondations en taille réelle.
La **livraison 6** (nouveaux contenus) est complète : ses sept lots, puis sa validation finale (voir sa section, après celles des lots F et G).
(Les sections « Livraison 1 » à « Livraison 3 » plus bas racontent les livraisons de la v1.)

Application éducative adaptative pour un enfant de 4 à 6 ans, pensée pour l'iPad.
Un archipel de huit îles à explorer avec Plume, un colibri voyageur : nombres, lecture, drapeaux du monde, énigmes et formes, découvertes, dessin et musique, émotions et corps, ciel, planètes et temps qui passe.

Principes : pas de publicité, pas d'achat, pas de compte, pas d'inconnus, pas d'accès libre à Internet.
Les progrès restent sur l'appareil. Les séances sont courtes (12 minutes par défaut) et se terminent par un défi à faire hors écran.
Plume parle avec une voix naturelle enregistrée à l'avance (voix de synthèse libre), même sans Internet.

## Livraison 1

- **Le grand départ** : la première aventure de l'enfant, trois mini-parcours dont la difficulté bouge à chaque réponse, pour régler les niveaux de départ en jouant.
- **Carte de l'archipel** : missions proposées par le planificateur (révisions dues, compétences « à la frontière », équilibre entre domaines, objectifs du parent), soleil qui mesure le temps de séance, choix de l'activité sur chaque île.
- **Île des Nombres** : le marché de Basile (quantités, compléments à 10, dizaines), les nénuphars (ligne numérique, bonds en avant et en arrière, de 2 en 2), le partage du goûter (parts égales, reste, combien chacun).
- **Île des Mots** : les chants de Mona (syllabes frappées, rimes, début et premier son des mots), l'atelier des syllabes (entendre, fabriquer, écrire), lis et trouve (mots, groupes de mots et petites phrases déchiffrables, lettres muettes en gris, mots-outils soulignés).
- **Port des Voyages** : le drapeau mystère, 50 drapeaux et une carte du monde simplifiée.
- **Moteur adaptatif** : modèle de type Elo par compétence (hasard et indices pris en compte), escalier de difficulté, révisions espacées (1, 3, 7, 14, 30 jours), états de maîtrise (découverte, en cours, acquise, consolidée).
- **Plume** donne des indices en 4 étapes ; après 4 erreurs d'affilée, une pause au **coin calme** est proposée (respiration avec Pico).
- **Gommettes** jamais promises à l'avance, toujours expliquées ; **carnet d'explorateur** et passeport des drapeaux ; un défi hors écran à chaque fin de séance.
- **Espace parent** (appui long sur le cadenas puis code, ou « Code oublié ? ») : suivi par compétence, objectifs (trois au plus), profils, réglages (durée, voix, débit, sons connus, mode accompagné), **studio voix** (vos encouragements enregistrés), sauvegarde et restauration.

## Livraison 2

- **Île des Énigmes** (Rico) : *les formes de Rico* (formes planes : nommer, compter les côtés qui s'allument un par un ; solides : boule, cube, pavé, cylindre, cône, pyramide, retrouver un solide dans les objets, deviner la trace qu'il laisse), *le chemin de Bip* (programmer un robot avec des flèches, puis trouver la flèche qui se trompe : toute correction qui marche est acceptée), *les motifs de Rico* (continuer une suite, trouver l'erreur, compléter un trou, tableau à double entrée).
- **Île du Cœur** (Pico) : *le théâtre de Pico* (émotions, leurs causes, comment aider, goûts différents, fausse croyance en bande dessinée, émotion cachée) ; le coin calme est aussi sur l'île.
- **Île des Découvertes** (Octave) : *flotte ou coule ?* (prédire, tester dans le bassin, comprendre ; au niveau 3, « ce n'est pas la taille qui compte »).
- **Île de l'Atelier** (Kiki) : *dessine pas à pas* — douze vrais dessins (soleil, maison, fleur, arbre, poisson, chat, bateau, escargot, lapin, papillon, voiture, oiseau). Le dessin terminé est montré, puis il disparaît ; Kiki le refait trait par trait (démonstration animée), l'enfant suit au doigt, chaque trait est vérifié (couverture et précision), un trait trop loin s'efface sans reproche. Trois niveaux : pointillés, repères légers, de mémoire. À la fin : comparaison avec le modèle, coloriage au pot de peinture, rangement dans la galerie du carnet. Et *le miroir de Kiki* (dessin symétrique, 1 ou 2 miroirs).
- **Port des Voyages** : *l'atelier des drapeaux* (colorier d'après le modèle, puis de mémoire, puis repérer le vrai drapeau parmi des drapeaux à l'envers) et *le drapeau de mon île* (forme, couleurs, symbole ; affiché dans le carnet).
- **Histoires sur mesure** : dans l'espace parent (onglet Histoires), Claude écrit une petite histoire avec la clé API du parent (thème, héros, longueur, sons connus de l'enfant ; jamais son prénom). Les mots probablement trop difficiles sont surlignés ; le parent valide, réécrit ou jette. L'enfant lit sur l'île des Mots : mots touchables, phrase lue à voix haute, question de compréhension.
- **Carnet** : drapeau de mon île, gommettes, galerie des dessins (12 derniers, sur l'appareil), passeport.

## Livraison 2 bis : la voix naturelle de Plume

- **Voix naturelle** : tout ce que dit Plume a été enregistré à l'avance avec une voix française neuronale libre,
  *Supertonic 3* (voix « F1 », débit posé), choisie à l'écoute parmi trois ; remplacée fin décembre 2026 (« La nouvelle voix de Plume »,
  plus bas). Environ 4 700 clips (près de 2 heures de parole) : phrases entières,
  et pour les phrases à trous très variées (listes de mots, programmes de Bip, suites de motifs), des morceaux coupés
  à la ponctuation et aux fins de liste, que la lecture recolle avec les pauses de la ponctuation. Jamais de lecture
  mot à mot sans ponctuation : ce que la voix naturelle ne peut pas dire en entier (histoires sur mesure, phrase
  nouvelle) est lu par la voix de l'appareil, en entier.
- **Le prénom de l'enfant n'est jamais enregistré** (le pack est public) : la voix naturelle dit la phrase sans lui
  (« Bonjour ! » au lieu de « Bonjour Léa ! », « ton île » au lieu de « l'île de Léa »). Le prénom reste affiché.
- **Hors ligne** : le pack (MP3 mono 32 kb/s, environ 30 Mo, un paquet commun et un par île) est servi par GitHub Pages et
  gardé par le service worker, à part du code : une mise à jour de l'appli ne le retélécharge pas.
- **Espace parent** (Réglages) : « Voix de Plume : Naturelle / De l'iPad », état du pack (prêt, en téléchargement,
  indisponible), voix de l'iPad en secours, débit lent ou rapide appliqué sans changer la hauteur de la voix.
  Les encouragements enregistrés dans le studio voix passent toujours avant Plume.
- **Lecture** : un seul point d'entrée, `speech.say(texte, débit?)`, dont la promesse est tenue à la fin de la phrase ;
  clips décodés et joués par l'`AudioContext` déverrouillé au premier contact de l'enfant.

## Livraison 3 : l'île des Découvertes

- **Le voyage de la goutte** (Octave) : Ploc, une goutte d'eau, fait le grand tour, raconté comme un dialogue
  (« Ploc demande… Octave répond… »), en six niveaux qui s'ouvrent au fil des réussites :
  1. *la ronde de la nature* : qui a besoin d'eau pour vivre, puis « et ensuite ? » (mer, vapeur, nuage, pluie ou neige,
     rivière ou nappe sous la terre) ;
  2. *le labo d'Octave* : glace, eau, vapeur, selon qu'on chauffe ou qu'on refroidit (glaçon au soleil, congélateur,
     flaque qui sèche, linge, casserole, buée du miroir) ;
  3. *de la source au robinet* : pompe, usine d'eau potable (des bulles, les saletés enlevées, les microbes chassés),
     château d'eau ou réservoir sur la colline (l'eau descend toute seule, plus il est haut, plus elle pousse fort),
     quelle eau peut-on boire ;
  4. *du robinet à la station d'épuration* : égouts, grilles, bassin à bulles où des bactéries mangent la saleté,
     bassin calme où la boue tombe au fond, retour à la rivière (assez propre pour les poissons, pas pour boire) ;
  5. *le grand tour* : quatre étapes qui se suivent, l'une cachée ; aucune mauvaise réponse ne peut aller à sa place ;
  6. *les bons gestes* : lingettes à la poubelle (ni aux toilettes, ni au bac jaune), robinet fermé pendant le brossage,
     douche rapide plutôt que grand bain.
  Chaque mauvaise réponse a son explication ; le « ? » se remplit avec la bonne réponse. Six compétences suivies dans
  l'espace parent, astuces parent et trois défis hors écran (mini château d'eau, buée, château d'eau du quartier).
- **Le volcan d'Octave** : Octave enfile sa combinaison argentée, l'enfant devient apprenti volcanologue, en six niveaux :
  1. *dans le volcan* : on touche les parties du volcan coupé en deux (poche de magma, cheminée, cratère, lave, nuage
     de cendres) ;
  2. *l'éruption* : faire monter le magma au doigt, de la poche jusqu'au cratère (toucher la poche marche aussi), puis
     « et ensuite ? » (le volcan gronde, l'éruption, la lave qui coule, le nuage de cendres, la pierre, l'île qui grandit,
     les plantes qui reviennent) et l'étape qui manque ;
  3. *la lave* : très chaude, elle coule ; en refroidissant, elle devient pierre (comme l'eau qui gèle) ; la pierre ponce
     flotte ; le sable noir des volcans ;
  4. *volcans rouges, volcans gris* ; endormis ou réveillés (les volcans d'Auvergne dorment) ;
  5. *le métier de volcanologue* : combinaison argentée, casque, masque à gaz, sismomètre, thermomètre, drone ; quand
     le volcan se réveille, on s'éloigne avec les adultes ;
  6. *les volcans du monde* et les drapeaux de leurs pays (mont Fuji, Etna, Stromboli, piton de la Fournaise, puy de
     Dôme, Hawaï, Yellowstone, Indonésie, Santorin, Andes, mont Cameroun), et le geyser.
  Chaque mauvaise réponse a son explication ; six compétences suivies dans l'espace parent, astuces parent (chocolat
  fondu, bouteille d'eau gazeuse, Vulcania) et trois défis hors écran (volcan au bicarbonate, volcan coupé à dessiner,
  pierre ponce dans l'eau).
- **Le grand tri** (Octave et Basile, qui revient du marché) : on glisse chaque déchet dans la bonne poubelle (ou on
  touche le déchet, puis la poubelle ; toucher une poubelle dit à quoi elle sert), en six niveaux :
  1. *le bac jaune* (emballages en plastique, en métal, en carton) et ce qui ne se recycle pas ;
  2. *le verre* (bouteilles, pots, bocaux) ; 3. *les restes de cuisine* ; 4. *les papiers* ;
  5. *les pièges* : verre à boire cassé et vaisselle (pas avec le verre), couvercle en métal d'un bocal (bac jaune), boîte
     à pizza un peu grasse (bac jaune), jouet cassé (pas un emballage) ; 6. *le grand tri* : toutes les poubelles.
  Couleurs nationales par défaut (emballages et papiers au bac jaune, verre au bac vert, restes de cuisine au bac marron,
  le reste au bac gris). **Espace parent › Réglages › Tri des déchets** : papiers dans un bac bleu, restes de cuisine au
  composteur, couleurs de Paris (verre au bac blanc, reste au bac vert) ; consignes de chez vous : appli Guide du tri
  de Citeo. Toutes les phrases dites existent pour chaque réglage. Une erreur dit à quoi sert la poubelle choisie et ce
  qu'est le déchet ; indice 3 : la bonne poubelle brille ; indice 4 : Plume range le déchet en le disant.
- **Le voyage des déchets** (Octave) : le camion poubelle et les éboueurs, héros de tous les jours, en six niveaux :
  1. *le camion poubelle* : glisser la poubelle jusqu'à l'arrière du camion (ou la toucher, puis le camion), le
     lève-conteneur la vide, l'éboueur la repose et le camion repart en klaxonnant ; qui ramasse nos poubelles ; quand
     le camion passe, on reste sur le trottoir ;
  2. *où va chaque camion* : centre de tri, usine du verre, compost, usine qui brûle les déchets et chauffe des maisons ;
  3. *le centre de tri* : le tapis roulant, à trier par matière (plastique, métal, papier et carton) ; le gros aimant
     attrape la boîte de conserve ;
  4. *une nouvelle vie* : une bouteille en plastique devient un pull ou le rembourrage d'une peluche, une canette un vélo,
     le verre de nouvelles bouteilles, les papiers un cahier, les briques du papier toilette, les épluchures du compost
     pour les légumes (et l'inverse : avec quoi a-t-on fait ce vélo ?) ; le voyage en entier, une étape cachée ;
  5. *ni dans le bac jaune, ni dans le bac gris* : piles (magasin), médicaments (pharmacie), vêtements (borne),
     chaise cassée, branches et peinture (déchetterie) ;
  6. *faire moins de déchets* : gourde, sac en tissu, réparer, donner, boîte à goûter, eau du robinet.
  Les poubelles suivent les réglages du grand tri (avec un composteur, les épluchures ne prennent pas le camion).
  Un mauvais choix n'est jamais juste aussi (pas de bouteilles neuves pour le plastique, qui peut aussi redevenir une
  bouteille ; pas de papier pour un produit en papier).

## Validation finale (livraison 5)

Archipel 2 devient l'appli de tous les jours. Tout a été repassé : les données, le hors-ligne et les mises à jour,
l'espace parent et la confidentialité, l'accessibilité, les performances, et chaque écran de l'audit (captures finales
dans [`audit-visuel.md`](docs/design/audit-visuel.md), section « Validation finale »). Une relecture indépendante a
suivi ; ses constats sont tous traités (liste ci-dessous, avec les corrections).

- **Reprendre ses progrès dès le premier lancement** : l'écran « Bienvenue dans Archipel » propose « J'ai une
  sauvegarde ». On y colle la sauvegarde copiée dans l'ancienne icône (ou un autre iPad) : profils, progrès, réglages et
  code parent reviennent, sans créer de profil pour rien, et l'écran « Tout est prêt » rappelle où trouver l'espace
  parent et ce qui reste dans l'autre icône (dessins, studio voix, clé des histoires). Une sauvegarde sans code parent
  fait d'abord choisir le code ; rien n'est gardé avant (« Annuler » ramène à la bienvenue, sans rien garder). Si la v1
  est sur le même appareil (Safari, ordinateur), sa reprise est proposée en premier, d'un appui.
- **Ne jamais perdre de progrès** : avant de remplacer les données (une sauvegarde, la v1), la confirmation donne la date
  de la dernière séance des deux côtés, et met en garde si ce qui est sur l'appareil est plus récent. Une sauvegarde
  abîmée mais lisible (un profil vide, un âge en lettres, un débit inconnu) ne fait plus planter le bouton : on garde ce
  qui a la bonne forme. Les réglages de la voix restaurés s'appliquent aussitôt, sans relancer l'appli. Si l'appareil
  refuse d'enregistrer (mémoire pleine), rien n'est changé et un message le dit. L'appli demande au navigateur de ne
  jamais effacer ses données pour faire de la place (`navigator.storage.persist`). La carte « Sauvegarder » dit la date
  de la dernière copie.
- **« Tout effacer » efface tout** ce que la v2 garde sur l'appareil : profils, progrès, dessins, enregistrements du
  studio voix, clé des histoires, réglages, code. Jamais la v1. Supprimer un enfant supprime aussi ses dessins.
- **Accessibilité** (`tests/e2e/accessibilite.py`) : 90 écrans passés au crible d'axe-core (règles WCAG 2.1 A et AA ;
  45 en paysage, les mêmes en portrait, avec « Réduire les animations »), avec un enfant qui a déjà progressé (les
  pastilles du Suivi à chaque état), sans défaut grave. Corrigé en route : six éléments décrits sans rôle (boîte du
  goûter, coups du tambour, modèle du drapeau, modèle du dessin, programme de Bip, points du code parent ; les
  nombres sont lus par VoiceOver), les titres des domaines du Suivi en couleurs trop claires (de 1,6 à 4 pour 1 :
  désormais le foncé de chaque île), les pastilles « En cours » et « Acquise » du Suivi (4,1 et 4,4 pour 1, désormais
  5,2 et 5,4), et des cibles trop petites ou recouvertes pour un doigt d'enfant : pastilles de couleur du dessin, du
  miroir et des drapeaux, formes et symboles du drapeau de mon île, croix et bordure du cadre de ce drapeau (la
  bordure du drapeau ne volait plus les touchers), boutons du coloriage en portrait (la planche, trop grande,
  recouvrait le haut de l'écran et la phrase de Plume recouvrait « J'ai fini »). Chaque cible de l'enfant a
  maintenant une zone de toucher d'au moins 78 px dans les deux sens (mesurée au doigt : le point touché à 39 px du
  centre tombe encore sur elle), en paysage et en portrait, et aucune n'est recouverte (huit points sur neuf de sa
  surface tombent sur elle) ; une pastille garde son dessin et gagne une marge invisible, la pastille choisie grossit
  sans élargir sa zone. Exceptions voulues : un mot court d'une histoire garde sa largeur (l'espace entre les mots
  reste régulier pour un lecteur débutant ; chaque mot fait 85 px de haut) ; le zoom à deux doigts reste bloqué (un
  enfant de 4 ans qui zoome par accident ne sait pas revenir), le Zoom de l'iPad marche toujours.
- **Performances** (`tests/e2e/performances.py`) : 60 images par seconde sur chaque île, pendant le vol de Plume,
  l'éruption, la pluie de la goutte, le tapis du tri, et maintenant les deux scènes les plus chargées du théâtre
  (l'orage, la croyance). Une scène qui apparaît fait une ou deux images longues (le décor et les figurines à décoder,
  150 à 400 ms dans Chrome sans carte graphique) : le rideau attend désormais qu'elles soient passées (deux images
  courtes de suite) pour s'ouvrir, et le test vérifie qu'il ne bouge pendant aucune image longue. Dans Chrome, sur
  l'ordinateur de test : accueil affiché en 0,2 s, carte prête 1,3 s après l'appui sur le prénom (Plume s'y pose).
- **Données** (`tests/e2e/donnees.py`) : la sauvegarde contient profils, progrès, réglages et histoires, jamais la clé
  API ni les dessins (un dessin est posé sur l'appareil pour le vérifier) ; restaurée sur un appareil neuf, tout revient
  à l'identique, la voix suit les réglages restaurés et l'enfant rejoue aussitôt ; un texte abîmé ou vide est refusé
  sans rien changer ; une sauvegarde plus ancienne met en garde ; « Tout effacer » demande confirmation et ne laisse rien.
- **Hors ligne et mises à jour** (`tests/e2e/miseajour.py`) : servie par un vrai serveur local, qui compte lui-même
  chaque fichier servi (la page ne voit pas les requêtes du service worker), l'appli se met en cache, s'ouvre sans
  réseau (images, voix, activité) ; une nouvelle version remplace l'ancienne sans qu'un seul fichier de voix ou
  d'image soit servi de nouveau, et sans toucher aux données de l'enfant.
- **Espace parent et confidentialité** (`tests/e2e/parent.py`) : un mauvais code n'ouvre rien ; le Suivi passe d'un
  enfant à l'autre ; un enfant ajouté est sur l'accueil ; réglages, voix (appliquée tout de suite) et astuces se
  gardent ; une histoire sur mesure part vers l'API Claude sans prénom ni âge, la clé seulement dans l'en-tête ;
  pendant tout le parcours, aucune autre adresse n'est appelée. Le champ libre du thème rappelle « sans prénom ».
- **Captures finales** (`tests/e2e/captures5.py`) : les seize écrans de l'audit, en paysage et en portrait.
- `axe-core` est une dépendance de développement (tests seulement) : rien n'est ajouté à l'appli.

## Retours de l'essai (décembre 2026), lot F

- **Plume se repose, avec sa voix** : quand l'enfant touche son prénom alors que le temps de jeu est fini, la phrase
  passait par la voix de l'appareil (le prénom retiré était celui du dernier enfant actif, et la voix naturelle n'était
  pas encore chargée à l'ouverture). Tous les prénoms des profils sont retirés de ce que dit la voix, et la première
  phrase attend la voix naturelle 2,5 s au plus.
- **Lis et trouve** : 97 mots au lieu de 29 (tous dessinés par l'imagier), et des phrases de quatre sortes : « la moto
  est sur le lit », « … est sous le lit », « le rat est dans la cabane » (avec un contenant : la cabane, le tiroir, le
  camion…), « deux motos », « trois motos » (le s du pluriel en gris), en plus de « … et … ». « l' » se colle au mot
  (« l'avion »), l'article ne se sépare jamais de son nom en fin de ligne. Les mots qu'il n'a pas lus depuis le plus
  longtemps passent d'abord, d'une séance à l'autre (`objets()`, gardé dans le profil) : un mot qu'il vient de lire ne
  revient pas dans la même séance. Les personnes (papa, maman, papi, mamie, le bébé) ne vont ni sur, ni sous, ni dans
  quelque chose. Chaque phrase possible a sa voix naturelle (les morceaux « la moto » | « est sous le lit » se
  recollent).
- **« Pot de yaourt »** se disait « pot de your » : la voix lit « pot deu ya-ourte » (`voix/prononciation.json`).
- **Répondre après la question** (espace parent, Réglages, « Écoute de … », pour chaque enfant) : pendant que Plume
  pose la question, les réponses restent visibles mais pâles, et ne réagissent pas (ni au doigt, ni au clavier) ;
  l'oreille reste éclairée, et fait un petit signe si l'enfant touche trop tôt (l'oreille et Plume attendent aussi la
  fin de la question). Les réponses s'éveillent en douceur dès que Plume a fini. Ensuite, la réécoute (l'oreille) ne
  les rendort pas ; et si la voix ne part pas, elles s'éveillent quand même.
- **Le volcan, au premier niveau** : une partie du volcan ne revient plus deux fois dans une partie de jeu (« touche la
  lave » et « où est la lave ? » comptent pour une seule). Trois nouvelles façons de jouer avec le volcan coupé en deux :
  l'intrus (un poisson dans la poche de magma, un bonhomme de neige sur la lave… : dix intrus), les outils d'Octave à
  glisser au bon endroit (son drone au-dessus du cratère ou jusqu'au nuage, son thermomètre qui vise la lave de loin :
  il revient dans la main d'Octave et un trait de visée montre la lave ; son drapeau au bord du cratère d'un volcan
  endormi ; toucher l'endroit marche aussi), et « Octave se trompe » (il montre une partie et dit un nom : a-t-il
  raison ? sinon, on lui montre la bonne). Au premier niveau, chaque question compte pour la partie du volcan dont elle
  parle : la lave (touchée, visée au thermomètre, ou avec un intrus dessus) ne revient pas dans la même partie de jeu.
- **Le théâtre de Pico, animé** (`src/activities/theatre_scene.ts`) : chaque exercice du théâtre (sauf les visages, qui
  sont la réponse) se joue sur une petite scène de théâtre au lieu de deux images. Le rideau s'ouvre, puis les
  personnages jouent la situation pendant que Plume la raconte : la glace de Basile qui tombe, le gros chien qui aboie,
  la tour de Rico qu'un pied fait tomber, le clown qui sort de la boîte, l'orage, le ballon arraché, le ballon rouge sous
  l'oreiller, la pluie qui gâche le parc… Pour « Comment se sent… ? », le visage reste neutre pendant la scène ; après
  la bonne réponse, l'émotion paraît sur la scène (et un petit geste : un saut de joie, un tremblement de peur…).
  Pour l'aide, le personnage montre son émotion, puis l'aide se joue (on cherche le doudou avec lui, on lui prête une
  lampe, on reconstruit la tour ensemble…) et il retrouve le sourire. L'émotion cachée : il sourit, puis on voit ce
  qu'il ressent vraiment. Les goûts : il pense à ce qu'il aime, puis il va le prendre. « Où va-t-il chercher ? » : il
  range son objet et sort, l'autre le déplace, il revient ; puis il va là où il croit que c'est. La boîte surprise : on
  regarde dedans, puis il arrive sans avoir rien vu ; sa bulle montre ce qu'il croit. Une erreur rejoue la scène (pour
  « Comment se sent… ? », Plume redit l'histoire), l'oreille et le premier indice aussi ; toucher la scène la rejoue.
  Après la bonne réponse, la fête se limite au message, pour ne pas cacher la scène. Les décors (trois toiles de fond,
  le cadre, les rideaux, le diable de la boîte, l'éclair) sont peints par l'atelier (`scripts/illustration/
  theatre_scene.py`), comme les figurines neutres ; les accessoires viennent de l'imagier.

## Retours de l'essai (décembre 2026), lot G

Deux retours de l'essai sur l'iPad, dans le volcan d'Octave.

- **« On ne peut pas cliquer sur la glace »** : la glace (et le chocolat) est posée au bord du cratère, entre le nuage
  de cendres et le cratère, deux parties du volcan, donc deux mauvaises réponses. Dans Chrome, un appui au milieu de la
  glace marchait ; deux faiblesses expliquent ce qui a pu se passer sur l'iPad (non vérifié sur un iPad) : sa zone de
  toucher ne dépassait le dessin que de 12 points (un doigt d'enfant un peu à côté tombait sur le nuage ou le cratère,
  et Plume parlait du nuage ou du cratère) ; et l'intrus ne répondait qu'au « clic » que le navigateur fabrique après
  l'appui (s'il ne vient pas, rien ne se passe). Maintenant, pour les dix intrus : leur zone de toucher couvre le
  dessin et la marge d'un doigt tout autour (8 unités de la scène, 23 à 24 points, 4 à 5 mm sur l'iPad Pro 11 ; 36 à
  42 unités en tout : 109 à 128 points en paysage, 102 à 119 en portrait, mesurés dans Chrome à la taille de l'iPad
  Pro 11), par-dessus les parties du volcan ; elle est faite comme celles des parties (un bouton qui ne contient que
  sa zone ; le dessin est à part, dessous, et ne prend pas le doigt) ; et la question répond au doigt lui-même
  (l'appui puis le doigt levé au même endroit), comme le magma et le soleil, sans attendre le clic. Chaque doigt
  compte à part : un autre doigt posé ailleurs (la main qui tient l'iPad) n'empêche pas de répondre ; un doigt resté
  posé plus de 2,5 s, ou qui a glissé loin, ne répond pas. Le clic reste pour le clavier ; celui qui suit un doigt ne
  compte pas deux fois, même traité en retard. « Répondre après la question » : un doigt posé pendant la question et
  levé après ne répond toujours pas. Le dessin ne change pas ; la zone, invisible, ne se voit que quand l'appli la
  montre : l'aide de Plume (« Regarde, ça brille ici »), le cadre du focus au clavier, le vert de la bonne réponse.
  **Exception voulue à la règle des 78 points** (décision D21 de `PROJECT_CONTEXT.md`, prise par le propriétaire le
  18 décembre 2026) : dans la question de
  l'intrus, sa zone passe avant les parties qu'elle recouvre, qui sont de mauvaises réponses. Ce qui reste à toucher
  (le plus grand carré, en portrait, mesuré dans Chrome par la relecture indépendante) : le cratère, 16 points sous
  la glace et 13 sous le chocolat (27 et 24 avant ce lot) ; la cheminée, 44 sous le nounours (55 avant) et 69 sous le
  glaçon (81 avant) ; le nuage, 65 sous la glace (72 avant) ; le cratère, 72 sous le canard et le ballon (82 avant).
  Toucher là, c'est toucher l'intrus. Au clavier, chaque partie reste un bouton (Entrée sur « Le cratère » donne son
  explication).
  Parcours `tests/e2e/intrus.py` (un vrai doigt simulé, iPad Pro 11, paysage et portrait).
- **« le » parfois prononcé « l »** : après un verbe, la reconnaissance vocale entendait « Túchela » pour « Touche-le. »
  (le contrôle de la génération, qui écoute un clip si court après « Je dis », ne l'avait pas vu), et « Glisse le verle
  le haut du ciel » pour « glisse-le vers le haut du ciel » (la goutte). La voix lit
  désormais « -leu » (`voix/prononciation.json`, comme « pot deu ya-ourte ») : « Touche-le », « Trouve-le, et
  touche-le » (l'intrus), « Fais-le monter » (le magma, au début de chaque partie), « fais-le glisser » (le soleil),
  et ailleurs « glisse-le », « touche-le pour faire pleuvoir », « Suivons-le » (la goutte), « Regarde-le bien »
  (l'atelier). Huit clips refaits, tous entendus juste, seuls ; les paquets « découvertes » et « atelier » changent.
  Les 207 phrases du volcan qui disent « le » ont été réécoutées par la reconnaissance vocale : seule « Touche-le. »
  était entendue de travers (elle pardonne parfois : ce n'est pas une écoute humaine).
- Pour les tests de bout en bout : `__archipelTest.intrus = ["glace"]` impose les prochains intrus du premier niveau,
  dans l'ordre ; deux intrus de la même partie du volcan dans une même séance : le second est sauté (une séance ne
  repose pas la même partie du volcan).

## Livraison 6 : nouveaux contenus

Le plan est le document « Archipel 2 — plan de la livraison 6 », dans le compte claude.ai du propriétaire ; ses
décisions sont les D22 et suivantes de `PROJECT_CONTEXT.md`. Sept lots : le tracé (capitales, chiffres et cursive), les sons
des lettres en vraie voix, le corps humain et l'île du Ciel avec l'espace, le temps, l'orchestre, raisonner, les
métiers. Les sept sont faits (décembre 2026).

### Lot 1, 1re partie : le tracé au doigt, la cursive, et leur essai

- **La brique « doigt »** (`src/doigt.ts`) : une surface suit un seul doigt, du moment où il se pose
  (`pointerdown`) à celui où il se lève (`pointerup`), avec ses points (même ceux que le navigateur regroupe, à
  0,35 unité d'écart au moins), leurs temps, et la taille du contact, la plus grande vue pendant le trait (une paume
  s'élargit en s'appuyant). Un deuxième doigt posé en même temps est ignoré, sauf si la surface le préfère (le
  premier trait est alors annulé). Un trait coupé par le système (`pointercancel`) finit comme un doigt levé, ou
  s'annule si la surface le demande ; la capture perdue sans doigt levé finit toujours le trait ; un nouveau premier
  doigt alors qu'un trait au doigt est en cours veut dire que le doigt d'avant est parti sans qu'on le voie (un trait
  au crayon, lui, continue). Le dessin pas à pas et le miroir de Kiki passent aussi par elle
  (`tests/e2e/livraison2.py`).
- **Les modèles** (`src/traces.ts`, sans DOM, testé) : les 26 capitales, les capitales accentuées d'un prénom
  (À Â Ä Ç É È Ê Ë Î Ï Ô Ö Ù Û Ü Ÿ), le trait d'union et les chiffres de 0 à 9, en traits rangés dans l'ordre où on
  les fait (revus à la validation finale : le N, le M, le V, le W, le Z et le K ne lèvent plus le doigt à leurs coins). Les
  traits droits descendent, sauf le petit trait du 1 et la fin du N, du V et du W (ils montent) et le côté droit du U ;
  les ronds partent du haut et tournent vers la gauche (le C et le G partent en haut à droite) ; le 1 a son petit
  trait, le 7 n'a pas de barre (D27). Une capitale fait 76 unités de haut dans un carré de 100.
- **La correction** (la tolérance `tol` vaut 9 unités par défaut) : un point du modèle est couvert quand l'encre passe
  à moins de 0,8 × `tol` (7,2 unités ; le corps pâle de la lettre fait 6 unités de chaque côté). Un trait du modèle
  est fait quand il est couvert à 75 % (85 % pour un trait fermé : O, 0, 8), sans bout oublié de plus de 15 % de sa
  longueur (ni de plus de 18 unités, sauf en cursive), et suivi par un même trait d'encre sur 40 % au moins ; un trait à
  coins (le petit trait du 1 et sa tige, la fin du N) se note morceau par morceau. Un toucher (un trait d'encre de moins de 4 unités) ne fait aucun trait ; un point
  du tréma se fait d'un toucher ou d'un petit trait (moins de 12 unités) posé à moins de 0,7 × `tol`. Le caractère est
  réussi quand tous ses traits sont faits, que la moitié de l'encre au moins est « sur le modèle » (à moins de
  1,35 × `tol`, 12 unités), qu'aucun trait d'encre n'en sort sur plus de 20 unités (un C fermé en O) et qu'aucun n'est
  plus de deux fois et demie plus long que ce qu'il couvre (un gribouillis ; repasser un trait n'en est pas un).
  L'ordre des traits est libre. Le sens de chaque trait est mesuré et montré, jamais exigé (D26). Un trait dont moins
  de 35 % de l'encre est sur le modèle ne compte pas : il s'efface.
- **La cursive** (`src/cursive.ts`, sans DOM, testé ; D26, avancée au lot 1) : les 26 minuscules attachées et le é,
  rangées par familles (Éduscol, 2025 : la boucle e l i u t b f, les ronds, les ponts, le reste). Repères d'Éduscol
  (« la forme des lettres ») : les ronds (a, c, d, g, o, q) partent d'en haut à droite et tournent vers la gauche ; la
  descente des boucles est droite ; les ponts (m, n) remontent sur le trait précédent sans boucle ; attaques et
  sorties à mi-hauteur du corps, sorties hautes pour b, o, v, w ; boucles trois fois plus hautes que le corps, t et d
  deux fois, jambages deux fois plus bas. Le tracé exact de chaque lettre est un choix de l'appli, à valider par le
  propriétaire. Un mot s'assemble (`motCursif`) : chaque lettre part de la sortie de la précédente, un rond est
  rejoint en haut à droite, après une sortie haute la liaison part du haut ; les points, barres et accents viennent
  après le mot. Sur la planche (`cursiveSurPlanche`) : les lignes d'écriture, une taille à la mesure de la lettre (le
  corps au plus 40 unités, une lettre à boucle et jambage plus petite), une tolérance de 0,28 × le corps (entre 4,5 et
  9 unités), une encre et un corps pâle plus fins. En cursive, le sens compte (`reussiCursive`, D26) : il se lit aux
  morceaux d'encre posés sur la lettre (`sensParMorceaux` : chaque trait d'encre est aligné sur le modèle, ce qui rend
  à chaque lettre d'un mot écrit d'un trait sa part ; chaque morceau vote pour le sens où il s'aligne le mieux, selon
  ce qu'il couvre : une lettre faite en trois morceaux dans le bon sens est dans le bon sens) ; le sens de rotation
  d'un rond ou d'une boucle (o, a, d, e, l…) se lit sur sa part de l'encre (`rondsAEnvers`, les morceaux repassés
  comme la tige du d mis de côté) : un o qui part bien à 2 heures mais tourne vers la droite est refusé. Ces contrôles
  ne tournent que quand tous les traits sont faits (avant, le sens approché par les bouts de l'encre). L'ordre suit
  Éduscol : les points, barres et accents se font après le mot entier (`ordreCursiveFaux` : l'un d'eux commencé avant
  qu'une lettre du mot ne soit commencée ne passe pas) ; l'ordre des lettres est libre, et une lettre reprise après
  coup passe. Limite connue : le deuxième arc du x est rangé avec les traits faits après le mot, et un mot avec un x
  se lie mal ; aucun niveau ni aucun mot ne l'utilise.
- **La planche de tracé** (`src/screens/planche.ts`) : le corps du caractère en pâle, les traits à faire en petits
  points, celui à faire maintenant plus foncé, avec ses flèches, et un point vert à son début (flèches et point vert
  restent au-dessus de l'encre) ; un trait fait devient ambre (chaque repère contraste à 3:1 au moins avec le corps
  pâle). Une paume ne prend jamais le trait d'un doigt
  quand les deux tailles sont connues ; sans taille, un doigt qui trace sur le modèle garde son trait, et un contact
  resté sur le modèle à moins de 3 unités de là où il s'est posé (une paume qui frémit) ne le cède qu'à un doigt posé
  au point vert. Un trait coupé par le système (`pointercancel`) s'efface.
  « Montrer » : un crayon orange suit les traits qui restent ; sur la page d'essai, la planche ne prend pas l'encre
  pendant ce temps ; dans les activités, l'enfant peut tracer en même temps (« Suis le crayon de Mona ») (avec
  « Réduire les animations », chaque trait apparaît d'un coup). Trois guides : fort (tout cela), léger (le corps et le
  point vert), aucun (rien, et les traits faits ne se peignent pas). En écriture libre (un nombre écrit sans modèle),
  la planche garde l'encre sans la noter ; sans modèle pour départager, seule la taille du contact écarte une paume.
- **L'essai du tracé**, page cachée pour l'adulte (https://musshadow.github.io/archipel/v2/#essai-trace, comme la
  vitrine) : six lettres (L, E, A, M, O, S), quatre chiffres (1, 2, 5, 8) et six lettres cursives (e, l, t, a, n, f),
  trois tolérances (7, 9 ou 11 unités ; 9 par défaut ; pour une cursive, sa propre tolérance dans le même rapport), et le résultat de chaque essai (trait par trait : couvert, fait ou pourquoi pas, sens ; encre sur le
  modèle ; durée ; ordre des traits ; et pourquoi un caractère aux traits tous faits n'est pas réussi). Sous chaque
  caractère, ▭✓ et ▯✓ disent s'il a été réussi en paysage et en portrait. Un essai va du premier trait à « Effacer »,
  « Suivant », un autre caractère, une autre tolérance ou la réussite. Les essais restent dans la page : rien n'est
  enregistré ni envoyé, et la page prévient avant de les perdre (lien de retour, retour arrière). « Copier les tracés » donne leur texte (points et
  temps, taille du contact, traits effacés ou annulés, orientation, tolérance, réglages de la correction, taille de
  l'écran ; l'essai en cours aussi, sans le fermer), à coller dans la conversation, pour régler les tolérances des
  activités sur de vrais tracés d'enfant.
- Tests : `tests/cursive.test.ts` (les 26 minuscules, familles, hauteurs, attaques et sorties, mots liés, pose sur la
  planche, sens et ordre), `tests/traces.test.ts` (modèles, correction : encre dense, bord du corps pâle, touchers, points du tréma,
  hachures, caractères voisins, gribouillis, sens, prénom en capitales, reconnaissance d'un chiffre),
  `tests/planche.test.ts` (un seul doigt suivi, taille du contact, trait coupé, capture perdue, crayon, paume avant,
  après ou qui frémit, démonstration interrompue, page d'essai) ; parcours `tests/e2e/essai_trace.py` (doigt simulé, paume posée avant ou pendant le trait, paysage et
  portrait, texte copié, axe-core).

### Lot 1, 2e partie : J'écris avec Mona et les chiffres de Basile

Les tolérances du tracé sont celles de la 1re partie, réglées sur des tracés simulés [hypothèse] : elles seront revues
sur les tracés de l'essai (page `#essai-trace`).

- **J'écris avec Mona** (`src/activities/ecrire.ts`, île des Mots, emplacement D : un tableau noir d'école, une
  capitale et des boucles attachées à la craie ; publiée le 22 décembre au matin sur l'île de l'Atelier avec Kiki, puis
  déplacée le jour même : chaque activité vit sur l'île de sa matière, D36, `tests/iles.test.ts`). Six niveaux : 1, les capitales en traits droits (I L T E F H) ; 2, les
  obliques (V A N M W Z K X Y) ; 3, les rondes (O C D P B R S G Q J U) ; 4, son prénom en capitales ; 5, la cursive,
  famille de la boucle (e l i u t b f) ; 6, les ronds et les ponts (o a c d g q, n m p v), puis des mots courts (vingt
  mots faits de ces lettres : lune, moto, vélo, maman, école… ; aucun qui monte et descend à la fois, sa lettre serait
  trop petite pour le doigt). Les lettres nouvelles d'un niveau ont le guide fort et le crayon de Mona au début ; les
  anciennes reviennent en révision, avec le guide léger. Dès le niveau 2, « une lettre, trois écritures » : une
  capitale, et trois minuscules en script (Andika) pour retrouver la même ; aux niveaux 5 et 6, la capitale et la
  minuscule, et trois lettres attachées. Les lettres ne sont jamais nommées par la voix. Cinq compétences :
  ECRIT.CAPITALES, ECRIT.CORRESPONDANCE, ECRIT.PRENOM, ECRIT.CURSIVE, ECRIT.MOT.
- **Le prénom** (niveau 4) : il s'affiche en haut, en capitales, une case par lettre (accents et trait d'union
  compris) ; la case à tracer brille, la planche montre sa lettre (guide léger), puis la suivante. Il n'est jamais dit
  (« Écris ton prénom en capitales, lettre après lettre. »), ni gardé dans l'identité de l'exercice (« prenom » et le
  jour : il revient une fois par jour), ni dans la gommette (une étiquette dessinée). Un prénom dont une lettre n'a pas
  de modèle (Æ) n'a pas d'exercice du prénom.
- **Les chiffres de Basile** (`src/activities/chiffres.ts`, île des Nombres, emplacement D : l'ardoise de trottoir de
  Basile, « 1 2 3 » et trois pommes à la craie ; l'enseigne « 1 2 3 » de l'étal s'y est installée). Six
  niveaux : 1 à 3, tracer les chiffres de 1 à 3, puis jusqu'à 6, puis jusqu'à 9 (« Trace le chiffre trois avec ton
  doigt. »), et relier un chiffre à une quantité (le chiffre de Basile sur son ardoise, trois paniers de fruits du
  marché ; un mauvais panier : « trop de », « pas assez ») ; 4, compter les fruits d'une corbeille, écrire leur nombre
  sans modèle, puis toucher la coche ; 5, le zéro, une fois sur deux (le tracer, le panier vide, « Basile a vendu
  toutes ses pommes. Combien en reste-t-il ? ») ; 6, de 10 à 20 : un sac de dix et des fruits, et les deux chiffres
  côte à côte sur une planche plus large (`nombreATracer`). Trois compétences : NUM.CHIFFRE.TRACER,
  NUM.CHIFFRE.QUANTITE, NUM.CHIFFRE.ECRIRE.
- **Le tracé dans une activité** (`src/activities/trace_commun.ts`) : Plume dit la consigne pendant que le crayon de
  l'hôte trace le caractère ; l'enfant peut tracer en même temps. Capitales et chiffres : un trait fait à l'envers
  passe, l'hôte remontre où il commence, sans erreur (D26) ; quand c'est le dernier (ou le seul : O, C, 8…), la
  réussite attend la fin de la démonstration. Cursive : une lettre faite à l'envers (« En lettres attachées, on part du
  point vert… »), un rond qui tourne dans l'autre sens alors que l'enfant est bien parti du point vert (« Ton rond
  tourne dans l'autre sens… »), ou un point, une barre ou un accent fait avant la fin du mot, est un essai ; la planche
  s'efface et le crayon remontre. Un trait loin du modèle s'efface sans compter ; au troisième de suite, c'est un essai et le crayon
  remontre. Tous les traits faits, mais un gribouillis (« Essaie de suivre les petits points… », ou « …le modèle… »
  quand il n'y a pas de petits points), un débord (« Ton trait va un peu trop loin… ») ou de l'encre à côté : un essai.
  Cinq secondes sans rien après un trait fait : « Continue, il manque encore un trait » (une fois). Les aides de
  Plume : le point vert grossit (en 300 ms, sans clignoter, et le reste), puis le crayon trace le trait suivant (le
  guide devient fort), puis tout le caractère, puis « Suis le crayon de Mona avec ton doigt ». La tolérance ne
  descend pas sous 30 px à l'écran (`TOL_MIN_PX` [hypothèse] : la marge d'un doigt d'enfant) : le f, petit, et un mot
  sur une planche étroite (en portrait) gardent 24 px de couverture, contre 36 à 47 px pour une capitale ; le f reste
  le plus exigeant (en tracés simulés, il réussit 33 fois sur 40 avec un doigt qui dérive beaucoup, contre 40 sur 40
  pour le e) [hypothèse : assez pour un enfant de 5 ans] ; la page d'essai, elle, mesure à la tolérance choisie.
- **Écrire sans modèle** (`verifierChiffre`, `src/traces.ts`) : à la coche, l'appli lit le chiffre en comparant
  l'encre à chaque chiffre et à ses autres écritures (le 1 en simple barre ou avec un socle, le 7 barré, le 4 fermé, le
  9 à tige droite), droites ou penchées d'environ 11°, avec leurs proportions et étirées dans un carré ; un petit trait
  (moins de 6 unités : une tache, un doigt posé par mégarde), ou un trait de moins de 18 unités loin du chiffre, est
  laissé de côté. Le chiffre attendu est juste
  s'il est lu, ou s'il est presque aussi proche que le chiffre lu, sans gribouillis (une encre bien plus longue que le
  chiffre). Un autre chiffre bien lisible : « Compte encore les pommes… » (une erreur) ; une encre illisible : « Je
  n'arrive pas bien à lire ton chiffre… », sans erreur (la lecture n'est pas sûre) ; la deuxième fois, Plume donne
  l'aide qui montre le chiffre en petit, la troisième celle où Basile le trace (l'hôte les compte comme des aides :
  `View.aide`) ; rien d'écrit : la coche demande d'écrire, sans erreur. La gomme efface le dernier trait. Les
  aides : compter avec le doigt, le chiffre montré en petit, puis la planche montre le chiffre et Basile le trace (la
  gomme et la coche s'effacent). Seuils [hypothèse], réglés sur des chiffres simulés (les modèles déformés : penchés,
  étirés, tremblés) : 98 % des chiffres bien faits mais déformés sont lus justes (96 % très déformés), un autre chiffre
  est pris pour le bon 1,3 fois sur 100 (2,3 très déformés ; surtout 5 et 6, 6 et 8, 1 et 7) ; à revoir sur de vrais
  chiffres d'enfant.
- Défis pour la maison, astuces parent, gommettes (une capitale, une lettre attachée, l'étiquette du prénom ; le
  chiffre), et la voix enregistrée de toutes les phrases (`voiceLines` des deux activités).
- Tests : `tests/lot1_activites.test.ts` (niveaux et contenus, relier, zéro, 10 à 20, lecture d'un chiffre écrit,
  prénom jamais dit ni gardé, mots attachés assez grands pour le doigt, lettres jamais nommées, phrases enregistrées
  avec les deux hôtes ; chiffres penchés ou avec une tache ; le tracé dans une activité : envers d'une capitale sans
  erreur, même le dernier trait, envers d'une cursive compté, trois traits loin, tracer pendant la démonstration,
  aides, tolérance minimale en pixels, écriture illisible sans erreur puis aides comptées, gomme) ;
  `tests/cursive.test.ts` (ronds tournés à l'envers, seuls ou dans un mot d'un trait, lettre faite en deux ou trois
  morceaux, doigt qui dérive sans fausse alerte, lettre reprise après coup, ordre des points, barres et accents) ; parcours `tests/e2e/ecrire.py` (les deux activités au doigt depuis leurs lieux :
  capitales, envers, cursive, mot, prénom, chiffres, relier, écrire sans modèle et ses aides, 10 à 20, zéro,
  portrait, axe-core, « Réduire les animations »).

### Lot 2 : les sons de Mona, et « Premiers pas »

- **Le son des lettres, en vraie voix** (D23, `voix/sons/`) : 27 enregistrements découpés dans le corpus SIWIS (la voix
  d'une comédienne, licence CC BY 4.0), tenus ou coupés court, validés à l'écoute. Dans un texte, un son s'écrit
  « ⟨m⟩ » (`son("m")`, `src/voix.ts`) : un mot à part, que la lecture recolle aux phrases ; l'écran, VoiceOver et la
  voix de l'appareil ne le montrent ni ne le lisent jamais (la voix de l'appareil dit « me »). `clips.ts` coupe les
  phrases autour des sons et du mot cité : dans une phrase entière, la voix faisait la liaison (« comme dans z-île »).
  `generer.py` encode les enregistrements tels quels, au volume de la voix (`gain_db` dans `voix/sons/SOURCES.json`).
- **Les sons de Mona** (`src/activities/sons.ts`, `src/sons.ts`, île des Mots, emplacement F : trois tablettes, S, O, N,
  en lettres de sable ; l'île a ses six lieux). La leçon en trois temps : « C'est… », une scène au début de la partie,
  jamais notée (le son deux fois, la lettre suivie du doigt, puis l'image repère : moto, étoile…), seulement pour les
  sons jamais présentés, trois au plus ; « Montre-moi… » ; « Qu'est-ce que c'est ? » : l'enfant dit le son tout haut, un
  silence de 2,6 s, puis des coquillages le disent et il touche le bon. Chaque coquillage a son haut-parleur (78 px au
  moins), et ils parlent encore après une erreur ou une aide. L'appli n'écoute pas l'enfant ; en mode accompagné, un
  appui long de l'adulte (1,2 s) sur « Dit tout seul » compte une réussite sans aide. Six niveaux : 1, montrer
  parmi deux, retrouver, tracer ; 2, montrer parmi trois, la chasse (trois fois la même lettre parmi six cartes) ; 3, le
  premier son d'un mot, et la minuscule à côté de la capitale ; 4, composer un mot de deux ou trois sons avec des
  lettres mobiles (après une erreur, les bonnes lettres restent) ; 5, les sons à deux lettres (ou, ch, on, an, in, oi) ;
  6, des mots de quatre ou cinq sons, puis les lire. L'enfant ne voit jamais une lettre qu'il n'a pas rencontrée ; un
  niveau qui demande plus de sons propose des exercices plus simples. Jamais ensemble, parce qu'une « mauvaise » réponse
  serait défendable : j et g (girafe), s et c (citron), é et e, et, dans la chasse en minuscules, I et l (la même barre à
  l'écran). Cinq compétences nouvelles : LECT.SON.MONTRER, LECT.SON.DIRE, LECT.SON.TRACER, LECT.MOT.COMPOSER,
  LECT.DIGRAMME.
- **Les sons suivis** (D24) : trois sons à apprendre à la fois, dans l'ordre de l'appli. Un son semble acquis après deux
  jours réussis (montré, puis retrouvé, sans aide et sans se tromper) ; une erreur efface le dernier jour réussi, une
  aide sans erreur ne compte ni pour ni contre. Il laisse alors la place au suivant, qui attend sa leçon au début de la
  partie d'après, et l'espace parent propose « Le son « m » semble acquis. L'ajouter aux sons connus ? » (Ajouter, ou Pas
  encore : la question revient après un nouveau jour réussi). Un seul son à la fois, et seulement si le parent confirme :
  les sons connus décident des mots de « Lis et trouve » et des histoires. Si le parent retire des sons connus, ils
  redeviennent « à retravailler ». Tant qu'il en reste à faire dans la journée, plus d'un exercice sur deux porte sur les
  sons nouveaux, à tous les niveaux. En jeu simulé (six exercices par jour, un mois, en partant de zéro), un enfant qui
  réussit tout avance de 25 sons, un enfant qui réussit huit fois sur dix de 12, un enfant qui touche au hasard d'un
  environ [hypothèse : à comparer à un vrai enfant].
- **Premiers pas** (D32, `src/parcours.ts`), pour un enfant plus jeune (3-4 ans) : le parcours est proposé à la création
  avant 4 ans, le parent décide et peut changer (Profils › Modifier), rien ne s'efface. Sept lieux de jeu : les sons
  (niveaux 1 à 3), les chants (1 et 2), les chiffres (1 et 2), le marché (voir de 1 à 4), les formes plates, les
  émotions, le dessin (premier niveau), avec le miroir et le coin calme ; le Port et les Découvertes dorment, et les
  autres lieux restent des décors sans étiquette. Deux réponses au début, trois au plus après six réponses ; rien à
  lire ; « Répondre après la question » activé (les coquillages ne s'éveillent qu'une fois écoutés) ; des séances de
  8 minutes (chaque enfant peut avoir sa durée) ; un petit départ sans drapeaux (le marché, les chants, les formes) ;
  quatre exercices par partie au marché, aux formes et au théâtre, dont le premier niveau a peu de questions ; ses
  défis « hors de l'écran » ; des missions tirées des seules compétences du parcours, pour qu'elles varient.
- **Le studio voix, par enfant** : en plus des enregistrements communs, chaque enfant peut avoir les siens (clé
  `archipel2.voix.<enfant>`), qui passent avant pour lui ; ils s'effacent avec son profil.
- **Espace parent** : la proposition en haut du Suivi et dans Réglages › Lecture ; une carte « Les sons des lettres » (où
  en est chacun ; un son touché s'entend) ; avec « Premiers pas », le Suivi ne montre que les compétences de ce parcours.
- Images : trois coquillages (`jeux_mots.py`), le lieu de l'île (`ile_mots.py`), sept images de l'imagier (usine, os,
  fil, bol, arc, tour, jambe). « jambe » est le mot repère du J : la voix dit « jeu » pour « jus ».
- Tests : `tests/sons_voix.test.ts` (l'écriture des sons, la lecture recollée, les 27 enregistrements et leur source),
  `tests/sons_mona.test.ts` (contenus, suivi, six niveaux, réponses défendables, leçon, scènes, aides, silence, phrases
  enregistrées, un mois de jeu simulé), `tests/premiers_pas.test.ts` (activités, missions, niveaux, choix, durée,
  sauvegarde, studio par enfant) ; parcours `tests/e2e/sons.py` (la leçon au doigt, chaque exercice et ses quatre aides
  sur iPad Pro 11 et iPad mini, dans les deux sens, deux jours de suite et la réponse du parent, la création d'un profil,
  le petit départ, la carte, le studio, axe-core).

### Lot 3, 1re partie : Mon corps

- **Mon corps** (`src/corps.ts`, `src/activities/corps.ts`, `src/activities/corps_scene.ts` ; île du Cœur, emplacement
  C : une grande feuille où un enfant est dessiné, une toise jaune et un pantin de bois ; le banc a laissé la place).
  L'enfant nomme son corps avec Pico, dehors, puis dedans. Six niveaux : 1, les grandes parties, sur un enfant debout,
  de face ou de dos ; 2, le visage, puis la bouche et l'œil vus de près ; 3, la main (la paume, puis le dos de la main)
  et le pied ; 4, là où ça plie, sur un pantin de bois qui bouge ; 5, les cinq sens ; 6, dedans (D30) : neuf organes,
  trois morceaux du squelette, et le voyage d'une pomme, de la bouche aux toilettes. Une question sur six vient d'un
  niveau d'avant.
- **Six sortes d'exercices.** « Touche le ventre. » ; une devinette (« Je suis le plus long des doigts. Qui suis-je ? »),
  pour les doigts et l'intérieur du corps ; « Comment ça s'appelle, ici ? » : une partie est entourée, l'enfant dit son
  nom tout haut, un silence de 2,6 s, puis des bulles parlent et il touche celle qui dit pareil (comme les coquillages de
  Mona : le code est commun, `src/activities/voix_haute.ts`, avec l'appui long « Dit tout seul » de l'adulte) ; « Avec
  quoi sens-tu l'odeur de la rose ? », sur le visage et la main ; la question à l'envers (« Qu'est-ce qu'on peut
  entendre ? », trois images, des leurres faux sans discussion) ; le chemin de la pomme, organe par organe, où le foie,
  le cœur et les poumons sont des pièges : l'enfant touche l'organe, ou y fait glisser la pomme. Elle attend ensuite au
  milieu de l'organe : la toucher redit la question, sans donner la réponse.
- **La partie que l'enfant touche est nommée**, juste ou pas : « Ça, c'est le cou. Cherche le ventre. », même quand
  l'aide de l'hôte suit. Ce qu'on ne demande pas (le bassin, les os des membres, le bois du pantin…) est nommé aussi, et ne
  compte jamais pour la partie d'à côté ; un doigt posé loin de tout ne compte pas. Chaque partie a son nom, un fait court
  et un endroit où la chercher ; quand on ne dit pas son nom, l'aide a son sujet à elle (« La partie que tu cherches est au
  milieu des doigts. ») : avec « il », on croirait qu'elle parle de ce que l'enfant vient de toucher.
- **Une question en plusieurs étapes** (`View.etape`, `src/host.ts`) : à chaque organe trouvé, l'oreille redit la question
  de cette étape (« La pomme est dans l'estomac. Où va-t-elle après ? »), et les aides et les erreurs repartent de zéro.
  L'exercice entier ne compte qu'une fois.
- **Le doigt.** Le contour de chaque partie est relevé sur le dessin au moment où l'atelier le peint, et les parties ne
  se recouvrent pas. Un doigt posé sur la partie demandée, ou à moins de 24 points de son bord, compte pour elle ; en
  plein milieu d'une autre partie, non (`zoneTouchee`, `src/zones.ts`). Chaque morceau est aussi un bouton d'au moins
  80 points, pour le clavier ; son centre tombe sur la partie, là où appuie un lecteur d'écran (VoiceOver : jamais essayé
  sur un iPad).
- **La gym du pantin**, à la fin d'une partie : trois mouvements que le pantin montre et que l'enfant fait pour de vrai
  (lever les bras, plier les genoux, faire l'oiseau, tenir sur une jambe…). Rien n'est noté ; le gros bouton, ou onze
  secondes, passe au suivant.
- « Premiers pas » : les niveaux 1 à 3, sans les mots les plus rares (les doigts, sauf le pouce ; paume, poignet, sourcil…).
  Au troisième, il ne reste que quatre mots : une question sur deux vient alors des niveaux d'avant.
- Compétences (domaine « Cœur », qui s'appelle maintenant « Cœur et corps » dans l'espace parent) : CORPS.PARTIES,
  CORPS.VISAGE, CORPS.MAIN, CORPS.ARTICULATIONS, CORPS.SENS, CORPS.DEDANS, CORPS.DIGESTION.
- **Ce que l'appli apprend du corps**, vérifié en décembre 2026. Rien sur les maladies, aucun organe intime, aucun
  nombre d'os (D30). Le programme de maternelle demande les parties du corps, les cinq sens et leurs organes, et les
  articulations ; l'intérieur du corps le dépasse ([programme
  consolidé](https://eduscol.education.gouv.fr/sites/default/files/document/programme-cycle-1-consolide-127565.pdf)).

  | Ce que dit Pico | Source |
  | --- | --- |
  | Le nom des cinq doigts | [Larousse](https://www.larousse.fr/encyclopedie/divers/doigt/44297) |
  | Les cils protègent l'œil, comme une petite barrière | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/troubles-oculaires/biologie-de-l-%C5%93il/structures-de-protection) |
  | Le coude, le genou plient ; l'épaule et la hanche bougent dans tous les sens ; la cheville relie la jambe et le pied | Vikidia : [articulation](https://fr.vikidia.org/wiki/Articulation), [cheville](https://fr.vikidia.org/wiki/Cheville) |
  | Le cerveau pense et se souvient | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/troubles-du-cerveau-de-la-moelle-%C3%A9pini%C3%A8re-et-des-nerfs/biologie-du-syst%C3%A8me-nerveux/cerveau) |
  | Le cœur envoie le sang partout, plus vite quand on court | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/troubles-cardiaques-et-vasculaires/biologie-du-c%C5%93ur-et-des-vaisseaux-sanguins/biologie-du-c%C5%93ur) |
  | Le crâne protège le cerveau ; les côtes, le cœur et les poumons | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/les-faits-en-bref-troubles-osseux-articulaires-et-musculaires/biologie-des-muscles-et-des-os/os) |
  | L'œsophage pousse ce qu'on mange jusqu'à l'estomac | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/les-faits-en-bref-troubles-digestifs/biologie-de-l-appareil-digestif/%C5%93sophage) |
  | L'estomac, une poche, transforme ce qu'on mange en bouillie | [Vidal](https://www.vidal.fr/sante/nutrition/corps-aliments/digestion-aliments/estomac.html), [Manuel MSD](https://www.msdmanuals.com/fr/accueil/troubles-digestifs/biologie-de-l-appareil-digestif/estomac) |
  | Le foie fabrique la bile, qui aide à digérer | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/troubles-du-foie-et-de-la-v%C3%A9sicule-biliaire/biologie-du-foie-et-de-la-v%C3%A9sicule-biliaire/foie) |
  | Dans l'intestin grêle, ce qui nourrit passe dans le sang | [Inserm, sur sante.fr](https://www.sante.fr/node/1108672) |
  | Le gros intestin reprend l'eau de ce qui reste | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/les-faits-en-bref-troubles-digestifs/biologie-de-l-appareil-digestif/gros-intestin) |
  | Quand le rectum se remplit, on a envie d'aller aux toilettes | [Manuel MSD](https://www.msdmanuals.com/fr/accueil/les-faits-en-bref-troubles-digestifs/biologie-de-l-appareil-digestif/rectum-et-anus) |

- Images : l'enfant de face et de dos, le visage, la bouche, l'œil, la main, le pied, le pantin en quatorze pièces,
  l'intérieur du corps et ses neuf organes, le squelette, trois bulles (`scripts/illustration/corps.py`) ; le lieu de l'île
  (`ile_coeur.py`).
- Voix : 674 clips nouveaux, contrôlés par la reconnaissance vocale et les consonnes finales. « les cils » finissait par un
  souffle : il s'écrit « cil » pour la voix. « un œil », dit seul, était mal prononcé : Pico demande « les yeux ».
- Tests : `tests/corps.test.ts` (les contenus, les zones relevées sur les dessins, les six niveaux, les aides, la voix) ;
  parcours `tests/e2e/corps.py` (chaque partie de chaque dessin au doigt dans les deux sens, chaque exercice et ses quatre
  aides, la pomme, la gym, « Premiers pas », animations réduites, axe-core).

### Lot 3, 2e partie : L'île du Ciel

- **Une huitième île**, l'île du Ciel, chez Nova la chouette (plumage bleu nuit semé d'étoiles, lunettes d'aviateur sur
  le front). La nuit y tombe : un ciel étoilé, un croissant de lune, des lampions, des lucioles à la place des
  papillons, et parfois une étoile filante. Le lieu ouvert est la fusée sur son pas de tir ; l'observatoire et la
  lunette attendent les lots suivants. Domaine « Ciel et temps » dans l'espace parent.
- **La carte à huit îles** (`src/carte.ts`, qui porte maintenant les positions en paysage et en portrait) : les îles sont
  redistribuées. En portrait, elles se suivent de plus près ; Plume se pose donc entre les deux colonnes, tournée vers
  l'île, et tous les noms se lisent.
- **Le voyage dans l'espace** (`src/espace.ts`, `src/activities/espace.ts`, `src/activities/espace_scene.ts`). Six niveaux :
  1, le ciel du jour et le ciel de la nuit ; 2, la Terre qui tourne et la Lune ; 3, le nom des huit planètes ; 4, leur
  ordre, en partant du Soleil ; 5, les indices, avec Pluton, planète naine (D29) ; 6, la fusée, l'astronaute et le voyage
  vers la Lune. Une question sur six vient d'un niveau d'avant.
- **Treize sortes d'exercices.** Trois se font en bougeant le ciel : l'enfant fait descendre le Soleil avec son doigt,
  et la nuit tombe ; il fait tourner la Terre jusqu'à ce qu'il fasse nuit sur la maison ; il fait faire à la Lune le
  tour de la Terre. Chacune se fait aussi avec de grosses flèches. Un doigt levé en route, ou un simple appui, n'est
  jamais une erreur : Nova montre le geste ; une fois réussi, plus rien ne bouge. Les autres : toucher ce qu'on demande
  dans le ciel, dire si c'est le jour ou la nuit, nommer une planète tout haut puis reconnaître la bulle qui dit pareil
  (comme chez Mona et Pico), ranger les planètes, trouver celle qui manque, deviner (« Je tourne couchée, comme une
  balle qui roule. Qui suis-je ? »), comparer les tailles, choisir une image, remettre le voyage dans l'ordre. L'astre
  que l'enfant touche est toujours nommé ; dans les scènes des planètes, le nom de chacune s'écrit aussi sous elle.
- **Une réponse qui se défend n'est jamais comptée fausse.** « Touche une étoile. » : les petits points du ciel en sont ; un
  doigt posé sur le ciel étoilé en allume une. L'étoile filante, touchée pour une étoile, et Saturne, la plus large du
  dessin avec ses anneaux, touchée pour la plus grosse, sont expliquées sans compter d'erreur.
- **La visite des planètes** passe juste avant la première question sur elles, même en pleine partie (c'est souvent là
  que l'escalier y arrive) : l'enfant les touche dans l'ordre qu'il veut ; chacune dit son nom et un fait. Elle revient
  à la partie d'après, tant qu'il a répondu à moins de quatre questions sur elles. **À la fin, le compte à rebours** :
  cinq, quatre, trois, deux, un, et la fusée de Nova décolle dans le soir. Rien n'y est noté.
- **La phrase pour retenir l'ordre**, dite par Nova quand l'enfant demande de l'aide : « Me voici tout mouillé, j'ai
  suivi un nuage. » (Mercure, Vénus, Terre, Mars, Jupiter, Saturne, Uranus, Neptune.)
- **Ce qui est vrai dans les images, et ce qui ne l'est pas.** Sont vrais : l'ordre des planètes, les continents de la
  Terre, le côté éclairé de la Terre et de la Lune, le sens de leurs tours, et les tailles quand Nova demande la plus
  grosse ou la plus petite. Les couleurs sont proches des photos : Uranus est d'un bleu-vert pâle, et Neptune un peu
  plus bleue, comme sur les images corrigées en 2024 ; l'écart est un peu grossi, pour qu'on les distingue. Ne sont pas
  à l'échelle, parce que l'écran est trop petit : les distances ; les tailles dans la scène où l'on touche les planètes
  (leur classement reste juste) ; et les images à ranger, toutes de la même taille, où Mercure est aussi grande que
  Jupiter. Les records (« la plus chaude ») sont ceux « des huit planètes » : d'autres étoiles ont les leurs.
- « Premiers pas » : le niveau 1 seulement (le ciel, le Soleil qui descend, le jour ou la nuit), et un compte à rebours
  de trois.
- Compétences : CIEL.JOUR, CIEL.LUNE, CIEL.PLANETES, CIEL.ORDRE, CIEL.INDICES, CIEL.FUSEE.
- **Ce que l'appli apprend du ciel**, vérifié en décembre 2026. Les planètes dépassent le programme de maternelle : une
  phrase simple chacune, aucun nombre (ni distance, ni compte des lunes des autres planètes, qui change souvent). Nova
  ne dit jamais que Pluton est la plus lointaine : elle passe parfois plus près du Soleil que Neptune. L'appli rappelle
  de ne jamais regarder le Soleil en face, et l'astuce parent aussi.

  | Ce que dit Nova | Source |
  | --- | --- |
  | L'ordre des planètes ; Mercure, la plus petite ; Jupiter, la plus grosse ; Neptune, la plus lointaine ; Pluton, planète naine | [NASA, les planètes](https://science.nasa.gov/solar-system/planets/) |
  | Les tailles côte à côte | [NASA, tailles et distances](https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/) |
  | Vénus, la plus chaude : son air très épais garde la chaleur | [NASA, Vénus](https://science.nasa.gov/venus/facts) |
  | La Terre : des êtres vivants, un jour et une nuit parce qu'elle tourne, un an pour faire le tour du Soleil | [NASA, la Terre](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-earth-grades-k-4) |
  | Mars, couverte de poussière rouillée ; seuls des robots y ont roulé | [NASA, Mars](https://science.nasa.gov/mars/facts/) |
  | La grande tache rouge de Jupiter est une tempête géante | [NASA, Jupiter](https://science.nasa.gov/jupiter/jupiter-facts/) |
  | Les anneaux de Saturne : des morceaux de glace et de roche | [NASA, Saturne](https://science.nasa.gov/saturn/facts/) |
  | Uranus tourne couchée, comme une balle qui roule | [NASA, Uranus](https://science.nasa.gov/uranus/facts/) |
  | Neptune, là où le vent souffle le plus fort | [NASA, Neptune](https://science.nasa.gov/neptune/facts/) |
  | Les vraies couleurs de Neptune et d'Uranus | [université d'Oxford](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0) |
  | Le Soleil éclaire la Lune ; elle fait le tour de la Terre en un mois à peu près ; des astronautes y ont marché | [NASA, la Lune](https://spaceplace.nasa.gov/all-about-the-moon/) |
  | On voit parfois la Lune le jour ; le ciel est alors trop clair pour voir les étoiles | [NASA](https://www.nasa.gov/solar-system/why-can-you-see-the-moon-during-the-day-we-asked-a-nasa-scientist-episode-19/) |
  | Une étoile filante est un petit caillou qui brûle en traversant l'air | [NASA, les étoiles filantes](https://spaceplace.nasa.gov/meteor-shower/en/) |
  | Dans l'espace, la combinaison donne de l'air à l'astronaute | [NASA, la combinaison](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-a-spacesuit-grades-k-4/) |
  | La phrase « Me voici tout mouillé, j'ai suivi un nuage » | [Cité de l'espace, fiche de maternelle](https://www.cite-espace.com/assets/uploads/fiche-de-visite-enseignant-mater-planetes-1.pdf) |

- Images : l'île (`ile_ciel.py`), Nova et ses sept dessins (`hotes.py`), l'île sur la carte (`carte.py`), et trente-cinq
  dessins de l'espace (`scripts/illustration/espace.py`) : les planètes sont enroulées sur une boule à partir d'une
  carte à plat (les continents de la Terre viennent du planisphère du jeu des drapeaux), puis éclairées.
- Voix : 355 clips nouveaux pour l'espace, et une trentaine pour l'île, la carte et les défis, dans un
  dixième fichier (« ciel »), contrôlés comme les autres. « Ça, c'est Vénus. » perdait son dernier son : elle s'écrit
  « Vénusse » pour la voix. Couverture de la voix, tout compris : 100 %.
- **Pour toutes les activités** (`src/host.ts`) : tant que « Revenir à la carte ? » ou « Une petite pause ? » est à l'écran,
  la partie attend ; ce qui finit derrière (la fête, un astre qui glisse, une scène) ne parle pas par-dessus et ne pose pas
  la question suivante. Une réponse écartée par une aide n'est plus lue.
- Tests : `tests/espace.test.ts` (les contenus, la place et la taille des astres, le jour et la nuit, les gestes au
  doigt, les six niveaux, les aides, la voix, la carte à huit îles) ; `tests/hote.test.ts` (l'écran d'exercice, avec une
  activité d'essai : les étapes, la question que redit l'oreille, les fenêtres, une scène en pleine partie) ; parcours
  `tests/e2e/espace.py` (chaque exercice au doigt dans les deux sens, chaque astre touché en son milieu, l'iPad qu'on
  tourne en plein exercice, les quatre aides sur l'iPad mini, la visite, le compte à rebours, « Répondre après la
  question », « Premiers pas », animations réduites, axe-core).

### Lot 4 : L'horloge et le calendrier de Nova

- **Deux nouveaux lieux sur l'île du Ciel** : la tour de l'horloge, contre l'observatoire, et le grand arbre aux quatre
  saisons, avec sa page de calendrier. Le temps est fait de deux activités, chacune avec son escalier : un enfant qui bute sur
  les mois peut quand même avancer sur l'horloge. La grande horloge de la tour montre l'heure qu'il est vraiment.
- **L'horloge de Nova** (`src/temps.ts`, `src/activities/horloge.ts`, `src/activities/horloge_scene.ts`). Six niveaux (D28) :
  1, la petite aiguille toute seule ; 2, les deux aiguilles, l'heure pile ; 3, la même heure en chiffres (08:00), et une
  heure pour chaque moment ; 4, et demie ; 5, et quart, moins le quart ; 6, l'heure comme sur l'iPad (14:35), et les heures
  de l'après-midi (15:00, c'est trois heures). Une question sur six vient d'un niveau d'avant.
- **L'enfant met l'horloge à l'heure avec son doigt.** Il tire une aiguille, touche un numéro, ou se sert des flèches ; rien
  n'est jugé avant qu'il fasse sonner la cloche. Un numéro touché est pour la petite aiguille ; mais là où la grande peut se
  poser (le douze et le six, puis le trois et le neuf), il est pour elle, sauf quand Plume vient de dire où mettre la petite.
  La petite aiguille change l'heure et garde les minutes ; la grande change les minutes et emmène la petite, comme une vraie
  horloge. Dans un ordre ou dans l'autre : la petite sur le quatre, puis la grande sur le neuf, c'est quatre heures moins le
  quart. Une erreur dit l'heure qu'il a mise :
  « Ça, c'est quatre heures. » (Au niveau 6, sur le réveil, elle dit ce qui reste à changer.) Au premier niveau, la petite
  aiguille dit aussi l'heure où elle se pose. Un doigt à côté du cadran ne bouge rien. Un exercice à part montre l'engrenage :
  la grande aiguille fait un tour, un demi-tour, un quart de tour, et la petite avance.
- Les autres exercices : trouver l'horloge qui montre trois heures ; dire l'heure tout haut, puis reconnaître la bulle qui
  dit pareil ; montrer la petite ou la grande aiguille ; passer du réveil aux aiguilles, et des aiguilles au réveil ; régler
  le réveil ; un rendez-vous sur l'archipel (« Basile ouvre son marché à neuf heures. ») ; « Il est midi. C'est l'heure de
  quoi ? ». Les réponses fausses sont celles qu'on confond vraiment : l'heure d'à côté, l'autre quart, la demie de l'heure
  suivante, les deux aiguilles échangées, et cinq heures pour 15:00.
- **Le calendrier de Nova** (`src/calendrier.ts`, `src/activities/calendrier.ts`, `src/activities/calendrier_scene.ts`). Six
  niveaux : 1, les moments de la journée ; 2, la journée dans l'ordre ; 3, les quatre saisons ; 4, les sept jours ; 5, les
  douze mois ; 6, la date. Les saisons passent avant les jours : elles se voient, alors qu'une liste de noms s'apprend.
- **Le grand arbre et la roue de l'année.** L'enfant tourne la roue au doigt, et l'arbre fleurit, verdit, roussit et perd
  ses feuilles en même temps. C'est toujours le même arbre : même tronc, mêmes branches.
- **Le train de la semaine** : une locomotive et sept wagons, lundi en premier, chacun avec l'astre de son nom (lundi la
  Lune, mardi Mars…), le même que dans « Le voyage dans l'espace ». « Aujourd'hui » est toujours le vrai jour, lu sur
  l'horloge de l'iPad quand la question est posée ; « demain » est le wagon juste après.
- **La vraie page du mois** : toucher le quatorze, la case d'aujourd'hui, celle de demain, le premier samedi ; dire quel jour
  tombe le dix-sept.
- **L'image ne donne jamais la réponse** : quand Nova demande le mois de Noël, les pages n'ont pas de dessin ; quand elle
  demande le jour de la planète Mars, les wagons n'ont pas de planète ; quand elle demande ce qu'on met en hiver, on ne voit
  que l'arbre, sans la neige des autres images. Et deux réponses qui iraient toutes les deux ne sont jamais face à face (le
  soir et la nuit pour « On dort », la sieste et l'histoire du soir l'après-midi).
- **Les scènes, où rien n'est noté.** Avant la première question sur l'heure, l'enfant fait parler la petite aiguille ;
  avant la première sur les jours, le train passe et chaque wagon dit son jour ; toutes deux reviennent à la partie suivante
  tant qu'il a répondu à moins de quatre questions. À la fin, l'horloge de la tour sonne, Nova sort à chaque coup, et
  l'enfant compte (une étoile s'allume à chaque coup : on peut compter sans le son) ; ou bien il touche le grand arbre, et
  une année passe. Si personne ne touche l'écran, ces deux scènes continuent, puis finissent toutes seules.
- « Premiers pas » : le calendrier, jusqu'au niveau 3 (le matin, le soir et la nuit ; trois images à ranger ; l'hiver et
  l'été), deux réponses pour commencer. L'horloge attend l'autre parcours.
- Compétences : TEMPS.MOMENTS, TEMPS.JOURNEE, TEMPS.SAISONS, TEMPS.SEMAINE, TEMPS.MOIS, TEMPS.DATE ; TEMPS.HEURE,
  TEMPS.NUMERIQUE, TEMPS.DEMIE, TEMPS.QUARTS, TEMPS.MINUTES.
- **Ce que l'appli apprend du temps**, vérifié en décembre 2026. Les saisons et les fêtes sont celles de la France
  métropolitaine ; l'astuce parent le dit, et propose d'ajouter les dates de la famille. Un mois qui change de saison (mars,
  juin, septembre, décembre) n'est jamais demandé avec elle. En français, samedi vient du mot « sabbat » et dimanche de
  « jour du Seigneur » : pour ces deux jours, Nova dit que c'était, « il y a très longtemps », le jour de Saturne et du Soleil.
  Les rendez-vous qu'on cherche sur un réveil sont tous le matin ou à midi : l'après-midi, il montrerait 14:00.

  | Ce que dit Nova | Source |
  | --- | --- |
  | À partir de 4 ans : les moments de la journée, les sept jours, hier et demain ; à partir de 5 ans : les mois, les saisons, la date | [programme de maternelle, mai 2026](https://www.education.gouv.fr/sites/default/files/document/annexe-programme-d-enseignement-de-l-ecole-maternelle-cycle-1-516107.pdf) |
  | L'heure entière au CP ; la demi-heure, le quart d'heure, les heures après douze et l'affichage « 14 : 15 » au CE1 | [programme de mathématiques, cycle 2](https://www.education.gouv.fr/sites/default/files/ensel135_annexe4.pdf) |
  | « trois heures et demie », « quatre heures moins le quart », « midi et quart » | [Académie française](https://dictionnaire-academie.fr/article/A9H0629) |
  | Lundi, le jour de la Lune ; mardi, de Mars ; mercredi, de Mercure ; jeudi, de Jupiter ; vendredi, de Vénus ; samedi, du sabbat | [Espace des sciences](https://www.espace-sciences.org/archives/le-nom-des-jours-de-la-semaine), [La main à la pâte](https://fondation-lamap.org/sites/default/files/sequence_pdf/qu-est-ce-qu-un-mois-qu-est-ce-qu-une-semaine.pdf) |
  | Les dates où changent les saisons, à un jour près selon l'année | [calculs de l'IMCCE](https://icalendrier.fr/outils/equinoxes-solstices) |
  | En automne, les feuilles deviennent jaunes et orange, puis tombent ; on ramasse des châtaignes | [ONF, les couleurs](https://www.ffrandonnee.fr/s-informer/actualites/les-couleurs-de-l-automne-en-foret), [ONF, la châtaigne](https://www.ffrandonnee.fr/s-informer/actualites/vive-la-chataigne-ce-delicieux-fruit-de-l-automne) |
  | Les cerises, à la fin du printemps et au début de l'été ; les fruits et les légumes de chaque mois | [jours de marché](https://www.jours-de-marche.fr/produits/cerise.html), [calendrier de l'ADEME](https://agirpourlatransition.ademe.fr/acteurs-education/enseigner/calendrier-fruits-legumes-saison) |
  | La rentrée en septembre, aucune école en août | [calendrier scolaire](https://www.service-public.gouv.fr/particuliers/actualites/a15047) |
  | La Chandeleur et ses crêpes, le 2 février | [Institut catholique de Paris](https://www.icp.fr/a-propos-de-licp/actualites/la-chandeleur-origines-traditions-et-crepes) |
  | La fête de la musique, le 21 juin | [ministère de la Culture](https://www.culture.gouv.fr/evenements-nationaux/Fete-de-la-musique) |

- Images : la tour de l'horloge et le grand arbre de l'île (`ile_ciel.py`), et 37 dessins du temps
  (`scripts/illustration/temps.py`) : le cadran, ses deux aiguilles, le réveil-hibou, la cloche, la tour et Nova qui en sort ;
  les cinq moments au-dessus de la même maison ; l'arbre et le sol des quatre saisons ; la locomotive et les wagons ; un brin
  de muguet. Deux images de plus dans l'imagier (la châtaigne, le feu d'artifice).
- Voix : 1 559 clips nouveaux, dans le fichier « ciel », contrôlés comme les autres. Couverture de la voix, tout compris : 100 %.
  La reconnaissance vocale devinait juste des mots pourtant mal dits (« aiguille », « vingt », « goûter », « automne »…) : ils
  sont corrigés, aussi dans les 165 anciens clips où ils se trouvaient (`docs/reprise-voix.md`).
- Tests : `tests/temps.test.ts` (l'heure en mots, les aiguilles, les leurres, les saisons et leurs dates, les mois, la page du
  mois), `tests/horloge.test.ts` et `tests/calendrier.test.ts` (les niveaux, les gestes au doigt, les aides, les scènes, la
  voix, et ce qui se dit de la date pour chaque jour de l'année) ; parcours `tests/e2e/temps.py` (au doigt, en paysage et en
  portrait, sur l'iPad Pro 11 et l'iPad mini).

### Lot 5, 1re partie : le miroir de Kiki

- **Le miroir de Kiki devient une vraie activité** (D37), au même endroit de l'île de l'Atelier. L'appli montre la moitié d'une
  image, l'enfant trouve ou dessine l'autre (`src/miroir.ts`, `src/activities/miroir.ts`, `src/activities/miroir_scene.ts`).
  Six niveaux :

  | Niveau | Ce que fait l'enfant |
  | --- | --- |
  | 1 | trouver la moitié qui manque ; dire quelle image a deux moitiés pareilles |
  | 2 | dessiner l'autre moitié, sur des petits points |
  | 3 | la dessiner avec quelques points verts pour seuls repères, à droite ou à gauche |
  | 4 | la dessiner sans aide |
  | 5 | le miroir couché : le reflet dans l'eau, à trouver, puis à dessiner |
  | 6 | finir une figure sur des points, en comptant (« Que vas-tu trouver ? » Une fusée !) |

- **L'erreur classique a son mot juste.** Beaucoup d'enfants recopient la moitié sans la retourner. L'appli la reconnaît et
  le dit : « Dans un miroir, elle se retourne. » Quand l'enfant choisit cette moitié parmi les cartes, elle se pose à côté de
  l'image, le temps de voir qu'elle ne va pas. Dans l'eau, elle reconnaît aussi un reflet à l'endroit, ou tourné de l'autre
  côté. Si l'erreur revient, l'aide de Plume commence par la nommer.
- **Réussi, la feuille se plie.** L'image se peint sous le trait, puis la moitié dessinée se rabat sur l'autre : l'enfant
  voit son propre trait se poser au bon endroit. Avec « Réduire les animations », les deux états se montrent, sans mouvement.
- **Ce qui ne compte pas comme une erreur** : lever le doigt quand on veut (le bord peut se faire en dix petits traits),
  trembler, repasser sur le trait, faire le tour de l'image entière, la refermer le long du miroir, tourner un peu sur le
  point vert avant de partir. Un trait loin du bord s'efface ; au troisième de suite, c'est un essai.
- **Ce qui ne passe pas** : noircir la moitié au lieu d'en faire le bord ; et, sans les petits points, faire un simple
  demi-rond à la place d'une étoile ou d'une maison.
- **La figure sur des points** se fait au doigt, d'un trait ou de plusieurs, ou en touchant les points l'un après l'autre,
  dans un sens ou dans l'autre. Un trait mal compté reste un instant en gris, puis s'efface ; ce qui est juste reste. L'aide
  de Plume écrit les nombres des deux côtés du trait.
- **Les scènes, où rien n'est noté** : au début, l'enfant plie un papillon avec son doigt ; avant le premier reflet, il
  promène un canard, et son reflet le suit à l'envers ; à la fin, il dessine ce qu'il veut dans un miroir rond, qui répète son
  trait quatre fois.
- **Le miroir libre** d'avant reste, sans modèle ni note : c'est la première carte de « Dessine pas à pas ».
- « Premiers pas » : les deux premiers niveaux, deux moitiés à choisir pour commencer, et des bords simples.
- Compétences : ART.MIROIR.TROUVER, ART.MIROIR.DESSINER, ART.MIROIR.REFLET, ART.MIROIR.POINTS.
- **La bonne moitié est toujours la moitié donnée, retournée** : les images viennent de l'imagier, et leurs bords sont
  calculés depuis les images (`scripts/illustration/miroir_formes.py`) : 30 moitiés à dessiner, 16 autres à trouver, 11
  reflets à dessiner, 9 autres à trouver, 14 figures sur des points. Jamais de lettre ni de chiffre : retourné, un b devient
  un d.
- **Les réglages sont essayés sur des dessins simulés, jamais sur de vrais dessins d'enfant** [hypothèse] : un dessin qui
  tremble (d'environ 5 % de la planche) passe plus de 95 fois sur 100, une copie non retournée ne passe jamais, et elle est
  reconnue plus de 94 fois sur 100. La tolérance reste large : le bord d'une image voisine peut encore passer, et un coin
  de figure arrondi de moins d'un demi-carreau aussi (`tests/miroir.test.ts`).
- D'où vient l'ordre des niveaux, relu en décembre 2026 :

  | Ce que l'activité retient | Source |
  | --- | --- |
  | Compléter une figure symétrique, sur papier quadrillé ou pointé, est attendu à la fin du CE1 : c'est donc le dernier niveau | [Éduscol, attendus de fin d'année de CE1](https://eduscol.education.fr/document/13948/download) |
  | Recopier la figure sans la retourner est une erreur relevée du CE2 à la 6e | [IREM de Grenoble](https://irem.univ-grenoble-alpes.fr/medias/fichier/79n4_1554797279085-pdf) |
  | On perçoit mieux la symétrie gauche-droite que haut-bas : le reflet dans l'eau vient après | [étude](https://escholarship.org/content/qt4bb316x7/qt4bb316x7.pdf) |

- Images : le lac et le cadre du miroir rond (`scripts/illustration/miroir.py`) ; tout le reste vient de l'imagier.
- Voix : 397 clips nouveaux, dans le fichier « atelier », contrôlés comme les autres. Couverture de la voix, tout compris : 100 %.
  Quatre mots mal dits sont corrigés, aussi dans les anciens clips (« tee-shirt », « le hibou », « manchot », « cygne »).
- Tests : `tests/miroir.test.ts` (les bords, les dessins simulés, l'erreur classique, les gestes au doigt, les aides, les
  scènes, la voix) ; parcours `tests/e2e/miroir.py` (au doigt, en paysage et en portrait ; il compare aussi, pixel par pixel,
  les deux moitiés de l'image finie, et le bord à suivre avec celui de l'image peinte).

### Lot 5, 2e partie : l'orchestre de Kiki

- **Un kiosque à musique sur l'île de l'Atelier** (D33) : quarante-cinq instruments, avec de vrais enregistrements, « des plus
  connus aux plus difficiles à reconnaître » (`src/orchestre.ts`, `src/activities/orchestre.ts`,
  `src/activities/orchestre_scene.ts`). Les dix premiers, presque tous les enfants les connaissent déjà : ils se voient et
  s'écoutent dès le début. Les autres se voient d'abord, et se reconnaissent les yeux fermés au niveau suivant. Six niveaux :

  | Niveau | Ce que fait l'enfant |
  | --- | --- |
  | 1 | trouver les plus connus (le piano, le violon, le tambour…), et les reconnaître à leur son, parmi des sons très différents |
  | 2 | d'autres noms (la harpe, le saxophone, le gong…) ; comment on en joue : on souffle, on tape, on frotte, on pince |
  | 3 | le son de ceux-là ; les noms de ceux qu'on connaît moins (le trombone, le banjo, la cornemuse…) ; dire le nom tout haut |
  | 4 | leur son ; un son grave ou aigu, fort ou doux, long ou court |
  | 5 | les plus rares (le basson, le sitar, l'ocarina…), et des sons qui se ressemblent (le violon ou le violoncelle ?) |
  | 6 | le son des plus rares ; ranger les instruments : cordes, vents, percussions |

- **Un instrument nouveau se présente avant qu'on en parle** : trois à la fois au début d'une partie, sur la scène du kiosque, que
  l'enfant touche pour les écouter (son nom, son son tout de suite, puis comment on en joue) ; ou un seul, juste avant sa
  première question. L'appli se souvient de ceux qu'il a vraiment entendus. Les dix plus connus sont présentés aussi, mais
  peuvent être demandés tout de suite.
- **Le rideau cache l'instrument qui joue** : l'oreille travaille seule. Reconnu, il apparaît et rejoue. Toucher le kiosque le
  fait réentendre, et ce que Plume n'avait pas fini de dire est dit après. Une réponse fausse se fait entendre à son tour, puis
  le son qu'on cherche : l'enfant compare. Des notes montent au-dessus de l'instrument qui joue, jamais d'un autre.
- **À la fin, son orchestre.** Six instruments jouent « Frère Jacques », et l'enfant les fait entrer et sortir du doigt. Ils
  restent toujours en mesure ; la musique se fait toute petite quand Plume parle, se tait derrière une fenêtre, et s'arrête dès
  qu'il revient à la carte.
- **De vrais sons, gardés hors ligne** (`public/musique/`, 90 fichiers, 2,7 Mo ; la source de chacun dans `SOURCES.json`). Des
  enregistrements d'instruments, libres de droits, assemblés en petites phrases, puis choisis à l'écoute par le propriétaire.
  Deux ne sont pas tout à fait l'instrument dessiné : pour les maracas, un petit shaker ; pour les cloches, des cloches
  d'orchestre en tubes. Quatre sons presque muets sur un petit haut-parleur (la contrebasse, seule et dans le concert, le gong et
  le tambour joués tout doux) ont leurs aigus un peu relevés.
- Un son s'écrit dans la phrase (`src/musique.ts`) : « Écoute. ♪violon♪ Quel instrument joue ? ». La voix dit les mots, l'appli
  joue le son à sa place : l'oreille, la lecture des réponses et « Répondre après la question » marchent comme partout. L'enfant
  ne voit jamais cette écriture.
- **Une seule réponse se défend.** Deux instruments au son presque pareil ne sont face à face qu'aux deux derniers niveaux, et
  seulement des paires qu'une oreille attentive distingue ; deux gestes presque vrais, jamais (pincer et gratter). Pour « Quel
  instrument a des touches ? », rien qui ait des pistons ou des clés. Un son seul n'est dit grave ou aigu que s'il l'est
  nettement : jamais celui du xylophone, dont les notes graves sont déjà hautes. Le piano, l'orgue, le clavecin et l'accordéon ne
  sont pas demandés dans les familles : ils sont à cheval sur deux.
- **Une aide ne souffle pas une réponse fausse.** « Comme un très grand violon » ferait chercher le violon : quand ce qu'on dit d'un
  instrument en nomme un autre parmi les réponses, Plume dit plutôt comment on en joue.
- « Premiers pas » : les deux premiers niveaux, deux réponses pour commencer.
- Compétences : ART.MUSIQUE.NOMMER, ART.MUSIQUE.GESTE, ART.MUSIQUE.ECOUTER, ART.MUSIQUE.SON, ART.MUSIQUE.FAMILLES.
- L'ordre des instruments, du plus connu au plus rare, est une estimation [proposition] : il se règle dans `src/orchestre.ts`
  (`rang`), un nombre par instrument.
- Ce que l'activité retient, relu en décembre 2026 :

  | Ce que l'activité retient | Source |
  | --- | --- |
  | Avant 4 ans, on tape, on secoue, on gratte, on frotte ; vers 4 ans, on associe un instrument à un personnage de *Pierre et le loup*, on distingue un son bref ou tenu, grave ou aigu ; vers 5 ans, on reconnaît les instruments, et le fort et le doux | [programme de maternelle, mai 2026](https://www.education.gouv.fr/sites/default/files/document/annexe-programme-d-enseignement-de-l-ecole-maternelle-cycle-1-516107.pdf) |
  | Le violoncelle : on en joue assis ; la contrebasse : on frotte ses cordes avec l'archet, ou on les pince | Académie de Normandie : [violoncelle](https://prim50.ac-normandie.fr/IMG/pdf/violoncelle.pdf), [contrebasse](https://prim14.ac-normandie.fr/IMG/pdf/contrebasse.pdf) |
  | La contrebasse se joue debout, ou assis sur un tabouret haut | [Thomann](https://www.thomann.fr/instruments_cordes.html) (magasin de musique) |
  | Trois familles : cordes, vents, percussions | [Philharmonie de Paris](https://drop.philharmoniedeparis.fr/CMDP/CMDP000014600/dp-princesse-lointaine-2024.pdf) |
  | Le hautbois, deux lames de roseau ; l'harmonica, on souffle et on aspire ; la cornemuse, une poche d'air ; la flûte de Pan, un tuyau par note | [fiches des bois](https://pedagogie.ac-orleans-tours.fr/fileadmin/user_upload/Action_culturelle_41/ID_famille_Bois.pdf) (académie d'Orléans-Tours) |
  | Le cor, un long tube enroulé sur lui-même ; le tuba, le plus grave des cuivres ; le trombone et sa coulisse | [fiches des cuivres](https://pedagogie.ac-orleans-tours.fr/fileadmin/user_upload/Action_culturelle_41/ID_famille_cuivres.pdf) (même académie) |
  | Les cymbales, deux disques de métal frappés l'un contre l'autre ; les timbales, un bassin de métal et une peau ; le tambourin, frappé ou secoué | [fiches des percussions](https://pedagogie.ac-orleans-tours.fr/fileadmin/user_upload/Action_culturelle_41/ID_famille_percussions.pdf) (même académie) |
  | Le basson, un tube d'environ deux mètres et demi, replié | [Universalis](https://www.universalis.fr/encyclopedie/basson/), [Yamaha](https://www.yamaha.com/en/musical_instrument_guide/bassoon/structure) |
  | Le clavecin pince ses cordes ; le didgeridoo vient d'Australie ; le balafon, des calebasses sous ses lames | Larousse : [clavecin](https://www.larousse.fr/dictionnaires/francais/clavecin/16449), [didjéridou](https://www.larousse.fr/dictionnaires/francais/didjeridoo/10909906), [balafon](https://www.larousse.fr/encyclopedie/musdico/balafon/166029) |
  | L'ocarina, en forme d'œuf, souvent en terre cuite ; la sanza, des lames pincées avec les pouces ; le sitar vient de l'Inde | Universalis : [ocarina](https://www.universalis.fr/dictionnaire/ocarina/), [sanza](https://www.universalis.fr/encyclopedie/sanza/), [sitar](https://www.universalis.fr/encyclopedie/sitar/) |
  | Le steel drum vient de Trinité ; le güiro, un bâton frotté sur des rainures | [Philharmonie de Paris](https://philharmoniedeparis.fr/fr/programmation/pratique-musicale-adulte-cycles-25-26), [Wikipédia](https://en.wikipedia.org/wiki/G%C3%BCiro) |

- Images : le kiosque, son rideau, l'estrade, trois notes, trois boîtes à musique, sept gestes et 40 instruments peints
  (`scripts/illustration/orchestre.py`), avec les cordes de ceux dont on parle des cordes ; les cinq autres viennent de l'imagier.
- Voix : 376 clips nouveaux, dans le fichier « atelier », contrôlés comme les autres. Couverture de la voix, tout compris : 100 %.
- Tests : `tests/orchestre.test.ts` (ce qu'on dit de chaque instrument, écrit une seconde fois à part ; les choix proposés, les
  niveaux, les aides, les scènes, le moteur du concert, la voix) ; parcours `tests/e2e/orchestre.py` (au doigt, en paysage et en
  portrait ; il écoute aussi ce qui sort du moteur audio, avec et sans Internet).
- **Pour toutes les activités** : après « Revenir à la carte ? », « Non, je reste », ce que la fenêtre avait coupé est redit (la
  question, les réponses, une aide, la présentation d'un exercice, la consigne d'une scène). Sur les îles, la bulle de Plume choisit une place où rien ne la couvre, et ne
  cache pas le lieu qu'elle conseille (mesuré pour chaque lieu dans `tests/e2e/accessibilite.py`).

### Lot 6, 1re partie : les casse-têtes de Rico

- **Une tour, une balance et un coffre sur l'île des Énigmes** : ranger, peser, compléter une grille, trouver avec des indices
  (`src/cassetetes.ts`, `src/activities/cassetetes.ts`, `src/activities/cassetetes_scene.ts`). Six niveaux, treize sortes
  d'exercices :

  | Niveau | Ce que fait l'enfant |
  | --- | --- |
  | 1 | ranger trois poupées de la plus petite à la plus grande ; trouver ce qui va ensemble (la clé et la porte) ; ranger quatre images dans deux boîtes (les animaux, les fruits) |
  | 2 | ranger cinq choses, dans un sens ou dans l'autre ; en ranger trois « en vrai » (sur les images, la souris est aussi grande que l'éléphant) ; l'intrus ; deux familles plus proches (les animaux de la ferme, ceux de la mer) |
  | 3 | lire la balance ; deviner ce qui est le plus lourd, puis le vérifier en pesant ; trouver dans quel cadeau Rico a caché la brique |
  | 4 | la grille de trois sur trois : jamais deux fois la même image sur une ligne, ni dans une colonne |
  | 5 | la grille de quatre sur quatre ; peser un jouet avec des cubes, jusqu'à ce que la balance soit droite ; deux balances, pour trouver le plus lourd des trois |
  | 6 | trouver un cousin de Rico, ou un animal, avec deux ou trois indices ; loger trois amis dans la tour (« la souris habite en dessous du chat ») |

- **Une seule réponse se défend, et un test le vérifie.** Une grille se remplit sans jamais deviner : à chaque pas, il y a une case
  où une seule image peut aller. Une enquête n'a qu'un coupable, et chacun de ses indices sert. Une chose qui pourrait se ranger
  dans les deux boîtes (la tortue, à la ferme ou à la mer) n'est jamais proposée contre l'autre famille. L'intrus n'a jamais la
  couleur de deux autres images, et un animal n'est jamais seul parmi des choses, sauf si c'est lui. Un leurre ne va pas avec l'image
  du haut (le chien mangerait bien du gâteau, et tire parfois la luge).
- **« Peut-être, mais on ne peut pas encore le savoir. »** Une image qui respecte la règle, posée dans une case où l'on hésite
  encore, n'est pas une erreur : Rico le dit, et montre une case plus facile. C'est compté comme une aide. Dans la tour, tous les
  indices sont donnés dès le début : quand il en faut deux pour dire non, Rico le dit (« Mets les indices ensemble »), et les relit.
- **Une erreur dit ce qui est vrai.** « Les cerises sont des fruits », « Il y a déjà la pomme sur cette ligne », « Regarde
  celui-là. Il n'a pas de chapeau », « Ce plateau est monté : c'est le plus léger » ; devant la balance vide, une mauvaise
  réponse se pèse, et l'enfant voit. L'aide qui suit nomme ce dont elle parle (« Le chien aime ronger quelque chose ») : « il »
  désignerait l'image qu'on vient de toucher.
- **Grand ne veut pas dire lourd.** Le grand ballon et le petit caillou : l'enfant devine, puis la balance penche. Deux choses à
  comparer ont toujours un écart net (l'une pèse au moins trois fois plus que l'autre).
- **Glisser, ou toucher** (`src/activities/poser.ts`, qui servira ailleurs) : l'enfant glisse l'image dans la case ; ou il touche
  l'image, puis la case ; ou la case, puis l'image. Une image lâchée un peu à côté va dans la place la plus proche ; lâchée loin,
  ou reposée où elle était, elle revient, sans un mot. Un deuxième doigt posé en même temps ne compte pas, mais une main posée sur
  l'écran n'empêche pas l'autre de glisser. L'enfant qui va vite n'attend pas : la pièce suivante part pendant que la première vole.
  Tout marche aussi au clavier et avec VoiceOver.
- **Les indices sont des fiches** : Rico les dit l'une après l'autre, chacune s'éclaire, et l'enfant les touche pour les réentendre.
  Une barre dit « il n'a pas ». L'aide les prend un par un : ceux que le premier indice écarte pâlissent, puis vient le suivant.
  Trente-deux animaux, onze signes : ce qui se discute (la vache est-elle grise ?), ou se voit mal sur l'image, n'est pas demandé.
- **Trois scènes où rien n'est noté** : essayer la balance avant sa première question ; la règle de la grille, en touchant une
  ligne, puis une colonne ; à la fin d'une partie, le coffre de Rico, ses trois clés et ses trois serrures.
- « Premiers pas » : le premier niveau, deux réponses pour commencer ; pas les duos qui demandent d'en savoir plus (l'aimant et la
  vis, le télescope et la planète, la lampe et la pile, la peinture et le tableau).
- Compétences : ENIG.RANGER, ENIG.FAMILLES, ENIG.BALANCE, ENIG.GRILLE, ENIG.DEDUIRE.
- Ce que l'activité retient : le [programme de maternelle](https://www.education.gouv.fr/sites/default/files/ensel135_annexe2.pdf)
  (mathématiques, 31 octobre 2024) fait trier et ranger d'abord ; vers 4 ans, comparer deux masses sans confondre « grand » et
  « lourd » ; vers 5 ans, en comparer trois et chercher l'équilibre sur une balance. Les grilles et les indices n'y sont pas :
  c'est du jeu de logique. L'ordre des niveaux 4 à 6 est donc une estimation [proposition].
- Images : la balance (le fléau et les plateaux bougent), la tour, les grilles de bois, l'étagère, les poupées, les crayons, les
  cadeaux, les vingt-quatre cousins de Rico (une écharpe, un chapeau, des lunettes, une fleur, en calques), les signes des indices, le
  coffre, ses serrures et ses clés (`scripts/illustration/cassetetes.py`) ; les choses à ranger viennent de l'imagier.
- Voix : 998 clips nouveaux, presque tous dans le fichier « énigmes », contrôlés comme les autres. Couverture de la voix, tout
  compris : 100 %. Des mots mal dits sont corrigés, aussi dans les anciens clips (« cerf-volant », « tournesol », « short », « kiwi »).
- Tests : `tests/cassetetes.test.ts` (ce qui est vrai de chaque chose, écrit une seconde fois à part ; les grilles et les enquêtes à
  une seule solution, les erreurs, les aides, les gestes, les scènes, la voix ; et, dans le vrai écran d'exercice, une erreur suivie de
  son aide) ; parcours `tests/e2e/cassetetes.py` (au doigt, en
  paysage et en portrait ; il mesure aussi de quel côté penche la balance, et joue des exercices tirés au hasard à chaque niveau).
- Pour les tests de bout en bout : `__archipelTest.cassetetes = [{ kind: "grille", n: 4 }]` impose les prochains exercices.
- **Pour toutes les activités** : dans l'astuce pour le parent, un « ? » ou un « : » ne part plus seul à la ligne ; le tri (les
  poubelles, le centre de tri) se joue aussi au clavier et avec VoiceOver.
- **Chaque sorte d'exercice garde sa place** (`sorte` dans `src/host.ts`), pour les activités de la livraison 6 : l'hôte cherche un
  exercice jamais vu ; au bout d'une dizaine de parties, la sorte qui a le plus d'exercices différents prenait toute la place (au
  miroir, dans « Premiers pas », dessiner tombait de sept exercices sur dix à un ou deux). La sorte se tire maintenant d'abord, comme
  le niveau la dose, puis on cherche le plus frais de cette sorte. Un exercice de la veille ne revient pas pour autant : ce jour-là,
  une autre sorte prend la place. « Les sons de Mona » gardent l'ancienne règle : la nouvelle y ralentirait l'apprentissage des sons.
  **Six activités plus anciennes la suivent aussi** depuis le 24 décembre 2026 : le théâtre, les déchets, la goutte, le volcan, flotte ou
  coule, les nénuphars. Mesuré en simulation, une partie par jour, après douze parties : au théâtre (niveau 5), l'émotion cachée, qui
  n'a que cinq histoires, tombait de 61 à 3 % des exercices, et en garde maintenant 44 % ; aux déchets (niveau 6), « moins de déchets »
  tombait de 58 à 4 % (46 % maintenant) ; à la goutte (niveau 6), les gestes de 51 à 4 % (32 % maintenant : ils ne sont que quatre).
  En contrepartie, les exercices de ces sortes-là, peu nombreux, reviennent plus souvent : le même geste, la même histoire, une partie
  sur deux environ (jamais le lendemain, si l'enfant joue tous les jours). Le vrai remède serait d'en écrire d'autres.

### Lot 6, 2e partie : les défis de Basile

- **Une petite maison sur l'île des Nombres** : comparer, décomposer, raconter et compter une histoire, doubler et partager
  (`src/defis.ts`, `src/activities/defis.ts`, `src/activities/defis_scene.ts`). Six niveaux, huit sortes d'exercices :

  | Niveau | Ce que fait l'enfant |
  | --- | --- |
  | 1 | deux paniers : lequel a le plus de pommes, ou le moins (jusqu'à 6) ; mettre autant de poires que de pommes |
  | 2 | la maison du 5 (parfois du 3, du 4 ou du 6) : ranger les pommes dans deux paniers, de trois façons ; combien Basile en cache-t-il sous son chapeau ? |
  | 3 | le chapeau, jusqu'à 10 ; la maison du 6 ou du 7 ; le nombre qui manque à un étage, jusqu'à 10 |
  | 4 | neuf petites histoires, avec leurs objets : il en arrive, il en part, on partage, plusieurs paniers pareils |
  | 5 | les mêmes histoires, les objets cachés sous une nappe |
  | 6 | le double (la coccinelle a autant de points de chaque côté) ; la moitié (Basile partage avec Mona) |

- **La maison d'un nombre.** L'enfant fait passer les fruits d'un panier à l'autre ; chaque façon trouvée s'écrit à un étage, avec
  ses points. « 5 et 0 » compte aussi. Une façon déjà trouvée n'est pas une erreur : « 3 et 2, c'est déjà dans la maison. Trouve une
  autre façon. » On ne juge que ce qui reste en place : déplacer deux pommes d'affilée ne remplit qu'un étage.
- **Les histoires se jouent pendant que Basile les dit** : les pommes arrivent, les grenouilles plongent (elles pâlissent, et l'enfant
  compte celles qui restent). Trois fiches les redisent, une phrase chacune. Quand on partage, les bonbons se partagent pour de vrai,
  au doigt. À la troisième aide, et à la fin, tout se voit, et reste visible : la nappe s'enlève, les parts sont faites, et pareilles.
- **Un doigt posé sur l'écran ne coupe pas une histoire** (`Item.recit`, dans `src/host.ts`) : la question est dans ce qui se lit. Les
  indices des enquêtes de Rico et de sa tour en profitent aussi. Une réponse, elle, arrête toujours la lecture.
- **Une erreur dit ce qui est vrai.** « 3 et 5, ça fait 8. Il en faut 5. », « 5, c'est au début de l'histoire. Et après ? », « Ça,
  ce sont les gâteaux de Mona. Et ceux de Kiki ? ». Après l'erreur, le nombre du panier touché s'écrit dessus, et l'aide compte l'autre.
- **La deuxième aide dit comment faire** : « Compte seulement les pommes qui restent. » Quand les objets sont sous la nappe, elle passe
  par les doigts : « Lève 5 doigts, baisse 2 doigts, et compte ceux qui restent. »
- **Chaque nombre a ses points**, par rangées de cinq : l'enfant qui ne lit pas encore bien les chiffres les compte. Quand un des trois
  nombres dépasse 10 (les grands doubles), aucun n'a de points, et Plume les lit : « Le 14. Le 7. Le 13. » Dans les deux paniers, les
  fruits sont posés au hasard : la longueur du rang ne dit pas combien il y en a.
- **La bonne réponse ne se devine pas à sa taille** : parmi les trois nombres proposés, combien sont plus petits se tire au sort.
- **Deux scènes où rien n'est noté** : ouvrir les volets de la maison du 5, avant la toute première ; à la fin d'une partie, cueillir les
  dix pommes du pommier de Basile, en les comptant.
- Les nombres ne grandissent que si l'enfant réussit : l'écart entre deux paniers, les histoires au-delà de 6, les doubles au-delà
  de 10.
- « Premiers pas » : le premier niveau ; « le plus » d'abord, « le moins » quand l'enfant est à l'aise ; pour « autant », jusqu'à 4.
- Compétences : NUM.COMPARER, NUM.DECOMPOSER, NUM.PROBLEMES, NUM.DOUBLES.
- Ce que l'activité retient : le [programme de maternelle](https://www.education.gouv.fr/sites/default/files/ensel135_annexe2.pdf)
  (mathématiques, 31 octobre 2024) fait comparer jusqu'à 6 vers 4 ans, jusqu'à 10 vers 5 ans, avec « plus que », « moins que » et
  « autant que » ; décomposer jusqu'à 6, puis jusqu'à 10 ; ajouter, enlever, partager, avec les objets puis sans. Au
  [CP](https://www.education.gouv.fr/sites/default/files/ensel135_annexe4.pdf) viennent les doubles et les moitiés jusqu'à 20 ; ici, les
  moitiés s'arrêtent à 10.
- Images : la maison à trois étages, les deux paniers et leur linge, le chapeau de paille, la coccinelle et sa feuille, la nappe, le
  pommier (`scripts/illustration/defis.py`) ; les fruits et les gâteaux viennent de l'imagier, les grenouilles et l'étang de l'activité
  des nénuphars, les assiettes du goûter partagé.
- Voix : 789 clips nouveaux, contrôlés comme les autres. Au passage, « sept » devant un nom perdait son t (« il y a sept pommes »
  s'entendait « ses pommes » cinq fois sur huit) : 123 clips de toute l'appli sont refaits. Couverture de la voix, tout compris :
  100 %.
- Tests : `tests/defis.test.ts` (chaque compte est refait autrement que dans l'appli, en déplaçant des jetons un par un ; la question,
  l'erreur, l'aide et la réussite disent vrai ; les gestes, les scènes ; et, dans le vrai écran d'exercice, une erreur suivie de son
  aide) ; parcours `tests/e2e/defis.py` (au doigt, en paysage et en portrait, avec des exercices tirés au hasard à chaque niveau).
- Pour les tests de bout en bout : `__archipelTest.defis = [{ kind: "maison", n: 5 }]` impose les prochains exercices.

### Lot 7, 1re partie : de nouveaux exercices là où il en manquait

À la demande du propriétaire (24 décembre 2026), avant les métiers :

- **La règle des sortes sur « Les chants de Mona » et « Lis et trouve »** (`sorte`, `src/host.ts`) : la sorte d'exercice qui a peu
  d'exercices différents perdait sa place au fil des parties. Mesuré en simulation (une partie par jour, de la treizième à la
  quarante-cinquième) :

  | Activité, niveau | Sorte | Part prévue | Avant | Avec la règle |
  | --- | --- | --- | --- | --- |
  | Les chants de Mona, 4 | le début des mots | 71 % | 33 % | 61 % |
  | Lis et trouve, 3 | un mot seul | 19 % | 7 % | 15 % |
  | Lis et trouve, 4 | « dans » | 20 % | 6 % | 19 % |

  « Les sons de Mona » restent sans cette règle, exprès : elle y ralentirait l'apprentissage des sons (voir « Lot 6, 1re partie »).
- **Cinquante-deux nouvelles questions, et vingt-quatre sauts de 2 en 2 de plus**, dans les sept sortes qui revenaient au bout de deux
  parties environ :

  | Activité | Sorte | Avant | Maintenant | Le même revient après (en moyenne) |
  | --- | --- | --- | --- | --- |
  | Le théâtre de Pico | l'émotion cachée derrière un sourire | 5 | 13 | 4,7 parties |
  | Le voyage des déchets | faire moins de déchets | 6 | 14 | 3,7 |
  | Le voyage des déchets | ce qui ne va dans aucune poubelle | 6 | 14 | 3,4 |
  | Le voyage de la goutte | les bons gestes avec l'eau | 4 | 14 | 3,6 |
  | Flotte ou coule ? | comparer deux objets | 4 | 14 | 6 |
  | Les nénuphars | les sauts de 2 en 2 | 6 | 9, puis 30 | 2,6, puis 8 |
  | Le volcan d'Octave | la lave qui refroidit | 8 | 16 | 4 |

- **Au théâtre**, huit petites histoires jouées sur la scène : la petite sœur que tout le monde regarde, le micro, la voiture de maman
  qui s'en va, le grand toboggan… Triste et déçu ne sont jamais proposés ensemble : trop proches.
- **Une seule réponse se défend.** Quand un objet a deux bons endroits (le magasin et la déchetterie reprennent tous deux une ampoule),
  l'autre n'est jamais proposé comme une erreur. Quand deux gestes se défendent, la question dit pourquoi on choisit (« pour faire moins
  de déchets »). L'image ne donne pas la réponse : le jardin a la même fleur à midi et le soir. L'ampoule dessinée est une LED : les
  anciennes, à filament ou halogènes, vont dans le bac gris (l'astuce le dit au parent).
- **Comparer deux objets** : l'un flotte, l'autre coule, comme quand ils sont seuls dans le bassin. L'aide dit quoi regarder pour ces
  deux-là : ce qu'il y a dedans, en quoi c'est fait, lequel est le plus lourd dans la main.
- **Les nénuphars** : « de 2 en 2 » part d'abord du 0, du 1 ou du 2 (neuf sauts) ; ensuite de n'importe quel nombre, puis en reculant
  (trente sauts), quand l'enfant en réussit assez. D'après la simulation, celui qui réussit sept fois sur dix part d'ailleurs vers son
  douzième saut ; celui qui réussit quatre fois sur dix reste aux sauts du début.
- Images : cinquante-huit dessins de l'atelier (`dechets_art.ts`, `goutte_art.ts`, `volcan_art.ts`, `flotte_art.ts`) et cinq images de
  l'imagier. Voix : 436 clips nouveaux, et quelques mots que la voix disait mal, corrigés (`voix/prononciation.json`) : « tennis »
  perdait son s, « ressemblent-elles » sa liaison. Couverture : 100 %.
- Au passage, dans la fabrication de la voix (`scripts/voix/clips.ts`) : une phrase partagée par deux îles reste dans le paquet commun ;
  une activité qui change d'île emmène ses phrases ; une phrase déjà enregistrée d'une traite ne repasse pas en morceaux au hasard d'un
  inventaire. Une phrase des casse-têtes n'avait pas d'enregistrement (« La girafe. », quand on touche une image déjà rangée) : ajoutée.
- Faits vérifiés :
  - où vont les objets : [ADEME, bien jeter](https://agirpourlatransition.ademe.fr/particuliers/reduire-dechets/bien-jeter/actions-gestion-dechets) ;
    l'huile de friture : [consoGlobe](https://www.consoglobe.com/dans-quelle-poubelle-jeter), et ce qu'elle fait dans les tuyaux :
    [État de Genève](https://www.ge.ch/taxonomy/term/4013/) ;
  - les ampoules se rapportent en magasin : [ministère de l'Écologie](https://www.ecologie.gouv.fr/je-veux-savoir-faire-mes-ampoules-et-tubes) ;
    mais pas les anciennes, à filament ou halogènes : [INRS](https://inrs.fr/dam/inrs/CataloguePapier/DMT/TI-TP-12.pdf) ;
  - l'eau de la maison : [ADEME, comment économiser l'eau](https://agirpourlatransition.ademe.fr/particuliers/maison/economies-denergie-deau/secheresses-comment-economiser-leau)
    (un robinet qui goutte perd jusqu'à des centaines de litres par jour ; arroser quand il fait frais),
    [Futura](https://www.futura-sciences.com/planete/questions-reponses/eau-economiser-eau-chez-soi-4141/) (la chasse d'eau à deux boutons :
    3 ou 6 litres),
    [le dossier du gouvernement](https://www.info.gouv.fr/grand-dossier/preservons-notre-ressource-en-eau) (l'eau de pluie),
    [ADEME](https://agirpourlatransition.ademe.fr/particuliers/economiser/eau/conseils-economie-eau-maison) ; les grilles de la rue, dont
    l'eau peut aller jusqu'à la rivière, puis à la mer : [Futura, « Ici commence la mer »](https://www.futura-sciences.com/maison/definitions/batiment-regard-eaux-pluviales-10886/) ;
  - la lave : le service des parcs américains, [lave cordée et tunnels](https://www.nps.gov/articles/000/lava-flow-forms.htm) ; l'USGS,
    [ses formes, dont les coussins](https://pubs.usgs.gov/gip/volc/nature.html), [l'eau de mer qu'elle fait bouillir](https://www.usgs.gov/observatories/hvo/lava-entering-ocean),
    [l'obsidienne et les outils](https://www.usgs.gov/observatories/yvo/news/yellowstones-tool-making-lava-flows) ; les orgues : Larousse et
    Futura (« orgues basaltiques ») ;
  - l'orange qui coule sans sa peau : [une expérience à refaire à la maison](https://archive.fleet.org.au/blog/sinking-oranges/).
- Tests : `tests/nouveaux_exercices.test.ts` (assez d'exercices par sorte ; le même qui ne revient qu'après trois parties au moins en
  moyenne, sauf les neuf premiers sauts de 2 en 2 ; chaque dessin ; chaque question avec sa bonne réponse et ses fausses, écrites à la main et relues une à une ; les aides qui
  suivent la vraie suite, dans les deux sens ; les sauts difficiles réservés à qui réussit) ; `tests/hote.test.ts` (la règle sur huit
  activités plus anciennes) ; `tests/theatre-anime.test.ts` et le parcours `theatre` (les treize scènes, où chacun regarde ce que
  l'histoire raconte).

### Lot 7, 2e partie : les métiers d'Octave

- **Un portemanteau et ses chapeaux sur l'île des Découvertes** : qui fait quoi, avec quels outils, où, et qui appeler quand c'est grave
  (`src/metiers.ts`, `src/activities/metiers.ts`, `src/activities/metiers_scene.ts`). Six niveaux, quatorze sortes d'exercices :

  | Niveau | Ce que fait l'enfant |
  | --- | --- |
  | 1 | qui fait quoi (« Qui éteint les incendies ? ») ; de qui a-t-on besoin (« Tu as mal à une dent… ») |
  | 2 | les outils : à qui est-ce, que lui faut-il pour…, rendre à trois personnes ce qui est à elles |
  | 3 | les lieux et les véhicules : où travaille-t-elle, que conduit-il ; emmener trois personnes au travail |
  | 4 | l'intrus (« Un objet n'est pas à elle. Lequel ? ») ; quel chapeau pour Octave |
  | 5 | dans l'ordre : du blé au pain, du mouton au pull… ; l'image qui manque |
  | 6 | les secours : qui appeler, puis composer 15, 17, 18 ou 112 sur un téléphone pour de faux ; les bons réflexes |

- **Trente-trois métiers, du plus connu au moins connu**, en trois rangs. Aux niveaux 1 et 2 : douze pour commencer (la boulangère, le
  pompier, l'éboueuse…), dix de plus quand l'enfant est à l'aise (le vétérinaire, la plombière…), puis onze qu'on découvre (l'apicultrice,
  l'archéologue…). Aux niveaux 3 et 4, les vingt-deux premiers tout de suite, puis tous. Chaque réponse a son nom écrit dessous, et Octave le
  lit ; une pièce qu'on prend, une place qu'on touche disent aussi le leur.
- **Chaque métier est dessiné en femme et en homme.** À chaque question, il y a autant de femmes que d'hommes, à une personne près, et le
  nom suit le personnage : « la maçonne », « le fleuriste », « l'éboueuse ».
- **Une seule réponse se défend.** Chaque outil dit aussi qui d'autre pourrait s'en servir (les ciseaux : quatorze autres métiers), et ce qui
  ferait aussi l'affaire (arroser le feu : la lance, mais aussi l'arrosoir ou le robinet) ; rien de cela n'est proposé à côté de la bonne
  réponse. Le personnage ne porte pas l'outil dont on parle.
- **Une erreur dit ce qui est vrai de ce que l'enfant a touché** : « La truelle sert à étaler le ciment. », « À l'école, on apprend plein
  de choses. » Les aides : une idée, qui ne donne jamais la réponse (« Pense au grand four, où ça sent si bon. ») ; une image de moins, et ce
  qui est vrai d'elle ; la bonne qui brille, et pourquoi. Quand il n'y a que deux réponses, la bonne brille dès la deuxième aide, après une
  erreur.
- **Les secours.** La situation est montrée et racontée ; l'enfant choisit qui appeler, puis compose le numéro. Au début, le numéro est
  écrit en pâle ; quand il est à l'aise, il le retrouve seul. En vacances en Espagne ou en Italie : le 112. Pour un malade, les pompiers
  viendraient peut-être aussi : ils ne sont pas proposés comme une erreur. On dit et on redit : « En vrai, on appelle seulement si c'est
  grave. »
- **Quatorze bons réflexes** : prévenir un adulte, sortir à quatre pattes sous la fumée, prendre l'escalier, dire son nom et où l'on est,
  ne pas raccrocher le premier, la brûlure sous l'eau fraîche, le médicament trouvé par terre, la boîte d'allumettes…
- **Deux scènes où rien n'est noté** : le téléphone d'Octave, un jouet, avant la toute première question sur les secours (un appel) ; et, à la fin de
  chaque partie, Octave qui essaie des chapeaux.
- « Premiers pas » : le premier niveau, avec les douze métiers les plus connus, et deux personnages pour commencer.
- Compétences : DECOUV.METIERS.QUI, OUTILS, LIEUX, ETAPES, SECOURS.
- Images : soixante-six personnages, douze chapeaux, Octave coiffé de chacun, trois adultes de tous les jours (une maman, un papa, une
  vendeuse) et trois scènes avec quelqu'un à secourir, peints par le moteur (`scripts/illustration/metiers.py`) ; cent quarante et un
  outils, lieux, étapes et situations (`src/activities/metiers_art.ts`) ; vingt-deux images de plus dans l'imagier. Sur l'île,
  le bassin est un peu plus petit, et le volcan un peu plus à gauche, pour lui faire de la place : chaque lieu reste entier sous le doigt.
- Faits vérifiés :
  - les numéros d'urgence, et qui l'on joint : [service-public](https://www.service-public.gouv.fr/particuliers/vosdroits/F33954) ; ce qu'on
    dit aux secours, et ce qu'apprennent les enfants :
    [Éduscol, apprendre à porter secours](https://eduscol.education.gouv.fr/4950/apprendre-porter-secours-premier-degre) ; appeler sans
    déverrouiller le téléphone (l'astuce du parent) : [Apple](https://support.apple.com/fr-afri/safety-features) ;
  - le feu chez soi et la fumée (on sort, jamais par l'ascenseur ; on avance baissé) :
    [Ville de Paris](https://www.paris.fr/pages/prevention-des-incendies-2530). La question dit bien « chez toi » : si le feu est ailleurs
    dans l'immeuble, la consigne est l'inverse, rester chez soi, porte fermée ;
    la brûlure (de l'eau fraîche, longtemps, jamais de beurre) : [Santé.fr](https://www.sante.fr/brulure) et
    [Allo Docteurs, d'après l'Assurance maladie](https://www.allodocteurs.fr/quels-sont-les-premiers-soins-a-realiser-en-cas-de-brulure-38870.html) ;
  - du blé au pain : [Planet-Vie](https://planet-vie.ens.fr/node/1351/download/pdf) et l'[Institut de la
    consommation](https://www.inc-conso.fr/node/7369) ; le miel, dont les cadres tournent : [Vikidia](https://fr.vikidia.org/wiki/Apiculture) ;
    la laine : [Vikidia](https://fr.vikidia.org/wiki/Laine) ; le fromage (cailler, mouler, attendre) : produits-laitiers.com.
- Voix : 1 127 clips nouveaux. Couverture, tout compris : 100 %.
- Tests : `tests/metiers.test.ts` (qui se sert de quoi, les histoires, les secours et les bons réflexes, écrits une deuxième fois, mot pour
  mot ; autant de femmes que d'hommes ; la bonne réponse qui n'a pas de place à elle ; les aides qui ne donnent pas la réponse ; chaque phrase
  enregistrée ; les gestes, le téléphone, les scènes) ; parcours
  `tests/e2e/metiers.py` (au doigt, en paysage et en portrait, avec des exercices tirés au hasard à chaque niveau).
- Pour les tests de bout en bout : `__archipelTest.metiers = [{ kind: "ordre", suite: "pain", n: 4 }]` impose les prochains exercices.

### Validation finale (livraison 6)

Cinq retours du propriétaire (29 décembre), puis un dernier passage sur toute l'appli, comme à la livraison 5.

**Les cinq retours**

- **Refaire une lettre ratée** : à côté de la planche (dessous, quand l'écran est en hauteur), un bouton rond « Recommencer » efface tout et
  laisse l'enfant refaire son geste. Si l'exercice commençait par une démonstration, le crayon la refait ; sinon, c'est à l'enfant de se
  souvenir. Ce n'est ni une erreur ni une aide : rien n'est compté. Il est partout où l'on suit un modèle : les capitales, les lettres
  attachées, les mots, le prénom (la lettre en cours seulement), les chiffres, les lettres des « Sons de Mona ».
- **Les dessins attendent tous leurs traits** (`etapeDessin` et `suiteDuTrait`, `src/drawings.ts`) : deux yeux, un nez et une bouche, trois
  pommes se font dans n'importe quel ordre, et l'étape n'avance que quand tout y est. Avant, on mesurait la couverture de l'étape entière :
  les yeux du lapin étaient si proches qu'un seul couvrait les deux, et sa bouche, bien plus longue que le nez, faisait presque tout à
  elle seule ; douze étapes, dans sept dessins, pouvaient finir trop tôt. Maintenant, chaque trait de l'enfant va au trait du modèle le
  plus proche (la bouche, même dessinée trop haut ou repassée, ne fait jamais le nez) ; le guide de ce qui est fait s'efface, celui de ce
  qui manque reste, et l'aide de Plume ne remontre que ce qui manque. Quand tout est dessiné mais noyé dans trop d'encre, les traits en
  trop s'effacent un par un : une étape ouverte a toujours un trait à montrer. Sept dessins ont aussi grandi à la taille d'un doigt (le
  lapin, le chat, l'escargot, le poisson, les yeux du soleil, les hublots du bateau, la poignée de la voiture).
- **L'ordre des traits, revu lettre par lettre** (`src/traces.ts`) avec la planche de l'Éducation nationale (page 21) : le N descend, puis
  redescend et **remonte** sans lever le doigt ; le M, le V, le W et le Z ne lèvent plus le doigt à chaque coin ; les deux obliques du K se
  font d'un seul geste. Une flèche sur chaque morceau montre le sens. Les autres capitales, les chiffres et les lettres attachées n'ont pas
  changé. Le sens reste montré, jamais exigé : lever le doigt à un coin, ou tout tracer de haut en bas, reste juste ; ce qui est fait
  devient plein, et le point vert attend au coin où le doigt s'est levé. En revanche, un M écrit sur le N, ou un S ou un 6 écrits en
  miroir, ne passent plus (un bout du modèle laissé sans encre : 15 % de chaque morceau au plus, et jamais plus de 18 unités).
  Là où l'école montre plusieurs façons, on a gardé la nôtre : le A en deux traits qui descendent de sa pointe, le H et ses deux traits
  debout d'abord, le E et ses barres de haut en bas, le 5 avec son chapeau à la fin (la planche officielle met la barre d'abord).
  Sources : [Modèles d'écriture scolaire, DGESCO, 2013](https://eduscol.education.gouv.fr/sites/default/files/document/documentaccompagnementpolicesdecaracterescursivesv2295059pdf-76290.pdf),
  [La forme des lettres, Éduscol, 2015](https://eduscol.education.gouv.fr/sites/default/files/document/ressc1ecritureforme-lettres456435pdf-74256.pdf),
  [séquence sur les capitales, Éduscol](https://eduscol.education.fr/document/68989/download).
- **Plus d'objets à trier** : au grand tri, de quatre à sept déchets par exercice (avant, de trois à cinq) ; au centre de tri, six emballages
  sur le tapis (avant, quatre), pris parmi seize (avant, dix). Une partie montre donc plus de la moitié des soixante déchets : ils
  reviennent plus vite d'une partie à l'autre (un sur quatre environ, contre un sur dix). Le tirage prend d'abord ceux que l'enfant n'a
  jamais vus, et les pièges ne sont pas plus nombreux.
- **Aucune phrase sans sa voix** : « Il ne reste que la bande de droite… » n'était pas enregistrée. L'aide dépend des bandes déjà coloriées ;
  l'inventaire, qui demandait de l'aide sur un drapeau vide, n'entendait que la première. L'atelier des drapeaux donne maintenant la liste
  complète de ses phrases, et un test joue chaque drapeau bande après bande. Le même trou pouvait se cacher ailleurs : les vingt-neuf
  activités écrivent toutes leur liste (26 904 phrases), et un test refuse toute phrase sans enregistrement ; hors des activités, un
  nouveau parcours visite chaque écran avec le vrai pack de voix.

**Trouvé et corrigé en chemin**

- Plume parlait mal par endroits : « étoile vert » (« étoile verte »), « La bande de gauche est bleu », « Où se trouve les Pays-Bas ? »,
  « On trempe la pyramide […] quelle trace laisse-t-il ? ». Dans « Quel objet a la forme d'un cube : … ? », la bonne réponse était toujours
  dite la première : les noms suivent maintenant l'ordre des cartes. La Russie, qu'on peut toucher des deux côtés sur la carte, est « en
  Europe et en Asie ». Au vrai drapeau à retrouver, une erreur qui montre un autre pays le nomme.
- « Effacer mon dernier trait », touché juste après une étape réussie, enlevait un trait du dessin fini.
- « Réduire les animations » : le crayon de Kiki glissait encore dans les dessins pas à pas ; chaque trait apparaît maintenant entier.
- Dans la leçon des sons, l'aide 4 de Plume donnait la lettre pour faite même quand sa démonstration était interrompue.
- Une lettre toute à l'encre mais faite en petits bouts (un S en cinq morceaux) restait ouverte pour toujours, sans que rien ne dise pourquoi.
  Maintenant, la première fois, ces traits s'effacent, « Presque ! Fais chaque trait, sans lever ton doigt. », et l'hôte remontre, sans
  erreur ; si l'enfant recommence pareil, la lettre passe.
- « Continue, il manque encore un trait » (ou « un morceau », dans les dessins) se dit une fois par lettre ou par étape, jamais par-dessus une
  phrase de Plume : il pouvait couper la consigne, et revenait après chaque trait d'un dessin.
- Le carnet : les oreilles du lapin cachaient le titre de la couverture, et une rubrique encore vide avait une pastille blanche (Plume y attend
  maintenant). Nova la chouette rejoint les héros des histoires sur mesure. En portrait, les treize cartes de « Dessine pas à pas » tiennent à
  l'écran sans défiler.

**Vérifié**

- 1 185 tests unitaires (57 fichiers), rejoués aussi dans l'ordre de la CI ; les 35 parcours de bout en bout, tous rejoués sur la
  version finale, dont deux nouveaux :
  `tests/e2e/dessins.py` (chaque étape dans plusieurs ordres, un œil puis l'autre, la bouche avant le nez, un doigt qui tremble, la taille des
  petits traits sur l'iPad mini) et `tests/e2e/voix_ecrans.py` (la carte, les îles, les douze dessins, le miroir libre, le drapeau de mon île, le
  carnet, la fin de séance, le grand départ : chaque phrase a son enregistrement).
- Voix : les 26 904 phrases des listes, et les 36 260 d'un inventaire tiré au hasard (graine 42), ont leur enregistrement ; de vraies parties
  jouées au hasard dans les vingt-neuf activités (`scripts/voix/parties.ts`) n'en ont trouvé aucune sans. Quatre-vingt-dix clips nouveaux, tous
  contrôlés par la reconnaissance vocale et par la mesure de leur fin.
- Accessibilité : 112 écrans et 66 conseils de Plume, aucun défaut ; les 112 images passées en revue à l'œil
  ([les écrans de la livraison 6](docs/design/audit-visuel.md)). Performances : 59 à 60 images par seconde partout.
- Relecture indépendante, deux passages : huit défauts vérifiés dans Chrome, tous corrigés, avec un test chacun.
- Pas vérifié : un vrai iPad, et l'écoute des nouveaux enregistrements par une oreille humaine.

## La nouvelle voix de Plume (31 décembre 2026)

Plume parle avec une autre voix : **Google Cloud, Chirp 3 HD « Sulafat »**, choisie à l'aveugle par le propriétaire, deux fois de suite, parmi quinze voix
de Google et celle d'avant. Les phrases, les activités et les sons des lettres ne changent pas, et **l'iPad n'appelle jamais Google** : comme avant, tout est
enregistré à l'avance et embarqué. À la première ouverture, il télécharge les nouveaux enregistrements (103 Mo) : à faire en Wi-Fi, avant une séance.
Mode d'emploi : [docs/voix-google.md](docs/voix-google.md).

- **14 558 phrases et mots**, 6,6 heures de parole. En tout, elle prend 5 % de temps en moins que la voix d'avant : des pauses plus longues, et des mots dits
  un peu plus vite. Dans l'espace parent, le débit se règle toujours.
- **Chaque prise est jugée** par une reconnaissance vocale, à son rythme, puis par une deuxième oreille, qui écrit lettre à lettre sans deviner les mots.
  Mal dite, trop rapide, trop lente ou coupée d'un blanc, elle est redemandée, jusqu'à six prises (`--ecoute`, `--reprise`). Il en reste 181 à
  surveiller, dans `voix/rapport.json`.
- **Ni retard ni silence** : un ronflement à 18 Hz, qu'on n'entend pas, cachait où la phrase commence, et Plume aurait répondu avec un temps de retard ; il est
  enlevé. Une syllabe rendue muette est reconnue et redemandée.
- **0 €** : `scripts/voix/compteur.py` ne laisse partir que 90 % du gratuit du mois, sur sa propre branche de GitHub, `compteur-google`. **Ne pas l'effacer.**
  Sans l'option `--envoyer`, tout est un essai à blanc.
- **Si Google change sa voix**, l'outil le voit avant de fabriquer un lot : vingt phrases du pack sont redites, et leur timbre comparé.
- **Aucune clé** dans le dépôt ni dans la session qui fabrique la voix, et seules les phrases de `voix/clips.json` peuvent partir.
- **L'ancienne voix** se fabrique toujours, sans Internet : `VOIX_MOTEUR=supertonic python3 scripts/voix/generer.py`.
- **Vérifié** : 66 tests en Python contre un faux Google, lancés par `bun test` et la CI (`tests/voix_google.test.ts`), et 24 tests de bout en bout
  du moteur et du banc d'écoute, que la CI n'a pas les outils de lancer. Une relecture indépendante du compteur, en trois passages, avait trouvé
  vingt-quatre défauts, dont huit façons de dépasser le gratuit : il a été refait pour les rendre impossibles.

## Retours de test sur iPad (novembre 2026)

- **Fêtes de réussite** (`src/fete.ts`) : après chaque bonne réponse, un grand message coloré avec le prénom de l'enfant
  (« Bravo, Lou ! », « Tu as réussi, Lou ! » après un effort) et une scène qui change à chaque fois : feu d'artifice,
  ballons à éclater du doigt (« Pop ! »), voiture qui tire une banderole et klaxonne, fusée qui décolle dans les étoiles,
  camion de pompiers (pin-pon, jet d'eau), volcan rigolo qui crache des confettis. La dernière réussite d'une activité a
  droit à la grande fête (« Mission accomplie ! »). Le prénom est seulement affiché : la voix naturelle ne le dit pas
  (pour l'entendre, enregistrez « Bravo [prénom] ! » dans le studio voix). Dessins et sons synthétisés dans le code :
  rien à télécharger, hors ligne. Réglage « réduire les animations » de l'iPad : le message seul. La scène suivante attend
  la fin de la fête (2 à 3 s ; les ballons, jusqu'à ce qu'ils soient éclatés ou envolés, 4,5 s au plus).
- **Le partage du goûter** : on glisse les biscuits au doigt de la boîte vers une assiette, d'une assiette à l'autre ou
  dans le panier de Basile (toucher une assiette y pose toujours un biscuit, toucher un biscuit d'une assiette le remet
  dans la boîte). Assiettes beaucoup plus grandes, qui grandissent quand elles se remplissent. Indice 3 selon le plateau :
  Plume distribue un tour, égalise deux assiettes, redonne le panier ou montre la coche.
- **L'atelier des drapeaux** : toucher une bande coloriait sa voisine (le motif hachuré des bandes vides comptait
  comme une bande) ; chaque bande porte maintenant son numéro. Le test touche l'écran à l'endroit de la bande.
- **Les chants de Mona** : « banane » rimait avec « serpent » (rime notée « an » au lieu de « ane ») ; corrigé, avec
  « cabane » pour rimer. Toutes les rimes, débuts et premiers sons sont vérifiés par eSpeak
  (`python3 scripts/verif_sons.py` → `tests/fixtures/sons.json`, contrôlé par `tests/sons.test.ts`).

## Retours de test, avant la v2 (novembre 2026)

- **Pas deux fois le même exercice dans une séance** : l'hôte garde les exercices faits pendant la séance, activité par
  activité (`identity()` : le mot ou la syllabe pour l'atelier des syllabes, quel que soit l'exercice ; la question
  pour les autres). Il tire jusqu'à 80 exercices pour en trouver un nouveau ; sinon, il en cherche un nouveau aux niveaux
  en dessous (une révision) ; en dernier recours seulement, il reprend celui vu il y a le plus longtemps.
- **Les réponses proposées sont dites** : après la consigne, Plume lit l'étiquette écrite sous chaque image (voyage de
  la goutte, volcan, voyage des déchets, flotte ou coule, théâtre de Pico, poubelles du grand tri, caisses du centre de
  tri), pendant qu'elle brille. Chaque carte a un petit haut-parleur pour la réentendre, sans répondre ; dans les chants
  de Mona, il redit le mot de l'image. Rien n'est relu quand la consigne nomme déjà les réponses, ni quand lire est
  l'exercice (syllabes, lis et trouve, nom du pays) ou que nommer donnerait la réponse (drapeaux, visages, nombres).
  Un geste de l'enfant arrête la lecture ; l'oreille redit la consigne et les réponses.
- **Les formes** : « Combien de côtés a le triangle ? » au lieu de « cette forme », puis « Oui ! Le triangle a 3 côtés. »

## Développement

Prérequis : [Bun](https://bun.sh) et TypeScript.

```sh
bun run build       # construit dist/index.html (fichier unique, autonome)
bun test            # tests du moteur, des contenus et des générateurs d'exercices
tsc --noEmit -p .   # vérification des types
python3 tests/e2e/smoke.py        # parcours complet de la livraison 1 dans Chrome (Playwright), captures dans tests/e2e/shots
python3 tests/e2e/captures.py avant/dist/index.html dist/index.html /tmp/captures   # captures avant / après de la refonte
python3 tests/e2e/livraison2.py   # îles de la livraison 2, dessin au doigt simulé, histoire simulée (captures dans tests/e2e/shots2)
python3 tests/e2e/offline.py      # démarrage sans Internet
python3 tests/e2e/voix.py         # voix naturelle : clips, prénom retiré, repli, réglage parent, débit, hors ligne
python3 tests/e2e/livraison3.py   # le voyage de la goutte, ses six niveaux (captures dans tests/e2e/shots3)
python3 tests/e2e/volcan.py       # le volcan d'Octave, ses six niveaux, le magma monté au doigt (captures dans tests/e2e/shots5)
python3 tests/e2e/intrus.py       # l'intrus du volcan au doigt (la glace) : à côté du dessin, sans clic, au clavier, après la question
python3 tests/e2e/essai_trace.py  # l'essai du tracé (#essai-trace) : doigt simulé, paume posée la première, paysage et portrait, texte copié
python3 tests/e2e/ecrire.py       # J'écris avec Mona et les chiffres de Basile, au doigt : envers, cursive, prénom, écrire sans modèle (shots-ecrire)
python3 tests/e2e/sons.py         # les sons de Mona au doigt (leçon, exercices, suivi, parent) et « Premiers pas » (shots-sons)
python3 tests/e2e/corps.py        # Mon corps au doigt : chaque partie de chaque dessin, les exercices et leurs aides, la pomme, la gym (shots-corps)
python3 tests/e2e/espace.py       # l'île du Ciel au doigt : la carte à huit îles, chaque astre, les exercices et leurs aides, la visite, le compte à rebours (shots-espace) ; SEUL=ciel,terre pour quelques parties
python3 tests/e2e/temps.py        # l'horloge et le calendrier de Nova au doigt : aiguilles, réveil, roue, train, page du mois, aides, scènes, rotation (shots-temps) ; SEUL=horloge,mois pour quelques parties
python3 tests/e2e/miroir.py       # le miroir de Kiki au doigt : moitiés, reflets, points, aides, scènes, rotation, pixels des deux moitiés (shots-miroir) ; SEUL=dessiner,points pour quelques parties
python3 tests/e2e/orchestre.py    # l'orchestre de Kiki au doigt : questions, rideau, ce qui se redit après une coupure, scènes, aides, et les sons mesurés à la sortie, hors ligne aussi (shots-orchestre) ; SEUL=questions,vrai pour quelques parties
python3 tests/e2e/cassetetes.py   # les casse-têtes de Rico au doigt : questions, gestes, balance mesurée, indices, scènes, aides, exercices au hasard, rotation (shots-cassetetes) ; SEUL=questions,doigt pour quelques parties
python3 tests/e2e/defis.py        # les défis de Basile au doigt : paniers, façons de faire un nombre, histoires, assiettes, cueillette, aides, rotation (shots-defis) ; SEUL=questions,doigt pour quelques parties
python3 tests/e2e/metiers.py      # les métiers d'Octave au doigt : questions, outils à rendre, histoires à ranger, 15, 17, 18 et 112 à composer, scènes, aides, exercices au hasard, rotation (shots-metiers) ; SEUL=questions,secours pour quelques parties
python3 tests/e2e/dessins.py      # Dessine pas à pas au doigt : un œil puis l'autre, la bouche avant le nez, traits en trop effacés, les trois niveaux (shots-dessins)
python3 tests/e2e/voix_ecrans.py  # la voix naturelle hors des activités : îles, dessins, miroir libre, drapeau, histoire, carnet, grand départ ; aucune phrase sans enregistrement
python3 tests/e2e/ipad.py         # voix naturelle sur iPad simulé : session « playback », lecteur de secours, diagnostic
python3 tests/e2e/retours.py      # biscuits glissés (souris et doigt), fêtes de réussite et captures de chaque scène (shots4)
python3 tests/e2e/tri.py          # le grand tri, ses six niveaux, glisser ou toucher, réglages des poubelles (shots6)
python3 tests/e2e/dechets.py      # le voyage des déchets : camion, centre de tri, nouvelle vie, déchetterie (shots7)
python3 tests/e2e/seance.py       # une séance sans répétition (syllabes, goutte, flotte), réponses lues, question des côtés
python3 tests/e2e/appuis.py       # double appui sur une île ou un lieu, vol de Plume vers l'île choisie, animations réduites
python3 tests/e2e/vivant.py       # décor vivant des îles : surprises, touchers, lieux entiers sous le doigt, arrière-plan, « Réduire les animations »
python3 tests/e2e/performances.py # décor vivant, vol de Plume, éruption : images par seconde, tâches longues, transform et opacity
python3 tests/e2e/jeux.py         # jeux dessinés : pommes, perles, indice du tableau, boîte vide ; dessins repeints de la 4 bis chargés, sans tracé
python3 tests/e2e/theatre.py      # le théâtre animé : chaque situation, le rideau, la fin, la fête discrète, portrait, animations réduites
python3 tests/e2e/scenes.py       # scènes du début et de la fin d'une partie (goutte, déchets) : étapes, aide de Plume, clavier, portrait
python3 tests/e2e/ecoute.py       # « Répondre après la question » : réponses pâles pendant la question, réveil, oreille, clavier
python3 tests/e2e/donnees.py      # sauvegarder, restaurer, reprendre la v1 (aussi dès le premier lancement), tout effacer
python3 tests/e2e/miseajour.py    # hors ligne servi par un serveur local, puis mise à jour : caches, voix gardée, données intactes
python3 tests/e2e/parent.py       # espace parent : code, profils, réglages, histoire sur mesure sans prénom, aucune autre adresse
python3 tests/e2e/accessibilite.py # axe-core sur 112 écrans, cibles de 78 px au doigt et jamais recouvertes, la bulle de Plume pour chaque lieu, noms VoiceOver, « Réduire les animations »
python3 tests/e2e/captures5.py dist/index.html /tmp/captures5   # les seize écrans de l'audit, paysage et portrait, en planches
bash scripts/e2e.sh               # tous les parcours fonctionnels l'un après l'autre, avec un résumé (« tout » : + accessibilité et performances)
```

### Refaire le pack de voix (après avoir ajouté ou changé des phrases)

```sh
bun scripts/voix/inventaire.ts    # tout ce que dit Plume → voix/inventaire.json (activités jouées dans un DOM simulé)
bun scripts/voix/clips.ts         # clips à enregistrer, par paquet → voix/clips.json
python3 scripts/voix/generer.py --envoyer   # Google, contrôle, paquets → public/voix/ (puis bun run build) ; lire d'abord docs/voix-google.md
bun scripts/voix/couverture.ts /tmp/inv.json   # part des phrases dites en entier, sur un inventaire tiré avec SEED=42
python3 scripts/voix/finales.py   # consonnes finales muettes prononcées par erreur (souffle aigu en fin de clip), [s] final avalé
python3 scripts/voix/spectro.py sortie.png "Touche la petite aiguille."   # voir ce que dit la voix, dans une phrase du pack
```

L'inventaire tire les exercices au hasard, et le hasard oublie : chaque activité donne donc la liste complète de ce qu'elle peut
dire (`voiceLines()`), reprise telle quelle ; `tests/voix.test.ts` refuse une activité sans liste, et une phrase de la liste sans
enregistrement. Une phrase qui dépend de l'état de la partie (« Il ne reste que la bande de droite… ») y va aussi : c'est
celle-là qu'on oublie. Les clips de la liste précédente qui ne sont pas ressortis sont gardés, sauf ceux des activités dont la
liste est sûre (`COMPLETE`, dans `clips.ts`) ; `KEEP=0` pour repartir de zéro.

Pour chercher un trou (une phrase que la voix de l'appareil dirait) :

```sh
bun scripts/voix/parties.ts                 # un enfant imaginaire joue chaque activité au hasard (30 min) ; PARTIES, GESTES, GRAINE
bun scripts/voix/parties.ts atelierdrapeaux # une seule activité
python3 tests/e2e/voix_ecrans.py            # tout le reste : les écrans hors des activités, avec le vrai pack
```

`generer.py` reprend tels quels les clips du pack publié (voir `voix/pack.json`) et ne fabrique que les nouveaux.
Prérequis et modèles : `bash scripts/voix/installer.sh` les installe (sherpa-onnx 1.13, ffmpeg, modèles téléchargés depuis les
versions publiées de sherpa-onnx sur GitHub, empreintes vérifiées). Chaque clip est contrôlé par une reconnaissance vocale qui compare les sons attendus et
entendus ; un clip raté est refait, et ceux qui restent douteux sont listés dans `voix/rapport.json`.
La voix de Google ne se fabrique que dans une session Claude Code ouverte dans l'environnement « Archipel », et a son mode d'emploi :
[docs/voix-google.md](docs/voix-google.md). Ses mots mal dits se corrigent dans `voix/prononciation-google.json` ; `voix/prononciation.json` est celui de la
voix d'avant (`VOIX_MOTEUR=supertonic`), avec ses écritures des syllabes dites seules (« pu », « sue »…).

### Illustrations, imagier et vitrine (v2)

```sh
python3 scripts/illustration/fabriquer.py   # personnages et îles → public/illustrations/, src/illustrations.ts
python3 scripts/illustration/imagier.py     # imagier (base Fluent Emoji) → public/imagier/, src/imagier.ts
python3 tests/e2e/vitrine.py                # la vitrine (#vitrine), y compris hors ligne
```

Voir `scripts/illustration/LISEZMOI.md` (prérequis : numpy, opencv-python-headless, pillow, playwright).

Aucune dépendance d'exécution. Les illustrations de la v1 sont des formes vectorielles générées par `scripts/gen_art_ts.py`
(voir `scripts/archi_lib.py`) dans `src/art_static.ts` ; celles de la v2 sortent de l'atelier d'illustration (images WebP
embarquées, gardées hors ligne par le service worker).

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/core.ts` | Référentiel de compétences, modèle de l'enfant, escalier, planificateur (sans DOM, testé) |
| `src/content.ts` | Progression des sons, mots déchiffrables, phrases de Plume, défis hors écran |
| `src/flags.ts` | Drapeaux (dessins SVG), continents, projection de la carte |
| `src/host.ts` | Hôte commun des activités : consignes, indices, preuves, escalier, fin d'activité |
| `src/activities/volcan_art.ts` | Dessins du volcan : le volcan coupé en deux (parties touchables), éruption, volcans du monde |
| `src/activities/tri_art.ts`, `dechets_art.ts` | Dessins des poubelles et des déchets ; camion poubelle, éboueurs, centre de tri, usines, nouvelle vie |
| `src/activities/glisser.ts` | Plateau « glisser dans la bonne caisse » (au doigt ou en touchant), partagé par le grand tri et le centre de tri |
| `src/fete.ts` | Fêtes de réussite : message avec le prénom, scènes (feu d'artifice, ballons, voiture, fusée, pompiers, volcan), grande fête finale |
| `src/activities/` | Une activité par fichier, toutes sur le même contrat `ActivityModule` |
| `src/screens/` | Écrans de l'enfant (accueil, carte, coin calme, carnet, fin de séance, dessin, miroir, drapeau de mon île, histoires) et espace parent |
| `src/shapes.ts` | Formes planes et solides (SVG) |
| `src/drawings.ts` | Les dessins pas à pas (étapes, traits), la correction d'un trait (couverture, précision) et d'une étape entière (`suiteDuTrait` : ce qui est fait, ce qui s'efface, si c'est fini) |
| `src/traces.ts` | Modèles des capitales et des chiffres (traits, ordre, sens), correction d'un tracé, lecture d'un chiffre écrit sans modèle (sans DOM, testé) |
| `src/doigt.ts` | Brique « doigt » : une surface suit un seul doigt (points, temps, taille du contact), la paume écartée |
| `src/screens/planche.ts`, `essai_trace.ts` | Planche de tracé (modèle, guide, démonstration) ; page cachée de l'essai du tracé (`#essai-trace`) |
| `src/activities/trace_commun.ts` | Le tracé dans une activité : démonstration, retours au fil des traits, essais, aides de Plume |
| `src/activities/ecrire.ts`, `chiffres.ts` | J'écris avec Mona (capitales, prénom, trois écritures, cursive, mots) ; les chiffres de Basile |
| `src/activities/sons.ts`, `src/sons.ts` | Les sons de Mona ; mots repères, mots à composer et suivi son par son (sans DOM, testé) |
| `src/carte.ts` | la carte à huit îles : la place de chaque île en paysage et en portrait, son hôte, son nom |
| `src/corps.ts`, `src/activities/corps.ts`, `corps_scene.ts` | Mon corps : parties, sens, organes (sans DOM, testé) ; les exercices ; les dessins, le pantin, la pomme, la gym |
| `src/espace.ts`, `src/activities/espace.ts`, `espace_scene.ts` | Le voyage dans l'espace : planètes, ciel, questions, places et tailles des astres (sans DOM, testé) ; les exercices ; les scènes, la visite, le compte à rebours |
| `src/temps.ts`, `src/activities/horloge.ts`, `horloge_scene.ts` | L'horloge de Nova : l'heure en mots et en chiffres, les heures demandées et leurs leurres (sans DOM, testé) ; les exercices ; l'horloge et le réveil à régler, le tour d'aiguille, la découverte, le coucou |
| `src/calendrier.ts`, `src/activities/calendrier.ts`, `calendrier_scene.ts` | Le calendrier de Nova : moments, saisons, jours, mois, date du jour (sans DOM, testé) ; les exercices ; le train, l'arbre et la roue, la page du mois |
| `src/miroir.ts`, `src/miroir_formes.ts`, `src/activities/miroir.ts`, `miroir_scene.ts` | Le miroir de Kiki : moitiés, reflets, figures sur des points, l'erreur classique reconnue (sans DOM, testé) ; les bords des images, générés par l'atelier ; les exercices ; la planche, le pli de la feuille, les scènes |
| `src/orchestre.ts`, `src/activities/orchestre.ts`, `orchestre_scene.ts` | L'orchestre de Kiki : les 45 instruments, leurs gestes, leurs familles, ce qui se confond à l'œil ou à l'oreille (sans DOM, testé) ; les exercices ; le kiosque, la parade, le concert |
| `src/musique.ts` | Un son d'instrument écrit dans une phrase (« Écoute. ♪violon♪ Quel instrument joue ? ») : la voix et le son, dans l'ordre (sans DOM, testé) |
| `public/musique/` | Les sons des instruments, leurs parties de « Frère Jacques », et la source de chacun (`SOURCES.json`) |
| `src/cassetetes.ts`, `src/activities/cassetetes.ts`, `cassetetes_scene.ts` | Les casse-têtes de Rico : les choses et leurs familles, ce qui va ensemble, les poids, les grilles et les enquêtes à une seule solution (sans DOM, testé) ; les exercices ; l'étagère, la balance, la grille, les fiches d'indices, la tour, le coffre |
| `src/defis.ts`, `src/activities/defis.ts`, `defis_scene.ts` | Les défis de Basile : les paniers, les façons de faire un nombre, les petites histoires (sans DOM, testé) ; les exercices ; la maison, les assiettes, la cueillette |
| `src/metiers.ts`, `src/activities/metiers.ts`, `metiers_scene.ts`, `metiers_art.ts` | Les métiers d'Octave : les métiers, leurs outils, leurs lieux, les histoires à ranger, les secours, et ce qui se défend (sans DOM, testé) ; les exercices ; les cartes, la frise, le téléphone pour de faux, les chapeaux ; les dessins |
| `src/activities/poser.ts` | Poser une pièce à sa place : glisser au doigt, ou toucher la pièce puis la place |
| `src/activities/etats.ts` | L'état d'un exercice à l'écran et les gestes d'aide sur des cartes, communs à l'horloge, au calendrier, au miroir, à l'orchestre, aux casse-têtes et aux métiers |
| `src/zones.ts` | les zones à toucher d'un dessin : quelle partie le doigt a voulue (sans DOM, testé) |
| `src/activities/voix_haute.ts` | Répondre tout haut : le silence, les réponses qui parlent, « Dit tout seul » (les sons de Mona, Mon corps, l'espace, l'horloge) |
| `src/parcours.ts` | « Premiers pas » : activités, niveaux, nombre de réponses, durée de séance (sans DOM, testé) |
| `src/stories.ts` | Histoires sur mesure : demande à Claude, lecture de la réponse, repérage des mots difficiles |
| `src/services.ts` | Stockage local, voix (pack de voix naturelle, synthèse de l'appareil en secours), sons synthétisés, sons des instruments et concert |
| `src/voix.ts` | Voix naturelle, partie texte (sans DOM, testée) : mots et clés, prénom retiré, plan de lecture en clips, débit |
| `scripts/voix/` | Inventaire des phrases, liste des clips, génération et contrôle du pack de voix ; l'essai de la voix de Google (`docs/voix-google.md`) |
| `public/voix/` | Le pack de voix publié : index et paquets audio (noms à empreinte) |
| `src/design/` | Système de design de la v2 : jetons (couleurs, textes, espacements, ombres, mouvements) et composants album |
| `src/iles.ts` | Écrans d'île extensibles : quartiers, six emplacements, lieux et étiquettes |
| `src/illustrations.ts`, `src/imagier.ts` | Catalogues générés par l'atelier d'illustration (ne pas modifier à la main) |
| `src/vitrine.ts` | Vitrine cachée (`#vitrine`) pour juger le système de design sur l'iPad |
| `scripts/illustration/` | Atelier d'illustration : moteur, personnages, décors, îles, imagier |
| `public/illustrations/`, `public/imagier/`, `public/polices/` | Images et polices embarquées (licences jointes) |

Ajouter une activité : créer un module qui implémente `ActivityModule` (générer, afficher, indices, gommette, astuce parent), déclarer ses compétences dans `core.ts`, l'associer à son île dans `src/activities/index.ts`, puis lui donner son lieu sur l'île : dans `src/iles.ts`, ou dans l'atelier d'illustration si l'île est déjà dessinée (voir `scripts/illustration/LISEZMOI.md`). Les tests vérifient que chaque activité a son lieu.

## Publication

Chaque envoi sur `v1` ou `v2` lance `.github/workflows/verifier.yml` (« Vérifier ») : tests, types, construction, et
contrôle que `dist/` committé est à jour. Quand il réussit, le workflow « Publier Archipel » de la branche `main`
(`.github/workflows/publier.yml`) construit les deux branches, les assemble (`scripts/assembler.sh` : la v1 à la racine,
la v2 dans `v2/`) et publie le tout sur GitHub Pages : https://musshadow.github.io/archipel/ et …/archipel/v2/.
`tests/cohabitation.py` (sur `main`) vérifie que les deux applis assemblées vivent côte à côte, en ligne comme hors ligne.
GitHub Pages est gratuit pour un dépôt public. Le site publié est public, mais il ne contient que le code : les données
de l'enfant restent sur l'iPad.

L'appli est installable (manifeste, icône) et fonctionne hors ligne grâce à un service worker (`src/sw.js`),
vérifié par `python3 tests/e2e/offline.py`.

## Sur l'iPad

Le mode d'emploi complet (installation d'Archipel 2 sur l'écran d'accueil, reprise des progrès de la première version, Accès guidé, sauvegarde, premier essai avec l'enfant) est dans le document « Archipel sur l'iPad — mode d'emploi ».

- Plume parle avec la voix naturelle dès que le pack est téléchargé (la première fois, quelques minutes en Wi-Fi,
  appli ouverte) ; avant, et pour les histoires sur mesure, c'est la voix française de base de l'iPad (Safari ne donne
  pas accès aux voix téléchargées ni à celles de Siri). Le réglage « Voix de Plume » de l'espace parent permet de
  revenir à la voix de l'iPad.
- Sur iPad, Safari range le son des pages parmi les sons d'ambiance : sans précaution, la voix naturelle (Web Audio)
  se tait en mode silencieux, alors que la voix de l'iPad continue, et le contexte audio peut rester « interrompu ».
  L'appli déclare donc une lecture « playback » (`navigator.audioSession`), relance le son à chaque contact (fin
  d'appui ou clic, seuls gestes acceptés par Safari) et, si le moteur audio ne répond pas, lit les mêmes clips avec le
  lecteur audio HTML avant de passer à la voix de l'iPad. Le bouton « Écouter Plume » (espace parent › Réglages) dit
  par où la phrase est passée.
- Le mode « Accès guidé » de l'iPad (Réglages › Accessibilité) permet de verrouiller l'appareil sur l'application pendant la séance.

## Licences et crédits

- **Voix de Plume** : clips générés avec *Google Cloud Text-to-Speech*, voix Chirp 3 HD « Sulafat ». L'espace parent précise que c'est une voix de
  synthèse. **Ces clips ne sont pas libres de droits** : ils sont faits pour cette appli, et les [conditions de Google
  Cloud](https://cloud.google.com/terms/service-terms) (article 17) interdisent de s'en servir pour créer ou améliorer un modèle semblable aux siens,
  ou pour un produit concurrent de ses services. Jusqu'en décembre 2026, la voix
  était *Supertonic 3* © Supertone Inc. (style F1), sous licence [OpenRAIL-M](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE).
- **Sons des lettres** (« Les sons de Mona ») : extraits de *The SIWIS French Speech Synthesis Database* (Pierre-Edouard
  Honnet, Alexandros Lazaridis, Philip N. Garner, Junichi Yamagishi, 2017, https://datashare.ed.ac.uk/handle/10283/2353),
  sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) ; modifiés : un court extrait de chaque
  enregistrement, tenu ou coupé court, hauteur et volume ajustés. La source de chacun est dans `voix/sons/SOURCES.json`.
- **Instruments** (« L'orchestre de Kiki ») : *Versilian Community Sample Library* et *VSCO 2 Community Edition* (Versilian
  Studios et contributeurs, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr)) ; *FluidR3 GM* de Frank Wen,
  dans [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts), sous licence
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/deed.fr). Modifiés : des notes choisies, assemblées en courtes phrases,
  volume ajusté. La source de chacun est dans `public/musique/SOURCES.json` ; l'espace parent les cite aussi.
- Génération : [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0). Contrôle des clips, outils non
  distribués : *Parakeet TDT 0.6B v3* (NVIDIA, CC-BY-4.0) et eSpeak NG (GPL-3.0).
- Voix écartées après essai : Kokoro v1.0 (« ff_siwis ») et Piper (« siwis », « upmc »), moins nettes en français.
- **Polices** : Andika (SIL International), Baloo 2 (The Baloo 2 Project Authors) et Inter (The Inter Project Authors),
  sous licence SIL Open Font License 1.1, jointe dans `public/polices/`.
- **Imagier** : dérivé de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) © Microsoft Corporation, licence MIT
  (jointe dans `public/imagier/`), restylé par l'atelier d'illustration.
