// Retours de l'essai, lot E : la goutte et les déchets qu'on fait vivre à chaque partie, comme le volcan et le grand
// tri. La goutte : au début, l'enfant fait monter le soleil puis pleuvoir le nuage ; à la fin, il met la pompe en
// marche puis ouvre le robinet. Les déchets : au début, il glisse la poubelle jusqu'au camion ; à la fin, au centre de
// tri, il démarre le tapis puis touche l'aimant. La géométrie des peintures et celle de l'appli restent d'accord.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

const withDom = (name: string, fn: () => void | Promise<void>, ms = 30000) =>
  test(name, async () => {
    GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
    try { await fn(); } finally { await GlobalRegistrator.unregister(); }
  }, ms);

const { createProfile } = await import("../src/app");
const { knownSet } = await import("../src/content");
const { makeRng } = await import("../src/core");
const G = await import("../src/activities/goutte_scene");
const { goutte, voiceLines: voixGoutte } = await import("../src/activities/goutte");
const D = await import("../src/activities/dechets_scene");
const dechetsMod = await import("../src/activities/dechets");
const { dechets, CAMION_TXT, POUBELLE, A_JETER, A_GARDER, voiceLines: voixDechets, _dechetsData } = dechetsMod;
const { THING } = await import("../src/activities/tri");

const nouveauCtx = (s: number) => {
  const p = createProfile({ name: "E", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 });
  return { profile: p, rng: makeRng(s), known: knownSet(5), now: Date.now() } as never;
};
// « Réduire les animations » : chaque étape se pose d'un coup (et reste un moment à l'écran)
const reduire = (oui: boolean) => {
  (globalThis as { matchMedia?: unknown }).matchMedia = (q: string) => ({ matches: oui && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
};
const entree = (el: Element) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jusqua = async (f: () => boolean, ms = 12000) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < ms) await attendre(50); return f(); };
const actif = (el: Element | null) => !!el && el.getAttribute("role") === "button" && el.getAttribute("tabindex") === "0" && !el.hasAttribute("aria-disabled");
const T = G.GOUTTE_TEXTES, TT = D.TRI_TEXTES;
// Une voix comme celle de l'appli : une nouvelle phrase coupe celle en cours (sa promesse se résout tout de suite).
function voix() {
  const journal: { t: string; coupee: boolean }[] = [];
  let enCours: { ligne: { t: string; coupee: boolean }; fin: () => void } | null = null;
  const dire = (t: string) => new Promise<void>((ok) => {
    if (enCours) { enCours.ligne.coupee = true; enCours.fin(); }
    const ligne = { t, coupee: false };
    journal.push(ligne);
    const fin = () => { if (enCours?.ligne === ligne) enCours = null; ok(); };
    enCours = { ligne, fin };
    setTimeout(fin, 60);
  });
  return { dire, journal, coupees: () => journal.filter((l) => l.coupee).map((l) => l.t) };
}
// Plume, comme l'hôte : il dit ce que la scène lui rend (rien si la scène parle elle-même)
const plume = (sc: { indice(k: number): string | void }, k: number, v: ReturnType<typeof voix>) => { const t = sc.indice(k); if (t) void v.dire(t); return t; };

describe("la goutte qu'on fait voyager à chaque partie (lot E)", () => {
  withDom("au début : le soleil monte (au clavier aussi), la mer chauffe, Ploc s'envole ; on touche le nuage, il pleut", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = goutte.ouverture!(nouveauCtx(1), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    expect(sc.nom).toBe("goutte-nature");
    expect(sc.texte).toBe(T.soleil);
    const soleil = sc.el.querySelector(".gv-soleil")!, nuage = sc.el.querySelector(".gv-nuage")!;
    expect(actif(soleil)).toBe(true);
    expect(nuage.getAttribute("aria-disabled")).toBe("true");
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    // chaque toucher fait monter le soleil d'un quart du ciel : au quatrième, la mer chauffe et Ploc s'envole
    for (let k = 0; k < 3; k++) entree(soleil);
    expect(dits).not.toContain(T.evapore);
    entree(soleil);
    expect(dits).toContain(T.evapore);
    expect(await jusqua(() => actif(nuage))).toBe(true);
    expect(sc.texte).toBe(T.nuage);
    expect(dits).toContain(T.nuage);
    entree(nuage);
    expect(dits).toContain(T.pluie);
    expect(await jusqua(() => fini)).toBe(true);
    sc.el.remove();
    reduire(false);
  });

  withDom("Plume aide à chaque étape : l'anneau, puis la flèche et le doigt, puis l'étape se joue d'elle-même", async () => {
    reduire(true);
    const sc = G.sceneNature(async () => {});
    document.body.appendChild(sc.el);
    expect(sc.indice(1)).toBe(T.soleil);
    expect(sc.indice(2)).toBe(T.soleilClue);
    expect(sc.el.querySelector(".gv-soleil.hinted")).not.toBeNull();
    expect(sc.indice(3)).toBe(T.soleilHint3);
    expect(sc.el.querySelector(".gv-fleche")!.getAttribute("pointer-events")).toBe("none");
    expect(sc.el.querySelector(".sc-doigt img")).not.toBeNull(); // le doigt de l'imagier, pas un emoji du système
    // le 4e : la scène dit l'aide de Plume elle-même (l'hôte ne dit rien), puis le soleil monte
    expect(sc.indice(4)).toBe("");
    // le nuage est une nouvelle étape : ses indices recommencent au début
    expect(await jusqua(() => actif(sc.el.querySelector(".gv-nuage")))).toBe(true);
    expect(sc.indice(1)).toBe(T.nuage);
    expect(sc.indice(2)).toBe(T.nuageClue);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    sc.indice(3);
    expect(sc.indice(4)).toBe("");
    expect(await jusqua(() => fini)).toBe(true);
    sc.el.remove();
    reduire(false);
  });

  withDom("le 4e indice ne coupe pas l'explication ; pendant la pluie, l'oreille la redit et Plume se tait", async () => {
    reduire(true);
    const v = voix();
    const sc = G.sceneNature(v.dire);
    document.body.appendChild(sc.el);
    void v.dire(sc.texte);
    for (const k of [1, 2, 3]) plume(sc, k, v);
    expect(plume(sc, 4, v)).toBe("");
    expect(await jusqua(() => actif(sc.el.querySelector(".gv-nuage")))).toBe(true);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    for (const k of [1, 2, 3]) plume(sc, k, v);
    expect(plume(sc, 4, v)).toBe("");
    // la pluie commence après l'aide de Plume : son explication n'est pas coupée
    expect(await jusqua(() => v.journal.some((l) => l.t === T.pluie))).toBe(true);
    expect(sc.texte).toBe(T.pluie);
    expect(sc.indice(1)).toBe("");
    expect(await jusqua(() => fini)).toBe(true);
    const lignes = v.journal.map((l) => l.t);
    expect(lignes.indexOf(T.nuageHint4)).toBeLessThan(lignes.indexOf(T.pluie));
    for (const t of [T.evapore, T.pluie]) expect(v.coupees()).not.toContain(t);
    sc.el.remove();
    reduire(false);
  });

  withDom("la ville : l'aide de Plume au robinet ne coupe pas le voyage dans les égouts", async () => {
    reduire(true);
    const v = voix();
    const sc = G.sceneVille(v.dire);
    document.body.appendChild(sc.el);
    expect(sc.el.querySelector(".gv-robinet")!.getAttribute("tabindex")).toBe("-1"); // pas encore à toucher
    for (const k of [1, 2, 3, 4]) plume(sc, k, v);
    expect(await jusqua(() => actif(sc.el.querySelector(".gv-robinet")))).toBe(true);
    expect(sc.el.querySelector(".gv-pompe")!.getAttribute("tabindex")).toBe("-1"); // déjà touchée
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    for (const k of [1, 2, 3]) plume(sc, k, v);
    expect(plume(sc, 4, v)).toBe("");
    expect(await jusqua(() => fini, 20000)).toBe(true);
    for (const t of [T.usine, T.egouts]) { expect(v.journal.map((l) => l.t)).toContain(t); expect(v.coupees()).not.toContain(t); }
    sc.el.remove();
    reduire(false);
  });

  withDom("à la fin : la pompe, puis le robinet ; Ploc se salit dans les égouts et ressort propre de la station", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = goutte.cloture!(nouveauCtx(2), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    expect(sc.nom).toBe("goutte-ville");
    expect(sc.texte).toBe(T.pompe);
    const pompe = sc.el.querySelector(".gv-pompe")!, robinet = sc.el.querySelector(".gv-robinet")!;
    expect(robinet.getAttribute("aria-disabled")).toBe("true");
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    entree(pompe);
    expect(dits).toContain(T.usine);
    expect(await jusqua(() => actif(robinet))).toBe(true);
    expect(sc.texte).toBe(T.robinet);
    // le château d'eau s'est rempli
    expect(Number(sc.el.querySelector(".gv-cuve")!.getAttribute("height"))).toBeGreaterThan(10);
    entree(robinet);
    // dans les égouts, Ploc est sale
    expect(await jusqua(() => sc.el.querySelector(".gv-ploc-sale")!.getAttribute("display") === "inline")).toBe(true);
    expect(await jusqua(() => fini)).toBe(true);
    expect(sc.el.querySelector(".gv-ploc-sale")!.getAttribute("display")).toBe("none");
    expect(dits).toContain(T.egouts);
    sc.el.remove();
    reduire(false);
  });

  test("chaque phrase des scènes a sa place dans la liste des phrases enregistrées", () => {
    const lignes = new Set(voixGoutte().map((x) => x.text));
    for (const t of G.lignesScenesGoutte()) expect(lignes.has(t)).toBe(true);
    expect(G.ASTUCE_NATURE.length).toBeGreaterThan(20);
  });
});

describe("les déchets qu'on fait voyager à chaque partie (lot E)", () => {
  withDom("au début : le camion arrive, la poubelle va jusqu'au camion (Plume aide jusqu'à le faire), la partie attend la fin", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = dechets.ouverture!(nouveauCtx(3), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    expect(sc.nom).toBe("dechets-camion");
    expect(sc.el.querySelector(".drue .dbin")).not.toBeNull();
    expect(sc.texte).toMatch(/^Le camion poubelle arrive ! Glisse /);
    expect(sc.indice(1)).toBe(sc.texte);
    expect(sc.indice(2)).toBe(CAMION_TXT.clue);
    expect(sc.el.querySelector(".drue.hinted")).not.toBeNull();
    expect(sc.indice(3)).toBe(CAMION_TXT.hint3);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    // le 4e : Plume dit son aide (la scène parle elle-même), puis la poubelle part dans le camion
    expect(sc.indice(4)).toBe("");
    expect(await jusqua(() => fini)).toBe(true);
    expect(dits.indexOf(CAMION_TXT.hint4)).toBeGreaterThan(-1);
    expect(dits.indexOf(CAMION_TXT.hint4)).toBeLessThan(dits.findIndex((t) => /^Merci ! Le camion vide /.test(t)));
    // une fois la poubelle vidée, l'oreille redit le merci, pas la consigne
    expect(sc.texte).toMatch(/^Merci ! Le camion vide /);
    sc.el.remove();
    reduire(false);
  });

  withDom("le camion du début vide toujours le bac jaune (il part au centre de tri, où la partie finit)", async () => {
    reduire(true);
    const { triSettings } = await import("../src/activities/tri");
    void triSettings;
    for (let g = 0; g < 12; g++) {
      const sc = dechets.ouverture!(nouveauCtx(100 + g), async () => {})!;
      expect(sc.texte).toBe("Le camion poubelle arrive ! Glisse le bac jaune jusqu'au camion.");
      expect(sc.el.querySelector(".dbin")!.getAttribute("aria-label")).toMatch(/^Bac jaune/);
    }
    reduire(false);
  });

  withDom("au clavier et avec VoiceOver : Entrée sur la poubelle la vide dans le camion ; le camion est un bouton", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = dechets.ouverture!(nouveauCtx(6), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    const bin = sc.el.querySelector<HTMLElement>(".dbin")!, camion = sc.el.querySelector<HTMLElement>(".dcamion-cible")!;
    expect(bin.getAttribute("tabindex")).toBe("0");
    expect([camion.getAttribute("role"), camion.getAttribute("tabindex")]).toEqual(["button", "0"]);
    expect(camion.getAttribute("aria-label")).toMatch(/camion/);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    // le camion d'abord : Plume rappelle ce qu'il faut faire
    camion.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(fini).toBe(false);
    bin.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(await jusqua(() => fini)).toBe(true);
    sc.el.remove();
    reduire(false);
  });

  withDom("à la fin, au centre de tri : le gros bouton démarre le tapis ; l'aimant attrape le fer ; tout finit trié", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = dechets.cloture!(nouveauCtx(4), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    expect(sc.nom).toBe("dechets-tri");
    // une seule fois Octave à l'écran : celui de la scène (l'hôte s'efface)
    expect(sc.el.hasAttribute("data-sans-hote")).toBe(true);
    const el = sc.el as HTMLElement;
    expect(el.dataset.etape).toBe("bouton");
    expect(sc.texte).toBe(TT.bouton);
    const bouton = sc.el.querySelector(".ct-bouton")!, aimant = sc.el.querySelector(".ct-aimant")!;
    expect(actif(bouton)).toBe(true);
    expect(aimant.getAttribute("aria-disabled")).toBe("true");
    // les déchets sont cachés dans le tas
    const objets = Array.from(sc.el.querySelectorAll<SVGGElement>('[data-p^="objet"]'));
    expect(objets.length).toBe(5);
    expect(objets.every((g) => g.style.display === "none")).toBe(true);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    (bouton as SVGGElement).focus();
    entree(bouton);
    expect(dits).toContain(TT.roule);
    expect(await jusqua(() => el.dataset.etape === "aimant")).toBe(true);
    expect(objets.every((g) => g.style.display !== "none")).toBe(true);
    expect(actif(aimant)).toBe(true);
    // au clavier (ou avec VoiceOver), le focus passe du bouton à l'aimant
    expect(document.activeElement).toBe(aimant);
    expect(sc.texte).toBe(TT.aimant);
    entree(aimant);
    expect(dits).toContain(TT.attrape);
    expect(await jusqua(() => fini)).toBe(true);
    expect(dits).toContain(TT.fin);
    // tout est tombé dans les bacs ; Octave est content
    expect(objets.every((g) => g.style.display === "none")).toBe(true);
    expect(sc.el.querySelector('[data-p="octave-waouh"]')!.getAttribute("opacity")).toBe("1");
    sc.el.remove();
    reduire(false);
  });

  withDom("Plume aide au centre de tri : l'anneau, le doigt, puis le bouton et l'aimant se touchent d'eux-mêmes", async () => {
    reduire(true);
    const sc = D.centreDeTri(makeRng(5), async () => {});
    document.body.appendChild(sc.el);
    const el = sc.el as HTMLElement;
    expect(sc.indice(1)).toBe(TT.bouton);
    expect(sc.indice(2)).toBe(TT.boutonClue);
    expect(sc.el.querySelector(".ct-bouton.hinted")).not.toBeNull();
    expect(sc.indice(3)).toBe(TT.boutonHint3);
    expect(sc.el.querySelector(".sc-doigt")).not.toBeNull();
    expect(sc.indice(4)).toBe("");
    expect(await jusqua(() => el.dataset.etape === "aimant")).toBe(true);
    expect(sc.el.querySelector(".sc-doigt")).toBeNull();
    expect(sc.indice(1)).toBe(TT.aimant);
    expect(sc.indice(2)).toBe(TT.aimantClue);
    sc.indice(3);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    expect(sc.indice(4)).toBe("");
    expect(await jusqua(() => fini)).toBe(true);
    sc.el.remove();
    reduire(false);
  });

  withDom("au centre de tri, l'aide de Plume ne coupe pas l'explication de l'aimant ; la caisse attend son tour au clavier", async () => {
    reduire(true);
    const v = voix();
    const sc = D.centreDeTri(makeRng(8), v.dire);
    document.body.appendChild(sc.el);
    const el = sc.el as HTMLElement, aimant = sc.el.querySelector(".ct-aimant")!;
    expect(aimant.getAttribute("tabindex")).toBe("-1");
    for (const k of [1, 2, 3, 4]) plume(sc, k, v);
    expect(await jusqua(() => el.dataset.etape === "aimant")).toBe(true);
    expect(aimant.getAttribute("tabindex")).toBe("0");
    expect(sc.indice(1)).toBe(TT.aimant);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    for (const k of [2, 3]) plume(sc, k, v);
    expect(plume(sc, 4, v)).toBe("");
    expect(await jusqua(() => el.dataset.etape === "attrape")).toBe(true);
    expect(sc.indice(1)).toBe(""); // la machine travaille : Plume se tait
    expect(await jusqua(() => fini)).toBe(true);
    for (const t of [TT.roule, TT.attrape, TT.fin]) expect(v.coupees()).not.toContain(t);
    sc.el.remove();
    reduire(false);
  });

  test("l'aimant n'attrape que le fer, et les deux déchets en fer s'arrêtent sous ses deux pointes", () => {
    expect(D.TRI_OBJETS.fer).toEqual(["conserve", "couvercle"]);
    // pas la canette : elle est en aluminium (l'astuce des parents le dit aussi)
    for (const l of Object.values(D.TRI_OBJETS)) expect(l).not.toContain("canette");
    expect(D.ASTUCE_TRI).toContain("aluminium");
    expect([D.TRI_PLACES.fer1, D.TRI_PLACES.fer2]).toEqual([D.CT.aimant[0] - D.CT.poles, D.CT.aimant[0] + D.CT.poles]);
    const { MATIERE } = dechetsMod;
    for (const id of D.TRI_OBJETS.fer) expect(MATIERE[id].crate).toBe("metal");
    for (const id of D.TRI_OBJETS.plastique) expect(THING[id].cat).toBe("emballages");
    for (const id of [...D.TRI_OBJETS.papier, ...D.TRI_OBJETS.carton]) expect(["papiers", "emballages"]).toContain(THING[id].cat);
    // sur le tapis, de gauche à droite, sans se chevaucher
    const xs = Object.values(D.TRI_PLACES);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(14);
    expect(xs[0]).toBeGreaterThan(D.CT.tapis[0]);
    expect(xs[xs.length - 1]).toBeLessThan(D.CT.tapis[1]);
  });

  test("le chapitre 1 sans le camion : qu'est-ce qu'on jette à la poubelle ?", () => {
    const { byLevel } = _dechetsData;
    const r = makeRng(7);
    const kinds = new Set<string>();
    const s = { papiers: "jaune", cuisine: "marron", couleurs: "nationales" } as const;
    for (let n = 0; n < 400; n++) {
      const it = byLevel(1, r, s);
      kinds.add(it.kind);
      if (it.kind !== "poubelle") continue;
      expect(A_JETER).toContain(it.target);
      expect(it.choices.length).toBe(3);
      for (const c of it.choices) if (c !== it.target) { expect(A_GARDER[c]).toBeDefined(); expect(it.retry[c]).toBe(POUBELLE.garde(A_GARDER[c].nom)); }
      expect(it.win).toBe(`Oui ! ${POUBELLE.why(it.target)}`);
      expect(it.why).not.toMatch(/^Oui/); // l'indice 4 la redit avant que l'enfant ait répondu
    }
    expect(kinds).toEqual(new Set(["poubelle", "qui", "rue"]));
    // les phrases (et les mots des cartes) sont dans la liste des phrases enregistrées
    const lignes = new Set(voixDechets().map((x) => x.text));
    for (const id of A_JETER) expect(lignes.has(`Oui ! ${POUBELLE.why(id)}`)).toBe(true);
    for (const g of Object.values(A_GARDER)) expect(lignes.has(POUBELLE.garde(g.nom))).toBe(true);
    for (const t of D.lignesSceneTri()) expect(lignes.has(t)).toBe(true);
    expect(lignes.has(POUBELLE.prompt) && lignes.has(POUBELLE.clue)).toBe(true);
  });
});

describe("les peintures et l'appli parlent du même repère", () => {
  const lire = (f: string) => readFileSync(new URL(`../scripts/illustration/${f}`, import.meta.url), "utf8");
  const nombres = (s: string) => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const constante = (src: string, nom: string) => {
    const m = src.match(new RegExp(`^${nom} = (.+?)(?:\\s+#.*)?$`, "m"));
    if (!m) throw new Error(`constante absente : ${nom}`);
    return m[1];
  };

  test("la goutte : la rivière, le nuage, la mer ; la ville, ses tuyaux et sa station d'épuration", () => {
    const src = lire("goutte_vivante.py");
    expect(nombres(constante(src, "RIVIERE"))).toEqual(G.GV_RIVIERE.flat());
    expect(nombres(constante(src, "NUAGE"))).toEqual([G.GV_NUAGE.x, G.GV_NUAGE.y]);
    expect(nombres(constante(src, "MER_N"))).toEqual([G.GV_MER.x0, G.GV_MER.y]);
    const V = G.GV_VILLE;
    const solV = nombres(constante(src, "SOL_V"))[0];
    expect(solV).toBe(V.sol);
    expect(nombres(constante(src, "RIV_V"))[0]).toBe(V.riviere);
    expect([nombres(constante(src, "POMPE"))[0], solV]).toEqual([...V.pompe]);
    expect([nombres(constante(src, "USINE"))[0], solV]).toEqual([...V.usine]);
    expect(nombres(constante(src, "CHATEAU"))).toEqual([...V.chateau]);
    expect(nombres(constante(src, "ROBINET"))).toEqual([...V.robinet]);
    expect(nombres(constante(src, "EVIER"))).toEqual([...V.evier]);
    expect(nombres(constante(src, "BASSINS"))).toEqual(V.bassins.flat());
    expect(nombres(constante(src, "BASSIN_BAS"))[0]).toBe(V.bassinBas);
    expect(solV + nombres(constante(src, "EAU_BASSIN"))[0]).toBe(V.eauBassin);
    expect(solV + nombres(constante(src, "PASSAGE"))[0]).toBe(V.passage);
    expect(solV + nombres(constante(src, "EGOUT"))[0]).toBe(V.egout);
  });

  test("le centre de tri : le tapis, l'aimant, les bacs, le gros bouton", () => {
    const src = lire("centre_tri.py");
    const sol = nombres(constante(src, "SOL"))[0];
    expect(sol).toBe(D.CT.sol);
    expect(nombres(constante(src, "TAPIS_Y"))[0]).toBe(D.CT.tapisY);
    expect(nombres(constante(src, "TAPIS"))).toEqual([...D.CT.tapis]);
    expect(nombres(constante(src, "AIMANT"))).toEqual([...D.CT.aimant]);
    expect(nombres(constante(src, "BOUTON"))).toEqual([...D.CT.bouton]);
    // l'ouverture des bacs : 20 au-dessus du sol (leur hauteur), plus le bord
    for (const [nom, cle] of [["BAC_METAL", "metal"], ["BAC_PAPIER", "papier"], ["BAC_PLASTIQUE", "plastique"]] as const)
      expect(nombres(constante(src, nom))[0]).toBe(D.CT.bacs[cle][0]);
    for (const b of Object.values(D.CT.bacs)) expect(b[1]).toBe(sol - 20 + 1);
    // le tapis qui monte : du tas jusqu'au grand tapis
    const [ax, ay, bx] = nombres(constante(src, "MONTEE")), by = D.CT.tapisY; // MONTEE = [(64, 122), (98, TAPIS_Y)]
    expect(Math.hypot(D.CT.montee[0][0] - ax, D.CT.montee[0][1] - ay)).toBeLessThan(4);
    expect(Math.hypot(D.CT.montee[1][0] - bx, D.CT.montee[1][1] - by)).toBeLessThan(3);
  });
});
