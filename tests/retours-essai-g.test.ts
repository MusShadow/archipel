import { afterAll, describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Retours de l'essai sur l'iPad (décembre 2026), lot G : dans le volcan, « on ne peut pas cliquer sur la glace » (la
// glace, posée au bord du cratère, entre le nuage de cendres et le cratère) ; et « le » parfois prononcé « l »
// (« Touche-le. » s'entendait « Túchela »). Le parcours tests/e2e/intrus.py touche l'intrus au doigt, comme sur l'iPad.
// Les tests d'affichage demandent un DOM simulé (happy-dom) : sautés sans lui.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const root = join(import.meta.dir, "..");
const volcanMod = await import("../src/activities/volcan");
const { volcan, INTRUS } = volcanMod;
const { createProfile } = await import("../src/app");
const { knownSet } = await import("../src/content");
const { makeRng } = await import("../src/core");

// en portrait, la scène du volcan fait au plus 96 % de 834 px de large, bordure de 2 px comprise : mesuré dans Chrome,
// 2,834 px par unité du repère (280 de large) ; on compte 2,83
const PX = 2.83;
const ctxV = (g: number) => ({ profile: createProfile({ name: "Lou", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 }), rng: makeRng(g), known: knownSet(5), now: Date.now() }) as never;
/** Une question de l'intrus, avec cet intrus (le crochet des tests de bout en bout l'impose). */
function question(id: string): any {
  const T = ((globalThis as any).__archipelTest = { intrus: [id] });
  const it = volcan.generate(1, ctxV(7));
  delete (globalThis as any).__archipelTest;
  expect(T.intrus).toEqual([]);
  return it;
}
const vue = (stage: HTMLElement, reponses: boolean[]) => ({ stage, rng: makeRng(1), say: async () => {}, answer: (ok: boolean) => { reponses.push(ok); }, hintStep: () => 0 }) as never;
/** Un événement de doigt (pointerId : quel doigt ; t : son heure, sinon maintenant). */
function doigt(el: Element, type: string, o: { id?: number; t?: number; primaire?: boolean } = {}) {
  const e = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: o.id ?? 7, isPrimary: o.primaire ?? true, pointerType: "touch", button: 0, clientX: 10, clientY: 10 });
  if (o.t !== undefined) Object.defineProperty(e, "timeStamp", { value: o.t });
  el.dispatchEvent(e);
  return e;
}

describe("le volcan : l'intrus se touche au doigt (la glace, au bord du cratère)", () => {
  test("sa zone de toucher couvre le dessin et la marge d'un doigt tout autour (4 mm et plus sur l'iPad, en portrait aussi)", () => {
    const { zoneIntrus, MARGE_DOIGT } = volcanMod as any;
    expect(MARGE_DOIGT * PX).toBeGreaterThanOrEqual(21); // 21 points : environ 4 mm sur l'iPad Pro 11
    for (const x of INTRUS) {
      const z = zoneIntrus(x);
      // le dessin (x.t de côté, centré sur l'intrus), et la marge d'un doigt de chaque côté
      expect({ id: x.id, gauche: z.x <= x.x - x.t / 2 - MARGE_DOIGT, haut: z.y <= x.y - x.t / 2 - MARGE_DOIGT,
        droite: z.x + z.l >= x.x + x.t / 2 + MARGE_DOIGT, bas: z.y + z.h >= x.y + x.t / 2 + MARGE_DOIGT })
        .toEqual({ id: x.id, gauche: true, haut: true, droite: true, bas: true });
      expect(Math.min(z.l, z.h) * PX).toBeGreaterThanOrEqual(78);
    }
  });

  withDom("l'intrus est un bouton qui ne contient que sa zone, comme les parties du volcan ; son dessin est à part, dessous", () => {
    for (const id of ["glace", "chocolat"]) {
      const it = question(id);
      expect(it.kind).toBe("intrus");
      const stage = document.createElement("div"); document.body.appendChild(stage);
      volcan.render(it, vue(stage, []));
      const svg = stage.querySelector(".vv svg")!;
      const zone = svg.querySelector('[data-t="intrus"]')!;
      expect(zone.getAttribute("role")).toBe("button");
      expect(zone.getAttribute("tabindex")).toBe("0");
      expect(zone.getAttribute("aria-label")).toBe(id === "glace" ? "La glace" : "Le chocolat");
      // dans le bouton : rien que sa zone (pas d'image) ; le dessin, lui, ne prend pas le doigt et n'est pas lu par VoiceOver
      expect(Array.from(zone.children).map((c) => `${c.tagName.toLowerCase()}.${c.getAttribute("class")}`)).toEqual(["rect.hit"]);
      const dessin = svg.querySelector(".vintrus")!;
      expect(dessin.getAttribute("aria-hidden")).toBe("true");
      expect(dessin.querySelectorAll("image").length).toBe(1);
      // par-dessus tout : la dernière des zones, après les cinq parties du volcan et après le dessin
      const zones = Array.from(svg.querySelectorAll("[data-t]"));
      expect(zones.length).toBe(6);
      expect(zones[zones.length - 1]).toBe(zone);
      expect(dessin.compareDocumentPosition(zone) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      stage.remove();
    }
  });

  withDom("au doigt : l'appui puis le doigt levé répondent, sans attendre le clic ; le clic qui suit ne compte pas deux fois", () => {
    const it = question("glace");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const zone = stage.querySelector('.vv [data-t="intrus"] rect.hit')!;
    doigt(zone, "pointerdown");
    expect(reponses).toEqual([]); // pas encore : le doigt est posé
    doigt(zone, "pointerup");
    expect(reponses).toEqual([true]);
    zone.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(reponses).toEqual([true]);
    stage.remove();
  });

  withDom("un doigt levé dont l'appui n'est pas arrivé (« Répondre après la question ») ne répond pas, ni son clic", () => {
    const it = question("glace");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const zone = stage.querySelector('.vv [data-t="intrus"] rect.hit')!;
    doigt(zone, "pointerup");
    zone.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(reponses).toEqual([]);
    stage.remove();
  });

  withDom("un autre doigt posé ailleurs (la main qui tient l'iPad) n'empêche pas de répondre", () => {
    const it = question("glace");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const svg = stage.querySelector(".vv svg")!, zone = svg.querySelector('[data-t="intrus"] rect.hit')!;
    doigt(svg, "pointerdown", { id: 1 }); // un doigt sur le ciel, qui reste posé
    doigt(zone, "pointerdown", { id: 2, primaire: false });
    doigt(zone, "pointerup", { id: 2, primaire: false });
    expect(reponses).toEqual([true]);
    stage.remove();
  });

  withDom("un doigt resté posé plus de 2,5 s (une main qui repose sur l'écran) ne répond pas", () => {
    const it = question("glace");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const zone = stage.querySelector('.vv [data-t="intrus"] rect.hit')!;
    const t0 = performance.now();
    doigt(zone, "pointerdown", { t: t0 });
    doigt(zone, "pointerup", { t: t0 + 3000 });
    expect(reponses).toEqual([]);
    doigt(zone, "pointerdown", { t: t0 + 4000 });
    doigt(zone, "pointerup", { t: t0 + 4600 }); // un appui un peu long, lui, répond
    expect(reponses).toEqual([true]);
    stage.remove();
  });

  withDom("le clic qui suit un doigt ne compte pas une deuxième fois, même traité en retard (appareil occupé)", () => {
    const it = question("glace");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const cratere = stage.querySelector('.vv [data-t="cratere"] rect.hit')!;
    const t0 = performance.now();
    doigt(cratere, "pointerdown", { t: t0 });
    doigt(cratere, "pointerup", { t: t0 + 80 });
    expect(reponses).toEqual([false]); // une mauvaise réponse, une seule explication
    // le clic du même doigt, traité 2 s plus tard : il date toujours de juste après le doigt levé
    const maintenant = performance.now.bind(performance);
    performance.now = () => maintenant() + 2000;
    try {
      const clic = new MouseEvent("click", { bubbles: true });
      Object.defineProperty(clic, "timeStamp", { value: t0 + 120 });
      cratere.dispatchEvent(clic);
    } finally { performance.now = maintenant; }
    expect(reponses).toEqual([false]);
    stage.remove();
  });

  withDom("au clavier : Entrée sur l'intrus le trouve ; sur une partie du volcan, non", () => {
    const entree = (el: Element) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const it = question("glace");
    let stage = document.createElement("div"); document.body.appendChild(stage);
    let reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    entree(stage.querySelector('.vv [data-t="cratere"]')!);
    entree(stage.querySelector('.vv [data-t="intrus"]')!);
    expect(reponses).toEqual([false, true]);
    stage.remove();
  });
});

describe("la voix : « le » après un verbe (touche-le, trouve-le, fais-le…)", () => {
  const pron = JSON.parse(readFileSync(join(root, "voix/prononciation.json"), "utf8"));
  // (les remplacements sont écrits pour Python : « \\1 » ; en JavaScript, « $1 »)
  const fix = (s: string) => { for (const [a, b] of pron.corrections) s = s.replace(new RegExp(a, "gi"), b.replace(/\\(\d)/g, "$$$1")); return s; };
  const avale = /\S-le\b/i;

  test("écrit « -leu » pour la voix, qui l'avalait parfois (« Touche-le. » s'entendait « Túchela »)", () => {
    expect(fix("Qu'est-ce qui monte tout gris dans le ciel ? Touche-le.")).toBe("Qu'est-ce qui monte tout gris dans le ciel ? Touche-leu.");
    expect(fix("Oh ! Quelque chose n'a rien à faire dans ce volcan. Trouve-le, et touche-le !")).toContain("Trouve-leu, et touche-leu !");
    expect(fix("Fais-le monter : glisse ton doigt.")).toContain("Fais-leu monter");
    // « les », « la » et « le » seul ne changent pas
    expect(fix("Compte-les. Touche-la. Touche le soleil. Le cratère.")).toBe("Compte-les. Touche-la. Touche le soleil. Le cratère.");
    // tout ce que dit Plume (l'inventaire de la voix) : plus aucun « -le » envoyé à la voix
    const inventaire: { text: string }[] = JSON.parse(readFileSync(join(root, "voix/inventaire.json"), "utf8"));
    const restent = inventaire.map((x) => fix(x.text)).filter((t) => avale.test(t));
    expect(restent).toEqual([]);
  });

  // Cette écriture est celle de Supertonic. La voix de Google lit « Touche-le. » tel quel, et le dit en entier : le contrôle l'entend (docs/voix-google.md).
  test("dans le pack de voix, « le » s'entend (le volcan, la goutte, l'atelier)", () => {
    const pack: Record<string, { say: string; per: number }> = JSON.parse(readFileSync(join(root, "voix/pack.json"), "utf8"));
    const voix: string = JSON.parse(readFileSync(join(root, "public/voix", readdirSync(join(root, "public/voix")).find((f) => /^index-.*\.json$/.test(f))!), "utf8")).voix;
    const [touche, trouve] = [pack["touche-le|."], pack["trouve-le et touche-le|."]];
    if (voix.startsWith("Supertonic")) {
      expect(Object.entries(pack).filter(([, m]) => avale.test(m.say)).map(([k]) => k)).toEqual([]);
      expect([touche.say, trouve.say]).toEqual(["Touche-leu.", "Trouve-leu, et touche-leu !"]);
    } else {
      expect([touche.say, trouve.say]).toEqual(["Touche-le.", "Trouve-le, et touche-le !"]);
      expect(Object.entries(pack).filter(([, m]) => avale.test(m.say) && m.per > 0.2).map(([k]) => k)).toEqual([]);
    }
  });
});
