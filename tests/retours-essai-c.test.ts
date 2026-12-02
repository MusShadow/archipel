import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Retours de l'essai sur l'iPad (novembre 2026), lot C : dans le théâtre de Pico, les émotions ne sont plus des visages
// dans un carré, mais le personnage en entier, et l'émotion dans tout le corps (scripts/illustration/figurines.py).
const root = join(import.meta.dir, "..");
const { ELEMENTS } = await import("../src/illustrations");
const { theatre, figurine, voiceLines, _theatreData, VISAGES_PICO } = await import("../src/activities/theatre");
const { makeRng } = await import("../src/core");
const { planText } = await import("../src/voix");
const { STYLES_L3 } = await import("../src/screens/styles3");
const PERSOS = ["pico", "basile", "mona", "rico", "kiki", "octave", "plume"] as const;
const EMOTIONS = ["joie", "triste", "colere", "peur", "surprise", "decu"] as const;
const ctx = (s: number) => ({ rng: makeRng(s), profile: {} as never, known: new Set(), now: 0 }) as never;
const view = (choix: string[] = []) => ({ stage: { querySelectorAll: () => choix.map((t) => ({ dataset: { t }, style: {} })) } }) as never;

describe("le théâtre de Pico : des personnages en entier", () => {
  test("chaque personnage a ses six figurines, dans le même cadre, publiées", () => {
    for (const nom of PERSOS) for (const e of EMOTIONS) {
      const im = ELEMENTS[figurine(nom, e)];
      expect(im).toBeDefined();
      expect(im.cadre).toEqual([220, 270]);
      expect(existsSync(join(root, "public/illustrations", im.fichier))).toBe(true);
    }
  });

  test("les cartes montrent la figurine du personnage de la scène, dans une carte aux proportions de son cadre", () => {
    // la carte (232 × 282, marge de 6) laisse à la figurine 220 × 270 : son cadre, sans l'écraser
    const m = STYLES_L3.match(/\.pickcard\.figcard\{width:max\(\d+px,calc\(var\(--u\) \* (\d+)\)\);height:max\(\d+px,calc\(var\(--u\) \* (\d+)\)\);padding:max\(\d+px,calc\(var\(--u\) \* (\d+)\)\)/)!;
    const [l, h, marge] = [Number(m[1]), Number(m[2]), Number(m[3])];
    expect(h).toBeGreaterThan(l);
    expect(Math.abs((h - 2 * marge) / (l - 2 * marge) - 270 / 220)).toBeLessThan(0.005);
    let vus = 0;
    for (let s = 1; s <= 60; s++) for (const level of [1, 2, 5]) {
      const it = theatre.generate(level, ctx(s)) as never as { kind: string; who: string; choices: string[]; opts: Record<string, { html: string; fig?: boolean }> };
      if (!["visage", "cause", "cachee"].includes(it.kind)) continue;
      for (const c of it.choices) {
        expect(it.opts[c].fig).toBe(true);
        expect(it.opts[c].html).toContain(`figurines/${it.kind === "visage" ? "pico" : it.who}-${c}`);
        expect(it.opts[c].html).toContain("aspect-ratio:220/270");
      }
      vus++;
    }
    expect(vus).toBeGreaterThan(20);
  });

  test("à la taille d'une carte, deux émotions qu'un même exercice peut montrer se distinguent nettement, même sans leurs signes", () => {
    const mesures = JSON.parse(readFileSync(join(root, "scripts/illustration/figurines-ecarts.json"), "utf8")) as {
      octets: Record<string, number>; ecarts: Record<string, Record<string, number>>; sansSignes: Record<string, Record<string, number>>; chevauchements: string[] };
    // aucun signe (étoiles, fumée, gouttes, traits…) ne couvre les yeux ni la bouche d'un personnage
    expect(mesures.chevauchements).toEqual([]);
    // les mesures sont bien celles des images publiées
    for (const [nom, n] of Object.entries(mesures.octets)) expect(statSync(join(root, "public/illustrations/figurines", `${nom}.webp`)).size).toBe(n);
    const paires: [string, string, string][] = [];
    const ajouter = (qui: string, emos: string[]) => { for (let i = 0; i < emos.length; i++) for (let j = i + 1; j < emos.length; j++) paires.push([qui, emos[i], emos[j]]); };
    ajouter("pico", VISAGES_PICO[2]);
    for (const c of [..._theatreData.CAUSES, ..._theatreData.CACHEES]) ajouter(c.who, [c.emo, ...c.not]);
    expect(paires.length).toBeGreaterThan(30);
    const mesure = (t: Record<string, Record<string, number>>, qui: string, a: string, b: string) => t[qui][`${a}/${b}`] ?? t[qui][`${b}/${a}`];
    for (const [qui, a, b] of paires) {
      // avec ses signes : au moins 5 % de la carte change ; le corps et le visage seuls (sans signes ni saut) : 2,5 %
      expect({ qui, paire: `${a}/${b}`, ecart: mesure(mesures.ecarts, qui, a, b) >= 5 }).toEqual({ qui, paire: `${a}/${b}`, ecart: true });
      expect({ qui, paire: `${a}/${b}`, corps: mesure(mesures.sansSignes, qui, a, b) >= 2.5 }).toEqual({ qui, paire: `${a}/${b}`, corps: true });
    }
  });

  test("Plume parle de Pico en entier : « Touche Pico quand il a peur », et ce que montre tout le corps", () => {
    const dits = new Set<string>();
    for (let s = 1; s <= 80; s++) for (const level of [1, 2]) {
      const it = theatre.generate(level, ctx(s)) as never as { kind: string; target: string; choices: string[]; prompt: string };
      if (it.kind !== "visage") continue;
      dits.add(it.prompt);
      expect(it.prompt).toMatch(/^Touche Pico quand il (est content|est triste|est en colère|a peur|est surpris)\.$/);
      expect(theatre.success!(it as never)).toMatch(/^Oui ! Là, Pico (est|a) /);
      expect(theatre.hint(it as never, 2, view())).toMatch(/^Quand on (est|a) /);
    }
    expect(dits.size).toBeGreaterThanOrEqual(4);
    expect(dits.has("Touche Pico quand il a peur.")).toBe(true);
    // toutes ces phrases ont leur voix enregistrée : consignes, réussites, indices, et chaque erreur possible
    const index = JSON.parse(readFileSync(join(root, "public/voix", readdirSync(join(root, "public/voix")).find((x) => x.startsWith("index-"))!), "utf8"));
    const lignes = voiceLines();
    // lot C : 5 consignes, 5 réussites, 5 indices, 20 erreurs ; lot D, le niveau sans signes : 4 personnages × 5 émotions
    // (consigne, réussite, 4 erreurs chacune), et 5 indices, plus les 5 d'Octave (ni joues ni hanches)
    expect(lignes.length).toBe(5 * 3 + 5 * 4 + 4 * 5 * (2 + 4) + 5 + 5);
    for (const x of lignes) expect({ t: x.text, voix: !!planText(x.text, index) }).toEqual({ t: x.text, voix: true });
    // les lecteurs d'écran disent qui ressent quoi : « Mona est contente »
    const NOMS: Record<string, string> = { pico: "Pico", basile: "Basile", mona: "Mona", rico: "Rico", kiki: "Kiki", octave: "Octave", plume: "Plume" };
    let vus = 0;
    for (let g = 1; g <= 40; g++) {
      const it = theatre.generate(g % 2 ? 2 : 5, ctx(g)) as never as { kind: string; who: string; opts: Record<string, { label: string }> };
      if (it.kind !== "cause" && it.kind !== "cachee") continue;
      for (const o of Object.values(it.opts)) expect(o.label.startsWith(`${NOMS[it.who]} `)).toBe(true);
      vus++;
    }
    expect(vus).toBeGreaterThan(5);
    const mona = theatre.generate(5, ctx(1)) as never as { opts: Record<string, { label: string }> };
    expect(Object.values(mona.opts).map((o) => o.label).join(" | ")).not.toMatch(/^est /);
  });
});
