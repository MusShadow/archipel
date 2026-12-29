// Liste des clips à enregistrer, à partir de l'inventaire (voix/inventaire.json).
// - le prénom de l'enfant est retiré (la voix naturelle ne le dit jamais) ;
// - chaque énoncé est coupé en phrases ; pour les familles de phrases très combinatoires (listes de mots, programmes
//   de Bip, suites de motifs…), on enregistre plutôt les morceaux séparés par la ponctuation et les fins de liste
//   (« … ou main ? »), que la lecture recolle ;
// - chaque clip va dans un paquet (commun, ou celui d'une île) : l'appli ne charge que ce dont elle a besoin.
// Usage : bun scripts/voix/clips.ts  →  voix/clips.json
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ACTIVITIES } from "../../src/activities";
import { SENTINEL_NAME, clauses, elideName, familleSyllabes, finalize, keyOf, parSons, sentences, seule, syllabeSeule, tokenize } from "../../src/voix";

const root = join(import.meta.dir, "../..");
const inv: { text: string; src: string[] }[] = JSON.parse(readFileSync(process.env.INV ?? join(root, "voix/inventaire.json"), "utf8"));

// Paquet de chaque famille d'énoncés.
const ISLAND: Record<string, string> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.island]));
Object.assign(ISLAND, { dessin: "atelier", histoires: "mots", "mon-drapeau": "port" });
const packOf = (src: string) => ISLAND[src.split(":")[0]] ?? "commun";

// Fins de liste et petites phrases à lire (« la moto | est sur le lit ») : on coupe avant « ou », « et », « est sur » ;
// dans « Lis et trouve » (lot F), aussi avant « est sous » et « est dans ».
const COUPE = /\s+(?=(?:ou|et|est sur)\s)/u, COUPE_LIS = /\s+(?=(?:ou|et|est sur|est sous|est dans)\s)/u;
const fragments = (clause: string, f = "") => clause.split(f.startsWith("lis:") ? COUPE_LIS : COUPE);

interface Clip { key: string; text: string; fams: Set<string> }
const clips = new Map<string, Clip>();
function addClip(text: string, final: boolean, src: string) {
  const toks = tokenize(text);
  if (!toks.length) return;
  const key = keyOf(final ? finalize(toks) : toks);
  const c = clips.get(key) ?? { key, text, fams: new Set<string>() };
  // Même clé, plusieurs écritures : on garde celle qui s'exclame (« Oui ! » plutôt que « Oui. »).
  if (/!/.test(text) && !/!/.test(c.text)) c.text = text;
  c.fams.add(src);
  clips.set(key, c);
}

// Familles : phrases entières, ou morceaux si les phrases entières coûteraient beaucoup plus cher.
const fam = new Map<string, { S: Map<string, number>; F: Map<string, number> }>();
const units = inv.map((e) => ({ src: e.src, sents: sentences(elideName(e.text, SENTINEL_NAME)) }));
for (const u of units) {
  const x = fam.get(u.src[0]) ?? { S: new Map(), F: new Map() };
  fam.set(u.src[0], x);
  for (const s of u.sents) {
    x.S.set(s, s.length);
    for (const c of clauses(s)) for (const g of fragments(c, u.src[0])) x.F.set(g, g.length);
  }
}
// Phrases entières que la voix dit mal, même refaites deux fois (« Pays-Basses ») : on enregistre leurs morceaux.
const FAUTIVES = new Set(["celle-ci c'est pour le drapeau des pays-bas que tu as découvert aujourd'hui|."]);
// Une syllabe ou une lettre seule dans une phrase du jeu des syllabes : morceaux enregistrés à part (src/voix.ts, syllabeSeule).
const keyFinal = (s: string) => keyOf(finalize(tokenize(s)));
const minutes = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b + 6, 0) / 13 / 60;
const mode = new Map<string, "S" | "F">();
// « Les sons de Mona » : toujours en morceaux. Le mot cité est dit seul (« comme dans : | île. ») : dans une phrase entière,
// la voix faisait la liaison (« comme dans z-île ») et l'enfant n'entendait plus le premier son.
const EN_MORCEAUX = /^sons:(?!trace|gommette)/;
for (const [f, x] of fam) mode.set(f, EN_MORCEAUX.test(f) || (minutes(x.S) > 3 && minutes(x.S) > 1.6 * minutes(x.F)) ? "F" : "S");

for (const u of units) {
  const f = u.src[0];
  for (const s of u.sents) {
    if (s.includes(SENTINEL_NAME)) throw new Error(`Prénom resté dans « ${s} »`);
    // Un son isolé (« ⟨m⟩ », livraison 6, lot 2) est un vrai enregistrement, à part : la phrase est coupée autour.
    const ajouter = (bout: string, fin: boolean) => { const m = parSons(bout); m.forEach((x, i) => addClip(x, fin && i === m.length - 1, f)); };
    if (mode.get(f) === "S" && !FAUTIVES.has(keyFinal(s)) && !syllabeSeule(s, f)) { ajouter(s, true); continue; }
    const cl = clauses(s);
    cl.forEach((c, ci) => {
      const fr = fragments(c, f);
      fr.forEach((g, gi) => ajouter(g, ci === cl.length - 1 && gi === fr.length - 1));
    });
  }
}

// Nombres en lettres, avec le bon genre (« 1 flèche » → « une flèche »).
const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const TENS = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];
function numberWords(n: number): string {
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) { const t = Math.floor(n / 10), u = n % 10; return u === 0 ? TENS[t] : u === 1 ? `${TENS[t]} et un` : `${TENS[t]}-${UNITS[u]}`; }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${numberWords(n - 60)}`;
  if (n < 100) return n === 80 ? "quatre-vingts" : `quatre-vingt-${numberWords(n - 80)}`;
  if (n === 100) return "cent";
  return String(n);
}
const FEMININE = /^(flèches?|pommes?|poires?|oranges?|fois|cuillères?|faces?|parts?|cases?|bandes?|étoiles?|minutes?)\b/i;
export function spoken(text: string): string {
  return text
    .replace(/[«»“”"]/g, "")
    .replace(/\b(\d{1,3})\b(\s+)(\S+)?/g, (_m, d: string, sp: string, next?: string) => {
      let w = numberWords(Number(d));
      if (next && FEMININE.test(next) && /(^|[ -])un$/.test(w)) w = w.replace(/un$/, "une");
      return `${w}${sp}${next ?? ""}`;
    })
    .replace(/\b(\d{1,3})\b/g, (_m, d: string) => numberWords(Number(d)))
    .replace(/\s+([.,])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

// L'inventaire tire les exercices au hasard : une phrase rare peut ne pas sortir cette fois-ci. Les clips de la liste
// précédente sont donc gardés (KEEP=0 pour repartir de zéro, avec un inventaire très complet).
const OUT = process.env.OUT ?? join(root, "voix/clips.json");
const previous: { key: string; text: string; say: string; pack: string; words: number; fams: string[] }[] = (() => {
  try { return process.env.KEEP === "0" ? [] : JSON.parse(readFileSync(OUT, "utf8")); } catch { return []; }
})();
const avant = new Map(previous.map((c) => [c.key, c]));
// Sauf pour les activités qui donnent la liste complète de leurs phrases (voiceLines) : un clip absent y est périmé, à moins que la
// phrase se dise encore, entière (sa famille est passée « en morceaux » par le hasard du tirage) : l'enregistrement d'une traite reste.
// (Une famille mise en morceaux exprès, elle, ne garde pas ses phrases entières : l'appli les préférerait.)
const encoreDites = new Set(units.filter((u) => !EN_MORCEAUX.test(u.src[0])).flatMap((u) => u.sents.map(keyFinal)));
const COMPLETE = ["goutte:", "volcan:", "tri:", "dechets:", "partage:", "marche:", "flotte:", "chiffres:", "ecrire:", "sons:", "corps:", "espace:", "horloge:", "calendrier:", "miroir:", "orchestre:", "cassetetes:", "defis:", "metiers:",
  "atelierdrapeaux:", "drapeau:", "chants:", "syllabes:", "bip:", "formes:", "motifs:"];
const complete = (f: string) => COMPLETE.some((x) => f.startsWith(x));
const kept = previous.filter((c) => !clips.has(c.key) && !FAUTIVES.has(c.key) && (encoreDites.has(c.key) || !c.fams.every(complete))
  && !c.fams.some((f) => syllabeSeule(c.text, f))
  // les anciennes phrases des « visages » du théâtre (lot C : Pico en entier) : remplacées
  && !(c.fams.every((f) => f.startsWith("theatre:")) && /^(Touche le visage|Oui, ce visage|Ce visage-là|Cherche celui qui|Un visage)/.test(c.text))
  // les anciennes phrases du jeu des syllabes qui finissaient par une syllabe sans pause (« Touche u. ») : remplacées
  // (seulement les phrases finies : « Togo commence par : » et « go : », en suspens, sont de vrais morceaux)
  && !(c.fams.some(familleSyllabes) && c.key.endsWith("|.") && c.text.trim().split(/\s+/).length > 1 && seule(c.text.replace(/[\s.!?,:;…«»]+$/u, "").split(/\s+/).pop()!)));
// Les familles d'une phrase : celles de cet inventaire, et celles d'avant, que le hasard n'a peut-être pas retrouvées cette fois.
const familles = (c: Clip) => [...new Set([...c.fams, ...(avant.get(c.key)?.fams ?? []).filter((f) => !complete(f))])].sort();
// Une phrase dite sur deux îles va dans le paquet commun, et y reste. L'île est celle d'aujourd'hui, pas le nom de l'ancien paquet : une
// activité qui change d'île emmène ses phrases.
const paquet = (c: Clip) => { const p = new Set(familles(c).map(packOf)); return p.size === 1 && avant.get(c.key)?.pack !== "commun" ? [...p][0] : "commun"; };
const out = [...kept.map((c) => ({ ...c })), ...[...clips.values()].map((c) => ({
  key: c.key, text: c.text, say: spoken(c.text),
  pack: paquet(c),
  words: c.key.split("|")[0].split(" ").length,
  fams: familles(c),
}))].sort((a, b) => a.pack.localeCompare(b.pack) || a.key.localeCompare(b.key, "fr"));
writeFileSync(OUT, JSON.stringify(out, null, 1));
if (kept.length) console.log(`${kept.length} clips gardés de la liste précédente (phrases rares pas tirées cette fois)`);
const byPack: Record<string, { n: number; min: number }> = {};
for (const c of out) { const b = (byPack[c.pack] ??= { n: 0, min: 0 }); b.n++; b.min += (c.say.length + 6) / 13 / 60; }
console.log(`${out.length} clips`, Object.entries(byPack).map(([k, v]) => `${k}: ${v.n} (${v.min.toFixed(0)} min)`).join(", "));
console.log("familles en morceaux :", [...mode].filter(([, m]) => m === "F").map(([f]) => f).join(", "));
