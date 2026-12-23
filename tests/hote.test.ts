import { afterAll, afterEach, beforeEach, describe, expect, test } from "bun:test";

// L'écran d'exercice (src/host.ts), avec une activité d'essai : un exercice en plusieurs étapes, la question que redit
// l'oreille, une fenêtre ouverte (« Revenir à la carte ? »), une scène en pleine partie, une réponse écartée par une aide.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { applyEvidence, newSkill } = await import("../src/core");
const { app, createProfile } = await import("../src/app");
const { activityScreen } = await import("../src/host");
const { defaultData, speech } = await import("../src/services");
type View = import("../src/host").View;
type Item = import("../src/host").Item;
type Module = import("../src/host").ActivityModule<any>;

const attendre = (ms = 15) => new Promise((r) => setTimeout(r, ms));
const jusqua = async (vrai: () => boolean, ms = 9000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (vrai()) return true; await attendre(25); } return false; };

/** Une partie de l'activité d'essai, à l'écran : ce qui est dit, les aides demandées, le bilan de chaque exercice. */
function jouer(plus: Partial<Module> = {}, item: (n: number) => Partial<Item> = () => ({}), cartes = false) {
  const dites: string[] = [], aides: number[] = [], bilans: [boolean, number][] = [], sorties: string[] = [];
  let vue!: View, tires = 0, courant!: Item;
  const mod = {
    id: "marche", title: "Essai", domain: "nombres", island: "nombres", host: "basile", maxLevel: 3, items: 3, skills: ["NB.CARD"], card: "", pitch: "",
    startLevel: () => 1,
    generate: () => ({ level: 1, skill: "NB.CARD", difficulty: 0, form: "image", guess: 0.3, prompt: `Question ${++tires} ?`, key: `essai-${tires}`, ...item(tires) }),
    render(it: Item, view: View) {
      vue = view; courant = it;
      for (const c of cartes ? ["un", "deux", "trois"] : []) { const b = document.createElement("button"); b.dataset.t = c; b.dataset.say = `Réponse ${c}.`; view.stage.appendChild(b); }
    },
    hint(_it: Item, etape: number, view: View) {
      aides.push(etape);
      if (cartes && etape === 1) view.stage.querySelector<HTMLElement>('[data-t="deux"]')!.style.pointerEvents = "none";
      return `Aide ${etape}.`;
    },
    onResult: (_i: Item, premier: boolean, _c: unknown, _s: unknown, n: number) => bilans.push([premier, n]),
    success: () => "Trouvé.", sticker: () => ({ kind: "essai", reason: "", svg: "" }), tip: () => "une astuce",
    ...plus,
  } as unknown as Module;
  const avant = speech.say, stop = speech.stop;
  (speech as { say: unknown }).say = async (t: string) => { dites.push(t); };
  (speech as { stop: unknown }).stop = () => {};
  const { el, cleanup } = activityScreen(mod, (s, pourquoi) => { sorties.push(pourquoi); bilanFinal = s; });
  let bilanFinal: unknown = null;
  document.body.replaceChildren(el);
  fermer.push(() => { cleanup(); (speech as { say: unknown }).say = avant; (speech as { stop: unknown }).stop = stop; });
  const bouton = (nom: string) => { const b = el.querySelector<HTMLElement>(`[aria-label="${nom}"]`) ?? Array.from(el.querySelectorAll<HTMLElement>("button")).find((x) => x.textContent === nom); if (!b) throw new Error(`pas de bouton « ${nom} »`); b.click(); };
  return {
    el, dites, aides, bilans, sorties, bouton, vue: () => vue, item: () => courant, final: () => bilanFinal as { firstTry: number; helped: number; errors: number } | null,
    oreille: () => bouton("Réécouter la consigne"), plume: () => bouton("Demander un indice à Plume"), carte: () => bouton("Retour à la carte"),
  };
}
const fermer: (() => void)[] = [];
beforeEach(() => {
  if (!dom) return;
  localStorage.clear();
  app.data = defaultData();
  const p = createProfile({ name: "Nina", ageMonths: 50, color: "#FFC145", readingK: 0, countTo: 5, flags: 0 });
  app.data.profiles = [p]; app.data.activeId = p.id; app.startSession();
});
afterEach(() => { for (const f of fermer.splice(0)) f(); app.session = null; });

describe("un exercice en plusieurs étapes", () => {
  withDom("chaque étape réussie remet les erreurs et les aides à zéro : une erreur par étape n'appelle ni aide, ni pause", async () => {
    const j = jouer();
    await attendre();
    for (const q of ["Et après ?", "Et ensuite ?", "Et puis ?", "Et enfin ?"]) {
      j.vue().answer(false, null, "Encore.");
      expect([j.aides, !!j.el.querySelector(".overlay")]).toEqual([[], false]);
      j.vue().etape!(q);
    }
    expect(j.dites.filter((t) => t === "Encore.").length).toBe(4);
    // la première aide de l'étape est la première, même après deux aides à l'étape d'avant
    j.plume(); j.plume(); j.vue().etape!("Une autre ?"); j.plume();
    expect(j.aides).toEqual([1, 2, 1]);
    // sans étape, la deuxième erreur appelle la deuxième aide
    j.vue().answer(false, null, "Encore."); j.vue().answer(false, null, "Encore.");
    expect(j.aides).toEqual([1, 2, 1, 2]);
  });
  withDom("l'exercice entier garde ses comptes : une aide à une étape, et il n'est plus réussi tout seul", async () => {
    const j = jouer({ items: 1 }), p = app.profile!;
    await attendre();
    j.plume(); j.vue().etape!("Et après ?");
    j.vue().answer(true, null);
    expect(p.log.map((x) => [x.correct, x.hints])).toEqual([[true, 1]]);
    expect(p.stairs.marche).toMatchObject({ level: 1, up: 0 }); // pas une réussite de plus dans l'escalier
    // la preuve compte l'aide : elle pèse moins qu'une réussite sans aide, et n'ouvre pas une série
    const seul = applyEvidence(newSkill(), { skill: "NB.CARD", correct: true, hints: 0, guess: 0.3, difficulty: 0, form: "image" }, Date.now()), e = p.skills["NB.CARD"];
    expect([e.n, e.streak, e.theta < seul.theta]).toEqual([1, 0, true]);
    expect(j.bilans).toEqual([[true, 1]]);
    expect(await jusqua(() => j.sorties.length > 0)).toBe(true);
    expect(j.final()).toMatchObject({ firstTry: 0, helped: 1, errors: 0 });
  }, 15000);
  withDom("une erreur à une étape, et ce n'est plus « du premier coup »", async () => {
    const j = jouer({ items: 1 });
    await attendre();
    j.vue().answer(false, null, "Encore."); j.vue().etape!("Et après ?"); j.vue().answer(true, null);
    expect(j.bilans).toEqual([[false, 0]]);
    expect(await jusqua(() => j.sorties.length > 0)).toBe(true);
    expect(j.final()).toMatchObject({ firstTry: 0, helped: 1, errors: 1 });
  }, 15000);
});

describe("la question que redit l'oreille", () => {
  withDom("celle de l'exercice, puis celle de l'étape, puis celle de l'exercice suivant", async () => {
    const j = jouer();
    await attendre();
    expect(j.dites).toEqual(["Question 1 ?"]);
    j.vue().etape!("Et après ?"); j.oreille();
    expect(j.dites).toEqual(["Question 1 ?", "Et après ?"]);
    j.vue().answer(true, null);
    expect(await jusqua(() => j.item().prompt === "Question 2 ?")).toBe(true);
    await attendre();
    expect(j.dites.at(-1)).toBe("Question 2 ?");
    j.oreille();
    expect(j.dites.slice(-2)).toEqual(["Question 2 ?", "Question 2 ?"]);
  }, 15000);
  withDom("une activité qui change sa question en route (« Octave se trompe ») : l'oreille dit la nouvelle", async () => {
    const j = jouer();
    await attendre();
    j.item().prompt = "Montre à Octave la poche de magma !";
    j.oreille();
    expect(j.dites).toEqual(["Question 1 ?", "Montre à Octave la poche de magma !"]);
  });
  withDom("une réponse écartée par une aide ne se lit plus", async () => {
    const j = jouer({}, () => ({}), true);
    expect(await jusqua(() => j.dites.length === 4)).toBe(true);
    expect(j.dites).toEqual(["Question 1 ?", "Réponse un.", "Réponse deux.", "Réponse trois."]);
    j.plume(); j.dites.length = 0; j.oreille();
    await attendre(40);
    expect(j.dites).toEqual(["Question 1 ?", "Réponse un.", "Réponse trois."]);
  });
});

describe("« Revenir à la carte ? » : la partie attend la réponse", () => {
  withDom("rien ne parle par-dessus la fenêtre, et une réponse qui arrive attend sa fermeture", async () => {
    const j = jouer();
    await attendre();
    j.carte(); j.carte(); // un deuxième appui n'ouvre pas une deuxième fenêtre
    expect(j.el.querySelectorAll(".overlay").length).toBe(1);
    void j.vue().say("C'est presque ça."); j.vue().answer(true, null);
    await attendre(40);
    expect([j.dites, j.bilans]).toEqual([["Question 1 ?", "Tu veux revenir à la carte ?"], []]);
    j.bouton("Non, je reste");
    await attendre();
    expect(!!j.el.querySelector(".overlay")).toBe(false);
    expect(j.bilans).toEqual([[true, 0]]);
    expect(j.dites).toContain("C'est presque ça.");
  });
  withDom("ouverte pendant la fête : la question suivante attend ; « Oui » s'en va sans rien dire de plus", async () => {
    const j = jouer();
    await attendre();
    j.vue().answer(true, null); j.carte();
    await attendre(5000); // la fête est finie depuis longtemps
    expect([j.item().prompt, j.dites.includes("Question 2 ?")]).toEqual(["Question 1 ?", false]);
    j.bouton("Non, je reste");
    expect(await jusqua(() => j.dites.at(-1) === "Question 2 ?", 1000)).toBe(true);
    j.carte(); void j.vue().say("Trop tard."); j.vue().answer(false, null, "Trop tard."); j.bouton("Oui");
    await attendre(40);
    expect(j.sorties).toEqual(["early"]);
    expect(j.dites).not.toContain("Trop tard.");
  }, 15000);
});

describe("« On fait une petite pause ? » et la fin de la partie", () => {
  withDom("« Je continue » referme la fenêtre pour de bon : une aide arrive, et les réponses comptent de nouveau", async () => {
    const j = jouer();
    await attendre();
    for (let i = 0; i < 4; i++) j.vue().answer(false, null, "Encore.");
    expect(j.dites.at(-1)).toBe("Ce n'est pas facile ! On fait une petite pause avec Pico, ou tu continues ?");
    expect(j.aides).toEqual([2, 4]);
    void j.vue().say("Encore un peu."); j.vue().answer(true, null);
    await attendre();
    expect([j.bilans, j.dites.includes("Encore un peu.")]).toEqual([[], false]); // la fenêtre est ouverte : tout attend
    j.bouton("Je continue");
    await attendre();
    expect(!!j.el.querySelector(".overlay")).toBe(false);
    expect([j.bilans, j.dites.includes("Encore un peu.")]).toEqual([[[false, 4]], true]);
  });
  withDom("la partie ne finit pas derrière la fenêtre", async () => {
    let finir!: () => void;
    const scene = { nom: "fin-essai", el: document.createElement("div"), texte: "La fin.", fin: new Promise<void>((r) => { finir = r; }), indice: () => {} };
    const j = jouer({ items: 1, cloture: () => scene });
    await attendre();
    j.vue().answer(true, null);
    expect(await jusqua(() => !!j.el.querySelector('[data-scene="fin-essai"]'))).toBe(true);
    j.carte(); finir();
    await attendre(900);
    expect(j.sorties).toEqual([]);
    j.bouton("Non, je reste");
    await attendre(40);
    expect(j.sorties).toEqual(["done"]);
  }, 15000);
});

describe("une scène juste avant un exercice, en pleine partie", () => {
  withDom("elle passe avant la question, avec sa consigne et ses aides ; puis l'exercice arrive", async () => {
    let finir!: () => void;
    const indices: number[] = [], el = document.createElement("div");
    const scene = { nom: "visite-essai", el, texte: "Touche les planètes.", fin: new Promise<void>((r) => { finir = r; }), indice: (n: number) => { indices.push(n); return "Touche une autre planète."; } };
    const j = jouer({ avant: (it: Item) => (it.prompt === "Question 2 ?" ? scene : null) } as Partial<Module>);
    await attendre();
    expect(j.dites).toEqual(["Question 1 ?"]); // rien avant le premier
    j.vue().answer(true, null);
    expect(await jusqua(() => !!j.el.querySelector('[data-scene="visite-essai"]'))).toBe(true);
    expect(j.dites.at(-1)).toBe("Touche les planètes.");
    expect(j.dites).not.toContain("Question 2 ?");
    j.plume(); j.oreille();
    expect([indices, j.dites.slice(-2)]).toEqual([[1], ["Touche une autre planète.", "Touche les planètes."]]);
    // la visite finit pendant que la fenêtre est ouverte : la question attend encore
    j.carte(); finir();
    await attendre(700);
    expect(j.dites).not.toContain("Question 2 ?");
    j.bouton("Non, je reste");
    expect(await jusqua(() => j.dites.at(-1) === "Question 2 ?", 2000)).toBe(true);
    expect(!!j.el.querySelector("[data-scene]")).toBe(false);
  }, 15000);
});
