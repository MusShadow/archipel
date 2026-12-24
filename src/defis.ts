// Les défis de Basile (livraison 6, lot 6) : comparer deux paniers, la maison d'un nombre, ce que cache le chapeau, les petits
// problèmes, les doubles et les moitiés. Module pur, sans DOM (tests : tests/defis.test.ts).
//
// D'après le programme de maternelle (mathématiques, BO n° 41 du 31 octobre 2024) : comparer jusqu'à 6 vers 4 ans, jusqu'à 10 vers
// 5 ans (« plus que, moins que, autant que ») ; décomposer jusqu'à 6, puis jusqu'à 10 ; ajouter, enlever, partager, avec les objets
// puis sans ; les doubles jusqu'à 10. Au CP (même BO) : les doubles et les moitiés jusqu'à 20.
import type { Rng } from "./core";

// ---------- Ce qu'on compte ----------
export interface Objet { id: string; /** un emoji de l'imagier, ou une image de l'atelier */ image: string; un: string; des: string; f?: boolean }
const O = (id: string, image: string, un: string, des: string, f = false): Objet => ({ id, image, un, des, f });
export const OBJETS: Record<string, Objet> = Object.fromEntries([
  O("pomme", "🍎", "pomme", "pommes", true), O("poire", "🍐", "poire", "poires", true), O("orange", "🍊", "orange", "oranges", true), O("citron", "🍋", "citron", "citrons"), O("fraise", "🍓", "fraise", "fraises", true),
  O("biscuit", "🍪", "biscuit", "biscuits"), O("bonbon", "🍬", "bonbon", "bonbons"), O("gateau", "🧁", "gâteau", "gâteaux"), O("grenouille", "activites/grenouille-assise", "grenouille", "grenouilles", true),
].map((o) => [o.id, o]));
/** Les fruits des paniers, de la maison et du chapeau. */
export const CHOIX_OBJETS = ["pomme", "poire", "orange", "citron", "fraise"] as const;
export const Maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** « de pommes », « d'oranges » */
export const de = (o: Objet) => (/^[aeiouéèêœh]/.test(o.des) ? `d'${o.des}` : `de ${o.des}`);
/** « une pomme », « 3 pommes » (la voix lit les nombres en lettres) */
export const compte = (n: number, o: Objet) => (n === 1 ? `${o.f ? "une" : "un"} ${o.un}` : `${n} ${o.des}`);

// ---------- Comparer ----------
/** Deux paniers : jamais le même nombre ; au début, l'écart saute aux yeux. */
export function tirerPaniers(r: Rng, max: number, ecart: number): [number, number] {
  for (;;) { const a = r.int(1, max), b = r.int(1, max); if (Math.abs(a - b) >= ecart) return [a, b]; }
}

// ---------- Décomposer ----------
/** Toutes les façons de ranger n choses dans deux paniers : 0 et n, 1 et n-1… */
export const facons = (n: number): [number, number][] => Array.from({ length: n + 1 }, (_, k) => [k, n - k]);

// ---------- Les nombres proposés ----------
/** La bonne réponse et deux erreurs : les plus probables d'abord (`pieges`), sinon un ou deux de plus, un ou deux de moins. Combien sont
 *  plus petites se tire au sort : la bonne réponse n'est ni toujours la plus grande, ni toujours celle du milieu. */
export function choixNombres(r: Rng, bonne: number, pieges: readonly number[], max = 10): number[] {
  const l = [...new Set([...pieges, bonne - 1, bonne + 1, bonne - 2, bonne + 2])].filter((x) => x >= 1 && x <= max && x !== bonne);
  const moins = l.filter((x) => x < bonne), plus = l.filter((x) => x > bonne), k = Math.max(2 - plus.length, Math.min(moins.length, r.int(0, 2)));
  return r.shuffle([bonne, ...moins.slice(0, k), ...plus.slice(0, 2 - k)]);
}

// ---------- Les petits problèmes ----------
export type Sorte = "ajouter" | "enlever" | "partager" | "paquets";
export interface Histoire {
  id: string; sorte: Sorte; objet: string;
  /** ce qui se passe, une phrase après l'autre (un seul nombre dans chacune) ; puis la question */
  dit: (a: number, b: number) => [string, string]; question: string;
}
const n_ = (n: number, id: string) => compte(n, OBJETS[id]);
/** « il en donne une », « il y en a 3 » */
export const en = (n: number, id: string) => (n === 1 ? (OBJETS[id].f ? "une" : "un") : String(n));
export const HISTOIRES: Histoire[] = [
  { id: "cueillir", sorte: "ajouter", objet: "pomme", dit: (a, b) => [`Basile a ${n_(a, "pomme")}.`, `Il en cueille encore ${en(b, "pomme")}.`], question: "Combien de pommes a-t-il maintenant ?" },
  { id: "arriver", sorte: "ajouter", objet: "grenouille", dit: (a, b) => [`Il y a ${n_(a, "grenouille")} sur l'étang.`, b === 1 ? "Une grenouille arrive." : `${b} grenouilles arrivent.`], question: "Combien de grenouilles y a-t-il maintenant ?" },
  { id: "apporter", sorte: "ajouter", objet: "gateau", dit: (a, b) => [`Mona apporte ${n_(a, "gateau")}.`, `Kiki apporte ${n_(b, "gateau")}.`], question: "Combien de gâteaux y a-t-il en tout ?" },
  { id: "donner", sorte: "enlever", objet: "pomme", dit: (a, b) => [`Basile a ${n_(a, "pomme")}.`, `Il en donne ${en(b, "pomme")} à Rico.`], question: "Combien de pommes reste-t-il à Basile ?" },
  { id: "plonger", sorte: "enlever", objet: "grenouille", dit: (a, b) => [`Il y a ${n_(a, "grenouille")} sur l'étang.`, b === 1 ? "Une grenouille plonge." : `${b} grenouilles plongent.`], question: "Combien de grenouilles reste-t-il ?" },
  { id: "croquer", sorte: "enlever", objet: "biscuit", dit: (a, b) => [`Il y a ${n_(a, "biscuit")} dans l'assiette.`, `Kiki en croque ${en(b, "biscuit")}.`], question: "Combien de biscuits reste-t-il ?" },
  { id: "partager", sorte: "partager", objet: "bonbon", dit: (a, b) => [`Basile a ${n_(a, "bonbon")}.`, b === 2 ? "Il les partage entre Mona et Rico : autant pour chacun." : "Il les partage entre Mona, Rico et Kiki : autant pour chacun."], question: "Combien de bonbons aura Mona ?" },
  { id: "paniers", sorte: "paquets", objet: "pomme", dit: (a, b) => [`Basile a ${a} paniers.`, `Dans chaque panier, il y a ${n_(b, "pomme")}.`], question: "Combien de pommes y a-t-il en tout ?" },
  { id: "nenuphars", sorte: "paquets", objet: "grenouille", dit: (a, b) => [`Il y a ${a} nénuphars.`, `Sur chaque nénuphar, il y a ${n_(b, "grenouille")}.`], question: "Combien de grenouilles y a-t-il en tout ?" },
];
export const HISTOIRE: Record<string, Histoire> = Object.fromEntries(HISTOIRES.map((h) => [h.id, h]));
export const resultat = (s: Sorte, a: number, b: number) => (s === "ajouter" ? a + b : s === "enlever" ? a - b : s === "partager" ? a / b : a * b);
/** Tous les nombres d'une histoire dont rien ne dépasse `max` : il en arrive ou il en part cinq au plus, et il en reste toujours. */
export function nombresDe(s: Sorte, max: number): [number, number][] {
  const l: [number, number][] = [];
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 5; b++) {
    const ok = s === "ajouter" ? a + b <= max && b <= a + 1 : s === "enlever" ? a <= max && a - b >= 1 : s === "partager" ? a <= max && (b === 2 || b === 3) && a % b === 0 && a > b : a >= 2 && b >= 2 && a * b <= max;
    if (ok) l.push([a, b]);
  }
  return l;
}
/** Les erreurs probables, dans l'ordre : redire un nombre de l'histoire, se tromper d'un, ajouter au lieu d'enlever ou de compter les paquets. */
export const piegesDe = (s: Sorte, a: number, b: number): number[] => (s === "ajouter" ? [a, a + b - 1, b] : s === "enlever" ? [a, a - b + 1, b, a - b - 1, a + b] : s === "partager" ? [a, a / b + 1, b, a / b - 1] : [a + b, b, a * b + 1, a]);

// ---------- Doubles et moitiés ----------
export const DOUBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
