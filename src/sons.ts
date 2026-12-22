// Les sons des lettres (livraison 6, lot 2 ; décisions D23 à D25). L'ordre des sons est celui de content.ts : les voyelles,
// les consonnes qui durent, puis les consonnes brèves et les sons à deux lettres. Ici : l'écriture et le mot repère de
// chaque son, les mots à écouter et à composer, et le suivi son par son. Module pur, sans DOM : testé (tests/sons_mona.test.ts).
import { GRAPHEME_ORDER, knownSet } from "./content";
import { READ_WORDS, SOUND_WORDS } from "./lexique";

// ---------- Écriture et mots repères ----------
/** Deux lettres pour un seul son. */
export const DIGRAMMES = ["ch", "ou", "on", "an", "in", "oi"];
export const estDigramme = (g: string) => g.length > 1;
export const capitale = (g: string) => g.toLocaleUpperCase("fr-FR");
/** Le mot repère d'un son : toujours la même image, pour le retrouver (la plupart commencent par ce son). « jambe » et pas
 *  « jus » : la voix dit « jeu ». */
export const REPERES: Record<string, { mot: string; e: string }> = {
  a: { mot: "arbre", e: "🌳" }, i: { mot: "île", e: "🏝️" }, o: { mot: "olive", e: "🫒" }, u: { mot: "usine", e: "🏭" }, "é": { mot: "étoile", e: "⭐" },
  l: { mot: "lune", e: "🌙" }, m: { mot: "moto", e: "🏍️" }, r: { mot: "robot", e: "🤖" }, s: { mot: "soleil", e: "☀️" }, p: { mot: "pomme", e: "🍎" },
  t: { mot: "tortue", e: "🐢" }, f: { mot: "fusée", e: "🚀" }, v: { mot: "vache", e: "🐄" }, n: { mot: "nid", e: "🪹" }, d: { mot: "dauphin", e: "🐬" },
  ch: { mot: "chat", e: "🐱" }, j: { mot: "jambe", e: "🦵" }, ou: { mot: "ours", e: "🐻" }, on: { mot: "bonbon", e: "🍬" }, e: { mot: "cheval", e: "🐴" },
  b: { mot: "banane", e: "🍌" }, c: { mot: "canard", e: "🦆" }, g: { mot: "gâteau", e: "🎂" }, an: { mot: "ancre", e: "⚓" }, in: { mot: "lapin", e: "🐰" },
  oi: { mot: "oiseau", e: "🐦" },
};

/** Des lettres qui font parfois le même son (g dans « girafe » et j ; c dans « citron » et s), ou un É écrit sans son accent en
 *  capitales : jamais proposées ensemble, une « mauvaise » réponse serait défendable. */
const MEME_SON: Record<string, string> = { j: "g", g: "j", s: "c", c: "s", e: "é", "é": "e" };
export const defendable = (a: string, b: string) => MEME_SON[a] === b;

// ---------- Le premier son d'un mot ----------
// Des mots qui commencent à la fois par le son et par sa lettre : « camion » pour c, mais pas « citron » ni « chat ».
const PREMIERS_EN_PLUS: Record<string, [string, string][]> = {
  i: [["île", "🏝️"]], u: [["usine", "🏭"]], o: [["os", "🦴"]], "é": [["éléphant", "🐘"], ["écureuil", "🐿️"]], a: [["abeille", "🐝"]],
  ou: [["ours", "🐻"]], an: [["ancre", "⚓"]], oi: [["oiseau", "🐦"]], j: [["jambe", "🦵"]], n: [["nuage", "☁️"]], g: [["gant", "🧤"], ["glace", "🍦"]],
};
// « bonbon », « cheval » et « lapin » sont les images repères de on, e et in : leur premier son brouillerait ce repère.
const REPERE_D_UN_AUTRE = new Set(["bonbon", "cheval", "lapin"]);
const PAS_PREMIER = new Set(["ancre", "girafe", "citron", "chat", "chien", "château", "chapeau", "chocolat", "cœur"]);
export const PREMIERS_MOTS: Record<string, { mot: string; e: string }[]> = Object.fromEntries(GRAPHEME_ORDER.map((g) => {
  const vus = new Map<string, string>();
  const garde = (w: string) => !REPERE_D_UN_AUTRE.has(w) && (!PAS_PREMIER.has(w) || (g === "ch" && w.startsWith("ch")) || (g === "an" && w === "ancre"));
  // un mot qui commence par deux lettres pour un seul son (« ours », « oiseau », « chat ») n'est pas un mot en o ni en c
  const commence = (w: string) => w.startsWith(g) && (g.length > 1 || !DIGRAMMES.some((d) => d.startsWith(g) && w.startsWith(d) && !/^(an|in|on)[aeiouyéèêhn]/.test(w)));
  for (const [w, e] of [...SOUND_WORDS.map((x) => [x.w, x.e]), ...READ_WORDS.map((x) => [x.w, x.pic])]) if (!vus.has(w) && garde(w) && commence(w)) vus.set(w, e);
  for (const [mot, e] of PREMIERS_EN_PLUS[g] ?? []) vus.set(mot, e);
  return [g, [...vus].map(([mot, e]) => ({ mot, e }))];
}));

// ---------- Les mots à composer ----------
/** Un mot qui s'écrit exactement comme il s'entend : une lettre (ou un groupe) par son, sans lettre muette. */
export interface MotSons { mot: string; gp: string[]; e: string }
const M = (mot: string, gp: string[], e: string): MotSons => ({ mot, gp, e });
export const MOTS_SONS: MotSons[] = [
  M("os", ["o", "s"], "🦴"), M("fil", ["f", "i", "l"], "🧵"), M("sac", ["s", "a", "c"], "🎒"), M("bol", ["b", "o", "l"], "🥣"), M("arc", ["a", "r", "c"], "🏹"),
  M("tour", ["t", "ou", "r"], "🗼"), M("ours", ["ou", "r", "s"], "🐻"),
  ...READ_WORDS.filter((w) => w.mute === 0 && w.gp.join("") === w.w).map((w) => M(w.w, w.gp, w.pic)),
];

// ---------- Le suivi, son par son (D24) ----------
export interface SonSuivi {
  /** présenté à l'enfant (« C'est… ») : la date */
  vu?: number;
  /** montré sans aide (« Montre-moi… ») : le nombre de fois, et le dernier jour (« AAAA-M-J ») */
  montre?: number;
  montreLe?: string;
  /** le dernier jour où l'enfant l'a retrouvé sans aide (« Qu'est-ce que c'est ? »), et le dernier où il s'est trompé */
  ditLe?: string;
  erreurLe?: string;
  /** les jours réussis : montré et retrouvé sans aide, sans une erreur sur ce son ce jour-là ; les plus récents à la fin */
  jours?: string[];
  /** le parent a répondu « Pas encore » : on ne repropose ce son qu'après un nouveau jour réussi */
  refus?: string;
}
export type Suivis = Record<string, SonSuivi>;
interface Lecteur { knownK: number; sons?: Suivis }
export type EtatSon = "connu" | "acquis" | "retrouve" | "montre" | "vu" | "nouveau";

const JOURS_GARDES = 8, JOUR_VALIDE = /^\d{4}-\d{1,2}-\d{1,2}$/;
export const jourDe = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** Un son semble acquis après deux jours réussis, sans erreur entre les deux : montré, puis retrouvé, sans aide. */
export const acquis = (p: Lecteur, g: string) => (p.sons?.[g]?.jours?.length ?? 0) >= 2;
export function etatSon(p: Lecteur, g: string): EtatSon {
  if (knownSet(p.knownK).has(g)) return "connu";
  if (acquis(p, g)) return "acquis";
  const s = p.sons?.[g];
  return s?.jours?.length ? "retrouve" : s?.montre ? "montre" : s?.vu ? "vu" : "nouveau";
}
/** Les sons à apprendre maintenant : les trois premiers de l'ordre, ni connus ni acquis. */
export const aApprendre = (p: Lecteur, n = 3) => GRAPHEME_ORDER.filter((g) => !["connu", "acquis"].includes(etatSon(p, g))).slice(0, n);
/** Ceux que la leçon a déjà présentés : un son acquis au milieu d'une partie laisse la place au suivant, mais celui-ci
 *  attend sa leçon, au début de la partie d'après. */
export const presentes = (p: Lecteur) => aApprendre(p).filter((g) => !!p.sons?.[g]?.vu);
/** Les sons à réviser : connus (dits par le parent), ou acquis avec Mona. */
export const aReviser = (p: Lecteur) => GRAPHEME_ORDER.filter((g) => ["connu", "acquis"].includes(etatSon(p, g)));

/** Ce que l'enfant vient de faire avec un son, tout seul au premier essai (reussi), ou en se trompant d'abord. Une erreur
 *  efface le dernier jour réussi, et ce jour-ci ne comptera pas (un mois simulé, six exercices par jour : un enfant qui
 *  réussit huit fois sur dix acquiert 12 sons, un enfant qui touche au hasard, un seul). */
export function noterSon(p: Lecteur, g: string, quoi: "vu" | "montrer" | "dire", reussi: boolean, now: number) {
  if (!GRAPHEME_ORDER.includes(g)) return;
  const s = ((p.sons ??= {})[g] ??= {});
  if (quoi === "vu") { s.vu ??= now; return; }
  const j = jourDe(now), jours = s.jours ?? [];
  if (!reussi) {
    s.erreurLe = j;
    const reste = jours.slice(0, -1);
    if (reste.length) s.jours = reste; else delete s.jours;
    return;
  }
  if (quoi === "montrer") { s.montre = Math.min(99, (s.montre ?? 0) + 1); s.montreLe = j; } else s.ditLe = j;
  if (s.montreLe === j && s.ditLe === j && s.erreurLe !== j && !jours.includes(j)) s.jours = [...jours, j].slice(-JOURS_GARDES);
}
/** Ce qu'il reste à faire aujourd'hui avec les sons à apprendre : montrer chacun, puis le retrouver. */
export interface AFaire { g: string; quoi: "montrer" | "dire" }
export function resteDuJour(p: Lecteur, now: number): AFaire[] {
  const j = jourDe(now);
  return presentes(p).flatMap((g): AFaire[] => {
    const s = p.sons?.[g];
    return s?.montreLe !== j ? [{ g, quoi: "montrer" }] : s.ditLe !== j ? [{ g, quoi: "dire" }] : [];
  });
}

/** « 2026-12-9 » en nombre, pour comparer deux jours. */
const rang = (j: string) => { const [a, m, d] = j.split("-").map(Number); return a * 10000 + m * 100 + d; };
/** Le son que l'appli propose d'ajouter aux sons connus : le prochain de l'ordre, s'il semble acquis. Le parent décide ;
 *  après un « Pas encore », la question ne revient qu'après un jour réussi plus récent. */
export function sonPropose(p: Lecteur): string | null {
  const g = GRAPHEME_ORDER[p.knownK];
  if (!g || !acquis(p, g)) return null;
  const s = p.sons![g];
  return s.refus && rang(s.jours![s.jours!.length - 1]) <= rang(s.refus) ? null : g;
}
export function accepterSon(p: Lecteur) { if (sonPropose(p)) p.knownK = Math.min(GRAPHEME_ORDER.length, p.knownK + 1); }
export function refuserSon(p: Lecteur) { const g = sonPropose(p); if (g) p.sons![g].refus = p.sons![g].jours![p.sons![g].jours!.length - 1]; }

/** Le parent règle lui-même les sons connus. S'il en retire, il les juge pas sus : ils sont à retravailler, sans leçon. */
export function reglerConnus(p: Lecteur, k: number) {
  for (const g of GRAPHEME_ORDER.slice(k, Math.max(k, p.knownK))) { const s = p.sons?.[g]; if (s) p.sons![g] = { ...(s.vu ? { vu: s.vu } : {}) }; }
  p.knownK = Math.max(0, Math.min(GRAPHEME_ORDER.length, k));
}

/** Le suivi relu d'une sauvegarde : seulement ce qui a la bonne forme. */
export function suivisValides(x: unknown): Suivis | undefined {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined;
  const out: Suivis = {};
  for (const [g, v] of Object.entries(x as Record<string, unknown>)) {
    if (!GRAPHEME_ORDER.includes(g) || !v || typeof v !== "object") continue;
    const s = v as Record<string, unknown>, r: SonSuivi = {};
    if (typeof s.vu === "number" && Number.isFinite(s.vu)) r.vu = s.vu;
    if (typeof s.montre === "number" && s.montre > 0) r.montre = Math.min(99, Math.floor(s.montre));
    if (Array.isArray(s.jours)) { const js = s.jours.filter((j): j is string => typeof j === "string" && JOUR_VALIDE.test(j)); if (js.length) r.jours = [...new Set(js)].slice(-JOURS_GARDES); }
    for (const k of ["montreLe", "ditLe", "erreurLe", "refus"] as const) if (typeof s[k] === "string" && JOUR_VALIDE.test(s[k] as string)) r[k] = s[k] as string;
    out[g] = r;
  }
  return Object.keys(out).length ? out : undefined;
}
