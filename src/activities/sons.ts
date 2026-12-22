// Île des Mots — « Les sons de Mona » (livraison 6, lot 2) : le son de chaque lettre, jamais son nom, avec de vrais
// enregistrements (D23). La méthode est la leçon en trois temps (Seguin, Montessori, reprise par Céline Alvarez) :
//   « C'est… » : une scène au début de la partie, qui n'est pas notée : Mona dit le son, l'enfant suit la lettre du doigt,
//     l'image repère apparaît (moto pour le son de M) ; trois sons nouveaux au plus ;
//   « Montre-moi… » : retrouver la lettre d'un son entendu ;
//   « Qu'est-ce que c'est ? » : l'enfant dit le son tout haut, puis choisit le coquillage qui le dit. L'appli n'écoute pas.
// Puis le premier son d'un mot (niveau 3), des mots composés avant d'être lus (niveaux 4 à 6), les sons à deux lettres
// (niveau 5). Les lettres sont en capitales ; la minuscule s'ajoute à partir du niveau 3. L'enfant ne voit jamais une
// lettre qu'il n'a pas rencontrée. Le suivi son par son (sons.ts) avance ici ; le parent confirme les sons connus (D24).
import type { ActivityModule, Ctx, Item, ScenePartie, View } from "../host";
import type { Guide } from "../screens/planche";
import type { Rng } from "../core";
import { app } from "../app";
import { emoji } from "../lexique";
import { nombreDeChoix, premiersPas } from "../parcours";
import { longPress } from "../screens/common";
import { sfx } from "../services";
import { MOTS_SONS, PREMIERS_MOTS, REPERES, aApprendre, aReviser, capitale, defendable, estDigramme, jourDe, noterSon, presentes, resteDuJour, type MotSons } from "../sons";
import { groupeATracer, type Glyphe } from "../traces";
import { glow, h, icon, sleep } from "../ui";
import { imgHTML } from "../design/dessins";
import { son } from "../voix";
import { phrasesTrace, seanceDe, svgModele, tracer, zoneTrace, type SeanceTrace } from "./trace_commun";

export type Kind = "montrer" | "chasse" | "dire" | "tracer" | "premier" | "composer" | "lire";
export interface SonItem extends Item {
  kind: Kind;
  /** le son travaillé, ou le mot (composer, lire) */
  cible: string;
  /** les sons proposés (montrer, dire, premier) */
  choix?: string[];
  /** la minuscule à côté de la capitale (à partir du niveau 3) */
  script?: boolean;
  guide?: Guide;
  /** premier son : le mot entendu et son image */
  mot?: string; e?: string;
  /** composer, lire : le mot et ses sons */
  motSons?: MotSons;
  /** les lettres mobiles (composer), les cartes de la chasse */
  tuiles?: string[];
  images?: MotSons[];
  /** un son en cours d'apprentissage : le jour, pour que l'exercice revienne chaque jour (voir identity) */
  jour?: string;
}

// ---------- Ce que dit Mona ----------
// Les morceaux de phrase qui attendent un son ou un mot finissent par « … » : devant deux-points, la voix prononce parfois
// la consonne muette (« dite », « danse »).
const comme = (g: string) => `${son(g)}, comme dans… ${REPERES[g].mot}.`;
const sons2 = (gp: readonly string[]) => gp.map(son).join(" ");
const Maj = (m: string) => m.charAt(0).toUpperCase() + m.slice(1);
export const PHRASES_SONS = {
  lecon: (g: string, i: number) => (estDigramme(g)
    ? `Voici un son qui s'écrit avec deux lettres. C'est : ${son(g)}. Écoute encore : ${son(g)}. Suis les lettres avec ton doigt.`
    : `${i ? "Voici un autre son." : "Voici un son."} C'est : ${son(g)}. Écoute encore : ${son(g)}. Suis la lettre avec ton doigt.`),
  leconAide: (g: string) => `Écoute encore : ${son(g)}.`,
  comme,
  montrer: (g: string) => `Montre-moi : ${son(g)}.`,
  montrerDeux: (g: string) => `Cherche deux lettres, pour un seul son. Montre-moi : ${son(g)}.`,
  chasse: (g: string) => `Trouve trois fois : ${son(g)}.`,
  dire: "Dis tout haut le son de cette lettre. Puis cherche le coquillage qui dit pareil.",
  direDeux: "Dis tout haut le son de ces deux lettres. Puis cherche le coquillage qui dit pareil.",
  tracer: (g: string) => (estDigramme(g) ? `Trace les deux lettres, en disant : ${son(g)}.` : `Trace la lettre, en disant : ${son(g)}.`),
  premier: (m: string) => `Écoute : ${m}. Quel son entends-tu au début ?`,
  composer: (m: string) => `Écoute : ${m}. Pose les lettres, un son après l'autre.`,
  lire: "Lis bien ce mot, un son après l'autre. Puis touche la bonne image.",
  bravo: (g: string) => `Oui ! ${comme(g)}`,
  // les réponses qui ne sont pas la bonne : ce que l'enfant a touché, puis ce qu'on cherche
  erreurLettre: (autre: string, g: string) => `${estDigramme(autre) ? "Ces lettres disent" : "Cette lettre dit"}… ${son(autre)}. Montre-moi : ${son(g)}.`,
  erreurCoquillage: (autre: string, g: string) => `Ce coquillage dit… ${son(autre)}. ${estDigramme(g) ? "Regarde bien les deux lettres" : "Regarde bien la lettre"}, et écoute encore.`,
  erreurPremier: (autre: string, m: string) => `${estDigramme(autre) ? "Ces lettres disent" : "Cette lettre dit"}… ${son(autre)}. Écoute bien le début de : ${m}.`,
  erreurMot: (gp: readonly string[], m: string) => `Tu as écrit : ${sons2(gp)}. On cherche : ${m}.`,
  erreurImage: (autre: string) => `Ça, c'est : ${autre}. Relis le mot, un son après l'autre.`,
  // les aides
  repere: (g: string) => `Pense à l'image : ${comme(g)}`,
  laBonne: "C'est celle qui brille.",
  coquille: "C'est le coquillage qui brille.",
  cestLeSon: (g: string) => `Le son de cette lettre, c'est : ${son(g)}. Cherche le coquillage qui le dit.`,
  cestLeSonDeux: (g: string) => `Le son de ces deux lettres, c'est : ${son(g)}. Cherche le coquillage qui le dit.`,
  chasseEncore: "Regarde bien la forme des lettres. Elles sont parfois en grand, parfois en petit.",
  debut: (m: string) => `Dis le mot tout doucement : ${m}. Écoute bien le début.`,
  premierSon: (g: string) => `Le premier son, c'est : ${son(g)}. ${estDigramme(g) ? "Cherche ses deux lettres" : "Cherche sa lettre"}.`,
  lesSons: (gp: readonly string[]) => `Écoute les sons : ${sons2(gp)}.`,
  jePose: "Je pose une lettre. À toi pour la suite.",
  poseCelle: "Pose la lettre qui brille.",
  lireDebut: (g: string) => `Le mot commence par : ${son(g)}. Continue, un son après l'autre.`,
};
const PART_SONS_NEUFS = 0.6;
const APPUI_ADULTE = 1200; // comme le cadenas de l'espace parent : un doigt d'enfant qui traîne ne valide rien
const TEMPS_DE_DIRE = 2600; // le temps de répondre tout haut, avant que les coquillages parlent

// ---------- Dessins ----------
export const glypheSon = (g: string): Glyphe => groupeATracer(capitale(g), 26)!;
/** La lettre (ou les deux lettres) d'un son, en capitales, dessinée comme son modèle à tracer. */
export function svgSon(g: string, trait = 12): string {
  const gl = glypheSon(g), c = gl.cadre;
  if (g === "é") {
    // le trait d'une carte est plus épais que celui du modèle : l'accent monte un peu, pour ne pas toucher le E
    const prims = gl.prims.map((p, i) => (i === gl.prims.length - 1 ? { t: "path" as const, d: "M62 -12 L48 -4" } : p));
    return svgModele({ ...gl, prims }, { trait, cadre: "0 -20 104 118" });
  }
  return svgModele(gl, { trait, cadre: c ? `${c.x} -4 ${c.l} 104` : "2 -4 96 104" });
}
const COQUILLES = [{ id: "corail", nom: "corail" }, { id: "or", nom: "doré" }, { id: "lagon", nom: "bleu" }];
const nomLettre = (g: string) => (estDigramme(g) ? `Les lettres ${capitale(g)}` : `La lettre ${capitale(g)}`);
function lettre(g: string, script?: boolean): string {
  return `<span class="sn-cap${estDigramme(g) ? " deux" : ""}">${svgSon(g)}</span>${script ? `<span class="sn-min reading">${g}</span>` : ""}`;
}
/** Une planche à la forme de la lettre : carrée, ou plus large pour deux lettres. */
function cadrer(zone: HTMLElement, g: string) {
  const c = glypheSon(g).cadre;
  zone.classList.toggle("tr-mot", !!c);
  if (c) zone.style.setProperty("--forme", String(c.l / c.h));
}
const etiquetteTrace = (g: string) => (estDigramme(g) ? "Les deux lettres à tracer avec le doigt" : "La lettre à tracer avec le doigt");

// ---------- Exercices ----------
// Des lettres ou des sons proches : à éviter au début, à chercher ensuite.
const PROCHES: Record<string, string[]> = {
  a: ["an", "o"], i: ["é", "u"], o: ["ou", "on", "u"], u: ["ou", "i", "é"], "é": ["i", "u"], l: ["r"], m: ["n"], r: ["l"], s: ["ch", "f"], p: ["b", "t", "d"],
  t: ["d", "p"], f: ["v", "s"], v: ["f"], n: ["m"], d: ["t", "b"], ch: ["j", "s", "c"], j: ["ch", "i"], ou: ["o", "u", "on", "oi"], on: ["o", "n", "ou", "an"],
  e: ["u", "o"], b: ["d", "p"], c: ["g", "ch"], g: ["c", "o"], an: ["a", "n", "on", "in"], in: ["i", "n", "an"], oi: ["o", "i", "ou"],
};
interface Banque { neufs: string[]; sus: string[]; tous: string[] }
function banque(p: Ctx["profile"]): Banque {
  // seulement les sons que la leçon a présentés ; tout au début (ou si la leçon n'a pas pu se jouer), les trois premiers
  const sus = aReviser(p), vus = presentes(p), neufs = sus.length + vus.length >= 3 ? vus : aApprendre(p);
  return { neufs, sus, tous: [...sus, ...neufs] };
}
/** Un son à travailler : un nouveau, sept fois sur dix ; sinon un son connu, en révision. */
function choisir(b: Banque, r: Rng, ok: (g: string) => boolean = () => true): string | null {
  const a = b.neufs.filter(ok), c = b.sus.filter(ok);
  if (!a.length && !c.length) return null;
  return a.length && (!c.length || r.next() < 0.7) ? r.pick(a) : r.pick(c);
}
/** D'autres sons de la banque : d'abord des sons bien différents ou, avec « piege », ceux qui ressemblent. */
function autres(g: string, n: number, b: Banque, r: Rng, o: { piege?: boolean; sauf?: string[] } = {}): string[] {
  const reste = b.tous.filter((x) => x !== g && !defendable(x, g) && !(o.sauf ?? []).includes(x));
  const proches = r.shuffle(reste.filter((x) => (PROCHES[g] ?? []).includes(x))), loin = r.shuffle(reste.filter((x) => !(PROCHES[g] ?? []).includes(x)));
  return (o.piege ? [...proches, ...loin] : [...loin, ...proches]).slice(0, n);
}
const base = (level: number) => ({ level, script: level >= 3 });
function montrerItem(g: string, level: number, b: Banque, r: Rng, ctx: Ctx): SonItem {
  const deux = estDigramme(g), competence = deux ? "LECT.DIGRAMME" : "LECT.SON.MONTRER";
  const n = level <= 1 ? 2 : nombreDeChoix(ctx.profile, competence, 3);
  const choix = r.shuffle([g, ...autres(g, n - 1, b, r, { piege: level >= 4 || deux })]);
  return { ...base(level), kind: "montrer", cible: g, choix, form: "symbole", guess: 1 / choix.length, skill: competence, difficulty: (deux ? 0.6 : -1) + (n - 2) * 0.2 + (level >= 4 ? 0.2 : 0),
    prompt: deux ? PHRASES_SONS.montrerDeux(g) : PHRASES_SONS.montrer(g) };
}
function chasseItem(g: string, level: number, b: Banque, r: Rng): SonItem {
  // la minuscule seule (à partir du niveau 3) : un I et un l sont la même barre à l'écran, jamais ensemble
  const sauf = level >= 3 ? (g === "i" ? ["l"] : g === "l" ? ["i"] : []) : [];
  const intrus = autres(g, 2, b, r, { sauf }), tuiles = r.shuffle([g, g, g, intrus[0], intrus[1] ?? intrus[0], intrus[0]]);
  return { ...base(level), kind: "chasse", cible: g, tuiles, form: "manipulation", guess: 0.05, skill: estDigramme(g) ? "LECT.DIGRAMME" : "LECT.SON.MONTRER", difficulty: estDigramme(g) ? 0.5 : -0.7, prompt: PHRASES_SONS.chasse(g) };
}
function direItem(g: string, level: number, b: Banque, r: Rng, ctx: Ctx): SonItem {
  const n = level <= 2 ? 2 : nombreDeChoix(ctx.profile, "LECT.SON.DIRE", 3);
  const choix = r.shuffle([g, ...autres(g, n - 1, b, r)]);
  return { ...base(level), kind: "dire", cible: g, choix, form: "symbole", guess: 1 / choix.length, skill: "LECT.SON.DIRE", difficulty: (estDigramme(g) ? 0.4 : -0.6) + (n - 2) * 0.2, pause: TEMPS_DE_DIRE,
    prompt: estDigramme(g) ? PHRASES_SONS.direDeux : PHRASES_SONS.dire };
}
function tracerItem(g: string, level: number): SonItem {
  return { ...base(level), kind: "tracer", cible: g, guide: level >= 4 ? "leger" : "fort", form: "manipulation", guess: 0, skill: "LECT.SON.TRACER", difficulty: estDigramme(g) ? 0 : -0.6, prompt: PHRASES_SONS.tracer(g) };
}
function premierItem(level: number, b: Banque, r: Rng, ctx: Ctx): SonItem | null {
  const g = choisir(b, r, (x) => PREMIERS_MOTS[x].length > 0);
  if (!g) return null;
  const { mot, e } = r.pick(PREMIERS_MOTS[g]);
  // pas de lettre que l'enfant pourrait défendre : le o ou le u d'« ours », le c de « chat », ni « ou » pour « olive »
  const sauf = b.tous.filter((x) => (g.length > 1 ? g.includes(x) || (x.length > 1 && x[0] === g[0]) : x.length > 1 && x[0] === g));
  const n = nombreDeChoix(ctx.profile, "LECT.PHONO.PHONEME", 3);
  const choix = r.shuffle([g, ...autres(g, n - 1, b, r, { sauf })]);
  return { ...base(level), kind: "premier", cible: g, mot, e, choix, form: "symbole", guess: 1 / choix.length, skill: "LECT.PHONO.PHONEME", difficulty: 0.4, prompt: PHRASES_SONS.premier(mot) };
}
const lisibles = (b: Banque, min: number, max: number) => MOTS_SONS.filter((m) => m.gp.length >= min && m.gp.length <= max && m.gp.every((g) => b.tous.includes(g)));
function composerItem(level: number, mots: MotSons[], b: Banque, r: Rng): SonItem | null {
  if (mots.length < 2) return null; // un seul mot : il reviendrait à chaque fois
  const m = r.pick(mots), n = m.gp.length;
  const plus = b.tous.filter((x) => !m.gp.includes(x) && !m.gp.some((g) => defendable(x, g)));
  const proches = m.gp.flatMap((g) => PROCHES[g] ?? []).filter((x) => plus.includes(x));
  const intrus = [...new Set([...(level >= 5 ? r.shuffle(proches).slice(0, 1) : []), ...r.shuffle(plus)])].slice(0, 2);
  return { ...base(level), kind: "composer", cible: m.mot, motSons: m, tuiles: r.shuffle([...m.gp, ...intrus]), form: "manipulation", guess: 0,
    skill: m.gp.some(estDigramme) && level === 5 ? "LECT.DIGRAMME" : "LECT.MOT.COMPOSER", difficulty: 0.3 + n * 0.22 + (m.gp.some(estDigramme) ? 0.15 : 0), prompt: PHRASES_SONS.composer(m.mot) };
}
function lireItem(level: number, mots: MotSons[], r: Rng): SonItem | null {
  if (mots.length < 4) return null;
  const m = r.pick(mots);
  // une image dont le mot commence pareil, si possible : il faut lire jusqu'au bout
  const reste = r.shuffle(mots.filter((x) => x !== m && x.e !== m.e)), pareil = reste.filter((x) => x.gp[0] === m.gp[0]).slice(0, 1);
  const images = r.shuffle([m, ...[...new Set([...pareil, ...reste])].slice(0, 2)]);
  return { ...base(level), kind: "lire", cible: m.mot, motSons: m, images, form: "symbole", guess: 1 / 3, skill: "LECT.MOT.LIRE", difficulty: 0.9 + m.gp.length * 0.15, prompt: PHRASES_SONS.lire };
}

/** Les exercices simples sur un son : montrer, retrouver, tracer, et la chasse à partir du niveau 2. */
function simple(level: number, b: Banque, r: Rng, ctx: Ctx, ok?: (g: string) => boolean): SonItem {
  const g = choisir(b, r, ok) ?? choisir(b, r)!;
  const x = r.next();
  if (level <= 1) return x < 0.45 ? montrerItem(g, level, b, r, ctx) : x < 0.75 ? direItem(g, level, b, r, ctx) : tracerItem(g, level);
  return x < 0.3 ? montrerItem(g, level, b, r, ctx) : x < 0.5 ? chasseItem(g, level, b, r) : x < 0.8 ? direItem(g, level, b, r, ctx) : tracerItem(g, level);
}
/** Un exercice du niveau, au hasard ; mais d'abord, plus d'une fois sur deux, ce qu'il reste à faire aujourd'hui avec les
 *  sons à apprendre (montrer, puis retrouver) : sans cela, aux niveaux des mots, un son nouveau ne revenait presque plus. */
function tirer(level: number, b: Banque, r: Rng, ctx: Ctx): SonItem {
  const reste = resteDuJour(ctx.profile, ctx.now);
  if (reste.length && r.next() < PART_SONS_NEUFS) {
    const { g, quoi } = r.pick(reste);
    if (quoi === "dire") return direItem(g, level, b, r, ctx);
    return level >= 2 && r.next() < 0.35 ? chasseItem(g, level, b, r) : montrerItem(g, level, b, r, ctx);
  }
  if (level <= 2) return simple(level, b, r, ctx);
  const x = r.next();
  if (level === 3) return (x < 0.5 ? premierItem(level, b, r, ctx) : null) ?? simple(level, b, r, ctx);
  if (level === 4) return (x < 0.55 ? composerItem(level, lisibles(b, 2, 3), b, r) : null) ?? (x < 0.7 ? premierItem(level, b, r, ctx) : null) ?? simple(level, b, r, ctx);
  if (level === 5) {
    const dig = b.tous.some(estDigramme);
    if (x < 0.35 && dig) return r.next() < 0.75 ? montrerItem(choisir(b, r, estDigramme)!, level, b, r, ctx) : chasseItem(choisir(b, r, estDigramme)!, level, b, r);
    const mots = lisibles(b, 2, 5), avec = mots.filter((m) => m.gp.some(estDigramme));
    return (x < 0.7 ? composerItem(level, avec.length >= 2 ? avec : mots, b, r) : null) ?? simple(level, b, r, ctx);
  }
  const longs = lisibles(b, 4, 5), mots = longs.length >= 2 ? longs : lisibles(b, 2, 5);
  return (x < 0.42 ? composerItem(level, mots, b, r) : x < 0.75 ? lireItem(level, lisibles(b, 3, 5), r) : x < 0.85 ? premierItem(level, b, r, ctx) : null) ?? simple(level, b, r, ctx);
}

// ---------- La leçon « C'est… » ----------
function lecon(neufs: string[], ctx: Ctx, dire: (t: string) => Promise<void>): ScenePartie {
  let i = 0, etape = 0, occupe = false, finir: () => void = () => {};
  const fin = new Promise<void>((r) => { finir = r; });
  const bande = h("div", { class: "sn-bande", "aria-hidden": "true" }, ...neufs.map((g) => h("span", { class: `sn-etape${estDigramme(g) ? " deux" : ""}`, html: svgSon(g, 11) })));
  const zone = zoneTrace(), repere = h("div", { class: "sn-repere", "aria-hidden": "true" });
  const el = h("div", { class: "sn-lecon" }, bande, h("div", { class: "sn-lecon-jeu" }, zone, repere));
  const vue: View = { stage: el, rng: ctx.rng, say: dire, hintStep: () => etape, answer: (_ok, _el, retry) => { if (retry) void dire(retry); } };
  let seance: SeanceTrace | null = null;
  const marquer = () => Array.from(bande.children).forEach((x, j) => { x.classList.toggle("fait", j < i); x.classList.toggle("courant", j === i); });
  function presenter() {
    const g = neufs[i];
    marquer(); repere.replaceChildren(); repere.classList.remove("la"); cadrer(zone, g);
    if (seance) seance.suivant(glypheSon(g));
    else seance = tracer(vue, zone, glypheSon(g), { hote: "Mona", guide: "fort", demo: true, label: etiquetteTrace(g), reussite: () => void apres() });
    redire(seance, g, dire);
  }
  // la lettre est tracée : l'image repère apparaît, Mona redit le son, puis vient le son suivant
  async function apres() {
    if (occupe) return;
    occupe = true;
    const g = neufs[i];
    noterSon(ctx.profile, g, "vu", true, Date.now());
    app.save(); // même si la leçon s'arrête là, ce son-ci a été présenté
    repere.innerHTML = emoji(REPERES[g].e);
    repere.classList.add("la");
    sfx.hop();
    await dire(comme(g));
    await sleep(500);
    occupe = false;
    if (++i >= neufs.length) { i = neufs.length - 1; Array.from(bande.children).forEach((x) => x.classList.add("fait")); finir(); return; }
    if (!el.isConnected) return; // l'écran est quitté : la leçon reprendra une autre fois
    etape = 0;
    presenter();
    void dire(PHRASES_SONS.lecon(neufs[i], i));
  }
  presenter();
  return {
    nom: "lecon-sons", el, fin,
    get texte() { return PHRASES_SONS.lecon(neufs[i], i); },
    astuce: "dites le son, pas le nom de la lettre : « mmm », pas « ème ». Suivez la lettre du doigt ensemble.",
    indice() {
      // l'hôte compte les aides de toute la scène ; ici, elles repartent de la première à chaque lettre
      if (occupe || !seance) return PHRASES_SONS.leconAide(neufs[i]);
      etape = Math.min(4, etape + 1);
      if (etape < 4) return seance.aide(etape);
      // quatrième aide : le crayon trace la lettre, et la leçon continue
      const s = seance, texte = s.aide(3), etait = i;
      void s.planche.demo().then(() => { if (!s.fini && i === etait) { s.fini = true; s.planche.desactiver(); void apres(); } });
      return texte;
    },
  };
}
/** Le son est redit quand l'enfant pose le doigt sur la lettre (une fois par lettre). La planche de la leçon sert à toutes
 *  les lettres : on repart toujours de son geste d'origine, même si la lettre d'avant n'a pas été touchée. */
const DEBUTS = new WeakMap<object, (() => void) | undefined>();
function redire(s: SeanceTrace, g: string, dire: (t: string) => Promise<void>) {
  if (!DEBUTS.has(s.planche)) DEBUTS.set(s.planche, s.planche.onDebut);
  const origine = DEBUTS.get(s.planche);
  s.planche.onDebut = () => { origine?.(); s.planche.onDebut = origine; void dire(`${son(g)}.`); };
}

// ---------- Les scènes des exercices ----------
function rendreCartes(item: SonItem, view: View, erreur: (autre: string) => string) {
  const row = h("div", { class: "choices sn-choix" });
  for (const g of item.choix!) {
    const b = h("button", { type: "button", class: "card sn-lettre", "data-t": g, "aria-label": nomLettre(g), html: lettre(g, item.script) });
    b.addEventListener("click", () => view.answer(g === item.cible, b, g === item.cible ? undefined : erreur(g)));
    row.appendChild(b);
  }
  view.stage.appendChild(row);
}
function rendreChasse(item: SonItem, view: View) {
  const grille = h("div", { class: "sn-chasse" });
  let reste = 3;
  item.tuiles!.forEach((g, i) => {
    // à partir du niveau 3, une carte sur deux montre la minuscule : c'est la même lettre
    const min = item.script && i % 2 === 1;
    const b = h("button", { type: "button", class: "card sn-lettre", "data-c": g, "aria-label": nomLettre(g), html: min ? `<span class="sn-min seule reading">${g}</span>` : lettre(g) });
    b.addEventListener("click", () => {
      if (b.classList.contains("trouve") || !reste) return;
      if (g !== item.cible) { view.answer(false, b, PHRASES_SONS.erreurLettre(g, item.cible)); return; }
      b.classList.add("trouve"); b.setAttribute("aria-pressed", "true");
      if (--reste) { sfx.hop(); void view.say(`${son(g)}.`); } else view.answer(true, grille);
    });
    grille.appendChild(b);
  });
  view.stage.appendChild(grille);
}
function rendreDire(item: SonItem, view: View) {
  const modele = h("div", { class: "card sn-lettre sn-modele", role: "img", "aria-label": nomLettre(item.cible), html: lettre(item.cible, item.script) });
  const question = h("div", { class: "sn-question" }, modele, h("div", { class: "sn-repere petit", "aria-hidden": "true" }));
  const row = h("div", { class: "sn-coquilles" });
  item.choix!.forEach((g, i) => {
    const teinte = COQUILLES[i];
    const b = h("button", { type: "button", class: "card sn-coquille", "data-t": g, "data-say": son(g), "aria-label": `Coquillage ${teinte.nom}`, html: imgHTML(`activites/coquille-${teinte.id}`) });
    b.addEventListener("click", () => view.answer(g === item.cible, b, g === item.cible ? undefined : PHRASES_SONS.erreurCoquillage(g, item.cible)));
    // réécouter est ici la moitié du jeu : un vrai bouton sous le coquillage, pas un petit haut-parleur dans son coin
    row.appendChild(h("div", { class: "sn-coq" }, b, h("button", { type: "button", class: "sn-ecouter", "data-ecouter": "", "aria-label": `Écouter le coquillage ${teinte.nom}`, html: icon("sound", "#12737B", 2.4) })));
  });
  const scene = h("div", { class: "sn-dire" }, question, row);
  // Mode accompagné : l'adulte a entendu le bon son. Un appui long, pour que ce bouton ne soit pas une réponse au hasard.
  if (app.data?.settings.accompanied) {
    const b = h("button", { type: "button", class: "sn-adulte", "data-adulte": "", "aria-label": "Pour l'adulte : l'enfant a dit le son tout seul (maintenir appuyé)" }, h("span", { class: "sn-jauge", "aria-hidden": "true" }), h("span", {}, "Dit tout seul"));
    longPress(b, APPUI_ADULTE, () => { item.guess = 0; item.form = "recit"; view.answer(true, modele); });
    question.appendChild(b);
  }
  view.stage.appendChild(scene);
}
interface Atelier { nettoyer(): void; poser(i: number, g: string): void; prochaine(): number; tuile(g: string): HTMLElement | undefined }
const ATELIERS = new WeakMap<HTMLElement, Atelier>();
// Les lettres mobiles : toucher une lettre la pose dans la première case libre et dit son son ; toucher une case la vide.
function rendreComposer(item: SonItem, view: View) {
  const m = item.motSons!, n = m.gp.length;
  const posees: (HTMLElement | null)[] = Array(n).fill(null);
  const cases = m.gp.map((_, i) => {
    const c = h("button", { type: "button", class: "slot sn-case", "aria-label": `Case ${i + 1}, vide` });
    c.addEventListener("click", () => { if (!fini) vider(i); });
    return c;
  });
  let fini = false, attente: ReturnType<typeof setTimeout> | undefined;
  const vider = (i: number) => {
    const t = posees[i]; if (!t) return;
    clearTimeout(attente);
    t.classList.remove("used", "glow"); t.removeAttribute("aria-disabled");
    posees[i] = null; delete cases[i].dataset.son; cases[i].replaceChildren(); cases[i].setAttribute("aria-label", `Case ${i + 1}, vide`);
  };
  const poser = (i: number, t: HTMLElement, dit = true) => {
    const g = t.dataset.c!;
    vider(i);
    posees[i] = t; t.classList.add("used"); t.setAttribute("aria-disabled", "true");
    cases[i].dataset.son = g; cases[i].innerHTML = lettre(g, item.script); cases[i].setAttribute("aria-label", `Case ${i + 1}, ${nomLettre(g).toLowerCase()}`);
    if (!posees.every(Boolean)) { if (dit) { sfx.hop(); void view.say(`${son(g)}.`); } return; }
    const ecrit = posees.map((x) => x!.dataset.c!);
    attente = setTimeout(() => {
      if (fini) return;
      if (ecrit.every((x, k) => x === m.gp[k])) { fini = true; suivre(cases, m.gp); view.answer(true, rang); return; }
      view.answer(false, rang, PHRASES_SONS.erreurMot(ecrit, m.mot));
      // les lettres bien posées restent ; les autres redescendent (celles qui sont encore fausses : une aide de Plume a pu
      // en poser une bonne entre-temps)
      attente = setTimeout(retirerFausses, 900);
    }, 150);
  };
  const retirerFausses = () => { if (!fini) posees.forEach((x, k) => { if (x && x.dataset.c !== m.gp[k]) vider(k); }); };
  const rang = h("div", { class: "row sn-cases" }, ...cases);
  // au-delà de cinq lettres, deux rangées égales en portrait
  const nt = item.tuiles!.length, tuiles = h("div", { class: `row sn-tuiles${nt > 5 ? " deux" : ""}`, style: `--n:${Math.ceil(nt / 2)}` });
  for (const g of item.tuiles!) {
    const t = h("button", { type: "button", class: "tile sn-tuile", "data-c": g, "aria-label": nomLettre(g), html: lettre(g, item.script) });
    t.addEventListener("click", () => { const i = posees.findIndex((x) => !x); if (!fini && i >= 0 && !t.classList.contains("used")) poser(i, t); });
    tuiles.appendChild(t);
  }
  const libre = (g: string) => Array.from(tuiles.querySelectorAll<HTMLElement>(".sn-tuile")).find((t) => t.dataset.c === g && !t.classList.contains("used"));
  ATELIERS.set(view.stage, {
    // les aides : les lettres mal posées redescendent d'abord, celle qu'on cherche est donc toujours libre
    nettoyer: retirerFausses,
    prochaine: () => m.gp.findIndex((g, i) => posees[i]?.dataset.c !== g),
    poser: (i, g) => { const t = libre(g); if (t) poser(i, t, false); },
    tuile: libre,
  });
  view.stage.append(h("div", { class: "sn-haut" }, h("div", { class: "pic big sn-image", html: emoji(m.e) }), h("div", { class: "panel sn-panneau" }, rang)), tuiles);
}
/** Les lettres s'éclairent l'une après l'autre pendant que Mona redit les sons du mot. */
const BREFS = new Set(["p", "t", "d", "b", "c", "g"]);
function suivre(cases: HTMLElement[], gp: readonly string[]) {
  let t = 760; // « Oui ! »
  gp.forEach((g, i) => {
    const duree = BREFS.has(g) ? 300 : 700;
    setTimeout(() => cases[i].classList.add("dit"), t);
    setTimeout(() => cases[i].classList.remove("dit"), t + duree);
    t += duree;
  });
  setTimeout(() => cases.forEach((c) => c.classList.add("dit")), t + 60);
}
function rendreLire(item: SonItem, view: View) {
  const m = item.motSons!;
  view.stage.appendChild(h("div", { class: "panel" }, h("div", { class: "word reading sn-mot", "aria-label": "Le mot à lire", html: m.gp.map((g, i) => `<span class="syl${i % 2 ? " b" : ""}">${g}</span>`).join("") })));
  const row = h("div", { class: "choices" });
  for (const x of item.images!) {
    const b = h("button", { type: "button", class: "card pickcard", "data-t": x.mot, "aria-label": "Une image", html: emoji(x.e) });
    b.addEventListener("click", () => view.answer(x === m, b, x === m ? undefined : PHRASES_SONS.erreurImage(x.mot)));
    row.appendChild(b);
  }
  view.stage.appendChild(row);
}

export const sons: ActivityModule<SonItem> = {
  id: "sons", title: "Les sons de Mona", court: "Les sons", domain: "lecture", island: "mots", host: "mona",
  maxLevel: 6, items: 6,
  skills: ["LECT.SON.MONTRER", "LECT.SON.DIRE", "LECT.SON.TRACER", "LECT.PHONO.PHONEME", "LECT.MOT.COMPOSER", "LECT.DIGRAMME", "LECT.MOT.LIRE"],
  card: `<span style="display:block;width:1.2em;height:1.2em">${svgSon("m", 11)}</span>`,
  pitch: "Les sons de Mona, pour apprendre le son des lettres.",
  startLevel: (p) => (premiersPas(p) || p.knownK < 5 ? 1 : p.knownK < 11 ? 2 : p.knownK < 15 ? 3 : 4),
  // un son en cours d'apprentissage revient chaque jour (il faut deux jours pour l'acquérir) ; un son connu, un mot ou un
  // premier son laissent d'abord la place à ceux que l'enfant n'a pas vus
  identity: (it) => `${it.kind}:${it.cible}${it.mot ? `:${it.mot}` : ""}${it.jour ? `:${it.jour}` : ""}`,

  ouverture(ctx, dire) {
    const neufs = aApprendre(ctx.profile).filter((g) => !ctx.profile.sons?.[g]?.vu);
    return neufs.length ? lecon(neufs, ctx, dire) : null;
  },

  generate(level, ctx) {
    const r = ctx.rng, b = banque(ctx.profile);
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.sons = [{ kind: "dire", cible: "m" }]).
    const voulu = (globalThis as { __archipelTest?: { sons?: { kind: Kind; cible: string }[] } }).__archipelTest?.sons?.shift();
    const it = (voulu ? impose(voulu, level, b, r, ctx) : null) ?? tirer(level, b, r, ctx);
    const surUnSon = it.kind === "montrer" || it.kind === "chasse" || it.kind === "dire" || it.kind === "tracer";
    return surUnSon && b.neufs.includes(it.cible) ? { ...it, jour: jourDe(ctx.now) } : it;
  },

  render(item, view) {
    if (item.kind === "montrer") return rendreCartes(item, view, (g) => PHRASES_SONS.erreurLettre(g, item.cible));
    if (item.kind === "chasse") return rendreChasse(item, view);
    if (item.kind === "dire") return rendreDire(item, view);
    if (item.kind === "composer") return rendreComposer(item, view);
    if (item.kind === "lire") return rendreLire(item, view);
    if (item.kind === "premier") {
      view.stage.appendChild(h("div", { class: "pic big sn-image", html: emoji(item.e!) }));
      return rendreCartes(item, view, (g) => PHRASES_SONS.erreurPremier(g, item.mot!));
    }
    const zone = zoneTrace();
    cadrer(zone, item.cible);
    view.stage.appendChild(zone);
    redire(tracer(view, zone, glypheSon(item.cible), { hote: "Mona", guide: item.guide ?? "fort", demo: item.guide !== "leger", label: etiquetteTrace(item.cible) }), item.cible, view.say);
  },

  hint(item, step, view) {
    if (item.kind === "tracer") return seanceDe(view.stage)?.aide(step) ?? item.prompt;
    if (step === 1) return item.prompt;
    const cartes = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-t]"));
    const eclairer = (texte: string) => { const c = cartes.find((x) => x.dataset.t === item.cible); if (c) glow(c); return texte; };
    // une carte de moins quand il y en a trois ; avec deux cartes, ce serait donner la réponse
    const ecarter = () => {
      const faux = cartes.filter((c) => c.dataset.t !== item.cible && c.style.opacity !== "0.25");
      if (faux.length > 1) { faux[0].style.opacity = "0.25"; faux[0].style.pointerEvents = "none"; }
    };
    if (item.kind === "montrer") {
      if (step === 2) { if (!view.stage.querySelector(".sn-repere")) view.stage.prepend(h("div", { class: "sn-repere la petit", "aria-hidden": "true", html: emoji(REPERES[item.cible].e) })); return PHRASES_SONS.repere(item.cible); }
      if (step === 3) { ecarter(); return PHRASES_SONS.leconAide(item.cible); }
      return eclairer(PHRASES_SONS.laBonne);
    }
    if (item.kind === "dire") {
      const rep = view.stage.querySelector<HTMLElement>(".sn-repere");
      if (step === 2) { if (rep) { rep.innerHTML = emoji(REPERES[item.cible].e); rep.classList.add("la"); } return `Pense à l'image : ${REPERES[item.cible].mot}.`; }
      if (step === 3) return estDigramme(item.cible) ? PHRASES_SONS.cestLeSonDeux(item.cible) : PHRASES_SONS.cestLeSon(item.cible);
      return eclairer(PHRASES_SONS.coquille);
    }
    if (item.kind === "chasse") {
      if (step === 2) return item.script ? PHRASES_SONS.chasseEncore : PHRASES_SONS.repere(item.cible);
      const bonnes = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-c]")).filter((c) => c.dataset.c === item.cible && !c.classList.contains("trouve"));
      if (step === 3) { if (bonnes[0]) glow(bonnes[0]); return PHRASES_SONS.leconAide(item.cible); }
      bonnes.forEach((c) => glow(c));
      return "Ce sont celles qui brillent.";
    }
    if (item.kind === "premier") {
      if (step === 2) return PHRASES_SONS.debut(item.mot!);
      if (step === 3) { ecarter(); return PHRASES_SONS.premierSon(item.cible); }
      return eclairer(PHRASES_SONS.laBonne);
    }
    const gp = item.motSons!.gp;
    if (item.kind === "composer") {
      const a = ATELIERS.get(view.stage);
      if (step >= 3) a?.nettoyer();
      const i = a?.prochaine() ?? -1;
      if (step === 2 || i < 0) return PHRASES_SONS.lesSons(gp);
      if (step === 3) { a!.poser(i, gp[i]); return PHRASES_SONS.jePose; }
      view.stage.querySelectorAll(".sn-tuile.glow").forEach((x) => glow(x, false));
      const t = a!.tuile(gp[i]);
      if (t) glow(t);
      return PHRASES_SONS.poseCelle;
    }
    if (step === 2) return PHRASES_SONS.lireDebut(gp[0]);
    if (step === 3) { ecarter(); return PHRASES_SONS.lesSons(gp); }
    return eclairer(PHRASES_SONS.laBonne);
  },

  onResult(item, premierEssai, ctx, _s, aides = 0) {
    const quoi = item.kind === "dire" ? "dire" : item.kind === "montrer" || item.kind === "chasse" ? "montrer" : null;
    const seul = premierEssai && aides === 0;
    // réussi avec une aide, sans se tromper : ne compte ni pour ni contre
    if (quoi && (seul || !premierEssai)) noterSon(ctx.profile, item.cible, quoi, seul, Date.now());
  },

  success(item) {
    if (item.kind === "premier") return `Oui ! ${Maj(item.mot!)} commence par : ${son(item.cible)}.`;
    if (item.kind === "composer") return `Oui ! ${sons2(item.motSons!.gp)} : ${item.cible} !`;
    if (item.kind === "lire") return `Oui ! C'est écrit : ${item.cible}.`;
    return PHRASES_SONS.bravo(item.cible);
  },

  sticker(summary) {
    const last = summary.last as SonItem | null;
    const mot = last?.kind === "composer" || last?.kind === "lire";
    const reason = last?.kind === "composer" ? "Celle-ci, c'est pour les mots que tu as composés, son après son."
      : last?.kind === "lire" ? "Celle-ci, c'est pour les mots que tu as lus."
        : last?.kind === "tracer" ? "Celle-ci, c'est pour les lettres que tu as tracées avec Mona."
          : "Celle-ci, c'est pour les sons que tu as trouvés avec Mona.";
    const ref = !last ? "a" : mot ? last.motSons!.gp[0] : last.cible;
    return { kind: "son", ref, reason, svg: sonStickerSVG(ref) };
  },

  tip(item) {
    if (item.kind === "montrer" || item.kind === "chasse") return "dites toujours le son (« mmm »), pas le nom de la lettre (« ème ») : c'est lui qui sert à lire.";
    if (item.kind === "dire") return "s'il dit le bon son tout haut, maintenez « Dit tout seul » : l'appli compte une vraie réussite.";
    if (item.kind === "tracer") return "faites durer le son pendant tout le tracé, quand c'est possible : « mmmmm… ».";
    if (item.kind === "premier") return "jouez-y sans écran : « je vois quelque chose qui commence par sss… ».";
    if (item.kind === "composer") return "dites le mot lentement, en étirant chaque son : « mmm… ooo… t… ooo ».";
    return "laissez-le dire chaque son, puis les coller : c'est lui qui doit trouver le mot.";
  },
};

function impose(v: { kind: Kind; cible: string }, level: number, b: Banque, r: Rng, ctx: Ctx): SonItem | null {
  const tout: Banque = { ...b, tous: b.tous.includes(v.cible) || v.cible.length > 2 ? b.tous : [...b.tous, v.cible] };
  if (v.kind === "montrer") return montrerItem(v.cible, level, tout, r, ctx);
  if (v.kind === "chasse") return chasseItem(v.cible, level, tout, r);
  if (v.kind === "dire") return direItem(v.cible, level, tout, r, ctx);
  if (v.kind === "tracer") return tracerItem(v.cible, level);
  if (v.kind === "premier") return premierItem(level, { neufs: [v.cible], sus: [], tous: tout.tous }, r, ctx);
  const m = MOTS_SONS.find((x) => x.mot === v.cible);
  if (!m) return null;
  if (v.kind === "composer") return composerItem(level, [m, m], b, r);
  const it = lireItem(level, MOTS_SONS, r)!;
  return { ...it, cible: m.mot, motSons: m, images: r.shuffle([m, ...it.images!.filter((x) => x.mot !== m.mot).slice(0, 2)]) };
}

/** La gommette : la lettre, en capitale, sur un coquillage clair. */
export function sonStickerSVG(ref?: string): string {
  const g = ref && REPERES[ref] ? ref : "a", gl = glypheSon(g), l = gl.cadre?.l ?? 100, e = 40 / Math.max(100, l);
  const traits = gl.prims.map((p) => (p.t === "path" ? `<path d="${p.d}"/>` : "")).join("");
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/>`
    + `<path d="M35 12 C22 12 12 24 12 37 C12 47 22 56 35 58 C48 56 58 47 58 37 C58 24 48 12 35 12" fill="#D6EFF1"/><g fill="none" stroke="#A9D9DD" stroke-width="2" stroke-linecap="round"><path d="M35 56 L35 15"/><path d="M35 56 L23 19"/><path d="M35 56 L47 19"/><path d="M35 56 L15 30"/><path d="M35 56 L55 30"/></g>`
    + `<g transform="translate(${(35 - (gl.cadre ? gl.cadre.x + l / 2 : 50) * e).toFixed(1)} ${(35 - 50 * e).toFixed(1)}) scale(${e.toFixed(3)})" fill="none" stroke="#273043" stroke-width="${(5 / e).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round">${traits}</g></svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string | null | undefined) => { if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `sons:${fam}`, text }); } };
  const P = PHRASES_SONS, tous = Object.keys(REPERES);
  for (const g of tous) {
    add("son", `${son(g)}.`);
    for (const i of [0, 1]) add("lecon", P.lecon(g, i));
    for (const t of [P.leconAide(g), P.comme(g), P.repere(g), P.premierSon(g), P.lireDebut(g), `Pense à l'image : ${REPERES[g].mot}.`, estDigramme(g) ? P.cestLeSonDeux(g) : P.cestLeSon(g)]) add("aide", t);
    for (const t of [estDigramme(g) ? P.montrerDeux(g) : P.montrer(g), P.chasse(g), P.tracer(g)]) add("consigne", t);
    add("reussite", P.bravo(g));
    for (const x of ["a", "ou"]) add("erreur", P.erreurCoquillage(g, x));
    for (const a of tous) if (a !== g) add("erreur", P.erreurLettre(a, g));
    for (const { mot } of PREMIERS_MOTS[g]) {
      add("consigne", P.premier(mot)); add("aide", P.debut(mot)); add("reussite", `Oui ! ${Maj(mot)} commence par : ${son(g)}.`);
      for (const a of tous) if (a !== g) add("erreur", P.erreurPremier(a, mot));
    }
  }
  for (const t of [P.dire, P.direDeux, P.lire]) add("consigne", t);
  for (const t of [P.laBonne, P.coquille, P.chasseEncore, P.jePose, P.poseCelle, "Ce sont celles qui brillent."]) add("aide", t);
  for (const m of MOTS_SONS) {
    add("consigne", P.composer(m.mot)); add("aide", P.lesSons(m.gp)); add("erreur", P.erreurImage(m.mot));
    add("reussite", `Oui ! ${sons2(m.gp)} : ${m.mot} !`); add("reussite", `Oui ! C'est écrit : ${m.mot}.`);
    // une erreur de composition : toutes les suites de sons possibles se disent, son par son ; un exemple suffit à la voix
    add("erreur", P.erreurMot([...m.gp].reverse(), m.mot));
  }
  for (const k of ["montrer", "tracer", "composer", "lire"] as const) add("gommette", sons.sticker({ last: { kind: k, cible: "a", motSons: MOTS_SONS[0] } } as never, null as never).reason);
  for (const t of phrasesTrace("Mona")) add("trace", t);
  return out;
}

export const SONS_CSS = `
.sn-lettre{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:max(2px,calc(var(--u) * 4));color:#273043;padding:max(6px,calc(var(--u) * 12))}
.sn-choix .sn-lettre{width:max(124px,calc(var(--u) * 208));aspect-ratio:1}
.sn-cap{display:block;flex:0 1 auto;width:72%;aspect-ratio:96/104}
.sn-cap.deux{width:92%;aspect-ratio:auto}
.sn-cap svg{width:100%;height:100%}
.sn-min{line-height:1;font-size:max(44px,calc(var(--u) * 74));color:#4A5468;flex:none}
.sn-min.seule{font-size:max(64px,calc(var(--u) * 108));color:#273043}
.sn-choix .sn-lettre .sn-cap:not(:only-child){width:50%}
.sn-choix .sn-lettre .sn-cap.deux:not(:only-child){width:88%}
.sn-choix .sn-lettre:has(.sn-cap.deux + .sn-min){flex-direction:column;gap:0}
.sn-modele{flex:none;cursor:default;width:max(150px,calc(var(--u) * 260));aspect-ratio:1.15}
.sn-modele .sn-cap{width:58%}
.sn-modele .sn-cap.deux{width:88%}
.sn-modele .sn-cap:not(:only-child){width:46%}
.sn-modele:has(.sn-cap.deux + .sn-min){flex-direction:column;gap:0}
.sn-modele:has(.sn-cap.deux + .sn-min) .sn-cap{width:74%}
.sn-dire{display:flex;align-items:center;justify-content:center;gap:max(20px,calc(var(--u) * 48));width:100%}
.sn-question{flex:none;display:flex;flex-direction:column;align-items:center;gap:max(8px,calc(var(--u) * 14))}
.sn-coquilles{display:flex;justify-content:center;gap:max(12px,calc(var(--u) * 20))}
.sn-coq{display:flex;flex-direction:column;align-items:center;gap:max(8px,calc(var(--u) * 12))}
.sn-coquille{width:max(120px,calc(var(--u) * 200));aspect-ratio:1;display:flex;align-items:center;justify-content:center}
.sn-coquille img{width:80%;height:80%;object-fit:contain}
.sn-ecouter{width:max(78px,calc(var(--u) * 84));aspect-ratio:1;border-radius:50%;background:#fff;border:2.5px solid #A9DFE3;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:var(--ombre-douce)}
.sn-ecouter svg{width:52%!important;height:52%!important}
.sn-chasse{display:grid;grid-template-columns:repeat(3,auto);gap:max(12px,calc(var(--u) * 22));justify-content:center}
.sn-chasse .sn-lettre{width:max(104px,calc(var(--u) * 168));aspect-ratio:1}
.sn-chasse .trouve{border-color:var(--juste);box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) var(--juste-halo),var(--ombre-douce)}
.sn-repere{flex:none;display:flex;align-items:center;justify-content:center;width:max(120px,calc(var(--u) * 210));aspect-ratio:1;font-size:max(110px,calc(var(--u) * 190));opacity:0;transform:scale(.8);transition:opacity .3s ease-out,transform .3s cubic-bezier(.3,1.4,.5,1)}
.sn-repere.la{opacity:1;transform:none}
.sn-repere.petit{width:max(76px,calc(var(--u) * 120));font-size:max(70px,calc(var(--u) * 110))}
.sn-repere.petit:not(.la){display:none}
.sn-lecon{display:flex;flex-direction:column;align-items:center;gap:max(8px,calc(var(--u) * 16));width:100%;height:100%;min-height:0}
.sn-lecon-jeu{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(10px,calc(var(--u) * 24))}
.sn-lecon-jeu .tr-zone{height:100%}
.sn-bande{flex:none;display:flex;justify-content:center;gap:max(8px,calc(var(--u) * 14))}
.sn-etape{display:block;height:max(44px,calc(var(--u) * 70));aspect-ratio:1;border-radius:max(8px,calc(var(--u) * 14));background:#fff;border:max(2px,calc(var(--u) * 3)) solid var(--line);padding:3px;box-sizing:border-box;opacity:.55}
.sn-etape.deux{aspect-ratio:1.5}
.sn-etape svg{width:100%;height:100%}
.sn-etape.courant{opacity:1;border-color:#B86E00;box-shadow:0 0 0 max(2px,calc(var(--u) * 4)) rgba(184,110,0,.28)}
.sn-etape.fait{opacity:1;border-color:var(--juste)}
.sn-haut{flex:none;display:flex;align-items:center;justify-content:center;gap:max(12px,calc(var(--u) * 24))}
.sn-panneau{flex:none}
@media (orientation:portrait){
.sn-dire{flex-direction:column}
.sn-coquille{width:max(150px,calc(var(--u) * 260))}
.sn-haut{flex-direction:column}
.sn-tuiles.deux{max-width:calc(var(--n) * (max(80px,calc(var(--u) * 128)) + max(8px,calc(var(--u) * 14))))}
.sn-lecon-jeu{flex-direction:column}
.sn-lecon-jeu .tr-zone{height:auto;width:100%}
}
.sn-cases,.sn-tuiles{flex-wrap:wrap;justify-content:center;gap:max(8px,calc(var(--u) * 14))}
.sn-case,.sn-tuile{width:max(80px,calc(var(--u) * 128));height:max(92px,calc(var(--u) * 146));padding:max(4px,calc(var(--u) * 8));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;box-sizing:border-box;color:#273043}
.sn-case .sn-cap,.sn-tuile .sn-cap{flex:1 1 0;min-height:0;width:86%;aspect-ratio:auto}
.sn-case .sn-min,.sn-tuile .sn-min{font-size:max(28px,calc(var(--u) * 42))}
.sn-case{transition:border-color .25s,background .25s}
.sn-case.dit{border-color:#B86E00;background:#FFF3DF}
.sn-tuile.used{visibility:hidden}
.sn-image{flex:none}
.sn-mot{letter-spacing:.06em}
.sn-adulte{position:relative;flex:none;min-height:48px;padding:6px 14px;border-radius:14px;border:2px solid var(--bord,#D9CBB0);background:rgba(255,253,248,.92);font:600 15px/1.2 Inter,system-ui,sans-serif;color:#4A5468;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.sn-adulte span{position:relative}
.sn-adulte .sn-jauge{position:absolute;inset:0;background:#CFEBDD;transform-origin:left;transform:scaleX(var(--p,0))}
@media (prefers-reduced-motion:reduce){.sn-repere{transition:none;transform:none}.sn-case{transition:none}}
`;
