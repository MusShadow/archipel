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
      expect({ c, ok: reussiCursive(n, g, encre(g), g.tol), raison: raisonCursive(n, g, encre(g), g.tol) }).toEqual({ c, ok: true, raison: null });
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
      const inverse = encre(g).map((t) => t.slice().reverse());
      const n = noter(g, inverse, g.tol, NEED);
      expect({ c, faits: n.faits.every(Boolean), raison: raisonCursive(n, g, inverse, g.tol) }).toEqual({ c, faits: true, raison: "envers" });
    }
  });
  test("le point du i ou la barre du t avant la lettre : pas réussi (raison « ordre »)", () => {
    for (const c of ["i", "t"]) {
      const g = cursiveSurPlanche(c)!;
      const avant = encre(g).slice().reverse(); // le point (ou la barre), puis la lettre
      const n = noter(g, avant, g.tol, NEED);
      expect({ c, raison: raisonCursive(n, g, avant, g.tol) }).toEqual({ c, raison: "ordre" });
    }
  });
  test("un doigt qui tremble un peu réussit encore, à la tolérance de la lettre", () => {
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
    for (const c of FAMILLES_CURSIVES.boucle) {
      const g = cursiveSurPlanche(c)!;
      const a = g.tol * 0.25;
      const trem = encre(g).map((t) => t.map(([x, y]) => [x + a + r() * a, y - a + r() * a] as Pt));
      const n = noter(g, trem, g.tol, NEED);
      expect({ c, ok: reussiCursive(n, g, trem, g.tol) }).toEqual({ c, ok: true });
    }
  });
  // relecture du lot 1 : un rond tourné vers la droite passait ; une lettre reprise après coup était refusée
  const versPlanche = (g: Glyphe & { corps: number }, depart: Pt, d: string): Pt[] => {
    const k = g.corps / 100, p0 = echantillon(g.prims[0]).pts[0];
    return echantillon({ t: "path", d }).pts.map(([x, y]) => [p0[0] - depart[0] * k + x * k, p0[1] - depart[1] * k + y * k] as Pt);
  };
  const verdict = (g: Glyphe & { tol: number }, traits: Pt[][]) => {
    const n = noter(g, traits, g.tol, NEED);
    return reussiCursive(n, g, traits, g.tol) ? "réussi" : raisonCursive(n, g, traits, g.tol);
  };
  test("un rond qui tourne vers la droite est refusé (raison « rond »), même parti à 2 heures ; commencé ailleurs mais vers la gauche, il passe", () => {
    const o = cursiveSurPlanche("o")!, a = cursiveSurPlanche("a")!, d = cursiveSurPlanche("d")!;
    expect(verdict(o, [versPlanche(o, [72, -86], "M72 -86 C76 -74 76 -60 76 -50 C76 -20 62 0 44 0 C26 0 12 -20 12 -50 C12 -78 24 -100 44 -100 C54 -100 64 -96 72 -86 C80 -94 90 -99 100 -100")])).toBe("rond");
    expect(verdict(a, [versPlanche(a, [72, -86], "M72 -86 C76 -74 76 -60 74 -50 C70 -20 58 0 42 0 C26 0 12 -20 12 -50 C12 -78 24 -100 44 -100 C56 -100 68 -96 76 -100 L76 -35 C76 -12 84 0 98 0 C110 0 121 -18 129 -45")])).toBe("rond");
    expect(verdict(d, [versPlanche(d, [72, -86], "M72 -86 C76 -74 76 -60 74 -50 C70 -20 58 0 42 0 C26 0 12 -20 12 -50 C12 -78 24 -100 44 -100 C56 -100 70 -110 78 -200 L78 -35 C78 -12 86 0 100 0 C112 0 123 -18 131 -45")])).toBe("rond");
    expect(verdict(o, [versPlanche(o, [72, -86], "M44 -100 C24 -100 12 -78 12 -50 C12 -20 26 0 44 0 C62 0 76 -20 76 -50 C76 -74 66 -92 56 -98 C70 -97 86 -99 100 -100")])).toBe("réussi");
  });
  test("dans un mot d'un seul trait, le rond d'une lettre tourné à l'envers est vu ; le mot exact passe", () => {
    const inverse = (pts: Pt[]) => {
      let bj = -1, bk = -1;
      for (let j = 0; j < pts.length; j++) for (let k = j + 30; k < pts.length; k++) if (Math.hypot(pts[j][0] - pts[k][0], pts[j][1] - pts[k][1]) < 3 && k - j > bk - bj) { bj = j; bk = k; }
      return [...pts.slice(0, bj), ...pts.slice(bj, bk + 1).reverse(), ...pts.slice(bk + 1)];
    };
    for (const [mot, l] of [["dodo", 1], ["moto", 1], ["école", 2]] as const) {
      const g = cursiveSurPlanche(mot)!;
      const lettres = g.prims.filter((_, i) => !g.apres![i]).map((p) => echantillon(p).pts);
      const apres = g.prims.filter((_, i) => g.apres![i]).map((p) => (p.t === "dot" ? [[p.x, p.y]] as Pt[] : echantillon(p).pts));
      expect({ mot, v: verdict(g, [lettres.flat(), ...apres]) }).toEqual({ mot, v: "réussi" });
      expect({ mot, v: verdict(g, [lettres.map((t, i) => (i === l ? inverse(t) : t)).flat(), ...apres]) }).toEqual({ mot, v: "rond" });
    }
  });
  test("un doigt qui dérive un peu ne fait jamais dire « à l'envers » (mots d'un seul trait)", () => {
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (const mot of ["dodo", "lune", "nuit", "moto", "a", "o"]) {
      const g = cursiveSurPlanche(mot)!;
      const corps = g.prims.filter((_, i) => !g.apres![i]).flatMap((p) => echantillon(p).pts);
      for (let k = 0; k < 25; k++) {
        let dx = 0, dy = 0;
        const t = corps.map(([x, y]) => { dx = 0.97 * dx + (r() - 0.5) * 2; dy = 0.97 * dy + (r() - 0.5) * 2; return [x + 3 + dx, y + dy] as Pt; });
        expect({ mot, k, envers: noter(g, [t], g.tol, NEED).sens.some((x) => x < 0) }).toEqual({ mot, k, envers: false });
      }
    }
  });
  test("une lettre faite en deux ou trois morceaux, dans le bon sens, passe ; à l'envers, elle est refusée (deuxième relecture)", () => {
    const decoupe = (t: Pt[], coupes: number[]) => { const b = [0, ...coupes.map((c) => Math.round(t.length * c)), t.length]; return b.slice(1).map((e, i) => t.slice(Math.max(0, b[i] - (i ? 1 : 0)), e)); };
    for (const coupes of [[0.5], [0.33, 0.66], [0.25, 0.6]]) for (const c of [...LETTRES_CURSIVES, "é", "lune", "école", "pomme", "menu"]) {
      const g = cursiveSurPlanche(c)!;
      const droit = g.prims.flatMap((p) => (p.t === "dot" ? [[[p.x, p.y]] as Pt[]] : decoupe(echantillon(p).pts.slice(), coupes)));
      expect({ c, coupes, v: verdict(g, droit) }).toEqual({ c, coupes, v: "réussi" });
      if (c.length > 1) continue;
      const envers = g.prims.flatMap((p) => (p.t === "dot" ? [[[p.x, p.y]] as Pt[]] : decoupe(echantillon(p).pts.slice().reverse(), coupes)));
      expect({ c, coupes, v: verdict(g, envers) }).toEqual({ c, coupes, v: "envers" });
    }
  });
  test("une lettre reprise après coup passe ; le point, la barre ou l'accent avant la fin du mot non (Éduscol)", () => {
    const lit = cursiveSurPlanche("lit")!;
    const L = lit.prims.map((p) => (p.t === "dot" ? [[p.x, p.y]] as Pt[] : echantillon(p).pts));
    const mot = L.slice(0, 3).map((t, i) => (i === 1 ? t.map(([x, y]) => [x, y + 9] as Pt) : t)).flat(); // le i trop bas
    expect(verdict(lit, [mot, ...L.slice(3), L[1]])).toBe("réussi"); // le point, la barre, puis le i repris
    const t = cursiveSurPlanche("t")!, pt = echantillon(t.prims[0]).pts, barre = echantillon(t.prims[1]).pts;
    expect(verdict(t, [pt.slice(0, Math.round(pt.length * 0.8)), barre, pt.slice(Math.round(pt.length * 0.75))])).toBe("réussi");
    const il = cursiveSurPlanche("il")!;
    const I = il.prims.map((p) => (p.t === "dot" ? [[p.x, p.y]] as Pt[] : echantillon(p).pts));
    expect(verdict(il, [I[0], I[2], I[1]])).toBe("ordre"); // i, son point, puis l : le point avant la fin du mot
    expect(verdict(il, [[...I[0], ...I[1]], I[2]])).toBe("réussi");
    const velo = cursiveSurPlanche("vélo")!;
    const V = velo.prims.map((p) => echantillon(p).pts);
    expect(verdict(velo, V)).toBe("réussi"); // lettre après lettre, l'accent à la fin (la boucle du l passe près de lui)
  });
  test("une capitale tracée sur le modèle cursif ne passe pas pour lui (un L sur le l)", () => {
    const g = cursiveSurPlanche("l")!;
    const L: Pt[][] = [[[40, 10], [40, 90]], [[40, 90], [70, 90]]].map((t) => echantillon({ t: "path", d: `M${t[0][0]} ${t[0][1]} L${t[1][0]} ${t[1][1]}` }).pts);
    expect(reussiCursive(noter(g, L, g.tol, NEED), g, L, g.tol)).toBe(false);
  });
});
