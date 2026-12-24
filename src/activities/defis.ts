// Île des Nombres — « Les défis de Basile » (livraison 6, lot 6). Six niveaux, huit sortes d'exercices :
//   1. deux paniers : lequel a le plus, ou le moins ; mettre autant de poires que de pommes ;
//   2. la maison du 5 (et du 3, du 4, du 6) : ranger 5 pommes dans deux paniers, de plusieurs façons ; ce que cache le chapeau ;
//   3. les mêmes jusqu'à 10, et le nombre qui manque à un étage de la maison ;
//   4. de petites histoires avec leurs objets : il en arrive, il en part, on partage, des paquets pareils ;
//   5. les mêmes, les objets cachés sous une nappe ;
//   6. les doubles (la coccinelle a autant de points de chaque côté) et les moitiés.
// Une façon déjà trouvée, dans la maison, n'est pas une erreur : Basile le dit, et l'enfant en cherche une autre.
import type { Rng } from "../core";
import { CHOIX_OBJETS, HISTOIRE, HISTOIRES, Maj, OBJETS, choixNombres, compte, de, en, facons, nombresDe, piegesDe, resultat, tirerPaniers, type Sorte } from "../defis";
import { calqueSVG } from "../design/dessins";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { premiersPas } from "../parcours";
import { sfx } from "../services";
import { glow, h, icon, sleep } from "../ui";
import { vague } from "./cassetetes_scene";
import { CUEILLETTE, DEFIS_SCENE_CSS, VISITE, VISITE_ETAGES, bacs, cartesNombres, chapeau, coccinelle, cueillette, eparpiller, fichesHistoire, imageDe, lireNombre, maison, panier, partageur, points, repartir, tableau, visiteMaison, type Bacs, type Tableau, type VueMaison } from "./defis_scene";
import { eclairer, etats, type Etat } from "./etats";

export type Kind = "plus" | "autant" | "maison" | "chapeau" | "etage" | "histoire" | "double" | "moitie";
export interface DefiItem extends Item {
  kind: Kind;
  /** ce qu'on compte ; et, pour « autant », ce que Basile a déjà */
  objet: string; modele?: string;
  /** la bonne réponse : un nombre, ou le bon panier (0 : à gauche) */
  bonne: number;
  choix: number[];
  cherche?: "plus" | "moins"; paniers?: [number, number]; places?: [number[], number[]];
  /** le nombre du toit, le tout ; ce qu'on en voit ; combien de façons trouver */
  n?: number; vus?: number; facons?: number; cote?: 0 | 1; /** la dernière façon trouvée */ derniere?: [number, number]; /** la toute première maison : on la visite d'abord */ premiere?: boolean;
  histoire?: string; a?: number; b?: number; objets?: boolean;
}

// ---------- Ce que dit Basile ----------
const seul = (n: number, id: string) => (n === 1 ? (OBJETS[id].f ? "une seule" : "un seul") : String(n));
const cachees = (id: string) => { const o = OBJETS[id]; return `Combien ${de(o)} sont caché${o.f ? "e" : ""}s ?`; };
const doigts = (n: number) => (n === 1 ? "un doigt" : `${n} doigts`);
/** Ce qui arrive ou s'en va, dans chaque histoire ; et ce qu'il faut compter à la fin, quand on le voit. */
const BOUGE: Record<string, readonly [string, string]> = {
  cueillir: ["pommes qu'il cueille", "Compte toutes les pommes du panier."], arriver: ["grenouilles qui arrivent", "Compte toutes les grenouilles de l'étang."], apporter: ["", "Compte tous les gâteaux : d'abord chez Mona, puis chez Kiki."],
  donner: ["pommes qu'il donne", "Compte seulement les pommes qui restent."], plonger: ["grenouilles qui plongent", "Compte seulement les grenouilles qui restent."], croquer: ["biscuits que Kiki croque", "Compte seulement les biscuits qui restent."],
};
export const PHRASES_DEFIS = {
  // comparer
  plus: (id: string, q: "plus" | "moins") => `Quel panier a le ${q} ${de(OBJETS[id])} ?`,
  dans: (k: number, n: number, id: string) => `Dans le panier ${k ? "orange" : "bleu"}, il y en a ${en(n, id)}.`, aussiLAutre: "Compte aussi dans l'autre panier.",
  que: (a: number, b: number) => `${a}, c'est ${a > b ? "plus" : "moins"} que ${b}.`,
  lUnPuisLAutre: "Compte dans un panier, puis dans l'autre.", panierBrille: "Le bon panier, c'est celui qui brille.",
  autant: (id: string, m: string) => `Mets autant ${de(OBJETS[id])} que ${de(OBJETS[m])}. Quand c'est prêt, touche le bouton vert.`,
  pasAssez: (id: string) => `Il n'y a pas encore assez ${de(OBJETS[id])}.`, trop: (id: string) => `Il y a trop ${de(OBJETS[id])}.`,
  unePourChaque: (id: string, m: string) => `${Maj(compte(1, OBJETS[id]))} pour chaque ${OBJETS[m].un}.`,
  compteLes: (id: string) => `Compte les ${OBJETS[id].des}.`, ilYA: (n: number, id: string) => `Il y a ${compte(n, OBJETS[id])}.`, unDePlus: (id: string) => `${Maj(compte(1, OBJETS[id]))} de plus.`, unDeMoins: (id: string) => `${Maj(compte(1, OBJETS[id]))} de moins.`,
  autantOui: (id: string, m: string) => `Oui ! Il y a autant ${de(OBJETS[id])} que ${de(OBJETS[m])}.`, pret: "Il y en a autant : touche le bouton vert.",
  // décomposer
  maison: (n: number, id: string) => `Voici la maison du ${n}. Range les ${compte(n, OBJETS[id])} dans les deux paniers.`,
  font: (a: number, b: number) => `${a} et ${b}, ça fait ${a + b}.`, autre: "Trouve une autre façon.",
  deja: (a: number, b: number) => `${a} et ${b}, c'est déjà dans la maison.`,
  pleine: "La maison est pleine.",
  quelques: "Mets quelques fruits dans un panier, et tous les autres dans l'autre.", change: "Change un fruit de panier, et regarde ce que ça fait.", plusieurs: "Il y a plusieurs façons. Tu peux aussi tout mettre du même côté.", lesDeux: "Il y a plusieurs façons. Mets des fruits dans les deux paniers.",
  // (la façon entière : elle est vraie, qu'il faille ajouter des fruits dans le panier bleu ou en retirer)
  essaie: (n: number, total: number, id: string) => (n === 0 ? "Essaie avec le panier bleu tout vide." : n === total ? "Essaie avec tout dans le panier bleu." : `Essaie avec ${seul(n, id)} dans le panier bleu, et le reste dans l'autre.`),
  montre: (n: number, total: number, id: string) => (n === 0 ? "Regarde : tout dans le panier orange." : n === total ? "Regarde : tout dans le panier bleu." : `Regarde : ${seul(n, id)} dans le panier bleu, et le reste dans l'autre.`),
  chapeau: (n: number, id: string) => `Basile a ${compte(n, OBJETS[id])}. Il en cache sous son chapeau. ${cachees(id)}`,
  ilEnFaut: (n: number) => `Il en faut ${n}.`,
  compteCeuxLa: "Compte d'abord ce que tu vois.", tuVois: (n: number, id: string) => `Tu en vois ${en(n, id)}.`, continue: (n: number) => `Continue de compter, jusqu'à ${n}.`, ronds: "Compte les ronds sur le chapeau.",
  etage: (n: number) => `Dans la maison du ${n}, chaque étage fait ${n}. Quel nombre manque ?`,
  fenetre: "Regarde la fenêtre d'à côté.", ilYAdeja: (n: number) => `Il y a déjà ${n}.`, rondsVides: "Compte les ronds vides.",
  // les petits problèmes
  histoire: "Écoute cette petite histoire.",
  auDebut: (n: number) => `${n}, c'est au début de l'histoire.`, etApres: "Et après ?", cestLeNombre: (id: string) => `Ça, c'est le nombre de ${BOUGE[id][0]}.`,
  gateauxDe: (qui: "Mona" | "Kiki", n: number, autres: number) => `${n > 1 ? "Ça, ce sont les gâteaux" : "Ça, c'est le gâteau"} de ${qui}. Et ${autres > 1 ? "ceux" : "celui"} de ${qui === "Mona" ? "Kiki" : "Mona"} ?`,
  pourTous: "Ça, c'est pour tout le monde. Et pour Mona ?", unSeul: (id: string) => `Ça, c'est ${id === "paniers" ? "dans un seul panier" : "sur un seul nénuphar"}. Et en tout ?`, combienDe: (id: string) => `Ça, c'est le nombre de ${id === "paniers" ? "paniers" : "nénuphars"}.`,
  plusQueCa: "Il y en a plus que ça.", moinsQueCa: "Il y en a moins que ça.", monaPlus: "Mona en aura plus que ça.", monaMoins: "Mona en aura moins que ça.",
  doigts: "Raconte l'histoire avec tes doigts.", partage: "Partage les bonbons : touche une assiette.", bonbonsDeMona: "Combien y en a-t-il chez Mona ?", autantChacun: "Chacun doit en avoir autant.",
  // la deuxième aide dit comment faire : avec ce qu'on voit ; sous la nappe, avec les doigts
  compteTout: (id: string) => BOUGE[id][1],
  leveEncore: (a: number, b: number) => `Lève ${doigts(a)}, puis encore ${b === 1 ? "un" : b}. Compte-les tous.`, baisse: (a: number, b: number) => `Lève ${doigts(a)}, baisse ${doigts(b)}, et compte ceux qui restent.`,
  doigtsPour: (b: number, id: string) => `Lève ${b} doigts pour chaque ${id === "paniers" ? "panier" : "nénuphar"}, puis compte-les tous.`,
  unPourChacun: "Un pour chacun, puis encore un pour chacun.",
  chacunSonTour: (id: string) => (id === "paniers" ? "Compte les pommes, un panier après l'autre." : "Compte les grenouilles, un nénuphar après l'autre."),
  regardeEtCompte: "Regarde bien, et compte.",
  ilEnReste: (n: number, id: string) => (n === 1 ? `Oui ! Il en reste ${OBJETS[id].f ? "une seule" : "un seul"}.` : `Oui ! Il en reste ${n}.`), chacun: (n: number) => `Oui ! ${n} pour chacun.`,
  paquets: (a: number, b: number) => `Oui ! ${Array(a).fill(b).join(" et ")}, ça fait ${a * b}.`,
  // doubles et moitiés
  double: "La coccinelle a autant de points de chaque côté. Combien de points a-t-elle en tout ?",
  unCote: "Ça, c'est d'un seul côté. De l'autre côté, il y en a autant.",
  sousLaFeuille: "Sous la feuille, il y a autant de points.", etEncore: (n: number) => `Ça fait ${n}, et encore ${n}.`, tousLesPoints: "Compte tous les points.",
  doubleOui: (n: number) => `Le double de ${n}, c'est ${2 * n}.`,
  moitie: (n: number, id: string) => `Basile a ${compte(n, OBJETS[id])}. Il en donne la moitié à Mona. Combien ${de(OBJETS[id])} aura Mona ?`,
  toutPas: (id: string) => `Ça, ce sont tous les ${OBJETS[id].des}. Mona n'en a que la moitié.`, deuxParts: "On fait deux parts pareilles. La moitié, c'est une part.", unPourUn: "Un pour Basile, un pour Mona, et on recommence.", regardeParts: "Regarde les deux parts.",
  moitieOui: (n: number) => `Oui ! La moitié de ${n}, c'est ${n / 2}.`,
  // partout
  encore: "Cherche encore.", brille: "Le bon nombre, c'est celui qui brille.",
};
const ph = PHRASES_DEFIS;

// ---------- Les exercices ----------
type Tirage = { ctx: Ctx; r: Rng; level: number };
export const S = { comparer: "NUM.COMPARER", decomposer: "NUM.DECOMPOSER", problemes: "NUM.PROBLEMES", doubles: "NUM.DOUBLES" };
const base = (t: Tirage, kind: Kind, skill: string, difficulty: number, guess: number, form: Item["form"]) => ({ kind, level: t.level, skill, difficulty, guess, form });
const vus = (ctx: Ctx, skill: string) => ctx.profile.skills?.[skill]?.n ?? 0;
/** L'enfant est à l'aise : assez d'exercices, et plutôt réussis (des échecs ne rendent pas la suite plus dure). */
const aLAise = (ctx: Ctx, skill: string, n: number) => vus(ctx, skill) >= n && (ctx.profile.skills[skill].theta ?? 0) >= 0;
/** L'objet que l'enfant n'a pas vu depuis le plus longtemps. */
const objetPour = (t: Tirage, l: readonly string[] = CHOIX_OBJETS) => [...t.r.shuffle(l)].sort((a, b) => (t.ctx.objets?.[a] ?? 0) - (t.ctx.objets?.[b] ?? 0))[0];

export function plusItem(t: Tirage, [g, d]: [number, number], cherche: "plus" | "moins", objet = objetPour(t)): DefiItem {
  const dix = [...Array(10).keys()], bonne = (g > d) === (cherche === "plus") ? 0 : 1;
  return { ...base(t, "plus", S.comparer, -0.8 + 0.08 * Math.max(g, d) + (Math.abs(g - d) === 1 ? 0.2 : 0) + (cherche === "moins" ? 0.2 : 0), 1 / 2, "image"), objet, paniers: [g, d], places: [t.r.shuffle(dix), t.r.shuffle(dix)], cherche, bonne, choix: [0, 1], prompt: ph.plus(objet, cherche) };
}
export function autantItem(t: Tirage, n: number, objet?: string, modele?: string): DefiItem {
  const m = modele ?? objetPour(t), o = objet ?? objetPour(t, CHOIX_OBJETS.filter((x) => x !== m));
  return { ...base(t, "autant", S.comparer, -0.6 + 0.1 * n, 0, "manipulation"), objet: o, modele: m, bonne: n, choix: [], prompt: ph.autant(o, m) };
}
export function maisonItem(t: Tirage, n: number, nb = 3, objet = objetPour(t)): DefiItem {
  return { ...base(t, "maison", S.decomposer, -0.3 + 0.1 * n, 0, "manipulation"), objet, n, facons: Math.min(3, nb, n + 1), premiere: !t.ctx.objets?.maison, bonne: n, choix: [], prompt: ph.maison(n, objet) };
}
export function chapeauItem(t: Tirage, n: number, vus: number, objet = objetPour(t)): DefiItem {
  const bonne = n - vus;
  return { ...base(t, "chapeau", S.decomposer, -0.4 + 0.12 * n, 1 / 3, "symbole"), objet, n, vus, bonne, choix: choixNombres(t.r, bonne, [vus, n]), prompt: ph.chapeau(n, objet) };
}
export function etageItem(t: Tirage, n: number, vus: number, cote: 0 | 1): DefiItem {
  const bonne = n - vus;
  return { ...base(t, "etage", S.decomposer, -0.1 + 0.12 * n, 1 / 3, "symbole"), objet: "pomme", n, vus, cote, bonne, choix: choixNombres(t.r, bonne, [vus, n]), prompt: ph.etage(n) };
}
export function histoireItem(t: Tirage, id: string, a: number, b: number, objets: boolean): DefiItem {
  const s = HISTOIRE[id], bonne = resultat(s.sorte, a, b);
  return { ...base(t, "histoire", S.problemes, (objets ? 0.2 : 0.7) + 0.06 * Math.max(a, bonne) + (s.sorte === "partager" ? 0.3 : s.sorte === "paquets" ? 0.2 : 0), 1 / 3, objets ? "image" : "recit"), objet: s.objet, histoire: id, a, b, objets, bonne, choix: choixNombres(t.r, bonne, piegesDe(s.sorte, a, b)), recit: true, pause: 200, prompt: ph.histoire };
}
export function doubleItem(t: Tirage, n: number): DefiItem {
  return { ...base(t, "double", S.doubles, 0.7 + 0.08 * n, 1 / 3, "image"), objet: "pomme", n, bonne: 2 * n, choix: choixNombres(t.r, 2 * n, [n], 22), prompt: ph.double };
}
export function moitieItem(t: Tirage, n: number, objet = objetPour(t, ["biscuit", "bonbon", "gateau"])): DefiItem {
  return { ...base(t, "moitie", S.doubles, 0.9 + 0.06 * n, 1 / 3, "recit"), objet, n, bonne: n / 2, choix: choixNombres(t.r, n / 2, [n]), prompt: ph.moitie(n, objet) };
}

/** Quand la réponse est 1, rien n'est plus petit : elle serait trop souvent le plus petit des trois nombres. On retire, une fois sur deux. */
const peuDe1 = <T,>(r: Rng, tirer: () => T, bonne: (x: T) => number): T => { const x = tirer(); return bonne(x) === 1 && r.next() < 0.5 ? tirer() : x; };

/** Un exercice voulu par un test de bout en bout. */
interface Impose { kind: Kind; /** les nombres proposés */ choix?: number[]; objet?: string; modele?: string; paniers?: [number, number]; cherche?: "plus" | "moins"; n?: number; vus?: number; facons?: number; cote?: 0 | 1; histoire?: string; a?: number; b?: number; objets?: boolean }
function impose(v: Impose, t: Tirage): DefiItem {
  switch (v.kind) {
    case "plus": return plusItem(t, v.paniers ?? [2, 5], v.cherche ?? "plus", v.objet ?? "pomme");
    case "autant": return autantItem(t, v.n ?? 4, v.objet ?? "poire", v.modele ?? "pomme");
    case "maison": return maisonItem(t, v.n ?? 5, v.facons ?? 3, v.objet ?? "pomme");
    case "chapeau": return chapeauItem(t, v.n ?? 5, v.vus ?? 3, v.objet ?? "pomme");
    case "etage": return etageItem(t, v.n ?? 8, v.vus ?? 5, v.cote ?? 1);
    case "histoire": return histoireItem(t, v.histoire ?? "cueillir", v.a ?? 3, v.b ?? 2, v.objets ?? true);
    case "double": return doubleItem(t, v.n ?? 4);
    default: return moitieItem(t, v.n ?? 6, v.objet ?? "biscuit");
  }
}

// ---------- Ce que voit l'enfant ----------
interface EtatDefi extends Etat {
  /** l'aide qui range toute seule : un numéro par aide ; un doigt posé l'arrête */
  range?: number;
  /** le panier qu'on vient de toucher, quand ce n'est pas le bon */
  essaye?: 0 | 1;
  bacs?: Bacs; coche?: HTMLElement; maison?: VueMaison; faites?: string[]; montrer?: () => void; compter?: (k: 0 | 1) => void; tableau?: Tableau;
}
const E = etats<EtatDefi>();
const enfants = (el: Element) => () => Array.from(el.querySelectorAll<HTMLElement>("[data-t]"));
const redire = (view: View) => (t: string) => { if (view.reecouter) view.reecouter(t); else void view.say(t); };

function rendrePlus(item: DefiItem, view: View) {
  const html = imageDe(OBJETS[item.objet]);
  const deux: HTMLElement[] = item.paniers!.map((n, k) => {
    const p = panier(k ? "orange" : "bleu", { bouton: true, cls: "df-choix", attrs: { "data-t": String(k), "aria-label": `Le panier ${k ? "orange" : "bleu"} : ${compte(n, OBJETS[item.objet])}` } });
    eparpiller(p.dedans, n, html, item.places![k]);
    p.el.addEventListener("click", () => {
      if (k === item.bonne) { view.answer(true, p.el); return; }
      const ici = ph.dans(k, n, item.objet), e = E.de(view)!; compter(k as 0 | 1); e.essaye = k as 0 | 1; E.rater(view, p.el, `${ici} ${ph.aussiLAutre}`, ici); e.essaye = undefined;
    });
    return p.el;
  });
  const compter = (k: 0 | 1) => { if (!deux[k].querySelector(".df-compte")) deux[k].insertAdjacentHTML("beforeend", `<b class="df-compte">${item.paniers![k]}</b>`); };
  const el = h("div", { class: "df-deux" }, ...deux);
  E.poser(view, { cartes: enfants(el), compter }, el);
}

function rendreAutant(item: DefiItem, view: View) {
  const o = OBJETS[item.objet], m = OBJETS[item.modele!];
  let fini = false;
  const modele = h("div", { class: "df-rang df-modele", role: "img", "aria-label": Maj(compte(item.bonne, m)) }, ...Array.from({ length: item.bonne }, () => h("span", { class: "df-objet", html: imageDe(m) })));
  const dedans = h("span", { class: "df-dedans df-rang" }), plateau = h("button", { type: "button", class: "df-rayon" }, dedans);
  const reserve = h("span", { class: "df-dedans" }), source = h("button", { type: "button", class: "card df-reserve" }, reserve);
  const coche = h("button", { type: "button", class: "round ok df-coche", "aria-label": "C'est prêt", html: icon("check", "#fff", 3) });
  const scene = h("div", { class: "df-autant" }, h("div", { class: "df-etabli", style: `--c:${item.bonne <= 5 ? 8 : 10}` }, modele, plateau), h("div", { class: "df-actions" }, source, coche));
  const b = bacs(scene, {
    html: imageDe(o), actif: () => !fini,
    bacs: [{ el: source, dedans: reserve, n: 1, sansFin: true, nom: () => `Ajouter ${compte(1, o)}` }, { el: plateau, dedans, n: 0, max: item.bonne <= 5 ? 8 : 10, nom: (n) => `${n ? Maj(compte(n, o)) : `Pas encore ${de(o)}`}${n ? ` : en enlever ${en(1, item.objet)}` : ""}` }],
    // toucher la réserve en ajoute un ; toucher le rang en enlève un
    toucher: (k, c) => (k === 0 ? [0, 1] : c[1] ? [1, 0] : null),
    // (le bouton vert brillait : le compte vient de changer)
    change: () => glow(coche, false),
  });
  coche.addEventListener("click", () => {
    if (fini) return;
    const n = b.comptes()[1];
    if (n === item.bonne) { fini = true; view.finJouee?.(vague(b.objets(1))); view.answer(true, plateau); return; }
    const non = n < item.bonne ? ph.pasAssez(item.objet) : ph.trop(item.objet); E.rater(view, plateau, `${non} ${ph.unePourChaque(item.objet, item.modele!)}`, non);
  });
  E.poser(view, { bacs: b, coche }, scene);
}

function rendreMaison(item: DefiItem, view: View) {
  const n = item.n!, o = OBJETS[item.objet], m = maison(n), faites: string[] = [];
  let fini = false, tour = 0;
  const tas = { dedans: h("span", { class: "df-dedans df-rang" }), el: h("button", { type: "button", class: "df-rayon df-pile" }) }; tas.el.append(tas.dedans);
  const deux = (["bleu", "orange"] as const).map((c) => panier(c, { bouton: true }));
  const cote = h("div", { class: "df-cote" }, h("div", { class: "df-deux df-petits" }, ...deux.map((p) => p.el)), tas.el), scene = h("div", { class: "df-scene-maison" }, m.el, cote);
  const b = bacs(scene, {
    html: imageDe(o), actif: () => !fini,
    bacs: [{ el: tas.el, dedans: tas.dedans, n, nom: (x) => (x ? `${Maj(compte(x, o))} à ranger` : "Tout est rangé") }, ...deux.map((p, k) => ({ el: p.el, dedans: p.dedans, n: 0, nom: (x: number) => `Le panier ${k ? "orange" : "bleu"} : ${x ? compte(x, o) : "vide"}` }))],
    // toucher un panier y met un fruit du tas ; quand le tas est vide, un fruit de l'autre panier
    toucher: (k, c) => (k === 0 ? (c[0] ? [0, c[1] <= c[2] ? 1 : 2] : null) : c[0] ? [0, k] : c[3 - k] ? [3 - k, k] : null),
    change: () => { tas.el.classList.toggle("df-vide", !b.comptes()[0]); void regarder(); },
  });
  async function regarder() {
    const moi = ++tour, [reste, x, y] = b.comptes();
    if (reste) return;
    // le temps de poser le doigt ailleurs : on ne juge que ce qui reste en place
    await sleep(650);
    if (moi !== tour || fini || !scene.isConnected) return;
    const cle = `${x}+${y}`;
    if (faites.includes(cle)) { void view.say(`${ph.deja(x, y)} ${ph.autre}`); return; }
    m.ecrire(faites.length, x, y); faites.push(cle); sfx.drum();
    if (faites.length < item.facons!) { view.etape?.(ph.autre); void view.say(`${ph.font(x, y)} ${ph.autre}`); return; }
    fini = true; item.derniere = [x, y]; view.answer(true, m.el);
  }
  const etat: EtatDefi = { bacs: b, maison: m, faites, range: 0, question: () => (faites.length ? ph.autre : item.prompt) };
  for (const t of ["pointerdown", "click"]) scene.addEventListener(t, () => { etat.range!++; });
  E.poser(view, etat, scene);
}

/** Un nombre à trouver, parmi trois. Ce que dit une erreur dépend de la sorte. */
function nombres(item: DefiItem, view: View, non: (x: number) => string, gagne?: () => Promise<unknown> | void) {
  const row = cartesNombres(item.choix, (x, b) => {
    if (x === item.bonne) { const p = gagne?.(); if (p) view.finJouee?.(p); view.answer(true, b); return; }
    const t = non(x); E.rater(view, b, `${t} ${ph.encore}`, t);
  });
  return row;
}
const ensemble = (item: DefiItem) => (x: number) => `${ph.font(item.vus!, x)} ${ph.ilEnFaut(item.n!)}`;
function rendreChapeau(item: DefiItem, view: View) {
  const c = chapeau(item.n!, item.vus!, OBJETS[item.objet]), row = nombres(item, view, ensemble(item), c.lever);
  E.poser(view, { cartes: enfants(row), montrer: c.ronds }, h("div", { class: "df-colonne" }, c.el, row));
}
function rendreEtage(item: DefiItem, view: View) {
  const n = item.n!, m = maison(n), autres = facons(n).filter(([a]) => a > 0 && a < n && a !== item.vus! && n - a !== item.vus!), l = view.rng.shuffle(autres).slice(0, 2), ici = item.cote!;
  // deux étages finis, pour montrer la règle ; et celui où il manque un nombre
  l.forEach(([a, b], k) => m.ecrire(k, a, b));
  const e = l.length; m.ecrire(e, ici ? item.vus! : null, ici ? null : item.vus!); const trou = m.fenetre(e, ici); trou.classList.add("df-trou");
  const remplir = async () => { m.ecrire(e, ici ? item.vus! : item.bonne, ici ? item.bonne : item.vus!); };
  const row = nombres(item, view, ensemble(item), remplir);
  E.poser(view, { cartes: enfants(row), montrer: () => { if (!trou.querySelector(".df-vides")) trou.insertAdjacentHTML("beforeend", points(item.bonne, "df-vides")); } }, h("div", { class: "df-scene-maison" }, m.el, row));
}
function rendreHistoire(item: DefiItem, view: View) {
  const s = HISTOIRE[item.histoire!], a = item.a!, b = item.b!;
  let montre = false, fini = false;
  const t = tableau(s.id, a, b, { nappe: !item.objets, actif: () => !fini && view.stage.isConnected }), fiches = fichesHistoire(s.id, a, b, redire(view));
  const non = (x: number) => {
    if (s.sorte === "partager") return x === a ? ph.pourTous : x > item.bonne ? ph.monaMoins : ph.monaPlus;
    if (s.sorte === "paquets") return x === b ? ph.unSeul(s.id) : x === a ? ph.combienDe(s.id) : x > item.bonne ? ph.moinsQueCa : ph.plusQueCa;
    if (s.id === "apporter" && (x === a || x === b)) return x === a ? ph.gateauxDe("Mona", a, b) : ph.gateauxDe("Kiki", b, a);
    return x === a ? `${ph.auDebut(a)} ${ph.etApres}` : x === b ? ph.cestLeNombre(s.id) : x > item.bonne ? ph.moinsQueCa : ph.plusQueCa;
  };
  // à la fin, et à la troisième aide, tout se voit ; et les bonbons sont partagés
  const montrer = () => { montre = true; t.lever(); if (t.partage) repartir(t.partage); };
  const row = nombres(item, view, non, async () => { montrer(); fini = true; await sleep(500); });
  // l'histoire se joue pendant qu'on la dit : la première phrase remet tout au début, la deuxième fait arriver ou partir. (Une fois la
  // fin montrée, elle reste : l'enfant est en train de compter. Sous la nappe, rien ne bouge : une pomme passerait par-dessus)
  if (item.objets) new MutationObserver(() => { const k = Array.from(fiches.children).findIndex((f) => f.classList.contains("saying")); if (!montre && (k === 0 || k === 1)) t.jouer(k as 0 | 1); }).observe(fiches, { subtree: true, attributes: true, attributeFilter: ["class"] });
  E.poser(view, { cartes: enfants(row), tableau: t, montrer }, h("div", { class: `df-histoire${item.objets ? "" : " df-sans"}` }, fiches, h("div", { class: "df-colonne" }, t.el, row)));
}
function rendreDouble(item: DefiItem, view: View) {
  const c = coccinelle(item.n!), row = nombres(item, view, (x) => (x === item.n ? ph.unCote : x > item.bonne ? ph.moinsQueCa : ph.plusQueCa), c.lever);
  E.poser(view, { cartes: enfants(row), montrer: () => void c.lever() }, h("div", { class: "df-colonne" }, c.el, row));
}
function rendreMoitie(item: DefiItem, view: View) {
  let fini = false;
  const p = partageur(item.n!, ["basile", "mona"], OBJETS[item.objet], () => !fini && view.stage.isConnected);
  const partager = () => repartir(p.bacs);
  const row = nombres(item, view, (x) => (x === item.n ? ph.toutPas(item.objet) : `${ph.font(x, x)} ${ph.ilEnFaut(item.n!)}`), async () => { partager(); fini = true; await sleep(500); });
  E.poser(view, { cartes: enfants(row), bacs: p.bacs, montrer: partager }, h("div", { class: "df-colonne" }, p.el, row));
}
function rendre(item: DefiItem, view: View) {
  ({ plus: rendrePlus, autant: rendreAutant, maison: rendreMaison, chapeau: rendreChapeau, etage: rendreEtage, histoire: rendreHistoire, double: rendreDouble, moitie: rendreMoitie })[item.kind](item, view);
}

// ---------- Les aides ----------
// (trois erreurs de suite mènent de la deuxième aide à la quatrième : celle-ci montre aussi ce que montre la troisième)
function aide(item: DefiItem, step: number, view: View): string {
  const e = E.de(view), cs = e?.cartes?.() ?? [], finale = (t: string = ph.brille) => { e?.montrer?.(); eclairer(cs, String(item.bonne)); return t; };
  switch (item.kind) {
    case "plus":
      if (step <= 1) return ph.lUnPuisLAutre;
      // l'un, puis l'autre ; après une erreur, qui a déjà compté le panier touché : l'autre
      if (step < 4) { const k = e?.essaye !== undefined ? 1 - e.essaye : step - 2; if (step === 3) e?.compter?.(0); e?.compter?.(k as 0 | 1); return ph.dans(k, item.paniers![k], item.objet); }
      e?.compter?.(0); e?.compter?.(1);
      return finale(ph.panierBrille);
    case "autant": {
      const n = e?.bacs?.comptes()[1] ?? 0, but = item.bonne;
      if (n === but && step > 1) { if (e?.coche) glow(e.coche); return ph.pret; }
      if (step <= 1) return ph.unePourChaque(item.objet, item.modele!);
      if (step === 2) return ph.compteLes(item.modele!);
      if (step === 3) return ph.ilYA(but, item.modele!);
      // l'aide en ajoute un, ou en enlève un ; l'enfant finit
      e?.bacs?.bouger(n > but ? 1 : 0, n > but ? 0 : 1);
      return n > but ? ph.unDeMoins(item.objet) : ph.unDePlus(item.objet);
    }
    case "maison": {
      const c = e?.bacs?.comptes() ?? [0, 0, 0], faites = e?.faites ?? [], n = item.n!;
      if (step <= 1) return c[0] ? ph.quelques : ph.change;
      if (step === 2) return faites.some((f) => /^0\+|\+0$/.test(f)) ? ph.lesDeux : ph.plusieurs;
      // (la façon la plus proche de ce qu'il a déjà fait ; tout du même côté, seulement s'il ne reste que ça)
      const reste = facons(n).map(([a]) => a).filter((a) => !faites.includes(`${a}+${n - a}`)), but = [...reste].sort((a, b) => +!(a % n) - +!(b % n) || Math.abs(a - c[1]) - Math.abs(b - c[1]))[0];
      if (step === 3) return ph.essaie(but, n, item.objet);
      // l'aide dit ce qu'elle fait, puis range tout de cette façon, un fruit après l'autre (l'enfant s'y remet : elle s'arrête)
      const moi = ++e!.range!;
      void view.say(ph.montre(but, n, item.objet)).then(async () => { for (let k = 0; k < 12; k++) { const [r, x] = e!.bacs!.comptes(); if (moi !== e!.range || !view.stage.isConnected || (!r && x === but)) return; e!.bacs!.bouger(r ? 0 : x > but ? 1 : 2, r ? (x < but ? 1 : 2) : x > but ? 2 : 1); await sleep(320); } });
      return "";
    }
    case "chapeau":
      if (step <= 1) return ph.compteCeuxLa;
      if (step === 2) return `${ph.tuVois(item.vus!, item.objet)} ${ph.continue(item.n!)}`;
      if (step === 3) { e?.montrer?.(); return ph.ronds; }
      return finale();
    case "etage":
      if (step <= 1) return ph.fenetre;
      if (step === 2) return `${ph.ilYAdeja(item.vus!)} ${ph.continue(item.n!)}`;
      if (step === 3) { e?.montrer?.(); return ph.rondsVides; }
      return finale();
    case "histoire": {
      const id = item.histoire!, s = HISTOIRE[id].sorte, a = item.a!, b = item.b!;
      if (step <= 1) {
        const [reste, ...parts] = e?.tableau?.partage?.comptes() ?? [1];
        return s !== "partager" || !item.objets ? ph.doigts : reste ? ph.partage : new Set(parts).size === 1 ? ph.bonbonsDeMona : ph.autantChacun;
      }
      if (step === 2) return s === "partager" ? ph.unPourChacun : s === "paquets" ? (item.objets ? ph.chacunSonTour(id) : ph.doigtsPour(b, id)) : item.objets ? ph.compteTout(id) : s === "ajouter" ? ph.leveEncore(a, b) : ph.baisse(a, b);
      if (step === 3) { e?.montrer?.(); return ph.regardeEtCompte; }
      return finale();
    }
    case "double":
      if (step <= 1) return ph.sousLaFeuille;
      if (step === 2) return ph.etEncore(item.n!);
      if (step === 3) { e?.montrer?.(); return ph.tousLesPoints; }
      return finale();
    case "moitie":
      if (step <= 1) return ph.deuxParts;
      if (step === 2) return ph.unPourUn;
      if (step === 3) { e?.montrer?.(); return ph.regardeParts; }
      return finale();
  }
}

function reussite(item: DefiItem): string {
  switch (item.kind) {
    case "plus": { const [g, d] = item.paniers!, [a, b] = item.bonne ? [d, g] : [g, d]; return `Oui ! ${ph.que(a, b)}`; }
    case "autant": return ph.autantOui(item.objet, item.modele!);
    case "maison": return `Oui ! ${item.derniere ? `${ph.font(...item.derniere)} ` : ""}${ph.pleine}`;
    case "chapeau": case "etage": return `Oui ! ${ph.font(item.vus!, item.bonne)}`;
    case "double": return `Oui ! ${ph.font(item.n!, item.n!)} ${ph.doubleOui(item.n!)}`;
    case "moitie": return ph.moitieOui(item.n!);
    case "histoire": {
      const s = HISTOIRE[item.histoire!].sorte, a = item.a!, b = item.b!;
      return s === "ajouter" ? `Oui ! ${ph.font(a, b)}` : s === "enlever" ? ph.ilEnReste(item.bonne, item.objet) : s === "partager" ? ph.chacun(item.bonne) : ph.paquets(a, b);
    }
  }
}

const GOMMETTES = {
  paniers: "Celle-ci, c'est pour tout ce que tu as bien comparé.", maison: "Celle-ci, c'est pour la maison que tu as remplie.", chapeau: "Celle-ci, c'est pour ce que tu as trouvé sous le chapeau.", histoire: "Celle-ci, c'est pour les histoires où tu as trouvé le bon nombre.", coccinelle: "Celle-ci, c'est pour les doubles et les moitiés que tu as trouvés.",
};
type Gommette = keyof typeof GOMMETTES;
const SORTE: Record<Kind, Gommette> = { plus: "paniers", autant: "paniers", maison: "maison", chapeau: "chapeau", etage: "maison", histoire: "histoire", double: "coccinelle", moitie: "coccinelle" };
/** Les images de la gommette, dans son rond. */
export function defiStickerSVG(ref?: string): string {
  const k = (ref && ref in GOMMETTES ? ref : "paniers") as Gommette;
  const dedans = {
    paniers: () => calqueSVG("defis/panier-bleu", 5, 12, 0.1) + calqueSVG("defis/panier-orange", 19, 32, 0.1),
    maison: () => calqueSVG("defis/maison", 12, 5, 0.096),
    chapeau: () => calqueSVG("defis/chapeau", 6, 17, 0.132),
    histoire: () => calqueSVG("defis/pommier", 3, 5, 0.1) + ([[18, 26], [35, 20], [50, 28], [30, 36], [44, 40]] as const).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#E2564A" stroke="#A93A31" stroke-width=".8"/>`).join(""),
    coccinelle: () => calqueSVG("defis/coccinelle", 7, 11, 0.108) + [[24, 34], [26, 46], [46, 34], [44, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#2B2F42"/>`).join(""),
  }[k]();
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><defs><clipPath id="df-rond"><circle cx="35" cy="35" r="32"/></clipPath></defs><circle cx="37" cy="38" r="33" fill="#B9D3F2"/><circle cx="35" cy="35" r="33" fill="#EDF5FF" stroke="#A9C8EF" stroke-width="1.5"/><g clip-path="url(#df-rond)">${dedans}</g></svg>`;
}

export const defis: ActivityModule<DefiItem> = {
  id: "defis", title: "Les défis de Basile", court: "Les défis", domain: "nombres", island: "nombres", host: "basile",
  maxLevel: 6, items: 5,
  skills: Object.values(S),
  card: `<svg viewBox="0 0 48 44" aria-hidden="true" style="display:block;width:1.05em;height:.96em"><path d="M4 20 L24 3 L44 20 Z" fill="#4C8FD9" stroke="#2F6FB5" stroke-width="2.4" stroke-linejoin="round"/><rect x="8" y="20" width="32" height="21" rx="2" fill="#F3D5AB" stroke="#A86F3E" stroke-width="2.2"/><rect x="12" y="25" width="10" height="11" rx="2" fill="#FFF8E8" stroke="#2F6FB5" stroke-width="2"/><rect x="26" y="25" width="10" height="11" rx="2" fill="#FFF8E8" stroke="#B96F14" stroke-width="2"/></svg>`,
  pitch: "Les défis de Basile, pour comparer, partager, et trouver combien.",
  startLevel: () => 1,
  sorte: (it) => (it.kind === "histoire" ? HISTOIRE[it.histoire!].sorte : it.kind),
  identity: (it) => `${it.kind}:${it.cherche ?? ""}${it.paniers ? [...it.paniers].sort((a, b) => a - b).join("-") : ""}:${it.histoire ?? ""}${it.a ?? ""}-${it.b ?? ""}${it.objets === false ? "s" : ""}:${it.paniers ? "" : it.n ?? it.bonne}-${it.vus ?? ""}`,
  // (« maison » : l'enfant en a vu une)
  objets: (it) => (it.kind === "histoire" || it.kind === "double" || it.kind === "etage" ? [] : it.kind === "maison" ? [it.objet, "maison"] : it.modele ? [it.modele, it.objet] : [it.objet]),

  generate(level, ctx) {
    const r = ctx.rng, t: Tirage = { ctx, r, level }, x = r.next();
    // Tests de bout en bout : __archipelTest.defis = [{ kind: "maison", n: 5 }].
    const voulu = (globalThis as { __archipelTest?: { defis?: Impose[] } }).__archipelTest?.defis?.shift();
    if (voulu) { const it = impose(voulu, t); return voulu.choix ? { ...it, choix: voulu.choix } : it; }
    const petit = premiersPas(ctx.profile), deux = (max: number, ecart: number) => tirerPaniers(r, max, ecart);
    // (dans « Premiers pas », « le plus » d'abord ; « le moins » vient quand l'enfant est à l'aise)
    const q = () => ((petit && !aLAise(ctx, S.comparer, 10)) || r.next() < 0.6 ? "plus" : "moins") as "plus" | "moins";
    const cache = (min: number, max: number) => peuDe1(r, () => { const n = r.int(min, max); return [n, r.int(1, n - 1)] as const; }, ([n, vus]) => n - vus);
    const histoire = (objets: boolean) => {
      // les premières ont de petits nombres
      const max = aLAise(ctx, S.problemes, 4) ? 10 : 6, y = r.next(), s: Sorte = y < 0.36 ? "ajouter" : y < 0.7 ? "enlever" : y < 0.86 ? "partager" : "paquets", h_ = r.pick(HISTOIRES.filter((z) => z.sorte === s));
      return histoireItem(t, h_.id, ...peuDe1(r, () => r.pick(nombresDe(s, max)), ([a, b]) => resultat(s, a, b)), objets);
    };
    switch (level) {
      case 1: return x < 0.58 ? plusItem(t, deux(6, aLAise(ctx, S.comparer, 3) ? 1 : 2), q()) : autantItem(t, r.int(2, petit ? 4 : 5));
      case 2: return x < 0.4 ? maisonItem(t, r.pick([5, 5, 5, 4, 4, 6, 3])) : x < 0.75 ? chapeauItem(t, ...cache(3, 5)) : x < 0.88 ? plusItem(t, deux(8, 1), q()) : autantItem(t, r.int(4, 7));
      case 3: return x < 0.38 ? chapeauItem(t, ...cache(6, 10)) : x < 0.74 ? etageItem(t, ...cache(6, 10), r.next() < 0.5 ? 0 : 1) : x < 0.88 ? maisonItem(t, r.int(6, 7)) : plusItem(t, deux(10, 1), q());
      case 4: return histoire(true);
      case 5: return histoire(false);
      // les premiers doubles ne dépassent pas 10
      default: { const max = aLAise(ctx, S.doubles, 6) ? 10 : 5; return x < 0.46 ? doubleItem(t, r.int(1, max)) : x < 0.82 ? moitieItem(t, 2 * peuDe1(r, () => r.int(1, Math.min(5, max)), (n) => n)) : histoire(false); }
    }
  },

  render: rendre,
  hint: (item, step, view) => E.aide(view, aide(item, step, view)),
  success: reussite,
  // le chapeau, la nappe, la feuille se lèvent, la maison est pleine : la petite fête ne les cache pas
  feteDiscrete: (it) => it.kind !== "plus",

  // une seule fois, avant la toute première maison : ouvrir ses volets
  avant: (item, _ctx, dire) => (item.premiere ? visiteMaison(dire) : null),
  cloture: (_ctx, dire) => cueillette(dire),

  sticker(summary) {
    const k = SORTE[(summary.last as DefiItem | null)?.kind ?? "plus"];
    return { kind: "defi", ref: k, reason: GOMMETTES[k], svg: defiStickerSVG(k) };
  },

  tip(item) {
    switch (item.kind) {
      case "plus": return "à table : « qui a le plus de petits pois ? » Laissez-le compter, puis comparer.";
      case "autant": return "mettez le couvert ensemble : autant de verres que d'assiettes, une par une.";
      case "maison": return "avec 5 bouchons et vos deux mains : « il y en a combien dans celle-ci ? et dans l'autre ? »";
      case "chapeau": return "jouez avec de vrais objets et un bol retourné : montrez-en, cachez le reste, et il devine.";
      case "etage": return "comptez à partir du nombre qu'on voit, un doigt de plus à chaque fois : « 5… 6, 7, 8 ».";
      case "histoire": return "laissez-le rejouer l'histoire avec ses doigts, ou avec des cubes, sans donner la réponse.";
      case "double": return "les doubles des doigts : 2 et 2, 3 et 3… les deux mains montrent pareil.";
      default: return "partagez un vrai goûter en deux : « un pour toi, un pour moi », puis comptez une seule part.";
    }
  },
};
/** Tout ce que Basile peut dire dans cette activité (pour la voix naturelle : scripts/voix/inventaire.ts). */
export function voiceLines(): { text: string; fam: string }[] {
  const out = new Map<string, string>(), dit = (fam: string, ...l: (string | string[])[]) => { for (const t of l.flat()) if (t && !out.has(t)) out.set(t, `defis:${fam}`); }, suite = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  dit("pitch", defis.pitch); dit("gommette", Object.values(GOMMETTES)); dit("partout", ph.encore, ph.brille);
  for (const id of CHOIX_OBJETS) {
    dit("comparer", ph.plus(id, "plus"), ph.plus(id, "moins"), suite(1, 10).flatMap((n) => [ph.dans(0, n, id), ph.dans(1, n, id), ph.tuVois(n, id)]), suite(2, 7).map((n) => ph.ilYA(n, id)), ph.pasAssez(id), ph.trop(id), ph.compteLes(id), ph.unDePlus(id), ph.unDeMoins(id));
    for (const m of CHOIX_OBJETS) if (m !== id) dit("comparer", ph.autant(id, m), ph.autantOui(id, m), ph.unePourChaque(id, m));
    dit("decomposer", suite(3, 7).map((n) => ph.maison(n, id)), suite(3, 10).map((n) => ph.chapeau(n, id)));
  }
  dit("comparer", ph.aussiLAutre, ph.lUnPuisLAutre, ph.panierBrille, ph.pret, suite(1, 10).flatMap((a) => suite(1, 10).filter((b) => b !== a).map((b) => `Oui ! ${ph.que(a, b)}`)));
  dit("decomposer", ph.autre, `Oui ! ${ph.pleine}`, ph.quelques, ph.change, ph.plusieurs, ph.lesDeux, ph.compteCeuxLa, ph.ronds, ph.fenetre, ph.rondsVides, ["pomme", "citron"].flatMap((id) => suite(0, 7).flatMap((n) => [ph.essaie(n, 7, id), ph.montre(n, 7, id)])), suite(1, 9).map(ph.ilYAdeja), suite(2, 10).flatMap((n) => [ph.ilEnFaut(n), ph.continue(n)]), suite(5, 10).map(ph.etage));
  for (const a of suite(0, 10)) for (const b of suite(0, 10)) if (a + b >= 2 && a + b <= 20) dit("decomposer", ph.font(a, b), a + b <= 7 ? ph.deja(a, b) : "");
  dit("histoires", ph.histoire, ph.etApres, ([[2, 2], [2, 1], [1, 2], [1, 1]] as const).flatMap(([n, m]) => [ph.gateauxDe("Mona", n, m), ph.gateauxDe("Kiki", n, m)]), ph.pourTous, ["paniers", "nenuphars"].flatMap((id) => [ph.unSeul(id), ph.combienDe(id), ph.chacunSonTour(id), ...suite(2, 5).map((b) => ph.doigtsPour(b, id))]), ph.plusQueCa, ph.moinsQueCa, ph.monaPlus, ph.monaMoins, ph.doigts, ph.partage, ph.bonbonsDeMona, ph.autantChacun, ph.unPourChacun, ph.regardeEtCompte);
  for (const id of Object.keys(BOUGE)) dit("histoires", id === "apporter" ? "" : ph.cestLeNombre(id), ph.compteTout(id));
  for (const [a, b] of nombresDe("ajouter", 10)) dit("histoires", ph.leveEncore(a, b)); for (const [a, b] of nombresDe("enlever", 10)) dit("histoires", ph.baisse(a, b));
  for (const s of HISTOIRES) for (const [a, b] of nombresDe(s.sorte, 10)) dit("histoires", [...s.dit(a, b), s.question], ph.auDebut(a), s.sorte === "enlever" ? ph.ilEnReste(a - b, s.objet) : s.sorte === "partager" ? ph.chacun(a / b) : s.sorte === "paquets" ? ph.paquets(a, b) : "");
  dit("doubles", ph.double, ph.unCote, ph.sousLaFeuille, ph.tousLesPoints, ["biscuit", "bonbon", "gateau"].map(ph.toutPas), ph.deuxParts, ph.unPourUn, ph.regardeParts, suite(1, 10).flatMap((n) => [ph.etEncore(n), ph.doubleOui(n)]), suite(5, 22).map(lireNombre), suite(1, 5).flatMap((k) => [ph.moitieOui(2 * k), ...["biscuit", "bonbon", "gateau"].map((id) => ph.moitie(2 * k, id))]));
  dit("scenes", VISITE.texte, VISITE.encore, VISITE.fin, VISITE.touche, VISITE_ETAGES.map(([a, b]) => VISITE.etage(a, b)), CUEILLETTE.texte, CUEILLETTE.touche, CUEILLETTE.fin, suite(1, 9).map(CUEILLETTE.compte));
  return [...out].map(([text, fam]) => ({ text, fam }));
}

export const DEFIS_CSS = DEFIS_SCENE_CSS;
