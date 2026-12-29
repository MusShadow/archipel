import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Retours de l'essai sur l'iPad (novembre 2026), lot B : plus d'objets dans les jeux, et chacun revient le moins souvent
// possible d'un jour à l'autre (le grand tri, flotte ou coule, le marché, le goûter), les métiers redessinés, la décharge.
const { memoireObjets, objetsCle, MEMOIRE } = await import("../src/host");
const { normalize } = await import("../src/services");
const { makeRng } = await import("../src/core");
const { _triData, tri } = await import("../src/activities/tri");
const { TART } = await import("../src/activities/tri_art");
const { OBJETS, flotte, voiceLines: flotteLignes } = await import("../src/activities/flotte");
const { FRUITS, marche, voiceLines: marcheLignes } = await import("../src/activities/marche");
const { GOURMANDISES, partage, voiceLines: partageLignes } = await import("../src/activities/partage");
const dechets = await import("../src/activities/dechets");
const { DART } = await import("../src/activities/dechets_art");
const { imageImagier } = await import("../src/imagier");
const { ELEMENTS } = await import("../src/illustrations");

const { makeTri, THINGS } = _triData;
const NATIONAL = { papiers: "jaune", cuisine: "marron", couleurs: "nationales" } as const;

// Quatre séances de six manches, à des niveaux au hasard ; avec la mémoire des objets (ou sans, pour comparer).
function seances(memoire: boolean, graine: number) {
  const r = makeRng(graine), vus: Record<string, number> = {};
  let t = 1;
  const out: string[][] = [];
  for (let s = 0; s < 4; s++) {
    const montres: string[] = [];
    for (let k = 0; k < 6; k++) {
      const it = makeTri(1 + Math.floor(r.next() * 6), r, NATIONAL, memoire ? vus : undefined);
      for (const id of it.things) { vus[id] = t++; montres.push(id); }
    }
    out.push(montres);
  }
  return out;
}

describe("le grand tri : une soixantaine de déchets, qui reviennent le moins souvent possible", () => {
  test("soixante déchets, tous dessinés, dans chaque catégorie de quoi varier", () => {
    expect(THINGS.length).toBeGreaterThanOrEqual(60);
    for (const t of THINGS) expect(TART[t.id]).toBeTruthy();
    const par = (c: string, piege = false) => THINGS.filter((t) => t.cat === c && !!t.trap === piege).length;
    for (const c of ["emballages", "papiers", "verre", "cuisine", "reste"]) expect(par(c)).toBeGreaterThanOrEqual(7);
    expect(THINGS.filter((t) => t.trap).length).toBeGreaterThanOrEqual(9);
    expect(tri.objets!({ things: ["lait", "pain"] } as any)).toEqual(["lait", "pain"]);
  });

  test("d'une séance à l'autre, les déchets déjà vus attendent leur tour", () => {
    let recouvre = 0, hasard = 0, distincts = 0, pire = 0;
    for (let g = 1; g <= 40; g++) {
      const avec = seances(true, g), sans = seances(false, g);
      recouvre += avec[1].filter((x) => avec[0].includes(x)).length / avec[1].length;
      hasard += sans[1].filter((x) => sans[0].includes(x)).length / sans[1].length;
      const tous = avec.flat();
      distincts += new Set(tous).size;
      const n: Record<string, number> = {};
      for (const x of tous) n[x] = (n[x] ?? 0) + 1;
      pire = Math.max(pire, ...Object.values(n));
    }
    // la deuxième séance reprend peu de déchets de la première : un sur quatre environ (au hasard, près d'un sur deux).
    // (Depuis la validation finale de la livraison 6, une séance en montre plus de trente sur soixante : au moins un sur
    // cinq revient forcément.)
    expect(recouvre / 40).toBeLessThan(0.3);
    expect(hasard / 40).toBeGreaterThan(0.4);
    // en quatre séances, presque tous les déchets sont passés, et aucun plus de trois fois
    expect(distincts / 40).toBeGreaterThan(55);
    expect(pire).toBeLessThanOrEqual(4);
  });

  test("la mémoire des objets : une date par objet, les plus récents seulement, gardée dans le profil", () => {
    const p: any = {};
    const m = memoireObjets(p, "tri");
    m.montrer(["lait", "pain"]);
    const avant = p.vus[objetsCle("tri")].lait;
    m.montrer(["lait"]);
    expect(p.vus["tri:objets"].lait).toBeGreaterThan(avant);
    expect(p.vus["tri:objets"].pain).toBeGreaterThan(avant);
    for (let i = 0; i < MEMOIRE + 10; i++) m.montrer([`o${i}`]);
    expect(Object.keys(p.vus["tri:objets"]).length).toBe(MEMOIRE);
    expect(p.vus["tri:objets"].lait).toBeUndefined();
    // une date « dans le futur » (horloge de l'iPad corrigée en arrière) ne fige pas la rotation
    const q: any = { vus: { "marche:objets": { pomme: Date.now() + 9e8 } } };
    memoireObjets(q, "marche").montrer(["poire"]);
    expect(q.vus["marche:objets"].poire).toBeGreaterThan(q.vus["marche:objets"].pomme);
    const d = normalize({ profiles: [{ id: "a", name: "Lou", vus: { "tri:objets": { lait: 5 } } }] });
    expect(d.profiles[0].vus).toEqual({ "tri:objets": { lait: 5 } });
  });
});

// Une manche après l'autre, comme l'hôte : ce qui vient d'être montré est retenu, avec une date toujours croissante.
function manches<I>(mod: { generate: (lv: number, ctx: any) => I; objets?: (it: I) => string[] }, n: number, lv: number, graine = 3) {
  const vus: Record<string, number> = {};
  let t = 1;
  const ctx = { profile: {}, rng: makeRng(graine), known: new Set(), now: 0, objets: vus };
  return Array.from({ length: n }, () => { const it = mod.generate(lv, ctx); for (const o of mod.objets!(it)) vus[o] = t++; return it; });
}

describe("flotte ou coule, le marché, le goûter : plus d'objets, à tour de rôle", () => {
  test("flotte ou coule : 37 objets, chacun son image et sa phrase ; une expérience nouvelle à chaque fois", () => {
    expect(OBJETS.length).toBeGreaterThanOrEqual(37);
    // (une image de l'imagier, ou un dessin de l'atelier : la balle de tennis, la pastèque entière)
    for (const o of OBJETS) expect([o.nom, !!(imageImagier(o.e) ?? ELEMENTS[`flotte/${o.e}`])]).toEqual([o.nom, true]);
    // le pronom suit le nom : « La bouée : est-ce qu'elle flotte… », « Le marteau : est-ce qu'il flotte… »
    const lignes = new Set(flotteLignes().map((x) => x.text));
    for (const o of OBJETS) {
      const pron = /^(la |l'(aimant)?)/.test(o.nom) && o.nom !== "l'aimant" ? "elle" : "il";
      if (!o.nom.startsWith("l'")) expect(lignes.has(`${o.nom.charAt(0).toUpperCase()}${o.nom.slice(1)} : est-ce qu'${pron} flotte, ou est-ce qu'${pron} coule ?`)).toBe(true);
    }
    expect(lignes.has("L'aimant : est-ce qu'il flotte, ou est-ce qu'il coule ?")).toBe(true);
    expect(lignes.has("La pomme de terre : est-ce qu'elle flotte, ou est-ce qu'elle coule ?")).toBe(true);
    // chaque niveau a de quoi faire une séance sans répéter un objet
    for (const lv of [1, 2, 3]) {
      const pool = OBJETS.filter((o) => (lv <= 1 ? o.lvl === 1 : lv === 2 ? o.lvl <= 2 : o.lvl >= 2));
      expect(pool.length).toBeGreaterThanOrEqual(lv === 1 ? 13 : 20);
      expect(pool.some((o) => o.flotte) && pool.some((o) => !o.flotte)).toBe(true);
    }
    expect(flotte.generate(1, { profile: {}, rng: makeRng(1), known: new Set(), now: 0 } as any).prompt).toMatch(/flotte, ou est-ce qu/);
    // « Surprise ! » une seule fois, et pas de surprise quand l'enfant a trouvé
    for (const t of lignes) { expect(t).not.toMatch(/Surprise ! Surprise/); expect(t).not.toMatch(/^Oui ! Surprise/); }
    expect(lignes.has("Oui ! La banane est un peu plus légère que l'eau, alors elle flotte !")).toBe(true);
    expect(lignes.has("Surprise ! La pomme flotte, mais la pomme de terre coule ! Touche ce qui s'est vraiment passé.")).toBe(true);
  });

  test("le marché : pommes, poires, oranges, à tour de rôle ; « d'oranges », jamais « de oranges »", () => {
    expect(FRUITS.map((f) => f.id)).toEqual(["pomme", "poire", "orange"]);
    for (const f of FRUITS) expect(imageImagier(f.e)).toBeTruthy();
    const suite = manches(marche as any, 6, 2).map((it: any) => it.fruit);
    expect(suite).toEqual(["pomme", "poire", "orange", "pomme", "poire", "orange"]);
    const lignes = marcheLignes().map((x) => x.text);
    for (const t of lignes) { expect(t).not.toMatch(/\bde oranges?\b/); expect(t).not.toMatch(/\b1 (pommes|poires|oranges)\b/); }
    expect(lignes).toContain("Combien d'oranges vois-tu ? Touche le bon nombre.");
    expect(lignes).toContain("Basile voudrait 7 poires. Mets 7 poires dans le panier, puis touche la coche.");
    expect(lignes).toContain("Regarde : c'est comme sur un dé. Il y a une seule orange.");
    expect(lignes).toContain("Mets d'abord 3 sacs, puis 1 poire.");
    // dix, vingt… et pas de fruit en plus : jamais « Puis 0 orange. »
    expect(lignes).toContain("Il y a 2 sacs, donc 20. Et pas d'orange en plus.");
    for (const t of lignes) expect(t).not.toMatch(/\b0 (pomme|poire|orange)/);
    // la voix dit « une poire », « vingt et une oranges » (le texte écrit en chiffres est mis en mots pour la voix)
    const clips: { say: string }[] = JSON.parse(readFileSync(join(import.meta.dir, "../voix/clips.json"), "utf8"));
    for (const c of clips) expect(c.say).not.toMatch(/\b(un|et un) (pommes?|poires?|oranges?)\b/i);
    expect(clips.some((c) => /^Oui, vingt et une oranges !$/.test(c.say))).toBe(true);
    // chaque manche que le jeu peut tirer a ses phrases dans la liste
    const dites = new Set(lignes);
    const view = { stage: { querySelector: () => null, querySelectorAll: () => [] } } as any;
    for (let lv = 1; lv <= 6; lv++) for (const it of manches(marche as any, 40, lv, lv) as any[]) {
      expect(dites.has(it.prompt)).toBe(true);
      for (const step of [2, 3, 4]) expect(dites.has(marche.hint(it, step, view))).toBe(true);
      expect(dites.has(marche.success!(it))).toBe(true);
    }
  });

  test("le goûter : biscuits, bonbons, gâteaux, à tour de rôle ; toutes les phrases sont dans la liste", () => {
    expect(GOURMANDISES.map((g) => g.id)).toEqual(["biscuit", "bonbon", "gateau"]);
    for (const g of GOURMANDISES) expect(imageImagier(g.e)).toBeTruthy();
    const suite = manches(partage as any, 6, 1).map((it: any) => it.gourmandise);
    expect(suite).toEqual(["biscuit", "bonbon", "gateau", "biscuit", "bonbon", "gateau"]);
    const dites = new Set(partageLignes().map((x) => x.text));
    expect(dites.has("Il n'y a plus de gâteaux dans la boîte. Tu peux glisser un gâteau d'une assiette à l'autre.")).toBe(true);
    expect(dites.has("Je redonne un bonbon du panier à chacun.")).toBe(true);
    const view = { stage: { querySelector: () => null } } as any;
    for (let lv = 1; lv <= 4; lv++) for (const it of manches(partage as any, 60, lv, lv) as any[]) {
      expect(dites.has(it.prompt)).toBe(true);
      for (const step of [2, 3, 4]) expect(dites.has(partage.hint(it, step, view))).toBe(true);
      expect(dites.has(partage.success!(it))).toBe(true);
    }
  });
});

describe("le voyage des déchets : la décharge, et de vrais personnages", () => {
  test("le camion des déchets qu'on ne recycle pas va à la décharge ; plus d'usine qui chauffe nulle part", () => {
    const { PLACES, ROUTE_TO, voyages } = dechets._dechetsData;
    expect(ROUTE_TO.reste).toBe("decharge");
    expect(PLACES.decharge.label).toBe("Décharge");
    expect(Object.keys(PLACES)).not.toContain("usine_chaleur");
    expect(voyages(NATIONAL as any).find((v) => v.id === "reste")!.steps).toEqual(["mouchoir", "bac_reste", "camion", "decharge"]);
    expect(DART.decharge).toBeTruthy();
    expect(DART.usine_chaleur).toBeUndefined();
    const tout = dechets.voiceLines().map((x) => x.text).join("\n");
    // vrai pour un enfant, sans être faux : une partie va à la décharge, les autres sont brûlés
    expect(tout).toContain("Beaucoup de ces déchets vont à la décharge : on les entasse, puis on les recouvre de terre. Les autres sont brûlés dans une usine.");
    expect(tout).not.toMatch(/usine qui chauffe|maisons chauffées/i);
  });

  test("l'éboueur, le pompier, le boulanger et le facteur : cou, oreilles, sourcils, mains, et l'objet de leur métier", () => {
    for (const id of ["eboueur", "pompier", "boulanger", "facteur"]) {
      const d = DART[id];
      expect(d).toContain('d="M46 31 V38 H54 V31 Z"'); // le cou
      expect((d.match(/<circle cx="(39\.3|60\.7)" cy="24\.5"/g) ?? []).length).toBe(2); // les oreilles
      expect((d.match(/<circle cx="(31\.6|68\.4)" cy="66"/g) ?? []).length).toBe(2); // les mains
      expect(d.length).toBeGreaterThan(3500);
    }
    expect(DART.pompier).toContain("#8FD3F0"); // l'eau de la lance
    expect(DART.boulanger).toContain("#D9A04F"); // les baguettes
    expect(DART.facteur).toContain("#FFD23F"); // la sacoche
  });
});
