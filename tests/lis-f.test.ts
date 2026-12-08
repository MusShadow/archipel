// Lot F (retours de l'essai) : « Lis et trouve » répétait les mêmes mots et les mêmes phrases.
// Près de 100 mots, des phrases de quatre sortes (sur, sous, dans, deux ou trois), les mots que l'enfant n'a pas vus
// depuis le plus longtemps d'abord (d'une séance à l'autre), et une voix naturelle pour chaque phrase possible.
import { describe, expect, test } from "bun:test";
import { lis, voiceLines } from "../src/activities/lis";
import { createProfile } from "../src/app";
import { decodable, knownSet } from "../src/content";
import { makeRng } from "../src/core";
import { memoireObjets, type Ctx } from "../src/host";
import { READ_WORDS, avecArticle, pluriel } from "../src/lexique";
import { clauses, finalize, keyOf, planText, sentences, tokenize, type VoixIndex } from "../src/voix";

const profil = (k: number) => createProfile({ name: "Lou", ageMonths: 54, color: "#FFC145", readingK: k, countTo: 20, flags: 0 });
const ctxDe = (k: number, graine: number, objets?: Record<string, number>): Ctx =>
  ({ profile: profil(k), rng: makeRng(graine), known: knownSet(k), now: Date.now(), ...(objets ? { objets } : {}) });

describe("Lis et trouve : les mots", () => {
  test("près de 100 mots, et beaucoup plus de mots lisibles à chaque palier", () => {
    expect(READ_WORDS.length).toBeGreaterThanOrEqual(95);
    const lisibles = (k: number) => READ_WORDS.filter((w) => decodable(w.gp, knownSet(k))).length;
    expect(lisibles(12)).toBeGreaterThanOrEqual(15);
    expect(lisibles(18)).toBeGreaterThanOrEqual(40);
    expect(lisibles(25)).toBeGreaterThanOrEqual(85);
  });
  test("« l' » se colle au mot, le pluriel ajoute un s muet", () => {
    const avion = READ_WORDS.find((w) => w.w === "avion")!;
    expect(avecArticle(avion)).toBe("l'avion");
    const moto = READ_WORDS.find((w) => w.w === "moto")!;
    const motos = pluriel(moto);
    expect(motos.w).toBe("motos");
    expect(motos.syl.join("")).toBe("motos");
    expect(motos.gp.join("")).toBe(motos.w.slice(0, motos.w.length - motos.mute));
    expect(pluriel(READ_WORDS.find((w) => w.w === "souris")!).w).toBe("souris");
  });
});

describe("Lis et trouve : les exercices", () => {
  const tous = (k: number, niveau: number, n: number, graine = 5) => {
    const ctx = ctxDe(k, graine);
    return Array.from({ length: n }, () => lis.generate(niveau, ctx));
  };

  test("trois images toutes différentes, et la bonne est parmi elles", () => {
    for (const k of [12, 18, 25]) for (const niveau of [1, 2, 3, 4]) for (const it of tous(k, niveau, 120)) {
      expect(it.choices.length).toBe(3);
      expect(it.choices).toContain(it.target);
      // deux images ne montrent jamais la même chose (mêmes images au même endroit)
      const vues = it.choices.map((c) => { const s = it.scenes[c]; return `${s.mode}:${s.a.pic}:${s.b?.pic ?? ""}`; });
      expect(new Set(vues).size).toBe(3);
      for (const c of it.choices) { const s = it.scenes[c]; if (s.b) expect(s.b.pic).not.toBe(s.a.pic); }
      for (const x of it.words) if (typeof x !== "string") expect(decodable(x.gp, knownSet(k))).toBe(true);
    }
  });

  test("au niveau 4, des phrases de toutes les sortes, et la bonne image va avec la phrase", () => {
    const sortes = new Set<string>();
    for (const it of tous(25, 4, 300)) {
      sortes.add(it.kind);
      const t = it.scenes[it.target];
      const mots = it.words.filter((x): x is Exclude<typeof x, string> => typeof x !== "string");
      if (it.kind === "sur") { expect(it.words).toContain("sur"); expect(t.mode).toBe("stack"); expect(t.a).toBe(mots[0]); expect(t.b).toBe(mots[1]); }
      if (it.kind === "sous") { expect(it.words).toContain("sous"); expect(t.mode).toBe("stack"); expect(t.a).toBe(mots[1]); expect(t.b).toBe(mots[0]); }
      if (it.kind === "dans") { expect(it.words).toContain("dans"); expect(t.mode).toBe("dans"); expect(t.a).toBe(mots[0]); expect(t.b).toBe(mots[1]); expect(t.b!.contenant).toBe(true); }
      if (it.kind === "nombre") {
        expect(["deux", "trois"]).toContain(it.words[0] as string);
        expect(t.mode).toBe(it.words[0] === "deux" ? "n2" : "n3");
        expect(t.a.sansPluriel).toBeFalsy();
        expect(mots[0].w).toBe(pluriel(t.a).w);
      }
    }
    for (const s of ["sur", "sous", "dans", "nombre", "groupe"]) expect(sortes.has(s)).toBe(true);
  });

  test("l'écrit : « l' » collé au mot, sans espace, dans le texte et dans ce que dit Plume", () => {
    let vu = false;
    for (const it of tous(25, 4, 400, 9)) {
      if (!it.words.includes("l'")) continue;
      vu = true;
      expect(it.plain).toMatch(/\bl'\p{L}/u);
      expect(it.plain).not.toMatch(/l' /);
    }
    expect(vu).toBe(true);
  });

  test("les mots tournent : sur dix séances, presque tous les mots lisibles passent, sans revenir dans une séance", () => {
    const p = profil(25);
    const mem = memoireObjets(p, "lis");
    const cibles = new Set<string>();
    for (let seance = 0; seance < 10; seance++) {
      const ctx: Ctx = { profile: p, rng: makeRng(100 + seance), known: knownSet(25), now: Date.now(), objets: mem.vus };
      const vusSeance: string[] = [];
      for (let i = 0; i < 6; i++) {
        const it = lis.generate(2, ctx);
        const w = it.scenes[it.target].a.w;
        expect(vusSeance).not.toContain(w);
        vusSeance.push(w); cibles.add(w);
        mem.montrer(lis.objets!(it));
      }
    }
    // 60 exercices : au moins 54 mots différents à lire (avant le lot F, une trentaine de mots en tout)
    expect(cibles.size).toBeGreaterThanOrEqual(54);
  });

  test("les mots déjà vus passent après ceux qu'il n'a pas vus depuis longtemps", () => {
    const k = 25;
    const lisibles = READ_WORDS.filter((w) => decodable(w.gp, knownSet(k)));
    // tous lus récemment, sauf un gros tiers : le mot à lire est toujours pris parmi ceux-là
    const objets: Record<string, number> = {};
    const n = Math.ceil(lisibles.length / 3) + 12; // (les huit derniers mots de la séance ne reviennent pas)
    lisibles.forEach((w, i) => { objets[w.w] = i < n ? 1 : 1000 + i; });
    const anciens = new Set(lisibles.slice(0, n).map((w) => w.w));
    for (let g = 0; g < 30; g++) {
      const it = lis.generate(1, ctxDe(k, 300 + g, objets));
      expect(anciens.has(it.scenes[it.target].a.w)).toBe(true);
    }
  });
});

describe("Lis et trouve : la voix naturelle", () => {
  // Les clips qu'enregistrerait scripts/voix/clips.ts avec ces phrases (morceaux coupés avant « et », « est sur »,
  // « est sous », « est dans »), et le planificateur de lecture de l'appli (src/voix.ts).
  const COUPE = /\s+(?=(?:ou|et|est sur|est sous|est dans)\s)/u;
  const clips: Record<string, [number, number, number, number]> = {};
  for (const { text } of voiceLines()) for (const s of sentences(text)) {
    const cl = clauses(s);
    cl.forEach((c, ci) => {
      const fr = c.split(COUPE);
      fr.forEach((g, gi) => { const t = tokenize(g); if (t.length) clips[keyOf(ci === cl.length - 1 && gi === fr.length - 1 ? finalize(t) : t)] = [0, 0, 0, 0]; });
    });
  }
  const index = { clips } as unknown as VoixIndex;

  test("tout ce que Plume peut dire dans un exercice se dit avec la voix naturelle", () => {
    for (const k of [12, 18, 25]) for (const niveau of [1, 2, 3, 4]) {
      const ctx = ctxDe(k, 11 + niveau);
      for (let n = 0; n < 150; n++) {
        const it = lis.generate(niveau, ctx);
        const view: any = { stage: { querySelector: () => null } };
        const dits = [lis.success!(it), lis.hint!(it, 2, view), lis.hint!(it, 3, view)].filter((x): x is string => typeof x === "string");
        for (const t of dits) expect({ t, plan: planText(t, index) !== null }).toEqual({ t, plan: true });
      }
    }
  });

  test("pas de phrase en double, et au plus quelques milliers de phrases", () => {
    const l = voiceLines();
    expect(new Set(l.map((x) => x.text)).size).toBe(l.length);
    expect(l.length).toBeLessThan(3000);
  });
});
