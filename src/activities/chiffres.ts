// Île des Nombres — « Les chiffres de Basile » (livraison 6, lot 1) : tracer les chiffres au doigt, relier un chiffre
// à une quantité, puis compter une collection et écrire son nombre sans modèle. Le zéro au niveau 5 (« il n'y a plus
// rien »), les nombres de 10 à 20 au niveau 6 (un sac de dix et des fruits).
// Le sens des traits est montré, jamais compté (D26) ; le 1 avec son petit trait, le 7 sans barre (D27). Les fruits
// et le sac de dix sont ceux du marché de Basile.
import { nombreDeChoix } from "../parcours";
import type { ActivityModule, Item, View } from "../host";
import type { Guide } from "../screens/planche";
import { PlancheTrace } from "../screens/planche";
import { sfx } from "../services";
import { glyphe, nombreATracer, verifierChiffre, type Glyphe } from "../traces";
import { ELEMENTS } from "../illustrations";
import { urlImage } from "../images";
import { glow, h, icon } from "../ui";
import { FRUITS, IMG, sacHTML, type Fruit } from "./marche";
import { PHRASES_TRACE, phrasesTrace, quitterAuDepart, seanceDe, svgModele, tracer, zoneTrace } from "./trace_commun";

type Kind = "tracer" | "relier" | "ecrire";
export interface ChiffresItem extends Item {
  kind: Kind;
  n: number;
  fruit: string;
  /** relier : les quantités proposées */
  choix?: number[];
  /** tracer : le guide (fort la première fois, léger en révision) et la démonstration du début */
  guide?: Guide;
  demo?: boolean;
}

export const MOTS_NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"];
const FRUIT: Record<string, Fruit> = Object.fromEntries(FRUITS.map((f) => [f.id, f]));
const fruitDe = (it: { fruit?: string }) => FRUIT[it.fruit ?? ""] ?? FRUITS[0];
const choisirFruit = (vus?: Record<string, number>) => [...FRUITS].sort((a, b) => (vus?.[a.id] ?? 0) - (vus?.[b.id] ?? 0))[0];
/** « une poire », « trois poires » (les fruits du marché sont tous féminins) */
const quantite = (n: number, f: Fruit) => (n === 1 ? `une ${f.un}` : `${MOTS_NOMBRES[n]} ${f.des}`);
const chiffreOuNombre = (n: number) => (n >= 10 ? "le nombre" : "le chiffre");
// Les chiffres nouveaux de chaque niveau (1 : de 1 à 3, 2 : jusqu'à 6, 3 : jusqu'à 9).
const NOUVEAUX: Record<number, number[]> = { 1: [1, 2, 3], 2: [4, 5, 6], 3: [7, 8, 9] };

// Les phrases de l'activité (toutes ont leur enregistrement : voiceLines, plus bas).
export const PHRASES_CHIFFRES = {
  vide: "Écris le nombre bien grand avec ton doigt, puis touche la coche.",
  illisible: "Je n'arrive pas bien à lire ton chiffre. Écris-le encore, bien grand.",
  recompte: (f: Fruit) => `Compte encore les ${f.des}, une par une, puis écris le nombre.`,
  plusRien: (f: Fruit) => `Regarde bien dans le panier : il n'y a plus de ${f.un}.`,
};

function consigne(it: { kind: Kind; n: number }, f: Fruit): string {
  if (it.kind === "tracer") return `Trace ${chiffreOuNombre(it.n)} ${MOTS_NOMBRES[it.n]} avec ton doigt.`;
  if (it.kind === "relier") return `Regarde ${it.n >= 10 ? "le nombre" : "le chiffre"} de Basile. Touche le panier où il y a autant de ${f.des}.`;
  if (it.n === 0) return `Basile a vendu toutes ses ${f.des}. Combien en reste-t-il ? Écris le nombre, puis touche la coche.`;
  return `Compte les ${f.des}. Écris combien il y en a, puis touche la coche.`;
}

const base = (level: number, f: Fruit) => ({ level, fruit: f.id, form: "manipulation" as const, guess: 0 });
function tracerItem(n: number, level: number, f: Fruit, guide: Guide, demo: boolean): ChiffresItem {
  const difficulte = n >= 10 ? 0.5 : n === 0 ? 0 : [-0.9, -0.6, -0.3][Math.min(2, Math.ceil(n / 3) - 1)];
  return { ...base(level, f), kind: "tracer", n, guide, demo, skill: "NUM.CHIFFRE.TRACER", difficulty: guide === "fort" ? difficulte : difficulte + 0.2, prompt: consigne({ kind: "tracer", n }, f) };
}
function relierItem(n: number, level: number, f: Fruit, r: { next(): number; shuffle<T>(a: readonly T[]): T[] }, nc = 3): ChiffresItem {
  let autres: number[];
  if (n >= 10) {
    // un sac et ses fruits : les pièges sont les fruits sans le sac, et un de plus ou de moins
    const u = n % 10;
    autres = [u === 0 ? 1 : u, n === 20 ? 19 : n + 1, n - 1].filter((x) => x !== n && x >= 0 && x <= 20);
  } else {
    const max = level <= 3 ? level * 3 : 9, min = level >= 5 ? 0 : 1;
    autres = [n - 1, n + 1, n + 2, n - 2].filter((x) => x >= min && x <= max && x !== n);
  }
  const choix = r.shuffle([n, ...r.shuffle(Array.from(new Set(autres))).slice(0, nc - 1)]);
  const difficulte = n >= 10 ? 0.8 : n === 0 ? 0.3 : [-0.7, -0.4, -0.1][Math.min(2, Math.ceil(n / 3) - 1)];
  return { ...base(level, f), kind: "relier", n, choix, form: "symbole", guess: 1 / choix.length, skill: "NUM.CHIFFRE.QUANTITE", difficulty: difficulte, prompt: consigne({ kind: "relier", n }, f) };
}
function ecrireItem(n: number, level: number, f: Fruit): ChiffresItem {
  return { ...base(level, f), kind: "ecrire", n, skill: "NUM.CHIFFRE.ECRIRE", difficulty: n === 0 ? 0.9 : 0.4 + n * 0.04, prompt: consigne({ kind: "ecrire", n }, f) };
}

// ---------- Ce que voit l'enfant ----------
const dessin = (nom: string) => urlImage(`illustrations/${ELEMENTS[nom].fichier}`);
const pc = (x: number) => `${Math.round(x * 10000) / 100}%`;
// Où poser les fruits dans la corbeille ronde du marché (fractions de l'image) : un rangement par quantité, lisible
// d'un coup d'œil jusqu'à 4 (comme sur un dé), puis en lignes.
const RANGEMENTS: Record<number, [number, number][]> = {
  0: [], 1: [[50, 50]], 2: [[30, 50], [70, 50]], 3: [[50, 26], [28, 72], [72, 72]], 4: [[30, 28], [70, 28], [30, 72], [70, 72]],
  5: [[26, 24], [74, 24], [50, 50], [26, 76], [74, 76]], 6: [[24, 30], [50, 30], [76, 30], [24, 70], [50, 70], [76, 70]],
  7: [[24, 22], [50, 22], [76, 22], [37, 50], [63, 50], [37, 78], [63, 78]],
  8: [[24, 22], [50, 22], [76, 22], [37, 50], [63, 50], [24, 78], [50, 78], [76, 78]],
  9: [[24, 22], [50, 22], [76, 22], [24, 50], [50, 50], [76, 50], [24, 78], [50, 78], [76, 78]],
};
function fruitEl(f: Fruit, taille: string) {
  return h("span", { class: "pomme", "data-fruit": f.id, style: `display:block;width:${taille};height:${taille}`, html: IMG[f.id] });
}
/** La corbeille du marché avec ses fruits ; à partir de 10, un sac de dix à gauche et les autres fruits à droite. */
export function corbeille(n: number, f: Fruit, cls = ""): HTMLElement {
  const e = ELEMENTS["activites/corbeille"];
  const [cx, cy] = e.points?.centre ?? [0.5, 0.41];
  const dx = 0.3, dy = 0.33; // l'ellipse du fond, en fractions de l'image
  const el = h("div", { class: `ch-corbeille ${cls}`.trim(), style: `background-image:url("${dessin("activites/corbeille")}")` });
  const u = n >= 10 ? n % 10 : n;
  // avec le sac : les fruits, plus petits, en lignes de trois dans la moitié droite (on les compte d'un coup d'œil)
  const taille = n >= 10 ? 11 : u <= 4 ? 22 : u <= 6 ? 17 : 15;
  let places: [number, number][];
  if (n >= 10) {
    for (let s = 0; s < Math.floor(n / 10); s++) el.appendChild(h("span", { class: "ch-sac", style: `left:${pc(0.14 + s * 0.1)};top:${pc(cy - 0.24)}`, html: sacHTML() }));
    const lignes = Math.ceil(u / 3);
    places = Array.from({ length: u }, (_, i) => [0.53 + ((i % 3) + 0.5) * 0.113, cy + (Math.floor(i / 3) - (lignes - 1) / 2) * 0.17] as [number, number]);
  } else {
    places = (RANGEMENTS[u] ?? []).map(([x, y]) => [cx - dx + (x / 100) * 2 * dx, cy - dy + (y / 100) * 2 * dy] as [number, number]);
  }
  for (const [fx, fy] of places) {
    const a = fruitEl(f, `${taille}%`);
    a.style.position = "absolute";
    a.style.left = `calc(${pc(fx)} - ${taille / 2}%)`;
    a.style.top = `calc(${pc(fy)} - ${(taille / 2) * (383 / 341.5)}%)`;
    el.appendChild(a);
  }
  return el;
}
/** Le chiffre (ou le nombre) écrit à la craie sur l'ardoise de Basile. */
function ardoise(n: number): HTMLElement {
  const g = nombreATracer(n)!;
  const c = g.cadre;
  const svg = svgModele(g, { couleur: "#FFFDF4", trait: 9, cadre: c ? `${c.x + 6} 4 ${c.l - 12} 92` : "4 4 92 92" });
  return h("div", { class: `ch-ardoise${n >= 10 ? " ch-deux" : ""}`, style: `background-image:url("${dessin("activites/ardoise")}")`, role: "img", "aria-label": `${n >= 10 ? "Le nombre" : "Le chiffre"} ${n}` },
    h("span", { class: "ch-chiffre", html: svg }));
}

function rendreRelier(item: ChiffresItem, view: View, f: Fruit) {
  view.stage.appendChild(ardoise(item.n));
  const row = h("div", { class: `choices ch-choix${item.n >= 10 ? " ch-dizaine" : ""}` });
  for (const c of item.choix!) {
    const b = h("button", { type: "button", class: "card ch-panier", "data-n": c, "aria-label": c === 0 ? "Le panier vide" : `Le panier de ${c} ${c > 1 ? f.des : f.un}` }, corbeille(c, f));
    b.addEventListener("click", () => view.answer(c === item.n, b, c !== item.n ? retryRelier(item, c, f) : undefined));
    row.appendChild(b);
  }
  view.stage.appendChild(row);
}
function retryRelier(item: ChiffresItem, c: number, f: Fruit): string {
  if (item.n >= 10 && c < 10) return `Il manque le sac de dix. Regarde bien le nombre de Basile.`;
  return c > item.n ? `Il y a trop de ${f.des} dans ce panier. Regarde bien le chiffre de Basile.` : `Il n'y a pas assez de ${f.des} dans ce panier. Regarde bien le chiffre de Basile.`;
}

// Écrire sans modèle : la planche ne note rien pendant que l'enfant écrit ; la coche lit le chiffre.
/** Ce que dit Basile quand il montre le chiffre à écrire (l'aide 3, ou une écriture deux fois illisible). */
const montrerChiffre = (item: ChiffresItem, f: Fruit) => (item.n === 0 ? "Quand il n'y a plus rien, on écrit zéro. Regarde : voici le zéro." : `Il y a ${quantite(item.n, f)}. Regarde : voici le chiffre ${MOTS_NOMBRES[item.n]}.`);
const ECRITS = new WeakMap<HTMLElement, { planche: PlancheTrace; zone: HTMLElement; aide: HTMLElement; boutons: HTMLElement[] }>();
function rendreEcrire(item: ChiffresItem, view: View, f: Fruit) {
  const zone = zoneTrace();
  const planche = new PlancheTrace({ label: "La planche, pour écrire le nombre avec le doigt" });
  planche.libre = true;
  planche.montrer(glyphe(String(item.n))!, "aucun");
  planche.actif = true;
  zone.appendChild(planche.el);
  quitterAuDepart(view, planche);
  const aide = h("div", { class: "ch-modele", "aria-hidden": "true" });
  const efface = h("button", { type: "button", class: "round", "aria-label": "Effacer mon dernier trait", html: icon("undo", "#273043", 2.6) });
  efface.addEventListener("click", () => { sfx.tap(); planche.retirerDernier(); });
  let illisibles = 0;
  const coche = h("button", { type: "button", class: "round ok", "aria-label": "J'ai fini", html: icon("check", "#fff", 3) });
  coche.addEventListener("click", () => {
    if (!planche.libre) return; // l'aide 4 : la planche guide le geste, la coche ne sert plus
    const v = verifierChiffre(planche.encre.map((t) => t.pts), String(item.n));
    if (v === "vide") { sfx.soft(); void view.say(PHRASES_CHIFFRES.vide); return; }
    if (v === "juste") { planche.desactiver(); view.answer(true, planche.el); return; }
    planche.effacer(); planche.actif = true;
    if (v === "illisible") {
      // la lecture n'est pas sûre : pas d'erreur comptée. La deuxième fois, Plume donne l'aide qui montre le chiffre en
      // petit ; la troisième, celle où Basile le trace (l'hôte les compte comme des aides)
      sfx.soft();
      illisibles++;
      if (illisibles === 1) void view.say(PHRASES_CHIFFRES.illisible);
      else if (view.aide) view.aide(illisibles === 2 ? 3 : 4);
      else { aide.innerHTML = svgModele(glyphe(String(item.n))!, { trait: 9 }); void view.say(montrerChiffre(item, f)); }
      return;
    }
    illisibles = 0;
    view.answer(false, coche, item.n === 0 ? PHRASES_CHIFFRES.plusRien(f) : PHRASES_CHIFFRES.recompte(f));
  });
  const outils = h("div", { class: "ch-outils" }, aide, efface, coche);
  view.stage.appendChild(h("div", { class: "ch-ecrire" }, corbeille(item.n, f, "grande"), zone, outils));
  ECRITS.set(view.stage, { planche, zone, aide, boutons: [efface, coche] });
}

export const chiffres: ActivityModule<ChiffresItem> = {
  id: "chiffres", title: "Les chiffres de Basile", domain: "nombres", island: "nombres", host: "basile",
  maxLevel: 6, items: 5,
  skills: ["NUM.CHIFFRE.TRACER", "NUM.CHIFFRE.QUANTITE", "NUM.CHIFFRE.ECRIRE"],
  card: `<span style="display:block;width:1.1em;height:1.1em">${svgModele(nombreATracer(12)!, { trait: 10, cadre: "4 4 106 92" })}</span>`,
  pitch: "Les chiffres de Basile, pour apprendre à écrire les chiffres.",
  startLevel: () => 1,
  identity: (it) => `${it.kind}:${it.n}`,
  objets: (it) => [it.fruit],

  generate(level, ctx) {
    const r = ctx.rng;
    const f = choisirFruit(ctx.objets);
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.chiffres = [{ kind: "ecrire", n: 4 }]).
    const voulu = (globalThis as { __archipelTest?: { chiffres?: { kind: Kind; n: number }[] } }).__archipelTest?.chiffres?.shift();
    if (voulu) return voulu.kind === "tracer" ? tracerItem(voulu.n, level, f, "fort", true) : voulu.kind === "relier" ? relierItem(voulu.n, Math.max(level, voulu.n === 0 ? 5 : 3), f, r) : ecrireItem(voulu.n, level, f);
    if (level <= 3) {
      // les chiffres du niveau d'abord (deux fois sur trois), puis ceux d'avant ; tracer, puis relier
      const n = r.next() < 0.65 ? r.pick(NOUVEAUX[level]) : r.int(1, level * 3);
      const neuf = NOUVEAUX[level].includes(n);
      return r.next() < 0.6 ? tracerItem(n, level, f, neuf ? "fort" : "leger", neuf) : relierItem(n, level, f, r, nombreDeChoix(ctx.profile, "NUM.CHIFFRE.QUANTITE", 3));
    }
    if (level === 4) {
      const n = r.int(1, 9);
      const x = r.next();
      return x < 0.6 ? ecrireItem(n, level, f) : x < 0.8 ? relierItem(n, level, f, r) : tracerItem(n, level, f, "leger", false);
    }
    if (level === 5) {
      // le zéro une fois sur deux ; sinon, écrire de 1 à 9
      if (r.next() < 0.5) {
        const x = r.next();
        return x < 0.35 ? tracerItem(0, level, f, "fort", true) : x < 0.7 ? relierItem(0, level, f, r) : ecrireItem(0, level, f);
      }
      const n = r.int(1, 9);
      return r.next() < 0.7 ? ecrireItem(n, level, f) : relierItem(n, level, f, r);
    }
    const n = r.int(10, 20);
    return r.next() < 0.55 ? tracerItem(n, level, f, "fort", true) : relierItem(n, level, f, r);
  },

  render(item, view) {
    const f = fruitDe(item);
    if (item.kind === "relier") return rendreRelier(item, view, f);
    if (item.kind === "ecrire") return rendreEcrire(item, view, f);
    const g = nombreATracer(item.n)!;
    const zone = zoneTrace();
    if (g.cadre) { zone.classList.add("tr-mot"); zone.style.setProperty("--forme", String(g.cadre.l / g.cadre.h)); }
    view.stage.appendChild(zone);
    tracer(view, zone, g, { hote: "Basile", guide: item.guide ?? "fort", demo: !!item.demo, label: `${chiffreOuNombre(item.n)} ${item.n}, à tracer avec le doigt` });
  },

  hint(item, step, view) {
    const f = fruitDe(item);
    if (item.kind === "tracer") return seanceDe(view.stage)?.aide(step) ?? item.prompt;
    if (item.kind === "relier") {
      if (step === 1) return item.prompt;
      const cartes = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-n]"));
      if (step === 2) {
        if (item.n === 0) return "Zéro, c'est quand il n'y a rien. Cherche le panier vide.";
        if (item.n >= 10) return item.n % 10 ? `${MOTS_NOMBRES[item.n]}, c'est un sac de dix et ${quantite(item.n % 10, f)}.` : "Dix, c'est un sac de dix, et rien de plus.";
        return `C'est le chiffre ${MOTS_NOMBRES[item.n]}. Cherche le panier où il y a ${quantite(item.n, f)}.`;
      }
      if (step === 3) {
        const faux = cartes.find((c) => Number(c.dataset.n) !== item.n && c.style.opacity !== "0.25");
        if (faux) { faux.style.opacity = "0.25"; faux.style.pointerEvents = "none"; }
        return "Ce n'est pas celui-là. Regarde les paniers qui restent.";
      }
      const bon = cartes.find((c) => Number(c.dataset.n) === item.n);
      if (bon) glow(bon);
      return "C'est le panier qui brille.";
    }
    // écrire : compter, voir le chiffre, puis le tracer avec Basile
    const e = ECRITS.get(view.stage);
    if (step === 1) return item.prompt;
    if (step === 2) {
      const c = view.stage.querySelector<HTMLElement>(".ch-corbeille");
      if (c) glow(c);
      return item.n === 0 ? PHRASES_CHIFFRES.plusRien(f) : `Compte les ${f.des} avec ton doigt, une par une.`;
    }
    if (step === 3) {
      if (e) e.aide.innerHTML = svgModele(glyphe(String(item.n))!, { trait: 9 });
      return montrerChiffre(item, f);
    }
    const s = seanceDe(view.stage);
    if (s) return s.aide(4);
    if (e) {
      // la planche montre le chiffre : Basile le trace, et l'enfant suit son crayon (la réussite vient du tracé : la
      // gomme et la coche s'effacent, à leur place)
      e.planche.el.remove();
      e.planche.libre = false;
      for (const b of e.boutons) { b.style.visibility = "hidden"; b.setAttribute("aria-hidden", "true"); b.tabIndex = -1; }
      tracer(view, e.zone, glyphe(String(item.n))!, { hote: "Basile", guide: "fort", demo: true, label: `Le chiffre ${item.n}, à tracer avec le doigt` });
    }
    return PHRASES_TRACE.aide4("Basile");
  },

  success(item) {
    const f = fruitDe(item);
    if (item.kind === "tracer") return `Bravo, tu as tracé ${chiffreOuNombre(item.n)} ${MOTS_NOMBRES[item.n]} !`;
    if (item.kind === "relier") {
      if (item.n === 0) return "Oui, zéro : il n'y a rien dans ce panier !";
      if (item.n >= 10) return item.n % 10 ? `Oui ! Un sac de dix et ${MOTS_NOMBRES[item.n % 10]}, ça fait ${MOTS_NOMBRES[item.n]}.` : "Oui ! Un sac de dix, ça fait dix.";
      return `Oui, ${quantite(item.n, f)} !`;
    }
    return item.n === 0 ? "Oui, zéro : il n'en reste plus !" : `Oui, il y a ${quantite(item.n, f)} !`;
  },

  sticker(summary) {
    const last = summary.last as ChiffresItem | null;
    const ref = String(last ? (last.n >= 10 ? last.n % 10 || 1 : last.n) : 3);
    const reason = last?.kind === "ecrire" ? "Celle-ci, c'est parce que tu as compté, puis écrit les nombres tout seul."
      : last?.kind === "relier" ? "Celle-ci, c'est pour avoir relié les chiffres et les fruits."
        : "Celle-ci, c'est pour les beaux chiffres que tu as tracés.";
    return { kind: "chiffre", ref, reason, svg: chiffreStickerSVG(ref) };
  },

  tip(item) {
    if (item.kind === "tracer") return item.n >= 10 ? "un sac de dix et quelques fruits : refaites-le avec des pâtes, dix dans un sachet, et les autres à côté." : "tracez le chiffre ensemble en grand dans l'air, puis dans son dos avec le doigt : le geste se retient mieux.";
    if (item.kind === "relier") return item.n === 0 ? "jouez à « il n'y en a plus » : enlevez les objets un par un jusqu'à zéro." : "montrez-lui des chiffres autour de vous (ascenseur, maisons, horloge) et demandez-lui d'en montrer autant avec ses doigts.";
    return "s'il hésite, laissez-le compter à voix haute en touchant chaque fruit, puis demandez-lui : « Comment on écrit ce nombre ? »";
  },
};

/** La gommette : le chiffre, tracé à l'encre sur une pastille bleue. */
export function chiffreStickerSVG(ref?: string): string {
  const g = glyphe(ref && /^\d$/.test(ref) ? ref : "3")!;
  const corps = g.prims.map((p) => (p.t === "path" ? `<path d="${p.d}"/>` : "")).join("");
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="27" fill="#DCE9FB"/><g transform="translate(15 15) scale(.4)" fill="none" stroke="#273043" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${corps}</g></svg>`;
}

// Toutes les phrases que l'activité peut dire, pour chaque fruit et chaque nombre (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string | null | undefined) => { if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `chiffres:${fam}`, text }); } };
  const vue = { stage: { querySelector: () => null, querySelectorAll: () => [] } } as unknown as View;
  const r = { next: () => 0.5, shuffle: <T>(a: readonly T[]) => [...a] };
  for (const f of FRUITS) {
    const items: ChiffresItem[] = [];
    for (let n = 0; n <= 20; n++) {
      items.push(tracerItem(n, 1, f, "fort", false));
      items.push(relierItem(n, n === 0 ? 5 : 3, f, r));
      if (n <= 9) items.push(ecrireItem(n, 4, f));
    }
    for (const it of items) {
      add("consigne", it.prompt);
      add("reussite", chiffres.success!(it));
      if (it.kind !== "tracer") for (const s of [2, 3]) add("indice", chiffres.hint(it, s, vue));
      if (it.kind === "relier") for (let c = 0; c <= 20; c++) if (c !== it.n) add("erreur", retryRelier(it, c, f));
    }
    add("erreur", PHRASES_CHIFFRES.recompte(f)); add("erreur", PHRASES_CHIFFRES.plusRien(f));
  }
  add("relier", "C'est le panier qui brille.");
  add("erreur", PHRASES_CHIFFRES.vide); add("erreur", PHRASES_CHIFFRES.illisible);
  for (const t of phrasesTrace("Basile")) add("trace", t);
  return out;
}

export const CHIFFRES_CSS = `
.ch-ardoise{position:relative;flex:none;display:flex;align-items:center;justify-content:center;width:max(170px,calc(var(--u) * 290));aspect-ratio:220/144.5;background:center/100% 100% no-repeat}
.ch-ardoise .ch-chiffre{display:block;width:46%;height:74%}
.ch-ardoise.ch-deux .ch-chiffre{width:64%}
.ch-choix .ch-panier{width:max(124px,calc(var(--u) * 200));height:auto;padding:max(6px,calc(var(--u) * 10))}
.ch-choix.ch-dizaine .ch-panier{width:max(140px,calc(var(--u) * 236))}
.ch-corbeille{position:relative;display:block;width:100%;aspect-ratio:383/341.5;background:center/100% 100% no-repeat;pointer-events:none}
.ch-corbeille.grande{flex:none;width:min(40%,max(200px,calc(var(--u) * 340)))}
.ch-sac{position:absolute;display:block;width:30%;height:42%}
.ch-sac .sac10{--sac:max(34px,calc(var(--u) * 56))}
.ch-ecrire{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(10px,calc(var(--u) * 20))}
.ch-ecrire .tr-zone{align-self:stretch;flex:1 1 0;min-width:0}
.ch-outils{flex:none;display:flex;flex-direction:column;align-items:center;gap:max(10px,calc(var(--u) * 18))}
.ch-modele{width:max(56px,calc(var(--u) * 84));aspect-ratio:1;border-radius:max(10px,calc(var(--u) * 16))}
.ch-modele:not(:empty){background:#fff;border:max(2px,calc(var(--u) * 3)) solid var(--line);padding:4%}
@media (orientation:portrait){
  .ch-ecrire{flex-direction:column}
  .ch-ecrire .tr-zone{align-self:stretch;width:100%;flex:1 1 0;min-height:0}
  .ch-corbeille.grande{width:min(46%,max(170px,calc(var(--u) * 260)))}
  .ch-outils{flex-direction:row}
}
`;
