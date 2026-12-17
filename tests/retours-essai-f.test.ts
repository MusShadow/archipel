// Retours de l'essai (6 décembre), lot F : la voix de « Plume se repose » (jamais celle du téléphone), les mots et les
// phrases de « Lis et trouve » qui ne reviennent plus sans cesse, le théâtre de Pico animé.
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { elideName, planText } from "../src/voix";

const root = join(import.meta.dir, "..");
const index = JSON.parse(readFileSync(join(root, "public/voix", readdirSync(join(root, "public/voix")).find((x) => x.startsWith("index-"))!), "utf8"));
const { natural } = await import("../src/services");

describe("« Plume se repose » avec la voix de Plume", () => {
  test("le prénom de chaque enfant est retiré, pas seulement celui qui a joué en dernier", () => {
    const phrase = (nom: string) => `Plume se repose, ${nom}. On repart en voyage plus tard !`;
    // deux enfants : celui qui touche son nom n'est pas forcément le profil actif
    for (const nom of ["Lou", "Élio"]) {
      expect(elideName(phrase(nom), ["Élio", "Lou"])).toBe("Plume se repose. On repart en voyage plus tard !");
      expect(planText(phrase(nom), index, ["Élio", "Lou"])).not.toBeNull();
    }
    // un prénom qui en contient un autre : le plus long d'abord
    expect(elideName("Bravo Annabelle !", ["Anna", "Annabelle"])).toBe("Bravo !");
    // sans les prénoms, la phrase n'a pas de voix enregistrée (le prénom n'est jamais dans le pack ; « lou » y est, mais
    // comme début de « loupe » et de « loutre » : c'est pour cela que tous les prénoms sont toujours retirés)
    expect(planText(phrase("Élio"), index, null)).toBeNull();
  });

  test("quand l'appli vient de s'ouvrir, la phrase attend la voix (au plus un court instant)", async () => {
    const avant = natural.state;
    natural.state = "chargement";
    const t0 = Date.now();
    const attente = natural.pret(2000);
    setTimeout(() => { natural.state = "prête"; }, 150);
    await attente;
    expect(Date.now() - t0).toBeGreaterThanOrEqual(140);
    expect(Date.now() - t0).toBeLessThan(1000);
    // une voix qui ne vient pas ne bloque pas : on n'attend pas plus que le délai
    natural.state = "chargement";
    const t1 = Date.now();
    await natural.pret(200);
    expect(Date.now() - t1).toBeLessThan(600);
    natural.state = avant;
  });
});

// ---------- Le volcan : les premières questions variées (l'intrus, les outils d'Octave, Octave se trompe) ----------
const vMod = await import("../src/activities/volcan");
const { volcan, INTRUS, OUTILS, OUTIL_DEPART, partieDe, voiceLines: lignesVolcan } = vMod;
const { createProfile } = await import("../src/app");
const { makeRng } = await import("../src/core");
const { knownSet } = await import("../src/content");
const { freshItem } = await import("../src/host");
const { COUPE_PARTS } = await import("../src/activities/volcan_art");

// Les zones à toucher de la coupe (repère 280 × 160, voir volcan_scene.ts) : un point est-il dans la zone ?
const DANS: Record<string, (x: number, y: number) => boolean> = {
  chambre: (x, y) => x >= 104 && x <= 196 && y >= 122 && y <= 156,
  cheminee: (x, y) => x >= 135 && x <= 165 && y >= 56 && y <= 124,
  cratere: (x, y) => x >= 128 && x <= 172 && y >= 29 && y <= 58,
  cendres: (x, y) => x >= 106 && x <= 194 && y >= 0 && y <= 29,
  // les coulées descendent des deux côtés du cône, du cratère jusqu'en bas
  coulee: (x, y) => (x < 135 || x > 165) && y >= 45 && y <= 106 && x >= 92 && x <= 240,
};

describe("le volcan : au premier niveau, quatre façons de jouer", () => {
  const ctxV = (g: number) => ({ profile: createProfile({ name: "Lou", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 }), rng: makeRng(g), known: knownSet(5), now: Date.now() });

  test("toucher une partie, l'intrus, les outils d'Octave, Octave se trompe", () => {
    const ctx = ctxV(3);
    const sortes: Record<string, number> = {};
    for (let n = 0; n < 400; n++) { const it: any = volcan.generate(1, ctx); sortes[it.kind] = (sortes[it.kind] ?? 0) + 1; }
    for (const k of ["partie", "intrus", "outil", "erreur"]) expect(sortes[k] ?? 0).toBeGreaterThan(40);
  });

  test("dans une partie de jeu, une même partie du volcan ne revient pas (« la lave » deux fois, c'était le retour)", () => {
    // toucher la lave, viser la lave au thermomètre, un manchot sur la lave, « Octave dit : la lave ! » : la même partie
    for (let g = 0; g < 40; g++) {
      const ctx = ctxV(100 + g);
      const seen: Record<string, number> = {};
      const parties: string[] = [];
      for (let i = 0; i < 5; i++) parties.push(partieDe(freshItem(volcan, 1, ctx, seen, 80, 0) as any)!);
      expect(new Set(parties).size).toBe(5);
    }
  });

  test("l'intrus est bien là où Plume dit de regarder, assez grand pour un doigt", () => {
    for (const x of INTRUS) {
      expect({ id: x.id, dans: DANS[x.ou](x.x, x.y) }).toEqual({ id: x.id, dans: true });
      expect(x.t).toBeGreaterThanOrEqual(20); // la zone à toucher : le dessin et la marge d'un doigt (lot G), 36 unités et plus
    }
    // chaque partie a ses intrus ; dix intrus en tout
    expect(new Set(INTRUS.map((x) => x.ou))).toEqual(new Set(COUPE_PARTS));
    expect(INTRUS.length).toBeGreaterThanOrEqual(10);
  });

  test("les outils d'Octave : posés sur la bonne partie ; partis d'à côté d'Octave, hors des parties", () => {
    for (const o of OUTILS) {
      if (o.vise) {
        // le thermomètre vise la lave… de loin : il revient dans la main d'Octave, hors de toute partie
        expect({ id: o.id, vise: DANS[o.cible](...o.vise) }).toEqual({ id: o.id, vise: true });
        for (const k of COUPE_PARTS) expect({ id: o.id, k, dedans: DANS[k](o.x, o.y) }).toEqual({ id: o.id, k, dedans: false });
      } else expect({ id: o.id, dans: DANS[o.cible](o.x, o.y) || (o.cible === "cendres" && o.y < 30) || (o.cible === "cratere" && o.y < 58) }).toEqual({ id: o.id, dans: true });
    }
    for (const k of COUPE_PARTS) expect(DANS[k](OUTIL_DEPART.x, OUTIL_DEPART.y)).toBe(false);
    const ctx = ctxV(9);
    for (let n = 0; n < 300; n++) {
      const it: any = volcan.generate(1, ctx);
      if (it.kind !== "outil") continue;
      const o = OUTILS.find((x) => x.id === it.outil)!;
      // le volcan endormi n'a ni lave ni nuage : ces parties ne sont pas proposées
      if (o.etat === "calme") { expect(it.choices).not.toContain("coulee"); expect(it.choices).not.toContain("cendres"); }
      expect(it.choices).toContain(o.cible);
      // on ne touche jamais la lave : le thermomètre vise de loin
      if (o.art === "🌡️") expect(o.why).toContain("de loin");
    }
  });

  test("Octave se trompe : « oui » s'il a raison ; sinon « non », puis on lui montre la bonne partie", () => {
    const ctx = ctxV(11);
    let juste = 0, faux = 0;
    for (let n = 0; n < 400; n++) {
      const it: any = volcan.generate(1, ctx);
      if (it.kind !== "erreur") continue;
      expect(it.choices).toEqual(["oui", "non"]);
      if (it.vrai === it.dit) { juste++; expect(it.target).toBe("oui"); expect(it.retry.non).toBeTruthy(); }
      else {
        faux++; expect(it.target).toBe("non"); expect(it.retry.oui).toBeTruthy();
        for (const k of COUPE_PARTS) if (k !== it.dit) expect(it.retry[k]).toBeTruthy();
        expect(it.win).toContain("Bravo");
      }
      expect(it.prompt).toContain("Est-ce qu'il a raison ?");
    }
    expect(juste).toBeGreaterThan(10); expect(faux).toBeGreaterThan(10);
  });

  test("« Octave se trompe », étape 2 : une consigne à elle, que l'oreille redit", () => {
    for (const k of COUPE_PARTS) expect(lignesVolcan().some((x: { text: string }) => x.text === vMod.erreurEtape2(k))).toBe(true);
    expect(vMod.erreurEtape2("cratere")).toBe("Montre à Octave le cratère !");
  });

  test("tout ce que disent ces questions est dans la liste des phrases de la voix", () => {
    const lignes = new Set(lignesVolcan().map((x: { text: string }) => x.text));
    const ctx = ctxV(13);
    const view: any = { stage: { querySelector: () => null, querySelectorAll: () => [] } };
    for (let n = 0; n < 500; n++) {
      const it: any = volcan.generate(1, ctx);
      if (!["intrus", "outil", "erreur"].includes(it.kind)) continue;
      const dits = [it.prompt, it.clue, it.win, ...Object.values(it.retry), volcan.hint(it, 3, view), volcan.hint(it, 4, view)];
      for (const t of dits) if (typeof t === "string" && t) expect({ t, ok: lignes.has(t) }).toEqual({ t, ok: true });
    }
  });
});

// ---------- Répondre après la question : le réglage de chaque enfant, gardé à la réouverture ----------
describe("répondre après la question : le réglage est gardé", () => {
  test("relu à l'ouverture de l'appli (normalize), pour chaque enfant", async () => {
    const { normalize } = await import("../src/services");
    const p = (id: string, x?: unknown) => ({ id, name: id, ...(x === undefined ? {} : { attendreConsigne: x }) });
    const d = normalize({ version: 1, profiles: [p("a", true), p("b", false), p("c"), p("d", "oui")] });
    expect(d.profiles.map((x) => x.attendreConsigne)).toEqual([true, undefined, undefined, undefined]);
    // ce qui est gardé se relit pareil (un aller-retour par le stockage)
    expect(normalize(JSON.parse(JSON.stringify(d))).profiles[0].attendreConsigne).toBe(true);
  });
});

// ---------- Des phrases justes : pas de « jusqu'à le », « à le », « de le » ----------
describe("le français de Plume", () => {
  test("aucune phrase dite avec « à le », « à les », « de le », « de les »", async () => {
    const mods = ["lis", "volcan", "flotte", "partage", "marche", "theatre"];
    const fautes: string[] = [];
    for (const id of mods) {
      const m = await import(`../src/activities/${id}`);
      if (typeof m.voiceLines !== "function") continue;
      for (const { text } of m.voiceLines() as { text: string }[]) if (/(^|[\s'’])(à|de) les?\s/iu.test(text) || /jusqu'à les?\s/iu.test(text)) fautes.push(`${id} : ${text}`);
    }
    expect(fautes).toEqual([]);
  });
});

// ---------- Lis et trouve : les personnes, et le niveau 2 avec une mémoire pleine ----------
const { lis } = await import("../src/activities/lis");
const { READ_WORDS } = await import("../src/lexique");
const hostMod = await import("../src/host");
describe("Lis et trouve : ce que montrent les images", () => {
  const ctxL = (g: number, objets?: Record<string, number>) => ({ profile: createProfile({ name: "Lou", ageMonths: 54, color: "#FFC145", readingK: 25, countTo: 20, flags: 0 }), rng: makeRng(g), known: knownSet(25), now: Date.now(), ...(objets ? { objets } : {}) });

  test("papa, maman, papi, mamie, le bébé : jamais sur, sous ni dans quelque chose (ni sous un piano, ni dans un tiroir)", () => {
    expect(new Set(READ_WORDS.filter((w) => w.personne).map((w) => w.w))).toEqual(new Set(["bébé", "mamie", "maman", "papa", "papi"]));
    const ctx = ctxL(17);
    let phrases = 0;
    for (let n = 0; n < 3000; n++) {
      const it: any = lis.generate(4, ctx);
      if (!["sur", "sous", "dans"].includes(it.kind)) continue;
      phrases++;
      for (const c of it.choices) { const sc = it.scenes[c]; expect([sc.a.w, sc.b?.w].some((w) => READ_WORDS.find((r) => r.w === w)?.personne)).toBe(false); }
    }
    expect(phrases).toBeGreaterThan(1000);
  });

  test("niveau 2 : les images pièges commencent comme le mot, même après beaucoup de séances", () => {
    // une mémoire pleine : tous les mots déjà lus, à des moments différents
    const objets: Record<string, number> = {};
    READ_WORDS.forEach((w, i) => { objets[w.w] = 1000 + ((i * 37) % 97); });
    const ctx = ctxL(23, objets);
    let pieges = 0, proches = 0;
    for (let n = 0; n < 400; n++) {
      const it: any = lis.generate(2, ctx);
      const a = it.scenes[it.target].a;
      const possibles = READ_WORDS.filter((w) => w !== a && w.gp[0] === a.gp[0] && w.pic !== a.pic && ctx.known.has(w.gp[0])).length;
      if (possibles < 2) continue;
      for (const c of it.choices) if (c !== it.target) { pieges++; if (it.scenes[c].a.gp[0] === a.gp[0]) proches++; }
    }
    expect(pieges).toBeGreaterThan(100);
    expect(proches / pieges).toBeGreaterThan(0.8);
  });

  test("peu de mots lisibles (début de la méthode) : un mot lu ne revient pas dans la séance", () => {
    const { memoireObjets } = hostMod;
    const p = createProfile({ name: "Lou", ageMonths: 54, color: "#FFC145", readingK: 12, countTo: 20, flags: 0 });
    const mem = memoireObjets(p, "lis");
    for (let seance = 0; seance < 6; seance++) {
      const ctx = { profile: p, rng: makeRng(500 + seance), known: knownSet(12), now: Date.now(), objets: mem.vus };
      const lus: string[] = [];
      for (let i = 0; i < 6; i++) {
        const it: any = lis.generate(2, ctx);
        const w = it.scenes[it.target].a.w;
        expect(lus).not.toContain(w);
        lus.push(w);
        mem.montrer(lis.objets!(it));
      }
    }
  });
});
