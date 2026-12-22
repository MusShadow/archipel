// L'écriture cursive à tracer au doigt (livraison 6, lot 1 ; D26) : les 26 minuscules attachées, l'accent des mots
// courts, et l'assemblage d'un mot (les lettres se lient). Module pur, sans DOM.
//
// Repère d'une lettre (unités « corps ») : la ligne d'écriture en y = 0, le haut du corps des lettres en y = -100 ;
// les boucles montent à -300 (b, f, h, k, l), le t et le d à -200, les jambages descendent à +200 (f, g, j, p, q, y, z).
// Repères d'Éduscol (« la forme des lettres ») suivis ici : les ronds (a, c, d, g, o, q) partent d'en haut à droite
// (vers 2 heures) et tournent vers la gauche ; la descente des boucles est droite ; les ponts (m, n) remontent sur le
// trait précédent sans boucle ; attaques et sorties à mi-hauteur du corps (y = -45), sauf les sorties hautes (b, o,
// v, w), en haut du corps. Le tracé exact de chaque lettre est un choix de l'appli [hypothèse : proche des modèles
// usuels de l'école], à montrer au propriétaire.
import type { Prim, Pt } from "./drawings";
import type { Glyphe } from "./traces";

export const MI = -45; // hauteur des attaques et des sorties
export interface LettreCursive {
  c: string;
  /** l'attaque : de l'entrée jusqu'à la cime (absente pour un rond, qui part d'en haut à droite) */
  attaque: string;
  /** le reste du trait principal, de la cime jusqu'à la sortie */
  corps: string;
  /** les traits faits après le mot : le point du i et du j, la barre du t, l'accent */
  apres: string[];
  /** début du trait (entrée, ou départ du rond), cime (fin de l'attaque), sortie */
  entree: Pt; cime: Pt; sortie: Pt;
  rond: boolean; haute: boolean;
  /** étendue verticale des traits de la lettre (de -300 à +200), et jusqu'où montent son point ou son accent */
  haut: number; bas: number; hautTout: number;
}

// Chaque lettre : [attaque, corps, après, rond, sortie haute]. Les chemins sont en coordonnées absolues (M, L, C),
// l'attaque finit là où le corps commence.
type Def = [string, string, string[], boolean, boolean];
// Les lettres à boucle montante (b, f, h, k, l) : l'attaque s'arrête au bas de la boucle, que le corps monte.
const ATT_BOUCLE = "M0 -45 C10 -48 28 -64 38 -90";
const BOUCLE = "M38 -90 C48 -118 58 -170 58 -210 C58 -260 56 -300 44 -300 C32 -300 28 -270 28 -220";
const DEFS: Record<string, Def> = {
  // famille de la boucle
  e: ["M0 -45 C18 -46 44 -56 55 -74", "M55 -74 C63 -88 57 -100 43 -100 C27 -100 19 -80 19 -54 C19 -22 31 0 50 0 C63 0 74 -18 84 -45", [], false, false],
  l: [ATT_BOUCLE, BOUCLE + " L28 -40 C28 -14 38 0 53 0 C67 0 77 -18 86 -45", [], false, false],
  i: ["M0 -45 C12 -55 24 -80 30 -100", "M30 -100 L30 -35 C30 -12 38 0 52 0 C64 0 75 -18 83 -45", ["M30 -150 L30 -149"], false, false],
  u: ["M0 -45 C12 -55 24 -80 30 -100", "M30 -100 L30 -35 C30 -12 40 0 54 0 C70 0 80 -20 82 -100 L82 -35 C82 -12 90 0 104 0 C116 0 127 -18 135 -45", [], false, false],
  t: ["M0 -45 C12 -62 26 -120 32 -200", "M32 -200 L32 -35 C32 -12 40 0 54 0 C66 0 77 -18 85 -45", ["M12 -100 L58 -100"], false, false],
  b: [ATT_BOUCLE, BOUCLE + " L28 -40 C28 -14 38 0 54 0 C70 0 80 -28 80 -58 C80 -84 72 -98 63 -98 C72 -98 86 -100 100 -100", [], false, true],
  f: [ATT_BOUCLE, BOUCLE + " L28 170 C28 194 34 200 42 200 C52 200 54 182 51 150 C47 100 38 36 32 0 C48 -8 70 -24 86 -45", [], false, false],
  // les ronds, partis d'en haut à droite
  o: ["M72 -86", "M72 -86 C64 -96 54 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 44 0 C62 0 76 -20 76 -50 C76 -74 66 -92 56 -98 C70 -97 86 -99 100 -100", [], true, true],
  a: ["M72 -86", "M72 -86 C64 -96 54 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 42 0 C58 0 70 -20 74 -50 L76 -100 L76 -35 C76 -12 84 0 98 0 C110 0 121 -18 129 -45", [], true, false],
  c: ["M70 -84", "M70 -84 C62 -96 52 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 46 0 C61 0 72 -17 82 -45", [], true, false],
  d: ["M72 -86", "M72 -86 C64 -96 54 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 42 0 C58 0 70 -20 74 -50 L78 -200 L78 -35 C78 -12 86 0 100 0 C112 0 123 -18 131 -45", [], true, false],
  g: ["M72 -86", "M72 -86 C64 -96 54 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 42 0 C58 0 70 -20 74 -50 L76 -100 L76 170 C76 194 68 200 60 200 C46 200 40 186 42 160 C46 110 68 40 80 0 C92 -12 106 -28 116 -45", [], true, false],
  q: ["M72 -86", "M72 -86 C64 -96 54 -100 44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 42 0 C58 0 70 -20 74 -50 L76 -100 L76 160 C76 190 84 200 92 200 C104 200 108 180 104 150 C100 110 90 40 98 0 C106 -14 116 -30 124 -45", [], true, false],
  // les ponts
  n: ["M0 -45 C6 -75 14 -100 26 -100", "M26 -100 C34 -100 36 -90 36 -70 L36 0 L36 -70 C40 -92 52 -100 62 -100 C74 -100 78 -88 78 -66 L78 -35 C78 -12 86 0 100 0 C112 0 123 -18 131 -45", [], false, false],
  m: ["M0 -45 C6 -75 14 -100 26 -100", "M26 -100 C34 -100 36 -90 36 -70 L36 0 L36 -70 C40 -92 52 -100 62 -100 C74 -100 78 -88 78 -66 L78 0 L78 -70 C82 -92 94 -100 104 -100 C116 -100 120 -88 120 -66 L120 -35 C120 -12 128 0 142 0 C154 0 165 -18 173 -45", [], false, false],
  p: ["M0 -45 C12 -60 22 -88 26 -100", "M26 -100 L26 200 L26 -66 C34 -90 46 -100 58 -100 C74 -100 84 -82 84 -56 C84 -26 68 -2 46 -2 C38 -2 31 -6 27 -12 C44 2 74 0 96 -45", [], false, false],
  v: ["M0 -45 C8 -72 18 -100 28 -100", "M28 -100 C34 -100 36 -92 36 -80 C36 -40 44 0 58 0 C72 0 80 -40 80 -94 C88 -97 96 -99 106 -100", [], false, true],
  // le reste
  h: [ATT_BOUCLE, BOUCLE + " L28 0 L28 -70 C32 -92 44 -100 56 -100 C68 -100 72 -88 72 -66 L72 -35 C72 -12 80 0 94 0 C106 0 117 -18 125 -45", [], false, false],
  k: [ATT_BOUCLE, BOUCLE + " L28 0 L28 -70 C36 -94 66 -104 68 -82 C70 -62 48 -54 34 -56 C50 -52 62 -40 64 -28 L66 -16 C68 -4 76 0 88 0 C100 0 111 -18 119 -45", [], false, false],
  j: ["M0 -45 C12 -55 24 -80 30 -100", "M30 -100 L30 170 C30 194 22 200 14 200 C0 200 -6 186 -4 160 C0 110 24 40 34 0 C46 -14 60 -28 72 -45", ["M30 -150 L30 -149"], false, false],
  y: ["M0 -45 C12 -55 24 -80 30 -100", "M30 -100 L30 -35 C30 -12 40 0 54 0 C70 0 80 -20 82 -100 L82 170 C82 194 74 200 66 200 C52 200 46 186 48 160 C52 110 76 40 86 0 C96 -14 110 -28 122 -45", [], false, false],
  r: ["M0 -45 C10 -62 20 -86 24 -100", "M24 -100 C32 -94 44 -94 52 -100 C49 -82 46 -56 46 -35 C46 -12 54 0 68 0 C80 0 91 -18 99 -45", [], false, false],
  s: ["M0 -45 C10 -62 22 -86 28 -100", "M28 -100 C42 -80 58 -60 58 -34 C58 -12 44 0 28 0 C18 0 12 -6 10 -14 C28 -10 54 -22 76 -45", [], false, false],
  x: ["M0 -45 C6 -70 18 -96 34 -100", "M34 -100 C48 -102 56 -84 54 -60 C52 -28 40 0 22 0 C16 0 12 -4 10 -8", ["M96 -86 C88 -97 78 -100 72 -100 C60 -100 54 -84 54 -60 C54 -30 64 0 82 0 C94 0 104 -18 112 -45"], false, false],
  w: ["M0 -45 C12 -55 24 -80 30 -100", "M30 -100 L30 -35 C30 -12 40 0 52 0 C66 0 74 -20 76 -100 L76 -35 C76 -12 86 0 98 0 C112 0 120 -40 120 -94 C128 -97 136 -99 146 -100", [], false, true],
  z: ["M0 -45 C8 -70 20 -100 36 -100", "M36 -100 C54 -100 60 -80 52 -60 C46 -46 36 -36 30 -32 C50 -32 64 -18 64 8 C64 60 52 150 44 194 C40 212 24 212 24 194 C24 160 48 96 66 48 C76 20 92 -20 110 -45", [], false, false],
};
// L'accent aigu (é), au-dessus du corps, tracé vers le bas à gauche.
const AIGU_C = "M58 -170 L38 -128";

/** Le dernier point d'un chemin en coordonnées absolues. */
function dernier(d: string): Pt {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  return [n[n.length - 2], n[n.length - 1]];
}
function premier(d: string): Pt {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  return [n[0], n[1]];
}
function etendue(ds: string[]): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const d of ds) {
    const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  }
  return [x0, y0, x1, y1];
}

export const LETTRES_CURSIVES = Object.keys(DEFS);
/** Les familles, dans l'ordre d'apprentissage (Éduscol, 2025) : la boucle, les ronds, les ponts, puis le reste. */
export const FAMILLES_CURSIVES = {
  boucle: ["e", "l", "i", "u", "t", "b", "f"],
  ronds: ["o", "a", "c", "d", "g", "q"],
  ponts: ["n", "m", "p", "v"],
  reste: ["h", "k", "j", "y", "r", "s", "x", "w", "z"],
} as const;

export function lettreCursive(c: string): LettreCursive | null {
  const base = c === "é" ? "e" : c;
  const d = DEFS[base];
  if (!d) return null;
  const [attaque, corps, apres, rond, haute] = d;
  const apresTout = c === "é" ? [...apres, AIGU_C] : apres;
  // la bande d'écriture se lit sur les traits de la lettre ; le point du i et l'accent montent au-dessus
  const [, y0, , y1] = etendue([attaque, corps]);
  const [, yTout] = etendue([attaque, corps, ...apresTout]);
  return {
    c, attaque: rond ? "" : attaque, corps, apres: apresTout,
    entree: premier(rond ? corps : attaque), cime: premier(corps), sortie: dernier(corps), rond, haute,
    haut: y0 <= -250 ? -300 : y0 <= -150 ? -200 : -100, bas: y1 > 50 ? 200 : 0, hautTout: Math.min(y0, yTout),
  };
}

// ---------- Un mot : les lettres se lient ----------
// Après une sortie à mi-hauteur, la lettre suivante commence là (son attaque part de ce point). Un rond est rejoint
// par une liaison qui monte jusqu'à son départ, en haut à droite. Après une sortie haute (b, o, v, w), l'attaque de la
// lettre suivante est remplacée par une liaison qui part du haut.
export interface MotCursif {
  mot: string;
  /** un trait par lettre (avec sa liaison), puis les traits faits après : points, barres, accents */
  traits: string[];
  /** le nombre de traits des lettres (les suivants se font après le mot) */
  nbCorps: number;
  /** pour chaque trait, la lettre (son rang dans le mot) */
  lettres: number[];
  /** étendue : x de 0 à largeur, y de haut à bas (la bande d'écriture), hautTout (avec points et accents) */
  largeur: number; haut: number; bas: number; hautTout: number;
}
const decaler = (d: string, dx: number) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${Math.round((Number(x) + dx) * 10) / 10} ${y}`);
export function motCursif(mot: string): MotCursif | null {
  const ls = [...mot.normalize("NFC")].map(lettreCursive);
  if (!ls.length || ls.some((l) => !l)) return null;
  const traits: string[] = [], lettres: number[] = [], apres: string[] = [], apresL: number[] = [];
  let sortie: Pt | null = null, haute = false;
  let haut = -100, bas = 0, hautTout = -100;
  ls.forEach((l, k) => {
    const L = l!;
    haut = Math.min(haut, L.haut); bas = Math.max(bas, L.bas); hautTout = Math.min(hautTout, L.hautTout);
    let dx: number, d: string;
    if (!sortie) {
      dx = 0;
      d = L.rond ? decaler(L.corps, dx) : `${decaler(L.attaque, dx)} ${decaler(L.corps, dx).replace(/^M\S+ \S+/, "")}`;
    } else if (L.rond) {
      // le rond se place juste après la sortie ; la liaison monte jusqu'à son départ
      dx = sortie[0] + 4 - 12;
      const dep: Pt = [L.cime[0] + dx, L.cime[1]];
      const liaison = `M${sortie[0]} ${sortie[1]} C${sortie[0] + 14} ${sortie[1] - (haute ? 0 : 30)} ${dep[0] - 6} ${dep[1] - 16} ${dep[0]} ${dep[1]}`;
      d = `${liaison} ${decaler(L.corps, dx).replace(/^M\S+ \S+/, "")}`;
    } else if (haute) {
      // après une sortie haute : une liaison du haut jusqu'à la cime de la lettre
      dx = sortie[0] + 6 - L.entree[0];
      const cime: Pt = [L.cime[0] + dx, L.cime[1]];
      // la liaison descend un peu sous la cime et y remonte : la boucle du e, ou le bas de la boucle du l, se ferme
      const liaison = `M${sortie[0]} ${sortie[1]} C${sortie[0] + 12} ${sortie[1] + 4} ${cime[0] - 4} ${cime[1] + 22} ${cime[0]} ${cime[1]}`;
      d = `${liaison} ${decaler(L.corps, dx).replace(/^M\S+ \S+/, "")}`;
    } else {
      // la sortie (à mi-hauteur) devient l'entrée de la lettre
      dx = sortie[0] - L.entree[0];
      d = `${decaler(L.attaque, dx)} ${decaler(L.corps, dx).replace(/^M\S+ \S+/, "")}`;
    }
    traits.push(d); lettres.push(k);
    for (const a of L.apres) { apres.push(decaler(a, dx)); apresL.push(k); }
    sortie = [L.sortie[0] + dx, L.sortie[1]];
    haute = L.haute;
  });
  const [x0, , x1] = etendue([...traits, ...apres]);
  const dx = -x0;
  return {
    mot, traits: [...traits, ...apres].map((d) => decaler(d, dx)), nbCorps: traits.length, lettres: [...lettres, ...apresL],
    largeur: x1 - x0, haut, bas, hautTout,
  };
}

// ---------- Sur la planche ----------
// Une lettre ou un mot se pose sur la planche (carré de 0 à 100, la marge en plus ; un mot, sur une planche plus
// large) : la bande d'écriture utile (de `haut` à `bas`) tient sur 76 unités au plus, le corps au plus sur 40 unités
// (une lettre sans boucle ne devient pas géante), une lettre sur 84 unités de large. La tolérance suit la taille du corps (une lettre petite demande un doigt
// plus précis) : 0,28 × la hauteur du corps, entre 4,5 et 9 unités.
export interface GlypheCursif extends Glyphe {
  cursive: true;
  /** les lignes d'écriture, en y du repère : le haut des boucles (s'il y en a), le haut du corps, la ligne */
  lignes: { y: number; type: "boucle" | "corps" | "ligne" | "jambage" }[];
  /** hauteur du corps (unités du repère) et tolérance conseillée */
  corps: number; tol: number;
  /** pour chaque trait, la lettre du mot */
  lettres: number[];
}
export const CORPS_MAX = 40;
/** Un mot s'écrit sur une planche plus large : jusqu'à 2,4 fois sa hauteur (elle tient en paysage comme en portrait). */
export const MOT_LARGEUR_MAX = 240;
export function cursiveSurPlanche(texte: string): GlypheCursif | null {
  const m = motCursif(texte);
  if (!m) return null;
  const mot = [...texte.normalize("NFC")].length > 1;
  // tout ce qui s'écrit (points et accents compris) tient sur 76 unités de haut ; une lettre sur 84 de large, un mot
  // sur la largeur de sa planche
  const haut = Math.min(m.haut, m.hautTout - 10);
  const bande = m.bas - haut;
  const largeMax = mot ? MOT_LARGEUR_MAX - 16 : 84;
  const k = Math.min(76 / bande, largeMax / Math.max(m.largeur, 1), CORPS_MAX / 100);
  const H = 100 * k;
  // la zone de dessin : 100 de haut, au moins 100 de large (un mot court reste sur une planche carrée)
  const W = mot ? Math.max(100, Math.round(m.largeur * k + 16)) : 100;
  const ox = W / 2 - (m.largeur * k) / 2;
  // le tout est centré en hauteur
  const oy = 50 - ((haut + m.bas) / 2) * k;
  const pt = (x: number, y: number) => `${Math.round((ox + x * k) * 100) / 100} ${Math.round((oy + y * k) * 100) / 100}`;
  const conv = (d: string) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => pt(Number(x), Number(y)));
  const prims: Prim[] = m.traits.map((d) => {
    const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    // un point (le point du i) : un trait d'un rien de long
    if (n.length === 4 && Math.hypot(n[2] - n[0], n[3] - n[1]) < 2) return { t: "dot", x: ox + n[0] * k, y: oy + n[1] * k };
    return { t: "path", d: conv(d) };
  });
  const Y = (y: number) => Math.round((oy + y * k) * 100) / 100;
  const lignes: GlypheCursif["lignes"] = [{ y: Y(0), type: "ligne" }, { y: Y(-100), type: "corps" }];
  if (m.haut <= -200) lignes.push({ y: Y(m.haut), type: "boucle" });
  if (m.bas >= 200) lignes.push({ y: Y(200), type: "jambage" });
  return {
    id: texte, cursive: true, prims, lignes, corps: H, tol: Math.round(Math.max(4.5, Math.min(9, 0.28 * H)) * 10) / 10, lettres: m.lettres,
    apres: prims.map((_, i) => i >= m.nbCorps),
    ...(W > 100 ? { cadre: { x: -8, y: -8, l: W + 16, h: 116 } } : {}),
  };
}
