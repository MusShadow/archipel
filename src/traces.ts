// Les lettres et les chiffres à tracer au doigt (livraison 6, lot 1) : le modèle de chaque caractère (ses traits, dans
// l'ordre, chacun dans son sens), et la correction d'un tracé (rappel, précision, sens, ordre). Module pur, sans DOM.
//
// Repère : un carré de 0 à 100 ; un caractère va de y = 12 (haut) à y = 88 (bas), les accents au-dessus, la cédille
// en dessous. Chaque trait est un chemin (commandes absolues M, L, Q, C) parcouru dans le sens où on le trace ; un point
// (le tréma) se valide d'un simple toucher.
// Capitales (Éduscol, « la forme des lettres ») : pas de sens imposé, des traits tracés de haut en bas ; les ronds
// partent du haut et tournent vers la gauche (le C et le G partent en haut à droite). Exceptions : le petit trait du 1
// monte, le côté droit du U remonte, l'accent circonflexe monte puis descend. Chiffres : le 1 avec son petit trait, le 7
// sans barre (D27). Le sens est montré pour les capitales et les chiffres, sans être exigé (D26) ; il sera compté pour
// la cursive.
import { primPolylines, resamplePolyline, type Prim, type Pt } from "./drawings";

export interface Glyphe {
  id: string; prims: Prim[];
  /** écriture cursive : le sens et l'ordre des traits comptent (D26) */
  cursive?: boolean;
  /** lignes d'écriture à montrer (y du repère), pour la cursive */
  lignes?: { y: number; type: "boucle" | "corps" | "ligne" | "jambage" }[];
  /** tolérance conseillée pour ce caractère (la cursive, plus petite, en demande une plus serrée) */
  tol?: number;
  /** cursive : hauteur du corps des lettres, en unités du repère (l'épaisseur du dessin s'y règle) */
  corps?: number;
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
  K: [P("M30 12 L30 88"), P("M70 12 L30 54"), P("M42 45 L72 88")],
  L: [P("M34 12 L34 88"), P("M34 88 L70 88")],
  M: [P("M22 12 L22 88"), P("M22 12 L50 62"), P("M78 12 L50 62"), P("M78 12 L78 88")],
  N: [P("M28 12 L28 88"), P("M28 12 L72 88"), P("M72 12 L72 88")],
  O: [P(ROND)],
  P: [P("M32 12 L32 88"), P("M32 12 C52 12 70 16 70 32 C70 48 52 52 32 52")],
  Q: [P(ROND), P("M56 68 L78 90")],
  R: [P("M32 12 L32 88"), P("M32 12 C52 12 70 16 70 32 C70 48 52 52 32 52"), P("M46 52 L72 88")],
  S: [P("M71 24 C66 16 58 12 49 12 C36 12 28 19 28 30 C28 42 38 46 50 50 C64 54 73 59 73 70 C73 82 63 88 50 88 C39 88 30 84 26 76")],
  T: [P("M50 12 L50 88"), P("M26 12 L74 12")],
  U: [P("M28 12 L28 62 C28 78 37 88 50 88 C63 88 72 78 72 62 L72 12")],
  V: [P("M24 12 L50 88"), P("M76 12 L50 88")],
  W: [P("M14 12 L31 88"), P("M50 12 L31 88"), P("M50 12 L69 88"), P("M86 12 L69 88")],
  X: [P("M26 12 L74 88"), P("M74 12 L26 88")],
  Y: [P("M26 12 L50 50"), P("M74 12 L50 50"), P("M50 50 L50 88")],
  Z: [P("M28 12 L72 12"), P("M72 12 L28 88"), P("M28 88 L72 88")],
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
/** Début du trait, et direction au départ (pour la flèche et le point vert). */
export function depart(p: Prim): { pt: Pt; dir: Pt } {
  const { pts } = echantillon(p);
  const a = pts[0], b = pts[Math.min(pts.length - 1, 3)] ?? a;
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

// ---------- Correction ----------
// Les rayons, en part de la tolérance `tol` (unités du repère) : un point du modèle est couvert si l'encre passe à
// moins de COUVRE × tol (7,2 unités à la tolérance 9 ; le corps pâle de la lettre fait 6 unités de chaque côté) ;
// l'encre est « sur le modèle » à moins de SUR × tol (12,15 unités à la tolérance 9).
export const RAYONS = { COUVRE: 0.8, SUR: 1.35 } as const;
/** Un trait d'encre plus court (en unités) est un toucher : il ne valide qu'un point (le tréma), pas un trait. */
export const TOUCHER = 4;
/** Le plus long morceau d'un trait laissé sans encre : au plus 15 % de sa longueur (6 unités au moins). */
export const TROU = { PART: 0.15, MIN: 6 } as const;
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
  /** pour chaque trait, la plus grande part couverte par un seul trait d'encre (0 à 1) */
  suivi: number[];
  /** part de l'encre posée sur le modèle (0 à 1) */
  precision: number;
  /** pour chaque trait : 1 dans le bon sens, -1 à l'envers, 0 si on ne sait pas (pas assez d'encre dessus) */
  sens: number[];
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
 * suivant. 1 : dans le sens du modèle, -1 : à l'envers, 0 : on ne sait pas.
 */
export function sensSur(p: Prim, traits: Pt[][], tol: number): number {
  const e = echantillon(p);
  if (e.point || e.pts.length < 3 || !traits.length) return 0;
  const n = e.pts.length - 1;
  // le trait d'encre principal de ce trait du modèle
  let principal: Pt[] | null = null, couvre = 0;
  for (const t of traits) {
    const enc = encreDe(t);
    const c = e.pts.filter((q) => proche(q, enc, tol * 0.8)).length / e.pts.length;
    if (c > couvre) { couvre = c; principal = enc; }
  }
  if (!principal || couvre < 0.3) return 0;
  let avance = 0, total = 0, compte = 0;
  // les suites de points d'encre posés sur ce trait, l'une après l'autre
  let suite: number[] = [];
  const finir = () => {
    let a = 0, tt = 0;
    for (let k = 1; k < suite.length; k++) {
      let du = (suite[k] - suite[k - 1]) / n;
      if (e.ferme) { if (du > 0.5) du -= 1; else if (du < -0.5) du += 1; }
      // un saut trop grand (l'encre passe d'une branche à l'autre, au croisement du 8) ne compte pas
      if (Math.abs(du) < 0.12) { a += du; tt += Math.abs(du); }
    }
    // une suite qui ne fait que toucher un bout du trait ne compte pas
    if (tt >= 0.2) { avance += a; total += tt; compte += suite.length; }
    suite = [];
  };
  for (const q of principal) {
    const [i, d] = plusProche(q, e.pts);
    if (d > tol) { finir(); continue; }
    suite.push(i);
  }
  finir();
  if (compte < 6 || total < 0.2) return 0;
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
  const suivi = ech.map((e) => (e.point ? 1 : Math.max(0, ...longs.map((t) => e.pts.filter((q) => proche(q, t, rc)).length / Math.max(1, e.pts.length)))));
  const tout = ech.flatMap((e) => e.pts);
  const precision = encre.length ? encre.filter((q) => proche(q, tout, tol * RAYONS.SUR)).length / encre.length : 0;
  const sens = g.prims.map((p) => (g.cursive ? sensParBouts(p, traits, tol) : sensSur(p, traits, tol)));
  // le gribouillis se juge trait d'encre par trait d'encre : repasser sur un trait déjà fait n'en est pas un
  const surplus = Math.max(0, ...longs.map((t) => longueurDe(t) / Math.max(6, tout.filter((q) => proche(q, t, rc)).length * 1.5)));
  // l'encre (rééchantillonnée tous les 1) qui sort du modèle, trait d'encre par trait d'encre
  const hors = Math.max(0, ...longs.map((t) => t.filter((q) => !proche(q, tout, tol * RAYONS.SUR)).length));
  // chaque morceau d'un trait (entre deux coins) doit être couvert : le 1 sans son petit trait ne passe pas
  const morceauxOk = ech.map((e, i) => e.morceaux.every(([a, b]) => {
    const c = couvertures[i].slice(a, b + 1);
    return c.filter(Boolean).length / Math.max(1, c.length) >= need;
  }));
  const faits = ech.map((e, i) => (e.point ? rappel[i] > 0
    : rappel[i] >= (e.ferme ? Math.max(need, NEED_FERME) : need) && morceauxOk[i] && trou[i] <= Math.max(TROU.MIN, TROU.PART * e.longueur) && suivi[i] >= SUIVI_MIN));
  return { rappel, trou, suivi, precision, sens, faits, surplus, hors };
}
/** Le tracé est réussi : chaque trait fait, l'encre posée sur le modèle, sans gribouillis. */
export const reussi = (n: NoteTrace, precisionMin = PRECISION_MIN) => n.faits.every(Boolean) && raison(n, precisionMin) === null;
/**
 * En cursive, le sens et l'ordre comptent (D26) : un trait fait à l'envers, ou les traits faits dans un autre ordre
 * que le modèle (le point du i avant le i), et le tracé n'est pas réussi. `ordre` : les traits dans l'ordre où ils ont
 * été faits.
 */
export function raisonCursive(n: NoteTrace, ordre: number[], precisionMin = PRECISION_MIN): "envers" | "ordre" | "gribouillis" | "a-cote" | "en-trop" | null {
  if (!n.faits.every(Boolean)) return null;
  if (n.sens.some((x) => x < 0)) return "envers";
  if (ordre.some((i, k) => k > 0 && i < ordre[k - 1])) return "ordre";
  return raison(n, precisionMin);
}
export const reussiCursive = (n: NoteTrace, ordre: number[], precisionMin = PRECISION_MIN) => n.faits.every(Boolean) && raisonCursive(n, ordre, precisionMin) === null;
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
