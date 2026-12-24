// Les casse-têtes de Rico (livraison 6, lot 6) : ce qu'on range, ce qui va ensemble, ce qui pèse, les grilles et les indices.
// Module pur, sans DOM (tests : tests/cassetetes.test.ts, qui réécrivent à part ce qui est vrai de chaque chose).
//
// D'après le programme de maternelle (mathématiques, BO n° 41 du 31 octobre 2024) : trier et ranger d'abord ; comparer deux
// masses vers 4 ans, sans confondre « grand » et « lourd » ; vers 5 ans, en comparer trois, et chercher l'équilibre sur une
// balance. Les grilles et les indices n'y sont pas : c'est du jeu de logique.
import type { Rng } from "./core";

// ---------- Les choses ----------
export type FamilleId = "animal" | "mer" | "ferme" | "oiseau" | "bete" | "fruit" | "legume" | "habit" | "roule" | "vole" | "eau" | "fleur" | "musique";
export interface Famille {
  /** ce qu'on lit sur sa boîte : « les animaux », « ce qui roule » */
  nom: string;
  /** « Le chien est un animal. », « Les cerises sont des fruits. », et des trois autres : « Les autres roulent. » */
  un: string; des: string;
}
export const FAMILLES: Record<FamilleId, Famille> = {
  animal: { nom: "les animaux", un: "est un animal", des: "sont des animaux" },
  mer: { nom: "les animaux de la mer", un: "vit dans la mer", des: "vivent dans la mer" },
  ferme: { nom: "les animaux de la ferme", un: "vit à la ferme", des: "vivent à la ferme" },
  oiseau: { nom: "les oiseaux", un: "est un oiseau", des: "sont des oiseaux" },
  bete: { nom: "les petites bêtes", un: "est une petite bête", des: "sont des petites bêtes" },
  fruit: { nom: "les fruits", un: "est un fruit", des: "sont des fruits" },
  legume: { nom: "les légumes", un: "est un légume", des: "sont des légumes" },
  habit: { nom: "les habits", un: "est un habit", des: "sont des habits" },
  roule: { nom: "ce qui roule", un: "roule", des: "roulent" },
  vole: { nom: "ce qui vole", un: "vole", des: "volent" },
  eau: { nom: "les bateaux", un: "est un bateau", des: "sont des bateaux" },
  fleur: { nom: "les fleurs", un: "est une fleur", des: "sont des fleurs" },
  musique: { nom: "les instruments de musique", un: "est un instrument de musique", des: "sont des instruments de musique" },
};

export interface Chose {
  id: string; e: string; nom: string;
  /** féminin, pluriel (« les cerises ») */
  f?: boolean; pl?: boolean;
  /** les familles où elle est, sans discussion ; et celles où un enfant pourrait la mettre avec raison : jamais proposées contre elle */
  dans: readonly FamilleId[]; peutEtre: readonly FamilleId[];
}
const C = (id: string, e: string, nom: string, dans: string, peutEtre = "", o: { f?: boolean; pl?: boolean } = {}): Chose => ({
  id, e, nom, f: o.f ?? nom.startsWith("la "), pl: o.pl ?? nom.startsWith("les "),
  dans: dans.split(" ").filter(Boolean) as FamilleId[], peutEtre: peutEtre.split(" ").filter(Boolean) as FamilleId[],
});
const F = { f: true };
export const CHOSES: Chose[] = [
  // des animaux
  C("chat", "🐈", "le chat", "animal", "ferme"), C("chien", "🐕", "le chien", "animal", "ferme"), C("lapin", "🐇", "le lapin", "animal", "ferme"), C("souris", "🐁", "la souris", "animal", "ferme bete"),
  C("elephant", "🐘", "l'éléphant", "animal"), C("girafe", "🦒", "la girafe", "animal"), C("zebre", "🦓", "le zèbre", "animal"), C("chameau", "🐪", "le dromadaire", "animal"),
  C("tortue", "🐢", "la tortue", "animal", "mer"), C("crocodile", "🐊", "le crocodile", "animal", "mer"), C("grenouille", "🐸", "la grenouille", "animal", "mer bete"),
  C("vache", "🐄", "la vache", "animal ferme"), C("cochon", "🐖", "le cochon", "animal ferme"), C("mouton", "🐑", "le mouton", "animal ferme"), C("chevre", "🐐", "la chèvre", "animal ferme"),
  C("coq", "🐓", "le coq", "animal ferme oiseau", "vole"), C("poule", "🐔", "la poule", "animal ferme oiseau", "vole"), C("canard", "🦆", "le canard", "animal oiseau", "ferme vole mer eau"),
  C("cygne", "🦢", "le cygne", "animal oiseau", "vole mer eau"), C("hibou", "🦉", "le hibou", "animal oiseau vole"), C("perroquet", "🦜", "le perroquet", "animal oiseau vole"), C("flamant", "🦩", "le flamant rose", "animal oiseau vole", "mer"),
  C("aigle", "🦅", "l'aigle", "animal oiseau vole"),
  C("poisson", "🐟", "le poisson", "animal mer", "eau"), C("baleine", "🐋", "la baleine", "animal mer", "eau"), C("dauphin", "🐬", "le dauphin", "animal mer", "eau"), C("requin", "🦈", "le requin", "animal mer", "eau"),
  C("pieuvre", "🐙", "la pieuvre", "animal mer", "eau"), C("crabe", "🦀", "le crabe", "animal mer", "eau bete"),
  C("fourmi", "🐜", "la fourmi", "animal bete"), C("abeille", "🐝", "l'abeille", "animal bete vole", "ferme", F), C("coccinelle", "🐞", "la coccinelle", "animal bete vole"), C("papillon", "🦋", "le papillon", "animal bete vole"),
  C("escargot", "🐌", "l'escargot", "animal bete"), C("chenille", "🐛", "la chenille", "animal bete"),
  // ce qui se mange
  C("pomme", "🍎", "la pomme", "fruit"), C("banane", "🍌", "la banane", "fruit"), C("fraise", "🍓", "la fraise", "fruit"), C("cerises", "🍒", "les cerises", "fruit", "", F), C("raisin", "🍇", "le raisin", "fruit"),
  C("poire", "🍐", "la poire", "fruit"), C("orange", "🍊", "l'orange", "fruit", "", F), C("kiwi", "🥝", "le kiwi", "fruit"), C("citron", "🍋", "le citron", "fruit"), C("peche", "🍑", "la pêche", "fruit"),
  C("carotte", "🥕", "la carotte", "legume"), C("brocoli", "🥦", "le brocoli", "legume"),
  // les habits
  C("robe", "👗", "la robe", "habit"), C("chaussettes", "🧦", "les chaussettes", "habit", "", F), C("gants", "🧤", "les gants", "habit"), C("echarpe", "🧣", "l'écharpe", "habit", "", F), C("short", "🩳", "le short", "habit"),
  C("casquette", "🧢", "la casquette", "habit"),
  // ce qui avance
  C("voiture", "🚗", "la voiture", "roule"), C("velo", "🚲", "le vélo", "roule"), C("moto", "🏍", "la moto", "roule"), C("camion", "🚚", "le camion", "roule"), C("bus", "🚌", "le bus", "roule"), C("tracteur", "🚜", "le tracteur", "roule", "ferme"),
  C("trottinette", "🛴", "la trottinette", "roule"),
  C("avion", "✈", "l'avion", "vole", "roule"), C("helicoptere", "🚁", "l'hélicoptère", "vole"), C("fusee", "🚀", "la fusée", "vole"), C("cerfvolant", "🪁", "le cerf-volant", "vole"),
  C("voilier", "⛵", "le voilier", "eau", "mer"), C("paquebot", "🚢", "le paquebot", "eau", "mer"), C("canoe", "🛶", "le canoë", "eau"), C("horsbord", "🚤", "le hors-bord", "eau", "mer"), C("ferry", "⛴", "le ferry", "eau", "mer"),
  // les fleurs, la musique
  C("tulipe", "🌷", "la tulipe", "fleur"), C("rose", "🌹", "la rose", "fleur"), C("tournesol", "🌻", "le tournesol", "fleur"), C("marguerite", "🌼", "la marguerite", "fleur"), C("hibiscus", "🌺", "l'hibiscus", "fleur"),
  C("guitare", "🎸", "la guitare", "musique"), C("tambour", "🥁", "le tambour", "musique"), C("trompette", "🎺", "la trompette", "musique"), C("violon", "🎻", "le violon", "musique"), C("saxophone", "🎷", "le saxophone", "musique"),
  C("accordeon", "🪗", "l'accordéon", "musique"),
];
/** La couleur qu'on voit d'abord, sur l'image (deux, quand on hésite). Un enfant peut aussi trier par couleur : l'intrus n'a donc jamais
 *  celle de deux des trois autres. */
const PAR_COULEUR: Record<string, string> = {
  orange: "chat chien girafe chameau chevre pieuvre papillon orange peche carotte camion bus helicoptere voilier canoe horsbord", gris: "lapin souris elephant zebre vache requin avion",
  blanc: "lapin zebre vache mouton poule cygne canard marguerite paquebot fusee", vert: "tortue crocodile grenouille canard chenille poire kiwi brocoli short tracteur", rose: "cochon flamant perroquet crabe pieuvre tulipe hibiscus accordeon tambour",
  marron: "coq hibou aigle escargot violon", bleu: "poisson baleine dauphin robe chaussettes casquette trottinette avion ferry", noir: "fourmi abeille", jaune: "banane citron poire abeille tournesol trompette saxophone camion bus voilier",
  rouge: "coq perroquet crabe coccinelle papillon pomme fraise cerises echarpe voiture velo moto rose guitare tambour accordeon paquebot hibiscus", violet: "raisin gants",
};
export const COULEURS = (id: string): string[] => Object.keys(PAR_COULEUR).filter((c) => PAR_COULEUR[c].split(" ").includes(id));
export const CHOSE: Record<string, Chose> = Object.fromEntries(CHOSES.map((c) => [c.id, c]));
export const Maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** « du chat », « de la souris », « de l'éléphant », « des cerises » */
export const du = (nom: string) => (nom.startsWith("les ") ? `des ${nom.slice(4)}` : nom.startsWith("le ") ? `du ${nom.slice(3)}` : `de ${nom}`);
export const pronom = (c: { f?: boolean; pl?: boolean }) => (c.pl ? (c.f ? "elles" : "ils") : c.f ? "elle" : "il");
/** « Le chien est un animal. » */
export const estDe = (c: Chose, f: FamilleId) => `${Maj(c.nom)} ${c.pl ? FAMILLES[f].des : FAMILLES[f].un}.`;
const libreDe = (c: Chose, f: FamilleId) => !c.dans.includes(f) && !c.peutEtre.includes(f);

// ---------- Deux familles, et l'intrus ----------
/** Deux familles à ranger dans deux boîtes. Les premières n'ont rien à voir ; les suivantes se ressemblent plus. */
export const DEUX_FAMILLES: { facile: readonly (readonly [FamilleId, FamilleId])[]; proche: readonly (readonly [FamilleId, FamilleId])[] } = {
  facile: [["animal", "fruit"], ["animal", "habit"], ["roule", "fruit"], ["fleur", "animal"], ["musique", "fruit"], ["habit", "roule"], ["animal", "roule"], ["musique", "habit"]],
  proche: [["mer", "ferme"], ["roule", "vole"], ["roule", "eau"], ["oiseau", "mer"], ["bete", "ferme"], ["vole", "eau"], ["fleur", "fruit"], ["oiseau", "bete"]],
};
/** Ce qu'on peut mettre dans la boîte f, en face de la boîte g : jamais une chose qui irait aussi dans l'autre. */
export const pourBoite = (f: FamilleId, g: FamilleId): Chose[] => CHOSES.filter((c) => c.dans.includes(f) && libreDe(c, g));
export function tirerBoites(r: Rng, niveau: "facile" | "proche", n: number): { familles: [FamilleId, FamilleId]; choses: string[] } {
  const [a, b] = r.shuffle(r.pick(DEUX_FAMILLES[niveau]));
  return { familles: [a, b], choses: r.shuffle([...r.shuffle(pourBoite(a, b)).slice(0, n), ...r.shuffle(pourBoite(b, a)).slice(0, n)]).map((c) => c.id) };
}
/** L'intrus : trois choses d'une famille, et une qui n'en est pas. `de` : ce qu'elle est (null : « n'est pas un oiseau »). */
export const INTRUS: readonly { trois: FamilleId; intrus: FamilleId; niveau: 1 | 2 }[] = [
  { trois: "animal", intrus: "fruit", niveau: 1 }, { trois: "fruit", intrus: "animal", niveau: 1 }, { trois: "habit", intrus: "fruit", niveau: 1 }, { trois: "roule", intrus: "fleur", niveau: 1 }, { trois: "fleur", intrus: "roule", niveau: 1 },
  { trois: "musique", intrus: "animal", niveau: 1 }, { trois: "animal", intrus: "musique", niveau: 1 }, { trois: "fruit", intrus: "habit", niveau: 1 },
  { trois: "roule", intrus: "eau", niveau: 2 }, { trois: "eau", intrus: "roule", niveau: 2 }, { trois: "vole", intrus: "roule", niveau: 2 }, { trois: "fruit", intrus: "legume", niveau: 2 }, { trois: "mer", intrus: "ferme", niveau: 2 },
  { trois: "ferme", intrus: "mer", niveau: 2 }, { trois: "oiseau", intrus: "bete", niveau: 2 }, { trois: "bete", intrus: "oiseau", niveau: 2 }, { trois: "fleur", intrus: "fruit", niveau: 2 },
];
/** Y a-t-il une autre réponse défendable que l'intrus ? */
export function autreIntrus(intrus: string, trois: FamilleId, autres: readonly string[]): boolean {
  const i = CHOSE[intrus], l = autres.map((x) => CHOSE[x]), deux = (f: (c: Chose) => boolean) => l.filter(f).length === 2;
  // une autre famille réunit l'intrus et deux des trois autres, le troisième en étant exclu, ou discuté
  if ((Object.keys(FAMILLES) as FamilleId[]).some((f) => f !== trois && !libreDe(i, f) && l.filter((c) => c.dans.includes(f)).length <= 2 && l.filter((c) => !libreDe(c, f)).length >= 2)) return true;
  // un seul animal parmi des choses (le hibou, avec la fusée, le cerf-volant et la moto) ; ou l'intrus est de la couleur de deux autres
  const animal = (c: Chose) => c.dans.includes("animal");
  return (!animal(i) && l.filter(animal).length === 1) || COULEURS(intrus).some((x) => deux((c) => COULEURS(c.id).includes(x)));
}
export function tirerIntrus(r: Rng, niveau: 1 | 2): { trois: FamilleId; famille: FamilleId; intrus: string; choses: string[] } {
  for (;;) {
    const x = r.pick(INTRUS.filter((i) => i.niveau === niveau)), i = r.pick(pourBoite(x.intrus, x.trois)).id, autres = r.shuffle(pourBoite(x.trois, x.intrus)).slice(0, 3).map((c) => c.id);
    if (!autreIntrus(i, x.trois, autres)) return { trois: x.trois, famille: x.intrus, intrus: i, choses: r.shuffle([i, ...autres]) };
  }
}

// ---------- Ce qui va ensemble ----------
export interface Duo { a: string; b: string; monde: string; /** ce qui les lie, dit après la bonne réponse */ lien: string; /** une aide : quand on part de a, quand on part de b ; elle ne nomme pas la réponse */ aides: readonly [string, string] }
interface Moitie { e: string; nom: string; f?: boolean; animal?: boolean; mange?: boolean }
/** Les images des duos : quelques-unes n'ont pas de famille (la porte, l'os, le nid…). */
export const MOITIES: Record<string, Moitie> = {
  cle: { e: "🔑", nom: "la clé", f: true }, porte: { e: "🚪", nom: "la porte", f: true }, chien: { e: "🐕", nom: "le chien", animal: true }, os: { e: "🦴", nom: "l'os", mange: true },
  abeille: { e: "🐝", nom: "l'abeille", f: true, animal: true }, miel: { e: "🍯", nom: "le miel", mange: true }, vache: { e: "🐄", nom: "la vache", f: true, animal: true }, lait: { e: "🥛", nom: "le lait", mange: true },
  poule: { e: "🐔", nom: "la poule", f: true, animal: true }, oeuf: { e: "🥚", nom: "l'œuf", mange: true }, pluie: { e: "🌧", nom: "la pluie", f: true }, parapluie: { e: "☂", nom: "le parapluie" },
  pied: { e: "🦶", nom: "le pied" }, chaussure: { e: "👟", nom: "la chaussure", f: true }, neige: { e: "🌨", nom: "la neige", f: true }, luge: { e: "🛷", nom: "la luge", f: true },
  oiseau: { e: "🐦", nom: "l'oiseau", animal: true }, nid: { e: "🪹", nom: "le nid" }, feu: { e: "🔥", nom: "le feu" }, pompiers: { e: "🚒", nom: "le camion des pompiers" },
  astronaute: { e: "🧑‍🚀", nom: "l'astronaute" }, fusee: { e: "🚀", nom: "la fusée", f: true }, princesse: { e: "👸", nom: "la princesse", f: true }, chateau: { e: "🏰", nom: "le château" },
  peinture: { e: "🎨", nom: "la peinture", f: true }, tableau: { e: "🖼", nom: "le tableau" }, singe: { e: "🐵", nom: "le singe", animal: true }, banane: { e: "🍌", nom: "la banane", f: true, mange: true },
  bougie: { e: "🕯", nom: "la bougie", f: true }, gateau: { e: "🎂", nom: "le gâteau", mange: true }, bain: { e: "🛁", nom: "le bain" }, savon: { e: "🧼", nom: "le savon" },
  aimant: { e: "🧲", nom: "l'aimant" }, vis: { e: "🔩", nom: "la vis", f: true }, telescope: { e: "🔭", nom: "le télescope" }, planete: { e: "🪐", nom: "la planète", f: true },
  lapin: { e: "🐇", nom: "le lapin", animal: true }, carotte: { e: "🥕", nom: "la carotte", f: true, mange: true }, lampe: { e: "🔦", nom: "la lampe de poche", f: true }, pile: { e: "🔋", nom: "la pile", f: true },
};
const D = (a: string, b: string, monde: string, lien: string, deA: string, deB: string): Duo => ({ a, b, monde, lien, aides: [deA, deB] });
export const DUOS: Duo[] = [
  D("cle", "porte", "maison", "La clé ouvre la porte.", "La clé sert à ouvrir quelque chose.", "La porte est fermée. Comment l'ouvrir ?"),
  D("chien", "os", "chien", "Le chien ronge son os.", "Le chien aime ronger quelque chose.", "Qui aime ronger un os ?"),
  D("abeille", "miel", "jardin", "L'abeille fabrique le miel.", "Que fabrique l'abeille, dans sa ruche ?", "Qui fabrique le miel, dans une ruche ?"),
  D("vache", "lait", "ferme", "La vache donne du lait.", "Que donne la vache à la fermière ?", "Quel animal nous donne du lait ?"),
  D("poule", "oeuf", "ferme", "La poule pond des œufs.", "Que pond la poule ?", "Qui a pondu l'œuf ?"),
  D("pluie", "parapluie", "temps", "Sous la pluie, on ouvre son parapluie.", "Que prend-on, pour marcher sous la pluie sans être mouillé ?", "Quand est-ce qu'on ouvre le parapluie ?"),
  D("pied", "chaussure", "corps", "Au pied, on met une chaussure.", "Que met-on au pied, pour marcher dehors ?", "Où est-ce qu'on met la chaussure ?"),
  D("neige", "luge", "temps", "Sur la neige, on glisse avec la luge.", "Avec quoi est-ce qu'on glisse sur la neige ?", "Sur quoi glisse la luge, en hiver ?"),
  D("oiseau", "nid", "ferme", "L'oiseau fait son nid.", "Où l'oiseau pose-t-il ses œufs ?", "Qui a construit le nid, avec des brindilles ?"),
  D("feu", "pompiers", "feu", "Les pompiers éteignent le feu.", "Qui vient éteindre le feu ?", "Que vont éteindre les pompiers ?"),
  D("astronaute", "fusee", "ciel", "L'astronaute part dans la fusée.", "Dans quoi part l'astronaute ?", "Qui voyage dans la fusée ?"),
  D("princesse", "chateau", "conte", "La princesse habite dans le château.", "Où habite la princesse ?", "Qui habite dans le château ?"),
  D("peinture", "tableau", "art", "Avec de la peinture, on fait un tableau.", "Que fait un peintre, avec de la peinture ?", "Avec quoi est-ce qu'on fait le tableau ?"),
  D("singe", "banane", "jungle", "Le singe mange une banane.", "Que mange le singe ?", "Qui adore manger des bananes ?"),
  D("bougie", "gateau", "fete", "On souffle les bougies du gâteau.", "Où est-ce qu'on pose les bougies, à un anniversaire ?", "Que souffle-t-on sur le gâteau d'anniversaire ?"),
  D("bain", "savon", "eau", "Dans le bain, on se lave avec du savon.", "Avec quoi est-ce qu'on se lave, dans le bain ?", "Où est-ce qu'on se lave avec du savon ?"),
  D("aimant", "vis", "outil", "L'aimant attire la vis en fer.", "L'aimant attire le fer. Qu'est-ce qui est en fer ?", "La vis est en fer. Qu'est-ce qui attire le fer ?"),
  D("telescope", "planete", "ciel", "Avec le télescope, on regarde les planètes.", "Que regarde-t-on avec le télescope ?", "La planète est très loin. Avec quoi est-ce qu'on la voit ?"),
  D("lapin", "carotte", "jardin", "Le lapin croque la carotte.", "Que croque le lapin ?", "Qui aime croquer une carotte ?"),
  D("lampe", "pile", "outil", "La pile fait marcher la lampe.", "Que met-on dans la lampe, pour qu'elle s'allume ?", "Qu'est-ce que la pile fait marcher ?"),
];
/** Ceux qui demandent d'en savoir plus : pas dans « Premiers pas » (3-4 ans). */
export const DUOS_DURS: readonly string[] = ["aimant", "telescope", "lampe", "peinture"];
/** Des mondes trop proches : la bougie brûle comme le feu, le bain et la pluie mouillent, la nuit la lampe éclaire… */
const PROCHES: readonly (readonly [string, string])[] = [["feu", "fete"], ["eau", "temps"], ["temps", "corps"], ["ferme", "jardin"], ["ferme", "chien"], ["jardin", "chien"], ["jungle", "jardin"], ["ferme", "jungle"], ["ciel", "outil"], ["outil", "maison"], ["maison", "conte"], ["feu", "outil"], ["outil", "fete"], ["art", "maison"], ["art", "conte"], ["eau", "corps"], ["feu", "eau"], ["feu", "temps"], ["ferme", "fete"], ["feu", "maison"], ["ciel", "temps"], ["ciel", "feu"], ["temps", "outil"], ["feu", "conte"], ["corps", "conte"], ["fete", "conte"]];
/** Et des images qui iraient quand même ensemble, d'un monde à l'autre : le chien vole les chaussures et tire les traîneaux, la carotte fait
 *  le nez du bonhomme de neige, on peint les œufs de Pâques, un aimant tient sur le tableau de la classe… */
const DEFENDABLES: Record<string, string> = {
  chien: "chaussure luge pompiers neige bain savon", os: "pied", lait: "feu", poule: "feu", oeuf: "peinture feu neige", pluie: "carotte", parapluie: "porte", banane: "pied chaussure", carotte: "neige feu", lapin: "feu", princesse: "neige luge", chateau: "neige",
  oiseau: "fusee telescope", abeille: "fusee pompiers", nid: "feu pompiers", peinture: "savon", tableau: "aimant vis",
};
const vontEnsemble = (a: string, b: string) => [[a, b], [b, a]].some(([x, y]) => !!DEFENDABLES[x]?.split(" ").includes(y));
const memeMonde = (a: string, b: string) => a === b || PROCHES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
/** Des réponses fausses qui sont vraiment fausses : d'un autre monde ; et rien à manger, ni d'autre animal, quand on parle d'un animal
 *  (le chien aussi mangerait du gâteau), ni quand la réponse se mange. */
export function leurresDe(duo: Duo): string[] {
  const vivant = [duo.a, duo.b].some((x) => MOITIES[x].animal || MOITIES[x].mange);
  return DUOS.filter((x) => !memeMonde(x.monde, duo.monde)).flatMap((x) => [x.a, x.b]).filter((x) => (!vivant || (!MOITIES[x].animal && !MOITIES[x].mange)) && !vontEnsemble(x, duo.a) && !vontEnsemble(x, duo.b));
}
/** Une moitié, son autre moitié, et des leurres, chacun d'un duo différent (la clé et la porte iraient ensemble). */
export function tirerDuo(r: Rng, n: number, duo = r.pick(DUOS), deA = r.next() < 0.5): { de: string; vers: string; choix: string[] } {
  const de = deA ? duo.a : duo.b, vers = deA ? duo.b : duo.a, leurres: string[] = [];
  for (const x of r.shuffle(leurresDe(duo))) if (leurres.length < n - 1 && !leurres.some((y) => duoDe(y) === duoDe(x))) leurres.push(x);
  return { de, vers, choix: r.shuffle([vers, ...leurres]) };
}
export const duoDe = (de: string): Duo => DUOS.find((d) => d.a === de || d.b === de)!;

// ---------- Ranger ----------
export interface Serie { id: string; /** un emoji de l'imagier, ou une famille d'images de l'atelier */ image: string; nom: string; f?: boolean; /** du plus court au plus long */ longueur?: boolean }
export const SERIES: Serie[] = [
  { id: "poupees", image: "cassetetes/poupee", nom: "les poupées", f: true }, { id: "crayons", image: "cassetetes/crayon", nom: "les crayons", longueur: true },
  { id: "oursons", image: "🧸", nom: "les oursons" }, { id: "cles", image: "🔑", nom: "les clés", f: true }, { id: "sapins", image: "🌲", nom: "les sapins" }, { id: "etoiles", image: "⭐", nom: "les étoiles", f: true },
  { id: "escargots", image: "🐌", nom: "les escargots" }, { id: "maisons", image: "🏠", nom: "les maisons", f: true }, { id: "fusees", image: "🚀", nom: "les fusées", f: true }, { id: "parapluies", image: "☂", nom: "les parapluies" },
  { id: "poissons", image: "🐟", nom: "les poissons" }, { id: "champignons", image: "🍄", nom: "les champignons" },
];
export const SERIE: Record<string, Serie> = Object.fromEntries(SERIES.map((s) => [s.id, s]));
/** Cinq tailles qui se voient : chacune un quart plus grande que celle d'avant. */
export const TAILLES = [0.4, 0.5, 0.63, 0.8, 1] as const;
/** En vrai, du plus petit au plus grand : chacun est au moins deux fois plus grand que celui d'avant (sa longueur ou sa hauteur, en
 *  centimètres, à peu près : pour les tests, jamais dit). */
export const EN_VRAI: readonly { id: string; tailles: readonly (readonly [string, number])[] }[] = [
  { id: "animaux", tailles: [["fourmi", 0.5], ["souris", 8], ["chat", 45], ["vache", 240], ["elephant", 600], ["baleine", 2000]] },
  { id: "jardin", tailles: [["coccinelle", 0.7], ["escargot", 4], ["lapin", 40], ["mouton", 130], ["girafe", 450]] },
  { id: "route", tailles: [["velo", 170], ["voiture", 420], ["bus", 1200], ["paquebot", 25000]] },
  { id: "pousses", tailles: [["cerises", 2], ["pomme", 8], ["tournesol", 180], ["girafe", 450]] },
];

// ---------- La balance ----------
export interface Peser { id: string; e: string; nom: string; f?: boolean; pl?: boolean; /** en grammes, à peu près */ g: number }
const P = (id: string, e: string, nom: string, g: number): Peser => ({ id, e, nom, g, f: nom.startsWith("la "), pl: nom.startsWith("les ") });
export const A_PESER: Peser[] = [
  P("plume", "🪶", "la plume", 1), P("feuille", "🍁", "la feuille", 1), P("ballon", "🎈", "le ballon", 3), P("cle", "🔑", "la clé", 20), P("fraise", "🍓", "la fraise", 20), P("chaussettes", "🧦", "les chaussettes", 60),
  P("oeuf", "🥚", "l'œuf", 60), P("chapeau", "👒", "le chapeau de paille", 100), P("pomme", "🍎", "la pomme", 150), P("cerfvolant", "🪁", "le cerf-volant", 150), P("caillou", "🪨", "le caillou", 700),
  P("marteau", "🔨", "le marteau", 600), P("livres", "📚", "les livres", 2000), P("brique", "🧱", "la brique", 2500), P("citrouille", "🎃", "la citrouille", 5000), P("ancre", "⚓", "l'ancre", 8000),
];
export const PESE: Record<string, Peser> = Object.fromEntries(A_PESER.map((x) => [x.id, x]));
/** Deux choses qu'on peut comparer sans balance : l'une pèse au moins trois fois plus que l'autre. */
export const PAIRES_PESEES: readonly (readonly [string, string])[] = A_PESER.flatMap((a) => A_PESER.filter((b) => a.g >= 3 * b.g).map((b) => [a.id, b.id] as const));
/** « À ton avis, qu'est-ce qui est le plus lourd ? » Le plus souvent, un piège : le grand est léger, le petit est lourd. */
export const DEVINETTES: readonly { grand: string; petit: string; ditGrand: string; ditPetit: string; piege: boolean }[] = [
  { grand: "ballon", petit: "caillou", ditGrand: "le grand ballon", ditPetit: "le petit caillou", piege: true },
  { grand: "cerfvolant", petit: "marteau", ditGrand: "le grand cerf-volant", ditPetit: "le petit marteau", piege: true },
  { grand: "plume", petit: "pomme", ditGrand: "la grande plume", ditPetit: "la petite pomme", piege: true },
  { grand: "feuille", petit: "cle", ditGrand: "la grande feuille", ditPetit: "la petite clé", piege: true },
  { grand: "chapeau", petit: "brique", ditGrand: "le grand chapeau de paille", ditPetit: "la petite brique", piege: true },
  { grand: "chaussettes", petit: "marteau", ditGrand: "les grandes chaussettes", ditPetit: "le petit marteau", piege: true },
  { grand: "ballon", petit: "oeuf", ditGrand: "le grand ballon", ditPetit: "le petit œuf", piege: true },
  { grand: "citrouille", petit: "fraise", ditGrand: "la grosse citrouille", ditPetit: "la petite fraise", piege: false },
  { grand: "brique", petit: "plume", ditGrand: "la grosse brique", ditPetit: "la petite plume", piege: false },
  { grand: "livres", petit: "feuille", ditGrand: "les gros livres", ditPetit: "la petite feuille", piege: false },
];
/** Deux cadeaux pareils : ce qui est caché dedans, le lourd puis le léger. */
export const CADEAUX: readonly (readonly [string, string])[] = [["brique", "plume"], ["marteau", "feuille"], ["livres", "fraise"], ["caillou", "plume"], ["brique", "oeuf"], ["livres", "chaussettes"]];
/** Des jouets sans poids connu d'avance : c'est la balance qui le dit. */
export const JOUETS: readonly { id: string; e: string; nom: string; f?: boolean }[] = [
  { id: "ourson", e: "🧸", nom: "l'ourson" }, { id: "robot", e: "🤖", nom: "le robot" }, { id: "train", e: "🚂", nom: "le petit train" }, { id: "auto", e: "🚗", nom: "la petite voiture", f: true }, { id: "canard", e: "🦆", nom: "le canard" },
  { id: "tambour", e: "🥁", nom: "le tambour" }, { id: "dino", e: "🦕", nom: "le dinosaure" }, { id: "bateau", e: "⛵", nom: "le petit bateau" },
];
export const JOUET: Record<string, (typeof JOUETS)[number]> = Object.fromEntries(JOUETS.map((j) => [j.id, j]));
/** Le dessin de la balance (scripts/illustration/cassetetes.py) : son cadre, la longueur d'un bras, le dessus des plateaux. */
export const CADRE_BALANCE = [640, 440] as const, BRAS_BALANCE = 214, PLATEAU_BALANCE = 190;
/** De combien le fléau penche (en degrés, vers la droite) : un peu plus quand l'écart grandit, jamais plus de 13. */
export const penche = (gauche: number, droite: number) => { const d = droite - gauche; return d === 0 ? 0 : Math.sign(d) * Math.min(13, 4 + 2 * Math.abs(d)); };

// ---------- Les grilles ----------
/** Des images qu'on ne confond pas : quatre couleurs, quatre formes. */
export const JEUX_DE_GRILLE: readonly { id: string; images: readonly string[] }[] = [
  { id: "fruits", images: ["pomme", "banane", "raisin", "orange"] },
  { id: "betes", images: ["coccinelle", "abeille", "chenille", "fourmi"] },
  { id: "animaux", images: ["grenouille", "cochon", "elephant", "poisson"] },
  { id: "roues", images: ["voiture", "tracteur", "bus", "trottinette"] },
  { id: "jouets", images: ["ourson", "robot", "canard", "bateau"] },
  { id: "musique", images: ["guitare", "violon", "trompette", "accordeon"] },
];
/** Le nom et l'image de ce qui remplit une grille : une chose, ou un jouet. */
export const imageDeGrille = (id: string): { e: string; nom: string } => JOUET[id] ?? CHOSE[id];
export type Grille = (string | null)[];
const cote = (g: Grille) => Math.round(Math.sqrt(g.length));
export const ligneDe = (g: Grille, i: number): number[] => { const n = cote(g), l = Math.floor(i / n); return Array.from({ length: n }, (_, k) => l * n + k); };
export const colonneDe = (g: Grille, i: number): number[] => { const n = cote(g), c = i % n; return Array.from({ length: n }, (_, k) => k * n + c); };
/** Les images encore possibles dans une case : ni sur sa ligne, ni dans sa colonne. */
export function possibles(g: Grille, i: number, images: readonly string[]): string[] {
  const pris = new Set([...ligneDe(g, i), ...colonneDe(g, i)].map((k) => g[k]).filter(Boolean));
  return images.filter((x) => !pris.has(x));
}
/** Les cases vides où une seule image va : c'est par elles qu'on commence. */
export const casesFaciles = (g: Grille, images: readonly string[]): number[] => g.flatMap((x, i) => (x === null && possibles(g, i, images).length === 1 ? [i] : []));
/** La grille se remplit-elle d'elle-même, une case facile après l'autre ? Alors elle n'a qu'une solution. */
export function seRemplit(g: Grille, images: readonly string[]): boolean {
  const h = [...g];
  for (;;) {
    if (!h.includes(null)) return true;
    const f = casesFaciles(h, images);
    if (!f.length) return false;
    for (const i of f) { const p = possibles(h, i, images); if (p.length !== 1) return false; h[i] = p[0]; }
  }
}
/** Une grille complète, où chaque image vient une fois par ligne et par colonne ; puis des cases vidées, tant qu'on peut encore la
 *  remplir sans deviner. */
export function fabriquerGrille(r: Rng, n: 3 | 4, trous: number, jeu = r.pick(JEUX_DE_GRILLE)): { jeu: string; images: string[]; solution: string[]; depart: Grille } {
  const images = r.shuffle(jeu.images).slice(0, n), l = r.shuffle([...Array(n).keys()]), c = r.shuffle([...Array(n).keys()]);
  // à quatre, deux sortes de carrés : celui qui tourne, et celui qui échange deux par deux
  const paire = n === 4 && r.next() < 0.5, solution = l.flatMap((i) => c.map((j) => images[paire ? i ^ j : (i + j) % n]));
  const depart: Grille = [...solution];
  let restent = trous;
  for (const i of r.shuffle([...Array(n * n).keys()])) {
    if (!restent) break;
    depart[i] = null;
    if (seRemplit(depart, images)) restent--; else depart[i] = solution[i];
  }
  return { jeu: jeu.id, images, solution, depart };
}

// ---------- Trouver qui c'est ----------
/** Un indice : un trait, qu'on a ou qu'on n'a pas. */
export interface Indice { trait: string; non?: boolean }
export interface Trait { /** « Il a un chapeau. » */ oui: string; /** « Il n'a pas de chapeau. » */ non: string; /** l'aide : « Regarde d'abord ceux qui ont un chapeau. » */ ceux: string; sans: string; image: string }
// Les cousins de Rico : tout se voit.
export const TRAITS_COUSINS: Record<string, Trait> = {
  chapeau: { oui: "Il a un chapeau.", non: "Il n'a pas de chapeau.", ceux: "ceux qui ont un chapeau", sans: "ceux qui n'ont pas de chapeau", image: "cassetetes/signe-chapeau" },
  lunettes: { oui: "Il a des lunettes.", non: "Il n'a pas de lunettes.", ceux: "ceux qui ont des lunettes", sans: "ceux qui n'ont pas de lunettes", image: "cassetetes/signe-lunettes" },
  rouge: { oui: "Son écharpe est rouge.", non: "Son écharpe n'est pas rouge.", ceux: "ceux qui ont une écharpe rouge", sans: "ceux qui n'ont pas d'écharpe rouge", image: "cassetetes/signe-rouge" },
  bleue: { oui: "Son écharpe est bleue.", non: "Son écharpe n'est pas bleue.", ceux: "ceux qui ont une écharpe bleue", sans: "ceux qui n'ont pas d'écharpe bleue", image: "cassetetes/signe-bleue" },
  jaune: { oui: "Son écharpe est jaune.", non: "Son écharpe n'est pas jaune.", ceux: "ceux qui ont une écharpe jaune", sans: "ceux qui n'ont pas d'écharpe jaune", image: "cassetetes/signe-jaune" },
  fleur: { oui: "Il tient une fleur.", non: "Il ne tient pas de fleur.", ceux: "ceux qui tiennent une fleur", sans: "ceux qui ne tiennent pas de fleur", image: "cassetetes/signe-fleur" },
};
/** Un cousin : son écharpe (toujours une), et ce qu'il porte. */
export const ECHARPES = ["rouge", "bleue", "jaune"] as const;
export const COUSINS: Record<string, string[]> = Object.fromEntries(ECHARPES.flatMap((e) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
  const t = [e, ...(k & 1 ? ["chapeau"] : []), ...(k & 2 ? ["lunettes"] : []), ...(k & 4 ? ["fleur"] : [])];
  return [t.join("+"), t] as const;
})));
// Les animaux : ce qui se voit sur leur image, ou que l'enfant sait. `flou` : ce qui se discute ; on ne le demande pas à côté d'eux.
export const TRAITS_ANIMAUX: Record<string, Trait> = {
  bec: { oui: "Il a un bec.", non: "Il n'a pas de bec.", ceux: "ceux qui ont un bec", sans: "ceux qui n'ont pas de bec", image: "cassetetes/signe-bec" },
  pattes: { oui: "Il a quatre pattes.", non: "Il n'a pas quatre pattes.", ceux: "ceux qui ont quatre pattes", sans: "ceux qui n'ont pas quatre pattes", image: "cassetetes/signe-pattes" },
  mer: { oui: "Il vit dans la mer.", non: "Il ne vit pas dans la mer.", ceux: "ceux qui vivent dans la mer", sans: "ceux qui ne vivent pas dans la mer", image: "cassetetes/signe-mer" },
  vole: { oui: "Il sait voler.", non: "Il ne sait pas voler.", ceux: "ceux qui savent voler", sans: "ceux qui ne savent pas voler", image: "cassetetes/signe-ailes" },
  gris: { oui: "Il est gris.", non: "Il n'est pas gris.", ceux: "ceux qui sont gris", sans: "ceux qui ne sont pas gris", image: "cassetetes/signe-gris" },
  vert: { oui: "Il est vert.", non: "Il n'est pas vert.", ceux: "ceux qui sont verts", sans: "ceux qui ne sont pas verts", image: "cassetetes/signe-vert" },
  bleu: { oui: "Il est bleu.", non: "Il n'est pas bleu.", ceux: "ceux qui sont bleus", sans: "ceux qui ne sont pas bleus", image: "cassetetes/signe-bleu" },
  rose: { oui: "Il est rose.", non: "Il n'est pas rose.", ceux: "ceux qui sont roses", sans: "ceux qui ne sont pas roses", image: "cassetetes/signe-rose" },
  taches: { oui: "Il a des taches.", non: "Il n'a pas de taches.", ceux: "ceux qui ont des taches", sans: "ceux qui n'ont pas de taches", image: "cassetetes/signe-taches" },
  ferme: { oui: "Il vit à la ferme.", non: "Il ne vit pas à la ferme.", ceux: "ceux qui vivent à la ferme", sans: "ceux qui ne vivent pas à la ferme", image: "cassetetes/signe-ferme" },
  coquille: { oui: "Il porte sa maison sur son dos.", non: "Il ne porte pas sa maison sur son dos.", ceux: "ceux qui portent leur maison sur leur dos", sans: "ceux qui ne portent pas leur maison sur leur dos", image: "cassetetes/signe-coquille" },
};
export interface Suspect { id: string; oui: readonly string[]; flou: readonly string[] }
const S = (id: string, oui: string, flou = ""): Suspect => ({ id, oui: oui.split(" ").filter(Boolean), flou: flou.split(" ").filter(Boolean) });
export const ANIMAUX_SUSPECTS: Suspect[] = [
  S("elephant", "pattes gris"), S("cochon", "pattes rose ferme"), S("crocodile", "pattes vert", "mer bleu taches"), S("tortue", "vert coquille", "bec pattes mer bleu taches"), S("chat", "pattes", "taches ferme"), S("chien", "pattes", "ferme"),
  S("vache", "pattes taches ferme", "gris"), S("mouton", "pattes ferme", "gris"), S("chevre", "pattes ferme"), S("girafe", "pattes taches"), S("zebre", "pattes", "gris taches"), S("chameau", "pattes"), S("souris", "gris", "pattes ferme"), S("grenouille", "vert", "pattes mer taches"),
  S("flamant", "bec vole rose", "mer"), S("hibou", "bec vole"), S("aigle", "bec vole"), S("cygne", "bec vole", "mer gris"), S("canard", "bec vole", "mer vert gris ferme"), S("perroquet", "bec vole", "rose bleu taches"),
  S("requin", "mer gris"), S("dauphin", "mer bleu", "bec gris"), S("baleine", "mer bleu", "gris"), S("poisson", "mer bleu"), S("pieuvre", "mer", "bec rose"), S("crabe", "mer", "rose coquille"),
  S("escargot", "coquille"), S("papillon", "vole", "taches"), S("abeille", "vole", "bleu taches ferme"), S("coccinelle", "vole taches", "coquille"), S("chenille", "vert", "pattes taches"), S("fourmi", ""),
];
export const SUSPECT: Record<string, Suspect> = Object.fromEntries(ANIMAUX_SUSPECTS.map((s) => [s.id, s]));
export const cousin = (id: string): Suspect => ({ id, oui: COUSINS[id], flou: [] });
export const correspond = (s: Suspect, i: Indice) => s.oui.includes(i.trait) !== !!i.non;
export const restent = (l: readonly Suspect[], indices: readonly Indice[]) => l.filter((s) => indices.every((i) => correspond(s, i)));
/** Des suspects, celui qu'on cherche, et les indices qu'il faut pour le trouver : tous servent, un de moins et on ne saurait pas. On
 *  choisit d'abord qui se cache, puis ses indices, puis les autres : chacun a autant de chances de se cacher. */
export function tirerEnquete(r: Rng, genre: "cousins" | "animaux", combien: number, nIndices: 2 | 3): { suspects: string[]; coupable: string; indices: Indice[] } {
  const tous = genre === "cousins" ? Object.keys(COUSINS).map(cousin) : ANIMAUX_SUSPECTS, traits = Object.keys(genre === "cousins" ? TRAITS_COUSINS : TRAITS_ANIMAUX);
  for (;;) {
    const x = r.pick(tous);
    for (let essai = 0; essai < 12; essai++) {
      // au moins un « il a », au moins un « il n'a pas » ; aucun ne se discute, ni pour lui, ni pour les autres
      const l = r.shuffle(traits.filter((t) => !x.flou.includes(t))).slice(0, nIndices), indices = l.map((trait): Indice => (x.oui.includes(trait) ? { trait } : { trait, non: true }));
      if (!indices.some((i) => !i.non) || !indices.some((i) => i.non)) continue;
      const autres = r.shuffle(tous.filter((s) => s !== x && !l.some((t) => s.flou.includes(t)) && indices.some((i) => !correspond(s, i))));
      // chaque indice sert : quelqu'un suit tous les autres, et pas lui
      const temoins = indices.map((i) => autres.find((s) => indices.every((j) => correspond(s, j) === (j !== i))));
      if (temoins.some((t) => !t) || autres.length < combien - 1) continue;
      // « il a quatre pattes » est vrai de tant d'animaux qu'il ouvrirait trois enquêtes sur quatre, à trois indices : une fois sur
      // deux, un autre animal se cache
      if (nIndices === 3 && l.includes("pattes") && x.oui.includes("pattes") && r.next() < 0.5) break;
      const suspects = [x, ...(temoins as Suspect[]), ...autres.filter((s) => !temoins.includes(s))].slice(0, combien);
      // on commence par ce qu'il a : c'est le plus facile à chercher
      return { suspects: r.shuffle(suspects).map((s) => s.id), coupable: x.id, indices: [...indices.filter((i) => !i.non), ...indices.filter((i) => i.non)] };
    }
  }
}

// ---------- La tour de Rico : qui habite à quel étage ? ----------
/** étage : 0 en bas, 1 au milieu, 2 en haut. « au-dessus », « en dessous » : plus haut, plus bas (pas forcément juste à côté). */
export type IndiceTour = { qui: string; etage: number; non?: boolean } | { qui: string; sens: "dessus" | "dessous"; de: string };
export const HABITANTS = ["chat", "chien", "lapin", "souris", "hibou", "tortue"] as const;
const ETAGES = ["tout en bas", "au milieu", "tout en haut"];
export const ditTour = (i: IndiceTour): string => {
  const qui = Maj(CHOSE[i.qui].nom);
  return "etage" in i ? `${qui} ${i.non ? "n'habite pas" : "habite"} ${ETAGES[i.etage]}.` : `${qui} habite ${i.sens === "dessus" ? "au-dessus" : "en dessous"} ${du(CHOSE[i.de].nom)}.`;
};
/** Est-ce vrai de cette tour ? (tour[0] : qui est en bas) */
export const vraiTour = (tour: readonly string[], i: IndiceTour) => ("etage" in i ? (tour[i.etage] === i.qui) !== !!i.non : i.sens === "dessus" ? tour.indexOf(i.qui) > tour.indexOf(i.de) : tour.indexOf(i.qui) < tour.indexOf(i.de));
export const toursDe = (l: readonly string[]): string[][] => (l.length <= 1 ? [[...l]] : l.flatMap((x, k) => toursDe([...l.slice(0, k), ...l.slice(k + 1)]).map((t) => [x, ...t])));
export function tirerTour(r: Rng, nIndices: 2 | 3): { habitants: string[]; tour: string[]; indices: IndiceTour[] } {
  for (;;) {
    const tour = r.shuffle(HABITANTS).slice(0, 3), toutes = toursDe(tour), vrais: IndiceTour[] = [];
    for (const qui of tour) {
      for (let etage = 0; etage < 3; etage++) vrais.push(tour[etage] === qui ? { qui, etage } : { qui, etage, non: true });
      for (const de of tour) if (de !== qui) vrais.push({ qui, sens: tour.indexOf(qui) > tour.indexOf(de) ? "dessus" : "dessous", de });
    }
    const indices = r.shuffle(vrais).slice(0, nIndices), reste = (l: readonly IndiceTour[]) => toutes.filter((t) => l.every((i) => vraiTour(t, i))).length;
    // un indice au moins parle de deux habitants, et un seul au plus donne un étage
    if (!indices.some((i) => "sens" in i) || indices.filter((i) => "etage" in i && !i.non).length > 1) continue;
    if (reste(indices) !== 1 || indices.some((_, k) => reste(indices.filter((_, j) => j !== k)) === 1)) continue;
    return { habitants: r.shuffle(tour), tour, indices };
  }
}
