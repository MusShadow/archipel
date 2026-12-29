import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 1 : « J'écris avec Mona » (Mots) et « Les chiffres de Basile » (Nombres). Les niveaux et leurs
// contenus, la lecture d'un chiffre écrit sans modèle, les nombres de 10 à 20, le prénom (jamais dit, jamais gardé),
// et le tracé dans une activité (src/activities/trace_commun.ts) : un trait à l'envers d'une capitale passe sans
// erreur, une lettre attachée à l'envers est un essai, trois traits loin du modèle font un essai.
// Le parcours tests/e2e/ecrire.py joue les deux activités au doigt dans Chrome.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { makeRng, SKILLS } = await import("../src/core");
const { chiffres, voiceLines: lignesChiffres, MOTS_NOMBRES, chiffreStickerSVG } = await import("../src/activities/chiffres");
const { ecrire, voiceLines: lignesEcrire, CAPITALES_NIVEAU, MOTS_CURSIFS, lettreStickerSVG } = await import("../src/activities/ecrire");
const { glyphe, echantillon, nombreATracer, verifierChiffre, LISTE_CHIFFRES } = await import("../src/traces");
const { cursiveSurPlanche, FAMILLES_CURSIVES } = await import("../src/cursive");
const { tracer, seanceDe, PHRASES_TRACE, phrasesTrace, TOL_MIN_PX } = await import("../src/activities/trace_commun");
const { CADRE_PLANCHE, PlancheTrace } = await import("../src/screens/planche");
type Pt = [number, number];

const profil = (name = "Lou") => ({ name, vus: {} }) as never;
const ctx = (graine: number, name = "Lou", now = Date.UTC(2026, 11, 22, 10)) => ({ profile: profil(name), rng: makeRng(graine), known: new Set<string>(), now });
const items = <T>(mod: { generate(l: number, c: never): T }, level: number, n = 300, name?: string) =>
  Array.from({ length: n }, (_, i) => mod.generate(level, ctx(i + 1, name) as never));

describe("les chiffres de Basile", () => {
  test("niveaux 1 à 3 : les chiffres de 1 à 3, puis jusqu'à 6, puis jusqu'à 9 ; tracer et relier", () => {
    for (const [level, max] of [[1, 3], [2, 6], [3, 9]] as const) {
      const its = items(chiffres, level);
      expect(new Set(its.map((x) => x.kind))).toEqual(new Set(["tracer", "relier"]));
      for (const it of its) { expect(it.n).toBeGreaterThanOrEqual(1); expect(it.n).toBeLessThanOrEqual(max); }
      // les chiffres nouveaux du niveau ont le guide fort et la démonstration ; les anciens, le guide léger
      for (const it of its.filter((x) => x.kind === "tracer")) expect(it.guide).toBe(it.n > max - 3 ? "fort" : "leger");
    }
  });
  test("relier : trois paniers, dont le bon, sans doublon, dans les nombres du niveau", () => {
    for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(chiffres, level).filter((x) => x.kind === "relier")) {
      expect(it.choix).toHaveLength(3);
      expect(new Set(it.choix).size).toBe(3);
      expect(it.choix).toContain(it.n);
      for (const c of it.choix!) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(level <= 3 ? level * 3 : 20); }
    }
  });
  test("niveau 4 : compter puis écrire (de 1 à 9) ; niveau 5 : le zéro, une fois sur deux ; niveau 6 : de 10 à 20", () => {
    const n4 = items(chiffres, 4);
    expect(n4.filter((x) => x.kind === "ecrire").length).toBeGreaterThan(120);
    for (const it of n4) { expect(it.n).toBeGreaterThanOrEqual(1); expect(it.n).toBeLessThanOrEqual(9); }
    const n5 = items(chiffres, 5);
    const zeros = n5.filter((x) => x.n === 0);
    expect(zeros.length).toBeGreaterThan(110);
    expect(new Set(zeros.map((x) => x.kind))).toEqual(new Set(["tracer", "relier", "ecrire"]));
    for (const it of items(chiffres, 6)) { expect(it.n).toBeGreaterThanOrEqual(10); expect(it.n).toBeLessThanOrEqual(20); expect(["tracer", "relier"]).toContain(it.kind); }
  });
  test("chaque exercice a une compétence de l'activité, et une consigne qui dit le nombre en lettres", () => {
    for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(chiffres, level, 60)) {
      expect(chiffres.skills).toContain(it.skill);
      expect(SKILLS.find((s) => s.id === it.skill)?.activity).toBe("chiffres");
      if (it.kind === "tracer") expect(it.prompt).toContain(MOTS_NOMBRES[it.n]);
      expect(it.prompt).not.toMatch(/\d/);
    }
  });
  test("10 à 20 : les deux chiffres côte à côte, à leur taille, sur une planche plus large", () => {
    for (let n = 10; n <= 20; n++) {
      const g = nombreATracer(n)!;
      const [a, b] = [...String(n)].map((c) => glyphe(c)!);
      expect(g.prims.length).toBe(a.prims.length + b.prims.length);
      const xs = g.prims.flatMap((p) => echantillon(p).pts.map((q) => q[0]));
      const l = g.cadre?.l ?? 116;
      expect(Math.min(...xs)).toBeGreaterThan(-8 + 4);
      expect(Math.max(...xs)).toBeLessThan(-8 + l - 4);
      // le premier chiffre est à gauche du deuxième
      const fin1 = Math.max(...g.prims.slice(0, a.prims.length).flatMap((p) => echantillon(p).pts.map((q) => q[0])));
      const debut2 = Math.min(...g.prims.slice(a.prims.length).flatMap((p) => echantillon(p).pts.map((q) => q[0])));
      expect(debut2 - fin1).toBeGreaterThan(8);
    }
    expect(nombreATracer(7)).toEqual(glyphe("7"));
  });
  test("écrire sans modèle : chaque chiffre bien écrit est lu juste ; un autre chiffre n'est jamais pris pour lui", () => {
    const traits = (c: string, k = 1, dx = 0): Pt[][] => glyphe(c)!.prims.map((p) => echantillon(p).pts.map(([x, y]) => [50 + (x - 50) * k + dx, 50 + (y - 50) * k] as Pt));
    for (const c of LISTE_CHIFFRES) {
      expect(verifierChiffre(traits(c), c)).toBe("juste");
      expect(verifierChiffre(traits(c, 0.6, 12), c)).toBe("juste"); // plus petit, à côté
      for (const autre of LISTE_CHIFFRES) if (autre !== c) expect(verifierChiffre(traits(autre), c)).not.toBe("juste");
    }
    // le 1 en simple barre, le 7 barré : d'autres façons de les écrire, justes aussi
    expect(verifierChiffre([echantillon({ t: "path", d: "M50 14 L50 86" }).pts], "1")).toBe("juste");
    expect(verifierChiffre(["M28 12 L72 12 L42 88", "M40 52 L66 52"].map((d) => echantillon({ t: "path", d }).pts), "7")).toBe("juste");
    // rien, ou un point : rien d'écrit
    expect(verifierChiffre([], "3")).toBe("vide");
    expect(verifierChiffre([[[40, 40], [41, 41]]], "3")).toBe("vide");
    // penchés d'environ 11° (relecture du lot 1 : un 1 penché était lu 7), ou avec une petite tache à côté : justes aussi
    const penche = (c: string, k: number): Pt[][] => glyphe(c)!.prims.map((p) => echantillon(p).pts.map(([x, y]) => [x - k * (y - 50), y] as Pt));
    for (const c of LISTE_CHIFFRES) for (const k of [0.2, -0.2]) expect({ c, k, v: verifierChiffre(penche(c, k), c) }).toEqual({ c, k, v: "juste" });
    for (const c of ["1", "3", "4", "5", "7"]) expect({ c, v: verifierChiffre([...traits(c), [[92, 92], [93, 94]]], c) }).toEqual({ c, v: "juste" });
    // un gribouillis serré sur toute la planche n'est pas un chiffre
    const grib: Pt[] = Array.from({ length: 120 }, (_, i) => [20 + ((i * 37) % 60), 15 + (i % 12) * 6]);
    expect(verifierChiffre([grib], "8")).not.toBe("juste");
  });
  test("toutes les phrases du tracé, avec Basile comme avec Mona, ont leur ligne dans la liste de la voix", () => {
    const basile = new Set(lignesChiffres().map((x) => x.text)), mona = new Set(lignesEcrire().map((x) => x.text));
    for (const t of phrasesTrace("Basile")) expect({ t, ok: basile.has(t) }).toEqual({ t, ok: true });
    for (const t of phrasesTrace("Mona")) expect({ t, ok: mona.has(t) }).toEqual({ t, ok: true });
    // aucune phrase ne dit « allé » ou « prêt » : elles valent pour une fille comme pour un garçon
    for (const t of [...phrasesTrace("Mona"), ...phrasesTrace("Basile")]) expect(t).not.toMatch(/\b(allé|prêt|content|parti)\b/);
    // ni « il » ni « elle » pour l'hôte : les mêmes phrases servent à Mona (elle) et à Basile (il)
    for (const hote of ["Mona", "Basile"] as const) for (const t of phrasesTrace(hote).filter((x) => x.includes(hote))) expect(t).not.toMatch(/\b(il|elle)\b/i);
  });
  test("gommette : le dernier chiffre, dessiné ; toutes les phrases ont leur ligne dans la liste de la voix", () => {
    expect(chiffreStickerSVG("4")).toContain(glyphe("4")!.prims.map((p) => (p.t === "path" ? p.d : ""))[0]);
    const lignes = new Set(lignesChiffres().map((x) => x.text));
    for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(chiffres, level, 120)) {
      expect(lignes.has(it.prompt)).toBe(true);
      expect(lignes.has(chiffres.success!(it))).toBe(true);
    }
  });
});

describe("J'écris avec Mona", () => {
  test("niveaux 1 à 3 : les capitales en traits droits, puis obliques, puis rondes ; les nouvelles avec le guide fort", () => {
    for (const level of [1, 2, 3]) {
      const avant = Object.entries(CAPITALES_NIVEAU).filter(([k]) => Number(k) < level).flatMap(([, l]) => l);
      for (const it of items(ecrire, level)) {
        expect([...avant, ...CAPITALES_NIVEAU[level]]).toContain(it.cible);
        if (it.kind === "tracer") expect(it.guide).toBe(CAPITALES_NIVEAU[level].includes(it.cible) ? "fort" : "leger");
      }
    }
    expect(new Set(items(ecrire, 1).map((x) => x.kind))).toEqual(new Set(["tracer"]));
    // les 26 capitales sont tracées aux niveaux 1 à 3, chacune une fois
    expect(Object.values(CAPITALES_NIVEAU).flat().sort()).toEqual([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]);
  });
  test("une lettre, trois écritures : trois choix en minuscules, dont la bonne ; la cursive aux niveaux 5 et 6", () => {
    for (const level of [2, 3, 4, 5, 6]) for (const it of items(ecrire, level).filter((x) => x.kind === "retrouver")) {
      expect(it.choix).toHaveLength(3);
      expect(new Set(it.choix).size).toBe(3);
      expect(it.choix).toContain(it.cible.toLowerCase());
      expect(it.ecriture).toBe(level >= 5 ? "cursive" : "script");
      if (level >= 5) for (const c of it.choix!) expect(cursiveSurPlanche(c)).not.toBeNull();
    }
  });
  test("le prénom (niveau 4) : affiché lettre par lettre, jamais dans la consigne ni dans l'identité, une fois par jour", () => {
    const its = items(ecrire, 4, 200, "Léa-Lou");
    const pre = its.filter((x) => x.kind === "prenom");
    expect(pre.length).toBeGreaterThan(50);
    for (const it of pre) {
      expect(it.caracteres).toEqual(["L", "É", "A", "-", "L", "O", "U"]);
      expect(it.prompt).not.toMatch(/Léa|Lou|LÉA/i);
      const id = ecrire.identity!(it);
      expect(id).toBe("prenom:2026-12-22");
      expect(id).not.toMatch(/L[ée]a|Lou/i);
    }
    // le lendemain, le prénom revient (une autre identité)
    const demain = ecrire.generate(4, { ...ctx(3, "Lou"), now: Date.UTC(2026, 11, 23, 10) } as never);
    if (demain.kind === "prenom") expect(ecrire.identity!(demain)).toBe("prenom:2026-12-23");
    // un prénom avec un caractère sans modèle : pas d'exercice du prénom (les capitales en révision)
    expect(items(ecrire, 4, 100, "Æsa").some((x) => x.kind === "prenom")).toBe(false);
    // la gommette du prénom ne garde pas le prénom
    expect(ecrire.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: pre[0], learned: [] }, ctx(1) as never).ref).toBe("prenom");
  });
  test("cursive : la boucle au niveau 5, les ronds et les ponts au niveau 6, et des mots faits de ces lettres", () => {
    for (const it of items(ecrire, 5)) if (it.kind === "cursive") expect(FAMILLES_CURSIVES.boucle).toContain(it.cible as never);
    const n6 = items(ecrire, 6);
    expect(new Set(n6.map((x) => x.kind))).toEqual(new Set(["cursive", "mot", "retrouver"]));
    const permises = new Set([...FAMILLES_CURSIVES.boucle, ...FAMILLES_CURSIVES.ronds, ...FAMILLES_CURSIVES.ponts, "é"]);
    for (const m of MOTS_CURSIFS) {
      for (const c of m) expect(permises.has(c)).toBe(true);
      const g = cursiveSurPlanche(m)!;
      expect(g).not.toBeNull();
      expect(g.corps).toBeGreaterThanOrEqual(20); // assez grand pour le doigt
    }
  });
  test("les lettres ne sont jamais nommées par la voix ; toutes les phrases ont leur ligne dans la liste de la voix", () => {
    const lignes = new Set(lignesEcrire().map((x) => x.text));
    for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(ecrire, level, 150)) {
      expect(lignes.has(it.prompt)).toBe(true);
      expect(lignes.has(ecrire.success!(it))).toBe(true);
      if (it.kind !== "mot") expect(it.prompt.split(/[\s,.!?;:'’«»]+/)).not.toContain(it.cible);
    }
    for (const t of Object.values(PHRASES_TRACE)) expect(lignes.has(typeof t === "string" ? t : t("Mona"))).toBe(true);
  });
  test("gommettes : une capitale, une lettre attachée, l'étiquette du prénom", () => {
    expect(lettreStickerSVG("E")).toContain("<path");
    expect(lettreStickerSVG("c:e")).toContain("<path");
    expect(lettreStickerSVG("prenom")).toContain("<rect");
  });
});

// ---------- Le tracé dans une activité ----------
let horloge = 1000;
function evt(el: Element, type: string, x: number, y: number) {
  const e = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0, clientX: x, clientY: y, width: 20, height: 20 });
  Object.defineProperty(e, "timeStamp", { value: (horloge += 16) });
  el.dispatchEvent(e);
}
function trait(el: Element, pts: Pt[]) {
  evt(el, "pointerdown", pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) evt(el, "pointermove", p[0], p[1]);
  evt(el, "pointerup", pts[pts.length - 1][0], pts[pts.length - 1][1]);
}
// Une scène et une vue d'activité qui notent ce que l'hôte reçoit ; la planche mesure 116 px (un pixel par unité).
function scene() {
  const stage = document.createElement("div");
  document.body.replaceChildren(stage);
  const dit: string[] = [], reponses: { ok: boolean; retry?: string }[] = [];
  let aides = 0;
  const view = {
    stage, rng: makeRng(1), hintStep: () => aides, say: (t: string) => { dit.push(t); return Promise.resolve(); },
    answer: (ok: boolean, _el?: Element | null, retry?: string) => { reponses.push({ ok, retry }); if (!ok && reponses.filter((r) => !r.ok).length >= 2) aides++; },
  };
  return { stage, view: view as never, dit, reponses };
}
function poser(stage: HTMLElement) {
  const el = stage.querySelector<HTMLElement>(".planche")!;
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 116, height: 116, right: 116, bottom: 116, x: 0, y: 0, toJSON() {} }) as DOMRect;
  return el;
}
const ecran = (q: Pt): Pt => [q[0] - CADRE_PLANCHE.x, q[1] - CADRE_PLANCHE.y];
const traitDe = (g: { prims: never[] } | { prims: unknown[] }, i: number) => echantillon((g as { prims: never[] }).prims[i]).pts.map(ecran);

describe("le tracé dans une activité", () => {
  withDom("une capitale suivie au doigt : réussie, une seule réponse juste", () => {
    const { stage, view, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("L")!;
    tracer(view, zone, g, { hote: "Mona", guide: "fort" });
    const el = poser(stage);
    trait(el, traitDe(g, 0));
    expect(reponses).toEqual([]);
    trait(el, traitDe(g, 1));
    expect(reponses).toEqual([{ ok: true, retry: undefined }]);
  });
  withDom("capitale : un trait fait à l'envers passe sans erreur ; le crayon remontre le geste", () => {
    const { stage, view, reponses, dit } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("L")!;
    tracer(view, zone, g, { hote: "Mona", guide: "fort" });
    const el = poser(stage);
    trait(el, [...traitDe(g, 0)].reverse());
    expect(dit).toContain(PHRASES_TRACE.envers("Mona"));
    expect(seanceDe(stage)!.planche.enDemo).toBe(true);
    trait(el, traitDe(g, 1));
    expect(reponses).toEqual([{ ok: true, retry: undefined }]);
  });
  withDom("capitale ou chiffre d'un seul trait fait à l'envers : Mona remontre le geste, puis c'est réussi, sans erreur", async () => {
    const mm = globalThis.matchMedia;
    globalThis.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as never;
    try {
      for (const c of ["O", "8"]) {
        const { stage, view, reponses, dit } = scene();
        const zone = document.createElement("div"); stage.appendChild(zone);
        const g = glyphe(c)!;
        tracer(view, zone, g, { hote: "Mona", guide: "fort" });
        const el = poser(stage);
        trait(el, [...traitDe(g, 0)].reverse());
        expect(dit).toContain(PHRASES_TRACE.envers("Mona"));
        expect(reponses).toEqual([]); // la réussite attend la démonstration
        expect(seanceDe(stage)!.planche.enDemo).toBe(true);
        await new Promise((r) => setTimeout(r, 1400));
        expect({ c, reponses }).toEqual({ c, reponses: [{ ok: true, retry: undefined }] });
      }
    } finally { globalThis.matchMedia = mm; }
  });
  withDom("la tolérance garde au moins 30 px à l'écran dans une activité (une petite planche), pas sur la page d'essai", () => {
    const p = new PlancheTrace();
    document.body.appendChild(p.el);
    Object.defineProperty(p.el, "clientWidth", { value: 300, configurable: true });
    p.tol = 4.5;
    expect(p.tolEff).toBe(4.5); // sans minimum (la page d'essai)
    p.tolMinPx = TOL_MIN_PX;
    expect(p.tolEff).toBeCloseTo((30 * CADRE_PLANCHE.l) / 300, 1);
    p.tol = 20;
    expect(p.tolEff).toBe(20);
  });
  withDom("écrire sans modèle : une écriture illisible ne compte pas d'erreur ; la deuxième fois, Basile montre le chiffre", () => {
    const { stage, view, reponses, dit } = scene();
    const it = chiffres.generate(4, ctx(9) as never);
    chiffres.render({ ...it, kind: "ecrire", n: 6, prompt: "" }, view);
    const el = poser(stage);
    const grib: Pt[] = Array.from({ length: 80 }, (_, i) => [30 + ((i * 37) % 50), 20 + (i % 10) * 7]);
    trait(el, grib);
    stage.querySelector<HTMLElement>(".round.ok")!.click();
    trait(el, grib);
    stage.querySelector<HTMLElement>(".round.ok")!.click();
    expect(reponses.filter((r) => !r.ok)).toEqual([]);
    expect(dit[0]).toBe("Je n'arrive pas bien à lire ton chiffre. Écris-le encore, bien grand.");
    expect(dit[1]).toContain("Regarde : voici le chiffre six.");
    expect(stage.querySelector(".ch-modele svg")).not.toBeNull();
    expect(stage.querySelector('[aria-label="Effacer mon dernier trait"]')).not.toBeNull();
  });
  withDom("écrire sans modèle, avec l'hôte : les écritures illisibles suivantes demandent l'aide 3, puis l'aide 4 (comptées)", () => {
    const { stage, view, reponses } = scene();
    const aides: number[] = [];
    (view as { aide?: (n: number) => void }).aide = (n) => aides.push(n);
    const it = chiffres.generate(4, ctx(9) as never);
    chiffres.render({ ...it, kind: "ecrire", n: 6, prompt: "" }, view);
    const el = poser(stage);
    const grib: Pt[] = Array.from({ length: 80 }, (_, i) => [30 + ((i * 37) % 50), 20 + (i % 10) * 7]);
    for (let k = 0; k < 3; k++) { trait(el, grib); stage.querySelector<HTMLElement>(".round.ok")!.click(); }
    expect(aides).toEqual([3, 4]);
    expect(reponses).toEqual([]);
  });
  withDom("la gomme de l'écriture libre retire le dernier trait seulement", () => {
    const p = new PlancheTrace();
    document.body.appendChild(p.el);
    p.el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 116, height: 116, right: 116, bottom: 116, x: 0, y: 0, toJSON() {} }) as DOMRect;
    p.libre = true; p.montrer(glyphe("4")!, "aucun"); p.actif = true;
    trait(p.el, [[40, 20], [40, 60]]); trait(p.el, [[60, 20], [60, 60]]);
    expect(p.encre).toHaveLength(2);
    p.retirerDernier();
    expect(p.encre.map((t) => t.pts[0])).toEqual([[32, 12]]);
  });
  withDom("cursive : une lettre faite à l'envers est un essai ; la planche s'efface, le crayon remontre", () => {
    const { stage, view, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = cursiveSurPlanche("e")!;
    tracer(view, zone, g, { hote: "Mona", guide: "fort", tol: g.tol });
    const el = poser(stage);
    trait(el, [...traitDe(g, 0)].reverse());
    expect(reponses).toEqual([{ ok: false, retry: PHRASES_TRACE.enversCursive("Mona") }]);
    const s = seanceDe(stage)!;
    expect(s.planche.encre).toHaveLength(0);
    expect(s.planche.enDemo).toBe(true);
    // la même lettre, dans le bon sens : réussie
    trait(el, traitDe(g, 0));
    expect(reponses[1]).toEqual({ ok: true, retry: undefined });
  });
  withDom("trois traits loin du modèle font un essai (le premier et le deuxième s'effacent sans compter)", () => {
    const { stage, view, reponses, dit } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    tracer(view, zone, glyphe("I")!, { hote: "Basile", guide: "fort" });
    const el = poser(stage);
    const loin: Pt[] = [[8, 100], [20, 104], [30, 108]];
    trait(el, loin); trait(el, loin);
    expect(reponses).toEqual([]);
    expect(dit.filter((t) => t === PHRASES_TRACE.loinFort)).toHaveLength(2);
    trait(el, loin);
    expect(reponses).toEqual([{ ok: false, retry: PHRASES_TRACE.remontre }]);
  });
  withDom("l'enfant peut tracer pendant la démonstration (« suis le crayon ») ; la réussite arrête la planche", () => {
    const { stage, view, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("T")!;
    tracer(view, zone, g, { hote: "Mona", guide: "fort", demo: true });
    const el = poser(stage);
    const s = seanceDe(stage)!;
    expect(s.planche.enDemo).toBe(true);
    trait(el, traitDe(g, 0)); trait(el, traitDe(g, 1));
    expect(reponses).toEqual([{ ok: true, retry: undefined }]);
    expect(s.planche.actif).toBe(false);
    s.planche.arreterDemo();
    expect(s.planche.actif).toBe(false);
  });
  withDom("les aides de Plume : le point vert, puis le crayon montre le trait suivant, puis tout, en guide fort", () => {
    const { stage, view } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    tracer(view, zone, glyphe("E")!, { hote: "Mona", guide: "leger" });
    poser(stage);
    const s = seanceDe(stage)!;
    expect(s.aide(1)).toBe(PHRASES_TRACE.aide1Leger);
    expect(s.aide(2)).toBe(PHRASES_TRACE.aide2("Mona"));
    expect(s.guide).toBe("fort");
    expect(s.planche.enDemo).toBe(true);
    expect(s.aide(4)).toBe(PHRASES_TRACE.aide4("Mona"));
  });
  // Validation finale de la livraison 6 (retour du propriétaire, 29 décembre) : un bouton pour refaire l'écriture quand le
  // geste est raté.
  const boutonRefaire = (stage: HTMLElement) => stage.querySelector<HTMLButtonElement>(".tr-refaire")!;
  withDom("« Recommencer » efface l'encre et remontre le geste : ni erreur, ni aide ; la lettre refaite est réussie", () => {
    const { stage, view, reponses, dit } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("N")!;
    tracer(view, zone, g, { hote: "Mona", guide: "fort", demo: true });
    const el = poser(stage), s = seanceDe(stage)!, b = boutonRefaire(stage);
    expect(b.getAttribute("aria-label")).toBe("Recommencer");
    // le premier trait est bon ; le deuxième est raté, mais assez près du modèle pour rester
    trait(el, traitDe(g, 0));
    trait(el, ([[30, 14], [48, 50], [60, 52]] as Pt[]).map(ecran));
    expect(s.planche.encre).toHaveLength(2);
    expect(s.planche.faits).toEqual([true, false]);
    s.planche.arreterDemo();
    b.click();
    expect(s.planche.encre).toEqual([]);
    expect(s.planche.faits).toEqual([false, false]);
    expect(s.planche.enDemo).toBe(true); // le crayon remontre toute la lettre
    expect(dit[dit.length - 1]).toBe(PHRASES_TRACE.recommence("Mona"));
    expect(reponses).toEqual([]);
    expect((view as { hintStep(): number }).hintStep()).toBe(0);
    trait(el, traitDe(g, 0)); trait(el, traitDe(g, 1));
    expect(reponses).toEqual([{ ok: true, retry: undefined }]);
    // la lettre est réussie : le bouton ne fait plus rien
    const n = dit.length;
    b.click();
    expect(dit).toHaveLength(n);
    expect(s.planche.encre).toHaveLength(2);
  });
  withDom("« Recommencer » sur une lettre en révision (sans démonstration) : la feuille est blanche, à l'enfant de se souvenir", () => {
    const { stage, view, dit } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("E")!;
    tracer(view, zone, g, { hote: "Basile", guide: "leger" });
    const el = poser(stage), s = seanceDe(stage)!;
    trait(el, traitDe(g, 0));
    boutonRefaire(stage).click();
    expect(s.planche.encre).toEqual([]);
    expect(s.planche.enDemo).toBe(false);
    expect(s.planche.actif).toBe(true);
    expect(dit).toEqual([PHRASES_TRACE.recommenceSeul]);
  });
  withDom("le doigt levé au coin du V, puis plus rien : Mona dit de continuer (le trait n'est pourtant pas fini)", async () => {
    const { stage, view, dit } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const vrai = globalThis.setTimeout, g = glyphe("V")!;
    globalThis.setTimeout = ((f: () => void, ms = 0, ...a: never[]) => vrai(f, ms / 100, ...a)) as never; // cent fois plus vite
    try {
      tracer(view, zone, g, { hote: "Mona", guide: "fort" });
      const el = poser(stage), t = traitDe(g, 0);
      trait(el, t.slice(0, Math.floor(t.length / 2) + 1));
      await new Promise((r) => vrai(r, 120));
      expect(dit).toEqual([PHRASES_TRACE.continue]);
    } finally { globalThis.setTimeout = vrai; }
  });
  withDom("la relance ne coupe jamais Plume : elle attend la fin de la phrase demandée ; une aide demandée l'annule", async () => {
    const { speech } = await import("../src/services");
    const vrai = globalThis.setTimeout, g = glyphe("V")!, parle = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(speech), "parle")!;
    globalThis.setTimeout = ((f: () => void, ms = 0, ...a: never[]) => vrai(f, ms / 100, ...a)) as never;
    let enCours = true;
    Object.defineProperty(speech, "parle", { configurable: true, get: () => enCours });
    try {
      const { stage, view, dit } = scene();
      const zone = document.createElement("div"); stage.appendChild(zone);
      const s = tracer(view, zone, g, { hote: "Mona", guide: "fort" });
      const el = poser(stage), t = traitDe(g, 0), jambe = t.slice(0, Math.floor(t.length / 2) + 1);
      trait(el, jambe);
      await new Promise((r) => vrai(r, 150));
      expect(dit).toEqual([]); // l'enfant réécoute la consigne : on la laisse finir
      enCours = false;
      await new Promise((r) => vrai(r, 60));
      expect(dit).toEqual([PHRASES_TRACE.continue]);
      dit.length = 0; s.suivant(g);
      trait(el, jambe); expect(s.aide(1)).toBe(PHRASES_TRACE.aide1);
      await new Promise((r) => vrai(r, 120));
      expect(dit).toEqual([]);
    } finally { globalThis.setTimeout = vrai; delete (speech as unknown as Record<string, unknown>).parle; expect(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(speech), "parle")).toEqual(parle); }
  });
  // Relecture indépendante (deuxième passage) : un S en cinq bouts, tout à l'encre, n'était jamais fini, et Plume disait qu'il
  // manquait un trait.
  const couper = (t: Pt[], n: number) => Array.from({ length: n }, (_, i) => t.slice(Math.round((i * (t.length - 1)) / n), Math.round(((i + 1) * (t.length - 1)) / n) + 1));
  withDom("une lettre faite en petits bouts : on montre le geste sans compter d'erreur ; la deuxième fois, elle est acceptée", () => {
    const { stage, view, dit, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("S")!, s = tracer(view, zone, g, { hote: "Mona", guide: "fort" });
    const el = poser(stage), bouts = couper(traitDe(g, 0), 5);
    bouts.forEach((b, i) => { expect(dit).toEqual([]); trait(el, b); expect(s.planche.encre).toHaveLength(i < 4 ? i + 1 : 0); });
    expect(dit).toEqual([PHRASES_TRACE.bouts("Mona")]);
    expect(s.planche.enDemo).toBe(true);
    expect([s.fini, reponses.length]).toEqual([false, 0]);
    for (const b of bouts) trait(el, b);
    expect(s.fini).toBe(true);
    expect(reponses.map((r) => r.ok)).toEqual([true]);
  });
  withDom("seuls les traits faits en petits bouts sont à refaire : les barres du E restent", () => {
    const { stage, view, dit, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    const g = glyphe("E")!, s = tracer(view, zone, g, { hote: "Mona", guide: "fort" });
    const el = poser(stage);
    for (const b of couper(traitDe(g, 0), 6)) trait(el, b);
    expect(dit).toEqual([]); // il reste les barres : on ne dit rien tant qu'il manque un trait
    for (const i of [1, 2, 3]) trait(el, traitDe(g, i));
    expect(dit).toEqual([PHRASES_TRACE.bouts("Mona")]);
    expect(s.planche.faits).toEqual([false, true, true, true]);
    expect(s.planche.encre).toHaveLength(3);
    trait(el, traitDe(g, 0));
    expect(s.fini).toBe(true);
    expect(reponses.map((r) => r.ok)).toEqual([true]);
  });
  withDom("« Recommencer » repart de zéro : les traits trop loin d'avant ne comptent plus", () => {
    const { stage, view, reponses } = scene();
    const zone = document.createElement("div"); stage.appendChild(zone);
    tracer(view, zone, glyphe("I")!, { hote: "Mona", guide: "fort" });
    const el = poser(stage), loin: Pt[] = [[8, 100], [20, 104], [30, 108]];
    trait(el, loin); trait(el, loin);
    boutonRefaire(stage).click();
    trait(el, loin); trait(el, loin);
    expect(reponses).toEqual([]);
  });
  withDom("le bouton est là pour tout ce qui se trace : une lettre, une lettre attachée, un mot, le prénom, un chiffre ; le prénom ne reprend que la lettre en cours", () => {
    const { stage, view, reponses } = scene();
    const base = { level: 1, prompt: "", guide: "fort", demo: false } as const;
    for (const it of [{ kind: "tracer", cible: "N" }, { kind: "cursive", cible: "e" }, { kind: "mot", cible: "lune" }]) {
      stage.replaceChildren();
      ecrire.render({ ...base, ...it } as never, view);
      expect({ it: it.kind, n: stage.querySelectorAll(".tr-refaire").length }).toEqual({ it: it.kind, n: 1 });
    }
    stage.replaceChildren();
    chiffres.render({ ...base, kind: "tracer", n: 12, fruit: "poire" } as never, view);
    expect(stage.querySelectorAll(".tr-refaire")).toHaveLength(1);
    stage.replaceChildren();
    ecrire.render({ ...base, kind: "prenom", cible: "prenom", texte: "LOU", caracteres: ["L", "O", "U"] } as never, view);
    const el = poser(stage), l = glyphe("L")!;
    trait(el, traitDe(l, 0)); trait(el, traitDe(l, 1));
    expect(seanceDe(stage)!.glyphe.id).toBe("O"); // la première lettre est faite
    trait(el, traitDe(glyphe("O")!, 0).slice(0, 40));
    boutonRefaire(stage).click();
    expect(seanceDe(stage)!.glyphe.id).toBe("O");
    expect(seanceDe(stage)!.planche.encre).toEqual([]);
    expect(stage.querySelectorAll(".ec-case.fait")).toHaveLength(1);
    expect(reponses).toEqual([]);
  });
  withDom("une activité rendue : la planche, la consigne, et les aides passent par la séance de tracé", () => {
    const { stage, view } = scene();
    const it = ecrire.generate(1, ctx(4) as never);
    ecrire.render(it, view);
    expect(stage.querySelector(".tr-zone .planche")).not.toBeNull();
    expect(ecrire.hint(it, 1, view)).toBe(PHRASES_TRACE.aide1);
    const n = chiffres.generate(6, ctx(2) as never);
    chiffres.render({ ...n, kind: "tracer" }, view);
    expect(stage.querySelector(".tr-zone.tr-mot")).not.toBeNull();
  });
});
