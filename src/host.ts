// Hôte d'activité : enchaîne les exercices, gère indices, preuves, escalier de difficulté et fin d'activité.
import { app } from "./app";
import { PRAISE, PRAISE_AFTER_EFFORT, RETRY, knownSet } from "./content";
import { applyEvidence, makeRng, newSkill, stepStaircase, type ActivityId, type DomainId, type Form, type Rng } from "./core";
import { sfx, speech, voice, type Profile } from "./services";
import { celebrate } from "./fete";
import { accent, boutonRond } from "./design/composants";
import { MOUVEMENTS, type IleId } from "./design/jetons";
import { DECORS_ILES, PERSONNAGES } from "./illustrations";
import { urlImage } from "./images";
import { dots, h, icon, sleep, wobble, insecables } from "./ui";
import { imagerEmojis } from "./lexique";
import { aMusique, nombreDeSons } from "./musique";
import { exercicesPartie, niveauMax } from "./parcours";
import { sansSons } from "./voix";

// pause (livraison 6, lot 2) : après la question, le temps de répondre tout haut avant que Plume lise les réponses (ms) ;
// ces réponses s'écoutent (les coquillages de Mona) : avec « Répondre après la question », elles s'éveillent une fois dites.
// relire (lot 6) : quand ces réponses sont-elles redites ? « erreur » : après une erreur, pas après une aide (les enquêtes de Rico :
// l'aide redit déjà un indice). « aide » : après une aide, pas après une erreur (la tour : l'erreur redit l'indice qu'elle contredit).
// recit (lot 6) : ces « réponses » portent la question elle-même (une histoire, les indices d'une enquête). Un doigt posé sur l'écran ne
// les coupe pas : l'enfant n'entendrait jamais la question. Une réponse les coupe, elle ; une fiche touchée se redit, puis tout reprend.
export interface Item { skill: string; difficulty: number; form: Form; guess: number; prompt: string; level: number; pause?: number; relire?: "erreur" | "aide"; recit?: boolean }
// objets : quand chaque objet de l'activité a été montré pour la dernière fois (voir ActivityModule.objets).
export interface Ctx { profile: Profile; rng: Rng; known: Set<string>; now: number; objets?: Record<string, number> }
// finJouee (lot F) : une fin qui se joue après la bonne réponse (le théâtre animé) ; l'exercice suivant l'attend, 4 s au plus.
// aide (livraison 6, lot 1) : l'activité demande une aide de Plume, au moins de ce rang (écrire sans modèle : après deux
// écritures illisibles, qui ne comptent pas comme des erreurs), et elle compte comme une aide.
// etape (livraison 6, lot 3) : un exercice en plusieurs étapes (la pomme, d'un organe à l'autre ; les planètes à ranger).
// Une étape est réussie : les aides et les erreurs repartent de zéro pour la suivante, et l'oreille redit sa question à
// elle. L'exercice entier garde ses comptes : une aide ou une erreur, à n'importe quelle étape, et il n'est plus « du
// premier coup ».
// reecouter (livraison 6, lot 5) : l'enfant touche la scène pour réécouter ; la lecture en cours s'arrête d'abord, sans quoi
// elle couperait ce qu'il vient de demander, et ce qu'elle n'avait pas fini de dire est dit après (la question, puis les
// réponses : il ne sait pas les lire). Sans texte : toute la question, comme l'oreille. `question` : ce texte la pose déjà.
export interface View { stage: HTMLElement; rng: Rng; answer: (correct: boolean, el?: Element | null, retry?: string) => void; say: (t: string) => Promise<void>; hintStep: () => number; finJouee?: (p: Promise<unknown>) => void; aide?: (etape: number) => void; etape?: (question: string) => void; reecouter?: (t?: string, question?: boolean) => void }
export interface RoundSummary { items: number; firstTry: number; helped: number; errors: number; last: Item | null; learned: string[] }
export interface StickerSpec { kind: string; ref?: string; reason: string; svg: string }
export interface ActivityModule<I extends Item = Item> {
  id: ActivityId; title: string; domain: DomainId; island: string; host: string;
  /** Un nom plus court, sur l'étiquette de son lieu, quand la place manque (« Les sons » pour « Les sons de Mona »). */
  court?: string;
  /** Les images de l'hôte à côté du jeu, si ce ne sont pas les siennes (lot D : Octave en combinaison, au volcan). */
  hoteImages?: string;
  maxLevel: number; items: number; skills: string[];
  startLevel(p: Profile): number;
  generate(level: number, ctx: Ctx): I;
  render(item: I, view: View): void;
  hint(item: I, step: number, view: View): string;
  /** la sorte d'un exercice (ranger, peser…) : elle se tire d'abord, comme le niveau la dose, puis on cherche le plus frais de cette
   *  sorte (pas celui d'hier). Sans cela, la sorte qui a le plus d'exercices différents finit par prendre toute la place. */
  sorte?(item: I): string;
  intro?(item: I, ctx: Ctx): { text: string; el: HTMLElement } | null;
  /** l'exercice est réussi ; firstTry : sans erreur ; aides : le nombre d'aides reçues (0 : tout seul) */
  onResult?(item: I, firstTry: boolean, ctx: Ctx, summary: RoundSummary, aides?: number): void;
  sticker(summary: RoundSummary, ctx: Ctx): StickerSpec;
  tip(item: I): string;
  // Phrase dite après une bonne réponse : elle redit ce qui a été trouvé (« Oui, c'est le drapeau du Japon ! »).
  success?(item: I): string;
  // Lot F : après la bonne réponse, la petite fête se fait discrète (le message seul) : le jeu reste visible (le théâtre
  // animé montre l'émotion trouvée sur sa scène).
  feteDiscrete?(item: I): boolean;
  // Carte de l'activité sur son île : petite illustration et phrase de présentation dite par Plume.
  card: string;
  pitch: string;
  // Ce qui fait qu'un exercice est « le même » (le mot « lama », la question du camion…) : un exercice déjà fait ne
  // revient pas dans la séance. Par défaut, sa clé, sinon sa consigne.
  identity?(item: I): string;
  // Les objets que montre un exercice (les déchets du grand tri…) : l'appli retient quand chacun a été montré, d'une
  // séance à l'autre (ctx.objets), pour que l'activité choisisse d'abord ceux que l'enfant n'a pas vus depuis longtemps.
  objets?(item: I): string[];
  // Activité accessible à cet enfant ? (par exemple : lire des phrases demande de connaître assez de sons)
  available?(p: Profile): boolean;
  lockedReason?: string;
  // Lot D bis : une scène à faire vivre au début de chaque partie (le volcan qu'on réveille, la goutte qui s'envole, le
  // camion qui vide la poubelle…) et une à la fin. Ce n'est pas une question : rien n'est noté ; Plume aide comme pour
  // une question. dire : Plume parle pendant la scène.
  ouverture?(ctx: Ctx, dire: (t: string) => Promise<void>): ScenePartie | null;
  cloture?(ctx: Ctx, dire: (t: string) => Promise<void>): ScenePartie | null;
  // Livraison 6, lot 3 : une scène juste avant cet exercice, même en pleine partie (la visite des planètes, avant la
  // première question sur elles : l'escalier y arrive souvent au milieu d'une partie).
  avant?(item: I, ctx: Ctx, dire: (t: string) => Promise<void>): ScenePartie | null;
}
export interface ScenePartie {
  /** son nom (pour les tests : data-scene) */
  nom: string;
  el: HTMLElement;
  /** ce que dit Plume en arrivant : la consigne de la scène (le bouton de l'oreille la redit) */
  texte: string;
  astuce?: string;
  /** la scène a été jouée jusqu'au bout */
  fin: Promise<void>;
  /** l'aide de Plume, de 1 à 4, comme pour une question (au 4e, la scène se joue d'elle-même) */
  indice(etape: number): string | void;
  /** l'oreille vient de redire la consigne : la scène rejoue ce qu'il faut écouter (les coups de l'horloge) */
  relire?: () => void;
  /** « Non, je reste » : la fenêtre s'est refermée, la scène reprend ce qu'elle avait coupé (sa consigne, elle, est redite) */
  reprendre?: () => void;
}
export const isAvailable = (mod: ActivityModule<any>, p: Profile) => !mod.available || mod.available(p);

// Options du grand départ : peu d'exercices, et un escalier qui bouge à chaque réponse pour situer vite l'enfant.
export interface RoundOptions { items?: number; fast?: boolean }
function fastStep(s: { level: number; up: number; down: number }, independentSuccess: boolean, firstAttemptWrong: boolean, maxLevel: number) {
  if (independentSuccess) return { level: Math.min(maxLevel, s.level + 1), up: 0, down: 0 };
  if (firstAttemptWrong) return { level: Math.max(1, s.level - 1), up: 0, down: 0 };
  return { ...s, up: 0 };
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// Un exercice ne revient pas tant que l'activité en a d'autres : ni dans la même séance, ni d'une séance à l'autre (les
// exercices vus sont gardés dans le profil, voir memoireExercices). On en tire plusieurs, et on garde le premier jamais
// vu. Si tout a déjà été vu à ce niveau, on reprend celui qui a été vu il y a le plus longtemps, s'il date d'une séance
// précédente ; s'il date de celle-ci (peu de mots connus, par exemple), on cherche un exercice nouveau aux niveaux en
// dessous (une révision), sinon on reprend le plus ancien.
// Une activité dit de quelle `sorte` est chaque exercice : la sorte se tire alors d'abord, puis le plus frais de cette sorte. Mais
// une sorte qui n'a que deux ou trois exercices ne les redonne pas d'un jour à l'autre : il faut un jour et demi.
const REPOS_SORTE = 1.5 * 86400000;
let seenStamp = 0;
const tampon = () => (seenStamp = Math.max(Date.now(), seenStamp + 1)); // une date, toujours croissante
// L'identité d'un exercice, en court (une empreinte) : la mémoire des séances passées reste légère dans le profil.
const empreinte = (s: string) => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 0x01000193); return (x >>> 0).toString(36); };
export const identityOf = (mod: ActivityModule<any>, it: Item) => empreinte(String(mod.identity?.(it) ?? (it as { key?: string }).key ?? it.prompt));
export function freshItem<I extends Item>(mod: ActivityModule<I>, level: number, ctx: Ctx, seen: Record<string, number>, tries = 80, debutSeance = 0): I {
  let best: I | null = null, bestAt = Infinity, revision: I | null = null, revisionAt = Infinity;
  const keep = (it: I) => { seen[identityOf(mod, it)] = tampon(); return it; };
  if (mod.sorte) {
    let sorte = "", frais: I | null = null, vuLe = Infinity;
    for (let t = 0; t < tries; t++) {
      const it = mod.generate(level, ctx), s = mod.sorte(it), at = (sorte ||= s) === s ? seen[identityOf(mod, it)] ?? -1 : Infinity;
      if (at < 0) return keep(it);
      if (at < vuLe) { frais = it; vuLe = at; }
    }
    // (le plus ancien de cette sorte a été vu tout à l'heure, ou hier : la suite cherche parmi les autres)
    if (frais && vuLe < debutSeance - REPOS_SORTE) return keep(frais);
  }
  for (let lv = level; lv >= 1; lv--) {
    for (let t = 0; t < (lv === level ? tries : 40); t++) {
      const it = mod.generate(lv, ctx);
      const at = seen[identityOf(mod, it)];
      if (at === undefined) return keep(it);
      if (lv === level && at < bestAt) { best = it; bestAt = at; }
      // en dessous, une révision vue lors d'une séance précédente vaut mieux qu'une répétition de cette séance-ci
      if (lv < level && at < debutSeance && at < revisionAt) { revision = it; revisionAt = at; }
    }
    // tout ce niveau a déjà été vu, mais le plus ancien date d'une séance précédente : on le reprend, au même niveau
    if (lv === level && best && bestAt < debutSeance) return keep(best);
  }
  return keep(revision ?? best!);
}
// Mémoire des exercices vus, d'une séance à l'autre : pour chaque activité, les MEMOIRE plus récents (empreinte → date).
export const MEMOIRE = 160;
export function memoireExercices(p: { vus?: Record<string, Record<string, number>> }, id: string, seen: Record<string, number>) {
  const m = ((p.vus ??= {})[id] ??= {});
  for (const [k, t] of Object.entries(m)) if (!(k in seen)) seen[k] = t;
  return () => {
    for (const [k, t] of Object.entries(seen)) if ((m[k] ?? 0) < t) m[k] = t;
    const cles = Object.keys(m);
    if (cles.length > MEMOIRE) for (const k of cles.sort((a, b) => m[a] - m[b]).slice(0, cles.length - MEMOIRE)) delete m[k];
  };
}

// Mémoire des objets montrés (voir ActivityModule.objets), gardée dans le profil à côté de celle des exercices.
export const objetsCle = (id: string) => `${id}:objets`;
export function memoireObjets(p: { vus?: Record<string, Record<string, number>> }, id: string) {
  const m = ((p.vus ??= {})[objetsCle(id)] ??= {});
  return {
    vus: m,
    montrer(ids: string[]) {
      // toujours après les dates déjà gardées : une horloge corrigée en arrière ne fige pas la rotation
      let t = Math.max(tampon(), ...Object.values(m).map((v) => v + 1));
      for (const o of ids) m[o] = t++;
      const cles = Object.keys(m);
      if (cles.length > MEMOIRE) for (const k of cles.sort((a, b) => m[a] - m[b]).slice(0, cles.length - MEMOIRE)) delete m[k];
    },
  };
}

// Réponses proposées que l'enfant ne sait pas lire : l'étiquette écrite sous l'image d'une carte (ou d'une poubelle), ou
// un mot donné par l'activité (data-say). Plume les dit après la consigne, chacune brille quand elle est dite ; le petit
// haut-parleur d'une carte la fait réentendre. Rien à redire quand la consigne les nomme déjà.
export const optionText = (t: string) => {
  const s = t.replace(/\s+/g, " ").trim();
  const c = s.charAt(0).toUpperCase() + s.slice(1);
  return /[.!?…]$/.test(c) ? c : `${c}.`;
};
const norm = (t: string) => t.toLowerCase().replace(/[.!?…,;:'’]/g, " ").replace(/\s+/g, " ").trim();
export interface SpokenOption { el: HTMLElement; text: string; card: boolean }
export function spokenOptions(stage: HTMLElement): SpokenOption[] {
  const out: SpokenOption[] = [];
  for (const el of Array.from(stage.querySelectorAll<HTMLElement>("[data-t], [data-bin]"))) {
    const said = el.dataset.say ?? el.querySelector(".lab, .tlab")?.textContent ?? "";
    if (said.trim().length > 1) out.push({ el, text: optionText(said), card: el.hasAttribute("data-t") });
  }
  return out;
}
export const optionsInPrompt = (opts: SpokenOption[], prompt: string) => opts.length > 0 && opts.every((o) => ` ${norm(prompt)} `.includes(` ${norm(o.text)} `));

export type ExitReason = "done" | "early" | "calm";
export function activityScreen(mod: ActivityModule<any>, onExit: (summary: RoundSummary | null, reason: ExitReason) => void, opts: RoundOptions = {}): { el: HTMLElement; cleanup: () => void } {
  // Les tests de bout en bout peuvent raccourcir une partie (__archipelTest.exercices) sans couper ses scènes.
  const essai = (globalThis as { __archipelTest?: { graine?: number; exercices?: number } }).__archipelTest;
  const p = app.profile!;
  const total = opts.items ?? essai?.exercices ?? exercicesPartie(mod, p);
  // Graine du hasard des exercices ; les tests de bout en bout peuvent la fixer pour rejouer une séance à l'identique.
  const graine = essai?.graine;
  const rng = makeRng((graine ?? (Date.now() ^ Math.floor(Math.random() * 1e9))) >>> 0);
  const ctx: Ctx = { profile: p, rng, known: knownSet(p.knownK), now: Date.now() };
  // « Premiers pas » (D32) : le niveau s'arrête plus tôt ; un niveau plus haut, gagné dans l'autre parcours, est gardé tel quel.
  const plafond = niveauMax(mod, p);
  const garde = p.stairs[mod.id], plusHaut = garde && garde.level > plafond ? garde : null;
  let stair = plusHaut ? { level: plafond, up: 0, down: 0 } : garde ?? { level: Math.min(plafond, mod.startLevel(p)), up: 0, down: 0 };
  const summary: RoundSummary = { items: 0, firstTry: 0, helped: 0, errors: 0, last: null, learned: [] };
  // Les exercices déjà faits dans la séance, pour cette activité (sans séance : pour cet écran), et ceux des séances
  // précédentes, gardés dans le profil.
  const seen: Record<string, number> = app.session ? (app.session.seen[mod.id] ??= {}) : {};
  const debutSeance = app.session?.start ?? Date.now();
  const retenir = memoireExercices(p, mod.id, seen);
  const objets = mod.objets ? memoireObjets(p, mod.id) : null;
  if (objets) ctx.objets = objets.vus;
  const t0 = Date.now();
  let index = 0, attempts = 0, hints = 0, errorsInRow = 0, recorded = false, locked = false, itemStart = 0;
  // l'exercice entier (attempts et hints : son étape en cours, voir View.etape), et la question de cette étape, que redit
  // l'oreille (vide : celle de l'exercice, qu'une activité peut changer en route : « Octave se trompe », au volcan)
  let erreurs = 0, aides = 0, question = "";
  const aDire = () => question || current?.prompt || "";
  let current: Item | null = null;
  let alive = true;

  const stage = h("div", { class: "stage" });
  const dotsHost = h("div", {});
  const tipText = h("span", {});
  const tip = h("div", { class: "tip", style: app.data.settings.accompanied ? "" : "visibility:hidden" }, h("span", { class: "ic", html: icon("sound", "#12737B", 2) }), tipText);
  // Cadre habité (livraison 2) : l'hôte de l'île à côté du jeu, qui réagit ; Plume, toujours calme, donne les indices.
  const hote = hoteActivite(mod.hoteImages ?? mod.host);
  const plumeBtn = boutonRond({ icone: "", etiquette: "Demander un indice à Plume", taille: "grand", onclick: () => giveHint(), html: imgPerso("plume-vol") });
  const oreille = boutonRond({ icone: "ear", etiquette: "Réécouter la consigne", onclick: () => {
    if (ecoute) { coucou(); return; } // Plume pose déjà la question : on ne la recommence pas
    if (scene) redireScene(scene);
    else if (current) {
      sayPrompt();
      // une scène qui raconte la question (le théâtre animé, lot F) se rejoue en même temps
      stage.querySelectorAll("[data-relire]").forEach((x) => x.dispatchEvent(new CustomEvent("relire")));
    }
  } });
  plumeBtn.classList.add("indice");
  const screen = h("div", { class: "screen cadre-act", "data-ile": mod.island, style: accent(mod.island as IleId) },
    decorActivite(mod.island),
    h("div", { class: "top" },
      boutonRond({ icone: "map", etiquette: "Retour à la carte", onclick: () => askExit() }),
      dotsHost,
      oreille),
    stage,
    h("div", { class: "bottom" }, hote?.el ?? null, tip, plumeBtn));

  // Une fenêtre est ouverte (« Revenir à la carte ? », « Une petite pause ? ») : la partie l'attend. Ce qui finit pendant ce
  // temps (la fête, une planète qui glisse, une scène) ne parle pas par-dessus et ne pose pas la question suivante.
  let fenetre: HTMLElement | null = null;
  const enAttente: (() => void)[] = [];
  const ouvrir = (ov: HTMLElement) => { fenetre = ov; screen.appendChild(ov); };
  const fermer = () => { fenetre?.remove(); fenetre = null; for (const suite of enAttente.splice(0)) suite(); };
  const libre = () => (fenetre ? new Promise<void>((suite) => enAttente.push(suite)) : Promise.resolve());
  // (l'enfant est revenu à la carte : une scène dont une minuterie courait encore ne parle plus par-dessus)
  const dire = (t: string) => { consigneEnCours = false; return !alive ? Promise.resolve() : fenetre ? libre().then(() => (alive ? speech.say(t) : undefined)) : speech.say(t); };

  let finScene: Promise<unknown> | null = null;
  const view: View = { stage, rng, say: dire, answer: (c, el, retry) => answer(c, el ?? null, retry), hintStep: () => hints, finJouee: (p) => { finScene = p; }, aide: (n) => giveHint(Math.min(4, Math.max(hints + 1, n))),
    etape: (q) => { question = q; attempts = 0; hints = 0; errorsInRow = 0; },
    reecouter: (t, question) => {
      if (!alive || locked || !current) return;
      if (!t) { sayPrompt(); return; }
      const reste = question && aLire === "question" ? "reponses" : aLire;
      stopReading(); const run = reading;
      aLire = reste;
      void dire(t).then(() => { if (run === reading && alive && !locked && !fenetre) reprendreLecture(reste); });
    } };
  // Lot D : quand le personnage de l'hôte est déjà dans la scène (Octave dans le volcan, dans la présentation du tri),
  // l'hôte du coin s'efface : un seul Octave à l'écran.
  const unSeulHote = () => hote?.el.classList.toggle("efface", !!stage.querySelector("[data-sans-hote]"));

  function record(correct: boolean) {
    if (!current) return;
    const ev = { skill: current.skill, correct, hints: aides, guess: current.guess, difficulty: current.difficulty, form: current.form };
    const now = Date.now();
    p.skills[current.skill] = applyEvidence(p.skills[current.skill] ?? newSkill(), ev, now);
    p.log.push({ t: now, activity: mod.id, level: current.level, skill: current.skill, correct, hints: aides, form: current.form, ms: now - itemStart });
    stair = (opts.fast ? fastStep : stepStaircase)(stair, correct && aides === 0, !correct, plafond);
    p.stairs[mod.id] = plusHaut ?? stair;
    app.save();
  }

  // Lot D bis : les scènes du début et de la fin de la partie. Pas pendant le grand départ (une partie courte pour situer
  // l'enfant) ; dans les tests de bout en bout, seulement s'ils le demandent (__archipelTest.scenes).
  let scene: ScenePartie | null = null, indicesScene = 0, clos = false;
  /** Plume est en train de dire la consigne de la scène (et rien d'autre). */
  let consigneEnCours = false;
  function direConsigne(sc: ScenePartie): Promise<boolean> {
    consigneEnCours = true;
    // coupée par une autre phrase : c'est elle qui compte
    return speech.say(sc.texte).then(() => { const ok = scene === sc && !speech.parle; if (ok) consigneEnCours = false; return ok; });
  }
  const redireScene = (sc: ScenePartie) => { void direConsigne(sc).then((ok) => { if (ok) sc.relire?.(); }); };
  async function jouerScene(faire?: (ctx: Ctx, dire: (t: string) => Promise<void>) => ScenePartie | null) {
    const test = (globalThis as { __archipelTest?: { scenes?: boolean; onScene?: (nom: string | null) => void } }).__archipelTest;
    if (!faire || opts.fast || opts.items || (test && !test.scenes)) return;
    // une scène en panne ne bloque pas la partie : on passe aux exercices (ou à la fin)
    let sc: ScenePartie | null = null;
    try { sc = faire.call(mod, ctx, dire); } catch (e) { console.error(e); return; }
    if (!sc || !alive) return;
    scene = sc; indicesScene = 0;
    dotsHost.replaceChildren(dots(total, index));
    hote?.expr("content");
    tipText.innerHTML = sc.astuce ? insecables(`<b>Astuce parent</b> : ${sc.astuce}`) : "";
    stage.replaceChildren(h("div", { class: "scene-partie", "data-scene": sc.nom }, sc.el));
    unSeulHote();
    test?.onScene?.(sc.nom);
    void direConsigne(sc);
    try { await sc.fin; } catch (e) { console.error(e); }
    scene = null;
    test?.onScene?.(null);
    if (alive) await sleep(450);
  }
  async function finir() {
    // la scène de la fin, après au moins un exercice (pas si le temps de la séance s'est écoulé pendant l'ouverture)
    if (!clos) { clos = true; if (summary.items > 0) await jouerScene(mod.cloture); }
    await libre();
    if (alive) finish();
  }

  async function next() {
    if (fenetre) await libre();
    if (!alive) return;
    if (index >= total || (!opts.fast && app.timeUp())) return finir();
    dotsHost.replaceChildren(dots(total, index));
    const item = freshItem(mod, stair.level, ctx, seen, 80, debutSeance);
    retenir();
    objets?.montrer(mod.objets!(item));
    if (mod.avant) {
      await jouerScene((c, d) => mod.avant!(item, c, d));
      await libre();
      if (!alive) return;
    }
    current = item;
    // Crochet pour les tests de bout en bout (inexistant en usage normal).
    (globalThis as any).__archipelTest?.onItem?.(item, mod.id);
    attempts = 0; hints = 0; erreurs = 0; aides = 0; question = ""; recorded = false; locked = false; finScene = null;
    hote?.expr("content");
    tipText.innerHTML = insecables(`<b>Astuce parent</b> : ${mod.tip(item)}`);
    stage.replaceChildren();
    const intro = mod.intro?.(item, ctx);
    if (intro) {
      stage.appendChild(intro.el);
      unSeulHote();
      const go = h("button", { type: "button", class: "bigbtn", "aria-label": "Continuer", html: icon("arrow", "#fff", 2.6) });
      go.style.width = "var(--btn)"; go.style.justifyContent = "center"; go.style.padding = "0";
      stage.appendChild(go);
      const spoken = speech.say(intro.text);
      await new Promise<void>((res) => { go.onclick = () => { sfx.tap(); res(); }; });
      void spoken;
      if (!alive) return;
      stage.replaceChildren();
    }
    itemStart = Date.now();
    mod.render(item, view);
    unSeulHote();
    imagerEmojis(stage);
    options = spokenOptions(stage);
    for (const o of options) if (o.card) addSpeaker(o);
    // (un instrument qui joue dure bien plus que les lettres de son nom)
    const sons = nombreDeSons(item.prompt) + (item.pause ? options.reduce((n, o) => n + nombreDeSons(o.text), 0) : 0);
    if (p.attendreConsigne) endormir(item.prompt, (item.pause ? item.pause + 1800 * options.length : 0) + 4000 * sons); else reveiller();
    sayPrompt();
  }

  // Lot F (retours de l'essai) : « répondre après la question », réglage du parent pour chaque enfant. Pendant que Plume
  // pose la question, la première fois, les réponses restent visibles mais pâles et ne réagissent pas ; elles s'éveillent
  // en douceur dès qu'elle a fini. La réécoute (l'oreille) ne les rendort pas : l'enfant a déjà entendu la question une
  // fois. Un indice les éveille aussi. Si la voix ne part pas, ou ne dit jamais qu'elle a fini, elles s'éveillent quand
  // même (un délai à la mesure de la phrase).
  let ecoute = false, signal = 0;
  let finEcoute: ReturnType<typeof setTimeout> | undefined;
  const reduit = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Un appui trop tôt (sur une réponse, l'oreille ou Plume) : l'oreille, déjà éclairée, fait un petit signe (une fois
  // par seconde au plus ; rien qui clignote).
  function coucou() {
    if (Date.now() - signal < 1200) return;
    signal = Date.now();
    if (!reduit()) oreille.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.1)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
  }
  function endormir(texte: string, plus = 0) {
    ecoute = true;
    clearTimeout(finEcoute);
    stage.classList.add("ecoute");
    stage.setAttribute("aria-busy", "true");
    oreille.classList.add("oreille-ecoute");
    finEcoute = setTimeout(reveiller, Math.min(16000, 4000 + texte.length * 90) + plus);
  }
  function reveiller() {
    clearTimeout(finEcoute);
    if (!ecoute) return;
    ecoute = false;
    stage.classList.remove("ecoute");
    stage.removeAttribute("aria-busy");
    oreille.classList.remove("oreille-ecoute");
    // le retour à la pleine couleur, en douceur (une animation à part : celles des réponses, qui flottent ou se
    // balancent, continuent sans à-coup) ; tout de suite avec « Réduire les animations »
    if (reduit()) return;
    stage.querySelectorAll<HTMLElement>(REPONSES).forEach((el) => el.animate?.([{ opacity: 0.5, filter: "saturate(.6)" }, { opacity: 1, filter: "saturate(1)" }], { duration: MOUVEMENTS.moyen, easing: "ease-out" }));
  }
  // Les appuis pendant la question n'arrivent pas jusqu'aux réponses (ni au clavier : Entrée, Espace) ; l'oreille,
  // éclairée tant que Plume pose la question, fait un petit signe.
  // Un doigt posé pendant la question et levé après : son « clic » ne répond pas non plus.
  let tenu = false;
  const pasEncore = (e: Event) => {
    if ((e.target as Element | null)?.closest?.("[data-adulte]")) return; // le bouton de l'adulte répond tout de suite
    const t = e.type, pose = t === "pointerdown" || t === "touchstart" || t === "mousedown";
    if (!ecoute) {
      if (pose) tenu = false;
      else if (t === "click" && tenu) { tenu = false; e.stopPropagation(); if (e.cancelable) e.preventDefault(); }
      return;
    }
    if (t === "keydown" && (e as KeyboardEvent).key !== "Enter" && (e as KeyboardEvent).key !== " ") return;
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    if (pose) tenu = true;
    if (t === "pointerdown" || t === "keydown") coucou();
  };
  for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "keydown", "dragstart"]) {
    stage.addEventListener(t, pasEncore, { capture: true, passive: false });
  }

  // Les réponses proposées, dites l'une après l'autre (on s'arrête dès que l'enfant touche l'écran ou répond).
  let options: SpokenOption[] = [];
  let reading = 0, readingOptions = false;
  // Ce qui reste à dire : la question et les réponses, les réponses seulement, ou plus rien.
  let aLire: "question" | "reponses" | "" = "";
  function reprendreLecture(reste: typeof aLire) {
    if (reste === "question") sayPrompt();
    else if (reste === "reponses") void direReponses(reading, optionsInPrompt(options, aDire()) ? [] : options).then((ok) => { if (ok) reveiller(); });
  }
  const stopReading = () => { reading++; readingOptions = false; stage.querySelectorAll(".saying").forEach((e) => e.classList.remove("saying")); };
  function sayPrompt() {
    if (!current) return;
    stopReading();
    const run = reading;
    const list = optionsInPrompt(options, aDire()) ? [] : options;
    aLire = "question";
    speech.say(aDire()).then(async () => {
      if (run !== reading) return;
      aLire = list.length ? "reponses" : "";
      // la question a été dite jusqu'au bout : les réponses s'éveillent (celles qui s'écoutent : une fois dites, plus bas)
      const aEcouter = !!current?.pause && list.length > 0;
      if (!aEcouter) reveiller();
      // (toucher l'écran pendant le temps de répondre tout haut n'annule pas la lecture qui suit)
      if (aEcouter) await sleep(current!.pause!);
      if (await direReponses(run, list)) reveiller();
    });
  }
  /** Plume dit les réponses l'une après l'autre ; faux si autre chose a pris la parole entre-temps. */
  async function direReponses(run: number, list: SpokenOption[]): Promise<boolean> {
    if (run !== reading) return false;
    readingOptions = true;
    for (const o of list) {
      if (run !== reading || !alive || locked || !o.el.isConnected) break;
      if (o.el.style.pointerEvents === "none") continue; // une aide l'a écartée : elle ne se lit plus
      o.el.classList.add("saying");
      await speech.say(o.text);
      o.el.classList.remove("saying");
    }
    if (run !== reading) return false;
    readingOptions = false; aLire = "";
    return true;
  }
  // Des réponses qui s'écoutent (les coquillages de Mona) sont redites après une erreur ou une aide : « écoute encore ».
  function redireReponses(apres: Promise<void>) {
    if (!current?.pause || !options.length) return;
    const run = reading;
    aLire = "reponses";
    void apres.then(async () => { await sleep(400); if (alive && !locked) await direReponses(run, options); });
  }
  function addSpeaker(o: SpokenOption) {
    // une activité peut donner son propre bouton d'écoute, à côté de la carte (data-ecouter)
    const sien = o.el.parentElement?.querySelector<HTMLElement>(":scope > [data-ecouter]");
    const b = sien ?? h("span", { class: "sayit", role: "button", "aria-label": `Écouter : ${sansSons(o.text)}`, html: icon("sound", "#12737B", 2.4) });
    const hear = (e: Event) => {
      e.stopPropagation(); e.preventDefault();
      if (locked) return;
      stopReading(); sfx.tap();
      o.el.classList.add("saying");
      const run = reading;
      speech.say(o.text).then(() => { if (run === reading) o.el.classList.remove("saying"); });
    };
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    b.addEventListener("click", hear);
    if (sien) return;
    o.el.classList.add("hasay");
    o.el.appendChild(b);
  }
  // Ce que l'activité ajoute plus tard (une réponse dévoilée, une étape) prend aussi les images de l'imagier.
  if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (alive) imagerEmojis(stage); }).observe(stage, { childList: true, subtree: true });
  // Un geste de l'enfant pendant la lecture des réponses l'arrête (sauf le haut-parleur, qui relance la sienne).
  // (le bouton de l'adulte non plus : son appui long peut être relâché trop tôt, et les réponses doivent être dites)
  stage.addEventListener("pointerdown", (e) => { if (readingOptions && !current?.recit && !(e.target as Element | null)?.closest?.("[data-adulte]")) { stopReading(); speech.stop(); } });

  function answer(correct: boolean, el: Element | null, retry?: string) {
    if (!alive || locked || !current) return; // écran quitté : une animation en retard ne répond plus à sa place
    if (fenetre) { enAttente.push(() => answer(correct, el, retry)); return; }
    stopReading(); aLire = "";
    speech.stop();
    if (!recorded) { record(correct); recorded = true; }
    if (correct) {
      locked = true;
      // le point de cet exercice se remplit tout de suite (le dernier aussi, avant la fin de l'activité)
      dotsHost.replaceChildren(dots(total, index + 1, index));
      sfx.success();
      hote?.expr("rieur", true);
      if (el) el.classList.add("right");
      const firstTry = erreurs === 0 && aides === 0;
      // Petite fête (une scène différente à chaque fois) ; la grande pour la dernière réussite de l'activité. Lot F : la
      // scène de l'exercice joue sa fin (le théâtre animé) ; on l'attend, 4 s au plus, avant l'exercice suivant, et la
      // grande fête ne la recouvre qu'une fois jouée ; si Pico joue sur la scène, il ne monte pas aussi dans la fête.
      const fin = finScene ? Promise.race([finScene, sleep(4000)]) : Promise.resolve();
      const final = !opts.fast && index + 1 >= total, discrete = !!mod.feteDiscrete?.(current);
      const sansHote = !!stage.querySelector("[data-sans-hote]");
      const feter = () => celebrate(screen, { name: p.name, firstTry, final, quick: opts.fast, hote: sansHote ? undefined : mod.hoteImages ?? mod.host, discrete });
      // Lot 5 : quand la réussite fait entendre un instrument, la grande fête (la nuit, les sifflets) attend qu'il ait fini.
      let direFini: () => void = () => {};
      const musiqueFinie = new Promise<void>((r) => { direFini = r; });
      const partyP = final && discrete ? Promise.all([fin, musiqueFinie]).then(libre).then(feter) : Promise.resolve(feter());
      summary.items++; summary.last = current;
      if (firstTry) summary.firstTry++; else summary.helped++;
      errorsInRow = 0;
      mod.onResult?.(current, erreurs === 0, ctx, summary, aides);
      app.save();
      const line = mod.success?.(current);
      const pool = firstTry ? PRAISE : PRAISE_AFTER_EFFORT;
      const praise = pick(line ? pool.filter((x) => !/^(Oui|Exactement)/.test(x)) : pool);
      // La voix enregistrée par le parent remplace parfois l'encouragement de Plume.
      const clip = firstTry ? "bravo" : "effort";
      const parent = voice.has(clip) && Math.random() < 0.5;
      const text = parent ? (line ?? "") : !line ? praise : firstTry && Math.random() < 0.6 ? line : `${line} ${praise}`;
      const spoken = speech.say(text).then(() => (parent ? voice.play(clip) : undefined));
      if (aMusique(text)) void spoken.then(direFini); else direFini();
      Promise.all([spoken, fin, partyP.then((pa) => pa.done)]).then(() => partyP).then((pa) => { pa.end(); return sleep(250); }).then(() => { index++; next(); });
    } else {
      attempts++; erreurs++; summary.errors++; errorsInRow++;
      sfx.soft();
      if (el) wobble(el);
      hote?.expr("doux", false, 1800);
      if (errorsInRow >= 4) { errorsInRow = 0; offerCalm(); return; }
      if (attempts >= 3) giveHint(4, true);
      else if (attempts === 2) giveHint(Math.max(hints + 1, 2), true);
      else { const dit = speech.say(retry ?? pick(RETRY)); if (current.relire !== "aide") redireReponses(dit); }
    }
  }

  /** erreur : l'aide vient d'une erreur, qu'elle redit d'abord */
  function giveHint(target?: number, erreur = false) {
    if (!alive) return;
    if (scene) {
      indicesScene = Math.min(4, target ?? indicesScene + 1);
      const t = scene.indice(indicesScene);
      hote?.expr("pensif", false, 2600);
      if (t) { consigneEnCours = false; void speech.say(t); }
      return;
    }
    if (!current || locked) return;
    if (ecoute && target === undefined) { coucou(); return; } // Plume pose encore la question
    stopReading(); aLire = "";
    reveiller();
    hints = Math.min(4, target ?? hints + 1);
    aides = Math.max(aides, hints);
    const text = mod.hint(current, hints, view);
    hote?.expr("pensif", false, 2600);
    if (text) { const dit = speech.say(text); if (hints < 4 && (!current.relire || (current.relire === "aide" && !erreur))) redireReponses(dit); }
  }

  function offerCalm() {
    const ov = h("div", { class: "overlay" },
      h("div", { class: "sheet" },
        h("div", { class: "sheet-perso", html: imgPerso("plume-pense") }),
        h("p", { class: "title", style: "font-size:28px;margin:0" }, "On fait une petite pause avec Pico ?"),
        h("div", { class: "row" },
          h("button", { type: "button", class: "bigbtn", onclick: () => { ov.remove(); exit(summary.items > 0 ? summary : null, "calm"); } }, "Oui, une pause"),
          h("button", { type: "button", class: "bigbtn alt", onclick: () => { fermer(); giveHint(Math.max(hints + 1, 2)); } }, "Je continue"))));
    ouvrir(ov);
    speech.say("Ce n'est pas facile ! On fait une petite pause avec Pico, ou tu continues ?");
  }

  function askExit() {
    if (fenetre) return;
    // la question et les réponses se taisent : sinon, une réponse coupait « Tu veux revenir à la carte ? »
    const coupee = ecoute, exercice = current, dansExercice = !scene && !locked, reste = dansExercice ? aLire : "", phrase = dansExercice && !readingOptions ? speech.phrase : "";
    stopReading();
    const ov = h("div", { class: "overlay" },
      h("div", { class: "sheet" },
        h("p", { class: "title", style: "font-size:28px;margin:0" }, "Revenir à la carte ?"),
        h("div", { class: "row" },
          // pendant la scène de la fin, les exercices sont faits : la partie compte comme finie (la gommette arrive)
          h("button", { type: "button", class: "bigbtn", onclick: () => { ov.remove(); finish(!clos); } }, "Oui"),
          // ce que la fenêtre a coupé se redit : la consigne d'une scène ; dans un exercice, la question, les réponses, ou la phrase
          // que Plume disait (sa présentation, une aide, une étape). Avec « Répondre après la question », tout s'éveille après
          h("button", { type: "button", class: "bigbtn alt", onclick: () => {
            const sc = scene, consigne = consigneEnCours;
            fermer();
            if (sc) { if (consigne) redireScene(sc); else sc.reprendre?.(); }
            else if (current !== exercice || locked) return;
            else if (coupee && ecoute) sayPrompt();
            else if (reste === "question" || !phrase) reprendreLecture(reste);
            else { aLire = reste; const run = reading; void speech.say(phrase).then(() => { if (run === reading && alive && !locked && !fenetre) reprendreLecture(reste); }); }
          } }, "Non, je reste"))));
    ouvrir(ov);
    speech.say("Tu veux revenir à la carte ?");
  }

  let finished = false;
  function finish(early = false) {
    if (finished) return;
    finished = true;
    exit(summary.items > 0 ? summary : null, early ? "early" : "done");
  }
  function exit(s: RoundSummary | null, why: ExitReason) {
    alive = false;
    app.addMinutes(mod.domain, Date.now() - t0, mod.id);
    p.stairs[mod.id] = plusHaut ?? stair;
    app.save();
    onExit(s, why);
  }

  queueMicrotask(() => { void jouerScene(mod.ouverture).then(() => { if (alive) void next(); }); });
  return { el: screen, cleanup: () => { alive = false; hote?.fin(); clearTimeout(finEcoute); } };
}

// ---------- Cadre habité : hôte, décor léger ----------
const imgPerso = (nom: string, cls = "") => {
  const im = PERSONNAGES[nom];
  return im ? `<img class="${cls}" src="${urlImage(`illustrations/${im.fichier}`)}" alt="" draggable="false">` : "";
};
export type Expression = "content" | "rieur" | "doux" | "pensif";
const EXPRESSIONS: Expression[] = ["content", "rieur", "doux", "pensif"];
// L'hôte de l'activité (Plume sur le Port : elle est déjà le bouton d'indice, on ne la montre pas deux fois).
export function hoteActivite(nom: string): { el: HTMLElement; expr: (e: Expression, saut?: boolean, ms?: number) => void; fin: () => void } | null {
  if (nom === "plume" || !PERSONNAGES[`${nom}-content`]) return null;
  // livraison 4 : l'hôte respire doucement et cligne des yeux (le calme « yeux fermés » passe un instant par-dessus)
  const el = h("div", { class: "hote", "data-hote": nom, "data-expr": "content", "aria-hidden": "true",
    html: EXPRESSIONS.map((e) => imgPerso(`${nom}-${e}`, `hote-${e}`)).join("") + imgPerso(`${nom}-cligne`, "hote-cligne") });
  let retour: ReturnType<typeof setTimeout> | undefined;
  const expr = (e: Expression, saut = false, ms = 0) => {
    clearTimeout(retour);
    el.dataset.expr = e;
    const cls = saut ? "saute" : e === "doux" ? "penche" : "";
    el.classList.remove("saute", "penche");
    if (cls) { void el.offsetWidth; el.classList.add(cls); }
    if (ms) retour = setTimeout(() => { el.dataset.expr = "content"; }, ms);
  };
  return { el, expr, fin: () => clearTimeout(retour) };
}
// Décor léger derrière le jeu : l'île dessinée, très voilée ; sinon la couleur claire de l'île.
// Les écrans à part (dessin, miroir, drapeau de mon île, histoires) prennent le même cadre que les activités :
// la couleur et le dessin estompé de leur île, la matière album des cartes et des boutons (livraison 3).
export function habillerEcran(screen: HTMLElement, ile: IleId): HTMLElement {
  screen.classList.add("cadre-act", "a-part");
  screen.dataset.ile = ile;
  const a = accent(ile);
  if (a) screen.style.cssText += `;${a}`;
  screen.prepend(decorActivite(ile));
  return screen;
}
export function decorActivite(ile: string): HTMLElement {
  const d = DECORS_ILES[ile];
  const fond = d ? `background-image:linear-gradient(180deg,rgba(255,247,234,.80) 0%,rgba(255,247,234,.90) 55%,rgba(255,247,234,.94) 100%),url("${urlImage(`illustrations/${d.base.fichier}`)}")` : "";
  return h("div", { class: `cadre-decor${d ? " dessine" : ""}`, "aria-hidden": "true", style: fond || null });
}

// Matière album des éléments de jeu dans le cadre (cartes, tuiles, panneaux, boutons, fenêtres). Spécificité d'une
// seule classe (:where) et placée AVANT les styles des écrans (main.ts) : les états des activités (carte lue « saying »,
// boîte survolée, tapis roulant…) gardent toujours le dessus.
export const PEAU_ACTIVITE_CSS = `
:where(.cadre-act) .card,:where(.cadre-act) .tile,:where(.cadre-act) .panel,:where(.cadre-act) .speak{border-color:var(--bord);box-shadow:var(--ombre-douce),var(--ombre-reflet)}
:where(.cadre-act) .card,:where(.cadre-act) .tile,:where(.cadre-act) .speak{background:linear-gradient(180deg,#FFFFFF 0%,var(--papier) 70%,#FBF3E4 100%)}
:where(.cadre-act) .panel{background:var(--papier)}
:where(.cadre-act) .card.right,:where(.cadre-act) .tile.right{border-color:var(--juste);box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) var(--juste-halo),var(--ombre-douce)}
:where(.cadre-act) .slot{border-color:var(--bord);background:rgba(255,253,248,.6)}
:where(.cadre-act) .bigbtn{background:linear-gradient(180deg,${"#16808A"} 0%,var(--ile-port-fonce) 60%);box-shadow:0 3px 0 rgba(13,90,96,.35);transition:transform var(--duree-moyen) var(--courbe-rebond)}
:where(.cadre-act) .bigbtn:active{transform:translateY(2px) scale(.97);transition-duration:var(--duree-appui)}
:where(.cadre-act) .bigbtn.alt{background:linear-gradient(180deg,#FFFFFF 0%,var(--surface) 60%);color:var(--encre);border:2.5px solid var(--bord);box-shadow:var(--ombre-posee)}
:where(.cadre-act) .sheet{background:var(--papier);border:3px solid var(--bord);box-shadow:var(--ombre-haute);border-radius:var(--rayon-grand)}
`;

// Ce qui répond aux appuis de l'enfant dans un exercice (le plus extérieur seulement : une carte, pas son image).
const CIBLES = "button,[role=button],.card,.tile,.pad,[data-t],[data-c],[data-n]";
// (une scène qu'on touche pour réécouter n'est pas une réponse : elle ne pâlit pas pendant la question)
const REPONSES = `:is(${CIBLES}):not(:is(${CIBLES}) *):not([aria-disabled="true"]):not([data-adulte]):not([data-reecouter])`;
export const CADRE_CSS = `
.fondu{position:absolute;inset:0;z-index:100;pointer-events:none}
.garde-appui{position:fixed;inset:0;z-index:2147483000;background:transparent;touch-action:none;-webkit-tap-highlight-color:transparent}
.cadre-act{isolation:isolate;background:var(--creme)}
.cadre-decor{position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,var(--accent-clair,var(--creme)) 0%,var(--creme) 62%)}
.cadre-decor.dessine{background-size:cover;background-position:center 40%}
.cadre-act .top{padding-top:max(10px,calc(var(--u) * 18))}
.cadre-act .bottom{position:relative;min-height:calc(var(--cible-bouton) * 1.22);align-items:flex-end}
.cadre-act .dot{background:var(--sable);box-shadow:inset 0 2px 0 rgba(122,86,50,.18)}
.cadre-act .dot.done{background:var(--accent,var(--ile-port-vif));box-shadow:inset 0 -2px 0 rgba(0,0,0,.12)}
.cadre-act .dot.cur{background:var(--papier);border-color:var(--accent,var(--ile-port-vif));box-shadow:var(--ombre-posee)}
.cadre-act .tip{background:var(--papier);border:2px solid var(--bord);border-radius:var(--rayon-moyen);box-shadow:var(--ombre-posee);color:var(--encre);font:var(--texte-adulte);margin-left:calc(var(--u) * 150)}
.a-rond.indice{overflow:visible;background:radial-gradient(circle at 34% 28%,#FFFFFF 0%,var(--ile-port-clair) 62%,#B8E6EA 100%);border-color:#A9DFE3}
.a-rond.indice img{width:128%;height:auto;margin:-6% -4% 0 0;pointer-events:none}
.hote{position:absolute;left:0;bottom:max(6px,calc(var(--u) * 10));height:max(110px,calc(var(--u) * 168));aspect-ratio:var(--hote-ratio,0.78);pointer-events:none;transform-origin:50% 100%}
.hote img{position:absolute;left:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:0;transition:opacity var(--duree-court) var(--courbe-douce)}
.hote[data-expr=content] .hote-content,.hote[data-expr=rieur] .hote-rieur,.hote[data-expr=doux] .hote-doux,.hote[data-expr=pensif] .hote-pensif{opacity:1}
.hote.saute{animation:hote-saute var(--duree-long) var(--courbe-rebond)}
.hote.penche{animation:hote-penche var(--duree-long) var(--courbe-douce)}
@keyframes hote-saute{0%,100%{transform:translateY(0)}45%{transform:translateY(-6%) scale(1.02)}}
@keyframes hote-penche{0%,100%{transform:rotate(0)}40%{transform:rotate(-3.5deg)}75%{transform:rotate(1.5deg)}}
.hote img{transform-origin:50% 100%;animation:hote-respire ${MOUVEMENTS.respiration}ms ${MOUVEMENTS.courbes.calme} infinite alternate}
@keyframes hote-respire{from{transform:scale(1,1)}to{transform:scale(1.008,1.018)}}
.hote .hote-cligne{transition:none}
.hote[data-expr=content] .hote-cligne{animation:hote-respire ${MOUVEMENTS.respiration}ms ${MOUVEMENTS.courbes.calme} infinite alternate,hote-cligne ${MOUVEMENTS.clignement}ms steps(1,end) -2.4s infinite}
@keyframes hote-cligne{0%,96.9%{opacity:0}97%,99.4%{opacity:1}99.5%,100%{opacity:0}}
.hote[data-hote=mona]{--hote-ratio:1.3}.hote[data-hote=kiki]{--hote-ratio:1.2}.hote[data-hote=octave],.hote[data-hote=octave-volcan],.hote[data-hote=pico]{--hote-ratio:0.87}.hote[data-hote=bip]{--hote-ratio:0.83}
.hote{transition:opacity var(--duree-moyen) var(--courbe-douce)}.hote.efface{opacity:0}
.scene-partie{display:contents}
.sheet-perso{width:max(110px,calc(var(--u) * 150));aspect-ratio:245/234}
.sheet-perso img{width:100%;height:100%;object-fit:contain}
.a-rond,.a-pastille,.a-carte,.a-bulle{transition:transform var(--duree-moyen) var(--courbe-rebond),box-shadow var(--duree-appui) var(--courbe-douce)}
.a-rond:active,.a-pastille:active,.a-carte:active,.a-bulle:active{transition-duration:var(--duree-appui);transition-timing-function:var(--courbe-douce)}
/* Lot F : « répondre après la question » (réglage du parent). Pendant que Plume pose la question, les réponses sont
   pâles (rien ne clignote) ; elles s'éveillent en douceur (host.ts, reveiller) ; l'oreille reste éclairée pendant ce temps. */
.stage.ecoute ${REPONSES}{opacity:.5;filter:saturate(.6)}
.a-rond.oreille-ecoute{box-shadow:0 0 0 max(5px,calc(var(--u) * 8)) rgba(255,193,69,.5),var(--ombre-posee)}
`;

export function stickerFor(mod: ActivityModule<any>, s: RoundSummary, ctx: Ctx) { return mod.sticker(s, ctx); }
