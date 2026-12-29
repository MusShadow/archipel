# Guide des personnages d'Archipel 2

Plume et les hôtes des îles, redessinés pour la v2 dans la finition album (voir `identite-visuelle.md`). Ce sont les mêmes personnages que dans la v1, avec les mêmes noms et les mêmes signes : on les améliore, on ne les remplace pas. Une seule est nouvelle : Nova la chouette, arrivée avec l'île du Ciel (livraison 6, lot 3). Ce guide sert de cahier des charges pour toute nouvelle pose, toute nouvelle expression, ou un illustrateur de métier un jour.

Les dessins sont fabriqués par l'atelier : `scripts/illustration/personnages.py` pour Plume et Basile, `scripts/illustration/hotes.py` pour les autres. Ils sont rendus dans `public/illustrations/personnages/` et catalogués dans `src/illustrations.ts`.

![La famille d'Archipel](captures/apres-2-famille.webp)

## Règles communes

- **Une seule silhouette**, souple et fusionnée (corps et tête d'un seul tenant), la lumière en haut à gauche, la texture gouache, un trait coloré. Jamais de formes simples empilées.
- **Grands yeux** blancs à pupille sombre, avec deux reflets ; **joues roses** ; bouche simple.
- **Les signes ne bougent pas** : couleur du corps, accessoire, détail distinctif. Un enfant de 4 ans doit reconnaître chaque personnage de loin et en silhouette.
- **Chacun porte ou rappelle la couleur de son île** sans en être recouvert : le tablier bleu de Basile, le foulard violet de Rico.
- **En entier**, debout sur une ombre de contact, sauf Plume et Mona qui flottent.
- **Jamais méchant, jamais moqueur.** Après un essai raté, l'hôte prend l'expression « doux » : il encourage, il ne gronde pas.
- **Le personnage-guide est l'élément le plus calme de l'écran** : gestes lents, respiration lente, pas de sautillement continu.

## Les expressions

Communes à tous (`EXPRESSIONS` dans `personnages.py`) :

| Expression | Yeux | Bouche | Sourcils | Quand |
|---|---|---|---|---|
| content | ouverts | sourire | au repos | par défaut, accueil, consigne |
| rieur | en arc fermé | grande ouverte, langue | un peu levés | réussite, fête |
| surpris | grands ronds, pupille petite | petit « o » | très levés | découverte, surprise du décor |
| pensif | regardent en l'air | moue de côté | un peu froncés | indice, « réfléchissons » |
| doux | souriants (paupière du bas qui remonte) | petit sourire | bouts intérieurs relevés | après un essai : encourager |

Chaque hôte existe aussi en **salut** (content, un bras, une nageoire ou une patte levée).

### Respirer et cligner des yeux (livraison 4)

Une expression de plus, **cligne** : le visage de « content », les yeux fermés (le trait des yeux fermés du coin calme), le sourire habituel. Elle n'est jamais montrée seule : l'appli la pose par-dessus l'image du personnage le temps d'un clignement (environ 140 ms toutes les 5,6 s), sur son île comme dans les activités. L'atelier ne la rend que pour les six hôtes qui accueillent l'enfant dans une activité (Basile, Mona, Rico, Octave, Pico, Nova : `HOTES_ACTIVITE`) ; Bip et Kiki n'en ont pas besoin. Pour l'hôte déjà posé dans le décor d'une île, `fabriquer.py` rend la même image avec l'expression forcée (`FORCER_EXPR`) : les deux se superposent exactement. Basile, dans son étal, a seulement son visage aux yeux fermés.

Les hôtes respirent : une très légère montée, lente (3,2 s), qui part des pieds. Après une réussite, l'hôte fait **un** petit saut (plus deux), et se penche à peine après un essai. Sur son île, on peut le toucher : il sautille, sans rien ouvrir. Plume reste l'élément le plus calme de l'écran : tout ce qui bouge en continu va moins vite que son aile ; Basile salue une seule fois, à l'arrivée sur son île.

### Les émotions du théâtre de Pico (livraison 3)

Quatre expressions de plus, dessinées sur tous les personnages du théâtre (Basile, Mona, Rico, Octave, Kiki, Pico, Plume), seulement pour leurs **portraits** (`visages.py`) :

| Émotion | Yeux | Bouche | Sourcils | Ce que dit l'indice |
|---|---|---|---|---|
| triste | regardent en bas, paupière un peu basse, une larme | coins en bas | bouts intérieurs très relevés | « la bouche vers le bas, et parfois une larme » |
| colère | paupière basse | ouverte, les dents serrées | très froncés, bas vers le nez | « les sourcils froncés, et de la fumée lui sort de la tête » |
| peur | grands ouverts, toute petite pupille | ondulée, large, qui tremble | hauts et inquiets | « les yeux grands ouverts, la bouche qui tremble, et une goutte de sueur » |
| déçu | paupière lourde, regardent en bas | petite moue | un peu relevés au milieu | « regarde vers le bas » |

La joie est l'expression **rieur**, la surprise **surpris** (la bouche en grand O ; Plume ouvre le bec pour la surprise, pas pour la peur).

**Lisibles à la taille de la carte (relecture de la livraison 3).** Pour le théâtre, le portrait est cadré serré sur ce qui change d'une émotion à l'autre (`SERRE` dans `visages.py`), et porte les signes des livres d'images : la goutte de sueur de la peur, la fumée qui sort de la tête en colère, les petits traits qui jaillissent de la surprise. L'atelier mesure, à 140 px, la part du médaillon qui change d'une émotion à l'autre (`visages-ecarts.json`) ; un test exige au moins 5 % pour chaque paire qu'un même exercice peut montrer (avant : 0,9 % entre la peur et la surprise de Pico). Plume et Kiki, qui n'ont pas de sourcils d'habitude, en reçoivent un pour ces quatre émotions seulement (sinon on ne lit pas la colère ni l'inquiétude). Ces visages servent au théâtre de Pico, où l'enfant reconnaît une émotion : ce ne sont pas des réactions de l'hôte face à l'enfant, qui reste toujours bienveillant.

### Les portraits (livraison 3)

Chaque personnage a un portrait : la tête et le haut des épaules, cadrés pareil pour tous dans un carré de 160 (`visages.py`), en sept versions (content et les six émotions). L'appli le pose dans un rond, sur la teinte du personnage : c'est le **médaillon** de toutes les activités (qui parle, qui joue), à la place des visages simples de la v1.

Le coin calme a son Pico à part (`calme.py`) : assis, les yeux fermés et un petit sourire (expression **calme**), puis les yeux ouverts quand l'enfant a fini de respirer.

## Plume, le colibri voyageur : guide de l'enfant

![Plume](../../public/illustrations/personnages/plume-salut.webp)

- **Île** : Port des Voyages, turquoise `#1FA9B5`. Plume accompagne l'enfant partout, sur toutes les îles.
- **Signes à garder** :
  - corps turquoise et ventre clair (`#C4F0EA`) ;
  - **écharpe corail** (`#FF7F50`) dont les pans flottent ;
  - **joue framboise** ;
  - **long bec sombre et fin** ;
  - grand œil.
- **Silhouette** : fine d'aventurière, des plumes (et non des triangles) : quatre rémiges par aile, trois plumes de queue au bout plus sombre.
- **Poses** (`plume-<pose>.webp`) :
  - `vol` : en vol ;
  - `salut` : l'aile arrière levée ;
  - `montre` : l'aile avant pointe un lieu ;
  - `pense` : l'aile repliée, l'œil en l'air ;
  - `fete` : ailes hautes, bec ouvert.
- **Expressions en vol** : `plume-vol-rieur`, `-surpris`, `-pensif`, `-doux`.
- **En pièces pour l'animer** :
  - `plume-piece-aile-ar`, `plume-piece-corps`, `plume-piece-aile-av` sont alignées dans le même cadre ;
  - chaque aile pivote autour de l'épaule (`pivot` dans le catalogue) ;
  - battement lent et souple : 1,1 s par aller, de +3° à −16°, avec un léger flottement du corps.
- **Caractère** : curieuse, chaleureuse, jamais pressée. Elle parle à l'enfant (elle le tutoie), conseille une activité et ne la lui impose jamais.
- **Elle** : dans les textes, Plume est au féminin (« Plume a faim : que va-t-elle choisir ? »).
- **Non-copie** : un autre colibri existe dans une appli de référence. Plume s'en distingue par sa silhouette fine, son écharpe corail et sa palette turquoise, à garder telles quelles.

## Basile, le castor du marché : île des Nombres

![Basile](../../public/illustrations/personnages/basile-salut.webp)

- **Couleur de l'île** : bleu `#3D8BEA`.
- **Signes à garder** :
  - fourrure brune (`#A9703F`), ventre clair ;
  - **deux grandes dents blanches** ;
  - truffe sombre, oreilles rondes ;
  - **tablier bleu à poche** ;
  - queue plate quadrillée.
- **Lieux** : le marché (derrière son étal), les nénuphars, le partage du goûter, les chiffres (son ardoise de trottoir), les défis (la petite maison à trois étages).
- **Caractère** : commerçant jovial et patient, il compte avec l'enfant. Il adore ronger des branches et n'aime pas le chocolat.
- **Il.**

## Mona, la baleine qui chante : île des Mots

![Mona](../../public/illustrations/personnages/mona-salut.webp)

- **Couleur de l'île** : corail `#FF7F50`.
- **Signes à garder** :
  - **baleine bleue** (`#4E7FB0`) au **ventre clair rayé** ;
  - **jet d'eau** qui s'ouvre en fontaine au-dessus de la tête ;
  - grand sourire le long de la mâchoire ;
  - joue rose.
- **Silhouette** : un haricot, grosse tête ronde à droite ; la queue en V se relève. Pour saluer, elle lève sa nageoire.
- **Lieux** : les sons, les chants, l'atelier des syllabes, lis et trouve, j'écris avec Mona, mes histoires.
- **Caractère** : douce et musicale, elle chante les sons et les syllabes. Elle adore quand il pleut sur la mer.
- **Elle.**

## Rico, le raton laveur détective : île des Énigmes

![Rico](../../public/illustrations/personnages/rico-salut.webp)

- **Couleur de l'île** : violet `#8C6BE0`.
- **Signes à garder** :
  - fourrure grise (`#9AA0B4`), ventre et museau clairs ;
  - **masque sombre** sur les yeux et sourcils blancs au-dessus ;
  - **oreilles pointues** à l'intérieur sombre ;
  - **queue touffue à anneaux** ;
  - mains sombres.
- **Ajout v2** : un **foulard violet à pois**, la couleur de son île.
- **Lieux** : les formes, les motifs, le chemin de Bip avec son robot, et les casse-têtes, au pied de sa tour.
- **Ses cousins** (casse-têtes, livraison 6, lot 6) : des ratons laveurs qui lui ressemblent, sans son foulard. Chacun a une écharpe rouge, bleue ou jaune, et parfois un chapeau, des lunettes, une fleur : ce sont ces détails que disent les indices.
- **Caractère** : malin, observateur, adore les énigmes. Il n'aime pas du tout les bananes.
- **Il.**

## Bip, le petit robot de Rico : île des Énigmes

![Bip](../../public/illustrations/personnages/bip-salut.webp)

- **Signes à garder** :
  - corps violet arrondi ;
  - **écran clair** où s'affichent ses yeux et sa bouche ;
  - **antenne à boule jaune** ;
  - deux roues sombres.
- **Ajout v2** : trois boutons de couleur.
- **Expressions sur l'écran** : yeux ovales, en arc pour rire et pour la douceur, ronds quand il est surpris.
- **Rôle** : il obéit aux flèches que l'enfant programme ; quand il se trompe de chemin, c'est un « bug » à trouver, jamais une faute de l'enfant.
- **Il.**

## Octave, la pieuvre savante : île des Découvertes

![Octave](../../public/illustrations/personnages/octave-salut.webp)

- **Couleur de l'île** : vert `#34B37A`.
- **Signes à garder** :
  - pieuvre verte (`#34B37A`) à la **tête en bulbe** tachetée ;
  - **lunettes rondes** à monture sombre et verres bleutés ;
  - **tentacules qui s'enroulent**, ventouses claires.
- **Pour saluer**, il lève un tentacule.
- **Lieux** : flotte ou coule, la goutte, le volcan, le grand tri, le voyage des déchets, les métiers (un portemanteau et ses chapeaux). C'est l'île la plus chargée : ses six places sont prises, une activité de plus la ferait passer en quartiers.
- **Ses chapeaux** (livraison 6, lot 7) : à la fin des métiers, il essaie les chapeaux un par un ; le chapeau se pose sur sa tête en bulbe, ses lunettes restent visibles.
- **Les gens des métiers** (livraison 6, lot 7) : trente-trois métiers, chacun en femme et en homme, dans la silhouette de l'enfant de « Mon corps » (grande tête, corps court). Autant de femmes que d'hommes, des peaux, des cheveux et des âges différents. Ils ne parlent pas et n'ont pas de nom : on dit « la boulangère », « le pompier ».
- **Caractère** : savant enthousiaste, il explique le monde avec des expériences. Il collectionne les coquillages.
- **Il.**

## Kiki, l'artiste caméléon : île de l'Atelier

![Kiki](../../public/illustrations/personnages/kiki-salut.webp)

- **Couleur de l'île** : jaune `#FFC145`.
- **Signes à garder** :
  - caméléon vert (`#7CC36B`), ventre clair, crête sur le dos ;
  - **grand œil en tourelle** cerclé de vert sombre ;
  - **queue en spirale** ;
  - **béret rose** posé de travers ;
  - **taches de peinture jaune** sur la joue.
- **Pose** : de profil sur sa branche, tournée vers la droite. Pour saluer, elle lève une patte.
- **Lieux** : dessine pas à pas, le miroir, l'orchestre (son kiosque à musique).
- **Caractère** : artiste rêveuse et joyeuse. Elle préfère les trains aux nounours.
- **Elle.**

## Pico, le hérisson au grand cœur : île du Cœur

![Pico](../../public/illustrations/personnages/pico-salut.webp)

- **Couleur de l'île** : rose `#E85D9A`.
- **Signes à garder** :
  - **manteau de piquants bruns** (`#8A5A3B`) autour de la tête et du dos ;
  - visage et ventre crème ;
  - **joues roses** ;
  - truffe sombre, petites oreilles rondes.
- **Lieux** : le théâtre de Pico, mon corps, le coin calme (respirer avec lui).
- **Caractère** : sensible et rassurant. Il parle des émotions et aide à se calmer. Il adore les vers de terre, et il a parfois peur du noir.
- **Il.**
- **Dans le coin calme**, il doit apparaître en entier, avec une respiration lente : jamais réduit à sa tête.

## Nova, la chouette aviatrice : île du Ciel

![Nova](../../public/illustrations/personnages/nova-salut.webp)

- **Couleur de l'île** : bleu nuit `#4457B8`.
- **Signes à garder** :
  - plumage bleu nuit **semé de petits points clairs**, comme un ciel étoilé ;
  - **lunettes d'aviateur** en cuivre, relevées sur le front, sangle de cuir ;
  - grand masque crème en forme de cœur, **yeux cerclés d'or** ;
  - petite **étoile d'or** sur le ventre clair ;
  - joues roses, bec et pattes jaunes.
- **Silhouette** : un œuf debout, la tête et le corps d'un seul tenant ; deux ailes en feuille le long du corps. Pour saluer, elle lève une aile.
- **Lieux** : la fusée du voyage dans l'espace ; la tour de l'horloge, contre l'observatoire ; le grand arbre aux quatre saisons, avec sa page de calendrier. La lunette attend son activité.
- **Dans la tour**, à la fin d'une partie d'horloge, elle sort de sa petite porte à chaque coup, comme un coucou : on ne voit que sa tête et ses ailes (`temps/nova-coucou`).
- **Caractère** : curieuse et posée, elle vit la nuit et raconte le ciel en une phrase simple. Elle rappelle toujours qu'on ne regarde jamais le Soleil en face.
- **Elle.**

## La grenouille des nénuphars

Petit personnage de l'île des Nombres : elle saute de nénuphar en nénuphar avec l'enfant. Vert tendre, ventre clair, deux yeux en dôme, joues roses (`frog()` dans `personnages.py`). Dans l'activité (livraison 2), elle a deux poses, assise et en plein saut, et rit sur sa gommette (`activites.py`).

## Les compagnons de voyage

Chaque enfant a le sien (livraison 2) : un bébé animal, de face, coiffé d'un chapeau d'explorateur à la couleur de son profil. Il le représente à l'accueil, sur la carte et dans l'espace parent. Huit animaux, aucun n'est un hôte des îles : le petit renard, le petit lapin, l'ourson, le chaton, le petit panda, le lionceau, le petit pingouin et le petit éléphant (`accueil.py`). Même construction que les hôtes (grosse tête, yeux brillants, joues roses), toujours souriants : ils n'ont pas d'expressions, c'est l'enfant qui joue. Le chapeau est dessiné à part, une fois par couleur, et posé sur la tête de chaque animal (point « chapeau », largeur, inclinaison).

## Ajouter une pose ou une expression

1. Dessiner la variante dans la fonction du personnage (paramètre `expr`, `salut`, ou une nouvelle pose), dans le même repère.
2. L'ajouter à la liste de `fabriquer.py`, puis relancer `python3 scripts/illustration/fabriquer.py personnages`.
3. Vérifier sur la vitrine, puis la faire valider sur une planche (avec l'enfant si possible).

Ce qu'il ne faut jamais faire :

- changer une couleur de corps ou retirer un signe ;
- donner un air fâché ou moqueur à un hôte face à l'enfant ;
- faire bouger le guide plus vite que le décor.
