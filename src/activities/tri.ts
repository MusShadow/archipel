// Île des Découvertes — « Le grand tri » : Basile revient du marché avec ses déchets ; avec Octave, l'enfant les
// glisse dans les bonnes poubelles. Couleurs nationales par défaut (emballages et papiers au bac jaune, verre au bac
// vert, restes de cuisine au bac marron, le reste au bac gris) ; le parent adapte à sa commune (Réglages).
// 1. Le bac jaune et le reste. 2. Le verre. 3. Les restes de cuisine. 4. Les papiers. 5. Les pièges. 6. Le grand tri.
// Chaque phrase dite est écrite ici ; voiceLines() les donne toutes, pour la voix naturelle.
import { app } from "../app";
import { calque, image, srcDe } from "../design/dessins";
import { etincelles, lancer, scene, type Geste } from "../design/marionnette";
import { optionText, type ActivityModule, type Ctx, type Item, type View } from "../host";
import { defaultTri, type TriSettings } from "../services";
import { h, medallion } from "../ui";
import { sortBoard, type SortBoard } from "./glisser";
import { binSVG, composteurSVG, tartSVG, triStickerSVG, type BinLook } from "./tri_art";

const EMBALLAGES = "DECOUV.TRI.EMBALLAGES", VERRE = "DECOUV.TRI.VERRE", CUISINE = "DECOUV.TRI.CUISINE",
  PAPIERS = "DECOUV.TRI.PAPIERS", PIEGES = "DECOUV.TRI.PIEGES", EXPERT = "DECOUV.TRI.EXPERT";
export type Cat = "emballages" | "verre" | "cuisine" | "papiers" | "reste";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Les déchets de Basile ----------
export interface Thing { id: string; nom: string; cat: Cat; matiere: string; plur?: boolean; trap?: boolean }
const T = (id: string, nom: string, cat: Cat, matiere: string, o: { plur?: boolean; trap?: boolean } = {}): Thing => ({ id, nom, cat, matiere, ...o });
export const THINGS: Thing[] = [
  T("bouteille", "la bouteille en plastique", "emballages", "La bouteille en plastique est un emballage : elle se recycle !"),
  T("canette", "la canette", "emballages", "La canette est un emballage en métal : elle se recycle !"),
  T("carton", "la boîte de céréales", "emballages", "La boîte de céréales est un emballage en carton : elle se recycle !"),
  T("brique", "la brique de lait", "emballages", "La brique de lait est un emballage : elle se recycle !"),
  T("conserve", "la boîte de conserve", "emballages", "La boîte de conserve est un emballage en métal : elle se recycle !"),
  T("yaourt", "le pot de yaourt", "emballages", "Le pot de yaourt est un emballage en plastique : il se recycle !"),
  T("mouchoir", "le mouchoir sale", "reste", "Le mouchoir sale ne se recycle pas."),
  T("couche", "la couche sale", "reste", "La couche sale ne se recycle pas."),
  T("brosse", "la vieille brosse à dents", "reste", "La vieille brosse à dents n'est pas un emballage : elle ne se recycle pas."),
  T("bouteille_verre", "la bouteille en verre", "verre", "La bouteille est en verre : elle se recycle sans fin !"),
  T("confiture", "le pot de confiture", "verre", "Le pot de confiture est en verre."),
  T("bocal", "le bocal de cornichons", "verre", "Le bocal de cornichons est en verre."),
  T("epluchures", "les épluchures", "cuisine", "Les épluchures sont des restes de cuisine : elles deviendront du compost !", { plur: true }),
  T("trognon", "le trognon de pomme", "cuisine", "Le trognon de pomme est un reste de cuisine."),
  T("banane", "la peau de banane", "cuisine", "La peau de banane est un reste de cuisine."),
  T("coquilles", "les coquilles d'œuf", "cuisine", "Les coquilles d'œuf sont des restes de cuisine.", { plur: true }),
  T("journal", "le journal", "papiers", "Le journal est en papier : il se recycle !"),
  T("prospectus", "le prospectus", "papiers", "Le prospectus est en papier : il se recycle !"),
  T("cahier", "le vieux cahier", "papiers", "Le vieux cahier est en papier : il se recycle !"),
  T("enveloppe", "l'enveloppe", "papiers", "L'enveloppe est en papier : elle se recycle !"),
  T("verre_casse", "le verre cassé", "reste", "Un verre à boire cassé n'est pas un emballage : il ne va pas avec les bouteilles.", { trap: true }),
  T("assiette", "l'assiette cassée", "reste", "L'assiette cassée, c'est de la vaisselle : elle ne se recycle pas.", { trap: true }),
  T("couvercle", "le couvercle du bocal", "emballages", "Le couvercle du bocal est en métal : c'est un emballage, il ne va pas avec le verre.", { trap: true }),
  T("film", "le film en plastique", "emballages", "Le film en plastique est un emballage : il se recycle !", { trap: true }),
  T("pizza", "la boîte à pizza", "emballages", "La boîte à pizza est un emballage en carton : elle se recycle, même un peu grasse !", { trap: true }),
  T("jouet", "le jouet cassé", "reste", "Le jouet cassé n'est pas un emballage : il ne va pas dans le bac jaune.", { trap: true }),
  // Livraison 5 (retours de l'essai) : trente-quatre déchets de plus, pour que le tri ne se répète pas (voir objets).
  T("lait", "la bouteille de lait", "emballages", "La bouteille de lait est un emballage en plastique : elle se recycle !"),
  T("shampoing", "le flacon de shampoing", "emballages", "Le flacon de shampoing est un emballage en plastique : il se recycle !"),
  T("dentifrice", "le tube de dentifrice", "emballages", "Le tube de dentifrice est un emballage : il se recycle !"),
  T("barquette", "la barquette de fraises", "emballages", "La barquette de fraises est un emballage en plastique : elle se recycle !"),
  T("sachet", "le sachet de bonbons", "emballages", "Le sachet de bonbons est un emballage : il se recycle !"),
  T("boite_oeufs", "la boîte à œufs", "emballages", "La boîte à œufs est un emballage en carton : elle se recycle !"),
  T("compote", "la gourde de compote", "emballages", "La gourde de compote est un emballage : elle se recycle !"),
  T("glace", "le pot de glace", "emballages", "Le pot de glace est un emballage : il se recycle !"),
  T("gateaux", "le paquet de gâteaux", "emballages", "Le paquet de gâteaux est un emballage : il se recycle !"),
  T("chaussures", "la boîte à chaussures", "emballages", "La boîte à chaussures est un emballage en carton : elle se recycle !"),
  T("ketchup", "le flacon de ketchup", "emballages", "Le flacon de ketchup est un emballage en plastique : il se recycle !"),
  T("magazine", "le magazine", "papiers", "Le magazine est en papier : il se recycle !"),
  T("feuille", "la feuille gribouillée", "papiers", "La feuille gribouillée est en papier : elle se recycle !"),
  T("catalogue", "le catalogue de jouets", "papiers", "Le catalogue de jouets est en papier : il se recycle !"),
  T("calendrier", "le vieux calendrier", "papiers", "Le vieux calendrier est en papier : il se recycle !"),
  T("pot_miel", "le pot de miel", "verre", "Le pot de miel est en verre."),
  T("petit_pot", "le petit pot de bébé", "verre", "Le petit pot de bébé est en verre."),
  T("sirop", "la bouteille de sirop", "verre", "La bouteille de sirop est en verre."),
  T("parfum", "le flacon de parfum", "verre", "Le flacon de parfum est en verre."),
  T("pate_tartiner", "le pot de pâte à tartiner", "verre", "Le pot de pâte à tartiner est en verre."),
  T("pain", "le vieux pain", "cuisine", "Le vieux pain est un reste de cuisine."),
  T("salade", "les feuilles de salade", "cuisine", "Les feuilles de salade sont des restes de cuisine.", { plur: true }),
  T("orange", "la peau d'orange", "cuisine", "La peau d'orange est un reste de cuisine."),
  T("pates", "les restes de pâtes", "cuisine", "Les restes de pâtes deviendront du compost, comme tous les restes de cuisine.", { plur: true }),
  T("fleurs", "les fleurs fanées", "cuisine", "Les fleurs fanées deviendront du compost, comme les restes de cuisine.", { plur: true }),
  T("peche", "le noyau de pêche", "cuisine", "Le noyau de pêche est un reste de cuisine."),
  T("eponge", "la vieille éponge", "reste", "La vieille éponge n'est pas un emballage : elle ne se recycle pas."),
  T("lingette", "la lingette sale", "reste", "La lingette sale ne se recycle pas."),
  T("pansement", "le vieux pansement", "reste", "Le vieux pansement ne se recycle pas."),
  T("ballon", "le ballon crevé", "reste", "Le ballon crevé n'est pas un emballage : il ne se recycle pas."),
  T("crayon", "le crayon usé", "reste", "Le crayon usé n'est pas un emballage : il ne se recycle pas."),
  T("tasse", "la tasse cassée", "reste", "La tasse cassée, c'est de la vaisselle : elle ne va pas avec le verre.", { trap: true }),
  T("miroir", "le miroir cassé", "reste", "Le miroir cassé ne va pas avec les bouteilles : il ne se recycle pas.", { trap: true }),
  T("yaourt_verre", "le pot de yaourt en verre", "verre", "Ce pot de yaourt est en verre : il va avec les bouteilles et les bocaux.", { trap: true }),
];
export const THING: Record<string, Thing> = Object.fromEntries(THINGS.map((t) => [t.id, t]));

// ---------- Les poubelles, selon les réglages ----------
export interface Bin { id: string; nom: string; label: string; purpose: string; look: BinLook | "composteur"; cats: Cat[] }
export const triSettings = (): TriSettings => ({ ...defaultTri(), ...(app.data?.settings?.tri ?? {}) });
export function binsFor(t: TriSettings): Bin[] {
  const paris = t.couleurs === "paris";
  const out: Bin[] = [{
    id: "jaune", nom: "le bac jaune", label: "Bac jaune", look: { body: "#FFD23F", lid: "#E8B400", symbol: "recyclage", teinte: "jaune" },
    cats: t.papiers === "jaune" ? ["emballages", "papiers"] : ["emballages"],
    purpose: t.papiers === "jaune" ? "Le bac jaune, c'est pour les emballages et les papiers." : "Le bac jaune, c'est pour les emballages : en plastique, en métal, en carton.",
  }];
  if (t.papiers === "bleu") out.push({ id: "bleu", nom: "le bac bleu", label: "Bac bleu", look: { body: "#3D8BEA", lid: "#2F6FC0", symbol: "papier", teinte: "bleu" }, cats: ["papiers"], purpose: "Le bac bleu, c'est pour les papiers." });
  out.push({ id: "verre", nom: paris ? "le bac blanc" : "le bac vert", label: paris ? "Bac blanc" : "Bac vert", cats: ["verre"],
    look: paris ? { body: "#F4F1EA", lid: "#CFC8B8", symbol: "verre", teinte: "blanc" } : { body: "#34B37A", lid: "#25915F", symbol: "verre", teinte: "vert" },
    purpose: `${paris ? "Le bac blanc" : "Le bac vert"}, c'est pour le verre : les bouteilles, les pots et les bocaux.` });
  out.push({ id: "cuisine", nom: t.cuisine === "compost" ? "le composteur" : "le bac marron", label: t.cuisine === "compost" ? "Composteur" : "Bac marron", cats: ["cuisine"],
    look: t.cuisine === "compost" ? "composteur" : { body: "#9B6B43", lid: "#7A5232", symbol: "cuisine", teinte: "marron" },
    purpose: `${t.cuisine === "compost" ? "Le composteur" : "Le bac marron"}, c'est pour les restes de cuisine.` });
  out.push({ id: "reste", nom: paris ? "le bac vert" : "le bac gris", label: paris ? "Bac vert" : "Bac gris", cats: ["reste"],
    look: paris ? { body: "#34B37A", lid: "#25915F", symbol: "reste", teinte: "vert" } : { body: "#8A8F9C", lid: "#6B7080", symbol: "reste", teinte: "gris" },
    purpose: `${paris ? "Le bac vert" : "Le bac gris"}, c'est pour ce qui ne se recycle pas.` });
  return out;
}
const binOf = (bins: Bin[], cat: Cat) => bins.find((b) => b.cats.includes(cat))!;
const goesTo = (t: Thing, b: Bin) => `${cap(t.nom)} ${t.plur ? "vont" : "va"} dans ${b.nom}.`;
const showMe = (t: Thing) => `Je te montre où ${t.plur ? "vont" : "va"} ${t.nom}.`;

// ---------- Les niveaux ----------
// n : le nombre de déchets à trier par exercice. Validation finale de la livraison 6 (retour du propriétaire) : un ou deux
// de plus à chaque niveau (quatre au premier, sept au dernier ; avant, de trois à cinq). Les pièges restent aussi peu
// nombreux qu'avant : il n'y en a que neuf, ils reviendraient deux fois dans la même séance.
interface Lvl { chap: string; cats: Cat[]; n: number; need: Cat[]; traps: number; d: number; prompt: string }
const ALL: Cat[] = ["emballages", "papiers", "verre", "cuisine", "reste"];
const LEVELS: Lvl[] = [
  { chap: EMBALLAGES, cats: ["emballages", "reste"], n: 4, need: ["emballages", "reste"], traps: 0, d: -0.4,
    prompt: "Aide Basile à trier ses déchets : glisse chacun dans la bonne poubelle !" },
  { chap: VERRE, cats: ["emballages", "verre", "reste"], n: 5, need: ["verre"], traps: 0, d: -0.1,
    prompt: "Il y a aussi du verre ! Glisse chaque déchet dans la bonne poubelle." },
  { chap: CUISINE, cats: ["emballages", "verre", "cuisine", "reste"], n: 5, need: ["cuisine", "cuisine"], traps: 0, d: 0.2,
    prompt: "Basile a fait la cuisine. Trie ses déchets, et les restes de cuisine aussi !" },
  { chap: PAPIERS, cats: ALL, n: 6, need: ["papiers", "papiers"], traps: 0, d: 0.3,
    prompt: "Voici des papiers, avec les emballages. Glisse chaque déchet dans la bonne poubelle." },
  { chap: PIEGES, cats: ALL, n: 6, need: [], traps: 2, d: 0.9,
    prompt: "Attention aux pièges ! Glisse chaque déchet dans la bonne poubelle." },
  { chap: EXPERT, cats: ALL, n: 7, need: [], traps: 1, d: 1.0,
    prompt: "Le grand tri de Basile ! Glisse chaque déchet dans la bonne poubelle." },
];
const WIN = "Tout est bien trié : Basile est ravi !";
const WIN_EXPERT = "Le grand tri est fini : tout est à sa place !";

export interface TriItem extends Item {
  kind: "tri"; key: string; chap: string; things: string[]; bins: string[]; answers: Record<string, string>; target: string; win: string;
}

// Présentations des chapitres (une fois par séance, tant que c'est nouveau) : elles nomment les poubelles de chez vous.
export function introText(chap: string, t: TriSettings): string {
  const b = binsFor(t), of = (c: Cat) => binOf(b, c).nom;
  switch (chap) {
    case EMBALLAGES: return `Basile revient du marché avec plein d'emballages vides. Octave lui montre : les emballages vont dans le bac jaune, pour être recyclés. Ce qui ne se recycle pas va dans ${of("reste")}.`;
    case VERRE: return `Les bouteilles, les pots et les bocaux en verre vont dans ${of("verre")}. Le verre se recycle sans fin : on en refait des bouteilles !`;
    case CUISINE: return `Les restes de cuisine, comme les épluchures, vont dans ${of("cuisine")}. Ils deviennent du compost, une terre très bonne pour les plantes !`;
    case PAPIERS: return `On recycle aussi les papiers : les journaux, les cahiers, les prospectus… Ils vont dans ${of("papiers")}.`;
    case PIEGES: return "Attention aux pièges ! Un verre à boire cassé ne va pas avec les bouteilles, et le couvercle en métal d'un bocal va dans le bac jaune.";
    default: return "Tu connais toutes les poubelles ! Aide Basile à faire le grand tri.";
  }
}
const introShown = new WeakMap<Ctx, Set<string>>();
const debut = new WeakSet<Ctx>();
// Lot D (retours de l'essai) : au début de chaque partie, on voit Basile revenir du marché, son panier plein
// d'emballages (une marionnette peinte : scripts/illustration/marionnettes.py) ; Octave lui montre les poubelles.
export const RETOUR = "Basile revient du marché, avec plein de déchets à trier !";
export const RETOUR_COURT = "Basile revient du marché.";
/** Ce que dit Plume au début de la partie : le chapitre s'il est nouveau, sinon le retour du marché. */
export const introPremiere = (chap: string, t: TriSettings, nouveau: boolean) =>
  !nouveau ? RETOUR : chap === EMBALLAGES ? introText(chap, t) : `${RETOUR_COURT} ${introText(chap, t)}`;
const MARCHE: [number, number] = [480, 210];
const binImages = (b: Bin): [string, string] => b.look === "composteur" ? ["activites/composteur", "activites/composteur-couvercle"]
  : [`activites/poubelle-${b.look.teinte}-${b.look.symbol}`, `activites/couvercle-${b.look.teinte}`];
function marionnetteBasile(bins: Bin[]): HTMLElement {
  const infos = image("marionnettes/basile-marche")?.infos ?? {};
  const n = (k: string, d: number) => Number(infos[k] ?? d);
  const sol = n("sol", 196), bx = n("basileX", 96);
  // les poubelles, entre Basile et Octave : leurs calques (corps et couvercle), à leur taille, posées au sol
  const liste = bins.slice(0, 3);
  // trois poubelles : un peu plus petites et plus écartées (elles ne se chevauchent pas, entre le panier et Octave)
  const trois = liste.length >= 3;
  const x0 = n("bacsX0", 236) - (trois ? 20 : 0), x1 = n("bacsX1", 304) + (trois ? 10 : 0);
  const taille = n("bacTaille", 64) * (trois ? 0.75 : 1);
  const bacs = liste.map((b, i) => {
    const cx = liste.length === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (liste.length - 1);
    return binImages(b).map((nom) => {
      const im = image(nom);
      if (!im) return "";
      const [W, H] = im.cadre ?? [120, 120], k = taille / W, [ix, iy, il, ih] = im.boite;
      return `<image href="${srcDe(im)}" x="${(cx - taille / 2 + ix * k).toFixed(1)}" y="${(sol - H * k + iy * k).toFixed(1)}" width="${(il * k).toFixed(1)}" height="${(ih * k).toFixed(1)}" preserveAspectRatio="none"/>`;
    }).join("");
  }).join("");
  const pieds: [number, number] = [bx, sol];
  const sc = scene(MARCHE, [
    { nom: "bacs", svg: bacs },
    { nom: "octave", image: "marionnettes/basile-octave", pivot: [n("octaveX", 408), sol] },
    { nom: "basile", image: "marionnettes/basile-marche", pivot: pieds, etat: { x: -190 } },
    { nom: "panier", image: "marionnettes/basile-panier-porte", pivot: pieds, etat: { x: -190 } },
    { nom: "salut", image: "marionnettes/basile-salut", pivot: pieds, etat: { o: 0 } },
    // le panier posé par terre, devant la queue de Basile
    { nom: "pose", image: "marionnettes/basile-panier-pose", pivot: [n("panierPoseX", 160), sol], etat: { o: 0 } },
  ], { cls: "tintro-svg", label: "Basile revient du marché, son panier plein d'emballages" });
  const marche = { r: 4, y: 4, periode: 520 };
  const gestes: Geste[] = [
    // Basile arrive en se dandinant, son panier devant lui
    { p: "basile", de: 0, a: 2100, vers: { x: 0 }, courbe: "sortie", vague: marche },
    { p: "panier", de: 0, a: 2100, vers: { x: 0 }, courbe: "sortie", vague: marche },
    // il pose son panier par terre…
    { p: "panier", de: 2150, a: 2400, vers: { o: 0 } }, { p: "pose", de: 2150, a: 2400, vers: { o: 1 } },
    { p: "pose", de: 2150, a: 2300, vers: { y: -8 } }, { p: "pose", de: 2300, a: 2600, vers: { y: 0 }, courbe: "chute" },
    // … et salue ; Octave lui montre les poubelles
    { p: "salut", de: 2150, a: 2400, vers: { o: 1 } }, { p: "basile", de: 2400, a: 2401, vers: { o: 0 } },
    { p: "salut", de: 2450, a: 2650, vers: { y: -10 }, courbe: "sortie" }, { p: "salut", de: 2650, a: 3000, vers: { y: 0 }, courbe: "chute" },
    { p: "octave", de: 2700, a: 2900, vers: { y: -6 }, courbe: "sortie" }, { p: "octave", de: 2900, a: 3200, vers: { y: 0 }, courbe: "chute" },
    ...etincelles(sc, (x0 + x1) / 2, sol - taille - 8, 2800, 26, 4),
  ];
  const el = h("div", { class: "tintro-scene", "data-sans-hote": "" }); // Octave est dans la scène : l'hôte s'efface
  el.appendChild(sc.el);
  lancer(sc, gestes); // une fois la scène posée sur l'écran (tout de suite avec « Réduire les animations »)
  return el;
}

// vus : quand chaque déchet a été montré pour la dernière fois (ctx.objets, gardé d'une séance à l'autre). On tire
// d'abord parmi les déchets possibles que l'enfant n'a encore jamais vus, puis parmi le sixième qu'il n'a pas vu depuis
// le plus longtemps : chacun revient le moins souvent possible, sans que l'ordre devienne prévisible.
export function makeTri(lv: number, r: { next: () => number; pick: <T>(a: T[]) => T; shuffle: <T>(a: T[]) => T[] }, t: TriSettings, vus?: Record<string, number>): TriItem {
  const L = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, lv - 1))];
  const bins = binsFor(t);
  const shown = bins.filter((b) => b.cats.some((c) => L.cats.includes(c)));
  const ok = (x: Thing) => L.cats.includes(x.cat) && (L.traps > 0 || !x.trap);
  const chosen: Thing[] = [];
  const take = (pool: Thing[]) => {
    const c = r.shuffle(pool.filter((x) => !chosen.includes(x)));
    if (!c.length) return;
    if (!vus) { chosen.push(c[0]); return; }
    c.sort((a, b) => (vus[a.id] ?? 0) - (vus[b.id] ?? 0)); // tri stable : à égalité, l'ordre du hasard
    const jamais = c.filter((x) => !vus[x.id]).length;
    chosen.push(c[Math.floor(r.next() * (jamais || Math.min(c.length, Math.max(2, Math.ceil(c.length / 6)))))]);
  };
  for (let k = 0; k < L.traps; k++) take(THINGS.filter((x) => x.trap));
  for (const c of L.need) take(THINGS.filter((x) => x.cat === c && !x.trap));
  while (chosen.length < L.n) take(THINGS.filter(ok));
  const things = r.shuffle(chosen).map((x) => x.id);
  const answers = Object.fromEntries(things.map((id) => [id, binOf(bins, THING[id].cat).id]));
  return { kind: "tri", key: `tri:${things.join(",")}`, chap: L.chap, skill: L.chap, difficulty: L.d, form: "manipulation",
    guess: Math.pow(1 / shown.length, things.length), level: lv, things, bins: shown.map((b) => b.id), answers, target: things[0],
    prompt: L.prompt, win: L.chap === EXPERT ? WIN_EXPERT : WIN };
}

// ---------- Le plateau : les déchets de Basile en haut, les poubelles en bas (on glisse vers le bas, comme on jette) ----------
// Livraison 4 : les poubelles sont dessinées (atelier : scripts/illustration/jeux_decouvertes.py), en deux calques du
// même cadre : le corps avec son étiquette, et le couvercle (class « lid »), que l'on soulève quand un déchet arrive.
// Le tracé des poubelles (binArtTrace) reste le secours si un dessin manque ; depuis la livraison 4 bis, le voyage des
// déchets prend lui aussi les poubelles dessinées.
export const binArtTrace = (b: Bin) => b.look === "composteur" ? composteurSVG() : binSVG(b.look);
const poubelle = (corps: string, couvercle: string) =>
  image(corps) && image(couvercle) ? `<span class="poubelle" aria-hidden="true">${calque(corps)}${calque(couvercle, "lid")}</span>` : null;
export const binArt = (b: Bin) => (b.look === "composteur"
  ? poubelle("activites/composteur", "activites/composteur-couvercle")
  : poubelle(`activites/poubelle-${b.look.teinte}-${b.look.symbol}`, `activites/couvercle-${b.look.teinte}`)) ?? binArtTrace(b);
function renderTri(item: TriItem, view: View) {
  const all = binsFor(triSettings());
  const bins = all.filter((b) => item.bins.includes(b.id));
  (view.stage as any)._tri = sortBoard(view, {
    zones: bins.map((b) => ({ id: b.id, label: b.label, art: binArt(b), say: b.purpose })),
    things: item.things.map((id) => ({ id, art: tartSVG(id), name: cap(THING[id].nom) })),
    answers: item.answers, head: medallion("basile", true),
    wrong: (id, binId) => `${all.find((x) => x.id === binId)!.purpose} ${THING[id].matiere}`,
  });
}

const recent: string[] = [];

export const tri: ActivityModule<TriItem> = {
  id: "tri", title: "Le grand tri", domain: "decouvertes", island: "decouvertes", host: "octave",
  maxLevel: 6, items: 6,
  skills: [EMBALLAGES, VERRE, CUISINE, PAPIERS, PIEGES, EXPERT],
  card: `<span style="display:block;width:1.05em;height:1.05em">${binSVG({ body: "#FFD23F", lid: "#E8B400", symbol: "recyclage" })}</span>`,
  pitch: "Le grand tri, pour aider Basile à mettre chaque déchet dans la bonne poubelle.",
  startLevel: () => 1,
  identity: (it) => [...it.things].sort().join(","),
  objets: (it) => it.things,

  generate(level, ctx) {
    const r = ctx.rng;
    let it: TriItem | null = null;
    for (let t = 0; t < 6; t++) {
      // Une manche sur trois revient sur un chapitre déjà vu.
      const lv = level > 1 && r.next() < 0.3 ? 1 + Math.floor(r.next() * (level - 1)) : level;
      it = makeTri(lv, r, triSettings(), ctx.objets);
      if (!recent.includes(it.key)) break;
    }
    recent.push(it!.key); if (recent.length > 4) recent.shift();
    return { ...it!, level };
  },

  intro(item, ctx) {
    const seen = introShown.get(ctx) ?? new Set<string>();
    introShown.set(ctx, seen);
    const nouveau = !seen.has(item.chap) && (ctx.profile.skills[item.chap]?.n ?? 0) < 6;
    if (nouveau) seen.add(item.chap);
    const premiere = !debut.has(ctx);
    debut.add(ctx);
    if (!premiere && !nouveau) return null;
    const t = triSettings(), bins = binsFor(t);
    const show: Record<string, Cat[]> = { [EMBALLAGES]: ["emballages", "reste"], [VERRE]: ["verre"], [CUISINE]: ["cuisine"], [PAPIERS]: ["papiers"], [PIEGES]: ["emballages", "verre"], [EXPERT]: ["emballages", "verre", "cuisine", "reste"] };
    const montrees = [...new Set((show[item.chap] ?? []).map((c) => binOf(bins, c)))];
    // au début de la partie : Basile revient du marché (et les poubelles du chapitre, s'il est nouveau)
    if (premiere) {
      const el = h("div", { class: "panel wpanel wintro tintro" }, marionnetteBasile(nouveau ? montrees : [binOf(bins, "emballages"), binOf(bins, "reste")]));
      return { text: introPremiere(item.chap, t, nouveau), el };
    }
    const el = h("div", { class: "panel wpanel wintro" },
      h("span", { class: "wwho", html: medallion("octave") }), h("span", { class: "wwho", html: medallion("basile") }),
      ...montrees.map((b) => h("span", { class: "tbinart small", html: binArt(b) })));
    return { text: introText(item.chap, t), el };
  },

  render(item, view) { renderTri(item, view); },

  hint(item, step, view) {
    const board = (view.stage as any)._tri as SortBoard | undefined;
    const id = board?.current() ?? item.things[0];
    const t = THING[id];
    if (step === 1) return item.prompt;
    if (step === 2) return t.matiere;
    if (step === 3) { board?.show(id); return showMe(t); }
    // On range le déchet en le disant ; si c'était le dernier, la fête attend la fin de la phrase.
    const said = view.say(goesTo(t, binOf(binsFor(triSettings()), t.cat)));
    board?.place(id, said);
    return "";
  },

  success(item) { return item.win; },

  sticker(summary) {
    const chap = (summary.last as TriItem | null)?.chap;
    if (chap === PIEGES || chap === EXPERT)
      return { kind: "tri", ref: "expert", reason: "Celle-ci, c'est la médaille du grand tri : tu as déjoué tous les pièges !", svg: triStickerSVG("expert") };
    return { kind: "tri", ref: "jaune", reason: "Celle-ci, c'est parce que tu sais choisir la bonne poubelle.", svg: triStickerSVG() };
  },

  tip(item) {
    switch (item.chap) {
      case EMBALLAGES: return "pas besoin de laver les emballages : il suffit de bien les vider avant de les trier.";
      case VERRE: return "le verre se recycle sans fin ; mais la vaisselle, les verres à boire et les miroirs ne vont pas avec le verre.";
      case CUISINE: return "depuis 2024, chaque commune propose une solution pour les restes de cuisine : bac marron ou composteur.";
      case PAPIERS: return "depuis 2023, tous les emballages et tous les papiers se trient, partout en France.";
      case PIEGES: return "en cas de doute, l'application gratuite Guide du tri, de Citeo, donne les consignes de votre commune.";
      default: return "ce soir, faites trier ensemble les déchets du dîner : c'est le meilleur entraînement !";
    }
  },
};

// Toutes les phrases que l'activité peut dire (pour la voix naturelle), pour tous les réglages possibles.
export function voiceLines(): { fam: string; text: string }[] {
  const seen = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string) => { if (!seen.has(text)) { seen.add(text); out.push({ fam: `tri:${fam}`, text }); } };
  for (const L of LEVELS) add("consigne", L.prompt);
  add("reussite", WIN); add("reussite", WIN_EXPERT);
  for (const t of THINGS) { add("rendu", `${cap(t.nom)}.`); add("indice", t.matiere); add("indice", showMe(t)); }
  for (const papiers of ["jaune", "bleu"] as const) for (const cuisine of ["marron", "compost"] as const) for (const couleurs of ["nationales", "paris"] as const) {
    const s: TriSettings = { papiers, cuisine, couleurs };
    const bins = binsFor(s);
    for (const chap of [EMBALLAGES, VERRE, CUISINE, PAPIERS, PIEGES, EXPERT]) {
      add("intro", introText(chap, s));
      for (const nouveau of [true, false]) add("intro", introPremiere(chap, s, nouveau)); // lot D : le début de la partie
    }
    for (const b of bins) { add("rendu", b.purpose); add("option", optionText(b.label)); }
    for (const t of THINGS) {
      add("indice", goesTo(t, binOf(bins, t.cat)));
      for (const b of bins) if (!b.cats.includes(t.cat)) add("erreur", `${b.purpose} ${t.matiere}`);
    }
  }
  return out;
}
export const _triData = { THINGS, LEVELS, binsFor, binOf, makeTri };
