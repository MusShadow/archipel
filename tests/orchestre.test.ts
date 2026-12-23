// L'orchestre de Kiki (livraison 6, lot 5) : les instruments, leurs sons, les choix proposés, et l'activité.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente
import { existsSync } from "node:fs";
import { join } from "node:path";
import { bouts, joue, nombreDeSons, sansMusique } from "../src/musique";
import { AVEC_DES_CLES, COUPLES, FAMILLES, GESTES, GESTES_FAUX, INSTRUMENT, INSTRUMENTS, PARTIES, QUALITES, SUR_L_IMAGE_DU_GESTE, aEcouterEnsemble, commentJouer, decrire, deFamille, duRang, nomLargeDe, nomme, piegesDe, seRessemblent, sonDe, type Couple } from "../src/orchestre";
const racine = join(import.meta.dir, "..");

describe("Les instruments", () => {
  test("quarante-cinq, du plus connu au plus rare ; chacun a son nom, son image et son son", () => {
    expect(INSTRUMENTS.length).toBe(45);
    expect(new Set(INSTRUMENTS.map((x) => x.id)).size).toBe(45);
    expect([1, 2, 3, 4].map((r) => duRang(r as 1).length)).toEqual([10, 12, 11, 12]);
    // rangés : le rang ne redescend jamais
    INSTRUMENTS.forEach((x, i) => { if (i) expect(x.rang).toBeGreaterThanOrEqual(INSTRUMENTS[i - 1].rang); });
    for (const x of INSTRUMENTS) {
      expect(x.nom).toMatch(/^(le |la |l'|les )/); expect(x.du).toMatch(/^(du |de la |de l'|des )/);
      expect(x.fiche).toMatch(/^\p{Lu}.*\.$/u);
      expect([x.id, existsSync(join(racine, "public/musique", `${x.id}.mp3`))]).toEqual([x.id, true]);
    }
    expect(INSTRUMENT.accordeon.du).toBe("de l'accordéon"); expect(INSTRUMENT.maracas.du).toBe("des maracas"); expect(INSTRUMENT.tuba.du).toBe("du tuba");
  });
  test("les sons à comparer et les parties de l'orchestre existent tous", () => {
    for (const c of Object.values(COUPLES)) for (const id of c.avec) for (const q of c.deux) expect([id, q, !!INSTRUMENT[id] && existsSync(join(racine, "public/musique", `${sonDe(id, q)}.mp3`))]).toEqual([id, q, true]);
    for (const p of PARTIES) expect([p.id, !!INSTRUMENT[p.id] && existsSync(join(racine, "public/musique", `jeu-${p.id}.mp3`))]).toEqual([p.id, true]);
  });
  test("la source de chaque son est écrite, avec sa licence", async () => {
    const s = await Bun.file(join(racine, "public/musique/SOURCES.json")).json() as { sources: Record<string, { licence: string; auteur: string; adresse: string }>; sons: Record<string, { source: string; fichiers: string[] }> };
    const attendus = [...INSTRUMENTS.map((x) => x.id), ...Object.values(COUPLES).flatMap((c) => c.avec.flatMap((id) => c.deux.map((q) => sonDe(id, q)))), ...PARTIES.map((p) => `jeu-${p.id}`)];
    expect(attendus.filter((id) => !s.sons[id]?.fichiers.length || !s.sources[s.sons[id].source])).toEqual([]);
    expect(Object.keys(s.sons).filter((id) => !attendus.includes(id))).toEqual([]);
    for (const x of Object.values(s.sources)) expect(x.licence).toMatch(/CC0|CC BY 3\.0/);
  });
});

// Ce que chaque instrument est vraiment, écrit une seconde fois, à part : une ligne changée par erreur dans src/orchestre.ts se voit ici.
// [famille, timbre, geste (« - » : plusieurs façons d'en jouer), ce que sa fiche doit dire]
const VRAI: Record<string, [string, string, string, RegExp]> = {
  piano: ["claviers", "touches", "appuyer", /blanches et noires/], guitare: ["cordes", "cordes", "gratter", /six cordes/], tambour: ["percussions", "peaux", "taper", /peau.*baguettes/], violon: ["cordes", "archet", "frotter", /quatre cordes.*archet/],
  trompette: ["vents", "cuivres", "souffler", /trois pistons/], batterie: ["percussions", "peaux", "taper", /tambours et des cymbales/], xylophone: ["percussions", "bois", "taper", /lames.*baguettes/], "flute-a-bec": ["vents", "flutes", "souffler", /dans son bec/],
  maracas: ["percussions", "bois", "secouer", /grains/], triangle: ["percussions", "metal", "taper", /baguette de métal/], tambourin: ["percussions", "bois", "-", /tape ou on le secoue/], cloches: ["percussions", "metal", "-", /tire sur la corde/],
  grelots: ["percussions", "metal", "secouer", /secoue/], cymbales: ["percussions", "metal", "taper", /l'un contre l'autre/], accordeon: ["vents", "anches", "-", /soufflet/], harpe: ["cordes", "cordes", "pincer", /pince ses longues cordes/],
  saxophone: ["vents", "anches", "souffler", /en métal, tout courbé/], "guitare-electrique": ["cordes", "cordes", "gratter", /se branche/], harmonica: ["vents", "anches", "-", /souffle et on aspire/], "flute-traversiere": ["vents", "flutes", "souffler", /sur le côté/],
  violoncelle: ["cordes", "archet", "frotter", /grand violon.*assis/], gong: ["percussions", "metal", "taper", /disque de métal.*longtemps/], contrebasse: ["cordes", "cordes", "-", /très graves/], clarinette: ["vents", "anches", "souffler", /tube noir/],
  trombone: ["vents", "cuivres", "souffler", /coulisse/], tuba: ["vents", "cuivres", "souffler", /très gros.*très grave/], banjo: ["cordes", "cordes", "gratter", /ventre rond.*peau/], orgue: ["claviers", "touches", "appuyer", /grands tuyaux/],
  congas: ["percussions", "peaux", "taper", /avec les mains/], carillon: ["percussions", "metal", "taper", /lames sont en métal/], cornemuse: ["vents", "anches", "souffler", /grand sac/], "flute-de-pan": ["vents", "flutes", "souffler", /tuyau pour chaque note/],
  timbales: ["percussions", "peaux", "taper", /marmite/], hautbois: ["vents", "anches", "souffler", /lames de roseau/], basson: ["vents", "anches", "souffler", /plié en deux/], cor: ["vents", "cuivres", "souffler", /escargot/],
  clavecin: ["claviers", "touches", "appuyer", /pince ses cordes/], ocarina: ["vents", "flutes", "souffler", /œuf/], didgeridoo: ["vents", "cuivres", "souffler", /Australie/], sitar: ["cordes", "cordes", "-", /Inde/],
  derbouka: ["percussions", "peaux", "taper", /forme de verre/], guiro: ["percussions", "bois", "-", /rainures/], balafon: ["percussions", "bois", "taper", /Afrique.*calebasses/], sanza: ["percussions", "bois", "-", /avec les pouces/], "steel-drum": ["percussions", "metal", "taper", /bidon.*Trinité/],
};
/** Ceux dont l'image vient de l'imagier ; les autres sont peints à l'atelier, sous leur nom. */
const EMOJIS: Record<string, string> = { tambour: "🥁", trompette: "🎺", maracas: "🪇", accordeon: "🪗", saxophone: "🎷" };
describe("Ce qu'on en dit est vrai", () => {
  test("la famille, la façon d'en jouer, le timbre et la fiche de chacun", () => {
    expect(Object.keys(VRAI).sort()).toEqual(INSTRUMENTS.map((x) => x.id).sort());
    for (const x of INSTRUMENTS) { const [famille, timbre, geste, fiche] = VRAI[x.id]; expect([x.id, x.famille, x.timbre, x.geste ?? "-"]).toEqual([x.id, famille, timbre, geste]); expect(x.fiche).toMatch(fiche); }
  });
  test("chacun a son image à lui ; ceux dont on montre les cordes ont des cordes (le violon, la guitare électrique et le banjo de l'imagier n'en ont pas)", () => {
    for (const x of INSTRUMENTS) expect([x.id, x.image]).toEqual([x.id, EMOJIS[x.id] ?? `orchestre/${x.id}`]);
    for (const x of deFamille("cordes")) expect([x.id, EMOJIS[x.id]]).toEqual([x.id, undefined]);
  });
  test("grave ou aigu, fort ou doux, long ou court : chaque phrase demande et nomme le bon son", () => {
    const MOTS = { grave: /grave/, aigu: /aigu/, fort: /fort/, doux: /doux/, long: /long/, court: /court/ }, ANIMAL = { grave: /ours/, aigu: /oiseau/, fort: /lion/, doux: /souris/, long: /serpent/, court: /fourmi/ }, IMAGE = { grave: "🐻", aigu: "🐦", fort: "🦁", doux: "🐭", long: "🐍", court: "🐜" };
    for (const [q, x] of Object.entries(QUALITES) as [keyof typeof MOTS, (typeof QUALITES)["grave"]][]) {
      for (const t of [x.dit.toLowerCase(), x.voici, x.lequel]) { expect(t).toMatch(MOTS[q]); for (const [r, m] of Object.entries(MOTS)) if (r !== q) expect([q, r, m.test(t)]).toEqual([q, r, false]); }
      expect(x.dit).toMatch(ANIMAL[q]); expect(x.image).toBe(IMAGE[q]);
    }
    for (const [f, dit, autres] of [["cordes", /corde/, /cordes/], ["vents", /souffle/, /souffle/], ["percussions", /tape.*secoue/, /tape.*secoue/]] as const) { expect(FAMILLES[f].dit).toMatch(dit); expect(FAMILLES[f].autres).toMatch(autres); }
  });
  test("un son seul est nettement grave, ou nettement aigu : pas le xylophone, dont les notes graves sont hautes", () => {
    // les deux notes de chaque son, en hertz (le la du diapason : 440), écrites à la fabrication et retrouvées à la mesure
    const NOTES: Record<string, { grave: [number, number]; aigu: [number, number] }> = {
      piano: { grave: [65, 98], aigu: [2093, 3136] }, violon: { grave: [196, 294], aigu: [1046, 1568] }, clarinette: { grave: [165, 247], aigu: [1046, 1568] },
      guitare: { grave: [82, 123], aigu: [659, 988] }, violoncelle: { grave: [65, 98], aigu: [523, 784] }, xylophone: { grave: [698, 1046], aigu: [2093, 3136] },
    };
    const { avec, seul } = COUPLES.hauteur;
    expect([...avec].sort()).toEqual(Object.keys(NOTES).sort());
    for (const id of avec) expect([id, NOTES[id].aigu[0] / NOTES[id].grave[1] >= 2]).toEqual([id, true]); // côte à côte : une octave d'écart au moins
    expect(seul!.length).toBeGreaterThanOrEqual(3);
    for (const id of seul!) expect([id, avec.includes(id), NOTES[id].grave[1] < 300, NOTES[id].aigu[0] > 1000]).toEqual([id, true, true, true]);
  });
});

describe("Ce qu'on peut proposer ensemble", () => {
  test("un geste faux est vraiment faux : jamais pincer à côté de gratter, ni taper à côté de secouer", () => {
    for (const [g, faux] of Object.entries(GESTES_FAUX)) { expect(faux).not.toContain(g); expect(faux.length).toBeGreaterThanOrEqual(3); for (const f of faux) expect(GESTES[f]).toBeDefined(); }
    expect(GESTES_FAUX.gratter).not.toContain("pincer"); expect(GESTES_FAUX.pincer).not.toContain("gratter"); expect(GESTES_FAUX.frotter).not.toContain("pincer");
    expect(GESTES_FAUX.secouer).not.toContain("taper"); expect(GESTES_FAUX.taper).not.toContain("secouer");
    // ceux dont on joue de deux façons ne sont pas demandés
    for (const id of ["tambourin", "accordeon", "harmonica", "guiro", "contrebasse", "sanza"]) expect(INSTRUMENT[id].geste).toBeNull();
  });
  test("à l'oreille : deux flûtes ou deux tambours presque pareils ne sont jamais face à face, sauf les pièges choisis", () => {
    for (const a of INSTRUMENTS) for (const b of INSTRUMENTS) {
      if (a.id === b.id) { expect(aEcouterEnsemble(a, b)).toBe(false); continue; }
      expect(aEcouterEnsemble(a, b)).toBe(aEcouterEnsemble(b, a));
      if (a.timbre === b.timbre) expect(aEcouterEnsemble(a, b)).toBe(piegesDe(a.id).includes(b.id));
      if (aEcouterEnsemble(a, b, true)) { expect(a.timbre).not.toBe(b.timbre); expect(a.famille).not.toBe(b.famille); }
    }
    expect(aEcouterEnsemble(INSTRUMENT.ocarina, INSTRUMENT["flute-traversiere"])).toBe(false);
    expect(aEcouterEnsemble(INSTRUMENT.violon, INSTRUMENT.violoncelle)).toBe(true);
    expect(aEcouterEnsemble(INSTRUMENT.violon, INSTRUMENT.violoncelle, true)).toBe(false);
    // chacun a de quoi faire une question facile
    for (const a of INSTRUMENTS) expect([a.id, INSTRUMENTS.filter((b) => b.rang <= Math.max(2, a.rang) && aEcouterEnsemble(a, b, true)).length >= 2]).toEqual([a.id, true]);
  });
  test("les familles : seulement les instruments qui ne se discutent pas", () => {
    for (const id of ["accordeon", "sanza"]) for (const f of ["cordes", "vents", "percussions", "claviers"] as const) expect(deFamille(f).map((x) => x.id)).not.toContain(id);
    for (const [f, x] of Object.entries(FAMILLES)) for (const id of x.exemples) expect(INSTRUMENT[id].famille).toBe(f as "cordes");
    // les claviers ne se demandent pas : le piano a des cordes et des touches, l'orgue des tuyaux
    expect(deFamille("claviers")).toEqual([]); expect(Object.keys(FAMILLES)).toEqual(["cordes", "vents", "percussions"]);
    for (const f of ["cordes", "vents", "percussions"] as const) expect(deFamille(f).length).toBeGreaterThanOrEqual(8);
  });
  test("grave ou aigu, fort ou doux, long ou court : deux réponses, deux animaux", () => {
    for (const c of Object.keys(COUPLES) as Couple[]) { const [a, b] = COUPLES[c].deux; expect(QUALITES[a].image).not.toBe(QUALITES[b].image); expect(COUPLES[c].avec.length).toBeGreaterThanOrEqual(5); }
  });
});

describe("Un son dans une phrase", () => {
  test("les morceaux, dans l'ordre ; la voix ne dit que les mots", () => {
    const t = `Écoute. ${joue("violon")} Quel instrument joue ?`;
    expect(bouts(t)).toEqual([{ texte: "Écoute." }, { son: "violon" }, { texte: "Quel instrument joue ?" }]);
    expect(sansMusique(t)).toBe("Écoute. Quel instrument joue ?");
    // une réponse qui n'est qu'un son (avec le point que l'hôte ajoute)
    expect(bouts(`${joue("piano-grave")}.`)).toEqual([{ son: "piano-grave" }]);
    expect(bouts("Rien à jouer.")).toEqual([{ texte: "Rien à jouer." }]);
    expect([nombreDeSons(t), nombreDeSons("Rien à jouer."), nombreDeSons(`${joue("piano-grave")} ${joue("piano-aigu")}`)]).toEqual([1, 0, 2]);
  });
});

// ---------- L'activité ----------
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILLS, makeRng } = await import("../src/core");
const { freshItem } = await import("../src/host");
const { sentences } = await import("../src/voix");
const { ELEMENTS } = await import("../src/illustrations");
const { imageImagier } = await import("../src/imagier");
const { app } = await import("../src/app");
const A = await import("../src/activities/orchestre");
const S = await import("../src/activities/orchestre_scene");
const { orchestre, PHRASES_ORCHESTRE: ph, voiceLines, aPresenter, connus, dejaRencontre, marquer, musiciens, orchestreStickerSVG } = A;
type Item = import("../src/activities/orchestre").OrchestreItem;
type Kind = import("../src/activities/orchestre").Kind;
type Ctx = import("../src/host").Ctx;

// (il a déjà rangé des instruments dans une famille : l'intrus peut venir)
const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: { "ART.MUSIQUE.FAMILLES": { n: 1 } }, knownK: 0, stairs: {}, ...plus }) as never;
/** `vus` : les instruments déjà rencontrés (« tous » : les quarante-cinq). */
const ctx = (graine: number, vus: readonly string[] | "tous" = "tous", p: never = profil()): Ctx =>
  ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: 1798020000000, objets: Object.fromEntries((vus === "tous" ? INSTRUMENTS.map((x) => x.id) : vus).map((id, i) => [`+${id}`, 1000 + i])) }) as never;
const NIVEAUX = [1, 2, 3, 4, 5, 6];
const tirages = new Map<number, Item[]>();
/** 2 000 exercices d'un niveau, tirés une fois pour toutes ; l'enfant a déjà rencontré tous les instruments. */
const items = (n: number): Item[] => { if (!tirages.has(n)) tirages.set(n, Array.from({ length: 2000 }, (_, i) => orchestre.generate(n, ctx(i + 1)))); return tirages.get(n)!; };
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
/** Ce qui n'est pas enregistré, dans ce que dit l'hôte. */
const dites = (t: string) => bouts(t).flatMap((b) => (b.texte ? sentences(b.texte) : [])).filter((s) => !PHRASES.has(s));
/** Les sons écrits dans une phrase, dans l'ordre. */
const sons = (t: string) => bouts(t).flatMap((b) => (b.son ? [b.son] : []));
const impose = (v: object, level = 3, graine = 1, c: Ctx = ctx(graine)): Item => {
  (globalThis as any).__archipelTest = { orchestre: [v] };
  try { return orchestre.generate(level, c); } finally { delete (globalThis as any).__archipelTest; }
};

describe("les niveaux", () => {
  const RANG_MAX: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 3, 5: 4, 6: 4 };
  const SORTES: Record<number, Kind[]> = { 1: ["nommer", "ecouter"], 2: ["ecouter", "nommer", "geste", "qui-geste"], 3: ["ecouter", "dire", "nommer", "geste", "qui-geste"], 4: ["ecouter", "comparer", "son", "dire", "geste", "qui-geste"], 5: ["nommer", "dire", "ecouter", "quel-son", "son"], 6: ["ecouter", "quel-son", "famille", "intrus"] };
  test("chaque compétence est au référentiel, et chaque sorte de question est à son niveau", () => {
    for (const s of orchestre.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity}`).toBe(`${s} orchestre`);
    for (const n of NIVEAUX) expect([n, new Set(items(n).map((it) => it.kind))]).toEqual([n, new Set(SORTES[n])]);
    expect(new Set(NIVEAUX.flatMap((n) => items(n).map((it) => it.skill)))).toEqual(new Set(orchestre.skills));
  });
  test("des plus connus aux plus difficiles : un instrument attend son niveau, dans la question et dans les réponses", () => {
    for (const n of NIVEAUX) for (const it of items(n)) for (const id of [it.cible, ...it.choix].filter((x) => INSTRUMENT[x])) expect([n, it.kind, id, INSTRUMENT[id].rang <= RANG_MAX[n]]).toEqual([n, it.kind, id, true]);
    // chacun se voit (ou se nomme) d'abord ; son son ne se demande qu'au niveau d'après
    for (const n of [2, 3, 4]) { const r = Math.max(...items(n).filter((it) => it.kind === "ecouter").map((it) => INSTRUMENT[it.cible].rang)); expect([n, r]).toEqual([n, n - 1]); }
    expect(Math.max(...items(6).filter((it) => it.kind === "ecouter").map((it) => INSTRUMENT[it.cible].rang))).toBe(4);
  });
  test("les quarante-cinq instruments sont demandés, à voir et à écouter ; chaque son à comparer aussi", () => {
    const vus = new Set(NIVEAUX.flatMap((n) => items(n).map((it) => `${it.kind}:${it.cible}${it.qualite ? `:${it.qualite}` : ""}`)));
    const prevus = [
      ...INSTRUMENTS.flatMap((x) => [`nommer:${x.id}`, `ecouter:${x.id}`]),
      ...INSTRUMENTS.filter((x) => x.geste && x.rang <= 3).map((x) => `qui-geste:${x.id}`),
      ...INSTRUMENTS.filter((x) => x.geste && x.rang <= 3 && !SUR_L_IMAGE_DU_GESTE.includes(x.id)).map((x) => `geste:${x.id}`),
      ...Object.values(COUPLES).flatMap((c) => c.avec.flatMap((id) => c.deux.flatMap((q) => [`comparer:${id}:${q}`, ...((c.seul ?? c.avec).includes(id) ? [`son:${id}:${q}`] : [])]))),
      ...INSTRUMENTS.filter((x) => x.classe && x.rang <= 3).flatMap((x) => [`famille:${x.id}`, `intrus:${x.id}`]),
    ];
    expect(prevus.filter((x) => !vus.has(x))).toEqual([]);
    // l'image du geste montre un tambour, des maracas : « comment en joue-t-on ? » se résoudrait sans réfléchir
    expect(SUR_L_IMAGE_DU_GESTE).toEqual(["tambour", "maracas", "batterie", "timbales"]); expect([...vus].filter((x) => SUR_L_IMAGE_DU_GESTE.some((id) => x === `geste:${id}`))).toEqual([]);
    // un son seul : jamais le xylophone, la guitare ni le violoncelle, pour grave ou aigu
    expect([...vus].filter((x) => /^son:(xylophone|guitare|violoncelle):(grave|aigu)$/.test(x))).toEqual([]);
  });
  test("le dosage : chaque niveau fait surtout ce qu'il annonce", () => {
    const part = (n: number, k: Kind) => items(n).filter((it) => it.kind === k).length / items(n).length;
    const DOSES: [number, Kind, number, number][] = [[1, "nommer", 0.5, 0.6], [1, "ecouter", 0.4, 0.5], [2, "ecouter", 0.25, 0.35], [2, "nommer", 0.32, 0.42], [3, "ecouter", 0.3, 0.42], [3, "nommer", 0.23, 0.33], [4, "ecouter", 0.3, 0.42], [4, "comparer", 0.17, 0.27], [4, "son", 0.13, 0.23], [5, "nommer", 0.23, 0.33], [5, "ecouter", 0.25, 0.35], [6, "ecouter", 0.36, 0.48], [6, "famille", 0.15, 0.25], [6, "intrus", 0.15, 0.25]];
    for (const [n, k, min, max] of DOSES) expect([n, k, part(n, k) > min && part(n, k) < max, Math.round(100 * part(n, k))]).toEqual([n, k, true, Math.round(100 * part(n, k))]);
    // l'intrus parle de « famille » : pas avant d'avoir rangé un premier instrument
    const neuf = profil({ skills: {} });
    for (let g = 1; g <= 400; g++) expect(orchestre.generate(6, ctx(g, "tous", neuf)).kind).not.toBe("intrus");
  });
  test("ceux que l'enfant n'a pas revus depuis longtemps passent d'abord", () => {
    const premiers = duRang(1).map((x) => x.id), c = (g: number) => { const k = ctx(g); premiers.forEach((id, i) => { k.objets![id] = 5000 + i; }); return k; };
    for (let g = 1; g <= 300; g++) { const it = orchestre.generate(1, c(g)); expect([it.cible, premiers.indexOf(it.cible) < 5]).toEqual([it.cible, true]); }
  });
  test("« Quel instrument a des touches ? » : jamais à côté d'un instrument à pistons ou à clés, qui se défendrait", () => {
    expect(AVEC_DES_CLES.every((id) => INSTRUMENT[id].geste === "souffler")).toBe(true);
    let n = 0;
    for (const niveau of [2, 3, 4]) for (const it of items(niveau)) if (it.kind === "qui-geste" && INSTRUMENT[it.cible].geste === "appuyer") { n++; expect(it.choix.filter((id) => AVEC_DES_CLES.includes(id))).toEqual([]); expect(it.choix.length).toBe(3); }
    expect(n).toBeGreaterThan(20);
  });
  test("les réponses proposées : la bonne, des leurres tous différents, une seule réponse vraie", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      expect(new Set(it.choix).size).toBe(it.choix.length);
      const x = INSTRUMENT[it.cible];
      if (it.kind === "geste") { expect(it.choix).toContain(x.geste!); expect(it.choix.length).toBe(3); }
      else if (it.kind === "famille") { expect(it.choix).toEqual(["cordes", "vents", "percussions"]); expect(it.choix).toContain(x.famille); expect(x.classe).toBe(true); }
      else if (it.kind === "comparer" || it.kind === "son") { expect(it.choix.length).toBe(2); expect(it.choix).toContain(it.qualite!); }
      else { expect(it.choix).toContain(it.cible); expect([it.kind, it.choix.length]).toEqual([it.kind, it.kind === "intrus" ? 4 : 3]); }
      if (it.kind === "qui-geste") for (const y of it.choix.filter((id) => id !== it.cible)) expect(GESTES_FAUX[x.geste!]).toContain(INSTRUMENT[y].geste!);
      if (it.kind === "intrus") {
        const f = A.familleDesAutres(it), trois = it.choix.filter((id) => id !== it.cible).map((id) => INSTRUMENT[id]);
        expect(trois.every((y) => y.classe && y.famille === f)).toBe(true); expect(x.classe).toBe(true); expect(x.famille).not.toBe(f);
      }
    }
  });
  test("à l'oreille, une seule réponse se défend : jamais deux sons presque pareils, sauf les pièges choisis, aux deux derniers niveaux", () => {
    for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.kind === "ecouter" || x.kind === "quel-son")) {
      const l = it.choix.map((id) => INSTRUMENT[id]), faux = l.filter((y) => y.id !== it.cible), x = INSTRUMENT[it.cible];
      for (const y of faux) {
        expect([it.cible, y.id, aEcouterEnsemble(x, y)]).toEqual([it.cible, y.id, true]);
        if (n <= 4 || it.kind === "quel-son") expect([n, it.cible, y.id, piegesDe(x.id).includes(y.id)]).toEqual([n, it.cible, y.id, false]);
        if (n <= 2) { expect(y.timbre).not.toBe(x.timbre); expect(y.famille).not.toBe(x.famille); }
      }
      expect(new Set(faux.map((y) => y.timbre)).size).toBe(faux.length);
    }
    const pieges = items(5).filter((it) => it.kind === "ecouter");
    expect(pieges.filter((it) => it.choix.some((id) => piegesDe(it.cible).includes(id))).length / pieges.length).toBeGreaterThan(0.9);
  });
  test("à l'œil, jamais deux instruments voisins avant le niveau 4 (le violon et le violoncelle, la trompette et le trombone)", () => {
    for (const n of [1, 2, 3]) for (const it of items(n).filter((x) => x.kind === "nommer" || x.kind === "dire")) for (const a of it.choix) for (const b of it.choix) expect([n, a, b, seRessemblent(a, b)]).toEqual([n, a, b, false]);
    // ensuite, il y en a un : l'œil doit regarder mieux
    const tard = items(5).filter((x) => (x.kind === "nommer" || x.kind === "dire") && INSTRUMENTS.some((y) => y.rang <= INSTRUMENT[x.cible].rang && seRessemblent(x.cible, y.id) && !nomLargeDe(y.id, x.cible)));
    expect(tard.length).toBeGreaterThan(200); expect(tard.every((it) => it.choix.some((id) => seRessemblent(it.cible, id)))).toBe(true);
  });
  test("dire son nom : jamais un nom plus large à côté du sien (une timbale est aussi un tambour, un balafon un xylophone)", () => {
    for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.kind === "nommer" || x.kind === "dire")) for (const id of it.choix) expect([it.cible, id, nomLargeDe(id, it.cible)]).toEqual([it.cible, id, false]);
    // ce que dit sa fiche d'un autre instrument n'est jamais proposé comme une erreur
    for (const x of INSTRUMENTS) for (const [mot, large] of [["tambour", "tambour"], ["xylophone", "xylophone"], ["cloches", "cloches"]]) if (x.id !== large && new RegExp(`\\b${mot}s?\\b`, "i").test(x.fiche) && x.id !== "banjo") expect([x.id, nomLargeDe(large, x.id)]).toEqual([x.id, true]);
  });
  test("une partie de cinq exercices : tous différents, à chaque niveau, dans les deux parcours", () => {
    for (const p of [profil(), profil({ parcours: "premiers" })]) for (const n of NIVEAUX) for (let g = 1; g <= 60; g++) {
      const c = ctx(g, "tous", p), vus: Record<string, number> = {}, l = Array.from({ length: 5 }, () => freshItem(orchestre as never, n, c, vus, 80, 0) as unknown as Item);
      expect(new Set(l.map((it) => orchestre.identity!(it))).size).toBe(5);
    }
  });
  test("« Premiers pas » : deux réponses pour commencer, et le mot juste quand même", () => {
    const p = profil({ parcours: "premiers" });
    for (let g = 1; g <= 300; g++) for (const n of [1, 2]) { const it = orchestre.generate(n, ctx(g, "tous", p)); expect(it.choix.length).toBe(2); expect(it.guess).toBe(0.5); }
  });
});

describe("un instrument nouveau se présente avant qu'on en parle", () => {
  test("la parade : trois à la fois, du plus connu au plus rare, aux sons bien différents ; plus rien à présenter, plus de parade", () => {
    const c = ctx(1, []);
    expect(aPresenter(c, 1).map((x) => x.id)).toEqual(["piano", "guitare", "tambour"]);
    const tous: string[] = [];
    for (let k = 0; k < 40; k++) {
      const l = aPresenter(c, 4); if (!l.length) break;
      if (l.length === 3) expect(new Set(l.map((x) => x.timbre)).size).toBeGreaterThanOrEqual(2);
      l.forEach((x) => { tous.push(x.id); marquer(c, x.id); });
    }
    // au-dessus du niveau 1, les dix premiers sont supposés connus : la parade commence au deuxième rang
    expect(tous.length).toBe(35); expect(tous.map((id) => INSTRUMENT[id].rang).every((r, i, t) => !i || r >= t[i - 1])).toBe(true);
    expect(aPresenter(c, 4)).toEqual([]);
  });
  test("tant qu'il en reste à présenter, on ne parle que de ceux qu'il a rencontrés", () => {
    const vus = ["harpe", "gong", "saxophone"], c = ctx(1, vus);
    expect(connus(c, 2).map((x) => x.id).sort()).toEqual([...vus].sort()); expect(connus(c, 1).length).toBe(10);
    for (let g = 1; g <= 300; g++) { const it = orchestre.generate(2, ctx(g, vus)); if (INSTRUMENT[it.cible].rang === 2) expect(vus).toContain(it.cible); }
    // moins de trois : on demande n'importe lequel, et il se présente juste avant
    expect(connus(ctx(1, ["harpe"]), 2).length).toBe(12);
  });
  withDom("juste avant sa première question, il est sur la scène, et on l'entend ; ensuite, plus jamais", async () => {
    const c = ctx(1, []), it = impose({ kind: "nommer", cible: "harpe" }, 2, 1, c);
    const s = orchestre.avant!(it, c, async () => {})!;
    expect(s.nom).toBe("rencontre"); expect(s.texte).toBe("Voici la harpe. On pince ses longues cordes avec les doigts. ♪harpe♪"); expect(dites(s.texte)).toEqual([]);
    document.body.replaceChildren(s.el); let finie = false; void s.fin.then(() => { finie = true; });
    s.el.querySelector<HTMLElement>(".es-suite")!.click(); await attendre();
    expect([finie, dejaRencontre(c, "harpe"), orchestre.avant!(it, c, async () => {})]).toEqual([true, true, null]);
    // les dix plus connus, et les questions sur le son seul (grave, aigu…), n'attendent pas
    expect(orchestre.avant!(impose({ kind: "nommer", cible: "violon" }, 1, 1, c), c, async () => {})).toBeNull();
    expect(orchestre.avant!(impose({ kind: "son", cible: "gong", qualite: "fort" }, 4, 1, c), c, async () => {})).toBeNull();
  });
});

describe("tout ce que dit Kiki est enregistré", () => {
  test("les consignes et les bonnes réponses de tous les exercices", () => {
    const manque = new Set<string>();
    for (const n of NIVEAUX) for (const it of items(n)) for (const t of [it.prompt, orchestre.success!(it)]) dites(t).forEach((s) => manque.add(s));
    expect([...manque]).toEqual([]);
  });
  test("chaque son demandé existe", () => {
    const l = new Set(NIVEAUX.flatMap((n) => items(n).flatMap((it) => [...sons(it.prompt), ...sons(orchestre.success!(it))])));
    expect([...l].filter((id) => !existsSync(join(racine, "public/musique", `${id}.mp3`)))).toEqual([]); expect(l.size).toBeGreaterThan(70);
  });
  test("le français des phrases : au pluriel, sans article en trop, une majuscule partout", () => {
    expect([ph.ou(INSTRUMENT.maracas), ph.ou(INSTRUMENT.harpe), ph.ca(INSTRUMENT.cymbales), ph.ca(INSTRUMENT.orgue), ph.voila(INSTRUMENT.grelots), ph.bulle(INSTRUMENT.harmonica)])
      .toEqual(["Où sont les maracas ?", "Où est la harpe ?", "Ça, ce sont les cymbales.", "Ça, c'est l'orgue.", "Oui ! Voilà les grelots.", "L'harmonica."]);
    for (const x of voiceLines()) { expect(x.text).toMatch(/^\p{Lu}/u); expect(x.text).toMatch(/[.?!]$/); expect(x.text).not.toMatch(/ {2}|♪|undefined/); }
  });
  test("une consigne ne donne jamais la réponse : on n'y nomme pas l'instrument caché, ni sa famille", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      const t = sansMusique(it.prompt).toLowerCase(), x = INSTRUMENT[it.cible];
      if (["ecouter", "dire", "qui-geste", "intrus"].includes(it.kind)) expect([it.kind, t.includes(x.nom)]).toEqual([it.kind, false]);
      if (it.kind === "ecouter") expect(sons(it.prompt)).toEqual([it.cible]);
      if (["dire", "nommer", "quel-son", "comparer", "intrus"].includes(it.kind)) expect(sons(it.prompt)).toEqual([]);
    }
  });
});

type Rep = { juste: boolean; dit?: string }[];
function jouer(it: Item) {
  const reps: Rep = [], dits: string[] = [], reecoutes: (string | undefined)[] = [], stage = document.createElement("div");
  document.body.replaceChildren(stage);
  const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); }, hintStep: () => 0, finJouee: () => {}, etape: () => {}, reecouter: (t?: string) => { reecoutes.push(t); } } as never;
  orchestre.render(it, view);
  const toucher = (sel: string) => { const e = stage.querySelector(sel); if (!e) throw new Error(`rien ne répond à ${sel}`); e.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
  return { stage, reps, dits, reecoutes, view, toucher };
}
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
/** Attend que ce soit vrai (une machine lente a le temps) ; rend faux après `ms`. */
const jusqua = async (vrai: () => boolean, ms = 6000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (vrai()) return true; await attendre(8); } return false; };

describe("ce que l'enfant voit et entend", () => {
  withDom("chaque carte a son image et son nom ; celles d'une famille, d'un geste, d'un animal se disent", () => {
    for (const n of NIVEAUX) for (const it of items(n).slice(0, 80)) {
      const j = jouer(it), cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]"));
      expect(cartes.map((c) => c.dataset.t)).toEqual(it.choix);
      for (const c of cartes) {
        expect([it.kind, (c.getAttribute("aria-label") ?? "").length > 3, !!c.querySelector("img, .emo")]).toEqual([it.kind, true, true]);
        if (["geste", "famille", "son"].includes(it.kind)) expect([it.kind, c.dataset.say!.length > 5, dites(c.dataset.say!)]).toEqual([it.kind, true, []]);
        if (["nommer", "ecouter", "qui-geste", "intrus"].includes(it.kind)) expect([it.kind, c.dataset.say]).toEqual([it.kind, undefined]);
      }
    }
  });
  withDom("chaque image est celle de l'instrument, et le nom lu par VoiceOver est le sien", () => {
    const image = (id: string) => /src="([^"]+)"/.exec(S.instrumentHTML(id))![1];
    expect(new Set(INSTRUMENTS.map((x) => image(x.id))).size).toBe(45);
    for (const it of NIVEAUX.flatMap((n) => items(n).filter((x) => ["nommer", "ecouter", "qui-geste", "intrus"].includes(x.kind)).slice(0, 60))) {
      const l = Array.from(jouer(it).stage.querySelectorAll<HTMLElement>("[data-t]"));
      expect(l.map((c) => [c.getAttribute("aria-label"), c.querySelector("img")!.getAttribute("src")])).toEqual(it.choix.map((id) => [INSTRUMENT[id].nom.replace(/^./, (x) => x.toUpperCase()), image(id)]));
    }
  });
  withDom("les notes montent de l'instrument qui joue, jamais d'un autre ; elles ne trahissent pas la bonne boîte à musique", async () => {
    const essai = { dureeSon: 25 }; (globalThis as any).__archipelTest = essai;
    const notes = async (j: ReturnType<typeof jouer>, son: string) => { const fin = musique.jouer(son); const oui = j.stage.querySelector(".or-kiosque")!.classList.contains("or-joue"); await fin; expect(j.stage.querySelector(".or-kiosque")!.classList.contains("or-joue")).toBe(false); return oui; };
    try {
      const e = jouer(impose({ kind: "ecouter", cible: "violon" }, 1)); (globalThis as any).__archipelTest = essai; await attendre(30);
      expect([await notes(e, "violon"), await notes(e, "triangle")]).toEqual([true, false]);
      const q = jouer(impose({ kind: "quel-son", cible: "harpe", choix: ["gong", "harpe", "trompette"] }, 5)); (globalThis as any).__archipelTest = essai; await attendre(30);
      expect([await notes(q, "gong"), await notes(q, "harpe"), await notes(q, "trompette")]).toEqual([false, false, false]);
      q.toucher('[data-t="harpe"]'); expect(await notes(q, "harpe")).toBe(true); // trouvée : elle joue pour de bon
      const c = jouer(impose({ kind: "comparer", cible: "piano", qualite: "aigu" }, 4)); (globalThis as any).__archipelTest = essai; await attendre(30);
      expect([await notes(c, "piano-grave"), await notes(c, "piano-aigu"), await notes(c, "violon-aigu")]).toEqual([true, true, false]);
      const g = jouer(impose({ kind: "dire", cible: "guitare" }, 3)); (globalThis as any).__archipelTest = essai; await attendre(30); expect([await notes(g, "guitare"), await notes(g, "guitare-electrique")]).toEqual([true, false]);
    } finally { delete (globalThis as any).__archipelTest; }
  });
  withDom("la fête est discrète, et l'exercice suivant attend que le rideau soit ouvert", async () => {
    const it = impose({ kind: "ecouter", cible: "violon" }, 1), j = jouer(it), attendues: Promise<unknown>[] = [];
    expect(orchestre.feteDiscrete!(it)).toBe(true);
    (j.view as any).finJouee = (p: Promise<unknown>) => attendues.push(p);
    j.toucher('[data-t="violon"]'); expect(attendues.length).toBe(1);
    let ouvert = false; void attendues[0].then(() => { ouvert = true; }); await attendre(300); expect(ouvert).toBe(false); await attendre(450); expect(ouvert).toBe(true);
  });
  withDom("les yeux fermés : le rideau cache l'instrument, il s'ouvre sur lui quand l'enfant l'a reconnu", async () => {
    const it = impose({ kind: "ecouter", cible: "violon" }, 1), j = jouer(it), k = j.stage.querySelector<HTMLElement>(".or-kiosque")!;
    expect(it.prompt).toBe("Écoute. ♪violon♪ Quel instrument joue ?");
    expect([k.classList.contains("or-ferme"), k.querySelector(".or-place")!.innerHTML]).toEqual([true, ""]);
    // l'écran ne souffle pas la réponse à qui l'inspecte
    expect(k.getAttribute("aria-label")).not.toContain("violon");
    const faux = it.choix.find((id) => id !== "violon")!;
    j.toucher(`[data-t="${faux}"]`);
    expect(j.reps[0]).toEqual({ juste: false, dit: `${ph.ca(INSTRUMENT[faux])} ♪${faux}♪ Et voici le son à trouver. ♪violon♪` });
    expect(k.classList.contains("or-ferme")).toBe(true);
    j.toucher('[data-t="violon"]');
    expect([j.reps[1].juste, k.classList.contains("or-ferme"), k.querySelectorAll(".or-place img").length]).toEqual([true, false, 1]);
    expect(orchestre.success!(it)).toBe("Oui ! Voilà le violon. ♪violon♪");
  });
  withDom("toucher le kiosque : on réécoute l'instrument ; toute la question, quand son son est la réponse", () => {
    const l: [object, number, string | undefined][] = [
      [{ kind: "ecouter", cible: "violon" }, 1, "♪violon♪ Quel instrument joue ?"], [{ kind: "dire", cible: "harpe" }, 3, "♪harpe♪"], [{ kind: "geste", cible: "harpe" }, 2, "♪harpe♪"], [{ kind: "famille", cible: "harpe" }, 6, "♪harpe♪"],
      [{ kind: "son", cible: "tambour", qualite: "fort" }, 4, "♪tambour-fort♪ Est-ce un son fort, ou un son doux ?"], [{ kind: "quel-son", cible: "harpe" }, 5, undefined], [{ kind: "comparer", cible: "piano", qualite: "aigu" }, 4, undefined],
    ];
    for (const [v, n, dit] of l) {
      const j = jouer(impose(v, n)), k = j.stage.querySelector<HTMLElement>(".or-kiosque")!;
      expect([k.getAttribute("role"), k.tabIndex]).toEqual(["button", 0]);
      j.toucher(".or-kiosque"); k.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      expect([v, j.reecoutes]).toEqual([v, [dit, dit]]); expect(j.reps).toEqual([]); if (dit) expect(dites(dit)).toEqual([]);
    }
  });
  withDom("une erreur nomme ce que l'enfant a touché, et dit la vérité", () => {
    const attendus: [object, number, string, string][] = [
      [{ kind: "nommer", cible: "harpe", choix: ["harpe", "gong", "triangle"] }, 2, "gong", "Ça, c'est le gong. Cherche encore."],
      [{ kind: "geste", cible: "harpe", choix: ["pincer", "souffler", "taper"] }, 2, "souffler", "Ici, on ne souffle pas. Regarde bien l'instrument, et essaie encore."],
      [{ kind: "qui-geste", cible: "harpe", choix: ["harpe", "xylophone", "trompette"] }, 2, "xylophone", "Ça, c'est le xylophone. On tape dessus. Cherche encore."],
      [{ kind: "dire", cible: "harpe", choix: ["harpe", "gong", "triangle"] }, 3, "triangle", "Ça, c'est le triangle. Regarde bien, et écoute encore."],
      [{ kind: "quel-son", cible: "harpe", choix: ["harpe", "gong", "trompette"] }, 5, "gong", "Ça, c'est le gong. Cherche encore."],
      [{ kind: "comparer", cible: "piano", qualite: "aigu" }, 4, "grave", "Grave, comme un gros ours. Écoute encore."],
      [{ kind: "son", cible: "piano", qualite: "aigu" }, 4, "grave", "Voici un son grave. ♪piano-grave♪ Et voici le son à trouver. ♪piano-aigu♪"],
      [{ kind: "famille", cible: "harpe" }, 6, "vents", "Les vents : on souffle de l'air dedans. Regarde bien l'instrument, et essaie encore."],
      [{ kind: "intrus", cible: "gong", famille: "cordes", choix: ["gong", "harpe", "violon", "guitare"] }, 6, "violon", "Ça, c'est le violon. Les cordes : on fait trembler une corde. Cherche encore."],
    ];
    for (const [v, n, touche, dit] of attendus) { const j = jouer(impose(v, n)); j.toucher(`[data-t="${touche}"]`); expect([v, j.reps]).toEqual([v, [{ juste: false, dit }]]); expect(dites(dit)).toEqual([]); }
  });
  withDom("les aides : quatre, de plus en plus fortes ; la dernière montre, et tout est enregistré", () => {
    for (const n of NIVEAUX) for (const it of items(n).slice(0, 120)) {
      const j = jouer(it), bon = it.kind === "geste" ? INSTRUMENT[it.cible].geste! : it.kind === "famille" ? INSTRUMENT[it.cible].famille : it.qualite ?? it.cible;
      const l = [1, 2, 3, 4].map((k) => orchestre.hint(it, k, j.view));
      expect([it.kind, l.flatMap(dites), l.every((t) => t.length > 5 && !/undefined/.test(t))]).toEqual([it.kind, [], true]);
      expect(l.flatMap(sons).filter((id) => !existsSync(join(racine, "public/musique", `${id}.mp3`)))).toEqual([]);
      const cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")), ecartees = cartes.filter((c) => c.style.pointerEvents === "none");
      expect(ecartees.map((c) => c.dataset.t)).not.toContain(bon); expect(ecartees.length).toBe(it.choix.length > 2 ? 1 : 0);
      expect(cartes.filter((c) => c.classList.contains("glow")).map((c) => c.dataset.t)).toEqual([bon]);
      // les deux premières ne donnent pas la réponse : ni le nom de l'instrument qu'on cherche à reconnaître
      if (it.kind === "ecouter" || it.kind === "dire") for (const t of l.slice(0, 2)) expect([it.kind, sansMusique(t).toLowerCase().includes(`${INSTRUMENT[it.cible].nom}.`)]).toEqual([it.kind, false]);
    }
  });
  withDom("deuxième erreur : l'aide commence par ce que l'enfant vient de toucher", () => {
    const it = impose({ kind: "nommer", cible: "harpe", choix: ["harpe", "gong", "triangle"] }, 2), stage = document.createElement("div");
    document.body.replaceChildren(stage); let dit = "";
    const view = { stage, rng: makeRng(3), say: async () => {}, hintStep: () => 0, answer: (ok: boolean) => { if (!ok) dit = orchestre.hint(it, 2, view); } } as never;
    orchestre.render(it, view); stage.querySelector<HTMLElement>('[data-t="gong"]')!.click();
    expect(dit).toBe("Ça, c'est le gong. Écoute l'instrument qu'on cherche. ♪harpe♪");
    // « Quel instrument a des cordes qu'on pince ? » : le dessin du geste paraît avec la première aide, quelle qu'elle soit
    for (const k of [1, 2]) {
      const q = impose({ kind: "qui-geste", cible: "harpe" }, 2), j = jouer(q), geste = () => j.stage.querySelector(".or-geste")!;
      expect([geste().classList.contains("vu"), geste().innerHTML.includes("geste-pincer")]).toEqual([false, true]); orchestre.hint(q, k, j.view); expect([k, geste().classList.contains("vu")]).toEqual([k, true]);
    }
  });
  withDom("une aide ne nomme jamais une autre réponse proposée (« comme un très grand violon »), ni ne pousse vers une autre famille", () => {
    const vues: string[] = [];
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (!["nommer", "dire", "ecouter", "qui-geste", "famille", "quel-son"].includes(it.kind)) continue;
      const x = INSTRUMENT[it.cible], j = { stage: { querySelector: () => null } } as never, faux = it.choix.filter((id) => INSTRUMENT[id] && id !== it.cible);
      for (const k of [1, 2]) {
        // la deuxième aide de l'écoute présente exprès un autre instrument, avec son son, pour comparer ; celle du son à trouver aussi
        if (k === 2 && ["ecouter", "quel-son"].includes(it.kind)) continue;
        const t = sansMusique(orchestre.hint(it, k, j));
        for (const id of faux) if (nomme(t, id)) vues.push(`${it.kind} ${k} ${it.cible} : ${t}`);
        if (["dire", "ecouter"].includes(it.kind) && nomme(t, it.cible)) vues.push(`${it.kind} ${k}, sa réponse : ${t}`);
        if (it.kind === "famille" && x.famille === "cordes" && /tambour|tape|souffle/i.test(t) && k === 1) vues.push(`famille ${it.cible} : ${t}`);
      }
      if (it.kind === "famille") expect([it.cible, orchestre.hint(it, 1, j)]).toEqual([it.cible, commentJouer(x)]);
    }
    expect([...new Set(vues)]).toEqual([]);
    // ce qui remplace une fiche qui nomme un autre instrument n'en nomme aucun
    for (const x of INSTRUMENTS) { const t = decrire(x, INSTRUMENTS.map((y) => y.id)); expect([x.id, INSTRUMENTS.filter((y) => nomme(t, y.id)).map((y) => y.id)]).toEqual([x.id, []]); expect(decrire(x, [])).toBe(x.fiche); }
    expect([nomme("De gros tambours ronds.", "tambour"), nomme("De gros tambours ronds.", "tambourin"), nomme("Comme un très grand violon.", "violoncelle"), nomme("Le cor sonne.", "cor"), nomme("Ses cordes.", "cor"), nomme("Une petite flûte.", "flute-de-pan")]).toEqual([true, false, false, true, false, true]);
  });
  withDom("la deuxième aide apporte du nouveau : le son qu'on cherche, ou un des autres et son nom, jamais une réponse déjà écartée", () => {
    const c = impose({ kind: "comparer", cible: "piano", qualite: "aigu" }, 4); expect(orchestre.hint(c, 2, jouer(c).view)).toBe("Voici un son aigu. ♪piano-aigu♪ Cherche le même son.");
    const q = impose({ kind: "quel-son", cible: "harpe", choix: ["gong", "harpe", "trompette"] }, 5), j = jouer(q); expect(orchestre.hint(q, 2, j.view)).toBe("Ça, c'est le gong. ♪gong♪ Cherche encore.");
    // la troisième aide en écarte un ; si l'enfant redemande la deuxième ensuite, elle parle de celui qui reste
    for (const v of [{ kind: "quel-son", cible: "harpe", choix: ["gong", "harpe", "trompette"] }, { kind: "ecouter", cible: "harpe", choix: ["gong", "harpe", "trompette"] }]) {
      const it = impose(v, 5), k = jouer(it); orchestre.hint(it, 3, k.view);
      const ecarte = Array.from(k.stage.querySelectorAll<HTMLElement>("[data-t]")).find((x) => x.style.pointerEvents === "none")!.dataset.t!, reste = ["gong", "trompette"].find((id) => id !== ecarte)!;
      const t = orchestre.hint(it, 2, k.view); expect([it.kind, sons(t).includes(ecarte), sons(t).includes(reste)]).toEqual([it.kind, false, true]);
    }
  });
  test("l'astuce pour le parent parle de la bonne question : l'ours et l'oiseau pour grave ou aigu, pas pour fort ou doux", () => {
    const tip = (q: string, id: string) => orchestre.tip(impose({ kind: "son", cible: id, qualite: q }, 4));
    expect([tip("grave", "piano"), tip("doux", "tambour"), tip("long", "violon")].map((t) => [/ours.*oiseau/.test(t), /lion.*souris/.test(t), /longue ou courte/.test(t)])).toEqual([[true, false, false], [false, true, false], [false, false, true]]);
  });
  withDom("« Dis son nom tout haut » : trois bulles qui parlent, et le bouton de l'adulte en mode accompagné seulement", () => {
    const avant = app.data;
    try {
      app.data = { ...app.data, settings: { ...app.data.settings, accompanied: true } };
      const it = impose({ kind: "dire", cible: "harpe" }, 3), j = jouer(it);
      expect(Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).map((b) => b.dataset.say)).toEqual(it.choix.map((id) => ph.bulle(INSTRUMENT[id])));
      expect(j.stage.querySelector(".or-kiosque")!.getAttribute("aria-label")).not.toContain("harpe");
      expect(j.stage.querySelectorAll("[data-adulte]").length).toBe(1); expect(it.pause).toBeGreaterThan(2000);
      app.data = { ...app.data, settings: { ...app.data.settings, accompanied: false } };
      expect(jouer(impose({ kind: "dire", cible: "harpe" }, 3)).stage.querySelectorAll("[data-adulte]").length).toBe(0);
    } finally { app.data = avant; }
  });
  withDom("la carte d'une famille ne montre jamais l'instrument qu'on range", () => {
    for (const f of Object.values(FAMILLES)) for (const id of f.exemples) {
      const j = jouer(impose({ kind: "famille", cible: id }, 6)), src = S.instrumentHTML(id).match(/src="([^"]+)"/)![1];
      const cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]"));
      expect(cartes.map((c) => c.querySelectorAll("img").length)).toEqual([2, 2, 2]);
      expect(cartes.flatMap((c) => Array.from(c.querySelectorAll("img")).map((x) => x.getAttribute("src")))).not.toContain(src);
    }
  });
});

const clic = (e: Element) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }));
/** Laisse passer le temps de la scène sans l'attendre : les sons et les phrases sont rendus tout de suite. */
const finieOuPas = (s: { fin: Promise<void> }) => { const e = { finie: false }; void s.fin.then(() => { e.finie = true; }); return e; };
describe("les scènes", () => {
  withDom("la parade : chacun dit son nom, joue tout de suite, puis dit comment on en joue ; rien n'est compté ; le dernier finit la scène", async () => {
    const c = ctx(1, []), dits: string[] = [], s = orchestre.ouverture!({ ...c, profile: profil({ stairs: { orchestre: { level: 2 } } }) } as Ctx, async (t) => { dits.push(t); })!;
    document.body.replaceChildren(s.el); const e = finieOuPas(s), l = Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"));
    expect([s.nom, l.map((b) => b.dataset.t), s.texte, s.indice(1)]).toEqual(["parade", ["tambourin", "cloches", "accordeon"], S.PARADE.texte, S.PARADE.encore]);
    expect(l.map((b) => b.getAttribute("aria-label"))).toEqual(["Écouter le tambourin", "Écouter les cloches", "Écouter l'accordéon"]);
    clic(l[1]); await attendre(3);
    expect(dits).toEqual(["Les cloches. ♪cloches♪ On tire sur la corde, et la cloche sonne."]);
    expect([dejaRencontre(c, "cloches"), dejaRencontre(c, "tambourin"), l[1].classList.contains("or-vu"), e.finie]).toEqual([true, false, true, false]);
    // touché encore : son nom et son son, sans tout redire
    clic(l[1]); await attendre(3); expect(dits.at(-1)).toBe("Les cloches. ♪cloches♪");
    clic(l[0]); await attendre(3); clic(l[2]); await attendre(3);
    expect([dits.at(-1), e.finie, dits.flatMap(dites)]).toEqual([S.PARADE.fin, true, []]);
    // plus rien de nouveau au deuxième rang de ces trois-là : la partie suivante en présente d'autres
    expect(aPresenter(c, 2).map((x) => x.id)).not.toContain("cloches");
  });
  withDom("la parade présente le rang du niveau joué ; dans « Premiers pas », jamais plus loin, même après un niveau 5 gagné dans l'autre parcours", () => {
    const rangs = (level: number, plus: object = {}) => {
      const vus: string[] = [], r = new Set<number>();
      for (let k = 0; k < 40; k++) { const s = orchestre.ouverture!({ ...ctx(1, vus), profile: profil({ stairs: { orchestre: { level } }, ...plus }) } as Ctx, async () => {}); if (!s) break; for (const b of Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"))) { r.add(INSTRUMENT[b.dataset.t!].rang); vus.push(b.dataset.t!); } }
      return [...r].sort();
    };
    expect([1, 2, 3, 4, 5, 6].map((n) => rangs(n))).toEqual([[1], [2], [2, 3], [2, 3], [2, 3, 4], [2, 3, 4]]);
    expect([1, 2, 5].map((n) => rangs(n, { parcours: "premiers" }))).toEqual([[1], [2], [2]]);
  });
  /** La vraie voix de Plume (chaque morceau de texte dure `mot` ms) et de vrais sons (`son` ms) : ils se coupent comme dans l'appli. */
  const avecVoix = async (f: (o: { dits: string[]; sons: string[]; dire: (t: string) => Promise<void>; durees: { mot: number; son: number } }) => Promise<void>, repos: Partial<typeof S.REPOS> = {}) => {
    const texte = (speech as any).direTexte, avant = { ...S.REPOS }, dits: string[] = [], durees = { mot: 30, son: 60 }, sonsJoues: string[] = [];
    (speech as any).direTexte = (t: string, _r: unknown, my: number) => { dits.push(t); return new Promise<void>((r) => { const t0 = Date.now(), voir = () => { if (my !== (speech as any).token || Date.now() - t0 >= durees.mot) r(); else setTimeout(voir, 4); }; voir(); }); };
    (globalThis as any).__archipelTest = { get dureeSon() { return durees.son; }, sons: { push(id: string) { sonsJoues.push(id); dits.push(`♪${id}`); } }, concert: [] }; Object.assign(S.REPOS, repos);
    try { await f({ dits, sons: sonsJoues, dire: (t) => speech.say(t), durees }); } finally { document.body.replaceChildren(); speech.stop(); await jusqua(() => !speech.parle); (speech as any).direTexte = texte; Object.assign(S.REPOS, avant); delete (globalThis as any).__archipelTest; }
  };
  /** La scène dans son écran, avec de quoi ouvrir et fermer une fenêtre par-dessus. */
  const ecran = (el: HTMLElement) => {
    const x = document.createElement("div"); x.className = "screen"; x.appendChild(el); document.body.replaceChildren(x);
    const f = document.createElement("div"); f.className = "overlay";
    return { fenetre: (oui: boolean) => { if (oui) x.appendChild(f); else f.remove(); } };
  };
  withDom("la parade : toucher vite le même instrument ne l'empêche pas de jouer", () => avecVoix(async ({ dits, dire, durees }) => {
    durees.mot = 150; durees.son = 300;
    const entendus: string[] = [], s = S.parade(dire, [INSTRUMENT.harpe, INSTRUMENT.gong], (id) => { entendus.push(id); }); ecran(s.el);
    const [harpe] = Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"));
    // toucher, toucher encore, pendant son nom puis pendant qu'il joue : il ne recommence pas
    while (!entendus.length && dits.length < 20) { clic(harpe); await attendre(20); }
    expect([dits.slice(0, 2), dits.filter((t) => t === "La harpe.").length <= 2]).toEqual([["La harpe.", "♪harpe"], true]);
    // il a joué : le toucher encore le rejoue
    speech.stop(); await attendre(30); const n = dits.length; clic(harpe); expect(await jusqua(() => dits.length >= n + 2)).toBe(true); expect(dits.slice(n)).toEqual(["La harpe.", "♪harpe"]);
  }));
  withDom("la parade : ce que l'oreille ou Plume a coupé n'est pas « écouté » ; « Tu les as tous écoutés » attend que ce soit vrai", () => avecVoix(async ({ dits, dire, durees }) => {
    const entendus: string[] = [], s = S.parade(dire, [INSTRUMENT.harpe, INSTRUMENT.gong], (id) => { entendus.push(id); }), e = finieOuPas(s); ecran(s.el);
    const b = Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien")), points = () => b.map((x) => x.classList.contains("or-vu"));
    clic(b[0]); expect(await jusqua(() => !speech.parle && entendus.length === 1)).toBe(true); expect([entendus, points()]).toEqual([["harpe"], [true, false]]);
    // le deuxième dit son nom ; l'enfant touche l'oreille : la consigne le coupe
    durees.mot = 300; clic(b[1]); await attendre(20); durees.mot = 30; void dire(s.texte); await attendre(20);
    expect([entendus, points(), b[1].classList.contains("or-actif"), e.finie, dits.includes("♪gong"), dits.includes(S.PARADE.fin)]).toEqual([["harpe"], [true, false], false, false, false, false]);
    // puis la scène y revient d'elle-même, et finit pour de bon
    expect(await jusqua(() => e.finie)).toBe(true); expect([entendus, points(), dits.slice(-4)]).toEqual([["harpe", "gong"], [true, true], ["Le gong.", "♪gong", INSTRUMENT.gong.fiche, S.PARADE.fin]]);
  }, { parade: 600, consigne: 0 }));
  withDom("la parade : un son presque fini compte ; coupé tout de suite, non", () => avecVoix(async ({ dire, durees }) => {
    durees.mot = 10; durees.son = 3000;
    const entendus: string[] = [], l = [INSTRUMENT.harpe, INSTRUMENT.gong, INSTRUMENT.saxophone], s = S.parade(dire, l, (id) => { entendus.push(id); }); ecran(s.el);
    const b = Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"));
    clic(b[0]); await attendre(300); clic(b[1]); await attendre(5); expect([b.map((x) => x.classList.contains("or-actif")), entendus]).toEqual([[false, true, false], []]);
    await attendre(1100); clic(b[2]); await attendre(10); expect([entendus, b.map((x) => x.classList.contains("or-vu"))]).toEqual([["gong"], [false, true, false]]);
    // la coche passe à la suite : ce qui n'a pas joué reste à présenter
    const e = finieOuPas(s); clic(s.el.querySelector(".es-suite")!); speech.stop(); await attendre(10); expect([e.finie, entendus]).toEqual([true, ["gong"]]);
  }));
  withDom("la parade avance seule, présente chacun, et finit ; pas derrière la fenêtre « Revenir à la carte ? », et elle reprend quand elle se ferme", () => avecVoix(async ({ dits, dire, durees }) => {
    durees.mot = 15; durees.son = 20;
    const entendus: string[] = [], s = S.parade(dire, [INSTRUMENT.harpe, INSTRUMENT.gong], (id) => { entendus.push(id); if (id === "harpe") durees.son = 60000; }), e = finieOuPas(s), { fenetre } = ecran(s.el);
    fenetre(true); await attendre(400); expect(dits).toEqual([]);
    fenetre(false); s.reprendre!(); expect(await jusqua(() => entendus.length === 1)).toBe(true); expect(entendus).toEqual(["harpe"]);
    // la fenêtre coupe le deuxième : il n'est pas écouté, et la scène l'attend
    expect(await jusqua(() => dits.at(-1) === "♪gong")).toBe(true); fenetre(true); void dire("Tu veux revenir à la carte ?"); await attendre(400);
    expect([entendus, e.finie, dits.at(-1)]).toEqual([["harpe"], false, "Tu veux revenir à la carte ?"]);
    durees.son = 20; fenetre(false); s.reprendre!(); expect(await jusqua(() => e.finie)).toBe(true); expect([entendus, dits.at(-1)]).toEqual([["harpe", "gong"], S.PARADE.fin]);
  }, { parade: 90, consigne: 0 }));
  withDom("la parade : si l'enfant ne touche rien, elle commence toute seule ; ce qu'il a entendu est gardé tout de suite, même s'il revient à la carte juste après", () => avecVoix(async ({ dire, durees }) => {
    durees.mot = 15; durees.son = 20; const garder = app.save; let gardes = 0; (app as any).save = () => { gardes++; };
    try {
      const c = ctx(1, []), s = orchestre.ouverture!({ ...c, profile: profil({ stairs: { orchestre: { level: 2 } } }) } as Ctx, dire)!; ecran(s.el);
      expect(await jusqua(() => dejaRencontre(c, "tambourin"))).toBe(true); expect(gardes).toBeGreaterThanOrEqual(1);
      const n = gardes, r = orchestre.avant!(impose({ kind: "nommer", cible: "harpe" }, 2, 1, c), c, dire)!; ecran(r.el); r.el.querySelector<HTMLElement>(".es-suite")!.click(); expect([gardes, dejaRencontre(c, "harpe")]).toEqual([n + 1, true]);
    } finally { (app as any).save = garder; }
  }, { parade: 60, consigne: 0 }));
  withDom("la parade ne coupe pas une phrase en cours (la consigne redite) ; quand tout est écouté, Plume ne demande plus d'en écouter un", () => avecVoix(async ({ dits, dire, durees }) => {
    durees.mot = 700; durees.son = 20;
    const s = S.parade(dire, [INSTRUMENT.harpe, INSTRUMENT.gong], () => {}), e = finieOuPas(s); ecran(s.el);
    void speech.say(s.texte); await attendre(400); expect(dits).toEqual([s.texte.split(" ! ")[0] + " ! " + s.texte.split(" ! ")[1]]); // la minuterie a sonné quatre fois
    durees.mot = 15; expect(await jusqua(() => dits.includes("♪gong"))).toBe(true); durees.mot = 400;
    expect(await jusqua(() => dits.at(-1) === S.PARADE.fin)).toBe(true); expect(s.indice(1)).toBe(""); await attendre(20); expect([e.finie, dits.at(-1), dits.includes(S.PARADE.encore)]).toEqual([false, S.PARADE.fin, false]);
    expect(await jusqua(() => e.finie)).toBe(true);
  }, { parade: 90, consigne: 0 }));
  withDom("la rencontre quittée avant que l'instrument ait joué : il se présentera la prochaine fois", () => avecVoix(async ({ dire, durees }) => {
    durees.mot = 60000; const vus: string[] = [], s = S.rencontre(dire, INSTRUMENT.harpe, (id) => { vus.push(id); }); ecran(s.el);
    void speech.say(s.texte); await attendre(20); document.body.replaceChildren(); speech.stop(); await attendre(400); expect(vus).toEqual([]);
  }, { rencontre: 100 }));
  withDom("la parade : une aide présente le suivant ; le dernier d'un rang vient seul, au singulier", async () => {
    const dits: string[] = [], s = S.parade(async (t) => { dits.push(t); }, [INSTRUMENT.harpe, INSTRUMENT.gong], () => {}), e = finieOuPas(s);
    document.body.replaceChildren(s.el);
    expect(s.indice(2)).toBe(""); await attendre(3); expect(s.indice(3)).toBe(""); await attendre(3);
    expect([dits.length, e.finie]).toEqual([3, true]);
    const un: string[] = [], u = S.parade(async (t) => { un.push(t); }, [INSTRUMENT.triangle], () => {});
    document.body.replaceChildren(u.el); clic(u.el.querySelector(".or-musicien")!); await attendre(3);
    expect([u.texte, un.at(-1), dites(u.texte)]).toEqual(["Voici un nouvel instrument ! Touche-le, pour l'écouter.", "Maintenant, à toi de jouer !", []]);
  });
  withDom("la rencontre attend la fin du son ; si l'enfant touche l'oreille, elle attend la phrase redite ; toucher l'instrument le rejoue", () => avecVoix(async ({ dits, dire, durees }) => {
    const vus: string[] = [], s = S.rencontre(dire, INSTRUMENT.harpe, (id) => { vus.push(id); }), e = finieOuPas(s); ecran(s.el);
    void speech.say(s.texte); expect(await jusqua(() => dits.at(-1) === "♪harpe")).toBe(true);
    // l'oreille, pendant le son : tout recommence, et la scène attend
    durees.son = 1500; void speech.say(s.texte); expect(await jusqua(() => dits.filter((t) => t === "♪harpe").length === 2)).toBe(true); await attendre(620); expect([e.finie, vus]).toEqual([false, []]);
    // toucher l'instrument pendant qu'il joue ne le coupe pas
    const n = dits.length; clic(s.el.querySelector(".or-kiosque")!); await attendre(30); expect([dits.length, e.finie]).toEqual([n, false]);
    expect(await jusqua(() => e.finie)).toBe(true); expect(vus).toEqual(["harpe"]);
    // une autre : on la touche pendant qu'on la présente, elle joue tout de suite
    durees.mot = 60000; durees.son = 100; const t = S.rencontre(dire, INSTRUMENT.gong, (id) => { vus.push(id); }), g = finieOuPas(t); ecran(t.el);
    void speech.say(t.texte); await attendre(30); clic(t.el.querySelector(".or-kiosque")!); expect(await jusqua(() => dits.at(-1) === "♪gong")).toBe(true); expect(g.finie).toBe(false);
    expect(await jusqua(() => g.finie)).toBe(true); expect(vus.at(-1)).toBe("gong");
  }));
  withDom("la rencontre ne finit pas derrière la fenêtre : elle reprend sa phrase ; sans son, elle finit quand même", () => avecVoix(async ({ dits, dire, durees }) => {
    durees.mot = 2000;
    const vus: string[] = [], s = S.rencontre(dire, INSTRUMENT.harpe, (id) => { vus.push(id); }), e = finieOuPas(s), { fenetre } = ecran(s.el);
    void speech.say(s.texte); await attendre(40); fenetre(true); void dire("Tu veux revenir à la carte ?"); await attendre(500);
    expect([e.finie, vus, dits.includes("♪harpe")]).toEqual([false, [], false]);
    durees.mot = 20; fenetre(false); s.reprendre!(); expect(await jusqua(() => e.finie)).toBe(true); expect([dits.at(-1), vus]).toEqual(["♪harpe", ["harpe"]]);
    // rien ne joue (le son manque) : après S.REPOS.rencontre, la question arrive
    const t = S.rencontre(dire, INSTRUMENT.gong, (id) => { vus.push(id); }), g = finieOuPas(t); ecran(t.el);
    await attendre(60); expect(g.finie).toBe(false); expect(await jusqua(() => g.finie)).toBe(true); expect(vus.at(-1)).toBe("gong");
  }, { rencontre: 300 }));
  withDom("le concert : six musiciens, dont trois au plus qui chantent la chanson ; ceux qu'il ne connaît pas n'y sont pas", () => {
    for (let g = 1; g <= 60; g++) {
      const l = musiciens(ctx(g)), chantent = l.filter((id) => PARTIES.find((p) => p.id === id)!.mesures === 8);
      expect([l.length, new Set(l).size]).toEqual([6, 6]); expect(chantent.length).toBeLessThanOrEqual(3); expect(chantent.length).toBeGreaterThanOrEqual(2);
      for (const id of musiciens(ctx(g, []))) expect(INSTRUMENT[id].rang).toBe(1);
      expect(musiciens(ctx(g, [])).length).toBe(6);
    }
    // celui qu'il vient de rencontrer est invité d'abord
    for (let g = 1; g <= 20; g++) expect(musiciens(ctx(g, ["violoncelle"]))).toContain("violoncelle");
  });
  withDom("le concert : toucher fait entrer, toucher encore fait taire ; à trois, c'est un orchestre ; la coche finit", async () => {
    const dits: string[] = [], essai = { concert: [] as string[] };
    (globalThis as any).__archipelTest = essai;
    try {
      const s = orchestre.cloture!(ctx(3, []), async (t) => { dits.push(t); })!, e = finieOuPas(s);
      document.body.replaceChildren(s.el); const b = Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"));
      expect([s.nom, s.texte, dites(s.texte), b.length]).toEqual(["concert", S.CONCERT.texte, [], 6]);
      clic(b[0]); expect([b[0].getAttribute("aria-pressed"), b[0].classList.contains("or-joueur"), s.el.querySelector(".or-concert")!.classList.contains("or-joue")]).toEqual(["true", true, true]);
      clic(b[0]); expect([b[0].getAttribute("aria-pressed"), s.el.querySelector(".or-concert")!.classList.contains("or-joue")]).toEqual(["false", false]);
      expect(essai.concert).toEqual([`+${b[0].dataset.t}`, `-${b[0].dataset.t}`]);
      // l'aide en fait entrer un
      expect(s.indice(1)).toBe(S.CONCERT.encore); expect(s.indice(2)).toBe(""); expect(b.filter((x) => x.classList.contains("or-joueur")).length).toBe(1);
      expect(e.finie).toBe(false); clic(s.el.querySelector(".es-suite")!); await attendre(3); expect(e.finie).toBe(true);
      const n = essai.concert.length; clic(b[1]); expect(essai.concert.length).toBe(n);
      // trois instruments jouent, et l'enfant revient à la carte : Kiki ne dit pas « c'est un orchestre » par-dessus
      const u: string[] = [], t = S.concert(async (x) => { u.push(x); }, ["violon", "piano", "tambour", "triangle", "maracas", "guitare"]);
      document.body.replaceChildren(t.el); const m = Array.from(t.el.querySelectorAll<HTMLElement>(".or-musicien")); m.slice(0, 3).forEach(clic); await attendre(2600); expect(u).toEqual([S.CONCERT.ensemble]);
      const v: string[] = [], w = S.concert(async (x) => { v.push(x); }, ["violon", "piano", "tambour", "triangle", "maracas", "guitare"]);
      document.body.replaceChildren(w.el); Array.from(w.el.querySelectorAll<HTMLElement>(".or-musicien")).slice(0, 3).forEach(clic); await attendre(50); document.body.replaceChildren(); await attendre(2600); expect(v).toEqual([]);
      expect(Object.values(S.CONCERT).flatMap(dites)).toEqual([]);
    } finally { delete (globalThis as any).__archipelTest; }
  });
  const SIX = ["violon", "piano", "tambour", "triangle", "maracas", "guitare"], musiciensDe = (s: { el: HTMLElement }) => Array.from(s.el.querySelectorAll<HTMLElement>(".or-musicien"));
  withDom("le concert : si personne ne touche, deux instruments commencent, puis il finit seul ; rien ne bouge derrière la fenêtre", () => avecVoix(async ({ dire }) => {
    const s = S.concert(dire, SIX), e = finieOuPas(s), { fenetre } = ecran(s.el), jouent = () => musiciensDe(s).filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.t);
    fenetre(true); await attendre(300); expect([jouent(), e.finie]).toEqual([[], false]);
    fenetre(false); expect(await jusqua(() => jouent().length > 0)).toBe(true); expect([jouent(), e.finie]).toEqual([["violon", "triangle"], false]);
    fenetre(true); await attendre(900); expect(e.finie).toBe(false);
    fenetre(false); expect(await jusqua(() => e.finie)).toBe(true);
  }, { concert: 60, consigne: 0, fin: 1200 }));
  withDom("le concert : « c'est un orchestre » à partir de trois, pas à deux, et seulement si on l'entend ; Plume ne l'arrête jamais au milieu", () => avecVoix(async ({ dits, dire }) => {
    const s = S.concert(dire, SIX), e = finieOuPas(s); ecran(s.el); const b = musiciensDe(s);
    clic(b[0]); clic(b[1]); await attendre(2600); expect(dits).toEqual([]);
    clic(b[2]); await attendre(2600); expect(dits).toEqual([S.CONCERT.ensemble]);
    // l'aide, quatre fois et plus : le concert continue, et Plume dit comment le finir
    expect([1, 2, 3, 4, 4, 4].map((k) => s.indice(k))).toEqual([S.CONCERT.encore, "", "", S.CONCERT.fin, S.CONCERT.fin, S.CONCERT.fin]);
    await attendre(10); expect([e.finie, b.filter((x) => x.getAttribute("aria-pressed") === "true").length]).toEqual([false, 5]);
    clic(s.el.querySelector(".es-suite")!); await attendre(5); expect(e.finie).toBe(true);
    // les sons ne sont pas là (premier lancement, sans réseau) : personne ne joue, et Kiki ne prétend pas le contraire
    delete (globalThis as any).__archipelTest.concert; const n = dits.length, m = S.concert(dire, SIX); ecran(m.el); musiciensDe(m).slice(0, 3).forEach(clic); await attendre(2600); expect(dits.length).toBe(n); clic(m.el.querySelector(".es-suite")!);
  }));
});

// ---------- Les sons, joués pour de vrai (un moteur audio simulé, dont le temps avance à la main) ----------
const { Concert, musique, natural, sfx, speech, sonConnu } = await import("../src/services");
class FauxMoteur {
  currentTime = 0; state = "running"; destination = {}; sources: { debut: number; plus: number; fin?: number; sortie: any; tampon: any; onended?: () => void }[] = []; gains: any[] = [];
  resume() { return Promise.resolve(); }
  createGain() { const g = { gain: { value: 1, cible: 1, setTargetAtTime(v: number) { this.cible = v; } }, connect: (x: any) => x }; this.gains.push(g); return g; }
  createDynamicsCompressor() { return { threshold: {}, ratio: {}, attack: {}, release: {}, connect: (x: any) => x }; }
  createBufferSource() { const s: any = { connect: (x: any) => { s.sortie = x; return x; }, start: (t = 0, plus = 0) => { s.debut = t || this.currentTime; s.plus = plus; this.sources.push(s); }, stop: (t = 0) => { s.fin = t; } }; return s; }
  decodeAudioData(b: ArrayBuffer, ok?: (x: any) => void) { const x = { duration: b.byteLength / 1000, octets: b.byteLength }; ok?.(x); return Promise.resolve(x); }
}
/** Joue avec ce faux moteur ; un son met `lent.ms` à arriver ; `octets` : sa longueur (un millième de seconde chacun). */
async function avecMoteur(f: (o: { moteur: FauxMoteur; lent: { ms: number } }) => Promise<void>, octets = 3000) {
  const moteur = new FauxMoteur(), ctx0 = sfx.context, f0 = globalThis.fetch, lent = { ms: 0 };
  (sfx as any).ctx = moteur; sfx.muted = true; (musique as any).tampons.clear(); globalThis.fetch = (async () => { if (lent.ms) await attendre(lent.ms); return { ok: true, arrayBuffer: async () => new ArrayBuffer(octets) }; }) as never;
  try { await f({ moteur, lent }); } finally { musique.arreter(); (musique as any).tampons.clear(); (sfx as any).ctx = ctx0; sfx.muted = false; globalThis.fetch = f0; }
}
describe("les sons", () => {
  withDom("une phrase où un instrument joue : les mots, le son, les mots, dans l'ordre ; une autre phrase coupe tout", async () => {
    const essai = { dureeSon: 15, sons: [] as string[] }, mots: string[] = [], etats: (string | null)[] = [], lacher = musique.quandJoue((id) => etats.push(id));
    const texte = (speech as any).direTexte; (speech as any).direTexte = async (t: string) => { mots.push(`${t} (${essai.sons.length})`); };
    (globalThis as any).__archipelTest = essai;
    try {
      await speech.say("Écoute. ♪violon♪ Quel instrument joue ? ♪harpe♪");
      expect([mots, essai.sons, etats]).toEqual([["Écoute. (0)", "Quel instrument joue ? (1)"], ["violon", "harpe"], ["violon", null, "harpe", null]]);
      const longue = speech.say("♪gong♪ Encore."); await attendre(3);
      expect(speech.parle).toBe(true);
      await speech.say("Stop."); await longue;
      expect([mots.slice(2), essai.sons.slice(2), etats.at(-1)]).toEqual([["Stop. (3)"], ["gong"], null]);
      const autre = speech.say("♪piano♪ Rien."); await attendre(3); speech.stop(); await autre;
      expect([mots.length, etats.at(-1), speech.parle]).toEqual([3, null, false]);
    } finally { (speech as any).direTexte = texte; lacher(); delete (globalThis as any).__archipelTest; }
  });
  withDom("le moteur audio joue le fichier une fois, jusqu'au bout ; le même son ne se retélécharge pas", async () => {
    const moteur = new FauxMoteur(), ctx0 = sfx.context, f0 = globalThis.fetch, demandes: string[] = [];
    (sfx as any).ctx = moteur; globalThis.fetch = (async (u: string) => { demandes.push(String(u)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(3000) }; }) as never;
    try {
      const joue1 = musique.jouer("ocarina"); await attendre(5);
      expect([moteur.sources.length, demandes.length, demandes[0].includes("musique/ocarina")]).toEqual([1, 1, true]);
      moteur.sources[0].onended!(); await joue1;
      const joue2 = musique.jouer("ocarina"); await attendre(5); expect([moteur.sources.length, demandes.length]).toEqual([2, 1]);
      // une autre phrase le coupe : la source s'arrête, la promesse se tient
      musique.arreter(); await joue2; expect(moteur.sources[1].fin).toBeDefined();
    } finally { (sfx as any).ctx = ctx0; globalThis.fetch = f0; }
  });
  withDom("deux sons ne jouent jamais ensemble : une phrase coupe l'instrument dès son premier mot, et celui qui écoute sait qu'il a été coupé", () => avecMoteur(async ({ moteur }) => {
    const texte = (speech as any).direTexte, etats: [string | null, boolean][] = [], lacher = musique.quandJoue((id, entier) => etats.push([id, entier])); let encoreEnCours: unknown = "rien dit";
    (speech as any).direTexte = async () => { encoreEnCours = moteur.sources.some((s) => s.fin === undefined); };
    try {
      void speech.say("♪gong♪"); await attendre(10); expect(moteur.sources.length).toBe(1);
      await speech.say("Stop."); expect(encoreEnCours).toBe(false); expect(etats).toEqual([["gong", false], [null, false]]);
      const p = speech.say("♪gong♪"); await attendre(10); moteur.sources[1].onended!(); await p; expect(etats.slice(2)).toEqual([["gong", false], [null, true]]);
    } finally { (speech as any).direTexte = texte; lacher(); }
  }));
  withDom("l'enfant est parti pendant que le son arrivait : il ne joue pas ; le moteur en pause est relancé avant de jouer ; un son qui ne dit jamais qu'il a fini ne bloque rien", () => avecMoteur(async ({ moteur, lent }) => {
    lent.ms = 60; let la = true; const p = musique.jouer("sitar", () => la); await attendre(10); la = false; await p; expect(moteur.sources.length).toBe(0);
    lent.ms = 0; moteur.state = "suspended"; let relances = 0; moteur.resume = () => { relances++; moteur.state = "running"; return Promise.resolve(); };
    const q = musique.jouer("basson"); await attendre(15); expect([relances, moteur.sources.length]).toEqual([1, 1]);
    // (le faux son dure un dixième de seconde ; sa fin ne vient jamais : la phrase continue quand même, une seconde et demie après)
    const t0 = Date.now(); await q; expect(Date.now() - t0).toBeLessThan(3000); expect(moteur.sources[0].fin).toBeDefined();
  }, 100));
  withDom("le moteur audio ne répond pas (iPad) : le lecteur que le doigt a déverrouillé joue le son ; un son introuvable n'attend pas", () => avecMoteur(async ({ moteur }) => {
    const joues: string[] = [], faux: any = { play() { joues.push(String(this.src)); setTimeout(() => this.onplaying?.(), 5); setTimeout(() => this.onended?.(), 40); return Promise.resolve(); }, pause() {} }, avant = (natural as any).lecteur;
    (natural as any).lecteur = () => faux; moteur.state = "suspended"; moteur.resume = () => new Promise(() => {});
    try {
      await musique.jouer("cor"); expect([moteur.sources.length, joues.length, joues[0].includes("musique/cor")]).toEqual([0, 1, true]);
      // il ne part jamais (rien à l'adresse, pas de réseau) : deux secondes et demie, pas douze
      faux.play = () => new Promise(() => {}); const t0 = Date.now(); await musique.jouer("cor"); expect(Date.now() - t0).toBeLessThan(5500);
    } finally { (natural as any).lecteur = avant; }
  }));
  withDom("le concert : quand plus personne ne joue, la chanson s'arrête, et repart du début avec le prochain ; la coche verte la coupe", () => avecMoteur(async ({ moteur }) => {
    const c = new Concert(["piano", "violon"].map((id) => PARTIES.find((p) => p.id === id)!)); await c.charger();
    c.basculer("piano", true); expect(moteur.sources.length).toBe(2); moteur.currentTime = 1; c.basculer("piano", false);
    expect(moteur.sources.every((s) => s.fin !== undefined)).toBe(true); moteur.currentTime = 3; c.basculer("violon", true);
    expect(moteur.sources.slice(2).map((s) => [Math.round(10 * s.debut) / 10, s.plus])).toEqual([[3.1, 0], [3.1, 0]]); c.arreter();
    // la scène : ses musiciens jouent, la coche verte, plus un bruit
    const n = moteur.sources.length, g = moteur.gains.length, s = S.concert(async () => {}, ["violon", "piano", "tambour", "triangle", "maracas", "guitare"]); document.body.replaceChildren(s.el); await jusqua(() => moteur.gains.length >= g + 7);
    clic(s.el.querySelector(".or-musicien")!); expect(moteur.sources.length).toBe(n + 6); expect(moteur.sources.slice(n).every((x) => x.fin === undefined)).toBe(true);
    clic(s.el.querySelector(".es-suite")!); expect([moteur.sources.slice(n).every((x) => x.fin !== undefined), moteur.gains[g].gain.cible]).toEqual([true, 0]);
  }));
  withDom("le concert se tait derrière une fenêtre et quand l'appli n'est plus à l'écran ; il revient en mesure", () => avecMoteur(async ({ moteur }) => {
    let couvert = false; const c = new Concert([PARTIES.find((p) => p.id === "piano")!], () => true, () => couvert), cache = Object.getOwnPropertyDescriptor(document, "hidden");
    try {
      expect(c.sonne).toBe(false); await c.charger(); expect(c.sonne).toBe(true); c.basculer("piano", true); const [sortie] = moteur.gains, n = moteur.sources.length;
      expect(sortie.gain.value).toBe(0.5);
      couvert = true; (c as any).prevoir(); expect(sortie.gain.cible).toBe(0); couvert = false; (c as any).prevoir(); expect(sortie.gain.cible).toBe(0.5);
      Object.defineProperty(document, "hidden", { value: true, configurable: true }); (c as any).prevoir(); expect(sortie.gain.cible).toBe(0);
      Object.defineProperty(document, "hidden", { value: false, configurable: true }); (c as any).prevoir(); expect(sortie.gain.cible).toBe(0.5);
      expect(moteur.sources.length).toBe(n); // la musique n'a pas été relancée : elle courait toujours
    } finally { c.arreter(); if (cache) Object.defineProperty(document, "hidden", cache); else delete (document as any).hidden; }
  }));
  withDom("le concert : toutes les parties partent du même instant et se répètent en mesure ; on n'entend que celles qui jouent", async () => {
    const moteur = new FauxMoteur(), ctx0 = sfx.context, f0 = globalThis.fetch;
    (sfx as any).ctx = moteur; globalThis.fetch = (async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(5000) })) as never;
    let vivant = true;
    const parties = ["trompette", "guitare", "tambour"].map((id) => PARTIES.find((p) => p.id === id)!), c = new Concert(parties, () => vivant);
    try {
      await c.charger(); expect(moteur.sources.length).toBe(0);
      const [sortie, ...voies] = moteur.gains;
      c.basculer("guitare", true);
      const debuts = (id: number) => moteur.sources.filter((s) => s.sortie === voies[id]).map((s) => Math.round(s.debut * 1000) / 1000);
      expect([debuts(0)[0], debuts(1)[0], debuts(2)[0]]).toEqual([0.1, 0.1, 0.1]);
      expect(voies.map((g: any) => g.gain.cible)).toEqual([1, 1, 1].map((_, i) => (i === 1 ? 1 : voies[i].gain.cible)));
      expect([voies[0].gain.value, voies[2].gain.value]).toEqual([0, 0]);
      for (let k = 0; k < 90; k++) { moteur.currentTime += 0.25; (c as any).prevoir(); }
      // huit mesures à quatre temps : dix-huit secondes et demie ; deux mesures : quatre fois plus souvent
      const pas = (l: number[]) => l.slice(1).map((x, i) => Math.round((x - l[i]) * 100) / 100);
      expect(new Set(pas(debuts(0)))).toEqual(new Set([18.46])); expect(new Set(pas(debuts(1))).size).toBeLessThanOrEqual(2); expect(pas(debuts(1))[0]).toBeCloseTo(4.62, 1);
      expect(debuts(1).filter((_, i) => i % 4 === 0).slice(0, 2)).toEqual(debuts(0).slice(0, 2));
      // l'appli est restée occupée six secondes : la reprise manquée commence plus loin, là où elle en serait
      const avant = moteur.sources.length, attendu = debuts(1).at(-1)! + 32 * (60 / 104) / 4; moteur.currentTime = attendu + 1.5; (c as any).prevoir();
      const reprise = moteur.sources.slice(avant).find((s) => s.sortie === voies[1])!; expect([Math.round(reprise.plus * 100) / 100, reprise.debut]).toEqual([1.5, moteur.currentTime]);
      // Plume parle : toute petite ; elle a fini : la musique revient
      const texte = (speech as any).direTexte; let fin: () => void = () => {};
      (speech as any).direTexte = () => new Promise<void>((r) => { fin = r; });
      const dit = speech.say("Ils jouent ensemble."); (c as any).prevoir(); expect(sortie.gain.cible).toBeLessThan(0.2);
      fin(); await dit; (c as any).prevoir(); expect(sortie.gain.cible).toBe(0.5); (speech as any).direTexte = texte;
      // l'enfant est revenu à la carte : plus un bruit, plus rien de prévu
      vivant = false; (c as any).prevoir(); const n = moteur.sources.length;
      expect([sortie.gain.cible, moteur.sources.filter((s) => s.debut + 18 > moteur.currentTime).every((s) => s.fin !== undefined)]).toEqual([0, true]);
      moteur.currentTime += 30; await attendre(300); expect(moteur.sources.length).toBe(n);
    } finally { c.arreter(); (sfx as any).ctx = ctx0; globalThis.fetch = f0; }
  });
});

describe("les images et la gommette", () => {
  test("chaque instrument, chaque geste, le kiosque, les boîtes et les notes sont dessinés", () => {
    for (const x of INSTRUMENTS) expect([x.id, x.image.startsWith("orchestre/") ? x.image in ELEMENTS : !!imageImagier(x.image), S.instrumentHTML(x.id).includes("<img")]).toEqual([x.id, true, true]);
    for (const n of [...Object.keys(GESTES).map((g) => `geste-${g}`), "kiosque-fond", "kiosque-devant", "rideau", "gradin", "note-1", "note-2", "note-3", "boite-corail", "boite-or", "boite-lagon"]) expect([n, `orchestre/${n}` in ELEMENTS]).toEqual([n, true]);
    for (const q of Object.values(QUALITES)) expect([q.image, !!imageImagier(q.image)]).toEqual([q.image, true]);
  });
  test("la gommette montre l'instrument ; un nom inconnu (une vieille sauvegarde) ne casse rien", () => {
    expect(new Set(INSTRUMENTS.map((x) => orchestreStickerSVG(x.id))).size).toBe(45);
    expect(orchestreStickerSVG("inconnu")).toBe(orchestreStickerSVG("violon"));
    const sorte = (kind: Kind, n: number) => orchestre.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: items(n).find((it) => it.kind === kind)!, learned: [] } as never, ctx(1));
    for (const [k, n] of [["nommer", 1], ["ecouter", 1], ["son", 4], ["famille", 6]] as [Kind, number][]) expect([k, dites(sorte(k, n).reason), sorte(k, n).svg.includes("<image")]).toEqual([k, [], true]);
  });
});
