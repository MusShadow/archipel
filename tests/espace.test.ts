import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 3 : l'île du Ciel et « Le voyage dans l'espace ». Les contenus (planètes, ciel du jour et de la nuit,
// questions, voyage), la place des astres, les six niveaux, et ce que l'enfant voit et entend. Le parcours
// tests/e2e/espace.py joue l'activité au doigt dans Chrome.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { DOMAINS, SKILLS, makeRng } = await import("../src/core");
const { app } = await import("../src/app");
const { freshItem } = await import("../src/host");
const { imageImagier } = await import("../src/imagier");
const { ELEMENTS } = await import("../src/illustrations");
const { ISLANDS, colonneGauche, perchoir } = await import("../src/carte");
const { ilesV2 } = await import("../src/iles");
const { dansForme, distanceZone, zoneTouchee } = await import("../src/zones");
const { sentences } = await import("../src/voix");
const E = await import("../src/espace");
const { espace, voiceLines, PHRASES_ESPACE: ph } = await import("../src/activities/espace");
const S = await import("../src/activities/espace_scene");
type Item = import("../src/activities/espace").EspaceItem;
type Kind = import("../src/activities/espace").Kind;

const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: Date.UTC(2026, 11, 22) }) as never;
const items = (level: number, n = 500, p: never = profil()): Item[] => Array.from({ length: n }, (_, i) => espace.generate(level, ctx(i + 1, p)));
const VUES = ["paysage", "portrait"] as const;
const PHRASES = voiceLines().map((x) => x.text);

describe("les contenus", () => {
  test("les huit planètes, dans l'ordre ; Pluton est une planète naine (D29), et jamais « la plus lointaine »", () => {
    expect(E.IDS_PLANETES).toEqual(["mercure", "venus", "terre", "mars", "jupiter", "saturne", "uranus", "neptune"]);
    expect(E.GROUPES.petites).toEqual(["mercure", "venus", "terre", "mars"]);
    expect(E.GROUPES.geantes).toEqual(["jupiter", "saturne", "uranus", "neptune"]);
    for (const a of [...E.PLANETES, E.PLUTON, E.SOLEIL]) {
      for (const t of [a.fait, a.ou, a.qui!]) expect({ id: a.id, court: t.length > 10 && t.length < 110, fin: /[.!?]$/.test(t) }).toEqual({ id: a.id, court: true, fin: true });
      // la devinette et l'endroit où chercher ne donnent pas le nom
      const nom = a.nom.replace(/^(la|le) /, "").toLowerCase();
      if (a.id !== "soleil") expect(`${a.id} ${`${a.qui} ${a.ou}`.toLowerCase().split(/[^a-zàâçéèêëîïôûùü]+/).includes(nom)}`).toBe(`${a.id} false`);
      expect(ELEMENTS[`espace/${a.id}`]).toBeDefined();
    }
    expect(E.PLUTON.fait).toContain("planète naine");
    expect(PHRASES.filter((t) => /Pluton/.test(t) && /lointaine|plus loin/.test(t))).toEqual([]);
    // Neptune est « la plus lointaine des huit planètes » : dit d'elle seule
    expect([...E.PLANETES, E.PLUTON].filter((a) => /lointaine/.test(a.fait + a.qui)).map((a) => a.id)).toEqual(["neptune"]);
    // d'autres étoiles ont leurs planètes, plus grosses, plus chaudes : un record est celui « des huit planètes »
    for (const [id, record] of [["mercure", "petite"], ["venus", "chaude"], ["jupiter", "grosse"], ["neptune", "lointaine"]]) for (const t of [E.ASTRE[id].fait, E.ASTRE[id].qui!]) expect(t).toContain(`la plus ${record} des huit planètes`);
    expect(PHRASES.filter((t) => /toutes les planètes|la plus \S+ des planètes/.test(t))).toEqual([]);
  });
  test("aucun nombre qui change : ni distances, ni lunes des autres planètes, ni chiffres", () => {
    for (const t of PHRASES) {
      expect(`${t} ${/\d/.test(t)}`).toBe(`${t} false`);
      expect(`${t} ${/kilom|million|milliard|degrés|\blunes\b/.test(t)}`).toBe(`${t} false`);
    }
  });
  test("la phrase pour retenir l'ordre : chaque mot commence par la même lettre que sa planète", () => {
    const mots = E.PHRASE_PLANETES.replace("j'ai", "jai").toLowerCase().match(/[a-zé]+/g)!;
    expect(mots.length).toBe(8);
    expect(mots.map((m) => m[0])).toEqual(E.IDS_PLANETES.map((id) => id[0]));
    // « un » et « Uranus » ne commencent pas par le même son : on parle de la lettre
    expect(ph.phrase).toContain("Chaque mot commence par la même lettre qu'une planète.");
  });
  test("le ciel : on ne regarde jamais le Soleil en face ; la Lune se voit aussi le jour ; l'étoile filante n'est pas une étoile", () => {
    expect(E.duCiel("jour", "soleil").fait).toContain("On ne le regarde jamais en face");
    for (const kind of ["ciel", "soleil"] as Kind[]) expect(espace.tip({ kind } as Item)).toContain("Jamais le Soleil en face");
    expect(E.CIEL.jour.map((a) => a.id)).toContain("lune");
    expect(E.duCiel("nuit", "filante").fait).toContain("Ce n'est pas une étoile");
    expect(E.duCiel("nuit", "lune").fait).toContain("c'est le Soleil qui l'éclaire");
    for (const c of ["jour", "nuit"] as const) for (const id of E.DEMANDES[c]) expect(E.duCiel(c, id)).toBeDefined();
    // l'oiseau est nommé quand on le touche, jamais demandé
    expect(E.DEMANDES.jour).not.toContain("oiseau");
  });
  test("« le jour, ou la nuit ? » : des questions des deux côtés, une phrase pour chaque réponse", () => {
    expect(new Set(E.MOMENTS.map((m) => m.rep))).toEqual(new Set(["jour", "nuit"]));
    for (const m of E.MOMENTS) {
      const [bon, autre] = m.rep === "jour" ? ["Le jour", "La nuit"] : ["La nuit", "Le jour"];
      expect(`${m.id} ${m.oui.startsWith(bon)} ${m.non.startsWith(autre)}`).toBe(`${m.id} true true`);
      expect(m.question).toMatch(/^Quand .+ \?$/);
    }
  });
  test("les questions en images : une seule bonne réponse, une explication pour chaque leurre, tous les dessins présents", () => {
    for (const q of E.QUESTIONS) {
      const cartes = [q.bonne, ...q.leurres.map(([c]) => c)];
      expect(new Set(cartes.map((c) => c.id)).size).toBe(3);
      for (const c of cartes) expect(`${q.id} ${c.id} ${c.image.includes("/") ? !!ELEMENTS[c.image] : !!imageImagier(c.image)}`).toBe(`${q.id} ${c.id} true`);
      for (const [, non] of q.leurres) expect(non.length).toBeGreaterThan(15);
      expect(q.question).toMatch(/ \?$/);
    }
    // personne n'a marché sur Mars ; des astronautes ont marché sur la Lune
    expect(E.QUESTIONS.find((q) => q.id === "marche")!.bonne.id).toBe("lune");
  });
  test("chaque aide parle de sa bonne réponse, pas d'un leurre ni d'une autre question", () => {
    const attendu: Record<string, [string, RegExp]> = {
      "autour-terre": ["lune", /le soir, tout rond, ou en croissant/], "autour-soleil": ["soleil", /la lumière et la chaleur/], "eclaire-lune": ["soleil", /éclaire aussi la Terre/], etoile: ["soleil", /sa propre lumière/],
      vie: ["terre", /où tu vis/], marche: ["lune", /plus près de nous que les planètes/], robot: ["robot", /en haut d'un mât/], fusee: ["fusee", /crache du feu/], combinaison: ["astronaute", /de l'air pour respirer, et un casque/], telescope: ["telescope", /l'observatoire de Nova/],
    };
    expect(E.QUESTIONS.map((q) => q.id).sort()).toEqual(Object.keys(attendu).sort());
    for (const q of E.QUESTIONS) expect({ id: q.id, bonne: q.bonne.id, aide: attendu[q.id][1].test(q.aide) }).toEqual({ id: q.id, bonne: attendu[q.id][0], aide: true });
    // l'hélicoptère et le ballon montent aussi vers le ciel : l'aide de la fusée ne parle que d'elle
    expect(E.QUESTIONS.find((q) => q.id === "fusee")!.aide).not.toMatch(/ciel|haut|décolle /);
    // les tailles : ce qu'on voit de chacune
    expect([ph.tailleAides.jupiter, ph.tailleAides.mercure, ph.tailleAides.terre].map((t) => [/tache rouge/, /grise/, /bleue/].map((r) => r.test(t)))).toEqual([[true, false, false], [false, true, false], [false, false, true]]);
  });
});

describe("le jour, la nuit, les tours", () => {
  test("de quel côté est la maison : face au Soleil, le jour ; dos au Soleil, la nuit ; près de la limite, ni l'un ni l'autre", () => {
    for (const s of [-90, 0, 37, 180, 270]) {
      expect([0, 40, -70].map((d) => E.cotePour(s + d, s))).toEqual(["jour", "jour", "jour"]);
      expect([180, 130, -110].map((d) => E.cotePour(s + d, s))).toEqual(["nuit", "nuit", "nuit"]);
      expect([90, -90, 80, 100].map((d) => E.cotePour(s + d, s))).toEqual([null, null, null, null]);
      expect(E.cotePour(s + 360 * 3, s)).toBe("jour");
      expect(E.cotePour(s - 360 * 2 + 180, s)).toBe("nuit");
    }
  });
  test("l'écart entre deux angles passe par le plus court chemin", () => {
    expect([E.ecart(10, 350), E.ecart(350, 10), E.ecart(0, 90), E.ecart(90, 0), E.ecart(720, 5)]).toEqual([-20, 20, 90, -90, 5]);
  });
});

describe("la place des astres", () => {
  const portee = (id: string, r: number) => (id === "saturne" ? r * 2.3 : r); // les anneaux de Saturne
  test("le système solaire : l'ordre est juste, chaque planète est sur son orbite, et rien ne se touche", () => {
    for (const v of VUES) {
      const d = E.SYSTEME[v], [W, H] = d.vue, ids = [...E.IDS_PLANETES, "pluton"];
      const axes = ids.map((id) => { const o = E.orbite(d, id, v === "portrait"); return v === "portrait" ? o.ry : o.rx; });
      for (let i = 1; i < 8; i++) expect(`${v} ${ids[i]} ${axes[i] > axes[i - 1] + 34}`).toBe(`${v} ${ids[i]} true`);
      for (const id of ids) {
        const p = d.places[id], o = E.orbite(d, id, v === "portrait");
        expect(((p.x - d.soleil.x) / o.rx) ** 2 + ((p.y - d.soleil.y) / o.ry) ** 2).toBeCloseTo(1, 5);
        expect(`${v} ${id} ${p.x - portee(id, p.r) > 0 && p.x + portee(id, p.r) < W && p.y - p.r > 0 && p.y + p.r < H}`).toBe(`${v} ${id} true`);
        expect(Math.hypot(p.x - d.soleil.x, p.y - d.soleil.y)).toBeGreaterThan(p.r + d.soleil.r + 10);
      }
      for (const a of ids) for (const b of ids) if (a < b) {
        const p = d.places[a], q = d.places[b];
        for (const f of E.contour(p, a)) for (const [x, y] of f) expect(`${v} ${a} ${b} ${E.contour(q, b).some((g) => dansForme(g, x, y))}`).toBe(`${v} ${a} ${b} false`);
      }
    }
  });
  test("les tailles : dans la scène à toucher, l'ordre des grosseurs est vrai ; côte à côte, tout est à l'échelle", () => {
    const vrai = [...E.IDS_PLANETES].sort((a, b) => E.RAYONS_KM[a] - E.RAYONS_KM[b]);
    expect(vrai).toEqual(["mercure", "mars", "venus", "terre", "neptune", "uranus", "saturne", "jupiter"]);
    for (const v of VUES) {
      expect([...E.IDS_PLANETES].sort((a, b) => E.SYSTEME[v].places[a].r - E.SYSTEME[v].places[b].r)).toEqual(vrai);
      const d = E.TAILLES[v], [W, H] = d.vue, r = (id: string) => E.RAYONS_KM[id] * d.parKm;
      expect(r("jupiter") / r("terre")).toBeCloseTo(69911 / 6371, 5);
      for (const id of E.IDS_PLANETES) {
        const [x, y] = d.places[id];
        expect(`${v} ${id} ${x - portee(id, r(id)) > 0 && x + portee(id, r(id)) < W && y - r(id) > 0 && y + r(id) < H}`).toBe(`${v} ${id} true`);
        for (const b of E.IDS_PLANETES) if (b > id) {
          const [u, w] = d.places[b];
          for (const f of E.contour({ x, y, r: r(id) }, id)) for (const [px, py] of f) expect(`${v} ${id} ${b} ${E.contour({ x: u, y: w, r: r(b) }, b).some((g) => dansForme(g, px, py))}`).toBe(`${v} ${id} ${b} false`);
        }
      }
    }
  });
  test("le ciel : rien ne se cache derrière autre chose, le jour, la nuit, en paysage, en portrait", () => {
    for (const ciel of ["jour", "nuit"] as const) for (const portrait of [false, true]) {
      const o = S.objetsDuCiel(ciel, portrait), [W, H] = portrait ? [760, 940] : [1100, 560];
      expect(o.filter((x) => x.id === "etoile").length).toBe(ciel === "nuit" ? 5 : 0);
      for (const a of o) for (const f of a.formes) for (const [x, y] of f) {
        expect(`${ciel} ${portrait} ${a.id} ${x > 0 && y > 0 && x < W && y < H - 170}`).toBe(`${ciel} ${portrait} ${a.id} true`);
        for (const b of o) if (b !== a) expect(`${ciel} ${portrait} ${a.id}/${b.id} ${distanceZone(b, x, y) > 12}`).toBe(`${ciel} ${portrait} ${a.id}/${b.id} true`);
      }
    }
  });
  test("un doigt au milieu d'une planète la trouve, même quand on en cherche une autre ; les anneaux comptent pour Saturne", () => {
    for (const v of VUES) {
      const d = E.SYSTEME[v], ids = Object.keys(d.places), zones = ids.map((id) => ({ id, formes: E.contour(d.places[id], id) }));
      for (const id of ids) for (const cible of ids) expect(zoneTouchee(zones, d.places[id].x, d.places[id].y, { cible, pres: 34, loin: 60 })?.id).toBe(id);
      const s = d.places.saturne, t = (-14 * Math.PI) / 180;
      expect(zoneTouchee(zones, s.x + 2 * s.r * Math.cos(t), s.y + 2 * s.r * Math.sin(t), { cible: "uranus", pres: 34, loin: 60 })?.id).toBe("saturne");
    }
  });
});

describe("l'île du Ciel", () => {
  test("le domaine, l'île, l'hôte : tout se répond", () => {
    expect(DOMAINS.find((d) => d.id === "ciel")).toMatchObject({ island: "ciel" });
    expect(ilesV2().ciel.hote).toBe("nova");
    expect(ISLANDS.find((i) => i.id === "ciel")).toMatchObject({ host: "nova", label: "Île du Ciel" });
    expect([espace.island, espace.domain, espace.host]).toEqual(["ciel", "ciel", "nova"]);
  });
  test("la carte, huit îles : aucun nom ne cache une île ni un autre nom, en paysage comme en portrait ; en portrait, l'astuce parent les laisse lire", () => {
    expect(ISLANDS.length).toBe(8);
    expect(new Set(ISLANDS.map((i) => i.id)).size).toBe(8);
    const nom = (i: (typeof ISLANDS)[number], [x, y]: readonly [number, number]) => { const w = i.label.length * 9.5 + 44; return { x0: x - w / 2, x1: x + w / 2, y0: y + i.ry + 16, y1: y + i.ry + 46 }; };
    for (const v of VUES) {
      const [W, H] = v === "paysage" ? [1180, 820] : [820, 1180], ou = (i: (typeof ISLANDS)[number]) => (v === "paysage" ? [i.cx, i.cy] as const : i.portrait);
      for (const a of ISLANDS) {
        const [x, y] = ou(a), n = nom(a, ou(a));
        expect(`${v} ${a.id} ${x - a.rx > 0 && x + a.rx < W && y - a.ry - 30 > 110 && n.y1 < (v === "portrait" ? 1097 : H)}`).toBe(`${v} ${a.id} true`);
        for (const b of ISLANDS) if (a !== b) {
          const [u, w] = ou(b), m = nom(b, ou(b));
          expect(`${v} ${a.id}/${b.id} ${n.x0 < m.x1 && m.x0 < n.x1 && n.y0 < m.y1 && m.y0 < n.y1}`).toBe(`${v} ${a.id}/${b.id} false`);
          // le nom d'une île ne se pose pas sur le sol d'une autre
          expect(`${v} ${a.id} sur ${b.id} ${n.x0 < u + b.rx * 0.8 && u - b.rx * 0.8 < n.x1 && n.y0 < w + b.ry * 0.8 && w - b.ry * 0.8 < n.y1}`).toBe(`${v} ${a.id} sur ${b.id} false`);
        }
      }
    }
  });
  test("en portrait, Plume se pose entre les deux colonnes, à côté de l'île qu'elle montre ; en paysage, au-dessus d'elle", () => {
    const gauches = ISLANDS.filter(colonneGauche), droites = ISLANDS.filter((i) => !colonneGauche(i));
    expect([gauches.length, droites.length]).toEqual([4, 4]);
    for (const i of ISLANDS) {
      const [x, y] = perchoir(i, true), [u, w] = i.portrait;
      expect(`${i.id} ${colonneGauche(i) ? x > u + i.rx : x < u - i.rx} ${x > 330 && x < 490} ${Math.abs(y - w) < i.ry}`).toBe(`${i.id} true true true`);
      const [a, b] = perchoir(i, false);
      expect(`${i.id} ${Math.abs(a - i.cx) < i.rx} ${b <= i.cy - i.ry}`).toBe(`${i.id} true true`);
    }
  });
});

describe("les niveaux", () => {
  const PROPRE: Record<number, string> = { 1: "CIEL.JOUR", 2: "CIEL.LUNE", 3: "CIEL.PLANETES", 4: "CIEL.ORDRE", 5: "CIEL.INDICES", 6: "CIEL.FUSEE" };
  test("chaque compétence est au référentiel, et tout ce qui est prévu est vraiment demandé", () => {
    for (const s of espace.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity}`).toBe(`${s} espace`);
    const vues = new Set<string>(), sortes = new Set<string>();
    for (let n = 1; n <= 6; n++) for (const it of items(n, 900)) { vues.add(it.skill); sortes.add(it.kind); vues.add(`${it.kind}:${it.cible}:${it.ciel ?? ""}`); }
    expect([...espace.skills].filter((s) => !vues.has(s))).toEqual([]);
    expect(sortes.size).toBe(13);
    const prevus = [
      ...(["jour", "nuit"] as const).flatMap((c) => E.DEMANDES[c].map((id) => `ciel:${id}:${c}`)), ...["jour", "nuit"].flatMap((c) => [`soleil:${c}:`, `terre:${c}:`]),
      ...E.MOMENTS.map((m) => `moment:${m.id}:`), "orbite:lune:", "orbite:terre:", ...E.QUESTIONS.map((q) => `question:${q.id}:`),
      ...[...E.IDS_PLANETES, "soleil"].map((id) => `toucher:${id}:`), ...E.IDS_PLANETES.flatMap((id) => [`nommer:${id}:`, `manque:${id}:`]),
      ...["petites", "geantes", "toutes"].map((g) => `ranger:${g}:`), ...[...E.IDS_PLANETES, "pluton", "soleil"].map((id) => `devinette:${id}:`), ...["jupiter", "mercure", "terre"].map((id) => `taille:${id}:`), "voyage:lune:",
    ];
    expect(prevus.filter((x) => !vues.has(x))).toEqual([]);
  });
  test("le contenu de chaque niveau ; au plus une question sur quatre vient d'un niveau d'avant ; Pluton attend le niveau 5", () => {
    for (let n = 1; n <= 6; n++) {
      const l = items(n), hors = l.filter((it) => it.skill !== PROPRE[n]);
      expect(`niveau ${n} ${hors.length / l.length < 0.25}`).toBe(`niveau ${n} true`);
      if (n === 1) expect(hors).toEqual([]);
      for (const it of hors) expect(Number(Object.keys(PROPRE).find((k) => PROPRE[Number(k)] === it.skill))).toBeLessThan(n);
      expect(l.every((it) => it.level === n)).toBe(true);
      if (n < 5) expect(l.some((it) => it.cible === "pluton" || (it.kind === "ranger" && it.cible === "toutes"))).toBe(false);
    }
  });
  test("les réponses proposées : la bonne, des leurres tous différents, et les images à ranger jamais déjà rangées", () => {
    for (let n = 1; n <= 6; n++) for (const it of items(n)) {
      if (it.kind === "nommer" || it.kind === "manque" || it.kind === "question") {
        expect(it.choix!.length).toBe(3);
        expect(new Set(it.choix).size).toBe(3);
        expect(it.choix).toContain(it.kind === "question" ? E.QUESTIONS.find((q) => q.id === it.cible)!.bonne.id : it.cible);
        expect(it.guess).toBeCloseTo(1 / 3);
        if (it.kind === "nommer") expect(it.pause).toBeGreaterThan(1500);
      }
      if (it.kind === "ranger" || it.kind === "voyage") {
        const ordre: readonly string[] = it.kind === "voyage" ? E.VOYAGE.map((v) => v.id) : E.GROUPES[it.cible as "petites"];
        expect([...it.choix!].sort()).toEqual([...ordre].sort());
        expect(it.choix).not.toEqual([...ordre]);
      }
    }
  });
  test("une partie de six exercices : tous différents, à chaque niveau", () => {
    for (let n = 1; n <= 6; n++) for (let g = 1; g <= 30; g++) {
      const seen: Record<string, number> = {}, c = ctx(n * 100 + g), cles = new Set<string>();
      for (let i = 0; i < espace.items; i++) cles.add(espace.identity!(freshItem(espace, n, c, seen)));
      expect(`niveau ${n} ${cles.size}`).toBe(`niveau ${n} 6`);
    }
  });
  test("« Premiers pas » : le ciel du jour et de la nuit, sans rien à lire", () => {
    const l = items(1, 500, profil({ parcours: "premiers" }));
    expect(new Set(l.map((it) => it.kind))).toEqual(new Set(["ciel", "soleil", "moment"]));
    expect(l.every((it) => it.skill === "CIEL.JOUR")).toBe(true);
  });
});

describe("ce que l'enfant voit et entend", () => {
  type Rep = { juste: boolean; dit?: string }[];
  const jouer = (it: Item) => {
    const reps: Rep = [], dits: string[] = [], etapes: string[] = [];
    const stage = document.createElement("div");
    document.body.replaceChildren(stage);
    const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); }, hintStep: () => 0, finJouee: () => {}, etape: (q: string) => { etapes.push(q); } } as never;
    espace.render(it, view);
    const toucher = (sel: string) => stage.querySelector(sel)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    // un doigt qui glisse sur la scène, dans le repère du dessin (sans écran, un point de l'écran est un point du dessin)
    const glisser = (pts: [number, number][]) => {
      const svg = stage.querySelector(".mc-svg")!, evt = (type: string, [x, y]: [number, number]) => svg.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0, clientX: x, clientY: y }));
      evt("pointerdown", pts[0]);
      for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 12; k++) evt("pointermove", [pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / 12, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / 12]);
      evt("pointerup", pts[pts.length - 1]);
    };
    const fleche = (nom: string) => Array.from(stage.querySelectorAll(".es-fleche")).find((f) => f.getAttribute("aria-label")!.startsWith(nom))!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return { stage, reps, dits, etapes, view, toucher, fleche, glisser };
  };
  const impose = (v: { kind: Kind; cible: string; ciel?: string }, level = 1): Item => {
    const g = globalThis as { __archipelTest?: unknown }, avant = g.__archipelTest;
    g.__archipelTest = { espace: [v] };
    try { return espace.generate(level, ctx(5)); } finally { g.__archipelTest = avant; }
  };
  /** l'iPad en portrait le temps d'une fonction */
  function tournerIPad<T>(g: () => T): T {
    const poser = (w: number, h: number) => { Object.assign(window, { innerWidth: w, innerHeight: h }); window.dispatchEvent(new Event("resize")); }, [w, h] = [window.innerWidth, window.innerHeight];
    poser(834, 1194);
    const fin = () => poser(w, h);
    let r: T;
    try { r = g(); } catch (e) { fin(); throw e; }
    if (r instanceof Promise) return r.finally(fin) as T;
    fin();
    return r;
  }
  const attendre = (ms = 30) => new Promise((r) => setTimeout(r, ms));
  /** sans animation : les scènes qui glissent se posent tout de suite */
  const sansBouger = async (f: () => Promise<void>) => {
    const raf = globalThis.requestAnimationFrame;
    (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = undefined;
    try { await f(); } finally { globalThis.requestAnimationFrame = raf; }
  };

  withDom("toucher : ce qu'on touche est nommé, son nom s'écrit, puis le bon ; tout est un bouton nommé", () => {
    const it = impose({ kind: "toucher", cible: "mars" }, 3), j = jouer(it);
    expect(it.prompt).toBe("Touche Mars.");
    const boutons = Array.from(j.stage.querySelectorAll(".mc-bouton"));
    expect(boutons.map((b) => b.getAttribute("data-z")).sort()).toEqual([...E.IDS_PLANETES, "soleil"].sort());
    expect(boutons.every((b) => b.getAttribute("role") === "button" && b.getAttribute("tabindex") === "0" && !!b.getAttribute("aria-label"))).toBe(true);
    expect(j.stage.querySelectorAll(".es-nom.vu").length).toBe(0); // les noms ne sont écrits qu'après
    j.toucher('[data-z="terre"]');
    expect(Array.from(j.stage.querySelectorAll(".es-nom.vu text")).map((t) => t.textContent)).toEqual(["La Terre"]);
    j.toucher('[data-z="mars"]'); j.toucher('[data-z="venus"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est la Terre. Cherche Mars." }, { juste: true, dit: undefined }]);
    expect(espace.success!(it)).toBe("Oui ! C'est Mars. On l'appelle la planète rouge : elle est couverte de poussière rouillée.");
  });
  withDom("l'iPad qu'on tourne en plein exercice : la scène se redessine, et les noms déjà écrits restent", () => {
    const j = jouer(impose({ kind: "toucher", cible: "mars" }, 3));
    j.toucher('[data-z="terre"]');
    tournerIPad(() => {
      expect(j.stage.querySelector(".mc-svg")!.getAttribute("viewBox")).toBe("0 0 760 940");
      expect(Array.from(j.stage.querySelectorAll(".es-nom.vu text")).map((t) => t.textContent)).toEqual(["La Terre"]);
    });
    expect(j.stage.querySelector(".mc-svg")!.getAttribute("viewBox")).toBe("0 0 1100 560");
  });
  withDom("une réponse qui se défend n'est jamais comptée fausse : elle est expliquée", () => {
    const filante = jouer(impose({ kind: "ciel", cible: "etoile", ciel: "nuit" })), plus = jouer(impose({ kind: "taille", cible: "jupiter" }, 5));
    plus.toucher('[data-z="saturne"]'); // avec ses anneaux, c'est la plus large du dessin
    expect([plus.reps, plus.dits]).toEqual([[], ["Ça, c'est Saturne. Regarde seulement les boules, sans les anneaux. Cherche une planète plus grosse."]]);
    plus.toucher('[data-z="uranus"]');
    expect(plus.reps).toEqual([{ juste: false, dit: "Ça, c'est Uranus. Cherche une planète plus grosse." }]);
    const f = jouer(impose({ kind: "ciel", cible: "etoile", ciel: "nuit" }));
    f.toucher('[data-z="filante"]');
    expect([f.reps, f.dits]).toEqual([[], ["Ça, c'est une étoile filante : ce n'est pas une vraie étoile. Cherche une étoile."]]);
    // dans l'autre sens, si : on cherche un trait de lumière
    const g = jouer(impose({ kind: "ciel", cible: "filante", ciel: "nuit" }));
    g.toucher('[data-z="etoile"]');
    expect(g.reps).toEqual([{ juste: false, dit: "Ça, c'est une étoile. Cherche une étoile filante." }]);
    expect(filante.reps).toEqual([]);
  });
  withDom("« Touche une étoile » : les petits points du ciel en sont aussi ; un doigt sur le ciel en allume une", () => {
    const appui = (j: ReturnType<typeof jouer>, x: number, y: number) => {
      const svg = j.stage.querySelector<SVGSVGElement>(".mc-svg")!;
      (svg as { getScreenCTM: unknown }).getScreenCTM = () => ({ a: 1, d: 1, e: 0, f: 0 });
      svg.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y, detail: 1 }));
    };
    const points: [number, number, string][] = [[400, 300, "allumée"], [800, 40, "allumée"], [660, 330, "allumée"], [864, 146, "la Lune"], [232, 252, "un nuage"], [110, 92, "étoile"], [500, 480, "rien"], [864, 146 + 66 + 30, "allumée"]];
    for (const [x, y, quoi] of points) {
      const j = jouer(impose({ kind: "ciel", cible: "etoile", ciel: "nuit" }));
      appui(j, x, y);
      const a = j.stage.querySelector(".es-allumee");
      expect({ x, y, juste: j.reps.map((r) => r.juste), allumee: a?.getAttribute("transform") ?? null }).toEqual({ x, y, juste: quoi === "rien" ? [] : [quoi === "allumée" || quoi === "étoile"], allumee: quoi === "allumée" ? `translate(${x} ${y})` : null });
      if (quoi.startsWith("la ") || quoi.startsWith("un ")) expect(j.reps[0].dit).toBe(`Ça, c'est ${quoi}. Cherche une étoile.`);
      appui(j, x, y); // un deuxième appui n'ajoute rien
      expect(j.stage.querySelectorAll(".es-allumee").length).toBe(quoi === "allumée" ? 1 : 0);
    }
    // quand on cherche autre chose, le ciel vide ne dit rien
    const l = jouer(impose({ kind: "ciel", cible: "lune", ciel: "nuit" }));
    appui(l, 400, 300);
    expect([l.reps, l.dits, !!l.stage.querySelector(".es-allumee")]).toEqual([[], [], false]);
  });
  withDom("à la deuxième erreur, Plume aide, mais ce qu'on a touché reste nommé", () => {
    const aides: string[] = [];
    const apres = (it: Item, sel: string) => {
      const stage = document.createElement("div");
      document.body.replaceChildren(stage);
      const view = { stage, rng: makeRng(3), say: async () => {}, answer: (juste: boolean) => { if (!juste) aides.push(espace.hint(it, 2, view)); }, hintStep: () => 1, finJouee: () => {} } as never;
      espace.render(it, view);
      stage.querySelector(sel)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(espace.hint(it, 2, view)).not.toContain("Ça, c"); // une aide demandée ensuite ne le redit pas
      return aides.at(-1);
    };
    expect(apres(impose({ kind: "toucher", cible: "saturne" }, 3), '[data-z="mars"]')).toBe("Ça, c'est Mars. Cherche Saturne. Elle a de grands anneaux.");
    expect(apres(impose({ kind: "devinette", cible: "pluton" }, 5), '[data-z="venus"]')).toBe("Ça, c'est Vénus. La planète naine que tu cherches est toute petite, avec une tache claire en forme de cœur.");
    const bulles = impose({ kind: "nommer", cible: "mars" }, 3), autre = bulles.choix!.find((c) => c !== "mars")!;
    expect(apres(bulles, `.vh-reponse[data-t="${autre}"]`)).toBe(`Cette bulle dit… ${E.ASTRE[autre].nom}. Regarde bien, et écoute encore. La planète que tu vois est rouge, juste après la Terre.`);
    expect(apres(impose({ kind: "question", cible: "eclaire-lune" }, 2), '[data-t="lampe"]')).toBe("Une lampe de poche n'éclaire pas si loin. Cherche ce qui éclaire aussi la Terre.");
    expect(apres(impose({ kind: "ciel", cible: "etoile", ciel: "nuit" }), '[data-z="lune"]')).toBe("Ça, c'est la Lune. Cherche une étoile. C'est un petit point qui brille.");
    expect(apres(impose({ kind: "moment", cible: "etoiles" }), '[data-t="jour"]')).toBe("Le jour, le ciel est trop clair pour voir les étoiles. Le jour, le Soleil brille. La nuit, on voit la Lune et les étoiles.");
  });
  withDom("Pluton n'apparaît que dans les devinettes ; elle ne donne pas la réponse", () => {
    expect(jouer(impose({ kind: "toucher", cible: "mars" }, 3)).stage.querySelectorAll('[data-z="pluton"]').length).toBe(0);
    const j = jouer(impose({ kind: "devinette", cible: "neptune" }, 5));
    j.toucher('[data-z="pluton"]');
    expect(j.reps[0].dit).toBe("Ça, c'est Pluton. Écoute encore. Je suis la plus lointaine des huit planètes, et c'est chez moi que le vent souffle le plus fort.");
  });
  withDom("le ciel de la nuit : chaque étoile compte ; l'oiseau du jour est nommé", () => {
    const it = impose({ kind: "ciel", cible: "etoile", ciel: "nuit" }), j = jouer(it);
    expect(it.prompt).toBe("C'est la nuit. Touche une étoile.");
    expect(j.stage.querySelectorAll('.mc-bouton[data-z="etoile"]').length).toBe(5);
    j.toucher('[data-z="nuage"]');
    expect(j.reps[0].dit).toBe("Ça, c'est un nuage. Cherche une étoile.");
    const k = jouer(impose({ kind: "ciel", cible: "lune", ciel: "jour" }));
    k.toucher('[data-z="oiseau"]');
    expect(k.reps[0].dit).toBe("Ça, c'est un oiseau. Cherche la Lune.");
  });
  withDom("la nuit tombe : la flèche du bas suffit ; celle du haut explique", async () => sansBouger(async () => {
    const j = jouer(impose({ kind: "soleil", cible: "nuit" }));
    j.fleche("Faire monter"); await attendre();
    expect(j.reps).toEqual([{ juste: false, dit: "Là, il fait jour. Pour que la nuit vienne, fais descendre le Soleil." }]);
    j.fleche("Faire descendre"); await attendre();
    expect(j.reps.at(-1)).toEqual({ juste: true, dit: undefined });
    expect(j.stage.querySelector(".es-etoiles")!.getAttribute("opacity")).toBe("1");
    expect(j.stage.querySelector(".es-jour")!.getAttribute("opacity")).toBe("0");
    // la nuit est là : plus rien ne bouge pendant la fête
    j.fleche("Faire monter"); j.glisser([[600, 300], [600, 100]]); await attendre();
    expect(j.reps.length).toBe(2);
    expect(j.stage.querySelector(".es-jour")!.getAttribute("opacity")).toBe("0");
  }));
  withDom("le Soleil au doigt : tout en bas, la nuit ; un doigt levé en route ou un simple appui n'est jamais une erreur", async () => sansBouger(async () => {
    for (const portrait of [false, true]) await (portrait ? tournerIPad : (g: () => Promise<void>) => g())(async () => {
      const haut = (j: ReturnType<typeof jouer>) => /translate\(([-\d.]+) ([-\d.]+)\)/.exec(j.stage.querySelector(".es-soleil")!.getAttribute("transform")!)!.slice(1).map(Number);
      const [W, H] = portrait ? [760, 940] : [1100, 560];
      for (const cible of ["nuit", "jour"] as const) {
        const j = jouer(impose({ kind: "soleil", cible })), s = cible === "nuit" ? 1 : -1, [x, y] = haut(j);
        // un appui, en plein sur le Soleil ou ailleurs : il ne bouge pas, et Nova montre le geste
        for (const [a, b] of [[x, y], [x + 5, y + 12], [60, 40], [60, H - 60]]) { j.glisser([[a, b], [a + 3, b + 2]]); await attendre(5); expect(haut(j)).toEqual([x, y]); }
        expect([j.reps, j.dits.splice(0)]).toEqual([[], Array(4).fill(ph.tirer[cible])]);
        // un peu du bon côté : « encore un peu » ; du mauvais côté, ou en arrière : le geste redit
        j.glisser([[x, y], [x, y + s * 60]]); await attendre(5);
        j.glisser([[x, y], [x, y - s * 25]]); await attendre(5);
        j.glisser([[x, y], [x, y - s * 80]]); await attendre(5);
        expect([j.reps, j.dits.splice(0)]).toEqual([[], [ph.presque, ph.tirer[cible], ph.tirer[cible]]]);
        // jusqu'au bout du mauvais côté : là, il fait jour, et c'est une erreur ; puis jusqu'au bout du bon
        j.glisser([[x, y], [x, y - s * H]]); await attendre(5);
        expect(j.reps).toEqual([{ juste: false, dit: ph.soleilNon[cible] }]);
        j.glisser([[x, y], [x, y + s * H]]); await attendre(5);
        expect(j.reps.at(-1)).toEqual({ juste: true, dit: undefined });
        // vers le sud : il se couche à droite, à l'ouest ; il se lève à gauche, à l'est
        const [bas] = cible === "nuit" ? haut(j) : [x];
        expect(`${cible} ${(cible === "nuit" ? bas > W / 2 + 60 : bas < W / 2 - 20)}`).toBe(`${cible} true`);
      }
    });
  }));
  withDom("la Terre tourne : la maison passe du jour à la nuit, et rien n'est compté faux en route", async () => sansBouger(async () => {
    for (const [cible, encore] of [["nuit", "jour"], ["jour", "nuit"]] as const) {
      const j = jouer(impose({ kind: "terre", cible }, 2));
      for (let i = 0; i < 8 && !j.reps.length; i++) { j.fleche("Tourner la Terre vers la droite"); await attendre(5); }
      expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
      for (const d of j.dits) expect([ph.presque, ph.terreEncore[cible]]).toContain(d);
      expect(j.dits.length).toBeGreaterThan(0);
      expect(ph.terreEncore[cible]).toContain(`encore ${encore} sur la maison`);
      // la fenêtre s'allume avec la nuit
      expect(Number(j.stage.querySelector(".es-maison-jour")!.getAttribute("opacity"))).toBe(cible === "jour" ? 1 : 0);
      // c'est réussi : la Terre ne tourne plus (il ne refait pas jour pendant qu'on dit « c'est la nuit »)
      const pose = j.stage.querySelector(".es-globe")!.getAttribute("transform");
      j.fleche("Tourner la Terre vers la droite"); j.glisser([[676, 120], [860, 286], [676, 460]]); await attendre(5);
      expect([j.reps.length, j.stage.querySelector(".es-globe")!.getAttribute("transform")]).toEqual([1, pose]);
    }
  }));
  withDom("la Terre au doigt : un simple appui montre le geste ; l'iPad qu'on tourne laisse la maison du même côté", async () => sansBouger(async () => {
    const j = jouer(impose({ kind: "terre", cible: "nuit" }, 2)), angle = () => Number(/rotate\(([-\d.]+) /.exec(j.stage.querySelector(".es-globe")!.getAttribute("transform")!)![1]);
    j.glisser([[676, 200], [678, 201]]); await attendre(5);
    expect([j.reps, j.dits.splice(0)]).toEqual([[], ["Pose ton doigt sur la Terre, et fais-la tourner."]]);
    const jour = () => j.stage.querySelector(".es-maison-jour")!.getAttribute("opacity"), a = angle();
    expect(jour()).toBe("1");
    // en paysage, le Soleil est à gauche ; en portrait, en haut : la maison tourne d'un quart de tour avec lui
    tournerIPad(() => { expect(E.ecart(a, angle())).toBeCloseTo(91, -1); expect(jour()).toBe("1"); });
    expect([angle(), jour()]).toEqual([a, "1"]);
    // un demi-tour au doigt, et il fait nuit sur la maison
    j.glisser([[676, 120], [860, 286], [676, 460], [500, 286], [676, 120], [860, 286], [676, 460]].slice(0, 3) as [number, number][]); await attendre(5);
    expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
  }));
  withDom("la Lune et la Terre font leur tour dans le vrai sens, éclairées du bon côté, sans passer devant le Soleil", async () => sansBouger(async () => {
    const ou = (j: ReturnType<typeof jouer>) => /translate\(([-\d.]+) ([-\d.]+)\)/.exec(j.stage.querySelector(".es-astre")!.getAttribute("transform")!)!.slice(1).map(Number);
    for (const cible of ["lune", "terre"]) for (const portrait of [false, true]) await (portrait ? tournerIPad : (g: () => Promise<void>) => g())(async () => {
      const j = jouer(impose({ kind: "orbite", cible }, 2)), [x0] = ou(j), chemin = j.stage.querySelector(".es-chemin")!, n = (k: string) => Number(chemin.getAttribute(k)), [cx, cy, R] = [n("cx"), n("cy"), n("r")];
      j.fleche("Faire avancer"); await attendre(5);
      // vu du dessus du pôle Nord, tout tourne dans le sens inverse des aiguilles d'une montre : d'en haut, on part vers la gauche
      const [x, y] = ou(j);
      expect(`${cible} ${x < x0 - 50} ${y < cy}`).toBe(`${cible} true true`);
      const noir = /rotate\(([-\d.]+)\)/.exec(j.stage.querySelector(".es-ombre")!.getAttribute("transform") ?? "")?.[1];
      // l'ombre est à droite de son cercle : tournée, elle regarde à l'opposé du Soleil (à gauche pour la Lune, au milieu pour la Terre)
      const a = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
      expect(`${cible} ${noir === undefined ? null : Math.round(E.ecart(Number(noir) + 90, a))}`).toBe(`${cible} ${cible === "lune" ? null : 0}`);
      if (cible === "lune") {
        const soleil = j.stage.querySelector('image[href*="espace/soleil"]')!, s = Number(soleil.getAttribute("x")) + Number(soleil.getAttribute("width")) / 2, r = (92 / 300) * Number(soleil.getAttribute("width")), rm = Number(j.stage.querySelector(".es-halo")!.getAttribute("r"));
        expect(`${portrait} ${cx - R - rm > s + r - 4}`).toBe(`${portrait} true`);
      }
      // un simple appui sur l'astre montre le geste
      j.dits.length = 0; j.glisser([[x, y], [x + 2, y]]);
      expect([j.reps, j.dits]).toEqual([[], [ph.jusquAuBout]]);
    });
  }));
  withDom("la Lune fait son tour : six pas, d'un côté ou de l'autre", async () => sansBouger(async () => {
    const j = jouer(impose({ kind: "orbite", cible: "lune" }, 2));
    for (let i = 0; i < 5; i++) { j.fleche("Faire avancer la Lune"); await attendre(5); }
    expect(j.reps).toEqual([]);
    j.fleche("Faire avancer la Lune"); await attendre(5);
    expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
    expect(espace.success!(impose({ kind: "orbite", cible: "terre" }, 2))).toContain("une année est passée");
  }));
  withDom("aucune aide ne commence par « il » ou « elle » quand le nom cherché n'a pas été dit", () => {
    for (let n = 1; n <= 6; n++) for (const it of items(n, 200)) if (["nommer", "devinette", "question", "manque"].includes(it.kind)) {
      const j = jouer(it), t = espace.hint(it, 2, j.view);
      expect({ kind: it.kind, cible: it.cible, t, pronom: /^(Ils?(?! faut)|Elles?|C'est (lui|elle|là)|Tu la?)\b/.test(t) }).toEqual({ kind: it.kind, cible: it.cible, t, pronom: false });
    }
  }, 20000);
  withDom("ranger : la planète suivante prend sa place ; une autre est nommée, « plus loin du Soleil »", async () => {
    const it = impose({ kind: "ranger", cible: "petites" }, 4), j = jouer(it);
    j.toucher('[data-t="mars"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est Mars. Elle est plus loin du Soleil. Cherche encore." }]);
    expect(espace.hint(it, 3, j.view)).toBe("Cherche Mercure.");
    for (const id of E.GROUPES.petites) { j.toucher(`[data-t="${id}"]`); await attendre(500); if (id === "venus") expect(espace.hint(it, 1, j.view)).toBe("Quelle planète vient après Vénus ?"); }
    expect(j.dits).toEqual(["Mercure. Et après ?", "Vénus. Et après ?", "La Terre. Et après ?"]);
    // chaque planète posée est une étape : sa question, et des aides neuves
    expect(j.etapes).toEqual(["Quelle planète vient après Mercure ?", "Quelle planète vient après Vénus ?", "Quelle planète vient après la Terre ?"]);
    expect(j.reps.at(-1)).toEqual({ juste: true, dit: undefined });
    expect(j.stage.querySelectorAll(".es-case.pleine").length).toBe(4);
  });
  withDom("ranger : un double appui sur la bonne planète ne compte pas une erreur, et n'en pose qu'une", async () => {
    const animate = Element.prototype.animate;
    // la planète qui vole vers sa case met un moment, comme sur l'iPad
    Element.prototype.animate = function () { return { finished: new Promise((r) => setTimeout(r, 80)) } as never; };
    const boite = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, width: 90, height: 90, left: 0, top: 0, right: 90, bottom: 90 }) as DOMRect;
    try {
      const j = jouer(impose({ kind: "ranger", cible: "petites" }, 4));
      j.toucher('[data-t="mercure"]'); j.toucher('[data-t="mercure"]'); j.toucher('[data-t="mercure"]');
      await attendre(150);
      expect([j.reps, j.etapes.length, j.stage.querySelectorAll(".es-case.pleine").length]).toEqual([[], 1, 1]);
    } finally { Element.prototype.animate = animate; Element.prototype.getBoundingClientRect = boite; }
  });
  withDom("la planète qui manque prend sa place dans la rangée", () => {
    const it = impose({ kind: "manque", cible: "mars" }, 4), j = jouer(it), autre = it.choix!.find((x) => x !== "mars")!;
    expect(it.prompt).toBe("Une planète manque, entre la Terre et Jupiter. Laquelle est-ce ?");
    j.toucher(`[data-t="${autre}"]`); j.toucher('[data-t="mars"]');
    expect(j.reps).toEqual([{ juste: false, dit: `Ça, c'est ${E.ASTRE[autre].nom}. Elle a déjà sa place dans la rangée. Cherche encore.` }, { juste: true, dit: undefined }]);
    expect(!!j.stage.querySelector(".es-manque.pleine img")).toBe(true);
    expect(impose({ kind: "manque", cible: "mercure" }, 4).prompt).toBe("Une planète manque : la plus proche du Soleil. Laquelle est-ce ?");
    expect(impose({ kind: "manque", cible: "neptune" }, 4).prompt).toBe("Une planète manque : la plus lointaine. Laquelle est-ce ?");
  });
  withDom("nommer : trois bulles qui parlent ; « Dit tout seul » en mode accompagné", () => {
    const avant = app.data;
    try {
      for (const accompanied of [true, false]) {
        app.data = { settings: { accompanied } } as never;
        const it = impose({ kind: "nommer", cible: "uranus" }, 3), j = jouer(it), autre = it.choix!.find((c) => c !== "uranus")!;
        expect(Array.from(j.stage.querySelectorAll<HTMLElement>(".vh-reponse")).map((b) => b.dataset.say).sort()).toEqual(it.choix!.map((c) => ph.bulle(E.ASTRE[c])).sort());
        expect(j.stage.querySelectorAll("[data-ecouter]").length).toBe(3);
        expect(!!j.stage.querySelector("[data-adulte]")).toBe(accompanied);
        j.toucher(`.vh-reponse[data-t="${autre}"]`); j.toucher('.vh-reponse[data-t="uranus"]');
        expect(j.reps.map((r) => r.juste)).toEqual([false, true]);
      }
    } finally { app.data = avant; }
  });
  withDom("les questions : l'image fausse explique, puis on cherche encore ; une image de moins à la troisième aide", () => {
    const it = impose({ kind: "question", cible: "eclaire-lune" }, 2), j = jouer(it);
    j.toucher('[data-t="lampe"]');
    expect(j.reps[0].dit).toBe("Une lampe de poche n'éclaire pas si loin. Cherche encore.");
    expect(j.stage.querySelectorAll("[data-t][data-say]").length).toBe(3);
    expect(espace.hint(it, 3, j.view)).toBe(ph.uneDeMoins);
    expect(Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((b) => b.style.opacity === "0.25").length).toBe(1);
  });
  withDom("quatre aides pour chaque exercice ; la quatrième montre la réponse, et toutes ont leur voix prévue", () => {
    const prevues = new Set(PHRASES);
    for (let n = 1; n <= 6; n++) {
      const vus = new Set<string>();
      for (const it of items(n, 400)) {
        const cle = espace.identity!(it);
        if (vus.has(cle)) continue;
        vus.add(cle);
        const j = jouer(it);
        for (const t of [it.prompt, espace.success!(it), ...[1, 2, 3, 4].map((k) => espace.hint(it, k, j.view))]) expect({ cle, t, prevue: prevues.has(t) }).toEqual({ cle, t, prevue: true });
        // ce qui brille est bien la réponse, et rien d'autre ; la réponse écartée par la troisième aide n'est jamais la bonne
        const bon = it.kind === "question" ? E.QUESTIONS.find((q) => q.id === it.cible)!.bonne.id : it.kind === "moment" ? E.MOMENTS.find((m) => m.id === it.cible)!.rep : it.kind === "ranger" ? E.GROUPES[it.cible as "petites"][0] : it.kind === "voyage" ? "voyage-1" : it.cible;
        const brille = Array.from(j.stage.querySelectorAll(".glow")).map((x) => x.getAttribute("data-z") ?? x.getAttribute("data-t") ?? x.getAttribute("aria-label")!);
        if (["soleil", "terre", "orbite"].includes(it.kind)) expect(brille.length > 0 && brille.every((x) => x.startsWith(it.kind === "terre" ? "Tourner la Terre" : it.kind === "orbite" ? "Faire avancer" : it.cible === "nuit" ? "Faire descendre" : "Faire monter"))).toBe(true);
        else expect({ cle, brille }).toEqual({ cle, brille: [bon] });
        const palis = Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((x) => x.style.opacity === "0.25").map((x) => x.dataset.t);
        expect({ cle, palis: palis.length, bon: palis.includes(bon) }).toEqual({ cle, palis: ["nommer", "manque", "question"].includes(it.kind) ? 1 : 0, bon: false });
        expect(espace.tip(it).length).toBeGreaterThan(20);
      }
    }
  });
  withDom("toutes les erreurs possibles sont dans la liste de la voix (elle les dit phrase par phrase)", () => {
    const prevues = new Set(PHRASES.flatMap(sentences));
    for (let n = 1; n <= 6; n++) for (const it of items(n, 120)) {
      const j = jouer(it), cible = it.kind === "question" ? E.QUESTIONS.find((q) => q.id === it.cible)!.bonne.id : it.cible;
      for (const b of Array.from(j.stage.querySelectorAll<HTMLElement>(".mc-bouton, .stage button, [data-t]"))) {
        const id = b.dataset?.z ?? b.getAttribute("data-z") ?? b.dataset?.t;
        if (!id || id === cible || ["ranger", "voyage", "moment"].includes(it.kind)) continue;
        b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
      for (const { dit } of j.reps) if (dit) expect({ kind: it.kind, dit, manque: sentences(dit).filter((x) => !prevues.has(x)) }).toEqual({ kind: it.kind, dit, manque: [] });
    }
  });
  withDom("la visite des planètes : chacune dit son nom et un fait ; les huit vues, elle se termine", async () => {
    const dits: string[] = [], v = S.visite(async (t) => { dits.push(t); });
    document.body.replaceChildren(v.el);
    expect(v.indice(2)).toBe("Touche une planète.");
    expect(!!v.el.querySelector('.glow[data-z="mercure"]')).toBe(true);
    const voir = (id: string) => v.el.querySelector(`[data-z="${id}"]`)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    voir("soleil"); voir("jupiter");
    expect(v.indice(2)).toBe("Touche une autre planète."); // une est déjà vue
    for (const id of E.IDS_PLANETES) voir(id);
    await v.fin;
    expect(dits[0]).toBe("Le Soleil. C'est une étoile, et les huit planètes tournent autour de lui.");
    expect(dits[1]).toBe("Jupiter. C'est la plus grosse des huit planètes.");
    expect(dits.at(-1)).toBe("Bravo, tu as visité les huit planètes !");
    for (const t of dits) expect(PHRASES).toContain(t);
    // l'enfant peut s'arrêter avant
    const w = S.visite(async () => {});
    document.body.replaceChildren(w.el);
    w.el.querySelector<HTMLElement>(".es-suite")!.click();
    await w.fin;
  });
  withDom("la visite passe juste avant la première question sur les planètes, une fois par partie, puis plus du tout", () => {
    const avant = (it: Item, c: never) => espace.avant!(it, c, async () => {})?.nom ?? null;
    const planete = impose({ kind: "toucher", cible: "mars" }, 3), ciel = impose({ kind: "ciel", cible: "lune", ciel: "nuit" }), lune = impose({ kind: "orbite", cible: "lune" }, 2);
    // dans une partie qui commence par le ciel : elle attend la première planète, puis ne revient pas
    const c = ctx(1);
    expect([ciel, lune, planete, ciel, planete].map((it) => avant(it, c))).toEqual([null, null, "visite-planetes", null, null]);
    // quel que soit l'exercice par lequel on arrive aux planètes
    for (const [kind, cible] of [["nommer", "venus"], ["ranger", "petites"], ["manque", "mars"], ["devinette", "saturne"], ["taille", "terre"]] as [Kind, string][]) expect(`${kind} ${avant(impose({ kind, cible }, 4), ctx(2))}`).toBe(`${kind} visite-planetes`);
    // la partie d'après : encore, tant qu'il y a eu moins de quatre questions sur elles
    expect(avant(planete, ctx(1, profil({ skills: { "CIEL.PLANETES": { n: 2 }, "CIEL.ORDRE": { n: 1 } } })))).toBe("visite-planetes");
    expect(avant(planete, ctx(1, profil({ skills: { "CIEL.PLANETES": { n: 2 }, "CIEL.ORDRE": { n: 2 } } })))).toBeNull();
    expect(avant(planete, ctx(1, profil({ parcours: "premiers" })))).toBeNull();
  });
  withDom("le compte à rebours : de cinq à un, et de trois à un dans « Premiers pas »", () => {
    const nombres = (p: object) => Array.from(espace.cloture!(ctx(3, profil(p)), async () => {})!.el.querySelectorAll<HTMLElement>(".es-nombre")).map((b) => Number(b.dataset.nombre)).sort();
    expect(nombres({})).toEqual([1, 2, 3, 4, 5]);
    expect(nombres({ parcours: "premiers" })).toEqual([1, 2, 3]);
  });
  withDom("le compte à rebours : les nombres du plus grand au plus petit, puis la fusée décolle", async () => {
    const dits: string[] = [], r = S.compteARebours(makeRng(4), 3, async (t) => { dits.push(t); });
    document.body.replaceChildren(r.el);
    const b = (n: number) => r.el.querySelector<HTMLElement>(`[data-nombre="${n}"]`)!;
    expect(r.texte).toBe("Compte à rebours ! Touche les nombres, du plus grand au plus petit : trois, puis deux…");
    b(1).click();
    expect(dits).toEqual(["Un ! Cherche le trois."]);
    expect(b(1).classList.contains("dit")).toBe(false);
    b(3).click(); b(2).click(); b(1).click();
    await attendre(60);
    expect(dits.slice(1)).toEqual(["Trois !", "Deux !", "Un !", "Décollage !"]);
    expect(r.el.classList.contains("parti")).toBe(true);
    // sans l'enfant, Plume montre puis touche le nombre à sa place
    const s = S.compteARebours(makeRng(4), 5, async () => {});
    document.body.replaceChildren(s.el);
    expect(s.indice(2)).toBe("Cherche le cinq.");
    expect(s.el.querySelector(".glow")!.getAttribute("data-nombre")).toBe("5");
    s.indice(4);
    expect(s.el.querySelector('[data-nombre="5"]')!.classList.contains("dit")).toBe(true);
  });
  withDom("les gommettes : une par sujet, chacune avec son dessin", () => {
    for (const s of espace.skills) {
      const g = espace.sticker({ last: { skill: s } } as never, null as never);
      expect(g.svg).toContain("<image");
      expect(g.kind).toBe("espace");
      expect(PHRASES).toContain(g.reason!);
    }
    expect(espace.sticker({ last: null } as never, null as never).ref).toBe("soleil");
  });
});
