// Dessins du « grand tri » : les poubelles (bac jaune, bleu, vert, blanc, marron, gris, composteur) et les déchets de
// Basile. Même style que la goutte et le volcan : trait encre, couleurs douces, carré de 100 × 100.
import { calqueSVG, image, picto } from "../design/dessins";
const INK = "#273043";
const K = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const K2 = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;

// ---------- Les poubelles ----------
// teinte : le nom de la couleur, pour retrouver la poubelle dessinée par l'atelier (livraison 4, voir tri.ts)
export interface BinLook { body: string; lid: string; symbol: "recyclage" | "verre" | "cuisine" | "papier" | "reste"; teinte?: "jaune" | "bleu" | "vert" | "blanc" | "marron" | "gris" }
const SYMBOL: Record<BinLook["symbol"], string> = {
  recyclage: `<g transform="translate(50 58)" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M-9 -4 L-3 -14 Q0 -18 3 -14 L7 -8"/><path d="M4 -10 L7 -8 L9 -12"/><path d="M11 0 L5 10 Q3 13 -1 13 L-8 13"/><path d="M-5 10 L-8 13 L-5 16"/><path d="M-12 7 L-15 1 Q-16 -2 -13 -4 L-9 -4"/><path d="M-12 -7 L-9 -4 L-13 -2"/></g>`,
  verre: `<g transform="translate(50 58)"><path d="M-4 -16 H4 V-10 Q9 -6 9 2 V14 Q9 17 6 17 H-6 Q-9 17 -9 14 V2 Q-9 -6 -4 -10 Z" fill="#fff" ${K2}/></g>`,
  cuisine: `<g transform="translate(50 58)"><path d="M-12 12 Q-14 -10 13 -14 Q14 10 -12 12 Z" fill="#fff" ${K2}/><path d="M-12 12 Q-2 0 8 -8" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`,
  papier: `<g transform="translate(50 58)"><path d="M-10 -15 H5 L11 -9 V15 H-10 Z" fill="#fff" ${K2}/><path d="M-5 -6 H6 M-5 0 H6 M-5 6 H3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`,
  reste: `<g transform="translate(50 58)"><path d="M-10 -8 Q-12 14 0 15 Q12 14 10 -8 Z" fill="#fff" ${K2}/><path d="M-6 -8 Q-4 -15 0 -12 Q4 -15 6 -8" fill="#fff" ${K2}/></g>`,
};
export const binSVG = (b: BinLook) => `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">`
  + `<path d="M15 30 H85 L79 88 Q78.4 92 74 92 H26 Q21.6 92 21 88 Z" fill="${b.body}" ${K}/>`
  + `<path d="M21 40 H79 M23 76 H77" stroke="${INK}" stroke-width="2" opacity=".25"/>`
  + `<rect x="34" y="42" width="32" height="32" rx="9" fill="#fff" opacity=".9"/>${SYMBOL[b.symbol]}`
  + `<circle cx="27" cy="93" r="5" fill="${INK}"/><circle cx="73" cy="93" r="5" fill="${INK}"/>`
  + `<g class="lid"><path d="M12 30 L12 25 Q12 21 16 21 H84 Q88 21 88 25 L88 30 Z" fill="${b.lid}" ${K}/><rect x="40" y="15" width="20" height="7" rx="3.5" fill="${b.lid}" ${K2}/></g></svg>`;

// Le composteur : une caisse en planches, avec des feuilles.
export const composteurSVG = () => `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">`
  + `<rect x="14" y="32" width="72" height="58" rx="3" fill="#C8955F" ${K}/>`
  + `<path d="M14 46 H86 M14 61 H86 M14 76 H86" stroke="${INK}" stroke-width="2.4"/><path d="M30 32 V90 M70 32 V90" stroke="#9B6B43" stroke-width="3"/>`
  + `<path d="M24 32 Q30 22 38 30 Q44 20 52 30 Q60 22 66 31" fill="#8BCB78" ${K2}/>`
  + `<g class="lid"><path d="M10 32 L14 24 H86 L90 32 Z" fill="#A87A4C" ${K}/></g>`
  + `<rect x="36" y="50" width="28" height="24" rx="7" fill="#fff" opacity=".9"/>${SYMBOL.cuisine.replace('translate(50 58)', 'translate(50 62) scale(.75)')}</svg>`;

// ---------- Les déchets ----------
const label = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" ${K2}/>`;
// Une nouille : un trait de couleur épais, et l'encre par-dessus, légère (comme les épluchures).
const nouille = (d: string) => `<path d="${d}" fill="none" stroke="#FFD23F" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`;
// Une fleur fanée, tête penchée (angle en degrés) : quatre pétales ternes autour du cœur.
const fleurFanee = (x: number, y: number, col: string, a: number) => `<g transform="rotate(${a} ${x} ${y})">`
  + [-62, -22, 22, 62].map((d) => `<ellipse cx="${x}" cy="${y + 9.5}" rx="5.4" ry="9.5" transform="rotate(${d} ${x} ${y})" fill="${col}" ${K2}/>`).join("")
  + `<circle cx="${x}" cy="${y}" r="5" fill="#C9A06A" ${K2}/></g>`;

// Livraison 5 (retours de l'essai, lot B) : trente-quatre déchets de plus, pour que le grand tri ne se répète pas.
const TART_PLUS: Record<string, string> = {
  // Emballages.
  lait: `<path d="M38 13 H56 V20 Q70 23 72 36 V86 Q72 92 66 92 H34 Q28 92 28 86 V36 Q28 25 38 20 Z" fill="#fff" ${K}/><rect x="36" y="5" width="22" height="10" rx="3" fill="#3D8BEA" ${K2}/>`
    + `<path d="M57 31 Q65 31 65 40 Q65 48 58 48 Q55 48 55 45 V34 Q55 31 57 31 Z" fill="#E6E8EE" ${K2}/>` + label(28, 56, 44, 22, "#8FD3F0")
    + `<path d="M50 59 C50 59 44 66 44 70 A6 6 0 0 0 56 70 C56 66 50 59 50 59 Z" fill="#fff" ${K2}/><path d="M34 34 Q32 44 33 52" stroke="#D7DCE4" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  shampoing: `<path d="M33 30 Q33 22 41 22 H59 Q67 22 67 30 V84 Q67 92 59 92 H41 Q33 92 33 84 Z" fill="#C3B3EE" ${K}/><path d="M40 22 V13 Q40 8 46 8 H54 Q60 8 60 13 V22 Z" fill="#8C77D6" ${K2}/>`
    + `<path d="M44 13 H56" stroke="${INK}" stroke-width="1.6" opacity=".4"/><rect x="39" y="42" width="22" height="32" rx="4" fill="#fff" ${K2}/>`
    + `<circle cx="47" cy="54" r="5" fill="#CFEFFA" ${K2}/><circle cx="55" cy="61" r="3.5" fill="#CFEFFA" ${K2}/><circle cx="46" cy="66" r="2.6" fill="#CFEFFA" ${K2}/>`
    + `<path d="M38 30 V38" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  dentifrice: `<path d="M20 36 L66 38 Q74 38 76 45 V55 Q74 62 66 62 L20 64 Z" fill="#fff" ${K}/><path d="M10 32 L21 34 V66 L10 68 Z" fill="#E6E8EE" ${K2}/>`
    + `<path d="M13 39 H18 M13 45 H18 M13 51 H18 M13 57 H18 M13 63 H18" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/><rect x="75" y="41" width="15" height="18" rx="3" fill="#3D8BEA" ${K2}/>`
    + `<path d="M26 45 Q38 40 48 46 Q58 51 68 46" fill="none" stroke="#3D8BEA" stroke-width="4" stroke-linecap="round"/><path d="M26 55 Q38 50 48 56 Q58 61 68 56" fill="none" stroke="#E85D5D" stroke-width="4" stroke-linecap="round"/>`,
  barquette: `<path d="M14 40 H86 L78 84 Q77 88 72 88 H28 Q23 88 22 84 Z" fill="#DDF1FA" ${K}/><path d="M12 35 H88 V43 H12 Z" fill="#CFEFFA" ${K2}/>`
    + `<path d="M31 48 L34 84 M69 48 L66 84" stroke="#9BD3EA" stroke-width="2.4" stroke-linecap="round"/><rect x="36" y="50" width="28" height="26" rx="4" fill="#fff" ${K2}/>`
    + `<path d="M50 72 Q41 68 42 60 Q43 55 50 56 Q57 55 58 60 Q59 68 50 72 Z" fill="#E85D5D" ${K2}/><path d="M44 56 L47 52 L50 55 L53 52 L56 56 Z" fill="#34B37A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
    + `<circle cx="47" cy="62" r="1.3" fill="#FFD23F"/><circle cx="53" cy="62" r="1.3" fill="#FFD23F"/><circle cx="50" cy="67" r="1.3" fill="#FFD23F"/>`,
  sachet: `<path d="M26 22 Q50 26 74 22 V80 Q50 76 26 80 Z" fill="#E85D9A" ${K}/><path d="M24 11 H76 V22 Q50 26 24 22 Z" fill="#FFC145" ${K2}/><path d="M24 80 Q50 76 76 80 V91 H24 Z" fill="#FFC145" ${K2}/>`
    + [30, 38, 46, 54, 62, 70].map((x) => `<path d="M${x} 13 V20 M${x} 82 V89" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`).join("")
    + `<path d="M33 51 L21 42 L23 51 L21 60 Z M67 51 L79 42 L77 51 L79 60 Z" fill="#FFD23F" ${K2}/><ellipse cx="50" cy="51" rx="18" ry="11" fill="#FFD23F" ${K2}/>`
    + `<path d="M43 41.5 Q47 51 43 60.5 M55 41.5 Q59 51 55 60.5" fill="none" stroke="#FF8C42" stroke-width="3" stroke-linecap="round"/>`,
  boite_oeufs: `<path d="M14 18 H86 L82 44 H18 Z" fill="#D9CDB8" ${K}/><rect x="36" y="24" width="28" height="14" rx="3" fill="#FFF2D6" ${K2}/><ellipse cx="50" cy="31" rx="4" ry="5" fill="#fff" ${K2}/>`
    + `<path d="M10 46 H90 L84 86 Q83 90 79 90 H21 Q17 90 16 86 Z" fill="#D9CDB8" ${K}/>`
    + [28, 50, 72].map((x) => `<ellipse cx="${x}" cy="57" rx="8" ry="4.5" fill="#B5A88E" ${K2}/>`).join("")
    + [27, 50, 73].map((x) => `<ellipse cx="${x}" cy="72" rx="9" ry="5" fill="#B5A88E" ${K2}/>`).join(""),
  compote: `<path d="M32 30 Q32 25 38 25 H62 Q68 25 68 30 L73 86 Q73 92 67 92 H33 Q27 92 27 86 Z" fill="#B5E08A" ${K}/><rect x="44" y="15" width="12" height="11" rx="2" fill="#fff" ${K2}/>`
    + `<rect x="39" y="5" width="22" height="12" rx="4" fill="#FF8C42" ${K2}/><circle cx="50" cy="63" r="13" fill="#E85D5D" ${K2}/>`
    + `<path d="M50 50 V45" ${K2}/><path d="M51 47 Q57 41 62 45 Q57 50 51 47 Z" fill="#34B37A" ${K2}/><path d="M43 57 Q45 53 49 53" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`,
  glace: `<path d="M22 34 H78 L72 86 Q71 90 66 90 H34 Q29 90 28 86 Z" fill="#FFF2D6" ${K}/><path d="M17 28 Q17 22 23 22 H77 Q83 22 83 28 V35 H17 Z" fill="#FFB0C0" ${K}/>`
    + `<path d="M24 45 H76" stroke="#FFB0C0" stroke-width="5"/><path d="M43 63 L50 82 L57 63 Z" fill="#E6B566" ${K2}/><path d="M46 68 L54 66 M47 73 L53 72" stroke="${INK}" stroke-width="1.4" opacity=".5"/>`
    + `<circle cx="50" cy="58" r="8" fill="#FFB0C0" ${K2}/><circle cx="53" cy="51" r="1.8" fill="#E85D5D"/>`,
  gateaux: `<path d="M18 34 Q50 29 82 34 V68 Q50 73 18 68 Z" fill="#3D8BEA" ${K}/><path d="M8 31 L19 35 V67 L8 71 Z" fill="#FFC145" ${K2}/><path d="M92 31 L81 35 V67 L92 71 Z" fill="#FFC145" ${K2}/>`
    + `<circle cx="40" cy="51" r="10" fill="#E6B566" ${K2}/><circle cx="61" cy="51" r="10" fill="#C9A06A" ${K2}/>`
    + [[37, 47], [43, 49], [39, 55], [58, 47], [64, 50], [60, 55]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#8D6E4C"/>`).join(""),
  chaussures: `<path d="M12 46 H72 V88 H12 Z" fill="#E6B566" ${K}/><path d="M72 46 L88 34 V76 L72 88 Z" fill="#D9A04F" ${K}/>`
    + `<path d="M9 38 L25 26 H91 L75 38 Z" fill="#C8955F" ${K}/><path d="M9 38 H75 V47 H9 Z" fill="#B07D4B" ${K2}/><path d="M75 38 L91 26 V35 L75 47 Z" fill="#B07D4B" ${K2}/>`
    + `<path d="M22 79 Q22 66 30 66 L38 70 Q48 74 58 73 Q64 74 62 80 H22 Z" fill="#fff" ${K2}/><path d="M30 70 L33 73 M35 69 L38 72" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  ketchup: `<path d="M33 36 Q33 26 42 24 H58 Q67 26 67 36 V84 Q67 92 59 92 H41 Q33 92 33 84 Z" fill="#E85D5D" ${K}/><path d="M42 24 V17 Q42 11 50 10 Q58 11 58 17 V24 Z" fill="#fff" ${K2}/>`
    + `<path d="M47 10 V6 Q47 4 50 4 Q53 4 53 6 V10" fill="#fff" ${K2}/><rect x="33" y="50" width="34" height="22" fill="#fff" ${K2}/>`
    + `<circle cx="50" cy="62" r="7" fill="#E85D5D" ${K2}/><path d="M46 55 L50 57 L54 55" fill="none" stroke="#34B37A" stroke-width="2.4" stroke-linecap="round"/><path d="M38 32 V44" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
  // Les papiers.
  magazine: `<path d="M25 16 H84 V92 H25 Z" fill="#E6E2D8" ${K2}/><rect x="18" y="10" width="62" height="80" rx="2" fill="#fff" ${K}/><rect x="24" y="16" width="50" height="11" rx="2" fill="#E85D9A"/>`
    + `<rect x="24" y="32" width="50" height="38" fill="#8FD3F0" ${K2}/><circle cx="61" cy="43" r="6" fill="#FFD23F" ${K2}/><path d="M24 70 L38 52 L48 62 L56 55 L74 70 Z" fill="#34B37A" ${K2}/>`
    + `<path d="M26 78 H62 M26 84 H50" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`,
  feuille: `<path d="M20 14 H70 L80 24 V90 H20 Z" fill="#fff" ${K}/><path d="M70 14 V24 H80 Z" fill="#E6E2D8" ${K2}/>`
    + `<path d="M28 36 Q36 24 44 36 T60 36 Q66 32 68 40" fill="none" stroke="#3D8BEA" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M28 54 C36 44 40 66 48 54 S60 46 66 58 S72 64 72 54" fill="none" stroke="#E85D5D" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M28 76 Q34 68 40 78 Q46 86 52 74 Q58 64 64 78" fill="none" stroke="#34B37A" stroke-width="3" stroke-linecap="round"/>`,
  catalogue: `<path d="M24 16 H84 V92 H24 Z" fill="#E6E2D8" ${K2}/><rect x="16" y="10" width="62" height="80" rx="2" fill="#FFC145" ${K}/><rect x="22" y="16" width="50" height="13" rx="2" fill="#E85D5D" ${K2}/>`
    + `<circle cx="35" cy="60" r="11" fill="#3D8BEA" ${K2}/><path d="M24 60 H46 M35 49 Q29 60 35 71" fill="none" stroke="#fff" stroke-width="2.4"/>`
    + `<circle cx="54" cy="47" r="4" fill="#C9A06A" ${K2}/><circle cx="68" cy="47" r="4" fill="#C9A06A" ${K2}/><circle cx="61" cy="57" r="10" fill="#C9A06A" ${K2}/>`
    + `<circle cx="57.5" cy="55" r="1.6" fill="${INK}"/><circle cx="64.5" cy="55" r="1.6" fill="${INK}"/><ellipse cx="61" cy="60.5" rx="3.2" ry="2.4" fill="#FFF2D6"/>`
    + `<path d="M50 78 H70 M50 83 H64" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
  calendrier: `<rect x="16" y="22" width="68" height="68" rx="3" fill="#fff" ${K}/><path d="M16 25 Q16 22 19 22 H81 Q84 22 84 25 V38 H16 Z" fill="#3D8BEA" ${K2}/>`
    + [28, 42, 58, 72].map((x) => `<path d="M${x} 14 V26" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="27" r="2.6" fill="#fff" ${K2}/>`).join("")
    + [46, 58, 70, 82].flatMap((y) => [24, 36, 48, 60, 72].map((x) => `<rect x="${x}" y="${y - 4}" width="8" height="7" rx="1.5" fill="#D7DCE4"/>`)).join("")
    + `<circle cx="52" cy="57.5" r="7.5" fill="none" stroke="#E85D5D" stroke-width="2.6"/>`,
  // Le verre.
  pot_miel: `<path d="M26 34 Q24 30 28 30 H72 Q76 30 74 34 V82 Q74 90 66 90 H34 Q26 90 26 82 Z" fill="#E6F4F8" ${K}/><path d="M29 46 H71 V82 Q71 87 66 87 H34 Q29 87 29 82 Z" fill="#FFC145"/>`
    + `<rect x="28" y="19" width="44" height="12" rx="3" fill="#E6A23C" ${K}/><rect x="36" y="54" width="28" height="22" rx="3" fill="#FFF2D6" ${K2}/>`
    + `<path d="M50 57.5 L57 61.5 V69.5 L50 73.5 L43 69.5 V61.5 Z" fill="#FFD23F" ${K2}/><path d="M31 38 Q30 48 31 56" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>`,
  petit_pot: `<path d="M30 46 Q28 42 32 42 H68 Q72 42 70 46 V82 Q70 90 62 90 H38 Q30 90 30 82 Z" fill="#E6F4F8" ${K}/><path d="M33 54 H67 V82 Q67 87 62 87 H38 Q33 87 33 82 Z" fill="#FF8C42"/>`
    + `<rect x="29" y="31" width="42" height="12" rx="3" fill="#C9CED8" ${K}/><path d="M34 34 V40 M40 34 V40 M46 34 V40 M52 34 V40 M58 34 V40 M64 34 V40" stroke="${INK}" stroke-width="1.4" opacity=".4"/>`
    + `<circle cx="50" cy="69" r="10" fill="#FFF2D6" ${K2}/><circle cx="46.5" cy="68" r="1.4" fill="${INK}"/><circle cx="53.5" cy="68" r="1.4" fill="${INK}"/>`
    + `<path d="M46.5 72.5 Q50 75 53.5 72.5 M48 59.5 Q50 56 53 58" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  sirop: `<path d="M44 10 H56 V26 Q66 32 66 46 V86 Q66 92 60 92 H40 Q34 92 34 86 V46 Q34 32 44 26 Z" fill="#E6F4F8" ${K}/><path d="M37 48 H63 V86 Q63 89 60 89 H40 Q37 89 37 86 Z" fill="#E85D5D"/>`
    + `<rect x="42" y="4" width="16" height="9" rx="2" fill="#fff" ${K2}/>` + label(34, 58, 32, 20, "#FFF2D6")
    + `<path d="M45 70 Q46 64 50 62 Q54 64 55 70" fill="none" stroke="#34B37A" stroke-width="2" stroke-linecap="round"/><circle cx="45" cy="71" r="3.6" fill="#E85D5D" ${K2}/><circle cx="55" cy="71" r="3.6" fill="#E85D5D" ${K2}/>`
    + `<path d="M40 36 Q38 42 39 46" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  parfum: `<path d="M28 48 Q28 40 36 40 H64 Q72 40 72 48 V82 Q72 90 64 90 H36 Q28 90 28 82 Z" fill="#FFE3EE" ${K}/><path d="M31 64 H69 V82 Q69 87 64 87 H36 Q31 87 31 82 Z" fill="#FFB0C0"/>`
    + `<rect x="44" y="31" width="12" height="10" fill="#E6E8EE" ${K2}/><rect x="39" y="18" width="22" height="14" rx="3" fill="#C9A227" ${K2}/>`
    + `<circle cx="70" cy="19" r="2" fill="#9BD3EA"/><circle cx="76" cy="14" r="2" fill="#9BD3EA"/><circle cx="77" cy="23" r="2" fill="#9BD3EA"/>`
    + `<path d="M35 48 V58" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  pate_tartiner: `<path d="M26 36 Q24 32 28 32 H72 Q76 32 74 36 V82 Q74 90 66 90 H34 Q26 90 26 82 Z" fill="#E6F4F8" ${K}/><path d="M29 74 H71 V82 Q71 87 66 87 H34 Q29 87 29 82 Z" fill="#8D6E4C"/>`
    + `<rect x="26" y="20" width="48" height="13" rx="3" fill="#fff" ${K}/><rect x="26" y="46" width="48" height="24" fill="#fff" ${K2}/>`
    + `<circle cx="38" cy="60" r="6" fill="#C9A06A" ${K2}/><path d="M32 58 Q38 50 44 58 Z" fill="#8D6E4C" ${K2}/>`
    + `<path d="M52 66 V54 Q52 50 58 50 Q66 50 66 54 V66 Z" fill="#FFF2D6" ${K2}/><path d="M53.5 55 Q59 52 64.5 55 V58 Q59 56 53.5 58 Z" fill="#8D6E4C"/>`,
  // Les restes de cuisine.
  pain: `<path d="M16 72 Q8 62 18 52 L60 22 Q72 14 81 23 Q88 32 78 42 L38 74 Q26 82 16 72 Z" fill="#E6B566" ${K}/>`
    + `<path d="M31 59 Q36 55 37 49 M45 48 Q50 44 51 38 M59 38 Q64 34 65 28" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
    + `<ellipse cx="17" cy="62" rx="6" ry="11" transform="rotate(-29 17 62)" fill="#FFF2D6" ${K2}/><circle cx="16" cy="60" r="1.4" fill="#E6B566"/><circle cx="19" cy="66" r="1.4" fill="#E6B566"/>`,
  salade: `<path d="M18 68 Q10 50 22 38 Q30 28 38 34 Q46 24 54 34 Q62 44 56 58 Q50 72 36 76 Q24 78 18 68 Z" fill="#8BCB78" ${K}/>`
    + `<path d="M22 68 Q32 56 46 38 M30 60 Q26 52 26 46 M38 52 Q44 50 50 48" fill="none" stroke="#5FB57A" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M46 82 Q42 62 56 52 Q66 44 74 52 Q86 56 84 70 Q80 84 64 86 Q52 88 46 82 Z" fill="#B5E08A" ${K}/>`
    + `<path d="M50 82 Q60 70 76 58 M60 76 Q62 68 60 62 M68 70 Q74 70 78 66" fill="none" stroke="#7FB86B" stroke-width="2.4" stroke-linecap="round"/>`,
  orange: `<g transform="rotate(-28 34 40)"><path d="M12 40 Q12 64 34 66 Q56 64 56 40 Z" fill="#FF8C42" ${K}/><ellipse cx="34" cy="40" rx="22" ry="7.5" fill="#FFF2D6" ${K2}/>`
    + `<ellipse cx="34" cy="40.8" rx="17.5" ry="5.2" fill="#FFD9A8"/><path d="M34 40.8 L20 39 M34 40.8 L26 45 M34 40.8 L42 45.5 M34 40.8 L49 39.5 M34 40.8 L34 35.8" stroke="#F2B872" stroke-width="1.4" stroke-linecap="round"/></g>`
    + `<path d="M28 60 Q28 88 56 90 Q84 88 84 60 Z" fill="#FF8C42" ${K}/><ellipse cx="56" cy="60" rx="28" ry="9.5" fill="#FFF2D6" ${K2}/><ellipse cx="56" cy="61" rx="22.5" ry="6.6" fill="#FFD9A8"/>`
    + `<path d="M56 61 L37 59 M56 61 L44 66.5 M56 61 L56 67.5 M56 61 L68 66.5 M56 61 L75 59 M56 61 L62 54.8 M56 61 L48 54.8" stroke="#F2B872" stroke-width="1.5" stroke-linecap="round"/>`
    + [[40, 74], [52, 82], [66, 78], [74, 70], [60, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#E07020"/>`).join("")
    + `<path d="M36 72 Q40 80 48 84" fill="none" stroke="#FFB27A" stroke-width="2.6" stroke-linecap="round"/>`,
  pates: `<path d="M14 80 Q16 58 34 52 Q50 44 66 52 Q84 58 86 80 Q50 90 14 80 Z" fill="#FFD23F" ${K}/>`
    + `<path d="M22 74 Q30 62 38 72 Q46 82 54 68 Q62 56 70 70 Q76 78 80 70 M28 62 Q36 54 44 62 Q52 70 60 58 Q66 52 72 60" fill="none" stroke="#E0A81E" stroke-width="2.6" stroke-linecap="round"/>`
    + nouille("M16 80 Q26 66 36 76 Q44 84 50 76") + nouille("M52 81 Q60 69 70 77 Q78 83 84 75")
    + `<path d="M34 50 Q38 36 50 38 Q62 36 66 48 Q62 56 50 55 Q38 58 34 50 Z" fill="#E85D5D" ${K2}/><circle cx="43" cy="45" r="2.2" fill="#fff" opacity=".7"/>`
    + `<path d="M51 40 Q57 32 63 38 Q57 44 51 40 Z" fill="#34B37A" ${K2}/>`,
  fleurs: `<path d="M48 90 Q44 64 30 48 M50 90 Q50 52 60 34 M52 90 Q58 66 74 56" fill="none" stroke="#8FA86A" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M46 68 Q36 63 32 71 Q40 75 46 68 Z" fill="#A8B56A" ${K2}/><path d="M53 62 Q63 59 66 67 Q58 71 53 62 Z" fill="#A8B56A" ${K2}/>`
    + fleurFanee(28, 44, "#D99AB0", 150) + fleurFanee(61, 30, "#E3C77C", -150) + fleurFanee(76, 54, "#C9A8E0", -110)
    + `<path d="M42 76 H58 L56 84 H44 Z" fill="#E85D9A" ${K2}/>`
    + `<path d="M16 88 Q20 82 25 87 Q20 92 16 88 Z" fill="#D99AB0" ${K2}/><path d="M74 90 Q78 84 83 89 Q78 94 74 90 Z" fill="#E3C77C" ${K2}/>`,
  peche: `<path d="M50 14 Q80 18 82 50 Q84 82 50 88 Q16 82 18 50 Q20 18 50 14 Z" fill="#FFB27A" ${K}/>`
    + `<path d="M50 28 Q70 32 70 54 Q70 76 50 78 Q30 76 30 54 Q30 32 50 28 Z" fill="#C9875F" ${K}/>`
    + `<path d="M50 30 Q47 54 50 76 M40 40 q4 4 0 8 q-4 4 0 8 M60 40 q-4 4 0 8 q4 4 0 8 M41 62 q4 3 0 7 M59 62 q-4 3 0 7" fill="none" stroke="#8D5B3C" stroke-width="2.2" stroke-linecap="round"/>`
    + `<path d="M24 34 Q30 22 42 19" fill="none" stroke="#FFD6B0" stroke-width="3" stroke-linecap="round"/>`,
  // Le reste.
  eponge: `<path d="M14 44 L26 32 H88 L76 44 Z" fill="#34B37A" ${K}/><path d="M14 44 H76 V52 H14 Z" fill="#34B37A" ${K2}/><path d="M14 52 H76 V82 H14 Z" fill="#FFD23F" ${K}/>`
    + `<path d="M76 44 L88 32 V70 L76 82 Z" fill="#F2C12E" ${K}/>`
    + [[24, 60, 3], [36, 70, 2.4], [48, 59, 2.6], [60, 72, 3], [68, 60, 2.2], [28, 76, 2], [82, 52, 2.2], [81, 66, 2.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D9A82E"/>`).join("")
    + `<path d="M40 64 Q46 60 52 66 Q50 72 44 70 Z" fill="#B5A88E" opacity=".7"/>`,
  lingette: `<path d="M18 30 Q30 24 44 28 Q60 22 80 30 Q86 50 80 72 Q60 80 44 74 Q28 80 18 72 Q12 50 18 30 Z" fill="#EAF6FB" ${K}/>`
    + [30, 42, 54, 66].flatMap((x) => [40, 52, 64].map((y) => `<circle cx="${x + (y === 52 ? 6 : 0)}" cy="${y}" r="1.8" fill="#9BD3EA"/>`)).join("")
    + `<path d="M50 50 Q58 42 66 48 Q70 56 62 60 Q52 62 50 50 Z" fill="#C9A06A" opacity=".85"/><path d="M28 64 Q32 60 36 64" fill="none" stroke="#C9A06A" stroke-width="2.4" stroke-linecap="round"/>`,
  pansement: `<rect x="10" y="38" width="80" height="24" rx="12" transform="rotate(-35 50 50)" fill="#F2C9A0" ${K}/>`
    + `<rect x="38" y="40" width="24" height="20" rx="3" transform="rotate(-35 50 50)" fill="#fff" ${K2}/>`
    + [[20, 46], [26, 46], [20, 54], [26, 54], [74, 46], [80, 46], [74, 54], [80, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" transform="rotate(-35 50 50)" fill="#D9A07A"/>`).join("")
    + `<path d="M45 47 Q50 44 55 50 Q52 55 47 53 Z" transform="rotate(-35 50 50)" fill="#E8A0A0" opacity=".8"/>`,
  ballon: `<path d="M30 42 Q24 22 44 20 Q56 19 55 32 Q68 29 71 42 Q75 56 58 60 Q46 64 40 58 Q27 56 30 42 Z" fill="#E85D9A" ${K}/>`
    + `<path d="M38 36 Q45 40 43 48 M53 38 Q60 44 57 51" fill="none" stroke="#B83F78" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M44 59 L39 67 L49 65 Z" fill="#E85D9A" ${K2}/><path d="M44 66 Q36 76 46 82 Q56 88 48 96" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
    + `<path d="M36 30 Q38 25 43 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`,
  crayon: `<g transform="rotate(-38 50 50)"><rect x="12" y="39" width="15" height="22" rx="4" fill="#FFB0C0" ${K2}/><rect x="25" y="39" width="9" height="22" fill="#C9CED8" ${K2}/>`
    + `<rect x="34" y="39" width="32" height="22" fill="#FFD23F" ${K}/><path d="M34 46.3 H66 M34 53.7 H66" stroke="${INK}" stroke-width="1.4" opacity=".35"/>`
    + `<path d="M66 39 L88 50 L66 61 Z" fill="#F4D7A8" ${K2}/><path d="M81 46.5 L88 50 L81 53.5 Z" fill="${INK}"/></g>`,
  // Les pièges.
  tasse: `<path d="M14 34 H46 L41 45 L48 56 L42 68 L46 82 H24 Q16 82 16 74 Z" fill="#8FD3F0" ${K}/><path d="M53 34 H78 V74 Q78 82 70 82 H53 L49 68 L55 56 L48 45 Z" fill="#8FD3F0" ${K}/>`
    + `<path d="M78 42 Q93 42 93 56 Q93 70 78 70 V63 Q86 63 86 56 Q86 49 78 49 Z" fill="#8FD3F0" ${K2}/>`
    + `<path d="M26 56 C26 50 34 50 34 56 C34 62 30 64 30 64 C30 64 26 62 26 56 Z" transform="translate(-2 0)" fill="#E85D9A" ${K2}/>`
    + `<path d="M14 34 H46 M53 34 H78" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M58 90 L64 86 L66 93 Z M30 92 L36 89 L35 95 Z" fill="#8FD3F0" ${K2}/>`,
  miroir: `<rect x="45" y="64" width="10" height="30" rx="4" fill="#E6A23C" ${K}/><circle cx="50" cy="38" r="29" fill="#E6A23C" ${K}/><circle cx="50" cy="38" r="22" fill="#DDF1FA" ${K2}/>`
    + `<path d="M50 38 L41 20 M50 38 L67 28 M50 38 L45 59 M50 38 L70 47 M41 20 L35 27 M67 28 L71 36 M45 59 L38 52" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M34 32 Q36 24 44 22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  yaourt_verre: `<path d="M26 40 Q24 36 28 36 H72 Q76 36 74 40 Q78 62 70 84 Q68 90 62 90 H38 Q32 90 30 84 Q22 62 26 40 Z" fill="#E6F4F8" ${K}/>`
    + `<path d="M31 82 Q50 86 69 82" fill="none" stroke="#9BD3EA" stroke-width="3"/><ellipse cx="50" cy="37" rx="23" ry="4.5" fill="#fff" ${K2}/>`
    + `<path d="M26.6 52 H73.4 Q75.6 62 73 70 H27 Q24.4 62 26.6 52 Z" fill="#fff" ${K2}/>`
    + `<path d="M44 61 C44 55 56 55 56 61 C56 66 50 68 50 68 C50 68 44 66 44 61 Z" fill="#E85D9A" ${K2}/><path d="M46.5 56 L50 53 L53.5 56" fill="none" stroke="#34B37A" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M31 43 Q29.5 46 30 49 M30.5 73 Q31.5 77 33.5 80" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
};
export const TART: Record<string, string> = {
  // Emballages.
  bouteille:`<path d="M44 8 H56 V16 Q66 22 66 34 V86 Q66 92 60 92 H40 Q34 92 34 86 V34 Q34 22 44 16 Z" fill="#CFEFFA" ${K}/><rect x="42" y="4" width="16" height="9" rx="2" fill="#3D8BEA" ${K2}/>`
    + label(34, 46, 32, 18, "#3D8BEA") + `<path d="M40 28 Q38 40 40 52" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M34 74 Q50 70 66 74" fill="none" stroke="#9BD3EA" stroke-width="2"/>`,
  canette: `<path d="M32 18 Q32 12 50 12 Q68 12 68 18 V84 Q68 90 50 90 Q32 90 32 84 Z" fill="#E85D5D" ${K}/><ellipse cx="50" cy="16" rx="18" ry="5" fill="#D7DCE4" ${K2}/>`
    + `<path d="M46 15 Q50 12 54 15" fill="none" stroke="${INK}" stroke-width="2"/><path d="M32 30 Q50 36 68 30 M32 76 Q50 82 68 76" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="54" r="9" fill="#fff" opacity=".9"/><path d="M38 40 V70" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
  carton: `<path d="M26 14 H70 L76 20 V92 H32 L26 86 Z" fill="#E6B566" ${K}/><path d="M70 14 V86 L76 92 M70 86 H26" fill="none" ${K2}/><rect x="32" y="22" width="32" height="12" rx="3" fill="#E85D9A" ${K2}/>`
    + `<path d="M34 60 Q48 76 62 60 Z" fill="#fff" ${K2}/><circle cx="42" cy="56" r="3" fill="#E6A23C" ${K2}/><circle cx="50" cy="54" r="3" fill="#E6A23C" ${K2}/><circle cx="57" cy="57" r="3" fill="#E6A23C" ${K2}/>`,
  brique: `<path d="M30 30 L38 12 H62 L70 30 V90 H30 Z" fill="#fff" ${K}/><path d="M38 12 L46 30 H30 M46 30 H70 M46 30 V90" fill="none" ${K2}/><path d="M30 52 H70 V66 H30 Z" fill="#3D8BEA"/><path d="M30 52 H70 M30 66 H70" ${K2}/>`
    + `<path d="M54 38 C54 38 50 43 50 46 A4 4 0 0 0 58 46 C58 43 54 38 54 38 Z" fill="#8FD3F0" ${K2}/>`,
  conserve: `<path d="M28 22 Q28 16 50 16 Q72 16 72 22 V82 Q72 88 50 88 Q28 88 28 82 Z" fill="#C9CED8" ${K}/><ellipse cx="50" cy="21" rx="22" ry="5.5" fill="#E6E8EE" ${K2}/>`
    + `<path d="M28 36 H72 V70 H28 Z" fill="#34B37A"/><path d="M28 36 H72 M28 70 H72" ${K2}/><circle cx="50" cy="53" r="8" fill="#FFC145" ${K2}/><path d="M28 78 Q50 82 72 78" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".5"/>`,
  yaourt: `<path d="M28 30 H72 L66 88 Q65 92 61 92 H39 Q35 92 34 88 Z" fill="#fff" ${K}/><ellipse cx="50" cy="29" rx="24" ry="6" fill="#D7DCE4" ${K}/>`
    + `<path d="M40 58 C40 50 60 50 60 58 C60 68 50 72 50 72 C50 72 40 68 40 58 Z" fill="#E85D9A" ${K2}/><path d="M46 50 L50 46 L54 50" fill="none" stroke="#34B37A" stroke-width="2.6" stroke-linecap="round"/>`,
  film: `<path d="M18 40 C24 22 44 26 50 18 C58 30 78 22 84 40 C90 56 76 60 80 74 C68 86 52 76 44 86 C34 78 18 84 16 68 C12 58 22 52 18 40 Z" fill="#DDF1FA" opacity=".9" ${K}/>`
    + `<path d="M30 42 C38 46 46 40 54 46 M36 62 C46 58 56 66 66 60 M58 32 C64 36 70 34 74 40" fill="none" stroke="#9BD3EA" stroke-width="2.6" stroke-linecap="round"/>`,
  pizza: `<path d="M12 40 L50 26 L88 40 L50 54 Z" fill="#E6B566" ${K}/><path d="M12 40 V62 L50 76 V54 M88 40 V62 L50 76" fill="#D9A04F" ${K}/>`
    + `<path d="M30 40 L50 33 L70 40 L50 47 Z" fill="#FFC145" ${K2}/><circle cx="44" cy="40" r="2.6" fill="#E85D5D"/><circle cx="54" cy="38" r="2.6" fill="#E85D5D"/><circle cx="52" cy="43" r="2.2" fill="#34B37A"/>`,
  couvercle: `<ellipse cx="50" cy="56" rx="34" ry="14" fill="#9AA3B5" ${K}/><path d="M16 56 V46 Q16 34 50 34 Q84 34 84 46 V56" fill="#C9CED8" ${K}/><ellipse cx="50" cy="44" rx="30" ry="10" fill="#E6E8EE" ${K2}/>`
    + `<path d="M22 54 V60 M30 57 V64 M40 59 V66 M50 60 V67 M60 59 V66 M70 57 V64 M78 54 V60" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
    + `<ellipse cx="50" cy="43" rx="11" ry="3.6" fill="#C9CED8" ${K2}/><path d="M28 40 Q50 32 72 40" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  // Le reste.
  mouchoir: `<path d="M22 46 C18 30 34 22 44 28 C50 18 70 22 70 34 C84 34 86 52 76 58 C82 70 66 82 56 74 C48 84 28 80 30 66 C16 66 14 52 22 46 Z" fill="#fff" ${K}/>`
    + `<path d="M36 40 C42 46 50 42 54 48 M44 60 C50 56 58 60 62 56 M60 36 C64 40 66 38 70 42" fill="none" stroke="#C9CED8" stroke-width="2.6" stroke-linecap="round"/>`,
  couche: `<path d="M14 30 H86 L82 44 Q66 50 62 66 Q58 80 50 80 Q42 80 38 66 Q34 50 18 44 Z" fill="#fff" ${K}/><path d="M14 30 H86 V38 H14 Z" fill="#8FD3F0" ${K2}/>`
    + `<rect x="14" y="30" width="12" height="12" rx="3" fill="#FFC145" ${K2}/><rect x="74" y="30" width="12" height="12" rx="3" fill="#FFC145" ${K2}/><circle cx="50" cy="56" r="4" fill="#FFB0C0"/>`,
  brosse: `<path d="M18 74 L70 30" stroke="#3D8BEA" stroke-width="9" stroke-linecap="round"/><path d="M18 74 L70 30" stroke="${INK}" stroke-width="1.6" opacity=".3"/>`
    + `<rect x="62" y="16" width="22" height="14" rx="3" transform="rotate(-40 73 23)" fill="#E6E8EE" ${K2}/>`
    + `<path d="M64 14 L58 4 M70 10 L68 0 M76 8 L80 -1 M82 10 L90 4 M86 16 L95 14" stroke="#C9CED8" stroke-width="3" stroke-linecap="round"/>`,
  jouet: `<path d="M14 62 Q14 50 26 48 L34 38 Q38 32 46 32 H62 Q70 32 74 40 L80 48 Q88 50 88 60 V66 H14 Z" fill="#E85D5D" ${K}/><path d="M38 46 L44 38 H54 V48 Z M58 38 H64 L70 48 H58 Z" fill="#CFEFFA" ${K2}/>`
    + `<circle cx="30" cy="68" r="8" fill="${INK}"/><circle cx="30" cy="68" r="3" fill="#C9CED8"/><circle cx="80" cy="86" r="8" fill="${INK}"/><circle cx="80" cy="86" r="3" fill="#C9CED8"/>`
    + `<path d="M66 64 L70 70 L66 74" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M90 76 l4 -3 M93 84 l5 0" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  verre_casse: `<path d="M30 14 H70 L64 84 Q63 88 59 88 H41 Q37 88 36 84 Z" fill="#E6F4F8" ${K}/><path d="M48 14 L44 34 L54 46 L48 62" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M36 26 L40 70" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M74 78 L82 72 L84 82 Z M18 84 L26 80 L24 90 Z M80 92 L88 90 L86 96 Z" fill="#E6F4F8" ${K2}/>`,
  assiette: `<path d="M50 20 A32 32 0 0 0 46 84 L52 66 L44 56 L54 44 L48 30 Z" fill="#fff" ${K}/><path d="M58 22 A32 32 0 0 1 56 84 L62 66 L54 56 L64 44 L56 30 Z" fill="#fff" ${K}/>`
    + `<path d="M50 30 A22 22 0 0 0 46 74 M60 31 A22 22 0 0 1 58 73" fill="none" stroke="#8FD3F0" stroke-width="2.4"/>`,
  // Le verre.
  bouteille_verre: `<path d="M44 6 H56 V26 Q68 34 68 48 V86 Q68 92 62 92 H38 Q32 92 32 86 V48 Q32 34 44 26 Z" fill="#5FB57A" ${K}/><rect x="43" y="4" width="14" height="6" rx="2" fill="#C9A227" ${K2}/>`
    + label(32, 54, 36, 20, "#FFF2D6") + `<path d="M40 38 Q37 46 38 52" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>`,
  confiture: `<path d="M28 34 Q26 30 30 30 H70 Q74 30 72 34 V84 Q72 90 66 90 H34 Q28 90 28 84 Z" fill="#E6F4F8" ${K}/><path d="M31 44 H69 V84 Q69 87 66 87 H34 Q31 87 31 84 Z" fill="#E85D5D"/>`
    + `<path d="M26 22 H74 V32 H26 Z" fill="#fff" ${K}/><path d="M26 22 H74 V32 H26 Z" fill="none" stroke="#E85D5D" stroke-width="2" stroke-dasharray="4 4"/>` + label(38, 54, 24, 14, "#FFF2D6"),
  bocal: `<path d="M26 30 Q24 26 28 26 H72 Q76 26 74 30 V84 Q74 90 68 90 H32 Q26 90 26 84 Z" fill="#E6F4F8" ${K}/><rect x="30" y="16" width="40" height="10" rx="3" fill="#C9CED8" ${K2}/>`
    + [[38, 52, -20], [52, 48, 15], [62, 62, -10], [44, 70, 25], [56, 76, -5]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="11" transform="rotate(${r} ${x} ${y})" fill="#7FB86B" ${K2}/>`).join(""),
  // Les restes de cuisine.
  epluchures: `<path d="M16 60 C24 40 40 50 34 64 C30 74 44 80 50 70" fill="none" stroke="#FF8C42" stroke-width="7" stroke-linecap="round"/><path d="M16 60 C24 40 40 50 34 64 C30 74 44 80 50 70" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".4"/>`
    + `<path d="M52 36 C64 24 84 34 76 50 C70 62 84 70 80 80" fill="none" stroke="#C9A06A" stroke-width="7" stroke-linecap="round"/><path d="M52 36 C64 24 84 34 76 50 C70 62 84 70 80 80" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".4"/>`
    + `<path d="M30 30 C36 22 46 24 48 30" fill="none" stroke="#34B37A" stroke-width="4" stroke-linecap="round"/>`,
  trognon: `<path d="M36 18 Q50 26 64 18 Q60 34 56 42 Q52 50 56 60 Q60 72 64 84 Q50 78 36 84 Q40 72 44 60 Q48 50 44 42 Q40 34 36 18 Z" fill="#FFF2D6" ${K}/>`
    + `<path d="M36 18 Q50 26 64 18 Q50 12 36 18 Z M36 84 Q50 78 64 84 Q50 92 36 84 Z" fill="#E85D5D" ${K2}/><path d="M50 16 L52 6" ${K2}/><path d="M52 8 Q60 4 62 10 Q56 12 52 8 Z" fill="#34B37A" ${K2}/>`
    + `<ellipse cx="48" cy="50" rx="2.4" ry="4" fill="#5B3A29"/><ellipse cx="54" cy="56" rx="2.4" ry="4" fill="#5B3A29"/>`,
  banane: `<path d="M50 30 C46 52 30 66 16 72 C30 72 44 64 50 52 C56 64 70 72 84 72 C70 66 54 52 50 30 Z" fill="#FFD23F" ${K}/><path d="M50 52 C50 64 48 78 44 88 C52 86 56 72 54 52" fill="#F2C12E" ${K}/>`
    + `<path d="M47 24 H53 V32 H47 Z" fill="#8D6E4C" ${K2}/><path d="M30 68 l3 -2 M70 68 l-3 -2" stroke="#8D6E4C" stroke-width="2" stroke-linecap="round"/>`,
  coquilles: `<path d="M14 66 Q16 40 36 40 Q54 40 56 66 L50 60 L44 68 L38 60 L32 68 L26 60 L20 68 Z" fill="#FFF2D6" ${K}/>`
    + `<path d="M48 76 Q52 52 70 52 Q88 52 90 76 L84 70 L78 78 L72 70 L66 78 L60 70 L54 78 Z" fill="#FFF2D6" ${K}/><path d="M24 50 Q30 46 36 48" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  // Les papiers.
  journal: `<path d="M16 22 H76 V84 Q76 88 72 88 H22 Q16 88 16 82 Z" fill="#F4F1EA" ${K}/><path d="M76 34 H84 V82 Q84 88 78 88 H72" fill="#E6E2D8" ${K}/>`
    + `<rect x="22" y="28" width="48" height="8" fill="${INK}"/><rect x="22" y="42" width="22" height="18" fill="#9AA3B5"/><path d="M48 44 H70 M48 50 H70 M48 56 H66 M22 66 H70 M22 72 H70 M22 78 H58" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
  prospectus: `<rect x="20" y="14" width="60" height="76" rx="3" fill="#fff" ${K}/><rect x="20" y="14" width="60" height="22" rx="3" fill="#E85D9A" ${K2}/>`
    + `<circle cx="64" cy="54" r="12" fill="#FFC145" ${K2}/><path d="M59 59 L69 49 M59 50 h0.1 M69 58 h0.1" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M28 50 H48 M28 58 H46 M28 70 H72 M28 78 H62" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`,
  cahier: `<rect x="22" y="12" width="58" height="78" rx="4" fill="#3D8BEA" ${K}/><rect x="40" y="30" width="32" height="16" rx="3" fill="#fff" ${K2}/>`
    + [20, 32, 44, 56, 68, 80].map((y) => `<circle cx="22" cy="${y}" r="3.4" fill="#fff" ${K2}/>`).join("") + `<path d="M44 36 H68 M44 41 H62" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  enveloppe: `<rect x="12" y="26" width="76" height="52" rx="4" fill="#FFF2D6" ${K}/><path d="M12 30 L50 58 L88 30" fill="none" ${K}/>`
    + `<rect x="66" y="32" width="14" height="16" rx="2" fill="#E85D9A" ${K2}/><path d="M18 72 L40 54 M82 72 L60 54" stroke="${INK}" stroke-width="2" opacity=".4"/>`,
  ...TART_PLUS,
};

// Livraison 4 bis : les déchets repeints par l'atelier (scripts/illustration/pictos.py) ; le tracé reste leur source.
export const tartSVG = (id: string) => image(`tri/${id}`) ? picto(`tri/${id}`)
  : `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">${TART[id] ?? ""}</svg>`;

// Gommettes : le bac jaune, ou la médaille du grand trieur (trois bacs). Les poubelles sont celles du jeu, dessinées
// (atelier : scripts/illustration/jeux_decouvertes.py) : le corps et son couvercle, dans leur cadre de 120 × 120 ; le
// tracé reste en secours si un dessin manque.
export const triStickerSVG = (ref?: string) => {
  const dessinee = (teinte: string, symbole: string, cx: number, bas: number, k: number) =>
    image(`activites/poubelle-${teinte}-${symbole}`) && image(`activites/couvercle-${teinte}`)
      ? calqueSVG(`activites/poubelle-${teinte}-${symbole}`, cx - 63.25 * k, bas - 120 * k, k) + calqueSVG(`activites/couvercle-${teinte}`, cx - 63.25 * k, bas - 120 * k, k)
      : null;
  const one = (x: number, b: BinLook, sc: number) => `<g transform="translate(${x} ${18 + (1 - sc) * 30}) scale(${sc * 0.4})">${binSVG(b).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`;
  const inner = ref === "expert"
    ? (dessinee("vert", "verre", 22, 54, 0.3) ?? one(9, { body: "#34B37A", lid: "#25915F", symbol: "verre" }, 0.8))
      + (dessinee("marron", "cuisine", 48, 54, 0.3) ?? one(39, { body: "#9B6B43", lid: "#7A5232", symbol: "cuisine" }, 0.8))
      + (dessinee("jaune", "recyclage", 35, 60, 0.38) ?? one(24, { body: "#FFD23F", lid: "#E8B400", symbol: "recyclage" }, 1))
    : dessinee("jaune", "recyclage", 35, 56, 0.4) ?? one(15, { body: "#FFD23F", lid: "#E8B400", symbol: "recyclage" }, 1.05);
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="27" fill="#FFF4CC"/>${inner}</svg>`;
};
