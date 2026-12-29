// Contenus : progression des sons, mots déchiffrables, phrases de Plume, défis hors écran.

// Ordre d'introduction des graphèmes (voyelles, consonnes qui se prolongent, puis occlusives et sons complexes).
export const GRAPHEME_ORDER = [
  "a", "i", "o", "u", "é", "l", "m", "r", "s", "p", "t", "f", "v", "n", "d",
  "ch", "j", "ou", "on", "e", "b", "c", "g", "an", "in", "oi",
];
export const READING_LEVELS = [
  { label: "Ne lit pas encore", k: 0 },
  { label: "Connaît des lettres", k: 5 },
  { label: "Lit des syllabes", k: 11 },
  { label: "Lit des mots courts", k: 15 },
  { label: "Lit des phrases", k: 21 },
];
export const knownSet = (k: number) => new Set(GRAPHEME_ORDER.slice(0, Math.max(0, Math.min(k, GRAPHEME_ORDER.length))));
export const decodable = (gp: readonly string[], known: Set<string>) => gp.every((g) => known.has(g));

// Syllabes CV sûres pour la synthèse vocale : consonnes continues et occlusives simples, voyelles a i o u é.
export const SYL_CONSONANTS = ["l", "m", "r", "s", "p", "t", "f", "v", "n", "d"];
export const SYL_VOWELS = ["a", "i", "o", "u", "é"];
// Prononciation : un homophone que la synthèse vocale lit correctement (« mo » → « mot »).
export const SAY_SYL: Record<string, string> = {
  ma: "ma", mi: "mie", mo: "mot", mu: "mu", "mé": "mes",
  la: "la", li: "lit", lo: "lot", lu: "lu", "lé": "les",
  ra: "rat", ri: "riz", ro: "rot", ru: "rue", "ré": "ré",
  sa: "sa", si: "si", so: "seau", su: "su", "sé": "ces",
  pa: "pas", pi: "pie", po: "pot", pu: "pu", "pé": "pé",
  ta: "ta", ti: "ti", to: "tôt", tu: "tu", "té": "thé",
  fa: "fa", fi: "fi", fo: "faux", fu: "fût", "fé": "fée",
  va: "va", vi: "vie", vo: "veau", vu: "vu", "vé": "vé",
  na: "na", ni: "nid", no: "nos", nu: "nu", "né": "né",
  da: "da", di: "dit", do: "dos", du: "du", "dé": "dé",
};
export const syllablesFor = (known: Set<string>) => {
  const out: string[] = [];
  for (const c of SYL_CONSONANTS) for (const v of SYL_VOWELS) if (known.has(c) && known.has(v)) out.push(c + v);
  return out;
};

export interface Word { w: string; syl: string[]; gp: string[] }
export const WORDS: Word[] = [
  { w: "moto", syl: ["mo", "to"], gp: ["m", "o", "t", "o"] },
  { w: "vélo", syl: ["vé", "lo"], gp: ["v", "é", "l", "o"] },
  { w: "lama", syl: ["la", "ma"], gp: ["l", "a", "m", "a"] },
  { w: "sofa", syl: ["so", "fa"], gp: ["s", "o", "f", "a"] },
  { w: "tipi", syl: ["ti", "pi"], gp: ["t", "i", "p", "i"] },
  { w: "papi", syl: ["pa", "pi"], gp: ["p", "a", "p", "i"] },
  { w: "ami", syl: ["a", "mi"], gp: ["a", "m", "i"] },
  { w: "midi", syl: ["mi", "di"], gp: ["m", "i", "d", "i"] },
  { w: "salé", syl: ["sa", "lé"], gp: ["s", "a", "l", "é"] },
  { w: "fumé", syl: ["fu", "mé"], gp: ["f", "u", "m", "é"] },
  { w: "radio", syl: ["ra", "di", "o"], gp: ["r", "a", "d", "i", "o"] },
  { w: "piano", syl: ["pi", "a", "no"], gp: ["p", "i", "a", "n", "o"] },
  { w: "salami", syl: ["sa", "la", "mi"], gp: ["s", "a", "l", "a", "m", "i"] },
  { w: "domino", syl: ["do", "mi", "no"], gp: ["d", "o", "m", "i", "n", "o"] },
  { w: "numéro", syl: ["nu", "mé", "ro"], gp: ["n", "u", "m", "é", "r", "o"] },
  { w: "Mali", syl: ["Ma", "li"], gp: ["m", "a", "l", "i"] },
  { w: "Panama", syl: ["Pa", "na", "ma"], gp: ["p", "a", "n", "a", "m", "a"] },
  { w: "tuba", syl: ["tu", "ba"], gp: ["t", "u", "b", "a"] },
  { w: "judo", syl: ["ju", "do"], gp: ["j", "u", "d", "o"] },
  { w: "Togo", syl: ["To", "go"], gp: ["t", "o", "g", "o"] },
  { w: "Cuba", syl: ["Cu", "ba"], gp: ["c", "u", "b", "a"] },
  { w: "Canada", syl: ["Ca", "na", "da"], gp: ["c", "a", "n", "a", "d", "a"] },
  { w: "Monaco", syl: ["Mo", "na", "co"], gp: ["m", "o", "n", "a", "c", "o"] },
];

// Retours centrés sur la démarche (jamais « tu es intelligent »).
export const PRAISE = [
  "Oui ! Tu as bien cherché.",
  "Bravo, tu as trouvé !",
  "C'est ça ! Tu as bien regardé.",
  "Super, tu as pris ton temps.",
  "Oui ! Tu as essayé et tu as réussi.",
  "Exactement !",
];
export const PRAISE_AFTER_EFFORT = [
  "Tu n'as rien lâché, et tu as trouvé !",
  "Tu as essayé une autre façon, et ça a marché !",
  "Bravo, tu as continué à chercher.",
];
export const RETRY = ["Hmm, regarde encore.", "Presque ! Essaie encore.", "On cherche ensemble ?"];

export const NUMBER_WORDS = (n: number) => String(n);

// « Premiers pas » (3-4 ans) : les défis d'une activité qui demandent trop sont remplacés ; les autres servent aux deux.
export const DEFIS_PREMIERS_PAS: Record<string, string[]> = {
  marche: ["Compte les marches de l'escalier avec un adulte.", "Mets une cuillère devant chaque assiette, une par une.", "Montre deux doigts, puis trois doigts. Un adulte fait pareil !"],
  formes: ["Cherche trois objets ronds dans la cuisine.", "Trempe un gobelet dans la peinture et regarde la trace qu'il laisse.", "Cherche une fenêtre ou une porte : de quelle forme est-elle ?"],
  chiffres: ["Cherche des chiffres dans la maison : sur le téléphone, la télécommande, le calendrier.", "Dessine trois ronds sur une feuille, et compte-les avec ton doigt."],
  chants: ["Frappe dans tes mains les syllabes des prénoms de la famille.", "Chante une chanson en tapant dans tes mains."],
  sons: ["Trace une lettre dans la farine ou le sable, en disant le son qu'elle fait.", "Avec un adulte, cherche dans la maison des choses qui commencent comme moto."],
  theatre: ["Joue à « devine mon émotion » : fais une grimace, l'adulte devine.", "Raconte un moment qui t'a fait rire aujourd'hui."],
  corps: ["Dans le bain, montre et nomme ton ventre, tes bras, tes pieds.", "Devant le miroir, touche ton nez, ta bouche, tes oreilles, et dis leur nom."],
  espace: ["Ce soir, avec un adulte, cherche la Lune dans le ciel. Est-elle toute ronde ?", "Un jour de beau temps, cherche ton ombre par terre, et fais-la bouger."],
  miroir: ["Devant le miroir, lève un bras, puis tire la langue : que fait ton reflet ?", "Mets de la peinture sur une moitié de feuille, plie-la, puis ouvre-la."],
  defis: ["Mets le couvert avec un adulte : autant de verres que d'assiettes.", "Compte les marches d'un escalier, une par une, en montant."],
  metiers: ["Dans la rue, cherche quelqu'un qui travaille : que fait-il ?", "Joue à la marchande, ou au docteur, avec un adulte."],
  cassetetes: ["Range trois chaussures, de la plus petite à la plus grande.", "Aide un adulte à ranger les couverts : les cuillères avec les cuillères."],
  orchestre: ["Avec un adulte, tape sur une casserole, puis sur un coussin : est-ce le même bruit ?", "Secoue une boîte de pâtes en écoutant une chanson."],
  calendrier: ["Dis à un adulte ce que tu vas faire maintenant, et ce que tu feras ensuite.", "Regarde un arbre près de chez toi : a-t-il des feuilles, des fleurs, ou plus rien du tout ?"],
};
export const DEFIS: Record<string, string[]> = {
  marche: [
    "Compte les marches de l'escalier avec un adulte.",
    "Mets 10 cuillères sur la table, puis enlèves-en 3. Combien en reste-t-il ?",
    "Range tes petites voitures par paquets de 10.",
  ],
  syllabes: [
    "Tape dans tes mains les syllabes de ton prénom.",
    "Cherche dans la maison un objet dont le nom commence par « ma ».",
    "Trouve un mot qui rime avec « moto ».",
  ],
  chants: [
    "Frappe dans tes mains les syllabes des prénoms de la famille.",
    "Pendant le bain, trouve un mot qui rime avec « chapeau ».",
    "Cherche dans la maison un objet qui commence comme « ballon ».",
  ],
  lis: [
    "Au supermarché, lis un mot sur une boîte avec un adulte.",
    "Cherche le petit mot « la » dans ton livre préféré.",
    "Dicte une phrase sur ton animal préféré, puis relis-la avec un adulte.",
  ],
  nenuphars: [
    "Saute sur les dalles du trottoir en comptant jusqu'à 10.",
    "Dessine une marelle à la craie, de 0 à 10, et saute dessus.",
    "Fais le compte à rebours de 10 à 0 avant de partir : décollage !",
  ],
  partage: [
    "Au goûter, partage les biscuits de la famille : chacun la même part.",
    "Distribue les cartes d'un jeu, une par une, à chaque joueur.",
    "Partage 7 raisins entre 2 doudous : combien en reste-t-il ?",
  ],
  drapeau: [
    "Cherche un drapeau dans un livre ou sur un emballage.",
    "Plie une feuille en trois et colorie un drapeau à trois bandes.",
    "Montre sur un globe ou une carte le pays de ton drapeau préféré.",
  ],
  atelierdrapeaux: [
    "Dessine le drapeau de ta famille sur une grande feuille.",
    "Avec des feutres, colorie le drapeau de la France sans regarder le modèle.",
    "Fabrique un petit drapeau avec une paille et du papier.",
  ],
  formes: [
    "Cherche trois objets ronds dans la cuisine.",
    "Trouve dans la maison un objet qui a la forme d'un cube.",
    "Trempe un gobelet dans la peinture et regarde la trace qu'il laisse.",
  ],
  bip: [
    "Joue au robot : un adulte te dit « 2 pas en avant, 1 pas à droite », et tu avances.",
    "Dessine un chemin avec des flèches pour aller de ton lit à la porte.",
    "Cache un jouet, et guide un adulte jusqu'à lui avec des flèches.",
  ],
  motifs: [
    "Fais un collier de perles qui se répète : rouge, bleu, rouge, bleu…",
    "Range les couverts en suite : fourchette, cuillère, fourchette, cuillère…",
    "Invente une suite de gestes : tape, saute, tape, saute… et fais-la deviner.",
  ],
  flotte: [
    "Dans le bain, devine avant : une cuillère, une pomme, un bouchon… flotte ou coule ?",
    "Fais une boule de pâte à modeler, puis aplatis-la en barque : flotte-t-elle ?",
    "Pose une orange dans l'eau, puis épluche-la et réessaie !",
  ],
  goutte: [
    "Avec un adulte, fabrique un mini château d'eau : un entonnoir, un tuyau, de l'eau. Plus tu montes l'entonnoir, plus l'eau gicle loin !",
    "Après la douche, regarde la buée sur le miroir : c'est la vapeur qui redevient de l'eau.",
    "En promenade, cherche le château d'eau le plus proche de chez toi.",
  ],
  volcan: [
    "Avec un adulte, fabrique un volcan : du bicarbonate dans un verre, une goutte de colorant rouge, puis du vinaigre… et regarde l'éruption !",
    "Dessine un volcan coupé en deux : la poche de magma, la cheminée, le cratère, et la lave qui coule.",
    "Cherche une pierre ponce à la maison et pose-la dans l'eau : flotte-t-elle ?",
  ],
  tri: [
    "Ce soir, aide à trier les déchets du dîner : les emballages au bac jaune, le verre à part !",
    "Cherche dans la cuisine trois emballages qui vont dans le bac jaune.",
    "Dessine les poubelles de chez toi, avec leurs couleurs.",
  ],
  dechets: [
    "Quand le camion poubelle passe, reste sur le trottoir et fais un grand coucou aux éboueurs !",
    "Avec un aimant de frigo, essaie : colle-t-il à une boîte de conserve ? Et à une canette ?",
    "Pour la prochaine promenade, prépare ta gourde !",
  ],
  theatre: [
    "Joue à « devine mon émotion » : fais une grimace, l'adulte devine.",
    "Raconte un moment où tu as été très content aujourd'hui.",
    "Cache un jouet sous une tasse quand ton doudou « ne regarde pas » : où va-t-il chercher ?",
  ],
  corps: [
    "Joue à « Pico a dit » : Pico a dit, touche ton coude ! Pico a dit, plie les genoux !",
    "Pose ta main sur ton cœur, cours un peu, puis recommence. Il bat plus vite ?",
    "Fais le tour de ta main sur une feuille, et nomme tes cinq doigts avec un adulte.",
  ],
  espace: [
    "Ce soir, avec un adulte, cherche la Lune dans le ciel. Est-elle toute ronde, ou en croissant ?",
    "Avec une lampe et un ballon, fais le jour et la nuit : la lampe, c'est le Soleil, et le ballon tourne.",
    "Fais les huit planètes en pâte à modeler, et range-les, en partant du Soleil.",
  ],
  dessin: [
    "Redessine sur une feuille le dessin que tu as fait avec Kiki.",
    "Dessine ta maison, étape par étape : les murs, le toit, la porte, les fenêtres.",
    "Dessine un animal en commençant par de grands ronds.",
  ],
  sons: [
    "Cherche dans la maison trois choses qui commencent par le même son.",
    "Trace une lettre dans la farine ou le sable, en disant le son qu'elle fait.",
    "Joue à la devinette : dis le premier son d'un objet, un adulte doit le trouver !",
  ],
  ecrire: [
    "Écris ton prénom en capitales sur ton prochain dessin : c'est ta signature !",
    "Avec ton doigt, trace une lettre dans le dos d'un adulte : il doit la deviner !",
    "Cherche dans la maison une lettre de ton prénom, écrite sur une boîte ou dans un livre.",
  ],
  chiffres: [
    "Cherche des chiffres dans la maison : sur le téléphone, la télécommande, le calendrier.",
    "Avec ton doigt, trace un chiffre dans le dos d'un adulte : il doit le deviner !",
    "Dessine trois ronds sur une feuille, puis écris le chiffre trois à côté.",
  ],
  histoires: [
    "Raconte l'histoire que tu as lue à quelqu'un de la famille.",
    "Invente une autre fin pour ton histoire.",
    "Dessine le héros de ton histoire.",
  ],
  calendrier: [
    "Raconte ta journée à un adulte, dans l'ordre : le matin, midi, l'après-midi, le soir.",
    "Cherche un calendrier à la maison, et montre la case d'aujourd'hui.",
    "Regarde un arbre près de chez toi : en quelle saison sommes-nous ?",
    "Demande à trois personnes le mois de leur anniversaire.",
  ],
  miroir: [
    "Cherche dans la maison trois choses qui ont deux moitiés pareilles.",
    "Mets de la peinture sur une moitié de feuille, plie-la, puis ouvre-la.",
    "Au bord d'une flaque, cherche ton reflet : où est ta tête ?",
  ],
  defis: [
    "Mets la table avec un adulte : autant de fourchettes que d'assiettes, autant de verres aussi.",
    "Prends 5 bouchons, partage-les dans tes deux mains : trouve plusieurs façons.",
    "Au goûter, partage les biscuits avec quelqu'un : la moitié pour chacun.",
  ],
  metiers: [
    "Sur le chemin, compte cinq personnes qui travaillent, et devine leur métier.",
    "Demande à un adulte ce qu'il fait à son travail, et quel est son outil préféré.",
    "Apprends par cœur ton adresse : le numéro, la rue et la ville.",
  ],
  cassetetes: [
    "Range les chaussures de la famille, de la plus petite à la plus grande.",
    "Un objet dans chaque main, les yeux fermés : lequel est le plus lourd ?",
    "Joue à « je pense à un animal » : donne des indices à un adulte, il doit trouver.",
  ],
  orchestre: [
    "Avec un adulte, verse de l'eau dans deux verres, un peu et beaucoup, et tape dessus avec une cuillère : lequel est le plus grave ?",
    "Écoute une musique avec un adulte, et cherche quels instruments jouent.",
    "Avec un adulte, fabrique des maracas : une bouteille vide, quelques grains de riz, et on secoue !",
  ],
  horloge: [
    "Cherche toutes les horloges de la maison. Lesquelles ont des aiguilles ?",
    "À la prochaine heure pile, préviens un adulte : la grande aiguille sera tout en haut.",
    "Regarde l'heure sur la tablette, et lis-la à un adulte.",
  ],
};
