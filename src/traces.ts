// Les lettres et les chiffres à tracer au doigt (livraison 6, lot 1) : le modèle de chaque caractère (ses traits, dans
// l'ordre, chacun dans son sens), et la correction d'un tracé (rappel, précision, sens, ordre). Module pur, sans DOM.
//
// Repère : un carré de 0 à 100 ; un caractère va de y = 12 (haut) à y = 88 (bas), les accents au-dessus, la cédille
// en dessous. Chaque trait est un chemin (commandes absolues M, L, Q, C) parcouru dans le sens où on le trace ; un point
// (le tréma) se valide d'un simple toucher.
// L'ordre et le sens des capitales et des chiffres (revus à la validation finale de la livraison 6) suivent la planche des
// « ductus » de l'Éducation nationale (« Modèles d'écriture scolaire », DGESCO, juin 2013, page 21) : on commence en haut
// à gauche, le trait debout d'abord ; les ronds partent du haut et tournent vers la gauche ; et le doigt ne se lève pas
// pour rien : après son trait debout, le N descend puis remonte ; le M descend, remonte et redescend ; le V et le W
// descendent et remontent ; le Z se fait d'un seul trait. Là où l'école montre aussi un autre ordre, on a gardé le nôtre :
// le A en deux traits qui descendent de sa pointe (« la forme des lettres », Éduscol, 2015), le E avec ses trois barres de
// haut en bas (séquence « lettres capitales », Éduscol), le H avec ses deux traits debout d'abord, le X en commençant à
// gauche, le K dont les deux obliques se rejoignent au milieu du trait debout, le 5 avec son chapeau à la fin.
// Le 1 a son petit trait, le 7 n'a pas de barre (D27). Le sens est montré pour les capitales et les chiffres, jamais exigé
// (D26) : lever le doigt à chaque coin, ou tracer tous les traits de haut en bas, reste juste et sans remarque. Il compte
// pour la cursive.
import { primPolylines, resamplePolyline, type Prim, type Pt } from "./drawings";

export interface Glyphe {
  id: string; prims: Prim[];
  /** écriture cursive : le sens et l'ordre des traits comptent (D26) */
  cursive?: boolean;
  /** lignes d'écriture à montrer (y du repère), pour la cursive */
  lignes?: { y: number; type: "boucle" | "corps" | "ligne" | "jambage" }[];
  /** cursive : les traits faits après le mot entier (points, barres, accents), à vrai */
  apres?: boolean[];
  /** tolérance conseillée pour ce caractère (la cursive, plus petite, en demande une plus serrée) */
  tol?: number;
  /** cursive : hauteur du corps des lettres, en unités du repère (l'épaisseur du dessin s'y règle) */
  corps?: number;
  /** le cadre de la planche, s'il n'est pas le carré habituel (un mot en cursive, plus large) */
  cadre?: { x: number; y: number; l: number; h: number };
}
const P = (d: string): Prim => ({ t: "path", d });
const D = (x: number, y: number): Prim => ({ t: "dot", x, y });

// ---------- Capitales ----------
const ROND = "M50 12 C29 12 22 32 22 50 C22 70 30 88 50 88 C70 88 78 70 78 50 C78 32 71 12 50 12";
const ARC_C = "M72 24 C66 15 58 12 50 12 C31 12 22 30 22 50 C22 70 31 88 50 88 C59 88 67 84 73 75";
const BASE: Record<string, Prim[]> = {
  A: [P("M50 12 L24 88"), P("M50 12 L76 88"), P("M34 60 L66 60")],
  B: [P("M32 12 L32 88"), P("M32 12 C50 12 66 14 66 30 C66 45 50 49 32 49"), P("M32 49 C54 49 72 54 72 68 C72 84 54 88 32 88")],
  C: [P(ARC_C)],
  D: [P("M32 12 L32 88"), P("M32 12 C58 12 76 26 76 50 C76 74 58 88 32 88")],
  E: [P("M32 12 L32 88"), P("M32 12 L68 12"), P("M32 50 L62 50"), P("M32 88 L68 88")],
  F: [P("M34 12 L34 88"), P("M34 12 L70 12"), P("M34 50 L64 50")],
  G: [P("M72 24 C66 15 58 12 50 12 C31 12 22 30 22 50 C22 70 31 88 50 88 C64 88 74 78 74 60"), P("M56 56 L76 56")],
  H: [P("M28 12 L28 88"), P("M72 12 L72 88"), P("M28 50 L72 50")],
  I: [P("M50 12 L50 88")],
  J: [P("M62 12 L62 66 C62 80 56 88 46 88 C37 88 31 82 30 74")],
  K: [P("M30 12 L30 88"), P("M70 12 L30 50 L72 88")],
  L: [P("M34 12 L34 88"), P("M34 88 L70 88")],
  M: [P("M22 12 L22 88"), P("M22 12 L50 62 L78 12 L78 88")],
  N: [P("M28 12 L28 88"), P("M28 12 L72 88 L72 12")],
  O: [P(ROND)],
  P: [P("M32 12 L32 88"), P("M32 12 C52 12 70 16 70 32 C70 48 52 52 32 52")],
  Q: [P(ROND), P("M56 68 L78 90")],
  R: [P("M32 12 L32 88"), P("M32 12 C52 12 70 16 70 32 C70 48 52 52 32 52"), P("M46 52 L72 88")],
  S: [P("M71 24 C66 16 58 12 49 12 C36 12 28 19 28 30 C28 42 38 46 50 50 C64 54 73 59 73 70 C73 82 63 88 50 88 C39 88 30 84 26 76")],
  T: [P("M50 12 L50 88"), P("M26 12 L74 12")],
  U: [P("M28 12 L28 62 C28 78 37 88 50 88 C63 88 72 78 72 62 L72 12")],
  V: [P("M24 12 L50 88 L76 12")],
  W: [P("M14 12 L31 88 L50 12 L69 88 L86 12")],
  X: [P("M26 12 L74 88"), P("M74 12 L26 88")],
  Y: [P("M26 12 L50 50"), P("M74 12 L50 50"), P("M50 50 L50 88")],
  Z: [P("M28 12 L72 12 L28 88 L72 88")],
};
// Accents et cédille des prénoms (au-dessus du caractère, ou dessous pour la cédille).
const AIGU = P("M57 1 L46 9"), GRAVE = P("M43 1 L54 9"), CIRCONFLEXE = P("M41 9 L50 1 L59 9");
const TREMA = [D(42, 5), D(58, 5)], CEDILLE = P("M51 88 L48 94 C55 94 57 98 50 99");
const ACCENTS: Record<string, [string, Prim[]]> = {
  "À": ["A", [GRAVE]], "Â": ["A", [CIRCONFLEXE]], "Ä": ["A", TREMA], "Ç": ["C", [CEDILLE]],
  "É": ["E", [AIGU]], "È": ["E", [GRAVE]], "Ê": ["E", [CIRCONFLEXE]], "Ë": ["E", TREMA],
  "Î": ["I", [CIRCONFLEXE]], "Ï": ["I", TREMA], "Ô": ["O", [CIRCONFLEXE]], "Ö": ["O", TREMA],
  "Ù": ["U", [GRAVE]], "Û": ["U", [CIRCONFLEXE]], "Ü": ["U", TREMA], "Ÿ": ["Y", TREMA],
};

// ---------- Chiffres ----------
const CHIFFRES: Record<string, Prim[]> = {
  "0": [P("M50 12 C32 12 25 32 25 50 C25 70 32 88 50 88 C68 88 75 70 75 50 C75 32 68 12 50 12")],
  "1": [P("M34 32 L56 12 L56 88")],
  "2": [P("M30 30 C30 18 40 12 50 12 C62 12 70 20 70 31 C70 44 58 54 48 62 L30 88 L72 88")],
  "3": [P("M30 22 C36 15 43 12 50 12 C61 12 69 19 69 30 C69 41 61 48 48 49 C62 49 72 57 72 69 C72 81 62 88 50 88 C42 88 34 85 29 79")],
  "4": [P("M58 12 L26 62 L76 62"), P("M62 36 L62 88")],
  "5": [P("M36 12 L33 46 C42 40 50 39 56 40 C68 42 74 52 74 64 C74 79 63 88 50 88 C42 88 34 85 29 79"), P("M36 12 L68 12")],
  "6": [P("M64 16 C59 13 55 12 50 12 C34 12 27 30 27 52 C27 74 36 88 51 88 C64 88 73 79 73 66 C73 53 64 45 52 45 C41 45 32 51 28 59")],
  "7": [P("M28 12 L72 12 L42 88")],
  "8": [P("M50 12 C38 12 31 19 31 29 C31 40 41 45 50 49 C61 53 71 59 71 70 C71 81 62 88 50 88 C38 88 29 81 29 70 C29 59 39 53 50 49 C59 45 69 40 69 29 C69 19 62 12 50 12")],
  "9": [P("M70 30 C70 19 61 12 50 12 C38 12 30 20 30 31 C30 43 39 50 50 50 C61 50 70 43 70 31 L68 88")],
};

export const CAPITALES = Object.keys(BASE);
export const CARACTERES_PRENOM = [...CAPITALES, ...Object.keys(ACCENTS), "-"];
export const LISTE_CHIFFRES = Object.keys(CHIFFRES);

/** Le modèle d'un caractère (capitale, capitale accentuée, trait d'union, chiffre), ou null s'il n'existe pas. */
export function glyphe(c: string): Glyphe | null {
  if (BASE[c]) return { id: c, prims: BASE[c] };
  if (CHIFFRES[c]) return { id: c, prims: CHIFFRES[c] };
  if (ACCENTS[c]) { const [base, plus] = ACCENTS[c]; return { id: c, prims: [...BASE[base], ...plus] }; }
  if (c === "-") return { id: c, prims: [P("M36 50 L64 50")] };
  return null;
}

/** Un trait déplacé de dx (les chemins n'ont que des commandes absolues : M, L, Q, C, en couples x y). */
function decalerPrim(p: Prim, dx: number): Prim {
  if (p.t === "dot") return { t: "dot", x: Math.round((p.x + dx) * 100) / 100, y: p.y };
  if (p.t !== "path") return p;
  return { t: "path", d: p.d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${Math.round((Number(x) + dx) * 100) / 100} ${y}`) };
}
/**
 * Un nombre de 10 à 99 (ou deux capitales : « OU », lot 2) à tracer : ses caractères côte à côte, à la taille d'un
 * caractère seul (ecart : 12 unités entre deux chiffres, davantage entre deux lettres), sur une planche plus large que
 * haute. Les traits suivent l'ordre de lecture : le premier caractère, puis le deuxième. Un seul caractère : son modèle.
 */
export const nombreATracer = (n: number): Glyphe | null => groupeATracer(String(n));
export function groupeATracer(texte: string, ecart = 12): Glyphe | null {
  const cs = [...texte];
  if (cs.length === 1) return glyphe(cs[0]);
  const gs = cs.map((c) => glyphe(c));
  if (!gs.every(Boolean)) return null;
  const bornes = gs.map((g) => { const xs = g!.prims.flatMap((p) => echantillon(p).pts.map((q) => q[0])); return [Math.min(...xs), Math.max(...xs)]; });
  const total = bornes.reduce((s, [a, b]) => s + (b - a), 0) + ecart * (gs.length - 1);
  const W = Math.max(100, Math.round(total + 30));
  let x = (W - total) / 2;
  const prims: Prim[] = [];
  gs.forEach((g, i) => {
    const dx = x - bornes[i][0];
    prims.push(...g!.prims.map((p) => decalerPrim(p, dx)));
    x += bornes[i][1] - bornes[i][0] + ecart;
  });
  return { id: texte, prims, ...(W > 100 ? { cadre: { x: -8, y: -8, l: W + 16, h: 116 } } : {}) };
}

/** Un prénom écrit en capitales, et ses caractères à tracer (sans les espaces) ; null si un caractère n'a pas de modèle. */
export function prenomEnCapitales(nom: string): { texte: string; caracteres: string[] } | null {
  // lettres accentuées composées d'un seul caractère (un é tapé « e » + accent), tirets typographiques ramenés à « - »
  const texte = nom.normalize("NFC").trim().toLocaleUpperCase("fr-FR").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, " ");
  const caracteres = [...texte].filter((c) => c !== " ");
  if (!caracteres.length || caracteres.some((c) => !CARACTERES_PRENOM.includes(c))) return null;
  return { texte, caracteres };
}

// ---------- Échantillons d'un trait ----------
export interface Echantillon {
  pts: Pt[]; ferme: boolean; point: boolean; longueur: number;
  /** les morceaux du trait entre deux coins (indices de début et de fin dans pts) : le petit trait du 1 et sa tige */
  morceaux: [number, number][];
}
/** Les coins d'un trait (un virage de plus de 50° sur quelques unités) le coupent en morceaux d'au moins 8 unités. */
function morceauxDe(pts: Pt[]): [number, number][] {
  const n = pts.length, k = 3, coins: number[] = [];
  const angle = (i: number) => {
    const a = pts[i - k], b = pts[i], c = pts[i + k];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const nu = Math.hypot(u[0], u[1]) || 1, nv = Math.hypot(v[0], v[1]) || 1;
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (nu * nv))));
  };
  for (let i = k; i < n - k; i++) {
    const t = angle(i);
    if (t > (50 * Math.PI) / 180 && (i - 1 < k || t >= angle(i - 1)) && (i + 1 >= n - k || t >= angle(i + 1))) {
      if (!coins.length || i - coins[coins.length - 1] > 2 * k) coins.push(i);
    }
  }
  const bornes = [0, ...coins, n - 1], out: [number, number][] = [];
  for (let j = 1; j < bornes.length; j++) if ((bornes[j] - bornes[j - 1]) * 1.5 >= 8) out.push([bornes[j - 1], bornes[j]]);
  return out.length ? out : [[0, n - 1]];
}
const cacheEch = new WeakMap<Prim, Echantillon>();
/** Les points d'un trait, tous les 1,5 (dans le sens du tracé). */
export function echantillon(p: Prim): Echantillon {
  const deja = cacheEch.get(p);
  if (deja) return deja;
  const pts = primPolylines(p).flatMap((poly) => resamplePolyline(poly, 1.5));
  const a = pts[0], b = pts[pts.length - 1];
  let longueur = 0;
  for (let i = 1; i < pts.length; i++) longueur += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const e = { pts, ferme: pts.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2, point: p.t === "dot", longueur, morceaux: p.t === "dot" ? [] : morceauxDe(pts) };
  cacheEch.set(p, e);
  return e;
}
/** Début du trait (ou de son morceau `j`, entre deux coins), et direction au départ (pour la flèche et le point vert). */
export function depart(p: Prim, j = 0): { pt: Pt; dir: Pt } {
  const { pts, morceaux } = echantillon(p), i = j ? morceaux[j]?.[0] ?? 0 : 0;
  const a = pts[i], b = pts[Math.min(pts.length - 1, i + 3)] ?? a;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { pt: a, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}
/** Un point au milieu du trait (part u de sa longueur) et la direction du tracé à cet endroit (pour la flèche). */
export function pointLe(p: Prim, u: number): { pt: Pt; dir: Pt } {
  const { pts } = echantillon(p);
  const i = Math.max(0, Math.min(pts.length - 2, Math.round(u * (pts.length - 1))));
  const a = pts[i], b = pts[Math.min(pts.length - 1, i + 2)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { pt: a, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}

/** Où poser les flèches d'un trait : une sur chaque morceau s'il a des coins (la fin du N descend, puis remonte), sauf ceux que
 *  l'enfant a déjà faits ; sinon une, ou deux s'il est long. */
export function reperes(p: Prim, cursive = false, faits: readonly boolean[] = []): { pt: Pt; dir: Pt }[] {
  const e = echantillon(p);
  if (e.point || e.longueur < 14) return [];
  if (!cursive && !e.ferme && e.morceaux.length > 1) {
    return e.morceaux.filter(([a, b], j) => !faits[j] && (b - a) * 1.5 >= 14).map(([a, b]) => pointLe(p, (a + (b - a) * 0.55) / (e.pts.length - 1)));
  }
  return (e.longueur > 60 ? [0.3, 0.7] : [0.55]).map((u) => pointLe(p, e.ferme ? u * 0.85 : u));
}

// ---------- Correction ----------
// Les rayons, en part de la tolérance `tol` (unités du repère) : un point du modèle est couvert si l'encre passe à
// moins de COUVRE × tol (7,2 unités à la tolérance 9 ; le corps pâle de la lettre fait 6 unités de chaque côté) ;
// l'encre est « sur le modèle » à moins de SUR × tol (12,15 unités à la tolérance 9).
export const RAYONS = { COUVRE: 0.8, SUR: 1.35 } as const;
/** Un trait d'encre plus court (en unités) est un toucher : il ne valide qu'un point (le tréma), pas un trait. */
export const TOUCHER = 4;
/** Le plus long bout d'un trait laissé sans encre : au plus 15 % de sa longueur (6 unités au moins) ; pour un trait à coins (la
 *  fin du N, le M), de chacun de ses morceaux : sinon un M écrit sur le N passait. Et jamais plus de 18 unités, sauf en
 *  cursive : sinon un S ou un 6 écrits en miroir passaient. */
export const TROU = { PART: 0.15, MIN: 6, MAX: 18 } as const;
/** Un trait fermé (O, 0, 8) se couvre à 85 % au moins : un C sur le O, ou un 3 sur le 8, ne suffit pas. */
export const NEED_FERME = 0.85;
/** Un trait d'encre doit suivre le trait du modèle sur au moins 40 % (des hachures en travers ne le font pas). */
export const SUIVI_MIN = 0.4;
/** Un trait d'encre ne sort pas du modèle (au-delà de SUR × tol) sur plus de 20 unités : un C fermé en O ne passe pas. */
export const HORS_MAX = 20;
/** Un point (le tréma) se valide d'un petit trait d'encre (moins de 12 unités) posé à moins de 0,7 × tol : un toucher entre les deux points ne valide ni l'un ni l'autre. */
export const POINT = { RAYON: 0.7, TRAIT_MAX: 12 } as const;
/** Un trait d'encre plus de 2,5 fois plus long que ce qu'il couvre du modèle est un gribouillis. */
export const SURPLUS_MAX = 2.5;
/** La moitié de l'encre gardée au moins doit être posée sur le modèle. */
export const PRECISION_MIN = 0.5;
export interface NoteTrace {
  /** part de chaque trait du modèle couverte par l'encre (0 à 1) */
  rappel: number[];
  /** le plus long morceau de chaque trait laissé sans encre (en unités ; un trait fermé, comme le O, en fait le tour) */
  trou: number[];
  /** pour chaque trait, la plus grande part couverte par un seul trait d'encre (0 à 1) ; pour un trait à coins (le M),
   *  celle de son morceau le moins bien suivi : lever le doigt à chaque coin ne gêne pas */
  suivi: number[];
  /** pour chaque trait, l'encre le couvre-t-elle, même posée en petits bouts (le doigt s'est levé souvent) ? */
  couverts: boolean[];
  /** pour chaque trait, ses morceaux déjà faits (un seul, sauf pour un trait à coins) : le doigt levé au coin du N, la barre
   *  penchée est faite et la montée reste à faire */
  morceaux: boolean[][];
  /** part de l'encre posée sur le modèle (0 à 1) */
  precision: number;
  /** pour chaque trait : 1 dans le bon sens, -1 à l'envers, 0 si on ne sait pas (pas assez d'encre dessus) */
  sens: number[];
  /** cursive : les traits ronds qui tournent dans l'autre sens (leur sens vaut alors -1) */
  tourne?: boolean[];
  /** les traits du modèle faits : assez couverts, sans grand trou, suivis par un trait d'encre */
  faits: boolean[];
  /** pour le trait d'encre le plus « gribouillé » : sa longueur rapportée à ce qu'il couvre du modèle */
  surplus: number;
  /** pour le trait d'encre qui sort le plus du modèle : la longueur de ce qui en sort (en unités) */
  hors: number;
}
/** Pourquoi un tracé dont tous les traits sont faits n'est pas réussi (null s'il l'est, ou si des traits manquent). */
export function raison(n: NoteTrace, precisionMin = PRECISION_MIN): "gribouillis" | "a-cote" | "en-trop" | null {
  if (!n.faits.every(Boolean)) return null;
  if (n.surplus > SURPLUS_MAX) return "gribouillis";
  if (n.precision < precisionMin) return "a-cote";
  if (n.hors > HORS_MAX) return "en-trop";
  return null;
}
const pres = (p: Pt, q: Pt, t2: number) => { const dx = p[0] - q[0], dy = p[1] - q[1]; return dx * dx + dy * dy <= t2; };
function proche(p: Pt, set: Pt[], t: number) { const t2 = t * t; for (const q of set) if (pres(p, q, t2)) return true; return false; }
function plusProche(p: Pt, set: Pt[]): [number, number] {
  let best = -1, bd = Infinity;
  for (let i = 0; i < set.length; i++) { const dx = p[0] - set[i][0], dy = p[1] - set[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  return [best, Math.sqrt(bd)];
}
/** L'encre d'un trait, rééchantillonnée tous les 1 (un toucher reste un point). */
export const encreDe = (trait: Pt[]): Pt[] => (trait.length === 1 ? trait.slice() : resamplePolyline(trait, 1));

/**
 * Le sens dans lequel l'encre parcourt un trait du modèle. On prend le trait d'encre qui couvre le plus ce trait du
 * modèle (l'encre d'un autre trait qui passe par là, comme les deux ventres du B qui se rejoignent, ne compte pas), et
 * on suit son avancée le long du trait (pour un trait fermé, comme le O, en faisant le tour), d'un point d'encre au
 * suivant. Un trait à coins (le V, la fin du N) se lit morceau par morceau, et les morceaux s'ajoutent : le V fait en
 * deux traits qui descendent n'est pas « à l'envers » ; fait de droite à gauche, il l'est.
 * 1 : dans le sens du modèle, -1 : à l'envers, 0 : on ne sait pas.
 */
export function sensSur(p: Prim, traits: Pt[][], tol: number): number {
  const e = echantillon(p);
  if (e.point || e.pts.length < 3 || !traits.length) return 0;
  const n = e.pts.length - 1;
  const morceaux: [number, number][] = e.ferme || e.morceaux.length < 2 ? [[0, n]] : e.morceaux;
  const encres = traits.map(encreDe);
  let avance = 0, total = 0, compte = 0, couvreMax = 0;
  for (const [de, a] of morceaux) {
    const pts = e.pts.slice(de, a + 1);
    // le trait d'encre principal de ce morceau
    let principal: Pt[] | null = null, couvre = 0;
    for (const enc of encres) {
      const c = pts.filter((q) => proche(q, enc, tol * 0.8)).length / pts.length;
      if (c > couvre) { couvre = c; principal = enc; }
    }
    couvreMax = Math.max(couvreMax, couvre);
    if (!principal || couvre < 0.3) continue;
    // les suites de points d'encre posés sur ce morceau, l'une après l'autre
    let suite: number[] = [];
    const finir = () => {
      let av = 0, tt = 0;
      for (let k = 1; k < suite.length; k++) {
        let du = (suite[k] - suite[k - 1]) / n;
        if (e.ferme) { if (du > 0.5) du -= 1; else if (du < -0.5) du += 1; }
        // un saut trop grand (l'encre passe d'une branche à l'autre, au croisement du 8) ne compte pas
        if (Math.abs(du) < 0.12) { av += du; tt += Math.abs(du); }
      }
      // une suite qui ne fait que toucher un bout du morceau ne compte pas
      if (tt >= (0.2 * (a - de)) / n) { avance += av; total += tt; compte += suite.length; }
      suite = [];
    };
    for (const q of principal) {
      const [i, d] = plusProche(q, e.pts);
      if (d > tol || i < de || i > a) { finir(); continue; }
      suite.push(i);
    }
    finir();
  }
  if (couvreMax < 0.3 || compte < 6 || total < 0.2) return 0;
  return Math.max(-1, Math.min(1, avance / total));
}

/** Longueur d'une suite de points. */
export function longueurDe(pts: Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}
/** Le plus long morceau non couvert d'un trait (en unités), en faisant le tour pour un trait fermé. */
function plusLongTrou(couvert: boolean[], ferme: boolean): number {
  const n = couvert.length;
  if (!n) return 0;
  if (couvert.every((c) => !c)) return (n - 1) * 1.5;
  let best = 0, run = 0;
  const tours = ferme ? 2 : 1; // un trait fermé : on parcourt deux fois pour joindre la fin et le début
  for (let k = 0; k < n * tours; k++) {
    if (!couvert[k % n]) { run++; best = Math.max(best, Math.min(run, n)); } else run = 0;
  }
  return best * 1.5;
}
/**
 * Le sens d'un trait d'après les bouts du trait d'encre qui le suit le plus : son début près du début du modèle et sa
 * fin près de sa fin. Pour la cursive, où un trait repasse sur lui-même (le pont du n, la tige du a) et où suivre
 * l'avancée le long du trait serait ambigu. 1 : dans le sens du modèle, -1 : à l'envers, 0 : on ne sait pas.
 */
export function sensParBouts(p: Prim, traits: Pt[][], tol: number): number {
  const e = echantillon(p);
  if (e.point || e.pts.length < 3 || !traits.length) return 0;
  let principal: Pt[] | null = null, couvre = 0;
  for (const t of traits) {
    if (t.length < 2) continue;
    const enc = encreDe(t);
    const c = e.pts.filter((q) => proche(q, enc, tol * RAYONS.COUVRE)).length / e.pts.length;
    if (c > couvre) { couvre = c; principal = t; }
  }
  if (!principal || couvre < 0.3) return 0;
  const a = e.pts[0], b = e.pts[e.pts.length - 1], u = principal[0], v = principal[principal.length - 1];
  const d = (p1: Pt, p2: Pt) => Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
  const droit = d(u, a) + d(v, b), envers = d(u, b) + d(v, a);
  if (Math.abs(droit - envers) < tol) return 0;
  return droit < envers ? 1 : -1;
}

/** Aire signée d'une suite de points refermée (formule du lacet) : son signe dit le sens de rotation. */
function aireSignee(pts: Pt[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
/**
 * En cursive, les traits ronds (le rond ou la boucle fait l'essentiel de leur forme : o, a, d, e, l…) tournés dans
 * l'autre sens que le modèle. Les bouts de l'encre ne le disent pas : un o qui part bien à 2 heures mais tourne vers la
 * droite finit au même endroit. Chaque point de l'encre va au trait du modèle le plus proche (à 1,35 × la tolérance au
 * plus) : dans un mot écrit d'un seul trait, chaque lettre retrouve ainsi sa part de l'encre. Pour chaque trait rond, on
 * compare le sens de rotation (le signe de l'aire) de sa part de l'encre, dans le trait d'encre qui lui en donne le
 * plus, à celui du modèle.
 */
const cacheRepasse = new WeakMap<Prim, boolean[]>();
/** Les points d'un trait par où il repasse (à moins de 2,5 unités d'un autre de ses points, à plus de 15 unités de là le
 *  long du trait). */
function repasses(p: Prim): boolean[] {
  const deja = cacheRepasse.get(p);
  if (deja) return deja;
  const pts = echantillon(p).pts;
  const r = pts.map((q, j) => pts.some((o, k) => Math.abs(k - j) > 10 && Math.hypot(q[0] - o[0], q[1] - o[1]) < 2.5));
  cacheRepasse.set(p, r);
  return r;
}
/**
 * L'alignement d'un trait d'encre sur le modèle (déformation temporelle dynamique, début et fin libres sur le modèle) :
 * pour chaque point de l'encre, l'indice du point du modèle qui lui répond, en avançant toujours dans le même sens.
 * Dans un mot écrit d'un seul trait, chaque lettre retrouve ainsi sa part de l'encre, même quand deux lettres voisines se
 * frôlent (la droite du o et le rond du d).
 */
function aligner(encre: Pt[], modele: Pt[]): number[] {
  const n = encre.length, m = modele.length;
  const D = new Float64Array(n * m), P = new Uint8Array(n * m);
  const d = (i: number, j: number) => Math.hypot(encre[i][0] - modele[j][0], encre[i][1] - modele[j][1]);
  for (let j = 0; j < m; j++) D[j] = d(0, j); // début libre sur le modèle
  for (let i = 1; i < n; i++) {
    const r = i * m, h = (i - 1) * m;
    D[r] = D[h] + d(i, 0); P[r] = 1;
    for (let j = 1; j < m; j++) {
      const diag = D[h + j - 1], haut = D[h + j], gauche = D[r + j - 1];
      let best = diag, from = 0;
      if (haut < best) { best = haut; from = 1; }
      if (gauche < best) { best = gauche; from = 2; }
      D[r + j] = best + d(i, j); P[r + j] = from;
    }
  }
  let j = 0;
  for (let k = 1; k < m; k++) if (D[(n - 1) * m + k] < D[(n - 1) * m + j]) j = k; // fin libre
  const map = new Array<number>(n);
  for (let i = n - 1; i >= 0;) {
    map[i] = j;
    const from = P[i * m + j];
    if (i === 0) break;
    if (from === 0) { i--; j--; } else if (from === 1) i--; else j--;
  }
  return map;
}
/**
 * Les parts de l'encre de chaque trait du modèle, en cursive : chaque trait d'encre est aligné sur le modèle mis bout à
 * bout (`aligner`) ; la part d'un trait du modèle est la suite des points d'encre alignés sur lui (dans l'ordre de
 * l'encre). Pour chaque trait d'encre, une part par trait du modèle (vide s'il ne le touche pas).
 */
export function partsDeLEncre(g: Glyphe, traits: Pt[][]): Pt[][][] {
  const ech = g.prims.map(echantillon);
  const modele: Pt[] = [], qui: number[] = [];
  ech.forEach((e, i) => { if (!e.point) e.pts.forEach((q) => { modele.push(q); qui.push(i); }); });
  return traits.map((t) => {
    const parts: Pt[][] = ech.map(() => []);
    if (t.length < 2 || longueurDe(t) < 6 || !modele.length) return parts;
    const enc = resamplePolyline(t, 1.5);
    const map = aligner(enc, modele);
    enc.forEach((q, k) => parts[qui[map[k]]].push(q));
    return parts;
  });
}
/** Le coût moyen de l'alignement d'une suite de points sur un trait du modèle (début et fin libres). */
function coutAlignement(encre: Pt[], modele: Pt[]): number {
  const n = encre.length, m = modele.length;
  let prev = new Float64Array(m), cur = new Float64Array(m);
  const d = (i: number, j: number) => Math.hypot(encre[i][0] - modele[j][0], encre[i][1] - modele[j][1]);
  for (let j = 0; j < m; j++) prev[j] = d(0, j);
  for (let i = 1; i < n; i++) {
    cur[0] = prev[0] + d(i, 0);
    for (let j = 1; j < m; j++) cur[j] = Math.min(prev[j - 1], prev[j], cur[j - 1]) + d(i, j);
    [prev, cur] = [cur, prev];
  }
  let best = Infinity;
  for (let j = 0; j < m; j++) best = Math.min(best, prev[j]);
  return best / n;
}
/**
 * Le sens d'un trait cursif, morceau par morceau : chaque morceau d'encre posé sur lui (sa part, dans chaque trait
 * d'encre) s'aligne mieux sur le modèle dans un sens que dans l'autre. Les morceaux votent, selon ce qu'ils couvrent du
 * modèle : une lettre faite en trois morceaux dans le bon sens est dans le bon sens, même si le plus long est celui du
 * milieu ; un morceau sur une partie repassée (la tige du t) ne sait pas et ne vote pas. 1, -1 ou 0 (on ne sait pas).
 */
export function sensParMorceaux(p: Prim, parts: Pt[][], tol: number): number {
  const e = echantillon(p);
  if (e.point || e.pts.length < 3) return 0;
  let vote = 0, poids = 0;
  for (const part of parts) {
    if (part.length < 4) continue;
    const couvre = e.pts.filter((q) => proche(q, part, tol * RAYONS.COUVRE)).length;
    if (couvre < 4) continue;
    const avant = coutAlignement(part, e.pts), arriere = coutAlignement(part.slice().reverse(), e.pts);
    poids += couvre;
    if (avant < arriere * 0.85) vote += couvre; else if (arriere < avant * 0.85) vote -= couvre;
  }
  if (!poids || Math.abs(vote) < 0.3 * poids) return 0;
  return vote > 0 ? 1 : -1;
}
/**
 * En cursive, les traits ronds (le rond ou la boucle fait l'essentiel de leur forme : o, a, d, e, l…) tournés dans
 * l'autre sens que le modèle. Les bouts de l'encre ne le disent pas : un o qui part bien à 2 heures mais tourne vers la
 * droite finit au même endroit. Pour chaque trait rond, on compare le sens de rotation (le signe de l'aire) de sa plus
 * grande part d'encre (`partsDeLEncre`), sans ses morceaux repassés ni ce qui s'écarte du tracé, à celui du modèle.
 */
export function rondsAEnvers(g: Glyphe, traits: Pt[][], tol: number, parts = partsDeLEncre(g, traits)): boolean[] {
  const ech = g.prims.map(echantillon);
  // les morceaux repassés (la tige du d, du a ; les jambages du n) ne tournent pas : on les laisse de côté, au modèle
  // comme à l'encre (deux passages qui s'écartent un peu feraient une fine boucle qui fausserait le sens)
  const repasse = g.prims.map(repasses);
  const aires = ech.map((e, i) => {
    if (e.point || e.pts.length < 6) return 0;
    const garde = e.pts.filter((_, j) => !repasse[i][j]);
    if (garde.length < 6) return 0;
    const am = aireSignee(garde);
    const xs = garde.map((q) => q[0]), ys = garde.map((q) => q[1]);
    const boite = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    return boite && Math.abs(am) >= ROND_CURSIF.AIRE * boite ? am : 0;
  });
  return aires.map((am, i) => {
    if (!am) return false;
    // la part de ce trait, dans le trait d'encre qui lui en donne le plus, sans repasses ni écarts (un rond tourné à
    // l'envers s'aligne mal, point à point, mais reste sur le rond)
    let part: Pt[] = [];
    for (const pt of parts) {
      const garde = pt[i].filter((q) => { const [j, dist] = plusProche(q, ech[i].pts); return !repasse[i][j] && dist <= tol * RAYONS.SUR; });
      if (garde.length > part.length) part = garde;
    }
    const utile = ech[i].pts.filter((_, j) => !repasse[i][j]).length; // points du modèle sans ses repasses (tous les 1,5)
    if (part.length < Math.max(6, 0.5 * utile)) return false;
    const ai = aireSignee(part);
    return Math.sign(ai) !== Math.sign(am) && Math.abs(ai) >= ROND_CURSIF.ENVERS * Math.abs(am);
  });
}
/** Un trait est rond quand son aire fait au moins AIRE de sa boîte ; il tourne à l'envers quand l'encre tourne dans
 *  l'autre sens avec au moins ENVERS de l'aire du modèle (un rond aplati ne dit rien). */
export const ROND_CURSIF = { AIRE: 0.2, ENVERS: 0.3 } as const;

/**
 * Note un tracé : `traits` est l'encre de l'enfant (un tableau de points par trait levé), `tol` la tolérance (en unités du
 * repère), `need` la part de chaque trait à couvrir. Comme pour les dessins pas à pas : couverture mesurée un peu plus
 * serrée, précision un peu plus large (on ne reproche pas un trait un peu à côté). Un toucher ne valide qu'un point (le
 * tréma) ; un trait du modèle est fait quand il est couvert à `need`, sans morceau oublié (TROU) et suivi par un trait
 * d'encre sur SUIVI_MIN au moins.
 */
export function noter(g: Glyphe, traits: Pt[][], tol: number, need: number): NoteTrace {
  const ech = g.prims.map(echantillon);
  const longs = traits.filter((t) => longueurDe(t) >= TOUCHER).map(encreDe);
  const encre = traits.flatMap(encreDe);
  const encreLongue = longs.flat();
  // un point se fait d'un toucher ou d'un petit trait, pas de l'encre d'un trait qui passe à côté
  const encrePoints = traits.filter((t) => longueurDe(t) < POINT.TRAIT_MAX).flatMap(encreDe);
  const rc = tol * RAYONS.COUVRE;
  const couvertures = ech.map((e) => e.pts.map((q) => (e.point ? proche(q, encrePoints, tol * POINT.RAYON) : proche(q, encreLongue, rc))));
  const rappel = couvertures.map((c) => (c.length ? c.filter(Boolean).length / c.length : 0));
  const trou = ech.map((e, i) => (e.point ? 0 : plusLongTrou(couvertures[i], e.ferme)));
  // Un trait à coins se note morceau par morceau : chacun assez couvert, sans grand trou, suivi par un trait d'encre (lever le
  // doigt à chaque coin est juste). La cursive, elle, se fait sans lever le doigt, et un trait fermé n'a ni début ni fin : on
  // les note d'un bloc.
  const note1 = (i: number, a: number, b: number, longueur: number, besoin: number) => {
    const c = couvertures[i].slice(a, b + 1), pts = ech[i].pts.slice(a, b + 1);
    const suivi = Math.max(0, ...longs.map((t) => pts.filter((q) => proche(q, t, rc)).length / Math.max(1, pts.length)));
    const couvert = c.filter(Boolean).length / Math.max(1, c.length) >= besoin && plusLongTrou(c, ech[i].ferme) <= Math.max(TROU.MIN, Math.min(g.cursive ? Infinity : TROU.MAX, TROU.PART * longueur));
    return { suivi, couvert, ok: couvert && suivi >= SUIVI_MIN };
  };
  const notes = ech.map((e, i) => (e.point ? [{ suivi: 1, couvert: rappel[i] > 0, ok: rappel[i] > 0 }]
    : g.cursive || e.ferme ? [note1(i, 0, e.pts.length - 1, e.longueur, e.ferme ? Math.max(need, NEED_FERME) : need)]
    : e.morceaux.map(([a, b]) => note1(i, a, b, (b - a) * 1.5, need))));
  const suivi = notes.map((l) => Math.min(...l.map((x) => x.suivi)));
  const tout = ech.flatMap((e) => e.pts);
  const precision = encre.length ? encre.filter((q) => proche(q, tout, tol * RAYONS.SUR)).length / encre.length : 0;
  // (en cursive aussi, chaque morceau entre deux coins doit être couvert)
  const couverts = ech.map((e, i) => notes[i].every((x) => x.couvert) && (e.point || rappel[i] >= need) && (!g.cursive || e.morceaux.every(([a, b]) => {
    const c = couvertures[i].slice(a, b + 1);
    return c.filter(Boolean).length / Math.max(1, c.length) >= need;
  })));
  const morceaux = notes.map((l) => l.map((x) => x.ok));
  const faits = ech.map((_, i) => morceaux[i].every(Boolean) && couverts[i]);
  // cursive : le sens se lit morceau par morceau, et la rotation des ronds, sur l'encre alignée sur le modèle ; ces
  // contrôles coûtent (un alignement par trait d'encre) : seulement quand tous les traits sont faits (avant, le sens
  // approché par les bouts de l'encre suffit à la page d'essai)
  let tourne: boolean[] | undefined, sens: number[];
  if (g.cursive && faits.every(Boolean)) {
    const parts = partsDeLEncre(g, traits);
    const ronds = rondsAEnvers(g, traits, tol, parts);
    // un rond qui tourne dans l'autre sens alors que l'enfant est parti du bon bout (le point vert) : « tourne » ; parti
    // de l'autre bout, la lettre est faite à l'envers
    const departBon = ech.map((e, i) => {
      const premier = parts.map((pt) => pt[i]).find((x) => x.length >= 4)?.[0];
      if (!premier || e.point) return true;
      const a = e.pts[0], b = e.pts[e.pts.length - 1];
      return Math.hypot(premier[0] - a[0], premier[1] - a[1]) <= Math.hypot(premier[0] - b[0], premier[1] - b[1]);
    });
    tourne = ronds.map((r, i) => r && departBon[i]);
    sens = g.prims.map((p, i) => (ronds[i] ? -1 : sensParMorceaux(p, parts.map((pt) => pt[i]), tol)));
  } else sens = g.prims.map((p) => (g.cursive ? sensParBouts(p, traits, tol) : sensSur(p, traits, tol)));
  // le gribouillis se juge trait d'encre par trait d'encre : repasser sur un trait déjà fait n'en est pas un
  const surplus = Math.max(0, ...longs.map((t) => longueurDe(t) / Math.max(6, tout.filter((q) => proche(q, t, rc)).length * 1.5)));
  // l'encre (rééchantillonnée tous les 1) qui sort du modèle, trait d'encre par trait d'encre
  const hors = Math.max(0, ...longs.map((t) => t.filter((q) => !proche(q, tout, tol * RAYONS.SUR)).length));
  return { rappel, trou, suivi, couverts, morceaux, precision, sens, faits, surplus, hors, ...(tourne ? { tourne } : {}) };
}
/** Tout le modèle est à l'encre, mais des traits ont été faits en petits bouts, le doigt levé en chemin. */
export const enPetitsBouts = (n: NoteTrace) => n.couverts.every(Boolean) && !n.faits.every(Boolean);
/** Le tracé est réussi : chaque trait fait, l'encre posée sur le modèle, sans gribouillis. */
export const reussi = (n: NoteTrace, precisionMin = PRECISION_MIN) => n.faits.every(Boolean) && raison(n, precisionMin) === null;
/**
 * Pour chaque trait du modèle, le rang du premier trait d'encre qui l'a commencé (-1 : jamais commencé) :
 * - une lettre, d'un trait d'encre qui la longe (à 1,35 × la tolérance) sur au moins 30 % de sa longueur : une lettre
 *   écrite un peu à côté, puis reprise, compte dès son premier passage ; la barre qui croise la tige ne la commence pas ;
 * - un point, d'un toucher posé dessus ;
 * - une barre ou un accent, d'un trait d'encre fait pour lui : la moitié au moins de son encre est plus près de lui que
 *   de tout autre trait du modèle (la tige du t qui croise la barre, le début du t qui monte près d'elle, la boucle du l
 *   qui passe près de l'accent ne le commencent pas), et elle le longe sur 30 % au moins.
 */
export function datesDesTraits(g: Glyphe, traits: Pt[][], tol: number): number[] {
  const ech = g.prims.map(echantillon);
  const encres = traits.map(encreDe); // un point par unité de longueur
  // pour chaque point de l'encre, le trait du modèle le plus proche (les barres et accents seulement en ont besoin)
  const proches = g.apres?.some(Boolean) ? encres.map((enc) => enc.map((q) => {
    let best = -1, bd = Infinity;
    ech.forEach((e, i) => { const d = plusProche(q, e.pts)[1]; if (d < bd) { bd = d; best = i; } });
    return best;
  })) : [];
  return g.prims.map((p, i) => {
    const e = ech[i];
    for (let k = 0; k < traits.length; k++) {
      const enc = encres[k];
      const longe = () => enc.filter((q) => proche(q, e.pts, tol * RAYONS.SUR)).length >= 0.3 * e.longueur;
      if (e.point ? longueurDe(traits[k]) < POINT.TRAIT_MAX && enc.some((q) => proche(q, e.pts, tol * POINT.RAYON))
        : g.apres?.[i] ? proches[k].filter((j) => j === i).length >= 0.5 * enc.length && longe()
        : longe()) return k;
    }
    return -1;
  });
}
/**
 * L'ordre en cursive (Éduscol, « la forme des lettres ») : les points, barres et accents se font après l'écriture du mot
 * entier. Un de ces traits commencé avant qu'une lettre du mot soit commencée : l'ordre n'est pas respecté. L'ordre des
 * lettres entre elles est libre : l'enfant peut reprendre une lettre oubliée, même après le point.
 */
export function ordreCursiveFaux(g: Glyphe, traits: Pt[][], tol: number): boolean {
  const apres = g.apres;
  if (!apres?.some(Boolean)) return false;
  const dates = datesDesTraits(g, traits, tol);
  const lettres = dates.filter((_, i) => !apres[i]);
  if (lettres.some((d) => d < 0)) return false; // une lettre jamais commencée : elle n'est pas faite, rien à dire de l'ordre
  const derniere = Math.max(...lettres);
  return dates.some((d, i) => apres[i] && d >= 0 && d < derniere);
}
/**
 * En cursive, le sens compte (D26) : un trait fait à l'envers et le tracé n'est pas réussi (« envers »), un rond qui
 * tourne dans l'autre sens non plus (« rond » : l'enfant est bien parti du point vert) ; un point, une barre ou un
 * accent fait avant la fin du mot non plus (« ordre », d'après Éduscol).
 */
export function raisonCursive(n: NoteTrace, g: Glyphe, traits: Pt[][], tol: number, precisionMin = PRECISION_MIN): "envers" | "rond" | "ordre" | "gribouillis" | "a-cote" | "en-trop" | null {
  if (!n.faits.every(Boolean)) return null;
  const envers = n.sens.map((x, i) => (x < 0 ? i : -1)).filter((i) => i >= 0);
  if (envers.length) return envers.every((i) => n.tourne?.[i]) ? "rond" : "envers";
  if (ordreCursiveFaux(g, traits, tol)) return "ordre";
  return raison(n, precisionMin);
}
export const reussiCursive = (n: NoteTrace, g: Glyphe, traits: Pt[][], tol: number, precisionMin = PRECISION_MIN) => n.faits.every(Boolean) && raisonCursive(n, g, traits, tol, precisionMin) === null;
/** Part d'un trait d'encre posée sur le modèle : sous ce seuil, le trait est trop loin (il s'efface doucement). */
export function precisionTrait(g: Glyphe, trait: Pt[], tol: number): number {
  const encre = encreDe(trait);
  const tout = g.prims.flatMap((p) => echantillon(p).pts);
  return encre.length ? encre.filter((q) => proche(q, tout, tol * RAYONS.SUR)).length / encre.length : 0;
}
/** Distance d'un point au trait le plus proche parmi ceux donnés (pour reconnaître un doigt posé sur le modèle). */
export function distanceAuModele(g: Glyphe, p: Pt, seulement?: number[]): number {
  let best = Infinity;
  g.prims.forEach((pr, i) => { if (seulement && !seulement.includes(i)) return; best = Math.min(best, plusProche(p, echantillon(pr).pts)[1]); });
  return best;
}

// ---------- Écrire sans modèle (reconnaître un chiffre) ----------
/** Ramène des points dans un cadre commun : la plus grande dimension à 76, centrés (la forme seule compte). */
function normaliser(pts: Pt[]): Pt[] {
  if (!pts.length) return pts;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const k = 76 / Math.max(x1 - x0, y1 - y0, 1e-6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return pts.map(([x, y]) => [50 + (x - cx) * k, 50 + (y - cy) * k]);
}
/** Distance moyenne (dans les deux sens) entre deux nuages de points normalisés. */
function chanfrein(a: Pt[], b: Pt[]): number {
  const moy = (p: Pt[], q: Pt[]) => p.reduce((s, x) => s + plusProche(x, q)[1], 0) / Math.max(1, p.length);
  return (moy(a, b) + moy(b, a)) / 2;
}
/** Classe les candidats du plus ressemblant au moins ressemblant à l'encre (distance moyenne, en unités du repère). */
export function reconnaitre(traits: Pt[][], candidats: Glyphe[]): { id: string; distance: number }[] {
  const encre = normaliser(traits.flatMap(encreDe));
  return candidats
    .map((g) => ({ id: g.id, distance: chanfrein(encre, normaliser(g.prims.flatMap((p) => echantillon(p).pts))) }))
    .sort((x, y) => x.distance - y.distance);
}
/** Ramène des points dans un carré commun, en étirant chaque dimension (la forme sans ses proportions) ; une forme très
 *  étroite (un 1) n'est pas étirée plus de quatre fois. */
function normaliserCarre(pts: Pt[]): Pt[] {
  if (!pts.length) return pts;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const w = Math.max(x1 - x0, 1e-6), hh = Math.max(y1 - y0, 1e-6), m = Math.max(w, hh);
  const kx = 76 / Math.max(w, m / 4), ky = 76 / Math.max(hh, m / 4), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return pts.map(([x, y]) => [50 + (x - cx) * kx, 50 + (y - cy) * ky]);
}
// Les façons d'écrire un chiffre que l'enfant peut voir ailleurs : le 1 en simple barre ou avec un socle, le 7 barré,
// le 4 fermé, le 9 à tige droite. Elles comptent pour le même chiffre.
const VARIANTES_CHIFFRES: Record<string, string[][]> = {
  "1": [["M56 12 L56 88"], ["M34 32 L56 12 L56 88", "M38 88 L74 88"]],
  "7": [["M28 12 L72 12 L42 88", "M40 52 L66 52"]],
  "4": [["M62 88 L62 12 L24 64 L78 64"]],
  "9": [["M70 36 C70 22 60 12 48 12 C34 12 26 22 26 34 C26 48 36 56 48 56 C60 56 70 48 70 36 L70 88"]],
  "0": [["M50 12 C40 12 34 30 34 50 C34 70 40 88 50 88 C60 88 66 70 66 50 C66 30 60 12 50 12"]],
};
let MODELES_CHIFFRES: { chiffre: string; uni: Pt[]; carre: Pt[] }[] | null = null;
// Chaque forme, droite et penchée (environ 11° d'un côté et de l'autre) : un 1 penché reste un 1, pas un 7.
const PENTES = [0, 0.2, -0.2];
function modelesChiffres() {
  if (MODELES_CHIFFRES) return MODELES_CHIFFRES;
  const pts = (ds: string[]) => ds.flatMap((d) => echantillon({ t: "path", d }).pts);
  const out: { chiffre: string; uni: Pt[]; carre: Pt[] }[] = [];
  for (const c of LISTE_CHIFFRES) {
    const formes = [glyphe(c)!.prims.flatMap((p) => echantillon(p).pts), ...(VARIANTES_CHIFFRES[c] ?? []).map(pts)];
    for (const f of formes) for (const k of PENTES) {
      const penchee = f.map(([x, y]) => [x - k * (y - 50), y] as Pt);
      out.push({ chiffre: c, uni: normaliser(penchee), carre: normaliserCarre(penchee) });
    }
  }
  return (MODELES_CHIFFRES = out);
}
/** Un petit trait isolé (une tache, un doigt posé par mégarde) ne fait pas partie du chiffre : moins de TACHE unités,
 *  ou moins de TACHE_LOIN unités et à plus de 12 unités du plus long trait d'encre. */
const TACHE = 6, TACHE_LOIN = 18;
function sansTaches(traits: Pt[][]): Pt[][] {
  const t = traits.filter((x) => x.length > 1 && longueurDe(x) >= TACHE);
  if (t.length < 2) return t;
  const plusLong = t.reduce((a, b) => (longueurDe(b) > longueurDe(a) ? b : a));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of plusLong) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const loin = (x: Pt[]) => x.every(([x2, y2]) => x2 < x0 - 12 || x2 > x1 + 12 || y2 < y0 - 12 || y2 > y1 + 12);
  return t.filter((x) => x === plusLong || longueurDe(x) >= TACHE_LOIN || !loin(x));
}
/**
 * Lit un chiffre écrit sans modèle (niveau 4 des chiffres de Basile) : on compare l'encre à chaque chiffre et à ses
 * variantes, une fois avec ses proportions et une fois étirée dans un carré (un 0 étroit reste un 0), et on garde la
 * meilleure façon d'écrire chaque chiffre. `ecart` : l'avance du premier sur le deuxième (plus elle est grande, plus la
 * lecture est sûre). Une encre très étroite et haute ne peut être qu'un 1.
 */
export function lireChiffre(traits: Pt[][], parmi: readonly string[] = LISTE_CHIFFRES): { chiffre: string; distance: number; ecart: number; distances: Record<string, number> } | null {
  const brute = sansTaches(traits).flatMap(encreDe);
  if (brute.length < 4) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of brute) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const w = x1 - x0, hh = y1 - y0;
  if (hh < 8) return null; // un point, un trait couché : ce n'est pas un chiffre
  const uni = normaliser(brute), carre = normaliserCarre(brute);
  const meilleurs = new Map<string, number>();
  for (const m of modelesChiffres()) {
    if (!parmi.includes(m.chiffre)) continue;
    const d = 0.5 * chanfrein(uni, m.uni) + 0.5 * chanfrein(carre, m.carre);
    if (d < (meilleurs.get(m.chiffre) ?? Infinity)) meilleurs.set(m.chiffre, d);
  }
  const tries = [...meilleurs.entries()].sort((a, b) => a[1] - b[1]);
  if (!tries.length) return null;
  const distances = Object.fromEntries(tries);
  if (w < hh * 0.22 && parmi.includes("1")) return { chiffre: "1", distance: meilleurs.get("1") ?? tries[0][1], ecart: 99, distances };
  return { chiffre: tries[0][0], distance: tries[0][1], ecart: (tries[1]?.[1] ?? 99) - tries[0][1], distances };
}
/** Longueur d'encre rapportée à sa hauteur (un gribouillis est bien plus long que le chiffre qu'il couvre). */
function longueurRapportee(traits: Pt[][]): number {
  let L = 0, y0 = Infinity, y1 = -Infinity;
  for (const t of traits) t.forEach((q, i) => {
    if (i) L += Math.hypot(q[0] - t[i - 1][0], q[1] - t[i - 1][1]);
    y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
  });
  return L / Math.max(1, y1 - y0);
}
/**
 * Seuils de la lecture d'un chiffre écrit sans modèle [hypothèse : réglés sur des tracés simulés, à revoir sur de
 * vrais tracés]. Le chiffre attendu est accepté s'il est lu, ou s'il est presque aussi proche que le chiffre lu
 * (ECART) sans être loin de l'encre (PLAFOND) ; l'encre ne doit pas être bien plus longue que le chiffre (LONGUEUR,
 * ou LONGUEUR_LU quand c'est bien lui qui est lu : un chiffre repassé reste juste). SUR : l'avance qui fait dire que
 * l'enfant a écrit un autre chiffre (il a sans doute mal compté).
 */
export const LECTURE = { ECART: 0.5, PLAFOND: 7, LONGUEUR: 1.8, LONGUEUR_LU: 2.6, SUR: 1.5 } as const;
/** Le chiffre écrit est-il le bon ? « vide » : rien d'écrit (ou trop petit) ; « autre » : un autre chiffre, bien
 *  lisible ; « illisible » : ni l'un ni l'autre. */
export function verifierChiffre(traits: Pt[][], attendu: string): "juste" | "autre" | "illisible" | "vide" {
  const utiles = sansTaches(traits);
  const lu = lireChiffre(utiles);
  const modele = glyphe(attendu);
  if (!lu || !modele) return "vide";
  const d = lu.distances[attendu] ?? Infinity;
  const longueur = longueurRapportee(utiles) / longueurRapportee(modele.prims.map((p) => echantillon(p).pts));
  if (lu.chiffre === attendu && longueur <= LECTURE.LONGUEUR_LU && d <= LECTURE.PLAFOND + 2) return "juste";
  if (d - lu.distance <= LECTURE.ECART && d <= LECTURE.PLAFOND && longueur <= LECTURE.LONGUEUR) return "juste";
  return lu.chiffre !== attendu && lu.ecart >= LECTURE.SUR && lu.distance <= LECTURE.PLAFOND ? "autre" : "illisible";
}
