# La voix de Plume avec Google Cloud : mode d'emploi

> **Au 31 décembre 2026 : la voix est choisie, le pack est fabriqué, il attend l'oreille du propriétaire.** Deux écoutes à l'aveugle, et deux fois la même
> préférée : **Chirp 3 HD Sulafat**, débit 0,96. Le pack (14 558 clips, 540 491 caractères) a passé tous les contrôles, et 527 clips ont été redits. La voix de
> l'appli reste Supertonic (décision D4) tant qu'il n'est pas écouté, corrigé et publié avec son accord (étape 3).
> En attendant, les clips sont à l'abri sur la branche `voix-google-en-cours` : `generer.py --envoyer` les reprend et assemble le même pack, octet pour
> octet, sans rien redemander à Google (vérifié sur une copie neuve). Sa page d'écoute est un document privé de son compte claude.ai, « La nouvelle voix
> de Plume » ; à côté d'elle, `outils.json` garde les scripts qui l'ont faite et ceux qui écrivent les documents du jour où la voix change (`docs/finir.py`).
> L'étude (compte, tarifs, licence, risques) et ses réponses sont dans un document privé du compte claude.ai du propriétaire :
> https://claude.ai/artifact/RWRtHWfkZ21cBoHmnLcYfR

La voix est fabriquée à l'avance, puis embarquée comme aujourd'hui : l'appli n'appelle jamais Google. Ce qui change, c'est seulement le
moteur de `generer.py`. La fabrication se fait dans une **session Claude Code ouverte dans l'environnement « Archipel »** : la clé de
Google y est ajoutée aux requêtes après leur départ, sans que la session la voie. Partout ailleurs, Google répond « accès refusé ».

## Ce que le propriétaire a décidé (30 décembre 2026)

- **0 €** : seulement le gratuit de chaque mois. Ni le crédit d'essai, ni un centime facturé.
- La voix ne change que si elle le convainc à l'écoute, à l'aveugle. D'ici là, Supertonic reste.
- **Chirp 3 HD Sulafat est choisie**, après deux écoutes. Les conditions de Google interdisent son IA générative dans une appli que des mineurs
  utilisent, et ne disent pas si un son fabriqué à l'avance est concerné : la question reste à poser à Google. Si l'usage de l'appli change, revoir ce
  point avec lui d'abord.
- Tout le pack d'un coup, une seule voix, dans un seul mois gratuit. Des voix de femme au banc.
- La génération se lance depuis la session, sans étape manuelle à chaque lot, avec une clé limitée à l'API Text-to-Speech.
- Après les 90 jours d'essai du compte Google : passer en payant, avec le plafond du script, les quotas abaissés, et la facturation
  débranchée entre deux générations. Pas de coupure automatique : elle agit trop tard.

**Chaque étape attend son accord** : le banc, puis le choix de la voix, puis la génération du pack. Son message qui demande le banc vaut accord
pour le banc, jamais pour la suite.

## Les règles

1. **Google ne s'appelle que par ces scripts**, jamais à la main (`curl`…) : eux seuls comptent les caractères.
2. **Jamais de clé** dans le dépôt, un commit ou la conversation. Ne jamais la demander au propriétaire. Si une clé apparaît quelque part, le
   lui dire tout de suite : il la supprime dans la console de Google et en crée une autre.
3. **Seules les phrases de `voix/clips.json` partent**, mot pour mot : le script refuse le reste. Aucun prénom n'y est jamais.
4. **Ne pas assouplir un garde-fou** (`PART`, `GRATUIT`, le compteur, l'essai à blanc) sans son accord.
5. **Ne jamais effacer, fusionner ni modifier la branche `compteur-google`** : c'est le compteur. Seuls les scripts y écrivent.
6. Une seule session à la fois. Deux ne peuvent pas dépasser le gratuit, mais elles feraient le travail deux fois.

Ce qui tient le 0 €, dans `scripts/voix/` :

| Protection | Où |
| --- | --- |
| Rien ne part sans `--envoyer` : sans option, tout est un essai à blanc | `voix_google.py` |
| 90 % du gratuit au plus, par famille de voix et par mois : 900 000 caractères pour Chirp 3 HD, Neural2 et Studio, 3 600 000 pour WaveNet et Standard ensemble | `compteur.py` |
| Chaque appel est compté avant de partir : balises, échecs et reprises compris | `compteur.py` |
| Rien ne part non plus sans une tranche déjà réservée sur GitHub (20 000 caractères à la fois). GitHub n'accepte qu'une écriture à la fois : deux sessions ne prennent jamais la même place | `compteur.py`, `branche.py` |
| Le compteur a sa propre branche, `compteur-google`, à l'écart du code : annuler un pack ou revenir en arrière avec git ne le fait pas reculer | `branche.py` |
| Un compteur absent ou abîmé, ou GitHub injoignable, arrête tout | `compteur.py` |
| Les familles sans gratuit connu sont refusées | `compteur.py` |
| Rien ne part la veille ni le jour où le mois change chez Google (heure du Pacifique). À Paris : du dernier jour du mois à 9 h jusqu'au 2 à 9 h | `compteur.py` |
| Une seule série à la fois, de 9 minutes, à 90 appels par minute, sur une machine à l'heure | `voix_google.py` |

Chez Google, en plus, une fois réglés par le propriétaire : le compte d'essai ne facture rien, les quotas sont abaissés à 100 requêtes par minute,
et une alerte de budget prévient.

## Préparer

**Le propriétaire, une seule fois** : les huit étapes de l'étude (partie a). À la fin, l'environnement « Archipel » de claude.ai/code a un
accès réseau « Limited » (« Allow package managers » coché) et un « Network secret » : site `texttospeech.googleapis.com`, en-tête
`X-Goog-Api-Key`, sans préfixe. Rien d'autre ne doit utiliser Text-to-Speech sur ce compte de facturation : le gratuit y est commun, et le
compteur ne verrait pas ces caractères.

**À chaque session** : l'ouvrir sur ce dépôt, branche `v2`, dans l'environnement « Archipel ». Pour le banc, ce message suffit :

> Lis docs/voix-google.md sur la branche v2, puis fais le contrôle et le banc d'écoute de la voix de Plume.

La session travaille directement sur `v2` :

```sh
git fetch origin v2 && git checkout -B v2 origin/v2
bash scripts/voix/installer.sh               # reconnaissance vocale, Supertonic, ffmpeg : 2 minutes la première fois
python3 scripts/voix/test_google.py && python3 scripts/voix/test_moteur.py   # les garde-fous tiennent-ils ici ? Deux minutes, avec un faux Google
python3 scripts/voix/voix_google.py controle # la clé marche-t-elle ? Gratuit : c'est la liste des voix
python3 scripts/voix/compteur.py             # ce qui est déjà compté ce mois-ci
```

Si le contrôle échoue, ne rien contourner. Les textes de Google cités ici sont ceux de ses API à clé en général, pas encore vus avec celle-ci :

| Ce qui s'affiche | Cause probable | Que faire |
| --- | --- | --- |
| « Google est injoignable d'ici » | la session n'est pas dans l'environnement « Archipel », ou le site du secret est mal écrit | ouvrir une session dans cet environnement ; sinon, faire vérifier le site par le propriétaire |
| « unregistered callers » (403) | la clé n'est pas jointe : nom d'en-tête | faire vérifier l'en-tête `X-Goog-Api-Key`, sans préfixe |
| « API key not valid » (400) | clé mal collée, ou supprimée | supprimer le secret et le refaire |
| « has not been used in project… or it is disabled » (403) | l'API n'est pas activée | l'activer dans la console |
| « are blocked » (403) | la clé est limitée à une autre API | corriger sa restriction |
| « API keys are not supported » (401) | Google n'accepte pas de clé ici | plan de rechange de l'étude : la clé d'un compte de service dans le même coffre, sinon GitHub Actions |
| « Google ne répond pas après 3 essais » | quota ou panne passagère | attendre quelques minutes, relancer la même commande |

## Étape 1 : le banc d'écoute

26 phrases, six voix de Google et la voix actuelle : 15 792 caractères au plus, sans les pannes passagères.

```sh
python3 scripts/voix/banc.py               # essai à blanc : rien ne part
python3 scripts/voix/banc.py --envoyer     # délai de 10 minutes ; code 3 : relancer la même commande, elle reprend
```

Le compteur se tient à jour tout seul sur GitHub : rien à réserver, rien à committer.

Puis publier `page.html` (son chemin s'affiche) en page **privée**, et donner au propriétaire le tableau de mesures avec le lien.

**À l'aveugle, pour de vrai.** Il voit ce que la session affiche : ne pas ouvrir `cle.json`, ne pas écrire quelle lettre est quelle voix, ne pas
commenter ce qui trahirait une famille (une voix qui se répète à l'identique, une balise refusée), ne pas lancer `compteur.py` (ce que chaque
famille a consommé en dit autant), avant son choix. Ensuite, `banc.py --cle` donne les noms, les débits, la régularité et l'effet de la
prononciation dictée. Ne rien committer du banc.

Dire avec le tableau :

- Les clips de la voix actuelle sont les meilleurs de trois essais, choisis par la même reconnaissance vocale ; ceux de Google sont au premier
  essai. Le tableau avantage donc la voix actuelle.
- Chaque voix est réglée au débit de la voix actuelle, et au même volume.
- La reconnaissance vocale devine (`docs/reprise-voix.md`) : le naturel et la netteté se jugent à l'oreille, pas dans le tableau.
- Selon la famille, sans nommer de lettre : le prix au-delà du gratuit (par million de caractères : 4 $ pour WaveNet, 16 $ pour Neural2, 30 $
  pour Chirp 3 HD, 160 $ pour Studio, le 30 décembre 2026) et la réserve de licence de Chirp 3 HD.

### La deuxième écoute

La première ne comparait que trois des quatorze voix de femme de Chirp 3 HD. `VOIX_TOUR=2` compare la préférée (`PREFEREE`, dans `banc.py`) aux onze
autres, sur douze phrases, surtout des syllabes : l'appli apprend à lire. Mêmes règles, même aveugle, un dossier à part (`banc-2`).
**Faite le 30 décembre** : Sulafat a eu un cœur chaque fois qu'elle a parlé (19 sons sur 19, « ba » en texte normal étant resté muet), devant Achernar.
Aucun mot n'a donc besoin d'une prononciation dictée avant le pack.

```sh
VOIX_TOUR=2 python3 scripts/voix/banc.py             # 13 363 caractères au plus, moins ce que la première écoute a déjà fait
VOIX_TOUR=2 python3 scripts/voix/banc.py --envoyer
VOIX_TOUR=2 python3 scripts/voix/banc.py --cle       # après son choix
```

- Sur cette page, chaque version d'une phrase a ses cœurs. Un mot aimé seulement avec sa prononciation dictée va dans
  `voix/prononciation-google.json` avant le pack.
- La préférée est redite quatre fois, pour mesurer si elle change. L'écran ne le montre pas : cela la trahirait.
- Un son muet est redemandé, dix prises au plus. La page écrit quelles voix n'ont toujours rien dit : toutes sont de la même famille, cela n'en
  trahit aucune.

**Avant l'étape 2, la facture.** Le propriétaire regarde Facturation › Rapports, chez Google, jusqu'à y voir les 26 000 caractères des deux écoutes :
cela peut prendre plus d'un jour, et un coût de 0,00 sans ces caractères ne prouve rien. Le coût doit être de 0,00 et le crédit d'essai intact.
Sinon, on s'arrête là. Le 30 décembre, il a choisi de lancer la fabrication sans attendre ce détail.

Si la machine de la session a été effacée avant son choix, rien n'est perdu : la page publiée contient la clé, illisible à l'œil nu. Enregistrer sa
source dans un fichier, puis `banc.py --cle=page.html`.

## Étape 2 : tout le pack

Seulement avec une voix choisie, et son accord. Environ 548 000 caractères, 812 000 au pire ; trois à quatre heures de session. Le débit est celui
que donne `banc.py --cle`.

D'abord, les mots que la voix choisie dit mal : leur prononciation dictée va dans `voix/prononciation-google.json`, en alphabet phonétique
(« œuf » vaut aussi pour « d'œuf » ; l'essai à blanc dit dans combien de clips chaque mot est dicté). Les corrections de
`voix/prononciation.json` sont celles de Supertonic : Google reçoit le texte normal, et elles ne servent plus qu'à savoir quels sons attendre. Puis :

```sh
# Sans rien devant : la voix de Plume (CHOISIE et DEBIT, dans generer.py). Une autre : VOIX_GOOGLE=fr-FR-… VOIX_DEBIT=…, les mêmes à chaque commande.
python3 scripts/voix/generer.py                       # essai à blanc
python3 scripts/voix/generer.py --envoyer             # délai de 10 minutes ; code 3 : relancer, jusqu'à « Pack de Google terminé » (une vingtaine de fois)
python3 scripts/voix/generer.py --ecoute              # une deuxième oreille écoute tout, sans rien demander à Google ; deux à la fois : VOIX_PART=0/2 et 1/2 devant
python3 scripts/voix/generer.py --reprise             # essai à blanc de la seconde chance : les clips encore mal entendus, mal écrits, ou à une drôle d'allure
python3 scripts/voix/generer.py --reprise --envoyer   # trois prises de plus pour ceux-là, et la meilleure des six reste ; code 3 : relancer
```

- **Chaque prise est jugée deux fois** : par la reconnaissance vocale, et à son rythme. Un quart trop rapide ou presque un tiers trop lente pour
  autant de sons et de pauses (`ALLURE`, `VITE`, `LENT`), ou coupée d'un blanc en pleine phrase (`BLANC`), elle est redemandée, trois prises au plus.
  Bien dite d'abord, au bon rythme ensuite.
- **La deuxième oreille** (`oreille.py`) écrit lettre à lettre ce qu'elle entend, là où la première devine : « tchat » pour « chat », que la première
  écrivait « chat ». Elle n'écrit pas les nombres, et se trompe un peu : une faute dans une phrase ne compte pas (sauf là où l'enfant fabrique des
  syllabes), deux la font redemander. Une syllabe seule, elle l'écoute après « Ça commence par : » : c'est elle qui a trouvé « lo » dit « L, O », et
  « bot » dit « botte ». Les mots qu'elle entend de travers presque à chaque fois sont listés à la fin de `--ecoute` : les faire entendre au
  propriétaire, et dicter ceux que la voix dit vraiment mal.
- **Le ronflement est enlevé** (`sans_grondement`), pour couper le silence au bon endroit.
- **Les phrases que le propriétaire refuse** : sa page d'écoute les donne (« - Le texte  [sa clé] »). Les mettre dans un fichier, une par ligne, puis
  `generer.py --refaire=liste.txt`, et `--envoyer` après son accord : une autre prise remplace celle qu'il a refusée, même si l'ordinateur préférait la
  première. Une fois sur quatre, Google redonne exactement le même son : l'outil le voit, et en demande un autre. Lui faire écouter les nouvelles.
- Si le pire ne tient pas dans ce qu'il reste du mois, il refuse de commencer.
- Enchaîner les séries : une session sans activité est mise en pause au bout de quelques minutes, et sa machine peut ensuite être effacée.
- **Avant un long arrêt en pleine génération** : `generer.py --abri` envoie les clips déjà faits sur la branche `voix-google-en-cours`. Pour
  reprendre, sur cette machine ou une autre : `--envoyer`, les clips reviennent tout seuls. Ces sons pèsent autant que le pack : seulement si
  c'est utile. Le propriétaire efface cette branche-là une fois le pack publié (surtout pas `compteur-google`). Un pack assemblé mais pas encore
  committé n'est à l'abri nulle part : `--abri` le met aussi. Un clip refait depuis y remplace l'ancien.
- Ensuite, comme pour un pack de Supertonic : `voix/rapport.json` (clips « à revoir »), `finales.py`, la couverture à 100 %, les tests
  (`PROJECT_CONTEXT.md`, 10.4).
- Le pack fera environ 105 Mo d'un coup, comme celui de Supertonic (estimé sur 3 842 phrases). Si l'envoi est refusé parce qu'il est trop gros, le
  faire en plusieurs commits, `[skip ci]` sauf le dernier. **Un seul pack complet dans l'historique** : le dépôt pèse déjà
  près de 800 Mo, et GitHub conseille 1 Go au plus pour un site publié. Écouter et corriger avant de committer.

## Étape 3 : le jour où la voix change

Fait : Google est le moteur par défaut (`VOIX_MOTEUR=supertonic` pour l'autre) ; les phrases témoins ; les tests et l'espace parent acceptent les deux
voix. Reste, dans le même commit que le pack et avec l'accord du propriétaire :

- le README (« Voix naturelle », « Licences et crédits ») : citer Google, et dire que ces clips ne sont pas libres de droits et ne doivent servir ni à
  créer un modèle semblable aux siens, ni à un produit concurrent (conditions de Google, §17) ;
- `PROJECT_CONTEXT.md` : D42 remplace D4 ; sections 2, 7 et 9. `docs/reprise-voix.md` ;
- iPad : il télécharge le pack une fois (103 Mo), à faire hors d'une séance de jeu.

## Étape 4 : les lots suivants

Une session dans l'environnement « Archipel », et rien de plus à faire pour le propriétaire. `inventaire.ts` et `clips.ts` comme d'habitude, puis
les mêmes commandes : `generer.py`, `--envoyer`, `--ecoute`, puis `--reprise --envoyer`. Les clips déjà publiés sont repris tels quels : un lot récent, c'est 3 000 à
57 000 caractères, donc une à trois séries. Vingt phrases du pack partent d'abord, une fois par mois : si leur timbre a changé, rien d'autre ne part.

## Quand le script dit non

Ne rien contourner : à part Google et GitHub, tout se passe sur la machine, et relancer la même commande reprend où on en était.

| Ce qui s'affiche | Que faire |
| --- | --- |
| « il faudrait… il en reste… ce mois-ci » | le gratuit du mois est trop entamé : le dire au propriétaire, et attendre le 2 du mois suivant |
| « Le mois de facturation change » | attendre le 2 à 9 h, heure de Paris |
| « GitHub ne répond pas ou refuse » | relancer dans quelques minutes. Si cela dure, montrer le message au propriétaire : sans GitHub, rien ne part |
| « La voix de Google a changé » | ne rien fabriquer : les nouveaux clips jureraient avec le pack. Le dire au propriétaire : choisir une voix, et refaire tout le pack |
| « Compteur pas à jour sur GitHub » | rien : la prochaine série s'en charge, et en attendant il compte trop |
| « Une autre série tourne déjà » | une commande arrêtée par son délai continue parfois en arrière-plan : attendre qu'elle finisse, puis relancer |
| « L'horloge de cette machine n'est pas à l'heure » | attendre quelques minutes, ou ouvrir une autre session |
| « Google refuse (400) », avec une phrase | relancer. Si la même revient, s'arrêter là et la montrer au propriétaire. (Une balise refusée n'arrête rien : le texte normal la remplace.) |
| « Le compteur a disparu de GitHub », « Compteur illisible » | quelqu'un a effacé ou modifié sa branche, et on ne sait plus ce qui est parti. `compteur.py recreer` en fait un neuf, où **ce mois-ci compte comme épuisé**. Le dire au propriétaire, et attendre le mois suivant |
| « C'est le journal de cette machine » | effacer le fichier qu'il nomme, puis relancer |

Si une machine est effacée en pleine série, sa tranche reste comptée en entier, 20 000 caractères au plus. Il n'y a rien à faire.

## Ce qu'on sait de la voix de Google

- **Chirp 3 HD ne dit souvent rien quand une syllabe est seule** : un souffle à la place de « ba », « an », « pu ! », « mo. » ou « vé ! », dans 28
  premières prises sur 70 en texte normal et 12 sur 70 en prononciation dictée (quatorze voix). Jamais ailleurs, « sept » et « cent » compris (0 sur
  212). Le pire est « an » : 11 voix sur 14 en texte normal. `generer.py` reconnaît ce souffle sur le son brut (`muet`), ne le garde jamais pour bon
  et le redemande ; s'il ne reste que cela, le clip est « à revoir ».
- Une syllabe, ou un mot d'un ou deux sons (« an », « os »), peut aussi être lu comme des lettres : `generer.py` essaie trois fois le texte normal, puis
  trois fois la prononciation dictée.
- L'alphabet phonétique que Google donne pour le français n'a ni le « y » de yaourt (`j`), ni le « ui » d'aiguille (`ɥ`), ni `w`, `ɲ` ou `ŋ`. Le `w` marche
  quand même : seul, « güiro » se disait « guiro » ; dicté, il se dit « gwiro » (mesuré sur le son). Son « g » est la lettre ordinaire, pas le `ɡ`
  phonétique : le script s'en charge.
- Des mots que la deuxième oreille écrit mal, mais que la voix dit bien : « plie » (« pis » une fois sur deux : le « l » y est très court, et le dicter n'y
  change rien), « sac à dos », « tee-shirt », « didgeridoo », « essaie », « tambour ».
- Chirp 3 HD : un utilisateur a signalé « c'est » lu « cé, est », et 28 % de nos clips ont une apostrophe.
- Chirp 3 HD change à chaque prise : ± 12 % de durée, à nombre de sons et de pauses égal (3 842 phrases). Un clip n'est fait qu'une fois, mais d'une phrase à
  l'autre le rythme change.
- À côté de Supertonic (débit 0,9), sur les mêmes phrases, Sulafat (débit 0,96) prend le même temps en tout, réparti autrement : 71 millièmes de seconde
  par son au lieu de 86, et des pauses plus longues (0,37 seconde pour une virgule au lieu de 0,19). Une phrase de moins d'une seconde dure 8 % de plus, une
  phrase de plus de quatre secondes 18 % de moins.
- **Un ronflement à 18 Hz sous tous les sons** (mesuré sur 1 800 prises), qu'aucune oreille n'entend, mais que l'ordinateur prenait pour de la voix : avec
  lui, une phrase sur trois commençait par un blanc de 0,2 à 0,7 seconde, et Plume aurait répondu en retard. `generer.py` l'enlève avant de couper : la voix
  part alors en un centième de seconde. Toute durée mesurée sans l'enlever est fausse.
- Avant une question, elle inspire parfois (4 fois sur 1 000), un souffle très faible puis un blanc : coupé aussi (`bords`).
- Elle retombe aussi, parfois, sur exactement le même son. `voix_google.py` ne croit donc une voix toujours pareille (et ne cesse de lui redemander un
  clip raté) qu'après dix phrases différentes redites à l'identique.
- Google change ses voix : le 27 janvier 2025, les voix françaises A à E sont devenues F et G. Les clips déjà faits ne bougent pas.
- Les sons des lettres restent les enregistrements SIWIS (D23).

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `scripts/voix/compteur.py` | le compteur ; lancé seul, le tableau du mois |
| `scripts/voix/branche.py` | lire et écrire une branche de GitHub sans toucher aux fichiers du projet |
| `scripts/voix/voix_google.py` | l'appel à Google, son cache, le débit, la prononciation dictée |
| `scripts/voix/generer.py` | le pack, avec l'un ou l'autre moteur |
| `scripts/voix/oreille.py` | la deuxième oreille du contrôle, qui ne devine pas les mots |
| `scripts/voix/sauvegarde.py` | les clips mis à l'abri (`generer.py --abri`) |
| `scripts/voix/temoins.py` | les phrases témoins : Google a-t-il changé sa voix depuis le pack ? |
| `scripts/voix/banc.py`, `banc.html` | le banc d'écoute et sa page ; `VOIX_TOUR=2`, la deuxième écoute |
| `scripts/voix/faux_google.py` | un faux Google, pour les tests et les répétitions |
| `scripts/voix/test_google.py` | les tests du compteur, de l'appel et de la sauvegarde, dont des centaines de séries tirées au hasard ; lancés aussi par `bun test` (`tests/voix_google.test.ts`) et par la CI |
| `scripts/voix/test_moteur.py` | les tests du moteur et du banc, de bout en bout ; il leur faut les outils de la voix, que la CI n'a pas |
| branche `compteur-google` | les caractères de chaque mois, un fichier par série, écrits seulement par `compteur.py` |
| `voix/prononciation-google.json` | les mots dont on dicte la prononciation à Google |

Répéter toute la chaîne avec de vraies voix, sans Google (compteur, cache et banc à part ; `generer.py` écrit dans `public/voix/` : le faire dans une
copie du dépôt) :

```sh
python3 scripts/voix/faux_google.py 8123 &
VOIX_GOOGLE_ESSAI=http://127.0.0.1:8123 python3 scripts/voix/banc.py --envoyer
```
