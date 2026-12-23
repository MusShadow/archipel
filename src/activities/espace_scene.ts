// « Le voyage dans l'espace » (livraison 6, lot 3) : les scènes peintes que l'enfant touche. Chacune est un SVG à deux
// dispositions (paysage, portrait), redessiné quand l'iPad tourne :
//   systeme : le Soleil et les planètes sur leurs orbites ; grandeur : les planètes côte à côte, à l'échelle ;
//   ciel : au-dessus de la maison, le jour ou la nuit ; soleilMobile : l'enfant fait descendre ou monter le Soleil ;
//   terreMobile : la Terre vue de très haut, que l'enfant fait tourner ; orbiteMobile : la Lune (ou la Terre) qui fait son tour ;
//   rangement : des images à mettre dans l'ordre (les planètes, le voyage vers la Lune) ;
//   visite, compteARebours : les scènes du début et de la fin d'une partie (rien n'est noté).
// Tout ce qui se fait au doigt se fait aussi avec un bouton (clavier, VoiceOver, petits doigts).
import type { Rng } from "../core";
import { activable, mouvementReduit } from "../design/marionnette";
import { calqueSVG, image, imgHTML, srcDe } from "../design/dessins";
import { Doigt } from "../doigt";
import { ASTRE, CIEL, IDS_PLANETES, RAYONS_KM, SYSTEME, TAILLES, contour, cotePour, duCiel, ecart, orbite, type CielId, type Place } from "../espace";
import type { ScenePartie } from "../host";
import { sfx } from "../services";
import { glow, h, icon } from "../ui";
import { distanceZone, rond, type Pt, type Zone } from "../zones";
import { Maj, marquer as marquerZone, poserZones, recouverte, versDessin } from "./corps_scene";

const r1 = (n: number) => Math.round(n * 10) / 10;
export const enPortrait = () => typeof window !== "undefined" && window.innerHeight > window.innerWidth * 1.1;
type Vue = readonly [number, number];
type Toucher = (id: string, bouton: SVGGElement) => void;

// ---------- Les astres ----------
// Le milieu et le rayon de chaque boule dans son cadre de rendu (scripts/illustration/espace.py).
const BOULES: Record<string, [number, number, number]> = { saturne: [200, 100, 74], uranus: [100, 130, 76], soleil: [150, 150, 92], "lune-pleine": [130, 130, 74], etoile: [50, 50, 32] };
/** Un astre peint, sa boule en (x, y) avec le rayon r. */
export function astreSVG(id: string, x: number, y: number, r: number): string {
  const [cx, cy, r0] = BOULES[id] ?? [100, 100, 80], k = r / r0;
  return calqueSVG(`espace/${id}`, x - cx * k, y - cy * k, k);
}
/** Le même, en image seule (les cartes, les cases) : son cadre serré autour de lui. */
export function astreHTML(id: string, cls = ""): string {
  return imgHTML(`espace/${id}`, cls);
}

// ---------- Une scène à deux dispositions ----------
let ids = 0;
/** Les scènes qui suivent les tours de l'iPad ; celles qui ont quitté l'écran cessent dès qu'une autre arrive. */
const suivies = new Set<{ el: HTMLElement; vue: boolean; cesser: () => void }>();
export interface SceneEspace {
  el: HTMLElement;
  boutons: (id: string) => SVGGElement[];
  marquer: (b: Element) => void;
  /** l'étiquette d'un astre (son nom écrit) apparaît */
  nommer: (id: string) => void;
}
/** avant : un appui en (x, y), regardé avant les astres ; vrai s'il est déjà traité (le ciel étoilé) */
export interface Dessin { vue: Vue; decor: string; dessus?: string; zones?: Zone[]; apres?: (svg: SVGSVGElement) => void; avant?: (x: number, y: number, svg: SVGSVGElement) => boolean }
export function scene(nom: string, label: string, dessiner: (portrait: boolean) => Dessin, o: { cible?: string; noms?: Record<string, string>; toucher?: Toucher; tourne?: boolean } = {}): SceneEspace {
  const vifs = !!o.toucher || !!o.tourne;
  const el = h("div", { class: `es-scene es-${nom}${vifs ? " mc-touchable" : ""}${o.tourne ? " es-mobile" : ""}`, "data-espace": nom });
  const nommes = new Set<string>();
  let portrait = enPortrait();
  const poser = () => {
    // ce que l'aide éclairait (une flèche, la cloche, un astre) reste éclairé quand l'iPad tourne
    const eclaires = new Set(Array.from(el.querySelectorAll(".glow")).map((x) => x.getAttribute("aria-label")));
    const d = dessiner(portrait), [W, H] = d.vue, clip = `es-clip-${++ids}`;
    el.innerHTML = `<svg class="mc-svg es-svg" viewBox="0 0 ${W} ${H}" role="${vifs ? "group" : "img"}" aria-label="${label}"><defs><clipPath id="${clip}"><rect width="${W}" height="${H}" rx="38"/></clipPath></defs>`
      + `<g class="mc-dessin" aria-hidden="true"><g clip-path="url(#${clip})">${d.decor}</g><rect class="es-bord" x="2" y="2" width="${W - 4}" height="${H - 4}" rx="36"/>${d.dessus ?? ""}</g></svg>`;
    const svg = el.firstElementChild as SVGSVGElement;
    if (o.toucher && d.zones) poserZones(svg, d.zones, { cible: o.cible, noms: o.noms, toucher: (z, b) => o.toucher!(z.id, b), avant: d.avant && ((x, y) => d.avant!(x, y, svg)) });
    for (const id of nommes) montrerNom(id);
    d.apres?.(svg);
    if (eclaires.size) el.querySelectorAll("[role=button][aria-label]").forEach((x) => { if (eclaires.has(x.getAttribute("aria-label"))) glow(x); });
  };
  const montrerNom = (id: string) => el.querySelectorAll(`.es-nom[data-nom="${id}"]`).forEach((x) => x.classList.add("vu"));
  poser();
  const tourner = () => {
    if (!el.isConnected) { window.removeEventListener("resize", tourner); return; }
    if (enPortrait() !== portrait) { portrait = !portrait; poser(); }
  };
  if (typeof window !== "undefined") {
    for (const x of suivies) if (x.vue && !x.el.isConnected) { x.cesser(); suivies.delete(x); }
    const w = window, moi = { el, vue: false, cesser: () => w.removeEventListener("resize", tourner) };
    suivies.add(moi); w.addEventListener("resize", tourner);
    setTimeout(() => { moi.vue = el.isConnected; }, 0);
  }
  return {
    el, boutons: (id) => Array.from(el.querySelectorAll<SVGGElement>(`.mc-bouton[data-z="${id}"]`)), marquer: marquerZone,
    nommer: (id) => { nommes.add(id); montrerNom(id); },
  };
}
/** Le fond d'une scène : une image peinte carrée, recadrée (calée en bas, ou au milieu). */
export function fond(nom: string, [W, H]: Vue, cale: "bas" | "milieu", cls = "", extra = ""): string {
  const im = image(nom);
  if (!im) return "";
  const c = Math.max(W, H);
  return `<image class="${cls}" href="${srcDe(im)}" x="${(W - c) / 2}" y="${cale === "bas" ? H - c : (H - c) / 2}" width="${c}" height="${c}" preserveAspectRatio="none"${extra}/>`;
}
/** L'étiquette d'un astre, sous lui (ou au-dessus, tout en bas de la scène). */
function etiquette(id: string, x: number, y: number, r: number, H: number): string {
  const nom = Maj(ASTRE[id].nom), l = nom.length * 15 + 34, bas = y + r + 52 < H, y0 = bas ? y + r + 6 : y - r - 46;
  return `<g class="es-nom" data-nom="${id}"><rect x="${r1(x - l / 2)}" y="${r1(y0)}" width="${l}" height="40" rx="20"/><text x="${r1(x)}" y="${r1(y0 + 28)}">${nom}</text></g>`;
}
/** Un gros bouton rond posé dans une scène (une flèche). */
export function boutonFleche(svg: SVGSVGElement, x: number, y: number, trace: string, label: string, action: () => void): SVGGElement {
  svg.insertAdjacentHTML("beforeend", `<g class="es-fleche" role="button" aria-label="${label}" transform="translate(${x} ${y})"><circle r="49"/><path d="${trace}"/></g>`);
  const g = svg.lastElementChild as SVGGElement;
  activable(g);
  // le doigt posé sur la flèche n'est pas un doigt posé sur la scène (il ne prend ni le Soleil, ni la Lune)
  g.addEventListener("pointerdown", (e) => e.stopPropagation());
  g.addEventListener("click", (e) => { e.stopPropagation(); sfx.tap(); action(); });
  return g;
}
export const FLECHES = { bas: "M0 -22V20M-17 4L0 21L17 4", haut: "M0 22V-20M-17 -4L0 -21L17 -4", gauche: "M15 17A21 21 0 1 0 -21 4M-32 -7L-21 6L-9 -5", droite: "M-15 17A21 21 0 1 1 21 4M32 -7L21 6L9 -5" };
/** D'une valeur à une autre, en douceur ; tout de suite avec « Réduire les animations ». */
export function glisser(de: number, a: number, ms: number, poser: (v: number) => void, vivant: () => boolean): Promise<void> {
  if (mouvementReduit() || typeof requestAnimationFrame !== "function" || Math.abs(a - de) < 0.001) { poser(a); return Promise.resolve(); }
  return new Promise((fini) => {
    const t0 = performance.now();
    const pas = (now: number) => {
      if (!vivant()) { fini(); return; }
      const t = Math.min(1, (now - t0) / ms), u = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      poser(de + (a - de) * u);
      if (t >= 1) fini(); else requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}

// ---------- Le système solaire ----------
const zonePlanete = (p: Place, id: string): Zone => ({ id, formes: contour(p, id) });
const NOMS = Object.fromEntries(Object.values(ASTRE).map((a) => [a.id, a.nom]));
export function systeme(o: { cible?: string; toucher?: Toucher; pluton?: boolean; soleil?: boolean } = {}): SceneEspace {
  return scene("systeme", "Le Soleil et les planètes, de la plus proche à la plus lointaine", (portrait) => {
    const d = SYSTEME[portrait ? "portrait" : "paysage"], astres = Object.keys(d.places).filter((id) => id !== "pluton" || o.pluton);
    const orbites = astres.map((id) => { const e = orbite(d, id, portrait); return `<ellipse class="es-ligne" cx="${d.soleil.x}" cy="${d.soleil.y}" rx="${r1(e.rx)}" ry="${r1(e.ry)}"/>`; }).join("");
    return {
      vue: d.vue,
      decor: fond("espace/fond", d.vue, "milieu") + orbites + astreSVG("soleil", d.soleil.x, d.soleil.y, d.soleil.r) + astres.map((id) => astreSVG(id, d.places[id].x, d.places[id].y, d.places[id].r)).join(""),
      dessus: astres.map((id) => etiquette(id, d.places[id].x, d.places[id].y, id === "saturne" ? d.places[id].r * 1.05 : d.places[id].r, d.vue[1])).join(""),
      zones: [...(o.soleil ? [{ id: "soleil", formes: [rond(d.soleil.x, d.soleil.y, d.soleil.r).filter(([x, y]) => x >= -20 && y >= -20)] }] : []), ...astres.map((id) => zonePlanete(d.places[id], id))],
    };
  }, { cible: o.cible, toucher: o.toucher, noms: NOMS });
}
/** Les planètes côte à côte, à l'échelle : Jupiter, géante, et la Terre, toute petite. */
export function grandeur(o: { cible?: string; toucher?: Toucher } = {}): SceneEspace {
  return scene("grandeur", "Les huit planètes, côte à côte", (portrait) => {
    const d = TAILLES[portrait ? "portrait" : "paysage"], places = Object.fromEntries(IDS_PLANETES.map((id) => [id, { x: d.places[id][0], y: d.places[id][1], r: RAYONS_KM[id] * d.parKm }]));
    return {
      // les quatre petites se perdraient parmi les étoiles : un rond autour de chacune
      vue: d.vue, decor: fond("espace/fond", d.vue, "milieu") + IDS_PLANETES.map((id) => `${places[id].r < 14 ? `<circle class="es-repere" cx="${places[id].x}" cy="${places[id].y}" r="30"/>` : ""}${astreSVG(id, places[id].x, places[id].y, places[id].r)}`).join(""),
      dessus: IDS_PLANETES.map((id) => etiquette(id, places[id].x, places[id].y, places[id].r, d.vue[1])).join(""),
      zones: IDS_PLANETES.map((id) => zonePlanete(places[id], id)),
    };
  }, { cible: o.cible, toucher: o.toucher, noms: NOMS });
}
/** Une planète vue de près, dans un hublot. */
export function hublot(id: string): HTMLElement {
  const c = `es-clip-${++ids}`;
  return h("div", { class: "es-hublot", html: `<svg viewBox="0 0 420 420" role="img" aria-label="Une planète, vue de près"><defs><clipPath id="${c}"><circle cx="210" cy="210" r="196"/></clipPath></defs><circle cx="210" cy="210" r="207" class="es-cercle"/>`
    + `<g clip-path="url(#${c})">${fond("espace/fond", [420, 420], "milieu")}${astreSVG(id, 210, 210, id === "saturne" ? 74 : id === "uranus" ? 112 : 128)}</g><circle cx="210" cy="210" r="196" class="es-verre"/></svg>` });
}

// ---------- Le ciel au-dessus de la maison ----------
const SOL_H = 240;
const sol = (quand: CielId, [W, H]: Vue, cls = "", extra = "") => `<g class="${cls}"${extra}>${calqueSVG(`espace/sol-${quand}`, (W - 1100) / 2, H - SOL_H, 1)}</g>`;
type Objet = { id: string; image: string; x: number; y: number; k: number; formes: Pt[][] };
const nuage = (x: number, y: number, k: number, nuit = false): Objet => ({ id: "nuage", image: nuit ? "nuage-nuit" : "nuage", x, y, k, formes: [rond(x, y + 4 * k, 92 * k, 38 * k)] });
const etoile = (x: number, y: number, r = 27): Objet => ({ id: "etoile", image: "etoile", x, y, k: r, formes: [rond(x, y, r * 0.72)] });
export function objetsDuCiel(ciel: CielId, portrait: boolean): Objet[] {
  if (ciel === "jour") {
    const [s, l, n1, n2, o] = portrait ? [[540, 176, 72], [170, 196, 52], [396, 372, 1.0], [606, 520, 0.8], [196, 470, 1.9]] : [[866, 132, 62], [212, 142, 46], [486, 116, 1.0], [1000, 262, 0.72], [660, 226, 1.8]];
    return [
      { id: "soleil", image: "soleil", x: s[0], y: s[1], k: s[2], formes: [rond(s[0], s[1], s[2])] },
      // la moitié de Lune : on touche ce qu'on voit (son côté droit, et un peu plus)
      { id: "lune", image: "lune-jour", x: l[0], y: l[1], k: l[2], formes: [rond(l[0] + l[2] * 0.38, l[1], l[2] * 0.62, l[2])] },
      nuage(n1[0], n1[1], n1[2]), nuage(n2[0], n2[1], n2[2]),
      { id: "oiseau", image: "oiseau", x: o[0], y: o[1], k: o[2], formes: [rond(o[0], o[1], 27 * o[2], 12 * o[2])] },
    ];
  }
  const [l, f, n] = portrait ? [[548, 196, 78], [300, 330, 1], [560, 560, 0.95]] : [[864, 146, 66], [456, 96, 1], [232, 252, 0.86]];
  const etoiles = (portrait ? [[116, 120], [312, 96], [140, 470], [388, 500], [676, 400]] : [[110, 92], [262, 118], [560, 230], [678, 88], [1016, 246]]).map(([x, y]) => etoile(x, y));
  return [
    { id: "lune", image: "lune-pleine", x: l[0], y: l[1], k: l[2], formes: [rond(l[0], l[1], l[2])] }, ...etoiles,
    { id: "filante", image: "filante", x: f[0], y: f[1], k: f[2], formes: [rond(f[0] + 4, f[1], 100 * f[2], 15 * f[2], -15.9)] }, nuage(n[0], n[1], n[2], true),
  ];
}
function objetSVG(o: Objet): string {
  if (o.id === "nuage") return calqueSVG(`espace/${o.image}`, o.x - 100 * o.k, o.y - 47 * o.k, o.k);
  if (o.id === "oiseau") return calqueSVG("vivant/oiseau-0", o.x - 30 * o.k, o.y - 16 * o.k, o.k);
  if (o.id === "filante") return calqueSVG("vivant/etoile-filante", o.x - 115 * o.k, o.y - 39 * o.k, o.k);
  return astreSVG(o.image, o.x, o.y, o.k);
}
const VUE_CIEL = (portrait: boolean): Vue => (portrait ? [760, 940] : [1100, 560]);
/** Le bas du ciel : les collines et les arbres commencent là, à cette hauteur du bord. */
const HORIZON = 170;
/** Le ciel du jour ou de la nuit, à toucher. */
export function cielScene(ciel: CielId, o: { cible?: string; toucher?: Toucher } = {}): SceneEspace {
  return scene("ciel", ciel === "jour" ? "Le ciel, le jour, au-dessus de la maison" : "Le ciel, la nuit, au-dessus de la maison", (portrait) => {
    const vue = VUE_CIEL(portrait), objets = objetsDuCiel(ciel, portrait), zones: Zone[] = objets.map((x) => ({ id: x.id, formes: x.formes }));
    // chaque étoile est un bouton ; « un nuage » aussi
    return {
      vue, decor: fond(`espace/ciel-${ciel}`, vue, "bas") + objets.map(objetSVG).join("") + sol(ciel, vue), zones,
      // « Touche une étoile » : les petits points du ciel en sont aussi. Un doigt posé sur le ciel, à côté de la Lune, du nuage
      // et des grandes étoiles, en allume une
      avant: ciel !== "nuit" || o.cible !== "etoile" ? undefined : (x, y, svg) => {
        if (x < 0 || y < 0 || x > vue[0] || y > vue[1] - HORIZON || zones.some((z) => distanceZone(z, x, y) <= (z.id === "etoile" ? 24 : 12))) return false;
        if (svg.querySelector(".es-allumee")) return true;
        svg.querySelector(".mc-dessin > g")!.insertAdjacentHTML("beforeend", `<g class="es-allumee" transform="translate(${r1(x)} ${r1(y)})"><g>${astreSVG("etoile", 0, 0, 27)}</g></g>`);
        o.toucher!("etoile", svg.querySelector<SVGGElement>(".es-allumee")!);
        return true;
      },
    };
  }, { cible: o.cible, toucher: o.toucher, noms: Object.fromEntries(CIEL[ciel].map((a) => [a.id, duCiel(ciel, a.id).nom])) });
}

const entre = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Le Soleil que l'enfant fait descendre (la nuit tombe) ou monter (le jour se lève). « voulu » décide du côté : il se
 *  couche à droite, à l'ouest, et se lève à gauche, à l'est, comme quand on regarde vers le sud. f : sa hauteur, de 0
 *  (sous l'horizon) à 1 (en haut).
 *  arrive(etat) : il est tout en bas, ou tout en haut. leve(mieux) : le doigt s'est levé en route, ou n'a fait que toucher
 *  l'écran ; « mieux » : le Soleil s'est rapproché, du bon côté. figer : plus rien ne bouge (l'exercice est réussi). */
export interface SoleilMobile extends SceneEspace { hauteur: () => number; aller: (f: number) => Promise<void>; figer: () => void }
export function soleilMobile(voulu: CielId, o: { arrive: (etat: CielId) => void; leve: (mieux: boolean) => void }): SoleilMobile {
  let f = 0.5, bloque = false, fige = false, poserVue: () => void = () => {};
  const s = scene("mobile", "Le Soleil au-dessus de la maison : fais-le monter ou descendre", (portrait) => {
    const vue = VUE_CIEL(portrait), [W, H] = vue, sens = voulu === "nuit" ? 1 : -1, r = portrait ? 70 : 60;
    const haut = r + 26, bas = H - 40, xHaut = W / 2 + sens * W * (portrait ? 0.04 : 0.09), xBas = W / 2 + sens * W * (portrait ? 0.26 : 0.27);
    const ou = (v: number): [number, number] => { const t = 1 - v; return [xHaut + (xBas - xHaut) * t ** 1.25, haut + (bas - haut) * t]; };
    const etoiles = objetsDuCiel("nuit", portrait).filter((x) => x.id === "etoile").map(objetSVG).join("");
    return {
      vue,
      decor: `${fond("espace/ciel-nuit", vue, "bas")}<g class="es-etoiles">${etoiles}</g>${fond("espace/ciel-soir", vue, "bas", "es-soir")}${fond("espace/ciel-jour", vue, "bas", "es-jour")}`
        + `<g class="es-soleil">${astreSVG("soleil", 0, 0, r)}</g>${sol("nuit", vue)}${sol("jour", vue, "es-sol-jour")}`,
      apres: (svg) => {
        const q = (c: string) => svg.querySelector<SVGElement>(c)!;
        const vers = versDessin(svg);
        poserVue = () => {
          const [x, y] = ou(f);
          q(".es-soleil").setAttribute("transform", `translate(${r1(x)} ${r1(y)})`);
          q(".es-jour").setAttribute("opacity", String(r1(entre(0.36, 0.86, f) * 100) / 100));
          q(".es-soir").setAttribute("opacity", String(r1(entre(0.02, 0.34, f) * 100) / 100));
          q(".es-sol-jour").setAttribute("opacity", String(r1(entre(0.08, 0.66, f) * 100) / 100));
          q(".es-etoiles").setAttribute("opacity", String(r1((1 - entre(0.0, 0.2, f)) * 100) / 100));
        };
        poserVue();
        let dy = 0, de = f;
        new Doigt(svg, {
          vers, actif: () => !bloque && !fige, pas: 1,
          debut: (t) => { de = f; dy = t.pts[0][1] - ou(f)[1]; svg.classList.add("es-tenu"); },
          point: (_t, _a, b) => { f = Math.max(0, Math.min(1, 1 - (b[1] - dy - haut) / (bas - haut))); poserVue(); },
          fin: (t) => {
            svg.classList.remove("es-tenu");
            const p0 = t.pts[0], p1 = t.pts[t.pts.length - 1];
            // un simple appui ne choisit rien : le Soleil reste où il était
            if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 14) { f = de; poserVue(); o.leve(false); return; }
            if (f <= 0.2) void s.aller(0).then(() => o.arrive("nuit"));
            else if (f >= 0.8) void s.aller(1).then(() => o.arrive("jour"));
            else o.leve(voulu === "nuit" ? f < Math.min(de, 0.5) : f > Math.max(de, 0.5));
          },
        });
        const xb = portrait ? 78 : voulu === "nuit" ? 84 : W - 84, y0 = portrait ? H * 0.42 : H * 0.36;
        boutonFleche(svg, xb, y0, FLECHES.haut, "Faire monter le Soleil", () => { if (!bloque && !fige) void s.aller(1).then(() => o.arrive("jour")); });
        boutonFleche(svg, xb, y0 + 116, FLECHES.bas, "Faire descendre le Soleil", () => { if (!bloque && !fige) void s.aller(0).then(() => o.arrive("nuit")); });
      },
    };
  }, { tourne: true }) as SoleilMobile;
  s.hauteur = () => f;
  s.figer = () => { fige = true; };
  s.aller = async (v) => {
    bloque = true;
    await glisser(f, v, 900 * Math.max(0.35, Math.abs(v - f)), (x) => { f = x; poserVue(); }, () => s.el.isConnected);
    bloque = false;
  };
  return s;
}

// ---------- La Terre qui tourne, la Lune qui fait son tour ----------
const rad = (a: number) => (a * Math.PI) / 180;
/** L'angle d'un point autour d'un centre : 0 en haut, dans le sens des aiguilles d'une montre. */
export const angleDe = (x: number, y: number, cx: number, cy: number) => (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
export interface TerreMobile extends SceneEspace { cote: () => CielId | null; tourner: (degres: number) => Promise<void>; figer: () => void }
/** La Terre vue de très haut, au-dessus du pôle Nord ; la maison tourne avec elle, la lumière du Soleil ne bouge pas.
 *  leve : le doigt s'est levé après avoir tourné la Terre (ou une flèche l'a fait) ; appui : il n'a fait que la toucher ;
 *  figer : plus rien ne tourne (l'exercice est réussi : il ne refait pas jour pendant qu'on dit « c'est la nuit »). */
export function terreMobile(depart: CielId, rng: Rng, o: { leve: () => void; appui: () => void }): TerreMobile {
  let bloque = false, fige = false, poserVue: () => void = () => {}, versSoleil = -90;
  // au départ, la maison est du côté voulu, un peu au hasard
  let rot = 0, choisi = false;
  const hasard = (rng.next() - 0.5) * 70;
  const s = scene("terre", "La Terre vue de très haut, une maison posée dessus ; le Soleil éclaire un seul côté", (portrait) => {
    const vue: Vue = portrait ? [760, 940] : [1100, 560], [W] = vue;
    const [sx, sy, sr] = portrait ? [380, 10, 104] : [30, 280, 108], [cx, cy, R] = portrait ? [380, 560, 232] : [676, 286, 196];
    const avant = versSoleil;
    versSoleil = angleDe(sx, sy, cx, cy);
    // l'iPad tourne en plein exercice, et le Soleil change de place : la maison garde son côté
    if (choisi) rot += versSoleil - avant; else { rot = versSoleil + (depart === "jour" ? 0 : 180) + hasard; choisi = true; }
    const k = R / 146, m = 1.0, nuit = `es-nuit-${++ids}`;
    // la nuit : la moitié qui tourne le dos au Soleil ; les rayons : cinq traits en pointillés, jusqu'au bord de la Terre
    const [x1, y1, x2, y2] = portrait ? [0, 0, 0, 1] : [0, 0, 1, 0];
    const maison = (q: string) => calqueSVG(`espace/${q}`, -66 * m, -118 * m, m);
    const rayons = [-2, -1, 0, 1, 2].map((i) => {
      const d = (i * R) / 2.7, bord = Math.sqrt(R * R - d * d) + 22, depart = Math.sqrt(Math.max(0, (sr + 24) ** 2 - (d * 0.62) ** 2));
      return portrait ? `M${r1(sx + d * 0.62)} ${r1(sy + depart)}L${r1(cx + d)} ${r1(cy - bord)}` : `M${r1(sx + depart)} ${r1(sy + d * 0.62)}L${r1(cx - bord)} ${r1(cy + d)}`;
    }).join("");
    return {
      vue,
      decor: `<defs><linearGradient id="${nuit}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset=".45" stop-color="#0B1233" stop-opacity="0"/><stop offset=".56" stop-color="#0B1233" stop-opacity=".62"/><stop offset="1" stop-color="#0B1233" stop-opacity=".76"/></linearGradient></defs>`
        + `${fond("espace/fond", vue, "milieu")}<path class="es-rayons" d="${rayons}"/>${astreSVG("soleil", sx, sy, sr)}`
        + `<g class="es-globe">${calqueSVG("espace/terre-pole", cx - 170 * k, cy - 170 * k, k)}</g><circle cx="${cx}" cy="${cy}" r="${R + 1}" fill="url(#${nuit})"/>`
        + `<g class="es-globe"><g transform="translate(${cx} ${r1(cy - R * 0.9)})">${maison("maison-nuit")}<g class="es-maison-jour">${maison("maison")}</g></g></g>`,
      apres: (svg) => {
        const globes = svg.querySelectorAll<SVGElement>(".es-globe"), jour = svg.querySelector<SVGElement>(".es-maison-jour")!, vers = versDessin(svg);
        poserVue = () => {
          globes.forEach((g) => g.setAttribute("transform", `rotate(${r1(rot)} ${cx} ${cy})`));
          jour.setAttribute("opacity", String(r1(entre(-0.12, 0.16, Math.cos(rad(rot - versSoleil))) * 100) / 100));
        };
        poserVue();
        let a0 = 0, total = 0;
        new Doigt(svg, {
          vers, actif: () => !bloque && !fige, pas: 1,
          debut: (t) => { a0 = angleDe(t.pts[0][0], t.pts[0][1], cx, cy); total = 0; svg.classList.add("es-tenu"); },
          point: (_t, _a, b) => {
            if (Math.hypot(b[0] - cx, b[1] - cy) < R * 0.16) return; // tout près du pôle, l'angle saute
            const a = angleDe(b[0], b[1], cx, cy), d = ecart(a0, a); a0 = a; rot += d; total += d; poserVue();
          },
          fin: () => { svg.classList.remove("es-tenu"); if (Math.abs(total) >= 6) o.leve(); else o.appui(); },
        });
        const y = vue[1] - 74, [xg, xd] = portrait ? [82, W - 82] : [376, W - 124];
        boutonFleche(svg, xg, y, FLECHES.gauche, "Tourner la Terre vers la gauche", () => { if (!bloque && !fige) void s.tourner(-45).then(() => o.leve()); });
        boutonFleche(svg, xd, y, FLECHES.droite, "Tourner la Terre vers la droite", () => { if (!bloque && !fige) void s.tourner(45).then(() => o.leve()); });
      },
    };
  }, { tourne: true }) as TerreMobile;
  s.cote = () => cotePour(rot, versSoleil);
  s.tourner = async (d) => {
    bloque = true;
    await glisser(rot, rot + d, 380 + Math.abs(d) * 3, (v) => { rot = v; poserVue(); }, () => s.el.isConnected);
    bloque = false;
  };
  s.figer = () => { fige = true; };
  return s;
}

export interface OrbiteMobile extends SceneEspace { fait: () => number; avancer: (degres: number) => Promise<void> }
/** Un tour complet, au doigt : la Lune autour de la Terre, ou la Terre autour du Soleil. Vue du dessus, elle tourne dans
 *  le sens inverse des aiguilles d'une montre (c'est le sens des petites flèches) ; dans l'autre sens, on laisse faire. */
export function orbiteMobile(qui: "lune" | "terre", o: { leve: () => void; tour: () => void }): OrbiteMobile {
  let a = 0, fait = 0, bloque = false, gagne = false, poserVue: () => void = () => {};
  const bouge = (d: number) => {
    a += d; fait += d; poserVue();
    if (!gagne && Math.abs(fait) >= 340) { gagne = true; bloque = true; void glisser(fait, Math.sign(fait) * 360, 260, (v) => { a += v - fait; fait = v; poserVue(); }, () => s.el.isConnected).then(() => o.tour()); }
  };
  const s = scene("orbite", qui === "lune" ? "La Terre, et la Lune sur son chemin" : "Le Soleil, et la Terre sur son chemin", (portrait) => {
    const vue: Vue = portrait ? [760, 940] : [1100, 560], [cx, cy] = portrait ? [380, 470] : [600, 280];
    const [R, rc, rm] = qui === "lune" ? (portrait ? [262, 108, 60] : [206, 84, 50]) : portrait ? [282, 118, 58] : [206, 92, 48];
    // la Lune et la Terre sont éclairées par le Soleil : loin à gauche (la Lune), ou au milieu (la Terre)
    const ombre = `es-ombre-${++ids}`, chevrons = [45, 135, 225, 315].map((x) => `<path class="es-chevron" d="M12 -11L-6 0L12 11" transform="rotate(${x} ${cx} ${cy}) translate(${cx} ${cy - R})"/>`).join("");
    return {
      vue,
      decor: `<defs><linearGradient id="${ombre}" x1="0" y1="0" x2="1" y2="0"><stop offset=".48" stop-color="#0B1233" stop-opacity="0"/><stop offset=".62" stop-color="#0B1233" stop-opacity=".62"/><stop offset="1" stop-color="#0B1233" stop-opacity=".72"/></linearGradient></defs>`
        + `${fond("espace/fond", vue, "milieu")}${qui === "lune" ? astreSVG("soleil", portrait ? -52 : -20, cy, portrait ? 92 : 96) : ""}<circle class="es-chemin" cx="${cx}" cy="${cy}" r="${R}"/>${chevrons}<path class="es-trace"/>`
        + (qui === "lune" ? `${astreSVG("terre", cx, cy, rc)}<circle cx="${cx}" cy="${cy}" r="${rc + 1}" fill="url(#${ombre})"/>` : astreSVG("soleil", cx, cy, rc))
        + `<g class="es-astre"><circle class="es-halo" r="${rm + 15}"/>${astreSVG(qui, 0, 0, rm)}<circle class="es-ombre" r="${rm + 1}" fill="url(#${ombre})"/></g>`,
      apres: (svg) => {
        const astre = svg.querySelector<SVGElement>(".es-astre")!, trace = svg.querySelector<SVGElement>(".es-trace")!, noir = svg.querySelector<SVGElement>(".es-ombre")!, vers = versDessin(svg);
        const point = (x: number): [number, number] => [cx + R * Math.sin(rad(x)), cy - R * Math.cos(rad(x))];
        poserVue = () => {
          const [x, y] = point(a);
          astre.setAttribute("transform", `translate(${r1(x)} ${r1(y)})`);
          // autour du Soleil, le côté éclairé de la Terre le regarde toujours
          if (qui === "terre") noir.setAttribute("transform", `rotate(${r1(a - 90)})`);
          const [x0, y0] = point(a - fait), q = Math.min(359.9, Math.abs(fait)), [xm, ym] = point(a - fait / 2);
          trace.setAttribute("d", q < 1 ? "" : `M${r1(x0)} ${r1(y0)}A${R} ${R} 0 0 ${fait > 0 ? 1 : 0} ${r1(xm)} ${r1(ym)}A${R} ${R} 0 0 ${fait > 0 ? 1 : 0} ${r1(x)} ${r1(y)}`);
        };
        poserVue();
        let a0 = 0, pris = false;
        new Doigt(svg, {
          vers, actif: () => !bloque, pas: 1,
          // on attrape l'astre en le touchant (de près) ; ailleurs, le doigt ne prend rien
          debut: (t) => { const [x, y] = point(a), p = t.pts[0]; pris = Math.hypot(p[0] - x, p[1] - y) <= rm * 1.9; a0 = angleDe(p[0], p[1], cx, cy); if (pris) svg.classList.add("es-tenu"); },
          point: (_t, _a, b) => {
            if (!pris || gagne || Math.hypot(b[0] - cx, b[1] - cy) < R * 0.3) return;
            const n = angleDe(b[0], b[1], cx, cy), d = ecart(a0, n); a0 = n; bouge(d);
          },
          fin: () => { svg.classList.remove("es-tenu"); if (!gagne) o.leve(); },
        });
        boutonFleche(svg, portrait ? 380 : 1010, portrait ? 862 : 480, FLECHES.gauche, qui === "lune" ? "Faire avancer la Lune" : "Faire avancer la Terre", () => { if (!bloque && !gagne) void s.avancer(-60); });
      },
    };
  }, { tourne: true }) as OrbiteMobile;
  s.fait = () => Math.abs(fait);
  s.avancer = async (d) => {
    if (gagne) return;
    bloque = true;
    let avant = 0;
    await glisser(0, d, 420, (v) => { const x = v - avant; avant = v; bouge(x); }, () => s.el.isConnected);
    if (!gagne) bloque = false;
  };
  return s;
}

// ---------- Mettre dans l'ordre ----------
export interface Rangement { el: HTMLElement; cartes: () => HTMLElement[]; poser: (id: string) => Promise<void> }
/** Des cases à remplir, de gauche à droite, et des cartes à choisir l'une après l'autre. debut : l'image qui ouvre la
 *  rangée (le Soleil : on part de lui). genre : ses mesures (planetes, voyage ; et, au calendrier, journee, jours…). */
export function rangement(o: { ordre: readonly string[]; cartes: readonly string[]; html: (id: string) => string; nom: (id: string) => string; choisir: (id: string, b: HTMLElement) => void; debut?: string; genre: string }): Rangement {
  let rang = 0;
  const cases = o.ordre.map((_, i) => h("span", { class: `es-case${i ? "" : " courante"}`, "data-case": String(i + 1) }));
  const cartes = o.cartes.map((id) => {
    const b = h("button", { type: "button", class: "card es-carte", "data-t": id, "aria-label": o.nom(id), html: o.html(id) });
    b.addEventListener("click", () => o.choisir(id, b));
    return b;
  });
  const el = h("div", { class: `es-rangement es-${o.genre} n${o.ordre.length}` },
    h("div", { class: "es-cases", role: "img", "aria-label": "Les images déjà rangées" }, ...(o.debut ? [h("span", { class: "es-debut", html: o.debut })] : []), ...cases),
    h("div", { class: "es-cartes" }, ...cartes));
  return {
    el, cartes: () => cartes.filter((b) => !b.classList.contains("rangee")),
    async poser(id) {
      const b = cartes.find((x) => x.dataset.t === id)!, c = cases[rang++];
      c.innerHTML = o.html(id);
      c.classList.remove("courante"); c.classList.add("pleine");
      const de = b.getBoundingClientRect?.(), a = c.getBoundingClientRect?.();
      b.classList.add("rangee"); b.setAttribute("aria-hidden", "true"); b.tabIndex = -1;
      cases[rang]?.classList.add("courante");
      if (!mouvementReduit() && de && a && a.width > 0) {
        const vol = c.firstElementChild?.animate?.([{ transform: `translate(${de.x + de.width / 2 - a.x - a.width / 2}px,${de.y + de.height / 2 - a.y - a.height / 2}px) scale(${Math.min(2.4, de.width / a.width)})` }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.3,.7,.3,1)" });
        await vol?.finished.catch(() => undefined);
      }
    },
  };
}

// ---------- Au début d'une partie : la visite des planètes ----------
export const VISITE = {
  texte: "Voici le Soleil, et ses huit planètes. Touche-les : tu vas entendre leur nom.",
  fin: "Bravo, tu as visité les huit planètes !",
  premiere: "Touche une planète.",
  encore: "Touche une autre planète.",
};
/** Avant le premier exercice sur les planètes : l'enfant les touche, dans l'ordre qu'il veut, et chacune dit son nom et
 *  un fait. Rien n'est noté ; le bouton passe à la suite, et la visite finie, on y va. */
export function visite(dire: (t: string) => Promise<void>): ScenePartie {
  const vues = new Set<string>();
  let finir: () => void = () => {}, fini = false;
  const fin = new Promise<void>((r) => { finir = () => { fini = true; r(); }; });
  const dit = (id: string) => `${Maj(ASTRE[id].nom)}. ${ASTRE[id].fait}`;
  const voir = (id: string, b?: SVGGElement) => {
    if (fini) return;
    sfx.tap();
    if (b) s.marquer(b);
    s.boutons(id).forEach((x) => glow(x, false));
    s.nommer(id);
    if (id !== "soleil") vues.add(id);
    const complet = vues.size >= IDS_PLANETES.length;
    void dire(dit(id)).then(async () => { if (complet && !fini && s.el.isConnected) { fini = true; await dire(VISITE.fin); finir(); } });
  };
  const s = systeme({ toucher: (id, b) => voir(id, b), soleil: true });
  const bouton = h("button", { type: "button", class: "round ok es-suite", "aria-label": "J'ai fini la visite", html: icon("check", "#fff", 3) });
  bouton.addEventListener("click", () => { sfx.tap(); finir(); });
  const reste = () => IDS_PLANETES.find((id) => !vues.has(id));
  return {
    nom: "visite-planetes", el: h("div", { class: "es-cadre es-visite" }, s.el, bouton), fin, texte: VISITE.texte,
    astuce: "laissez-le toucher dans l'ordre qu'il veut, et répétez le nom avec lui.",
    indice(etape) {
      const id = reste();
      if (!id) { finir(); return ""; }
      if (etape >= 4) { voir(id); return ""; }
      s.boutons(id).forEach((b) => glow(b));
      return vues.size ? VISITE.encore : VISITE.premiere;
    },
  };
}

// ---------- À la fin d'une partie : le compte à rebours ----------
export const NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq"];
export const REBOURS = {
  texte: (n: number) => `Compte à rebours ! Touche les nombres, du plus grand au plus petit : ${NOMBRES[n]}, puis ${NOMBRES[n - 1]}…`,
  nombre: (n: number) => `${Maj(NOMBRES[n])} !`,
  cherche: (n: number) => `Cherche le ${NOMBRES[n]}.`,
  depart: "Décollage !",
};
const ATTENTE = 14000;
/** La fusée de Nova attend sur l'île ; l'enfant compte à l'envers en touchant les nombres, et elle décolle. Rien n'est
 *  noté : un nombre trop tôt redit celui qu'on cherche ; sans un geste, la scène continue toute seule. */
export function compteARebours(rng: Rng, de: number, dire: (t: string) => Promise<void>): ScenePartie {
  let n = de, minuteur: ReturnType<typeof setTimeout> | undefined, finir: () => void = () => {}, parti = false;
  const fin = new Promise<void>((r) => { finir = r; });
  const s = scene("rebours", "La fusée de Nova sur son pas de tir, à la tombée de la nuit", (portrait) => {
    const vue = VUE_CIEL(portrait), [W, H] = vue, x = portrait ? 380 : 290, y = H - 40, k = portrait ? 1.25 : 1.06;
    const etoiles = objetsDuCiel("nuit", portrait).filter((q) => q.id === "etoile").map(objetSVG).join("");
    return {
      vue,
      decor: `${fond("espace/ciel-nuit", vue, "bas")}<g class="es-etoiles">${etoiles}</g>${fond("espace/ciel-soir", vue, "bas", "es-soir")}${sol("nuit", vue)}`
        + calqueSVG("espace/pas-de-tir", x - 118 * k, y - 254 * k, k)
        + `<g class="es-decolle"><g class="es-feu">${calqueSVG("fetes/flamme", x + 8 * k - 24 * k, y - 26 * k, (48 * k) / (image("fetes/flamme")?.cadre?.[0] ?? 48))}</g>${calqueSVG("espace/fusee", x + 8 * k - 75 * k, y - 20 * k - 236 * k, k)}</g>`
        + `<g class="es-fumees">${[[-86, 6, 1.5], [-40, 16, 1.9], [8, 20, 2.1], [56, 16, 1.9], [100, 6, 1.5]].map(([dx, dy, q], i) => `<g class="es-fumee f${i}">${calqueSVG("vivant/bouffee", x + dx * k - 30 * q * k, y - 14 * k + dy - 28 * q * k, q * k)}</g>`).join("")}</g>`,
      zones: [],
    };
  });
  const ordre = Array.from({ length: de }, (_, i) => de - i), melange = de > 3 ? rng.shuffle(ordre) : ordre;
  const boutons = melange.map((v) => {
    const b = h("button", { type: "button", class: "es-nombre", "data-nombre": String(v), "aria-label": NOMBRES[v] }, String(v));
    b.addEventListener("click", () => appuyer(v, b));
    return b;
  });
  const el = h("div", { class: "es-cadre es-lancement" }, s.el, h("div", { class: "es-nombres", role: "group", "aria-label": "Les nombres du compte à rebours" }, ...boutons));
  const bon = () => boutons.find((b) => b.dataset.nombre === String(n));
  const attendre = () => {
    clearTimeout(minuteur);
    // (pas pendant « Revenir à la carte ? »)
    minuteur = setTimeout(() => { if (!el.isConnected || parti) return; if (recouverte(el)) { attendre(); return; } const b = bon(); if (!b) return; if (b.classList.contains("glow")) appuyer(n, b); else { glow(b); void dire(REBOURS.cherche(n)); attendre(); } }, ATTENTE);
  };
  function appuyer(v: number, b: HTMLElement) {
    if (parti || b.classList.contains("dit")) return;
    if (v !== n) { sfx.soft(); void dire(`${REBOURS.nombre(v)} ${REBOURS.cherche(n)}`); attendre(); return; }
    glow(b, false); b.classList.add("dit"); b.setAttribute("aria-disabled", "true");
    sfx.hop();
    const dit = dire(REBOURS.nombre(v));
    if (--n > 0) { attendre(); return; }
    parti = true; clearTimeout(minuteur);
    void dit.then(() => decoller());
  }
  async function decoller() {
    if (!el.isConnected) { finir(); return; }
    sfx.rumble(1.6);
    s.el.classList.add("part"); el.classList.add("parti");
    void dire(REBOURS.depart);
    await new Promise((r) => setTimeout(r, mouvementReduit() ? 1400 : 3600));
    finir();
  }
  attendre();
  return {
    nom: "compte-a-rebours", el, fin, texte: REBOURS.texte(de),
    astuce: "comptez à l'envers avec lui, en montrant vos doigts qui se plient un par un.",
    indice(etape) {
      const b = bon();
      if (!b) return "";
      if (etape >= 4) { appuyer(n, b); return ""; }
      if (etape >= 2) glow(b);
      return REBOURS.cherche(n);
    },
  };
}

export const ESPACE_SCENE_CSS = `
.es-cadre{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:stretch;justify-content:center;gap:max(12px,calc(var(--u) * 22))}
.es-scene{position:relative;flex:1 1 0;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center}
.es-svg{overflow:visible}
.es-mobile .es-svg{touch-action:none;cursor:grab}
.es-mobile .es-svg.es-tenu{cursor:grabbing}
.es-bord{fill:none;stroke:#E2CBA6;stroke-width:4}
.es-ligne{fill:none;stroke:#8FA0DE;stroke-opacity:.5;stroke-width:2;stroke-dasharray:2 9;stroke-linecap:round}
.es-nom{opacity:0;transition:opacity var(--duree-moyen,.3s) ease-out}
.es-nom.vu{opacity:1}
.es-nom rect{fill:#FFFDF8;stroke:#E2CBA6;stroke-width:2}
.es-allumee>g{transform-box:fill-box;transform-origin:50% 50%;animation:es-allume .4s cubic-bezier(.3,1.4,.5,1) both}
@keyframes es-allume{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}
.es-nom text{font:400 27px Andika,'Avenir Next',ui-rounded,system-ui,sans-serif;fill:#273043;text-anchor:middle}
.es-fleche{cursor:pointer;-webkit-tap-highlight-color:transparent}
.es-fleche circle{fill:#FFF8EC;stroke:#E2CBA6;stroke-width:3}
.es-fleche path{fill:none;stroke:#33439A;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.es-fleche:focus{outline:none}
.es-fleche:focus-visible circle{stroke:#12737B;stroke-width:7}
.es-fleche.glow{animation:none}
.es-fleche.glow circle{stroke:#C27A00;stroke-width:9;animation:mc-luit 1.6s ease-in-out infinite alternate}
.es-fleche:active circle{fill:#F3E7D3}
.stage.ecoute .es-fleche{opacity:.5}
.es-rayons{fill:none;stroke:#FFD97A;stroke-width:6;stroke-linecap:round;stroke-dasharray:1 17;opacity:.8}
.es-repere{fill:rgba(199,208,246,.08);stroke:#A9B6E6;stroke-width:2;stroke-dasharray:3 7;stroke-linecap:round}
.es-halo{fill:rgba(255,253,244,.16);stroke:#FFE9A8;stroke-width:3;stroke-dasharray:3 9;stroke-linecap:round}
.es-tenu .es-halo{fill:rgba(255,253,244,.3)}
.es-chemin{fill:none;stroke:#8FA0DE;stroke-opacity:.5;stroke-width:9;stroke-linecap:round}
.es-trace{fill:none;stroke:#FFC145;stroke-width:9;stroke-linecap:round}
.es-chevron{fill:none;stroke:#C7D0F6;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.es-hublot{flex:none;width:max(240px,calc(var(--u) * 430));aspect-ratio:1;display:flex}
.es-hublot svg{display:block;width:100%;height:100%}
.es-cercle{fill:#C9BDE0;stroke:#8A7FA8;stroke-width:3}
.es-verre{fill:none;stroke:#6C5F8E;stroke-width:4}
.es-suite{align-self:center;flex:none;width:max(84px,calc(var(--u) * 104));height:max(84px,calc(var(--u) * 104))}
.es-visite{flex-direction:column;align-items:center}
.es-visite .es-scene{width:100%}
.es-rangement{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:max(10px,calc(var(--u) * 20))}
.es-cases{display:flex;align-items:center;justify-content:center;gap:max(8px,calc(var(--u) * 14));max-width:100%}
.es-case{flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border:max(3px,calc(var(--u) * 4)) dashed #A9B6E6;border-radius:max(16px,calc(var(--u) * 24));background:rgba(255,253,248,.7)}
.es-case.courante{border-color:#B87300;border-style:solid;background:#FFFDF8}
.es-case.pleine{border-style:solid;border-color:transparent;background:none}
.es-case img,.es-debut img,.es-carte img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.es-debut{flex:none;display:block}
.es-planetes .es-cases{padding:max(8px,calc(var(--u) * 12)) max(14px,calc(var(--u) * 24));border-radius:max(24px,calc(var(--u) * 40));background:#1C2657}
.es-planetes .es-case{border-color:#7F8FD0;background:rgba(255,255,255,.06);border-radius:50%}
.es-planetes .es-case.courante{border-color:#FFC145;background:rgba(255,193,69,.14)}
.es-planetes .es-case.pleine{border-color:transparent;background:none;border-radius:0}
.es-planetes.n4 .es-case,.es-planetes.n4 .es-debut{width:max(96px,calc(var(--u) * 146));height:max(96px,calc(var(--u) * 146))}
.es-planetes.n8 .es-case,.es-planetes.n8 .es-debut{width:max(60px,calc(var(--u) * 92));height:max(60px,calc(var(--u) * 92))}
.es-cartes{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:max(10px,calc(var(--u) * 18))}
.es-planetes .es-carte{width:max(104px,calc(var(--u) * 170));height:max(104px,calc(var(--u) * 170));background:#1C2657;border-color:#A9B6E6}
.es-planetes.n8 .es-carte{width:max(84px,calc(var(--u) * 112));height:max(84px,calc(var(--u) * 112));padding:max(6px,calc(var(--u) * 9))}
.es-voyage .es-case{width:max(150px,calc(var(--u) * 232));aspect-ratio:300/220;padding:0;overflow:hidden}
.es-voyage .es-case img,.es-voyage .es-carte img{border-radius:max(10px,calc(var(--u) * 16))}
.es-voyage .es-carte{width:max(160px,calc(var(--u) * 256));height:auto;aspect-ratio:300/220;padding:max(6px,calc(var(--u) * 9))}
.es-carte.rangee{visibility:hidden}
.es-rangee{display:flex;align-items:center;justify-content:center;gap:max(4px,calc(var(--u) * 8));padding:max(10px,calc(var(--u) * 16)) max(14px,calc(var(--u) * 24));border-radius:max(24px,calc(var(--u) * 44));background:#1C2657;max-width:100%;box-sizing:border-box}
.es-rangee span{flex:0 1 auto;display:flex;align-items:center;justify-content:center;width:max(66px,calc(var(--u) * 106));aspect-ratio:1}
.es-rangee img{display:block;width:100%;height:100%;object-fit:contain}
.es-rangee .es-manque{box-sizing:border-box;border:max(3px,calc(var(--u) * 5)) dashed #FFC145;border-radius:50%;background:rgba(255,193,69,.14);color:#FFE9A8;font:800 max(34px,calc(var(--u) * 58))/1 var(--police-titre)}
.es-rangee .es-manque.pleine{border-color:transparent;background:none}
.es-reponses .pickcard{background:#1C2657;border-color:#A9B6E6}
.es-reponses img,.es-images img{display:block;width:100%;height:100%;object-fit:contain}
.es-images .pickcard{width:max(150px,calc(var(--u) * 262));height:max(136px,calc(var(--u) * 236))}
.es-reponses .pickcard{width:max(130px,calc(var(--u) * 226));height:max(120px,calc(var(--u) * 204))}
.es-images .pickcard.es-nuit{background:#1C2657;border-color:#A9B6E6}
.es-moments .card{width:max(200px,calc(var(--u) * 380));height:auto;aspect-ratio:260/190;padding:max(8px,calc(var(--u) * 12))}
.es-moments img{display:block;width:100%;height:100%;border-radius:max(10px,calc(var(--u) * 18));object-fit:cover}
.es-colonne{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:max(12px,calc(var(--u) * 24))}
.es-nombres{flex:none;align-self:center;display:grid;grid-template-columns:repeat(2,auto);gap:max(12px,calc(var(--u) * 20))}
.es-nombre{width:max(86px,calc(var(--u) * 124));height:max(86px,calc(var(--u) * 124));border-radius:50%;border:max(4px,calc(var(--u) * 6)) solid #E0A92E;background:radial-gradient(circle at 36% 30%,#FFE9A8,#FFC145);color:#273043;font:800 max(44px,calc(var(--u) * 68))/1 var(--police-titre);padding:0;transition:transform .2s,opacity .3s}
.es-nombre.dit{opacity:.28;transform:scale(.86)}
.es-lancement.parti .es-nombres{visibility:hidden}
.es-feu,.es-fumee{opacity:0}
.es-fumee{transform-box:fill-box;transform-origin:50% 60%}
.es-rebours .es-soir{transition:opacity 2.6s ease-in}
.part .es-feu{opacity:1}
.part .es-soir{opacity:0}
.part .es-decolle{animation:es-decolle 3.2s cubic-bezier(.6,0,.9,.55) .35s both}
@keyframes es-decolle{0%{transform:translateY(0)}100%{transform:translateY(-1100px)}}
.part .es-fumee{animation:es-fumee 2.6s ease-out both}
.part .f0,.part .f4{animation-delay:.35s}
.part .f1,.part .f3{animation-delay:.18s}
@keyframes es-fumee{0%{opacity:0;transform:scale(.3)}22%{opacity:1}70%{opacity:.9;transform:scale(1.5)}100%{opacity:0;transform:scale(1.9)}}
@media (orientation:portrait){
.es-planetes .es-cartes{max-width:max(480px,calc(var(--u) * 720))}
.es-planetes.n8 .es-carte{width:max(120px,calc(var(--u) * 156));height:max(120px,calc(var(--u) * 156))}
.es-planetes.n8 .es-case,.es-planetes.n8 .es-debut{width:max(54px,calc(var(--u) * 72));height:max(54px,calc(var(--u) * 72))}
.es-planetes.n8 .es-cases,.es-planetes.n4 .es-cases{gap:max(4px,calc(var(--u) * 8));padding-left:max(8px,calc(var(--u) * 12));padding-right:max(8px,calc(var(--u) * 12))}
.es-planetes.n4 .es-case,.es-planetes.n4 .es-debut{width:max(88px,calc(var(--u) * 132));height:max(88px,calc(var(--u) * 132))}
.es-planetes.n4 .es-cartes{max-width:max(330px,calc(var(--u) * 480))}
.es-planetes.n4 .es-carte{width:max(150px,calc(var(--u) * 218));height:max(150px,calc(var(--u) * 218))}
.es-voyage .es-case{width:max(140px,calc(var(--u) * 178))}
.es-voyage .es-carte{width:max(230px,calc(var(--u) * 348))}
.es-rangee{gap:2px;padding-left:max(8px,calc(var(--u) * 12));padding-right:max(8px,calc(var(--u) * 12))}
.es-rangee span{width:max(58px,calc(var(--u) * 82))}
.es-moments{flex-direction:column;align-items:center}
.es-moments .card{width:max(260px,calc(var(--u) * 460))}
.es-lancement{flex-direction:column}
.es-lancement .es-scene{width:100%}
.es-nombres{display:flex;justify-content:center;gap:max(8px,calc(var(--u) * 12))}
.es-nombre{width:max(80px,calc(var(--u) * 112));height:max(80px,calc(var(--u) * 112))}
.es-hublot{width:max(280px,calc(var(--u) * 450))}
}
@media (prefers-reduced-motion:reduce){.es-nom,.es-nombre,.es-rebours .es-soir{transition:none}.es-fleche.glow circle,.part .es-fumee,.es-allumee>g{animation:none}.part .es-decolle{animation:none;opacity:0}.part .es-fumee{opacity:.9}}
`;
