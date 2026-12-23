// « Mon corps » (livraison 6, lot 3) : les dessins qu'on touche, le pantin articulé et l'intérieur du corps. Un dessin est
// un SVG au repère de l'atelier (scripts/illustration/corps.py) : ses images, puis un bouton par morceau à toucher. Le
// contour de chaque partie vient du dessin lui-même (relevé au moment du rendu) ; quand le doigt se pose, on cherche la
// partie voulue (zoneTouchee, src/zones.ts) : celle qu'on demande si le doigt est juste à côté, sinon celle qui est dessous.
import { activable, mouvementReduit } from "../design/marionnette";
import { image, srcDe } from "../design/dessins";
import { AUTRES, FIGURES, nommee, type FigureId } from "../corps";
import { cheminDe, coeur, morceaux, rond, zoneTouchee, type Pt, type Zone } from "../zones";
import type { Rng } from "../core";
import type { ScenePartie } from "../host";
import { imageImagier } from "../imagier";
import { urlImage } from "../images";
import { sfx } from "../services";
import { h, icon } from "../ui";

const r1 = (n: number) => Math.round(n * 10) / 10;
export const Maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** L'aide juste après une erreur : « Cherche encore. Cherche le pouce. » ne le dit qu'une fois. */
export const apresErreur = (rate: string, aide: string) => `${/^Cherche|que tu cherches/.test(aide) ? rate.replace(/ Cherche encore\.$/, "") : rate} ${aide}`;
const balise = (nom: string, extra = ""): string => {
  const im = image(nom);
  if (!im) return "";
  const [x, y, l, ht] = im.boite;
  return `<image href="${srcDe(im)}" x="${x}" y="${y}" width="${l}" height="${ht}" preserveAspectRatio="none"${extra}/>`;
};
/** Le doigt d'un enfant : sur la partie demandée ou à moins de 5 mm (24 points) ; sinon, la plus proche à 9 mm. */
const PRES = 24, LOIN = 44;
/** La prise d'un morceau : 80 points au moins dans les deux sens, même pour un petit doigt. */
const PRISE = 80;

/** Les organes, du fond vers le devant. */
export const ORGANES = ["cerveau", "poumons", "oesophage", "coeur", "gros-intestin", "intestin-grele", "rectum", "estomac", "foie"];
const cadreDe = (id: FigureId): [number, number] => image(id === "pantin" ? "corps/pantin-tronc" : `corps/${id}`)?.cadre ?? [400, 720];
/** Les morceaux de chaque partie d'un dessin : celles qu'on demande, puis celles qu'on nomme seulement. Sur le pantin, on
 *  demande ses articulations (un rond autour de chaque pivot), et on nomme son bois. */
export function zonesDe(id: FigureId): Zone[] {
  const plis = id !== "pantin" ? [] : Object.entries(PIVOTS()).map(([k, [x, y]]) => ({ id: `a-${k.replace(/-[gd]$/, "")}`, formes: [rond(x, y, 20)] }));
  const z = id === "dedans" ? Object.assign({}, image("corps/dedans")?.zones ?? {}, ...ORGANES.map((o) => image(`corps/dedans-${o}`)?.zones ?? {})) as Record<string, string> : image(id === "pantin" ? "corps/pantin-tronc" : `corps/${id}`)?.zones ?? {};
  return [...plis, ...[...FIGURES[id].parties, ...(FIGURES[id].autres ?? [])].flatMap((p): Zone[] => {
    const m = morceaux(z[p] ?? ""), autre = AUTRES[p], plus = { ...(autre?.souple ? { souple: true } : {}), ...(autre && !autre.nom ? { muette: true } : {}) };
    // « un bras », et l'autre : deux boutons ; « les poumons », « le gros intestin » (coupé par ce qui passe devant) : un seul
    return !m.length ? [] : /^une? /.test(nommee(p).nom ?? "") ? m.map((f) => ({ id: p, formes: [f], ...plus })) : [{ id: p, formes: m, ...plus }];
  })];
}
/** Le point du dessin sous le doigt. */
export const versDessin = (svg: SVGSVGElement) => (e: { clientX: number; clientY: number }): [number, number] => {
  const m = svg.getScreenCTM?.();
  return m && m.a > 0 ? [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] : [e.clientX, e.clientY];
};
const contour = (z: Zone) => z.formes.map(cheminDe).join("");
const boiteDe = (z: Zone) => { const pts = z.formes.flat(); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const x = Math.min(...xs), y = Math.min(...ys); return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y }; };

export interface OptionsFigure {
  /** à toucher : ce que dit l'exercice d'une partie (« Le nez ») ; sans lui, l'image ne se touche pas */
  toucher?: (z: Zone, bouton: SVGGElement) => void;
  /** seulement ces parties-là (les cinq sens) */
  parties?: readonly string[];
  /** tout le dessin est une seule partie (la main entière, pour le toucher) */
  tout?: string;
  /** un autre nom pour un bouton (la langue, dans la bouche) */
  noms?: Record<string, string>;
  /** la partie demandée : un doigt juste à côté compte pour elle (une fonction, quand elle change en route : la pomme) */
  cible?: string | (() => string | undefined);
  /** jusqu'où un doigt à côté de tout nomme la partie la plus proche, en points (44) */
  loin?: number;
  /** un appui en (x, y), dans le repère du dessin, regardé avant les parties : vrai s'il est déjà traité (la pomme) */
  avant?: (x: number, y: number) => boolean;
  /** une partie en pleine lumière, le reste pâle (« Qu'est-ce que c'est ? ») */
  montrer?: string;
  /** la partie du cadre que l'on voit (x, y, l, h) */
  vue?: [number, number, number, number];
  label?: string;
}
export interface Figure {
  el: HTMLElement; svg: SVGSVGElement; id: FigureId;
  boutons: (id: string) => SVGGElement[];
  /** la partie touchée s'entoure un moment, pendant que Pico la nomme */
  marquer: (b: Element) => void;
  /** un doigt levé en (x, y), dans le repère du dessin : vrai si c'est une partie */
  lacher?: (x: number, y: number) => boolean;
}
let ids = 0;
function images(id: FigureId, montrer?: string): string {
  if (id === "dedans") {
    // chaque organe est une image : celui qu'on montre reste en pleine couleur, par-dessus les autres
    const organes = montrer ? [...ORGANES.filter((o) => o !== montrer), montrer] : ORGANES, z = zonesDe(id).find((x) => x.id === montrer);
    return `<g class="mc-fond">${balise("corps/dedans")}</g>` + organes.map((o) => `<g class="mc-organe${o === montrer ? " mc-net" : ""}" data-o="${o}">${balise(`corps/dedans-${o}`)}</g>`).join("")
      + (z ? `<path class="mc-contour" d="${contour(z)}"/>` : "");
  }
  const img = balise(`corps/${id}`);
  if (!montrer) return `<g class="mc-fond">${img}</g>`;
  const nets = zonesDe(id).filter((x) => x.id === montrer).slice(0, 1), clip = `mc-clip-${++ids}`;
  return `<defs><clipPath id="${clip}">${nets.map((x) => `<path d="${contour(x)}"/>`).join("")}</clipPath></defs>`
    + `<g class="mc-fond">${img}</g><g clip-path="url(#${clip})">${img}</g>${nets.map((x) => `<path class="mc-contour" d="${contour(x)}"/>`).join("")}`;
}
/** Un dessin du corps : à toucher, ou à regarder (une partie montrée). */
export function figure(id: FigureId, o: OptionsFigure = {}): Figure {
  const [W, H] = cadreDe(id), vue = o.vue ?? [0, 0, W, H];
  const el = h("div", { class: `mc-figure${o.montrer ? " mc-montre" : ""}${o.toucher ? " mc-touchable" : ""}`, "data-figure": id, style: `--forme:${vue[2]}/${vue[3]}` });
  const nom = o.label ?? FIGURES[id].label;
  // un dessin vu en partie (le ventre, pour la pomme) s'efface en douceur en haut, là où il est coupé
  const coupe = o.vue ? `mc-coupe-${++ids}` : "";
  const masque = o.vue ? `<defs><linearGradient id="${coupe}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${coupe}" maskUnits="userSpaceOnUse" x="0" y="${vue[1]}" width="${W}" height="${vue[3]}">`
    + `<rect x="0" y="${vue[1]}" width="${W}" height="40" fill="url(#${coupe}-g)"/><rect x="0" y="${vue[1] + 39.5}" width="${W}" height="${vue[3]}" fill="#fff"/></mask></defs>` : "";
  el.innerHTML = `<svg class="mc-svg" viewBox="${vue.join(" ")}" ${o.toucher ? 'role="group"' : 'role="img"'} aria-label="${nom}">${masque}<g class="mc-dessin" aria-hidden="true"${coupe ? ` mask="url(#${coupe})"` : ""}>${images(id, o.montrer)}</g></svg>`;
  const svg = el.firstElementChild as SVGSVGElement;
  const zones = zonesDe(id);
  let prises: ReturnType<typeof poserZones> | undefined;
  if (o.toucher) {
    const toucher = o.toucher;
    // l'intérieur du corps : le cœur bat et les poumons se gonflent quand l'enfant les touche (jamais avant : ils se
    // montreraient, alors qu'on demande de les trouver)
    const vivre = (z: Zone, b: SVGGElement) => { svg.querySelectorAll(".mc-vit").forEach((x) => x.classList.remove("mc-vit")); svg.querySelector(`.mc-organe[data-o="${z.id}"]`)?.classList.add("mc-vit"); toucher(z, b); };
    prises = poserZones(svg, o.tout ? [{ id: o.tout, formes: zones.flatMap((z) => z.formes) }] : zones.filter((z) => !o.parties || o.parties.includes(z.id)), { loin: FIGURES[id].loin, ...o, toucher: id === "dedans" ? vivre : toucher });
  }
  return { el, svg, id, boutons: (p) => Array.from(svg.querySelectorAll<SVGGElement>(`.mc-bouton[data-z="${p}"]`)), marquer, lacher: prises?.lacher };
}
export function marquer(b: Element) {
  b.closest(".mc-svg")?.querySelectorAll(".mc-touche").forEach((x) => x.classList.remove("mc-touche"));
  void (b as unknown as HTMLElement).getBoundingClientRect?.();
  b.classList.add("mc-touche");
}
/** Un bouton par morceau, les petites parties par-dessus les grandes ; son contour est juste après lui, à part : le centre
 *  du bouton tombe ainsi sur le cœur de la partie (c'est là qu'appuie un lecteur d'écran), même quand elle est en deux
 *  morceaux (les yeux) ou creuse (le gros intestin). */
export function poserZones(svg: SVGSVGElement, zones: Zone[], o: OptionsFigure) {
  const boites = zones.map(boiteDe), coeurs = zones.map(coeur);
  const ordre = zones.map((_, i) => i).sort((a, b) => boites[b].l * boites[b].h - boites[a].l * boites[a].h);
  const boutons = new Map<Zone, SVGGElement>();
  // le fond reçoit le doigt partout, même là où rien n'est dessiné
  const [vx, vy, vl, vh] = (svg.getAttribute("viewBox") ?? "0 0 0 0").split(" ").map(Number);
  svg.insertAdjacentHTML("beforeend", `<rect class="mc-prise" x="${vx}" y="${vy}" width="${vl}" height="${vh}"/>`);
  for (const i of ordre) {
    const z = zones[i], d = contour(z);
    if (z.muette) continue;
    svg.insertAdjacentHTML("beforeend", `<g class="mc-bouton" data-z="${z.id}" role="button" aria-label="${Maj(o.noms?.[z.id] ?? nommee(z.id).nom)}"><rect class="mc-prise"/></g><g class="mc-cerne" aria-hidden="true"><path class="mc-halo" d="${d}"/><path class="mc-trait" d="${d}"/></g>`);
    const g = svg.lastElementChild!.previousElementSibling as SVGGElement;
    activable(g);
    boutons.set(z, g);
  }
  // la prise : un carré autour du cœur du morceau, de 80 points au moins, à la taille où le dessin est vraiment affiché
  const echelle = () => { const m = svg.getScreenCTM?.(); return m && m.a > 0 ? m.a : 0.8; };
  const ajuster = () => {
    const min = PRISE / echelle();
    zones.forEach((z, i) => {
      const g = boutons.get(z);
      if (!g) return;
      const c = coeurs[i], l = Math.max(min, c.r * 2.2), r = g.firstElementChild!;
      for (const [k, v] of [["x", c.x - l / 2], ["y", c.y - l / 2], ["width", l], ["height", l]] as const) r.setAttribute(k, String(r1(v)));
    });
  };
  ajuster();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(ajuster).observe(svg);
  const trouver = (e: MouseEvent): Zone | null => {
    const m = svg.getScreenCTM?.();
    if (e.detail === 0 || !m || !(m.a > 0)) { // le clavier, VoiceOver : le bouton lui-même
      const g = (e.target as Element | null)?.closest?.(".mc-bouton");
      return zones.find((z) => boutons.get(z) === g) ?? null;
    }
    const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
    return o.avant?.(x, y) ? null : sousLeDoigt(x, y, m.a);
  };
  const sousLeDoigt = (x: number, y: number, k = echelle()) => zoneTouchee(zones, x, y, { cible: typeof o.cible === "function" ? o.cible() : o.cible, pres: PRES / k, loin: (o.loin ?? LOIN) / k });
  const toucher = (z: Zone | null) => { if (z) o.toucher!(z, boutons.get(z)!); return !!z; };
  svg.addEventListener("click", (e) => { toucher(trouver(e as MouseEvent)); });
  /** un doigt levé en (x, y), dans le repère du dessin (la pomme, lâchée sur un organe) */
  return { lacher: (x: number, y: number) => toucher(sousLeDoigt(x, y)) };
}

// ---------- Le pantin ----------
// Quatorze pièces accrochées l'une à l'autre : tourner l'épaule emmène le coude et la main. Les angles sont en degrés ; à
// notre gauche, un angle positif écarte le membre du corps ; à droite, le même mouvement est l'angle opposé.
const PIVOTS = (): Record<string, [number, number]> => image("corps/pantin-tronc")?.pivots ?? {};
export type Pose = Record<string, number>;
const COTES = ["g", "d"] as const;
function corpsPantin(): string {
  const im = (n: string) => balise(`corps/pantin-${n}`), g = (a: string, dedans: string) => `<g data-a="${a}">${dedans}</g>`;
  const jambe = (c: string) => g(`hanche-${c}`, g(`genou-${c}`, g(`cheville-${c}`, im(`pied-${c}`)) + im(`jambe-${c}`)) + im(`cuisse-${c}`));
  const bras = (c: string) => g(`epaule-${c}`, g(`coude-${c}`, g(`poignet-${c}`, im(`main-${c}`)) + im(`avant-bras-${c}`)) + im(`bras-${c}`));
  return `<ellipse cx="246" cy="722" rx="104" ry="12" fill="rgba(59,63,120,.18)"/><g data-a="corps">${COTES.map(jambe).join("")}${COTES.map(bras).join("")}${g("cou", im("tete"))}${im("tronc")}</g>`;
}
export interface Pantin extends Figure {
  /** la pose tenue tout de suite */
  poser: (p: Pose) => void;
  /** d'une pose à l'autre ; chaque étape prend ms (rien à attendre avec « Réduire les animations » : la pose se tient) */
  jouer: (etapes: { pose: Pose; ms: number }[]) => Promise<void>;
  /** ce qui plie, une fois : le coude, puis retour ; rien pour le bois entre deux articulations */
  plier: (articulation: string, cote?: "g" | "d") => Promise<void> | undefined;
}
/** Ce que fait chaque articulation : ses poses, l'une après l'autre (le pantin revient toujours à sa place). */
export const MOUVEMENTS_PANTIN: Record<string, (c: string) => Pose[]> = {
  "a-cou": () => [{ cou: 15 }, { cou: -15 }],
  "a-epaule": (c) => [{ [`epaule-${c}`]: 118 }],
  "a-coude": (c) => [{ [`coude-${c}`]: 112 }],
  "a-poignet": (c) => [{ [`poignet-${c}`]: 40 }, { [`poignet-${c}`]: -34 }],
  "a-hanche": (c) => [{ [`hanche-${c}`]: 46 }],
  "a-genou": (c) => [{ [`genou-${c}`]: 58 }],
  "a-cheville": (c) => [{ [`cheville-${c}`]: 28 }, { [`cheville-${c}`]: -18 }],
};
const doux = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export function pantin(o: OptionsFigure = {}): Pantin {
  const [W, H] = cadreDe("pantin");
  const el = h("div", { class: `mc-figure mc-pantin${o.toucher ? " mc-touchable" : ""}`, "data-figure": "pantin", style: `--forme:${W}/${H}` });
  el.innerHTML = `<svg class="mc-svg" viewBox="0 0 ${W} ${H}" ${o.toucher ? 'role="group"' : 'role="img"'} aria-label="${o.label ?? FIGURES.pantin.label}"><g class="mc-dessin" aria-hidden="true">${corpsPantin()}</g></svg>`;
  const svg = el.firstElementChild as SVGSVGElement, pivots = PIVOTS();
  const pieces = new Map(Array.from(svg.querySelectorAll<SVGGElement>("[data-a]")).map((g) => [g.dataset.a!, g]));
  const etat: Pose = {};
  let jeu = 0, devant = false;
  const appliquer = () => {
    // les bras très repliés passent devant le tee-shirt, et la main devant la manche : elle se pose sur l'épaule
    if ((Math.max(etat["coude-g"] ?? 0, etat["coude-d"] ?? 0) > 130) !== devant) {
      devant = !devant;
      for (const c of COTES) {
        const bras = pieces.get(`epaule-${c}`)!;
        pieces.get("corps")!.insertBefore(bras, devant ? null : pieces.get("cou")!);
        bras.insertBefore(pieces.get(`coude-${c}`)!, devant ? null : bras.firstChild);
      }
    }
    for (const [a, g] of pieces) {
      if (a === "corps") { g.setAttribute("transform", `translate(0 ${r1(etat.corps ?? 0)})`); continue; }
      const [x, y] = pivots[a] ?? [0, 0];
      g.setAttribute("transform", `rotate(${r1((etat[a] ?? 0) * (a.endsWith("-d") ? -1 : 1))} ${x} ${y})`);
    }
  };
  const poser = (p: Pose) => { jeu++; for (const k of pieces.keys()) etat[k] = p[k] ?? 0; appliquer(); };
  const jouer = (etapes: { pose: Pose; ms: number }[]) => new Promise<void>((fini) => {
    const mien = ++jeu;
    if (mouvementReduit() || typeof requestAnimationFrame !== "function") {
      // sans mouvement : la première pose, tenue un moment, puis la dernière
      if (etapes[0]) { for (const k of pieces.keys()) etat[k] = etapes[0].pose[k] ?? 0; appliquer(); }
      setTimeout(() => { if (jeu === mien) poser(etapes[etapes.length - 1]?.pose ?? {}); fini(); }, mouvementReduit() ? 1300 : 0);
      return;
    }
    let i = 0, t0 = performance.now(), depart = { ...etat };
    const pas = (now: number) => {
      if (jeu !== mien || !svg.isConnected) { fini(); return; }
      const { pose, ms } = etapes[i], t = Math.min(1, (now - t0) / ms), u = doux(t);
      for (const k of pieces.keys()) etat[k] = (depart[k] ?? 0) + ((pose[k] ?? 0) - (depart[k] ?? 0)) * u;
      appliquer();
      if (t >= 1) { if (++i >= etapes.length) { fini(); return; } t0 = now; depart = { ...etat }; }
      requestAnimationFrame(pas);
    };
    if (etapes.length) requestAnimationFrame(pas); else fini();
  });
  const plier = (a: string, c: "g" | "d" = "g") => {
    const poses = MOUVEMENTS_PANTIN[a]?.(c), une = 460;
    return !poses ? undefined : jouer([...poses.flatMap((pose, i) => [{ pose, ms: i ? une * 1.5 : une }, { pose, ms: poses.length > 1 ? 90 : 260 }]), { pose: {}, ms: une }]);
  };
  appliquer();
  if (o.toucher) poserZones(svg, zonesDe("pantin"), { loin: FIGURES.pantin.loin, ...o });
  else if (o.montrer) {
    const [x, y] = pivots[`${o.montrer.slice(2)}-g`] ?? pivots[o.montrer.slice(2)] ?? [0, 0];
    svg.insertAdjacentHTML("beforeend", `<circle class="mc-contour" cx="${x}" cy="${y}" r="30"/>`);
  }
  return { el, svg, id: "pantin", boutons: (p) => Array.from(svg.querySelectorAll<SVGGElement>(`.mc-bouton[data-z="${p}"]`)), marquer, poser, jouer, plier };
}

// ---------- La gym du pantin ----------
// La scène de la fin : trois mouvements, montrés par le pantin, que l'enfant fait pour de vrai. Rien n'est noté ; le gros
// bouton, ou quelques secondes, passe au suivant.
const deuxCotes = (a: string, n: number): Pose => ({ [`${a}-g`]: n, [`${a}-d`]: n });
interface Gym { id: string; premier: string; dit: string; etapes: { pose: Pose; ms: number }[] }
const DEBUT_GYM = "Et maintenant, fais comme le pantin !";
const gym = (id: string, dit: string, ...etapes: { pose: Pose; ms: number }[]): Gym => ({ id, dit, premier: `${DEBUT_GYM} ${dit}`, etapes });
const e = (pose: Pose, ms: number) => ({ pose, ms });
const HAUT = deuxCotes("epaule", 148), OISEAU = (n: number) => deuxCotes("epaule", n);
const ACCROUPI: Pose = { ...deuxCotes("hanche", 30), ...deuxCotes("genou", -52), ...deuxCotes("cheville", 22), corps: 30 };
const EPAULES: Pose = { ...deuxCotes("epaule", 76), ...deuxCotes("coude", 154), ...deuxCotes("poignet", 104) };
const COUCOU = (n: number): Pose => ({ "epaule-d": 122, "coude-d": 34, "poignet-d": n });
export const MOUVEMENTS_GYM: Gym[] = [
  gym("bras", "Lève les bras, bien haut !", e(HAUT, 700), e(HAUT, 900), e({}, 700), e(HAUT, 700), e(HAUT, 900), e({}, 700)),
  gym("genoux", "Plie les genoux, puis relève-toi !", e(ACCROUPI, 800), e(ACCROUPI, 600), e({}, 800), e(ACCROUPI, 800), e(ACCROUPI, 600), e({}, 800)),
  gym("oiseau", "Écarte les bras, comme un oiseau !", e(OISEAU(80), 600), e(OISEAU(56), 380), e(OISEAU(88), 420), e(OISEAU(56), 420), e(OISEAU(88), 420), e(OISEAU(56), 420), e({}, 600)),
  gym("tete", "Penche la tête d'un côté, puis de l'autre !", e({ cou: 18 }, 700), e({ cou: 18 }, 400), e({ cou: -18 }, 1000), e({ cou: -18 }, 400), e({ cou: 18 }, 1000), e({}, 700)),
  gym("jambe", "Lève une jambe, et tiens bon !", e({ "hanche-g": 44, ...OISEAU(50) }, 800), e({ "hanche-g": 44, ...OISEAU(50) }, 2400), e({}, 800)),
  gym("coucou", "Fais coucou avec la main !", e(COUCOU(0), 700), e(COUCOU(28), 320), e(COUCOU(-28), 480), e(COUCOU(28), 480), e(COUCOU(-28), 480), e(COUCOU(0), 320), e({}, 700)),
  gym("epaules", "Touche tes épaules avec tes mains !", e(EPAULES, 900), e(EPAULES, 1600), e({}, 900)),
];
const ATTENTE_GYM = 11000;
/** Une question est posée par-dessus la scène (« Revenir à la carte ? ») : la scène attend sans rien dire. */
export const recouverte = (el: Element) => !!el.closest(".screen")?.querySelector(".overlay");
export function gymPantin(rng: Rng, dire: (t: string) => Promise<void>): ScenePartie {
  const mouvements = rng.shuffle(MOUVEMENTS_GYM).slice(0, 3);
  let i = 0, indices = 0, depuis = 0, minuteur: ReturnType<typeof setTimeout> | undefined, finir: () => void = () => {};
  const fin = new Promise<void>((r) => { finir = r; });
  const p = pantin({ label: "Le pantin de bois montre un mouvement" });
  const points = h("div", { class: "mc-gym-points", "aria-hidden": "true" }, ...mouvements.map(() => h("span", {})));
  const bouton = h("button", { type: "button", class: "round ok mc-gym-ok", "aria-label": "J'ai fait pareil", html: icon("check", "#fff", 3) });
  const el = h("div", { class: "mc-gym" }, p.el, h("div", { class: "mc-gym-cote" }, points, bouton));
  const montrer = () => {
    Array.from(points.children).forEach((x, k) => { x.classList.toggle("fait", k < i); x.classList.toggle("courant", k === i); });
    // « Réduire les animations » : la pose se tient, jusqu'au mouvement suivant
    if (mouvementReduit()) p.poser(mouvements[i].etapes[0].pose); else void p.jouer(mouvements[i].etapes);
    attendre(ATTENTE_GYM);
  };
  // un enfant qui ne touche à rien : la scène continue toute seule (pas pendant « Revenir à la carte ? »)
  const attendre = (ms: number) => { clearTimeout(minuteur); minuteur = setTimeout(() => { if (recouverte(el)) attendre(2000); else suivant(); }, ms); };
  const suivant = () => {
    clearTimeout(minuteur);
    depuis = Date.now();
    if (!el.isConnected || i >= mouvements.length) { finir(); return; }
    if (++i >= mouvements.length) { Array.from(points.children).forEach((x) => { x.classList.add("fait"); x.classList.remove("courant"); }); finir(); return; }
    indices = 0;
    void dire(mouvements[i].dit);
    montrer();
  };
  // un double appui ne saute pas un mouvement
  bouton.addEventListener("click", () => { if (Date.now() - depuis < 700) return; sfx.tap(); suivant(); });
  setTimeout(() => { if (el.isConnected) montrer(); }, 300);
  return {
    nom: "gym-pantin", el, fin,
    get texte() { return i ? mouvements[Math.min(i, 2)].dit : mouvements[0].premier; },
    astuce: "faites les mouvements avec lui : dites le nom de ce qui plie, le coude, le genou.",
    indice() {
      if (++indices >= 4) { suivant(); return ""; }
      if (i < mouvements.length) montrer();
      return mouvements[Math.min(i, 2)].dit;
    },
  };
}

// ---------- La pomme, dedans ----------
/** Où la pomme attend, dans chaque organe (une part de son chemin) : là où on le voit bien, loin du suivant ; la toucher
 *  n'est alors jamais une réponse. */
const ATTENTES: Record<string, number> = { oesophage: 0.36, estomac: 0.55, "intestin-grele": 0.5, "gros-intestin": 0.72 };
/** Une ligne brisée coupée à cette part de sa longueur : avant (le point de coupe compris), et après. */
function couper(pts: readonly Pt[], part: number): [Pt[], Pt[]] {
  const longs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let reste = longs.reduce((a, b) => a + b, 0) * part;
  for (let i = 0; i < longs.length; i++) {
    if (reste <= longs[i] && part < 1) { const u = longs[i] ? reste / longs[i] : 0, p: Pt = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; return [[...pts.slice(0, i + 1), p], pts.slice(i + 1) as Pt[]]; }
    reste -= longs[i];
  }
  return [[...pts], []];
}
/** Le point où elle attend, sur son chemin dans cet organe. */
export const attente = (pts: readonly Pt[], organe: string): Pt => couper(pts, ATTENTES[organe] ?? 1)[0].slice(-1)[0];
/** Un doigt à moins de ça de la pomme est sur la pomme. */
export const PRES_POMME = 26;
export interface Pomme {
  /** elle descend dans un organe, et y reste ; « posee » : l'enfant l'y a portée, elle n'a plus tout le chemin à faire */
  aller: (organe: string, posee?: boolean) => Promise<void>;
  /** elle suit le doigt ; puis, lâchée ailleurs, elle revient là où elle attendait */
  suivre: (p: Pt) => void; revenir: () => void;
  ou: () => Pt;
}
/** Une pomme croquée, qui suit le chemin de la nourriture d'un organe à l'autre ; après l'estomac, c'est une bouillie. */
export function pomme(svg: SVGSVGElement): Pomme {
  const im = imageImagier("🍎"), trajet = image("corps/dedans")?.trajet ?? {};
  const [x0, y0] = trajet.bouche?.[0] ?? [240, 222];
  svg.insertAdjacentHTML("beforeend", `<g class="mc-pomme" aria-hidden="true" transform="translate(${x0} ${y0})">${im ? `<image href="${urlImage(im.fichier)}" x="-20" y="-20" width="40" height="40"/>` : ""}<circle class="mc-bouillie" r="11"/></g>`);
  const g = svg.lastElementChild as SVGGElement;
  let ou: Pt = [x0, y0], repos: Pt = ou, suite: Pt[] = (trajet.bouche ?? []).slice(1) as Pt[], jeu = 0;
  const poser = (p: Pt) => { ou = p; g.setAttribute("transform", `translate(${r1(p[0])} ${r1(p[1])})`); };
  return {
    ou: () => ou,
    suivre: (p) => { jeu++; poser(p); },
    revenir: () => {
      const mien = ++jeu, [ax, ay] = ou, [bx, by] = repos, t0 = performance.now();
      if (Math.hypot(bx - ax, by - ay) < 1 || mouvementReduit() || typeof requestAnimationFrame !== "function") { poser(repos); return; }
      const pas = (now: number) => {
        if (jeu !== mien || !svg.isConnected) return;
        const u = doux(Math.min(1, (now - t0) / 320));
        poser([ax + (bx - ax) * u, ay + (by - ay) * u]);
        if (u < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    },
    aller: (organe, posee = false) => new Promise<void>((fini) => {
      const mien = ++jeu, [debut, apres] = couper((trajet[organe] ?? []) as Pt[], ATTENTES[organe] ?? 1), pts: Pt[] = posee ? [ou, ...debut.slice(-1)] : [ou, ...suite, ...debut];
      repos = pts[pts.length - 1];
      const longs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = longs.reduce((a, b) => a + b, 0);
      // elle change en entrant dans l'organe : une bouillie, puis ce qui reste
      const entree = posee ? 0 : longs.slice(0, suite.length + 1).reduce((a, b) => a + b, 0);
      suite = apres;
      const etat = organe === "intestin-grele" ? "bouillie" : organe === "gros-intestin" || organe === "rectum" ? "reste" : "";
      const entrer = () => { if (etat && g.dataset.etat !== etat) g.dataset.etat = etat; };
      const arrive = () => { entrer(); if (organe === "estomac") g.dataset.etat = "bouillie"; fini(); };
      if (mouvementReduit() || typeof requestAnimationFrame !== "function") { poser(repos); arrive(); return; }
      const ms = Math.min(2600, Math.max(700, total * 3.2)), t0 = performance.now();
      const pas = (now: number) => {
        if (jeu !== mien || !svg.isConnected) { fini(); return; }
        let reste = total * Math.min(1, (now - t0) / ms), i = 0;
        if (reste >= entree) entrer();
        while (i < longs.length - 1 && reste > longs[i]) reste -= longs[i++];
        const u = longs[i] ? Math.min(1, reste / longs[i]) : 1, [ax, ay] = pts[i], [bx, by] = pts[i + 1] ?? pts[i];
        poser([ax + (bx - ax) * u, ay + (by - ay) * u]);
        if (now - t0 >= ms) { arrive(); return; }
        requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }),
  };
}

export const CORPS_SCENE_CSS = `
.mc-figure{position:relative;flex:1 1 0;min-width:0;min-height:0;height:100%;display:flex;align-items:center;justify-content:center}
.mc-svg{display:block;width:100%;height:100%;overflow:visible}
.mc-svg image{pointer-events:none}
.mc-dessin{transition:opacity var(--duree-moyen,.3s) ease-out}
.stage.ecoute .mc-touchable .mc-dessin{opacity:.5}
.mc-bouton{cursor:pointer;-webkit-tap-highlight-color:transparent}
.mc-prise{fill:transparent;pointer-events:all}
.mc-halo,.mc-trait{fill:none;pointer-events:none;stroke-linejoin:round;vector-effect:non-scaling-stroke;opacity:0;transition:opacity .2s}
.mc-halo{stroke:#FFFDF4;stroke-width:13px}
.mc-trait{stroke:#B87300;stroke-width:6px}
.mc-bouton:focus{outline:none}
.mc-bouton:focus-visible+.mc-cerne .mc-halo,.mc-bouton:focus-visible+.mc-cerne .mc-trait{opacity:1}
.mc-bouton:focus-visible+.mc-cerne .mc-trait{stroke:#12737B}
.mc-bouton.mc-touche+.mc-cerne .mc-halo,.mc-bouton.mc-touche+.mc-cerne .mc-trait{animation:mc-touche 1.9s ease-out both}
@keyframes mc-touche{0%{opacity:0}10%,75%{opacity:1}100%{opacity:0}}
.mc-bouton.glow{animation:none}
.mc-bouton.glow+.mc-cerne .mc-halo,.mc-bouton.right+.mc-cerne .mc-halo,.mc-bouton.right+.mc-cerne .mc-trait{opacity:1;animation:none}
.mc-bouton.glow+.mc-cerne .mc-halo{stroke-width:17px}
.mc-bouton.glow+.mc-cerne .mc-trait{opacity:1;stroke:#C27A00;stroke-width:9px;animation:mc-luit 1.6s ease-in-out infinite alternate}
@keyframes mc-luit{from{stroke-width:7px}to{stroke-width:11px}}
.mc-bouton.right+.mc-cerne .mc-trait{stroke:var(--juste,#2C9464);stroke-width:8px}
.mc-bouton.wobble{animation:none}
.mc-contour{fill:none;stroke:#B87300;stroke-width:6px;stroke-linejoin:round;vector-effect:non-scaling-stroke;pointer-events:none;filter:drop-shadow(0 0 3px #FFFDF4) drop-shadow(0 0 3px #FFFDF4)}
.mc-montre .mc-fond,.mc-montre .mc-organe:not(.mc-net){opacity:.3}
.mc-organe{transform-box:fill-box;transform-origin:50% 50%}
.mc-organe.mc-vit[data-o=coeur]{animation:mc-bat 1.1s ease-in-out 4}
.mc-organe.mc-vit[data-o=poumons]{animation:mc-souffle 1.6s ease-in-out 4 alternate}
@keyframes mc-bat{0%,55%,100%{transform:scale(1)}18%{transform:scale(1.07)}34%{transform:scale(1.01)}42%{transform:scale(1.04)}}
@keyframes mc-souffle{from{transform:scale(.985)}to{transform:scale(1.03,1.045)}}
.mc-pomme .mc-bouillie{opacity:0;fill:#E0AE68;stroke:#A9732F;stroke-width:2.4;transition:opacity .4s,fill .4s}
.mc-pomme image{transition:opacity .4s}
.mc-pomme[data-etat] image{opacity:0}
.mc-pomme[data-etat] .mc-bouillie{opacity:1}
.mc-pomme[data-etat=reste] .mc-bouillie{fill:#A8743F;stroke:#6B4420}
.mc-gym{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(20px,calc(var(--u) * 60))}
.mc-gym .mc-figure{flex:0 1 auto;height:100%;aspect-ratio:var(--forme)}
.mc-gym-cote{flex:none;display:flex;flex-direction:column;align-items:center;gap:max(16px,calc(var(--u) * 28))}
.mc-gym-ok{width:max(96px,calc(var(--u) * 130));height:max(96px,calc(var(--u) * 130))}
.mc-gym-points{display:flex;gap:max(10px,calc(var(--u) * 14))}
.mc-gym-points span{width:max(16px,calc(var(--u) * 22));height:max(16px,calc(var(--u) * 22));border-radius:50%;background:var(--sable,#EAD9B8);box-sizing:border-box}
.mc-gym-points .courant{background:#fff;border:max(4px,calc(var(--u) * 5)) solid #B87300}
.mc-gym-points .fait{background:var(--juste,#2C9464)}
@media (orientation:portrait){.mc-gym{flex-direction:column}.mc-gym .mc-figure{flex:1 1 0;height:auto;width:100%;aspect-ratio:auto}.mc-gym-cote{flex-direction:row}}
@media (prefers-reduced-motion:reduce){.mc-organe.mc-vit,.mc-bouton.glow+.mc-cerne .mc-trait{animation:none}
/* sans animation, la partie touchée reste entourée jusqu'au prochain geste */
.mc-bouton.mc-touche+.mc-cerne .mc-halo,.mc-bouton.mc-touche+.mc-cerne .mc-trait{animation:none;opacity:1}
.mc-halo,.mc-trait,.mc-dessin,.mc-pomme .mc-bouillie,.mc-pomme image{transition:none}}
`;
