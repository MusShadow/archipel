import { describe, expect, test } from "bun:test";
import { DRAWINGS, etapeDessin, NIVEAUX_DESSIN, primPolylines, suiteDuTrait, type Prim, type Pt } from "../src/drawings";
import { makeRng } from "../src/core";

// Validation finale de la livraison 6 (retour du propriétaire, 29 décembre) : une étape du dessin pas à pas qui demande
// plusieurs traits (deux yeux ; un nez et une bouche) attend qu'ils soient TOUS dessinés, dans n'importe quel ordre.
const POSES = DRAWINGS.flatMap((d) => d.steps.map((s, i) => ({ d: d.id, i, prims: s.prims, say: s.say })));
const PLUSIEURS = POSES.filter((x) => x.prims.length > 1);
const NIV = [1, 2, 3] as const;

/** Un trait de l'enfant pour un trait du modèle : décalé, agrandi, tremblé ; un point se fait d'un petit rond ou d'une tache. */
function trait(p: Prim, r: { next(): number }, o: { decale?: number; echelle?: number; tremble?: number; point?: number } = {}): Pt[] {
  const a = r.next() * 2 * Math.PI, d = (o.decale ?? 0) * r.next();
  const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
  if (p.t === "dot") {
    const R = (o.point ?? 1) * (0.5 + 0.5 * r.next());
    return Array.from({ length: 14 }, (_, k) => [p.x + dx + R * Math.cos(k * 0.6), p.y + dy + R * Math.sin(k * 0.6)] as Pt);
  }
  const poly = primPolylines(p).flat();
  const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length, cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
  const k = 1 + (o.echelle ?? 0) * (2 * r.next() - 1), t = o.tremble ?? 0;
  return poly.map(([x, y]) => [cx + (x - cx) * k + dx + t * (r.next() - 0.5), cy + (y - cy) * k + dy + t * (r.next() - 0.5)] as Pt);
}
const ordres = (n: number): number[][] => (n === 1 ? [[0]] : n === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]);
const finie = (prims: Prim[], traits: Pt[][], n: 1 | 2 | 3) => etapeDessin(prims, traits, NIVEAUX_DESSIN[n]).finie;

describe("dessine pas à pas : une étape attend tous ses traits", () => {
  test("à la taille du doigt : deux traits d'une même étape sont assez loin l'un de l'autre, et aucun n'est minuscule", () => {
    // 10 unités : 46 px au moins sur la planche (iPad mini en paysage ; mesuré par tests/e2e/dessins.py)
    const boite = (p: Prim) => { const pts = primPolylines(p).flat(), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, d: Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) }; };
    const petits: string[] = [];
    for (const x of POSES) x.prims.forEach((p, i) => {
      const a = boite(p);
      if (p.t !== "dot" && a.d < 10) petits.push(`${x.d}, étape ${x.i + 1} : un trait de ${a.d.toFixed(1)} unités`);
      x.prims.slice(i + 1).forEach((q) => {
        const b = boite(q), e = Math.hypot(a.x - b.x, a.y - b.y);
        if (e < (p.t === "dot" && q.t === "dot" ? 16 : 8)) petits.push(`${x.d}, étape ${x.i + 1} : deux traits à ${e.toFixed(1)} unités l'un de l'autre`);
      });
    });
    expect(petits).toEqual([]);
  });

  test("il y a bien des étapes à plusieurs traits, dont celles du retour : les yeux du lapin, son nez et sa bouche", () => {
    expect(PLUSIEURS.length).toBeGreaterThan(20);
    expect(PLUSIEURS.find((x) => x.d === "lapin" && x.i === 3)!.say).toContain("les yeux");
    expect(PLUSIEURS.find((x) => x.d === "lapin" && x.i === 4)!.say).toContain("la bouche");
  });

  test("un seul des traits, bien fait : l'étape n'est pas finie, à aucun niveau", () => {
    const trop: string[] = [];
    const r = makeRng(7);
    for (const x of PLUSIEURS) for (const n of NIV) x.prims.forEach((p, k) => {
      for (const o of [{}, { point: 2.5 }, { decale: 2, tremble: 1.5, point: 3 }]) {
        if (finie(x.prims, [trait(p, r, o)], n)) trop.push(`${x.d}, étape ${x.i + 1}, niveau ${n} : finie avec le trait ${k + 1} seul`);
      }
    });
    expect(trop).toEqual([]);
  });

  test("tous les traits, dans n'importe quel ordre : l'étape finit au dernier, pas avant", () => {
    const faux: string[] = [];
    const r = makeRng(11);
    for (const x of POSES) for (const n of NIV) for (const ordre of ordres(x.prims.length)) {
      const traits: Pt[][] = [];
      ordre.forEach((i, k) => {
        traits.push(trait(x.prims[i], r, { tremble: 0.8, point: 1.5 }));
        const f = finie(x.prims, traits, n);
        if (f !== (k === ordre.length - 1)) faux.push(`${x.d}, étape ${x.i + 1}, niveau ${n}, ordre ${ordre.map((q) => q + 1).join("-")} : ${f ? "finie trop tôt" : "pas finie"} après ${k + 1} trait(s)`);
      });
    }
    expect(faux).toEqual([]);
  });

  test("un même œil repassé deux ou trois fois : on attend toujours l'autre", () => {
    const trop: string[] = [];
    const r = makeRng(3);
    for (const x of PLUSIEURS) for (const n of NIV) x.prims.forEach((p, k) => {
      if (p.t !== "dot") return;
      for (let essai = 0; essai < 20; essai++) {
        const traits = [0, 1, 2].map(() => trait(p, r, { decale: 1.5, point: 2 }));
        if (finie(x.prims, traits, n)) trop.push(`${x.d}, étape ${x.i + 1}, niveau ${n} : trait ${k + 1} repassé`);
      }
    });
    expect([...new Set(trop)]).toEqual([]);
  });

  test("un dessin d'enfant (décalé, plus grand ou plus petit, tremblé) finit presque toujours l'étape", () => {
    // la marge d'un doigt d'enfant : jusqu'à 2,5 unités de décalage (15 px sur une planche de 600 px), 15 % de taille
    const r = makeRng(23);
    const rates: string[] = [];
    for (const n of NIV) {
      let ok = 0, total = 0;
      for (const x of PLUSIEURS) for (let e = 0; e < 30; e++) {
        const o = r.shuffle(x.prims.map((_, i) => i));
        total++;
        if (finie(x.prims, o.map((i) => trait(x.prims[i], r, { decale: 2.5, echelle: 0.15, tremble: 1, point: 2 })), n)) ok++;
      }
      if (ok / total < 0.97) rates.push(`niveau ${n} : ${((100 * ok) / total).toFixed(1)} %`);
    }
    expect(rates).toEqual([]);
  });

  test("deux yeux un peu à côté (l'un au milieu) comptent quand même : autant de traits que de morceaux, rangés pareil", () => {
    const yeux = DRAWINGS.find((d) => d.id === "lapin")!.steps[3].prims;
    const oeil = (x: number, y: number): Pt[] => [[x - 1, y], [x + 1, y], [x, y + 1]];
    for (const n of NIV) expect(finie(yeux, [oeil(49.5, 48), oeil(60, 48)], n)).toBe(true);
  });

  test("deux traits faits sans lever le doigt (les antennes en V) comptent pour deux", () => {
    const antennes = DRAWINGS.find((d) => d.id === "papillon")!.steps[5].prims;
    const [a, b] = antennes.map((p) => primPolylines(p).flat());
    for (const n of NIV) expect(finie(antennes, [[...a.slice().reverse(), ...b]], n)).toBe(true);
  });

  test("un trait en plusieurs fois compte (l'astuce le dit aux parents) : un rond en deux moitiés", () => {
    for (const x of POSES) {
      const p = x.prims[0];
      if (x.prims.length > 1 || p.t !== "circle") continue;
      const poly = primPolylines(p)[0], m = Math.floor(poly.length / 2);
      for (const n of NIV) {
        // (la moitié d'un tout petit rond, comme la queue du lapin, tient dans la marge du doigt)
        if (p.r > 12) expect(finie(x.prims, [poly.slice(0, m + 1)], n)).toBe(false);
        expect(finie(x.prims, [poly.slice(0, m + 1), poly.slice(m)], n)).toBe(true);
      }
    }
  });

  test("les morceaux déjà faits se disent un par un : le guide ne garde que ce qui manque", () => {
    const visage = DRAWINGS.find((d) => d.id === "lapin")!.steps[4].prims; // le nez, et la bouche
    const r = makeRng(5);
    const bouche = trait(visage[1], r), nez = trait(visage[0], r);
    expect(etapeDessin(visage, [bouche], NIVEAUX_DESSIN[1]).faits).toEqual([false, true]);
    expect(etapeDessin(visage, [nez], NIVEAUX_DESSIN[1]).faits).toEqual([true, false]);
    expect(etapeDessin(visage, [bouche, nez], NIVEAUX_DESSIN[1])).toMatchObject({ faits: [true, true], finie: true });
  });

  // ---------- Relecture indépendante (29 décembre) ----------
  /** L'étape comme à l'écran : les traits arrivent l'un après l'autre, ceux qui sont trop loin ou en trop s'effacent. */
  function jouer(prims: Prim[], arrivee: Pt[][], n: 1 | 2 | 3) {
    let gardes: Pt[][] = [], faits = prims.map(() => false), effaces = 0;
    for (let k = 0; k < arrivee.length; k++) {
      gardes.push(arrivee[k]);
      const e = suiteDuTrait(prims, gardes, NIVEAUX_DESSIN[n]);
      gardes = gardes.filter((_, i) => !e.effaces.includes(i)); faits = e.faits; effaces += e.effaces.length;
      if (e.finie) return { finie: true, a: k + 1, faits, effaces, gardes };
      // une étape ouverte a toujours un trait à montrer : le guide n'est jamais vide
      expect(faits.some((f) => !f)).toBe(true);
    }
    return { finie: false, a: arrivee.length, faits, effaces, gardes };
  }
  const rond = (x: number, y: number, R: number): Pt[] => Array.from({ length: 41 }, (_, k) => [x + R * Math.sin((k * 6.283) / 40), y - R * Math.cos((k * 6.283) / 40)] as Pt);

  test("un œil fait comme un vrai œil (un grand rond, puis la pupille) : le rond s'efface, et l'étape finit", () => {
    const oeil = DRAWINGS.find((d) => d.id === "poisson")!.steps[2].prims, p = oeil[0] as { x: number; y: number };
    // jugés ensemble, les deux traits ne finissent pas l'étape : c'est le grand rond qui est de trop
    expect(etapeDessin(oeil, [rond(p.x, p.y, 10), rond(p.x, p.y, 1.2)], NIVEAUX_DESSIN[1])).toEqual({ faits: [true], finie: false, aRetirer: 0 });
    for (const n of NIV) for (const R of [7, 9, 10, 11, 12]) {
      const e = jouer(oeil, [rond(p.x, p.y, R), rond(p.x, p.y, 1.2)], n);
      expect(e.finie).toBe(true);
    }
  });

  test("tout est dessiné, mais dans un gribouillis : les traits en trop s'effacent un par un, l'enfant n'est jamais bloqué", () => {
    const soleil = DRAWINGS.find((d) => d.id === "soleil")!.steps[0].prims, poly = primPolylines(soleil[0])[0];
    // cinq grands traits en travers, puis le rond bien fait
    const gros: Pt[][] = [44, 47, 50, 53, 56].map((y) => Array.from({ length: 101 }, (_, i) => [i, y] as Pt));
    const avant = etapeDessin(soleil, [...gros, poly], NIVEAUX_DESSIN[1]);
    expect(avant.finie).toBe(false); // sinon, ce test ne prouverait rien
    expect(avant.aRetirer).toBeLessThan(5);
    const e = jouer(soleil, [...gros, poly], 1);
    expect(e.finie).toBe(true);
    expect(e.gardes).toContain(poly);
    // au hasard : un ou deux traits en trop, puis les bons ; l'étape finit, ou il manque un trait que le guide montre
    const r = makeRng(41);
    let fini = 0, total = 0;
    for (const x of POSES) for (const n of NIV) for (let k = 0; k < 6; k++) {
      const pts = x.prims.flatMap((p) => primPolylines(p).flat()), trop = Array.from({ length: 1 + (k % 2) }, () => {
        const c = pts[Math.floor(r.next() * pts.length)], a = r.next() * 6.28, L = 15 + 50 * r.next(), zig = r.next() < 0.4 ? 8 : 0;
        return Array.from({ length: Math.ceil(L) + 1 }, (_, i) => [c[0] + Math.cos(a) * (i - L / 2) + zig * Math.sin(i * 0.9), c[1] + Math.sin(a) * (i - L / 2)] as Pt);
      });
      const e = jouer(x.prims, [...trop, ...x.prims.map((p) => trait(p, r, { tremble: 0.8, point: 1.5 }))], n);
      total++; if (e.finie) fini++;
    }
    expect(fini / total).toBeGreaterThan(0.97);
  });

  test("la bouche dessinée trop haut, ou repassée, ne fait jamais le nez ; un nez en rond, en tache ou en tiret compte", () => {
    for (const [id, i] of [["lapin", 4], ["chat", 4], ["escargot", 4]] as const) {
      const prims = DRAWINGS.find((d) => d.id === id)!.steps[i].prims, bouche = primPolylines(prims[1]).flat(), nez = prims[0] as { x: number; y: number };
      expect(prims.map((p) => p.t)).toEqual(["dot", "path"]);
      const decalee = (dx: number, dy: number): Pt[] => bouche.map(([x, y]) => [x + dx, y + dy] as Pt);
      for (const n of NIV) {
        for (let dy = -8; dy <= 6; dy += 1) for (const dx of [-3, 0, 3]) {
          const e = jouer(prims, [decalee(dx, dy), bouche], n);
          expect(e.faits).toEqual([false, true]); // la bouche, oui ; le nez, on l'attend
          expect(jouer(prims, [decalee(dx, dy), bouche, rond(nez.x, nez.y, 2)], n).finie).toBe(true);
        }
        const nezVoulus: Pt[][] = [[[nez.x, nez.y]], rond(nez.x, nez.y, 3), rond(nez.x, nez.y, 4.5), [[nez.x - 4, nez.y], [nez.x, nez.y], [nez.x + 4, nez.y]]];
        for (const t of nezVoulus) { expect(jouer(prims, [t, bouche], n).finie).toBe(true); expect(jouer(prims, [bouche, t], n).finie).toBe(true); }
      }
    }
  });

  test("une petite bouche compte pour une bouche, une tache au milieu non", () => {
    for (const [id, i, k] of [["lapin", 4, 1], ["chat", 4, 1], ["poisson", 4, 0]] as const) {
      const prims = DRAWINGS.find((d) => d.id === id)!.steps[i].prims, poly = primPolylines(prims[k]).flat();
      const cx = (Math.min(...poly.map((q) => q[0])) + Math.max(...poly.map((q) => q[0]))) / 2, cy = (Math.min(...poly.map((q) => q[1])) + Math.max(...poly.map((q) => q[1]))) / 2;
      for (const n of NIV) {
        expect(etapeDessin(prims, [poly.map(([x, y]) => [cx + (x - cx) * 0.45, cy + (y - cy) * 0.45] as Pt)], NIVEAUX_DESSIN[n]).faits[k]).toBe(true);
        expect(etapeDessin(prims, [rond(cx, cy, 1.5)], NIVEAUX_DESSIN[n]).faits[k]).toBe(false);
      }
    }
  });
});
