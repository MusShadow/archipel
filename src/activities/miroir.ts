// Île de l'Atelier — « Le miroir de Kiki » (livraison 6, lot 5 ; décision D37). L'appli montre la moitié d'une image,
// l'enfant trouve ou dessine l'autre :
//   1. trouver la moitié qui manque ; dire quelle image a deux moitiés pareilles ;
//   2. dessiner l'autre moitié, sur des petits points ;
//   3. avec quelques points pour seuls repères ;
//   4. sans aide ;
//   5. le miroir couché : le reflet dans l'eau, à trouver, puis à dessiner ;
//   6. une figure sur des points, en comptant.
// L'erreur classique est de recopier la moitié sans la retourner : l'appli la reconnaît, la nomme, et la montre. Le dessin
// réussi se peint, puis la feuille se plie. Le miroir libre d'avant est dans « Dessine pas à pas » (src/screens/draw.ts).
import type { ActivityModule, Ctx, Item, View } from "../host";
import {
  A_TROUVER, FIGURE, FIGURES, MOITIE, MOITIES, PAREILLES, PAS_PAREILLES, REFLET, REFLETS, TOUS_REFLETS, TOUTES, poseDe, type Cote, type Image,
} from "../miroir";
import { urlImage } from "../images";
import { nombreDeChoix, premiersPas } from "../parcours";
import { h } from "../ui";
import { Maj } from "./corps_scene";
import { ecarter, eclairer, etats, type Etat } from "./etats";
import {
  MIROIR_SCENE_CSS, PAPILLON, PHRASES, PHRASES_POINTS, REFLET_SCENE, ROND, demiSVG, dessiner, entiereSVG, miroirRond, modele, papillon, planchePoints, pointsDe, reflet, seanceDe,
  type Guide, type Modele, type Sens,
} from "./miroir_scene";
import { PHRASES_TRACE, zoneTrace } from "./trace_commun";

type Rng = Ctx["rng"];
export type Kind = "trouver" | "pareilles" | "dessiner" | "trouver-reflet" | "dessiner-reflet" | "points";
export interface Choix { id: string; sens: Sens }
export interface MiroirItem extends Item {
  kind: Kind;
  /** l'image (ou la figure) */
  cible: string;
  /** où est la moitié à trouver ou à dessiner */
  cote: Cote;
  guide?: Guide; demo?: boolean; tol?: number;
  choix?: Choix[];
}

// ---------- Ce que dit Plume ----------
export const PHRASES_MIROIR = {
  trouver: (x: Image) => `Voici la moitié ${x.du}. Trouve l'autre moitié.`,
  trouverOui: (x: Image) => `Oui ! Voilà ${x.nom} en entier.`,
  trouverAutre: (x: Image) => `Ça, c'est la moitié ${x.du}. Cherche encore.`,
  trouverCopie: "Celle-ci est dans le même sens. Dans un miroir, elle se retourne.",
  aideTrouver1: "Regarde le bord qui touche le trait : les deux moitiés doivent aller ensemble.",
  aideTrouver2: "Dans un miroir, tout se retourne. Ce qui est près du trait reste près du trait.",
  pareilles: "Une seule image a deux moitiés pareilles. Laquelle ?",
  pareillesOui: (x: Image) => `Oui ! ${Maj(x.nom)} a deux moitiés pareilles.`,
  pareillesNon: "Regarde : quand on la plie, les deux moitiés ne vont pas ensemble.",
  aidePareilles1: "Regarde de chaque côté du trait. Est-ce que c'est pareil ?",
  aidePareilles2: "Je plie chaque image. Les deux moitiés doivent aller ensemble.",
  dessiner: (x: Image) => `Dessine l'autre moitié ${x.du}.`,
  guide: { fort: "Suis les petits points.", coins: "Passe par tous les points verts.", aucun: "Regarde bien la moitié peinte." },
  guideEau: { fort: "Suis les petits points.", coins: "Passe par tous les points verts.", aucun: "Regarde bien l'image en haut." },
  dessinerOui: (x: Image) => `Bravo, tu as fini ${x.nom} !`,
  // dit quand la feuille s'est repliée et rouverte
  plie: ["Regarde : les deux moitiés vont ensemble.", "Ton trait s'est posé juste au bon endroit."],
  reflet: (x: Image) => `Voici ${x.nom}. Trouve son reflet dans l'eau.`,
  refletOui: (x: Image) => `Oui ! C'est le reflet ${x.du}.`,
  refletAutre: (x: Image) => `Ça, c'est le reflet ${x.du}. Cherche encore.`,
  refletCopie: "Celui-ci est à l'endroit. Dans l'eau, le haut devient le bas.",
  refletTourne: "Celui-ci est tourné de l'autre côté. Dans l'eau, seul le haut devient le bas.",
  aideReflet1: "Dans l'eau, le haut devient le bas.",
  aideReflet2: "Ce qui touche l'eau reste près de l'eau. Ce qui est tout en haut se retrouve tout en bas.",
  dessinerReflet: (x: Image) => `Dessine le reflet ${x.du} dans l'eau.`,
  dessinerRefletOui: (x: Image) => `Bravo, voilà le reflet ${x.du} !`,
  points: "Finis la figure de l'autre côté du trait, de point en point. Que vas-tu trouver ?",
  pointsOui: (un: string) => `Oui ! C'est ${un} !`,
  uneDeMoins: "Ce n'est pas celle-là. Regarde celles qui restent.",
  brille: "C'est celle qui brille.",
  // un reflet, lui, est « celui-ci »
  unDeMoins: "Ce n'est pas celui-là. Regarde ceux qui restent.",
  brilleReflet: "C'est celui qui brille.",
};
const ph = PHRASES_MIROIR;

// ---------- Les exercices ----------
const base = (level: number, skill: string, difficulty: number) => ({ level, skill, difficulty, guess: 0 });
const quelCote = (r: Rng, part: number): Cote => (r.next() < part ? "gauche" : "droite");
/** Les lunettes sont presque les mêmes dans les deux sens : la copie ne se verrait pas (86 % de la carte est pareille). */
export const SANS_COPIE = ["lunettes"];
export function trouverItem(id: string, level: number, r: Rng, ctx: Ctx): MiroirItem {
  const n = nombreDeChoix(ctx.profile, "ART.MIROIR.TROUVER", 3), piege = level > 1 || r.next() < 0.5, copie = n > 2 && piege && !SANS_COPIE.includes(id);
  const autres = r.shuffle(TOUTES.filter((x) => x.id !== id)).slice(0, n - (copie ? 2 : 1)).map((x): Choix => ({ id: x.id, sens: "juste" }));
  return {
    ...base(level, "ART.MIROIR.TROUVER", -0.7 + (copie ? 0.5 : 0) + (n - 2) * 0.1), guess: 1 / n, form: "image", kind: "trouver", cible: id, cote: level > 1 ? quelCote(r, 0.35) : "droite",
    choix: r.shuffle([{ id, sens: "juste" }, ...(copie ? [{ id, sens: "copie" } as Choix] : []), ...autres]), prompt: ph.trouver(MOITIE[id]),
  };
}
export function pareillesItem(id: string, level: number, r: Rng, ctx: Ctx): MiroirItem {
  const n = nombreDeChoix(ctx.profile, "ART.MIROIR.TROUVER", 3);
  return {
    ...base(level, "ART.MIROIR.TROUVER", -0.2 + (n - 2) * 0.1), guess: 1 / n, form: "symbole", kind: "pareilles", cible: id, cote: "droite",
    choix: r.shuffle([id, ...r.shuffle(Object.keys(PAS_PAREILLES)).slice(0, n - 1)]).map((x) => ({ id: x, sens: "juste" })), prompt: ph.pareilles,
  };
}
const DUR: Record<Guide, number> = { fort: 0, coins: 0.35, aucun: 0.7 };
// la tolérance (en unités : 100 pour toute la planche), réglée sur des dessins simulés, jamais sur de vrais [hypothèse]
const TOL: Record<Guide, number> = { fort: 12, coins: 13, aucun: 14 };
export function dessinerItem(id: string, level: number, guide: Guide, cote: Cote, ctx: Ctx): MiroirItem {
  const x = MOITIE[id];
  return {
    ...base(level, "ART.MIROIR.DESSINER", -0.1 + DUR[guide] + (x.rang - 1) * 0.2), form: guide === "aucun" ? "image" : "manipulation", kind: "dessiner", cible: id, cote, guide,
    demo: guide === "fort" && (ctx.profile.skills?.["ART.MIROIR.DESSINER"]?.n ?? 0) < 3, tol: TOL[guide] + (premiersPas(ctx.profile) ? 1.5 : 0), prompt: `${ph.dessiner(x)} ${ph.guide[guide]}`,
  };
}
export function trouverRefletItem(id: string, level: number, r: Rng): MiroirItem {
  const x = REFLET[id], autre = (): Choix => ({ id: r.pick(TOUS_REFLETS.filter((y) => y.id !== id)).id, sens: "juste" });
  return {
    ...base(level, "ART.MIROIR.REFLET", x.asym ? 0.9 : 0.6), guess: 1 / 3, form: "image", kind: "trouver-reflet", cible: id, cote: "droite",
    choix: r.shuffle([{ id, sens: "juste" }, { id, sens: "copie" }, x.asym ? { id, sens: "tourne" } : autre()] as Choix[]), prompt: ph.reflet(x),
  };
}
export function dessinerRefletItem(id: string, level: number, guide: Guide): MiroirItem {
  const x = REFLET[id];
  return {
    ...base(level, "ART.MIROIR.REFLET", 0.7 + DUR[guide] + (x.rang - 1) * 0.2), form: "manipulation", kind: "dessiner-reflet", cible: id, cote: "droite", guide, demo: false, tol: 11,
    prompt: `${ph.dessinerReflet(x)} ${ph.guideEau[guide]}`,
  };
}
export function pointsItem(id: string, level: number, cote: Cote): MiroirItem {
  return { ...base(level, "ART.MIROIR.POINTS", 1.1 + (FIGURE[id].rang - 1) * 0.25), form: "symbole", kind: "points", cible: id, cote, prompt: ph.points };
}
const duRang = <T extends Image>(l: readonly T[], ...rangs: number[]) => l.filter((x) => rangs.includes(x.rang));
interface Impose { kind: Kind; cible: string; guide?: Guide; cote?: Cote }
function impose(v: Impose, level: number, r: Rng, ctx: Ctx): MiroirItem {
  const it = v.kind === "trouver" ? trouverItem(v.cible, level, r, ctx) : v.kind === "pareilles" ? pareillesItem(v.cible, level, r, ctx)
    : v.kind === "dessiner" ? dessinerItem(v.cible, level, v.guide ?? "fort", v.cote ?? "droite", ctx) : v.kind === "trouver-reflet" ? trouverRefletItem(v.cible, level, r)
      : v.kind === "dessiner-reflet" ? dessinerRefletItem(v.cible, level, v.guide ?? "fort") : pointsItem(v.cible, level, v.cote ?? "droite");
  return v.cote ? { ...it, cote: v.cote } : it;
}

// ---------- Ce que voit l'enfant ----------
interface EtatMiroir extends Etat { modele?: Modele }
const etat = etats<EtatMiroir>();
const cartesDe = (boite: HTMLElement) => () => Array.from(boite.querySelectorAll<HTMLElement>("[data-t]"));
const RANG = ["Première", "Deuxième", "Troisième"];
function rendreTrouver(item: MiroirItem, view: View) {
  const eau = item.kind === "trouver-reflet", x = eau ? REFLET[item.cible] : MOITIE[item.cible];
  const m = modele({ id: item.cible, eau, cote: item.cote }, eau ? `${Maj(x.nom)}, au-dessus de l'eau` : `La moitié ${x.du}, d'un côté du trait`);
  const boite = h("div", { class: `mi-cartes${eau ? " mi-eau" : ""}` });
  let trouve = false;
  item.choix!.forEach((c, i) => {
    const y = eau ? REFLET[c.id] : MOITIE[c.id], bon = c.id === item.cible && c.sens === "juste";
    const b = h("button", { type: "button", class: "card mi-carte", "data-t": bon ? "bon" : `faux-${i}`, "aria-label": `${RANG[i]} ${eau ? "image dans l'eau" : "moitié"} : ${y.nom}`, html: demiSVG(c.id, c.sens, item.cote, eau) });
    b.addEventListener("click", () => {
      if (trouve) return; // l'image est finie : une autre carte ne la couvre plus
      if (bon) { trouve = true; view.finJouee?.(m.completer()); view.answer(true, b); return; }
      m.essayer(c.id, c.sens);
      etat.rater(view, b, c.sens === "copie" ? (eau ? ph.refletCopie : ph.trouverCopie) : c.sens === "tourne" ? ph.refletTourne : (eau ? ph.refletAutre : ph.trouverAutre)(y));
    });
    boite.appendChild(b);
  });
  etat.poser(view, { cartes: cartesDe(boite), modele: m }, h("div", { class: "mi-trouver" }, m.el, boite));
}
const plier = (b: HTMLElement, ms = 1700) => { b.classList.add("plie"); setTimeout(() => b.classList.remove("plie"), ms); };
function rendrePareilles(item: MiroirItem, view: View) {
  const boite = h("div", { class: "mi-cartes" });
  let trouve = false;
  for (const c of item.choix!) {
    const bon = c.id === item.cible, nom = bon ? MOITIE[c.id].nom : PAS_PAREILLES[c.id].nom;
    const b = h("button", { type: "button", class: "card mi-carte mi-entiere", "data-t": c.id, "aria-label": Maj(nom), html: entiereSVG(c.id) });
    b.addEventListener("click", () => { if (trouve) return; trouve = bon; plier(b, bon ? 2600 : 1700); if (bon) view.answer(true, b); else etat.rater(view, b, ph.pareillesNon); });
    boite.appendChild(b);
  }
  etat.poser(view, { cartes: cartesDe(boite) }, h("div", { class: "mi-trouver" }, boite));
}
function rendreDessin(item: MiroirItem, view: View) {
  const eau = item.kind === "dessiner-reflet", x = eau ? REFLET[item.cible] : MOITIE[item.cible], zone = zoneTrace();
  if (eau) { zone.classList.add("tr-mot"); zone.style.setProperty("--forme", "1.3"); }
  etat.poser(view, {}, zone);
  dessiner(view, zone, {
    sujet: { id: item.cible, eau, cote: item.cote }, guide: item.guide ?? "fort", tol: item.tol ?? 12, demo: item.demo,
    label: eau ? `${Maj(x.nom)} au-dessus de l'eau : dessine son reflet avec le doigt` : `La moitié ${x.du} : dessine l'autre moitié avec le doigt`,
    rater: (texte, rappel) => etat.rater(view, null, texte, rappel),
  });
}
function rendrePoints(item: MiroirItem, view: View) {
  const zone = zoneTrace();
  etat.poser(view, {}, zone);
  const s = planchePoints(view, zone, FIGURE[item.cible], item.cote, "La moitié d'une figure sur des points : dessine l'autre moitié avec le doigt", (texte, rappel) => etat.rater(view, null, texte, rappel));
  if (typeof MutationObserver === "undefined") return;
  const mo = new MutationObserver(() => { if (!s.el.isConnected) { mo.disconnect(); s.detruire(); } });
  mo.observe(view.stage, { childList: true, subtree: true });
}

function aide(item: MiroirItem, step: number, view: View): string {
  if (item.kind === "dessiner" || item.kind === "dessiner-reflet") return seanceDe(view.stage)?.aide(step) ?? item.prompt;
  if (item.kind === "points") return pointsDe(view.stage)?.aide(step) ?? item.prompt;
  const e = etat.de(view), cartes = e?.cartes?.() ?? [], bon = item.kind === "pareilles" ? item.cible : "bon", eau = item.kind === "trouver-reflet";
  const [a1, a2] = item.kind === "pareilles" ? [ph.aidePareilles1, ph.aidePareilles2] : eau ? [ph.aideReflet1, ph.aideReflet2] : [ph.aideTrouver1, ph.aideTrouver2];
  if (step <= 1) return a1;
  if (step === 2) { if (item.kind === "pareilles") cartes.filter((c) => c.style.pointerEvents !== "none").forEach((c) => plier(c, 2600)); return a2; }
  // avec deux cartes (« Premiers pas »), il n'y en a pas une de trop : la bonne brille dès la troisième aide
  if (step === 3 && ecarter(cartes, bon)) return eau ? ph.unDeMoins : ph.uneDeMoins;
  eclairer(cartes, bon);
  return eau ? ph.brilleReflet : ph.brille;
}

// Les deux scènes d'avant ne se jouent qu'au début : tant que l'enfant n'a presque rien fait de cette sorte, une fois par partie.
const vues = new WeakMap<Ctx, Set<string>>();
const premiere = (ctx: Ctx, skill: string, n: number) => {
  const deja = vues.get(ctx) ?? new Set<string>();
  if ((ctx.profile.skills?.[skill]?.n ?? 0) >= n || deja.has(skill)) return false;
  vues.set(ctx, deja.add(skill));
  return true;
};

const GOMMETTES: Record<string, string> = {
  trouver: "Celle-ci, c'est pour les moitiés que tu as retrouvées.",
  dessiner: "Celle-ci, c'est pour les moitiés que tu as dessinées.",
  reflet: "Celle-ci, c'est pour les reflets que tu as trouvés dans l'eau.",
  points: "Celle-ci, c'est pour les figures que tu as finies en comptant les points.",
};

export const miroir: ActivityModule<MiroirItem> = {
  id: "miroir", title: "Le miroir de Kiki", domain: "atelier", island: "atelier", host: "kiki",
  maxLevel: 6, items: 5,
  skills: ["ART.MIROIR.TROUVER", "ART.MIROIR.DESSINER", "ART.MIROIR.REFLET", "ART.MIROIR.POINTS"],
  card: `<svg viewBox="0 0 60 44" aria-hidden="true" style="display:block;width:1.3em;height:.95em"><path d="M30 4 V40" stroke="#5B6475" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/><path d="M28 22 C20 6 6 8 6 18 C6 28 18 26 28 24 C20 26 12 32 14 38 C18 42 26 34 28 26 Z" fill="#E85D9A"/><path d="M32 22 C40 6 54 8 54 18 C54 28 42 26 32 24 C40 26 48 32 46 38 C42 42 34 34 32 26 Z" fill="none" stroke="#E85D9A" stroke-width="2.4" stroke-dasharray="1 4" stroke-linecap="round"/></svg>`,
  pitch: "Le miroir de Kiki, pour finir des images à moitié faites.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.cible}${it.guide ? `:${it.guide}` : ""}`,

  generate(level, ctx) {
    const r = ctx.rng, x = r.next();
    // Tests de bout en bout : __archipelTest.miroir = [{ kind: "dessiner", cible: "coeur", guide: "coins" }].
    const voulu = (globalThis as { __archipelTest?: { miroir?: Impose[] } }).__archipelTest?.miroir?.shift();
    if (voulu) return impose(voulu, level, r, ctx);
    const un = (l: readonly Image[]) => r.pick(l as Image[]).id;
    if (level === 1) return x < 0.3 ? pareillesItem(r.pick(PAREILLES), level, r, ctx) : trouverItem(un(TOUTES), level, r, ctx);
    if (level === 2) {
      if (x < 0.7) return dessinerItem(un(duRang(MOITIES, ...(premiersPas(ctx.profile) || r.next() < 0.65 ? [1] : [2]))), level, "fort", "droite", ctx);
      return x < 0.88 ? trouverItem(un(TOUTES), level, r, ctx) : pareillesItem(r.pick(PAREILLES), level, r, ctx);
    }
    if (level === 3) {
      if (x < 0.7) return dessinerItem(un(duRang(MOITIES, 1, 2)), level, "coins", quelCote(r, 0.35), ctx);
      return x < 0.88 ? dessinerItem(un(duRang(MOITIES, 3)), level, "fort", quelCote(r, 0.35), ctx) : trouverItem(un(A_TROUVER), level, r, ctx);
    }
    if (level === 4) {
      return x < 0.7 ? dessinerItem(un(duRang(MOITIES, 1, 2)), level, "aucun", quelCote(r, 0.35), ctx) : dessinerItem(un(duRang(MOITIES, 3)), level, "coins", quelCote(r, 0.35), ctx);
    }
    if (level === 5) return x < 0.42 ? trouverRefletItem(un(TOUS_REFLETS), level, r) : dessinerRefletItem(un(REFLETS), level, r.next() < 0.6 ? "fort" : "coins");
    if (x < 0.72) return pointsItem(r.pick(FIGURES).id, level, quelCote(r, 0.35));
    return x < 0.88 ? dessinerRefletItem(un(REFLETS), level, r.next() < 0.5 ? "coins" : "aucun") : dessinerItem(un(duRang(MOITIES, 2, 3)), level, "aucun", quelCote(r, 0.35), ctx);
  },

  render(item, view) {
    if (item.kind === "trouver" || item.kind === "trouver-reflet") return rendreTrouver(item, view);
    if (item.kind === "pareilles") return rendrePareilles(item, view);
    return item.kind === "points" ? rendrePoints(item, view) : rendreDessin(item, view);
  },
  hint: (item, step, view) => etat.aide(view, aide(item, step, view)),

  success(item) {
    const x = MOITIE[item.cible] ?? REFLET[item.cible];
    switch (item.kind) {
      case "trouver": return ph.trouverOui(MOITIE[item.cible]);
      case "pareilles": return ph.pareillesOui(MOITIE[item.cible]);
      case "dessiner": return `${ph.dessinerOui(x)} ${ph.plie[item.cible.length % ph.plie.length]}`;
      case "trouver-reflet": return ph.refletOui(REFLET[item.cible]);
      case "dessiner-reflet": return ph.dessinerRefletOui(REFLET[item.cible]);
      default: return ph.pointsOui(FIGURE[item.cible].un);
    }
  },
  // la feuille qui se plie est la fête : le message seul, sans rien devant
  feteDiscrete: () => true,

  avant(item, ctx, dire) {
    if (item.skill === "ART.MIROIR.TROUVER" && premiere(ctx, item.skill, 3)) return papillon(dire);
    if (item.skill === "ART.MIROIR.REFLET" && premiere(ctx, item.skill, 2)) return reflet(dire);
    return null;
  },
  cloture: (ctx, dire) => miroirRond(dire, ctx.rng.int(0, 4)),

  sticker(summary) {
    const last = summary.last as MiroirItem | null, k = last?.kind ?? "trouver";
    const sorte = k === "dessiner" ? "dessiner" : k === "points" ? "points" : k === "trouver-reflet" || k === "dessiner-reflet" ? "reflet" : "trouver";
    const ref = last ? `${sorte}:${last.cible}` : "trouver:papillon";
    return { kind: "miroir", ref, reason: GOMMETTES[sorte], svg: miroirStickerSVG(ref) };
  },

  tip(item) {
    switch (item.kind) {
      case "trouver": return "pliez une feuille en deux, découpez un demi-cœur le long du pli, puis ouvrez-la ensemble.";
      case "pareilles": return "cherchez dans la pièce ce qui a deux moitiés pareilles : une fenêtre, un tee-shirt, un visage.";
      case "dessiner": return item.guide === "aucun" ? "posez un petit miroir sur le trait : il montre ce qu'il faut dessiner." : "laissez-le lever le doigt quand il veut : le bord peut se faire en plusieurs traits.";
      case "trouver-reflet": case "dessiner-reflet": return "au bord d'une flaque, demandez-lui : où est ta tête, dans l'eau ?";
      default: return "sur un cahier à carreaux, dessinez une demi-figure ; il la finit en comptant les carreaux.";
    }
  },
};

/** La gommette : l'image finie, le trait du miroir au milieu (dans l'eau pour un reflet ; la figure pour les points). */
export function miroirStickerSVG(ref = "trouver:papillon"): string {
  const [sorte, id] = ref.split(":");
  const rond = (dedans: string, fond = "#FFF3DF") => `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="28" fill="${fond}"/>${dedans}</svg>`;
  if (sorte === "points") {
    const f = FIGURE[id] ?? FIGURE.maison, p = (s: number) => f.trait.map(([x, y], i) => `${i ? "L" : "M"}${35 + s * x * 5.6} ${18 + y * 5.8}`).join("");
    return rond(`<path d="${p(-1)}Z" fill="#FFD48A"/><path d="${p(1)}Z" fill="#FFE9C4"/><path d="${p(-1)}" fill="none" stroke="#273043" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="${p(1)}" fill="none" stroke="#2B6CB8" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  // l'image vient de l'imagier, comme sur la planche : entière d'un côté, retournée de l'autre
  const eau = sorte === "reflet", pose = (eau ? REFLET[id] : MOITIE[id]) ? poseDe(id, eau) : poseDe("papillon"), k = 0.44;
  const image = `<image href="${urlImage(pose.image)}" x="${pose.x}" y="${pose.y}" width="${pose.cote}" height="${pose.cote}"/>`;
  const demi = (vue: string, x: number, y: number, l: number, hh: number, m: string) => `<svg x="${x}" y="${y}" width="${l}" height="${hh}" viewBox="${vue}">${m ? `<g transform="matrix(${m})">${image}</g>` : image}</svg>`;
  const c = 35, g = 50 * k;
  if (eau) return rond(demi("0 0 100 50", c - g, c - g, 100 * k, g, "") + `<g opacity=".7">${demi("0 50 100 50", c - g, c, 100 * k, g, "1 0 0 -1 0 100")}</g><path d="M9 35H61" stroke="#4E8FA6" stroke-width="1.6"/>`, "#D6ECF3");
  return rond(demi("0 0 50 100", c - g, c - g, g, 100 * k, "") + demi("50 0 50 100", c, c - g, g, 100 * k, "-1 0 0 1 100 0") + `<path d="M35 9V61" stroke="#5B6475" stroke-width="1.4" stroke-dasharray="2.4 2.4"/>`);
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, ...textes: (string | undefined)[]) => { for (const text of textes) if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `miroir:${fam}`, text }); } };
  for (const [l, n] of [[MOITIES, 1], [A_TROUVER, 2]] as const) for (const x of l) { add(`trouver-${n}`, ph.trouver(x)); add("trouver-oui", ph.trouverOui(x)); add(`trouver-non-${n}`, ph.trouverAutre(x)); }
  for (const id of PAREILLES) add("pareilles", ph.pareillesOui(MOITIE[id]));
  for (const x of MOITIES) { add("dessiner", ph.dessiner(x)); add("dessiner-oui", ph.dessinerOui(x)); }
  for (const x of TOUS_REFLETS) { add("reflet", ph.reflet(x)); add("reflet-oui", ph.refletOui(x)); add("reflet-non", ph.refletAutre(x)); }
  for (const x of REFLETS) { add("reflet-dessin", ph.dessinerReflet(x)); add("reflet-dessin-oui", ph.dessinerRefletOui(x)); }
  for (const f of FIGURES) add("points", ph.pointsOui(f.un));
  add("consigne", ph.pareilles, ph.points, ...Object.values(ph.guide), ...Object.values(ph.guideEau));
  add("erreur", ph.trouverCopie, ph.pareillesNon, ph.refletCopie, ph.refletTourne, PHRASES.deja, PHRASES.dejaEau, PHRASES.coinsLoin, PHRASES.loin, PHRASES.loinEau, PHRASES.remplir, PHRASES.copie, PHRASES.copieEau, PHRASES.tourneEau, PHRASES.enTrop, PHRASES.enTropEau, PHRASES_TRACE.loinFort, PHRASES_POINTS.compte, PHRASES_POINTS.copie);
  add("aide", ph.aideTrouver1, ph.aideTrouver2, ph.aidePareilles1, ph.aidePareilles2, ph.aideReflet1, ph.aideReflet2, ph.uneDeMoins, ph.brille, ph.unDeMoins, ph.brilleReflet, PHRASES.continue, ...Object.values(PHRASES.aide1), ...Object.values(PHRASES.aide1Eau), ...Object.values(PHRASES.aide2), PHRASES.aide3, PHRASES.aide4, PHRASES_POINTS.aide1, PHRASES_POINTS.aide2, PHRASES_POINTS.aide2Trait);
  // l'aide qui commence par l'erreur : les mêmes phrases, l'une après l'autre ; ce qui se plie à la réussite
  add("reussite", ...ph.plie);
  add("scene", ...Object.values(PAPILLON), ...Object.values(REFLET_SCENE), ROND.texte, ROND.oui, ROND.encore);
  for (const t of Object.values(GOMMETTES)) add("gommette", t);
  return out;
}

export const MIROIR_CSS = MIROIR_SCENE_CSS;
