// Retours de l'essai, lot D bis : le volcan qu'on fait vivre à chaque partie (une scène au début, une à la fin), la
// tenue d'Octave cohérente d'un bout à l'autre de la partie, les parties du volcan qui réagissent au doigt.
import { describe, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

const withDom = (name: string, fn: () => void | Promise<void>, ms = 20000) =>
  test(name, async () => {
    GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
    try { await fn(); } finally { await GlobalRegistrator.unregister(); }
  }, ms);

const { createProfile } = await import("../src/app");
const { knownSet } = await import("../src/content");
const { makeRng } = await import("../src/core");
const volcanMod = await import("../src/activities/volcan");
const { volcan, MONTE, REFROIDIR, SEANCE } = volcanMod;

const nouveauCtx = (s: number) => {
  const p = createProfile({ name: "E", ageMonths: 54, color: "#FFC145", readingK: 5, countTo: 20, flags: 0 });
  return { profile: p, rng: makeRng(s), known: knownSet(5), now: Date.now() } as never;
};
// « Réduire les animations » : chaque scène se pose d'un coup
const reduire = (oui: boolean) => {
  (globalThis as { matchMedia?: unknown }).matchMedia = (q: string) => ({ matches: oui && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
};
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
  return { dire, journal };
}
const entree = (el: Element) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const vue = (stage: HTMLElement, reponses: boolean[]) =>
  ({ stage, rng: makeRng(1), say: async () => {}, answer: (ok: boolean) => { reponses.push(ok); }, hintStep: () => 0 }) as never;

describe("le volcan qu'on fait vivre à chaque partie (lot D bis)", () => {
  withDom("au début : Octave enfile sa combinaison, puis l'enfant réveille le volcan ; la suite attend l'éruption", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = volcan.ouverture!(nouveauCtx(1), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    // d'abord la marionnette : Octave s'habille, Plume dit « En route pour le volcan ! »
    expect(sc.el.querySelector(".vintro-scene svg")).not.toBeNull();
    expect(sc.texte).toBe(SEANCE);
    // l'aide de Plume (ou la fin de la marionnette) amène la coupe : la poche de magma est un bouton
    expect(sc.indice(1)).toBe(MONTE.prompt);
    const poche = sc.el.querySelector('[data-t="chambre"]')!;
    expect([poche.getAttribute("role"), poche.getAttribute("tabindex")]).toEqual(["button", "0"]);
    expect(sc.texte).toBe(MONTE.prompt);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    // l'enfant pousse le magma (ici au clavier, comme VoiceOver) : rien ne se finit avant l'éruption
    for (let k = 0; k < 5; k++) entree(poche);
    await attendre(20);
    expect(fini).toBe(false);
    entree(poche);
    expect(sc.el.querySelector(".veruption")).not.toBeNull();
    await attendre(1300);
    expect(fini).toBe(true);
    expect(dits).toContain(`Bravo ! ${MONTE.why}`);
    sc.el.remove();
    reduire(false);
  });

  withDom("Plume aide : la poche brille, puis la flèche (qui ne prend pas le doigt), puis le volcan se réveille de lui-même", async () => {
    reduire(true);
    const sc = volcan.ouverture!(nouveauCtx(2), async () => {})!;
    document.body.appendChild(sc.el);
    sc.indice(1);
    expect(sc.indice(2)).toBe(MONTE.clue);
    expect(sc.el.querySelector(".vv.hinted")).not.toBeNull();
    expect(sc.indice(3)).toBe(MONTE.hint3);
    expect(sc.el.querySelector(".varrow")!.getAttribute("pointer-events")).toBe("none");
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    // le 4e indice : la scène dit elle-même l'aide de Plume (l'hôte ne dit rien), puis le magma monte
    expect(sc.indice(4)).toBe("");
    await attendre(3200 + 1300);
    expect(fini).toBe(true);
    sc.el.remove();
    reduire(false);
  });

  withDom("le 4e indice ne coupe pas le « bravo » ; après l'éruption, l'oreille redit le bravo, pas la consigne", async () => {
    reduire(true);
    const v = voix();
    const sc = volcan.ouverture!(nouveauCtx(4), v.dire)!;
    document.body.appendChild(sc.el);
    const plume = (k: number) => { const t = sc.indice(k); if (t) void v.dire(t); return t; };
    plume(1); plume(2); plume(3);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    expect(plume(4)).toBe("");
    for (let i = 0; i < 120 && !fini; i++) await attendre(50);
    expect(fini).toBe(true);
    const lignes = v.journal.map((l) => l.t);
    expect(lignes.indexOf(MONTE.hint4)).toBeLessThan(lignes.indexOf(`Bravo ! ${MONTE.why}`));
    const coupees = v.journal.filter((l) => l.coupee).map((l) => l.t);
    for (const t of [MONTE.hint4, `Bravo ! ${MONTE.why}`]) expect(coupees).not.toContain(t);
    expect(sc.texte).toBe(`Bravo ! ${MONTE.why}`);
    expect(sc.indice(1)).toBe("");
    sc.el.remove();
    reduire(false);
  });

  withDom("« Réduire les animations » : Octave est prêt dès le début de la partie (la marionnette se pose d'un coup)", async () => {
    reduire(true);
    const sc = volcan.ouverture!(nouveauCtx(5), async () => {})!;
    document.body.appendChild(sc.el);
    const piece = (nom: string) => sc.el.querySelector<SVGGElement>(`.vintro-scene [data-p="${nom}"]`)!;
    expect(piece("pret").getAttribute("opacity")).toBe("1");
    for (const nom of ["nu", "en-combi", "combi", "casque"]) expect(piece(nom).style.display).toBe("none");
    sc.el.remove();
    reduire(false);
  });

  withDom("à la fin : le soleil fait passer le temps, la lave refroidit ; la partie se termine ensuite", async () => {
    reduire(true);
    const dits: string[] = [];
    const sc = volcan.cloture!(nouveauCtx(3), async (t) => { dits.push(t); })!;
    document.body.appendChild(sc.el);
    expect(sc.texte).toBe(REFROIDIR.prompt);
    const soleil = sc.el.querySelector(".vv-soleil")!;
    expect([soleil.getAttribute("role"), soleil.getAttribute("tabindex")]).toEqual(["button", "0"]);
    let fini = false;
    void sc.fin.then(() => { fini = true; });
    for (let k = 0; k < 3; k++) entree(soleil);
    await attendre(800);
    expect(fini).toBe(false); // trois bonds : pas encore de l'autre côté
    entree(soleil);
    const op = (nom: string) => Number(sc.el.querySelector(`[data-p="${nom}"]`)!.getAttribute("opacity"));
    expect([op("pierre-d"), op("terre"), op("plantes")]).toEqual([1, 1, 1]);
    await attendre(800);
    expect(fini).toBe(true);
    expect(dits).toContain(`Bravo ! ${REFROIDIR.why}`);
    sc.el.remove();
    reduire(false);
  });

  withDom("Octave est habillé dès le début de la partie ; le masque, une fois mis, il le garde, et on ne le redemande pas", () => {
    reduire(true);
    let masques = 0, apres = 0;
    for (let g = 1; g <= 40; g++) {
      const ctx = nouveauCtx(200 + g);
      volcan.ouverture!(ctx, async () => {});
      let mis = false;
      for (let n = 0; n < 12; n++) {
        const it = volcan.generate(5, ctx) as never as { habit?: string; porte?: string; prompt: string };
        volcan.intro!(it as never, ctx);
        if (it.habit) {
          expect(it.prompt).toContain("Octave");
          // jamais déshabillé : combinaison et casque dès le début, puis le masque
          expect(it.porte).toBe(mis ? "masque" : "casque");
          if (it.habit === "masque") { expect(mis).toBe(false); mis = true; masques++; } else if (mis) apres++;
        }
      }
    }
    expect(masques).toBeGreaterThan(0);
    expect(apres).toBeGreaterThan(0);
    reduire(false);
  });

  withDom("au métier : la bonne réponse fait briller ce qui le protège, ou lui fait mettre son masque ; la fête attend", async () => {
    reduire(true);
    for (const habit of ["combi", "masque"]) {
      let it: any;
      for (let n = 0; n < 300 && !(it && it.habit === habit); n++) it = volcan.generate(5, nouveauCtx(400 + n));
      it.porte = "casque";
      const stage = document.createElement("div"); document.body.appendChild(stage);
      const reponses: boolean[] = [];
      volcan.render(it, vue(stage, reponses));
      expect(stage.querySelector("[data-sans-hote]")).not.toBeNull(); // un seul Octave : l'hôte s'efface
      const op = (pc: string) => stage.querySelector(`.vv-habille [data-p="${pc}"]`)!.getAttribute("opacity");
      expect([op("casque"), op("masque")]).toEqual(["1", "0"]); // habillé (combinaison et casque), sans masque
      (stage.querySelector(`[data-t="${it.target}"]`) as HTMLElement).click();
      (stage.querySelector(`[data-t="${it.choices.find((c: string) => c !== it.target)}"]`) as HTMLElement).click(); // pendant ce temps : rien
      expect(reponses).toEqual([]);
      expect(op(habit === "masque" ? "masque" : "casque")).toBe("1");
      await attendre(400);
      expect(reponses).toEqual([true]);
      stage.remove();
    }
    reduire(false);
  });

  withDom("chaque partie touchée réagit (bonne réponse ou non), puis tout s'efface", async () => {
    reduire(false);
    let it: any;
    for (let n = 0; n < 50 && !(it && it.kind === "partie"); n++) it = volcan.generate(1, nouveauCtx(600 + n));
    for (const t of ["chambre", "cheminee", "cratere", "coulee", "cendres"]) {
      const stage = document.createElement("div"); document.body.appendChild(stage);
      volcan.render(it, vue(stage, []));
      (stage.querySelector(`[data-t="${t}"]`) as unknown as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const reac = () => stage.querySelectorAll('[data-p^="reac-"]').length;
      expect({ t, n: reac() > 0 }).toEqual({ t, n: true });
      // sous Octave et sous les zones : jamais par-dessus ce qu'on touche
      const svg = stage.querySelector(".vv svg")!;
      expect(svg.lastElementChild!.getAttribute("data-p")).toBe("zones");
      await attendre(1400);
      expect({ t, n: reac() }).toEqual({ t, n: 0 });
      stage.remove();
    }
  });
});
