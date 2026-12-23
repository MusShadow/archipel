// « Mon corps » (livraison 6, lot 3) : ce que l'appli sait du corps, sans rien d'affiché. Le programme de maternelle
// (BO n° 19 du 7 mai 2026) demande les parties du corps, les cinq sens et leurs organes, et les articulations ; le
// « dedans » le dépasse (D30) : une phrase par organe, rien sur les maladies, aucun organe intime, aucun nombre d'os. Les faits et leurs sources : README, « Livraison 6, lot 3 ». Module pur, sans DOM.

/** Les dessins à toucher (scripts/illustration/corps.py). */
export type FigureId = "enfant-face" | "enfant-dos" | "visage" | "bouche" | "oeil" | "main" | "main-dos" | "pied" | "pantin" | "dedans" | "squelette";

export interface Partie {
  id: string;
  /** « le ventre », « un bras », « les cheveux » : ce que dit Pico dans toutes ses phrases */
  nom: string;
  /** « ce sont les cheveux », « cherche-les » */
  pluriel?: boolean;
  /** une phrase courte, dite quand l'enfant a trouvé */
  fait: string;
  /** où chercher : la deuxième aide, juste après « Cherche le ventre. » */
  ou: string;
  /** la même, quand on ne dit pas le nom : elle suit « La partie que tu cherches » ou « La partie entourée » (sur le
   *  pantin, « Le pantin plie »). Avec un pronom, on croirait qu'elle parle de ce que l'enfant vient de toucher. */
  la: string;
  /** la devinette (« Je suis le plus long des doigts. ») */
  qui?: string;
}

const P = (id: string, nom: string, fait: string, ou: string, la: string, plus: Partial<Partie> = {}): Partie => ({ id, nom, fait, ou, la, ...plus });
const pluriel = true;

/** Les grandes parties, sur l'enfant en pied. */
export const GRANDES: Partie[] = [
  P("tete", "la tête", "Dedans, il y a ton cerveau.", "Elle est tout en haut.", "est tout en haut"),
  P("cou", "le cou", "C'est lui qui porte ta tête.", "Il est entre la tête et les épaules.", "est entre la tête et les épaules"),
  P("epaule", "une épaule", "C'est là que le bras commence.", "Elle est tout en haut du bras.", "est tout en haut du bras"),
  P("poitrine", "la poitrine", "Dedans, ton cœur bat.", "Elle est juste au-dessus du ventre.", "est juste au-dessus du ventre"),
  P("ventre", "le ventre", "Il gargouille quand tu as faim.", "Il est au milieu du corps, au-dessus des jambes.", "est au milieu du corps, au-dessus des jambes"),
  P("dos", "le dos", "Tu ne peux pas le voir, sauf avec un miroir.", "Il est de l'autre côté du ventre.", "est de l'autre côté du ventre"),
  P("bras", "un bras", "Avec tes deux bras, tu peux faire un câlin.", "Il va de l'épaule jusqu'à la main.", "va de l'épaule jusqu'à la main"),
  P("main", "une main", "Elle a cinq doigts.", "Elle est au bout du bras.", "est au bout du bras"),
  P("jambe", "une jambe", "Avec tes jambes, tu marches, tu cours, tu sautes.", "Elle est sous le ventre, et elle va jusqu'au pied.", "est sous le ventre, et va jusqu'au pied"),
  P("pied", "un pied", "Il a cinq orteils.", "Il est tout en bas.", "est tout en bas"),
];
/** Le visage, la bouche et l'œil vus de près. */
export const VISAGE: Partie[] = [
  P("cheveux", "les cheveux", "Ils poussent, alors on les coupe.", "Ils sont tout en haut de la tête.", "est tout en haut de la tête", { pluriel }),
  P("front", "le front", "On y pose la main, pour sentir si tu as chaud.", "Il est entre les cheveux et les yeux.", "est entre les cheveux et les yeux"),
  P("sourcil", "un sourcil", "Il monte quand tu es surpris.", "C'est la ligne de poils au-dessus de l'œil.", "est une ligne de poils, au-dessus de l'œil"),
  P("yeux", "les yeux", "Tu en as deux, pour bien voir.", "Ils sont sous les sourcils.", "est sous les sourcils", { pluriel }),
  P("oeil", "un œil", "C'est avec lui que tu vois.", "Il est sous le sourcil.", "est sous le sourcil"), // vu de près, jamais demandé (« un œil » seul se dit mal)
  P("nez", "le nez", "Il sent les odeurs.", "Il est au milieu du visage.", "est au milieu du visage"),
  P("joue", "une joue", "On y fait des bisous.", "Elle est à côté de la bouche, toute ronde.", "est à côté de la bouche, toute ronde"),
  P("bouche", "la bouche", "Elle sert à manger, à boire et à parler.", "Elle est sous le nez.", "est sous le nez"),
  P("menton", "le menton", "Il bouge quand tu mâches.", "Il est tout en bas du visage.", "est tout en bas du visage"),
  P("oreille", "une oreille", "Elle entend les sons.", "Elle est sur le côté de la tête.", "est sur le côté de la tête"),
  P("cil", "les cils", "Ils protègent l'œil, comme une petite barrière.", "Ce sont les petits poils au bord de l'œil.", "est faite de petits poils, au bord de l'œil", { pluriel }),
  P("levre", "les lèvres", "Elles se posent sur la joue pour faire un bisou.", "Elles font le tour de la bouche.", "fait le tour de la bouche", { pluriel }),
  P("dent", "les dents", "Elles coupent et elles écrasent ce que tu manges.", "Elles sont blanches, et très dures.", "est blanche, et très dure", { pluriel }),
  P("langue", "la langue", "Elle sent le goût de ce que tu manges.", "Elle est rose, au milieu de la bouche.", "est rose, au milieu de la bouche"),
];
/** Les doigts, la main et le pied. */
export const MAIN: Partie[] = [
  P("pouce", "le pouce", "Il aide les autres doigts à attraper.", "Il est tout seul, sur le côté.", "est toute seule, sur le côté", { qui: "Je suis tout seul, sur le côté de la main, et j'aide les autres doigts à attraper." }),
  P("index", "l'index", "C'est avec lui que tu montres les choses.", "Il est juste à côté du pouce.", "est juste à côté du pouce", { qui: "C'est avec moi que tu montres les choses." }),
  P("majeur", "le majeur", "C'est le plus long des doigts.", "Il est au milieu des doigts.", "est au milieu des doigts", { qui: "Je suis le plus long des doigts." }),
  P("annulaire", "l'annulaire", "On y met souvent une bague.", "Il est entre le plus long et le plus petit.", "est entre le plus long et le plus petit des doigts", { qui: "On me met souvent une bague." }),
  P("auriculaire", "l'auriculaire", "On l'appelle aussi le petit doigt.", "C'est le plus petit des doigts.", "est le plus petit des doigts", { qui: "On m'appelle aussi le petit doigt." }),
  P("paume", "la paume", "C'est l'intérieur de la main.", "Elle est au milieu de la main, sous les doigts.", "est au milieu de la main, sous les doigts"),
  P("dosmain", "le dos de la main", "Il est de l'autre côté de la paume.", "Il est au milieu de la main, sous les doigts.", "est au milieu de la main, sous les doigts"),
  P("poignet", "le poignet", "C'est là qu'on met une montre.", "Il est entre la main et le bras.", "est entre la main et le bras"),
  P("ongle", "un ongle", "Il pousse, alors on le coupe.", "Il est dur, tout au bout du doigt.", "est dure, tout au bout du doigt"),
  P("orteil", "les orteils", "Ce sont les doigts de pied.", "Ils sont au bout du pied.", "est au bout du pied", { pluriel }),
  P("talon", "le talon", "Sur la pointe des pieds, il ne touche plus le sol.", "Il est à l'arrière du pied.", "est à l'arrière du pied"),
  P("cheville", "la cheville", "Elle relie la jambe et le pied.", "Elle est juste au-dessus du pied.", "est juste au-dessus du pied"),
];
/** Là où le corps plie, sur le pantin (« Ce que fait » le pantin : src/activities/corps_scene.ts). */
export const ARTICULATIONS: Partie[] = [
  P("a-cou", "le cou", "Ta tête tourne et se penche.", "C'est sous la tête.", "sous la tête"),
  P("a-epaule", "une épaule", "Ton bras peut tourner tout autour.", "C'est tout en haut du bras.", "tout en haut du bras"),
  P("a-coude", "un coude", "C'est là que ton bras plie.", "C'est au milieu du bras.", "au milieu du bras"),
  P("a-poignet", "un poignet", "C'est là que ta main plie.", "C'est entre le bras et la main.", "entre le bras et la main"),
  P("a-hanche", "une hanche", "C'est là que ta jambe se lève.", "C'est tout en haut de la jambe.", "tout en haut de la jambe"),
  P("a-genou", "un genou", "C'est là que ta jambe plie.", "C'est au milieu de la jambe.", "au milieu de la jambe"),
  P("a-cheville", "une cheville", "C'est là que ton pied bouge.", "C'est entre la jambe et le pied.", "entre la jambe et le pied"),
];
/** Dedans : les organes et trois morceaux du squelette. */
export const DEDANS: Partie[] = [
  P("cerveau", "le cerveau", "C'est avec lui que tu penses, et que tu te souviens.", "Il est dans la tête.", "est dans la tête", { qui: "Je pense, et je me souviens." }),
  P("coeur", "le cœur", "Il envoie le sang partout dans ton corps. Il bat plus vite quand tu cours.", "Il est entre les deux poumons.", "est entre les deux poumons", { qui: "Je bats, et j'envoie le sang partout dans ton corps." }),
  P("poumons", "les poumons", "Quand tu respires, l'air entre dedans, puis il ressort.", "Ils sont deux, de chaque côté du cœur.", "est en deux morceaux, de chaque côté du cœur", { pluriel, qui: "Nous nous remplissons d'air quand tu respires." }),
  P("oesophage", "l'œsophage", "Ce tube pousse ce que tu manges jusqu'à l'estomac.", "C'est un long tube, entre la gorge et l'estomac.", "est un long tube, entre la gorge et l'estomac", { qui: "Je suis un tube, et je pousse ce que tu manges jusqu'à l'estomac." }),
  P("estomac", "l'estomac", "Il transforme ce que tu manges en bouillie.", "C'est une poche, au bout de l'œsophage.", "est une poche, au bout de l'œsophage", { qui: "Je suis une poche, et je transforme ce que tu manges en bouillie." }),
  P("foie", "le foie", "Il fabrique la bile, un liquide qui aide à digérer.", "Il est gros et brun, à côté de l'estomac.", "est grosse et brune, à côté de l'estomac", { qui: "Je fabrique la bile, un liquide qui aide à digérer." }),
  P("intestin-grele", "l'intestin grêle", "C'est un très long tube. C'est là que ce qui te nourrit passe dans ton sang.", "C'est un tube enroulé, au milieu du ventre.", "est un tube enroulé, au milieu du ventre", { qui: "Je suis un très long tube enroulé. Chez moi, ce qui te nourrit passe dans ton sang." }),
  P("gros-intestin", "le gros intestin", "Il reprend l'eau de ce qui reste.", "Il fait le tour de l'intestin grêle.", "fait le tour de l'intestin grêle", { qui: "Je fais le tour de l'intestin grêle, et je reprends l'eau de ce qui reste." }),
  P("rectum", "le rectum", "Quand il se remplit, tu as envie d'aller aux toilettes.", "Il est tout en bas, à la fin du chemin.", "est tout en bas, à la fin du chemin", { qui: "Quand je me remplis, tu as envie d'aller aux toilettes." }),
  P("crane", "le crâne", "Il protège ton cerveau, comme un casque.", "Il est tout en haut du squelette.", "est tout en haut du squelette", { qui: "Je protège ton cerveau, comme un casque." }),
  P("cote", "les côtes", "Elles protègent ton cœur et tes poumons.", "Elles font comme une cage, autour du cœur.", "fait comme une cage, autour du cœur", { pluriel, qui: "Nous protégeons ton cœur et tes poumons, comme une cage." }),
  P("colonne", "la colonne vertébrale", "Avec tout ton squelette, elle te tient debout.", "Elle descend au milieu du dos.", "descend au milieu du dos", { qui: "Je descends au milieu de ton dos, et je te tiens debout." }),
];
const TOUTES = [...GRANDES, ...VISAGE, ...MAIN, ...ARTICULATIONS, ...DEDANS];
export const PARTIE: Record<string, Partie> = Object.fromEntries(TOUTES.map((p) => [p.id, p]));
/** Ce que l'enfant touche aussi sur ces dessins, et qu'on nomme sans jamais le demander : sans lui, un doigt sur le bassin
 *  comptait pour la colonne vertébrale. Sans nom : rien à dire (la trachée). « souple » : laisse sa place, tout près, à la
 *  partie demandée (le bras de bois autour du coude). */
export interface Autre { id: string; nom?: string; pluriel?: boolean; souple?: boolean }
export const AUTRES: Record<string, Autre> = Object.fromEntries(([
  { id: "bassin", nom: "les os du bassin", pluriel }, { id: "os-bras", nom: "les os du bras", pluriel }, { id: "os-main", nom: "les os de la main", pluriel },
  { id: "os-jambe", nom: "les os de la jambe", pluriel }, { id: "os-pied", nom: "les os du pied", pluriel },
  { id: "d-bouche", nom: "la bouche", souple: true }, { id: "d-yeux", nom: "les yeux", pluriel }, { id: "trachee" },
  { id: "milieu-pied", nom: "le milieu du pied", souple: true },
  { id: "p-tete", nom: "la tête", souple: true }, { id: "p-poitrine", nom: "la poitrine", souple: true }, { id: "p-ventre", nom: "le ventre", souple: true }, { id: "p-bras", nom: "un bras", souple: true },
  { id: "p-main", nom: "une main", souple: true }, { id: "p-jambe", nom: "une jambe", souple: true }, { id: "p-pied", nom: "un pied", souple: true },
] as Autre[]).map((a) => [a.id, a]));
/** Le nom de ce que l'enfant a touché, demandé ou pas. */
export const nommee = (id: string): { nom: string; pluriel?: boolean } => (PARTIE[id] ?? AUTRES[id]) as { nom: string; pluriel?: boolean };

/** Les dessins où chercher une partie : ce qu'on y demande, et ce qu'on y nomme seulement (« autres »). « loin » : jusqu'où un
 *  doigt posé à côté de tout nomme la partie la plus proche (en points ; 44, sauf là où le dessin montre autre chose). */
export const FIGURES: Record<FigureId, { label: string; parties: string[]; autres?: string[]; loin?: number }> = {
  "enfant-face": { label: "Un enfant debout, vu de face", parties: ["tete", "cou", "epaule", "poitrine", "ventre", "bras", "main", "jambe", "pied"] },
  "enfant-dos": { label: "Le même enfant, vu de dos", parties: ["tete", "cou", "epaule", "dos", "bras", "main", "jambe", "pied"] },
  visage: { label: "Le visage de l'enfant", parties: ["cheveux", "front", "sourcil", "yeux", "nez", "joue", "bouche", "menton", "oreille", "cou"] },
  bouche: { label: "Une bouche ouverte, vue de près", parties: ["levre", "dent", "langue"], loin: 12 },
  oeil: { label: "Un œil, vu de près", parties: ["sourcil", "cil", "oeil"], loin: 12 },
  main: { label: "Une main ouverte : l'intérieur", parties: ["pouce", "index", "majeur", "annulaire", "auriculaire", "paume", "poignet"] },
  "main-dos": { label: "Une main ouverte : le dos de la main", parties: ["pouce", "index", "majeur", "annulaire", "auriculaire", "dosmain", "poignet", "ongle"] },
  pied: { label: "Un pied nu", parties: ["orteil", "talon", "cheville"], autres: ["milieu-pied"], loin: 12 },
  pantin: { label: "Un pantin de bois articulé", parties: ARTICULATIONS.map((a) => a.id), autres: ["p-tete", "p-poitrine", "p-ventre", "p-bras", "p-main", "p-jambe", "p-pied"], loin: 12 },
  dedans: { label: "L'intérieur du corps", parties: ["cerveau", "poumons", "oesophage", "coeur", "gros-intestin", "intestin-grele", "rectum", "estomac", "foie"], autres: ["d-bouche", "d-yeux", "trachee"], loin: 12 },
  squelette: { label: "Un squelette", parties: ["crane", "cote", "colonne"], autres: ["bassin", "os-bras", "os-main", "os-jambe", "os-pied"], loin: 12 },
};

// ---------- Les cinq sens ----------
export type SensId = "vue" | "ouie" | "odorat" | "gout" | "toucher";
export interface Sens {
  id: SensId;
  /** la partie à toucher sur le visage ou la main */
  organe: string;
  /** « le nez » : ce que l'enfant a touché */
  nom: string;
  pluriel?: boolean;
  /** « Avec le nez, on sent les odeurs. » */
  dit: string;
  aide: string;
  /** des choses à percevoir : l'image, la question « avec quoi… », ce qu'on dit quand c'est trouvé */
  choses: { e: string; nom: string; avec: string }[];
}
export const SENS: Sens[] = [
  { id: "vue", organe: "yeux", nom: "les yeux", pluriel, dit: "Avec les yeux, on voit.", aide: "Cherche ce que tu fermes pour dormir.",
    choses: [{ e: "🌈", nom: "un arc-en-ciel", avec: "Avec quoi vois-tu l'arc-en-ciel ?" }, { e: "⭐", nom: "une étoile", avec: "Avec quoi vois-tu l'étoile ?" }, { e: "🌙", nom: "la lune", avec: "Avec quoi vois-tu la lune ?" }] },
  { id: "ouie", organe: "oreille", nom: "les oreilles", pluriel, dit: "Avec les oreilles, on entend.", aide: "Cherche ce que tu bouches quand il y a trop de bruit.",
    choses: [{ e: "🥁", nom: "un tambour", avec: "Avec quoi entends-tu le tambour ?" }, { e: "🐓", nom: "un coq qui chante", avec: "Avec quoi entends-tu le coq qui chante ?" }, { e: "🎺", nom: "une trompette", avec: "Avec quoi entends-tu la trompette ?" }] },
  { id: "odorat", organe: "nez", nom: "le nez", dit: "Avec le nez, on sent les odeurs.", aide: "Cherche ce que tu bouches quand ça sent mauvais.",
    choses: [{ e: "🌹", nom: "une rose", avec: "Avec quoi sens-tu l'odeur de la rose ?" }, { e: "🍞", nom: "du pain chaud", avec: "Avec quoi sens-tu l'odeur du pain chaud ?" }, { e: "🧀", nom: "du fromage", avec: "Avec quoi sens-tu l'odeur du fromage ?" }] },
  { id: "gout", organe: "bouche", nom: "la bouche", dit: "Dans la bouche, la langue sent le goût.", aide: "Cherche ce que tu ouvres pour manger.",
    choses: [{ e: "🍋", nom: "un citron", avec: "Avec quoi sens-tu le goût du citron ?" }, { e: "🍫", nom: "du chocolat", avec: "Avec quoi sens-tu le goût du chocolat ?" }, { e: "🍓", nom: "une fraise", avec: "Avec quoi sens-tu le goût de la fraise ?" }] },
  { id: "toucher", organe: "main", nom: "la main", dit: "Avec les mains, on touche. Toute la peau sent aussi le chaud, le froid et ce qui pique.", aide: "Cherche ce qui a cinq doigts.",
    choses: [{ e: "🧸", nom: "un nounours tout doux", avec: "Avec quoi touches-tu le nounours tout doux ?" }, { e: "🧊", nom: "un glaçon tout froid", avec: "Avec quoi touches-tu le glaçon tout froid ?" }, { e: "🪶", nom: "une plume toute légère", avec: "Avec quoi touches-tu la plume toute légère ?" }] },
];
/** Les questions à l'envers : une chose à trouver parmi trois. Chaque leurre est faux sans discussion (un arc-en-ciel ne
 *  s'entend pas, ne se goûte pas, n'a pas d'odeur ; un tambour non plus). */
export interface Chose { e: string; nom: string }
const ch = (e: string, nom: string): Chose => ({ e, nom });
export interface QuestionSens { id: string; sens: SensId; question: string; bonnes: Chose[]; leurres: Chose[]; 
  /** ce qu'on dit de la bonne réponse (« Un tambour, ça s'entend. ») et des autres (« ça ne fait pas de bruit ») */
  oui: string; non: string; aide: string }
const ARC = ch("🌈", "un arc-en-ciel"), ETOILE = ch("⭐", "une étoile"), LUNE = ch("🌙", "la lune"), TAMBOUR = ch("🥁", "un tambour"), NOUNOURS = ch("🧸", "un nounours");
export const QUESTIONS_SENS: QuestionSens[] = [
  { id: "entendre", sens: "ouie", question: "Qu'est-ce qu'on peut entendre ?", bonnes: [TAMBOUR, ch("🐓", "un coq qui chante"), ch("🎺", "une trompette")], leurres: [ARC, ETOILE, ch("🌹", "une rose"), ch("🍋", "un citron")],
    oui: "ça s'entend. Ce sont tes oreilles qui te le disent.", non: "ça ne fait pas de bruit.", aide: "Cherche ce qui fait du bruit." },
  { id: "gouter", sens: "gout", question: "Qu'est-ce qu'on peut goûter ?", bonnes: [ch("🍋", "un citron"), ch("🍫", "du chocolat"), ch("🍓", "une fraise")], leurres: [ARC, TAMBOUR, NOUNOURS, LUNE],
    oui: "ça se goûte. C'est ta langue qui te le dit.", non: "ça ne se mange pas.", aide: "Cherche ce qui se mange." },
  { id: "sentir", sens: "odorat", question: "Qu'est-ce qui a une bonne odeur ?", bonnes: [ch("🌹", "une rose"), ch("🍞", "du pain chaud")], leurres: [ARC, ETOILE, LUNE, ch("🧊", "un glaçon")],
    oui: "ça sent bon. C'est ton nez qui te le dit.", non: "ça n'a pas d'odeur.", aide: "Cherche ce que tu aimerais approcher de ton nez." },
  { id: "doux", sens: "toucher", question: "Qu'est-ce qui est doux quand on le touche ?", bonnes: [NOUNOURS, ch("🪶", "une plume")], leurres: [ch("🌵", "un cactus"), ch("🐊", "un crocodile"), ch("🦀", "un crabe")],
    oui: "c'est tout doux. C'est ta peau qui te le dit.", non: "ce n'est pas doux.", aide: "Cherche ce que tu aimerais caresser." },
  { id: "pique", sens: "toucher", question: "Qu'est-ce qui pique quand on le touche ?", bonnes: [ch("🌵", "un cactus"), ch("🦔", "un hérisson")], leurres: [NOUNOURS, ch("🪶", "une plume"), ch("🎈", "un ballon")],
    oui: "ça pique. C'est ta peau qui te le dit.", non: "ça ne pique pas.", aide: "Cherche ce qui a des épines." },
  { id: "froid", sens: "toucher", question: "Qu'est-ce qui est froid quand on le touche ?", bonnes: [ch("🧊", "un glaçon"), ch("⛄", "un bonhomme de neige")], leurres: [NOUNOURS, ch("🪶", "une plume"), ch("🌵", "un cactus")],
    oui: "c'est tout froid. C'est ta peau qui te le dit.", non: "ce n'est pas froid.", aide: "Cherche ce qui est fait d'eau gelée." },
  { id: "voir", sens: "vue", question: "Qu'est-ce qu'on peut voir, mais pas toucher ?", bonnes: [ARC, ETOILE], leurres: [NOUNOURS, TAMBOUR, ch("🍋", "un citron")],
    oui: "ça se regarde, mais ça ne se touche pas.", non: "ça se touche.", aide: "Cherche ce qui est très loin, dans le ciel." },
];

// ---------- Le voyage de la pomme ----------
export const TRAJET = ["oesophage", "estomac", "intestin-grele", "gros-intestin", "rectum"] as const;
/** Ce que dit Pico quand la pomme arrive dans un organe ; la dernière phrase finit le voyage. */
export const ETAPES_TRAJET: Record<(typeof TRAJET)[number], string> = {
  oesophage: "Elle descend dans l'œsophage, un long tube. Et après ?",
  estomac: "Elle arrive dans l'estomac, qui la transforme en bouillie. Et après ?",
  "intestin-grele": "Dans l'intestin grêle, ce qui te nourrit passe dans ton sang. Et après ?",
  "gros-intestin": "Le gros intestin reprend l'eau de ce qui reste. Et après ?",
  rectum: "Ce qui reste arrive dans le rectum. Et ça sort, quand tu vas aux toilettes !",
};
/** La question de chaque étape, quand l'enfant la redemande (l'oreille, l'aide de Plume) : où est la pomme, maintenant. */
export const questionTrajet = (etape: number) => `La pomme est dans ${etape ? PARTIE[TRAJET[etape - 1]].nom : "la bouche"}. Où va-t-elle après ?`;

// ---------- La géométrie des zones à toucher : src/zones.ts ----------
export * from "./zones";
