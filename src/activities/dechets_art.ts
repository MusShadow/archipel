// Dessins du « voyage des déchets » : le camion poubelle et les éboueurs, les endroits où vont les déchets (centre de
// tri, usine du verre, compost, décharge, déchetterie…), ce qu'ils deviennent, et les gestes pour en faire
// moins. Même style que le grand tri : trait encre, couleurs douces, carré de 100 × 100.
// Livraison 4 bis : l'appli montre ces dessins, et la rue du camion, repeints par l'atelier
// (scripts/illustration/pictos.py, qui les lit ici) ; le tracé reste leur source, et le secours si une image manque.
import { calqueSVG, image, picto, pictoSVG } from "../design/dessins";
import { TART, binSVG } from "./tri_art";

const INK = "#273043";
const K = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const K2 = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const inner = (svg: string) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, "");
const sparkle = (x: number, y: number, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7 Z" fill="#FFC145" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
const ground = (y = 90) => `<path d="M4 ${y} H96" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity=".35"/>`;

// ---------- Le camion poubelle (de profil, l'arrière à gauche) ----------
const TRUCK = `<path d="M10 34 Q10 28 16 28 H64 V74 H10 Z" fill="#34B37A" ${K}/><path d="M11 60 H63" stroke="#fff" stroke-width="4"/>`
  + `<circle cx="36" cy="44" r="9" fill="#fff"/><path d="M31 49 Q30 39 41 38 Q42 48 31 49 Z M31 49 L38 42" fill="#8BCB78" ${K2}/>`
  + `<path d="M10 38 H5 Q2 38 2 41 V70 Q2 74 6 74 H10" fill="#5B6475" ${K2}/><path d="M2 52 H10" stroke="#9AA3B5" stroke-width="2"/>`
  + `<path d="M64 40 H82 Q86 40 88 44 L95 58 V74 H64 Z" fill="#F4F1EA" ${K}/><path d="M70 45 H81 Q83 45 84 47 L89 57 H70 Z" fill="#CFEFFA" ${K2}/>`
  + `<rect x="72" y="34" width="8" height="6" rx="2" fill="#FF8C42" ${K2}/><path d="M3 76 H97" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
  + `<circle cx="24" cy="78" r="9" fill="${INK}"/><circle cx="24" cy="78" r="3.5" fill="#C9CED8"/><circle cx="78" cy="78" r="9" fill="${INK}"/><circle cx="78" cy="78" r="3.5" fill="#C9CED8"/>`;

// ---------- Les personnages (même gabarit, tenues différentes) ----------
// Retours de l'essai (lot B) : de vrais personnages, plus des bonshommes. Un adulte debout de face, les pieds en bas du
// carré (y = 94, comme avant : l'éboueur de la rue garde sa place) ; cou, épaules, manches, mains, oreilles, cheveux,
// sourcils, joues ; chaque métier a sa tenue et son objet (la lance du pompier, les baguettes, la sacoche du facteur).
interface Tenue {
  peau: string; cheveux: string; veste: string; pantalon: string; chaussures: string; mains?: string;
  coiffe?: string; buste?: string; manches?: string; jambes?: string; derriere?: string; devant?: string;
}
const trait = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const personnage = (t: Tenue) => `<ellipse cx="50" cy="94.5" rx="19" ry="2.6" fill="${INK}" opacity=".12"/>` + (t.derriere ?? "")
  // les jambes et les chaussures
  + `<path d="M40.5 66 L39.5 88 H48.5 L49.5 66 Z M50.5 66 L51.5 88 H60.5 L59.5 66 Z" fill="${t.pantalon}" ${K2}/>` + (t.jambes ?? "")
  + `<path d="M38 87 H49 V91.5 Q49 93.5 47 93.5 H36.5 Q34 93.5 35 91 Q36 87.5 38 87 Z M51 87 H62 Q64 87.5 65 91 Q66 93.5 63.5 93.5 H53 Q51 93.5 51 91.5 Z" fill="${t.chaussures}" ${K2}/>`
  // le cou, la veste, les manches et les mains
  + `<path d="M46 31 V38 H54 V31 Z" fill="${t.peau}" ${K2}/>`
  + `<path d="M37 41 Q37 37.5 41.5 37 L45 36.5 Q50 38.5 55 36.5 L58.5 37 Q63 37.5 63 41 L64 67 Q64 69 62 69 H38 Q36 69 36 67 Z" fill="${t.veste}" ${K}/>` + (t.buste ?? "")
  + `<path d="M37.5 40 Q31 41 29.6 48 L27.6 61 Q27.4 63.2 29.6 63.4 L33.6 63.7 Q35.6 63.7 35.7 61.6 L36.8 51 Z" fill="${t.veste}" ${K2}/>`
  + `<path d="M62.5 40 Q69 41 70.4 48 L72.4 61 Q72.6 63.2 70.4 63.4 L66.4 63.7 Q64.4 63.7 64.3 61.6 L63.2 51 Z" fill="${t.veste}" ${K2}/>` + (t.manches ?? "")
  + `<circle cx="31.6" cy="66" r="3.9" fill="${t.mains ?? t.peau}" ${K2}/><circle cx="68.4" cy="66" r="3.9" fill="${t.mains ?? t.peau}" ${K2}/>`
  // la tête : oreilles, visage, cheveux, puis la coiffe du métier
  + `<circle cx="39.3" cy="24.5" r="2.9" fill="${t.peau}" ${K2}/><circle cx="60.7" cy="24.5" r="2.9" fill="${t.peau}" ${K2}/>`
  + `<ellipse cx="50" cy="23.5" rx="10.8" ry="11.5" fill="${t.peau}" ${K}/>`
  + `<path d="M39.2 23 Q38.5 11 50 11 Q61.5 11 60.8 23 Q59 17 54 16.5 Q50 19 45 16.5 Q41 17 39.2 23 Z" fill="${t.cheveux}" ${K2}/>`
  + `<path d="M43.4 20.6 Q45.5 19.3 47.6 20.4 M52.4 20.4 Q54.5 19.3 56.6 20.6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`
  + `<ellipse cx="45.5" cy="24.2" rx="1.45" ry="1.85" fill="${INK}"/><ellipse cx="54.5" cy="24.2" rx="1.45" ry="1.85" fill="${INK}"/>`
  + `<circle cx="42.6" cy="28.4" r="2.2" fill="#F08A7A" opacity=".45"/><circle cx="57.4" cy="28.4" r="2.2" fill="#F08A7A" opacity=".45"/>`
  + `<path d="M50 25.6 Q51.7 27.6 49.8 28.1" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`
  + `<path d="M46 30.2 Q50 33.4 54 30.2" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>` + (t.coiffe ?? "") + (t.devant ?? "");
// Une casquette à visière (l'éboueur, le facteur).
const casquette = (c: string, visiere: string, bande = "") => `<path d="M39 19.5 Q39 9.5 50 9.5 Q61 9.5 61 19.5 Z" fill="${c}" ${K2}/>` + bande
  + `<path d="M57.5 18.6 Q65 18 68.5 20.2 Q64.5 22 57.5 21 Z" fill="${visiere}" ${K2}/>`;
// Bandes réfléchissantes : sur la veste, au bas des manches, sur le pantalon.
const bandes = (c: string, ys: number[]) => ys.map((y) => `<path d="M36.3 ${y} H63.7 V${y + 3.2} H36.3 Z" fill="${c}" stroke="${INK}" stroke-width="1.2"/>`).join("");
const bandesManches = (c: string) => `<path d="M28.3 56.6 L36.1 57.3 L35.9 60.2 L27.9 59.5 Z M71.7 56.6 L63.9 57.3 L64.1 60.2 L72.1 59.5 Z" fill="${c}" stroke="${INK}" stroke-width="1.2"/>`;
const bandesJambes = (c: string) => `<path d="M39.8 79.5 H48.8 V82.7 H39.6 Z M51.2 79.5 H60.2 L60.4 82.7 H51.4 Z" fill="${c}" stroke="${INK}" stroke-width="1.2"/>`;

// L'éboueur : tenue orange qui brille la nuit (bandes grises), gants, casquette.
const EBOUEUR = personnage({ peau: "#C68E5E", cheveux: "#2E2320", veste: "#FF8C42", pantalon: "#3D4B66", chaussures: "#2E2A2A", mains: "#5B6475",
  buste: `<path d="M50 38.4 V68.5" stroke="${INK}" stroke-width="1.3" opacity=".45"/>` + bandes("#E6E8EE", [52.5, 59]),
  manches: bandesManches("#E6E8EE"), jambes: bandesJambes("#FF8C42") + `<path d="M39.7 76.6 H48.9 V79.5 H39.8 Z M51.1 76.6 H60.1 L60.2 79.5 H51.2 Z" fill="#E6E8EE" stroke="${INK}" stroke-width="1.2"/>`,
  coiffe: casquette("#FF8C42", "#E0702A", `<path d="M39.3 16.4 H60.7 V18.6 H39.3 Z" fill="#E6E8EE"/>`) });
// Le pompier : veste bleu marine à bandes jaunes, casque argenté à visière dorée, la lance à eau.
const POMPIER = personnage({ peau: "#F2C9A0", cheveux: "#8D5B3C", veste: "#2F3B5C", pantalon: "#2F3B5C", chaussures: "#1E2433",
  buste: bandes("#FFD23F", [52]) + bandes("#E6E8EE", [55.2]) + `<path d="M50 38.4 V68.5" stroke="#5B6475" stroke-width="1.6"/>`,
  manches: bandesManches("#FFD23F"), jambes: bandesJambes("#FFD23F"),
  coiffe: `<path d="M37.6 22.5 Q37 7.5 50 7.5 Q63 7.5 62.4 22.5 Q50 19.6 37.6 22.5 Z" fill="#D7DCE4" ${K2}/><path d="M50 8 V20" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`
    + `<path d="M42 11.5 Q44.5 9.5 47.5 9.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M39.4 18.4 Q50 15.2 60.6 18.4 L60.9 21.6 Q50 18.6 39.1 21.6 Z" fill="#E6B84A" ${K2}/>`,
  devant: trait("M70 69 Q77 79 70 86 Q63 93 74 93.5 Q85 94 87 86", "#E85D5D", 3.6) + trait("M66.5 64 L77 57", "#C9CED8", 3.6)
    + `<path d="M79 55 Q85 47 93 48 M79.6 57.4 Q87 53 94 56.5 M78.6 53 Q82 44.5 88 42" fill="none" stroke="#8FD3F0" stroke-width="2.6" stroke-linecap="round"/>` });
// Le boulanger : veste blanche à deux rangs de boutons, tablier, grande toque, deux baguettes sous le bras.
const BOULANGER = personnage({ peau: "#E8B48A", cheveux: "#5B3A29", veste: "#FFFFFF", pantalon: "#9AA3B5", chaussures: "#3D2F2A",
  buste: `<path d="M38.4 55 H61.6 L62.6 74 Q62.6 76 60.6 76 H39.4 Q37.4 76 37.4 74 Z" fill="#F4E3C6" ${K2}/><path d="M44.5 37.4 Q50 40.6 55.5 37.4" fill="none" stroke="${INK}" stroke-width="1.6"/>`
    + [[46, 43.5], [54, 43.5], [46, 49.5], [54, 49.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#C9CED8" stroke="${INK}" stroke-width="1"/>`).join(""),
  coiffe: `<path d="M40.2 17.5 Q34.5 9.5 40.8 5.6 Q44 1.6 50 3.6 Q56 1.6 59.2 5.6 Q65.5 9.5 59.8 17.5 Z" fill="#fff" ${K2}/><path d="M40.2 14.6 H59.8 V19.4 H40.2 Z" fill="#fff" ${K2}/>`
    + `<path d="M46 6.5 Q47 10.5 46 14 M54 6.5 Q53 10.5 54 14" fill="none" stroke="#C9CED8" stroke-width="1.4" stroke-linecap="round"/>`,
  devant: trait("M19 77 L41 45.5", "#D9A04F", 5.4) + trait("M24.5 80 L45 49", "#E6B566", 5.4)
    + `<path d="M24 69 l3.4 -1 M28 63 l3.4 -1 M32 57.4 l3.4 -1 M36 51.6 l3.2 -1 M29.4 72.6 l3.2 -.9 M33.3 66.8 l3.2 -.9 M37.2 61 l3.2 -.9 M41 55.2 l3.2 -.9" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>` });
// Le facteur : veste bleue, casquette à bande jaune, sacoche jaune en bandoulière, une lettre à la main.
const FACTEUR = personnage({ peau: "#8D5B3C", cheveux: "#1E1A1A", veste: "#2F5DA8", pantalon: "#2F3B5C", chaussures: "#1E2433",
  buste: `<path d="M44.5 37.4 L50 43 L55.5 37.4" fill="#FFD23F" ${K2}/>` + trait("M40 39 L63 62", "#8D6E4C", 2.4),
  coiffe: casquette("#2F5DA8", "#1E2B4A", `<path d="M39.3 15.8 H60.7 V18.6 H39.3 Z" fill="#FFD23F" stroke="${INK}" stroke-width="1"/>`),
  devant: `<path d="M58 59 H77 Q78.5 59 78.5 60.5 V74 Q78.5 76 76.5 76 H59.5 Q57.5 76 57.5 74 V60.5 Q57.5 59 58 59 Z" fill="#FFD23F" ${K2}/><path d="M57.6 59.2 H78.4 V65 Q68 69.5 57.6 65 Z" fill="#F2C12E" ${K2}/>`
    + `<path d="M63 68.5 H73 V74 H63 Z M63 68.5 L68 72 L73 68.5" fill="#fff" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`
    + `<path d="M20.5 59 H33.5 V69 H20.5 Z" fill="#fff" ${K2}/><path d="M20.5 59 L27 64.5 L33.5 59" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><rect x="29.5" y="60.6" width="3" height="3.4" fill="#E85D9A"/>` });

// ---------- Les endroits ----------
const RECYCLE = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M-9 -4 L-3 -14 Q0 -18 3 -14 L7 -8"/><path d="M4 -10 L7 -8 L9 -12"/><path d="M11 0 L5 10 Q3 13 -1 13 L-8 13"/><path d="M-5 10 L-8 13 L-5 16"/><path d="M-12 7 L-15 1 Q-16 -2 -13 -4 L-9 -4"/><path d="M-12 -7 L-9 -4 L-13 -2"/></g>`;
const smoke = (x: number, y: number) => `<g fill="#fff" stroke="${INK}" stroke-width="2" opacity=".95"><circle cx="${x}" cy="${y}" r="5"/><circle cx="${x + 6}" cy="${y - 8}" r="6"/><circle cx="${x + 1}" cy="${y - 17}" r="7"/></g>`;
const HOUSE = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M0 36 V14 L14 2 L28 14 V36 Z" fill="#FFF2D6" ${K}/><path d="M-4 16 L14 0 L32 16" fill="none" stroke="#E85D5D" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="18" width="10" height="9" rx="1.5" fill="#FFC145" ${K2}/></g>`;
const HEAT = (x: number, y: number) => `<path transform="translate(${x} ${y})" d="M0 0 Q-3 -4 0 -8 Q3 -12 0 -16 M8 0 Q5 -4 8 -8 Q11 -12 8 -16 M16 0 Q13 -4 16 -8 Q19 -12 16 -16" fill="none" stroke="#FF7F50" stroke-width="2.6" stroke-linecap="round"/>`;
const BATTERY = (x: number, y: number, r: number, c: string) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-8" y="-20" width="16" height="40" rx="3" fill="${c}" ${K2}/><rect x="-8" y="-20" width="16" height="12" rx="3" fill="#C98A3A" ${K2}/><rect x="-3.5" y="-25" width="7" height="5" rx="1" fill="#C9CED8" ${K2}/><path d="M-3 6 H3 M0 3 V9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;
const SHIRT = (x: number, y: number, s: number, c: string) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-12 -16 L-4 -19 Q0 -14 4 -19 L12 -16 L20 -6 L13 -1 L10 -4 V18 H-10 V-4 L-13 -1 L-20 -6 Z" fill="${c}" ${K2}/>`;
const CRATE = (body: string, symbol: string) => `<path d="M12 36 H88 L83 90 H17 Z" fill="${body}" ${K}/><path d="M15 54 H85 M16 72 H84" stroke="${INK}" stroke-width="2" opacity=".35"/>`
  + `<rect x="33" y="44" width="34" height="34" rx="9" fill="#fff" opacity=".95"/><g transform="translate(50 61) scale(.32) translate(-50 -50)">${symbol}</g>`;
// (livraison 6, lot 7) une pomme, une assiette vue de face, un gobelet, un verre à laver
const APPLE = (x: number, y: number, s: number, c = "#E85D5D") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -10 C6 -16 18 -12 17 1 C16 13 6 17 0 14 C-6 17 -16 13 -17 1 C-18 -12 -6 -16 0 -10 Z" fill="${c}" ${K2}/><path d="M0 -10 Q0 -17 4 -20" fill="none" stroke="#7A5A3A" stroke-width="3" stroke-linecap="round"/><path d="M4 -16 Q12 -22 16 -15 Q9 -11 4 -16 Z" fill="#34B37A" ${K2}/><path d="M-11 -2 Q-11 -8 -6 -9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></g>`;
const PLATE = `<ellipse cx="50" cy="78" rx="44" ry="11" fill="#fff" ${K}/><ellipse cx="50" cy="76" rx="30" ry="6" fill="#E6E8EE" ${K2}/>`;
const CUP = (x: number, y: number, s: number, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-12 -16 H12 L8.5 16 H-8.5 Z" fill="#fff" ${K2}/><path d="M-11 -6 L-9.6 6 H9.6 L11 -6 Z" fill="#FF8FA8"/><ellipse cx="0" cy="-16" rx="12.6" ry="3.4" fill="#F4F1EA" ${K2}/></g>`;
const GLASS = (x: number, y: number, c: string) => `<g transform="translate(${x} ${y})"><path d="M-12 -18 H12 L10 20 Q10 23 7 23 H-7 Q-10 23 -10 20 Z" fill="${c}" ${K2}/><ellipse cx="0" cy="-18" rx="12" ry="3.4" fill="#F4FAFC" ${K2}/><path d="M-6 -8 L-4.6 14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`;
const BIN_GRIS = `<g transform="translate(8 6) scale(.84)">${inner(binSVG({ body: "#8A8F9C", lid: "#6B7080", symbol: "reste" }))}</g>`;
const MAGNET = `<path d="M30 20 V54 Q30 80 50 80 Q70 80 70 54 V20 H57 V54 Q57 66 50 66 Q43 66 43 54 V20 Z" fill="#E85D5D" ${K}/><path d="M30 20 H43 V31 H30 Z M57 20 H70 V31 H57 Z" fill="#E6E8EE" ${K2}/>`;

export const DART: Record<string, string> = {
  camion: TRUCK,
  eboueur: EBOUEUR, pompier: POMPIER, boulanger: BOULANGER, facteur: FACTEUR,
  centre_tri: `<path d="M6 46 Q50 18 94 46 V90 H6 Z" fill="#9AC7E8" ${K}/><path d="M28 90 V62 H72 V90" fill="#5B6475" ${K2}/>`
    + `<rect x="30" y="74" width="40" height="5" fill="#C9CED8" stroke="${INK}" stroke-width="1.6"/><rect x="34" y="68" width="7" height="6" fill="#FFD23F"/><rect x="47" y="69" width="6" height="5" fill="#E85D5D"/><rect x="59" y="67" width="8" height="7" fill="#9AC7E8" stroke="#fff" stroke-width="1"/>`
    + `<circle cx="50" cy="44" r="11" fill="#fff" ${K2}/>${RECYCLE(50, 44, 0.62)}` + ground(),
  verrerie: `<path d="M8 90 V50 L24 40 V50 L40 40 V50 L56 40 V90 Z" fill="#E6B566" ${K}/><rect x="70" y="16" width="11" height="40" fill="#C96A4A" ${K2}/>${smoke(76, 12)}`
    + `<path d="M56 90 V52 H92 V90 Z" fill="#F4E3C6" ${K}/><path d="M64 90 V74 Q74 62 84 74 V90 Z" fill="#FF8C42" ${K2}/><path d="M68 90 V78 Q74 70 80 78 V90" fill="#FFD23F"/>`
    + `<g transform="translate(32 72) scale(.34) translate(-50 -50)">${TART.bouteille_verre}</g>` + ground(),
  compost: `<path d="M8 88 Q20 54 50 52 Q80 54 92 88 Z" fill="#8B5E3C" ${K}/>`
    + `<g fill="#B5835A"><circle cx="30" cy="76" r="3"/><circle cx="46" cy="66" r="2.5"/><circle cx="62" cy="78" r="3"/><circle cx="72" cy="68" r="2.4"/><circle cx="40" cy="82" r="2.2"/></g>`
    + `<path d="M24 74 q4 -5 9 -2 M58 64 q5 -3 8 1" fill="none" stroke="#FFD23F" stroke-width="2.6" stroke-linecap="round"/>`
    + `<path d="M50 52 V36" stroke="#34B37A" stroke-width="3" stroke-linecap="round"/><path d="M50 42 Q40 34 36 40 Q42 46 50 42 Z M50 38 Q58 28 64 34 Q58 42 50 38 Z" fill="#8BCB78" ${K2}/>`
    + `<path d="M22 46 q-3 -5 0 -10 M80 46 q3 -5 0 -10" fill="none" stroke="#C9CED8" stroke-width="2.4" stroke-linecap="round"/>` + ground(),
  // Retours de l'essai (lot B) : la décharge remplace « l'usine qui chauffe », trop abstraite pour un enfant. Une
  // colline de sacs poubelle, le bulldozer qui les tasse, les mouettes, la clôture.
  decharge: `<path d="M4 90 Q8 52 32 45 Q50 40 68 45 Q92 52 96 90 Z" fill="#B7A68A" ${K}/>`
    + [[20, 64, 1.2, "#6B7489"], [31, 53, 1.05, "#4A5468"], [78, 60, 1.15, "#4A5468"], [52, 60, 1.25, "#6B7489"], [28, 77, 1.2, "#4A5468"], [64, 74, 1.15, "#6B7489"], [84, 78, 1.05, "#6B7489"], [45, 79, 1.05, "#4A5468"]]
      .map(([x, y, k, c]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-8 6 Q-11 -4 -3 -6 L-4 -10 L0 -8 L4 -11 L3 -6 Q11 -4 8 6 Q0 9 -8 6 Z" fill="${c}" stroke="${INK}" stroke-width="${(2.4 / Number(k)).toFixed(2)}" stroke-linejoin="round"/></g>`).join("")
    + `<path d="M64 58 l6 -2 l2 5 l-6 2 Z" fill="#E85D5D" ${K2}/><path d="M12 74 l3 -7 h5 l1 7 Z" fill="#34B37A" ${K2}/><path d="M38 66 q3 -5 7 -1 q-2 4 -7 1 Z" fill="#FFD23F" ${K2}/>`
    + `<rect x="44" y="35" width="26" height="7" rx="3.5" fill="#3D4B66" ${K2}/><circle cx="48.5" cy="38.5" r="2" fill="#C9CED8"/><circle cx="65.5" cy="38.5" r="2" fill="#C9CED8"/>`
    + `<rect x="49" y="27" width="18" height="9" rx="2" fill="#FFC145" ${K2}/><path d="M53 27 V19 H63 V27 Z" fill="#FFC145" ${K2}/><rect x="55" y="21" width="6" height="5" rx="1" fill="#CFEFFA"/>`
    + `<path d="M38.5 27 Q41.5 26 42.5 29 L42.5 41 Q39.5 42 37.5 40 Z" fill="#9AA3B5" ${K2}/><path d="M42.5 33 H49" stroke="${INK}" stroke-width="2.4"/>`
    + `<path d="M12 24 q4 -4 8 0 q4 -4 8 0 M26 14 q3 -3 6 0 q3 -3 6 0 M80 18 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    + [8, 24, 40, 56, 72, 88].map((x) => `<rect x="${x - 1.6}" y="76" width="3.2" height="16" rx="1" fill="#C8955F" ${K2}/>`).join("")
    + `<path d="M6 81 H94 M6 87 H94" stroke="${INK}" stroke-width="1.4" opacity=".55"/>` + ground(),
  magasin: `<rect x="10" y="40" width="80" height="50" fill="#FFF2D6" ${K}/><path d="M6 40 L12 24 H88 L94 40 Z" fill="#fff" ${K}/>`
    + `<path d="M22 24 L18 40 M36 24 L34 40 M50 24 V40 M64 24 L66 40 M78 24 L82 40" stroke="#34B37A" stroke-width="7"/><path d="M6 40 L12 24 H88 L94 40 Z" fill="none" ${K}/>`
    + `<rect x="18" y="56" width="22" height="34" fill="#9AC7E8" ${K2}/><rect x="50" y="52" width="32" height="26" rx="4" fill="#34B37A" ${K2}/>`
    + BATTERY(66, 66, 0, "#5B6475").replace("translate(66 66)", "translate(66 66) scale(.5)") + ground(),
  // le même magasin, pour les appareils : une fiche électrique sur l'enseigne
  magasin_elec: `<rect x="10" y="40" width="80" height="50" fill="#FFF2D6" ${K}/><path d="M6 40 L12 24 H88 L94 40 Z" fill="#fff" ${K}/>`
    + `<path d="M22 24 L18 40 M36 24 L34 40 M50 24 V40 M64 24 L66 40 M78 24 L82 40" stroke="#3D8BEA" stroke-width="7"/><path d="M6 40 L12 24 H88 L94 40 Z" fill="none" ${K}/>`
    + `<rect x="18" y="56" width="22" height="34" fill="#9AC7E8" ${K2}/><rect x="48" y="50" width="36" height="32" rx="4" fill="#FFD23F" ${K2}/>`
    + `<path d="M60 54 V62 M72 54 V62" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M55 61 H77 V66 Q77 73 66 73 Q55 73 55 66 Z" fill="#fff" ${K2}/><path d="M66 73 V80" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` + ground(),
  pharmacie: `<rect x="12" y="38" width="76" height="52" fill="#F4F1EA" ${K}/><path d="M8 40 L50 16 L92 40 Z" fill="#9AA3B5" ${K}/>`
    + `<path d="M42 40 H58 V50 H68 V66 H58 V76 H42 V66 H32 V50 H42 Z" fill="#34B37A" ${K2}/><rect x="20" y="66" width="12" height="24" fill="#9AC7E8" ${K2}/><rect x="68" y="66" width="12" height="24" fill="#9AC7E8" ${K2}/>` + ground(),
  borne_textile: `<path d="M24 90 V30 Q24 16 38 16 H62 Q76 16 76 30 V90 Z" fill="#8BCB78" ${K}/><rect x="36" y="28" width="28" height="7" rx="3.5" fill="${INK}"/>`
    + SHIRT(50, 60, 1.05, "#E85D9A") + `<path d="M24 82 H76" stroke="${INK}" stroke-width="2" opacity=".35"/>` + ground(),
  dechetterie: `<path d="M4 90 V56 M96 90 V56 M4 60 H96 M4 72 H96" stroke="#9AA3B5" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M10 90 L14 62 H48 L52 90 Z" fill="#3D8BEA" ${K}/><path d="M54 90 L58 62 H92 L96 90 Z" fill="#FF8C42" ${K}/>`
    + `<path d="M22 62 L26 48 M26 48 L36 48 M36 48 L34 62" fill="none" stroke="#8D6E4C" stroke-width="3.4" stroke-linecap="round"/><path d="M64 62 Q70 44 80 50 Q86 54 82 62" fill="#34B37A" ${K2}/>` + ground(),
  // Ce que deviennent les déchets.
  pull: `<path d="M30 20 L42 15 Q50 24 58 15 L70 20 Q84 26 88 44 L92 80 L80 82 L74 50 V88 H26 V50 L20 82 L8 80 L12 44 Q16 26 30 20 Z" fill="#3D8BEA" ${K}/><path d="M42 15 Q50 26 58 15" fill="none" ${K2}/>`
    + `<path d="M26 80 H74 M9 74 L20 76 M91 74 L80 76" stroke="${INK}" stroke-width="2" opacity=".45"/>`
    + `<g fill="none" stroke="#9AC7E8" stroke-width="2.4" stroke-linecap="round"><path d="M38 40 q3 -3 6 0 q3 3 6 0"/><path d="M48 56 q3 -3 6 0 q3 3 6 0"/><path d="M36 68 q3 -3 6 0 q3 3 6 0"/></g>`,
  ours: `<circle cx="32" cy="22" r="9" fill="#C8955F" ${K2}/><circle cx="68" cy="22" r="9" fill="#C8955F" ${K2}/><ellipse cx="50" cy="70" rx="24" ry="22" fill="#C8955F" ${K}/>`
    + `<ellipse cx="50" cy="72" rx="13" ry="12" fill="#F2D3B0"/><circle cx="50" cy="36" r="20" fill="#C8955F" ${K}/><ellipse cx="50" cy="43" rx="9" ry="7" fill="#F2D3B0" ${K2}/>`
    + `<circle cx="43" cy="32" r="2.2" fill="${INK}"/><circle cx="57" cy="32" r="2.2" fill="${INK}"/><ellipse cx="50" cy="40" rx="3" ry="2.2" fill="${INK}"/>`
    + `<circle cx="27" cy="64" r="7" fill="#C8955F" ${K2}/><circle cx="73" cy="64" r="7" fill="#C8955F" ${K2}/><circle cx="36" cy="90" r="8" fill="#C8955F" ${K2}/><circle cx="64" cy="90" r="8" fill="#C8955F" ${K2}/>`,
  velo: `<circle cx="24" cy="66" r="17" fill="none" ${K}/><circle cx="76" cy="66" r="17" fill="none" ${K}/><circle cx="24" cy="66" r="2.6" fill="${INK}"/><circle cx="76" cy="66" r="2.6" fill="${INK}"/>`
    + `<path d="M24 66 L40 40 H68 L76 66 M40 40 L52 66 L68 40 M52 66 H24" fill="none" stroke="#E85D5D" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M38 32 H48" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M40 40 L38 32" stroke="#E85D5D" stroke-width="4" stroke-linecap="round"/><path d="M68 40 L66 28 L74 26" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  bouteilles_neuves: `<g transform="translate(6 10) scale(.62)">${TART.bouteille_verre}</g><g transform="translate(32 6) scale(.68)">${TART.bouteille_verre.replace(/#5FB57A/g, "#C98A3A")}</g><g transform="translate(58 10) scale(.62)">${TART.bouteille_verre.replace(/#5FB57A/g, "#CFEFFA")}</g>${sparkle(18, 14)}${sparkle(88, 22, 0.8)}`,
  cahier_neuf: `<g transform="translate(6 4) scale(.92)">${TART.cahier}</g>${sparkle(84, 16)}${sparkle(14, 84, 0.8)}`,
  papier_toilette: `<path d="M22 36 V80 Q22 88 44 88 Q66 88 66 80 V36" fill="#fff" ${K}/><ellipse cx="44" cy="36" rx="22" ry="9" fill="#fff" ${K}/><ellipse cx="44" cy="36" rx="7" ry="3" fill="#C9CED8" ${K2}/>`
    + `<path d="M66 44 H84 V86 L80 82 L76 86 L72 82 L68 86 L66 84" fill="#fff" ${K2}/><path d="M70 58 H80 M70 70 H80" stroke="#C9CED8" stroke-width="2" stroke-dasharray="2 3"/>${sparkle(86, 24, 0.8)}`,
  carton_neuf: `<path d="M14 40 L50 28 L86 40 V80 L50 92 L14 80 Z" fill="#E6B566" ${K}/><path d="M14 40 L50 52 L86 40 M50 52 V92" fill="none" ${K2}/><path d="M32 34 L68 46" stroke="#C98A3A" stroke-width="6"/>${sparkle(86, 20)}`,
  legumes: `<path d="M28 34 L40 88 L52 34 Z" fill="#FF8C42" ${K}/><path d="M32 46 h6 M36 58 h7 M38 70 h5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M34 34 Q28 16 36 12 M40 34 Q40 14 44 10 M46 34 Q52 16 58 18" fill="none" stroke="#34B37A" stroke-width="4" stroke-linecap="round"/>`
    + `<circle cx="72" cy="72" r="16" fill="#E85D5D" ${K}/><path d="M66 58 L72 62 L78 58 L74 56 L72 52 L70 56 Z" fill="#34B37A" ${K2}/>` + `<path d="M64 66 q4 -4 8 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
  // Les objets qui ne vont dans aucune poubelle de la maison.
  piles: BATTERY(38, 54, -12, "#5B6475") + BATTERY(64, 56, 10, "#3D8BEA"),
  medicaments: `<rect x="16" y="34" width="34" height="50" rx="5" fill="#fff" ${K}/><rect x="14" y="24" width="38" height="12" rx="3" fill="#E85D5D" ${K2}/><path d="M24 52 H42 M24 62 H42" stroke="#9AA3B5" stroke-width="3" stroke-linecap="round"/>`
    + `<rect x="54" y="40" width="34" height="44" rx="5" fill="#E6E8EE" ${K}/>` + [[63, 52], [79, 52], [63, 66], [79, 66]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="4" fill="#FFC145" ${K2}/>`).join(""),
  vetements: SHIRT(36, 46, 1.25, "#E85D9A") + `<path d="M58 42 H86 V54 L82 90 H74 L72 60 L70 90 H62 L58 54 Z" fill="#3D8BEA" ${K2}/>`,
  chaise_cassee: `<path d="M30 12 V58 H70 V12" fill="none" stroke="#8D6E4C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 26 H70 M30 40 H70" stroke="#8D6E4C" stroke-width="5" stroke-linecap="round"/>`
    + `<path d="M24 58 H76" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M24 58 H76" stroke="#C8955F" stroke-width="6" stroke-linecap="round"/>`
    + `<path d="M30 62 V88 M70 62 V74" stroke="#8D6E4C" stroke-width="6" stroke-linecap="round"/><path d="M76 84 L90 92" stroke="#8D6E4C" stroke-width="6" stroke-linecap="round"/><path d="M68 76 l4 -2 M72 80 l5 0" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  branches: `<path d="M10 80 L90 40 M30 70 L40 50 M52 59 L70 66 M66 51 L72 34" stroke="#8D6E4C" stroke-width="5" stroke-linecap="round"/>`
    + [[40, 48, -30], [72, 32, 10], [72, 68, 60], [90, 38, -10], [20, 74, 30]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="10" transform="rotate(${r} ${x} ${y})" fill="#8BCB78" ${K2}/>`).join(""),
  peinture: `<path d="M24 34 H76 V82 Q76 90 68 90 H32 Q24 90 24 82 Z" fill="#C9CED8" ${K}/><ellipse cx="50" cy="34" rx="26" ry="7" fill="#3D8BEA" ${K}/>`
    + `<path d="M30 36 Q32 50 30 56 Q28 62 33 62 Q37 62 35 54 Q34 46 38 38" fill="#3D8BEA" ${K2}/><rect x="36" y="52" width="28" height="18" rx="3" fill="#fff" ${K2}/><path d="M40 61 L50 56 L60 61" fill="none" stroke="#E85D5D" stroke-width="2.4"/>`
    + `<path d="M24 46 Q12 30 30 22" fill="none" stroke="${INK}" stroke-width="2.4"/>`,
  // Faire moins de déchets.
  gourde: `<path d="M38 22 H62 V30 Q72 36 72 48 V84 Q72 92 62 92 H38 Q28 92 28 84 V48 Q28 36 38 30 Z" fill="#1FA9B5" ${K}/><rect x="40" y="10" width="20" height="14" rx="4" fill="#5B6475" ${K2}/>`
    + `<path d="M60 14 Q74 10 70 24" fill="none" stroke="${INK}" stroke-width="3"/><path d="M36 50 Q34 64 36 76" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".7" fill="none"/>`
    + `<path d="M46 62 Q50 52 58 54 Q58 64 46 62 Z M46 62 L54 56" fill="#8BCB78" ${K2}/>`,
  sac_tissu: `<path d="M36 34 Q36 14 50 14 Q64 14 64 34" fill="none" stroke="#C8955F" stroke-width="5" stroke-linecap="round"/><path d="M20 34 H80 L76 90 H24 Z" fill="#F2E2C4" ${K}/>`
    + `<path d="M40 62 Q50 46 62 50 Q62 66 40 62 Z M40 62 L56 54" fill="#8BCB78" ${K2}/><path d="M26 40 H74" stroke="#C8955F" stroke-width="2" stroke-dasharray="3 3"/>`,
  sac_plastique: `<path d="M24 26 Q22 12 32 12 Q38 12 38 26 M62 26 Q62 12 68 12 Q78 12 76 26" fill="none" ${K2}/><path d="M22 26 H38 Q50 34 62 26 H78 L82 86 Q66 92 50 88 Q34 92 18 86 Z" fill="#F7F9FC" ${K}/>`
    + `<path d="M32 46 L38 70 M58 44 L54 64 M68 56 L72 76" stroke="#C9CED8" stroke-width="2.4" stroke-linecap="round"/>`,
  reparer: `<g transform="translate(-6 8) scale(.9)">${TART.jouet.replace(/<path d="M66 64 L70 70 L66 74"[^>]*\/>/, "").replace(/<path d="M90 76[^>]*\/>/, "")}</g>`
    + `<path d="M58 30 L84 56" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M58 30 L84 56" stroke="#9AA3B5" stroke-width="5" stroke-linecap="round"/><path d="M52 20 Q46 30 54 36 Q62 38 64 30 L58 30 L56 24 Z" fill="#9AA3B5" ${K2}/>${sparkle(18, 22)}`,
  jeter_jouet: `<g transform="translate(8 6) scale(.84)">${inner(binSVG({ body: "#8A8F9C", lid: "#6B7080", symbol: "reste" }))}</g><g transform="translate(18 -4) scale(.6) rotate(-14 50 50)">${TART.jouet}</g>`,
  donner: `<path d="M14 46 H86 V88 H14 Z" fill="#E6B566" ${K}/><path d="M14 46 L24 34 H76 L86 46" fill="#F2D3A0" ${K2}/>${SHIRT(40, 40, 0.9, "#E85D9A")}${SHIRT(60, 38, 0.8, "#FFD23F")}`
    + `<path d="M50 80 C50 80 36 72 36 63 C36 57 43 54 50 60 C57 54 64 57 64 63 C64 72 50 80 50 80 Z" fill="#E85D5D" ${K2}/>`,
  jeter_habits: `<g transform="translate(8 6) scale(.84)">${inner(binSVG({ body: "#8A8F9C", lid: "#6B7080", symbol: "reste" }))}</g>${SHIRT(52, 16, 0.85, "#E85D9A").replace("translate(52 16)", "translate(52 16) rotate(-18)")}`,
  boite_gouter: `<path d="M12 52 H88 V82 Q88 90 80 90 H20 Q12 90 12 82 Z" fill="#34B37A" ${K}/><path d="M12 52 L18 30 H82 L88 52" fill="#8BCB78" ${K2}/>`
    + `<path d="M24 52 Q30 38 40 42 Q48 46 44 52 Z" fill="#E85D5D" ${K2}/><path d="M50 52 V42 H74 V52" fill="#E6B566" ${K2}/><circle cx="57" cy="47" r="1.4" fill="${INK}"/><circle cx="66" cy="47" r="1.4" fill="${INK}"/>`,
  paquets: [[14, 22, -8, "#E85D9A"], [44, 18, 6, "#3D8BEA"], [70, 26, -4, "#FFD23F"], [22, 56, 4, "#FF8C42"], [52, 58, -6, "#34B37A"]].map(([x, y, r, c]) =>
    `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 4 L4 0 L8 4 L12 0 L16 4 L20 0 L24 4 V22 L20 26 L16 22 L12 26 L8 22 L4 26 L0 22 Z" fill="${c}" ${K2}/><rect x="5" y="9" width="14" height="8" rx="2" fill="#fff" opacity=".85"/></g>`).join(""),
  carafe: `<path d="M34 18 H58 L54 30 Q72 44 70 66 Q68 90 46 90 Q24 90 24 66 Q22 44 40 30 Z" fill="#E6F4F8" ${K}/><path d="M27 58 Q46 52 67 58 Q68 88 46 88 Q26 88 27 58 Z" fill="#8FD3F0"/>`
    + `<path d="M34 18 H58 L54 30 Q72 44 70 66 Q68 90 46 90 Q24 90 24 66 Q22 44 40 30 Z" fill="none" ${K}/><path d="M58 18 Q68 16 66 26" fill="none" ${K2}/><path d="M34 46 Q30 58 32 70" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`
    + `<path d="M74 60 H90 L88 88 H76 Z" fill="#E6F4F8" ${K2}/><path d="M75 70 H89 L88 88 H76 Z" fill="#8FD3F0"/>`,
  bouteilles_eau: [8, 30, 52].map((x) => `<g transform="translate(${x} 12) scale(.5 .8)">${TART.bouteille}</g>`).join("")
    + `<path d="M6 50 H94 V84 H6 Z" fill="#DDF1FA" opacity=".55" ${K2}/><path d="M40 50 Q50 40 60 50" fill="none" ${K2}/>`,
  // Livraison 6, lot 7 : de nouvelles questions.
  feuille_dos: `<path d="M20 14 H80 V64 L58 90 H20 Z" fill="#fff" ${K}/><path d="M80 64 L58 90 Q52 72 54 62 Q66 68 80 64 Z" fill="#CFEFFA" ${K2}/>`
    + `<circle cx="64" cy="70" r="3.4" fill="#FFC145"/><path d="M58 78 Q61 74 65 76" fill="none" stroke="#34B37A" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M32 42 Q50 22 66 38" fill="none" stroke="#34B37A" stroke-width="5" stroke-linecap="round"/><path d="M68 26 L67 40 L54 38" fill="none" stroke="#34B37A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  feuille_neuve: `<path d="M30 26 H86 V90 H30 Z" fill="#E6E8EE" ${K2}/><path d="M25 21 H81 V85 H25 Z" fill="#F4F6FA" ${K2}/><path d="M20 16 H76 V80 H20 Z" fill="#fff" ${K}/>${sparkle(28, 28)}${sparkle(66, 66, 0.8)}`,
  assiette_peu: PLATE + `<path d="M34 74 Q38 58 52 60 Q66 60 68 74 Q50 80 34 74 Z" fill="#F2D27A" ${K2}/>` + [[40, 66], [48, 63], [46, 70], [55, 68], [61, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#8BCB78" stroke="${INK}" stroke-width="1.4"/>`).join("")
    + `<path d="M50 48 q-4 -5 0 -10 q4 -5 0 -10" fill="none" stroke="#C9CED8" stroke-width="3" stroke-linecap="round"/>`,
  assiette_trop: PLATE + `<path d="M12 74 Q12 52 26 46 Q26 26 42 22 Q50 8 62 20 Q78 24 76 44 Q90 52 88 74 Q50 84 12 74 Z" fill="#F2D27A" ${K}/>`
    + [[26, 60], [36, 48], [44, 34], [58, 30], [66, 44], [54, 50], [76, 58], [64, 66], [40, 68], [50, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#8BCB78" stroke="${INK}" stroke-width="1.4"/>`).join("")
    + [[30, 72, 20], [52, 40, -30], [72, 70, 10], [36, 58, 50]].map(([x, y, r]) => `<rect x="${x - 6}" y="${y - 2.4}" width="12" height="4.8" rx="2.4" transform="rotate(${r} ${x} ${y})" fill="#FF8C42" stroke="${INK}" stroke-width="1.4"/>`).join("")
    + `<circle cx="8" cy="86" r="3.2" fill="#8BCB78" stroke="${INK}" stroke-width="1.4"/><circle cx="93" cy="88" r="3.2" fill="#8BCB78" stroke="${INK}" stroke-width="1.4"/>`,
  serviette_tissu: `<path d="M50 8 L90 40 Q74 58 58 60 L64 92 H36 L42 60 Q26 58 10 40 Z" fill="#8FD3F0" ${K}/><path d="M30 26 L48 54 M70 26 L52 54 M18 36 L44 58 M82 36 L56 58" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M46 66 L43 88 M54 66 L57 88" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="36" y="52" width="28" height="11" rx="5.5" fill="#E6B84A" ${K2}/>`,
  serviettes_papier: [[14, 1], [9, .97], [4, .94], [-1, .91]].map(([dy], i) => `<path d="M10 ${54 + dy} L50 ${40 + dy} L90 ${54 + dy} L50 ${70 + dy} Z" fill="${i % 2 ? "#F4F6FA" : "#fff"}" ${K2}/>`).join("")
    + `<path d="M10 53 V68 L50 84 L90 68 V53" fill="none" ${K2}/><path d="M34 30 Q28 20 38 18 Q42 8 52 14 Q64 10 66 20 Q74 26 66 32 Q62 42 52 37 Q40 42 34 30 Z" fill="#fff" ${K2}/><path d="M42 24 L50 28 L46 33 M58 20 L54 27 L60 31" fill="none" stroke="#C9CED8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  pommes_vrac: APPLE(50, 36, 1.12) + APPLE(29, 68, 1.12, "#EE7A4E") + APPLE(71, 68, 1.12),
  pommes_barquette: APPLE(29, 50, 0.95) + APPLE(71, 50, 0.95) + APPLE(50, 46, 0.95) + `<path d="M6 58 H94 L86 84 Q85 88 80 88 H20 Q15 88 14 84 Z" fill="#E6E8EE" ${K}/>`
    + `<path d="M6 58 Q10 28 50 26 Q90 28 94 58 Z" fill="#CFEFFA" opacity=".45" ${K2}/><path d="M22 44 Q26 36 34 34 M76 36 Q84 42 85 50" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><rect x="38" y="66" width="24" height="14" rx="2" fill="#fff" ${K2}/><path d="M43 70 V76 M47 70 V76 M50 70 V76 M54 70 V76 M57 70 V76" stroke="${INK}" stroke-width="1.6"/>`,
  fusee_carton: `<path d="M30 62 L16 82 L32 82 Z M70 62 L84 82 L68 82 Z" fill="#E85D5D" ${K}/><path d="M42 84 L38 95 L46 91 L50 97 L54 91 L62 95 L58 84 Z" fill="#FF8C42" ${K2}/><path d="M32 32 H68 V84 H32 Z" fill="#D9AE74" ${K}/><path d="M32 32 L50 5 L68 32 Z" fill="#E85D5D" ${K}/>`
    + `<circle cx="50" cy="48" r="9.5" fill="#CFEFFA" ${K}/><path d="M32 68 H68" stroke="#B98A50" stroke-width="3"/><path d="M40 75 l3 -5 l3 5 l5 .6 l-4 3.4" fill="none" stroke="#FFD23F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${sparkle(16, 26)}${sparkle(84, 40, 0.8)}`,
  jeter_carton: BIN_GRIS + `<g transform="translate(50 20) rotate(-14)"><path d="M-22 -12 L0 -18 L22 -12 V8 L0 16 L-22 8 Z" fill="#D9AE74" ${K}/><path d="M-22 -12 L0 -5 L22 -12 M0 -5 V16" fill="none" ${K2}/></g>`,
  verres: GLASS(26, 60, "#FFC9D6") + GLASS(74, 60, "#CFE8B8") + GLASS(50, 56, "#BFE3F5") + [[12, 22, 6], [30, 14, 4.4], [82, 20, 5.6], [92, 34, 3.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#E9F8FD" stroke="#6FA9C4" stroke-width="2"/>`).join("") + sparkle(56, 18),
  gobelets: CUP(28, 62, 1.15) + CUP(56, 58, 1.15) + CUP(56, 50, 1.15) + CUP(56, 42, 1.15) + CUP(77, 77, 1.02, 96) + CUP(24, 30, 0.9, -24),
  cadeau_tissu: `<path d="M18 46 Q50 38 82 46 L78 88 Q50 94 22 88 Z" fill="#8E7CF0" ${K}/>` + [[32, 60], [50, 76], [68, 60], [34, 80], [66, 80], [50, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#FFD23F"/>`).join("")
    + `<path d="M50 42 Q30 40 20 24 Q34 14 46 30 Z M50 42 Q70 40 80 24 Q66 14 54 30 Z" fill="#A99BF5" ${K}/><path d="M18 46 Q40 48 50 42 Q60 48 82 46" fill="none" ${K2}/><circle cx="50" cy="38" r="7.5" fill="#8E7CF0" ${K2}/>`,
  piles_recharge: `<path d="M14 40 H70 Q76 40 76 46 V84 Q76 90 70 90 H14 Q8 90 8 84 V46 Q8 40 14 40 Z" fill="#3D4B66" ${K}/>` + BATTERY(28, 58, 0, "#34B37A") + BATTERY(56, 58, 0, "#34B37A") + `<path d="M8 68 H76 V84 Q76 90 70 90 H14 Q8 90 8 84 Z" fill="#5B6475" ${K2}/><circle cx="42" cy="79" r="3.6" fill="#8BE08B" ${K2}/>`
    + `<path d="M76 78 Q90 78 90 62 V50" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M83 36 H97 V44 Q97 50 90 50 Q83 50 83 44 Z" fill="#5B6475" ${K2}/><path d="M87 36 V28 M93 36 V28" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  // une LED (les anciennes, à filament, ne se recyclent pas) : un globe blanc, un pied à ailettes, un culot
  ampoule_led: `<path d="M17 42 Q17 7 50 7 Q83 7 83 42 Q83 46 79 47 H21 Q17 46 17 42 Z" fill="#FFF9E8" ${K}/><path d="M20 47 H80 L66 71 H34 Z" fill="#C9D2DC" ${K}/><path d="M33 50 L42 68 M45 50 L48 68 M56 50 L53 68 M67 50 L59 68" stroke="#7D889B" stroke-width="3.4" stroke-linecap="round"/>`
    + `<path d="M39 71 H61 V84 Q61 88 57 88 H43 Q39 88 39 84 Z" fill="#8D95A8" ${K}/><path d="M39.5 78 L60.5 75 M39.5 84 L60.5 81" stroke="${INK}" stroke-width="2.4"/><path d="M45 88 H55 L53 94 H47 Z" fill="${INK}"/><path d="M27 36 Q29 20 42 15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  grille_pain: `<path d="M26 30 V20 Q26 12 36 12 H42 Q50 12 50 20 V32 M52 32 V24 Q52 17 60 17 H64 Q72 17 72 25 V32" fill="#C98A3A" ${K2}/><path d="M12 48 Q12 30 28 30 H72 Q88 30 88 48 V78 Q88 84 82 84 H18 Q12 84 12 78 Z" fill="#E85D5D" ${K}/><path d="M22 84 V90 M78 84 V90" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    + `<path d="M24 38 H76" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="76" cy="66" r="6" fill="#F4F1EA" ${K2}/><path d="M34 44 L44 56 L36 62 L48 78" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  souliers: `<g transform="translate(6 6) rotate(-8 50 60)"><path d="M10 44 Q18 42 24 36 L36 48 Q46 54 58 56 Q66 58 66 66 V70 H10 Z" fill="#3D8BEA" ${K}/><path d="M8 69 H68 V75 Q68 78 65 78 H11 Q8 78 8 75 Z" fill="#fff" ${K2}/><path d="M32 48 L38 42 M39 52 L45 46" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`
    + `<g transform="translate(26 22) rotate(4 50 60)"><path d="M10 44 Q18 42 24 36 L36 48 Q46 54 58 56 Q66 58 66 66 V70 H10 Z" fill="#3D8BEA" ${K}/><path d="M8 69 H68 V75 Q68 78 65 78 H11 Q8 78 8 75 Z" fill="#fff" ${K2}/><path d="M32 48 L38 42 M39 52 L45 46" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`
    + `<path d="M34 42 Q40 26 50 30 Q62 34 58 54" fill="none" stroke="#FFD23F" stroke-width="3.4" stroke-linecap="round"/><path d="M50 30 Q42 18 52 16 Q56 22 50 30 Q60 18 65 25 Q62 32 50 30" fill="none" stroke="#FFD23F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  matelas: `<path d="M8 62 L30 34 H94 L78 62 Z" fill="#F4F1EA" ${K}/><path d="M8 62 H78 V82 Q78 86 74 86 H12 Q8 86 8 82 Z" fill="#E6E8EE" ${K}/><path d="M78 62 L94 34 V54 L78 85 Z" fill="#C9CED8" ${K}/>`
    + `<path d="M40 34 L20 62 M56 34 L38 62 M72 34 L56 62" stroke="#9AC7E8" stroke-width="4"/><path d="M8 72 H78" stroke="#9AC7E8" stroke-width="3"/><ellipse cx="62" cy="50" rx="9" ry="4.6" fill="#D9C39A"/>`
    + `<path d="M50 44 q-8 -3 0 -6 q8 -3 0 -6 q-8 -3 0 -6 q8 -3 0 -6 q-8 -3 0 -6" fill="none" stroke="#5B6475" stroke-width="3" stroke-linecap="round"/>`,
  drap: `<path d="M10 24 Q50 14 90 24 V80 Q80 88 70 80 Q60 90 50 82 Q40 90 30 80 Q20 88 10 80 Z" fill="#CFE0FA" ${K}/><path d="M24 26 V74 M44 24 V66 M64 24 V72 M80 26 V70" stroke="#9AB6E8" stroke-width="3" stroke-linecap="round"/>`
    + `<ellipse cx="36" cy="46" rx="9" ry="7" fill="#FDF9F1" ${K2}/><ellipse cx="66" cy="60" rx="7" ry="8.6" fill="#FDF9F1" ${K2}/><path d="M28 44 l-4 -3 M44 50 l4 3 M66 51 l1 -5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  huile: `<path d="M30 12 H46 V26 Q58 32 58 46 V84 Q58 92 50 92 H26 Q18 92 18 84 V46 Q18 32 30 26 Z" fill="#F4FAFC" ${K}/><path d="M20 46 H56 V84 Q56 90 50 90 H26 Q20 90 20 84 Z" fill="#D99A2B"/><rect x="28" y="6" width="20" height="9" rx="3" fill="#E85D5D" ${K2}/><path d="M26 54 V80" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>`
    + `<path d="M64 62 H94 L89 92 H69 Z" fill="#E85D5D" ${K2}/><path d="M68 62 L66 42 M75 62 V38 M82 62 L84 40 M89 62 L93 46" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M68 62 L66 42 M75 62 V38 M82 62 L84 40 M89 62 L93 46" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/><path d="M64 62 H94 L93 68 H65 Z" fill="#E85D5D"/>`,
  // Le centre de tri : les caisses et l'aimant.
  caisse_plastique: CRATE("#3D8BEA", TART.bouteille),
  caisse_metal: CRATE("#9AA3B5", MAGNET),
  caisse_papier: CRATE("#C8955F", TART.carton),
  aimant: MAGNET,
  // Gommettes.
  sticker_boucle: `<circle cx="50" cy="50" r="38" fill="#D5F0E1" ${K}/>${RECYCLE(50, 52, 1.9)}`,
};

export const dartSVG = (id: string) => image(`dechets/${id}`) ? picto(`dechets/${id}`)
  : `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">${DART[id] ?? ""}</svg>`;

// La rue : le trottoir, la route, le camion (l'arrière à gauche) et l'éboueur. La zone du lève-conteneur reçoit la
// poubelle glissée par l'enfant.
export const RUE = { w: 320, h: 170, lift: { x: 146, y: 54, w: 60, h: 76 }, bin: { x: 16, y: 58, s: 62 } };
// La rue peinte (livraison 4 bis) : le fond et l'éboueur, dans le même cadre que le tracé ; la zone où l'on dépose la
// poubelle reste la même. Lot D (retours de l'essai) : le camion est une marionnette peinte, en pièces
// (scripts/illustration/marionnettes.py) : la caisse, deux roues qui tournent quand il roule, et le lève-conteneur qui
// tourne autour de son axe en emportant la poubelle. L'éboueur recule un peu : la poubelle s'accroche juste devant lui.
const RUE_PEINTE = ["dechets/rue-fond", "dechets/rue-eboueur"];
const CAMION_PIECES = ["marionnettes/camion-caisse", "marionnettes/camion-roue", "marionnettes/camion-bras"];
export const EBOUEUR_RECUL = -26;
/** Le camion en pièces : l'axe du lève-conteneur, le milieu de la poubelle accrochée, les deux roues (unités de la rue). */
export function camionPieces() {
  const i = image("marionnettes/camion-bras")?.infos ?? {};
  const n = (k: string, d: number) => Number(i[k] ?? d);
  return { axe: [n("axeX", 176), n("axeY", 72)] as [number, number], accroche: [n("accrocheX", 147), n("accrocheY", 98)] as [number, number],
    roues: [[n("roue1X", 206), n("roueY", 124)], [n("roue2X", 282), n("roueY", 124)]] as [number, number][], rayon: n("roueR", 11) };
}
export const rueSVG = () => {
  if (![...RUE_PEINTE, ...CAMION_PIECES].every((n) => image(n))) return rueTrace();
  const c = camionPieces();
  const roue = (k: number) => `<g class="droue" data-x="${c.roues[k][0]}" data-y="${c.roues[k][1]}"><g transform="translate(${c.roues[k][0] - c.roues[0][0]} 0)">${calqueSVG("marionnettes/camion-roue", 0, 0, 1)}</g></g>`;
  return `<svg viewBox="0 0 ${RUE.w} ${RUE.h}" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">`
    + calqueSVG("dechets/rue-fond", 0, 0, 1)
    + `<g class="deboueur" transform="translate(${EBOUEUR_RECUL} 0)">${calqueSVG("dechets/rue-eboueur", 0, 0, 1)}</g>`
    + `<g class="dtruck">${calqueSVG("marionnettes/camion-caisse", 0, 0, 1)}${roue(0)}${roue(1)}<g class="dbras">${calqueSVG("marionnettes/camion-bras", 0, 0, 1)}</g></g>`
    + `<rect class="dlift" x="${RUE.lift.x}" y="${RUE.lift.y}" width="${RUE.lift.w}" height="${RUE.lift.h}" rx="10" fill="rgba(255,193,69,.0)" stroke="none"/></svg>`;
};
// Le tracé de la rue : la source de la rue peinte (atelier), et le secours.
export const rueTrace = () => `<svg viewBox="0 0 ${RUE.w} ${RUE.h}" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">`
  + `<g class="dfond"><g opacity=".55"><path d="M6 112 V70 L30 50 L54 70 V112 Z" fill="#FFF2D6" ${K2}/><rect x="22" y="84" width="16" height="28" fill="#C8955F" ${K2}/><path d="M62 112 V60 H104 V112 Z" fill="#E6E2D8" ${K2}/><rect x="70" y="70" width="10" height="10" fill="#9AC7E8"/><rect x="86" y="70" width="10" height="10" fill="#9AC7E8"/></g>`
  + `<rect x="0" y="112" width="${RUE.w}" height="14" fill="#E6E2D8"/><path d="M0 126 H${RUE.w}" stroke="${INK}" stroke-width="2.4"/>`
  + `<rect x="0" y="126" width="${RUE.w}" height="44" fill="#B7BDC9"/><path d="M8 150 H${RUE.w}" stroke="#fff" stroke-width="3" stroke-dasharray="16 12"/></g>`
  + `<g class="dtruck"><g transform="translate(176 25) scale(1.25)">${TRUCK.replace(/stroke-width="3"/g, 'stroke-width="2.4"')}</g>`
  + `<path d="M162 98 H178 V126 H162 Z" fill="#9AA3B5" ${K2}/><path d="M164 105 H176 M164 113 H176" stroke="${INK}" stroke-width="1.6"/></g>`
  + `<g class="deboueur" transform="translate(100 66) scale(.62)">${EBOUEUR}</g>`
  + `<rect class="dlift" x="${RUE.lift.x}" y="${RUE.lift.y}" width="${RUE.lift.w}" height="${RUE.lift.h}" rx="10" fill="rgba(255,193,69,.0)" stroke="none"/>`
  + `</svg>`;

// Gommettes : le camion poubelle, la boucle du recyclage, la gourde.
export const dechetsStickerSVG = (ref?: string) => {
  const id = ref === "boucle" ? "sticker_boucle" : ref === "gourde" ? "gourde" : "camion";
  const art = image(`dechets/${id}`) ? pictoSVG(`dechets/${id}`, 13, 13, 0.44) : `<g transform="translate(13 13) scale(.44)">${DART[id]}</g>`;
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="27" fill="#E3F5EC"/>${art}</svg>`;
};
