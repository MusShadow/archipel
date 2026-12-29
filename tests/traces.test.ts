import { describe, expect, test } from "bun:test";
import { primPolylines, type Pt } from "../src/drawings";
import {
  CAPITALES, CARACTERES_PRENOM, LISTE_CHIFFRES, depart, distanceAuModele, echantillon, enPetitsBouts, glyphe, noter, precisionTrait,
  prenomEnCapitales, raison, reconnaitre, reperes, reussi, sensSur,
} from "../src/traces";

// Livraison 6, lot 1 : les modèles des lettres et des chiffres à tracer au doigt, et la correction d'un tracé.
// L'encre « parfaite » d'un caractère : chacun de ses traits, dans l'ordre et dans son sens, un point tous les 1,5
// (comme un doigt qui glisse ; un point du tréma reste un toucher).
const encreModele = (c: string): Pt[][] => glyphe(c)!.prims.map((p) => (p.t === "dot" ? primPolylines(p).flat() : echantillon(p).pts.slice()));
const traitDroit = (a: Pt, b: Pt): Pt[] => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as Pt); };
const envers = (traits: Pt[][]) => traits.map((t) => t.slice().reverse());
const decaler = (traits: Pt[][], dx: number, dy: number) => traits.map((t) => t.map(([x, y]) => [x + dx, y + dy] as Pt));
// un petit tremblement reproductible, comme un doigt d'enfant
const trembler = (traits: Pt[][], a: number, graine = 1) => {
  let s = graine;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * a;
  return traits.map((t) => t.map(([x, y]) => [x + r(), y + r()] as Pt));
};
const TOL = 9, NEED = 0.75;
const TOUS = [...CARACTERES_PRENOM, ...LISTE_CHIFFRES];

describe("les modèles", () => {
  test("les 26 capitales, les capitales accentuées des prénoms, le trait d'union et les dix chiffres existent", () => {
    expect(CAPITALES.join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    expect(LISTE_CHIFFRES.join("")).toBe("0123456789");
    for (const c of TOUS) expect(glyphe(c)).not.toBeNull();
    expect(glyphe("a")).toBeNull(); // les minuscules ne se tracent pas ici (D26 : les capitales, puis la cursive)
  });
  test("chaque trait tient dans le cadre, avec la marge des accents et de la cédille", () => {
    for (const c of TOUS) for (const p of glyphe(c)!.prims) for (const [x, y] of echantillon(p).pts) {
      expect({ c, x: x >= 8 && x <= 92, y: y >= 0 && y <= 100 }).toEqual({ c, x: true, y: true });
    }
  });
  test("le corps d'un caractère va du haut (12) au bas (88) ; seuls la queue du Q, les accents et la cédille en sortent", () => {
    for (const c of [...CAPITALES, ...LISTE_CHIFFRES]) {
      const ys = glyphe(c)!.prims.flatMap((p) => echantillon(p).pts.map((q) => q[1]));
      const basMax = c === "Q" ? 90.5 : 88.5;
      expect({ c, haut: Math.min(...ys) <= 13 && Math.min(...ys) >= 11.5, bas: Math.max(...ys) >= 87 && Math.max(...ys) <= basMax }).toEqual({ c, haut: true, bas: true });
    }
    for (const c of ["É", "Ç"]) {
      const ys = glyphe(c)!.prims.flatMap((p) => echantillon(p).pts.map((q) => q[1]));
      expect(c === "É" ? Math.min(...ys) < 11 : Math.max(...ys) > 90).toBe(true);
    }
  });
  test("le 1 a son petit trait et le 7 n'a pas de barre (D27) ; le 4 est ouvert, en deux traits", () => {
    const un = echantillon(glyphe("1")!.prims[0]).pts;
    expect(depart(glyphe("1")!.prims[0]).pt[0]).toBeLessThan(40); // il commence à gauche, par le petit trait
    expect(Math.min(...un.map((q) => q[1]))).toBeLessThanOrEqual(12.5);
    expect(glyphe("7")!.prims).toHaveLength(1);
    expect(glyphe("4")!.prims).toHaveLength(2);
  });
  test("les capitales sont tracées de haut en bas : les traits droits commencent par leur bout le plus haut", () => {
    for (const c of ["E", "F", "H", "I", "L", "T", "V", "W", "X", "Y", "N", "M", "K"]) {
      for (const p of glyphe(c)!.prims) {
        const pts = echantillon(p).pts, a = pts[0], b = pts[pts.length - 1];
        if (Math.abs(a[1] - b[1]) > 5) expect({ c, haut: a[1] < b[1] }).toEqual({ c, haut: true });
      }
    }
  });
  test("les ronds tournent vers la gauche en partant du haut (O, C, 0)", () => {
    for (const c of ["O", "C", "0"]) {
      const pts = echantillon(glyphe(c)!.prims[0]).pts;
      expect(pts[6][0]).toBeLessThan(pts[0][0]); // les premiers points vont vers la gauche
    }
  });
  test("un prénom s'écrit en capitales, accents compris ; un caractère sans modèle l'écarte", () => {
    // prénoms inventés seulement (section 0 de PROJECT_CONTEXT.md)
    expect(prenomEnCapitales("Léa")).toEqual({ texte: "LÉA", caracteres: ["L", "É", "A"] });
    expect(prenomEnCapitales(" élio ")!.caracteres).toEqual(["É", "L", "I", "O"]);
    expect(prenomEnCapitales("Léa-Lou")!.caracteres).toEqual(["L", "É", "A", "-", "L", "O", "U"]);
    expect(prenomEnCapitales("Essaï")!.caracteres).toEqual(["E", "S", "S", "A", "Ï"]);
    expect(prenomEnCapitales("Læa")).toBeNull();
    expect(prenomEnCapitales("Nina 2")).toBeNull();
    expect(prenomEnCapitales("   ")).toBeNull();
  });
  test("un prénom tapé avec un accent séparé, ou un tiret typographique, s'écrit pareil", () => {
    expect(prenomEnCapitales("E\u0301lio")!.caracteres).toEqual(["É", "L", "I", "O"]);
    expect(prenomEnCapitales("Léa\u2013Lou")!.texte).toBe("LÉA-LOU");
  });
});

describe("la correction", () => {
  test("le modèle suivi exactement : chaque caractère réussi, chaque trait dans le bon sens", () => {
    for (const c of TOUS) {
      const g = glyphe(c)!;
      const n = noter(g, encreModele(c), TOL, NEED);
      expect({ c, ok: reussi(n), precision: n.precision > 0.99 }).toEqual({ c, ok: true, precision: true });
      g.prims.forEach((p, i) => { if (p.t !== "dot" && echantillon(p).longueur > 12) expect({ c, i, sens: n.sens[i] > 0.8 }).toEqual({ c, i, sens: true }); });
    }
  });
  test("chaque trait fait à l'envers : réussi quand même (le sens est montré, pas exigé), et le sens est repéré", () => {
    for (const c of TOUS) {
      const g = glyphe(c)!;
      const n = noter(g, envers(encreModele(c)), TOL, NEED);
      expect({ c, ok: reussi(n) }).toEqual({ c, ok: true });
      g.prims.forEach((p, i) => { if (p.t !== "dot" && echantillon(p).longueur > 12) expect({ c, i, sens: n.sens[i] < -0.8 }).toEqual({ c, i, sens: true }); });
    }
  });
  test("un doigt qui tremble un peu et passe un peu à côté réussit encore (encre dense, comme un vrai doigt)", () => {
    for (const c of TOUS) {
      const n = noter(glyphe(c)!, trembler(decaler(encreModele(c), 2.5, -2), 2, c.charCodeAt(0)), TOL, NEED);
      expect({ c, ok: reussi(n) }).toEqual({ c, ok: true });
    }
  });
  test("un doigt qui longe le bord du corps pâle (5 unités à côté) réussit encore", () => {
    for (const c of ["L", "E", "A", "O", "S", "1", "2", "5", "8"]) {
      for (const [dx, dy] of [[5, 0], [0, 5], [-5, 0]]) {
        const n = noter(glyphe(c)!, decaler(encreModele(c), dx, dy), TOL, NEED);
        expect({ c, dx, dy, ok: reussi(n) }).toEqual({ c, dx, dy, ok: true });
      }
    }
  });
  test("chaque trait repassé trois fois, ou fait en deux morceaux : réussi (ce n'est pas un gribouillis)", () => {
    for (const c of ["E", "O", "S", "8", "2"]) {
      const trois = encreModele(c).flatMap((t) => [t, t.slice().reverse(), t]);
      expect({ c, ok: reussi(noter(glyphe(c)!, trois, TOL, NEED)) }).toEqual({ c, ok: true });
      const moities = encreModele(c).flatMap((t) => [t.slice(0, Math.ceil(t.length / 2) + 1), t.slice(Math.ceil(t.length / 2))]);
      expect({ c, ok: reussi(noter(glyphe(c)!, moities, TOL, NEED)) }).toEqual({ c, ok: true });
    }
  });
  test("un O commencé trois fois à moitié, puis fait en entier : réussi", () => {
    const o = encreModele("O")[0];
    const n = noter(glyphe("O")!, [o.slice(0, 70), o.slice(0, 60), o.slice(0, 75), o], TOL, NEED);
    expect(reussi(n)).toBe(true);
  });
  test("un tracé posé trop loin ne réussit pas", () => {
    for (const c of ["L", "O", "A", "S", "2", "8"]) {
      const n = noter(glyphe(c)!, decaler(encreModele(c), 3 * TOL, 0), TOL, NEED);
      expect({ c, ok: reussi(n) }).toEqual({ c, ok: false });
    }
  });
  test("un gribouillis ne réussit pas, et la correction dit pourquoi quand tous les traits sont couverts", () => {
    // des allers-retours serrés sur toute la planche
    const gribouillis: Pt[][] = [Array.from({ length: 15 }, (_, k) => [[14, 14 + k * 5], [86, 16 + k * 5]] as Pt[]).flat()];
    for (const c of ["E", "O", "M", "S", "5", "8"]) expect({ c, ok: reussi(noter(glyphe(c)!, gribouillis, TOL, NEED)) }).toEqual({ c, ok: false });
    // le L bien tracé, puis un trait qui fait des allers-retours sur sa barre
    const l = encreModele("L");
    const va = [...l[1], ...l[1].slice().reverse(), ...l[1], ...l[1].slice().reverse(), ...l[1]];
    const n = noter(glyphe("L")!, [...l, va], TOL, NEED);
    expect(n.faits).toEqual([true, true]);
    expect(raison(n)).toBe("gribouillis");
    expect(reussi(n)).toBe(false);
  });
  test("taper le long des traits, sans tracer, ne fait aucun trait", () => {
    for (const c of ["L", "E", "A", "O", "S", "1", "8"]) {
      const touchers = glyphe(c)!.prims.flatMap((p) => echantillon(p).pts.filter((_, k) => k % 6 === 0).map((q) => [q, [q[0] + 0.4, q[1] + 0.3] as Pt]));
      const n = noter(glyphe(c)!, touchers, TOL, NEED);
      expect({ c, faits: n.faits.some(Boolean), ok: reussi(n) }).toEqual({ c, faits: false, ok: false });
    }
  });
  test("les points du tréma se font d'un toucher sur chacun ; l'encre de la lettre qui passe près ne les fait pas", () => {
    for (const c of ["Ë", "Ö", "Ä", "Ï", "Ü"]) {
      const sansPoints = encreModele(c).filter((t) => t.length > 1);
      expect({ c, ok: reussi(noter(glyphe(c)!, sansPoints, TOL, NEED)) }).toEqual({ c, ok: false });
    }
    // un toucher entre les deux points n'en fait aucun
    const n = noter(glyphe("Ë")!, [...encreModele("E"), [[50, 5]]], TOL, NEED);
    expect(n.faits.slice(-2)).toEqual([false, false]);
  });
  test("des hachures en travers d'un trait ne le font pas : il faut le suivre", () => {
    const hachures = Array.from({ length: 12 }, (_, k) => traitDroit([28, 14 + k * 6.5], [40, 14 + k * 6.5]));
    const n = noter(glyphe("L")!, hachures, TOL, NEED);
    expect(n.rappel[0]).toBeGreaterThan(0.75);
    expect(n.faits[0]).toBe(false);
  });
  test("un caractère voisin ne passe pas pour le bon : le 1 sans son petit trait, un C sur le O, un 3 sur le 8", () => {
    // une simple barre, sur la tige ou un peu à gauche (toujours dans le corps pâle) : le petit trait manque
    for (const x of [56, 52, 50]) expect({ x, faits: noter(glyphe("1")!, [traitDroit([x, 12], [x, 88])], TOL, NEED).faits }).toEqual({ x, faits: [false] });
    // un O tracé sur le C : le C est couvert, mais l'encre sort du modèle (raison « en trop »)
    const cO = noter(glyphe("C")!, encreModele("O"), TOL, NEED);
    expect(cO.faits).toEqual([true]);
    expect(raison(cO)).toBe("en-trop");
    expect(reussi(noter(glyphe("0")!, encreModele("6"), TOL, NEED))).toBe(false);
    expect(noter(glyphe("O")!, encreModele("C"), TOL, NEED).faits).toEqual([false]);
    expect(noter(glyphe("8")!, encreModele("3"), TOL, NEED).faits).toEqual([false]);
    expect(reussi(noter(glyphe("D")!, encreModele("B"), TOL, NEED))).toBe(false);
  });
  test("seuls les traits faits comptent : le L sans sa barre n'est pas fini", () => {
    const n = noter(glyphe("L")!, encreModele("L").slice(0, 1), TOL, NEED);
    expect(n.faits).toEqual([true, false]);
    expect(reussi(n)).toBe(false);
  });
  test("un trait d'encre loin du modèle a une précision faible (il s'efface) ; un trait sur le modèle, forte", () => {
    const g = glyphe("E")!;
    expect(precisionTrait(g, [[90, 90], [95, 70], [92, 40]], TOL)).toBeLessThan(0.35);
    expect(precisionTrait(g, encreModele("E")[0], TOL)).toBeGreaterThan(0.95);
  });
  test("le sens d'un rond (O, 0) et du 8 se lit en faisant le tour", () => {
    for (const c of ["O", "0", "8"]) {
      const p = glyphe(c)!.prims[0];
      expect(sensSur(p, encreModele(c), TOL)).toBeGreaterThan(0.8);
      expect(sensSur(p, envers(encreModele(c)), TOL)).toBeLessThan(-0.8);
    }
  });
  test("le sens est inconnu quand trop peu d'encre passe sur le trait", () => {
    expect(sensSur(glyphe("I")!.prims[0], [[[50, 12], [50, 14]]], TOL)).toBe(0);
  });
  test("un doigt posé sur un trait à faire est près du modèle ; posé à côté, loin", () => {
    const g = glyphe("H")!;
    expect(distanceAuModele(g, [28, 40])).toBeLessThan(2);
    expect(distanceAuModele(g, [50, 90])).toBeGreaterThan(15);
    expect(distanceAuModele(g, [28, 24], [1, 2])).toBeGreaterThan(15); // le premier trait n'est plus à faire
  });
});

// Validation finale de la livraison 6 (retour du propriétaire, 29 décembre : « l'ordre d'écriture du N est contre-intuitif ») :
// l'ordre et le sens des traits, d'après la planche des « ductus » de l'Éducation nationale (« Modèles d'écriture
// scolaire », DGESCO, juin 2013, page 21), et, là où l'école montre aussi un autre ordre, celui qu'on a gardé.
describe("l'ordre et le sens des traits", () => {
  const FLECHES: Record<string, string> = { "0,-1": "↑", "0,1": "↓", "1,0": "→", "-1,0": "←", "1,1": "↘", "-1,1": "↙", "1,-1": "↗", "-1,-1": "↖" };
  const signe = (v: number) => (Math.abs(v) < 6 ? 0 : Math.sign(v));
  const fleche = (a: Pt, b: Pt) => FLECHES[`${signe(b[0] - a[0])},${signe(b[1] - a[1])}`];
  /** Les gestes d'un trait droit ou à coins : une flèche par morceau. */
  const gestes = (c: string) => glyphe(c)!.prims.map((p) => { const e = echantillon(p); return e.morceaux.map(([a, b]) => fleche(e.pts[a], e.pts[b])).join(""); });
  const bouts = (c: string, k: number) => { const pts = echantillon(glyphe(c)!.prims[k]).pts; return { de: pts[0], a: pts[pts.length - 1] }; };

  test("les lettres aux traits droits : chaque trait dans l'ordre et dans le sens de l'école", () => {
    const attendu: Record<string, string[]> = {
      A: ["↙", "↘", "→"], E: ["↓", "→", "→", "→"], F: ["↓", "→", "→"], H: ["↓", "↓", "→"], I: ["↓"], K: ["↓", "↙↘"], L: ["↓", "→"],
      M: ["↓", "↘↗↓"], N: ["↓", "↘↑"], T: ["↓", "→"], V: ["↘↗"], W: ["↘↗↘↗"], X: ["↘", "↙"], Y: ["↘", "↙", "↓"], Z: ["→↙→"],
      "1": ["↗↓"], "4": ["↙→", "↓"], "7": ["→↙"],
    };
    for (const [c, g] of Object.entries(attendu)) expect({ c, g: gestes(c) }).toEqual({ c, g });
  });
  test("le N : le trait debout, puis, sans lever le doigt, le trait penché et le trait debout qui remonte", () => {
    expect(glyphe("N")!.prims).toHaveLength(2);
    const { de, a } = bouts("N", 1);
    expect(de).toEqual(bouts("N", 0).de); // il repart d'en haut, à gauche
    expect(a[0]).toBeGreaterThan(65); expect(a[1]).toBeLessThan(15); // et il finit en haut, à droite
  });
  test("les barres du E et du F se font de haut en bas ; la barre du H en dernier ; le trait debout du T d'abord", () => {
    expect(glyphe("E")!.prims.slice(1).map((p) => depart(p).pt[1])).toEqual([12, 50, 88]);
    expect(glyphe("F")!.prims.slice(1).map((p) => depart(p).pt[1])).toEqual([12, 50]);
    expect(gestes("H")[2]).toBe("→"); expect(bouts("H", 0).de[0]).toBeLessThan(bouts("H", 1).de[0]);
    expect(gestes("T")[0]).toBe("↓");
  });
  test("les lettres rondes : le trait debout d'abord, les ventres de haut en bas, les ronds vers la gauche", () => {
    for (const c of ["B", "D", "P", "R"]) {
      expect({ c, debout: gestes(c)[0] }).toEqual({ c, debout: "↓" });
      const { de, a } = bouts(c, 1);
      expect({ c, haut: de[1] < 13, descend: a[1] > de[1] + 30 }).toEqual({ c, haut: true, descend: true });
    }
    expect(bouts("B", 2).de[1]).toBeGreaterThan(bouts("B", 1).de[1]); // le petit ventre du haut, puis celui du bas
    expect(bouts("R", 2).a).toEqual([72, 88]);
    for (const c of ["C", "G", "S"]) { const { de } = bouts(c, 0); expect({ c, droite: de[0] > 65, haut: de[1] < 30 }).toEqual({ c, droite: true, haut: true }); }
    for (const c of ["C", "G", "O", "Q", "S", "0", "6", "8", "9"]) {
      const pts = echantillon(glyphe(c)!.prims[0]).pts;
      expect({ c, gauche: pts[14][0] < pts[0][0] }).toEqual({ c, gauche: true });
    }
    for (const c of ["2", "3"]) { const pts = echantillon(glyphe(c)!.prims[0]).pts; expect({ c, droite: pts[14][0] > pts[0][0] }).toEqual({ c, droite: true }); }
    expect(bouts("U", 0).de[0]).toBeLessThan(bouts("U", 0).a[0]); // de gauche à droite
    expect(bouts("J", 0).a[0]).toBeLessThan(bouts("J", 0).de[0]); // le crochet du J tourne vers la gauche
  });
  test("lever le doigt à chaque coin, ou tracer tous les traits de haut en bas, reste juste et sans remarque", () => {
    for (const c of ["K", "M", "N", "V", "W", "Z", "1", "4", "7"]) {
      const g = glyphe(c)!;
      const coupes = g.prims.map((p) => { const e = echantillon(p); return e.morceaux.map(([a, b]) => e.pts.slice(a, b + 1)); });
      const leves = coupes.flat();
      const descendants = leves.map((t) => (t[0][1] > t[t.length - 1][1] + 5 ? t.slice().reverse() : t));
      for (const [facon, encre] of [["levés", leves], ["de haut en bas", descendants]] as const) {
        const n = noter(g, trembler([...encre], 1, c.charCodeAt(0)), TOL, NEED);
        expect({ c, facon, ok: reussi(n), envers: n.sens.some((x) => x < -0.4) }).toEqual({ c, facon, ok: true, envers: false });
      }
    }
  });
  test("de droite à gauche, sans lever le doigt : réussi, et l'envers est repéré (le crayon remontre, sans erreur)", () => {
    for (const c of ["V", "W", "Z"]) {
      const n = noter(glyphe(c)!, envers(encreModele(c)), TOL, NEED);
      expect({ c, ok: reussi(n), envers: n.sens[0] < -0.8 }).toEqual({ c, ok: true, envers: true });
    }
  });
  test("un morceau oublié : la lettre n'est pas finie (le N sans son dernier trait, le M sans sa pointe, le V à moitié)", () => {
    for (const c of ["K", "M", "N", "V", "W", "Z"]) {
      const g = glyphe(c)!, k = g.prims.length - 1, e = echantillon(g.prims[k]);
      e.morceaux.forEach((_, sans) => {
        const encre = [...encreModele(c).slice(0, k), ...e.morceaux.filter((_, j) => j !== sans).map(([a, b]) => e.pts.slice(a, b + 1))];
        expect({ c, sans, ok: reussi(noter(g, encre, TOL, NEED)) }).toEqual({ c, sans, ok: false });
      });
    }
  });
  test("un trait à coins se note morceau par morceau : un M écrit sur le N ne passe pas", () => {
    const n = glyphe("N")!, m = echantillon(glyphe("M")!.prims[1]).pts, etroit = m.map(([x, y]) => [28 + ((x - 22) * 44) / 56, y] as Pt);
    const debout = echantillon(n.prims[0]).pts as Pt[], note = noter(n, [debout, etroit], 9, 0.75);
    expect(note.faits).toEqual([true, false]);
    expect(note.morceaux[1]).toEqual([false, true]); // la barre penchée du N n'est pas faite ; le trait debout de droite, si
    // la barre penchée seule, puis la montée : l'une après l'autre
    const [a, b] = echantillon(n.prims[1]).morceaux.map(([i, j]) => echantillon(n.prims[1]).pts.slice(i, j + 1) as Pt[]);
    expect(noter(n, [debout, a], 9, 0.75).morceaux).toEqual([[true], [true, false]]);
    expect(noter(n, [debout, a, b], 9, 0.75).faits).toEqual([true, true]);
  });
  test("tout à l'encre mais en petits bouts : couvert, pas fait ; un C sur le O, une moitié de S : pas couverts", () => {
    const s = glyphe("S")!, pts = echantillon(s.prims[0]).pts as Pt[], bouts = Array.from({ length: 6 }, (_, i) => pts.slice(Math.round((i * (pts.length - 1)) / 6), Math.round(((i + 1) * (pts.length - 1)) / 6) + 1));
    const n = noter(s, bouts, 9, 0.75);
    expect([n.couverts, n.faits, enPetitsBouts(n), reussi(n)]).toEqual([[true], [false], true, false]);
    expect(enPetitsBouts(noter(s, [pts], 9, 0.75))).toBe(false); // d'un seul geste : c'est fait
    expect(enPetitsBouts(noter(s, bouts.slice(0, 4), 9, 0.75))).toBe(false);
    expect(noter(glyphe("O")!, [echantillon(glyphe("C")!.prims[0]).pts as Pt[]], 9, 0.75).couverts).toEqual([false]);
    // des touchers le long du trait ne le couvrent pas
    expect(noter(s, pts.filter((_, i) => i % 4 === 0).map((p) => [p] as Pt[]), 9, 0.75).couverts).toEqual([false]);
  });
  test("écrits en miroir sur leur modèle, le S, le 6, le N, le Z, le J, le C, le 3 et le 7 ne passent pas", () => {
    for (const c of ["S", "6", "N", "Z", "J", "C", "G", "L", "E", "R", "3", "7", "9", "4"]) {
      const g = glyphe(c)!, traits = g.prims.map((p) => echantillon(p).pts), xs = traits.flat().map((q) => q[0]), bords = Math.min(...xs) + Math.max(...xs);
      const miroir = traits.map((t) => t.map(([x, y]) => [bords - x, y] as Pt)).filter((t) => precisionTrait(g, t, 9) >= 0.35);
      expect({ c, reussi: reussi(noter(g, miroir, 9, 0.75)) }).toEqual({ c, reussi: false });
    }
  });
  test("une flèche montre le sens de chaque morceau : la fin du N descend, puis remonte", () => {
    const sens = (c: string, k: number) => reperes(glyphe(c)!.prims[k]).map(({ dir }) => fleche([0, 0], [dir[0] * 20, dir[1] * 20]));
    expect(sens("N", 1)).toEqual(["↘", "↑"]);
    expect(sens("M", 1)).toEqual(["↘", "↗", "↓"]);
    expect(sens("Z", 0)).toEqual(["→", "↙", "→"]);
    expect(sens("I", 0)).toEqual(["↓", "↓"]); // un long trait droit : deux flèches, comme avant
    for (const c of TOUS) for (const p of glyphe(c)!.prims) for (const { pt } of reperes(p)) expect(distanceAuModele(glyphe(c)!, pt)).toBeLessThan(0.1);
  });
});

describe("écrire sans modèle : reconnaître un chiffre", () => {
  const chiffres = LISTE_CHIFFRES.map((c) => glyphe(c)!);
  test("chaque chiffre, écrit plus petit, ailleurs et en tremblant, est reconnu comme lui-même", () => {
    for (const c of LISTE_CHIFFRES) {
      const encre = trembler(encreModele(c).map((t) => t.map(([x, y]) => [20 + x * 0.5, 30 + y * 0.6] as Pt)), 1.2, 7);
      const r = reconnaitre(encre, chiffres);
      expect({ c, premier: r[0].id }).toEqual({ c, premier: c });
    }
  });
  test("un chiffre à l'envers dans le sens du tracé reste reconnu (seule la forme compte)", () => {
    expect(reconnaitre(envers(encreModele("3")), chiffres)[0].id).toBe("3");
  });
});
