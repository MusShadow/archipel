import { afterAll, beforeEach, describe, expect, test } from "bun:test";

// Livraison 6, lot 2 (D32) : « Premiers pas », le parcours d'un enfant plus jeune (3-4 ans). Moins d'activités, des
// niveaux qui s'arrêtent avant la lecture, deux réponses au début puis trois au plus, sa propre durée de séance, ses
// propres enregistrements du studio en plus des communs. Le parent décide ; changer de parcours n'efface rien.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILL_BY_ID, applyEvidence, makeRng, newSkill } = await import("../src/core");
const { CLES } = await import("../src/identite");
const { normalize, voice, defaultData } = await import("../src/services");
const { app, createProfile } = await import("../src/app");
const { ACTIVITIES, ACTIVITY_BY_ID, dortEncore } = await import("../src/activities");
const { DEFIS_PREMIERS_PAS } = await import("../src/content");
const { ilesV2 } = await import("../src/iles");
const { ecranIle } = await import("../src/screens/ile");
const P = await import("../src/parcours");
const { activityScreen } = await import("../src/host");
const { lieuxDe, missionsPour } = await import("../src/screens/child");
const { stagesFor } = await import("../src/screens/depart");
type Profile = import("../src/services").Profile;

const enfant = (plus: object = {}): Profile => ({ ...createProfile({ name: "Nina", ageMonths: 40, color: "#FFC145", readingK: 0, countTo: 5, flags: 0 }), ...plus }) as Profile;
const petit = (plus: object = {}) => enfant({ parcours: "premiers", ...plus });
const ctx = (p: Profile, graine: number) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: Date.UTC(2026, 11, 22, 10) }) as never;
beforeEach(() => { app.data = defaultData(); });

describe("le parcours", () => {
  test("proposé avant 4 ans, jamais imposé ; un profil d'avant reste « Explorateur »", () => {
    expect(P.parcoursPropose(36)).toBe("premiers"); expect(P.parcoursPropose(47)).toBe("premiers");
    expect(P.parcoursPropose(48)).toBe("explorateur"); expect(P.parcoursPropose(54)).toBe("explorateur");
    expect(P.premiersPas(enfant())).toBe(false);
    expect(createProfile({ name: "Nina", ageMonths: 40, color: "#FFC145", readingK: 0, countTo: 5, flags: 0 }).parcours).toBeUndefined();
  });
  test("choisi à la création : huit minutes, et répondre après la question", () => {
    const p = createProfile({ name: "Nina", ageMonths: 40, color: "#FFC145", readingK: 0, countTo: 5, flags: 0, parcours: "premiers" });
    expect(p.parcours).toBe("premiers"); expect(p.minutes).toBe(8); expect(p.attendreConsigne).toBe(true);
  });
  test("les activités ouvertes : quinze lieux de jeu et le coin calme, sans rien à lire ; seul le Port dort", () => {
    const l = lieuxDe(petit());
    expect(l.map((e) => e.id).sort()).toEqual(["calendrier", "calme", "cassetetes", "chants", "chiffres", "corps", "defis", "dessin", "espace", "formes", "marche", "metiers", "miroir", "orchestre", "sons", "theatre"]);
    expect(new Set(l.map((e) => e.island))).toEqual(new Set(["mots", "nombres", "enigmes", "decouvertes", "atelier", "coeur", "ciel"]));
    // l'autre parcours ne change pas
    expect(lieuxDe(enfant()).length).toBe(ACTIVITIES.length + 4);
  });
  test("les missions du jour restent dans le parcours", () => {
    for (let i = 0; i < 60; i++) for (const id of missionsPour(petit())) expect([...Object.keys(P.PREMIERS_PAS), "dessin"]).toContain(id);
  });
  test("les missions varient, même quand l'enfant réussit tout ce qu'on lui propose depuis un mois", () => {
    const p = petit(), jour = 86_400_000, t0 = Date.now() - 30 * jour;
    for (let j = 0; j < 30; j++) for (const s of P.COMPETENCES_PREMIERS_PAS) p.skills[s] = applyEvidence(p.skills[s] ?? newSkill(), { skill: s, correct: true, hints: 0, guess: 0.3, difficulty: SKILL_BY_ID[s].dRef, form: "image" } as never, t0 + j * jour);
    const fois: Record<string, number> = {};
    for (let i = 0; i < 400; i++) for (const id of missionsPour(p)) fois[id] = (fois[id] ?? 0) + 1;
    expect(Object.keys(fois).sort()).toEqual([...Object.keys(P.PREMIERS_PAS), "dessin"].sort());
    for (const [id, n] of Object.entries(fois)) expect({ id, tousLesJours: n > 280 }).toEqual({ id, tousLesJours: false });
  });
  withDom("sur une île, un lieu hors du parcours reste un décor : pas d'étiquette, et rien ne s'ouvre", () => {
    const { ouverts, el } = (() => { const ouverts: string[] = []; return { ouverts, el: ecranIle(ilesV2().mots, { cache: (id) => id !== "sons" && id !== "chants", onLieu: (id) => ouverts.push(id) }).el }; })();
    document.body.replaceChildren(el);
    expect(Array.from(el.querySelectorAll<HTMLElement>(".a-pastille[data-act]")).map((x) => x.dataset.act).sort()).toEqual(["chants", "sons"]);
    el.querySelectorAll<HTMLElement>(".ile-lieu").forEach((x) => x.click());
    expect([...new Set(ouverts)].sort()).toEqual(["chants", "sons"]);
    expect(el.querySelectorAll(".ile-lieu").length).toBe(6); // les six lieux restent dessinés
  });
  test("quatre exercices par partie là où le premier niveau n'a que quatre questions ; pas deux fois la même", () => {
    for (const mod of ACTIVITIES.filter((a) => P.PREMIERS_PAS[a.id])) {
      const n = P.exercicesPartie(mod, petit());
      expect(P.exercicesPartie(mod, enfant())).toBe(mod.items);
      const differentes = new Set<string>();
      for (let g = 1; g < 400; g++) for (let lv = 1; lv <= P.PREMIERS_PAS[mod.id]!; lv++) { const it = mod.generate(lv, ctx(petit(), g)); differentes.add(mod.identity?.(it) ?? it.prompt); }
      expect({ id: mod.id, assez: differentes.size >= n }).toEqual({ id: mod.id, assez: true });
    }
  });
  test("une île sans activité : « Il » pour le Port, « Elle » pour les autres", () => {
    expect(dortEncore("port")).toBe("Le Port des Voyages dort encore. Il se réveillera bientôt !");
    expect(dortEncore("decouvertes")).toBe("L'île des Découvertes dort encore. Elle se réveillera bientôt !");
  });
  test("les défis « Hors de l'écran » d'un enfant plus jeune : une liste à lui pour chaque activité d'exercices", () => {
    expect(Object.keys(DEFIS_PREMIERS_PAS).sort()).toEqual(Object.keys(P.PREMIERS_PAS).sort());
    for (const l of Object.values(DEFIS_PREMIERS_PAS)) { expect(l.length).toBeGreaterThan(1); for (const t of l) expect(t.length).toBeLessThan(110); }
  });
  test("le petit départ : compter, écouter, les formes ; pas de drapeaux", () => {
    expect(stagesFor(petit()).map((s) => s.mod)).toEqual(["marche", "chants", "formes"]);
    expect(stagesFor(enfant()).map((s) => s.mod)).toEqual(["marche", "chants", "drapeau"]);
  });
});

describe("les niveaux et les choix", () => {
  test("chaque activité s'arrête à son niveau ; l'autre parcours va jusqu'au bout", () => {
    for (const [id, max] of Object.entries(P.PREMIERS_PAS)) {
      const mod = ACTIVITY_BY_ID[id];
      expect(mod).toBeDefined(); expect(max!).toBeLessThanOrEqual(mod.maxLevel);
      expect(P.niveauMax(mod, petit())).toBe(max!); expect(P.niveauMax(mod, enfant())).toBe(mod.maxLevel);
    }
  });
  test("l'espace parent montre les compétences que ces niveaux travaillent, toutes et elles seules", () => {
    const vues = new Set<string>();
    for (const [id, max] of Object.entries(P.PREMIERS_PAS)) for (let lv = 1; lv <= max!; lv++) for (let g = 1; g < 200; g++) vues.add(ACTIVITY_BY_ID[id].generate(lv, ctx(petit(), g)).skill);
    expect([...vues].sort()).toEqual([...P.COMPETENCES_PREMIERS_PAS].sort());
  });
  test("deux réponses pour commencer, trois au plus ensuite", () => {
    for (const id of ["marche", "formes", "theatre", "chants", "chiffres", "sons"]) {
      const mod = ACTIVITY_BY_ID[id];
      const nombre = (p: Profile) => { let m = 0; for (let g = 1; g < 160; g++) for (let lv = 1; lv <= P.PREMIERS_PAS[id as never]!; lv++) { const it = mod.generate(lv, ctx(p, g)); m = Math.max(m, (it.choices ?? it.choix ?? []).length); } return m; };
      const plus = petit(); for (const s of mod.skills) plus.skills[s] = { ...(plus.skills[s] ?? { theta: 0, n: 0, forms: [] }), n: 9 } as never;
      expect({ id, debut: nombre(petit()), ensuite: nombre(plus), autre: nombre(enfant()) }).toEqual({ id, debut: 2, ensuite: 3, autre: 3 });
    }
  });
  withDom("un niveau plus haut, gagné avant, n'est pas perdu en passant par « Premiers pas »", async () => {
    const p = petit({ departDone: true }); p.stairs.marche = { level: 5, up: 1, down: 0 };
    app.data.profiles = [p]; app.data.activeId = p.id; app.startSession();
    const vus: number[] = [];
    (globalThis as any).__archipelTest = { onItem: (it: { level: number }) => vus.push(it.level) };
    const { el, cleanup } = activityScreen(ACTIVITY_BY_ID.marche, () => {}, {});
    document.body.replaceChildren(el);
    await new Promise((r) => setTimeout(r, 30));
    expect(vus).toEqual([1]);
    el.querySelector<HTMLElement>("[data-t], .choices button")!.click();
    expect(p.stairs.marche).toEqual({ level: 5, up: 1, down: 0 });
    cleanup(); delete (globalThis as any).__archipelTest; app.session = null;
  });
});

describe("la durée de séance", () => {
  test("la sienne si elle est réglée, sinon celle de l'appli", () => {
    expect(P.minutesDeSeance(petit({ minutes: 8 }), 12)).toBe(8); expect(P.minutesDeSeance(enfant(), 12)).toBe(12); expect(P.minutesDeSeance(null, 12)).toBe(12);
    const a = petit({ minutes: 8 }), b = enfant();
    app.data.profiles = [a, b]; app.data.settings.sessionMinutes = 16; app.data.activeId = a.id; app.startSession();
    app.session!.start = Date.now() - 4 * 60_000;
    expect(app.sessionFraction()).toBeCloseTo(0.5, 1);
    app.data.activeId = b.id;
    expect(app.sessionFraction()).toBeCloseTo(0.25, 1);
    app.session = null;
  });
  test("une sauvegarde garde le parcours et la durée ; une valeur impossible est écartée", () => {
    const lu = (plus: object) => normalize({ version: 1, profiles: [{ id: "a", name: "Nina", ageMonths: 40, ...plus }] }).profiles[0];
    expect(lu({}).parcours).toBeUndefined(); expect(lu({}).minutes).toBeUndefined();
    expect(lu({ parcours: "premiers", minutes: 8 })).toMatchObject({ parcours: "premiers", minutes: 8 });
    for (const m of ["8", -3, 0, 900, null, NaN]) expect(lu({ minutes: m }).minutes).toBeUndefined();
    expect(lu({ parcours: "autre" }).parcours).toBeUndefined();
  });
});

describe("les enregistrements du studio, par enfant", () => {
  withDom("ceux de l'enfant passent avant les communs ; les communs ne changent pas", () => {
    localStorage.clear(); voice.relire();
    const qui = { id: "a" as string | null }; voice.enfant = () => qui.id;
    voice.set("bravo", "data:audio/mp4;commun");
    expect(voice.has("bravo")).toBe(true); expect(voice.has("bravo", "a")).toBe(false);
    voice.set("bravo", "data:audio/mp4;nina", "a");
    expect(voice.source("bravo")).toBe("data:audio/mp4;nina");
    qui.id = "b"; expect(voice.source("bravo")).toBe("data:audio/mp4;commun");
    expect(JSON.parse(localStorage.getItem(CLES.voix)!)).toEqual({ bravo: "data:audio/mp4;commun" });
    expect(JSON.parse(localStorage.getItem(CLES.voixEnfant("a"))!)).toEqual({ bravo: "data:audio/mp4;nina" });
    // relue au lancement suivant
    voice.relire(); qui.id = "a"; expect(voice.source("bravo")).toBe("data:audio/mp4;nina");
    // supprimer l'enregistrement de l'enfant : on retrouve le commun ; supprimer l'enfant : les siens s'en vont
    voice.remove("bravo", "a"); expect(voice.source("bravo")).toBe("data:audio/mp4;commun");
    voice.set("effort", "data:audio/mp4;x", "a"); voice.oublier("a");
    expect(localStorage.getItem(CLES.voixEnfant("a"))).toBeNull(); expect(voice.has("effort")).toBe(false);
    voice.enfant = () => null; localStorage.clear(); voice.relire();
  });
});
