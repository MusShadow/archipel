import { afterAll, describe, expect, setDefaultTimeout, setSystemTime, test } from "bun:test";
setDefaultTimeout(20000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente

// Livraison 6, lot 4 : « L'horloge de Nova ». Les six niveaux, ce que l'enfant voit, tourne et entend, les scènes du début et
// de la fin. (Ce que l'appli sait de l'heure : tests/temps.test.ts.) Le parcours tests/e2e/temps.py la joue au doigt.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILLS, makeRng } = await import("../src/core");
const { app } = await import("../src/app");
const { freshItem } = await import("../src/host");
const { ELEMENTS } = await import("../src/illustrations");
const { imageImagier } = await import("../src/imagier");
const { sentences } = await import("../src/voix");
const T = await import("../src/temps");
const { horloge, horlogeStickerSVG, voiceLines, PHRASES_HORLOGE: ph } = await import("../src/activities/horloge");
const S = await import("../src/activities/horloge_scene");
type Item = import("../src/activities/horloge").HorlogeItem;
type Kind = import("../src/activities/horloge").Kind;

const profil = (plus: object = {}) => ({ name: "Lou", vus: {}, skills: {}, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()) => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: new Date(2026, 11, 23, 10).getTime() }) as never;
const tirages = new Map<number, Item[]>();
/** 1 500 exercices d'un niveau, tirés une fois pour toutes. */
const items = (level: number): Item[] => { if (!tirages.has(level)) tirages.set(level, Array.from({ length: 1500 }, (_, i) => horloge.generate(level, ctx(i + 1)))); return tirages.get(level)!; };
const NIVEAUX = [1, 2, 3, 4, 5, 6];
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
const dites = (t: string) => sentences(t).filter((s) => !PHRASES.has(s));

describe("les niveaux", () => {
  const PROPRE: Record<number, string> = { 1: "TEMPS.HEURE", 2: "TEMPS.HEURE", 3: "TEMPS.NUMERIQUE", 4: "TEMPS.DEMIE", 5: "TEMPS.QUARTS", 6: "TEMPS.MINUTES" };
  const SORTES: Record<number, Kind[]> = { 1: ["regler", "trouver", "lire"], 2: ["aiguille", "tour", "trouver", "lire", "regler"], 3: ["pareil", "composer", "agenda", "moment"], 4: ["tour", "trouver", "lire", "regler", "pareil"], 5: ["tour", "trouver", "lire", "regler", "pareil"], 6: ["chiffres", "reveil", "soir", "composer"] };
  test("chaque compétence est au référentiel, et tout ce qui est prévu est vraiment demandé", () => {
    for (const s of horloge.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity}`).toBe(`${s} horloge`);
    const vus = new Set(NIVEAUX.flatMap((n) => items(n).map((it) => `${it.kind}:${it.cible}`)));
    const prevus = [
      ...[...T.PILES, ...T.DEMIES, ...T.QUARTS, ...T.MOINS_QUART].flatMap((t) => ["regler", "trouver", "lire", "pareil"].map((k) => `${k}:${t}`)),
      ...T.PILES.map((t) => `composer:${t}`), ...T.AGENDA.map((r) => `agenda:${r.id}`), ...T.HEURES_DE.map((q) => `moment:${q.id}`),
      "aiguille:petite", "aiguille:grande", "tour:entier", "tour:demi", "tour:quart", "tour:moins",
      ...T.CHIFFRES.flatMap((t) => [`chiffres:${t}`, `reveil:${t}`]), ...T.APRES_MIDI.map((t) => `soir:${t}`),
    ];
    expect(prevus.filter((x) => !vus.has(x))).toEqual([]);
  });
  test("le contenu de chaque niveau ; au plus une question sur quatre vient d'un niveau d'avant", () => {
    for (const n of NIVEAUX) {
      const l = items(n), propres = l.filter((it) => it.skill === PROPRE[n] && !(n === 2 && it.seule)), hors = l.filter((it) => !propres.includes(it));
      expect(`niveau ${n} ${hors.length / l.length < 0.25}`).toBe(`niveau ${n} true`);
      if (n === 1) expect(hors.length).toBe(0);
      expect(new Set(propres.map((it) => it.kind))).toEqual(new Set(SORTES[n]));
      expect(l.every((it) => it.level === n)).toBe(true);
    }
  });
  test("chaque heure arrive à son niveau : pile, puis et demie, puis les quarts, puis les minutes", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      for (const t of [it.cible, ...(it.choix ?? [])].filter((x) => /^\d\d:\d\d$/.test(x))) {
        const { m } = T.lue(t);
        // au niveau 2, l'horloge aux aiguilles échangées est la seule qui ne soit pas pile
        const permis = it.skill === "TEMPS.MINUTES" ? true : it.skill === "TEMPS.QUARTS" ? m % 15 === 0 : it.skill === "TEMPS.DEMIE" ? m % 30 === 0 : m === 0 || (it.kind === "trouver" && !it.seule && t !== it.cible && T.lue(t).h === 12);
        expect(`${it.kind} ${it.cible} ${t} ${permis}`).toBe(`${it.kind} ${it.cible} ${t} true`);
      }
    }
    // la petite aiguille toute seule : au premier niveau seulement (et quand il revient en révision)
    expect(items(1).every((it) => it.seule)).toBe(true);
    for (const n of [3, 4, 5, 6]) expect(items(n).filter((it) => it.seule).every((it) => it.skill === "TEMPS.HEURE")).toBe(true);
  });
  test("les réponses proposées : trois, la bonne, des leurres tous différents", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (!it.choix) continue;
      const bonne = it.kind === "agenda" ? T.AGENDA.find((r) => r.id === it.cible)!.heure : it.kind === "moment" ? T.HEURES_DE.find((q) => q.id === it.cible)!.bonne.id : it.kind === "soir" ? T.ecrite(T.lue(it.cible).h - 12) : it.cible;
      expect(`${it.kind} ${it.cible} ${new Set(it.choix).size} ${it.choix.includes(bonne)}`).toBe(`${it.kind} ${it.cible} 3 true`);
      expect(it.guess).toBeCloseTo(1 / 3);
      // une heure à aiguilles : jamais deux horloges pareilles
      if (["trouver", "lire", "pareil", "soir"].includes(it.kind)) expect(new Set(it.choix.map(T.minutesDe)).size).toBe(3);
      if (it.kind === "lire" || it.kind === "chiffres") expect(it.pause).toBeGreaterThan(1500);
    }
  });
  test("quinze heures : l'horloge sur le cinq est toujours là, c'est elle qu'on confond", () => {
    for (let g = 1; g <= 20; g++) for (const t of ["15:00", "14:00", "18:00"]) {
      const it = impose({ kind: "soir", cible: t }, 6, g);
      expect(`${t} ${it.choix!.includes(T.ecrite(T.lue(t).h % 10))}`).toBe(`${t} true`);
    }
    expect(impose({ kind: "soir", cible: "20:00" }, 6).choix).toContain("10:00");
  });
  test("au niveau 2, l'horloge aux aiguilles échangées est vraie : midi passé, la grande sur le bon numéro", () => {
    const echangees = items(2).filter((it) => it.kind === "trouver" && !it.seule).flatMap((it) => it.choix!.filter((t) => T.lue(t).m !== 0).map((t) => [it.cible, t]));
    expect(echangees.length).toBeGreaterThan(40);
    for (const [bon, t] of echangees) expect(`${bon} ${T.angles(t).grande / 30} ${T.angles(t).petite < 30}`).toBe(`${bon} ${T.lue(bon).h} true`);
  });
  test("l'horloge et le réveil à régler partent d'une autre heure, à quelques gestes", () => {
    for (const n of NIVEAUX) for (const it of items(n)) {
      if (it.kind === "regler") { const pas = T.pasDe(it.cible), e = Math.abs(((T.minutesDe(it.depart!) - T.minutesDe(it.cible) + 360 + 720) % 720) - 360) / pas; expect(`${it.cible} ${it.depart} ${Number.isInteger(e) && e >= 2 && e <= 3}`).toBe(`${it.cible} ${it.depart} true`); }
      if (it.kind === "composer") {
        const a = T.lue(it.depart!), b = T.lue(it.cible);
        expect(it.depart).not.toBe(it.cible);
        expect(`${it.cible} ${it.depart} ${Math.abs(a.m - b.m) % 10}`).toBe(`${it.cible} ${it.depart} 0`);
        if (it.skill === "TEMPS.NUMERIQUE") expect(`${it.depart} ${a.h >= 1 && a.h <= 12 && a.m === 0}`).toBe(`${it.depart} true`);
      }
    }
  });
  test("une partie de six exercices : tous différents, à chaque niveau", () => {
    for (const n of NIVEAUX) for (let g = 1; g <= 30; g++) {
      const seen: Record<string, number> = {}, c = ctx(n * 100 + g), cles = new Set<string>();
      for (let i = 0; i < horloge.items; i++) cles.add(horloge.identity!(freshItem(horloge, n, c, seen)));
      expect(`niveau ${n} ${cles.size}`).toBe(`niveau ${n} 6`);
    }
  });
  test("« Quand c'est prêt, fais sonner la cloche » : dit les premières fois seulement", () => {
    const vieux = profil({ skills: { "TEMPS.HEURE": { n: 9 } } });
    expect(horloge.generate.length).toBe(2);
    expect(impose({ kind: "regler", cible: "03:00" }, 2).prompt).toBe("Mets l'horloge à trois heures. Quand c'est prêt, fais sonner la cloche.");
    expect(impose({ kind: "regler", cible: "03:00" }, 2, 5, vieux).prompt).toBe("Mets l'horloge à trois heures.");
  });
});

function impose(v: { kind: Kind; cible: string; vers?: string; seule?: boolean; depart?: string }, level = 1, graine = 5, p: never = profil()): Item {
  const g = globalThis as { __archipelTest?: unknown }, avant = g.__archipelTest;
  g.__archipelTest = { horloge: [v] };
  try { return horloge.generate(level, ctx(graine, p)); } finally { g.__archipelTest = avant; }
}

describe("tout ce que dit Nova est enregistré", () => {
  test("les consignes et les bonnes réponses de tous les exercices", () => {
    const vus = new Set<string>();
    for (const n of NIVEAUX) for (const it of items(n)) for (const t of [it.prompt, horloge.success!(it)]) if (!vus.has(t)) { vus.add(t); expect(`${t} → ${dites(t)}`).toBe(`${t} → `); }
    expect(vus.size).toBeGreaterThan(300);
  });
  test("les familles restent courtes : la voix enregistre des phrases entières", () => {
    // au-delà de trois minutes, scripts/voix/clips.ts coupe une famille en morceaux (« Touche l'horloge qui montre | trois heures | et demie »)
    const minutes: Record<string, number> = {};
    for (const { fam, text } of voiceLines()) minutes[fam] = (minutes[fam] ?? 0) + sentences(text).reduce((n, s) => n + s.length + 6, 0) / 13 / 60;
    expect(Object.entries(minutes).filter(([, m]) => m > 2.9)).toEqual([]);
  });
});

type Rep = { juste: boolean; dit?: string }[];
function jouer(it: Item, accompagne = false) {
  const reps: Rep = [], dits: string[] = [];
  const stage = document.createElement("div");
  document.body.replaceChildren(stage);
  // les données restent entières : les fichiers de tests se suivent dans n'importe quel ordre, avec la même appli
  app.data = { ...app.data, settings: { ...app.data.settings, accompanied: accompagne } };
  const view = { stage, rng: makeRng(3), say: async (t: string) => { dits.push(t); }, answer: (juste: boolean, _el: unknown, dit?: string) => { reps.push({ juste, dit }); }, hintStep: () => 0, finJouee: () => {}, etape: () => {} } as never;
  horloge.render(it, view);
  const toucher = (sel: string) => { const e = stage.querySelector(sel); if (!e) throw new Error(`rien ne répond à ${sel}`); e.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
  const svg = () => stage.querySelector(".mc-svg")!;
  const evt = (type: string, [x, y]: readonly [number, number], doigt = 1) => svg().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: doigt, isPrimary: doigt === 1, pointerType: "touch", button: 0, clientX: x, clientY: y }));
  /** un doigt qui passe par ces points, dans le repère du dessin */
  const glisser = (pts: (readonly [number, number])[]) => {
    evt("pointerdown", pts[0]);
    for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 12; k++) evt("pointermove", [pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / 12, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / 12]);
    evt("pointerup", pts[pts.length - 1]);
  };
  const fleche = (nom: string) => { const f = Array.from(stage.querySelectorAll(".es-fleche")).find((x) => x.getAttribute("aria-label")!.startsWith(nom)); if (!f) throw new Error(nom); f.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
  const cloche = () => toucher(".ho-cloche");
  const angle = (q: string) => Number(/rotate\(([-\d.]+)/.exec(stage.querySelector(`.ho-${q}`)!.getAttribute("transform")!)![1]);
  return { stage, reps, dits, view, toucher, glisser, fleche, cloche, angle, evt };
}
/** Un point du cadran de la grande horloge à régler, en paysage : à « numero » (de 0 à 12) et à cette part du rayon. */
const point = (numero: number, r: number, cx = 420, cy = 280): [number, number] => [cx + r * Math.sin((numero * Math.PI) / 6), cy - r * Math.cos((numero * Math.PI) / 6)];
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
/** Le numéro qui s'allume (son rond pointillé), et les flèches qui brillent. */
const numeroAllume = (stage: Element) => { const c = stage.querySelector(".ho-vise")!, x = Number(c.getAttribute("cx")) - 300, y = 300 - Number(c.getAttribute("cy")); return ((Math.round((Math.atan2(x, y) * 6) / Math.PI) + 11) % 12) + 1; };
const tourner = (w: number, h: number) => { Object.assign(window, { innerWidth: w, innerHeight: h }); window.dispatchEvent(new Event("resize")); };
const flechesQuiBrillent = (stage: Element) => Array.from(stage.querySelectorAll(".es-fleche.glow")).map((f) => f.getAttribute("aria-label"));
/** sans animation : ce qui glisse se pose tout de suite */
const sansBouger = async (f: () => Promise<void>) => {
  const raf = globalThis.requestAnimationFrame;
  (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = undefined;
  try { await f(); } finally { globalThis.requestAnimationFrame = raf; }
};

describe("régler l'horloge", () => {
  withDom("au premier niveau, la petite aiguille est seule et dit l'heure où elle se pose ; la cloche décide", () => sansBouger(async () => {
    const it = impose({ kind: "regler", cible: "03:00", seule: true, depart: "06:00" }, 1), j = jouer(it);
    expect(j.stage.querySelector(".ho-grande") === null).toBe(true);
    expect(j.stage.querySelectorAll(".ho-numero").length).toBe(12);
    // le doigt touche le quatre : l'aiguille y va
    j.glisser([point(4, 190), point(4, 190)]); await attendre();
    expect(j.dits).toEqual(["Quatre heures."]);
    expect(j.angle("petite")).toBe(120);
    expect(j.reps).toEqual([]);
    j.cloche();
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est quatre heures. Mets l'horloge à trois heures." }]);
    // elle suit le doigt, et se pose sur le numéro le plus proche
    j.glisser([point(4, 120), point(3.2, 120)]); await attendre();
    expect(j.angle("petite")).toBe(90);
    j.cloche();
    expect(j.reps[1]).toEqual({ juste: true, dit: undefined });
    expect(horloge.success!(it)).toBe("Oui ! Il est trois heures. La petite aiguille est sur le trois.");
    // après la bonne réponse, plus rien ne bouge
    j.fleche("Avancer"); j.cloche(); await attendre();
    expect([j.angle("petite"), j.reps.length]).toEqual([90, 2]);
  }));
  withDom("à deux aiguilles, l'heure pile : la petite change d'heure, la grande reste en haut ; rien n'est soufflé", () => sansBouger(async () => {
    const j = jouer(impose({ kind: "regler", cible: "09:00", depart: "11:00" }, 2));
    expect([j.angle("petite"), j.angle("grande")]).toEqual([330, 0]);
    j.glisser([point(11, 100), point(10, 100), point(9.1, 100)]); await attendre();
    expect([j.angle("petite"), j.angle("grande")]).toEqual([270, 0]);
    expect(j.dits).toEqual([]);
    j.cloche();
    expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
    // même prise au bord, sous la grande aiguille : à l'heure pile, c'est toujours la petite qui bouge
    const k = jouer(impose({ kind: "regler", cible: "09:00", depart: "11:00" }, 2));
    k.glisser([point(0, 160), point(1.5, 160), point(3, 160)]); await attendre();
    expect([k.angle("petite"), k.angle("grande")]).toEqual([90, 0]);
  }));
  withDom("la demi-heure : la grande aiguille emmène la petite ; la petite change l'heure et garde les minutes", () => sansBouger(async () => {
    const j = jouer(impose({ kind: "regler", cible: "03:30", depart: "02:00" }, 4));
    // la grande, prise au bord, descend jusqu'au six : la petite avance entre deux numéros
    j.glisser([point(0, 160), point(1.5, 160), point(3, 160), point(4.5, 160), point(6, 160)]); await attendre();
    expect([j.angle("petite"), j.angle("grande")]).toEqual([75, 180]);
    j.cloche();
    expect(j.reps[0].dit).toBe("Ça, c'est deux heures et demie. Mets l'horloge à trois heures et demie.");
    // la petite, prise par le milieu : l'heure change, la grande ne bouge pas
    j.glisser([point(2.5, 80), point(3.1, 80), point(3.45, 80)]); await attendre();
    expect([j.angle("petite"), j.angle("grande")]).toEqual([105, 180]);
    j.cloche();
    expect(j.reps[1].juste).toBe(true);
    // lâchée un peu avant le six, la grande s'y pose
    const k = jouer(impose({ kind: "regler", cible: "03:30", depart: "02:00" }, 4));
    k.glisser([point(0, 160), point(1.5, 160), point(3, 160), point(4.5, 160), point(5.4, 160)]); await attendre();
    expect([k.angle("petite"), k.angle("grande")]).toEqual([75, 180]);
  }));
  withDom("un doigt sur un numéro : la grande garde l'heure en cours, d'un bord à l'autre du six ; les autres numéros sont pour la petite", () => sansBouger(async () => {
    const poser = async (cible: string, depart: string, angle: number) => { const j = jouer(impose({ kind: "regler", cible, depart }, cible.endsWith("30") ? 4 : 5)); j.glisser([point(angle / 30, 190)]); await attendre(3); return S_heure(j); };
    const S_heure = (j: ReturnType<typeof jouer>) => T.depuisMinutes(Math.round(j.angle("petite") * 2));
    // de trois heures, le doigt sur le six : trois heures et demie, à gauche comme à droite du numéro
    for (const e of [-8, -3, 0, 3, 8]) expect(`${e} ${await poser("03:30", "03:00", 180 + e)}`).toBe(`${e} 03:30`);
    expect(await poser("07:45", "07:15", 270)).toBe("07:45");
    expect(await poser("07:15", "07:45", 90)).toBe("07:15");
    // au niveau des demies, le trois n'est pas pour la grande : la petite y va
    expect(await poser("03:30", "05:00", 90)).toBe("03:00");
    // plus près du milieu, là où tourne la petite, c'est elle : le doigt sous le six ne descend pas la grande
    const j = jouer(impose({ kind: "regler", cible: "06:30", depart: "05:00" }, 4)); j.glisser([point(6, 115)]); await attendre(3);
    expect([j.angle("petite"), j.angle("grande")]).toEqual([180, 0]);
    // la grande sur le six, la petite lâchée sur le trois : trois heures et demie
    expect([await poser("03:30", "05:30", 88), await poser("03:30", "05:30", 92)]).toEqual(["03:30", "03:30"]);
  }));
  withDom("la petite d'abord ou la grande d'abord : la même heure ; la petite sur le quatre, puis la grande sur le neuf, quatre heures moins le quart", () => sansBouger(async () => {
    const heure = (j: ReturnType<typeof jouer>) => T.depuisMinutes(Math.round(j.angle("petite") * 2));
    // la petite, tirée jusqu'au numéro qu'on dit (« quatre heures moins le quart » : le quatre) ; la grande, un doigt sur le sien
    const petite = async (j: ReturnType<typeof jouer>, n: number) => { const a = j.angle("petite") / 30; j.glisser([point(a, 90), point((a + n) / 2 + (Math.abs(a - n) > 6 ? 6 : 0), 90), point(n, 90)]); await attendre(2); };
    const grande = async (j: ReturnType<typeof jouer>, m: number) => { j.glisser([point(m / 5, 190)]); await attendre(2); };
    for (const m of [15, 30, 45]) for (let h = 1; h <= 12; h++) {
      const cible = T.ecrite(h, m), dit = m === 45 ? (h % 12) + 1 : h, depart = T.depuisMinutes(T.minutesDe(cible) + 195);
      for (const ordre of ["petite", "grande"] as const) {
        const j = jouer(impose({ kind: "regler", cible, depart: m === 30 ? T.depuisMinutes(T.minutesDe(cible) + 210) : depart }, m === 30 ? 4 : 5));
        if (ordre === "petite") { await petite(j, dit); await grande(j, m); } else { await grande(j, m); await petite(j, dit); }
        expect(`${cible} ${ordre} ${heure(j)}`).toBe(`${cible} ${ordre} ${cible}`);
      }
    }
    // posée entre le trois et le quatre, quand la grande est encore en haut : la grande sur le six, trois heures et demie
    const j = jouer(impose({ kind: "regler", cible: "03:30", depart: "05:00" }, 4)); j.glisser([point(5, 90), point(4.2, 90), point(3.52, 90)]); await attendre(2); await grande(j, 30);
    expect(heure(j)).toBe("03:30");
    // une flèche, un tour de la grande : la petite avance comme sur une vraie horloge, d'où elle est
    const k = jouer(impose({ kind: "regler", cible: "03:45", depart: "05:00" }, 5)); await petite(k, 4); k.fleche("Avancer"); await attendre(2); await grande(k, 45);
    expect(heure(k)).toBe("04:45");
  }));
  withDom("après une aide, la grande bien posée : les numéros sont pour la petite, même le six, même celui de la grande", () => sansBouger(async () => {
    const poser = async (cible: string, depart: string, n: number, aide: boolean) => { const it = impose({ kind: "regler", cible, depart }, 5), j = jouer(it); if (aide) expect(horloge.hint(it, 2, j.view)).toContain("Mets la petite aiguille"); j.glisser([point(n, 190)]); await attendre(3); return [j.angle("petite"), j.angle("grande")]; };
    expect(await poser("06:15", "04:15", 6, true)).toEqual([187.5, 90]);
    expect(await poser("03:15", "05:15", 3, true)).toEqual([97.5, 90]);
    expect(await poser("06:15", "04:15", 6, false)).toEqual([135, 180]); // sans aide : le six est pour la grande
    // la grande n'est pas à sa place : Plume parle d'elle, et les numéros restent pour elle
    const it = impose({ kind: "regler", cible: "06:15", depart: "04:45" }, 5), j = jouer(it);
    expect(horloge.hint(it, 2, j.view)).toBe("Mets la grande aiguille sur le trois : c'est et quart.");
    j.glisser([point(3, 190)]); await attendre(3); expect(j.angle("grande")).toBe(90);
    j.glisser([point(6, 190)]); await attendre(3); expect([j.angle("petite"), j.angle("grande")]).toEqual([187.5, 90]);
  }));
  withDom("à côté du cadran, un doigt ne bouge rien : près de la cloche, près des flèches, un pouce au bord", () => sansBouger(async () => {
    const j = jouer(impose({ kind: "regler", cible: "09:00", depart: "09:00", seule: true }, 1));
    for (const p of [[801, 200], [812, 446], [60, 500], [60, 60]] as const) { j.glisser([p, [p[0] + 6, p[1] + 6]]); await attendre(3); }
    expect([j.angle("petite"), j.dits, j.reps]).toEqual([270, [], []]);
    // le pouce reste posé : un autre doigt prend quand même l'aiguille
    j.evt("pointerdown", [60, 500]);
    j.evt("pointerdown", point(9, 100), 2); j.evt("pointermove", point(8, 100), 2); j.evt("pointermove", point(7.1, 100), 2); j.evt("pointerup", point(7.1, 100), 2); await attendre(3);
    expect(j.angle("petite")).toBe(210);
    // une paume immobile sur le cadran : le doigt qui arrive ensuite est le bon
    j.evt("pointerup", [60, 500]); j.evt("pointerdown", point(2, 150)); await attendre(300);
    j.evt("pointerdown", point(7, 100), 3); j.evt("pointermove", point(5, 100), 3); j.evt("pointerup", point(5, 100), 3); await attendre(3);
    expect(j.angle("petite")).toBe(150);
  }));
  withDom("l'iPad tourne pendant que le doigt tient la grande aiguille : elle se pose sur son cran, et tout répond encore", () => sansBouger(async () => {
    const j = jouer(impose({ kind: "regler", cible: "03:30", depart: "02:00" }, 4));
    j.evt("pointerdown", point(0, 160)); j.evt("pointermove", point(1.5, 160)); j.evt("pointermove", point(3.4, 160));
    expect(j.angle("grande")).toBeCloseTo(102, 0);
    tourner(834, 1194);
    expect([j.angle("grande") % 180, j.stage.querySelector(".mc-svg")!.getAttribute("viewBox")]).toEqual([0, "0 0 760 940"]);
    j.cloche();
    expect(j.reps.length).toBe(1);
    expect(j.reps[0].dit).toMatch(/^Ça, c'est (deux heures|deux heures et demie)\. Mets l'horloge à trois heures et demie\.$/);
    for (let i = 0; i < 3 && T.depuisMinutes(Math.round(j.angle("petite") * 2)) !== "03:30"; i++) { j.fleche("Avancer"); await attendre(3); }
    j.cloche();
    tourner(1194, 834);
    expect(j.reps[1]?.juste).toBe(true);
  }));
  withDom("rien ne se perd pendant que l'aiguille glisse : trois appuis font trois heures, et la cloche attend qu'elle se pose", async () => {
    const j = jouer(impose({ kind: "regler", cible: "05:00", depart: "02:00" }, 2));
    for (let i = 0; i < 3; i++) { j.fleche("Avancer"); await attendre(40); }
    j.cloche();
    expect(j.reps).toEqual([]);
    for (let i = 0; i < 60 && !j.reps.length; i++) await attendre(40);
    expect([j.angle("petite"), j.reps]).toEqual([150, [{ juste: true, dit: undefined }]]);
    // la cloche sonne à l'heure juste, et un doigt se pose avant que l'aiguille ait fini de glisser : c'est l'heure juste qui compte
    const l = jouer(impose({ kind: "regler", cible: "03:00", depart: "02:00" }, 2));
    l.fleche("Avancer"); l.cloche(); l.glisser([point(8, 100), point(8, 100)]); l.fleche("Avancer");
    for (let i = 0; i < 60 && !l.reps.length; i++) await attendre(40);
    expect([l.angle("petite"), l.reps]).toEqual([90, [{ juste: true, dit: undefined }]]);
    // un doigt qui prend l'aiguille pendant qu'elle glisse : il ne l'attend pas
    const k = jouer(impose({ kind: "regler", cible: "05:00", depart: "02:00" }, 2));
    k.fleche("Avancer"); await attendre(40);
    k.evt("pointerdown", point(3, 100)); k.evt("pointermove", point(4, 100)); k.evt("pointermove", point(5, 100)); k.evt("pointerup", point(5, 100));
    for (let i = 0; i < 20 && k.angle("petite") !== 150; i++) await attendre(40);
    expect(k.angle("petite")).toBe(150);
  });
  withDom("les flèches avancent d'une heure, d'une demie ou d'un quart ; sur l'heure de midi, on fait le tour", () => sansBouger(async () => {
    for (const [cible, depart, fois, nom] of [["01:00", "11:00", 2, "Avancer"], ["12:30", "01:30", 2, "Reculer"], ["04:45", "04:15", 2, "Avancer"], ["12:15", "12:45", 2, "Reculer"]] as const) {
      const j = jouer(impose({ kind: "regler", cible, depart }, cible.endsWith("00") ? 2 : 5));
      for (let i = 0; i < fois; i++) { j.fleche(nom); await attendre(5); }
      j.cloche();
      expect(`${cible} ${j.reps[0]?.juste} ${j.reps[0]?.dit ?? ""}`).toBe(`${cible} true `);
    }
  }));
  withDom("les quatre aides : où va la petite aiguille, le numéro qui s'allume, puis les aiguilles en pointillé", () => {
    const it = impose({ kind: "regler", cible: "04:15", depart: "03:45" }, 5), j = jouer(it), dit = [1, 2, 3, 4].map((k) => horloge.hint(it, k, j.view));
    // la grande d'abord : la petite ne tient « juste après le quatre » que quand la grande est sur le trois
    expect(dit).toEqual(["Mets l'horloge à quatre heures et quart. Quand c'est prêt, fais sonner la cloche.", "Mets la grande aiguille sur le trois : c'est et quart.", "Mets la grande aiguille sur le trois : c'est et quart.", "Mets les aiguilles sur les aiguilles en pointillé."]);
    expect(j.stage.querySelectorAll(".ho-vise").length).toBe(1);
    // en pointillé, chacune à sa place : la petite un peu après le quatre, la grande sur le trois
    expect(Array.from(j.stage.querySelectorAll(".ho-fantome")).map((f) => f.getAttribute("transform"))).toEqual(["rotate(127.5 300 300)", "rotate(90 300 300)"]);
    // le numéro qui s'allume : celui de l'heure quand elle est pile, celui de la grande aiguille sinon
    for (const [cible, depart, niveau, n] of [["05:00", "03:00", 2, 5], ["12:00", "02:00", 2, 12], ["05:30", "04:00", 4, 6], ["05:15", "05:45", 5, 3], ["05:45", "05:15", 5, 9]] as const) {
      const v = impose({ kind: "regler", cible, depart }, niveau), l = jouer(v);
      horloge.hint(v, 3, l.view);
      expect(`${cible} ${numeroAllume(l.stage)}`).toBe(`${cible} ${n}`);
    }
    // chaque aide est vraie à l'instant où elle est dite : ce qui est déjà fait n'est plus demandé
    const aide = (cible: string, depart: string, niveau: number, seule = false) => { const v = impose({ kind: "regler", cible, depart, seule }, niveau), l = jouer(v); return [2, 3].map((k) => horloge.hint(v, k, l.view)); };
    expect(aide("03:00", "06:00", 1, true)).toEqual(["Mets la petite aiguille sur le trois.", "Le bon numéro s'allume. Mets la petite aiguille dessus."]);
    expect(aide("03:30", "05:30", 4)).toEqual(["Mets la petite aiguille au milieu, entre le trois et le quatre.", "Mets la petite aiguille au milieu, entre le trois et le quatre."]);
    expect(aide("03:30", "05:00", 4)[0]).toBe("Mets la grande aiguille tout en bas, sur le six : c'est et demie.");
    expect([aide("03:45", "05:45", 5)[0], aide("12:45", "03:45", 5)[0], aide("03:45", "05:00", 5)[0], aide("03:15", "05:15", 5)[0]]).toEqual(["Mets la petite aiguille juste avant le quatre.", "Mets la petite aiguille juste avant le un.", "Mets la grande aiguille sur le neuf : c'est moins le quart.", "Mets la petite aiguille juste après le trois."]);
    // l'heure est déjà la bonne : il ne manque que la cloche, et elle brille
    for (const e of [2, 3, 4]) { const v = impose({ kind: "regler", cible: "03:30", depart: "03:30" }, 4), l = jouer(v); expect(`${e} ${horloge.hint(v, e, l.view)} ${l.stage.querySelectorAll(".ho-cloche.glow").length} ${l.stage.querySelectorAll(".ho-fantome").length}`).toBe(`${e} C'est prêt ! Fais sonner la cloche. 1 0`); }
    const seul = impose({ kind: "regler", cible: "05:00", seule: true }, 1), k = jouer(seul);
    for (let e = 1; e <= 4; e++) horloge.hint(seul, e, k.view);
    expect(k.stage.querySelectorAll(".ho-fantome").length).toBe(1);
    // l'iPad tourne : l'aide reste
    const poser = (w: number, h: number) => { Object.assign(window, { innerWidth: w, innerHeight: h }); window.dispatchEvent(new Event("resize")); };
    poser(834, 1194);
    expect([k.stage.querySelectorAll(".ho-fantome").length, k.stage.querySelectorAll(".ho-vise").length, k.stage.querySelector(".mc-svg")!.getAttribute("viewBox")]).toEqual([1, 1, "0 0 760 940"]);
    poser(1194, 834);
  });
  withDom("la dernière aide suit les gestes : une fois les aiguilles à l'heure, la cloche brille et Nova le dit", () => sansBouger(async () => {
    const it = impose({ kind: "regler", cible: "03:30", depart: "02:00" }, 4), j = jouer(it), cloche = () => j.stage.querySelectorAll(".ho-cloche.glow").length;
    expect(horloge.hint(it, 4, j.view)).toBe("Mets les aiguilles sur les aiguilles en pointillé.");
    expect(cloche()).toBe(0);
    for (let i = 0; i < 3; i++) { j.fleche("Avancer"); await attendre(3); }
    expect([cloche(), j.dits]).toEqual([1, ["C'est prêt ! Fais sonner la cloche."]]);
    // l'iPad tourne : la cloche brille encore
    tourner(834, 1194); expect(cloche()).toBe(1); tourner(1194, 834);
    // l'enfant dépasse l'heure : elle s'éteint
    j.fleche("Avancer"); await attendre(3);
    expect(cloche()).toBe(0);
  }));
  withDom("tout est un bouton nommé : les flèches, la cloche", () => {
    const j = jouer(impose({ kind: "regler", cible: "03:30" }, 4));
    for (const b of Array.from(j.stage.querySelectorAll(".es-fleche, .ho-cloche"))) expect(`${b.getAttribute("role")} ${b.getAttribute("tabindex")} ${!!b.getAttribute("aria-label")}`).toBe("button 0 true");
  });
});

describe("le réveil", () => {
  withDom("l'heure pile : les flèches changent les heures, de 1 à 12, et la cloche décide", () => {
    const it = impose({ kind: "composer", cible: "01:00", depart: "11:00" }, 3), j = jouer(it);
    expect(j.stage.querySelector(".ho-ecran")!.textContent).toBe("11:00");
    expect(Array.from(j.stage.querySelectorAll(".es-fleche")).map((f) => f.getAttribute("aria-label"))).toEqual(["Plus : les heures", "Moins : les heures"]);
    j.cloche();
    expect(j.reps[0].dit).toBe("Ça, c'est onze heures. Mets le réveil à une heure.");
    j.fleche("Plus : les heures"); j.fleche("Plus : les heures");
    expect(j.stage.querySelector(".ho-ecran")!.textContent).toBe("01:00");
    j.cloche();
    expect(j.reps[1].juste).toBe(true);
    expect(horloge.success!(it)).toBe("Oui ! Il est une heure.");
    // après la bonne réponse, il ne bouge plus
    j.fleche("Plus : les heures"); j.cloche();
    expect([j.stage.querySelector(".ho-ecran")!.textContent, j.reps.length]).toEqual(["01:00", 2]);
  });
  withDom("au niveau 6 : les heures et les dizaines de minutes ; l'erreur dit ce qui reste à changer", () => {
    const it = impose({ kind: "composer", cible: "14:35", depart: "15:15" }, 6), j = jouer(it);
    j.cloche();
    expect(j.reps[0].dit).toBe("Regarde d'abord les heures : quatorze. Mets le réveil à quatorze heures trente-cinq.");
    j.fleche("Moins : les heures"); j.cloche();
    expect(j.reps[1].dit).toBe("Regarde les minutes : trente-cinq. Mets le réveil à quatorze heures trente-cinq.");
    horloge.hint(it, 4, j.view);
    expect(Array.from(j.stage.querySelectorAll(".es-fleche.glow")).map((f) => f.getAttribute("aria-label"))).toEqual(["Plus : les minutes"]);
    j.fleche("Plus : les minutes"); j.fleche("Plus : les minutes"); j.cloche();
    expect(j.reps[2].juste).toBe(true);
  });
  withDom("au niveau 6, 02:35 n'est pas 14:35 ; la flèche qui brille rapproche de l'heure cherchée", () => {
    const j = jouer(impose({ kind: "composer", cible: "14:35", depart: "02:35" }, 6));
    j.cloche();
    expect(j.reps).toEqual([{ juste: false, dit: "Regarde d'abord les heures : quatorze. Mets le réveil à quatorze heures trente-cinq." }]);
    for (const [depart, brillent] of [["12:55", ["Plus : les heures", "Moins : les minutes"]], ["16:35", ["Moins : les heures"]], ["14:05", ["Plus : les minutes"]]] as const) {
      const it = impose({ kind: "composer", cible: "14:35", depart }, 6), k = jouer(it);
      horloge.hint(it, 4, k.view);
      expect(flechesQuiBrillent(k.stage)).toEqual([...brillent]);
    }
  });
  withDom("la flèche qui brille prend le chemin le plus court : de douze à une heure, de vingt-trois heures à une heure, de cinquante-cinq à cinq", () => {
    for (const [niveau, depart, cible, fleches] of [[3, "12:00", "01:00", ["Plus : les heures"]], [3, "01:00", "12:00", ["Moins : les heures"]], [3, "11:00", "02:00", ["Plus : les heures"]], [6, "00:05", "22:22", ["Moins : les heures", "Plus : les minutes"]], [6, "09:55", "10:05", ["Plus : les heures", "Plus : les minutes"]], [6, "12:05", "09:55", ["Moins : les heures", "Moins : les minutes"]]] as const) {
      const it = impose({ kind: "composer", cible, depart }, niveau), j = jouer(it);
      horloge.hint(it, 4, j.view);
      expect(`${depart} ${cible} ${flechesQuiBrillent(j.stage)}`).toBe(`${depart} ${cible} ${fleches}`);
    }
  });
  withDom("la dernière aide mène jusqu'à la cloche : la flèche s'éteint à l'heure cherchée, au lieu de la faire dépasser", () => {
    const it = impose({ kind: "composer", cible: "09:00", depart: "07:00" }, 3), j = jouer(it);
    expect([1, 2, 3].map((k) => horloge.hint(it, k, j.view))).toEqual(["Mets le réveil à neuf heures. Quand c'est prêt, fais sonner la cloche.", "Devant les deux points, ce sont les heures. Le petit zéro de devant ne se dit pas.", "Avec les flèches, mets le neuf devant les deux points."]);
    expect(horloge.hint(it, 4, j.view)).toBe("Touche la flèche qui brille.");
    j.fleche("Plus : les heures");
    expect(flechesQuiBrillent(j.stage)).toEqual(["Plus : les heures"]);
    j.fleche("Plus : les heures");
    expect([flechesQuiBrillent(j.stage), j.stage.querySelectorAll(".ho-cloche.glow").length, j.dits]).toEqual([[], 1, ["C'est prêt ! Fais sonner la cloche."]]);
    j.cloche();
    expect(j.reps).toEqual([{ juste: true, dit: undefined }]);
    // l'heure est déjà affichée : il ne reste que la cloche
    const v = impose({ kind: "composer", cible: "14:35", depart: "14:35" }, 6), k = jouer(v);
    expect([horloge.hint(v, 2, k.view), k.stage.querySelectorAll(".ho-cloche.glow").length]).toEqual(["C'est prêt ! Fais sonner la cloche.", 1]);
    // le zéro de devant : seulement quand il y en a un (20:20 n'en a pas)
    const lu = (t: string) => { const w = impose({ kind: "chiffres", cible: t }, 6), l = jouer(w); return horloge.hint(w, 2, l.view); };
    expect([lu("08:20"), lu("20:20"), lu("10:05")]).toEqual(["Devant les deux points, ce sont les heures. Le petit zéro de devant ne se dit pas.", "Devant les deux points, ce sont les heures.", "Devant les deux points, ce sont les heures."]);
  });
});

describe("trouver, lire, comparer", () => {
  withDom("trouver : trois horloges ; l'heure touchée est dite, puis la bonne", () => {
    const it = impose({ kind: "trouver", cible: "08:30" }, 4), j = jouer(it), faux = it.choix!.find((t) => t !== "08:30")!;
    expect(it.prompt).toBe("Touche l'horloge qui montre huit heures et demie.");
    j.toucher(`[data-t="${faux}"]`); j.toucher('[data-t="08:30"]');
    expect(j.reps).toEqual([{ juste: false, dit: `Ça, c'est ${T.diteAiguilles(faux)}. Cherche huit heures et demie.` }, { juste: true, dit: undefined }]);
    // les aiguilles de chaque carte sont à la bonne place
    for (const t of it.choix!) expect(Array.from(j.stage.querySelectorAll(`[data-t="${t}"] g[transform^="rotate"]`)).map((g) => Number(/\(([-\d.]+)/.exec(g.getAttribute("transform")!)![1]))).toEqual([T.angles(t).petite, T.angles(t).grande].map((x) => Math.round(x * 10) / 10));
  });
  withDom("trouver, au niveau 2 : l'horloge aux aiguilles échangées s'explique", () => {
    let it: Item, g = 1;
    do it = impose({ kind: "trouver", cible: "04:00" }, 2, g++); while (!it.choix!.includes("12:20") && g < 200);
    const j = jouer(it);
    j.toucher('[data-t="12:20"]');
    expect(j.reps[0].dit).toBe("Ici, c'est la grande aiguille qui est sur le quatre. L'heure, c'est la petite aiguille qui la montre. Cherche quatre heures.");
  });
  withDom("trouver : l'aide dit où chercher, jamais ce que l'enfant a sous le doigt ; aucun nom ne donne la réponse à VoiceOver", () => {
    const it = impose({ kind: "trouver", cible: "04:00" }, 2), j = jouer(it);
    expect([2, 3].map((k) => horloge.hint(it, k, j.view))).toEqual(["Cherche l'horloge où la petite aiguille est sur le quatre.", "Cherche l'horloge où la grande aiguille est tout en haut, sur le douze."]);
    const d = impose({ kind: "trouver", cible: "11:45" }, 5), k = jouer(d);
    expect([2, 3].map((e) => horloge.hint(d, e, k.view))).toEqual(["Cherche l'horloge où la petite aiguille est juste avant le douze.", "Cherche l'horloge où la grande aiguille est sur le neuf."]);
    for (const n of NIVEAUX) for (const x of items(n).slice(0, 80)) {
      if (x.kind === "moment" || x.kind === "aiguille") continue;
      const l = jouer(x), noms = Array.from(l.stage.querySelectorAll(".pickcard, .ho-modele, .es-svg")).map((e) => e.getAttribute("aria-label") ?? "");
      expect(`${x.kind} ${noms.length > 0} ${noms.filter((t) => /\b(heures?|midi|minuit|demie?|quart)\b/.test(t))}`).toBe(`${x.kind} true `);
    }
  });
  withDom("lire : trois bulles qui parlent ; « Dit tout seul » en mode accompagné seulement", () => {
    const it = impose({ kind: "lire", cible: "03:45" }, 5), j = jouer(it);
    expect(Array.from(j.stage.querySelectorAll(".vh-reponse")).map((b) => b.getAttribute("data-say"))).toEqual(it.choix!.map((t) => ph.bulle(t)));
    expect(j.stage.querySelector("[data-adulte]") === null).toBe(true);
    expect(jouer(it, true).stage.querySelector("[data-adulte]") !== null).toBe(true);
    const k = jouer(it), faux = it.choix!.find((t) => t !== "03:45")!;
    k.toucher(`.vh-reponse[data-t="${faux}"]`);
    expect(k.reps[0].dit).toBe(`Ça, c'est ${T.diteAiguilles(faux)}. Cherche encore.`);
  });
  withDom("pareil : du réveil aux horloges, des horloges au réveil ; l'heure à trouver n'est jamais dite avant la troisième aide", () => {
    for (const vers of ["aiguilles", "chiffres"] as const) {
      const it = impose({ kind: "pareil", cible: "10:00", vers }, 3), j = jouer(it), faux = it.choix!.find((t) => t !== "10:00")!;
      expect(j.stage.querySelectorAll(vers === "aiguilles" ? ".ho-un-reveil" : ".ho-un-cadran").length).toBe(1);
      expect(j.stage.querySelectorAll(vers === "aiguilles" ? ".ho-horloges .pickcard" : ".ho-reveils .pickcard").length).toBe(3);
      j.toucher(`[data-t="${faux}"]`);
      expect(j.reps[0].dit).toBe(`Ça, c'est ${T.diteAiguilles(faux)}. Cherche encore.`);
      const aides = [1, 2, 3, 4].map((k) => horloge.hint(it, k, j.view));
      expect([it.prompt, aides[0], aides[1]].some((t) => /dix heures/.test(t))).toBe(false);
      expect(aides[2]).toBe("Il est dix heures.");
      expect(j.stage.querySelector('.glow')!.getAttribute("data-t")).toBe("10:00");
    }
  });
  withDom("agenda, moment, chiffres, réveil, soir : la bonne réponse, et ce que dit une erreur", () => {
    const cas: [Parameters<typeof impose>[0], number, string, RegExp][] = [
      [{ kind: "agenda", cible: "basile" }, 3, "09:00", /^Ça, c'est .+ heures\. Cherche neuf heures\.$/],
      [{ kind: "moment", cible: "sept-soir" }, 3, "diner", /^(Le petit-déjeuner, c'est le matin|L'école, c'est pendant la journée)\. Cherche encore\.$/],
      [{ kind: "chiffres", cible: "14:35" }, 6, "14:35", /^Ça, c'est .+\. Cherche encore\.$/],
      [{ kind: "reveil", cible: "20:20" }, 6, "20:20", /^Ça, c'est .+\. Cherche encore\.$/],
      [{ kind: "soir", cible: "15:00" }, 6, "03:00", /^Ça, c'est .+ heures\. Cherche encore\.$/],
    ];
    for (const [v, n, bonne, erreur] of cas) {
      const it = impose(v, n), j = jouer(it), faux = it.choix!.find((t) => t !== bonne)!;
      j.toucher(`button[data-t="${faux}"]`); j.toucher(`button[data-t="${bonne}"]`);
      expect(`${v.kind} ${erreur.test(j.reps[0].dit!)} ${j.reps[1].juste}`).toBe(`${v.kind} true true`);
      expect(dites(j.reps[0].dit!)).toEqual([]);
    }
    // le ciel va avec l'heure : à minuit, il fait nuit
    const CIELS: Record<string, string> = { "huit-matin": "matin", "dix-matin": "matin", midi: "midi", "quatre-aprem": "apresmidi", "sept-soir": "soir", minuit: "nuit" };
    for (const q of T.HEURES_DE) expect(`${q.id} ${jouer(impose({ kind: "moment", cible: q.id }, 3)).stage.querySelector(".ho-ciel")!.innerHTML.includes(`ciel-${CIELS[q.id]}`)}`).toBe(`${q.id} true`);
    expect(impose({ kind: "soir", cible: "15:00" }, 6).prompt).toBe("Quinze heures, c'est quelle heure de l'après-midi ? Touche la bonne horloge.");
    expect(horloge.success!(impose({ kind: "soir", cible: "20:00" }, 6))).toBe("Oui ! Vingt heures, c'est huit heures du soir.");
    // 20:20 : le réveil montre deux fois le même nombre, dit une fois les heures, une fois les minutes
    expect(horloge.success!(impose({ kind: "reveil", cible: "20:20" }, 6))).toBe("Oui ! Il est vingt heures vingt.");
  });
  withDom("une réponse de moins : jamais la bonne", () => {
    for (const n of NIVEAUX) for (const it of items(n).filter((x) => x.choix).slice(0, 60)) {
      const j = jouer(it), pales = () => Array.from(j.stage.querySelectorAll<HTMLElement>("[data-t]")).filter((c) => c.style.pointerEvents === "none").map((c) => c.dataset.t);
      for (const k of [1, 2, 3]) horloge.hint(it, k, j.view);
      const bonne = it.kind === "agenda" ? T.AGENDA.find((x) => x.id === it.cible)!.heure : it.kind === "moment" ? T.HEURES_DE.find((x) => x.id === it.cible)!.bonne.id : it.kind === "soir" ? T.ecrite(T.numero(T.lue(it.cible).h)) : it.cible;
      expect(`${it.kind} ${pales().length} ${pales().includes(bonne)}`).toBe(`${it.kind} ${it.kind === "reveil" ? 0 : 1} false`);
    }
  });
  withDom("une erreur, puis l'aide : l'enfant entend toujours ce qu'il a touché ; les textes sont tous enregistrés", () => {
    for (const n of NIVEAUX) for (const it of items(n).slice(0, 70)) {
      const j = jouer(it);
      for (let k = 1; k <= 4; k++) { const t = horloge.hint(it, k, j.view); expect(`${it.kind} ${it.cible} ${k} ${t.length > 5} ${dites(t)}`).toBe(`${it.kind} ${it.cible} ${k} true `); }
      expect(`${it.kind} ${it.cible} ${j.stage.querySelectorAll(".glow, .ho-fantome").length > 0}`).toBe(`${it.kind} ${it.cible} true`);
    }
  });
});

test("la fête laisse voir l'horloge que l'enfant vient de mettre à l'heure, et le tour qu'il vient de finir", () => {
  const discretes = NIVEAUX.flatMap((n) => items(n)).filter((it) => horloge.feteDiscrete!(it)).map((it) => it.kind);
  expect([...new Set(discretes)].sort()).toEqual(["composer", "regler", "tour"]);
});
describe("les deux aiguilles, et les tours", () => {
  withDom("toucher la petite, ou la grande : l'autre dit pourquoi ce n'est pas elle", () => {
    const it = impose({ kind: "aiguille", cible: "petite", depart: "09:00" }, 2), j = jouer(it);
    expect(Array.from(j.stage.querySelectorAll(".mc-bouton")).map((b) => b.getAttribute("aria-label")).sort()).toEqual(["La grande aiguille", "La petite aiguille"]);
    j.toucher('[data-z="grande"]'); j.toucher('[data-z="petite"]');
    expect(j.reps).toEqual([{ juste: false, dit: "Ça, c'est la grande aiguille : elle est longue. Cherche la petite." }, { juste: true, dit: undefined }]);
  });
  withDom("un tour entier : la petite avance d'un numéro ; l'aiguille ne recule pas derrière le douze", () => sansBouger(async () => {
    const it = impose({ kind: "tour", cible: "entier", depart: "03:00" }, 2), j = jouer(it), c = (n: number) => point(n, 130, 500);
    j.glisser([c(0), c(11), c(10)]); await attendre();
    expect([j.angle("grande"), j.reps.length]).toEqual([0, 0]);
    expect(j.dits.pop()).toBe("Pose ton doigt sur la grande aiguille, et fais-la tourner comme la flèche.");
    // passé la moitié, ce n'est pas encore fini
    j.glisser([c(0), c(1.5), c(3), c(4.5), c(6), c(8)]); await attendre();
    expect([j.angle("grande"), j.angle("petite"), j.reps.length]).toEqual([240, 110, 0]);
    expect(j.dits.pop()).toBe("Continue, jusqu'au douze.");
    j.glisser([c(8), c(9), c(10.5), c(12)]); await attendre();
    expect([j.angle("grande"), j.angle("petite"), j.reps.length, j.reps[0].juste]).toEqual([360, 120, 1, true]);
    expect(horloge.success!(it)).toBe("Oui ! Un tour entier de la grande aiguille, et une heure est passée. Il est quatre heures.");
  }));
  withDom("une paume posée sur le cadran, immobile : l'autre main fait quand même le tour", () => sansBouger(async () => {
    const j = jouer(impose({ kind: "tour", cible: "quart", depart: "03:00" }, 5)), c = (n: number) => point(n, 130, 500);
    j.evt("pointerdown", c(8)); await attendre(300);
    j.evt("pointerdown", c(0), 2); for (const n of [1, 2, 3]) j.evt("pointermove", c(n), 2); j.evt("pointerup", c(3), 2); await attendre(3);
    expect([j.angle("grande"), j.reps]).toEqual([90, [{ juste: true, dit: undefined }]]);
  }));
  withDom("un demi-tour, un quart de tour : trop loin, on revient ; la flèche avance d'un quart", () => sansBouger(async () => {
    const it = impose({ kind: "tour", cible: "demi", depart: "07:00" }, 4), j = jouer(it), c = (n: number) => point(n, 130, 500);
    j.glisser([c(0), c(2), c(4), c(6), c(8)]); await attendre();
    expect(j.dits.pop()).toBe("Tu as dépassé le six. Reviens un peu.");
    j.glisser([c(8), c(7), c(6.2)]); await attendre();
    expect([j.angle("grande"), j.reps.length]).toEqual([180, 1]);
    expect(horloge.success!(it)).toBe("Oui ! Un demi-tour, c'est une demi-heure. Il est sept heures et demie.");
    // la flèche va jusqu'au but, sans jamais le dépasser ; et elle y ramène l'aiguille allée trop loin
    for (const [cible, debut] of [["quart", 1.2], ["quart", 5], ["demi", 4], ["demi", 9], ["moins", 11.5]] as const) {
      const v = impose({ kind: "tour", cible, depart: "07:00" }, 5), l = jouer(v);
      l.glisser([c(0), c(1), ...Array.from({ length: Math.floor(debut) }, (_, i) => c(i + 1)), c(debut)]); await attendre(3);
      l.dits.length = 0;
      for (let i = 0; i < 4 && !l.reps.length; i++) { l.fleche("Avancer"); await attendre(5); }
      expect(`${cible} ${debut} ${l.angle("grande")} ${l.reps.length} ${l.dits.some((t) => t.startsWith("Tu as dépassé"))}`).toBe(`${cible} ${debut} ${S.TOURS[cible].degres} 1 false`);
    }
    const q = impose({ kind: "tour", cible: "moins", depart: "07:00" }, 5), k = jouer(q);
    for (let i = 0; i < 3; i++) { k.fleche("Avancer"); await attendre(5); }
    expect(k.reps).toEqual([{ juste: true, dit: undefined }]);
    expect(horloge.success!(q)).toBe("Oui ! Encore un quart de tour, et ce sera l'heure pile. Il est huit heures moins le quart.");
    expect(S.TOURS.moins.numero).toBe(9);
  }));
});

describe("les scènes", () => {
  withDom("avant la première question : la petite aiguille parle ; quatre heures différentes, et on y va", () => sansBouger(async () => {
    const dits: string[] = [], c = ctx(3), it = impose({ kind: "lire", cible: "03:00", seule: true }, 1);
    const s = horloge.avant!(it, c, async (t) => { dits.push(t); })!;
    document.body.replaceChildren(s.el);
    expect(s.nom).toBe("decouverte-horloge");
    let finie = false; void s.fin.then(() => { finie = true; });
    const f = Array.from(s.el.querySelectorAll(".es-fleche")).pop()!;
    for (let i = 0; i < 4; i++) { f.dispatchEvent(new MouseEvent("click", { bubbles: true })); await attendre(); }
    expect(dits).toEqual(["Une heure.", "Deux heures.", "Trois heures.", "Quatre heures.", "Bravo ! La petite aiguille montre l'heure."]);
    expect(finie).toBe(true);
    // une fois par partie ; jamais après quatre réponses ; jamais pour une autre compétence
    expect(horloge.avant!(it, c, async () => {})).toBeNull();
    expect(horloge.avant!(it, ctx(4, profil({ skills: { "TEMPS.HEURE": { n: 4 } } })), async () => {})).toBeNull();
    expect(horloge.avant!(impose({ kind: "chiffres", cible: "14:35" }, 6), ctx(5), async () => {})).toBeNull();
  }));
  withDom("à la fin : l'horloge sonne, une étoile par coup, et l'enfant touche le nombre", async () => {
    const dits: string[] = [], s = S.coucou(makeRng(2), 3, async (t) => { dits.push(t); });
    document.body.replaceChildren(s.el);
    expect(s.texte).toBe("Écoute l'horloge de la tour, et compte ses coups. Puis touche le bon nombre.");
    expect(s.el.matches("[data-sans-hote]")).toBe(true); // Nova est dans la tour : pas deux Nova à l'écran
    const nombres = Array.from(s.el.querySelectorAll<HTMLElement>(".ho-coups"));
    expect(nombres.length).toBe(3);
    expect(nombres.map((b) => Number(b.dataset.nombre))).toEqual([...nombres.map((b) => Number(b.dataset.nombre))].sort((a, b) => a - b));
    expect(s.el.querySelectorAll(".ho-etoile").length).toBe(3);
    expect(s.el.querySelectorAll(".ho-etoile.allumee").length).toBe(0); // on ne peut pas compter avant les coups
    let finie = false; void s.fin.then(() => { finie = true; });
    expect(s.el.querySelector(".es-svg")!.getAttribute("aria-label")).toBe("La tour de l'horloge, la nuit"); // l'heure n'est pas soufflée
    const faux = nombres.find((b) => b.dataset.nombre !== "3")!;
    faux.click(); await attendre();
    expect(dits).toEqual(["Écoute encore, et compte avec tes doigts."]);
    nombres.find((b) => b.dataset.nombre === "3")!.click(); await attendre();
    expect(dits[1]).toBe("Oui ! Trois coups : il est trois heures.");
    expect([finie, s.el.querySelectorAll(".ho-etoile.allumee").length]).toEqual([true, 3]);
    // deux erreurs : les étoiles des coups restent allumées, et on les compte
    const dits2: string[] = [], u = S.coucou(makeRng(2), 3, async (x) => { dits2.push(x); });
    document.body.replaceChildren(u.el);
    for (const b of Array.from(u.el.querySelectorAll<HTMLElement>(".ho-coups")).filter((x) => x.dataset.nombre !== "3")) { b.click(); await attendre(3); }
    expect([dits2, u.el.querySelectorAll(".ho-etoile.allumee").length]).toEqual([["Écoute encore, et compte avec tes doigts.", "Une étoile s'est allumée à chaque coup. Compte les étoiles."], 3]);
    // sans l'enfant : la quatrième aide répond d'elle-même
    const t = S.coucou(makeRng(4), 5, async () => {});
    document.body.replaceChildren(t.el);
    let fini2 = false; void t.fin.then(() => { fini2 = true; });
    expect(Array.from(t.el.querySelectorAll(".ho-etoile.allumee")).length).toBe(0);
    expect([1, 2, 3].map((k) => t.indice(k))).toEqual(["Écoute encore, et compte avec tes doigts.", "Une étoile s'est allumée à chaque coup. Compte les étoiles.", "Une étoile s'est allumée à chaque coup. Compte les étoiles."]);
    expect(t.el.querySelector(".ho-coups.glow")!.getAttribute("data-nombre")).toBe("5");
    t.indice(4); await attendre();
    expect(fini2).toBe(true);
  });
  /** Le bruit des coups et la voix de Nova, notés dans un journal ; « parle » : quelqu'un parle en ce moment. */
  async function auMilieuDesVoix(f: (o: { journal: string[]; dire: (t: string) => Promise<void>; parler: (oui: boolean) => void }) => Promise<void>) {
    const { sfx, speech } = await import("../src/services");
    const vrai = sfx.horloge, journal: string[] = [];
    let parle = false;
    const d = Object.getOwnPropertyDescriptor(speech, "parle") ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(speech), "parle");
    sfx.horloge = (() => { journal.push(parle ? "coup par-dessus la voix" : "coup"); }) as never;
    Object.defineProperty(speech, "parle", { get: () => parle, configurable: true });
    try {
      await f({ journal, dire: async (t) => { journal.push(t); parle = true; await attendre(60); parle = false; }, parler: (oui) => { parle = oui; } });
    } finally { sfx.horloge = vrai; if (d) Object.defineProperty(speech, "parle", d); }
  }
  withDom("les coups se comptent : jamais par-dessus une voix, et une erreur les arrête avant de recommencer", () => auMilieuDesVoix(async ({ journal, dire, parler }) => {
    const s = S.coucou(makeRng(2), 3, dire, { coup: 20, attente: 90 });
    const ecran = document.createElement("div"), fenetre = document.createElement("div");
    ecran.className = "screen"; fenetre.className = "overlay"; ecran.append(s.el); document.body.replaceChildren(ecran);
    parler(true); await attendre(1500); // la consigne, plus longue que l'attente du début
    expect(journal).toEqual([]);
    ecran.append(fenetre); parler(false); await attendre(620); // « Revenir à la carte ? » : elle se tait aussi
    expect(journal).toEqual([]);
    fenetre.remove(); await attendre(620);
    expect(journal[0]).toBe("coup");
    // une erreur au milieu des coups : ils se taisent, Nova parle, puis trois coups, du premier
    journal.length = 0;
    Array.from(s.el.querySelectorAll<HTMLElement>(".ho-coups")).find((b) => b.dataset.nombre !== "3")!.click();
    expect(s.el.querySelectorAll(".ho-etoile.allumee").length).toBe(0);
    await attendre(800);
    expect(journal).toEqual(["Écoute encore, et compte avec tes doigts.", "coup", "coup", "coup"]);
    // l'iPad tourne : les étoiles restent allumées
    expect(s.el.querySelectorAll(".ho-etoile.allumee").length).toBe(3);
    tourner(834, 1194); expect(s.el.querySelectorAll(".ho-etoile.allumee").length).toBe(3); tourner(1194, 834);
    // l'enfant ne fait rien : encore les coups, puis les étoiles et le bon nombre qui brille, puis la fin
    let finie = false; void s.fin.then(() => { finie = true; });
    journal.length = 0;
    for (let i = 0; i < 100 && !finie; i++) await attendre(20);
    expect([finie, journal]).toEqual([true, ["coup", "coup", "coup", "Une étoile s'est allumée à chaque coup. Compte les étoiles.", "Oui ! Trois coups : il est trois heures."]]);
    expect(s.el.querySelector(".ho-coups.glow") === null).toBe(true);
  }));
  withDom("deux erreurs coup sur coup : les étoiles qu'on demande de compter restent allumées", () => auMilieuDesVoix(async ({ journal, parler }) => {
    // la deuxième phrase coupe la première, comme dans l'appli
    let couper: () => void = () => {};
    const dire = (t: string) => { couper(); journal.push(t); parler(true); return new Promise<void>((r) => { const fin = () => { clearTimeout(m); r(); }, m = setTimeout(() => { parler(false); r(); }, 400); couper = fin; }); };
    const s = S.coucou(makeRng(2), 3, dire, { coup: 20, attente: 5000 });
    document.body.replaceChildren(s.el);
    for (const b of Array.from(s.el.querySelectorAll<HTMLElement>(".ho-coups")).filter((x) => x.dataset.nombre !== "3")) { b.click(); await attendre(30); }
    for (const ms of [20, 300, 700]) { await attendre(ms); expect(`${ms} ${s.el.querySelectorAll(".ho-etoile.allumee").length}`).toBe(`${ms} 3`); }
    expect(journal).toEqual(["Écoute encore, et compte avec tes doigts.", "Une étoile s'est allumée à chaque coup. Compte les étoiles."]);
  }));
  withDom("quelqu'un parle après le deuxième coup : l'horloge se tait, puis recommence du premier", () => auMilieuDesVoix(async ({ journal, dire, parler }) => {
    const s = S.coucou(makeRng(2), 3, dire, { coup: 100, attente: 5000 }), allumees = () => s.el.querySelectorAll(".ho-etoile.allumee").length, jusque = async (n: number) => { for (let i = 0; i < 400 && journal.length < n; i++) await attendre(5); };
    document.body.replaceChildren(s.el);
    await jusque(2);
    parler(true); await attendre(200); expect([journal.length, allumees()]).toEqual([2, 0]);
    parler(false); await jusque(3); expect(allumees()).toBe(1);
    await jusque(5); await attendre(150); expect([journal.length, allumees()]).toEqual([5, 3]);
  }));
  withDom("la découverte : le bouton passe à la suite quand l'enfant veut", async () => {
    const s = S.decouverte(async () => {});
    document.body.replaceChildren(s.el);
    let finie = false; void s.fin.then(() => { finie = true; });
    s.el.querySelector<HTMLElement>(".es-suite")!.click(); await attendre(3);
    expect(finie).toBe(true);
  });
  withDom("les coups : de deux à cinq au début, jusqu'à huit ensuite ; chaque réponse est enregistrée", () => {
    const coups = (p?: never) => Array.from({ length: 80 }, (_, g) => horloge.cloture!(ctx(g + 1, p), async () => {})!.el.querySelectorAll(".ho-etoile").length);
    const debut = coups(), ensuite = coups(profil({ stairs: { horloge: { level: 4, up: 0, down: 0 } } }));
    expect([Math.min(...debut), Math.max(...debut), Math.min(...ensuite), Math.max(...ensuite)]).toEqual([2, 5, 2, 8]);
    for (let n = 2; n <= 8; n++) expect(dites(S.COUCOU.oui(n))).toEqual([]);
    for (const t of [S.COUCOU.texte, S.COUCOU.encore, S.COUCOU.cherche, S.DECOUVERTE.texte, S.DECOUVERTE.encore, S.DECOUVERTE.fin]) expect(dites(t)).toEqual([]);
  });
});

describe("sur l'île", () => {
  withDom("la grande horloge de la tour montre l'heure qu'il est, et elle avance", async () => {
    const { aiguillesDeLile } = await import("../src/screens/ile");
    const angles = (svg: Element) => ["petite", "grande"].map((q) => svg.querySelector(`.${q}`)!.getAttribute("transform"));
    try {
      setSystemTime(new Date(2026, 11, 23, 15, 30));
      const svg = aiguillesDeLile([100, 100, 40], 15);
      document.body.replaceChildren(svg);
      expect(angles(svg)).toEqual(["rotate(105)", "rotate(180)"]);
      setSystemTime(new Date(2026, 11, 23, 15, 45));
      await attendre(60);
      expect(angles(svg)).toEqual(["rotate(112.5)", "rotate(270)"]);
      // l'écran est parti : elle s'arrête
      document.body.replaceChildren(); await attendre(40);
      setSystemTime(new Date(2026, 11, 23, 18, 0)); await attendre(40);
      expect(angles(svg)).toEqual(["rotate(112.5)", "rotate(270)"]);
    } finally { setSystemTime(); }
  });
});

describe("les images", () => {
  test("tous les dessins existent, et chaque gommette aussi", () => {
    for (const x of ["cadran", "petite", "grande", "pivot", "reveil", "cloche", "mur", "tour", "tour-dedans", "nova-coucou", "ciel-matin", "ciel-midi", "ciel-apresmidi", "ciel-soir", "ciel-nuit"]) expect(`${x} ${!!ELEMENTS[`temps/${x}`]}`).toBe(`${x} true`);
    for (const q of T.HEURES_DE) for (const c of [q.bonne, ...q.leurres]) expect(`${c.id} ${!!imageImagier(c.image)}`).toBe(`${c.id} true`);
    for (const r of ["pile", "demie", "quart", "reveil", "minutes"]) expect(horlogeStickerSVG(r)).toContain("temps/");
    expect(horlogeStickerSVG("minutes")).toContain("35");
  });
  test("la petite aiguille est plus courte que la grande, et aucune ne cache un numéro", () => {
    const [p, g] = ["petite", "grande"].map((x) => ELEMENTS[`temps/${x}`]!);
    // dans leur cadre : le bout de l'aiguille, et le pivot (40, 130) ou (30, 200)
    const longueur = (im: typeof p, pivot: number) => pivot - im.boite[1];
    expect(longueur(p, 130)).toBeLessThan(longueur(g, 200) * 0.7);
    expect(longueur(g, 200)).toBeLessThan(203 - 31); // les numéros sont à 203 du milieu, et hauts de 44
    expect(p.boite[2]).toBeGreaterThan(g.boite[2] * 1.5);
  });
});
