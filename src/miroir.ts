// Le miroir de Kiki (livraison 6, lot 5 ; décision D37) : la moitié d'une image est donnée, l'enfant trouve ou dessine
// l'autre. Les images et leurs noms, la moitié qui manque (à droite ou à gauche de l'axe), le reflet dans l'eau, les
// figures sur des points, et l'erreur classique : recopier la moitié sans la retourner. Module pur, sans DOM.
//
// Repère de la planche : 0 à 100. L'axe est à x = 50 (le miroir debout), l'eau à y = 50 (le miroir couché). Les contours
// viennent des images (src/miroir_formes.ts, fait par scripts/illustration/miroir_formes.py). Jamais de lettre ni de
// chiffre : retournés, un b devient un d.
import type { Prim, Pt } from "./drawings";
import { resamplePolyline } from "./drawings";
import { MOITIES_FORMES, REFLETS_FORMES, REFLETS_POSES, RETROUVER_POSES, type Forme, type Pose } from "./miroir_formes";
import type { Glyphe } from "./traces";

/** De quel côté du trait est la moitié à trouver ou à dessiner. */
export type Cote = "droite" | "gauche";
/** Ce qu'une moitié proposée, ou dessinée, a de faux : recopiée sans être retournée, ou tournée de l'autre côté. */
export type Erreur = "copie" | "tourne";

// ---------- Les images ----------
export interface Image { id: string; nom: string; du: string; /** 1 : un bord simple ; 3 : un bord découpé */ rang: 1 | 2 | 3 }
const I = (id: string, nom: string, rang: 1 | 2 | 3 = 2): Image => ({
  id, nom, rang,
  du: nom.startsWith("les ") ? `des ${nom.slice(4)}` : nom.startsWith("le ") ? `du ${nom.slice(3)}` : `de ${nom}`,
});
/** Les moitiés à dessiner, de la plus simple à la plus découpée. */
export const MOITIES: Image[] = [
  I("coeur", "le cœur", 1), I("goutte", "la goutte d'eau", 1), I("cabane", "la cabane", 1), I("sac", "le sac à dos", 1),
  I("etoile", "l'étoile", 1), I("teeshirt", "le tee-shirt", 1), I("chapeau", "le chapeau", 1), I("singe", "le singe", 1),
  I("grenouille", "la grenouille"), I("ours", "l'ours"), I("panda", "le panda"), I("cochon", "le cochon"), I("koala", "le koala"),
  I("renard", "le renard"), I("poussin", "le poussin"), I("manchot", "le manchot"), I("fantome", "le fantôme"),
  I("sapin", "le sapin"), I("cadeau", "le cadeau"), I("aimant", "l'aimant"), I("soleil", "le soleil"),
  I("tomate", "la tomate", 3), I("hibou", "le hibou", 3), I("couronne", "la couronne", 3), I("tulipe", "la tulipe", 3),
  I("fleur", "la fleur", 3), I("papillon", "le papillon", 3), I("gateau", "le petit gâteau", 3), I("robot", "le robot", 3),
  I("nounours", "le nounours", 3),
];
/** Des moitiés à trouver seulement : leur bord est trop découpé pour un doigt. */
export const A_TROUVER: Image[] = [
  I("coccinelle", "la coccinelle", 3), I("crabe", "le crabe", 3), I("flocon", "le flocon de neige", 3), I("chat", "le chat", 3),
  I("lapin", "le lapin", 3), I("tournesol", "le tournesol", 3), I("ancre", "l'ancre", 3), I("feuille", "la feuille", 3),
  I("bouee", "la bouée", 3), I("lunettes", "les lunettes", 3), I("chaise", "la chaise", 3), I("tigre", "le tigre", 3),
  I("loup", "le loup", 3), I("lion", "le lion", 3), I("reveil", "le réveil", 3), I("chateau", "le château", 3),
];
/** Les reflets à dessiner. `asym` : l'image regarde d'un côté (dans l'eau, elle regarde du même). */
export interface Reflet extends Image { asym?: boolean }
const E = (id: string, nom: string, rang: 1 | 2 | 3, asym = false): Reflet => ({ ...I(id, nom, rang), asym });
export const REFLETS: Reflet[] = [
  E("montagne", "la montagne", 1), E("cabane", "la cabane", 1), E("tour", "la tour", 1), E("chapiteau", "le chapiteau", 1), E("ecole", "l'école", 1),
  E("voilier", "le voilier", 2), E("maison", "la maison", 2), E("tortue", "la tortue", 2, true),
  E("canard", "le canard", 2, true), E("bateau", "le bateau", 2, true), E("cygne", "le cygne", 2, true),
];
/** Des reflets à trouver seulement : un bord trop découpé, ou presque pareil à l'envers (le reflet d'une boule est la même
 *  boule : l'erreur ne se verrait pas). */
export const REFLETS_A_TROUVER: Reflet[] = [
  E("chateau", "le château", 3), E("ile", "l'île", 3), E("champignon", "le champignon", 1), E("arbre", "l'arbre", 1), E("sapin", "le sapin", 1), E("bonhomme", "le bonhomme de neige", 1),
  E("manchot", "le manchot", 1), E("flamant", "le flamant rose", 3, true), E("elephant", "l'éléphant", 3, true),
];
export const TOUTES = [...MOITIES, ...A_TROUVER], TOUS_REFLETS = [...REFLETS, ...REFLETS_A_TROUVER];
export const MOITIE: Record<string, Image> = Object.fromEntries(TOUTES.map((x) => [x.id, x]));
export const REFLET: Record<string, Reflet> = Object.fromEntries(TOUS_REFLETS.map((x) => [x.id, x]));
/** Où se pose une image sur la planche (moitié, ou figure au-dessus de l'eau). */
export const poseDe = (id: string, eau = false): Pose => (eau ? REFLETS_FORMES[id] ?? REFLETS_POSES[id] : MOITIES_FORMES[id] ?? RETROUVER_POSES[id]);

/** Laquelle a deux moitiés pareilles ? Des images qui ne se plient pas : un seul nez, une seule queue, une poignée. */
export const PAS_PAREILLES: Record<string, { image: string; nom: string }> = {
  escargot: { image: "snail", nom: "l'escargot" }, camion: { image: "delivery-truck", nom: "le camion" }, voiture: { image: "automobile", nom: "la voiture" },
  velo: { image: "bicycle", nom: "le vélo" }, poisson: { image: "fish", nom: "le poisson" }, elephant: { image: "elephant", nom: "l'éléphant" },
  girafe: { image: "giraffe", nom: "la girafe" }, tortue: { image: "turtle", nom: "la tortue" }, baleine: { image: "spouting-whale", nom: "la baleine" },
  canard: { image: "duck", nom: "le canard" }, coq: { image: "rooster", nom: "le coq" }, herisson: { image: "hedgehog", nom: "le hérisson" },
  dinosaure: { image: "sauropod", nom: "le dinosaure" }, chaussure: { image: "running-shoe", nom: "la chaussure" }, locomotive: { image: "locomotive", nom: "la locomotive" },
  chameau: { image: "camel", nom: "le chameau" }, tracteur: { image: "tractor", nom: "le tracteur" }, chatmarche: { image: "cat", nom: "le chat qui marche" },
};
/** Celles qui se plient, pour la même question : des images que l'on voit d'un coup d'œil. */
export const PAREILLES = ["papillon", "coeur", "etoile", "panda", "grenouille", "couronne", "tulipe", "soleil", "coccinelle", "crabe", "hibou", "sapin", "lapin", "robot", "koala", "cadeau"];

// ---------- La moitié qui manque ----------
const formeDe = (id: string, eau: boolean): Forme => (eau ? REFLETS_FORMES[id] : MOITIES_FORMES[id]);
const cote = (p: Pt, c: Cote): Pt => (c === "gauche" ? [100 - p[0], p[1]] : [p[0], p[1]]);
export interface Sujet { id: string; eau?: boolean; cote?: Cote }
/** Le bord à dessiner : de haut en bas le long du trait, ou de gauche à droite sous l'eau. */
export const bordDe = (s: Sujet): Pt[] => formeDe(s.id, !!s.eau).contour.map((p) => cote(p as Pt, s.cote ?? "droite"));
/** Les points qui comptent (niveau 3). */
export const reperesDe = (s: Sujet): Pt[] => { const b = bordDe(s); return formeDe(s.id, !!s.eau).reperes.map((i) => b[i]); };
/** Le cadre de la planche, le même pour l'image peinte, le modèle et l'encre ; celui d'un reflet est plus large que haut. */
export interface Cadre { x: number; y: number; l: number; h: number }
export const CADRE_DEBOUT: Cadre = { x: -4, y: -4, l: 108, h: 108 }, CADRE_EAU: Cadre = { x: -15, y: 0, l: 130, h: 100 };
export const cadreDe = (eau?: boolean): Cadre => (eau ? CADRE_EAU : CADRE_DEBOUT);
const longueur = (t: readonly Pt[]) => t.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0), 0);
const chemin = (pts: readonly Pt[]): Prim => ({ t: "path", d: `M${pts.map((p) => `${p[0]} ${p[1]}`).join(" L")}` });
/** Le plus long morceau du bord, en unités : un petit doigt le fait en plusieurs gestes. */
export const MORCEAU_MAX = 70;
/** Le modèle à suivre, coupé aux coins, et au repère du milieu d'un long bord rond (un cœur n'a pas de coin) : l'enfant peut
 *  lever le doigt quand il veut. */
export function modeleDe(s: Sujet, tol: number): Glyphe {
  const b = bordDe(s), f = formeDe(s.id, !!s.eau), bornes = [0, ...f.coins, b.length - 1], long = (i: number, j: number) => longueur(b.slice(i, j + 1));
  for (let i = 1; i < bornes.length; i++) {
    const a = bornes[i - 1], z = bornes[i], l = long(a, z);
    if (l <= MORCEAU_MAX) continue;
    const milieu = f.reperes.filter((k) => k > a && k < z).sort((p, q) => Math.abs(long(a, p) - l / 2) - Math.abs(long(a, q) - l / 2))[0];
    if (milieu !== undefined) bornes.splice(i--, 0, milieu);
  }
  return {
    id: `miroir:${s.eau ? "eau:" : ""}${s.id}`, tol, cadre: { ...cadreDe(s.eau) },
    prims: bornes.slice(1).map((fin, i) => chemin(b.slice(bornes[i], fin + 1))),
  };
}
/** Le bord que dessine un enfant qui se trompe : la moitié recopiée telle quelle, posée contre le trait (ou sous l'eau,
 *  à l'endroit), ou le reflet qui regarde de l'autre côté. */
export function bordFaux(s: Sujet, erreur: Erreur): Pt[] {
  const b = bordDe(s);
  if (s.eau) {
    if (erreur === "tourne") return b.map(([x, y]) => [100 - x, y]);
    const bas = Math.max(...b.map((p) => p[1]));
    return b.map(([x, y]) => [x, 50 + bas - y]);
  }
  if ((s.cote ?? "droite") === "droite") { const m = Math.max(...b.map((p) => p[0])); return b.map(([x, y]) => [50 + m - x, y]); }
  const m = Math.min(...b.map((p) => p[0]));
  return b.map(([x, y]) => [50 + m - x, y]);
}

// ---------- Reconnaître l'erreur ----------
const loin = (pts: Pt[], autres: Pt[], dx: number, dy: number) => {
  let s = 0;
  for (const [x, y] of pts) { let m = Infinity; for (const [a, b] of autres) { const u = x + dx - a, v = y + dy - b, d = u * u + v * v; if (d < m) m = d; } s += Math.sqrt(m); }
  return s / Math.max(1, pts.length);
};
/** L'écart moyen entre l'encre (un nuage de points : pas de ligne entre deux traits) et un bord, l'encre posée au mieux :
 *  un enfant dessine parfois un peu à côté. */
export function ecartAu(encre: Pt[], bord: Pt[]): number {
  const b = resamplePolyline(bord, 4);
  let mieux = Infinity;
  for (let dx = -14; dx <= 14; dx += 7) for (let dy = -8; dy <= 8; dy += 8) mieux = Math.min(mieux, (loin(encre, b, dx, dy) + loin(b, encre, -dx, -dy)) / 2);
  return mieux;
}
/** Une erreur qu'on ne voit pas (une maison tournée est presque la même) ne se reproche pas : son bord doit s'écarter du
 *  bon d'au moins 3,8 unités en moyenne. */
const erreursVues = new Map<string, Erreur[]>();
export function erreursPossibles(s: Sujet): Erreur[] {
  const cle = `${s.eau ? "eau:" : ""}${s.id}`, deja = erreursVues.get(cle);
  if (deja) return deja;
  const d: Sujet = { ...s, cote: "droite" }, bon = resamplePolyline(bordDe(d), 4);
  const liste = (s.eau ? ["copie", "tourne"] as const : ["copie"] as const).filter((e) => ecartAu(bon, bordFaux(d, e)) >= 3.8);
  erreursVues.set(cle, liste);
  return liste;
}
/** Ce que l'enfant a dessiné ressemble-t-il plus à une erreur connue qu'au bon dessin ? (null : non, ou trop peu d'encre) */
export function erreurDe(s: Sujet, traits: readonly Pt[][]): Erreur | null {
  const longs = traits.filter((t) => longueur(t) >= 4), encre = longs.flatMap((t) => resamplePolyline(t, 4));
  const bord = bordDe(s);
  if (longs.reduce((n, t) => n + longueur(t), 0) < 0.5 * longueur(bord)) return null;
  let qui: Erreur | null = null, mieux = Math.min(8, ecartAu(encre, bord) * 0.62);
  for (const e of erreursPossibles(s)) { const d = ecartAu(encre, bordFaux(s, e)); if (d < mieux) { mieux = d; qui = e; } }
  return qui;
}
/** L'enfant noircit la moitié au lieu d'en faire le bord : beaucoup d'encre, et une bonne part loin du bord. Faire deux fois
 *  le bord n'est pas remplir. */
export function remplit(s: Sujet, traits: readonly Pt[][]): boolean {
  const bord = resamplePolyline(bordDe(s), 2), encre = traits.flatMap((t) => (t.length > 1 ? resamplePolyline(t, 2) : t));
  if (traits.reduce((n, t) => n + longueur(t), 0) < 1.6 * longueur(bord)) return false;
  return encre.filter((p) => bord.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 10)).length < 0.8 * encre.length;
}
/** Un simple demi-rond (ou un demi-carré aux coins ronds) de la taille de ces points, posé contre le miroir. */
const demiRonds = (pts: Pt[], eau: boolean): Pt[][] => {
  const u = pts.map((p) => (eau ? p[1] : p[0])), v = pts.map((p) => (eau ? p[0] : p[1])), a = Math.min(...v), z = Math.max(...v);
  const l = u.reduce((m, x) => (Math.abs(x - 50) > Math.abs(m) ? x - 50 : m), 0);
  return [2, 2.8, 5].map((e) => Array.from({ length: 40 }, (_, i) => {
    const t = Math.PI * (i / 39 - 0.5), x = 50 + l * Math.max(0, Math.cos(t)) ** (2 / e), y = (a + z) / 2 + ((z - a) / 2) * Math.sign(t) * Math.abs(Math.sin(t)) ** (2 / e);
    return eau ? [y, x] as Pt : [x, y] as Pt;
  }));
};
const auDemiRond = (pts: Pt[], eau: boolean) => Math.min(...demiRonds(pts, eau).map((r) => ecartAu(pts, r)));
const ronds = new Map<string, boolean>();
/** L'enfant a fait un demi-rond, pas le bord de cette image : sans petits points à suivre, la tolérance le laisserait passer.
 *  Jamais pour une image presque ronde (le soleil, le panda). */
export function passePartout(s: Sujet, traits: readonly Pt[][]): boolean {
  const cle = `${s.eau ? "eau:" : ""}${s.id}`, bord = bordDe(s), eau = !!s.eau;
  if (!ronds.has(cle)) ronds.set(cle, auDemiRond(resamplePolyline(bord, 4), eau) < 2.8);
  if (ronds.get(cle)) return false;
  const encre = traits.filter((t) => longueur(t) >= 4).flatMap((t) => resamplePolyline(t, 4));
  return encre.length > 4 && auDemiRond(encre, eau) < 0.65 * ecartAu(encre, bord);
}
/** De combien un point dépasse le miroir vers la moitié à dessiner (négatif : il est sur la moitié peinte). */
const devant = (s: Sujet, p: Pt) => (s.eau ? p[1] - 50 : (s.cote ?? "droite") === "droite" ? p[0] - 50 : 50 - p[0]);
/** La part de l'encre posée sur la moitié déjà peinte (ou au-dessus de l'eau), en longueur : un doigt lent n'en met pas plus. */
export function partDejaPeinte(s: Sujet, trait: readonly Pt[]): number {
  const t = trait.length > 1 ? resamplePolyline(trait as Pt[], 1) : trait;
  return t.length ? t.filter((p) => devant(s, p as Pt) < -4).length / t.length : 0;
}
/** Un petit rond fait sur place (sur le point vert, avant de partir) : on n'en garde que sa largeur. */
const aplatir = (t: Pt[]): Pt[] => {
  let loin = 0, bout = t[0];
  for (const p of t) { const d = Math.hypot(p[0] - t[0][0], p[1] - t[0][1]); if (d > loin) { loin = d; bout = p; } }
  return loin < 14 && longueur(t) > 2.2 * loin ? [t[0], bout] : t;
};
/** Ce qui se juge d'un trait : ses morceaux posés du côté à dessiner. L'enfant qui fait tout le tour, moitié peinte
 *  comprise, ou qui referme l'image le long du miroir, n'a rien fait de faux. */
export function duBonCote(s: Sujet, trait: readonly Pt[]): Pt[][] {
  const bord = resamplePolyline(bordDe(s), 2), out: Pt[][] = [];
  const surLeMiroir = (p: Pt) => Math.abs(devant(s, p)) < 5 && bord.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 6);
  let cours: Pt[] = [];
  // un doigt rapide laisse des points espacés : on suit la ligne entre eux
  for (const p of trait.length > 1 ? resamplePolyline(trait as Pt[], 1) : trait as Pt[]) if (devant(s, p) >= -4 && !surLeMiroir(p)) cours.push(p); else if (cours.length) { out.push(cours); cours = []; }
  if (cours.length) out.push(cours);
  return out.map(aplatir);
}

// ---------- Les figures sur des points (niveau 6) ----------
/** Une demi-figure : de l'axe (x = 0) à l'axe, de point en point ; trois colonnes, sept rangées. */
export interface FigurePoints { id: string; un: string; trait: Pt[]; rang: 1 | 2 | 3 }
export const COLONNES = 3, RANGEES = 6;
const F = (id: string, un: string, rang: 1 | 2 | 3, ...trait: Pt[]): FigurePoints => ({ id, un, rang, trait });
export const FIGURES: FigurePoints[] = [
  F("maison", "une maison", 1, [0, 0], [3, 3], [3, 6], [0, 6]),
  F("cerfvolant", "un cerf-volant", 1, [0, 0], [2, 2], [0, 6]),
  F("fleche", "une flèche", 1, [0, 0], [3, 3], [1, 3], [1, 6], [0, 6]),
  F("vase", "un vase", 1, [0, 0], [3, 0], [1, 2], [1, 5], [2, 6], [0, 6]),
  F("sapin", "un sapin", 2, [0, 0], [2, 2], [1, 2], [3, 4], [1, 4], [1, 6], [0, 6]),
  F("champignon", "un champignon", 2, [0, 0], [2, 0], [3, 1], [3, 3], [1, 3], [1, 6], [0, 6]),
  F("coeur", "un cœur", 2, [0, 1], [1, 0], [2, 0], [3, 1], [3, 3], [0, 6]),
  F("sablier", "un sablier", 2, [0, 0], [3, 0], [0, 3], [3, 6], [0, 6]),
  F("fusee", "une fusée", 2, [0, 0], [1, 1], [1, 4], [2, 5], [2, 6], [0, 6]),
  F("couronne", "une couronne", 3, [0, 0], [1, 2], [3, 0], [3, 6], [0, 6]),
  F("etoile", "une étoile", 3, [0, 0], [1, 2], [3, 2], [1, 4], [2, 6], [0, 5]),
  F("papillon", "un papillon", 3, [0, 2], [2, 0], [3, 1], [1, 3], [3, 5], [2, 6], [0, 4]),
  F("avion", "un avion", 3, [0, 0], [1, 1], [1, 2], [3, 4], [1, 4], [1, 5], [2, 6], [0, 6]),
  F("robot", "un robot", 3, [0, 0], [2, 0], [2, 2], [1, 2], [1, 3], [3, 3], [3, 5], [2, 5], [2, 6], [0, 6]),
];
export const FIGURE: Record<string, FigurePoints> = Object.fromEntries(FIGURES.map((f) => [f.id, f]));
/** La demi-figure du côté demandé : x de -3 à 3, le trait du miroir à x = 0. */
export const demiFigure = (f: FigurePoints, c: Cote): Pt[] => f.trait.map(([x, y]) => [c === "droite" ? x : -x, y]);
export type Segment = [Pt, Pt];
const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));
/** Un segment coupé à chaque point du quadrillage qu'il traverse. */
export function morceauxDe([a, b]: Segment): Segment[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = pgcd(dx, dy) || 1, out: Segment[] = [];
  for (let i = 0; i < n; i++) out.push([[a[0] + (dx * i) / n, a[1] + (dy * i) / n], [a[0] + (dx * (i + 1)) / n, a[1] + (dy * (i + 1)) / n]]);
  return out;
}
export const cleDe = ([a, b]: Segment): string => { const p = `${a[0]},${a[1]}`, q = `${b[0]},${b[1]}`; return p < q ? `${p}>${q}` : `${q}>${p}`; };
export const segmentsDe = (trait: readonly Pt[]): Segment[] => trait.slice(1).map((b, i) => [trait[i], b] as Segment);
export const clesDe = (trait: readonly Pt[]): Set<string> => new Set(segmentsDe(trait).flatMap(morceauxDe).map(cleDe));
const auSegment = (x: number, y: number, [ax, ay]: Pt, [bx, by]: Pt) => {
  const vx = bx - ax, vy = by - ay, n = vx * vx + vy * vy, t = n ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / n)) : 0;
  return Math.hypot(x - ax - t * vx, y - ay - t * vy);
};
/** Un trait du doigt redressé, de point en point : parmi les points du quadrillage que le doigt a frôlés, dans l'ordre, la
 *  suite dont les lignes droites suivent le mieux le trait (l'aire entre les deux), avec le moins de coins. */
export function redresser(trait: readonly Pt[], coin = 0.1): Pt[] {
  const t = resamplePolyline(trait as Pt[], 0.1);
  const borne = (v: number, m: number, M: number) => Math.max(m, Math.min(M, v)) + 0;
  const point = (p: Pt): Pt => [borne(Math.round(p[0]), -COLONNES, COLONNES), borne(Math.round(p[1]), 0, RANGEES)];
  // un passage : un point du quadrillage, et le moment où le doigt en était le plus près
  const passages: { q: Pt; i: number; d: number }[] = [];
  t.forEach((p, i) => {
    const q = point(p), d = Math.hypot(p[0] - q[0], p[1] - q[1]), der = passages[passages.length - 1];
    if (der && der.q[0] === q[0] && der.q[1] === q[1]) { if (d < der.d) { der.d = d; der.i = i; } } else passages.push({ q, i, d });
  });
  const n = passages.length;
  passages[0].i = 0; passages[n - 1].i = t.length - 1;
  const mieux = passages.map(() => Infinity), avant = passages.map(() => -1);
  mieux[0] = 0;
  for (let j = 1; j < n; j++) for (let k = 0; k < j; k++) {
    if (passages[k].q[0] === passages[j].q[0] && passages[k].q[1] === passages[j].q[1]) continue;
    let aire = 0;
    for (let i = passages[k].i; i <= passages[j].i; i++) aire += auSegment(t[i][0], t[i][1], passages[k].q, passages[j].q) * 0.1;
    const c = mieux[k] + aire + coin;
    if (c < mieux[j]) { mieux[j] = c; avant[j] = k; }
  }
  const out: Pt[] = [];
  for (let j = n - 1; j >= 0; j = avant[j]) out.unshift(passages[j].q);
  return out;
}
const pente = (cle: string): string => { const [a, b] = cle.split(">").map((p) => p.split(",").map(Number)); return `${(b[1] - a[1]) / (b[0] - a[0] || 1e-9)}`; };
/** À moins d'un demi-carreau de la bonne ligne, le doigt la suit : trembler n'est pas se tromper. Un écart plus grand que
 *  LOIN, même un instant, se regarde de plus près : un coin mal compté en est un. */
const PRES = 0.45, LOIN = 0.6;
export interface Jugement {
  /** les morceaux de la figure que ce trait a faits */
  bons: string[];
  /** ses morceaux faux, redressés */
  faux: Segment[];
  /** il recopie la figure sans la retourner */
  copie: boolean;
  /** il va et vient sur la planche au lieu de suivre un bord : rien n'est compté, ni juste ni faux */
  gribouillis: boolean;
}
const etendue = (t: readonly Pt[]) => { const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]); return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
/** Juge un trait du doigt (dans le repère des points) sur la demi-figure demandée. Ce qui dépasse le miroir, ou le longe,
 *  ne se juge pas : l'enfant referme la figure, ou en fait tout le tour. */
export function juger(f: FigurePoints, c: Cote, trait: readonly Pt[]): Jugement {
  const vers = c === "droite" ? 1 : -1, parts: Pt[][] = [], tout: Jugement = { bons: [], faux: [], copie: false, gribouillis: false };
  let cours: Pt[] = [];
  for (const p of resamplePolyline(trait as Pt[], 0.1)) if (p[0] * vers >= -0.35) cours.push(p); else if (cours.length) { parts.push(cours); cours = []; }
  if (cours.length) parts.push(cours);
  for (const t of parts) {
    if (!t.some((p) => p[0] * vers > 0.35)) continue;
    const j = jugerPart(f, c, t);
    tout.bons.push(...j.bons.filter((k) => !tout.bons.includes(k))); tout.faux.push(...j.faux); tout.copie ||= j.copie; tout.gribouillis ||= j.gribouillis;
  }
  return tout;
}
function jugerPart(f: FigurePoints, c: Cote, t: Pt[]): Jugement {
  const but = segmentsDe(demiFigure(f, c)).flatMap(morceauxDe);
  const ecart = ([x, y]: Pt) => Math.min(...but.map(([a, b]) => auSegment(x, y, a, b)));
  // un morceau est fait quand le doigt l'a suivi presque partout
  const bons = but.filter(([a, b]) => {
    let n = 0;
    for (let k = 0; k <= 10; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 10, y = a[1] + ((b[1] - a[1]) * k) / 10; if (t.some((p) => Math.hypot(p[0] - x, p[1] - y) <= PRES)) n++; }
    return n >= 9;
  }).map(cleDe);
  const ecarts = t.map(ecart);
  if (ecarts.filter((d) => d <= PRES).length >= 0.92 * t.length && Math.max(...ecarts) <= LOIN) return { bons, faux: [], copie: false, gribouillis: false };
  if (longueur(t) > 3 * etendue(t) + 1) return { bons: [], faux: [], copie: false, gribouillis: true };
  // le trait quitte la figure : ses morceaux redressés disent où
  const cles = new Set(but.map(cleDe)), droits = segmentsDe(redresser(t)).flatMap(morceauxDe);
  const ailleurs = droits.filter((s) => !cles.has(cleDe(s))), faux = ailleurs.filter((s) => s[0][0] || s[1][0]);
  const faits = new Set([...bons, ...droits.map(cleDe).filter((k) => cles.has(k))]), justes = but.filter((s) => faits.has(cleDe(s)));
  // la demi-figure donnée, glissée de l'autre côté (de n'importe quel nombre de colonnes) : au moins un coin, donc deux
  // directions ; un seul trait mal compté n'est pas une copie
  const autre = demiFigure(f, c === "droite" ? "gauche" : "droite");
  let copie = false;
  for (let d = 1; d <= 2 * COLONNES && !copie && faux.length; d++) {
    const g = clesDe(autre.map(([x, y]) => [x + (c === "droite" ? d : -d), y] as Pt));
    const pris = ailleurs.map(cleDe).filter((x) => g.has(x));
    copie = pris.length >= 0.85 * ailleurs.length && ailleurs.length >= 0.5 * justes.length && new Set(pris.map(pente)).size >= 2;
  }
  // un trait surtout faux ne fait rien gagner : sinon, des zigzags au hasard finiraient la figure
  const total = (l: Segment[]) => l.reduce((n, s) => n + longueur(s), 0);
  return { bons: total(faux) > total(justes) ? [] : justes.map(cleDe), faux, copie, gribouillis: false };
}
