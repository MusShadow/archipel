// Les zones à toucher d'un dessin (livraison 6, lot 3 : « Mon corps », « Le voyage dans l'espace ») : des contours, et
// quelle partie l'enfant a voulu toucher. Module pur, sans DOM (tests : tests/corps.test.ts, tests/espace.test.ts).

export type Pt = readonly [number, number];
/** « M x yLx yL…ZM…Z » : les morceaux d'une zone (un bras et l'autre), chacun une suite de points. */
export function morceaux(d: string): Pt[][] {
  return d.split("Z").filter(Boolean).map((m) => m.replace(/^M/, "").split("L").map((p) => p.trim().split(" ").map(Number) as unknown as Pt));
}
export const cheminDe = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
export function dansForme(pts: readonly Pt[], x: number, y: number): boolean {
  let dedans = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
/** La distance d'un point au bord d'une forme. */
export function auBord(pts: readonly Pt[], x: number, y: number): number {
  let min = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    min = Math.min(min, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return min;
}
/** La même, mais 0 dedans. */
export const distance = (pts: readonly Pt[], x: number, y: number) => (dansForme(pts, x, y) ? 0 : auBord(pts, x, y));
export const aire = (pts: readonly Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return s + x * b - a * y; }, 0)) / 2;
/** Une zone à toucher : une partie, et ses formes (une seule pour « un bras », plusieurs pour « les poumons »). */
export interface Zone {
  id: string; formes: readonly (readonly Pt[])[];
  /** elle laisse sa place à la partie demandée, toute proche (le bras de bois autour du coude du pantin) */
  souple?: boolean;
  /** rien à en dire (la trachée, sur l'intérieur du corps) : un doigt dessus ne compte pour personne, sauf pour la partie
   *  demandée quand elle est tout contre (l'œsophage) */
  muette?: boolean;
}
export const distanceZone = (z: Zone, x: number, y: number) => Math.min(...z.formes.map((f) => distance(f, x, y)));
/** Le cœur d'une partie : le point le plus loin de son bord (à peu près), et cette distance. Le milieu de sa boîte, lui,
 *  peut tomber ailleurs : entre les deux yeux, c'est le nez. */
export function coeur(z: Zone): { x: number; y: number; r: number } {
  let mieux = { x: z.formes[0][0][0], y: z.formes[0][0][1], r: 0 };
  for (const f of z.formes) {
    const xs = f.map((p) => p[0]), ys = f.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), l = Math.max(...xs) - x0, ht = Math.max(...ys) - y0;
    for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
      const x = x0 + (l * i) / 24, y = y0 + (ht * j) / 24;
      if (dansForme(f, x, y)) { const r = auBord(f, x, y); if (r > mieux.r) mieux = { x, y, r }; }
    }
  }
  return mieux;
}
const RAYONS = new WeakMap<Zone, number>();
/** Le rayon du plus grand rond qui tient dans une partie : jusqu'où on s'enfonce en son milieu. */
export function rayon(z: Zone): number {
  let r = RAYONS.get(z);
  if (r === undefined) RAYONS.set(z, (r = coeur(z).r));
  return r;
}
const aireZone = (z: Zone) => z.formes.reduce((s, f) => s + aire(f), 0);
/** Quelle partie l'enfant a-t-il voulu toucher ? Celle qu'on cherche, si son doigt est dessus (le pouce, touché sur son
 *  ongle, c'est le pouce) ou juste à côté : à « pres » du bord hors du corps ; dans une autre partie, seulement près de
 *  leur frontière (en plein milieu de la poitrine, ce n'est pas le ventre), avec plus de marge pour une petite partie que
 *  pour une grande. Sinon, celle qui est sous le doigt, la plus petite d'abord ; sinon la plus proche, à « loin » au plus
 *  (peu, là où le dessin montre aussi des choses qui n'ont pas de nom ici : mieux vaut se taire que nommer la voisine). */
export function zoneTouchee(zones: readonly Zone[], x: number, y: number, o: { cible?: string; pres: number; loin: number }): Zone | null {
  const dessous = zones.filter((z) => z.formes.some((f) => dansForme(f, x, y))).sort((a, b) => aireZone(a) - aireZone(b));
  const sous = dessous.find((z) => !z.souple) ?? null;
  let bonne: Zone | null = null, d0 = Infinity;
  for (const z of zones) if (z.id === o.cible) { const d = distanceZone(z, x, y); if (d < d0) { bonne = z; d0 = d; } }
  if (bonne) {
    const marge = !sous ? o.pres : sous.muette ? o.pres * 0.6 : Math.min(o.pres, rayon(sous) * (rayon(bonne) <= rayon(sous) ? 0.6 : 0.35));
    if (d0 <= marge) return bonne;
  }
  if (dessous[0]) return dessous[0].muette ? null : dessous[0];
  let proche: Zone | null = null, dm = o.loin;
  for (const z of zones) if (!z.muette && !z.souple) { const d = distanceZone(z, x, y); if (d <= dm) { proche = z; dm = d; } }
  return proche;
}
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Un rond (ou un ovale penché), en suite de points : une planète, une articulation du pantin. */
export const rond = (x: number, y: number, rx: number, ry = rx, penche = 0, n = 16): Pt[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI, u = rx * Math.cos(a), v = ry * Math.sin(a), t = (penche * Math.PI) / 180;
  return [r1(x + u * Math.cos(t) - v * Math.sin(t)), r1(y + u * Math.sin(t) + v * Math.cos(t))] as Pt;
});
