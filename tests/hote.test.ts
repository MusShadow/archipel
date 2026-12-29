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
const { activityScreen, freshItem, identityOf, memoireExercices } = await import("../src/host");
const { insecables } = await import("../src/ui");
const { defaultData, speech } = await import("../src/services");
const vraieVoix = { say: speech.say, stop: speech.stop };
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
// (du dernier au premier : deux parties dans un même test se remplacent la voix l'une à l'autre ; sinon, la fausse resterait pour les
// fichiers suivants)
afterEach(() => { for (const f of fermer.splice(0).reverse()) f(); app.session = null; });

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

// Lot 5 : l'orchestre a des scènes qui parlent plus tard (« Quand ton concert est fini, touche la coche verte. »).
describe("l'enfant est revenu à la carte", () => {
  withDom("une scène dont une minuterie courait encore ne parle plus ; un exercice non plus", async () => {
    let dire!: (t: string) => Promise<void>;
    const j = jouer({ ouverture: (_c, d) => { dire = d; return { nom: "essai", el: document.createElement("div"), fin: new Promise<void>(() => {}), texte: "Regarde.", indice: () => "" }; } });
    await attendre();
    await dire("Un.");
    expect(j.dites).toEqual(["Regarde.", "Un."]);
    j.carte(); j.bouton("Oui"); await attendre();
    const n = j.dites.length;
    await dire("Deux.");
    expect([j.sorties.length, j.dites.slice(n)]).toEqual([1, []]);
    const k = jouer(); await attendre(); k.carte(); k.bouton("Oui"); await attendre();
    const m = k.dites.length; await k.vue().say("Trois."); k.vue().reecouter!("Quatre."); k.vue().reecouter!();
    expect(k.dites.slice(m)).toEqual([]);
  });
});

/** Une voix qui prend du temps (`ms`), coupée par la phrase suivante, comme la vraie. */
const lente = (dites: string[], ms = 40) => {
  let couper = () => {}, enCours = 0, derniere = "";
  (speech as { say: unknown }).say = (t: string) => { couper(); dites.push(t); enCours++; derniere = t; return new Promise<void>((r) => { let dite = false; const fini = () => { if (dite) return; dite = true; enCours--; clearTimeout(fin); r(); }, fin = setTimeout(fini, ms); couper = fini; }); };
  Object.defineProperty(speech, "parle", { get: () => enCours > 0, configurable: true });
  Object.defineProperty(speech, "phrase", { get: () => (enCours > 0 ? derniere : ""), configurable: true });
  // (les vrais « parle » et « phrase » sont ceux de la classe)
  fermer.push(() => { delete (speech as { parle?: unknown }).parle; delete (speech as { phrase?: unknown }).phrase; });
};
describe("toucher la scène pour réécouter", () => {
  const REPONSES = ["Réponse un.", "Réponse deux.", "Réponse trois."];
  withDom("ce que l'enfant demande n'est pas coupé ; ce qui restait à dire est dit après", async () => {
    const j = jouer({}, () => ({}), true); await attendre(30); lente(j.dites); j.dites.length = 0;
    // pendant la lecture des réponses : son son, puis les réponses, toutes
    j.oreille(); expect(await jusqua(() => j.dites.at(-1) === "Réponse deux.")).toBe(true);
    j.dites.length = 0; j.vue().reecouter!("Écoute encore."); expect(await jusqua(() => j.dites.length === 4)).toBe(true); await attendre(120);
    expect(j.dites).toEqual(["Écoute encore.", ...REPONSES]);
    // pendant la question : son son, puis la question depuis le début
    j.oreille(); await attendre(5); j.dites.length = 0; j.vue().reecouter!("Et encore."); expect(await jusqua(() => j.dites.length === 5)).toBe(true); await attendre(120);
    expect(j.dites).toEqual(["Et encore.", "Question 1 ?", ...REPONSES]);
    // tout a été dit : son son, et rien d'autre
    j.dites.length = 0; j.vue().reecouter!("Une fois de plus."); await attendre(200); expect(j.dites).toEqual(["Une fois de plus."]);
    // ce qu'il réécoute pose déjà la question : elle n'est pas redite, les réponses si
    j.oreille(); await attendre(5); j.dites.length = 0; j.vue().reecouter!("Quel est ce son ?", true); expect(await jusqua(() => j.dites.length === 4)).toBe(true); await attendre(120); expect(j.dites).toEqual(["Quel est ce son ?", ...REPONSES]);
  });
  withDom("« Dis son nom tout haut » : toucher pendant la question ou pendant le silence ne rend pas les réponses muettes ; après une erreur non plus", async () => {
    const j = jouer({}, () => ({ pause: 150 }), true); lente(j.dites); j.oreille(); j.dites.length = 0;
    j.oreille(); await attendre(110); expect(j.dites).toEqual(["Question 1 ?"]); // le silence court encore
    j.vue().reecouter!("La harpe joue."); expect(await jusqua(() => j.dites.length === 5)).toBe(true); expect(j.dites).toEqual(["Question 1 ?", "La harpe joue.", ...REPONSES]);
    await attendre(80); j.dites.length = 0; j.vue().answer(false, null, "Cherche encore."); j.vue().reecouter!("La harpe joue.");
    expect(await jusqua(() => j.dites.length === 5)).toBe(true); expect(j.dites).toEqual(["Cherche encore.", "La harpe joue.", ...REPONSES]);
  });
  withDom("plusieurs touchers de suite : le dernier compte, et le reste n'est dit qu'une fois", async () => {
    const j = jouer({}, () => ({}), true); await attendre(30); lente(j.dites); j.oreille(); await attendre(5); j.dites.length = 0;
    for (const t of ["Un.", "Deux.", "Trois."]) { j.vue().reecouter!(t); await attendre(8); }
    expect(await jusqua(() => j.dites.length === 7)).toBe(true); await attendre(120); expect(j.dites).toEqual(["Un.", "Deux.", "Trois.", "Question 1 ?", ...REPONSES]);
  });
  withDom("la réponse est trouvée : la réussite n'est pas coupée", async () => {
    const j = jouer({}, () => ({}), true); await attendre(30); j.vue().answer(true, null); const n = j.dites.length; expect(j.dites.at(-1)).toMatch(/^Trouvé\./);
    j.vue().reecouter!("Trop tard."); j.vue().reecouter!(); await attendre(40); expect(j.dites.slice(n)).toEqual([]);
  });
  withDom("sans texte : toute la question, puis les réponses, comme l'oreille", async () => {
    const j = jouer({}, () => ({}), true); await attendre(40); const n = j.dites.length;
    j.vue().reecouter!(); await attendre(60);
    expect(j.dites.slice(n)).toEqual(["Question 1 ?", ...REPONSES]);
  });
});

describe("« Non, je reste » : ce que la fenêtre a coupé reprend", () => {
  withDom("la question, ou les réponses seulement ; rien si tout avait été dit", async () => {
    const j = jouer({}, () => ({}), true); await attendre(30); lente(j.dites);
    j.oreille(); await attendre(5); j.dites.length = 0; j.carte(); await attendre(120); j.bouton("Non, je reste"); expect(await jusqua(() => j.dites.length === 5)).toBe(true);
    expect(j.dites).toEqual(["Tu veux revenir à la carte ?", "Question 1 ?", "Réponse un.", "Réponse deux.", "Réponse trois."]);
    await attendre(120); j.oreille(); expect(await jusqua(() => j.dites.at(-1) === "Réponse deux.")).toBe(true); j.dites.length = 0; j.carte(); await attendre(80); j.bouton("Non, je reste"); expect(await jusqua(() => j.dites.length === 4)).toBe(true);
    expect(j.dites).toEqual(["Tu veux revenir à la carte ?", "Réponse un.", "Réponse deux.", "Réponse trois."]);
    await attendre(120); j.dites.length = 0; j.carte(); await attendre(80); j.bouton("Non, je reste"); await attendre(200); expect(j.dites).toEqual(["Tu veux revenir à la carte ?"]);
  });
  withDom("une aide, une erreur, la présentation d'un exercice : la phrase coupée est redite, et les réponses qui la suivaient", async () => {
    const j = jouer({}, () => ({ pause: 60 }), true); lente(j.dites); await attendre(30); j.oreille(); expect(await jusqua(() => j.dites.at(-1) === "Réponse trois.")).toBe(true); await attendre(120);
    j.plume(); await attendre(5); j.dites.length = 0; j.carte(); await attendre(80); j.bouton("Non, je reste"); expect(await jusqua(() => j.dites.length === 4)).toBe(true); await attendre(120);
    expect(j.dites).toEqual(["Tu veux revenir à la carte ?", "Aide 1.", "Réponse un.", "Réponse trois."]); // (l'aide a écarté la deuxième)
    j.vue().answer(false, null, "Cherche encore."); await attendre(5); j.dites.length = 0; j.carte(); await attendre(80); j.bouton("Non, je reste"); await attendre(30); expect(j.dites).toEqual(["Tu veux revenir à la carte ?", "Cherche encore."]);
    // la présentation d'un exercice (la goutte, le volcan) : elle attend le bouton « Continuer »
    const el = document.createElement("div"), k = jouer({ intro: () => ({ text: "Voici Ploc, la goutte.", el }) } as Partial<Module>); lente(k.dites); await attendre(20);
    k.carte(); await attendre(80); k.bouton("Non, je reste"); await attendre(100); expect(k.dites).toEqual(["Voici Ploc, la goutte.", "Tu veux revenir à la carte ?", "Voici Ploc, la goutte."]);
    // dite jusqu'au bout, elle n'est pas redite ; puis la question vient quand l'enfant continue
    k.dites.length = 0; k.carte(); await attendre(80); k.bouton("Non, je reste"); await attendre(100); k.bouton("Continuer"); await attendre(80); expect(k.dites).toEqual(["Tu veux revenir à la carte ?", k.item().prompt]);
  }, 20000);
  withDom("une scène : sa consigne coupée est redite ; sinon, c'est à elle de reprendre", async () => {
    let reprises = 0, dire!: (t: string) => Promise<void>; const scene = { nom: "essai", el: document.createElement("div"), fin: new Promise<void>(() => {}), texte: "Regarde la scène.", indice: () => "Une aide.", reprendre: () => { reprises++; } };
    const j = jouer({ ouverture: (_c, d) => { dire = d; return scene; } }); lente(j.dites); await attendre(10); j.oreille(); await attendre(5); j.dites.length = 0;
    j.carte(); await attendre(80); j.bouton("Non, je reste"); await attendre(80); expect([j.dites, reprises]).toEqual([["Tu veux revenir à la carte ?", "Regarde la scène."], 0]);
    // la consigne est dite jusqu'au bout, puis la scène parle : la fenêtre la coupe, la scène reprend elle-même
    j.dites.length = 0; void dire("Le violon."); await attendre(5); j.carte(); await attendre(80); j.bouton("Non, je reste"); await attendre(80); expect([j.dites, reprises]).toEqual([["Le violon.", "Tu veux revenir à la carte ?"], 1]);
    // une aide a pris la place de la consigne : elle non plus n'est pas redite
    j.oreille(); await attendre(5); j.plume(); await attendre(5); j.dites.length = 0; j.carte(); await attendre(80); j.bouton("Non, je reste"); await attendre(80); expect([j.dites, reprises]).toEqual([["Tu veux revenir à la carte ?"], 2]);
  });
});

describe("un exercice où un instrument joue", () => {
  withDom("« Répondre après la question » : le délai de secours compte le temps des instruments", async () => {
    app.profile!.attendreConsigne = true; const vrai = globalThis.setTimeout, delais: number[] = [];
    (globalThis as { setTimeout: unknown }).setTimeout = ((f: () => void, ms?: number, ...r: unknown[]) => { delais.push(ms ?? 0); return vrai(f, ms, ...r); }) as never;
    try { jouer({}, () => ({ prompt: "Écoute. Quel instrument ?" })); await attendre(); const sans = Math.max(...delais.filter((d) => d < 60000)); delais.length = 0; jouer({}, () => ({ prompt: "Écoute. ♪violon♪ Et puis ? ♪harpe♪" })); await attendre(); expect(Math.max(...delais.filter((d) => d < 60000)) - sans).toBeGreaterThan(7500); }
    finally { globalThis.setTimeout = vrai; }
  });
  withDom("la dernière réussite : la grande fête attend que l'instrument ait fini de jouer", async () => {
    const j = jouer({ items: 1, feteDiscrete: () => true, success: () => "Oui ! ♪violon♪" }); await attendre(); lente(j.dites, 700);
    j.vue().answer(true, null); await attendre(350); expect(j.el.querySelectorAll(".fete, .party, [class*=fete]").length).toBe(0);
    expect(await jusqua(() => j.el.querySelectorAll(".fete, .party, [class*=fete]").length > 0)).toBe(true);
    expect(await jusqua(() => j.sorties.length > 0)).toBe(true);
    // la fenêtre s'ouvre pendant qu'il joue : la grande fête ne se joue pas derrière elle
    const k = jouer({ items: 1, feteDiscrete: () => true, success: () => "Oui ! ♪violon♪" }), fetes = () => k.el.querySelectorAll(".fete, .party, [class*=fete]").length; await attendre(); lente(k.dites, 400);
    k.vue().answer(true, null); await attendre(50); k.carte(); await attendre(900); expect([fetes(), k.sorties.length]).toEqual([0, 0]);
    k.bouton("Non, je reste"); expect(await jusqua(() => fetes() > 0)).toBe(true); expect(await jusqua(() => k.sorties.length > 0)).toBe(true);
  }, 30000);
});

describe("ce qui se relit après une erreur, et après une aide", () => {
  withDom("d'ordinaire, les deux ; « erreur » : pas après une aide ; « aide » : pas après une erreur", async () => {
    for (const [relire, erreur, aide] of [[undefined, true, true], ["erreur", true, false], ["aide", false, true]] as const) {
      const j = jouer({}, () => ({ pause: 20, ...(relire ? { relire } : {}) }), true), relu = async (faire: () => void) => { j.dites.length = 0; faire(); await attendre(700); return j.dites.includes("Réponse un."); };
      expect(await jusqua(() => j.dites.at(-1) === "Réponse trois.")).toBe(true);
      expect([relire, "erreur", await relu(() => j.vue().answer(false, null, "Non."))]).toEqual([relire, "erreur", erreur]);
      expect([relire, "aide", await relu(j.plume)]).toEqual([relire, "aide", aide]);
      // la deuxième erreur appelle l'aide elle-même : elle vient d'une erreur
      expect([relire, "deuxième erreur", await relu(() => j.vue().answer(false, null, "Non."))]).toEqual([relire, "deuxième erreur", relire === undefined]); expect(j.dites[0]).toBe("Aide 2.");
      // une aide que l'activité donne d'elle-même compte comme une aide demandée
      expect([relire, "aide de l'activité", await relu(() => j.vue().aide!(3))]).toEqual([relire, "aide de l'activité", aide]);
    }
  }, 30000);
});

describe("une histoire, des indices : la question est dans ce qui se lit", () => {
  withDom("d'ordinaire, un doigt posé arrête la lecture des réponses ; pas celle d'un récit ; une réponse l'arrête toujours", async () => {
    for (const recit of [undefined, true]) {
      const j = jouer({}, () => ({ pause: 20, ...(recit ? { recit } : {}) }), true), premiere = () => jusqua(() => j.dites.at(-1) === "Réponse un."); await attendre(30); lente(j.dites, 60);
      j.oreille(); expect(await premiere()).toBe(true); j.el.querySelector(".stage")!.dispatchEvent(new Event("pointerdown", { bubbles: true })); await attendre(400); expect([!!recit, j.dites.at(-1)]).toEqual([!!recit, recit ? "Réponse trois." : "Réponse un."]);
      j.oreille(); expect(await premiere()).toBe(true); j.dites.length = 0; j.vue().answer(true, null); await attendre(300); expect(j.dites.filter((t) => /^Réponse/.test(t))).toEqual([]);
    }
  }, 20000);
});

describe("l'exercice suivant", () => {
  const rng = { next: () => 0 }, faux = (sorte: boolean) => { let n = 0; return { generate: () => { n++; return n % 10 < 7 ? { sorte: "rare", key: `rare-${n % 3}` } : { sorte: "riche", key: `riche-${n}` }; }, ...(sorte ? { sorte: (it: { sorte: string }) => it.sorte } : {}) } as never; };
  const JOUR = 86400000;
  /** Deux exercices par jour, pendant deux cents jours : la part de la sorte qui n'en a que trois, et ce qui revient du lendemain. */
  const jours = (m: never, n = 200) => {
    const seen: Record<string, number> = {}; let rare = 0, hier = 0, veille = new Set<string>();
    for (let k = 0; k < n; k++) {
      const debut = Date.now(), ici = new Set<string>();
      for (let i = 0; i < 2; i++) { const it = freshItem(m, 1, { rng } as never, seen, 80, debut) as unknown as { sorte: string; key: string }; if (it.sorte === "rare") rare++; if (veille.has(it.key)) hier++; ici.add(it.key); }
      for (const x of Object.keys(seen)) seen[x] = Math.min(seen[x], debut) - JOUR; veille = ici;
    }
    return { rare: rare / (2 * n), hier };
  };
  test("la sorte se tire d'abord : celle qui a peu d'exercices différents garde sa part, au lieu de s'effacer ; mais rien ne revient du lendemain", () => {
    const avec = jours(faux(true)), sans = jours(faux(false)); expect(avec.rare).toBeGreaterThan(0.4); expect(sans.rare).toBeLessThan(0.1); expect([avec.hier, sans.hier]).toEqual([0, 0]);
  });
  test("quand toute la sorte a été vue pendant cette séance, une autre vient", () => {
    const m = { generate: () => ({ sorte: "a", key: "a" }), sorte: (it: { sorte: string }) => it.sorte }, seen: Record<string, number> = {}; let k = 0;
    const deux = { ...m, generate: () => (k++ % 2 ? { sorte: "b", key: "b" } : { sorte: "a", key: "a" }) }, l = [0, 1].map(() => (freshItem(deux as never, 1, { rng } as never, seen, 20, 0) as unknown as { key: string }).key);
    expect(l).toEqual(["a", "b"]);
  });
});

// Une partie par jour, pendant quarante-cinq jours (ou plus) : la part de chaque sorte d'exercice (prévue par le niveau, puis à partir de la
// treizième partie), combien d'exercices différents elle a, et combien reviennent du lendemain.
async function partieApresPartie(m: Module, n: number, regle: boolean, parcours?: string, PARTIES = 45) {
  const { makeRng } = await import("../src/core"), mod = Object.assign(Object.create(m), { sorte: regle ? m.sorte : undefined }) as Module, sorte = m.sorte ?? ((it: Item) => (it as { kind?: string }).kind ?? "");
  const p = { name: "Lou", vus: {}, skills: Object.fromEntries(m.skills.map((s) => [s, { n: 12, theta: 1, streak: 1, forms: [], nextReview: 0, firstSeen: 1, lastSeen: 1 }])), knownK: 40, readingK: 40, stairs: {}, ...(parcours ? { parcours } : {}) } as never;
  const c = (g: number) => ({ profile: p, rng: makeRng(g), known: new Set("aioulmrspt"), now: 1 }) as never, prevu: Record<string, number> = {}, differents: Record<string, Set<string>> = {}, vu: Record<string, number> = {}, APRES = 12; let tot = 0, hier = 0, veille = new Set<string>();
  for (let g = 1; g <= 1500; g++) { const it = m.generate(n, c(g)), s = sorte(it); prevu[s] = (prevu[s] ?? 0) + 1 / 1500; (differents[s] ??= new Set()).add(identityOf(m, it)); }
  for (let k = 0; k < PARTIES; k++) {
    const seen: Record<string, number> = {}, debut = Date.now(), retenir = memoireExercices(p, m.id, seen), x = c(k * 7919 + n), ici = new Set<string>();
    for (let i = 0; i < 5; i++) { const it = freshItem(mod, n, x, seen, 80, debut), s = sorte(it), cle = identityOf(m, it); if (veille.has(cle)) hier++; ici.add(cle); if (k >= APRES) { vu[s] = (vu[s] ?? 0) + 1; tot++; } }
    // (une date déjà en avance, laissée par un autre test, ne compte pas)
    retenir(); const v = (p as unknown as { vus: Record<string, Record<string, number>> }).vus[m.id]; for (const e of Object.keys(v)) v[e] = Math.min(v[e], debut) - 86400000; veille = ici;
  }
  return { hier, sortes: Object.entries(prevu).map(([sorte, part]) => ({ sorte, part, reste: (vu[sorte] ?? 0) / tot, differents: differents[sorte].size })) };
}
const RECENTES = ["calendrier", "cassetetes", "corps", "defis", "espace", "horloge", "metiers", "miroir", "orchestre"], ANCIENNES = ["chants", "dechets", "flotte", "goutte", "lis", "nenuphars", "theatre", "volcan"];
test("partie après partie, dans les activités de la livraison 6, chaque sorte d'exercice garde la place que son niveau lui donne", async () => {
  const { ACTIVITIES } = await import("../src/activities"); expect(ACTIVITIES.filter((m) => m.sorte).map((m) => m.id).sort()).toEqual([...RECENTES, ...ANCIENNES].sort());
  for (const m of ACTIVITIES.filter((m) => RECENTES.includes(m.id))) for (const [n, parcours] of [[m.maxLevel, undefined], [3, undefined], [1, "premiers"], [2, "premiers"]] as const) {
    const { hier, sortes } = await partieApresPartie(m, n, true, parcours);
    // (une sorte de trois exercices ou moins ne peut pas tenir sa part sans se répéter d'un jour à l'autre)
    for (const x of sortes) if (x.part >= 0.15 && x.differents > 4) expect([m.id, n, parcours, x.sorte, x.reste > x.part * 0.5]).toEqual([m.id, n, parcours, x.sorte, true]);
    expect([m.id, n, parcours, "revenus du lendemain", hier]).toEqual([m.id, n, parcours, "revenus du lendemain", 0]);
  }
}, 60000);
test("dans huit activités plus anciennes aussi, à chaque niveau : sans la règle, une sorte s'effaçait ; et rien ne revient du lendemain plus qu'avant", async () => {
  const { ACTIVITIES } = await import("../src/activities"), effacees: string[] = [];
  for (const m of ACTIVITIES.filter((m) => ANCIENNES.includes(m.id))) for (let n = 1; n <= m.maxLevel; n++) {
    const avec = await partieApresPartie(m, n, true, undefined, 120), sans = await partieApresPartie(m, n, false, undefined, 120);
    // (cinq exercices par jour, jamais les mêmes que la veille : une sorte qui n'en a que quatre peut en donner deux par jour, pas plus)
    const possible = (x: { part: number; differents: number }) => Math.min(x.part, x.differents / 10);
    for (const x of avec.sortes) if (x.part >= 0.15) expect([m.id, n, x.sorte, x.reste > possible(x) * 0.5]).toEqual([m.id, n, x.sorte, true]);
    for (const x of sans.sortes) if (x.part >= 0.3 && x.reste < possible(x) / 3) effacees.push(`${m.id} ${n} ${x.sorte}`);
    expect([m.id, n, avec.hier <= sans.hier]).toEqual([m.id, n, true]);
  }
  // ce que la règle répare : sans elle, ces sortes-là, et d'autres, disparaîtraient presque
  expect(effacees).toEqual(expect.arrayContaining(["nenuphars 2 manque", "goutte 6 geste", "dechets 6 moins", "theatre 5 cachee"]));
}, 120000);

test("l'astuce du parent : jamais un « ? » ou un « : » seul au début d'une ligne", () => {
  expect(insecables("<b>Astuce parent</b> : lequel est le plus lourd ? « La plume ! »")).toBe("<b>Astuce parent</b>\u00a0: lequel est le plus lourd\u00a0? «\u00a0La plume\u00a0!\u00a0»");
});

withDom("après ces tests, la vraie voix est remise : les fichiers suivants s'en servent", () => { expect([speech.say, speech.stop]).toEqual([vraieVoix.say, vraieVoix.stop]); });

// Tous les fichiers de tests tournent dans le même processus : un fichier qui garde l'écran simulé empêche les suivants de le prendre, et
// leurs tests d'écran sont sautés sans bruit (constaté le 29 décembre 2026 : soixante-trois tests sautés).
test("chaque fichier de tests rend l'écran simulé qu'il a pris", async () => {
  const { readdirSync, readFileSync } = await import("node:fs"), { join } = await import("node:path"); let n = 0;
  for (const f of readdirSync(import.meta.dir).filter((x) => x.endsWith(".test.ts"))) {
    const code = readFileSync(join(import.meta.dir, f), "utf8"); if (!code.includes("GlobalRegistrator" + ".register(")) continue;
    n++; expect([f, /afterAll\(\(\) => \w+\?\.unregister\(\)\)|await GlobalRegistrator\.unregister\(\)/.test(code)]).toEqual([f, true]);
  }
  expect(n).toBeGreaterThan(20);
});
