import { afterAll, describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Col } from "../src/activities/atelierdrapeaux";

// Validation finale de la livraison 6 (retour du propriétaire, 29 décembre) : « Il ne reste que la bande de droite… »
// n'avait pas de voix enregistrée. Les aides de l'atelier parlent de la première bande qui n'est pas encore bonne : on
// joue donc chaque drapeau, bande après bande, avec le vrai écran, et on écoute tout ce que Plume peut dire.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());

const { atelierdrapeaux, STRIPED, voiceLines } = await import("../src/activities/atelierdrapeaux");
const { createProfile } = await import("../src/app");
const { makeRng } = await import("../src/core");
const { FLAG_BY_CODE } = await import("../src/flags");
const { planText } = await import("../src/voix");
const index = (() => {
  const dir = join(import.meta.dir, "..", "public/voix");
  return JSON.parse(readFileSync(join(dir, readdirSync(dir).find((x) => x.startsWith("index-") && x.endsWith(".json"))!), "utf8"));
})();
const lignes = new Set(voiceLines().map((x) => x.text));
const profil = () => createProfile({ name: "Lou", ageMonths: 50, color: "#FFC145", readingK: 0, countTo: 10, flags: 0 });

interface Partie { stage: HTMLElement; dit: string[]; reponses: { ok: boolean; retry?: string }[]; view: never }
function jouer(item: unknown): Partie {
  const stage = document.createElement("div"), dit: string[] = [], reponses: { ok: boolean; retry?: string }[] = [];
  document.body.replaceChildren(stage);
  const view = { stage, rng: makeRng(1), hintStep: () => 0, say: (t: string) => { dit.push(t); return Promise.resolve(); }, answer: (ok: boolean, _e?: Element | null, retry?: string) => { reponses.push({ ok, retry }); if (retry) dit.push(retry); } } as never;
  atelierdrapeaux.render(item as never, view);
  return { stage, dit, reponses, view };
}
const toucher = (p: Partie, sel: string) => p.stage.querySelector(sel)!.dispatchEvent(new window.Event("click", { bubbles: true }) as never);
const colorier = (p: Partie, k: number, c: Col) => { toucher(p, `.swatch[data-c="${c}"]`); toucher(p, `.flagpaint rect[data-b="${k}"]`); };
/** Un coloriage tel que l'activité le propose (niveaux 1 et 2 avec le modèle, 3 et 4 de mémoire). */
const coloriage = (s: (typeof STRIPED)[number], kind: "modele" | "memoire") => {
  for (let g = 0; g < 4000; g++) {
    const it = atelierdrapeaux.generate(kind === "modele" ? s.lvl : 3, { profile: profil(), rng: makeRng(g), known: new Set(), now: 0 } as never) as never as { kind: string; code: string; prompt: string };
    if (it.kind === kind && it.code === s.code) return it;
  }
  throw new Error(`jamais tiré : ${s.code} ${kind}`);
};
const CAS = STRIPED.flatMap((s) => (s.lvl <= 2 ? (["modele", "memoire"] as const) : (["memoire"] as const)).map((kind) => ({ s, kind })));

describe("l'atelier des drapeaux : la voix", () => {
  test("chaque drapeau, colorié bande après bande, avec les aides de Plume à chaque moment : tout est dans la liste et a sa voix", () => {
    const absentes = new Set<string>(), muettes = new Set<string>();
    const noter = (t: string | null | undefined) => { if (!t) return; if (!lignes.has(t)) absentes.add(t); if (!planText(t, index)) muettes.add(t); };
    for (const { s, kind } of CAS) {
      const it = coloriage(s, kind);
      noter(it.prompt); noter(atelierdrapeaux.success!(it as never));
      noter(atelierdrapeaux.intro!(it as never, {} as never)?.text);
      for (let k = 0; k < s.bands.length; k++) for (const step of [2, 3, 4]) {
        const p = jouer(it);
        toucher(p, '.flagpaint rect[data-b="0"]'); // sans couleur : « Choisis d'abord une couleur »
        for (let j = 0; j < k; j++) colorier(p, j, s.bands[j]);
        const aide = atelierdrapeaux.hint(it as never, step, p.view);
        noter(aide);
        // l'aide parle bien de la bande qui reste
        if (step > 2 || kind === "modele") expect(aide.toLowerCase()).toContain(s.bands.length === 3 && k === 1 ? "bande du milieu" : (s.dir === "v" ? ["gauche", "milieu", "droite"] : ["haut", "milieu", "bas"])[s.bands.length === 2 && k === 1 ? 2 : k]);
        if (step === 4) { colorier(p, k, s.bands[k]); expect({ c: s.code, k, r: p.reponses }).toEqual({ c: s.code, k, r: [{ ok: true, retry: undefined }] }); }
        p.dit.forEach(noter);
      }
      // des bandes fausses : une seule, puis toutes
      const autre = (["bleu", "vert", "noir", "orange", "jaune", "rouge", "blanc"] as Col[]).filter((c) => (it as never as { palette: Col[] }).palette.includes(c));
      for (const fausses of [1, s.bands.length]) {
        const p = jouer(it);
        s.bands.forEach((b, j) => colorier(p, j, j < fausses ? autre.find((c) => c !== b)! : b));
        expect(p.reponses).toHaveLength(1); expect(p.reponses[0].ok).toBe(false);
        p.dit.forEach(noter);
      }
    }
    expect([...absentes]).toEqual([]);
    expect([...muettes]).toEqual([]);
  });

  test("les vrais et les faux drapeaux (niveau 4) : toutes les explications sont dans la liste et ont leur voix", () => {
    const absentes = new Set<string>(), muettes = new Set<string>();
    const noter = (t: string | undefined) => { if (!t) return; if (!lignes.has(t)) absentes.add(t); if (!planText(t, index)) muettes.add(t); };
    let n = 0;
    for (let g = 0; g < 3000; g++) {
      const it = atelierdrapeaux.generate(4, { profile: profil(), rng: makeRng(g), known: new Set(), now: 0 } as never) as never as { kind: string; prompt: string; choices: string[]; target: string };
      if (it.kind !== "intrus") continue;
      n++;
      noter(it.prompt); noter(atelierdrapeaux.success!(it as never));
      const p = jouer(it);
      for (const step of [2, 3, 4]) noter(atelierdrapeaux.hint(it as never, step, p.view));
      const q = jouer(it);
      for (const c of it.choices) toucher(q, `[data-t="${c}"]`);
      expect(q.reponses.filter((r) => r.ok)).toHaveLength(1);
      q.dit.forEach(noter);
    }
    expect(n).toBeGreaterThan(1000);
    expect([...absentes]).toEqual([]);
    expect([...muettes]).toEqual([]);
  });

  test("toute la liste a sa voix enregistrée", () => {
    expect([...lignes].filter((t) => !planText(t, index))).toEqual([]);
    expect(lignes.size).toBeGreaterThan(200);
  });

  test("les phrases sont en bon français : « la bande est blanche », « touche l'orange »", () => {
    for (const t of lignes) {
      expect(t).not.toMatch(/bande [a-zé ]+ est (bleu|blanc|vert|noir)\b/);
      expect(t).not.toMatch(/touche le orange/);
    }
    expect(lignes.has("La bande du milieu est blanche.")).toBe(true);
    expect(lignes.has("Il ne reste que la bande de droite : touche l'orange qui brille, puis la bande.")).toBe(true);
  });

  test("un intrus qui est le vrai drapeau d'un autre pays est nommé : le vert de l'Italie à la place du bleu de la France", () => {
    expect(lignes.has(`Celui-là, c'est le drapeau ${FLAG_BY_CODE.IT.of} ! Il ressemble beaucoup, mais une couleur change.`)).toBe(true);
    expect(lignes.has(`Celui-là, c'est le drapeau ${FLAG_BY_CODE.ID.of} ! Il ressemble beaucoup, mais à l'envers.`)).toBe(true);
  });
});
