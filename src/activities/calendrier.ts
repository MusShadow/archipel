// Île du Ciel — « Le calendrier de Nova » (livraison 6, lot 4). Six niveaux :
//   1 les moments de la journée ; 2 la journée dans l'ordre ; 3 les saisons ; 4 les sept jours ; 5 les douze mois ;
//   6 la date, sur la vraie page du mois.
// Dix-huit sortes d'exercices ; une carte touchée est toujours nommée, juste ou pas :
//   quand : « On prend son goûter. C'est quel moment ? » ; quoi : « C'est le soir. Que fait-on ? » ; ranger : des images, des
//   saisons, des jours, des mois à remettre dans l'ordre ; suite : ce qui vient juste après, ou juste avant ; bout : de trois
//   images, celle qui vient en premier, en dernier ; signe : un signe, et sa saison ; question : trois images (« Que mets-tu pour sortir ? ») ;
//   roue : la roue de l'année ; manque : le wagon, le mois qui manque ; demain : hier et demain, avec le vrai jour ; astre :
//   le jour de la planète Mars ; fete : le mois de Noël ; saison : la saison de juillet ; case, aujourdhui, lendemain, queljour, premier :
//   la page du mois.
// « Aujourd'hui » est toujours le vrai jour, lu sur l'horloge de l'iPad quand la question est posée. Avant la première question sur les jours, le train de
// la semaine passe ; à la fin de la partie, le grand arbre change de saison.
import type { Form, Rng } from "../core";
import { ACTION, ACTIONS, AUSSI_FAIT, AUSSI_VRAI, IDS_JOURS, IDS_MOIS, IDS_REPAS, IDS_SAISONS, JOUR, JOURS_ASTRES, MOIS, MOMENT, MOMENTS, MOMENTS_PREMIERS, QUESTIONS_SAISONS, SAISON, SAISONS, SAISONS_PREMIERS, SUITES, SUITES_PREMIERS, UN_MOIS, deMois, jourDaujourdhui, jourDu, pageDe, premierDu, proches, quantieme, saisonPourLarbre, suiteDe, voisin, type MomentId, type SaisonId } from "../calendrier";
import { calqueSVG, imgHTML } from "../design/dessins";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { emoji } from "../lexique";
import { nombreDeChoix, premiersPas } from "../parcours";
import { glow, h } from "../ui";
import { ARBRE, CALENDRIER_SCENE_CSS, TRAIN, annee, arbreDesSaisons, arbreSeul, carte, dessin, deuxCases, ditDe, htmlDe, nomDe, pageDuMois, roueDesSaisons, train, trainDesJours, type Groupe, type Roue } from "./calendrier_scene";
import { Maj, recouverte } from "./corps_scene";
import { rangement } from "./espace_scene";
import { ecarter, eclairer, etats, type Etat } from "./etats";

export type Kind = "quand" | "quoi" | "ranger" | "suite" | "bout" | "signe" | "question" | "roue" | "manque" | "demain" | "astre" | "fete" | "saison" | "case" | "aujourdhui" | "lendemain" | "queljour" | "premier";
export type Sens = "apres" | "avant";
export interface CalendrierItem extends Item {
  kind: Kind;
  /** ce qu'on cherche : un moment, une action, une saison, un jour, un mois, un numéro ; ou la suite à ranger */
  cible: string;
  groupe?: Groupe;
  /** les réponses proposées, dans l'ordre où elles sont posées */
  choix?: string[];
  /** ce d'où l'on part (suite, demain) ; la phrase du signe (signe) ; l'action montrée (quand) */
  depuis?: string;
  sens?: Sens;
  /** l'ordre à trouver (ranger) */
  ordre?: string[];
  /** le jour de la question (la date de l'iPad quand elle est posée) */
  jour?: number;
}

// ---------- Ce que dit Nova ----------
const juste = (s: Sens) => (s === "apres" ? "après" : "avant");
export const PHRASES_CALENDRIER = {
  // la journée
  quand: (a: string) => `${ACTION[a].dit} C'est quel moment de la journée ?`,
  quandOui: (a: string) => `Oui ! ${MOMENT[ACTION[a].moment].quand}, ${ACTION[a].suite}`,
  quoi: (m: string) => `C'est ${MOMENT[m].nom}. Que fait-on ?`,
  bout: { premier: "Regarde ces images. Laquelle vient en premier, dans la journée ?", dernier: "Regarde ces images. Laquelle vient en dernier, dans la journée ?" } as Record<string, string>,
  boutNon: { premier: "Ça, c'est pour plus tard.", dernier: "Ça, c'est plus tôt dans la journée." } as Record<string, string>,
  // juste après, juste avant
  suite: (g: Groupe, de: string, s: Sens) => {
    const quoi = { repas: "Quel repas", moments: "Quel moment de la journée", saisons: "Quelle saison", jours: "Quel jour", mois: "Quel mois", actions: "" }[g];
    return `${quoi} vient juste ${juste(s)} ${nomDe(g, de)} ?`;
  },
  suiteOui: (g: Groupe, de: string, s: Sens, a: string) => `Oui ! ${Maj(juste(s))} ${nomDe(g, de)}, c'est ${nomDe(g, a)}.`,
  ca: (g: Groupe, id: string) => (g === "actions" ? `${ACTION[id].dit}` : `Ça, c'est ${nomDe(g, id)}.`),
  // ranger
  ranger: { actions: "Range la journée, dans l'ordre. Que fait-on d'abord ?", repas: "Range les repas de la journée, dans l'ordre. Lequel vient d'abord ?" } as Record<string, string>,
  partirDe: (g: Groupe, id: string) => `Range ${g === "saisons" ? "les saisons" : g === "jours" ? "les jours" : "les mois"} dans l'ordre, en partant ${g !== "saisons" ? deMois(id) : id === "printemps" ? "du printemps" : `de ${SAISON[id].nom}`}.`,
  etApres: (g: Groupe, id: string) => `${ditDe(g, id)} Et après ?`,
  /** la question de l'étape, quand l'enfant la redemande */
  ensuite: { actions: "Que fait-on ensuite ?", repas: "Quel repas vient ensuite ?", saisons: "Quelle saison vient ensuite ?", jours: "Quel jour vient ensuite ?", mois: "Quel mois vient ensuite ?" } as Record<string, string>,
  rangerOui: { actions: "Oui ! La journée est dans l'ordre.", repas: "Oui ! Le petit-déjeuner, le déjeuner, le goûter, le dîner : quatre repas.", saisons: "Oui ! Les quatre saisons sont dans l'ordre.", jours: "Oui ! Les jours sont dans l'ordre.", mois: "Oui ! Les mois sont dans l'ordre." } as Record<string, string>,
  plusTard: "Ça, c'est pour plus tard.",
  // les saisons
  signe: (t: string) => `${t} C'est quelle saison ?`,
  saisonOui: (s: string) => `Oui ! C'est ${SAISON[s].nom}. ${SAISON[s].en}, ${SAISON[s].arbre}.`,
  roue: (s: string) => `Fais tourner la roue de l'année, jusqu'${s === "printemps" ? "au printemps" : `à ${SAISON[s].nom}`}.`,
  roueEncore: (s: string) => `Là, c'est ${SAISON[s].nom}. Fais encore tourner la roue.`,
  toucherRoue: "Pose ton doigt sur la roue, et fais-la tourner.",
  // les jours, les mois
  manque: (g: Groupe, id: string) => {
    const suite = g === "jours" ? IDS_JOURS : IDS_MOIS, i = suite.indexOf(id), quoi = g === "jours" ? "wagon" : "mois";
    const ou = i === 0 ? `Le premier ${quoi} manque.` : i === suite.length - 1 ? `Le dernier ${quoi} manque.` : `Un ${quoi} manque, entre ${suite[i - 1]} et ${suite[i + 1]}.`;
    return `${ou} ${g === "jours" ? "Quel jour est-ce ?" : "Lequel est-ce ?"}`;
  },
  aujourdhui: (j: string) => `Aujourd'hui, c'est ${j}.`,
  demain: { apres: "Et demain, ce sera quel jour ?", avant: "Et hier, c'était quel jour ?" } as Record<Sens, string>,
  demainOui: { apres: (j: string) => `Oui ! Demain, ce sera ${j}.`, avant: (j: string) => `Oui ! Hier, c'était ${j}.` } as Record<Sens, (j: string) => string>,
  astre: (j: string) => `Quel est le jour ${JOURS_ASTRES[j]} ? Écoute bien le début des mots.`,
  fete: (m: string) => `${UN_MOIS[m].fete} C'est en quel mois ?`,
  feteOui: (m: string) => `Oui ! C'est en ${m}.`,
  saison: (m: string) => `${Maj(m)}, c'est en quelle saison ?`,
  moisSaison: (m: string) => `Oui ! ${Maj(m)}, c'est ${UN_MOIS[m].saison === "printemps" ? "au printemps" : `en ${UN_MOIS[m].saison === "ete" ? "été" : UN_MOIS[m].saison}`}.`,
  // la date
  case: (n: number) => (n === 1 ? "Touche le premier jour du mois." : `Touche ${quantieme(n)}.`),
  numero: (n: number) => `C'est ${quantieme(n)}.`,
  cherche: (n: number) => `Cherche ${quantieme(n)}.`,
  nousSommes: (n: number) => `Aujourd'hui, nous sommes ${quantieme(n)}.`,
  caseDuJour: "Touche la case d'aujourd'hui.",
  caseOui: "Oui ! C'est aujourd'hui.",
  enMois: (m: string) => `Nous sommes en ${m}.`,
  lendemain: { apres: "Touche la case de demain.", avant: "Touche la case d'hier." } as Record<Sens, string>,
  lendemainOui: { apres: "Oui ! C'est demain.", avant: "Oui ! C'était hier." } as Record<Sens, string>,
  queljour: (n: number) => `Regarde ${quantieme(n)}.`,
  queljourFin: "C'est quel jour de la semaine ?",
  queljourOui: (j: string) => `Oui ! C'est un ${j}.`,
  premier: (j: string) => `Touche le premier ${j} du mois.`,
  premierOui: (j: string) => `Oui ! C'est le premier ${j} du mois.`,
  unJour: (j: string) => `Ça, c'est un ${j}.`,
  pasPremier: (j: string) => `C'est bien un ${j}, mais ce n'est pas le premier.`,
  // les aides
  encore: "Cherche encore.",
  chercheCa: (g: Groupe, id: string) => `Cherche ${nomDe(g, id)}.`,
  comptine: { jours: "Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.", mois: "Janvier, février, mars, avril, mai, juin, juillet, août, septembre, octobre, novembre, décembre.", saisons: "L'hiver, le printemps, l'été, l'automne ; et après l'automne, c'est encore l'hiver.", moments: "Le matin, midi, l'après-midi, le soir, la nuit.", repas: "Le petit-déjeuner, le déjeuner, le goûter, le dîner.", actions: "Le matin, midi, l'après-midi, le soir, la nuit." } as Record<string, string>,
  regardeCiel: "Regarde le ciel, sur les images : où est le Soleil ?",
  regardeSaisons: "Regarde les images : la neige, les fleurs, le grand soleil, ou les feuilles qui tombent.",
  regardeDeux: "Regarde les images : la neige, ou le grand soleil.",
  demainAide: { apres: "Demain, c'est le jour qui vient juste après.", avant: "Hier, c'est le jour qui vient juste avant." } as Record<Sens, string>,
  colonne: "Monte tout droit avec ton doigt, jusqu'en haut : c'est écrit.",
  colonneDe: (j: string) => `Cherche la colonne du ${j}.`,
  caseApres: { apres: "C'est la case juste après.", avant: "C'est la case juste avant." } as Record<Sens, string>,
  range: "Les numéros se suivent, comme quand on lit : de gauche à droite, puis la ligne du dessous.",
  ecoute: "Écoute bien le début du mot.",
  uneDeMoins: "Il y a une réponse de moins. Regarde bien les autres.",
  carteBrille: "C'est l'image qui brille.", la: "C'est là que ça brille.", fleche: "Touche la flèche qui brille.",
};
const ph = PHRASES_CALENDRIER;

// ---------- Exercices ----------
const COMPETENCE: Record<number, string> = { 1: "TEMPS.MOMENTS", 2: "TEMPS.JOURNEE", 3: "TEMPS.SAISONS", 4: "TEMPS.SEMAINE", 5: "TEMPS.MOIS", 6: "TEMPS.DATE" };
const DIFFICULTE: Record<number, number> = { 1: -0.6, 2: -0.1, 3: 0.2, 4: 0.6, 5: 1.0, 6: 1.4 };
const base = (n: number, level: number, form: Form, guess: number, plus = 0) => ({ level, skill: COMPETENCE[n], difficulty: Math.round((DIFFICULTE[n] + plus) * 100) / 100, form, guess });
const NIVEAU_GROUPE: Record<Groupe, number> = { actions: 2, repas: 2, moments: 2, saisons: 3, jours: 4, mois: 5 };
const SUITE_DE: Record<Groupe, readonly string[]> = { actions: [], repas: IDS_REPAS, moments: MOMENTS.map((m) => m.id), saisons: IDS_SAISONS, jours: IDS_JOURS, mois: IDS_MOIS };
/** Les repas et les moments ne tournent pas en rond : rien avant le matin, rien après la nuit. */
const EN_ROND = new Set<Groupe>(["saisons", "jours", "mois"]);

/** Des réponses : la bonne, et des autres prises dans la liste. */
function choisir(ctx: Ctx, r: Rng, skill: string, bon: string, autres: readonly string[], n = 3): string[] {
  const k = nombreDeChoix(ctx.profile, skill, n);
  return r.shuffle([bon, ...autres.filter((x) => x !== bon).slice(0, k - 1)]);
}
const melanger = (ordre: readonly string[], r: Rng) => { for (let i = 0; i < 20; i++) { const m = r.shuffle(ordre); if (m.some((x, k) => x !== ordre[k])) return m; } return [...ordre].reverse(); };

function quandItem(a: string, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const bon = ACTION[a].moment, autres = r.shuffle((premiersPas(ctx.profile) ? MOMENTS_PREMIERS : MOMENTS.map((m) => m.id)).filter((x) => x !== bon && !AUSSI_VRAI[a]?.includes(x)));
  const choix = choisir(ctx, r, COMPETENCE[1], bon, autres);
  return { ...base(1, level, "image", 1 / choix.length), kind: "quand", groupe: "moments", cible: bon, depuis: a, choix, prompt: ph.quand(a) };
}
function quoiItem(m: string, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const bon = r.pick(ACTIONS.filter((a) => a.moment === m)).id, permis: MomentId[] = premiersPas(ctx.profile) ? MOMENTS_PREMIERS : MOMENTS.map((x) => x.id);
  // les actions d'un autre moment, sauf celles qui se défendraient aussi : jamais deux réponses justes
  const autres = r.shuffle(ACTIONS.filter((a) => a.moment !== m && permis.includes(a.moment) && !AUSSI_FAIT[m as MomentId].includes(a.id)).map((a) => a.id));
  const choix = choisir(ctx, r, COMPETENCE[1], bon, autres);
  return { ...base(1, level, "image", 1 / choix.length, 0.1), kind: "quoi", groupe: "actions", cible: bon, depuis: m, choix, prompt: ph.quoi(m) };
}
function rangerItem(g: Groupe, quoi: string, level: number, r: Rng): CalendrierItem {
  // la journée : une suite toute faite ; les saisons, les jours, les mois : quatre qui se suivent, à partir de celui qu'on dit
  const fait = g === "actions" || g === "repas", ordre = fait ? suiteDe(quoi) : [0, 1, 2, 3].map((i) => voisin(SUITE_DE[g], quoi, i));
  return { ...base(NIVEAU_GROUPE[g], level, "recit", 0.04, 0.3), kind: "ranger", groupe: g, cible: quoi, ordre, choix: melanger(ordre, r), prompt: fait ? ph.ranger[g] : ph.partirDe(g, quoi) };
}
function suiteItem(g: Groupe, de: string, s: Sens, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const suite = SUITE_DE[g], bon = voisin(suite, de, s === "apres" ? 1 : -1), n = NIVEAU_GROUPE[g];
  // le voisin de l'autre côté est toujours là : c'est lui qu'on confond
  const autre = voisin(suite, de, s === "apres" ? -1 : 1), autres = [...(autre !== bon ? [autre] : []), ...proches(suite, bon, r, suite.length, [de, autre])];
  const choix = choisir(ctx, r, COMPETENCE[n], bon, autres.filter((x) => x !== de));
  return { ...base(n, level, "symbole", 1 / choix.length, 0.1), kind: "suite", groupe: g, cible: bon, depuis: de, sens: s, choix, prompt: ph.suite(g, de, s) };
}
function boutItem(b: "premier" | "dernier", suite: string, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const s = suiteDe(suite), trois = [s[0], ...r.shuffle(s.slice(1, -1)).slice(0, 1), s[s.length - 1]], bon = b === "premier" ? s[0] : s[s.length - 1];
  const choix = choisir(ctx, r, COMPETENCE[2], bon, b === "premier" ? [trois[2], trois[1]] : [trois[0], trois[1]]);
  return { ...base(2, level, "image", 1 / choix.length, -0.2), kind: "bout", groupe: "actions", cible: bon, depuis: suite, sens: b === "premier" ? "avant" : "apres", choix, prompt: ph.bout[b] };
}
function signeItem(s: string, i: number, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const permis = premiersPas(ctx.profile) ? SAISONS_PREMIERS : IDS_SAISONS, choix = choisir(ctx, r, COMPETENCE[3], s, r.shuffle(permis.filter((x) => x !== s)), 4);
  return { ...base(3, level, "image", 1 / choix.length), kind: "signe", groupe: "saisons", cible: s, depuis: SAISON[s].signes[i], choix, prompt: ph.signe(SAISON[s].signes[i]) };
}
function questionItem(id: string, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const q = QUESTIONS_SAISONS.find((x) => x.id === id)!, choix = choisir(ctx, r, COMPETENCE[3], q.bonne.id, r.shuffle(q.leurres.map(([c]) => c.id)));
  return { ...base(3, level, "image", 1 / choix.length, -0.2), kind: "question", cible: id, choix, prompt: q.question };
}
const roueItem = (s: string, level: number, r: Rng): CalendrierItem => ({ ...base(3, level, "manipulation", 0.3), kind: "roue", groupe: "saisons", cible: s, depuis: voisin(IDS_SAISONS, s, r.pick([1, 2, 3])), prompt: ph.roue(s) });
function manqueItem(g: Groupe, id: string, level: number, r: Rng): CalendrierItem {
  const suite = SUITE_DE[g], i = suite.indexOf(id), vus = [suite[i - 1], suite[i + 1]].filter(Boolean);
  return { ...base(NIVEAU_GROUPE[g], level, "symbole", 1 / 3), kind: "manque", groupe: g, cible: id, choix: r.shuffle([id, ...proches(suite, id, r, 2, vus)]), prompt: ph.manque(g, id) };
}
function demainItem(s: Sens, level: number, r: Rng, jour: number): CalendrierItem {
  const auj = jourDaujourdhui(jour), bon = voisin(IDS_JOURS, auj, s === "apres" ? 1 : -1), autre = voisin(IDS_JOURS, auj, s === "apres" ? -1 : 1);
  return { ...base(4, level, "symbole", 1 / 3, 0.1), kind: "demain", groupe: "jours", cible: bon, depuis: auj, sens: s, jour, choix: r.shuffle([bon, autre, proches(IDS_JOURS, bon, r, 1, [auj, autre])[0]]), prompt: `${ph.aujourdhui(auj)} ${ph.demain[s]}` };
}
const astreItem = (j: string, level: number, r: Rng): CalendrierItem => ({ ...base(4, level, "symbole", 1 / 3, 0.2), kind: "astre", groupe: "jours", cible: j, choix: r.shuffle([j, ...r.shuffle(Object.keys(JOURS_ASTRES).filter((x) => x !== j)).slice(0, 2)]), prompt: ph.astre(j) });
function feteItem(m: string, level: number, r: Rng): CalendrierItem {
  // des leurres d'une autre saison : « les feuilles tombent » se défend aussi pour octobre
  const i = IDS_MOIS.indexOf(m), loin = IDS_MOIS.filter((_, k) => { const d = Math.abs(k - i); return Math.min(d, 12 - d) >= 3; });
  return { ...base(5, level, "symbole", 1 / 3), kind: "fete", groupe: "mois", cible: m, choix: r.shuffle([m, ...r.shuffle(loin).slice(0, 2)]), prompt: ph.fete(m) };
}
const saisonItem = (m: string, level: number, r: Rng): CalendrierItem => ({ ...base(5, level, "symbole", 1 / 4, 0.1), kind: "saison", groupe: "saisons", cible: UN_MOIS[m].saison!, depuis: m, choix: r.shuffle(IDS_SAISONS), prompt: ph.saison(m) });
const caseItem = (n: number, level: number, jour: number): CalendrierItem => ({ ...base(6, level, "symbole", 0.05, -0.3), kind: "case", cible: String(n), jour, prompt: ph.case(n) });
const aujourdhuiItem = (level: number, jour: number): CalendrierItem => { const n = pageDe(jour).aujourdhui; return { ...base(6, level, "symbole", 0.05, -0.3), kind: "aujourdhui", cible: String(n), jour, prompt: `${ph.nousSommes(n)} ${ph.caseDuJour}` }; };
function lendemainItem(s: Sens, level: number, jour: number): CalendrierItem {
  const p = pageDe(jour), possible = (x: Sens) => (x === "apres" ? p.aujourdhui < p.jours : p.aujourdhui > 1), sens = possible(s) ? s : s === "apres" ? "avant" : "apres";
  return { ...base(6, level, "symbole", 0.1), kind: "lendemain", cible: String(p.aujourdhui + (sens === "apres" ? 1 : -1)), sens, jour, prompt: `${ph.nousSommes(p.aujourdhui)} ${ph.lendemain[sens]}` };
}
function queljourItem(n: number, level: number, r: Rng, jour: number): CalendrierItem {
  const j = jourDu(pageDe(jour), n);
  return { ...base(6, level, "symbole", 1 / 3, 0.1), kind: "queljour", groupe: "jours", cible: j, depuis: String(n), jour, choix: r.shuffle([j, ...proches(IDS_JOURS, j, r, 2)]), prompt: `${ph.queljour(n)} ${ph.queljourFin}` };
}
const premierItem = (j: string, level: number, jour: number): CalendrierItem => ({ ...base(6, level, "symbole", 0.05, 0.2), kind: "premier", cible: String(premierDu(pageDe(jour), j)), depuis: j, jour, prompt: ph.premier(j) });

/** Le moment présent, à chaque question : une partie laissée ouverte le soir se reprend le lendemain matin. Les tests peuvent
 *  le fixer (__archipelTest.maintenant). */
const maintenant = () => (globalThis as { __archipelTest?: { maintenant?: number } }).__archipelTest?.maintenant ?? Date.now();

function tirer(level: number, r: Rng, ctx: Ctx): CalendrierItem {
  // une révision d'un niveau d'avant, une fois sur six
  const n = level > 1 && r.next() < 1 / 6 ? r.int(1, level - 1) : level, x = r.next(), jour = maintenant(), petit = premiersPas(ctx.profile);
  const sens: Sens = r.next() < 0.62 ? "apres" : "avant";
  if (n === 1) {
    const permis: MomentId[] = petit ? MOMENTS_PREMIERS : MOMENTS.map((m) => m.id);
    return x < 0.58 ? quandItem(r.pick(ACTIONS.filter((a) => permis.includes(a.moment))).id, level, r, ctx) : quoiItem(r.pick(permis), level, r, ctx);
  }
  if (n === 2) {
    const suites = Object.keys(petit ? SUITES_PREMIERS : SUITES);
    if (petit) return x < 0.5 ? rangerItem("actions", r.pick(suites), level, r) : boutItem(r.next() < 0.5 ? "premier" : "dernier", r.pick(suites), level, r, ctx);
    if (x < 0.4) { const s = r.pick(suites); return rangerItem(s === "repas" ? "repas" : "actions", s, level, r); }
    if (x < 0.62) return boutItem(r.next() < 0.5 ? "premier" : "dernier", r.pick(suites), level, r, ctx);
    const g: Groupe = r.next() < 0.5 ? "repas" : "moments", suite = SUITE_DE[g];
    return suiteItem(g, r.pick(sens === "apres" ? suite.slice(0, -1) : suite.slice(1)), sens, level, r, ctx);
  }
  if (n === 3) {
    if (petit) { const s = r.pick(SAISONS_PREMIERS); return x < 0.5 ? signeItem(s, r.int(0, 2), level, r, ctx) : x < 0.75 ? questionItem(s === "ete" ? "ete-habits" : r.pick(["hiver-habits", "hiver-neige"]), level, r, ctx) : roueItem(s, level, r); }
    if (x < 0.3) return signeItem(r.pick(IDS_SAISONS), r.int(0, 2), level, r, ctx);
    if (x < 0.52) return questionItem(r.pick(QUESTIONS_SAISONS).id, level, r, ctx);
    if (x < 0.72) return roueItem(r.pick(IDS_SAISONS), level, r);
    return x < 0.88 ? suiteItem("saisons", r.pick(IDS_SAISONS), sens, level, r, ctx) : rangerItem("saisons", r.pick(IDS_SAISONS), level, r);
  }
  if (n === 4) {
    if (x < 0.24) return manqueItem("jours", r.pick(IDS_JOURS), level, r);
    if (x < 0.5) return suiteItem("jours", r.pick(IDS_JOURS), sens, level, r, ctx);
    return x < 0.7 ? demainItem(sens, level, r, jour) : x < 0.85 ? rangerItem("jours", r.pick(IDS_JOURS), level, r) : astreItem(r.pick(Object.keys(JOURS_ASTRES)), level, r);
  }
  if (n === 5) {
    if (x < 0.32) return feteItem(r.pick(IDS_MOIS), level, r);
    if (x < 0.54) return suiteItem("mois", r.pick(IDS_MOIS), sens, level, r, ctx);
    return x < 0.7 ? manqueItem("mois", r.pick(IDS_MOIS), level, r) : x < 0.86 ? saisonItem(r.pick(MOIS.filter((m) => m.saison)).id, level, r) : rangerItem("mois", r.pick(IDS_MOIS), level, r);
  }
  const p = pageDe(jour);
  if (x < 0.24) return caseItem(r.int(1, p.jours), level, jour);
  if (x < 0.36) return aujourdhuiItem(level, jour);
  return x < 0.52 ? lendemainItem(sens, level, jour) : x < 0.78 ? queljourItem(r.int(1, p.jours), level, r, jour) : premierItem(r.pick(IDS_JOURS), level, jour);
}

// ---------- Les scènes ----------
interface EtatCalendrier extends Etat { rang?: () => number; roue?: Roue; cases?: () => HTMLElement[]; montrer?: (n: number, cls?: string) => void }
const E = etats<EtatCalendrier>();
const colonne = (...els: (Node | null)[]) => h("div", { class: "ca-colonne" }, ...els);
const enfants = (row: Element) => () => Array.from(row.children) as HTMLElement[];

/** Des cartes à choisir, sous un modèle (l'action, le ciel, le train, l'année, la page du mois). */
function rendreCartes(item: CalendrierItem, view: View) {
  const g = item.groupe!, nu = item.kind === "astre" || item.kind === "fete";
  let apres: (() => void) | undefined, m: Element | null = null;
  const row = h("div", { class: "choices" }, ...item.choix!.map((id) => carte(g, id, (x, b) => {
    if (x === item.cible) { apres?.(); view.answer(true, b); return; }
    const non = nonDe(item, x);
    E.rater(view, b, `${non} ${ph.encore}`, non);
  }, nu)));
  if (item.kind === "quand") m = h("div", { class: "ca-modele ca-emoji", role: "img", "aria-label": ACTION[item.depuis!].dit, html: emoji(ACTION[item.depuis!].image) });
  if (item.kind === "quoi") m = h("div", { class: "ca-modele", role: "img", "aria-label": Maj(MOMENT[item.depuis!].nom), html: imgHTML(`temps/ciel-${item.depuis}`) });
  if (g === "jours" && item.kind === "manque") { const t = train({ bande: true, manque: item.cible }); m = t.el; apres = () => t.remplir(item.cible); }
  if (item.kind === "suite") { const c = deuxCases(g, item.depuis!, item.sens!); m = c; apres = () => c.remplir!(item.cible); }
  if (item.kind === "demain") m = train({ bande: true, aujourdhui: item.depuis }).el; // le wagon du jour est marqué : demain, c'est le suivant
  if (g === "mois" && item.kind === "manque") { const a = annee(item.cible); m = a; apres = a.remplir; }
  if (item.kind === "queljour") {
    const p = pageDuMois(pageDe(item.jour!), { vise: Number(item.depuis) });
    apres = () => p.el.querySelector(`[data-jour="${item.cible}"]`)?.classList.add("vise");
    E.poser(view, { cartes: enfants(row) }, h("div", { class: "ca-colonne ca-cote ca-lecture" }, p.el, row));
    return;
  }
  E.poser(view, { cartes: enfants(row) }, colonne(m, row));
}
/** Ce que dit Nova d'une mauvaise carte : ce que c'est, ou quand on le fait. */
function nonDe(item: CalendrierItem, id: string): string {
  if (item.kind === "quoi") return `${MOMENT[ACTION[id].moment].quand}, ${ACTION[id].suite}`;
  if (item.kind === "bout") return `${ACTION[id].dit} ${ph.boutNon[item.sens === "avant" ? "premier" : "dernier"]}`;
  return ph.ca(item.groupe!, id);
}
function rendreQuestion(item: CalendrierItem, view: View) {
  const q = QUESTIONS_SAISONS.find((x) => x.id === item.cible)!;
  const row = h("div", { class: "choices" }, ...item.choix!.map((id) => {
    const leurre = q.leurres.find(([c]) => c.id === id), c = leurre?.[0] ?? q.bonne;
    const b = h("button", { type: "button", class: "card pickcard ca-carte ca-de-actions", "data-t": id, "data-say": `${Maj(c.nom)}.`, "aria-label": Maj(c.nom), html: dessin(c.image) });
    b.addEventListener("click", () => (leurre ? E.rater(view, b, `${leurre[1]} ${ph.encore}`, leurre[1]) : view.answer(true, b)));
    return b;
  }));
  // le grand arbre seul : la scène de la saison montrerait la réponse (le bonhomme de neige, les tulipes, les feuilles par terre)
  E.poser(view, { cartes: enfants(row) }, colonne(h("div", { class: "ca-modele ca-saison", role: "img", "aria-label": Maj(SAISON[q.saison].nom), html: arbreSeul(q.saison) }), row));
}
/** Mettre dans l'ordre : chaque image posée est une étape. */
function rendreRanger(item: CalendrierItem, view: View) {
  const g = item.groupe!, ordre = item.ordre!;
  let rang = 0, occupe = false;
  const r = rangement({
    ordre, cartes: item.choix!, genre: g === "actions" ? "journee" : g, html: (id) => htmlDe(g, id), nom: (id) => ditDe(g, id).replace(/\.$/, ""),
    choisir: (id, b) => {
      if (occupe || rang >= ordre.length) return;
      if (id !== ordre[rang]) { const non = g === "actions" || g === "repas" ? `${ditDe(g, id)} ${ph.plusTard}` : ph.ca(g, id); E.rater(view, b, `${non} ${ph.encore}`, non); return; }
      rang++; occupe = true;
      b.style.pointerEvents = "none"; // rangée : l'oreille ne la relit plus
      const dernier = rang === ordre.length;
      if (!dernier) void view.say(ph.etApres(g, id));
      void r.poser(id).then(() => { if (!r.el.isConnected) return; if (dernier) view.answer(true, r.el.querySelector(".es-cases")!); else { occupe = false; view.etape?.(ph.ensuite[g]); } });
    },
  });
  // Nova lit les cartes, comme des réponses
  r.cartes().forEach((b) => { b.dataset.say = ditDe(g, b.dataset.t!); });
  E.poser(view, { cartes: r.cartes, rang: () => Math.min(rang, ordre.length - 1), question: () => (rang ? ph.ensuite[g] : item.prompt) }, r.el);
}
function rendreRoue(item: CalendrierItem, view: View) {
  let fini = false;
  const s = roueDesSaisons(item.depuis as SaisonId, {
    // rien n'est compté faux : l'enfant tourne en plusieurs fois
    leve: (x) => { if (fini) return; if (x === item.cible) { fini = true; s.figer(); view.answer(true, s.el); } else void view.say(ph.roueEncore(x)); },
    appui: () => { if (!fini) void view.say(ph.toucherRoue); },
  });
  E.poser(view, { roue: s }, h("div", { class: "es-cadre" }, s.el));
}
/** Une case de la page du mois à toucher. */
function rendrePage(item: CalendrierItem, view: View) {
  const p = pageDe(item.jour!), bon = Number(item.cible);
  let fini = false;
  const c = pageDuMois(p, {
    // « demain » : la case d'aujourd'hui est marquée, on part d'elle
    vise: item.kind === "lendemain" ? p.aujourdhui : undefined,
    toucher: (n, b) => {
      if (fini) return;
      if (n === bon) { fini = true; c.montrer(n, "bon"); view.answer(true, b); return; }
      if (item.kind === "premier") { const j = jourDu(p, n), non = j === item.depuis ? ph.pasPremier(j) : ph.unJour(j); E.rater(view, b, `${non} ${ph.encore}`, non); return; }
      const non = ph.numero(n);
      E.rater(view, b, `${non} ${item.kind === "lendemain" ? ph.encore : ph.cherche(bon)}`, non);
    },
  });
  E.poser(view, { cases: c.cases, montrer: c.montrer }, c.el);
}

// Les quatre aides de Plume : la question redite, où regarder (ou la suite, récitée), une réponse de moins, puis la réponse
// qui brille.
function aider(item: CalendrierItem, step: number, etat?: EtatCalendrier): string {
  if (step === 1) return etat?.question?.() ?? item.prompt;
  const cartes = etat?.cartes?.() ?? [], g = item.groupe;
  const moins = (sinon: string) => (ecarter(cartes, item.cible) ? ph.uneDeMoins : sinon);
  const brille = (id = item.cible) => { eclairer(cartes, id); return ph.carteBrille; };
  switch (item.kind) {
    case "quand": return step === 2 ? ph.regardeCiel : step === 3 ? moins(ph.regardeCiel) : brille();
    case "quoi": return step === 2 ? MOMENT[item.depuis!].fait : step === 3 ? moins(ph.quoi(item.depuis!)) : brille();
    case "bout": return step === 2 ? ph.comptine.actions : step === 3 ? moins(ph.comptine.actions) : brille();
    case "signe": {
      const regarde = item.choix!.every((s) => (SAISONS_PREMIERS as string[]).includes(s)) ? ph.regardeDeux : ph.regardeSaisons;
      return step === 2 ? regarde : step === 3 ? moins(regarde) : brille();
    }
    case "question": {
      const q = QUESTIONS_SAISONS.find((x) => x.id === item.cible)!;
      if (step === 2) return `${SAISON[q.saison].signes[0]}`;
      if (step === 3) return ecarter(cartes, q.bonne.id) ? ph.uneDeMoins : SAISON[q.saison].signes[0];
      return brille(q.bonne.id);
    }
    case "roue": {
      if (step === 2) return ph.toucherRoue;
      if (step === 3) return ph.comptine.saisons;
      etat?.roue?.el.querySelectorAll<SVGGElement>(".es-fleche").forEach((f) => glow(f, f.getAttribute("aria-label")!.endsWith("d'après")));
      return ph.fleche;
    }
    case "suite": case "manque": return step === 2 ? ph.comptine[g!] : step === 3 ? moins(ph.chercheCa(g!, item.cible)) : brille();
    case "demain": return step === 2 ? ph.demainAide[item.sens!] : step === 3 ? ph.comptine.jours : brille();
    case "astre": return step === 2 ? ph.ecoute : step === 3 ? moins(ph.ecoute) : brille();
    case "fete": return step === 2 ? ph.comptine.mois : step === 3 ? moins(ph.chercheCa("mois", item.cible)) : brille();
    case "saison": return step === 2 ? UN_MOIS[item.depuis!].fete : step === 3 ? moins(ph.comptine.saisons) : brille();
    case "ranger": {
      const id = item.ordre![etat?.rang?.() ?? 0];
      return step === 2 ? ph.comptine[g!] : step === 3 ? (g === "actions" ? ACTION[id].dit : ph.chercheCa(g!, id)) : brille(id);
    }
    case "queljour": return step === 2 ? ph.colonne : step === 3 ? moins(ph.colonne) : brille();
  }
  // la page du mois, à toucher
  const n = Number(item.cible);
  if (step === 4) { const c = etat?.cases?.()[n - 1]; if (c) glow(c); return ph.la; }
  if (item.kind === "premier") return step === 2 ? ph.colonneDe(item.depuis!) : ph.cherche(n);
  if (item.kind === "lendemain") return step === 2 ? ph.caseApres[item.sens!] : ph.cherche(n);
  return step === 2 ? ph.range : ph.cherche(n);
}

const GOMMETTES: Record<string, [string, string]> = {
  "TEMPS.MOMENTS": ["ciel-matin", "Celle-ci, c'est parce que tu connais les moments de la journée."],
  "TEMPS.JOURNEE": ["ciel-soir", "Celle-ci, c'est parce que tu sais raconter la journée dans l'ordre."],
  "TEMPS.SAISONS": ["saison-automne", "Celle-ci, c'est parce que tu connais les saisons."],
  "TEMPS.SEMAINE": ["wagon-jeudi", "Celle-ci, c'est parce que tu connais les jours de la semaine."],
  "TEMPS.MOIS": ["saison-ete", "Celle-ci, c'est parce que tu connais les mois de l'année."],
  "TEMPS.DATE": ["saison-hiver", "Celle-ci, c'est parce que tu sais lire la date sur le calendrier."],
};
const passes = new WeakSet<Ctx>(); // les parties où le train est déjà passé

export const calendrier: ActivityModule<CalendrierItem> = {
  id: "calendrier", title: "Le calendrier de Nova", court: "Le calendrier", domain: "ciel", island: "ciel", host: "nova",
  maxLevel: 6, items: 6,
  skills: Object.values(COMPETENCE),
  card: `<span style="display:block;width:1em;height:1em">${imgHTML("temps/saison-automne", "", "display:block;width:100%;height:100%;object-fit:contain")}</span>`,
  pitch: "Le calendrier, avec Nova, pour connaître les moments de la journée, les jours, les mois et les saisons.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.groupe ?? ""}:${it.cible}:${it.kind === "quoi" ? it.depuis : it.kind === "roue" || it.kind === "case" ? "" : it.depuis ?? ""}`,

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.calendrier = [{ kind: "manque", groupe: "jours", cible: "mardi" }]).
    const voulu = (globalThis as { __archipelTest?: { calendrier?: Impose[] } }).__archipelTest?.calendrier?.shift();
    return voulu ? impose(voulu, level, r, ctx) : tirer(level, r, ctx);
  },

  render(item, view) {
    switch (item.kind) {
      case "question": return rendreQuestion(item, view);
      case "ranger": return rendreRanger(item, view);
      case "roue": return rendreRoue(item, view);
      case "case": case "aujourdhui": case "lendemain": case "premier": return rendrePage(item, view);
      default: rendreCartes(item, view);
    }
  },

  hint(item, step, view) { return E.aide(view, aider(item, step, E.de(view))); },

  success(item) {
    const c = item.cible;
    switch (item.kind) {
      case "quand": return ph.quandOui(item.depuis!);
      case "quoi": return ph.quandOui(c);
      case "bout": return `Oui ! ${ACTION[c].dit}`;
      case "suite": return ph.suiteOui(item.groupe!, item.depuis!, item.sens!, c);
      case "ranger": return ph.rangerOui[item.groupe!];
      case "signe": case "roue": return ph.saisonOui(c);
      case "question": return `Oui ! ${QUESTIONS_SAISONS.find((q) => q.id === c)!.oui}`;
      case "manque": return item.groupe === "jours" ? `Oui ! ${JOUR[c].pourquoi}` : `Oui ! C'est ${c}.`;
      case "demain": return ph.demainOui[item.sens!](c);
      case "astre": return `Oui ! ${JOUR[c].pourquoi}`;
      case "fete": return ph.feteOui(c);
      case "saison": return ph.moisSaison(item.depuis!);
      case "case": return `Oui ! ${ph.numero(Number(c))}`;
      case "aujourdhui": { const p = pageDe(item.jour!); return `${ph.caseOui} ${ph.aujourdhui(jourDu(p, p.aujourdhui))} ${ph.enMois(MOIS[p.mois].id)}`; }
      case "lendemain": return `${ph.lendemainOui[item.sens!]} ${ph.numero(Number(c))}`;
      case "queljour": return ph.queljourOui(c);
      case "premier": return ph.premierOui(item.depuis!);
    }
  },
  feteDiscrete: (item) => item.kind === "roue",

  // le train de la semaine, juste avant la première question sur les jours, même en pleine partie ; il revient à la partie
  // d'après si l'enfant n'a pas encore répondu à quatre questions
  avant(item, ctx, dire) {
    if (item.skill !== "TEMPS.SEMAINE" || (ctx.profile.skills?.["TEMPS.SEMAINE"]?.n ?? 0) >= 4 || passes.has(ctx)) return null;
    passes.add(ctx);
    return trainDesJours(dire);
  },
  cloture: (_ctx, dire) => arbreDesSaisons(saisonPourLarbre(maintenant()), dire, recouverte),

  sticker(summary) {
    const last = summary.last as CalendrierItem | null, [ref, reason] = GOMMETTES[last?.skill ?? "TEMPS.MOMENTS"] ?? GOMMETTES["TEMPS.MOMENTS"];
    return { kind: "calendrier", ref, reason, svg: calendrierStickerSVG(ref) };
  },

  tip(item) {
    switch (item.kind) {
      case "quand": case "quoi": return "pendant la journée, demandez-lui : « On est le matin, ou l'après-midi ? »";
      case "bout": return "le soir, racontez ensemble la journée, dans l'ordre : d'abord, ensuite, après, à la fin.";
      case "suite": case "manque": return item.groupe === "mois" ? "dites les mois ensemble, en partant de son mois d'anniversaire." : item.groupe === "jours" ? "dites les jours ensemble, en frappant dans vos mains." : item.groupe === "saisons" ? "quelle saison vient après celle-ci ? Que ferez-vous à ce moment-là ?" : "chaque famille a ses horaires : ce qui compte, c'est l'ordre.";
      case "ranger": return item.groupe === "mois" || item.groupe === "jours" || item.groupe === "saisons" ? "accrochez une frise au mur, avec les jours ou les mois, et lisez-la ensemble." : "demandez-lui de raconter sa journée d'hier, dans l'ordre.";
      case "signe": case "question": case "roue": return "ces saisons sont celles de la France métropolitaine ; ailleurs, elles sont différentes : parlez-en si vous venez d'ailleurs.";
      case "demain": return "chaque matin, dites ensemble quel jour on est, puis quel jour on sera demain.";
      case "astre": return "en français, cinq jours portent encore le nom d'un astre : lundi, la Lune ; mardi, Mars ; mercredi, Mercure ; jeudi, Jupiter ; vendredi, Vénus.";
      case "fete": return "ajoutez vos dates à vous : les anniversaires, les fêtes de votre famille.";
      case "saison": return "chaque saison dure trois mois environ ; elle change vers le vingt et un du mois.";
      default: return "accrochez un calendrier à sa hauteur, et cochez un jour chaque matin.";
    }
  },
};

interface Impose { kind: Kind; cible: string; groupe?: Groupe; depuis?: string; sens?: Sens }
function impose(v: Impose, level: number, r: Rng, ctx: Ctx): CalendrierItem {
  const jour = maintenant(), g = v.groupe ?? "jours", s = v.sens ?? "apres";
  switch (v.kind) {
    case "quand": return quandItem(v.cible, level, r, ctx);
    case "quoi": return quoiItem(v.cible, level, r, ctx);
    case "ranger": return rangerItem(g, v.cible, level, r);
    case "suite": return suiteItem(g, v.depuis ?? v.cible, s, level, r, ctx);
    case "bout": return boutItem(v.cible as "premier", v.depuis ?? "ecole", level, r, ctx);
    case "signe": return signeItem(v.cible, 0, level, r, ctx);
    case "question": return questionItem(v.cible, level, r, ctx);
    case "roue": return { ...roueItem(v.cible, level, r), ...(v.depuis ? { depuis: v.depuis } : {}) };
    case "manque": return manqueItem(g, v.cible, level, r);
    case "demain": return demainItem(s, level, r, jour);
    case "astre": return astreItem(v.cible, level, r);
    case "fete": return feteItem(v.cible, level, r);
    case "saison": return saisonItem(v.cible, level, r);
    case "case": return caseItem(Number(v.cible), level, jour);
    case "aujourdhui": return aujourdhuiItem(level, jour);
    case "lendemain": return lendemainItem(s, level, jour);
    case "queljour": return queljourItem(Number(v.cible), level, r, jour);
    case "premier": return premierItem(v.cible, level, jour);
  }
}

/** La gommette : un ciel, une saison ou un wagon, dans son rond. */
let ronds = 0;
export function calendrierStickerSVG(ref = "saison-automne"): string {
  const id = `ca-rond-${++ronds}`, im = ref.startsWith("ciel") ? calqueSVG(`temps/${ref}`, -5, 5, 0.2) : ref.startsWith("wagon") ? calqueSVG(`temps/${ref}`, 5, 9, 0.3) : calqueSVG(`temps/${ref}`, 0, 1, 0.22);
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><defs><clipPath id="${id}"><circle cx="35" cy="35" r="29.5"/></clipPath></defs><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="29.5" fill="#DDEBFA"/><g clip-path="url(#${id})">${im}</g></svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, ...textes: (string | undefined)[]) => { for (const text of textes) if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `calendrier:${fam}`, text }); } };
  // la journée
  const rangees = new Set([...Object.values(SUITES), ...Object.values(SUITES_PREMIERS)].flat());
  for (const a of ACTIONS) { add("journee", ph.quand(a.id), ph.quandOui(a.id), `${MOMENT[a.moment].quand}, ${a.suite}`); add("carte", a.dit); if (rangees.has(a.id)) add("etape-actions", `Oui ! ${a.dit}`, ph.etApres("actions", a.id)); }
  for (const m of MOMENTS) { add("journee", ph.quoi(m.id)); add("aide", m.fait); }
  add("consigne", ...Object.values(ph.bout), ...Object.values(ph.ranger)); add("erreur", ...Object.values(ph.boutNon), ph.plusTard, ph.encore);
  // les suites
  for (const g of ["repas", "moments", "saisons", "jours", "mois"] as const) {
    const suite = SUITE_DE[g];
    suite.forEach((id, i) => {
      add("carte", ditDe(g, id)); add(`erreur-${g}`, ph.ca(g, id)); add("aide", ph.chercheCa(g, id));
      if (g !== "moments") add(`etape-${g}`, ph.etApres(g, id));
      if (EN_ROND.has(g)) add(`ranger-${g}`, ph.partirDe(g, id));
      for (const s of ["apres", "avant"] as const) {
        if (!EN_ROND.has(g) && (s === "apres" ? i === suite.length - 1 : i === 0)) continue;
        add(`suite-${g}`, ph.suite(g, id, s)); add(`suite-oui-${g}`, ph.suiteOui(g, id, s, voisin(suite, id, s === "apres" ? 1 : -1)));
      }
    });
    if (g !== "moments") { add("etape", ph.ensuite[g]); add("reussite", ph.rangerOui[g]); }
    add("comptine", ph.comptine[g]);
  }
  add("etape", ph.ensuite.actions); add("reussite", ph.rangerOui.actions); add("comptine", ph.comptine.actions);
  // les saisons
  for (const s of SAISONS) { for (const t of s.signes) add("signe", ph.signe(t)); add("reussite", ph.saisonOui(s.id)); add("roue", ph.roue(s.id), ph.roueEncore(s.id)); add("scene", ARBRE.passe(s.id)); }
  for (const q of QUESTIONS_SAISONS) { add("question", q.question, `Oui ! ${q.oui}`); add("carte", `${Maj(q.bonne.nom)}.`); for (const [c, non] of q.leurres) { add("carte", `${Maj(c.nom)}.`); add("question", non); } }
  // les jours, les mois
  for (const j of IDS_JOURS) {
    add("jours-manque", ph.manque("jours", j), ph.aujourdhui(j), ph.demainOui.apres(j), ph.demainOui.avant(j));
    add("jours-nom", JOUR[j].pourquoi, ph.queljourOui(j), ph.unJour(j));
    add("jours-date", ph.premier(j), ph.premierOui(j), ph.pasPremier(j), ph.colonneDe(j));
    if (JOURS_ASTRES[j]) add("jours-nom", ph.astre(j));
  }
  for (const m of MOIS) { add("mois-manque", ph.manque("mois", m.id), `Oui ! C'est ${m.id}.`); add("mois-fete", ph.fete(m.id)); add("mois-oui", ph.feteOui(m.id), ph.enMois(m.id)); if (m.saison) add("mois-saison", ph.saison(m.id), ph.moisSaison(m.id)); }
  add("consigne", ...Object.values(ph.demain), ph.caseDuJour, ...Object.values(ph.lendemain), ph.queljourFin); add("reussite", ph.caseOui, ...Object.values(ph.lendemainOui));
  // la date
  for (let n = 1; n <= 31; n++) { add("date-touche", ph.case(n)); add("date-cest", ph.numero(n)); add("date-cherche", ph.cherche(n)); add("date-nous", ph.nousSommes(n)); add("date-regarde", ph.queljour(n)); }
  add("aide", ph.regardeCiel, ph.regardeSaisons, ph.regardeDeux, ...Object.values(ph.demainAide), ph.colonne, ...Object.values(ph.caseApres), ph.range, ph.ecoute, ph.uneDeMoins, ph.carteBrille, ph.la, ph.fleche, ph.toucherRoue);
  // les scènes du début et de la fin
  add("scene", TRAIN.texte, TRAIN.premiere, TRAIN.encore, TRAIN.fin, ARBRE.texte, ARBRE.encore, ARBRE.fin);
  for (const [, t] of Object.values(GOMMETTES)) add("gommette", t);
  return out;
}

export const CALENDRIER_CSS = CALENDRIER_SCENE_CSS;
