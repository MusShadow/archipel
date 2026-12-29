// Île des Énigmes — « Les casse-têtes de Rico » (livraison 6, lot 6). Six niveaux, treize sortes d'exercices :
//   1. ranger trois choses de la plus petite à la plus grande ; ce qui va ensemble (la clé, la porte) ; deux familles, deux boîtes ;
//   2. ranger cinq choses, ou trois « en vrai » (la fourmi, le chat, l'éléphant) ; l'intrus ; des familles plus proches ;
//   3. la balance : lire laquelle est la plus lourde, deviner (grand ne veut pas dire lourd), trouver dans quel cadeau est la brique ;
//   4. la grille de trois sur trois : jamais deux fois la même image sur une ligne, ni dans une colonne ;
//   5. la grille de quatre sur quatre ; peser un jouet avec des cubes ; deux balances pour trouver le plus lourd des trois ;
//   6. les indices : quel cousin, quel animal, et qui habite à quel étage de la tour.
// Une image posée dans une case où elle pourrait aller, mais où l'on ne peut pas encore le savoir, n'est pas une erreur : Rico
// montre une case plus facile (une aide). Chaque aide nomme ce dont elle parle : après une erreur, elle vient à sa suite, et « il »
// désignerait l'image touchée. Les grilles et les enquêtes sont fabriquées, avec une seule solution (src/cassetetes.ts).
import {
  A_PESER, CADEAUX, CHOSE, DEUX_FAMILLES, DEVINETTES, EN_VRAI, FAMILLES, HABITANTS, INTRUS, JOUETS, JOUET, MOITIES, Maj, PAIRES_PESEES, PESE, SERIE, SERIES, SUSPECT, TAILLES, TRAITS_ANIMAUX, TRAITS_COUSINS, casesFaciles, colonneDe, correspond, cousin, ditTour, duoDe, estDe, fabriquerGrille, imageDeGrille, ligneDe, penche,
  possibles, pourBoite, pronom, restent, tirerBoites, tirerDuo, tirerEnquete, tirerIntrus, tirerTour, toursDe, vraiTour, DUOS, DUOS_DURS, JEUX_DE_GRILLE, type FamilleId, type Grille, type Indice, type IndiceTour, type Suspect,
} from "../cassetetes";
import type { Rng } from "../core";
import { calqueSVG, imgHTML } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { nombreDeChoix, premiersPas } from "../parcours";
import { sfx } from "../services";
import { glow, h, icon } from "../ui";
import { A_ESSAYER, CASSETETES_SCENE_CSS, COFFRE, CUBE, ESSAI, REGLE, REGLE_IMAGES, aPeser, balance, dessin, ditIndice, essaiBalance, etagere, fiches, fichesTour, grille, jouet, regleGrille, coffre, suspects, tour, traitDe, vague, type Balance, type VueGrille, type VueTour } from "./cassetetes_scene";
import { ecarter, eclairer, etats, ramener, type Etat } from "./etats";
import { sortBoard, type SortBoard } from "./glisser";
import { POSER_CSS, poseur, voler } from "./poser";

export type Kind = "ranger" | "vrai" | "ensemble" | "boites" | "intrus" | "peser" | "deviner" | "cadeaux" | "equilibre" | "trois" | "grille" | "qui" | "tour";
export interface CasseTeteItem extends Item {
  kind: Kind;
  /** la bonne réponse, ou ce dont on parle (la série à ranger, le jouet à peser) */
  cible: string;
  /** les réponses proposées, dans l'ordre où elles sont posées */
  choix: string[];
  /** ranger : l'ordre à trouver, et son sens */
  ordre?: string[]; sens?: "monte" | "descend";
  /** ce qui va avec quoi */
  de?: string;
  /** les deux familles des boîtes ; ou celle des trois, puis celle de l'intrus */
  familles?: [FamilleId, FamilleId];
  /** la balance : ce qu'on cherche, et ce qui est à gauche, à droite */
  cherche?: "lourd" | "leger"; paire?: [string, string];
  /** le poids d'un jouet, en cubes ; ou les trois jouets, du plus lourd au plus léger */
  cubes?: number; trois?: [string, string, string]; cote?: boolean;
  images?: string[]; depart?: Grille; solution?: string[];
  genre?: "cousins" | "animaux"; indices?: Indice[];
  etages?: string[]; indicesTour?: IndiceTour[];
}

// ---------- Ce que dit Rico ----------
/** Ce que peut peser un jouet, en cubes. */
const CUBES = [2, 3, 4, 5, 6];
const NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit"];
const adj = (o: { f?: boolean; longueur?: boolean }) => (o.longueur ? { petit: "court", grand: "long" } : o.f ? { petit: "petite", grand: "grande" } : { petit: "petit", grand: "grand" });
type Rangee = { f?: boolean; longueur?: boolean };
const le = (o: Rangee) => (o.f ? "la" : "le");
const premier = (o: Rangee, s: "monte" | "descend") => { const a = adj(o); return s === "monte" ? a.petit : a.grand; };
export const PHRASES_CASSETETES = {
  // ranger
  ranger: (nom: string, o: Rangee, s: "monte" | "descend") => { const a = adj(o), [x, y] = s === "monte" ? [a.petit, a.grand] : [a.grand, a.petit]; return `Range ${nom}, ${o.f ? "de la" : "du"} plus ${x} ${o.f ? "à la" : "au"} plus ${y}.`; },
  rangeOui: (o: Rangee, s: "monte" | "descend") => { const a = adj(o), [x, y] = s === "monte" ? [a.petit, a.grand] : [a.grand, a.petit]; return `Oui ! ${o.f ? "De la" : "Du"} plus ${x} ${o.f ? "à la" : "au"} plus ${y}.`; },
  ilYEnA: (o: Rangee, s: "monte" | "descend") => `Il y en a ${o.f ? "une" : "un"} plus ${premier(o, s)}.`,
  maintenant: (o: Rangee, s: "monte" | "descend") => `Et maintenant, ${o.f ? "laquelle" : "lequel"} est ${le(o)} plus ${premier(o, s)} ?`,
  regardeTout: (o: Rangee, s: "monte" | "descend") => `Regarde bien. ${o.f ? "Laquelle" : "Lequel"} est ${le(o)} plus ${premier(o, s)} ?`,
  vaLa: (o: Rangee, s: "monte" | "descend") => `${Maj(le(o))} plus ${premier(o, s)} se met à la place qui brille.`,
  pasSaPlace: "Ce n'est pas sa place.", apres: "Et après ?",
  vrai: "Ici, ils ont tous la même taille. Mais en vrai ? Range-les, du plus petit au plus grand.",
  vraiNon: (nom: string) => `En vrai, il y a plus petit que ${nom}.`,
  vraiMaintenant: "Et maintenant, lequel est le plus petit, en vrai ?",
  imagine: "Imagine-les en vrai, tous côte à côte.", vraiPetit: "En vrai, lequel est le plus petit ?",
  // ce qui va ensemble, les familles, l'intrus
  ensemble: (nom: string) => `Qu'est-ce qui va avec ${nom} ?`,
  ca: (nom: string) => `Ça, c'est ${nom}.`,
  histoire: "Raconte une petite histoire, avec l'image du haut. Qu'y a-t-il dans ton histoire ?",
  boites: (a: FamilleId, b: FamilleId) => `Range ${FAMILLES[a].nom} dans une boîte, et ${FAMILLES[b].nom} dans l'autre.`,
  autreBoite: (id: string, f: FamilleId) => { const c = CHOSE[id]; return `${estDe(c, f)} ${Maj(pronom(c))} ${c.pl ? "vont" : "va"} dans l'autre boîte.`; },
  boite: (f: FamilleId) => `${Maj(FAMILLES[f].nom)}.`,
  boitesOui: "Oui ! Tout est bien rangé.",
  prends: "Prends une image, et demande-toi ce que c'est.", boiteBrille: "Cette image va dans la boîte qui brille.",
  intrus: "Trois images vont ensemble. Touche l'intrus : celui qui ne va pas avec les autres.",
  disLeNom: "Dis le nom de chaque image. Lesquelles vont ensemble ?",
  lesAutres: (f: FamilleId) => `Les autres ${FAMILLES[f].des}.`, trois_: (f: FamilleId) => `Il y en a trois qui ${FAMILLES[f].des}.`, ouIntrus: "Où est l'intrus ?", intrusBrille: "L'intrus, c'est l'image qui brille.",
  // la balance
  peser: { lourd: "Regarde la balance. Qu'est-ce qui est le plus lourd ?", leger: "Regarde la balance. Qu'est-ce qui est le plus léger ?" },
  monte: "Ce plateau est monté : c'est le plus léger.", descend: "Ce plateau est descendu : c'est le plus lourd.",
  regle: "Le plus lourd fait descendre la balance.", regleLeger: "Le plus léger monte.",
  quelPlateau: { lourd: "Quel plateau est descendu ?", leger: "Quel plateau est monté ?" },
  bonPlateau: { lourd: "Le plateau le plus bas porte le plus lourd.", leger: "Le plateau le plus haut porte le plus léger." },
  cest: (nom: string, pl?: boolean) => (pl ? `Ce sont ${nom}.` : `C'est ${nom}.`),
  deviner: (a: string, b: string) => `À ton avis, qu'est-ce qui est le plus lourd : ${a}, ou ${b} ?`,
  regardeBalance: "Regarde la balance ! Elle descend de l'autre côté.",
  porte: "Imagine que tu les portes, dans tes deux mains.", grandPasLourd: "Grand, ça ne veut pas dire lourd.", difficile: "Qu'est-ce qui est le plus difficile à porter ?", onPese: "On va les peser. Regarde bien la balance.",
  devinerOui: (lourd: string, leger: string, x: { f?: boolean; pl?: boolean }) => `Oui ! ${Maj(lourd)} ${x.pl ? "sont" : "est"} plus ${x.pl ? "lourds" : x.f ? "lourde" : "lourd"} que ${leger}.`,
  cadeaux: (a: string, b: string, x: string, pl?: boolean) => `Rico a caché ${a} dans un cadeau, et ${b} dans l'autre. Dans quel cadeau ${pl ? "sont" : "est"} ${x} ?`,
  cadeauMonte: "Ce cadeau est monté : il est léger.", cadeauDescend: "Ce cadeau est descendu : il est lourd.",
  lequelLourd: (a: string, b: string) => `Qu'est-ce qui est le plus lourd : ${a}, ou ${b} ?`,
  chercheCadeau: { lourd: "Cherche le cadeau le plus lourd.", leger: "Cherche le cadeau le plus léger." }, cadeauBrille: "Le bon cadeau, c'est celui qui brille.",
  voila: (nom: string) => `Oui ! Voilà ${nom}.`,
  equilibre: (nom: string) => `Combien de cubes faut-il, pour peser autant que ${nom} ? Ajoute des cubes, jusqu'à ce que la balance soit bien droite.`,
  trop: "Il y a trop de cubes. Touche les cubes de la balance, pour en enlever un.",
  ajoute: "Touche le cube, en bas, pour en ajouter un.", encoreLourd: "Le jouet est toujours le plus lourd. Ajoute un cube.", unDePlus: "Un cube de plus.", unDeMoins: "Un cube de moins.", droite: "Quand la balance est droite, les deux côtés pèsent pareil.",
  equilibreOui: (nom: string, n: number) => `Oui ! ${Maj(nom)} pèse autant que ${NOMBRES[n]} cubes.`,
  trois: { lourd: "Regarde les deux balances. Quel jouet est le plus lourd des trois ?", leger: "Regarde les deux balances. Quel jouet est le plus léger des trois ?" },
  troisNon: (nom: string, q: "lourd" | "leger") => `Un autre jouet est plus ${q === "lourd" ? "lourd" : "léger"} que ${nom}.`,
  chaqueBalance: { lourd: "Sur chaque balance, cherche le plus lourd.", leger: "Sur chaque balance, cherche le plus léger." },
  milieu: "Un jouet est sur les deux balances : il n'est ni le plus lourd, ni le plus léger.",
  troisOui: (nom: string, f: boolean | undefined, q: "lourd" | "leger") => `Oui ! C'est ${nom} ${f ? "la" : "le"} plus ${q === "lourd" ? (f ? "lourde" : "lourd") : f ? "légère" : "léger"} des trois.`,
  // la grille
  grille: "Remplis la grille. Sur une ligne, jamais deux fois la même image. Dans une colonne non plus.",
  autresCases: "Remplis les autres cases.", derniereCase: "Remplis la dernière case.",
  ligne: (nom: string) => `Il y a déjà ${nom} sur cette ligne.`, colonne: (nom: string) => `Il y a déjà ${nom} dans cette colonne.`,
  pasEncore: "Peut-être, mais on ne peut pas encore le savoir.",
  uneSeule: "Cherche une case où une seule image peut aller.", plutot: "Regarde plutôt la case qui brille.",
  cetteCase: "Regarde plutôt la case qui brille : qu'y a-t-il déjà sur sa ligne, et dans sa colonne ?",
  dejaLa: "Pour la case qui brille, les images pâles sont déjà prises. Laquelle reste-t-il ?",
  glisseLa: "Mets l'image qui brille dans la case qui brille.",
  grilleOui: "Oui ! La grille est complète.",
  // les indices
  qui: { cousins: "Un cousin de Rico se cache ici. Écoute les indices, et trouve-le !", animaux: "Rico pense à un animal. Écoute les indices, et trouve-le !" },
  celuiLa: "Regarde celui-là.",
  dabord: (t: string) => `Cherche d'abord ${t}.`, voilaCeux: (t: string) => `Voilà ${t}.`, etMaintenant: "Et maintenant, l'autre indice.", unAutre: "Et maintenant, un autre indice.", dernier: "Et maintenant, le dernier indice.",
  cestLui: "Oui, c'est lui !", celuiQuiBrille: "Celui qu'on cherche, c'est celui qui brille.",
  tour: "Trois amis habitent dans la tour. Écoute les indices, et mets chacun à son étage.",
  tourAutres: "Et les autres, où habitent-ils ?", tourDernier: "Il reste un ami. Où habite-t-il ?",
  ecoute: "Écoute encore.", aussi: "Pas là. Mets les indices ensemble.",
  facile: "Commence par l'indice le plus facile.", ou: (nom: string) => `Cherche d'abord où habite ${nom}.`, pasLa: (nom: string) => `Regarde l'étage barré : ${nom} n'habite pas là.`, chezLui: (nom: string) => `${Maj(nom)} habite à l'étage qui brille.`,
  tourOui: "Oui ! Chacun est chez lui.",
  // partout
  encore: "Cherche encore.", uneDeMoins: "Il y a une image de moins. Regarde bien les autres.", brille: "La bonne image, c'est celle qui brille.",
};
const ph = PHRASES_CASSETETES;

// ---------- Les exercices ----------
type Tirage = { ctx: Ctx; r: Rng; level: number };
export const S = { ranger: "ENIG.RANGER", familles: "ENIG.FAMILLES", balance: "ENIG.BALANCE", grille: "ENIG.GRILLE", deduire: "ENIG.DEDUIRE" };
const base = (t: Tirage, kind: Kind, skill: string, difficulty: number, guess: number, form: Item["form"]) => ({ kind, level: t.level, skill, difficulty, guess, form });

/** Ranger des choses d'une même sorte, plus ou moins grandes (n sur les cinq tailles). */
export function rangerItem(t: Tirage, serie: string, n: 3 | 5, sens: "monte" | "descend"): CasseTeteItem {
  const s = SERIE[serie], tailles = n === 5 ? [1, 2, 3, 4, 5] : [1, 3, 5], ordre = (sens === "monte" ? tailles : [...tailles].reverse()).map(String);
  return { ...base(t, "ranger", S.ranger, n === 5 ? 0.1 : -0.5, 0.05, "manipulation"), cible: serie, ordre, sens, choix: melanger(t.r, ordre), prompt: ph.ranger(s.nom, s, sens) };
}
/** Ranger des animaux, des choses, comme ils sont en vrai : sur les images, ils ont tous la même taille. */
export function vraiItem(t: Tirage, trois: readonly string[]): CasseTeteItem {
  return { ...base(t, "vrai", S.ranger, 0.3, 0.1, "image"), cible: trois.join("+"), ordre: [...trois], sens: "monte", choix: melanger(t.r, trois), prompt: ph.vrai };
}
const melanger = (r: Rng, l: readonly string[]) => { for (let i = 0; i < 30; i++) { const m = r.shuffle(l); if (m.some((x, k) => x !== l[k])) return m; } return [...l].reverse(); };
/** Dans « Premiers pas », pas ceux qui demandent d'en savoir plus (l'aimant, le télescope…). */
const duosPour = (ctx: Ctx) => (premiersPas(ctx.profile) ? DUOS.filter((d) => !DUOS_DURS.includes(d.a)) : DUOS);
export function ensembleItem(t: Tirage, duo = t.r.pick(duosPour(t.ctx)), deA?: boolean): CasseTeteItem {
  const n = nombreDeChoix(t.ctx.profile, S.familles, 3), d = tirerDuo(t.r, n, duo, deA);
  return { ...base(t, "ensemble", S.familles, -0.4, 1 / n, "image"), cible: d.vers, de: d.de, choix: d.choix, prompt: ph.ensemble(MOITIES[d.de].nom) };
}
export function boitesItem(t: Tirage, niveau: "facile" | "proche", n: number, voulu?: { familles: [FamilleId, FamilleId]; choses: string[] }): CasseTeteItem {
  const b = voulu ?? tirerBoites(t.r, niveau, n);
  return { ...base(t, "boites", S.familles, niveau === "facile" ? -0.3 : 0.3, 0.1, "manipulation"), cible: b.familles.join("+"), familles: b.familles, choix: b.choses, prompt: ph.boites(...b.familles) };
}
export function intrusItem(t: Tirage, niveau: 1 | 2, voulu?: { trois: FamilleId; famille: FamilleId; intrus: string; choses: string[] }): CasseTeteItem {
  const x = voulu ?? tirerIntrus(t.r, niveau);
  return { ...base(t, "intrus", S.familles, niveau === 1 ? 0.1 : 0.5, 1 / 4, "symbole"), cible: x.intrus, familles: [x.trois, x.famille], choix: x.choses, prompt: ph.intrus };
}
export function peserItem(t: Tirage, lourd: string, leger: string, cherche: "lourd" | "leger"): CasseTeteItem {
  const paire = t.r.shuffle([lourd, leger]) as [string, string];
  return { ...base(t, "peser", S.balance, cherche === "lourd" ? 0.3 : 0.5, 1 / 2, "image"), cible: cherche === "lourd" ? lourd : leger, cherche, paire, choix: paire, prompt: ph.peser[cherche] };
}
export function devinerItem(t: Tirage, d = t.r.pick(DEVINETTES)): CasseTeteItem {
  const dit: Record<string, string> = { [d.grand]: d.ditGrand, [d.petit]: d.ditPetit }, paire = t.r.shuffle([d.grand, d.petit]) as [string, string];
  return { ...base(t, "deviner", S.balance, d.piege ? 0.6 : 0.3, 1 / 2, "recit"), cible: d.piege ? d.petit : d.grand, cherche: "lourd", paire, choix: paire, prompt: ph.deviner(dit[paire[0]], dit[paire[1]]) };
}
export const devinette = (it: CasseTeteItem) => DEVINETTES.find((d) => it.paire!.includes(d.grand) && it.paire!.includes(d.petit))!;
export function cadeauxItem(t: Tirage, [lourd, leger]: readonly [string, string] = t.r.pick(CADEAUX), cherche: "lourd" | "leger" = t.r.next() < 0.6 ? "lourd" : "leger"): CasseTeteItem {
  const paire = t.r.shuffle([lourd, leger]) as [string, string], [a, b] = t.r.shuffle([lourd, leger]), x = cherche === "lourd" ? lourd : leger;
  return { ...base(t, "cadeaux", S.balance, cherche === "lourd" ? 0.7 : 0.9, 1 / 2, "symbole"), cible: x, cherche, paire, choix: paire, prompt: ph.cadeaux(PESE[a].nom, PESE[b].nom, PESE[x].nom, PESE[x].pl) };
}
export function equilibreItem(t: Tirage, id: string, cubes: number): CasseTeteItem {
  return { ...base(t, "equilibre", S.balance, 0.9, 0.3, "manipulation"), cible: id, cubes, choix: [], prompt: ph.equilibre(JOUET[id].nom) };
}
export function troisItem(t: Tirage, trois: [string, string, string], cherche: "lourd" | "leger"): CasseTeteItem {
  return { ...base(t, "trois", S.balance, cherche === "lourd" ? 1.3 : 1.4, 1 / 3, "symbole"), cible: cherche === "lourd" ? trois[0] : trois[2], cherche, trois, cote: t.r.next() < 0.5, choix: t.r.shuffle(trois), prompt: ph.trois[cherche] };
}
export function grilleItem(t: Tirage, n: 3 | 4, trous: number, jeu = t.r.pick(JEUX_DE_GRILLE)): CasseTeteItem {
  const g = fabriquerGrille(t.r, n, trous, jeu), vides = g.depart.filter((x) => x === null).length;
  return { ...base(t, "grille", S.grille, (n === 3 ? 0.7 : 1.1) + 0.08 * vides, 0.05, "symbole"), cible: g.jeu, images: g.images, solution: g.solution, depart: g.depart, choix: g.images, prompt: ph.grille };
}
export function quiItem(t: Tirage, genre: "cousins" | "animaux", combien: number, nIndices: 2 | 3, voulu?: { suspects: string[]; coupable: string; indices: Indice[] }): CasseTeteItem {
  const e = voulu ?? tirerEnquete(t.r, genre, combien, nIndices);
  // (pause : les fiches se lisent après la question, et se relisent après une erreur ; les aides redisent un indice chacune)
  return { ...base(t, "qui", S.deduire, (genre === "cousins" ? 1.2 : 1.5) + (nIndices - 2) * 0.3 + (combien - 4) * 0.1, 1 / combien, "symbole"), cible: e.coupable, genre, indices: e.indices, choix: e.suspects, pause: 250, relire: "erreur", recit: true, prompt: ph.qui[genre] };
}
export function tourItem(t: Tirage, nIndices: 2 | 3, voulu?: { habitants: string[]; tour: string[]; indices: IndiceTour[] }): CasseTeteItem {
  const x = voulu ?? tirerTour(t.r, nIndices);
  return { ...base(t, "tour", S.deduire, 1.5 + (nIndices - 2) * 0.2, 1 / 6, "symbole"), cible: x.tour.join("+"), etages: x.tour, indicesTour: x.indices, choix: x.habitants, pause: 250, relire: "aide", recit: true, prompt: ph.tour };
}

/** Un exercice voulu par un test de bout en bout. */
interface Impose { kind: Kind; serie?: string; n?: number; sens?: "monte" | "descend"; trois?: string[]; de?: string; familles?: [FamilleId, FamilleId]; choses?: string[]; intrus?: string; paire?: [string, string]; cherche?: "lourd" | "leger"; jouet?: string; cubes?: number; genre?: "cousins" | "animaux"; coupable?: string; indices?: Indice[]; tour?: string[]; indicesTour?: IndiceTour[] }
function impose(v: Impose, t: Tirage): CasseTeteItem {
  switch (v.kind) {
    case "ranger": return rangerItem(t, v.serie ?? "poupees", (v.n ?? 3) as 3 | 5, v.sens ?? "monte");
    case "vrai": return vraiItem(t, v.trois ?? ["souris", "chat", "elephant"]);
    case "ensemble": { const d = duoDe(v.de ?? "cle"); return ensembleItem(t, d, d.a === (v.de ?? "cle")); }
    case "boites": return boitesItem(t, "facile", 2, v.familles && v.choses ? { familles: v.familles, choses: v.choses } : undefined);
    case "intrus": return intrusItem(t, 1, v.familles && v.choses && v.intrus ? { trois: v.familles[0], famille: v.familles[1], intrus: v.intrus, choses: v.choses } : undefined);
    case "peser": return peserItem(t, ...(v.paire ?? ["brique", "plume"]) as [string, string], v.cherche ?? "lourd");
    case "deviner": return devinerItem(t, v.paire ? DEVINETTES.find((d) => v.paire!.includes(d.grand) && v.paire!.includes(d.petit)) : DEVINETTES[0]);
    case "cadeaux": return cadeauxItem(t, v.paire ?? CADEAUX[0], v.cherche ?? "lourd");
    case "equilibre": return equilibreItem(t, v.jouet ?? "ourson", v.cubes ?? 3);
    case "trois": return troisItem(t, (v.trois ?? ["ourson", "robot", "canard"]) as [string, string, string], v.cherche ?? "lourd");
    case "grille": { const n = (v.n === 4 ? 4 : 3) as 3 | 4; return grilleItem(t, n, n === 4 ? 5 : 3); }
    case "qui": return quiItem(t, v.genre ?? "cousins", v.n ?? 4, 2, v.choses && v.coupable && v.indices ? { suspects: v.choses, coupable: v.coupable, indices: v.indices } : undefined);
    default: return tourItem(t, 2, v.tour && v.indicesTour ? { habitants: [...v.tour].sort(), tour: v.tour, indices: v.indicesTour } : undefined);
  }
}
const vus = (ctx: Ctx, skill: string) => ctx.profile.skills?.[skill]?.n ?? 0;
/** L'enfant est à l'aise : assez d'exercices, et plutôt réussis (quatre enquêtes ratées ne rendent pas la suivante plus dure). */
const aLAise = (ctx: Ctx, skill: string, n: number) => vus(ctx, skill) >= n && (ctx.profile.skills[skill].theta ?? 0) >= 0;

// ---------- Ce que voit l'enfant ----------
interface EtatCT extends Etat {
  boites?: SortBoard; balance?: Balance; grille?: VueGrille; etat?: Grille; tour?: VueTour; logis?: (string | null)[]; ote?: Set<string>;
  /** ranger : ce qui reste à ranger, et où */
  reste?: { prochain: string; place: HTMLElement }; ajouter?: () => void; enlever?: () => void; ecart?: () => number; peser?: () => void; /** deviner : la balance a-t-elle déjà pesé ? */ pese?: () => boolean;
  /** la tour : l'ami qu'on vient de mettre au mauvais étage */
  essaye?: string;
}
const E = etats<EtatCT>();
const enfants = (row: Element, sel = "[data-t]") => () => Array.from(row.querySelectorAll<HTMLElement>(sel));
/** Des images à toucher. `choisir` reçoit celle qu'on a touchée. */
function images(cls: string, ids: readonly string[], html: (id: string) => string, nom: (id: string) => string, choisir: (id: string, b: HTMLElement) => void): HTMLElement {
  return h("div", { class: `ct-cartes ${cls}` }, ...ids.map((id) => {
    const b = h("button", { type: "button", class: "card ct-carte", "data-t": id, "aria-label": Maj(nom(id)), html: html(id) });
    b.addEventListener("click", () => choisir(id, b));
    return b;
  }));
}
const redire = (view: View) => (t: string) => { if (view.reecouter) view.reecouter(t); else void view.say(t); };

function rendreRanger(item: CasseTeteItem, view: View) {
  const vrai = item.kind === "vrai", s = vrai ? {} : SERIE[item.cible], sens = item.sens!, ordre = item.ordre!;
  const pieces = item.choix.map((id) => {
    if (vrai) return { id, html: dessin(CHOSE[id].e), nom: Maj(CHOSE[id].nom), taille: 0.76 };
    const k = Number(id), x = SERIE[item.cible];
    return { id, html: x.image.includes("/") ? imgHTML(`${x.image}-${id}`) : dessin(x.image), nom: `Taille ${k}`, taille: TAILLES[k - 1] };
  });
  const el = etagere({ pieces, sens, label: "L'étagère" });
  const faits = new Set<string>(), vols: Promise<void>[] = [], vides = () => el.places().map((p) => Number(p.dataset.place));
  let fautes = 0;
  const question = () => (faits.size === ordre.length - 1 ? ph.apres : faits.size ? (vrai ? ph.vraiMaintenant : ph.maintenant(s, sens)) : item.prompt);
  const suivant = () => { const k = vides()[0]; return { prochain: ordre[k], place: el.places()[0] }; };
  async function poser(b: HTMLElement, place: HTMLElement | null) {
    const id = b.dataset.t!, k = place ? Number(place.dataset.place) : vides()[0];
    if (id !== ordre[k]) {
      // au bout qu'on remplit : il y a plus petit ; ailleurs, ce n'est pas sa place
      const non = k !== vides()[0] ? ph.pasSaPlace : vrai ? ph.vraiNon(CHOSE[id].nom) : ph.ilYEnA(s, sens);
      fautes++; E.rater(view, b, `${non} ${ph.encore}`, non); return;
    }
    // (tout compte dès le toucher : l'enfant qui va vite en pose une autre pendant que celle-ci vole)
    faits.add(id); sfx.tap();
    const n = faits.size, avant = fautes, foyer = document.activeElement === b, vol = el.poser(id, k);
    vols.push(vol);
    if (n < ordre.length) { ramener(el.pieces()); E.de(view)!.reste = suivant(); view.etape?.(question()); if (foyer) el.pieces()[0].focus(); }
    await vol;
    if (!el.el.isConnected || n < faits.size) return;
    // (une erreur depuis : c'est elle qu'on dit)
    if (n < ordre.length) { if (avant === fautes) void view.say(ph.apres); return; }
    await Promise.all(vols);
    view.finJouee?.(vague(el.rangees())); view.answer(true, el.el.querySelector(".ct-haut"));
  }
  poseur(el.el, { pieces: el.pieces, places: el.places, direct: true, actif: () => faits.size < ordre.length, poser: (b, l) => void poser(b, l) });
  E.poser(view, { cartes: el.pieces, question, reste: suivant() }, el.el);
}

function rendreBoites(item: CasseTeteItem, view: View) {
  const [a, b] = item.familles!, dedans = (f: FamilleId, g: FamilleId) => (id: string) => pourBoite(f, g).some((c) => c.id === id);
  const answers = Object.fromEntries(item.choix.map((id) => [id, dedans(a, b)(id) ? a : b]));
  // sur l'étiquette, deux images de la famille, qui ne sont pas à ranger
  const exemples = (f: FamilleId, g: FamilleId) => pourBoite(f, g).filter((c) => !item.choix.includes(c.id)).slice(0, 2).map((c) => dessin(c.e)).join("");
  const art = (f: FamilleId, g: FamilleId, c: string) => `<span class="ct-boite">${imgHTML(`cassetetes/boite-${c}`)}<span class="ct-etiquette">${exemples(f, g)}</span></span>`;
  const board = sortBoard(view, {
    zones: [[a, b, "bleue"], [b, a, "orange"]].map(([f, g, c]) => ({ id: f, label: Maj(FAMILLES[f as FamilleId].nom), art: art(f as FamilleId, g as FamilleId, c), say: ph.boite(f as FamilleId) })),
    things: item.choix.map((id) => ({ id, art: dessin(CHOSE[id].e), name: Maj(CHOSE[id].nom) })), answers, trayCls: "ct-table", zonesCls: "ct-boites",
    wrong: (id) => ph.autreBoite(id, answers[id] as FamilleId),
  });
  E.poser(view, { boites: board });
}

/** La balance arrive droite, puis penche : l'enfant voit le plus lourd la faire descendre. */
const apparaitre = (b: Balance, angle: number) => { if (mouvementReduit()) void b.pencher(angle, true); else setTimeout(() => { if (b.el.isConnected) void b.pencher(angle); }, 380); };
const cotesDe = (item: CasseTeteItem) => { const [g, d] = item.paire!, lourd = PESE[g].g > PESE[d].g ? 0 : 1; return { lourd, angle: lourd ? 11 : -11 }; };
function rendrePeser(item: CasseTeteItem, view: View) {
  const { angle } = cotesDe(item), cadeaux = item.kind === "cadeaux";
  let fini = false;
  const b = balance({
    label: "La balance de Rico",
    toucher: (id, el) => {
      if (fini) return;
      if (id !== item.cible) { const non = cadeaux ? (item.cherche === "lourd" ? ph.cadeauMonte : ph.cadeauDescend) : item.cherche === "lourd" ? ph.monte : ph.descend; E.rater(view, el, non, non); return; }
      fini = true;
      if (cadeaux) { el.classList.add("ct-ouvert"); el.innerHTML = `${imgHTML("cassetetes/cadeau-ouvert")}<span class="ct-surprise">${dessin(PESE[id].e)}</span>`; }
      view.answer(true, el);
    },
  });
  const html = (id: string) => (cadeaux ? { id, html: imgHTML("cassetetes/cadeau"), nom: id === item.paire![0] ? "Le cadeau de gauche" : "Le cadeau de droite" } : aPeser(id));
  item.paire!.forEach((id, k) => b.mettre(k as 0 | 1, [html(id)]));
  apparaitre(b, angle);
  E.poser(view, { cartes: enfants(b.el), balance: b }, h("div", { class: "ct-colonne" }, b.el));
}
function rendreDeviner(item: CasseTeteItem, view: View) {
  const d = devinette(item), { angle } = cotesDe(item), taille = (id: string) => (id === d.grand ? 1.32 : 0.62);
  let pese = false, fini = false;
  // (une fois pesées, on peut aussi les toucher sur la balance)
  const choisir = (id: string, el: HTMLElement) => {
    if (fini) return;
    if (id === item.cible) { fini = true; view.finJouee?.(peser()); view.answer(true, el); return; }
    void peser(); E.rater(view, el, ph.regardeBalance, ph.regardeBalance);
  };
  const b = balance({ label: "La balance de Rico", toucher: choisir });
  const row = images("ct-deviner", item.paire!, (id) => `<span class="ct-debout" style="--t:${taille(id) / 1.32}">${dessin(PESE[id].e)}</span>`, (id) => (id === d.grand ? d.ditGrand : d.ditPetit), choisir);
  // les deux choses se posent sur la balance, et elle penche : on vérifie
  async function peser() {
    if (pese) return; pese = true;
    await Promise.all(item.paire!.map((id, k) => voler(row.querySelector<HTMLElement>(`[data-t="${id}"] .ct-debout`)!, b.plateau(k as 0 | 1), dessin(PESE[id].e), 420)));
    item.paire!.forEach((id, k) => b.mettre(k as 0 | 1, [aPeser(id, taille(id))]));
    await b.pencher(angle);
  }
  E.poser(view, { cartes: enfants(row), balance: b, peser: () => void peser(), pese: () => pese }, h("div", { class: "ct-colonne ct-avec" }, b.el, row));
}
function rendreEquilibre(item: CasseTeteItem, view: View) {
  let n = 0, fini = false, tour_ = 0;
  const MAX = 9, but = item.cubes!;
  const b = balance({ label: "La balance de Rico" });
  const poser = () => {
    const foyer = !!document.activeElement?.classList.contains("ct-cubes");
    b.mettre(0, [jouet(item.cible)]); b.mettre(1, []);
    if (n) { const s = h("button", { type: "button", class: "ct-cubes", "data-cubes": String(n), "aria-label": `${NOMBRES[n] ?? n} ${n > 1 ? "cubes" : "cube"} sur la balance : en enlever un`, html: Array.from({ length: n }, () => CUBE).join("") }); s.addEventListener("click", enlever); b.plateau(1).append(s); }
    if (foyer) (b.plateau(1).querySelector<HTMLElement>(".ct-cubes") ?? plus).focus();
  };
  async function changer(d: number) {
    if (fini || n + d < 0 || n + d > MAX) return;
    n += d; const moi = ++tour_; poser(); glow(plus, false); sfx.drum();
    await b.pencher(penche(but, n));
    if (moi !== tour_ || fini || !b.el.isConnected) return;
    if (n === but) { fini = true; view.answer(true, b.el); } else if (n > but && d > 0) void view.say(ph.trop);
  }
  const ajouter = () => void changer(1), enlever = () => void changer(-1);
  const plus = h("button", { type: "button", class: "card ct-carte ct-plus", "aria-label": "Ajouter un cube", html: `${CUBE}<span class="ct-signe-plus">${icon("plus", "#543F8A", 3.4)}</span>` });
  plus.addEventListener("click", () => { if (!fini) ajouter(); });
  poser(); void b.pencher(penche(but, 0), true);
  E.poser(view, { balance: b, ajouter, enlever, ecart: () => but - n, cartes: () => [plus] }, h("div", { class: "ct-colonne ct-avec" }, b.el, h("div", { class: "ct-cartes" }, plus)));
}
function rendreTrois(item: CasseTeteItem, view: View) {
  const [a, m, c] = item.trois!, paires = item.cote ? [[a, m], [m, c]] : [[m, c], [a, m]];
  const choisir = (id: string, el: HTMLElement) => {
    if (id === item.cible) { view.answer(true, el); return; }
    const non = ph.troisNon(JOUET[id].nom, item.cherche!); E.rater(view, el, `${non} ${ph.encore}`, non);
  };
  const balances = paires.map(([lourd, leger], k) => {
    const b = balance({ label: `La balance ${k ? "de droite" : "de gauche"} : ${JOUET[lourd].nom} est plus ${JOUET[lourd].f ? "lourde" : "lourd"} que ${JOUET[leger].nom}`, petite: true, toucher: choisir }), gauche = (k === 0) === !!item.cote;
    b.mettre(gauche ? 0 : 1, [jouet(lourd)]); b.mettre(gauche ? 1 : 0, [jouet(leger)]); apparaitre(b, gauche ? -10 : 10);
    return b.el;
  });
  const row = images("", item.choix, (id) => dessin(JOUET[id].e), (id) => JOUET[id].nom, choisir);
  E.poser(view, { cartes: enfants(row) }, h("div", { class: "ct-colonne" }, h("div", { class: "ct-deux" }, ...balances), row));
}

function rendreGrille(item: CasseTeteItem, view: View) {
  const etat = [...item.depart!], g = grille(etat, item.images!);
  let fini = false, minuteur: ReturnType<typeof setTimeout> | undefined;
  const conflit = (l: number[]) => { clearTimeout(minuteur); g.el.querySelectorAll(".ct-conflit").forEach((x) => x.classList.remove("ct-conflit")); l.forEach((i) => g.case(i).classList.add("ct-conflit")); minuteur = setTimeout(() => l.forEach((i) => g.case(i).classList.remove("ct-conflit")), 2600); };
  const nettoyer = () => { for (const x of [...g.pieces(), ...g.vides()]) { glow(x, false); x.classList.remove("ct-pale"); } g.el.querySelectorAll(".ct-lue").forEach((x) => x.classList.remove("ct-lue")); };
  const scene = h("div", { class: "ct-scene-grille" }, g.el, g.reserve);
  poseur(scene, {
    pieces: g.pieces, places: g.vides, actif: () => !fini,
    poser: (p, l) => {
      const i = Number(l!.dataset.place), id = p.dataset.piece!, nom = imageDeGrille(id).nom;
      if (id === item.solution![i]) {
        etat[i] = id; nettoyer(); g.remplir(i, id); sfx.tap();
        const reste = etat.filter((x) => !x).length; if (reste) { view.etape?.(reste > 1 ? ph.autresCases : ph.derniereCase); return; }
        fini = true; view.finJouee?.(vague(etat.map((_, k) => g.case(k)))); view.answer(true, g.el); return;
      }
      const ligne = ligneDe(etat, i).filter((k) => etat[k] === id), colonne = colonneDe(etat, i).filter((k) => etat[k] === id);
      if (ligne.length || colonne.length) { conflit([...ligne, ...colonne]); const non = ligne.length ? ph.ligne(nom) : ph.colonne(nom); E.rater(view, l!, `${non} ${ph.encore}`, non); return; }
      // elle pourrait y aller : ce n'est pas une erreur, mais rien ne le dit encore
      const e = E.de(view)!; e.rate = ph.pasEncore;
      if (view.aide) view.aide(2); else void view.say(ph.pasEncore);
      e.rate = undefined;
    },
  });
  E.poser(view, { grille: g, etat }, scene);
}

/** Où en est l'enquête : ceux que les premiers indices gardent. */
const lesSuspects = (item: CasseTeteItem): Suspect[] => item.choix.map((id) => (item.genre === "cousins" ? cousin(id) : SUSPECT[id]));
function rendreQui(item: CasseTeteItem, view: View) {
  const f = fiches(item.genre!, item.indices!, redire(view));
  const row = suspects(item.genre!, item.choix, (id, b) => {
    if (id === item.cible) { row.querySelectorAll<HTMLElement>("[data-t]").forEach((x) => { if (x !== b) x.classList.add("ct-pale"); }); view.answer(true, b); return; }
    // le premier indice qu'il ne suit pas : ce qu'il a, ou ce qu'il n'a pas
    const s = lesSuspects(item).find((x) => x.id === id)!, i = item.indices!.find((x) => !correspond(s, x))!, non = `${ph.celuiLa} ${ditIndice(item.genre!, { trait: i.trait, non: !i.non })}`;
    E.rater(view, b, non, non);
  });
  E.poser(view, { cartes: enfants(row) }, h("div", { class: "ct-scene-qui" }, f, row));
}
/** Les tours encore possibles, sachant qui est déjà logé. */
const tours = (item: CasseTeteItem, logis: readonly (string | null)[], indices: readonly IndiceTour[]) => toursDe(item.etages!).filter((t) => logis.every((x, k) => !x || t[k] === x) && indices.every((i) => vraiTour(t, i)));
/** L'ami à chercher d'abord : celui que le moins d'indices suffisent à loger ; à égalité, un autre que celui qu'on vient d'essayer. */
function plusFacile(item: CasseTeteItem, logis: readonly (string | null)[], essaye?: string): string {
  const l = item.indicesTour!, groupes = Array.from({ length: 1 << l.length }, (_, k) => l.filter((_, i) => k & (1 << i)));
  const combien = (id: string) => Math.min(...groupes.filter((g) => new Set(tours(item, logis, g).map((t) => t.indexOf(id))).size === 1).map((g) => g.length));
  return item.etages!.filter((x) => !logis.includes(x)).sort((a, b) => combien(a) - combien(b) || Number(a === essaye) - Number(b === essaye))[0];
}
function rendreTour(item: CasseTeteItem, view: View) {
  const lire = redire(view), v = tour(item.choix, fichesTour(item.indicesTour!, lire)), logis: (string | null)[] = [null, null, null], vols: Promise<void>[] = [];
  poseur(v.el, {
    pieces: v.pieces, places: v.places, actif: () => logis.includes(null), choisie: (p) => lire(`${Maj(CHOSE[p.dataset.piece!].nom)}.`),
    poser: (p, l) => {
      const id = p.dataset.piece!, k = Number(l!.dataset.place);
      if (item.etages![k] === id) {
        logis[k] = id; sfx.tap(); [...v.pieces(), ...v.places()].forEach((x) => glow(x, false)); v.barrer(null);
        vols.push(v.loger(id, k));
        const reste = logis.filter((x) => !x).length;
        if (reste) { view.etape?.(reste > 1 ? ph.tourAutres : ph.tourDernier); return; }
        void Promise.all(vols).then(() => { if (v.el.isConnected) { view.finJouee?.(vague([2, 1, 0].map((e) => v.tete(logis[e]!)!).filter(Boolean))); view.answer(true, v.tour); } });
        return;
      }
      // un seul indice suffit à dire non : Rico le redit. Sinon, il faut les mettre ensemble : une aide, pas une erreur
      const essai = [...logis]; essai[k] = id;
      const i = item.indicesTour!.find((x) => !tours(item, essai, [x]).length);
      if (i) { const non = `${ph.ecoute} ${ditTour(i)}`; E.rater(view, p, non, non); return; }
      const e = E.de(view)!; e.rate = ph.aussi; e.essaye = id;
      if (view.aide) view.aide(2); else void view.say(ph.aussi);
      e.rate = e.essaye = undefined;
    },
  });
  E.poser(view, { tour: v, logis }, v.el);
}

function rendre(item: CasseTeteItem, view: View) {
  switch (item.kind) {
    case "ranger": case "vrai": rendreRanger(item, view); return;
    case "ensemble": {
      const row = images("", item.choix, (id) => dessin(MOITIES[id].e), (id) => MOITIES[id].nom, (id, b) => {
        if (id === item.cible) { view.answer(true, b); return; }
        const non = ph.ca(MOITIES[id].nom); E.rater(view, b, `${non} ${ph.encore}`, non);
      });
      E.poser(view, { cartes: enfants(row) }, h("div", { class: "ct-colonne" }, h("div", { class: "ct-modele", role: "img", "aria-label": Maj(MOITIES[item.de!].nom), html: dessin(MOITIES[item.de!].e) }), row)); return;
    }
    case "boites": rendreBoites(item, view); return;
    case "intrus": {
      const [f] = item.familles!, row = images("ct-quatre", item.choix, (id) => dessin(CHOSE[id].e), (id) => CHOSE[id].nom, (id, b) => {
        if (id === item.cible) { view.answer(true, b); return; }
        const non = estDe(CHOSE[id], f); E.rater(view, b, `${non} ${ph.encore}`, non);
      });
      E.poser(view, { cartes: enfants(row) }, row); return;
    }
    case "peser": case "cadeaux": rendrePeser(item, view); return;
    case "deviner": rendreDeviner(item, view); return;
    case "equilibre": rendreEquilibre(item, view); return;
    case "trois": rendreTrois(item, view); return;
    case "grille": rendreGrille(item, view); return;
    case "qui": rendreQui(item, view); return;
    case "tour": rendreTour(item, view);
  }
}

// ---------- Les aides ----------
function aide(item: CasseTeteItem, step: number, view: View): string {
  const e = E.de(view), cs = e?.cartes?.() ?? [], q = item.cherche ?? "lourd";
  const finale = (texte: string = ph.brille) => { eclairer(cs, item.cible); return texte; };
  const uneDeMoins = () => ecarter(cs, item.cible);
  switch (item.kind) {
    case "ranger": case "vrai": {
      const s = item.kind === "vrai" ? {} : SERIE[item.cible], r = e?.reste;
      if (step <= 1) return item.kind === "vrai" ? ph.imagine : ph.regardeTout(s, item.sens!);
      if (step === 2) { if (r) glow(r.place); return item.kind === "vrai" ? ph.vraiPetit : ph.vaLa(s, item.sens!); }
      if (step === 3 && r && ecarter(cs, r.prochain)) return ph.uneDeMoins;
      if (r) { glow(r.place); eclairer(cs, r.prochain); }
      return ph.brille;
    }
    case "ensemble": {
      const d = duoDe(item.de!);
      if (step <= 1) return ph.histoire;
      if (step === 2) return d.aides[item.de === d.a ? 0 : 1];
      if (step === 3 && uneDeMoins()) return ph.uneDeMoins;
      return finale();
    }
    case "boites": {
      const id = e?.boites?.current();
      if (step <= 1 || !id) return ph.prends;
      const f = item.familles!.find((x, k) => pourBoite(x, item.familles![1 - k]).some((c) => c.id === id))!;
      if (step === 2) return estDe(CHOSE[id], f);
      if (step === 3) { e!.boites!.show(id); return ph.boiteBrille; }
      // l'aide range cette image, en nommant sa boîte ; si c'était la dernière, la fête attend la fin de la phrase
      e!.boites!.place(id, view.say(ph.boite(f)));
      return "";
    }
    case "intrus":
      if (step <= 1) return ph.disLeNom;
      if (step === 2) return `${ph.trois_(item.familles![0])} ${ph.ouIntrus}`;
      if (step === 3 && uneDeMoins()) return ph.uneDeMoins;
      return finale(ph.intrusBrille);
    case "peser":
      if (step <= 1) return q === "lourd" ? ph.regle : ph.regleLeger;
      if (step <= 3) return (step === 2 ? ph.quelPlateau : ph.bonPlateau)[q];
      return finale();
    case "cadeaux":
      if (step <= 1) return ph.lequelLourd(PESE[item.paire![0]].nom, PESE[item.paire![1]].nom);
      if (step === 2) return ph.regle;
      if (step === 3) return ph.chercheCadeau[q];
      return finale(ph.cadeauBrille);
    case "deviner":
      if (step < 4 && e?.pese?.()) return step <= 1 ? ph.regle : (step === 2 ? ph.quelPlateau : ph.bonPlateau).lourd; // la balance a parlé
      if (step <= 1) return ph.porte;
      if (step === 2) return devinette(item).piege ? ph.grandPasLourd : ph.difficile;
      e?.peser?.();
      return step === 3 ? ph.onPese : finale();
    case "equilibre": {
      const ecart = e?.ecart?.() ?? 1, plus = cs[0], cubes = view.stage.querySelector<HTMLElement>(".ct-cubes");
      if (plus) glow(plus, ecart > 0 && step >= 3);
      if (ecart < 0) { if (step >= 4) { e?.enlever?.(); return ph.unDeMoins; } if (cubes) glow(cubes); return ph.trop; }
      if (ecart === 0 || step === 3) return ph.droite; // (à zéro, elle se redresse : c'est gagné)
      if (step <= 1) return ph.ajoute;
      if (step === 2) return ph.encoreLourd;
      // l'aide pose un cube ; l'enfant finit
      e?.ajouter?.();
      return ph.unDePlus;
    }
    case "trois":
      if (step <= 1) return ph.chaqueBalance[q];
      if (step === 2) return ph.milieu;
      if (step === 3 && uneDeMoins()) return ph.uneDeMoins;
      return finale();
    case "grille": {
      const g = e?.grille, etat = e?.etat;
      if (step <= 1 || !g || !etat) return ph.uneSeule;
      const i = casesFaciles(etat, item.images!)[0], bon = item.solution![i];
      for (const x of [...g.pieces(), ...g.vides()]) glow(x, false);
      glow(g.case(i));
      for (const k of [...ligneDe(etat, i), ...colonneDe(etat, i)]) if (etat[k]) g.case(k).classList.add("ct-lue");
      if (step === 2) return e?.rate === ph.pasEncore ? ph.plutot : ph.cetteCase;
      for (const p of g.pieces()) p.classList.toggle("ct-pale", !possibles(etat, i, item.images!).includes(p.dataset.piece!));
      if (step === 3) return ph.dejaLa;
      const p = g.pieces().find((x) => x.dataset.piece === bon); if (p) glow(p);
      return ph.glisseLa;
    }
    case "qui": {
      const l = item.indices!, un = l[0], t = traitDe(item.genre!, un.trait), quoi = un.non ? t.sans : t.ceux, tous = lesSuspects(item);
      const palir = (n: number) => { const ok = restent(tous, l.slice(0, n)).map((s) => s.id); cs.forEach((c) => { if (!ok.includes(c.dataset.t!)) { c.style.opacity = "0.25"; c.style.pointerEvents = "none"; } }); };
      if (step <= 1) return ph.dabord(quoi);
      palir(1);
      // un indice après l'autre : ceux que les premiers écartent pâlissent, et Rico dit le suivant
      if (step === 2) return l.length > 2 ? `${ph.voilaCeux(quoi)} ${ph.unAutre} ${ditIndice(item.genre!, l[1])}` : ph.voilaCeux(quoi);
      if (step === 3) { palir(l.length - 1); return `${l.length > 2 ? ph.dernier : ph.etMaintenant} ${ditIndice(item.genre!, l[l.length - 1])}`; }
      return finale(ph.celuiQuiBrille);
    }
    case "tour": {
      const v = e?.tour, logis = e?.logis;
      if (step <= 1 || !v || !logis) return ph.facile;
      const id = plusFacile(item, logis, e?.essaye), nom = CHOSE[id].nom, bon = item.etages!.indexOf(id), p = v.pieces().find((x) => x.dataset.piece === id);
      for (const x of [...v.pieces(), ...v.places()]) glow(x, false);
      v.barrer(null);
      if (p) glow(p);
      if (step === 2) return ph.ou(nom);
      const faux = v.places().filter((x) => Number(x.dataset.place) !== bon);
      if (step === 3 && faux.length > 1) { v.barrer(faux[0], id); return ph.pasLa(nom); }
      const l = v.places().find((x) => Number(x.dataset.place) === bon); if (l) glow(l);
      return ph.chezLui(nom);
    }
  }
}

function reussite(item: CasseTeteItem): string {
  switch (item.kind) {
    case "ranger": return ph.rangeOui(SERIE[item.cible], item.sens!);
    case "vrai": return ph.rangeOui({}, "monte");
    case "ensemble": return `Oui ! ${duoDe(item.de!).lien}`;
    case "boites": return ph.boitesOui;
    case "intrus": return `Oui ! ${estDe(CHOSE[item.cible], item.familles![1])} ${ph.lesAutres(item.familles![0])}`;
    case "peser": return `Oui ! ${ph.cest(PESE[item.cible].nom, PESE[item.cible].pl)} ${item.cherche === "lourd" ? ph.regle : ph.regleLeger}`;
    case "deviner": { const d = devinette(item), [lourd, leger] = d.piege ? [d.ditPetit, d.ditGrand] : [d.ditGrand, d.ditPetit]; return `${ph.devinerOui(lourd, leger, PESE[item.cible])}${d.piege ? ` ${ph.grandPasLourd}` : ""}`; }
    case "cadeaux": return ph.voila(PESE[item.cible].nom);
    case "equilibre": return ph.equilibreOui(JOUET[item.cible].nom, item.cubes!);
    case "trois": return ph.troisOui(JOUET[item.cible].nom, JOUET[item.cible].f, item.cherche!);
    case "grille": return ph.grilleOui;
    case "qui": return `${ph.cestLui} ${item.indices!.map((i) => ditIndice(item.genre!, i)).join(" ")}`;
    default: return ph.tourOui;
  }
}

const GOMMETTES = {
  ranger: "Celle-ci, c'est pour tout ce que tu as bien rangé.", famille: "Celle-ci, c'est pour ce qui va ensemble.", balance: "Celle-ci, c'est pour ce que tu as pesé.",
  grille: "Celle-ci, c'est pour les grilles que tu as remplies.", detective: "Celle-ci, c'est pour le détective que tu es.",
};
type Gommette = keyof typeof GOMMETTES;
const SORTE: Record<Kind, Gommette> = { ranger: "ranger", vrai: "ranger", ensemble: "famille", boites: "famille", intrus: "famille", peser: "balance", deviner: "balance", cadeaux: "balance", equilibre: "balance", trois: "balance", grille: "grille", qui: "detective", tour: "detective" };
/** Les images de la gommette, dans son rond. */
export function casseteteStickerSVG(ref?: string): string {
  const k = (ref && ref in GOMMETTES ? ref : "ranger") as Gommette;
  const dedans = {
    ranger: () => calqueSVG("cassetetes/poupee-3", 6, 22, 0.105) + calqueSVG("cassetetes/poupee-4", 20, 14, 0.13) + calqueSVG("cassetetes/poupee-5", 37, 5, 0.158),
    famille: () => calqueSVG("cassetetes/boite-orange", 10, 16, 0.168),
    balance: () => calqueSVG("cassetetes/balance-pied", 5, 13, 0.095) + calqueSVG("cassetetes/balance-plateau", 5 + 91 * 0.095 - 3, 13 + 176 * 0.095, 0.095) + calqueSVG("cassetetes/balance-plateau", 5 + 419 * 0.095 - 3 + 1, 13 + 176 * 0.095, 0.095) + calqueSVG("cassetetes/balance-fleau", 5, 13, 0.095),
    grille: () => calqueSVG("cassetetes/grille-3", 13, 13, 0.07),
    detective: () => calqueSVG("cassetetes/cousin", 9, 5, 0.2) + calqueSVG("cassetetes/cousin-rouge", 9, 5, 0.2) + calqueSVG("cassetetes/cousin-chapeau", 9, 5, 0.2),
  }[k]();
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><defs><clipPath id="ct-rond"><circle cx="35" cy="35" r="32"/></clipPath></defs><circle cx="37" cy="38" r="33" fill="#D8CCF5"/><circle cx="35" cy="35" r="33" fill="#F3EEFD" stroke="#D5C8F8" stroke-width="1.5"/><g clip-path="url(#ct-rond)">${dedans}</g></svg>`;
}

export const cassetetes: ActivityModule<CasseTeteItem> = {
  id: "cassetetes", title: "Les casse-têtes de Rico", court: "Les casse-têtes", domain: "enigmes", island: "enigmes", host: "rico",
  maxLevel: 6, items: 5,
  skills: Object.values(S),
  card: `<svg viewBox="0 0 60 44" aria-hidden="true" style="display:block;width:1.3em;height:.95em"><path d="M30 8 V36 M18 38 H42" stroke="#6B4DB6" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M8 17 L52 11" stroke="#E0A92E" stroke-width="4" stroke-linecap="round"/><path d="M1 21 Q9 30 17 20 Z" fill="#E0A92E"/><path d="M43 15 Q51 24 59 13 Z" fill="#E0A92E"/><circle cx="9" cy="14" r="5" fill="#E2564A"/></svg>`,
  pitch: "Les casse-têtes de Rico, pour ranger, peser, et trouver avec des indices.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => {
    // les boîtes, l'intrus : leurs familles suffisent (sinon chaque tirage est nouveau, et les mêmes familles reviennent) ; la balance : les deux choses
    if (it.kind === "boites" || it.kind === "intrus") return `${it.kind}:${(it.kind === "boites" ? [...it.familles!].sort() : it.familles!).join("+")}`;
    if (it.paire) return `${it.kind}:${it.cherche}:${[...it.paire].sort().join("+")}`;
    return `${it.kind}:${it.cible}:${it.sens ?? ""}${it.ordre?.length ?? ""}${it.cherche ?? ""}${it.de ?? ""}${it.cubes ?? ""}${it.trois?.join("+") ?? ""}${it.kind === "qui" ? [...it.choix].sort().join("+") : ""}${it.depart ? it.depart.map((x) => (x ? it.images!.indexOf(x) : "-")).join("") : ""}`;
  },

  generate(level, ctx) {
    const r = ctx.rng, t: Tirage = { ctx, r, level }, x = r.next();
    // Tests de bout en bout : __archipelTest.cassetetes = [{ kind: "grille", n: 3 }].
    const voulu = (globalThis as { __archipelTest?: { cassetetes?: Impose[] } }).__archipelTest?.cassetetes?.shift();
    if (voulu) return impose(voulu, t);
    const serie = () => r.pick(SERIES).id, trois = () => { const l = r.pick(EN_VRAI).tailles.map(([id]) => id), k = r.shuffle([...l.keys()]).slice(0, 3); return l.filter((_, i) => k.includes(i)); };
    const intrus = (n: 1 | 2) => intrusItem(t, n), paire = () => r.pick(PAIRES_PESEES);
    switch (level) {
      case 1: return x < 0.36 ? rangerItem(t, serie(), 3, "monte") : x < 0.68 ? ensembleItem(t) : boitesItem(t, "facile", 2);
      case 2: return x < 0.3 ? rangerItem(t, serie(), 5, r.next() < 0.6 ? "monte" : "descend") : x < 0.5 ? vraiItem(t, trois()) : x < 0.8 ? intrus(1) : boitesItem(t, "proche", 3);
      case 3: return x < 0.32 ? peserItem(t, ...paire(), r.next() < 0.6 ? "lourd" : "leger") : x < 0.6 ? devinerItem(t) : x < 0.84 ? cadeauxItem(t) : intrus(2);
      // les premières grilles n'ont que deux ou trois cases vides
      case 4: return x < 0.66 ? grilleItem(t, 3, aLAise(ctx, S.grille, 3) ? r.int(3, 5) : 2) : x < 0.8 ? cadeauxItem(t) : x < 0.9 ? intrus(2) : vraiItem(t, trois());
      case 5: return x < 0.42 ? grilleItem(t, 4, r.int(4, 7)) : x < 0.7 ? equilibreItem(t, r.pick(JOUETS).id, r.pick(CUBES)) : troisItem(t, r.shuffle(JOUETS).slice(0, 3).map((j) => j.id) as [string, string, string], r.next() < 0.6 ? "lourd" : "leger");
      default: {
        const debut = !aLAise(ctx, S.deduire, 4);
        if (x < 0.36) return quiItem(t, "cousins", debut ? 4 : 6, debut || r.next() < 0.5 ? 2 : 3);
        return x < 0.66 ? quiItem(t, "animaux", debut ? 4 : 6, debut || r.next() < 0.6 ? 2 : 3) : tourItem(t, r.next() < 0.7 ? 2 : 3);
      }
    }
  },

  render: rendre,
  hint: (item, step, view) => E.aide(view, aide(item, step, view)),
  success: reussite,
  // la balance, la grille, la tour montrent la réponse : la petite fête ne les cache pas
  feteDiscrete: (it) => !["ensemble", "boites", "intrus"].includes(it.kind),

  // une fois par partie, tant que c'est nouveau : essayer la balance, puis la règle de la grille
  avant(item, ctx, dire) {
    if (item.skill === S.balance && vus(ctx, S.balance) === 0) return essaiBalance(dire);
    if (item.skill === S.grille && vus(ctx, S.grille) === 0) return regleGrille(dire);
    return null;
  },
  cloture: (ctx, dire) => coffre(dire, (l) => ctx.rng.shuffle(l)),

  sticker(summary) {
    const k = SORTE[(summary.last as CasseTeteItem | null)?.kind ?? "ranger"];
    return { kind: "cassetete", ref: k, reason: GOMMETTES[k], svg: casseteteStickerSVG(k) };
  },

  tip(item) {
    switch (item.kind) {
      case "ranger": return "à la maison : rangez les chaussures de la famille, de la plus petite à la plus grande.";
      case "vrai": return "demandez-lui de montrer avec ses bras la taille de chacun, en vrai.";
      case "ensemble": return "demandez-lui pourquoi ça va ensemble : l'explication compte autant que la réponse.";
      case "boites": case "intrus": return "au moment de ranger la vaisselle ou les jouets, demandez-lui de faire des familles.";
      case "peser": case "deviner": return "soupesez deux objets, un dans chaque main, en fermant les yeux : lequel est le plus lourd ?";
      case "cadeaux": return "cachez un caillou dans une boîte et du papier dans une autre, pareille : laquelle a le caillou ?";
      case "equilibre": case "trois": return "un cintre et deux sacs font une balance : pesez des petits jouets ensemble.";
      case "grille": return "montrez la ligne du doigt, puis la colonne, en disant le nom de chaque image.";
      case "qui": return "jouez à deviner : « je pense à un animal, il a des plumes… », puis échangez les rôles.";
      default: return "reformulez l'indice ensemble : « au-dessus », c'est plus haut dans la tour.";
    }
  },
};
/** Tout ce que Rico peut dire dans cette activité (pour la voix naturelle : scripts/voix/inventaire.ts). */
export function voiceLines(): { text: string; fam: string }[] {
  const out = new Map<string, string>(), dit = (fam: string, ...l: (string | string[])[]) => { for (const t of l.flat()) if (t && !out.has(t)) out.set(t, `cassetetes:${fam}`); };
  const SENS = ["monte", "descend"] as const, FAIRE = ["lourd", "leger"] as const, textes = (o: Record<string, string>) => Object.values(o);
  dit("pitch", cassetetes.pitch); dit("gommette", textes(GOMMETTES));
  dit("partout", ph.encore, ph.uneDeMoins, ph.brille, ph.apres, ph.pasSaPlace, ph.pasEncore);
  for (const s of SERIES) for (const q of SENS) dit("ranger", ph.ranger(s.nom, s, q), ph.rangeOui(s, q), ph.ilYEnA(s, q), ph.maintenant(s, q), ph.regardeTout(s, q), ph.vaLa(s, q));
  dit("vrai", ph.vrai, ph.vraiMaintenant, ph.imagine, ph.vraiPetit, ph.rangeOui({}, "monte"), EN_VRAI.flatMap((e) => e.tailles.slice(1).map(([id]) => ph.vraiNon(CHOSE[id].nom))));
  for (const d of DUOS) dit("ensemble", ph.histoire, `Oui ! ${d.lien}`, [...d.aides], [d.a, d.b].flatMap((id) => [ph.ensemble(MOITIES[id].nom), ph.ca(MOITIES[id].nom)]));
  dit("boites", ph.prends, ph.boiteBrille, ph.boitesOui);
  for (const [a, b] of [...DEUX_FAMILLES.facile, ...DEUX_FAMILLES.proche]) for (const [f, g] of [[a, b], [b, a]] as const) dit("boites", ph.boites(f, g), ph.boite(f), pourBoite(f, g).flatMap((c) => [estDe(c, f), ph.autreBoite(c.id, f), `${Maj(c.nom)}.`]));
  dit("intrus", ph.intrus, ph.disLeNom, ph.ouIntrus, ph.intrusBrille);
  for (const x of INTRUS) dit("intrus", ph.lesAutres(x.trois), ph.trois_(x.trois), pourBoite(x.trois, x.intrus).map((c) => estDe(c, x.trois)), pourBoite(x.intrus, x.trois).map((c) => `Oui ! ${estDe(c, x.intrus)}`));
  dit("balance", textes(ph.peser), ph.monte, ph.descend, ph.regle, ph.regleLeger, textes(ph.quelPlateau), textes(ph.bonPlateau), ph.regardeBalance, ph.porte, ph.grandPasLourd, ph.difficile, ph.onPese, ph.cadeauMonte, ph.cadeauDescend, textes(ph.chercheCadeau), ph.cadeauBrille, A_PESER.map((x) => `Oui ! ${ph.cest(x.nom, x.pl)}`));
  for (const d of DEVINETTES) { const [lourd, leger] = d.piege ? [d.ditPetit, d.ditGrand] : [d.ditGrand, d.ditPetit]; dit("balance", ph.deviner(d.ditGrand, d.ditPetit), ph.deviner(d.ditPetit, d.ditGrand), ph.devinerOui(lourd, leger, PESE[d.piege ? d.petit : d.grand])); }
  for (const [a, b] of CADEAUX) for (const [x, y] of [[a, b], [b, a]]) dit("balance", ph.lequelLourd(PESE[x].nom, PESE[y].nom), ph.voila(PESE[x].nom), [a, b].map((z) => ph.cadeaux(PESE[x].nom, PESE[y].nom, PESE[z].nom, PESE[z].pl)));
  dit("balance", ph.trop, ph.ajoute, ph.encoreLourd, ph.unDePlus, ph.unDeMoins, ph.droite, textes(ph.trois), textes(ph.chaqueBalance), ph.milieu);
  for (const j of JOUETS) dit("balance", ph.equilibre(j.nom), CUBES.map((n) => ph.equilibreOui(j.nom, n)), FAIRE.flatMap((q) => [ph.troisNon(j.nom, q), ph.troisOui(j.nom, j.f, q)]));
  dit("grille", ph.grille, ph.autresCases, ph.derniereCase, ph.uneSeule, ph.plutot, ph.cetteCase, ph.dejaLa, ph.glisseLa, ph.grilleOui, JEUX_DE_GRILLE.flatMap((g) => g.images.flatMap((id) => [ph.ligne(imageDeGrille(id).nom), ph.colonne(imageDeGrille(id).nom)])));
  dit("indices", textes(ph.qui), ph.celuiLa, ph.etMaintenant, ph.unAutre, ph.dernier, ph.cestLui, ph.celuiQuiBrille, ph.tour, ph.tourAutres, ph.tourDernier, ph.ecoute, ph.aussi, ph.facile, ph.tourOui);
  for (const t of [...Object.values(TRAITS_COUSINS), ...Object.values(TRAITS_ANIMAUX)]) dit("indices", t.oui, t.non, [t.ceux, t.sans].flatMap((x) => [ph.dabord(x), ph.voilaCeux(x)]));
  for (const qui of HABITANTS) dit("indices", ph.ou(CHOSE[qui].nom), ph.pasLa(CHOSE[qui].nom), ph.chezLui(CHOSE[qui].nom), `${Maj(CHOSE[qui].nom)}.`, [0, 1, 2].flatMap((etage) => [ditTour({ qui, etage }), ditTour({ qui, etage, non: true })]), HABITANTS.filter((x) => x !== qui).flatMap((de) => [ditTour({ qui, sens: "dessus", de }), ditTour({ qui, sens: "dessous", de })]));
  dit("scenes", textes(REGLE), textes(COFFRE), ESSAI.texte, ESSAI.touche, ESSAI.glisse, ESSAI.encore, ESSAI.fin, A_ESSAYER.flatMap((x) => A_ESSAYER.filter((y) => PESE[x].g > PESE[y].g).map((y) => ESSAI.resultat(x, y))), REGLE_IMAGES.map((id) => `${Maj(imageDeGrille(id).nom)}.`));
  return [...out].map(([text, fam]) => ({ text, fam }));
}

export const CASSETETES_CSS = POSER_CSS + CASSETETES_SCENE_CSS;
