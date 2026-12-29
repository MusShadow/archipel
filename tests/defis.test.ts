// Les défis de Basile (livraison 6, lot 6) : comparer, décomposer, les petites histoires, les doubles et les moitiés. Les comptes sont
// refaits ici autrement que dans l'appli (on aligne des objets, on les distribue un par un) : une faute de calcul se verrait.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(30000); // des milliers de tirages : plus de cinq secondes sur une machine lente
import { makeRng } from "../src/core";
import { CHOIX_OBJETS, HISTOIRE, HISTOIRES, OBJETS, choixNombres, compte, de, en, facons, nombresDe, piegesDe, resultat, tirerPaniers, type Sorte } from "../src/defis";
import { imageImagier } from "../src/imagier";
import { ELEMENTS } from "../src/illustrations";

/** Le résultat d'une histoire, trouvé en déplaçant des jetons, un par un. */
function jouer(s: Sorte, a: number, b: number): number {
  const jetons = (n: number) => Array.from({ length: n }, () => "o");
  if (s === "ajouter") { const l = jetons(a); for (const x of jetons(b)) l.push(x); return l.length; }
  if (s === "enlever") { const l = jetons(a); for (const _ of jetons(b)) l.pop(); return l.length; }
  if (s === "paquets") { const l: string[] = []; for (const _ of jetons(a)) for (const x of jetons(b)) l.push(x); return l.length; }
  const parts = Array.from({ length: b }, () => [] as string[]); jetons(a).forEach((x, i) => parts[i % b].push(x));
  expect(new Set(parts.map((p) => p.length)).size).toBe(1); // autant pour chacun, sans reste
  return parts[0].length;
}

describe("Ce qu'on compte", () => {
  test("chaque objet a son image, et se compte sans faute", () => {
    for (const o of Object.values(OBJETS)) expect([o.id, o.image.includes("/") ? !!ELEMENTS[o.image] : !!imageImagier(o.image)]).toEqual([o.id, true]);
    expect(Object.values(OBJETS).map((o) => o.image)).toEqual(["🍎", "🍐", "🍊", "🍋", "🍓", "🍪", "🍬", "🧁", "activites/grenouille-assise"]);
    expect(["pomme", "citron"].map((x) => [en(1, x), en(4, x)])).toEqual([["une", "4"], ["un", "4"]]);
    expect(["pomme", "orange", "citron", "gateau"].map((x) => [compte(1, OBJETS[x]), compte(3, OBJETS[x]), de(OBJETS[x])])).toEqual([["une pomme", "3 pommes", "de pommes"], ["une orange", "3 oranges", "d'oranges"], ["un citron", "3 citrons", "de citrons"], ["un gâteau", "3 gâteaux", "de gâteaux"]]);
    expect(Object.values(OBJETS).filter((o) => o.f).map((o) => o.id).sort()).toEqual(["fraise", "grenouille", "orange", "poire", "pomme"]);
  });
  test("deux paniers n'ont jamais autant ; au début, l'écart est d'au moins deux", () => {
    for (let g = 1; g <= 2000; g++) for (const e of [1, 2]) { const [a, b] = tirerPaniers(makeRng(g), 6, e); expect(Math.abs(a - b)).toBeGreaterThanOrEqual(e); expect(Math.min(a, b)).toBeGreaterThanOrEqual(1); expect(Math.max(a, b)).toBeLessThanOrEqual(6); }
  });
  test("toutes les façons de faire un nombre", () => { expect(facons(5)).toEqual([[0, 5], [1, 4], [2, 3], [3, 2], [4, 1], [5, 0]]); for (let n = 2; n <= 10; n++) { expect(facons(n).length).toBe(n + 1); for (const [a, b] of facons(n)) expect(jouer("ajouter", a, b)).toBe(n); } });
  test("les nombres proposés : la bonne réponse et deux autres ; combien sont plus petits se tire au sort", () => {
    const rang = (l: number[], x: number) => [...l].sort((a, b) => a - b).indexOf(x);
    for (let bonne = 1; bonne <= 10; bonne++) {
      const rangs = new Set<number>();
      for (let g = 1; g <= 300; g++) { const l = choixNombres(makeRng(g), bonne, [bonne, 3, 0, 25, 7]); expect(l).toContain(bonne); expect(new Set(l).size).toBe(3); for (const x of l) { expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(10); } rangs.add(rang(l, bonne)); }
      // 1 est toujours le plus petit, et 10 le plus grand ; les autres sont tantôt l'un, tantôt l'autre
      expect([bonne, [...rangs].sort()]).toEqual([bonne, bonne === 1 ? [0] : bonne === 2 ? [0, 1] : bonne === 9 ? [1, 2] : bonne === 10 ? [2] : [0, 1, 2]]);
    }
    // une erreur probable passe avant « un de plus, un de moins »
    for (let g = 1; g <= 300; g++) { const l = choixNombres(makeRng(g), 5, [9, 2]); expect(l.includes(9) || rang(l, 5) === 2).toBe(true); expect(l.includes(2) || rang(l, 5) === 0).toBe(true); }
  });
});

describe("Les petites histoires", () => {
  test("les nombres : petits, justes, et il en reste toujours", () => {
    const N: Record<Sorte, number> = { ajouter: 0, enlever: 0, partager: 0, paquets: 0 };
    for (const s of Object.keys(N) as Sorte[]) for (const max of [6, 10]) for (const [a, b] of nombresDe(s, max)) {
      N[s]++; const r = resultat(s, a, b); expect([s, a, b, r]).toEqual([s, a, b, jouer(s, a, b)]); expect(r).toBeGreaterThanOrEqual(1); expect(Math.max(a, r)).toBeLessThanOrEqual(max); expect(b).toBeLessThanOrEqual(5);
      // partager entre deux ou trois ; plusieurs paquets, d'au moins deux
      if (s === "partager") { expect([2, 3]).toContain(b); expect(r).toBeGreaterThanOrEqual(2); } if (s === "paquets") expect(Math.min(a, b)).toBeGreaterThanOrEqual(2);
    }
    expect(Object.values(N).every((n) => n >= 6)).toBe(true); for (const max of [6, 10]) expect(new Set(nombresDe("partager", max).map(([, b]) => b))).toEqual(new Set([2, 3]));
    // les pièges : jamais la bonne réponse seule, et d'abord le nombre du début
    for (const s of ["ajouter", "enlever", "partager"] as Sorte[]) for (const [a, b] of nombresDe(s, 10)) expect(piegesDe(s, a, b)[0]).toBe(a);
  });
  test("chaque phrase n'a qu'un nombre, et s'accorde", () => {
    for (const h of HISTOIRES) for (const [a, b] of nombresDe(h.sorte, 10)) {
      const [x, y] = h.dit(a, b); for (const t of [x, y]) { expect(t).toMatch(/\.$/); expect((t.match(/\d+/g) ?? []).length).toBeLessThanOrEqual(1); expect(t).not.toMatch(/\b1\b/); } expect(h.question).toMatch(/^Combien .* \?$/);
      // les deux nombres se retrouvent dans l'histoire, en chiffres (ou « une », « un », ou les amis qu'on nomme)
      expect(x.includes(String(a)) || (a === 1 && /\bune?\b/.test(x))).toBe(true); if (h.sorte !== "partager") expect(y.includes(String(b)) || (b === 1 && /\bune?\b/i.test(y))).toBe(true); else expect((y.match(/Mona|Rico|Kiki/g) ?? []).length).toBe(b);
    }
    expect(Object.fromEntries(HISTOIRES.map((h) => [h.id, h.question]))).toEqual({
      cueillir: "Combien de pommes a-t-il maintenant ?", arriver: "Combien de grenouilles y a-t-il maintenant ?", apporter: "Combien de gâteaux y a-t-il en tout ?", donner: "Combien de pommes reste-t-il à Basile ?", plonger: "Combien de grenouilles reste-t-il ?",
      croquer: "Combien de biscuits reste-t-il ?", partager: "Combien de bonbons aura Mona ?", paniers: "Combien de pommes y a-t-il en tout ?", nenuphars: "Combien de grenouilles y a-t-il en tout ?",
    });
    expect(HISTOIRE.cueillir.dit(3, 2)).toEqual(["Basile a 3 pommes.", "Il en cueille encore 2."]); expect(HISTOIRE.cueillir.dit(1, 1)).toEqual(["Basile a une pomme.", "Il en cueille encore une."]);
    expect(HISTOIRE.croquer.dit(4, 1)).toEqual(["Il y a 4 biscuits dans l'assiette.", "Kiki en croque un."]); expect(HISTOIRE.plonger.dit(5, 1)).toEqual(["Il y a 5 grenouilles sur l'étang.", "Une grenouille plonge."]);
    expect(HISTOIRE.arriver.dit(2, 3)[1]).toBe("3 grenouilles arrivent."); expect(HISTOIRE.apporter.dit(2, 1)[1]).toBe("Kiki apporte un gâteau."); expect(HISTOIRE.paniers.dit(3, 2)).toEqual(["Basile a 3 paniers.", "Dans chaque panier, il y a 2 pommes."]);
  });
});

// ---------- L'activité ----------
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILLS } = await import("../src/core");
const { freshItem, memoireObjets, spokenOptions } = await import("../src/host");
const { sentences } = await import("../src/voix");
const { sfx } = await import("../src/services");
const { medallion } = await import("../src/ui");
const A = await import("../src/activities/defis");
const V = await import("../src/activities/defis_scene");
const { defis, PHRASES_DEFIS: ph, voiceLines } = A;
type Item = import("../src/activities/defis").DefiItem;
type Kind = import("../src/activities/defis").Kind;
type Ctx = import("../src/host").Ctx;

const EXPERT = Object.fromEntries(["NUM.COMPARER", "NUM.DECOMPOSER", "NUM.PROBLEMES", "NUM.DOUBLES"].map((s) => [s, { n: 10 }]));
const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: EXPERT, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()): Ctx => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: 1798100000000 }) as never;
const NIVEAUX = [1, 2, 3, 4, 5, 6], tirages = new Map<string, Item[]>();
/** 1 200 exercices d'un niveau, tirés une fois pour toutes. */
const items = (n: number, neuf = false): Item[] => { const k = `${n}${neuf}`; if (!tirages.has(k)) tirages.set(k, Array.from({ length: 1200 }, (_, i) => defis.generate(n, ctx(i + 1, neuf ? profil({ skills: {} }) : undefined)))); return tirages.get(k)!; };
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
const muettes = (t: string) => sentences(t).filter((s) => !PHRASES.has(s));
const impose = (v: object, level = 3, graine = 1, c: Ctx = ctx(graine)): Item => { (globalThis as any).__archipelTest = { defis: [v] }; try { return defis.generate(level, c); } finally { delete (globalThis as any).__archipelTest; } };

describe("les niveaux", () => {
  const SORTES: Record<number, Kind[]> = { 1: ["plus", "autant"], 2: ["maison", "chapeau", "plus", "autant"], 3: ["chapeau", "etage", "maison", "plus"], 4: ["histoire"], 5: ["histoire"], 6: ["double", "moitie", "histoire"] };
  const COMPETENCE: Record<Kind, string> = { plus: "NUM.COMPARER", autant: "NUM.COMPARER", maison: "NUM.DECOMPOSER", chapeau: "NUM.DECOMPOSER", etage: "NUM.DECOMPOSER", histoire: "NUM.PROBLEMES", double: "NUM.DOUBLES", moitie: "NUM.DOUBLES" };
  test("chaque compétence est au référentiel, et chaque sorte est à son niveau", () => {
    expect(defis.skills.length).toBe(4);
    for (const s of defis.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity} ${SKILLS.find((x) => x.id === s)?.domain}`).toBe(`${s} defis nombres`);
    for (const n of NIVEAUX) { expect([n, [...new Set(items(n).map((it) => it.kind))].sort()]).toEqual([n, [...SORTES[n]].sort()]); for (const it of items(n)) { expect([it.kind, it.skill]).toEqual([it.kind, COMPETENCE[it.kind]]); expect(it.level).toBe(n); } }
  });
  test("les nombres grandissent avec les niveaux, comme au programme", () => {
    const tout = (it: Item) => Math.max(...[it.n ?? 0, it.bonne, ...(it.paniers ?? [])]);
    expect(Math.max(...items(1).map(tout))).toBe(6); for (const it of items(1, true)) if (it.kind === "plus") expect(Math.abs(it.paniers![0] - it.paniers![1])).toBeGreaterThanOrEqual(2);
    for (const it of items(2)) { if (it.kind === "chapeau") expect(it.n!).toBeLessThanOrEqual(5); if (it.kind === "maison") expect([3, 4, 5, 6]).toContain(it.n!); }
    const maisons = items(2).filter((it) => it.kind === "maison"); expect(maisons.filter((it) => it.n === 5).length / maisons.length).toBeGreaterThan(0.35);
    for (const it of items(3)) { expect(tout(it)).toBeLessThanOrEqual(10); if (it.kind === "chapeau") expect(it.n!).toBeGreaterThanOrEqual(6); }
    // avec les objets d'abord, sans eux ensuite ; les premières histoires ne dépassent pas 6
    for (const it of items(4)) expect(it.objets).toBe(true); for (const it of items(5)) expect(it.objets).toBe(false);
    expect(Math.max(...items(4, true).map((it) => Math.max(it.a!, it.bonne)))).toBeLessThanOrEqual(6); expect(Math.max(...items(4).map((it) => Math.max(it.a!, it.bonne)))).toBe(10);
    expect(Math.max(...items(6, true).map((it) => it.bonne))).toBeLessThanOrEqual(10); expect(Math.max(...items(6).map((it) => it.bonne))).toBe(20);
    expect(new Set(items(4).map((it) => HISTOIRE[it.histoire!].sorte)).size).toBe(4); expect(new Set(items(4).map((it) => it.histoire)).size).toBe(HISTOIRES.length);
  });
  test("chaque exercice est juste : la bonne réponse, une seule, parmi des nombres différents", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (it.kind === "plus") { const [g, d] = it.paniers!, bon = it.bonne ? d : g, autre = it.bonne ? g : d; expect(it.cherche === "plus" ? bon > autre : bon < autre).toBe(true); for (const l of it.places!) expect(new Set(l).size).toBe(10); continue; }
      if (it.kind === "autant") { expect(it.objet).not.toBe(it.modele!); expect(it.bonne).toBeGreaterThanOrEqual(2); continue; }
      if (it.kind === "maison") { expect(it.facons).toBe(3); continue; }
      const vrai = it.kind === "histoire" ? jouer(HISTOIRE[it.histoire!].sorte, it.a!, it.b!) : it.kind === "double" ? jouer("ajouter", it.n!, it.n!) : it.kind === "moitie" ? jouer("partager", it.n!, 2) : jouer("enlever", it.n!, it.vus!);
      expect([it.kind, it.bonne]).toEqual([it.kind, vrai]); expect(it.choix.filter((x) => x === vrai).length).toBe(1); expect(new Set(it.choix).size).toBe(3); expect(Math.min(...it.choix)).toBeGreaterThanOrEqual(1);
      if (it.vus !== undefined) { expect(it.vus).toBeGreaterThanOrEqual(1); expect(it.vus).toBeLessThan(it.n!); }
    }
    // la bonne réponse n'est pas toujours à la même place, ni toujours la plus grande
    for (const n of [3, 4, 6]) { const l = items(n).filter((it) => it.choix.length === 3), rang = (k: number) => l.filter((it) => it.choix[k] === it.bonne).length / l.length; for (const k of [0, 1, 2]) expect(rang(k)).toBeGreaterThan(0.27); }
    for (const q of ["plus", "moins"]) { const l = items(1).filter((it) => it.kind === "plus" && it.cherche === q), g = l.filter((it) => it.bonne === 0).length / l.length; expect(g).toBeGreaterThan(0.4); expect(g).toBeLessThan(0.6); }
  });
  test("la bonne réponse ne se devine pas à sa taille : ni toujours la plus petite, ni celle du milieu, ni la plus grande", () => {
    for (const neuf of [false, true]) for (const n of [2, 3, 4, 5, 6]) {
      const rangs: Record<string, number[]> = {}; for (const it of items(n, neuf)) if (it.choix.length === 3) (rangs[defis.sorte!(it)] ??= [0, 0, 0])[[...it.choix].sort((a, b) => a - b).indexOf(it.bonne)]++;
      for (const [so, l] of Object.entries(rangs)) { const total = l.reduce((a, b) => a + b); if (total < 100) continue; for (const x of l) { expect([n, so, x / total < 0.65]).toEqual([n, so, true]); expect([n, so, x / total > 0.05]).toEqual([n, so, true]); } }
    }
    // (1 est forcément le plus petit : il sort moins souvent, sinon « le plus petit » suffirait plus d'une fois sur deux sous le chapeau)
    const chap = Array.from({ length: 6000 }, (_, g) => defis.generate(2, ctx(g + 1))).filter((it) => it.kind === "chapeau"); expect(chap.filter((it) => it.bonne === Math.min(...it.choix)).length / chap.length).toBeLessThan(0.53);
    // les histoires ne proposent pas plus de 10 : au-delà, une carte n'a pas de points, et elle serait toujours fausse
    for (const n of [4, 5]) for (const it of items(n)) expect(Math.max(...it.choix)).toBeLessThanOrEqual(10);
  });
  test("une partie entière ne se répète pas ; les fruits tournent d'une séance à l'autre", () => {
    for (const n of NIVEAUX) for (let g = 1; g <= 20; g++) { const c = ctx(g), vus: Record<string, number> = {}, l = Array.from({ length: 5 }, () => freshItem(defis as never, n, c, vus, 80, 0) as unknown as Item); expect(new Set(l.map((it) => defis.identity!(it))).size).toBe(5); }
    const objets = { pomme: 5, poire: 4, orange: 3, citron: 2, fraise: 0 }; for (let g = 1; g <= 60; g++) { const it = defis.generate(1, { ...ctx(g), objets } as never); if (it.kind === "plus") expect(it.objet).toBe("fraise"); else expect([it.modele, it.objet]).toEqual(["fraise", "citron"]); }
  });
  test("« Premiers pas » : « le plus » d'abord, jusqu'à 4 pour « autant » ; « le moins » vient quand l'enfant est à l'aise", () => {
    const l = (skills: object) => Array.from({ length: 600 }, (_, g) => defis.generate(1, ctx(g + 1, profil({ parcours: "premiers", skills })))), moins = (x: Item[]) => x.filter((it) => it.cherche === "moins").length, SK = "NUM.COMPARER";
    for (const sk of [{}, { [SK]: { n: 9 } }, { [SK]: { n: 40, theta: -0.4 } }]) expect(moins(l(sk))).toBe(0); expect(moins(l({ [SK]: { n: 10, theta: 0.1 } }))).toBeGreaterThan(60);
    for (const it of l({})) if (it.kind === "autant") expect(it.bonne).toBeLessThanOrEqual(4);
    // cinq exercices de suite, tous différents, même tout au début
    for (let g = 1; g <= 40; g++) { const c = ctx(g, profil({ parcours: "premiers", skills: {} })), vus: Record<string, number> = {}, p = Array.from({ length: 5 }, () => defis.identity!(freshItem(defis as never, 1, c, vus, 80, 0) as unknown as Item)); expect(new Set(p).size).toBe(5); }
  });
  test("les nombres ne grandissent que si l'enfant réussit ; le même panier, à gauche ou à droite, est le même exercice", () => {
    const rate = (s: string) => profil({ skills: { ...EXPERT, [s]: { n: 60, theta: -0.8 } } }), l = (n: number, p: never) => Array.from({ length: 800 }, (_, g) => defis.generate(n, ctx(g + 1, p)));
    for (const it of l(1, rate("NUM.COMPARER"))) if (it.kind === "plus") expect(Math.abs(it.paniers![0] - it.paniers![1])).toBeGreaterThanOrEqual(2);
    expect(Math.max(...l(4, rate("NUM.PROBLEMES")).map((it) => Math.max(it.a!, it.bonne)))).toBeLessThanOrEqual(6); expect(Math.max(...l(6, rate("NUM.DOUBLES")).filter((it) => it.kind !== "histoire").map((it) => it.bonne))).toBeLessThanOrEqual(10);
    const id = (paniers: number[], cherche = "plus") => defis.identity!(impose({ kind: "plus", paniers, cherche })); expect(id([2, 5])).toBe(id([5, 2])); expect(id([2, 5])).not.toBe(id([2, 6])); expect(id([2, 5])).not.toBe(id([2, 5], "moins"));
  });
  test("une histoire est un récit : un doigt posé sur l'écran ne la coupe pas", () => { for (const n of NIVEAUX) for (const it of items(n)) expect([it.kind, !!it.recit]).toEqual([it.kind, it.kind === "histoire"]); });
  test("la sorte d'un exercice : celle de l'histoire, quand c'en est une", () => { expect(defis.sorte!(impose({ kind: "chapeau" }))).toBe("chapeau"); for (const h of HISTOIRES) { const [a, b] = nombresDe(h.sorte, 10)[0]; expect(defis.sorte!(impose({ kind: "histoire", histoire: h.id, a, b }))).toBe(h.sorte); } });
  test("tout ce qui se dit est enregistré", () => {
    for (const n of NIVEAUX) for (const it of [...items(n), ...items(n, true)]) { expect([it.prompt, muettes(it.prompt)]).toEqual([it.prompt, []]); const s = defis.success!(it); expect([s, muettes(s)]).toEqual([s, []]); }
    expect(muettes(defis.pitch)).toEqual([]);
  });
});

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const jusqua = async (vrai: () => boolean, ms = 4000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (vrai()) return true; await attendre(6); } return false; };
/** Donne une place à l'écran à ces éléments (il n'y en a pas ici) : 100 × 100, un tous les 200, à partir du rang `k`. */
const cadrer = (l: HTMLElement[], k = 0) => l.forEach((x, i) => { const g = 200 * (i + k); (x as unknown as { getBoundingClientRect: () => object }).getBoundingClientRect = () => ({ left: g, top: 0, right: g + 100, bottom: 100, width: 100, height: 100, x: g, y: 0 }); });
const doigt = (type: string, cible: EventTarget, x: number, y: number) => cible.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, clientX: x, clientY: y }));
/** Ce que l'hôte voit d'un exercice : les réponses, ce que dit Basile, les aides demandées, les étapes. */
function ecran(item: Item) {
  const stage = document.createElement("div"); stage.className = "stage"; document.body.replaceChildren(stage);
  const j = { reponses: [] as { ok: boolean; dit?: string }[], dits: [] as string[], etapes: [] as string[], redits: [] as string[] };
  let hints = 0;
  const view = { stage, rng: makeRng(1), hintStep: () => hints, say: (t: string) => { j.dits.push(t); return Promise.resolve(); }, answer: (ok: boolean, _el?: Element | null, dit?: string) => { j.reponses.push({ ok, dit }); }, etape: (q: string) => { hints = 0; j.etapes.push(q); }, finJouee: () => {}, reecouter: (t?: string) => { j.redits.push(t ?? ""); } };
  defis.render(item, view as never);
  const $ = (s: string) => stage.querySelector<HTMLElement>(s)!, $$ = (s: string) => Array.from(stage.querySelectorAll<HTMLElement>(s));
  return { stage, j, $, $$, t: (id: string | number) => $(`[data-t="${id}"]`), aide: (n: number) => { hints = n; return defis.hint(item, n, view as never); }, gagne: () => defis.success!(item), objets: (s: string) => $$(`${s} .df-objet`).length };
}
const TOUTES: object[] = [{ kind: "plus" }, { kind: "plus", cherche: "moins", paniers: [6, 1] }, { kind: "autant" }, { kind: "maison" }, { kind: "maison", n: 7 }, { kind: "chapeau" }, { kind: "chapeau", n: 10, vus: 4, objet: "citron" }, { kind: "etage" }, { kind: "etage", n: 6, vus: 1, cote: 0 },
  ...HISTOIRES.flatMap((h) => { const [a, b] = nombresDe(h.sorte, 10)[3]; return [{ kind: "histoire", histoire: h.id, a, b }, { kind: "histoire", histoire: h.id, a, b, objets: false }]; }), { kind: "double" }, { kind: "double", n: 10 }, { kind: "moitie" }];

describe("ce que voit l'enfant", () => {
  withDom("chaque image existe ; chaque bouton a un nom ; ce qui se lit est enregistré", () => {
    for (const v of TOUTES) { const it = impose(v, 6), e = ecran(it), nom = JSON.stringify(v); for (const im of e.$$("img")) expect([nom, im.getAttribute("src")]).not.toEqual([nom, ""]); expect(e.$$("img").length).toBeGreaterThan(0); for (const b of e.$$("button,[role=img],[role=group]")) expect([nom, b.outerHTML.slice(0, 90), !!b.getAttribute("aria-label")]).toEqual([nom, b.outerHTML.slice(0, 90), true]); for (const o of spokenOptions(e.stage)) expect([nom, muettes(o.text)]).toEqual([nom, []]); }
  });
  withDom("ce qu'on voit est ce qu'on compte", () => {
    let e = ecran(impose({ kind: "plus", paniers: [3, 5] })); expect([e.objets('[data-t="0"]'), e.objets('[data-t="1"]')]).toEqual([3, 5]); expect([e.t(0), e.t(1)].map((x) => x.getAttribute("aria-label"))).toEqual(["Le panier bleu : 3 pommes", "Le panier orange : 5 pommes"]);
    e = ecran(impose({ kind: "chapeau", n: 9, vus: 5 })); expect([e.objets(".df-vus"), e.objets(".df-caches"), e.$(".df-ardoise b").textContent]).toEqual([5, 4, "9"]);
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { e = ecran(impose({ kind: "double", n })); const x = e.$$(".df-coccinelle>i").map((i) => [parseFloat(i.style.left) + parseFloat(i.style.width) / 2, parseFloat(i.style.top)]); expect(x.length).toBe(2 * n); for (let k = 0; k < n; k++) { expect(x[k][0]).toBeLessThan(50); expect(Math.abs(x[k][0] + x[k + n][0] - 100)).toBeLessThan(0.1); expect(x[k][1]).toBe(x[k + n][1]); } }
    for (const h of HISTOIRES) for (const [a, b] of nombresDe(h.sorte, 10)) {
      e = ecran(impose({ kind: "histoire", histoire: h.id, a, b })); const l = e.objets(".df-tableau"), arrive = e.$$(".df-arrive").length, part = e.$$(".df-part").length;
      if (h.id === "apporter") { expect(e.$$(".df-convive").map((c) => c.querySelectorAll(".df-objet").length)).toEqual([a, b]); continue; }
      expect([h.id, a, b, l, arrive, part]).toEqual([h.id, a, b, ...(h.sorte === "ajouter" ? [a + b, b, 0] : h.sorte === "enlever" ? [a, 0, b] : h.sorte === "partager" ? [a, 0, 0] : [a * b, 0, 0])]);
      if (h.sorte === "paquets") expect(e.$$(".df-groupe").map((g) => g.children.length)).toEqual(Array(a).fill(b));
    }
  });
  withDom("sous chaque nombre, autant de ronds ; dans la maison aussi", () => {
    const ronds = (x: Element) => x.querySelectorAll(".df-points i").length, ecrit = (x: Element) => Number(x.querySelector("b")!.textContent);
    for (const n of [2, 3, 4, 5, 6]) for (const it of items(n).filter((x) => x.choix.length === 3).slice(0, 120)) {
      const e = ecran(it), l = e.$$(".df-nombre"), grands = Math.max(...it.choix) > 10; expect(l.map(ecrit)).toEqual(it.choix); for (const x of l) expect([ecrit(x), ronds(x)]).toEqual([ecrit(x), grands ? 0 : ecrit(x)]);
      // au-delà de 10, la carte sans points se remarquerait : aucune n'en a, et Plume lit les trois nombres
      const lues = spokenOptions(e.stage).filter((o) => o.card).map((o) => o.text); expect(lues).toEqual(grands ? it.choix.map((x) => `Le ${x}.`) : []); for (const t of lues) expect(muettes(t)).toEqual([]);
      for (const f of e.$$(".df-fenetre")) if (f.querySelector("b") && !f.className.includes("df-trou")) expect([ecrit(f), ronds(f)]).toEqual([ecrit(f), ecrit(f)]);
    }
    expect(items(6).filter((it) => Math.max(...it.choix, 0) > 10).length).toBeGreaterThan(100);
  });
  withDom("ce qu'on trouve se découvre : le chapeau et la feuille se lèvent, le nombre s'écrit dans sa fenêtre, à côté de l'autre", async () => {
    let e = ecran(impose({ kind: "chapeau", n: 5, vus: 3 })); expect(e.$(".df-vus").getAttribute("aria-label")).toBe("3 pommes"); expect(e.$(".df-ardoise").getAttribute("aria-label")).toBe("5 pommes en tout"); e.t(2).click(); expect(e.$(".df-scene-chapeau").className).toContain("df-leve"); e = ecran(impose({ kind: "double", n: 4 })); expect(e.$(".df-coccinelle").className).not.toContain("df-leve"); e.t(8).click(); expect(e.$(".df-coccinelle").className).toContain("df-leve");
    for (const cote of [0, 1] as const) { e = ecran(impose({ kind: "etage", n: 8, vus: 5, cote })); const f = e.$$(".df-fenetre"), trou = f.findIndex((x) => x.className.includes("df-trou")); e.t(3).click(); await attendre(5); const l = f.slice(trou - (trou % 2), trou - (trou % 2) + 2).map((x) => x.getAttribute("aria-label")); expect([cote, ...l]).toEqual([cote, ...(cote ? ["5", "3"] : ["3", "5"])]); }
  });
  withDom("un objet qui vole est toujours là quand il arrive", async () => {
    const e = ecran(impose({ kind: "maison", n: 5 })); for (const c of ["bleu", "bleu", "orange"]) e.$(`.df-petits .df-${c}`).click(); await attendre(10); expect(e.$$(".df-objet").length).toBe(5); expect(e.$$(".df-vient").length).toBe(0);
  });
  test("la petite fête ne recouvre pas ce qui se découvre", () => { for (const v of TOUTES) { const it = impose(v, 6); expect([it.kind, defis.feteDiscrete!(it)]).toEqual([it.kind, it.kind !== "plus"]); } });
  withDom("la bonne réponse gagne ; une mauvaise dit vrai", () => {
    for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.kind !== "autant" && x.kind !== "maison").slice(0, 260)) for (const x of it.choix) {
      const e = ecran(it); e.t(x).click(); const r = e.j.reponses[0]; expect([it.kind, x, r.ok]).toEqual([it.kind, x, x === it.bonne]); if (r.ok) continue;
      expect([r.dit, muettes(r.dit!)]).toEqual([r.dit, []]);
      const calcul = r.dit!.match(/^(\d+) et (\d+), ça fait (\d+)\. Il en faut (\d+)\./);
      if (calcul) { const [a, b, c, f] = calcul.slice(1).map(Number); expect(jouer("ajouter", a, b)).toBe(c); expect(c).not.toBe(f); expect(f).toBe(it.n!); expect(b).toBe(x); continue; }
      if (it.kind === "plus") { expect(r.dit).toBe(`Dans le panier ${x ? "orange" : "bleu"}, il y en a ${en(it.paniers![x], it.objet)}. Compte aussi dans l'autre panier.`); continue; }
      // des paniers pour les pommes, des nénuphars pour les grenouilles
      if (it.histoire === "paniers") expect(r.dit).not.toMatch(/nénuphar/); if (it.histoire === "nenuphars") expect(r.dit).not.toMatch(/panier/);
      // (tous les bonbons sont à l'écran : « il y en a moins » serait faux ; c'est la part de Mona qu'on cherche)
      const partage = it.kind === "histoire" && HISTOIRE[it.histoire!].sorte === "partager"; expect(/^Il y en a/.test(r.dit!) && partage).toBe(false); expect(/^Mona en aura/.test(r.dit!) && !partage).toBe(false);
      // un seul gâteau, ou plusieurs
      if (it.histoire === "apporter" && (x === it.a || x === it.b)) { const chez = x === it.a ? "Mona" : "Kiki", l = x === it.a ? it.b! : it.a!; expect(r.dit).toBe(`${x > 1 ? "Ça, ce sont les gâteaux" : "Ça, c'est le gâteau"} de ${chez}. Et ${l > 1 ? "ceux" : "celui"} de ${chez === "Mona" ? "Kiki" : "Mona"} ? Cherche encore.`); continue; }
      if (/^(Il y en a|Mona en aura) plus que ça/.test(r.dit!)) expect(x).toBeLessThan(it.bonne); else if (/^(Il y en a|Mona en aura) moins que ça/.test(r.dit!)) expect(x).toBeGreaterThan(it.bonne);
      else if (/au début/.test(r.dit!)) expect(x).toBe(it.a!); else if (/le nombre de (pommes|grenouilles|biscuits) qu|dans un seul panier|sur un seul nénuphar/.test(r.dit!)) { expect(x).toBe(it.b!); const verbe = { cueillir: "pommes qu'il cueille", arriver: "grenouilles qui arrivent", donner: "pommes qu'il donne", plonger: "grenouilles qui plongent", croquer: "biscuits que Kiki croque" }[it.histoire!]; if (verbe) expect(r.dit).toBe(`Ça, c'est le nombre de ${verbe}. Cherche encore.`); } else if (/pour tout le monde|nombre de (paniers|nénuphars)/.test(r.dit!)) expect(x).toBe(it.a!); else { expect(r.dit).toMatch(/un seul côté|ce sont tous les/); expect(x).toBe(it.n!); }
    }
  });
  withDom("quatre aides, de plus en plus fortes : enregistrées, et la quatrième montre la réponse ou avance d'un pas", async () => {
    for (const v of TOUTES) {
      const it = impose(v, 6), e = ecran(it), nom = JSON.stringify(v), l = [1, 2, 3].map((n) => e.aide(n)); for (const t of l) expect([nom, t, muettes(t), t.length > 5]).toEqual([nom, t, [], true]); expect(new Set(l).size).toBe(3);
      if (it.choix.length) { expect(e.$$(".glow").length).toBe(0); expect(muettes(e.aide(4))).toEqual([]); expect([nom, e.$$(".glow").map((x) => x.dataset.t)]).toEqual([nom, [String(it.bonne)]]); }
      else if (it.kind === "autant") { expect(e.aide(4)).toBe("Une poire de plus."); expect(e.objets(".df-rayon")).toBe(1); }
      else { expect(e.aide(4)).toBe(""); expect(muettes(e.j.dits[0])).toEqual([]); expect(e.j.dits[0]).toMatch(/^Regarde : /); expect(await jusqua(() => e.j.etapes.length === 1, 8000)).toBe(true); expect(e.objets(".df-pile")).toBe(0); }
    }
  });
  withDom("les trois premières aides, mot pour mot : chacune parle de ce qu'on voit", () => {
    const l = (v: object) => { const e = ecran(impose(v, 6)); return [1, 2, 3].map((n) => e.aide(n)); };
    expect(l({ kind: "plus", paniers: [2, 5] })).toEqual(["Compte dans un panier, puis dans l'autre.", "Dans le panier bleu, il y en a 2.", "Dans le panier orange, il y en a 5."]);
    expect(l({ kind: "autant", n: 3 })).toEqual(["Une poire pour chaque pomme.", "Compte les pommes.", "Il y a 3 pommes."]);
    expect(l({ kind: "maison" })).toEqual(["Mets quelques fruits dans un panier, et tous les autres dans l'autre.", "Il y a plusieurs façons. Tu peux aussi tout mettre du même côté.", "Essaie avec une seule dans le panier bleu, et le reste dans l'autre."]);
    expect(l({ kind: "chapeau", n: 5, vus: 3 })).toEqual(["Compte d'abord ce que tu vois.", "Tu en vois 3. Continue de compter, jusqu'à 5.", "Compte les ronds sur le chapeau."]);
    expect(l({ kind: "etage", n: 8, vus: 5 })).toEqual(["Regarde la fenêtre d'à côté.", "Il y a déjà 5. Continue de compter, jusqu'à 8.", "Compte les ronds vides."]);
    expect(l({ kind: "histoire", histoire: "cueillir", a: 3, b: 2 })).toEqual(["Raconte l'histoire avec tes doigts.", "Compte toutes les pommes du panier.", "Regarde bien, et compte."]);
    expect(["cueillir", "arriver", "apporter", "donner", "plonger", "croquer", "paniers", "nenuphars"].map((histoire) => l({ kind: "histoire", histoire, a: 3, b: 2 })[1])).toEqual(["Compte toutes les pommes du panier.", "Compte toutes les grenouilles de l'étang.", "Compte tous les gâteaux : d'abord chez Mona, puis chez Kiki.", "Compte seulement les pommes qui restent.", "Compte seulement les grenouilles qui restent.", "Compte seulement les biscuits qui restent.", "Compte les pommes, un panier après l'autre.", "Compte les grenouilles, un nénuphar après l'autre."]);
    // sous la nappe, on ne peut rien compter : les doigts, avec les nombres de l'histoire
    const sans = (histoire: string, a: number, b: number) => l({ kind: "histoire", histoire, a, b, objets: false }).slice(0, 2); for (const h of ["cueillir", "arriver", "apporter"]) expect(sans(h, 3, 2)).toEqual(["Raconte l'histoire avec tes doigts.", "Lève 3 doigts, puis encore 2. Compte-les tous."]); expect(sans("cueillir", 1, 1)[1]).toBe("Lève un doigt, puis encore un. Compte-les tous.");
    for (const h of ["donner", "plonger", "croquer"]) expect(sans(h, 5, 2)).toEqual(["Raconte l'histoire avec tes doigts.", "Lève 5 doigts, baisse 2 doigts, et compte ceux qui restent."]); expect(sans("donner", 4, 1)[1]).toBe("Lève 4 doigts, baisse un doigt, et compte ceux qui restent."); expect(sans("partager", 6, 2)).toEqual(["Raconte l'histoire avec tes doigts.", "Un pour chacun, puis encore un pour chacun."]);
    expect(l({ kind: "histoire", histoire: "partager", a: 6, b: 2 })).toEqual(["Partage les bonbons : touche une assiette.", "Un pour chacun, puis encore un pour chacun.", "Regarde bien, et compte."]);
    expect(l({ kind: "double", n: 4 })).toEqual(["Sous la feuille, il y a autant de points.", "Ça fait 4, et encore 4.", "Compte tous les points."]);
    expect(l({ kind: "moitie", n: 6 })).toEqual(["On fait deux parts pareilles. La moitié, c'est une part.", "Un pour Basile, un pour Mona, et on recommence.", "Regarde les deux parts."]);
    // la troisième aide seule (une erreur, puis une autre) écrit quand même les deux comptes
    const e = ecran(impose({ kind: "plus", paniers: [2, 5] })); e.aide(3); expect([0, 1].map((k) => e.t(k).querySelector(".df-compte")?.textContent)).toEqual(["2", "5"]);
  });
  withDom("la première aide ne donne jamais la réponse", () => { for (const n of [2, 3, 4, 5, 6]) for (const it of items(n).filter((x) => x.choix.length === 3).slice(0, 200)) { const e = ecran(it), l = (t: string) => (t.match(/\d+/g) ?? []).map(Number); expect(l(e.aide(1))).toEqual([]); if (it.kind === "histoire") for (const x of l(e.aide(2))) expect([it.a!, it.b!]).toContain(x); } });
  withDom("trois erreurs de suite sautent la troisième aide : la quatrième montre aussi ce qu'elle montrait", () => {
    for (const [v, vu] of [[{ kind: "histoire", histoire: "cueillir", a: 3, b: 2 }, ".df-tableau.df-apres"], [{ kind: "histoire", histoire: "donner", a: 3, b: 2, objets: false }, ".df-tableau.df-apres:not(.df-couvert)"], [{ kind: "chapeau" }, ".df-ronds i"], [{ kind: "etage" }, ".df-vides i"], [{ kind: "double" }, ".df-coccinelle.df-leve"], [{ kind: "moitie" }, "button.df-assiette .df-objet"]] as const) { const e = ecran(impose(v, 6)); e.aide(2); expect([v.kind, e.$$(vu).length]).toEqual([v.kind, 0]); e.aide(4); expect([v.kind, e.$$(vu).length > 0]).toEqual([v.kind, true]); }
  });
});

describe("ce qui se dit est vrai", () => {
  const nombres = (t: string) => (t.match(/\d+/g) ?? []).map(Number), un = (n: number, id: string) => compte(n, OBJETS[id]);
  test("la question dit ce qu'on cherche, avec le bon nombre et le bon objet", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (it.kind === "plus") expect(it.prompt).toBe(`Quel panier a le ${it.cherche} ${de(OBJETS[it.objet])} ?`);
      else if (it.kind === "autant") expect(it.prompt).toBe(`Mets autant ${de(OBJETS[it.objet])} que ${de(OBJETS[it.modele!])}. Quand c'est prêt, touche le bouton vert.`);
      else if (it.kind === "maison") expect(it.prompt).toBe(`Voici la maison du ${it.n}. Range les ${un(it.n!, it.objet)} dans les deux paniers.`);
      else if (it.kind === "chapeau") expect(it.prompt).toMatch(new RegExp(`^Basile a ${un(it.n!, it.objet)}\\. Il en cache sous son chapeau\\. Combien ${de(OBJETS[it.objet])} sont caché`));
      else if (it.kind === "etage") expect(nombres(it.prompt)).toEqual([it.n!, it.n!]);
      else if (it.kind === "moitie") expect(it.prompt).toBe(`Basile a ${un(it.n!, it.objet)}. Il en donne la moitié à Mona. Combien ${de(OBJETS[it.objet])} aura Mona ?`);
    }
    expect(["pomme", "citron"].map((objet) => impose({ kind: "chapeau", objet }).prompt.match(/cachée?s/)![0])).toEqual(["cachées", "cachés"]);
  });
  test("la réussite redit la bonne réponse, avec un compte juste", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      const t = defis.success!(it), l = nombres(t);
      if (it.kind === "plus") { const [g, d] = it.paniers!; expect(l).toEqual(it.bonne ? [d, g] : [g, d]); expect(t).toContain(l[0] > l[1] ? "c'est plus que" : "c'est moins que"); expect(l[0] > l[1]).toBe(it.cherche === "plus"); }
      else if (it.kind === "chapeau" || it.kind === "etage") { expect(l).toEqual([it.vus!, it.bonne, it.n!]); expect(jouer("ajouter", l[0], l[1])).toBe(l[2]); }
      else if (it.kind === "double") { expect(l).toEqual([it.n!, it.n!, it.bonne, it.n!, it.bonne]); expect(jouer("ajouter", l[0], l[1])).toBe(l[2]); }
      else if (it.kind === "moitie") { expect(l).toEqual([it.n!, it.bonne]); expect(jouer("partager", l[0], 2)).toBe(l[1]); }
      else if (it.kind === "histoire") {
        const so = HISTOIRE[it.histoire!].sorte;
        if (so === "ajouter") expect(l).toEqual([it.a!, it.b!, it.bonne]); else if (so === "paquets") expect(l).toEqual([...Array(it.a!).fill(it.b!), it.bonne]);
        else if (it.bonne === 1) { expect(l).toEqual([]); expect(so).toBe("enlever"); expect(t).toMatch(OBJETS[it.objet].f ? /une seule/ : /un seul/); } else expect(l).toEqual([it.bonne]);
      }
    }
  });
  withDom("les aides comptent juste ; dans les deux paniers, chaque nombre s'écrit sur le bon", () => {
    for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.kind !== "maison").slice(0, 160)) {
      const e = ecran(it), l = [1, 2, 3].map((k) => e.aide(k)), marques = () => [0, 1].map((k) => e.t(k)?.querySelector(".df-compte")?.textContent ?? null);
      if (it.kind === "plus") { expect(l.slice(1)).toEqual([`Dans le panier bleu, il y en a ${en(it.paniers![0], it.objet)}.`, `Dans le panier orange, il y en a ${en(it.paniers![1], it.objet)}.`]); expect(marques()).toEqual(it.paniers!.map(String)); }
      else if (it.kind === "autant") { expect(l.slice(1)).toEqual([`Compte les ${OBJETS[it.modele!].des}.`, `Il y a ${un(it.bonne, it.modele!)}.`]); expect(e.objets(".df-modele")).toBe(it.bonne); }
      else if (it.kind === "chapeau") { expect(l[1]).toBe(`Tu en vois ${en(it.vus!, it.objet)}. Continue de compter, jusqu'à ${it.n}.`); expect(e.$$(".df-ronds i").length).toBe(it.bonne); expect(e.objets(".df-vus")).toBe(it.vus!); }
      else if (it.kind === "etage") { expect(nombres(l[1])).toEqual([it.vus!, it.n!]); expect(e.$$(".df-trou .df-vides i").length).toBe(it.bonne); }
      else if (it.kind === "double") { expect(nombres(l[1])).toEqual([it.n!, it.n!]); expect(e.$(".df-coccinelle").className).toContain("df-leve"); }
      else if (it.kind === "moitie") expect(e.$$("button.df-assiette").map((x) => x.querySelectorAll(".df-objet").length)).toEqual([it.bonne, it.bonne]);
    }
    // l'erreur aussi écrit le nombre du panier touché ; pas encore celui de l'autre
    const e = ecran(impose({ kind: "plus", paniers: [2, 5] })); e.t(0).click(); expect([0, 1].map((k) => e.t(k).querySelector(".df-compte")?.textContent)).toEqual(["2", undefined]);
  });
  withDom("la maison : deux étages finis, justes et différents ; le trou est du bon côté", () => {
    for (const it of items(3).filter((x) => x.kind === "etage").slice(0, 200)) {
      const e = ecran(it), l = e.$$(".df-fenetre").map((f) => f.getAttribute("aria-label")), trou = e.$$(".df-fenetre").findIndex((f) => f.className.includes("df-trou")), faits = [0, 1].map((k) => l.slice(2 * k, 2 * k + 2).map(Number)).filter(([a]) => !Number.isNaN(a) && a > 0);
      expect(trou % 2).toBe(it.cote!); expect(l[trou]).toBe("Un nombre caché"); expect(l[trou % 2 ? trou - 1 : trou + 1]).toBe(String(it.vus)); const f2 = faits.slice(0, Math.floor(trou / 2)); for (const [a, b] of f2) { expect(jouer("ajouter", a, b)).toBe(it.n!); expect([a, b]).not.toContain(it.vus!); } expect(new Set(f2.map(String)).size).toBe(f2.length);
    }
  });
});

describe("la maison d'un nombre", () => {
  const paniers = (e: ReturnType<typeof ecran>) => [e.objets(".df-pile"), e.objets(".df-petits .df-bleu"), e.objets(".df-petits .df-orange")];
  withDom("trois façons, en déplaçant un fruit d'un panier à l'autre ; une façon déjà trouvée n'est pas une erreur", async () => {
    const e = ecran(impose({ kind: "maison", n: 5 })), bleu = e.$(".df-petits .df-bleu"), orange = e.$(".df-petits .df-orange"), etage = (k: number) => e.$$(".df-fenetre").slice(2 * k, 2 * k + 2).map((f) => f.getAttribute("aria-label"));
    expect(paniers(e)).toEqual([5, 0, 0]); for (let k = 0; k < 3; k++) bleu.click(); orange.click(); orange.click(); expect(paniers(e)).toEqual([0, 3, 2]);
    expect(await jusqua(() => e.j.etapes.length === 1)).toBe(true); expect(e.j.dits).toEqual(["3 et 2, ça fait 5. Trouve une autre façon."]); expect(etage(0)).toEqual(["3", "2"]);
    // le tas est vide : toucher un panier y met un fruit de l'autre
    bleu.click(); expect(paniers(e)).toEqual([0, 4, 1]); expect(await jusqua(() => e.j.etapes.length === 2)).toBe(true); expect(etage(1)).toEqual(["4", "1"]);
    orange.click(); expect(await jusqua(() => e.j.dits.length === 3)).toBe(true); expect(e.j.dits[2]).toBe("3 et 2, c'est déjà dans la maison. Trouve une autre façon."); expect(e.j.reponses).toEqual([]); expect(e.j.etapes.length).toBe(2);
    orange.click(); expect(await jusqua(() => e.j.reponses.length === 1)).toBe(true); expect(e.j.reponses[0].ok).toBe(true); expect(etage(2)).toEqual(["2", "3"]); expect(e.gagne()).toBe("Oui ! 2 et 3, ça fait 5. La maison est pleine."); expect(muettes(e.gagne())).toEqual([]); for (const t of e.j.dits) expect(muettes(t)).toEqual([]);
    bleu.click(); expect(paniers(e)).toEqual([0, 2, 3]); // finie : plus rien ne bouge
  });
  withDom("tout d'un côté compte aussi ; on ne juge que ce qui reste en place", async () => {
    const e = ecran(impose({ kind: "maison", n: 4 })), bleu = e.$(".df-petits .df-bleu"), orange = e.$(".df-petits .df-orange");
    for (let k = 0; k < 4; k++) bleu.click(); orange.click(); bleu.click(); expect(await jusqua(() => e.j.etapes.length === 1)).toBe(true); expect(e.j.dits).toEqual(["4 et 0, ça fait 4. Trouve une autre façon."]);
  });
  withDom("l'aide qui range s'arrête dès que l'enfant s'y remet ; demandée deux fois, elle ne se contredit pas", async () => {
    const e = ecran(impose({ kind: "maison", n: 5 })), orange = e.$(".df-petits .df-orange"); e.aide(4); await attendre(20); orange.dispatchEvent(new Event("pointerdown", { bubbles: true })); const avant = paniers(e); await attendre(800); expect(paniers(e)).toEqual(avant); expect(avant[0]).toBeGreaterThan(0);
    e.aide(4); await attendre(350); e.aide(4); expect(await jusqua(() => e.j.etapes.length === 1, 6000)).toBe(true); const fini = paniers(e); await attendre(900); expect(paniers(e)).toEqual(fini); expect(fini[0]).toBe(0);
  });
  withDom("la deuxième et la troisième aide proposent une façon qui manque encore", async () => {
    const e = ecran(impose({ kind: "maison", n: 5 })), bleu = e.$(".df-petits .df-bleu"), orange = e.$(".df-petits .df-orange"); for (let k = 0; k < 2; k++) bleu.click(); for (let k = 0; k < 3; k++) orange.click(); await jusqua(() => e.j.etapes.length === 1);
    expect(e.aide(1)).toBe(ph.change); expect(e.aide(3)).toBe("Essaie avec une seule dans le panier bleu, et le reste dans l'autre."); const n = e.j.dits.length; expect(e.aide(4)).toBe(""); expect(e.j.dits[n]).toBe("Regarde : une seule dans le panier bleu, et le reste dans l'autre."); expect(await jusqua(() => e.j.etapes.length === 2, 6000)).toBe(true); expect(paniers(e)).toEqual([0, 1, 4]);
    expect([0, 1, 3, 5].map((x) => ph.essaie(x, 5, "citron"))).toEqual(["Essaie avec le panier bleu tout vide.", "Essaie avec un seul dans le panier bleu, et le reste dans l'autre.", "Essaie avec 3 dans le panier bleu, et le reste dans l'autre.", "Essaie avec tout dans le panier bleu."]);
    expect([0, 1, 3, 5].map((x) => ph.montre(x, 5, "pomme"))).toEqual(["Regarde : tout dans le panier orange.", "Regarde : une seule dans le panier bleu, et le reste dans l'autre.", "Regarde : 3 dans le panier bleu, et le reste dans l'autre.", "Regarde : tout dans le panier bleu."]);
  });
  withDom("la deuxième aide ne propose pas « tout du même côté » à qui vient de le faire", async () => {
    const e = ecran(impose({ kind: "maison", n: 3 })), bleu = e.$(".df-petits .df-bleu"), orange = e.$(".df-petits .df-orange"); expect(e.aide(2)).toBe("Il y a plusieurs façons. Tu peux aussi tout mettre du même côté."); for (let k = 0; k < 3; k++) bleu.click(); await jusqua(() => e.j.etapes.length === 1); expect(e.aide(2)).toBe("Il y a plusieurs façons. Mets des fruits dans les deux paniers."); expect(muettes(e.aide(2))).toEqual([]);
    const f = ecran(impose({ kind: "maison", n: 4 })); f.$(".df-petits .df-bleu").click(); for (let k = 0; k < 3; k++) f.$(".df-petits .df-orange").click(); await jusqua(() => f.j.etapes.length === 1); expect(f.aide(2)).toBe(ph.plusieurs); void orange;
  });
  withDom("d'où qu'on parte, l'aide dit la façon qu'elle range, et la troisième dit la même", async () => {
    const combien = (t: string, n: number) => (/tout vide|tout dans le panier orange/.test(t) ? 0 : /tout dans le panier bleu/.test(t) ? n : /un(e?) seule? dans le panier bleu/.test(t) ? 1 : Number(t.match(/(\d+) dans le panier bleu/)![1]));
    for (const [bleus, oranges] of [[0, 0], [1, 0], [3, 0], [0, 2], [3, 1], [0, 4]]) {
      const e = ecran(impose({ kind: "maison", n: 4 })); for (let k = 0; k < bleus; k++) e.$(".df-petits .df-bleu").click(); for (let k = 0; k < oranges; k++) e.$(".df-petits .df-orange").click(); if (bleus + oranges === 4) await jusqua(() => e.j.etapes.length === 1); const n = e.j.dits.length, essai = e.aide(3), etapes = e.j.etapes.length;
      e.aide(4); const but = combien(e.j.dits[n], 4); expect([bleus, oranges, combien(essai, 4)]).toEqual([bleus, oranges, but]); expect(but % 4).not.toBe(0); expect(await jusqua(() => e.j.etapes.length === etapes + 1, 6000)).toBe(true); expect([bleus, oranges, ...paniers(e)]).toEqual([bleus, oranges, 0, but, 4 - but]);
    }
  });
  withDom("l'enfant a le temps de poser son doigt ailleurs ; s'il est parti, la maison ne dit plus rien", async () => {
    const remplir = () => { const e = ecran(impose({ kind: "maison", n: 3 })); for (let k = 0; k < 3; k++) e.$(".df-petits .df-bleu").click(); return e; };
    let e = remplir(); await attendre(350); expect(e.j.dits).toEqual([]); expect(await jusqua(() => e.j.etapes.length === 1)).toBe(true); expect(e.j.etapes).toEqual(["Trouve une autre façon."]); // l'oreille redit ce qu'il reste à faire
    e = remplir(); e.stage.remove(); await attendre(900); expect([e.j.dits, e.j.etapes]).toEqual([[], []]);
  });
  withDom("au clavier et avec VoiceOver aussi, l'aide qui range s'arrête dès que l'enfant s'y remet", async () => {
    const e = ecran(impose({ kind: "maison", n: 5 })); e.aide(4); await attendre(20); e.$(".df-petits .df-orange").click(); const avant = paniers(e); await attendre(800); expect(paniers(e)).toEqual(avant); expect(avant[0]).toBeGreaterThan(0);
  });
  withDom("un fruit qu'on tient pendant que l'aide range : rien ne se perd, rien ne s'ajoute", async () => {
    // cinq dans le panier bleu ; le doigt prend la dernière, et c'est elle que l'aide (demandée avec l'autre main) déplace
    const e = ecran(impose({ kind: "maison", n: 5 })), bleu = e.$(".df-petits .df-bleu"), orange = e.$(".df-petits .df-orange"); for (let k = 0; k < 5; k++) bleu.click(); expect(await jusqua(() => e.j.etapes.length === 1)).toBe(true); cadrer([e.$(".df-pile"), bleu, orange]); cadrer([bleu.querySelector<HTMLElement>(".df-objet:last-child")!], 1);
    doigt("pointerdown", bleu, 250, 50); doigt("pointermove", window, 260, 90); expect(document.querySelectorAll(".tghost").length).toBe(1); e.aide(4); expect(await jusqua(() => e.objets(".df-petits .df-orange") === 1)).toBe(true); doigt("pointermove", window, 450, 50); doigt("pointerup", window, 450, 50);
    await attendre(60); expect(paniers(e)).toEqual([0, 4, 1]); expect(document.querySelectorAll(".tghost").length).toBe(0); expect([bleu, orange].map((p) => p.getAttribute("aria-label"))).toEqual(["Le panier bleu : 4 pommes", "Le panier orange : une pomme"]);
  });
});

describe("mettre autant", () => {
  withDom("un par un, puis la coche ; pas assez, trop : Basile dit lequel", () => {
    const it = impose({ kind: "autant", n: 3 }), e = ecran(it), plus = e.$(".df-reserve"), rang = e.$(".df-rayon"), coche = e.$(".df-coche"); expect(e.objets(".df-modele")).toBe(3);
    plus.click(); coche.click(); expect(e.j.reponses[0]).toEqual({ ok: false, dit: "Il n'y a pas encore assez de poires. Une poire pour chaque pomme." });
    for (let k = 0; k < 3; k++) plus.click(); expect(e.objets(".df-rayon")).toBe(4); coche.click(); expect(e.j.reponses[1].dit).toBe("Il y a trop de poires. Une poire pour chaque pomme.");
    expect(e.aide(4)).toBe("Une poire de moins."); expect(e.objets(".df-rayon")).toBe(3); expect(e.aide(2)).toBe(ph.pret); expect(coche.className).toContain("glow"); rang.click(); expect(e.objets(".df-rayon")).toBe(2); plus.click(); coche.click(); expect(e.j.reponses[2].ok).toBe(true);
    expect(defis.success!(it)).toBe("Oui ! Il y a autant de poires que de pommes."); plus.click(); expect(e.objets(".df-rayon")).toBe(3);
    expect(impose({ kind: "autant", objet: "orange", modele: "citron" }).prompt).toBe("Mets autant d'oranges que de citrons. Quand c'est prêt, touche le bouton vert.");
  });
  withDom("le bouton vert ne brille plus dès que le compte change", () => {
    const e = ecran(impose({ kind: "autant", n: 2 })), plus = e.$(".df-reserve"), coche = e.$(".df-coche"); plus.click(); plus.click(); expect(e.aide(2)).toBe(ph.pret); expect(coche.className).toContain("glow"); plus.click(); expect(coche.className).not.toContain("glow"); expect(e.aide(2)).toBe("Compte les pommes."); expect(coche.className).not.toContain("glow");
  });
  withDom("VoiceOver : ce que fait un toucher s'accorde", () => {
    for (const [objet, vide, trois] of [["poire", "Pas encore de poires", "3 poires : en enlever une"], ["citron", "Pas encore de citrons", "3 citrons : en enlever un"], ["orange", "Pas encore d'oranges", "3 oranges : en enlever une"]]) { const e = ecran(impose({ kind: "autant", objet, modele: "pomme" })), nom = () => e.$(".df-rayon").getAttribute("aria-label"); expect(nom()).toBe(vide); for (let k = 0; k < 3; k++) e.$(".df-reserve").click(); expect(nom()).toBe(trois); expect(e.$(".df-reserve").getAttribute("aria-label")).toBe(`Ajouter ${compte(1, OBJETS[objet])}`); }
  });
  withDom("le rang ne déborde pas", () => { const e = ecran(impose({ kind: "autant", n: 5 })); for (let k = 0; k < 20; k++) e.$(".df-reserve").click(); expect(e.objets(".df-rayon")).toBe(8); });
});

describe("les histoires à l'écran", () => {
  withDom("ce qui arrive et ce qui part suivent la voix ; la nappe se lève à la troisième aide, ou à la fin", async () => {
    const it = impose({ kind: "histoire", histoire: "plonger", a: 5, b: 2 }), e = ecran(it), f = e.$$(".df-fiche"), t = e.$(".df-tableau"); expect(spokenOptions(e.stage).map((o) => o.text)).toEqual(["Il y a 5 grenouilles sur l'étang.", "2 grenouilles plongent.", "Combien de grenouilles reste-t-il ?"]);
    f[0].classList.add("saying"); await attendre(5); expect(t.className).not.toContain("df-apres"); f[0].classList.remove("saying"); f[1].classList.add("saying"); expect(await jusqua(() => t.className.includes("df-apres"))).toBe(true);
    // on réécoute : l'histoire se rejoue depuis le début
    f[1].classList.remove("saying"); f[0].classList.add("saying"); expect(await jusqua(() => !t.className.includes("df-apres"))).toBe(true); f[1].click(); expect(e.j.redits).toEqual(["2 grenouilles plongent."]);
    const s = ecran(impose({ kind: "histoire", histoire: "cueillir", a: 3, b: 2, objets: false })); expect(s.$(".df-tableau").className).toContain("df-couvert"); s.aide(1); s.aide(2); expect(s.$(".df-tableau").className).toContain("df-couvert"); s.aide(3); expect(s.$(".df-tableau").className).not.toContain("df-couvert"); expect(s.$(".df-tableau").className).toContain("df-apres");
    const g = ecran(impose({ kind: "histoire", histoire: "cueillir", a: 3, b: 2, objets: false })); g.t(5).click(); expect(g.j.reponses[0].ok).toBe(true); expect(g.$(".df-tableau").className).not.toContain("df-couvert");
  });
  withDom("la troisième aide montre la fin, et elle reste : la redite de l'histoire ne la cache pas", async () => {
    // sous la nappe, rien ne vole avant : une pomme qui arrive passerait par-dessus
    const s = ecran(impose({ kind: "histoire", histoire: "cueillir", a: 3, b: 2, objets: false })); for (const k of [0, 1, 2]) { s.$$(".df-fiche")[k].classList.add("saying"); await attendre(5); expect([k, s.$(".df-tableau").className.includes("df-apres")]).toEqual([k, false]); s.$$(".df-fiche")[k].classList.remove("saying"); }
    for (const objets of [true, false]) { const e = ecran(impose({ kind: "histoire", histoire: "cueillir", a: 3, b: 2, objets })), f = e.$$(".df-fiche"), t = e.$(".df-tableau"); expect(e.aide(3)).toBe(ph.regardeEtCompte); for (const k of [0, 1, 2]) { f[k].classList.add("saying"); await attendre(5); expect([objets, k, t.className.includes("df-apres")]).toEqual([objets, k, true]); f[k].classList.remove("saying"); } }
  });
  withDom("sur les fiches : le nombre de chaque phrase, et une flèche vers la suite quand il en arrive ou qu'il en part", () => {
    for (const h of HISTOIRES) for (const [a, b] of nombresDe(h.sorte, 10)) {
      const e = ecran(impose({ kind: "histoire", histoire: h.id, a, b })), f = e.$$(".df-fiche .ct-signe"); expect([h.id, ...f.map((x) => x.querySelector("b")?.textContent ?? "")]).toEqual([h.id, String(a), h.sorte === "partager" ? "" : String(b), "?"]); if (h.sorte === "partager") expect(f[1].querySelectorAll(".df-petit-ami").length).toBe(b);
      const l = Array.from(f[1].children).map((x) => (x.classList.contains("df-fleche") ? "→" : x.tagName === "B" ? "n" : "")).join(""); expect([h.id, l]).toEqual([h.id, h.id === "apporter" || h.sorte === "paquets" ? "n" : h.sorte === "ajouter" ? "→n" : h.sorte === "enlever" ? "n→" : ""]);
    }
  });
  withDom("la nappe : elle cache tout, puis elle n'est plus annoncée ; sans les objets, l'aide des paquets se fait avec les doigts", () => {
    for (const [histoire, a, b, deux] of [["paniers", 3, 2, "Lève 2 doigts pour chaque panier, puis compte-les tous."], ["nenuphars", 2, 4, "Lève 4 doigts pour chaque nénuphar, puis compte-les tous."]] as const) { const e = ecran(impose({ kind: "histoire", histoire, a, b, objets: false })), n = e.$(".df-nappe"); expect([n.getAttribute("aria-label"), n.getAttribute("aria-hidden")]).toEqual(["Une nappe cache tout", null]); expect([e.aide(2), muettes(e.aide(2))]).toEqual([deux, []]); e.aide(3); expect(n.getAttribute("aria-hidden")).toBe("true"); }
    expect(["paniers", "nenuphars"].map((histoire) => ecran(impose({ kind: "histoire", histoire, a: 3, b: 2 })).aide(2))).toEqual(["Compte les pommes, un panier après l'autre.", "Compte les grenouilles, un nénuphar après l'autre."]);
  });
  withDom("chaque assiette est celle de l'ami qu'on voit ; après la bonne réponse, plus rien ne bouge", () => {
    const visage = (x: string) => { const d = document.createElement("div"); d.innerHTML = medallion(x, true); return d.innerHTML; }, amis = (e: ReturnType<typeof ecran>) => e.$$(".df-convive").map((c) => [c.querySelector(".df-ami")!.innerHTML, c.querySelector("[aria-label]")?.getAttribute("aria-label") ?? ""]);
    const e = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 3 })); expect(amis(e)).toEqual([["mona", "Mona"], ["rico", "Rico"], ["kiki", "Kiki"]].map(([id, nom]) => [visage(id), `L'assiette de ${nom} : vide`])); expect(new Set(amis(e).map(([v]) => v)).size).toBe(3);
    const m = ecran(impose({ kind: "moitie", n: 6 })); expect(amis(m)).toEqual([["basile", "Basile"], ["mona", "Mona"]].map(([id, nom]) => [visage(id), `L'assiette de ${nom} : vide`])); expect(amis(ecran(impose({ kind: "histoire", histoire: "apporter", a: 3, b: 2 }))).map(([v]) => v)).toEqual([visage("mona"), visage("kiki")]);
    for (const [v, bonne] of [[{ kind: "histoire", histoire: "partager", a: 6, b: 3 }, 2], [{ kind: "moitie", n: 6 }, 3]] as const) for (const trouve of [false, true]) {
      // (d'une assiette à l'autre, au doigt : c'est permis tant qu'on cherche)
      const x = ecran(impose(v)), l = x.$$("button.df-assiette"), parts = () => l.map((a) => a.querySelectorAll(".df-objet").length); if (trouve) x.t(bonne).click(); else x.aide(3); const avant = parts(); expect(new Set(avant)).toEqual(new Set([bonne]));
      cadrer(l); doigt("pointerdown", l[0], 50, 50); doigt("pointermove", window, 60, 80); doigt("pointermove", window, 250, 50); doigt("pointerup", window, 250, 50); expect([v.kind, trouve, parts().slice(0, 2)]).toEqual([v.kind, trouve, trouve ? [bonne, bonne] : [bonne - 1, bonne + 1]]);
    }
  });
  withDom("quand tout est partagé, la première aide ne dit plus de partager", () => {
    const e = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 2 })), a = e.$$("button.df-assiette"); expect(e.aide(1)).toBe("Partage les bonbons : touche une assiette."); for (const k of [0, 0, 0, 0]) a[k].click(); expect(e.aide(1)).toBe("Partage les bonbons : touche une assiette."); a[1].click(); a[1].click(); expect(e.aide(1)).toBe("Chacun doit en avoir autant.");
    const p = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 2 })); for (let k = 0; k < 6; k++) p.$(".df-tas").click(); expect(p.aide(1)).toBe("Combien y en a-t-il chez Mona ?"); for (const t of [ph.bonbonsDeMona, ph.autantChacun]) expect(muettes(t)).toEqual([]);
  });
  withDom("partager d'un coup ne fait qu'un bruit", () => { const vrai = sfx.tap; let n = 0; (sfx as { tap: () => void }).tap = () => { n++; }; try { ecran(impose({ kind: "moitie", n: 10 })).aide(3); expect(n).toBe(1); } finally { (sfx as { tap: () => void }).tap = vrai; } });
  withDom("partager pour de vrai : rien ne se perd, chacun en a autant ; sous la nappe, rien ne bouge", () => {
    const e = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 3 })), a = e.$$("button.df-assiette"), nb = () => [e.objets(".df-tas"), ...a.map((x) => x.querySelectorAll(".df-objet").length)];
    a[1].click(); expect(nb()).toEqual([5, 0, 1, 0]); e.$(".df-tas").click(); e.$(".df-tas").click(); expect(nb()).toEqual([3, 1, 1, 1]); for (let k = 0; k < 5; k++) e.$(".df-tas").click(); expect(nb()).toEqual([0, 2, 2, 2]); expect(a[0].getAttribute("aria-label")).toBe("L'assiette de Mona : 2 bonbons"); expect(e.j.reponses).toEqual([]);
    const s = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 3, objets: false })); s.$(".df-tas").click(); expect(s.objets(".df-tas")).toBe(6);
    const m = ecran(impose({ kind: "moitie", n: 8 })); m.aide(3); expect([m.objets(".df-tas"), ...m.$$("button.df-assiette").map((x) => x.querySelectorAll(".df-objet").length)]).toEqual([0, 4, 4]);
  });
  withDom("à la troisième aide, et à la fin, les parts sont faites et pareilles, même si l'enfant avait partagé de travers", () => {
    const parts = (e: ReturnType<typeof ecran>) => [e.objets(".df-tas"), ...e.$$("button.df-assiette").map((x) => x.querySelectorAll(".df-objet").length)], deTravers = (e: ReturnType<typeof ecran>, n: number) => { for (let k = 0; k < n; k++) e.$$("button.df-assiette")[0].click(); return e; };
    for (const n of [0, 3, 5, 6]) for (const fin of [false, true]) {
      const p = deTravers(ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 3 })), n); if (fin) p.t(2).click(); else expect(p.aide(3)).toBe(ph.regardeEtCompte); expect([n, fin, parts(p)]).toEqual([n, fin, [0, 2, 2, 2]]);
      const m = deTravers(ecran(impose({ kind: "moitie", n: 6 })), n); if (fin) m.t(3).click(); else m.aide(3); expect([n, fin, parts(m)]).toEqual([n, fin, [0, 3, 3]]);
    }
    const s = ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 2, objets: false })); s.t(3).click(); expect(parts(s)).toEqual([0, 3, 3]); expect(s.$(".df-tableau").className).not.toContain("df-couvert");
    expect(ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 2 })).aide(1)).toBe("Partage les bonbons : touche une assiette."); expect(ecran(impose({ kind: "histoire", histoire: "partager", a: 6, b: 2, objets: false })).aide(1)).toBe(ph.doigts);
  });
});

describe("les récipients, au doigt", () => {
  function plateau() {
    const racine = document.createElement("div"); document.body.replaceChildren(racine);
    const el = (x: number, y: number) => { const b = document.createElement("button"), d = document.createElement("span"); b.append(d); (b as any).getBoundingClientRect = () => ({ left: x, top: y, right: x + 100, bottom: y + 100, width: 100, height: 100, x, y }); racine.append(b); return { el: b, dedans: d }; };
    const [r, g, d] = [el(0, 300), el(0, 0), el(110, 0)], coups: [number, number][] = []; let actif = true, t = 1000;
    const b = V.bacs(racine, { html: "<i></i>", actif: () => actif, change: (de_, vers) => coups.push([de_, vers]), toucher: (k, c) => (k ? (c[0] ? [0, k] : null) : null), bacs: [{ ...r, n: 3, nom: (n) => `tas ${n}` }, { ...g, n: 0, max: 2, nom: (n) => `gauche ${n}` }, { ...d, n: 0, nom: (n) => `droite ${n}` }] });
    const ev = (type: string, cible: EventTarget, x: number, y: number, pointerId = 1) => { const e = new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: pointerId === 1, pointerId, clientX: x, clientY: y }); Object.defineProperty(e, "timeStamp", { value: (t += 20) }); cible.dispatchEvent(e); };
    const clic = (c: HTMLElement, apres = 5) => { const e = new MouseEvent("click", { bubbles: true }); Object.defineProperty(e, "timeStamp", { value: (t += apres) }); c.dispatchEvent(e); };
    return { b, l: [r.el, g.el, d.el], coups, ev, clic, geler: () => { actif = false; } };
  }
  withDom("glisser d'un récipient à l'autre ; lâcher à côté, dans la marge d'un doigt ; loin, il revient", () => {
    const p = plateau(), glisser = (k: number, x: number, y: number) => { const r = p.l[k].getBoundingClientRect(); p.ev("pointerdown", p.l[k], r.left + 50, r.top + 50); p.ev("pointermove", window, r.left + 50, r.top + 20); expect(document.querySelectorAll(".tghost").length).toBe(1); p.ev("pointermove", window, x, y); p.ev("pointerup", window, x, y); expect(document.querySelectorAll(".tghost").length).toBe(0); };
    glisser(0, 50, 50); expect(p.b.comptes()).toEqual([2, 1, 0]); glisser(0, 160, 120); expect(p.b.comptes()).toEqual([1, 1, 1]); glisser(0, 400, 200); expect(p.b.comptes()).toEqual([1, 1, 1]); glisser(1, 160, 50); expect(p.b.comptes()).toEqual([1, 0, 2]); glisser(2, 50, 350); expect(p.b.comptes()).toEqual([2, 0, 1]);
    expect(p.l.map((x) => x.getAttribute("aria-label"))).toEqual(["tas 2", "gauche 0", "droite 1"]); expect(p.b.objets(0).length).toBe(2); expect(document.querySelectorAll(".ct-prise").length).toBe(0);
  });
  withDom("toucher ne compte qu'une fois ; un récipient plein refuse ; deux doigts, un geste coupé, ou l'exercice fini : rien", () => {
    const p = plateau(), toucher = (k: number) => { p.ev("pointerdown", p.l[k], 5, 5); p.ev("pointerup", window, 6, 6); p.clic(p.l[k]); };
    toucher(1); expect(p.b.comptes()).toEqual([2, 1, 0]); p.clic(p.l[1], 900); expect(p.b.comptes()).toEqual([1, 2, 0]); p.clic(p.l[1], 900); expect(p.b.comptes()).toEqual([1, 2, 0]);
    p.ev("pointerdown", p.l[0], 50, 350); p.ev("pointerdown", p.l[1], 50, 50, 2); p.ev("pointermove", window, 160, 50, 2); p.ev("pointerup", window, 160, 50, 2); expect(p.b.comptes()).toEqual([1, 2, 0]); p.ev("pointermove", window, 160, 50); p.ev("pointercancel", window, 160, 50); expect(p.b.comptes()).toEqual([1, 2, 0]); expect(document.querySelectorAll(".tghost").length).toBe(0);
    // un autre doigt se lève ailleurs : le premier tient toujours son fruit
    p.ev("pointerdown", p.l[0], 50, 350); p.ev("pointerup", window, 160, 50, 2); p.ev("pointermove", window, 160, 50, 2); expect(document.querySelectorAll(".tghost").length).toBe(0); p.ev("pointermove", window, 160, 50); p.ev("pointerup", window, 160, 50); expect(p.b.comptes()).toEqual([0, 2, 1]);
    // l'exercice finit pendant qu'on tient un fruit : il ne se pose plus
    p.ev("pointerdown", p.l[1], 50, 50); p.ev("pointermove", window, 160, 50); expect(document.querySelectorAll(".tghost").length).toBe(1); p.geler(); p.ev("pointerup", window, 160, 50); expect(p.b.comptes()).toEqual([0, 2, 1]); expect(document.querySelectorAll(".tghost,.ct-prise").length).toBe(0);
    toucher(2); expect(p.b.comptes()).toEqual([0, 2, 1]);
  });
});

describe("les récipients : l'enfant change d'avis, ou pose l'autre main", () => {
  function plateau() {
    const racine = document.createElement("div"); document.body.replaceChildren(racine); const el = (x: number, y: number) => { const b = document.createElement("button"), d = document.createElement("span"); b.append(d); (b as any).getBoundingClientRect = () => ({ left: x, top: y, right: x + 100, bottom: y + 100, width: 100, height: 100, x, y }); racine.append(b); return { el: b, dedans: d }; };
    const [r, g] = [el(0, 300), el(0, 0)], b = V.bacs(racine, { html: "<i></i>", actif: () => true, toucher: (k, c) => (k ? (c[0] ? [0, 1] : null) : null), bacs: [{ ...r, n: 3, nom: String }, { ...g, n: 1, nom: String }] });
    let t = 1000; const ev = (type: string, cible: EventTarget, x: number, y: number, premier = true) => { const e = new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: premier, pointerId: premier ? 1 : 2, clientX: x, clientY: y }); Object.defineProperty(e, "timeStamp", { value: (t += 20) }); cible.dispatchEvent(e); };
    return { b, ev, g: g.el };
  }
  withDom("un fruit soulevé, promené, puis reposé où il était : rien ne se passe ; un doigt qui tremble a touché", () => {
    const { b, ev, g } = plateau(); ev("pointerdown", g, 50, 50); ev("pointermove", window, 50, 200); ev("pointermove", window, 52, 52); ev("pointerup", window, 52, 52); expect(b.comptes()).toEqual([3, 1]);
    ev("pointerdown", g, 50, 50); ev("pointermove", window, 62, 60); ev("pointermove", window, 55, 52); ev("pointerup", window, 55, 52); expect(b.comptes()).toEqual([2, 2]); expect(document.querySelectorAll(".tghost").length).toBe(0);
  });
  withDom("une main posée sur un récipient, même si elle glisse un peu, laisse la place à l'autre ; elle se lève sans rien faire", () => {
    for (const glisse of [0, 1, 12, 28]) {
      const { b, ev, g } = plateau(); ev("pointerdown", g, 50, 50); for (let k = 0; k < 25; k++) ev("pointermove", window, 50 + Math.min(k, glisse), 50); // (une demi-seconde)
      ev("pointerdown", g, 50, 60, false); expect(document.querySelectorAll(".tghost,.ct-prise").length).toBe(0); ev("pointermove", window, 50, 340, false); ev("pointermove", window, 90, 340); expect(document.querySelectorAll(".tghost").length).toBe(1); ev("pointerup", window, 50, 340, false); expect([glisse, ...b.comptes()]).toEqual([glisse, 4, 0]);
      ev("pointermove", window, 50, 340); expect(document.querySelectorAll(".tghost,.ct-dessous").length).toBe(0); ev("pointerup", window, 50, 340); ev("click", g, 50, 340); expect([glisse, ...b.comptes()]).toEqual([glisse, 4, 0]);
    }
    // mais un doigt qui vient de se poser, ou qui promène un fruit, finit son geste
    const { b, ev, g } = plateau(); ev("pointerdown", g, 50, 50); ev("pointerdown", g, 50, 60, false); ev("pointerup", window, 50, 60, false); ev("pointerup", window, 50, 50); expect(b.comptes()).toEqual([2, 2]);
    ev("pointerdown", g, 50, 50); for (let k = 0; k < 25; k++) ev("pointermove", window, 50, 50 + 8 * k); ev("pointerdown", g, 50, 60, false); ev("pointermove", window, 50, 340, false); ev("pointerup", window, 50, 340, false); expect(b.comptes()).toEqual([2, 2]); ev("pointermove", window, 50, 340); ev("pointerup", window, 50, 340); expect(b.comptes()).toEqual([3, 1]);
  });
  withDom("une main posée ailleurs sur l'écran n'empêche pas l'autre de glisser", () => { const { b, ev, g } = plateau(); ev("pointerdown", g, 50, 50, false); ev("pointermove", window, 50, 340, false); ev("pointerup", window, 50, 340, false); expect(b.comptes()).toEqual([4, 0]); });
});

describe("les scènes", () => {
  const scene = (sc: import("../src/host").ScenePartie) => { const s = document.createElement("div"); s.className = "screen"; s.append(sc.el); document.body.replaceChildren(s); let fini = false; void sc.fin.then(() => { fini = true; }); return { fini: () => fini, $: (x: string) => sc.el.querySelector<HTMLElement>(x)!, $$: (x: string) => Array.from(sc.el.querySelectorAll<HTMLElement>(x)) }; };
  const dire = () => { const dits: string[] = []; return { dits, dire: (t: string) => { dits.push(t); return attendre(2); } }; };
  withDom("la visite de la maison : à chaque étage, toujours 5", async () => {
    const d = dire(), sc = V.visiteMaison(d.dire), e = scene(sc); for (const [a, b] of V.VISITE_ETAGES) expect(jouer("ajouter", a, b)).toBe(5);
    for (const k of [1, 0, 2]) { e.$(`[data-etage="${k}"]`).click(); expect(await jusqua(() => e.$$(".df-ouverte").length === 2 * [1, 0, 2].indexOf(k) + 2)).toBe(true); await jusqua(() => d.dits.length >= 2 * [1, 0, 2].indexOf(k) + 1); await attendre(12); }
    expect(await jusqua(() => e.fini())).toBe(true); expect(d.dits).toEqual(["3 et 2, ça fait 5.", V.VISITE.encore, "1 et 4, ça fait 5.", V.VISITE.encore, "5 et 0, ça fait 5.", V.VISITE.fin]); for (const t of [...d.dits, sc.texte]) expect(muettes(t)).toEqual([]);
  });
  withDom("la visite va aussi vite que l'enfant : trois étages touchés d'affilée, et elle finit sans redire les premiers", async () => {
    const dits: string[] = [], sc = V.visiteMaison((t) => { dits.push(t); return attendre(40); }), e = scene(sc); for (const k of [0, 1, 2]) { e.$(`[data-etage="${k}"]`).click(); await attendre(8); }
    expect(e.$$(".df-ouverte").length).toBe(6); expect(await jusqua(() => e.fini())).toBe(true); expect(dits).toEqual(["1 et 4, ça fait 5.", "3 et 2, ça fait 5.", "5 et 0, ça fait 5.", V.VISITE.fin]);
  });
  withDom("la visite : chaque étage s'ouvre là où on le touche ; la flèche passe à la suite ; l'aide ouvre un étage encore fermé", async () => {
    const pc = (x: HTMLElement, c: "top" | "left") => parseFloat(x.style[c]); let d = dire(), sc = V.visiteMaison(d.dire), e = scene(sc);
    for (const k of [0, 1, 2]) { const b = e.$(`[data-etage="${k}"]`), f = e.$$(".df-fenetre").slice(2 * k, 2 * k + 2); expect(b.getAttribute("aria-label")).toBe(`L'étage du ${["haut", "milieu", "bas"][k]}`); for (const x of f) { expect(pc(b, "top")).toBeLessThanOrEqual(pc(x, "top")); expect(pc(b, "top") + 20).toBeGreaterThanOrEqual(pc(x, "top") + 14.4); } b.click(); expect(f.every((x) => x.className.includes("df-ouverte"))).toBe(true); expect(e.$$(".df-ouverte").length).toBe(2 * k + 2); }
    d = dire(); sc = V.visiteMaison(d.dire); e = scene(sc); e.$(".es-suite").click(); expect(await jusqua(() => e.fini(), 200)).toBe(true); expect(d.dits).toEqual([]);
    d = dire(); sc = V.visiteMaison(d.dire); e = scene(sc); e.$('[data-etage="2"]').click(); await attendre(12); expect(sc.texte).toBe(V.VISITE.encore); for (const k of [1, 2, 3, 4]) sc.indice(k); expect(await jusqua(() => e.$$(".df-ouverte").length === 4)).toBe(true); expect(e.$$(".df-fenetre").slice(4).every((x) => x.className.includes("df-ouverte"))).toBe(true);
    // tout est ouvert : l'oreille ne demande pas « un autre étage »
    d = dire(); sc = V.visiteMaison((t) => { d.dits.push(t); return attendre(40); }); e = scene(sc); for (const k of [0, 1, 2]) e.$(`[data-etage="${k}"]`).click(); expect([sc.texte, sc.indice(2)]).toEqual([V.VISITE.fin, V.VISITE.fin]);
  });
  withDom("« Non, je reste » : la visite et la cueillette redisent ce qu'il faut faire, si rien n'attend d'être dit", async () => {
    let d = dire(), sc = V.visiteMaison(d.dire), e = scene(sc); sc.reprendre!(); expect(d.dits).toEqual([V.VISITE.touche]); await attendre(5); e.$('[data-etage="0"]').click(); await attendre(30); expect(d.dits.length).toBe(3); sc.reprendre!(); expect(d.dits.slice(3)).toEqual([V.VISITE.encore]);
    // une phrase attend déjà (l'hôte la garde jusqu'à ce que la fenêtre se ferme) : elle suffit
    const dits: string[] = []; sc = V.visiteMaison((t) => { dits.push(t); return attendre(60); }); e = scene(sc); e.$('[data-etage="1"]').click(); sc.reprendre!(); expect(dits).toEqual(["3 et 2, ça fait 5."]);
    d = dire(); sc = V.cueillette(d.dire); e = scene(sc); e.$(".df-pomme").click(); await attendre(5); sc.reprendre!(); expect(d.dits).toEqual(["1 !", V.CUEILLETTE.touche]); for (const b of e.$$(".df-pomme")) b.click(); await attendre(5); const n = d.dits.length; sc.reprendre!(); expect(d.dits.length).toBe(n); expect(await jusqua(() => e.fini())).toBe(true); sc.reprendre!(); expect(d.dits.at(-1)).toBe(V.CUEILLETTE.fin);
  });
  test("le chapeau et la feuille se lèvent pour de vrai (la règle de style)", () => { for (const x of ["chapeau", "feuille"]) expect(A.DEFIS_CSS).toMatch(new RegExp(`\\.df-leve \\.df-${x}\\{transform:translate\\(`)); });
  test("les pommes pendent là où l'atelier les a prévues, dans le feuillage", async () => {
    const py = await Bun.file("scripts/illustration/defis.py").text(), l = Array.from(py.match(/^POMMES = \[(.*?)\]/m)![1].matchAll(/\((\d+), (\d+)\)/g)).map((m) => [Number(m[1]), Number(m[2])]); expect(V.POMMES.map((p) => [...p])).toEqual(l); expect(l.length).toBe(10);
    const [x0, y0, w] = ELEMENTS["defis/pommier"].boite; for (const [x, y] of l) { expect(x).toBeGreaterThan(x0 + 40); expect(x).toBeLessThan(x0 + w - 40); expect(y).toBeGreaterThan(y0 + 40); expect(y).toBeLessThan(400); }
    for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(80); // deux doigts ne se gênent pas
  });
  withDom("une pomme cueillie se voit dans le panier", async () => { const d = dire(), e = scene(V.cueillette(d.dire)); for (const b of e.$$(".df-pomme").slice(0, 3)) b.click(); await attendre(10); expect([e.$$(".df-recolte .df-objet").length, e.$$(".df-vient").length]).toEqual([3, 0]); });
  withDom("la cueillette : dix pommes, comptées une par une, même touchées très vite", async () => {
    const d = dire(), sc = V.cueillette(d.dire), e = scene(sc), l = e.$$(".df-pomme"); expect(l.length).toBe(10); expect(muettes(sc.texte)).toEqual([]);
    for (const b of l) { b.click(); b.click(); } expect(await jusqua(() => e.fini())).toBe(true); expect(e.$$(".df-recolte .df-objet").length).toBe(10); expect(d.dits).toEqual([...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${n} !`), V.CUEILLETTE.fin]); for (const t of d.dits) expect(muettes(t)).toEqual([]);
  });
  withDom("leurs quatre aides sont enregistrées ; à la quatrième, elles avancent d'elles-mêmes", async () => {
    for (const faire of [V.visiteMaison, V.cueillette]) { const d = dire(), sc = faire(d.dire); scene(sc); const html = sc.el.innerHTML; for (let k = 1; k <= 3; k++) expect(muettes(sc.indice(k) as string)).toEqual([]); sc.indice(4); expect([sc.nom, await jusqua(() => sc.el.innerHTML !== html && d.dits.length > 1)]).toEqual([sc.nom, true]); }
  });
  test("la visite vient avant la toute première maison, même après un chapeau, et plus ensuite ; la cueillette, à la fin", () => {
    if (!dom) return; const d = () => Promise.resolve(), objets: Record<string, number> = {}, c = { ...ctx(1), objets } as Ctx, avant = (v: object) => { const it = impose(v, 2, 1, c); defis.objets!(it).forEach((o, k) => { objets[o] = Object.keys(objets).length + k + 1; }); return defis.avant!(it, c, d)?.nom ?? null; };
    expect([avant({ kind: "plus" }), avant({ kind: "chapeau" }), avant({ kind: "maison" }), avant({ kind: "maison", n: 4 }), avant({ kind: "etage" })]).toEqual([null, null, "maison", null, null]); expect(defis.cloture!(c, d)!.nom).toBe("cueillette");
  });
  test("ce que montre chaque exercice : les fruits tournent, celui du modèle aussi", () => {
    expect([{ kind: "plus", objet: "poire" }, { kind: "autant", objet: "citron", modele: "fraise" }, { kind: "maison", objet: "orange" }, { kind: "chapeau", objet: "fraise" }, { kind: "etage" }, { kind: "histoire" }, { kind: "double" }, { kind: "moitie", objet: "bonbon" }].map((v) => defis.objets!(impose(v)))).toEqual([["poire"], ["fraise", "citron"], ["orange", "maison"], ["fraise"], [], [], [], ["bonbon"]]);
    // d'une question à l'autre, jamais le même fruit deux fois de suite
    const p = { vus: {} } as { vus: Record<string, Record<string, number>> }, m = memoireObjets(p, "defis"); let avant: string[] = []; for (let g = 1; g <= 200; g++) { const it = defis.generate(1, { ...ctx(g), objets: m.vus } as Ctx), ici = defis.objets!(it); expect(ici.filter((x) => avant.includes(x))).toEqual([]); m.montrer(ici); avant = ici; }
  });
});

// ---------- Avec le vrai hôte ----------
const { app, createProfile } = await import("../src/app");
const { activityScreen } = await import("../src/host");
const { defaultData, speech } = await import("../src/services");
/** Une partie d'un seul défi, dans l'écran d'exercice de l'appli ; `dits` : tout ce que Basile dit, dans l'ordre. */
async function enPartie(v: object, jouer: (e: { dits: string[]; item: Item; $: (s: string) => HTMLElement; t: (id: string | number) => HTMLElement; plume: () => Promise<void>; calme: () => Promise<void> }) => Promise<void>, scenes = false) {
  const avant = { say: speech.say, stop: speech.stop }, dits: string[] = []; let item!: Item;
  localStorage.clear(); app.data = defaultData();
  const p = createProfile({ name: "Nina", ageMonths: 50, color: "#FFC145", readingK: 0, countTo: 5, flags: 0 }) as any;
  for (const x of Object.keys(EXPERT)) p.skills[x] = { theta: 0.5, n: 10, firstSeen: 1, lastSeen: 2, forms: ["image"], streak: 1, nextReview: 9e12, delayedSuccess: false };
  p.stairs.defis = { level: 6, up: 0, down: 0 }; app.data.profiles = [p]; app.data.activeId = p.id; app.startSession();
  (speech as { say: unknown }).say = async (t: string) => { if (t) dits.push(t); }; (speech as { stop: unknown }).stop = () => {};
  (globalThis as any).__archipelTest = { graine: 7, defis: [v], exercices: 1, scenes, onItem: (it: Item) => { item = it; } };
  const { el, cleanup } = activityScreen(defis as never, () => {}); document.body.replaceChildren(el);
  const $ = (q: string) => el.querySelector<HTMLElement>(q)!, calme = async () => { for (let n = -1; n !== dits.length;) { n = dits.length; await attendre(520); } };
  try { expect(await jusqua(() => (scenes ? !!$(".scene-partie") : !!item && !!$(".stage").children.length))).toBe(true); await calme(); await jouer({ dits, item, $, t: (id) => $(`.stage [data-t="${id}"]`), calme, plume: async () => { $('[aria-label="Demander un indice à Plume"]').click(); await calme(); } }); }
  finally { cleanup(); delete (globalThis as any).__archipelTest; (speech as { say: unknown }).say = avant.say; (speech as { stop: unknown }).stop = avant.stop; app.session = null; document.body.replaceChildren(); }
}
describe("avec le vrai hôte : une erreur, une autre, puis l'aide à sa suite", () => {
  /** Trois réponses à côté : ce que Basile dit à chacune (l'aide commence par redire l'erreur). */
  const trois = (nom: string, v: object, faux: (string | number)[], attendu: string[]) => withDom(nom, () => enPartie(v, async ({ dits, t, calme }) => {
    for (let k = 0; k < 3; k++) { const n = dits.length; t(faux[k % faux.length]).click(); await attendre(20); expect([k + 1, dits[n]]).toEqual([k + 1, attendu[k]]); expect(muettes(dits[n])).toEqual([]); await calme(); }
  }));
  const BLEU = "Dans le panier bleu, il y en a 2.", ORANGE = "Dans le panier orange, il y en a 5.", BRILLE = "Le bon nombre, c'est celui qui brille.";
  trois("le plus : après le panier touché, l'autre se compte à son tour", { kind: "plus", paniers: [2, 5] }, [0], [`${BLEU} Compte aussi dans l'autre panier.`, `${BLEU} ${ORANGE}`, `${BLEU} Le bon panier, c'est celui qui brille.`]);
  trois("le moins : le panier orange d'abord", { kind: "plus", paniers: [2, 5], cherche: "moins" }, [1], [`${ORANGE} Compte aussi dans l'autre panier.`, `${ORANGE} ${BLEU}`, `${ORANGE} Le bon panier, c'est celui qui brille.`]);
  trois("le chapeau", { kind: "chapeau", n: 5, vus: 3, choix: [2, 3, 5] }, [3, 5], ["3 et 3, ça fait 6. Il en faut 5. Cherche encore.", "3 et 5, ça fait 8. Il en faut 5. Tu en vois 3. Continue de compter, jusqu'à 5.", `3 et 3, ça fait 6. Il en faut 5. ${BRILLE}`]);
  trois("l'étage", { kind: "etage", n: 8, vus: 5, choix: [8, 3, 5] }, [5, 8], ["5 et 5, ça fait 10. Il en faut 8. Cherche encore.", "5 et 8, ça fait 13. Il en faut 8. Il y a déjà 5. Continue de compter, jusqu'à 8.", `5 et 5, ça fait 10. Il en faut 8. ${BRILLE}`]);
  trois("une histoire où il en part", { kind: "histoire", histoire: "donner", a: 5, b: 2, choix: [5, 4, 3] }, [5, 4], ["5, c'est au début de l'histoire. Et après ? Cherche encore.", "Il y en a moins que ça. Compte seulement les pommes qui restent.", `5, c'est au début de l'histoire. Et après ? ${BRILLE}`]);
  trois("des paquets", { kind: "histoire", histoire: "paniers", a: 2, b: 3, choix: [3, 5, 6] }, [5, 3], ["Il y en a plus que ça. Cherche encore.", "Ça, c'est dans un seul panier. Et en tout ? Compte les pommes, un panier après l'autre.", `Il y en a plus que ça. ${BRILLE}`]);
  trois("deux amis apportent des gâteaux", { kind: "histoire", histoire: "apporter", a: 4, b: 1, choix: [5, 4, 6] }, [4, 6], ["Ça, ce sont les gâteaux de Mona. Et celui de Kiki ? Cherche encore.", "Il y en a moins que ça. Compte tous les gâteaux : d'abord chez Mona, puis chez Kiki.", `Ça, ce sont les gâteaux de Mona. Et celui de Kiki ? ${BRILLE}`]);
  trois("un partage", { kind: "histoire", histoire: "partager", a: 6, b: 2, choix: [6, 4, 3] }, [6, 4], ["Ça, c'est pour tout le monde. Et pour Mona ? Cherche encore.", "Mona en aura moins que ça. Un pour chacun, puis encore un pour chacun.", `Ça, c'est pour tout le monde. Et pour Mona ? ${BRILLE}`]);
  trois("sous la nappe : les doigts", { kind: "histoire", histoire: "croquer", a: 5, b: 2, choix: [2, 3, 4], objets: false }, [2, 4], ["Ça, c'est le nombre de biscuits que Kiki croque. Cherche encore.", "Il y en a moins que ça. Lève 5 doigts, baisse 2 doigts, et compte ceux qui restent.", `Ça, c'est le nombre de biscuits que Kiki croque. ${BRILLE}`]);
  trois("un double", { kind: "double", n: 3, choix: [7, 6, 3] }, [3, 7], ["Ça, c'est d'un seul côté. De l'autre côté, il y en a autant. Cherche encore.", "Il y en a moins que ça. Ça fait 3, et encore 3.", `Ça, c'est d'un seul côté. De l'autre côté, il y en a autant. ${BRILLE}`]);
  trois("une moitié", { kind: "moitie", n: 6, choix: [3, 4, 6] }, [6, 4], ["Ça, ce sont tous les biscuits. Mona n'en a que la moitié. Cherche encore.", "4 et 4, ça fait 8. Il en faut 6. Un pour Basile, un pour Mona, et on recommence.", `Ça, ce sont tous les biscuits. Mona n'en a que la moitié. ${BRILLE}`]);
  withDom("autant : pas assez, trop, puis l'aide fait un pas", () => enPartie({ kind: "autant", n: 3 }, async ({ dits, $, calme }) => {
    const plus = $(".df-reserve"), coche = $(".df-coche"), dire = async () => { const n = dits.length; coche.click(); await attendre(20); const t = dits[n]; expect(muettes(t)).toEqual([]); await calme(); return t; };
    plus.click(); expect(await dire()).toBe("Il n'y a pas encore assez de poires. Une poire pour chaque pomme."); for (let k = 0; k < 4; k++) plus.click(); expect(await dire()).toBe("Il y a trop de poires. Compte les pommes."); expect(await dire()).toBe("Il y a trop de poires. Une poire de moins."); expect($(".df-rayon").querySelectorAll(".df-objet").length).toBe(4);
  }));
  withDom("la visite de la maison : « Revenir à la carte ? », puis « Non, je reste », et Basile continue ; puis l'exercice", () => enPartie({ kind: "maison", n: 5 }, async ({ dits, $, calme }) => {
    const carte = () => $('[aria-label="Retour à la carte"]').click(), rester = () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Non, je reste")!.click(), ouvrir = (k: number) => $(`[data-etage="${k}"]`).click();
    expect(dits).toEqual([V.VISITE.texte]); ouvrir(0); carte(); await calme(); expect(dits).not.toContain(V.VISITE.encore);
    let n = dits.length; rester(); await calme(); expect(dits.slice(n)).toEqual([V.VISITE.encore]); ouvrir(1); await calme(); expect(dits.slice(n + 1)).toEqual(["3 et 2, ça fait 5.", V.VISITE.encore]);
    // la fenêtre coupe le dernier étage : la visite finit quand même
    n = dits.length; ouvrir(2); carte(); await calme(); expect(dits.slice(n)).not.toContain(V.VISITE.fin); n = dits.length; rester(); await calme(); expect(dits.slice(n)).toEqual([V.VISITE.fin, "Voici la maison du 5. Range les 5 pommes dans les deux paniers."]);
  }, true));
  withDom("l'histoire se redit après une aide demandée : l'enfant la raconte avec ses doigts", () => enPartie({ kind: "histoire", histoire: "cueillir", a: 3, b: 2 }, async ({ dits, plume }) => {
    const l = ["Basile a 3 pommes.", "Il en cueille encore 2.", "Combien de pommes a-t-il maintenant ?"]; expect(dits.slice(-3)).toEqual(l); const n = dits.length; await plume(); expect(dits.slice(n)).toEqual(["Raconte l'histoire avec tes doigts.", ...l]);
  }));
  withDom("la maison : quatre aides, et la dernière range en le disant", () => enPartie({ kind: "maison", n: 4 }, async ({ dits, plume }) => {
    const n = dits.length; for (let k = 0; k < 3; k++) await plume(); expect(dits.slice(n)).toEqual([ph.quelques, ph.plusieurs, "Essaie avec une seule dans le panier bleu, et le reste dans l'autre."]); await plume(); await jusqua(() => dits.some((t) => /^1 et 3/.test(t))); expect(dits.slice(n + 3)).toEqual(["Regarde : une seule dans le panier bleu, et le reste dans l'autre.", "1 et 3, ça fait 4. Trouve une autre façon."]);
  }));
});

describe("la gommette, les images et la voix", () => {
  test("une gommette par sorte, avec sa raison dite ; toutes les images de l'atelier servent", async () => {
    const refs = new Set<string>(); for (const v of TOUTES) { const s = defis.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: impose(v, 6), learned: [] }, ctx(1)); refs.add(s.ref!); expect(s.kind).toBe("defi"); expect(muettes(s.reason)).toEqual([]); expect((s.svg.match(/<image /g) ?? []).length).toBeGreaterThanOrEqual(1); expect(s.svg).toBe(A.defiStickerSVG(s.ref)); } expect(refs.size).toBe(5);
    const pour = (v: object) => defis.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: impose(v, 6), learned: [] }, ctx(1)).reason; expect(["plus", "autant", "maison", "chapeau", "etage", "histoire", "double", "moitie"].map((kind) => pour({ kind }).match(/comparé|maison que tu as remplie|sous le chapeau|histoires|doubles et les moitiés/)?.[0])).toEqual(["comparé", "comparé", "maison que tu as remplie", "sous le chapeau", "maison que tu as remplie", "histoires", "doubles et les moitiés", "doubles et les moitiés"]); expect(new Set([...refs].map((r) => A.defiStickerSVG(r))).size).toBe(5);
    const faites = Object.keys(ELEMENTS).filter((k) => k.startsWith("defis/")), src = (await Promise.all(["src/activities/defis.ts", "src/activities/defis_scene.ts"].map((f) => Bun.file(f).text()))).join("\n"); expect(faites.length).toBeGreaterThan(5); expect(faites.filter((k) => !["defis/panier-bleu", "defis/panier-orange"].includes(k) && !src.includes(k))).toEqual([]);
  });
  test("les phrases n'ont pas de trou, et chacune finit bien", () => { for (const { text } of voiceLines()) { expect(text).not.toMatch(/undefined|null|NaN|\s{2}| ,/); expect(text).toMatch(/[.!?]$/); expect(text[0]).toBe(text[0].toUpperCase()); expect(text).not.toMatch(/\bde (orange|un )|\b1 (pomme|poire|orange|citron|fraise|biscuit|bonbon|gâteau|grenouille)/); } });
  test("l'astuce pour le parent existe pour chaque sorte", () => { for (const v of TOUTES) expect(defis.tip(impose(v, 6)).length).toBeGreaterThan(20); });
});
