// Île des Découvertes — « Les métiers d'Octave » (livraison 6, lot 7). Six niveaux, quatorze sortes d'exercices :
//   1. qui fait quoi (« Qui éteint les incendies ? »), et de qui on a besoin (« Tu as mal à une dent… ») ;
//   2. les outils : à qui est-ce, que lui faut-il pour…, rendre à chacun le sien ;
//   3. les lieux et les véhicules : où travaille-t-elle, que conduit-il, emmener chacun au travail ;
//   4. l'intrus (un objet n'est pas à lui), et le chapeau qu'il faut à Octave ;
//   5. dans l'ordre : du blé au pain, du mouton au pull… ; l'image qui manque ;
//   6. les secours : qui appeler, composer le numéro sur un téléphone pour de faux, et les bons réflexes.
// Des plus connus au moins connus : aux niveaux 1 et 2, douze métiers pour commencer, puis vingt-deux, puis trente-trois ; aux niveaux 3 et
// 4, vingt-deux tout de suite, puis tous. Autant de femmes que d'hommes, à chaque question. Une erreur dit ce qui est vrai de ce que l'enfant a touché (« La truelle sert à étaler le ciment. »). Un outil, un lieu
// qui pourrait se défendre n'est jamais proposé à côté de la bonne réponse (src/metiers.ts).
import {
  CHAPEAU, CHAPEAUX, LIEU, LIEUX, METIER, METIERS, Maj, OUTIL, OUTILS, POUR_INTRUS, REFLEXE, REFLEXES, SERVICES, SITUATION, SITUATIONS, SUITE, SUITES, VEHICULE, VEHICULES, VEHICULES_A_DEVINER, ditImage, genreDe, genres, jusqua, metierDe, nomDe, perso, phraseDe, sertA, tirerIntrus, tirerManque,
  tirerMetiers, tirerOutils, tirerRamener, tirerRendre, vehiculesProches, type Genre, type Service,
} from "../metiers";
import type { Rng } from "../core";
import { calqueSVG, pictoSVG } from "../design/dessins";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { nombreDeChoix, premiersPas } from "../parcours";
import { sfx } from "../services";
import { glow, h } from "../ui";
import { ecarter, eclairer, etats, ramener, type Etat } from "./etats";
import { ESSAYAGE, METIERS_SCENE_CSS, TELEPHONE, carteChapeau, carteGens, carteImage, cartes, chacun, dessinMetier, essayage, frise, modele, montrerTelephone, octaveCoiffe, persoHTML, telephone, vagueImages, type Chacun, type Coiffe, type Frise, type Telephone } from "./metiers_scene";
import { poseur } from "./poser";

export type Kind = "qui" | "besoin" | "outil" | "prendre" | "rendre" | "lieu" | "vehicule" | "ramener" | "intrus" | "chapeau" | "ordre" | "manque" | "secours" | "reflexe";
export interface MetierItem extends Item {
  kind: Kind;
  /** la bonne réponse ; pour rendre, emmener, l'histoire à ranger : ce dont on parle */
  cible: string;
  /** les réponses proposées, dans l'ordre où elles sont posées (des personnages « boulanger-f », des outils, des lieux…) */
  choix: string[];
  /** le personnage montré, ou l'outil, ou le véhicule */
  montre?: string;
  /** rendre, emmener : ce qui va à qui */
  paires?: { piece: string; place: string }[];
  /** l'histoire : ses images dans l'ordre, et celle qui manque */
  images?: string[]; trou?: number;
  /** les secours : qui appeler (dans le désordre) ; le numéro est-il montré ? rappeler que c'est seulement pour de vrai */
  services?: Service[]; montrerNumero?: boolean; rappel?: boolean;
}

// ---------- Ce que dit Octave ----------
const il = (p: string) => (genreDe(p) === "f" ? "elle" : "il");
const lui = (p: string) => (genreDe(p) === "f" ? "elle" : "lui");
const S_ECRIT: Record<string, string> = { "15": "Le 15 s'écrit avec un 1, puis un 5.", "17": "Le 17 s'écrit avec un 1, puis un 7.", "18": "Le 18 s'écrit avec un 1, puis un 8.", "112": "Le 112 s'écrit avec un 1, encore un 1, puis un 2." };
export const PHRASES_METIERS = {
  voici: (nom: string) => `Voici ${nom}.`,
  qui: (fait: string) => `Qui ${fait} ?`,
  aQui: "Qui s'en sert pour travailler ?",
  faut: (pour: string) => `Que lui faut-il pour ${pour} ?`,
  rendre: "Octave a tout mélangé ! Rends à chacun ce qui est à lui.", rendreOui: "Oui ! Chacun a retrouvé ses affaires.",
  ou: (g: string) => `Où travaille-t-${g} ?`, conduit: (g: string) => `Que conduit-${g} pour travailler ?`,
  ramener: "C'est l'heure d'aller travailler ! Emmène chacun au bon endroit.", ramenerOui: "Oui ! Tout le monde est au travail.",
  intrus: (l: string) => `Un objet n'est pas à ${l}. Lequel ?`, bienA: (l: string) => `C'est bien à ${l}.`, pasA: (l: string) => `Ce n'est pas à ${l}.`,
  tete: "Que met-il sur sa tête ?", proteger: "Pense à ce qui peut lui arriver.",
  ordre: "Remets les images dans l'ordre.", premier: "Qu'est-ce qui vient en premier ?", apres: "Et après ?", avant: "Mais avant, il se passe autre chose.", manque: "Il manque une image. Laquelle ?",
  raconte: "Raconte l'histoire, une image après l'autre.", autre: "Ça, c'est une autre histoire.", ici: "Cette image va à la place qui brille.",
  appeler: "Qui faut-il appeler ?", europe: "Quel numéro marche dans toute l'Europe ?", compose: (n: string) => `Compose le ${n}.`, quelNumero: (nom: string) => `Quel est le numéro ${nom} ?`, surLeTelephone: "Compose-le sur le téléphone d'Octave.",
  touche: (n: string) => `Ça, c'est le ${n}.`, cherche: (n: string) => `Cherche le ${n}.`, regarde: "Regarde bien ce qui se passe.", enVrai: "En vrai, on appelle seulement si c'est grave.",
  encore: "Cherche encore.", prends: "Prends-en un, et demande-toi à quoi il sert.", chaque: "Demande-toi à quoi sert chaque objet.", chez: "Regarde bien chaque endroit.", pasCa: "Ce n'est pas ça.", pasLa: "Ce n'est pas là.", uneDeMoins: "Il y a une image de moins. Regarde bien les autres.", brille: "C'est l'image qui brille.", jaide: "Je t'aide un peu…",
};
const ph = PHRASES_METIERS;
/** « des pompiers », « du SAMU », « de la police », pour demander leur numéro. */
const DE: Record<Service, string> = { pompiers: "des pompiers", samu: "du SAMU", police: "de la police", europe: "" };

// ---------- Les exercices ----------
type Tirage = { ctx: Ctx; r: Rng; level: number };
export const S = { qui: "DECOUV.METIERS.QUI", outils: "DECOUV.METIERS.OUTILS", lieux: "DECOUV.METIERS.LIEUX", etapes: "DECOUV.METIERS.ETAPES", secours: "DECOUV.METIERS.SECOURS" };
const base = (t: Tirage, kind: Kind, skill: string, difficulty: number, guess: number, form: Item["form"]) => ({ kind, level: t.level, skill, difficulty, guess, form });
const vus = (ctx: Ctx, skill: string) => ctx.profile.skills?.[skill]?.n ?? 0;
/** L'enfant est à l'aise : assez d'exercices, et plutôt réussis. */
const aLAise = (ctx: Ctx, skill: string, n: number) => vus(ctx, skill) >= n && (ctx.profile.skills[skill].theta ?? 0) >= 0;
/** Jusqu'où vont les métiers : les plus connus d'abord ; « Premiers pas » y reste. */
export const rangDe = (ctx: Ctx, skill: string) => (premiersPas(ctx.profile) ? 1 : aLAise(ctx, skill, 16) ? 3 : aLAise(ctx, skill, 7) ? 2 : 1);
const combien = (ctx: Ctx, skill: string) => nombreDeChoix(ctx.profile, skill, aLAise(ctx, skill, 5) ? 4 : 3);
/** Un métier de ce rang ; quand un rang vient de s'ouvrir, plus souvent l'un des nouveaux. */
const unMetier = (t: Tirage, rang: number, ok: (id: string) => boolean = () => true) => {
  const l = jusqua(rang).filter((m) => ok(m.id)), neufs = l.filter((m) => m.rang === rang);
  return t.r.pick(rang > 1 && neufs.length && t.r.next() < 0.6 ? neufs : l).id;
};
/** Des personnages : autant de femmes que d'hommes, à un près ; dans le désordre. */
const enPersonnes = (r: Rng, ids: readonly string[]) => { const g = genres(r, ids.length); return r.shuffle(ids.map((id, i) => perso(id, g[i]))); };

export function quiItem(t: Tirage, kind: "qui" | "besoin", bon = unMetier(t, rangDe(t.ctx, S.qui))): MetierItem {
  const n = combien(t.ctx, S.qui), gens = enPersonnes(t.r, tirerMetiers(t.r, bon, n, rangDe(t.ctx, S.qui))), m = METIER[bon];
  return { ...base(t, kind, S.qui, (kind === "qui" ? -0.6 : -0.3) + 0.4 * (m.rang - 1), 1 / n, "image"), cible: gens.find((p) => metierDe(p).id === bon)!, choix: gens, prompt: kind === "qui" ? ph.qui(m.fait) : m.besoin };
}
export function outilItem(t: Tirage, outil?: string): MetierItem {
  const rang = rangDe(t.ctx, S.outils), n = combien(t.ctx, S.outils), siens = (id: string) => METIER[id].outils.filter((o) => !OUTIL[o].pasQui);
  const metier = outil ? METIERS.find((m) => m.outils.includes(outil))!.id : unMetier(t, rang, (id) => siens(id).length > 0), o = outil ?? t.r.pick(siens(metier));
  const gens = enPersonnes(t.r, tirerMetiers(t.r, metier, n, rang, (id) => !METIER[id].outils.includes(o) && !OUTIL[o].aussi.includes(id)));
  return { ...base(t, "outil", S.outils, -0.1 + 0.35 * (METIER[metier].rang - 1), 1 / n, "image"), cible: gens.find((p) => metierDe(p).id === metier)!, montre: o, choix: gens, prompt: `${ph.voici(OUTIL[o].nom)} ${ph.aQui}` };
}
export function prendreItem(t: Tirage, voulu?: { metier: string; outil: string }): MetierItem {
  const rang = rangDe(t.ctx, S.outils), n = combien(t.ctx, S.outils), utiles = (id: string) => METIER[id].outils.filter((o) => !OUTIL[o].pasPour);
  const metier = voulu?.metier ?? unMetier(t, rang, (id) => utiles(id).length > 0), outil = voulu?.outil ?? t.r.pick(utiles(metier)), p = perso(metier, t.r.pick(["f", "h"] as Genre[]));
  return { ...base(t, "prendre", S.outils, 0.1 + 0.35 * (METIER[metier].rang - 1), 1 / n, "image"), cible: outil, montre: p, choix: t.r.shuffle(tirerOutils(t.r, metier, outil, n, rang)), prompt: `${ph.voici(nomDe(p))} ${ph.faut(OUTIL[outil].pour)}` };
}
export function rendreItem(t: Tirage, voulu?: { metier: string; outil: string }[]): MetierItem {
  const rang = rangDe(t.ctx, S.outils), trois = voulu ?? tirerRendre(t.r, rang, nombreDeChoix(t.ctx.profile, S.outils, 3)), g = genres(t.r, trois.length);
  const paires = trois.map((x, i) => ({ piece: x.outil, place: perso(x.metier, g[i]) }));
  return { ...base(t, "rendre", S.outils, 0.2 + 0.3 * (rang - 1), 0.1, "manipulation"), cible: trois.map((x) => x.metier).sort().join("+"), paires, choix: t.r.shuffle(paires.map((x) => x.piece)), prompt: ph.rendre };
}
export function lieuItem(t: Tirage, voulu?: string): MetierItem {
  const rang = Math.max(rangDe(t.ctx, S.lieux), premiersPas(t.ctx.profile) ? 1 : 2), n = combien(t.ctx, S.lieux), metier = voulu ?? unMetier(t, rang, (id) => !!METIER[id].lieu), bon = METIER[metier].lieu!, p = perso(metier, t.r.pick(["f", "h"] as Genre[]));
  const autres = t.r.shuffle(jusqua(rang).filter((m) => m.lieu && m.lieu !== bon && !LIEU[bon].pas.includes(m.lieu))).slice(0, n - 1).map((m) => m.lieu!);
  return { ...base(t, "lieu", S.lieux, 0.2 + 0.35 * (METIER[metier].rang - 1), 1 / n, "image"), cible: bon, montre: p, choix: t.r.shuffle([bon, ...autres]), prompt: `${ph.voici(nomDe(p))} ${ph.ou(il(p))}` };
}
export function vehiculeItem(t: Tirage, sens: "qui" | "quoi" = t.r.next() < 0.66 ? "qui" : "quoi", id = t.r.pick(sens === "qui" ? VEHICULES : VEHICULES_A_DEVINER).id): MetierItem {
  const v = VEHICULE[id], n = combien(t.ctx, S.lieux);
  if (sens === "qui") {
    const conducteurs = t.r.shuffle(VEHICULES.filter((x) => !vehiculesProches(x.id, id))).slice(0, n - 1).map((x) => x.metier), gens = enPersonnes(t.r, [v.metier, ...conducteurs]);
    return { ...base(t, "vehicule", S.lieux, 0.3, 1 / n, "image"), cible: gens.find((p) => metierDe(p).id === v.metier)!, montre: id, choix: gens, prompt: v.qui };
  }
  const p = perso(v.metier, t.r.pick(["f", "h"] as Genre[]));
  return { ...base(t, "vehicule", S.lieux, 0.4, 1 / n, "image"), cible: id, montre: p, choix: t.r.shuffle([id, ...t.r.shuffle(VEHICULES.filter((x) => !vehiculesProches(x.id, id))).slice(0, n - 1).map((x) => x.id)]), prompt: `${ph.voici(nomDe(p))} ${ph.conduit(il(p))}` };
}
export function ramenerItem(t: Tirage, voulu?: string[]): MetierItem {
  const rang = Math.max(rangDe(t.ctx, S.lieux), 2), trois = voulu ?? tirerRamener(t.r, rang, 3), g = genres(t.r, trois.length), paires = trois.map((id, i) => ({ piece: perso(id, g[i]), place: METIER[id].lieu! }));
  return { ...base(t, "ramener", S.lieux, 0.5 + 0.3 * (rang - 1), 0.1, "manipulation"), cible: [...trois].sort().join("+"), paires, choix: t.r.shuffle(paires.map((x) => x.piece)), prompt: ph.ramener };
}
export function intrusItem(t: Tirage, voulu?: { metier: string; objets: string[]; intrus: string }): MetierItem {
  const rang = Math.max(rangDe(t.ctx, S.outils), 2), possibles = POUR_INTRUS.filter((m) => m.rang <= rang), metier = voulu?.metier ?? t.r.pick(possibles).id, x = voulu ?? tirerIntrus(t.r, metier, rang), p = perso(metier, t.r.pick(["f", "h"] as Genre[]));
  return { ...base(t, "intrus", S.outils, 0.8 + 0.3 * (METIER[metier].rang - 1), 1 / 4, "symbole"), cible: x.intrus, montre: p, choix: x.objets, prompt: `${ph.voici(nomDe(p))} ${ph.intrus(lui(p))}` };
}
export function chapeauItem(t: Tirage, voulu?: string): MetierItem {
  // les moins connus (le voile, le suroît…) attendent que l'enfant soit à l'aise
  const possibles = CHAPEAUX.filter((x) => !x.rare || x.id === voulu || rangDe(t.ctx, S.outils) >= 3), id = voulu ?? t.r.pick(possibles).id;
  const c = CHAPEAU[id], n = combien(t.ctx, S.outils), autres: string[] = [];
  for (const x of t.r.shuffle(possibles)) if (autres.length < n - 1 && x.id !== id && !c.pas.includes(x.id) && !x.pas.includes(id)) autres.push(x.id);
  return { ...base(t, "chapeau", S.outils, 0.6, 1 / n, "image"), cible: id, choix: t.r.shuffle([id, ...autres]), prompt: `${c.dit} ${ph.tete}` };
}
export function ordreItem(t: Tirage, id = t.r.pick(SUITES).id, n = aLAise(t.ctx, S.etapes, 4) ? 4 : 3): MetierItem {
  const s = SUITE[id], images = s.etapes.filter((_, i) => n === 4 || i !== s.enlever).map((e) => e.art);
  let choix = t.r.shuffle(images); for (let k = 0; k < 20 && choix.every((x, i) => x === images[i]); k++) choix = t.r.shuffle(images);
  return { ...base(t, "ordre", S.etapes, n === 4 ? 1.3 : 0.9, 0.05, "recit"), cible: id, images, choix, prompt: `${s.question} ${ph.ordre}` };
}
export function manqueItem(t: Tirage, id = t.r.pick(SUITES).id, trou = t.r.int(0, 3)): MetierItem {
  const s = SUITE[id], images = s.etapes.map((e) => e.art);
  return { ...base(t, "manque", S.etapes, 1.1, 1 / 3, "recit"), cible: images[trou], montre: id, images, trou, choix: t.r.shuffle(tirerManque(t.r, id, trou)), prompt: `${s.question} ${ph.manque}` };
}
export function secoursItem(t: Tirage, id = t.r.pick(SITUATIONS).id): MetierItem {
  const x = SITUATION[id], serein = aLAise(t.ctx, S.secours, 8), services = t.r.shuffle((["pompiers", "samu", "police"] as Service[]).filter((s) => !x.aussi?.includes(s)));
  const g = genres(t.r, services.length), gens = services.map((s, i) => perso(SERVICES[s].metier!, g[i]));
  return { ...base(t, "secours", S.secours, x.service === "europe" ? 1.7 : 1.4, x.service === "europe" ? 0.05 : 1 / services.length, "recit"), cible: x.service, montre: id, services, choix: x.service === "europe" ? [] : gens, montrerNumero: !serein, rappel: vus(t.ctx, S.secours) < 2 || t.r.next() < 0.35, prompt: `${x.dit} ${x.service === "europe" ? ph.europe : ph.appeler}` };
}
export function reflexeItem(t: Tirage, id = t.r.pick(REFLEXES).id): MetierItem {
  const x = REFLEXE[id], n = 1 + x.faux.length;
  return { ...base(t, "reflexe", S.secours, 1.3, 1 / n, "recit"), cible: x.bon.art, montre: id, choix: t.r.shuffle([x.bon.art, ...x.faux.map((f) => f.art)]), prompt: x.question };
}

/** Un exercice voulu par un test de bout en bout. */
interface Impose { kind: Kind; metier?: string; outil?: string; trois?: { metier: string; outil: string }[]; metiers?: string[]; vehicule?: string; sens?: "qui" | "quoi"; objets?: string[]; intrus?: string; chapeau?: string; suite?: string; n?: number; trou?: number; situation?: string; reflexe?: string }
function impose(v: Impose, t: Tirage): MetierItem {
  switch (v.kind) {
    case "qui": case "besoin": return quiItem(t, v.kind, v.metier);
    case "outil": return outilItem(t, v.outil);
    case "prendre": return prendreItem(t, v.metier && v.outil ? { metier: v.metier, outil: v.outil } : undefined);
    case "rendre": return rendreItem(t, v.trois);
    case "lieu": return lieuItem(t, v.metier);
    case "vehicule": return vehiculeItem(t, v.sens, v.vehicule);
    case "ramener": return ramenerItem(t, v.metiers);
    case "intrus": return intrusItem(t, v.metier && v.objets && v.intrus ? { metier: v.metier, objets: v.objets, intrus: v.intrus } : undefined);
    case "chapeau": return chapeauItem(t, v.chapeau);
    case "ordre": return ordreItem(t, v.suite, v.n);
    case "manque": return manqueItem(t, v.suite, v.trou);
    case "secours": return secoursItem(t, v.situation);
    default: return reflexeItem(t, v.reflexe);
  }
}

// ---------- Ce que voit l'enfant ----------
interface EtatM extends Etat {
  chacun?: Chacun; frise?: Frise; octave?: Coiffe; telephone?: Telephone;
  /** ce qui reste à poser, et où */
  reste?: () => { piece: string; place: string } | null;
  /** l'histoire : l'image attendue */
  attendue?: () => { art: string; k: number } | null;
  /** l'aide pose elle-même */
  jouer?: () => void;
  /** la pièce ou la carte que l'enfant a touchée en dernier : l'aide parle d'elle */
  dernier?: string;
  /** quand l'enfant s'est trompé pour la dernière fois (un double appui n'est qu'une erreur) */
  touchee?: number;
  /** le chiffre attendu sur le téléphone */
  chiffre?: () => string;
  /** les secours : l'étape en cours ; le numéro est-il composé ? */
  appel?: boolean; fini?: () => boolean;
}
const E = etats<EtatM>();
/** Une carte qui n'est pas la bonne : on dit ce qui est vrai d'elle ; l'aide suivante l'écarte en premier. */
const rater = (view: View, id: string, b: Element | null, encore: string, vrai: string) => {
  const e = E.de(view)!, t = performance.now();
  if (e.dernier === id && t - (e.touchee ?? -1e9) < 500) return;   // le même doigt a rebondi : une seule erreur
  e.dernier = id; e.touchee = t; E.rater(view, b, encore, vrai);
};
const enfants = (row: Element, sel = "[data-t]") => () => Array.from(row.querySelectorAll<HTMLElement>(sel));
const colonne = (cls: string, ...els: (Node | null)[]) => h("div", { class: cls }, ...els.filter((x): x is Node => !!x));

/** Une question à cartes : ce dont elle parle (à côté, ou au-dessus en portrait), et les réponses. */
function rendreCartes(item: MetierItem, view: View, o: { cls: string; cartes: readonly { id: string; html: string; nom: string }[]; modele?: HTMLElement; non: (id: string) => string }) {
  let fini = false;
  const row = cartes(o.cls, o.cartes, (id, b) => {
    if (fini) return;
    if (id !== item.cible) { const non = o.non(id); rater(view, id, b, `${non} ${ph.encore}`, non); return; }
    fini = true; view.answer(true, b);
  });
  E.poser(view, { cartes: enfants(row) }, colonne(o.modele ? "me-cote" : "me-colonne", o.modele ?? null, row));
}
const voirPerso = (p: string) => modele(persoHTML(p), Maj(nomDe(p)));
const voirImage = (art: string, nom: string, cls = "") => modele(`<span class="me-image">${dessinMetier(art)}</span>`, nom, cls);

function rendreChacun(item: MetierItem, view: View) {
  const rendre = item.kind === "rendre", paires = item.paires!, places = view.rng.shuffle(paires.map((x) => x.place));
  const v = chacun({
    sorte: rendre ? "rendre" : "ramener",
    pieces: item.choix.map((id) => (rendre ? carteImage(id, OUTIL[id].art, Maj(OUTIL[id].nom)) : carteGens(id))),
    places: places.map((id) => (rendre ? carteGens(id) : carteImage(id, LIEU[id].art, Maj(LIEU[id].nom)))),
  });
  const ou = (piece: string) => paires.find((x) => x.piece === piece)!.place, vols: Promise<void>[] = [];
  const nomPiece = (id: string) => Maj(rendre ? OUTIL[id].nom : nomDe(id)), nomPlace = (id: string) => Maj(rendre ? nomDe(id) : LIEU[id].nom);
  const nommer = (p: HTMLElement) => { E.de(view)!.dernier = p.dataset.piece!; void view.say(`${nomPiece(p.dataset.piece!)}.`); };
  let faits = 0;
  async function poser(id: string, place: string) {
    if (ou(id) !== place) { const non = rendre ? sertA(id) : LIEU[place].dit; rater(view, id, v.place(place), `${non} ${ph.encore}`, non); return; }
    faits++; sfx.tap();
    for (const p of [...v.pieces(), ...v.places()]) glow(p, false);
    const n = faits, vol = v.donner(id, place); vols.push(vol);
    if (n < paires.length) view.etape?.(item.prompt);
    await vol;
    if (!v.el.isConnected || n < faits) return;
    if (n < paires.length) { sfx.drum(); return; }
    await Promise.all(vols);
    view.finJouee?.(vagueImages(paires.map((x) => v.place(x.place)))); view.answer(true, null);
  }
  poseur(v.el, { pieces: v.pieces, places: v.places, actif: () => faits < paires.length, poser: (p, l) => { if (l) void poser(p.dataset.piece!, l.dataset.place!); }, choisie: nommer, prise: nommer, visee: (l) => void view.say(`${nomPlace(l.dataset.place!)}.`) });
  const reste = () => { const l = v.pieces().map((p) => p.dataset.piece!); if (!l.length) return null; const d = E.de(view)?.dernier, id = d && l.includes(d) ? d : l[0]; return { piece: id, place: ou(id) }; };
  E.poser(view, { chacun: v, reste, jouer: () => { const x = reste(); if (x) void poser(x.piece, x.place); } }, v.el);
}

function rendreOrdre(item: MetierItem, view: View) {
  const images = item.images!, dit = (a: string) => ditImage(a, item.cible), f = frise({ donnees: images.map(() => null), images: item.choix, dit, toucher: (a) => redire(view)(dit(a)) });
  const poses = new Set<number>(), vols: Promise<void>[] = [];
  let fautes = 0;
  const attendue = () => { const k = images.findIndex((_, i) => !poses.has(i)); return k < 0 ? null : { art: images[k], k }; };
  /** aidee : c'est l'aide qui pose (elle a déjà dit ce que montre l'image) */
  async function poser(art: string, place: number | null, aidee = false) {
    const a = attendue(); if (!a) return;
    const k = place ?? a.k;
    if (images[k] !== art) {
      fautes++; const b = f.pieces().find((p) => p.dataset.t === art) ?? null;
      const non = images.indexOf(art) > a.k && k === a.k ? `${dit(art)} ${ph.avant}` : dit(art);
      E.rater(view, b, k === a.k ? non : `${non} ${ph.encore}`, dit(art)); return;
    }
    poses.add(k); sfx.tap();
    const n = poses.size, avant = fautes, vol = f.poser(art, k); vols.push(vol);
    if (n < images.length) { ramener(f.pieces()); view.etape?.(`${SUITE[item.cible].question} ${ph.apres}`); }
    await vol;
    if (!f.el.isConnected) return;
    if (n < images.length) { if (n === poses.size && avant === fautes && !aidee) void view.say(`${dit(art)} ${ph.apres}`); return; }
    if (n < poses.size) return;
    await Promise.all(vols);
    view.finJouee?.(vagueImages(f.cases)); view.answer(true, null);
  }
  poseur(f.el, { pieces: f.pieces, places: f.places, direct: true, actif: () => poses.size < images.length, poser: (p, l) => void poser(p.dataset.t!, l ? Number(l.dataset.place) : null) });
  E.poser(view, { frise: f, cartes: f.pieces, attendue, jouer: () => { const a = attendue(); if (a) void poser(a.art, a.k, true); } }, f.el);
}
function rendreManque(item: MetierItem, view: View) {
  const images = item.images!, trou = item.trou!, dit = (a: string) => ditImage(a, images.includes(a) ? item.montre : undefined);
  let fini = false;
  const f = frise({ donnees: images.map((a, k) => (k === trou ? null : a)), images: item.choix, dit, toucher: (a) => redire(view)(dit(a)) });
  async function poser(art: string) {
    const b = f.pieces().find((p) => p.dataset.t === art)!;
    if (art !== item.cible) { const non = `${dit(art)} ${ph.autre}`; rater(view, art, b, non, non); return; }
    fini = true; sfx.tap();
    await f.poser(art, trou);
    if (!f.el.isConnected) return;
    view.finJouee?.(vagueImages(f.cases)); view.answer(true, f.cases[trou]);
  }
  poseur(f.el, { pieces: f.pieces, places: f.places, direct: true, actif: () => !fini, poser: (p) => void poser(p.dataset.t!) });
  E.poser(view, { frise: f, cartes: f.pieces, attendue: () => ({ art: item.cible, k: trou }) }, f.el);
}
const redire = (view: View) => (t: string) => { if (view.reecouter) view.reecouter(t); else void view.say(t); };

function rendreChapeau(item: MetierItem, view: View) {
  const o = octaveCoiffe(); let fini = false;
  const row = cartes("me-chapeaux", item.choix.map(carteChapeau), (id, b) => {
    if (fini) return;
    if (id !== item.cible) { const non = CHAPEAU[id].why; rater(view, id, b, `${non} ${ph.encore}`, non); return; }
    fini = true; view.finJouee?.(o.mettre(id, b)); view.answer(true, b);
  });
  E.poser(view, { cartes: enfants(row), octave: o }, colonne("me-coiffer", o.el, row));
}

/** Les secours, en deux étapes : qui appeler, puis composer son numéro sur le téléphone pour de faux. */
function rendreSecours(item: MetierItem, view: View) {
  const x = SITUATION[item.montre!], service = SERVICES[x.service], numero = service.numero, image = () => voirImage(x.art, x.dit, "me-situation");
  function appeler() {
    let fait = 0;
    const t = telephone(numero, !!item.montrerNumero, (n, b) => {
      if (fait >= numero.length) return;
      const bon = numero[fait];
      if (n !== bon) { const non = ph.touche(n); E.rater(view, b, `${non} ${item.montrerNumero ? ph.cherche(bon) : ph.encore}`, non); return; }
      fait++; sfx.tap(); t.ecrire(n); for (const k of t.el.querySelectorAll<HTMLElement>(".glow")) glow(k, false);
      if (fait >= numero.length) view.answer(true, t.el);
    });
    const el = colonne("me-cote me-appel", image(), t.el);
    E.poser(view, { telephone: t, appel: true, fini: () => fait >= numero.length, chiffre: () => numero[Math.min(fait, numero.length - 1)], jouer: () => t.touche(numero[Math.min(fait, numero.length - 1)]).click() }, el);
    return el;
  }
  if (x.service === "europe") { appeler(); return; }
  let choisi = false;
  const row = cartes("me-gens", item.choix.map((p, i) => ({ ...carteGens(p), id: item.services![i], nom: Maj(SERVICES[item.services![i]].nom) })), (id, b) => {
    if (choisi) return;
    if (id !== x.service) { const non = SERVICES[id as Service].dit; rater(view, id, b, `${non} ${ph.encore}`, non); return; }
    choisi = true; sfx.success(); b.classList.add("right");
    const suite = item.montrerNumero ? `${ph.compose(numero)} ${S_ECRIT[numero]}` : `${ph.quelNumero(DE[x.service])} ${ph.surLeTelephone}`;
    view.etape?.(suite);
    setTimeout(() => { if (!premier.isConnected) return; const ici = premier.contains(document.activeElement); premier.remove(); const el = appeler(); if (ici) el.querySelector<HTMLElement>(".me-touche")?.focus(); void view.say(suite); }, 620);
  });
  const premier = colonne("me-cote", image(), row);
  E.poser(view, { cartes: enfants(row) }, premier);
}

function rendre(item: MetierItem, view: View) {
  switch (item.kind) {
    case "qui": case "besoin": rendreCartes(item, view, { cls: "me-gens", cartes: item.choix.map(carteGens), non: phraseDe }); return;
    case "outil": rendreCartes(item, view, { cls: "me-gens", cartes: item.choix.map(carteGens), modele: voirImage(OUTIL[item.montre!].art, Maj(OUTIL[item.montre!].nom)), non: phraseDe }); return;
    case "prendre": rendreCartes(item, view, { cls: "me-objets", cartes: item.choix.map((id) => carteImage(id, OUTIL[id].art, Maj(OUTIL[id].nom))), modele: voirPerso(item.montre!), non: sertA }); return;
    case "intrus": rendreCartes(item, view, { cls: "me-objets", cartes: item.choix.map((id) => carteImage(id, OUTIL[id].art, Maj(OUTIL[id].nom))), modele: voirPerso(item.montre!), non: (id) => `${sertA(id)} ${ph.bienA(lui(item.montre!))}` }); return;
    case "lieu": rendreCartes(item, view, { cls: "me-lieux", cartes: item.choix.map((id) => carteImage(id, LIEU[id].art, Maj(LIEU[id].nom))), modele: voirPerso(item.montre!), non: (id) => LIEU[id].dit }); return;
    case "vehicule":
      if (item.montre! in VEHICULE) rendreCartes(item, view, { cls: "me-gens", cartes: item.choix.map(carteGens), modele: voirImage(VEHICULE[item.montre!].art, Maj(VEHICULE[item.montre!].nom)), non: phraseDe });
      else rendreCartes(item, view, { cls: "me-lieux", cartes: item.choix.map((id) => carteImage(id, VEHICULE[id].art, Maj(VEHICULE[id].nom))), modele: voirPerso(item.montre!), non: (id) => VEHICULE[id].dit });
      return;
    case "reflexe": { const x = REFLEXE[item.montre!], tous = [x.bon, ...x.faux]; rendreCartes(item, view, { cls: "me-gestes", cartes: item.choix.map((a) => carteImage(a, ["maman", "papa", "vendeuse"].includes(a) ? persoHTML(a) : a, tous.find((c) => c.art === a)!.nom)), modele: x.montre && voirImage(x.montre.art, x.montre.nom), non: (a) => tous.find((c) => c.art === a)!.non! }); return; }
    case "rendre": case "ramener": rendreChacun(item, view); return;
    case "chapeau": rendreChapeau(item, view); return;
    case "ordre": rendreOrdre(item, view); return;
    case "manque": rendreManque(item, view); return;
    default: rendreSecours(item, view);
  }
}

// ---------- Les aides : une idée ; une fausse image de moins ; la bonne qui brille, et pourquoi ----------
/** Les questions à cartes, après l'idée du début. La fausse image que l'enfant vient de toucher part la première, et l'on dit ce qui est
 *  vrai d'elle. Quand il n'y en a que deux, on ne l'écarte pas : on dit ce qui est vrai d'elle, et, s'il l'a déjà touchée, l'autre brille. */
function parCartes(view: View, item: MetierItem, step: number, vrai: (id: string) => string, fin: string, pourquoi: string): string {
  const e = E.de(view), cs = e?.cartes?.() ?? [], touchee = (c: HTMLElement) => (c.dataset.t === e?.dernier ? 0 : 1), ordre = [...cs].sort((a, b) => touchee(a) - touchee(b));
  const fausse = ordre.find((c) => c.dataset.t !== item.cible && c.style.pointerEvents !== "none"), deja = cs.some((c) => c.classList.contains("glow"));
  if (step <= 3 && fausse && ecarter(ordre, item.cible)) return `${vrai(fausse.dataset.t!)} ${fin}`;
  if (step === 2 && fausse) { if (!e?.dernier) return vrai(fausse.dataset.t!); eclairer(cs, item.cible); return `${vrai(fausse.dataset.t!)} ${ph.brille}`; }
  eclairer(cs, item.cible);
  return deja ? ph.brille : pourquoi;
}
// La première aide donne une idée, jamais la réponse : ni son nom, ni un mot de sa famille (« À la clinique vétérinaire… »).
const plat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");
const PETITS = new Set(["avec", "dans", "pour", "grand", "grande", "gros", "grosse", "petit", "petite", "tout", "neuf"]);
/** Ce texte contient-il un mot de la famille de la réponse ? */
export const trahit = (texte: string, reponse: string) => { const mots = plat(texte).split(/[^a-z]+/); return plat(reponse).split(/[^a-z]+/).filter((m) => m.length > 2 && !PETITS.has(m) && !["les", "des", "une"].includes(m)).some((m) => mots.some((x) => x.startsWith(m.slice(0, 5)))); };
/** Où travaille-t-elle, que conduit-il ? Son travail le dit ; quand il donnerait la réponse, une autre idée. */
const ideeDe = (p: string, reponse: string, dit = phraseDe(p)) => (trahit(dit, reponse) ? metierDe(p).indice : dit);
/** La question a déjà le mot (« Regarde cette ambulance. ») : l'aide peut le redire. */
const dejaDit = (item: MetierItem) => trahit(item.prompt, nomDe(item.cible));
function aide(item: MetierItem, step: number, view: View): string {
  const e = E.de(view), p = item.montre ?? "";
  switch (item.kind) {
    case "qui": case "besoin": return step <= 1 ? metierDe(item.cible).indice : parCartes(view, item, step, phraseDe, ph.uneDeMoins, phraseDe(item.cible));
    case "outil": return step <= 1 ? sertA(p) : parCartes(view, item, step, phraseDe, ph.uneDeMoins, phraseDe(item.cible));
    case "prendre": return step <= 1 ? ph.chaque : parCartes(view, item, step, sertA, ph.pasCa, sertA(item.cible));
    case "intrus": return step <= 1 ? phraseDe(p) : parCartes(view, item, step, sertA, ph.bienA(lui(p)), `${sertA(item.cible)} ${ph.pasA(lui(p))}`);
    case "lieu": return step <= 1 ? ideeDe(p, LIEU[item.cible].nom) : parCartes(view, item, step, (id) => LIEU[id].dit, ph.pasLa, LIEU[item.cible].dit);
    case "vehicule":
      if (p in VEHICULE) return step <= 1 ? (dejaDit(item) ? VEHICULE[p].dit : ideeDe(item.cible, nomDe(item.cible), VEHICULE[p].dit)) : parCartes(view, item, step, phraseDe, ph.uneDeMoins, phraseDe(item.cible));
      return step <= 1 ? ideeDe(p, VEHICULE[item.cible].nom) : parCartes(view, item, step, (id) => VEHICULE[id].dit, ph.pasCa, VEHICULE[item.cible].dit);
    case "chapeau": return step <= 1 ? CHAPEAU[item.cible].aide ?? ph.proteger : parCartes(view, item, step, (id) => CHAPEAU[id].why, ph.pasCa, CHAPEAU[item.cible].why);
    case "reflexe": { const x = REFLEXE[p]; return step <= 1 ? x.aide : parCartes(view, item, step, (a) => x.faux.find((f) => f.art === a)!.non!, ph.uneDeMoins, x.oui); }
    case "rendre": case "ramener": {
      const x = e?.reste?.(), v = e?.chacun, outil = item.kind === "rendre";
      if (!x || !v) return "";
      for (const c of [...v.pieces(), ...v.places()]) glow(c, false);
      if (step <= 1) return outil ? ph.prends : ph.chez;
      if (step >= 4) { e!.jouer!(); return ph.jaide; }   // l'aide pose celui-ci ; l'enfant finit
      glow(v.piece(x.piece)); if (step === 3) glow(v.place(x.place));
      return outil ? (step === 2 ? sertA(x.piece) : phraseDe(x.place)) : step === 2 ? phraseDe(x.piece) : LIEU[x.place].dit;
    }
    case "ordre": {
      const a = e?.attendue?.(), f = e?.frise; if (!a || !f) return "";
      const dit = SUITE[item.cible].etapes.find((x) => x.art === a.art)!.dit;
      if (step <= 1) return a.k ? ph.apres : ph.premier;
      if (step >= 4) { e!.jouer!(); return a.k < f.cases.length - 1 ? `${dit} ${ph.apres}` : dit; }
      glow(f.cases[a.k]); if (step === 3) eclairer(e?.cartes?.() ?? [], a.art);
      return step === 2 ? `${dit} ${ph.ici}` : dit;
    }
    case "manque": {
      const s = SUITE[p], k = item.trou!;
      if (step <= 1) return ph.raconte;
      if (step === 2) return k ? `${s.etapes[k - 1].dit} ${ph.apres}` : `${s.etapes[1].dit} ${ph.avant}`;
      return parCartes(view, item, step, (a) => ditImage(a), ph.autre, s.etapes[k].dit);
    }
    default: {
      const s = SERVICES[item.cible as Service], tel = e?.telephone;
      if (!e?.appel || !tel) return step <= 1 ? ph.regarde : parCartes(view, item, step, (id) => SERVICES[id as Service].dit, ph.uneDeMoins, s.dit);
      const n = e.chiffre!();
      if (step <= 1) return s.numeroDit;
      if (step === 2) return S_ECRIT[s.numero];
      // (le dernier chiffre finit l'exercice : la réussite parle, pas l'aide)
      if (step >= 4) { e.jouer!(); return e.fini?.() ? "" : ph.touche(n); }
      glow(tel.touche(n)); return ph.cherche(n);
    }
  }
}
/** L'aide, précédée de l'erreur qui l'a fait venir (sauf si elle commence déjà par ce qui est vrai de cette erreur). */
function avecErreur(item: MetierItem, step: number, view: View): string { const t = aide(item, step, view), rate = E.de(view)?.rate; return rate && t.startsWith(rate) ? t : E.aide(view, t); }

function reussite(item: MetierItem): string {
  const oui = (t: string) => `Oui ! ${t}`;
  switch (item.kind) {
    case "qui": case "besoin": return oui(phraseDe(item.cible));
    case "outil": return oui(sertA(item.montre!));
    case "prendre": return oui(sertA(item.cible));
    case "rendre": return ph.rendreOui;
    case "lieu": return oui(LIEU[item.cible].dit);
    case "vehicule": return oui(VEHICULE[item.montre! in VEHICULE ? item.montre! : item.cible].dit);
    case "ramener": return ph.ramenerOui;
    case "intrus": return oui(`${sertA(item.cible)} ${ph.pasA(lui(item.montre!))}`);
    case "chapeau": return oui(CHAPEAU[item.cible].why);
    case "ordre": return oui(SUITE[item.cible].fin);
    case "manque": { const s = SUITE[item.montre!]; return oui(`${s.etapes[item.trou!].dit} ${s.fin}`); }
    case "secours": { const s = SERVICES[item.cible as Service]; return oui(`${s.numeroDit}${item.rappel ? ` ${ph.enVrai}` : ""}`); }
    default: return oui(REFLEXE[item.montre!].oui);
  }
}

const GOMMETTES = {
  qui: "Celle-ci, c'est pour tous les métiers que tu connais.", outils: "Celle-ci, c'est pour les outils que tu as retrouvés.", lieux: "Celle-ci, c'est pour tous ceux que tu as emmenés au travail.",
  etapes: "Celle-ci, c'est pour les histoires que tu as remises dans l'ordre.", secours: "Celle-ci, c'est parce que tu sais appeler les secours.",
};
type Gommette = keyof typeof GOMMETTES;
const SORTE: Record<Kind, Gommette> = { qui: "qui", besoin: "qui", outil: "outils", prendre: "outils", rendre: "outils", intrus: "outils", chapeau: "outils", lieu: "lieux", vehicule: "lieux", ramener: "lieux", ordre: "etapes", manque: "etapes", secours: "secours", reflexe: "secours" };
/** Les images de la gommette, dans son rond. */
export function metierStickerSVG(ref?: string): string {
  const k = (ref && ref in GOMMETTES ? ref : "qui") as Gommette;
  const dedans = {
    qui: () => calqueSVG("metiers/pompier-f", 10, 4, 0.168), outils: () => pictoSVG("metiers/truelle", 9, 9, 0.52), lieux: () => pictoSVG("metiers/boulangerie", 11, 10, 0.48),
    etapes: () => pictoSVG("metiers/pain_four", 11, 10, 0.48), secours: () => pictoSVG("metiers/telephone_jouet", 11, 9, 0.48),
  }[k]();
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><defs><clipPath id="me-rond"><circle cx="35" cy="35" r="32"/></clipPath></defs><circle cx="37" cy="38" r="33" fill="#BFE3D2"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#BFE3D2" stroke-width="1.5"/><circle cx="35" cy="35" r="30" fill="#E6F5EE"/><g clip-path="url(#me-rond)">${dedans}</g></svg>`;
}

export const metiers: ActivityModule<MetierItem> = {
  id: "metiers", title: "Les métiers d'Octave", court: "Les métiers", domain: "decouvertes", island: "decouvertes", host: "octave",
  maxLevel: 6, items: 5,
  skills: Object.values(S),
  card: `<svg viewBox="0 0 60 44" aria-hidden="true" style="display:block;width:1.3em;height:.95em"><path d="M12 26 Q12 8 30 8 Q48 8 48 26 Z" fill="#FFC93C" stroke="#8A5A12" stroke-width="2.6" stroke-linejoin="round"/><path d="M26 9 V24 M34 9 V24" stroke="#DF9A1B" stroke-width="3"/><path d="M6 27 Q30 20 54 27 L50 33 Q30 27 10 33 Z" fill="#FFC93C" stroke="#8A5A12" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
  pitch: "Les métiers d'Octave : qui fait quoi, avec quels outils, et qui appeler quand c'est grave.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => {
    switch (it.kind) {
      case "qui": case "besoin": return `${it.kind}:${metierDe(it.cible).id}`;
      case "outil": return `outil:${it.montre}`;
      case "lieu": return `lieu:${metierDe(it.montre!).id}`;
      case "vehicule": return `vehicule:${it.montre! in VEHICULE ? `qui:${it.montre}` : `quoi:${it.cible}`}`;
      case "intrus": return `intrus:${metierDe(it.montre!).id}`;
      case "manque": return `manque:${it.montre}:${it.trou}`;
      case "secours": case "reflexe": return `${it.kind}:${it.montre}`;
      default: return `${it.kind}:${it.cible}`;
    }
  },

  generate(level, ctx) {
    const r = ctx.rng, t: Tirage = { ctx, r, level }, x = r.next();
    // Tests de bout en bout : __archipelTest.metiers = [{ kind: "ordre", suite: "pain", n: 4 }].
    const voulu = (globalThis as { __archipelTest?: { metiers?: Impose[] } }).__archipelTest?.metiers?.shift();
    if (voulu) return impose(voulu, t);
    switch (level) {
      case 1: return quiItem(t, x < 0.6 ? "qui" : "besoin");
      case 2: return x < 0.4 ? outilItem(t) : x < 0.7 ? prendreItem(t) : rendreItem(t);
      case 3: return x < 0.4 ? lieuItem(t) : x < 0.66 ? vehiculeItem(t) : ramenerItem(t);
      case 4: return x < 0.6 ? intrusItem(t) : chapeauItem(t);
      case 5: return x < 0.55 ? ordreItem(t) : manqueItem(t);
      // (la toute première fois, on apprend à appeler : le téléphone d'Octave vient d'être montré)
      default: return x < 0.55 || !vus(ctx, S.secours) ? secoursItem(t) : reflexeItem(t);
    }
  },

  render: rendre,
  hint: (item, step, view) => avecErreur(item, step, view),
  success: reussite,
  // l'outil dans la main, chacun à son travail, l'histoire en images, Octave et son chapeau : la petite fête ne les cache pas
  feteDiscrete: (it) => ["rendre", "ramener", "ordre", "manque", "chapeau"].includes(it.kind),

  // une fois, avant la première question sur les secours : le téléphone d'Octave est un jouet
  avant(item, ctx, dire) { return item.skill === S.secours && vus(ctx, S.secours) === 0 ? montrerTelephone(dire) : null; },
  cloture: (ctx, dire) => essayage(dire, (l) => ctx.rng.shuffle(l)),

  sticker(summary) {
    const k = SORTE[(summary.last as MetierItem | null)?.kind ?? "qui"];
    return { kind: "metier", ref: k, reason: GOMMETTES[k], svg: metierStickerSVG(k) };
  },

  tip(item) {
    switch (item.kind) {
      case "qui": return "dans la rue, cherchez ensemble qui est en train de travailler, et ce qu'il fait.";
      case "besoin": return "racontez un petit souci de la maison : « qui pourrait nous aider ? »";
      case "outil": case "prendre": return "sortez trois outils de la maison (louche, tournevis, brosse) : à quoi sert chacun ?";
      case "rendre": return "à table : « qui se sert d'une marmite pour travailler ? et d'un sécateur ? »";
      case "lieu": case "ramener": return "sur le chemin de l'école, lisez les enseignes ensemble : que fait-on ici ?";
      case "vehicule": return "sur la route, jouez à deviner qui conduit chaque camion, et où il va.";
      case "intrus": return "posez trois couverts et une chaussette sur la table : quel est l'intrus, et pourquoi ?";
      case "chapeau": return "demandez-lui pourquoi on met un casque à vélo : l'explication compte autant que la réponse.";
      case "ordre": case "manque": return "racontez une recette dans le désordre, et laissez-le vous corriger.";
      case "secours": return "montrez-lui votre téléphone verrouillé : on peut appeler les secours sans le code.";
      default: return "jouez la scène avec ses jouets : « il y a de la fumée : que fait le nounours ? »";
    }
  },
};

/** Tout ce qu'Octave peut dire dans cette activité (pour la voix naturelle : scripts/voix/inventaire.ts). */
export function voiceLines(): { text: string; fam: string }[] {
  const out = new Map<string, string>(), dit = (fam: string, ...l: (string | string[])[]) => { for (const t of l.flat()) if (t && !out.has(t)) out.set(t, `metiers:${fam}`); };
  const oui = (t: string) => `Oui ! ${t}`, textes = (o: Record<string, string>) => Object.values(o), GENRES = ["f", "h"] as Genre[];
  dit("pitch", metiers.pitch); dit("gommette", textes(GOMMETTES));
  dit("partout", ph.encore, ph.uneDeMoins, ph.brille, ph.jaide, ph.prends, ph.chaque, ph.chez, ph.pasCa, ph.pasLa);
  for (const m of METIERS) {
    dit("qui", ph.qui(m.fait), m.besoin, m.indice);
    for (const g of GENRES) { const p = perso(m.id, g); dit("gens", phraseDe(p), oui(phraseDe(p)), `${Maj(nomDe(p))}.`, ph.voici(nomDe(p))); }
  }
  for (const o of OUTILS) dit("outils", o.pasQui ? "" : ph.voici(o.nom), `${Maj(o.nom)}.`, sertA(o.id), oui(sertA(o.id)), o.pasPour ? "" : ph.faut(o.pour));
  dit("outils", ph.aQui, ph.rendre, ph.rendreOui, ["lui", "elle"].flatMap((l) => [ph.intrus(l), ph.bienA(l), ph.pasA(l)]));
  for (const l of LIEUX) dit("lieux", l.dit, oui(l.dit), `${Maj(l.nom)}.`);
  dit("lieux", ph.ramener, ph.ramenerOui, ["il", "elle"].flatMap((g) => [ph.ou(g), ph.conduit(g)]));
  for (const v of VEHICULES) dit("lieux", v.qui, v.dit, oui(v.dit), `${Maj(v.nom)}.`);
  for (const c of CHAPEAUX) dit("chapeaux", `${c.dit} ${ph.tete}`, c.why, oui(c.why), `${Maj(c.nom)}.`, c.aide ?? "");
  dit("chapeaux", ph.proteger);
  for (const s of SUITES) dit("etapes", `${s.question} ${ph.ordre}`, `${s.question} ${ph.manque}`, `${s.question} ${ph.apres}`, oui(s.fin), s.etapes.flatMap((e) => [e.dit, `${e.dit} ${ph.apres}`, `${e.dit} ${ph.avant}`, `${e.dit} ${ph.autre}`, `${e.dit} ${ph.ici}`, oui(`${e.dit} ${s.fin}`)]));
  dit("etapes", ph.premier, ph.apres, ph.raconte);
  for (const x of SITUATIONS) dit("secours", `${x.dit} ${x.service === "europe" ? ph.europe : ph.appeler}`);
  for (const [k, s] of Object.entries(SERVICES)) dit("secours", s.dit, s.numeroDit, oui(`${s.numeroDit} ${ph.enVrai}`), `${Maj(s.nom)}.`, ph.compose(s.numero), S_ECRIT[s.numero], k === "europe" ? "" : `${ph.quelNumero(DE[k as Service])} ${ph.surLeTelephone}`);
  for (let n = 0; n <= 9; n++) dit("secours", ph.touche(String(n)), ph.cherche(String(n)));
  dit("secours", ph.regarde);
  for (const x of REFLEXES) dit("reflexes", x.question, x.aide, oui(x.oui), x.oui, [x.bon, ...x.faux].flatMap((c) => [`${c.nom}.`, c.non ?? ""]));
  dit("scenes", textes(TELEPHONE), textes(ESSAYAGE));
  return [...out].map(([text, fam]) => ({ text, fam }));
}

export const METIERS_CSS = METIERS_SCENE_CSS;
