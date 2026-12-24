// Île du Cœur — « Mon corps » (livraison 6, lot 3), avec Pico : nommer les parties du corps et le visage, les doigts, là
// où ça plie, les cinq sens, puis ce qu'il y a dedans (D30). Six niveaux :
//   1 les grandes parties, 2 le visage, 3 la main et le pied, 4 le pantin qui plie, 5 les cinq sens, 6 dedans.
// Six sortes d'exercices :
//   toucher : « Touche le ventre. » ; la partie touchée est nommée, juste ou pas ;
//   devinette : « Je suis le plus long des doigts. Qui suis-je ? » ;
//   nommer : une partie est montrée, l'enfant dit son nom tout haut, puis cherche la bulle qui le dit ;
//   sens : « Avec quoi sens-tu l'odeur de la rose ? », sur le visage et la main ; chose : « Qu'est-ce qu'on peut entendre ? » ;
//   trajet : la pomme, organe par organe, jusqu'au bout.
// À la fin de la partie, la gym du pantin : trois mouvements à faire pour de vrai.
import type { ActivityModule, Ctx, Item, View } from "../host";
import type { Rng } from "../core";
import { emoji } from "../lexique";
import { nombreDeChoix, premiersPas } from "../parcours";
import { sfx } from "../services";
import { ARTICULATIONS, AUTRES, DEDANS, ETAPES_TRAJET, FIGURES, GRANDES, MAIN, PARTIE, QUESTIONS_SENS, SENS, TRAJET, VISAGE, nommee, questionTrajet, type Chose, type FigureId, type Partie, type QuestionSens, type Sens } from "../corps";
import { calqueSVG, imgHTML } from "../design/dessins";
import { Doigt } from "../doigt";
import { glow, h } from "../ui";
import { CORPS_SCENE_CSS, Maj, MOUVEMENTS_GYM, PRES_POMME, apresErreur, figure, gymPantin, pantin, pomme, versDessin, type Figure, type Pantin } from "./corps_scene";
import { TEMPS_DE_DIRE, ditToutSeul, reponsesDites } from "./voix_haute";

export type Kind = "toucher" | "devinette" | "nommer" | "sens" | "chose" | "trajet";
export interface CorpsItem extends Item {
  kind: Kind;
  /** la partie à trouver ; un sens (« ouie ») ; une question des sens (« entendre ») ; « pomme » */
  cible: string;
  figure: FigureId;
  /** l'enfant vu de face et de dos, côte à côte */
  deux?: boolean;
  /** les noms proposés par les bulles */
  choix?: string[];
  /** la chose à sentir (sens), ou la bonne réponse (chose) et ses cartes */
  chose?: Chose;
  images?: Chose[];
}

// ---------- Ce que dit Pico ----------
const cest = (p: { pluriel?: boolean }) => (p.pluriel ? "ce sont" : "c'est");
export const PHRASES_CORPS = {
  toucher: (p: Partie) => `Touche ${p.nom}.`,
  plier: (p: Partie) => `Touche ${p.nom} du pantin.`,
  devinette: (p: Partie) => `${p.qui} ${p.pluriel ? "Qui sommes-nous ? Touche-nous." : "Qui suis-je ? Touche-moi."}`,
  nommer: "Comment ça s'appelle, ici ? Dis-le tout haut. Puis cherche la bulle qui dit pareil.",
  nommerPantin: "Regarde où le pantin plie. Comment ça s'appelle ? Dis-le tout haut. Puis cherche la bulle qui dit pareil.",
  bulle: (p: Partie) => `${Maj(p.nom)}.`,
  sens: (avec: string) => `${avec} Montre avec quoi, sur le visage ou sur la main.`,
  pomme: "Tu croques une pomme, et tu l'avales. Où va-t-elle ? Montre son chemin, étape par étape.",
  // les réponses justes
  oui: (p: Partie) => `Oui ! ${Maj(cest(p))} ${p.nom}. ${p.fait}`,
  ouiSens: (s: Sens) => `Oui ! ${s.dit}`,
  ouiChose: (q: QuestionSens, x: Chose) => `Oui ! ${Maj(x.nom)}, ${q.oui}`,
  // les autres : on nomme ce que l'enfant a touché, puis on redit ce qu'on cherche
  ca: (p: { nom: string; pluriel?: boolean }) => `Ça, ${cest(p)} ${p.nom}.`,
  cherche: (p: Partie) => `Cherche ${p.nom}.`,
  devinetteEncore: (p: Partie) => `Écoute encore. ${p.qui}`,
  cetteBulle: (p: Partie) => `Cette bulle dit… ${p.nom}. Regarde bien, et écoute encore.`,
  sensEncore: (s: Sens) => `${s.dit} Cherche encore.`,
  chosePas: (q: QuestionSens, x: Chose) => `${Maj(x.nom)}, ${q.non}`,
  encore: "Cherche encore.",
  pasLa: "La pomme n'y passe pas.",
  plusTard: "La pomme y passe plus tard.",
  dejaPasse: "La pomme est déjà passée par là.",
  // les aides
  la: "C'est là que ça brille.",
  bulleBrille: "C'est la bulle qui brille.",
  carteBrille: "C'est l'image qui brille.",
  suite: (p: Partie) => `Elle va dans ${p.nom}.`,
  // où chercher, sans dire le nom : le sujet est dit, pour qu'on ne croie pas que Plume parle de ce que l'enfant a touché
  cherchee: (p: Partie) => `La partie que tu cherches ${p.la}.`,
  entouree: (p: Partie) => `La partie entourée ${p.la}.`,
  plieIci: (p: Partie) => `Le pantin plie ${p.la}.`,
};
const ph = PHRASES_CORPS;
const COULEURS_BULLES = ["rose", "jaune", "bleue"];

// ---------- Exercices ----------
type Cible = { figure: FigureId; cible: string };
const sur = (figure: FigureId, ...cibles: string[]): Cible[] => cibles.map((cible) => ({ figure, cible }));
/** Ce qu'on demande à chaque niveau, et sur quel dessin. */
export const CIBLES: Record<number, Cible[]> = {
  1: [...sur("enfant-face", ...GRANDES.filter((p) => p.id !== "dos").map((p) => p.id)), ...sur("enfant-dos", "dos")],
  2: [...sur("visage", "cheveux", "front", "sourcil", "yeux", "nez", "joue", "bouche", "menton", "oreille"), ...sur("bouche", "levre", "dent", "langue"), ...sur("oeil", "sourcil", "cil")],
  3: [...sur("main", "pouce", "index", "majeur", "annulaire", "auriculaire", "paume", "poignet"), ...sur("main-dos", "ongle", "dosmain"), ...sur("pied", "orteil", "talon", "cheville")],
  4: sur("pantin", ...ARTICULATIONS.map((p) => p.id)),
  6: [...sur("dedans", ...DEDANS.slice(0, 9).map((p) => p.id)), ...sur("squelette", "crane", "cote", "colonne")],
};
const DOIGTS = ["pouce", "index", "majeur", "annulaire", "auriculaire"];
/** Avec « Premiers pas » : pas les mots les plus rares (de tous les doigts, seulement le pouce). */
const PLUS_TARD = new Set(["poitrine", "sourcil", "cil", "levre", "paume", "dosmain", "poignet", "cheville", ...DOIGTS.slice(1)]);
const COMPETENCE: Record<FigureId, string> = {
  "enfant-face": "CORPS.PARTIES", "enfant-dos": "CORPS.PARTIES", visage: "CORPS.VISAGE", bouche: "CORPS.VISAGE", oeil: "CORPS.VISAGE",
  main: "CORPS.MAIN", "main-dos": "CORPS.MAIN", pied: "CORPS.MAIN", pantin: "CORPS.ARTICULATIONS", dedans: "CORPS.DEDANS", squelette: "CORPS.DEDANS",
};
const DIFFICULTE: Record<string, number> = { "CORPS.PARTIES": -0.9, "CORPS.VISAGE": -0.5, "CORPS.MAIN": 0.3, "CORPS.ARTICULATIONS": 0.5, "CORPS.SENS": 0.2, "CORPS.DEDANS": 0.9, "CORPS.DIGESTION": 1.3 };
const difficile = (skill: string, plus = 0) => Math.round((DIFFICULTE[skill] + plus) * 100) / 100;

function toucherItem(c: Cible, level: number, r: Rng, deux = c.cible === "dos" || (level <= 2 && r.next() < 0.3)): CorpsItem {
  const skill = COMPETENCE[c.figure], corps = c.figure.startsWith("enfant"), p = PARTIE[c.cible];
  return { kind: "toucher", figure: c.figure, cible: c.cible, ...(corps && deux ? { deux: true } : {}), level, skill, form: "manipulation",
    guess: 1 / FIGURES[c.figure].parties.length, difficulty: difficile(skill), prompt: c.figure === "pantin" ? ph.plier(p) : ph.toucher(p) };
}
function devinetteItem(c: Cible, level: number): CorpsItem {
  const skill = COMPETENCE[c.figure];
  return { kind: "devinette", figure: c.figure, cible: c.cible, level, skill, form: "recit", guess: 1 / FIGURES[c.figure].parties.length, difficulty: difficile(skill, 0.3), prompt: ph.devinette(PARTIE[c.cible]) };
}
function nommerItem(c: Cible, level: number, r: Rng, ctx: Ctx): CorpsItem {
  const skill = COMPETENCE[c.figure], n = nombreDeChoix(ctx.profile, skill, 3);
  // d'autres parties que ce niveau apprend, celles du même dessin d'abord
  const autour = [...new Set([...CIBLES[niveauDe(c)].filter((x) => x.figure === c.figure), ...CIBLES[niveauDe(c)]].map((x) => x.cible))]
    .filter((x) => x !== c.cible && !(premiersPas(ctx.profile) && PLUS_TARD.has(x)))
    // un ongle entouré est aussi le bout d'un doigt : « l'annulaire » se défendrait
    .filter((x) => c.cible !== "ongle" || !DOIGTS.includes(x));
  const choix = r.shuffle([c.cible, ...r.shuffle(autour.slice(0, 6)).slice(0, n - 1)]);
  return { kind: "nommer", figure: c.figure, cible: c.cible, choix, level, skill, form: "image", guess: 1 / choix.length, difficulty: difficile(skill, 0.2 + (n - 2) * 0.15), pause: TEMPS_DE_DIRE,
    prompt: c.figure === "pantin" ? ph.nommerPantin : ph.nommer };
}
const niveauDe = (c: Cible) => Number(Object.keys(CIBLES).find((n) => CIBLES[Number(n)].some((x) => x.figure === c.figure && x.cible === c.cible)));
function sensItem(s: Sens, chose: Sens["choses"][number], level: number): CorpsItem {
  return { kind: "sens", figure: "visage", cible: s.id, chose: { e: chose.e, nom: chose.nom }, level, skill: "CORPS.SENS", form: "image", guess: 0.2, difficulty: difficile("CORPS.SENS"), prompt: ph.sens(chose.avec) };
}
function choseItem(q: QuestionSens, level: number, r: Rng): CorpsItem {
  const chose = r.pick(q.bonnes), images = r.shuffle([chose, ...r.shuffle(q.leurres).slice(0, 2)]);
  return { kind: "chose", figure: "visage", cible: q.id, chose, images, level, skill: "CORPS.SENS", form: "symbole", guess: 1 / 3, difficulty: difficile("CORPS.SENS", q.id === "voir" ? 0.4 : 0.1), prompt: q.question };
}
const trajetItem = (level: number): CorpsItem => ({ kind: "trajet", figure: "dedans", cible: "pomme", level, skill: "CORPS.DIGESTION", form: "manipulation", guess: 0.02, difficulty: difficile("CORPS.DIGESTION"), prompt: ph.pomme });

function tirer(level: number, r: Rng, ctx: Ctx): CorpsItem {
  const premiers = premiersPas(ctx.profile);
  // une révision d'un niveau d'avant, une fois sur six (une fois sur deux au troisième niveau de « Premiers pas », où il ne
  // reste que quatre mots)
  const n = level > 1 && r.next() < (premiers && level >= 3 ? 1 / 2 : 1 / 6) ? r.int(1, level - 1) : level;
  const x = r.next();
  if (n === 5) {
    if (x < 0.6) { const s = r.pick(SENS); return sensItem(s, r.pick(s.choses), level); }
    return choseItem(r.pick(QUESTIONS_SENS), level, r);
  }
  if (n === 6 && x < 0.14) return trajetItem(level);
  const cibles = CIBLES[n].filter((c) => !premiers || !PLUS_TARD.has(c.cible));
  const y = r.next(), c = r.pick(cibles);
  // les devinettes : les doigts et l'intérieur du corps
  if (PARTIE[c.cible].qui && y < (n === 6 ? 0.45 : 0.3)) return devinetteItem(c, level);
  // dire le nom tout haut : plus rare avec « Premiers pas »
  if (y > (premiers ? 0.72 : 0.6)) return nommerItem(c, level, r, ctx);
  return toucherItem(c, level, r);
}

// ---------- Les scènes ----------
interface Etat { figures: Figure[]; pantin?: Pantin; rejouer?: () => void; pomme?: { etape: () => number }; rate?: string }
const ETATS = new WeakMap<HTMLElement, Etat>();
/** Une réponse qui n'est pas la bonne : « encore » la nomme et relance. À partir de la deuxième, l'hôte donne une aide à
 *  la place ; elle commence alors par « rate » : l'enfant entend toujours le nom de ce qu'il vient de toucher. */
function rater(view: View, el: Element, encore: string, rate = encore) {
  const etat = ETATS.get(view.stage)!;
  etat.rate = rate;
  view.answer(false, el, encore);
  etat.rate = undefined;
}
/** Ce que Pico répond quand le doigt n'est pas au bon endroit. */
function erreur(item: CorpsItem, touchee: string): string {
  const p = PARTIE[item.cible];
  return `${ph.ca(nommee(touchee))} ${item.kind === "devinette" ? ph.devinetteEncore(p) : ph.cherche(p)}`;
}
function rendreToucher(item: CorpsItem, view: View) {
  let fini = false;
  const figures: Figure[] = [], etat: Etat = { figures };
  const repondre = (f: () => Figure) => (z: { id: string; formes: readonly (readonly (readonly [number, number])[])[] }, b: SVGGElement) => {
    if (fini) return;
    const juste = z.id === item.cible, cote = z.formes[0][0][0] < 240 ? "g" : "d";
    // le pantin montre toujours ce qui plie là où le doigt s'est posé
    const geste = etat.pantin?.plier(z.id, cote);
    if (juste) { fini = true; if (geste) view.finJouee?.(geste); view.answer(true, b); return; }
    f().marquer(b);
    rater(view, b, erreur(item, z.id), `${ph.ca(nommee(z.id))} ${item.kind === "devinette" ? ph.encore : ph.cherche(PARTIE[item.cible])}`);
  };
  if (item.figure === "pantin") {
    const p: Pantin = pantin({ cible: item.cible, toucher: repondre(() => p) });
    etat.pantin = p; figures.push(p);
  } else {
    for (const id of item.deux ? (["enfant-face", "enfant-dos"] as const) : [item.figure]) {
      const f: Figure = figure(id, { cible: item.cible, toucher: repondre(() => f) });
      figures.push(f);
    }
  }
  ETATS.set(view.stage, etat);
  view.stage.appendChild(h("div", { class: "mc-rang" }, ...figures.map((f) => f.el)));
}
function rendreNommer(item: CorpsItem, view: View) {
  const etat: Etat = { figures: [] };
  let modele: Figure;
  if (item.figure === "pantin") {
    const p = pantin({ montrer: item.cible, label: "Un pantin de bois : une partie plie" });
    // la question redite rejoue le mouvement (l'oreille, les aides)
    etat.rejouer = () => { void p.plier(item.cible)?.then(() => (p.svg.isConnected ? p.plier(item.cible) : undefined)); };
    p.el.setAttribute("data-relire", "");
    p.el.addEventListener("relire", etat.rejouer);
    etat.pantin = p; modele = p;
    setTimeout(etat.rejouer, 500);
  } else modele = figure(item.figure, { montrer: item.cible, label: `${FIGURES[item.figure].label} : une partie est entourée` });
  etat.figures.push(modele);
  ETATS.set(view.stage, etat);
  const bulles = item.choix!.map((id, i) => ({ id, dit: ph.bulle(PARTIE[id]), image: `corps/bulle-${COULEURS_BULLES[i]}`, nom: `la bulle ${COULEURS_BULLES[i]}` }));
  const rang = reponsesDites(bulles, ({ id }, b) => (id === item.cible ? view.answer(true, b) : rater(view, b, ph.cetteBulle(PARTIE[id]))));
  view.stage.appendChild(h("div", { class: "mc-dire" }, modele.el, h("div", { class: "mc-reponses" }, rang, ditToutSeul(item, view, modele.el, "le nom"))));
}
// Les cinq sens : la chose à sentir, le visage et la main ; toute la main est une seule cible.
function rendreSens(item: CorpsItem, view: View) {
  const s = SENS.find((x) => x.id === item.cible)!;
  let fini = false;
  const figures: Figure[] = [];
  const repondre = (f: () => Figure) => (z: { id: string }, b: SVGGElement) => {
    if (fini) return;
    if (z.id === s.organe) { fini = true; view.answer(true, b); return; }
    const autre = SENS.find((x) => x.organe === z.id)!;
    f().marquer(b);
    rater(view, b, `${ph.ca(autre)} ${ph.sensEncore(autre)}`);
  };
  const noms = Object.fromEntries(SENS.map((x) => [x.organe, x.nom]));
  const visage: Figure = figure("visage", { cible: s.organe, parties: ["yeux", "oreille", "nez", "bouche"], noms, toucher: repondre(() => visage) });
  const main: Figure = figure("main", { cible: s.organe, tout: "main", noms, toucher: repondre(() => main) });
  figures.push(visage, main);
  ETATS.set(view.stage, { figures });
  view.stage.appendChild(h("div", { class: "mc-sens" }, h("div", { class: "pic big mc-chose", role: "img", "aria-label": Maj(item.chose!.nom), html: emoji(item.chose!.e) }), h("div", { class: "mc-rang" }, visage.el, main.el)));
}
// La question à l'envers : le sens est montré (l'oreille s'éclaire, la main), et l'enfant choisit parmi trois choses.
function rendreChose(item: CorpsItem, view: View) {
  const q = QUESTIONS_SENS.find((x) => x.id === item.cible)!, s = SENS.find((x) => x.id === q.sens)!, row = h("div", { class: "choices mc-choses" });
  const label = `${Maj(s.nom)} : ${s.dit}`, organe = s.organe === "main" ? figure("main", { label }) : figure("visage", { montrer: s.organe, label });
  for (const x of item.images!) {
    const bonne = x.e === item.chose!.e;
    const b = h("button", { type: "button", class: "card pickcard", "data-t": x.e, "data-say": `${Maj(x.nom)}.`, "aria-label": Maj(x.nom), html: emoji(x.e) });
    b.addEventListener("click", () => (bonne ? view.answer(true, b) : rater(view, b, `${ph.chosePas(q, x)} ${ph.encore}`, ph.chosePas(q, x))));
    row.appendChild(b);
  }
  ETATS.set(view.stage, { figures: [organe] });
  view.stage.appendChild(h("div", { class: "mc-dire" }, organe.el, h("div", { class: "mc-reponses" }, row)));
}
// Le voyage de la pomme : l'enfant touche l'organe où elle va, ou y fait glisser la pomme ; elle y descend, puis on cherche
// le suivant. Chaque étape a sa question, ses aides et ses essais.
function rendreTrajet(item: CorpsItem, view: View) {
  let etape = 0, occupe = false, lachee = 0, posee = false;
  const voulu = () => TRAJET[Math.min(etape, TRAJET.length - 1)];
  const f: Figure = figure("dedans", {
    vue: [44, 146, 392, 614], label: "L'intérieur du corps : la pomme part de la bouche", cible: voulu,
    parties: [...FIGURES.dedans.parties.filter((p) => p !== "cerveau"), "d-bouche", "trachee"],
    // la pomme elle-même, là où elle attend : ce n'est ni une erreur ni une réponse, on redit où l'on en est
    avant: (x, y) => {
      const [a, c] = p.ou();
      if (occupe || etape >= TRAJET.length || Date.now() - lachee < 350 || Math.hypot(x - a, y - c) > PRES_POMME) return false;
      void view.say(questionTrajet(etape));
      return true;
    },
    toucher: (z, b) => {
      if (occupe || etape >= TRAJET.length || Date.now() - lachee < 350) return; // le clic qui suit la pomme lâchée
      const chemin: readonly string[] = ["d-bouche", ...TRAJET], rang = chemin.indexOf(z.id) - 1;
      // l'organe où elle attend : pareil
      if (rang === etape - 1) { p.revenir(); void view.say(questionTrajet(etape)); return; }
      if (z.id !== voulu()) {
        f.marquer(b); p.revenir();
        const ca = ph.ca(nommee(z.id)), dit = rang < -1 ? `${ca} ${ph.pasLa}` : rang < etape ? ph.dejaPasse : `${ca} ${ph.plusTard}`;
        rater(view, b, dit, `${dit} ${ph.encore}`);
        return;
      }
      const organe = voulu(), dernier = etape === TRAJET.length - 1;
      occupe = true;
      f.boutons(z.id).forEach((x) => { glow(x, false); x.classList.add("right"); });
      sfx.hop();
      const arrivee = p.aller(organe, posee);
      if (!dernier) void view.say(ETAPES_TRAJET[organe]);
      void arrivee.then(() => {
        if (!f.el.isConnected) return;
        f.boutons(z.id).forEach((x) => x.classList.remove("right"));
        etape++; occupe = false;
        if (dernier) view.answer(true, f.el); else view.etape?.(questionTrajet(etape));
      });
    },
  });
  const p = pomme(f.svg);
  // « Montre son chemin » : l'enfant peut aussi prendre la pomme et la poser sur l'organe
  let prise = false, bouge = false;
  f.el.classList.add("mc-glisse");
  new Doigt(f.svg, {
    vers: versDessin(f.svg), actif: () => !occupe && etape < TRAJET.length, pas: 2,
    debut: (t) => { const [x, y] = p.ou(); prise = Math.hypot(t.pts[0][0] - x, t.pts[0][1] - y) < 38; bouge = false; },
    point: (t, _a, b) => {
      if (!prise || occupe || (!bouge && Math.hypot(b[0] - t.pts[0][0], b[1] - t.pts[0][1]) < 14)) return;
      bouge = true; p.suivre(b);
    },
    fin: (t) => {
      if (!prise || !bouge) return; // un simple appui : le clic répond
      const [x, y] = t.pts[t.pts.length - 1];
      posee = true;
      if (!f.lacher!(x, y)) p.revenir();
      posee = false;
      lachee = Date.now();
    },
  });
  ETATS.set(view.stage, { figures: [f], pomme: { etape: () => Math.min(etape, TRAJET.length - 1) } });
  view.stage.appendChild(h("div", { class: "mc-rang" }, f.el));
}

// Les quatre aides de Plume : la question redite, où chercher, un fait (ou une réponse de moins), puis la réponse qui brille.
function aider(item: CorpsItem, step: number, view: View, etat?: Etat): string {
  const p = PARTIE[item.cible];
  if (item.kind === "nommer") etat?.rejouer?.();
  if (step === 1) return item.kind === "trajet" && etat?.pomme?.etape() ? questionTrajet(etat.pomme.etape()) : item.prompt;
  const cartes = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-t]"));
  const eclairer = (bon: string, texte: string) => { const c = cartes.find((x) => x.dataset.t === bon); if (c) glow(c); return texte; };
  // une réponse de moins quand il y en a trois ; avec deux, ce serait donner la réponse
  const ecarter = (bon: string) => {
    const faux = cartes.filter((c) => c.dataset.t !== bon && c.style.opacity !== "0.25");
    if (faux.length > 1) { faux[0].style.opacity = "0.25"; faux[0].style.pointerEvents = "none"; }
  };
  const briller = (id: string) => { etat?.figures.forEach((f) => f.boutons(id).forEach((b) => glow(b))); return ph.la; };
  if (item.kind === "nommer") {
    if (step === 2) return item.figure === "pantin" ? ph.plieIci(p) : ph.entouree(p);
    // juste après une erreur, le fait (« Il fabrique la bile… ») semblerait parler de la bulle touchée : on redit où regarder
    if (step === 3) { ecarter(item.cible); return !etat?.rate ? p.fait : item.figure === "pantin" ? ph.plieIci(p) : ph.entouree(p); }
    return eclairer(item.cible, ph.bulleBrille);
  }
  if (item.kind === "sens") {
    const s = SENS.find((x) => x.id === item.cible)!;
    return step === 2 ? s.aide : step === 3 ? s.dit : briller(s.organe);
  }
  if (item.kind === "chose") {
    const q = QUESTIONS_SENS.find((x) => x.id === item.cible)!;
    if (step === 2) return q.aide;
    if (step === 3) { ecarter(item.chose!.e); return SENS.find((x) => x.id === q.sens)!.dit; }
    return eclairer(item.chose!.e, ph.carteBrille);
  }
  if (item.kind === "trajet") {
    const o = PARTIE[TRAJET[etat?.pomme?.etape() ?? 0]];
    return step === 2 ? ph.cherchee(o) : step === 3 ? ph.suite(o) : briller(o.id);
  }
  if (step === 2) return item.kind === "devinette" ? ph.cherchee(p) : p.ou;
  if (step === 3) return item.kind === "devinette" ? `${ph.cherche(p)}` : p.fait;
  return briller(item.cible);
}

export const corps: ActivityModule<CorpsItem> = {
  id: "corps", title: "Mon corps", domain: "coeur", island: "coeur", host: "pico",
  maxLevel: 6, items: 6,
  skills: ["CORPS.PARTIES", "CORPS.VISAGE", "CORPS.MAIN", "CORPS.ARTICULATIONS", "CORPS.SENS", "CORPS.DEDANS", "CORPS.DIGESTION"],
  card: `<span style="display:block;width:1em;height:1.15em">${imgHTML("corps/main", "", "display:block;width:100%;height:100%;object-fit:contain")}</span>`,
  pitch: "Mon corps, avec Pico, pour apprendre le nom de tout ce qui te fait bouger.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.figure}:${it.cible}${it.kind === "sens" ? `:${it.chose!.e}` : ""}`,

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.corps = [{ kind: "toucher", cible: "nez" }]).
    const voulu = (globalThis as { __archipelTest?: { corps?: { kind: Kind; cible: string; figure?: FigureId; deux?: boolean }[] } }).__archipelTest?.corps?.shift();
    if (voulu) return impose(voulu, level, r, ctx);
    return tirer(level, r, ctx);
  },

  render(item, view) {
    if (item.kind === "nommer") return rendreNommer(item, view);
    if (item.kind === "sens") return rendreSens(item, view);
    if (item.kind === "chose") return rendreChose(item, view);
    if (item.kind === "trajet") return rendreTrajet(item, view);
    rendreToucher(item, view);
  },

  hint(item, step, view) {
    const etat = ETATS.get(view.stage), texte = aider(item, step, view, etat);
    return etat?.rate ? apresErreur(etat.rate, texte) : texte;
  },

  success(item) {
    if (item.kind === "sens") return ph.ouiSens(SENS.find((x) => x.id === item.cible)!);
    if (item.kind === "chose") return ph.ouiChose(QUESTIONS_SENS.find((x) => x.id === item.cible)!, item.chose!);
    if (item.kind === "trajet") return `Oui ! ${ETAPES_TRAJET.rectum}`;
    return ph.oui(PARTIE[item.cible]);
  },
  // le pantin finit son mouvement, la pomme son voyage : la fête reste discrète
  feteDiscrete: (item) => item.kind === "trajet" || (item.figure === "pantin" && item.kind === "toucher"),

  cloture: (ctx, dire) => gymPantin(ctx.rng, dire),

  sticker(summary) {
    const last = summary.last as CorpsItem | null, s = last?.skill ?? "CORPS.PARTIES";
    const [ref, reason] = GOMMETTES[s] ?? GOMMETTES["CORPS.PARTIES"];
    return { kind: "corps", ref, reason, svg: corpsStickerSVG(ref) };
  },

  tip(item) {
    if (item.kind === "nommer") return "s'il dit le bon nom tout haut, maintenez « Dit tout seul » : l'appli compte une vraie réussite.";
    if (item.kind === "sens" || item.kind === "chose") return "jouez-y les yeux fermés : que sent-il, qu'entend-il dans la pièce ?";
    if (item.kind === "trajet") return "à table, racontez le voyage d'une bouchée, de la bouche jusqu'aux toilettes.";
    if (item.figure === "dedans" || item.figure === "squelette") return "posez sa main sur son cœur, avant puis après avoir couru : il bat plus vite.";
    if (item.figure === "pantin") return "demandez-lui de plier la même partie que le pantin, pour de vrai.";
    if (item.figure === "visage" || item.figure === "bouche" || item.figure === "oeil") return "devant un miroir, touchez chacun votre menton, vos sourcils, vos lèvres, en disant le nom.";
    if (item.figure === "main" || item.figure === "main-dos") return "nommez ses doigts en les touchant l'un après l'autre, du pouce au petit doigt.";
    return "demandez aussi sur lui : « et ton coude à toi, il est où ? »";
  },
};

function impose(v: { kind: Kind; cible: string; figure?: FigureId; deux?: boolean }, level: number, r: Rng, ctx: Ctx): CorpsItem {
  if (v.kind === "trajet") return trajetItem(level);
  if (v.kind === "sens") { const s = SENS.find((x) => x.id === v.cible)!; return sensItem(s, s.choses[0], level); }
  if (v.kind === "chose") return choseItem(QUESTIONS_SENS.find((x) => x.id === v.cible)!, level, r);
  const toutes = Object.values(CIBLES).flat(), c = toutes.find((x) => x.cible === v.cible && (!v.figure || x.figure === v.figure))!;
  return v.kind === "nommer" ? nommerItem(c, level, r, ctx) : v.kind === "devinette" ? devinetteItem(c, level) : toucherItem(c, level, r, v.deux ?? c.cible === "dos");
}

const GOMMETTES: Record<string, [string, string]> = {
  "CORPS.PARTIES": ["enfant", "Celle-ci, c'est parce que tu connais les grandes parties de ton corps."],
  "CORPS.VISAGE": ["visage", "Celle-ci, c'est parce que tu connais tout ton visage."],
  "CORPS.MAIN": ["main", "Celle-ci, c'est parce que tu connais tes mains et tes pieds, jusqu'au bout des doigts."],
  "CORPS.ARTICULATIONS": ["pantin", "Celle-ci, c'est parce que tu sais où ton corps plie."],
  "CORPS.SENS": ["oeil", "Celle-ci, c'est pour tes cinq sens."],
  "CORPS.DEDANS": ["coeur", "Celle-ci, c'est parce que tu sais ce qu'il y a dans ton corps."],
  "CORPS.DIGESTION": ["pomme", "Celle-ci, c'est parce que tu connais tout le voyage de la pomme."],
};
/** La gommette : un dessin du corps dans son rond. */
export function corpsStickerSVG(ref?: string): string {
  const dessin = ref === "visage" ? calqueSVG("corps/visage", 8, 9, 0.084) : ref === "main" ? calqueSVG("corps/main", 11, 9, 0.084) : ref === "oeil" ? calqueSVG("corps/oeil", 9, 16, 0.094)
    : ref === "coeur" ? calqueSVG("corps/dedans-coeur", -73.5, -137.7, 0.405) : ref === "pantin" ? PIECES_GOMMETTE.map((n) => calqueSVG(`corps/pantin-${n}`, 16.5, 6.5, 0.077)).join("")
      : ref === "pomme" ? calqueSVG("corps/dedans-estomac", -62, -146.7, 0.3375) : calqueSVG("corps/enfant-face", 18.5, 6, 0.081);
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="29.5" fill="#FBD9E7"/>${dessin}</svg>`;
}
const PIECES_GOMMETTE = ["g", "d"].flatMap((c) => ["pied", "jambe", "cuisse", "main", "avant-bras", "bras"].map((n) => `${n}-${c}`)).concat("tete", "tronc");

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string | null | undefined) => { if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `corps:${fam}`, text }); } };
  for (const p of [...GRANDES, ...VISAGE, ...MAIN, ...ARTICULATIONS, ...DEDANS]) {
    if (p.id === "oeil") continue; // jamais demandé : seulement nommé, quand on le touche (plus bas)
    const pli = ARTICULATIONS.includes(p);
    add("consigne", pli ? ph.plier(p) : ph.toucher(p));
    if (p.qui) { add("consigne", ph.devinette(p)); add("erreur", `${ph.ca(p)} ${ph.devinetteEncore(p)}`); }
    add("bulle", ph.bulle(p));
    add("reussite", ph.oui(p));
    for (const t of [p.ou, pli ? ph.plieIci(p) : ph.entouree(p), p.qui ? ph.cherchee(p) : null, p.fait, ph.cherche(p)]) add("aide", t);
    add("erreur", ph.cetteBulle(p));
  }
  // une partie touchée à la place d'une autre : toutes les paires d'un même dessin
  for (const id of Object.keys(FIGURES) as FigureId[]) {
    const { parties, autres = [] } = FIGURES[id];
    for (const a of [...parties, ...autres.filter((x) => AUTRES[x].nom)]) for (const b of parties) if (a !== b) add("erreur", `${ph.ca(nommee(a))} ${ph.cherche(PARTIE[b])}`);
  }
  for (const a of FIGURES["enfant-face"].parties) add("erreur", `${ph.ca(PARTIE[a])} ${ph.cherche(PARTIE.dos)}`);
  add("consigne", ph.nommer); add("consigne", ph.nommerPantin); add("consigne", ph.pomme);
  for (const s of SENS) {
    for (const c of s.choses) add("consigne", ph.sens(c.avec));
    add("reussite", ph.ouiSens(s)); add("aide", s.aide); add("aide", s.dit); add("erreur", `${ph.ca(s)} ${ph.sensEncore(s)}`);
  }
  for (const q of QUESTIONS_SENS) {
    add("consigne", q.question); add("aide", q.aide);
    for (const x of q.bonnes) { add("reussite", ph.ouiChose(q, x)); add("bulle", `${Maj(x.nom)}.`); }
    for (const x of q.leurres) { add("erreur", `${ph.chosePas(q, x)} ${ph.encore}`); add("bulle", `${Maj(x.nom)}.`); }
  }
  for (const o of TRAJET) { add(o === "rectum" ? "reussite" : "etape", o === "rectum" ? `Oui ! ${ETAPES_TRAJET[o]}` : ETAPES_TRAJET[o]); add("aide", ph.suite(PARTIE[o])); add("erreur", `${ph.ca(PARTIE[o])} ${ph.plusTard}`); }
  for (const o of ["poumons", "coeur", "foie"]) add("erreur", `${ph.ca(PARTIE[o])} ${ph.pasLa}`);
  add("erreur", ph.dejaPasse);
  for (let i = 0; i < TRAJET.length; i++) add("etape", questionTrajet(i));
  for (const t of [ph.la, ph.bulleBrille, ph.carteBrille]) add("aide", t);
  for (const t of MOUVEMENTS_GYM) for (const x of [t.premier, t.dit]) add("gym", x);
  for (const [, t] of Object.values(GOMMETTES)) add("gommette", t);
  return out;
}

export const CORPS_CSS = CORPS_SCENE_CSS + `
.mc-rang{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:stretch;justify-content:center;gap:max(10px,calc(var(--u) * 24))}
.mc-rang .mc-figure{max-width:calc(100% - 8px)}
.mc-dire{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(16px,calc(var(--u) * 36))}
.mc-dire .mc-figure{flex:0 1 auto;height:100%;aspect-ratio:var(--forme)}
.mc-reponses{flex:none;display:flex;flex-direction:column;align-items:center;gap:max(10px,calc(var(--u) * 18))}
.mc-choses{flex:none;flex-wrap:nowrap}
.mc-sens{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(12px,calc(var(--u) * 28))}
.mc-sens .mc-rang{height:100%}
.mc-chose{flex:none}
.mc-glisse .mc-svg{touch-action:none}
@media (orientation:portrait){
.mc-dire,.mc-sens{flex-direction:column}
.mc-dire .mc-figure{flex:0 1 54%;width:100%;height:auto;aspect-ratio:auto}
.mc-sens .mc-rang{flex:0 1 58%;height:auto}
}
`;
