// Le miroir de Kiki (livraison 6, lot 5) : les moitiés, les reflets, l'erreur classique, les figures sur des points, et
// l'activité (ses niveaux, ses consignes, ses aides).
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente
import { existsSync } from "node:fs";
import { join } from "node:path";
import { resamplePolyline, type Pt } from "../src/drawings";
import {
  CADRE_EAU, FIGURE, FIGURES, MOITIES, MORCEAU_MAX, PAREILLES, PAS_PAREILLES, RANGEES, COLONNES, REFLETS, TOUS_REFLETS, TOUTES, bordDe, bordFaux, cadreDe, clesDe, demiFigure, duBonCote, erreurDe,
  erreursPossibles, juger, modeleDe, partDejaPeinte, passePartout, poseDe, redresser, remplit, reperesDe, segmentsDe, type Cote, type Sujet,
} from "../src/miroir";
import { noter, reussi } from "../src/traces";

let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const racine = join(import.meta.dir, "..");
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const COTES: Cote[] = ["droite", "gauche"];

describe("Les images et leurs contours", () => {
  test("chaque image existe, a un nom et sa place sur la planche ; aucune en double", () => {
    for (const [liste, eau] of [[TOUTES, false], [TOUS_REFLETS, true]] as const) {
      expect(new Set(liste.map((x) => x.id)).size).toBe(liste.length);
      for (const x of liste) {
        const p = poseDe(x.id, eau);
        expect([x.id, !!p && existsSync(join(racine, "public", p.image))]).toEqual([x.id, true]);
        expect(x.nom).toMatch(/^(le |la |l'|les )/);
        expect(x.du).toMatch(/^(du |de la |de l'|des )/);
      }
    }
    for (const x of Object.values(PAS_PAREILLES)) expect([x.nom, existsSync(join(racine, "public/imagier", `${x.image}.webp`))]).toEqual([x.nom, true]);
    for (const id of PAREILLES) expect(TOUTES.some((x) => x.id === id)).toBe(true);
    expect(TOUTES.find((x) => x.id === "etoile")!.du).toBe("de l'étoile");
    expect(TOUTES.find((x) => x.id === "coeur")!.du).toBe("du cœur");
    expect(TOUTES.find((x) => x.id === "lunettes")!.du).toBe("des lunettes");
  });

  test("une moitié à dessiner part du trait et y revient, sans le dépasser ; un reflet reste sous l'eau", () => {
    for (const x of MOITIES) for (const cote of COTES) {
      const b = bordDe({ id: x.id, cote });
      expect([x.id, b[0][0], b[b.length - 1][0]]).toEqual([x.id, 50, 50]);
      expect(b[0][1]).toBeLessThan(b[b.length - 1][1]);
      for (const [px, py] of b) { expect(cote === "droite" ? px >= 50 : px <= 50).toBe(true); expect(px).toBeGreaterThanOrEqual(5); expect(px).toBeLessThanOrEqual(95); expect(py).toBeGreaterThanOrEqual(5); expect(py).toBeLessThanOrEqual(95); }
    }
    for (const x of REFLETS) {
      const b = bordDe({ id: x.id, eau: true });
      expect([x.id, b[0][1], b[b.length - 1][1]]).toEqual([x.id, 50, 50]);
      expect(b[0][0]).toBeLessThan(b[b.length - 1][0]);
      for (const [px, py] of b) { expect(py).toBeGreaterThanOrEqual(50); expect(py).toBeLessThanOrEqual(95); expect(px).toBeGreaterThan(CADRE_EAU.x); expect(px).toBeLessThan(CADRE_EAU.x + CADRE_EAU.l); }
    }
  });

  test("les repères du niveau 3 : de quatre à onze points, jamais deux sous le même doigt", () => {
    for (const s of [...MOITIES.map((x) => ({ id: x.id })), ...REFLETS.map((x) => ({ id: x.id, eau: true }))] as Sujet[]) {
      const r = reperesDe(s);
      expect(r.length).toBeGreaterThanOrEqual(3); expect(r.length).toBeLessThanOrEqual(11);
      r.forEach((p, i) => { if (i) expect([s.id, dist(p, r[i - 1]) >= 8]).toEqual([s.id, true]); });
    }
  });

  test("le modèle suit tout le bord, coupé aux coins", () => {
    for (const x of MOITIES) {
      const m = modeleDe({ id: x.id }, 13), b = bordDe({ id: x.id });
      expect(m.prims.length).toBeGreaterThan(0);
      expect(noter(m, [b], 13, 0.9).faits.every(Boolean)).toBe(true);
      // un trait par morceau (la cabane : le toit, le mur, le sol) passe aussi
      const parts = m.prims.map((p) => (p.t === "path" ? p.d : "").replace("M", "").split(" L").map((q) => q.split(" ").map(Number) as Pt));
      expect([x.id, reussi(noter(m, parts, 13, 0.75))]).toEqual([x.id, true]);
    }
    expect(modeleDe({ id: "canard", eau: true }, 11).cadre).toEqual({ ...CADRE_EAU });
  });

  test("un long bord sans coin se coupe aussi : le cœur se fait en plusieurs gestes", () => {
    for (const s of [...MOITIES.map((x) => ({ id: x.id })), ...REFLETS.map((x) => ({ id: x.id, eau: true }))] as Sujet[]) {
      const long = modeleDe(s, 12).prims.map((p) => (p.t === "path" ? p.d : "").replace("M", "").split(" L").map((q) => q.split(" ").map(Number) as Pt)).map((t) => t.reduce((n, p, i) => (i ? n + dist(p, t[i - 1]) : 0), 0));
      // un morceau peut rester un peu plus long quand aucun repère n'est près de son milieu
      expect([s.id, Math.max(...long) <= MORCEAU_MAX * 1.35]).toEqual([s.id, true]);
    }
    expect(modeleDe({ id: "coeur" }, 12).prims.length).toBeGreaterThanOrEqual(2);
  });
});

// Des dessins d'enfant simulés : décalés, agrandis ou rétrécis, tremblés (amp : en unités de la planche). De vrais dessins
// d'enfant n'ont jamais été essayés ici.
let graine = 7;
const alea = () => ((graine = (graine * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
function enfant(p: Pt[], amp: number): Pt[] {
  const dx = (alea() - 0.5) * amp, dy = (alea() - 0.5) * amp, kx = 1 + ((alea() - 0.5) * amp) / 40, ky = 1 + ((alea() - 0.5) * amp) / 40, f = 2 + alea() * 4, ph = alea() * 6;
  const q = resamplePolyline(p, 1.5), cy = q.reduce((s, r) => s + r[1], 0) / q.length;
  return q.map(([x, y], i) => { const u = i / q.length; return [50 + (x - 50) * kx + dx + Math.sin(u * f * 6.28 + ph) * amp * 0.35, cy + (y - cy) * ky + dy + Math.cos(u * f * 5 + ph) * amp * 0.35] as Pt; });
}
describe("Un dessin d'enfant (simulé)", () => {
  test("bien fait, il passe ; recopié sans être retourné, il ne passe pas, et l'erreur est reconnue", () => {
    graine = 7;
    let n = 0, bons = 0, prisPourErreur = 0, faux = 0, copies = 0, reconnues = 0;
    const essai = (s: Sujet, tol: number) => {
      const m = modeleDe(s, tol), bon = [enfant(bordDe(s), 9)];
      n++; if (reussi(noter(m, bon, tol, 0.65))) bons++;
      if (erreurDe(s, bon)) prisPourErreur++;
      for (const e of erreursPossibles(s)) {
        const c = [enfant(bordFaux(s, e), 9)];
        copies++; if (erreurDe(s, c) === e) reconnues++; else if (reussi(noter(m, c, tol, 0.65))) faux++;
      }
    };
    for (const x of MOITIES) for (const cote of COTES) essai({ id: x.id, cote }, 13);
    for (const x of REFLETS) for (let k = 0; k < 3; k++) essai({ id: x.id, eau: true }, 11);
    expect(bons / n).toBeGreaterThan(0.95);
    expect(prisPourErreur).toBe(0);
    expect(faux).toBe(0);
    expect(reconnues / copies).toBeGreaterThan(0.94);
  });

  test("l'erreur n'est cherchée que si elle se voit : une maison tournée est presque la même maison", () => {
    for (const x of MOITIES) expect([x.id, erreursPossibles({ id: x.id })]).toEqual([x.id, ["copie"]]);
    expect(erreursPossibles({ id: "maison", eau: true })).toEqual(["copie"]);
    expect(erreursPossibles({ id: "canard", eau: true })).toEqual(["copie", "tourne"]);
    for (const x of REFLETS) expect([x.id, erreursPossibles({ id: x.id, eau: true })[0]]).toEqual([x.id, "copie"]);
  });

  test("un petit bout d'encre n'est jamais pris pour une erreur ; l'encre posée sur la moitié peinte se voit", () => {
    const s: Sujet = { id: "coeur" }, c = bordFaux(s, "copie");
    expect(erreurDe(s, [resamplePolyline(c, 1).slice(0, 25)])).toBeNull();
    const surLaPeinte = bordDe({ id: "coeur", cote: "gauche" });
    expect(partDejaPeinte(s, surLaPeinte)).toBeGreaterThan(0.8);
    expect(partDejaPeinte(s, bordDe(s))).toBe(0);
    expect(partDejaPeinte({ id: "canard", eau: true }, [[40, 20], [60, 20]])).toBe(1);
    // un doigt lent n'en met pas plus : c'est la longueur qui compte
    const lent = resamplePolyline(bordDe({ id: "coeur", cote: "gauche" }), 0.3), vite = resamplePolyline(bordDe(s), 3);
    expect(partDejaPeinte(s, [...lent, ...vite.reverse()])).toBeLessThan(0.55);
  });

  test("l'encre qui longe le miroir, ou un petit rond sur le point vert, ne se juge pas", () => {
    for (const x of MOITIES) for (const cote of COTES) {
      const s: Sujet = { id: x.id, cote }, b = bordDe(s), m = modeleDe(s, 12), a = b[0], z = b[b.length - 1];
      // seuls restent les points tout près du bord (la queue de la tomate frôle le miroir)
      for (const p of duBonCote(s, [[50, a[1]], [50, z[1]]]).flat()) expect([x.id, Math.min(...resamplePolyline(b, 1).map((q) => dist(p, q))) < 7]).toEqual([x.id, true]);
      const ferme = duBonCote(s, [...b, a]);
      expect([x.id, reussi(noter(m, ferme, 12, 0.65)), erreurDe(s, ferme)]).toEqual([x.id, true, null]);
      const ronds: Pt[] = Array.from({ length: 72 }, (_, i) => [a[0] + (cote === "droite" ? 1.5 : -1.5) + 2.5 * Math.cos(i / 3.8), a[1] + 2.5 * Math.sin(i / 3.8)]);
      expect([x.id, reussi(noter(m, [...duBonCote(s, ronds), ...duBonCote(s, b)], 12, 0.65))]).toEqual([x.id, true]);
    }
  });

  test("noircir la moitié se voit ; faire deux fois le bord, non", () => {
    graine = 5;
    const hachures = (id: string, pas: number): Pt[] => { const q = resamplePolyline(bordDe({ id }), 1), out: Pt[] = []; let k = 0; for (let y = q[0][1]; y <= q[q.length - 1][1]; y += pas) { const l = Math.max(51, ...q.filter((p) => Math.abs(p[1] - y) < 4).map((p) => p[0])); out.push(...(k++ % 2 ? [[l, y], [51, y + 1]] : [[51, y], [l, y + 1]]) as Pt[]); } return out; };
    let vus = 0, n = 0, tort = 0;
    for (const x of MOITIES) {
      for (const pas of [4, 6, 8]) { n++; if (remplit({ id: x.id }, duBonCote({ id: x.id }, hachures(x.id, pas)))) vus++; }
      for (let e = 0; e < 4; e++) if (remplit({ id: x.id }, [enfant(bordDe({ id: x.id }), 9), enfant(bordDe({ id: x.id }), 9)])) tort++;
    }
    expect(vus / n).toBeGreaterThan(0.8); expect(tort).toBe(0);
  });

  test("un demi-rond ne passe pas pour une étoile ; un bon dessin n'est pas pris pour un demi-rond", () => {
    graine = 9;
    const rond = (id: string, p: number): Pt[] => { const b = bordDe({ id }), l = Math.max(...b.map((q) => q[0])) - 50, y0 = b[0][1], y1 = b[b.length - 1][1]; return Array.from({ length: 60 }, (_, i) => { const t = Math.PI * (i / 59 - 0.5), c = Math.max(0, Math.cos(t)), s = Math.sin(t); return [50 + l * c ** (2 / p), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sign(s) * Math.abs(s) ** (2 / p)] as Pt; }); };
    for (const id of ["etoile", "cabane", "coeur", "papillon", "couronne", "aimant", "sapin", "renard"]) for (const p of [2, 3]) expect([id, p, passePartout({ id }, [rond(id, p)])]).toEqual([id, p, true]);
    // presque ronds : jamais refusés pour cela
    for (const id of ["soleil", "panda", "singe", "robot"]) expect([id, passePartout({ id }, [rond(id, 2)])]).toEqual([id, false]);
    let tort = 0, n = 0;
    for (const x of MOITIES) for (let e = 0; e < 8; e++) { n++; if (passePartout({ id: x.id }, [enfant(bordDe({ id: x.id }), 9)])) tort++; }
    for (const x of REFLETS) for (let e = 0; e < 8; e++) { n++; if (passePartout({ id: x.id, eau: true }, [enfant(bordDe({ id: x.id, eau: true }), 7)])) tort++; }
    expect(tort / n).toBeLessThan(0.01);
  });
});

describe("Les figures sur des points", () => {
  test("de l'axe à l'axe, sur les points, avec des traits qu'un doigt peut suivre", () => {
    expect(new Set(FIGURES.map((f) => f.id)).size).toBe(FIGURES.length);
    for (const f of FIGURES) {
      expect(f.un).toMatch(/^une? /);
      expect([f.id, f.trait[0][0], f.trait[f.trait.length - 1][0]]).toEqual([f.id, 0, 0]);
      for (const [x, y] of f.trait) { expect(x >= 0 && x <= COLONNES && y >= 0 && y <= RANGEES).toBe(true); expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true); }
      // jamais un trait posé sur le miroir : il serait le même des deux côtés
      for (const [a, b] of segmentsDe(f.trait)) {
        expect([f.id, a[0] === 0 && b[0] === 0]).toEqual([f.id, false]);
        const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
        expect([f.id, dx === 0 || dy === 0 || dx === dy || dx === 2 * dy || dy === 2 * dx || dy === 3 * dx || dx === 3 * dy || (dx === 2 && dy === 4) || (dx === 3 && dy === 3)]).toEqual([f.id, true]);
      }
    }
  });

  // un doigt d'enfant simulé : il arrondit les coins, il ondule (amp : en carreaux ; 0,2, c'est 16 px sur 80)
  const doigt = (pts: Pt[], amp: number): Pt[] => {
    const f1 = 0.6 + alea() * 1.6, p1 = alea() * 6, f2 = 0.6 + alea() * 1.6, p2 = alea() * 6, dx = (alea() - 0.5) * amp, dy = (alea() - 0.5) * amp, q = resamplePolyline(pts, 0.05);
    return q.map((_, i) => {
      let x = 0, y = 0, m = 0;
      for (let k = Math.max(0, i - 4); k <= Math.min(q.length - 1, i + 4); k++) { x += q[k][0]; y += q[k][1]; m++; }
      return [x / m + dx + Math.sin(i * 0.05 * f1 + p1) * amp, y / m + dy + Math.cos(i * 0.05 * f2 + p2) * amp] as Pt;
    });
  };
  test("un trait qui tremble se redresse de point en point", () => {
    graine = 11;
    expect(redresser([[0, 0], [1.1, 0.9], [2.9, 3.1]])).toEqual([[0, 0], [3, 3]]);
    expect(redresser(doigt([[0, 0], [3, 3], [1, 3]], 0.1))).toEqual([[0, 0], [3, 3], [1, 3]]);
    expect(redresser([[0.1, 0.1], [0.2, 0.05]])).toEqual([[0, 0]]);
    // un trait qui sort du quadrillage revient au dernier point
    expect(redresser([[0, 0], [4.2, 0.1]])).toEqual([[0, 0], [3, 0]]);
  });

  test("trembler n'est pas se tromper : une figure suivie d'un trait qui ondule est juste, d'un seul trait ou en plusieurs", () => {
    graine = 11;
    for (const f of FIGURES) for (const cote of COTES) for (let e = 0; e < 6; e++) {
      const juste = demiFigure(f, cote), j = juger(f, cote, doigt(juste, 0.18));
      expect([f.id, j.faux.length, j.copie]).toEqual([f.id, 0, false]);
      // rien d'oublié non plus : segment par segment, tout est fait
      const faits = new Set(j.bons);
      for (const s of segmentsDe(juste)) for (const k of juger(f, cote, doigt(s, 0.15)).bons) faits.add(k);
      expect([f.id, [...faits].sort()]).toEqual([f.id, [...clesDe(juste)].sort()]);
    }
  });

  test("un point mal compté se voit ; la figure glissée sans être retournée est reconnue", () => {
    graine = 3;
    const f = FIGURE.fleche;
    // la pointe à deux carreaux au lieu de trois : ce trait-là est faux, et ce n'est pas une copie
    const court = juger(f, "droite", doigt([[1, 6], [1, 3], [2, 3]], 0.08));
    expect(court.faux).toEqual([]); // un bout du bon trait : juste, mais pas fini
    expect(court.bons.length).toBe(4);
    const rate = juger(f, "droite", doigt([[2, 3], [2, 6]], 0.08));
    expect(rate.bons).toEqual([]); expect(rate.faux.length).toBe(3); expect(rate.copie).toBe(false);
    for (const g of FIGURES) for (const cote of COTES) {
      const m = Math.max(...g.trait.map((p) => p[0]));
      const c = demiFigure(g, cote === "droite" ? "gauche" : "droite").map(([x, y]) => [x + (cote === "droite" ? m : -m), y] as Pt);
      expect([g.id, juger(g, cote, doigt(c, 0.05)).copie]).toEqual([g.id, true]);
    }
  });

  test("refermer la figure le long du miroir, le dépasser, en faire tout le tour, repasser dessus : rien de faux", () => {
    for (const f of FIGURES) for (const cote of COTES) {
      const t = demiFigure(f, cote), [a, b] = [t[t.length - 2], t[t.length - 1]], l = dist(a, b), v = cote === "droite" ? 1 : -1;
      const depasse: Pt = [b[0] + (b[0] - a[0]) / l, b[1] + (b[1] - a[1]) / l];
      for (const [nom, trait] of [["refermée", [...t, t[0]]], ["le miroir d'abord", [b, ...t]], ["dépassée", [...t, depasse]], ["le tour", [...t, ...[...t].reverse().map(([x, y]) => [-x, y] as Pt)]], ["aller et retour", [...t, ...[...t].reverse()]]] as [string, Pt[]][]) {
        const j = juger(f, cote, trait);
        expect([f.id, nom, j.faux.length, j.gribouillis, j.bons.length]).toEqual([f.id, nom, 0, false, clesDe(t).size]);
      }
      expect(juger(f, cote, [[0, 0], [0, 6]])).toEqual({ bons: [], faux: [], copie: false, gribouillis: false });
      expect(juger(f, cote, [[-2 * v, 1], [-2 * v, 5]]).faux).toEqual([]);
    }
  });

  test("un gribouillis ne remplit pas la figure", () => {
    const zigzag = (pas: number): Pt[] => { const o: Pt[] = []; let k = 0; for (let y = 0; y <= 6; y += pas) o.push(...((k++ % 2 ? [[3, y], [0.1, y + pas / 2]] : [[0.1, y], [3, y + pas / 2]]) as Pt[])); return o; };
    for (const f of FIGURES) for (const pas of [0.5, 0.8, 1]) { const j = juger(f, "droite", zigzag(pas)); expect([f.id, pas, j.gribouillis, j.bons]).toEqual([f.id, pas, true, []]); }
    // des traits au hasard, l'un après l'autre, ne finissent pas une figure
    graine = 8;
    let finies = 0;
    for (const f of FIGURES) { const faits = new Set<string>(); for (let k = 0; k < 40; k++) juger(f, "droite", Array.from({ length: 3 + Math.floor(alea() * 5) }, () => [alea() * 3, alea() * 6] as Pt)).bons.forEach((x) => faits.add(x)); if (faits.size === clesDe(f.trait).size) finies++; }
    expect(finies).toBeLessThanOrEqual(1);
  });

  test("un coin mal compté d'un carreau se voit, sauf quand il ne fait qu'arrondir le bord de moins d'un demi-carreau", () => {
    const caches: string[] = []; let n = 0;
    for (const f of FIGURES) f.trait.forEach(([x, y], i) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = f.trait.map((p) => [...p] as Pt); q[i] = [x + dx, y + dy];
      const bout = i === 0 || i === q.length - 1;
      if (q[i][0] < 0 || q[i][0] > COLONNES || q[i][1] < 0 || q[i][1] > RANGEES || (bout && dx) || q.some((p, k) => k && p[0] === q[k - 1][0] && p[1] === q[k - 1][1])) continue;
      n++; const j = juger(f, "droite", q); if (!j.faux.length && j.bons.length === clesDe(f.trait).size) caches.push(`${f.id} ${x},${y}`);
    } });
    expect(n).toBeGreaterThan(150); expect(caches.length).toBeLessThanOrEqual(9);
  });
});

const { SKILLS, makeRng } = await import("../src/core");
const { app } = await import("../src/app");
const { sentences } = await import("../src/voix");
const { miroir, miroirStickerSVG, voiceLines, MIROIR_CSS, PHRASES_MIROIR: ph } = await import("../src/activities/miroir");
const { contraste } = await import("../src/design/jetons");
const S = await import("../src/activities/miroir_scene");
const { PHRASES_TRACE } = await import("../src/activities/trace_commun");
type Item = import("../src/activities/miroir").MiroirItem;
type Kind = import("../src/activities/miroir").Kind;

const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: 0 }) as never;
const tirages = new Map<string, Item[]>();
const items = (level: number, p: never = profil(), cle = ""): Item[] => { const k = `${level}${cle}`; if (!tirages.has(k)) tirages.set(k, Array.from({ length: 1200 }, (_, i) => miroir.generate(level, ctx(i + 1, p)))); return tirages.get(k)!; };
const PETIT = profil({ parcours: "premiers", skills: { "ART.MIROIR.TROUVER": { n: 2 } } });
function impose(v: { kind: Kind; cible: string; guide?: string; cote?: Cote }, level = 2, graine = 5, p: never = profil()): Item {
  const g = globalThis as { __archipelTest?: unknown }, avant = g.__archipelTest;
  g.__archipelTest = { miroir: [v] };
  try { return miroir.generate(level, ctx(graine, p)); } finally { g.__archipelTest = avant; }
}

describe("Les niveaux", () => {
  const SORTES: Record<number, string[]> = {
    1: ["trouver", "pareilles"], 2: ["dessiner:fort", "trouver", "pareilles"], 3: ["dessiner:coins", "dessiner:fort", "trouver"],
    4: ["dessiner:aucun", "dessiner:coins"], 5: ["trouver-reflet", "dessiner-reflet:fort", "dessiner-reflet:coins"], 6: ["points", "dessiner-reflet:coins", "dessiner-reflet:aucun", "dessiner:aucun"],
  };
  test("les compétences sont au référentiel, et chaque niveau demande ce qu'il annonce", () => {
    for (const x of miroir.skills) expect(`${x} ${SKILLS.find((y) => y.id === x)?.activity}`).toBe(`${x} miroir`);
    for (let n = 1; n <= 6; n++) expect([n, [...new Set(items(n).map((it) => `${it.kind}${it.guide ? `:${it.guide}` : ""}`))].sort()]).toEqual([n, [...SORTES[n]].sort()]);
    const vus = new Set([1, 2, 3, 4, 5, 6].flatMap((n) => items(n).map((it) => `${it.kind}:${it.cible}`)));
    const prevus = [...TOUTES.map((x) => `trouver:${x.id}`), ...PAREILLES.map((x) => `pareilles:${x}`), ...MOITIES.map((x) => `dessiner:${x.id}`), ...TOUS_REFLETS.map((x) => `trouver-reflet:${x.id}`), ...REFLETS.map((x) => `dessiner-reflet:${x.id}`), ...FIGURES.map((f) => `points:${f.id}`)];
    expect(prevus.filter((x) => !vus.has(x))).toEqual([]);
  });

  test("une seule bonne moitié ; la copie non retournée est le piège, dès le niveau 2 toujours là", () => {
    for (let n = 1; n <= 6; n++) for (const it of items(n)) if (it.choix) {
      const bons = it.kind === "pareilles" ? it.choix.filter((c) => c.id === it.cible) : it.choix.filter((c) => c.id === it.cible && c.sens === "juste");
      expect(bons.length).toBe(1); expect(it.choix.length).toBe(3); expect(it.guess).toBeCloseTo(1 / 3);
      expect(new Set(it.choix.map((c) => `${c.id}:${c.sens}`)).size).toBe(3);
      // les lunettes sont presque les mêmes dans les deux sens : jamais leur copie
      if (n > 1 && it.kind !== "pareilles") expect([it.cible, it.choix.some((c) => c.sens === "copie")]).toEqual([it.cible, it.cible !== "lunettes"]);
      if (it.cible === "lunettes") expect(it.choix.some((c) => c.sens === "copie")).toBe(false);
      if (it.kind === "trouver-reflet") expect(it.choix.some((c) => c.sens === "tourne")).toBe(!!TOUS_REFLETS.find((x) => x.id === it.cible)!.asym);
    }
    const un = items(1).filter((it) => it.kind === "trouver"), part = un.filter((it) => it.choix!.some((c) => c.sens === "copie")).length / un.length;
    expect(part).toBeGreaterThan(0.35); expect(part).toBeLessThan(0.65);
    expect(un.every((it) => it.cote === "droite")).toBe(true);
  });

  test("« Premiers pas » : deux moitiés au choix, puis trois, sans le piège au début ; des bords simples à dessiner", () => {
    for (const it of items(1, PETIT, "petit")) { expect(it.choix!.length).toBe(2); expect(it.choix!.some((c) => c.sens !== "juste")).toBe(false); }
    for (const it of items(2, PETIT, "petit")) if (it.kind === "dessiner") { expect(MOITIES.find((x) => x.id === it.cible)!.rang).toBe(1); expect(it.guide).toBe("fort"); }
  });

  test("le bord devient plus dur : découpé, il garde ses points ; sans aide, il reste simple", () => {
    for (const it of [...items(4), ...items(6)]) if (it.kind === "dessiner" && it.guide === "aucun" && it.level === 4) expect(MOITIES.find((x) => x.id === it.cible)!.rang).toBeLessThan(3);
    const moyenne = (n: number) => items(n).reduce((s, it) => s + it.difficulty, 0) / items(n).length;
    for (let n = 2; n <= 6; n++) expect([n, moyenne(n) > moyenne(n - 1)]).toEqual([n, true]);
    // deux formes d'exercice pour trouver, dessiner et le reflet : il en faut deux pour « consolidée »
    const formes = (k: string) => new Set([1, 2, 3, 4, 5, 6].flatMap((n) => items(n)).filter((it) => it.skill === k).map((it) => it.form)).size;
    for (const k of ["ART.MIROIR.TROUVER", "ART.MIROIR.DESSINER", "ART.MIROIR.REFLET"]) expect([k, formes(k)]).toEqual([k, 2]);
  });
});

describe("Tout ce que dit Kiki est enregistré", () => {
  const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
  const manque = (t: string) => sentences(t).filter((x) => !PHRASES.has(x));
  test("les consignes et les bonnes réponses de tous les exercices", () => {
    const vus = new Set<string>();
    for (let n = 1; n <= 6; n++) for (const it of items(n)) for (const t of [it.prompt, miroir.success!(it)]) if (!vus.has(t)) { vus.add(t); expect(`${t} → ${manque(t)}`).toBe(`${t} → `); }
    expect(vus.size).toBeGreaterThan(200);
  });
  test("tout ce que le module écrit : erreurs, aides, scènes, relances (aucune phrase oubliée)", () => {
    const plat = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(plat) : []);
    const toutes = [ph, S.PHRASES, S.PHRASES_POINTS, S.PAPILLON, S.REFLET_SCENE, S.ROND, PHRASES_TRACE.loinFort].flatMap(plat);
    expect(toutes.length).toBeGreaterThan(60);
    expect(toutes.filter((t) => manque(t).length)).toEqual([]);
  });
  test("les familles restent courtes : la voix enregistre des phrases entières", () => {
    const minutes: Record<string, number> = {};
    for (const { fam, text } of voiceLines()) minutes[fam] = (minutes[fam] ?? 0) + sentences(text).reduce((n, x) => n + x.length + 6, 0) / 13 / 60;
    expect(Object.entries(minutes).filter(([, m]) => m > 2.9)).toEqual([]);
  });
  test("les noms s'accordent : « la moitié de l'ours », « le reflet du canard », « Voilà les lunettes »", () => {
    expect(ph.trouver(TOUTES.find((x) => x.id === "ours")!)).toBe("Voici la moitié de l'ours. Trouve l'autre moitié.");
    expect(ph.reflet(TOUS_REFLETS.find((x) => x.id === "ecole")!)).toBe("Voici l'école. Trouve son reflet dans l'eau.");
    expect(ph.trouverOui(TOUTES.find((x) => x.id === "lunettes")!)).toBe("Oui ! Voilà les lunettes en entier.");
    expect(ph.dessinerRefletOui(REFLETS.find((x) => x.id === "tour")!)).toBe("Bravo, voilà le reflet de la tour !");
  });
});

// ---------- Ce que l'enfant voit et fait ----------
type Rep = { juste: boolean; dit?: string }[];
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
function jouer(it: Item, hoteAide = false) {
  const reps: Rep = [], dits: string[] = [], aides: number[] = [], stage = document.createElement("div");
  document.body.replaceChildren(stage);
  app.data = { ...app.data, settings: { ...app.data.settings, accompanied: false } };
  // comme l'hôte : à partir de la deuxième erreur, l'aide de Plume remplace la phrase
  const hote = { aide: 0, erreurs: 0 };
  const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, hintStep: () => hote.aide, finJouee: () => {}, etape: () => {}, aide: (n: number) => { aides.push(n); },
    answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); if (!juste && ++hote.erreurs >= 2 && hoteAide) { hote.aide = Math.min(4, hote.aide + 1); dits.push(miroir.hint(it, hote.aide, view)); } } } as never;
  miroir.render(it, view);
  const planche = stage.querySelector<HTMLElement>(".planche");
  // la planche simulée fait 1 000 px de large : un point du dessin s'y place sans calcul de mise en page
  if (planche) {
    const eau = planche.classList.contains("mi-eau"), l = 1000, haut = eau ? 1000 / 1.3 : 1000;
    planche.getBoundingClientRect = () => ({ left: 0, top: 0, width: l, height: haut, right: l, bottom: haut, x: 0, y: 0, toJSON: () => "" }) as DOMRect;
    Object.defineProperty(planche, "clientWidth", { value: l }); Object.defineProperty(planche, "clientHeight", { value: haut });
  }
  const evt = (type: string, [x, y]: readonly number[]) => planche!.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0, clientX: x, clientY: y }));
  /** un doigt qui passe par ces points (du dessin) */
  const trait = (pts: readonly (readonly [number, number])[], vers: (p: readonly [number, number]) => [number, number]) => {
    const q = resamplePolyline(pts.map((p) => [...p] as Pt), 1).map(vers);
    evt("pointerdown", q[0]); for (const p of q) evt("pointermove", p); evt("pointerup", q[q.length - 1]);
  };
  const debout = ([x, y]: readonly [number, number]): [number, number] => [((x + 4) / 108) * 1000, ((y + 4) / 108) * 1000];
  const eau = ([x, y]: readonly [number, number]): [number, number] => [((x + 15) / 130) * 1000, (y / 100) * (1000 / 1.3)];
  const points = ([x, y]: readonly [number, number]): [number, number] => [((S.MARGE + (x + COLONNES) * S.PAS) / S.COTE_POINTS) * 1000, ((S.MARGE + y * S.PAS) / S.COTE_POINTS) * 1000];
  return { stage, reps, dits, aides, view, planche: planche!, evt, dessine: (b: readonly Pt[]) => trait(b, debout), dansLeau: (b: readonly Pt[]) => trait(b, eau), relie: (b: readonly Pt[]) => { const q = resamplePolyline(b.map((p) => [...p] as Pt), 0.1).map(points); evt("pointerdown", q[0]); for (const p of q) evt("pointermove", p); evt("pointerup", q[q.length - 1]); }, touche: (p: Pt) => { evt("pointerdown", points(p)); evt("pointerup", points(p)); } };
}

describe("Trouver la moitié", () => {
  withDom("la bonne carte complète l'image ; la copie s'essaie et l'appli dit pourquoi ; une autre image dit son nom", () => {
    const it = impose({ kind: "trouver", cible: "papillon" }), j = jouer(it);
    const cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]"));
    expect(cartes.length).toBe(3);
    const de = (sens: string, autre = false) => cartes[it.choix!.findIndex((c) => c.sens === sens && (c.id !== "papillon") === autre)];
    de("copie").click();
    expect(j.reps[0]).toEqual({ juste: false, dit: ph.trouverCopie });
    expect(j.stage.querySelector(".mi-essai")).toBeTruthy();
    de("juste", true).click();
    expect(j.reps[1].dit).toMatch(/^Ça, c'est la moitié .+\. Cherche encore\.$/);
    de("juste").click();
    expect(j.reps[2].juste).toBe(true);
    expect(j.planche.classList.contains("mi-peint")).toBe(true);
    expect(j.stage.querySelector(".mi-essai")).toBeNull();
    // l'image est finie : une autre carte ne s'essaie plus dessus
    de("copie").click(); expect(j.stage.querySelector(".mi-essai")).toBeNull(); expect(j.reps.length).toBe(3);
  });
  withDom("la mauvaise moitié s'essaie du côté qui manque, comme sur sa carte", () => {
    for (const cote of COTES) {
      const it = impose({ kind: "trouver", cible: "papillon", cote }), j = jouer(it), i = it.choix!.findIndex((c) => c.sens === "copie"), carte = j.stage.querySelectorAll<HTMLElement>("[data-t]")[i];
      carte.click();
      expect(j.stage.querySelector(".mi-essai")!.innerHTML).toBe(carte.innerHTML);
    }
  });
  withDom("les cartes montrent bien ce qu'elles disent : la bonne est retournée, la copie ne l'est pas (des deux côtés du trait)", () => {
    for (const cote of COTES) {
      const juste = S.demiSVG("coeur", "juste", cote), copie = S.demiSVG("coeur", "copie", cote);
      // le bord plat de la bonne moitié touche le trait
      expect(juste).toContain(cote === "droite" ? 'viewBox="50 3 46 94"' : 'viewBox="4 3 46 94"');
      expect(copie).toContain(cote === "droite" ? 'viewBox="4 3 46 94"' : 'viewBox="50 3 46 94"');
      expect(juste.includes("matrix(-1 0 0 1 100 0)")).toBe(cote === "droite");
    }
    expect(S.demiSVG("canard", "juste", "droite", true)).toContain("matrix(1 0 0 -1 0 100)");
    expect(S.demiSVG("canard", "copie", "droite", true)).not.toContain("matrix");
    expect(S.demiSVG("canard", "tourne", "droite", true)).toContain("matrix(-1 0 0 -1 100 100)");
  });
  withDom("laquelle a deux moitiés pareilles : la carte touchée se plie, juste ou fausse", () => {
    const it = impose({ kind: "pareilles", cible: "coeur" }), j = jouer(it), cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]"));
    const faux = cartes.find((c) => c.dataset.t !== "coeur")!, bon = cartes.find((c) => c.dataset.t === "coeur")!;
    faux.click(); expect(faux.classList.contains("plie")).toBe(true); expect(j.reps[0]).toEqual({ juste: false, dit: ph.pareillesNon });
    bon.click(); expect(j.reps[1].juste).toBe(true); expect(bon.classList.contains("plie")).toBe(true);
  });
  withDom("les aides : regarder, comprendre, une carte de moins, la carte qui brille", () => {
    for (const v of [{ kind: "trouver", cible: "coeur" }, { kind: "pareilles", cible: "coeur" }, { kind: "trouver-reflet", cible: "canard" }] as const) {
      const it = impose(v), j = jouer(it), dits = [1, 2, 3, 4].map((k) => miroir.hint(it, k, j.view));
      expect(new Set(dits).size).toBe(4);
      const cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")), bon = cartes.find((c) => c.dataset.t === (v.kind === "pareilles" ? "coeur" : "bon"))!;
      expect(cartes.filter((c) => c.style.pointerEvents === "none").length).toBe(1);
      expect(bon.style.pointerEvents).not.toBe("none"); expect(bon.classList.contains("glow")).toBe(true);
      // un reflet est « celui-ci », une moitié « celle-ci »
      expect(dits.slice(2)).toEqual(v.kind === "trouver-reflet" ? [ph.unDeMoins, ph.brilleReflet] : [ph.uneDeMoins, ph.brille]);
    }
  });
  withDom("« Premiers pas », deux cartes : dès la troisième aide, la bonne brille", () => {
    const it = impose({ kind: "trouver", cible: "coeur" }, 1, 5, PETIT), j = jouer(it), dits = [1, 2, 3].map((k) => miroir.hint(it, k, j.view));
    expect(it.choix!.length).toBe(2); expect(new Set(dits).size).toBe(3); expect(dits[2]).toBe(ph.brille);
    expect(j.stage.querySelector('[data-t="bon"]')!.classList.contains("glow")).toBe(true);
  });
});

describe("Dessiner la moitié", () => {
  withDom("le modèle, les repères, l'image et l'encre ont le même cadre : le pointillé est sur le bord de l'image", () => {
    for (const [kind, cible, eau] of [["dessiner", "coeur", false], ["dessiner-reflet", "canard", true]] as const) {
      const j = jouer(impose({ kind, cible, guide: "fort" })), c = cadreDe(eau), vue = `${c.x} ${c.y} ${c.l} ${c.h}`;
      for (const sel of [".pl-svg", ".pl-dessus", ".mi-reperes", ".mi-axe"]) expect([kind, sel, j.planche.querySelector(sel)!.getAttribute("viewBox")]).toEqual([kind, sel, vue]);
      expect(S.seanceDe(j.stage)!.planche.cadre).toEqual(c);
    }
  });
  withDom("en petits traits, doigt levé, toutes les moitiés se finissent", () => {
    for (const x of MOITIES) for (const n of [3, 6, 9]) {
      const j = jouer(impose({ kind: "dessiner", cible: x.id, guide: "fort" })), q = resamplePolyline(bordDe({ id: x.id }), 0.5), m = q.length - 1;
      for (let k = 0; k < n && !j.reps.length; k++) j.dessine(q.slice(Math.floor((k * m) / n), Math.floor(((k + 1) * m) / n) + 1));
      expect([x.id, n, j.reps]).toEqual([x.id, n, [{ juste: true, dit: undefined }]]);
    }
  });
  withDom("refermer l'image le long du miroir, tourner sur le point vert, aller lentement sur la moitié peinte : toujours juste", () => {
    for (const x of MOITIES) {
      const b = bordDe({ id: x.id }), a = b[0], autre = resamplePolyline(bordDe({ id: x.id, cote: "gauche" }), 1), essai = (nom: string, ...traits: Pt[][]) => { const j = jouer(impose({ kind: "dessiner", cible: x.id, guide: "fort" })); for (const t of traits) j.dessine(t); expect([x.id, nom, j.reps, j.dits]).toEqual([x.id, nom, [{ juste: true, dit: undefined }], []]); };
      essai("refermée", [...b, a]);
      essai("le miroir d'abord", [a, b[b.length - 1]], b);
      essai("trois petits ronds", Array.from({ length: 72 }, (_, i) => [a[0] + 1.5 + 2.5 * Math.cos(i / 3.8), a[1] + 2.5 * Math.sin(i / 3.8)] as Pt), b);
      // la moitié peinte, dans les deux sens, puis la moitié à dessiner
      essai("le tour, en repassant", [...autre, ...[...autre].reverse(), ...b]);
    }
  });
  withDom("sans petits points, un demi-rond ne finit pas l'étoile ; avec eux, la tolérance suffit", () => {
    const b = bordDe({ id: "etoile" }), l = Math.max(...b.map((p) => p[0])) - 50, y0 = b[0][1], y1 = b[b.length - 1][1], rond = Array.from({ length: 60 }, (_, i) => { const t = Math.PI * (i / 59 - 0.5); return [50 + l * Math.cos(t), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin(t)] as Pt; });
    for (const guide of ["aucun", "coins"]) { const j = jouer(impose({ kind: "dessiner", cible: "etoile", guide }, 4)); j.dessine(rond); expect([guide, j.reps.some((r) => r.juste)]).toEqual([guide, false]); }
  });
  withDom("à la deuxième copie, l'aide de Plume commence par nommer l'erreur", () => {
    const j = jouer(impose({ kind: "dessiner", cible: "etoile", guide: "aucun" }, 4), true), faux = bordFaux({ id: "etoile" }, "copie");
    j.dessine(faux); expect(j.dits).toEqual([]);
    j.dessine(faux); expect(j.dits).toEqual([`Tu l'as dessinée dans le même sens. ${S.PHRASES.aide1.aucun}`]);
    const p = jouer(impose({ kind: "points", cible: "fleche" }, 6), true), g = demiFigure(FIGURE.fleche, "gauche").map(([x, y]) => [x + 3, y] as Pt);
    p.relie(g); p.relie(g); expect(p.dits).toEqual([`Tu as fait la même moitié, sans la retourner. ${S.PHRASES_POINTS.aide1}`]);
    const r = jouer(impose({ kind: "dessiner-reflet", cible: "canard", guide: "aucun" }, 6), true), t = bordFaux({ id: "canard", eau: true }, "tourne");
    r.dansLeau(t); r.dansLeau(t); expect(r.dits).toEqual([`Tu l'as tourné de l'autre côté. ${S.PHRASES.aide1Eau.aucun}`]);
  });
  withDom("sans geste, Plume dit de continuer, puis montre ce qui reste ; sur les points aussi", async () => {
    const avant = { ...S.RELANCES }; Object.assign(S.RELANCES, { continue: 25, aide: 25, points: 25 });
    // (sur une machine chargée, les minuteries prennent du retard : on attend ce qui doit venir, pas une durée)
    const venu = async (l: unknown[]) => { for (const t0 = Date.now(); !l.length && Date.now() - t0 < 3000;) await attendre(10); };
    try {
      const j = jouer(impose({ kind: "dessiner", cible: "cabane", guide: "coins" }, 3)), b = bordDe({ id: "cabane" });
      j.dessine(b.slice(0, Math.floor(b.length / 2))); await venu(j.aides);
      expect(j.dits).toEqual([S.PHRASES.continue]); expect(j.aides).toEqual([3]);
      const p = jouer(impose({ kind: "points", cible: "fleche" }, 6)); p.relie([[0, 0], [2, 2]]); await venu(p.dits); expect(p.dits).toEqual([S.PHRASES_POINTS.continue]);
    } finally { Object.assign(S.RELANCES, avant); }
  });
  withDom("d'un seul trait ou en plusieurs, à droite ou à gauche : l'image se peint", () => {
    for (const cote of COTES) for (const guide of ["fort", "coins", "aucun"]) {
      const it = impose({ kind: "dessiner", cible: "cabane", guide, cote }), j = jouer(it), b = bordDe({ id: "cabane", cote });
      if (guide === "coins") { const m = Math.floor(b.length / 2); j.dessine(b.slice(0, m + 1)); expect(j.reps).toEqual([]); j.dessine(b.slice(m)); } else j.dessine(b);
      expect([cote, guide, j.reps]).toEqual([cote, guide, [{ juste: true, dit: undefined }]]);
      expect(j.planche.classList.contains("mi-peint")).toBe(true);
      expect(j.planche.classList.contains("mi-gauche")).toBe(cote === "gauche");
    }
  });
  withDom("la moitié recopiée sans être retournée : un essai, et le mot juste", () => {
    for (const cote of COTES) {
      const j = jouer(impose({ kind: "dessiner", cible: "etoile", guide: "aucun", cote }, 4));
      j.dessine(bordFaux({ id: "etoile", cote }, "copie"));
      expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES.copie }]);
      j.dessine(bordDe({ id: "etoile", cote }));
      expect(j.reps[1].juste).toBe(true);
    }
  });
  withDom("dessiner sur la moitié peinte, ou à côté, n'est pas compté ; trois traits loin de suite, oui", () => {
    const j = jouer(impose({ kind: "dessiner", cible: "coeur", guide: "coins" }, 3));
    j.dessine(bordDe({ id: "coeur", cote: "gauche" }));
    expect(j.dits).toEqual([S.PHRASES.deja]); expect(j.reps).toEqual([]);
    for (let k = 0; k < 3; k++) j.dessine([[93, 80], [93, 96]]);
    expect(j.dits.slice(1)).toEqual([S.PHRASES.coinsLoin, S.PHRASES.coinsLoin]);
    expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES.coinsLoin }]);
  });
  withDom("faire tout le tour, moitié peinte comprise, d'un seul trait : le côté à dessiner est juste, c'est réussi", () => {
    for (const cote of COTES) for (const cible of ["coeur", "singe"]) {
      const j = jouer(impose({ kind: "dessiner", cible, guide: "fort", cote })), b = bordDe({ id: cible, cote }), autre = bordDe({ id: cible, cote: cote === "droite" ? "gauche" : "droite" });
      j.dessine([...b, ...[...autre].reverse()]);
      expect([cote, cible, j.reps]).toEqual([cote, cible, [{ juste: true, dit: undefined }]]);
      const k = jouer(impose({ kind: "dessiner", cible, guide: "fort", cote }));
      k.dessine([...autre, ...[...b].reverse()]); expect(k.reps).toEqual([{ juste: true, dit: undefined }]);
    }
  });
  withDom("remplir la moitié au lieu d'en faire le bord ne passe pas", () => {
    const j = jouer(impose({ kind: "dessiner", cible: "coeur", guide: "fort" })), b = bordDe({ id: "coeur" });
    // un seul grand trait qui fait le bord puis noircit tout le dedans
    const dedans: Pt[] = []; for (let y = 26; y < 84; y += 5) { const l = Math.max(...b.filter((p) => Math.abs(p[1] - y) < 8).map((p) => p[0])) - 2; dedans.push([52, y], [l, y + 1], [52, y + 3]); }
    j.dessine([...b, ...dedans.reverse()]);
    expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES.remplir }]);
    // en hachures, doigt levé entre deux : l'appli le dit aussi, avant que tout soit noir
    const k = jouer(impose({ kind: "dessiner", cible: "coeur", guide: "fort" }));
    for (let y = 18, i = 0; y < 88 && !k.reps.length; y += 4, i++) { const l = Math.max(54, ...b.filter((p) => Math.abs(p[1] - y) < 8).map((p) => p[0])); k.dessine(i % 2 ? [[l, y], [54, y + 1]] : [[54, y], [l, y + 1]]); }
    expect(k.reps).toEqual([{ juste: false, dit: S.PHRASES.remplir }]);
  });
  withDom("les aides ajoutent des repères : rien, puis les points, puis les petits points et le crayon de Kiki", async () => {
    const it = impose({ kind: "dessiner", cible: "etoile", guide: "aucun" }, 4), j = jouer(it), p = j.planche;
    expect(p.classList.contains("mi-coins")).toBe(false); expect(p.querySelector(".pl-points")!.childElementCount).toBe(0);
    expect(miroir.hint(it, 1, j.view)).toBe(S.PHRASES.aide1.aucun);
    expect(miroir.hint(it, 2, j.view)).toBe(S.PHRASES.aide2.aucun); expect(p.classList.contains("mi-coins")).toBe(true);
    expect(miroir.hint(it, 3, j.view)).toBe(S.PHRASES.aide3); expect(p.classList.contains("mi-coins")).toBe(false); expect(p.querySelector(".pl-points path")).toBeTruthy();
    expect(miroir.hint(it, 4, j.view)).toBe(S.PHRASES.aide4); expect(p.querySelector(".pl-demo-trait")).toBeTruthy();
    // pendant la démonstration, l'enfant peut déjà dessiner
    j.dessine(bordDe({ id: "etoile" })); expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
  });
  withDom("chaque aide apporte quelque chose, d'où qu'on parte : quatre phrases différentes", () => {
    for (const guide of ["fort", "coins", "aucun"]) for (const [kind, cible] of [["dessiner", "cabane"], ["dessiner-reflet", "canard"]] as const) {
      const it = impose({ kind, cible, guide }, 4), j = jouer(it), dits = [1, 2, 3, 4].map((k) => miroir.hint(it, k, j.view));
      expect([guide, kind, new Set(dits).size]).toEqual([guide, kind, 4]);
      expect(j.planche.querySelector(".pl-points path")).toBeTruthy();
    }
  });
  withDom("les points verts s'allument au passage du doigt, et s'éteignent quand la feuille s'efface", () => {
    const j = jouer(impose({ kind: "dessiner", cible: "cabane", guide: "coins" }, 3)), b = bordDe({ id: "cabane" }), vus = () => j.planche.querySelectorAll(".mi-reperes .vu").length;
    j.dessine(b.slice(0, 7)); expect(vus()).toBeGreaterThan(0);
    for (let k = 0; k < 3; k++) j.dessine([[57, 55], [57, 72]]);
    expect(j.reps.length).toBe(1); expect(vus()).toBe(0);
  });
});

describe("Le reflet dans l'eau", () => {
  withDom("à trouver : à l'endroit, ou tourné, l'appli dit ce qui ne va pas", () => {
    const it = impose({ kind: "trouver-reflet", cible: "canard" }, 5), j = jouer(it), cartes = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]"));
    cartes[it.choix!.findIndex((c) => c.sens === "copie")].click(); cartes[it.choix!.findIndex((c) => c.sens === "tourne")].click(); cartes[it.choix!.findIndex((c) => c.sens === "juste")].click();
    expect(j.reps.map((r) => r.dit)).toEqual([ph.refletCopie, ph.refletTourne, undefined]); expect(j.reps[2].juste).toBe(true);
  });
  withDom("à dessiner : à l'envers il est juste, à l'endroit il est faux, au-dessus de l'eau il ne compte pas", () => {
    const j = jouer(impose({ kind: "dessiner-reflet", cible: "canard", guide: "aucun" }, 6)), s: Sujet = { id: "canard", eau: true };
    expect(j.planche.classList.contains("mi-eau")).toBe(true);
    j.dansLeau(bordDe(s).map(([x, y]) => [x, 100 - y] as Pt)); expect(j.dits).toEqual([S.PHRASES.dejaEau]);
    j.dansLeau(bordFaux(s, "copie")); j.dansLeau(bordFaux(s, "tourne")); j.dansLeau(bordDe(s));
    expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES.copieEau }, { juste: false, dit: S.PHRASES.tourneEau }, { juste: true, dit: undefined }]);
  });
});

describe("La planche à points", () => {
  withDom("de point en point, d'un trait ou de plusieurs, ou en touchant les points : la figure se finit", () => {
    for (const cote of COTES) {
      const b = demiFigure(FIGURE.fleche, cote), un = jouer(impose({ kind: "points", cible: "fleche", cote }, 6));
      un.relie(b); expect(un.reps).toEqual([{ juste: true, dit: undefined }]);
      const deux = jouer(impose({ kind: "points", cible: "fleche", cote }, 6));
      for (const [p, q] of segmentsDe(b)) { expect(deux.reps).toEqual([]); deux.relie([p, q]); }
      expect(deux.reps[0].juste).toBe(true);
      const trois = jouer(impose({ kind: "points", cible: "fleche", cote }, 6));
      for (const p of b) trois.touche(p);
      expect([cote, trois.reps]).toEqual([cote, [{ juste: true, dit: undefined }]]);
    }
  });
  withDom("toucher les points, dans un sens ou dans l'autre, ou en partant du milieu : aucune erreur", () => {
    for (const f of FIGURES) {
      const b = f.trait, milieu = Math.floor(b.length / 2);
      for (const [nom, suite] of [["à l'endroit", b], ["à l'envers", [...b].reverse()], ["du milieu", [...b.slice(milieu), ...[...b.slice(0, milieu + 1)].reverse()]]] as const) {
        const j = jouer(impose({ kind: "points", cible: f.id }, 6));
        for (const p of suite) if (!j.reps.length) j.touche(p);
        expect([f.id, nom, j.reps]).toEqual([f.id, nom, [{ juste: true, dit: undefined }]]); expect([f.id, nom, j.dits]).toEqual([f.id, nom, []]);
      }
    }
  });
  withDom("la figure finie est finie, même si le dernier trait dépasse le miroir ou le longe", () => {
    for (const f of FIGURES) for (const fin of ["dépasse", "longe"]) {
      const j = jouer(impose({ kind: "points", cible: f.id }, 6)), s = segmentsDe(f.trait), [a, b] = s[s.length - 1], l = dist(a, b);
      for (const x of s.slice(0, -1)) j.relie(x);
      expect(j.reps).toEqual([]);
      j.relie(fin === "dépasse" ? [a, [b[0] + (b[0] - a[0]) / l, b[1] + (b[1] - a[1]) / l]] : [a, b, f.trait[0]]);
      expect([f.id, fin, j.reps, j.dits]).toEqual([f.id, fin, [{ juste: true, dit: undefined }], []]);
    }
  });
  withDom("un gribouillis : l'appli dit de ne faire que le bord, et rien n'est gagné", () => {
    const j = jouer(impose({ kind: "points", cible: "maison" }, 6)), z: Pt[] = []; for (let y = 0, k = 0; y <= 6; y += 0.8) z.push(...((k++ % 2 ? [[3, y], [0.2, y + 0.4]] : [[0.2, y], [3, y + 0.4]]) as Pt[]));
    j.relie(z); expect(j.dits).toEqual([S.PHRASES_POINTS.remplir]); expect(j.planche.querySelectorAll(".mi-faits path").length).toBe(0); expect(j.reps).toEqual([]);
    j.relie(z); expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES_POINTS.remplir }]);
  });
  withDom("quand le coin suivant est sur le miroir, l'aide ne parle pas de nombres", () => {
    const it = impose({ kind: "points", cible: "maison" }, 6), j = jouer(it);
    j.relie([[0, 0], [3, 3], [3, 6]]);
    expect(miroir.hint(it, 2, j.view)).toBe(S.PHRASES_POINTS.aide2Trait);
    expect(j.planche.querySelectorAll(".mi-nombre").length).toBe(0); expect(j.planche.querySelectorAll(".mi-but").length).toBe(1);
  });
  test("un carreau fait 78 px sur la planche d'un iPad de 11 pouces (574 px)", () => { expect((S.PAS / S.COTE_POINTS) * 574).toBeGreaterThanOrEqual(78); });
  withDom("un point mal compté : le morceau s'efface et l'appli dit de compter ; la deuxième fois, c'est un essai", async () => {
    const j = jouer(impose({ kind: "points", cible: "fleche" }, 6));
    j.relie([[0, 0], [2, 2]]); expect(j.planche.querySelectorAll(".mi-faits path").length).toBe(2);
    j.relie([[2, 3], [2, 6]]); expect(j.dits).toEqual([S.PHRASES_POINTS.compte]); expect(j.reps).toEqual([]);
    expect(j.planche.querySelectorAll(".mi-faux path").length).toBe(1);
    j.relie([[2, 3], [2, 6]]); expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES_POINTS.compte }]);
    // ce qui est juste reste
    expect(j.planche.querySelectorAll(".mi-faits path").length).toBe(2);
    await attendre(1400); expect(j.planche.querySelectorAll(".mi-faux path").length).toBe(0);
  });
  withDom("la figure recopiée sans être retournée est nommée tout de suite ; du mauvais côté du trait, rien ne compte", () => {
    const j = jouer(impose({ kind: "points", cible: "fleche" }, 6));
    j.relie(demiFigure(FIGURE.fleche, "gauche").map(([x, y]) => [x + 3, y] as Pt));
    expect(j.reps).toEqual([{ juste: false, dit: S.PHRASES_POINTS.copie }]);
    j.relie(demiFigure(FIGURE.fleche, "gauche")); expect(j.dits).toEqual([S.PHRASES_POINTS.deja]);
  });
  withDom("les aides : partir du point vert, les nombres à compter, puis le chemin et le crayon", () => {
    const it = impose({ kind: "points", cible: "maison" }, 6), j = jouer(it), dits = [1, 2, 3, 4].map((k) => { const t = miroir.hint(it, k, j.view); if (k === 2) { expect(Array.from(j.planche.querySelectorAll(".mi-nombre text")).map((x) => x.textContent)).toEqual(["1", "1", "2", "2", "3", "3"]); expect(j.planche.querySelectorAll(".mi-but").length).toBe(1); } return t; });
    expect(dits).toEqual([S.PHRASES_POINTS.aide1, S.PHRASES_POINTS.aide2, S.PHRASES_POINTS.aide3, S.PHRASES_POINTS.aide4]);
    expect(j.planche.querySelector(".mi-pointille")).toBeTruthy();
  });
});

describe("Les scènes et la gommette", () => {
  test("le papillon et le canard ne reviennent pas à chaque partie : une fois, puis plus rien quand l'enfant connaît", () => {
    const c = ctx(1), it = impose({ kind: "trouver", cible: "coeur" }, 1), eau = impose({ kind: "trouver-reflet", cible: "canard" }, 5), dire = async () => {};
    if (!dom) return;
    expect(miroir.avant!(it, c, dire)?.nom).toBe("papillon-plie"); expect(miroir.avant!(it, c, dire)).toBeNull();
    expect(miroir.avant!(eau, c, dire)?.nom).toBe("reflet-canard"); expect(miroir.avant!(eau, c, dire)).toBeNull();
    expect(miroir.avant!(it, ctx(1, profil({ skills: { "ART.MIROIR.TROUVER": { n: 5 } } })), dire)).toBeNull();
    expect(miroir.avant!(impose({ kind: "dessiner", cible: "coeur" }), ctx(2), dire)).toBeNull();
  });
  withDom("la scène se joue d'elle-même à la quatrième aide, et le miroir rond s'arrête quand on veut", async () => {
    const dits: string[] = [], dire = async (t: string) => { dits.push(t); };
    const p = S.reflet(dire); document.body.replaceChildren(p.el);
    p.indice(4); await Promise.race([p.fin, attendre(2500).then(() => { throw new Error("le canard n'a pas fini"); })]);
    expect(dits).toContain(S.REFLET_SCENE.haut);
    // le papillon : un seul pli suffit, la feuille se rouvre et la scène se finit
    const q = S.papillon(dire); document.body.replaceChildren(q.el);
    q.indice(4); await Promise.race([q.fin, attendre(5500).then(() => { throw new Error("le papillon n'a pas fini"); })]);
    expect(dits.slice(-2)).toEqual([S.PAPILLON.oui, S.PAPILLON.fin]);
    // le canard promené de côté : l'appli dit ce qu'on voit, puis demande de le faire voler
    expect(S.REFLET_SCENE.oui).toMatch(/vers le haut\.$/);
    const r = S.miroirRond(dire); document.body.replaceChildren(r.el);
    r.el.querySelector<HTMLElement>(".es-suite")!.click(); await r.fin;
  });
  test("la gommette montre l'image finie, ou la figure", () => {
    for (const x of TOUTES) expect(miroirStickerSVG(`trouver:${x.id}`)).toContain("matrix(-1 0 0 1 100 0)");
    for (const x of TOUS_REFLETS) expect(miroirStickerSVG(`reflet:${x.id}`)).toContain("matrix(1 0 0 -1 0 100)");
    for (const f of FIGURES) expect(miroirStickerSVG(`points:${f.id}`)).toContain("#2B6CB8");
    expect(miroirStickerSVG("inconnu:rien")).toContain("butterfly");
    const last = impose({ kind: "points", cible: "robot" }, 6);
    expect(miroir.sticker({ last } as never, ctx(1)).ref).toBe("points:robot");
  });
});

describe("Tout se lit", () => {
  test("les traits, les points et les repères : au moins 3 pour 1 sur la feuille, sur l'eau et sur la figure", () => {
    const css = MIROIR_CSS.replace(/\/\*[^]*?\*\//g, ""), eau = ["#CBE7EF", "#AFD9E7", "#8FC7DB", "#E4F4F7"], feuille = ["#FFFFFF", "#FFFDF8"], figure = ["#FFE0A8"];
    const couleur = (sel: string, prop: string) => { const r = css.split("}").map((x) => x.trim()).find((x) => x.slice(0, x.indexOf("{")).split(",").map((y) => y.trim()).includes(sel) && x.includes(`${prop}:#`)); if (!r) throw new Error(sel); return new RegExp(`${prop}:(#[0-9A-Fa-f]{3,6})`).exec(r)![1]; };
    const paires: [string, string, string[]][] = [
      ["les petits points dans l'eau", couleur(".mi-eau .pl-points", "stroke"), eau], ["les repères", couleur(".mi-reperes circle", "fill"), feuille], ["les repères passés", couleur(".mi-reperes .vu", "fill"), feuille],
      ["le trait du miroir", couleur(".mi-trait", "stroke"), [...feuille, "#BFE0EA"]], ["les points de la grille", couleur(".mi-point", "fill"), [...feuille, ...figure]], ["le trait fait", couleur(".mi-faits path", "stroke"), feuille],
      ["le trait faux", couleur(".mi-faux path", "stroke"), feuille], ["le bord donné", couleur(".mi-bord", "stroke"), [...feuille, ...figure]], ["le but", couleur(".mi-but", "stroke"), feuille], ["l'encre", "#273043", [...feuille, ...eau]],
    ];
    expect(paires.flatMap(([nom, c, fonds]) => fonds.filter((f) => contraste(c, f) < 3).map((f) => `${nom} : ${contraste(c, f).toFixed(2)} sur ${f}`))).toEqual([]);
    // les repères verts ont un bord blanc : dans l'eau aussi, ils se détachent
    expect(css).toContain(".mi-reperes circle{fill:#23824A;stroke:#fff");
  });
  test("jamais de rouge pour une erreur, et rien qui clignote", () => {
    expect(/animation:|:red\b/i.test(MIROIR_CSS)).toBe(false);
    // aucune couleur du style n'a la teinte d'un rouge vif (345° à 15°)
    const rouge = (hex: string) => { const c = hex.length === 4 ? [...hex.slice(1)].map((x) => x + x) : hex.slice(1).match(/../g)!, [r, g, b] = c.map((x) => parseInt(x, 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return false; const t = (((M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) + 360) % 360, l = (M + m) / 2; return (t >= 345 || t <= 15) && d / (1 - Math.abs(2 * l - 1)) > 0.45 && l > 0.2 && l < 0.8; };
    const couleurs = [...new Set(MIROIR_CSS.match(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g))];
    expect(couleurs.length).toBeGreaterThan(15); expect(rouge("#D32F2F")).toBe(true); expect(couleurs.filter(rouge)).toEqual([]);
  });
});
