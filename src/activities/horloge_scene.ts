// « L'horloge de Nova » (livraison 6, lot 4) : ce que l'enfant voit et tourne.
//   horlogeHTML : une horloge à aiguilles (les cartes, les questions) ; reveilHTML : un réveil, l'heure en chiffres ;
//   horlogeMobile : l'enfant met les aiguilles à l'heure, puis fait sonner la cloche ; reveilMobile : la même chose, en chiffres ;
//   tourMobile : la grande aiguille fait un tour, un demi-tour, un quart de tour, et la petite avance ;
//   decouverte, coucou : les scènes du début et de la fin d'une partie (rien n'est noté).
// La petite aiguille est orange et courte, la grande bleue et longue ; les numéros ne sont jamais cachés par une aiguille.
// Tout ce qui se fait au doigt se fait aussi avec un bouton (clavier, VoiceOver, petits doigts).
import type { Rng } from "../core";
import { activable } from "../design/marionnette";
import { calqueSVG } from "../design/dessins";
import { Doigt, mainPosee } from "../doigt";
import { ecart } from "../espace";
import type { ScenePartie } from "../host";
import { sfx, speech } from "../services";
import { angles, auPas, decrite, depuisMinutes, diteAiguilles, ecrite, grandePosee, lue, minutesDe, nombreDit, petiteLachee } from "../temps";
import { glow, h, icon } from "../ui";
import type { Zone } from "../zones";
import { Maj, recouverte, versDessin } from "./corps_scene";
import { FLECHES, angleDe, boutonFleche, fond, glisser, scene, type SceneEspace } from "./espace_scene";

const r1 = (n: number) => Math.round(n * 10) / 10;
const rad = (a: number) => (a * Math.PI) / 180;
// Le cadran est un carré de 600, son milieu en (300, 300) ; les aiguilles s'arrêtent avant les numéros.
const M = 300, NUMEROS = 203;
/** Le pivot de chaque aiguille dans son image, et sa longueur (scripts/illustration/temps.py). */
const AIGUILLE = { petite: { x: 40, y: 130, l: 106 }, grande: { x: 30, y: 200, l: 170 } } as const;
export type Aiguille = keyof typeof AIGUILLE;

const placeNumero = (n: number): [number, number] => [M + NUMEROS * Math.sin(rad(n * 30)), M - NUMEROS * Math.cos(rad(n * 30))];
const numerosSVG = Array.from({ length: 12 }, (_, i) => { const [x, y] = placeNumero(i + 1); return `<text class="ho-numero" data-numero="${i + 1}" x="${r1(x)}" y="${r1(y + 22)}">${i + 1}</text>`; }).join("");
const aiguilleSVG = (q: Aiguille, a: number, cls = "") => `<g class="ho-${q} ${cls}" transform="rotate(${r1(a)} ${M} ${M})">${calqueSVG(`temps/${q}`, M - AIGUILLE[q].x, M - AIGUILLE[q].y, 1)}</g>`;
/** Une horloge à l'heure t. seule : la petite aiguille toute seule (niveau 1). */
export function cadranSVG(t: string, seule = false): string {
  const a = angles(t);
  return `${calqueSVG("temps/cadran", 0, 0, 1)}${numerosSVG}${aiguilleSVG("petite", a.petite)}${seule ? "" : aiguilleSVG("grande", a.grande)}${calqueSVG("temps/pivot", M - 30, M - 30, 1)}`;
}
export const horlogeHTML = (t: string, seule = false) => `<svg class="ho-svg" viewBox="0 0 600 600" aria-hidden="true">${cadranSVG(t, seule)}</svg>`;

// ---------- Le réveil ----------
const chiffresSVG = (t: string) => `<text class="ho-ecran" x="280" y="243"><tspan class="ho-h">${t.slice(0, 2)}</tspan><tspan class="ho-pp">:</tspan><tspan class="ho-m">${t.slice(3)}</tspan></text>`;
const reveilSVG = (t: string) => `${calqueSVG("temps/reveil", 0, 0, 1)}${chiffresSVG(t)}`;
export const reveilHTML = (t: string) => `<svg class="ho-svg" viewBox="0 0 560 380" aria-hidden="true">${reveilSVG(t)}</svg>`;

// ---------- La cloche : « c'est prêt » ----------
function boutonCloche(svg: SVGSVGElement, x: number, y: number, k: number, action: () => void): SVGGElement {
  svg.insertAdjacentHTML("beforeend", `<g class="ho-cloche" role="button" aria-label="C'est prêt : fais sonner la cloche" transform="translate(${x} ${y})"><circle class="ho-rond" r="${r1(124 * k)}"/><g class="ho-battant">${calqueSVG("temps/cloche", -100 * k, -112 * k, k)}</g><g transform="translate(${r1(82 * k)} ${r1(78 * k)})"><circle class="ho-coche" r="31"/><path class="ho-ok" d="M-13 1L-4 11L14 -10"/></g></g>`);
  const g = svg.lastElementChild as SVGGElement;
  activable(g);
  g.addEventListener("pointerdown", (e) => e.stopPropagation());
  g.addEventListener("click", (e) => {
    e.stopPropagation(); sfx.cloche();
    g.classList.remove("sonne"); void (g as unknown as HTMLElement).getBoundingClientRect?.(); g.classList.add("sonne");
    action();
  });
  return g;
}

export interface Reglable extends SceneEspace {
  /** l'heure affichée, « hh:mm » (à aiguilles : de 01:00 à 12:59) */
  heure: () => string;
  aller: (t: string) => Promise<void>;
  figer: () => void;
  /** l'aide : le numéro à viser s'allume ; les aiguilles en pointillé montrent la réponse */
  numero: (n: number) => void;
  fantome: (t: string) => void;
}
// ---------- L'horloge à régler ----------
/** Le doigt compte jusqu'au bord du cadran : à côté (la cloche, une flèche, un pouce qui tient l'iPad), rien ne bouge. */
const BORD = 304;
/** L'enfant prend une aiguille (la petite change l'heure, la grande les minutes, et la petite avance avec elle), ou touche un
 *  numéro : l'aiguille y va. Quand les deux aiguilles bougent, un numéro où la grande peut se poser est pour elle (le douze et le
 *  six ; et, aux quarts d'heure, le trois et le neuf) ; les autres sont pour la petite.
 *  change : une aiguille vient de se poser. cloche : l'enfant dit que c'est prêt (jugé quand l'aiguille a fini de glisser).
 *  pourPetite : Plume vient de dire de mettre la petite ; tous les numéros sont pour elle. */
export function horlogeMobile(o: { depart: string; pas: number; seule?: boolean; change?: (t: string) => void; cloche?: () => void; pourPetite?: () => boolean }): Reglable {
  // tour : le mouvement en cours (un doigt l'arrête) ; attente : les appuis sur les flèches qui arrivent pendant ce mouvement
  let n = minutesDe(o.depart), bloque = false, fige = false, tour = 0, attente = 0, sonnerie = false, montrer: (petite: number, grande: number) => void = () => {};
  // posee : où l'enfant a lâché la petite aiguille (l'angle de son doigt), tant que rien d'autre ne l'a bougée
  let vise = 0, reponse = "", posee: number | null = null;
  const vue = () => montrer(n / 2, (n % 60) * 6), deux = !o.seule && o.pas < 60;
  const heure = () => depuisMinutes(auPas(n, o.pas)), nom = (svg: Element | null) => svg?.setAttribute("aria-label", `Une grande horloge à régler : ${decrite(heure(), o.seule)}`);
  const s = scene("horloge", "Une grande horloge à régler", (portrait) => {
    const v = portrait ? ([760, 940] as const) : ([1100, 560] as const), [cx, cy, k] = portrait ? [380, 372, 1.2] : [420, 280, 0.9];
    return {
      vue: v,
      decor: `${fond("temps/mur", v, "milieu")}<g class="ho-horloge" transform="translate(${r1(cx - M * k)} ${r1(cy - M * k)}) scale(${k})">${cadranSVG(o.depart, o.seule)}<g class="ho-fantomes"></g></g>`,
      apres: (svg) => {
        const petite = svg.querySelector<SVGElement>(".ho-petite")!, grande = svg.querySelector<SVGElement>(".ho-grande"), vers = versDessin(svg);
        montrer = (a, b) => { petite.setAttribute("transform", `rotate(${r1(a)} ${M} ${M})`); grande?.setAttribute("transform", `rotate(${r1(b)} ${M} ${M})`); };
        // l'iPad a tourné pendant que le doigt tenait une aiguille : elle se pose sur son cran
        if (!bloque) n = auPas(n, o.pas);
        vue(); nom(svg);
        let prise: Aiguille = "petite", a0 = 0, avant = n, saut = n;
        const angle = (p: readonly [number, number]) => angleDe(p[0], p[1], cx, cy), rayon = (p: readonly [number, number]) => Math.hypot(p[0] - cx, p[1] - cy) / k;
        // laquelle des deux ? celle qui est sous le doigt ; sinon, sur un numéro où la grande peut se poser, la grande
        const laquelle = (p: readonly [number, number]): Aiguille => {
          if (!deux) return "petite";
          const d = rayon(p), a = angle(p), dp = Math.abs(ecart(n / 2, a)), dg = Math.abs(ecart((n % 60) * 6, a));
          if (d <= 142) return dg < dp && dg < 30 ? "grande" : "petite";
          if (dg < 20) return "grande";
          if ((dp < 14 && d < 168) || o.pourPetite?.()) return "petite";
          const cran = o.pas * 6;
          return Math.abs(ecart(Math.round(a / cran) * cran, a)) <= 15 ? "grande" : "petite";
        };
        const suivre = (p: readonly [number, number]) => {
          if (rayon(p) < 30) return; // tout près du milieu, l'angle saute
          const a = angle(p);
          if (prise === "petite") { a0 = a; montrer(a, (n % 60) * 6); } else { n = (n + ecart((n % 60) * 6, a) / 6 + 720) % 720; vue(); }
        };
        new Doigt(svg, {
          // la cloche a sonné pendant que l'aiguille glissait : on la juge d'abord
          vers, actif: (e) => !fige && !sonnerie && rayon(vers(e)) < BORD, pas: 1,
          preferer: (p, _i, t, quand) => rayon(p) < BORD && mainPosee(t, quand),
          annule: () => { n = avant; vue(); svg.classList.remove("es-tenu"); },
          debut: (t) => {
            if (bloque) { tour++; bloque = false; attente = 0; n = auPas(but, o.pas); } // il glissait encore : il y est
            avant = n;
            const p = t.pts[0];
            prise = laquelle(p); a0 = n / 2; svg.classList.add("es-tenu");
            // posée d'un coup ailleurs, la grande garde l'heure en cours : du douze au six, trois heures et demie, pas deux heures et demie
            // (et si l'enfant vient de poser la petite, elle reste la plus proche de là où il l'a mise : la petite sur le quatre,
            // puis la grande sur le neuf, c'est quatre heures moins le quart)
            if (prise === "grande" && Math.abs(ecart((n % 60) * 6, angle(p))) > 30) {
              const m = ((Math.round(angle(p) / (o.pas * 6)) * o.pas) % 60 + 60) % 60;
              n = posee === null ? grandePosee(n, m * 6) : petiteLachee(posee, m); vue();
            } else suivre(p);
            saut = n;
          },
          point: (_t, _a, b) => suivre(b),
          fin: (t) => {
            svg.classList.remove("es-tenu");
            const glisse = Math.abs(ecart(saut / 2, n / 2)) > 1;
            // Plume parle de la petite, et l'enfant touche le numéro où la grande se trouve déjà
            if (prise === "grande" && !glisse && o.pourPetite?.()) { prise = "petite"; a0 = (angle(t.pts[0]) + 360) % 360; }
            if (prise === "petite") { posee = a0; void poser(a0 * 2, petiteLachee(a0, Math.round(n % 60)), prise); return; }
            if (glisse) posee = null;
            void poser(n, Math.round(n / o.pas) * o.pas, prise);
          },
        });
        if (o.cloche) boutonCloche(svg, portrait ? 380 : 934, portrait ? 836 : 200, portrait ? 0.72 : 0.96, () => { if (fige) return; if (bloque) sonnerie = true; else o.cloche!(); });
        const [xg, xd, y] = portrait ? [112, 648, 838] : [866, 1002, 446];
        boutonFleche(svg, xg, y, FLECHES.gauche, "Reculer l'aiguille", () => avancer(-1));
        boutonFleche(svg, xd, y, FLECHES.droite, "Avancer l'aiguille", () => avancer(1));
        if (vise) s.numero(vise);
        if (reponse) s.fantome(reponse);
      },
    };
  }, { tourne: true }) as Reglable;
  let but = n;
  const avancer = (k: number) => { if (fige || sonnerie) return; posee = null; attente += k; if (!bloque) void poser(n, n); };
  /** De « de » à « a » (en minutes), puis les appuis en attente ; prise : l'aiguille lâchée se pose, l'autre ne bouge pas. */
  async function poser(de: number, a: number, prise?: Aiguille) {
    const moi = ++tour, g = (n % 60) * 6;
    bloque = true;
    for (;;) {
      if (attente) { a = auPas(a, o.pas) + attente * o.pas; attente = 0; }
      but = a;
      // la petite, prise à la main, prend le chemin le plus court
      if (prise === "petite") a = de + ecart(de / 2, a / 2) * 2;
      await glisser(de, a, prise ? 160 : 240 + Math.min(180, Math.abs(a - de)) * 3, (x) => { if (prise === "petite") montrer(x / 2, g); else { n = ((x % 720) + 720) % 720; vue(); } }, () => s.el.isConnected && moi === tour);
      if (moi !== tour) return; // un doigt l'a reprise
      n = auPas(but, 1); vue();
      if (!s.el.isConnected) return;
      if (prise) sfx.tap();
      if (!attente) break;
      de = a = n; prise = undefined;
    }
    bloque = false; nom(s.el.querySelector(".es-svg"));
    if (!fige) o.change?.(s.heure());
    if (sonnerie) { sonnerie = false; if (!fige) o.cloche?.(); }
  }
  s.heure = heure;
  s.aller = async (t) => { await poser(n, n + ecart(n / 2, minutesDe(t) / 2) * 2); };
  s.figer = () => { fige = true; };
  s.numero = (x) => {
    vise = x;
    s.el.querySelectorAll(".ho-vise").forEach((c) => c.remove());
    if (!x) return;
    const [px, py] = placeNumero(x);
    s.el.querySelector(".ho-fantomes")!.insertAdjacentHTML("beforebegin", `<circle class="ho-vise" cx="${r1(px)}" cy="${r1(py)}" r="44"/>`);
  };
  s.fantome = (t) => {
    reponse = t;
    const a = angles(t), trait = (q: Aiguille, d: number) => { const l = AIGUILLE[q].l, w = q === "petite" ? 17 : 11; return `<path class="ho-fantome" d="M${M - w} ${M + 8}L${M - w} ${M - l + 18}L${M} ${M - l}L${M + w} ${M - l + 18}L${M + w} ${M + 8}Z" transform="rotate(${r1(d)} ${M} ${M})"/>`; };
    s.el.querySelector(".ho-fantomes")!.innerHTML = trait("petite", a.petite) + (o.seule ? "" : trait("grande", a.grande));
  };
  return s;
}

// ---------- Les deux aiguilles, à toucher ----------
/** Une horloge dont on touche une aiguille : la petite, ou la grande. */
export function deuxAiguilles(t: string, o: { cible: Aiguille; toucher: (q: Aiguille, b: SVGGElement) => void }): SceneEspace {
  const bande = (q: Aiguille, a: number, k: number, cx: number, cy: number): Zone => {
    // on touche n'importe où le long de l'aiguille ; près du milieu, elles se croisent : la bande n'y commence pas
    const l = AIGUILLE[q].l * k, w = 17 * k, tourner = (x: number, y: number): [number, number] => [cx + x * Math.cos(rad(a)) - y * Math.sin(rad(a)), cy + x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
    return { id: q, formes: [[tourner(-w, -34 * k), tourner(-w, -l), tourner(w, -l), tourner(w, -34 * k)]] };
  };
  return scene("aiguilles", "Une horloge et ses deux aiguilles", (portrait) => {
    const v = portrait ? ([760, 940] as const) : ([1100, 560] as const), [cx, cy, k] = portrait ? [380, 470, 1.24] : [550, 280, 0.9], a = angles(t);
    return {
      vue: v, decor: `${fond("temps/mur", v, "milieu")}<g transform="translate(${r1(cx - M * k)} ${r1(cy - M * k)}) scale(${k})">${cadranSVG(t)}</g>`,
      zones: [bande("petite", a.petite, k, cx, cy), bande("grande", a.grande, k, cx, cy)],
    };
  }, { cible: o.cible, toucher: (id, b) => o.toucher(id as Aiguille, b), noms: { petite: "la petite aiguille", grande: "la grande aiguille" } });
}

// ---------- Un tour, un demi-tour, un quart de tour ----------
export type TourId = "entier" | "demi" | "quart" | "moins";
export const TOURS: Record<TourId, { degres: number; numero: number }> = { entier: { degres: 360, numero: 12 }, demi: { degres: 180, numero: 6 }, quart: { degres: 90, numero: 3 }, moins: { degres: 270, numero: 9 } };
export interface TourMobile extends SceneEspace { fait: () => number; avancer: () => Promise<void> }
/** L'enfant fait tourner la grande aiguille depuis le douze, dans le sens des aiguilles ; la petite avance avec elle, et le
 *  chemin se colorie. Elle ne recule pas derrière le douze. fini : elle est au bon endroit ; leve : le doigt s'est levé
 *  ailleurs (trop tôt, trop loin, ou sans avoir tourné). */
export function tourMobile(depart: string, but: TourId, o: { fini: () => void; leve: (ou: "debut" | "avant" | "apres") => void }): TourMobile {
  const n0 = minutesDe(depart), { degres, numero } = TOURS[but];
  let fait = 0, bloque = false, gagne = false, attente = 0, vue: () => void = () => {};
  const gagner = () => { gagne = true; bloque = true; void glisser(fait, degres, 240, (x) => { fait = x; vue(); }, () => s.el.isConnected).then(() => { if (s.el.isConnected) o.fini(); }); };
  const juger = () => {
    if (gagne) return;
    if (Math.abs(fait - degres) <= 14) gagner(); else o.leve(fait < 8 ? "debut" : fait < degres ? "avant" : "apres");
  };
  const s = scene("tour", "Une horloge : la grande aiguille tourne, et la petite avance", (portrait) => {
    const v = portrait ? ([760, 940] as const) : ([1100, 560] as const), [cx, cy, k] = portrait ? [380, 430, 1.2] : [500, 280, 0.9];
    return {
      vue: v,
      decor: `${fond("temps/mur", v, "milieu")}<g transform="translate(${r1(cx - M * k)} ${r1(cy - M * k)}) scale(${k})">${calqueSVG("temps/cadran", 0, 0, 1)}<path class="ho-secteur"/>${numerosSVG}<circle class="ho-vise ho-but" cx="${r1(placeNumero(numero)[0])}" cy="${r1(placeNumero(numero)[1])}" r="44"/>`
        + `${aiguilleSVG("petite", n0 / 2)}${aiguilleSVG("grande", 0)}${calqueSVG("temps/pivot", M - 30, M - 30, 1)}</g>`,
      apres: (svg) => {
        const petite = svg.querySelector<SVGElement>(".ho-petite")!, grande = svg.querySelector<SVGElement>(".ho-grande")!, secteur = svg.querySelector<SVGElement>(".ho-secteur")!, vers = versDessin(svg);
        vue = () => {
          petite.setAttribute("transform", `rotate(${r1(n0 / 2 + fait / 12)} ${M} ${M})`);
          grande.setAttribute("transform", `rotate(${r1(fait)} ${M} ${M})`);
          const a = Math.min(359.9, fait), R = 166, x = M + R * Math.sin(rad(a)), y = M - R * Math.cos(rad(a));
          secteur.setAttribute("d", a < 1 ? "" : `M${M} ${M}L${M} ${M - R}A${R} ${R} 0 ${a > 180 ? 1 : 0} 1 ${r1(x)} ${r1(y)}Z`);
        };
        vue();
        let a0 = 0;
        new Doigt(svg, {
          vers, actif: (e) => { const [x, y] = vers(e); return !bloque && Math.hypot(x - cx, y - cy) < BORD * k; }, pas: 1,
          preferer: (p, _i, t, quand) => Math.hypot(p[0] - cx, p[1] - cy) < BORD * k && mainPosee(t, quand),
          debut: (t) => { a0 = angleDe(t.pts[0][0], t.pts[0][1], cx, cy); svg.classList.add("es-tenu"); },
          point: (_t, _a, b) => {
            if (gagne || Math.hypot(b[0] - cx, b[1] - cy) < 34 * k) return;
            const a = angleDe(b[0], b[1], cx, cy);
            fait = Math.max(0, Math.min(360, fait + ecart(a0, a))); a0 = a; vue();
            if (but === "entier" && fait >= 346) gagner();
          },
          fin: () => { svg.classList.remove("es-tenu"); juger(); },
        });
        boutonFleche(svg, portrait ? 648 : 880, portrait ? 858 : 440, FLECHES.droite, "Avancer la grande aiguille", () => void s.avancer());
      },
    };
  }, { tourne: true }) as TourMobile;
  s.fait = () => fait;
  /** La flèche : au quart de tour suivant, sans jamais dépasser le but (et elle y ramène l'aiguille allée trop loin). */
  s.avancer = async () => {
    if (gagne) return;
    if (bloque) { attente++; return; }
    bloque = true;
    do {
      const a = fait < degres - 1 ? Math.min(degres, (Math.floor(fait / 90 + 0.02) + 1) * 90) : degres;
      await glisser(fait, a, 480, (x) => { fait = x; vue(); }, () => s.el.isConnected);
    } while (attente-- > 0 && fait < degres - 1 && s.el.isConnected);
    attente = 0;
    if (!gagne && s.el.isConnected) { bloque = false; juger(); }
  };
  return s;
}

// ---------- Le réveil à régler ----------
/** Des flèches de chaque côté : les heures à gauche ; les minutes à droite (minutes : leur pas ; 0, elles restent à zéro).
 *  heures : [la plus petite, la plus grande]. change : une flèche vient de changer l'heure. */
export function reveilMobile(o: { depart: string; minutes: number; heures: readonly [number, number]; change?: (t: string) => void; cloche: () => void }): Reglable {
  let { h: hh, m: mm } = lue(o.depart), fige = false;
  const [bas, haut] = o.heures, texte = () => ecrite(hh, mm), nom = (svg: Element) => svg.setAttribute("aria-label", `Un réveil à régler : ${texte()}`);
  const dire = () => { const t = texte(); s.el.querySelector(".ho-h")!.textContent = t.slice(0, 2); s.el.querySelector(".ho-m")!.textContent = t.slice(3); nom(s.el.querySelector(".es-svg")!); };
  const changer = (dh: number, dm: number) => {
    if (fige) return;
    hh = bas + ((hh - bas + dh + (haut - bas + 1)) % (haut - bas + 1));
    mm = (mm + dm + 60) % 60;
    dire();
    o.change?.(texte());
  };
  const s = scene("reveil", "Un réveil à régler", (portrait) => {
    const v = portrait ? ([760, 940] as const) : ([1100, 560] as const);
    const [x, y, k] = portrait ? [380, 330, o.minutes ? 0.96 : 1.05] : [o.minutes ? 430 : 480, 286, o.minutes ? 0.94 : 1.14], dx = 280 * k, dy = 190 * k;
    return {
      vue: v, decor: `${fond("temps/mur", v, "milieu")}<g transform="translate(${r1(x - dx)} ${r1(y - dy)}) scale(${k})">${reveilSVG(texte())}</g>`,
      apres: (svg) => {
        nom(svg);
        const colonne = (cx: number, quoi: string, dh: number, dm: number) => {
          const [y1, y2] = portrait ? [612, 730] : [214, 346];
          boutonFleche(svg, cx, y1, FLECHES.haut, `Plus : ${quoi}`, () => changer(dh, dm));
          boutonFleche(svg, cx, y2, FLECHES.bas, `Moins : ${quoi}`, () => changer(-dh, -dm));
        };
        colonne(portrait ? (o.minutes ? 236 : 150) : 96, "les heures", 1, 0);
        if (o.minutes) colonne(portrait ? 524 : 764, "les minutes", 0, o.minutes);
        boutonCloche(svg, portrait ? (o.minutes ? 380 : 480) : 962, portrait ? (o.minutes ? 848 : 690) : 280, portrait ? (o.minutes ? 0.62 : 0.9) : o.minutes ? 0.84 : 0.92, () => { if (!fige) o.cloche(); });
      },
    };
  }, { tourne: true }) as Reglable;
  s.el.classList.remove("es-mobile"); // rien ne se tire : des boutons
  s.heure = texte;
  s.aller = async (t) => { ({ h: hh, m: mm } = lue(t)); dire(); };
  s.figer = () => { fige = true; };
  s.numero = () => {};
  s.fantome = () => {};
  return s;
}

// ---------- Avant la première question : la petite aiguille parle ----------
export const DECOUVERTE = {
  texte: "Voici l'horloge de Nova. Fais tourner la petite aiguille : à chaque numéro, elle dit l'heure.",
  encore: "Fais encore tourner la petite aiguille.",
  fin: "Bravo ! La petite aiguille montre l'heure.",
};
export const direHeure = (t: string) => `${Maj(diteAiguilles(t))}.`;
/** L'enfant tourne la petite aiguille où il veut : elle dit l'heure. Quatre heures différentes, et on y va. */
export function decouverte(dire: (t: string) => Promise<void>): ScenePartie {
  const vues = new Set<string>();
  let finir: () => void = () => {}, fini = false;
  const fin = new Promise<void>((r) => { finir = () => { fini = true; r(); }; });
  const s = horlogeMobile({
    depart: "12:00", pas: 60, seule: true,
    change: (t) => {
      if (fini) return;
      vues.add(t);
      const assez = vues.size >= 4;
      void dire(direHeure(t)).then(async () => { if (assez && !fini && s.el.isConnected) { fini = true; s.figer(); await dire(DECOUVERTE.fin); finir(); } });
    },
  });
  const bouton = h("button", { type: "button", class: "round ok es-suite", "aria-label": "J'ai fini de tourner l'aiguille", html: icon("check", "#fff", 3) });
  bouton.addEventListener("click", () => { sfx.tap(); finir(); });
  return {
    nom: "decouverte-horloge", el: h("div", { class: "es-cadre es-visite" }, s.el, bouton), fin, texte: DECOUVERTE.texte,
    astuce: "laissez-le tourner l'aiguille comme il veut, et répétez l'heure avec lui.",
    indice(etape) {
      if (etape >= 4) { const f = Array.from(s.el.querySelectorAll<SVGGElement>(".es-fleche")).pop(); f?.dispatchEvent(new MouseEvent("click", { bubbles: true })); return ""; }
      s.el.querySelectorAll<SVGGElement>(".es-fleche").forEach((f) => glow(f, f.getAttribute("aria-label")!.startsWith("Avancer")));
      return DECOUVERTE.encore;
    },
  };
}

// ---------- À la fin d'une partie : le coucou de Nova ----------
export const COUCOU = {
  texte: "Écoute l'horloge de la tour, et compte ses coups. Puis touche le bon nombre.",
  encore: "Écoute encore, et compte avec tes doigts.",
  bouton: (n: number) => `${Maj(nombreDit(n))}.`,
  oui: (n: number) => `Oui ! ${Maj(nombreDit(n))} coups : il est ${diteAiguilles(ecrite(n))}.`,
  cherche: "Une étoile s'est allumée à chaque coup. Compte les étoiles.",
};
const ENTRE_COUPS = 1050, ATTENTE = 12000;
/** La grande horloge sonne n coups (de 2 à 8), et Nova sort à chaque coup ; l'enfant touche le nombre qu'il a compté. Une
 *  étoile s'allume à chaque coup : sans le son, on peut compter aussi. Dès qu'on parle (une erreur, l'oreille), les coups
 *  s'arrêtent, puis reprennent du premier. Sans un geste, l'horloge sonne encore, puis montre la réponse, puis finit. */
export function coucou(rng: Rng, n: number, dire: (t: string) => Promise<void>, duree = { coup: ENTRE_COUPS, attente: ATTENTE }): ScenePartie {
  // serie : les coups en cours (une autre série, ou une réponse, arrête la précédente) ; allumees : les étoiles
  let finir: () => void = () => {}, trouve = false, serie = 0, allumees = 0, essais = 0, relances = 0, minuteur: ReturnType<typeof setTimeout> | undefined;
  const fin = new Promise<void>((r) => { finir = r; });
  const allumer = (k: number) => { allumees = k; s.el.querySelectorAll<SVGElement>(".ho-etoile").forEach((e) => e.classList.toggle("allumee", Number(e.dataset.coup) <= k)); };
  const s = scene("coucou", "La tour de l'horloge, la nuit", (portrait) => {
    const v = portrait ? ([760, 940] as const) : ([1100, 560] as const), k = portrait ? 1.2 : 0.96, [x, y] = portrait ? [380 - 260 * k, 940 - 700 * k] : [390 - 260 * k, 560 - 590 * k];
    const etoiles = Array.from({ length: n }, (_, i) => { const [ex, ey] = placeEtoile(i, portrait); return `<g class="ho-etoile${i < allumees ? " allumee" : ""}" data-coup="${i + 1}">${calqueSVG("espace/etoile", ex - 50 * 0.92, ey - 50 * 0.92, 0.92)}</g>`; }).join("");
    return {
      vue: v,
      decor: `${fond("espace/ciel-nuit", v, "bas")}<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})">${calqueSVG("temps/tour-dedans", 0, 0, 1)}<g class="ho-nova">${calqueSVG("temps/nova-coucou", 260 - 90, 40, 1)}</g>${calqueSVG("temps/tour", 0, 0, 1)}`
        + `<g transform="translate(${260 - 300 * 0.5} ${392 - 300 * 0.5}) scale(0.5)">${cadranSVG(ecrite(n))}</g></g><g class="ho-etoiles">${etoiles}</g>`,
    };
  });
  const proposes = rng.shuffle([n, ...rng.shuffle([n - 2, n - 1, n + 1, n + 2].filter((x) => x >= 1 && x <= 10)).slice(0, 2)]).sort((a, b) => a - b);
  const boutons = proposes.map((x) => {
    const b = h("button", { type: "button", class: "es-nombre ho-coups", "data-nombre": String(x), "aria-label": Maj(nombreDit(x)) }, String(x));
    b.addEventListener("click", () => repondre(x, b));
    return b;
  });
  const bon = boutons[proposes.indexOf(n)];
  const encore = h("button", { type: "button", class: "round es-suite ho-encore", "aria-label": "Écouter encore l'horloge", html: icon("sound", "#12737B", 2.4) });
  encore.addEventListener("click", () => { if (!trouve) void sonner(); });
  // Nova est dans la tour : l'hôte du coin s'efface
  const el = h("div", { class: "es-cadre es-lancement ho-coucou", "data-sans-hote": "" }, s.el, h("div", { class: "es-nombres ho-nombres", role: "group", "aria-label": "Combien de coups ?" }, ...boutons, encore));
  const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** n coups, l'un après l'autre, quand plus personne ne parle. */
  async function sonner(attente = 350) {
    const moi = ++serie, continuer = () => moi === serie && el.isConnected && !trouve, occupe = () => speech.parle || recouverte(el);
    clearTimeout(minuteur); allumer(0);
    await dormir(attente);
    for (let i = 0; i < n && continuer();) {
      if (occupe()) { // la question, l'oreille, une fenêtre : on attend, et on recommence du premier coup
        i = 0; allumer(0);
        while (continuer() && occupe()) await dormir(150);
        await dormir(400);
        continue;
      }
      sfx.horloge(); allumer(++i);
      const nova = s.el.querySelector<SVGGElement>(".ho-nova");
      nova?.classList.add("sort");
      await dormir(duree.coup * 0.6);
      nova?.classList.remove("sort");
      await dormir(duree.coup * 0.4);
    }
    if (continuer()) relancer();
  }
  /** Plume se tait, les coups aussi, et l'enfant ne fait rien : encore les coups, puis le bon nombre qui brille, puis la fin. */
  function relancer() {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      if (!el.isConnected || trouve) return;
      if (speech.parle || recouverte(el)) { relancer(); return; }
      relances++;
      if (relances === 1) void sonner(); else if (relances === 2) { montrerEtoiles(); glow(bon); relancer(); } else repondre(n, bon);
    }, duree.attente);
  }
  /** Les étoiles des coups, toutes allumées : on les compte. */
  // (une phrase coupée par une autre ne relance rien : la suite est celle de la dernière)
  function montrerEtoiles() { const moi = ++serie; allumer(n); void dire(COUCOU.cherche).then(() => { if (moi === serie && !trouve && el.isConnected) relancer(); }); }
  const ecouterEncore = () => { const moi = ++serie; allumer(0); void dire(COUCOU.encore).then(() => { if (moi === serie && !trouve && el.isConnected) void sonner(600); }); };
  function repondre(x: number, b: HTMLElement) {
    if (trouve) return;
    clearTimeout(minuteur);
    if (x === n) {
      trouve = true; serie++;
      allumer(n);
      boutons.forEach((c) => { glow(c, false); if (c !== b) c.classList.add("dit"); });
      sfx.success();
      void dire(COUCOU.oui(n)).then(finir);
      return;
    }
    essais++; relances = 0;
    sfx.soft(); b.classList.add("dit"); b.setAttribute("aria-disabled", "true"); (b as HTMLButtonElement).disabled = true;
    if (essais > 1) montrerEtoiles(); else ecouterEncore();
  }
  // la consigne d'abord, puis les coups
  setTimeout(() => { if (el.isConnected && !trouve && !serie) void sonner(); }, 900);
  return {
    nom: "coucou", el, fin, texte: COUCOU.texte,
    astuce: "comptez les coups avec lui, sur vos doigts.",
    // l'oreille vient de redire la consigne : l'horloge sonne encore
    relire: () => { if (!trouve && el.isConnected) void sonner(600); },
    indice(etape) {
      if (trouve) return "";
      if (etape >= 4) { repondre(n, bon); return ""; }
      if (etape === 1) { void sonner(600); return COUCOU.encore; }
      if (etape === 3) glow(bon);
      serie++; allumer(n); relancer();
      return COUCOU.cherche;
    },
  };
}
/** Les étoiles des coups : au-dessus des nombres, bien rangées par quatre. */
const placeEtoile = (i: number, portrait: boolean): [number, number] => (portrait ? [116 + (i % 8) * 76, 74] : [676 + (i % 4) * 100, 130 + Math.floor(i / 4) * 104]);

export const HORLOGE_SCENE_CSS = `
.ho-svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}
.ho-numero{font:800 62px var(--police-titre);fill:#273043;text-anchor:middle}
.ho-ecran{font:800 132px var(--police-titre);fill:#D8FFE9;text-anchor:middle}
.ho-vise{fill:none;stroke:#C27A00;stroke-width:8;stroke-dasharray:2 15;stroke-linecap:round}
.ho-but{stroke:#2A6FB0}
.ho-fantome{fill:rgba(194,122,0,.14);stroke:#C27A00;stroke-width:5;stroke-dasharray:3 11;stroke-linecap:round;stroke-linejoin:round}
.ho-secteur{fill:#8FC3EE;opacity:.42}
.ho-cloche{cursor:pointer;-webkit-tap-highlight-color:transparent}
.ho-rond{fill:#FFF8EC;stroke:#E2CBA6;stroke-width:4}
.ho-coche{fill:#1F7A52;stroke:#fff;stroke-width:4}
.ho-ok{fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.ho-cloche:focus{outline:none}
.ho-cloche:focus-visible .ho-rond{stroke:#12737B;stroke-width:8}
.ho-cloche.glow{animation:none}
.ho-cloche.glow .ho-rond{stroke:#C27A00;stroke-width:9;animation:mc-luit 1.6s ease-in-out infinite alternate}
.ho-battant{transform-box:fill-box;transform-origin:50% 8%}
.ho-cloche.sonne .ho-battant{animation:ho-sonne .9s ease-out}
@keyframes ho-sonne{0%{transform:rotate(0)}18%{transform:rotate(13deg)}40%{transform:rotate(-10deg)}62%{transform:rotate(6deg)}82%{transform:rotate(-3deg)}100%{transform:rotate(0)}}
.ho-cartes{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:max(10px,calc(var(--u) * 20))}
.ho-cartes .choices{align-items:center}
.ho-horloges .pickcard{width:max(190px,calc(var(--u) * 344));height:max(190px,calc(var(--u) * 344));padding:max(6px,calc(var(--u) * 10));border-radius:50%}
.ho-reveils .pickcard{width:max(190px,calc(var(--u) * 344));height:auto;aspect-ratio:560/380;padding:max(6px,calc(var(--u) * 10))}
.ho-modele{flex:none;display:block}
.ho-modele.ho-un-cadran{width:max(170px,calc(var(--u) * 262));aspect-ratio:1}
.ho-modele.ho-un-reveil{width:max(210px,calc(var(--u) * 330));aspect-ratio:560/380}
.ho-avec-modele .ho-horloges .pickcard{width:max(150px,calc(var(--u) * 256));height:max(150px,calc(var(--u) * 256))}
.ho-avec-modele .ho-reveils .pickcard{width:max(170px,calc(var(--u) * 282))}
.mc-dire .ho-modele.ho-un-cadran{width:max(240px,calc(var(--u) * 440))}
.mc-dire .ho-modele.ho-un-reveil{width:max(250px,calc(var(--u) * 440))}
.ho-images .pickcard{width:max(140px,calc(var(--u) * 220));height:max(130px,calc(var(--u) * 200))}
.ho-images img{display:block;width:100%;height:100%;object-fit:contain}
.ho-nova{transition:transform .22s cubic-bezier(.3,1.3,.5,1);transform:translateY(150px)}
.ho-nova.sort{transform:translateY(0)}
.ho-etoile{opacity:0;transform-box:fill-box;transform-origin:50% 50%;transform:scale(.6);transition:transform .3s cubic-bezier(.3,1.4,.5,1),opacity .2s}
.ho-etoile.allumee{opacity:1;transform:none}
.ho-nombres{grid-template-columns:1fr!important}
.ho-coups:disabled{cursor:default}
.ho-encore{background:#fff;border:2.5px solid #A9DFE3}
@media (orientation:portrait){
.ho-horloges{max-width:max(520px,calc(var(--u) * 760))}
.ho-horloges .pickcard{width:max(220px,calc(var(--u) * 346));height:max(220px,calc(var(--u) * 346))}
.ho-reveils .pickcard{width:max(230px,calc(var(--u) * 350))}
.ho-reveils{max-width:max(520px,calc(var(--u) * 760))}
.ho-avec-modele .ho-horloges .pickcard{width:max(200px,calc(var(--u) * 300));height:max(200px,calc(var(--u) * 300))}
.ho-modele.ho-un-cadran{width:max(230px,calc(var(--u) * 340))}
.ho-modele.ho-un-reveil{width:max(250px,calc(var(--u) * 380))}
.mc-dire .ho-modele.ho-un-cadran{width:max(280px,calc(var(--u) * 460))}
.ho-images .pickcard{width:max(200px,calc(var(--u) * 224));height:max(180px,calc(var(--u) * 210))}
}
@media (prefers-reduced-motion:reduce){.ho-cloche.sonne .ho-battant,.ho-cloche.glow .ho-rond{animation:none}.ho-nova,.ho-etoile{transition:none}}
`;
