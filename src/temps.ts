// « L'horloge de Nova » (livraison 6, lot 4) : ce que l'appli sait de l'heure, sans rien d'affiché. Une heure s'écrit
// partout « hh:mm », comme sur l'iPad. Deux façons de la dire :
//   - sur une horloge à aiguilles : « trois heures et demie », « quatre heures moins le quart », « midi et quart » ;
//   - en chiffres, sur un réveil : « quatorze heures trente-cinq ».
// L'ordre suit l'école (D28) : l'heure pile (CP), et demie, et quart (CE1), puis l'heure en chiffres jusqu'à 23:59.
// Sources : README, « Lot 4 ». Module pur, sans DOM.
import type { Rng } from "./core";

// ---------- Les nombres, en mots ----------
const UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const DIZAINES = ["", "", "vingt", "trente", "quarante", "cinquante"];
/** De zéro à cinquante-neuf ; feminin : « une heure », « vingt et une heures ». */
export function nombreDit(n: number, feminin = false): string {
  const u = n % 10, un = feminin ? "une" : "un";
  if (n < 20) return n === 1 ? un : UNITES[n];
  const d = DIZAINES[Math.floor(n / 10)];
  return !u ? d : u === 1 ? `${d} et ${un}` : `${d}-${UNITES[u]}`;
}

// ---------- Une heure ----------
const deux = (n: number) => String(n).padStart(2, "0");
export const ecrite = (h: number, m = 0) => `${deux(h)}:${deux(m)}`;
export const lue = (t: string): { h: number; m: number } => ({ h: Number(t.slice(0, 2)), m: Number(t.slice(3)) });
/** Le numéro que montre la petite aiguille quand il est pile : 12 pour midi et pour minuit. */
export const numero = (h: number) => (h % 12) || 12;
/** Les minutes depuis midi (ou minuit) sur une horloge à aiguilles, de 0 à 719. */
export const minutesDe = (t: string) => { const { h, m } = lue(t); return (h % 12) * 60 + m; };
/** L'heure d'une horloge à aiguilles, de 01:00 à 12:59, à partir des minutes depuis midi. */
export const depuisMinutes = (n: number) => { const x = ((Math.round(n) % 720) + 720) % 720; return ecrite(numero(Math.floor(x / 60)), x % 60); };
/** Les deux aiguilles, en degrés, 0 en haut, dans leur sens à elles. La petite avance aussi entre deux numéros. */
export const angles = (t: string) => { const n = minutesDe(t); return { petite: n / 2, grande: (n % 60) * 6 }; };
/** La même heure sur une horloge à aiguilles (15:00 et 03:00). */
export const memeHeure = (a: string, b: string) => minutesDe(a) === minutesDe(b);

// ---------- Les aiguilles sous le doigt ----------
/** Au pas de l'exercice (une heure, une demie, un quart) : la place où une aiguille se pose. */
export const auPas = (n: number, pas: number) => ((Math.round(n / pas) * pas) % 720 + 720) % 720;
/** La petite aiguille lâchée à cet angle, sans que les minutes changent : l'heure dont sa vraie place est la plus proche. À la
 *  demie, cette place est entre deux numéros ; lâchée sur un numéro, c'est cette heure-là que l'enfant veut (sur le trois :
 *  trois heures et demie). */
export const petiteLachee = (angle: number, m: number) => (((Math.floor(angle / 30 - m / 60 + (m === 30 ? 0.75 : 0.5)) % 12) + 12) % 12) * 60 + m;
/** La grande aiguille posée d'un coup ailleurs (un doigt sur le six) : elle change les minutes, jamais l'heure en cours. */
export const grandePosee = (n: number, angle: number) => Math.floor(n / 60) * 60 + ((angle / 6) % 60 + 60) % 60;
/** Ce qu'on voit sur une horloge, sans dire l'heure (pour VoiceOver) : « la petite aiguille entre le trois et le quatre, la
 *  grande sur le six ». */
export function decrite(t: string, seule = false): string {
  const n = numero(lue(t).h), { m } = lue(t), le = (x: number) => `le ${nombreDit(x)}`, apres = le((n % 12) + 1);
  const petite = m === 0 ? `sur ${le(n)}` : m < 25 ? `juste après ${le(n)}` : m < 36 ? `entre ${le(n)} et ${apres}` : `juste avant ${apres}`;
  return `la petite aiguille ${petite}${seule ? "" : `, la grande sur ${m % 5 ? "un petit trait" : le(m / 5 || 12)}`}`;
}

const heures = (h: number) => (h === 1 ? "une heure" : `${nombreDit(h, true)} heures`);
/** Sur une horloge à aiguilles : « trois heures », « midi et demi », « quatre heures moins le quart ». */
export function diteAiguilles(t: string): string {
  const n = numero(lue(t).h), { m } = lue(t);
  const nom = (x: number) => (x === 12 ? "midi" : heures(x));
  if (m === 0) return nom(n);
  if (m === 15) return `${nom(n)} et quart`;
  if (m === 30) return `${nom(n)} et ${n === 12 ? "demi" : "demie"}`;
  if (m === 45) return `${nom((n % 12) + 1)} moins le quart`;
  throw new Error(`pas une heure de l'horloge à aiguilles : ${t}`);
}
/** En chiffres : « huit heures vingt » pour 08:20 (le zéro de devant ne se dit pas), « minuit » pour 00:00. */
export function diteChiffres(t: string): string {
  const { h, m } = lue(t);
  if (h === 0 && m === 0) return "minuit";
  return `${heures(h)}${m ? ` ${nombreDit(m)}` : ""}`;
}
/** « trois heures de l'après-midi », « neuf heures du soir » : la même heure, dite comme à la maison. */
export function diteMaison(t: string): string {
  const { h } = lue(t);
  if (h === 0) return "minuit";
  if (h === 12) return "midi";
  return `${heures(numero(h))} ${h < 12 ? "du matin" : h < 18 ? "de l'après-midi" : "du soir"}`;
}

// ---------- Les heures qu'on demande ----------
const douze = Array.from({ length: 12 }, (_, i) => i + 1);
export const PILES = douze.map((h) => ecrite(h));
export const DEMIES = douze.map((h) => ecrite(h, 30));
export const QUARTS = douze.map((h) => ecrite(h, 15));
export const MOINS_QUART = douze.map((h) => ecrite(h, 45));
/** Les heures à aiguilles de chaque niveau (1 à 5). */
export const HEURES_NIVEAU: Record<number, string[]> = { 1: PILES, 2: PILES, 3: PILES, 4: DEMIES, 5: [...QUARTS, ...MOINS_QUART] };
/** Le pas des flèches et de l'aiguille qui se pose, en minutes. */
export const pasDe = (t: string) => (lue(t).m === 0 ? 60 : lue(t).m === 30 ? 30 : 15);

/** L'heure en chiffres (niveau 6) : deux par heure de la journée, tous les genres de minutes. Aucune minute en « et un »
 *  (vingt et un, trente et un) : seule, elle se dit au féminin, et les deux se défendent. */
export const CHIFFRES = [
  "06:10", "06:45", "07:05", "07:20", "07:50", "08:08", "08:20", "08:40", "09:12", "09:30", "09:55", "10:05", "10:25", "10:50",
  "11:15", "11:34", "12:12", "12:30", "12:48", "13:10", "13:25", "14:14", "14:35", "15:20", "15:45", "16:00", "16:30", "16:56",
  "17:05", "17:38", "18:15", "18:50", "19:00", "19:19", "19:45", "20:00", "20:20", "20:40", "21:10", "21:30", "22:00", "22:22", "23:05", "23:59",
];
/** Après midi, on continue de compter : l'heure en chiffres et l'horloge à aiguilles (niveau 6). */
export const APRES_MIDI = Array.from({ length: 11 }, (_, i) => ecrite(13 + i));

const parmi = <T,>(r: Rng, xs: readonly T[], sauf: (x: T) => boolean, n: number): T[] => r.shuffle(xs.filter((x) => !sauf(x))).slice(0, n);
const uniques = (xs: string[], t: string) => [...new Set(xs)].filter((x) => x !== t);
/** Les leurres d'une heure à aiguilles : ce qu'on confond vraiment. L'heure d'à côté, le quart d'avant et celui d'après, la
 *  demie de l'heure suivante (la petite aiguille est entre les deux numéros : lequel dire ?). */
export function leurresAiguilles(t: string, r: Rng, n = 2): string[] {
  const x = minutesDe(t), d = (m: number) => depuisMinutes(x + m), { m } = lue(t);
  if (m === 0) return [d(r.next() < 0.5 ? 60 : -60), ...parmi(r, PILES, (p) => [0, 60, 660].includes((minutesDe(p) - x + 720) % 720), n - 1)];
  if (m === 30) return [d(60), ...parmi(r, uniques([d(-30), d(-60), d(30)], t), () => false, n - 1)];
  // et quart, moins le quart : l'autre quart de la même heure à dire, puis l'heure d'à côté
  return [m === 15 ? d(-30) : d(30), ...parmi(r, uniques([d(60), d(-60), d(m === 15 ? -15 : 15)], t), () => false, n - 1)];
}
/** Les leurres d'une heure en chiffres : la même heure avec d'autres minutes, les mêmes minutes à une autre heure, les
 *  chiffres des minutes à l'envers (20:40 et 20:04). Toujours pris dans la liste enregistrée. */
export function leurresChiffres(t: string, r: Rng, n = 2): string[] {
  const { h, m } = lue(t), proche = (x: string) => { const y = lue(x); return (y.h === h ? 0 : Math.abs(y.h - h) === 10 || Math.abs(y.h - h) === 1 ? 1 : 3) + (y.m === m ? 0 : Math.floor(y.m / 10) === Math.floor(m / 10) || y.m % 10 === m % 10 ? 1 : 2); };
  return r.shuffle(CHIFFRES.filter((x) => x !== t)).sort((a, b) => proche(a) - proche(b)).slice(0, n);
}

// ---------- Des rendez-vous sur l'archipel (niveau 3) ----------
export interface RendezVous { id: string; heure: string; histoire: string }
/** Le matin et midi seulement : l'enfant cherche un réveil, et deux heures de l'après-midi s'y écrivent 14:00 (niveau 6). */
export const AGENDA: RendezVous[] = [
  { id: "rico", heure: "05:00", histoire: "Rico part chercher un trésor à cinq heures du matin." },
  { id: "plume", heure: "06:00", histoire: "Plume se réveille à six heures du matin." },
  { id: "octave", heure: "07:00", histoire: "Octave plonge à sept heures du matin." },
  { id: "nova", heure: "08:00", histoire: "Nova est une chouette : elle se couche à huit heures du matin !" },
  { id: "basile", heure: "09:00", histoire: "Basile ouvre son marché à neuf heures." },
  { id: "mona", heure: "10:00", histoire: "Mona chante pour les bateaux à dix heures." },
  { id: "kiki", heure: "11:00", histoire: "Kiki lave ses pinceaux à onze heures." },
  { id: "pico", heure: "12:00", histoire: "Pico déjeune à midi." },
];

// ---------- Une heure pour chaque moment (niveau 3) ----------
export interface Carte { id: string; nom: string; image: string }
export interface HeureDe { id: string; heure: string; dit: string; bonne: Carte; oui: string; leurres: Carte[] }
const C = (id: string, nom: string, image: string): Carte => ({ id, nom, image });
const PETIT_DEJEUNER = C("petit-dejeuner", "le petit-déjeuner", "🥐"), DEJEUNER = C("dejeuner", "le déjeuner", "🍝"), GOUTER = C("gouter", "le goûter", "🍪"), DINER = C("diner", "le dîner", "🍲"), DODO = C("dodo", "l'heure de dormir", "😴"), ECOLE = C("ecole", "l'école", "🏫");
/** Une seule réponse se défend : les deux autres se font à un tout autre moment de la journée (et jamais le croissant du matin
 *  face au goûter). */
export const HEURES_DE: HeureDe[] = [
  { id: "huit-matin", heure: "08:00", dit: "huit heures du matin", bonne: PETIT_DEJEUNER, oui: "Le matin, on prend son petit-déjeuner.", leurres: [GOUTER, DINER] },
  { id: "dix-matin", heure: "10:00", dit: "dix heures du matin", bonne: ECOLE, oui: "Le matin, les jours d'école, les enfants sont en classe.", leurres: [DINER, DODO] },
  { id: "midi", heure: "12:00", dit: "midi", bonne: DEJEUNER, oui: "À midi, on déjeune.", leurres: [PETIT_DEJEUNER, DODO] },
  { id: "quatre-aprem", heure: "04:00", dit: "quatre heures de l'après-midi", bonne: GOUTER, oui: "L'après-midi, on prend son goûter.", leurres: [DINER, DODO] },
  { id: "sept-soir", heure: "07:00", dit: "sept heures du soir", bonne: DINER, oui: "Le soir, on dîne.", leurres: [PETIT_DEJEUNER, ECOLE] },
  { id: "minuit", heure: "12:00", dit: "minuit", bonne: DODO, oui: "À minuit, il fait nuit, et on dort.", leurres: [DEJEUNER, ECOLE] },
];
