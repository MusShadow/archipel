import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 4 : « Le calendrier de Nova ». Les six niveaux, « Premiers pas », ce que l'enfant voit, touche et entend, les
// scènes du début et de la fin. (Ce que l'appli sait des jours et des mois : tests/temps.test.ts.) Le parcours
// tests/e2e/temps.py le joue au doigt.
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
const { ELEMENTS } = await import("../src/illustrations");
const { imageImagier } = await import("../src/imagier");
const { sentences } = await import("../src/voix");
const K = await import("../src/calendrier");
const { calendrier, calendrierStickerSVG, voiceLines, PHRASES_CALENDRIER: ph } = await import("../src/activities/calendrier");
const S = await import("../src/activities/calendrier_scene");
type Item = import("../src/activities/calendrier").CalendrierItem;
type Impose = { kind: string; cible: string; groupe?: string; depuis?: string; sens?: string };

const LE_23 = new Date(2026, 11, 23, 10).getTime(); // un mercredi
const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK: 0, stairs: {}, ...plus }) as never;
/** Le calendrier lit l'heure de l'appareil à chaque question : ici, le jour qu'on veut (quel que soit le jour où l'on teste). */
const leJour = (now: number) => { (globalThis as { __archipelTest?: object }).__archipelTest = { ...(globalThis as { __archipelTest?: object }).__archipelTest, maintenant: now }; };
afterAll(() => { delete (globalThis as { __archipelTest?: object }).__archipelTest; });
const ctx = (graine: number, p: never = profil(), now = LE_23) => { leJour(now); return { profile: p, rng: makeRng(graine), known: new Set<string>(), now: 0 } as never; };
const tirages = new Map<string, Item[]>();
/** 1 500 exercices d'un niveau, tirés une fois pour toutes. */
const items = (level: number, premiers = false): Item[] => {
  const cle = `${level} ${premiers}`;
  if (!tirages.has(cle)) { const p = profil(premiers ? { parcours: "premiers" } : {}); tirages.set(cle, Array.from({ length: 1500 }, (_, i) => calendrier.generate(level, ctx(i + 1, p)))); }
  return tirages.get(cle)!;
};
const NIVEAUX = [1, 2, 3, 4, 5, 6];
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
const dites = (t: string) => sentences(t).filter((s) => !PHRASES.has(s));
function impose(v: Impose, level = 1, graine = 5, now = LE_23, p: never = profil()): Item {
  const g = globalThis as { __archipelTest?: unknown }, avant = g.__archipelTest, c = ctx(graine, p, now);
  g.__archipelTest = { calendrier: [v], maintenant: now };
  try { return calendrier.generate(level, c); } finally { g.__archipelTest = avant; }
}

describe("les niveaux", () => {
  const SORTES: Record<number, string[]> = { 1: ["quand", "quoi"], 2: ["ranger", "bout", "suite"], 3: ["signe", "question", "roue", "suite", "ranger"], 4: ["manque", "suite", "demain", "ranger", "astre"], 5: ["fete", "suite", "manque", "saison", "ranger"], 6: ["case", "aujourdhui", "lendemain", "queljour", "premier"] };
  test("chaque compétence est au référentiel, et tout ce qui est prévu est vraiment demandé", () => {
    for (const s of calendrier.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity}`).toBe(`${s} calendrier`);
    const vus = new Set(NIVEAUX.flatMap((n) => items(n).map((it) => `${it.kind}:${it.groupe ?? ""}:${it.cible}`)));
    const prevus = [
      ...K.MOMENTS.map((m) => `quand:moments:${m.id}`), ...K.ACTIONS.map((a) => `quoi:actions:${a.id}`), ...["ecole", "soir", "journee"].map((s) => `ranger:actions:${s}`), "ranger:repas:repas",
      ...K.IDS_REPAS.map((x) => `suite:repas:${x}`), ...K.MOMENTS.map((m) => `suite:moments:${m.id}`), ...K.IDS_SAISONS.flatMap((s) => [`signe:saisons:${s}`, `roue:saisons:${s}`, `suite:saisons:${s}`, `ranger:saisons:${s}`]),
      ...K.QUESTIONS_SAISONS.map((q) => `question::${q.id}`), ...K.IDS_JOURS.flatMap((j) => [`manque:jours:${j}`, `suite:jours:${j}`, `ranger:jours:${j}`]), "demain:jours:jeudi", "demain:jours:mardi", ...Object.keys(K.JOURS_ASTRES).map((j) => `astre:jours:${j}`),
      ...K.IDS_MOIS.flatMap((m) => [`fete:mois:${m}`, `suite:mois:${m}`, `manque:mois:${m}`, `ranger:mois:${m}`]), ...K.IDS_SAISONS.map((s) => `saison:saisons:${s}`),
      ...Array.from({ length: 31 }, (_, i) => `case::${i + 1}`), "aujourdhui::23", "lendemain::24", "lendemain::22", ...K.IDS_JOURS.flatMap((j) => [`queljour:jours:${j}`, `premier::${K.premierDu(K.pageDe(LE_23), j)}`]),
    ];
    expect(prevus.filter((x) => !vus.has(x))).toEqual([]);
  });
  test("le contenu de chaque niveau ; au plus une question sur quatre vient d'un niveau d'avant", () => {
    const propre = (n: number) => calendrier.skills[n - 1];
    for (const n of NIVEAUX) {
      const l = items(n), hors = l.filter((it) => it.skill !== propre(n));
      expect(`niveau ${n} ${hors.length / l.length < 0.25}`).toBe(`niveau ${n} true`);
      for (const it of hors) expect(calendrier.skills.indexOf(it.skill) + 1).toBeLessThan(n);
      expect(new Set(l.filter((it) => it.skill === propre(n)).map((it) => it.kind))).toEqual(new Set(SORTES[n]));
      expect(l.every((it) => it.level === n)).toBe(true);
    }
  });
  test("les réponses proposées : la bonne, des leurres tous différents, jamais ce d'où l'on part", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (!it.choix || it.kind === "ranger") continue;
      const bonne = it.kind === "question" ? K.QUESTIONS_SAISONS.find((q) => q.id === it.cible)!.bonne.id : it.cible, attendu = it.kind === "signe" || it.kind === "saison" ? 4 : 3;
      expect(`${it.kind} ${it.cible} ${new Set(it.choix).size} ${it.choix.length} ${it.choix.includes(bonne)}`).toBe(`${it.kind} ${it.cible} ${attendu} ${attendu} true`);
      expect(it.guess).toBeCloseTo(1 / attendu);
      if (it.kind === "suite" || it.kind === "demain") expect(`${it.kind} ${it.choix.includes(it.depuis!)}`).toBe(`${it.kind} false`);
      // « Entre mardi et jeudi » : ni mardi, ni jeudi parmi les réponses
      if (it.kind === "manque") { const s = it.groupe === "jours" ? K.IDS_JOURS : K.IDS_MOIS, i = s.indexOf(it.cible); expect(it.choix.some((x) => x === s[i - 1] || x === s[i + 1])).toBe(false); }
    }
  });
  test("une seule réponse se défend : jamais le soir face à la nuit, l'école face à l'après-midi ; un mois loin de la fête", () => {
    // ce qu'un parent répondrait aussi : écrit ici, sans regarder les tables du code
    const AUSSI: Record<string, string[]> = { reveil: ["matin", "apresmidi"], "petit-dejeuner": ["matin"], ecole: ["matin", "apresmidi"], dejeuner: ["midi", "apresmidi"], gouter: ["apresmidi", "matin"], diner: ["soir", "nuit"], histoire: ["soir", "nuit", "apresmidi"], dormir: ["nuit", "soir", "apresmidi"], etoiles: ["nuit", "soir"] };
    expect(Object.keys(AUSSI).sort()).toEqual(K.ACTIONS.map((a) => a.id).sort());
    let vues = 0;
    for (const premiers of [false, true]) for (const it of items(1, premiers)) {
      const justes = it.kind === "quand" ? it.choix!.filter((m) => AUSSI[it.depuis!].includes(m)) : it.choix!.filter((a) => AUSSI[a].includes(it.depuis!));
      expect(`${it.prompt} ${justes}`).toBe(`${it.prompt} ${it.cible}`);
      // le croissant du matin et le goûter se ressemblent : jamais face à face
      if (it.kind === "quoi") expect(it.choix!.includes("petit-dejeuner") && it.choix!.includes("gouter") && ["petit-dejeuner", "gouter"].includes(it.cible)).toBe(false);
      vues++;
    }
    expect(vues).toBe(3000);
    for (const it of items(5).filter((x) => x.kind === "fete")) { const i = K.IDS_MOIS.indexOf(it.cible); for (const m of it.choix!) if (m !== it.cible) { const d = Math.abs(K.IDS_MOIS.indexOf(m) - i); expect(Math.min(d, 12 - d)).toBeGreaterThanOrEqual(3); } }
    for (const it of items(5).filter((x) => x.kind === "saison")) expect(K.UN_MOIS[it.depuis!].saison as string).toBe(it.cible);
  });
  test("juste après, juste avant : la suite est vraie, et le voisin de l'autre côté est toujours là", () => {
    const suites: Record<string, readonly string[]> = { repas: K.IDS_REPAS, moments: K.MOMENTS.map((m) => m.id), saisons: K.IDS_SAISONS, jours: K.IDS_JOURS, mois: K.IDS_MOIS };
    for (const n of [2, 3, 4, 5]) for (const it of items(n).filter((x) => x.kind === "suite")) {
      const s = suites[it.groupe!], i = s.indexOf(it.depuis!), rond = !["repas", "moments"].includes(it.groupe!), d = it.sens === "apres" ? 1 : -1;
      const bon = rond ? s[(i + d + s.length) % s.length] : s[i + d], autre = rond ? s[(i - d + s.length) % s.length] : s[i - d];
      expect(it.cible).toBe(bon); // rien avant le matin, rien après la nuit : bon n'est jamais vide
      if (autre) expect(`${it.groupe} ${it.depuis} ${it.choix!.includes(autre)}`).toBe(`${it.groupe} ${it.depuis} true`);
    }
  });
  test("ranger : jamais déjà dans l'ordre ; les saisons, les jours, les mois partent de celui qu'on dit", () => {
    for (const n of [2, 3, 4, 5]) for (const it of items(n).filter((x) => x.kind === "ranger")) {
      expect([...it.choix!].sort()).toEqual([...it.ordre!].sort());
      expect(it.choix).not.toEqual(it.ordre!);
      if (it.groupe === "jours" || it.groupe === "mois" || it.groupe === "saisons") { expect(it.ordre![0]).toBe(it.cible); expect(it.prompt).toMatch(/en partant (de|du|d')/); }
    }
    expect(impose({ kind: "ranger", groupe: "mois", cible: "avril" }, 5).prompt).toBe("Range les mois dans l'ordre, en partant d'avril.");
    expect(impose({ kind: "ranger", groupe: "saisons", cible: "printemps" }, 3).prompt).toBe("Range les saisons dans l'ordre, en partant du printemps.");
    expect(impose({ kind: "ranger", groupe: "jours", cible: "samedi" }, 4).ordre).toEqual(["samedi", "dimanche", "lundi", "mardi"]);
  });
  test("une partie de six exercices : tous différents, à chaque niveau, dans les deux parcours", () => {
    for (const [p, max] of [[profil(), 6], [profil({ parcours: "premiers" }), 3]] as const) for (let n = 1; n <= max; n++) for (let g = 1; g <= 30; g++) {
      const seen: Record<string, number> = {}, c = ctx(n * 100 + g, p), cles = new Set<string>();
      for (let i = 0; i < calendrier.items; i++) cles.add(calendrier.identity!(freshItem(calendrier, n, c, seen)));
      expect(`niveau ${n} ${cles.size}`).toBe(`niveau ${n} 6`);
    }
  });
  test("« Premiers pas » : le matin, le soir et la nuit, trois images à ranger, l'hiver et l'été ; deux réponses pour commencer", () => {
    for (const n of [1, 2, 3]) for (const it of items(n, true)) {
      if (it.choix && it.kind !== "ranger") expect(`${it.kind} ${it.choix.length}`).toBe(`${it.kind} 2`);
      if (it.kind === "ranger") expect(it.choix!.length).toBe(3);
      if (it.kind === "quand") expect(["matin", "soir", "nuit"]).toContain(it.cible);
      if (it.kind === "signe" || it.kind === "roue") expect(["hiver", "ete"]).toContain(it.cible);
      if (it.kind === "signe") expect([...it.choix!].sort()).toEqual(["ete", "hiver"]);
      expect(["quand", "quoi", "ranger", "bout", "signe", "question", "roue"]).toContain(it.kind);
    }
  });
});

describe("le vrai jour", () => {
  test("hier, demain, la date : ceux de l'horloge de l'iPad", () => {
    expect(impose({ kind: "demain", cible: "x" }, 4)).toMatchObject({ depuis: "mercredi", cible: "jeudi", prompt: "Aujourd'hui, c'est mercredi. Et demain, ce sera quel jour ?" });
    expect(impose({ kind: "demain", cible: "x", sens: "avant" }, 4)).toMatchObject({ cible: "mardi", prompt: "Aujourd'hui, c'est mercredi. Et hier, c'était quel jour ?" });
    const dimanche = new Date(2027, 1, 28, 21).getTime();
    expect(impose({ kind: "demain", cible: "x" }, 4, 5, dimanche).cible).toBe("lundi");
    expect(impose({ kind: "aujourdhui", cible: "x" }, 6, 5, dimanche)).toMatchObject({ cible: "28", prompt: "Aujourd'hui, nous sommes le vingt-huit. Touche la case d'aujourd'hui." });
    // le dernier jour du mois, demain n'est pas sur la page : on demande hier ; le premier, on demande demain
    expect(impose({ kind: "lendemain", cible: "x" }, 6, 5, dimanche)).toMatchObject({ cible: "27", sens: "avant" });
    expect(impose({ kind: "lendemain", cible: "x", sens: "avant" }, 6, 5, new Date(2027, 2, 1).getTime())).toMatchObject({ cible: "2", sens: "apres" });
  });
  test("une partie laissée ouverte le soir se reprend le lendemain : aujourd'hui est relu à chaque question", () => {
    const c = ctx(3), g = globalThis as { __archipelTest?: { calendrier?: Impose[]; maintenant?: number } };
    const demander = (now: number) => { g.__archipelTest = { calendrier: [{ kind: "demain", cible: "x" }], maintenant: now }; return calendrier.generate(4, c); };
    const soir = demander(new Date(2026, 11, 23, 20, 12).getTime()), matin = demander(new Date(2026, 11, 24, 8, 12).getTime());
    expect([soir.prompt, matin.prompt]).toEqual(["Aujourd'hui, c'est mercredi. Et demain, ce sera quel jour ?", "Aujourd'hui, c'est jeudi. Et demain, ce sera quel jour ?"]);
    // la question posée garde son jour, même si minuit passe pendant qu'on y répond
    expect(calendrier.success!(soir)).toBe("Oui ! Demain, ce sera jeudi.");
    // sans rien d'imposé : l'heure de l'appareil
    delete g.__archipelTest;
    expect(Math.abs(calendrier.generate(6, { ...(c as object), rng: makeRng(1) } as never).jour! - Date.now())).toBeLessThan(2000);
  });
  test("ce que dit Nova d'hier, de demain et de la date", () => {
    const dit = (v: Impose, n: number) => calendrier.success!(impose(v, n));
    expect(dit({ kind: "demain", cible: "x" }, 4)).toBe("Oui ! Demain, ce sera jeudi.");
    expect(dit({ kind: "demain", cible: "x", sens: "avant" }, 4)).toBe("Oui ! Hier, c'était mardi.");
    expect(dit({ kind: "lendemain", cible: "x" }, 6)).toBe("Oui ! C'est demain. C'est le vingt-quatre.");
    expect(dit({ kind: "lendemain", cible: "x", sens: "avant" }, 6)).toBe("Oui ! C'était hier. C'est le vingt-deux.");
    expect(dit({ kind: "queljour", cible: "17" }, 6)).toBe("Oui ! C'est un jeudi.");
    expect(dit({ kind: "premier", cible: "samedi" }, 6)).toBe("Oui ! C'est le premier samedi du mois.");
    expect(dit({ kind: "case", cible: "21" }, 6)).toBe("Oui ! C'est le vingt et un.");
  });
  test("chaque jour de l'année, tout ce qui se dit de la date est enregistré", () => {
    for (let j = 0; j < 366; j += 1) {
      const now = new Date(2027, 11, 1 + j, 9).getTime();
      for (const kind of ["aujourdhui", "lendemain", "demain"]) { const it = impose({ kind, cible: "x", sens: j % 2 ? "avant" : "apres" }, 6, j + 1, now); expect(`${it.prompt} ${dites(it.prompt)} ${dites(calendrier.success!(it))}`).toBe(`${it.prompt}  `); }
    }
    expect(calendrier.success!(impose({ kind: "aujourdhui", cible: "x" }, 6))).toBe("Oui ! C'est aujourd'hui. Aujourd'hui, c'est mercredi. Nous sommes en décembre.");
  });
  test("le premier samedi du mois, le jour d'un numéro", () => {
    expect(impose({ kind: "premier", cible: "samedi" }, 6)).toMatchObject({ cible: "5", prompt: "Touche le premier samedi du mois." });
    expect(impose({ kind: "queljour", cible: "17" }, 6)).toMatchObject({ cible: "jeudi", prompt: "Regarde le dix-sept. C'est quel jour de la semaine ?" });
    expect(impose({ kind: "case", cible: "1" }, 6).prompt).toBe("Touche le premier jour du mois.");
  });
});

describe("tout ce que dit Nova est enregistré", () => {
  test("les consignes et les bonnes réponses de tous les exercices", () => {
    const vus = new Set<string>();
    for (const [p, max] of [[false, 6], [true, 3]] as const) for (let n = 1; n <= max; n++) for (const it of items(n, p)) for (const t of [it.prompt, calendrier.success!(it)]) if (!vus.has(t)) { vus.add(t); expect(`${t} → ${dites(t)}`).toBe(`${t} → `); }
    expect(vus.size).toBeGreaterThan(300);
  });
  test("le signe d'une saison est bien le sien", () => {
    const signes = items(3).concat(items(4), items(5)).filter((it) => it.kind === "signe");
    expect(signes.length).toBeGreaterThan(20);
    for (const it of signes) expect(`${it.cible} ${K.SAISON[it.cible].signes.includes(it.depuis!)} ${it.prompt}`).toBe(`${it.cible} true ${ph.signe(it.depuis!)}`);
  });
  test("les familles restent courtes : la voix enregistre des phrases entières", () => {
    const minutes: Record<string, number> = {};
    for (const { fam, text } of voiceLines()) minutes[fam] = (minutes[fam] ?? 0) + sentences(text).reduce((n, s) => n + s.length + 6, 0) / 13 / 60;
    expect(Object.entries(minutes).filter(([, m]) => m > 2.9)).toEqual([]);
  });
  test("le français des phrases : au printemps, d'avril, midi sans article", () => {
    expect(ph.roue("printemps")).toBe("Fais tourner la roue de l'année, jusqu'au printemps.");
    expect(ph.roue("ete")).toBe("Fais tourner la roue de l'année, jusqu'à l'été.");
    expect([ph.moisSaison("avril"), ph.moisSaison("juillet"), ph.moisSaison("octobre")]).toEqual(["Oui ! Avril, c'est au printemps.", "Oui ! Juillet, c'est en été.", "Oui ! Octobre, c'est en automne."]);
    expect([ph.suite("moments", "midi", "avant"), ph.suiteOui("moments", "matin", "apres", "midi"), ph.suite("saisons", "ete", "apres")]).toEqual(["Quel moment de la journée vient juste avant midi ?", "Oui ! Après le matin, c'est midi.", "Quelle saison vient juste après l'été ?"]);
    expect([ph.quandOui("dejeuner"), ph.quandOui("gouter")]).toEqual(["Oui ! À midi, on déjeune.", "Oui ! L'après-midi, on prend son goûter."]);
    expect([ph.manque("jours", "lundi"), ph.manque("jours", "dimanche"), ph.manque("mois", "avril")]).toEqual(["Le premier wagon manque. Quel jour est-ce ?", "Le dernier wagon manque. Quel jour est-ce ?", "Un mois manque, entre mars et mai. Lequel est-ce ?"]);
  });
});

type Rep = { juste: boolean; dit?: string }[];
function jouer(it: Item) {
  const reps: Rep = [], dits: string[] = [], etapes: string[] = [];
  const stage = document.createElement("div");
  document.body.replaceChildren(stage);
  const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); }, hintStep: () => 0, finJouee: () => {}, etape: (q: string) => { etapes.push(q); } } as never;
  calendrier.render(it, view);
  const toucher = (sel: string) => { const e = stage.querySelector(sel); if (!e) throw new Error(`rien ne répond à ${sel}`); e.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
  const evt = (type: string, [x, y]: readonly [number, number]) => stage.querySelector(".mc-svg")!.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0, clientX: x, clientY: y }));
  const glisser = (pts: (readonly [number, number])[]) => { evt("pointerdown", pts[0]); for (const p of pts.slice(1)) evt("pointermove", p); evt("pointerup", pts[pts.length - 1]); };
  return { stage, reps, dits, etapes, view, toucher, glisser, evt };
}
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const sansBouger = async (f: () => Promise<void>) => {
  const raf = globalThis.requestAnimationFrame;
  (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = undefined;
  try { await f(); } finally { globalThis.requestAnimationFrame = raf; }
};

describe("ce que l'enfant voit et entend", () => {
  withDom("quand, quoi : une erreur dit le moment touché, ou quand on fait ce qu'on a touché", () => {
    const it = impose({ kind: "quand", cible: "gouter" }, 1), j = jouer(it), faux = it.choix!.find((x) => x !== "apresmidi")!;
    j.toucher(`[data-t="${faux}"]`); j.toucher('[data-t="apresmidi"]');
    expect(j.reps).toEqual([{ juste: false, dit: `Ça, c'est ${K.MOMENT[faux].nom}. Cherche encore.` }, { juste: true, dit: undefined }]);
    let q: Item, g = 1;
    do q = impose({ kind: "quoi", cible: "soir" }, 1, g++); while (!q.choix!.includes("petit-dejeuner") && g < 200);
    const k = jouer(q);
    k.toucher('[data-t="petit-dejeuner"]');
    expect(k.reps[0].dit).toBe("Le matin, on prend son petit-déjeuner. Cherche encore.");
  });
  withDom("chaque carte a une voix et un nom", () => {
    for (const n of NIVEAUX) for (const it of items(n).slice(0, 60)) {
      const j = jouer(it), cartes = Array.from(j.stage.querySelectorAll("button.card"));
      for (const c of cartes) expect(`${it.kind} ${!!c.getAttribute("data-say")} ${(c.getAttribute("aria-label") ?? "").length > 2} ${dites(c.getAttribute("data-say")!)}`).toBe(`${it.kind} true true `);
    }
  });
  withDom("ranger : chaque image posée est une étape ; une erreur nomme le jour touché", async () => {
    const it = impose({ kind: "ranger", groupe: "jours", cible: "mardi" }, 4), j = jouer(it);
    j.toucher('[data-t="jeudi"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est jeudi. Cherche encore." }]);
    for (const x of it.ordre!) { j.toucher(`.es-carte[data-t="${x}"]`); await attendre(); }
    expect(j.dits).toEqual(["Mardi. Et après ?", "Mercredi. Et après ?", "Jeudi. Et après ?"]);
    expect(j.etapes).toEqual(["Quel jour vient ensuite ?", "Quel jour vient ensuite ?", "Quel jour vient ensuite ?"]);
    expect(j.reps[1].juste).toBe(true);
    // une carte rangée ne se relit plus : l'oreille passe sur elle
    expect(it.ordre!.every((x) => j.stage.querySelector<HTMLElement>(`.es-carte[data-t="${x}"]`)!.style.pointerEvents === "none")).toBe(true);
    const a = impose({ kind: "ranger", groupe: "actions", cible: "soir" }, 2), k = jouer(a);
    k.toucher('[data-t="dormir"]');
    expect(k.reps[0].dit).toBe("On dort. Ça, c'est pour plus tard. Cherche encore.");
    // pendant qu'une image se pose, un autre doigt ne compte pas ; ensuite, l'aide montre la suivante
    const b = jouer(it);
    b.toucher('.es-carte[data-t="mardi"]'); b.toucher('.es-carte[data-t="vendredi"]');
    expect(b.reps).toEqual([]);
    await attendre();
    expect(calendrier.hint(it, 4, b.view)).toBe("C'est l'image qui brille.");
    expect(Array.from(b.stage.querySelectorAll<HTMLElement>(".glow")).map((c) => c.dataset.t)).toEqual(["mercredi"]);
  });
  withDom("la roue : le grand arbre change avec elle ; rien n'est compté faux ; la bonne saison suffit", () => sansBouger(async () => {
    const it = impose({ kind: "roue", cible: "ete", depuis: "hiver" }, 3), j = jouer(it), etat = () => Array.from(j.stage.querySelectorAll<HTMLElement>(".ca-etat")).filter((g) => g.getAttribute("opacity") === "1").map((g) => g.dataset.saison);
    expect(etat()).toEqual(["hiver"]);
    // un quart de tour, au doigt : du haut de la roue vers sa droite
    j.glisser([[872, 180], [920, 195], [950, 230], [980, 292]]); await attendre();
    expect(etat()).toEqual(["printemps"]);
    expect(j.dits.pop()).toBe("Là, c'est le printemps. Fais encore tourner la roue.");
    expect(j.reps).toEqual([]);
    j.glisser([[872, 180], [874, 181]]); await attendre();
    expect(j.dits.pop()).toBe("Pose ton doigt sur la roue, et fais-la tourner.");
    const fleche = Array.from(j.stage.querySelectorAll(".es-fleche")).find((f) => f.getAttribute("aria-label")!.endsWith("d'après"))!;
    fleche.dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre();
    expect([etat(), j.reps]).toEqual([["ete"], [{ juste: true, dit: undefined }]]);
    // entre deux saisons, celle qui arrive apparaît par-dessus l'autre : l'arbre ne pâlit jamais
    const m = jouer(impose({ kind: "roue", cible: "ete", depuis: "hiver" }, 3)), etats = () => Array.from(m.stage.querySelectorAll<HTMLElement>(".ca-etat")).filter((g) => g.getAttribute("opacity") !== "0").map((g) => `${g.dataset.saison} ${Number(g.getAttribute("opacity")) === 1}`);
    m.evt("pointerdown", [872, 180]); m.evt("pointermove", [920, 195]); m.evt("pointermove", [950, 230]);
    expect(etats()).toEqual(["hiver true", "printemps false"]);
    m.evt("pointerup", [950, 230]);
    // de l'automne à l'hiver aussi, alors que l'hiver est dessiné le premier
    const o = jouer(impose({ kind: "roue", cible: "ete", depuis: "automne" }, 3));
    o.evt("pointerdown", [872, 180]); o.evt("pointermove", [920, 195]); o.evt("pointermove", [950, 230]);
    expect(Array.from(o.stage.querySelectorAll<HTMLElement>(".ca-etat")).pop()!.dataset.saison).toBe("hiver");
    o.evt("pointerup", [950, 230]);
    // un doigt à côté de la roue ne la tourne pas : Nova dit où le poser
    const l = jouer(impose({ kind: "roue", cible: "automne", depuis: "printemps" }, 3));
    l.glisser([[300, 200], [380, 260], [420, 330]]); await attendre();
    expect([l.dits, l.stage.querySelector(".ca-roue")!.getAttribute("transform")]).toEqual([["Pose ton doigt sur la roue, et fais-la tourner."], "rotate(90)"]);
    // après la bonne réponse, l'été reste
    fleche.dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre();
    expect([etat(), j.reps.length]).toEqual([["ete"], 1]);
    expect(calendrier.success!(it)).toBe("Oui ! C'est l'été. En été, l'arbre a toutes ses feuilles vertes.");
  }));
  withDom("la roue : un doigt posé dessus pendant qu'elle tourne ne perd pas la bonne saison ; une paume posée ne bloque pas l'autre main", async () => {
    for (const ms of [60, 250, 500]) {
      const j = jouer(impose({ kind: "roue", cible: "printemps", depuis: "hiver" }, 3));
      j.stage.querySelector(".es-fleche[aria-label$=\"d'après\"]")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await attendre(ms); j.evt("pointerdown", [872, 180]); await attendre(30); j.evt("pointerup", [872, 180]);
      for (let i = 0; i < 60 && !j.reps.length; i++) await attendre(30);
      expect(`${ms} ${JSON.stringify([j.reps, j.dits])}`).toBe(`${ms} ${JSON.stringify([[{ juste: true }], []])}`);
    }
    await sansBouger(async () => {
      const k = jouer(impose({ kind: "roue", cible: "printemps", depuis: "hiver" }, 3)), svg = () => k.stage.querySelector(".mc-svg")!;
      const doigt = (type: string, [x, y]: readonly [number, number]) => svg().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 2, isPrimary: false, pointerType: "touch", button: 0, clientX: x, clientY: y }));
      k.evt("pointerdown", [872, 420]); await attendre(300); // la paume
      for (const [t, p] of [["pointerdown", [872, 180]], ["pointermove", [920, 195]], ["pointermove", [950, 230]], ["pointermove", [980, 292]], ["pointerup", [980, 292]]] as const) doigt(t, p);
      await attendre();
      expect(k.reps).toEqual([{ juste: true, dit: undefined }]);
    });
  });
  withDom("la roue : deux appuis rapides font deux saisons ; l'iPad qui tourne pendant qu'on la tient la pose sur une saison", async () => {
    const j = jouer(impose({ kind: "roue", cible: "automne", depuis: "printemps" }, 3)), fleche = () => Array.from(j.stage.querySelectorAll(".es-fleche")).find((f) => f.getAttribute("aria-label")!.endsWith("d'après"))!;
    for (let i = 0; i < 2; i++) { fleche().dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre(30); }
    for (let i = 0; i < 60 && !j.reps.length; i++) await attendre(50);
    expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
    const k = jouer(impose({ kind: "roue", cible: "ete", depuis: "hiver" }, 3)), svg = () => k.stage.querySelector(".mc-svg")!;
    const evt = (type: string, x: number, y: number) => svg().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0, clientX: x, clientY: y }));
    evt("pointerdown", 872, 180); evt("pointermove", 920, 195); evt("pointermove", 940, 215);
    const poser = (w: number, h: number) => { Object.assign(window, { innerWidth: w, innerHeight: h }); window.dispatchEvent(new Event("resize")); };
    poser(834, 1194); await attendre(60);
    const angle = Number(/rotate\(([-\d.]+)/.exec(k.stage.querySelector(".ca-roue")!.getAttribute("transform")!)![1]);
    poser(1194, 834);
    expect(`${angle} ${angle % 90 === 0}`).toBe(`${angle} true`);
    expect(k.dits.pop()).toMatch(/^Là, c'est (l'hiver|le printemps)\. Fais encore tourner la roue\.$/);
  });
  withDom("la question d'une saison : le grand arbre seul, jamais la scène qui montrerait la réponse", () => {
    for (const q of K.QUESTIONS_SAISONS) {
      const j = jouer(impose({ kind: "question", cible: q.id }, 3)), modele = j.stage.querySelector(".ca-modele")!;
      expect(`${q.id} ${modele.innerHTML.includes(`temps/arbre-${q.saison}`)} ${/temps\/(saison|sol)-/.test(modele.innerHTML)}`).toBe(`${q.id} true false`);
    }
  });
  withDom("ce qui vient en premier, en dernier : la carte touchée est nommée, puis pourquoi ce n'est pas elle", () => {
    const it = impose({ kind: "bout", cible: "dernier", depuis: "ecole" }, 2), j = jouer(it), faux = it.choix!.find((x) => x !== "gouter")!;
    expect(it.prompt).toBe("Regarde ces images. Laquelle vient en dernier, dans la journée ?");
    j.toucher(`[data-t="${faux}"]`);
    expect(j.reps[0].dit).toBe(`${K.ACTION[faux].dit} Ça, c'est plus tôt dans la journée. Cherche encore.`);
  });
  withDom("le wagon qui manque se remplit ; le mois aussi ; juste après, la case vide", () => {
    const j = jouer(impose({ kind: "manque", groupe: "jours", cible: "mercredi" }, 4));
    expect(j.stage.querySelectorAll(".ca-point").length).toBe(1);
    expect(Array.from(j.stage.querySelectorAll(".ca-bande .ca-plaque")).map((t) => t.textContent)).toEqual(K.IDS_JOURS.filter((x) => x !== "mercredi"));
    j.toucher('button[data-t="mercredi"]');
    expect(Array.from(j.stage.querySelectorAll(".ca-bande .ca-plaque")).map((t) => t.textContent)).toEqual(K.IDS_JOURS);
    const k = jouer(impose({ kind: "manque", groupe: "mois", cible: "décembre" }, 5));
    expect(k.stage.querySelector(".ca-case.manque")!.textContent).toBe("?");
    k.toucher('button[data-t="décembre"]');
    expect(Array.from(k.stage.querySelectorAll(".ca-case")).map((t) => t.textContent)).toEqual(K.IDS_MOIS);
    // les couleurs des saisons ; un mois où elle change a celle qui commence
    const couleurs = Array.from(k.stage.querySelectorAll(".ca-case")).map((c) => K.IDS_SAISONS.find((s) => c.classList.contains(`ca-${s}`)));
    expect(couleurs).toEqual(["hiver", "hiver", "printemps", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver"]);
    for (const [sens, rang] of [["apres", 1], ["avant", 0]] as const) {
      const it = impose({ kind: "suite", groupe: "mois", cible: "x", depuis: "mai", sens }, 5), l = jouer(it);
      expect(Array.from(l.stage.querySelectorAll(".ca-depart")).findIndex((c) => c.textContent === "?")).toBe(rang);
      l.toucher(`button[data-t="${it.cible}"]`);
      expect(l.stage.querySelector(".ca-trou") === null).toBe(true);
    }
  });
  withDom("demain : le wagon d'aujourd'hui est marqué, et lui seul", () => {
    const j = jouer(impose({ kind: "demain", cible: "x" }, 4)), marque = Array.from(j.stage.querySelectorAll(".ca-wagon")).filter((w) => w.querySelector(".ca-du-jour"));
    expect(marque.map((w) => w.getAttribute("data-jour"))).toEqual(["mercredi"]);
  });
  withDom("l'image ne donne jamais la réponse : la fête sans son dessin, le jour de Mars sans sa planète", () => {
    const f = jouer(impose({ kind: "fete", cible: "décembre" }, 5));
    expect(f.stage.querySelectorAll(".ca-dessin").length).toBe(0);
    const a = jouer(impose({ kind: "astre", cible: "mardi" }, 4));
    expect(a.stage.innerHTML.includes("wagon-mardi")).toBe(false);
    expect(a.stage.innerHTML.includes("temps/wagon")).toBe(true);
    // ailleurs, le dessin aide
    expect(jouer(impose({ kind: "suite", groupe: "mois", cible: "x", depuis: "mai" }, 5)).stage.querySelectorAll(".ca-dessin").length).toBeGreaterThan(3);
  });
  withDom("la page du mois : la vraie, lundi en premier ; chaque case est un bouton nommé", () => {
    const it = impose({ kind: "case", cible: "14" }, 6), j = jouer(it);
    expect(Array.from(j.stage.querySelectorAll(".ca-jour")).map((x) => x.textContent)).toEqual(K.IDS_JOURS);
    expect(j.stage.querySelectorAll(".ca-rien").length).toBe(1); // le 1er décembre 2026 est un mardi
    const cases = Array.from(j.stage.querySelectorAll<HTMLElement>("button.ca-date"));
    expect([cases.length, cases[0].getAttribute("aria-label"), cases[20].getAttribute("aria-label")]).toEqual([31, "Le premier", "Le vingt et un"]);
    expect(j.stage.querySelector(".ca-entete-nom")!.textContent).toBe("décembre");
    expect(j.stage.querySelector(".ca-grille")!.getAttribute("aria-label")).toBe("Le mois de décembre, jour par jour");
    j.toucher('[data-date="4"]'); j.toucher('[data-date="14"]'); j.toucher('[data-date="15"]');
    expect(j.reps).toEqual([{ juste: false, dit: "C'est le quatre. Cherche le quatorze." }, { juste: true, dit: undefined }]);
    // aujourd'hui n'est jamais soufflé quand on le demande ; pour demain, on part de sa case
    expect(jouer(impose({ kind: "aujourdhui", cible: "x" }, 6)).stage.querySelectorAll(".vise").length).toBe(0);
    expect(jouer(impose({ kind: "lendemain", cible: "x" }, 6)).stage.querySelector(".vise")!.textContent).toBe("23");
  });
  withDom("le premier samedi : un autre samedi, et un autre jour, ne disent pas la même chose", () => {
    const j = jouer(impose({ kind: "premier", cible: "samedi" }, 6));
    j.toucher('[data-date="12"]'); j.toucher('[data-date="6"]'); j.toucher('[data-date="5"]');
    expect(j.reps.map((r) => r.dit)).toEqual(["C'est bien un samedi, mais ce n'est pas le premier. Cherche encore.", "Ça, c'est un dimanche. Cherche encore.", undefined]);
  });
  withDom("le jour d'un numéro : la page se lit, et la colonne s'allume à la bonne réponse", () => {
    const j = jouer(impose({ kind: "queljour", cible: "17" }, 6));
    expect(j.stage.querySelector(".ca-date.vise")!.textContent).toBe("17");
    expect(j.stage.querySelectorAll("button.ca-date").length).toBe(0);
    j.toucher('button[data-t="jeudi"]');
    expect(j.stage.querySelector(".ca-jour.vise")!.textContent).toBe("jeudi");
  });
  withDom("les aides disent vrai : où regarder, puis presque la réponse", () => {
    const aides = (v: Impose, n: number) => { const it = impose(v, n), j = jouer(it); return [2, 3].map((k) => calendrier.hint(it, k, j.view)); };
    const MOINS = "Il y a une réponse de moins. Regarde bien les autres.", SEMAINE = "Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.";
    expect(aides({ kind: "quand", cible: "diner" }, 1)).toEqual(["Regarde le ciel, sur les images : où est le Soleil ?", MOINS]);
    expect(aides({ kind: "quoi", cible: "matin" }, 1)).toEqual(["Le matin, la journée commence, et le Soleil se lève.", MOINS]);
    expect(aides({ kind: "quoi", cible: "nuit" }, 1)[0]).toBe("La nuit, le ciel est noir.");
    expect(aides({ kind: "bout", cible: "premier" }, 2)[0]).toBe("Le matin, midi, l'après-midi, le soir, la nuit.");
    expect(aides({ kind: "ranger", groupe: "repas", cible: "repas" }, 2)).toEqual(["Le petit-déjeuner, le déjeuner, le goûter, le dîner.", "Cherche le petit-déjeuner."]);
    expect(aides({ kind: "ranger", groupe: "actions", cible: "ecole" }, 2)[1]).toBe("On se réveille.");
    expect(aides({ kind: "signe", cible: "hiver" }, 3)[0]).toBe("Regarde les images : la neige, les fleurs, le grand soleil, ou les feuilles qui tombent.");
    expect(aides({ kind: "question", cible: "ete-habits" }, 3)[0]).toBe("C'est la saison la plus chaude.");
    expect(aides({ kind: "roue", cible: "ete" }, 3)).toEqual(["Pose ton doigt sur la roue, et fais-la tourner.", "L'hiver, le printemps, l'été, l'automne ; et après l'automne, c'est encore l'hiver."]);
    expect(aides({ kind: "suite", groupe: "jours", cible: "x", depuis: "mardi" }, 4)[0]).toBe(SEMAINE);
    expect(aides({ kind: "demain", cible: "x" }, 4)).toEqual(["Demain, c'est le jour qui vient juste après.", SEMAINE]);
    expect(aides({ kind: "demain", cible: "x", sens: "avant" }, 4)).toEqual(["Hier, c'est le jour qui vient juste avant.", SEMAINE]);
    expect(aides({ kind: "astre", cible: "mardi" }, 4)[0]).toBe("Écoute bien le début du mot.");
    expect(aides({ kind: "fete", cible: "mai" }, 5)[0]).toBe("Janvier, février, mars, avril, mai, juin, juillet, août, septembre, octobre, novembre, décembre.");
    expect(aides({ kind: "saison", cible: "juillet" }, 5)[0]).toBe("On regarde le feu d'artifice de la fête nationale.");
    expect(aides({ kind: "case", cible: "14" }, 6)).toEqual(["Les numéros se suivent, comme quand on lit : de gauche à droite, puis la ligne du dessous.", "Cherche le quatorze."]);
    expect(aides({ kind: "aujourdhui", cible: "x" }, 6)[1]).toBe("Cherche le vingt-trois.");
    expect(aides({ kind: "lendemain", cible: "x" }, 6)).toEqual(["C'est la case juste après.", "Cherche le vingt-quatre."]);
    expect(aides({ kind: "lendemain", cible: "x", sens: "avant" }, 6)).toEqual(["C'est la case juste avant.", "Cherche le vingt-deux."]);
    expect(aides({ kind: "premier", cible: "samedi" }, 6)).toEqual(["Cherche la colonne du samedi.", "Cherche le cinq."]);
    expect(aides({ kind: "queljour", cible: "17" }, 6)[0]).toBe("Monte tout droit avec ton doigt, jusqu'en haut : c'est écrit.");
    // « Premiers pas » : deux images, on ne parle que d'elles
    const petit = impose({ kind: "signe", cible: "ete" }, 3, 5, LE_23, profil({ parcours: "premiers" })), j = jouer(petit);
    expect(calendrier.hint(petit, 2, j.view)).toBe("Regarde les images : la neige, ou le grand soleil.");
  });
  withDom("les quatre aides : toutes enregistrées, jamais la réponse avant la troisième, et la bonne réponse brille à la fin", () => {
    for (const n of NIVEAUX) for (const it of items(n).slice(0, 90)) {
      const j = jouer(it), aides: string[] = [];
      const bonne = it.kind === "question" ? K.QUESTIONS_SAISONS.find((q) => q.id === it.cible)!.bonne.id : it.kind === "ranger" ? it.ordre![0] : it.cible;
      for (const k of [1, 2, 3, 4]) {
        aides.push(calendrier.hint(it, k, j.view));
        // une réponse de moins : jamais la bonne
        const pales = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((c) => c.style.pointerEvents === "none").map((c) => c.dataset.t);
        expect(`${it.kind} ${k} ${pales.length <= (k < 3 ? 0 : 1)} ${pales.includes(bonne)}`).toBe(`${it.kind} ${k} true false`);
      }
      for (const t of aides) expect(`${it.kind} ${it.groupe} ${it.cible} ${t.length > 5} ${dites(t)}`).toBe(`${it.kind} ${it.groupe} ${it.cible} true `);
      const brille = Array.from(j.stage.querySelectorAll<HTMLElement>(".glow"));
      expect(`${it.kind} ${brille.length > 0}`).toBe(`${it.kind} true`);
      if (it.kind !== "roue") expect(brille.map((b) => b.dataset.t ?? b.dataset.date)).toEqual([bonne]);
    }
  });
  withDom("une erreur, puis l'aide : elle commence par ce que l'enfant vient de toucher", () => {
    const it = impose({ kind: "manque", groupe: "jours", cible: "vendredi" }, 4), faux = it.choix!.find((x) => x !== "vendredi")!;
    const stage = document.createElement("div"), dits: string[] = [];
    document.body.replaceChildren(stage);
    // l'hôte, à la deuxième erreur, demande l'aide au moment même de l'erreur
    const view = { stage, rng: makeRng(3), say: async () => {}, answer: (juste: boolean) => { if (!juste) dits.push(calendrier.hint(it, 3, view as never)); }, hintStep: () => 0 };
    calendrier.render(it, view as never);
    stage.querySelector<HTMLElement>(`button[data-t="${faux}"]`)!.click();
    expect(dits[0].startsWith(`Ça, c'est ${faux}.`)).toBe(true);
  });
});

describe("les scènes", () => {
  withDom("avant la première question sur les jours : le train passe ; chaque wagon dit son jour", async () => {
    const dits: string[] = [], c = ctx(3), it = impose({ kind: "manque", groupe: "jours", cible: "mardi" }, 4), s = calendrier.avant!(it, c, async (t) => { dits.push(t); })!;
    document.body.replaceChildren(s.el);
    let finie = false; void s.fin.then(() => { finie = true; });
    const wagons = Array.from(s.el.querySelectorAll<HTMLElement>(".ca-touche"));
    expect(wagons.map((w) => w.getAttribute("aria-label"))).toEqual(["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]);
    expect(s.indice(1)).toBe("Touche un wagon.");
    for (const w of wagons) { w.dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre(3); }
    expect(dits).toEqual([...K.JOURS.map((x) => x.pourquoi), "Bravo ! Sept wagons, sept jours. Et après dimanche, la semaine recommence."]);
    expect([finie, dits.flatMap(dites)]).toEqual([true, []]);
    expect(calendrier.avant!(it, c, async () => {})).toBeNull();
    // le bouton : la suite, sans toucher tous les wagons
    const u = S.trainDesJours(async () => {});
    document.body.replaceChildren(u.el);
    let suite = false; void u.fin.then(() => { suite = true; });
    u.el.querySelector<HTMLElement>(".es-suite")!.click(); await attendre(3);
    expect(suite).toBe(true);
    expect(calendrier.avant!(it, ctx(4, profil({ skills: { "TEMPS.SEMAINE": { n: 4 } } })), async () => {})).toBeNull();
    expect(calendrier.avant!(impose({ kind: "quand", cible: "gouter" }, 1), ctx(5), async () => {})).toBeNull();
  });
  withDom("à la fin : quatre appuis, quatre saisons, à partir de celle du jour", () => sansBouger(async () => {
    const dits: string[] = [], s = calendrier.cloture!(ctx(3), async (t) => { dits.push(t); })!;
    document.body.replaceChildren(s.el);
    let finie = false; void s.fin.then(() => { finie = true; });
    const arbre = () => s.el.querySelector(".ca-arbre")!;
    for (let i = 0; i < 5; i++) { arbre().dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre(3); }
    expect(dits).toEqual(["Le printemps : l'arbre est couvert de fleurs.", "L'été : l'arbre a toutes ses feuilles vertes.", "L'automne : les feuilles deviennent orange, et elles tombent.", "L'hiver : l'arbre n'a plus de feuilles.", "Et voilà, une année est passée !"]);
    expect([finie, dits.flatMap(dites), dites(s.texte)]).toEqual([true, [], []]);
    // l'enfant ne fait rien : Nova le relance, puis l'arbre change tout seul, jusqu'au bout
    let couvert = true; // « Revenir à la carte ? » est ouverte : il attend
    const seul: string[] = [], t = S.arbreDesSaisons("ete", async (x) => { seul.push(x); }, () => couvert, 12);
    document.body.replaceChildren(t.el);
    let toutSeul = false; void t.fin.then(() => { toutSeul = true; });
    await attendre(80); expect(seul).toEqual([]);
    couvert = false;
    for (let i = 0; i < 60 && !toutSeul; i++) await attendre(10);
    expect([toutSeul, seul[0], seul.filter((x) => x === S.ARBRE.encore).length, seul.at(-1)]).toEqual([true, S.ARBRE.encore, 4, S.ARBRE.fin]);
    const ete = calendrier.cloture!(ctx(3, profil(), new Date(2027, 6, 14).getTime()), async () => {})!;
    document.body.replaceChildren(ete.el);
    expect(Array.from(ete.el.querySelectorAll<HTMLElement>(".ca-etat")).filter((g) => g.getAttribute("opacity") === "1").map((g) => g.dataset.saison)).toEqual(["ete"]);
  }));
});

describe("les images", () => {
  test("tous les dessins existent", () => {
    const noms = [...K.MOMENTS.map((m) => `ciel-${m.id}`), ...K.IDS_SAISONS.flatMap((s) => [`saison-${s}`, `arbre-${s}`, `sol-${s}`]), "loco", "wagon", ...K.IDS_JOURS.map((j) => `wagon-${j}`), "muguet"];
    expect(noms.filter((n) => !ELEMENTS[`temps/${n}`])).toEqual([]);
    const image = (x: string) => (x.includes("/") ? !!ELEMENTS[x] : !!imageImagier(x));
    for (const x of [...K.ACTIONS, ...K.MOIS]) expect(`${x.id} ${image(x.image)}`).toBe(`${x.id} true`);
    for (const q of K.QUESTIONS_SAISONS) for (const c of [q.bonne, ...q.leurres.map(([y]) => y)]) expect(`${c.id} ${image(c.image)}`).toBe(`${c.id} true`);
    for (const r of ["ciel-matin", "saison-ete", "wagon-jeudi"]) expect(calendrierStickerSVG(r)).toContain(`temps/${r}`);
  });
  test("le grand arbre a le même tronc dans les quatre saisons : même pied, même hauteur", () => {
    const boites = K.IDS_SAISONS.map((s) => ELEMENTS[`temps/arbre-${s}`]!.boite);
    for (const [x, y, l, h] of boites) { expect(Math.abs(y + h - 500)).toBeLessThan(3); expect(Math.abs(x + l / 2 - 264)).toBeLessThan(16); }
    expect(S.ARBRE.fin).toBe("Et voilà, une année est passée !");
  });
});
