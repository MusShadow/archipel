// Dessins de « Flotte ou coule ? » (livraison 6, lot 7) : les objets que l'imagier n'a pas
// (il montre une raquette pour la balle de tennis, et une tranche pour la pastèque). Même style que
// les autres dessins au trait (trait encre, carré de 100 × 100) ; l'appli les montre repeints par l'atelier (scripts/illustration/pictos.py,
// qui les lit ici) ; le tracé reste leur source, et le secours si une image manque.
import { image, picto } from "../design/dessins";

const INK = "#273043";
const K = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const K2 = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const caillou = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${K2}/><path d="M${x - rx * 0.5} ${y - ry * 0.35} Q${x - rx * 0.1} ${y - ry * 0.7} ${x + rx * 0.3} ${y - ry * 0.5}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`;

export const FART: Record<string, string> = {
  // le même seau que celui de l'imagier, plein de cailloux
  seau_cailloux: `<path d="M16 40 Q50 -12 84 40" fill="none" stroke="${INK}" stroke-width="7"/><path d="M16 40 Q50 -12 84 40" fill="none" stroke="#C9CED8" stroke-width="3"/>`
    + caillou(32, 34, 14, 10, "#9AA3B5") + caillou(68, 34, 14, 10, "#A89C8C") + caillou(50, 28, 15, 11, "#B7BDC9")
    + `<path d="M12 40 H88 L78 88 Q77 93 71 93 H29 Q23 93 22 88 Z" fill="#3D8BEA" ${K}/><path d="M12 40 H88 L86.4 48 H13.6 Z" fill="#7DB4F5" ${K2}/><path d="M28 56 L33 82" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`,
  cuillere_bois: `<g transform="rotate(-45 50 50)"><path d="M46 38 H54 L56 92 Q56 97 50 97 Q44 97 44 92 Z" fill="#C8955F" ${K}/><ellipse cx="50" cy="21" rx="15" ry="20" fill="#D9AE74" ${K}/><ellipse cx="50" cy="20" rx="9" ry="13" fill="#B98A50"/><path d="M50 52 V86" stroke="#A97A42" stroke-width="2" stroke-linecap="round"/></g>`,
  petanque: `<circle cx="50" cy="50" r="40" fill="#AEB6C2" ${K}/><path d="M12 40 Q50 26 88 40 M10.5 50 Q50 38 89.5 50 M12 60 Q50 50 88 60" fill="none" stroke="#6B7489" stroke-width="3"/><path d="M26 30 Q34 19 46 17" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/><circle cx="60" cy="16.5" r="2.4" fill="#fff" opacity=".85"/>`,
  // sans morceaux de peau à côté : la peau flotte, ils ne tomberaient pas au fond avec elle
  orange_pelee: `<circle cx="50" cy="50" r="40" fill="#FFB347" ${K}/><path d="M50 14 Q10 27 24.5 75 M50 14 Q31 45 41 85 M50 14 Q69 45 59 85 M50 14 Q90 27 75.5 75" fill="none" stroke="#FFF3DC" stroke-width="4.4" stroke-linecap="round"/><path d="M41 14 Q50 22 59 14" fill="none" stroke="#FFF3DC" stroke-width="5.4" stroke-linecap="round"/><path d="M20 44 Q20 31 30 23" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  balle_tennis: `<circle cx="50" cy="50" r="40" fill="#D3E23A" ${K}/><path d="M20.5 28 Q45 50 20.5 72 M79.5 28 Q55 50 79.5 72" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/><path d="M34 21 Q42 16 51 16" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" opacity=".8"/>`,
  pasteque: `<path d="M50 18 Q52 8 62 7" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M50 18 Q52 8 62 7" fill="none" stroke="#7A5A33" stroke-width="3" stroke-linecap="round"/><ellipse cx="50" cy="55" rx="44" ry="37" fill="#5DAE4F" ${K}/>`
    + `<path d="M50 24 Q46 33 50 43 Q54 53 50 63 Q46 74 50 86 M33 27 Q22 36 24 46 Q27 55 22 64 Q23 74 31 81 M67 27 Q78 36 76 46 Q73 55 78 64 Q77 74 69 81" fill="none" stroke="#2F7A43" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 44 Q19 33 29 29" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" opacity=".65"/>`,
};
/** L'imagier remplit son carré, et déborde un peu ; un dessin au trait garde une marge : agrandi, il a la taille de l'objet d'à côté. */
export const TAILLE: Record<string, number> = { seau_cailloux: 1.24, cuillere_bois: 1.42, petanque: 1.16, balle_tennis: 1.08, orange_pelee: 1.02, pasteque: 1.2 };
/** Le dessin d'un objet : l'un de ceux-ci, ou l'emoji (que l'imagier remplace par son image). */
export const objetHTML = (e: string) => FART[e]
  ? `<span class="emo emo-img" aria-hidden="true"><span style="display:block;width:100%;height:100%;transform:scale(${TAILLE[e]})">${image(`flotte/${e}`) ? picto(`flotte/${e}`) : `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">${FART[e]}</svg>`}</span></span>`
  : `<span class="emo">${e}</span>`;
