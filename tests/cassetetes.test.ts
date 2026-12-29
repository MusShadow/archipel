// Les casse-têtes de Rico (livraison 6, lot 6) : ce qu'on range, ce qui va ensemble, la balance, les grilles, les indices, et
// l'activité. Ce qui est vrai de chaque chose est réécrit ici, à part : une ligne changée par erreur dans src/cassetetes.ts se voit.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(30000); // des milliers de tirages : plus de cinq secondes sur une machine lente
import { A_PESER, ANIMAUX_SUSPECTS, CADEAUX, CHOSE, CHOSES, COULEURS, COUSINS, DEUX_FAMILLES, DEVINETTES, DUOS, DUOS_DURS, ECHARPES, EN_VRAI, FAMILLES, HABITANTS, INTRUS, JEUX_DE_GRILLE, JOUETS, MOITIES, PAIRES_PESEES, PESE, SERIES, TAILLES, TRAITS_ANIMAUX, TRAITS_COUSINS,
  autreIntrus, casesFaciles, correspond, cousin, ditTour, du, duoDe, estDe, fabriquerGrille, imageDeGrille, leurresDe, penche, possibles, pourBoite, pronom, restent, seRemplit, SUSPECT, tirerBoites, tirerDuo, tirerEnquete, tirerIntrus, tirerTour, toursDe, vraiTour, type FamilleId, type Grille, Maj } from "../src/cassetetes";
import { makeRng } from "../src/core";
import { imageImagier } from "../src/imagier";

const mots = (t: string) => t.split(/\s+/).filter(Boolean).sort();

// ---------- Ce qui est vrai ----------
// Chaque famille : ceux qui en sont, sans discussion ; puis ceux qu'un enfant pourrait y mettre avec raison (jamais en face).
const VRAI: Record<FamilleId, [string, string]> = {
  animal: ["chat chien lapin souris elephant girafe zebre chameau tortue crocodile grenouille vache cochon mouton chevre coq poule canard cygne hibou perroquet flamant aigle poisson baleine dauphin requin pieuvre crabe fourmi abeille coccinelle papillon escargot chenille", ""],
  mer: ["poisson baleine dauphin requin pieuvre crabe", "tortue crocodile grenouille canard cygne flamant voilier paquebot horsbord ferry"],
  ferme: ["vache cochon mouton chevre coq poule", "chat chien lapin souris canard abeille tracteur"],
  oiseau: ["coq poule canard cygne hibou perroquet flamant aigle", ""],
  bete: ["fourmi abeille coccinelle papillon escargot chenille", "souris grenouille crabe"],
  fruit: ["pomme banane fraise cerises raisin poire orange kiwi citron peche", ""],
  legume: ["carotte brocoli", ""],
  habit: ["robe chaussettes gants echarpe short casquette", ""],
  roule: ["voiture velo moto camion bus tracteur trottinette", "avion"],
  vole: ["hibou perroquet flamant aigle abeille coccinelle papillon avion helicoptere fusee cerfvolant", "coq poule canard cygne"],
  eau: ["voilier paquebot canoe horsbord ferry", "canard cygne poisson baleine dauphin requin pieuvre crabe"],
  fleur: ["tulipe rose tournesol marguerite hibiscus", ""],
  musique: ["guitare tambour trompette violon saxophone accordeon", ""],
};
describe("Les choses de Rico", () => {
  test("chacune a son image, son nom et son article", () => {
    expect(new Set(CHOSES.map((c) => c.id)).size).toBe(CHOSES.length);
    for (const c of [...CHOSES, ...A_PESER, ...JOUETS, ...Object.entries(MOITIES).map(([id, m]) => ({ id, ...m }))]) { expect([c.id, !!imageImagier(c.e)]).toEqual([c.id, true]); expect(c.nom).toMatch(/^(le |la |l'|les )/); }
    expect(["le chat", "la souris", "l'éléphant", "les cerises"].map(du)).toEqual(["du chat", "de la souris", "de l'éléphant", "des cerises"]);
    // le genre : « l'abeille », « l'orange » et « l'écharpe » sont féminines ; « l'éléphant » ne l'est pas
    const FEMININS = mots("souris girafe tortue grenouille vache chevre poule baleine pieuvre fourmi abeille coccinelle chenille pomme banane fraise cerises poire orange peche carotte robe chaussettes echarpe casquette voiture moto trottinette fusee tulipe rose marguerite guitare trompette");
    expect(CHOSES.filter((c) => c.f).map((c) => c.id).sort()).toEqual(FEMININS);
    expect(CHOSES.filter((c) => c.pl).map((c) => c.id).sort()).toEqual(mots("cerises chaussettes gants"));
    expect([CHOSE.cerises, CHOSE.gants, CHOSE.abeille, CHOSE.elephant].map(pronom)).toEqual(["elles", "ils", "elle", "il"]);
  });
  test("chaque famille : ceux qui en sont, et ceux qui pourraient en être", () => {
    for (const [f, [sur, peut]] of Object.entries(VRAI) as [FamilleId, [string, string]][]) {
      expect([f, CHOSES.filter((c) => c.dans.includes(f)).map((c) => c.id).sort()]).toEqual([f, mots(sur)]);
      expect([f, CHOSES.filter((c) => c.peutEtre.includes(f)).map((c) => c.id).sort()]).toEqual([f, mots(peut)]);
    }
    expect(Object.keys(FAMILLES).sort()).toEqual(Object.keys(VRAI).sort());
    expect(estDe(CHOSE.chien, "animal")).toBe("Le chien est un animal."); expect(estDe(CHOSE.cerises, "fruit")).toBe("Les cerises sont des fruits."); expect(estDe(CHOSE.velo, "roule")).toBe("Le vélo roule.");
  });
});

describe("Deux familles, et l'intrus", () => {
  const peutAller = (id: string, f: FamilleId) => mots(VRAI[f].join(" ")).includes(id);
  test("chaque chose ne va que dans une des deux boîtes", () => {
    for (const [niveau, n] of [["facile", 2], ["proche", 3]] as const) {
      for (const [a, b] of DEUX_FAMILLES[niveau]) for (const [f, g] of [[a, b], [b, a]] as const) expect([f, g, pourBoite(f, g).length >= n + 2]).toEqual([f, g, true]); // n à ranger, et deux images sur l'étiquette
      for (let s = 0; s < 400; s++) {
        const { familles: [a, b], choses } = tirerBoites(makeRng(s), niveau, n);
        expect(new Set(choses).size).toBe(2 * n);
        for (const [f, g] of [[a, b], [b, a]] as const) { const l = choses.filter((c) => mots(VRAI[f][0]).includes(c) && !peutAller(c, g)); expect([s, f, l.length]).toEqual([s, f, n]); }
      }
    }
  });
  // la couleur qu'on voit d'abord, relue sur les images (deux, quand on hésite)
  const COULEUR: Record<string, string> = {
    chat: "orange", chien: "orange", lapin: "gris blanc", souris: "gris", elephant: "gris", girafe: "orange", zebre: "gris blanc", chameau: "orange", tortue: "vert", crocodile: "vert", grenouille: "vert", vache: "gris blanc", cochon: "rose", mouton: "blanc", chevre: "orange",
    coq: "marron rouge", poule: "blanc", canard: "blanc vert", cygne: "blanc", hibou: "marron", perroquet: "rose rouge", flamant: "rose", aigle: "marron", poisson: "bleu", baleine: "bleu", dauphin: "bleu", requin: "gris", pieuvre: "orange rose", crabe: "rose rouge", fourmi: "noir", abeille: "jaune noir",
    coccinelle: "rouge", papillon: "orange rouge", escargot: "marron", chenille: "vert", pomme: "rouge", banane: "jaune", fraise: "rouge", cerises: "rouge", raisin: "violet", poire: "vert jaune", orange: "orange", kiwi: "vert", citron: "jaune", peche: "orange", carotte: "orange", brocoli: "vert", robe: "bleu",
    chaussettes: "bleu", gants: "violet", echarpe: "rouge", short: "vert", casquette: "bleu", voiture: "rouge", velo: "rouge", moto: "rouge", camion: "orange jaune", bus: "orange jaune", tracteur: "vert", trottinette: "bleu", avion: "gris bleu", helicoptere: "orange", fusee: "blanc", cerfvolant: "",
    voilier: "orange jaune", paquebot: "blanc rouge", canoe: "orange", horsbord: "orange", ferry: "bleu", tulipe: "rose", rose: "rouge", tournesol: "jaune", marguerite: "blanc", hibiscus: "rose rouge", guitare: "rouge", tambour: "rouge rose", trompette: "jaune", violon: "marron", saxophone: "jaune", accordeon: "rose rouge",
  };
  test("la couleur de chaque chose", () => { expect(Object.keys(COULEUR).sort()).toEqual(CHOSES.map((c) => c.id).sort()); for (const c of CHOSES) expect([c.id, COULEURS(c.id).sort()]).toEqual([c.id, mots(COULEUR[c.id])]); });
  test("l'intrus : une seule bonne réponse, qu'on trie par famille, par couleur, ou les bêtes d'un côté", () => {
    const vues = new Set<string>(), bete = (c: string) => mots(VRAI.animal[0]).includes(c);
    for (const niveau of [1, 2] as const) for (let s = 0; s < 4000; s++) {
      const x = tirerIntrus(makeRng(s * 7 + niveau), niveau), autres = x.choses.filter((c) => c !== x.intrus), nom = x.choses.join(" ");
      vues.add(`${x.trois}/${x.famille}`);
      expect(x.choses.length).toBe(4); expect(new Set(x.choses).size).toBe(4); expect(autres.length).toBe(3);
      expect(peutAller(x.intrus, x.trois)).toBe(false);
      for (const c of autres) expect([c, mots(VRAI[x.trois][0]).includes(c)]).toEqual([c, true]);
      // aucune famille où l'on mettrait l'intrus et deux autres, mais pas forcément le troisième
      for (const f of Object.keys(VRAI) as FamilleId[]) if (f !== x.trois && peutAller(x.intrus, f)) { const surs = autres.filter((c) => mots(VRAI[f][0]).includes(c)).length, max = autres.filter((c) => peutAller(c, f)).length; expect([nom, f, surs <= 2 && max >= 2]).toEqual([nom, f, false]); }
      // jamais une seule bête parmi des choses, à part l'intrus ; jamais la couleur de deux autres
      if (!bete(x.intrus)) expect([nom, autres.filter(bete).length]).not.toEqual([nom, 1]);
      for (const k of mots(COULEUR[x.intrus])) expect([nom, k, autres.filter((c) => mots(COULEUR[c]).includes(k)).length === 2]).toEqual([nom, k, false]);
    }
    expect(vues.size).toBe(INTRUS.length); // toutes les sortes d'intrus sortent
    expect(autreIntrus("moto", "vole", ["hibou", "cerfvolant", "fusee"])).toBe(true); expect(autreIntrus("abeille", "oiseau", ["coq", "flamant", "hibou"])).toBe(true); expect(autreIntrus("velo", "vole", ["hibou", "papillon", "fusee"])).toBe(false);
  });
});

// Des couples qu'un enfant défendrait, au-delà des vingt duos : ils ne sont jamais proposés ensemble.
const DEFENDABLES = ["oiseau+oeuf", "poule+nid", "nid+oeuf", "chien+banane", "abeille+carotte", "feu+bougie", "bain+pluie", "bain+pied", "savon+pied", "neige+chaussure", "pluie+chaussure", "princesse+porte", "chateau+porte", "chateau+cle", "astronaute+planete", "telescope+fusee",
  "telescope+pluie", "telescope+neige", "lampe+bougie", "lampe+feu", "aimant+cle", "vis+cle", "vis+porte", "aimant+pompiers", "aimant+fusee", "aimant+parapluie", "aimant+luge", "peinture+porte", "tableau+chateau", "lapin+banane", "singe+carotte", "lapin+nid", "chien+gateau", "lait+gateau", "oeuf+gateau", "miel+gateau",
  "lait+miel", "vache+carotte", "poule+vache", "pluie+feu", "bain+feu", "pompiers+pluie", "lampe+cle", "pile+cle", "vis+pile", "luge+parapluie", "pompiers+bain", "chien+oiseau", "singe+lapin", "chien+lapin", "bougie+princesse", "feu+chateau", "feu+pile", "feu+aimant", "feu+fusee",
  // (relecture) le chien vole la chaussure et tire la luge ; la carotte fait le nez du bonhomme de neige ; l'aimant tient sur le tableau de la classe…
  "chien+chaussure", "chien+luge", "chien+pompiers", "chien+neige", "chien+bain", "chien+savon", "os+pied", "carotte+neige", "carotte+feu", "carotte+pluie", "princesse+neige", "princesse+luge", "chateau+neige", "tableau+aimant", "tableau+vis", "feu+oeuf", "feu+lait", "feu+poule", "feu+lapin", "oeuf+peinture", "oeuf+neige",
  "parapluie+porte", "banane+pied", "banane+chaussure", "oiseau+fusee", "oiseau+telescope", "abeille+fusee", "abeille+pompiers", "nid+feu", "nid+pompiers", "peinture+savon"];
describe("Ce qui va ensemble", () => {
  test("vingt duos ; l'aide nomme l'image du haut, jamais la réponse ; le lien nomme les deux", () => {
    expect(DUOS.length).toBe(20);
    expect(new Set(DUOS.flatMap((d) => [d.a, d.b])).size).toBe(40);
    expect(Object.keys(MOITIES).sort()).toEqual(DUOS.flatMap((d) => [d.a, d.b]).sort());
    const coeur = (id: string) => id === "pompiers" ? id : MOITIES[id].nom.replace(/^(le |la |l'|les )/, "").split(" ")[0];
    // (l'aide vient après l'erreur : « il » désignerait l'image qu'on vient de toucher)
    for (const d of DUOS) {
      for (const [de, vers, aide] of [[d.a, d.b, d.aides[0]], [d.b, d.a, d.aides[1]]] as const) { expect([de, new RegExp(`(?<!\\p{L})${coeur(vers).slice(0, 5)}`, "iu").test(aide)]).toEqual([de, false]); expect(aide).toMatch(/^\p{Lu}.*[.?]$/u); expect([de, new RegExp(`(?<!\\p{L})${coeur(de).slice(0, 5)}`, "iu").test(aide)]).toEqual([de, true]); expect([de, /(?<!\p{L})(il|elle|ils|elles) (aime|sert|est|attire|fait)|(?<!\p{L})(le|la|l'|en) (ronger|fabrique|a pondu|croquer|éteindre|voit)/iu.test(aide.split(". ")[0])]).toEqual([de, false]); }
      for (const x of [d.a, d.b]) expect([x, d.lien.toLowerCase().includes(coeur(x).slice(0, 4))]).toEqual([x, true]);
      expect(duoDe(d.a)).toBe(d); expect(duoDe(d.b)).toBe(d);
    }
    expect([...DUOS_DURS].sort()).toEqual(["aimant", "lampe", "peinture", "telescope"]);
  });
  test("les réponses fausses sont vraiment fausses, et ne vont pas non plus ensemble", () => {
    const defend = (x: string, y: string) => DEFENDABLES.includes(`${x}+${y}`) || DEFENDABLES.includes(`${y}+${x}`);
    for (const d of DUOS) { const l = leurresDe(d); expect([d.a, new Set(l.map((x) => duoDe(x).a)).size >= 4]).toEqual([d.a, true]); for (const x of l) for (const y of [d.a, d.b]) expect([x, y, defend(x, y)]).toEqual([x, y, false]); }
    for (let s = 0; s < 1500; s++) for (const n of [2, 3]) {
      const t = tirerDuo(makeRng(s), n); expect(t.choix.length).toBe(n); expect(t.choix).toContain(t.vers); expect(t.choix).not.toContain(t.de);
      expect(new Set(t.choix.map((x) => duoDe(x).a)).size).toBe(n);
    }
  });
});

describe("Ranger", () => {
  test("cinq tailles qui se distinguent, et chaque série a son nom", () => {
    TAILLES.forEach((t, i) => { if (i) expect(t / TAILLES[i - 1]).toBeGreaterThanOrEqual(1.24); });
    for (const s of SERIES) { expect(s.nom).toMatch(/^les /); expect([s.id, s.image.startsWith("cassetetes/") || !!imageImagier(s.image)]).toEqual([s.id, true]); }
    expect(SERIES.filter((s) => s.f).map((s) => s.id).sort()).toEqual(mots("poupees cles etoiles maisons fusees"));
  });
  test("en vrai : chacun est au moins deux fois plus grand que celui d'avant", () => {
    // la longueur du corps, ou la hauteur, en centimètres (à peu près)
    const VRAIES: Record<string, [number, number]> = { fourmi: [0.2, 1], coccinelle: [0.5, 0.8], cerises: [1.5, 3], escargot: [3, 5], souris: [7, 10], pomme: [6, 9], lapin: [35, 50], chat: [40, 50], mouton: [120, 150], tournesol: [150, 300], velo: [160, 190], vache: [220, 260], voiture: [350, 480], girafe: [430, 550], elephant: [550, 700], bus: [1100, 1300], baleine: [1200, 3000], paquebot: [15000, 36000] };
    for (const e of EN_VRAI) { expect(e.tailles.length).toBeGreaterThanOrEqual(4); e.tailles.forEach(([id, t], i) => { expect(CHOSE[id]).toBeDefined(); expect([id, t >= VRAIES[id][0] && t <= VRAIES[id][1]]).toEqual([id, true]); if (i) expect(t / e.tailles[i - 1][1]).toBeGreaterThanOrEqual(2); }); }
  });
});

describe("La balance", () => {
  // les masses courantes, en grammes (de… à…)
  const MASSES: Record<string, [number, number]> = { plume: [0.1, 5], feuille: [0.5, 5], ballon: [2, 5], cle: [8, 40], fraise: [10, 30], chaussettes: [40, 100], oeuf: [50, 70], chapeau: [60, 150], pomme: [120, 200], cerfvolant: [80, 200], caillou: [300, 1500], marteau: [400, 800], livres: [1000, 3000], brique: [2000, 3500], citrouille: [3000, 8000], ancre: [5000, 20000] };
  test("chaque chose pèse à peu près ce qu'elle pèse en vrai", () => { expect(Object.keys(PESE).sort()).toEqual(Object.keys(MASSES).sort()); for (const x of A_PESER) expect([x.id, x.g >= MASSES[x.id][0] && x.g <= MASSES[x.id][1]]).toEqual([x.id, true]); });
  test("on ne compare que ce qui se départage sans hésiter", () => {
    for (const [lourd, leger] of [...PAIRES_PESEES, ...CADEAUX]) expect([lourd, leger, PESE[lourd].g >= 3 * PESE[leger].g]).toEqual([lourd, leger, true]);
    // un piège : le grand est léger, le petit est lourd ; sinon, le grand est le plus lourd
    for (const d of DEVINETTES) { const lourd = PESE[d.grand].g > PESE[d.petit].g; expect([d.grand, d.petit, lourd]).toEqual([d.grand, d.petit, !d.piege]); const [a, b] = [PESE[d.grand].g, PESE[d.petit].g]; expect(Math.max(a, b) / Math.min(a, b)).toBeGreaterThanOrEqual(3); expect(d.ditGrand).toMatch(/grand|gros/); expect(d.ditPetit).toMatch(/petit/); }
    expect(DEVINETTES.filter((d) => d.piege).length).toBeGreaterThan(DEVINETTES.filter((d) => !d.piege).length); // « le petit » n'est pas toujours la réponse non plus
    expect(DEVINETTES.filter((d) => !d.piege).length).toBeGreaterThanOrEqual(3);
  });
  test("le fléau penche du côté le plus lourd, et reste droit à l'équilibre", () => {
    expect(penche(3, 3)).toBe(0); expect(penche(1, 5)).toBeGreaterThan(penche(3, 5)); expect(penche(3, 5)).toBeGreaterThan(0); expect(penche(5, 3)).toBe(-penche(3, 5)); expect(penche(0, 50)).toBeLessThanOrEqual(13);
  });
});

/** Toutes les façons de finir une grille, sans rien réutiliser de src/cassetetes.ts. */
function solutions(g: Grille, images: readonly string[], max = 3): string[][] {
  const n = Math.sqrt(g.length), h = [...g], out: string[][] = [];
  const va = (i: number, x: string) => { for (let k = 0; k < n; k++) if (h[Math.floor(i / n) * n + k] === x || h[k * n + (i % n)] === x) return false; return true; };
  const remplir = (i: number) => { if (out.length >= max) return; if (i === h.length) { out.push([...h] as string[]); return; } if (h[i] !== null) { remplir(i + 1); return; } for (const x of images) if (va(i, x)) { h[i] = x; remplir(i + 1); h[i] = null; } };
  remplir(0); return out;
}
describe("Les grilles", () => {
  test("une seule solution, qu'on trouve sans jamais deviner", () => {
    for (const [n, trous] of [[3, 2], [3, 3], [3, 4], [3, 5], [4, 4], [4, 6], [4, 8]] as const) for (let s = 0; s < 250; s++) {
      const g = fabriquerGrille(makeRng(s * 31 + n * trous), n, trous);
      expect(g.solution.length).toBe(n * n); expect(g.images.length).toBe(n); expect(g.depart.filter((x) => x === null).length).toBe(trous);
      g.depart.forEach((x, i) => { if (x !== null) expect(x).toBe(g.solution[i]); });
      expect(solutions(g.depart, g.images)).toEqual([g.solution]);
      // à chaque pas, dans n'importe quel ordre, il reste une case où une seule image va, et c'est la bonne
      const h = [...g.depart], r = makeRng(s);
      while (h.includes(null)) { const f = casesFaciles(h, g.images); expect(f.length).toBeGreaterThan(0); const i = r.pick(f); expect(possibles(h, i, g.images)).toEqual([g.solution[i]]); h[i] = g.solution[i]; }
    }
  });
  test("une grille qui demande de deviner est refusée", () => { expect(seRemplit(["a", null, null, null], ["a", "b"])).toBe(true); expect(seRemplit([null, null, null, null], ["a", "b"])).toBe(false); expect(solutions([null, null, null, null], ["a", "b"]).length).toBe(2); });
  test("les images d'un même jeu ne se confondent pas : quatre couleurs", () => {
    const COULEUR: Record<string, string> = { pomme: "rouge", banane: "jaune", raisin: "violet", orange: "orange", coccinelle: "rouge", abeille: "jaune", chenille: "vert", fourmi: "noir", grenouille: "vert", cochon: "rose", elephant: "gris", poisson: "bleu", voiture: "rouge", tracteur: "vert", bus: "orange", trottinette: "bleu", ourson: "marron", robot: "blanc", canard: "vert", bateau: "jaune", guitare: "rouge", violon: "marron", trompette: "jaune", accordeon: "rose" };
    for (const j of JEUX_DE_GRILLE) { expect(j.images.length).toBe(4); expect([j.id, new Set(j.images.map((x) => COULEUR[x])).size]).toEqual([j.id, 4]); for (const x of j.images) { expect(COULEUR[x]).toBeDefined(); expect(!!imageImagier(imageDeGrille(x).e)).toBe(true); } }
  });
});

// Ce qui est vrai de chaque animal, trait par trait : o oui, n non, ? se discute, ou se voit mal sur l'image (jamais demandé à côté de lui).
//                                bec pattes mer vole gris vert bleu rose taches ferme coquille
const ANIMAUX: Record<string, string> = {
  elephant: "nonnonnnnnn", cochon: "nonnnnnonon", crocodile: "no?nno?n?nn", tortue: "???nno?n?no", chat: "nonnnnnn??n", chien: "nonnnnnnn?n", vache: "nonn?nnnoon", mouton: "nonn?nnnnon", chevre: "nonnnnnnnon", girafe: "nonnnnnnonn", zebre: "nonn?nnn?nn", chameau: "nonnnnnnnnn",
  souris: "n?nnonnnn?n", grenouille: "n??nnonn?nn", flamant: "on?onnnonnn", hibou: "onnonnnnnnn", aigle: "onnonnnnnnn", cygne: "on?o?nnnnnn", canard: "on?o??nnn?n", perroquet: "onnonn???nn", requin: "nnononnnnnn", dauphin: "?non?nonnnn", baleine: "nnon?nonnnn", poisson: "nnonnnonnnn",
  pieuvre: "?nonnnn?nnn", crabe: "nnonnnn?nn?", escargot: "nnnnnnnnnno", papillon: "nnnonnnn?nn", abeille: "nnnonn?n??n", coccinelle: "nnnonnnnon?", chenille: "n?nnnonn?nn", fourmi: "nnnnnnnnnnn",
};
describe("Trouver qui c'est", () => {
  const ORDRE = "bec pattes mer vole gris vert bleu rose taches ferme coquille".split(" ");
  test("chaque trait de chaque animal est vrai", () => {
    expect(Object.keys(TRAITS_ANIMAUX)).toEqual(ORDRE); expect(ANIMAUX_SUSPECTS.map((s) => s.id).sort()).toEqual(Object.keys(ANIMAUX).sort());
    for (const s of ANIMAUX_SUSPECTS) { expect(CHOSE[s.id]).toBeDefined(); expect([s.id, ORDRE.map((t) => (s.flou.includes(t) ? "?" : s.oui.includes(t) ? "o" : "n")).join("")]).toEqual([s.id, ANIMAUX[s.id]]); }
  });
  test("vingt-quatre cousins, tous différents : une écharpe, et peut-être un chapeau, des lunettes, une fleur", () => {
    const l = Object.values(COUSINS); expect(l.length).toBe(24); expect(new Set(l.map((t) => [...t].sort().join())).size).toBe(24);
    for (const t of l) { expect(t.filter((x) => (ECHARPES as readonly string[]).includes(x)).length).toBe(1); for (const x of t) expect(TRAITS_COUSINS[x]).toBeDefined(); }
  });
  test("« il a », « il n'a pas » : chaque phrase dit bien ce qu'elle dit", () => {
    for (const t of [...Object.values(TRAITS_COUSINS), ...Object.values(TRAITS_ANIMAUX)]) { expect(t.non).toMatch(/ n'| ne /); expect(t.oui).not.toMatch(/ n'| ne /); expect(t.non).toMatch(/ pas /); expect(t.ceux).toMatch(/^ceux qui /); expect(t.sans).toMatch(/^ceux qui (n'|ne ).* pas /); }
  });
  test("le signe de chaque indice montre ce qu'il dit", () => {
    const signes = (l: Record<string, { image: string }>) => Object.fromEntries(Object.entries(l).map(([t, x]) => [t, x.image.replace("cassetetes/signe-", "")]));
    expect(signes(TRAITS_ANIMAUX)).toEqual({ bec: "bec", pattes: "pattes", mer: "mer", vole: "ailes", gris: "gris", vert: "vert", bleu: "bleu", rose: "rose", taches: "taches", ferme: "ferme", coquille: "coquille" }); expect(signes(TRAITS_COUSINS)).toEqual({ chapeau: "chapeau", lunettes: "lunettes", rouge: "rouge", bleue: "bleue", jaune: "jaune", fleur: "fleur" });
    expect([TRAITS_ANIMAUX.bleu.oui, TRAITS_ANIMAUX.taches.oui, TRAITS_ANIMAUX.ferme.oui, TRAITS_ANIMAUX.vole.oui, TRAITS_ANIMAUX.mer.oui, TRAITS_ANIMAUX.coquille.oui]).toEqual(["Il est bleu.", "Il a des taches.", "Il vit à la ferme.", "Il sait voler.", "Il vit dans la mer.", "Il porte sa maison sur son dos."]);
  });
  test("un seul coupable ; tous les indices servent ; aucun ne se discute", () => {
    for (const genre of ["cousins", "animaux"] as const) for (const [combien, n] of [[4, 2], [6, 2], [6, 3]] as const) for (let s = 0; s < 400; s++) {
      const e = tirerEnquete(makeRng(s * 13 + combien + n), genre, combien, n);
      expect(e.suspects.length).toBe(combien); expect(new Set(e.suspects).size).toBe(combien); expect(e.indices.length).toBe(n); expect(new Set(e.indices.map((i) => i.trait)).size).toBe(n);
      // la vérité, lue dans les tables d'ici
      const vrai = (id: string, trait: string) => (genre === "cousins" ? (id.split("+").includes(trait) ? "o" : "n") : ANIMAUX[id][ORDRE.indexOf(trait)]);
      const passe = (id: string, l: typeof e.indices) => l.every((i) => vrai(id, i.trait) === (i.non ? "n" : "o"));
      for (const i of e.indices) for (const x of e.suspects) expect([x, i.trait, vrai(x, i.trait)]).not.toEqual([x, i.trait, "?"]);
      expect(e.suspects.filter((x) => passe(x, e.indices))).toEqual([e.coupable]);
      e.indices.forEach((_, k) => expect(e.suspects.filter((x) => passe(x, e.indices.filter((_, j) => j !== k))).length).toBeGreaterThan(1));
      expect(e.indices.some((i) => i.non)).toBe(true); expect(e.indices[0].non).toBeFalsy();
      expect(restent(e.suspects.map((x) => (genre === "cousins" ? cousin(x) : SUSPECT[x])), e.indices).map((x) => x.id)).toEqual([e.coupable]);
    }
    // trois indices : « il a quatre pattes » n'ouvre pas toutes les enquêtes
    const premiers = Array.from({ length: 2000 }, (_, s) => tirerEnquete(makeRng(s * 7 + 1), "animaux", 6, 3).indices[0].trait); expect(premiers.filter((x) => x === "pattes").length / 2000).toBeLessThan(0.65);
    // chacun a sa chance de se cacher ; et les mêmes indices ne reviennent pas toujours
    for (const [combien, n, sortes] of [[4, 2, 18], [6, 2, 18], [6, 3, 10]] as const) {
      const qui: Record<string, number> = {}, jeux = new Set<string>(); for (let s = 0; s < 3000; s++) { const e = tirerEnquete(makeRng(s * 7 + 1), "animaux", combien, n); qui[e.coupable] = (qui[e.coupable] ?? 0) + 1; jeux.add(e.indices.map((i) => `${i.non ? "-" : "+"}${i.trait}`).sort().join()); }
      expect(Math.max(...Object.values(qui)) / 3000).toBeLessThan(n === 2 ? 0.09 : 0.18); expect(Object.keys(qui).length).toBeGreaterThan(n === 2 ? 24 : 14); expect(jeux.size).toBeGreaterThanOrEqual(sortes);
    }
    expect(correspond(SUSPECT.elephant, { trait: "gris" })).toBe(true); expect(correspond(SUSPECT.elephant, { trait: "gris", non: true })).toBe(false);
  });
});

describe("La tour de Rico", () => {
  test("une seule tour possible ; tous les indices servent ; et chacun est vrai", () => {
    const sortes = new Set<string>();
    for (const n of [2, 3] as const) for (let s = 0; s < 800; s++) {
      const t = tirerTour(makeRng(s * 17 + n), n);
      expect([...t.habitants].sort()).toEqual([...t.tour].sort()); expect(t.indices.length).toBe(n);
      // relu à partir des phrases, sans vraiTour
      const dit = (tour: string[], phrase: string) => {
        const m = phrase.match(/^(.+?) (habite|n'habite pas) (tout en bas|au milieu|tout en haut|au-dessus|en dessous)(?: (.+))?\.$/)!, qui = tour.findIndex((x) => CHOSE[x].nom === m[1].toLowerCase());
        if (m[4]) { const de = tour.findIndex((x) => du(CHOSE[x].nom) === m[4]); expect(de).toBeGreaterThanOrEqual(0); return m[3] === "au-dessus" ? qui > de : qui < de; }
        return (qui === ["tout en bas", "au milieu", "tout en haut"].indexOf(m[3])) === (m[2] === "habite");
      };
      const possibles_ = (l: string[]) => toursDe(t.tour).filter((x) => l.every((p) => dit(x, p))), phrases = t.indices.map(ditTour);
      expect(possibles_(phrases)).toEqual([t.tour]);
      phrases.forEach((_, k) => expect(possibles_(phrases.filter((_, j) => j !== k)).length).toBeGreaterThan(1));
      for (const i of t.indices) { expect(vraiTour(t.tour, i)).toBe(true); sortes.add("sens" in i ? i.sens : i.non ? "pas" : "etage"); }
      expect(t.indices.some((i) => "sens" in i)).toBe(true);
    }
    expect([...sortes].sort()).toEqual(["dessous", "dessus", "etage", "pas"]);
    for (const h of HABITANTS) expect(CHOSE[h]).toBeDefined();
    expect(toursDe(["a", "b", "c"]).length).toBe(6);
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

const { SKILLS, applyEvidence, newSkill } = await import("../src/core");
const { freshItem, memoireExercices, spokenOptions } = await import("../src/host");
const { sentences } = await import("../src/voix");
const { ELEMENTS } = await import("../src/illustrations");
const A = await import("../src/activities/cassetetes");
const V = await import("../src/activities/cassetetes_scene");
const { poseur, placeSous } = await import("../src/activities/poser");
const { cassetetes, PHRASES_CASSETETES: ph, voiceLines } = A;
type Item = import("../src/activities/cassetetes").CasseTeteItem;
type Kind = import("../src/activities/cassetetes").Kind;
type Ctx = import("../src/host").Ctx;

const EXPERT = Object.fromEntries(["ENIG.BALANCE", "ENIG.GRILLE", "ENIG.DEDUIRE"].map((s) => [s, { n: 10 }]));
const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: EXPERT, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()): Ctx => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: 1798100000000 }) as never;
const NIVEAUX = [1, 2, 3, 4, 5, 6];
const tirages = new Map<number, Item[]>();
/** 1 500 exercices d'un niveau, tirés une fois pour toutes. */
const items = (n: number): Item[] => { if (!tirages.has(n)) tirages.set(n, Array.from({ length: 1500 }, (_, i) => cassetetes.generate(n, ctx(i + 1)))); return tirages.get(n)!; };
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
/** Ce qui n'est pas enregistré, dans ce que dit Rico. */
const muettes = (t: string) => sentences(t).filter((s) => !PHRASES.has(s));
const impose = (v: object, level = 3, graine = 1, c: Ctx = ctx(graine)): Item => {
  (globalThis as any).__archipelTest = { cassetetes: [v] };
  try { return cassetetes.generate(level, c); } finally { delete (globalThis as any).__archipelTest; }
};

describe("les niveaux", () => {
  const SORTES: Record<number, Kind[]> = { 1: ["ranger", "ensemble", "boites"], 2: ["ranger", "vrai", "intrus", "boites"], 3: ["peser", "deviner", "cadeaux", "intrus"], 4: ["grille", "cadeaux", "intrus", "vrai"], 5: ["grille", "equilibre", "trois"], 6: ["qui", "tour"] };
  const COMPETENCE: Record<Kind, string> = { ranger: "ENIG.RANGER", vrai: "ENIG.RANGER", ensemble: "ENIG.FAMILLES", boites: "ENIG.FAMILLES", intrus: "ENIG.FAMILLES", peser: "ENIG.BALANCE", deviner: "ENIG.BALANCE", cadeaux: "ENIG.BALANCE", equilibre: "ENIG.BALANCE", trois: "ENIG.BALANCE", grille: "ENIG.GRILLE", qui: "ENIG.DEDUIRE", tour: "ENIG.DEDUIRE" };
  test("chaque compétence est au référentiel, et chaque sorte de casse-tête est à son niveau", () => {
    expect(cassetetes.skills.length).toBe(5);
    for (const s of cassetetes.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity} ${SKILLS.find((x) => x.id === s)?.domain}`).toBe(`${s} cassetetes enigmes`);
    for (const n of NIVEAUX) { expect([n, [...new Set(items(n).map((it) => it.kind))].sort()]).toEqual([n, [...SORTES[n]].sort()]); for (const it of items(n)) { expect([it.kind, it.skill]).toEqual([it.kind, COMPETENCE[it.kind]]); expect(it.level).toBe(n); expect(it.guess).toBeGreaterThan(0); expect(it.guess).toBeLessThanOrEqual(0.5); } }
    expect(new Set(NIVEAUX.flatMap((n) => items(n).map((it) => it.skill)))).toEqual(new Set(cassetetes.skills));
  });
  test("le plan : trois à ranger, puis cinq ; la grille de trois, puis de quatre ; de plus en plus difficile", () => {
    for (const it of items(1)) if (it.kind === "ranger") { expect(it.ordre).toEqual(["1", "3", "5"]); expect(it.sens).toBe("monte"); }
    for (const it of items(2)) if (it.kind === "ranger") expect(it.ordre).toEqual(it.sens === "monte" ? ["1", "2", "3", "4", "5"] : ["5", "4", "3", "2", "1"]);
    expect(new Set(items(2).filter((it) => it.kind === "ranger").map((it) => it.sens))).toEqual(new Set(["monte", "descend"]));
    for (const it of items(4)) if (it.kind === "grille") expect(it.depart!.length).toBe(9);
    for (const it of items(5)) if (it.kind === "grille") expect(it.depart!.length).toBe(16);
    for (const [n, k, min] of [[4, "grille", 0.6], [5, "grille", 0.36], [3, "peser", 0.26], [6, "tour", 0.28], [6, "qui", 0.6]] as const) expect([n, k, items(n).filter((it) => it.kind === k).length / 1500 > min]).toEqual([n, k, true]);
    const moyenne = NIVEAUX.map((n) => items(n).reduce((s, it) => s + it.difficulty, 0) / 1500);
    moyenne.forEach((m, i) => { if (i) expect(m).toBeGreaterThan(moyenne[i - 1]); });
  });
  test("les premières grilles n'ont que deux cases vides, les premières enquêtes quatre suspects et deux indices", () => {
    const neuf = profil({ skills: {} });
    for (let g = 1; g <= 500; g++) {
      const a = cassetetes.generate(4, ctx(g, neuf)), b = cassetetes.generate(6, ctx(g, neuf));
      if (a.kind === "grille") expect(a.depart!.filter((x) => x === null).length).toBe(2);
      if (b.kind === "qui") { expect(b.choix.length).toBe(4); expect(b.indices!.length).toBe(2); }
    }
    expect(Math.max(...items(4).filter((it) => it.kind === "grille").map((it) => it.depart!.filter((x) => x === null).length))).toBe(5);
    expect(Math.max(...items(6).filter((it) => it.kind === "qui").map((it) => it.indices!.length))).toBe(3);
  });
  test("une seule bonne réponse, et les réponses toutes différentes", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      expect(new Set(it.choix).size).toBe(it.choix.length);
      if (["ensemble", "intrus", "peser", "deviner", "cadeaux", "trois", "qui"].includes(it.kind)) expect([it.kind, it.choix.filter((x) => x === it.cible).length]).toEqual([it.kind, 1]);
      if (it.kind === "ranger" || it.kind === "vrai") { expect([...it.choix].sort()).toEqual([...it.ordre!].sort()); expect(it.choix).not.toEqual(it.ordre); }
      if (it.kind === "peser" || it.kind === "deviner" || it.kind === "cadeaux") {
        const [a, b] = it.paire!, bon = it.cherche === "leger" ? (PESE[a].g < PESE[b].g ? a : b) : PESE[a].g > PESE[b].g ? a : b;
        expect([it.kind, it.cible]).toEqual([it.kind, bon]);
      }
      if (it.kind === "trois") expect(it.cible).toBe(it.cherche === "lourd" ? it.trois![0] : it.trois![2]);
    }
    // la bonne réponse n'est pas toujours du même côté, ni toujours la petite
    for (const k of ["peser", "deviner", "cadeaux"] as const) { const l = items(3).filter((it) => it.kind === k), g = l.filter((it) => it.paire![0] === it.cible).length / l.length; expect([k, g > 0.4 && g < 0.6]).toEqual([k, true]); }
  });
  test("la question demande bien ce qui gagne", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      const nom = (id: string) => PESE[id].nom;
      if (it.kind === "peser") { expect(it.prompt).toBe(`Regarde la balance. Qu'est-ce qui est le plus ${it.cible === [...it.paire!].sort((a, b) => PESE[a].g - PESE[b].g)[1] ? "lourd" : "léger"} ?`); }
      if (it.kind === "cadeaux") { const [a, b] = it.paire!; expect(it.prompt).toMatch(new RegExp(`^Rico a caché (${nom(a)} dans un cadeau, et ${nom(b)}|${nom(b)} dans un cadeau, et ${nom(a)}) dans l'autre\\. Dans quel cadeau (est|sont) ${nom(it.cible)} \\?$`)); expect(/ sont [^?]*\?$/.test(it.prompt)).toBe(!!PESE[it.cible].pl); }
      if (it.kind === "deviner") { const d = DEVINETTES.find((x) => it.paire!.includes(x.grand) && it.paire!.includes(x.petit))!, dit = (id: string) => (id === d.grand ? d.ditGrand : d.ditPetit); expect(it.prompt).toBe(`À ton avis, qu'est-ce qui est le plus lourd : ${dit(it.paire![0])}, ou ${dit(it.paire![1])} ?`); }
      if (it.kind === "trois") expect(it.prompt).toBe(`Regarde les deux balances. Quel jouet est le plus ${it.cible === it.trois![0] ? "lourd" : "léger"} des trois ?`);
      if (it.kind === "ensemble") { expect(it.prompt).toBe(`Qu'est-ce qui va avec ${MOITIES[it.de!].nom} ?`); expect(DUOS.some((d) => [d.a, d.b].sort().join() === [it.de, it.cible].sort().join())).toBe(true); }
      if (it.kind === "boites") expect(it.prompt).toBe(`Range ${FAMILLES[it.familles![0]].nom} dans une boîte, et ${FAMILLES[it.familles![1]].nom} dans l'autre.`);
      if (it.kind === "ranger") { const petit = /plus (petite?|court) (au|à la) plus (grande?|long)\.$/.test(it.prompt), grand = /plus (grande?|long) (au|à la) plus (petite?|court)\.$/.test(it.prompt); expect([it.prompt, petit, grand]).toEqual([it.prompt, Number(it.ordre![0]) < Number(it.ordre![1]), Number(it.ordre![0]) > Number(it.ordre![1])]); }
      if (it.kind === "vrai") { const serie = EN_VRAI.find((e) => it.ordre!.every((x) => e.tailles.some(([id]) => id === x)))!, t = it.ordre!.map((x) => serie.tailles.find(([id]) => id === x)![1]); expect([...t].sort((a, b) => a - b)).toEqual(t); }
      // ce que Rico dit à la fin parle de ce qu'on vient de trouver
      const fin = cassetetes.success!(it);
      if (it.kind === "cadeaux") expect(fin).toBe(`Oui ! Voilà ${nom(it.cible)}.`);
      if (it.kind === "peser") expect(fin).toBe(`Oui ! ${PESE[it.cible].pl ? "Ce sont" : "C'est"} ${nom(it.cible)}. ${it.cherche === "lourd" ? "Le plus lourd fait descendre la balance." : "Le plus léger monte."}`);
      if (it.kind === "trois") { const f = JOUETS.find((j) => j.id === it.cible)!.f; expect(fin).toBe(`Oui ! C'est ${JOUETS.find((j) => j.id === it.cible)!.nom} ${f ? "la" : "le"} plus ${it.cible === it.trois![0] ? (f ? "lourde" : "lourd") : f ? "légère" : "léger"} des trois.`); }
      if (it.kind === "equilibre") expect(fin.endsWith(` pèse autant que ${["", "", "deux", "trois", "quatre", "cinq", "six"][it.cubes!]} cubes.`)).toBe(true);
      if (it.kind === "intrus") expect(fin).toBe(`Oui ! ${estDe(CHOSE[it.cible], it.familles![1])} Les autres ${FAMILLES[it.familles![0]].des}.`);
    }
  });
  test("une partie de cinq casse-têtes : tous différents, à chaque niveau, dans les deux parcours", () => {
    for (const p of [profil(), profil({ parcours: "premiers" })]) for (const n of NIVEAUX) for (let g = 1; g <= 60; g++) {
      const c = ctx(g, p), vus: Record<string, number> = {}, l = Array.from({ length: 5 }, () => freshItem(cassetetes as never, n, c, vus, 80, 0) as unknown as Item);
      expect(new Set(l.map((it) => cassetetes.identity!(it))).size).toBe(5);
    }
  });
  test("partie après partie, chaque sorte de casse-tête garde sa place", async () => {
    // la mémoire de l'hôte, comme dans l'appli : les exercices vus restent dans le profil
    for (const [n, parcours] of [[1, "premiers"], [1, undefined], [2, undefined], [3, undefined], [4, undefined], [5, undefined], [6, undefined]] as const) {
      const p = profil({ vus: {}, ...(parcours ? { parcours } : {}) }) as any, voulu: Record<string, number> = {}, vu: Record<string, number> = {}, trou: Record<string, number> = {}, PARTIES = 60; let pire = 0;
      for (const it of items(n)) voulu[it.kind] = (voulu[it.kind] ?? 0) + 1 / 1500;
      for (let k = 0; k < PARTIES; k++) {
        const seen: Record<string, number> = {}, c = { ...ctx(k * 7919 + n, p) } as Ctx, debut = Date.now(), retenir = memoireExercices(p, "cassetetes", seen), sortes = new Set<string>();
        for (let i = 0; i < 5; i++) { const it = freshItem(cassetetes as never, n, c, seen, 80, debut) as unknown as Item; vu[it.kind] = (vu[it.kind] ?? 0) + 1 / (5 * PARTIES); sortes.add(it.kind); }
        for (const x of Object.keys(voulu)) { trou[x] = sortes.has(x) ? 0 : (trou[x] ?? 0) + 1; if (voulu[x] > 0.25) pire = Math.max(pire, trou[x]); }
        retenir(); for (const [x, t] of Object.entries(p.vus.cassetetes as Record<string, number>)) p.vus.cassetetes[x] = Math.min(t, debut) - 86400000; // une partie par jour
      }
      for (const [x, part] of Object.entries(voulu)) expect([n, x, vu[x] > part * 0.55 && vu[x] < part * 1.6]).toEqual([n, x, true]);
      expect([n, pire <= 5]).toEqual([n, true]); // (une sorte qui prend le quart d'un niveau ne manque jamais plus de cinq parties de suite)
    }
  });
  test("après des échecs, les enquêtes et les grilles restent faciles", () => {
    for (const correct of [false, true]) {
      let s = newSkill(); for (let k = 0; k < 6; k++) s = applyEvidence(s, { skill: "x", correct, hints: 0, guess: 0.2, difficulty: 1.2, form: "symbole" }, k + 1);
      const p = profil({ skills: { "ENIG.DEDUIRE": s, "ENIG.GRILLE": s } }), l = Array.from({ length: 400 }, (_, g) => [cassetetes.generate(6, ctx(g + 1, p)), cassetetes.generate(4, ctx(g + 1, p))]).flat();
      expect([correct, Math.max(...l.filter((x) => x.kind === "qui").map((x) => x.choix.length)), Math.max(...l.filter((x) => x.kind === "grille").map((x) => x.depart!.filter((y) => y === null).length))]).toEqual(correct ? [true, 6, 5] : [false, 4, 2]);
    }
  });
  test("« Premiers pas » : les duos qui demandent d'en savoir plus attendent", () => { const p = profil({ parcours: "premiers" }), l = (q: never) => new Set(Array.from({ length: 1500 }, (_, g) => cassetetes.generate(1, ctx(g + 1, q))).filter((x) => x.kind === "ensemble").map((x) => duoDe(x.cible).a)); expect(l(p).size).toBe(16); for (const d of ["aimant", "lampe", "peinture", "telescope"]) expect(l(p).has(d)).toBe(false); expect(l(profil()).size).toBe(20); });
  test("« Premiers pas » : deux réponses pour commencer, puis trois", () => {
    for (const [k, n] of [[0, 2], [20, 3]] as const) { const p = profil({ parcours: "premiers", skills: { "ENIG.FAMILLES": { n: k } } }); for (let g = 1; g <= 200; g++) { const it = cassetetes.generate(1, ctx(g, p)); if (it.kind === "ensemble") expect(it.choix.length).toBe(n); } }
  });
});

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const jusqua = async (vrai: () => boolean, ms = 4000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (vrai()) return true; await attendre(6); } return false; };
/** Ce que l'hôte voit d'un exercice : les réponses, ce que dit Rico, les aides demandées, les étapes. */
function ecran(item: Item) {
  const stage = document.createElement("div"); stage.className = "stage"; document.body.replaceChildren(stage);
  const j = { reponses: [] as { ok: boolean; dit?: string; el?: Element | null }[], dits: [] as string[], aides: [] as string[], etapes: [] as string[], fins: [] as Promise<unknown>[], redits: [] as string[] };
  let hints = 0;
  const view = {
    stage, rng: makeRng(1), hintStep: () => hints, say: (t: string) => { j.dits.push(t); return Promise.resolve(); },
    answer: (ok: boolean, el?: Element | null, dit?: string) => { j.reponses.push({ ok, dit, el }); },
    aide: (n: number) => { hints = Math.min(4, Math.max(hints + 1, n)); j.aides.push(cassetetes.hint(item, hints, view as never)); },
    etape: (q: string) => { hints = 0; j.etapes.push(q); }, finJouee: (p: Promise<unknown>) => { j.fins.push(p); }, reecouter: (t?: string) => { j.redits.push(t ?? ""); },
  };
  cassetetes.render(item, view as never);
  const $ = (s: string) => stage.querySelector<HTMLElement>(s)!, $$ = (s: string) => Array.from(stage.querySelectorAll<HTMLElement>(s));
  return { stage, view: view as never as import("../src/host").View, j, $, $$, t: (id: string) => $(`[data-t="${id}"]`), aide: (n: number) => { hints = n; return cassetetes.hint(item, n, view as never); } };
}
const TOUTES: object[] = [
  { kind: "ranger", serie: "crayons", n: 3 }, { kind: "ranger", serie: "cles", n: 5, sens: "descend" }, { kind: "vrai" }, { kind: "ensemble", de: "chien" }, { kind: "boites" }, { kind: "intrus" }, { kind: "peser", cherche: "leger" }, { kind: "deviner" }, { kind: "cadeaux" },
  { kind: "equilibre" }, { kind: "trois" }, { kind: "grille", n: 3 }, { kind: "grille", n: 4 }, { kind: "qui" }, { kind: "qui", genre: "animaux", n: 6 }, { kind: "tour" },
];
describe("ce que voit l'enfant", () => {
  withDom("chaque image existe ; chaque bouton a un nom ; rien ne se lit sans être dit", () => {
    for (const v of TOUTES) for (let g = 1; g <= 12; g++) {
      const it = impose(v, 6, g), e = ecran(it);
      expect([it.kind, e.$$("img").length > 0]).toEqual([it.kind, true]);
      for (const im of e.$$("img")) expect([it.kind, im.getAttribute("src")]).not.toEqual([it.kind, ""]);
      for (const b of e.$$("button,[role=button],[role=img]")) expect([it.kind, b.outerHTML.slice(0, 80), !!b.getAttribute("aria-label")]).toEqual([it.kind, b.outerHTML.slice(0, 80), true]);
      expect(muettes(it.prompt)).toEqual([]);
      for (const o of spokenOptions(e.stage)) expect(muettes(o.text)).toEqual([]);
    }
  });
  withDom("la bonne réponse gagne ; une mauvaise dit vrai, et se dit avec la voix naturelle", () => {
    for (const k of ["ensemble", "intrus", "peser", "deviner", "cadeaux", "trois", "qui"] as Kind[]) for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.kind === k).slice(0, 60)) {
      for (const id of it.choix) {
        const e = ecran(it); e.t(id).click();
        expect(e.j.reponses.length).toBe(1); const r = e.j.reponses[0]; expect([k, id, r.ok]).toEqual([k, id, id === it.cible]);
        if (r.ok) { expect(muettes(cassetetes.success!(it))).toEqual([]); continue; }
        expect([r.dit, muettes(r.dit!)]).toEqual([r.dit, []]);
        if (k === "ensemble") expect(r.dit).toBe(`Ça, c'est ${MOITIES[id].nom}. Cherche encore.`);
        if (k === "intrus") expect(r.dit).toBe(`${estDe(CHOSE[id], it.familles![0])} Cherche encore.`);
        if (k === "peser") expect(r.dit).toMatch(it.cherche === "lourd" ? /monté.*plus léger/ : /descendu.*plus lourd/);
        if (k === "cadeaux") expect(r.dit).toMatch(it.cherche === "lourd" ? /monté.*léger/ : /descendu.*lourd/);
        if (k === "trois") { const rang = it.trois!.indexOf(id); expect(r.dit).toContain(it.cherche === "lourd" ? "plus lourd que" : "plus léger que"); expect(it.cherche === "lourd" ? rang > 0 : rang < 2).toBe(true); }
        if (k === "qui") {
          // ce que Rico dit de lui est vrai, et contredit un des indices
          const dit = r.dit!.replace("Regarde celui-là. ", ""), traits = it.genre === "cousins" ? TRAITS_COUSINS : TRAITS_ANIMAUX, [t, x] = Object.entries(traits).find(([, x]) => x.oui === dit || x.non === dit)!;
          const vrai = it.genre === "cousins" ? id.split("+").includes(t) : ANIMAUX[id]["bec pattes mer vole gris vert bleu rose taches ferme coquille".split(" ").indexOf(t)] === "o";
          expect([id, dit, x.oui === dit]).toEqual([id, dit, vrai]); expect(it.indices!.some((i) => i.trait === t && !!i.non === vrai)).toBe(true);
        }
      }
    }
  });
  withDom("quatre aides, de plus en plus fortes : toutes enregistrées, et la quatrième montre la réponse", () => {
    for (const v of TOUTES) for (let g = 1; g <= 10; g++) {
      const it = impose(v, 6, g), e = ecran(it), l = [1, 2, 3, 4].map((n) => e.aide(n));
      for (const t of l) expect([it.kind, t, muettes(t)]).toEqual([it.kind, t, []]);
      expect(l[0]).not.toBe(l[1]);
      if (it.kind === "boites") { expect(l[3]).toBe(""); expect(e.$$(".titem").length).toBe(3); expect(e.j.dits).toEqual([`${Maj(FAMILLES[it.familles!.find((f, k) => pourBoite(f, it.familles![1 - k]).some((c) => c.id === it.choix[0]))!].nom)}.`]); continue; }
      if (it.kind === "equilibre") { expect(l[3]).toBe("Un cube de plus."); expect(e.$(".ct-cubes").dataset.cubes).toBe("1"); continue; }
      const brille = e.$$(".glow").map((x) => x.dataset.t ?? x.dataset.piece ?? x.dataset.bin ?? x.dataset.place);
      if (["ensemble", "intrus", "peser", "deviner", "cadeaux", "trois", "qui"].includes(it.kind)) expect([it.kind, brille]).toEqual([it.kind, [it.cible]]);
      if (it.kind === "ranger" || it.kind === "vrai") expect(brille).toEqual(["0", it.ordre![0]]);
      if (it.kind === "grille") { const [piece, place] = [e.$(".ct-piece.glow").dataset.piece, Number(e.$(".ct-vide.glow").dataset.place)]; expect(piece).toBe(it.solution![place]); }
      if (it.kind === "tour") { const [piece, place] = [e.$(".ct-piece.glow").dataset.piece, Number(e.$(".ct-etage.glow").dataset.place)]; expect(piece).toBe(it.etages![place]); }
    }
  });
  withDom("une aide n'écarte jamais la bonne réponse, et ne la nomme pas trop tôt", () => {
    for (const v of TOUTES) for (let g = 1; g <= 25; g++) {
      const it = impose(v, 6, g), e = ecran(it);
      for (const n of [1, 2, 3]) {
        const t = e.aide(n), bon = it.kind === "ranger" || it.kind === "vrai" ? it.ordre![0] : it.cible, b = e.t(bon);
        if (it.kind === "grille") { const i = e.$$(".ct-vide.glow").map((x) => Number(x.dataset.place))[0]; if (i !== undefined) expect(e.$(`.ct-piece[data-piece="${it.solution![i]}"]`).className).not.toMatch(/ct-pale|glow/); }
        else if (it.kind === "tour") expect(e.$$(".ct-etage.glow").length).toBe(0);
        else if (it.kind === "boites") expect(e.$$(".titem").length).toBe(it.choix.length);
        else if (it.kind === "equilibre") expect(e.$$(".ct-cubes").length).toBe(0);
        else { expect([it.kind, !!b]).toEqual([it.kind, true]); expect([it.kind, n, b.style.pointerEvents]).toEqual([it.kind, n, ""]); expect([it.kind, n, b.classList.contains("glow")]).toEqual([it.kind, n, false]); }
        if (it.kind === "ensemble") expect(t.toLowerCase()).not.toContain(MOITIES[it.cible].nom);
        if (it.kind === "intrus") expect(t).not.toContain(CHOSE[it.cible].nom);
      }
    }
  });
  withDom("l'aide d'un indice ne garde que ceux qui conviennent", () => {
    for (const it of items(6).filter((x) => x.kind === "qui").slice(0, 200)) {
      const e = ecran(it), pales = () => e.$$(".ct-suspect").filter((c) => c.style.pointerEvents === "none").map((c) => c.dataset.t!), suspect = (x: string) => (it.genre === "cousins" ? cousin(x) : SUSPECT[x]);
      const l = it.indices!, traits = it.genre === "cousins" ? TRAITS_COUSINS : TRAITS_ANIMAUX, dit = (i: { trait: string; non?: boolean }) => (i.non ? traits[i.trait].non : traits[i.trait].oui), ceux = l[0].non ? traits[l[0].trait].sans : traits[l[0].trait].ceux;
      expect(e.aide(1)).toBe(`Cherche d'abord ${ceux}.`); expect(pales()).toEqual([]);
      expect(e.aide(2)).toBe(`Voilà ${ceux}.${l.length > 2 ? ` Et maintenant, un autre indice. ${dit(l[1])}` : ""}`); expect(pales().sort()).toEqual(it.choix.filter((x) => !correspond(suspect(x), it.indices![0])).sort());
      expect(e.aide(3)).toBe(`Et maintenant, ${l.length > 2 ? "le dernier" : "l'autre"} indice. ${dit(l[l.length - 1])}`);
      if (it.indices!.length > 2) { expect(pales().sort()).toEqual(it.choix.filter((x) => !it.indices!.slice(0, 2).every((i) => correspond(suspect(x), i))).sort()); }
    }
  });
});

describe("ranger sur l'étagère", () => {
  withDom("toucher la plus petite la pose à la première place ; une autre dit qu'il y a plus petit", async () => {
    const it = impose({ kind: "ranger", serie: "cles", n: 5 }), e = ecran(it);
    e.t("3").click(); expect(e.j.reponses).toEqual([{ ok: false, dit: "Il y en a une plus petite. Cherche encore.", el: e.t("3") }]);
    for (const [i, id] of it.ordre!.entries()) { e.t(id).click(); expect(await jusqua(() => e.$$(".ct-place.ct-pleine").length === i + 1)).toBe(true); await attendre(12); }
    // (quand il n'en reste qu'une, on ne demande plus laquelle)
    expect(e.j.etapes).toEqual([...Array(3).fill("Et maintenant, laquelle est la plus petite ?"), "Et après ?"]); expect(e.j.dits).toEqual(Array(4).fill("Et après ?"));
    expect(e.j.reponses.at(-1)!.ok).toBe(true); expect(cassetetes.success!(it)).toBe("Oui ! De la plus petite à la plus grande.");
    expect(e.$$(".ct-place").map((p) => p.getAttribute("aria-label"))).toEqual(["Taille 1", "Taille 2", "Taille 3", "Taille 4", "Taille 5"]);
  });
  /** Des images qui volent pour de vrai, le temps d'un test : chacune a une place, et ses animations durent. */
  async function enVol(faire: () => Promise<void>) {
    const P = HTMLElement.prototype as any, E = Element.prototype as any, avant = [P.getBoundingClientRect, E.animate];
    P.getBoundingClientRect = () => ({ left: 10, top: 10, right: 110, bottom: 110, width: 100, height: 100, x: 10, y: 10 });
    E.animate = (_k: unknown, o: any) => { const a: any = { cancel() {}, onfinish: null }; a.finished = new Promise<void>((r) => setTimeout(() => { r(); a.onfinish?.(); }, typeof o === "number" ? o : (o.duration ?? 0) + (o.delay ?? 0))); return a; };
    try { await faire(); } finally { [P.getBoundingClientRect, E.animate] = avant; }
  }
  withDom("l'enfant va vite : trois pièces touchées d'affilée se posent toutes, dans l'ordre ; une erreur entre deux ne bloque rien", () => enVol(async () => {
    for (const ecart of [0, 120, 300]) {
      const it = impose({ kind: "ranger", serie: "poupees", n: 3 }), e = ecran(it);
      for (const id of ["1", "3", "5"]) { e.t(id).click(); if (ecart) await attendre(ecart); }
      expect(await jusqua(() => e.j.reponses.length > 0)).toBe(true); expect([ecart, e.j.reponses.map((r) => r.ok)]).toEqual([ecart, [true]]); expect(e.$$(".ct-place img").length).toBe(3); expect(e.j.etapes.length).toBe(2); expect(document.querySelectorAll(".tghost").length).toBe(0);
    }
    const e = ecran(impose({ kind: "ranger", serie: "poupees", n: 3 })); e.t("1").click(); e.t("5").click(); expect(e.j.reponses.map((r) => r.dit)).toEqual(["Il y en a une plus petite. Cherche encore."]); e.t("3").click(); e.t("5").click(); expect(await jusqua(() => e.j.reponses.length > 1)).toBe(true); expect(e.j.reponses[1].ok).toBe(true);
  }));
  withDom("une erreur pendant qu'une pièce vole encore : Rico dit l'erreur, et « Et après ? » ne la coupe pas", () => enVol(async () => {
    const e = ecran(impose({ kind: "ranger", serie: "poupees", n: 5 })); e.t("1").click(); await attendre(60); e.t("4").click(); expect(e.j.reponses[0].dit).toBe("Il y en a une plus petite. Cherche encore."); await attendre(700); expect(e.$$(".ct-place.ct-pleine").length).toBe(1); expect(e.j.dits).toEqual([]);
    e.t("2").click(); expect(await jusqua(() => e.j.dits.length > 0)).toBe(true); expect(e.j.dits).toEqual(["Et après ?"]);
  }));
  withDom("ce qu'une aide a écarté revient à l'étape suivante : l'enfant peut finir", async () => {
    for (const v of [{ kind: "ranger", n: 3 }, { kind: "ranger", n: 5, sens: "descend" }, { kind: "vrai" }]) {
      const it = impose(v), e = ecran(it), reste = () => e.$$(".ct-a-ranger:not(.ct-partie)");
      for (const [i, id] of it.ordre!.entries()) {
        for (const n of [1, 2, 3, 4]) e.aide(n);
        expect(reste().filter((x) => x.style.pointerEvents === "none").length).toBe(reste().length > 2 ? 1 : 0);
        e.t(id).click(); expect(await jusqua(() => e.$$(".ct-place.ct-pleine").length === i + 1)).toBe(true); await attendre(12);
        if (i < it.ordre!.length - 1) for (const x of reste()) expect([x.dataset.t, x.style.pointerEvents, x.style.opacity, x.classList.contains("glow")]).toEqual([x.dataset.t, "", "", false]);
      }
      expect(e.j.reponses.at(-1)!.ok).toBe(true);
    }
  });
  withDom("du plus grand au plus petit : les mots suivent le sens, le genre, et la longueur", () => {
    const e = ecran(impose({ kind: "ranger", serie: "sapins", n: 5, sens: "descend" })); e.t("2").click();
    expect(e.j.reponses[0].dit).toBe("Il y en a un plus grand. Cherche encore.");
    expect(impose({ kind: "ranger", serie: "crayons", n: 3 }).prompt).toBe("Range les crayons, du plus court au plus long."); expect(impose({ kind: "ranger", serie: "etoiles", n: 5, sens: "descend" }).prompt).toBe("Range les étoiles, de la plus grande à la plus petite.");
    expect(e.$(".ct-coin").className).toContain("ct-descend");
  });
  withDom("en vrai : l'erreur nomme ce qu'on a touché", () => {
    const e = ecran(impose({ kind: "vrai", trois: ["fourmi", "chat", "baleine"] })); e.t("baleine").click();
    expect(e.j.reponses[0].dit).toBe("En vrai, il y a plus petit que la baleine. Cherche encore."); expect(e.t("chat").getAttribute("aria-label")).toBe("Le chat");
  });
});

describe("la balance", () => {
  const angle = (e: ReturnType<typeof ecran>) => Number(e.$(".ct-fleau").style.transform.match(/rotate\((-?[\d.]+)deg/)![1]);
  withDom("elle penche du côté du plus lourd ; les cadeaux ne disent pas ce qu'ils cachent", async () => {
    for (let g = 1; g <= 8; g++) for (const kind of ["peser", "cadeaux"]) {
      const it = impose({ kind, paire: ["brique", "plume"] }, 3, g), e = ecran(it), droite = it.paire![1] === "brique";
      expect(await jusqua(() => Math.abs(angle(e)) > 10.9)).toBe(true); expect([kind, g, angle(e) > 0]).toEqual([kind, g, droite]);
      if (kind === "cadeaux") { expect(e.$$(".ct-chose").map((x) => x.getAttribute("aria-label"))).toEqual(["Le cadeau de gauche", "Le cadeau de droite"]); expect(new Set(e.$$(".ct-chose img").map((x) => x.getAttribute("src"))).size).toBe(1); }
    }
  });
  withDom("deviner : on pèse après avoir répondu, juste ou pas ; la balance donne raison au plus lourd", async () => {
    for (const juste of [true, false]) {
      const it = impose({ kind: "deviner", paire: ["ballon", "caillou"] }), e = ecran(it);
      expect(angle(e)).toBe(0); expect(e.$$(".ct-charge .ct-chose").length).toBe(0);
      e.t(juste ? "caillou" : "ballon").click(); expect(e.j.reponses[0].ok).toBe(juste);
      expect(await jusqua(() => Math.abs(angle(e)) > 10.9)).toBe(true); expect(angle(e) > 0).toBe(it.paire![1] === "caillou");
      if (!juste) expect(e.j.reponses[0].dit).toBe("Regarde la balance ! Elle descend de l'autre côté.");
      expect(e.j.fins.length).toBe(juste ? 1 : 0);
    }
    expect(cassetetes.success!(impose({ kind: "deviner", paire: ["ballon", "caillou"] }))).toBe("Oui ! Le petit caillou est plus lourd que le grand ballon. Grand, ça ne veut pas dire lourd.");
    expect(cassetetes.success!(impose({ kind: "deviner", paire: ["citrouille", "fraise"] }))).toBe("Oui ! La grosse citrouille est plus lourde que la petite fraise.");
  });
  withDom("les cubes : un de trop n'est pas une erreur ; la balance droite gagne", async () => {
    const it = impose({ kind: "equilibre", jouet: "robot", cubes: 3 }), e = ecran(it), cubes = () => Number(e.stage.querySelector<HTMLElement>(".ct-cubes")?.dataset.cubes ?? 0);
    expect(it.prompt).toBe("Combien de cubes faut-il, pour peser autant que le robot ? Ajoute des cubes, jusqu'à ce que la balance soit bien droite.");
    // trop vite : quatre cubes d'un coup
    for (let k = 0; k < 4; k++) e.$(".ct-plus").click();
    expect(cubes()).toBe(4); expect(await jusqua(() => e.j.dits.length > 0)).toBe(true);
    expect(e.j.dits).toEqual(["Il y a trop de cubes. Touche les cubes de la balance, pour en enlever un."]); expect(e.j.reponses).toEqual([]); expect(angle(e)).toBeGreaterThan(0);
    e.$(".ct-cubes").click(); expect(cubes()).toBe(3); expect(await jusqua(() => e.j.reponses.length > 0)).toBe(true);
    expect(e.j.reponses[0].ok).toBe(true); expect(angle(e)).toBe(0); expect(cassetetes.success!(it)).toBe("Oui ! Le robot pèse autant que trois cubes.");
    e.$(".ct-plus").click(); expect(cubes()).toBe(3); // c'est fini
  });
  withDom("les cubes : l'aide n'en pose jamais trop, et enlève celui de trop ; seul ce qui sert à compter se touche", async () => {
    const it = impose({ kind: "equilibre", jouet: "robot", cubes: 2 }), e = ecran(it), cubes = () => Number(e.stage.querySelector<HTMLElement>(".ct-cubes")?.dataset.cubes ?? 0), plus = e.$(".ct-plus");
    expect(e.$$("button").length).toBe(1); // le jouet se regarde, il ne se touche pas
    expect([1, 2, 3].map(e.aide)).toEqual(["Touche le cube, en bas, pour en ajouter un.", "Le jouet est toujours le plus lourd. Ajoute un cube.", "Quand la balance est droite, les deux côtés pèsent pareil."]); expect(plus.className).toContain("glow");
    for (let k = 1; k <= 6; k++) { const t = e.aide(4); expect(cubes()).toBe(Math.min(k, 2)); expect(t).toBe(k <= 2 ? "Un cube de plus." : "Quand la balance est droite, les deux côtés pèsent pareil."); if (k > 2) expect(plus.className).not.toContain("glow"); }
    expect(await jusqua(() => e.j.reponses.length > 0)).toBe(true); expect(e.j.reponses[0].ok).toBe(true); expect(e.j.dits).toEqual([]);
    const f = ecran(it), n = () => Number(f.stage.querySelector<HTMLElement>(".ct-cubes")!.dataset.cubes); f.aide(3); for (let k = 0; k < 4; k++) f.$(".ct-plus").click(); expect(n()).toBe(4);
    expect(f.aide(2)).toBe("Il y a trop de cubes. Touche les cubes de la balance, pour en enlever un."); expect(f.$$(".glow").map((x) => x.className)).toEqual(["ct-cubes glow"]); expect(f.aide(4)).toBe("Un cube de moins."); expect(n()).toBe(3);
    // au clavier : les cubes gardent le foyer quand on en enlève un, puis le « + »
    f.$(".ct-cubes").focus(); f.$(".ct-cubes").click(); expect((document.activeElement as HTMLElement).dataset.cubes).toBe("2");
  });
  withDom("deviner : une fois pesées, les choses se touchent aussi sur la balance, et l'aide parle de la balance", async () => {
    const it = impose({ kind: "deviner", paire: ["plume", "pomme"] }), e = ecran(it), sur = (id: string) => e.$(`.ct-charge [data-t="${id}"]`);
    expect([1, 2].map(e.aide)).toEqual(["Imagine que tu les portes, dans tes deux mains.", "Grand, ça ne veut pas dire lourd."]); expect(e.$$(".ct-charge .ct-chose").length).toBe(0);
    e.$('.ct-deviner [data-t="plume"]').click(); expect(await jusqua(() => !!sur("plume") && !!sur("pomme"))).toBe(true);
    expect([1, 2, 3].map(e.aide)).toEqual(["Le plus lourd fait descendre la balance.", "Quel plateau est descendu ?", "Le plateau le plus bas porte le plus lourd."]);
    sur("plume").click(); expect(e.j.reponses.at(-1)!.dit).toBe("Regarde la balance ! Elle descend de l'autre côté."); sur("pomme").click(); expect(e.j.reponses.at(-1)!.ok).toBe(true);
    const f = ecran(it); expect(f.aide(3)).toBe("On va les peser. Regarde bien la balance."); expect(await jusqua(() => f.$$(".ct-charge .ct-chose").length === 2)).toBe(true); expect(f.aide(4)).toBe("La bonne image, c'est celle qui brille."); expect(f.$$(".glow").map((x) => x.dataset.t)).toEqual(["pomme"]);
  });
  withDom("deux balances : un jouet se touche aussi sur sa balance ; leur nom s'accorde", () => {
    const it = impose({ kind: "trois", trois: ["auto", "robot", "canard"], cherche: "lourd" }, 5), e = ecran(it); expect(e.$$(".ct-balance").map((b) => b.getAttribute("aria-label")).sort()[0]).toMatch(/^La balance de (droite|gauche) : (la petite voiture est plus lourde que le robot|le robot est plus lourd que le canard)$/);
    expect(e.$$(".ct-balance").some((b) => /la petite voiture est plus lourde que le robot$/.test(b.getAttribute("aria-label")!))).toBe(true);
    e.$('.ct-balance [data-t="canard"]').click(); expect(e.j.reponses[0]).toMatchObject({ ok: false, dit: "Un autre jouet est plus lourd que le canard. Cherche encore." }); e.$('.ct-balance [data-t="auto"]').click(); expect(e.j.reponses[1].ok).toBe(true);
  });
  withDom("deux balances, trois jouets : celui du milieu est sur les deux", async () => {
    for (let g = 1; g <= 6; g++) {
      const it = impose({ kind: "trois", trois: ["ourson", "robot", "canard"], cherche: g % 2 ? "lourd" : "leger" }, 5, g), e = ecran(it), noms = e.$$(".ct-balance").map((b) => Array.from(b.querySelectorAll(".ct-chose")).map((x) => x.getAttribute("aria-label")!));
      expect(noms.map((l) => l.includes("Le robot"))).toEqual([true, true]); expect(noms.flat().sort()).toEqual(["L'ourson", "Le canard", "Le robot", "Le robot"]);
      expect(await jusqua(() => e.$$(".ct-fleau").every((f) => /rotate\(-?10\.00deg/.test(f.style.transform)))).toBe(true);
      // le plus lourd des deux est du côté qui descend
      const ORDRE = ["Le canard", "Le robot", "L'ourson"];
      e.$$(".ct-balance").forEach((b, k) => { const versDroite = b.querySelector<HTMLElement>(".ct-fleau")!.style.transform.includes("(10"), [gauche, droite] = noms[k]; expect(ORDRE.indexOf(droite) > ORDRE.indexOf(gauche)).toBe(versDroite); });
    }
  });
});

describe("la grille, au doigt et sans glisser", () => {
  const poser = (e: ReturnType<typeof ecran>, i: number, id: string) => { e.$(`.ct-piece[data-piece="${id}"]`).click(); e.$(`[data-place="${i}"]`).click(); };
  withDom("chaque image posée est une étape ; une image déjà là se montre, et Rico dit où", () => {
    let lignes = 0, colonnes = 0, peutEtre = 0;
    for (const it of [...items(4), ...items(5)].filter((x) => x.kind === "grille").slice(0, 260)) {
      const e = ecran(it), etat = [...it.depart!], n = Math.sqrt(etat.length);
      for (const i of it.depart!.flatMap((x, k) => (x === null ? [k] : []))) {
        for (const id of it.images!) {
          if (id === it.solution![i]) continue;
          const avant = e.j.reponses.length, aides = e.j.aides.length, l = Math.floor(i / n), c = i % n;
          poser(e, i, id);
          const surLigne = etat.some((x, k) => x === id && Math.floor(k / n) === l), surColonne = etat.some((x, k) => x === id && k % n === c), nom = imageDeGrille(id).nom;
          if (surLigne || surColonne) {
            expect(e.j.reponses.length).toBe(avant + 1); const r = e.j.reponses.at(-1)!; expect(r.ok).toBe(false);
            expect(r.dit).toBe(surLigne ? `Il y a déjà ${nom} sur cette ligne. Cherche encore.` : `Il y a déjà ${nom} dans cette colonne. Cherche encore.`); expect(muettes(r.dit!)).toEqual([]);
            // celles qui brillent sont bien les mêmes images, sur sa ligne ou dans sa colonne
            const c2 = e.$$(".ct-case").flatMap((x, k) => (x.classList.contains("ct-conflit") ? [k] : [])); expect(c2.length).toBeGreaterThan(0); for (const k of c2) { expect(etat[k]).toBe(id); expect(Math.floor(k / n) === l || k % n === c).toBe(true); }
            if (surLigne) lignes++; else colonnes++;
          } else {
            // elle pourrait y aller : une aide, pas une erreur, et elle montre une case où l'on peut savoir
            expect(e.j.reponses.length).toBe(avant); expect(e.j.aides.length).toBe(aides + 1); expect(e.j.aides.at(-1)).toMatch(e.j.aides.length === aides + 1 && e.$$(".ct-pale").length ? /^Peut-être, mais on ne peut pas encore le savoir\. (Pour la case|Mets l'image)/ : /^Peut-être, mais on ne peut pas encore le savoir\. Regarde plutôt la case qui brille\.$/); expect(muettes(e.j.aides.at(-1)!)).toEqual([]);
            expect(casesFaciles(etat, it.images!)).toContain(Number(e.$(".ct-vide.glow").dataset.place)); peutEtre++;
          }
        }
        const etapes = e.j.etapes.length; poser(e, i, it.solution![i]); etat[i] = it.solution![i];
        if (etat.includes(null)) { expect(e.j.etapes.length).toBe(etapes + 1); expect(e.j.etapes.at(-1)).toBe(etat.filter((x) => !x).length > 1 ? "Remplis les autres cases." : "Remplis la dernière case."); expect(e.$$(".glow,.ct-pale,.ct-lue").length).toBe(0); } else { expect(e.j.reponses.at(-1)!.ok).toBe(true); expect(e.j.fins.length).toBe(1); }
      }
      expect(e.$$(".ct-case").map((x) => x.getAttribute("aria-label")!.toLowerCase())).toEqual(it.solution!.map((x) => imageDeGrille(x).nom.toLowerCase()));
    }
    expect(Math.min(lignes, colonnes, peutEtre)).toBeGreaterThan(50);
  });
  withDom("la troisième aide pâlit les images déjà sur la ligne ou dans la colonne : il n'en reste qu'une", () => {
    for (const it of items(5).filter((x) => x.kind === "grille").slice(0, 80)) { const e = ecran(it); e.aide(1); e.aide(2); e.aide(3); const i = Number(e.$(".ct-vide.glow").dataset.place), nettes = e.$$(".ct-piece:not(.ct-pale)").map((p) => p.dataset.piece); expect(nettes).toEqual([it.solution![i]]); }
  });
});

describe("la tour, avec ses indices", () => {
  // ce que chaque phrase laisse possible, relu sans l'appli
  const vraie = (tour: string[], i: any) => "etage" in i ? (tour[i.etage] === i.qui) !== !!i.non : i.sens === "dessus" ? tour.indexOf(i.qui) > tour.indexOf(i.de) : tour.indexOf(i.qui) < tour.indexOf(i.de);
  const toutes = (l: string[]): string[][] => l.length < 2 ? [l] : l.flatMap((x) => toutes(l.filter((y) => y !== x)).map((t) => [x, ...t]));
  withDom("chaque ami à son étage ; une erreur redit l'indice qu'elle contredit ; sinon, il faut mettre les indices ensemble", async () => {
    let contredits = 0, ensemble = 0;
    for (const it of items(6).filter((x) => x.kind === "tour").slice(0, 60)) {
      const e = ecran(it), logis: (string | null)[] = [null, null, null];
      expect(spokenOptions(e.stage).map((o) => o.text)).toEqual(it.indicesTour!.map(ditTour)); // Rico lit les indices, un par un
      for (const id of it.etages!) {
        const bon = it.etages!.indexOf(id);
        for (let k = 0; k < 3; k++) if (k !== bon && !logis[k]) {
          const avant = e.j.reponses.length, essai = [...logis]; essai[k] = id;
          e.$(`.ct-piece[data-piece="${id}"]`).click(); e.$(`.ct-etage[data-place="${k}"]`).click();
          const seuls = it.indicesTour!.filter((i) => !toutes(it.etages!).some((t) => essai.every((x, j) => !x || t[j] === x) && vraie(t, i)));
          if (seuls.length) { const r = e.j.reponses.at(-1)!; expect(e.j.reponses.length).toBe(avant + 1); expect([r.ok, r.dit]).toEqual([false, `Écoute encore. ${ditTour(seuls[0])}`]); expect(muettes(r.dit!)).toEqual([]); contredits++; }
          else {
            // tous les indices sont donnés dès le début : jamais « on ne peut pas le savoir » ; et l'aide montre un autre ami, s'il est aussi facile
            const t = e.j.aides.at(-1)!; expect(e.j.reponses.length).toBe(avant); expect(t).toMatch(/^Pas là\. Mets les indices ensemble\. /); expect(muettes(t)).toEqual([]); ensemble++;
          }
        }
        e.$(`.ct-piece[data-piece="${id}"]`).click(); e.$(`.ct-etage[data-place="${bon}"]`).click(); logis[bon] = id;
        expect(await jusqua(() => !!e.stage.querySelector(`[data-loge="${id}"]`))).toBe(true); await attendre(4);
        expect(e.j.etapes.at(-1)).toBe(logis.filter((x) => !x).length === 2 ? "Et les autres, où habitent-ils ?" : logis.includes(null) ? "Il reste un ami. Où habite-t-il ?" : e.j.etapes.at(-1)!); expect(e.$$(".glow,.ct-pas-ici").length).toBe(0);
      }
      expect(e.j.reponses.at(-1)!.ok).toBe(true); expect(e.j.etapes.length).toBe(2);
      expect(e.$$(".ct-etage").map((x) => x.querySelector<HTMLElement>("[data-loge]")!.dataset.loge)).toEqual([...it.etages!].reverse()); // de haut en bas
    }
    expect(contredits).toBeGreaterThan(40); expect(ensemble).toBeGreaterThan(5);
  });
  withDom("ses aides : l'ami qui brille est celui qu'elles nomment ; l'étage barré n'est pas le sien, l'étage qui brille est le sien", () => {
    let autre = 0, meme = 0;
    for (const it of items(6).filter((x) => x.kind === "tour").slice(0, 200)) {
      const e = ecran(it), bete = () => e.$(".ct-piece.glow").dataset.piece!, etage = (cls: string) => e.$$(cls).map((x) => it.etages![Number((x.closest(".ct-etage") as HTMLElement).dataset.place)]);
      expect(e.aide(1)).toBe("Commence par l'indice le plus facile."); expect(e.$$(".glow").length).toBe(0);
      expect(e.aide(2)).toBe(`Cherche d'abord où habite ${CHOSE[bete()].nom}.`); const qui = bete();
      // aucun autre ne se trouve avec moins d'indices
      const combien = (id: string) => { for (let n = 1; n <= it.indicesTour!.length; n++) for (let g = 0; g < 1 << it.indicesTour!.length; g++) { const l = it.indicesTour!.filter((_, i) => g & (1 << i)); if (l.length === n && new Set(toutes(it.etages!).filter((t) => l.every((i) => vraie(t, i))).map((t) => t.indexOf(id))).size === 1) return n; } return 9; };
      expect(combien(qui)).toBe(Math.min(...it.etages!.map(combien)));
      expect(e.aide(3)).toBe(`Regarde l'étage barré : ${CHOSE[qui].nom} n'habite pas là.`); expect(bete()).toBe(qui); expect(etage(".ct-pas-ici").length).toBe(1); expect(etage(".ct-pas-ici")[0]).not.toBe(qui); expect(e.$(".ct-pas-ici img").getAttribute("src")).toBe(e.$(`.ct-piece[data-piece="${qui}"] img`).getAttribute("src"));
      expect(e.aide(4)).toBe(`${Maj(CHOSE[qui].nom)} habite à l'étage qui brille.`); expect(etage(".ct-etage.glow")).toEqual([qui]); expect(e.$$(".ct-pas-ici").length).toBe(0);
      // un ami mis au mauvais étage, sans qu'un seul indice suffise à dire non : un autre, aussi facile, vient d'abord
      for (const id of it.etages!) for (let k = 0; k < 3; k++) { const f = ecran(it); if (it.etages![k] === id || it.indicesTour!.some((i) => !toutes(it.etages!).some((t) => t[k] === id && vraie(t, i)))) continue; f.$(`.ct-piece[data-piece="${id}"]`).click(); f.$(`.ct-etage[data-place="${k}"]`).click(); const montre = f.$(".ct-piece.glow").dataset.piece!; if (montre === id) { meme++; expect(it.etages!.filter((x) => x !== id).every((x) => combien(x) > combien(id))).toBe(true); } else autre++; }
    }
    expect(autre).toBeGreaterThan(meme * 3);
  });
  withDom("toucher un ami dit son nom sans être coupé par la question ; deux amis d'affilée trouvent leur étage", async () => {
    const it = impose({ kind: "tour", tour: ["chien", "souris", "chat"], indicesTour: [{ qui: "chat", etage: 2 }, { qui: "chien", sens: "dessous", de: "souris" }] }, 6), e = ecran(it);
    e.$('.ct-piece[data-piece="chat"]').click(); expect(e.j.redits).toEqual(["Le chat."]); e.$('.ct-etage[data-place="2"]').click(); e.$('.ct-piece[data-piece="chien"]').click(); e.$('.ct-etage[data-place="0"]').click(); e.$('.ct-piece[data-piece="souris"]').click(); e.$('.ct-etage[data-place="1"]').click();
    expect(await jusqua(() => e.j.reponses.length === 1)).toBe(true); expect(e.j.reponses[0].ok).toBe(true); expect(e.$$("[data-loge]").length).toBe(3);
  });
  withDom("la fiche d'un indice montre ce qu'il dit : l'étage allumé, ou l'un au-dessus de l'autre", () => {
    const e = ecran(impose({ kind: "tour", tour: ["chien", "souris", "chat"], indicesTour: [{ qui: "chat", etage: 2 }, { qui: "chien", sens: "dessous", de: "souris" }] }, 6)), [a, b] = e.$$(".ct-fiche");
    expect(Array.from(a.querySelectorAll(".ct-mini-etage")).map((x) => x.classList.contains("ct-ici"))).toEqual([true, false, false]); expect(a.querySelector(".ct-barre")).toBeNull();
    expect(Array.from(b.querySelectorAll(".ct-tete")).map((x) => x.classList.contains("ct-sujet"))).toEqual([false, true]); // la souris en haut, le chien (dont on parle) en bas
    a.click(); expect(e.j.redits).toEqual(["Le chat habite tout en haut."]);
    const non = ecran(impose({ kind: "tour", tour: ["chien", "souris", "chat"], indicesTour: [{ qui: "souris", etage: 2, non: true }, { qui: "chien", sens: "dessous", de: "souris" }] }, 6)); expect(non.$(".ct-fiche .ct-barre")).not.toBeNull();
  });
});

describe("deux boîtes", () => {
  withDom("chaque chose va dans sa boîte ; dans l'autre, Rico dit ce qu'elle est", async () => {
    for (const it of [1, 2].flatMap((n) => items(n).filter((x) => x.kind === "boites").slice(0, 80))) {
      const e = ecran(it), [a, b] = it.familles!;
      expect(e.$$("[data-bin]").map((x) => x.dataset.bin)).toEqual([a, b]); expect(spokenOptions(e.stage).map((o) => muettes(o.text))).toEqual([[], []]);
      for (const id of it.choix) {
        const f = mots(VRAI[a][0]).includes(id) && !mots(VRAI[b].join(" ")).includes(id) ? a : b, item = e.$(`[data-item="${id}"]`);
        const toucher = (z: string) => { item.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerId: 1, clientX: 5, clientY: 5 })); window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 5, clientY: 5 })); e.$(`[data-bin="${z}"]`).click(); };
        toucher(f === a ? b : a); const r = e.j.reponses.at(-1)!; expect([id, r.ok]).toEqual([id, false]); expect(r.dit!.startsWith(estDe(CHOSE[id], f))).toBe(true); expect(r.dit).toMatch(/dans l'autre boîte\.$/); expect(muettes(r.dit!)).toEqual([]);
        toucher(f); expect(e.stage.querySelector(`[data-item="${id}"]`)).toBeNull();
      }
      // les deux images de l'étiquette sont de la famille, et ne sont pas à ranger
      for (const f of [a, b]) expect(e.$$(`[data-bin="${f}"] .ct-etiquette img`).length).toBe(2);
    }
  });
});

describe("poser une pièce au doigt", () => {
  /** Un plateau simulé : deux pièces en bas, deux places en haut, de cent pixels. */
  function plateau(direct = false) {
    const racine = document.createElement("div"); document.body.replaceChildren(racine);
    const el = (cls: string, x: number, y: number) => { const b = document.createElement("button"); b.className = cls; b.innerHTML = "<i></i>"; (b as any).getBoundingClientRect = () => ({ left: x, top: y, right: x + 100, bottom: y + 100, width: 100, height: 100, x, y }); racine.append(b); return b; };
    const pieces = [el("p", 0, 300), el("p", 150, 300)], places = [el("l", 0, 0), el("l", 110, 0)], poses: [number, number][] = [], choisies: number[] = [];
    let actif = true;
    poseur(racine, { pieces: () => pieces, places: () => places, direct, actif: () => actif, choisie: (p) => choisies.push(pieces.indexOf(p as HTMLButtonElement)), poser: (p, l) => poses.push([pieces.indexOf(p as HTMLButtonElement), l ? places.indexOf(l as HTMLButtonElement) : -1]) });
    let t = 1000;
    const ev = (type: string, cible: EventTarget, x: number, y: number, pointerId = 1, plus: object = {}) => { const e = new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: pointerId === 1, pointerId, clientX: x, clientY: y, ...plus }); Object.defineProperty(e, "timeStamp", { value: (t += 20) }); cible.dispatchEvent(e); };
    const clic = (cible: HTMLElement, apres = 5) => { const e = new MouseEvent("click", { bubbles: true }); Object.defineProperty(e, "timeStamp", { value: (t += apres) }); cible.dispatchEvent(e); };
    return { racine, pieces, places, poses, choisies, ev, clic, geler: () => { actif = false; } };
  }
  withDom("glisser une pièce sur une place la pose ; à côté, dans la marge d'un doigt, aussi ; plus loin, non", () => {
    const p = plateau(), glisser = (x: number, y: number) => { p.ev("pointerdown", p.pieces[0].firstElementChild!, 50, 350); p.ev("pointermove", window, 40, 200); expect(document.querySelectorAll(".tghost").length).toBe(1); p.ev("pointermove", window, x, y); p.ev("pointerup", window, x, y); expect(document.querySelectorAll(".tghost").length).toBe(0); };
    glisser(50, 50); expect(p.poses).toEqual([[0, 0]]);
    glisser(60, 122); expect(p.poses.length).toBe(2); expect(p.poses[1]).toEqual([0, 0]); // 22 px sous la place
    glisser(108, 50); expect(p.poses[2]).toEqual([0, 1]); // entre les deux, dans la marge des deux : la plus proche
    glisser(103, 50); expect(p.poses[3]).toEqual([0, 0]);
    glisser(400, 160); expect(p.poses.length).toBe(4);
    expect(placeSous(p.places, 50, 127)).toBeNull(); expect(placeSous(p.places, 50, 125)).toBe(p.places[0]);
  });
  withDom("toucher la pièce, puis la place ; ou la place, puis la pièce ; le clic qui suit le doigt ne compte pas deux fois", () => {
    const p = plateau(), toucher = (b: HTMLElement) => { p.ev("pointerdown", b, 5, 305); p.ev("pointerup", window, 6, 306); p.clic(b); };
    toucher(p.pieces[1]); expect(p.choisies).toEqual([1]); expect(p.pieces[1].className).toContain("ct-choisie"); expect(p.pieces[1].getAttribute("aria-pressed")).toBe("true");
    p.clic(p.places[0]); expect(p.poses).toEqual([[1, 0]]); expect(p.pieces[1].className).not.toContain("ct-choisie");
    p.clic(p.places[1], 900); expect(p.places[1].className).toContain("ct-visee"); toucher(p.pieces[0]); expect(p.poses[1]).toEqual([0, 1]); expect(p.places[1].className).not.toContain("ct-visee");
    // au clavier, ou avec VoiceOver : un clic seul
    p.clic(p.pieces[0], 900); p.clic(p.places[0], 900); expect(p.poses[2]).toEqual([0, 0]);
    // la toucher encore la repose
    p.clic(p.pieces[0], 900); p.clic(p.pieces[0], 900); expect(p.pieces[0].className).not.toContain("ct-choisie"); p.clic(p.places[0], 900); expect(p.poses.length).toBe(3);
  });
  withDom("un doigt qui tremble a touché, pas glissé ; un deuxième doigt ne compte pas ; un geste coupé ne pose rien", () => {
    const p = plateau();
    p.ev("pointerdown", p.pieces[0], 50, 350); p.ev("pointermove", window, 62, 360); p.ev("pointerup", window, 64, 362); expect(p.choisies).toEqual([0]); expect(p.poses).toEqual([]); p.clic(p.pieces[0], 900);
    p.ev("pointerdown", p.pieces[0], 50, 350); p.ev("pointerdown", p.pieces[1], 200, 350, 2); p.ev("pointermove", window, 50, 50, 2); p.ev("pointerup", window, 50, 50, 2); expect(p.poses).toEqual([]);
    p.ev("pointermove", window, 50, 50); p.ev("pointercancel", window, 50, 50); expect(p.poses).toEqual([]); expect(document.querySelectorAll(".tghost").length).toBe(0); expect(p.pieces[0].className).not.toContain("ct-prise");
    p.geler(); p.ev("pointerdown", p.pieces[0], 50, 350); p.ev("pointermove", window, 50, 50); p.ev("pointerup", window, 50, 50); p.clic(p.pieces[0], 900); expect(p.poses).toEqual([]);
  });
  withDom("soulever une pièce, puis la reposer où elle était : l'enfant a changé d'avis, rien ne se passe", () => {
    for (const direct of [false, true]) { const p = plateau(direct); p.ev("pointerdown", p.pieces[0], 50, 350); p.ev("pointermove", window, 90, 230); p.ev("pointermove", window, 55, 345); p.ev("pointerup", window, 55, 345); p.clic(p.pieces[0]); expect([direct, p.poses, p.choisies]).toEqual([direct, [], []]); }
  });
  withDom("une main posée à côté n'empêche pas l'autre de glisser une pièce", () => {
    const p = plateau(); p.ev("pointerdown", p.racine, 500, 500, 1); p.ev("pointerdown", p.pieces[0], 50, 350, 2); p.ev("pointermove", window, 50, 200, 2); p.ev("pointermove", window, 50, 50, 2); p.ev("pointerup", window, 50, 50, 2); expect(p.poses).toEqual([[0, 0]]); p.ev("pointerup", window, 500, 500, 1); expect(p.poses.length).toBe(1);
  });
  withDom("les boîtes : toucher une image la choisit, même si le clic arrive un peu à côté du doigt levé ; plus tard, un clic seul la relâche", () => {
    const e = ecran(impose({ kind: "boites", familles: ["animal", "fruit"], choses: ["chat", "pomme"] })), x = e.$('[data-item="chat"]'); let t = 5000;
    const ev = (type: string, cible: EventTarget, X: number, Y: number) => { const v = new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, clientX: X, clientY: Y }); Object.defineProperty(v, "timeStamp", { value: (t += 20) }); cible.dispatchEvent(v); };
    const clic = (X: number, Y: number, apres: number) => { const v = new MouseEvent("click", { bubbles: true, clientX: X, clientY: Y }); Object.defineProperty(v, "timeStamp", { value: (t += apres) }); x.dispatchEvent(v); };
    ev("pointerdown", x, 50, 50); ev("pointerup", window, 52, 51); clic(61, 58, 5); expect(x.className).toContain("selected"); clic(50, 50, 900); expect(x.className).not.toContain("selected"); clic(50, 50, 900); expect(x.className).toContain("selected");
  });
  withDom("sur l'étagère, toucher suffit", () => { const p = plateau(true); p.ev("pointerdown", p.pieces[1], 160, 310); p.ev("pointerup", window, 160, 310); p.clic(p.pieces[1]); expect(p.poses).toEqual([[1, -1]]); });
});

describe("les scènes", () => {
  const scene = (sc: import("../src/host").ScenePartie) => { const s = document.createElement("div"); s.className = "screen"; s.append(sc.el); document.body.replaceChildren(s); let fini = false; void sc.fin.then(() => { fini = true; }); return { fini: () => fini, $: (x: string) => sc.el.querySelector<HTMLElement>(x)!, $$: (x: string) => Array.from(sc.el.querySelectorAll<HTMLElement>(x)) }; };
  const dire = () => { const dits: string[] = []; return { dits, dire: (t: string) => { dits.push(t); return attendre(2); } }; };
  withDom("essayer la balance : deux pesées, et Rico dit vrai", async () => {
    const d = dire(), sc = V.essaiBalance(d.dire), e = scene(sc), toucher = async (id: string) => { e.$(`[data-piece="${id}"]`).click(); expect(await jusqua(() => !!e.$(`.ct-charge [aria-label="${PESE[id].nom.replace(/^l/, "L")}"]`))).toBe(true); };
    expect(muettes(sc.texte)).toEqual([]);
    await toucher("plume"); await jusqua(() => d.dits.length > 0, 60); expect(d.dits).toEqual([]);
    await jusqua(() => /rotate\(-/.test(e.$(".ct-fleau").style.transform)); // une plume seule fait déjà pencher
    await attendre(1250); await toucher("brique"); expect(await jusqua(() => d.dits.includes(V.ESSAI.encore))).toBe(true); expect(d.dits[0]).toBe("La brique est plus lourde que la plume.");
    await attendre(30); await toucher("pomme"); expect(await jusqua(() => e.fini(), 6000)).toBe(true);
    expect(d.dits[2]).toMatch(/^La (brique est plus lourde que la pomme|pomme est plus lourde que la plume)\.$/); expect(d.dits.at(-1)).toBe(V.ESSAI.fin); for (const t of d.dits) expect(muettes(t)).toEqual([]);
  });
  withDom("essayer la balance : une image touchée pendant qu'elle penche attend son tour", async () => {
    const d = dire(), sc = V.essaiBalance(d.dire), e = scene(sc), sur = () => e.$$(".ct-charge [aria-label]").map((x) => x.getAttribute("aria-label")); expect(e.$$("button").length).toBe(5); // quatre images et la flèche : les plateaux ne sont pas des boutons
    e.$('[data-piece="plume"]').click(); e.$('[data-piece="brique"]').click(); expect(await jusqua(() => sur().length === 2)).toBe(true); expect(sur()).toEqual(["La plume", "La brique"]); expect(await jusqua(() => d.dits.length > 0)).toBe(true); expect(d.dits[0]).toBe("La brique est plus lourde que la plume.");
    // la deuxième touchée deux fois : elle se pose, et Rico dit ce qu'on voit, puis la règle
    const d3 = dire(), g = scene(V.essaiBalance(d3.dire)); g.$('[data-piece="plume"]').click(); expect(await jusqua(() => g.$$(".ct-charge [aria-label]").length === 1)).toBe(true); await attendre(1250); const b = g.$('[data-piece="brique"]'); b.click(); b.click(); await attendre(20); b.click(); expect(await jusqua(() => d3.dits.length === 2)).toBe(true); expect(d3.dits).toEqual(["La brique est plus lourde que la plume.", V.ESSAI.encore]);
    // l'aide qui pose elle-même les images n'attend pas dans une boucle sans fin, même si la balance penche déjà
    const d2 = dire(), s2 = V.essaiBalance(d2.dire), f = scene(s2); f.$('[data-piece="pomme"]').click(); for (const k of [1, 2, 3, 4]) s2.indice(k); expect(await jusqua(() => d2.dits.some((t) => /est plus lourde? que/.test(t)), 6000)).toBe(true);
  });
  withDom("essayer la balance : « Revenir à la carte ? », puis « Non, je reste » : ce qui a été coupé se redit, et l'essai finit", async () => {
    const dits: string[] = [], sc = V.essaiBalance((t) => { dits.push(t); return attendre(30); }), e = scene(sc), fenetre = () => { const o = document.createElement("div"); o.className = "overlay"; document.querySelector(".screen")!.append(o); return o; }, pese = async (id: string, n: number) => { e.$(`[data-piece="${id}"]`).click(); expect(await jusqua(() => dits.length === n)).toBe(true); };
    sc.reprendre!(); expect(dits).toEqual([]); // rien n'a été coupé
    e.$('[data-piece="plume"]').click(); await attendre(1250); await pese("brique", 1); let o = fenetre(); await attendre(60); expect(dits.length).toBe(1); o.remove(); sc.reprendre!(); expect(await jusqua(() => dits.length === 3)).toBe(true); expect(dits.slice(1)).toEqual(["La brique est plus lourde que la plume.", V.ESSAI.encore]);
    // la fenêtre coupe la dernière phrase : l'essai ne passe pas à la suite dans son dos
    await attendre(40); await pese("pomme", 5); expect(dits[4]).toBe(V.ESSAI.fin); o = fenetre(); await attendre(80); expect(e.fini()).toBe(false); o.remove(); sc.reprendre!(); expect(await jusqua(() => e.fini())).toBe(true); expect(dits.slice(5)).toEqual([dits[3], V.ESSAI.fin]);
  });
  withDom("la règle de la grille : une ligne, puis une colonne ; chaque image y est une fois", async () => {
    const d = dire(), sc = V.regleGrille(d.dire), e = scene(sc);
    expect(e.$$(".ct-fleche:not([disabled])").length).toBe(3); e.$('[data-fleche="colonne-0"]').click(); await attendre(20); expect(d.dits).toEqual([]);
    e.$('[data-fleche="ligne-1"]').click(); expect(await jusqua(() => d.dits.includes(V.REGLE.colonne))).toBe(true);
    expect(d.dits.slice(0, 3).sort()).toEqual(["La banane.", "La pomme.", "Le raisin."]); expect(sc.texte).toBe(V.REGLE.colonne);
    await attendre(10); d.dits.length = 0; e.$('[data-fleche="colonne-2"]').click(); expect(await jusqua(() => e.fini())).toBe(true); expect(d.dits.slice(0, 3).sort()).toEqual(["La banane.", "La pomme.", "Le raisin."]); expect(d.dits[3]).toBe(V.REGLE.fin);
  });
  withDom("le coffre : trois clés, trois serrures ; une mauvaise clé revient, rien n'est compté", async () => {
    for (let g = 1; g <= 5; g++) {
      const d = dire(), r = makeRng(g), sc = V.coffre(d.dire, (l) => r.shuffle(l)), e = scene(sc), cles = e.$$(".ct-cle"), serrures = e.$$(".ct-serrure");
      expect([...cles.map((c) => c.dataset.piece)].sort()).toEqual([...serrures.map((s) => s.dataset.place)].sort());
      const mauvaise = serrures.find((s) => s.dataset.place !== cles[0].dataset.piece)!; cles[0].click(); mauvaise.click(); expect(d.dits).toEqual([V.COFFRE.non]); expect(cles[0].className).not.toContain("ct-partie");
      for (const [i, c] of cles.entries()) { c.click(); serrures.find((s) => s.dataset.place === c.dataset.piece)!.click(); expect(await jusqua(() => e.$$(".ct-tournee").length === i + 1)).toBe(true); await attendre(5); }
      expect(await jusqua(() => e.fini())).toBe(true); expect(e.$(".ct-coffre").className).toContain("ct-est-ouvert"); expect(e.$$(".ct-tresor").length).toBe(3); expect(d.dits.at(-1)).toBe(V.COFFRE.fin); for (const t of d.dits) expect(muettes(t)).toEqual([]);
    }
  });
  withDom("le coffre : une clé qui n'entre pas pendant qu'une autre tourne : « Clac ! » ne la coupe pas", async () => {
    const P = HTMLElement.prototype as any, E = Element.prototype as any, avant = [P.getBoundingClientRect, E.animate]; P.getBoundingClientRect = () => ({ left: 10, top: 10, right: 110, bottom: 110, width: 100, height: 100, x: 10, y: 10 }); E.animate = () => ({ cancel() {}, finished: attendre(150) });
    try {
      const d = dire(), e = scene(V.coffre(d.dire, (l) => [...l])), [a, b, c] = e.$$(".ct-cle"), serrure = (x: HTMLElement) => e.$(`.ct-serrure[data-place="${x.dataset.piece}"]`); a.click(); serrure(a).click(); await attendre(30); b.click(); serrure(c).click();
      await attendre(300); expect(d.dits).toEqual([V.COFFRE.non]); b.click(); serrure(b).click(); expect(await jusqua(() => d.dits.length === 2)).toBe(true); expect(d.dits[1]).toBe(V.COFFRE.clic);
    } finally { [P.getBoundingClientRect, E.animate] = avant; }
  });
  withDom("le coffre : les trois clés données d'affilée tournent toutes", async () => {
    const d = dire(), e = scene(V.coffre(d.dire, (l) => [...l])); for (const c of e.$$(".ct-cle")) { c.click(); e.$(`.ct-serrure[data-place="${c.dataset.piece}"]`).click(); }
    expect(await jusqua(() => e.fini())).toBe(true); expect(e.$$(".ct-dedans").length).toBe(3); expect(d.dits.at(-1)).toBe(V.COFFRE.fin);
  });
  withDom("les scènes ont leurs quatre aides, enregistrées ; à la quatrième, elles avancent d'elles-mêmes", async () => {
    for (const faire of [(d: (t: string) => Promise<void>) => V.essaiBalance(d), (d: (t: string) => Promise<void>) => V.regleGrille(d), (d: (t: string) => Promise<void>) => V.coffre(d, (l) => [...l])]) {
      const d = dire(), sc = faire(d.dire), e = scene(sc), html = sc.el.innerHTML;
      for (let k = 1; k <= 3; k++) { const t = sc.indice(k); expect(t).toBeTruthy(); expect(muettes(t as string)).toEqual([]); }
      sc.indice(4); expect([sc.nom, await jusqua(() => sc.el.innerHTML !== html && d.dits.length > 0)]).toEqual([sc.nom, true]); void e;
    }
  });
  test("elles viennent avant la première balance, avant la première grille, et plus ensuite", () => {
    const neuf = { profile: { skills: {} }, rng: makeRng(1) } as never, vu = { profile: { skills: { "ENIG.BALANCE": { n: 1 }, "ENIG.GRILLE": { n: 1 } } }, rng: makeRng(1) } as never, d = () => Promise.resolve();
    if (!dom) return;
    expect(cassetetes.avant!(impose({ kind: "peser" }), neuf, d)!.nom).toBe("balance"); expect(cassetetes.avant!(impose({ kind: "grille", n: 3 }), neuf, d)!.nom).toBe("regle-grille");
    for (const k of ["peser", "grille", "ensemble"]) expect(cassetetes.avant!(impose({ kind: k }), vu, d)).toBeNull();
    expect(cassetetes.avant!(impose({ kind: "intrus" }), neuf, d)).toBeNull(); expect(cassetetes.cloture!(neuf, d)!.nom).toBe("coffre");
  });
});

// ---------- Avec le vrai hôte ----------
const { app, createProfile } = await import("../src/app");
const { activityScreen } = await import("../src/host");
const { defaultData, speech } = await import("../src/services");
/** Une partie d'un seul casse-tête, dans l'écran d'exercice de l'appli ; `dits` : tout ce que Rico dit, dans l'ordre. */
async function enPartie(v: object, jouer: (e: { dits: string[]; item: Item; $: (s: string) => HTMLElement; t: (id: string) => HTMLElement; plume: () => Promise<void>; calme: () => Promise<void> }) => Promise<void>) {
  const avant = { say: speech.say, stop: speech.stop }, dits: string[] = []; let item!: Item;
  localStorage.clear(); app.data = defaultData();
  const p = createProfile({ name: "Nina", ageMonths: 50, color: "#FFC145", readingK: 0, countTo: 5, flags: 0 }) as any;
  for (const x of Object.keys(EXPERT)) p.skills[x] = { theta: 0.5, n: 10, firstSeen: 1, lastSeen: 2, forms: ["image"], streak: 1, nextReview: 9e12, delayedSuccess: false };
  p.stairs.cassetetes = { level: 6, up: 0, down: 0 }; app.data.profiles = [p]; app.data.activeId = p.id; app.startSession();
  (speech as { say: unknown }).say = async (t: string) => { if (t) dits.push(t); }; (speech as { stop: unknown }).stop = () => {};
  (globalThis as any).__archipelTest = { graine: 7, cassetetes: [v], exercices: 1, scenes: false, onItem: (it: Item) => { item = it; } }; // (graine fixe : une grille au hasard n'a pas toujours l'image à répéter sur la ligne)
  const { el, cleanup } = activityScreen(cassetetes as never, () => {}); document.body.replaceChildren(el);
  const $ = (q: string) => el.querySelector<HTMLElement>(q)!, calme = async () => { for (let n = -1; n !== dits.length;) { n = dits.length; await attendre(520); } };
  try { expect(await jusqua(() => !!item && !!$(".stage").children.length)).toBe(true); await calme(); await jouer({ dits, item, $, t: (id) => $(`.stage [data-t="${id}"]`), calme, plume: async () => { $('[aria-label="Demander un indice à Plume"]').click(); await calme(); } }); }
  finally { cleanup(); delete (globalThis as any).__archipelTest; (speech as { say: unknown }).say = avant.say; (speech as { stop: unknown }).stop = avant.stop; app.session = null; document.body.replaceChildren(); }
}
describe("avec le vrai hôte : une erreur, une autre, puis l'aide à sa suite", () => {
  const trois = (nom: string, v: object, faux: (it: Item) => string[], attendu: (it: Item, x: string[]) => string[]) => withDom(nom, () => enPartie(v, async ({ dits, item, t, calme }) => {
    const x = faux(item), l = attendu(item, x);
    for (let k = 0; k < 3; k++) { const n = dits.length; t(x[k % x.length]).click(); await attendre(20); expect([k + 1, dits[n]]).toEqual([k + 1, l[k]]); expect(muettes(dits[n])).toEqual([]); await calme(); }
  }));
  trois("l'intrus : l'aide compte les trois autres, sans parler de l'image touchée", { kind: "intrus", familles: ["fruit", "animal"], intrus: "chien", choses: ["pomme", "banane", "chien", "cerises"] }, () => ["pomme", "banane", "cerises"],
    () => ["La pomme est un fruit. Cherche encore.", "La banane est un fruit. Il y en a trois qui sont des fruits. Où est l'intrus ?", "Les cerises sont des fruits. L'intrus, c'est l'image qui brille."]);
  trois("ce qui va ensemble : l'aide nomme l'image du haut", { kind: "ensemble", de: "chien" }, (it) => it.choix.filter((c) => c !== "os"),
    (_, x) => [`Ça, c'est ${MOITIES[x[0]].nom}. Cherche encore.`, `Ça, c'est ${MOITIES[x[1]].nom}. Le chien aime ronger quelque chose.`, `Ça, c'est ${MOITIES[x[0]].nom}. La bonne image, c'est celle qui brille.`]);
  trois("peser", { kind: "peser", paire: ["brique", "plume"], cherche: "lourd" }, () => ["plume"], () => ["Ce plateau est monté : c'est le plus léger.", "Ce plateau est monté : c'est le plus léger. Quel plateau est descendu ?", "Ce plateau est monté : c'est le plus léger. La bonne image, c'est celle qui brille."]);
  trois("les cadeaux", { kind: "cadeaux", paire: ["brique", "plume"], cherche: "leger" }, () => ["brique"], () => ["Ce cadeau est descendu : il est lourd.", "Ce cadeau est descendu : il est lourd. Le plus lourd fait descendre la balance.", "Ce cadeau est descendu : il est lourd. Le bon cadeau, c'est celui qui brille."]);
  trois("deviner : la balance a déjà pesé", { kind: "deviner", paire: ["plume", "pomme"] }, () => ["plume"], () => ["Regarde la balance ! Elle descend de l'autre côté.", "Regarde la balance ! Elle descend de l'autre côté. Quel plateau est descendu ?", "Regarde la balance ! Elle descend de l'autre côté. La bonne image, c'est celle qui brille."]);
  trois("deux balances", { kind: "trois", trois: ["ourson", "robot", "canard"], cherche: "lourd" }, () => ["robot", "canard"], () => ["Un autre jouet est plus lourd que le robot. Cherche encore.", "Un autre jouet est plus lourd que le canard. Un jouet est sur les deux balances : il n'est ni le plus lourd, ni le plus léger.", "Un autre jouet est plus lourd que le robot. La bonne image, c'est celle qui brille."]);
  trois("ranger", { kind: "ranger", serie: "cles", n: 3 }, () => ["5", "3"], () => ["Il y en a une plus petite. Cherche encore.", "Il y en a une plus petite. La plus petite se met à la place qui brille.", "Il y en a une plus petite. La bonne image, c'est celle qui brille."]);
  trois("l'enquête", { kind: "qui", genre: "animaux", n: 6, choses: ["elephant", "chien", "flamant", "requin", "cochon", "crocodile"], coupable: "chien", indices: [{ trait: "pattes" }, { trait: "vert", non: true }, { trait: "gris", non: true }] }, () => ["flamant", "requin", "elephant"],
    () => ["Regarde celui-là. Il n'a pas quatre pattes.", "Regarde celui-là. Il n'a pas quatre pattes. Voilà ceux qui ont quatre pattes. Et maintenant, un autre indice. Il n'est pas vert.", "Regarde celui-là. Il est gris. Celui qu'on cherche, c'est celui qui brille."]);
  withDom("la grille : « déjà là », puis « peut-être » ; les images pâles sont celles de la case qui brille", () => enPartie({ kind: "grille", n: 3 }, async ({ dits, item, $, calme }) => {
    const vides = item.depart!.flatMap((x, i) => (x === null ? [i] : [])), n = 3, deja = (i: number) => item.images!.find((id) => item.depart!.some((x, k) => x === id && Math.floor(k / n) === Math.floor(i / n)));
    const i = vides.find((v) => deja(v))!, id = deja(i)!, poser = async () => { const k = dits.length; $(`.ct-piece[data-piece="${id}"]`).click(); $(`.ct-case[data-place="${i}"]`).click(); await attendre(20); const t = dits[k]; await calme(); return t; }, non = `Il y a déjà ${imageDeGrille(id).nom} sur cette ligne.`;
    expect(await poser()).toBe(`${non} Cherche encore.`); expect(await poser()).toBe(`${non} Regarde plutôt la case qui brille : qu'y a-t-il déjà sur sa ligne, et dans sa colonne ?`); expect(await poser()).toBe(`${non} Mets l'image qui brille dans la case qui brille.`);
  }));
  test("les indices d'une enquête, et ceux de la tour, ne se coupent pas d'un doigt posé sur l'écran", () => { for (const kind of ["qui", "tour", "peser", "ensemble", "grille"]) expect([kind, !!impose({ kind }).recit]).toEqual([kind, kind === "qui" || kind === "tour"]); });
  withDom("la tour : l'erreur redit son indice, une fois ; l'aide demandée fait relire tous les indices", () => enPartie({ kind: "tour", tour: ["souris", "chat", "hibou"], indicesTour: [{ qui: "hibou", etage: 2 }, { qui: "souris", sens: "dessous", de: "chat" }] }, async ({ dits, $, calme, plume }) => {
    const A = "Le hibou habite tout en haut.", B = "La souris habite en dessous du chat.", mettre = async (id: string, k: number) => { const n = dits.length; $(`.ct-piece[data-piece="${id}"]`).click(); $(`.ct-etage[data-place="${k}"]`).click(); await calme(); return dits.slice(n + 1); };
    expect(dits.slice(-2)).toEqual([A, B]);
    let n = dits.length; await plume(); expect(dits.slice(n)).toEqual(["Commence par l'indice le plus facile.", A, B]);
    expect(await mettre("souris", 2)).toEqual([`Écoute encore. ${A}`]); // (une fois : l'erreur redit déjà ce qu'il faut)
    expect(await mettre("chat", 2)).toEqual([`Écoute encore. ${A} Cherche d'abord où habite le hibou.`]);
    n = dits.length; await plume(); expect(dits.slice(n)).toEqual(["Regarde l'étage barré : le hibou n'habite pas là.", A, B]);
    // la souris au milieu : aucun indice ne dit non à lui seul, mais à eux deux, si
    expect(await mettre("souris", 1)).toEqual(["Pas là. Mets les indices ensemble. Le hibou habite à l'étage qui brille."]);
  }));
  withDom("la tour : mal placé, sans aide avant : les indices sont redits, et un autre ami brille", () => enPartie({ kind: "tour", tour: ["souris", "chat", "hibou"], indicesTour: [{ qui: "hibou", etage: 2 }, { qui: "souris", sens: "dessous", de: "chat" }] }, async ({ dits, $, calme }) => {
    $('.ct-piece[data-piece="souris"]').click(); await calme(); const n = dits.length; $('.ct-etage[data-place="1"]').click(); await calme(); expect(dits.slice(n)).toEqual(["Pas là. Mets les indices ensemble. Cherche d'abord où habite le hibou.", "Le hibou habite tout en haut.", "La souris habite en dessous du chat."]); expect($(".ct-piece.glow").dataset.piece).toBe("hibou");
  }));
  withDom("une pièce soulevée puis reposée n'est pas une erreur ; les boîtes se rangent aussi au clavier", async () => {
    await enPartie({ kind: "boites", familles: ["animal", "fruit"], choses: ["chat", "pomme"] }, async ({ dits, $ }) => {
      const x = $('[data-item="chat"]'); expect(x.tabIndex).toBe(0); x.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await attendre(20); expect(dits.at(-1)).toBe("Le chat."); expect(x.className).toContain("selected"); $('[data-bin="animal"]').click(); expect($('[data-item="chat"]')).toBeNull();
      $('[data-item="pomme"]').click(); await attendre(20); expect(dits.at(-1)).toBe("La pomme."); // (VoiceOver : un clic, sans doigt)
    });
  });
});

describe("la gommette, les images et la voix", () => {
  test("une gommette par sorte, avec sa raison dite ; toutes les images de l'atelier servent", async () => {
    const refs = new Set<string>();
    for (const v of TOUTES) { const s = cassetetes.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: impose(v, 6), learned: [] }, ctx(1)); refs.add(s.ref!); expect(s.kind).toBe("cassetete"); expect(muettes(s.reason)).toEqual([]); expect((s.svg.match(/<image /g) ?? []).length).toBeGreaterThanOrEqual(1); expect(s.svg).toBe(A.casseteteStickerSVG(s.ref)); }
    expect(refs.size).toBe(5);
    const faites = Object.keys(ELEMENTS).filter((k) => k.startsWith("cassetetes/")), src = (await Promise.all(["src/cassetetes.ts", "src/activities/cassetetes.ts", "src/activities/cassetetes_scene.ts"].map((f) => Bun.file(f).text()))).join("\n");
    const composees = [...["", "-rouge", "-bleue", "-jaune", "-chapeau", "-lunettes", "-fleur"].map((x) => `cousin${x}`), ...[1, 2, 3, 4, 5].flatMap((k) => [`poupee-${k}`, `crayon-${k}`]), "boite-bleue", "boite-orange", "grille-3", "grille-4", ...Object.keys(V.FORMES_CLES).flatMap((f) => [`cle-${f}`, `serrure-${f}`])].map((x) => `cassetetes/${x}`);
    expect(faites.filter((k) => !composees.includes(k) && !src.includes(k))).toEqual([]); for (const k of composees) expect([k, faites.includes(k)]).toEqual([k, true]);
    for (const t of [...Object.values(TRAITS_COUSINS), ...Object.values(TRAITS_ANIMAUX)]) expect([t.image, faites.includes(t.image)]).toEqual([t.image, true]);
  });
  test("les phrases n'ont pas de trou, et chacune finit bien", () => { for (const { text } of voiceLines()) { expect(text).not.toMatch(/undefined|null|NaN|\s{2}| ,/); expect(text).toMatch(/[.!?]$/); expect(text[0]).toBe(text[0].toUpperCase()); } });
  test("l'astuce pour le parent existe pour chaque sorte", () => { for (const v of TOUTES) expect(cassetetes.tip(impose(v, 6)).length).toBeGreaterThan(20); });
});
