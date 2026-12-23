// « Le calendrier de Nova » (livraison 6, lot 4) : ce que l'appli sait des moments de la journée, des saisons, des jours, des
// mois et de la date, sans rien d'affiché. Les contenus sont ceux du programme de maternelle (Bulletin officiel n° 19 du
// 7 mai 2026) ; l'ordre est celui de l'appli : les moments, la journée, les saisons (elles se voient), puis les jours, les
// mois et la date. Ce qui dépend des familles (qui dîne tôt, qui va à la garderie) n'est jamais demandé. Les faits et leurs
// sources : README, « Lot 4 ».
// Module pur, sans DOM.
import type { Rng } from "./core";
import { nombreDit, type Carte } from "./temps";

const C = (id: string, nom: string, image: string): Carte => ({ id, nom, image });

// ---------- Les moments de la journée ----------
export type MomentId = "matin" | "midi" | "apresmidi" | "soir" | "nuit";
export interface Moment { id: MomentId; nom: string; quand: string; fait: string }
/** Dans l'ordre. quand : « Le matin, » au début d'une phrase ; fait : ce qu'on voit dehors. */
export const MOMENTS: Moment[] = [
  { id: "matin", nom: "le matin", quand: "Le matin", fait: "Le matin, la journée commence, et le Soleil se lève." },
  { id: "midi", nom: "midi", quand: "À midi", fait: "À midi, on est au milieu de la journée." },
  { id: "apresmidi", nom: "l'après-midi", quand: "L'après-midi", fait: "L'après-midi, c'est entre midi et le soir." },
  { id: "soir", nom: "le soir", quand: "Le soir", fait: "Le soir, la journée se termine, et le Soleil se couche." },
  { id: "nuit", nom: "la nuit", quand: "La nuit", fait: "La nuit, le ciel est noir." },
];
export const MOMENT: Record<string, Moment> = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));

/** Ce qu'on fait dans la journée. dit : une phrase entière ; suite : la même après « Le matin, ». */
export interface Action { id: string; image: string; dit: string; suite: string; moment: MomentId }
const A = (id: string, image: string, dit: string, moment: MomentId): Action => ({ id, image, dit, suite: dit.charAt(0).toLowerCase() + dit.slice(1), moment });
export const ACTIONS: Action[] = [
  A("reveil", "⏰", "On se réveille.", "matin"),
  A("petit-dejeuner", "🥐", "On prend son petit-déjeuner.", "matin"),
  A("ecole", "🏫", "On arrive à l'école.", "matin"),
  A("dejeuner", "🍝", "On déjeune.", "midi"),
  A("gouter", "🍪", "On prend son goûter.", "apresmidi"),
  A("diner", "🍲", "On dîne.", "soir"),
  A("histoire", "📖", "On écoute une histoire avant de dormir.", "soir"),
  A("dormir", "😴", "On dort.", "nuit"),
  A("etoiles", "🔭", "On regarde les étoiles avec un télescope.", "nuit"),
];
export const ACTION: Record<string, Action> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
/** « Premiers pas » : le matin face au soir, le matin face à la nuit (avant quatre ans, le programme demande de distinguer le
 *  matin et le soir, le jour et la nuit ; jamais le soir et la nuit). */
export const MOMENTS_PREMIERS: MomentId[] = ["matin", "soir", "nuit"];

/** « On dîne. C'est quel moment ? » : les moments qui se défendent aussi, jamais proposés en face. Le soir et la nuit se
 *  touchent (et l'hiver, les étoiles sont déjà là le soir) ; on retourne à l'école après le déjeuner ; on déjeune parfois à une
 *  heure ; on se réveille de la sieste, et on écoute une histoire avant elle ; il y a des goûters du matin. */
export const AUSSI_VRAI: Record<string, MomentId[]> = {
  reveil: ["apresmidi"], gouter: ["matin"], ecole: ["apresmidi"], dejeuner: ["apresmidi"], diner: ["nuit"], histoire: ["nuit", "apresmidi"], dormir: ["soir", "apresmidi"], etoiles: ["soir"],
};
/** « C'est le soir. Que fait-on ? » : les actions qui se défendent aussi, ou dont l'image se confond avec la bonne (le croissant
 *  et le goûter), jamais proposées en face. */
export const AUSSI_FAIT: Record<MomentId, string[]> = {
  matin: ["gouter"], midi: ["ecole"], apresmidi: ["reveil", "petit-dejeuner", "ecole", "dejeuner", "histoire", "dormir"], soir: ["dormir", "etoiles"], nuit: ["diner", "histoire"],
};

/** Les quatre repas, dans l'ordre : « Quel repas vient juste après le déjeuner ? ». */
export const REPAS: Record<string, string> = { "petit-dejeuner": "le petit-déjeuner", dejeuner: "le déjeuner", gouter: "le goûter", diner: "le dîner" };
export const IDS_REPAS = Object.keys(REPAS);

/** Des suites à ranger : dans l'ordre de la journée, chez tout le monde. */
export const SUITES: Record<string, string[]> = {
  ecole: ["reveil", "petit-dejeuner", "ecole", "gouter"],
  repas: ["petit-dejeuner", "dejeuner", "gouter", "diner"],
  soir: ["gouter", "diner", "histoire", "dormir"],
  journee: ["reveil", "dejeuner", "gouter", "dormir"],
};
/** « Premiers pas » : trois images très éloignées dans la journée. */
export const SUITES_PREMIERS: Record<string, string[]> = { petite: ["reveil", "dejeuner", "dormir"], repas3: ["petit-dejeuner", "dejeuner", "diner"] };
export const suiteDe = (id: string) => SUITES[id] ?? SUITES_PREMIERS[id];

// ---------- Les saisons ----------
export type SaisonId = "hiver" | "printemps" | "ete" | "automne";
export interface Saison { id: SaisonId; nom: string; en: string; arbre: string; signes: string[] }
/** Dans l'ordre d'une année. arbre : ce que montre le grand arbre ; signes : ce qu'on remarque, sans dire la saison, et qui
 *  n'est vrai que d'elle (en novembre aussi, il fait nuit très tôt et les arbres sont nus ; en juin déjà, les jours sont longs). En France
 *  métropolitaine : le conseil aux parents le rappelle. */
export const SAISONS: Saison[] = [
  { id: "hiver", nom: "l'hiver", en: "En hiver", arbre: "l'arbre n'a plus de feuilles", signes: ["Il fait froid, et parfois il neige.", "On fête la nouvelle année.", "C'est la saison la plus froide."] },
  { id: "printemps", nom: "le printemps", en: "Au printemps", arbre: "l'arbre est couvert de fleurs", signes: ["Les bourgeons s'ouvrent, et les arbres fleurissent.", "Les oiseaux font leur nid.", "Le froid est fini, et les premières fleurs poussent."] },
  { id: "ete", nom: "l'été", en: "En été", arbre: "l'arbre a toutes ses feuilles vertes", signes: ["C'est la saison la plus chaude.", "C'est la saison des grandes vacances.", "Les tournesols sont en fleurs, et le blé est tout doré."] },
  { id: "automne", nom: "l'automne", en: "En automne", arbre: "les feuilles deviennent orange, et elles tombent", signes: ["Les feuilles deviennent jaunes et orange, puis elles tombent.", "On ramasse des châtaignes dans la forêt.", "Il fait plus frais, et les arbres changent de couleur."] },
];
export const SAISON: Record<string, Saison> = Object.fromEntries(SAISONS.map((s) => [s.id, s]));
export const IDS_SAISONS = SAISONS.map((s) => s.id);
/** « Premiers pas », et le programme à partir de quatre ans : l'hiver et l'été d'abord. */
export const SAISONS_PREMIERS: SaisonId[] = ["hiver", "ete"];

export interface QuestionSaison { id: string; saison: SaisonId; question: string; bonne: Carte; oui: string; leurres: [Carte, string][] }
const GANTS = C("gants", "des gants", "🧤"), CHAPEAU = C("chapeau", "un chapeau de soleil", "👒"), MAILLOT = C("maillot", "un maillot de bain", "🩱"), BONHOMME = C("bonhomme", "un bonhomme de neige", "⛄"),
  FEUILLES = C("feuilles", "des feuilles mortes", "🍂"), TULIPE = C("tulipe", "une tulipe", "🌷"), CHATAIGNE = C("chataigne", "une châtaigne", "🌰"), CERISES = C("cerises", "des cerises", "🍒"), CITROUILLE = C("citrouille", "une citrouille", "🎃"), ECHARPE = C("echarpe", "une écharpe", "🧣");
export const QUESTIONS_SAISONS: QuestionSaison[] = [
  { id: "hiver-habits", saison: "hiver", question: "C'est l'hiver, et il fait froid. Que mets-tu pour sortir ?", bonne: GANTS, oui: "Les gants gardent les mains au chaud.", leurres: [[MAILLOT, "Avec un maillot de bain, tu aurais bien trop froid."], [CHAPEAU, "Le chapeau de soleil, c'est pour l'été."]] },
  { id: "ete-habits", saison: "ete", question: "C'est l'été, et le Soleil brille fort. Que mets-tu pour sortir ?", bonne: CHAPEAU, oui: "Le chapeau protège ta tête du Soleil.", leurres: [[ECHARPE, "Avec une écharpe, tu aurais bien trop chaud."], [GANTS, "Avec des gants, tu aurais bien trop chaud."]] },
  { id: "hiver-neige", saison: "hiver", question: "C'est l'hiver, et il a neigé. Que peux-tu fabriquer dehors ?", bonne: BONHOMME, oui: "Avec la neige, on fait un bonhomme de neige.", leurres: [[CITROUILLE, "Les citrouilles se cueillent en automne."], [TULIPE, "Les tulipes fleurissent au printemps."]] },
  { id: "automne-sol", saison: "automne", question: "C'est l'automne. Que vois-tu par terre, sous les arbres ?", bonne: FEUILLES, oui: "En automne, les feuilles tombent.", leurres: [[TULIPE, "Les tulipes fleurissent au printemps."], [BONHOMME, "Le bonhomme de neige, c'est pour l'hiver."]] },
  { id: "automne-foret", saison: "automne", question: "C'est l'automne. Que ramasse-t-on dans la forêt ?", bonne: CHATAIGNE, oui: "Les châtaignes tombent des arbres en automne.", leurres: [[CERISES, "Les cerises mûrissent à la fin du printemps et au début de l'été."], [TULIPE, "Les tulipes fleurissent au printemps."]] },
  { id: "printemps-jardin", saison: "printemps", question: "C'est le printemps. Que vois-tu fleurir dans le jardin ?", bonne: TULIPE, oui: "Au printemps, les tulipes fleurissent.", leurres: [[BONHOMME, "Le bonhomme de neige, c'est pour l'hiver."], [CITROUILLE, "Les citrouilles se cueillent en automne."]] },
];

// ---------- Une suite qui tourne en rond (les jours, les mois, les saisons) ----------
export const voisin = (suite: readonly string[], id: string, de: number) => suite[(suite.indexOf(id) + de + suite.length) % suite.length];

// ---------- Les jours ----------
export interface Jour { id: string; astre: string; pourquoi: string }
/** Lundi en premier. Les cinq premiers portent encore, en français, le nom d'un astre ; samedi vient du mot « sabbat » et
 *  dimanche de « jour du Seigneur » : pour eux, on parle des Romains, chez qui c'était le jour de Saturne et du Soleil. */
export const JOURS: Jour[] = [
  { id: "lundi", astre: "lune", pourquoi: "Lundi, c'est le jour de la Lune." },
  { id: "mardi", astre: "mars", pourquoi: "Mardi, c'est le jour de la planète Mars." },
  { id: "mercredi", astre: "mercure", pourquoi: "Mercredi, c'est le jour de la planète Mercure." },
  { id: "jeudi", astre: "jupiter", pourquoi: "Jeudi, c'est le jour de la planète Jupiter." },
  { id: "vendredi", astre: "venus", pourquoi: "Vendredi, c'est le jour de la planète Vénus." },
  { id: "samedi", astre: "saturne", pourquoi: "Samedi, il y a très longtemps, c'était le jour de Saturne." },
  { id: "dimanche", astre: "soleil", pourquoi: "Dimanche, il y a très longtemps, c'était le jour du Soleil." },
];
export const JOUR: Record<string, Jour> = Object.fromEntries(JOURS.map((j) => [j.id, j]));
export const IDS_JOURS = JOURS.map((j) => j.id);
/** Les jours dont le nom fait entendre l'astre (la question « Quel est le jour de la planète Mars ? » : à l'oral, Mars tout
 *  seul est aussi un mois). */
export const JOURS_ASTRES: Record<string, string> = { lundi: "de la Lune", mardi: "de la planète Mars", mercredi: "de la planète Mercure", jeudi: "de la planète Jupiter", vendredi: "de la planète Vénus" };

// ---------- Les mois ----------
export interface Mois { id: string; image: string; fete: string; saison?: SaisonId }
/** Ce qui revient chaque année, en France, à date fixe ou presque. saison : seulement pour les mois qui sont tout entiers
 *  dans une saison (elle change vers le 21 mars, le 21 juin, le 22 septembre et le 21 décembre). */
export const MOIS: Mois[] = [
  { id: "janvier", image: "👑", fete: "L'année commence, et on mange la galette des rois.", saison: "hiver" },
  { id: "février", image: "🥞", fete: "On fait sauter les crêpes de la Chandeleur.", saison: "hiver" },
  { id: "mars", image: "🌱", fete: "L'hiver se termine, et le printemps commence." },
  { id: "avril", image: "🐟", fete: "On accroche des poissons en papier dans le dos des gens, pour rire.", saison: "printemps" },
  { id: "mai", image: "temps/muguet", fete: "On offre du muguet, le premier jour du mois.", saison: "printemps" },
  { id: "juin", image: "🎵", fete: "C'est la fête de la musique, et l'été commence." },
  { id: "juillet", image: "🎆", fete: "On regarde le feu d'artifice de la fête nationale.", saison: "ete" },
  { id: "août", image: "🏖", fete: "Il n'y a pas d'école de tout le mois : ce sont les grandes vacances.", saison: "ete" },
  { id: "septembre", image: "🎒", fete: "C'est la rentrée des classes, et l'automne commence." },
  { id: "octobre", image: "🎃", fete: "On décore des citrouilles pour Halloween.", saison: "automne" },
  { id: "novembre", image: "🍂", fete: "Les arbres perdent leurs dernières feuilles.", saison: "automne" },
  { id: "décembre", image: "🎄", fete: "C'est Noël, et l'année se termine." },
];
export const UN_MOIS: Record<string, Mois> = Object.fromEntries(MOIS.map((m) => [m.id, m]));
export const IDS_MOIS = MOIS.map((m) => m.id);
/** « d'avril », « de mars ». */
export const deMois = (id: string) => (/^[aàâeéèêiîoôuû]/.test(id) ? `d'${id}` : `de ${id}`);

// ---------- La date ----------
/** La page d'un mois : son premier jour (0 : lundi), son nombre de jours, et le numéro d'aujourd'hui. */
export interface PageMois { annee: number; mois: number; premier: number; jours: number; aujourdhui: number }
export function pageDe(maintenant: number): PageMois {
  const d = new Date(maintenant), annee = d.getFullYear(), mois = d.getMonth();
  return { annee, mois, premier: (new Date(annee, mois, 1).getDay() + 6) % 7, jours: new Date(annee, mois + 1, 0).getDate(), aujourdhui: d.getDate() };
}
/** Le jour de la semaine d'un numéro de la page. */
export const jourDu = (p: PageMois, n: number) => IDS_JOURS[(p.premier + n - 1) % 7];
export const jourDaujourdhui = (maintenant: number) => { const p = pageDe(maintenant); return jourDu(p, p.aujourdhui); };
/** Le premier samedi, le premier lundi du mois… */
export const premierDu = (p: PageMois, jour: string) => 1 + ((IDS_JOURS.indexOf(jour) - p.premier + 7) % 7);
/** « le premier », « le deux », « le vingt et un ». */
export const quantieme = (n: number) => (n === 1 ? "le premier" : `le ${nombreDit(n)}`);

/** La saison du jour, en France ; rien les jours où elle change (la date bouge d'un jour d'une année à l'autre). */
export function saisonDu(maintenant: number): SaisonId | null {
  const d = new Date(maintenant), n = (d.getMonth() + 1) * 100 + d.getDate();
  for (const [a, b] of [[319, 321], [620, 621], [922, 923], [1221, 1222]]) if (n >= a && n <= b) return null;
  return n < 319 || n > 1222 ? "hiver" : n < 620 ? "printemps" : n < 922 ? "ete" : "automne";
}
/** Par où commence le grand arbre : la saison du jour ; les jours où elle change, celle qui arrive. */
export const saisonPourLarbre = (maintenant: number): SaisonId => saisonDu(maintenant) ?? saisonDu(maintenant + 4 * 86400000)!;

// ---------- Des leurres ----------
/** Pour un jour ou un mois : ses voisins d'abord, ce sont eux qu'on confond. */
export function proches(suite: readonly string[], id: string, r: Rng, n: number, sauf: readonly string[] = []): string[] {
  const i = suite.indexOf(id), l = suite.length, loin = (x: string) => { const d = Math.abs(suite.indexOf(x) - i); return Math.min(d, l - d); };
  return r.shuffle(suite.filter((x) => x !== id && !sauf.includes(x))).sort((a, b) => Math.min(3, loin(a)) - Math.min(3, loin(b))).slice(0, n);
}
