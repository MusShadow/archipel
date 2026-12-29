// Retours de l'essai (6 décembre), lot F : le théâtre de Pico animé. Chaque exercice du théâtre (sauf les visages) se
// joue sur une petite scène : le rideau s'ouvre, les personnages jouent la situation ; après la bonne réponse, la fin
// se joue (l'émotion, l'aide, le choix, la pensée…). Une erreur, l'oreille ou le premier indice rejouent la scène.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { planText } from "../src/voix";

const root = join(import.meta.dir, "..");
const index = JSON.parse(readFileSync(join(root, "public/voix", readdirSync(join(root, "public/voix")).find((x) => x.startsWith("index-"))!), "utf8"));
const withDom = (name: string, fn: () => void | Promise<void>, ms = 30000) =>
  test(name, async () => {
    GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
    try { await fn(); } finally { await GlobalRegistrator.unregister(); }
  }, ms);

const { createProfile } = await import("../src/app");
const { knownSet } = await import("../src/content");
const { makeRng } = await import("../src/core");
const { theatre } = await import("../src/activities/theatre");
const TS = await import("../src/activities/theatre_scene");
const { image } = await import("../src/design/dessins");

const ctx = (s: number) => {
  const p = createProfile({ name: "E", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 });
  return { profile: p, rng: makeRng(s), known: knownSet(5), now: Date.now() } as never;
};
type It = ReturnType<typeof theatre.generate> & { kind: string; jeu?: string; who: string; target: string; scene: string[]; line: string; choices: string[] };
// un exercice imposé par le nom de sa scène (le crochet des tests de bout en bout)
const impose = (jeu: string, s = 1): It => {
  (globalThis as { __archipelTest?: unknown }).__archipelTest = { theatre: [jeu] };
  try { return theatre.generate(3, ctx(s)) as It; } finally { delete (globalThis as { __archipelTest?: unknown }).__archipelTest; }
};
const role = (it: It) => ({ kind: it.kind, jeu: it.jeu, who: it.who as never, target: it.target, scene: it.scene });
const reduire = (oui: boolean) => {
  (globalThis as { matchMedia?: unknown }).matchMedia = (q: string) => ({ matches: oui && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
};
// « Réduire les animations » le temps d'un test seulement
const enReduit = async (fn: () => void | Promise<void>) => { reduire(true); try { await fn(); } finally { reduire(false); } };
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const JEUX = [...TS.PIECES_THEATRE.cause, ...TS.PIECES_THEATRE.aider, ...TS.PIECES_THEATRE.cachee, ...TS.PIECES_THEATRE.desir.map((w) => `gout-${w}`), "croyance", "contenu"];
const fin = (gs: { a: number }[]) => Math.max(0, ...gs.map((g) => g.a));

describe("chaque exercice du théâtre a sa scène", () => {
  test("toutes les situations : les onze « Comment se sent… ? », l'aide, l'émotion cachée, les goûts, « où va-t-il chercher ? », la boîte", () => {
    expect(TS.PIECES_THEATRE.cause.length).toBe(11);
    expect(TS.PIECES_THEATRE.aider.length).toBe(6);
    expect(TS.PIECES_THEATRE.cachee.length).toBe(13);
    expect(TS.PIECES_THEATRE.desir.length).toBe(7);
    for (const jeu of JEUX) {
      const it = impose(jeu);
      expect(it.jeu, jeu).toBe(jeu);
      expect(TS.spectacle(role(it)), jeu).not.toBeNull();
    }
    // et tout ce que le théâtre propose au hasard, à chaque niveau, a aussi sa scène (sauf les visages, qui sont la réponse)
    const vus = new Set<string>();
    for (let level = 1; level <= 5; level++) {
      const c = ctx(level * 7);
      for (let n = 0; n < 160; n++) {
        const it = theatre.generate(level, c) as It;
        if (it.kind === "visage" || it.kind === "nu") continue;
        vus.add(it.jeu ?? "?");
        expect(TS.spectacle(role(it)), `${it.kind} ${it.line}`).not.toBeNull();
      }
    }
    for (const jeu of JEUX) expect(vus.has(jeu), jeu).toBe(true);
  });

  test("chaque pièce a ses images (rien ne manque), et ses gestes ne parlent que de pièces qui existent", () => {
    const href = /href="([^"?]+)/g;
    for (const jeu of JEUX) for (const s of [1, 2, 3, 4]) {
      const it = impose(jeu, s);
      const sp = TS.spectacle(role(it))!;
      const noms = new Set(["heros", "rideau-g", "rideau-d", "cadre", "fond"]);
      expect(image(`theatre/fond-${sp.fond}`), jeu).toBeTruthy();
      expect(image(`figurines/${sp.heros.who}-${sp.heros.debut}`), `${jeu} : ${sp.heros.who}-${sp.heros.debut}`).toBeTruthy();
      if (sp.heros.fin) expect(image(`figurines/${sp.heros.who}-${sp.heros.fin}`), jeu).toBeTruthy();
      for (const p of sp.pieces) {
        if (p === "heros") continue;
        noms.add(p.nom);
        expect(p.svg && p.svg.length > 20, `${jeu} : ${p.nom}`).toBe(true);
        // un accessoire que l'imagier n'a pas serait vide ou écrit en lettres (sauf le « ? » de la boîte)
        expect(p.nom === "question" || !p.svg!.includes("<text"), `${jeu} : « ${p.nom} » n'a pas d'image`).toBe(true);
        for (const m of p.svg!.matchAll(href)) expect(existsSync(join(root, "public", m[1])), `${jeu} : ${m[1]}`).toBe(true);
      }
      for (const g of [...sp.gestes, ...(sp.apres ?? [])]) expect(noms.has(g.p), `${jeu} : geste de « ${g.p} »`).toBe(true);
    }
  });

  test("chacun est bien sur la scène ; dans l'émotion cachée, on regarde ce que l'histoire raconte, la voiture s'en va, le gâteau est mangé", () => {
    const scene = (jeu: string) => TS.spectacle(role(impose(jeu)))!;
    for (const jeu of JEUX) { const x = scene(jeu).heros.x; expect(x >= 40 && x <= 240, `${jeu} : le héros est en ${x}`).toBe(true); }
    type S = ReturnType<typeof scene>;
    const piece = (s: S, nom: string) => s.pieces.find((p) => p !== "heros" && p.nom === nom) as { svg?: string; pivot?: [number, number] };
    const fin = (s: S, nom: string, cle: "x" | "o") => s.gestes.filter((g) => g.p === nom && g.vers[cle] !== undefined).at(-1)?.vers[cle];
    // Kiki, Mona et Plume sont dessinées de profil, tournées vers la droite : « scale(-1 1) » les tourne vers la gauche
    const versLaGauche = (s: S, nom: string) => /^<g transform="translate\([\d.]+ 0\) scale\(-1 1\)">/.test(piece(s, nom).svg!);
    const maman = scene("cache-maman"); expect([maman.heros.flip, fin(maman, "voiture", "x")! < -100]).toEqual([true, true]);
    const bebe = scene("cache-bebe"); expect([versLaGauche(bebe, "mona"), fin(bebe, "mona", "x"), fin(bebe, "basile", "x")]).toEqual([true, 0, 0]);
    expect(versLaGauche(scene("cache-toboggan"), "mona")).toBe(true); expect(versLaGauche(scene("cache-tour"), "kiki")).toBe(false);
    const gateau = scene("cache-gateau"); expect([fin(gateau, "gateau", "o"), fin(gateau, "rico", "x")! > 60]).toEqual([0, true]);
    const fete = scene("cache-anniversaire"); expect([fin(fete, "pico", "x"), fin(fete, "mona", "x")]).toEqual([0, 0]);
  });

  test("la durée : la situation tient pendant que Plume la raconte ; la fin, pendant qu'elle félicite (4 s au plus, attendues)", () => {
    for (const jeu of JEUX) {
      const sp = TS.spectacle(role(impose(jeu)))!;
      // le rideau s'ouvre en 0,7 s ; « où va-t-il chercher ? » et la boîte surprise sont de petites histoires en trois temps
      expect(fin(sp.gestes), jeu).toBeLessThanOrEqual(jeu === "croyance" ? 10000 : jeu === "contenu" ? 8000 : 4000);
      // la fin : ses gestes, puis l'émotion et son petit geste (1 s au plus) ; l'exercice suivant attend 4 s au plus
      const geste = sp.heros.fin && sp.heros.fin !== sp.heros.debut && sp.heros.fin !== "neutre" ? fin(TS.reaction(sp.heros.fin as never, { x: 0, y: 0, r: 0, s: 1, o: 1 })) : 0;
      expect(Math.max(fin(sp.apres ?? []), (sp.heros.finA ?? 0) + geste), jeu).toBeLessThanOrEqual(3600);
    }
  });

  test("le visage : neutre pendant « Comment se sent… ? », souriant quand l'émotion est cachée, ému quand il faut l'aider", () => {
    for (const jeu of TS.PIECES_THEATRE.cause) { const it = impose(jeu); const sp = TS.spectacle(role(it))!; expect(sp.heros.debut).toBe("neutre"); expect(sp.heros.fin).toBe(it.target as never); }
    for (const jeu of TS.PIECES_THEATRE.cachee) { const it = impose(jeu); const sp = TS.spectacle(role(it))!; expect(sp.heros.debut).toBe("joie"); expect(sp.heros.fin).toBe(it.target as never); }
    for (const jeu of TS.PIECES_THEATRE.aider) { const sp = TS.spectacle(role(impose(jeu)))!; expect(sp.heros.debut).not.toBe("neutre"); expect(sp.heros.fin).toBe("joie"); expect(sp.apres!.length).toBeGreaterThan(0); }
    for (const jeu of ["croyance", "contenu"]) { const sp = TS.spectacle(role(impose(jeu)))!; expect(sp.heros.fin).toBeUndefined(); expect(sp.apres!.length).toBeGreaterThan(0); }
  });
});

describe("la scène dans l'exercice", () => {
  const vue = () => {
    const stage = document.createElement("div");
    document.body.appendChild(stage);
    const reponses: { ok: boolean; retry?: string }[] = [];
    return { stage, reponses, view: { stage, rng: makeRng(3), hintStep: () => 0, say: () => Promise.resolve(), answer: (ok: boolean, _b: unknown, retry?: string) => { reponses.push({ ok, retry }); } } as never };
  };
  // où est le rideau de gauche : à sa place (fermé), ou parti dans la coulisse (ouvert : 132 unités plus à gauche)
  const rideau = (el: Element) => Number(/translate\(([-\d.]+)/.exec(el.querySelector('[data-p="rideau-g"]')!.getAttribute("transform")!)![1]);
  const [bx, , bl] = image("theatre/rideau-g")!.boite;
  const FERME = (bx + bl / 2) / TS.TH.k, OUVERT = FERME - 132;

  withDom("le rideau s'ouvre, la scène se joue ; la bonne réponse montre l'émotion sur la scène", async () => {
    reduire(false);
    const it = impose("glace");
    const { stage, view, reponses } = vue();
    theatre.render(it as never, view);
    const sc = stage.querySelector(".tjeu .tscene")!;
    expect(sc).toBeTruthy();
    expect(sc.querySelector("svg")!.getAttribute("role")).toBe("img");
    expect(sc.querySelector("svg")!.getAttribute("aria-label")).toBe(it.line);
    expect(rideau(sc)).toBeCloseTo(FERME, 1); // fermé
    await attendre(1200);
    expect(rideau(sc)).toBeCloseTo(OUVERT, 1); // ouvert
    expect(sc.classList.contains("revele")).toBe(false);
    let finie = false;
    (view as { finJouee?: (p: Promise<unknown>) => void }).finJouee = (p) => { void p.then(() => { finie = true; }); };
    (stage.querySelector(`[data-t="${it.target}"]`) as HTMLElement).click();
    expect(reponses).toEqual([{ ok: true, retry: undefined }]);
    expect(sc.classList.contains("revele")).toBe(true);
    // la description dit aussi la fin ; l'exercice suivant attend que le petit geste soit joué
    expect(sc.querySelector("svg")!.getAttribute("aria-label")).toBe(`${it.line} ${theatre.success!(it as never)}`);
    expect(finie).toBe(false);
    await attendre(1300);
    expect(finie).toBe(true);
    // la fête reste discrète : elle ne passe pas devant la scène
    expect(theatre.feteDiscrete!(it as never)).toBe(true);
  });

  withDom("la première erreur rejoue la scène (sans le rideau) pendant que Plume redit l'histoire ; l'oreille et le premier indice aussi", async () => {
    reduire(false);
    const it = impose("chien");
    const { stage, view, reponses } = vue();
    theatre.render(it as never, view);
    const sc = stage.querySelector(".tscene")!;
    let svg = sc.querySelector("svg");
    const faux = it.choices.find((c) => c !== it.target)!;
    (stage.querySelector(`[data-t="${faux}"]`) as HTMLElement).click();
    expect(reponses[0].ok).toBe(false);
    expect(reponses[0].retry).toBe(it.prompt); // l'histoire et la question, comme avec l'oreille
    expect(sc.querySelector("svg")).not.toBe(svg); // une nouvelle représentation…
    expect(rideau(sc)).toBeCloseTo(OUVERT, 1); // …le rideau déjà ouvert
    svg = sc.querySelector("svg");
    // la deuxième erreur ne la rejoue pas (Plume donne alors un indice)
    const faux2 = it.choices.filter((c) => c !== it.target)[1] ?? faux;
    (stage.querySelector(`[data-t="${faux2}"]`) as HTMLElement).click();
    expect(sc.querySelector("svg")).toBe(svg);
    // toucher la scène la rejoue avec le rideau, mais pas deux fois coup sur coup
    await attendre(950);
    (sc as HTMLElement).click();
    expect(sc.querySelector("svg")).not.toBe(svg);
    svg = sc.querySelector("svg");
    (sc as HTMLElement).click();
    expect(sc.querySelector("svg")).toBe(svg);
    sc.dispatchEvent(new CustomEvent("relire")); // l'oreille (host.ts)
    expect(sc.querySelector("svg")).not.toBe(svg);
    svg = sc.querySelector("svg");
    expect(theatre.hint(it as never, 1, view)).toBe(it.prompt);
    expect(sc.querySelector("svg")).not.toBe(svg);
    // Pico est sur la scène : l'hôte, en bas, s'efface
    expect(sc.hasAttribute("data-sans-hote")).toBe(true);
  });

  withDom("Réduire les animations : la scène montre tout de suite sa dernière image, et la fin se pose d'un coup", () => enReduit(async () => {
    for (const jeu of ["glace", "aide-doudou", "croyance", "contenu"]) {
      const it = impose(jeu);
      const { stage, view } = vue();
      theatre.render(it as never, view);
      const sc = stage.querySelector(".tscene")!;
      expect(rideau(sc), jeu).toBeCloseTo(OUVERT, 1);
      (stage.querySelector(`[data-t="${it.target}"]`) as HTMLElement).click();
      if (jeu === "glace" || jeu === "aide-doudou") expect(sc.classList.contains("revele"), jeu).toBe(true);
      if (jeu === "contenu") expect(sc.querySelector('[data-p="croit"]')!.getAttribute("opacity")).toBe("1");
      if (jeu === "croyance") expect(sc.querySelector('[data-p="pense"]')!.getAttribute("opacity")).toBe("1");
      stage.remove();
    }
  }));

  withDom("sans Pico sur la scène, l'hôte reste là ; les visages gardent leur carte", () => enReduit(async () => {
    const { stage, view } = vue();
    theatre.render(impose("glace") as never, view);
    expect(stage.querySelector(".tscene")!.hasAttribute("data-sans-hote")).toBe(false);
    const v = vue();
    const visage = theatre.generate(1, ctx(9)) as It;
    expect(visage.kind).toBe("visage");
    theatre.render(visage as never, v.view);
    expect(v.stage.querySelector(".tscene")).toBeNull();
    expect(theatre.feteDiscrete!(visage as never)).toBe(false);
    // une situation sans scène (une peinture manquerait) garde la fête habituelle
    expect(theatre.feteDiscrete!(impose("chien") as never)).toBe(false);
  }));
});

describe("la voix et l'allure", () => {
  test("la phrase d'erreur redit l'histoire et la question : sa voix est enregistrée, pour chaque situation", () => {
    for (const jeu of [...TS.PIECES_THEATRE.cause, ...TS.PIECES_THEATRE.cachee]) {
      const it = impose(jeu) as It & { prompt: string };
      expect(planText(it.prompt, index, null), jeu).not.toBeNull();
    }
  });
  test("les réponses à côté de la scène sur l'iPad en largeur ; rien ne bouge avec « Réduire les animations »", () => {
    expect(TS.THEATRE_SCENE_CSS).toContain("@media (min-aspect-ratio:5/4) and (min-height:600px)");
    expect(TS.THEATRE_SCENE_CSS).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*transition:none/);
    expect(TS.THEATRE_SCENE_CSS).toContain(".t-pluie-g{animation:none}");
  });
});
