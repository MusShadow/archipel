import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Retours de l'essai sur l'iPad (novembre 2026), lot D : le volcan d'Octave refait (une coupe vivante que l'enfant
// manipule, l'éruption, la lave qui refroidit, Octave qui réagit, plus de questions), des marionnettes peintes plutôt que
// des vidéos (Octave enfile sa combinaison, Basile revient du marché, le camion lève la poubelle et repart), et le
// niveau sans signes du théâtre de Pico. Les tests d'affichage demandent un DOM simulé (happy-dom) : sautés sans lui.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const root = join(import.meta.dir, "..");
const { ELEMENTS, PERSONNAGES } = await import("../src/illustrations");
const { createProfile } = await import("../src/app");
const { knownSet } = await import("../src/content");
const { makeRng } = await import("../src/core");
const { planText } = await import("../src/voix");
const volcanMod = await import("../src/activities/volcan");
const scene = await import("../src/activities/volcan_scene");
const tri = await import("../src/activities/tri");
const dechets = await import("../src/activities/dechets_art");
const theatre = await import("../src/activities/theatre");
const marionnette = await import("../src/design/marionnette");
const { volcan, voiceLines: lignesVolcan, SEANCE, introPremiere } = volcanMod;
const surDisque = (f: string) => existsSync(join(root, "public", f));
const index = JSON.parse(readFileSync(join(root, "public/voix", readdirSync(join(root, "public/voix")).find((x) => x.startsWith("index-"))!), "utf8"));
const aSaVoix = (t: string) => !!planText(t, index);
const nouveauCtx = (s: number) => {
  const p = createProfile({ name: "E", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 });
  return { profile: p, rng: makeRng(s), known: knownSet(5), now: Date.now() } as never;
};
// « Réduire les animations » : chaque scène se pose d'un coup
const reduire = (oui: boolean) => {
  const mm = (q: string) => ({ matches: oui && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
  (globalThis as any).matchMedia = mm; if (typeof window !== "undefined") (window as any).matchMedia = mm;
};

describe("le volcan d'Octave, refait : la coupe vivante", () => {
  test("toutes les images de la scène sont peintes, au catalogue et sur le disque, dans le même cadre", () => {
    const calques = ["fond", "cratere-lave", "coulee-d", "coulee-d-pierre", "coulee-g", "coulee-g-pierre", "terre-neuve", "plantes", "nuage", "fontaine",
      "octave-regarde", "octave-montre", "octave-waouh", "octave-oh", "octave-pense", "habille-nu", "habille-combi", "habille-casque", "habille-masque"];
    for (const c of calques) {
      const im = ELEMENTS[`volcan-vivant/${c}`];
      expect({ c, ok: !!im && surDisque(`illustrations/${im.fichier}`) }).toEqual({ c, ok: true });
      expect(im.cadre).toEqual([scene.VV.w * scene.VV.k, scene.VV.h * scene.VV.k]);
    }
    for (const c of ["bombe", "fumee", "vapeur"]) expect(surDisque(`illustrations/${ELEMENTS[`volcan-vivant/${c}`].fichier}`)).toBe(true);
    // l'ancien volcan coupé est parti
    expect(Object.keys(ELEMENTS).filter((k) => k.startsWith("activites/volcan-"))).toEqual([]);
  });

  test("les cinq parties se touchent avec un doigt d'enfant (78 px et plus, en portrait aussi)", () => {
    // en portrait, la scène fait au plus 96 % de 834 px de large, soit 2,86 px par unité du repère (280 de large)
    const px = (0.96 * 834) / scene.VV.w - 0.01;
    for (const [t, z] of Object.entries(scene.VV_ZONES)) {
      const rect = /width="([\d.]+)" height="([\d.]+)"/.exec(z);
      const trait = /stroke-width="([\d.]+)"/.exec(z);
      const cote = rect ? Math.min(Number(rect[1]), Number(rect[2])) : Number(trait![1]);
      expect({ t, assez: cote * px >= 78 }).toEqual({ t, assez: true });
    }
    expect(Object.keys(scene.VV_ZONES).sort()).toEqual(["cendres", "chambre", "cheminee", "coulee", "cratere"]);
  });

  withDom("après l'éruption, la scène montre les coulées et le nuage ; les parties sont des boutons nommés", () => {
    reduire(false);
    const cv = scene.coupeVivante({ etat: "apres", parties: true });
    document.body.appendChild(cv.el);
    const parts = Array.from(cv.svg.querySelectorAll<SVGGElement>("[data-t]"));
    expect(parts.map((g) => g.getAttribute("data-t")).sort()).toEqual(["cendres", "chambre", "cheminee", "coulee", "cratere"]);
    for (const g of parts) expect(g.getAttribute("role")).toBe("button");
    expect(cv.svg.getAttribute("role")).toBe("group"); // pas une image : les lecteurs d'écran trouvent les boutons
    const op = (nom: string) => Number(cv.svg.querySelector(`[data-p="${nom}"]`)!.getAttribute("opacity"));
    expect([op("coulee-d"), op("coulee-g"), op("nuage"), op("cratere"), op("octave-regarde"), op("octave-waouh")]).toEqual([1, 1, 1, 1, 1, 0]);
    cv.el.remove();
  });

  withDom("au clavier et avec VoiceOver : les parties, la poche de magma et le soleil se déclenchent comme au toucher", () => {
    reduire(true);
    const entree = (el: Element) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const vue = (stage: HTMLElement, reponses: boolean[]) => ({ stage, rng: makeRng(1), say: async () => {}, answer: (ok: boolean) => { reponses.push(ok); }, hintStep: () => 0 }) as never;
    // les parties : chaque zone prend le focus ; Entrée répond
    let it: any;
    for (let n = 0; n < 50 && !(it && it.kind === "partie"); n++) it = volcan.generate(1, nouveauCtx(500 + n));
    let stage = document.createElement("div"); document.body.appendChild(stage);
    let reponses: boolean[] = [];
    volcan.render(it, vue(stage, reponses));
    const zones = Array.from(stage.querySelectorAll("[data-t]"));
    for (const z of zones) expect(z.getAttribute("tabindex")).toBe("0");
    entree(stage.querySelector(`[data-t="${it.target}"]`)!);
    expect(reponses).toEqual([true]);
    stage.remove();
    // le magma : la poche est un bouton ; Entrée le fait monter, comme un toucher
    stage = document.createElement("div"); document.body.appendChild(stage); reponses = [];
    volcan.render({ ...it, kind: "monte" }, vue(stage, reponses));
    const poche = stage.querySelector('[data-t="chambre"]')!;
    expect([poche.getAttribute("role"), poche.getAttribute("tabindex")]).toEqual(["button", "0"]);
    expect(stage.querySelector(".vv svg")!.getAttribute("role")).toBe("group");
    const haut = () => Number(stage.querySelector(".vmagma")!.getAttribute("y"));
    const y0 = haut();
    entree(poche);
    expect(haut()).toBeLessThan(y0);
    stage.remove();
    // le soleil : Entrée le fait avancer d'un bond ; les pointillés de l'indice ne prennent jamais le doigt
    stage = document.createElement("div"); document.body.appendChild(stage); reponses = [];
    const item = { ...it, kind: "refroidir" };
    volcan.render(item, vue(stage, reponses));
    volcan.hint!(item, 3, vue(stage, reponses));
    expect(stage.querySelector(".varrow")!.getAttribute("pointer-events")).toBe("none");
    const soleil = stage.querySelector(".vv-soleil")!;
    expect([soleil.getAttribute("role"), soleil.getAttribute("tabindex")]).toEqual(["button", "0"]);
    const x = () => soleil.closest("[data-p]")!.getAttribute("transform")!;
    const avant = x();
    entree(soleil);
    expect(x()).not.toBe(avant);
    stage.remove();
    reduire(false);
  });

  withDom("la lave refroidit : chaude au début, pierre noire à la fin ; l'île grandit, les plantes reviennent", () => {
    reduire(false);
    const cv = scene.coupeVivante({ etat: "apres", soleil: true });
    const op = (nom: string) => Number(cv.svg.querySelector(`[data-p="${nom}"]`)!.getAttribute("opacity"));
    cv.refroidir(0);
    expect([op("coulee-d"), op("pierre-d"), op("terre"), op("plantes")]).toEqual([1, 0, 0, 0]);
    cv.refroidir(1);
    expect([op("coulee-d"), op("pierre-d"), op("terre"), op("plantes")]).toEqual([0, 1, 1, 1]);
    cv.soleil(1);
    expect(cv.svg.querySelector('[data-p="soleil"]')!.getAttribute("transform")).toContain(`translate(${scene.VV_SOLEIL.x1} `);
  });

  withDom("« Réduire les animations » : l'éruption se pose d'un coup, rien ne bouge ensuite", async () => {
    reduire(true);
    const cv = scene.coupeVivante({ etat: "calme" });
    document.body.appendChild(cv.el);
    const fin = cv.eruption();
    // juste après l'appel, pas après une animation : tout est déjà là
    const op = (nom: string) => Number(cv.svg.querySelector(`[data-p="${nom}"]`)!.getAttribute("opacity"));
    expect([op("coulee-d"), op("nuage"), op("fumee")]).toEqual([1, 1, 1]);
    await fin;
    cv.el.remove();
    reduire(false);
  });

  test("plus de questions : les nouveaux chapitres sortent, et chaque chapitre a plus d'exercices qu'avant", () => {
    const ctx = nouveauCtx(5);
    const cles = new Map<number, Set<string>>();
    for (let level = 1; level <= 6; level++) for (let n = 0; n < 500; n++) {
      const it = volcan.generate(level, ctx) as never as { key: string; level: number; kind: string };
      if (!cles.has(level)) cles.set(level, new Set());
      cles.get(level)!.add(it.key);
    }
    const tout = new Set([...cles.values()].flatMap((s) => [...s]));
    for (const k of ["refroidir", "eruption:couches", "lave:brille", "lave:lente", "metier:bottes", "metier:gants", "metier:marteau",
      "monde:pelee", "monde:vesuve", "monde:sakurajima", "monde:kamtchatka", "monde:misti"]) expect({ k, sort: tout.has(k) }).toEqual({ k, sort: true });
  });

  withDom("Octave s'habille dans l'ordre, et garde ce qu'il a mis : jamais déshabillé au cours d'une partie", () => {
    reduire(true);
    const vus = new Set<string>();
    let commenceParHabiller = 0, commenceHabille = 0;
    for (let g = 1; g <= 60; g++) {
      const ctx = nouveauCtx(100 + g);
      const habits: string[] = [];
      for (let n = 0; n < 12; n++) {
        const it = volcan.generate(5, ctx) as never as { key: string; tenue?: string; prompt: string };
        const intro = volcan.intro!(it as never, ctx);
        if (n === 0) {
          if (it.tenue) {
            // la partie commence par l'habiller : il attend, sans sa combinaison (rien ne l'habille avant la question)
            commenceParHabiller++;
            expect(it.tenue).toBe("nu");
            expect(intro!.text).toEndWith(volcanMod.HABILLER);
            const op = (pc: string) => intro!.el.querySelector(`.vintro-scene [data-p="${pc}"]`)!.getAttribute("opacity");
            expect([op("nu"), op("pret"), op("en-combi")]).toEqual(["1", "0", "0"]);
          } else {
            commenceHabille++;
            expect(intro!.text).toStartWith(volcanMod.ENFILE);
          }
        }
        if (it.tenue) { habits.push(it.tenue); vus.add(it.key); expect(it.prompt).toContain("Octave"); }
      }
      // les questions d'habit d'une partie : la combinaison, le casque, le masque, dans l'ordre (ou le masque seul, s'il
      // a été habillé au début), chacune une seule fois
      const ordre = habits[0] === "nu" ? ["nu", "combi", "casque"] : ["casque"];
      expect(habits).toEqual(ordre.slice(0, habits.length));
    }
    expect(commenceParHabiller).toBeGreaterThan(0);
    expect(commenceHabille).toBeGreaterThan(0);
    expect([...vus].sort()).toEqual(["metier:casque", "metier:combinaison", "metier:masque"]);
    reduire(false);
  });

  withDom("au métier, la fête attend qu'Octave ait mis ce qu'on a choisi ; pendant ce temps, les cartes attendent", async () => {
    reduire(true);
    const ctx = nouveauCtx(7);
    let it: any;
    for (let n = 0; n < 200 && !(it && it.tenue === "nu"); n++) it = volcan.generate(5, nouveauCtx(300 + n));
    expect(it.tenue).toBe("nu");
    const stage = document.createElement("div"); document.body.appendChild(stage);
    const reponses: boolean[] = [];
    volcan.render(it, { stage, rng: makeRng(1), say: async () => {}, answer: (ok: boolean) => { reponses.push(ok); }, hintStep: () => 0 } as never);
    // l'hôte s'efface : Octave est dans le panneau
    expect(stage.querySelector("[data-sans-hote]")).not.toBeNull();
    (stage.querySelector(`[data-t="${it.target}"]`) as HTMLElement).click();
    const autre = it.choices.find((c: string) => c !== it.target);
    (stage.querySelector(`[data-t="${autre}"]`) as HTMLElement).click(); // pendant qu'il s'habille : rien
    expect(reponses).toEqual([]); // pas encore : il s'habille
    const op = (pc: string) => stage.querySelector(`.vv-habille [data-p="${pc}"]`)!.getAttribute("opacity");
    expect([op("nu"), op("combi")]).toEqual(["0", "1"]); // la combinaison est mise
    await new Promise((r) => setTimeout(r, 400));
    expect(reponses).toEqual([true]);
    stage.remove();
    void ctx;
    reduire(false);
  });

  test("toutes les phrases du volcan ont leur voix, et le début de partie aussi", () => {
    const manque = lignesVolcan().map((x) => x.text).filter((t) => !aSaVoix(t));
    expect(manque).toEqual([]);
    expect(lignesVolcan().map((x) => x.text)).toContain(SEANCE);
    expect(introPremiere("DECOUV.VOLCAN.ERUPTION", true)).toStartWith("Octave enfile sa combinaison argentée. ");
  });
});

describe("les marionnettes peintes", () => {
  test("Octave enfile sa combinaison, Basile revient du marché, le camion en pièces : tout est peint et sur le disque", () => {
    for (const n of ["habille-octave-nu", "habille-octave-combi", "habille-casque", "habille-octave-pret", "habille-portant", "habille-combi",
      "basile-marche", "basile-salut", "basile-panier-porte", "basile-panier-pose", "basile-octave", "camion-caisse", "camion-roue", "camion-bras"]) {
      const im = ELEMENTS[`marionnettes/${n}`];
      expect({ n, ok: !!im && surDisque(`illustrations/${im.fichier}`) }).toEqual({ n, ok: true });
    }
    // les pièces d'une même scène partagent leur cadre : posées ensemble, elles tombent juste
    const cadre = (n: string) => ELEMENTS[`marionnettes/${n}`].cadre;
    expect(new Set(["habille-octave-nu", "habille-octave-combi", "habille-casque", "habille-octave-pret", "habille-portant", "habille-combi"].map((n) => String(cadre(n)))).size).toBe(1);
    expect(new Set(["basile-marche", "basile-salut", "basile-panier-porte", "basile-panier-pose", "basile-octave"].map((n) => String(cadre(n)))).size).toBe(1);
    expect(cadre("camion-caisse")).toEqual([dechets.RUE.w, dechets.RUE.h]);
  });

  test("Octave en combinaison est l'hôte du volcan : toutes ses expressions sont peintes", () => {
    expect(volcan.hoteImages).toBe("octave-volcan");
    for (const e of ["content", "rieur", "surpris", "pensif", "doux", "cligne", "salut"]) {
      const im = PERSONNAGES[`octave-volcan-${e}`];
      expect({ e, ok: !!im && surDisque(`illustrations/${im.fichier}`) }).toEqual({ e, ok: true });
    }
  });

  withDom("une scène joue ses gestes ; avec « Réduire les animations », elle montre tout de suite sa fin", async () => {
    reduire(true);
    const sc = marionnette.scene([100, 100], [{ nom: "a", svg: "<rect width='10' height='10'/>", pivot: [5, 5] }, { nom: "b", svg: "<circle r='3'/>", etat: { o: 0 } }]);
    document.body.appendChild(sc.el);
    await sc.jouer([{ p: "a", de: 0, a: 500, vers: { x: 40, r: 90 } }, { p: "b", de: 200, a: 400, vers: { o: 1 } }, { p: "a", de: 600, a: 900, vers: { s: 2 } }]);
    expect(sc.etat("a")).toEqual({ x: 40, y: 0, r: 90, s: 2, o: 1 });
    expect(sc.etat("b").o).toBe(1);
    expect(sc.el.querySelector('[data-p="a"]')!.getAttribute("transform")).toBe("translate(45 5) rotate(90) scale(2) translate(-5 -5)");
    sc.el.remove();
    reduire(false);
  });

  withDom("au début de chaque partie du volcan, Octave enfile sa combinaison ; ensuite, seulement les chapitres nouveaux", () => {
    reduire(true);
    const ctx = nouveauCtx(3);
    const it1 = volcan.generate(1, ctx);
    const intro1 = volcan.intro!(it1, ctx)!;
    expect(intro1.el.querySelector(".vintro-scene svg")).toBeTruthy();
    // « Réduire les animations » : Octave est prêt dès le départ, sans montrer d'abord la première image
    const op1 = (p: string) => intro1.el.querySelector(`.vintro-scene [data-p="${p}"]`)!.getAttribute("opacity");
    expect([op1("pret"), op1("nu"), op1("en-combi"), op1("casque"), op1("combi")]).toEqual(["1", "0", "0", "0", "0"]);
    expect(intro1.text).toBe(introPremiere(it1.chap, true)); // Octave enfile sa combinaison, et le premier chapitre se présente
    expect(intro1.text).toStartWith("Octave enfile sa combinaison argentée. ");
    expect(intro1.text.split(volcanMod.ENFILE).length).toBe(2); // une seule fois
    expect(volcan.intro!(volcan.generate(1, ctx), ctx)).toBeNull(); // même chapitre, même partie : rien
    // une autre partie, chapitre déjà connu : Octave s'habille quand même, et Plume dit « en route pour le volcan »
    const ctx2 = nouveauCtx(4);
    (ctx2 as any).profile.skills["DECOUV.VOLCAN.PARTIES"] = { n: 12 };
    expect(volcan.intro!(volcan.generate(1, ctx2), ctx2)!.text).toBe(SEANCE);
    reduire(false);
  });

  withDom("au début de chaque partie du grand tri, Basile revient du marché", () => {
    reduire(true);
    const ctx = nouveauCtx(6);
    const it = tri.tri.generate(1, ctx);
    const intro = tri.tri.intro!(it, ctx)!;
    expect(intro.el.querySelector(".tintro-scene svg")).toBeTruthy();
    const op = (p: string) => intro.el.querySelector(`.tintro-scene [data-p="${p}"]`)!.getAttribute("opacity");
    expect([op("salut"), op("basile"), op("pose"), op("panier")]).toEqual(["1", "0", "1", "0"]);
    expect(intro.text).toStartWith("Basile revient du marché");
    expect(tri.tri.intro!(tri.tri.generate(1, ctx), ctx)).toBeNull();
    // la consigne ne répète plus « Basile revient du marché »
    expect(it.prompt).toBe("Aide Basile à trier ses déchets : glisse chacun dans la bonne poubelle !");
    for (const t of [tri.RETOUR, ...tri.voiceLines().map((x) => x.text)]) expect({ t, voix: aSaVoix(t) }).toEqual({ t, voix: true });
    reduire(false);
  });

  test("le camion : l'axe du lève-conteneur est sur la caisse, la poubelle s'accroche devant l'éboueur, derrière le camion", () => {
    const c = dechets.camionPieces();
    const [bx, by, bl, bh] = ELEMENTS["marionnettes/camion-caisse"].boite;
    expect(c.axe[0]).toBeGreaterThan(bx); expect(c.axe[0]).toBeLessThan(bx + bl);
    expect(c.axe[1]).toBeGreaterThan(by); expect(c.axe[1]).toBeLessThan(by + bh);
    const [ex, , el] = ELEMENTS["dechets/rue-eboueur"].boite;
    const finEboueur = ex + el + dechets.EBOUEUR_RECUL, demiPoubelle = (dechets.RUE.bin.s * 0.86) / 2;
    expect(c.accroche[0] - demiPoubelle).toBeGreaterThanOrEqual(finEboueur - 1); // la poubelle accrochée ne cache pas l'éboueur
    expect(c.accroche[0]).toBeLessThan(c.axe[0]);
    expect(c.roues[1][0]).toBeGreaterThan(c.roues[0][0]);
  });
});

describe("le théâtre de Pico : le niveau sans signes", () => {
  test("les figurines sans signes : quatre personnages de face, cinq émotions, publiées", () => {
    for (const w of theatre.NUS) for (const e of theatre.EMOS_NUES) {
      const im = ELEMENTS[theatre.figurineNue(w, e)];
      expect({ w, e, ok: !!im && surDisque(`illustrations/${im.fichier}`) }).toEqual({ w, e, ok: true });
      expect(im.cadre).toEqual([220, 270]);
    }
  });

  test("sans signes, deux émotions d'un même personnage se distinguent encore, à la taille d'une carte", () => {
    const m = JSON.parse(readFileSync(join(root, "scripts/illustration/figurines-ecarts.json"), "utf8")) as { nues: Record<string, Record<string, number>>; octets: Record<string, number> };
    for (const w of theatre.NUS) {
      expect(Object.keys(m.nues[w]).length).toBe(10);
      // les paires sous 4 % sont exactement celles qu'on ne propose jamais ensemble
      const proches = Object.entries(m.nues[w]).filter(([, v]) => v < 4).map(([paire]) => paire).sort();
      const declarees = (theatre.PROCHES_NUS[w as never] ?? []).map(([a, b]: string[]) => [a, b].sort().join("/"));
      expect({ w, proches }).toEqual({ w, proches: Object.keys(m.nues[w]).filter((k) => declarees.includes(k.split("/").sort().join("/"))).sort() });
      for (const e of theatre.EMOS_NUES) expect(statSync(join(root, "public/illustrations/figurines", `${w}-${e}-nu.webp`)).size).toBe(m.octets[`${w}-${e}-nu`]);
    }
  });

  test("aux niveaux 3 et 4 : « Touche Basile quand il est en colère », avec les figurines sans signes", () => {
    const vus = new Set<string>();
    for (let s = 1; s <= 120; s++) for (const level of [3, 4]) {
      const it = theatre.theatre.generate(level, { rng: makeRng(s), profile: {} as never, known: new Set(), now: 0 } as never) as never as {
        kind: string; who: string; target: string; choices: string[]; prompt: string; opts: Record<string, { html: string; fig?: boolean; label: string }> };
      if (it.kind !== "nu") continue;
      vus.add(it.who);
      expect(theatre.NUS).toContain(it.who as never);
      expect(it.prompt).toMatch(/^Touche (Pico|Basile|Rico|Octave) quand il (est content|est triste|est en colère|a peur|est surpris)\.$/);
      for (const c of it.choices) { expect(it.opts[c].html).toContain(`figurines/${it.who}-${c}-nu`); expect(it.opts[c].fig).toBe(true); }
      expect(theatre.theatre.success!(it as never)).toStartWith("Oui ! Là, ");
      // l'indice parle du visage et du corps, jamais des signes ; pour Octave, de ce que montre sa figurine (ni joues ni hanches)
      const indice = theatre.theatre.hint(it as never, 2, { stage: { querySelectorAll: () => [] } } as never) as string;
      expect(indice).not.toMatch(/nuage|fume|étoile/);
      if (it.who === "octave") { expect(indice).toBe(theatre.INDICES_OCTAVE[it.target as never]!); expect(indice).not.toMatch(/joues|hanches|bras/); }
      // jamais deux émotions trop proches côte à côte
      for (const a of it.choices) for (const b of it.choices) if (a < b) {
        const proche = (theatre.PROCHES_NUS[it.who as never] ?? []).some(([x, y]: string[]) => (x === a && y === b) || (x === b && y === a));
        expect({ who: it.who, a, b, proche }).toEqual({ who: it.who, a, b, proche: false });
      }
    }
    expect(vus.size).toBe(4);
  });

  test("toutes les phrases du niveau sans signes ont leur voix", () => {
    for (const x of theatre.voiceLines()) expect({ t: x.text, voix: aSaVoix(x.text) }).toEqual({ t: x.text, voix: true });
  });
});

describe("le volcan vivant : l'appli et l'atelier parlent du même dessin", () => {
  // les constantes de l'atelier (scripts/illustration/volcan_vivant.py), en unités de l'appli
  const py = readFileSync(join(root, "scripts/illustration/volcan_vivant.py"), "utf8");
  const tuple = (nom: string) => /\((.*)\)/.exec(new RegExp(`^${nom} = .*$`, "m").exec(py)![0])![1].split(",").map((x) => Number(x.trim().replace("CX", py.match(/^CX = (\d+)/m)![1])));
  const boite = (n: string) => ELEMENTS[`volcan-vivant/${n}`].boite.map((v: number) => v / scene.VV.k) as [number, number, number, number];
  const dans = ([x, y]: number[], [bx, by, bl, bh]: number[]) => x >= bx && x <= bx + bl && y >= by && y <= by + bh;
  const rect = (z: string) => { const m = /x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(z)!; return m.slice(1).map(Number); };
  const centre = ([x, y, l, ht]: number[]) => [x + l / 2, y + ht / 2];

  test("la cheminée et la poche de magma sont aux mêmes places des deux côtés", () => {
    const [cx, haut, bas, larg] = tuple("CHEMINEE"), [px, py_, rx, ry] = tuple("POCHE");
    expect([scene.VV_CHEMINEE.x, scene.VV_CHEMINEE.top, scene.VV_CHEMINEE.w]).toEqual([cx, haut, larg]);
    expect([scene.VV_POCHE.cx, scene.VV_POCHE.cy, scene.VV_POCHE.rx, scene.VV_POCHE.ry]).toEqual([px, py_, rx, ry]);
    // le magma qui monte part de la poche : le bas de la colonne est dans la poche, pas plus bas que la cheminée peinte
    expect(scene.VV_CHEMINEE.bottom).toBeGreaterThanOrEqual(py_ - ry);
    expect(scene.VV_CHEMINEE.bottom).toBeLessThanOrEqual(bas);
  });

  test("chaque zone touchable tombe sur la partie peinte qu'elle nomme", () => {
    const Z = scene.VV_ZONES;
    // la poche : le milieu de la zone est dans l'ellipse peinte
    const [mx, my] = centre(rect(Z.chambre));
    expect(((mx - scene.VV_POCHE.cx) / scene.VV_POCHE.rx) ** 2 + ((my - scene.VV_POCHE.cy) / scene.VV_POCHE.ry) ** 2).toBeLessThan(1);
    // la cheminée : la zone la couvre en largeur, de part et d'autre
    const [chx, , chl] = rect(Z.cheminee);
    expect(chx).toBeLessThanOrEqual(scene.VV_CHEMINEE.x - scene.VV_CHEMINEE.w / 2);
    expect(chx + chl).toBeGreaterThanOrEqual(scene.VV_CHEMINEE.x + scene.VV_CHEMINEE.w / 2);
    // le cratère et le nuage de cendres : le milieu de la zone est sur leur calque
    expect(dans(centre(rect(Z.cratere)), boite("cratere-lave"))).toBe(true);
    expect(dans(centre(rect(Z.cendres)), boite("nuage"))).toBe(true);
    // la lave : chaque point des deux tracés touchables est sur sa coulée (la droite, puis la gauche)
    const traces = [...Z.coulee.matchAll(/d="([^"]+)"/g)].map((m) => m[1].match(/[\d.]+/g)!.map(Number));
    expect(traces.length).toBe(2);
    traces.forEach((t, i) => {
      for (let k = 0; k < t.length; k += 2) expect({ i, k, sur: dans([t[k], t[k + 1]], boite(i === 0 ? "coulee-d" : "coulee-g")) }).toEqual({ i, k, sur: true });
    });
  });
});

describe("les marionnettes : deux gestes coup sur coup", () => {
  withDom("le geste le plus récent prend la main : l'ancien n'écrit plus la même propriété", async () => {
    reduire(false);
    const sc = marionnette.scene([100, 100], [{ nom: "a", svg: `<rect width="10" height="10"/>` }, { nom: "b", svg: `<rect width="10" height="10"/>` }]);
    document.body.appendChild(sc.el);
    const lent = sc.jouer([{ p: "a", de: 0, a: 260, vers: { x: 100 } }, { p: "b", de: 0, a: 260, vers: { x: 40 } }]);
    await new Promise((r) => setTimeout(r, 40));
    const vite = sc.jouer([{ p: "a", de: 0, a: 60, vers: { x: -10 } }]);
    await Promise.all([lent, vite]);
    // « a » finit là où le second geste l'a mené ; « b », que le second ne touche pas, finit son geste
    expect(sc.etat("a").x).toBe(-10);
    expect(sc.etat("b").x).toBe(40);
    // un geste qui ne commence que plus tard ne fige pas la propriété en attendant : l'ancien continue jusque-là
    const fond = sc.jouer([{ p: "b", de: 0, a: 300, vers: { o: 0 }, courbe: "lin" }]);
    await new Promise((r) => setTimeout(r, 50));
    const tard = sc.jouer([{ p: "b", de: 200, a: 260, vers: { o: 1 } }]);
    const o1 = sc.etat("b").o;
    await new Promise((r) => setTimeout(r, 100));
    expect(sc.etat("b").o).toBeLessThan(o1 - 0.15); // il descend encore
    await Promise.all([fond, tard]);
    expect(sc.etat("b").o).toBe(1); // puis le plus récent prend la main, quand il commence
    // poser prend la main tout de suite : un geste déjà commencé ne revient pas sur une pièce posée
    const encore = sc.jouer([{ p: "a", de: 0, a: 200, vers: { y: 30 } }]);
    await new Promise((r) => setTimeout(r, 40));
    sc.poser("a", { y: -5 });
    await encore;
    expect(sc.etat("a").y).toBe(-5);
    sc.el.remove();
  });

  withDom("un balancement seul ne laisse aucun décalage à la fin", async () => {
    reduire(false);
    const sc = marionnette.scene([100, 100], [{ nom: "a", svg: `<rect width="10" height="10"/>`, pivot: [5, 5] }]);
    document.body.appendChild(sc.el);
    await sc.jouer([{ p: "a", de: 0, a: 130, vague: { r: 6, y: 4, periode: 170 } }]);
    expect(sc.el.querySelector('[data-p="a"]')!.getAttribute("transform")).toBe("translate(5 5) rotate(0) scale(1) translate(-5 -5)");
    sc.el.remove();
  });
});
