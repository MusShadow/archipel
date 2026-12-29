// Îles extensibles : chaque activité a son lieu, six emplacements par écran, quartiers au-delà, dessins présents.
import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ACTIVITIES, META } from "../src/activities/index";
import { DOMAINS } from "../src/core";
import { CADRE, ECRANS_A_PART, EMPLACEMENTS_PAR_QUARTIER, echelle, ilesV2, lieuDe, placer, verifier, versEcran } from "../src/iles";
import { placeBulle, placesBulle, pointPlume } from "../src/screens/ile";

const ILES_V2 = ilesV2();
import { DECORS_ILES, PERSONNAGES } from "../src/illustrations";

const root = join(import.meta.dir, "..");

test("chaque activité et chaque écran à part a un lieu, et un seul, sur la bonne île", () => {
  const attendus = [...META.map((m) => ({ id: m.id as string, ile: m.island })), ...Object.entries(ECRANS_A_PART).map(([id, ile]) => ({ id, ile }))];
  const places = Object.values(ILES_V2).flatMap((i) => i.quartiers.flatMap((q) => q.lieux.flatMap((l) => l.ids)));
  for (const a of attendus) {
    expect(places.filter((p) => p === a.id).length).toBe(1);
    expect(lieuDe(a.id)?.ile.id).toBe(a.ile as never);
  }
  // aucun lieu n'ouvre une activité inconnue
  expect(places.sort()).toEqual(attendus.map((a) => a.id).sort());
});

// D36 (22 décembre) : une activité vit sur l'île de sa matière, avec l'hôte de cette île. Une exception voulue se note ici.
const HORS_DE_SON_ILE: string[] = [];
test("chaque activité est sur l'île de sa matière, et son hôte est celui de l'île (D36)", () => {
  const ailleurs = ACTIVITIES.filter((a) => DOMAINS.find((d) => d.id === a.domain)?.island !== a.island || ILES_V2[a.island as keyof typeof ILES_V2].hote !== a.host).map((a) => a.id);
  expect(ailleurs.sort()).toEqual([...HORS_DE_SON_ILE].sort());
});

test("les lieux suivent la liste de l'écran de choix de la v1 (écrans à part compris)", () => {
  const src = readFileSync(join(root, "src/screens/child.ts"), "utf8");
  const aPart = [...src.matchAll(/\{ id: "(\w+)", island: "(\w+)"/g)].map((m) => [m[1], m[2]]);
  for (const [id, ile] of aPart) expect(lieuDe(id)?.ile.id).toBe(ile as never);
});

test("chaque île est valide : six emplacements par quartier, un lieu par emplacement au plus", () => {
  for (const ile of Object.values(ILES_V2)) {
    expect(verifier(ile)).toEqual([]);
    for (const q of ile.quartiers) expect(q.lieux.length).toBeLessThanOrEqual(EMPLACEMENTS_PAR_QUARTIER);
  }
});

test("au-delà de six lieux, l'île passe en quartiers sans rien redessiner", () => {
  let ile = ILES_V2.nombres;
  expect(ile.quartiers[0].lieux.length).toBe(5);
  ile = placer(ile, "nouvelle1");
  expect(ile.quartiers.length).toBe(1);
  expect(ile.quartiers[0].lieux.length).toBe(6);
  ile = placer(ile, "nouvelle2");
  expect(ile.quartiers.length).toBe(2);
  expect(ile.quartiers[1].lieux.map((l) => l.ids[0])).toEqual(["nouvelle2"]);
  // l'île est dessinée (livraison 3) : le nouveau lieu prend l'emplacement libre, sa pastille le représente en attendant
  // son dessin, que la vérification réclame ; le nouveau quartier, générique, est valide tel quel
  expect(verifier(ile)).toEqual(["nombres, quartier 1 : nouvelle1 n'a pas son dessin"]);
  expect(ile.quartiers[0].lieux.find((l) => l.ids[0] === "nouvelle1")?.emplacement).toBe("F");
  // l'île d'origine n'a pas bougé
  expect(ILES_V2.nombres.quartiers[0].lieux.length).toBe(5);
});

test("l'île des Nombres est dessinée : décor, lieux, remplissages, tous présents et bien posés", () => {
  const d = DECORS_ILES.nombres;
  const q = ILES_V2.nombres.quartiers[0];
  expect(q.decor).toBe(d);
  expect(Object.keys(d.lieux).sort()).toEqual(["chiffres", "defis", "marche", "nenuphars", "partage"]);
  expect(Object.keys(d.remplissages).sort()).toEqual(["F"]);
  const images = [d.base, ...Object.values(d.lieux), ...Object.values(d.remplissages), ...Object.values(d.animes)];
  for (const im of images) {
    expect(existsSync(join(root, "public/illustrations", im.fichier))).toBe(true);
    const [x, y, l, h] = im.boite;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + l).toBeLessThanOrEqual(CADRE.l);
    expect(y + h).toBeLessThanOrEqual(CADRE.h);
  }
  // chaque lieu est dessiné autour de son emplacement, son étiquette juste en dessous
  for (const l of q.lieux) {
    const [x, y, w, h] = d.lieux[l.ids[0]].boite;
    const e = q.emplacements.find((p) => p.id === l.emplacement)!;
    expect(e.x).toBeGreaterThan(x);
    expect(e.x).toBeLessThan(x + w);
    expect(e.y).toBeGreaterThan(y);
    expect(e.y).toBeLessThan(y + h);
    expect(Math.abs(l.pastille.x - (x + w / 2))).toBeLessThan(w / 2);
    expect(l.pastille.y).toBeGreaterThan(e.y);
  }
  // les étiquettes ne se chevauchent pas : largeur estimée large (14 px par lettre et 60 px de marges), hauteur 82 px
  // avec la zone de toucher (le test de la vitrine mesure les vraies boîtes)
  const titres: Record<string, string> = { marche: "Le marché de Basile", nenuphars: "Les nénuphars", partage: "Le partage du goûter", chiffres: "Les chiffres de Basile", defis: "Les défis" };
  const boites = q.lieux.map((l) => { const w = titres[l.ids[0]].length * 14 + 60; return { x0: l.pastille.x - w / 2, x1: l.pastille.x + w / 2, y0: l.pastille.y - 41, y1: l.pastille.y + 41 }; });
  for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) {
    const a = boites[i], b = boites[j];
    expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0).toBe(true);
  }
  for (const b of boites) { expect(b.x0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(CADRE.l); expect(b.y1).toBeLessThan(CADRE.h); }
});

// Livraison 3 : les îles ont leur écran dessiné (huit depuis la livraison 6, lot 3) ; la fenêtre d'activités de la v1 ne sert plus.
const TITRES_LIEUX: Record<string, string> = {
  marche: "Le marché de Basile", nenuphars: "Les nénuphars", partage: "Le partage du goûter", chiffres: "Les chiffres de Basile",
  syllabes: "L'atelier des syllabes", chants: "Les chants de Mona", lis: "Lis et trouve", histoires: "Mes histoires", sons: "Les sons",
  formes: "Les formes de Rico", bip: "Le chemin de Bip", motifs: "Les motifs de Rico", cassetetes: "Les casse-têtes", defis: "Les défis",
  goutte: "Le voyage de la goutte", flotte: "Flotte ou coule ?", tri: "Le grand tri", volcan: "Le volcan d'Octave", dechets: "Le voyage des déchets", metiers: "Les métiers",
  dessin: "Dessine pas à pas", miroir: "Le miroir de Kiki", orchestre: "L'orchestre", ecrire: "J'écris avec Mona", theatre: "Le théâtre de Pico", calme: "Le coin calme", corps: "Mon corps",
  drapeau: "Le drapeau mystère", atelierdrapeaux: "L'atelier des drapeaux", monDrapeau: "Le drapeau de mon île",
  // sur l'île du Ciel, l'étiquette dit le nom court (« L'horloge »)
  espace: "Le voyage dans l'espace", calendrier: "Le calendrier", horloge: "L'horloge",
};
const IPAD = [{ l: 1194, h: 834 }, { l: 1180, h: 820 }, { l: 1210, h: 834 }, { l: 834, h: 1194 }, { l: 820, h: 1180 }, { l: 1366, h: 1024 }, { l: 1024, h: 1366 }];

test("les huit îles sont dessinées : décor, lieux, remplissages, étiquettes, et l'hôte qui salue reste à l'écran, même en portrait", () => {
  for (const ile of Object.values(ILES_V2)) {
    const q = ile.quartiers[0];
    const d = DECORS_ILES[ile.id];
    expect(d).toBeDefined();
    expect(q.decor).toBe(d);
    // un dessin par lieu, un remplissage par emplacement libre
    expect(Object.keys(d.lieux).sort()).toEqual(q.lieux.map((l) => l.ids[0]).sort());
    const libres = q.emplacements.map((e) => e.id).filter((e) => !q.lieux.some((l) => l.emplacement === e));
    expect(Object.keys(d.remplissages).sort()).toEqual(libres.sort());
    for (const im of [d.base, ...Object.values(d.lieux), ...Object.values(d.remplissages), ...Object.values(d.animes)]) {
      expect(existsSync(join(root, "public/illustrations", im.fichier))).toBe(true);
      const [x, y, l, h] = im.boite;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + l).toBeLessThanOrEqual(CADRE.l);
      expect(y + h).toBeLessThanOrEqual(CADRE.h);
    }
    // chaque lieu est dessiné autour de son emplacement, son étiquette en dessous, sous le dessin
    for (const l of q.lieux) {
      const [x, y, w, h] = d.lieux[l.ids[0]].boite;
      const e = q.emplacements.find((p) => p.id === l.emplacement)!;
      expect(e.x).toBeGreaterThan(x);
      expect(e.x).toBeLessThan(x + w);
      expect(e.y).toBeGreaterThan(y);
      expect(e.y).toBeLessThan(y + h);
      expect(Math.abs(l.pastille.x - (x + w / 2))).toBeLessThan(w / 2);
      expect(l.pastille.y).toBeGreaterThan(e.y);
    }
    // les étiquettes ne se chevauchent pas, zones de toucher comprises (largeur estimée large : 14 px par lettre et 60 px)
    const boites = q.lieux.map((l) => { const w = TITRES_LIEUX[l.ids[0]].length * 14 + 60; return { x0: l.pastille.x - w / 2, x1: l.pastille.x + w / 2, y0: l.pastille.y - 41, y1: l.pastille.y + 41 }; });
    for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) {
      const a = boites[i], b = boites[j];
      expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0).toBe(true);
    }
    for (const b of boites) { expect(b.x0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(CADRE.l); expect(b.y1).toBeLessThan(CADRE.h); }
    // une étiquette (zone de toucher comprise) ne se pose pas sur le dessin d'un autre lieu : au plus 15 % de sa boîte,
    // ombre comprise (relecture de la livraison 3 : celle des syllabes couvrait la moitié du livre des histoires)
    q.lieux.forEach((l, i) => {
      const b = boites[i];
      for (const autre of q.lieux) {
        if (autre === l) continue;
        const [x, y, w, h] = d.lieux[autre.ids[0]].boite;
        const ix = Math.max(0, Math.min(b.x1, x + w) - Math.max(b.x0, x)), iy = Math.max(0, Math.min(b.y1, y + h) - Math.max(b.y0, y));
        expect((ix * iy) / (w * h)).toBeLessThan(0.15);
      }
    });
    // l'hôte qui fait coucou (« Mona te fait coucou ! ») est dessiné sur l'île, et entier à l'écran, en paysage comme en portrait
    if (ile.id !== "nombres" && ile.id !== "port") {
      const a = d.animes[ile.hote];
      expect(a).toBeDefined();
      const [x, y, w, h] = a.boite;
      for (const ecran of IPAD) {
        for (const p of [{ x, y }, { x: x + w, y: y + h }]) {
          const e = versEcran(p, ecran);
          expect(e.x).toBeGreaterThanOrEqual(-1);
          expect(e.x).toBeLessThanOrEqual(ecran.l + 1);
          expect(e.y).toBeGreaterThanOrEqual(-1);
          expect(e.y).toBeLessThanOrEqual(ecran.h + 1);
        }
      }
    }
    // chaque lieu et chaque étiquette restent à l'écran sur les iPad
    for (const ecran of IPAD) for (const l of q.lieux) {
      const [x, y, w, h] = d.lieux[l.ids[0]].boite;
      for (const p of [{ x, y }, { x: x + w, y: y + h }, l.pastille]) {
        const e = versEcran(p, ecran);
        expect(e.x).toBeGreaterThanOrEqual(-1);
        expect(e.x).toBeLessThanOrEqual(ecran.l + 1);
      }
    }
  }
});

test("l'hôte de chaque île a ses dessins (cinq expressions et le salut)", () => {
  for (const ile of Object.values(ILES_V2)) {
    for (const v of ["content", "rieur", "surpris", "pensif", "doux", "salut"]) {
      const nom = ile.hote === "plume" ? null : `${ile.hote}-${v}`;
      if (nom) expect(PERSONNAGES[nom]?.fichier).toBe(`personnages/${nom}.webp`);
    }
  }
  for (const v of ["vol", "salut", "montre", "pense", "fete", "piece-aile-ar", "piece-corps", "piece-aile-av"]) {
    expect(existsSync(join(root, "public/illustrations", PERSONNAGES[`plume-${v}`].fichier))).toBe(true);
  }
  expect(PERSONNAGES["plume-piece-aile-av"].pivot).toBeDefined();
});

test("du repère des dessins à l'écran : l'iPad en paysage est couvert, les autres écrans gardent les lieux visibles", () => {
  expect(versEcran({ x: 0, y: 0 }, { l: 1194, h: 834 })).toEqual({ x: 0, y: 0 });
  expect(echelle({ l: 1194, h: 834 })).toBe(1);
  const c = versEcran({ x: 597, y: 417 }, { l: 1180, h: 820 });
  expect(c.x).toBeCloseTo(590, 5);
  expect(c.y).toBeCloseTo(410, 5);
  // iPad Air en paysage : couvert aussi (rognage minime)
  expect(echelle({ l: 1180, h: 820 })).toBeCloseTo(Math.max(1180 / 1194, 820 / 834), 6);
  // en portrait, et sur un téléphone en paysage : chaque lieu et chaque étiquette de l'île des Nombres reste à l'écran
  // iPad Pro 11 récent (1210 x 834), iPad Air en portrait, iPad Pro 11 en portrait, téléphone en paysage, iPad 13
  for (const ecran of [{ l: 1210, h: 834 }, { l: 820, h: 1180 }, { l: 834, h: 1194 }, { l: 932, h: 430 }, { l: 1366, h: 1024 }]) {
    const q = ILES_V2.nombres.quartiers[0];
    for (const l of q.lieux) {
      const [x, y, w, h] = q.decor!.lieux[l.ids[0]].boite;
      for (const p of [{ x, y }, { x: x + w, y: y + h }, l.pastille]) {
        const e = versEcran(p, ecran);
        expect(e.x).toBeGreaterThanOrEqual(-1);
        expect(e.x).toBeLessThanOrEqual(ecran.l + 1);
        expect(e.y).toBeGreaterThanOrEqual(-1);
        expect(e.y).toBeLessThanOrEqual(ecran.h + 1);
      }
    }
  }
});

// Lot 5 : la bulle de Plume prenait toujours la même place à côté d'elle ; l'étiquette d'un autre lieu la couvrait parfois (celle
// de « J'écris avec Mona », toute la bulle des chants), et le doigt touchait l'étiquette.
test("Plume conseille un lieu : sa bulle reste libre, quel que soit le lieu, sur chaque iPad", () => {
  const restes: string[] = [];
  let habituelle = 0, total = 0;
  for (const ile of Object.values(ILES_V2)) {
    const q = ile.quartiers[0], d = q.decor;
    if (!d) continue;
    for (const l of q.lieux) for (const ecran of [...IPAD, { l: 1133, h: 744 }, { l: 744, h: 1133 }]) {
      const id = l.ids[0], perchoir = d.perchoirs?.[id], p = perchoir ? { x: perchoir[0], y: perchoir[1] } : pointPlume(d.lieux[id].boite, d.plume);
      // les tailles mesurées dans Chrome suivent l'échelle de l'île : la bulle, 85 points ; une étiquette, 10,9 par lettre et 48 de
      // marge, et 82 de haut, zone de toucher comprise
      const k = echelle(ecran), bulle = { l: 85 * k, h: 85 * k };
      const borne = (x: number, larg: number) => Math.min(Math.max(x, larg / 2 + 8), ecran.l - larg / 2 - 8);
      const genes = q.lieux.map((m) => { const larg = (TITRES_LIEUX[m.ids[0]].length * 10.9 + 48) * k, e = versEcran(m.pastille, ecran); return { x: borne(e.x, larg), y: e.y, l: larg, h: 82 }; });
      const places = placesBulle(perchoir).map((v) => { const e = versEcran({ x: p.x + v.x, y: p.y + v.y }, ecran); return { x: borne(e.x, bulle.l), y: e.y }; });
      const r = placeBulle(places, bulle, genes, 112);
      total++; if (r.x === places[0].x && r.y === places[0].y) habituelle++;
      // au pire un bord : le haut-parleur, au milieu, reste sous le doigt (vu dans Chrome, chaque lieu sur quatre iPad)
      if (r.couvert / (bulle.l * bulle.h) > 0.15) restes.push(`${id} ${ecran.l}×${ecran.h} ${Math.round((100 * r.couvert) / (bulle.l * bulle.h))} %`);
    }
  }
  expect(restes).toEqual([]);
  // la place habituelle, tout près de son bec, reste de loin la plus fréquente
  expect(habituelle / total).toBeGreaterThan(0.7);
});
test("la place de la bulle : la première libre, ou presque ; à défaut, la moins couverte", () => {
  const bulle = { l: 90, h: 80 }, a = { x: 100, y: 100 }, b = { x: 300, y: 100 };
  expect(placeBulle([a, b], bulle, [])).toEqual({ ...a, couvert: 0 });
  expect(placeBulle([a, b], bulle, [{ x: 100, y: 130, l: 200, h: 56 }])).toEqual({ ...b, couvert: 0 });
  expect(placeBulle([a, b], bulle, [{ x: 100, y: 100, l: 60, h: 60 }, { x: 300, y: 100, l: 40, h: 30 }])).toEqual({ ...b, couvert: 1200 });
  // un coin couvert ne la fait pas partir loin de Plume
  expect(placeBulle([a, b], bulle, [{ x: 140, y: 65, l: 40, h: 30 }])).toEqual({ ...a, couvert: 500 });
  // le bandeau de l'île compte aussi
  expect(placeBulle([{ x: 100, y: 90 }, { x: 100, y: 200 }], bulle, [], 104).y).toBe(200);
});
