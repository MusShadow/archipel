// L'orchestre de Kiki (livraison 6, lot 5 ; décision D33) : quarante-cinq instruments, du plus connu au plus difficile à
// reconnaître. Pour chacun : son nom, sa famille, comment on en joue, ce qu'on en dit la première fois, son image et son
// son (public/musique, de vrais enregistrements libres, choisis à l'écoute par le propriétaire ; celui des maracas est un petit
// shaker, celui des cloches, des cloches d'orchestre en tubes). Module pur, sans DOM.
//
// Le rang dit la notoriété, pour un enfant de 4 à 5 ans [proposition, à régler avec lui] : 1, ceux que presque tous
// connaissent ; 4, les plus rares. Les familles et les gestes demandés sont ceux qui ne se discutent pas. Trois familles,
// comme à l'orchestre (cordes, vents, percussions) : le piano et le clavecin (des cordes, et un clavier), l'orgue (des tuyaux,
// et un clavier), l'accordéon (un soufflet), la sanza (des lames qu'on pince), le güiro (qu'on racle) et les cloches (qu'on
// tire) n'y sont pas demandés.
export type Famille = "cordes" | "vents" | "percussions" | "claviers";
export type Geste = "appuyer" | "gratter" | "frotter" | "pincer" | "souffler" | "taper" | "secouer";
export type Rang = 1 | 2 | 3 | 4;
/** Ce qui sonne pareil à l'oreille : un piège, ou un choix trop facile. */
export type Timbre = "touches" | "archet" | "cordes" | "flutes" | "anches" | "cuivres" | "peaux" | "metal" | "bois";
export interface Instrument {
  id: string; nom: string; du: string; rang: Rang; famille: Famille; timbre: Timbre;
  /** comment on en joue, quand un seul geste est le bon */
  geste: Geste | null;
  /** la famille ne se discute pas */
  classe: boolean;
  /** ce qu'on en dit la première fois */
  fiche: string;
  /** ce qu'on en dit pour aider, quand la fiche nomme un instrument (« comme un très grand violon ») : aucun nom */
  aide?: string;
  /** l'image : un dessin de l'atelier (orchestre/…), ou un emoji de l'imagier */
  image: string;
}
const du = (nom: string) => (nom.startsWith("les ") ? `des ${nom.slice(4)}` : nom.startsWith("le ") ? `du ${nom.slice(3)}` : `de ${nom}`);
const I = (id: string, nom: string, rang: Rang, famille: Famille, timbre: Timbre, geste: Geste | null, fiche: string, o: { image?: string; classe?: boolean; aide?: string } = {}): Instrument =>
  ({ id, nom, du: du(nom), rang, famille, timbre, geste, fiche, aide: o.aide, classe: o.classe ?? true, image: o.image ?? `orchestre/${id}` });
export const INSTRUMENTS: Instrument[] = [
  // ceux que presque tous les enfants connaissent
  I("piano", "le piano", 1, "claviers", "touches", "appuyer", "On appuie sur ses touches blanches et noires.", { classe: false }),
  I("guitare", "la guitare", 1, "cordes", "cordes", "gratter", "On gratte ses six cordes avec les doigts."),
  I("tambour", "le tambour", 1, "percussions", "peaux", "taper", "On tape sur sa peau avec deux baguettes.", { image: "🥁" }),
  I("violon", "le violon", 1, "cordes", "archet", "frotter", "On frotte ses quatre cordes avec un archet."),
  I("trompette", "la trompette", 1, "vents", "cuivres", "souffler", "On souffle dedans, et on appuie sur ses trois pistons.", { image: "🎺" }),
  I("batterie", "la batterie", 1, "percussions", "peaux", "taper", "Des tambours et des cymbales, pour un seul musicien."),
  I("xylophone", "le xylophone", 1, "percussions", "bois", "taper", "On tape sur ses lames avec des baguettes."),
  I("flute-a-bec", "la flûte à bec", 1, "vents", "flutes", "souffler", "On souffle dans son bec, et on bouche ses trous avec les doigts."),
  I("maracas", "les maracas", 1, "percussions", "bois", "secouer", "On les secoue : de petits grains sautent dedans.", { image: "🪇" }),
  I("triangle", "le triangle", 1, "percussions", "metal", "taper", "On tape dessus avec une petite baguette de métal."),
  // ceux qu'on voit souvent
  I("tambourin", "le tambourin", 2, "percussions", "bois", null, "On le tape ou on le secoue, et ses petites cymbales tintent.", { aide: "On le tape, ou on le secoue." }),
  I("cloches", "les cloches", 2, "percussions", "metal", null, "On tire sur la corde, et la cloche sonne.", { classe: false, aide: "On tire sur une corde, pour les faire sonner." }),
  I("grelots", "les grelots", 2, "percussions", "metal", "secouer", "On les secoue, et ils tintent."),
  I("cymbales", "les cymbales", 2, "percussions", "metal", "taper", "Deux grands disques de métal, qu'on tape l'un contre l'autre."),
  I("accordeon", "l'accordéon", 2, "vents", "anches", null, "On ouvre et on ferme son soufflet, et on appuie sur ses touches.", { image: "🪗", classe: false }),
  I("harpe", "la harpe", 2, "cordes", "cordes", "pincer", "On pince ses longues cordes avec les doigts."),
  I("saxophone", "le saxophone", 2, "vents", "anches", "souffler", "Il est en métal, tout courbé, et on souffle dedans.", { image: "🎷" }),
  I("guitare-electrique", "la guitare électrique", 2, "cordes", "cordes", "gratter", "Elle se branche : un haut-parleur la fait sonner très fort."),
  I("harmonica", "l'harmonica", 2, "vents", "anches", null, "On souffle et on aspire dans ses petits trous."),
  I("flute-traversiere", "la flûte traversière", 2, "vents", "flutes", "souffler", "On la tient sur le côté, et on souffle au bord d'un trou."),
  I("violoncelle", "le violoncelle", 2, "cordes", "archet", "frotter", "Comme un très grand violon : on en joue assis, avec un archet.", { aide: "On en joue assis, tellement il est grand." }),
  I("gong", "le gong", 2, "percussions", "metal", "taper", "Un grand disque de métal, qui sonne longtemps."),
  // ceux qu'on connaît moins
  I("contrebasse", "la contrebasse", 3, "cordes", "cordes", null, "Encore plus grande que le violoncelle : elle joue les sons très graves.", { aide: "On en joue debout, ou sur un grand tabouret. On pince ses cordes, ou on les frotte." }),
  I("clarinette", "la clarinette", 3, "vents", "anches", "souffler", "Un long tube noir, avec beaucoup de petites clés."),
  I("trombone", "le trombone", 3, "vents", "cuivres", "souffler", "On souffle, et on fait glisser un long tube : la coulisse."),
  I("tuba", "le tuba", 3, "vents", "cuivres", "souffler", "Un très gros instrument de métal, au son très grave."),
  I("banjo", "le banjo", 3, "cordes", "cordes", "gratter", "Son ventre rond est tendu d'une peau, comme un tambour."),
  I("orgue", "l'orgue", 3, "claviers", "touches", "appuyer", "On appuie sur ses touches, et l'air souffle dans ses grands tuyaux.", { classe: false }),
  I("congas", "les congas", 3, "percussions", "peaux", "taper", "De hauts tambours, qu'on tape avec les mains."),
  I("carillon", "le carillon", 3, "percussions", "metal", "taper", "Ses lames sont en métal : il sonne comme de petites cloches."),
  I("cornemuse", "la cornemuse", 3, "vents", "anches", "souffler", "On souffle dans un grand sac, et l'air ressort par ses tuyaux."),
  I("flute-de-pan", "la flûte de Pan", 3, "vents", "flutes", "souffler", "Un tuyau pour chaque note : le plus long est le plus grave."),
  I("timbales", "les timbales", 3, "percussions", "peaux", "taper", "De gros tambours ronds, en forme de marmite."),
  // les plus difficiles à reconnaître
  I("hautbois", "le hautbois", 4, "vents", "anches", "souffler", "On souffle entre deux petites lames de roseau."),
  I("basson", "le basson", 4, "vents", "anches", "souffler", "Un très long tube de bois, plié en deux."),
  I("cor", "le cor", 4, "vents", "cuivres", "souffler", "Un long tube de métal, enroulé comme un escargot."),
  I("clavecin", "le clavecin", 4, "claviers", "touches", "appuyer", "Il ressemble au piano, mais il pince ses cordes.", { classe: false }),
  I("ocarina", "l'ocarina", 4, "vents", "flutes", "souffler", "Une petite flûte en forme d'œuf, souvent en terre cuite."),
  I("didgeridoo", "le didgeridoo", 4, "vents", "cuivres", "souffler", "Un long tube de bois qui vient d'Australie."),
  I("sitar", "le sitar", 4, "cordes", "cordes", null, "Il vient de l'Inde, et son manche est très long."),
  I("derbouka", "la derbouka", 4, "percussions", "peaux", "taper", "Un tambour en forme de verre, qu'on tape avec les doigts."),
  I("guiro", "le güiro", 4, "percussions", "bois", null, "On frotte ses rainures avec un petit bâton.", { classe: false }),
  I("balafon", "le balafon", 4, "percussions", "bois", "taper", "Un xylophone d'Afrique, avec des calebasses sous ses lames."),
  I("sanza", "la sanza", 4, "percussions", "bois", null, "On pince ses petites lames de métal avec les pouces.", { classe: false }),
  I("steel-drum", "le steel drum", 4, "percussions", "metal", "taper", "Un bidon de métal devenu tambour : il vient de l'île de Trinité."),
];
export const INSTRUMENT: Record<string, Instrument> = Object.fromEntries(INSTRUMENTS.map((x) => [x.id, x]));
export const duRang = (...rangs: Rang[]): Instrument[] => INSTRUMENTS.filter((x) => rangs.includes(x.rang));

// ---------- Les gestes ----------
export const GESTES: Record<Geste, { dit: string; en: string }> = {
  appuyer: { dit: "On appuie sur des touches.", en: "en appuyant sur des touches" },
  gratter: { dit: "On gratte des cordes.", en: "en grattant ses cordes" },
  frotter: { dit: "On frotte des cordes, avec un archet.", en: "en frottant ses cordes" },
  pincer: { dit: "On pince des cordes.", en: "en pinçant ses cordes" },
  souffler: { dit: "On souffle dedans.", en: "en soufflant" },
  taper: { dit: "On tape dessus.", en: "en tapant" },
  secouer: { dit: "On secoue.", en: "en secouant" },
};
/** Les gestes à proposer à côté du bon : jamais un geste presque aussi vrai (on peut aussi pincer une guitare, taper sur les
 *  touches d'un piano, ou taper des grelots). */
export const GESTES_FAUX: Record<Geste, Geste[]> = {
  appuyer: ["souffler", "secouer", "frotter"], gratter: ["souffler", "secouer", "appuyer", "taper"], frotter: ["souffler", "secouer", "taper", "appuyer"],
  pincer: ["souffler", "secouer", "taper", "appuyer"], souffler: ["secouer", "taper", "frotter", "gratter"], taper: ["souffler", "frotter", "appuyer", "pincer"], secouer: ["souffler", "appuyer", "frotter", "gratter"],
};

/** Les images des gestes montrent un tambour et des maracas : pour eux (et pour la batterie et les timbales, qui sont aussi des
 *  tambours), la question se résoudrait en cherchant la même image. */
export const SUR_L_IMAGE_DU_GESTE = ["tambour", "maracas", "batterie", "timbales"];
/** Ceux dans lesquels on souffle, mais en appuyant aussi sur des pistons ou des clés : « Quel instrument a des touches ? » se
 *  discuterait avec eux. */
export const AVEC_DES_CLES = ["trompette", "saxophone", "flute-traversiere", "clarinette", "tuba", "hautbois", "basson", "cor"];
/** Comment on en joue, en quelques mots. */
export const commentJouer = (x: Instrument): string => (x.geste ? GESTES[x.geste].dit : x.aide ?? x.fiche);
/** Un texte nomme-t-il cet instrument (« De gros tambours ronds » : le tambour) ? */
export function nomme(texte: string, id: string): boolean {
  const mot = INSTRUMENT[id].nom.replace(/^(les |le |la |l')/, "").split(" ")[0].replace(/s$/, "");
  return new RegExp(`(^|[^\\p{L}])${mot}s?(?!\\p{L})`, "iu").test(texte);
}
/** Ce qu'on en dit pour aider : sa fiche ; si elle nomme un des instruments proposés, autre chose (l'enfant chercherait l'autre). */
export const decrire = (x: Instrument, choix: readonly string[]): string => (choix.some((id) => INSTRUMENT[id] && nomme(x.fiche, id)) ? x.aide ?? commentJouer(x) : x.fiche);

// ---------- Ceux qui se ressemblent ----------
/** Des images voisines : aux premiers niveaux, jamais deux du même groupe côte à côte quand on demande un nom. */
const VUES: string[][] = [
  ["violon", "violoncelle", "contrebasse"], ["guitare", "guitare-electrique", "banjo", "sitar"], ["flute-a-bec", "flute-traversiere", "clarinette", "hautbois", "basson", "didgeridoo"],
  ["trompette", "trombone", "tuba", "cor", "saxophone"], ["piano", "clavecin", "orgue"], ["xylophone", "carillon", "balafon"], ["tambour", "timbales", "congas", "derbouka", "tambourin", "steel-drum", "batterie"], ["gong", "cymbales"],
];
/** Des noms larges : une timbale est aussi un tambour, un balafon est un xylophone d'Afrique. Quand l'enfant dit tout haut le nom de
 *  ce qu'il voit, le nom large serait juste : il n'est pas proposé à côté du nom précis. */
const NOMS_LARGES: Record<string, string[]> = {
  tambour: ["timbales", "congas", "derbouka", "tambourin", "batterie", "steel-drum"], xylophone: ["balafon", "carillon"], guitare: ["guitare-electrique"], cloches: ["grelots", "carillon"],
};
export const nomLargeDe = (large: string, id: string): boolean => NOMS_LARGES[large]?.includes(id) ?? false;
export const seRessemblent = (a: string, b: string): boolean => a !== b && VUES.some((v) => v.includes(a) && v.includes(b));

// ---------- À l'oreille ----------
/** Deux instruments qui se ressemblent, mais qu'une oreille attentive distingue : les pièges des derniers niveaux. */
const PIEGES: [string, string][] = [
  ["violon", "violoncelle"], ["clarinette", "saxophone"], ["hautbois", "basson"], ["clarinette", "hautbois"], ["trompette", "tuba"], ["trompette", "trombone"], ["trompette", "cor"],
  ["flute-a-bec", "flute-de-pan"], ["flute-traversiere", "flute-de-pan"], ["piano", "clavecin"], ["piano", "orgue"], ["xylophone", "carillon"], ["xylophone", "balafon"], ["tambour", "timbales"], ["tambour", "congas"], ["batterie", "tambour"],
  ["triangle", "cloches"], ["triangle", "grelots"], ["cymbales", "gong"], ["guitare", "banjo"], ["guitare", "guitare-electrique"], ["guitare", "harpe"], ["guitare", "contrebasse"], ["banjo", "sitar"],
  ["accordeon", "orgue"], ["accordeon", "harmonica"], ["cornemuse", "hautbois"], ["sanza", "balafon"], ["steel-drum", "carillon"], ["steel-drum", "xylophone"], ["tambourin", "grelots"], ["maracas", "guiro"], ["maracas", "grelots"], ["derbouka", "tambour"],
];
export const piegesDe = (id: string): string[] => PIEGES.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
/** Peut-on les mettre côte à côte dans une question d'écoute ? Du même timbre, seulement s'ils sont dans les pièges ;
 *  `facile` : ni du même timbre, ni de la même famille. */
export function aEcouterEnsemble(a: Instrument, b: Instrument, facile = false): boolean {
  if (a.id === b.id) return false;
  if (facile) return a.timbre !== b.timbre && a.famille !== b.famille && !piegesDe(a.id).includes(b.id);
  return a.timbre !== b.timbre || piegesDe(a.id).includes(b.id);
}

// ---------- Un son grave ou aigu, fort ou doux, long ou court ----------
export type Couple = "hauteur" | "force" | "duree";
export type Qualite = "grave" | "aigu" | "fort" | "doux" | "long" | "court";
/** Les deux réponses d'une question, chacune avec l'animal qui aide à la retenir. `avec` : les instruments dont on compare deux
 *  sons. `seul` : ceux dont un seul son suffit. Un son seul doit être nettement grave ou nettement aigu : les notes graves
 *  du xylophone (700 à 1 050 Hz) sont plus hautes que les notes aiguës du violoncelle (520 à 780 Hz), et l'enfant qui dirait
 *  « aigu » aurait raison. */
export const COUPLES: Record<Couple, { deux: [Qualite, Qualite]; avec: string[]; seul?: string[] }> = {
  hauteur: { deux: ["grave", "aigu"], avec: ["piano", "violon", "xylophone", "guitare", "clarinette", "violoncelle"], seul: ["piano", "violon", "clarinette"] },
  force: { deux: ["fort", "doux"], avec: ["tambour", "piano", "violon", "trompette", "gong"] },
  duree: { deux: ["long", "court"], avec: ["violon", "trompette", "flute-traversiere", "triangle", "cymbales"] },
};
export const QUALITES: Record<Qualite, { dit: string; image: string; voici: string; /** des deux sons, lequel ? */ lequel: string }> = {
  grave: { dit: "Grave, comme un gros ours.", image: "🐻", voici: "Voici un son grave.", lequel: "Lequel est le plus grave ?" },
  aigu: { dit: "Aigu, comme un petit oiseau.", image: "🐦", voici: "Voici un son aigu.", lequel: "Lequel est le plus aigu ?" },
  fort: { dit: "Fort, comme un lion.", image: "🦁", voici: "Voici un son fort.", lequel: "Lequel est le plus fort ?" },
  doux: { dit: "Doux, comme une souris.", image: "🐭", voici: "Voici un son doux.", lequel: "Lequel est le plus doux ?" },
  long: { dit: "Long, comme un serpent.", image: "🐍", voici: "Voici un son long.", lequel: "Lequel dure le plus longtemps ?" },
  court: { dit: "Court, comme une petite fourmi.", image: "🐜", voici: "Voici un son court.", lequel: "Lequel est le plus court ?" },
};
export const coupleDe = (q: Qualite): Couple => (Object.keys(COUPLES) as Couple[]).find((c) => COUPLES[c].deux.includes(q))!;
export const contraire = (q: Qualite): Qualite => { const [a, b] = COUPLES[coupleDe(q)].deux; return q === a ? b : a; };
/** Le fichier d'un son : la petite phrase d'un instrument, ou un de ses sons à comparer. */
export const sonDe = (id: string, q?: Qualite) => (q ? `${id}-${q}` : id);

// ---------- Les familles ----------
export type FamilleDemandee = Exclude<Famille, "claviers">;
export const FAMILLES: Record<FamilleDemandee, { nom: string; dit: string; /** les images de sa carte (deux, jamais celle qu'on range) */ exemples: string[]; /** les trois autres, quand on cherche l'intrus */ autres: string }> = {
  cordes: { nom: "les cordes", dit: "Les cordes : on fait trembler une corde.", exemples: ["violon", "harpe", "guitare"], autres: "Les autres ont des cordes." },
  vents: { nom: "les vents", dit: "Les vents : on souffle de l'air dedans.", exemples: ["trompette", "flute-a-bec", "saxophone"], autres: "Dans les autres, on souffle." },
  percussions: { nom: "les percussions", dit: "Les percussions : on tape dessus, ou on les secoue.", exemples: ["tambour", "maracas", "cymbales"], autres: "Les autres, on tape dessus, ou on les secoue." },
};
export const IDS_FAMILLES = Object.keys(FAMILLES) as FamilleDemandee[];
export const deFamille = (f: Famille): Instrument[] => INSTRUMENTS.filter((x) => x.classe && x.famille === f);

// ---------- L'orchestre, à la fin d'une partie ----------
/** « Frère Jacques », en parties séparées. La mélodie entre à quatre moments (un canon) ; les autres tournent sur deux mesures.
 *  `mesures` : la longueur de la partie ; toutes repartent ensemble toutes les huit mesures. */
export const NOIRE = 60 / 104;
export interface Partie { id: string; mesures: 2 | 8 }
export const PARTIES: Partie[] = [
  { id: "flute-traversiere", mesures: 8 }, { id: "violon", mesures: 8 }, { id: "trompette", mesures: 8 }, { id: "violoncelle", mesures: 8 }, { id: "clarinette", mesures: 8 },
  { id: "piano", mesures: 2 }, { id: "guitare", mesures: 2 }, { id: "contrebasse", mesures: 2 }, { id: "xylophone", mesures: 2 }, { id: "tambour", mesures: 2 }, { id: "triangle", mesures: 2 }, { id: "maracas", mesures: 2 }, { id: "tambourin", mesures: 2 },
];
