// Le théâtre de Pico, animé (retours de l'essai, lot F) : au lieu de deux images, une petite scène de théâtre. Le rideau
// s'ouvre, puis les personnages jouent la situation pendant que Plume la raconte.
// - « Comment se sent… ? » : le visage reste neutre pendant la scène (c'est à l'enfant de deviner) ; après la bonne
//   réponse, l'émotion paraît sur la scène (la figurine de l'émotion, en fondu, et un petit geste).
// - « Que peux-tu faire pour l'aider ? » : le personnage montre son émotion ; après la bonne réponse, l'aide se joue
//   (on cherche le doudou avec lui, on lui prête une lampe…) et il retrouve le sourire.
// - L'émotion cachée : le personnage sourit ; après la bonne réponse, son sourire laisse voir ce qu'il ressent.
// - Les goûts : il pense à ce qu'il aime ; après la bonne réponse, il va le prendre.
// - « Où va-t-il chercher ? » : il range son objet et sort ; un autre le déplace ; il revient. Après la bonne réponse, il
//   va chercher là où il croit que c'est.
// - La boîte surprise : on regarde dedans (surprise !), puis le personnage arrive sans avoir rien vu ; après la bonne
//   réponse, sa bulle montre ce qu'il croit.
// Toucher la scène, ou l'oreille, la rejoue ; une erreur la rejoue aussi, pendant que Plume redit l'histoire.
// Les peintures : scripts/illustration/theatre_scene.py (les trois toiles de fond avec le plancher, le cadre du théâtre,
// les deux rideaux, le diable de la boîte et l'éclair) ; les personnages sont les figurines du théâtre (figurines.py) ;
// les accessoires, les images de l'imagier.
// « Réduire les animations » : la scène montre tout de suite sa dernière image (le rideau ouvert, la situation jouée) ;
// après la réponse, la fin se pose d'un coup, sans fondu ni geste.
import { image, srcDe } from "../design/dessins";
import { mouvementReduit, scene, type Etat, type Geste, type Piece, type Scene } from "../design/marionnette";
import { imageImagier } from "../imagier";
import { urlImage } from "../images";
import { h } from "../ui";

export type Fond = "jour" | "maison" | "nuit";
type Who = "pico" | "basile" | "mona" | "rico" | "kiki" | "octave" | "plume";
type Emo = "joie" | "triste" | "colere" | "peur" | "surprise" | "decu";
type Visage = Emo | "neutre";

// La géométrie de la peinture (theatre_scene.py), en unités du repère : 280 × 160, peint trois fois plus grand.
export const TH = { cadre: [280, 160] as [number, number], k: 3, ouverture: [16, 15, 264, 142] as const, fondBas: 104, avant: 142, sol: 134 };
/** Le rideau s'ouvre (ms) ; la situation commence un peu avant qu'il soit tout à fait ouvert. */
export const RIDEAU_MS = 700;
const DEBUT = RIDEAU_MS - 150;
const FIG = [220, 270] as const; // le cadre commun des figurines (figurines.py)
const ACTEUR = 76;               // la hauteur de ce cadre sur la scène : les personnages font environ 50 unités

const r1 = (n: number) => Math.round(n * 10) / 10;
const imgTag = (href: string, x: number, y: number, l: number, ht: number) =>
  `<image href="${href}" x="${r1(x)}" y="${r1(y)}" width="${r1(l)}" height="${r1(ht)}" preserveAspectRatio="none"/>`;
const retourne = (x: number, s: string) => `<g transform="translate(${r1(2 * x)} 0) scale(-1 1)">${s}</g>`;

/** Une figurine debout : (x, y) le milieu du bas de son cadre (le sol sous ses pieds) ; ht, la hauteur de son cadre. */
export function figurineSVG(nom: string, x: number, y: number, ht = ACTEUR, flip = false): string {
  const im = image(nom);
  if (!im) return "";
  const k = ht / FIG[1];
  const [bx, by, bl, bh] = im.boite;
  const s = imgTag(srcDe(im), x - (FIG[0] * k) / 2 + bx * k, y - ht + by * k, bl * k, bh * k);
  return flip ? retourne(x, s) : s;
}
/** Un objet de l'imagier (images de 320 × 320, le dessin entre 20 et 300) : taille, celle du dessin ; (x, y) le milieu
 *  de son bas (posé au sol) ou, avec centre, son milieu. */
export function objetSVG(e: string, x: number, y: number, taille: number, o: { flip?: boolean; centre?: boolean } = {}): string {
  const im = imageImagier(e);
  if (!im) return "";
  const k = taille / 280, l = 320 * k;
  const s = imgTag(urlImage(im.fichier), x - l / 2, o.centre ? y - l / 2 : y - 300 * k, l, l);
  return o.flip ? retourne(x, s) : s;
}
/** Un accessoire peint pour le théâtre (le diable, l'éclair) : ht, la hauteur de son dessin ; (x, y) le milieu de son bas. */
function peintSVG(nom: string, x: number, y: number, ht: number): string {
  const im = image(nom);
  if (!im) return "";
  const [, , bl, bh] = im.boite;
  const l = (bl * ht) / bh;
  return imgTag(srcDe(im), x - l / 2, y - ht, l, ht);
}
type Opts = { flip?: boolean; centre?: boolean; pivot?: [number, number]; etat?: Partial<Etat> };
// Un ami qui joue aussi (neutre, sauf s'il a une raison d'être autrement) ; il arrive de la droite, sauf autre état.
const ami = (nom: Who, x: number, o: { y?: number; ht?: number; visage?: Visage; etat?: Partial<Etat>; flip?: boolean } = {}): Piece =>
  ({ nom, svg: figurineSVG(`figurines/${nom}-${o.visage ?? "neutre"}`, x, o.y ?? 130, o.ht ?? 66, o.flip), pivot: [x, o.y ?? 130], etat: o.etat ?? { x: 110 } });
const objet = (nom: string, e: string, x: number, y: number, taille: number, o: Opts = {}): Piece =>
  ({ nom, svg: objetSVG(e, x, y, taille, o), pivot: o.pivot ?? [x, o.centre ? y : y - taille / 2], etat: o.etat });
// Se montrer : de petit et transparent à sa place (la pièce part de { o: 0, s: 0.5 }) ; s'effacer.
const parait = (p: string, de: number, ms = 380, courbe: Geste["courbe"] = "sortie"): Geste => ({ p, de, a: de + ms, vers: { o: 1, s: 1 }, courbe });
const efface = (p: string, de: number, ms = 300): Geste => ({ p, de, a: de + ms, vers: { o: 0 } });
// Marcher jusqu'à x (un décalage), en se dandinant ; porter un objet en marchant (sans tourner avec).
const marche = (p: string, de: number, a: number, x: number, pas = 420): Geste => ({ p, de, a, vers: { x }, courbe: "lin", vague: { r: 2.5, y: 1.6, periode: pas } });
const porte = (p: string, de: number, a: number, x: number, pas = 420): Geste => ({ p, de, a, vers: { x }, courbe: "lin", vague: { y: 1.6, periode: pas } });
// Un tout petit dans un panier : on ne voit que ce qui dépasse du bord (bord : sa hauteur dans la scène).
const dansLePanier = (nom: string, x: number, bord: number, figurine: string, ht: number): Piece =>
  ({ nom, svg: `<defs><clipPath id="bord-${nom}"><rect x="${x - 40}" y="${bord - 60}" width="80" height="60"/></clipPath></defs><g clip-path="url(#bord-${nom})">${figurineSVG(figurine, x, bord + ht * 0.36, ht)}</g>`, pivot: [x, bord], etat: undefined });
const fenetre = (x: number): Piece => objet("fenetre", "🪟", x, 50, 30, { centre: true });
// Une bulle de pensée (sa petite queue en bas à gauche) et ce qu'elle contient, qui paraissent ensemble.
const bulle = (x: number, y: number, taille = 42, etat: Partial<Etat> = { o: 0, s: 0.4 }): Piece =>
  objet("bulle", "💭", x, y, taille, { centre: true, pivot: [x - taille * 0.32, y + taille * 0.4], etat });
const pense = (nom: string, e: string, x: number, y: number, taille = 20, etat: Partial<Etat> = { o: 0, s: 0.4 }): Piece =>
  objet(nom, e, x, y, taille, { centre: true, etat });
// Le chien aboie : trois arcs qui partent de sa gueule.
const aboie = (x: number, y: number) => `<g fill="none" stroke="#4A3F4F" stroke-width="2.2" stroke-linecap="round">`
  + `<path d="M${x} ${y - 5}q4 5 0 10"/><path d="M${x + 6} ${y - 9}q6 9 0 18"/><path d="M${x + 12} ${y - 13}q8 13 0 26"/></g>`;
// La pluie : des traits en quinconce qui tombent (une animation CSS de quelques secondes, arrêtée avec « Réduire les
// animations ») ; sur toute la scène, ou sous un nuage (dans le rectangle x0..x1, y0..y1).
let pluies = 0;
function pluieSVG(x0 = 16, x1 = 264, y0 = 15, y1 = 142): string {
  let s = "";
  for (let j = 0, y = y0 - 44; y < y1; y += 22, j++) for (let x = x0 + 6 + (j % 2 ? 7 : 0); x < x1 - 2; x += 14) s += `<path d="M${x} ${y}l-2.4 7.5"/>`;
  const id = `tpluie${++pluies}`;
  return `<defs><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath></defs>`
    + `<g class="t-pluie" clip-path="url(#${id})"><g class="t-pluie-g" fill="none" stroke="#86ADDB" stroke-width="1.4" stroke-linecap="round" opacity=".9">${s}</g></g>`;
}
const voile = (couleur: string) => `<rect x="16" y="15" width="248" height="127" fill="${couleur}"/>`;
// Une petite gerbe d'étincelles (celle du décor vivant), autour d'un point : les pièces, et leurs gestes à partir de « de ».
function eclats(nom: string, x: number, y: number, de: number, taille = 12, n = 4): { pieces: Piece[]; gestes: Geste[] } {
  const im = image("vivant/etincelle");
  if (!im) return { pieces: [], gestes: [] };
  const [, , bl, bh] = im.boite;
  const k = taille / Math.max(bl, bh), d = taille * 1.6;
  const pieces: Piece[] = [], gestes: Geste[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI + 0.4, p = `${nom}${i}`;
    pieces.push({ nom: p, svg: imgTag(srcDe(im), x - (bl * k) / 2, y - (bh * k) / 2, bl * k, bh * k), pivot: [x, y], etat: { o: 0, s: 0.3 } });
    gestes.push({ p, de: de + i * 60, a: de + i * 60 + 260, vers: { o: 1, s: 1, x: Math.cos(a) * d * 0.5, y: Math.sin(a) * d * 0.5 }, courbe: "sortie" });
    gestes.push({ p, de: de + i * 60 + 300, a: de + i * 60 + 620, vers: { o: 0, s: 0.6, x: Math.cos(a) * d, y: Math.sin(a) * d }, courbe: "entree" });
  }
  return { pieces, gestes };
}

/** Une pièce de théâtre : le décor, le héros (son visage pendant la scène, et celui qu'il montre après la bonne réponse,
 *  au moment finA), les autres pièces, la scène, et ce qui se joue après la bonne réponse. */
export interface Spectacle {
  fond: Fond;
  heros: { who: Who; x: number; y?: number; flip?: boolean; etat?: Partial<Etat>; debut: Visage; fin?: Visage; finA?: number };
  /** les pièces, du fond vers le devant ; « heros » marque la place du héros */
  pieces: (Piece | "heros")[];
  /** la situation (ms depuis son début, un peu avant que le rideau soit tout à fait ouvert) */
  gestes: Geste[];
  /** après la bonne réponse (ms depuis la réponse) */
  apres?: Geste[];
}
type Brouillon = Omit<Spectacle, "heros"> & { heros: Omit<Spectacle["heros"], "who" | "debut"> };

// La tour de Rico : trois briques l'une sur l'autre, et où chacune tombe.
const TOMBEES: Partial<Etat>[] = [{ x: -6, r: -18 }, { x: -22, y: 19, r: -70 }, { x: -40, y: 38, r: -110 }];
const briques = (etat: (i: number) => Partial<Etat>) => [0, 1, 2].map((i) => objet(`brique${i}`, "🧱", 168, 137.5 - i * 19.5, 20, { etat: etat(i) }));
// La glace de Basile, tombée par terre.
const flaque = (x: number) => ({ nom: "flaque", svg: `<ellipse cx="${x}" cy="135.6" rx="9.5" ry="2.6" fill="#FFF1D9" stroke="#D9B98C" stroke-width=".8"/>`, pivot: [x, 135.6] as [number, number] });

// ---------------------------------------------------------------------------------------------------------------------
// « Comment se sent… ? » (theatre.ts, CAUSES) : le visage neutre, puis l'émotion.
const CAUSES: Record<string, () => Brouillon> = {
  // Basile arrive avec sa glace ; elle glisse, tombe et s'écrase par terre ; il la regarde.
  glace: () => ({ fond: "jour", heros: { x: 118, etat: { x: -150 } }, pieces: [
    "heros", { ...flaque(146), etat: { o: 0, s: 0.3 } }, objet("glace", "🍦", 133, 111, 18, { etat: { x: -150 } }),
  ], gestes: [
    marche("heros", 0, 1100, 0), porte("glace", 0, 1100, 0),
    { p: "glace", de: 1200, a: 1400, vers: { r: 28 }, courbe: "sortie" },
    { p: "glace", de: 1400, a: 2000, vers: { x: 12, y: 25, r: 172 }, courbe: "chute" },
    { p: "flaque", de: 1900, a: 2200, vers: { o: 1, s: 1 }, courbe: "sortie" },
    { p: "heros", de: 2150, a: 2550, vers: { r: 4 } },
  ] }),
  // Le gâteau paraît ; les amis de Mona arrivent et chantent (les notes de musique montent).
  anniversaire: () => ({ fond: "maison", heros: { x: 92 }, pieces: [
    fenetre(150), objet("ballon1", "🎈", 34, 82, 24), objet("ballon2", "🎈", 54, 76, 22),
    "heros",
    objet("gateau", "🎂", 141, 138, 28, { etat: { o: 0, s: 0.5 } }),
    ami("pico", 198), ami("rico", 238),
    pense("note1", "🎶", 198, 62, 18, { o: 0, s: 0.5 }), pense("note2", "🎵", 238, 58, 16, { o: 0, s: 0.5 }),
  ], gestes: [
    parait("gateau", 150, 450, "rebond"),
    marche("pico", 300, 1500, 0), marche("rico", 450, 1650, 0),
    parait("note1", 1800), { p: "note1", de: 2180, a: 3800, vers: { y: 0 }, courbe: "lin", vague: { y: 3, periode: 640 } },
    parait("note2", 2050), { p: "note2", de: 2430, a: 3800, vers: { y: 0 }, courbe: "lin", vague: { y: 3, periode: 700 } },
  ] }),
  // Un très gros chien arrive devant Pico et aboie fort, deux fois.
  chien: () => ({ fond: "jour", heros: { x: 204 }, pieces: [
    "heros",
    objet("chien", "🐕", 104, 137, 64, { flip: true, pivot: [104, 137], etat: { x: -160 } }),
    { nom: "aboie", svg: aboie(140, 90), pivot: [138, 90], etat: { o: 0, s: 0.6 } },
  ], gestes: [
    { p: "chien", de: 0, a: 1300, vers: { x: 0 }, courbe: "sortie", vague: { y: 2.2, periode: 300 } },
    { p: "chien", de: 1500, a: 1640, vers: { s: 1.07 }, courbe: "sortie" }, { p: "chien", de: 1640, a: 1800, vers: { s: 1 } },
    { p: "aboie", de: 1500, a: 1700, vers: { o: 1, s: 1 }, courbe: "sortie" }, { p: "aboie", de: 1800, a: 2050, vers: { o: 0.15, s: 0.8 } },
    { p: "chien", de: 2250, a: 2390, vers: { s: 1.07 }, courbe: "sortie" }, { p: "chien", de: 2390, a: 2550, vers: { s: 1 } },
    { p: "aboie", de: 2250, a: 2450, vers: { o: 1, s: 1 }, courbe: "sortie" },
  ] }),
  // Rico pose ses briques l'une sur l'autre ; un pied arrive et fait tomber la tour exprès.
  tour: () => ({ fond: "maison", heros: { x: 86 }, pieces: [
    fenetre(222), "heros", ...briques(() => ({ y: -70, o: 0 })), objet("pied", "🦶", 212, 138, 32, { etat: { x: 110 } }),
  ], gestes: [
    ...[0, 1, 2].flatMap((i): Geste[] => [
      { p: "heros", de: 50 + i * 470, a: 250 + i * 470, vers: { r: 4 } }, { p: "heros", de: 250 + i * 470, a: 480 + i * 470, vers: { r: 0 } },
      { p: `brique${i}`, de: 150 + i * 470, a: 151 + i * 470, vers: { o: 1 } },
      { p: `brique${i}`, de: 150 + i * 470, a: 560 + i * 470, vers: { y: 0 }, courbe: "chute" },
    ]),
    { p: "pied", de: 1900, a: 2300, vers: { x: 0 }, courbe: "sortie" },
    { p: "pied", de: 2300, a: 2420, vers: { x: -16 }, courbe: "entree" },
    { p: "brique2", de: 2400, a: 3000, vers: TOMBEES[2], courbe: "chute" },
    { p: "brique1", de: 2430, a: 2950, vers: TOMBEES[1], courbe: "chute" },
    { p: "brique0", de: 2460, a: 2800, vers: TOMBEES[0] },
    { p: "pied", de: 2800, a: 3200, vers: { x: 36 }, courbe: "doux" },
  ] }),
  // La boîte de Kiki tremble… et un clown en sort d'un coup, sur son ressort : boing !
  diable: () => ({ fond: "maison", heros: { x: 86 }, pieces: [
    fenetre(222), "heros",
    { nom: "diable", svg: peintSVG("theatre/diable", 186, 128, 46), pivot: [186, 128], etat: { y: 34, o: 0 } },
    objet("boite", "🎁", 186, 138, 40, { pivot: [186, 138] }),
  ], gestes: [
    { p: "boite", de: 900, a: 1900, vers: { r: 0 }, courbe: "lin", vague: { r: 5, periode: 220 } },
    { p: "diable", de: 2100, a: 2130, vers: { o: 1 } }, { p: "diable", de: 2100, a: 2450, vers: { y: -12 }, courbe: "rebond" },
    { p: "boite", de: 2100, a: 2220, vers: { y: 2 } }, { p: "boite", de: 2220, a: 2400, vers: { y: 0 } },
    { p: "diable", de: 2450, a: 3400, vers: { r: 0 }, courbe: "lin", vague: { r: 9, periode: 300 } },
  ] }),
  // Octave pense à son doudou (une bulle) et le cherche : à gauche, à droite… pas de doudou.
  doudou: () => {
    const suit = (de: number, a: number, x: number): Geste[] => [marche("heros", de, a, x), porte("bulle", de, a, x), porte("doudou", de, a, x)];
    return { fond: "maison", heros: { x: 128 }, pieces: [fenetre(52), objet("lit", "🛏", 224, 138, 70), "heros", bulle(164, 58), pense("doudou", "🧸", 167, 55)],
      gestes: [parait("bulle", 250), parait("doudou", 380), ...suit(900, 1500, -44), ...suit(1700, 2400, 32), ...suit(2600, 3000, 0)] };
  },
  // La nuit, près de son nid : un gros nuage arrive, un éclair, et le tonnerre gronde (le nuage tremble).
  orage: () => ({ fond: "nuit", heros: { x: 112 }, pieces: [
    objet("nid", "🪹", 204, 138, 28), "heros",
    { nom: "eclair", svg: peintSVG("theatre/eclair", 160, 110, 40), pivot: [160, 90], etat: { o: 0 } },
    objet("nuage", "🌧", 150, 56, 60, { centre: true, etat: { x: -210 } }),
    { nom: "eclat", svg: voile("#FFFBEA"), etat: { o: 0 } },
  ], gestes: [
    { p: "nuage", de: 150, a: 1500, vers: { x: 0 }, courbe: "doux" },
    { p: "eclair", de: 1800, a: 1860, vers: { o: 1 } },
    { p: "eclat", de: 1800, a: 1880, vers: { o: 0.42 }, courbe: "sortie" }, { p: "eclat", de: 1880, a: 2450, vers: { o: 0 } },
    { p: "nuage", de: 1850, a: 2800, vers: { x: 0 }, courbe: "lin", vague: { r: 2, y: 1.6, periode: 200 } },
  ] }),
  // Mona a peint un tableau ; ses amis arrivent et applaudissent.
  dessin: () => ({ fond: "maison", heros: { x: 84 }, pieces: [
    "heros", objet("palette", "🎨", 126, 139, 16), pense("tableau", "🖼", 148, 84, 40, { o: 0, s: 0.5 }),
    ami("pico", 204), ami("rico", 242),
    pense("bravo1", "👏", 204, 62, 18, { o: 0, s: 0.5 }), pense("bravo2", "👏", 242, 60, 18, { o: 0, s: 0.5 }),
  ], gestes: [
    parait("tableau", 200, 450, "rebond"),
    marche("pico", 800, 1900, 0), marche("rico", 950, 2050, 0),
    parait("bravo1", 2200), { p: "bravo1", de: 2580, a: 3800, vers: { s: 1 }, courbe: "lin", vague: { y: 2.5, periode: 260 } },
    parait("bravo2", 2330), { p: "bravo2", de: 2710, a: 3800, vers: { s: 1 }, courbe: "lin", vague: { y: 2.5, periode: 280 } },
  ] }),
  // Basile fait rebondir son ballon ; une main arrive, l'attrape et l'emporte.
  ballon: () => ({ fond: "jour", heros: { x: 106 }, pieces: [
    "heros", objet("ballon", "⚽", 146, 137, 18), objet("main", "✋", 178, 126, 26, { centre: true, etat: { r: -90, x: 120 } }),
  ], gestes: [
    { p: "ballon", de: 300, a: 640, vers: { y: -20 }, courbe: "sortie" }, { p: "ballon", de: 640, a: 980, vers: { y: 0 }, courbe: "entree" },
    { p: "ballon", de: 1050, a: 1390, vers: { y: -20 }, courbe: "sortie" }, { p: "ballon", de: 1390, a: 1730, vers: { y: 0 }, courbe: "entree" },
    { p: "main", de: 1900, a: 2350, vers: { x: -8 }, courbe: "sortie" },
    { p: "ballon", de: 2420, a: 2560, vers: { y: -5 }, courbe: "sortie" },
    { p: "main", de: 2600, a: 3200, vers: { x: 64 }, courbe: "doux" },
    { p: "ballon", de: 2600, a: 3200, vers: { x: 72 }, courbe: "doux" },
    { p: "heros", de: 2700, a: 3100, vers: { r: 5 } },
  ] }),
  // Pico arrive près de son lit… et un ballon rouge sort de sous l'oreiller.
  oreiller: () => ({ fond: "maison", heros: { x: 78, etat: { x: -120 } }, pieces: [
    fenetre(232), objet("ballon", "🎈", 166, 112, 32, { etat: { y: 24, o: 0 } }), objet("lit", "🛏", 178, 139, 80), "heros",
  ], gestes: [
    marche("heros", 0, 1300, 0), marche("heros", 1500, 1950, 18),
    { p: "ballon", de: 2250, a: 2280, vers: { o: 1 } }, { p: "ballon", de: 2250, a: 2700, vers: { y: -10 }, courbe: "rebond" },
    { p: "ballon", de: 2700, a: 3800, vers: { y: -10 }, courbe: "lin", vague: { r: 4, periode: 900 } },
  ] }),
  // Octave pense au parc (le toboggan, dans une bulle) ; un nuage arrive, le ciel s'assombrit, il pleut fort.
  pluie: () => ({ fond: "jour", heros: { x: 100 }, pieces: [
    { nom: "gris", svg: voile("#4A5A78"), etat: { o: 0 } },
    "heros", bulle(146, 58, 44), pense("toboggan", "🛝", 150, 55, 24),
    objet("nuage", "🌧", 220, 50, 58, { centre: true, etat: { x: 100 } }),
    { nom: "pluie", svg: pluieSVG(), etat: { o: 0 } },
  ], gestes: [
    parait("bulle", 250), parait("toboggan", 380),
    { p: "nuage", de: 1300, a: 2300, vers: { x: 0 }, courbe: "doux" },
    { p: "gris", de: 1500, a: 2500, vers: { o: 0.3 } },
    { p: "pluie", de: 2200, a: 2700, vers: { o: 1 } },
    { p: "bulle", de: 3000, a: 3500, vers: { o: 0.45, s: 0.85 } }, { p: "toboggan", de: 3000, a: 3500, vers: { o: 0.45, s: 0.85 } },
  ] }),
};

// ---------------------------------------------------------------------------------------------------------------------
// « Que peux-tu faire pour l'aider ? » (theatre.ts, HELP) : il montre son émotion ; après la bonne réponse, l'aide se
// joue et il retrouve le sourire (au moment finA).
const AIDES: Record<string, () => Brouillon> = {
  // On cherche le doudou avec lui : la loupe passe, le doudou sort de sous le lit et revient dans ses bras.
  "aide-doudou": () => ({ fond: "maison", heros: { x: 110, fin: "joie", finA: 2400 }, pieces: [
    fenetre(52), objet("doudou", "🧸", 186, 134, 18, { etat: { y: 22, o: 0 } }), objet("lit", "🛏", 226, 138, 70),
    "heros", bulle(146, 58), pense("pense", "🧸", 149, 55),
    objet("loupe", "🔎", 70, 92, 26, { centre: true, etat: { x: -120 } }),
  ], gestes: [parait("bulle", 250), parait("pense", 380)], apres: [
    { p: "loupe", de: 0, a: 600, vers: { x: 0 }, courbe: "sortie" },
    { p: "loupe", de: 650, a: 1350, vers: { x: 104, y: 20 }, courbe: "doux" },
    { p: "doudou", de: 1350, a: 1400, vers: { o: 1 } }, { p: "doudou", de: 1350, a: 1700, vers: { y: -6 }, courbe: "rebond" },
    efface("loupe", 1600), efface("bulle", 1750), efface("pense", 1750),
    { p: "doudou", de: 1800, a: 2350, vers: { x: -60, y: -22 }, courbe: "doux" },
  ] }),
  // Un câlin : Pico arrive, la serre contre lui, et un pansement se pose.
  "aide-genou": () => ({ fond: "jour", heros: { x: 110, fin: "joie", finA: 2500 }, pieces: [
    objet("caillou", "🪨", 166, 140, 16), "heros", ami("basile", 210, { y: 132, ht: 70 }),
    pense("calin", "🤗", 160, 70, 20), pense("pansement", "🩹", 100, 124, 14),
  ], gestes: [], apres: [
    marche("basile", 0, 1100, -46), parait("calin", 1200),
    { p: "basile", de: 1300, a: 1600, vers: { r: -7 } }, { p: "basile", de: 1900, a: 2200, vers: { r: 0 } },
    parait("pansement", 1900, 380, "rebond"),
  ] }),
  // On la reconstruit ensemble : Basile arrive, et les briques remontent l'une sur l'autre.
  "aide-tour": () => ({ fond: "maison", heros: { x: 86, fin: "joie", finA: 2600 }, pieces: [
    fenetre(222), "heros", ...briques((i) => TOMBEES[i]), ami("basile", 226), pense("ensemble", "🤝", 140, 64, 22),
  ], gestes: [], apres: [
    marche("basile", 0, 1100, 0),
    { p: "brique0", de: 1100, a: 1500, vers: { x: 0, y: 0, r: 0 }, courbe: "sortie" },
    { p: "brique1", de: 1450, a: 1900, vers: { x: 0, y: 0, r: 0 }, courbe: "sortie" },
    { p: "brique2", de: 1800, a: 2300, vers: { x: 0, y: 0, r: 0 }, courbe: "sortie" },
    parait("ensemble", 2300),
  ] }),
  // Une lampe de poche : elle arrive, s'allume, et la nuit fait moins peur.
  "aide-noir": () => ({ fond: "nuit", heros: { x: 132, fin: "joie", finA: 1500 }, pieces: [
    "heros",
    { nom: "noir", svg: voile("#0B1022"), etat: { o: 0.42 } },
    { nom: "faisceau", svg: `<path d="M214 92L118 72L118 138L214 104Z" fill="#FFF3B0" opacity=".38"/>`, pivot: [214, 98], etat: { o: 0 } },
    objet("lampe", "🔦", 224, 104, 26, { centre: true, etat: { x: 80 } }),
  ], gestes: [], apres: [
    { p: "lampe", de: 0, a: 800, vers: { x: 0 }, courbe: "sortie" },
    { p: "faisceau", de: 850, a: 1150, vers: { o: 1 } },
    { p: "noir", de: 850, a: 1350, vers: { o: 0.12 } },
  ] }),
  // On l'invite à jouer : Rico arrive avec un ballon et le lui lance.
  "aide-cour": () => ({ fond: "jour", heros: { x: 92, fin: "joie", finA: 1900 }, pieces: [
    objet("toboggan", "🛝", 230, 140, 44), "heros", ami("rico", 196), objet("ballon", "⚽", 176, 137, 16, { etat: { x: 110 } }),
  ], gestes: [], apres: [
    marche("rico", 0, 1100, 0), porte("ballon", 0, 1100, 0),
    { p: "ballon", de: 1250, a: 1800, vers: { x: -50 }, courbe: "doux" },
    { p: "ballon", de: 1250, a: 1500, vers: { y: -12 }, courbe: "sortie" }, { p: "ballon", de: 1500, a: 1800, vers: { y: 0 }, courbe: "entree" },
    { p: "ballon", de: 2300, a: 2900, vers: { x: -2 }, courbe: "doux" },
  ] }),
  // On partage son goûter : une main lui tend un biscuit.
  "aide-glace": () => ({ fond: "jour", heros: { x: 118, fin: "joie", finA: 1600 }, pieces: [
    "heros", flaque(156), objet("glace", "🍦", 145, 111, 18, { etat: { x: 12, y: 25, r: 172 } }),
    objet("biscuit", "🍪", 178, 102, 16, { centre: true, etat: { x: 100 } }),
    objet("main", "✋", 192, 104, 24, { centre: true, etat: { r: -90, x: 100 } }),
  ], gestes: [], apres: [
    { p: "main", de: 0, a: 800, vers: { x: 0 }, courbe: "sortie" }, { p: "biscuit", de: 0, a: 800, vers: { x: 0 }, courbe: "sortie" },
    { p: "biscuit", de: 900, a: 1400, vers: { x: -44, y: 2 }, courbe: "doux" },
    { p: "main", de: 1300, a: 1900, vers: { x: 100 }, courbe: "entree" },
  ] }),
};

// ---------------------------------------------------------------------------------------------------------------------
// L'émotion cachée (theatre.ts, CACHEES) : il sourit pendant la scène ; après la bonne réponse, on voit ce qu'il ressent.
const CACHEES: Record<string, () => Brouillon> = {
  // Des chaussettes sortent du cadeau ; Mona pensait à un jouet.
  "cache-chaussettes": () => ({ fond: "maison", heros: { x: 96 }, pieces: [
    fenetre(222), pense("chaussettes", "🧦", 172, 112, 22, { o: 0, y: 14 }), objet("cadeau", "🎁", 172, 140, 30, { pivot: [172, 140] }),
    "heros", bulle(128, 52, 40), pense("jouet", "🚂", 131, 49, 18),
  ], gestes: [
    { p: "cadeau", de: 300, a: 900, vers: { r: 0 }, courbe: "lin", vague: { r: 4, periode: 200 } },
    { p: "chaussettes", de: 900, a: 1000, vers: { o: 1 } }, { p: "chaussettes", de: 900, a: 1350, vers: { y: -16 }, courbe: "rebond" },
    parait("bulle", 2300), parait("jouet", 2420),
  ] }),
  // La nuit, devant ses copains, Basile fait le courageux.
  "cache-noir": () => ({ fond: "nuit", heros: { x: 100 }, pieces: ["heros", ami("pico", 190), ami("rico", 232)],
    gestes: [marche("pico", 300, 1400, 0), marche("rico", 450, 1550, 0)] }),
  // Le dé roule ; la couronne va à son amie ; Kiki applaudit.
  "cache-jeu": () => ({ fond: "maison", heros: { x: 88 }, pieces: [
    fenetre(150), "heros", ami("mona", 212, { visage: "joie", etat: {} }),
    objet("de", "🎲", 150, 140, 18, { etat: { x: -40, r: -200, o: 0 } }),
    pense("couronne", "👑", 212, 70, 22), pense("bravo", "👏", 118, 70, 16),
  ], gestes: [
    { p: "de", de: 200, a: 260, vers: { o: 1 } }, { p: "de", de: 200, a: 1100, vers: { x: 0, r: 0 }, courbe: "sortie" },
    parait("couronne", 1500, 420, "rebond"), parait("bravo", 2700),
    { p: "bravo", de: 3080, a: 3900, vers: { s: 1 }, courbe: "lin", vague: { y: 2.5, periode: 260 } },
  ] }),
  // La piqûre approche ; Rico lève le pouce : tout va bien.
  "cache-vaccin": () => ({ fond: "maison", heros: { x: 104 }, pieces: [
    fenetre(222), "heros",
    objet("seringue", "💉", 168, 98, 28, { centre: true, flip: true, etat: { x: 70, o: 0, r: -30 } }),
    pense("pouce", "👍", 72, 70, 18),
  ], gestes: [
    { p: "seringue", de: 400, a: 600, vers: { o: 1 } }, { p: "seringue", de: 400, a: 1600, vers: { x: 0 }, courbe: "doux" },
    parait("pouce", 2600, 400, "rebond"),
  ] }),
  // Ses copains passent avec des ballons et vont à la fête ; Octave reste là.
  "cache-anniversaire": () => ({ fond: "jour", heros: { x: 70 }, pieces: [
    objet("gateau", "🎂", 238, 132, 26),
    ami("pico", 196, { y: 126, ht: 62, etat: { x: -240 } }), ami("mona", 152, { y: 126, ht: 62, etat: { x: -215 } }),
    objet("ballon1", "🎈", 206, 96, 20, { etat: { x: -240 } }), objet("ballon2", "🎈", 140, 96, 20, { etat: { x: -215 } }),
    "heros",
  ], gestes: [marche("pico", 300, 2300, 0), porte("ballon1", 300, 2300, 0), marche("mona", 600, 2500, 0), porte("ballon2", 600, 2500, 0)] }),
  // Livraison 6, lot 7. La petite sœur dort dans son panier ; Mona et Basile arrivent, et ne regardent qu'elle.
  "cache-bebe": () => ({ fond: "maison", heros: { x: 58 }, pieces: [
    fenetre(112), "heros", ami("basile", 142, { etat: { x: 170 } }), ami("mona", 232, { flip: true }),
    objet("panier", "🧺", 188, 141, 36), dansLePanier("bebe", 188, 119, "figurines/pico-neutre", 44),
    pense("coeur1", "❤", 168, 82, 12), pense("coeur2", "❤", 206, 78, 14),
  ], gestes: [
    marche("mona", 200, 1300, 0), marche("basile", 400, 1700, 0),
    { p: "bebe", de: 1300, a: 3800, vers: { y: 0 }, courbe: "lin", vague: { r: 3, y: 1, periode: 700 } },
    parait("coeur1", 1900), parait("coeur2", 2200),
  ] }),
  // Le micro est prêt, ses amis s'installent ; Mona tremble un tout petit peu.
  "cache-chanson": () => ({ fond: "maison", heros: { x: 84 }, pieces: [
    "heros",
    { nom: "pied", svg: `<path d="M126 104V138M114 138.5H138" fill="none" stroke="#5B4A63" stroke-width="3.2" stroke-linecap="round"/>`, pivot: [126, 138] },
    objet("micro", "🎤", 122, 96, 24, { centre: true }),
    ami("pico", 186, { etat: { x: 110 } }), ami("rico", 212, { y: 126, ht: 62, etat: { x: 110 } }), ami("basile", 242, { etat: { x: 110 } }),
  ], gestes: [
    marche("pico", 200, 1200, 0), marche("rico", 350, 1350, 0), marche("basile", 500, 1500, 0),
    { p: "heros", de: 1900, a: 4000, vers: { r: 0 }, courbe: "lin", vague: { r: 1.4, periode: 170 } },
  ] }),
  // Rico arrive, prend le gâteau, le mange, et s'en va.
  "cache-gateau": () => ({ fond: "maison", heros: { x: 82 }, pieces: [
    fenetre(150), "heros", ami("rico", 196), objet("gateau", "🧁", 140, 139, 26),
  ], gestes: [
    marche("rico", 200, 1300, 0), { p: "gateau", de: 1450, a: 1900, vers: { x: 38, y: -24 }, courbe: "sortie" },
    { p: "gateau", de: 2000, a: 2500, vers: { s: 0.25, o: 0 }, courbe: "entree" },
    { p: "rico", de: 1950, a: 2550, vers: { r: 0 }, courbe: "lin", vague: { r: 3, periode: 240 } },
    marche("rico", 2850, 3950, 110),
  ] }),
  // La voiture s'en va ; Kiki fait coucou de la main.
  "cache-maman": () => ({ fond: "jour", heros: { x: 204, flip: true }, pieces: [
    objet("maison", "🏠", 250, 134, 44), "heros", objet("voiture", "🚗", 112, 139, 50), pense("coucou", "👋", 178, 70, 20),
  ], gestes: [
    parait("coucou", 500), { p: "coucou", de: 880, a: 3900, vers: { r: 0 }, courbe: "lin", vague: { r: 14, periode: 520 } },
    { p: "voiture", de: 1100, a: 3500, vers: { x: -160 }, courbe: "entree", vague: { y: 0.8, periode: 260 } },
  ] }),
  // Tout en haut du toboggan, Rico tremble un peu ; en bas, ses amis l'attendent.
  "cache-toboggan": () => ({ fond: "jour", heros: { x: 110, y: 85 }, pieces: [
    "heros", objet("toboggan", "🛝", 142, 141, 86), ami("pico", 208), ami("mona", 244, { flip: true }),
  ], gestes: [
    marche("pico", 200, 1200, 0), marche("mona", 400, 1400, 0),
    { p: "heros", de: 1500, a: 4000, vers: { r: 0 }, courbe: "lin", vague: { r: 1.6, periode: 170 } },
  ] }),
  // Il pense à leur partie de ballon ; le téléphone sonne : plus de partie.
  "cache-telephone": () => ({ fond: "maison", heros: { x: 100 }, pieces: [
    fenetre(222), "heros", objet("telephone", "☎️", 192, 140, 34, { pivot: [192, 140] }),
    bulle(136, 54, 42), pense("partie", "⚽", 139, 51, 18), pense("non", "❌", 139, 51, 16),
  ], gestes: [
    parait("bulle", 200), parait("partie", 320),
    { p: "telephone", de: 1300, a: 2100, vers: { r: 0 }, courbe: "lin", vague: { r: 6, periode: 110 } },
    { p: "telephone", de: 2350, a: 3150, vers: { r: 0 }, courbe: "lin", vague: { r: 6, periode: 110 } },
    parait("non", 3500, 400, "rebond"),
  ] }),
  // Plume tend son dessin ; Pico le pose par terre et part avec son ballon.
  "cache-dessin": () => ({ fond: "maison", heros: { x: 74 }, pieces: [
    fenetre(222), "heros", objet("dessin", "🖼", 122, 100, 30, { centre: true }), ami("pico", 188), objet("ballon", "⚽", 214, 137, 16, { etat: { x: 110 } }),
  ], gestes: [
    marche("pico", 200, 1300, 0), porte("ballon", 200, 1300, 0),
    { p: "dessin", de: 1500, a: 2100, vers: { x: 34 }, courbe: "doux" }, { p: "dessin", de: 2300, a: 2700, vers: { x: 28, y: 25, r: 8 }, courbe: "chute" },
    marche("pico", 2900, 4000, 110), porte("ballon", 2900, 4000, 110),
  ] }),
  // Pico attend devant le toboggan ; Kiki arrive de derrière et lui passe devant.
  "cache-tour": () => ({ fond: "jour", heros: { x: 104 }, pieces: [
    objet("toboggan", "🛝", 226, 141, 60), "heros", ami("kiki", 164, { y: 134, ht: 70, etat: { x: -200 } }),
  ], gestes: [marche("kiki", 700, 2700, 0)] }),
};

// ---------------------------------------------------------------------------------------------------------------------
// Les goûts (theatre.ts, DESIRS) : il pense à ce qu'il aime (ou, barré, à ce qu'il n'aime pas) ; après la bonne réponse,
// il va le prendre, ou ça vient à lui.
const GOUTS: Record<string, { fond: Fond; aime: number; autre: number; mode: "mange" | "vole" | "vient" | "pluie" }> = {
  pico: { fond: "jour", aime: 70, autre: 212, mode: "mange" },
  plume: { fond: "jour", aime: 212, autre: 68, mode: "vole" },
  basile: { fond: "jour", aime: 70, autre: 212, mode: "mange" },
  kiki: { fond: "maison", aime: 214, autre: 66, mode: "vient" },
  rico: { fond: "maison", aime: 70, autre: 212, mode: "mange" },
  mona: { fond: "jour", aime: 62, autre: 228, mode: "pluie" }, // le soleil se pose sur celui de la toile de fond
  octave: { fond: "maison", aime: 214, autre: 66, mode: "vient" },
};
function gouts(who: Who, aime: string, autre: string, nAime: boolean): Brouillon & { heros: { who: Who } } | null {
  const g = GOUTS[who];
  if (!g || !aime || !autre) return null;
  const ciel = g.mode === "pluie";
  const place = (nom: string, e: string, x: number) => (ciel ? objet(nom, e, x, x > 200 ? 42 : 54, 34, { centre: true }) : objet(nom, e, x, 140, 26));
  const hx = 140, droite = g.aime > hx;
  const ecl = eclats("eclat", g.mode === "vient" ? hx + 24 : ciel ? hx : g.aime, ciel ? 48 : 126, 1050);
  const apres: Geste[] = [efface("bulle", 0), efface("pense1", 0), efface("pense2", 0), ...ecl.gestes];
  let finA = 1300;
  if (g.mode === "mange" || g.mode === "vole") {
    const x = g.aime + (droite ? -26 : 26) - hx;
    apres.push(g.mode === "vole" ? { p: "heros", de: 100, a: 1000, vers: { x, y: -4 }, courbe: "doux", vague: { y: 2, periode: 300 } } : marche("heros", 100, 1000, x));
    if (g.mode === "mange") apres.push({ p: "aime", de: 1150, a: 1500, vers: { s: 0.2, o: 0 }, courbe: "entree" });
  } else if (g.mode === "vient") {
    apres.push({ p: "aime", de: 100, a: 1000, vers: { x: hx + 24 - g.aime }, courbe: "doux", vague: { y: 1.5, periode: 260 } });
    finA = 1100;
  } else {
    apres.push({ p: "aime", de: 100, a: 1000, vers: { x: hx - g.aime, y: -6 }, courbe: "doux" }, { p: "pluie", de: 1000, a: 1300, vers: { o: 1 } });
  }
  return { fond: g.fond, heros: { who, x: hx, fin: "joie", finA }, pieces: [
    place("autre", autre, g.autre), place("aime", aime, g.aime), "heros",
    ...(ciel ? [{ nom: "pluie", svg: pluieSVG(hx - 24, hx + 24, 64, 128), etat: { o: 0 } }] : []),
    bulle(172, 50, 40),
    ...(nAime ? [pense("pense1", autre, 175, 47, 18), pense("pense2", "❌", 175, 47, 16)] : [pense("pense1", "❤", 166, 49, 10), pense("pense2", aime, 181, 46, 16)]),
    ...ecl.pieces,
  ], gestes: [parait("bulle", 400), parait("pense1", 520), parait("pense2", 600)], apres };
}

// ---------------------------------------------------------------------------------------------------------------------
// « Où va-t-il chercher ? » (theatre.ts, croyance) : il range son objet et sort ; l'autre le déplace et sort ; il
// revient. Après la bonne réponse, il va là où il croit que c'est, et sa bulle montre ce qu'il croit.
const sansVar = (e: string) => e.replace(/️/g, "");
const TAILLE_CACHETTE: Record<string, number> = { "🧺": 30, "📦": 30, "🗄": 38 };
const TAILLE_OBJET: Record<string, number> = { "⚽": 14, "🧸": 16, "🍪": 14, "🚗": 18 };
function croyance(a: Who, b: Who, obj: string, c1: string, c2: string): Brouillon {
  const X1 = 86, X2 = 200, hx = 140, oy = 104, dedans = 26;
  const t = (e: string) => TAILLE_CACHETTE[sansVar(e)] ?? 30;
  return { fond: "maison", heros: { x: hx }, pieces: [
    fenetre(236),
    "heros",
    ami(b, 150, { y: 132, ht: 72, etat: { x: 150 } }),
    objet("objet", obj, hx + 12, oy + 7, TAILLE_OBJET[sansVar(obj)] ?? 15),
    objet("c1", c1, X1, 141, t(c1), { pivot: [X1, 141] }), objet("c2", c2, X2, 141, t(c2), { pivot: [X2, 141] }),
    bulle(124, 54, 40), pense("pense", obj, 127, 51, 15),
  ], gestes: [
    // il range l'objet et sort jouer
    marche("heros", 0, 1100, -36), porte("objet", 0, 1100, -36),
    { p: "objet", de: 1250, a: 1650, vers: { x: X1 - hx - 12, y: -12 } },
    { p: "objet", de: 1650, a: 2000, vers: { y: dedans }, courbe: "entree" },
    marche("heros", 2300, 3500, -200),
    // l'autre arrive, prend l'objet et le met dans l'autre cachette, puis s'en va
    marche(b, 3700, 4800, -40),
    { p: "objet", de: 5000, a: 5400, vers: { y: -12 }, courbe: "sortie" },
    marche(b, 5500, 6600, 36), porte("objet", 5500, 6600, X2 - hx - 12),
    { p: "objet", de: 6700, a: 7100, vers: { y: dedans }, courbe: "entree" },
    marche(b, 7300, 8400, 170),
    // il revient
    marche("heros", 8600, 9800, 0),
  ], apres: [marche("heros", 0, 900, -36), parait("bulle", 900), parait("pense", 1020), { p: "c1", de: 1300, a: 2200, vers: { r: 0 }, courbe: "lin", vague: { r: 4, periode: 220 } }] };
}

// ---------------------------------------------------------------------------------------------------------------------
// La boîte surprise (theatre.ts, contenu) : la boîte porte le dessin de ce qu'elle devrait contenir ; on l'ouvre :
// surprise ! On la referme ; le personnage arrive, sans avoir rien vu. Après la bonne réponse, sa bulle montre ce qu'il croit.
function contenu(boite: string, dedans: string): Brouillon {
  const bx = 160;
  const etiquette = `<rect x="${bx - 10}" y="111" width="20" height="18" rx="4" fill="#FFFDF8" stroke="#D8C4A0" stroke-width=".8"/>`;
  return { fond: "maison", heros: { x: 84, etat: { x: -150 } }, pieces: [
    fenetre(222),
    "heros",
    pense("dedans1", dedans, bx - 8, 112, 16, { y: 8 }), pense("dedans2", dedans, bx + 9, 110, 16, { y: 8 }),
    { nom: "boite", svg: objetSVG("📦", bx, 141, 44) + etiquette + objetSVG(boite, bx, 120, 14, { centre: true }), pivot: [bx, 141] },
    bulle(116, 54, 40),
    { nom: "question", svg: `<text x="119" y="58" text-anchor="middle" font-family="'Baloo 2',ui-rounded,system-ui,sans-serif" font-weight="800" font-size="18" fill="#6C5CE7">?</text>`, pivot: [119, 52], etat: { o: 0, s: 0.4 } },
    pense("croit", boite, 119, 51, 16),
  ], gestes: [
    { p: "boite", de: 200, a: 450, vers: { s: 1.05 }, courbe: "sortie" }, { p: "boite", de: 450, a: 700, vers: { s: 1 } },
    { p: "boite", de: 1450, a: 1850, vers: { r: -10 }, courbe: "sortie" },
    { p: "dedans1", de: 3050, a: 3500, vers: { y: -14 }, courbe: "rebond" }, { p: "dedans2", de: 3150, a: 3600, vers: { y: -18 }, courbe: "rebond" },
    { p: "dedans1", de: 5500, a: 5900, vers: { y: 8 }, courbe: "entree" }, { p: "dedans2", de: 5500, a: 5900, vers: { y: 8 }, courbe: "entree" },
    { p: "boite", de: 5900, a: 6200, vers: { r: 0 } },
    marche("heros", 6000, 7200, 0),
    parait("bulle", 7300), parait("question", 7420),
  ], apres: [efface("question", 0, 250), parait("croit", 200, 400, "rebond")] };
}

/** Le petit geste de l'émotion, quand elle paraît (à partir de l'état du héros à ce moment). */
export function reaction(emo: Emo, e: Etat): Geste[] {
  const p = "heros";
  switch (emo) {
    case "joie": return [{ p, de: 0, a: 200, vers: { y: e.y - 9 }, courbe: "sortie" }, { p, de: 200, a: 520, vers: { y: e.y }, courbe: "chute" },
      { p, de: 560, a: 720, vers: { y: e.y - 5 }, courbe: "sortie" }, { p, de: 720, a: 960, vers: { y: e.y }, courbe: "chute" }];
    case "surprise": return [{ p, de: 0, a: 170, vers: { y: e.y - 10, s: 1.04 }, courbe: "sortie" }, { p, de: 170, a: 520, vers: { y: e.y, s: 1 }, courbe: "chute" }];
    case "peur": return [{ p, de: 0, a: 260, vers: { x: e.x - 5 }, courbe: "sortie" }, { p, de: 260, a: 1100, vers: { r: 0 }, courbe: "lin", vague: { r: 2, periode: 180 } }];
    case "colere": return [{ p, de: 0, a: 900, vers: { r: 0 }, courbe: "lin", vague: { r: 3.5, periode: 220 } }];
    case "triste": return [{ p, de: 0, a: 700, vers: { y: e.y + 2, r: 0 }, courbe: "doux" }];
    case "decu": return [{ p, de: 0, a: 800, vers: { y: e.y + 2.5, r: -4 }, courbe: "doux" }];
  }
}

/** Ce que le théâtre sait d'un exercice (theatre.ts) pour trouver sa pièce : pour les goûts, scene = [_, aime, autre,
 *  « n » s'il n'aime pas l'autre] ; pour « où va-t-il chercher ? », [objet, cachette 1, cachette 2, l'autre] ; pour la
 *  boîte, [ce qu'elle montre, ce qu'elle contient] ; pour l'aide, [_, l'émotion du personnage]. */
export interface Role { kind: string; jeu?: string; who: Who; target: string; scene: string[] }
/** La pièce d'un exercice, ou null s'il n'en a pas (le théâtre garde alors ses images). */
export function spectacle(r: Role): Spectacle | null {
  const avec = (b: Brouillon | null, debut: Visage, fin?: Visage): Spectacle | null => (b ? { ...b, heros: { ...b.heros, who: r.who, debut, fin: fin ?? b.heros.fin } } : null);
  const j = r.jeu ?? "";
  if (r.kind === "cause") return avec(CAUSES[j]?.() ?? null, "neutre", r.target as Emo);
  if (r.kind === "aider") return avec(AIDES[j]?.() ?? null, (r.scene[1] as Emo) || "triste");
  if (r.kind === "cachee") return avec(CACHEES[j]?.() ?? null, "joie", r.target as Emo);
  if (r.kind === "desir") return avec(gouts(r.who, r.scene[1], r.scene[2], r.scene[3] === "n"), "neutre");
  if (r.kind === "croyance" && r.scene.length >= 4) return avec(croyance(r.who, r.scene[3] as Who, r.scene[0], r.scene[1], r.scene[2]), "neutre");
  if (r.kind === "contenu" && r.scene.length >= 2) return avec(contenu(r.scene[0], r.scene[1]), "neutre");
  return null;
}
/** Les pièces de chaque sorte d'exercice (pour les tests). */
export const PIECES_THEATRE = { cause: Object.keys(CAUSES), aider: Object.keys(AIDES), cachee: Object.keys(CACHEES), desir: Object.keys(GOUTS) };

export interface TheatreAnime {
  el: HTMLElement;
  /** rejoue la scène (avec le rideau qui s'ouvre, ou sans) */
  jouer: (rideau?: boolean) => void;
  /** la bonne réponse : la scène va à sa dernière image si elle se jouait encore, puis la fin se joue ; la promesse se
   *  tient quand elle est jouée (l'exercice suivant l'attend : host.ts, finJouee) */
  reveler: () => Promise<void>;
  /** la scène se joue-t-elle encore ? (pour les tests) */
  enCours: () => boolean;
  sp: Spectacle;
}

/** La scène animée d'un exercice ; null s'il n'a pas de pièce, ou si une peinture manque. labelFin : ce que la scène
 *  montre après la bonne réponse, ajouté à sa description pour les lecteurs d'écran. */
export function theatrePour(r: Role, label: string, labelFin = ""): TheatreAnime | null {
  const sp = spectacle(r);
  if (!sp || !image("theatre/cadre") || !image(`figurines/${sp.heros.who}-${sp.heros.debut}`)) return null;
  if (sp.heros.fin && !image(`figurines/${sp.heros.who}-${sp.heros.fin}`)) return null;
  return theatreAnime(sp, label, r.jeu ?? r.kind, labelFin);
}

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
export function theatreAnime(sp: Spectacle, label: string, nom = "", labelFin = ""): TheatreAnime {
  const { who, debut, fin } = sp.heros;
  const hx = sp.heros.x, hy = sp.heros.y ?? TH.sol;
  const change = !!fin && fin !== debut;
  const heros: Piece = { nom: "heros", pivot: [hx, hy], etat: sp.heros.etat,
    svg: `<g class="t-neutre">${figurineSVG(`figurines/${who}-${debut}`, hx, hy, ACTEUR, sp.heros.flip)}</g>`
      + (change ? `<g class="t-emo">${figurineSVG(`figurines/${who}-${fin}`, hx, hy, ACTEUR, sp.heros.flip)}</g>` : "") };
  const pieces: Piece[] = [{ nom: "fond", image: `theatre/fond-${sp.fond}` }, ...sp.pieces.map((p) => (p === "heros" ? heros : p)),
    { nom: "rideau-g", image: "theatre/rideau-g" }, { nom: "rideau-d", image: "theatre/rideau-d" }, { nom: "cadre", image: "theatre/cadre" }];
  const avecPico = who === "pico" || sp.pieces.some((p) => p !== "heros" && p.nom === "pico");
  // Pico est sur la scène : l'hôte, en bas, s'efface (un seul Pico à l'écran). data-relire : l'oreille (host.ts) et le
  // premier indice rejouent la scène, pendant que Plume redit l'histoire.
  const el = h("div", { class: "tscene", "data-jeu": nom, "data-relire": "", ...(avecPico ? { "data-sans-hote": "" } : {}) });
  const ouvert: Geste[] = [{ p: "rideau-g", de: 0, a: RIDEAU_MS, vers: { x: -132 }, courbe: "doux" }, { p: "rideau-d", de: 0, a: RIDEAU_MS, vers: { x: 132 }, courbe: "doux" }];
  const decale = (gs: Geste[], ms: number) => gs.map((g) => ({ ...g, de: g.de + ms, a: g.a + ms }));
  const tri = (gs: Geste[]) => [...gs].sort((a, b) => a.de - b.de);
  let sc: Scene | null = null, revele = false, jeuEnCours = 0, tour = 0, depart = -1e9;
  const construire = () => {
    const n = scene(TH.cadre, pieces, { echelle: TH.k, label, cls: "tscene-svg" });
    if (sc) { sc.stop(); sc.el.replaceWith(n.el); } else el.appendChild(n.el);
    sc = n;
    return n;
  };
  const poserTout = (n: Scene, gs: Geste[]) => { for (const g of tri(gs)) if (g.vers) n.poser(g.p, g.vers); };
  const jouer = (rideau = true) => {
    if (revele) return;
    depart = performance.now();
    const n = construire();
    const gestes = rideau ? [...ouvert, ...decale(sp.gestes, DEBUT)] : sp.gestes;
    if (!rideau) poserTout(n, ouvert);
    const ici = ++tour;
    if (mouvementReduit()) { poserTout(n, [...ouvert, ...sp.gestes]); jeuEnCours = 0; return; }
    jeuEnCours = ici;
    // Livraison 5 : le rideau part quand l'écran a fini de peindre la scène (le décor et les figurines à décoder font
    // une ou deux images longues, 150 à 400 ms selon la machine) : on attend deux images courtes de suite, et il
    // s'ouvre sans à-coup. Sans image à peindre (onglet caché), il part au bout de 900 ms.
    let parti = false, derniere = 0, calmes = 0;
    const partir = () => {
      if (parti || ici !== tour) return;
      parti = true;
      void n.jouer(gestes).then(() => { if (ici === tour) jeuEnCours = 0; });
    };
    const guetter = (t: number) => {
      if (parti || ici !== tour) return;
      calmes = derniere && t - derniere < 34 ? calmes + 1 : 0;
      derniere = t;
      if (calmes >= 2) partir(); else requestAnimationFrame(guetter);
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(guetter);
    setTimeout(partir, 900);
  };
  const reveler = (): Promise<void> => {
    if (revele) return Promise.resolve();
    revele = true;
    // la scène n'avait pas fini : elle va à sa dernière image d'un coup
    if (jeuEnCours || !sc) { tour++; jeuEnCours = 0; poserTout(construire(), [...ouvert, ...sp.gestes]); }
    const n = sc!;
    if (labelFin) n.el.setAttribute("aria-label", `${label} ${labelFin}`);
    const apres = sp.apres ?? [];
    if (mouvementReduit()) { poserTout(n, apres); if (change) el.classList.add("revele"); return Promise.resolve(); }
    const montrer = (): Promise<void> | void => {
      if (!change || !el.isConnected) return;
      el.classList.add("revele");
      if (fin && fin !== "neutre") return n.jouer(reaction(fin, n.etat("heros")));
    };
    return Promise.all([apres.length ? n.jouer(apres) : null, sp.heros.finA ? pause(sp.heros.finA).then(montrer) : montrer()]).then(() => undefined);
  };
  // toucher la scène la rejoue, avec le rideau (pas deux fois coup sur coup : le rideau ne se referme pas sans cesse)
  el.addEventListener("click", () => { if (performance.now() - depart > 900) jouer(true); });
  el.addEventListener("relire", () => jouer(false));
  jouer(true);
  return { el, jouer, reveler, enCours: () => jeuEnCours !== 0, sp };
}

export const THEATRE_SCENE_CSS = `
.tjeu{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:max(10px,calc(var(--u) * 22));width:100%;flex:1 1 auto;min-height:0}
.tscene{position:relative;width:max(min(94vw,300px),min(94vw,calc((100vh - var(--btn) * 2 - max(145px,calc(var(--u) * 282)) - 190px) * 280 / 160)));aspect-ratio:280/160;flex:0 0 auto;border-radius:max(14px,calc(var(--u) * 22));overflow:hidden;box-shadow:var(--ombre-douce,0 6px 18px rgba(39,48,67,.12));cursor:pointer;-webkit-tap-highlight-color:transparent;background:#7C4A26}
.tscene .t-emo{opacity:0;transition:opacity .35s ease-out}
.tscene .t-neutre{transition:opacity .2s ease-out .35s}
.tscene.revele .t-emo{opacity:1}
.tscene.revele .t-neutre{opacity:0}
.tscene .t-pluie-g{animation:tpluie 1s linear 6}
@keyframes tpluie{from{transform:translateY(0)}to{transform:translateY(44px)}}
@media (prefers-reduced-motion:reduce){.tscene .t-emo,.tscene .t-neutre{transition:none}.tscene .t-pluie-g{animation:none}}
/* L'iPad en largeur : la scène à gauche, grande ; les réponses l'une sous l'autre, à droite. */
@media (min-aspect-ratio:5/4) and (min-height:600px){
  .tjeu{flex-direction:row}
  .tjeu .choices{flex-direction:column;flex-wrap:nowrap;width:auto;align-items:center}
  .tjeu .pickcard.figcard{height:min(max(145px,calc(var(--u) * 282)),calc((100vh - var(--btn) * 2 - 170px) / 3));width:auto;aspect-ratio:232/282}
  .tjeu .pickcard.labelled{height:auto;min-height:max(110px,calc(var(--u) * 150));width:max(150px,calc(var(--u) * 230));padding-top:max(8px,calc(var(--u) * 12));padding-bottom:max(8px,calc(var(--u) * 12))}
  .tjeu .pickcard.labelled > :is(svg,img,.emo-img){height:max(52px,calc(var(--u) * 72));width:auto}
  .tscene{width:min(calc(100vw - (100vh - var(--btn) * 2 - 170px) / 3 * 232 / 282 - max(70px,calc(var(--u) * 130))),calc((100vh - var(--btn) * 2 - 120px) * 280 / 160))}
  .tjeu:has(.labelled) .tscene{width:min(calc(100vw - max(150px,calc(var(--u) * 230)) - max(70px,calc(var(--u) * 130))),calc((100vh - var(--btn) * 2 - 120px) * 280 / 160))}
}
`;
