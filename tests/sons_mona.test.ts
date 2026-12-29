import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 2 : « Les sons de Mona ». Les contenus (mots repères, premiers sons, mots à composer), le suivi son
// par son (D24 : l'appli propose, le parent confirme), les six niveaux, la leçon « C'est… », et ce que l'enfant voit et
// entend. Le parcours tests/e2e/sons.py joue l'activité au doigt dans Chrome.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { makeRng, stepStaircase, SKILLS } = await import("../src/core");
const { freshItem } = await import("../src/host");
const { GRAPHEME_ORDER } = await import("../src/content");
const { imageImagier } = await import("../src/imagier");
const { normalize } = await import("../src/services");
const S = await import("../src/sons");
const { sons, voiceLines, glypheSon } = await import("../src/activities/sons");
type Lecteur = { knownK: number; sons?: import("../src/sons").Suivis };
type Item = import("../src/activities/sons").SonItem;

const JOUR = 86_400_000, J1 = Date.UTC(2026, 11, 22, 10);
const profil = (knownK = 0, suivi?: Lecteur["sons"], plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK, sons: suivi, ...plus }) as never as Lecteur;
const ctx = (p: Lecteur, graine: number) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: J1 }) as never;
const items = (level: number, p: Lecteur, n = 300): Item[] => Array.from({ length: n }, (_, i) => sons.generate(level, ctx(p, i + 1)));
/** un enfant à qui la leçon a présenté ses sons à apprendre */
const presente = (k: number) => profil(k, Object.fromEntries(S.aApprendre(profil(k)).map((g) => [g, { vu: J1 }])));
/** un enfant qui a déjà fait, aujourd'hui, ce qu'il avait à faire avec ses sons nouveaux : les exercices propres au niveau */
const apres = (k: number) => profil(k, Object.fromEntries(S.aApprendre(profil(k)).map((g) => [g, { vu: J1, montre: 1, montreLe: S.jourDe(J1), ditLe: S.jourDe(J1) }])));
const vu = (...gs: string[]) => Object.fromEntries(gs.map((g) => [g, { vu: J1 }]));

describe("les contenus", () => {
  test("chaque son a son mot repère et sa lettre à tracer ; toutes les images sont dans l'imagier", () => {
    expect(Object.keys(S.REPERES).sort()).toEqual([...GRAPHEME_ORDER].sort());
    for (const g of GRAPHEME_ORDER) {
      expect({ g, image: !!imageImagier(S.REPERES[g].e) }).toEqual({ g, image: true });
      expect(glypheSon(g).prims.length).toBeGreaterThan(0);
      // le mot repère s'écrit avec ce son ; la plupart commencent par lui
      expect(S.REPERES[g].mot.replace("î", "i")).toContain(g);
    }
    // deux lettres côte à côte, sans se toucher : la planche s'élargit s'il le faut (pas pour IN ni OI : le I est étroit)
    for (const g of S.DIGRAMMES) expect(glypheSon(g).prims.length).toBeGreaterThan(glypheSon(g[0]).prims.length);
    expect(glypheSon("ou").cadre!.l).toBeGreaterThan(116);
  });
  test("les premiers sons : le mot commence par le son et par sa lettre, jamais par deux lettres d'un autre son", () => {
    for (const [g, mots] of Object.entries(S.PREMIERS_MOTS)) for (const { mot, e } of mots) {
      expect({ mot, image: !!imageImagier(e) }).toEqual({ mot, image: true });
      expect(mot.replace(/^î/, "i").startsWith(g)).toBe(true);
    }
    const mots = (g: string) => S.PREMIERS_MOTS[g].map((x) => x.mot);
    for (const w of ["chat", "chien", "citron", "cœur"]) expect(mots("c")).not.toContain(w);
    for (const w of ["ours", "oiseau"]) expect(mots("o")).not.toContain(w);
    expect(mots("a")).not.toContain("ancre");
    expect(mots("g")).not.toContain("girafe");
    expect(mots("ch")).toContain("chat");
    // assez de sons pour jouer au niveau 3 dès les trois premiers (a, i, o)
    for (const g of ["a", "i", "o"]) expect(mots(g).length).toBeGreaterThan(0);
  });
  test("les mots à composer s'écrivent exactement comme ils s'entendent, avec les 26 sons", () => {
    expect(S.MOTS_SONS.length).toBeGreaterThan(40);
    expect(new Set(S.MOTS_SONS.map((m) => m.mot)).size).toBe(S.MOTS_SONS.length);
    for (const m of S.MOTS_SONS) {
      expect(m.gp.join("")).toBe(m.mot);
      for (const g of m.gp) expect(GRAPHEME_ORDER).toContain(g);
      expect({ mot: m.mot, image: !!imageImagier(m.e) }).toEqual({ mot: m.mot, image: true });
    }
  });
});

describe("le suivi, son par son (D24)", () => {
  test("présenté, montré, retrouvé, puis acquis après deux jours réussis", () => {
    const p = profil(0);
    expect(S.etatSon(p, "a")).toBe("nouveau");
    S.noterSon(p, "a", "vu", true, J1); expect(S.etatSon(p, "a")).toBe("vu");
    S.noterSon(p, "a", "montrer", true, J1); expect(S.etatSon(p, "a")).toBe("montre");
    S.noterSon(p, "a", "dire", true, J1); S.noterSon(p, "a", "dire", true, J1 + 3600_000);
    expect(S.etatSon(p, "a")).toBe("retrouve"); // deux fois le même jour ne suffisent pas
    S.noterSon(p, "a", "dire", true, J1 + JOUR); expect(S.etatSon(p, "a")).toBe("retrouve"); // retrouvé, mais pas montré ce jour-là
    S.noterSon(p, "a", "montrer", true, J1 + JOUR); expect(S.etatSon(p, "a")).toBe("acquis"); // dans un ordre ou dans l'autre
    // une erreur au premier essai, plus tard : le son redevient un son à travailler
    S.noterSon(p, "a", "dire", false, J1 + 2 * JOUR);
    expect(S.etatSon(p, "a")).toBe("retrouve");
  });
  test("un jour avec une erreur sur ce son ne compte pas, et une erreur efface le dernier jour réussi", () => {
    const p = profil(0);
    const jour = (t: number) => { S.noterSon(p, "a", "montrer", true, t); S.noterSon(p, "a", "dire", true, t); };
    S.noterSon(p, "a", "montrer", false, J1); jour(J1); expect(p.sons!.a.jours).toBeUndefined();
    jour(J1 + JOUR); jour(J1 + 2 * JOUR); expect(S.acquis(p, "a")).toBe(true);
    S.noterSon(p, "a", "montrer", false, J1 + 3 * JOUR); expect(p.sons!.a.jours).toHaveLength(1);
    jour(J1 + 3 * JOUR); expect(p.sons!.a.jours).toHaveLength(1); // le jour de l'erreur ne compte pas, même rattrapé
    S.noterSon(p, "a", "dire", false, J1 + 4 * JOUR); expect(p.sons!.a.jours).toBeUndefined();
  });
  test("ce qu'il reste à faire aujourd'hui : montrer chaque son présenté, puis le retrouver", () => {
    expect(S.resteDuJour(profil(0), J1)).toEqual([]); // rien n'a encore été présenté
    const p = profil(0, vu("a", "i", "o"));
    expect(S.resteDuJour(p, J1)).toEqual([{ g: "a", quoi: "montrer" }, { g: "i", quoi: "montrer" }, { g: "o", quoi: "montrer" }]);
    S.noterSon(p, "a", "montrer", true, J1); expect(S.resteDuJour(p, J1)[0]).toEqual({ g: "a", quoi: "dire" });
    S.noterSon(p, "a", "dire", true, J1); expect(S.resteDuJour(p, J1).map((x) => x.g)).toEqual(["i", "o"]);
    expect(S.resteDuJour(p, J1 + JOUR)).toHaveLength(3);
  });
  test("un mois de jeu, six exercices par jour : un enfant qui sait avance, un enfant qui touche au hasard presque pas", () => {
    const jouer = (k: number, juste: (it: Item) => number, graine: number) => {
      const p = profil(k), r = makeRng(graine), seen: Record<string, number> = {}, eus = new Set<string>();
      let stair = { level: sons.startLevel(p as never), up: 0, down: 0 };
      const vraie = Date.now;
      try {
        for (let d = 0; d < 30; d++) {
          const now = J1 + d * JOUR; Date.now = () => now;
          for (const g of S.aApprendre(p)) S.noterSon(p, g, "vu", true, now); // la leçon du début de la partie
          for (let i = 0; i < 6; i++) {
            const it = freshItem(sons, stair.level, { profile: p, rng: r, known: new Set<string>(), now } as never, seen, 80, now - 1000), ok = r.next() < juste(it);
            stair = stepStaircase(stair, ok, !ok, 6); sons.onResult!(it, ok, { profile: p } as never, {} as never, 0);
          }
          for (const g of GRAPHEME_ORDER) if (S.acquis(p, g)) eus.add(g);
          while (S.sonPropose(p)) S.accepterSon(p);
        }
      } finally { Date.now = vraie; }
      return eus.size;
    };
    const moyenne = (k: number, juste: (it: Item) => number) => { let s = 0; for (let g = 1; g <= 12; g++) s += jouer(k, juste, g); return s / 12; };
    expect(moyenne(0, () => 1)).toBeGreaterThan(18);
    expect(moyenne(15, () => 1)).toBeGreaterThan(9); // même aux niveaux des mots, les sons nouveaux continuent d'arriver
    expect(moyenne(0, () => 0.8)).toBeGreaterThan(8);
    expect(moyenne(0, (it) => it.guess)).toBeLessThan(3);
  });
  test("trois sons à la fois, dans l'ordre ; un son acquis laisse la place au suivant sans attendre le parent", () => {
    expect(S.aApprendre(profil(0))).toEqual(["a", "i", "o"]);
    expect(S.aApprendre(profil(9))).toEqual(["p", "t", "f"]);
    expect(S.aApprendre(profil(26))).toEqual([]);
    const p = profil(0, { i: { vu: J1, montre: 1, jours: ["2026-12-20", "2026-12-21"] } });
    expect(S.aApprendre(p)).toEqual(["a", "o", "u"]);
    expect(S.aReviser(p)).toEqual(["i"]);
  });
  test("l'appli propose un seul son, le prochain de l'ordre ; le parent ajoute, ou répond « Pas encore »", () => {
    const ok = { vu: J1, montre: 1, jours: ["2026-12-20", "2026-12-21"] };
    const p = profil(0, { a: { ...ok }, i: { ...ok }, u: { ...ok } });
    expect(S.sonPropose(p)).toBe("a");
    S.refuserSon(p);
    expect(S.sonPropose(p)).toBeNull(); expect(p.knownK).toBe(0);
    S.noterSon(p, "a", "montrer", true, J1 + 5 * JOUR); S.noterSon(p, "a", "dire", true, J1 + 5 * JOUR); // un nouveau jour réussi : on repropose
    expect(S.sonPropose(p)).toBe("a");
    S.accepterSon(p); expect(p.knownK).toBe(1);
    expect(S.sonPropose(p)).toBe("i");
    S.accepterSon(p); expect(p.knownK).toBe(2);
    expect(S.sonPropose(p)).toBeNull(); // le o n'est pas acquis : le u attend son tour
    S.accepterSon(p); expect(p.knownK).toBe(2);
  });
  test("« Pas encore », puis une erreur : la question ne revient pas avec un jour plus ancien", () => {
    const p = profil(0, { a: { vu: J1, montre: 3, jours: ["2026-12-8", "2026-12-9", "2026-12-10"] } });
    S.refuserSon(p); S.noterSon(p, "a", "dire", false, J1);
    expect(p.sons!.a.jours).toHaveLength(2); expect(S.sonPropose(p)).toBeNull();
  });
  test("le parent retire des sons connus : ils sont à retravailler, pas reproposés aussitôt ; en ajouter ne touche à rien", () => {
    const jours = ["2026-12-20", "2026-12-21"], p = profil(3, { i: { vu: 5, montre: 2, montreLe: "2026-12-21", jours }, u: { vu: 6, montre: 1 } });
    S.reglerConnus(p, 1);
    expect(p.knownK).toBe(1); expect(p.sons!.i).toEqual({ vu: 5 }); expect(S.sonPropose(p)).toBeNull(); expect(S.aApprendre(p)).toEqual(["i", "o", "u"]);
    S.reglerConnus(p, 9); expect(p.knownK).toBe(9); expect(p.sons!.u).toEqual({ vu: 6, montre: 1 });
  });
  test("dans une sauvegarde : le suivi est gardé, ce qui est abîmé est écarté, une ancienne sauvegarde n'en a pas", () => {
    const base = { version: 1, profiles: [{ id: "a", name: "Nina", ageMonths: 50, knownK: 3 }] };
    expect(normalize(base).profiles[0].sons).toBeUndefined();
    const lu = normalize({ ...base, profiles: [{ ...base.profiles[0], sons: { m: { vu: 5, montre: 2, montreLe: "2026-12-20", ditLe: 4, erreurLe: "hier", jours: ["2026-12-20", 7, "2026-12-20", "x"], refus: "2026-12-20" }, zz: { vu: 1 }, a: "non", i: { montre: -4 } } }] }).profiles[0].sons;
    expect(lu).toEqual({ m: { vu: 5, montre: 2, montreLe: "2026-12-20", jours: ["2026-12-20"], refus: "2026-12-20" }, i: {} });
    expect(normalize({ ...base, profiles: [{ ...base.profiles[0], sons: ["a"] }] }).profiles[0].sons).toBeUndefined();
  });
});

describe("les six niveaux", () => {
  test("niveau 1 : les trois sons nouveaux, montrer parmi deux, retrouver, tracer", () => {
    const its = items(1, profil(0));
    expect(new Set(its.map((x) => x.kind))).toEqual(new Set(["montrer", "dire", "tracer"]));
    expect(new Set(its.map((x) => x.cible))).toEqual(new Set(["a", "i", "o"]));
    for (const it of its.filter((x) => x.kind !== "tracer")) { expect(it.choix).toHaveLength(2); expect(it.choix).toContain(it.cible); expect(new Set(it.choix).size).toBe(2); }
  });
  test("un son nouveau revient chaque jour (il faut deux jours pour l'acquérir) ; un son connu laisse la place aux autres", () => {
    const p = presente(9), demain = { profile: p, rng: makeRng(5), known: new Set<string>(), now: J1 + JOUR } as never;
    const neuf = items(2, p).find((x) => x.kind === "dire" && x.cible === "p") ?? items(2, apres(9)).find((x) => x.kind === "dire" && x.cible === "p")!, connu = items(2, apres(9)).find((x) => x.kind === "dire" && x.cible === "m")!;
    expect(neuf.jour).toBe("2026-12-22"); expect(connu.jour).toBeUndefined();
    const autre = Array.from({ length: 900 }, () => sons.generate(2, demain)).find((x) => x.kind === "dire" && x.cible === "p")!;
    expect(sons.identity!(autre)).not.toBe(sons.identity!(neuf));
  });
  test("les sons connus reviennent en révision, moins souvent que les nouveaux", () => {
    const its = items(1, presente(9), 600);
    const neufs = its.filter((x) => ["p", "t", "f"].includes(x.cible)).length;
    expect(neufs / its.length).toBeGreaterThan(0.75); expect(neufs / its.length).toBeLessThan(0.95);
    for (const it of its) expect(GRAPHEME_ORDER.slice(0, 12)).toContain(it.cible);
  });
  const lettres = (it: Item) => [...(it.choix ?? []), ...(it.tuiles ?? []), ...(it.motSons?.gp ?? []), ...(it.kind === "composer" || it.kind === "lire" ? [] : [it.cible])];
  test("jamais une lettre que l'enfant n'a pas rencontrée, à aucun niveau", () => {
    for (const k of [0, 3, 9, 15, 19, 23, 26]) for (const level of [1, 2, 3, 4, 5, 6]) {
      const p = presente(k), rencontrees = new Set([...GRAPHEME_ORDER.slice(0, k), ...Object.keys(p.sons ?? {})]);
      for (const it of items(level, p, 120)) for (const g of lettres(it)) expect({ k, level, kind: it.kind, g, vue: rencontrees.has(g) }).toEqual({ k, level, kind: it.kind, g, vue: true });
    }
  });
  test("un son acquis au milieu d'une partie : le suivant attend sa leçon, il n'arrive pas dans les exercices", () => {
    const jours = ["2026-12-21", "2026-12-22"], p = profil(0, { ...vu("a", "o"), i: { vu: J1, montre: 2, montreLe: "2026-12-22", ditLe: "2026-12-22", jours } });
    expect(S.aApprendre(p)).toEqual(["a", "o", "u"]);
    for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(level, p, 150)) expect(lettres(it)).not.toContain("u");
  });
  test("aucune mauvaise réponse défendable : j et g (girafe), s et c (citron), é et e jamais ensemble ; pas d'image repère d'un autre son", () => {
    const paires = [["j", "g"], ["s", "c"], ["é", "e"]];
    for (const k of [9, 15, 19, 22, 26]) for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(level, k > 23 ? profil(k) : presente(k), 200)) {
      if (it.kind === "lire" || it.kind === "tracer") continue;
      const l = it.kind === "composer" ? null : it.choix ?? it.tuiles!;
      if (l) for (const [a, b] of paires) if (it.cible === a || it.cible === b) expect({ cible: it.cible, l, ensemble: l.includes(a) && l.includes(b) }).toEqual({ cible: it.cible, l, ensemble: false });
      if (it.kind === "composer") for (const x of it.tuiles!.filter((t) => !it.motSons!.gp.includes(t))) for (const g of it.motSons!.gp) expect(S.defendable(x, g)).toBe(false);
      // « avion » pour a : jamais « an » ; « olive » pour o : jamais « ou », « on », « oi »
      if (it.kind === "premier" && it.cible.length === 1) for (const x of it.choix!) if (x.length > 1) expect(x[0]).not.toBe(it.cible);
    }
    for (const g of ["on", "e", "in"]) for (const mots of Object.values(S.PREMIERS_MOTS)) expect(mots.map((m) => m.mot)).not.toContain(S.REPERES[g].mot);
  });
  test("la chasse en minuscules : jamais un I et un l, la même barre à l'écran", () => {
    for (const k of [3, 4, 5, 9]) for (const level of [3, 4, 5, 6]) for (const it of items(level, presente(k), 400).filter((x) => x.kind === "chasse" && (x.cible === "i" || x.cible === "l")))
      expect({ k, tuiles: it.tuiles, melange: it.tuiles!.includes("i") && it.tuiles!.includes("l") }).toEqual({ k, tuiles: it.tuiles, melange: false });
  });
  test("niveau 2 : montrer parmi trois, et la chasse aux lettres (trois fois la même)", () => {
    const its = items(2, presente(3));
    for (const it of its.filter((x) => x.kind === "montrer")) expect(it.choix).toHaveLength(3);
    const chasses = its.filter((x) => x.kind === "chasse");
    expect(chasses.length).toBeGreaterThan(20);
    for (const it of chasses) { expect(it.tuiles).toHaveLength(6); expect(it.tuiles!.filter((g) => g === it.cible)).toHaveLength(3); }
  });
  test("niveau 3 : le premier son d'une image ; la minuscule apparaît à côté de la capitale", () => {
    const its = items(3, apres(9));
    const premiers = its.filter((x) => x.kind === "premier");
    expect(premiers.length).toBeGreaterThan(100);
    for (const it of premiers) {
      expect(S.PREMIERS_MOTS[it.cible].map((x) => x.mot)).toContain(it.mot!);
      expect(it.script).toBe(true); expect(it.choix).toContain(it.cible);
    }
    for (const it of items(2, profil(9), 100)) expect(it.script).toBeFalsy();
    // « ours » : jamais le o ni le u parmi les choix (il s'écrit avec eux)
    for (const it of items(3, apres(17), 900).filter((x) => x.kind === "premier" && x.cible === "ou")) { expect(it.choix).not.toContain("o"); expect(it.choix).not.toContain("u"); }
  });
  test("niveau 4 : composer un mot de deux ou trois sons ; niveau 6 : quatre ou cinq, puis lire", () => {
    const n4 = items(4, apres(18)).filter((x) => x.kind === "composer");
    expect(n4.length).toBeGreaterThan(100);
    for (const it of n4) { expect(it.motSons!.gp.length).toBeLessThanOrEqual(3); for (const g of it.motSons!.gp) expect(it.tuiles).toContain(g); }
    const n6 = items(6, profil(26));
    for (const it of n6.filter((x) => x.kind === "composer")) expect([4, 5]).toContain(it.motSons!.gp.length);
    const lus = n6.filter((x) => x.kind === "lire");
    expect(lus.length).toBeGreaterThan(50);
    for (const it of lus) { expect(it.images).toHaveLength(3); expect(it.images!.map((m) => m.mot)).toContain(it.cible); }
    // deux fois le même son dans un mot (« moto ») : deux tuiles
    const moto = n6.concat(items(6, profil(26), 900)).find((x) => x.kind === "composer" && x.cible === "moto")!;
    expect(moto.tuiles!.filter((g) => g === "o").length).toBe(2);
  });
  test("niveau 5 : les sons à deux lettres, parmi des lettres qui leur ressemblent", () => {
    const its = items(5, presente(22));
    const dig = its.filter((x) => x.skill === "LECT.DIGRAMME");
    expect(dig.length).toBeGreaterThan(80);
    for (const it of dig) expect(S.estDigramme(it.cible) || it.motSons!.gp.some(S.estDigramme)).toBe(true);
    for (const it of dig.filter((x) => x.kind === "montrer" && x.cible === "ou")) expect(it.choix!.some((g) => ["o", "u", "on"].includes(g))).toBe(true);
  });
  test("pas encore assez de sons pour un niveau : des exercices plus simples, sans se bloquer", () => {
    for (const level of [4, 5, 6]) for (const it of items(level, profil(0), 80)) expect(["montrer", "chasse", "dire", "tracer", "premier"]).toContain(it.kind);
  });
  test("chaque exercice a une compétence de l'activité ; toutes sont dans le référentiel et servent", () => {
    const vues = new Set<string>();
    for (const k of [0, 9, 22]) for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(level, profil(k), 80)) { expect(sons.skills).toContain(it.skill); vues.add(it.skill); }
    expect([...vues].sort()).toEqual([...sons.skills].sort());
    for (const s of sons.skills) expect(SKILLS.some((x) => x.id === s)).toBe(true);
    for (const s of ["LECT.SON.MONTRER", "LECT.SON.DIRE", "LECT.SON.TRACER", "LECT.MOT.COMPOSER", "LECT.DIGRAMME"]) expect(SKILLS.find((x) => x.id === s)?.activity).toBe("sons");
  });
  test("le niveau de départ suit ce que l'enfant connaît déjà", () => {
    expect([0, 5, 11, 15, 26].map((k) => sons.startLevel(profil(k) as never))).toEqual([1, 2, 3, 4, 4]);
  });
});

describe("ce que l'enfant voit et entend", () => {
  const scene = (it: Item) => {
    const stage = document.createElement("div"); document.body.replaceChildren(stage);
    const dits: string[] = [], rep: { ok: boolean; retry?: string }[] = [];
    let aides = 0;
    const view = { stage, rng: makeRng(1), say: (t: string) => { dits.push(t); return Promise.resolve(); }, hintStep: () => aides, answer: (ok: boolean, _e: unknown, retry?: string) => rep.push({ ok, retry }) } as never;
    sons.render(it, view);
    return { stage, dits, rep, view, aider: (n: number) => { aides = n; return sons.hint(it, n, view); } };
  };
  const un = (kind: string, level: number, k = 22, n = 900) => items(level, profil(k), n).find((x) => x.kind === kind)!;
  withDom("l'écriture des sons (⟨m⟩) n'est jamais visible, ni dite par VoiceOver", () => {
    for (const k of [0, 9, 26]) for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(level, profil(k), 25)) {
      const { stage } = scene(it);
      for (const s of [1, 2, 3, 4]) sons.hint(it, s, { stage, say: async () => {}, hintStep: () => s, answer: () => {}, rng: makeRng(1) } as never);
      expect(stage.textContent).not.toContain("⟨");
      for (const el of Array.from(stage.querySelectorAll("[aria-label]"))) expect(el.getAttribute("aria-label")).not.toContain("⟨");
    }
  });
  withDom("montrer : la bonne carte répond juste, une autre dit son propre son", () => {
    const it = un("montrer", 2), { stage, rep } = scene(it);
    const cartes = Array.from(stage.querySelectorAll<HTMLElement>("[data-t]"));
    expect(cartes.map((c) => c.dataset.t).sort()).toEqual([...it.choix!].sort());
    const autre = cartes.find((c) => c.dataset.t !== it.cible)!;
    autre.click(); expect(rep[0].ok).toBe(false); expect(rep[0].retry).toContain(`⟨${autre.dataset.t}⟩`); expect(rep[0].retry).toContain(`⟨${it.cible}⟩`);
    cartes.find((c) => c.dataset.t === it.cible)!.click(); expect(rep[1].ok).toBe(true);
  });
  withDom("dire : des coquillages qui parlent, après un temps pour répondre tout haut", () => {
    const it = un("dire", 1), { stage } = scene(it);
    expect(it.pause).toBeGreaterThanOrEqual(1500);
    const coquilles = Array.from(stage.querySelectorAll<HTMLElement>("[data-t]"));
    expect(coquilles.map((c) => c.dataset.say)).toEqual(it.choix!.map((g) => `⟨${g}⟩`));
    // rien n'indique la bonne réponse à l'œil : les coquillages ne portent pas de lettre
    for (const c of coquilles) expect(c.textContent!.trim()).toBe("");
  });
  withDom("« Répondre après la question » : les coquillages dorment tant qu'ils n'ont pas parlé ; le bouton de l'adulte répond tout de suite", async () => {
    const { activityScreen } = await import("../src/host");
    const { app } = await import("../src/app");
    const { speech, defaultData } = await import("../src/services");
    const p = { ...(profil(0) as object), id: "x", stairs: {}, log: [], sessions: [], flags: {}, stickers: [], goals: [], stories: [], attendreConsigne: true } as never;
    app.data = defaultData(); app.data.profiles = [p]; app.data.activeId = "x"; app.startSession();
    const dit = speech.say.bind(speech), dites: string[] = [], quand: number[] = [];
    (speech as { say: unknown }).say = (t: string) => { dites.push(t); quand.push(performance.now()); return new Promise((r) => setTimeout(r, 30)); };
    (globalThis as Record<string, unknown>).__archipelTest = { exercices: 1, sons: [{ kind: "dire", cible: "a" }], onItem(it: Item) { it.pause = 120; } };
    try {
      const { el, cleanup } = activityScreen(sons, () => {}, {});
      document.body.replaceChildren(el);
      const stage = el.querySelector<HTMLElement>(".stage")!;
      await new Promise((r) => setTimeout(r, 90)); // la question est dite, le temps de répondre court encore
      expect(stage.classList.contains("ecoute")).toBe(true);
      const bonne = stage.querySelector<HTMLElement>('[data-t="a"]')!;
      bonne.click(); expect(bonne.classList.contains("right")).toBe(false);
      let recu = 0; stage.querySelector("[data-adulte]")!.addEventListener("pointerdown", () => recu++);
      stage.querySelector("[data-adulte]")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); expect(recu).toBe(1);
      stage.querySelector("[data-adulte]")!.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 260));
      expect(dites.filter((t) => /^⟨/.test(t)).length).toBe(2);
      expect(quand[dites.findIndex((t) => /^⟨/.test(t))] - quand[0]).toBeGreaterThan(140); // la question, puis le silence
      expect(stage.classList.contains("ecoute")).toBe(false);
      // une erreur, puis une aide : les coquillages sont redits (« écoute encore ») ; un doigt posé arrête la lecture
      const coquillages = () => dites.filter((t) => /^⟨[^⟩]+⟩\.?$/.test(t)).length;
      stage.querySelector<HTMLElement>('[data-t]:not([data-t="a"])')!.click();
      await new Promise((r) => setTimeout(r, 620)); expect(coquillages()).toBe(4);
      el.querySelector<HTMLElement>('[aria-label="Demander un indice à Plume"]')!.click();
      await new Promise((r) => setTimeout(r, 620)); expect(coquillages()).toBe(6);
      el.querySelector<HTMLElement>('[aria-label="Demander un indice à Plume"]')!.click();
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      bonne.click(); expect(bonne.classList.contains("right")).toBe(true);
      await new Promise((r) => setTimeout(r, 620)); expect(coquillages()).toBe(6);
      cleanup();
    } finally { (speech as { say: unknown }).say = dit; delete (globalThis as Record<string, unknown>).__archipelTest; app.session = null; }
  });
  withDom("un doigt posé pendant le silence n'empêche pas les coquillages de parler ; posé pendant qu'ils parlent, il les arrête", async () => {
    const { activityScreen } = await import("../src/host"), { app } = await import("../src/app"), { speech, defaultData } = await import("../src/services");
    const jouer = async (quand: number) => {
      const p = { ...(profil(0) as object), id: "x", stairs: {}, log: [], sessions: [], flags: {}, stickers: [], goals: [], stories: [] } as never;
      app.data = defaultData(); app.data.profiles = [p]; app.data.activeId = "x"; app.startSession();
      const dites: string[] = [], dit = speech.say.bind(speech);
      (speech as { say: unknown }).say = (t: string) => { dites.push(t); return new Promise((r) => setTimeout(r, 60)); };
      (globalThis as Record<string, unknown>).__archipelTest = { exercices: 1, sons: [{ kind: "dire", cible: "a" }], onItem(it: Item) { it.pause = 150; } };
      try {
        const { el, cleanup } = activityScreen(sons, () => {}, {}); document.body.replaceChildren(el);
        await new Promise((r) => setTimeout(r, quand));
        el.querySelector(".stage")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 500)); cleanup();
        return dites.filter((t) => /^⟨/.test(t)).length;
      } finally { (speech as { say: unknown }).say = dit; delete (globalThis as Record<string, unknown>).__archipelTest; app.session = null; }
    };
    expect(await jouer(130)).toBe(2); // la question dure 60 ms, le silence 150
    expect(await jouer(235)).toBe(1); // le premier coquillage parle
  });
  withDom("« Revenir à la carte ? » : les réponses se taisent ; « Non, je reste » : la question coupée est reposée, et tout s'éveille après", async () => {
    const { activityScreen } = await import("../src/host"), { app } = await import("../src/app"), { speech, defaultData } = await import("../src/services");
    const p = { ...(profil(0) as object), id: "x", stairs: {}, log: [], sessions: [], flags: {}, stickers: [], goals: [], stories: [], attendreConsigne: true } as never;
    const avant = app.data; app.data = defaultData(); app.data.profiles = [p]; app.data.activeId = "x"; app.startSession();
    const dites: string[] = [], dit = speech.say.bind(speech), attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (speech as { say: unknown }).say = (t: string) => { dites.push(t); return new Promise((r) => setTimeout(r, 30)); };
    (globalThis as Record<string, unknown>).__archipelTest = { exercices: 1, sons: [{ kind: "dire", cible: "a" }], onItem(it: Item) { it.pause = 120; } };
    try {
      const { el, cleanup } = activityScreen(sons, () => {}, {}); document.body.replaceChildren(el);
      const stage = el.querySelector<HTMLElement>(".stage")!, bouton = (t: string) => Array.from(el.querySelectorAll<HTMLElement>(".overlay button")).find((b) => b.textContent === t)!;
      await attendre(70); // la question est dite ; le silence court encore
      el.querySelector<HTMLElement>('[aria-label="Retour à la carte"]')!.click();
      await attendre(400);
      expect(dites.slice(1)).toEqual(["Tu veux revenir à la carte ?"]); // aucun coquillage par-dessus
      bouton("Non, je reste").click();
      await attendre(400);
      expect(dites[2]).toBe(dites[0]); expect(dites.slice(3).map((t) => t[0])).toEqual(["⟨", "⟨"]);
      expect(stage.classList.contains("ecoute")).toBe(false);
      // une fois la question entendue, rester ne la redit pas
      el.querySelector<HTMLElement>('[aria-label="Retour à la carte"]')!.click(); await attendre(60); bouton("Non, je reste").click(); await attendre(200);
      expect(dites.slice(5)).toEqual(["Tu veux revenir à la carte ?"]);
      cleanup();
    } finally { (speech as { say: unknown }).say = dit; delete (globalThis as Record<string, unknown>).__archipelTest; app.session = null; app.data = avant; }
  });
  withDom("la chasse : trois bonnes cartes à trouver, une à une", () => {
    const it = un("chasse", 2), { stage, rep, dits } = scene(it);
    const bonnes = Array.from(stage.querySelectorAll<HTMLElement>("[data-c]")).filter((c) => c.dataset.c === it.cible);
    expect(bonnes).toHaveLength(3);
    bonnes[0].click(); bonnes[0].click(); bonnes[1].click(); expect(rep).toHaveLength(0); expect(dits.filter((t) => t.includes(`⟨${it.cible}⟩`)).length).toBeGreaterThan(0);
    bonnes[2].click(); expect(rep).toEqual([{ ok: true, retry: undefined }]);
  });
  withDom("composer : les lettres se posent dans l'ordre ; les bonnes restent en place après une erreur", async () => {
    const it = items(6, profil(26), 900).find((x) => x.kind === "composer" && x.cible === "moto")!, { stage, rep, dits } = scene(it);
    const tuile = (g: string) => Array.from(stage.querySelectorAll<HTMLElement>(".sn-tuile")).find((t) => t.dataset.c === g && !t.classList.contains("used"))!;
    const cases = () => Array.from(stage.querySelectorAll<HTMLElement>(".sn-case")).map((c) => c.dataset.son ?? "");
    const intrus = it.tuiles!.find((g) => !["m", "o", "t"].includes(g))!;
    for (const g of ["m", "o", intrus, "o"]) tuile(g).click();
    expect(dits).toContain("⟨m⟩."); // la lettre posée dit son son
    await new Promise((r) => setTimeout(r, 250));
    expect(rep[0].ok).toBe(false); expect(rep[0].retry).toContain("moto");
    await new Promise((r) => setTimeout(r, 1100));
    expect(cases()).toEqual(["m", "o", "", "o"]);
    tuile("t").click(); await new Promise((r) => setTimeout(r, 250));
    expect(rep[1].ok).toBe(true);
  });
  withDom("composer : les aides remettent d'abord les lettres mal posées à leur place, puis posent la suivante", () => {
    const it = items(6, profil(26), 1500).find((x) => x.kind === "composer" && x.cible === "moto")!, s = scene(it);
    const tuile = (g: string) => Array.from(s.stage.querySelectorAll<HTMLElement>(".sn-tuile")).find((t) => t.dataset.c === g && !t.classList.contains("used"))!;
    const cases = () => Array.from(s.stage.querySelectorAll<HTMLElement>(".sn-case")).map((c) => c.dataset.son ?? "");
    tuile("o").click(); tuile("o").click(); // les deux o posés au début : le premier n'est pas à sa place
    expect(cases()).toEqual(["o", "o", "", ""]);
    s.aider(3); expect(cases()).toEqual(["m", "o", "", ""]);
    s.aider(4); expect(s.stage.querySelector<HTMLElement>(".sn-tuile.glow")!.dataset.c).toBe("t");
  });
  withDom("composer : à la deuxième erreur, l'hôte donne l'aide 3 tout de suite ; la lettre que Plume pose reste, les fausses redescendent", async () => {
    const it = items(6, profil(26), 1500).find((x) => x.kind === "composer" && x.cible === "moto")!;
    const stage = document.createElement("div"); document.body.replaceChildren(stage);
    let erreurs = 0;
    const view = { stage, rng: makeRng(1), say: async () => {}, hintStep: () => 2, answer: (bon: boolean) => { if (!bon && ++erreurs === 2) sons.hint(it, 3, view); } } as never;
    sons.render(it, view);
    const tuile = (g: string) => Array.from(stage.querySelectorAll<HTMLElement>(".sn-tuile")).find((t) => t.dataset.c === g && !t.classList.contains("used"))!;
    const cases = () => Array.from(stage.querySelectorAll<HTMLElement>(".sn-case")).map((c) => c.dataset.son ?? "");
    const [x, y] = it.tuiles!.filter((g) => !["m", "o", "t"].includes(g));
    for (const g of ["m", "o", x, y]) tuile(g).click();
    await new Promise((r) => setTimeout(r, 1250)); expect(cases()).toEqual(["m", "o", "", ""]);
    for (const g of [x, y]) tuile(g).click();
    await new Promise((r) => setTimeout(r, 250)); expect(cases()).toEqual(["m", "o", "t", ""]);
    await new Promise((r) => setTimeout(r, 1000)); expect(cases()).toEqual(["m", "o", "t", ""]);
  });
  const brillent = (s: { stage: HTMLElement }) => Array.from(s.stage.querySelectorAll<HTMLElement>(".glow")).map((x) => x.dataset.t ?? x.dataset.c);
  const ecartees = (s: { stage: HTMLElement }) => Array.from(s.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((x) => x.style.pointerEvents === "none").map((x) => x.dataset.t);
  const parmi = (it: Item) => (it.choix ?? it.images ?? []).length;
  withDom("les aides : l'image repère, une mauvaise réponse en moins, puis la bonne qui brille, elle seule", () => {
    for (const [kind, level] of [["montrer", 2], ["dire", 3], ["premier", 3], ["lire", 6]] as const) {
      const its = items(level, profil(22), 2000).filter((x) => x.kind === kind && parmi(x) === 3).slice(0, 15);
      expect({ kind, assez: its.length > 5 }).toEqual({ kind, assez: true });
      for (const it of its) {
        const s = scene(it);
        expect(s.aider(1)).toBe(it.prompt); expect(s.aider(2).length).toBeGreaterThan(5);
        const rep = s.stage.querySelector(".sn-repere.la");
        if (kind === "montrer" || kind === "dire") expect(rep!.innerHTML).toContain(imageImagier(S.REPERES[it.cible].e)!.fichier); else expect(rep).toBeNull();
        s.aider(3); expect(brillent(s)).toEqual([]);
        if (kind === "dire") expect(ecartees(s)).toEqual([]); // les coquillages restent tous : l'enfant vient d'entendre le son
        else { expect(ecartees(s)).toHaveLength(1); expect(ecartees(s)[0]).not.toBe(it.cible); }
        s.aider(4); expect(brillent(s)).toEqual([it.cible]);
      }
    }
    // avec deux réponses, en écarter une serait donner la bonne
    const deux = items(1, profil(0), 200).find((x) => x.kind === "montrer")!, s2 = scene(deux);
    expect(parmi(deux)).toBe(2); s2.aider(3); expect(ecartees(s2)).toEqual([]); s2.aider(4); expect(brillent(s2)).toEqual([deux.cible]);
    // la chasse : une bonne carte brille, puis toutes, et rien d'autre
    const ch = un("chasse", 2), s3 = scene(ch);
    s3.aider(3); expect(brillent(s3)).toEqual([ch.cible]); s3.aider(4); expect(brillent(s3)).toEqual([ch.cible, ch.cible, ch.cible]);
  });
  withDom("une mauvaise réponse est refusée partout, et Mona dit ce que l'enfant a touché", () => {
    for (const [kind, level] of [["montrer", 2], ["dire", 3], ["premier", 3], ["lire", 6]] as const) {
      const it = un(kind, level, 22, 2000), { stage, rep } = scene(it);
      const cartes = Array.from(stage.querySelectorAll<HTMLElement>("[data-t]"));
      for (const c of cartes.filter((x) => x.dataset.t !== it.cible)) c.click();
      expect(rep.map((r) => r.ok)).toEqual(cartes.slice(1).map(() => false));
      cartes.filter((x) => x.dataset.t !== it.cible).forEach((c, i) => expect(rep[i].retry).toContain(kind === "lire" ? c.dataset.t! : `⟨${c.dataset.t}⟩`));
      cartes.find((x) => x.dataset.t === it.cible)!.click(); expect(rep[rep.length - 1]).toEqual({ ok: true, retry: undefined });
    }
  });
  withDom("« Dit tout seul » : un appui long d'une seconde passée ; relâché avant, rien ; sans le mode accompagné, pas de bouton", async () => {
    const { app } = await import("../src/app"), { defaultData } = await import("../src/services");
    const avant = app.data; app.data = defaultData(); app.data.settings.accompanied = true;
    try {
      const it = { ...un("dire", 2) }, { stage, rep } = scene(it), b = stage.querySelector<HTMLElement>("[data-adulte]")!;
      const doigt = (t: string) => b.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true }));
      doigt("pointerdown"); await new Promise((r) => setTimeout(r, 900)); expect(rep).toHaveLength(0); doigt("pointerup");
      await new Promise((r) => setTimeout(r, 500)); expect(rep).toHaveLength(0);
      doigt("pointerdown"); await new Promise((r) => setTimeout(r, 1400)); expect(rep).toEqual([{ ok: true, retry: undefined }]); doigt("pointerup");
      expect(it.guess).toBe(0); expect(it.form).toBe("recit"); // une vraie réussite : personne ne devine un son dit tout haut
      app.data.settings.accompanied = false;
      expect(scene(un("dire", 2)).stage.querySelector("[data-adulte]")).toBeNull();
    } finally { app.data = avant; }
  });
  withDom("la leçon « C'est… » : seulement les sons jamais présentés ; elle les note comme vus", async () => {
    const p = profil(0), dits: string[] = [];
    const sc = sons.ouverture!(ctx(p, 1), async (t: string) => { dits.push(t); })!;
    expect(sc.nom).toBe("lecon-sons");
    document.body.replaceChildren(sc.el);
    expect(sc.texte).toContain("⟨a⟩"); expect(sc.el.textContent).not.toContain("⟨");
    expect(sons.ouverture!(ctx(profil(0, vu("a", "i", "o")), 1), async () => {})).toBeNull();
    expect(sons.ouverture!(ctx(profil(26), 1), async () => {})).toBeNull();
    // un son acquis laisse entrer le suivant : la leçon ne présente que lui, même à un niveau plus haut
    const q = profil(0, { ...vu("a", "o"), i: { vu: J1, montre: 1, jours: ["2026-12-20", "2026-12-21"] } });
    expect(sons.ouverture!(ctx(q, 1), async () => {})!.texte).toContain("⟨u⟩");
  });
  withDom("la leçon : la quatrième aide trace la lettre, qui est notée comme présentée ; à la lettre suivante, les aides repartent de la première, et un seul son se dit", async () => {
    const { app } = await import("../src/app"), { defaultData } = await import("../src/services"), { seanceDe } = await import("../src/activities/trace_commun");
    const avant = app.data; app.data = defaultData();
    const media = window.matchMedia; window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never; // « Réduire les animations » : le crayon va plus vite
    try {
      const p = profil(0), dits: string[] = [];
      const sc = sons.ouverture!(ctx(p, 1), async (t: string) => { dits.push(t); })!;
      document.body.replaceChildren(sc.el);
      const premieres = [1, 2, 3].map((n) => sc.indice!(n));
      expect(new Set(premieres).size).toBeGreaterThan(1);
      expect(p.sons?.a?.vu).toBeUndefined();
      sc.indice!(4); // la lettre se trace, sans que l'enfant l'ait touchée
      for (let i = 0; i < 60 && !p.sons?.a?.vu; i++) await new Promise((r) => setTimeout(r, 100));
      expect(p.sons?.a?.vu).toBeGreaterThan(0); expect(p.sons?.i).toBeUndefined();
      expect(sc.el.querySelector(".sn-repere.la")!.innerHTML).toContain(imageImagier("🌳")!.fichier);
      await new Promise((r) => setTimeout(r, 700));
      expect(sc.texte).toContain("⟨i⟩");
      dits.length = 0; const planche = seanceDe(sc.el)!.planche;
      planche.onDebut!(); planche.onDebut!(); expect(dits).toEqual(["⟨i⟩."]);
      expect(sc.indice!(4)).toBe(premieres[0]); // l'hôte compte quatre aides, mais c'est la première pour cette lettre
      expect(p.sons?.i).toBeUndefined();
    } finally { window.matchMedia = media; app.data = avant; }
  });
  withDom("la leçon : « Recommencer » pendant la quatrième aide rend la lettre à l'enfant ; elle n'est notée que quand elle est faite", async () => {
    const { app } = await import("../src/app"), { defaultData } = await import("../src/services"), { seanceDe } = await import("../src/activities/trace_commun");
    const avant = app.data; app.data = defaultData();
    const media = window.matchMedia; window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never;
    try {
      const p = profil(0), dits: string[] = [];
      const sc = sons.ouverture!(ctx(p, 1), async (t: string) => { dits.push(t); })!;
      document.body.replaceChildren(sc.el);
      for (const n of [1, 2, 3, 4]) sc.indice!(n);
      expect(seanceDe(sc.el)!.planche.enDemo).toBe(true);
      sc.el.querySelector<HTMLElement>(".tr-refaire")!.click(); // « On recommence ! Regarde Mona, puis à toi. »
      await new Promise((r) => setTimeout(r, 2500)); // la nouvelle démonstration est finie : on attend l'enfant
      expect(p.sons?.a?.vu).toBeUndefined();
      expect(sc.texte).toContain("⟨a⟩");
      expect(seanceDe(sc.el)!.fini).toBe(false);
      sc.indice!(4); // l'aide, laissée finir, trace la lettre comme avant
      for (let i = 0; i < 60 && !p.sons?.a?.vu; i++) await new Promise((r) => setTimeout(r, 100));
      expect(p.sons?.a?.vu).toBeGreaterThan(0);
    } finally { window.matchMedia = media; app.data = avant; }
  });
  test("après l'exercice, le suivi du son avance : montré, retrouvé, ou recule après une erreur", () => {
    const p = profil(0), c = ctx(p, 1);
    const it = (kind: string, cible: string) => ({ kind, cible }) as never;
    sons.onResult!(it("montrer", "a"), true, c, {} as never, 0); expect(p.sons!.a.montre).toBe(1);
    sons.onResult!(it("montrer", "a"), true, c, {} as never, 2); expect(p.sons!.a.montre).toBe(1); expect(p.sons!.a.erreurLe).toBeUndefined(); // avec une aide : ni pour ni contre
    sons.onResult!(it("dire", "a"), true, c, {} as never, 0); expect(p.sons!.a.jours).toHaveLength(1);
    sons.onResult!(it("dire", "a"), true, c, {} as never, 1); expect(p.sons!.a.erreurLe).toBeUndefined(); // une aide n'est pas une erreur
    sons.onResult!(it("dire", "a"), false, c, {} as never, 0); expect(p.sons!.a.jours).toBeUndefined();
    sons.onResult!(it("composer", "moto"), true, c, {} as never, 0); expect(Object.keys(p.sons!)).toEqual(["a"]);
  });
  withDom("toutes les phrases possibles sont dans la liste de la voix", () => {
    const connues = new Set(voiceLines().map((x) => x.text));
    const manque = new Set<string>();
    const verif = (t?: string | null) => { if (t && !connues.has(t)) manque.add(t); };
    for (const k of [0, 6, 12, 18, 26]) for (const level of [1, 2, 3, 4, 5, 6]) for (const it of items(level, profil(k), 60)) {
      verif(it.prompt); verif(sons.success!(it));
      const s = scene(it);
      for (const n of [1, 2, 3, 4]) verif(s.aider(n));
      const s2 = scene(it);
      for (const c of Array.from(s2.stage.querySelectorAll<HTMLElement>("[data-t], [data-c]"))) c.click();
      for (const r of s2.rep) verif(r.retry);
      for (const d of s2.dits) verif(d);
      verif(sons.sticker({ last: it } as never, ctx(profil(k), 1)).reason);
    }
    expect([...manque]).toEqual([]);
  });
});
