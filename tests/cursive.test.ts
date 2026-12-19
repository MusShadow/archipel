import { describe, expect, test } from "bun:test";
import { CORPS_MAX, FAMILLES_CURSIVES, LETTRES_CURSIVES, MI, cursiveSurPlanche, lettreCursive, motCursif } from "../src/cursive";
import { echantillon, noter, raisonCursive, reussiCursive, type Glyphe } from "../src/traces";
import type { Pt } from "../src/drawings";

// Livraison 6, lot 1 : l'écriture cursive (D26, avancée au lot 1 par le propriétaire). Les modèles des 26 minuscules
// attachées, l'assemblage d'un mot, la pose sur la planche, et la correction où le sens et l'ordre comptent.
const encre = (g: Glyphe): Pt[][] => g.prims.map((p) => (p.t === "dot" ? [[p.x, p.y]] : echantillon(p).pts.slice()));
const NEED = 0.75;

describe("les modèles de la cursive", () => {
  test("les 26 minuscules et le é existent ; les familles d'Éduscol les rangent toutes, une fois chacune", () => {
    expect(LETTRES_CURSIVES.slice().sort().join("")).toBe("abcdefghijklmnopqrstuvwxyz");
    for (const c of [...LETTRES_CURSIVES, "é"]) expect(lettreCursive(c)).not.toBeNull();
    const familles = Object.values(FAMILLES_CURSIVES).flat();
    expect(familles.slice().sort().join("")).toBe("abcdefghijklmnopqrstuvwxyz");
    expect(FAMILLES_CURSIVES.boucle).toEqual(["e", "l", "i", "u", "t", "b", "f"]);
    expect(lettreCursive("A")).toBeNull();
  });
  test("attaques et sorties à mi-hauteur du corps ; sorties hautes pour b, o, v, w", () => {
    for (const c of LETTRES_CURSIVES) {
      const l = lettreCursive(c)!;
      if (!l.rond) expect({ c, entree: l.entree[1] }).toEqual({ c, entree: MI });
      if (c === "x") continue; // le x finit son deuxième arc à part (son trait principal s'arrête en bas)
      expect({ c, sortie: l.sortie[1] }).toEqual({ c, sortie: ["b", "o", "v", "w"].includes(c) ? -100 : MI });
    }
  });
  test("les ronds partent d'en haut à droite (vers 2 heures) et tournent vers la gauche", () => {
    for (const c of FAMILLES_CURSIVES.ronds) {
      const l = lettreCursive(c)!;
      expect(l.rond).toBe(true);
      expect(l.entree[1]).toBeLessThan(-75); // en haut
      const pts = echantillon({ t: "path", d: l.corps }).pts;
      expect({ c, gauche: pts[8][0] < pts[0][0] }).toEqual({ c, gauche: true });
    }
  });
  test("hauteurs : boucles à -300 (b, f, h, k, l), t et d à -200, jambages à +200 (f, g, j, p, q, y, z)", () => {
    for (const c of LETTRES_CURSIVES) {
      const l = lettreCursive(c)!;
      const haut = "bfhkl".includes(c) ? -300 : "td".includes(c) ? -200 : -100;
      const bas = "fgjpqyz".includes(c) ? 200 : 0;
      expect({ c, haut: l.haut, bas: l.bas }).toEqual({ c, haut, bas });
    }
  });
  test("la descente des boucles est droite (Éduscol) : l, b, h, k descendent à la verticale", () => {
    for (const c of ["l", "b", "h", "k"]) expect({ c, droite: /L28 (-40|0)/.test(lettreCursive(c)!.corps) }).toEqual({ c, droite: true });
  });
});

describe("un mot : les lettres se lient", () => {
  test("chaque lettre (avec sa liaison) commence là où la précédente finit", () => {
    for (const mot of ["le", "la", "lune", "papa", "maman", "bébé", "vélo", "école", "pomme", "bol", "hibou", "kiwi", "oui", "dodo"]) {
      const m = motCursif(mot)!;
      const principaux = m.traits.slice(0, [...mot].length);
      for (let k = 1; k < principaux.length; k++) {
        const fin = echantillon({ t: "path", d: principaux[k - 1] }).pts.at(-1)!;
        const debut = echantillon({ t: "path", d: principaux[k] }).pts[0];
        expect({ mot, k, ecart: Math.hypot(fin[0] - debut[0], fin[1] - debut[1]) < 0.5 }).toEqual({ mot, k, ecart: true });
      }
    }
  });
  test("les points, les barres et les accents viennent après le mot, dans l'ordre des lettres", () => {
    const m = motCursif("tutu")!;
    expect(m.traits).toHaveLength(6); // quatre lettres, puis les deux barres des t
    expect(m.lettres).toEqual([0, 1, 2, 3, 0, 2]);
    expect(motCursif("bébé")!.lettres).toEqual([0, 1, 2, 3, 1, 3]);
  });
  test("un caractère sans modèle écarte le mot", () => {
    expect(motCursif("ça")).toBeNull();
    expect(motCursif("")).toBeNull();
  });
});

describe("sur la planche", () => {
  test("chaque lettre tient dans le cadre, avec ses lignes d'écriture et une tolérance à sa mesure", () => {
    for (const c of [...LETTRES_CURSIVES, "é"]) {
      const g = cursiveSurPlanche(c)!;
      expect(g.cursive).toBe(true);
      for (const p of g.prims) for (const [x, y] of p.t === "dot" ? [[p.x, p.y]] : echantillon(p).pts) {
        expect({ c, dedans: x >= 6 && x <= 94 && y >= 6 && y <= 94 }).toEqual({ c, dedans: true });
      }
      expect(g.corps).toBeLessThanOrEqual(CORPS_MAX);
      expect({ c, tol: g.tol >= 4.5 && g.tol <= 9 }).toEqual({ c, tol: true });
      const types = g.lignes.map((l) => l.type);
      expect(types).toContain("ligne");
      expect(types).toContain("corps");
      expect({ c, boucle: types.includes("boucle") }).toEqual({ c, boucle: "bfhkltd".includes(c) });
    }
  });
  test("une lettre sans boucle ne devient pas géante : le corps du e fait au plus 40 unités", () => {
    const e = cursiveSurPlanche("e")!, l = cursiveSurPlanche("l")!;
    expect(e.corps).toBe(CORPS_MAX);
    expect(l.corps).toBeLessThan(e.corps);
    expect(l.tol).toBeLessThan(e.tol);
  });
});

describe("la correction en cursive : le sens et l'ordre comptent", () => {
  test("chaque lettre suivie exactement, dans l'ordre et dans le sens : réussie", () => {
    for (const c of [...LETTRES_CURSIVES, "é"]) {
      const g = cursiveSurPlanche(c)!;
      const n = noter(g, encre(g), g.tol, NEED);
      const ordre = g.prims.map((_, i) => i);
      expect({ c, ok: reussiCursive(n, ordre), raison: raisonCursive(n, ordre) }).toEqual({ c, ok: true, raison: null });
    }
  });
  test("le pont du n et la tige du a repassent sur eux-mêmes : leur sens se lit quand même", () => {
    for (const c of ["n", "m", "a", "d", "h", "p"]) {
      const g = cursiveSurPlanche(c)!;
      expect({ c, sens: noter(g, encre(g), g.tol, NEED).sens[0] }).toEqual({ c, sens: 1 });
    }
  });
  test("une lettre tracée à l'envers : les traits sont faits, mais elle n'est pas réussie (raison « envers »)", () => {
    for (const c of ["e", "l", "a", "n", "o", "f"]) {
      const g = cursiveSurPlanche(c)!;
      const n = noter(g, encre(g).map((t) => t.slice().reverse()), g.tol, NEED);
      expect({ c, faits: n.faits.every(Boolean), raison: raisonCursive(n, g.prims.map((_, i) => i)) }).toEqual({ c, faits: true, raison: "envers" });
    }
  });
  test("le point du i ou la barre du t avant la lettre : pas réussi (raison « ordre »)", () => {
    for (const c of ["i", "t"]) {
      const g = cursiveSurPlanche(c)!;
      const n = noter(g, encre(g), g.tol, NEED);
      expect({ c, raison: raisonCursive(n, [1, 0]) }).toEqual({ c, raison: "ordre" });
    }
  });
  test("un doigt qui tremble un peu réussit encore, à la tolérance de la lettre", () => {
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
    for (const c of FAMILLES_CURSIVES.boucle) {
      const g = cursiveSurPlanche(c)!;
      const a = g.tol * 0.25;
      const n = noter(g, encre(g).map((t) => t.map(([x, y]) => [x + a + r() * a, y - a + r() * a] as Pt)), g.tol, NEED);
      expect({ c, ok: reussiCursive(n, g.prims.map((_, i) => i)) }).toEqual({ c, ok: true });
    }
  });
  test("une capitale tracée sur le modèle cursif ne passe pas pour lui (un L sur le l)", () => {
    const g = cursiveSurPlanche("l")!;
    const L: Pt[][] = [[[40, 10], [40, 90]], [[40, 90], [70, 90]]].map((t) => echantillon({ t: "path", d: `M${t[0][0]} ${t[0][1]} L${t[1][0]} ${t[1][1]}` }).pts);
    expect(reussiCursive(noter(g, L, g.tol, NEED), [0])).toBe(false);
  });
});
