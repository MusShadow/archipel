// La carte de l'archipel : huit îles depuis la livraison 6, lot 3 (l'île du Ciel). Pour chacune : son milieu en paysage
// (repère 1180 × 820) et en portrait (820 × 1180, deux colonnes), les rayons de son dessin (scripts/illustration/carte.py),
// son hôte et son nom. Le haut reste libre pour le soleil de la séance, l'enfant, le carnet et le coin calme ; en portrait,
// le bas (sous 1096) reste libre pour l'astuce parent, qui cacherait sinon le nom des deux dernières îles.
import { ILES, type IleId } from "./design/jetons";

export interface IleCarte { id: IleId; cx: number; cy: number; portrait: [number, number]; rx: number; ry: number; color: string; host: string; label: string }
const ile = (id: IleId, label: string, host: string, [cx, cy]: [number, number], portrait: [number, number], [rx, ry]: [number, number]): IleCarte =>
  ({ id, cx, cy, portrait, rx, ry, color: ILES[id].vif, host, label });
export const ISLANDS: readonly IleCarte[] = [
  ile("nombres", "Île des Nombres", "basile", [168, 330], [212, 290], [120, 82]),
  ile("mots", "Île des Mots", "mona", [438, 238], [604, 256], [115, 78]),
  ile("ciel", "Île du Ciel", "nova", [738, 236], [212, 528], [118, 84]),
  ile("enigmes", "Île des Énigmes", "rico", [1012, 296], [612, 492], [112, 80]),
  ile("decouvertes", "Île des Découvertes", "octave", [985, 588], [608, 956], [122, 90]),
  ile("atelier", "Île de l'Atelier", "kiki", [700, 570], [604, 722], [105, 75]),
  ile("coeur", "Île du Cœur", "pico", [420, 600], [222, 758], [100, 72]),
  ile("port", "Port des Voyages", "plume", [150, 676], [200, 985], [112, 62]),
];

/** En portrait, l'île est-elle dans la colonne de gauche ? Plume se tourne alors vers elle. */
export const colonneGauche = (i: IleCarte) => i.portrait[0] < 410;
/** Où Plume se pose pour montrer une île. En paysage, au-dessus d'elle (en haut à droite, sous le soleil pour l'île des
 *  Mots). En portrait, les îles se suivent de près : elle se pose entre les deux colonnes, à côté de l'île, pour laisser
 *  lire tous les noms. */
export function perchoir(i: IleCarte, portrait: boolean): [number, number] {
  if (portrait) { const [x, y] = i.portrait; return [colonneGauche(i) ? x + i.rx + 34 : x - i.rx - 34, y - 26]; }
  return i.id === "mots" ? [i.cx - i.rx * 0.9, i.cy - i.ry] : [i.cx + i.rx * 0.35, i.cy - i.ry - 20];
}
