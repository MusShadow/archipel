import { imageImagier } from "./imagier";
import { urlImage } from "./images";
// Lexique illustré : mots du quotidien avec une image (emoji du système), pour les jeux de sons et de lecture.

// Jeux de sons (oral) : l'enfant ne lit pas, il entend le mot et voit l'image.
//  - say : morceaux à frapper, écrits pour que la synthèse vocale les prononce bien (homophones) ;
//  - n : nombre de syllabes frappées (0 = mot écarté du comptage, par exemple à cause d'un e muet discutable) ;
//  - rime : son de fin ; debut : syllabe du début ; son : premier son (null pour une voyelle).
export interface SoundWord { w: string; e: string; say: string[]; n: number; rime: string; debut: string; son: string | null }
const W = (w: string, e: string, say: string[], n: number, rime: string, debut: string, son: string | null): SoundWord => ({ w, e, say, n, rime, debut, son });

export const SOUND_WORDS: SoundWord[] = [
  W("chat", "🐱", ["chat"], 1, "a", "cha", "ch"),
  W("rat", "🐀", ["rat"], 1, "a", "ra", "r"),
  W("pain", "🍞", ["pain"], 1, "in", "pin", "p"),
  W("main", "✋", ["main"], 1, "in", "min", "m"),
  W("train", "🚂", ["train"], 1, "in", "trin", "t"),
  W("chien", "🐶", ["chien"], 1, "in", "chien", "ch"),
  W("fleur", "🌸", ["fleur"], 1, "eur", "fleur", "f"),
  W("cœur", "❤️", ["cœur"], 1, "eur", "keur", "k"),
  W("beurre", "🧈", ["beurre"], 1, "eur", "beur", "b"),
  W("clé", "🔑", ["clé"], 1, "é", "klé", "k"),
  W("nez", "👃", ["nez"], 1, "é", "né", "n"),
  W("pied", "🦶", ["pied"], 1, "é", "pié", "p"),
  W("loup", "🐺", ["loup"], 1, "ou", "lou", "l"),
  W("lit", "🛏️", ["lit"], 1, "i", "li", "l"),
  W("feu", "🔥", ["feu"], 1, "eu", "feu", "f"),
  W("seau", "🪣", ["seau"], 1, "o", "so", "s"),
  W("sac", "🎒", ["sac"], 1, "ac", "sa", "s"),
  W("lapin", "🐰", ["la", "pin"], 2, "in", "la", "l"),
  W("sapin", "🎄", ["sa", "pin"], 2, "in", "sa", "s"),
  W("raisin", "🍇", ["raie", "zin"], 2, "in", "rè", "r"),
  W("poussin", "🐤", ["pou", "saint"], 2, "in", "pou", "p"),
  W("dauphin", "🐬", ["dos", "fin"], 2, "in", "do", "d"),
  W("ballon", "🎈", ["bas", "long"], 2, "on", "ba", "b"),
  W("mouton", "🐑", ["mou", "ton"], 2, "on", "mou", "m"),
  W("citron", "🍋", ["si", "tronc"], 2, "on", "si", "s"),
  W("poisson", "🐟", ["pois", "son"], 2, "on", "poi", "p"),
  W("maison", "🏠", ["mais", "son"], 2, "on", "mè", "m"),
  W("cochon", "🐷", ["co", "chon"], 2, "on", "ko", "k"),
  W("bonbon", "🍬", ["bon", "bon"], 2, "on", "bon", "b"),
  W("camion", "🚚", ["ca", "mion"], 2, "on", "ka", "k"),
  W("bateau", "⛵", ["bas", "tôt"], 2, "o", "ba", "b"),
  W("gâteau", "🎂", ["gars", "tôt"], 2, "o", "ga", "g"),
  W("château", "🏰", ["chat", "tôt"], 2, "o", "cha", "ch"),
  W("chapeau", "🎩", ["chat", "pot"], 2, "o", "cha", "ch"),
  W("vélo", "🚲", ["vé", "lot"], 2, "o", "vé", "v"),
  W("moto", "🏍️", ["mot", "tôt"], 2, "o", "mo", "m"),
  W("robot", "🤖", ["rot", "beau"], 2, "o", "ro", "r"),
  W("cadeau", "🎁", ["ca", "dos"], 2, "o", "ka", "k"),
  W("marteau", "🔨", ["mare", "tôt"], 2, "o", "mar", "m"),
  W("souris", "🐭", ["sous", "riz"], 2, "i", "sou", "s"),
  W("kiwi", "🥝", ["qui", "oui"], 2, "i", "ki", "k"),
  W("fourmi", "🐜", ["four", "mie"], 2, "i", "four", "f"),
  W("tortue", "🐢", ["tort", "tu"], 2, "u", "tor", "t"),
  W("panda", "🐼", ["pan", "da"], 2, "a", "pan", "p"),
  W("lama", "🦙", ["la", "ma"], 2, "a", "la", "l"),
  W("canard", "🦆", ["ca", "nard"], 2, "ar", "ka", "k"),
  W("bébé", "👶", ["bé", "bé"], 2, "é", "bé", "b"),
  W("café", "☕", ["ca", "fée"], 2, "é", "ka", "k"),
  W("fusée", "🚀", ["fu", "zée"], 2, "é", "fu", "f"),
  W("soleil", "☀️", ["sol", "lèye"], 2, "eil", "so", "s"),
  W("voiture", "🚗", ["voix", "ture"], 2, "ur", "voi", "v"),
  W("tracteur", "🚜", ["trac", "teur"], 2, "eur", "trac", "t"),
  W("serpent", "🐍", ["serre", "pan"], 2, "an", "ser", "s"),
  W("radio", "📻", ["rat", "dit", "eau"], 3, "o", "ra", "r"),
  W("piano", "🎹", ["pie", "a", "nos"], 3, "o", "pi", "p"),
  W("kangourou", "🦘", ["quand", "goût", "roue"], 3, "ou", "kan", "k"),
  W("chocolat", "🍫", ["chaud", "co", "la"], 3, "a", "cho", "ch"),
  W("papillon", "🦋", ["pas", "pie", "yon"], 3, "on", "pa", "p"),
  W("parapluie", "☂️", ["pas", "rat", "pluie"], 3, "i", "pa", "p"),
  W("dinosaure", "🦕", ["dit", "nos", "sort"], 3, "or", "di", "d"),
  W("crocodile", "🐊", ["croc", "co", "dil"], 3, "il", "cro", "k"),
  W("télévision", "📺", ["thé", "lait", "vie", "zion"], 4, "on", "té", "t"),
  W("ordinateur", "🖥️", ["or", "dit", "na", "teur"], 4, "eur", "or", null),
  W("pomme", "🍎", ["pomme"], 0, "om", "po", "p"),
  W("poule", "🐔", ["poule"], 0, "oul", "pou", "p"),
  W("banane", "🍌", ["ba", "nane"], 0, "ane", "ba", "b"),
  W("cabane", "🛖", ["ca", "bane"], 0, "ane", "ka", "k"),
  W("tomate", "🍅", ["to", "mate"], 0, "at", "to", "t"),
  W("girafe", "🦒", ["ji", "rafe"], 0, "af", "ji", "j"),
  W("guitare", "🎸", ["gui", "tare"], 0, "ar", "gi", "g"),
  W("vache", "🐄", ["vache"], 0, "ach", "va", "v"),
  W("fraise", "🍓", ["fraise"], 0, "èz", "frè", "f"),
];
export const SOUND_BY_WORD: Record<string, SoundWord> = Object.fromEntries(SOUND_WORDS.map((s) => [s.w, s]));

// Mots à lire : seuls comptent les sons prononcés (gp) ; les lettres muettes de la fin s'affichent en gris.
// Lot F (retours de l'essai) : la liste passe de 29 à 97 mots, tous illustrés par l'imagier, répartis sur toute la
// progression des sons ; chacun sait son article (le, la, l'), son genre, s'il peut contenir quelque chose (« le rat
// est dans la cabane ») et s'il se compte (« deux motos » ; pas « deux riz »).
export interface ReadWord {
  w: string; art: "le" | "la" | "l'" | ""; syl: string[]; mute: number; gp: string[]; pic: string;
  /** genre (pour « un » ou « une ») ; déduit de l'article quand il y en a un */
  g?: "m" | "f";
  /** on peut mettre quelque chose dedans (une cabane, un tiroir, une voiture…) */
  contenant?: boolean;
  /** ne se compte pas, ou son pluriel ne se lit pas encore (« deux riz », « deux chevaux ») */
  sansPluriel?: boolean;
  /** une personne (papa, maman, papi, mamie, le bébé) : jamais sur, sous ni dans quelque chose (voir lis.ts) */
  personne?: boolean;
}
type Plus = Pick<ReadWord, "g" | "contenant" | "sansPluriel" | "personne">;
const R = (w: string, art: ReadWord["art"], syl: string[], mute: number, gp: string[], pic: string, plus: Plus = {}): ReadWord =>
  ({ w, art, syl, mute, gp, pic, g: plus.g ?? (art === "la" ? "f" : art === "le" ? "m" : undefined), ...plus });
const C: Plus = { contenant: true }, N: Plus = { sansPluriel: true };
// (lot F : pas de « jus » : en fin de phrase, la voix dit « et le jeu », quelle que soit l'écriture essayée ; les
// personnes — papa, maman, papi, mamie, le bébé — ne vont ni sur, ni sous, ni dans quelque chose : voir lis.ts)
export const READ_WORDS: ReadWord[] = [
  R("moto", "la", ["mo", "to"], 0, ["m", "o", "t", "o"], "🏍️"),
  R("lama", "le", ["la", "ma"], 0, ["l", "a", "m", "a"], "🦙"),
  R("rat", "le", ["rat"], 1, ["r", "a"], "🐀"),
  R("lit", "le", ["lit"], 1, ["l", "i"], "🛏️", C),
  R("riz", "le", ["riz"], 1, ["r", "i"], "🍚", N),
  R("mur", "le", ["mur"], 0, ["m", "u", "r"], "🧱"),
  R("papi", "", ["pa", "pi"], 0, ["p", "a", "p", "i"], "👴", { g: "m", sansPluriel: true, personne: true }),
  R("tomate", "la", ["to", "ma", "te"], 1, ["t", "o", "m", "a", "t"], "🍅"),
  R("tulipe", "la", ["tu", "li", "pe"], 1, ["t", "u", "l", "i", "p"], "🌷"),
  R("plume", "la", ["plu", "me"], 1, ["p", "l", "u", "m"], "🪶"),
  R("sofa", "le", ["so", "fa"], 0, ["s", "o", "f", "a"], "🛋️"),
  R("fée", "la", ["fée"], 1, ["f", "é"], "🧚"),
  R("vélo", "le", ["vé", "lo"], 0, ["v", "é", "l", "o"], "🚲"),
  R("olive", "l'", ["o", "li", "ve"], 1, ["o", "l", "i", "v"], "🫒", { g: "f" }),
  R("lune", "la", ["lu", "ne"], 1, ["l", "u", "n"], "🌙", N),
  R("radio", "la", ["ra", "di", "o"], 0, ["r", "a", "d", "i", "o"], "📻"),
  R("dé", "le", ["dé"], 0, ["d", "é"], "🎲"),
  R("nid", "le", ["nid"], 1, ["n", "i"], "🪹", C),
  R("salade", "la", ["sa", "la", "de"], 1, ["s", "a", "l", "a", "d"], "🥗"),
  R("piano", "le", ["pi", "a", "no"], 0, ["p", "i", "a", "n", "o"], "🎹"),
  R("vache", "la", ["va", "che"], 1, ["v", "a", "ch"], "🐄"),
  R("chat", "le", ["chat"], 1, ["ch", "a"], "🐱"),
  R("judo", "le", ["ju", "do"], 0, ["j", "u", "d", "o"], "🥋", N),
  R("loup", "le", ["loup"], 1, ["l", "ou"], "🐺"),
  R("mouton", "le", ["mou", "ton"], 0, ["m", "ou", "t", "on"], "🐑"),
  R("lion", "le", ["li", "on"], 0, ["l", "i", "on"], "🦁"),
  R("robot", "le", ["ro", "bot"], 1, ["r", "o", "b", "o"], "🤖"),
  R("banane", "la", ["ba", "na", "ne"], 1, ["b", "a", "n", "a", "n"], "🍌"),
  R("cabane", "la", ["ca", "ba", "ne"], 1, ["c", "a", "b", "a", "n"], "🛖", C),
  // Lot F
  R("papa", "", ["pa", "pa"], 0, ["p", "a", "p", "a"], "👨", { g: "m", sansPluriel: true, personne: true }),
  R("mamie", "", ["ma", "mie"], 1, ["m", "a", "m", "i"], "👵", { g: "f", sansPluriel: true, personne: true }),
  R("télé", "la", ["té", "lé"], 0, ["t", "é", "l", "é"], "📺"),
  R("pile", "la", ["pi", "le"], 1, ["p", "i", "l"], "🔋"),
  R("vis", "la", ["vis"], 0, ["v", "i", "s"], "🔩"),
  R("patate", "la", ["pa", "ta", "te"], 1, ["p", "a", "t", "a", "t"], "🥔"),
  R("porte", "la", ["por", "te"], 1, ["p", "o", "r", "t"], "🚪"),
  R("note", "la", ["no", "te"], 1, ["n", "o", "t"], "🎵"),
  R("navire", "le", ["na", "vi", "re"], 1, ["n", "a", "v", "i", "r"], "🚢", C),
  R("tortue", "la", ["tor", "tue"], 1, ["t", "o", "r", "t", "u"], "🐢"),
  R("cheval", "le", ["che", "val"], 0, ["ch", "e", "v", "a", "l"], "🐴", N),
  R("souris", "la", ["sou", "ris"], 1, ["s", "ou", "r", "i"], "🐁"),
  R("poule", "la", ["pou", "le"], 1, ["p", "ou", "l"], "🐔"),
  R("loupe", "la", ["lou", "pe"], 1, ["l", "ou", "p"], "🔍"),
  R("soupe", "la", ["sou", "pe"], 1, ["s", "ou", "p"], "🍲", N),
  R("boule", "la", ["bou", "le"], 1, ["b", "ou", "l"], "🎱"),
  R("douche", "la", ["dou", "che"], 1, ["d", "ou", "ch"], "🚿"), // (l'image est un pommeau : « dans » se lirait mal)
  R("loutre", "la", ["lou", "tre"], 1, ["l", "ou", "t", "r"], "🦦"),
  R("fourmi", "la", ["four", "mi"], 0, ["f", "ou", "r", "m", "i"], "🐜"),
  R("nounours", "le", ["nou", "nours"], 0, ["n", "ou", "n", "ou", "r", "s"], "🧸"),
  R("bouée", "la", ["bou", "ée"], 1, ["b", "ou", "é"], "🛟"),
  R("violon", "le", ["vi", "o", "lon"], 0, ["v", "i", "o", "l", "on"], "🎻"),
  R("savon", "le", ["sa", "von"], 0, ["s", "a", "v", "on"], "🧼"),
  R("bonbon", "le", ["bon", "bon"], 0, ["b", "on", "b", "on"], "🍬"),
  R("cochon", "le", ["co", "chon"], 0, ["c", "o", "ch", "on"], "🐖"),
  R("tournesol", "le", ["tour", "ne", "sol"], 0, ["t", "ou", "r", "n", "e", "s", "o", "l"], "🌻"),
  R("renard", "le", ["re", "nard"], 1, ["r", "e", "n", "a", "r"], "🦊"),
  R("bébé", "le", ["bé", "bé"], 0, ["b", "é", "b", "é"], "👶", { personne: true }),
  R("robe", "la", ["ro", "be"], 1, ["r", "o", "b"], "👗"),
  R("arbre", "l'", ["ar", "bre"], 1, ["a", "r", "b", "r"], "🌳", { g: "m" }),
  R("livre", "le", ["li", "vre"], 1, ["l", "i", "v", "r"], "📖"),
  R("bus", "le", ["bus"], 0, ["b", "u", "s"], "🚌", C),
  R("blé", "le", ["blé"], 0, ["b", "l", "é"], "🌾", N),
  R("café", "le", ["ca", "fé"], 0, ["c", "a", "f", "é"], "☕", N),
  R("clé", "la", ["clé"], 0, ["c", "l", "é"], "🔑"),
  R("colis", "le", ["co", "lis"], 1, ["c", "o", "l", "i"], "📦", C),
  R("carte", "la", ["car", "te"], 1, ["c", "a", "r", "t"], "🗺️"),
  R("crabe", "le", ["cra", "be"], 1, ["c", "r", "a", "b"], "🦀"),
  R("cactus", "le", ["cac", "tus"], 0, ["c", "a", "c", "t", "u", "s"], "🌵"),
  R("castor", "le", ["cas", "tor"], 0, ["c", "a", "s", "t", "o", "r"], "🦫"),
  R("école", "l'", ["é", "co", "le"], 1, ["é", "c", "o", "l"], "🏫", { g: "f", contenant: true }),
  R("brocoli", "le", ["bro", "co", "li"], 0, ["b", "r", "o", "c", "o", "l", "i"], "🥦"),
  R("chocolat", "le", ["cho", "co", "lat"], 1, ["ch", "o", "c", "o", "l", "a"], "🍫"),
  R("crocodile", "le", ["cro", "co", "di", "le"], 1, ["c", "r", "o", "c", "o", "d", "i", "l"], "🐊"),
  R("cartable", "le", ["car", "ta", "ble"], 1, ["c", "a", "r", "t", "a", "b", "l"], "🎒", C),
  R("canard", "le", ["ca", "nard"], 1, ["c", "a", "n", "a", "r"], "🦆"),
  R("licorne", "la", ["li", "cor", "ne"], 1, ["l", "i", "c", "o", "r", "n"], "🦄"),
  R("flocon", "le", ["flo", "con"], 0, ["f", "l", "o", "c", "on"], "❄️"),
  R("camion", "le", ["ca", "mi", "on"], 0, ["c", "a", "m", "i", "on"], "🚚", C),
  R("dragon", "le", ["dra", "gon"], 0, ["d", "r", "a", "g", "on"], "🐉"),
  R("tigre", "le", ["ti", "gre"], 1, ["t", "i", "g", "r"], "🐯"),
  R("avion", "l'", ["a", "vi", "on"], 0, ["a", "v", "i", "on"], "✈️", { g: "m" }),
  R("panda", "le", ["pan", "da"], 0, ["p", "an", "d", "a"], "🐼"),
  R("maman", "", ["ma", "man"], 0, ["m", "a", "m", "an"], "👩", { g: "f", sansPluriel: true, personne: true }),
  R("plante", "la", ["plan", "te"], 1, ["p", "l", "an", "t"], "🪴"),
  R("ancre", "l'", ["an", "cre"], 1, ["an", "c", "r"], "⚓", { g: "f" }),
  R("mandarine", "la", ["man", "da", "ri", "ne"], 1, ["m", "an", "d", "a", "r", "i", "n"], "🍊"),
  R("manchot", "le", ["man", "chot"], 1, ["m", "an", "ch", "o"], "🐧"),
  R("volcan", "le", ["vol", "can"], 0, ["v", "o", "l", "c", "an"], "🌋"),
  R("écharpe", "l'", ["é", "char", "pe"], 1, ["é", "ch", "a", "r", "p"], "🧣", { g: "f" }),
  R("lapin", "le", ["la", "pin"], 0, ["l", "a", "p", "in"], "🐇"),
  R("sapin", "le", ["sa", "pin"], 0, ["s", "a", "p", "in"], "🌲"),
  R("voiture", "la", ["voi", "tu", "re"], 1, ["v", "oi", "t", "u", "r"], "🚗", C),
  R("poire", "la", ["poi", "re"], 1, ["p", "oi", "r"], "🍐"),
  R("étoile", "l'", ["é", "toi", "le"], 1, ["é", "t", "oi", "l"], "⭐", { g: "f" }),
  R("miroir", "le", ["mi", "roir"], 0, ["m", "i", "r", "oi", "r"], "🪞"),
  R("tiroir", "le", ["ti", "roir"], 0, ["t", "i", "r", "oi", "r"], "🗄️", C),
  R("bois", "le", ["bois"], 1, ["b", "oi"], "🪵", N),
];
/** Le mot avec son article, comme on l'écrit et le lit : « la moto », « l'avion », « papa ». */
export const avecArticle = (r: ReadWord) => (r.art === "l'" ? `l'${r.w}` : r.art ? `${r.art} ${r.w}` : r.w);
/** Le pluriel lu (« deux motos ») : un s muet de plus, sauf si le mot finit déjà par s, x ou z (« deux souris »). */
export function pluriel(r: ReadWord): ReadWord {
  if (/[sxz]$/.test(r.w)) return r;
  const syl = [...r.syl];
  syl[syl.length - 1] += "s";
  return { ...r, w: `${r.w}s`, syl, mute: r.mute + 1 };
}
// Mots-outils : appris globalement, affichés soulignés en pointillés (lot F : sous, dans, deux, trois, l').
export const SIGHT_WORDS = ["le", "la", "l'", "et", "est", "sur", "sous", "dans", "deux", "trois"];

// Un emoji de l'appli s'affiche avec son image de l'imagier (finition album, livraison 3) ; l'emoji lui-même seulement
// s'il n'a pas d'image. Même place, même taille (1 em) : la mise en page des activités ne bouge pas.
export const emoji = (e: string, size = "1em") => {
  const im = imageImagier(e);
  return im
    ? `<span class="emo emo-img" style="font-size:${size}" aria-hidden="true">${imgImagier(im.fichier)}</span>`
    : `<span class="emo" style="font-size:${size}" aria-hidden="true">${e.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</span>`;
};
export const imgImagier = (fichier: string) => `<img src="${urlImage(fichier)}" alt="" draggable="false">`;
// Les emoji posés directement dans un <span class="emo"> (quelques activités) prennent aussi leur image.
// Découpe une suite d'emoji (« ❌🍌 », « ❤️🌧️ ») en emoji, variantes et assemblages compris.
type Segmenteur = new (l: string, o: { granularity: "grapheme" }) => { segment(s: string): Iterable<{ segment: string }> };
const decouper = (t: string): string[] => {
  const Seg = (Intl as unknown as { Segmenter?: Segmenteur }).Segmenter;
  const parts = Seg ? Array.from(new Seg("fr", { granularity: "grapheme" }).segment(t), (x) => x.segment) : Array.from(t.replace(/[\uFE0F\u20E3]/g, ""));
  return parts.filter((x) => x.trim());
};
export function imagerEmojis(racine: ParentNode) {
  for (const el of Array.from(racine.querySelectorAll<HTMLElement>(".emo:not(.emo-img)"))) {
    if (el.children.length) continue;
    const texte = (el.textContent ?? "").trim();
    const im = imageImagier(texte);
    if (im) {
      el.classList.add("emo-img");
      el.innerHTML = imgImagier(im.fichier);
      continue;
    }
    // une suite d'emoji : une image par emoji, si l'imagier les a toutes (sinon on n'y touche pas)
    const ims = decouper(texte).map(imageImagier);
    if (ims.length < 2 || ims.some((x) => !x)) continue;
    el.classList.add("emo-img", "emo-suite");
    el.innerHTML = ims.map((x) => imgImagier(x!.fichier)).join("");
  }
}

// Mot écrit : syllabes (coloriées en alternance si demandé), lettres muettes en gris.
export function wordHTML(r: ReadWord, colored = false) {
  const full = r.syl.join("");
  const keep = full.length - r.mute;
  let pos = 0;
  const inner = r.syl.map((s, i) => {
    let out = "";
    for (const ch of s) { out += pos >= keep ? `<span class="mute">${ch}</span>` : ch; pos++; }
    return colored ? `<span class="syl${i % 2 ? " b" : ""}">${out}</span>` : out;
  }).join("");
  return `<span class="w">${inner}</span>`;
}
export const sightHTML = (w: string) => `<span class="sight">${w}</span>`;
