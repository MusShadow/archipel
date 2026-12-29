// Île des Découvertes — « Le volcan d'Octave » : Octave enfile sa combinaison argentée ; avec lui, l'enfant devient
// apprenti volcanologue. Retours de l'essai (lots D et D bis) : la coupe vivante (volcan_scene.ts) qu'on fait vivre à
// chaque partie : au début, Octave enfile sa combinaison (une marionnette peinte), puis l'enfant réveille le volcan en
// faisant monter le magma jusqu'au cratère (la fontaine de lave, les coulées, le nuage, les bombes) ; à la fin, il fait
// passer le temps (le soleil traverse le ciel) : la lave refroidit et devient pierre, l'île grandit, les plantes
// reviennent. Entre les deux, les questions ; Octave réagit dans la scène, et chaque partie touchée réagit.
// 1. Dans le volcan : on touche les parties du volcan coupé en deux (poche de magma, cheminée, cratère, lave, cendres).
// 2. L'éruption : « et ensuite ? », l'étape qui manque, les couches du volcan.
// 3. La lave : très chaude, elle coule et brille ; lente comme du miel ; elle devient pierre ; la pierre ponce ; le sable noir.
// 4. Volcans rouges, volcans gris ; endormis ou réveillés.
// 5. Le métier de volcanologue : ce qui protège Octave (combinaison, casque), son masque, puis bottes, gants, marteau ;
//    surveiller (sismomètre, thermomètre, drone), prévenir (on s'éloigne avec les adultes).
// 6. Les volcans du monde, avec les drapeaux de leurs pays ; le geyser.
// Chaque phrase dite est écrite ici ; voiceLines() les donne toutes, pour la voix naturelle.
import type { Rng } from "../core";
import { FLAG_BY_CODE, TWINS, flagSVG } from "../flags";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { emoji } from "../lexique";
import { sfx } from "../services";
import { image } from "../design/dessins";
import { etincelles, lancer, mouvementReduit, scene, type Geste } from "../design/marionnette";
import { glow, h, sleep } from "../ui";
import { urlImage } from "../images";
import { imageImagier } from "../imagier";
import { COUPE_PARTS, PART_LABEL, VART, vartSVG, volcanStickerSVG, type CoupePart } from "./volcan_art";
import { VV_CHEMINEE, VV_POCHE, VV_SOLEIL, activable, coupeVivante, octaveHabille, type CoupeVivante, type Tenue } from "./volcan_scene";

const PARTIES = "DECOUV.VOLCAN.PARTIES", ERUPTION = "DECOUV.VOLCAN.ERUPTION", LAVE = "DECOUV.VOLCAN.LAVE",
  TYPES = "DECOUV.VOLCAN.TYPES", METIER = "DECOUV.VOLCAN.METIER", MONDE = "DECOUV.VOLCAN.MONDE";
type Kind = "partie" | "intrus" | "outil" | "erreur" | "suite" | "ordre" | "eruption" | "lave" | "type" | "metier" | "monde";
interface Opt { art: string; label: string; flag?: boolean }
export interface VolcanItem extends Item {
  kind: Kind; key: string; chap: string; target: string; choices: string[]; opts: Record<string, Opt>;
  scene: string[]; seq?: string[]; miss?: number; clue: string; why: string; win: string; retry: Record<string, string>;
  /** Métier : la pièce de la tenue d'Octave dont parle la question (lot D bis : il est habillé dès le début de la partie ;
   *  la bonne réponse fait briller sa combinaison ou son casque, ou lui fait mettre son masque). */
  habit?: Habit;
  /** Ce qu'il porte quand la question arrive (posé par intro(), d'après la partie). */
  porte?: Tenue;
  /** Lot F : l'intrus caché dans le volcan, l'outil d'Octave à glisser, ou ce qu'Octave montre (vrai) et dit (dit). */
  intrus?: string; outil?: string; vrai?: CoupePart; dit?: CoupePart;
}

// Image : un dessin maison (VART) ou un emoji du système.
const pic = (id: string, cls = "") => `<span class="wart${cls ? ` ${cls}` : ""}">${VART[id] ? vartSVG(id) : emoji(id)}</span>`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- 1. Dans le volcan ----------
export const PARTS: Record<CoupePart, { cest: string; clue: string; why: string; asks: { p: string; d: number }[] }> = {
  chambre: { cest: "Ça, c'est la poche de magma, tout au fond, sous le volcan.", clue: "Cherche tout en bas, sous la terre : c'est rouge, et très chaud.",
    why: "Le magma attend sous le volcan, dans une grande poche : la poche de magma.",
    asks: [{ p: "Touche la poche de magma, sous le volcan.", d: -0.6 }, { p: "Où est le magma, avant de sortir du volcan ? Touche le bon endroit.", d: 0.1 }] },
  cheminee: { cest: "Ça, c'est la cheminée, le tuyau qui monte au milieu du volcan.", clue: "Cherche le tuyau qui part de la poche de magma, et qui monte tout droit.",
    why: "Le magma monte par la cheminée, le tuyau au milieu du volcan.",
    asks: [{ p: "Touche la cheminée, le tuyau du volcan.", d: -0.3 }, { p: "Par où le magma monte-t-il ? Touche le bon endroit.", d: 0.3 }] },
  cratere: { cest: "Ça, c'est le cratère, le grand trou tout en haut.", clue: "Cherche tout en haut du volcan : c'est un grand trou.",
    why: "La lave sort par le cratère, le grand trou tout en haut du volcan.",
    asks: [{ p: "Touche le cratère, tout en haut du volcan.", d: -0.5 }, { p: "Par où la lave sort-elle du volcan ? Touche le bon endroit.", d: 0.2 }] },
  coulee: { cest: "Ça, c'est la lave qui coule sur le volcan.", clue: "Cherche les rivières orange, sur les pentes du volcan.",
    why: "Dehors, le magma s'appelle la lave : elle coule sur le volcan, comme une rivière de feu.",
    asks: [{ p: "Touche la lave qui coule sur le volcan.", d: -0.6 }, { p: "Dehors, le magma s'appelle la lave. Où est-elle ? Touche-la.", d: 0.2 }] },
  cendres: { cest: "Ça, c'est le nuage de cendres, dans le ciel.", clue: "Cherche dans le ciel, au-dessus du volcan.",
    why: "Le volcan lance des cendres : elles font un grand nuage gris dans le ciel.",
    asks: [{ p: "Touche le nuage de cendres.", d: -0.6 }, { p: "Qu'est-ce qui monte tout gris dans le ciel ? Touche-le.", d: 0 }] },
};
const PART_RETRY = (k: CoupePart) => `${PARTS[k].cest} Cherche encore !`;
const PART_HINT3 = "Regarde bien : c'est par ici.";
const PART_HINT4 = (k: CoupePart) => `Regarde, ça brille ici. ${PARTS[k].why}`;

// ---------- 1 bis. Lot F (retours de l'essai : « les premières questions se répètent ») ----------
// Trois autres façons de jouer avec le volcan coupé en deux, au premier niveau :
// - l'intrus : quelque chose n'a rien à faire dans le volcan (un poisson dans la poche de magma…) : on le touche ;
// - les outils d'Octave : on glisse son drone, son thermomètre ou son drapeau au bon endroit (ou on touche l'endroit) ;
// - Octave se trompe : il montre une partie et dit un nom ; a-t-il raison ? S'il se trompe, on lui montre la bonne.
// Une partie du volcan ne revient pas deux fois dans une même partie de jeu (identity : « part:… », voir freshItem).
const NOM: Record<CoupePart, string> = { chambre: "la poche de magma", cheminee: "la cheminée", cratere: "le cratère", coulee: "la lave", cendres: "le nuage de cendres" };
const LIEU: Record<CoupePart, string> = {
  chambre: "tout en bas, dans la poche de magma", cheminee: "au milieu, dans la cheminée", cratere: "tout en haut, dans le cratère",
  coulee: "sur la lave qui coule", cendres: "dans le ciel, dans le nuage de cendres",
};
export interface Intrus { id: string; e: string; ou: CoupePart; x: number; y: number; t: number; nom: string; why: string }
export const INTRUS: Intrus[] = [
  { id: "poisson", e: "🐟", ou: "chambre", x: 174, y: 138, t: 24, nom: "le poisson", why: "Un poisson dans la poche de magma ? Il aurait bien trop chaud ! Les poissons vivent dans l'eau." },
  { id: "grenouille", e: "🐸", ou: "chambre", x: 126, y: 138, t: 23, nom: "la grenouille", why: "Une grenouille dans la poche de magma ? Elle aurait bien trop chaud ! Les grenouilles aiment l'eau fraîche." },
  { id: "bonhomme", e: "⛄", ou: "coulee", x: 207, y: 80, t: 26, nom: "le bonhomme de neige", why: "Un bonhomme de neige sur la lave ? Il fondrait tout de suite ! La lave est bien plus chaude qu'un four." },
  { id: "manchot", e: "🐧", ou: "coulee", x: 112, y: 69, t: 24, nom: "le manchot", why: "Un manchot sur la lave ? Lui, il aime la glace et la neige, pas le feu !" },
  { id: "glace", e: "🍦", ou: "cratere", x: 150, y: 34, t: 22, nom: "la glace", why: "Une glace dans le cratère ? Elle fondrait tout de suite ! Le cratère est plein de lave." },
  { id: "chocolat", e: "🍫", ou: "cratere", x: 150, y: 35, t: 22, nom: "le chocolat", why: "Du chocolat dans le cratère ? Il fondrait en un instant ! Le cratère est plein de lave." },
  { id: "nounours", e: "🧸", ou: "cheminee", x: 150, y: 94, t: 24, nom: "le nounours", why: "Un nounours dans la cheminée ? Il brûlerait ! Dans la cheminée, il n'y a que le magma qui monte." },
  { id: "glacon", e: "🧊", ou: "cheminee", x: 150, y: 82, t: 20, nom: "le glaçon", why: "Un glaçon dans la cheminée ? Il fondrait tout de suite ! La cheminée est pleine de magma brûlant." },
  { id: "canard", e: "🦆", ou: "cendres", x: 174, y: 14, t: 22, nom: "le canard", why: "Un canard dans le nuage de cendres ? Il ne pourrait pas respirer ! Les oiseaux s'en vont loin du volcan." },
  { id: "ballon", e: "🎈", ou: "cendres", x: 126, y: 14, t: 22, nom: "le ballon", why: "Un ballon dans le nuage de cendres ? Il éclaterait ! Le volcan lance des cendres et des pierres brûlantes." },
];
export const INTRUS_Q = {
  prompt: "Oh ! Quelque chose n'a rien à faire dans ce volcan. Trouve-le, et touche-le !",
  clue: "Cherche quelque chose qu'on ne trouve jamais dans un volcan : il y ferait bien trop chaud !",
};
export const intrusRetry = (k: CoupePart) => `${cap(NOM[k])}, c'est bien une partie du volcan. Cherche ce qui n'a rien à faire là !`;
export const intrusHint3 = (x: Intrus) => `Regarde bien ${LIEU[x.ou]}.`;
export const intrusHint4 = (x: Intrus) => `Regarde, ça brille ici. ${x.why}`;

/** Les outils d'Octave : on glisse l'outil sur la bonne partie (ou on touche la partie). etat : le volcan éveillé
 *  (après l'éruption) ou endormi (le drapeau, tout en haut d'un volcan qui dort). */
/** Où va un outil : « jusqu'au cratère », « jusqu'à la lave »… */
const JUSQUA: Record<CoupePart, string> = { chambre: "jusqu'à la poche de magma", cheminee: "jusqu'à la cheminée", cratere: "jusqu'au cratère", coulee: "jusqu'à la lave", cendres: "jusqu'au nuage de cendres" };
/** x, y : où l'outil se pose ; ou : où il va, dit par l'indice 3 ; vise : pour le thermomètre, qui revient dans la main
 *  d'Octave (x, y) et vise la lave de loin (un trait de visée jusqu'au point vise). */
export interface Outil { id: string; art: string; nom: string; etat: "apres" | "calme"; cible: CoupePart; x: number; y: number; ou: string; vise?: [number, number]; prompt: string; clue: string; why: string }
export const OUTILS: Outil[] = [
  { id: "drone-cratere", art: "drone", nom: "le drone", etat: "apres", cible: "cratere", x: 150, y: 24, ou: "tout en haut, au-dessus du cratère",
    prompt: "Octave veut voir le fond du cratère, sans s'approcher. Fais voler son drone au-dessus du cratère !",
    clue: "Le cratère, c'est le grand trou tout en haut du volcan.",
    why: "Le drone vole au-dessus du cratère et le filme : Octave regarde de loin, à l'abri." },
  { id: "drone-nuage", art: "drone", nom: "le drone", etat: "apres", cible: "cendres", x: 186, y: 16, ou: "dans le ciel, près du nuage de cendres",
    prompt: "Octave veut savoir ce qu'il y a dans le nuage de cendres. Fais voler son drone jusqu'au nuage !",
    clue: "Le nuage de cendres est dans le ciel, au-dessus du volcan.",
    why: "Le drone vole jusqu'au nuage de cendres et le mesure : Octave reste loin, à l'abri." },
  { id: "thermo-lave", art: "🌡️", nom: "le thermomètre", etat: "apres", cible: "coulee", x: 62, y: 94, vise: [206, 80], ou: "sur la lave, les rivières orange",
    prompt: "Octave mesure la chaleur de la lave, de loin. Montre-lui où viser : glisse son thermomètre sur la lave !",
    clue: "La lave, ce sont les rivières orange qui coulent sur le volcan.",
    why: "Plus de mille degrés ! La lave est bien plus chaude qu'un four. Octave la mesure de loin : on ne touche jamais la lave." },
  { id: "drapeau-cratere", art: "fanion", nom: "le drapeau", etat: "calme", cible: "cratere", x: 158, y: 30, ou: "tout en haut, au bord du cratère",
    prompt: "Le volcan dort. Plante le drapeau d'Octave tout en haut, au bord du cratère !",
    clue: "Tout en haut du volcan, il y a un grand trou : le cratère.",
    why: "Le drapeau flotte tout en haut du volcan, au bord du cratère. Bravo, volcanologue !" },
];
export const outilRetry = (o: Outil, k: CoupePart) => `${PARTS[k].cest} ${o.clue}`;
/** La partie du volcan dont parle une question du premier niveau (toucher, intrus, outil, Octave se trompe). */
export function partieDe(it: { kind: string; target: string; intrus?: string; outil?: string; dit?: CoupePart }): CoupePart | null {
  if (it.kind === "partie") return it.target as CoupePart;
  if (it.kind === "erreur") return it.dit ?? null;
  if (it.kind === "intrus") return INTRUS.find((x) => x.id === it.intrus)?.ou ?? null;
  if (it.kind === "outil") return OUTILS.find((x) => x.id === it.outil)?.cible ?? null;
  return null;
}
export const OUTIL_HINT3 = (o: Outil) => `Regarde : c'est ${o.ou}.`;
export const OUTIL_ENCORE = (o: Outil) => `Glisse ${o.nom} ${JUSQUA[o.cible]}. ${o.clue}`;
export const OUTIL_HINT4 = (o: Outil) => `Regarde, ça brille ici. Glisse ${o.nom} jusque-là !`;

/** Octave se trompe (ou pas) : il montre une partie (vrai) et dit un nom (dit). */
export const erreurPrompt = (dit: CoupePart) => `Octave montre une partie du volcan, et dit : « Ça, c'est ${NOM[dit]} ! » Est-ce qu'il a raison ?`;
export const ERREUR_OUI = "Oui, il a raison.", ERREUR_NON = "Non, il se trompe.";
export const erreurClue = (vrai: CoupePart) => `Regarde bien ce qu'il montre. ${PARTS[vrai].cest}`;
export const erreurBon = (vrai: CoupePart) => `Oui ! Octave a raison. ${PARTS[vrai].why}`;
export const erreurSi = (vrai: CoupePart) => `Si ! Il a raison. ${PARTS[vrai].cest}`;
export const erreurFaux = (vrai: CoupePart) => `Non, regarde bien. ${PARTS[vrai].cest} Octave s'est trompé !`;
export const erreurMontre = (vrai: CoupePart, dit: CoupePart) => `Oui, il se trompe ! ${PARTS[vrai].cest} Montre-lui ${NOM[dit]} !`;
export const erreurFin = (dit: CoupePart) => `Bravo ! ${PARTS[dit].why}`;
export const erreurEtape2 = (dit: CoupePart) => `Montre à Octave ${NOM[dit]} !`;
export const erreurHint4 = (vrai: CoupePart, dit: CoupePart) => vrai === dit ? `C'est celle qui brille. ${PARTS[vrai].cest}` : `C'est celle qui brille : Octave s'est trompé. ${PARTS[vrai].cest}`;

// ---------- 2. L'éruption ----------
export const MONTE = {
  prompt: "Le magma est très chaud : il veut sortir ! Fais-le monter : glisse ton doigt de la poche de magma jusqu'au cratère.",
  clue: "Pars de la poche de magma, tout en bas, et monte par la cheminée, le tuyau du milieu.",
  hint3: "Suis la flèche, du bas vers le haut.",
  hint4: "Je t'aide un peu… Pousse le magma jusqu'en haut !",
  why: "Le magma est monté par la cheminée jusqu'au cratère : c'est l'éruption ! Dehors, on l'appelle la lave.",
};

type StepId = "chauffe" | "monte" | "gronde" | "eruption" | "coulee" | "nuage" | "cendres" | "pierre" | "plantes" | "ile";
interface Step { nom: string; label: string; plur?: boolean }
export const STEPS: Record<StepId, Step> = {
  chauffe: { nom: "le magma qui chauffe sous la terre", label: "Le magma chauffe" },
  monte: { nom: "le magma qui monte dans la cheminée", label: "Le magma monte" },
  gronde: { nom: "le volcan qui gronde et qui fume", label: "Le volcan gronde" },
  eruption: { nom: "l'éruption", label: "L'éruption" },
  coulee: { nom: "la lave qui coule", label: "La lave coule" },
  nuage: { nom: "le nuage de cendres", label: "Le nuage de cendres" },
  cendres: { nom: "la pluie de cendres", label: "Les cendres tombent" },
  pierre: { nom: "la lave devenue pierre", label: "La pierre" },
  plantes: { nom: "les plantes qui poussent", label: "Les plantes", plur: true },
  ile: { nom: "la nouvelle terre dans la mer", label: "Une nouvelle terre" },
};
const cest = (id: StepId) => `${STEPS[id].plur ? "Ça, ce sont" : "Ça, c'est"} ${STEPS[id].nom}.`;
const optOf = (id: StepId): Opt => ({ art: id, label: STEPS[id].label });
interface Edge { from: StepId; to: StepId; d: number; prompt: string; clue: string; why: string; q: boolean }
const E = (from: StepId, to: StepId, d: number, prompt: string, clue: string, why: string, q = true): Edge => ({ from, to, d, prompt, clue, why, q });
export const EDGES: Edge[] = [
  E("chauffe", "monte", -0.3, "Sous la terre, le magma chauffe, chauffe… Il est plus léger que les roches autour. Que se passe-t-il ?",
    "Ce qui est plus léger monte, comme une bulle dans l'eau.", "Le magma monte dans la cheminée du volcan."),
  E("monte", "gronde", 0.2, "Le magma monte, et pousse très fort. Que se passe-t-il ?",
    "Quand le magma pousse, la terre bouge un peu, et le volcan fait du bruit.", "La terre tremble, le volcan gronde et se met à fumer : il se réveille !"),
  E("gronde", "eruption", -0.2, "Le volcan gronde de plus en plus fort. Que se passe-t-il ?",
    "Le magma est arrivé tout en haut : il va sortir !", "Boum ! C'est l'éruption : le magma sort par le cratère. Dehors, on l'appelle la lave."),
  E("eruption", "coulee", -0.1, "La lave rouge jaillit du cratère. Que fait-elle ensuite ?",
    "La lave est liquide, comme une soupe très épaisse : elle descend.", "La lave coule sur les pentes du volcan, comme une rivière de feu."),
  E("eruption", "nuage", 0.3, "Ce volcan-là explose très fort. Qu'est-ce qui monte dans le ciel ?",
    "Quand le volcan explose, il lance de la poussière de roche, toute grise.", "Un énorme nuage de cendres grises monte dans le ciel."),
  E("nuage", "cendres", 0.4, "Le nuage de cendres est très lourd. Que se passe-t-il ?",
    "Ce qui monte finit toujours par redescendre.", "Les cendres retombent partout, comme une neige grise."),
  E("coulee", "pierre", 0.3, "La lave coule loin du volcan, et elle refroidit. Que devient-elle ?",
    "Quand la lave refroidit, elle devient dure.", "En refroidissant, la lave devient dure : c'est de la pierre noire."),
  E("coulee", "ile", 0.7, "La lave coule jusqu'à la mer. Que fabrique-t-elle ?",
    "Dans l'eau, la lave refroidit tout de suite, et devient de la pierre.", "Elle refroidit dans la mer, et fabrique une nouvelle terre : l'île grandit !"),
  E("pierre", "plantes", 0.5, "Les années passent sur la lave refroidie. Que se passe-t-il ?",
    "Avec la pluie et le soleil, la vie revient.", "Petit à petit, des plantes poussent : la terre des volcans est très bonne pour elles."),
  E("cendres", "plantes", 0.6, "", "", "Petit à petit, des plantes repoussent dans les cendres.", false),
];
const succ = (id: StepId) => EDGES.filter((e) => e.from === id).map((e) => e.to);
const hasEdge = (a: StepId, b: StepId) => EDGES.some((e) => e.from === a && e.to === b);
// Étapes qu'un enfant pourrait confondre (deux suites possibles de l'éruption, la pierre et l'île faite de pierre).
const ALIKE: [StepId, StepId][] = [["coulee", "nuage"], ["pierre", "ile"], ["cendres", "nuage"]];
const alike = (a: StepId) => ALIKE.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : []));
const ORDRE_PROMPT = "Il manque une étape dans l'éruption. Laquelle ?";
const ordreClue = (a: StepId, b: StepId) => `Avant, il y a ${STEPS[a].nom}. Après, il y a ${STEPS[b].nom}.`;

// Lot D : les couches du volcan (chapitre de l'éruption).
type Habit = "combi" | "casque" | "masque";
interface Q { id: string; scene?: string; d: number; prompt: string; clue: string; why: string; target: string; opts: Record<string, Opt>; retry: Record<string, string>; habit?: Habit }
export const COUCHES_Q: Q = {
  id: "couches", scene: "couches", d: 0.6, prompt: "Regarde ce volcan coupé : il est fait de couches, comme un gâteau. D'où viennent ces couches ?",
  clue: "Après chaque éruption, la lave refroidie reste sur le volcan.", why: "Chaque éruption ajoute une couche de lave refroidie : le volcan grandit, couche après couche !", target: "lave",
  opts: { lave: { art: "pierre", label: "De la lave refroidie" }, sable: { art: "sable_dore", label: "Du sable de la plage" }, neige: { art: "❄️", label: "De la neige" } },
  retry: { sable: "Le sable reste sur la plage ! Les couches du volcan, c'est de la lave refroidie, devenue pierre.",
    neige: "La neige fond au soleil ! Les couches du volcan, c'est de la lave refroidie, devenue pierre." },
};

// ---------- 3. La lave ----------
// Lot D : faire passer le temps. Le soleil traverse le ciel ; la lave refroidit et devient de la pierre noire, l'île
// grandit dans la mer ; bien plus tard, les plantes reviennent.
export const REFROIDIR = {
  prompt: "La lave a coulé jusqu'à la mer. Elle est encore très chaude ! Fais passer le temps : glisse le soleil dans le ciel, et regarde la lave.",
  clue: "Touche le soleil, et fais-le glisser dans le ciel, jusqu'à l'autre côté.",
  hint3: "Suis les petits points, avec le soleil.",
  hint4: "Je t'aide un peu : regarde, le temps passe…",
  why: "La lave a refroidi : elle est devenue de la pierre noire, et l'île a grandi dans la mer. Bien plus tard, les plantes reviennent !",
};
export const LAVE_Q: Q[] = [
  { id: "chaude", scene: "eruption", d: -0.6, prompt: "La lave sort du volcan. Est-elle très chaude, ou froide ?",
    clue: "Le magma vient de tout au fond, là où il fait si chaud que la roche fond.", why: "La lave est très, très chaude : si chaude que la roche fond !", target: "chaude",
    opts: { chaude: { art: "lave", label: "Très chaude" }, froide: { art: "🧊", label: "Froide" } },
    retry: { froide: "Oh non, pas froide du tout ! La lave, c'est de la roche fondue, bien plus chaude qu'un four." } },
  { id: "coule", scene: "eruption", d: -0.2, prompt: "Quand la lave sort du volcan, comment est-elle ?",
    clue: "Pense à une soupe très épaisse, qui déborde de la casserole.", why: "Elle coule, comme une soupe très épaisse et très chaude.", target: "coule",
    opts: { coule: { art: "lave", label: "Elle coule" }, dure: { art: "🪨", label: "Elle est dure" }, vole: { art: "☁️", label: "Elle s'envole" } },
    retry: { dure: "Pas encore ! Elle deviendra dure plus tard, en refroidissant. Pour l'instant, elle est liquide.",
      vole: "La lave est bien trop lourde pour s'envoler : elle coule le long du volcan." } },
  { id: "refroidit", scene: "coulee", d: 0.2, prompt: "La lave refroidit. Que devient-elle ?",
    clue: "Pense à l'eau qui gèle : elle devient dure. La lave fait pareil !", why: "En refroidissant, la lave devient dure : c'est de la pierre, comme l'eau qui gèle devient de la glace.", target: "pierre",
    opts: { pierre: { art: "pierre", label: "De la pierre" }, eau: { art: "💧", label: "De l'eau" }, fumee: { art: "fumee", label: "De la fumée" } },
    retry: { eau: "Non, la lave n'est pas de l'eau : c'est de la roche fondue. En refroidissant, elle redevient dure.",
      fumee: "La fumée s'envole, mais la lave est lourde : en refroidissant, elle devient dure." } },
  { id: "chaud", d: 0.2, prompt: "Qu'est-ce qui est le plus chaud ?",
    clue: "L'une de ces choses est si chaude qu'elle fait fondre la roche !", why: "La lave ! Elle est bien plus chaude que le four de la cuisine.", target: "lave",
    opts: { lave: { art: "lave", label: "La lave" }, four: { art: "four", label: "Le four" }, bain: { art: "🛁", label: "L'eau du bain" } },
    retry: { four: "Le four est très chaud, mais la lave l'est bien plus : elle fait fondre la roche !",
      bain: "L'eau du bain est juste tiède. La lave, elle, fait fondre la roche !" } },
  { id: "ponce", scene: "ponce", d: 0.8, prompt: "Voici une pierre de volcan pleine de petits trous : la pierre ponce. D'habitude, les pierres coulent… Et celle-ci, que fait-elle dans l'eau ?",
    clue: "Elle est pleine de petits trous remplis d'air, comme une éponge.", why: "Surprise : elle flotte ! Ses petits trous sont pleins d'air : elle est très légère.", target: "flotte",
    opts: { flotte: { art: "flotte_ponce", label: "Elle flotte" }, coule: { art: "coule_ponce", label: "Elle coule" } },
    retry: { coule: "Essaie encore : ses petits trous pleins d'air la rendent très légère…" } },
  { id: "sable", d: 0.6, prompt: "Près des volcans, la lave émiettée fait des plages. De quelle couleur est leur sable ?",
    clue: "Rappelle-toi : la lave refroidie devient une pierre toute noire.", why: "Noir ! Le sable des volcans, c'est de la lave refroidie, émiettée en tout petits grains.", target: "noir",
    opts: { noir: { art: "sable_noir", label: "Noir" }, dore: { art: "sable_dore", label: "Doré" } },
    retry: { dore: "Le sable doré vient d'autres plages. Près des volcans, il est fait de lave refroidie, toute noire !" } },
  // lot D
  { id: "brille", scene: "lave", d: 0.1, prompt: "La nuit, la lave brille dans le noir. Pourquoi ?",
    clue: "Pense aux braises du feu de camp : très chaudes, elles brillent.", why: "Elle est si chaude qu'elle brille, comme les braises du feu !", target: "chaude",
    opts: { chaude: { art: "🔥", label: "Elle est très chaude" }, piles: { art: "🔋", label: "Elle a des piles" }, mouillee: { art: "💧", label: "Elle est mouillée" } },
    retry: { piles: "Ha ha ! La lave n'a pas de piles. Elle brille parce qu'elle est très, très chaude.",
      mouillee: "Non, la lave n'est pas mouillée : c'est de la roche fondue, si chaude qu'elle brille." } },
  { id: "lente", scene: "coulee", d: 0.4, prompt: "La lave est très épaisse. Le plus souvent, comment avance-t-elle ?",
    clue: "Pense au miel : épais, il coule tout doucement.", why: "Le plus souvent, elle avance lentement, comme du miel très épais.", target: "lente",
    opts: { lente: { art: "🍯", label: "Lentement, comme du miel" }, fusee: { art: "🚀", label: "Très vite, comme une fusée" } },
    retry: { fusee: "Pas comme une fusée ! La lave est très épaisse : le plus souvent, elle avance lentement, comme du miel." } },
  // Livraison 6, lot 7 : huit questions de plus (sources dans le README)
  { id: "cote", scene: "lave_deux", d: 0.3, prompt: "Cette coulée est rouge d'un côté, et noire de l'autre. De quel côté est-elle la plus chaude ?",
    clue: "Tant qu'elle est brûlante, la lave brille.", why: "Du côté rouge ! En refroidissant, la lave devient sombre, puis toute noire.", target: "rouge",
    opts: { rouge: { art: "lave", label: "Du côté rouge" }, noir: { art: "pierre", label: "Du côté noir" } },
    retry: { noir: "Le côté noir a déjà refroidi. Cherche le côté qui brille !" } },
  { id: "croute", scene: "coulee", d: 0.6, prompt: "La lave commence à refroidir. Où devient-elle noire en premier ?",
    clue: "C'est l'air frais qui la refroidit.", why: "Sur le dessus : au contact de l'air, une croûte noire se forme. Dessous, la lave est encore rouge et brûlante !", target: "dessus",
    opts: { dessus: { art: "lave_dessus", label: "Sur le dessus" }, dedans: { art: "lave_dedans", label: "Au milieu" } },
    retry: { dedans: "Au milieu, la lave reste au chaud très longtemps. Cherche l'endroit qui touche l'air frais." } },
  { id: "tunnel", d: 0.7, prompt: "La lave a coulé sous sa croûte dure, puis elle est partie. Que reste-t-il ?",
    clue: "La croûte est restée en haut, et dessous, il n'y a plus rien.", why: "Un tunnel ! Certains tunnels de lave sont si grands qu'on peut marcher dedans.", target: "tunnel",
    opts: { tunnel: { art: "tunnel_lave", label: "Un tunnel" }, lac: { art: "endormi_lac", label: "Un lac" }, fumee: { art: "fumee", label: "De la fumée" } },
    retry: { lac: "Un lac, c'est plein d'eau. Ici, la lave est partie : dessous, c'est tout vide !", fumee: "La fumée s'envole, mais la croûte de pierre reste. Et dessous, c'est tout vide !" } },
  { id: "coussins", scene: "lave_coussins", d: 0.6, prompt: "Au fond de la mer, la lave refroidit d'un seul coup. À quoi ressemble-t-elle ?",
    clue: "Regarde : c'est tout rond, et ça s'empile.", why: "À des coussins ! Au fond de la mer, la lave fait de grosses boules de pierre, l'une sur l'autre.", target: "coussins",
    opts: { coussins: { art: "coussin", label: "À des coussins" }, etoiles: { art: "⭐", label: "À des étoiles" }, crayons: { art: "🖍️", label: "À des crayons" } },
    retry: { etoiles: "Une étoile a des pointes ! Regarde bien : cette pierre est toute ronde.", crayons: "Un crayon est long et fin ! Regarde bien : cette pierre est toute ronde." } },
  { id: "cordes", scene: "lave_cordee", d: 0.7, prompt: "Regarde cette lave refroidie : sa peau s'est plissée en avançant. À quoi ressemble-t-elle ?",
    clue: "C'est long, rond et tout tordu.", why: "À de grosses cordes ! On l'appelle la lave cordée.", target: "cordes",
    opts: { cordes: { art: "corde", label: "À des cordes" }, briques: { art: "🧱", label: "À des briques" }, ballons: { art: "🎈", label: "À des ballons" } },
    retry: { briques: "Une brique a des coins bien droits ! Regarde : ici, tout est rond et tordu.", ballons: "Un ballon, c'est tout lisse ! Regarde : ici, la pierre est pleine de plis." } },
  { id: "verre", scene: "obsidienne", d: 0.9, prompt: "Parfois, la lave refroidit très, très vite. Elle devient une pierre noire qui brille… comme quoi ?",
    clue: "C'est tout lisse, et on peut presque se voir dedans.", why: "Comme du verre ! Cette pierre s'appelle l'obsidienne. Il y a très longtemps, on en faisait des couteaux.", target: "verre",
    opts: { verre: { art: "vitre", label: "Comme du verre" }, pain: { art: "🍞", label: "Comme du pain" }, laine: { art: "🧶", label: "Comme de la laine" } },
    retry: { pain: "Le pain ne brille pas, et il est plein de trous. Cherche quelque chose de lisse, qui brille.", laine: "La laine est toute douce, et elle ne brille pas. Cherche quelque chose de lisse, qui brille." } },
  { id: "orgues", scene: "orgues", d: 0.8, prompt: "En refroidissant tout doucement, cette lave s'est fendue en grandes colonnes. À quoi ressemblent-elles ?",
    clue: "Elles sont longues, toutes droites, et rangées côte à côte.", why: "À des crayons rangés dans leur boîte ! Ces colonnes de pierre s'appellent des orgues.", target: "crayons",
    opts: { crayons: { art: "boite_crayons", label: "À des crayons rangés" }, nuages: { art: "☁️", label: "À des nuages" }, roues: { art: "roue", label: "À des roues" } },
    retry: { nuages: "Un nuage est tout rond et tout léger ! Regarde : ces pierres sont toutes droites.", roues: "Une roue est ronde ! Regarde : ces pierres sont longues et toutes droites." } },
  { id: "vapeur", scene: "lave_mer", d: 0.6, prompt: "La lave brûlante arrive dans la mer. Qu'est-ce qui monte dans le ciel ?",
    clue: "Pense à l'eau de la casserole, quand elle bout.", why: "Un nuage de vapeur : la lave est si chaude que l'eau de mer se met à bouillir !", target: "vapeur",
    opts: { vapeur: { art: "nuage_vapeur", label: "De la vapeur" }, neige: { art: "❄️", label: "De la neige" }, plumes: { art: "🪶", label: "Des plumes" } },
    retry: { neige: "De la neige ? Elle fondrait tout de suite ! Pense à l'eau qui bout.", plumes: "Des plumes ? Il n'y a pas d'oiseau ici ! Pense à l'eau qui bout." } },
];

// ---------- 4. Volcans rouges, volcans gris ; endormis ou réveillés ----------
const TYPE_PROMPT = "Regarde bien ce volcan. Est-ce un volcan rouge, ou un volcan gris ?";
const TYPE_CLUE = "Un volcan rouge laisse couler sa lave. Un volcan gris lance un grand nuage de cendres.";
const TYPE_WHY = { rouge: "C'est un volcan rouge : sa lave est liquide, elle coule et jaillit.", gris: "C'est un volcan gris : il explose, et lance des cendres et des pierres très haut." };
const TYPE_RETRY = { rouge: "Regarde : la lave coule, et il n'y a pas de grand nuage gris.", gris: "Regarde : un grand nuage gris monte dans le ciel, et la lave ne coule pas." };
const TYPE_OPTS: Record<string, Opt> = { rouge: { art: "icone_rouge", label: "Volcan rouge" }, gris: { art: "icone_gris", label: "Volcan gris" } };
export const TYPE_SCENES = [
  { id: "fontaine", art: "rouge_fontaine", to: "rouge", d: 0.4 }, { id: "rivieres", art: "rouge_rivieres", to: "rouge", d: 0.4 },
  { id: "lac", art: "rouge_lac", to: "rouge", d: 0.7 }, { id: "panache", art: "gris_panache", to: "gris", d: 0.4 },
  { id: "pluie", art: "gris_pluie", to: "gris", d: 0.6 }, { id: "bombes", art: "gris_bombes", to: "gris", d: 0.6 },
] as const;
const SOMMEIL_PROMPT = "Regarde bien ce volcan. Est-il endormi, ou réveillé ?";
const SOMMEIL_CLUE = "Un volcan réveillé fume et gronde. Un volcan endormi est tout calme : des arbres poussent sur ses pentes.";
const SOMMEIL_WHY = { endormi: "Il est endormi : ni fumée, ni lave. Des arbres ont poussé, et parfois un lac remplit son cratère.",
  reveille: "Il est réveillé : il fume, il gronde, et le magma n'est pas loin." };
const SOMMEIL_RETRY = { endormi: "Regarde : pas de fumée, pas de lave… il est tout calme.", reveille: "Regarde bien : il fume ! Un volcan qui fume ne dort pas." };
const SOMMEIL_OPTS: Record<string, Opt> = { endormi: { art: "icone_endormi", label: "Endormi" }, reveille: { art: "icone_reveille", label: "Réveillé" } };
export const SOMMEIL_SCENES = [
  { id: "lac", art: "endormi_lac", to: "endormi", d: 0.5 }, { id: "foret", art: "endormi_foret", to: "endormi", d: 0.5 },
  { id: "fumee", art: "reveille_fume", to: "reveille", d: 0.5 }, { id: "lueur", art: "reveille_lueur", to: "reveille", d: 0.6 },
] as const;
export const AUVERGNE = {
  prompt: "Les volcans d'Auvergne, en France, n'ont pas craché de lave depuis des milliers d'années. Sont-ils endormis, ou réveillés ?",
  clue: "Des milliers d'années sans lave… c'est un très, très long sommeil !",
  why: "Ils sont endormis depuis très longtemps : on peut même se promener dessus !",
  retry: "Pas de lave depuis des milliers d'années : ils sont profondément endormis !",
};

// ---------- 5. Le métier de volcanologue ----------
export const METIER_Q: Q[] = [
  // Lot D bis : Octave a mis sa combinaison et son casque au début de la partie ; on dit à quoi ils servent, et on lui
  // fait mettre son masque.
  { id: "combinaison", d: 0, habit: "combi", prompt: "Octave s'approche de la lave. Qu'est-ce qui le protège de la chaleur ?",
    clue: "Il faut un habit brillant, qui renvoie la chaleur comme un miroir.", why: "La combinaison argentée renvoie la chaleur, comme un miroir renvoie la lumière.", target: "argent",
    opts: { argent: { art: "combinaison", label: "La combinaison argentée" }, maillot: { art: "🩱", label: "Le maillot de bain" }, short: { art: "🩳", label: "Le short" } },
    retry: { maillot: "Avec un maillot de bain, il aurait bien trop chaud ! Cherche un habit brillant.",
      short: "Un short ne protège pas de la chaleur de la lave. Cherche un habit brillant." } },
  { id: "casque", d: -0.4, habit: "casque", prompt: "Des petites pierres peuvent tomber du ciel. Qu'est-ce qui protège la tête d'Octave ?",
    clue: "Il faut quelque chose de très solide sur la tête.", why: "Un casque bien solide protège sa tête des pierres qui tombent.", target: "casque",
    opts: { casque: { art: "⛑️", label: "Un casque" }, casquette: { art: "🧢", label: "Une casquette" }, couronne: { art: "👑", label: "Une couronne" } },
    retry: { casquette: "Une casquette protège du soleil, pas des pierres ! Cherche quelque chose de très solide.",
      couronne: "Une couronne, c'est joli, mais ça ne protège pas la tête !" } },
  { id: "masque", d: 0.3, habit: "masque", prompt: "Le volcan souffle des gaz qui piquent le nez et la gorge. Que met Octave sur son visage ?",
    clue: "Il faut un masque qui nettoie l'air qu'on respire.", why: "Le masque à gaz nettoie l'air : il peut respirer sans tousser.", target: "masque",
    opts: { masque: { art: "masque", label: "Un masque à gaz" }, lunettes: { art: "🕶️", label: "Des lunettes de soleil" }, carnaval: { art: "🎭", label: "Un masque de carnaval" } },
    retry: { lunettes: "Les lunettes de soleil protègent les yeux, pas le nez ni la gorge.",
      carnaval: "Un masque de carnaval, c'est pour faire la fête : il ne nettoie pas l'air !" } },
  // La volcanologue (bottes, gants, marteau) : on la voit, dessinée, au-dessus des cartes.
  { id: "bottes", d: 0.1, scene: "volcanologue", prompt: "Près de la lave, le sol est très chaud. Que met la volcanologue à ses pieds ?",
    clue: "Il faut des chaussures très solides, qui ne fondent pas.", why: "Des bottes spéciales : leurs semelles ne fondent pas sur le sol chaud.", target: "bottes",
    opts: { bottes: { art: "bottes", label: "Des bottes spéciales" }, chaussettes: { art: "🧦", label: "Des chaussettes" }, pieds: { art: "🦶", label: "Rien, pieds nus" } },
    retry: { chaussettes: "Avec des chaussettes, elle se brûlerait les pieds ! Cherche des chaussures très solides.",
      pieds: "Surtout pas pieds nus : le sol est brûlant ! Cherche des chaussures très solides." } },
  { id: "gants", d: -0.1, scene: "volcanologue", prompt: "La volcanologue ramasse un caillou encore chaud. Que met-elle à ses mains ?",
    clue: "Il faut quelque chose d'épais, pour ne pas se brûler les doigts.", why: "Des gants épais protègent ses mains de la chaleur.", target: "gants",
    opts: { gants: { art: "🧤", label: "Des gants épais" }, bagues: { art: "💍", label: "Des bagues" }, rien: { art: "✋", label: "Rien du tout" } },
    retry: { bagues: "Des bagues, c'est joli, mais ça ne protège pas de la chaleur ! Cherche quelque chose d'épais.",
      rien: "Sans rien, elle se brûlerait les doigts ! Cherche quelque chose d'épais." } },
  { id: "marteau", d: 0.4, scene: "volcanologue", prompt: "La volcanologue veut étudier la lave refroidie. Avec quoi en casse-t-elle un petit morceau ?",
    clue: "La lave refroidie, c'est de la pierre, très dure.", why: "Avec un marteau spécial, elle casse un petit morceau de pierre : elle l'étudiera au laboratoire.", target: "marteau",
    opts: { marteau: { art: "🔨", label: "Un marteau spécial" }, cuillere: { art: "🥄", label: "Une cuillère" }, plume: { art: "🪶", label: "Une plume" } },
    retry: { cuillere: "Une cuillère, c'est pour la soupe ! La lave refroidie, c'est de la pierre très dure.",
      plume: "Une plume est bien trop douce ! La lave refroidie, c'est de la pierre très dure." } },
  { id: "sismometre", d: 0.6, prompt: "Quel appareil sent la terre trembler ?",
    clue: "Cherche l'appareil qui dessine des zigzags quand la terre bouge.", why: "Le sismomètre sent la terre trembler, et dessine des zigzags. Beaucoup de zigzags : le volcan se réveille !", target: "sismo",
    opts: { sismo: { art: "sismometre", label: "Le sismomètre" }, radio: { art: "📻", label: "La radio" }, tele: { art: "📺", label: "La télévision" } },
    retry: { radio: "La radio fait de la musique ! Cherche l'appareil qui dessine des zigzags.",
      tele: "La télévision montre des images, mais elle ne sent pas la terre trembler." } },
  { id: "thermometre", d: -0.2, prompt: "Comment la volcanologue sait-elle si la lave est très chaude ?",
    clue: "Un appareil mesure la chaleur, sans toucher.", why: "Avec un thermomètre spécial, de loin. On ne touche jamais la lave !", target: "thermo",
    opts: { thermo: { art: "🌡️", label: "Avec un thermomètre" }, main: { art: "✋", label: "En la touchant" }, langue: { art: "👅", label: "En la goûtant" } },
    retry: { main: "Surtout pas ! La lave brûle : on ne la touche jamais.", langue: "Beurk, surtout pas ! La lave brûle : on ne la goûte jamais !" } },
  { id: "drone", d: 0.5, prompt: "Comment regarder au fond du cratère, sans s'approcher ?",
    clue: "Il faut quelque chose qui vole au-dessus du cratère.", why: "Le drone vole au-dessus du cratère et prend des photos : la volcanologue reste à l'abri.", target: "drone",
    opts: { drone: { art: "drone", label: "Avec un drone" }, loupe: { art: "🔍", label: "Avec une loupe" }, echelle: { art: "🪜", label: "Avec une échelle" } },
    retry: { loupe: "La loupe montre les petites choses, tout près. Le cratère est grand, et bien trop dangereux !",
      echelle: "Avec une échelle, il faudrait s'approcher : bien trop dangereux ! Cherche ce qui vole." } },
  { id: "partir", d: -0.2, prompt: "Le volcan se réveille. Que font les gens qui habitent tout près ?",
    clue: "Les volcanologues préviennent tout le monde : il faut aller loin du volcan.", why: "Les volcanologues préviennent tout le monde à temps : on s'éloigne avec les adultes, et on est en sécurité.", target: "partir",
    opts: { partir: { art: "partir", label: "Ils s'éloignent avec les adultes" }, voir: { art: "lave", label: "Ils vont voir la lave" }, lit: { art: "🛏️", label: "Ils se cachent sous le lit" } },
    retry: { voir: "Surtout pas ! La lave est bien trop dangereuse. On s'éloigne, avec les adultes.",
      lit: "Sous le lit, on serait encore tout près du volcan ! On s'éloigne, avec les adultes." } },
  { id: "metier", d: -0.5, prompt: "Que fait une volcanologue ?",
    clue: "Dans son nom, on entend le mot volcan !", why: "Elle étudie et surveille les volcans, pour prévenir les gens quand ils se réveillent.", target: "volcans",
    opts: { volcans: { art: "volcanologue", label: "Elle surveille les volcans" }, animaux: { art: "🐾", label: "Elle soigne les animaux" }, bus: { art: "🚌", label: "Elle conduit le bus" } },
    retry: { animaux: "Ça, c'est le métier de vétérinaire ! La volcanologue, elle, s'occupe des volcans.",
      bus: "Ça, c'est le métier de chauffeur de bus ! La volcanologue, elle, s'occupe des volcans." } },
];

// ---------- 6. Les volcans du monde ----------
export const MONDE_V = [
  { id: "fuji", code: "JP", label: "Le mont Fuji", d: 0.6, prompt: "Voici le mont Fuji, un volcan endormi au chapeau de neige. Il est au Japon : touche le drapeau du Japon." },
  { id: "etna", code: "IT", label: "L'Etna", d: 0.7, prompt: "Voici l'Etna, un volcan rouge qui se réveille très souvent. Il est en Italie : touche le drapeau de l'Italie." },
  { id: "stromboli", code: "IT", label: "Le Stromboli", d: 0.9, prompt: "Voici le Stromboli, une petite île volcan qui lance des étincelles toutes les quelques minutes. Il est en Italie : touche le drapeau de l'Italie." },
  { id: "fournaise", code: "FR", label: "Le piton de la Fournaise", d: 0.6, prompt: "Voici le piton de la Fournaise, un volcan rouge sur l'île de La Réunion, loin dans l'océan. La Réunion, c'est la France : touche le drapeau de la France." },
  { id: "puy", code: "FR", label: "Le puy de Dôme", d: 0.5, prompt: "Voici le puy de Dôme et ses voisins, des volcans endormis depuis très longtemps. Ils sont en France : touche le drapeau de la France." },
  { id: "hawai", code: "US", label: "Hawaï", d: 1.0, prompt: "Voici un volcan d'Hawaï, où la lave coule jusqu'à la mer. Hawaï, ce sont des îles des États-Unis : touche le drapeau des États-Unis." },
  { id: "geyser", code: "US", label: "Yellowstone", d: 1.0, prompt: "À Yellowstone, aux États-Unis, la chaleur du volcan fait jaillir des geysers d'eau chaude. Touche le drapeau des États-Unis." },
  { id: "indonesie", code: "ID", label: "L'Indonésie", d: 1.1, prompt: "L'Indonésie est le pays qui a le plus de volcans réveillés au monde ! Touche le drapeau de l'Indonésie." },
  { id: "santorin", code: "GR", label: "Santorin", d: 1.1, prompt: "Voici une île en forme de croissant, fabriquée par un volcan. Elle est en Grèce : touche le drapeau de la Grèce." },
  { id: "andes", code: "CL", label: "Les Andes", d: 1.2, prompt: "Au Chili, des volcans se dressent tout le long de grandes montagnes, les Andes. Touche le drapeau du Chili." },
  { id: "cameroun", code: "CM", label: "Le mont Cameroun", d: 1.2, prompt: "Voici le mont Cameroun, un volcan d'Afrique qui se réveille de temps en temps. Touche le drapeau du Cameroun." },
  // lot D
  { id: "pelee", code: "FR", label: "La montagne Pelée", d: 0.7, prompt: "Voici la montagne Pelée, un volcan de la Martinique, une île au soleil. La Martinique, c'est la France : touche le drapeau de la France." },
  { id: "vesuve", code: "IT", label: "Le Vésuve", d: 0.8, prompt: "Voici le Vésuve, un volcan près de la ville de Naples, au bord de la mer. Il est en Italie : touche le drapeau de l'Italie." },
  { id: "sakurajima", code: "JP", label: "Le Sakurajima", d: 0.9, prompt: "Voici le Sakurajima, un volcan du Japon qui fume presque tous les jours. Touche le drapeau du Japon." },
  { id: "kamtchatka", code: "RU", label: "Le Kamtchatka", d: 1.1, prompt: "Au Kamtchatka, en Russie, des volcans fument au milieu de la neige et des forêts. Touche le drapeau de la Russie." },
  { id: "misti", code: "PE", label: "Le Misti", d: 1.1, prompt: "Voici le Misti, un grand volcan au chapeau de neige, au Pérou. Touche le drapeau du Pérou." },
];
// Drapeaux proposés à côté : bien différents (ni jumeaux, ni trop proches du bon).
export const FLAG_POOL = ["FR", "IT", "JP", "US", "ID", "GR", "CL", "CM", "GB", "DE", "CA", "CN", "IN", "BE", "MA", "SE"];
const CLOSE: [string, string][] = [["CL", "US"], ["FR", "GB"], ["ID", "JP"], ["IT", "MA"], ["PE", "CA"], ["RU", "FR"]];
const tooClose = (a: string, b: string) => [...TWINS, ...CLOSE].some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const flagWhy = (code: string) => `C'est le drapeau ${FLAG_BY_CODE[code].of} : ${FLAG_BY_CODE[code].desc}.`;
const flagClue = (code: string) => `Le drapeau ${FLAG_BY_CODE[code].of} : ${FLAG_BY_CODE[code].desc}.`;
const flagRetry = (w: string, t: string) => `Ça, c'est le drapeau ${FLAG_BY_CODE[w].of}. Cherche le drapeau ${FLAG_BY_CODE[t].of}.`;
const flagHint4 = (code: string) => `Le drapeau ${FLAG_BY_CODE[code].of}, c'est celui qui brille.`;
export const GEYSER_Q: Q = {
  id: "geyser", scene: "chauffe", d: 0.4, prompt: "Sous la terre, le volcan rend l'eau très chaude. Qu'est-ce qui jaillit du sol ?",
  clue: "L'eau chauffée par le volcan devient si chaude qu'elle jaillit, comme une fontaine.", why: "Un geyser : de l'eau chaude et de la vapeur jaillissent très haut, comme une fontaine !", target: "geyser",
  opts: { geyser: { art: "geyser", label: "Un geyser d'eau chaude" }, neige: { art: "❄️", label: "De la neige" }, chocolat: { art: "☕", label: "Du chocolat chaud" } },
  retry: { neige: "La neige, c'est quand il fait froid ! Ici, le volcan chauffe l'eau.", chocolat: "Ha ha ! Du chocolat chaud, ce serait bien… mais non : c'est de l'eau chaude qui jaillit !" },
};

// ---------- Présentations ----------
// Lot D : au début de chaque partie, Octave enfile sa combinaison sous les yeux de l'enfant (une marionnette peinte :
// scripts/illustration/marionnettes.py). Chaque chapitre se présente aussi, une fois par partie, tant qu'il est nouveau.
export const INTROS: Record<string, { text: string; art: string }> = {
  [PARTIES]: { art: "monte", text: "Aujourd'hui, Octave est volcanologue ! Il a coupé un volcan en deux, comme une pomme, pour voir ce qu'il y a dedans." },
  [ERUPTION]: { art: "eruption", text: "Tout au fond, sous le volcan, il fait si chaud que la roche fond : c'est le magma. Quand il monte et qu'il sort par le cratère, c'est l'éruption !" },
  [LAVE]: { art: "lave", text: "La lave, c'est de la roche fondue, plus chaude qu'un four ! Elle coule comme une soupe épaisse… puis elle refroidit, et devient de la pierre." },
  [TYPES]: { art: "icone_rouge", text: "Il y a des volcans rouges, qui laissent couler leur lave, et des volcans gris, qui explosent en lançant des cendres. Et certains volcans sont endormis depuis très longtemps…" },
  [METIER]: { art: "sismometre", text: "Les volcanologues surveillent les volcans, avec des habits et des appareils spéciaux. Quand un volcan se réveille, ils préviennent tout le monde. À toi d'essayer !" },
  [MONDE]: { art: "fuji", text: "Il y a des volcans partout dans le monde : au Japon, en Italie, en France… Partons les voir, avec les drapeaux de leurs pays !" },
};
const introShown = new WeakMap<Ctx, Set<string>>();
// La tenue d'Octave pendant la partie : la scène du début l'habille (combinaison et casque) ; la question du masque le
// lui fait mettre, et il le garde jusqu'à la fin de la partie.
const tenuePartie = new WeakMap<Ctx, Tenue>();
export const ENFILE = "Octave enfile sa combinaison argentée.";
/** Ce que dit Plume au début de chaque partie, pendant qu'Octave s'habille (avant que l'enfant réveille le volcan). */
export const SEANCE = `${ENFILE} En route pour le volcan !`;

// ---------- Fabriques d'exercices ----------
const base = (kind: Kind, key: string, chap: string, d: number, form: Item["form"], guess: number) =>
  ({ kind, key, chap, skill: chap, difficulty: d, form, guess, level: 0 });

function makePartie(r: Rng): VolcanItem {
  const target = r.pick([...COUPE_PARTS]);
  const ask = r.pick(PARTS[target].asks);
  return { ...base("partie", `partie:${target}:${PARTS[target].asks.indexOf(ask)}`, PARTIES, ask.d, "image", 1 / 5), target, choices: [...COUPE_PARTS],
    opts: Object.fromEntries(COUPE_PARTS.map((k) => [k, { art: "", label: PART_LABEL[k] }])), scene: ["coupe"], prompt: ask.p, clue: PARTS[target].clue,
    why: PARTS[target].why, win: `Oui ! ${PARTS[target].why}`, retry: Object.fromEntries(COUPE_PARTS.filter((k) => k !== target).map((k) => [k, PART_RETRY(k)])) };
}

function makeIntrus(r: Rng): VolcanItem { return intrusItem(r.pick(INTRUS), r); }
function intrusItem(x: Intrus, r: Rng): VolcanItem {
  const parts = r.shuffle([...COUPE_PARTS]);
  return { ...base("intrus", `intrus:${x.id}`, PARTIES, -0.4, "image", 1 / 6), target: "intrus", choices: ["intrus", ...parts], intrus: x.id,
    opts: Object.fromEntries([["intrus", { art: x.e, label: cap(x.nom) }], ...parts.map((k) => [k, { art: "", label: PART_LABEL[k] }])]),
    scene: ["coupe"], prompt: INTRUS_Q.prompt, clue: INTRUS_Q.clue, why: x.why, win: `Oui ! ${x.why}`,
    retry: Object.fromEntries(parts.map((k) => [k, intrusRetry(k)])) };
}
function makeOutil(r: Rng): VolcanItem {
  const o = r.pick(OUTILS);
  const parts = COUPE_PARTS.filter((k) => o.etat === "apres" || (k !== "coulee" && k !== "cendres"));
  return { ...base("outil", `outil:${o.id}`, PARTIES, -0.2, "manipulation", 1 / parts.length), target: o.cible, choices: [...parts], outil: o.id,
    opts: Object.fromEntries(parts.map((k) => [k, { art: "", label: PART_LABEL[k] }])), scene: ["coupe"],
    prompt: o.prompt, clue: o.clue, why: o.why, win: `Bravo ! ${o.why}`,
    retry: Object.fromEntries(parts.filter((k) => k !== o.cible).map((k) => [k, outilRetry(o, k)])) };
}
function makeErreur(r: Rng): VolcanItem {
  const vrai = r.pick([...COUPE_PARTS]);
  const juste = r.next() < 0.4;
  const dit = juste ? vrai : r.pick(COUPE_PARTS.filter((k) => k !== vrai));
  // la réponse : « oui » s'il a raison ; sinon « non », puis on touche la partie qu'il a nommée (dit)
  const target = juste ? "oui" : "non";
  return { ...base("erreur", `erreur:${vrai}:${dit}`, PARTIES, juste ? -0.1 : 0.3, "image", 1 / 2), target, choices: ["oui", "non"], vrai, dit,
    opts: { oui: { art: "👍", label: ERREUR_OUI }, non: { art: "👍", label: ERREUR_NON } }, scene: ["coupe"],
    prompt: erreurPrompt(dit), clue: erreurClue(vrai), why: PARTS[juste ? vrai : dit].why, win: juste ? erreurBon(vrai) : erreurFin(dit),
    retry: juste ? { non: erreurSi(vrai) } : { oui: erreurFaux(vrai), ...Object.fromEntries(COUPE_PARTS.filter((k) => k !== dit).map((k) => [k, PART_RETRY(k)])) } };
}

function makeSuite(r: Rng, edge: Edge, easy: boolean): VolcanItem {
  const no = new Set<StepId>([edge.from, ...succ(edge.from), ...alike(edge.to)]);
  if (easy) for (const s of succ(edge.to)) no.add(s);
  const wrong = r.shuffle((Object.keys(STEPS) as StepId[]).filter((s) => !no.has(s))).slice(0, 2);
  const choices = r.shuffle([edge.to, ...wrong]);
  return { ...base("suite", `suite:${edge.from}>${edge.to}`, ERUPTION, edge.d, "recit", 1 / 3), target: edge.to, choices,
    opts: Object.fromEntries(choices.map((c) => [c, optOf(c)])), scene: [edge.from], prompt: edge.prompt, clue: edge.clue,
    why: edge.why, win: `Oui ! ${edge.why}`, retry: Object.fromEntries(wrong.map((w) => [w, `${cest(w)} Ce n'est pas ce qui vient juste après.`])) };
}

// L'étape qui manque : quatre étapes qui se suivent, l'une cachée ; les mauvaises réponses ne peuvent pas aller à sa place.
export function walks(): StepId[][] {
  const out: StepId[][] = [];
  const go = (seq: StepId[]) => {
    if (seq.length === 4) { out.push(seq); return; }
    for (const n of succ(seq[seq.length - 1])) if (!seq.includes(n)) go([...seq, n]);
  };
  for (const s of Object.keys(STEPS) as StepId[]) go([s]);
  return out;
}
export function ordreItem(seq: StepId[], miss: number, r: Rng): VolcanItem {
  const prev = seq[miss - 1], next = seq[miss + 1], target = seq[miss];
  const fits = (s: StepId) => hasEdge(prev, s) && hasEdge(s, next);
  const pool = (Object.keys(STEPS) as StepId[]).filter((s) => !seq.includes(s) && !fits(s) && !alike(target).includes(s));
  const wrong = r.shuffle(pool).slice(0, 2);
  const choices = r.shuffle([target, ...wrong]);
  const why = EDGES.find((e) => e.from === prev && e.to === target)!.why;
  return { ...base("ordre", `ordre:${seq.join(">")}:${miss}`, ERUPTION, 0.9, "recit", 1 / 3), target, choices, seq, miss,
    opts: Object.fromEntries(choices.map((c) => [c, optOf(c)])), scene: [], prompt: ORDRE_PROMPT, clue: ordreClue(prev, next), why, win: `Oui ! ${why}`,
    retry: Object.fromEntries(wrong.map((w) => [w, `${cest(w)} Regarde ce qui vient avant, et ce qui vient après.`])) };
}
const makeOrdre = (r: Rng) => ordreItem(r.pick(walks()), r.next() < 0.5 ? 1 : 2, r);

function fromQ(kind: Kind, chap: string, q: Q, r: Rng): VolcanItem {
  const choices = r.shuffle(Object.keys(q.opts));
  return { ...base(kind, `${kind}:${q.id}`, chap, q.d, "image", 1 / choices.length), target: q.target, choices, opts: q.opts,
    scene: q.scene ? [q.scene] : [], prompt: q.prompt, clue: q.clue, why: q.why, win: `Oui ! ${q.why}`, retry: q.retry,
    ...(q.habit ? { habit: q.habit } : {}) };
}

function makeType(r: Rng): VolcanItem {
  const s = r.pick([...TYPE_SCENES]);
  const other = s.to === "rouge" ? "gris" : "rouge";
  return { ...base("type", `type:${s.id}`, TYPES, s.d, "image", 1 / 2), target: s.to, choices: r.shuffle(["rouge", "gris"]), opts: TYPE_OPTS,
    scene: [s.art], prompt: TYPE_PROMPT, clue: TYPE_CLUE, why: TYPE_WHY[s.to], win: `Oui ! ${TYPE_WHY[s.to]}`, retry: { [other]: TYPE_RETRY[s.to] } };
}
function makeSommeil(r: Rng): VolcanItem {
  const s = r.pick([...SOMMEIL_SCENES]);
  const other = s.to === "endormi" ? "reveille" : "endormi";
  return { ...base("type", `sommeil:${s.id}`, TYPES, s.d, "image", 1 / 2), target: s.to, choices: r.shuffle(["endormi", "reveille"]), opts: SOMMEIL_OPTS,
    scene: [s.art], prompt: SOMMEIL_PROMPT, clue: SOMMEIL_CLUE, why: SOMMEIL_WHY[s.to], win: `Oui ! ${SOMMEIL_WHY[s.to]}`, retry: { [other]: SOMMEIL_RETRY[s.to] } };
}
function makeAuvergne(r: Rng): VolcanItem {
  return { ...base("type", "sommeil:auvergne", TYPES, 0.8, "recit", 1 / 2), target: "endormi", choices: r.shuffle(["endormi", "reveille"]), opts: SOMMEIL_OPTS,
    scene: ["puy"], prompt: AUVERGNE.prompt, clue: AUVERGNE.clue, why: AUVERGNE.why, win: `Oui ! ${AUVERGNE.why}`, retry: { reveille: AUVERGNE.retry } };
}

function makeMonde(r: Rng): VolcanItem {
  const v = r.pick(MONDE_V);
  const wrong = r.shuffle(FLAG_POOL.filter((c) => c !== v.code && !tooClose(c, v.code))).slice(0, 2);
  const choices = r.shuffle([v.code, ...wrong]);
  return { ...base("monde", `monde:${v.id}`, MONDE, v.d, "symbole", 1 / 3), target: v.code, choices,
    opts: Object.fromEntries(choices.map((c) => [c, { art: c, label: FLAG_BY_CODE[c].name, flag: true }])), scene: [v.id, v.label],
    prompt: v.prompt, clue: flagClue(v.code), why: flagWhy(v.code), win: `Oui ! ${flagWhy(v.code)}`,
    retry: Object.fromEntries(wrong.map((w) => [w, flagRetry(w, v.code)])) };
}

function byLevel(lv: number, r: Rng): VolcanItem {
  const x = r.next();
  // lot F : au premier niveau, quatre façons de jouer avec la coupe (toucher, l'intrus, les outils, Octave se trompe)
  if (lv <= 1) return x < 0.34 ? makePartie(r) : x < 0.58 ? makeIntrus(r) : x < 0.8 ? makeOutil(r) : makeErreur(r);
  // lot D bis : le magma qui monte et la lave qui refroidit sont les scènes du début et de la fin de chaque partie
  if (lv === 2) return x < 0.45 ? makeSuite(r, r.pick(EDGES.filter((e) => e.q)), true) : x < 0.8 ? makeOrdre(r) : fromQ("eruption", ERUPTION, COUCHES_Q, r);
  if (lv === 3) return fromQ("lave", LAVE, r.pick(LAVE_Q), r);
  if (lv === 4) return x < 0.5 ? makeType(r) : x < 0.85 ? makeSommeil(r) : makeAuvergne(r);
  if (lv === 5) return fromQ("metier", METIER, r.pick(METIER_Q), r);
  return x < 0.8 ? makeMonde(r) : fromQ("monde", MONDE, GEYSER_Q, r);
}

// ---------- Le volcan coupé en deux : toucher une partie ----------
// Lot D : la coupe vivante, après l'éruption (les coulées, le nuage, la fumée) ; Octave réagit à chaque réponse.
function renderCoupe(item: VolcanItem, view: View) {
  const cv = coupeVivante({ etat: "apres", parties: true });
  cv.svg.querySelectorAll<SVGGElement>("[data-t]").forEach((g) => {
    g.addEventListener("click", () => {
      const t = g.getAttribute("data-t")!;
      cv.reagir(t); // la partie touchée réagit, bonne réponse ou non
      const ok = t === item.target;
      if (ok) cv.pose("waouh", true); else cv.pose("pense", false, 1500);
      view.answer(ok, g, ok ? undefined : item.retry[t] ?? "Regarde bien, et écoute encore.");
    });
  });
  view.stage.appendChild(cv.el);
  (view.stage as any)._vv = cv;
}

// ---------- Lot F : l'intrus, les outils d'Octave, Octave se trompe ----------
const r1 = (n: number) => Math.round(n * 10) / 10;
// Les parties touchées réagissent (comme dans « Touche… ») ; Octave réfléchit, puis la bonne explication.
function toucherPartie(cv: CoupeVivante, g: Element, item: VolcanItem, view: View, cible: string) {
  const t = g.getAttribute("data-t")!;
  if (t !== "intrus") cv.reagir(t);
  const ok = t === cible;
  if (ok) cv.pose("waouh", true); else cv.pose("pense", false, 1500);
  view.answer(ok, g, ok ? undefined : item.retry[t] ?? "Regarde bien, et écoute encore.");
}

// Lot G (retours de l'essai sur l'iPad : « on ne peut pas cliquer sur la glace ») : la glace et le chocolat sont posés au
// bord du cratère, entre le nuage de cendres et le cratère. Leur zone de toucher ne dépassait le dessin que de 4 unités
// (12 points) : un doigt d'enfant un peu à côté tombait sur le nuage ou le cratère. Et l'intrus ne répondait qu'au « clic »
// que le navigateur fabrique après l'appui (Safari peut ne pas le faire). Maintenant :
// - sa zone de toucher couvre le dessin et la marge d'un doigt tout autour (MARGE_DOIGT), par-dessus les parties du volcan ;
// - elle est faite comme celles des parties (un bouton qui ne contient que sa zone) ; le dessin est à part, dessous ;
// - la question répond au doigt lui-même (repondreAuDoigt), comme le magma et le soleil.
/** La marge d'un doigt d'enfant autour du dessin de l'intrus, en unités du repère 280 × 160 (8 unités : environ 24 points
 *  en paysage, 23 en portrait, 4 à 5 mm sur l'iPad Pro 11). */
export const MARGE_DOIGT = 8;
/** La zone de toucher de l'intrus (repère de la coupe) : son dessin, et la marge d'un doigt tout autour. */
export function zoneIntrus(x: Intrus): { x: number; y: number; l: number; h: number } {
  const c = x.t + 2 * MARGE_DOIGT;
  return { x: x.x - c / 2, y: x.y - c / 2, l: c, h: c };
}
// La partie du volcan sous le doigt (la plus haute), ou rien.
function partieSous(svg: SVGSVGElement, e: PointerEvent): Element | null {
  for (const el of document.elementsFromPoint?.(e.clientX, e.clientY) ?? []) {
    const z = el.closest?.("[data-t]");
    if (z && svg.contains(z)) return z;
  }
  const z = (e.target as Element | null)?.closest?.("[data-t]"); // navigateur (ou DOM simulé) sans elementsFromPoint
  return z && svg.contains(z) ? z : null;
}
/** Lot G : une question de la coupe qui répond au doigt lui-même : l'appui, puis le doigt levé au même endroit
 *  (pointerdown, pointerup), comme le magma et le soleil, sans attendre le « clic » que le navigateur fabrique ensuite.
 *  Ce clic-là, s'il vient, ne compte pas une deuxième fois : il arrive moins de 700 ms après le doigt levé, à l'heure
 *  des événements (un appareil occupé peut les traiter en retard) comme à l'heure où ils sont traités (si l'heure d'un
 *  événement n'était pas comparable) ; le clic reste pour le clavier (« activable »).
 *  Chaque doigt compte à part : un autre doigt posé ailleurs (la main qui tient l'iPad) n'empêche pas de répondre ; un
 *  doigt resté posé plus de 2,5 s (une main qui repose sur l'écran) ou qui a glissé loin ne répond pas.
 *  « Répondre après la question » : l'hôte arrête les appuis pendant la question ; un doigt posé pendant la question et
 *  levé après ne répond donc pas (son appui n'est jamais arrivé ici). */
export function repondreAuDoigt(svg: SVGSVGElement, cible: (e: PointerEvent) => Element | null, toucher: (g: Element) => void) {
  const appuis = new Map<number, { x: number; y: number; t: number }>();
  const heure = (e: Event) => e.timeStamp || performance.now();
  let leve = -1e9, leveTraite = -1e9;
  svg.addEventListener("pointerdown", (e) => {
    if (e.button <= 0) appuis.set(e.pointerId, { x: e.clientX, y: e.clientY, t: heure(e) });
  });
  svg.addEventListener("pointerup", (e) => {
    leve = heure(e); leveTraite = performance.now();
    const a = appuis.get(e.pointerId);
    appuis.delete(e.pointerId);
    if (!a || leve - a.t > 2500 || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 40) return;
    const g = cible(e);
    if (g) toucher(g);
  });
  svg.addEventListener("pointercancel", (e) => { appuis.delete(e.pointerId); });
  svg.querySelectorAll("[data-t]").forEach((g) => g.addEventListener("click", (e) => {
    if (heure(e) - leve > 700 && performance.now() - leveTraite > 700) toucher(g);
  }));
}

function renderIntrus(item: VolcanItem, view: View) {
  const x = INTRUS.find((i) => i.id === item.intrus)!;
  const cv = coupeVivante({ etat: "apres", parties: true, label: "Un volcan coupé en deux : quelque chose n'a rien à faire là" });
  const im = imageImagier(x.e);
  const z = zoneIntrus(x);
  // le dessin (il s'envole quand on l'a trouvé) ; par-dessus tout, sa zone de toucher
  cv.sc.ajouter({ nom: "intrus", pivot: [x.x, x.y], etat: { o: 1 }, svg: `<g class="vintrus" aria-hidden="true">`
    + (im ? `<image class="vintrus-im" href="${urlImage(im.fichier)}" x="${r1(x.x - x.t / 2)}" y="${r1(x.y - x.t / 2)}" width="${x.t}" height="${x.t}"/>` : "")
    + `</g>` });
  cv.sc.ajouter({ nom: "intrus-zone", pivot: [x.x, x.y], etat: { o: 1 }, svg: `<g data-t="intrus" class="vpart vintrus-zone" role="button" aria-label="${cap(x.nom)}">`
    + `<rect class="hit" x="${r1(z.x)}" y="${r1(z.y)}" width="${z.l}" height="${z.h}" rx="12" fill="none" pointer-events="all"/></g>` });
  const zone = cv.svg.querySelector<SVGGElement>('[data-t="intrus"]')!;
  activable(zone);
  const toucher = (g: Element) => {
    if (g === zone && item.target === "intrus" && !cv.el.classList.contains("fini")) {
      // l'intrus s'en va (il s'envole, tout petit), et sa zone avec lui ; des étincelles
      cv.el.classList.add("fini");
      const part = { de: 200, a: 600, vers: { y: -24, s: 0.4, o: 0 }, courbe: "entree" as const };
      void cv.sc.jouer([{ p: "intrus", ...part }, { p: "intrus-zone", ...part }, ...etincelles(cv.sc, x.x, x.y, 100, 10)]);
    }
    toucherPartie(cv, g, item, view, "intrus");
  };
  // au doigt : l'intrus d'abord, à un doigt près autour de son dessin ; sinon, la partie du volcan sous le doigt
  repondreAuDoigt(cv.svg, (e) => {
    const p = versScene(cv.svg, e);
    if (p && p.x >= z.x && p.x <= z.x + z.l && p.y >= z.y && p.y <= z.y + z.h) return zone;
    return partieSous(cv.svg, e);
  }, toucher);
  view.stage.appendChild(cv.el);
  (view.stage as any)._vv = cv;
}

// Le dessin d'un outil d'Octave : le drone (dessin du volcan), le thermomètre (imagier), le petit drapeau.
const FANION = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 92 V10" stroke="#7A5632" stroke-width="7" stroke-linecap="round"/>`
  + `<path d="M33 12 L86 28 L33 46 Z" fill="#2FB8C2" stroke="#273043" stroke-width="4" stroke-linejoin="round"/>`
  + `<path d="M46 38 L56 24 L66 34 Z" fill="#FF7F50"/><ellipse cx="30" cy="93" rx="12" ry="4" fill="rgba(39,48,67,.22)"/></svg>`;
const outilHTML = (o: Outil) => (o.art === "fanion" ? FANION : VART[o.art] ? vartSVG(o.art) : emoji(o.art));
// Où l'outil attend, à côté d'Octave (sur son plateau, à gauche du volcan).
export const OUTIL_DEPART = { x: 70, y: 112 };

function renderOutil(item: VolcanItem, view: View) {
  const o = OUTILS.find((x) => x.id === item.outil)!;
  const cv = coupeVivante({ etat: o.etat, parties: true, label: o.etat === "calme" ? "Un volcan endormi, coupé en deux" : "Un volcan coupé en deux" });
  // le volcan endormi : pas de lave ni de nuage à toucher
  for (const k of COUPE_PARTS) if (!item.choices.includes(k)) cv.svg.querySelector(`[data-t="${k}"]`)?.remove();
  const outil = h("button", { type: "button", class: `voutil voutil-${o.art === "🌡️" ? "thermo" : o.art}`, "aria-label": `${cap(o.nom)} d'Octave : glisse-le ${JUSQUA[o.cible]}, ou touche l'endroit`, html: outilHTML(o) });
  const placer = (x: number, y: number) => { outil.style.left = `${(x / 280) * 100}%`; outil.style.top = `${(y / 160) * 100}%`; };
  placer(OUTIL_DEPART.x, OUTIL_DEPART.y);
  cv.el.appendChild(outil);
  let fini = false, glisse = false, bouge = false, x0 = 0, y0 = 0, encore = 0;
  const retour = () => { outil.classList.add("revient"); placer(OUTIL_DEPART.x, OUTIL_DEPART.y); setTimeout(() => outil.classList.remove("revient"), 450); };
  const poser = (g: Element) => {
    if (fini) return;
    const t = g.getAttribute("data-t")!;
    if (t === o.cible) {
      fini = true;
      outil.classList.add("revient", "pose");
      placer(o.x, o.y);
      cv.svg.querySelectorAll(".vpart").forEach((z) => z.setAttribute("tabindex", "-1"));
      if (o.vise) {
        // le thermomètre revient dans la main d'Octave ; un trait de visée montre la lave, de loin
        const [vx, vy] = o.vise;
        cv.sc.ajouter({ nom: "visee", pivot: [vx, vy], etat: { o: 0 }, svg: `<g class="vvisee" aria-hidden="true"><line x1="${o.x + 6}" y1="${o.y - 4}" x2="${vx}" y2="${vy}" stroke="#FFC145" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>`
          + `<circle cx="${vx}" cy="${vy}" r="5.5" fill="rgba(255,193,69,.22)" stroke="#FFC145" stroke-width="1.6"/></g>` });
        void cv.sc.jouer([{ p: "visee", de: 200, a: 500, vers: { o: 1 } }, ...etincelles(cv.sc, vx, vy, 450, 10)]);
      } else void cv.sc.jouer(etincelles(cv.sc, o.x, o.y, 300, 12));
    } else retour();
    toucherPartie(cv, g, item, view, o.cible);
  };
  // toucher une partie : l'outil y va (au clavier aussi : les parties sont des boutons)
  cv.svg.querySelectorAll<SVGGElement>("[data-t]").forEach((g) => g.addEventListener("click", () => poser(g)));
  // glisser l'outil du doigt
  const sous = (e: PointerEvent) => {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const z = el.closest?.("[data-t]");
      if (z && cv.svg.contains(z)) return z;
    }
    return null;
  };
  outil.addEventListener("pointerdown", (e) => {
    if (fini) return;
    glisse = true; bouge = false; x0 = e.clientX; y0 = e.clientY;
    outil.classList.add("tenu");
    try { outil.setPointerCapture(e.pointerId); } catch { /* */ }
  });
  outil.addEventListener("pointermove", (e) => {
    if (!glisse) return;
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) bouge = true;
    const r = cv.el.getBoundingClientRect();
    if (!r.width) return;
    placer(((e.clientX - r.left) / r.width) * 280, ((e.clientY - r.top) / r.height) * 160);
  });
  const lacher = (e: PointerEvent) => {
    if (!glisse) return;
    glisse = false;
    outil.classList.remove("tenu");
    if (!bouge) { retour(); return; }
    const z = sous(e);
    if (z) poser(z);
    else { retour(); if (encore++ < 2) void view.say(OUTIL_ENCORE(o)); }
  };
  outil.addEventListener("pointerup", lacher);
  outil.addEventListener("pointercancel", () => { glisse = false; outil.classList.remove("tenu"); retour(); });
  view.stage.appendChild(cv.el);
  (view.stage as any)._vv = cv;
}

function renderErreur(item: VolcanItem, view: View) {
  const vrai = item.vrai!, dit = item.dit!, juste = vrai === dit;
  const cv = coupeVivante({ etat: "apres", parties: true, label: "Un volcan coupé en deux : Octave montre une partie" });
  cv.el.classList.add("vv-court", "vv-attend");
  const zones = Array.from(cv.svg.querySelectorAll<SVGGElement>("[data-t]"));
  // à l'étape 1, les parties du volcan ne sont pas des réponses (ni au doigt, ni pour VoiceOver)
  zones.forEach((z) => { z.setAttribute("tabindex", "-1"); z.setAttribute("aria-disabled", "true"); });
  // ce qu'Octave montre : la partie entourée (sans clignoter), et lui qui la montre
  cv.svg.querySelector(`[data-t="${vrai}"]`)?.classList.add("montree");
  cv.pose("montre");
  const st = view.stage as HTMLElement & { _phase?: number };
  st._phase = 1;
  const row = h("div", { class: "choices verreur" });
  for (const c of item.choices) {
    const b = h("button", { type: "button", class: `card pickcard labelled wcard${c === "non" ? " pouce-bas" : ""}`, "data-t": c, "aria-label": item.opts[c].label,
      html: `<span class="wart">${emoji("👍")}</span><span class="lab">${item.opts[c].label.replace(/\.$/, "")}</span>` });
    // une mauvaise réponse : Octave réfléchit, puis montre de nouveau la partie
    const pense = () => { cv.pose("pense"); setTimeout(() => { if (st._phase === 1 && cv.el.isConnected) cv.pose("montre"); }, 1500); };
    b.addEventListener("click", () => {
      if (st._phase !== 1) return;
      if (c === "oui") { if (juste) cv.pose("waouh", true); else pense(); view.answer(juste, b, juste ? undefined : item.retry.oui); return; }
      if (juste) { pense(); view.answer(false, b, item.retry.non); return; }
      // il se trompe : on lui montre la bonne partie (l'oreille et le premier indice redisent cette consigne-là)
      st._phase = 2;
      item.prompt = erreurEtape2(dit);
      const focus = row.contains(document.activeElement);
      row.remove();
      cv.el.classList.remove("vv-court", "vv-attend");
      cv.svg.querySelector(".montree")?.classList.remove("montree");
      zones.forEach((z) => { z.setAttribute("tabindex", "0"); z.removeAttribute("aria-disabled"); });
      if (focus) zones[0]?.focus({ preventScroll: true }); // le clavier et VoiceOver ne perdent pas leur place
      cv.pose("pense");
      void view.say(erreurMontre(vrai, dit));
    });
    row.appendChild(b);
  }
  zones.forEach((g) => g.addEventListener("click", () => { if (st._phase === 2) toucherPartie(cv, g, item, view, dit); }));
  // « oui » et « non » à côté du volcan (en dessous, en portrait) ; ensuite, le volcan reprend toute la place
  view.stage.appendChild(h("div", { class: "verreur-wrap" }, cv.el, row));
  (view.stage as any)._vv = cv;
}

// Un point de l'écran dans le repère de la scène (280 × 160).
const versScene = (svg: SVGSVGElement, e: PointerEvent): DOMPoint | null => {
  try {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(m.inverse());
  } catch { return null; } // navigateur (ou DOM simulé) sans géométrie SVG
};
// Un doigt qui montre le geste (indice) : posé sur la scène, en pourcentage de son repère.
function doigt(cv: CoupeVivante, x: number, y: number) {
  cv.el.querySelector(".vfinger")?.remove();
  const f = h("span", { class: "vfinger", "aria-hidden": "true", html: emoji("👆") });
  f.style.left = `${(x / 280) * 100}%`; f.style.top = `${(y / 160) * 100}%`;
  cv.el.appendChild(f);
  return f;
}

// ---------- Faire monter le magma : glisser le doigt de la poche jusqu'au cratère (ou toucher la poche) ----------
// Lot D : le volcan gronde de plus en plus, Octave s'étonne ; au cratère, l'éruption : la fontaine, les coulées, le
// nuage, les bombes de lave ; Octave s'émerveille.
// Lot D bis : c'est la scène du début de chaque partie (l'enfant réveille le volcan), plus une question parmi d'autres.
interface Eveil { cv: CoupeVivante; indice: (k: number) => string }
function eveilVolcan(fini: () => void): Eveil {
  const cv = coupeVivante({ etat: "calme", interactif: true, label: "Un volcan coupé en deux : le magma attend dans sa poche" });
  cv.el.classList.add("vmonte");
  // la zone de la poche (pour l'indice, le toucher, le clavier et VoiceOver) : le reste du volcan ne se touche pas ici
  cv.svg.insertAdjacentHTML("beforeend", `<g data-t="chambre" class="vpart vzone" role="button" aria-label="La poche de magma : touche-la pour faire monter le magma">`
    + `<rect class="hit" x="104" y="122" width="92" height="34" rx="14" fill="none"/></g>`);
  const poche = cv.svg.querySelector<SVGGElement>('[data-t="chambre"]')!;
  activable(poche);
  const finger = doigt(cv, VV_CHEMINEE.x - 2, 128);
  finger.classList.add("vf-monte");
  const svg = cv.svg;
  const { x: cx, top, bottom } = VV_CHEMINEE;
  let level = 0.06, done = false, track = false, moved = false, x0 = 0, y0 = 0, inquiet = false;
  const H = bottom - top;
  const setLevel = (v: number) => {
    level = Math.max(level, Math.min(1, v));
    cv.niveau(level);
    if (level > 0.5 && !inquiet && !done) { inquiet = true; cv.pose("oh"); sfx.rumble(0.25); }
    if (level >= 0.97) erupt();
  };
  const inChamber = (p: DOMPoint) => ((p.x - VV_POCHE.cx) / 46) ** 2 + ((p.y - VV_POCHE.cy) / 18) ** 2 <= 1;
  const inChimney = (p: DOMPoint) => Math.abs(p.x - cx) <= 20 && p.y >= top - 12 && p.y <= bottom + 4;
  svg.addEventListener("pointerdown", (e) => {
    if (done) return;
    const p = versScene(svg, e);
    if (!p || !(inChamber(p) || inChimney(p))) return;
    e.preventDefault();
    track = true; moved = false; x0 = e.clientX; y0 = e.clientY;
    cv.el.classList.remove("hinted"); finger.remove();
    try { svg.setPointerCapture(e.pointerId); } catch { /* ancien navigateur */ }
  });
  svg.addEventListener("pointermove", (e) => {
    if (!track || done) return;
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) moved = true;
    const p = versScene(svg, e);
    if (!p || Math.abs(p.x - cx) > 20) return; // hors de la cheminée : le magma attend
    const v = (bottom - p.y) / H;
    if (v > level && v <= level + 0.45) setLevel(v);
  });
  let doigtLeve = -1e9; // le dernier doigt levé : son « click » ne compte pas une deuxième fois
  const end = () => {
    if (!track) return;
    track = false; doigtLeve = performance.now();
    // Un simple toucher pousse aussi le magma, un peu à chaque fois.
    if (!moved && !done) { setLevel(level + 0.17); sfx.drum(); }
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", () => { track = false; });
  // au clavier, ou avec VoiceOver : la poche, comme un toucher
  poche.addEventListener("click", () => {
    if (done || performance.now() - doigtLeve < 500) return;
    cv.el.classList.remove("hinted"); finger.remove();
    setLevel(level + 0.17); sfx.drum();
  });
  function erupt() {
    if (done) return;
    done = true;
    svg.querySelector(".varrow")?.remove();
    // la classe « veruption » reste le repère de l'éruption (tests de bout en bout)
    svg.insertAdjacentHTML("beforeend", `<g class="veruption"></g>`);
    const fin = cv.eruption();
    sfx.rumble(0.5);
    setTimeout(() => sfx.bang(), 250);
    setTimeout(() => { if (svg.isConnected) cv.pose("waouh", true); }, 700);
    // la suite attend la fin de l'éruption : l'enfant voit tout (la fontaine, les coulées, le nuage, les bombes)
    void Promise.all([fin, sleep(1100)]).then(() => { if (svg.isConnected) fini(); });
  }
  // l'aide de Plume : la poche qui brille, la flèche, puis le magma qui monte (et, s'il le faut, jusqu'au bout)
  const aider = () => {
    if (done) return;
    if (mouvementReduit() || typeof requestAnimationFrame !== "function") { setLevel(0.8); }
    else {
      const from = level, t0 = performance.now();
      const step = (t: number) => { const k = Math.min(1, (t - t0) / 900); setLevel(from + (0.8 - from) * k); if (k < 1 && !done && svg.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    setTimeout(() => { if (!done && svg.isConnected) setLevel(1); }, 3200); // il n'y arrive pas : le volcan se réveille quand même
  };
  const fleche = () => {
    if (svg.querySelector(".varrow")) return;
    svg.insertAdjacentHTML("beforeend", `<g class="varrow" pointer-events="none"><path d="M${cx} 130 V52" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round"/>`
      + `<path d="M${cx - 8} 60 L${cx} 49 L${cx + 8} 60" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  };
  const indice = (k: number) => {
    if (k <= 1) return MONTE.prompt;
    if (k === 2) { cv.el.classList.add("hinted"); return MONTE.clue; }
    if (k === 3) { fleche(); cv.pose("montre", false, 1800); return MONTE.hint3; }
    aider(); return MONTE.hint4;
  };
  return { cv, indice };
}

// ---------- Faire passer le temps : la lave refroidit ----------
// Lot D : le soleil traverse le ciel (on le glisse, ou on le touche : il avance d'un bond) ; la lave fonce et devient
// de la pierre noire, l'île grandit dans la mer, puis les plantes reviennent. Octave regarde, puis se réjouit.
// Lot D bis : c'est la scène de la fin de chaque partie.
function refroidirVolcan(quandFini: () => void): Eveil {
  const cv = coupeVivante({ etat: "apres", soleil: true, label: "Le volcan, et le soleil dans le ciel" });
  cv.sc.poser("nuage", { o: 0 });
  cv.sc.poser("vapeur", { o: 1 });
  const svg = cv.svg;
  const { x0, x1 } = VV_SOLEIL;
  let p = 0, done = false, track = false, moved = false, px0 = 0, py0 = 0, demi = false;
  const setP = (v: number) => {
    p = Math.max(p, Math.min(1, v));
    cv.soleil(p); cv.refroidir(p);
    if (p > 0.5 && !demi) { demi = true; cv.pose("montre", false, 1600); }
    if (p >= 0.98 && !done) fini();
  };
  const avance = (vers: number, ms: number) => {
    // « Réduire les animations » : le soleil saute à sa place, sans glisser
    if (mouvementReduit() || typeof requestAnimationFrame !== "function") { setP(vers); return; }
    const from = p, t0 = performance.now();
    const pas = (t: number) => { const k = Math.min(1, (t - t0) / ms); setP(from + (vers - from) * (1 - (1 - k) ** 2)); if (k < 1 && svg.isConnected) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  };
  const soleil = svg.querySelector<SVGGElement>(".vv-soleil")!;
  soleil.addEventListener("pointerdown", (e) => {
    if (done) return;
    e.preventDefault(); e.stopPropagation();
    track = true; moved = false; px0 = e.clientX; py0 = e.clientY;
    cv.el.querySelector(".vfinger")?.remove();
    try { soleil.setPointerCapture(e.pointerId); } catch { /* ancien navigateur */ }
  });
  soleil.addEventListener("pointermove", (e) => {
    if (!track || done) return;
    if (Math.hypot(e.clientX - px0, e.clientY - py0) > 6) moved = true;
    const q = versScene(svg, e);
    if (!q) return;
    const v = (q.x - x0) / (x1 - x0);
    if (v > p && v <= p + 0.5) setP(v);
  });
  let doigtLeve = -1e9; // le dernier doigt levé : son « click » ne compte pas une deuxième fois
  const fin = () => {
    if (!track) return;
    track = false; doigtLeve = performance.now();
    if (!moved && !done) { sfx.tap(); avance(Math.min(1, p + 0.25), 600); }
  };
  soleil.addEventListener("pointerup", fin);
  soleil.addEventListener("pointercancel", () => { track = false; });
  // au clavier, ou avec VoiceOver : le soleil avance d'un bond, comme au toucher
  soleil.addEventListener("click", () => {
    if (done || performance.now() - doigtLeve < 500) return;
    cv.el.querySelector(".vfinger")?.remove();
    sfx.tap(); avance(Math.min(1, p + 0.25), 600);
  });
  function fini() {
    done = true;
    svg.querySelector(".varrow")?.remove();
    setTimeout(() => { if (svg.isConnected) cv.pose("waouh", true); }, 200);
    setTimeout(() => { if (svg.isConnected) quandFini(); }, 700);
  }
  const arc = () => {
    if (svg.querySelector(".varrow")) return;
    const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return `${(x0 + (x1 - x0) * t).toFixed(1)} ${(VV_SOLEIL.y - VV_SOLEIL.haut * Math.sin(Math.PI * t)).toFixed(1)}`; });
    // les pointillés ne prennent pas le doigt : le soleil, dessous, se glisse toujours
    svg.insertAdjacentHTML("beforeend", `<g class="varrow" pointer-events="none"><path d="M${pts.join(" L")}" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round"/></g>`);
    const f = doigt(cv, x0 + 2, VV_SOLEIL.y + 6);
    f.classList.add("vf-soleil");
  };
  const indice = (k: number) => {
    if (k <= 1) return REFROIDIR.prompt;
    if (k === 2) return REFROIDIR.clue;
    if (k === 3) { arc(); return REFROIDIR.hint3; }
    if (!done) avance(1, 2200);
    return REFROIDIR.hint4;
  };
  return { cv, indice };
}

// ---------- Octave enfile sa combinaison (la marionnette du début de partie) ----------
const HABILLE: [number, number] = [420, 300];
function marionnetteHabille(joue = true): HTMLElement {
  const infos = image("marionnettes/habille-octave-nu")?.infos ?? {};
  const n = (k: string, d: number) => Number(infos[k] ?? d);
  const corps: [number, number] = [n("corpsX", 150), n("corpsY", 212)];
  const casqueBas: [number, number] = [n("casqueX", 150), n("casqueBasY", 120)];
  const combi: [number, number] = [n("combiX", 314), n("combiY", 168)];
  const sc = scene(HABILLE, [
    { nom: "portant", image: "marionnettes/habille-portant" },
    { nom: "nu", image: "marionnettes/habille-octave-nu", pivot: [150, 282] },
    { nom: "en-combi", image: "marionnettes/habille-octave-combi", pivot: [150, 282], etat: { o: 0 } },
    // la combinaison vole devant Octave, puis se pose sur lui
    { nom: "combi", image: "marionnettes/habille-combi", pivot: combi },
    { nom: "casque", image: "marionnettes/habille-casque", pivot: casqueBas,
      etat: { x: n("portantX", 336) - casqueBas[0], y: n("portantHaut", 104) - casqueBas[1], s: 0.82 } },
    { nom: "pret", image: "marionnettes/habille-octave-pret", pivot: [150, 282], etat: { o: 0 } },
  ], { cls: "vintro-svg", label: "Octave enfile sa combinaison argentée" });
  const casqueY0 = n("portantHaut", 104) - casqueBas[1];
  const gestes: Geste[] = [
    // la combinaison quitte son cintre et vole jusqu'à Octave…
    { p: "combi", de: 450, a: 1250, vers: { x: corps[0] - combi[0], y: corps[1] - combi[1], r: -10, s: 0.85 }, courbe: "doux" },
    { p: "combi", de: 1250, a: 1450, vers: { o: 0, s: 0.62 }, courbe: "entree" },
    // … et il la porte (Octave en combinaison apparaît sur Octave, qui reste plein dessous : pas de transparence)
    { p: "en-combi", de: 1250, a: 1450, vers: { o: 1 } }, { p: "nu", de: 1450, a: 1451, vers: { o: 0 } },
    ...etincelles(sc, corps[0], corps[1], 1220, 30, 5),
    // le casque saute du portemanteau et tombe sur sa tête
    { p: "casque", de: 1650, a: 2450, vers: { x: 0, s: 1 }, courbe: "doux" },
    { p: "casque", de: 1650, a: 2050, vers: { y: casqueY0 - 46 }, courbe: "sortie" },
    { p: "casque", de: 2050, a: 2450, vers: { y: 0 }, courbe: "chute" },
    ...etincelles(sc, casqueBas[0], casqueBas[1] - 30, 2380, 30, 5),
    // prêt ! il salue, et sautille
    { p: "pret", de: 2650, a: 2850, vers: { o: 1 } },
    { p: "en-combi", de: 2850, a: 2851, vers: { o: 0 } }, { p: "casque", de: 2850, a: 2851, vers: { o: 0 } },
    { p: "pret", de: 2850, a: 3050, vers: { y: -12 }, courbe: "sortie" }, { p: "pret", de: 3050, a: 3400, vers: { y: 0 }, courbe: "chute" },
  ];
  const el = h("div", { class: "vintro-scene", "data-sans-hote": "" });
  el.appendChild(sc.el);
  if (joue) lancer(sc, gestes); // une fois la scène posée sur l'écran (tout de suite avec « Réduire les animations »)
  return el;
}

const recent: string[] = [];

export const volcan: ActivityModule<VolcanItem> = {
  id: "volcan", title: "Le volcan d'Octave", domain: "decouvertes", island: "decouvertes", host: "octave", hoteImages: "octave-volcan",
  maxLevel: 6, items: 6,
  skills: [PARTIES, ERUPTION, LAVE, TYPES, METIER, MONDE],
  card: `<span style="display:block;width:1.1em;height:1.1em">${vartSVG("sticker_volcan")}</span>`,
  pitch: "Le volcan d'Octave, pour devenir volcanologue et découvrir ce qui se cache dans un volcan.",
  startLevel: () => 1,
  // Lot F : « Touche la lave » et « Dehors, le magma s'appelle la lave : où est-elle ? », c'est la même question ; et
  // « Octave dit : la lave ! », presque : une partie du volcan ne revient pas deux fois dans une même partie de jeu.
  identity: (it) => { const k = partieDe(it); return k ? `part:${k}` : it.key; },
  sorte: (it) => it.kind,

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains intrus, imposés au premier niveau (__archipelTest.intrus = ["glace"]).
    const essai = (globalThis as { __archipelTest?: { intrus?: string[] } }).__archipelTest;
    const voulu = level <= 1 ? essai?.intrus?.shift() : undefined;
    const impose = voulu ? INTRUS.find((x) => x.id === voulu) : undefined;
    if (impose) return { ...intrusItem(impose, r), level };
    let it: VolcanItem | null = null;
    for (let t = 0; t < 6; t++) {
      // Un exercice sur trois revient sur un chapitre déjà vu.
      const lv = level > 1 && r.next() < 0.3 ? 1 + Math.floor(r.next() * (level - 1)) : level;
      it = byLevel(lv, r);
      if (!recent.includes(it.key)) break;
    }
    // Le masque déjà mis dans cette partie : une autre question du métier.
    if (it!.habit === "masque" && tenuePartie.get(ctx) === "masque") it = fromQ("metier", METIER, r.pick(METIER_Q.filter((x) => x.habit !== "masque")), r);
    recent.push(it!.key); if (recent.length > 4) recent.shift();
    return { ...it!, level };
  },

  intro(item, ctx) {
    const seen = introShown.get(ctx) ?? new Set<string>();
    introShown.set(ctx, seen);
    const nouveau = !seen.has(item.chap) && (ctx.profile.skills[item.chap]?.n ?? 0) < 6;
    if (nouveau) seen.add(item.chap);
    // ce qu'Octave porte quand la question arrive (habillé par la scène du début), puis après la question
    const porte: Tenue = tenuePartie.get(ctx) ?? "casque";
    item.porte = porte;
    tenuePartie.set(ctx, item.habit === "masque" ? "masque" : porte);
    if (!nouveau) return null;
    // un chapitre nouveau : Octave, dans ce qu'il porte, et le dessin du chapitre
    const x = INTROS[item.chap];
    const el = h("div", { class: "panel wpanel wintro vintro" }, octaveHabille(porte).el, h("span", { html: pic(x.art, "big") }));
    return { text: x.text, el };
  },

  // Lot D bis : au début de chaque partie, Octave enfile sa combinaison, puis l'enfant réveille le volcan ; à la fin, il
  // fait passer le temps, et la lave refroidit.
  ouverture(ctx, dire) {
    tenuePartie.set(ctx, "casque");
    const boite = h("div", { class: "vscene" }, h("div", { class: "panel wpanel wintro vintro" }, marionnetteHabille()));
    let finir!: () => void;
    const fin = new Promise<void>((r) => (finir = r));
    let ev: Eveil | null = null, reveille = false;
    const coupe = () => {
      if (ev || !boite.isConnected) return;
      ev = eveilVolcan(() => { reveille = true; void dire(`Bravo ! ${MONTE.why}`).then(finir); });
      boite.replaceChildren(ev.cv.el);
      void dire(MONTE.prompt);
    };
    // la marionnette se joue (3,4 s ; tout de suite avec « Réduire les animations »), puis la coupe du volcan
    setTimeout(coupe, mouvementReduit() ? 2600 : 4000);
    return {
      nom: "volcan-eveil", el: boite, fin, astuce: "le magma est de la roche fondue ; quand il monte jusqu'au cratère, c'est l'éruption. Faites-le monter ensemble, du bout du doigt.",
      get texte() { return reveille ? `Bravo ! ${MONTE.why}` : ev ? MONTE.prompt : SEANCE; },
      indice: (k: number) => {
        if (!ev) { coupe(); return MONTE.prompt; }
        if (reveille) return "";
        // le 4e indice : Plume dit son aide, puis le magma monte (son « bravo » vient après, sans la couper)
        if (k >= 4) { const e = ev; void dire(MONTE.hint4).then(() => { if (boite.isConnected) e.indice(4); }); return ""; }
        return ev.indice(k);
      },
    };
  },
  cloture(_ctx, dire) {
    let finir!: () => void;
    const fin = new Promise<void>((r) => (finir = r));
    let refroidi = false;
    const rf = refroidirVolcan(() => { refroidi = true; void dire(`Bravo ! ${REFROIDIR.why}`).then(finir); });
    const el = h("div", { class: "vscene" }, rf.cv.el);
    return { nom: "volcan-refroidir", el, fin,
      get texte() { return refroidi ? `Bravo ! ${REFROIDIR.why}` : REFROIDIR.prompt; },
      indice: (k: number) => {
        if (refroidi) return "";
        if (k >= 4) { void dire(REFROIDIR.hint4).then(() => { if (el.isConnected) rf.indice(4); }); return ""; }
        return rf.indice(k);
      },
      astuce: "faites fondre un carré de chocolat, puis laissez-le refroidir : liquide quand il est chaud, dur en refroidissant, comme la lave." };
  },

  render(item, view) {
    if (item.kind === "partie") { renderCoupe(item, view); return; }
    if (item.kind === "intrus") { renderIntrus(item, view); return; }
    if (item.kind === "outil") { renderOutil(item, view); return; }
    if (item.kind === "erreur") { renderErreur(item, view); return; }
    // les questions : en grand (volc-q), dans le même cadre que les autres activités
    const st = h("div", { class: "volc-q" });
    view.stage.appendChild(st);
    let slot: HTMLElement | null = null;
    let tenue: ReturnType<typeof octaveHabille> | null = null;
    const q = () => (slot = h("span", { class: "wart wq" }, "?"));
    if (item.kind === "ordre") {
      const parts: HTMLElement[] = [];
      item.seq!.forEach((s, i) => {
        if (i) parts.push(h("span", { class: "warrow" }, "➜"));
        parts.push(i === item.miss
          ? h("div", { class: "wstep miss" }, q(), h("span", { class: "wlab" }, "?"))
          : h("div", { class: "wstep" }, h("span", { html: pic(s) }), h("span", { class: "wlab" }, STEPS[s as StepId].label)));
      });
      st.appendChild(h("div", { class: "wstrip" }, ...parts));
    } else if (item.kind === "suite") {
      const from = item.scene[0] as StepId;
      st.appendChild(h("div", { class: "panel wpanel" },
        h("div", { class: "wstep plain" }, h("span", { html: pic(from, "big") }), h("span", { class: "wlab" }, STEPS[from].label)),
        h("span", { class: "warrow" }, "➜"), q()));
    } else if (item.kind === "monde" && item.opts[item.target]?.flag) {
      st.appendChild(h("div", { class: "panel wpanel" },
        h("div", { class: "wstep plain" }, h("span", { html: pic(item.scene[0], "big") }), h("span", { class: "wlab" }, item.scene[1]))));
    } else if (item.habit) {
      // Octave, habillé : la bonne réponse fait briller ce qui le protège, ou lui fait mettre son masque
      tenue = octaveHabille(item.porte ?? "casque");
      st.appendChild(h("div", { class: "panel wpanel vtenue" }, tenue.el));
    } else if (item.scene.length) {
      st.appendChild(h("div", { class: "panel wpanel" }, h("span", { html: pic(item.scene[0], "big") })));
    }
    const row = h("div", { class: "choices" });
    for (const c of item.choices) {
      const o = item.opts[c];
      const b = o.flag
        ? h("button", { type: "button", class: "card flagcard", "data-t": c, "aria-label": o.label, html: flagSVG(c, false) })
        : h("button", { type: "button", class: "card pickcard labelled wcard", "data-t": c, "aria-label": o.label, html: `${pic(o.art)}<span class="lab">${o.label}</span>` });
      b.addEventListener("click", async () => {
        if (row.classList.contains("attend")) return;
        const ok = c === item.target;
        if (ok && slot) {
          slot.classList.remove("wq"); slot.classList.add("pop"); slot.innerHTML = VART[o.art] ? vartSVG(o.art) : emoji(o.art);
          const lab = slot.parentElement?.querySelector(".wlab"); if (lab && item.kind === "ordre") lab.textContent = o.label;
        }
        if (ok && tenue && item.habit) {
          // la fête attend qu'Octave ait mis son masque, ou que sa combinaison ou son casque ait brillé (les cartes
          // attendent aussi)
          row.classList.add("attend");
          b.classList.add("right");
          await (item.habit === "masque" ? tenue.mettre("masque") : tenue.montrer(item.habit));
          await sleep(300);
          if (!view.stage.isConnected) return;
        }
        view.answer(ok, b, ok ? undefined : item.retry[c] ?? "Regarde bien, et écoute encore.");
      });
      row.appendChild(b);
    }
    st.appendChild(row);
  },

  hint(item, step, view) {
    if (step === 1) return item.prompt; // (« Octave se trompe », étape 2 : item.prompt est déjà erreurEtape2)
    const vv = (view.stage as any)._vv as CoupeVivante | undefined;
    const zone = (t: string) => view.stage.querySelector(`.vv [data-t="${t}"]`);
    if (item.kind === "intrus") {
      const x = INTRUS.find((i) => i.id === item.intrus)!;
      if (step === 2) return item.clue;
      if (step === 3) { zone(x.ou)?.classList.add("hint"); vv?.pose("montre", false, 1800); return intrusHint3(x); }
      zone("intrus")?.classList.add("glowing");
      return intrusHint4(x);
    }
    if (item.kind === "outil") {
      const o = OUTILS.find((x) => x.id === item.outil)!;
      if (step === 2) return item.clue;
      zone(o.cible)?.classList.add(step === 3 ? "hint" : "glowing");
      vv?.pose("montre", false, 1800);
      return step === 3 ? OUTIL_HINT3(o) : OUTIL_HINT4(o);
    }
    if (item.kind === "erreur") {
      const vrai = item.vrai!, dit = item.dit!;
      if ((view.stage as HTMLElement & { _phase?: number })._phase === 2) {
        if (step === 2) return PARTS[dit].clue;
        zone(dit)?.classList.add(step === 3 ? "hint" : "glowing");
        return step === 3 ? PART_HINT3 : PART_HINT4(dit);
      }
      if (step === 2) return item.clue;
      const bon = vrai === dit ? "oui" : "non";
      const cartes = Array.from(view.stage.querySelectorAll<HTMLElement>(".verreur [data-t]"));
      if (step === 3) {
        const autre = cartes.find((c) => c.dataset.t !== bon);
        if (autre) { autre.style.opacity = "0.25"; autre.style.pointerEvents = "none"; }
        return "Ce n'est pas celle-là. Regarde ce qui reste.";
      }
      const right = cartes.find((c) => c.dataset.t === bon); if (right) glow(right);
      return erreurHint4(vrai, dit);
    }
    if (step === 2) return item.clue;
    if (item.kind === "partie") {
      const g = view.stage.querySelector(`[data-t="${item.target}"]`);
      g?.classList.add(step === 3 ? "hint" : "glowing");
      vv?.pose("montre", false, 1800);
      return step === 3 ? PART_HINT3 : PART_HINT4(item.target as CoupePart);
    }
    const flags = !!item.opts[item.target]?.flag;
    const cards = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-t]"));
    if (step === 3) {
      const wrong = cards.find((c) => c.dataset.t !== item.target && c.style.opacity !== "0.25");
      if (wrong) { wrong.style.opacity = "0.25"; wrong.style.pointerEvents = "none"; }
      return flags ? "Ce n'est pas celui-là. Regarde ce qui reste." : "Ce n'est pas celle-là. Regarde ce qui reste.";
    }
    const right = cards.find((c) => c.dataset.t === item.target); if (right) glow(right);
    return flags ? flagHint4(item.target) : `C'est celle qui brille. ${item.why}`;
  },

  success(item) { return item.win; },

  sticker(summary) {
    const chap = (summary.last as VolcanItem | null)?.chap;
    if (chap === METIER) return { kind: "volcan", ref: "badge", reason: "Celle-ci, c'est ta médaille d'apprenti volcanologue !", svg: volcanStickerSVG("badge") };
    if (chap === MONDE) return { kind: "volcan", ref: "monde", reason: "Celle-ci, c'est pour ton grand voyage autour des volcans du monde.", svg: volcanStickerSVG("monde") };
    if (chap === LAVE || chap === TYPES)
      return { kind: "volcan", ref: "volcan", reason: "Celle-ci, c'est pour tout ce que tu sais sur la lave, et sur les volcans rouges et gris.", svg: volcanStickerSVG() };
    return { kind: "volcan", ref: "volcan", reason: "Celle-ci, c'est parce que tu sais ce qui se passe dans un volcan, de la poche de magma jusqu'au cratère.", svg: volcanStickerSVG() };
  },

  tip(item) {
    switch (item.kind) {
      case "partie": return "dessinez ensemble un volcan coupé en deux, et nommez chaque partie : poche de magma, cheminée, cratère, lave, cendres.";
      case "intrus": return "demandez-lui ce qui fondrait dans un volcan, et pourquoi : un glaçon, une glace, un bonhomme de neige… La lave est bien plus chaude qu'un four.";
      case "outil": return "les volcanologues mesurent tout de loin : drones, thermomètres spéciaux, caméras. Cherchez ensemble une photo de drone au-dessus d'un cratère.";
      case "erreur": return "jouez à vous tromper exprès sur un dessin de volcan : montrez le cratère en disant « la cheminée » ; votre enfant vous corrige.";
      case "suite": case "ordre": return "secouez doucement une bouteille d'eau gazeuse fermée, puis ouvrez-la au-dessus de l'évier : le gaz pousse le liquide vers le haut, comme le magma.";
      case "eruption": return "empilez des couches de pâte à modeler de couleurs différentes, puis coupez la pile en deux : on voit les couches, comme dans un volcan.";
      case "lave": return "faites fondre un carré de chocolat, puis laissez-le refroidir : liquide quand il est chaud, dur en refroidissant, comme la lave.";
      case "type": return "le parc Vulcania, en Auvergne, fait découvrir les volcans aux enfants ; la chaîne des Puys se visite à pied.";
      case "metier": return "cherchez ensemble des photos de volcanologues en combinaison argentée : c'est un vrai métier !";
      default: return "sur une carte ou un globe, cherchez ensemble le Japon, l'Italie, Hawaï et l'île de La Réunion.";
    }
  },
};

// Toutes les phrases que l'activité peut dire (pour la voix naturelle) : famille → textes.
export function voiceLines(): { fam: string; text: string }[] {
  const out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string) => out.push({ fam: `volcan:${fam}`, text });
  for (const x of Object.values(INTROS)) add("intro", x.text);
  // lot D bis : la scène du début de chaque partie (Octave enfile sa combinaison, puis l'enfant réveille le volcan)
  add("intro", SEANCE);
  for (const k of COUPE_PARTS) {
    const p = PARTS[k];
    for (const a of p.asks) add("consigne", a.p);
    add("indice", p.clue); add("reussite", `Oui ! ${p.why}`); add("indice", PART_HINT4(k)); add("erreur", PART_RETRY(k));
  }
  add("indice", PART_HINT3);
  // lot F : l'intrus, les outils d'Octave, Octave se trompe
  add("consigne", INTRUS_Q.prompt); add("indice", INTRUS_Q.clue);
  for (const x of INTRUS) { add("reussite", `Oui ! ${x.why}`); add("indice", intrusHint3(x)); add("indice", intrusHint4(x)); }
  for (const k of COUPE_PARTS) add("erreur", intrusRetry(k));
  for (const o of OUTILS) {
    add("consigne", o.prompt); add("indice", o.clue); add("reussite", `Bravo ! ${o.why}`);
    add("indice", OUTIL_HINT3(o)); add("indice", OUTIL_HINT4(o)); add("indice", OUTIL_ENCORE(o));
    for (const k of COUPE_PARTS) if (k !== o.cible) add("erreur", outilRetry(o, k));
  }
  add("option", ERREUR_OUI); add("option", ERREUR_NON);
  for (const vrai of COUPE_PARTS) {
    add("consigne", erreurPrompt(vrai)); add("indice", erreurClue(vrai));
    add("reussite", erreurBon(vrai)); add("erreur", erreurSi(vrai)); add("erreur", erreurFaux(vrai)); add("reussite", erreurFin(vrai));
    add("consigne", erreurEtape2(vrai));
    for (const dit of COUPE_PARTS) { add("indice", erreurHint4(vrai, dit)); if (dit !== vrai) add("indice", erreurMontre(vrai, dit)); }
  }
  add("consigne", MONTE.prompt); add("indice", MONTE.clue); add("indice", MONTE.hint3); add("indice", MONTE.hint4); add("reussite", `Bravo ! ${MONTE.why}`);
  add("consigne", REFROIDIR.prompt); add("indice", REFROIDIR.clue); add("indice", REFROIDIR.hint3); add("indice", REFROIDIR.hint4); add("reussite", `Bravo ! ${REFROIDIR.why}`);
  for (const e of EDGES) {
    if (e.q) { add("consigne", e.prompt); add("indice", e.clue); }
    add("reussite", `Oui ! ${e.why}`); add("indice", `C'est celle qui brille. ${e.why}`);
  }
  for (const s of Object.keys(STEPS) as StepId[]) {
    add("erreur", `${cest(s)} Ce n'est pas ce qui vient juste après.`);
    add("erreur", `${cest(s)} Regarde ce qui vient avant, et ce qui vient après.`);
  }
  add("consigne", ORDRE_PROMPT);
  const clues = new Set<string>();
  for (const w of walks()) for (const m of [1, 2]) clues.add(ordreClue(w[m - 1], w[m + 1]));
  for (const c of clues) add("indice", c);
  for (const q of [...LAVE_Q, ...METIER_Q, GEYSER_Q, COUCHES_Q]) {
    add("consigne", q.prompt); add("indice", q.clue); add("reussite", `Oui ! ${q.why}`); add("indice", `C'est celle qui brille. ${q.why}`);
    for (const t of Object.values(q.retry)) add("erreur", t);
  }
  add("consigne", TYPE_PROMPT); add("indice", TYPE_CLUE);
  for (const k of ["rouge", "gris"] as const) { add("reussite", `Oui ! ${TYPE_WHY[k]}`); add("indice", `C'est celle qui brille. ${TYPE_WHY[k]}`); add("erreur", TYPE_RETRY[k]); }
  add("consigne", SOMMEIL_PROMPT); add("indice", SOMMEIL_CLUE);
  for (const k of ["endormi", "reveille"] as const) { add("reussite", `Oui ! ${SOMMEIL_WHY[k]}`); add("indice", `C'est celle qui brille. ${SOMMEIL_WHY[k]}`); add("erreur", SOMMEIL_RETRY[k]); }
  add("consigne", AUVERGNE.prompt); add("indice", AUVERGNE.clue); add("reussite", `Oui ! ${AUVERGNE.why}`); add("indice", `C'est celle qui brille. ${AUVERGNE.why}`); add("erreur", AUVERGNE.retry);
  const codes = new Set(MONDE_V.map((v) => v.code));
  for (const v of MONDE_V) add("consigne", v.prompt);
  for (const c of codes) {
    add("indice", flagClue(c)); add("reussite", `Oui ! ${flagWhy(c)}`); add("indice", flagHint4(c));
    for (const w of FLAG_POOL) if (w !== c && !tooClose(w, c)) add("erreur", flagRetry(w, c));
  }
  add("indice", "Ce n'est pas celle-là. Regarde ce qui reste.");
  add("indice", "Ce n'est pas celui-là. Regarde ce qui reste.");
  add("erreur", "Regarde bien, et écoute encore.");
  return out;
}
export const _volcanData = { EDGES, STEPS, succ, hasEdge, ordreItem, walks, MONDE_V, FLAG_POOL, tooClose };
