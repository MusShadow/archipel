// Île du Ciel — « Le voyage dans l'espace » (livraison 6, lot 3), avec Nova la chouette. Six niveaux :
//   1 le ciel du jour et de la nuit, 2 la Terre qui tourne et la Lune, 3 le nom des planètes, 4 leur ordre, 5 les indices
//   (Pluton, planète naine), 6 la fusée, l'astronaute, la Lune.
// Treize sortes d'exercices ; ce que l'enfant touche est toujours nommé, juste ou pas :
//   ciel : « C'est la nuit. Touche une étoile. » ; soleil : il fait descendre le Soleil, et la nuit tombe ; moment : « Quand
//   voit-on les étoiles ? Le jour, ou la nuit ? » ;
//   terre : il fait tourner la Terre jusqu'à ce qu'il fasse nuit sur la maison ; orbite : la Lune fait son tour ; question :
//   trois images (« Qui éclaire la Lune ? ») ;
//   toucher, nommer : les planètes ; ranger, manque : dans l'ordre, depuis le Soleil ; devinette, taille : les indices ;
//   voyage : les images du voyage vers la Lune, à remettre dans l'ordre.
// Juste avant la première question sur les planètes, même en pleine partie, l'enfant les visite ; à la fin de la partie, le
// compte à rebours.
import type { ActivityModule, Ctx, Item, View } from "../host";
import type { Rng } from "../core";
import { calqueSVG, imgHTML } from "../design/dessins";
import { ASTRE, CIEL, DEMANDES, GROUPES, IDS_PLANETES, MOMENTS, PHRASE_PLANETES, PLANETES, PLUTON, QUESTIONS, SOLEIL, VOYAGE, cherchee, duCiel, type Astre, type Carte, type CielId, type GroupeId } from "../espace";
import { emoji } from "../lexique";
import { nombreDeChoix, premiersPas } from "../parcours";
import { glow, h } from "../ui";
import { Maj, apresErreur } from "./corps_scene";
import { ESPACE_SCENE_CSS, NOMBRES, REBOURS, VISITE, astreHTML, cielScene, compteARebours, grandeur, hublot, orbiteMobile, rangement, soleilMobile, systeme, terreMobile, visite, type OrbiteMobile, type SceneEspace, type TerreMobile } from "./espace_scene";
import { TEMPS_DE_DIRE, ditToutSeul, reponsesDites } from "./voix_haute";

export type Kind = "ciel" | "soleil" | "moment" | "terre" | "orbite" | "question" | "toucher" | "nommer" | "ranger" | "manque" | "devinette" | "taille" | "voyage";
export interface EspaceItem extends Item {
  kind: Kind;
  /** ce qu'on cherche : un astre, « jour » ou « nuit », la question, le groupe à ranger */
  cible: string;
  ciel?: CielId;
  /** les réponses proposées, dans l'ordre où elles sont posées */
  choix?: string[];
}

// ---------- Ce que dit Nova ----------
const voisines = (id: string) => { const i = IDS_PLANETES.indexOf(id); return [IDS_PLANETES[i - 1], IDS_PLANETES[i + 1]].map((x) => (x ? ASTRE[x].nom : "")); };
export const PHRASES_ESPACE = {
  // niveau 1
  ciel: (c: CielId, a: Astre) => `${c === "jour" ? "C'est le jour." : "C'est la nuit."} Touche ${a.nom}.`,
  soleil: { nuit: "Fais venir la nuit : fais descendre le Soleil avec ton doigt.", jour: "Fais venir le jour : fais monter le Soleil avec ton doigt." },
  soleilOui: { nuit: "Oui ! C'est la nuit, et les étoiles apparaissent. On dirait que le Soleil bouge, mais c'est la Terre qui tourne.", jour: "Oui ! Le jour est là. On dirait que le Soleil bouge, mais c'est la Terre qui tourne." },
  soleilNon: { nuit: "Là, il fait jour. Pour que la nuit vienne, fais descendre le Soleil.", jour: "Là, il fait nuit. Pour que le jour vienne, fais monter le Soleil." },
  tirer: { nuit: "Pose ton doigt sur le Soleil, et fais-le glisser vers le bas.", jour: "Pose ton doigt sur le Soleil, et fais-le glisser vers le haut." },
  moment: (q: string) => `${q} Le jour, ou la nuit ?`,
  lesDeux: "Le jour, le Soleil brille. La nuit, on voit la Lune et les étoiles.",
  // niveau 2
  terre: { jour: "Voici la Terre, vue de très haut. Fais-la tourner avec ton doigt, jusqu'à ce qu'il fasse jour sur la maison.", nuit: "Voici la Terre, vue de très haut. Fais-la tourner avec ton doigt, jusqu'à ce qu'il fasse nuit sur la maison." },
  terreOui: { jour: "Oui ! La maison est du côté du Soleil : c'est le jour.", nuit: "Oui ! La maison tourne le dos au Soleil : c'est la nuit." },
  terreEncore: { jour: "Il fait encore nuit sur la maison. Fais encore tourner la Terre.", nuit: "Il fait encore jour sur la maison. Fais encore tourner la Terre." },
  toucherTerre: "Pose ton doigt sur la Terre, et fais-la tourner.",
  presque: "C'est presque ça. Encore un peu !",
  orbite: { lune: "La Lune tourne autour de la Terre. Fais-lui faire tout le tour, avec ton doigt.", terre: "La Terre tourne autour du Soleil. Fais-lui faire tout le tour, avec ton doigt." },
  orbiteOui: { lune: "Oui ! Un tour complet. La Lune met à peu près un mois pour le faire.", terre: "Oui ! Un tour complet : une année est passée. À chaque anniversaire, la Terre a fait un tour de plus." },
  prendre: { lune: "Pose ton doigt sur la Lune, et fais-la glisser.", terre: "Pose ton doigt sur la Terre, et fais-la glisser." },
  jusquAuBout: "Continue, jusqu'au bout du tour.",
  // niveaux 3 à 5
  toucher: (a: Astre) => `Touche ${a.nom}.`,
  nommer: "Comment s'appelle cette planète ? Dis son nom tout haut. Puis cherche la bulle qui dit pareil.",
  bulle: (a: Astre) => `${Maj(a.nom)}.`,
  ranger: {
    petites: "Voici les quatre petites planètes. Range-les, en partant du Soleil. Laquelle est la plus proche ?",
    geantes: "Voici les quatre planètes géantes. Range-les, en partant du Soleil. Laquelle est la plus proche ?",
    toutes: "Range les huit planètes, en partant du Soleil. Laquelle est la plus proche ?",
  } as Record<GroupeId, string>,
  rangerOui: {
    petites: "Oui ! Mercure, Vénus, la Terre, Mars : ce sont les quatre plus proches du Soleil.",
    geantes: "Oui ! Jupiter, Saturne, Uranus, Neptune : ce sont les quatre géantes, loin du Soleil.",
    toutes: "Oui ! Les huit planètes sont rangées, de la plus proche du Soleil à la plus lointaine.",
  } as Record<GroupeId, string>,
  etApres: (a: Astre) => `${Maj(a.nom)}. Et après ?`,
  /** la question de l'étape, quand l'enfant la redemande */
  apres: (a: Astre) => `Quelle planète vient après ${a.nom} ?`,
  plusLoin: "Elle est plus loin du Soleil.",
  manque: (id: string) => { const [a, b] = voisines(id); return !a ? "Une planète manque : la plus proche du Soleil. Laquelle est-ce ?" : !b ? "Une planète manque : la plus lointaine. Laquelle est-ce ?" : `Une planète manque, entre ${a} et ${b}. Laquelle est-ce ?`; },
  manqueOui: (id: string) => { const [a, b] = voisines(id), n = Maj(ASTRE[id].nom); return !a ? `Oui ! ${n} est la plus proche du Soleil.` : !b ? `Oui ! ${n} est la plus lointaine.` : `Oui ! ${n} est entre ${a} et ${b}.`; },
  dejaPlacee: "Elle a déjà sa place dans la rangée.",
  devinette: (a: Astre) => `${a.qui} Qui suis-je ? Touche-moi.`,
  devinetteEncore: (a: Astre) => `Écoute encore. ${a.qui}`,
  taille: { jupiter: "Voici les planètes, posées côte à côte. Touche la plus grosse.", mercure: "Voici les planètes, posées côte à côte. Touche la plus petite.", terre: "Voici les planètes, posées côte à côte. Touche la Terre." } as Record<string, string>,
  /** dans cette scène, pas de Soleil : on cherche par la couleur, et les quatre petites sont dans des ronds */
  tailleAides: { jupiter: "Elle est énorme, avec des bandes de nuages et une tache rouge.", mercure: "Elle est toute grise. Regarde bien dans les petits ronds.", terre: "Elle est bleue, avec des nuages blancs. Regarde bien dans les petits ronds." } as Record<string, string>,
  tailleEncore: { jupiter: "Cherche une planète plus grosse.", mercure: "Cherche une planète plus petite.", terre: "Cherche la Terre." } as Record<string, string>,
  tailleOui: { jupiter: "Oui ! C'est Jupiter, la plus grosse de toutes.", mercure: "Oui ! C'est Mercure, la plus petite.", terre: "Oui ! C'est la Terre, toute petite à côté de Jupiter." } as Record<string, string>,
  /** des réponses qui se défendent : on explique, sans compter d'erreur */
  nuances: {
    "ciel:etoile:filante": "Ça, c'est une étoile filante : ce n'est pas une vraie étoile. Cherche une étoile.",
    // avec ses anneaux, Saturne est la plus large du dessin
    "taille:jupiter:saturne": "Ça, c'est Saturne. Regarde seulement les boules, sans les anneaux. Cherche une planète plus grosse.",
  } as Record<string, string>,
  // niveau 6
  voyage: "Voici un voyage vers la Lune. Range les images. Que se passe-t-il d'abord ?",
  voyageApres: (dit: string) => `${dit} Et après ?`,
  ensuite: "Que se passe-t-il ensuite ?",
  plusTard: "Ça, c'est pour plus tard. Cherche ce qui se passe avant.",
  // partout
  oui: (a: Astre) => `Oui ! C'est ${a.nom}. ${a.fait}`,
  ca: (a: Astre) => `Ça, c'est ${a.nom}.`,
  cherche: (a: Astre) => `Cherche ${a.nom}.`,
  cetteBulle: (a: Astre) => `Cette bulle dit… ${a.nom}. Regarde bien, et écoute encore.`,
  encore: "Cherche encore.",
  // les aides
  vue: (a: Astre) => `La planète que tu vois ${a.la}.`,
  la: "C'est là que ça brille.",
  bulleBrille: "C'est la bulle qui brille.",
  carteBrille: "C'est l'image qui brille.",
  fleche: "Touche la flèche qui brille.",
  uneDeMoins: "Il y a une image de moins. Regarde bien les deux autres.",
  bas: "La nuit, le Soleil est caché, tout en bas.",
  haut: "Le jour, le Soleil est haut dans le ciel.",
  unCote: "Le Soleil éclaire un seul côté de la Terre.",
  cotes: { jour: "Le jour, c'est du côté du Soleil.", nuit: "La nuit, c'est du côté tout sombre." },
  grandRond: "Suis le grand rond, tout autour.",
  phrase: `Voici une phrase pour s'en souvenir. ${PHRASE_PLANETES} Chaque mot commence par la même lettre qu'une planète.`,
  voyageAides: ["D'abord, il faut quitter la Terre.", "Après le départ, il y a un long voyage dans l'espace.", "Au bout du voyage, il y a la Lune.", "À la fin, il faut rentrer sur la Terre."],
};
const ph = PHRASES_ESPACE;
const COULEURS_BULLES = ["rose", "jaune", "bleue"];

// ---------- Exercices ----------
const COMPETENCE: Record<number, string> = { 1: "CIEL.JOUR", 2: "CIEL.LUNE", 3: "CIEL.PLANETES", 4: "CIEL.ORDRE", 5: "CIEL.INDICES", 6: "CIEL.FUSEE" };
const DIFFICULTE: Record<string, number> = { "CIEL.JOUR": -0.7, "CIEL.LUNE": 0.1, "CIEL.PLANETES": 0.5, "CIEL.ORDRE": 1.1, "CIEL.INDICES": 1.0, "CIEL.FUSEE": 0.8 };
const base = (n: number, level: number, plus = 0) => ({ level, skill: COMPETENCE[n], difficulty: Math.round((DIFFICULTE[COMPETENCE[n]] + plus) * 100) / 100 });

const cielItem = (c: CielId, id: string, level: number): EspaceItem => ({ ...base(1, level), kind: "ciel", cible: id, ciel: c, form: "manipulation", guess: id === "etoile" ? 0.5 : 0.2, prompt: ph.ciel(c, duCiel(c, id)) });
const soleilItem = (c: CielId, level: number): EspaceItem => ({ ...base(1, level, 0.1), kind: "soleil", cible: c, form: "manipulation", guess: 0.5, prompt: ph.soleil[c] });
const momentItem = (id: string, level: number): EspaceItem => ({ ...base(1, level, 0.2), kind: "moment", cible: id, form: "image", guess: 0.5, prompt: ph.moment(MOMENTS.find((m) => m.id === id)!.question) });
const terreItem = (c: CielId, level: number): EspaceItem => ({ ...base(2, level), kind: "terre", cible: c, form: "manipulation", guess: 0.6, prompt: ph.terre[c] });
const orbiteItem = (qui: "lune" | "terre", level: number): EspaceItem => ({ ...base(2, level, -0.3), kind: "orbite", cible: qui, form: "manipulation", guess: 0.7, prompt: ph.orbite[qui] });
function questionItem(id: string, level: number, r: Rng, ctx: Ctx): EspaceItem {
  const q = QUESTIONS.find((x) => x.id === id)!, n = nombreDeChoix(ctx.profile, COMPETENCE[q.niveau], 3);
  const choix = r.shuffle([q.bonne.id, ...r.shuffle(q.leurres.map(([c]) => c.id)).slice(0, n - 1)]);
  return { ...base(q.niveau, level, 0.1), kind: "question", cible: id, choix, form: "image", guess: 1 / choix.length, prompt: q.question };
}
const toucherItem = (id: string, level: number): EspaceItem => ({ ...base(3, level), kind: "toucher", cible: id, form: "manipulation", guess: 1 / 9, prompt: ph.toucher(ASTRE[id]) });
function nommerItem(id: string, level: number, r: Rng, ctx: Ctx): EspaceItem {
  const n = nombreDeChoix(ctx.profile, "CIEL.PLANETES", 3), choix = r.shuffle([id, ...r.shuffle(IDS_PLANETES.filter((x) => x !== id)).slice(0, n - 1)]);
  return { ...base(3, level, 0.3), kind: "nommer", cible: id, choix, form: "image", guess: 1 / choix.length, pause: TEMPS_DE_DIRE, prompt: ph.nommer };
}
const rangerItem = (g: GroupeId, level: number, r: Rng): EspaceItem => ({ ...base(4, level, g === "toutes" ? 0.5 : 0), kind: "ranger", cible: g, choix: melanger(GROUPES[g], r), form: "manipulation", guess: 0.04, prompt: ph.ranger[g] });
function manqueItem(id: string, level: number, r: Rng): EspaceItem {
  // les voisines d'abord : ce sont les plus faciles à confondre
  const i = IDS_PLANETES.indexOf(id), proches = r.shuffle(IDS_PLANETES.filter((_, k) => k !== i && Math.abs(k - i) <= 3));
  return { ...base(4, level, 0.1), kind: "manque", cible: id, choix: r.shuffle([id, ...proches.slice(0, 2)]), form: "image", guess: 1 / 3, prompt: ph.manque(id) };
}
const devinetteItem = (id: string, level: number): EspaceItem => ({ ...base(5, level), kind: "devinette", cible: id, form: "recit", guess: 1 / 10, prompt: ph.devinette(ASTRE[id]) });
const tailleItem = (id: string, level: number): EspaceItem => ({ ...base(5, level, -0.3), kind: "taille", cible: id, form: "image", guess: 1 / 8, prompt: ph.taille[id] });
const voyageItem = (level: number, r: Rng): EspaceItem => ({ ...base(6, level, 0.2), kind: "voyage", cible: "lune", choix: melanger(VOYAGE.map((v) => v.id), r), form: "recit", guess: 0.04, prompt: ph.voyage });
/** Mélangées, et jamais déjà dans l'ordre. */
function melanger(ordre: readonly string[], r: Rng): string[] {
  for (let i = 0; i < 20; i++) { const m = r.shuffle(ordre); if (m.some((x, k) => x !== ordre[k])) return m; }
  return [...ordre].reverse();
}

function tirer(level: number, r: Rng, ctx: Ctx): EspaceItem {
  // une révision d'un niveau d'avant, une fois sur six
  const n = level > 1 && r.next() < 1 / 6 ? r.int(1, level - 1) : level, x = r.next();
  if (n === 1) {
    if (x < 0.42) { const c: CielId = r.next() < 0.5 ? "jour" : "nuit"; return cielItem(c, r.pick(DEMANDES[c]), level); }
    if (x < 0.62) return soleilItem(r.next() < 0.6 ? "nuit" : "jour", level);
    return momentItem(r.pick(MOMENTS).id, level);
  }
  if (n === 2) {
    if (x < 0.3) return terreItem(r.next() < 0.5 ? "jour" : "nuit", level);
    if (x < 0.5) return orbiteItem(r.next() < 0.6 ? "lune" : "terre", level);
    return questionItem(r.pick(QUESTIONS.filter((q) => q.niveau === 2)).id, level, r, ctx);
  }
  if (n === 3) return x < 0.55 ? toucherItem(r.next() < 0.08 ? "soleil" : r.pick(IDS_PLANETES), level) : nommerItem(r.pick(IDS_PLANETES), level, r, ctx);
  if (n === 4) return x < 0.42 ? rangerItem(level > 4 && r.next() < 0.4 ? "toutes" : r.next() < 0.5 ? "petites" : "geantes", level, r) : manqueItem(r.pick(IDS_PLANETES), level, r);
  if (n === 5) return x < 0.25 ? tailleItem(r.pick(["jupiter", "mercure", "terre"]), level) : devinetteItem(r.pick([...IDS_PLANETES, "pluton", "soleil"]), level);
  return x < 0.22 ? voyageItem(level, r) : questionItem(r.pick(QUESTIONS.filter((q) => q.niveau === 6)).id, level, r, ctx);
}

// ---------- Les scènes ----------
interface Etat { scene?: SceneEspace; cartes?: () => HTMLElement[]; rang?: () => number; question?: () => string; rate?: string }
const ETATS = new WeakMap<HTMLElement, Etat>();
/** Une réponse qui n'est pas la bonne : « encore » la nomme et relance. À partir de la deuxième, l'hôte donne une aide à
 *  la place ; elle commence alors par « rate » : l'enfant entend toujours ce qu'il vient de toucher. */
function rater(view: View, el: Element, encore: string, rate = encore) {
  const etat = ETATS.get(view.stage)!;
  etat.rate = rate;
  view.answer(false, el, encore);
  etat.rate = undefined;
}
const poser = (view: View, etat: Etat, ...els: (Node | null)[]) => { ETATS.set(view.stage, etat); view.stage.append(...els.filter((x): x is Node => !!x)); };

/** Une scène à toucher : l'astre touché est nommé (et son nom s'écrit), juste ou pas. */
function rendreToucher(item: EspaceItem, view: View) {
  let fini = false;
  const astre = (id: string) => (item.kind === "ciel" ? duCiel(item.ciel!, id) : ASTRE[id]), cible = astre(item.cible);
  const toucher = (id: string, b: SVGGElement) => {
    if (fini) return;
    s.nommer(id);
    if (id === item.cible) { fini = true; view.answer(true, b); return; }
    s.marquer(b);
    const nuance = ph.nuances[`${item.kind}:${item.cible}:${id}`];
    if (nuance) { void view.say(nuance); return; }
    const ca = ph.ca(astre(id));
    if (item.kind === "devinette") rater(view, b, `${ca} ${ph.devinetteEncore(cible)}`, `${ca} ${ph.encore}`);
    else if (item.kind === "taille") rater(view, b, `${ca} ${ph.tailleEncore[item.cible]}`);
    else rater(view, b, `${ca} ${ph.cherche(cible)}`);
  };
  const s: SceneEspace = item.kind === "ciel" ? cielScene(item.ciel!, { cible: item.cible, toucher })
    : item.kind === "taille" ? grandeur({ cible: item.cible, toucher }) : systeme({ cible: item.cible, toucher, soleil: true, pluton: item.kind === "devinette" });
  poser(view, { scene: s }, h("div", { class: "es-cadre" }, s.el));
}
function rendreSoleil(item: EspaceItem, view: View) {
  const voulu = item.cible as CielId;
  let fini = false;
  const s = soleilMobile(voulu, {
    arrive: (etat) => {
      if (fini || !s.el.isConnected) return;
      if (etat === voulu) { fini = true; s.figer(); view.answer(true, s.el); } else rater(view, s.el, ph.soleilNon[voulu]);
    },
    // un doigt levé en route, un simple appui : jamais une erreur
    leve: (mieux) => { if (!fini) void view.say(mieux ? ph.presque : ph.tirer[voulu]); },
  });
  poser(view, { scene: s }, h("div", { class: "es-cadre" }, s.el));
}
function rendreMoment(item: EspaceItem, view: View) {
  const m = MOMENTS.find((x) => x.id === item.cible)!, row = h("div", { class: "choices es-moments" });
  for (const c of ["jour", "nuit"] as const) {
    const nom = c === "jour" ? "Le jour" : "La nuit";
    const b = h("button", { type: "button", class: "card", "data-t": c, "data-say": `${nom}.`, "aria-label": nom, html: imgHTML(`espace/carte-${c}`) });
    b.addEventListener("click", () => (c === m.rep ? view.answer(true, b) : rater(view, b, `${m.non} ${ph.encore}`, m.non)));
    row.appendChild(b);
  }
  poser(view, { cartes: () => Array.from(row.children) as HTMLElement[] }, h("div", { class: "es-colonne" }, row));
}
function rendreTerre(item: EspaceItem, view: View) {
  const voulu = item.cible as CielId;
  let fini = false;
  const s: TerreMobile = terreMobile(voulu === "jour" ? "nuit" : "jour", view.rng, {
    leve: () => {
      if (fini || !s.el.isConnected) return;
      const cote = s.cote();
      // rien n'est compté faux : l'enfant tourne en plusieurs fois, et le doigt se lève souvent en route
      if (cote === voulu) { fini = true; s.figer(); view.answer(true, s.el); } else void view.say(cote ? ph.terreEncore[voulu] : ph.presque);
    },
    appui: () => { if (!fini) void view.say(ph.toucherTerre); },
  });
  poser(view, { scene: s }, h("div", { class: "es-cadre" }, s.el));
}
function rendreOrbite(item: EspaceItem, view: View) {
  const qui = item.cible as "lune" | "terre";
  let fini = false;
  const s: OrbiteMobile = orbiteMobile(qui, {
    tour: () => { if (!fini && s.el.isConnected) { fini = true; view.answer(true, s.el); } },
    leve: () => { if (!fini) void view.say(s.fait() < 12 ? ph.prendre[qui] : ph.jusquAuBout); },
  });
  poser(view, { scene: s }, h("div", { class: "es-cadre" }, s.el));
}
/** L'image d'une carte : un dessin de l'atelier, ou un mot de l'imagier. */
const dessin = (c: Carte) => (c.image.includes("/") ? imgHTML(c.image) : emoji(c.image));
const CELESTES = new Set(["soleil", "lune", "terre", "mars", "saturne"]); // sur un fond de nuit
function rendreQuestion(item: EspaceItem, view: View) {
  const q = QUESTIONS.find((x) => x.id === item.cible)!, row = h("div", { class: "choices es-images" });
  for (const id of item.choix!) {
    const leurre = q.leurres.find(([c]) => c.id === id), c = leurre?.[0] ?? q.bonne;
    const b = h("button", { type: "button", class: `card pickcard${CELESTES.has(id) ? " es-nuit" : ""}`, "data-t": id, "data-say": `${Maj(c.nom)}.`, "aria-label": Maj(c.nom), html: dessin(c) });
    b.addEventListener("click", () => (leurre ? rater(view, b, `${leurre[1]} ${ph.encore}`, leurre[1]) : view.answer(true, b)));
    row.appendChild(b);
  }
  poser(view, { cartes: () => Array.from(row.children) as HTMLElement[] }, h("div", { class: "es-colonne" }, row));
}
function rendreNommer(item: EspaceItem, view: View) {
  const modele = hublot(item.cible), bulles = item.choix!.map((id, i) => ({ id, dit: ph.bulle(ASTRE[id]), image: `corps/bulle-${COULEURS_BULLES[i]}`, nom: `la bulle ${COULEURS_BULLES[i]}` }));
  const rang = reponsesDites(bulles, ({ id }, b) => (id === item.cible ? view.answer(true, b) : rater(view, b, ph.cetteBulle(ASTRE[id]))));
  poser(view, { cartes: () => Array.from(view.stage.querySelectorAll<HTMLElement>(".vh-reponse")) }, h("div", { class: "mc-dire" }, modele, h("div", { class: "mc-reponses" }, rang, ditToutSeul(item, view, modele, "le nom"))));
}
/** Mettre dans l'ordre : les planètes, depuis le Soleil ; les images du voyage. Chaque image posée est une étape. */
function rendreRangement(item: EspaceItem, view: View) {
  const planetes = item.kind === "ranger", ordre: readonly string[] = planetes ? GROUPES[item.cible as GroupeId] : VOYAGE.map((v) => v.id);
  let rang = 0, occupe = false;
  const question = () => (!rang ? item.prompt : planetes ? ph.apres(ASTRE[ordre[rang - 1]]) : ph.ensuite);
  const g = rangement({
    ordre, cartes: item.choix!, genre: planetes ? "planetes" : "voyage", debut: planetes ? astreHTML("soleil") : undefined,
    html: (id) => imgHTML(`espace/${id}`), nom: (id) => (planetes ? Maj(ASTRE[id].nom) : VOYAGE.find((v) => v.id === id)!.dit.replace(/\.$/, "")),
    choisir: (id, b) => {
      if (occupe || rang >= ordre.length) return;
      if (id !== ordre[rang]) {
        if (planetes) rater(view, b, `${ph.ca(ASTRE[id])} ${ph.plusLoin} ${ph.encore}`, `${ph.ca(ASTRE[id])} ${ph.plusLoin}`); else rater(view, b, ph.plusTard);
        return;
      }
      rang++; occupe = true;
      const dernier = rang === ordre.length;
      if (!dernier) void view.say(planetes ? ph.etApres(ASTRE[id]) : ph.voyageApres(VOYAGE[rang - 1].dit));
      void g.poser(id).then(() => { if (!g.el.isConnected) return; if (dernier) view.answer(true, g.el.querySelector(".es-cases")!); else { occupe = false; view.etape?.(question()); } });
    },
  });
  poser(view, { cartes: g.cartes, rang: () => Math.min(rang, ordre.length - 1), question }, g.el);
}
function rendreManque(item: EspaceItem, view: View) {
  const vide = h("span", { class: "es-manque" }, "?"), row = h("div", { class: "choices es-reponses" });
  const rangee = h("div", { class: "es-rangee", role: "img", "aria-label": "Le Soleil, puis les planètes dans l'ordre ; une planète manque" }, h("span", { html: astreHTML("soleil") }), ...IDS_PLANETES.map((id) => (id === item.cible ? vide : h("span", { html: astreHTML(id) }))));
  for (const id of item.choix!) {
    const b = h("button", { type: "button", class: "card pickcard", "data-t": id, "aria-label": Maj(ASTRE[id].nom), html: astreHTML(id) });
    b.addEventListener("click", () => {
      if (id !== item.cible) { rater(view, b, `${ph.ca(ASTRE[id])} ${ph.dejaPlacee} ${ph.encore}`, `${ph.ca(ASTRE[id])} ${ph.dejaPlacee}`); return; }
      vide.classList.add("pleine"); vide.innerHTML = astreHTML(id);
      view.answer(true, b);
    });
    row.appendChild(b);
  }
  poser(view, { cartes: () => Array.from(row.children) as HTMLElement[] }, h("div", { class: "es-colonne" }, rangee, row));
}

// Les quatre aides de Plume : la question redite, où chercher, un fait (ou une réponse de moins), puis la réponse qui brille.
function aider(item: EspaceItem, step: number, etat?: Etat): string {
  if (step === 1) return etat?.question?.() ?? item.prompt;
  const cartes = etat?.cartes?.() ?? [];
  const eclairer = (bon: string, texte: string) => { const c = cartes.find((x) => x.dataset.t === bon); if (c) glow(c); return texte; };
  const ecarter = (bon: string) => {
    const faux = cartes.filter((c) => c.dataset.t !== bon && c.style.opacity !== "0.25");
    if (faux.length > 1) { faux[0].style.opacity = "0.25"; faux[0].style.pointerEvents = "none"; }
    return faux.length > 1;
  };
  const fleche = (nom: string) => { etat?.scene?.el.querySelectorAll<SVGGElement>(".es-fleche").forEach((f) => { if (f.getAttribute("aria-label")!.startsWith(nom)) glow(f); }); return ph.fleche; };
  switch (item.kind) {
    case "soleil": return step === 2 ? (item.cible === "nuit" ? ph.bas : ph.haut) : step === 3 ? ph.tirer[item.cible as CielId] : fleche(item.cible === "nuit" ? "Faire descendre" : "Faire monter");
    case "moment": {
      const m = MOMENTS.find((x) => x.id === item.cible)!;
      return step === 2 ? ph.lesDeux : step === 3 ? m.non : eclairer(m.rep, ph.carteBrille);
    }
    case "terre": return step === 2 ? ph.unCote : step === 3 ? ph.cotes[item.cible as CielId] : fleche("Tourner");
    case "orbite": return step === 2 ? ph.prendre[item.cible as "lune" | "terre"] : step === 3 ? ph.grandRond : fleche("Faire avancer");
    case "question": {
      const q = QUESTIONS.find((x) => x.id === item.cible)!;
      return step === 2 ? q.aide : step === 3 && ecarter(q.bonne.id) ? ph.uneDeMoins : step === 3 ? q.aide : eclairer(q.bonne.id, ph.carteBrille);
    }
    case "nommer": {
      if (step === 2) return ph.vue(ASTRE[item.cible]);
      // juste après une erreur, le fait semblerait parler de la bulle touchée : on redit ce qu'on voit
      if (step === 3) { ecarter(item.cible); return etat?.rate ? ph.vue(ASTRE[item.cible]) : ASTRE[item.cible].fait; }
      return eclairer(item.cible, ph.bulleBrille);
    }
    case "ranger": {
      const id = GROUPES[item.cible as GroupeId][etat?.rang?.() ?? 0];
      return step === 2 ? ph.phrase : step === 3 ? ph.cherche(ASTRE[id]) : eclairer(id, ph.carteBrille);
    }
    case "manque": {
      if (step === 2) return ph.phrase;
      if (step === 3) { ecarter(item.cible); return cherchee(ASTRE[item.cible]); }
      return eclairer(item.cible, ph.carteBrille);
    }
    case "voyage": {
      const i = etat?.rang?.() ?? 0;
      return step === 2 ? ph.voyageAides[i] : step === 3 ? VOYAGE[i].dit : eclairer(VOYAGE[i].id, ph.carteBrille);
    }
  }
  // une scène à toucher : le ciel, les planètes
  const a = item.kind === "ciel" ? duCiel(item.ciel!, item.cible) : ASTRE[item.cible];
  if (step === 2) return item.kind === "taille" ? ph.tailleAides[item.cible] : item.kind === "devinette" ? cherchee(a) : a.ou;
  if (step === 3) return item.kind === "toucher" ? a.fait : ph.cherche(a);
  etat?.scene?.boutons(item.cible).slice(0, 1).forEach((b) => glow(b));
  return ph.la;
}

const GOMMETTES: Record<string, [string, string]> = {
  "CIEL.JOUR": ["soleil", "Celle-ci, c'est parce que tu connais le ciel du jour et le ciel de la nuit."],
  "CIEL.LUNE": ["lune", "Celle-ci, c'est parce que tu sais ce qui tourne : la Terre, et la Lune autour d'elle."],
  "CIEL.PLANETES": ["saturne", "Celle-ci, c'est parce que tu connais le nom des planètes."],
  "CIEL.ORDRE": ["terre", "Celle-ci, c'est parce que tu sais ranger les planètes, en partant du Soleil."],
  "CIEL.INDICES": ["jupiter", "Celle-ci, c'est parce que tu reconnais une planète à ses secrets."],
  "CIEL.FUSEE": ["fusee", "Celle-ci, c'est pour ton voyage jusqu'à la Lune."],
};

const SUR_LES_PLANETES = ["CIEL.PLANETES", "CIEL.ORDRE", "CIEL.INDICES"];
const visitees = new WeakSet<Ctx>(); // les parties où la visite a déjà eu lieu

export const espace: ActivityModule<EspaceItem> = {
  id: "espace", title: "Le voyage dans l'espace", court: "L'espace", domain: "ciel", island: "ciel", host: "nova",
  maxLevel: 6, items: 6,
  skills: Object.values(COMPETENCE),
  card: `<span style="display:block;width:1.5em;height:1em">${imgHTML("espace/saturne", "", "display:block;width:100%;height:100%;object-fit:contain")}</span>`,
  pitch: "Le voyage dans l'espace, avec Nova, pour découvrir le Soleil, la Lune et les planètes.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.cible}:${it.ciel ?? ""}`,

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.espace = [{ kind: "toucher", cible: "mars" }]).
    const voulu = (globalThis as { __archipelTest?: { espace?: { kind: Kind; cible: string; ciel?: CielId }[] } }).__archipelTest?.espace?.shift();
    return voulu ? impose(voulu, level, r, ctx) : tirer(level, r, ctx);
  },

  render(item, view) {
    switch (item.kind) {
      case "soleil": return rendreSoleil(item, view);
      case "moment": return rendreMoment(item, view);
      case "terre": return rendreTerre(item, view);
      case "orbite": return rendreOrbite(item, view);
      case "question": return rendreQuestion(item, view);
      case "nommer": return rendreNommer(item, view);
      case "ranger": case "voyage": return rendreRangement(item, view);
      case "manque": return rendreManque(item, view);
      default: rendreToucher(item, view);
    }
  },

  hint(item, step, view) {
    const etat = ETATS.get(view.stage), texte = aider(item, step, etat);
    return etat?.rate ? apresErreur(etat.rate, texte) : texte;
  },

  success(item) {
    switch (item.kind) {
      case "ciel": return ph.oui(duCiel(item.ciel!, item.cible));
      case "soleil": return ph.soleilOui[item.cible as CielId];
      case "moment": return `Oui ! ${MOMENTS.find((m) => m.id === item.cible)!.oui}`;
      case "terre": return ph.terreOui[item.cible as CielId];
      case "orbite": return ph.orbiteOui[item.cible as "lune" | "terre"];
      case "question": return `Oui ! ${QUESTIONS.find((q) => q.id === item.cible)!.oui}`;
      case "ranger": return ph.rangerOui[item.cible as GroupeId];
      case "manque": return ph.manqueOui(item.cible);
      case "taille": return ph.tailleOui[item.cible];
      case "voyage": return `Oui ! ${VOYAGE[VOYAGE.length - 1].dit}`;
      default: return ph.oui(ASTRE[item.cible]);
    }
  },
  // la nuit qui vient de tomber, la Terre arrêtée au bon endroit : la fête les laisse voir
  feteDiscrete: (item) => item.kind === "soleil" || item.kind === "terre" || item.kind === "orbite",

  // la visite des planètes, juste avant la première question sur elles, même en pleine partie ; elle revient à la partie
  // d'après si l'enfant n'a pas encore répondu à quatre questions
  avant(item, ctx, dire) {
    const p = ctx.profile, vues = SUR_LES_PLANETES.reduce((n, s) => n + (p.skills[s]?.n ?? 0), 0);
    if (premiersPas(p) || !SUR_LES_PLANETES.includes(item.skill) || vues >= 4 || visitees.has(ctx)) return null;
    visitees.add(ctx);
    return visite(dire);
  },
  cloture: (ctx, dire) => compteARebours(ctx.rng, premiersPas(ctx.profile) ? 3 : 5, dire),

  sticker(summary) {
    const last = summary.last as EspaceItem | null, [ref, reason] = GOMMETTES[last?.skill ?? "CIEL.JOUR"] ?? GOMMETTES["CIEL.JOUR"];
    return { kind: "espace", ref, reason, svg: espaceStickerSVG(ref) };
  },

  tip(item) {
    switch (item.kind) {
      case "ciel": return "regardez le ciel ensemble, ce soir : où est la Lune ? (Jamais le Soleil en face, même avec des lunettes de soleil.)";
      case "soleil": return "ce soir, regardez le ciel changer de couleur pendant que le Soleil se couche. (Jamais le Soleil en face, même quand il est bas.)";
      case "moment": return "demandez-lui ce qu'il fait le jour, et ce qu'il fait la nuit.";
      case "terre": return "faites-le vous-mêmes : une lampe pour le Soleil, un ballon qui tourne pour la Terre, une gommette pour la maison.";
      case "orbite": return item.cible === "lune" ? "jouez-le debout : il fait la Lune, et il tourne autour de vous." : "comptez ses anniversaires : autant de tours autour du Soleil.";
      case "nommer": return "s'il dit le bon nom tout haut, maintenez « Dit tout seul » : l'appli compte une vraie réussite.";
      case "ranger": case "manque": return `apprenez la phrase ensemble : « ${PHRASE_PLANETES} » Mercure, Vénus, Terre, Mars, Jupiter, Saturne, Uranus, Neptune.`;
      case "taille": return "ici, les tailles sont à l'échelle : si la Terre était une cerise, Jupiter serait un gros ballon.";
      case "voyage": return "demandez-lui de vous raconter le voyage, sans regarder les images.";
      default: return "le nom d'une planète par jour suffit : Mars aujourd'hui, Saturne demain.";
    }
  },
};

function impose(v: { kind: Kind; cible: string; ciel?: CielId }, level: number, r: Rng, ctx: Ctx): EspaceItem {
  switch (v.kind) {
    case "ciel": return cielItem(v.ciel ?? "nuit", v.cible, level);
    case "soleil": return soleilItem(v.cible as CielId, level);
    case "moment": return momentItem(v.cible, level);
    case "terre": return terreItem(v.cible as CielId, level);
    case "orbite": return orbiteItem(v.cible as "lune" | "terre", level);
    case "question": return questionItem(v.cible, level, r, ctx);
    case "toucher": return toucherItem(v.cible, level);
    case "nommer": return nommerItem(v.cible, level, r, ctx);
    case "ranger": return rangerItem(v.cible as GroupeId, level, r);
    case "manque": return manqueItem(v.cible, level, r);
    case "devinette": return devinetteItem(v.cible, level);
    case "taille": return tailleItem(v.cible, level);
    case "voyage": return voyageItem(level, r);
  }
}

/** La gommette : un astre, ou la fusée, dans son rond de nuit. */
export function espaceStickerSVG(ref = "soleil"): string {
  const dessins: Record<string, string> = {
    soleil: calqueSVG("espace/soleil", 35 - 150 * 0.2, 35 - 150 * 0.2, 0.2), lune: calqueSVG("espace/lune", 35 - 100 * 0.27, 35 - 100 * 0.27, 0.27), terre: calqueSVG("espace/terre", 35 - 100 * 0.27, 35 - 100 * 0.27, 0.27),
    jupiter: calqueSVG("espace/jupiter", 35 - 100 * 0.27, 35 - 100 * 0.27, 0.27), saturne: calqueSVG("espace/saturne", 35 - 200 * 0.16, 35 - 100 * 0.16, 0.16), fusee: calqueSVG("espace/fusee", 35 - 75 * 0.2, 35 - 132 * 0.2, 0.2),
  };
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="29.5" fill="#26327A"/>${dessins[ref] ?? dessins.soleil}</svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, ...textes: (string | undefined)[]) => { for (const text of textes) if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `espace:${fam}`, text }); } };
  // le ciel
  for (const c of ["jour", "nuit"] as const) {
    for (const id of DEMANDES[c]) {
      const a = duCiel(c, id);
      add("consigne", ph.ciel(c, a)); add("reussite", ph.oui(a)); add("aide", a.ou, ph.cherche(a));
      for (const b of CIEL[c]) if (b.id !== id) add("erreur", `${ph.ca(b)} ${ph.cherche(a)}`);
    }
    add("consigne", ph.soleil[c], ph.terre[c]); add("reussite", ph.soleilOui[c], ph.terreOui[c]); add("erreur", ph.soleilNon[c]); add("aide", ph.terreEncore[c], ph.cotes[c], ph.tirer[c]);
  }
  for (const m of MOMENTS) { add("consigne", ph.moment(m.question)); add("reussite", `Oui ! ${m.oui}`); add("erreur", `${m.non} ${ph.encore}`); add("aide", m.non); }
  add("bulle", "Le jour.", "La nuit.");
  for (const q of ["lune", "terre"] as const) { add("consigne", ph.orbite[q]); add("reussite", ph.orbiteOui[q]); add("aide", ph.prendre[q]); }
  // les questions
  for (const q of QUESTIONS) {
    add("consigne", q.question); add("reussite", `Oui ! ${q.oui}`); add("aide", q.aide); add("bulle", `${Maj(q.bonne.nom)}.`);
    for (const [c, non] of q.leurres) { add("bulle", `${Maj(c.nom)}.`); add("erreur", `${non} ${ph.encore}`); }
  }
  // les planètes
  for (const a of [...PLANETES, PLUTON, SOLEIL]) {
    add("consigne", ph.toucher(a), ph.devinette(a)); add("reussite", ph.oui(a)); add("bulle", ph.bulle(a)); add("aide", a.ou, cherchee(a), a.fait, ph.cherche(a)); add("erreur", `${ph.ca(a)} ${ph.devinetteEncore(a)}`);
    add("visite", `${Maj(a.nom)}. ${a.fait}`);
  }
  for (const a of PLANETES) {
    add("erreur", ph.cetteBulle(a), `${ph.ca(a)} ${ph.plusLoin} ${ph.encore}`, `${ph.ca(a)} ${ph.dejaPlacee} ${ph.encore}`);
    add("aide", ph.vue(a)); add("etape", ph.etApres(a), ph.apres(a)); add("consigne", ph.manque(a.id)); add("reussite", ph.manqueOui(a.id));
  }
  add("consigne", ph.nommer);
  for (const g of Object.keys(GROUPES) as GroupeId[]) { add("consigne", ph.ranger[g]); add("reussite", ph.rangerOui[g]); }
  for (const id of Object.keys(ph.taille)) { add("consigne", ph.taille[id]); add("erreur", ph.tailleEncore[id]); add("aide", ph.tailleAides[id]); add("reussite", ph.tailleOui[id]); }
  // le voyage
  add("consigne", ph.voyage); add("etape", ph.ensuite); add("erreur", ph.plusTard);
  VOYAGE.forEach((v, i) => { add("aide", v.dit); add(i < VOYAGE.length - 1 ? "etape" : "reussite", i < VOYAGE.length - 1 ? ph.voyageApres(v.dit) : `Oui ! ${v.dit}`); });
  add("aide", ...Object.values(ph.nuances), ph.toucherTerre, ph.presque, ph.jusquAuBout, ph.lesDeux, ph.la, ph.bulleBrille, ph.carteBrille, ph.fleche, ph.uneDeMoins, ph.bas, ph.haut, ph.unCote, ph.grandRond, ph.phrase, ...ph.voyageAides);
  // les scènes du début et de la fin
  add("scene", VISITE.texte, VISITE.fin, VISITE.premiere, VISITE.encore, REBOURS.texte(5), REBOURS.texte(3), REBOURS.depart);
  for (let n = 1; n < NOMBRES.length; n++) add("scene", REBOURS.nombre(n), REBOURS.cherche(n));
  for (const [, t] of Object.values(GOMMETTES)) add("gommette", t);
  return out;
}

export const ESPACE_CSS = ESPACE_SCENE_CSS;
