import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 3 : « Mon corps ». Les contenus (parties, sens, organes, voyage de la pomme), les zones à toucher
// relevées sur les dessins, les six niveaux, et ce que l'enfant voit et entend. Le parcours tests/e2e/corps.py joue
// l'activité au doigt dans Chrome.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILLS, makeRng } = await import("../src/core");
const { app } = await import("../src/app");
const { freshItem } = await import("../src/host");
const { imageImagier } = await import("../src/imagier");
const { ELEMENTS } = await import("../src/illustrations");
const C = await import("../src/corps");
const { CIBLES, corps, voiceLines, PHRASES_CORPS } = await import("../src/activities/corps");
const S = await import("../src/activities/corps_scene");
type Item = import("../src/activities/corps").CorpsItem;
type FigureId = import("../src/corps").FigureId;

const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK: 0, ...plus }) as never;
const ctx = (graine: number, p: never = profil()) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: Date.UTC(2026, 11, 22) }) as never;
const items = (level: number, n = 500, p: never = profil()): Item[] => Array.from({ length: n }, (_, i) => corps.generate(level, ctx(i + 1, p)));
const FIGS = Object.keys(C.FIGURES) as FigureId[];

describe("les contenus", () => {
  const toutes = Object.values(C.PARTIE);
  test("chaque partie a son nom, un fait court et un endroit où la chercher", () => {
    expect(toutes.length).toBe(C.GRANDES.length + C.VISAGE.length + C.MAIN.length + C.ARTICULATIONS.length + C.DEDANS.length); // aucun identifiant en double
    for (const p of toutes) {
      for (const t of [p.nom, p.fait, p.ou, p.la]) expect({ id: p.id, long: t.length > 3 && t.length < 110 }).toEqual({ id: p.id, long: true });
      expect(`${p.id} ${/[.!?]$/.test(p.fait) && /[.!?]$/.test(p.ou)}`).toBe(`${p.id} true`);
      // « les cheveux » : au pluriel dans toutes les phrases
      expect(`${p.nom} ${!!p.pluriel}`).toBe(`${p.nom} ${p.nom.startsWith("les ")}`);
      // ni la devinette, ni « La partie que tu cherches… » ne donnent la réponse
      const nom = p.nom.replace(/^(les?|la|une?|l') ?/, "").toLowerCase();
      if (p.qui) expect(p.qui.toLowerCase()).not.toContain(nom);
      expect(`${p.id} ${` ${p.la.toLowerCase()} `.includes(` ${nom} `)}`).toBe(`${p.id} false`);
    }
  });
  test("là où ça plie : chaque texte parle de son articulation", () => {
    const mots: Record<string, [RegExp, RegExp]> = { "a-cou": [/tête/, /tête/], "a-epaule": [/bras.*tourner/, /en haut du bras/], "a-coude": [/bras plie/, /au milieu du bras/], "a-poignet": [/main plie/, /le bras et la main/], "a-hanche": [/jambe se lève/, /en haut de la jambe/], "a-genou": [/jambe plie/, /au milieu de la jambe/], "a-cheville": [/pied bouge/, /la jambe et le pied/] };
    for (const a of C.ARTICULATIONS) { const [fait, ou] = mots[a.id]; expect(`${a.id} ${fait.test(a.fait)} ${ou.test(a.ou)} ${ou.test(a.la)}`).toBe(`${a.id} true true true`); }
  });
  test("rien sur les maladies, aucun organe intime, aucun nombre d'os (D30)", () => {
    const tout = JSON.stringify([toutes, C.SENS, C.QUESTIONS_SENS, C.ETAPES_TRAJET, voiceLines()]).toLowerCase();
    for (const mot of ["malad", "microbe", "cancer", "sexe", "fesse", "zizi", "206", "opération"]) expect(`${mot} ${tout.includes(mot)}`).toBe(`${mot} false`);
    expect(/\d+ os\b/.test(tout)).toBe(false);
  });
  test("les cinq sens : un organe chacun, des images dans l'imagier, des leurres qui ne sont jamais une bonne réponse", () => {
    expect(C.SENS.map((s) => s.organe).sort()).toEqual(["bouche", "main", "nez", "oreille", "yeux"]);
    for (const s of C.SENS) for (const c of s.choses) expect(`${c.e} ${!!imageImagier(c.e)}`).toBe(`${c.e} true`);
    for (const q of C.QUESTIONS_SENS) {
      const bonnes = q.bonnes.map((x) => x.e), leurres = q.leurres.map((x) => x.e);
      expect(leurres.length).toBeGreaterThanOrEqual(3);
      for (const x of [...bonnes, ...leurres]) expect(`${x} ${!!imageImagier(x)}`).toBe(`${x} true`);
      expect(leurres.filter((x) => bonnes.includes(x))).toEqual([]);
    }
    // des astronautes ont marché sur la Lune : ce n'est pas « ce qu'on ne peut pas toucher »
    expect(JSON.stringify(C.QUESTIONS_SENS.find((q) => q.id === "voir"))).not.toContain("lune");
  });
  test("« doux » : aucun leurre n'est un animal de l'île (Pico est un hérisson, et il est doux avec l'enfant)", () => {
    const doux = C.QUESTIONS_SENS.find((q) => q.id === "doux")!;
    expect([...doux.bonnes, ...doux.leurres].map((x) => x.nom)).not.toContain("un hérisson");
    expect(C.QUESTIONS_SENS.find((q) => q.id === "pique")!.bonnes.map((x) => x.nom)).toContain("un hérisson");
  });
  test("le voyage de la pomme : dans l'ordre, sans passer par le foie", () => {
    expect([...C.TRAJET]).toEqual(["oesophage", "estomac", "intestin-grele", "gros-intestin", "rectum"]);
    const trajet = ELEMENTS["corps/dedans"].trajet!;
    for (const o of ["bouche", ...C.TRAJET]) expect(`${o} ${trajet[o]?.length > 1}`).toBe(`${o} true`);
    // chaque morceau du chemin commence là où le précédent finit, et passe dans son organe (parfois caché par un autre)
    const ordre = ["bouche", ...C.TRAJET];
    ordre.slice(1).forEach((o, i) => { const a = trajet[ordre[i]].at(-1)!, b = trajet[o][0]; expect(`${o} ${Math.hypot(a[0] - b[0], a[1] - b[1]) < 62}`).toBe(`${o} true`); });
    const zones = S.zonesDe("dedans");
    for (const o of C.TRAJET) {
      const z = zones.find((x) => x.id === o)!, dedans = trajet[o].filter(([x, y]) => C.distanceZone(z, x, y) < 14).length / trajet[o].length;
      expect(`${o} ${dedans > 0.5}`).toBe(`${o} true`);
    }
  });
});

describe("les zones à toucher", () => {
  const PAIRES = new Set(["epaule", "bras", "main", "jambe", "pied", "joue", "oreille", "sourcil", "a-epaule", "a-coude", "a-poignet", "a-hanche", "a-genou", "a-cheville"]);
  test("chaque partie d'un dessin a sa zone, relevée sur le dessin ; aucune zone oubliée", () => {
    for (const f of FIGS) {
      const z = S.zonesDe(f);
      expect({ f, ids: [...new Set(z.map((x) => x.id))].sort() }).toEqual({ f, ids: [...C.FIGURES[f].parties, ...(C.FIGURES[f].autres ?? [])].sort() });
      // ce qu'on nomme sans le demander a un nom ; ce qui n'en a pas se tait (la trachée)
      for (const id of C.FIGURES[f].autres ?? []) for (const x of z.filter((q) => q.id === id)) expect(`${id} ${!!x.muette}`).toBe(`${id} ${!C.AUTRES[id].nom}`);
      for (const id of C.FIGURES[f].parties) {
        const n = z.filter((x) => x.id === id).length, un = f === "oeil" || f === "main" || f === "main-dos" || f === "pied";
        expect(`${f} ${id} ${n}`).toBe(`${f} ${id} ${id === "ongle" ? 5 : PAIRES.has(id) && !un ? 2 : 1}`);
      }
      const dessins = f === "dedans" ? [ELEMENTS["corps/dedans"], ...S.ORGANES.map((o) => ELEMENTS[`corps/dedans-${o}`])] : f === "pantin" ? [] : [ELEMENTS[`corps/${f}`]];
      expect(dessins.flatMap((d) => Object.keys(d.zones ?? {})).filter((id) => ![...C.FIGURES[f].parties, ...(C.FIGURES[f].autres ?? [])].includes(id))).toEqual([]);
    }
  });
  /** le point le plus au milieu d'une partie */
  const coeurDe = (formes: readonly (readonly (readonly [number, number])[])[]) => {
    let mieux: [number, number] = [0, 0], d0 = -1;
    for (const f of formes) {
      const xs = f.map((p) => p[0]), ys = f.map((p) => p[1]);
      for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
        const x = Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / 24, y = Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * j) / 24;
        if (!C.dansForme(f, x, y)) continue;
        const d = C.auBord(f, x, y);
        if (d > d0) { d0 = d; mieux = [x, y]; }
      }
    }
    return mieux;
  };
  test("un doigt au milieu d'une partie la trouve, même quand on en cherche une autre", () => {
    for (const f of FIGS) {
      const zones = S.zonesDe(f);
      for (const z of zones) {
        // le bois du pantin laisse sa place aux articulations, la trachée ne dit rien : vérifiés plus bas
        if (z.souple || z.muette) continue;
        const [x, y] = coeurDe(z.formes);
        // sans partie demandée, et quand on demande n'importe laquelle des autres (24 points : jusqu'à 34 unités d'un dessin)
        for (const cible of [undefined, ...C.FIGURES[f].parties]) {
          // un ongle est aussi le bout d'un doigt : quand on demande ce doigt, il compte pour lui
          const doigt = z.id === "ongle" && zones.some((d) => d.id === cible && C.distanceZone(d, x, y) === 0);
          expect({ f, voulu: z.id, cible, touche: C.zoneTouchee(zones, x, y, { cible, pres: 34, loin: 60 })?.id }).toEqual({ f, voulu: z.id, cible, touche: doigt ? cible : z.id });
        }
      }
    }
  });
  test("un doigt juste à côté compte pour la partie demandée ; loin du corps, il ne compte pas", () => {
    const zones = S.zonesDe("enfant-face"), cou = zones.find((z) => z.id === "cou")!;
    const bas = Math.max(...cou.formes[0].map((p) => p[1]));
    expect(C.zoneTouchee(zones, 200, bas + 16, { cible: "cou", pres: 24, loin: 44 })?.id).toBe("cou");
    expect(C.zoneTouchee(zones, 200, bas + 16, { cible: "ventre", pres: 24, loin: 44 })?.id).toBe("poitrine");
    expect(C.zoneTouchee(zones, 390, 20, { cible: "tete", pres: 24, loin: 44 })).toBeNull();
    // les zones ne se recouvrent pas (à un ou deux points près), sauf les ongles, sur les doigts : un point, un seul nom
    for (const f of FIGS) if (f !== "pantin") {
      const zs = S.zonesDe(f).filter((z) => z.id !== "ongle"), [W, H] = ELEMENTS[`corps/${f}`].cadre!;
      let doubles = 0, points = 0;
      for (let i = 4; i < W; i += 7) for (let j = 4; j < H; j += 7) { const n = zs.filter((z) => z.formes.some((g) => C.dansForme(g, i, j))).length; if (n) points++; if (n > 1) doubles++; }
      expect(`${f} ${doubles / points < 0.02}`).toBe(`${f} true`);
    }
    // deux doigts voisins : celui qui est sous le doigt
    const main = S.zonesDe("main"), [x, y] = coeurDe(main.find((z) => z.id === "index")!.formes);
    expect(C.zoneTouchee(main, x, y, { cible: "majeur", pres: 24, loin: 44 })?.id).toBe("index");
  });
  test("ce qu'on ne demande pas n'est jamais pris pour la bonne réponse, ni pour sa voisine", () => {
    const doigt = (f: FigureId, id: string, cible: string, k = 0) => {
      const zones = S.zonesDe(f), [x, y] = coeurDe(zones.filter((z) => z.id === id)[k].formes);
      return C.zoneTouchee(zones, x, y, { cible, pres: 24, loin: C.FIGURES[f].loin ?? 44 })?.id ?? null;
    };
    // le bassin n'est pas la colonne, l'os du bras n'est pas une côte ; l'œil n'est pas le cerveau
    for (const cible of C.FIGURES.squelette.parties) for (const id of C.FIGURES.squelette.autres!) expect(`${cible} ${id} ${doigt("squelette", id, cible)}`).toBe(`${cible} ${id} ${id}`);
    expect(doigt("dedans", "d-yeux", "cerveau")).toBe("d-yeux");
    expect(doigt("dedans", "d-bouche", "poumons")).toBe("d-bouche");
    // la trachée n'a pas de nom ici ; mais juste à côté de l'œsophage, quand on le cherche, elle lui laisse la place
    expect(doigt("dedans", "trachee", "poumons")).toBeNull();
    expect(doigt("dedans", "trachee", "oesophage")).toBe("oesophage");
    expect(doigt("pied", "milieu-pied", "orteil")).toBe("milieu-pied");
    // le pantin : le milieu de l'avant-bras, c'est un bras ; tout près du coude, c'est le coude qu'on cherche
    const pantin = S.zonesDe("pantin"), p = ELEMENTS["corps/pantin-tronc"].pivots!, entre = (a: string, b: string, t: number) => [p[a][0] + (p[b][0] - p[a][0]) * t, p[a][1] + (p[b][1] - p[a][1]) * t] as const;
    const o = { pres: 24, loin: C.FIGURES.pantin.loin! };
    expect(C.zoneTouchee(pantin, ...entre("coude-g", "poignet-g", 0.55), { cible: "a-genou", ...o })?.id).toBe("p-bras");
    expect(C.zoneTouchee(pantin, ...entre("coude-g", "poignet-g", 0.4), { cible: "a-coude", ...o })?.id).toBe("a-coude");
    expect(C.zoneTouchee(pantin, ...entre("genou-d", "cheville-d", 0.5), { cible: "a-coude", ...o })?.id).toBe("p-jambe");
    expect(C.zoneTouchee(pantin, ...entre("cou", "cou", 0), { cible: "a-coude", ...o })?.id).toBe("a-cou");
    // son bois porte les mêmes noms que le corps de l'enfant : le cœur du tee-shirt est sur la poitrine, le ventre est dessous
    const milieu = (id: string) => { const [x, y] = coeurDe(pantin.find((z) => z.id === id)!.formes); return { x, y, id: C.zoneTouchee(pantin, x, y, { cible: "a-coude", ...o })?.id }; };
    const [tete, poitrine, ventre] = ["p-tete", "p-poitrine", "p-ventre"].map(milieu);
    expect([tete.id, poitrine.id, ventre.id]).toEqual(["p-tete", "p-poitrine", "p-ventre"]);
    expect(tete.y < p["cou"][1] && p["cou"][1] < poitrine.y && poitrine.y < ventre.y && ventre.y < p["hanche-g"][1]).toBe(true);
    for (const c of ["g", "d"]) expect(C.zoneTouchee(pantin, ...entre(`epaule-${c}`, `coude-${c}`, 0.5), { cible: "a-genou", ...o })?.id).toBe("p-bras");
    // rien n'est nommé loin de tout, là où le dessin montre aussi autre chose
    expect(C.zoneTouchee(S.zonesDe("dedans"), 60, 560, { cible: "foie", pres: 24, loin: 12 })).toBeNull();
  });
});

describe("la pomme attend au milieu de l'organe", () => {
  // elle s'arrêtait à l'entrée du suivant : la toucher donnait la réponse
  test("dans l'organe où elle est, et loin de ce qu'on demande après", () => {
    const zones = S.zonesDe("dedans"), t = ELEMENTS["corps/dedans"].trajet!;
    for (const [i, o] of C.TRAJET.entries()) {
      const [x, y] = S.attente(t[o] as never, o), suivant = C.TRAJET[i + 1], la = zones.find((z) => z.id === o)!;
      // bien dedans, là où rien ne le cache (le gros intestin passe derrière l'estomac)
      expect(`${o} ${o === "rectum" ? C.distanceZone(la, x, y) <= 3 : la.formes.some((f) => C.dansForme(f, x, y) && C.auBord(f, x, y) > 4)}`).toBe(`${o} true`);
      // le doigt sur la pomme (26 points autour) ne touche jamais le cœur de l'organe suivant, qui reste libre
      if (suivant) { const c = C.coeur(zones.find((z) => z.id === suivant)!); expect(`${o} ${Math.hypot(c.x - x, c.y - y) > S.PRES_POMME + 10}`).toBe(`${o} true`); }
    }
  });
});

describe("les niveaux", () => {
  test("chaque compétence est au référentiel, et tout ce qu'on demande est vraiment demandé", () => {
    for (const s of corps.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity}`).toBe(`${s} corps`);
    const vues = new Set<string>();
    for (let n = 1; n <= 6; n++) for (const it of items(n, 900)) { vues.add(it.skill); if (it.kind === "toucher" || it.kind === "nommer") vues.add(`${it.figure}:${it.cible}`); }
    expect([...corps.skills].filter((s) => !vues.has(s))).toEqual([]);
    expect(Object.values(CIBLES).flat().filter((c) => !vues.has(`${c.figure}:${c.cible}`))).toEqual([]);
  });
  test("le contenu de chaque niveau ; une question sur six vient d'un niveau d'avant", () => {
    const propre: Record<number, string[]> = { 1: ["CORPS.PARTIES"], 2: ["CORPS.VISAGE"], 3: ["CORPS.MAIN"], 4: ["CORPS.ARTICULATIONS"], 5: ["CORPS.SENS"], 6: ["CORPS.DEDANS", "CORPS.DIGESTION"] };
    for (let n = 1; n <= 6; n++) {
      const l = items(n), hors = l.filter((it) => !propre[n].includes(it.skill));
      // une révision sur six, à peu près
      if (n > 1) expect(`niveau ${n} ${hors.length / l.length > 0.11 && hors.length / l.length < 0.22}`).toBe(`niveau ${n} true`);
      if (n === 1) expect(hors).toEqual([]);
      for (const it of hors) expect(Number(Object.keys(propre).find((k) => propre[Number(k)].includes(it.skill)))).toBeLessThan(n);
      expect(l.every((it) => it.level === n)).toBe(true);
    }
    expect(items(6).some((it) => it.kind === "trajet")).toBe(true);
    expect([1, 2, 3, 4, 5].flatMap((n) => items(n)).some((it) => it.kind === "trajet")).toBe(false);
  });
  test("les bulles : la bonne réponse, et d'autres noms du même dessin ou du même niveau, tous différents", () => {
    for (let n = 1; n <= 6; n++) for (const it of items(n)) if (it.kind === "nommer") {
      expect(it.choix!.length).toBe(3);
      expect(it.choix).toContain(it.cible);
      expect(new Set(it.choix!.map((c) => C.PARTIE[c].nom)).size).toBe(3);
      expect(it.pause).toBeGreaterThan(1500);
      expect(it.guess).toBeCloseTo(1 / 3);
    }
  });
  test("« Premiers pas » : trois niveaux, les mots les plus courants, deux bulles pour commencer puis trois", () => {
    const p = profil({ parcours: "premiers" }), rares = ["poitrine", "sourcil", "cil", "levre", "paume", "dosmain", "poignet", "cheville", "index", "majeur", "annulaire", "auriculaire"];
    const l = [1, 2, 3].flatMap((n) => items(n, 500, p));
    for (const it of l) {
      expect(rares).not.toContain(it.cible);
      if (it.kind === "nommer") { expect(it.choix!.length).toBe(2); expect(it.choix!.some((c) => rares.includes(c))).toBe(false); }
    }
    const plus = items(1, 400, profil({ parcours: "premiers", skills: { "CORPS.PARTIES": { n: 6 } } })).filter((it) => it.kind === "nommer");
    expect(plus.every((it) => it.choix!.length === 3)).toBe(true);
    // les doigts, le pied : il n'en reste que quatre mots, une question sur deux vient donc des niveaux d'avant ; deux parties
    // de suite, sans deux fois le même exercice
    const avant = items(3, 600, p).filter((it) => it.skill !== "CORPS.MAIN").length / 600;
    expect(avant > 0.4 && avant < 0.6).toBe(true);
    for (let g = 1; g <= 20; g++) { const seen: Record<string, number> = {}, c = ctx(g, p), cles = new Set<string>(); for (let i = 0; i < 12; i++) cles.add(corps.identity!(freshItem(corps, 3, c, seen))); expect(cles.size).toBe(12); }
  });
  test("un ongle entouré est aussi le bout d'un doigt : aucune bulle ne dit le nom d'un doigt", () => {
    const l = items(3, 3000).filter((it) => it.kind === "nommer" && it.cible === "ongle");
    expect(l.length).toBeGreaterThan(20);
    for (const it of l) expect(it.choix!.filter((c) => ["pouce", "index", "majeur", "annulaire", "auriculaire"].includes(c))).toEqual([]);
  });
  test("deux parties de suite, au même niveau : douze exercices différents", () => {
    for (let n = 1; n <= 6; n++) {
      const seen: Record<string, number> = {}, c = ctx(n * 7), cles = new Set<string>();
      for (let i = 0; i < 12; i++) { const it = freshItem(corps, n, c, seen); cles.add(corps.identity!(it)); }
      expect(`niveau ${n} ${cles.size}`).toBe(`niveau ${n} 12`);
    }
  });
});

describe("ce que l'enfant voit et entend", () => {
  type Rep = { juste: boolean; dit?: string }[];
  const jouer = (it: Item) => {
    const reps: Rep = [], dits: string[] = [];
    const stage = document.createElement("div");
    document.body.replaceChildren(stage);
    const etapes: string[] = [];
    const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); }, hintStep: () => 0, finJouee: () => {}, etape: (q: string) => { etapes.push(q); } } as never;
    corps.render(it, view);
    const toucher = (sel: string) => stage.querySelector(sel)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return { stage, reps, dits, etapes, view, toucher };
  };
  const impose = (v: object, level = 1): Item => {
    const g = globalThis as { __archipelTest?: unknown }, avant = g.__archipelTest;
    g.__archipelTest = { corps: [v] };
    try { return corps.generate(level, ctx(5)); } finally { g.__archipelTest = avant; }
  };

  withDom("toucher : la partie touchée est nommée, puis la bonne", () => {
    const it = impose({ kind: "toucher", cible: "ventre" });
    expect(it.prompt).toBe("Touche le ventre.");
    const j = jouer(it);
    const boutons = Array.from(j.stage.querySelectorAll(".mc-bouton"));
    expect(boutons.every((b) => b.getAttribute("role") === "button" && b.getAttribute("tabindex") === "0" && !!b.getAttribute("aria-label"))).toBe(true);
    j.toucher('[data-z="tete"]'); j.toucher('[data-z="ventre"]'); j.toucher('[data-z="cou"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est la tête. Cherche le ventre." }, { juste: true, dit: undefined }]);
    expect(corps.success!(it)).toBe("Oui ! C'est le ventre. Il gargouille quand tu as faim.");
  });
  withDom("à la deuxième erreur, Plume aide, mais la partie touchée reste nommée", () => {
    const aides: string[] = [];
    const apres = (it: Item, sel: string, rang = 2) => {
      const stage = document.createElement("div");
      document.body.replaceChildren(stage);
      // comme l'hôte : la deuxième erreur de l'exercice demande la deuxième aide ; la suivante, la troisième
      const view = { stage, rng: makeRng(3), say: async () => {}, answer: (juste: boolean) => { if (!juste) aides.push(corps.hint(it, rang, view)); }, hintStep: () => 1, finJouee: () => {} } as never;
      corps.render(it, view);
      stage.querySelector(sel)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(corps.hint(it, 2, view)).not.toContain("Ça, c"); // une aide demandée ensuite ne le redit pas
      return aides.at(-1);
    };
    expect(apres(impose({ kind: "toucher", cible: "ventre" }), '[data-z="tete"]')).toBe("Ça, c'est la tête. Cherche le ventre. Il est au milieu du corps, au-dessus des jambes.");
    // le nom de ce qu'on cherche n'est pas dit : l'aide a son sujet à elle (« il » serait compris « le pouce »)
    expect(apres(impose({ kind: "devinette", cible: "majeur" }, 3), '[data-z="pouce"]')).toBe("Ça, c'est le pouce. La partie que tu cherches est au milieu des doigts.");
    expect(apres(impose({ kind: "sens", cible: "vue" }, 5), '[data-z="nez"]')).toBe("Ça, c'est le nez. Avec le nez, on sent les odeurs. Cherche ce que tu fermes pour dormir.");
    expect(apres(impose({ kind: "trajet", cible: "pomme" }, 6), '[data-z="foie"]')).toBe("Ça, c'est le foie. La pomme n'y passe pas. La partie que tu cherches est un long tube, entre la gorge et l'estomac.");
    const bulles = impose({ kind: "nommer", cible: "nez" }, 2), autre = bulles.choix!.find((c) => c !== "nez")!;
    expect(apres(bulles, `.vh-reponse[data-t="${autre}"]`)).toBe(`Cette bulle dit… ${C.PARTIE[autre].nom}. Regarde bien, et écoute encore. La partie entourée est au milieu du visage.`);
    const plis = impose({ kind: "nommer", cible: "a-genou" }, 4), faux = plis.choix!.find((c) => c !== "a-genou")!;
    expect(apres(plis, `.vh-reponse[data-t="${faux}"]`)).toEndWith("Le pantin plie au milieu de la jambe.");
    // la troisième aide est un fait sur la bonne réponse : juste après une erreur, il semblerait parler de la bulle touchée
    expect(apres(bulles, `.vh-reponse[data-t="${autre}"]`, 3)).toEndWith("écoute encore. La partie entourée est au milieu du visage.");
    expect(apres(plis, `.vh-reponse[data-t="${faux}"]`, 3)).toEndWith("écoute encore. Le pantin plie au milieu de la jambe.");
  });
  withDom("aucune aide ne commence par « il » ou « elle » quand le nom cherché n'a pas été dit", () => {
    const vus = new Set<string>();
    for (let n = 1; n <= 6; n++) for (const it of items(n, 300)) if (it.kind !== "toucher") {
      const cle = `${it.kind}:${it.figure}:${it.cible}`;
      if (vus.has(cle)) continue;
      vus.add(cle);
      const j = jouer(it);
      for (const k of [2, 3]) {
        const t = corps.hint(it, k, j.view);
        if (k === 2 || it.kind !== "nommer") expect({ kind: it.kind, cible: it.cible, t, pronom: /^(Ils?|Elles?|C'est l|Ce sont|Si tu l|Imagine que tu l)\b/.test(t) && !/^Elle va dans/.test(t) }).toEqual({ kind: it.kind, cible: it.cible, t, pronom: false });
      }
    }
  });
  withDom("le dos : l'enfant est montré de face et de dos ; « les cheveux » : au pluriel", () => {
    const dos = impose({ kind: "toucher", cible: "dos" });
    expect(jouer(dos).stage.querySelectorAll(".mc-figure").length).toBe(2);
    const ch = impose({ kind: "toucher", cible: "nez" }), j = jouer(ch);
    j.toucher('[data-z="cheveux"]');
    expect(j.reps[0].dit).toBe("Ça, ce sont les cheveux. Cherche le nez.");
  });
  withDom("la devinette ne donne pas le nom quand l'enfant se trompe", () => {
    const it = impose({ kind: "devinette", cible: "majeur" }, 3), j = jouer(it);
    expect(it.prompt).toBe("Je suis le plus long des doigts. Qui suis-je ? Touche-moi.");
    j.toucher('[data-z="pouce"]');
    expect(j.reps[0].dit).toBe("Ça, c'est le pouce. Écoute encore. Je suis le plus long des doigts.");
    expect(impose({ kind: "devinette", cible: "cote" }, 6).prompt).toEndWith("Qui sommes-nous ? Touche-nous.");
  });
  withDom("nommer : trois bulles qui parlent, un grand bouton d'écoute chacune ; « Dit tout seul » en mode accompagné", () => {
    const avant = app.data;
    try {
      for (const accompanied of [true, false]) {
        app.data = { settings: { accompanied } } as never;
        const it = impose({ kind: "nommer", cible: "a-genou" }, 4), j = jouer(it);
        const bulles = Array.from(j.stage.querySelectorAll<HTMLElement>(".vh-reponse"));
        expect(bulles.map((b) => b.dataset.say).sort()).toEqual(it.choix!.map((c) => PHRASES_CORPS.bulle(C.PARTIE[c])).sort());
        expect(j.stage.querySelectorAll("[data-ecouter]").length).toBe(3);
        expect(!!j.stage.querySelector("[data-adulte]")).toBe(accompanied);
        const autre = it.choix!.find((c) => c !== it.cible)!;
        j.toucher(`.vh-reponse[data-t="${autre}"]`); j.toucher(`.vh-reponse[data-t="${it.cible}"]`);
        expect(j.reps.map((r) => r.juste)).toEqual([false, true]);
        expect(j.reps[0].dit).toBe(PHRASES_CORPS.cetteBulle(C.PARTIE[autre]));
        // la partie montrée n'a pas de bouton : c'est une image
        expect(!!j.stage.querySelector(".mc-figure .mc-bouton")).toBe(false);
      }
    } finally { app.data = avant; }
  });
  withDom("les sens : toute la main compte pour le toucher ; à l'envers, trois images lues", () => {
    const it = impose({ kind: "sens", cible: "toucher" }, 5), j = jouer(it);
    expect(j.stage.querySelectorAll('[data-figure="main"] .mc-bouton').length).toBe(1);
    expect(j.stage.querySelectorAll('[data-figure="visage"] .mc-bouton').length).toBe(5);
    j.toucher('[data-z="bouche"]'); j.toucher('[data-z="main"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est la bouche. Dans la bouche, la langue sent le goût. Cherche encore." }, { juste: true, dit: undefined }]);
    const q = impose({ kind: "chose", cible: "entendre" }, 5), k = jouer(q);
    expect(k.stage.querySelectorAll("[data-t][data-say]").length).toBe(3);
    k.toucher(`[data-t="${q.images!.find((x) => x.e !== q.chose!.e)!.e}"]`);
    expect(k.reps[0].dit).toEndWith("ça ne fait pas de bruit. Cherche encore.");
    // chaque sens n'accepte que son organe
    for (const s of C.SENS) for (const o of C.SENS) {
      const l = jouer(impose({ kind: "sens", cible: s.id }, 5));
      l.toucher(`[data-z="${o.organe}"]`);
      expect(`${s.id} ${o.organe} ${l.reps[0].juste}`).toBe(`${s.id} ${o.organe} ${o === s}`);
    }
  });
  withDom("la pomme : chaque organe dans l'ordre ; le foie, puis un organe trop loin, ne font pas avancer", async () => {
    const it = impose({ kind: "trajet", cible: "pomme" }, 6), j = jouer(it);
    const attendre = () => new Promise((r) => setTimeout(r, 30));
    const raf = globalThis.requestAnimationFrame;
    (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = undefined;
    try {
      // le doigt posé sur la pomme elle-même, à chaque étape : on redit la question ; ni une erreur, ni la réponse
      const svg = j.stage.querySelector<SVGSVGElement>(".mc-svg")!, sur = () => /translate\(([-\d.]+) ([-\d.]+)\)/.exec(j.stage.querySelector(".mc-pomme")!.getAttribute("transform")!)!.slice(1).map(Number);
      const surLaPomme = () => {
        const [x, y] = sur(), n = j.reps.length, d = j.dits.length, e = j.etapes.length;
        (svg as { getScreenCTM: unknown }).getScreenCTM = () => ({ a: 1, d: 1, e: 0, f: 0 });
        for (const [a, b] of [[0, 0], [14, 10], [-12, 16]]) svg.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x + a, clientY: y + b, detail: 1 }));
        (svg as { getScreenCTM: unknown }).getScreenCTM = () => null;
        expect([j.reps.length - n, j.etapes.length - e, j.dits.length - d]).toEqual([0, 0, 3]);
        expect(new Set(j.dits.splice(d))).toEqual(new Set([C.questionTrajet(e)]));
      };
      surLaPomme();
      // l'organe où elle attend, la bouche : ce n'est pas une erreur non plus
      j.toucher('[data-z="d-bouche"]');
      expect(j.reps).toEqual([]); expect(j.dits).toEqual(["La pomme est dans la bouche. Où va-t-elle après ?"]);
      j.toucher('[data-z="foie"]'); j.toucher('[data-z="gros-intestin"]');
      expect(j.reps.map((r) => r.dit)).toEqual(["Ça, c'est le foie. La pomme n'y passe pas.", "Ça, c'est le gros intestin. La pomme y passe plus tard."]);
      expect(corps.hint(it, 1, j.view)).toBe(it.prompt);
      expect(corps.hint(it, 3, j.view)).toBe("Elle va dans l'œsophage.");
      j.dits.length = 0;
      for (const [i, o] of C.TRAJET.entries()) {
        j.toucher(`[data-z="${o}"]`);
        // pendant que la pomme descend, rien ne répond
        const n = j.reps.length; j.toucher('[data-z="foie"]'); expect(j.reps.length).toBe(n);
        await attendre();
        if (i < C.TRAJET.length - 1) surLaPomme();
        if (i === 1) {
          // chaque étape a sa question, redite par l'oreille et par la première aide ; l'organe où elle attend n'est pas une erreur
          expect(j.etapes.at(-1)).toBe("La pomme est dans l'estomac. Où va-t-elle après ?");
          expect(corps.hint(it, 1, j.view)).toBe("La pomme est dans l'estomac. Où va-t-elle après ?");
          j.toucher('[data-z="estomac"]'); expect(j.reps.length).toBe(n);
          j.toucher('[data-z="d-bouche"]'); expect(j.reps.at(-1)!.dit).toBe("La pomme est déjà passée par là.");
        }
      }
      expect(j.dits.filter((t) => !t.startsWith("La pomme est"))).toEqual(C.TRAJET.slice(0, 4).map((o) => C.ETAPES_TRAJET[o]));
      expect(j.etapes.length).toBe(4);
      expect(j.reps.at(-1)).toEqual({ juste: true, dit: undefined });
      expect(j.reps.length).toBe(4);
      expect(corps.feteDiscrete!(it)).toBe(true);
    } finally { globalThis.requestAnimationFrame = raf; }
  });
  withDom("dans la partie : à chaque organe trouvé, les aides et les erreurs repartent de zéro ; l'exercice entier garde ses comptes", async () => {
    const { activityScreen } = await import("../src/host"), { speech, defaultData } = await import("../src/services");
    const p = { ...(profil() as object), id: "x", stairs: { corps: { level: 6, up: 0, down: 0 } }, log: [], sessions: [], flags: {}, stickers: [], goals: [], stories: [] } as never as { log: { correct: boolean; hints: number }[] };
    const avant = app.data, dites: string[] = [], dit = speech.say.bind(speech), attendre = (ms: number) => new Promise((r) => setTimeout(r, ms)), raf = globalThis.requestAnimationFrame;
    app.data = defaultData(); app.data.profiles = [p as never]; app.data.activeId = "x"; app.startSession();
    (speech as { say: unknown }).say = async (t: string) => { dites.push(t); };
    (globalThis as Record<string, unknown>).__archipelTest = { exercices: 1, corps: [{ kind: "trajet", cible: "pomme" }] };
    (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = undefined;
    try {
      const { el, cleanup } = activityScreen(corps, () => {}, {}); document.body.replaceChildren(el);
      await attendre(40);
      const toucher = (z: string) => el.querySelector(`.mc-bouton[data-z="${z}"]`)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const bouton = (nom: string) => el.querySelector<HTMLElement>(`[aria-label="${nom}"]`)!.click();
      // quatre étapes, une erreur chacune : aucune pause proposée
      for (const o of C.TRAJET.slice(0, 4)) { toucher("foie"); await attendre(5); expect(!!el.querySelector(".overlay")).toBe(false); toucher(o); await attendre(20); }
      // l'oreille, puis l'aide de Plume : la question de cette étape, et l'aide recommence au premier rang
      dites.length = 0; bouton("Réécouter la consigne"); bouton("Demander un indice à Plume"); bouton("Demander un indice à Plume");
      expect(dites).toEqual(["La pomme est dans le gros intestin. Où va-t-elle après ?", "La pomme est dans le gros intestin. Où va-t-elle après ?", "La partie que tu cherches est tout en bas, à la fin du chemin."]);
      toucher("rectum"); await attendre(20);
      expect(p.log.map((x) => x.correct)).toEqual([false]); // la première réponse compte, une seule fois
      cleanup();
    } finally { (speech as { say: unknown }).say = dit; delete (globalThis as Record<string, unknown>).__archipelTest; globalThis.requestAnimationFrame = raf; app.session = null; app.data = avant; }
  });
  withDom("quatre aides pour chaque exercice ; la quatrième montre la réponse, et toutes ont leur voix prévue", () => {
    const prevues = new Set(voiceLines().map((x) => x.text));
    for (let n = 1; n <= 6; n++) {
      const vus = new Set<string>();
      for (const it of items(n, 400)) {
        const cle = `${it.kind}:${it.figure}:${it.cible}`;
        if (vus.has(cle)) continue;
        vus.add(cle);
        const j = jouer(it);
        for (const t of [it.prompt, corps.success!(it), ...[1, 2, 3, 4].map((k) => corps.hint(it, k, j.view))]) expect({ cle, t, prevue: prevues.has(t) }).toEqual({ cle, t, prevue: true });
        // ce qui brille est bien la réponse, et rien d'autre
        const bon = it.kind === "sens" ? C.SENS.find((x) => x.id === it.cible)!.organe : it.kind === "chose" ? it.chose!.e : it.kind === "trajet" ? C.TRAJET[0] : it.cible;
        expect({ cle, brille: [...new Set(Array.from(j.stage.querySelectorAll<HTMLElement>(".glow")).map((x) => x.getAttribute("data-z") ?? x.getAttribute("data-t")))] }).toEqual({ cle, brille: [bon] });
        // la réponse écartée par la troisième aide n'est jamais la bonne
        const palis = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((x) => x.style.opacity === "0.25").map((x) => x.dataset.t);
        expect({ cle, palis: palis.length, bon: palis.includes(bon) }).toEqual({ cle, palis: it.kind === "nommer" || it.kind === "chose" ? 1 : 0, bon: false });
        expect(corps.tip(it).length).toBeGreaterThan(20);
      }
    }
  });
  withDom("« Comment ça s'appelle ? » : c'est bien la partie demandée qui est entourée ; sur le pantin, celle qui plie", () => {
    for (const { figure, cible } of Object.values(CIBLES).flat()) {
      const it = impose({ kind: "nommer", cible, figure }, 3), j = jouer(it), contour = j.stage.querySelector(".mc-contour")!;
      if (figure === "pantin") {
        const p = ELEMENTS["corps/pantin-tronc"].pivots!, a = cible.slice(2);
        expect([Number(contour.getAttribute("cx")), Number(contour.getAttribute("cy"))]).toEqual([...(p[`${a}-g`] ?? p[a])]);
      } else expect(`${figure} ${cible} ${contour.getAttribute("d")}`).toBe(`${figure} ${cible} ${S.zonesDe(figure).find((z) => z.id === cible)!.formes.map(C.cheminDe).join("")}`);
    }
  });
  withDom("le centre de chaque bouton tombe sur sa partie (c'est là qu'appuie un lecteur d'écran), et fait au moins 80 points", () => {
    for (const f of FIGS) {
      const el = f === "pantin" ? S.pantin({ toucher: () => {} }) : S.figure(f, { toucher: () => {} }), zones = S.zonesDe(f);
      document.body.replaceChildren(el.el);
      const boutons = Array.from(el.svg.querySelectorAll(".mc-bouton"));
      expect(boutons.length).toBe(zones.filter((z) => !z.muette).length);
      for (const b of boutons) {
        const n = (k: string) => Number(b.firstElementChild!.getAttribute(k)), x = n("x") + n("width") / 2, y = n("y") + n("height") / 2, id = b.getAttribute("data-z")!;
        expect(b.childElementCount).toBe(1); // le contour est à côté, pas dedans : il déplacerait le centre
        expect(b.nextElementSibling!.getAttribute("class")).toBe("mc-cerne");
        expect(Math.min(n("width"), n("height"))).toBeGreaterThanOrEqual(80);
        const z = C.zoneTouchee(zones, x, y, { pres: 24, loin: C.FIGURES[f].loin ?? 44 })?.id;
        expect(`${f} ${id} ${z}`).toBe(`${f} ${id} ${id}`);
      }
    }
  });
  withDom("le pantin plie du côté du doigt ; le bois entre deux articulations est nommé, et rien ne plie", async () => {
    const raf = globalThis.requestAnimationFrame;
    for (const [k, c, l] of [[0, "g", "d"], [1, "d", "g"]] as const) {
      const j = jouer(impose({ kind: "toucher", cible: "a-coude" }, 4)), cote = Array.from(j.stage.querySelectorAll('.mc-bouton[data-z="a-genou"]')), plis: Record<string, string> = {};
      cote.sort((a, b) => Number(a.firstElementChild!.getAttribute("x")) - Number(b.firstElementChild!.getAttribute("x")));
      cote[k].dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 320));
      for (const s of ["g", "d"]) plis[s] = j.stage.querySelector(`[data-a="genou-${s}"]`)!.getAttribute("transform")!;
      expect(`${c} ${/^rotate\(-?0(\.0)? /.test(plis[c])} ${/^rotate\(-?0(\.0)? /.test(plis[l])}`).toBe(`${c} false true`);
    }
    globalThis.requestAnimationFrame = raf;
    const m = jouer(impose({ kind: "toucher", cible: "a-coude" }, 4));
    m.toucher('[data-z="p-jambe"]');
    expect(m.reps[0].dit).toBe("Ça, c'est une jambe. Cherche un coude.");
  });
  withDom("l'intérieur du corps : le cœur ne bat que quand on le touche (sinon, il se montrerait)", () => {
    const j = jouer(impose({ kind: "devinette", cible: "coeur" }, 6));
    expect(!!j.stage.querySelector(".mc-vit")).toBe(false);
    j.toucher('[data-z="poumons"]');
    expect(Array.from(j.stage.querySelectorAll(".mc-vit")).map((x) => x.getAttribute("data-o"))).toEqual(["poumons"]);
  });
  withDom("la gym du pantin : trois mouvements différents, puis la partie se termine", async () => {
    const dits: string[] = [], sc = S.gymPantin(makeRng(4), async (t) => { dits.push(t); });
    document.body.replaceChildren(sc.el);
    expect(sc.texte).toStartWith("Et maintenant, fais comme le pantin !");
    const ok = sc.el.querySelector<HTMLElement>(".mc-gym-ok")!, faits = () => sc.el.querySelectorAll(".mc-gym-points .fait").length;
    await new Promise((r) => setTimeout(r, 340));
    ok.click(); ok.click(); // un double appui ne saute pas un mouvement
    expect(faits()).toBe(1);
    for (let i = 0; i < 2; i++) { await new Promise((r) => setTimeout(r, 720)); ok.click(); }
    await sc.fin;
    expect(dits.length).toBe(2);
    expect(new Set([sc.texte, ...dits, S.MOUVEMENTS_GYM[0].dit]).size).toBeGreaterThan(1);
  });
  withDom("les gommettes : une par sujet, chacune avec son dessin", () => {
    for (const s of corps.skills) {
      const g = corps.sticker({ last: { skill: s } } as never, null as never);
      expect(g.svg).toContain("<image");
      expect(g.kind).toBe("corps");
    }
    expect(corps.sticker({ last: null } as never, null as never).ref).toBe("enfant");
  });
});
